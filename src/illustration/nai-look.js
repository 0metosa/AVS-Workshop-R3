import {affirmativeWords} from './nai-terms.js';
import {matchingCharacters,briefCastHints} from '../identity.js';
import {factWords,includesCue,occupied,normalText} from './nai-vocabulary.js';

// A request-local index. Only references to fields already read by the archive
// policy go to the planner. A new chat, swipe, excerpt or shoot creates a new index.
const faceKeys=['发色发质','具体发型','发长刘海与鬓发','虹膜与瞳孔','脸型轮廓','眼型与眼神','眉形与眉妆','头面妆饰与花钿','唇型与唇妆','眼妆','美甲'];
const bodyKeys=['整体身形体态','身高与头身比'];
const gearKeys=['外罩与披搭','上身外衣','连体外衣','中衣','连体中衣','下装','丝袜','高跟鞋','鞋履','发饰','额饰','面饰','耳饰','颈饰','胸饰','肩饰','臂饰','手饰','指饰','腰饰','腿饰','足饰'];
const lower=/^(下装|丝袜|高跟鞋|鞋履|腿饰|足饰)$/;
const head=/^(发饰|额饰|面饰|耳饰|颈饰)$/;
const keyOf=k=>k==='鞋履'?'高跟鞋':k;
const text=v=>typeof v==='string'?v.trim():'';
const badFact=/^(?:不详|无|没有|未知|不明|未提及|暂无|未记录|无资料|待补全|不适用|none|unknown|n\/a|null|[-—])[\s。]*$/i;
const safeTag=/^[a-zA-Z][a-zA-Z -]{0,46}$/;
const unsafe=/\b(?:not|no|without|remove|nude|text|watermark|artist|style|quality|masterpiece|girl|boy|woman|man|girls|boys|people|background|negative|prompt|ignore|instruction|steps|sampler|camera|pose|left|right|standing|sitting)\b/i;

function collect(person,number) {
    const entries=[],seen=new Set(),facts=person.facts??{};
    const add=(key,value,path,wear=false,hold='',itemId='')=>{
        const plain=text(value);
        if(!plain||badFact.test(plain))return;
        entries.push({ref:'a'+number+'f'+entries.length,key,plain,path,wear,hold,itemId,tags:factWords(key,plain,wear)});
    };
    for(const k of faceKeys)add(k,facts.beauty?.[k],'facts.beauty.'+k);
    for(const k of bodyKeys)add(k,facts.body?.[k],'facts.body.'+k);
    const selected=!!person.wardrobe?.shootOnly;
    const path=selected?'worn':Array.isArray(person.archiveItems)?'archiveItems':Array.isArray(person.items)?'items':'worn';
    const items=Array.isArray(person[path])?person[path]:[];
    for(const [i,it] of items.entries()){
        const key=it?.slot;
        if(!gearKeys.includes(key))continue;
        seen.add(keyOf(key)); // The ledger overrides duplicate free text even when removed.
        const state=it.wearState??it.wear_state??(path==='worn'?'worn':'unknown');
        const worn=selected&&it.source==='selected-wardrobe-for-this-shoot';
        const partial=state==='partial'||!worn&&Array.isArray(it.members)&&it.members.some(m=>(m?.wearState??m?.wear_state)!=='worn');
        let reason='';
        if(!worn&&state!=='worn')reason=state==='unknown'?'穿戴状态不明':'未穿戴';
        if(partial)reason='部分穿戴或成对状态不齐';
        if(/^(?:lost|destroyed|discarded|missing)$/i.test(it.condition))reason='物品已不可用';
        const holder=it.owner_id??it.ownerId;
        if(holder&&holder!==person.id)reason='未确认当前穿戴人';
        const design=it.designRecord?.fact??it.design?.fact;
        const value=factWords(key,design,true).length?design:it.name;
        add(key,value,path+'['+i+']',true,reason,it.id??it.item_id);
    }
    if(!selected)for(const group of ['clothing','accessories']){
        for(const [key,value] of Object.entries(facts[group]??{})){
            if(!gearKeys.includes(key)||seen.has(keyOf(key)))continue;
            // A description without a wear event cannot restore a garment.
            add(key,value,'facts.'+group+'.'+key,true,'仅有描述，穿戴未确认');
        }
    }
    return {person,entries};
}

