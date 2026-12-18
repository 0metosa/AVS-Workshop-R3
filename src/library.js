import {pendingIllustrations} from './illustration-store.js';
import {comicHoldKey,comicReceiptKey,createPanelRecovery} from './comic/recovery.js';
function decodedSource(row,kind) {
    if (typeof row?.scope==='string') {
        try { const scope=JSON.parse(row.scope);if(Array.isArray(scope)&&scope.length===3)return scope; } catch {}
    }
    if (typeof row?.poster?.scope==='string') {
        try { return JSON.parse(row.poster.scope); } catch {}
    }
    try {
        const source=kind==='comic' ? JSON.parse(row.sourceKey)[0] : row.source;
        const parsed=JSON.parse(source);
        if(Array.isArray(parsed)&&parsed.length>=5)return parsed.slice(0,3);
    } catch {}
    return null;
}

export function historyMetadata(row,kind='image') {
    const record=kind==='comic'?row?.record:row;
    const scope=decodedSource(row,kind) ?? decodedSource(record,kind);
    return {id:row?.id,kind,scope:scope?JSON.stringify(scope):'',cardScope:scope?JSON.stringify(scope.slice(0,2)):'',
        cardKey:row?.cardKey || record?.cardKey || '',date:row?.date ?? record?.historyAt ?? 0,
        title:String(row?.title || record?.title || row?.poster?.name || ''),
        styleName:row?.styleName || record?.generationBaseline?.requestStyle?.name ||
            record?.panels?.find(panel=>panel.generation?.styleName)?.generation?.styleName || '',
        favorite:!!(row?.favorite || record?.favorite),inserted:!!(row?.inserted || record?.inserted),
        managed:row?.retentionManaged===true || record?.retentionManaged===true};
}

export function historyMatches(row,kind,filter={}) {
    const metadata=historyMetadata(row,kind);
    if(filter.inserted&&!metadata.inserted)return false;
    if(kind==='image'&&(filter.media==='illustration'&&row?.poster||filter.media==='poster'&&!row?.poster))return false;
    if (filter.scope && metadata.scope!==filter.scope) return false;
    if (filter.cardKey && metadata.cardKey) { if(metadata.cardKey!==filter.cardKey)return false; }
    else if(filter.cardScope) { if(metadata.cardScope!==filter.cardScope)return false; }
    else if(filter.cardKey) return false;
    if (filter.favorite && !metadata.favorite) return false;
    if (filter.styleName && metadata.styleName!==filter.styleName) return false;
    if (filter.from!=null && metadata.date<Number(filter.from)) return false;
    if (filter.to!=null && metadata.date>Number(filter.to)) return false;
    const query=String(filter.query || '').trim().toLocaleLowerCase();
    return !query || [metadata.title,metadata.styleName,row?.model,kind==='comic'?row?.record?.title:''].some(value=>String(value || '').toLocaleLowerCase().includes(query));
}

function versionIdentity(row){
    const meta=historyMetadata(row);
    if(!meta.scope||!meta.cardKey||!row?.id||!row?.source)return;
    if(row.poster&&(!row.poster.id||meta.scope!==row.poster.scope))return;
    return JSON.stringify([meta.scope,meta.cardKey,row.poster?.id??null,row.source,row.replyRevision??null,row.seriesId||row.id]);
}
function versionPins(rows,existing=[]){
    const pins=new Set(existing);
    for(const {value:v} of rows){
        if(v.parentId||v.seriesId&&v.seriesId!==v.id){
            pins.add(v.id);pins.add(v.parentId);pins.add(v.seriesId);
        }
        if(v.group||v.recovered)pins.add(v.id);
        if(v.requestStyle?.borrowedFrom)pins.add(v.requestStyle.borrowedFrom);
        for(const ref of v.posterDesign?.referenceSources??[])if(ref.workId)pins.add(ref.workId);
    }
    return pins;
}
const comicPinned=record=>record?.panels?.some(p=>p.previousImageId||p.priorVersions?.length||
    record.keepDraft&&(!p.imageId||p.artNeedsUpdate));
