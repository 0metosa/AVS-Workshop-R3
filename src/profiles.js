import {archiveScope} from './identity.js';
import {roster,scan,evidence} from './archive-scan.js';

const legacy=ctx=>ctx.chatMetadata?.variables?.acgn_visual_v4;
const isolated=root=>!!(root?.runtime?.history_quarantined||root?.runtime?.rebuild_required||
    root?.runtime?.history_reconcile_pending||root?.runtime?.requires_sync);
const scopeOf=ctx=>JSON.stringify([archiveScope(ctx),ctx.characters?.[ctx.characterId]?.avatar,ctx.chatMetadata?.integrity]);
const writableId=id=>typeof id==='string'&&id.length>0&&id.length<200&&!Object.hasOwn(Object.prototype,id);
function store(host){
    let db;
    return async function access(key,value){
        db??=new Promise((resolve,reject)=>{
            const r=host.indexedDB.open('avs-android-local-profiles-v1',1);
            r.onupgradeneeded=()=>r.result.createObjectStore('profiles');
            r.onsuccess=()=>resolve(r.result);
            r.onerror=()=>reject(r.error);
        });
        const database=await db;
        return new Promise((resolve,reject)=>{
            const tx=database.transaction('profiles',value===undefined?'readonly':'readwrite');
            const s=tx.objectStore('profiles');
            const req=value===undefined?s.get(key):s.put(value,key);
            tx.oncomplete=()=>resolve(req.result);
            tx.onabort=()=>reject(tx.error);
        });
    };
}
function record(c,p,s,note){
    const result={character_id:p.id,id:p.id,name:p.name,aliases:p.aliases,identity:c?.identity??{name:p.name},
        status:c?.status,snapshotId:s?.meta?.snapshot_id,v59:s?.v59??s?.v58};
    if(note?.use&&note.text){
        const groups=result.v59?.groups??{};
        result.v59={groups:{...groups,appearance:{...groups.appearance,profile_note:{fact:note.text}}}};
    }
    return result;
}
export function indexNodes(root,chat){
    if(isolated(root))return [];
    const list=[],nodes=root?.timeline?.nodes??{},seen=new Set();
    let id=root?.timeline?.active_head;
    while(id&&Object.hasOwn(nodes,id)&&!seen.has(id)){
        seen.add(id);
        const n=nodes[id],msg=chat[n.message_id];
        if(!msg||Number(n.reply_variant??0)!==Number(msg.swipe_id??0))return [];
        list.push({node_key:id,message_id:n.message_id});
        id=n.parent_node_id;
    }
    return list;
}
export function profileBridge(ctx,notes={}){
    const root=legacy(ctx),people=roster(root);
    for(const [id,note] of Object.entries(notes)){
        if(note.custom&&note.name&&!people.some(p=>p.id===id))people.push({id,name:note.name,aliases:note.aliases||[],count:0});
    }
    const nodes=indexNodes(root,ctx.chat);
    const locked=isolated(root)||!!root?.timeline?.active_head&&!nodes.length;
    const enabled=p=>!p.blocked&&notes[p.id]?.use&&notes[p.id]?.text;
    const available=locked?people.filter(enabled):people;
    const current=id=>root?.characters?.[id];
    const view=(p,s)=>record(current(p.id),p,s,notes[p.id]);
    return {
        people,
        fullInspector(id){
            const p=available.find(v=>v.id===id&&!v.blocked),c=current(id);
            return {characters:available.map(v=>({...v,character_id:v.id,sex:current(v.id)?.identity?.sex})),
                runtime:locked?{last_processed_message_id:-1}:{...root?.runtime,revision:root?.runtime?.last_successful_revision,active_head:root?.timeline?.active_head,
                    last_processed_message_id:root?.runtime?.last_processed_message_id??-1},
                selected:p?view(p,locked?undefined:c?.snapshots?.[c.current_snapshot_id]):null};
        },
        historyIndex:()=>[...nodes,{message_id:-1,node_key:null}],
        historyDetail(key){
            const node=!locked&&key!=null?root?.timeline?.nodes?.[key]:null;
            return {characters:people.filter(p=>!p.blocked).flatMap(p=>{
                const sid=node?.character_states?.[p.id]?.snapshot_id;
                const s=sid?current(p.id)?.snapshots?.[sid]:null;
                return s||enabled(p)?[view(p,s)]:[];
            })};
        }
    };
}
function describe(s){
    const lines=[];
    for(const group of Object.values(s?.v59?.groups??s?.v58?.groups??{})){
        for(const f of Object.values(group||{}))if(f?.fact||f?.prose)lines.push(f.fact||f.prose);
    }
    return lines.join(' · ')||'这条快照没有可显示的描述。';
}
export function createProfiles({host,field,context,downloadBlob}){
    const access=store(host),doc=host.document;
    let panel,controller,session,watch;
    const $=name=>panel.querySelector('[data-p="'+name+'"]');
    async function read(ctx){
        if(!archiveScope(ctx)||!host.indexedDB)return profileBridge(ctx);
        const key=scopeOf(ctx);
        const notes=await access('notes:'+key);
        if(key!==scopeOf(context()))throw Error('聊天已切换。');
        return profileBridge(ctx,notes);
    }
    async function open(){
        const ctx=context(),key=scopeOf(ctx),root=legacy(ctx);
        const token=session={};
        const valid=()=>session===token&&scopeOf(context())===key&&legacy(context())===root;
        panel.showModal();
        watch=host.setInterval(()=>{if(!valid())panel.close();},400);
        $('warning').textContent=isolated(root)?'历史待核对（已处理到第 '+(root.runtime.last_processed_message_id??'未知')+' 楼）。旧快照仅供查阅，生图只使用已勾选的补充。':'';
        const status=$('status'),person=$('person'),snap=$('snap'),note=$('note'),use=$('use'),hits=$('hits');
        const info=text=>{if(session===token)status.textContent=text;};
        const guard=fn=>async()=>{
            try{if(!valid())throw Error('聊天已切换，请重开档案。');await fn();}
            catch(e){info(e.name==='AbortError'?'已暂停，重新扫楼会复用保存的进度。':e.message);}
        };
        $('body').hidden=true;
        info('正在读取本聊天的档案…');
        if(!archiveScope(ctx)){info('请先打开角色聊天。');return;}
        let notes,cache;
        try{[notes={},cache={}]=await Promise.all([access('notes:'+key),access('scan:'+key)]);}
        catch{info('无法打开本机档案库，未改动旧档案。');return;}
        if(!valid())return;
        $('body').hidden=false;
        let people,active,rows=[],start=0;
        const show=()=>{
            const id=person.value,c=root?.characters?.[id];
            const blocked=people.find(p=>p.id===id)?.blocked;
            for(const key of ['save','use','note'])$(key).disabled=!!blocked;
            const snapshots=Object.entries(c?.snapshots||{}).sort((a,b)=>b[1].meta?.message_id-a[1].meta?.message_id);
            snap.replaceChildren(...snapshots.map(([k,s])=>new host.Option('第 '+s.meta?.message_id+' 楼',k)));
            snap.hidden=!snapshots.length;
            $('copy').hidden=!!blocked||!snapshots.length;
            $('copy').onclick=guard(()=>{note.value=(note.value+'\n'+describe(c.snapshots[snap.value])).trim().slice(0,1200);});
            snap.onchange=guard(()=>{$('facts').textContent=describe(c.snapshots[snap.value]);});
            $('facts').textContent=snapshots.length?describe(snapshots[0][1]):'暂无历史快照';
            note.value=notes[id]?.text||'';use.checked=!!notes[id]?.use;
            hits.replaceChildren();
            for(const hit of blocked?[]:evidence(rows,id,start)){
                const b=doc.createElement('button');b.type='button';b.textContent='#'+hit.floor+' · '+hit.text;
                b.onclick=guard(()=>{note.value=(note.value+'\n'+hit.text).trim().slice(0,1200);});
                hits.append(b);
            }
        };
        const render=id=>{
            people=profileBridge(ctx,notes).people.filter(p=>writableId(p.id));
            active=people.filter(p=>!p.blocked);
            person.replaceChildren(...people.map(p=>new host.Option((p.blocked?'[仅查阅] ':'')+p.name+' · '+p.count+' 条快照',p.id)));
            if(people.some(p=>p.id===id))person.value=id;
            $('details').hidden=!people.length;
            show();
            info(people.length+' 位角色 · '+people.reduce((n,p)=>n+p.count,0)+' 条历史快照');
        };
        render();
        person.onchange=guard(show);
        const save=async(id,value)=>{
            const next={...notes,[id]:value};
            await access('notes:'+key,next);
            if(!valid())return;
            if(!notes[id]&&value.custom)rows=[];notes=next;render(id);info('已保存至本机，原档案未修改。');
        };
        $('save').onclick=guard(()=>save(person.value,{...notes[person.value],text:note.value.trim().slice(0,1200),use:use.checked}));
        $('add').onclick=guard(()=>{
            const name=$('name').value.trim();
            if(!name||people.some(p=>p.name===name))throw Error('请输入未重复的角色名。');
            $('name').value='';
            return save('local-'+host.crypto.randomUUID(),{name,custom:true});
        });
        $('backup').hidden=!root;
        $('backup').onclick=guard(()=>downloadBlob(new Blob([JSON.stringify({acgn_visual_v4:root})],{type:'application/json'}),'AVS-original.json'));
        $('export').onclick=guard(()=>downloadBlob(new Blob([JSON.stringify({format:'avs-notes-1',key,notes})],{type:'application/json'}),'AVS-notes.json'));
        $('import').onchange=guard(async()=>{
            const file=$('import').files[0];$('import').value='';
            if(!file||file.size>2000000)throw Error('请选择小于 2 MB 的档案补充文件。');
            const data=JSON.parse(await file.text());
            if(!valid()||data.key!==key||data.format!=='avs-notes-1')throw Error('文件与当前聊天不匹配。');
            const merged={...notes};
            let count=0;
            for(const [id,n] of Object.entries(data.notes)){
                if(!writableId(id)||Object.hasOwn(merged,id)||(!root?.characters?.[id]&&!id.startsWith('local-')))continue;
                merged[id]={name:String(n.name||'').slice(0,60),text:String(n.text||'').slice(0,1200),custom:id.startsWith('local-'),use:false};
                count++;
            }
            await access('notes:'+key,merged);
            if(valid()){notes=merged;rows=[];render();info('导入 '+count+' 份补充，跳过已有记录。');}
        });
        $('scan').onclick=guard(async()=>{
            if(controller)return;
            if(!active.length)throw Error('请先添加要识别的角色。');
            const job=controller=new AbortController();
            $('scan').disabled=true;$('pause').hidden=false;
            const mode=$('mode').value;
            try{
                const result=await scan({chat:ctx.chat,people:active,mode,cache,valid,signal:job.signal,
                    progress:(i,n,k)=>info('本地扫楼 '+i+'/'+n+' · 重新分析 '+k+' 楼'),
                    checkpoint:async value=>{await access('scan:'+key,value);cache=value;}});
                if(valid()){
                    const draft=note.value,checked=use.checked;
                    rows=result.rows;start=result.start;show();note.value=draft;use.checked=checked;
                    info('扫楼完成 · 重新分析 '+result.changed+' 楼 · 未调用模型');
                }
            }finally{
                if(controller===job){controller=null;$('scan').disabled=false;$('pause').hidden=true;}
            }
        });
        $('pause').onclick=()=>controller?.abort();
    }
    function bind(){
        if(panel)return;
        panel=doc.createElement('dialog');
        panel.className='avs-local-profiles';
        panel.innerHTML='<header><strong>角色视觉档案</strong><button data-p="close">关闭</button></header>'+
            '<p data-p="warning"></p><p data-p="status" role="status"></p><section data-p="body" hidden>'+
            '<div><input data-p="name" maxlength="60" placeholder="新增角色名称"><button data-p="add">添加</button></div>'+
            '<section data-p="details"><select data-p="person" aria-label="选择角色"></select>'+
            '<select data-p="snap" aria-label="历史快照"></select><p data-p="facts"></p><button data-p="copy">追加此快照到补充</button>'+
            '<label>本机补充（不修改历史）<textarea data-p="note" maxlength="1200" rows="3"></textarea></label>'+
            '<label><input type="checkbox" data-p="use"> 内置档案所有楼层使用这份补充</label><button data-p="save">保存补充</button>'+
            '<p>本地筛选有明确人名的句子，点选加入补充后再保存。每楼最多 12 条，显示最近 60 条。</p>'+
            '<select data-p="mode"><option value="smart">智能 · 外貌与服装</option><option value="recent">最近 50 楼</option><option value="full">全部楼层 · 不限制外貌词</option></select>'+
            '<div><button data-p="scan">本地扫楼</button><button data-p="pause" hidden>暂停</button></div><section data-p="hits"></section></section>'+
            '<p>旧档案随原聊天保留。本机补充请单独导出。历史正常且启用旧核心时，生图沿用原核心。</p>'+
            '<button data-p="backup">导出原档案</button><button data-p="export">导出补充</button><label>导入补充<input type="file" data-p="import" accept=".json"></label></section>';
        doc.body.append(panel);
        $('close').onclick=()=>panel.close();
        panel.onclose=()=>{
            host.clearInterval(watch);session=null;controller?.abort();
            for(const n of panel.querySelectorAll('[data-p]:not([data-p="close"])')){
                n.onclick=n.onchange=null;
                if(n.matches('input,textarea'))n.value='';
                if(n.matches('p,[data-p="hits"],[data-p="person"],[data-p="snap"]'))n.replaceChildren();
            }
        };
        field('profilesOpen').onclick=()=>{if(!panel.open)void open();};
    }
    return {bind,read,external:ctx=>isolated(legacy(ctx))?null:host.__AVS_V4_BRIDGE__,dispose(){host.clearInterval(watch);session=null;controller?.abort();panel?.remove();}};
}
