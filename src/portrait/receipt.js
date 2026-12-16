import {portraitDesign,assertPortraitOutfit,PORTRAIT_REFERENCE_TYPES} from '../portrait-project.js';
import {checkPortraitPixels,checkPortraitWork,portraitText} from './reuse.js';

// Only local gallery rows carry instructions and selection masks. A recovery
// receipt contains the signed design identity, never the original reference.
const references=refs=>Array.from(refs??[],({id,assetId,type,workId,fileName,bytes,include,exclude,regions})=>
    ({id,assetId,type,workId,fileName,bytes,include,exclude,regions:structuredClone(regions??[])}));
export async function frozenDesign(host,draft,design){
    const out={...design,referenceSources:design.manual?[]:references(draft.references)};
    if(host.crypto?.subtle){
        const raw=JSON.stringify([portraitDesign(design),out.referenceSources,portraitText(draft.styleLoan)]);
        const hash=await host.crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
        out.designStamp=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
    }
    return out;
}
export function portraitReceipt(request,config,edit) {
    const {poster,scope,archiveSnapshot,posterDesign,source}=request.illustration;
    if(!poster?.id||!scope||poster.scope!==scope||source?.key!==JSON.stringify(['poster',scope,poster.id])||
       archiveSnapshot?.id&&archiveSnapshot.id!==poster.id||
       archiveSnapshot?.archiveSource?.characterId&&archiveSnapshot.archiveSource.characterId!==poster.id)
        throw Error('海报人物与原稿不符，未提交生图。');
    const secrets=[config.imageKey,config.apiKey,config.visionKey,config.visionBase,config.imageBase].filter(Boolean);
    const safe=s=>typeof s==='string'&&!/(?:https?|blob|data|file):|Bearer\s|sk-[a-z\d_-]{8,}/i.test(s)&&!secrets.some(k=>s.includes(k));
    const pick=(obj,names)=>Object.fromEntries(names.split(' ').filter(k=>Object.hasOwn(obj??{},k)&&
        (typeof obj[k]==='boolean'||Number.isFinite(obj[k])||safe(obj[k]))).map(k=>[k,obj[k]]));
    const head=pick(poster,'scope id name');
    if(!head.scope||!head.id)throw Error('无法安全保存海报人物编号，本次未提交。');
    if(!head.name)head.name='角色海报';
    const partial={...edit,archiveSnapshot:{id:head.id,name:head.name,partial:true,archiveSource:{characterId:head.id,
        ...pick(archiveSnapshot?.archiveSource,'revision messageId activeHead swipe')}}};
    if(posterDesign)partial.posterDesign={partial:true,
        ...pick(posterDesign,'version manual composition aspect compositionMode aspectMode outfitId designStamp archiveSeal'),
        referenceSources:portraitSources(posterDesign.referenceSources).map(ref=>pick(ref,'id type assetId workId'))};
    const p=request.body?.parameters;
    if(config.imageProtocol==='nai'&&p){
        partial.draw={...pick(request.illustration.draw,'width height steps scale sampler rescale quality count seed'),
            ...pick(p,'width height steps scale sampler seed'),...pick({rescale:p.cfg_rescale,quality:p.qualityToggle},'rescale quality')};
        Object.assign(partial,pick(config,'naiRelayTransport naiRelayPayload'));
    }
    if(config.imageProtocol==='openai'){
        const size=request.body?.get?.('size')??request.body?.size;
        if(size==='auto'||/^\d{1,6}x\d{1,6}$/.test(size))partial.otherSize=size;
        if(config.openaiReferenceMode&&config.openaiReferenceMode!=='auto'&&safe(config.openaiReferenceMode))partial.openaiCompatibilityMode=config.openaiReferenceMode;
    }
    return {poster:head,edit:partial};
}
function portraitSources(list){
    return Array.isArray(list)?list.filter(r=>r&&Object.hasOwn(PORTRAIT_REFERENCE_TYPES,r.type)).slice(0,24):[];
}
export function assertParent(row,t,id){
    if(!id||!t?.id||!t.scope||!t.cardKey||row?.id!==id||row.scope!==t.scope||row.cardKey!==t.cardKey||
        row.poster?.id!==t.id||row.poster.scope!==t.scope||row.archiveSnapshot?.id&&row.archiveSnapshot.id!==t.id||
        row.archiveSnapshot?.archiveSource?.characterId&&row.archiveSnapshot.archiveSource.characterId!==t.id)
        throw Error('原海报已移除，或聊天、角色卡、人物编号不符。未覆盖草稿。');
    if(!row.blob?.size)throw Error('原海报图片缺失，未覆盖草稿。');
    return {id,seriesId:row.seriesId||id};
}
export async function resumePortrait(host,library,t,row){
    const parent=assertParent(row,t,row.id);
    let d=row.posterDesign;
    if(!d)throw Error('旧海报没有保存设计，原图和当前草稿已保留。可从作品库另选这张参考图。');
    const reasons=[];
    if(d.partial){
        const local=await frozenDesign(host,t.draft,t.draft.design);
        if(!local.designStamp||local.designStamp!==d.designStamp)
            throw Error('补存的海报只有部分参数，原稿已变或缺失。请查看原图与发送提示词，当前草稿未改动。');
        d={...local,archiveSeal:d.archiveSeal,borrowedStyle:portraitText(t.draft.styleLoan)};
    }
    if(!d.brief?.trim())throw Error('这张海报缺少原始画面要求，原图和当前草稿已保留。');
    const design=portraitDesign(d);
    if(!design.manual&&design.outfitId&&design.outfitId!=='design')assertPortraitOutfit(design.outfit,t.id,design.outfitId);
    if(!Array.isArray(d.referenceSources))reasons.push('旧版本没有保存参考清单，无法确认当时的附件。');
    const sources=portraitSources(d.referenceSources),assets=new Map(),refs=[];
    if(sources.length!==(d.referenceSources?.length||0))throw Error('原稿的参考清单不完整，当前草稿未改动。');
    for(const ref of references(sources)){
        let blob=assets.get(ref.assetId)??t.assets.get(ref.assetId);
        try{
            if(!/^[a-f\d]{64}$/i.test(ref.assetId))throw Error('没有可校验的原图编号');
            if(!blob&&ref.workId){
                const work=await library.getImage(ref.workId);
                checkPortraitWork(work,ref.workId,t.scope,t.cardKey);
                blob=work.blob;
            }
            if(!blob)throw Error('原图已不在本机草稿中');
            if(!assets.has(ref.assetId))await checkPortraitPixels(host,blob,ref.assetId);
            assets.set(ref.assetId,blob);refs.push(ref);
        }catch(e){reasons.push('缺少「'+(ref.fileName||PORTRAIT_REFERENCE_TYPES[ref.type])+'」参考，'+e.message.replace(/。$/,'')+'。');}
    }
    const loan=portraitText(d.borrowedStyle);
    const draft={revision:t.draft.revision+1,design,analysisDirty:true,references:refs,parent,
        planEdits:structuredClone(design.promptOverrides??{}),...(loan?{styleLoan:loan}:{})};
    const plan=row.requestPlan;
    // Stored instructions can be recompiled without a new analysis when the
    // original archive seal can still be checked by preparePortraitProject.
    if(!reasons.length&&(design.manual||d.archiveSeal&&plan?.shot&&plan?.characters?.[0])){
        const saved=design.manual?{base:design.brief,negative:'',characters:[],userDirected:true}:structuredClone(plan);
        draft.result={plan:saved,archiveSeal:d.archiveSeal,summary:'来自所选海报，需重新审阅。',adopted:[]};
        draft.originalPlan=structuredClone(saved);
        draft.resultRevision=draft.revision;draft.analysisDirty=false;
    }
    return {draft,assets,reasons};
}
