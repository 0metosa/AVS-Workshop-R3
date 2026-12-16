const LIMIT=2*1024*1024,MAX_NODES=1000;
const forbidden=new Set(['__proto__','prototype','constructor']);
const scalarTypes=new Set(['INT','FLOAT','STRING','BOOLEAN']);
const virtualTypes=/^(?:Reroute|PrimitiveNode|Note|MarkdownNote|SetNode|GetNode|GroupNode|Subgraph|SubgraphNode)$/i;
const noteTypes=/^(?:Note|MarkdownNote)$/i;
const plain=value=>!!value && typeof value==='object' && !Array.isArray(value) && [Object.prototype,null].includes(Object.getPrototypeOf(value));
const own=(value,key)=>Object.hasOwn(value,key);
const apiNode=value=>plain(value) && typeof value.class_type==='string' && plain(value.inputs);
const promptWrapper=value=>plain(value?.prompt) && !apiNode(value.prompt);
const bytes=value=>new TextEncoder().encode(value).length;
const nodeId=value=>typeof value==='string' && !forbidden.has(value) && /^[\w:.-]{1,100}$/.test(value) || Number.isSafeInteger(value) && value>=0;

function fail(code,message,ids=[]) {
    const error=Error(message);error.code=code;error.nodeIds=[...new Set(ids.map(String))];throw error;
}

function dataOnly(value,maxBytes=LIMIT) {
    const active=new Set();let count=0;
    function visit(item,depth) {
        if(++count>150000 || depth>48)fail('COMFY_WORKFLOW_LIMIT','工作流数据过深或字段过多。');
        if(item===null || typeof item==='boolean' || typeof item==='string')return item;
        if(typeof item==='number' && Number.isFinite(item))return item;
        if(typeof item!=='object' || !item)fail('COMFY_WORKFLOW_DATA','工作流仅接受普通 JSON 数据。');
        if(!Array.isArray(item) && !plain(item))fail('COMFY_WORKFLOW_DATA','工作流不接受自定义对象。');
        if(active.has(item))fail('COMFY_WORKFLOW_DATA','工作流含循环对象。');
        const descriptors=Object.getOwnPropertyDescriptors(item);
        if(Object.getOwnPropertySymbols(item).length || Object.entries(descriptors).some(([key,d])=>
            !(Array.isArray(item)&&key==='length') && (!d.enumerable || !own(d,'value'))))fail('COMFY_WORKFLOW_DATA','工作流不接受访问器或隐藏字段。');
        if(Array.isArray(item) && (Object.keys(item).length!==item.length || Object.keys(item).some((key,index)=>key!==String(index))))fail('COMFY_WORKFLOW_DATA','工作流不接受稀疏数组或数组附加属性。');
        active.add(item);
        let next;
        if(Array.isArray(item))next=item.map(child=>visit(child,depth+1));
        else {
            next={};
            for(const [key,descriptor]of Object.entries(descriptors)) {
                if(forbidden.has(key))fail('COMFY_WORKFLOW_DATA','工作流包含不允许的原型字段。');
                next[key]=visit(descriptor.value,depth+1);
            }
        }
        active.delete(item);return next;
    }
    const result=visit(value,0);
    if(bytes(JSON.stringify(result))>maxBytes)fail('COMFY_WORKFLOW_LIMIT','工作流 JSON 超过读取上限。');
    return result;
}

function read(raw) {
    if(typeof raw==='string') {
        if(bytes(raw)>LIMIT)fail('COMFY_WORKFLOW_LIMIT','工作流 JSON 超过 2 MiB。');
        let value;
        try {value=JSON.parse(raw.replace(/^\uFEFF/,''),(key,value)=>{
            if(forbidden.has(key))fail('COMFY_WORKFLOW_DATA','工作流包含不允许的原型字段。');return value;
        });} catch(error) {
            if(error.code)throw error;
            fail('COMFY_WORKFLOW_JSON','无法读取 ComfyUI 工作流 JSON。');
        }
        return dataOnly(value);
    }
    return dataOnly(raw);
}

