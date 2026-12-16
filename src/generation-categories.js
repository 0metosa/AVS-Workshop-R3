import {resolveNaiConnection,naiModelFormat,NAI_MODEL_IDS,imageConnectionBindingKey} from './nai-relay.js';

export const GENERATION_CATEGORIES=['nai','comfy','other'];
const NATIVE=['grok','gemini','seedream','qwen','minimax'];
const REFERENCE_MODES=['edits','qwen-json','grok-json','seedream-json','minimax-json','nai-json','nai-envelope','nai-native','nai-stream'];
const DRAW_FIELDS=['width','height','seed','sampler','steps','scale','rescale','count','quality'];
const object=value=>!!value && typeof value==='object' && !Array.isArray(value);
const text=(value,fallback='')=>typeof value==='string'?value:fallback;
const own=(value,key)=>object(value) && Object.hasOwn(value,key);
const category=value=>GENERATION_CATEGORIES.includes(value)?value:'nai';
const service=value=>value==='relay'?'relay':'official';
const model=(value,fallback=NAI_MODEL_IDS[0])=>naiModelFormat(value) ?? naiModelFormat(fallback) ?? NAI_MODEL_IDS[0];
const protocol=value=>NATIVE.includes(value)?value:'openai';

function binding(value) {
    return object(value) && typeof value.key==='string' && REFERENCE_MODES.includes(value.mode)?
        {key:value.key,mode:value.mode}:null;
}

function referenceMode(value) {
    if(REFERENCE_MODES.includes(value?.openaiReferenceMode))return value.openaiReferenceMode;
    const saved=binding(value?.otherReferenceBinding);
    const key=imageConnectionBindingKey(value?.otherBase ?? value?.imageBase,value?.otherModel ?? value?.imageModel);
    return key && saved?.key===key?saved.mode:'auto';
}

/** Accept raw legacy settings or a resolved connection. No display state is authoritative. */
export function generationCategory(value={}) {
    const source=object(value)?value:{};
    const provider=source.imageProvider;
    const imageProtocol=source.imageProtocol ?? (provider==='comfy'?'comfy':provider==='other'?source.otherProtocol || 'openai':'nai');
    const resolved=resolveNaiConnection({imageProtocol,imageProvider:provider,
        imageModel:source.imageModel ?? (provider==='other'?source.otherModel:source.naiModel),
        imageBase:source.imageBase ?? (provider==='other'?source.otherBase:source.naiBase),
        openaiReferenceMode:referenceMode(source)});
    return resolved.imageProtocol==='comfy'?'comfy':resolved.imageProtocol==='nai'?'nai':'other';
}

/** Explicit category selection is intent; incomplete relay edits cannot change it.
 * Call before paid planning/submission instead of coercing an ambiguous connection
 * into a different wire protocol or silently moving the UI to another category.
 */
export function assertGenerationCategory(value,expected) {
    if(!GENERATION_CATEGORIES.includes(expected))throw TypeError('未知生图类目。');
    const actual=generationCategory(value);
    if(actual!==expected)throw Object.assign(new Error(expected==='nai'?
        '当前位于 NovelAI 类目，但此中转的型号或参数包装尚未确认为 NovelAI。请选择 NovelAI 参数接口，或按服务商说明重新选择 NovelAI 中转 JSON。本次未提交。':
        '当前连接与所选生图类目不一致。请在对应类目中确认模型与接口；本次未提交。'),
        {code:'GENERATION_CATEGORY_MISMATCH',expected,actual});
    return actual;
}

function genericCategory(value) {
    const source=genericSource(value);
    return generationCategory({...source,imageProvider:'other',imageProtocol:source.otherProtocol==='nai'?'nai':'openai',
        imageModel:source.otherModel,imageBase:source.otherBase,openaiReferenceMode:referenceMode(source)});
}

function genericSource(value,previous={}) {
    const source=object(value)?value:{},next={...previous,...source};
    if(['nai','openai'].includes(source.imageProtocol)) {
        if(!own(source,'otherBase') && own(source,'imageBase'))next.otherBase=source.imageBase;
        if(!own(source,'otherModel') && own(source,'imageModel'))next.otherModel=source.imageModel;
        if(!own(source,'otherProtocol'))next.otherProtocol=source.imageProtocol;
    }
    let mode=REFERENCE_MODES.includes(source.openaiReferenceMode)?source.openaiReferenceMode:undefined;
    const naiSource=source.otherProtocol==='nai' || source.imageProtocol==='nai' ||
        !!naiModelFormat(source.otherModel ?? source.imageModel) || referenceMode(source).startsWith('nai-');
    if(!mode && naiSource && ['native','stream','generations'].includes(source.naiRelayTransport))mode=
        source.naiRelayTransport==='native'?'nai-native':source.naiRelayTransport==='stream'?'nai-stream':
            source.naiRelayPayload==='nai-extension'?'nai-envelope':'nai-json';
    if(mode) {
        const key=imageConnectionBindingKey(next.otherBase,next.otherModel);
        if(key)next.otherReferenceBinding={key,mode};
    }
    return next;
}

function generic(value={},defaults={},nai=false) {
    value=genericSource(value);
    const result={otherProtocol:nai && value.otherProtocol==='nai'?'nai':'openai',
        otherBase:text(value.otherBase),otherModel:text(value.otherModel),
        otherSize:text(value.otherSize,text(defaults.otherSize,'auto')),
        otherReply:text(value.otherReply,text(defaults.otherReply,'default')),
        otherReferenceBinding:binding(value.otherReferenceBinding)};
    if(nai)Object.assign(result,{naiModel:model(naiModelFormat(value.otherModel) ?? value.naiModel,defaults.naiModel),
        naiReferenceRelayBase:text(value.naiReferenceRelayBase)});
    return result;
}

