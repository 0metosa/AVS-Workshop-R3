import {comicRecoveryControls,attachComicResult} from './comic/recovery.js';
import {createComicBoard} from './comic/board.js';
import {comicIndex,describeComicSource,describeComicLayout,drawingRevision,revisionArchive} from './comic/project.js';
import {reconcileBlocking} from './comic/continuity.js';
import {createLetterControls} from './comic/letter-controls.js';
import {comicSpec, comicSourceKey, comicFingerprint, drawComicPage, comicPageBlob, comicPageAsset, comicLettering, COMIC_MAX_TEXTS, COMIC_TEXT_TYPES, COMIC_TEXT_ANCHORS} from './comics.js';
import {MANGA_STYLES,MANGA_FLOWS} from './manga-lettering.js';

const needsComicScan = panel => panel.imageId && panel.letters.some(letter=>letter.anchor!=='margin' && letter.text.trim());
const workGeneration = record => record.generationBaseline ?? record.panels.find(panel=>panel.imageId && panel.generation?.model)?.generation;

function generationBaseline(generation) {
    if (!generation?.model) return;
    const {model,imageProvider,imageProtocol,requestStyle,referenceSettings,referenceImageHash,referenceUsage,referenceTransport,styleReferenceMode,draw,
        nativeOptions,naiModel,naiReference,naiAdvanced,naiAdjustment,naiParameterDecision,naiParameterBaseDraw,naiParameterBinding,naiRelayTransport,naiRelayPayload,otherSize,otherReply,comfyWorkflow,comfyPromptMode,
        preparedVibes,vibeSnapshot,vibeReferences,scope,cardKey}=generation;
    return {model,imageProvider,imageProtocol,requestStyle,referenceSettings,referenceImageHash,referenceUsage,referenceTransport,styleReferenceMode,draw,
        nativeOptions,naiModel,naiReference,naiAdvanced,naiAdjustment,naiParameterDecision,naiParameterBaseDraw,naiParameterBinding,naiRelayTransport,naiRelayPayload,otherSize,otherReply,comfyWorkflow,comfyPromptMode,
        preparedVibes,vibeSnapshot,vibeReferences,scope,cardKey};
}

function sourceScope(source,fallback) {
    if(typeof fallback==='string' && fallback)return fallback;
    try {
        const key=JSON.parse(source.key);
        if(Array.isArray(key) && key.length>=5)return JSON.stringify(key.slice(0,3));
    }catch{}
    return '';
}

