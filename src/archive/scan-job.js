import {scanReply} from './scan-api.js?v=330';
import {groups,rulesFor,permanent} from './dossier.js';

// Prepare a bounded request only from explicitly matched sentences.
export function scanBatches(rows,start,end,id){
    const batches=[];
    let batch=[],size=0;
    for(let floor=start;floor<=end;floor++){
        const text=rows[floor]?.hits?.filter(h=>h.id===id).map(h=>h.text).join('。');
        if(!text)continue;
        if(batch.length>=20||size+text.length>4500){batches.push(batch);batch=[];size=0;}
        batch.push({floor,text});size+=text.length;
    }
    if(batch.length)batches.push(batch);
    return batches;
}

export async function runBatches({name,batches,route,load,store,signal,valid,notify,limit,description,hint,full,repair,profile}){
    const records=[];
    const guard=()=>{
        signal.throwIfAborted();
        if(!valid())throw Error('聊天或选中角色已改变，已停止扫楼。');
    };
    for(const [index,rows] of batches.entries()){
        guard();
        const initial=profile&&(profile.deepen||!profile.ready)&&index===0;
        const extra=profile?{schema:'AVS72-432',initial,known:profile.known,...(initial?{groups}:{otherFields:[...groups.overview,...groups.body,...groups.beauty]}),rules:await rulesFor(rows,initial,description)}:{};
        const input={name,rows,...(profile?.deepen?{deepen:true}:{}),description:!profile||initial?description:undefined,hint,full,repair,...extra};
        const data=JSON.stringify([route.url,route.model,input]);
        const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));
        const id=Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
        let result=await load(id);
        guard();
        notify('AI 扫楼 '+(index+1)+' / '+batches.length+(result?' · 使用本地结果':''));
        if(!result){
            result=await scanReply(route,input,{signal,valid,notify,limit});
            guard();
            await store(id,result);
        }
        if(profile)for(const r of result)Object.assign(profile.known,permanent(r.fields));
        records.push(...result);
    }
    guard();
    return records;
}