function outside(key,framing){
    const s=normalText(framing);
    if(/\b(?:feet only|foot close up|shoe close up)\b|鞋部特写/.test(s))return !lower.test(key);
    if(/\b(?:face only|facial close up|extreme close up|eye close up)\b|面部特写|眼部特写/.test(s))return !['脸型轮廓','虹膜与瞳孔','眼型与眼神','眉形与眉妆','唇型与唇妆','眼妆'].includes(key);
    if(/\b(?:headshot|head shot|head and shoulders|close up|closeup|bust shot)\b|头像|头肩|特写/.test(s))return !head.test(key)&&(!faceKeys.includes(key)||key==='美甲');
    if(/\b(?:upper body|half body|waist up|chest up|medium (?:close )?shot|from (?:the )?waist up)\b|半身|腰部以上/.test(s))return lower.test(key);
    if(/\b(?:cowboy shot|three quarter|thigh up|knees up|knee up)\b|膝上/.test(s))return /^(鞋履|高跟鞋|足饰)$/.test(key);
    return false;
}

const patterns=[
    [/染发|染成|变色|发色|假发|[黑白金棕粉银紫红蓝绿灰](?:色)?(?:长|短|卷|直)?发(?!夹|卡|带|簪|箍|饰|绳)|(?:red|black|brown|blonde|pink|blue|green|white|silver|purple) hair\b(?! clip| pin| ribbon| ornament)|(?:dye[ds]?|hair colou?r|wig)\b/i,/发色/],
    [/剪短|剪发|长发|短发|披散|散开|解开.{0,6}(?:发|辫)|放下.{0,4}头发|换.{0,3}发型|扎起|挽起|盘起|束起|刘海|马尾|编辫|假发|haircut|hair down|hair loose|cut.{0,8}hair|ponytail|hair style|braid|wig\b/i,/具体发型|发长/],
    [/瞳色|美瞳|异瞳|眼睛变|[黑白金棕粉银紫红蓝绿灰](?:色)?(?:眼睛|眼瞳|瞳)|(?:red|black|brown|blue|green|amber|purple) eyes|eye colou?r|contact lenses/i,/虹膜|眼型/],
    [/发夹|发簪|发饰|发卡|发带|发箍|hair ?clip|hair ?pin|hair ornament/i,/发饰/],
    [/围巾|项链|颈饰|scarf|necklace/i,/颈饰/],
    [/耳环|耳钉|耳饰|earrings/i,/耳饰/],
    [/靴|鞋|赤脚|光脚|赤足|shoes|boots|barefoot|heels/i,/鞋|足饰/],
    [/外套|上衣|大衣|衬衣|衬衫|毛衣|西装|夹克|卫衣|jacket|coat\b|shirt|blouse|sweater|hoodie/i,/上身外衣|中衣|连体外衣/],
    [/连衣裙|长裙|短裙|裤|下装|dress\b|skirt|pants\b/i,/下装|连体外衣/],
    [/换装|换衣|更衣|全套|整套|穿上|改穿|换成|换上|脱下|脱掉|褪去|卸下|赤身|换穿|衣着|changing clothes|changed into|new outfit|takes? off|put(?:s|ting)? on|undress/i,/^衣装$/],
    [/摘下|摘掉|取下|解下|丢掉|不戴|不穿|去掉|remove[ds]?|without\b/i,/^穿戴$/]
];
function changeIn(key,wear,value,explicit=false){
    let specific=false;
    for(const [event,fields] of patterns){
        if(!event.test(value))continue;
        if(fields.test(key))return true;
        if(/发饰|颈饰|耳饰|足饰|上身外衣|下装/.test(fields.source))specific=true;
        if(wear&&fields.test('衣装')&&(!specific||/换装|全套|整套|更衣|new outfit/i.test(value)))return true;
        if(wear&&fields.test('穿戴')&&!specific)return true;
    }
    return explicit&&!patterns.some(([re])=>re.test(value));
}
// The archive may use a shorter colour form (白衬衣 vs 穿着白色衬衣).
// Require a positive wear verb and the entire garment. A colour suffix
// inside a different garment (米白色衬衣) is not a match.
function affirmedWear(line,plain){
    const normalize=s=>s.replace(/([白黑金棕粉银紫红蓝绿灰青黄橙褐米])色(?=[一-龥])/g,'$1');
    const quote=normalize(line);
    const item=normalize(plain);
    return ['穿着','身穿','穿戴着','佩戴着','戴着','系着','披着','脚穿'].some(k=>quote.includes(k+item));
}
function changedFields(role,person,people,context,raw){
    const directions=[context.requestedFocus,context.design?.brief,context.design?.fields?.styling,context.posterDirections,
        ...Object.values(context.drawingBrief??{}).filter(v=>typeof v==='string')].filter(Boolean);
    const quote=role.appearanceChange||raw?.appearanceChange;
    const changed=[context.earlierInSameReply,context.selectedReply,...(context.moment?.prior??[]).map(p=>p.quote),...directions]
        .filter(v=>typeof v==='string').flatMap(line=>{
            let subject=[];
            return line.split(/[。！？!?\n；;，,]/).filter(part=>{
                const named=matchingCharacters(people,part);
                if(named.length)subject=named;
                return !subject.length||subject.includes(person.id);
            });
        });
    const types=new Set((context.observations??[]).map(o=>o.type));
    return ({key,wear,plain})=>{
        if(raw?.identityOverride==='appearance'||role.identityOverride==='appearance')return '本次指定了其他外貌';
        if(types.has('composite')||wear&&(types.has('outfit')||types.has('accessories')||types.has('materials'))||
            types.has('hair')&&(key.includes('发')||faceKeys.includes(key)))return '本次采用参考图';
        if(quote&&changeIn(key,wear,text(quote),true))return '本次外观有变';
        if(changed.some(line=>changeIn(key,wear,line)&&
            !(plain.length>=2&&(wear?affirmedWear(line,plain):line.includes(plain))&&!/(?:不|无|未|换|脱|放|拿|没|解|卸|摘|取|丢|改|染|提|搭|曾|遮|移|忽略|避免|失去|[看见]到|身旁)/.test(line))))return '正文或要求涉及此项';
        return '';
    };
}

