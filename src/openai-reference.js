// Image-input adapters only. Endpoint/model approval for nonstandard aliases is
// owned by the connection UI, never inferred from an arbitrary display name.
// Checked 2026-12-03:
// https://developers.openai.com/api/reference/resources/images/methods/edit
// https://www.alibabacloud.com/help/en/model-studio/qwen-image-generation-and-editing-api-reference
// https://docs.grok.com/developers/model-capabilities/images/editing
import {QWEN_PROVIDER,qwenPromptBudgetInfo} from './qwen-provider.js';
import {seedreamFamily,seedreamOptions} from './seedream-provider.js';
import {minimaxPromptBudgetInfo} from './minimax-provider.js';
const MIB=1024*1024;
const GPT_IMAGE_LIMIT=50*MIB;
const QWEN_IMAGE_LIMIT=10*MIB;
const TOTAL_IMAGE_LIMIT=64*MIB;
const QWEN_TOTAL_IMAGE_LIMIT=32*MIB;
const SEEDREAM_IMAGE_LIMIT=30*MIB;
const APPROVED_MODES=new Set(['edits','qwen-json','grok-json','seedream-json','minimax-json']);
const IMAGE_TYPES=new Set(['image/png','image/jpeg','image/webp']);
const QWEN_21=new Set(['qwen-image-2.1-pro','qwen-image-2.1-turbo']);

export function isKnownGptImageModel(model) {
    return typeof model==='string' && /(?:^|[/:])(?:gpt-image(?:[-.:]|$)|chatgpt-image-latest(?::|$))/i.test(model.trim());
}

/** Explicit modes must already be approved for this particular address/model. */
export function openaiReferenceMode(connection) {
    if(connection?.imageProtocol!=='openai')return null;
    const selected=connection.openaiReferenceMode ?? 'auto';
    if(selected==='auto')return isKnownGptImageModel(connection.imageModel)?'edits':null;
    if(APPROVED_MODES.has(selected))return selected;
    throw Error('OpenAI 兼容原图参考方式无效，请重新选择。');
}

function modeCapacity(mode,model) {
    if(mode==='edits')return 4;
    if(mode==='qwen-json')return QWEN_21.has(model)?4:3;
    if(mode==='grok-json')return 4;
    if(mode==='seedream-json' || mode==='minimax-json')return 4;
    return 0;
}

export function openaiReferenceCapacity(connection) {
    return modeCapacity(openaiReferenceMode(connection),connection?.imageModel);
}

function imageValue(input) {return input?.image ?? input;}
function imageBytes(input,limit) {
    const image=imageValue(input);
    if(!image || !IMAGE_TYPES.has(image.type))throw Error('参考原图只支持 PNG、JPEG 或 WebP。');
    const blob=image.blob;
    if(!blob || typeof blob.arrayBuffer!=='function' || !Number.isFinite(blob.size) || blob.size<=0 || blob.size>limit) {
        throw Error('参考原图不存在、为空或超过单图 '+Math.round(limit/MIB)+' MiB 限额。');
    }
    if(blob.type && (!IMAGE_TYPES.has(blob.type) || blob.type!==image.type))throw Error('参考原图文件格式与图片声明不一致。');
    return {image,blob};
}

function qwenImageUri(image,blob,label='Qwen 兼容',limit=QWEN_IMAGE_LIMIT) {
    const data=image.data;
    if(typeof data!=='string' || !data || data.length>Math.ceil(limit/3)*4 ||
        !/^[A-Za-z0-9+/]*={0,2}$/.test(data) || data.length%4===1)throw Error(label+'参考原图 Base64 无效或超过 '+Math.round(limit/MIB)+' MiB。');
    let raw;try{raw=atob(data);}catch{throw Error(label+'参考原图 Base64 无效。');}
    if(!raw.length || raw.length>limit || raw.length!==blob.size)throw Error(label+'参考图 Base64 字节长度与保存文件不一致，或超过 '+Math.round(limit/MIB)+' MiB。');
    return 'data:'+image.type+';base64,'+data;
}