export function createComicView({host,field,library,card=()=>null,isActive,busy,sceneSelection,matches,requestPlan,renderImage,
    generationOptions,prepareImage,reviewImages,scanArt,autoScan,run,stage,status,confirm,uniqueId,download,insert,openRevision,
    currentComicCard=()=>null,readComicConnection,fetchComicOriginal,
    recoverPhase=(_signal,{attempt})=>attempt()}) {
    const {document,Option} = host;
    let session, readVersion = 0, paintVersion = 0, readerClose;
    const selected = target => target?.record?.panels.find(panel => panel.id === target.panel);
    const specOf = record => comicSpec(record.layout,record.pages,record);
    const paneActive = target => isActive() && target === session;
    const readImage = (target,id) => target.pending.get(id) ?? library.getComicArt(id);
    const sourceSelected = target => {
        try { return !target.stale && target.card===card() && matches(target.source) && comicSourceKey(sceneSelection())===target.key; }
        catch { return false; }
    };
    const rangeFor = target => {
        const columns = specOf(target.record).cells.length;
        const start = target.page*columns;
        return {start,end:start+columns};
    };

    let resumePoint;
    const board=createComicBoard({host,field,busy,current:()=>session,select(target,index){
        Object.assign(target,comicIndex(target.record,target.record.panels[index].id));render(target);
    },save,status});
    function estimate(){
        const node=field('comicEstimate');
        if(!node)return;
        for(const choice of field('comicLayout').closest?.('section')?.querySelectorAll('[data-layout-choice]')??[])
            choice.setAttribute('aria-pressed',String(choice.dataset.layoutChoice===field('comicLayout').value));
        try{
            node.textContent=describeComicLayout(field('comicLayout').value,field('comicPages').value,
                {readingDirection:field('comicReading')?.value,manual:field('comicManual')?.checked});
            if(session?.record&&(session.record.layout!==field('comicLayout').value||session.record.pages!==Number(field('comicPages').value)))
                node.textContent+=' 新版式将在重新分镜后生效，现有画格不变。';
        }catch(error){node.textContent=error.message;}
    }
    const recovery=comicRecoveryControls({field,document,library,session:()=>session,ownerCard:currentComicCard,matches:sourceSelected,
        download,confirm,run,status,connection:readComicConnection,fetchOriginal:fetchComicOriginal,render,specOf,
        reconcile:reconcileBlocking,baseline:generationBaseline,busy});
    function availability() {
        board.availability();
        const current = selected(session), locked = busy();
        const record = session?.record;
        field('comicApplyLetterStyle').hidden=!record;
        field('comicPlan').disabled = locked || !session || session.loading || !!session.stale || !!session.rescue;
        if (!record || !current) return;
        const {start,end} = rangeFor(session), index = record.panels.indexOf(current);
        const pageIncomplete=record.panels.slice(start,end).some(panel=>!panel.imageId);
        for (const [name,inactive] of Object.entries({
            comicGenerate:!session.rescue&&record.panels.every(panel => panel.imageId&&!panel.artNeedsUpdate),
            comicSingle:!!session.rescue, comicUndo:!!session.rescue||!current.previousImageId,
            comicEarlier:index <= start,comicLater:index >= end-1,
            comicPreviousPage:session.page<=0,comicNextPage:session.page>=record.pages-1,
            comicAddLetter:current.letters.length >= COMIC_MAX_TEXTS,
            comicScan:!record.panels.slice(start,end).some(needsComicScan),
            comicExport:pageIncomplete,
            ...(insert && {comicInsert:pageIncomplete})
        })) field(name).disabled = locked || inactive;
    }

    const letterControls=createLetterControls({document,field,busy,status,session:()=>session,active:paneActive,
        edit:editLetter,select:(target,id)=>{target.panel=id;render(target);},repaint:paint});
    async function paint(target) {
        if (!paneActive(target) || !target.record) return;
        const version = ++paintVersion;
        const page = target.page;
        target.hitMap=[];
        const canvas = document.createElement('canvas');
        try {
            const hitMap=await drawComicPage(host,canvas,specOf(target.record),page,target.record.panels,id=>readImage(target,id));
            if (version !== paintVersion || !paneActive(target)) return;
            const displayed = field('comicCanvas');displayed.hidden=false;
            displayed.width = canvas.width;
            displayed.height = canvas.height;
            displayed.getContext('2d')?.drawImage(canvas,0,0);
            target.hitMap=hitMap;
            target.paintPage=page;target.paintRecord=target.record;letterControls.refresh(target);
            const warnings=[...new Set(hitMap.flatMap(hit=>hit.rows.map(row=>row.warning).filter(Boolean)))];
            if(warnings.length)field('comicWorkStatus').textContent+=' · '+warnings.join('；');
        } catch(error) {
            if (version === paintVersion && paneActive(target)){
                target.hitMap=[];field('comicCanvas').hidden=true;
                field('comicWorkStatus').textContent='预览失败 · '+error.message;
            }
        }
    }

    function rowsForLetters(target,panel) {
        const rows = field('comicLetters');
        rows.replaceChildren(...panel.letters.map((entry,index) => {
            const row = document.createElement('fieldset'), label = document.createElement('legend');
            row.className = 'studio-card studio-grid';
            let anchor;
            label.textContent = '文字 ' + (index+1);
            row.append(label);
            for (const [key,choices,name] of [['type',COMIC_TEXT_TYPES,'类型'],['anchor',COMIC_TEXT_ANCHORS,'落字偏好']]) {
                const wrapper = document.createElement('label'), control = document.createElement('select');
                wrapper.textContent = name;
                control.replaceChildren(...Object.entries(choices).map(([id,title])=>new Option(title,id)));
                control.value = entry[key];
                control.dataset.lock = ''; control.disabled = busy();
                if(key==='anchor')anchor=control;
                control.onchange = () => editLetter(target,panel.id,index,{[key]:control.value,...(key==='anchor'?{position:undefined}:{})});
                wrapper.append(control); row.append(wrapper);
            }
            const input = document.createElement('textarea'), remove = document.createElement('button');
            input.rows = 3; input.maxLength = 1000; input.value = entry.text;
            input.setAttribute('aria-label','漫画文字内容');
            input.dataset.lock = ''; input.disabled = busy();
            input.onchange = () => editLetter(target,panel.id,index,{text:input.value});
            remove.type = 'button'; remove.textContent = '移除此条';
            remove.dataset.lock = ''; remove.disabled = busy();
            remove.onclick = () => void editPanel(target,panel.id,row => ({...row,letters:row.letters.filter((_,i)=>i!==index)}),true);
            row.append(input,remove);
            const advanced=document.createElement('details'),summary=document.createElement('summary');summary.textContent='气泡、说话者与精确位置';advanced.append(summary);
            for(const [key,title,choices] of [['style','样式',MANGA_STYLES],['flow','文字方向',MANGA_FLOWS]]){
                const label=document.createElement('label'),select=document.createElement('select');label.textContent=title;
                select.replaceChildren(...Object.entries(choices).map(([id,text])=>new Option(text,id)));select.value=entry[key]??'auto';
                select.dataset.lock='';select.disabled=busy();select.onchange=()=>editLetter(target,panel.id,index,{[key]:select.value});label.append(select);advanced.append(label);
            }
            const speakerLabel=document.createElement('label'),speaker=document.createElement('select');speakerLabel.textContent='说话者／声源';
            const people=panel.scene.characters??[];
            speaker.replaceChildren(new Option('旁白／未确认',''),...people.map(p=>new Option(p.label||p.id,p.id)));
            if(entry.speaker&&!people.some(p=>p.id===entry.speaker))speaker.append(new Option(entry.speaker,entry.speaker));
            speaker.value=entry.speaker??'';speaker.dataset.lock='';speaker.disabled=busy();speaker.onchange=()=>editLetter(target,panel.id,index,{speaker:speaker.value});speakerLabel.append(speaker);advanced.append(speakerLabel);
            for(const [key,title,min,max,step,defaultValue] of [['scale','字号倍率',.6,2.5,.1,1],['rotation','旋转角度',-75,75,1,0]]){
                const label=document.createElement('label'),control=document.createElement('input');label.textContent=title;control.type='number';
                control.dataset.lock='';Object.assign(control,{min,max,step,value:entry[key]??defaultValue,disabled:busy()});control.onchange=()=>editLetter(target,panel.id,index,{[key]:Number(control.value)});label.append(control);advanced.append(label);
            }
            letterControls.mount({target,panel,index,entry,advanced,anchor});row.append(advanced);
            return row;
        }));
    }

    function render(target,updateEditor=true) {
        if (!paneActive(target)) return;
        const record = target.record, current = selected(target);
        field('comicEditor').hidden = !record || !current;
        if (!record || !current) { estimate();availability();return; }
        const done = record.panels.filter(panel=>panel.imageId).length;
        const left = record.panels.filter(p=>!p.imageId||p.artNeedsUpdate).length;
        field('comicTitle').textContent = record.title || '漫画分镜';
        if(field('comicAdaptation'))field('comicAdaptation').textContent=record.adaptation??'';
        const size=specOf(record).cells.length;
        board.render(target,size);
        const gap=record.panels.findIndex(p=>!p.imageId||p.artNeedsUpdate);
        if(field('comicFirstGap')){
            field('comicFirstGap').hidden=gap<0;
            if(gap>=0)field('comicFirstGap').textContent='待画 · '+(Math.floor(gap/size)+1)+' 页 '+(gap%size+1)+' 格';
        }
        field('comicWorkStatus').textContent = '已画 ' + done + ' / ' + record.panels.length + ' 格'
            + (record.panels.some(p=>p.artNeedsUpdate)?' · 有画面要求已修改，待确认重画':'')+(target.unsaved ? ' · 本次修改暂存在当前工坊' : '');
        field('comicGenerate').textContent = done ? '审阅待画 '+left+' 格' : '审阅 '+left+' 格';
        field('comicGenerate').hidden = !left;
        recovery.paint(target);
        field('comicSingle').textContent = current.imageId ? '重画这格' : '生成这格';
        if (openRevision) {
            field('comicRepeat').hidden = !current.generation?.requestPlan?.base;
            field('comicAiRevision').hidden = !(current.generation?.requestPlan?.shot ?? current.scene?.shot);
        }
        field('comicUndo').hidden = !current.previousImageId;
        field('comicPage').replaceChildren(...Array.from({length:record.pages},(_,i)=>new Option('第 '+(i+1)+' 页',String(i))));
        field('comicPage').value = String(target.page);
        const {start,end} = rangeFor(target);
        field('comicPanel').replaceChildren(...record.panels.slice(start,end).map((panel,i) =>
            new Option('第 '+(start+i+1)+' 格'+(panel.imageId ? ' · 已画' : ''),panel.id)));
        field('comicPanel').value = target.panel;
        field('comicQuote').textContent = current.scene.sourceQuote ?? '';
        if (updateEditor) {
            if(field('comicReading'))field('comicReading').value=record.readingDirection??'ltr';
            if(field('comicFlow'))field('comicFlow').value=record.letterFlow??'horizontal';
            if(field('comicLetterStyle'))field('comicLetterStyle').value=record.letteringStyle??'subtitle';
            field('comicScene').value = current.scene.base;
            field('comicFraming').value = current.scene.shot.framing;
            if(field('comicBeat'))field('comicBeat').value=current.beat??'';
            if(field('comicContinuity'))field('comicContinuity').value=current.continuity??'';
            rowsForLetters(target,current);
            estimate();
        }
        availability();
        void paint(target);
    }

    async function refresh(reopen = false) {
        if (!isActive()) return;
        const request = ++readVersion;
        let source;
        try {
            source = sceneSelection();
            if (source.index === null&&!source.manualComic) throw Error('请到「绘图」选择 AI 楼层或正文片段，或主动开启手动编写各格提示词。');
        } catch(error) {
            session = null;
            field('comicSource').textContent = error.message;
            if(field('comicExcerpt'))field('comicExcerpt').textContent='';
            if(field('comicFocus'))field('comicFocus').value='';
            if(field('comicRangeDetails'))field('comicRangeDetails').hidden=true;
            field('comicEditor').hidden = true;
            availability();
            return;
        }
        const key = comicSourceKey(source);
        if(field('comicPickPassage'))field('comicPickPassage').hidden=!!source.manualComic;
        if(field('comicClearPassage'))field('comicClearPassage').hidden=!source.passage;
        if(field('comicRangeDetails'))field('comicRangeDetails').hidden=!!source.manualComic;
        if(field('comicExcerpt'))field('comicExcerpt').textContent=source.selectedText??source.visualText??'';
        field('comicSource').textContent=describeComicSource(source);
        if(session?.key===key && session.card===card() && session.source.replyRevision===source.replyRevision &&
                !(reopen && session.conflict) && !session.loading && !resumePoint){
            render(session,false);return;
        }
        const target = {key,source,card:card(),record:null,revision:0,pending:new Map(),write:Promise.resolve(),page:0,panel:'',loading:true};
        if(field('comicFocus'))field('comicFocus').value='';
        session = target;
        field('comicEditor').hidden = true;
        availability();
        try {
            const stored = await library.getComic(key);
            if (request !== readVersion || !paneActive(target)) return;
            if (stored) {
                if((target.card&&stored.cardKey&&stored.cardKey!==target.card)||
                    (stored.sourceRevision&&stored.sourceRevision!==source.replyRevision)){
                    target.stale=true;
                    field('comicSource').textContent='原稿属于其他角色卡或回复版本，请切回原版本再编辑。';
                    return;
                }
                target.record = stored;
                target.revision = stored.revision;
                const point=resumePoint?.historyId===stored.historyId?resumePoint:null;
                resumePoint=undefined;
                const gap=stored.keepDraft?stored.panels.find(p=>!p.imageId||p.artNeedsUpdate):null;
                Object.assign(target,comicIndex(stored,point?point.panel:(gap?.id??stored.cursorId),point?.page));
                if(field('comicFocus'))field('comicFocus').value=stored.brief??'';
                field('comicLayout').value = stored.layout;
                field('comicPages').value = String(stored.pages);
                if(field('comicManual')?.checked&&stored.panels.every(p=>p.scene.userDirected)){
                    const inputs=field('comicManualInputs')?.querySelectorAll?.('textarea');
                    if(inputs&&inputs.length===stored.panels.length&&![...inputs].some(n=>n.value))
                        [...inputs].forEach((input,i)=>{input.value=stored.panels[i].scene.base;});
                }
                await recovery.inspect(target);
            }
        } catch {
            if (request === readVersion && paneActive(target)) status('漫画本机存储暂不可用。本次生成的页面仍可下载。','warning');
        } finally {
            target.loading = false;
            if (request === readVersion) render(target);
        }
    }

    function save(target,update,images=[],updateEditor=true) {
        const advance = async () => {
            if(target.rescue)throw Error('请先处理待保存画格，未修改分镜。');
            if (target.stale||target.card!==card()||!matches(target.source)) throw Error('回复已变更，请重新打开漫画。');
            const next = {...update(target.record),cursorId:target.panel};
            for (const [id,blob] of images) target.pending.set(id,blob);
            if (!target.conflict) {
                try {
                    target.record = await library.commitComic(target.key,next,target.revision,target.pending);
                    target.revision = target.record.revision;
                    target.pending.clear();
                    target.unsaved = false;
                    render(target,updateEditor);
                    return;
                } catch(error) {
                    target.conflict = !!error.comicConflict;
                    if (target.conflict) status(error.message,'warning');
                }
            }
            target.record = next;
            target.unsaved = true;
            const retain = new Set(next.panels.flatMap(panel=>[panel.imageId,panel.previousImageId,...(panel.priorVersions??[]).map(v=>v.imageId)]));
            for (const id of target.pending.keys()) if (!retain.has(id)) target.pending.delete(id);
            render(target,updateEditor);
        };
        const write = target.write.then(advance);
        target.write = write.catch(error=>status(error.message,'warning'));
        return write;
    }

    function editPanel(target,id,edit,updateEditor=false) {
        return save(target,record=>({...record,panels:record.panels.map(panel=>{
            if(panel.id!==id)return panel;
            const updated=edit(panel);
            if(!updated?.scene||panel.imageId!==updated.imageId)return updated;
            const scene=retainSceneStructure(panel.scene,updated.scene),dirty=panel.imageId&&updated.imageId===panel.imageId&&(JSON.stringify(scene)!==JSON.stringify(panel.scene)||updated.continuity!==panel.continuity||JSON.stringify(panel.blocking)!==JSON.stringify(updated.blocking));
            return {...updated,scene,...(dirty?{artNeedsUpdate:true}:{})};
        })}),[],updateEditor)
            .catch(()=>{});
    }
    function editLetter(target,id,index,changes) {
        return editPanel(target,id,panel=>({...panel,
            letters:comicLettering(panel.letters.map((letter,i)=>i===index ? {...letter,...changes} : letter))}));
    }

    async function createPlan(signal) {
        const target = session;
        if (!target || target.loading||target.stale) throw Error('请先选择漫画的有效正文来源。');
        board.requireApplied(target);
        if(target.rescue)throw Error('请先处理本漫画未完成的画格。');
        await target.write;
        const spec = comicSpec(field('comicLayout').value,field('comicPages').value,{
            readingDirection:field('comicReading')?.value??'rtl',letterFlow:field('comicFlow')?.value??'vertical',letteringStyle:field('comicLetterStyle')?.value??'manga'});
        if(target.unsaved||target.pending.size)throw Error('当前分镜尚未保存，暂不能替换。');
        if (target.record &&
            !await confirm('将根据当前选段另做 '+spec.count+' 格分镜。原分镜保留在漫画库。',{title:'重新规划漫画',accept:'重新规划'})) return;
        const source = sceneSelection();
        if (!sourceSelected(target)||comicSourceKey(source) !== target.key) throw Error('正文已变更，请重新选择。');
        const prior=target.record, valid=()=>target===session && target.record===prior && sourceSelected(target);
        const finish=async next=>{
            if (!valid()) throw Error('漫画来源已切换，请重新选择。');
            const record = await recoverPhase(next,{attempt:()=>requestPlan(source,spec,next),retry:finish,valid,label:'重试提取漫画分镜'});
            next.throwIfAborted();
            if (!valid()) throw Error('漫画来源已切换，请重新选择。');
            if(record.panels?.length!==spec.count||record.pages!==spec.pages||record.layout!==spec.layout)
                throw Error('返回的页数或格数与选择不符，已保留原分镜。请调整原文范围或版式。');
            target.page = 0;
            target.panel = record.panels[0].id;
            await save(target,()=>({...record,historyId:uniqueId(),sourceIndex:source.index,sourceRevision:source.replyRevision,keepDraft:true,
                ...(target.card?{cardKey:target.card}:{}),brief:source.focus??'',
                scope:sourceScope(source,record.scope),retentionManaged:true}));
            if (!target.unsaved) status('分镜已就绪，确认后开始出图。','success');
        };
        return finish(signal);
    }

    async function drawPanels(signal,single,{revised,original,panelId}={}) {
        const target = session;
        if (!target?.record) throw Error('请先生成分镜草稿。');
        board.requireApplied(target);
        await target.write;
        if(target.rescue)throw Error('请先处理待保存画格，未新增生成。');
        if(library.comicRecovery&&(target.unsaved||target.conflict))throw Error('分镜尚未保存，请先保存并核对分镜。');
        const record = target.record, spec = specOf(record);
        const indices = single ? [record.panels.findIndex(panel=>panel.id===(panelId ?? target.panel))] :
            record.panels.flatMap((panel,index)=>panel.imageId&&!panel.artNeedsUpdate ? [] : [index]);
        if (!indices.length || indices[0]<0) return;
        if (!sourceSelected(target)) throw Error('原楼层已变更，请重新选择。');
        const baseline=workGeneration(record);
        const panelHistory=single ? record.panels[indices[0]].generation : undefined;
        const frozenOptions=original ?? (panelHistory?.model ? panelHistory : baseline);
        const options = await generationOptions(frozenOptions,signal,target.source,{parameterReplay:!!original || !!panelHistory?.model});
        signal.throwIfAborted();
        if (!sourceSelected(target)) throw Error('原楼层已变更，请重新选择。');
        if (target!==session || record!==target.record) throw Error('原分镜已变更，请重新选择。');
        const preparedPanels=new Map(),reviewEntries=[];
        if(prepareImage&&reviewImages){
            for(const index of indices){
                const panel=record.panels[index],scene=revised??original?.requestPlan??panel.scene,pending={original,nativePromptReview:!revised&&!panel.artNeedsUpdate?(original?.promptReview??panel.generation?.promptReview):undefined};
                stage('准备第 '+(index+1)+' 格提示词 · 尚未生图',reviewEntries.length,indices.length);
                const prepared=await prepareImage(reconcileBlocking(panel,scene),spec.cells[index%spec.cells.length],index,options,signal,pending);
                preparedPanels.set(index,pending);reviewEntries.push({...prepared,label:'第 '+(Math.floor(index/spec.cells.length)+1)+' 页第 '+(index%spec.cells.length+1)+' 格'});
            }
            await reviewImages(reviewEntries,signal,()=>target===session&&record===target.record&&sourceSelected(target));
        }
        const lettersAutomatically = autoScan();
        let position=0, expected=target.record, pending;
        const valid=()=>target===session && expected===target.record && sourceSelected(target);
        const finish=async (next,task)=>{
            while (position<indices.length) {
                const index=indices[position];
                next.throwIfAborted();
                if (!sourceSelected(target)) throw Error('原楼层已变更，其余画格已停止。');
                if (!valid()) throw Error('原分镜已变更，其余画格已停止。');
                const panel = record.panels[index];
                const scene = revised ?? original?.requestPlan ?? panel.scene;
                stage(task ? '取回第 '+(index+1)+' 格' : '生成第 '+(index+1)+' 格',position,indices.length);
                pending ??= preparedPanels.get(index)??{original};
                pending.task=task;
                const rendered=reconcileBlocking(panel,scene),store=library.comicRecovery;
                if(store)pending.delivery={...recovery.args(target,index),store,task,valid};
                try{
                    const {blob,generation,ticket}=await recoverPhase(next,{valid,retry:finish,label:'按已有分镜重试第 '+(index+1)+' 格',
                        attempt:()=>renderImage(rendered,spec.cells[index%spec.cells.length],index,options,next,pending)});
                    if (!sourceSelected(target)) throw Error('原楼层已变更，回图未写入其他楼层。');
                    if (!valid()) throw Error('原分镜已变更，回图未写入其他画格。');
                    if(ticket){
                        stage('保存第 '+(index+1)+' 格原图',position,indices.length);
                        const result=await store.finish(pending.delivery,ticket,rendered,generation);
                        recovery.accept(target,result);render(target,!!revised);
                    }else {
                        const id=uniqueId();
                        await save(target,current=>({...current,
                            scope:current.scope || generation.scope || sourceScope(target.source),
                            cardKey:current.cardKey || generation.cardKey,retentionManaged:true,
                            generationBaseline:current.generationBaseline ?? generationBaseline(baseline ?? generation),
                            panels:current.panels.map(cell=>cell.id===panel.id ? attachComicResult(cell,rendered,id,generation) : cell)}),[[id,blob]],!!revised);
                    }
                }catch(error){
                    if(valid()&&store){
                        const ticket=await recovery.inspect(target);
                        if(ticket&&valid()){
                            target.page=Math.floor(index/spec.cells.length);target.panel=panel.id;render(target);
                            if(ticket.state==='ready')throw Error(ticket.volatile?'本机空间不足，原图仅当前页可取。请先下载再补存。':'画格已回图，请点「只补保存」。其余画格已暂停。');
                        }
                    }
                    throw error;
                }
                expected=target.record;
                position++;
                pending=undefined;
                task=undefined;
                next.throwIfAborted();
            }
            const pages = new Set(indices.map(index=>Math.floor(index/spec.cells.length)));
            const scanErrors = [];
            if (lettersAutomatically) {
                for (const page of pages) {
                    try { await scanPage(target,page,next); }
                    catch(error) {
                        next.throwIfAborted();
                        scanErrors.push('第 '+(page+1)+' 页 · '+error.message);
                        break;
                    }
                }
            }
            status('已完成 '+indices.length+' 格。'+(target.unsaved ? '本次修改暂存在当前工坊，可下载已完成页面。' : '')+
                (scanErrors.length ? ' 自动落字暂不可用，未识别的画格暂用格外留白。'+scanErrors.join(' · ') : ''),
                scanErrors.length?'warning':'success');
        };
        return finish(signal);
    }

    function revisePanel(manual) {
        const target=session, panel=selected(target);
        if (!panel) return;
        const original=panel.generation?.requestPlan?.base ? panel.generation : undefined;
        const frozen=original ?? (panel.generation?.model ? panel.generation : workGeneration(target.record));
        const valid=()=>session===target && sourceSelected(target) && target.record.panels.includes(panel);
        try {
            openRevision({plan:panel.artNeedsUpdate?panel.scene:(original?.requestPlan ?? panel.scene),manual,kind:'comic',valid,
                ...(frozen ? {useOriginalStyle:true,artistString:frozen.requestStyle?.artist,imageProtocol:frozen.imageProtocol} : {}),
                label:'第 '+(target.record.panels.indexOf(panel)+1)+' 格',submit:(revised,signal)=>{
                    if (!valid()) throw Error('原画格已切换，请重新选择。');
                    return drawPanels(signal,true,{revised,original,panelId:panel.id});
                }});
        } catch(error) { status(error.message,'warning'); }
    }

    async function scanPage(target,page,signal,force=false) {
        await target.write;
        const cellCount = specOf(target.record).cells.length;
        const panels = target.record.panels.slice(page*cellCount,(page+1)*cellCount)
            .filter(panel=>needsComicScan(panel) && (force || panel.letterAreas===undefined));
        if (!panels.length) return;
        stage('识别第 '+(page+1)+' 页的脸部、道具和落字区');
        const blobs = await Promise.all(panels.map(panel=>readImage(target,panel.imageId)));
        if (blobs.some(blob=>!blob)) throw Error('无法读取部分画格。');
        const regions = await scanArt(blobs,signal,panels.map(panel=>({characters:panel.scene.characters.map(role=>({id:role.id,name:role.label,appearance:role.positive,pose:role.pose})),
            letters:panel.letters.map(({speaker,type,effectSource,text})=>({speaker,type,effectSource,text}))})));
        signal.throwIfAborted();
        const byImage = new Map(panels.map((panel,i)=>[panel.imageId,regions[i] ?? null]));
        await save(target,record=>({...record,panels:record.panels.map(panel=>byImage.has(panel.imageId) ?
            {...panel,letterAreas:byImage.get(panel.imageId)} : panel)}),[],false);
    }

    async function exportPage(signal) {
        const target = session;
        if (!target?.record) return;
        await target.write;
        stage('排版并导出漫画页');
        const blob=await comicPageBlob(host,specOf(target.record),target.page,target.record.panels,id=>readImage(target,id),true);
        signal.throwIfAborted();
        download(blob,'AVS-comic-'+(target.source.index??'manual')+'-page-'+(target.page+1)+'.png');
        status('已发起漫画页下载。','success');
    }

    function insertPage() {
        const target=session, record=target?.record;
        if (!record || busy()) return;
        const page=target.page, {start,end}=rangeFor(target);
        if (record.panels.slice(start,end).some(panel=>!panel.imageId)) return;
        try {
            insert({label:(record.title || '漫画')+' · 第 '+(page+1)+' 页',
                asset:comicPageAsset(record,page),floor:matches(target.source) ? target.source.index : undefined,
                load:()=>comicPageBlob(host,specOf(record),page,record.panels,id=>readImage(target,id),true)});
        } catch (error) { status(error.message,'warning'); }
    }

    function reorder(offset) {
        const target = session, current = selected(target);
        if (!current) return;
        const {start,end} = rangeFor(target);
        void save(target,record=>{
            const panels = [...record.panels], i = panels.findIndex(panel=>panel.id===current.id), next = i+offset;
            if (next >= start && next < end) [panels[i],panels[next]] = [panels[next],panels[i]];
            return {...record,panels};
        }).catch(()=>{});
    }

    function queueSnapshot() {
        const target=session,record=target?.record;
        if(!record || target.loading)return null;
        board.requireApplied(target);
        if(target.rescue)throw Error('请先处理原画格再加入清单。');
        if(!sourceSelected(target))throw Error('分镜来源已变化，请重新选择漫画后再加入清单。');
        if(target.unsaved || target.conflict)throw Error('请先保存漫画分镜，再加入待画清单。');
        return structuredClone({comicSource:target.key,comicHistory:record.historyId,
            comicFingerprint:comicFingerprint(record),
            generationBaseline:workGeneration(record),title:record.title || '漫画',source:target.source});
    }

    async function imageForEdit() {
        const target=session;
        if(!target?.record)throw Error('请先打开已有画格的漫画。');
        await target.write;
        if(target!==session || !sourceSelected(target))throw Error('漫画来源已变化，请重新选择。');
        if(target.unsaved || target.conflict)throw Error('这份漫画尚未成功保存，请先处理保存问题。');
        const panel=selected(target),generation=panel?.generation;
        if(!panel?.imageId)throw Error('请先生成或选择需要修图的画格。');
        if(!generation?.model)throw Error('这张旧画格没有完整出图参数，请先重画后再局部修图。');
        const blob=await readImage(target,panel.imageId);
        if(target!==session || !sourceSelected(target) || selected(target)!==panel)throw Error('画格已切换，请重新选择。');
        if(!blob || typeof blob.arrayBuffer!=='function' || !blob.size)throw Error('无法读取这张画格的原图。');
        const scope=sourceScope(target.source,generation.scope || target.record.scope);
        return {...structuredClone(generation),id:panel.imageId,seriesId:generation.seriesId || panel.imageId,
            title:(target.record.title || '漫画')+' · 第 '+(target.record.panels.indexOf(panel)+1)+' 格',
            source:target.source.key,text:target.source.text,index:target.source.index,scope,
            cardKey:generation.cardKey || target.record.cardKey,blob,
            requestPlan:generation.requestPlan ?? structuredClone(panel.scene),
            comicTarget:{key:target.key,historyId:target.record.historyId,panelId:panel.id,imageId:panel.imageId,scope}};
    }

    async function saveImageEdit(target,row) {
        if(!target?.key || !target.historyId || !target.panelId || !target.imageId)throw Error('局部修图的原画格信息不完整。');
        if(!row?.id || row.id===target.imageId || !row.blob || typeof row.blob.arrayBuffer!=='function' || !row.blob.size) {
            throw Error('局部修图未返回有效的新图片。');
        }
        if(session?.key===target.key)await session.write;
        const stored=await library.getComic(target.key);
        const panel=stored?.panels?.find(panel=>panel.id===target.panelId);
        if(!stored || stored.historyId!==target.historyId || panel?.imageId!==target.imageId) {
            throw Error('原漫画或画格已改变，本次局部修图未覆盖已有内容。');
        }
        const scope=sourceScope({key:(()=>{try{return JSON.parse(target.key)[0];}catch{return '';}})()},stored.scope || panel.generation?.scope);
        if(target.scope && scope!==target.scope || row.scope && target.scope && row.scope!==target.scope) {
            throw Error('局部修图所属聊天不一致，未保存到其它漫画。');
        }
        const {blob,comicTarget,...generation}=row;
        generation.comicParentImageId=panel.imageId;
        const next={...stored,scope:stored.scope || target.scope,cardKey:stored.cardKey || row.cardKey,retentionManaged:true,
            panels:stored.panels.map(entry=>entry.id===target.panelId?{...entry,imageId:row.id,generation,
                previousImageId:entry.imageId,previousGeneration:entry.generation,priorVersions:revisionArchive(entry),
                previousRenderedSnapshot:entry.renderedSnapshot,previousScene:entry.generation?.requestPlan??entry.scene,
                renderedSnapshot:{...entry.renderedSnapshot,scene:generation.requestPlan?.base?
                    generation.requestPlan:entry.renderedSnapshot?.scene??entry.scene},
                previousLetterAreas:entry.letterAreas,letterAreas:undefined}:entry)};
        const committed=await library.commitComic(target.key,next,stored.revision,[[row.id,blob]]);
        session=null;readVersion++;paintVersion++;
        if(isActive()) {
            await refresh(true);
            if(session?.key===target.key && session.record?.historyId===target.historyId) {
                Object.assign(session,comicIndex(session.record,target.panelId));render(session);
            }
        }
        return committed;
    }

    // The studio owns the global job lock. Also coalesce local gestures
    // until the matching action settles (including an asynchronous review).
    let submitting=false;
    function submit(action){
        return async event=>{
            if(submitting||busy()||event?.detail>1)return;
            submitting=true;
            try{return await run(action);}
            finally{submitting=false;}
        };
    }
    function bind() {
        const layout=field('comicLayout');
        for(const choice of layout?.closest?.('section')?.querySelectorAll('[data-layout-choice]')??[]){
            choice.onclick=()=>{
                if(busy()||choice.disabled||layout.disabled||layout.value===choice.dataset.layoutChoice)return;
                layout.value=choice.dataset.layoutChoice;
                layout.dispatchEvent(new host.Event('change',{bubbles:true}));
            };
        }
        for(const key of ['comicLayout','comicPages','comicReading','comicManual'])field(key)?.addEventListener?.('change',estimate);
        estimate();
        if(field('comicFirstGap'))field('comicFirstGap').onclick=()=>{
            const target=session;if(!target?.record||busy())return;
            const panel=target.record.panels.find(p=>!p.imageId||p.artNeedsUpdate);
            if(panel){Object.assign(target,comicIndex(target.record,panel.id));render(target);}
        };
        for(const [name,key]of [['comicBeat','beat'],['comicContinuity','continuity']])if(field(name))field(name).onchange=()=>{
            const target=session,panel=selected(target);if(!panel||busy())return;void editPanel(target,panel.id,entry=>({...entry,[key]:field(name).value}));
        };
        for(const [name,delta]of [['comicPreviousPage',-1],['comicNextPage',1]])if(field(name))field(name).onclick=()=>{
            const target=session;if(!target?.record||busy())return;const record=target.record,count=specOf(record).cells.length,index=record.panels.findIndex(p=>p.id===target.panel),destination=index+delta*count;
            if(destination<0||destination>=record.panels.length)return;target.page+=delta;
            void save(target,current=>{const panels=[...current.panels],[panel]=panels.splice(index,1);panels.splice(destination,0,panel);return {...current,panels};},[],true).catch(error=>status(error.message,'warning'));
        };
        if(field('comicApplyLetterStyle'))field('comicApplyLetterStyle').onclick=()=>{
            const target=session;if(!target?.record||busy())return;
            void save(target,record=>({...record,readingDirection:field('comicReading').value,letterFlow:field('comicFlow').value,letteringStyle:field('comicLetterStyle').value}),[],true).catch(error=>status(error.message,'warning'));
        };
        letterControls.bind();
        if(field('comicRead'))field('comicRead').onclick=async()=>{
            const target=session;if(!target?.record||busy())return;await target.write;
            readerClose?.();
            const record=target.record,modal=document.createElement('dialog');modal.className='studio-library-window studio-comic-reader';
            modal.innerHTML='<header><button data-back>上一页</button><span data-label></span><button data-next>下一页</button><button data-close>关闭</button></header><div class="studio-row"><button data-out>缩小</button><button data-in>放大</button></div><div class="studio-reader-scroll"><img alt="漫画阅读页"></div>';
            (document.getElementById?.('avs-illustration-studio')??document.body).append(modal);let page=target.page,url,zoom=1,version=0;
            const image=modal.querySelector('img'),q=s=>modal.querySelector(s),resize=()=>{image.style.width=Math.max(250,modal.clientWidth-25)*zoom+'px';};
            const close=()=>{version++;if(url)host.URL.revokeObjectURL(url);modal.close();modal.remove();if(readerClose===close)readerClose=undefined;};readerClose=close;
            const paint=async()=>{const token=++version;try{const blob=await comicPageBlob(host,specOf(record),page,record.panels,id=>readImage(target,id));if(token!==version)return;
                if(url)host.URL.revokeObjectURL(url);url=host.URL.createObjectURL(blob);image.src=url;q('[data-label]').textContent=(record.title||'漫画')+' · '+(page+1)+'/'+record.pages;resize();}catch(error){status(error.message,'warning');}};
            q('[data-back]').onclick=()=>{page=Math.max(0,page-1);void paint();};q('[data-next]').onclick=()=>{page=Math.min(record.pages-1,page+1);void paint();};
            q('[data-in]').onclick=()=>{zoom=Math.min(4,zoom*1.4);resize();};q('[data-out]').onclick=()=>{zoom=Math.max(1,zoom/1.4);resize();};q('[data-close]').onclick=close;modal.addEventListener('cancel',event=>{event.preventDefault();close();});modal.showModal();void paint();
        };
        field('comicPlan').onclick = submit(createPlan);
        field('comicGenerate').onclick = submit(signal=>session?.rescue?recovery.resume(session,signal):drawPanels(signal,false));
        field('comicSingle').onclick = submit(signal=>drawPanels(signal,true));
        if (openRevision) {
            field('comicRepeat').onclick=submit(signal=>drawPanels(signal,true,{original:selected(session)?.generation}));
            field('comicManualRevision').onclick=()=>revisePanel(true);
            field('comicAiRevision').onclick=()=>revisePanel(false);
        }
        field('comicExport').onclick = () => run(exportPage);
        if (insert) field('comicInsert').onclick=insertPage;
        field('comicScan').onclick = () => run(async signal=>{
            await scanPage(session,session.page,signal,true);
            status('本页落字已更新。拥挤画格的文字放在格外留白。','success');
        });
        field('comicPage').onchange = () => {
            const target = session;
            target.page = Number(field('comicPage').value);
            target.panel = target.record.panels[rangeFor(target).start].id;
            render(target);
        };
        field('comicPanel').onchange = () => { session.panel=field('comicPanel').value; render(session); };
        field('comicScene').onchange = () => {
            const target = session, panel = selected(target), base = field('comicScene').value.trim();
            if (!base) { field('comicScene').value = panel.scene.base; return; }
            void editPanel(target,panel.id,entry=>({...entry,scene:{...entry.scene,base}}));
        };
        field('comicFraming').onchange = () => {
            const target = session, panel = selected(target), framing = field('comicFraming').value.trim();
            if (!framing) { field('comicFraming').value = panel.scene.shot.framing; return; }
            void editPanel(target,panel.id,entry=>({...entry,scene:{...entry.scene,shot:{...entry.scene.shot,framing}}}));
        };
        field('comicAddLetter').onclick = () => {
            const target = session, panel = selected(target);
            void editPanel(target,panel.id,entry=>entry.letters.length >= COMIC_MAX_TEXTS ? entry :
                {...entry,letters:[...entry.letters,{type:'dialogue',anchor:'auto',text:''}]},true);
        };
        field('comicUndo').onclick = async event=>{
            if(event?.detail>1||submitting||busy())return;
            const target=session,panel=selected(target);
            if(!panel?.previousImageId||target.rescue)return;
            if(panel.artNeedsUpdate){status('这格还有未绘制的修改，请先处理改稿再切版。','warning');return;}
            submitting=true;
            try{
                const original=await readImage(target,panel.previousImageId);
                if(!original?.size)throw Error('无法读取上一版原图，已保留当前画格。');
                if(!paneActive(target)||selected(target)!==panel||busy()||!sourceSelected(target))return;
                await editPanel(target,panel.id,drawingRevision,true);
            }catch(e){status(e.message,'warning');}
            finally{submitting=false;}
        };
        field('comicEarlier').onclick = () => reorder(-1);
        field('comicLater').onclick = () => reorder(1);
    }
    async function beforeResume(){
        const target=session;
        if(!target)return;
        await target.write;board.requireApplied(target);
        if(target.unsaved||target.pending.size)throw Error('当前还有未保存内容，请先处理原漫画。');
    }
    function locate(historyId,page,panel){
        resumePoint={historyId,page,panel};session=null;readVersion++;paintVersion++;
    }
    return {bind,refresh,availability,beforeResume,locate,queueSnapshot,imageForEdit,saveImageEdit,dispose(){letterControls.clear();readerClose?.();session=null;readVersion++;paintVersion++;},invalidate() { letterControls.clear();session=null; readVersion++; paintVersion++; }};
}
import {retainSceneStructure} from './scene-plan-state.js';
