import {decodeComfyWorkflow} from './comfy-workflow-import.js';
import {comfyConnectionInfo,inspectComfyWorkflowSchema,comfyHistoryState} from './comfy-connection.js';
const COMFY_JSON_LIMIT = 2 * 1024 * 1024;
const comfyRecord = value => value && typeof value==='object' && !Array.isArray(value);
const comfyToken = {positive:['{{positive}}','%prompt%'],negative:['{{negative}}','%negative_prompt%']};
const seedTokens = ['{{seed}}','%seed%'];
const textKeys = /^(?:text(?:_[glabc])?|clip_[lg]|t5xxl|positive(?:_prompt)?|negative(?:_prompt)?|prompt(?:_[abc])?|string(?:_[abc])?)$/i;
const namedSlot = (key,kind) => key===kind || key===kind+'_prompt';
const hasToken = (value,tokens) => typeof value==='string' && tokens.some(token=>value.includes(token));
const hasComfyMarker = slot => Object.values(comfyToken).some(tokens=>hasToken(slot.value,tokens));

function validateComfyPlaceholders(graph) {
    const allowed = new Set([...Object.values(comfyToken).flat(),...seedTokens]);
    for (const {inputs} of Object.values(graph)) for (const [key,value] of Object.entries(inputs)) {
        // Save nodes own filename formatting (e.g. %width%, %year%).
        if (typeof value!=='string' || key==='filename_prefix') continue;
        const unsupported=[...value.matchAll(/%[a-z_][a-z\d_]*%/gi)].find(([token])=>!allowed.has(token));
        if (unsupported) throw Error('工作流包含未支持的占位符 '+unsupported[0]+'。请在 ComfyUI 中填入具体值后重新导出 API JSON。');
    }
}

function parseComfyWorkflow(raw,options) {
    const result=decodeComfyWorkflow(raw,options);
    validateComfyPlaceholders(result.graph);
    return result;
}

export function comfySlots(graph) {
    return Object.entries(graph).flatMap(([node,{inputs,class_type,_meta}]) => Object.entries(inputs).flatMap(([key,value])=>{
        if (typeof value!=='string' || (!textKeys.test(key) && !Object.values(comfyToken).some(tokens=>hasToken(value,tokens)))) return [];
        return [{id:JSON.stringify([node,key]),node,key,value,
            label:'#'+node+' · '+String(_meta?.title || class_type).slice(0,80)+' · '+key}];
    }));
}

const encoderGroup = (graph,matches) => matches.length>1 && matches.every(slot=>slot.node===matches[0].node &&
    /^(?:text(?:_[gl])?|clip_[lg]|t5xxl)$/i.test(slot.key)) && /^CLIPTextEncode/.test(graph[matches[0].node].class_type);
const oneConditioningInput = new Set(['FluxGuidance','FluxDisableGuidance','BasicGuider','ConditioningZeroOut',
    'ConditioningSetTimestepRange','ConditioningSetArea','ConditioningSetAreaPercentage','ConditioningSetAreaStrength',
    'ConditioningSetMask','ControlNetApply','ConditioningMultiply']);
const conditioningConsumers = new Set(['KSampler','KSamplerAdvanced','SamplerCustom','CFGGuider',
    'ControlNetApplyAdvanced',...oneConditioningInput]);

function comfyLinkedSlots(graph,slots,keys,kind) {
    const visited=new Set();
    let hasRoots=false;
    function follow(value) {
        if (!Array.isArray(value) || value.length!==2 || !Object.hasOwn(graph,value[0])) return [];
        const node=String(value[0]), port=value[1], signature=JSON.stringify([node,port]);
        if (visited.has(signature)) return [];
        visited.add(signature);
        const entry=graph[node];
        if (entry.class_type==='ControlNetApplyAdvanced') {
            return port===0 ? follow(entry.inputs.positive) : port===1 ? follow(entry.inputs.negative) : [];
        }
        if (oneConditioningInput.has(entry.class_type)) return port===0 ? follow(entry.inputs.conditioning) : [];
        const matches=slots.filter(slot=>slot.node===node);
        const named=matches.filter(slot=>namedSlot(slot.key,kind));
        if (named.length) return named;
        // Unknown processing nodes can expose settings or several text routes.
        // Only a known encoder's conditioning output is safe to trace blindly.
        return port===0 && /^CLIPTextEncode/.test(entry.class_type) ? matches : [];
    }
    const matches=Object.entries(graph).flatMap(([node,{inputs,class_type}])=>keys.flatMap(key=>{
        if (!Object.hasOwn(inputs,key)) return [];
        const direct=slots.find(slot=>slot.node===node && slot.key===key);
        if (!direct && !conditioningConsumers.has(class_type)) return [];
        hasRoots=true;
        return direct ? [direct] : follow(inputs[key]);
    }));
    return {matches:[...new Set(matches)],hasRoots};
}

