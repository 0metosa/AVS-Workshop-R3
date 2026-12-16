import {importComfyWorkflow,validateComfyWorkflow,comfySeedBinding} from './comfyui.js';

const LIMIT=2*1024*1024;
const forbidden=new Set(['__proto__','prototype','constructor']);
const record=value=>!!value && typeof value==='object' && !Array.isArray(value);
const primitive=value=>typeof value==='string' || typeof value==='boolean' || typeof value==='number' && Number.isFinite(value);
const own=(value,key)=>Object.hasOwn(value,key);
const textKeys=/^(?:text(?:_[glabc])?|clip_[lg]|t5xxl|positive(?:_prompt)?|negative(?:_prompt)?|prompt(?:_[abc])?|string(?:_[abc])?)$/i;

function inspect(value,ancestors=new Set()) {
    if(value===null || primitive(value))return;
    if(typeof value!=='object' || ancestors.has(value))throw Error('工作流包含无效数值或循环数据。');
    if(!Array.isArray(value) && ![Object.prototype,null].includes(Object.getPrototypeOf(value)))throw Error('工作流只能包含普通 JSON 数据。');
    ancestors.add(value);
    for(const [key,item]of Object.entries(value)) {
        if(forbidden.has(key))throw Error('工作流包含不允许的字段：'+key+'。');
        inspect(item,ancestors);
    }
    ancestors.delete(value);
}

const linkValue=(graph,value)=>Array.isArray(value)&&value.length===2&&typeof value[0]==='string'&&
    own(graph,value[0])&&Number.isInteger(value[1])&&value[1]>=0;
const linkShape=value=>Array.isArray(value)&&value.length===2&&typeof value[0]==='string'&&Number.isInteger(value[1]);

function validateGraph(graph,literals=new Set()) {
    inspect(graph);
    for(const [id,node]of Object.entries(graph)) {
        if(!node.class_type.trim())throw Error('节点 #'+id+' 缺少有效的节点类型。');
        for(const [key,value]of Object.entries(node.inputs)) {
        // API links use [node ID, output index]. Other array/object literals
        // remain intact for custom nodes and are edited through the JSON view.
        if(literals.has(JSON.stringify([id,key])) || !Array.isArray(value) || !value.length || typeof value[0]!=='string' ||
            !own(graph,value[0]) && (value.length!==2 || typeof value[1]!=='number'))continue;
        if(value.length!==2 || !own(graph,value[0]) || !Number.isInteger(value[1]) || value[1]<0 || value[0]===id) {
            throw Error('节点 #'+id+' 的 '+key+' 包含无效节点连接。');
        }
        }
    }
}

function rebuild(workflow,graph,literals) {
    if(!record(workflow?.graph))throw Error('请先导入或创建 ComfyUI 工作流。');
    inspect(graph);
    const raw=JSON.stringify(graph);
    if(raw.length>LIMIT)throw Error('工作流 JSON 超过 2 MiB。');
    const parsed=importComfyWorkflow(raw,workflow.name || 'ComfyUI 工作流');
    validateGraph(parsed.graph,literals);
    // Preserve explicit empty bindings, too: blank seed/negative means retaining
    // the workflow values rather than re-enabling an inferred injection point.
    for(const key of ['positive','negative','output','seed'])if(own(workflow,key))parsed[key]=workflow[key];
    try {validateComfyWorkflow(parsed);}catch(error) {
        throw Error('修改后的工作流或原节点绑定无效：'+error.message);
    }
    return {...structuredClone(workflow),...parsed};
}

function managedInputs(workflow,node,key,value) {
    const result=[];
    for(const kind of ['positive','negative']) {
        const binding=workflow[kind];
        if(!binding)continue;
        if(binding==='markers') {
            const expression=kind==='positive'?/\{\{positive\}\}|%prompt%/:/\{\{negative\}\}|%negative_prompt%/;
            if(typeof value==='string' && expression.test(value))result.push(kind==='positive'?'正面提示词':'负面提示词');
        } else if(binding===JSON.stringify([node,key]) || binding===JSON.stringify([node]) && typeof value==='string' && textKeys.test(key))result.push(kind==='positive'?'正面提示词':'负面提示词');
    }
    const seed=comfySeedBinding(workflow);
    if(seed===JSON.stringify([node,key]) || seed==='markers' && typeof value==='string' && /\{\{seed\}\}|%seed%/.test(value))result.push('种子');
    return result;
}

