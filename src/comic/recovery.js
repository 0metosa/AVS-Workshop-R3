import {cleanLayout} from '../illustration/nai-layout-state.js';
import {revisionArchive} from './project.js';
import {editSnapshot} from '../illustration-store.js';
import {comfyConnectionInfo} from '../comfy-connection.js';

// A different IndexedDB key type separates these transient rows from string
// comic-art IDs. Legacy history IDs may contain story text, so never copy them.
const namespace='avs-comic-stage-v1',indexNamespace='avs-comic-index-v1';
function localId(text) {
    let a=0x811c9dc5,b=0x9e3779b9;
    for(let i=0;i<text.length;i++){
        a=Math.imul(a^text.charCodeAt(i),16777619);
        b=Math.imul(b^text.charCodeAt(i),2246822507);
    }
    return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');
}
export const comicHoldKey=id=>[namespace,localId(String(id))];
export const comicReceiptKey=id=>[indexNamespace,localId(String(id))];
const stale=()=>Object.assign(Error('原漫画、回复或画格已变化，未覆盖新内容。请切回原聊天核对。'),{illustrationPaused:true});
const pending=()=>Object.assign(Error('该漫画已有未处理画格，请先回到原分镜核对。未追加生图。'),{illustrationPaused:true});
const limited=()=>Object.assign(Error('无法记录画格进度，本次未提交生图。请检查浏览器本机存储。'),{illustrationPaused:true});
const waiting=()=>Object.assign(Error('画格已回图，请在原分镜补保存。未重复生图。'),{illustrationPaused:true});
export function renderedSnapshot(panel) {
    const {scene,blocking,continuity,beat}=panel;
    return structuredClone({scene,blocking,continuity,beat});
}
export function attachComicResult(previous,rendered,imageId,generation) {
    const old=previous.renderedSnapshot??{...renderedSnapshot(previous),scene:previous.generation?.requestPlan??previous.scene};
    if(previous.imageId&&generation)generation={...generation,comicParentImageId:previous.imageId};
    return {...previous,...renderedSnapshot(rendered),imageId,artNeedsUpdate:false,previousImageId:previous.imageId,
        priorVersions:revisionArchive(previous),
        previousScene:old.scene,renderedSnapshot:renderedSnapshot(rendered),previousRenderedSnapshot:previous.imageId?old:undefined,
        previousLetterAreas:previous.letterAreas,letterAreas:undefined,generation,previousGeneration:previous.generation};
}
async function digest(host,data,secret=false) {
    const s=JSON.stringify(data);
    if(!host.crypto?.subtle){
        if(secret)throw Error('请通过本机回环或安全连接打开酒馆，再启用 ComfyUI 编号恢复。');
        return localId(s);
    }
    const hash=await host.crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
    return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
}
const tag=(host,connection,id)=>digest(host,[id,connection.imageProtocol,
    comfyConnectionInfo(connection.imageBase).base.replace(/\/+$/,''),connection.imageKey||''],true);
