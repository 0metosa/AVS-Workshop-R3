// Session-only navigation. Never serialize input values, excerpts or temporary dialogs.
const labels={draw:'插画',poster:'海报',comic:'漫画',prompts:'提示词',tasks:'任务',gallery:'作品库',styles:'画风',settings:'设置'};
const secondary=key=>key==='settings'||key==='styles';

export function setupNavigation({host,dialog,field,scope}){
    const view=field('scroll'),toggle=field('pageMenu'),nav=field('creationNav');
    let visit,rev=0,id,low=false;
    const current=()=>dialog.dataset.activePage;
    const valid=()=>visit?.scope&&visit.scope===scope();
    function collapse(){
        toggle.setAttribute('aria-expanded','false');
        dialog.removeAttribute('data-menu-open');
    }
    // An ephemeral, bounded breadcrumb for this visible window. Only page ids
    // and scroll positions are kept. Do not retain drafts, chat text or inputs.
    const trail=[];
    let restoring=null,inBack=false,currentKey,primed=false;
    function rememberStep(from,to){
        if(!dialog.open||from===to)return;
        const key=scope();
        if(currentKey!==key){trail.length=0;restoring=null;currentKey=key;}
        if(inBack||primed)return;
        if(secondary(from)&&valid()&&to===visit.page) {
            const at=trail.findLastIndex(item=>item.page===to);
            if(at!==-1){restoring=trail[at];trail.length=at;return;}
        }
        trail.push({page:from,scroll:view.scrollTop});
        if(trail.length>24)trail.shift();
    }
    function stepBack(go,leaveWindow){
        if(dialog.hasAttribute('data-menu-open')){collapse();toggle.focus({preventScroll:true});return;}
        if(currentKey!==scope()){reset();host.__AVS_UI_THEME__?.links?.forget(dialog);}
        const step=trail.pop();
        if(!step){leaveWindow();return;}
        restoring=step;inBack=true;
        try{go(step.page);}finally{inBack=false}
    }
    function arrive(page,done){
        const prev=restoring;
        restoring=null;
        const active=dialog.open&&!primed;
        if(active&&lastPage!==page)host.__AVS_UI_THEME__?.links?.motion(view,!!prev);
        lastPage=page;primed=false;
        if(!active||prev?.page!==page||currentKey!==scope())return;
        const now=rev,expected=scope();
        const same=()=>rev===now&&dialog.open&&scope()===expected&&current()===page;
        view.scrollTop=prev.scroll;
        const first=view.scrollTop;
        Promise.resolve(done).then(()=>host.requestAnimationFrame(()=>{
            if(same()&&Math.abs(view.scrollTop-first)<2)view.scrollTop=prev.scroll;
        }),()=>{});
        dialog.querySelector('.studio-brand-header [data-av-nav=back]')?.focus({preventScroll:true});
    }
    let lastPage;
    function entry(poster=false){reset();primed=poster;currentKey=scope();lastPage=current();}
    function reset(){
        trail.length=0;restoring=null;primed=false;currentKey=undefined;lastPage=undefined;
        ++rev;visit=undefined;collapse();
        if(id)host.cancelAnimationFrame(id);
    }
    function fit(h){
        const next=h<535;
        if(next!==low)collapse();
        low=next;
        dialog.toggleAttribute('data-compact',low);
        toggle.hidden=!low;
        const editor=host.document.activeElement;
        if(!dialog.open||!view.contains(editor)||!editor.matches('input,select,textarea'))return;
        host.requestAnimationFrame(()=>{
            if(!dialog.open||host.document.activeElement!==editor)return;
            const r=editor.getBoundingClientRect(),v=view.getBoundingClientRect();
            if(r.top<v.top+3||r.bottom>v.bottom-3)
                view.scrollTop+=r.top-v.top-Math.max(4,(v.height-r.height)/2);
        });
    }
    toggle.onclick=()=>{
        if(dialog.hasAttribute('data-menu-open')){collapse();return;}
        dialog.setAttribute('data-menu-open','');
        toggle.setAttribute('aria-expanded','true');
    };
    dialog.addEventListener('cancel',e=>{
        if(e.target===dialog&&dialog.hasAttribute('data-menu-open')){e.preventDefault();collapse();toggle.focus({preventScroll:true});}
    });
    dialog.addEventListener('close',e=>{if(e.target===dialog)reset();});
    const setText=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
    function leave(from,to){
        rememberStep(from,to);
        ++rev;collapse();
        if(!secondary(to)){
            if(!secondary(from)||to!==visit?.page)visit=undefined;
            return;
        }
        if(!secondary(from)&&dialog.open){
            const top=view.getBoundingClientRect().top;
            const elements=Array.from(view.querySelectorAll('section[data-page]:not([hidden]) :is(input,textarea,button,select,summary)[data-field]'));
            const node=elements.find(el=>{
                const b=el.getBoundingClientRect();
                return b.height>0&&b.bottom>top+8&&b.top<top+view.clientHeight;
            });
            visit={page:from,scope:scope(),scroll:view.scrollTop,node,offset:node?node.getBoundingClientRect().top-top:0};
        }
    }
    function back(fallback){return valid()?visit.page:fallback;}
    function enter(page,origin,done,fallback){
        arrive(page,done);
        const target=back(fallback);
        setText(field('setupBack'),'返回'+labels[target]);
        setText(field('styleBack'),'使用当前画风，返回'+labels[target]);
        setText(toggle,labels[page]+' ▾');
        if(secondary(page))return;
        const ticket=rev,place=visit;
        visit=undefined;
        if(!place||!place.scope||origin||place.page!==page||place.scope!==scope())return;
        const check=()=>ticket===rev&&dialog.open&&current()===page&&scope()===place.scope;
        const position=()=>{
            if(!check())return;
            // When the setup warning disappears keep the same control under the user's eye.
            const b=place.node?.isConnected?place.node.getBoundingClientRect():null;
            const desired=place.scroll>8&&b?.height ?view.scrollTop+b.top-view.getBoundingClientRect().top-place.offset:place.scroll;
            view.scrollTop=Math.max(0,Math.min(desired,view.scrollHeight-view.clientHeight));
        };
        position();
        const x=view.scrollTop;
        Promise.resolve(done).then(()=>{
            if(!check()||Math.abs(x-view.scrollTop)>2)return;
            id=host.requestAnimationFrame(()=>{if(Math.abs(x-view.scrollTop)<=2)position();});
        },()=>{ /* The owner reports errors, and a failed load must not scroll another page. */ });
        const focus=low?toggle:nav.querySelector('[aria-pressed=true]')||dialog.querySelector('.studio-nav [aria-pressed=true]');
        if(!host.document.activeElement?.getClientRects().length)focus?.focus({preventScroll:true});
    }
    return {leave,enter,reset,fit,back,entry,stepBack};
}