function copyJSON(value) {
    try {inspect(value);const raw=JSON.stringify(value);return raw!==undefined&&new TextEncoder().encode(raw).length<=8*1024*1024?JSON.parse(raw):undefined;}catch{return undefined;}
}

/** Keep only definitions for node classes used by this graph, never credentials,
 * outputs, Python source, or the entire server's node registry. Memory only. */
export function comfyMetadataForWorkflow(workflow,metadata) {
    const result={};
    if(!record(metadata))return result;
    const maxBytes=8*1024*1024;
    let fieldsSeen=0;
    const complete=value=>{
        inspect(value);
        const raw=JSON.stringify(value);
        if(raw===undefined||new TextEncoder().encode(raw).length>maxBytes)throw Error('服务器节点说明超过 8 MiB，未加载；仍可查看全部现有 API 输入。');
        return JSON.parse(raw);
    };
    const classes=new Set(Object.values(workflow?.graph??{}).map(node=>node.class_type));
    for(const type of classes) {
        if(typeof type!=='string'||forbidden.has(type)||!own(metadata,type)||!record(metadata[type]?.input))continue;
        const input={};
        for(const group of ['required','optional','hidden']) {
            const fields=metadata[type].input[group];
            if(!record(fields))continue;
            input[group]={};
            const entries=Object.entries(fields);fieldsSeen+=entries.length;
            if(fieldsSeen>16384)throw Error('服务器节点输入声明超过 16384 项，未加载；仍可查看全部现有 API 输入。');
            for(const [key,spec]of entries) {
                if(forbidden.has(key))continue;
                if(group==='hidden'&&typeof spec==='string') {input[group][key]=[spec,{}];continue;}
                if(!Array.isArray(spec)) {input[group][key]=complete(spec);continue;}
                const rawType=spec[0],options=record(spec[1])?spec[1]:{},safe={};
                for(const name of ['min','max','step','round'])if(typeof options[name]==='number'&&Number.isFinite(options[name]))safe[name]=options[name];
                for(const name of ['tooltip','description','label','display_name'])if(typeof options[name]==='string')safe[name]=options[name];
                for(const name of ['forceInput','multiline','multiselect','image_upload','video_upload','audio_upload'])if(typeof options[name]==='boolean')safe[name]=options[name];
                if(options.remote)safe.remote=true;
                if(own(options,'default')&&options.default!==undefined)safe.default=complete(options.default);
                if(Array.isArray(options.options)) {
                    if(options.options.length>32768)throw Error('服务器枚举超过 32768 项，未加载；原值未修改。');
                    safe.options=complete(options.options);
                }
                if(Array.isArray(rawType)) {
                    if(rawType.length>32768)throw Error('服务器枚举超过 32768 项，未加载；原值未修改。');
                    input[group][key]=[complete(rawType),safe];
                } else if(typeof rawType==='string')input[group][key]=[rawType,safe];
                else input[group][key]=complete(spec);
            }
        }
        result[type]={input};
    }
    return complete(result);
}

