const own=(value,key)=>Object.hasOwn(value,key);
const record=value=>!!value && typeof value==='object' && !Array.isArray(value);
const primitives=new Set(['INT','FLOAT','BOOLEAN','STRING']);
const redact=(value,key='')=>{
    let text=String(value);
    if(key)text=text.split(key).join('[已隐藏]');
    return text.replace(/\bBearer\s+[^\s,;]+/gi,'Bearer [已隐藏]');
};
const fail=message=>{throw Error(message);};

/** Pure URL/browser diagnostics. No connection, discovery, credentials or request. */
export function comfyConnectionInfo(base,{pageUrl}={}) {
    let parsed;
    try {parsed=new URL(typeof base==='string'?base.trim():'');}catch {fail('请填写 ComfyUI 的 HTTP(S) 地址。');}
    if(!['http:','https:'].includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash)
        fail('ComfyUI 地址须使用 HTTP(S)，不包含账号、查询参数或片段；令牌请填在独立认证栏。');
    const host=parsed.hostname.toLowerCase().replace(/\.$/,'').replace(/^\[|\]$/g,'');
    const parts=host.split('.').map(Number),ipv4=parts.length===4 && parts.every(value=>Number.isInteger(value)&&value>=0&&value<=255);
    const loopback=host==='localhost' || host==='::1' || ipv4 && parts[0]===127;
    const lan=!loopback && (ipv4 && (parts[0]===10 || parts[0]===192&&parts[1]===168 || parts[0]===172&&parts[1]>=16&&parts[1]<=31 || parts[0]===169&&parts[1]===254) || /^(?:fc|fd)[\da-f]{2}:|^fe[89ab][\da-f]:/i.test(host));
    const warnings=[],codes=[];
    const add=(code,message)=>{codes.push(code);warnings.push(message);};
    if(loopback)add('BROWSER_LOOPBACK','localhost 和 127.0.0.1 指当前浏览器所在设备；手机访问电脑服务时，请填电脑实际提供的局域网地址。');
    let page;
    try {if(pageUrl)page=new URL(pageUrl);}catch { /* A missing browser location is not a failed connection. */ }
    if(page?.protocol==='https:' && parsed.protocol==='http:') {
        if(loopback)add('HTTPS_TO_LOOPBACK','HTTPS 页面访问 HTTP 回环地址可能享有浏览器例外，但仍需服务端跨域及浏览器本地网络权限；不能据此确认连接已可用。');
        else add('MIXED_CONTENT','HTTPS 页面访问 HTTP 服务可能被混合内容或本地网络权限阻止。请配置可信 HTTPS 或与你的页面同源的服务入口。');
    }
    if(page && page.origin!==parsed.origin)add('CROSS_ORIGIN','此服务与酒馆页面不同源，服务端需允许当前页面来源跨域；浏览器权限和服务监听地址仍需分别确认。');
    const path=parsed.pathname.replace(/\/+$/,'') || '/';
    if(/\/(?:system_stats|object_info|view|history(?:\/[^/]+)?)$/.test(path))add('READ_ENDPOINT_AS_BASE','当前地址看起来是单项 API。请核对服务基址或代理前缀；本工具不会自动试其它端点。');
    return {base:parsed.href,origin:parsed.origin,hostname:parsed.hostname,locality:loopback?'loopback':lan?'lan':'remote',loopback,lan,codes,warnings};
}

function knownCustom(info) {
    return info?.custom_validate_inputs===true || info?.has_custom_validate_inputs===true || info?.validate_inputs===true || info?.VALIDATE_INPUTS===true ||
        typeof info?.python_module==='string' && /(?:^|[./])custom_nodes(?:[./]|$)/.test(info.python_module);
}
function dynamic(type,options) {
    return typeof type==='string' && /^COMFY_DYNAMIC/.test(type) || options?.remote || options?.multiselect;
}
const enumValues=(type,options)=>Array.isArray(type)?type:type==='COMBO' && Array.isArray(options?.options)?options.options:undefined;
const typeSet=value=>typeof value==='string'?value.split(',').map(item=>item.trim()).filter(Boolean):[];
const compatible=(from,to)=>{
    const a=typeSet(from),b=typeSet(to);
    if(!a.length || !b.length || [...a,...b].some(type=>['*','ANY','COMBO'].includes(type)))return true;
    return a.some(type=>b.includes(type));
};
function pythonNumber(value,integer) {
    if(typeof value==='boolean')return Number(value);
    if(typeof value==='number')return Number.isFinite(value)?integer?Math.trunc(value):value:NaN;
    if(typeof value!=='string' || !value.trim())return NaN;
    const text=value.trim();
    if(integer && !/^[+-]?\d(?:_?\d)*$/.test(text))return NaN;
    if(!integer && !/^[+-]?(?:(?:\d(?:_?\d)*)?(?:\.\d(?:_?\d)*)?|\d(?:_?\d)*\.?)(?:e[+-]?\d(?:_?\d)*)?$/i.test(text))return NaN;
    const number=Number(text.replaceAll('_',''));return Number.isFinite(number)?number:NaN;
}