export function importComfyWorkflow(raw,name='ComfyUI 工作流',options) {
    const decoded=parseComfyWorkflow(raw,options),graph=decoded.graph;
    const slots=comfySlots(graph);
    const negative=comfyLinkedSlots(graph,slots,['negative','negative_prompt'],'negative');
    const positive=comfyLinkedSlots(graph,slots,['positive','positive_prompt','conditioning'],'positive');
    const get = (kind,matches) => {
        if (slots.some(slot=>hasToken(slot.value,comfyToken[kind]))) return 'markers';
        if (matches.length===1) return matches[0].id;
        return encoderGroup(graph,matches) ?
            JSON.stringify([matches[0].node]) : '';
    };
    const outputs=Object.keys(graph).filter(id=>graph[id].class_type==='SaveImage');
    const workflow={name:name.trim().slice(0,100)||'ComfyUI 工作流',graph,
        positive:get('positive',positive.matches.length ? positive.matches.filter(slot=>!negative.matches.includes(slot)) :
            positive.hasRoots ? [] : slots.filter(slot=>!negative.matches.includes(slot) && !namedSlot(slot.key,'negative'))),
        negative:get('negative',negative.matches),
        output:outputs.length===1 ? outputs[0] : ''};
    return {...workflow,seed:comfySeedBinding(workflow),
        ...(decoded.source.converted?{importSource:decoded.source}:{}),
        ...(decoded.warnings.length?{importWarnings:decoded.warnings}:{})};
}

export const isComfySlotBound = (slot,binding,kind) => binding==='markers' ? hasToken(slot.value,comfyToken[kind]) :
    !hasComfyMarker(slot) && (slot.id===binding || JSON.stringify([slot.node])===binding);

function comfySeeds(graph) {
    return Object.entries(graph).flatMap(([node,{inputs,class_type,_meta}])=>Object.entries(inputs).flatMap(([key,value])=>{
        const marker=hasToken(value,seedTokens);
        if (!marker && (!['seed','noise_seed'].includes(key) || typeof value!=='number')) return [];
        return [{id:JSON.stringify([node,key]),node,key,value,marker,
            label:'#'+node+' · '+String(_meta?.title||class_type).slice(0,80)+' · '+key}];
    }));
}

export function comfySeedBinding(workflow) {
    if (!workflow?.graph) return '';
    if (Object.hasOwn(workflow,'seed')) return workflow.seed;
    const slots=comfySeeds(workflow.graph);
    return slots.some(slot=>slot.marker) ? 'markers' : slots.length===1 ? slots[0].id : '';
}

export function comfyWorkflowChoices(workflow) {
    if (!workflow?.graph) return {positive:[],negative:[],outputs:[],seeds:[]};
    const {graph}=workflow, slots=comfySlots(graph);
    const writable=slots.filter(slot=>!hasComfyMarker(slot));
    const groups=Object.keys(graph).filter(id=>encoderGroup(graph,writable.filter(slot=>slot.node===id)))
        .map(id=>({id:JSON.stringify([id]),label:'#'+id+' · 全部文本栏'}));
    const choices = kind => slots.some(slot=>hasToken(slot.value,comfyToken[kind])) ?
        [{id:'markers',label:'使用工作流内的提示词占位符'}] :
        [...writable.filter(slot=>!namedSlot(slot.key,kind==='positive'?'negative':'positive')),...groups];
    const seeds=comfySeeds(graph);
    return {positive:choices('positive'),negative:choices('negative'),
        seeds:seeds.some(slot=>slot.marker) ? [{id:'markers',label:'使用工作流内的种子占位符'}] : seeds,
        outputs:Object.entries(graph).map(([id,node])=>({id,label:'#'+id+' · '+String(node._meta?.title||node.class_type).slice(0,80)}))};
}

