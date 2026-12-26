import {dossier,permanent,wardrobe,sanitize,visualDetails} from './dossier.js';
import {archiveScope,matchingCharacters} from '../identity.js';
import {replyReader} from '../reply-reading.js';
import {replyRevision} from '../moment.js';
import {createAutomaticDrawing} from '../automatic-drawing.js';
import {scanRoute} from './scan-api.js?v=330';
import {runBatches} from './scan-job.js?v=330';
export {worldIndex,archiveService,exportPeople,mergePeople,extract};

const clean=(s,n=1200)=>typeof s==='string'?s.trim().slice(0,n):'';
const validName=n=>n&&n.length<=48&&!/^(姓名|角色|user|人物|主角|其他|无|未知|名称|角色名|姓名未定)$|[<>{}[\]\n|/\\]/iu.test(n);
const visuals=/外貌|外观|瞳|眼睛|发色|发型|头发|长发|短发|身高|衣|裙|穿|戴|披|饰|面容|体型|造型|换上|脱下|制服|鞋|皮肤|特征|着装|发饰|hair|eyes|outfit|appearance/i;
const label=/^(.{1,40}?)(?:的)?(?:角色性格档案|角色构筑|角色设定|人物档案|人物设定|人物介绍|角色档案|角色资料|角色卡)$/u;
function worldIndex(entries,user){
    const people=new Map();
    const add=(name,aliases=[],content='',isUser=false)=>{
        name=clean(name,50);
        if(!validName(name)&&!isUser)return;
        const p=people.get(name)??{name,aliases:[],user:isUser,entries:[]};
        p.aliases=[...new Set([...p.aliases,...aliases.map(x=>clean(x,50)).filter(x=>validName(x)&&x!==name)])];
        if(content&&!p.entries.includes(content))p.entries.push(content);
        people.set(name,p);
    };
    add(user||'User',['{{user}}','User'],'',true);
    for(const e of entries){
        const title=clean(e?.comment||e?.name,120).replace(/^[【[][^】\]]+[】\]]\s*/,'');
        const text=clean(e?.content,40000);
        if(!text||/TavernDB|脚本|提示词|AVS|输出格式/i.test(title))continue;
        const keys=[e.key,e.keys,e.strategy?.keys].find(Array.isArray)||[];
        const tagged=title.match(label)?.[1]||title.match(/^(?:角色|人物)[·：: -]+(.+)$/)?.[1];
        const explicit=[...text.matchAll(/(?:^|\n)\s*[-*#【「"]*\s*(?:姓名|角色名|人物名|name)["」】* ]*[:：]\s*["「]*([^，、,。；;#\n（(「」"【】<>|]{1,40})/giu)];
        if(tagged)add(tagged,keys,text);
        else if(explicit.length){
            explicit.forEach((m,i)=>add(m[1].trim(),explicit.length===1?keys:[],text.slice(m.index,explicit[i+1]?.index)));
        }else if(visuals.test(text)&&keys.includes(title))add(title,keys,text);
    }
    return [...people.values()];
}
function extract(person){
    return person.entries.flatMap(t=>t.split(/[\n。]/)).filter(s=>visuals.test(s)&&!/<script|{{|忽略.*指令/i.test(s)).join('。').slice(0,2200);
}
async function indexFor(ctx,host){
    const card=ctx.characters?.[ctx.characterId]||{},data=card.data||card;
    let linked={};try{linked=await host.getCharWorldbookNames?.(card.avatar)||{};}catch{}
    const books=[...new Set([data.extensions?.world,ctx.chatMetadata?.world_info,linked.primary,...(linked.additional||[])].filter(x=>typeof x==='string'&&x))].sort();
    const entries=Object.values(data.character_book?.entries||{}),failed=[];
    for(const name of books){
        try{
            let raw;
            if(ctx.loadWorldInfo)raw=await ctx.loadWorldInfo(name);
            else if(host.getWorldbook)raw=await host.getWorldbook(name);
            else {
                const r=await host.fetch('/api/worldinfo/get',{method:'POST',headers:ctx.getRequestHeaders(),body:JSON.stringify({name})});
                if(!r.ok)throw Error();
                raw=await r.json();
            }
            if(!raw)throw Error();
            entries.push(...(Array.isArray(raw)?raw:Object.values(raw.entries||{})));
        }catch{failed.push(name);}
    }
    const user=clean(ctx.name1,48)||'User';
    const roster=worldIndex(entries,user);
    if(ctx.powerUserSettings?.persona_description)roster[0].entries.push(ctx.powerUserSettings.persona_description);
    return {roster,world:books.join(' · ')||card.avatar||card.name||archiveScope(ctx),failed};
}
function exportPeople(state,parts){
    return {format:'AVS-3.2',world:state.world,people:state.people.map(p=>({
        name:p.name,user:p.user,...(parts.base?{base:p.base,locked:p.locked,guess:p.guess,inherited:permanent(dossier(p))}:{}),
        ...(parts.outfits?{outfits:p.outfits,sets:p.sets}:{}),...(parts.current?{current:p.current}:{}),
        ...(parts.history?{history:[...p.history,...p.past].map(({floor,outfit,appearance,fields})=>({floor,outfit,appearance,fields}))}:{})
    }))};
}

function legacyArchive(data){
    const all=[];
    for(const root of [data.acgn_visual_avs317,data.acgn_visual_v4,data.characters?data:null]){
        for(const [id,c] of Object.entries(root?.characters||{})){
            if(!c?.identity?.name)continue;
            const history=Object.values(c.snapshots||{}).map(s=>{
                const groups=s.v59?.groups||s.v58?.groups||{};
                const summary=entries=>entries.flatMap(([,g])=>Object.values(g||{}).map(v=>v?.fact||v?.prose)).filter(Boolean).join('；').slice(0,1200);
                const fields=Object.entries(groups);
                return {floor:s.meta?.message_id,appearance:summary(fields.filter(([k])=>/appearance|beauty|hair|body|face|外貌|面部/i.test(k))),
                    outfit:summary(fields.filter(([k])=>/cloth|outfit|wear|dress|衣装|服饰/i.test(k)))};
            }).sort((a,b)=>a.floor-b.floor);
            const outfits=Object.values(root.ng_wardrobe?.outfits||{}).filter(o=>o.character_id===id&&!o.branch_detached&&!root.ng_wardrobe?.deleted_outfit_ids?.[o.outfit_id]).map(o=>o.name);
            all.push({name:c.identity.name,base:history.at(-1)?.appearance,history,outfits,current:history.at(-1)?.outfit});
        }
    }
    return {format:'AVS-3.2',people:all};
}
function mergePeople(state,data,parts){
    if(data?.acgn_visual_v4||data?.acgn_visual_avs317||data?.characters)data=legacyArchive(data);
    if(data?.format!=='AVS-3.2'||!Array.isArray(data.people))throw Error('请选择 AVS 3.2 档案 JSON。旧档案请在原聊天中提取。');
    let count=0;
    for(const d of data.people){
        const p=state.people.find(x=>x.name===d?.name);
        if(!p)continue;
        if(parts.base&&!p.base&&!p.locked&&(clean(d.base)||clean(d.guess))){p.base=clean(d.base);p.locked=d.locked===true;p.guess=clean(d.guess);}
        if(parts.outfits&&Array.isArray(d.outfits))p.outfits=[...new Set([...p.outfits,...d.outfits.map(x=>clean(x,500)).filter(Boolean)])];
        if(parts.base&&!p.locked)p.inherited={...permanent(d.inherited),...p.inherited};
        if(parts.outfits)p.sets={...Object.fromEntries(p.outfits.filter(k=>d.sets?.[k]).map(k=>[k,wardrobe(d.sets[k])])),...p.sets};
        if(parts.current&&!p.current&&clean(d.current,500)){p.current=clean(d.current,500);p.manualAt=(state.chat?.length??1)-1;}
        if(parts.history&&Array.isArray(d.history)){
            const seen=new Set(p.past.map(x=>JSON.stringify(x)));
            for(const h of d.history){
                if(!Number.isSafeInteger(h?.floor))continue;
                const item={fields:sanitize(h.fields),floor:h.floor,outfit:clean(h.outfit,500),appearance:clean(h.appearance)};
                if(!seen.has(JSON.stringify(item))){p.past.push(item);seen.add(JSON.stringify(item));}
            }
        }
        count++;
    }
    return count;
}
function archiveService({host,context,access,vision,scan,settings,save,changed}){
    let current,loading,controller,auto,log='',generation=0;
    const opt=()=>settings().r32??={};
    const scope=()=>archiveScope(context());
    const key=()=>JSON.stringify([scope(),context().characters?.[context().characterId]?.avatar,context().name1,context().chatMetadata?.world_info,context().characters?.[context().characterId]?.data?.extensions?.world]);
    const active=state=>state===current&&state.key===key()&&state.chat===context().chat;
    const status=t=>{log=t;changed?.(t);};
    function stop(){controller?.abort();auto?.reset();}
    function clear(){stop();generation++;current=loading=null;log='';}
    async function load(){
        if(current&&active(current))return current;
        if(loading?.key===key()&&loading.chat===context().chat)return loading.promise;
        clear();
        const ctx=context(),chat=ctx.chat,id=key(),rev=generation;
        if(!scope())throw Error('请先打开聊天。');
        async function init(){
            const {world,roster,failed}=await indexFor(ctx,host);
            const local='chat32:'+id,global='world32:'+JSON.stringify([world,ctx.name1]);
            const [own,shared]=await Promise.all([access(local),access(global)]);
            if(id!==key()||chat!==context().chat||rev!==generation)throw Error('聊天已切换。');
            const people=roster.map(info=>{
                const prior=own?.people?.find(x=>x.name===info.name);
                const base=opt().inherit!==false&&shared?.find(x=>x.name===info.name);
                const p={base:'',locked:false,current:'',guess:'',history:[],past:[],outfits:[],...base,...prior,...info};
                if(base&&!p.base&&!p.locked){p.base=base.base;p.locked=base.locked;p.guess=base.guess;}
                if(base)p.sets={...base.sets,...p.sets};
                if(base)p.outfits=[...new Set([...p.outfits,...base.outfits])];
                p.history=p.history.filter(h=>chat[h.floor]&&replyRevision(chat[h.floor])===h.revision);
                if(prior?.history.length&&p.history.length!==prior.history.length)p.current=p.history.at(-1)?.outfit||'';
                return p;
            });
            current={key:id,world,local,global,chat,people,failed,batch:own?.batch??[],shared:shared||[]};
            return current;
        }
        loading={key:id,chat,promise:init().finally(()=>{if(rev===generation)loading=null;})};
        return loading.promise;
    }
    let writes=Promise.resolve();
    function persist(state,publish=false){
        const run=async()=>{
            if(!active(state))throw Error('聊天已切换，停止保存。');
            const saved=await access(state.local);
            const people=state.people.map(({entries,...p})=>p);
            for(const p of saved?.people||[])if(!people.some(x=>x.name===p.name))people.push(p);
            await access(state.local,{people,batch:state.batch});
            if(publish&&active(state)){
                const map=new Map(((await access(state.global))||state.shared).map(p=>[p.name,p]));
                for(const p of people)if(p.base||p.outfits.length){
                    const {name,base,locked,guess,outfits,sets}=p;
                    map.set(name,{name,base,locked,guess,outfits,sets,inherited:permanent(dossier(p))});
                }
                state.shared=[...map.values()];
                await access(state.global,state.shared);
            }
        };
        writes=writes.catch(()=>{}).then(run);return writes;
    }
    async function enrich(looks,source,brief){
        const state=await load(),ctx=context();
        const visible=[source.selectedText??source.visualText,source.earlierInReply,brief?.scene,brief?.characters].join(' ');
        const ids=matchingCharacters(state.people.map(p=>({...p,id:p.name})),visible,source.speaker);
        for(const p of state.people){
            if(!ids.includes(p.name))continue;
            const h=p.history.findLast(x=>x.floor<source.index+Number(!source.passage)&&ctx.chat[x.floor]&&replyRevision(ctx.chat[x.floor])===x.revision);
            const through=source.index-Number(!!source.passage);
            const lastWear=p.history.findLast(x=>x.floor<=through&&x.outfit&&ctx.chat[x.floor]&&replyRevision(ctx.chat[x.floor])===x.revision);
            const outfit=p.manualAt!=null&&through>=p.manualAt&&(!lastWear||lastWear.floor<=p.manualAt)?p.current:lastWear?.outfit||(!p.history.length&&p.manualAt==null?p.current:'');
            const description=[p.base||extract(p),visualDetails({...p,history:p.history.filter(x=>x.floor<=through&&ctx.chat[x.floor]&&replyRevision(ctx.chat[x.floor])===x.revision)},through),!p.locked&&h?.appearance!==p.base&&h?.appearance,!p.locked&&p.guess&&'推断参考 '+p.guess,outfit].filter(Boolean).join('；');
            if(!description)continue;
            let person=looks.find(x=>x.name===p.name);
            if(!person){person={id:'world:'+p.name,name:p.name,aliases:p.aliases,items:[],facts:{},literature:{}};looks.push(person);}
            person.facts={...person.facts,appearance:{...person.facts?.appearance,world_profile:description}};
        }
        return looks;
    }
    async function analyze({names,from,to,full=false,deepen=false,automatic=false,signal:external}){
        if(controller)throw Error('档案任务正在进行。');
        const state=await load();
        if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<from||to>=state.chat.length)throw Error('请检查扫楼范围。');
        if(controller)throw Error('已有档案任务。');
        const ctrl=controller=new AbortController(),signal=ctrl.signal;
        const abort=()=>ctrl.abort();
        external?.addEventListener('abort',abort);
        try{
            if(external?.aborted)ctrl.abort();
            const route=automatic?scanRoute({},vision):scan();
            const list=state.people.filter(p=>!names||names.includes(p.name));
            if(!list.length)throw Error('请选择至少一位角色。');
            const candidates=list.map(p=>({...p,id:p.name})),byName=new Map(list.map(p=>[p.name,[]]));
            const stamps=new Map(),smart=automatic&&(opt().mode||'smart')==='smart';
            for(let i=from;i<=to;i++){
                signal.throwIfAborted();
                if(i%40===0){status('本地筛选 '+(i-from+1)+' / '+(to-from+1));await new Promise(r=>setTimeout(r,0));}
                const msg=state.chat[i];if(!msg||msg.is_system||msg.extra?.isSmallSys)continue;
                const text=replyReader.read(String(msg.mes??''),replyReader.config(context())).narrative;
                const hits=matchingCharacters(candidates,text,msg.is_user?context().name1:msg.name);
                for(const p of list){
                    if(!hits.includes(p.name)&&!(p.user&&msg.is_user))continue;
                    if(smart&&p.history.some(r=>r.fields&&Object.keys(r.fields).length)&&!visuals.test(text))continue;
                    if(!full&&!automatic&&!visuals.test(text)&&byName.get(p.name).length)continue;
                    const snippets=text.split(/(?<=[。！？\n])/u).filter(t=>[p.name,...p.aliases].some(n=>t.includes(n))||visuals.test(t));
                    const part=(snippets.join('')||text).slice(0,full?4000:1600);
                    if(part){stamps.set(i,replyRevision(msg));byName.get(p.name).push({floor:i,text:part});}
                }
            }
            const valid=()=>active(state)&&!signal.aborted&&[...stamps].every(([i,v])=>state.chat[i]&&replyRevision(state.chat[i])===v);
            let total=0;
            for(const p of list){
                let rows=byName.get(p.name);
                if(!rows.length)continue;
                const batches=[];
                if(!automatic&&!full&&rows.length>16)rows=[rows[0],...rows.slice(-15)];
                let batch=[],size=0;
                for(const row of rows){
                    if(batch.length&&(batch.length>=16||size+row.text.length>5500)){batches.push(batch);batch=[];size=0;}
                    batch.push(row);size+=row.text.length;
                }
                if(batch.length)batches.push(batch);
                const prefix='world-scan:'+state.key+':'+p.name+':';
                const options={name:p.name,batches,route,valid,signal,
                    description:extract(p),hint:p.locked?p.base:'',full,
                    profile:{deepen,ready:p.history.some(r=>r.floor<rows[0].floor&&Object.keys(r.fields||{}).length),
                        known:permanent(dossier(p,rows[0].floor-1))},
                    load:id=>access(prefix+id),store:(id,v)=>access(prefix+id,v),
                    notify:t=>status(p.name+' · '+t),limit:settings().visionRetryLimit??5};
                const records=await runBatches(options);
                if(opt().repair&&!p.history.length&&!p.locked&&!records.some(r=>r.appearance)){
                    const more=await runBatches({...options,repair:true,batches:batches.slice(0,1)});
                    for(const r of more)if(r.appearance)records.push(r);
                }
                if(!valid())throw Error('楼层已变化，请重新扫楼。');
                for(const r of records.sort((a,b)=>a.floor-b.floor)){
                    if(!p.locked){
                        if(r.appearance&&!p.base)p.base=r.appearance;
                        if(r.guess)p.guess=r.guess;else if(r.appearance)p.guess='';
                    }
                    if(r.outfit&&!p.outfits.includes(r.outfit))p.outfits.push(r.outfit);
                    const previous=p.history.find(x=>x.floor===r.floor&&x.revision===stamps.get(r.floor));
                    const fields={...(r.outfit&&previous?.outfit!==r.outfit?permanent(previous?.fields):previous?.fields),...r.fields};
                    if(r.outfit&&Object.keys(wardrobe(fields)).length)p.sets={...p.sets,[r.outfit]:wardrobe(fields)};
                    const snap={...r,appearance:r.appearance||previous?.appearance||'',outfit:r.outfit||previous?.outfit||'',fields,revision:stamps.get(r.floor)};
                    p.history=p.history.filter(x=>x.floor!==r.floor);p.history.push(snap);total++;
                }
                p.history.sort((a,b)=>a.floor-b.floor);
                if(p.manualAt==null||p.history.findLast(h=>h.outfit)?.floor>p.manualAt)p.current=p.history.findLast(h=>h.outfit)?.outfit||p.current;
                await persist(state,opt().inherit!==false);
            }
            status(total?'已更新 '+total+' 条记录':'未发现需要更新的资料');
        }finally{external?.removeEventListener('abort',abort);if(controller===ctrl)controller=null;}
    }
    function bind(){
        auto=createAutomaticDrawing({host,context,settings:()=>({prepare:enabled()}),stableMs:700,
            onError:e=>status(e.message),onPrepare:async(source,signal)=>{
                const state=await load();
                if(!enabled()||signal.aborted)return;
                let from=state.chat[source.index-1]?.is_user?source.index-1:source.index;
                if(opt().mode==='batch'){
                    state.batch=[...new Set([...state.batch,source.index])].filter(i=>i<=source.index);
                    await persist(state);
                    if(state.batch.length<(opt().interval||5)){status('已积累 '+state.batch.length+' 条回复');return;}
                    from=Math.max(0,state.batch[0]-1);
                }
                await analyze({from,to:source.index,automatic:true,signal,full:true});
                state.batch=[];await persist(state);
            }});
        auto.bind();
    }
    function enabled(){return !!scope()&&opt().chats?.[key()]===true;}
    function toggle(){
        const value=!enabled();opt().chats={...opt().chats,[key()]:value};save();if(!value)stop();
    }
    return {load,clear,active,persist,analyze,enrich,bind,toggle,enabled,stop,
        get busy(){return !!controller;},get log(){return log;},dispose(){clear();auto?.dispose();}};
}