/** Read-only evidence from /object_info. Unknown/dynamic types remain server-owned. */
export function inspectComfyWorkflowSchema(metadata,workflow,{key=''}={}) {
    if(!record(metadata) || !Object.values(metadata).some(info=>record(info?.input)))fail('ComfyUI 未返回可用于检查工作流的节点信息。');
    const graph=workflow?.graph;
    if(!record(graph) || !Object.keys(graph).length)fail('请先导入 ComfyUI API 格式工作流。');
    const issues=[],warnings=[],edges=new Map(),add=(node,field,message,warning=false)=>{
        const text=redact(message,key);
        if(warning)warnings.push(text);else issues.push({node: String(node),...(field?{field}:{}),message:text});
    };
    let anyOutput=false,allOutputFlags=true;
    for(const [id,node]of Object.entries(graph)) {
        edges.set(id,[]);
        if(!record(node) || typeof node.class_type!=='string' || !record(node.inputs)) {add(id,'','节点 #'+id+' 缺少有效的类型或输入对象。');continue;}
        const info=own(metadata,node.class_type)?metadata[node.class_type]:undefined;
        if(!record(info)) {add(id,'','服务端缺少节点 '+node.class_type+'，或该节点未能载入。');allOutputFlags=false;continue;}
        anyOutput ||= info.output_node===true;allOutputFlags &&= typeof info.output_node==='boolean';
        if(id===workflow.output && info.output_node===false && !info.has_intermediate_output)add(id,'','当前取图节点 #'+id+' 未声明为输出节点，请核对它是否会返回图片。',true);
        if(!record(info.input)) {add(id,'','节点 #'+id+' 没有可用的输入说明。',true);continue;}
        const required=record(info.input.required)?info.input.required:{},optional=record(info.input.optional)?info.input.optional:{};
        for(const [field,spec]of Object.entries({...optional,...required})) {
            if(!Array.isArray(spec) || !spec.length){add(id,field,'节点 #'+id+' 的输入 '+field+' 没有可识别的类型说明。',true);continue;}
            const [type,rawOptions]=spec,options=record(rawOptions)?rawOptions:{};
            if(dynamic(type,options))continue;
            if(!own(node.inputs,field)) {if(own(required,field))add(id,field,'缺少必填输入 '+field+'。');continue;}
            const value=node.inputs[field],enums=enumValues(type,options),types=typeSet(type),primitive=types.length>0 && types.every(item=>primitives.has(item));
            const first=Array.isArray(value)?String(value[0]):'',actualNode=Array.isArray(value) && own(graph,first);
            const expectsConnection=typeof type==='string' && !primitive && type!=='COMBO' && !types.some(item=>['*','ANY'].includes(item));
            const isLink=Array.isArray(value) && (actualNode || expectsConnection);
            if(isLink) {
                if(value.length!==2 || !['string','number'].includes(typeof value[0]) || !Number.isInteger(value[1]) || value[1]<0) {add(id,field,'输入 '+field+' 的节点连接须为 [节点编号, 非负整数输出序号]。');continue;}
                if(!own(graph,first)){add(id,field,'输入 '+field+' 连接的节点 #'+first+' 不存在。');continue;}
                edges.get(id).push(first);
                const source=graph[first],from=record(source)&&own(metadata,source.class_type)?metadata[source.class_type]:undefined;
                if(Array.isArray(from?.output)) {
                    if(value[1]>=from.output.length){add(id,field,'输入 '+field+' 的输出序号超出节点 #'+first+' 的端口范围。');continue;}
                    const outputType=from.output[value[1]];
                    if(typeof type==='string' && !enums && typeof outputType==='string' && !compatible(outputType,type))add(id,field,
                        '输入 '+field+' 的连接类型 '+outputType+' 与 '+type+' 不匹配。',knownCustom(info));
                }
                continue;
            }
            // Some custom nodes intentionally accept array/object literals.
            // A two-element string list is not by itself evidence of an API link.
            if(Array.isArray(value) || record(value) && !own(value,'__value__')) {
                add(id,field,'输入 '+field+' 使用复合字面值，需由服务端自定义节点验证。',true);continue;
            }
            const literal=record(value)&&own(value,'__value__')?value.__value__:value;
            if(typeof literal==='string' && /\{\{seed\}\}|%seed%/.test(literal) && ['INT','FLOAT'].includes(type))continue;
            if(enums) {
                if(!enums.some(item=>Object.is(item,literal)))add(id,field,'输入 '+field+' 的值「'+String(literal).slice(0,100)+'」不在服务端下拉选项中。',knownCustom(info));
            } else if(type==='INT' || type==='FLOAT') {
                const numeric=pythonNumber(literal,type==='INT');
                if(!Number.isFinite(numeric)){add(id,field,'输入 '+field+' 不能转换为有限的 '+type+' 数值。',knownCustom(info));continue;}
                if(typeof literal!=='number' || type==='INT' && !Number.isInteger(literal))add(id,field,'输入 '+field+' 会由服务端转换为 '+type+'；本地未改写原值。',true);
                if(typeof options.min==='number' && numeric<options.min || typeof options.max==='number' && numeric>options.max)add(id,field,'输入 '+field+' 超出服务端声明的数值范围。',knownCustom(info));
            } else if(type==='BOOLEAN' && typeof literal!=='boolean') {
                add(id,field,'输入 '+field+' 不是布尔值，服务端会按 Python 真值规则转换；非空文字 false 也可能变为真。',true);
            } else if(type==='STRING' && typeof literal!=='string')add(id,field,'输入 '+field+' 会由服务端转换为文字；本地未改写原值。',true);
        }
    }
    if(workflow.output && !own(graph,workflow.output))add('', '','所选 ComfyUI 输出节点不存在。');
    if(allOutputFlags && !anyOutput)add('','','工作流没有服务端认可的输出节点。');
    const visited=new Set(),active=new Set(),cycles=new Set();
    function walk(id,path) {
        if(active.has(id)) {
            const cycle=path.slice(path.indexOf(id));const signature=[...cycle].sort().join('|');
            if(!cycles.has(signature)){cycles.add(signature);add(id,'','节点连接存在有向环：'+[...cycle,id].join(' → ')+'。');}return;
        }
        if(visited.has(id))return;
        active.add(id);
        for(const next of edges.get(id)??[])walk(next,[...path,id]);
        active.delete(id);visited.add(id);
    }
    for(const id of edges.keys())walk(id,[]);
    return {nodeCount:Object.keys(graph).length,issues:issues.map(issue=>({...issue,node:redact(issue.node,key),...(issue.field?{field:redact(issue.field,key)}:{})})),warnings:[...new Set(warnings)]};
}

