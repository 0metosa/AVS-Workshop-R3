import {readArtistString,ARTIST_NAME_LIMIT} from './anime-art.js';
import {NAI_ADVANCED_SAMPLERS,normalizeNaiAdvanced} from './nai-advanced.js';
import {normalizeImportedRecipe} from './artist-import-state.js';

const LIMIT=2*1024*1024,MAX_ENTRIES=200;
const MODELS=['nai-diffusion-4-5-full','nai-diffusion-5-full'];
const forbidden=new Set(['__proto__','prototype','constructor']);
const credentials=/(?:^(?:key|token|password|authorization|secret|credentials?|cookie|headers?)$|(?:password|authorization|secret|credentials?)(?:[_-]?headers?)?$|(?:api|access|refresh|auth|image|nai|vision|other|comfy|grok|gemini|seedream|qwen|minimax)[_-]?(?:key|token)$)/i;
const location=/(?:url|uri|base|endpoint|host|proxy)$/i;
const pixels=/(?:^(?:image|images|mask|blob|pixelData|naiData|vibes)$|reference.*(?:image|encoding)|(?:image|mask)_data)/i;
const record=value=>!!value && typeof value==='object' && !Array.isArray(value);
const own=(value,key)=>!!value && Object.hasOwn(value,key);
const fail=message=>{throw Error('画师串导入：'+message);};
const bytes=value=>new TextEncoder().encode(value).length;
const warn=(list,value)=>{if(!list.includes(value))list.push(value);};

function jsonData(value,{sanitize=false,maxBytes=LIMIT,maxString=LIMIT,maxNodes=25000,maxDepth=24}={}) {
    let nodes=0;
    function visit(item,depth) {
        if(++nodes>maxNodes || depth>maxDepth)fail('配置层级或条目过多。');
        if(item===null || typeof item==='boolean')return item;
        if(typeof item==='number'){if(!Number.isFinite(item))fail('包含无效数字。');return item;}
        if(typeof item==='string'){
            if(bytes(item)>maxString)fail('单项数据过长。');
            if(sanitize && /^\s*(?:Bearer|Basic)\s+\S+/i.test(item))return '[已移除认证内容]';
            return item;
        }
        if(!item || typeof item!=='object')fail('只接受普通 JSON 数据。');
        if(!Array.isArray(item) && ![Object.prototype,null].includes(Object.getPrototypeOf(item)))fail('不接受自定义对象。');
        const descriptors=Object.getOwnPropertyDescriptors(item);
        if(Object.getOwnPropertySymbols(item).length || Object.entries(descriptors).some(([key,d])=>
            !(Array.isArray(item)&&key==='length') && (!d.enumerable || !Object.hasOwn(d,'value'))))fail('不接受访问器或隐藏字段。');
        if(Array.isArray(item))return item.map(child=>visit(child,depth+1));
        const result={};
        for(const [key,descriptor]of Object.entries(descriptors)) {
            if(forbidden.has(key))fail('包含不允许的原型字段。');
            if(sanitize && (credentials.test(key) || location.test(key) || pixels.test(key)))continue;
            if(descriptor.value!==undefined)result[key]=visit(descriptor.value,depth+1);
        }
        return result;
    }
    const result=visit(value,0);
    if(bytes(JSON.stringify(result))>maxBytes)fail('数据超过读取上限。');
    return result;
}

function parseJSON(text) {
    try {return JSON.parse(text,(key,value)=>{if(forbidden.has(key))fail('包含不允许的原型字段。');return value;});}
    catch {fail('JSON 格式错误或包含不允许的字段。');}
}

