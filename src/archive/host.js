import {archiveScope} from '../identity.js';
import rules from './rules.js';

const book='03_AVS_WORLD_BOOK_V4.2.9_IMPORT';
export function selectRules(rows,text,design,budget=4200){
    const evidence=(text+' '+(design?.text||'')).toLowerCase();
    const scored=rows.map(row=>{
        const hits=row.keys.filter(k=>k&&evidence.includes(String(k).toLowerCase()));
        const priority=row.name==='[AVS][CORE] 视觉创作总则'?1000:
            hits.length?100+Math.min(60,hits.length*10):row.preferred?90:row.constant?1:0;
        return {row,priority};
    }).sort((a,b)=>b.priority-a.priority||a.row.order-b.row.order);
    const selected=[];
    for(const {row,priority} of scored){
        const size=row.content.length+row.name.length+row.book.length+40;
        if(size>budget||!priority)continue;
        budget-=size;selected.push(row);
    }
    return selected.sort((a,b)=>a.order-b.order);
}

export function archiveHost(host){
    const context=()=>host.SillyTavern.getContext();
    const initial=context(), scope=archiveScope(initial);
    if(!scope||!initial.chat?.length||!initial.eventSource?.on||!initial.eventTypes?.GENERATION_ENDED)
        throw Error('当前聊天不支持自动档案录入。');
    let stopped=false;
    const active=()=>!stopped&&scope===archiveScope(context())&&initial.chat===context().chat&&
        (!adapter.owner||adapter.owner===host.__AVS_V4_BRIDGE__);
    function live(){
        if(!active())throw Error('聊天已切换，停止档案写入。');
        return context();
    }
    function getChatMessages(id){
        const chat=live().chat;
        const convert=(m,i)=>({message_id:i,role:m.is_user?'user':m.is_system?'system':'assistant',
            name:m.name,message:String(m.mes??''),is_hidden:!!m.is_system,swipe_id:m.swipe_id??0});
        return typeof id==='number'?(chat[id]?[convert(chat[id],id)]:[]):chat.map(convert);
    }
    function location(o){
        const c=live();
        if(o.type==='chat')return [c.chatMetadata,'variables'];
        if(o.type!=='message')throw Error('不支持的变量范围。');
        const m=c.chat[o.message_id];
        if(!m||m.variables!=null&&!Array.isArray(m.variables))throw Error('不兼容的楼层变量，已停止写入。');
        return [m,m.swipe_id??0];
    }
    function getVariables(o){
        const [owner,key]=location(o);
        return (o.type==='chat'?owner.variables:owner.variables?.[key])??{};
    }
    async function updateVariablesWith(fn,o){
        const c=live(),[owner,key]=location(o),chat=o.type==='chat';
        const old=owner.variables;
        if(old!=null&&typeof old!=='object')throw Error('原变量格式不兼容，未写入。');
        const variables=getVariables(o);
        if(!variables||typeof variables!=='object'||Array.isArray(variables))throw Error('未识别的变量格式，未写入。');
        const next=fn({...variables});
        const saved=chat?next:Object.assign([...(old||[])],{[key]:next});
        const persist=chat&&c.saveMetadata?c.saveMetadata:c.saveChat;
        if(typeof persist!=='function')throw Error('酒馆没有可用的保存接口。');
        owner.variables=saved;
        try{
            if(await persist.call(c)===false)throw Error('酒馆未确认档案保存。');
        }catch(error){
            if(owner.variables===saved){
                if(old===undefined)delete owner.variables;
                else owner.variables=old;
            }
            throw error;
        }
        live();
    }
    function eventOn(event,fn){
        const source=initial.eventSource;
        const listener=(...args)=>{
            if(!active()){adapter.stop();return;}
            return fn(...args);
        };
        source.on(event,listener);
        return {stop:()=>source.off?source.off(event,listener):source.removeListener?.(event,listener)};
    }
    const adapter={active,eventOn,eventMakeLast:eventOn,tavern_events:initial.eventTypes,getChatMessages,getVariables,updateVariablesWith,
        insertOrAssignVariables:(patch,o)=>updateVariablesWith(vars=>Object.assign(vars,patch),o),
        getWorldbookNames:()=>[book],getWorldbook:async name=>name===book?rules:[],
        stop(){if(stopped)return;stopped=true;adapter.dispose?.();}};
    return adapter;
}
