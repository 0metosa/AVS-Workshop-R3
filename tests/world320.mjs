import assert from 'node:assert/strict';
import {archiveService,worldIndex,mergePeople,exportPeople} from '../src/archive/world.js';
import {replayPayload,capturePacket} from '../src/replay.js';
import {sendAvsText} from '../src/avs-text.js';
const entries=[{comment:'薇拉角色性格档案',key:['薇拉','薇姐'],content:'外貌：银色长发',disable:true},
 {comment:'林千尺角色构筑',content:'姓名: 林千尺\n外貌：黑发'}, {comment:'剧情',content:'无关内容'}];
assert.deepEqual(worldIndex(entries,'小宇').map(x=>x.name),['小宇','薇拉','林千尺']);
const book=new Map(),calls=[],config={},listeners={};
let ctx={name1:'小宇',chatId:'A',characterId:0,characters:[{avatar:'a',data:{extensions:{world:'测试'}}}],
 loadWorldInfo:()=>({entries}),chat:[{name:'小宇',mes:'我穿着灰色大衣',is_user:true},{name:'旁白',mes:'薇姐换上蓝裙。林千尺短发。'}],
 eventSource:{on(k,v){listeners[k]=v},off(){}},eventTypes:{GENERATION_STARTED:'s',GENERATION_ENDED:'e'}};
const route={url:'https://example.invalid/v1/chat/completions',key:'local',model:'test'};
const service=archiveService({host:globalThis,context:()=>ctx,access:async(k,v)=>v===undefined?structuredClone(book.get(k)):book.set(k,structuredClone(v)),
 vision:()=>({visionBase:route.url,visionModel:route.model,visionKey:route.key}),scan:()=>route,settings:()=>config,save(){}});
globalThis.fetch=async(url,{body})=>{
 const u=JSON.parse(JSON.parse(body).messages.at(-1).content);calls.push(u);
 return Response.json({choices:[{message:{content:JSON.stringify({records:[{floor:u.rows[0].floor,appearance:'黑发',outfit:'蓝裙'}]})}}]});
};
service.bind();
const a=await service.load();assert.equal(calls.length,0);assert.equal(a.people.length,3);
a.people[1].locked=true;a.people[1].base='银发';
await service.analyze({from:0,to:1,full:true});
assert.equal(calls.length,3);assert.equal(calls[1].hint,'银发');assert.equal(a.people[1].base,'银发');
assert.equal(a.people[0].history.length,1);
assert((await service.enrich([],{index:1,visualText:'薇拉'}))[0].facts.appearance.world_profile.includes('银发'));
const parts={base:true,history:true,outfits:true,current:true};
const exp=exportPeople(a,parts);
ctx={...ctx,chatId:'B',chat:ctx.chat.slice()};
const b=await service.load();assert.equal(b.people[1].base,'银发');assert.equal(b.people[1].history.length,0);
mergePeople(b,exp,parts);assert.equal(b.people[1].history.length,0);assert.equal(b.people[1].past.length,1);
assert(!service.enabled());service.toggle();listeners.s('normal');ctx.chat.push({name:'旁白',mes:'薇拉换上红色外套。'});listeners.e();
await new Promise(r=>setTimeout(r,1400));assert.equal(b.people[1].history.at(-1)?.floor,2);
service.dispose();
let packet;
const body={model:'x',messages:[{role:'system',content:'same'},{role:'user',content:JSON.stringify({selectedReply:'x',drawingBrief:{scene:'old',focus:'same'}})}]};
capturePacket({recordScene:v=>packet=v},body,'{"usage":{"total_tokens":20}}','sample-token');
const replay=replayPayload(packet,'new');assert.equal(replay.messages[0].content,'same');
assert.deepEqual(JSON.parse(replay.messages[1].content),{selectedReply:'x',drawingBrief:{scene:'new',focus:'same'}});
assert.equal(packet.usage.total_tokens,20);assert.deepEqual(body,packet.body);
let headers;const host={crypto,fetch:async(u,i)=>{headers=i.headers;return Response.json({})}};
for(const url of ['https://opencode.ai/zen/go/v1','https://other.invalid/go/v1']){
 await sendAvsText(host,url,{method:'POST',headers:{},body:'{}',signal:new AbortController().signal});
 assert.equal(!!headers['x-opencode-session'],url.includes('opencode.ai'));
}
console.log('World index, automatic capture, migration, locks, replay and provider isolation passed');

{
const calls=[];
const android={crypto,__TAURITAVERN__:{api:{}},fetch:async(url,options)=>{
 calls.push([url,options]);return Response.json({data:[{id:'test'}]});
}};
const {providerFetch}=await import('../src/avs-text.js');
const base='https://opencode.ai/inference/go/openai/v1';
const auth={Authorization:'Bearer test'};
const post={method:'POST',headers:auth,body:'{"model":"test","messages":[]}',credentials:'omit'};
await providerFetch(android,base+'/models',{headers:auth});
await sendAvsText(android,base+'/chat/completions',post);
assert.deepEqual(calls.map(([url])=>url),['/models','/chat/completions'].map(path=>'/proxy/'+encodeURIComponent(base+path)));
assert.ok(calls[0][1].headers['x-opencode-session']);
assert.equal(calls[1][1].headers['x-opencode-session'],calls[0][1].headers['x-opencode-session']);
assert.equal(calls[1][1].headers.Authorization,auth.Authorization);
assert.equal(calls[1][1].body,post.body);
await sendAvsText(android,'https://example.invalid/go/v1/chat/completions',post);
assert.equal(calls[2][0],'https://example.invalid/go/v1/chat/completions');
assert.equal(calls[2][1].headers['x-opencode-session'],undefined);
const cancelled=AbortSignal.abort();
await assert.rejects(async()=>sendAvsText(android,base+'/chat/completions',{...post,signal:cancelled}));
assert.equal(calls.length,3);
console.log('Go model lookup, native transport, isolation and cancellation passed');
}
