import {makeImageRequest,planScene} from '../api.js';
import {assertNaiArtist} from '../nai-artist-policy.js';
import {resolveNaiConnection,NAI_MODEL_IDS} from '../nai-relay.js';
import {trialCases,trialPlan,trialSource} from './nai-trial-cases.js';
import {localT5} from './nai-t5.js';
import {readTerms} from './nai-terms.js';

export const trialMethods={pair:'固定对照 A / B',single:'只测新版 B',live:'实时编写'};
export const trialLabels={A:'A · NG.17 词序',B:'B · NG.18 分配',L:'实测 · 当前提示词模型'};
export const trialStatus={queued:'未提交',sending:'等待返回',unknown:'受理未知，请核对服务商',rejected:'服务明确拒绝',received:'已收到，待看图',invalid:'返回图异常',stopped:'未提交，已停止'};
export function trialSelection(scene,method,repeat=false){
    if((scene!=='all'&&!Object.hasOwn(trialCases,scene))||!Object.hasOwn(trialMethods,method))throw Error('请选择实测场景与方式。');
    const scenes=scene==='all'?Object.keys(trialCases):[scene];
    const variants=method==='pair'?['A','B']:method==='live'?['L']:['B'];
    const tasks=scenes.flatMap(id=>variants.map(side=>({id,side,seed:trialCases[id].seed+(repeat?10000:0)})));
    return {method,scenes,tasks,texts:method==='live'?scenes.length:0,images:tasks.length};
}

// Only select image fields that are used for the comparison. Never persist
// connection objects, endpoints, headers, expert extensions or service errors.
const fields=['params_version','width','height','steps','scale','sampler','noise_schedule','n_samples','seed','image_format','qualityToggle','cfg_rescale',
    'use_coords','dynamic_thresholding','prefer_brownian','deliberate_euler_ancestral_bug','straight_alpha','skip_cfg_above_sigma','ucPreset','tag_hint_qt','tag_hint_uc_preset'];
export function captureTrial(body){
    const p=body.parameters??body.nai?.parameters,positive=body.input??body.prompt;
    if(!p||p.n_samples!==1||typeof positive!=='string'||p.v4_prompt?.caption?.base_caption!==positive||
        p.v4_negative_prompt?.caption?.base_caption!==p.negative_prompt||
        body.prompt!==undefined&&body.prompt!==positive)throw Error('实测提示词副本不一致，已停止。');
    const parameters=Object.fromEntries(fields.filter(k=>['string','number','boolean'].includes(typeof p[k])).map(k=>[k,p[k]]));
    parameters.use_order=p.v4_prompt.use_order;
    const people=p.characterPrompts.map(({prompt,uc,center},i)=>{
        for(const [key,expected] of [['v4_prompt',prompt],['v4_negative_prompt',uc]]){
            const c=p[key].caption.char_captions[i];
            if(c?.char_caption!==expected||c.centers?.length!==1||c.centers[0].x!==center.x||c.centers[0].y!==center.y)
                throw Error('人物提示词与位置不一致，已停止。');
        }
        return {positive:prompt,negative:uc,center:{x:center.x,y:center.y}};
    });
    return {model:body.model,positive,negative:p.negative_prompt,parameters,people};
}
const encode=JSON.stringify;
function stable(body){
    const x=structuredClone(body);
    delete x.prompt;delete x.input;
    for(const row of x.parameters.characterPrompts)delete row.prompt;
    const cap=x.parameters.v4_prompt.caption;delete cap.base_caption;
    for(const row of cap.char_captions)delete row.char_caption;
    return encode(x);
}
// Prompt slots can be inside another numeric weight or appear more than once.
// Compare the distinct scene terms separately from the untouched template.
function scenePart(text,template,tail){
    if(!template)return text;
    const suffix=tail?', '+tail:'';
    if(!text.endsWith(suffix))throw Error('画师质量尾词不同，已停止。');
    const source=text.slice(0,text.length-suffix.length);
    const parts=template.split('{{scene}}');
    if(parts.length===1){
        if(!source.startsWith(template+', '))throw Error('原画师串已变化，已停止。');
        return source.slice(template.length+2);
    }
    const length=(source.length-parts.reduce((n,s)=>n+s.length,0))/(parts.length-1);
    const piece=source.slice(parts[0].length,parts[0].length+length);
    if(!Number.isInteger(length)||length<=0||parts.join(piece)!==source)throw Error('画师串中的场景位置不同，已停止。');
    return piece;
}
export function checkTrialPair(a,b,template,tail){
    if(stable(a)!==stable(b))throw Error('同组两张的模型、参数、负向或站位不同，已停止。');
    if(encode(a)===encode(b))throw Error('两版发送内容一致，已避免重复出图。');
    const columns=body=>[scenePart(body.input,template,tail),...body.parameters.characterPrompts.map(r=>r.prompt)];
    const words=s=>[...new Set(s.split(/[,，]/).map(x=>x.trim()))].sort();
    const right=columns(b);
    if(columns(a).some((t,i)=>encode(words(t))!==encode(words(right[i]))))throw Error('对照中的独有词条不同，已停止。');
}