/** Explicit unknown states cannot be mistaken for a successful cached preview. */
export function comfyHistoryState(result) {
    if(!record(result))return {state:'pending',terminal:false,allowImages:false};
    if(!own(result,'status'))return {state:'legacy',terminal:false,allowImages:true};
    const status=result.status;
    if(!record(status))return {state:'unknown',terminal:false,allowImages:false};
    const messages=Array.isArray(status.messages)?status.messages:[];
    if(status.status_str==='interrupted' || messages.some(entry=>entry?.[0]==='execution_interrupted'))return {state:'interrupted',terminal:true,allowImages:false};
    if(status.status_str==='error' || messages.some(entry=>entry?.[0]==='execution_error'))return {state:'error',terminal:true,allowImages:false};
    if(status.status_str!==undefined && !['success','pending','running'].includes(status.status_str))return {state:'unknown',terminal:false,allowImages:false};
    if(status.status_str==='success' && status.completed===false || ['pending','running'].includes(status.status_str) && status.completed===true)return {state:'unknown',terminal:false,allowImages:false};
    if(['pending','running'].includes(status.status_str))return {state:'pending',terminal:false,allowImages:false};
    if(status.status_str==='success' || status.completed===true)return {state:'success',terminal:true,allowImages:true};
    if(status.completed===false)return {state:'pending',terminal:false,allowImages:false};
    return {state:'unknown',terminal:false,allowImages:false};
}