function objectValue(value) {
    if(record(value))return value;
    if(typeof value==='string' && /^\s*\{/.test(value)) {
        const parsed=parseJSON(value);if(record(parsed))return parsed;
    }
    return {};
}

function canonicalModel(value) {
    if(typeof value!=='string')return undefined;
    const normalized=value.trim().toLowerCase();
    if(MODELS.includes(normalized))return normalized;
    const label=normalized.replace(/[_-]+/g,' ');
    if(/\b(?:nai|novelai)\b/.test(label) && /\bfull\b/.test(label)) {
        if(/\bv?4[ .]5\b/.test(label))return MODELS[0];
        if(/\bv?5\b/.test(label) && !/\b4[ .]5\b/.test(label))return MODELS[1];
    }
    return undefined;
}

function flatten(value,depth=0) {
    if(!record(value) || depth>8)return {};
    let result={...value};
    for(const key of ['data','metadata','generation','nai','params','draw']) {
        const child=objectValue(value[key]);
        if(Object.keys(child).length)result={...result,...flatten(child,depth+1)};
    }
    const frozen=value.naiParameterDecision?.effective;
    const parameters=objectValue(value.parameters),actual=Object.keys(parameters).length?flatten(parameters,depth+1):{};
    const overlay=fields=>{
        result={...result,...fields};
        for(const aliases of [['rescale','cfg_rescale','cfgRescale'],['scale','cfg_scale','cfg']]) {
            const explicit=selection(fields,aliases);
            if(explicit!==undefined)for(const alias of aliases)if(alias!==explicit)delete result[alias];
        }
    };
    // effective records the actual selected six fields; native wire parameters
    // remain stronger evidence than that local decision or an old UI snapshot.
    if(record(frozen))overlay(Object.fromEntries(['width','height','steps','scale','rescale','sampler'].filter(key=>own(frozen,key)).map(key=>[key,frozen[key]])));
    overlay(actual);
    if(record(value.naiAdvanced))result={...result,...value.naiAdvanced};
    if(record(value.quality))result={...result,...value.quality};
    return result;
}

function firstText(...values) {return values.find(value=>typeof value==='string');}
function positiveOf(value,depth=0) {
    if(!record(value) || depth>8)return undefined;
    const positive=[value.positive,value.prompt,value.input,value.artistString,value.text,value.fixedPrompt,value.v4_prompt?.caption?.base_caption]
        .find(item=>typeof item==='string' && item.trim());
    if(positive!==undefined)return positive;
    for(const key of ['parameters','params','generation','nai','data','metadata','Comment','comment']) {
        const child=objectValue(value[key]);if(!Object.keys(child).length)continue;
        const found=positiveOf(child,depth+1);if(found!==undefined)return found;
    }
}
function negativeOf(value,depth=0) {
    if(!record(value) || depth>8)return undefined;
    const result=firstText(value.negative,value.uc,value.negative_prompt,value.negativePrompt,value.undesiredContent,value.v4_negative_prompt?.caption?.base_caption);
    if(result!==undefined)return result;
    for(const key of ['parameters','params','generation','nai','data','metadata','Comment','comment']) {
        const child=objectValue(value[key]);if(!Object.keys(child).length)continue;
        const found=negativeOf(child,depth+1);if(found!==undefined)return found;
    }
}

function sampler(value) {
    if(typeof value!=='string')return undefined;
    const exact=value.trim();if(Object.hasOwn(NAI_ADVANCED_SAMPLERS[MODELS[0]],exact))return exact;
    return ({euler:'k_euler','euler a':'k_euler_ancestral','euler ancestral':'k_euler_ancestral',
        'dpm++ 2m':'k_dpmpp_2m','dpm++ 2m sde':'k_dpmpp_2m_sde','dpm++ sde':'k_dpmpp_sde','dpm++ 2s a':'k_dpmpp_2s_ancestral'})[exact.toLowerCase()];
}
const number=value=>typeof value==='number'?value:typeof value==='string' && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim())?Number(value):NaN;
const selection=(value,keys)=>keys.find(key=>own(value,key));

function technicalConflicts(value) {
    const groups=[['width'],['height'],['steps'],['scale','cfg_scale','cfg'],['rescale','cfg_rescale','cfgRescale'],['sampler'],
        ['noiseSchedule','noise_schedule','schedule'],['decrisper','dynamic_thresholding'],['brownian','prefer_brownian'],
        ['eulerBug','deliberate_euler_ancestral_bug'],['useOrder'],['skipCfgAboveSigma','skip_cfg_above_sigma'],
        ['qualityToggle'],['ucPreset'],['tag_hint_qt'],['tag_hint_uc_preset'],['seed'],['count','n_samples','batch_size']];
    const collected=new Map();
    function visit(item,path,depth) {
        if(!record(item)||depth>8)return;
        for(const aliases of groups)for(const key of aliases)if(own(item,key) && (item[key]===null || ['string','number','boolean'].includes(typeof item[key]))) {
            const field=aliases[0],list=collected.get(field) ?? [];
            list.push({path:path?path+'.'+key:key,value:item[key]});collected.set(field,list);
        }
        for(const key of ['data','metadata','generation','nai','params','draw','parameters','naiAdvanced','quality']) {
            const child=objectValue(item[key]);if(Object.keys(child).length)visit(child,path?path+'.'+key:key,depth+1);
        }
        if(record(item.naiParameterDecision?.effective))visit(item.naiParameterDecision.effective,path?path+'.naiParameterDecision.effective':'naiParameterDecision.effective',depth+1);
    }
    visit(value,'',0);
    return [...collected].filter(([,values])=>new Set(values.map(item=>JSON.stringify(item.value))).size>1)
        .map(([field,values])=>({field,values}));
}