export function validateComfyWorkflow(workflow) {
    if (!workflow?.graph) throw Error('请先到「连接 → ComfyUI」导入 API 格式工作流。');
    validateComfyPlaceholders(workflow.graph);
    const choices=comfyWorkflowChoices(workflow);
    if (!choices.positive.some(slot=>slot.id===workflow.positive)) throw Error('请在 ComfyUI 设置中选择接收正面提示词的节点。');
    const overlap=comfySlots(workflow.graph).some(slot=>!hasComfyMarker(slot) &&
        isComfySlotBound(slot,workflow.positive,'positive') && isComfySlotBound(slot,workflow.negative,'negative'));
    if (workflow.negative && (!choices.negative.some(slot=>slot.id===workflow.negative) || overlap)) {
        throw Error('请为负面词选择不同的节点输入，或沿用工作流。');
    }
    if (workflow.output && !Object.hasOwn(workflow.graph,workflow.output)) throw Error('请选择有效的 ComfyUI 输出节点。');
    const seed=comfySeedBinding(workflow);
    if (seed && !choices.seeds.some(slot=>slot.id===seed)) throw Error('请选择有效的 ComfyUI 种子节点。');
    if (!seed && comfySeeds(workflow.graph).some(slot=>slot.marker)) throw Error('工作流含种子占位符，请选择使用工作流内的种子占位符。');
}

export function buildComfyRequest(workflow,mode,prompt,draw={}) {
    validateComfyWorkflow(workflow);
    const graph=structuredClone(workflow.graph);
    const injected={};
    for (const kind of ['positive','negative']) {
        const binding=workflow[kind];
        injected[kind]=[];
        if (!binding) continue;
        for (const slot of comfySlots(workflow.graph)) {
            if (!isComfySlotBound(slot,binding,kind)) continue;
            if (binding==='markers') {
                const value=slot.value.replace(/{{(positive|negative)}}|%(prompt|negative_prompt)%/g,(token,curly,percent)=>{
                    const key=curly || (percent==='prompt'?'positive':'negative');
                    return workflow[key]==='markers' ? prompt[key] : token;
                });
                graph[slot.node].inputs[slot.key]=value;
                if (!injected[kind].includes(value)) injected[kind].push(value);
            } else {
                graph[slot.node].inputs[slot.key]=prompt[kind];
                if (!injected[kind].includes(prompt[kind])) injected[kind].push(prompt[kind]);
            }
        }
    }
    const seedBinding=comfySeedBinding(workflow);
    const seed=seedBinding ? draw.seed==null || draw.seed==='' ? crypto.getRandomValues(new Uint32Array(1))[0] : Number(draw.seed) : undefined;
    if (seedBinding && (!Number.isSafeInteger(seed) || seed<0)) throw Error('ComfyUI 种子须为非负安全整数。');
    let seedApplied=false;
    for (const slot of comfySeeds(workflow.graph)) {
        if (seedBinding==='markers' ? !slot.marker : slot.id!==seedBinding) continue;
        const value=graph[slot.node].inputs[slot.key];
        if (slot.marker && !hasToken(value,seedTokens)) continue;
        graph[slot.node].inputs[slot.key]=seedTokens.includes(value) && ['seed','noise_seed'].includes(slot.key) ? seed :
            typeof value==='string' ? value.replace(/{{seed}}|%seed%/g,String(seed)) : seed;
        seedApplied=true;
    }
    for (const kind of ['positive','negative']) injected[kind]=[...new Set(comfySlots(workflow.graph)
        .filter(slot=>isComfySlotBound(slot,workflow[kind],kind)).map(slot=>graph[slot.node].inputs[slot.key]))];
    const details={workflow,mode,seed:seedApplied?seed:undefined,positive:injected.positive.join('\n'),negative:injected.negative.join('\n')};
    return {path:'/prompt',model:workflow.name,body:{prompt:graph},prompt:details.positive,comfy:details};
}

function comfyUrl(base,path,query) {
    const url=new URL(comfyConnectionInfo(base).base);
    url.pathname=url.pathname.replace(/\/+$/,'').replace(/\/prompt$/,'')+path;
    if(query)url.search=new URLSearchParams(query);
    return url;
}

function comfyError(data,key) {
    const node=Object.entries(data?.node_errors || {})[0];
    const problem=node?.[1]?.errors?.[0];
    const detail=problem?.details || problem?.message || data?.error?.message || data?.message;
    const reason=typeof detail==='string' ? (key ? detail.replaceAll(key,'***') : detail).slice(0,260) : '';
    const output=(node ? ' · 节点 #'+node[0] : '')+(reason ? ' · '+reason : '');
    return (key?output.replaceAll(key,'***'):output).replace(/Bearer\s+\S+/gi,'Bearer ***');
}

