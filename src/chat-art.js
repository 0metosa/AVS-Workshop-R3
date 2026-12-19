import {artEntries,artMetadata,saveArtMetadata,hasArtIndex} from './chat-art-records.js?v=3.1.5';
import {replyReader} from './reply-reading.js';
import {archiveScope} from './identity.js';

const chatArtKey = 'avsInlineArt';
const chatArtSlot = '__AVS_CHAT_ART_RENDERER__';
const chatArtPath = /^\/?user\/images\/AVS\/avs-[\w-]+\.(?:png|jpg|jpeg|webp)$/;
const artBlockTags = 'p,li,blockquote,div,section,article,h1,h2,h3,h4,h5,h6,td,th,dt,dd';
const artHiddenTags = 'wave_options,options,choices,choice,status,statusbar,status_bar,stats,memory,updatevariable,imgthink,image_prompt,img_prompt,comic_plan,pre,code,script,style,textarea,template,noscript,iframe,svg,details,think,thinking,reasoning,summary,[hidden],[aria-hidden=true]';

export function chatArtBlocks(document,html) {
    const template = document.createElement('template');
    template.innerHTML = html;
    const walker=document.createTreeWalker(template.content,5);
    const blocks=[];
    let lineBreak=false;
    for (let node=walker.nextNode();node;node=walker.nextNode()) {
        if (node.nodeType===1) {
            if (['BR','HR'].includes(node.tagName) && !node.closest(artHiddenTags)) lineBreak=true;
            continue;
        }
        if (node.parentElement?.closest(artHiddenTags)) continue;
        const owner=node.parentElement?.closest(artBlockTags) ?? template.content;
        let block=blocks.at(-1);
        if (!block || block.owner!==owner || lineBreak) {
            if (!node.data.trim()) continue;
            block={owner,text:'',parts:[]};
            blocks.push(block);
        }
        lineBreak=false;
        block.parts.push({node,start:block.text.length});
        block.text+=node.data;
    }
    return {template,blocks};
}

export function resolveChatArtAnchor(blocks,anchor) {
    if (typeof anchor?.text!=='string' || !anchor.text || !Number.isInteger(anchor.offset) ||
        anchor.offset<0 || anchor.offset>anchor.text.length) return -1;
    const matches=blocks.map((block,i)=>block.text===anchor.text ? i : -1).filter(i=>i>=0);
    if (anchor.context?.version===1) {
        if (anchor.context.document===chatArtDocumentKey(blocks) && blocks[anchor.block]?.text===anchor.text) return anchor.block;
        const contextual=matches.filter(i=>(blocks[i-1]?.text ?? null)===anchor.context.previous &&
            (blocks[i+1]?.text ?? null)===anchor.context.next);
        return contextual.length===1 ? contextual[0] : matches.length===1 ? matches[0] : -1;
    }
    // Old saved images did not record context. Preserve their original-index behavior.
    if (blocks[anchor.block]?.text===anchor.text) return anchor.block;
    return matches.length===1 ? matches[0] : -1;
}

function chatArtDocumentKey(blocks) {
    let left=2166136261, right=5381;
    for (const block of blocks) {
        const text=block.text.length+':'+block.text;
        for (let i=0;i<text.length;i++) {
            left=Math.imul(left^text.charCodeAt(i),16777619);
            right=Math.imul(right,33)^text.charCodeAt(i);
        }
    }
    return (left>>>0).toString(16)+':'+(right>>>0).toString(16);
}

export function makeChatArtAnchor(blocks,block,offset) {
    const text=blocks[block]?.text;
    if (typeof text!=='string' || !Number.isInteger(offset) || offset<0 || offset>text.length) {
        throw Error('请重新选择有效的正文位置。');
    }
    return {block,text,offset:chatArtCaret(text,offset),context:{version:1,document:chatArtDocumentKey(blocks),
        previous:blocks[block-1]?.text ?? null,next:blocks[block+1]?.text ?? null}};
}

function chatArtCaret(text,offset) {
    // A click must not split a UTF-16 surrogate pair.
    return /[\udc00-\udfff]/.test(text[offset] ?? '') ? offset-1 : offset;
}

