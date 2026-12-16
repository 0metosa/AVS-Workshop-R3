import {portraitDesign,PORTRAIT_REFERENCE_TYPES} from './portrait-project.js';
const MAX=192*1024*1024,IMAGE_MAX=16*1024*1024,TOTAL_MAX=96*1024*1024;
const bytesToText=bytes=>{let out='';for(let i=0;i<bytes.length;i+=32768)out+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(out);};
export async function exportPortraitDesign(record){
    const project={draft:structuredClone(record.draft),sourceCharacterId:record.sourceCharacterId,...(record.portraitOwner?{portraitOwner:record.portraitOwner}:{}),assets:[]};
    for(const {id,blob}of record.assets??[]){if(!blob||blob.size>IMAGE_MAX)throw Error('参考原图缺失或超过单图上限，未导出不完整设计。');project.assets.push({id,type:blob.type,data:bytesToText(new Uint8Array(await blob.arrayBuffer()))});}
    const blob=new Blob([JSON.stringify({format:'avs-portrait-design',version:1,project})],{type:'application/json'});if(blob.size>MAX)throw Error('本次海报设计文件过大，请减少参考图后导出。');return blob;
}
export function importPortraitDesign(text){
    if(typeof text!=='string'||new Blob([text]).size>MAX)throw Error('海报设计文件超过容量上限。');
    let data;try{data=JSON.parse(text,(key,value)=>{if(['__proto__','prototype','constructor'].includes(key))throw Error('非法字段');return value;});}catch{throw Error('海报设计文件不是有效 JSON。');}
    if(data?.format!=='avs-portrait-design'||data.version!==1||!data.project?.draft||!Array.isArray(data.project.assets)||data.project.assets.length>24)throw Error('不是支持的海报设计文件。');
    const project=data.project,assets=[],ids=new Set();let bytes=0;
    for(const image of project.assets){
        if(typeof image.id!=='string'||!image.id||ids.has(image.id)||!/^image\/(png|jpeg|webp|avif)$/.test(image.type)||typeof image.data!=='string'||image.data.length>Math.ceil(IMAGE_MAX/3)*4||!/^[A-Za-z0-9+/]*={0,2}$/.test(image.data))throw Error('参考图格式无效。');
        let raw;try{raw=Uint8Array.from(atob(image.data),c=>c.charCodeAt(0));}catch{throw Error('参考图编码无效。');}if(!raw.length||raw.length>IMAGE_MAX)throw Error('参考图为空或过大。');
        bytes+=raw.length;if(bytes>TOTAL_MAX)throw Error('参考原图总计超过 96 MiB。');
        assets.push({id:image.id,blob:new Blob([raw],{type:image.type})});ids.add(image.id);
    }
    const draft=project.draft;draft.design=portraitDesign(draft.design);if(!Array.isArray(draft.references)||draft.references.length>24)throw Error('参考任务列表无效。');
    for(const ref of draft.references)if(!Object.hasOwn(PORTRAIT_REFERENCE_TYPES,ref.type)||!ids.has(ref.assetId)||typeof ref.id!=='string'||typeof ref.include!=='string'||typeof ref.exclude!=='string'||!Array.isArray(ref.regions))throw Error('参考任务缺少原图或用途信息。');
    return{draft,assets,sourceCharacterId:project.sourceCharacterId,...(/^[a-f0-9]{64}$/.test(project.portraitOwner)?{portraitOwner:project.portraitOwner}:{})};
}