async function comfyFetch(base,path,key,signal,{body,query}={}) {
    const headers={};
    if (body) headers['Content-Type']='application/json';
    if (key) headers.Authorization='Bearer '+key;
    try {
        return await fetch(comfyUrl(base,path,query),{
            method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,headers,signal,
            credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'
        });
    } catch (error) {
        signal?.throwIfAborted();
        if (error instanceof TypeError) throw Error('浏览器无法访问 ComfyUI。请检查地址、HTTPS 与跨域设置。',{cause:error});
        throw error;
    }
}

async function comfyJson(response,key) {
    if (response.ok && response.headers?.get('content-type')?.toLowerCase().includes('text/html')) {
        throw Error('ComfyUI 返回了网页，请核对 API 地址或反向代理路径。');
    }
    const data=await response.json().catch(()=>null);
    if (!response.ok) {
        const hint=[401,403].includes(response.status) ? ' · 请核对自部署服务或反向代理要求的鉴权。' :
            response.status===404 ? ' · 请核对 ComfyUI 地址与反向代理路径。' : '';
        throw Error('ComfyUI HTTP '+response.status+comfyError(data,key)+hint);
    }
    if (!comfyRecord(data)) throw Error('ComfyUI 未返回有效的 API 数据。');
    return data;
}

function waitComfyPoll(signal,ms) {
    return new Promise((resolve,reject)=>{
        if (signal.aborted) return reject(signal.reason);
        const abort=()=>{clearTimeout(timer);reject(signal.reason);};
        const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},ms);
        signal.addEventListener('abort',abort,{once:true});
    });
}

async function comfyConnectionProbe(base,key,signal,callback) {
    const timed=AbortSignal.timeout(30000);
    let version;
    const combined=signal ? AbortSignal.any([signal,timed]) : timed;
    try {
        const data=await comfyJson(await comfyFetch(base,'/system_stats',key,combined),key);
        if (!comfyRecord(data.system) || !Array.isArray(data.devices)) throw Error('此地址没有返回有效的 ComfyUI 系统信息。');
        version=[data.system.comfyui_version,data.system.comfyui_frontend_version].find(value=>typeof value==='string') || '';
        combined.throwIfAborted();
    } catch(error) {
        if (timed.aborted && !signal?.aborted) throw Error('读取系统信息超时（30 秒），请检查服务地址与网络。');
        throw error;
    }
    const download=AbortSignal.timeout(120000);
    const next=signal?AbortSignal.any([signal,download]):download;
    try {
        const result=await callback(version,next);
        next.throwIfAborted();
        return result;
    }catch(error){
        signal?.throwIfAborted();
        if(download.aborted)throw Error('服务器已连接，但下载节点说明超时（120 秒）。');
        throw error;
    }
}

export function testComfyConnection(base,key,signal) {
    return comfyConnectionProbe(base,key,signal,version=>version);
}

async function readComfyObjectInfo(base,key,signal) {
    const metadata=await comfyJson(await comfyFetch(base,'/object_info',key,signal),key);
    if(!Object.values(metadata).some(info=>comfyRecord(info?.input)))throw Error('ComfyUI 未返回可用于检查工作流的节点信息。');
    return metadata;
}

// Read-only session information. Never persist the server catalog or submit a prompt.
export function inspectComfyServer(base,key,signal,onConnected) {
    return comfyConnectionProbe(base,key,signal,async(version,combined)=>{
        onConnected?.(version);
        return {version,objectInfo:await readComfyObjectInfo(base,key,combined)};
    });
}

export function checkComfyWorkflow(base,key,workflow,signal,onConnected) {
    return comfyConnectionProbe(base,key,signal,async(version,combined)=>{
        onConnected?.(version);
        if(!comfyRecord(workflow?.graph) || !Object.keys(workflow.graph).length)throw Error('请先导入 ComfyUI 工作流。');
        const objectInfo=await readComfyObjectInfo(base,key,combined);
        const report=inspectComfyWorkflowSchema(objectInfo,workflow,{key});
        try {validateComfyWorkflow(workflow);}catch(error){report.issues.unshift({node:'',message:error.message});}
        return {version,...report,objectInfo};
    });
}