function explicitDimensions(size,label) {
    const match=/^(\d+)x(\d+)$/.exec(size);
    const width=Number(match?.[1]),height=Number(match?.[2]);
    if(!match || !Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width<=0 || height<=0 || !Number.isSafeInteger(width*height)) throw Error(label+'尺寸须为有效的宽x高。');
    return {width,height,pixels:width*height,ratio:width/height};
}

function validateSeedreamBody(body) {
    if(body.prompt.length>64000)throw Error('Seedream 提示词超过工坊 64000 字符限额，本次未提交，原文未截短。');
    const family=seedreamFamily(body.model),options=seedreamOptions(body.model);
    if(body.size!==undefined && body.size!=='auto'){
        if(/^[1-4](?:\.5)?K$/.test(body.size)){
            if(!options.known || !options.resolutions.includes(body.size))throw Error('当前 Seedream 型号未确认支持所选尺寸等级，请使用明确像素尺寸或默认值。');
        }else{
            const {width,height,pixels,ratio}=explicitDimensions(body.size,'Seedream');
            // Client memory bound applies to aliases too; only a recognized
            // family establishes model-specific pixel constraints.
            const min=options.known?options.minPixels:1,max=family==='5.5'?4624220:options.known?options.maxPixels:16777216;
            if(width>4096 || height>4096 || pixels<min || pixels>max || ratio<1/16 || ratio>16)throw Error('Seedream 尺寸超出当前型号或工坊的像素范围，请选择默认值或对应协议的画幅。');
        }
    }
    if(body.sequential_image_generation!==undefined && options.known && !['4.0','4.5','5.0-lite'].includes(family))throw Error('当前 Seedream 型号不支持组图参数，请不要混用旧型号的组图字段。');
    if(body.mask!==undefined || body.markup!==undefined || body.stream===true || Number(body.partial_images)>0 || body.sequential_image_generation==='auto')throw Error('Seedream JSON 当前仅支持同步单图参考，不支持遮罩、流式或自动组图。');
    if(body.n!==undefined && body.n!==1)throw Error('Seedream JSON 每次请求只生成一张，批量张数由工坊逐张执行。');
}

function validateMinimaxBody(body,{final=false,references=false}={}) {
    if(['image-01','image-01-live'].includes(body.model))throw Error('MiniMax Image 01 使用旧版原生图片接口，不能使用 H3 JSON 模式；请改选 MiniMax 原生协议。');
    if(Array.from(body.prompt.trim()).length>32000)throw Error('MiniMax H3 提示词超过 32000 字符，本次未提交，原文未截短。');
    if(body.size!==undefined && body.size!=='auto'){
        const {pixels,ratio}=explicitDimensions(body.size,'MiniMax H3');
        if(pixels<655360 || pixels>20000000 || ratio<1/3 || ratio>3)throw Error('MiniMax H3 尺寸总像素须为 655360～20000000，长宽比须为 1:3～3:1。');
        if(body.aspect_ratio!==undefined || body.area!==undefined)throw Error('MiniMax H3 明确像素尺寸不能同时设置比例或 area。');
    }else if(body.aspect_ratio!==undefined){
        const match=/^(\d+):(\d+)$/.exec(body.aspect_ratio),a=Number(match?.[1]),b=Number(match?.[2]);
        if(!match || !Number.isInteger(a)||!Number.isInteger(b)||a<1||b<1||a>300||b>300||a/b<1/3||a/b>3)throw Error('MiniMax H3 比例须为有效的 X:Y，范围 1:3～3:1。');
    }
    if(body.area!==undefined && !['1K','2K','4K'].includes(body.area))throw Error('MiniMax H3 area 须为 1K、2K 或 4K。');
    if(body.mask!==undefined || body.markup!==undefined || body.stream===true || Number(body.partial_images)>0)throw Error('MiniMax H3 JSON 当前不支持遮罩、markup、流式或局部回图。');
    if(body.n!==undefined && body.n!==1)throw Error('MiniMax H3 JSON 每次请求只生成一张，批量张数由工坊逐张执行。');
    if(body.output_format!==undefined && body.output_format!=='png')throw Error('MiniMax H3 JSON 当前使用 PNG 回图。');
    if(final && !references){
        if(body.disable_prompt_enhanced!==true || (!body.size || body.size==='auto')&&!body.aspect_ratio)throw Error('MiniMax H3 纯文字须关闭扩写并指定明确尺寸或比例，本次未提交。');
        const budget=minimaxPromptBudgetInfo(body.prompt);
        if(budget.exceedsLimit)throw Error('MiniMax H3 关闭扩写时约前 4096 Token 生效；当前估算约 '+budget.estimatedTokens+' Token（仅近似估算）。本次未提交，也未改写或截短提示词。');
    }
}

