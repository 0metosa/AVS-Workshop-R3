import {SHOT_ROLE_LIMITS} from './shots.js';
import {posterCharacter} from './poster.js?v=330';

export const PORTRAIT_REFERENCE_TYPES={expression:'表情与视线',pose:'姿势与动作',camera:'镜头与构图',environment:'环境与场景',lighting:'光影与色彩',outfit:'服饰与套装',accessories:'配饰与鞋袜',hair:'发型与妆容',materials:'材质与纹样',props:'物品与道具',style:'画风与笔触',composite:'综合／自由参考'};
export const PORTRAIT_FIELDS={camera:'镜头与构图',pose:'姿势与动作',expression:'表情与视线',lighting:'光影与色彩',environment:'环境与物品',styling:'本次造型与参考采用规则'};
export const PORTRAIT_PLAN_FIELDS={base:'场景提示词',framing:'景别',camera:'机位',layout:'构图',focus:'视觉重点',lighting:'光影',appearance:'人物外貌',outfit:'服装与配饰',pose:'姿势',expression:'表情',negative:'本次额外负向词'};
const text=(v,max,label)=>{
    const s=typeof v==='string'?v.trim():'';if(s.length>max)throw Error(label+'过长，请分项整理；内容未截断。');return s;
};
export const PORTRAIT_COMPOSITIONS = Object.freeze({
    head:{label:'头像',aspect:'square',hint:'看表情和眼神，保留头肩轮廓。',framing:'head-and-shoulders portrait, face in focus',focus:'eyes, expression and hair silhouette'},
    half:{label:'半身',aspect:'portrait',hint:'看手势和动作，留出手部空间。',framing:'waist-up portrait, room for the gesture',focus:'expression, hands and upper-body action'},
    full:{label:'全身',aspect:'portrait',hint:'从头到脚入画，展示整套穿搭。',framing:'full body, head to shoes in frame',focus:'entire silhouette, outfit layers and footwear'},
    environment:{label:'环境叙事',aspect:'landscape',hint:'把人物和所在场景一起画清楚。',framing:'wide environmental portrait, character in context',focus:'one visible action connecting the character to the surroundings'}
});

export function recommendPortrait(brief=''){
    // A reversible local starting point. The user can pin a framing or change aspect independently.
    const s=String(brief).replace(/(?:不要|不用|避免|别画|不画|无需|不要画)\s*(?:头像|半身|全身|环境叙事|远景|大特写|特写)/g,'');
    if(/环境叙事|环境人像|远景|全景|人在景中|大场景|environmental portrait|wide shot/i.test(s))return 'environment';
    if(/半身|上身肖像|胸像|腰部以上|waist[- ]up|upper body|half body/i.test(s))return 'half';
    if(/头像|大头照|面部特写|脸部特写|脸部近景|眼部特写|只画脸|headshot|head-and-shoulders/i.test(s))return 'head';
    if(/全身|从头到脚|全套穿搭|全套衣装|脚尖|鞋(?:跟|子|底|履)|高跟鞋|full[- ]body/i.test(s))return 'full';
    if(/表情|眼神|眼睛|微笑|妆容|面部|脸庞|close[- ]?up/i.test(s))return 'head';
    if(/手势|手里|手上|递给|握着|举起|捧着|挥手|拥抱|抬手|端起|托着/.test(s))return 'half';
    if(/环境|街景|街市|广场|站台|车站|山谷|夜景|城市|天际线|海边|庭院|花园|森林|建筑|风景/.test(s))return 'environment';
    return 'full';
}

export function portraitShotDirection(design){
    if(!Object.hasOwn(PORTRAIT_COMPOSITIONS,design?.composition)||design.manual)return undefined;
    const {framing,focus}=PORTRAIT_COMPOSITIONS[design.composition];
    return {framing,focus,aspect:design.aspect};
}

export function portraitPlannedFields(result,design){
    const choice=portraitShotDirection(design);
    // New projects use the framing shown on the button. Local shot edits happen
    // later, without going through this function or overwriting the user's text.
    return choice?{...result,framing:choice.framing,focus:result.focus?.trim?.()||choice.focus}:result;
}

export function portraitLabel(design,plan){
    if(!design)return '';
    if(design.manual)return '手写提示词，构图和穿搭以审阅的文字为准。';
    const c=PORTRAIT_COMPOSITIONS[design.composition];
    const a=({portrait:'竖向',landscape:'横向',square:'正方形'})[design.aspect];
    return [c&&('起始构图　'+c.label+(a?' · '+a:'')),plan?.shot?.framing&&('当前景别　'+plan.shot.framing),
        design.outfit?.outfit_id?'本次套装　'+wardrobeLabel(design.outfit)+' · 仅本次拍摄':
            design.outfitId==='design'?'穿搭　按本次要求和参考设计':'穿搭　采用所选档案当前穿搭'].filter(Boolean).join('\n');
}

