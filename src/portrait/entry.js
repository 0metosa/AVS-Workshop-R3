import {archiveScope} from '../identity.js';
import {fandomCardKey} from '../fandom.js';
import {posterCharacters} from '../poster.js?v=330';

// A dossier can disappear, be blocked, or refer to a different swipe while
// the local project loads. fullInspector(id) can return someone else in that case.
export function posterOrigin(ctx,expected){
    const scope=archiveScope(ctx),cardKey=fandomCardKey(ctx);
    if(!scope||!cardKey||expected&&(expected.scope!==scope||expected.cardKey!==cardKey))
        throw Error('聊天或角色卡已切换，请重新打开人物详情。');
    return {scope,cardKey};
}
export function posterRoster(summary){
    if(summary?.runtime?.requires_sync||summary?.runtime?.archive_preview)
        throw Error('当前只可查看历史档案，请先同步当前楼层。');
    const seen=new Set();
    const people=posterCharacters(summary);
    const list=[];
    for(const p of people){
        if(seen.has(p.id))throw Error('档案中存在重复角色编号，请核对档案。');
        seen.add(p.id);
        const sameName=people.some(other=>other.id!==p.id&&other.name===p.name);
        list.push({...p,display:sameName?p.name+' · '+p.id:p.name});
    }
    return list;
}
export function verifyPosterSelection(summary,id,expected){
    if(!id||!posterRoster(summary).some(p=>p.id===id)||summary.selected?.character_id!==id||
        summary.selected.status?.user_blocked||summary.selected.status?.detached_from_active_timeline)
        throw Error('这份人物档案已不可用，请重新选择。');
    const {revision,active_head:activeHead}=summary.runtime??{};
    if(expected&&((Object.hasOwn(expected,'revision')&&revision!==expected.revision)||
            (Object.hasOwn(expected,'activeHead')&&activeHead!==expected.activeHead)))
        throw Error('档案或回复版本已更新，请重新打开人物详情。');
    return {revision,activeHead};
}
