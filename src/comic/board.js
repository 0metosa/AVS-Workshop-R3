import {panelBlocking,setPanelBlocking,continuityIssues,currentFrameNotes,blockingSummary} from './continuity.js';

const short=(value,length=42)=>{
    const chars=Array.from(String(value??'').trim().replace(/\s+/g,' '));
    return chars.length>length?chars.slice(0,length).join('')+'…':chars.join('');
};
const place=(n,size)=>'第 '+(Math.floor(n/size)+1)+' 页第 '+(n%size+1)+' 格';
const describe=(issue,size)=> (issue.from===issue.to?'':place(issue.from,size)+' → ')+place(issue.to,size)+' · '+issue.message;

// Only update a single frame. The rendered art and its history stay intact until a redraw succeeds.
export function previewFrameEdit(panels,index,raw) {
    const old=panels[index];
    if(!old)throw Error('这格已经移动，请重新选择。');
    const next=setPanelBlocking(old,raw);
    const changesPicture=next.scene!==old.scene||currentFrameNotes(old)!==currentFrameNotes(next);
    const replacement=changesPicture&&old.imageId?{...next,artNeedsUpdate:true}:next;
    const result=panels.slice();result[index]=replacement;
    const before=continuityIssues(panels),after=continuityIssues(result);
    const same=(a,b)=>a.from===b.from&&a.to===b.to&&a.code===b.code&&a.message===b.message&&a.explained===b.explained;
    const resolved=before.filter(a=>a.to>=index&&!after.some(b=>same(a,b)));
    const related=after.filter(a=>a.from===index||a.to===index||a.to>index&&!before.some(b=>same(a,b)));
    return {panels:result,changesPicture,resolved,related};
}