function checkedBody(body) {
    if(!body || typeof body!=='object' || Array.isArray(body) || typeof body.model!=='string' || !body.model.trim() ||
        typeof body.prompt!=='string' || !body.prompt.trim())throw Error('附原图请求缺少模型或画面提示词。');
}

/** Validate the complete outgoing prompt without truncating source or style. */
export function validateOpenAIImageBody(body,mode,context) {
    checkedBody(body);
    const qwen=Object.hasOwn(QWEN_PROVIDER.models,body.model);
    if(qwen) {
        const budget=qwenPromptBudgetInfo(body.model,body.prompt);
        if(budget.exceedsLimit)throw Error('当前 Qwen-Image 提示词估算约 '+budget.estimatedTokens+' Token，超过本型号的 '+budget.limit+' Token（仅近似估算）。本次未提交，也未改写或截短提示词，请精简本轮画面或选择更长上下文型号。');
        if(QWEN_21.has(body.model) && body.response_format==='b64_json')throw Error('Qwen 2.1 兼容接口不支持 Base64 回图，请选择默认或 URL 回图格式。');
    }
    if(mode==='qwen-json' || qwen) {
        if(body.size!==undefined && body.size!=='auto') {
            const match=/^(\d+)x(\d+)$/.exec(body.size);
            const width=Number(match?.[1]),height=Number(match?.[2]);
            if(!match || width*height<512**2 || width*height>2048**2 || Math.max(width/height,height/width)>8)throw Error('Qwen 兼容接口尺寸须为 auto 或有效的宽x高，总像素在 512²～2048²、长宽比不超过 8:1。');
        }
    }
    if(mode==='grok-json') {
        if(body.size!==undefined && body.size!=='auto')throw Error('Grok JSON 参考接口不支持 OpenAI 的 size 参数。请选择“由服务商决定”，或改用 Grok 原生协议设置画幅与分辨率。');
        if(body.mask!==undefined || body.markup!==undefined || body.stream===true || Number(body.partial_images)>0)throw Error('Grok JSON 参考接口不支持遮罩、markup、流式或局部回图。');
        if(body.n!==undefined && (!Number.isInteger(body.n)||body.n<1||body.n>10))throw Error('Grok JSON 出图张数须为 1～10 的整数。');
    }
    if(mode==='seedream-json')validateSeedreamBody(body);
    if(mode==='minimax-json')validateMinimaxBody(body,context);
    return body;
}

/** Minimal OpenAI image-generation body; auto means the provider's default. */
export function buildOpenAIImageBody(connection,prompt) {
    const model=connection?.imageModel || connection?.naiModel;
    const body={model,prompt,n:1,
        ...(connection?.otherSize && connection.otherSize!=='auto'?{size:connection.otherSize}:{}),
        ...(connection?.otherReply==='b64_json' && !isKnownGptImageModel(model)?{response_format:'b64_json'}:{}),
        ...(Object.hasOwn(QWEN_PROVIDER.models,model) || connection?.openaiReferenceMode==='qwen-json'?{prompt_extend:false}:{})};
    if(connection?.openaiReferenceMode==='seedream-json'){
        const family=seedreamFamily(model);
        delete body.n;
        if(['4.0','4.5','5.0-lite'].includes(family)){body.sequential_image_generation='disabled';body.stream=false;}
        if(['5.5','5.0-pro','5.0-flash','5.0-lite'].includes(family))body.output_format='png';
    }
    if(connection?.openaiReferenceMode==='minimax-json'){
        Object.assign(body,{disable_prompt_enhanced:true,output_format:'png',stream:false,response_format:connection.otherReply==='b64_json'?'b64_json':'url'});
        if(body.size===undefined){body.aspect_ratio='2:3';body.area='2K';}
    }
    return validateOpenAIImageBody(body,connection?.openaiReferenceMode);
}

