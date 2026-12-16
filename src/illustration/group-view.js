import {checkGroups,groupDraft,groupStore,groupBinding,checkBinding,resolveGroup,membership,outstanding} from './groups.js';
import {sourceAt} from '../scene.js';
import {archiveScope} from '../identity.js';
import {fandomCardKey} from '../fandom.js';

export function createGroupView({host,name,field,context,makeId,notify,busy,onModeChange,run,confirm,prepare,review,deliver,openImage,pictures,journal,validSource,stage}){
    const db=groupStore(host,name),doc=host.document;
    let current,loading=0,disposed=false;
    const owner=()=>{const c=context(),scope=archiveScope(c);return scope?JSON.stringify([scope,fandomCardKey(c)]):'';};
    const read=index=>sourceAt(context(),index);
    const active=s=>!disposed&&s&&s===current&&s.owner===owner();
    function assertActive(s){
        if(!active(s))throw Error('聊天已切换。原进度只保留在原聊天。');
    }
    function save(s){
        const version=s.book.version++;
        const copy=structuredClone({...s.book,version});
        const write=s.writes.then(()=>db.write(s.owner,copy));
        s.writes=write;
        write.catch(error=>{
            s.failed=true;
            if(active(s))notify('分组草稿未保存。'+error.message,'warning');
        });
        return write;
    }
    const safe=fn=>async(...args)=>{
        if(disposed||busy())return;
        try{await fn(...args);}catch(error){notify(error.message,'warning');}
    };
    function element(parent,tag,caption,cls){
        const el=doc.createElement(tag);if(caption!=null)el.textContent=caption;
        if(cls)el.className=cls;parent.append(el);return el;
    }
    function button(parent,caption,fn,attr){
        const b=element(parent,'button',caption);
        b.type='button';b.dataset.lock='';if(attr)b.setAttribute(attr,'');
        b.onclick=safe(fn);return b;
    }
    function summary(s){
        if(!active(s))return;
        const rows=s.book.rows;
        const count=rows.reduce((n,r)=>n+(r.selected?outstanding(r).length:0),0);
        const saved=rows.flatMap(r=>r.slots).filter(t=>t.phase==='saved').length;
        const sent=rows.flatMap(r=>r.slots).filter(t=>t.phase==='sent').length;
        field('groupSummary').textContent=rows.length+' 组 · 已保存 '+saved+' 张'+(sent?' · 已提交待核对 '+sent+' 张':'')+
            (s.failed?' · 分组存储异常，请重开工坊。':'');
        const primary=field('reviewGroups');
        primary.textContent='编写并审阅所选 '+count+' 张';
        primary.disabled=busy()||!count||s.failed;
        primary.hidden=!rows.some(r=>outstanding(r).length);
        field('recoverGroups').hidden=!sent;
        field('recoverGroups').disabled=busy()||s.failed;
        const toggle=field('groupSwitch');
        toggle.hidden=primary.hidden&&!sent;
        toggle.textContent=s.single?'继续分组':'先画单张';
        field('groupBox').dataset.single=String(!!s.single);
        onModeChange();
    }
    function render(s){
        if(!active(s))return;
        const list=field('groupList');
        list.replaceChildren();
        const rows=s.book.rows;
        field('groupBox').hidden=!rows.length||field('mode').value==='manual';
        for(const [i,row] of rows.entries()){
            const box=element(list,'section',null,'studio-stack avs-picture-group');
            box.dataset.avsGroup=row.id;
            const title=element(box,'label',null,'studio-check');
            const enabled=element(title,'input');
            enabled.type='checkbox';enabled.checked=row.selected;
            const todo=outstanding(row).length;
            const started=row.slots.some(t=>t.phase!=='open');
            enabled.disabled=!todo||busy();enabled.hidden=!todo;
            element(title,'strong','第 '+(i+1)+' 组 · 第 '+row.index+' 楼 · 回复 '+(row.swipe+1));
            enabled.onchange=()=>{if(active(s)&&!busy()){row.selected=enabled.checked;void save(s);summary(s);}};
            let resolved;
            try{resolved=resolveGroup(row,read(row.index));}
            catch(error){element(box,'p',error.message,'studio-note avs-group-warning');}
            if(resolved){
                const details=element(box,'details');
                element(details,'summary',resolved.selectedText.length>55?resolved.selectedText.slice(0,55)+'…':resolved.selectedText);
                for(const r of row.ranges)element(details,'p',(r.start+1)+'–'+r.end+'　'+resolved.visualText.slice(r.start,r.end),'studio-note');
            }
            const actions=element(box,'div',null,'avs-batch-actions');
            if(!started){
                const focus=element(box,'label','画面要求（可留空）');
                const input=element(focus,'textarea');
                input.setAttribute('data-group-focus','');input.maxLength=600;input.rows=2;input.value=row.focus;
                input.placeholder='例如只画她递出钥匙的手';
                input.oninput=()=>{if(active(s)&&!busy()){row.focus=input.value;void save(s);}};
                const count=element(actions,'label','张数');
                const select=element(count,'select');select.setAttribute('data-group-count','');
                for(let n=1;n<=4;n++)element(select,'option',n+' 张').value=n;
                select.value=String(row.count);
                select.onchange=()=>{if(active(s)&&!busy()){row.count=Number(select.value);row.slots=[];void save(s);summary(s);}};
                button(actions,row.forceCastChoice?'取消重选':'重选人物',()=>{
                    assertActive(s);row.forceCastChoice=!row.forceCastChoice;void save(s);render(s);
                },'data-group-cast');
                if(row.castChoices&&!row.forceCastChoice)button(actions,'清除人物选择',()=>{
                    assertActive(s);delete row.castChoices;void save(s);render(s);
                });
                if(row.forceCastChoice)element(box,'p','编写时会请你重新选择命中的档案。','studio-note');
            }else element(box,'p',row.count+' 张'+(row.focus?' · '+row.focus:''),'studio-note');
            if(row.slots.length){
                for(const [index,slot] of row.slots.entries()){
                    if(slot.phase==='saved'){
                        button(actions,'查看第 '+(index+1)+' 张',async()=>{
                            assertActive(s);
                            const image=await pictures.getImage(slot.id);
                            assertActive(s);
                            if(!image?.blob)throw Error('这张原图已不在本机图库，未重新生成。');
                            checkBinding(image,{slot,source:{key:slot.source,replyRevision:row.revision},group:groupBinding(s.book,row,index+1),scope:s.scope});
                            await openImage(image);
                        },'data-group-open');
                    }else if(slot.phase==='sent')element(box,'p','第 '+(index+1)+' 张已提交。请先取回或补保存。','studio-note');
                }
            }
            button(actions,started?'移出分组':'移除本组',async()=>{
                assertActive(s);
                if(started&&!await confirm('只移除这组的进度，保留图库作品和任务页待保存记录。',{title:'移出分组',accept:'确认移出'}))return;
                assertActive(s);
                s.book.rows=rows.filter(v=>v.id!==row.id);
                if(!s.book.rows.length)s.book.id=makeId();
                void save(s);render(s);
            },'data-group-delete');
            box.append(actions);
        }
        summary(s);
        if(busy())lock(true);
    }
    function lock(on){
        if(!current||!active(current))return;
        for(const control of field('groupList').querySelectorAll('button,input,select,textarea')){
            control.disabled=on||control.hidden;
        }
        summary(current);
    }
    async function sync(force=false){
        if(disposed)return;
        const key=owner();
        if(!force&&key&&!current?.failed&&current?.owner===key){
            if(!busy()&&!field('groupList').contains(doc.activeElement))render(current);
            else field('groupBox').hidden=!current.book.rows.length||field('mode').value==='manual';
            return;
        }
        const seq=++loading,previous=current;
        current=undefined;field('groupBox').hidden=true;field('groupList').replaceChildren();
        if(!key)return;
        try{
            await previous?.writes.catch(()=>{});
            const book=await db.read(key)??{version:0,id:makeId(),rows:[]};
            if(disposed||seq!==loading||key!==owner())return;
            checkGroups(book.rows);
            current={owner:key,scope:archiveScope(context()),card:fandomCardKey(context()),book,writes:Promise.resolve()};
            render(current);
        }catch(error){if(!disposed&&seq===loading)notify('分组暂时无法读取。'+error.message,'warning');}
    }
    async function add(source,ranges,split){
        if(!active(current))await sync();
        const s=current;
        assertActive(s);
        if(busy()||!validSource(source))throw Error('正文已改变或正在处理任务，请重新选择。');
        const fresh=(split?ranges.map(p=>[p]):[ranges]).map(parts=>groupDraft(source,parts,makeId,field('focus').value.trim()));
        const next=s.book.rows.concat(fresh);
        checkGroups(next);
        s.single=false;s.book.rows=next;render(s);
        await save(s);assertActive(s);
        field('groupBox').scrollIntoView({block:'start'});
    }
    async function produce(signal){
        const s=current;assertActive(s);await s.writes;assertActive(s);
        const jobs=membership(s.book,read);
        const valid=()=>active(s)&&jobs.every(item=>validSource(item.source));
        const ready=[];
        for(const job of jobs){
            const {row,index,source,todo}=job;
            signal.throwIfAborted();
            if(!valid())throw Error('原文已变化，请核对所选组。');
            let compiled;
            try{compiled=await prepare(source,row,todo,signal,index);}
            finally{
                if(compiled){
                    if(source.castChoices)row.castChoices=source.castChoices;
                    else delete row.castChoices;
                    row.forceCastChoice=false;
                }
                await save(s);
            }
            if(!valid())throw Error('编写期间正文发生变化，未提交。');
            for(const [i,entry] of compiled.entries()){
                const ordinal=todo[i]+1;
                const group=groupBinding(s.book,row,ordinal);
                const label='第 '+(index+1)+' 组 · 第 '+ordinal+' / '+row.count+' 张';
                const key=[s.book.id,row.id,ordinal,source.key,row.revision,row.focus];
                ready.push({source,row,index,group,entry:{...entry,label,reviewKey:key},scope:s.scope,card:s.card});
            }
        }
        try{await review(ready.map(v=>v.entry),signal,valid);}
        catch(error){if(active(s))render(s);throw error;}
        if(!valid())throw Error('审阅期间来源已变化，未提交。');
        signal.throwIfAborted();
        for(const item of ready){
            const row=item.row;
            if(!row.slots.length)row.slots=Array.from({length:row.count},()=>({id:makeId(),phase:'open',source:item.source.key}));
            item.slot=row.slots[item.group.ordinal-1];
        }
        await save(s);
        let done=0;
        try{
            for(const item of ready){
                signal.throwIfAborted();
                if(!valid())throw Error('原回复已变更，已停止其余组。');
                const slot=item.slot;
                if(slot.phase!=='open'||await pictures.getImage(slot.id)||await journal.read(slot.id))
                    throw Error('原任务已有记录，请取回原图，不再提交。');
                const checkpoint=async(phase='sent')=>{
                    if(phase==='open'){
                        if(slot.phase==='sent'&&!s.failed){slot.phase='open';await save(s);}
                        return;
                    }
                    if(!valid())throw Error('已切换聊天，请回到原聊天。');
                    slot.phase='sent';await save(s);
                };
                try{await deliver(item,signal,checkpoint);}
                catch(error){throw Error(item.entry.label+' · '+error.message);}
                slot.phase='saved';done++;await save(s);
            }
            notify('本次已保存 '+done+' 张插画，点各组的「查看」可打开原图。');
        }finally{if(active(s))render(s);}
    }
    async function recover(signal){
        const s=current;assertActive(s);await s.writes;
        let total=0;
        try{
            for(const [i,row] of s.book.rows.entries())for(const [n,slot] of row.slots.entries()){
                if(slot.phase!=='sent')continue;
                assertActive(s);signal.throwIfAborted();
                const source=resolveGroup(row,read(row.index));
                const job={scope:s.scope,source,slot,group:groupBinding(s.book,row,n+1)};
                stage('核对第 '+(i+1)+' 组 · 第 '+(n+1)+' 张');
                const record=await pictures.getImage(slot.id)??await journal.read(slot.id);
                if(!record)throw Error('没有找到原图或受理编号，请核对原服务。不会重新提交。');
                checkBinding(record,job);assertActive(s);
                const result=await journal.recover(slot.id,signal);
                checkBinding(result,job);
                slot.phase='saved';total++;await save(s);
            }
            notify('已核对并保存 '+total+' 张原图，没有重新生成。');
        }finally{if(active(s))render(s);}
    }
    function single(value=true){
        if(active(current)){current.single=value;summary(current);}
    }
    function bind(){
        field('groupSwitch').onclick=safe(()=>{
            single(!current.single);
            const target=current.single?'make':!field('recoverGroups').hidden?'recoverGroups':'reviewGroups';
            field(target).focus({preventScroll:true});
        });
        field('reviewGroups').onclick=safe(()=>run(produce));
        field('recoverGroups').onclick=safe(()=>run(recover));
    }
    return {bind,add,sync,lock,single,dispose(){disposed=true;current?.writes.finally(()=>db.close()).catch(()=>{});}};
}
