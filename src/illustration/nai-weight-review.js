import {localT5} from './nai-t5.js';
import {reviewPolicy,wireText,examine,emphasize,deduplicate} from './nai-audit.js';
import {personImportance} from './nai-distribution.js';

// UI-only, scoped per card, including each panel of a batch. Neither the
// vocabulary nor audit data, raw source or undo records enter the payload.
export function showNaiWeights(card,entry,inputs){
    const policy=reviewPolicy(entry);
    if(!policy||!inputs.positive||!inputs.negative)return;
    const doc=card.ownerDocument;
    const make=(tag,text,id)=>{
        const n=doc.createElement(tag);
        if(text)n.textContent=text;
        if(id)n.dataset.weight=id;
        if(tag==='button')n.type='button';
        return n;
    };
    const box=make('details','','box'),heading=make('summary');
    box.className='avs-look avs-weights';
    const status=make('p','','status'),meter=make('div','','meter'),notes=make('p','','notes');
    const issues=make('div','','issues'),duplicates=make('button','','dedup'),controls=make('div','','controls');
    const prompt=make('strong','本图重点'),role=make('select','','field'),cue=make('select','','cue');
    const light=make('button','减弱 0.9','down'),strong=make('button','加强 1.1','up'),undo=make('button','撤销','undo');
    const operations=make('div','','tools'),tip=make('p','','tip'),feedback=make('p','','feedback');
    const details=make('details','','groups'),title=make('summary');
    const acknowledge=make('label','','acknowledge'),allow=make('input','','allow');
    const ackText=make('span','已核对长度，仍按当前文字发送');
    allow.type='checkbox';acknowledge.append(allow,ackText);acknowledge.hidden=true;
    role.setAttribute('aria-label','选择正向栏');cue.setAttribute('aria-label','选择要调整的词条');
    feedback.setAttribute('role','status');
    operations.append(light,strong,undo);
    controls.append(prompt,role,cue,operations,tip,feedback);
    box.append(heading,status,meter,notes,issues,duplicates,acknowledge,controls,details);
    if(entry.trial){
        controls.remove();duplicates.remove();feedback.remove();
        ackText.textContent='已核对本张长度，仍按锁定内容发送';
    }
    inputs.positive.parentNode.before(box);
    const fields=()=>Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value]));
    const name=key=>{
        if(key==='positive')return '全局';
        if(key==='negative')return '全局负向';
        const i=Number(key.split(':')[1]);
        return (entry.request.naiLayout?.rows[i]?.name||'人物 '+(i+1))+(key.startsWith('character-negative:')?' · 负向':'');
    };
    const history=[],cache=new Map();
    let counter=null,latest,busy=false,lastValues,listed=[],alive=true,cueKey='',pickedLabel='';
    const totals=a=>a.tokens!==null?'T5 估算 '+a.tokens+' / 约 512':policy.v5?'全局 '+a.rows[0].chars+' 字符':'正向 '+a.chars+' 字符';
    function current(){
        const values=fields();
        if(!lastValues||Object.keys(values).some(k=>lastValues[k]!==values[k])){
            allow.checked=false;
            latest=examine(policy,values,counter,cache);
            lastValues=values;
        }
        return latest;
    }
    function jump(key,start,end){
        const n=inputs[key];
        n.focus({preventScroll:true});
        if(end!==undefined)n.setSelectionRange(start,end);
        n.scrollIntoView({block:'center',behavior:'instant'});
    }
    function selectCues(){
        const a=current(),column=role.value;
        const found=a.options.filter(v=>v.key===column);
        listed=found.sort((a,b)=>personImportance(a.cue.key)-personImportance(b.cue.key)).slice(0,220);
        const items=listed.map(({cue:c},i)=>{
            const item=make('option',c.value);item.value=String(i);
            if(cueKey===column+'|'+c.start+'|'+c.key)item.selected=true;
            return item;
        });
        cue.replaceChildren(...(items.length?items:[make('option','没有可单独修改的普通词条')]));
        if(pickedLabel){
            const label=make('option',pickedLabel);label.value='';label.disabled=true;
            cue.prepend(label);cue.value='';
        }
        cue.disabled=!items.length;strong.disabled=light.disabled=!!pickedLabel||!items.length;
        tip.textContent='仅调整所选正向词。画师串、导入尾词和已有权重组保持原样。'+
            (found.length>listed.length?'仅列出前 220 项。可直接编辑下方完整文字。':'');
    }
    function paint(){
        if(!alive)return;
        const a=current();
        const problems=a.warnings.length+(a.over?1:0);
        heading.textContent='画师串与权重 · '+totals(a)+(problems?' · 待核对 '+problems+' 项':'');
        heading.dataset.alert=String(problems>0);
        acknowledge.hidden=!a.over;
        if(!box.open)return;
        status.textContent=(a.original?(policy.adaptive?'已审核模板保留':'原串保留'):'本图固定词有改动')+
            (a.fixed!==null?' · 固定正向约 '+a.fixed+' T5':'')+' · '+a.groupCount+' 组权重';
        const rows=a.rows.filter(r=>r.positive);
        const largest=Math.max(1,...rows.map(r=>a.tokens===null?r.chars:r.estimate.tokens));
        const totalsFor=row=>a.tokens===null?row.chars+' 字符':row.estimate.tokens+' T5';
        meter.replaceChildren(...rows.map(row=>{
            const b=make('button','','row'),lbl=make('span',name(row.key)),amount=make('span',totalsFor(row));
            const rail=make('span','','track'),bar=make('i');
            const value=a.tokens===null?row.chars:row.estimate.tokens;
            rail.append(bar);bar.style.width=(100*value/largest).toFixed(2)+'%';
            b.append(lbl,rail,amount);b.onclick=()=>jump(row.key);return b;
        }));
        notes.textContent=(policy.v5?'NAI 5 Full 按全局提示词计算，参考约 1,471 有效 Token。此处只统计各栏字符。':
            a.tokens!==null?'NAI 4.5 全局和人物正向合计。去权重符号后用本地 T5 估算，服务端计数可能不同。'+
                (a.unknown?'有 '+a.unknown+' 段词表外文字，建议核对英文表达。':'')+
                (a.over?'已超过参考长度。先查重复或次要场景词，未自动截断。':a.tokens>480?'接近参考长度，建议先核对次要背景词。':''):
            policy.shared?'暂未取得分词结果，只统计字符。':'自定义型号只显示字符数。')+
            ' 负向另列。点上方栏名可直接修改。';
        if(entry.trial)notes.textContent=notes.textContent.replace('可直接修改','可定位原文');
        issues.replaceChildren(...a.warnings.map(w=>{
            const b=make('button',name(w.field)+' · '+w.message,'issue');
            b.dataset.reason=w.type;b.onclick=()=>jump(w.field,w.start,w.end);return b;
        }));
        duplicates.hidden=!a.removed.length;
        duplicates.textContent='精简同栏重复词 · '+a.removed.length+' 处';
        const was=role.value;
        const keys=rows.map(r=>r.key);
        keys.sort((x,y)=>Number(x==='positive')-Number(y==='positive'));
        role.replaceChildren(...keys.map(k=>{const e=make('option',name(k));e.value=k;return e;}));
        if(keys.includes(was))role.value=was;
        else role.value=keys.find(k=>a.options.some(v=>v.key===k))??keys[0];
        selectCues();
        undo.disabled=!history.length;
        title.textContent='查看原始权重与负向长度';
        const sections=a.rows.flatMap(row=>{
            const parts=[];
            if(!row.positive||row.scan.groups.length){
                parts.push(make('strong',name(row.key)+' · '+(row.estimate?row.estimate.tokens+' T5':row.chars+' 字符')));
                for(const g of row.scan.groups.slice(0,24)){
                    const text=row.value.slice(g.at,g.end);
                    const b=make('button',text.length>88?text.slice(0,86)+'…':text,'inspect');
                    b.onclick=()=>jump(row.key,g.at,g.end);parts.push(b);
                }
                if(row.scan.groups.length>24)parts.push(make('p','本栏只预览前 24 组，完整文字见下方输入框。'));
            }
            return parts;
        });
        details.replaceChildren(title,...sections);
    }
    function change(patch,description,save=true){
        const changed=Object.keys(patch).filter(k=>patch[k]!==inputs[k].value);
        if(!changed.length)return;
        if(save){
            history.push({before:Object.fromEntries(changed.map(k=>[k,inputs[k].value])),after:patch});
            if(history.length>20)history.shift();
        }
        busy=true;
        try{
            for(const k of changed){
                inputs[k].value=patch[k];
                inputs[k].dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}));
            }
        }finally{busy=false;}
        paint();feedback.textContent=description;
    }
    function scale(factor){
        const choice=cue.value===''?null:listed[Number(cue.value)];
        if(!choice)return;
        const {key,cue:picked}=choice;
        const active=current().options.find(v=>v.key===key&&v.cue.start===picked.start&&v.cue.value===picked.value);
        if(!active){paint();feedback.textContent='本栏已变，请重新选择。';return;}
        const value=emphasize(inputs[key].value,active.cue,factor);
        pickedLabel=(factor==='1.1'?'已加强 · ':'已减弱 · ')+picked.value;
        change({[key]:value},name(key)+' · '+factor+'::'+picked.value+'::');
    }
    role.onchange=()=>{cueKey='';pickedLabel='';selectCues();};
    cue.onchange=()=>{
        if(cue.value==='')return;
        const c=listed[Number(cue.value)];if(!c)return;
        cueKey=c.key+'|'+c.cue.start+'|'+c.cue.key;pickedLabel='';
        light.disabled=strong.disabled=false;
    };
    strong.onclick=()=>scale('1.1');light.onclick=()=>scale('0.9');
    duplicates.onclick=()=>{
        const a=current();
        const patch=deduplicate(fields(),a.removed);
        change(patch,'已精简 '+a.removed.length+' 处同栏重复词，可撤销。');
    };
    undo.onclick=()=>{
        const row=history.at(-1);if(!row)return;
        if(Object.keys(row.after).some(k=>inputs[k].value!==row.after[k])){
            feedback.textContent='该栏已有后续编辑，保留当前文字。';return;
        }
        history.pop();pickedLabel='';change(row.before,'已撤销上一步。',false);
    };
    for(const input of Object.values(inputs))input.addEventListener('input',()=>{
        if(!busy){feedback.textContent='';pickedLabel='';paint();}
    });
    box.ontoggle=paint;
    paint();
    const ready=policy.shared?localT5().then(value=>{
        if(!alive)return;
        counter=value;lastValues=undefined;paint();
    }):null;
    return {ready,dispose(){alive=false;},text:(key,original,value)=>wireText(policy,key,original,value),
        check(){
            const a=current();
            if(!a.over||allow.checked)return;
            card.open=true;box.open=true;paint();acknowledge.scrollIntoView({block:'center'});
            throw Error('本图正向约 '+a.tokens+' 个 T5。'+(entry.trial?'请核对后勾选保留，或取消并调整画师串。':'请精简或勾选保留当前文字。'));
        }};
}
