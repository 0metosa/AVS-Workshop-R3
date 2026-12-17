import {matchingCharacters} from './identity.js';

export function roster(root){
    return Object.entries(root?.characters||{}).flatMap(([id,c])=>{
        const {name,aliases}=c?.identity||{};
        if(!name)return [];
        return [{id,name,aliases:Array.isArray(aliases)?aliases.filter(v=>typeof v==='string'):[],
            blocked:!!(c.status?.user_blocked||c.status?.detached_from_active_timeline),
            count:c.snapshot_order?.length||Object.keys(c.snapshots||{}).length}];
    });
}
const visual=/头发|发型|发色|长发|短发|马尾|眼睛|瞳|眸|面容|脸庞|肤色|身高|身材|体型|穿|衣|裙|裤|外套|披风|制服|鞋|靴|袜|佩戴|饰|项链|耳环|戴着|换上|脱下|hair|eyes|wearing|outfit|dress|boots/i;
export function candidates(raw,people,full=false){
    const cleaned=raw.replace(/<(script|style|think|thinking)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
        .replace(/<[^>\n]{1,1024}>/g,' ').replace(/!\[[^\]]*\]\([^)]*\)/g,' ');
    const hits=[];
    for(const line of cleaned.split(/[。！？\n]+/)){
        if(!full&&!visual.test(line))continue;
        const text=line.replace(/\s+/g,' ').trim();
        if(!text)continue;
        const ids=matchingCharacters(people,text.slice(0,280));
        // Never guess which person a shared description refers to.
        if(ids.length===1)hits.push({id:ids[0],text:text.slice(0,280)});
        if(hits.length>=12)break;
    }
    return hits;
}
export async function scan({chat,people,mode,cache,valid,progress,checkpoint,signal}){
    const start=mode==='recent'?Math.max(0,chat.length-50):0;
    const signature=JSON.stringify([mode==='full',people.map(p=>[p.id,p.name,p.aliases])]);
    const rows=cache.signature===signature&&Array.isArray(cache.rows)?cache.rows.slice():[];
    rows.length=chat.length;
    let changed=0,saved=0,last=performance.now();
    async function pause(){
        if(changed>saved&&valid())await checkpoint({signature,rows});
        signal.throwIfAborted();
    }
    for(let i=start;i<chat.length;i++){
        if(signal.aborted)await pause();
        const msg=chat[i],raw=msg&&!msg.is_system&&!msg.extra?.isSmallSys?String(msg.mes??''):'';
        const hash=await fingerprint(JSON.stringify([msg?.swipe_id,raw]));
        if(rows[i]?.hash!==hash){
            rows[i]={hash,hits:candidates(raw,people,mode==='full')};
            changed++;
        }
        if(performance.now()-last>12||i===chat.length-1){
            await new Promise(resolve=>setTimeout(resolve,0));
            if(!valid())throw Error('聊天已变化，已停止扫楼。');
            if(signal.aborted)await pause();
            progress(i+1,chat.length,changed);
            last=performance.now();
        }
        if(changed-saved>=150&&i+1<chat.length){
            if(!valid())throw Error('聊天已切换。');
            saved=changed;
            await checkpoint({signature,rows});
        }
    }
    signal.throwIfAborted();
    if(!valid())throw Error('聊天已切换。');
    if(changed||cache.rows?.length!==rows.length)await checkpoint({signature,rows});
    return {changed,rows,start};
}
async function fingerprint(value){
    const data=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
    return Array.from(new Uint8Array(data).slice(0,16),v=>v.toString(16).padStart(2,'0')).join('');
}
export function evidence(rows,id,start=0){
    const unique=new Set(),result=[];
    for(let i=rows.length-1;i>=start;i--){
        for(const hit of rows[i]?.hits||[]){
            if(hit.id!==id||unique.has(hit.text))continue;
            unique.add(hit.text);
            result.push({floor:i,text:hit.text});
            if(result.length>=60)return result;
        }
    }
    return result;
}