const owner=(host,args)=>digest(host,[args.key,args.record.historyId,args.cardKey,args.reply]);
const validId=v=>typeof v==='string'&&/^[\w-]{1,120}$/.test(v);
function minimal(prepared,oldPanel,actual) {
    const {connection:c,request,style,draw}=prepared;
    const edit=editSnapshot({...request,illustration:{plan:actual.scene,style}},c);
    const ok=x=>typeof x==='string'&&!/(?:https?|blob|file|data):|Bearer\s|sk-[a-z\d_-]{8,}/i.test(x)
        && ![c.imageKey,c.visionKey,c.apiKey,oldPanel.scene?.sourceQuote].filter(Boolean).some(v=>x.includes(v));
    const filtered=object=>Object.fromEntries(Object.entries(object??{}).filter(([,v])=>ok(v)||Number.isFinite(v)||typeof v==='boolean'));
    const clean=JSON.parse(JSON.stringify(edit,(key,value)=>typeof value==='string'&&!ok(value)?undefined:value));
    return {...clean,...filtered({model:request.model,imageProtocol:c.imageProtocol,imageProvider:c.imageProvider}),
        draw:filtered(Object.fromEntries(['width','height','seed','count','steps','sampler','scale','rescale','quality'].map(k=>[k,draw?.[k]]))),
        promptReview:{version:1,fields:filtered(request.promptReview?.fields),...cleanLayout(request.promptReview?.layout)},recoveredPanel:true};
}
export function createPanelRecovery(host,openDatabase,commit) {
    // In-memory fallback keeps the exact Blob and full generation metadata
    // until a successful transaction. A persisted unknown ticket prevents a
    // refresh from silently spending another request when storage is full.
    const local=new Map(),slot=id=>comicHoldKey(id)[1];
    async function update(historyId,transform,anchor) {
        const db=await openDatabase();
        return new Promise((resolve,reject)=>{
            const tx=db.transaction(anchor?['comicArt','comics']:['comicArt'],transform?'readwrite':'readonly');
            const store=tx.objectStore('comicArt'),key=comicHoldKey(historyId);
            let answer,reason;
            tx.oncomplete=()=>resolve(answer);
            tx.onabort=()=>reject(reason??tx.error??limited());
            const fail=error=>{reason=error;tx.abort();};
            if(anchor){
                const source=tx.objectStore('comics').get(anchor.key);
                source.onsuccess=()=>{
                    const v=source.result;
                    if(v?.historyId!==historyId||v.revision!==anchor.record.revision)fail(stale());
                };
            }
            const read=store.get(key);
            read.onsuccess=()=>{
                try{
                    const old=read.result;
                    if(!transform){answer=old;return;}
                    answer=transform(old);
                    if(answer)store.put(answer,key);
                    else store.delete(key);
                    // A projection in the same transaction keeps the task list off
                    // comic Blobs. Never index legacy: IDs that contain source text.
                    if(validId(historyId)){
                        const ref=comicReceiptKey(historyId);
                        if(!answer)store.delete(ref);
                        else if(validId(answer.panelId))store.put({historyId,claim:answer.id,
                            phase:answer.state,panelId:answer.panelId,index:answer.index},ref);
                    }
                }catch(e){fail(e);}
            };
        });
    }
    async function list(){
        if(!host.IDBKeyRange)return [];
        const db=await openDatabase();
        return new Promise((resolve,reject)=>{
            const tx=db.transaction('comicArt','readonly'),store=tx.objectStore('comicArt');
            const keys=host.IDBKeyRange.bound([indexNamespace],[indexNamespace,[]],false,true);
            const rows=[],scan=store.openCursor(keys);
            scan.onsuccess=()=>{
                const cursor=scan.result;
                if(!cursor)return;
                const {historyId,panelId,claim,index,phase}=cursor.value;
                if(validId(historyId)&&validId(panelId)&&validId(claim)&&Number.isInteger(index)&&index>=0&&index<12&&
                   ['ready','accepted','unknown'].includes(phase)&&cursor.primaryKey[1]===slot(historyId)){
                    const memory=local.get(slot(historyId))?.ticket;
                    const ticket=memory?.id===claim?memory:null;
                    rows.push({historyId,index,panelId,state:ticket?.state??phase,...(ticket?.volatile?{volatile:true}:{})});
                }
                cursor.continue();
            };
            tx.oncomplete=()=>resolve(rows);
            tx.onabort=()=>reject(tx.error??limited());
        });
    }
    const has=async id=>!!(id&&await update(id));
    async function view(args) {
        const id=args.record.historyId;
        if(!id)return null;
        const ticket=await update(id);
        if(!ticket){local.delete(slot(id));return null;}
        if(await owner(host,args)!==ticket.owner)throw stale();
        const entry=local.get(slot(id));
        return entry?.ticket?.id===ticket.id?entry.ticket:ticket;
    }
    async function begin(args,prepared,rendered,id) {
        const {record,index,cardKey}=args,history=record.historyId;
        const panel=record.panels[index];
        if(!history||!panel||panel.id!==rendered.id||record.cardKey&&cardKey!==record.cardKey)throw stale();
        const {connection,request}=prepared;
        const row={v:1,id,owner:await owner(host,args),index,panelId:panel.id,revision:record.revision,
            state:'unknown',generation:minimal(prepared,panel,rendered),changed:JSON.stringify(panel.scene)!==JSON.stringify(rendered.scene)};
        if(connection.imageProtocol==='comfy'){
            row.tag=await tag(host,connection,id);
            row.output=request.comfy?.workflow?.output;
            if(connection.comfyWorkflow){
                row.workflowStamp=await digest(host,connection.comfyWorkflow,true);
                row.generation.comfyPromptMode=request.comfy?.mode??connection.comfyPromptMode??'tags';
            }
        }
        try{await update(history,old=>{if(old)throw pending();return row;},args);}
        catch(e){throw e.illustrationPaused?e:limited();}
        const entry={ticket:row,rendered};
        local.set(slot(history),entry);
        const accepted=async remote=>{
            if(!validId(remote)||!row.tag)throw stale();
            row.state='accepted';row.remote=remote;
            await replace(history,row);
        };
        if(row.tag)request.onComfyAccepted=accepted;
        return {history,row,accepted};
    }
    async function replace(history,ticket) {
        return update(history,old=>{
            if(!old||ticket.id!==old.id||ticket.owner!==old.owner)throw stale();
            if(old.state==='ready')return old;
            return ticket;
        });
    }
    async function stage(history,ticket,blob) {
        if(!blob?.size||typeof blob.arrayBuffer!=='function')throw Error('未收到有效画格。');
        const entry=local.get(slot(history))??{};
        const ready={...ticket,state:'ready',blob};
        local.set(slot(history),{...entry,ticket:ready});
        try{await replace(history,ready);}
        catch{ready.volatile=true;}
        return ready;
    }
    async function release(history,ticket) {
        await update(history,old=>{
            if(!old||ticket.id!==old.id||old.owner!==ticket.owner||old.state!==ticket.state||old.blob)throw stale();
            return null;
        });
        local.delete(slot(history));
    }
    async function wrap(args,prepared,rendered,id,signal,produce) {
        const claim=await begin(args,prepared,rendered,id);
        const {history,row}=claim;
        let started=false,gotImage=false;
        try{
            if(args.task)await claim.accepted(args.task);
            signal?.throwIfAborted();
            if(!args.valid())throw stale();
            started=true;
            const result=await produce(async blob=>{gotImage=true;await stage(history,row,blob);});
            if(!gotImage)await stage(history,row,result.blob);
            const entry=local.get(slot(history));
            if(entry)entry.generation=result.generation;
            result.ticket=entry?.ticket;
            return result;
        }catch(error){
            if(gotImage)throw waiting();
            if(((!started||error.notSent===true)&&!args.task&&!row.remote)||(!row.remote&&[400,401,402,403,404,405,413,415,422,429].includes(error.status))){
                await release(history,row);throw error;
            }
            const suffix=row.remote?'已记录原任务编号，请回到分镜按原编号取回。':'服务端是否受理尚未核实，请检查后再操作。';
            throw Object.assign(Error(error.message+' '+suffix),{illustrationPaused:true});
        }
    }
    async function finish(args,ticket,rendered,generation,current) {
        const {key,record}=args,history=record.historyId;
        const index=ticket.index,previous=record.panels[index];
        if(await owner(host,args)!==ticket.owner||!previous||previous.id!==ticket.panelId||!args.valid())throw stale();
        if(previous.imageId===ticket.id)return record;
        if(ticket.state!=='ready'||!ticket.blob?.size||record.revision!==ticket.revision)throw stale();
        const entry=local.get(slot(history));
        const data=generation??entry?.generation??{...ticket.generation,cardKey:args.cardKey,scope:record.scope,date:Date.now()};
        if(data.recoveredPanel&&ticket.workflowStamp&&current?.imageProtocol==='comfy'&&current.comfyWorkflow&&
                await tag(host,current,ticket.id)===ticket.tag&&
                await digest(host,current.comfyWorkflow,true)===ticket.workflowStamp){
            data.comfyWorkflow=structuredClone(current.comfyWorkflow);
        }
        const after=rendered??entry?.rendered??(ticket.changed&&data.requestPlan?
            args.reconcile(previous,{...previous.scene,...data.requestPlan}):previous);
        const next={...record,cardKey:record.cardKey||args.cardKey,scope:record.scope||data.scope,retentionManaged:true,
            generationBaseline:record.generationBaseline??args.baseline?.(data)??data,
            panels:record.panels.map((p,i)=>i===index?attachComicResult(previous,after,ticket.id,data):p)};
        if(!args.valid())throw stale();
        const saved=await commit(key,next,record.revision,[[ticket.id,ticket.blob]],ticket);
        local.delete(slot(history));
        return saved;
    }
    async function recover(args,expected,signal,connection,fetchOriginal) {
        const ticket=await view(args);
        if(!ticket||ticket.id!==expected.id||ticket.owner!==expected.owner||!args.valid())throw stale();
        if(ticket.state==='unknown')throw pending();
        if(ticket.state==='ready')return finish(args,ticket,undefined,undefined,connection);
        if(!validId(ticket.remote)||!ticket.tag||connection?.imageProtocol!=='comfy'||
            await tag(host,connection,ticket.id)!==ticket.tag)throw Error('请切回原 ComfyUI 连接。未发出请求。');
        signal.throwIfAborted();
        if(!args.valid())throw stale();
        const blob=await fetchOriginal(connection,ticket.remote,ticket.output,signal);
        const ready=await stage(args.record.historyId,ticket,blob);
        return finish(args,ready,undefined,undefined,connection);
    }
    return {has,list,view,wrap,finish,recover,release};
}