export function buildOpenAIReferenceRequest(body,inputs,mode) {
    if(!APPROVED_MODES.has(mode))throw Error('当前连接未确认可用的原图参考协议。');
    validateOpenAIImageBody(body,mode,{final:true,references:true});
    const capacity=modeCapacity(mode,body.model);
    if(!Array.isArray(inputs) || !inputs.length || inputs.length>capacity)throw Error('当前原图参考方式需要 1～'+capacity+' 张图片。');
    const json=mode!=='edits';
    const limit=mode==='seedream-json'?SEEDREAM_IMAGE_LIMIT:json?QWEN_IMAGE_LIMIT:GPT_IMAGE_LIMIT;
    const images=inputs.map(input=>({...imageBytes(input,limit),style:input?.style===true}));
    const total=images.reduce((sum,{blob})=>sum+blob.size,0),max=mode==='seedream-json'?TOTAL_IMAGE_LIMIT:json?QWEN_TOTAL_IMAGE_LIMIT:TOTAL_IMAGE_LIMIT;
    if(total>max)throw Error('参考原图总大小超过工坊的 '+Math.round(max/MIB)+' MiB 限额。');
    if(mode==='qwen-json') {
        if(body.mask!==undefined || body.markup!==undefined || body.stream===true || Number(body.partial_images)>0)throw Error('Qwen 兼容附图接口不支持遮罩、markup、流式或局部回图。');
        const uris=images.map(({image,blob})=>qwenImageUri(image,blob));
        return {path:'/images/generations',body:{...body,image:uris.length===1?uris[0]:uris,prompt_extend:false}};
    }
    if(mode==='grok-json') {
        const {size,...fields}=body;
        const refs=images.map(({image,blob})=>({type:'image_url',url:qwenImageUri(image,blob,'Grok JSON ')}));
        return {path:'/images/edits',body:{...fields,...(refs.length===1?{image:refs[0]}:{images:refs})}};
    }
    if(mode==='seedream-json'){
        const refs=images.map(({image,blob})=>qwenImageUri(image,blob,'Seedream JSON ',SEEDREAM_IMAGE_LIMIT));
        const {n,...fields}=body;
        return {path:'/images/generations',body:{...fields,image:refs.length===1?refs[0]:refs}};
    }
    if(mode==='minimax-json'){
        const {disable_prompt_enhanced,...fields}=body;
        const refs=images.map(({image,blob})=>({image_url:qwenImageUri(image,blob,'MiniMax H3 JSON ')}));
        const prepared={...fields,images:refs};
        if(new TextEncoder().encode(JSON.stringify(prepared)).length>TOTAL_IMAGE_LIMIT)throw Error('MiniMax H3 JSON 请求超过 64 MiB，未发送，请减少原图。');
        return {path:'/images/edits',body:prepared};
    }
    const fields={...body};
    if(isKnownGptImageModel(body.model))delete fields.response_format;
    // This knob is valid for 1.5. Newer models use native high input fidelity;
    // mini and unverified relay names must not receive an unsupported setting.
    if(/(?:^|[/:])gpt-image-1\.5(?:-\d{4}-\d{2}-\d{2})?$/i.test(body.model))fields.input_fidelity='high';
    else if(isKnownGptImageModel(body.model))delete fields.input_fidelity;
    const form=new FormData();
    for(const [name,value]of Object.entries(fields))if(value!==undefined && value!==null) {
        if(typeof value!=='string' && typeof value!=='number' && typeof value!=='boolean')throw Error('OpenAI 附图请求包含不支持的嵌套参数。');
        form.set(name,String(value));
    }
    for(const {image,blob,style}of images){
        const extension=({'image/png':'png','image/webp':'webp','image/jpeg':'jpg'})[blob.type || image.type];
        form.append('image[]',blob,(style?'style.':'character.')+extension);
    }
    return {path:'/images/edits',body:form};
}
