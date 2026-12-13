// Shared by 02 and the workshop. Only AVS surfaces participate. No browser history,
// global back-key handlers, simulated Escape presses or writes to the host.
export function installPanelLinks(host,reduced) {
    const doc=host.document;
    const selector=['dialog#avs-illustration-studio','dialog.studio-library-window','dialog.studio-prompt-review',
        'dialog.avs-academy-confirm','dialog.avs-q-modal','.avs-inline-popup[role=menu]','#avs-v4-floating-inspector .avs4l-panel','dialog.avs-art-viewer','#avs-reply-reading-view',
        '#avs-v4-api-modal','#avs-v4-choice-picker','#avs-v4-range-scan-modal',
        '#avs-mascot-v4-root .dialog','#avs-mascot-v4-root .avs-portrait-picker'].join(',');
    const parents=new WeakMap(), controls=new WeakMap(),shown=new WeakSet();
    let pointer=null,disposed=false;
    const glyph=d=>'<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>';
    function mark(btn,role) {
        if(btn.dataset.avNav===role)return;
        const label=btn.getAttribute('aria-label')||btn.title||(role==='back'?'返回':'关闭');
        btn.dataset.avNav=role;btn.setAttribute('aria-label',label);btn.title=label;
        btn.innerHTML=glyph(role==='back'?'M15.6 4.8 8.4 12l7.2 7.2':'M5.5 5.5l13 13m0-13-13 13');
    }
    function point(e){
        if(!e.target?.closest?.(selector+',#avs-mascot-v4-root .pet,#avs-illustration-studio-open,.avs-floor-actions,.avs-inline-popup'))return;
        if(e.target.closest('[data-av-nav]'))return;
        const origin=e.target.closest('button,summary,[role=button]')||e.target,b=origin.getBoundingClientRect();
        pointer={x:e.detail&&e.clientX?e.clientX:b.x+b.width/2,y:e.detail&&e.clientY?e.clientY:b.y+b.height/2,time:host.performance.now()};
    }
    function origin(node){
        const recent=pointer&&host.performance.now()-pointer.time<800;
        const b=node.getBoundingClientRect(),clamp=n=>Math.max(0,Math.min(100,n))+'%';
        node.style.setProperty('--avs-from-x',recent?clamp((pointer.x-b.x)*100/Math.max(b.width,1)):'50%');
        node.style.setProperty('--avs-from-y',recent?clamp((pointer.y-b.y)*100/Math.max(b.height,1)):'20%');
    }
    const moving=new WeakMap();
    function motion(node,reverse=false){
        if(!node?.isConnected)return;
        const prior=moving.get(node);if(prior)prior.cancel();
        if(reduced()||!node.animate)return;
        origin(node);
        const x=(parseFloat(node.style.getPropertyValue('--avs-from-x'))-50)*.21;
        const y=(parseFloat(node.style.getPropertyValue('--avs-from-y'))-50)*.25;
        const pivot=reverse?'12% 15%':'var(--avs-from-x) var(--avs-from-y)';
        // Never scale a 44px hit target while changing tabs. Let the page enter
        // from the press position, and reserve zoom for opening a window.
        const anim=node.animate([
            {opacity:reverse?.45:.25,transform:reverse?'translateX(-13px)':'translate('+x+'px,'+y+'px)',transformOrigin:pivot},
            {opacity:1,transform:'none',transformOrigin:pivot}],
            {duration:reverse?215:292,easing:'cubic-bezier(.19,.87,.28,1)',fill:'none'});
        moving.set(node,anim);
        anim.onfinish=anim.oncancel=()=>{if(moving.get(node)===anim)moving.delete(node)};
    }
    function remember(panel,restore){if(panel&&typeof restore==='function')parents.set(panel,restore)}
    function exit(panel,close,goBack) {
        if(disposed||!panel?.isConnected||close?.disabled||close?.getAttribute('aria-disabled')==='true')return;
        if(panel.id==='avs-v4-range-scan-modal'&&panel.querySelector('[data-start]')?.disabled){
            const note=panel.querySelector('[data-progress]');
            if(note)note.textContent='扫描进行中。如需停止，请用下方的取消按钮。';
            return;
        }
        const callback=goBack&&parents.get(panel);
        close.click();
        // A busy operation can veto dismissal. Never bypass its own handler.
        if(panel.isConnected&&(!panel.matches('dialog')||panel.open))return;
        parents.delete(panel);
        if(callback)callback();
    }
    const make=(role,handler)=>{
        const b=doc.createElement('button');b.type='button';mark(b,role);b.addEventListener('click',handler);return b;
    };
    function wire(panel){
        if(!panel.isConnected||panel.matches('dialog:not([open])'))return;
        const primary=panel.id==='avs-illustration-studio'||panel.matches('#avs-mascot-v4-root .dialog');
        if(!shown.has(panel)){
            origin(panel.querySelector(':scope>section[role=dialog]')||panel);
            shown.add(panel);
        }
        if(controls.get(panel)?.bar.isConnected)return;
        if(primary){
            const bar=panel.querySelector(':scope>.head,:scope>.studio-brand-header');
            if(!bar?.matches('.head,.studio-brand-header'))return;
            const left=bar.querySelector(':scope>button:first-child'),right=bar.querySelector(':scope>button:last-child');
            if(!left||!right)return;
            mark(left,'back');mark(right,'close');bar.dataset.avBar='home';controls.set(panel,{bar});return;
        }
        let bar,button,cancel,backOriginal=false;
        switch(panel.id){
        case 'avs-v4-api-modal':
            button=panel.querySelector('[aria-label="关闭API设置"],.avs-api-close');
            bar=button?.parentElement;break;
        case 'avs-v4-range-scan-modal':
            bar=panel.querySelector('.avs-archive-scan-scroll>h3');cancel=panel.querySelector('[data-close]');break;
        case 'avs-v4-choice-picker':
            bar=panel.querySelector('.avs-academy-heading');cancel=panel.querySelector('.avs-academy-actions>button:last-child');break;
        case 'avs-reply-reading-view':
            bar=panel.firstElementChild;button=bar?.querySelector('button');break;
        default:
            if(panel.matches('.avs-inline-popup')){
                bar=panel.querySelector(':scope>p');cancel=panel.querySelector(':scope>button:last-child');
                if(cancel?.textContent!=='收起')return;
            }else if(panel.matches('.avs4l-panel')){
                bar=panel.querySelector('.avs4l-head');button=bar?.querySelector('button');
            }else if(panel.matches('.avs-q-modal')){
                bar=panel.querySelector('.t-wrap>h3,.q-content>h3');
                cancel=panel.querySelector('.t-actions>button:first-child,.q-actions>button:first-child');
            }else if(panel.matches('.avs-name-choice')){
                bar=panel.querySelector(':scope>h2');cancel=panel.querySelector('[data-cast-cancel]');
            }else{
                bar=panel.querySelector(':scope>header,:scope>.portrait-bar');
                if(!bar)return;
                if(panel.matches('.avs-art-viewer'))button=bar.lastElementChild;
                else if(panel.matches('.studio-comic-reader'))button=bar.querySelector('[data-close]');
                else if(panel.matches(".avs-academy-picker"))button=bar.querySelector("button");
                else if(panel.matches(".avs-academy-confirm,.avs-borrow-choice"))cancel=panel.querySelector("footer>button:first-child");
                else button=bar.querySelector('button');
                backOriginal=!!button&&button.matches('[data-review-back],[data-field=drawBriefBack],[data-field=chatArtBack],[data-field=revisionBack],[data-field=editImageBack],[data-field=closeImageLibrary],[data-field=closeComicLibrary]');
            }
        }
        const original=button||cancel;
        if(!bar||!original)return;
        if(bar.childElementCount===0){const span=doc.createElement('span');span.textContent=bar.textContent;bar.replaceChildren(span);}
        const step=()=>{
            const list=panel.querySelector('[data-reference-back]:not([hidden]),.avs4l-detail-head>button');
            if(list?.getClientRects().length){list.click();return}
            exit(panel,original,true);
        };
        const left=backOriginal?button:make('back',step);
        const right=button&&!backOriginal?button:make('close',()=>exit(panel,original,false));
        mark(left,'back');mark(right,'close');
        bar.dataset.avBar='modal';
        if(panel.matches('.avs-inline-popup')){
            for(const control of [left,right])control.setAttribute('role','menuitem');
        }
        if(bar.firstElementChild!==left)bar.prepend(left);
        if(bar.lastElementChild!==right)bar.append(right);
        controls.set(panel,{bar,left,right,original});
    }
    // Listen only for AVS dialog edges. Child additions inside a host chat
    // never trigger a full scan of the chat or change the host's controls.
    function inspect(n){
        if(n.nodeType!==1)return;
        if(n.matches(selector))wire(n);
        if(n.childElementCount)for(const p of n.querySelectorAll(selector))wire(p);
        const parent=n.parentElement?.closest(selector);
        if(parent&&!controls.get(parent)?.bar.isConnected)wire(parent);
    }
    const observer=new host.MutationObserver(records=>{
        for(const r of records){
            if(r.type==='attributes'){
                if(!r.target.matches(selector))continue;
                if(r.target.open)wire(r.target);else{shown.delete(r.target);parents.delete(r.target);}
            }else for(const n of r.addedNodes)inspect(n);
        }
    });
    observer.observe(doc.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
    doc.addEventListener('click',point,true);
    doc.addEventListener('pointerup',point,true);
    for(const n of doc.querySelectorAll(selector))wire(n);
    return {remember,exit,wire,motion,forget:panel=>parents.delete(panel),
        destroy(){disposed=true;observer.disconnect();doc.removeEventListener('click',point,true);doc.removeEventListener('pointerup',point,true);}};
}