async function getComfyJobData(base,path,key,signal,retryMs,query) {
    const transientStatuses=[408,500,502,503,504];
    for (let attempt=0;;attempt++) {
        let response;
        try {
            response=await comfyFetch(base,path,key,signal,{query});
        } catch (error) {
            if (!(error.cause instanceof TypeError) || attempt>=2) throw error;
        }
        if (response && (!transientStatuses.includes(response.status) || attempt>=2)) return response;
        void response?.body?.cancel().catch(()=>{});
        await waitComfyPoll(signal,retryMs*(attempt+1));
    }
}

export async function generateWithComfy(config,key,request,signal,readImage,onReceiving,pollMs=1000,taskId) {
    const timed=AbortSignal.timeout(900000);
    const combined=signal ? AbortSignal.any([signal,timed]) : timed;
    let id = taskId;
    let terminal = false;
    let submissionPending = false;
    try {
        const getJobData=(path,query)=>getComfyJobData(config.imageBase,path,key,combined,Math.min(250,pollMs),query);
        let submissionError = '';
        if (id == null) {
            comfyUrl(config.imageBase,'/prompt');
            config.onRequest?.('image','/prompt',request.body,request.styleTrace);
            combined.throwIfAborted();
            submissionPending = true;
            const response=await comfyFetch(config.imageBase,'/prompt',key,combined,{body:request.body});
            if (!response.ok && response.status<500) submissionPending = false;
            const submitted=await comfyJson(response,key);
            id=submitted.prompt_id;
            submissionError = comfyError(submitted,key);
        }
        if (typeof id!=='string' || !/^[\w-]{1,120}$/.test(id)) {
            terminal = true;
            throw Error('ComfyUI 未返回可确认的任务编号'+(submissionError || '。'));
        }
        submissionPending = false;
        if(taskId==null && request.onComfyAccepted)await request.onComfyAccepted(id);
        while (true) {
            combined.throwIfAborted();
            const history=await comfyJson(await getJobData('/history/'+encodeURIComponent(id)),key);
            const result=Object.hasOwn(history,id) ? history[id] : undefined;
            if (result) {
                const {status,outputs={}}=result;
                const historyState=comfyHistoryState(result);
                const messages=Array.isArray(status?.messages) ? status.messages : [];
                if (status?.status_str==='interrupted' || messages.some(entry=>entry?.[0]==='execution_interrupted')) {
                    terminal = true;
                    throw Error('ComfyUI 已中断此任务。');
                }
                const last=messages.findLast(entry=>entry?.[0]==='execution_error')?.[1];
                if (status?.status_str==='error' || last) {
                    terminal = true;
                    throw Error('ComfyUI 工作流执行失败'+comfyError({message:last?.exception_message},key));
                }
                const selected=request.comfy.workflow.output;
                const groups=selected ? [outputs[selected]] : Object.values(outputs);
                const images=groups.flatMap(group=>Array.isArray(group?.images) ? group.images : []).filter(img=>
                    typeof img?.filename==='string' && ['output','temp'].includes(img.type));
                const item=images.find(img=>img.type==='output') ?? images[0];
                if (item && historyState.allowImages) {
                    onReceiving?.();
                    const query={filename:item.filename,subfolder:item.subfolder || '',type:item.type};
                    const downloaded=await getJobData('/view',query);
                    if (!downloaded.ok) throw Error('ComfyUI 图片下载响应 HTTP '+downloaded.status+'。');
                    return await readImage(downloaded,combined);
                }
                if (historyState.state==='success') {
                    terminal = true;
                    throw Error('ComfyUI 工作流完成但未返回图片，请核对输出节点。');
                }
            }
            await waitComfyPoll(combined,pollMs);
        }
    } catch(error) {
        const failure = submissionPending ? Error('ComfyUI 提交状态未知，任务可能已经进入队列。请先在 ComfyUI 检查队列和历史；再次提交可能重复生成。') :
            signal?.aborted ? Error(id ? '已停止等待，ComfyUI 任务仍可取回。':'已取消等待。') :
            timed.aborted ? Error('等待 ComfyUI 超过 15 分钟'+(id ? ' · 任务 '+id : '。')) : error;
        if (submissionPending) failure.comfySubmissionUnknown = true;
        if (id && !terminal) failure.comfyTask = id;
        throw failure;
    }
}
