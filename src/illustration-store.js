import {archiveScope} from './identity.js';
import {sourceAt,withPassages} from './scene.js';
import {replyRevision} from './moment.js';
import {comfyConnectionInfo} from './comfy-connection.js';
import {cleanLayout} from './illustration/nai-layout-state.js';
import {portraitReceipt} from './portrait/receipt.js';

const paused=message=>Object.assign(Error(message),{illustrationPaused:true});
const conflict=()=>paused('此处已有未处理的任务，请先到「任务」补存、取回或核对原记录。本次没有提交。');
const changed=()=>paused('恢复记录已变化，请重新打开任务页核对。');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sameTicket=(a,b)=>a&&b&&a.id===b.id&&a.scope===b.scope&&a.card===b.card&&a.source===b.source&&
    a.replyRevision===b.replyRevision&&a.date===b.date&&same(a.group,b.group)&&a.poster?.id===b.poster?.id;
const validRemote=id=>typeof id==='string'&&/^[\w-]{1,120}$/.test(id);
const sameSlot=(a,b)=>{
    if(a.scope!==b.scope||a.card!==b.card)return false;
    if(a.poster||b.poster)return !!a.poster && a.poster.id===b.poster?.id;
    if(a.queue&&b.queue)return a.queue===b.queue;
    if(a.group||b.group)return !!a.group&&a.group.batchId===b.group?.batchId&&a.group.id===b.group.id&&a.group.ordinal===b.group.ordinal;
    return a.source===b.source&&a.replyRevision===b.replyRevision&&same(a.ranges,b.ranges)&&a.parentId===b.parentId;
};

// The v1 database also holds NG.5 receipts. Reserve and test a slot in a
// single indexed read/write transaction, including across open ST windows.
export function pendingIllustrations(host,name) {
    let opening;
    async function transaction(mode,op,optional=false){
        if(!opening) opening=new Promise((resolve,reject)=>{
            const req=host.indexedDB.open(name+'-pending-illustrations',1);
            req.onupgradeneeded=()=>req.result.createObjectStore('pending',{keyPath:'id'}).createIndex('scope','scope');
            req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();opening=null;};resolve(db);};
            req.onerror=()=>reject(req.error);
        }).catch(e=>{opening=null;throw e;});
        const db=await opening;
        if(optional&&db.objectStoreNames&&!db.objectStoreNames.contains('pending'))return [];
        return new Promise((resolve,reject)=>{
            const tx=db.transaction('pending',mode);
            let result,problem;
            tx.oncomplete=()=>resolve(result);
            tx.onabort=()=>reject(problem||tx.error||Error('本地待保存记录写入失败。'));
            const fail=error=>{problem=error;tx.abort();};
            try{op(tx.objectStore('pending'),value=>{result=value;},fail);}
            catch(error){fail(error);}
        });
    }
    const read=(id)=>transaction('readonly',(store,done)=>{
        const r=store.get(id);r.onsuccess=()=>done(r.result);
    });
    const drop=(id,expected)=>transaction('readwrite',(store,done,fail)=>{
        if(!expected){store.delete(id);return;}
        const r=store.get(id);
        r.onsuccess=()=>{
            if(!r.result)return;
            if(!sameTicket(expected,r.result)||r.result.state!==expected.state||expected.remote!==r.result.remote)return fail(changed());
            try{store.delete(id);}catch(error){fail(error);}
        };
    });
    const save=(row,first=false)=>transaction('readwrite',(store,done,fail)=>{
        if(first){
            const r=store.index('scope').openCursor(host.IDBKeyRange.only(row.scope));
            r.onsuccess=()=>{
                const c=r.result;
                if(c){
                    if(sameSlot(c.value,row))return fail(conflict());
                    c.continue();return;
                }
                try{store.add(row);done(row);}catch(e){fail(e);}
            };
            return;
        }
        const r=store.get(row.id);
        r.onsuccess=()=>{
            const old=r.result;
            if(!sameTicket(old,row)||(old.remote&&old.remote!==row.remote))return fail(changed());
            if(old.state==='ready'){done(old);return;}
            try{store.put(row);done(row);}catch(e){fail(e);}
        };
    });
    const list=scope=>transaction('readonly',(store,done)=>{
        const r=store.index('scope').openCursor(host.IDBKeyRange.only(scope)),rows=[];
        r.onsuccess=()=>{
            const c=r.result;if(!c){done(rows);return;}
            const {blob,...meta}=c.value;rows.push(meta);c.continue();
        };
    });
    const protectedIds=()=>transaction('readonly',(store,done)=>{
        const cursor=store.openCursor(),ids=[];
        cursor.onsuccess=()=>{
            const c=cursor.result;
            if(!c){done(ids.filter(Boolean));return;}
            const row=c.value;
            ids.push(row.id,row.parentId,row.seriesId,row.edit?.requestStyle?.borrowedFrom);
            for(const ref of row.edit?.posterDesign?.referenceSources??[])ids.push(ref.workId);
            c.continue();
        };
    },true);
    return {read,drop,save,list,protectedIds,close(){opening?.then(db=>db.close()).catch(()=>{});opening=null;}};
}

