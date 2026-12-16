import {resolveNaiConnection,naiModelFormat,NAI_MODEL_IDS} from './nai-relay.js';
import {NAI_ADVANCED_SAMPLERS,normalizeNaiAdvanced} from './nai-advanced.js';

const VERSION=1,PIXELS=1048576;
const FIELDS=['width','height','steps','scale','rescale','sampler'];
const BASE={width:832,height:1216,steps:28,scale:5,rescale:0,sampler:'k_euler_ancestral'};
const CANVASES=[[832,1216],[1024,1024],[1216,832],[1344,768]];
const PROFILES=new Set(['manual','bound','portrait','full-body','two-cast','group','environment','base']);
const NEGATED_CUE=/\b(?:no|not|never|without|avoid|avoiding|exclude|excluding|omit|omitting|instead of|rather than|do not|does not)\b|不要|避免|不画|不是|不使用|不采用|无需|不需要|非(?:横|竖|全景|全身|近景)/iu;
const REASONS=new Set(['MANUAL_VALUES','VALIDATED_STYLE_BINDING','FROZEN_REPLAY','CONSERVATIVE_BASE',
    'ONE_SUBJECT_CLOSE_VIEW','FULL_BODY_VIEW','TWO_SUBJECTS','MULTIPLE_SUBJECTS','ENVIRONMENT_VIEW',
    'CURRENT_STEP_BUDGET','CURRENT_PIXEL_BUDGET','EXPLICIT_CONTEXT_ASPECT','POSTER_CONTEXT','SCENE_LAYOUT_ASPECT','CURRENT_ORIENTATION']);
const own=(value,key)=>!!value && Object.hasOwn(value,key);
const record=value=>!!value && typeof value==='object' && !Array.isArray(value);
const dataRecord=value=>record(value) && [Object.prototype,null].includes(Object.getPrototypeOf(value)) &&
    !Object.getOwnPropertySymbols(value).length && Object.values(Object.getOwnPropertyDescriptors(value)).every(item=>item.enumerable && own(item,'value'));
const fail=(message,code='NAI_PARAMETER_INVALID')=>{throw Object.assign(new Error(message),{code});};

/** Optional portable preference. No preference is injected into legacy settings. */
export function normalizeNaiAdjustment(value) {
    if(value===undefined)return undefined;
    if(!dataRecord(value) || Object.keys(value).some(key=>!['version','mode'].includes(key)) ||
        value.version!==undefined && value.version!==VERSION || !['auto','manual'].includes(value.mode))
        fail('NAI 调参模式须为版本 1 的自动或手动设置。');
    return {version:VERSION,mode:value.mode};
}

function canonicalModel(connection) {
    const known=naiModelFormat(connection.imageModel);
    if(known)return known;
    if(connection.naiModel!==undefined && !naiModelFormat(connection.naiModel))fail('请选择 NAI 4.5 Full 或 NAI 5 Full 参数格式。');
    if(connection.imageProvider==='official' && connection.imageModel!==undefined && !known)fail('请选择 NAI 4.5 Full 或 NAI 5 Full。');
    return naiModelFormat(connection.naiModel) ?? NAI_MODEL_IDS[0];
}

function effectiveDraw(value,model,complete=false) {
    if(!record(value) || complete && FIELDS.some(key=>!own(value,key)))fail('NAI 参数快照不完整，请重新确认参数。');
    const selected={...BASE,...value};
    const number=(key,min,max,integer=false)=>{
        const raw=selected[key],result=Number(raw);
        if(!['number','string'].includes(typeof raw) || raw==='' || !Number.isFinite(result) || result<min || result>max || integer && !Number.isInteger(result))
            fail('NAI 参数超出有效范围，请重新确认画幅和采样设置。');
        return result;
    };
    const result={width:number('width',64,2048,true),height:number('height',64,2048,true),steps:number('steps',1,50,true),
        scale:number('scale',0,100),rescale:number('rescale',0,1),sampler:selected.sampler};
    if(result.width%64 || result.height%64 || result.width*result.height>3145728 ||
        !Object.hasOwn(NAI_ADVANCED_SAMPLERS[model],result.sampler))fail('NAI 画幅或采样器设置无效。');
    return result;
}

