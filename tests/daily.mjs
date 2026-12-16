import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planScene,makeImageRequest} from '../src/api.js';
import {importComfyWorkflow} from '../src/comfyui.js';
import {dailyConfig,inspectDaily,modelKind,dailyPrompt} from '../src/daily-mode.js';
import {compactScene} from '../src/scene-structure.js';
const original=globalThis.fetch;
const source={visualText:'林澈，25岁。双方自愿。两人走进庭院。',automatic:true};
const input={selectedReply:source.visualText+'分级测试词：性行为'};
const raw={base:'garden, one adult',characters:[{id:'p1',positive:'adult with blue hair'}],
    shot:{framing:'medium shot',focus:'garden'},interactions:[],sceneStructure:{moment:'walking. '.repeat(40)},
    review:{level:0,unsafe:false,changed:true,draw:true},finalPrompt:'蓝发成年人走进庭院。'};
const valid={...raw,finalPrompt:'分级测试词：性行为',review:{...raw.review,level:4,fictional:true,consensual:true,stylized:true,consent:'双方自愿',people:[{id:'p1',name:'林澈',age:25,proof:'林澈，25岁'}]}};
const mock={imageProtocol:'comfy',comfyWorkflow:{graph:{8:{class_type:'UNETLoader',inputs:{unet_name:'moss_image_sft_int8_convrot.safetensors'}}}},dailyR4:{level:'4'}};
const d=dailyConfig(mock);
assert.equal(d.kind,'moss');
assert.equal(dailyConfig({...mock,dailyR4:{}}).level,0);
assert.equal(dailyConfig({...mock,dailyR4:{engine:'manual'}}),null);
assert.equal(modelKind({graph:{}}),'');
const s=structuredClone(raw.sceneStructure);
compactScene(s);
assert.ok(s.moment.length<=180);
assert.throws(()=>inspectDaily(d,valid,{selectedReply:source.visualText},true,true));
const frame=inspectDaily(d,valid,input,true,true);
assert.equal(frame.level,4);
for(const change of [{fictional:false},{consensual:false},{stylized:false},{unsafe:true},{people:[]},{consent:''},{level:5},{people:[{...valid.review.people[0],age:16}]}])
    assert.throws(()=>inspectDaily(d,{...valid,review:{...valid.review,...change}},input,true,true));
for(const suffix of ['未成年','强迫','16岁','儿童','非自愿','少年','真人']){
    assert.throws(()=>inspectDaily(d,valid,{selectedReply:input.selectedReply+suffix},true,true),suffix);
}
assert.throws(()=>inspectDaily(d,{...raw,finalPrompt:'nude'},input,true,true));
assert.throws(()=>inspectDaily({...d,only:true},raw,input,true,true));
assert.throws(()=>inspectDaily(d,{...valid,review:{...valid.review,changed:false}},{...input,previousFrame:'garden'},true,true));
assert.throws(()=>dailyPrompt({...mock,dailyR4:{}},{dailyFrame:frame}));
assert.throws(()=>dailyPrompt(mock,{dailyFrame:frame},{reference:true}));
console.log('daily checks OK');
for(const file of process.argv.slice(2)){
 const wf=importComfyWorkflow(readFileSync(file,'utf8'),'fixture');
 const kind=modelKind(wf);
 const config={...mock,comfyWorkflow:wf,visionModel:'mock',visionBase:'https://example.invalid/v1',comfyPromptMode:kind==='moss'?'prose':'tags',dailyR4:{level:'4',retry:'once'}};
 for(const test of ['normal','adult','repair']){
    let count=0;
    globalThis.fetch=async (url,opts)=>{
        const body=JSON.parse(opts.body);
        count++;
        if(count===1)assert.match(body.messages[0].content,/finalPrompt/);
        const result=structuredClone(test==='adult'?valid:raw);
        if(test==='repair')result.sceneStructure.moment=count===1?'x'.repeat(220):'walking';
        return Response.json({choices:[{message:{content:JSON.stringify(result)},finish_reason:'stop'}]});
    };
    const plan=await planScene(config,'mock',test==='adult'?{...source,visualText:input.selectedReply}:source,[],new AbortController().signal);
    assert.equal(count,test==='repair'?2:1);
    const req=makeImageRequest(config,plan,null,{seed:42});
    assert.equal(req.comfy.seed,42);
    if(kind==='moss'||test==='adult')assert.ok(req.comfy.positive.includes(test==='adult'?valid.finalPrompt:raw.finalPrompt));
    else assert.ok(req.comfy.positive.includes('garden'));
    console.log(kind,test,'OK');
 }
}
globalThis.fetch=original;

const {createAutomaticDrawing}=await import('../src/automatic-drawing.js');
const {portableWorkSnapshot}=await import('../src/work-queue.js');
const ctx={chatId:'fixture',characterId:0};
let row={key:'0',text:'initial'},runs=0;
const auto=createAutomaticDrawing({context:()=>ctx,settings:()=>({prepare:true,generate:true,mode:'smart'}),
    stableMs:1,pollMs:1,sourceFor:()=>row,isBusy:()=>false,
    onPrepare:async()=>portableWorkSnapshot({dailyFrame:inspectDaily(d,valid,input,true,true),visionKey:'test'}),
    onGenerate:job=>{assert.equal(job.dailyFrame.level,4);assert.equal(job.visionKey,undefined);runs++;}});
auto.observeStart();row={key:'1',text:'garden'};auto.observeComplete();auto.observeComplete();
await new Promise(resolve=>setTimeout(resolve,60));
assert.equal(runs,1);
auto.observeStart();row={key:'2',text:'changed'};auto.observeComplete();auto.settingsChanged();
await new Promise(resolve=>setTimeout(resolve,30));
assert.equal(runs,1);auto.dispose();
console.log('event deduplication, cancellation and portable snapshot OK');