export function createComicBoard({host,field,busy,current,select,save,status}){
    const {document}=host;
    // Key unsaved forms by the in-memory work session and stable frame, never by title or floor.
    const states=new WeakMap();
    function state(target,size){
        const work=target.record.historyId;
        if(!states.has(target)||states.get(target).work!==work)states.set(target,{work,drafts:new Map(),size});
        return states.get(target);
    }
    function requireApplied(target){
        if(!target?.record)return;
        const s=states.get(target);
        if(!s||s.work!==target.record.historyId||!s.drafts.size)return;
        const i=target.record.panels.findIndex(p=>s.drafts.has(p.id));
        if(i>=0)throw Error(place(i,s.size)+'的衔接修改还没保存，请先保存或撤销。');
    }
    let controls=[],pending=false,refreshActions=()=>{};
    function availability(){
        for(const el of controls)el.disabled=pending||busy();
        refreshActions();
    }
    function node(parent,tag,cls,text){
        const el=document.createElement(tag);
        if(cls)el.className=cls;
        if(text!=null)el.textContent=text;
        parent.append(el);
        return el;
    }
    function mark(el,property,value=''){
        if(el.dataset)el.dataset[property]=String(value);
    }
    function control(el){mark(el,'lock');controls.push(el);return el;}
    function render(target,size){
        const root=field('comicStoryboard');
        if(!root)return;
        const {record,panel:id,page}=target,panels=record.panels;
        const index=panels.findIndex(p=>p.id===id);
        if(index<0)return;
        const frame=panels[index],start=page*size,end=start+size;
        const s=state(target,size),drafts=s.drafts;
        const eligible=()=>target===current()&&target.record===record&&target.panel===id;
        const active=()=>eligible()&&!busy()&&!pending;
        const wasOpen=s.last===id&&root.querySelector?.('[data-avs-blocking]')?.open;
        s.last=id;
        const button=(parent,title,click)=>{
            const el=control(node(parent,'button','',title));el.type='button';
            el.onclick=()=>{if(active())return click();};
            return el;
        };
        controls=[];refreshActions=()=>{};
        root.replaceChildren();
        mark(root,'avsBoard');
        const heading=node(root,'div','avs-board-head');
        node(heading,'strong','','第 '+(page+1)+' / '+record.pages+' 页');
        node(heading,'span','studio-note',record.readingDirection==='rtl'?'从右往左':'从左往右');
        const go=i=>{
            if(!panels[i])return;
            select(target,i);
            root.querySelector?.('[data-avs-frame="'+i+'"]')?.focus?.({preventScroll:true});
        };
        const issues=continuityIssues(panels);
        const notice=node(root,'div','avs-board-alerts');
        const otherDraft=panels.findIndex((p,i)=>i!==index&&drafts.has(p.id));
        if(otherDraft>=0)button(notice,place(otherDraft,size)+'未保存 · 返回修改',()=>go(otherDraft));
        const otherIssue=issues.find(q=>!q.explained&&(q.to<start||q.to>=end));
        if(otherIssue)button(notice,place(otherIssue.to,size)+' · 核对衔接',()=>go(otherIssue.to));

        const list=node(root,'div','avs-board-list');
        for(let i=start;i<end;i++){
            const panel=panels[i],scene=panel.scene,block=panelBlocking(panel);
            const card=button(list,null,()=>go(i));mark(card,'avsFrame',i);
            card.setAttribute?.('aria-pressed',String(index===i));
            const top=node(card,'span','avs-board-title');
            const role=block.role||panel.beat;
            node(top,'strong','','第 '+(i-start+1)+' 格'+(role?' · '+short(role,18):''));
            const rescue=target.rescue?.index===i?target.rescue.state:null;
            const progress=rescue==='accepted'?'待取回':rescue==='unknown'?'待核对':rescue==='ready'||target.pending?.has(panel.imageId)?'待保存':!panel.imageId?'待画':panel.artNeedsUpdate?'已改稿':'已画';
            node(top,'span','avs-board-state',progress);
            const cast=scene.characters??[];
            const name=r=>block.actors.find(a=>a.id===r.archiveId)?.label||r.label||r.name||r.archiveId;
            const names=cast.map(name).filter(Boolean);
            const action=block.actors.filter(a=>a.action).map(a=>a.label+' '+a.action).join('，');
            const context=[short(scene.shot?.framing,36),short(names.join('、'),42)].filter(Boolean).join(' · ');
            if(context)node(card,'span','studio-note',context);
            node(card,'span','',short(action||scene.sourceQuote||scene.base||panel.beat,58)||'待补画面');
            const lines=(panel.letters??[]).filter(l=>l.text?.trim()).map(l=>{
                const person=l.speaker&&cast.find(r=>r.id===l.speaker||r.archiveId===l.speaker);
                const speaker=person?name(person):l.speaker;
                return speaker?speaker+' · '+l.text:l.text;
            });
            if(lines.length)node(card,'span','avs-board-line',short(lines.join('　'),52));
            const conflict=issues.find(v=>v.to===i&&!v.explained);
            if(conflict)node(card,'span','avs-board-warning','待核对 · '+short(conflict.message,46));
            else if(block.change)node(card,'span','studio-note','已说明 · '+short(block.change,42));
        }
        const jump=name=>{
            const input=field(name);if(!input)return;
            for(let a=input.parentElement;a&&a!==field('comicEditor');a=a.parentElement)if(a.tagName==='DETAILS')a.open=true;
            const focus=name==='comicLetters'?input.querySelector?.('textarea')??field('comicAddLetter'):input;
            focus?.scrollIntoView?.({block:'center'});focus?.focus?.({preventScroll:true});
        };
        const actionStart=controls.length;
        const actions=node(root,'div','avs-board-pair');
        button(actions,'改第 '+(index-start+1)+' 格画面',()=>jump('comicScene'));
        button(actions,'改第 '+(index-start+1)+' 格对白',()=>jump('comicLetters'));

        const section=node(root,'details','avs-board-details');mark(section,'avsBlocking');
        const summary=node(section,'summary');
        section.open=!!wasOpen||drafts.has(id);
        const form=node(section,'div','avs-board-form');
        if(target.rescue||target.stale)node(form,'p','avs-board-warning',target.rescue?'请先处理未完成的画格，再修改衔接。':'原回复已变更，此处分镜只可查看。');
        const quote=frame.scene.sourceQuote;
        if(quote)node(form,'p','studio-note','原文 · '+quote);
        if(frame.beat)node(form,'p','studio-note','分镜 · '+frame.beat);
        if(frame.continuity)node(form,'p','studio-note','原有要求 · '+frame.continuity);
        const base=panelBlocking(frame),draft=drafts.get(id);
        const raw=structuredClone(draft?.raw??base);
        const original=draft?.original??JSON.stringify(base);
        function input(parent,owner,key,title,max,choices){
            const label=node(parent,'label','',title);
            const inp=control(node(label,choices?'select':'input'));mark(inp,'blockField',key);
            if(choices){
                for(const [value,label] of choices)node(inp,'option','',label).value=value;
            }else{inp.type='text';inp.maxLength=max;}
            inp.value=owner[key]??'';
            const track=()=>{
                if(!active())return;
                owner[key]=inp.value;
                if(JSON.stringify(raw)===original)drafts.delete(id);
                else drafts.set(id,{raw,original});
                showImpact();
            };
            inp.oninput=track;inp.onchange=track;
        }
        const timing=node(form,'div','avs-board-pair');
        input(timing,raw,'role','节奏（如铺垫）',32);
        input(timing,raw,'space','场景代号',32);
        input(form,raw,'axis','镜头轴线',64);
        node(form,'p','studio-note','同一时空用同一代号。未知留空，手上没有物品写“空手”，多件用“、”分开。'+(frame.scene.userDirected?'':'改手持或动作会更新本格姿势，请复核。'));
        for(const actor of raw.actors){
            const entry=node(form,'div','avs-board-actor');mark(entry,'blockActor',actor.id);
            node(entry,'strong','',actor.label);
            const side=node(entry,'div','avs-board-pair');
            input(side,actor,'side','画面站位',0,[['','未知'],['left','左'],['center','中'],['right','右']]);
            input(side,actor,'gaze','看向',80);
            input(entry,actor,'outfit','衣着',80);
            const hands=node(entry,'div','avs-board-pair');
            input(hands,actor,'left','本人左手',80);input(hands,actor,'right','本人右手',80);
            input(entry,actor,'action','动作和进度',80);
        }
        if(!raw.actors.length)node(form,'p','studio-note','本格没有可核对的角色编号。');
        input(form,raw,'change','刻意变化的原因（可留空）',160);
        if(frame.scene.userDirected)node(form,'p','studio-note','手写模式只记录衔接，不改你的提示词。');
        const impact=node(form,'div','avs-board-impact');impact.setAttribute?.('aria-live','polite');
        const buttons=node(form,'div','avs-board-pair');
        const reset=button(buttons,'撤销修改',()=>{drafts.delete(id);render(target,size);});
        let preview;
        const apply=button(buttons,'保存本格',async()=>{
            if(target.stale||target.rescue||!preview||!drafts.has(id))return;
            pending=true;availability();
            const entry=drafts.get(id),snapshot=preview.panels;
            drafts.delete(id);
            try{
                await save(target,work=>{
                    if(work!==record||!eligible())throw Error('分镜有变，请重新核对。');
                    return {...work,panels:snapshot};
                });
                if(target===current())status(target.unsaved?'本格暂存于当前页面，请勿刷新。':'本格已保存，其他画格保持原样。',target.unsaved?'warning':'success');
            }catch(error){
                drafts.set(id,entry);
                if(target===current())render(target,size);
            }finally{pending=false;availability();}
        });
        apply.className='studio-secondary';mark(apply,'avsApply');
        refreshActions=()=>{
            if(target.rescue||target.stale)for(let i=actionStart;i<controls.length;i++)controls[i].disabled=true;
            apply.disabled=!!target.stale||!!target.rescue||busy()||pending||!drafts.has(id)||!preview;
            reset.disabled=busy()||pending||!drafts.has(id);
        };
        function showImpact(){
            impact.replaceChildren();preview=undefined;
            const dirty=drafts.has(id);
            const count=issues.filter(q=>q.to===index&&!q.explained).length;
            summary.textContent='第 '+(index-start+1)+' 格 · 人物与道具衔接'+(dirty?' · 未保存':count?' · '+count+' 项待核对':'');
            try{
                if(original!==JSON.stringify(base))throw Error('本格信息已变，请撤销旧修改后再编辑。');
                preview=previewFrameEdit(panels,index,raw);
                const info=blockingSummary(preview.panels[index]);
                if(info)node(impact,'p','studio-note',info);
                for(const q of preview.related){
                    node(impact,'p',q.explained?'studio-note':'avs-board-warning',(q.explained?'已说明 · ':'核对 · ')+describe(q,size));
                }
                if(!dirty)return;
                for(const q of preview.resolved)if(!q.explained&&!preview.related.some(v=>v.code===q.code&&v.to===q.to))
                    node(impact,'p','studio-note','修改后不再提示 · '+describe(q,size));
                const effect=preview.changesPicture?(frame.imageId?'本格保留原图，确认后再重画。':'绘制本格时会采用新要求。'):'只改分镜记录。';
                node(impact,'p','studio-note',effect+'其他格不自动修改。');
            }catch(error){node(impact,'p','avs-board-warning',error.message);}
            finally{refreshActions();}
        }
        showImpact();availability();
    }
    return {render,availability,requireApplied};
}
