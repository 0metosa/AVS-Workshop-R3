import {chooseCast,checkCast} from './illustration/cast.js';

// Only the chosen text and its past can describe an instant. None of these
// helpers write a profile, a swipe, or a host message.
export function replyRevision(message) {
    const value=JSON.stringify([message.mes,message.extra?.display_text??null,message.swipe_id??0]);
    let a=2166136261,b=5381;
    for(let i=0;i<value.length;i++){const n=value.charCodeAt(i);a=Math.imul(a^n,16777619);b=Math.imul(b,33)^n;}
    return [value.length,a>>>0,b>>>0].join('-');
}

export function priorEvidence(source) {
    if(!source.passage)return;
    const prefix=source.visualText.slice(0,source.passage.start);
    const offset=Math.max(0,prefix.length-6000);
    const events=[];
    for(const {segment,index} of new Intl.Segmenter('zh',{granularity:'sentence'}).segment(prefix.slice(offset))){
        const quote=segment.trim();if(!quote)continue;
        const start=offset+index+segment.indexOf(quote);
        if(offset>0&&index===0)continue; // Never treat a cut-off clause as evidence.
        events.push({start,end:start+quote.length,quote});
    }
    return {floor:source.index,swipe:source.swipe??0,priorIncomplete:offset>0,
        prior:events,selected:(source.passage.ranges??[source.passage]).map(({start,end})=>({start,end}))};
}

export function momentReceipt(source,looks=[],enabled=true){
    if(!source.passage)return;
    const trace=priorEvidence(source);
    return {floor:source.index,swipe:trace.swipe,ranges:trace.selected,revision:source.replyRevision,
        earlier:trace.prior.length,priorIncomplete:trace.priorIncomplete,enabled,
        unbound:Object.values(source.castChoices?.byMention??{}).filter(v=>v.id===null).length,
        people:looks.filter(v=>v.archiveSource).map(v=>({id:v.id,name:v.name,
            ...(v.castNames?.length?{confirmedAs:v.castNames}:{}),
            floor:v.archiveSource.messageId,snapshot:v.archiveSource.snapshot,swipe:v.archiveSource.swipe}))};
}

export function momentLabel(source,receipt=source?.moment){
    if(!source?.passage || !receipt)return '';
    const ranges=receipt.ranges.map(v=>(v.start+1)+'–'+v.end).join('、');
    const people=receipt.people.map(p=>p.name+'（'+(p.floor===-1?'本机补充':'第 '+p.floor+' 楼')+'，编号 '+p.id.slice(-6)+'）'+(p.confirmedAs?' · 已选“'+p.confirmedAs.join('、')+'”':'')).join('、');
    const prior=source.earlierInReply?.trim();
    return ['第 '+receipt.floor+' 楼 · 回复 '+(receipt.swipe+1)+' · 位置 '+ranges,
        '画这段　'+source.selectedText.slice(0,160)+(source.selectedText.length>160?'…':''),
        prior?'此前　'+(receipt.priorIncomplete||prior.length>120?'…':'')+prior.slice(-120):'本楼开头，没有更早的动作。',
        !receipt.enabled?'未使用档案。':people?'起始状态来自 '+people+'，后续变化以所选时刻为准。':
        '没有可核实的前序人物快照。本次只按正文和可用设定构图，不借用楼末状态。',
        receipt.unbound?'本次有 '+receipt.unbound+' 处同名引用按未录入角色处理。':'',
        receipt.priorIncomplete?'本楼前文过长，只采用最近的完整句子，请核对人物状态。':''].filter(Boolean).join('\n');
}

export async function chooseNames(people,options){
    return chooseCast(people,options,value=>replyRevision({mes:value}));
}

export function verifyCast(plan,looks,source,brief) {
    checkCast(plan,looks,source,brief);
}
