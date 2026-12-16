import {replyReader} from './reply-reading.js';

export function openReplyReadingView(host,getContext,getMessages,reader=replyReader) {
    const document=host.document;
    document.getElementById('avs-reply-reading-view')?.remove();
    const dialog=document.createElement('dialog');dialog.id='avs-reply-reading-view';
    dialog.setAttribute('aria-label','正文与模块读取');
    dialog.style.cssText='position:fixed;top:calc(var(--avs-visible-top,0px) + 20px);left:calc(var(--avs-visible-left,0px) + var(--avs-visible-width,100vw) * .5);right:auto;bottom:auto;transform:translateX(-50%);width:min(720px,calc(var(--avs-visible-width,100vw) - 32px));max-height:max(0px,min(calc(var(--avs-visible-height,100dvh) * .85),calc(var(--avs-visible-height,100dvh) - 40px)));margin:0;overflow:auto;padding:16px;border:1px solid #a9cfe3;border-radius:16px;background:#f5fbff;color:#17334a;font:15px/1.6 system-ui;box-sizing:border-box;';
    const add=(tag,text,parent=dialog)=>{const node=document.createElement(tag);if(text)node.textContent=text;parent.append(node);return node;};
    const heading=add('div');heading.style.cssText='position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:8px;background:#f5fbff';
    add('strong','正文与模块读取',heading);
    const close=add('button','关闭',heading);close.type='button';close.onclick=()=>dialog.close();
    add('p','正文用于确认已发生的剧情；状态模块单独参考；选项、计划和代码忽略。这里可预览并调整两套系统共用的规则。');
    const select=add('select');select.setAttribute('aria-label','预览AI楼层');select.style.cssText='width:100%;min-height:44px;font-size:16px';
    const messages=()=>getMessages?getMessages():getContext().chat.map((m,index)=>({message_id:index,role:m.is_user?'user':'assistant',message:m.mes}));
    const rows=messages().filter(m=>m.role==='assistant'&&String(m.message||'').trim()).slice(-300).reverse();
    for(const row of rows){const option=add('option','第 '+row.message_id+' 楼',select);option.value=String(row.message_id);}
    const summary=add('p'),status=add('p');status.setAttribute('role','status');
    let draft={...reader.config(getContext()).rules};
    const controls=add('div');
    const inputs={};
    for(const [kind,label] of [['narrative','指定为正文的标签'],['reference','仅供参考的标签'],['exclude','忽略的标签']]){
        const box=add('label',label,controls);box.style.cssText='display:block;margin:10px 0';
        const input=add('textarea','',box);input.setAttribute('aria-label',label);input.rows=2;
        input.style.cssText='display:block;width:100%;box-sizing:border-box;padding:8px;font:16px/1.5 system-ui;white-space:pre-wrap;overflow-wrap:anywhere';
        inputs[kind]=input;
    }
    add('p','填写标签名即可，多个用空格、逗号或换行分开。只调整AVS读取副本，不修改聊天原文。');
    const buttons=add('div');buttons.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
    const preview=add('button','刷新读取预览',buttons),save=add('button','保存共用规则',buttons),reset=add('button','恢复内置规则',buttons);
    for(const button of [preview,save,reset]){button.type='button';button.style.cssText='min-height:44px;padding:8px 12px';}
    const containers={};
    for(const [kind,title]of [['narrative','本次正文'],['reference','辅助状态参考'],['exclude','已忽略内容']]){
        const details=add('details');if(kind==='narrative')details.open=true;
        add('summary',title,details);const pre=add('pre','',details);
        pre.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:35dvh;overflow:auto;padding:10px;background:white;border:1px solid #c8dce7;border-radius:8px;font:14px/1.6 system-ui';containers[kind]=pre;
    }
    const modules=add('div');
    function writeInputs(){for(const[kind,input]of Object.entries(inputs))input.value=Object.entries(draft).filter(([,v])=>v===kind).map(([tag])=>tag).join('\n');}
    function readInputs(){
        const next={};
        for(const[kind,input]of Object.entries(inputs))for(const name of input.value.split(/[\s,，;；]+/).filter(Boolean)){
            const normalized=name.toLowerCase().replace(/^<\/?|\/?\s*>$/g,'');
            if(Object.hasOwn(next,normalized))throw Error('同一个标签不能同时设置多种用途：'+normalized);
            next[normalized]=kind;
        }
        draft=reader.normalizeRules(next);
    }
    function paint(){
        readInputs();const row=messages().find(m=>String(m.message_id)===select.value),data=reader.read(row?.message||'',{rules:draft});
        summary.textContent='正文 '+Array.from(data.narrative).length+' 字 · 参考 '+data.references.length+' 块 · 忽略 '+data.excluded.length+' 块'+(data.warnings.length?' · 有未闭合标签，请检查预览':'');
        containers.narrative.textContent=data.narrative||'没有可确认的剧情正文。';
        containers.reference.textContent=data.references.map(x=>'['+x.tag+' · '+x.temporal+' · '+(x.confidence==='unclassified'?'未分类，仅待核对':'参考')+']\n'+x.text).join('\n\n')||'无';
        containers.exclude.textContent=data.excluded.map(x=>'['+x.tag+']\n'+x.text).join('\n\n')||'无';
        modules.replaceChildren();
        const seen=new Set();for(const module of data.modules){
            if(seen.has(module.tag))continue;seen.add(module.tag);
            const label=add('label','<'+module.tag+'> '+(module.title||''),modules);label.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0;overflow-wrap:anywhere';
            const choice=add('select','',label);choice.setAttribute('aria-label',module.tag+'的读取用途');choice.style.cssText='min-height:44px;font-size:16px';
            for(const [value,text] of [['','自动识别'],['narrative','作为正文'],['reference','仅供参考'],['exclude','忽略']]){const option=add('option',text,choice);option.value=value;}
            choice.value=draft[module.tag]||'';
            choice.onchange=()=>{if(choice.value)draft[module.tag]=choice.value;else delete draft[module.tag];writeInputs();guard(paint);};
        }
    }
    const guard=action=>{try{action();status.textContent='';}catch(error){status.textContent=error.message;}};
    preview.onclick=()=>guard(paint);select.onchange=()=>guard(paint);
    save.onclick=()=>guard(()=>{readInputs();reader.saveConfig(getContext(),draft);paint();status.textContent='已保存。视觉工坊与角色视觉档案将使用同一组规则。';
        try{host.dispatchEvent(new host.CustomEvent('avs-reply-reading-changed'));}catch{}});
    reset.onclick=()=>{draft={};writeInputs();guard(paint);status.textContent='已恢复内置规则预览，点击“保存共用规则”后生效。';};
    writeInputs();guard(paint);document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
    return dialog;
}
