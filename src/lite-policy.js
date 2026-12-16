export const direct=o=>o?.prepare===true && ['smart','all'].includes(o.mode);
export function gate(history,scope,source,chat,options){
    const body=source.visualText.replace(/\s+/g,' ').trim();
    if(!body)return '空回复';
    const last=history.get(scope);
    if(!last)return '';
    if(last.replies.includes(body))return '重复剧情';
    const distance=chat.slice(last.index+1,source.index+1).filter(m=>!m.is_user&&!m.is_system&&!m.extra?.isSmallSys&&m.mes?.trim()).length;
    if(source.index>last.index&&distance<(options.gap||1))return '未达到回复间隔';
    return '';
}
export function remember(history,scope,source){
    const replies=history.get(scope)?.replies||[];
    history.set(scope,{index:source.index,replies:[...replies.slice(-9),source.visualText.replace(/\s+/g,' ').trim()]});
    if(history.size>20)history.delete(history.keys().next().value);
}