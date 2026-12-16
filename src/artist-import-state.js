import {readArtistString} from './anime-art.js';
import {naiModelFormat,resolveNaiConnection,NAI_MODEL_IDS} from './nai-relay.js';
import {normalizeNaiAdvanced,NAI_ADVANCED_SAMPLERS} from './nai-advanced.js';

const own=(value,key)=>Object.hasOwn(value,key);
const plain=value=>!!value && typeof value==='object' && !Array.isArray(value) &&
    [Object.prototype,null].includes(Object.getPrototypeOf(value));
const forbidden=new Set(['__proto__','prototype','constructor']);
const secrets=/(?:^(?:key|token|password|authorization|secret|credentials?|cookie|headers?)$|(?:password|authorization|secret|credentials?)(?:[_-]?headers?)?$|(?:api|access|refresh|auth|image|nai|vision|other|comfy|grok|gemini|seedream|qwen|minimax)[_-]?(?:key|token)$)/i;
const drawKeys=['width','height','steps','scale','rescale','sampler'];
const advancedKeys=['noiseSchedule','decrisper','brownian','eulerBug','useOrder','skipCfgAboveSigma','extraJson'];
const qualityKeys=['qualityToggle','ucPreset','tag_hint_qt','tag_hint_uc_preset'];
const recipeKeys=['version','enabled','naiSource','model','source','draw','naiAdvanced','quality','qualityText','seed','count','retained','presentFields','warnings','useSeed','useCount'];
const fail=message=>{throw Error('导入画师串参数：'+message);};

function dataRecord(value,allowed,label) {
    if(!plain(value) || Object.getOwnPropertySymbols(value).length ||
        Object.values(Object.getOwnPropertyDescriptors(value)).some(item=>!item.enumerable || !own(item,'value')) ||
        Object.keys(value).some(key=>forbidden.has(key) || !allowed.includes(key)))fail(label+'格式无效或含不允许的字段。');
}
function finite(value,min,max,label,integer=false) {
    if(typeof value!=='number' || !Number.isFinite(value) || value<min || value>max || integer && !Number.isSafeInteger(value))fail(label+'超出有效范围或类型无效。');
    return value;
}
function text(value,max,label) {
    if(typeof value!=='string' || value.length>max)fail(label+'须为长度不超过 '+max+' 的文字。');
    return value;
}
function stringList(value,label) {
    if(!Array.isArray(value) || value.length>128)fail(label+'格式无效或条目过多。');
    return [...new Set(value.map(item=>text(item,1000,label)))];
}
function safeJSON(value,depth=0,budget={nodes:0}) {
    if(++budget.nodes>2000 || depth>12)fail('原始参数归档层级或条目过多。');
    if(value===null || typeof value==='boolean')return value;
    if(typeof value==='string')return text(value,16384,'原始参数');
    if(typeof value==='number') {
        if(!Number.isFinite(value))fail('原始参数不能包含非有限数字。');return value;
    }
    if(Array.isArray(value))return value.map(item=>safeJSON(item,depth+1,budget));
    if(!plain(value))fail('原始参数只能包含普通 JSON 数据。');
    dataRecord(value,Object.keys(value),'原始参数');
    const next={};
    for(const [key,item]of Object.entries(value)) {
        if(secrets.test(key))fail('原始参数不能保存连接凭据。');
        next[key]=safeJSON(item,depth+1,budget);
    }
    return next;
}

/** Only explicit source flags; absent values never become new quality defaults. */
export function normalizeImportedQuality(value) {
    if(value===undefined)return undefined;
    dataRecord(value,qualityKeys,'来源质量参数');
    const next={};
    for(const [key,item]of Object.entries(value)) {
        if(key==='qualityToggle') {
            if(typeof item!=='boolean')fail('qualityToggle 须为布尔值。');next[key]=item;
        } else next[key]=finite(item,0,255,key,true);
    }
    return next;
}

/** Explicit author suffix only. It never replaces the source artist prompt. */
export function normalizeImportedQualityText(value) {
    if(value===undefined)return undefined;
    return text(value,16000,'来源质量后缀');
}

