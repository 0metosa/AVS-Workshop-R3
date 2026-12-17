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
    const oldKey=JSON.stringify([1490,0,1490,'测试',false]);
    ctx.chatMetadata.extensions.avsInlineArtV1={[oldKey]:[{id:'legacy'}]};
    let disk=structuredClone(ctx.chatMetadata),writes=0,reads=0;
    const metadata={
        get:async()=>{reads++;throw Error('读取配图索引超时');},
        async setExtension({namespace,value}){
            assert.match(namespace,/^avsInlineArtV2_/);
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
    const earlier=ctx.chat[1466];
    const dest={...target,index:1466,message:earlier,raw:earlier.mes};
    const saveEarlier=()=>persistChatArt(()=>ctx,dest,rows=>[...rows,{id:'earlier',anchor:{block:23,offset:7}}],null,host);
    await saveEarlier();
    ctx.chatMetadata=structuredClone(disk);
    assert.deepEqual(artEntries(ctx,1466),[{id:'earlier',anchor:{block:23,offset:7}}]);
    assert.deepEqual(artEntries(ctx,1490).map(r=>r.id),['legacy','new']);
    assert.deepEqual(disk.extensions.avsInlineArtV1,{[oldKey]:[{id:'legacy'}]});
    assert.equal(reads,0);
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
    assert.equal(writes,4);
    assert.equal(reads,0);
    assert.equal(artEntries(ctx,1466).length,1);
    const timeout=()=>Object.assign(Error('timeout'),{artTimeout:true});
    metadata.setExtension=async({namespace,value})=>{
        writes++;
        disk.extensions[namespace]=structuredClone(value);
        throw timeout();
    };
    metadata.get=async()=>{reads++;return structuredClone(disk);};
    await save(()=>[{id:'delayed'}]);
    assert.equal(reads,1);
    assert.equal(writes,5);
    metadata.get=async()=>{throw timeout();};
    await assert.rejects(save(()=>[{id:'uncertain'}]),e=>e.chatArtSaveUncertain===true);
    assert.equal(writes,6);
}
console.log('TauriTavern 1490 -> 1466, V1 compatibility, no routine reads, rollback and late commit checks passed');
