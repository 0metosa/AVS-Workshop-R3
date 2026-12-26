import assert from 'node:assert/strict';
import {groups,dossier,rulesFor} from '../src/archive/dossier.js';
import {exportPeople,mergePeople} from '../src/archive/world.js';
import {localWardrobe,withLocalPeople} from '../src/archive/portraits.js';
import {portraitSubject,portraitArchiveCharacter} from '../src/portrait-project.js';
import {verifyPosterSelection} from '../src/portrait/entry.js';
import {makeImageRequest} from '../src/api.js';
import {importComfyWorkflow} from '../src/comfyui.js';
import fs from 'node:fs';
assert.equal(Object.values(groups).flat().length,72);
assert.match(await rulesFor([{text:'银发'}],true,''),/发色发质/);
const p={name:'小宇',user:true,entries:[],outfits:['蓝夹克'],current:'蓝夹克',base:'黑发',sets:{蓝夹克:{耳饰:'银耳钉'}},history:[{floor:1,fields:{发色发质:'黑发',耳饰:'银耳钉'},outfit:'蓝夹克'},{floor:4,fields:{身体动作与姿势:'坐下'}}],past:[]};
const id='world:小宇',state={people:[p]};
const summary=withLocalPeople({characters:[]},state,id);
verifyPosterSelection(summary,id);
const outfit=localWardrobe(state,id).outfits[0];
const character=portraitArchiveCharacter(summary,id);
assert.equal(character.name,'小宇');
assert.equal(portraitSubject(character,{outfitId:outfit.outfit_id,outfit}).worn[1].name,'银耳钉');
assert.equal(dossier(p,1).身体动作与姿势,undefined);
const target={people:[{...p,base:'',history:[],sets:{},outfits:[],current:''}]};
const parts={history:true,current:true,base:true,outfits:true};
mergePeople(target,JSON.parse(JSON.stringify(exportPeople(state,parts))),parts);
assert.equal(target.people[0].history.length,0);
assert.equal(target.people[0].past.length,2);
assert.equal(dossier(target.people[0]).发色发质,'黑发');
assert.equal(target.people[0].sets.蓝夹克.耳饰,'银耳钉');
for(const f of process.argv.slice(2)){
    const raw=fs.readFileSync(f,'utf8');
    const workflow=importComfyWorkflow(raw,'Daily');
    const graph=JSON.parse(raw),moss=!!graph[28];
    const config={imageProtocol:'comfy',imageProvider:'comfy',avsMode:'author',comfyPromptMode:moss?'prose':'tags',comfyWorkflow:workflow};
    const plan={base:'A lone sailboat at dusk, no humans',negative:'text',characters:[]};
    const req=makeImageRequest(config,plan,null,{seed:330100,count:1});
    const edited=req.body.prompt;
    for(const [key,node] of Object.entries(graph)){
        if(node.class_type==='CLIPTextEncode')node.inputs.text=edited[key].inputs.text;
        if(node.class_type==='KSampler')node.inputs.seed=330100;
    }
    assert.deepEqual(edited,graph);
    assert.match(req.comfy.positive,/sailboat/i);
    if(moss)assert.match(req.comfy.positive,/anime/i);
    console.log('Verified original graph',moss?'MOSS':'Anima');
}
console.log('72 fields, wardrobe, user poster and migration passed');
