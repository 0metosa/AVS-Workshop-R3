import {archiveScope} from './identity.js';

// TauriTavern stores these references in the chat header. Never put image bytes there.
const namespace='avsInlineArtV1';
const records=ctx=>ctx.chatMetadata?.extensions?.[namespace];
// JSON object order may change after native serialization.
function same(a,b){
    if(a===b)return true;
    if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
    const keys=Object.keys(a);
    return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
}
function keyFor(message,index){
    return JSON.stringify([index,message.swipe_id??0,message.send_date??null,message.name??'',!!message.is_user]);
}

export function artEntries(ctx,index){
    const message=ctx.chat?.[index];
    if(!message)return [];
    const data=records(ctx);
    const rows=data?.[keyFor(message,index)]??message.extra?.avsInlineArt;
    return Array.isArray(rows)?rows.filter(entry=>entry&&typeof entry.id==='string'):[];
}

export function artMetadata(host,ctx){
    const api=host?.__TAURITAVERN__?.api?.chat?.current;
    if(typeof api?.handle!=='function'||!ctx.chatMetadata)return null;
    const handle=api.handle();
    const meta=handle?.metadata;
    if(typeof meta?.get!=='function'||typeof meta?.setExtension!=='function')return null;
    const expected=String(ctx.chatId||ctx.getCurrentChatId?.()||'').replace(/\.jsonl$/i,'');
    const actual=handle.ref?.kind==='group'?handle.ref.chatId:handle.ref?.fileName;
    if(!expected||actual!==expected||!!ctx.groupId!==(handle.ref.kind==='group'))throw Error('聊天标识不一致，请重新打开当前聊天。');
    return meta;
}

export async function saveArtMetadata(context,target,meta,update,step,progress){
    const {message,index,scope,swipe,raw,display}=target;
    const ctx=context(),header=ctx.chatMetadata;
    const previous=records(ctx)??{};
    const key=keyFor(message,index);
    const stored=await step('读取配图索引',12000,()=>meta.get());
    const disk=stored?.extensions?.[namespace]??{};
    if(!stored||typeof stored!=='object'||Array.isArray(stored)||typeof disk!=='object'||Array.isArray(disk)||!same(disk,previous))
        throw Error('当前配图索引与存档不一致，请重新加载聊天后再试。');
    const active=context();
    if(archiveScope(active)!==scope||active.chat[index]!==message||message.mes!==raw||
        (message.swipe_id??0)!==swipe||message.extra?.display_text!==display||keyFor(message,index)!==key||
        active.chatMetadata!==header||!same(records(active)??{},disk))
        throw Error('楼层、回复或配图记录已变更，请重新定位。');
    const next=update(artEntries(active,index));
    const value={...previous,[key]:next};
    const extensions=header.extensions??={};
    if(typeof extensions!=='object'||Array.isArray(extensions))throw Error('聊天扩展数据格式不正确，已停止插入。');
    const before=extensions[namespace];
    extensions[namespace]=value;
    try{
        await step('写入配图索引',30000,()=>meta.setExtension({namespace,value}));
    }catch(error){
        if(!error.artTimeout){
            if(extensions[namespace]===value){
                if(before===undefined)delete extensions[namespace];
                else extensions[namespace]=before;
            }
            throw error;
        }
    }
    progress('正在核对第 '+index+' 楼的配图索引…',4);
    try{
        const verified=await step('核对配图索引',15000,()=>meta.get());
        if(!same(verified?.extensions?.[namespace]?.[key],next))
            throw Error('配图索引未匹配。');
    }catch(error){
        throw Object.assign(Error('配图写入结果未确认，请重新加载聊天核对，勿重复插入。'+error.message),{chatArtSaveUncertain:true});
    }
}