export function wardrobeLabel(outfit){
    const floor=outfit.first_worn_floor??outfit.created_floor;
    const origin=({current:'当前套装',historical:'历史套装',predesigned:'预设套装'})[outfit.kind]||'衣橱';
    return [outfit.name||'未命名套装',origin,Number.isInteger(floor)?'第 '+floor+' 楼':'',outfit.outfit_id].filter(Boolean).join(' · ');
}

export function portraitWardrobe(data,id){
    if(data?.ok===false)throw Error(data.error||'暂时读不到衣橱。');
    if(data?.character_id&&data.character_id!==id)throw Error('衣橱属于其他角色。');
    const outfits=Array.isArray(data?.outfits)?data.outfits:[];
    const ids=new Set();
    return outfits.map(o=>{
        if(typeof o?.outfit_id!=='string'||!o.outfit_id.trim()||o.outfit_id==='design'||ids.has(o.outfit_id))throw Error('衣橱套装编号无效或重复。');
        ids.add(o.outfit_id);
        if(o.character_id&&o.character_id!==id)throw Error('衣橱中有不属于所选角色的套装。');
        // The bridge is read per character. Legacy results may omit owner IDs.
        return {...structuredClone(o),character_id:id};
    });
}
export function assertPortraitOutfit(outfit,id,expected){
    if(!Array.isArray(outfit?.item_details)||!outfit.item_details.length)throw Error('这套衣服缺少物品明细，请重新选装。');
    if(!outfit.outfit_id||outfit.outfit_id!==expected||outfit.character_id&&outfit.character_id!==id||
       outfit.item_details.some(item=>!item||item.owner_id&&item.owner_id!==id))throw Error('套装或物品不属于所选角色，请重新选装。');
    if(Array.isArray(outfit.item_ids)){
        const items=new Set(outfit.item_details.map(item=>item.item_id));
        if(items.size!==outfit.item_details.length||items.size!==outfit.item_ids.length||
            !outfit.item_ids.every(v=>v&&items.has(v))||new Set(outfit.item_ids).size!==items.size)
            throw Error('套装物品编号与明细不一致，请重新选装。');
    }
}

export function portraitSubject(character,design){
    if(!design.outfitId)return portraitCharacter(character);
    const copy=structuredClone(character);
    // Keep the complete archive on disk. For this photo the selected wardrobe
    // must not compete with a second outfit in facts, prose or the item ledger.
    delete copy.archiveItems;
    for(const group of [copy.facts,copy.literature]){
        if(!group)continue;
        delete group.clothing;delete group.accessories;delete group.scene;
        if(group.overview)delete group.overview['整体打扮与当前概况'];
    }
    if(design.outfitId==='design')return {...copy,worn:[],wardrobe:{shootOnly:true,source:'user-and-references'}};
    assertPortraitOutfit(design.outfit,character.id,design.outfitId);
    return portraitCharacter(copy,design.outfit);
}

export function portraitDesign(raw={}) {
    const fields=Object.fromEntries(Object.keys(PORTRAIT_FIELDS).map(k=>[k,text(raw.fields?.[k],6000,PORTRAIT_FIELDS[k])]));
    const composition=Object.hasOwn(PORTRAIT_COMPOSITIONS,raw.composition)?raw.composition:recommendPortrait(raw.brief);
    const compositionMode=raw.compositionMode==='manual'?'manual':'auto';
    const aspect=['portrait','landscape','square'].includes(raw.aspect)?raw.aspect:PORTRAIT_COMPOSITIONS[composition].aspect;
    const aspectMode=raw.aspectMode==='manual'||(!raw.aspectMode&&raw.aspect)?'manual':'auto';
    return {version:2,manual:raw.manual===true,aspect,aspectMode,composition,compositionMode,
        brief:text(raw.brief,16000,'海报要求'),fields,outfitId:typeof raw.outfitId==='string'?raw.outfitId:'',
        ...(raw.outfit?{outfit:structuredClone(raw.outfit)}:{}),
        ...(raw.promptOverrides?{promptOverrides:Object.fromEntries(Object.entries(raw.promptOverrides).filter(([key])=>Object.hasOwn(PORTRAIT_PLAN_FIELDS,key)).map(([key,value])=>[key,text(value,8000,'手动提示词')]))}:{})};
}
export function portraitCharacter(character,outfit) {
    if(!outfit)return structuredClone(character);
    assertPortraitOutfit(outfit,character.id,outfit.outfit_id);
    return {...structuredClone(character),wardrobe:{outfitId:outfit.outfit_id,characterId:character.id,name:outfit.name,shootOnly:true,source:wardrobeLabel(outfit)},
        worn:outfit.item_details.map(item=>({id:item.item_id,slot:item.slot,name:item.name,design:structuredClone(item.design??{}),
            ...(item.members?{members:structuredClone(item.members)}:{}),source:'selected-wardrobe-for-this-shoot'}))};
}
export function portraitArchiveCharacter(summary,id){
    const character=posterCharacter(summary,id),profile=summary.selected;
    const groups=profile.visual59?.groups??profile.visual58?.groups??profile.v59?.groups??profile.v58?.groups??{};
    const facts={},literature={};
    for(const [group,fields]of Object.entries(groups))for(const [key,rec]of Object.entries(fields??{})){
        if(typeof rec?.fact==='string'&&rec.fact.trim())(facts[group]??={})[key]=rec.fact;
        if(typeof rec?.prose==='string'&&rec.prose.trim())(literature[group]??={})[key]=rec.prose;
    }
    return {...character,facts,literature,archiveItems:structuredClone(profile.ng_items??[]),
        archiveSource:{characterId:id,revision:summary.runtime?.revision,messageId:summary.runtime?.last_processed_message_id,activeHead:summary.runtime?.active_head}};
}

