import {replyRevision,priorEvidence} from './moment.js';
import {replyReader} from './reply-reading.js';
import {matchingCharacters, briefCastHints} from './identity.js';

function legacyFloorText(message) {
    if (!message || message.is_user || message.is_system || message.extra?.isSmallSys) return '';
    return String(message.mes ?? '').replace(/<(think|thinking|reasoning)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
        .replace(/<(think|thinking|reasoning)\b[^>]*>[\s\S]*$/gi, '').replace(/<details\b[^>]*>([\s\S]*?)<\/details>/gi, (_, content) => {
            const title = content.match(/<summary[^>]*>([\s\S]*?)<\/summary>/i)?.[1] ?? '';
            return /思考|推理|选项|状态栏|记忆|reasoning|options|status|memory/i.test(title) ? '' : content.replace(/<[^>]+>/g, ' ');
        }).trim();
}


export function readReplyMessage(message, context) {
    if (!message || message.is_user || message.is_system || message.extra?.isSmallSys) return replyReader.read('');
    return replyReader.read(String(message.mes ?? ''),replyReader.config(context));
}

export function prose(message, context) { return readReplyMessage(message,context).narrative; }

export function sourceAt(ctx, selected = 'latest') {
    const chat = ctx?.chat ?? [];
    const index = selected === 'latest' ? chat.findLastIndex(m => prose(m,ctx)) : Number(selected);
    const m = chat[index];
    const reading = readReplyMessage(m,ctx),visualText=reading.narrative;
    const text = legacyFloorText(m);
    if (!Number.isInteger(index) || !visualText) throw Error('请选择一条已有正文的 AI 回复。');
    const chatId = ctx.chatId || ctx.getCurrentChatId?.();
    if (!chatId) throw Error('请先打开一个已保存的角色聊天。');
    const key = JSON.stringify([ctx.groupId ?? null, ctx.characterId ?? null, chatId, index, m.swipe_id ?? 0]);
    return {key, index, text, visualText, swipe:m.swipe_id??0,replyRevision:replyRevision(m),readingPolicy:reading.policyKey,
        reading:{revision:reading.revision,policyKey:reading.policyKey,references:reading.references,spans:reading.spans},
        referenceModules:replyReader.referencePacket(reading), speaker: m.name || '', latest: index === chat.findLastIndex(m => prose(m,ctx))};
}

export function passageRanges(text) {
    const sentences = new Intl.Segmenter('zh',{granularity:'sentence'});
    const ranges = [];
    const add = (part, offset) => {
        const value = part.trim();
        if (!value || !/[\p{L}\p{N}]/u.test(value)) return;
        const start = offset + part.indexOf(value);
        ranges.push({start,end:start + value.length,text:value});
    };
    for (const line of text.matchAll(/[^\r\n]+/g)) {
        for (const sentence of sentences.segment(line[0])) add(sentence.segment,line.index + sentence.index);
    }
    return ranges;
}

function selectedState(source,start,end) {
    const spans=source.reading.spans.filter(v=>v.start<end&&v.end>start);
    const rawEnd=Math.max(-1,...spans.map(v=>v.rawStart+Math.min(end,v.end)-v.start));
    return replyReader.referencePacket(source.reading,{start,end}).filter(r=>
        (r.scope==='whole-reply' && r.temporal!=='reply-end') || r.end<=rawEnd);
}
export function withPassage(source, passage) {
    if (Array.isArray(passage?.ranges)) {
        const selected = withPassages(source,passage.ranges);
        const value = selected.passage;
        if (passage.start !== value.start || passage.end !== value.end || passage.text !== value.text) {
            throw Error('这段正文已变更，请重新选择。');
        }
        return selected;
    }
    const {start,end} = passage;
    if (!Number.isInteger(start) || !Number.isInteger(end) ||
        start < 0 || end <= start || end > source.visualText?.length) throw Error('正文范围已失效，请重新选择。');
    const text = source.visualText.slice(start,end);
    if (text !== passage.text) throw Error('这段正文已变更，请重新选择。');
    return {...source,passage:{start,end,text},selectedText:text,
        ...(source.reading && {referenceModules:selectedState(source,start,end)}),
        earlierInReply:priorEvidence({...source,passage:{start,end}}).prior.map(v=>v.quote).join('\n')};
}

/** Keep exact offsets for each excerpt. Gaps are never turned into selected story. */
export function withPassages(source, ranges) {
    if (!Array.isArray(ranges) || !ranges.length) throw Error('请至少选择一段正文。');
    const sorted = ranges.map(range => withPassage(source,{start:range?.start,end:range?.end,text:range?.text}).passage)
        .sort((a,b) => a.start-b.start || a.end-b.end);
    const selected = [];
    for (const range of sorted) {
        const previous = selected.at(-1);
        if (previous && range.start <= previous.end) {
            previous.end = Math.max(previous.end,range.end);
            previous.text = source.visualText.slice(previous.start,previous.end);
        } else selected.push({...range});
    }
    if (selected.length === 1) return withPassage(source,selected[0]);
    const start = selected[0].start, end = selected.at(-1).end;
    const text = selected.map(range => range.text).join('\n\n');
    return {...source,passage:{start,end,text,ranges:selected},selectedText:text,
        ...(source.reading && {referenceModules:selectedState(source,start,end)}),
        earlierInReply:priorEvidence({...source,passage:{start,end}}).prior.map(v=>v.quote).join('\n')};
}

export function passageKey(passage) {
    if (!passage) return '';
    return JSON.stringify((passage.ranges ?? [passage]).map(({start,end,text}) => [start,end,text]));
}

export function appearance(view, includeScene = true) {
    const {groups} = view?.visual59 ?? view?.visual58 ?? view?.v59 ?? view?.v58 ?? {};
    const assets = Array.isArray(view?.ng_items) ? view.ng_items : [];
    const facts={},literature={};
    for(const [group,fields]of Object.entries(groups??{})){
        if(group==='scene'&&!includeScene)continue;
        for(const [key,record]of Object.entries(fields??{})){
            const fact=typeof record?.fact==='string'?record.fact.trim():'';
            const prose=typeof record?.prose==='string'?record.prose.trim():'';
            if(fact||prose)(facts[group]??={})[key]=fact||prose;
            if(prose)(literature[group]??={})[key]=prose;
        }
    }
    const items=assets.filter(item=>item.name).map(item=>({
        id:item.item_id,slot:item.slot,name:item.name,wearState:item.wear_state||'unknown',
        condition:item.condition,location:item.location?.label||'',quantity:item.quantity,
        design:[item.design?.fact,item.design?.prose].filter(Boolean).join('；'),
        designRecord:structuredClone(item.design??{}),
        members:(item.members??[]).map(member=>({label:member.label||member.member_id||'',wearState:member.wear_state||'unknown',condition:member.condition,location:member.location?.label||''})),
        memberRecords:structuredClone(item.members??[]),
        legalOwnerId:item.legal_owner_id,legalOwnerName:item.legal_owner_name
    }));
    return {facts,literature,items};
}

function archiveAliases(person) {
    const values=[person?.aliases,person?.identity?.aliases].filter(Array.isArray).flat();
    return [...new Set(values.filter(v=>typeof v==='string' && v.trim()).map(v=>v.trim()))];
}

export function archivePeople(summary) {
    return (summary?.characters ?? []).filter(person => !person.blocked && person.character_id && person.name)
        .map(person => ({id:person.character_id,name:person.name,active:person.active,
            aliases:archiveAliases(person)}));
}

export async function optionalLooks(bridge, source, bindings = {}, useArchive = true, timeout = 10000, brief, onRead) {
    const report = (status,count=0,message) => {
        try { onRead?.({status,count,...(message ? {message} : {})}); } catch { /* Reporting cannot discard available profiles. */ }
    };
    if (!useArchive && !Object.keys(bindings).length) { report('disabled'); return []; }
    if (typeof bridge?.fullInspector!=='function') {report(useArchive?'unavailable':'disabled');if(useArchive)throw Error('已启用角色档案参考，但档案接口不可用。请启用配套 Core，或主动关闭本轮档案参考。');return[];}
    let timer;
    const read = async () => {
        const summary = await bridge.fullInspector();
        const runtime = summary?.runtime;
        const visible = source.selectedText ?? source.visualText ?? source.text;
        const active = archivePeople(summary);
        const blocked = new Set((summary?.characters ?? []).filter(person => person.blocked).map(person => person.character_id));
        const nodes = useArchive ? (await bridge.historyIndex?.()) ?? [] : [];
        // A reply's end state may contain changes that occur after the selected moment.
        const history = nodes.reduce((previous,node) => Number.isInteger(Number(node.message_id)) &&
            (source.passage ? Number(node.message_id) < source.index : Number(node.message_id) <= source.index) &&
            (!previous || Number(node.message_id) > Number(previous.message_id)) ? node : previous,null);
        const verified=history&&bridge.verifyVisualMoment&&source.replyRevision ?
            await bridge.verifyVisualMoment(history.node_key,source.key,source.readingPolicy) : undefined;
        if(verified===null)throw Error('此前楼层、回复版本或读取规则已变。请先核对档案历史，或关闭本次档案参考。');
        const safeRuntime = value => !value?.rebuild_required && !value?.requires_sync;
        const lastProcessed = Number(runtime?.last_processed_message_id);
        const current = !source.passage && Number(history?.message_id)===source.index && history?.current && source.latest && safeRuntime(runtime) &&
            Number(runtime?.last_processed_message_id) === source.index &&
            (!runtime?.active_head || runtime.active_head === history.node_key);
        const lastKnown = useArchive && !history && source.latest && safeRuntime(runtime) &&
            Number.isInteger(lastProcessed) && (source.passage ? lastProcessed < source.index : lastProcessed <= source.index);
        if(source.passage && useArchive && !history && !lastKnown && !active.length)return {results:[],failed:false};
        // NG.1's compact roster contains names only. The matching historical
        // node carries aliases for *that* version, including other people.
        // Never fill a prior snapshot from a newer live identity.
        const snapshot = history && !current ? await bridge.historyDetail(history.node_key) : null;
        const aliasNode=current&&verified&&typeof bridge.historyDetail==='function' ?
            await bridge.historyDetail(history.node_key) : null;
        const aliasIndex=new Map((aliasNode?.characters??[]).map(v=>[v.id??v.character_id,archiveAliases(v)]));
        if(current||lastKnown)for(const person of active){
            const selected=summary.selected?.character_id===person.id?summary.selected:null;
            person.aliases=[...new Set([...person.aliases,...(aliasIndex.get(person.id)??[]),...archiveAliases(selected)])];
        }
        const historical = new Map((snapshot?.characters ?? []).filter(person => !blocked.has(person.id??person.character_id) &&
            !person.status?.user_blocked && !person.status?.detached_from_active_timeline).filter(person=>typeof(person.id??person.character_id)==='string'&&!!(person.id??person.character_id)).map(person => [person.id??person.character_id,person]));
        const people = new Map(active.filter(person => !snapshot || historical.has(person.id) || bindings[person.id]?.type === 'fan')
            .filter(person=>typeof(person.id??person.character_id)==='string'&&!!(person.id??person.character_id)).map(person => [person.id??person.character_id,person]));
        for (const [id, person] of historical) people.set(id,{id,name:person.name,aliases:archiveAliases(person)});
        const named = [...people.values()].map(person => ({...person, identity:bindings[person.id]}));
        // Match against the entire roster. A shorter name embedded in a
        // longer one is not a second person, but identical aliases keep both.
        const explicit = new Set(briefCastHints(brief).flatMap(text=>matchingCharacters(named,text)));
        const mentioned=new Set([...matchingCharacters(named,visible,source.speaker),
            ...matchingCharacters(named,source.earlierInReply)]);
        const relevant = named.filter(person=>explicit.has(person.id)||mentioned.has(person.id))
            .sort((a,b)=>Number(explicit.has(b.id))-Number(explicit.has(a.id)) +
                (Number(b.identity?.type==='fan')-Number(a.identity?.type==='fan'))*0.5);
        if(relevant.length>12)throw Error('匹配到超过 12 位档案人物。请缩小本组选段或关闭本次档案参考，避免漏掉同名人物。');
        const reads = await Promise.allSettled(relevant.map(async ({id,name,aliases,identity}) => {
            const fan = identity?.type === 'fan' ? identity : undefined;
            const live = current || lastKnown ? await bridge.fullInspector(id) : null;
            const matchesFloor = !!live?.selected && live.selected.character_id === id && safeRuntime(live.runtime) &&
                !live.selected.status?.user_blocked && !live.selected.status?.detached_from_active_timeline &&
                Number(live.runtime?.last_processed_message_id) === lastProcessed &&
                live.runtime?.active_head === runtime.active_head;
            const view = matchesFloor ? live.selected : historical.get(id);
            if(useArchive&&(!view||(verified&&source.passage&&!view.v59&&!view.v58&&!view.visual59)))throw Error('角色 '+name+' 缺少对应时点的有效档案，请先核对来源。');
            const references=[...new Set([...aliases,...archiveAliases(view)])];
            return {id,name,...(references.length?{aliases:references}:{}),identity:fan,...appearance(view),...(view ? {archiveSource:{
                kind:matchesFloor ? (current ? 'current' : 'last_known') : 'snapshot',
                ...(verified&&{swipe:verified.swipe,snapshot:view.snapshotId||view.current_snapshot_id||view.current_snapshot?.snapshot_id||history.node_key}),
                messageId:matchesFloor ? lastProcessed : Number(history.message_id),
                timing:!source.passage && (matchesFloor ? lastProcessed : Number(history.message_id))===source.index
                    ? 'selected reply' : 'before this reply'
            }} : {})};
        }));
        return {results:reads.filter(row=>row.status==='fulfilled').map(row=>row.value),
            failed:reads.some(row=>row.status==='rejected'),failure:reads.find(row=>row.status==='rejected')?.reason?.message};
    };
    try {
        const timedOut = Symbol('timeout');
        const result = await Promise.race([read(), new Promise(resolve => { timer = setTimeout(() => resolve(timedOut), timeout); })]);
        if(result===timedOut){report('timeout');if(useArchive)throw Object.assign(Error('角色档案读取超时，本轮没有提交生图。'),{archiveReadReported:true});return[];}
        if(useArchive&&result.failed)throw Error(result.failure||'部分角色档案未能完整读取。');
        const count = result.results.filter(person=>Object.keys(person.facts).length || person.items.length).length;
        report(!useArchive ? 'disabled' : count ? 'read' : result.failed ? 'error' : 'empty',count,
            result.failed ? '部分角色档案未能读取。' : undefined);
        return result.results;
    } catch(error) {if(!error.archiveReadReported)report('error',0,String(error?.message||error));if(useArchive)throw error;return[];} finally { clearTimeout(timer); }
}

export function priorContext(ctx, index, count) {
    if (!count) return [];
    const result=[];
    for(let i=Math.min(index,ctx.chat.length)-1;i>=0&&result.length<count;i--){
        const text=prose(ctx.chat[i],ctx);
        if(text)result.push(text.slice(-1800));
    }
    return result.reverse();
}
