import {archiveScope} from './identity.js';

// TauriTavern stores these references in the chat header. Never put image bytes there.
const legacyNamespace='avsInlineArtV1';
const records=ctx=>ctx.chatMetadata?.extensions?.[legacyNamespace];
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

// One native extension slot per reply. A change to an older floor must never
// replace the index of the entire chat. Keep the full key to reject collisions.
const saving=new WeakSet();
function slotFor(key){
    let a=2166136261,b=5381;
    for(let i=0;i<key.length;i++){
        const c=key.charCodeAt(i);
        a=Math.imul(a^c,16777619);
        b=Math.imul(b,33)^c;
    }
    return 'avsInlineArtV2_'+(a>>>0).toString(16)+'_'+(b>>>0).toString(16);
}

export function hasArtIndex(ctx){
    return Object.keys(ctx.chatMetadata?.extensions??{}).some(k=>k===legacyNamespace||k.startsWith('avsInlineArtV2_'));
}

export function artEntries(ctx,index){
    const message=ctx.chat?.[index];
    if(!message)return [];
    const key=keyFor(message,index);
    const saved=ctx.chatMetadata?.extensions?.[slotFor(key)];
    const rows=saved?.key===key?saved.entries:records(ctx)?.[key]??message.extra?.avsInlineArt;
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
    if(archiveScope(ctx)!==scope||ctx.chat[index]!==message||message.mes!==raw||
        (message.swipe_id??0)!==swipe||message.extra?.display_text!==display)
        throw Error('楼层或回复版本已变更，请重新定位。');
    if(saving.has(header))throw Error('当前聊天仍在保存配图，请稍后重试。');
    const key=keyFor(message,index),namespace=slotFor(key);
    const extensions=header.extensions??={};
    if(typeof extensions!=='object'||Array.isArray(extensions))throw Error('聊天扩展数据格式不正确，已停止插入。');
    const before=extensions[namespace];
    if(before!==undefined&&(before?.key!==key||!Array.isArray(before.entries)))
        throw Error('当前楼层配图索引异常，已停止写入。');
    const value={key,entries:update(artEntries(ctx,index))};
    saving.add(header);
    try{
        // Mirror into live metadata so a later host chat save retains this slot.
        extensions[namespace]=value;
        try{
            const result=await step('写入本楼配图',30000,()=>meta.setExtension({namespace,value}));
            if(result===false||result?.success===false)throw Error('酒馆拒绝保存配图。');
        }catch(error){
            if(!error.artTimeout){
                if(extensions[namespace]===value){
                    if(before===undefined)delete extensions[namespace];
                    else extensions[namespace]=before;
                }
                throw error;
            }
            // A timed-out native commit may finish late. Never submit it twice.
            progress('写入未返回，正在核对第 '+index+' 楼存档…',4);
            try{
                const saved=await step('核对配图索引',15000,()=>meta.get());
                if(!same(saved?.extensions?.[namespace],value))throw Error('存档尚未匹配。');
            }catch(reason){
                throw Object.assign(Error('写入结果未确认，请重新加载聊天核对，勿重复插入。'+reason.message),{chatArtSaveUncertain:true});
            }
        }
        progress('正在核对第 '+index+' 楼的配图记录…',4);
        if(!same(header.extensions?.[namespace],value))
            throw Object.assign(Error('聊天配图记录已变化，请重新加载聊天核对。'),{chatArtSaveUncertain:true});
    }finally{
        saving.delete(header);
    }
}
