import {artistPromptTemplates} from '../anime-art.js';
import {naiModelFormat,NAI_MODEL_IDS} from '../nai-relay.js';
import {readTerms} from './nai-terms.js';

export const lf=s=>s.replace(/\r\n?/g,'\n');
export function reviewPolicy({request,connection,style}){
    if(!request?.body?.parameters?.v4_prompt||typeof request.body.input!=='string')return;
    const artist=style?.artist??connection?.artistString;
    let fixed;
    if(artist)try{fixed=artistPromptTemplates(artist);}catch{return;}
    if(!fixed)return;
    const model=naiModelFormat(request.body.model||request.model);
    return {model,shared:model===NAI_MODEL_IDS[0],v5:model===NAI_MODEL_IDS[1],adaptive:artist.mode==='adaptive',
        positive:fixed.positive,negative:fixed.negative,tail:request.naiImportedQualityText||''};
}

// Identify only exact, anchored fragments. A user can always edit the whole
// prompt, but an inexact match disables automatic manipulation of that box.
export function protectedField(policy,key,value){
    const positive=key==='positive';
    if(!policy||!positive&&key!=='negative')return {ok:true,ranges:[],free:true};
    const form=value.includes('\r')?s=>s:lf;
    const ranges=[],tail=positive?policy.tail:'';
    const template=policy[key]||'',slot=positive?'{{scene}}':'{{negative}}';
    const parts=template.split(slot);
    let right=value.length;
    if(tail){
        const point=value.length-form(tail).length;
        if(point<0||!value.endsWith(form(tail)))return {ok:false,ranges:[]};
        ranges.push({start:point,end:right,raw:tail,tail:true});
        right=point-(value.slice(0,point).endsWith(', ')?2:0);
    }
    const first=form(parts[0]);
    if(first&&!value.startsWith(first))return {ok:false,ranges:[]};
    if(first)ranges.push({start:0,end:first.length,raw:parts[0]});
    if(parts.length>1){
        const last=form(parts.at(-1)),left=right-last.length;
        if(left<first.length||value.slice(left,right)!==last)return {ok:false,ranges:[]};
        if(last)ranges.push({start:left,end:right,raw:parts.at(-1)});
        if(parts.length>2){
            const width=(right-parts.reduce((n,p)=>n+form(p).length,0))/(parts.length-1);
            if(!Number.isInteger(width)||width<0)return {ok:false,ranges:[]};
            let offset=first.length;
            const copy=value.slice(offset,offset+width);
            for(let i=1;i<parts.length-1;i++){
                if(value.slice(offset,offset+width)!==copy)return {ok:false,ranges:[]};
                const start=offset+width,end=start+form(parts[i]).length;
                if(value.slice(start,end)!==form(parts[i]))return {ok:false,ranges:[]};
                ranges.push({start,end,raw:parts[i]});offset=end;
            }
            if(value.slice(offset,left)!==copy)return {ok:false,ranges:[]};
        }
    }else if(first.length>right)return {ok:false,ranges:[]};
    return {ok:true,ranges,free:parts.length<=2};
}

// Textareas normalize Windows newlines. Preserve the exact saved wire
// spelling of untouched fields and of intact fixed fragments after an edit.
export function wireText(policy,key,original,value){
    if(!policy)return value;
    if(lf(original)===value)return original;
    const protection=protectedField(policy,key,value);
    if(protection.ok)for(const r of protection.ranges.sort((a,b)=>b.start-a.start)){
        value=value.slice(0,r.start)+r.raw+value.slice(r.end);
    }
    return value;
}

