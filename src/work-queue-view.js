import {portableWorkSnapshot} from './work-queue.js';

const STATES={held:'待确认',queued:'排队中',running:'绘制中',completed:'已完成',failed:'失败',cancelled:'已取消'};

export function workQueueMarkup() {
    return `<div class="avs-daily-list" data-field="pendingPanels"></div><div class="studio-stack" data-field="pendingImages" aria-live="polite"></div><details class="studio-group studio-stack" data-field="workQueueBox" open>
      <summary>待画清单</summary>
      <p class="studio-note">仅显示本聊天。加入清单保留画风和参数。提交后逐项审阅，刷新不会自动出图。</p>
      <div class="studio-row"><button type="button" data-field="workAdd">将当前画面加入清单</button>
        <button type="button" data-field="workSubmit">提交待画清单</button>
        <button type="button" data-field="workPause">暂停后续任务</button></div>
      <p class="studio-note" role="status" data-field="workStatus"></p>
      <div class="studio-stack" data-field="workRows"></div>
      <details class="studio-card studio-stack"><summary>新回复</summary>
        <label>新回复处理<select data-field="workAutoMode">
<option value="off">关闭 · 手动绘图</option><option value="draft">仅准备草稿</option>
<option value="smart">智能自动出图</option><option value="all">每次自动出图</option></select></label>
<div data-field="liteOptions">
<label>每次最多生成（1–4）<input data-field="liteCount" type="number" min="1" max="4"></label>
<label>最小 AI 回复间隔（1 为连续）<input data-field="liteGap" type="number" min="1" max="50"></label>
<label class="studio-check"><input type="checkbox" data-field="liteSwipe">切换候选并生成时也处理</label>
<label class="studio-check"><input type="checkbox" data-field="liteRegen">重新生成时也处理</label>
<label class="studio-check"><input type="checkbox" data-field="liteInsert">生成后自动插入原楼层末尾（上传至酒馆并保存聊天）</label>
</div><p role="status" class="studio-note" data-field="liteStatus"></p>
        <p class="studio-note">自动模式全局生效，使用当前生图连接和参考图，可能计费。智能模式另调用文本模型判断。草稿模式只写提示词。暂停队列可暂停自动处理。</p>
      </details>
    </details>`;
}