// The six controls read the same cell rectangles as the comic exporter.
export function layoutStrip(layouts){
    return '<div class="avs-layout-strip" role="group" aria-label="快速选择每页版式">'+Object.entries(layouts).map(([id,spec])=>{
        const rects=spec.cells.map(([x,y,w,h])=>'<rect x="'+(2+x*34)+'" y="'+(2+y*42)+'" width="'+(34*w-2.6)+'" height="'+(42*h-2.6)+'" rx="1.5"/>').join('');
        return '<button type="button" data-lock data-layout-choice="'+id+'" aria-label="'+spec.name+'" title="'+spec.name+'" aria-pressed="false"><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 36 44">'+rects+'</svg></button>';
    }).join('')+'</div>';
}
export function portraitMark(key){
    const symbol={
        head:'<circle cx="20" cy="13" r="7"/><path d="M8 30q1-8 12-8t12 8"/>',
        half:'<circle cx="20" cy="9" r="4"/><path d="M12 30v-8q0-7 8-7t8 7v8M16 23v7m8 0v-7"/>',
        full:'<circle cx="20" cy="6" r="3"/><path d="M14 19l2-6q4-3 8 0l2 6m-8-4v6l-2 9m6-15v6l2 9m-6-10h4"/>',
        environment:'<circle cx="13" cy="17" r="2.5"/><path d="M9 29v-4q0-4 4-4t4 4v4m1-7 7-11 10 11M5 18l5-7 3 4"/><circle cx="29" cy="6" r="2"/>'
    };
    return '<svg aria-hidden="true" viewBox="0 0 40 34" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path opacity=".45" d="M3 10V2h7m20 0h7v8M3 24v8h7m20 0h7v-8"/>'+symbol[key]+'</svg>';
}
