import assert from 'node:assert/strict';
import {persistChatArt} from '../src/chat-art.js';
import {artEntries} from '../src/chat-art-records.js';
import {archiveScope} from '../src/identity.js';

for(const group of [false,true]){
    const index=1490;
    const ctx={chatId:'daily',groupId:group?'g':undefined,chat:Array.from({length:index+1},(_,i)=>({
        name:'测试',send_date:i,mes:'正文 '+i,extra:{},swipe_id:0
    })),chatMetadata:{extensions:{unrelated:{ok:true}}},updateMessageBlock(){},saveChat(){throw Error('unexpected full save');}};
    const message=ctx.chat[index];
    message.extra.avsInlineArt=[{id:'legacy'}];
    const original=structuredClone(message);
    const target={index,scope:archiveScope(ctx),message,swipe:0,raw:message.mes};
    let disk=structuredClone(ctx.chatMetadata),writes=0;
    const metadata={
        get:async()=>structuredClone(disk),
        async setExtension({namespace,value}){
            assert.equal(namespace,'avsInlineArtV1');
            assert(!JSON.stringify(value).includes('正文 1489'));
            disk.extensions[namespace]=structuredClone(value);
            writes++;
        }
    };
    const handle=()=>({ref:group?{kind:'group',chatId:'daily'}:{kind:'character',fileName:'daily'},metadata});
    const host={__TAURITAVERN__:{api:{chat:{current:{handle}}}}};
    const save=update=>persistChatArt(()=>ctx,target,update,()=>{throw Error('unexpected full read');},host);
    await save(rows=>[...rows,{id:'new',asset:'image:i'}]);
    ctx.chatMetadata=structuredClone(disk);
    assert.deepEqual(artEntries(ctx,index).map(r=>r.id),['legacy','new']);
    assert.deepEqual(message,original);
    assert.equal(artEntries(ctx,index-1).length,0);
    message.swipe_id=1;
    assert(!artEntries(ctx,index).some(r=>r.id==='new'));
    message.swipe_id=0;
    await save(rows=>rows.map(r=>({...r,anchor:{block:2}})));
    assert.equal(artEntries(ctx,index)[1].anchor.block,2);
    await save(()=>[]);
    assert.deepEqual(artEntries(ctx,index),[]);
    assert.deepEqual(disk.extensions.unrelated,{ok:true});
    metadata.setExtension=async()=>{throw Error('disk error');};
    await assert.rejects(save(()=>[{id:'failed'}]),/disk error/);
    assert.deepEqual(ctx.chatMetadata,disk);
    disk.extensions.avsInlineArtV1.other=[];
    await assert.rejects(save(()=>[]),/不一致/);
    assert.equal(writes,3);
}
console.log('TauriTavern metadata insert/reload/swipe/move/remove/rollback checks passed');