function draw(value) {
    return Object.fromEntries(DRAW_FIELDS.filter(key=>own(value,key) &&
        (value[key]===null || ['number','string','boolean'].includes(typeof value[key])))
        .map(key=>[key,value[key]]));
}

function appearance(value={},defaults={}) {
    return {selectedStyle:text(value.selectedStyle,text(defaults.selectedStyle)),
        applyStyle:typeof value.applyStyle==='boolean'?value.applyStyle:defaults.applyStyle!==false,
        draw:draw(value.draw ?? defaults.draw)};
}

function cleanState(value,defaults={}) {
    const saved=object(value?.categories)?value.categories:{};
    const nai=object(saved.nai)?saved.nai:{},other=object(saved.other)?saved.other:{},comfy=object(saved.comfy)?saved.comfy:{};
    return {version:1,active:category(value?.active),categories:{
        nai:{service:service(nai.service),official:{naiModel:model(nai.official?.naiModel,defaults.naiModel)},
            relay:generic(nai.relay ?? {otherProtocol:'nai'},defaults,true),...appearance(nai,defaults)},
        comfy:appearance(comfy,defaults),
        other:{protocol:protocol(other.protocol),generic:generic(other.generic,defaults),...appearance(other,defaults)}
    }};
}

/** Idempotent legacy migration. Settings/keys/native options/workflows are never mutated or copied. */
export function createGenerationCategories(stored={},defaults={}) {
    stored=object(stored)?stored:{};
    if(stored.generationCategories?.version===1)return cleanState(stored.generationCategories,defaults);
    const state=cleanState(undefined,defaults);
    state.active=generationCategory(stored);
    state.categories[state.active]={...state.categories[state.active],...appearance(stored,defaults)};
    state.categories.nai.official.naiModel=model(stored.naiModel,defaults.naiModel);
    state.categories.nai.relay.naiReferenceRelayBase=text(stored.naiReferenceRelayBase);
    state.categories.other.protocol=protocol(stored.otherProtocol);
    const legacy=genericSource(stored);
    const hasGeneric=!!(legacy.otherBase || legacy.otherModel || legacy.otherReferenceBinding || legacy.otherProtocol==='nai');
    if(hasGeneric) {
        if(genericCategory(stored)==='nai')state.categories.nai.relay=generic(stored,defaults,true);
        else state.categories.other.generic=generic(stored,defaults);
    }
    if(state.active==='nai' && stored.imageProvider==='other')state.categories.nai.service='relay';
    return state;
}

/** Capture before switching. Only explicit whitelists enter the new state; no credentials. */
export function captureGenerationCategory(state,current,values={}) {
    if(!GENERATION_CATEGORIES.includes(current))throw TypeError('未知生图类目。');
    const next=cleanState(state),saved=next.categories[current];
    for(const key of ['selectedStyle','applyStyle','draw'])if(own(values,key)) {
        if(key==='selectedStyle')saved.selectedStyle=text(values.selectedStyle);
        else if(key==='applyStyle')saved.applyStyle=values.applyStyle!==false;
        else saved.draw=draw(values.draw);
    }
    if(current==='nai') {
        const hasRoute=own(values,'imageProvider') || own(values,'imageProtocol');
        const rawProtocol=values.otherProtocol ?? values.imageProtocol ?? 'openai';
        // Retain partially edited aliases in the explicitly selected NAI bank.
        // A missing/stale wrapper remains pending and assertGenerationCategory
        // must reject it before planning or generation; no binding is guessed.
        const relay=hasRoute && values.imageProvider==='other' && ['nai','openai'].includes(rawProtocol);
        if(relay) {saved.service='relay';saved.relay=generic(genericSource(values,saved.relay),{},true);}
        else if(hasRoute && generationCategory(values)==='nai' && values.imageProvider!=='other') {
            saved.service='official';saved.official={naiModel:model(values.naiModel,saved.official.naiModel)};
        } else if(!hasRoute && own(values,'naiModel')) {
            if(saved.service==='relay')saved.relay.naiModel=model(values.naiModel,saved.relay.naiModel);
            else saved.official.naiModel=model(values.naiModel,saved.official.naiModel);
        }
    } else if(current==='other') {
        saved.protocol=protocol(values.otherProtocol ?? values.imageProtocol ?? saved.protocol);
        // Native fields keep their own global storage. Preserve edits to this
        // category's hidden compatible connection, but never absorb a NAI relay.
        const hasGeneric=['otherBase','otherModel','otherReferenceBinding'].some(key=>own(values,key)) ||
            ['nai','openai'].includes(values.imageProtocol) && ['imageBase','imageModel'].some(key=>own(values,key));
        if(hasGeneric && genericCategory(values)==='other')saved.generic=generic(genericSource(values,saved.generic));
    }
    return next;
}

/** Selecting a category switches the active route; page navigation must not call this. */
export function selectGenerationCategory(state,target,defaults={},options={}) {
    if(!GENERATION_CATEGORIES.includes(target))throw TypeError('未知生图类目。');
    const next=cleanState(state,defaults);next.active=target;
    const selected=next.categories[target];
    let fields;
    if(target==='nai') {
        if(options.naiService!==undefined)selected.service=service(options.naiService);
        fields=selected.service==='relay'?{imageProvider:'other',...generic(selected.relay,defaults,true)}:
            {imageProvider:'official',naiModel:selected.official.naiModel};
    } else if(target==='comfy')fields={imageProvider:'comfy'};
    else fields={imageProvider:'other',...generic(selected.generic,defaults),otherProtocol:selected.protocol,naiReferenceRelayBase:''};
    return {state:next,fields,selectedStyle:selected.selectedStyle,draw:draw(selected.draw),applyStyle:selected.applyStyle};
}