/** Portable source data. Validation preserves presence rather than supplying an extracted default. */
export function normalizeImportedRecipe(value) {
    if(value===undefined)return undefined;
    dataRecord(value,recipeKeys,'来源配方');
    if(value.version!==1 || typeof value.naiSource!=='boolean')fail('来源配方版本或 NAI 来源标记无效。');
    const next={version:1,enabled:value.enabled!==false,naiSource:value.naiSource};
    for(const key of ['enabled','useSeed','useCount'])if(own(value,key)) {
        if(typeof value[key]!=='boolean')fail(key+' 须为布尔值。');next[key]=value[key];
    }
    if(value.model!==undefined) {
        if(!NAI_MODEL_IDS.includes(value.model))fail('来源配方型号不是受支持的 NAI Full 型号。');next.model=value.model;
    }
    dataRecord(value.source,['kind','label','modelName','producer'],'来源说明');
    if(!['file','image'].includes(value.source.kind))fail('来源类型无效。');
    next.source={kind:value.source.kind,label:text(value.source.label,500,'来源名称')};
    for(const key of ['modelName','producer'])if(own(value.source,key))next.source[key]=text(value.source[key],200,'来源 '+key);
    if(value.draw!==undefined) {
        dataRecord(value.draw,drawKeys,'来源绘图参数');next.draw={};
        for(const [key,item]of Object.entries(value.draw)) {
            if(key==='sampler') {
                if(typeof item!=='string' || !own(NAI_ADVANCED_SAMPLERS[NAI_MODEL_IDS[0]],item))fail('来源采样器不受当前客户端支持。');next.draw[key]=item;
            } else {
                const ranges={width:[64,2048,true],height:[64,2048,true],steps:[1,50,true],scale:[0,100,false],rescale:[0,1,false]};
                next.draw[key]=finite(item,...ranges[key].slice(0,2),key,ranges[key][2]);
                if(['width','height'].includes(key) && item%64)fail('来源宽高须为 64 的倍数。');
            }
        }
        if(next.draw.width && next.draw.height && next.draw.width*next.draw.height>3145728)fail('来源画幅超过 3,145,728 像素。');
    }
    if(value.naiAdvanced!==undefined) {
        dataRecord(value.naiAdvanced,advancedKeys,'来源高级参数');
        const normalized=normalizeNaiAdvanced(value.naiAdvanced,value.model);
        next.naiAdvanced=Object.fromEntries(Object.keys(value.naiAdvanced).map(key=>[key,normalized[key]]));
    }
    if(value.quality!==undefined)next.quality=normalizeImportedQuality(value.quality);
    if(value.qualityText!==undefined)next.qualityText=normalizeImportedQualityText(value.qualityText);
    if(value.seed!==undefined)next.seed=finite(value.seed,0,4294967295,'来源种子',true);
    if(value.count!==undefined)next.count=finite(value.count,1,4,'来源张数',true);
    if(value.retained!==undefined) {
        if(!plain(value.retained))fail('原始参数归档须为对象。');next.retained=safeJSON(value.retained);
    }
    if(value.presentFields!==undefined)next.presentFields=stringList(value.presentFields,'来源字段列表');
    if(value.warnings!==undefined)next.warnings=stringList(value.warnings,'来源提示');
    if(new TextEncoder().encode(JSON.stringify(next)).length>65536)fail('来源配方超过 64 KiB，请减少原始参数归档后重试。');
    return next;
}

const foreignModel=value=>typeof value==='string' && /(?:\b(?:gpt|gemini|grok|qwen|seedream|minimax|flux|sdxl|sd[ _-]?1[._-]?5|stable[ _-]?diffusion|dall[ _-]?e|midjourney|wan)(?:\b|[_-])|nai-diffusion-(?:2|3)(?:\b|[_-]))/i.test(value);
const paths=recipe=>[...Object.keys(recipe.draw??{}).map(key=>'draw.'+key),...Object.keys(recipe.naiAdvanced??{}).map(key=>'naiAdvanced.'+key),
    ...Object.keys(recipe.quality??{}).map(key=>'quality.'+key),...['qualityText','seed','count'].filter(key=>own(recipe,key))];