function changed(before,after,connectionBefore,connectionAfter) {
    const keys=FIELDS.filter(key=>before[key]!==after[key]).map(key=>'draw.'+key);
    if(JSON.stringify(connectionBefore.naiAdvanced)!==JSON.stringify(connectionAfter.naiAdvanced))keys.push('connection.naiAdvanced');
    return keys;
}

function decision(mode,profile,reasons,before,after,connectionBefore,connectionAfter,model) {
    return {version:VERSION,mode,model,profile,reasons:[...new Set(reasons)],
        changedKeys:changed(before,after,connectionBefore,connectionAfter),effective:effectiveDraw(after,model)};
}

function replay(saved,current,model) {
    if(!dataRecord(saved) || saved.version!==VERSION || saved.model!==model || !['auto','manual'].includes(saved.mode) || !PROFILES.has(saved.profile) || !dataRecord(saved.effective))
        fail('NAI 历史参数快照无效或型号已变化，请重新确认参数。','NAI_PARAMETER_REPLAY_INVALID');
    let stored;
    try {stored=effectiveDraw(saved.effective,model,true);} catch {fail('NAI 历史参数快照不完整，请重新确认参数。','NAI_PARAMETER_REPLAY_INVALID');}
    if(FIELDS.some(key=>stored[key]!==current[key]))fail('NAI 历史参数与当前请求不一致，请载入原参数或明确开始新任务。','NAI_PARAMETER_REPLAY_INVALID');
    return {version:VERSION,mode:saved.mode,model,profile:saved.profile,
        reasons:[...new Set([...(Array.isArray(saved.reasons)?saved.reasons.filter(item=>REASONS.has(item)):[]),'FROZEN_REPLAY'])],
        changedKeys:[],effective:stored};
}

function sceneProfile(plan) {
    const count=Array.isArray(plan?.characters)?plan.characters.length:0;
    const framing=affirmativeCues(plan?.shot?.framing);
    if(count>=3)return {name:'group',scale:6,rescale:0.15,reason:'MULTIPLE_SUBJECTS'};
    if(count===2)return {name:'two-cast',scale:5.5,rescale:0.1,reason:'TWO_SUBJECTS'};
    if(/\bfull[- ]body\b|全身/iu.test(framing))return {name:'full-body',scale:5.5,rescale:0.1,reason:'FULL_BODY_VIEW'};
    if(/\b(?:close[- ]?up|portrait|upper body|bust shot|headshot)\b|近景|肖像|半身/iu.test(framing))
        return {name:'portrait',scale:5,rescale:0,reason:'ONE_SUBJECT_CLOSE_VIEW'};
    if(plan?.sceneStructure?.intent==='environment')return {name:'environment',scale:5.5,rescale:0.1,reason:'ENVIRONMENT_VIEW'};
    return {name:'base',scale:5,rescale:0,reason:'CONSERVATIVE_BASE'};
}

function affirmativeCues(value) {
    return typeof value==='string'?value.toLowerCase().split(/[,;.!?，；。！？]/u)
        .map(clause=>clause.split(NEGATED_CUE)[0]).join(' '):'';
}

function canvasTarget(connection,plan,current,reasons) {
    const context=record(connection.naiParameterContext)?connection.naiParameterContext:{};
    if(typeof context.aspect==='number' && Number.isFinite(context.aspect) && context.aspect>0) {
        reasons.push('EXPLICIT_CONTEXT_ASPECT');return context.aspect;
    }
    if(context.kind==='poster') {reasons.push('POSTER_CONTEXT');return 832/1216;}
    if(context.kind!=='comic') {
        const cues=[plan?.shot?.framing,plan?.shot?.layout].map(affirmativeCues).join(' ');
        if(/\b(?:wide|panoramic|landscape|horizontal)\b|横构图|横幅|全景/iu.test(cues)) {reasons.push('SCENE_LAYOUT_ASPECT');return 1344/768;}
        if(/\b(?:full[- ]body|portrait|vertical)\b|全身|竖构图|竖幅/iu.test(cues)) {reasons.push('SCENE_LAYOUT_ASPECT');return 832/1216;}
        if(/\bsquare\b|方形/iu.test(cues)) {reasons.push('SCENE_LAYOUT_ASPECT');return 1;}
    }
    reasons.push('CURRENT_ORIENTATION');return current.width/current.height;
}