function kind(value) {
    if(promptWrapper(value))return 'api';
    if(plain(value) && Array.isArray(value.nodes))return 'ui';
    if(plain(value?.workflow) && Array.isArray(value.workflow.nodes))return 'ui-wrapper';
    return 'api';
}

function apiGraph(value) {
    const graph=promptWrapper(value)?value.prompt:value;
    if(!plain(graph))fail('COMFY_WORKFLOW_FORMAT','工作流不是有效的 API 节点图。');
    const entries=Object.entries(graph);
    if(!entries.length || entries.length>MAX_NODES)fail('COMFY_WORKFLOW_LIMIT','工作流须包含 1—1000 个节点。');
    const invalid=entries.filter(([id,node])=>!nodeId(id) || !plain(node) || !plain(node.inputs) || typeof node.class_type!=='string' || !node.class_type.trim());
    if(invalid.length)fail('COMFY_WORKFLOW_FORMAT','工作流缺少有效的 API 节点。',invalid.map(([id])=>id));
    validateSeeds(graph);
    return graph;
}

function validateSeeds(graph) {
    for(const [id,node]of Object.entries(graph))for(const key of ['seed','noise_seed']) {
        const value=node.inputs[key];
        if(typeof value==='number' && Number.isInteger(value) && !Number.isSafeInteger(value))fail('COMFY_UNSAFE_INTEGER','节点 #'+id+' 的 '+key+' 超出 JavaScript 安全整数范围。请在源文件中将该值写成字符串，或使用安全整数后重新导出。',[id]);
    }
}

/** No schema lookup, network access, setting writes or partial conversion. */
export function inspectComfyWorkflow(raw) {
    const data=read(raw),format=kind(data);
    if(format==='api') {
        const graph=apiGraph(data);return {format:'api',nodeCount:Object.keys(graph).length,requiresObjectInfo:false};
    }
    const ui=format==='ui-wrapper'?data.workflow:data;
    if(!ui.nodes.length || ui.nodes.length>MAX_NODES)fail('COMFY_WORKFLOW_LIMIT','工作流须包含 1—1000 个节点。');
    return {format:'ui',nodeCount:ui.nodes.length,requiresObjectInfo:true};
}

function uiError(message,ids=[],code='COMFY_UI_UNSUPPORTED') {
    fail(code,message+(ids.length?' · 节点 '+ids.map(id=>'#'+id).join('、'):'')+'。请在 ComfyUI 中导出 API 格式工作流后重新导入。',ids);
}

function inputSchema(info,id) {
    if(!plain(info) || !plain(info.input))uiError('缺少可靠的节点输入定义',[id],'COMFY_UI_SCHEMA_REQUIRED');
    const groups=['required','optional'],inputs={},order=[];
    for(const group of groups) {
        const specs=info.input[group] ?? {};
        if(!plain(specs))uiError('节点输入定义格式不受支持',[id]);
        const keys=Object.keys(specs),ordered=info.input_order?.[group];
        if(keys.length && (!Array.isArray(ordered) || ordered.length!==keys.length || new Set(ordered).size!==keys.length || ordered.some(key=>!own(specs,key))))uiError('缺少可验证的 input_order',[id],'COMFY_UI_SCHEMA_REQUIRED');
        for(const name of ordered ?? []) {
            const spec=specs[name];
            if(!Array.isArray(spec) || !spec.length || (spec[1]!==undefined && !plain(spec[1])))uiError('节点输入类型定义不受支持',[id]);
            const type=spec[0],options=spec[1] ?? {},widget=Array.isArray(type) || scalarTypes.has(type);
            inputs[name]={type,options,widget:widget && options.forceInput!==true,required:group==='required'};
            order.push(name);
        }
    }
    return {inputs,order};
}