// Keep panel selection separate from the receipt destination. A previous page
// or a different selected panel must never redirect a recovery.
export function comicRecoveryControls({field,document,library,session,ownerCard,matches,download,confirm,run,status,
    connection,fetchOriginal,render,specOf,reconcile,baseline,busy}) {
    const store=library.comicRecovery;
    function args(target,index=0) {
        const record=target.record,cardKey=ownerCard();
        return {key:target.key,record,cardKey,reply:target.source.replyRevision,index,reconcile,baseline,
            valid:()=>session()===target&&target.record===record&&matches(target)&&ownerCard()===cardKey};
    }
    async function inspect(target) {
        if(!store||!target.record)return;
        const request=args(target);
        const row=await store.view(request);
        if(request.valid())target.rescue=row;
        return row;
    }
    function paint(target) {
        const box=field('comicRescue'),row=target.rescue;
        if(!box)return;
        box.hidden=!row;
        if(!row){box.replaceChildren();return;}
        const ready=row.state==='ready',accepted=row.state==='accepted';
        const columns=specOf(target.record).cells.length;
        const location='第 '+(1+Math.floor(row.index/columns))+' 页第 '+(row.index%columns+1)+' 格';
        const label=ready?'只补保存':accepted?'按原编号取回':'核对提交状态';
        const note=document.createElement('p');
        note.textContent=location+(ready?row.volatile?'原图仅当前页可取，请先下载再补存。':'已回图，待保存。不再生图。':
            accepted?'已受理。仅从原连接取回 '+row.remote+'。':'尚未确认服务端是否受理。请先核对原服务和其它窗口。');
        const actions=document.createElement('div');actions.className='studio-row';
        function button(label,action){
            const b=document.createElement('button');b.type='button';b.textContent=label;
            b.onclick=()=>{if(!busy()&&session()===target&&target.rescue===row)action();};
            actions.append(b);
        }
        if(ready)button('下载原图',()=>download(row.blob,'comic-panel-'+(row.index+1)+'.'+(row.blob.type?.split('/')[1]||'png')));
        button(label,()=>run(signal=>resume(target,signal)));
        if(accepted)button('核实后移除编号',()=>run(()=>forget(target,row)));
        box.replaceChildren(note,actions);
        field('comicGenerate').hidden=false;
        field('comicGenerate').textContent=label+' · '+location;
    }
    async function forget(target,row){
        const request=args(target);
        if(!request.valid()||row.blob||!await confirm('先检查服务端任务与其它窗口。移除本地记录不会取消远端任务，再次生成可能重复计费。确定已核实且无需取回？',
            {title:'核对提交状态',accept:'只移除记录'}))return;
        if(!request.valid())throw stale();
        await store.release(target.record.historyId,row);
        target.rescue=null;render(target);
        status('已移除本地记录。没有发起生成。');
    }
    async function resume(target,signal) {
        const row=target.rescue;
        if(!row||!store)throw stale();
        if(row.state==='unknown')return forget(target,row);
        const request=args(target,row.index);
        if(!request.valid())throw stale();
        try{
            const updated=await store.recover(request,row,signal,row.tag?connection():null,fetchOriginal);
            if(!request.valid())return;
            accept(target,updated);target.panel=row.panelId;
            target.page=Math.floor(row.index/specOf(updated).cells.length);
            render(target);
            const current=updated.panels[row.index]?.generation;
            if(current?.imageProtocol==='comfy'&&!current.comfyWorkflow)status('已保存原图。未核对到原工作流，暂不能按原参数续画。','warning');
            else status('已保存这一格。没有发起新生成。','success');
        }catch(error){
            if(request.valid()){
                const current=await inspect(target);
                if(!current){
                    const latest=await library.getComic(target.key);
                    if(latest?.historyId===target.record.historyId&&latest.panels[row.index]?.imageId===row.id&&request.valid()){
                        accept(target,latest);render(target);
                        status('这一格已入库，没有重复保存。','success');return;
                    }
                }
                if(request.valid())render(target);
            }
            throw error;
        }
    }
    function accept(target,record){
        target.record=record;target.revision=record.revision;target.rescue=null;target.unsaved=false;
    }
    return {args,inspect,paint,resume,accept};
}