function canvas(aspect,cap) {
    const candidates=CANVASES.map(([width,height])=>{
        const factor=Math.min(1,Math.sqrt(cap/(width*height)));
        return {width:Math.max(64,Math.floor(width*factor/64)*64),height:Math.max(64,Math.floor(height*factor/64)*64)};
    }).filter(value=>value.width*value.height<=cap);
    candidates.sort((a,b)=>Math.abs(Math.log(a.width/a.height/aspect))-Math.abs(Math.log(b.width/b.height/aspect)) ||
        b.width*b.height-a.width*a.height);
    return candidates[0];
}

/** Pure parameter selection, never a quality guarantee. Endpoint, model aliases,
 * reference data, source artist strings and authored advanced options are data.
 * The caller records the returned receipt; this helper never mutates its inputs.
 */
export function resolveNaiParameters({connection={},draw={},plan,style,adjustment,bound}={}) {
    const nextConnection={...connection},nextDraw={...draw},resolved=resolveNaiConnection(connection);
    if(resolved.imageProtocol!=='nai')return {connection:nextConnection,draw:nextDraw,decision:null};
    const model=canonicalModel(resolved),before=effectiveDraw(draw,model);
    if(connection.naiAdvanced!==undefined)normalizeNaiAdvanced(connection.naiAdvanced,model);
    if(own(connection,'naiParameterDecision'))return {connection:nextConnection,draw:nextDraw,
        decision:replay(connection.naiParameterDecision,before,model)};
    const preference=normalizeNaiAdjustment(adjustment!==undefined?adjustment:connection.naiAdjustment),mode=preference?.mode ?? 'manual';
    if(mode==='manual')return {connection:nextConnection,draw:nextDraw,
        decision:decision(mode,'manual',['MANUAL_VALUES'],draw,nextDraw,connection,nextConnection,model)};
    const selected=bound!==undefined?bound:connection.naiParameterBinding;
    if(selected!==undefined && selected!==null) {
        if(!record(selected) || !record(selected.draw))fail('NAI 绑定参数缺少有效画布与采样设置。');
        if(selected.connection?.imageProtocol!==undefined && resolveNaiConnection(selected.connection).imageProtocol!=='nai')
            fail('NAI 绑定参数来自其它生图协议，请重新选择对应方案。');
        const boundModel=naiModelFormat(selected.connection?.imageModel) ?? naiModelFormat(selected.connection?.naiModel);
        if(boundModel && boundModel!==model)fail('NAI 绑定参数属于另一型号，请重新选择对应方案。');
        for(const key of FIELDS)if(own(selected.draw,key))nextDraw[key]=selected.draw[key];
        effectiveDraw(nextDraw,model);
        if(selected.connection?.naiAdvanced!==undefined)nextConnection.naiAdvanced=normalizeNaiAdvanced(
            {...(connection.naiAdvanced ?? {}),...selected.connection.naiAdvanced},model);
        return {connection:nextConnection,draw:nextDraw,
            decision:decision(mode,'bound',['VALIDATED_STYLE_BINDING'],draw,nextDraw,connection,nextConnection,model)};
    }
    const profile=sceneProfile(plan),reasons=[profile.reason];
    nextDraw.sampler='k_euler_ancestral';nextDraw.scale=profile.scale;nextDraw.rescale=profile.rescale;
    if(own(draw,'steps')) {nextDraw.steps=Math.min(28,before.steps);reasons.push('CURRENT_STEP_BUDGET');}
    if(own(draw,'width') && own(draw,'height') || before.width*before.height>PIXELS) {
        const cap=Math.min(PIXELS,before.width*before.height),target=canvasTarget(connection,plan,before,reasons),chosen=canvas(target,cap);
        if(chosen)Object.assign(nextDraw,chosen);
        reasons.push('CURRENT_PIXEL_BUDGET');
    }
    // `style` is deliberately never parsed or rewritten to guess technical settings.
    return {connection:nextConnection,draw:nextDraw,
        decision:decision(mode,profile.name,reasons,draw,nextDraw,connection,nextConnection,model)};
}
