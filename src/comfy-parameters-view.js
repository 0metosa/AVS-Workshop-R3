import {listComfyNodeInputs,applyComfyNodeInputs,replaceComfyWorkflowGraph,comfyMetadataForWorkflow} from './comfy-parameters.js';

export function comfyParametersMarkup() {
    return `<details class="studio-card studio-stack" data-field="comfyParameters">
      <summary>工作流参数（高级）</summary>
      <p class="studio-note">显示当前 API 节点图中的全部输入，只修改选中的节点。读取服务器节点说明后可查看真实选项、范围及未填写的输入；明确添加后才写入工作流。本页不会提交生图任务。</p>
      <button type="button" data-field="comfyParameterMetadataRefresh" data-lock>读取服务器参数选项</button>
      <p class="studio-note" data-field="comfyParameterSchemaStatus" role="status"></p>
      <p class="studio-note">这里编辑服务端 API 输入。ComfyUI 网页的前端扩展面板、动态控件和额外功能仍需在对应前端使用，不代表已复刻其完整界面。</p>
      <label>选择节点<select data-field="comfyParameterNode" data-lock></select></label>
      <div class="studio-stack" data-field="comfyParameterRows"></div>
      <button type="button" data-field="comfyParameterApply" data-lock>应用当前节点修改</button>
      <p class="studio-note" data-field="comfyParameterStatus" role="status"></p>
      <details class="studio-stack">
        <summary>完整 API 节点图 JSON</summary>
        <p class="studio-note">可编辑自定义节点、连接和复合输入。保留现有提示词、回图和种子绑定；绑定指向的输入被删除时会拒绝应用。服务器是否安装了模型和节点，请用“检查连接与工作流”验证。</p>
        <label>API 节点图<textarea data-field="comfyParameterJSON" rows="12" spellcheck="false" data-lock></textarea></label>
        <div class="studio-row">
          <button type="button" data-field="comfyParameterJSONReset" data-lock>重新载入当前图</button>
          <button type="button" data-field="comfyParameterJSONApply" data-lock>应用完整 JSON</button>
        </div>
      </details>
    </details>`;
}

/** Metadata is session data from a checked endpoint, never part of a workflow.
 * setMetadata(info,{scope}) requires the exact current caller-supplied scope.
 */
