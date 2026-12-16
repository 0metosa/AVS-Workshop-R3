// Conservative 4.5 Full / 5 Full client controls. The shared six sampler
// choices appear in the pinned NAI implementations; no V3-only SMEA/DDIM or
// unverified extra model variants are inferred from a generic API schema.
const samplers=Object.freeze({
    k_euler_ancestral:'Euler Ancestral',
    k_euler:'Euler',
    k_dpmpp_2m:'DPM++ 2M',
    k_dpmpp_2m_sde:'DPM++ 2M SDE',
    k_dpmpp_sde:'DPM++ SDE',
    k_dpmpp_2s_ancestral:'DPM++ 2S Ancestral'
});
export const NAI_ADVANCED_SAMPLERS=Object.freeze({
    'nai-diffusion-4-5-full':samplers,
    'nai-diffusion-5-full':samplers
});

export const NAI_ADVANCED_DEFAULTS=Object.freeze({
    noiseSchedule:'karras',decrisper:false,brownian:true,eulerBug:false,useOrder:true,extraJson:''
});

const schedules=new Set(['karras','exponential','polyexponential']);
const booleans=['decrisper','brownian','eulerBug','useOrder'];
const allowed=new Set([...Object.keys(NAI_ADVANCED_DEFAULTS),'skipCfgAboveSigma']);
const extraBytes=32768,extraFields=128;
const own=(value,key)=>Object.hasOwn(value,key);
const plain=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)&&
    [Object.prototype,null].includes(Object.getPrototypeOf(value));
const fail=message=>{throw Error('NAI 高级参数：'+message);};
const keyOf=value=>value.replace(/[^a-z0-9]/gi,'').toLowerCase();

// Expert JSON is a flat scalar parameter record, not a second request body.
// Managed fields must use their validated controls; prompts and references can
// never be replaced by an apparently unrelated advanced-parameter setting.
const managed=new Set([
    'width','height','seed','extranoiseseed','sampler','steps','scale','cfgrescale','nsamples',
    'noiseschedule','dynamicthresholding','preferbrownian','deliberateeulerancestralbug',
    'skipcfgabovesigma','useorder','usecoords','paramsversion','imageformat',
    'quality','qualitytoggle','ucpreset','taghintqt','taghintucpreset',
    'input','positive','negative','model','action','parameters','stream','key','prototype','constructor','proto','tojson'
]);
const sensitive=/(?:prompt|caption|character|reference|image|mask|text|conditioning|auth|apikey|accesskey|secret|password|token|credential|cookie|header|endpoint|url|uri|host|origin|proxy|routing|route|method|path|redirect|transport|fetch)/i;

function dataEntries(value,label) {
    if(!plain(value))fail(label+'须为普通 JSON 对象。');
    const descriptors=Object.getOwnPropertyDescriptors(value);
    if(Object.getOwnPropertySymbols(value).length || Object.values(descriptors).some(descriptor=>
        !descriptor.enumerable || !own(descriptor,'value')))fail(label+'只接受 JSON 数据字段。');
    return Object.entries(descriptors).map(([key,descriptor])=>[key,descriptor.value]);
}

function readExtra(value) {
    if(value===undefined || value==='')return {json:'',parameters:{}};
    let object=value;
    if(typeof value==='string') {
        if(value.length>extraBytes || new TextEncoder().encode(value).length>extraBytes)fail('专家 JSON 最多 32 KiB。');
        if(!value.trim())return {json:'',parameters:{}};
        try {object=JSON.parse(value);} catch {fail('专家 JSON 格式不正确。');}
    }
    const entries=dataEntries(object,'专家 JSON');
    if(entries.length>extraFields)fail('专家 JSON 最多 '+extraFields+' 个标量字段。');
    const parameters={};
    for(const [key,item] of entries) {
        const normalized=keyOf(key);
        if(managed.has(normalized) || sensitive.test(normalized))fail('专家 JSON 不能设置受保护字段：'+key+'。');
        if(!/^[a-z][a-z0-9_-]{0,79}$/i.test(key))fail('专家 JSON 字段名须为最多 80 字符的英文字母、数字、连字符或下划线。');
        if(item!==null && !['string','number','boolean'].includes(typeof item))fail('专家 JSON 只接受字符串、有限数字、布尔值或 null，不接受嵌套对象或数组。');
        if(typeof item==='number'&&!Number.isFinite(item))fail('专家 JSON 数字必须有限。');
        if(typeof item==='string'&&/^\s*(?:Bearer|Basic)\s+\S+/i.test(item))fail('专家 JSON 不接受认证信息。');
        parameters[key]=item;
    }
    const json=entries.length?JSON.stringify(parameters):'';
    if(json.length>extraBytes || new TextEncoder().encode(json).length>extraBytes)fail('专家 JSON 最多 32 KiB。');
    return {json,parameters};
}

