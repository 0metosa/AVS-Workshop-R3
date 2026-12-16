import {assertNaiArtist} from './nai-artist-policy.js';

const filled=value=>typeof value==='string'&&!!value.trim();
const address=value=>{try{return ['http:','https:'].includes(new URL(value).protocol);}catch{return false;}};

// Local preparation only: no probes, requests, key storage or generated-image claims.
export function creationReadiness({connection={},style,needsVision=true,hasContent=true,contentField='floor',contentMessage='请先选择正文。',styleImageUnsupported=false}={}) {
    const missing=[];
    const add=(step,message,page,field)=>missing.push({step,message,page,field});
    if(!address(connection.imageBase))add('connection','先填写生图 API 地址。','settings',connection.imageProtocol==='comfy'?'comfyBase':connection.imageProvider==='official'?'naiBase':connection.imageProtocol==='openai'||connection.imageProtocol==='nai'?'otherBase':connection.imageProtocol+'Base');
    else if(connection.imageProtocol==='comfy') {
        if(!connection.comfyWorkflow?.graph||!connection.comfyWorkflow?.positive||!connection.comfyWorkflow?.output)add('connection','先导入工作流并指定提示词和回图节点。','settings','comfyImport');
    } else {
        if(!filled(connection.imageKey))add('connection','先填写生图 API 密钥。','settings',connection.imageProvider==='official'?'naiKey':['nai','openai'].includes(connection.imageProtocol)?'otherKey':connection.imageProtocol+'Key');
        if(!filled(connection.imageModel))add('connection','先选择或填写生图模型。','settings',connection.imageProvider==='official'?'naiModel':['nai','openai'].includes(connection.imageProtocol)?'otherModel':connection.imageProtocol+'Model');
    }
    if(needsVision) {
        if(!address(connection.visionBase))add('connection','先填写提示词 API 地址。','settings','visionBase');
        else if(!filled(connection.visionModel))add('connection','先选择或填写提示词模型。','settings','visionModel');
        else if(!filled(connection.visionKey))add('connection','先填写提示词 API 密钥。','settings','visionKey');
    }
    try{assertNaiArtist(connection,style?.artist??connection.artistString,{allowPending:true});}
    catch(error){add('style',error.code==='NAI_ARTIST_REQUIRED'?'NovelAI 需要先导入或粘贴画师串，再保存并使用。':'请检查当前画师串的语法与审核状态。','styles','artistPositive');}
    if(styleImageUnsupported)add('style','本轮要求发送画风原图，请先选择支持参考图的线路，或在画风中关闭发送原图。','styles','sendStyleOriginal');
    if(!hasContent)add('content',contentMessage,['posterPerson','posterBrief'].includes(contentField)?'poster':['comicFloor','comicManualInputs'].includes(contentField)?'comic':contentField==='positive'?'prompts':'draw',contentField);
    return {ready:missing.length===0,missing,steps:['connection','style','content'].map(id=>({id,ready:!missing.some(item=>item.step===id)}))};
}
