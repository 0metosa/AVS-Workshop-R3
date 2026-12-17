import {artEntries} from './chat-art-records.js?v=3.1.5';
import {archiveScope} from './identity.js';
import {sourceAt} from './scene.js';

const hidden='status,statusbar,status_bar,wave_options,options,updatevariable,pre,code,script,style,template,noscript,details,think,thinking,reasoning,[hidden],[aria-hidden="true"],button,input,textarea,select,.avs-inline-popup,.avs-inline-image-tools';
const actions=[['view','查看大图'],['move','调整配图位置'],['redraw','重画这张'],['edit','提出修改要求'],['params','查看出图参数'],['versions','查看历史版本'],['remove','移除正文配图']];

function canonical(value,markup=false) {
    const skip=new Uint8Array(value.length), replacements=new Map();
    if (markup) {
        const remove=(start,end)=>skip.fill(1,start,end);
        for (const match of value.matchAll(/<\/?[a-z][^>]*>/gi)) remove(match.index,match.index+match[0].length);
        for (const match of value.matchAll(/!\[[^\]\n]*\]\([^\n)]*\)/g)) remove(match.index,match.index+match[0].length);
        for (const match of value.matchAll(/(?<!!)\[([^\]\n]+)\]\([^\n)]*\)/g)) {
            remove(match.index,match.index+1);remove(match.index+1+match[1].length,match.index+match[0].length);
        }
        for (const pattern of [/(\*\*|__|~~|`)([^\n]+?)\1/g,/(?<!\*)\*([^\n*]+)\*(?!\*)/g]) {
            for (const match of value.matchAll(pattern)) {
                const count=match.length===3?match[1].length:1;
                remove(match.index,match.index+count);remove(match.index+match[0].length-count,match.index+match[0].length);
            }
        }
        const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
        for (const match of value.matchAll(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi)) {
            const raw=match[1].toLowerCase();
            const code=raw.startsWith('#x')?parseInt(raw.slice(2),16):raw.startsWith('#')?Number(raw.slice(1)):null;
            const text=code===null?entities[raw]:code>0&&code<=0x10ffff&&!(code>=0xd800&&code<=0xdfff)?String.fromCodePoint(code):null;
            if (text!==null) replacements.set(match.index,{text,end:match.index+match[0].length});
        }
    }
    const map=[];let text='';
    const add=(chars,start,end)=>{
        for (const char of chars) {
            if (/\s/u.test(char)) {
                if (!text || text.endsWith(' ')) {if(text)map[map.length-1].end=end;continue;}
                text+=' ';map.push({start,end});
            } else {
                text+=char;
                for (let j=0;j<char.length;j++) map.push({start,end});
            }
        }
    };
    for (let i=0;i<value.length;) {
        if (skip[i]) {i++;continue;}
        const replacement=replacements.get(i);
        if (replacement) {add(replacement.text,i,replacement.end);i=replacement.end;continue;}
        const char=String.fromCodePoint(value.codePointAt(i));add(char,i,i+char.length);i+=char.length;
    }
    if (text.endsWith(' ')) {text=text.slice(0,-1);map.pop();}
    return {text,map};
}

/** Returns an exact source substring; formatting-only normalization never guesses between repeated passages. */
export function resolveInlineSelection(source,selected) {
    const raw=source?.visualText;
    if (typeof raw!=='string' || typeof selected!=='string') throw Error('无法读取这段剧情，请在视觉工坊内重新选段。');
    const wanted=selected.trim();
    if (!wanted || !/[\p{L}\p{N}]/u.test(wanted)) throw Error('请选择包含正文文字的片段。');
    if (wanted.length>24000) throw Error('所选正文过长，请分段加入待画清单。');
    const locate=(haystack,needle)=>{
        const index=haystack.indexOf(needle);
        if (index<0) return null;
        if (haystack.indexOf(needle,index+1)>=0) throw Error('这段文字在本楼重复出现，无法唯一定位，请多选一点上下文。');
        return index;
    };
    const direct=locate(raw,wanted);
    if (direct!==null) return {start:direct,end:direct+wanted.length,text:raw.slice(direct,direct+wanted.length)};
    const normalized=canonical(raw,true),needle=canonical(wanted).text;
    const at=locate(normalized.text,needle);
    if (at===null || !needle) throw Error('屏幕上的文字与本楼原文无法精确对应，请在视觉工坊内重新选段。');
    const start=normalized.map[at].start,end=normalized.map[at+needle.length-1].end;
    return {start,end,text:raw.slice(start,end)};
}

export function createInlineTools({host,context,onSelect,onFloor,onImageAction,latestInReply,onSwap,eligible,onError=()=>{}}) {
    const {document}=host;
    const documents=new Map(),frames=new Map(),decorations=new Map();
    let popup,style,observer,scanPending=false,disposed=false,bound=false;
    const fail=error=>{try {onError(error instanceof Error?error:Error(String(error)));}catch{}};
    const close=()=>{popup?.remove();popup=undefined;};
    const insideTools=element=>!!element?.closest?.('.avs-inline-popup,.avs-inline-menu-button');

    function indexFor(element,doc) {
        let root=element?.closest?.('.mes[mesid]') ?? (doc!==document?doc.defaultView?.frameElement?.closest?.('.mes[mesid]'):null);
        const chat=document.querySelector('#chat');
        while(root && root.parentElement!==chat)root=root.parentElement?.closest?.('.mes[mesid]');
        const index=root?.getAttribute?.('mesid');
        if (!/^\d+$/.test(index ?? '')) throw Error('无法确定这段内容所属的 AI 楼层。');
        return Number(index);
    }
    function snapshot(index) {
        const ctx=context(),message=ctx.chat?.[index];
        const source=sourceAt(ctx,index);
        return {source,scope:archiveScope(ctx),index,message,raw:message.mes,display:message.extra?.display_text,swipe:message.swipe_id ?? 0};
    }
    function validate(saved) {
        const ctx=context(),message=ctx.chat?.[saved.index];
        if (archiveScope(ctx)!==saved.scope || message!==saved.message || message?.mes!==saved.raw ||
            message?.extra?.display_text!==saved.display || (message?.swipe_id ?? 0)!==saved.swipe ||
            sourceAt(ctx,saved.index).readingPolicy!==saved.source.readingPolicy) {
            throw Error('聊天或回复版本已变化，请重新选择。');
        }
        return ctx;
    }
    function place(menu,x=20,y=80) {
        close();popup=menu;
        menu.className='avs-inline-popup';menu.setAttribute('role','menu');
        document.body.append(menu);
        host.__AVS_UI_THEME__?.links?.wire(menu);
        // Use layout pixels even on the first frame of the opening animation.
        const width=menu.offsetWidth || menu.getBoundingClientRect?.().width || 230;
        const height=menu.offsetHeight || menu.getBoundingClientRect?.().height || 160;
        menu.style.left=Math.max(8,Math.min(Number(x)||20,(host.innerWidth||360)-width-8))+'px';
        menu.style.top=Math.max(8,Math.min(Number(y)||80,(host.innerHeight||640)-height-8))+'px';
        menu.querySelector?.('button:not([data-av-nav])')?.focus({preventScroll:true});
    }
    function button(menu,label,callback) {
        const button=document.createElement('button');button.type='button';button.textContent=label;
        button.setAttribute('role','menuitem');
        button.onclick=async event=>{
            event?.preventDefault();event?.stopPropagation();
            if (button.disabled) return;
            button.disabled=true;
            try {await callback();close();}catch(error){fail(error);close();}
        };
        menu.append(button);return button;
    }
    function selectionMenu(index,text,point={}) {
        const saved=snapshot(index),passage=resolveInlineSelection(saved.source,text);
        const menu=document.createElement('div'),label=document.createElement('p');
        label.textContent='第 '+index+' 楼 · '+text.trim().replace(/\s+/g,' ').slice(0,45);menu.append(label);
        for (const [queue,caption] of [[false,'画这段'],[true,'加入待画清单']]) button(menu,caption,()=>{
            validate(saved);return onSelect?.({index,passage,queue,source:saved.source});
        });
        button(menu,'收起',close);place(menu,point.x,point.y);return {index,passage};
    }
    let viewer;
    function viewPicture(url,caption){
        viewer?.close();
        const pane=viewer=document.createElement('dialog');
        pane.className='avs-art-viewer';pane.setAttribute('aria-label','查看正文配图');
        const bar=document.createElement('header'),scroll=document.createElement('div'),picture=document.createElement('img');
        const zoom=document.createElement('button'),back=document.createElement('button');
        back.type=zoom.type='button';zoom.textContent='原尺寸';back.textContent='关闭';
        picture.alt=caption||'正文配图';picture.src=url;scroll.append(picture);bar.append(zoom,back);
        zoom.onclick=()=>{const full=pane.classList.toggle('native');zoom.textContent=full?'适应窗口':'原尺寸';};
        back.onclick=()=>pane.close();pane.onclose=()=>{pane.remove();if(viewer===pane)viewer=null;};
        pane.append(bar,scroll);document.body.append(pane);pane.showModal();
    }
    function imageMenu(image,doc,direct=false) {
        const index=indexFor(image,doc),saved=snapshot(index);
        const id=image.dataset?.avsArtId;
        const entry=artEntries(context(),saved.index).find(row=>row?.id===id);
        if (!entry || !/^\/?user\/images\/AVS\/avs-[\w-]+\.(png|jpg|jpeg|webp)$/.test(entry.path ?? '')) throw Error('这张正文配图的记录已失效，请重新打开图库。');
        const base=host.location?.href ?? 'http://avs.invalid/';
        const src=image.getAttribute?.('src') || image.src;
        let actual;
        try {actual=new URL(src,base);}catch{}
        if(!actual || actual.origin!==new URL(base).origin || actual.pathname!=='/'+entry.path.replace(/^\//,'')) {
            throw Error('正文图片与已保存的配图记录不一致，请重新打开图库。');
        }
        if(direct===true)return viewPicture(actual.href,entry.label);
        if(direct==='restyle'){
            const {asset,path,swipe}=entry;
            const check=()=>{
                const ctx=validate(saved);
                const list=artEntries(ctx,index).filter(row=>row?.id===id);
                if(!asset?.startsWith('image:')||swipe!==saved.swipe||list?.length!==1||list[0].swipe!==swipe||
                    list[0].asset!==asset||list[0].path!==path||!image.isConnected||image.getAttribute('src')!==src||
                    image.dataset.avsArtId!==id||indexFor(image,doc)!==index)
                    throw Error('原配图或回复版本已改变，请重新选择。');
            };
            check();close();
            return onImageAction?.({action:'restyle',entry,messageIndex:index,check});
        }
        const menu=document.createElement('div'),label=document.createElement('p');
        label.textContent=String(entry.label || '正文配图').slice(0,80);menu.append(label);
        for (const [action,caption] of actions) button(menu,caption,()=>{
            const current=validate(saved),latest=artEntries(current,index).find(row=>row.id===entry.id);
            if (!latest || latest.asset!==entry.asset || latest.path!==entry.path) throw Error('配图已变化，请重新打开菜单。');
            if(action==='view')return viewPicture(actual.href,latest.label);
            return onImageAction?.({action,entry:latest,messageIndex:index,scope:saved.scope});
        });
        button(menu,'收起',close);
        const rect=image.getBoundingClientRect?.() ?? {left:20,top:80};
        const frame=doc!==document?doc.defaultView?.frameElement?.getBoundingClientRect?.():null;
        place(menu,rect.left+(frame?.left||0)+20,rect.top+(frame?.top||0)+20);
    }
    function paragraphText(element) {
        const paragraph=element.closest?.('p,li,blockquote,h1,h2,h3,h4,h5,h6,td,th,dt,dd') ?? element.closest?.('.mes_text');
        if (!paragraph || paragraph.closest?.(hidden)) throw Error('请在 AI 回复的正文段落内选择。');
        const copy=paragraph.cloneNode(true);
        for (const node of copy.querySelectorAll?.(hidden+',img,iframe,.avs-inline-menu-button') ?? []) node.remove();
        return copy.textContent ?? '';
    }
    // Keep controls outside .mes_text. Do not extend ST's tightly packed icon strip.
    let floorBar;
    function removeBar() {
        if (!floorBar) return;
        for (const node of floorBar.children) node.onclick=null;
        floorBar.remove();floorBar=undefined;
    }
    function onActions(event) {
        if (disposed || !onFloor || floorBar?.contains(event.target)) return;
        removeBar();
        const hint=event.target?.closest?.('#chat > .mes[mesid] > .mes_block > .ch_name > .mes_buttons > .extraMesButtonsHint');
        if (!hint) return;
        const header=hint.closest('.ch_name');
        let saved;
        try { saved=snapshot(indexFor(hint,document)); }
        catch { return; } // No usable assistant text on this message.
        const bar=floorBar=document.createElement('div');
        bar.className='avs-floor-actions';
        bar.setAttribute('role','group');bar.setAttribute('aria-label','AVS 第 '+saved.index+' 楼');
        for (const [kind,label] of [['draw','画本楼'],['comic','画成漫画']]) {
            const b=document.createElement('button');
            b.type='button';b.dataset.avsFloor=kind;b.textContent=label;
            b.title='AVS · 第 '+saved.index+' 楼 · '+(kind==='draw'?'填写画面要求':'查看或编写分镜');
            b.onclick=async()=>{
                if (disposed || floorBar!==bar || b.disabled) return;
                b.disabled=true;
                try {
                    if (!bar.isConnected || indexFor(b,document)!==saved.index) throw Error('楼层已变化，请重新选择。');
                    validate(saved);removeBar();
                    await onFloor({index:saved.index,source:saved.source,kind,validate:()=>validate(saved)});
                } catch (error) { removeBar();fail(error); }
            };
            bar.append(b);
        }
        header.after(bar);
        // The shortcut is the most recent eligible version of *this* reply.
        // A stale asynchronous lookup must never attach it to the next menu.
        if(latestInReply&&onSwap)void latestInReply(saved).then(id=>{
            if(!id||disposed||floorBar!==bar||!bar.isConnected)return;
            validate(saved);
            const b=document.createElement('button');
            b.type='button';b.dataset.avsFloor='restyle';b.textContent='给本楼最近的插画换画风';
            b.onclick=async()=>{
                if(disposed||floorBar!==bar||b.disabled)return;
                b.disabled=true;
                try{
                    validate(saved);removeBar();
                    await onSwap(id,()=>validate(saved));
                }catch(error){fail(error);}
            };
            bar.append(b);
        }).catch(()=>{}); // Optional lookup. Drawing a new image still works with no local store.

        if(event.detail===0)bar.firstElementChild.focus({preventScroll:true});
    }
    function attachDocument(doc) {
        if (!doc || documents.has(doc)) return;
        let localStyle,localObserver;
        if(doc!==document && doc.head && style){localStyle=doc.createElement('style');localStyle.textContent=style.textContent;doc.head.append(localStyle);}
        const selected=event=>{
            const element=event.target?.nodeType===1?event.target:event.target?.parentElement;
            if (insideTools(element) || element?.closest?.(hidden)) return;
            if (doc===document && !element?.closest?.('.mes_text')) return;
            const selection=doc.defaultView?.getSelection?.() ?? (doc===document?host.getSelection?.():null);
            const text=selection?.toString?.().trim();
            if (!text || selection.isCollapsed) return;
            try {
                const start=selection.anchorNode?.nodeType===1?selection.anchorNode:selection.anchorNode?.parentElement;
                const end=selection.focusNode?.nodeType===1?selection.focusNode:selection.focusNode?.parentElement;
                const index=indexFor(start,doc);
                if (indexFor(end,doc)!==index) throw Error('一次请选择同一条 AI 回复内的正文。');
                selectionMenu(index,text,{x:event.clientX,y:event.clientY});
            }catch(error){if(element?.closest?.('.mes_text') || doc!==document)fail(error);}
        };
        const double=event=>{
            const element=event.target?.nodeType===1?event.target:event.target?.parentElement;
            if (!element || insideTools(element) || element.closest?.(hidden+',img')) return;
            try {selectionMenu(indexFor(element,doc),paragraphText(element),{x:event.clientX,y:event.clientY});}
            catch(error){if(element.closest?.('.mes_text') || doc!==document)fail(error);}
        };
        const escape=event=>{if(event.key==='Escape'){close();removeBar();}};
        const outside=event=>{if(popup&&!popup.contains(event.target)&&!insideTools(event.target))close();};
        if(doc===document&&onFloor)doc.addEventListener('click',onActions,true);
        doc.addEventListener('pointerup',selected);doc.addEventListener('dblclick',double);
        doc.addEventListener('keydown',escape);doc.addEventListener('pointerdown',outside,true);
        doc.addEventListener('load',schedule,true);
        if(doc!==document && host.MutationObserver){localObserver=new host.MutationObserver(changed);localObserver.observe(doc.body,{childList:true,subtree:true});}
        documents.set(doc,()=>{
            if(doc===document&&onFloor)doc.removeEventListener('click',onActions,true);
            doc.removeEventListener('pointerup',selected);doc.removeEventListener('dblclick',double);
            doc.removeEventListener('keydown',escape);doc.removeEventListener('pointerdown',outside,true);
            doc.removeEventListener('load',schedule,true);localObserver?.disconnect();localStyle?.remove();
        });
    }
    function decorate(doc,images=doc.querySelectorAll?.('img[data-avs-art-id]')??[]) {
        // ST's message sanitizer prefixes CSS classes with "custom-". The
        // saved image ID survives; imageMenu still verifies chat, ID and path.
        for (const image of images) {
            const known=decorations.get(image);
            if(known?.frame===image.parentNode)continue;
            if(known){known.frame.onclick=known.more.onclick=null;if(known.swap)known.swap.onclick=null;known.frame.remove();decorations.delete(image);}
            const old=image.closest?.('.avs-inline-image-tools');
            if(old?.parentNode){old.parentNode.insertBefore(image,old);old.remove();}
            const frame=doc.createElement('span'),more=doc.createElement('button');
            frame.className='avs-inline-image-tools';
            more.className='avs-inline-menu-button';more.type='button';more.textContent='⋯';
            more.setAttribute('aria-label','正文配图操作');more.title='重画、修改、查看参数或移除';
            image.parentNode?.insertBefore(frame,image);frame.append(image,more);
            more.onclick=event=>{event.preventDefault();event.stopPropagation();try{imageMenu(image,doc);}catch(error){fail(error);}};
            frame.onclick=event=>{
                if(event.target!==image)return;
                event.preventDefault();event.stopPropagation();
                try{imageMenu(image,doc,true);}catch(error){fail(error);}
            };
            const record={frame,more};decorations.set(image,record);
            if(eligible){
                let placement;
                try{
                    const saved=snapshot(indexFor(image,doc));
                    placement=artEntries(context(),saved.index).find(e=>e?.id===image.dataset.avsArtId&&e.swipe===saved.swipe);
                }catch{continue;}
                if(!placement?.asset?.startsWith('image:'))continue;
                void eligible(placement.asset.slice(6)).then(ok=>{
                    if(!ok||disposed||decorations.get(image)!==record||image.parentNode!==frame)return;
                    const swap=doc.createElement('button');record.swap=swap;
                    swap.className='avs-inline-swap';swap.type='button';swap.textContent='换画风';
                    swap.title='只生成新版本，保留正文原图';
                    swap.onclick=async event=>{
                        event.preventDefault();event.stopPropagation();if(swap.disabled)return;
                        swap.disabled=true;
                        try{await imageMenu(image,doc,'restyle');}catch(error){fail(error);}
                        finally{swap.disabled=false;}
                    };
                    frame.append(swap);
                }).catch(()=>{}); // Viewing and the original image menu remain available.
            }
        }
    }
    const dirty=new Set();
    let fullScan=true;
    function scan() {
        scanPending=false;if(disposed)return;
        if(floorBar&&!floorBar.isConnected)removeBar();
        for(const [image,{more,frame,swap}]of decorations)if(image.isConnected===false){if(swap)swap.onclick=null;frame.onclick=more.onclick=null;decorations.delete(image);}
        const all=fullScan;fullScan=false;
        if(all)decorate(document);
        else for(const image of dirty){
            if(image.isConnected)decorate(image.ownerDocument,[image]);
        }
        dirty.clear();
        for (const [frame,record] of frames) {
            let current;try{current=frame.contentDocument;}catch{}
            if(frame.isConnected===false || current!==record.document){documents.get(record.document)?.();documents.delete(record.document);frame.removeEventListener('load',record.load);frames.delete(frame);}
        }
        if(!all)return;
        for (const frame of document.querySelectorAll?.('#chat iframe') ?? []) {
            if (frame.closest?.('[hidden],[aria-hidden="true"]')) continue;
            let child;try{child=frame.contentDocument;if(!child?.body)continue;void child.location?.href;}catch{continue;}
            attachDocument(child);decorate(child);
            if(!frames.has(frame)){
                const load=()=>schedule();frame.addEventListener('load',load);frames.set(frame,{document:child,load});
            }
        }
    }
    function changed(records){
        for(const record of records){
            for(const node of [...record.addedNodes,...record.removedNodes]){
                if(node.nodeType!==1)continue;
                if(node.matches('iframe')||node.querySelector('iframe'))return schedule();
                if(node.matches('img[data-avs-art-id]'))dirty.add(node);
                for(const image of node.querySelectorAll('img[data-avs-art-id]'))dirty.add(image);
            }
        }
        if(dirty.size)schedule(null,true);
    }
    function schedule(event,partial=false) {
        if(event?.type==='load'&&event.target?.tagName!=='IFRAME')return;
        if(!partial)fullScan=true;
        if(scanPending||disposed)return;scanPending=true;
        if(host.requestAnimationFrame&&!document.hidden)host.requestAnimationFrame(scan);
        else host.setTimeout(scan,50);
    }
    function bind() {
        if(bound||disposed)return;bound=true;
        style=document.createElement('style');style.textContent=`
.avs-inline-image-tools>.avs-inline-swap{display:flex;align-items:center;justify-content:center;gap:7px;min-height:44px;min-width:44px;max-width:100%;padding:6px 16px;margin:6px 0 2px auto;border:1px solid var(--avs-theme-line,#b7dceb);border-radius:12px;color:var(--avs-theme-accent,#10648b);background:var(--avs-theme-surface,#f3fbff);font:600 14px/1.4 "AVS UI Sans",system-ui,sans-serif;cursor:pointer;touch-action:manipulation}.avs-inline-swap:before{content:"";width:15px;height:15px;flex:none;border-radius:50%;background:conic-gradient(from 20deg,#0ca4bd,#508fee,#936ec9,#f79092,#f4c866,#0ca4bd);mask:radial-gradient(transparent 32%,black 38%)}.avs-inline-swap:focus-visible{outline:2px solid #2babe5;outline-offset:2px}
.avs-inline-image-tools{display:inline-block;position:relative;max-width:100%;vertical-align:middle}.avs-inline-image-tools>img[data-avs-art-id]{display:block;max-width:100%;height:auto}.avs-inline-menu-button{position:absolute;top:8px;right:8px;min-width:44px;min-height:44px;border:1px solid #b9deee;border-radius:9px;background:#ffffffed;color:#3b7195;font-size:21px;cursor:pointer}.avs-inline-popup{position:fixed;z-index:2147483645;max-width:min(300px,calc(100vw - 16px));max-height:calc(100vh - 16px);overflow:auto;border:1px solid #b8dce9;border-radius:10px;background:#fff;color:#24415d;box-shadow:0 8px 36px #153f553d;padding:8px;font:12px/1.6 "AVS UI Sans",system-ui,sans-serif}.avs-inline-popup p{margin:6px 8px 8px;font-size:11px;white-space:normal}.avs-inline-popup button{display:block;width:100%;min-height:44px;text-align:left;border:0;border-radius:6px;background:transparent;color:inherit;padding:8px 12px;font:inherit;cursor:pointer}.avs-inline-popup button:hover,.avs-inline-popup button:focus-visible{background:#d9f0fc;outline:2px solid #70c3e5}`;
        style.textContent+='dialog.avs-art-viewer{box-sizing:border-box;position:fixed;inset:calc(var(--avs-visible-top,0px) + 16px) auto auto calc(var(--avs-visible-left,0px) + var(--avs-visible-width,100vw)/2);margin:0;transform:translateX(-50%);width:min(920px,calc(var(--avs-visible-width,100vw) - 32px));height:calc(var(--avs-visible-height,100dvh) - 42px);border:1px solid #9acbe4;border-radius:12px;padding:8px;background:#152636;color:#fff;overflow:hidden}.avs-art-viewer::backdrop{background:#0c1727bd}.avs-art-viewer header{display:flex;justify-content:space-between;gap:10px}.avs-art-viewer button{background:#e7f6ff;color:#224e69;border-radius:7px;min-width:70px;height:44px;border:0}.avs-art-viewer>div{height:calc(100% - 52px);margin-top:8px;overflow:auto}.avs-art-viewer img{width:100%;height:100%;object-fit:contain}.avs-art-viewer.native img{width:auto;height:auto;max-width:none;max-height:none}';
        document.head.append(style);attachDocument(document);scan();
        if(host.MutationObserver){observer=new host.MutationObserver(changed);observer.observe(document.querySelector('#chat')??document.body,{childList:true,subtree:true});}
    }
    return {bind,showSelection(index,text,options={}){try{return selectionMenu(index,text,options);}catch(error){fail(error);return null;}},
        refresh:schedule,close,dispose(){
            disposed=true;observer?.disconnect();close();removeBar();style?.remove();viewer?.close();
            for(const remove of documents.values())remove();documents.clear();
            for(const [frame,{load}]of frames)frame.removeEventListener('load',load);frames.clear();
            for(const [image,{frame,more,swap}]of decorations){if(swap)swap.onclick=null;frame.onclick=null;more.onclick=null;if(image.parentNode===frame&&frame.parentNode)frame.parentNode.insertBefore(image,frame);frame.remove();}
            dirty.clear();decorations.clear();
        }};
}
