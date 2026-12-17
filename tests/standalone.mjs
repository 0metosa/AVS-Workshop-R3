import assert from 'node:assert/strict';
import {createCore} from '../src/archive/core.js';
import {archiveHost} from '../src/archive/host.js';
import {parsePromptObject} from '../src/planning.js';
import rules from '../src/archive/rules.js';
const listeners=new Map();
const ctx={chatId:'test',characterId:0,characters:[{name:'Test',avatar:'test.png'}],
    chat:[{mes:'灯塔',name:'Test'}],chatMetadata:{variables:{other:1}},extensionSettings:{},
    eventTypes:{GENERATION_ENDED:'end',GENERATION_STARTED:'start',CHAT_CHANGED:'change'},
    eventSource:{on:(k,f)=>listeners.set(k,f),off:k=>listeners.delete(k)},saveChat:async()=>true};
globalThis.window=globalThis;
globalThis.SillyTavern={getContext:()=>ctx};
const connection=()=>({visionBase:'https://example.invalid/v1',visionKey:'test',visionModel:'test'});
assert.equal(rules.length,346);
const core=createCore(window,connection);
assert.equal(core.active(),false);
const res=await core.resources('灯塔下，女孩换上了白色连衣裙和高跟鞋。');
console.log('rules',res.eligible,res.active,res.entries.length);
assert.ok(res.entries.length>0&&res.entries.length<res.active);
assert.ok(res.entries.reduce((n,r)=>n+r.content.length,0)<=4200);
assert.equal(ctx.chatMetadata.variables.acgn_visual_v4,undefined);
await core.start();
assert.equal(core.active(),true);
assert.equal(ctx.chatMetadata.variables.other,1);
assert.equal(ctx.chatMetadata.variables.acgn_visual_v4.meta.schema_version,6);
assert.ok(Array.isArray((await core.bridge.fullInspector()).characters));
assert.ok(Array.isArray(await core.bridge.historyIndex()));
assert.throws(()=>createCore(window,connection));
ctx.chatId='other';listeners.get('change')();
assert.equal(listeners.size,0);assert.equal(window.__AVS_V4_BRIDGE__,undefined);
const old=ctx.chatMetadata.variables.acgn_visual_v4;
old.runtime.history_quarantined=true;
const original=JSON.stringify(old);
let requests=0;
window.fetch=async (url,init)=>{
    requests++;
    assert.ok(url.endsWith('/chat/completions'));
    return Response.json({choices:[{message:{content:'{"characters":[]}'},finish_reason:'stop'}]});
};
const split=createCore(window,connection,true);
await split.start();
listeners.get('start')('normal',{},false);
ctx.chat.push({mes:'灯塔与橘猫',name:'Test'});
listeners.get('end')(1);
for(let i=0;i<50&&!ctx.chatMetadata.variables.acgn_visual_avs317.timeline.active_head;i++)
    await new Promise(resolve=>setTimeout(resolve,100));
assert.equal(requests,1);
assert.ok(ctx.chatMetadata.variables.acgn_visual_avs317.timeline.active_head,split.bridge.logs().join(' '));
assert.equal(JSON.stringify(old),original);
assert.equal(ctx.chatMetadata.variables.acgn_visual_v4,old);
split.stop();
const adapter=archiveHost(window);
ctx.saveChat=async()=>{throw Error('save failed')};
await assert.rejects(adapter.insertOrAssignVariables({test:1},{type:'message',message_id:0}));
assert.equal(ctx.chat[0].variables,undefined);
const parse=output=>parsePromptObject({output},v=>v.base);
assert.equal(parse(JSON.stringify(JSON.stringify({base:'new'}))),'new');
assert.throws(()=>parse('{"base":"missing'));
console.log('standalone passed');

const {shouldIllustrate}=await import('../src/api.js');
const bodies=[];
window.fetch=async (url,init)=>{
    const body=JSON.parse(init.body);bodies.push(body);
    if(bodies.length===2)return Response.json({error:{message:'response_format unsupported'}},{status:400});
    return Response.json({choices:[{message:{content:bodies.length===1?'{"draw"':'{"draw":true}'}}]});
};
assert.equal(await shouldIllustrate({...connection(),visionRetryLimit:2},{visualText:'test'},new AbortController().signal),true);
assert.equal(bodies.length,3);
assert.equal(bodies[1].response_format.type,'json_object');
assert.deepEqual(bodies[0],bodies[2]);
assert.deepEqual(bodies[0].messages,bodies[1].messages);
console.log('structured retry and fallback passed');
