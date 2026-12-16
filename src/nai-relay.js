// Explicit client-side adapters. Never probes a paid endpoint or retries one
// generation against another route. Model aliases still require a NAI format.
export const NAI_MODEL_IDS=['nai-diffusion-4-5-full','nai-diffusion-5-full'];
export const NAI_RELAY_MODES=['nai-json','nai-envelope','nai-native','nai-stream'];
const transports=['native','stream','generations'];
const payloads=['native','nai-extension'];
const leaf=/\/(?:images\/(?:generations|edits)|ai\/generate-image(?:-stream)?)\/?$/;

export function naiModelFormat(model) {
    return typeof model==='string'?NAI_MODEL_IDS.find(id=>id===model.trim().toLowerCase()):undefined;
}

export function naiConnectionProtocol(connection={}) {
    const protocol=connection.imageProtocol || 'nai';
    return protocol==='openai' && (naiModelFormat(connection.imageModel) || NAI_RELAY_MODES.includes(connection.openaiReferenceMode))?'nai':protocol;
}

function parsedBase(base) {
    try {
        const url=new URL(base?.trim());
        if(!['http:','https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)return null;
        return url;
    }catch{return null;}
}

/** A neutral prefix/model key also accepts explicit native NAI endpoint URLs. */
export function imageConnectionBindingKey(base,model) {
    if(typeof model!=='string' || !model.trim())return '';
    const url=parsedBase(base);if(!url)return '';
    const path=url.pathname.replace(/\/+$/,'').replace(leaf,'');
    return url.origin+path+'\n'+model.trim();
}

export function naiRelayAddress(base,transport) {
    const url=parsedBase(base);if(!url)return base;
    let path=url.pathname.replace(/\/+$/,'');
    const hadLeaf=leaf.test(path);path=path.replace(leaf,'');
    // A bare OpenAI-compatible host uses /v1. Explicit /images/generations
    // and arbitrary user prefixes keep exactly their original prefix.
    if(!path && transport==='generations' && !hadLeaf)path='/v1';
    const target=transport==='generations'?'/images/generations':transport==='stream'?'/ai/generate-image-stream':'/ai/generate-image';
    url.pathname=path+target;return url.href;
}

/** Resolve before planning/building; keeps provider, model ID and key intact. */
export function resolveNaiConnection(connection={}) {
    if(naiConnectionProtocol(connection)!=='nai')return connection;
    const canonical=naiModelFormat(connection.imageModel);
    const next={...connection,imageProtocol:'nai',naiModel:canonical ?? connection.naiModel};
    if(connection.imageProvider==='official')return next;
    const source=connection.imageBase || connection.naiBase;
    const path=parsedBase(source)?.pathname.replace(/\/+$/,'') || '';
    const mode=connection.openaiReferenceMode || 'auto';
    const explicit=NAI_RELAY_MODES.includes(mode);
    const selected=connection.naiRelayTransport;
    const transport=selected ?? (explicit?(mode==='nai-native'?'native':mode==='nai-stream'?'stream':'generations'):/\/ai\/generate-image-stream$/.test(path)?'stream':
        /\/ai\/generate-image$/.test(path)?'native':/\/images\/(?:generations|edits)$/.test(path)?'generations':
        connection.imageProtocol==='openai'?'generations':'native');
    const payload=connection.naiRelayPayload ?? (mode==='nai-envelope'?'nai-extension':'native');
    next.imageProvider=connection.imageProvider || 'other';
    next.naiRelayTransport=transport;next.naiRelayPayload=payload;
    // A conflicting explicit GPT/Qwen/etc. choice is actionable rather than
    // permission to silently send a different wire contract.
    if(connection.imageProtocol==='openai' && canonical && mode!=='auto' && !explicit)next.naiRelayConflict=mode;
    if(source)next.imageBase=naiRelayAddress(source,transport);
    return next;
}

export function assertNaiRelayConnection(connection) {
    if(connection.imageProtocol!=='nai')return;
    if(connection.naiRelayConflict)throw Error('当前是 NovelAI 型号，但显式选择了其他模型的图片格式。请选择“自动识别 GPT／NAI”或“NovelAI 中转 JSON”，继续使用当前中转地址和密钥。');
    if(connection.naiRelayTransport!==undefined && !transports.includes(connection.naiRelayTransport))throw Error('NAI 中转端点类型无效，请重新选择对应接口。');
    if(connection.naiRelayPayload!==undefined && !payloads.includes(connection.naiRelayPayload))throw Error('NAI 中转参数包装无效。');
    if(connection.naiRelayPayload==='nai-extension' && connection.naiRelayTransport!=='generations')throw Error('NAI 扩展 JSON 需要 images/generations 端点。');
}

/** Lossless native parameters or an explicitly selected nai.parameters envelope.
 * Primary envelope reference: https://nai.rinko.ai/api-reference
 */
export function naiRelayWireBody(connection,body) {
    if(connection.naiRelayTransport!=='generations')return body;
    const prompt=body.input ?? body.prompt;
    if(connection.naiRelayPayload!=='nai-extension')return {...body,prompt};
    const p=body.parameters;
    if(!p || typeof prompt!=='string' || !prompt.trim())throw Error('NAI 扩展 JSON 缺少完整的原生参数。');
    return {model:body.model,prompt,size:p.width+'x'+p.height,n:p.n_samples ?? 1,response_format:'b64_json',nai:{
        action:body.action || 'generate',
        ...Object.fromEntries(['steps','sampler','scale','seed','negative_prompt','noise_schedule','ucPreset','qualityToggle','cfg_rescale']
            .filter(key=>p[key]!==undefined).map(key=>[key,p[key]])),parameters:p}};
}