function definitions(metadata,type) {
    const groups=record(metadata)&&own(metadata,type)?metadata[type]?.input:undefined;
    const result=new Map();
    for(const group of ['optional','hidden','required'])for(const [key,spec]of Object.entries(record(groups?.[group])?groups[group]:{})) {
        if(forbidden.has(key))continue;
        const valid=Array.isArray(spec)&&(typeof spec[0]==='string'||Array.isArray(spec[0])) || group==='hidden'&&typeof spec==='string';
        if(!valid) {
            result.set(key,{declared:true,required:group==='required',optional:group==='optional',hidden:group==='hidden',
                schemaType:'UNKNOWN',rawDefinition:copyJSON(spec),unsupported:true});continue;
        }
        const [kind,options={}]=typeof spec==='string'?[spec,{}]:spec;
        if(typeof kind!=='string'&&!Array.isArray(kind))continue;
        const settings=record(options)?options:{},dynamic=!!settings.remote||!!settings.multiselect,values=!dynamic&&Array.isArray(kind)?kind:
            kind==='COMBO'&&!dynamic&&Array.isArray(settings.options)?settings.options:undefined;
        const schema={declared:true,required:group==='required',optional:group==='optional',hidden:group==='hidden',
            schemaType:Array.isArray(kind)?'COMBO':kind,description:typeof(settings.tooltip??settings.description)==='string'?(settings.tooltip??settings.description):'',
            forceInput:settings.forceInput===true,dynamic,
            frontendUpload:['image_upload','video_upload','audio_upload'].filter(key=>settings[key]===true)};
        if(typeof kind==='string'&&kind.startsWith('COMFY_DYNAMIC'))Object.assign(schema,{unsupported:true,rawDefinition:copyJSON(spec)});
        if(values) {
            if(values.every(primitive))schema.enum=values.map(value=>structuredClone(value));
            else schema.enumValues=structuredClone(values);
        }
        for(const name of ['min','max','step'])if(typeof settings[name]==='number'&&Number.isFinite(settings[name]))schema[name]=settings[name];
        if(own(settings,'default')) {const value=copyJSON(settings.default);if(value!==undefined)schema.default=value;}
        result.set(key,schema);
    }
    return result;
}

const schemaPrimitive=type=>({INT:'number',FLOAT:'number',BOOLEAN:'boolean',BOOL:'boolean',STRING:'string',COMBO:'string'})[type];

/** One row represents exactly one node input; no input name is broadcast.
 * Declared-but-absent inputs are information, never graph mutations. */
export function listComfyNodeInputs(workflow,nodeId,metadata) {
    const graph=workflow?.graph;
    if(!record(graph) || !own(graph,nodeId))return [];
    const inputs=graph[nodeId].inputs,specs=definitions(metadata,graph[nodeId].class_type),keys=[...Object.keys(inputs),...[...specs.keys()].filter(key=>!own(inputs,key))];
    return keys.map(key=>{
        const present=own(inputs,key),value=present?inputs[key]:undefined,schema=specs.get(key)??{declared:false,required:false,optional:false,hidden:false},
            linked=linkValue(graph,value),type=present?typeof value:schemaPrimitive(schema.schemaType)??(own(schema,'default')?typeof schema.default:'object'),warnings=[];
        if(!present&&schema.required)warnings.push('缺少必填输入，需明确补充后再检查工作流。');
        if(present&&schema.enum&&!schema.enum.some(option=>Object.is(option,value)))warnings.push('当前原值未在服务端枚举中，已保留；不会自动替换。');
        if(schema.dynamic)warnings.push('此输入使用远程或多选控件；这里只编辑原 API 值，不请求远程选项或推测前端控件。');
        if(schema.enumValues)warnings.push('服务端枚举含复合值，完整选项供查看；如需修改，请明确使用 JSON。');
        if(schema.unsupported)warnings.push('此服务端输入定义无法转换为普通控件，原定义与现有值仍保留；请通过完整 API JSON 或 ComfyUI 处理未识别的声明。');
        if(schema.frontendUpload?.length)warnings.push('选择服务端已有文件；原生上传等前端控件需在 ComfyUI 中操作。');
        if(present&&record(metadata)&&!schema.declared)warnings.push('服务端未声明此输入，保留工作流原值。');
        const expected=schemaPrimitive(schema.schemaType),mismatch=present&&expected&&schema.schemaType!=='COMBO'&&typeof value!==expected;
        if(mismatch)warnings.push('原值类型与服务端说明不同，已保留；可明确开启 JSON 编辑后修正。');
        const managed=managedInputs(workflow,String(nodeId),key,value);
        const editor=linked||!present&&(schema.hidden||schema.unsupported)?'link':schema.unsupported||schema.enumValues||mismatch||present&&!primitive(value)||!present&&own(schema,'default')&&schema.default===null?'json':
            schema.enum?'enum':schemaPrimitive(schema.schemaType)==='number'||type==='number'?'number':
                schemaPrimitive(schema.schemaType)==='boolean'||type==='boolean'?'boolean':
                    schemaPrimitive(schema.schemaType)==='string'||type==='string'?'text':'json';
        return {node:String(nodeId),key,value:present?structuredClone(value):undefined,type,editable:primitive(value),
            present,...schema,linked,managed,warnings,editor};
    });
}

