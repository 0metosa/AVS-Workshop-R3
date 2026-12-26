import assert from 'node:assert/strict';
import fs from 'node:fs';
import {applyMossSampler,applyMossFrame,mossLatent,wideScene} from '../src/moss-frame.js';
import {importComfyWorkflow} from '../src/comfyui.js';
import {makeImageRequest} from '../src/api.js';
assert.equal(wideScene('two adults embracing'),false);
assert.equal(wideScene('两人并肩作战'),true);
assert.equal(wideScene('two adults kissing'),false);
assert.equal(wideScene('A group',3),true);
assert.equal(wideScene('Subject 3 in the scene'),true);
assert.equal(wideScene('two people side by side'),true);
for(const file of process.argv.slice(2)){
    const workflow=importComfyWorkflow(fs.readFileSync(file,'utf8'),'Daily');
    const original=structuredClone(workflow),moss=!!workflow.graph[28];
    assert.equal(mossLatent(workflow.graph)!=null,moss);
    for(const mode of ['auto','original','portrait','landscape']){
        for(const [text,wide] of [['Three adults exchanging gifts at a cafe',true],['Two people embracing at a station',false]]){
            const config={imageProtocol:'comfy',imageProvider:'comfy',avsMode:'author',comfyPromptMode:moss?'prose':'tags',comfyWorkflow:workflow};
            const req=makeImageRequest(config,{base:text,negative:'text',characters:[]},null,{seed:330100,count:1});
            const expected=structuredClone(req.body.prompt),saved=structuredClone(workflow);
            if(moss&&(mode==='landscape'||mode==='auto'&&wide)){
                for(const g of [expected,saved.graph])Object.assign(g[26].inputs,{width:1248,height:832});
            }
            applyMossSampler(req,'original');
            assert.deepEqual(req.body.prompt,makeImageRequest(config,{base:text,negative:'text',characters:[]},null,{seed:330100,count:1}).body.prompt);
            applyMossSampler(req,'dpmpp_2m');
            applyMossFrame(req,mode,0);
            if(moss)for(const g of [expected,saved.graph])g[28].inputs.sampler_name='dpmpp_2m';
            assert.deepEqual(req.body.prompt,expected);
            assert.deepEqual(req.comfy.workflow,saved);
            applyMossSampler(req,'euler');
            if(moss)for(const g of [expected,saved.graph])g[28].inputs.sampler_name='euler';
            assert.deepEqual(req.body.prompt,expected);
            assert.deepEqual(req.comfy.workflow,saved);
            assert.deepEqual(workflow,original);
        }
    }
}
console.log('Frame checks passed');