export function renderChatArt(document,html,entries) {
    if (!entries.length) return html;
    const {template,blocks}=chatArtBlocks(document,html);
    const renderable=entries.map((entry,index)=>({entry,index,block:resolveChatArtAnchor(blocks,entry?.anchor)}))
        .filter(item=>item.block>=0 && typeof item.entry?.path==='string' && chatArtPath.test(item.entry.path));
    if (!renderable.length) return html;
    renderable.sort((a,b)=>b.block-a.block || b.entry.anchor.offset-a.entry.anchor.offset || b.index-a.index);
    for (const {entry,block} of renderable) {
        const section=blocks[block], offset=chatArtCaret(section.text,entry.anchor.offset);
        const part=section.parts.findLast(({start})=>start<offset) ?? section.parts[0];
        const image=document.createElement('img');
        image.className='avs-chat-inline-art';
        image.alt=String(entry.label || 'AVS 配图').slice(0,100);
        image.loading='lazy';
        image.src='/'+entry.path.replace(/^\//,'');
        if (typeof entry.id==='string' && /^[\w:-]{1,180}$/.test(entry.id)) {
            (image.dataset ??= {}).avsArtId=entry.id;
        }
        const after=part.node.splitText(offset-part.start);
        after.parentNode.insertBefore(image,after);
    }
    return template.innerHTML;
}

function storyBlocks(html,document,context,message){
    const {blocks}=chatArtBlocks(document,html);
    const narrative=replyReader.read(String(message.mes??''),replyReader.config(context)).narrative;
    const clean=s=>s.replace(/[ *_~\n\t\r]/gu,'');
    const text=clean(narrative);
    return blocks.filter(row=>clean(row.text)&&text.includes(clean(row.text)));
}
export function createChatArtSaveVerifier(host,ctx,target) {
    if (archiveScope(ctx)!==target.scope) throw Error('聊天已切换，请重新打开插入窗口。');
    const chatId=ctx.chatId || ctx.getCurrentChatId?.();
    const group=!!ctx.groupId;
    const character=ctx.characters?.[ctx.characterId];
    if (!chatId || !group && !character?.avatar) throw Error('无法定位聊天存档，请重新打开聊天后再插入。');
    const path=group ? '/api/chats/group/get' : '/api/chats/get';
    const body=JSON.stringify(group ? {id:chatId} : {ch_name:character.name,file_name:chatId,avatar_url:character.avatar});
    const headers=ctx.getRequestHeaders();
    return async entries=>{
        const controller=new AbortController(), timeout=setTimeout(()=>controller.abort(),15000);
        let rows;
        try {
            const response=await host.fetch(path,{method:'POST',headers,body,credentials:'same-origin',cache:'no-store',
                redirect:'error',signal:controller.signal});
            if (!response.ok) throw Error('HTTP '+response.status);
            rows=await response.json();
            if (!Array.isArray(rows)) throw Error('聊天存档格式无效');
        } catch(error) {
            const uncertain=Error('无法确认正文配图是否已保存，请重新加载聊天核对后再重试。'+
                (controller.signal.aborted ? '（检查超时）' : '（'+error.message+'）'));
            uncertain.chatArtSaveUncertain=true;
            throw uncertain;
        } finally {clearTimeout(timeout);}
        const saved=rows[target.index+(Object.hasOwn(rows[0] ?? {},'chat_metadata') ? 1 : 0)];
        if (!saved || saved.mes!==target.raw || (saved.swipe_id ?? 0)!==target.swipe ||
            saved.extra?.display_text!==target.display) {
            const uncertain=Error('聊天存档中的楼层或回复版本已变化，无法确认配图是否保存，请重新加载聊天核对。');
            uncertain.chatArtSaveUncertain=true;
            throw uncertain;
        }
        const equal=value=>JSON.stringify(value)===JSON.stringify(entries);
        if (!equal(saved.extra?.[chatArtKey]) || target.message.swipe_info?.[target.swipe] &&
            !equal(saved.swipe_info?.[target.swipe]?.extra?.[chatArtKey])) {
            throw Error('正文配图未成功保存到聊天存档，本次修改已撤回，请检查酒馆存储后再试。');
        }
    };
}

/** Keep the same visible story paragraph while ST rebuilds a message and its iframes. */
export function guardChatScroll(host) {
    const noop=()=>{};
    const chat=host?.document?.querySelector?.('#chat');
    if (!chat?.getBoundingClientRect || !chat.querySelectorAll ||
        chat.scrollHeight-chat.scrollTop-chat.clientHeight<24) return noop;
    const top=chat.getBoundingClientRect().top;
    const anchor=[...chat.querySelectorAll(':scope > .mes')].find(node=>node.getBoundingClientRect().bottom>top+8);
    const id=anchor?.getAttribute?.('mesid');
    if (!/^\d+$/.test(id ?? '')) return noop;
    const offset=anchor.getBoundingClientRect().top-top;
    host.__AVS_CHAT_SCROLL_GUARD__?.();
    let stopped=false,resize,mutation,frame;
    const timers=[], later=host.setTimeout?.bind(host) ?? setTimeout,clear=host.clearTimeout?.bind(host) ?? clearTimeout;
    const stop=()=>{
        if (stopped) return;
        stopped=true;
        for (const timer of timers) clear(timer);
        if (frame!==undefined) host.cancelAnimationFrame?.(frame);
        resize?.disconnect();mutation?.disconnect();
        for (const name of ['wheel','touchmove','pointerdown','keydown']) chat.removeEventListener?.(name,stop);
        chat.removeEventListener?.('load',fix,true);
        if (host.__AVS_CHAT_SCROLL_GUARD__===stop) delete host.__AVS_CHAT_SCROLL_GUARD__;
    };
    const fix=()=>{
        if (stopped || chat.isConnected===false) return stop();
        const current=chat.querySelector?.(':scope > .mes[mesid="'+id+'"]');
        if (!current) return stop();
        const delta=current.getBoundingClientRect().top-chat.getBoundingClientRect().top-offset;
        if (Number.isFinite(delta) && Math.abs(delta)>1) chat.scrollTop+=delta;
    };
    host.__AVS_CHAT_SCROLL_GUARD__=stop;
    for (const name of ['wheel','touchmove','pointerdown','keydown']) chat.addEventListener?.(name,stop,{passive:true});
    chat.addEventListener?.('load',fix,true);
    if (host.requestAnimationFrame) frame=host.requestAnimationFrame(fix);
    else timers.push(later(fix,0));
    for (const delay of [60,300,800,1600,3000]) timers.push(later(fix,delay));
    try {
        if (host.ResizeObserver) {
            resize=new host.ResizeObserver(fix);
            for (const node of chat.querySelectorAll(':scope > .mes')) resize.observe(node);
        }
        if (host.MutationObserver) {
            mutation=new host.MutationObserver(()=>{
                fix();
                for (const node of chat.querySelectorAll(':scope > .mes')) resize?.observe(node);
            });
            mutation.observe(chat,{childList:true,subtree:true});
        }
    } catch { /* Observers are optional; bounded retries still protect ordinary rebuilds. */ }
    timers.push(later(stop,4500));
    return stop;
}

// Some WebView transports ignore abort. Bound the caller's wait as well.
async function boundedStep(label,ms,work) {
    const controller=new AbortController();
    let timer;
    try {
        const timeout=new Promise((_,reject)=>{
            timer=setTimeout(()=>{
                reject(Object.assign(Error(label+'超时（'+ms/1000+' 秒）。'),{artTimeout:true}));
                controller.abort();
            },ms);
        });
        return await Promise.race([work(controller.signal),timeout]);
    } finally {clearTimeout(timer);}
}

// Let the WebView paint before the host serializes or reads a long chat.
function paintStep(host){
    if(!host?.requestAnimationFrame||host.document?.hidden)return;
    return new Promise(resolve=>{
        const fallback=setTimeout(resolve,100);
        host.requestAnimationFrame(()=>host.requestAnimationFrame(()=>{
            clearTimeout(fallback);
            resolve();
        }));
    });
}

export async function persistChatArt(context,target,update,verifySaved,host,progress=()=>{}) {
    const initial=context();
    if(archiveScope(initial)!==target.scope||initial.chat[target.index]!==target.message)
        throw Error('楼层或回复版本已变更，请重新定位。');
    const meta=artMetadata(host,initial);
    progress(meta?'正在通过 TauriTavern 保存第 '+target.index+' 楼配图索引…':'兼容模式：正在保存聊天…',3);
    await paintStep(host);
    const current=context();
    const {message,index,scope,swipe,raw,display}=target;
    if (archiveScope(current)!==scope || current.chat[index]!==message || message.mes!==raw ||
        (message.swipe_id ?? 0)!==swipe || message.extra?.display_text!==display) {
        throw Error('楼层或回复版本已变更，请重新定位。');
    }
    if(meta){
        await saveArtMetadata(context,target,meta,update,boundedStep,progress);
    }else{
        if(hasArtIndex(current))
            throw Error('当前宿主无法写入已有的配图索引，请在支持配图索引的 TauriTavern 中操作。');
        const old=message.extra, swipeInfo=message.swipe_info?.[swipe], oldSwipe=swipeInfo?.extra;
        const next=update(artEntries(current,index));
        message.extra={...old,[chatArtKey]:next};
        if (swipeInfo) swipeInfo.extra={...oldSwipe,[chatArtKey]:next};
        try {
            let delayed=false;
            try {
                await boundedStep('保存聊天',30000,()=>current.saveChat());
            } catch(error) {
                if(!error.artTimeout)throw error;
                // saveChat has no cancellation contract. A late write may still commit.
                delayed=true;
                if(!verifySaved)throw Object.assign(error,{chatArtSaveUncertain:true});
            }
            if (verifySaved) {
                progress((delayed?'酒馆保存未返回，':'')+'正在核对第 '+index+' 楼的存档…',4);
                await paintStep(host);
                try {await boundedStep('核对聊天存档',16000,()=>verifySaved(next));}
                catch(error){
                    if(delayed)throw Object.assign(Error('保存聊天超时，写入结果未确认。请稍后重新加载聊天核对，勿重复插入。'),{chatArtSaveUncertain:true});
                    if(error.artTimeout)throw Object.assign(Error(error.message+'请重新加载聊天核对，勿重复插入。'),{chatArtSaveUncertain:true});
                    throw error;
                }
            }
        }
        catch(error) {
            if (!error.chatArtSaveUncertain) {
                if (message.extra?.[chatArtKey]===next) message.extra=old;
                if (swipeInfo?.extra?.[chatArtKey]===next) swipeInfo.extra=oldSwipe;
            }
            throw error;
        }
    }
    const latest=context();
    if (archiveScope(latest)===scope && latest.chat[index]===message &&
        message.mes===raw && (message.swipe_id ?? 0)===swipe) {
        progress('已保存，正在刷新第 '+index+' 楼…',5);
        try {
            guardChatScroll(host);
            await boundedStep('刷新楼层',8000,()=>latest.updateMessageBlock(index,message));
        } catch {
            return '聊天已保存，楼层刷新未完成，请重新打开聊天查看。';
        }
    }
}

async function uploadChatArt(host,ctx,blob,id,progress=()=>{}) {
    const format=({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'})[blob?.type];
    if (!format) throw Error('所选图片须为 PNG、JPEG 或 WebP。');
    progress('正在读取图片…',1);
    const image=await boundedStep('读取图片',10000,signal=>new Promise((resolve,reject)=>{
        const reader=new host.FileReader();
        signal.addEventListener('abort',()=>reader.abort(),{once:true});
        reader.onabort=()=>reject(Error('读取图片已取消。'));
        reader.onload=()=>resolve(String(reader.result).split(',')[1]);
        reader.onerror=()=>reject(Error('无法读取图库图片。'));
        reader.readAsDataURL(blob);
    }));
    const filename='avs-'+id;
    progress('正在上传图片到酒馆…',2);
    await paintStep(host);
    const {path}=await boundedStep('上传图片',30000,async signal=>{
        const response=await host.fetch('/api/images/upload',{
            method:'POST',headers:ctx.getRequestHeaders(),credentials:'same-origin',redirect:'error',signal,
            body:JSON.stringify({image,format,ch_name:'AVS',filename})
        });
        if (!response.ok) throw Error('酒馆保存图片失败 · HTTP '+response.status);
        return response.json();
    });
    if (typeof path!=='string' || path.replace(/^\//,'')!=='user/images/AVS/'+filename+'.'+format) {
        throw Error('酒馆未返回有效的图片路径。');
    }
    return path;
}

export function createChatArtView({host,field,context,busy,uniqueId,confirm,onInserted,onProgress=()=>{},notify=()=>{}}) {
    const {document,Option}=host;
    let capture, request, target, blocks=[], operating=false, registration, mustChoose=false;
    const uncertainTargets=new WeakMap();
    const modal=()=>field('chatArtDialog');
    const status=text=>{field('chatArtStatus').textContent=text;};
    let started,stepTimer,stepNumber;
    const elapsed=()=>Math.floor((Date.now()-started)/1000)+' 秒';
    function showStep(){
        onProgress(request.scope,field('chatArtStatus').textContent,stepNumber,elapsed());
        field('chatArtStep').textContent='保存进度 '+stepNumber+'/6 · 已用 '+elapsed();
    }
    function progress(text,step){
        status(text);
        field('chatArtInsert').hidden=true;
        field('chatArtBackground').hidden=false;
        if(!stepNumber&&step!==1)return; // Moving and removing skip the image steps.
        stepNumber=step;
        field('chatArtMeter').hidden=false;
        field('chatArtHeading').textContent='正在插入 '+step+'/6';
        const bar=field('chatArtProgress');
        bar.setAttribute('aria-valuenow',String(step));
        bar.firstElementChild.style.width=(step/6*100)+'%';
        showStep();
        if(stepTimer===undefined)stepTimer=setInterval(showStep,1000);
    }
    function stopTimer(){
        clearInterval(stepTimer);
        stepTimer=undefined;
    }
    const protect=(image,entry,dest)=>boundedStep('标记图库图片',10000,()=>onInserted?.(image,entry,dest));
    const isStory=message=>!!message?.mes?.trim() && !message.is_system && !message.extra?.isSmallSys;
    const unconfirmed=()=>{
        const pending=target?.message && uncertainTargets.get(target.message);
        return pending && pending.scope===target.scope && pending.swipe===target.swipe && pending.raw===target.raw &&
            pending.display===target.display;
    };
    const uncertainNotice='上一轮正文配图尚未确认保存，请先重新加载聊天核对，再进行插入或移除。';
    async function saveEntries(update) {
        if (unconfirmed()) throw Error(uncertainNotice);
        const attempted=target;
        try {
            const warning=await persistChatArt(context,attempted,update,createChatArtSaveVerifier(host,context(),attempted),host,progress);
            uncertainTargets.delete(attempted.message);
            return warning;
        } catch(error) {
            if (error.chatArtSaveUncertain) uncertainTargets.set(attempted.message,attempted);
            throw error;
        }
    }

    function attach() {
        const ctx=context(), formatter=ctx.messageFormatter;
        if (!formatter?.addHook || !ctx.messageFormatting || !ctx.updateMessageBlock || !ctx.saveChat || !ctx.getRequestHeaders) {
            throw Error('插入正文需要 SillyTavern 1.19.0 的消息排版接口。');
        }
        const binding=host[chatArtSlot] ??= {formatters:new WeakSet()};
        registration=binding;
        binding.apply=(html,meta)=>{
            if (meta.isSystem || meta.isReasoning || !/^\d+$/.test(String(meta.messageId))) return html;
            const index=Number(meta.messageId);
            if (capture?.index===index) {capture.html=html;return html;}
            const active=context(),message=active.chat[index];
            const entries=artEntries(active,index).filter(e=>e.swipe==null||e.swipe===(message?.swipe_id??0));
            return entries.length ? renderChatArt(document,html,entries) : html;
        };
        if (!binding.formatters.has(formatter)) {
            formatter.addHook((html,meta)=>binding.apply?.(html,meta) ?? html,{stage:formatter.stage.AFTER_MARKDOWN,order:100});
            binding.formatters.add(formatter);
            for (const element of document.querySelectorAll('#chat .mes[mesid]')) {
                const index=Number(element.getAttribute('mesid')),message=ctx.chat[index];
                if (!message||!artEntries(ctx,index).length) continue;
                if (element && !element.querySelector('#curEditTextarea')) {
                    guardChatScroll(host);
                    ctx.updateMessageBlock(index,message);
                }
            }
        }
    }
    function selectFloor() {
        const ctx=context(), index=Number(field('chatArtFloor').value), message=ctx.chat[index];
        if (!isStory(message)) throw Error('请选择有正文的楼层。');
        const display=message.extra?.display_text, raw=message.mes;
        capture={index,html:''};
        try {
            ctx.messageFormatting(display ?? raw,message.name,false,message.is_user,index,{},false);
            blocks=storyBlocks(capture.html,document,ctx,message);
        } finally {capture=undefined;}
        // Formatting the first reply can resolve macros and update message.mes in ST.
        target={scope:archiveScope(ctx),index,message,raw:message.mes,display:message.extra?.display_text,swipe:message.swipe_id ?? 0};
        const block=field('chatArtBlock');
        block.replaceChildren(...blocks.map(({text},i)=>new Option('第 '+(i+1)+' 段 · '+text.trim().replace(/\s+/g,' ').slice(0,40),String(i))));
        block.value='0';
        let location;
        if(request.floor===index&&request.passage?.text){
            const quote=request.passage.ranges?.at(-1)?.text??request.passage.text;
            const found=blocks.flatMap((row,i)=>{
                const pos=row.text.indexOf(quote);
                return pos<0?[]:[{i,offset:pos+quote.length,unique:pos===row.text.lastIndexOf(quote)}];
            });
            if(found.length===1&&found[0].unique)location=found[0];
        }
        mustChoose=!!request.passage&&!location;
        if(location)block.value=String(location.i);
        selectBlock();
        if(location){
            field('chatArtText').setSelectionRange(location.offset,location.offset);
            field('chatArtPosition').value='cursor';
            status('已定位到所选原句末尾，可改位置。');
        }else if(request.passage)status('原段无法唯一定位，请手动选择插入位置。');
        refreshAttached();
    }
    function selectBlock() {
        const text=blocks[Number(field('chatArtBlock').value)]?.text ?? '';
        field('chatArtText').value=text;
        field('chatArtPosition').value='after';
        field('chatArtInsert').disabled=operating || !text || !!unconfirmed();
        field('chatArtPlace').hidden=!text;
        status(unconfirmed() ? uncertainNotice : text ? '' : '此楼没有可定位的正文。');
    }
    function refreshAttached() {
        const list=field('chatArtAttached');
        list.replaceChildren(...artEntries(context(),target?.index).map(entry=>{
            const row=document.createElement('div'), label=document.createElement('span'), button=document.createElement('button');
            row.className='studio-row';
            label.textContent=String(entry.label || 'AVS 配图');
            button.type='button';
            button.disabled=operating || !!unconfirmed();
            button.textContent='移除';
            button.onclick=()=>void perform(async ()=>{
                if (!await confirm('从正文移除这张配图？',{title:'移除正文配图',accept:'移除',danger:true})) return;
                const warning=await saveEntries(entries=>entries.filter(item=>item.id!==entry.id));
                status(warning||'已从正文移除。');
            });
            const move=document.createElement('button');move.type='button';move.disabled=button.disabled;
            move.textContent='移动到所选位置';
            move.onclick=()=>void perform(async()=>{
                validateTarget();
                const index=Number(field('chatArtBlock').value),text=blocks[index]?.text;
                if(!text)throw Error('请选择有效正文。');
                const mode=field('chatArtPosition').value;
                const anchor=makeChatArtAnchor(blocks,index,mode==='before'?0:mode==='after'?text.length:chatArtCaret(text,field('chatArtText').selectionEnd));
                const warning=await saveEntries(rows=>{
                    const original=rows.find(r=>r.id===entry.id);
                    if(!original||original.path!==entry.path||original.asset!==entry.asset)throw Error('原配图已变化，请重新打开。');
                    return rows.map(r=>r===original?{...r,anchor,swipe:target.swipe}:r);
                });
                status(warning||'已移动配图，沿用原图。');
            });
            row.append(label,move,button);
            return row;
        }));
        field('chatArtManage').hidden=!list.children.length;
    }
    async function perform(action, inserting=false) {
        if (operating) return;
        if (busy()) {
            field('chatArtMeter').hidden=true;
            field('chatArtHeading').textContent='等待任务结束';
            status('当前绘图任务尚未结束，未开始保存。请等任务完成后再试。');
            return;
        }
        operating=true;
        started=Date.now();
        stepNumber=0;
        field('chatArtMeter').hidden=true;
        field('chatArtInsert').disabled=true;
        for (const name of ['chatArtFloor','chatArtBlock','chatArtPosition','chatArtLocate']) field(name).disabled=true;
        let failed=false;
        try {
            if(inserting){
                progress('正在检查插入位置…',1);
                await paintStep(host);
                if(busy())throw Error('绘图任务已开始，请稍后再插入。');
            }
            refreshAttached();
            await action();
        }
        catch(error) {failed=true;status(error.message);}
        finally {
            stopTimer();
            if(stepNumber){
                field('chatArtHeading').textContent=failed?'插入未完成':'已保存';
                onProgress(request.scope,field('chatArtStatus').textContent,0,'',!modal().open);
                field('chatArtStep').textContent=(failed?'停在第 '+stepNumber+' 步':'已保存 6/6')+' · 用时 '+elapsed();
            }
            field('chatArtBackground').hidden=true;
            field('chatArtInsert').hidden=!!request.manage;
            operating=false;
            for (const name of ['chatArtFloor','chatArtBlock','chatArtPosition','chatArtLocate']) field(name).disabled=false;
            field('chatArtInsert').disabled=!blocks[Number(field('chatArtBlock').value)]?.text || !!unconfirmed();
            refreshAttached();
            if(!modal().open&&archiveScope(context())===target?.scope&&field('chatArtStatus').textContent)
                notify(field('chatArtStatus').textContent,failed?'warning':'info');
        }
    }
    function validateTarget() {
        const ctx=context(), current=target?.message;
        if (!current || request.scope!==archiveScope(ctx) || ctx.chat[target.index]!==current || current.mes!==target.raw ||
            (current.swipe_id ?? 0)!==target.swipe || current.extra?.display_text!==target.display) {
            throw Error('楼层或回复版本已变更，请重新打开插入窗口。');
        }
        return ctx;
    }
    function open(image) {
        if (operating) {notify('上一项正文配图仍在处理中，请等待完成。','info');return;}
        if (busy() || modal().open) return;
        attach();
        const ctx=context(), scope=archiveScope(ctx);
        if (!scope) throw Error('请先打开目标聊天。');
        const choices=[];
        for(let i=ctx.chat.length-1;i>=0;i--)if(isStory(ctx.chat[i]))choices.push(i);
        if (!choices.length) throw Error('当前聊天里没有可插图的正文。');
        request={...image,scope};
        field('chatArtHeading').textContent='插入正文';
        field('chatArtMeter').hidden=true;
        field('chatArtTitle').textContent=image.label+' · R3.2.3 · '+(artMetadata(host,ctx)?'分楼保存':'兼容模式');
        const floor=field('chatArtFloor'),jump=field('chatArtJump');
        function populate(index,all=false){
            const pos=choices.indexOf(index);
            if(pos<0)return;
            const start=Math.max(0,pos-30);
            floor.replaceChildren(...(all?choices:choices.slice(start,start+80)).map(i=>{
                const msg=ctx.chat[i];
                return new Option('第 '+i+' 楼 · '+(msg.name || (msg.is_user?'用户':'AI')),String(i));
            }));
            floor.value=String(index);
        }
        populate(choices.includes(Number(image.floor))?Number(image.floor):choices[0]);
        jump.hidden=choices.length<=80;
        const number=field('chatArtNumber');
        number.value='';
        field('chatArtLocate').onclick=()=>{
            if(!request||archiveScope(context())!==scope)return;
            const index=Number(number.value);
            if(!number.value){populate(Number(floor.value),true);return;}
            if(!choices.includes(index)){number.setCustomValidity('该楼层不存在或没有正文');number.reportValidity();return;}
            populate(index);floor.onchange();
        };
        number.oninput=()=>number.setCustomValidity('');
        number.setCustomValidity('');
        selectFloor();
        if(request.manage)field('chatArtManage').open=true;
        field('chatArtInsert').hidden=!!request.manage;
        modal().showModal();
    }
    function bind() {
        const close=()=>{if(modal().open)modal().close();};
        field('chatArtBack').onclick=close;
        field('chatArtBackground').onclick=close;
        // A navigation skin may forward the X to a disabled Back button.
        // Close this dialog directly without touching its parent or the save.
        modal().addEventListener('click',event=>{
            if(!event.target.closest?.('header [data-av-nav="close"]'))return;
            event.stopPropagation();
            close();
        },true);
        field('chatArtFloor').onchange=()=>{
            try {
                if (archiveScope(context())!==request.scope) throw Error('聊天已切换，请重新打开插入窗口。');
                selectFloor();
            } catch(error) {
                target=undefined; blocks=[]; selectBlock(); refreshAttached(); status(error.message);
            }
        };
        field('chatArtBlock').onchange=()=>{selectBlock();mustChoose=false;};
        field('chatArtPosition').onchange=()=>{mustChoose=false;};
        field('chatArtText').onpointerup=()=>{if(!operating){mustChoose=false;field('chatArtPosition').value='cursor';}};
        field('chatArtInsert').onclick=()=>void perform(async ()=>{
            const ctx=validateTarget();
            if(mustChoose)throw Error('请点选正文中的位置，或更换段落或插入方式，再插图。');
            if (unconfirmed()) throw Error(uncertainNotice);
            const block=Number(field('chatArtBlock').value), text=blocks[block]?.text;
            if (!text) throw Error('请先选择想插入的正文位置。');
            const position=field('chatArtPosition').value;
            const offset=position==='before' ? 0 : position==='after' ? text.length :
                chatArtCaret(text,field('chatArtText').selectionEnd);
            const anchor=makeChatArtAnchor(blocks,block,offset);
            const existing=artEntries(ctx,target.index);
            if (existing.some(entry=>entry.asset===request.asset && entry.anchor?.text===text &&
                entry.anchor?.block===block && entry.anchor?.offset===offset)) throw Error('这张图已插入所选位置。');
            progress('正在从图库取图…',1);
            const id=uniqueId(), blob=await boundedStep('从图库取图',10000,()=>request.load());
            validateTarget();
            const path=await uploadChatArt(host,ctx,blob,id,progress);
            validateTarget();
            const entry={id,asset:request.asset,path,label:request.label,anchor,swipe:target.swipe};
            const warning=await saveEntries(entries=>[...entries,entry]);
            progress('已写入聊天，正在标记图库图片…',6);
            try { await protect(request,entry,target); }
            catch(error) {
                status('已插入第 '+target.index+' 楼，但图库保护标记未能保存：'+error.message);
                return;
            }
            status(warning||'已插入第 '+target.index+' 楼。');
        },true);
    }
    async function appendAutomatic(image,valid,report=()=>{}){
        if(operating||modal()?.open||!valid())throw Error('聊天已变化或正在编辑插图。');
        attach();
        const ctx=context(),index=image.floor,message=ctx.chat[index];
        if(!isStory(message)||message.is_user||uncertainTargets.has(message))throw Error('原楼层无法安全保存。');
        const dest={scope:archiveScope(ctx),index,message,raw:message.mes,display:message.extra?.display_text,swipe:message.swipe_id??0};
        let parts;
        capture={index,html:''};
        try{
            ctx.messageFormatting(dest.display??dest.raw,message.name,false,false,index,{},false);
            parts=storyBlocks(capture.html,document,ctx,message);
        }finally{capture=undefined;}
        const b=parts.findLastIndex(p=>p.text?.trim());
        if(b<0||!valid()||message.mes!==dest.raw)throw Error('没有稳定的插图位置。');
        if(artEntries(ctx,index).some(e=>e.asset===image.asset))return;
        const anchor=makeChatArtAnchor(parts,b,parts[b].text.length);
        const id=uniqueId(),path=await uploadChatArt(host,ctx,image.blob,id,report);
        if(!valid()||operating||modal()?.open)throw Error('上传后聊天或设置发生变化。');
        const entry={id,asset:image.asset,path,label:image.label,anchor,swipe:dest.swipe};
        let warning;
        try{warning=await persistChatArt(context,dest,rows=>[...rows,entry],createChatArtSaveVerifier(host,ctx,dest),host,report);}
        catch(e){if(e.chatArtSaveUncertain)uncertainTargets.set(message,dest);throw e;}
        report('已写入聊天，正在标记图库图片…',6);
        await protect(image,entry,dest);
        return warning;
    }
    return {attach,bind,open,appendAutomatic,close(){if (modal()?.open) modal().close();},
        dispose(){stopTimer();if (registration) registration.apply=undefined;}};
}
