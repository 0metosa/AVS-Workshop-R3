import assert from 'node:assert/strict';
import {visionRetry} from '../src/vision-retry.js';
import {profileBridge} from '../src/profiles.js';
import {scan,evidence} from '../src/archive-scan.js';
import {priorContext,optionalLooks,prose} from '../src/scene.js';
import {parsePromptObject} from '../src/planning.js';
import {rewriteScene,shouldIllustrate} from '../src/api.js';
import {revisionFields} from '../src/revision.js';
import {thumbnailView} from '../src/thumbnail-view.js';

let calls=0;
const delays=[],sleep=async ms=>delays.push(ms);
const fail=status=>Object.assign(Error('service'),{status,retryAfterMs:3100});
await assert.rejects(visionRetry(()=>{calls++;throw fail(429);},{limit:'2',sleep}));
assert.deepEqual(delays,[3100,4000]);
assert.equal(calls,3);
for(const status of [400,401,403,402,404]){
    await assert.rejects(visionRetry(()=>{throw fail(status);},{sleep}));
}
assert.equal(delays.length,2);
const cancel=new AbortController();
await assert.rejects(visionRetry(()=>{throw fail(503);},{limit:'continuous',signal:cancel.signal,notify:()=>cancel.abort()}),{name:'AbortError'});
await assert.rejects(visionRetry(()=>{throw fail(500);},{sleep,valid:()=>false}),/切换/);
assert.deepEqual(parsePromptObject({output:'{"text":"a,}", "x":[1,],}'},x=>x),{text:'a,}',x:[1]});

const originalFetch=globalThis.fetch;
try{
    const config={visionBase:'https://offline.invalid/v1',visionModel:'test',imageProtocol:'comfy',visionRetryLimit:2};
    let tries=0;
    globalThis.fetch=async()=>Response.json({choices:[{message:{content:++tries===1?'oops':'{"draw":true}'}}]});
    assert.equal(await shouldIllustrate(config,{visualText:'test'},new AbortController().signal),true);
    assert.equal(tries,2);
    const plan={base:'day',negative:'blur',characters:[]};
    globalThis.fetch=async()=>Response.json({choices:[{message:{content:'{"changes":{"base":"night","unknown":"bad"}}'}}]});
    const next=await rewriteScene(config,'',plan,revisionFields(plan),'night',new AbortController().signal);
    assert.deepEqual(next,{...plan,base:'night'});
    assert.equal(plan.base,'day');
}finally{globalThis.fetch=originalFetch;}

const chat=Array.from({length:310},(_,i)=>({mes:'Alice 穿蓝裙。'+i,is_user:i%7===0}));
for(const index of [0,1,50,309,310])for(const count of [1,5,12]){
    const ctx={chat};
    assert.deepEqual(priorContext(ctx,index,count),chat.slice(0,index).map(m=>prose(m,ctx)).filter(Boolean).slice(-count).map(t=>t.slice(-1800)));
}
let cache={},writes=0;
const run=()=>scan({chat,people:[{id:'id',name:'Alice'}],mode:'smart',cache,valid:()=>true,
    progress(){},signal:new AbortController().signal,checkpoint:async v=>{cache=structuredClone(v);writes++;}});
assert.equal((await run()).changed,310);
assert.equal(writes,3);
assert.equal((await run()).changed,0);
assert.equal(writes,3);
chat[10].swipe_id=1;
assert.equal((await run()).changed,1);
assert.equal(evidence(cache.rows,'id')[0].floor,309);

const snapshot={v59:{groups:{hair:{color:{fact:'black'}}}}};
const root={runtime:{history_quarantined:true},characters:{id:{identity:{name:'Alice'},current_snapshot_id:'a',snapshots:{a:snapshot}}},
    timeline:{active_head:'b',nodes:{b:{message_id:1,character_states:{id:{snapshot_id:'a'}}}}}};
const ctx={chat,chatMetadata:{variables:{acgn_visual_v4:root}}};
const read=notes=>optionalLooks(profileBridge(ctx,notes),{index:2,text:'Alice'});
const copy=structuredClone(root);
assert.deepEqual(await read(),[]);
assert.deepEqual((await read({id:{use:true,text:'red'}}))[0].facts,{appearance:{profile_note:'red'}});
assert.deepEqual(root,copy);
root.runtime={};
assert.equal((await read())[0].facts.hair.color,'black');
chat[1].swipe_id=1;
assert.deepEqual(await read(),[]);

let made=0;
const tiles=thumbnailView({URL:{createObjectURL(){made++;return 'blob:test';},revokeObjectURL(){}}});
tiles.show({},new Blob(['x']));tiles.clear();
await new Promise(r=>setTimeout(r,5));
assert.equal(made,0);
console.log('Android 3.1.5 regression passed');