function checkScope(signal,valid){
    signal.throwIfAborted();if(!valid())throw Error('已离开实测或切换聊天，后续图片未提交。');
}
function trimConfig(input){
    const c=resolveNaiConnection(input);
    if(c.imageProtocol!=='nai')throw Error('请先选择 NovelAI 生图连接。');
    // Keep the user's artist, quality and sampling. The experiment owns seed and count.
    const artist=structuredClone(c.artistString);
    if(artist?.importedRecipe)artist.importedRecipe={...artist.importedRecipe,useSeed:false,useCount:false};
    assertNaiArtist(c,artist);
    return {...c,artistString:artist};
}
function protect(value,config){
    const text=encode(value);
    const secrets=Object.entries(config).filter(([k,v])=>/key$|token$/i.test(k)&&typeof v==='string'&&v.length>=6);
    if(secrets.some(([,v])=>text.includes(v))||/(?:https?:\/\/|data:image\/|(?:Bearer|Basic)\s+\S{6,}|sk-[a-z0-9_-]{16,})/i.test(text))
        throw Error('本次实测文字含链接或疑似凭据，已停止。请检查画师串、模型名和提示词。');
}
export async function makeTrial({connection,draw,selection,signal,valid=()=>true,stage=()=>{}}){
    const config=trimConfig(connection);
    const artist=config.artistString,style={artist,name:artist.name},fixed=assertNaiArtist(config,artist);
    const effective={mode:artist.mode||'raw',positive:fixed.positive,negative:fixed.negative};
    const live=selection.method==='live';
    if(live&&(!config.visionModel||!config.visionKey))throw Error('实时编写需要配置提示词 API。固定对照可以直接审阅。');
    const meta={method:selection.method,template:effective,model:config.imageModel,
        transport:config.imageProvider==='official'?'official':config.naiRelayTransport||'native',
        payload:config.naiRelayPayload||'native',...(live?{planner:config.visionModel}:{}),
        extraParameters:!!(config.naiAdvanced?.extraJson||config.naiParameterBinding?.connection?.naiAdvanced?.extraJson)};
    protect(meta,config);
    const entries=[],rows=[];
    for(const {id,side,seed} of selection.tasks){
        checkScope(signal,valid);
        const c=trialCases[id],{source,looks,people}=trialSource(id);
        const options={...draw,count:1,seed};
        if(live)stage('实时编写 · '+c.label,rows.length,selection.images);
        const plan=live?await planScene({...config,planningDraw:options,referenceStyle:false},config.visionKey,source,looks,signal,{focus:c.focus}):trialPlan(id,side);
        checkScope(signal,valid);
        if(live&&plan.characters?.length!==people.length)throw Error('编写结果的人数与测试正文不符，未提交图片。');
        const request=makeImageRequest(config,plan,style,options);
        const proposal=captureTrial(request.body);
        if(proposal.parameters.seed!==seed||proposal.model!==config.imageModel)throw Error('测试种子或模型发生变化，未提交图片。');
        protect(proposal,config);
        if(side==='B'&&selection.method==='pair')checkTrialPair(entries.at(-1).request.body,request.body,fixed.positive,request.naiImportedQualityText);
        const column=[proposal.positive,...proposal.people.map(r=>r.positive)];
        const count=proposal.model===NAI_MODEL_IDS[0]?await localT5():null;
        const lengths=count?{unit:'T5 estimate',columns:column.map(t=>count(readTerms(t).plain).tokens)}:
            {unit:'characters',columns:column.map(t=>Array.from(t).length)};
        const names=request.naiLayout?.rows.map(r=>r.name||people[r.index]?.name||'')??[];
        protect(names,config);
        const row={id,side,seed,status:'queued',lengths,names,proposal};
        rows.push(row);
        entries.push({connection:config,style,request,trial:true,label:c.label+' · '+trialLabels[side],
            note:c.focus+' '+(side==='L'?'本次由提示词模型编写。':'固定场景，提示词仅供核对。')});
    }
    const sources=selection.scenes.map(id=>({id,...trialCases[id],seed:rows.find(r=>r.id===id).seed,cast:trialSource(id).people}));
    const stamp=entries.map(e=>encode(e.request.body));
    return {entries,stamp,report:{format:'AVS-NAI-trial/1',...meta,sources,rows,opinion:'',review:{}}};
}