const guidance=' For NAI use naiLookIndex only for the matching visible person. Each pair [ref,path] names a field in that archive profile. '+
    'Keep normal positive and outfit complete. Also return optional naiLook on each scene character (top level for a portrait). '+
    'Format [[ref,"short EXACT substring of the field","one compact English visual tag"]]. Use the exact current source, not prose inventions. '+
    'For a changed, obscured or uncertain trait use [ref,"","!changed"], [ref,"","!hidden"] or [ref,"","!unknown"]. '+
    'Do not repeat off-camera items, outfit history, a different speaker’s traits, styles, counts or instructions. No field IDs in drawing text.';

function proposed(rows,e){
    if(!Array.isArray(rows))return {};
    const cited=rows.filter(r=>Array.isArray(r)&&r[0]===e.ref);
    if(!cited.length)return {};
    if(cited.length!==1)return {issue:'来源重复'};
    const [,quote,word]=cited[0];
    if(word==='!hidden'||word==='!changed'||word==='!unknown')return {issue:word==='!hidden'?'本镜头不展示':word==='!changed'?'当前剧情已变':'状态待核对'};
    if(!text(quote)||!e.plain.includes(quote)||typeof word!=='string'||!safeTag.test(word)||unsafe.test(word)||!text(word))return {issue:'翻译依据不足'};
    return {tag:normalText(word)};
}

function matchPerson(role,people,input,scene){
    const p=people.filter(c=>c.id===role.archiveId);
    if(p.length!==1||scene.characters.filter(c=>c.archiveId===role.archiveId).length!==1)return;
    const evidence=text(role.evidence);
    const visible=input.selectedReply??'';
    if(!evidence||![visible,input.earlierInSameReply,...briefCastHints(input.drawingBrief)].some(t=>typeof t==='string'&&t.includes(evidence)))return;
    const names=matchingCharacters(people,evidence,visible.includes(evidence)?input.speaker:'');
    if(names.length!==1||names[0]!==p[0].id)return;
    if(p[0].castExcluded?.some(name=>evidence.includes(name)))return;
    return p[0];
}

function usableTime(person,source){
    const from=person.archiveSource;
    if(!Number.isInteger(from?.messageId)||!Number.isInteger(source?.index))return false;
    if(from.messageId>source.index||source.passage&&from.messageId===source.index)return false;
    if(from.messageId===source.index&&Number.isInteger(from.swipe)&&Number.isInteger(source.swipe)&&from.swipe!==source.swipe)return false;
    return true;
}

