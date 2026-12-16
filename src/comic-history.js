import {comicSpec, drawComicPage, comicPageAsset, comicPageBlob} from './comics.js';
import {sourceAt} from './scene.js';
import {comicVersions,chooseComicVersion,resumeComicSource} from './comic/project.js';
import {comicTrace,findComicTrace} from './comic/trace.js';
export {comicTrace,findComicTrace};

export function createComicHistory({host,field,library,confirm,download,writeDetails,changed,insert,context,resume,busy=()=>false,beforeChange,historyFilter=()=>({})}) {
    const {document,Option,URL} = host;
    const limit = 24;
    const covers = [];
    let offset = 0, current, page = 0, loadVersion = 0, paintVersion = 0, managing = false,searchTimer,pendingFilter=false;
    const modal = () => field('comicLibrary');
    const status = text => { field('comicHistoryStatus').textContent = text; };
    function releaseCovers() {
        for (const url of covers.splice(0)) URL.revokeObjectURL(url);
    }
    function panelRange() {
        const spec = comicSpec(current.record.layout,current.record.pages,current.record);
        const start = page*spec.cells.length;
        return {spec,start,panels:current.record.panels.slice(start,start+spec.cells.length)};
    }
    let traceBox,traceBody,traceImage,traceSave,traceRestore,traceNote,traceUrl,traceFetch=0,activeTrace,displayedBlob;

    function clearTrace(){
        traceFetch++;activeTrace=undefined;displayedBlob=null;
        if(traceUrl){URL.revokeObjectURL(traceUrl);traceUrl='';}
        if(!traceBox)return;
        traceImage.hidden=true;traceImage.removeAttribute('src');traceSave.hidden=true;traceRestore.hidden=true;
        traceBody.textContent='';traceNote.textContent='';
    }

    function bindTrace(){
        const selector=field('comicHistoryPanel');
        traceBox=selector.closest?.('details');
        if(!traceBox)return;
        const summary=traceBox.querySelector('summary');
        summary.textContent='来源与版本';summary.dataset.role='workTrace';
        const add=(tag,role,label='')=>{
            const e=document.createElement(tag);e.dataset.role=role;e.textContent=label;return e;
        };
        const details=add('details','comicTracePrompts'),promptTitle=add('summary','comicTraceParams','查看出图参数与提示词');
        details.className='studio-card';
        details.append(promptTitle,field('comicHistoryParams'),field('comicHistoryPrompt'));
        traceImage=add('img','comicTraceImage');traceImage.hidden=true;
        Object.assign(traceImage.style,{maxWidth:'100%',maxHeight:'32dvh',objectFit:'contain',margin:'0 auto'});
        traceBody=add('div','comicTraceBody');traceBody.className='studio-stack';
        traceNote=add('p','comicTraceNote');traceNote.className='studio-note';traceNote.setAttribute('role','status');
        const buttons=add('div','comicTraceActions');buttons.className='studio-row studio-actions';
        traceSave=add('button','comicTraceSave','下载这格原图');
        traceRestore=add('button','comicTraceRestore','改用这一版');
        for(const b of [traceSave,traceRestore]){b.type='button';b.hidden=true;buttons.append(b);}
        for(const c of [summary,promptTitle,traceSave,traceRestore,selector,field('comicHistoryVersion')])c.style.minHeight='44px';
        traceBox.append(traceBody,traceImage,traceNote,buttons,details);
        traceBox.ontoggle=()=>{if(traceBox.open&&current&&modal().open)showMetadata();else clearTrace();};
        traceSave.onclick=()=>{
            if(!activeTrace||!displayedBlob||managing)return;
            const ext=({'image/png':'png','image/webp':'webp','image/jpeg':'jpg'})[displayedBlob.type]??'bin';
            download(displayedBlob,'comic-'+(page+1)+'-'+(activeTrace.localIndex+1)+'-'+activeTrace.label+'.'+ext);
        };
        traceRestore.onclick=()=>manage(restoreTrace);
    }

    async function restoreTrace(saved){
        const t=activeTrace;
        if(!t?.canRestore||!displayedBlob||t.version==='current'||busy()||!resume)return;
        const valid=()=>!busy()&&current===saved&&activeTrace===t&&modal().open&&traceBox.open;
        const check=()=>{
            if(!valid())throw Error('画格已切换，请重新选择版本。');
            resumeComicSource(context(),saved);
        };
        try{
            check();
            await beforeChange?.();
            check();
            const panel=saved.record.panels[t.index];
            if(panel.artNeedsUpdate)throw Error('这格有未绘制的改稿，请先处理改稿，再切版。');
            const active=await library.getComic(saved.sourceKey);
            if(active?.historyId!==saved.id)throw Error('原文下还有其他草稿，请先点「继续编辑」打开这份漫画，再回漫画库切版。');
            if(active.revision!==saved.record.revision||active.historyAt!==saved.record.historyAt)throw Error('作品已更改，请重新打开漫画库。');
            const selected=chooseComicVersion(panel,t.imageId);
            check();
            if(!await confirm('只切换第 '+(page+1)+' 页第 '+(t.localIndex+1)+' 格的原图和画面记录。保留现在的对白和其他版本，不发起生图。',
                {title:'改用这一版',accept:'确认切换'}))return;
            check();
            const blob=await library.getComicArt(t.imageId);
            if(!blob?.size)throw Error('没有找到这版原图。保留现有画格。');
            check();
            const next={...active,panels:active.panels.map((p,i)=>i===t.index?selected:p)};
            const committed=await library.commitComic(saved.sourceKey,next,active.revision,[]);
            changed?.();
            if(!valid())return;
            const selectedVersion={localIndex:t.localIndex,version:'current'};
            select({...saved,record:committed,date:committed.historyAt},true,selectedVersion);
            // Rebind list buttons and cover thumbnails to the committed revision.
            // A shortcut without list cards stays on its own work.
            if(field('comicHistoryCards').childElementCount)await refresh(selectedVersion);
            if(!modal().open||current?.id!==saved.id)return;
            status('已切换这格。未发起生图。');traceNote.textContent='已切换这格。未发起生图。';
        }catch(e){
            if(valid())traceNote.textContent='没有切换版本。'+e.message;
            throw e;
        }
    }

    function showTrace(panel,version){
        clearTrace();
        if(!traceBox?.open||!panel||!current||!modal().open)return;
        const token=traceFetch;
        let t;
        try{t=comicTrace(current,{panelId:panel.id,version},context?.());}
        catch(e){traceNote.textContent=e.message;return;}
        activeTrace=t;
        function line(name,value,fold=false){
            const title=document.createElement('strong'),message=document.createElement('p');
            title.textContent=name;message.textContent=value;
            message.style.whiteSpace='pre-wrap';message.style.overflowWrap='anywhere';message.style.fontSize='13px';
            if(fold)Object.assign(message.style,{maxHeight:'26dvh',overflow:'auto'});
            traceBody.append(title,message);
        }
        line('画格来源',t.summary+(t.canResume?'':'\n'+t.reason));
        if(t.imageId){
            const badge=v=>typeof v==='string'&&/^[a-z0-9_-]{1,120}$/i.test(v)?v.slice(-8):'未记录';
            const parent=t.parentImageId?' · 从 '+badge(t.parentImageId)+' 修改':'';
            line('原图编号',badge(t.imageId)+parent);
        }
        if(t.excerpt)line(t.handWritten?'关联原文（手写分镜）':'分镜原文',t.excerpt,true);
        else if(!t.manual)line('分镜原文','无法核对原文，未引用当前聊天的其他内容。');
        if(t.verifiedQuote)line('这格引用',t.verifiedQuote,true);
        line(t.handWritten?'手写画面':'分镜画面',t.scene||'未记录画面描述。',true);
        line('人物与参考',t.material,true);
        if(!t.imageId)return;
        if(t.version!=='current')line('原图预览','上方整页是当前版。下方只预览所选原图，继续编辑仍从当前版开始。');
        else if(panel.artNeedsUpdate)line('当前画面有改稿','这里显示的是已出图版本，未画的修改保留在编辑器里。');
        traceImage.alt='第 '+(t.page+1)+' 页第 '+(t.localIndex+1)+' 格 · '+t.label;
        void library.getComicArt(t.imageId).then(blob=>{
            if(token!==traceFetch)return;
            if(!blob?.size){traceNote.textContent='此版原图缺失，保留历史记录。';return;}
            traceUrl=URL.createObjectURL(blob);
            traceImage.onload=()=>{
                if(token!==traceFetch)return;
                displayedBlob=blob;traceImage.hidden=false;traceSave.hidden=false;
                traceRestore.hidden=!(resume&&t.canResume&&t.canRestore&&t.version!=='current');
                if(t.version!=='current'&&!t.canRestore)traceNote.textContent='缺少画面记录，可以下载原图。';
            };
            traceImage.onerror=()=>{if(token===traceFetch)traceNote.textContent='这版原图无法解码，保留历史记录。';};
            traceImage.src=traceUrl;
        }).catch(()=>{if(token===traceFetch)traceNote.textContent='未能读取此版原图，保留历史记录。';});
    }

    function showMetadata() {
        const {panels} = panelRange();
        const panel = panels[Number(field('comicHistoryPanel').value)];
        const version=field('comicHistoryVersion').value;
        field('comicHistoryParams').replaceChildren();
        const prompt = field('comicHistoryPrompt');
        const data = panel&&comicVersions(panel).find(item=>item.version===version)?.generation;
        if (!panel?.imageId) prompt.textContent = '这格还没有生成。';
        else if (!data) prompt.textContent = '这版没有保存实际生图请求。';
        else {
            writeDetails(data,field('comicHistoryParams'),prompt);
            if(data.recoveredPanel&&!data.plan){
                const prompts=Object.values(data.promptReview?.fields??{}).filter(v=>typeof v==='string');
                prompt.textContent=prompts.length?'补存时保留的审阅片段\n'+prompts.join('\n'):'补存时没有保留完整提示词。';
            }
        }
        showTrace(panel,version);
    }
    async function pageCanvas(saved,number) {
        const canvas = document.createElement('canvas');
        const spec = comicSpec(saved.record.layout,saved.record.pages,saved.record);
        await drawComicPage(host,canvas,spec,number,saved.record.panels,id=>library.getComicArt(id));
        return canvas;
    }
    function originalFloor(saved) {
        if (!context) return;
        try {
            if(saved.record.sourceRevision)return resumeComicSource(context(),saved).index??undefined;
            // Before replyRevision existed the only insertion coordinate was
            // the complete chat key, swipe and floor text.
            const [key,,,story]=JSON.parse(saved.sourceKey);
            const index=saved.record.sourceIndex??JSON.parse(key)[3];
            if(!Number.isInteger(index))return;
            const source=sourceAt(context(),index);
            if(source.key===key&&source.text===story)return index;
        }
        catch { /* Never preselect an unverified floor. */ }
    }
    function showPage(point) {
        const saved = current, number = page, version = ++paintVersion;
        const {panels,start} = panelRange();
        const populated = panels.some(panel=>panel.imageId);
        const complete = panels.every(panel=>panel.imageId);
        if(resume){
            field('comicHistoryResume').disabled=managing;
            field('comicHistoryResume').textContent='继续编辑第 '+(page+1)+' 页';
        }
        field('comicHistoryDownload').disabled = !complete;
        field('comicHistoryInsert').disabled = !complete;
        field('comicHistoryClearPage').disabled = !populated;
        field('comicHistoryPanel').replaceChildren(...panels.map((panel,i)=>new Option(
            '第 '+(start+i+1)+' 格'+(panel.imageId ? '' : ' · 未生成'),String(i))));
        field('comicHistoryPanel').value = String(point?.localIndex??Math.max(0,panels.findIndex(panel=>panel.imageId)));
        chooseVersion(point?.version);
        const target = field('comicHistoryCanvas');
        target.hidden = true;
        void pageCanvas(saved,number).then(canvas=>{
            if (!modal().open || version!==paintVersion) return;
            target.width = canvas.width;
            target.height = canvas.height;
            target.getContext('2d').drawImage(canvas,0,0);
            target.hidden = false;
        }).catch(error=>{ if (modal().open && version===paintVersion) status('读取漫画页失败 · '+error.message); });
    }
    function chooseVersion(version='current') {
        const panel = panelRange().panels[Number(field('comicHistoryPanel').value)];
        const versions=panel?comicVersions(panel):[];
        const control=field('comicHistoryVersion');
        control.replaceChildren(...versions.map(item=>new Option(item.label,item.version)));
        if(!versions.length)control.replaceChildren(new Option('未生成','current'));
        control.value = versions.some(v=>v.version===version)?version:'current';
        field('comicHistoryVersionLabel').hidden = versions.length<2;
        showMetadata();
    }
    function select(item,keepPage,point) {
        clearTrace();
        current = item;
        field('comicHistoryDetail').hidden = !item;
        field('comicFavorite').disabled=!item || managing;
        field('comicFavorite').textContent=item?.record?.favorite?'取消收藏':'收藏';
        if (!item) return;
        const {record} = item;
        const spec = comicSpec(record.layout,record.pages,record);
        if (!keepPage) page = Math.max(0,Math.floor(record.panels.findIndex(panel=>panel.imageId)/spec.cells.length));
        field('comicHistoryPage').replaceChildren(...Array.from({length:record.pages},(_,i)=>
            new Option('第 '+(i+1)+' 页',String(i))));
        field('comicHistoryPage').value = String(page);
        field('comicHistoryName').value = record.title ?? '';
        showPage(point);
    }
    function locateTrace(t,guard,expand){
        if(guard!==loadVersion||managing||busy())return;
        offset=0;
        if(!modal().open)modal().showModal();
        field('comicHistoryCards').replaceChildren();
        releaseCovers();
        field('comicHistoryPrev').hidden=true;field('comicHistoryNext').hidden=true;
        page=t.page;if(traceBox)traceBox.open=expand;
        select(t.saved,true,t);
        status('已定位画格。返回列表可查看其他漫画。');
        (expand?traceBox:field('comicHistoryDetail'))?.scrollIntoView?.({block:'start'});
        return t;
    }
    async function openImage(imageId,historyId){
        if(managing||busy())throw Error('请等待当前操作完成。');
        const guard=++loadVersion;
        return locateTrace(await findComicTrace(library,imageId,context?.(),historyId),guard,true);
    }
    async function openWork(historyId,panelId){
        if(managing||busy())throw Error('请等待当前操作完成。');
        const guard=++loadVersion;
        const saved=await library.getComicHistory(historyId);
        if(!saved||saved.id!==historyId||!saved.record?.panels?.length)throw Error('这份漫画已移除，请刷新作品库。');
        const p=saved.record.panels;
        const id=panelId??p.find(v=>!v.imageId||v.artNeedsUpdate)?.id??p.find(v=>v.id===saved.record.cursorId)?.id??p[0].id;
        const trace=comicTrace(saved,{panelId:id},context?.());
        return locateTrace(trace,guard,false);
    }
    async function refresh(point) {
        const request = ++loadVersion;
        status('读取漫画库…');
        try {
            const {rows,more} = await library.listHistory('comic',offset,limit,historyFilter());
            if (!modal().open || request!==loadVersion) return;
            if (!rows.length && offset) { offset=Math.max(0,offset-limit); return refresh(); }
            const buttons = rows.map(item=>{
                const button = document.createElement('button');
                button.type = 'button';
                const thumb = document.createElement('img');
                thumb.alt = '';
                const label = document.createElement('span'), {record} = item;
                const count = record.panels.filter(panel=>panel.imageId).length;
                if(!count)thumb.hidden=true;
                label.textContent = (count?'':'分镜草稿 · ')+(record.title || '未命名漫画')+' · '+count+'/'+record.panels.length+' 格';
                button.title = item.date ? new Date(item.date).toLocaleString() : '旧版作品';
                button.append(thumb,label);
                button.onclick = () => {
                    if (managing) return;
                    select(item,false);
                    field('comicHistoryDetail').scrollIntoView({block:'start'});
                };
                const first = record.panels.find(panel=>panel.imageId);
                if (first) void library.getComicArt(first.imageId).then(blob=>{
                    if (!blob || !modal().open || request!==loadVersion) return;
                    const url = URL.createObjectURL(blob);
                    covers.push(url);
                    thumb.src = url;
                }).catch(()=>{});
                return button;
            });
            releaseCovers();
            field('comicHistoryCards').replaceChildren(...buttons);
            field('comicHistoryPrev').hidden = !offset;
            field('comicHistoryNext').hidden = !more;
            status(rows.length ? '点作品可阅读或继续编辑' : '还没有漫画或分镜。');
            const keep = rows.find(item=>item.id===current?.id);
            select(keep ?? rows[0],!!keep,keep?point:undefined);
        } catch (error) {
            if (modal().open && request===loadVersion) status('无法打开漫画库 · '+error.message);
        }
    }
    async function manage(action) {
        if (!current || managing) return;
        if(resume)field('comicHistoryResume').disabled=true;
        managing = true;
        field('comicFavorite').disabled=true;
        try { await action(current); }
        catch(error) { if (modal().open) status(error.message); }
        finally {
            managing = false;if(resume)field('comicHistoryResume').disabled=!current;field('comicFavorite').disabled=!current;
            if(pendingFilter){pendingFilter=false;offset=0;if(modal().open)void refresh();}
        }
    }
    function bind() {
        bindTrace();
        field('closeComicLibrary').onclick = () => modal().close();
        field('openComicLibrary').onclick = () => {
            offset=0;
            modal().showModal();
            void refresh();
        };
        modal().addEventListener('close',()=>{
            clearTimeout(searchTimer);
            pendingFilter=false;
            loadVersion++; paintVersion++;
            current=undefined;clearTrace();if(traceBox)traceBox.open=false;
            field('comicHistoryCards').replaceChildren();
            field('comicHistoryCanvas').width=0;
            releaseCovers();
        });
        field('comicHistoryPrev').onclick = () => { if (!managing) { offset=Math.max(0,offset-limit); void refresh(); } };
        field('comicHistoryNext').onclick = () => { if (!managing) { offset+=limit; void refresh(); } };
        const filterChanged=()=>{if(managing){pendingFilter=true;return;}clearTimeout(searchTimer);offset=0;void refresh();};
        for(const name of ['comicHistoryScope','comicHistorySearch','comicHistoryFavorites'])field(name).onchange=filterChanged;
        field('comicHistorySearch').oninput=()=>{
            clearTimeout(searchTimer);searchTimer=setTimeout(()=>{if(modal().open)filterChanged();},180);
        };
        field('comicFavorite').onclick=()=>manage(async saved=>{
            const favorite=!saved.record.favorite;
            await library.setFavorite('comic',saved.id,favorite);
            changed?.();await refresh();
            if(modal().open)status(favorite?'已收藏这部漫画。':'已取消收藏。');
        });
        field('comicHistoryPage').onchange = () => { page=Number(field('comicHistoryPage').value); showPage(); };
        field('comicHistoryPanel').onchange = ()=>chooseVersion();
        field('comicHistoryVersion').onchange = showMetadata;
        field('comicHistoryBack').onclick = () => {
            const cards=field('comicHistoryCards');
            if(!cards.childElementCount&&!managing)void refresh();
            cards.scrollIntoView({block:'start'});
        };
        if(resume)field('comicHistoryResume').onclick=()=>manage(saved=>{
            const number=page,panel=Number(field('comicHistoryPanel').value);
            return resume(saved,number,panel,()=>modal().open&&current===saved&&page===number&&Number(field('comicHistoryPanel').value)===panel);
        });
        field('comicHistoryDownload').onclick = () => manage(async saved=>{
            const number = page;
            const spec=comicSpec(saved.record.layout,saved.record.pages,saved.record);
            const blob=await comicPageBlob(host,spec,number,saved.record.panels,id=>library.getComicArt(id),true);
            const title = (saved.record.title || 'AVS-comic').replace(/[\\/:*?"<>|]/g,'_');
            download(blob,title+'-第'+(number+1)+'页.png');
        });
        field('comicHistoryInsert').onclick = () => manage(saved=>{
            const number=page, label=(saved.record.title || '漫画')+' · 第 '+(number+1)+' 页';
            const spec=comicSpec(saved.record.layout,saved.record.pages,saved.record);
            insert({label,asset:comicPageAsset(saved.record,number,saved.id),floor:originalFloor(saved),
                load:()=>comicPageBlob(host,spec,number,saved.record.panels,id=>library.getComicArt(id),true)});
        });
        field('comicHistoryRename').onsubmit = event => {
            event.preventDefault();
            void manage(async saved=>{
                const name = field('comicHistoryName').value.trim();
                if (!name) throw Error('请输入漫画名称。');
                await library.renameComic(saved.id,name);
                changed();
                await refresh();
            });
        };
        field('comicHistoryClearPage').onclick = () => manage(async saved=>{
            const number = page, {spec} = panelRange();
            if (!await confirm('删除第 '+(number+1)+' 页现有画格及其出图记录？',
                {title:'删除本页画格',accept:'删除',danger:true})) return;
            await library.clearComicPage(saved.id,number,spec.cells.length);
            changed();
            await refresh();
        });
        field('comicHistoryDelete').onclick = () => manage(async saved=>{
            if (!await confirm(saved.record.keepDraft?'删除这份分镜草稿、所有画格和出图记录？':'删除这部漫画的全部已生成画格及其出图记录？',
                {title:'删除漫画',accept:'删除',danger:true})) return;
            await library.dropComic(saved.id);
            changed();
            await refresh();
        });
    }
    return {bind,refresh,openWork,openImage,close() { clearTrace();loadVersion++;clearTimeout(searchTimer);if (modal()?.open) modal().close(); releaseCovers(); }};
}
