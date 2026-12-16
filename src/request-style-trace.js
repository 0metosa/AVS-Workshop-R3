// Evidence about the final client request only. This does not prove that a
// server decoded an input, used its style, or produced a visually similar image.
const explicitBoolean=value=>typeof value==='boolean';
const presentString=value=>typeof value==='string' && value.trim().length>0;
const list=value=>Array.isArray(value)?value:[];

/** Undefined means a reference draft never recorded an image preference. */
export function styleImagePreference(connection,style) {
    if(!style?.reference || style.artist)return false;
    const override=connection?.referenceSettings?.sendOriginal;
    if(explicitBoolean(override))return override;
    if((connection?.imageProtocol || 'nai')==='nai' && explicitBoolean(style.naiStyleReference?.enabled))return style.naiStyleReference.enabled;
    return explicitBoolean(style.sendOriginal)?style.sendOriginal:undefined;
}

/** The same explicit preference must govern both request guards and receipts. */
export function wantsStyleImage(connection,style) {
    return styleImagePreference(connection,style)===true;
}

function fileImage(value) {
    // FormData returns File/Blob values. A URL or filename string is not bytes.
    return value && typeof value!=='string' && typeof value.arrayBuffer==='function' &&
        Number.isFinite(value.size) && value.size>0 && (!value.type || /^image\//i.test(value.type));
}

function imageUrl(value) {
    if(!presentString(value))return false;
    if(/^data:/i.test(value)) {
        const encoded=/^data:image\/[a-z0-9.+-]+;base64,([A-Za-z0-9+/]+={0,2})$/i.exec(value)?.[1];
        if(!encoded || encoded.length%4===1)return false;
        try{return atob(encoded).length>0;}catch{return false;}
    }
    // A URL is evidence of an input location, never proof that the server
    // downloaded or decoded it. Current native builders use data URLs.
    try {
        const url=new URL(value);
        return ['http:','https:'].includes(url.protocol) && !!url.hostname;
    } catch{return false;}
}

function imageLocation(value) {
    if(typeof value==='string')return imageUrl(value);
    if(!value || typeof value!=='object')return false;
    return imageUrl(value.url) || imageUrl(value.image_url) || imageUrl(value.image_file);
}

function countLocations(value) {
    return (Array.isArray(value)?value:[value]).filter(imageLocation).length;
}

function inlineImage(part) {
    const inline=part?.inlineData ?? part?.inline_data;
    return !!inline && presentString(inline.data) && /^image\//i.test(inline.mimeType ?? inline.mime_type ?? '');
}

function bodyImageCount(connection,request) {
    const body=request?.body;
    // ComfyUI receives a graph with text substitutions. Arbitrary workflow
    // nodes are not proof that this client uploaded the chosen style image.
    if(connection?.imageProtocol==='comfy' || !body)return 0;
    if(typeof body.getAll==='function' && typeof body.entries==='function') {
        return [...body.getAll('image[]'),...body.getAll('image')].filter(fileImage).length;
    }
    const protocol=connection?.imageProtocol || 'nai';
    if(protocol==='nai') {
        const parameters=body.parameters ?? body.nai?.parameters;
        return list(parameters?.director_reference_images).filter(presentString).length +
            list(parameters?.director_reference_images_cached).filter(presentString).length;
    }
    if(protocol==='gemini') {
        return list(body.input).filter(part=>part?.type==='image' &&
            presentString(part.data) && /^image\//i.test(part.mime_type ?? part.mimeType ?? '')).length +
            list(body.contents).reduce((count,content)=>count+list(content?.parts).filter(inlineImage).length,0);
    }
    if(protocol==='qwen') {
        return list(body.input?.messages).reduce((count,message)=>count+
            list(message?.content).filter(part=>imageLocation(part?.image)).length,0);
    }
    if(protocol==='minimax') {
        return list(body.images).filter(imageLocation).length +
            list(body.subject_reference).filter(part=>imageLocation(part?.image_file)).length;
    }
    if(protocol==='grok')return countLocations(body.image)+countLocations(body.images);
    // Seedream and explicitly selected Qwen-compatible OpenAI routes use image.
    if(protocol==='seedream' || protocol==='openai')return countLocations(body.image)+countLocations(body.images);
    return 0;
}

/** A compact receipt; never retains keys, prompts, image URLs or image bytes. */
export function requestStyleTrace(connection,style,request) {
    const mode=style?.artist?'artist':style?.reference?'reference':'default';
    const name=mode==='artist'?(style.artist.name || style.name || '画师串'):
        mode==='reference'?(style.name || '参考画风'):'默认画风';
    const imageCount=bodyImageCount(connection,request);
    const declaredStyle=request?.styleImage===true;
    const characters=request?.referenceUsage?.characters;
    if(declaredStyle && !imageCount)throw Error('请求标记已附画风原图，但最终请求正文没有图片，已停止提交。');
    if(declaredStyle && mode!=='reference')throw Error('请求附图状态与当前画风模式不一致，已停止提交。');
    if(declaredStyle && request?.referenceUsage?.style===false)throw Error('请求的画风附图标记互相冲突，已停止提交。');
    if(characters!==undefined) {
        if(!Number.isInteger(characters) || characters<0)throw Error('请求中的角色参考图数量无效，已停止提交。');
        if(imageCount<characters+Number(declaredStyle))throw Error('最终请求中的图片数量不足以同时包含角色参考与画风原图，已停止提交。');
    }
    return {
        mode,name:String(name),requestedImage:wantsStyleImage(connection,style),
        attachedImage:declaredStyle && imageCount>0,
        method:imageCount?(request?.referenceUsage?.method || 'image-input'):
            connection?.imageProtocol==='comfy'?'comfy-text':'text-only',
        imageCount,verification:'client-request'
    };
}