function widgetValue(value,spec,id,name) {
    const type=spec.type;
    if(type==='INT' && ['seed','noise_seed'].includes(name)) {
        if(typeof value==='string' && /^\d+$/.test(value))return value;
        if(typeof value==='number' && Number.isInteger(value) && !Number.isSafeInteger(value))fail('COMFY_UNSAFE_INTEGER','节点 #'+id+' 的 '+name+' 超出 JavaScript 安全整数范围。请将来源值写成字符串后重新导出。',[id]);
    }
    if(Array.isArray(type)) {
        if(!type.some(choice=>Object.is(choice,value)))uiError('选项 '+name+' 与节点定义不匹配',[id]);
    } else if(type==='INT' && !Number.isSafeInteger(value) || type==='FLOAT' && (typeof value!=='number' || !Number.isFinite(value)) || type==='STRING' && typeof value!=='string' || type==='BOOLEAN' && typeof value!=='boolean')uiError('控件 '+name+' 的值类型不匹配',[id]);
    return value;
}

function convertUi(ui,objectInfo) {
    if(!plain(objectInfo))uiError('普通界面工作流需要当前 ComfyUI 的 object_info 定义',[],'COMFY_UI_SCHEMA_REQUIRED');
    const descriptors=Object.getOwnPropertyDescriptors(objectInfo);
    if(Object.getOwnPropertySymbols(objectInfo).length || Object.values(descriptors).some(d=>!d.enumerable || !own(d,'value')))fail('COMFY_WORKFLOW_DATA','节点定义不接受访问器或隐藏字段。');
    const selected=Object.create(null);
    for(const node of ui.nodes)if(plain(node) && typeof node.type==='string' && own(descriptors,node.type))selected[node.type]=descriptors[node.type].value;
    const info=dataOnly(selected,8*LIMIT);
    const subgraphs=[ui.definitions?.subgraphs,ui.subgraphs];
    if(subgraphs.some(value=>Array.isArray(value)?value.length:plain(value)?Object.keys(value).length:!!value))uiError('工作流包含不能安全展开的子图');
    if(!Array.isArray(ui.links))uiError('界面工作流缺少完整的 LiteGraph links');
    if(!ui.nodes.length || ui.nodes.length>MAX_NODES)fail('COMFY_WORKFLOW_LIMIT','工作流须包含 1—1000 个节点。');
    const nodes=new Map(),schemas=new Map(),links=new Map(),graph={},ignoredNodes=[],legacySchemaNodes=[],seenIds=new Set();
    for(const node of ui.nodes) {
        if(!plain(node) || !nodeId(node.id) || typeof node.type!=='string' || seenIds.has(String(node.id)))uiError('界面节点编号或类型无效或重复',[node?.id ?? '?']);
        const id=String(node.id);
        seenIds.add(id);
        if(noteTypes.test(node.type)) {
            const connected=ui.links.some(link=>Array.isArray(link)?String(link[1])===id || String(link[3])===id:plain(link) && (String(link.origin_id)===id || String(link.target_id)===id)) ||
                Array.isArray(node.inputs) && node.inputs.some(slot=>slot?.link!==null && slot?.link!==undefined) ||
                Array.isArray(node.outputs) && node.outputs.some(slot=>Array.isArray(slot?.links) && slot.links.length);
            if(connected)uiError('注释节点含功能连接，无法作为纯注释忽略',[id]);
            ignoredNodes.push(id);continue;
        }
        if(virtualTypes.test(node.type) || node.is_virtual_node || node.mode!==undefined && node.mode!==0)uiError('包含虚拟、停用或旁路节点，不能直接转换',[id]);
        if(!own(info,node.type))uiError('当前服务没有此节点的 object_info 定义',[id],'COMFY_UI_SCHEMA_REQUIRED');
        const definition=info[node.type],properties=node.properties ?? {},moduleName=definition?.python_module ?? definition?.metadata?.python_module;
        const customModule=typeof moduleName==='string' && /(?:^|[./\\])custom_nodes(?:[./\\]|$)/i.test(moduleName);
        const registry=properties.cnr_id,auxiliary=properties.aux_id;
        const customRegistry=typeof registry==='string' && registry.trim() && registry!=='comfy-core' ||
            typeof auxiliary==='string' && auxiliary.trim() && !['comfyanonymous/ComfyUI','Comfy-Org/ComfyUI'].includes(auxiliary);
        const customValidation=definition?.custom_validate_inputs!==undefined && definition.custom_validate_inputs!==false && definition.custom_validate_inputs!==null;
        if(Array.isArray(node.widgets_values) && node.widgets_values.length && (customModule || customRegistry || customValidation))uiError('已知自定义节点的顺序控件无法由后端定义可靠还原',[id]);
        if(Array.isArray(node.widgets_values) && node.widgets_values.length && (typeof moduleName!=='string' || !moduleName.trim()))legacySchemaNodes.push(id);
        nodes.set(id,node);schemas.set(id,inputSchema(info[node.type],id));
        if(node._meta!==undefined && !plain(node._meta))uiError('节点元数据不是可保留的普通对象',[id]);
        const meta=plain(node._meta)?{...node._meta}:{};
        if(typeof node.title==='string' && !own(meta,'title'))meta.title=node.title;
        graph[id]={class_type:node.type,inputs:{},...(Object.keys(meta).length?{_meta:meta}:{})};
    }
    for(const raw of ui.links) {
        const link=Array.isArray(raw) && raw.length===6?{id:raw[0],origin_id:raw[1],origin_slot:raw[2],target_id:raw[3],target_slot:raw[4],type:raw[5]}:plain(raw)?raw:null;
        if(!link || !nodeId(link.id) || !nodeId(link.origin_id) || !nodeId(link.target_id) || !Number.isSafeInteger(link.origin_slot) || link.origin_slot<0 || !Number.isSafeInteger(link.target_slot) || link.target_slot<0 || links.has(String(link.id)))uiError('连接数据不完整或重复');
        const origin=nodes.get(String(link.origin_id)),target=nodes.get(String(link.target_id));
        if(!origin || !target)uiError('连接指向不存在的节点',[link.origin_id,link.target_id]);
        const sourceInfo=info[origin.type],outputs=sourceInfo.output;
        if(!Array.isArray(outputs) || link.origin_slot>=outputs.length)uiError('连接的输出端口无法由 object_info 验证',[origin.id]);
        const targetSlot=target.inputs?.[link.target_slot];
        if(!plain(targetSlot) || String(targetSlot.link)!==String(link.id) || typeof targetSlot.name!=='string')uiError('连接与目标输入槽不一致',[target.id]);
        const targetSpec=schemas.get(String(target.id)).inputs[targetSlot.name];
        if(!targetSpec)uiError('连接输入不在 object_info 中',[target.id]);
        const outputType=outputs[link.origin_slot],inputType=targetSpec.type;
        const compatible=(a,b)=>a===b || a==='*' || b==='*';
        if(typeof outputType!=='string' || typeof link.type!=='string' || !compatible(outputType,link.type) ||
            typeof inputType==='string' && !compatible(inputType,outputType) ||
            Array.isArray(inputType) && !compatible('COMBO',outputType) ||
            typeof targetSlot.type==='string' && !compatible(targetSlot.type,link.type))uiError('连接类型与当前节点定义不一致',[origin.id,target.id]);
        const port=origin.outputs?.[link.origin_slot];
        if(port?.links!==undefined && (!Array.isArray(port.links) || !port.links.some(id=>String(id)===String(link.id))))uiError('连接与来源输出槽不一致',[origin.id]);
        graph[String(target.id)].inputs[targetSlot.name]=[String(origin.id),link.origin_slot];
        links.set(String(link.id),link);
    }
    for(const [id,node]of nodes) {
        const schema=schemas.get(id),inputs=graph[id].inputs,slots=node.inputs ?? [];
        if(!Array.isArray(slots))uiError('界面输入槽格式不受支持',[id]);
        for(const slot of slots) {
            if(!plain(slot) || typeof slot.name!=='string' || !own(schema.inputs,slot.name))uiError('界面输入槽与节点定义不一致',[id]);
            if(slot.link!==null && slot.link!==undefined && !links.has(String(slot.link)))uiError('界面输入缺少对应连接',[id]);
        }
        const widgets=node.widgets_values ?? [],ordered=schema.order.filter(name=>schema.inputs[name].widget);
        if(!Array.isArray(widgets))uiError('控件并非可验证的顺序数组',[id]);
        const named=node.widgets_values_named;
        const sidecars=ordered.filter(name=>schema.inputs[name].options.control_after_generate===true);
        if(named!==undefined && (!plain(named) || Object.keys(named).some(name=>!ordered.includes(name) && !(name==='control_after_generate' && sidecars.length===1))))uiError('包含无法验证的具名控件',[id]);
        let index=0;
        for(const name of ordered) {
            const spec=schema.inputs[name];
            if(index>=widgets.length)uiError('控件数量不足，无法可靠还原 '+name,[id]);
            const raw=widgets[index++],value=own(inputs,name)?raw:widgetValue(raw,spec,id,name);
            if(named!==undefined && (!own(named,name) || !Object.is(named[name],value)))uiError('具名与顺序控件值冲突，无法确认前端实际取值',[id]);
            if(!own(inputs,name))inputs[name]=value;
            if(spec.options.control_after_generate===true) {
                if(!['fixed','increment','decrement','randomize'].includes(widgets[index]))uiError('种子控件缺少可验证的生成后控制值',[id]);
                if(named!==undefined && own(named,'control_after_generate') && named.control_after_generate!==widgets[index])uiError('种子控制的具名与顺序值冲突',[id]);
                index++;
            }
        }
        if(index!==widgets.length)uiError('存在不能从 object_info 验证的额外控件',[id]);
        for(const [name,spec]of Object.entries(schema.inputs))if(spec.required && !own(inputs,name))uiError('必需输入 '+name+' 没有控件值或连接',[id]);
    }
    if(!Object.keys(graph).length)uiError('界面工作流仅包含注释，没有可执行节点');
    validateSeeds(graph);
    return {graph,ignoredNodes,legacySchemaNodes};
}