/** Normalize only authored options. Optional sigma remains absent unless set.
 * V5's non-Karras behavior differs between clients; this client deliberately
 * accepts only Karras for V5, not a claim about every compatible provider.
 */
export function normalizeNaiAdvanced(value,model) {
    const entries=value===undefined || value===null?[]:dataEntries(value,'设置');
    for(const [key] of entries)if(!allowed.has(key))fail('不支持的设置字段：'+key+'。');
    const input=Object.fromEntries(entries),result={...NAI_ADVANCED_DEFAULTS};
    if(input.noiseSchedule!==undefined) {
        if(typeof input.noiseSchedule!=='string'||!schedules.has(input.noiseSchedule.trim()))fail('噪声调度须为 karras、exponential 或 polyexponential。');
        result.noiseSchedule=input.noiseSchedule.trim();
    }
    if(model==='nai-diffusion-5-full'&&result.noiseSchedule!=='karras')fail('当前客户端对 NAI 5 仅接入 Karras；其它调度的服务商行为尚未确认。');
    for(const key of booleans)if(input[key]!==undefined) {
        if(typeof input[key]!=='boolean')fail(key+' 须为布尔值。');
        result[key]=input[key];
    }
    if(input.skipCfgAboveSigma!==undefined) {
        const sigma=input.skipCfgAboveSigma;
        if(sigma!==null&&(typeof sigma!=='number'||!Number.isFinite(sigma)||sigma<0))fail('跳过引导阈值须为非负有限数字或 null。');
        result.skipCfgAboveSigma=sigma;
    }
    result.extraJson=readExtra(input.extraJson).json;
    return result;
}

/** Apply before transport wrapping and artist-request authorization is recorded.
 * Undefined fields leave existing wire values intact. Default options do not
 * add an absent default field (including negative-prompt use_order).
 */
export function applyNaiAdvanced(body,value) {
    if(!plain(body)||!plain(body.parameters))fail('请求须包含原生 parameters 对象。');
    const model=own(NAI_ADVANCED_SAMPLERS,body.model)?body.model:
        body.parameters.params_version===4?'nai-diffusion-5-full':undefined;
    const normalized=normalizeNaiAdvanced(value,model);
    const copy=structuredClone(body),parameters=copy.parameters;
    if(value===undefined||value===null)return copy;
    const provided=Object.fromEntries(dataEntries(value,'设置'));
    const set=(target,wire,name)=>{
        if(provided[name]===undefined)return;
        const selected=normalized[name];
        if(!own(target,wire)&&selected===NAI_ADVANCED_DEFAULTS[name])return;
        target[wire]=selected;
    };
    set(parameters,'noise_schedule','noiseSchedule');
    set(parameters,'dynamic_thresholding','decrisper');
    set(parameters,'prefer_brownian','brownian');
    set(parameters,'deliberate_euler_ancestral_bug','eulerBug');
    if(provided.useOrder!==undefined) {
        for(const key of ['v4_prompt','v4_negative_prompt']) {
            if(plain(parameters[key]))set(parameters[key],'use_order','useOrder');
        }
    }
    if(provided.skipCfgAboveSigma!==undefined)parameters.skip_cfg_above_sigma=normalized.skipCfgAboveSigma;
    const extras=readExtra(normalized.extraJson).parameters;
    for(const [key,item] of Object.entries(extras))parameters[key]=item;
    return copy;
}
