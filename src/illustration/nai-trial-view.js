import {trialCases} from './nai-trial-cases.js';
import {trialMethods,trialLabels,trialStatus,trialSelection,makeTrial,sendTrial} from './nai-trial.js';
import {trialStore,trialZip,trialIndex} from './nai-trial-save.js';

export function trialMarkup(){
    return `<details class="studio-card avs-trial" data-field="trialBox">
        <summary>NAI 出图实测 · 同种子对照</summary>
        <div class="studio-stack">
            <p class="studio-note">沿用当前画师串和采样设置。用内置样例，逐张提交，可能计费。</p>
            <label>场景<select data-field="trialScene" data-lock>
                <option value="rain">双人递伞 · 推荐首测</option><option value="face">单人半身</option>
                <option value="hall">全身与环境</option><option value="all">全部三个场景</option>
            </select></label>
            <label>方式<select data-field="trialMethod" data-lock>
                <option value="pair">固定对照 A / B</option><option value="single">只测新版 B</option>
                <option value="live">实时编写 · 调用提示词 API</option>
            </select></label>
            <div class="avs-trial-info">
                <strong data-field="trialCost"></strong>
                <p class="studio-note" data-field="trialHint"></p>
            </div>
            <button type="button" class="studio-primary" data-lock data-field="trialStart">审阅实测</button>
            <details class="studio-card"><summary>样例正文、画面重点与复查种子</summary>
                <div data-field="trialSource"></div>
            <label class="studio-check"><input type="checkbox" data-field="trialRepeat" data-lock>换第二组种子复查</label>
            </details>
            <p role="status" class="studio-note" data-field="trialStatus"></p>
            <label data-field="trialPast" hidden>本机实测记录<select data-field="trialHistory" data-lock></select></label>
            <section data-field="trialReport" class="studio-stack" hidden>
                <p class="studio-note">包含原图及其元数据、样例、画师模板、提示词、参数和评价。仅下载到本机，分享前请核对。</p>
                <button type="button" class="studio-primary" data-field="trialDownload" data-lock>下载实测 ZIP</button>
                <div data-field="trialResults" class="studio-stack"></div>
                <label>补充感受（可留空）<textarea data-field="trialNote" data-lock rows="2" maxlength="1200" placeholder="例如 B 的发型准确，但左手碰到了伞柄"></textarea></label>
                <div class="studio-row studio-actions">
                    <button type="button" data-field="trialSave" data-lock>保存评价</button>
                    <button type="button" data-field="trialDelete" data-lock>删除本组</button>
                </div>
            </section>
        </div>
    </details>`;
}
export function trialView({host,version,field,read,stage,run,review,generate,valid,scope,cancel,confirm,download,store=trialStore(host)}){
    const {document}=host;
    let current,history=[],running=false,disposed=false,revision=0;
    const memory=new Map(),urls=[];
    const el=(tag,value)=>{
        const target=document.createElement(tag);
        if(value!==undefined)target.textContent=value;
        return target;
    };
    function release(){for(const url of urls)host.URL.revokeObjectURL(url);urls.length=0;}
    function status(message){if(!disposed)field('trialStatus').textContent=message;}
    const select=()=>trialSelection(field('trialScene').value,field('trialMethod').value,field('trialRepeat').checked);
    function describe(){
        const {scenes,method,texts,images,tasks}=select();
        field('trialCost').textContent='提示词 '+texts+' 次  ·  出图 '+images+' 张';
        const desc=method==='pair'?'A 用 NG.17 词序，B 用 NG.18 去重和排序。':
            method==='single'?'使用与对照 B 相同的固定方案。适合先试一张或补测。':
            '点击后会调用提示词模型，使用样例档案和当前提示词设置。出图另行确认。';
        field('trialHint').textContent=desc+' 本次种子 '+[...new Set(tasks.map(t=>t.seed))].join('、')+'。';
        field('trialStart').textContent=texts?'先编写 '+texts+' 次，再审阅':'审阅 '+images+' 张 · 暂不出图';
        const box=field('trialSource');box.replaceChildren();
        for(const id of scenes){
            const scene=trialCases[id],list=el('ul');
            for(const check of scene.checks)list.append(el('li',check));
            box.append(el('strong',scene.label),el('p',scene.story),el('p',scene.focus),list);
        }
    }
    function options(){
        if(disposed)return;
        const list=field('trialHistory');list.replaceChildren();
        for(const r of history){
            const item=el('option',new Date(r.date).toLocaleString()+' · '+r.label+' · '+trialMethods[r.method]+' '+r.count+'/'+r.total);
            item.value=r.id;list.append(item);
        }
        if(current)list.value=current.id;
        field('trialPast').hidden=!history.length;
    }
    function remember(report){
        history=[trialIndex(report),...history.filter(x=>x.id!==report.id)].sort((a,b)=>b.date-a.date);
        options();
    }
    async function save(report){
        let success=true;
        try{await store.put(report);memory.delete(report.id);}
        catch{memory.set(report.id,report);success=false;}
        if(!disposed)remember(report);
        return success;
    }
    function show(report){
        if(disposed)return;
        current=report;release();
        const box=field('trialResults');box.replaceChildren();
        field('trialReport').hidden=!report;
        if(!report)return;
        const index=trialIndex(report);
        box.append(el('strong',report.model+' · '+trialMethods[report.method]+' · '+index.count+'/'+index.total+' 张尺寸符合'));
        if(memory.has(report.id))box.append(el('strong','仅本页保留，离开前请下载实测 ZIP。'));
        for(const source of report.sources){
            const rows=report.rows.filter(r=>r.id===source.id),group=el('section');
            group.className='avs-trial-group';
            group.append(el('h4',source.label+' · 种子 '+source.seed));
            const frame=el('div');frame.className='avs-trial-grid';
            for(const row of rows){
                const item=el('figure');frame.append(item);
                item.append(el('figcaption',trialLabels[row.side]));
                if(row.blob){
                    const link=el('a'),image=el('img'),url=host.URL.createObjectURL(row.blob);
                    urls.push(url);image.src=url;image.loading='lazy';image.alt=source.label+' '+row.side;
                    link.href=url;link.target='_blank';link.rel='noopener';link.append(image,el('span','打开原图'));
                    item.append(link);
                }
                item.append(el('p',trialStatus[row.status]+(row.http?' · HTTP '+row.http:'')));
                if(row.actual)item.append(el('small',row.actual.width+' × '+row.actual.height));
            }
            group.append(frame);
            if(rows.some(r=>r.identical))group.append(el('strong','两份返回文件完全相同。请核对中转缓存和提示词是否生效。'));
            const checks=el('details');checks.append(el('summary','看图检查与提交内容'),el('p',source.story));
            const list=el('ul');for(const text of source.checks)list.append(el('li',text));checks.append(list);
            for(const row of rows){
                const s=row.submitted??row.proposal,p=s.parameters;
                checks.append(el('strong',row.side+' · '+(row.submitted?'客户端提交':'仅预备')+' · '+p.width+'×'+p.height+' · '+p.steps+' 步 · '+p.sampler+' · CFG '+p.scale),
                    el('p',s.positive),el('p','负向　'+s.negative));
                s.people.forEach((person,i)=>checks.append(el('p',(row.names[i]||'人物 '+(i+1))+'　'+person.positive),el('p','负向　'+person.negative)));
            }
            group.append(checks);
            if(rows.every(r=>r.status==='received')){
                const label=el('label','你的判断（可选）'),pick=el('select');
                pick.setAttribute('data-lock','');
                const verdicts=rows.length===2?['A 更好','B 更好','接近','两张都有问题']:['符合预期','部分符合','不符合'];
                for(const v of ['',...verdicts]){const o=el('option',v||'暂不评价');o.value=v;pick.append(o);}
                pick.value=report.review[source.id]||'';
                pick.onchange=()=>{report.review[source.id]=pick.value;};
                label.append(pick);group.append(label);
            }
            box.append(group);
        }
        field('trialNote').value=report.opinion;
        remember(report);
    }
    async function load(id){
        const token=++revision;
        if(current&&current.id!==id){
            takeNote();await save(current);
            if(disposed||token!==revision||running)return;
        }
        const record=memory.get(id)??await store.read(id);
        if(disposed||token!==revision||running)return;
        show(record);
        status(record?'已取回本机结果。点击图片可打开原图。':'没有找到这组记录。');
    }
    let opened=false;
    field('trialBox').ontoggle=async()=>{
        if(!field('trialBox').open)return;
        field('trialBox').scrollIntoView({block:'start'});
        if(opened)return;
        opened=true;
        const token=revision;
        try{
            const records=await store.list();
            if(disposed||running||token!==revision)return;
            history=records;options();
            if(records.length)await load(records[0].id);
        }catch{status('无法读取本机记录。实测结束后请立即下载 ZIP。');}
    };
    field('trialHistory').onchange=()=>void load(field('trialHistory').value).catch(()=>status('未能打开这组记录。'));
    for(const key of ['trialScene','trialMethod','trialRepeat'])field(key).onchange=describe;
    describe();
    async function inspect(blob){
        if(host.createImageBitmap){
            const bmp=await host.createImageBitmap(blob);
            try{return {width:bmp.width,height:bmp.height};}finally{bmp.close();}
        }
        const img=el('img'),url=host.URL.createObjectURL(blob);
        try{img.src=url;await img.decode();return {width:img.naturalWidth,height:img.naturalHeight};}
        finally{host.URL.revokeObjectURL(url);}
    }
    function takeNote(){
        if(!current)return;
        current.opinion=field('trialNote').value.trim().slice(0,1200);
    }
    field('trialStart').onclick=()=>run(async signal=>{
        if(running||disposed)return;
        running=true;++revision;
        const origin=scope(),same=()=>!disposed&&valid()&&origin===scope();
        let latest;
        try{
            if(current){takeNote();await save(current);}
            signal.throwIfAborted();
            if(!same())return;
            const selection=select();
            stage('准备 NovelAI 实测');
            const {connection,draw}=read(selection.method==='live');
            if(host.navigator?.onLine===false)throw Error('浏览器已离线，请联网后再实测。');
            const batch=await makeTrial({connection,draw,selection,signal,valid:same,stage});
            stage('等待你核对 '+selection.images+' 张实测图');
            await review(batch.entries,signal,'核对实测 · '+selection.images+' 张',same);
            signal.throwIfAborted();
            const date=Date.now(),id=date+'-'+host.crypto.getRandomValues(new Uint32Array(2)).join('-');
            latest=Object.assign(batch.report,{date,id,version});
            await sendTrial({batch,signal,valid:same,generate,stage,inspect,save:async report=>{
                const ok=await save(report);
                if(!ok&&report.rows.some(r=>r.blob))throw Error('本机空间不足，已停止后续请求。请立即下载已返回的图片。');
            }});
            status('本组已返回。可直接下载 ZIP，画面效果待核对。');
        }catch(error){
            status(signal.aborted?'已停止等待，请先核对已提交的请求。':error.message||'本组已停止。');
            throw error;
        }finally{
            running=false;
            if(latest&&!disposed){
                show(latest);
                if(valid())field('trialStatus').scrollIntoView({block:'start'});
            }
        }
    });
    field('trialSave').onclick=()=>run(async()=>{
        if(current){takeNote();status(await save(current)?'本组评价已保存。':'未能保存，请立即下载本组 ZIP。');}
    });
    field('trialDownload').onclick=()=>run(async()=>{
        if(!current)return;
        takeNote();const record=current;
        stage('整理原图与实测报告');
        await save(record);
        const blob=await trialZip(record);
        if(!disposed){download(blob,'AVS_NAI_'+record.date+'.zip');status('已发起 ZIP 下载。请检查下载目录，文件不会自动上传。');}
    });
    field('trialDelete').onclick=async()=>{
        const report=current;
        if(!report||running||!await confirm('删除本组实测原图、参数和评价？已下载的 ZIP 和图库不受影响。'))return;
        if(disposed||running||report!==current)return;
        try{
            await store.remove(report.id);
            memory.delete(report.id);history=history.filter(r=>r.id!==report.id);
            show();options();if(history.length)await load(history[0].id);
            status('本机已删除这组实测记录。');
        }catch{status('删除未完成，请重试。');}
    };
    return {close(){if(running)cancel();},dispose(){disposed=true;++revision;if(running)cancel();release();store.close();memory.clear();}};
}