/** The caller supplies typed primitive values. The original workflow is never mutated. */
export function applyComfyNodeInputs(workflow,nodeId,changes,metadata,options={}) {
    if(!record(workflow?.graph) || typeof nodeId!=='string' || forbidden.has(nodeId) || !own(workflow.graph,nodeId))throw Error('所选工作流节点已不存在。');
    if(!record(changes))throw Error('节点参数格式无效。');
    if(!record(options)||['add','json'].some(key=>options[key]!==undefined&&(!Array.isArray(options[key])||options[key].some(item=>typeof item!=='string'||forbidden.has(item)))))throw Error('输入添加或 JSON 编辑须明确指定字段列表。');
    inspect(changes);
    const graph=structuredClone(workflow.graph),inputs=graph[nodeId].inputs,rows=new Map(listComfyNodeInputs(workflow,nodeId,metadata).map(row=>[row.key,row]));
    const additions=new Set(options.add??[]),json=new Set(options.json??[]),literals=new Set();
    for(const [key,value]of Object.entries(changes)) {
        const row=rows.get(key),present=own(inputs,key);
        if(forbidden.has(key)||!row||!present&&(!additions.has(key)||!row.declared||row.hidden||row.unsupported))throw Error('节点输入已不存在、声明未识别或尚未明确添加：'+key+'。');
        if(present&&Object.is(value,inputs[key]))continue;
        if(row.managed.length)throw Error('输入 '+key+' 由'+row.managed.join('、')+'入口管理，请在对应入口修改。');
        if(row.linked||linkShape(value))throw Error('节点连接不能在参数栏中修改，请使用完整 JSON 编辑。');
        if(present&&!primitive(inputs[key])&&!json.has(key))throw Error('复合输入须明确开启 JSON 编辑后修改。');
        if(!primitive(value)&&!json.has(key))throw Error('输入 '+key+' 的类型无效，请使用受控 JSON 编辑。');
        if(!json.has(key)&&present&&!row.enum&&typeof value!==typeof inputs[key])throw Error('输入 '+key+' 的类型无效，请保持原有文字、数字或开关类型。');
        if(row.enum&&!row.enum.some(option=>Object.is(option,value)))throw Error('输入 '+key+' 的值不在服务端枚举中。');
        if(row.enumValues&&!row.enumValues.some(option=>JSON.stringify(option)===JSON.stringify(value)))throw Error('输入 '+key+' 的 JSON 值不在服务端枚举中。');
        const expected=schemaPrimitive(row.schemaType);
        if(expected&&row.schemaType!=='COMBO'&&typeof value!==expected&&!(value===null&&own(row,'default')&&row.default===null))throw Error('输入 '+key+' 与服务端类型 '+row.schemaType+' 不符。');
        if(typeof value==='number') {
            if(!Number.isFinite(value)||row.schemaType==='INT'&&!Number.isInteger(value))throw Error('输入 '+key+' 的数字类型无效。');
            if(row.min!==undefined&&value<row.min||row.max!==undefined&&value>row.max)throw Error('输入 '+key+' 超出服务端范围。');
        }
        inputs[key]=structuredClone(value);
        if(json.has(key))literals.add(JSON.stringify([nodeId,key]));
    }
    return rebuild(workflow,graph,literals);
}

/** Explicit full-graph replacement supports custom inputs without flattening links. */
export function replaceComfyWorkflowGraph(workflow,raw) {
    if(typeof raw!=='string' || raw.length>LIMIT)throw Error('工作流 JSON 超过 2 MiB。');
    let data;
    try {data=JSON.parse(raw.replace(/^\uFEFF/,''));}catch {throw Error('无法读取工作流 JSON，请检查语法。');}
    inspect(data);
    const parsed=importComfyWorkflow(raw,workflow?.name || 'ComfyUI 工作流');
    return rebuild(workflow,parsed.graph);
}
