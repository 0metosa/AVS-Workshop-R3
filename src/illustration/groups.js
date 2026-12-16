import {withPassages} from '../scene.js';
import {replyRevision} from '../moment.js';

// Drafts contain locators and the user's directions. Resolve the text anew from
// the active chat; never store a transport, a prompt request or a chat copy here.
export const fingerprint = mes => replyRevision({mes});
export const limit = 12;
export function groupDraft(source,parts,makeId,focus=''){
    const ranges=parts.map(({start,end,text})=>{
        if(source.visualText.slice(start,end)!==text)throw Error('选段内容已变化，请重新选择。');
        return {start,end,mark:fingerprint(text)};
    }).sort((a,b)=>a.start-b.start);
    const row={id:makeId(),origin:fingerprint(source.key),index:source.index,swipe:source.swipe,revision:source.replyRevision,
        policy:fingerprint(source.readingPolicy),ranges,focus,count:1,selected:true,slots:[]};
    resolveGroup(row,source);
    return row;
}
export function resolveGroup(row,source){
    if(!source||row.origin!==fingerprint(source.key)||!Number.isInteger(row.index)||source.index!==row.index||source.swipe!==row.swipe||
        row.revision!==source.replyRevision||row.policy!==fingerprint(source.readingPolicy))
        throw Error('楼层、回复版本或正文规则已变，请切回原回复或重新选段。');
    if(!row.ranges?.length)throw Error('没有选段。');
    if(typeof row.focus!=='string'||row.focus.length>600)throw Error('画面要求最多 600 字，请精简后再试。');
    if(!Number.isInteger(row.count)||row.count<1||row.count>4)throw Error('每组可画 1 至 4 张。');
    let total=0,last=0;
    const split=pos=>/[\uD800-\uDBFF]/.test(source.visualText[pos-1]||'')&&/[\uDC00-\uDFFF]/.test(source.visualText[pos]||'');
    const ranges=row.ranges.map(({start,end,mark},i)=>{
        if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<=start||end>source.visualText.length||split(start)||split(end))
            throw Error('第 '+(i+1)+' 段边界无效，请重新选择。');
        if(start<last)throw Error('第 '+(i+1)+' 段与前一段重叠。');
        const text=source.visualText.slice(start,end);
        if(!text.trim()||fingerprint(text)!==mark)throw Error('第 '+(i+1)+' 段已改变或不完整，请重新选择。');
        last=end;total+=text.length;
        return {start,end,text};
    });
    if(total>24000)throw Error('所选文字超过 24000 个字符，请缩短本组。');
    const s=withPassages(source,ranges);
    return {...s,groupId:row.id,castChoices:structuredClone(row.castChoices),forceCastChoice:!!row.forceCastChoice};
}
export function checkGroups(rows){
    if(rows.length>limit)throw Error('一批最多 '+limit+' 组。请分批处理。');
    if(new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('分组编号重复，请重新打开。');
    const ids=new Set();
    for(const [i,r] of rows.entries()){
        if(!r.id||!Array.isArray(r.slots)||r.slots.length&&r.slots.length!==r.count)throw Error('分组任务编号不完整，请核对原记录。');
        for(const [n,t] of r.slots.entries()){
            if(!t.id||ids.has(t.id)||n>=r.count||!['open','sent','saved'].includes(t.phase))throw Error('第 '+(i+1)+' 组记录异常。');
            ids.add(t.id);
        }
        for(let j=0;j<i;j++){
            const b=rows[j];
            if(b.index!==r.index||b.swipe!==r.swipe||b.revision!==r.revision)continue;
            for(const x of r.ranges)for(const y of b.ranges){
                if(x.start>=y.end||y.start>=x.end)continue;
                throw Error('第 '+(i+1)+' 组与第 '+(j+1)+' 组在第 '+r.index+' 楼第 '+(Math.max(x.start,y.start)+1)+' 字起重叠。请重新选段。');
            }
        }
    }
}
export function groupBinding(batch,row,ordinal){
    return {batchId:batch.id,id:row.id,ordinal,count:row.count,revision:row.revision,ranges:row.ranges.map(x=>[x.start,x.end])};
}
export function checkBinding(found,job){
    const m=found?.group;
    if(!m||found.id!==job.slot.id||found.scope!==job.scope||found.source!==job.source.key||
       found.replyRevision!==job.source.replyRevision||m.batchId!==job.group.batchId||
       m.id!==job.group.id||m.count!==job.group.count||m.revision!==job.group.revision||m.ordinal!==job.group.ordinal||JSON.stringify(m.ranges)!==JSON.stringify(job.group.ranges))
        throw Error('作品与本组或原回复不符，已停止。');
}
export function outstanding(row){
    return Array.from({length:row.count},(_,i)=>i).filter(i=>!row.slots[i]||row.slots[i].phase==='open');
}
export function membership(batch,read){
    checkGroups(batch.rows);
    const jobs=[];let count=0;
    for(const [index,row] of batch.rows.entries()){
        if(!row.selected)continue;
        const todo=outstanding(row);
        if(!todo.length)continue;
        try{
            const source=resolveGroup(row,read(row.index));
            jobs.push({row,source,index,todo});count+=todo.length;
        }catch(error){throw Error('第 '+(index+1)+' 组 · '+error.message);}
    }
    if(!count)throw Error('请选择还没有提交的画面。');
    if(count>limit)throw Error('一次最多审阅 '+limit+' 张，可取消勾选部分组。');
    return jobs;
}
// One compare-and-swap transaction per edit. A stale tab cannot resurrect a
// finished slot after the original pending record has already been removed.
export function groupStore(host,name){
    let opening;
    async function access(owner,value){
        opening??=new Promise((resolve,reject)=>{
            const req=host.indexedDB.open(name+'-illustration-groups',1);
            req.onupgradeneeded=()=>req.result.createObjectStore('drafts');
            req.onerror=()=>reject(req.error);
            req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();opening=null;};resolve(db);};
        }).catch(e=>{opening=null;throw e;});
        const db=await opening;
        return new Promise((resolve,reject)=>{
            const tx=db.transaction('drafts',value?'readwrite':'readonly'),store=tx.objectStore('drafts');
            const read=store.get(owner);
            let result,error;
            tx.onabort=()=>reject(error||tx.error||Error('无法保存分组，请先检查浏览器存储。'));
            tx.oncomplete=()=>resolve(result);
            read.onsuccess=()=>{
                result=read.result;
                if(!value)return;
                try{
                    if((result?.version||0)!==value.version)throw Error('另一页面修改了本批。请重开工坊后核对，未重复提交。');
                    result={...value,version:value.version+1};
                    store.put(result,owner);
                }catch(e){error=e;tx.abort();}
            };
        });
    }
    return {read:owner=>access(owner),write:(owner,value)=>access(owner,value),
        close:()=>{opening?.then(db=>db.close()).catch(()=>{});opening=null;}};
}