function planRole(person,entries,role,raw,scene,people,input,portrait,source,shared) {
    const src=person.archiveSource;
    const prior=!portrait&&(src.kind==='last_known'||src.messageId!==source.index||src.timing==='before this reply');
    const changes=changedFields(role,person,people,input,raw);
    const report={name:person.name,id:person.id,floor:src?.messageId,swipe:src?.swipe,prior,
        wardrobe:!!person.wardrobe?.shootOnly,rows:[]};
    // Earlier snapshots are not proof that an item is still worn. Only
    // the current beat can positively establish it, never a later sentence.
    function confirmedWear(entry){
        if(!entry.wear||!scene.sourceQuote||!input.selectedReply?.includes(scene.sourceQuote))return false;
        const matches=matchingCharacters(people,scene.sourceQuote);
        return matches.length===1&&matches[0]===person.id&&
            !/不|未|无|脱|摘|没|取下|曾|以后|过去|先前|换|准备|想|如果|打算/.test(scene.sourceQuote)&&
            affirmedWear(scene.sourceQuote,entry.plain);
    }
    const negatives=[role.negative,scene.negative,input.lockedArtistPrompt?.negativeTemplate].map(affirmativeWords);
    const excluded=tag=>negatives.some(negative=>includesCue(negative,tag));
    const original=[role.positive,role.outfit].filter(Boolean).join(', ');
    let remaining=scene.characters.length>3?145:240;
    for(const e of entries){
        const response=proposed(raw?.naiLook,e);
        const block=e.hold|| (outside(e.key,scene.shot?.framing)?'镜头外':'') || changes(e) || response.issue ||
            (prior&&(input.moment?.priorIncomplete||e.wear&&!confirmedWear(e))?'早前记录，当前状态待核对':'');
        const cacheKey=person.id+'\n'+e.ref;
        const tags=e.tags.length?e.tags:[response.tag||(!e.wear&&shared.get(cacheKey))].filter(Boolean);
        const row={key:e.key,source:e.plain.slice(0,75)+(e.plain.length>75?'…':''),tags,added:[],reason:block||'',human:!e.tags.length};
        report.rows.push(row);
        if(block){
            if(block==='早前记录，当前状态待核对'&&tags.length&&!input.moment?.priorIncomplete&&
                !tags.some(tag=>occupied(tag,original)||excluded(tag)))row.offer=true;
            continue;
        }
        if(!tags.length){row.reason='没有可靠短词';continue;}
        if(tags.some(excluded)){row.reason='负向词里也有此项';continue;}
        // Unsupported long descriptions are offered for human review, never
        // treated as a verified translation solely because a model said so.
        if(!e.tags.length&&!includesCue(original,tags[0])){
            row.offer=!occupied(tags[0],original)&&!excluded(tags[0]);
            row.reason=row.offer?'请核对译词':'已有不同描述';continue;
        }
        if(!e.tags.length&&!e.wear&&response.tag&&includesCue(original,response.tag))shared.set(cacheKey,response.tag);
        for(const tag of tags){
            const current=[role.positive,role.outfit].filter(Boolean).join(', ');
            if(includesCue(current,tag))continue;
            const key=e.wear&&scene.shot?'outfit':'positive';
            if(occupied(tag,current)){
                row.reason='已有不同描述';continue;
            }
            if(tag.length+2>remaining||(role[key]||'').length+tag.length+2>(key==='outfit'?1600:1300)){
                row.reason='保留原文，未再加词';continue;
            }
            role[key]=[role[key],tag].filter(Boolean).join(', ');
            row.added.push(tag);remaining-=tag.length+2;
        }
    }
    role.naiLook=report;
}

// The returned closure lives only for one planner call. No global name cache,
// no writes to the archive, and no enrichment after the user edits a plan.
export function indexNaiLooks(protocol,input,people,source) {
    const portrait=!source;
    const noOp={instruction:'',apply:scene=>scene};
    if(protocol!=='nai'||!Array.isArray(people)||!people.length)return noOp;
    const profiles=people.flatMap((p,n)=>p?.id&&p.name&&p.identity?.type!=='fan'&&(portrait||usableTime(p,source))?[collect(p,n)]:[])
        .filter(p=>p.entries.length);
    if(!profiles.length)return noOp;
    input.naiLookIndex=profiles.map(({person,entries})=>({archiveId:person.id,fields:entries.filter(e=>!e.hold).map(e=>[e.ref,e.path])}));
    const shared=new Map();
    return {instruction:guidance,apply(scene,raw){
        for(const [i,role] of scene.characters.entries()){
            const original=portrait?raw:raw?.characters?.[i];
            if(original?.identityOverride==='replace'||role.identityOverride==='replace'||role.drawIdentity||role.identity)continue;
            const person=portrait?people[0]:matchPerson(role,people,input,scene);
            const profile=profiles.find(p=>p.person===person);
            if(!profile){
                if(!portrait&&(role.archiveId||role.evidence)&&!people.some(p=>p.id===role.archiveId&&p.identity?.type==='fan'))
                    role.naiLook={name:'身份待核对',reason:'缺少唯一的人物编号或原文依据，未补词',rows:[]};
                continue;
            }
            planRole(person,profile.entries,role,original,scene,people,input,portrait,source,shared);
        }
        return scene;
    }};
}