export function createWorkQueueView({host,field,queue,capture,settings,saveSettings=()=>{},onAutomaticChange=()=>{},
    matches=()=>true,onError=()=>{},confirm=async()=>false}={}) {
    const {document}=host;
    let capturing=false,unsubscribed,disposed=false;
    const automatic=()=>settings().automaticDrawing ?? {prepare:false,generate:false};
    const eligible=row=>matches(row.snapshot)&&row.state==='held'&&!row.checkpointData?.receiptId&&!row.comfyTask&&!row.submissionUnknown;
    function render(view=queue.state()) {
        if (disposed) return;
        const rows=view.rows.filter(row=>matches(row.snapshot));
        const count=name=>rows.filter(r=>r.state===name).length;
        view={...view,rows,held:count('held'),queued:count('queued'),running:count('running')};
        field('workStatus').textContent=`绘制中 ${view.running} · 排队 ${view.queued} · 待确认 ${view.held}`+
            (view.paused?' · 后续任务已暂停':'')+(view.persistenceError?' · '+view.persistenceError:'');
        field('workPause').textContent=view.paused?'继续后续任务':'暂停后续任务';
        field('workSubmit').disabled=capturing || !rows.some(eligible);
        field('workAdd').disabled=capturing;
        field('workRows').replaceChildren(...view.rows.slice().reverse().map(row=>{
            const card=document.createElement('div'), title=document.createElement('strong'),description=document.createElement('p'),actions=document.createElement('div');
            card.className='studio-card studio-stack';actions.className='studio-row';
            title.textContent=row.label+' · '+(STATES[row.state] ?? row.state);
            description.className='studio-note';
            description.textContent=(row.checkpointData?.receiptId?'请在上方处理待存图。已存过可核对入库进度，不会重画。':
                row.state==='completed'?'已保存到作品库。':(row.restored?'刷新后保留的任务。请确认连接。 ':'')+
                (row.checkpointData?.completed?'已保存 '+row.checkpointData.completed+' 张。 ':'')+(row.error || ''));
            const button=(label,fn)=>{const node=document.createElement('button');node.type='button';node.textContent=label;
                node.onclick=async()=>{try{await fn();}catch(error){onError(error);}};actions.append(node);};
            if (['held','failed','cancelled'].includes(row.state)) button(row.checkpointData?.receiptId?'核对入库进度':row.comfyTask?'取回原任务':row.state==='held'?'开始':'重试',()=>start(row));
            if (['held','queued','running'].includes(row.state)) button(row.state==='running'?'取消等待':'取消',()=>queue.cancel(row.id));
            else button('移出清单',()=>queue.remove(row.id));
            card.append(title,description,actions);return card;
        }));
    }
    async function start(row) {
        let allowUnknown=false;
        if (row.submissionUnknown) {
            allowUnknown=await confirm('上次提交可能已经受理。请先检查服务端队列和历史；重新提交可能重复生成。仍要提交吗？',
                {title:'确认重新提交',accept:'重新提交'});
            if (!allowUnknown) return;
        }
        if(!disposed&&matches(row.snapshot))queue.start(row.id,{allowUnknown});
    }
    function refreshAutomatic() {
        const value=automatic();
        const mode=value.prepare ? value.mode||'draft':'off';
        field('workAutoMode').value=mode;
        field('liteOptions').hidden=!['smart','all'].includes(mode);
        field('liteCount').value=value.count||1;field('liteGap').value=value.gap||1;
        for(const [name,key] of [['liteSwipe','swipe'],['liteRegen','regen'],['liteInsert','insert']])field(name).checked=value[key]===true;
    }
    async function addCurrent() {
        if (capturing || disposed) return;
        capturing=true;render();
        try {
            const value=await capture();
            if (!value || disposed) return;
            const fingerprint=JSON.stringify(portableWorkSnapshot(value.snapshot));
            const duplicate=queue.list().some(row=>['held','queued','running'].includes(row.state) &&
                JSON.stringify(portableWorkSnapshot(row.snapshot))===fingerprint);
            if (duplicate) throw Error('这个画面已经在待画清单里。');
            queue.enqueue(value.snapshot,{label:value.label,held:true});
            field('workQueueBox').open=true;
        } catch(error) {onError(error);}
        finally {capturing=false;render();}
    }
    function bind() {
        field('workAdd').onclick=addCurrent;
        field('workSubmit').onclick=async()=>{
            try {for (const row of queue.list().filter(eligible)) await start(row);}
            catch(error) {onError(error);}
        };
        field('workPause').onclick=()=>queue.state().paused?queue.resume():queue.pause();
        for(const name of ['workAutoMode','liteCount','liteGap','liteSwipe','liteRegen','liteInsert'])field(name).onchange=async()=>{
            const mode=field('workAutoMode').value;
            const num=(id,max)=>Math.max(1,Math.min(max,Math.floor(Number(field(id).value)||1)));
            const options={mode,prepare:mode!=='off',count:num('liteCount',4),gap:num('liteGap',50),swipe:field('liteSwipe').checked,regen:field('liteRegen').checked,insert:field('liteInsert').checked};
            if(['smart','all'].includes(mode)&&!await confirm('将对所有聊天的新回复自动调用当前文本和绘图接口，发送相关正文及配置的参考图，每次最多 '+options.count+' 张，可能持续计费。'+(options.insert?'将自动上传图片并保存到原聊天。':'仅保存到图库。'),{title:'开启自动绘图',accept:'确认设置'})){refreshAutomatic();return;}
            settings().automaticDrawing=options;
            saveSettings();refreshAutomatic();onAutomaticChange();
            field('liteStatus').textContent=options.prepare?'等待下一条新回复':'自动处理已关闭';
        };
        refreshAutomatic();unsubscribed=queue.subscribe(render);
    }
    return {bind,render,refresh:()=>{refreshAutomatic();render();},addCurrent,
        add(snapshot,label) {const id=queue.enqueue(snapshot,{label,held:true});field('workQueueBox').open=true;return id;},
        dispose(){disposed=true;unsubscribed?.();}};
}