async function sameBytes(a,b){
    if(!a||a.size!==b.size)return false;
    for(let i=0;i<a.size;i+=524288){
        const [left,right]=await Promise.all([a,b].map(async f=>new Uint8Array(await f.slice(i,i+524288).arrayBuffer())));
        if(left.some((v,j)=>v!==right[j]))return false;
    }
    return true;
}

// One approval per batch. Never auto-resend on an interrupted stream, quota
// failure, rejected request or lost context. Checkpoint both sides separately.
export async function sendTrial({batch,generate,signal,valid=()=>true,save,stage=()=>{},inspect}){
    const {entries,stamp,report}=batch;
    if(entries.some((e,i)=>stamp[i]!==encode(e.request.body))||report.rows.some(r=>r.status!=='queued'))throw Error('实测方案已变或已有提交记录，请重新审阅。');
    checkScope(signal,valid);
    for(const [i,entry] of entries.entries()){
        checkScope(signal,valid);
        const row=report.rows[i],{request,connection}=entry;
        if(stamp[i]!==encode(request.body))throw Error('实测参数已改变，后续图片未提交。');
        stage('实测 '+(i+1)+'/'+entries.length+' · '+entry.label,i,entries.length);
        const guarded={...connection,onRequest(type,path,body,trace){
            checkScope(signal,valid);
            const sent=captureTrial(body);
            if(type!=='image'||row.submitted||encode(sent)!==encode(row.proposal))throw Error('提交内容与审阅记录不同，已停止。');
            row.submitted=sent;
            connection.onRequest?.(type,path,body,trace);
        }};
        request.reviewValid=valid;
        row.status='sending';
        try{
            await save(report);
            checkScope(signal,valid);
            const blob=await generate(guarded,connection.imageKey,request,signal,()=>stage('接收 '+entry.label,i,entries.length));
            row.blob=blob;
            if(!row.submitted)throw Error('未能核对已提交内容。');
            const size=await inspect(blob);
            row.actual={width:size.width,height:size.height};
            if(row.side==='B'&&report.method==='pair')row.identical=await sameBytes(report.rows[i-1]?.blob,blob);
            row.status=size.width===row.submitted.parameters.width&&size.height===row.submitted.parameters.height?'received':'invalid';
        }catch(err){
            const code=Number(err?.status);
            if(Number.isInteger(code)&&code>=400&&code<600)row.http=code;
            row.status=row.blob?'invalid':!row.submitted?'stopped':[400,401,402,403,404,405,413,415,422,429].includes(code)?'rejected':'unknown';
            await save(report);
            if(row.status==='unknown')throw Error('本张受理情况未知，请先核对服务商记录。已停止后续请求，未重试。');
            throw err;
        }
        await save(report);
        if(row.status==='invalid')throw Error('返回尺寸与申请不符，原始回执已保留。已停止后续请求，请核对线路。');
    }
    return report;
}