const positiveKey=k=>k==='positive'||k.startsWith('character:');
const facts=c=>!c.verbatim&&c.weight!==0&&!/^(?:artist|copyright|character|text|rating|quality)\s*[:：]|^(?:not|no|without|avoid|never)\b/i.test(c.key)&&c.key.length<=104;
const countChars=s=>Array.from(s).length;
const protectedCue=(cue,guard)=>!guard.ok||!guard.free||guard.ranges.some(r=>cue.start<r.end&&cue.end>r.start);
const legacy=/^(?:solo|\d+\s*(?:girls?|boys?|others?)|(?:silver|white|black|blue|red|pink|green|brown|blonde|blond|purple|orange|gold|gray|grey) (?:hair|eyes)|(?:high |low )?ponytail|twintails|bob cut|school uniform|wedding dress|beach|classroom|bedroom|swimsuit|city street)$/i;
const short=s=>s.length>48?s.slice(0,45)+'…':s;
const countable=(value,scan,count)=>count&&value.length<48000?count(scan.error?value:scan.plain):undefined;
const posId=k=>/^character(?:-negative)?:(\d+)$/.exec(k)?.[1]??'';
function inspect(key,value,policy,count){
    const guard=protectedField(policy,key,value);
    const scan=value.length>48000?{cues:[],groups:[],error:{at:0,reason:'本栏过长，仅显示字符数'}}:readTerms(value);
    for(const cue of scan.cues){
        cue.locked=protectedCue(cue,guard);
        // A complete, stand-alone term only. Keep the spelling in place.
        cue.editable=cue.editable&&!cue.locked&&
            (cue.start===0||/[,，;；\n]\s*$/.test(value.slice(Math.max(0,cue.start-12),cue.start)))&&
            (cue.end===value.length||/^\s*[,，;；\n]/.test(value.slice(cue.end,cue.end+12)));
    }
    return {key,value,guard,scan,chars:countChars(value),positive:positiveKey(key),
        estimate:countable(value,scan,count),person:posId(key)};
}
export function examine(policy,fields,count,cache=new Map()){
    const rows=Object.entries(fields).filter(([key])=>/^(?:positive|negative|character(?:-negative)?:\d+)$/.test(key)).map(([key,value])=>{
        const old=cache.get(key);
        if(old?.value===value&&old.counter===count)return old.row;
        const row=inspect(key,value,policy,count);cache.set(key,{value,counter:count,row});return row;
    });
    const warnings=[],seen=new Set(),removed=[],options=[],plus=[],minus=new Map(),suspects=[];
    let groupCount=0;
    function flag(type,row,cue,message){
        const id=[type,row.key,cue.key].join('/');
        if(!seen.has(id)&&warnings.length<32){seen.add(id);warnings.push({type,field:row.key,start:cue.start,end:cue.end,message});}
    }
    for(const row of rows){
        const {key,guard,scan}=row;
        if(!guard.ok)flag('template',row,{start:0,end:row.value.length},'画师串固定部分或导入尾词与所选内容不同。只影响本图。');
        if(guard.ok&&!guard.free)flag('slots',row,{start:0,end:0},'多个占位符会重复填入同一段内容。');
        if(scan.error)flag('syntax',row,{start:scan.error.at,end:Math.min(scan.error.at+7,row.value.length)},scan.error.reason);
        groupCount+=scan.groups.length;
        const earlier=new Set();
        for(const c of scan.cues){
            if(!facts(c))continue;
            if(row.positive&&c.weight>0)plus.push({row,c});
            else if(row.positive||c.weight>0){
                if(!minus.has(c.key))minus.set(c.key,new Map());
                const byRole=minus.get(c.key);
                if(!byRole.has(row.person))byRole.set(row.person,{row,c});
            }
            if(key==='positive'&&guard.ok&&c.locked&&c.weight>0&&legacy.test(c.key))suspects.push({row,c});
            if(!c.editable)continue;
            if(/\b(?:from |on |in )(?:the )?(?:upper |lower )?(?:left|right|center) of the frame$|^(?:centered in the frame|in the (?:foreground|midground|background))$/i.test(c.value))continue;
            if(earlier.has(c.key)){
                const before=row.value.slice(Math.max(0,c.start-12),c.start).match(/[,，][ \t]*$/);
                if(before)removed.push({key,start:c.start-before[0].length,end:c.end,word:c.value});
            }
            if(row.positive&&c.value.length<=92&&!/^(?:solo|\d+ *(?:girls?|boys?|others?)|(?:adult )?woman|(?:adult )?man|girl|boy|other)$/i.test(c.key))
                options.push({key,cue:c});
            earlier.add(c.key);
        }
    }
    for(const {row,c} of plus){
        const candidates=minus.get(c.key);
        const clash=candidates?.get(row.person)??candidates?.get('')??(!row.person?candidates?.values().next().value:null);
        if(!clash)continue;
        const label=clash.row.positive?'反向权重':'负向词';
        flag('conflict',clash.row,clash.c,'“'+short(c.value)+'”同时出现在正向和'+label+'中。');
    }
    for(const {row,c} of suspects){
        if(plus.some(v=>v.row.person&&v.c.key===c.key)&&rows.filter(r=>r.positive&&r.person).length===1)continue;
        flag('old',row,c,'画师串还含“'+short(c.value)+'”，请核对是否沿用旧画面。');
    }
    const positives=rows.filter(r=>r.positive),measurable=policy.shared&&count&&positives.every(r=>r.estimate);
    const tokens=measurable?positives.reduce((v,r)=>v+r.estimate.tokens,0):null;
    const unknown=measurable?positives.reduce((v,r)=>v+r.estimate.unknown,0):0;
    const frozen=positives[0]?.guard;
    const fixed=measurable&&frozen?.ok?frozen.ranges.reduce((v,r)=>v+count(readTerms(r.raw).plain).tokens,0):null;
    return {rows,warnings,options,groupCount,removed,tokens,fixed,unknown,over:tokens!==null&&tokens>512,
        original:rows.every(r=>r.guard.ok),chars:positives.reduce((v,r)=>v+r.chars,0)};
}
export function deduplicate(fields,removed){
    const output={};
    for(const r of removed.slice().reverse()){
        const value=output[r.key]??fields[r.key];
        if(value.slice(r.end-r.word.length,r.end)!==r.word)throw Error('词条已变，请重新核对。');
        output[r.key]=value.slice(0,r.start)+value.slice(r.end);
    }
    return output;
}
export function emphasize(value,cue,factor){
    if(!cue?.editable||cue.locked||!['1.1','0.9'].includes(factor)||value.slice(cue.start,cue.end)!==cue.value)
        throw Error('请重新选择没有权重的独立词条。');
    return value.slice(0,cue.start)+factor+'::'+cue.value+'::'+value.slice(cue.end);
}