function safeString(config,source={}){
    const secrets=[config.imageKey,config.visionKey,config.apiKey,config.imageBase,config.visionBase]
        .filter(v=>typeof v==='string'&&v);
    const quotes=[source.text,source.visualText,source.selectedText,source.passage?.text,...(source.passage?.ranges??[]).map(r=>r.text)]
        .filter(v=>typeof v==='string'&&v);
    return s=>typeof s==='string'&&!/(?:https?|data|blob|file):|Bearer\s|sk-[a-z\d_-]{8,}/i.test(s)&&
        !secrets.some(v=>s.includes(v))&&!quotes.some(v=>s===v||v.length>=4&&s.includes(v));
}
const pickFields=(ok,o,fields)=>Object.fromEntries(fields.split(' ').filter(k=>Object.hasOwn(o??{},k)&&
    (ok(o[k])||typeof o[k]==='boolean'||Number.isFinite(o[k]))).map(k=>[k,o[k]]));

// Recovered illustrations must remain editable without journalling the provider
// payload, source quotations, images from references, or private configuration.
export function editSnapshot(request, config) {
    const {plan,style}=request.illustration;
    const ok=safeString(config,request.illustration.source);
    const pick=(o,fields)=>pickFields(ok,o,fields);
    const list=(a,fields)=>Array.isArray(a)?a.map(x=>pick(x,fields)):[];
    const artist=a=>{
        const saved=pick(a,'name id positive negative mode');
        if(a.template?.decisions){
            const t=a.template;
            saved.template={...pick(t,'version'),source:pick(t.source,'positive negative'),
                decisions:{positive:list(t.decisions.positive,'index kind'),negative:list(t.decisions.negative,'index kind')}};
        }
        return saved;
    };
    const edit={};
    if(plan){
        const p=pick(plan,'base negative userDirected focus');
        p.characters=(plan.characters??[]).map(role=>{
            const c=pick(role,'id archiveId label positive negative outfit pose expression gaze side depth appearanceChanged useReferenceImage identityOverride');
            if(role.naiFrame)c.naiFrame=pick(role.naiFrame,'x y frame source issue');
            if(role.drawIdentity)c.drawIdentity=pick(role.drawIdentity,'name romanName work tags features');
            return c;
        });
        if(plan.shot){
            p.shot=pick(plan.shot,'framing camera layout focus lighting');
            p.interactions=list(plan.interactions,'actor target holder action response object contact');
        }
        const v=plan.sceneStructure;
        if(v)p.sceneStructure={...pick(v,'intent moment environment scale clearance'),
            objects:list(v.objects,'id description placement state sizeRelation'),poses:list(v.poses,'actor phase orientation limbs support visibility'),
            relations:list(v.relations,'actor target kind detail'),mustShow:(v.mustShow??[]).filter(ok)};
        if(p.base&&(!plan.shot||p.shot.framing&&p.shot.focus))edit.requestPlan=p;
    }
    if(style){
        const s=pick(style,'id name reference imageId borrowedFrom color line light rendering composition positive negative metadataImageOnly');
        if(style.artist)edit.artistString=s.artist=artist(style.artist);
        if(style.embeddedPrompt)s.embeddedPrompt=artist(style.embeddedPrompt);
        if(style.signature)s.signature=pick(style.signature,'medium shapeLanguage lineHierarchy shadowDesign highlightDesign detailBudget');
        if(style.techniques)s.techniques=pick(style.techniques,'face eyes hair skin fabric accessories');
        if(Array.isArray(style.avoid))s.avoid=style.avoid.filter(ok);
        if(style.naiTags)s.naiTags=Object.fromEntries(['style','face','eyes','hair','skin','fabric','accessories']
            .filter(k=>Array.isArray(style.naiTags[k])).map(k=>[k,style.naiTags[k].filter(ok)]));
        edit.requestStyle=s;edit.styleName=s.name;
        if(style.reference){
            edit.referenceSettings={sendOriginal:!!request.styleImage};
            const hash=config.preparedNaiStyleImageHash||config.preparedStyleImageHash;
            if(request.styleImage&&/^[a-f\d]{64}$/i.test(hash))edit.referenceImageHash=hash;
        }
    }else edit.requestStyle=null;
    if(request.styleTrace)edit.styleTrace=pick(request.styleTrace,'name mode');
    const seed=request.comfy?.seed??request.body?.parameters?.seed;
    if(Number.isSafeInteger(seed))edit.seed=seed;
    if(ok(config.naiModel))edit.naiModel=config.naiModel;
    if(config.imageProtocol==='openai'){
        if(config.openaiReferenceMode!=='auto'&&ok(config.openaiReferenceMode))edit.openaiCompatibilityMode=config.openaiReferenceMode;
        const value=key=>typeof request.body?.get==='function'?request.body.get(key):request.body?.[key];
        if(ok(value('size')))edit.otherSize=value('size');
        if(value('response_format')==='b64_json')edit.otherReply='b64_json';
    }
    if(config.imageProtocol==='nai')Object.assign(edit,pick(config,'naiRelayTransport naiRelayPayload'));
    return edit;
}

