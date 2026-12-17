import assert from 'node:assert/strict';
import {persistChatArt} from '../src/chat-art.js';
import {archiveScope} from '../src/identity.js';

const timer=globalThis.setTimeout;
const hang=()=>new Promise(()=>{});
try {
    globalThis.setTimeout=(callback,ms)=>timer(callback,ms>=8000?15:ms);
    for(const mode of ['saved','late','unknown','failure','verify','refresh']){
        const message={mes:'原文',extra:{keep:true},swipe_info:[{}]};
        let saves=0,updates=0;
        const steps=[];
        const ctx={chatId:'test',chat:[message],saveChat:async()=>{
            saves++;
            if(mode==='failure')throw Error('failure');
            if(['late','unknown'].includes(mode))return hang();
        },updateMessageBlock:()=>{updates++;if(mode==='refresh')return hang();}};
        const target={scope:archiveScope(ctx),index:0,message,raw:message.mes,swipe:0};
        const op=persistChatArt(()=>ctx,target,rows=>[...rows,{id:'art'}],async entries=>{
            if(mode==='verify')return hang();
            if(mode==='unknown')throw Error('not found');
            assert.deepEqual(entries,[{id:'art'}]);
        },undefined,(_,step)=>steps.push(step));
        if(mode==='failure'){
            await assert.rejects(op,/failure/);
            assert.deepEqual(message.extra,{keep:true});
        }else{
            if(['unknown','verify'].includes(mode))await assert.rejects(op,e=>e.chatArtSaveUncertain===true);
            else {
                const warning=await op;
                if(mode==='refresh')assert.match(warning,/已保存/);
                assert.equal(updates,1);
            }
            assert.deepEqual(message.extra.avsInlineArt,[{id:'art'}]);
            assert.deepEqual(message.swipe_info[0].extra.avsInlineArt,message.extra.avsInlineArt);
        }
        assert.deepEqual(steps,mode==='failure'?[3]:updates?[3,4,5]:[3,4]);
        assert.equal(saves,1);
        assert.equal(message.mes,'原文');
    }
} finally {globalThis.setTimeout=timer;}
console.log('Chat art persistence tests passed');