function recipeOf(value,context) {
    const source=flatten(value),warnings=[],presentFields=[],draw={},naiAdvanced={},quality={},used=new Set(),origins={};
    const producer=[source.software,source.Software,source.producer,context.producer,
        typeof source.source==='string' && /novelai/iu.test(source.source)?source.source:undefined]
        .find(value=>typeof value==='string' && value.trim());
    const modelName=firstText(source.model,source.imageModel,context.modelName);
    const model=canonicalModel(modelName) ?? canonicalModel(source.naiModel) ?? canonicalModel(source.format);
    const naiSource=!!model || context.naiSource===true || source.naiSource===true ||
        typeof producer==='string' && /novelai|\bnai\b/iu.test(producer) || source.imageProtocol==='nai';
    const info={kind:context.kind,label:context.label,
        ...(modelName!==undefined?{modelName:modelName.slice(0,200)}:{}),...(producer?{producer:producer.slice(0,200)}:{})};
    const assign=(target,key,aliases,check,convert=value=>value)=>{
        const origin=selection(source,aliases);if(origin===undefined)return;
        used.add(origin);const converted=convert(source[origin]);
        if(check(converted)){target[key]=converted;const path=(target===draw?'draw.':target===naiAdvanced?'naiAdvanced.':'quality.')+key;presentFields.push(path);origins[path]=origin;}
        else {used.delete(origin);warn(warnings,'UNSUPPORTED_PARAMETER: '+origin);}
    };
    // Some clients store an explicitly authored canvas as one string. Expand
    // only when the separate native dimensions are absent; retain the source
    // spelling as evidence rather than guessing a preset from its name.
    const sizeKey=selection(source,['resolution','size']);
    if(sizeKey!==undefined && typeof source[sizeKey]==='string') {
        const size=/^\s*(\d+)\s*[x×*]\s*(\d+)\s*$/.exec(source[sizeKey]);
        if(size) {
            if(!own(source,'width'))source.width=Number(size[1]);
            if(!own(source,'height'))source.height=Number(size[2]);
        }
    }
    for(const [key,aliases,min,max,integer]of [
        ['width',['width'],64,2048,true],['height',['height'],64,2048,true],['steps',['steps'],1,50,true],
        ['scale',['scale','cfg_scale','cfg'],0,100,false],['rescale',['rescale','cfg_rescale','cfgRescale'],0,1,false]])
        assign(draw,key,aliases,n=>Number.isFinite(n)&&n>=min&&n<=max&&(!integer||Number.isInteger(n))&&(!['width','height'].includes(key)||n%64===0),number);
    assign(draw,'sampler',['sampler'],value=>typeof value==='string',sampler);
    assign(naiAdvanced,'noiseSchedule',['noiseSchedule','noise_schedule','schedule'],value=>['karras','exponential','polyexponential'].includes(value),value=>typeof value==='string'?value.trim():value);
    for(const [key,aliases]of [['decrisper',['decrisper','dynamic_thresholding']],['brownian',['brownian','prefer_brownian']],
        ['eulerBug',['eulerBug','deliberate_euler_ancestral_bug']],['useOrder',['useOrder']]])
        assign(naiAdvanced,key,aliases,value=>typeof value==='boolean');
    if(!own(source,'useOrder') && typeof source.v4_prompt?.use_order==='boolean') {
        naiAdvanced.useOrder=source.v4_prompt.use_order;presentFields.push('naiAdvanced.useOrder');
    }
    assign(naiAdvanced,'skipCfgAboveSigma',['skipCfgAboveSigma','skip_cfg_above_sigma'],value=>value===null || Number.isFinite(value)&&value>=0,value=>value===null?null:number(value));
    assign(naiAdvanced,'extraJson',['extraJson'],value=>typeof value==='string');
    const unuse=(group,key,path)=>{delete group[key];const index=presentFields.indexOf(path);if(index>=0)presentFields.splice(index,1);used.delete(origins[path]);warn(warnings,'UNSUPPORTED_PARAMETER: '+(origins[path] ?? path));};
    for(const [key,value]of Object.entries(naiAdvanced)) {
        try {normalizeNaiAdvanced({[key]:value},model);}
        catch {unuse(naiAdvanced,key,'naiAdvanced.'+key);}
    }
    if(draw.width && draw.height && draw.width*draw.height>3145728) {
        unuse(draw,'width','draw.width');unuse(draw,'height','draw.height');
        warn(warnings,'UNSUPPORTED_CANVAS: 来源像素总量超出当前客户端范围，未缩放或截断。');
    }
    assign(quality,'qualityToggle',['qualityToggle'],value=>typeof value==='boolean');
    if(!own(source,'qualityToggle') && typeof source.quality==='boolean') {quality.qualityToggle=source.quality;presentFields.push('quality.qualityToggle');used.add('quality');}
    for(const key of ['ucPreset','tag_hint_qt','tag_hint_uc_preset'])assign(quality,key,[key],value=>Number.isSafeInteger(value)&&value>=0&&value<=255,number);
    const seedKey=selection(source,['seed']),seed=seedKey===undefined?undefined:number(source[seedKey]);
    const countKey=selection(source,['count','n_samples','batch_size']),count=countKey===undefined?undefined:number(source[countKey]);
    const result={version:1,enabled:true,naiSource,source:info,draw,naiAdvanced,quality,presentFields,warnings};
    if(model){result.model=model;presentFields.push('model');}
    else if(modelName)warn(warnings,'UNKNOWN_MODEL: 已保存来源型号，未猜测 NovelAI 参数格式。');
    if(seedKey!==undefined) {
        if(Number.isSafeInteger(seed)&&seed>=0&&seed<=4294967295){result.seed=seed;presentFields.push('seed');used.add(seedKey);}
        else warn(warnings,'UNSUPPORTED_PARAMETER: seed');
    }
    if(countKey!==undefined) {
        if(Number.isInteger(count)&&count>=1&&count<=4){result.count=count;presentFields.push('count');used.add(countKey);}
        else warn(warnings,'UNSUPPORTED_PARAMETER: '+countKey);
    }
    const qualityText=firstText(context.qualityText,value.qualityText,typeof value.quality==='string'?value.quality:undefined);
    if(qualityText!==undefined) {result.qualityText=qualityText;presentFields.push('qualityText');used.add('quality');used.add('qualityText');}
    const ignored=new Set(['name','id','positive','prompt','input','artistString','text','fixedPrompt','fixedPrompt_end','negative','negativePrompt','negative_prompt','uc','undesiredContent',
        'model','imageModel','naiModel','format','version','enabled','naiSource','software','Software','producer','source','params','parameters','draw','naiAdvanced','qualityText',
        'data','metadata','generation','Comment','comment','mode','template','note','collection','previewPath','images']);
    const unused=Object.fromEntries(Object.entries(source).filter(([key])=>!used.has(key)&&!ignored.has(key)));
    const conflicts=technicalConflicts(value);
    if(conflicts.length){unused.sourceConflicts=conflicts;warn(warnings,'TECHNICAL_FIELD_CONFLICT: 来源技术字段冲突，按实际 parameters、有效决策、旧快照的顺序读取；冲突路径与原值已归档。');}
    if(typeof unused.extraJson==='string' && /^\s*\{/.test(unused.extraJson)) {
        try {unused.extraJson=jsonData(parseJSON(unused.extraJson),{sanitize:true,maxBytes:65536,maxString:16384,maxNodes:2000,maxDepth:12});}
        catch {unused.extraJson='[无法安全归档的专家 JSON]';warn(warnings,'UNSUPPORTED_PARAMETER: extraJson');}
    }
    result.retained=jsonData(unused,{sanitize:true,maxBytes:65536,maxString:16384,maxNodes:2000,maxDepth:12});
    if(Object.keys(result.retained).length)warn(warnings,'RETAINED_PARAMETERS: 部分来源字段已保留归档，不会冒充已生效参数。');
    if(Object.keys(unused).some(key=>credentials.test(key)||location.test(key)||pixels.test(key)))warn(warnings,'SENSITIVE_FIELDS_REMOVED');
    jsonData(result,{maxBytes:65536,maxString:16384,maxNodes:2000,maxDepth:12});
    return normalizeImportedRecipe(result);
}

function webui(text) {
    const settings=[...text.matchAll(/\r?\nSteps:\s*\d+[^\r\n]*(?:\r?\n|$)/g)].at(-1);
    const body=settings?text.slice(0,settings.index):text,marker=/\r?\nNegative prompt:[ \t]?/.exec(body);
    if(!settings && !marker)return {positive:text,negative:''};
    const result={positive:marker?body.slice(0,marker.index):body,negative:marker?body.slice(marker.index+marker[0].length):''};
    if(settings) {
        for(const [label,key]of [['Steps','steps'],['Seed','seed'],['CFG scale','scale'],['CFG rescale','cfg_rescale']]) {
            const value=new RegExp('(?:^|,\\s*)'+label+':\\s*([^,\\r\\n]+)').exec(settings[0].trim())?.[1];if(value!==undefined)result[key]=value;
        }
        for(const [label,key]of [['Sampler','sampler'],['Model','model'],['Schedule type','noise_schedule']]) {
            const value=new RegExp('(?:^|,\\s*)'+label+':\\s*([^,\\r\\n]+)').exec(settings[0].trim())?.[1];if(value!==undefined)result[key]=value;
        }
        const size=/\bSize:\s*(\d+)[x×](\d+)/.exec(settings[0]);if(size){result.width=size[1];result.height=size[2];}
    }
    return result;
}

/** Decode locally without writing settings, changing a route, or calling a model. */
export function decodeArtistImport(input) {
    if(!record(input))fail('缺少文件数据。');
    const supplied=jsonData(input,{maxBytes:LIMIT*3}),filename=typeof supplied.filename==='string'?supplied.filename:'导入画师串';
    const title=filename.replace(/\.[^.]+$/,'').trim().slice(0,ARTIST_NAME_LIMIT) || '导入画师串';
    const entries=[],warnings=[];
    const base={kind:supplied.metadata!==undefined?'image':'file',label:filename.slice(0,500)};
    function add(value,context={}) {
        if(entries.length>=MAX_ENTRIES)fail('一次最多导入 200 条画师串。');
        const ctx={...base,...context},positive=positiveOf(value);
        if(typeof positive!=='string' || !positive.trim())fail('条目缺少正面画师串。');
        const artist={...readArtistString({name:firstText(value.name,ctx.name) || title,positive,
            negative:negativeOf(value) ?? ctx.negative ?? ''}),mode:'raw'};
        const source={...(ctx.global ?? {}),...value};
        const recipe=recipeOf(source,ctx);
        const meaningful=recipe.model || recipe.source.modelName || recipe.source.producer || recipe.presentFields.length || Object.keys(recipe.retained).length;
        entries.push({artist,...(meaningful?{recipe}:{})});
        for(const warning of recipe.warnings)warn(warnings,warning);
    }
    function collect(value,context={},depth=0) {
        if(depth>12)fail('导入结构过深。');
        if(Array.isArray(value)){for(const item of value)collect(item,context,depth+1);return;}
        if(!record(value))fail('条目须为 JSON 对象。');
        if(value.format==='avs-artist-recipe') {
            if(value.version!==1 || !record(value.artist))fail('不支持的 AVS 画师配方版本。');
            const artist={...readArtistString(value.artist),mode:'raw'};
            let recipe;
            if(value.recipe!==undefined) {
                if(!record(value.recipe) || value.recipe.version!==1)fail('画师参数配方版本无效。');
                recipe=normalizeImportedRecipe(jsonData(value.recipe,{sanitize:true,maxBytes:65536,maxString:16384,maxNodes:2000,maxDepth:12}));
            }
            if(entries.length>=MAX_ENTRIES)fail('一次最多导入 200 条画师串。');
            entries.push({artist,...(recipe?{recipe}:{})});
            for(const warning of recipe?.warnings ?? [])warn(warnings,warning);
            return;
        }
        if(value.app==='zhiku-pack' && Array.isArray(value.items)) {
            if(value.version!==1)fail('不支持的智库画师包版本。');
            for(const item of value.items)add(item,{...context,producer:'zhiku-pack'});return;
        }
        if(record(value.content) && typeof value.content.artistString==='string') {
            add({...value.content,name:value.name},{...context,producer:'shared-artist-recipe'});return;
        }
        if(record(value.nai) && Array.isArray(value.nai.artistPresets)) {
            const global={...value.nai};delete global.artistPresets;
            for(const item of value.nai.artistPresets) {
                if(!record(item) || !positiveOf(item)?.trim()){warn(warnings,'EMPTY_ARTIST_SKIPPED');continue;}
                const negative=typeof item.negative==='string' && item.negative.trim()?item.negative:firstText(global.undesiredContent,global.negativePrompt) ?? '';
                add({...item,negative},{...context,global,naiSource:true,producer:'ST-BaiBai-Image',
                    qualityText:typeof item.quality==='string' && item.quality.trim()?item.quality:typeof global.qualityTags==='string'?global.qualityTags:undefined});
            }
            return;
        }
        if(value.format==='witch-paintbox-config') {
            if(![1,2].includes(value.version) || !['artists','all'].includes(value.kind) || !record(value.data))fail('不支持的魔女画匣画师包版本或类型。');
            function witch(profile,provider='novelai') {
                if(!record(profile))return;
                const library=Array.isArray(profile.artists)?profile.artists:Array.isArray(profile.artists?.artists)?profile.artists.artists:[];
                const global=record(profile.parameters)?{parameters:profile.parameters}:{};
                for(const item of library) {
                    if(!record(item) || !positiveOf(item)?.trim()){warn(warnings,'EMPTY_ARTIST_SKIPPED');continue;}
                    add(item,{...context,global,producer:'witch-paintbox/'+provider,naiSource:provider==='novelai'});
                }
                if(!library.length && typeof profile.positive==='string' && profile.positive.trim())add(profile,{...context,global,producer:'witch-paintbox/'+provider,naiSource:provider==='novelai'});
            }
            if(value.kind==='artists')witch(value.version===1?value.data.artists:value.data.artists,value.version===1?'novelai':value.data.provider ?? 'novelai');
            else if(value.version===1)witch(value.data.image);
            else for(const [provider,profile]of Object.entries(value.data.image?.profiles ?? {}))witch(profile,provider);
            return;
        }
        if(record(value.yushe)) {
            for(const [name,item]of Object.entries(value.yushe))if(record(item))add(item,{...context,name,producer:'st-chatu8',naiSource:true,qualityText:item.fixedPrompt_end});return;
        }
        const settings=record(value.settings)?value.settings:value;
        if(Array.isArray(settings.artistStrings)) {
            for(const item of settings.artistStrings) {
                const matches=Object.values(settings.styleBindings ?? {}).filter(bound=>bound?.style?.kind==='artist' && bound.style.id===item.id);
                if(matches.length)for(const bound of matches)add({...item,...bound.connection,draw:bound.draw},{...context,producer:'AVS workshop',naiSource:bound.connection?.imageProtocol==='nai'});
                else add(item,{...context,producer:'AVS workshop'});
            }
            return;
        }
        add(value,context);
    }
    if(supplied.metadata!==undefined) {
        const metadata=supplied.metadata;
        if(!record(metadata))fail('图片未提供可读取的元数据。');
        const merged={...metadata,...(record(metadata.generation)?{parameters:metadata.generation}:{})};
        add(merged,{producer:metadata.generation?.software ?? metadata.generation?.Software});
        warn(warnings,'IMAGE_METADATA_IS_NOT_PIXEL_STYLE: 此入口读取原文与参数，不替代看图提炼画风。');
    } else {
        if(typeof supplied.text!=='string' || bytes(supplied.text)>LIMIT)fail('文件须为 2 MiB 以内的文本。');
        const text=supplied.text.replace(/^\uFEFF/,'');
        if(/\.txt$/i.test(filename))add(webui(text));
        else if(/\.json$/i.test(filename) || /^[\s]*[\[{]/.test(text))collect(jsonData(parseJSON(text)));
        else fail('请选择 TXT、JSON 或含生成元数据的图片。');
    }
    if(!entries.length)fail('没有找到可导入的画师串。');
    return {version:1,entries,warnings};
}

/** Native portable package. No endpoint, credential or reference permission is exported. */
export function encodeArtistRecipe(artist,recipe) {
    const value={format:'avs-artist-recipe',version:1,artist:{...readArtistString(artist),mode:'raw'}};
    if(recipe!==undefined) {
        if(!record(recipe) || recipe.version!==1)fail('画师参数配方版本无效。');
        value.recipe=normalizeImportedRecipe(jsonData(recipe,{sanitize:true,maxBytes:65536,maxString:16384,maxNodes:2000,maxDepth:12}));
    }
    const text=JSON.stringify(value,null,2);
    if(bytes(text)>LIMIT)fail('导出文件超过 2 MiB，未截短原文。');
    decodeArtistImport({filename:'roundtrip.json',text});
    return text;
}