async function connectionTag(host,config,id){
    const data=[id,config.imageProtocol,comfyConnectionInfo(config.imageBase).base.replace(/\/+$/,''),config.imageKey||''];
    const hash=await host.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(data)));
    return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
function momentSummary(moment,ok){
    if(!moment)return;
    return {...pickFields(ok,moment,'floor swipe revision earlier priorIncomplete enabled unbound'),
        ranges:(moment.ranges??[]).map(r=>pickFields(ok,r,'start end')),
        people:(moment.people??[]).map(p=>({...pickFields(ok,p,'id name floor snapshot swipe'),
            ...(Array.isArray(p.confirmedAs)?{confirmedAs:p.confirmedAs.filter(ok)}:{})})).filter(p=>p.id&&p.name)};
}
function recoveryReceipt(id,scope,card,source,config,request,draw,previous,queue){
    const ok=safeString(config,source),pick=(o,get)=>pickFields(ok,o,get);
    const {group,poster}=request.illustration;
    const ranges=source.passage&&(source.passage.ranges??[source.passage]).map(({start,end})=>({start,end}));
    const clean=values=>Object.fromEntries(Object.entries(values??{}).filter(([k,v])=>
        /^(?:positive|negative|node:.+|(?:character|character-negative|text):\d+)$/.test(k)&&ok(k)&&ok(v)));
    const params=config.imageProtocol==='nai'?request.body?.parameters:null;
    const edit=editSnapshot(request,config);
    const r={v:2,id,scope,card,edit,state:'unknown',date:Date.now(),source:source.key,index:source.index,queue,
        policyMark:replyRevision({mes:source.readingPolicy}),replyRevision:source.replyRevision,ranges,moment:momentSummary(source.moment,ok),
        protocol:config.imageProtocol,...pick(request,'model'),...pick(config,'imageProvider'),
        parentId:previous?.id,seriesId:previous?.seriesId||previous?.id||id,
        draw:{...pick(draw,'width height count seed steps sampler scale rescale quality'),
            ...(params?{...pick(params,'width height seed steps sampler scale'),...pick({rescale:params.cfg_rescale,quality:params.qualityToggle},'rescale quality')}:{})},
        promptReview:{version:1,...pick(request.promptReview,'confirmedAt'),
            fields:clean(request.promptReview?.fields),originals:clean(request.promptReview?.originals),...cleanLayout(request.promptReview?.layout)}};
    if(group)r.group={...pick(group,'batchId id ordinal count revision'),ranges:group.ranges.map(([start,end])=>[start,end])};
    if(poster)Object.assign(r,portraitReceipt(request,config,edit));
    return r;
}
export function makeIllustrationStorage({host,name,pictures,context,readConnection,card,fetchOriginal,download,notify,run,afterSave,confirm}) {
    const db=pendingIllustrations(host,name),busy=new Set(),local=new Map();
    let container,serial=0,disposed=false;
    const scope=()=>archiveScope(context());
    const unavailable='本机空间不足，原图仅当前页可取。请立即下载，腾出空间后点「只补保存」。';
    const read=async id=>local.get(id)??db.read(id);
    async function list(){
        const owner=scope(),who=card();
        if(!owner)return [];
        const snapshots=await db.list(owner);
        if(owner!==scope()||who!==card())return [];
        const rows=new Map(snapshots.filter(row=>row.card===who).map(row=>[row.id,row]));
        for(const {blob,...row} of local.values())if(row.scope===owner&&row.card===who)rows.set(row.id,row);
        return [...rows.values()].sort((a,b)=>b.date-a.date);
    }
    function assertOwner(r) {
        if(!r||scope()!==r.scope||r.card!==card())throw paused('请切回这张图的原聊天和角色。');
    }
    function resolve(r){
        assertOwner(r);
        if(r.poster){
            if(!r.poster.id||r.poster.scope!==r.scope||r.source!==JSON.stringify(['poster',r.scope,r.poster.id]))
                throw paused('海报人物或聊天已变，未写入。');
            return {key:r.source,index:null,text:''};
        }
        if(r.index==null)return {key:'manual',index:null,text:''};
        let s=sourceAt(context(),r.index);
        const policyMatches=r.v===2?replyRevision({mes:s.readingPolicy})===r.policyMark:s.readingPolicy===r.policy;
        if(s.key!==r.source||s.replyRevision!==r.replyRevision||!policyMatches)
            throw paused('回复版本、原文或读取规则已变，请切回原版本。');
        if(r.ranges?.length)s=withPassages(s,r.ranges.map(({start,end})=>({start,end,text:s.visualText.slice(start,end)})));
        return s;
    }
    async function begin(id,source,config,request,draw,previous,queue){
        const receipt=request.illustration;
        if(!scope()||receipt?.scope&&receipt.scope!==scope()||receipt?.card&&receipt.card!==card()||
           receipt?.cardKey&&receipt.cardKey!==card())
            throw paused('请先打开原聊天，未提交。');
        const r=recoveryReceipt(id,scope(),card(),source,config,request,draw,previous,queue);
        if(busy.has(id)||[...local.values()].some(old=>old.id===id||sameSlot(old,r)))throw conflict();
        if(r.protocol==='comfy'){
            const output=request.comfy?.workflow?.output;
            if(output!=null&&(typeof output!=='string'&&!Number.isSafeInteger(output)||!safeString(config)(String(output))))
                throw paused('未能确认输出节点，本次没有提交。');
            r.output=output;r.tag=await connectionTag(host,config,id);
        }
        assertOwner(r);
        try{await db.save(r,true);}catch(error){
            if(error?.illustrationPaused)throw error;
            if(error?.name==='ConstraintError')throw conflict();
            throw paused('本机无法记录任务进度，未提交。请检查存储空间。');
        }
        // If another window completed the same stable slot just before we
        // reserved it, its committed image is authoritative even if the
        // corresponding pending row was already removed.
        try{
            if(await pictures.getImage(id))throw paused('这个任务已入库，请到作品库查看。没有重复提交。');
            assertOwner(r);
        }catch(error){
            await db.drop(id,r).catch(()=>{});
            if(error?.illustrationPaused)throw error;
            throw paused('本机无法核对原任务，未提交。请检查图库和存储空间。');
        }
        busy.add(id);
        request.onComfyAccepted=async remote=>{
            if(!validRemote(remote)||r.remote&&r.remote!==remote)throw paused('未取得可信的任务编号。');
            r.remote=remote;r.state='accepted';
            try{await db.save(r);}
            catch{
                local.set(id,{...r,volatile:true});
                notify('原编号仅当前页可取。请保留页面并记下编号 '+remote+'。','warning');
            }
        };
        return r;
    }
    async function stage(r,blob){
        if(!r)return false;
        if(!(blob?.size>0))throw paused('回图为空，请核对任务。');
        const {volatile,...stored}=r;
        const ready={...stored,blob,state:'ready'};
        try{
            const saved=await db.save(ready);
            if(!saved?.blob)throw changed();
            local.delete(r.id);return true;
        }catch{
            local.set(r.id,{...ready,volatile:true});
            notify(unavailable,'warning');return false;
        }
    }
    async function release(id){
        busy.delete(id);
        await render();
    }
    async function finish(row){
        const result=await pictures.saveIllustrationOnce(row);
        local.delete(row.id);
        await db.drop(row.id).catch(()=>{});
        return result;
    }
    async function recover(id,signal){
        if(busy.has(id))throw paused('该任务正在处理。');
        busy.add(id);
        try{
            const r=await read(id);
            const original=await pictures.getImage(id);
            if(!r){
                if(original?.scope===scope()&&original.cardKey===card())return original;
                throw paused('本机已没有这份恢复记录，或当前聊天和角色不符。');
            }
            assertOwner(r);
            if(original){
                if(original.scope!==r.scope||original.cardKey!==r.card||original.source!==r.source||
                    original.replyRevision!==r.replyRevision||!same(original.group,r.group)||
                    original.poster?.id!==r.poster?.id||original.poster?.scope!==r.poster?.scope)
                    throw paused('恢复编号与原图不符。');
                local.delete(id);await db.drop(id);return original;
            }
            let source=resolve(r),blob=r.blob;
            if(!blob){
                if(r.protocol!=='comfy'||r.state!=='accepted'||!validRemote(r.remote))throw paused('未确认受理，不能补发任务。');
                const config=readConnection();
                if(config.imageProtocol!=='comfy'||r.tag!==await connectionTag(host,config,id))throw paused('请切回原 ComfyUI 连接和认证配置，再按编号取回。');
                source=resolve(r);signal.throwIfAborted();
                blob=await fetchOriginal(config,r.remote,r.output,signal);
                await stage(r,blob);
            }
            source=resolve(r);
            const bitmap=await host.createImageBitmap(blob);
            const resultSize={width:bitmap.width,height:bitmap.height};bitmap.close();
            const fields=r.promptReview?.fields||{};
            const plan={base:fields.positive??Object.values(fields)[0]??'',negative:fields.negative||'',
                characters:Object.keys(fields).filter(k=>/^character:\d+$/.test(k)).map(k=>({positive:fields[k],negative:fields[k.replace(':','-negative:')]??''}))};
            source=resolve(r);
            return await finish({...r.edit,id,scope:r.scope,cardKey:r.card,date:r.date,seriesId:r.seriesId,parentId:r.parentId,
                imageProtocol:r.protocol,imageProvider:r.imageProvider,model:r.model,source:r.source,index:r.index,
                replyRevision:r.replyRevision,readingPolicy:source.readingPolicy,text:source.text,passage:source.passage,
                moment:r.moment,draw:r.edit?.draw??r.draw,
                ...(r.group?{group:r.group}:{}),...(r.poster?{poster:r.poster,title:r.poster.name}:{}),
                plan,promptReview:r.promptReview,resultSize,blob,recovered:true});
        }finally{await release(id);}
    }
    async function render(){
        const version=++serial;
        if(disposed||!container)return;
        const current=scope();container.replaceChildren();
        if(!current)return;
        let rows;
        try{rows=await list();}catch{
            if(!container||version!==serial)return;
            container.textContent='本机恢复库不可用，请保留本页并下载图片。';
            rows=[...local.values()];
        }
        if(disposed||!container||version!==serial||current!==scope())return;
        const document=host.document;
        for(const row of rows){
            if(busy.has(row.id)||row.card!==card()||row.scope!==current)continue;
            const div=document.createElement('div'),title=document.createElement('p'),actions=document.createElement('div');
            div.className='studio-card studio-stack';actions.className='studio-row studio-actions';
            const label=row.poster?'海报 · '+row.poster.name:row.index==null?'手写插画':'第 '+row.index+' 楼插画';
            const phase=row.state==='ready'?(row.volatile?unavailable:'原图已收到，待保存'):row.remote?
                (row.volatile?'受理编号仅当前页可取 · ':'已受理 · ')+row.remote:'受理情况未知，请先核对服务端。不会自动重发。';
            title.textContent=label+' · '+phase;
            const add=(label,fn)=>{
                const b=document.createElement('button');b.type='button';b.textContent=label;
                b.onclick=()=>run(async signal=>{assertOwner(row);await fn(signal);});actions.append(b);
            };
            if(row.state==='ready'||row.remote)add(row.state==='ready'?'只补保存':'按原编号取回',async signal=>{
                const saved=await recover(row.id,signal);
                if(scope()===row.scope&&card()===row.card){await afterSave(saved);notify('已保存到图库，没有重新生成。');}
            });
            if(row.state==='ready')add('下载原图',async()=>{const r=await read(row.id);assertOwner(r);if(r.blob)download(r.blob,'AVS-'+row.id+'.'+(r.blob.type.split('/')[1]||'png'));});
            if(row.state!=='ready')add('移除记录',async()=>{
                if(!await confirm((row.queue?'对应队列将不能继续，请另行清理队列项。':'')+'仅移除本机记录，不会取消服务端任务。移除后无法再按此编号取回。',{title:'移除记录',accept:'移除'}))return;
                const latest=await db.read(row.id);assertOwner(latest);
                if(busy.has(row.id)||!sameTicket(row,latest)||latest.state==='ready'||(!row.volatile&&latest.state!==row.state)||local.get(row.id)?.state==='ready')throw changed();
                await db.drop(row.id,latest);local.delete(row.id);await render();
            });
            div.append(title,actions);container.append(div);
        }
    }
    return {begin,stage,finish,release,recover,render,list,read,drop:db.drop,
        mount(el){container=el;return render();},
        dispose(){disposed=true;container=null;db.close();}};
}