export function referenceSignature(ref) {
    // A compact revision fingerprint, not an authentication digest. Never send stroke arrays as cache keys to an LLM.
    const data=JSON.stringify([ref.id,ref.assetId,ref.type,ref.include,ref.exclude,ref.regions??[],ref.fileName,ref.bytes]);
    let a=0x811c9dc5,b=0x9e3779b9;for(let i=0;i<data.length;i++){a=Math.imul(a^data.charCodeAt(i),0x01000193);b=Math.imul(b^data.charCodeAt(i),0x85ebca6b);}
    return 'ref-v1:'+data.length+':'+(a>>>0).toString(16)+':'+(b>>>0).toString(16);
}
export function normalizeReferenceObservations(raw,refs) {
    if(!Array.isArray(raw?.references))throw Error('视觉模型未返回分项参考结果。');
    return refs.map(ref=>{
        const rows=raw.references.filter(r=>r?.id===ref.id);if(rows.length!==1)throw Error('参考图 '+ref.fileName+' 尚未得到唯一提取结果，请重试该批。');
        const row=rows[0];if(row.usable!==true)throw Error('参考图 '+ref.fileName+' 未能看清：'+text(row.reason,2000,'原因'));
        if(!row.features||Array.isArray(row.features)||typeof row.features!=='object')throw Error('参考图提取结果缺少可检查的内容。');
        const features=Object.fromEntries(Object.entries(row.features).map(([key,value])=>[text(key,100,'参考分类'),text(value,8000,'提取内容')]));
        if(!Object.values(features).some(Boolean))throw Error('参考图未提取到用户指定内容。');
        return {id:ref.id,signature:referenceSignature(ref),features,summary:text(row.summary,5000,'参考说明'),
            uncertainty:text(row.uncertainty,3000,'不确定内容')};
    });
}
export function composePortrait(fields) {
    const read=(key,max=280)=>text(fields?.[key],max,'海报 '+key);
    const appearance=read('appearance',1300);if(!appearance)throw Error('海报方案缺少人物外貌。');
    const plan={base:read('background',4000)||'One character in the user-designed scene',
        shot:{framing:read('framing')||'three-quarter character view',camera:read('camera'),layout:read('layout'),focus:read('focus')||'the selected character and the requested visual details',lighting:read('lighting')},
        characters:[{id:'p1',positive:appearance,outfit:read('outfit',SHOT_ROLE_LIMITS.outfit),pose:read('pose',SHOT_ROLE_LIMITS.pose),expression:read('expression'),side:'auto',depth:'midground',negative:''}],
        interactions:[],negative:'unrequested people, watermark, unwanted lettering',userDirected:true};
    return plan;
}
export function portraitPlanValues(plan) {
    const role=plan.characters[0];return {base:plan.base,...plan.shot,appearance:role.positive,outfit:role.outfit,pose:role.pose,expression:role.expression,negative:plan.negative};
}
export function editPortraitPlan(plan,values) {
    const result=composePortrait({appearance:values.appearance,outfit:values.outfit,pose:values.pose,expression:values.expression,
        background:values.base,...Object.fromEntries(['framing','camera','layout','focus','lighting'].map(k=>[k,values[k]]))});
    // Persist provenance only. The edited text always wins.
    const role=plan.characters[0];
    if(role?.naiFrame&&['layout','framing','camera'].every(k=>plan.shot[k]===result.shot[k])){
        result.characters[0].naiFrame=role.naiFrame;
        result.characters[0].side=role.side;
    }
    const motion=role?.naiMotion;
    if(motion&&result.characters[0].pose===motion.pose)result.characters[0].naiMotion=motion;
    if(plan.characters[0]?.naiLook)result.characters[0].naiLook=plan.characters[0].naiLook;
    return {...result,negative:values.negative===undefined?plan.negative:text(values.negative,4000,'海报负向词')};
}
export function portraitDraftKey(scope,id){if(!scope||!id)throw Error('请先选择角色。');return JSON.stringify(['portrait',scope,id]);}
