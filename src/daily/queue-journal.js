import {sourceAt,priorContext,withPassages} from '../scene.js';
import {comicSourceKey,comicFingerprint} from '../comics.js';
import {archiveScope} from '../identity.js';
import {fandomCardKey} from '../fandom.js';

const anchorKeys=['index','key','swipe','replyRevision','scope','manualComic','focus','automatic','moment'];
const baseFields=/^(?:vision|other|nai|image|comfy|seedream|grok|gemini|qwen|minimax)Base$/i;
const signature=async(host,values)=>{
    const digest=await host.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(values)));
    return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
};
function route(conn){
    return [conn.imageProtocol,conn.imageProvider,conn.imageModel,conn.imageBase,conn.visionBase,
        conn.naiRelayTransport,conn.naiRelayPayload,conn.generationCategory,
        conn.imageProtocol==='comfy'?conn.comfyWorkflow?.graph:null];
}
const sourceSeal=(id,s)=>[id,s.key,s.replyRevision,s.readingPolicy,s.text,s.visualText,s.passage?.text,s.background??[]];
export function belongsToChat(snapshot,ctx){
    const scope=archiveScope(ctx);
    return !!scope&&snapshot?.scope===scope&&!!snapshot.card&&snapshot.card===fandomCardKey(ctx);
}
// Storage is a resume instruction, not a copy of a provider request. Full
// quotes and prior context are reconstructed only after an exact revision match.
export async function localTask(host,input){
    const row=structuredClone(input),s=row.snapshot,source=s.source??{},c=s.connection??{};
    if(!s.localAnchor){
        const ranges=source.passage&&(source.passage.ranges||[source.passage]).map(({start,end})=>[start,end]);
        const normal=Number.isInteger(source.index)&&s.kind!=='poster';
        s.localAnchor={version:1,ranges,prior:source.background?.length||0,
            proof:normal?await signature(host,sourceSeal(row.id,source)):undefined,
            route:await signature(host,[row.id,route(c)])};
        s.source=Object.fromEntries(anchorKeys.flatMap(k=>source[k]!==undefined?[[k,source[k]]]:[]));
        if(s.source.moment?.ranges)s.source.moment.ranges=s.source.moment.ranges.map(({start,end})=>({start,end}));
        if(s.kind==='comic'){
            s.localAnchor.storyboard=await signature(host,[row.id,s.comicFingerprint]);
            delete s.comicFingerprint;
        }
        delete s.comicSource;delete s.generationBaseline;
    }
    // The live queue may contain the response text of a rejected provider.
    row.error=row.error?'上次未完成，请核对进度。':'';
    // Keep only explicitly saved creative parameters. Refuse to replay a
    // custom payload when a credential or a URL was embedded in that payload.
    for(const k of Object.keys(c))if(baseFields.test(k))delete c[k];
    if(row.checkpointData?.moment?.ranges)row.checkpointData.moment.ranges=row.checkpointData.moment.ranges.map(({start,end})=>({start,end}));
    const stripped=JSON.stringify(row,(k,v)=>{
        if(['sourceQuote','evidence','appearanceChange','rawText','originalText','sourceText','selectedText','earlierInReply'].includes(k))return undefined;
        if(typeof v==='string'&&/(?:\bhttps?:\/\/|\bBearer\s+|\bsk-[a-z0-9_-]{8,}|^data:|^blob:)/i.test(v)){
            if(!['url','link','sourceUrl','fandomSource','homepage','website','imageUrl','infoUrl'].includes(k))s.localAnchor.blocked=true;
            return undefined;
        }
        return v;
    });
    const result=JSON.parse(stripped);
    if(s.localAnchor.blocked)result.snapshot.localAnchor.blocked=true;
    return result;
}
export async function rehydrateTask(host,snapshot,context,current,checkpoint,pictures){
    const s=structuredClone(snapshot),ctx=context(),a=s.localAnchor;
    if(!belongsToChat(s,ctx))throw Error('请先切回原聊天和角色卡。');
    if(!a)return s;
    if(a.version!==1)throw Error('任务版本无法识别，请从原作品继续。');
    const old=s.source;
    if(s.kind==='poster')s.source={...old,key:'poster',index:null,text:'',visualText:''};
    else if(old.manualComic)s.source={...old,text:'手动漫画',visualText:''};
    else{
        if(!Number.isInteger(old.index)||!a.proof)throw Error('缺少原楼层校验记录，请重新选段。');
        let live=sourceAt(ctx,old.index);
        if(a.ranges)live=withPassages(live,a.ranges.map(([start,end])=>({start,end,text:live.visualText.slice(start,end)})));
        if(a.prior)live.background=priorContext(ctx,old.index,a.prior);
        if(old.key!==live.key||a.proof!==await signature(host,sourceSeal(checkpoint.id,live)))
            throw Error('原楼层、选段或上下文已变化，未提交。');
        s.source={...old,...live};
    }
    if(s.kind==='comic'){
        s.comicSource=comicSourceKey(s.source);
        const record=await pictures.getComic(s.comicSource);
        if(!record||record.historyId!==s.comicHistory)throw Error('漫画已变化，请从原分镜继续。');
        s.comicFingerprint=comicFingerprint(record);
        if(a.storyboard!==await signature(host,[checkpoint.id,s.comicFingerprint]))throw Error('分镜与清单记录不符，请按最新分镜重新审阅。');
    }
    // A pending result can be saved even when the service is unavailable.
    // Accepted jobs validate their own original endpoint in the receipt store.
    if(!checkpoint.checkpointData?.receiptId){
        if(a.blocked)throw Error('原清单包含无法安全恢复的配置，请从原作品核对后重新添加。');
        const config=current();
        if(a.route!==await signature(host,[checkpoint.id,route(config)]))throw Error('接入点、型号或工作流已变化，请切回加入清单时的连接。');
        for(const k of Object.keys(config))if(baseFields.test(k))s.connection[k]=config[k];
    }
    if(!belongsToChat(s,context()))throw Error('聊天已切换，未提交。');
    return s;
}
export function queueJournal({host,key,settings,save}){
    const legacy=settings().workQueueTasks;
    let raw,initial=Array.isArray(legacy)?legacy:[],damaged=false;
    try{
        raw=host.localStorage.getItem(key);
        if(raw!=null){const local=JSON.parse(raw);if(!Array.isArray(local))throw Error();initial=local;}
    }catch{damaged=true;}
    async function persist(rows){
        if(damaged)throw Error('无法读取原清单，已停止覆盖。');
        const serialized=JSON.stringify(await Promise.all(rows.map(r=>localTask(host,r))));
        const write=()=>{
            if(raw!==host.localStorage.getItem(key))throw Error('其他标签页已更改清单。请刷新核对。');
            if(serialized!==raw&&(raw!=null||rows.length||legacy!==undefined)){host.localStorage.setItem(key,serialized);raw=serialized;}
            if(legacy!==undefined&&settings().workQueueTasks===legacy){delete settings().workQueueTasks;save();}
        };
        if(host.navigator?.locks?.request)await host.navigator.locks.request(key,write);
        else write();
    }
    return {initial,persist};
}