/** A proposal only: never mutates preferences, connection identity or credentials. */
export function materializeArtistImport({artist,recipe=artist?.importedRecipe,connection={},draw={}}={}) {
    const source=readArtistString(artist),normalized=normalizeImportedRecipe(recipe);
    const entry={...source,...(normalized?{importedRecipe:normalized}:{})};
    if(artist.id!==undefined)entry.id=text(artist.id,160,'画师串编号');
    if(artist.mode!==undefined) {
        if(!['raw','adaptive'].includes(artist.mode))fail('画师串模式无效。');entry.mode=artist.mode;
    }
    if(artist.template!==undefined)entry.template=structuredClone(artist.template);
    if(!normalized)delete entry.importedRecipe;
    const report={applied:[],retained:[],rejected:[],missing:drawKeys.filter(key=>!own(normalized?.draw??{},key)),warnings:[...(normalized?.warnings??[])]};
    const result={artist:entry,report};
    if(!normalized)return result;
    const all=paths(normalized),warn=message=>{if(!report.warnings.includes(message))report.warnings.push(message);};
    for(const key of Object.keys(normalized.retained??{}))report.retained.push('retained.'+key);
    if(!normalized.enabled) {report.retained.push(...all);warn('来源参数已停用，画师串仍按原文保存。');return result;}
    const resolved=resolveNaiConnection(connection),current=naiModelFormat(resolved.imageModel)??naiModelFormat(connection.naiModel);
    const deny=resolved.imageProtocol!=='nai' || !current || foreignModel(normalized.source.modelName) || normalized.model && normalized.model!==current || !normalized.model && !normalized.naiSource;
    if(deny) {
        report.rejected.push(...all);warn(resolved.imageProtocol!=='nai'?'当前连接不是 NAI，来源参数仅保存，未切换连接。':
            !current?'当前 NAI 参数格式尚未明确，来源参数仅保存。':
                normalized.model && normalized.model!==current?'来源型号与当前 NAI 格式不同，来源参数仅保存，未切换型号。':'来源不是已确认兼容的 NAI 参数，已保留原文而未应用采样设置。');return result;
    }
    const partial={...normalized.draw},advanced={};
    const combined={...draw,...partial};
    if(typeof combined.width==='number' && typeof combined.height==='number' && combined.width*combined.height>3145728) {
        for(const key of ['width','height'])if(own(partial,key)){delete partial[key];report.rejected.push('draw.'+key);}
        warn('来源画幅与当前保留维度组合后超出像素上限，宽高没有缩放或截断。');
    }
    for(const key of Object.keys(partial))report.applied.push('draw.'+key);
    const known=normalized.model===current;
    if(known) {
        Object.assign(advanced,normalized.naiAdvanced);
        for(const key of Object.keys(advanced))report.applied.push('naiAdvanced.'+key);
        if(normalized.quality && Object.keys(normalized.quality).length) {
            result.quality={...normalized.quality};report.applied.push(...Object.keys(result.quality).map(key=>'quality.'+key));
        }
    } else {
        report.retained.push(...Object.keys(normalized.naiAdvanced??{}).map(key=>'naiAdvanced.'+key),...Object.keys(normalized.quality??{}).map(key=>'quality.'+key));
        warn('来源未记录可确认的 NAI Full 型号；仅使用通用绘图参数，高级采样与技术质量标记保留待确认。');
    }
    // An explicitly authored text suffix is not a model-specific sampling flag.
    if(own(normalized,'qualityText')) {result.qualityText=normalized.qualityText;report.applied.push('qualityText');}
    const selected={};
    for(const [key,toggle]of [['seed','useSeed'],['count','useCount']])if(own(normalized,key)) {
        if(normalized[toggle]===true){selected[key]=normalized[key];report.applied.push(key);}else report.retained.push(key);
    }
    if(Object.keys(partial).length || Object.keys(advanced).length)result.binding={draw:partial,connection:Object.keys(advanced).length?{naiAdvanced:{...advanced}}:{}};
    if(Object.keys(partial).length || Object.keys(selected).length)result.manualDraw={...draw,...partial,...selected};
    if(Object.keys(advanced).length) {
        const merged={...(connection.naiAdvanced??{}),...advanced};normalizeNaiAdvanced(merged,current);result.manualAdvanced=merged;
    }
    return result;
}