export function createComfyParametersView({host,field,workflow,onApply,busy=()=>false,status=()=>{},scope=()=>'',onLoadMetadata}) {
    const document=host.document;
    let disposed=false,current,signature='',selected='',applying=false,loadingMetadata=false,renderScope='',schema,schemaScope,schemaClasses='',schemaError='',revision=0,renderRevision=-1;
    const drafts=new Map(),controls=new Map();
    const fingerprint=value=>value?JSON.stringify(value):'';
    const classes=value=>JSON.stringify([...new Set(Object.values(value?.graph??{}).map(node=>node.class_type))].sort());
    const scopeValue=()=>scope();
    const has=(value,key)=>Object.hasOwn(value,key);
    function note(message,type='success') {
        field('comfyParameterStatus').textContent=message;
        status(message,type);
    }
    function metadataFor(value) {
        if((schema||schemaError) && (schemaScope!==scopeValue() || schemaClasses!==classes(value))) {
            schema=undefined;schemaScope=undefined;schemaError='';revision++;
        }
        return schema;
    }
    function draftFor(key) {
        let node=drafts.get(selected);
        if(!node){node=Object.create(null);drafts.set(selected,node);}
        return has(node,key)?node[key]:(node[key]={});
    }
    function lock() {
        const disabled=disposed || applying || busy() || !current?.graph;
        for(const name of ['comfyParameterNode','comfyParameterApply','comfyParameterJSON','comfyParameterJSONApply','comfyParameterJSONReset'])field(name).disabled=disabled;
        field('comfyParameterMetadataRefresh').disabled=disabled || loadingMetadata || typeof onLoadMetadata!=='function';
        for(const {input,row,enable,jsonToggle}of controls.values()) {
            const protectedInput=row.managed.length>0;
            if(enable)enable.disabled=disabled || protectedInput;
            if(jsonToggle)jsonToggle.disabled=disabled || protectedInput;
            input.disabled=disabled || protectedInput || !!enable&&!enable.checked || !!jsonToggle&&!jsonToggle.checked;
            if(jsonToggle)input.hidden=!jsonToggle.checked;
        }
        field('comfyParameterApply').disabled=disabled || ![...controls.values()].some(({row})=>!row.managed.length);
    }
    function hint(wrapper,message) {
        if(!message)return;
        const node=document.createElement('span');node.className='studio-note';node.textContent=message;wrapper.append(node);
    }
    function toggle(wrapper,key,text,kind,checked) {
        const label=document.createElement('label'),input=document.createElement('input'),caption=document.createElement('span');
        label.className='studio-check';input.type='checkbox';input.dataset.lock='';input.dataset[kind]=key;
        input.checked=checked;caption.textContent=text;label.append(input,caption);wrapper.append(label);return input;
    }
    function initialValue(row) {
        if(row.present)return row.value;
        if(has(row,'default'))return row.default;
        if(row.enum?.length)return row.enum[0];
        if(row.editor==='boolean')return false;
        if(row.editor==='number')return row.min??0;
        if(row.editor==='text')return '';
        return null;
    }
    function renderNode() {
        controls.clear();
        const container=field('comfyParameterRows');container.replaceChildren();
        const metadata=metadataFor(current);
        field('comfyParameterSchemaStatus').textContent=metadata?
            '已读取当前服务的节点说明；默认值仅供查看，未填写的输入不会自动加入。':
            schemaError || '尚未读取当前服务的节点说明；下方保留全部现有 API 输入，不推测下拉选项或可选默认值。';
        for(const row of listComfyNodeInputs(current,selected,metadata)) {
            const wrapper=document.createElement('div'),caption=document.createElement('span');wrapper.className='studio-stack';
            caption.textContent=row.key;wrapper.append(caption);
            hint(wrapper,[row.schemaType,row.required?'必填':row.optional?'可选':row.hidden?'服务端隐藏输入':'工作流现有输入',row.present?'':'未填写',
                row.min!==undefined?'最小值 '+row.min:'',row.max!==undefined?'最大值 '+row.max:'',row.step!==undefined?'步长 '+row.step:''].filter(Boolean).join(' · '));
            if(has(row,'default'))hint(wrapper,'服务端默认值：'+JSON.stringify(row.default));
            if(row.enumValues)hint(wrapper,'服务端完整复合枚举：'+JSON.stringify(row.enumValues));
            if(has(row,'rawDefinition'))hint(wrapper,'服务端原始输入说明：'+JSON.stringify(row.rawDefinition));
            hint(wrapper,row.description);
            for(const warning of row.warnings)hint(wrapper,warning);
            if(row.key==='batch_size'&&row.present&&Number(row.value)>1)
                hint(wrapper,'当前 AVS 只读取所选回图节点的首张图片；其余图片保留在 ComfyUI 历史中。');
            if(row.editor==='link' || !row.present && row.forceInput) {
                const value=document.createElement('pre');value.className='studio-note';
                value.textContent=row.present?JSON.stringify(row.value,null,2):'（未写入工作流）';wrapper.append(value);
                hint(wrapper,row.unsupported?'此声明未识别，不在此添加；请通过完整 API JSON 或 ComfyUI 处理。':row.hidden?'由服务端提供，不在此自动添加。':'节点连接，只读；如需修改，请使用完整 JSON。');
                if(row.managed.length)hint(wrapper,'由'+row.managed.join('、')+'入口管理，生成时会被本轮内容替换。');
                container.append(wrapper);continue;
            }
            const draft=draftFor(row.key),value=has(draft,'raw')?draft.raw:initialValue(row);
            let enable,jsonToggle;
            if(!row.present) {
                enable=toggle(wrapper,row.key,row.required?'明确补充此必填输入':'添加此可选输入','comfyAdd',draft.add===true);
                enable.onchange=()=>{draft.add=enable.checked;lock();};
            }
            const input=document.createElement(row.editor==='enum'?'select':row.editor==='text'||row.editor==='json'?'textarea':'input');
            input.dataset.lock='';input.dataset.comfyInput=row.key;
            input.setAttribute?.('aria-label',row.key);
            if(row.editor==='enum') {
                const values=row.enum??[],options=values.map((item,index)=>{
                    const option=document.createElement('option');option.value=String(index);option.textContent=String(item);return option;
                });
                let index=values.findIndex(item=>Object.is(item,value));
                if(index<0) {
                    const option=document.createElement('option');option.value='original';option.textContent='当前原值（服务端未列出）：'+JSON.stringify(value);
                    options.unshift(option);
                }
                input.replaceChildren(...options);input.value=index>=0?String(index):'original';
            } else if(row.editor==='boolean'){input.type='checkbox';input.checked=value;}
            else if(row.editor==='number') {
                input.type='number';input.step=String(row.step??(row.schemaType==='INT'?1:'any'));input.value=String(value);
                if(row.min!==undefined)input.min=String(row.min);if(row.max!==undefined)input.max=String(row.max);
            } else if(row.editor==='json') {
                const preview=document.createElement('pre');preview.className='studio-note';preview.textContent=JSON.stringify(initialValue(row),null,2);wrapper.append(preview);
                if(row.present) {
                    jsonToggle=toggle(wrapper,row.key,'编辑此输入的 JSON','comfyJson',draft.json===true);
                    jsonToggle.onchange=()=>{draft.json=jsonToggle.checked;lock();};
                } else hint(wrapper,'明确添加后可编辑此输入的 JSON；默认内容不会提前写入工作流。');
                input.rows=5;input.spellcheck=false;input.value=has(draft,'raw')?String(draft.raw):JSON.stringify(initialValue(row),null,2);
            } else {input.rows=2;input.value=String(value);}
            input.oninput=input.onchange=()=>{
                draft.raw=row.editor==='boolean'?input.checked:row.editor==='enum'?
                    input.value==='original'?value:row.enum[Number(input.value)]:input.value;
            };
            wrapper.append(input);controls.set(row.key,{input,row,enable,jsonToggle,initial:value});
            if(row.managed.length)hint(wrapper,'由'+row.managed.join('、')+'入口管理，生成时会被本轮内容替换。');
            container.append(wrapper);
        }
        lock();
    }
    function refresh(force=false) {
        if(disposed)return;
        const next=workflow(),nextSignature=fingerprint(next),nextScope=scopeValue();metadataFor(next);
        const changed=nextSignature!==signature || nextScope!==renderScope;
        if(force || changed || renderRevision!==revision) {
            current=next;signature=nextSignature;renderScope=nextScope;renderRevision=revision;
            if(force||changed)drafts.clear();
            const select=field('comfyParameterNode'),nodes=Object.entries(current?.graph??{});
            select.replaceChildren(...nodes.map(([id,node])=>{
                const option=document.createElement('option');option.value=id;option.textContent='#'+id+' · '+String(node._meta?.title||node.class_type).slice(0,100);return option;
            }));
            if(!nodes.some(([id])=>id===selected))selected=nodes[0]?.[0]??'';
            select.value=selected;
            if(force||changed)field('comfyParameterJSON').value=current?.graph?JSON.stringify(current.graph,null,2):'';
            field('comfyParameterStatus').textContent=current?.graph?'按节点编辑，点击应用后保存。':'请先导入或创建工作流。';
            renderNode();
        }
        lock();
    }
    function setMetadata(objectInfo,options={}) {
        if(disposed || !has(options,'scope') || typeof options.scope!=='string' || options.scope!==scopeValue())return false;
        const next=workflow();
        try {
            schema=comfyMetadataForWorkflow(next,objectInfo);
            if(!Object.keys(schema).length)throw Error('服务端未提供当前工作流节点的输入说明，未加载；全部现有 API 输入仍可查看。');
            schemaScope=options.scope;schemaClasses=classes(next);schemaError='';revision++;refresh();return true;
        }
        catch(error) {schema=undefined;schemaScope=options.scope;schemaClasses=classes(next);schemaError=error.message;revision++;refresh();note(error.message,'warning');return false;}
    }
    function stillCurrent() {
        if(fingerprint(workflow())!==signature || scopeValue()!==renderScope)throw Error('工作流或服务地址已变化，请重新载入后编辑。');
    }
    async function apply(build) {
        if(disposed || applying || busy())return;
        try {
            stillCurrent();applying=true;lock();
            const next=build();
            await onApply(next);
            if(!disposed){refresh(true);note('已应用并保存工作流参数，尚未提交生图任务。');}
        }catch(error){if(!disposed)note(error.message,'warning');}
        finally {applying=false;if(!disposed)lock();}
    }
    const node=field('comfyParameterNode'),applyButton=field('comfyParameterApply'),jsonApply=field('comfyParameterJSONApply'),jsonReset=field('comfyParameterJSONReset'),metadataRefresh=field('comfyParameterMetadataRefresh');
    node.onchange=()=>{if(disposed || applying || busy())return;selected=node.value;renderNode();};
    applyButton.onclick=()=>apply(()=>{
        const changes={},add=[],json=[];
        for(const [key,{input,row,enable,jsonToggle,initial}]of controls) {
            if(row.managed.length || enable&&!enable.checked || jsonToggle&&!jsonToggle.checked)continue;
            let value;
            if(row.editor==='json') {try {value=JSON.parse(input.value);}catch {throw Error('输入 '+key+' 的 JSON 无法读取。');}json.push(key);}
            else if(row.editor==='enum')value=input.value==='original'?initial:row.enum[Number(input.value)];
            else if(row.editor==='number') {
                if(String(input.value).trim()==='')throw Error('数字参数 '+key+' 不能为空。');value=Number(input.value);
            } else value=row.editor==='boolean'?input.checked:input.value;
            if(!row.present){changes[key]=value;add.push(key);}
            else if(JSON.stringify(value)!==JSON.stringify(row.value))changes[key]=value;
        }
        return applyComfyNodeInputs(current,selected,changes,metadataFor(current),{add,json});
    });
    jsonApply.onclick=()=>apply(()=>replaceComfyWorkflowGraph(current,field('comfyParameterJSON').value));
    jsonReset.onclick=()=>{if(!disposed && !applying && !busy())refresh(true);};
    metadataRefresh.onclick=async()=>{
        if(disposed||applying||loadingMetadata||busy()||typeof onLoadMetadata!=='function')return;
        loadingMetadata=true;lock();
        try {await onLoadMetadata();}catch(error){if(!disposed)note(error.message,'warning');}
        finally {loadingMetadata=false;if(!disposed)lock();}
    };
    refresh(true);
    return {refresh,setMetadata,dispose(){disposed=true;schema=undefined;drafts.clear();controls.clear();
        node.onchange=applyButton.onclick=jsonApply.onclick=jsonReset.onclick=metadataRefresh.onclick=null;}};
}