export function pictureLibrary(host, name) {
    const pending=pendingIllustrations(host,name);
    const imageIds = comic => new Set((comic?.panels ?? []).flatMap(panel => [panel.imageId,panel.previousImageId,...(panel.priorVersions??[]).map(v=>v.imageId)]).filter(Boolean));
    const currentImages = comic => comic?.panels?.some(panel=>panel.imageId);
    const storedComic = (key,record) => ({id:record.historyId,sourceKey:key,date:record.historyAt,record});
    let database;
    function openDatabase() {
        database ??= new Promise((resolve, reject) => {
            const request = host.indexedDB.open(name, 7);
            request.onupgradeneeded = () => {
                const db = request.result;
                if (!db.objectStoreNames.contains('images')) db.createObjectStore('images');
                if (!db.objectStoreNames.contains('gallery')) {
                    db.createObjectStore('gallery', {keyPath:'id'}).createIndex('bySource', ['source', 'date', 'id']);
                }
                for (const name of ['identityImages','comics','comicArt','posterProjects']) {
                    if (!db.objectStoreNames.contains(name)) db.createObjectStore(name);
                }
                const tx = request.transaction;
                const gallery = tx.objectStore('gallery');
                const cards=db.createObjectStore('cards',{keyPath:'id'});
                cards.createIndex('byDate','date');
                cards.createIndex('byScopeDate',['scope','date']);
                db.createObjectStore('thumbs');
                // No image decoding or rewriting originals during upgrade.
                const scan=gallery.openCursor();
                scan.onsuccess=()=>{
                    const c=scan.result;
                    if(c){cards.put(card(c.value));c.continue();}
                };
                if (!gallery.indexNames.contains('byDate')) gallery.createIndex('byDate','date');
                if (!db.objectStoreNames.contains('comicHistory')) {
                    const history = db.createObjectStore('comicHistory',{keyPath:'id'});
                    history.createIndex('byDate','date');
                    const source = tx.objectStore('comics').openCursor();
                    source.onsuccess = () => {
                        const cursor = source.result;
                        if (!cursor) return;
                        if (currentImages(cursor.value)) {
                            const record = {...cursor.value,historyId:'legacy:'+cursor.primaryKey,historyAt:0};
                            history.put(storedComic(cursor.primaryKey,record));
                            cursor.update(record);
                        }
                        cursor.continue();
                    };
                    const legacy = tx.objectStore('images').openCursor();
                    legacy.onsuccess = () => {
                        const cursor = legacy.result;
                        if (!cursor) return;
                        if (cursor.value.blob && typeof cursor.primaryKey === 'string') {
                            const source = cursor.primaryKey;
                            let index = null;
                            try { index = JSON.parse(source)[3] ?? null; } catch {}
                            putImage(gallery,{...cursor.value,id:'legacy-image:'+source,source,index,date:cursor.value.date || 0});
                            cursor.delete();
                        }
                        cursor.continue();
                    };
                }
            };
            request.onsuccess = () => {
                const db = request.result;
                db.onversionchange = () => { db.close(); database = undefined; };
                resolve(db);
            };
            request.onerror = () => reject(request.error);
            request.onblocked = () => reject(Error('请刷新其它已打开的酒馆页面，再读取历史。'));
        }).catch(error => { database = undefined; throw error; });
        return database;
    }
    function card(row){
        const {id,index,model,seed,resultSize,poster,draw}=row;
        return {...historyMetadata(row),seriesId:row.seriesId||row.id,id,index,model,seed,resultSize,
            title:row.title||'',poster:poster?{name:poster.name}:undefined,
            draw:draw?{width:draw.width,height:draw.height}:undefined};
    }
    function putImage(store,row,method='put',replace=true){
        store[method](row);
        store.transaction.objectStore('cards').put(card(row));
        if(replace)store.transaction.objectStore('thumbs').delete(row.id);
    }
    function dropImage(store,id){
        for(const key of ['gallery','cards','thumbs'])store.transaction.objectStore(key).delete(id);
    }
    async function operation(store, mode, handle) {
        const db = await openDatabase();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(store==='gallery'&&mode==='readwrite'?['gallery','cards','thumbs']:store, mode);
            let result;
            transaction.oncomplete = () => resolve(result);
            transaction.onabort = () => reject(transaction.error ?? Error('本机图库操作失败。'));
            try {handle(transaction.objectStore(store), value => { result = value; });}
            catch(error){try{transaction.abort();}catch{}reject(error);}
        });
    }
    const getRecord = (storeName,key) => operation(storeName,'readonly',(store,result) => {
        const request = store.get(key);
        request.onsuccess = () => result(request.result);
    });
    async function commitComic(key,record,revision,images,receipt) {
        const db = await openDatabase();
        return new Promise((resolve,reject) => {
            const transaction = db.transaction(['comics','comicArt','comicHistory'],'readwrite');
            const comics = transaction.objectStore('comics'), art = transaction.objectStore('comicArt');
            const history = transaction.objectStore('comicHistory');
            const read = comics.get(key);
            let next;
            let conflict = false;
            read.onsuccess = () => {
                const current = read.result;
                if ((current?.revision ?? 0) !== revision) {
                    conflict = true;
                    transaction.abort();
                    return;
                }
                const persist=()=>{
                    next = {...record,retentionManaged:record.retentionManaged ?? (current?.historyId===record.historyId?current?.retentionManaged===true:true),revision:revision+1,historyId:record.historyId ?? current?.historyId ?? 'legacy:'+key,
                        historyAt:Date.now()};
                    const keep = imageIds(next);
                    // A new storyboard starts a new work. Earlier work retains its original images.
                    if (current?.historyId === next.historyId || !currentImages(current)) {
                        for (const id of imageIds(current)) if (!keep.has(id)) art.delete(id);
                    }
                    for (const [id,blob] of images) if (keep.has(id)) art.put(blob,id);
                    comics.put(next,key);
                    if (next.keepDraft || currentImages(next)) history.put(storedComic(key,next));
                    else history.delete(next.historyId);
                };
                const protectedId=current?.historyId??record.historyId;
                if(!protectedId){persist();return;}
                const pendingKey=comicHoldKey(protectedId),hold=art.get(pendingKey);
                hold.onsuccess=()=>{
                    const pending=hold.result;
                    if((pending||receipt)&&(!pending||!receipt||pending.id!==receipt.id||
                        pending.owner!==receipt.owner||pending.revision!==revision||record.historyId!==protectedId||
                        record.panels[pending.index]?.id!==pending.panelId||record.panels[pending.index]?.imageId!==pending.id)){
                        conflict=true;transaction.abort();return;
                    }
                    try{
                        persist();
                        if(receipt){art.delete(pendingKey);art.delete(comicReceiptKey(protectedId));}
                    }catch{transaction.abort();}
                };
            };
            transaction.oncomplete = () => resolve(next);
            transaction.onabort = () => {
                const error = conflict ? Error('此分镜已在另一个窗口修改。重新打开漫画可读取最新版。') :
                    transaction.error ?? Error('本机漫画保存失败。');
                if (conflict) error.comicConflict = true;
                reject(error);
            };
        });
    }
    // Switching active stories is one local transaction. It never copies or deletes an image.
    async function activateComicHistory(entry,expectedRevision,valid=()=>true){
        const db=await openDatabase();
        return new Promise((resolve,reject)=>{
            const tx=db.transaction(['comics','comicArt','comicHistory'],'readwrite');
            const active=tx.objectStore('comics'),history=tx.objectStore('comicHistory'),art=tx.objectStore('comicArt');
            let problem,next;
            const fail=message=>{problem=Error(message);tx.abort();};
            const read=history.get(entry.id);
            read.onsuccess=()=>{
                const saved=read.result;
                if(!saved||saved.sourceKey!==entry.sourceKey||saved.record?.historyId!==entry.id||
                    saved.record.revision!==entry.record.revision||saved.record.historyAt!==entry.record.historyAt)
                    return fail('作品已更新或移除，请重新打开漫画库。');
                const query=active.get(entry.sourceKey);
                query.onsuccess=()=>{
                    const current=query.result;
                    if((current?.revision??0)!==expectedRevision||!valid())return fail('原分镜或聊天已变化，请重新打开。');
                    if(current?.historyId===entry.id){next=current;return;}
                    const check=art.get(comicHoldKey(current?.historyId));
                    check.onsuccess=()=>{
                        if(check.result)return fail('请先回到原楼层，处理当前分镜的待保存或待取回画格。');
                        if(!valid())return fail('原楼层已变化，请重新打开。');
                        if(current?.historyId)history.put(storedComic(entry.sourceKey,{...current,keepDraft:true}));
                        next={...saved.record,keepDraft:true,revision:expectedRevision+1};
                        active.put(next,entry.sourceKey);
                        history.put(storedComic(entry.sourceKey,next));
                    };
                };
            };
            tx.oncomplete=()=>resolve(next);
            tx.onabort=()=>reject(problem??tx.error??Error('未能切换分镜，原稿已保留。'));
        });
    }
    async function editComicHistory(id,update,remove=false) {
        const db=await openDatabase();
        return new Promise((resolve,reject)=>{
            const transaction=db.transaction(['comics','comicArt','comicHistory'],'readwrite');
            const comics=transaction.objectStore('comics'),art=transaction.objectStore('comicArt');
            const history=transaction.objectStore('comicHistory');
            let problem;
            const protectedWork=art.get(comicHoldKey(id));
            protectedWork.onsuccess=()=>{
                if(protectedWork.result){
                    problem=Error('还有待处理的画格。请先点「继续编辑本页」处理，再管理作品。');
                    transaction.abort();return;
                }
                const selected=history.get(id);
                selected.onsuccess=()=>{
                    const entry=selected.result;
                    if(!entry)return;
                    const active=comics.get(entry.sourceKey);
                    active.onsuccess=()=>{
                        const current=active.result,isCurrent=current?.historyId===id;
                        const original=isCurrent?current:entry.record;
                        const edited={...update(original),revision:(original.revision??0)+1};
                        const keep=imageIds(edited);
                        for(const imageId of imageIds(original))if(!keep.has(imageId))art.delete(imageId);
                        if(!remove&&(edited.keepDraft||currentImages(edited)))history.put(storedComic(entry.sourceKey,edited));
                        else history.delete(id);
                        if(isCurrent){
                            if(remove&&original.keepDraft)comics.delete(entry.sourceKey);
                            else comics.put(edited,entry.sourceKey);
                        }
                    };
                };
            };
            transaction.oncomplete=()=>resolve();
            transaction.onabort=()=>reject(problem??transaction.error??Error('漫画库操作失败。'));
        });
    }
    const clearArt = ({imageId,previousImageId,letterAreas,previousLetterAreas,generation,previousGeneration,renderedSnapshot,previousRenderedSnapshot,previousScene,priorVersions,...panel}) => panel;
    const scanStore=(storeName)=>operation(storeName,'readonly',(store,result)=>{
        const rows=[],request=store.openCursor();
        request.onsuccess=()=>{const cursor=request.result;if(!cursor)return result(rows);rows.push({key:cursor.primaryKey,value:cursor.value});cursor.continue();};
    });
    function updateGallery(id,changes) {
        return operation('gallery','readwrite',store=>{
            const request=store.get(id);request.onsuccess=()=>{if(request.result)putImage(store,{...request.result,...changes},'put',false);};
        });
    }
    async function cleanupHistory({before,kind='all',protectedAssets=[]}={}) {
        if (!Number.isFinite(Number(before)) || Number(before)<=0) throw Error('请选择有效的清理时间。');
        if (!['all','image','comic'].includes(kind)) throw Error('请选择有效的图库。');
        const protectedSet=new Set(protectedAssets);
        // Keep both ends of a receipt even after a successful gallery commit
        // if the browser could not yet remove its recovery entry.
        const waiting=kind==='comic'?[]:await pending.protectedIds();
        const safe=(row,type)=>{
            if(type==='comic'&&comicPinned(row.record))return false;
            const m=historyMetadata(row,type),prefix=type==='image'?'image:':'comic:';
            return m.managed && m.date>0 && m.date<Number(before) && !m.favorite && !m.inserted &&
                ![...protectedSet].some(value=>value===prefix+m.id || value.startsWith(prefix+m.id+':'));
        };
        const db=await openDatabase();
        return new Promise((resolve,reject)=>{
            const tx=db.transaction(['gallery','cards','thumbs','comicHistory','comics','comicArt'],'readwrite');
            const stores=Object.fromEntries(['gallery','comicHistory','comics','comicArt'].map(key=>[key,tx.objectStore(key)]));
            const rows={},report={images:0,comics:0,bytes:0};let remaining=3;
            // Scan keys only. Never count pending blobs as disposable gallery art.
            const held=new Set();
            if(stores.comicArt.openKeyCursor){
                remaining++;
                const keys=stores.comicArt.openKeyCursor();
                keys.onsuccess=()=>{
                    const cursor=keys.result;
                    if(cursor){
                        if(Array.isArray(cursor.primaryKey))held.add(JSON.stringify(cursor.primaryKey));
                        cursor.continue();return;
                    }
                    if(!--remaining)clean();
                };
            }
            for(const name of ['gallery','comicHistory','comics']){
                rows[name]=[];const request=stores[name].openCursor();
                request.onsuccess=()=>{
                    const cursor=request.result;
                    if(cursor){rows[name].push({key:cursor.primaryKey,value:cursor.value});cursor.continue();return;}
                    if(--remaining) return;
                    clean();
                };
            }
            function clean(){
                    const removed=new Set();
                    const pinned=versionPins(rows.gallery,waiting);
                    if(kind!=='comic') for(const {key,value} of rows.gallery) if(!pinned.has(key)&&safe(value,'image')){
                        dropImage(stores.gallery,key);report.images++;report.bytes+=value.blob?.size || 0;
                    }
                    if(kind!=='image') for(const {key,value} of rows.comicHistory) if(safe(value,'comic')&&!held.has(JSON.stringify(comicHoldKey(value.id)))){
                        stores.comicHistory.delete(key);removed.add(value.id);report.comics++;
                    }
                    const keep=new Set(),candidates=new Set();
                    for(const {value} of rows.comicHistory){
                        for(const id of imageIds(value.record))(removed.has(value.id)?candidates:keep).add(id);
                    }
                    for(const {key,value} of rows.comics){
                        if(removed.has(value.historyId)) stores.comics.put({...value,revision:(value.revision??0)+1,panels:value.panels.map(clearArt)},key);
                        else for(const id of imageIds(value))keep.add(id);
                    }
                    for(const id of candidates) if(!keep.has(id)){
                        const read=stores.comicArt.get(id);read.onsuccess=()=>{report.bytes+=read.result?.size || 0;stores.comicArt.delete(id);};
                    }
            }
            tx.oncomplete=()=>resolve(report);tx.onabort=()=>reject(tx.error || Error('清理失败，图库未改动。'));
        });
    }
    return {
        getPosterProject:key=>getRecord('posterProjects',key),
        removePosterProject:key=>operation('posterProjects','readwrite',store=>store.delete(key)),
        async commitPosterProject(key,record,revision=0) {
            const db=await openDatabase();return new Promise((resolve,reject)=>{
                const tx=db.transaction('posterProjects','readwrite'),store=tx.objectStore('posterProjects');let next,conflict;
                tx.oncomplete=()=>resolve(next);tx.onabort=()=>reject(conflict??tx.error??Error('本机写真草稿保存失败。'));
                const read=store.get(key);read.onsuccess=()=>{
                  try {
                    if((read.result?.storageRevision??0)!==revision){conflict=Object.assign(Error('另一窗口已修改这份写真草稿，请重新打开核对；当前未保存内容仍在窗口中。'),{posterConflict:true});tx.abort();return;}
                    next={...record,storageRevision:revision+1};store.put(next,key);
                  }catch(error){conflict=error;tx.abort();}
                };
            });
        },
        activateComicHistory,
        getComic: key => getRecord('comics',key),
        getComicHistory:id=>getRecord('comicHistory',id),
        comicRecovery:createPanelRecovery(host,openDatabase,commitComic),
        getComicArt: id => getRecord('comicArt',id),
        commitComic,
        getThumb:id=>getRecord('thumbs',id),
        async cacheThumb(row,blob){
            const db=await openDatabase();
            return new Promise((resolve,reject)=>{
                const tx=db.transaction(['cards','thumbs'],'readwrite');
                tx.oncomplete=()=>resolve();
                tx.onabort=()=>reject(tx.error);
                const get=tx.objectStore('cards').get(row.id);
                get.onsuccess=()=>{if(get.result?.date===row.date)tx.objectStore('thumbs').put(blob,row.id);};
            });
        },
        async listHistory(kind,offset=0,limit=24,filter={},light=false) {
            const page=await operation(kind==='comic'?'comicHistory':'cards','readonly',(store,result)=>{
                const rows = [];
                let skipped = 0;
                const unfiltered=!filter.inserted&&!filter.scope&&!filter.cardKey&&!filter.cardScope&&!filter.favorite&&!filter.styleName&&
                    filter.from==null&&filter.to==null&&!filter.query&&!['poster','illustration'].includes(filter.media);
                const scoped=kind==='image'&&filter.scope&&host.IDBKeyRange&&store.indexNames.contains('byScopeDate');
                const request=scoped
                    ?store.index('byScopeDate').openCursor(host.IDBKeyRange.bound([filter.scope],[filter.scope,[]]),'prev')
                    :store.index('byDate').openCursor(null,'prev');
                request.onsuccess = () => {
                    const cursor = request.result;
                    if (!cursor || rows.length>limit) return result({rows:rows.slice(0,limit),more:rows.length>limit});
                    if(!skipped&&unfiltered&&offset>0&&Number.isSafeInteger(offset)&&offset<4294967296){
                        skipped=offset;cursor.advance(offset);return;
                    }
                    if(!historyMatches(cursor.value,kind,filter)){cursor.continue();return;}
                    if(skipped<offset){skipped++;cursor.continue();return;}
                    rows.push(cursor.value);
                    cursor.continue();
                };
            });
            if(kind==='comic'||light)return page;
            const full=await Promise.all(page.rows.map(row=>getRecord('gallery',row.id)));
            return {...page,rows:full.filter(Boolean)};
        },
        renameComic(id,title) {
            return editComicHistory(id,record=>({...record,title}));
        },
        clearComicPage(id,page,cellCount) {
            return editComicHistory(id,record=>({...record,panels:record.panels.map((panel,index)=>
                Math.floor(index/cellCount)===page ? clearArt(panel) : panel)}));
        },
        dropComic(id) {
            return editComicHistory(id,record=>({...record,panels:record.panels.map(clearArt)}),true);
        },
        async series(row){
            const id=row.seriesId||row.id;
            return operation('cards','readonly',(store,result)=>{
                const rows=[];
                const scoped=row.scope&&host.IDBKeyRange&&store.indexNames.contains('byScopeDate');
                const req=scoped?store.index('byScopeDate').openCursor(host.IDBKeyRange.bound([row.scope],[row.scope,[]])):store.index('byDate').openCursor();
                req.onsuccess=()=>{
                    const c=req.result;
                    if(!c)return result(rows);
                    const card=c.value;
                    if((card.seriesId||card.id)===id&&(!row.scope||card.scope===row.scope))rows.push(card);
                    c.continue();
                };
            });
        },
        async list(source) {
            const rows = await operation('gallery', 'readonly', (store, result) => {
                const matches = [];
                const bounds = host.IDBKeyRange.bound([source.key, 0, ''], [source.key, Number.MAX_SAFE_INTEGER, '\uffff']);
                const request = store.index('bySource').openCursor(bounds, 'prev');
                request.onsuccess = () => {
                    const cursor = request.result;
                    if (!cursor || matches.length >= 30) return result(matches);
                    const row=cursor.value;
                    if (row.text===source.text&&(!source.scope||historyMetadata(row).scope===source.scope)&&
                        (!source.cardKey||row.cardKey===source.cardKey||!row.cardKey&&row.source!=='manual')&&
                        (!source.replyRevision||!row.replyRevision||source.replyRevision===row.replyRevision))matches.push(row);
                    cursor.continue();
                };
            });
            if (rows.length||source.key==='manual'&&(source.scope||source.cardKey)) return rows;
            const old = await operation('images', 'readonly', (store, result) => {
                const request = store.get(source.key);
                request.onsuccess = () => result(request.result);
            });
            return old?.blob && old.text === source.text ? [{...old, index:source.index}] : [];
        },
        add(record) {
            return operation('gallery', 'readwrite', store => putImage(store,{...record,retentionManaged:record.retentionManaged!==false}));
        },
        async saveIllustrationOnce(record) {
            if (!record.id||!record.blob?.size) throw Error('缺少原图或作品编号。');
            const result=await operation('gallery','readwrite',(store,done)=>{
                const read=store.get(record.id);
                read.onsuccess=()=>{
                    const old=read.result;
                    if(old){done(old);return;}
                    const saved={...record,retentionManaged:true};
                    try{putImage(store,saved,'add');done(saved);}catch{store.transaction.abort();}
                };
            });
            if(result.scope!==record.scope||result.source!==record.source||result.cardKey!==record.cardKey||
                result.replyRevision!==record.replyRevision||result.parentId!==record.parentId||
                (result.seriesId||result.id)!==(record.seriesId||record.id)||
                result.poster?.id!==record.poster?.id||result.poster?.scope!==record.poster?.scope||
                JSON.stringify(record.group)!==JSON.stringify(result.group))throw Error('作品编号与当前聊天或版本不匹配。');
            return result;
        },
        getImage: id=>getRecord('gallery',id),
        // Deliberately not tied to the gallery page size or active UI filter.
        // Stream candidates and only retain full Blobs from this exact family.
        imageVersions(row){
            if(!row?.id)return Promise.resolve([]);
            return operation('gallery','readonly',(store,done)=>{
                const key=versionIdentity(row),versions=[];
                const read=store.get(row.id);
                read.onsuccess=()=>{
                    const known=read.result;
                    if(!known||key!==versionIdentity(known))return done([]);
                    if(!key)return done([known]);
                    const request=store.openCursor();
                    request.onsuccess=()=>{
                        const c=request.result;
                        if(!c)return done(versions.sort((a,b)=>(a.date||0)-(b.date||0)||String(a.id).localeCompare(String(b.id))));
                        if(versionIdentity(c.value)===key)versions.push(c.value);
                        c.continue();
                    };
                };
            });
        },
        setFavorite(kind,id,favorite){return kind==='comic'?editComicHistory(id,record=>({...record,favorite:!!favorite})):updateGallery(id,{favorite:!!favorite});},
        markInserted(kind,id,inserted=true){return kind==='comic'?editComicHistory(id,record=>({...record,inserted:!!inserted})):updateGallery(id,{inserted:!!inserted});},
        cleanupHistory,
        async storageSummary(){
            const [gallery,comics,art,references,posters]=await Promise.all(['gallery','comicHistory','comicArt','identityImages','posterProjects'].map(scanStore));
            const bytes=rows=>rows.reduce((n,row)=>n+(row.value.blob?.size ?? row.value.size ?? 0),0);
            const posterBytes=posters.reduce((n,row)=>n+(row.value.assets??[]).reduce((s,asset)=>s+(asset.blob?.size??0),0),0);
            return {images:gallery.length,comics:comics.length,posterProjects:posters.length,posterBytes,imageBytes:bytes(gallery),comicBytes:bytes(art),referenceBytes:bytes(references)+posterBytes,
                bytes:bytes(gallery)+bytes(art)+bytes(references)+posterBytes,favorites:gallery.filter(row=>historyMetadata(row.value).favorite).length+
                    comics.filter(row=>historyMetadata(row.value,'comic').favorite).length};
        },
        async listMetadata(kind='image'){
            const rows=await scanStore(kind==='comic'?'comicHistory':'gallery');
            const pins=kind==='image'?versionPins(rows,await pending.protectedIds()):null;
            return rows.map(({value})=>{
                const metadata=historyMetadata(value,kind);
                if(pins?pins.has(value.id):comicPinned(value.record))metadata.managed=false;
                return metadata;
            });
        },
        async putStyleImages(entries){
            if(!Array.isArray(entries)||entries.some(([id,blob])=>typeof id!=='string'||!blob||typeof blob.arrayBuffer!=='function'))throw Error('参考原图格式无效。');
            return operation('identityImages','readwrite',store=>{for(const [id,blob] of entries)store.put(blob,['style',id]);});
        },
        drop(id) {
            return operation('gallery', 'readwrite', store => dropImage(store,id));
        },
        renameImage(id,title) {
            return operation('gallery','readwrite',store=>{
                const read = store.get(id);
                read.onsuccess = () => { if (read.result) putImage(store,{...read.result,title},'put',false); };
            });
        },
        getIdentityImage(key) {
            return operation('identityImages','readonly',(store, result) => {
                const request = store.get(key);
                request.onsuccess = () => result(request.result);
            });
        },
        putIdentityImage(key, image) {
            return operation('identityImages','readwrite',store => store.put(image,key));
        },
        dropIdentityImage(key) {
            return operation('identityImages','readwrite',store => store.delete(key));
        },
        getStyleImage(id) {
            return getRecord('identityImages',['style',id]);
        },
        putStyleImage(id,image) {
            return operation('identityImages','readwrite',store=>store.put(image,['style',id]));
        },
        removeStyleImage(id) {
            return operation('identityImages','readwrite',store=>store.delete(['style',id]));
        },
        close() { pending.close();database?.then(db => db.close()).catch(() => {}); }
    };
}