/** Converts only schema-verifiable native widgets. Never guesses virtual nodes,
 * dynamic frontend controls, bypass semantics or subgraph expansion. */
export function decodeComfyWorkflow(raw,{objectInfo,filename}={}) {
    const data=read(raw),format=kind(data),isUi=format!=='api';
    const converted=isUi?convertUi(format==='ui-wrapper'?data.workflow:data,objectInfo):null;
    const graph=converted?converted.graph:apiGraph(data);
    const source={version:1,format:isUi?'ui':'api',nodeCount:Object.keys(graph).length,converted:isUi};
    if(typeof filename==='string')source.filename=filename.slice(0,300);
    const warnings=isUi?['已按当前节点定义转换普通控件；自定义前端控件、虚拟节点、旁路与子图请使用 ComfyUI 的 API 导出。']:[];
    if(converted?.ignoredNodes.length){source.ignoredNodes=converted.ignoredNodes;warnings.push('已忽略无功能连接的纯注释节点：'+converted.ignoredNodes.slice(0,8).map(id=>'#'+id).join('、')+'（共 '+converted.ignoredNodes.length+' 个，完整编号保留在来源说明）。');}
    if(converted?.legacySchemaNodes.length)warnings.push('节点 '+converted.legacySchemaNodes.slice(0,8).map(id=>'#'+id).join('、')+'（共 '+converted.legacySchemaNodes.length+' 个）的定义未标明 python_module；仅按标准控件顺序解释，不能证明自定义前端运行时序列化一致。');
    const stringSeeds=[];
    for(const [id,node]of Object.entries(graph))for(const key of ['seed','noise_seed'])if(typeof node.inputs[key]==='string' && /^\d+$/.test(node.inputs[key]))stringSeeds.push('#'+id+' / '+key);
    if(stringSeeds.length)warnings.push('种子已按来源字符串完整保留：'+stringSeeds.slice(0,8).join('、')+'（共 '+stringSeeds.length+' 项）；是否接受字符串由当前 ComfyUI 节点校验。');
    return {graph,source,warnings};
}
