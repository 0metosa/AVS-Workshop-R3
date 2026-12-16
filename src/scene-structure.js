/** Compact scene facts shared by every style and image-provider path.
 * Validation checks the data contract and explicit references, not physical truth.
 */
export const SCENE_STRUCTURE_LIMITS = Object.freeze({objects:8,poses:22,relations:12,mustShow:6,totalText:6000});

export const SCENE_STRUCTURE_INSTRUCTION =
    'Also return sceneStructure, a compact account of the SAME visible instant, separate from visual style. ' +
    'Use explicit drawingBrief directions first, current card/lore and the selected moment next, and compatible archive/context facts to fill gaps. ' +
    'Actively complete unspecified visual design: setting structure, scale, spatial arrangement, compatible supporting objects, material detail and light. Keep explicit plot actions, people, current states and established weather consistent with the selected moment and user directions. Added design must support that moment without introducing a new event or a contradictory fact. Unknown factual identity or history is not a blank that must be invented. ' +
    'Choose intent character, action, environment, object or balanced from the actual requested focus, not merely the presence of a person. ' +
    'Describe only important visible objects with reusable IDs o1, o2; character references use the existing p1, p2 IDs. ' +
    'For affected characters, poses describes one action phase, body/trunk direction, the key limbs and their ownership, support or airborne state, and visibility. ' +
    'Distinguish visible parts, parts occluded by named objects, and parts outside the frame. Do not turn occlusion or foreshortening into missing anatomy. ' +
    'Preserve the established stylized body design and world rules, including flight, floating and exaggerated poses; do not impose realistic body ratios, both feet on the ground, or every limb in view. ' +
    'Relations connect different entities: name the acting entity and target, then state an actual contact, support, occlusion, relative placement or scale relationship. Self-directed actions belong in poses. ' +
    'When relevant, make abstract space or size visible through supported relative sizes, clearances, surfaces and depth cues; do not invent exact measurements. ' +
    'Keep only a few decisive relations. mustShow lists the action contacts or environmental/object features this chosen framing must preserve. ' +
    'Select a camera that accommodates those requirements and the actual supplied canvas; do not combine mutually exclusive close and full-scene framing. ' +
    'Use concise English phrases, no artist names, quality terms, rendering instructions or competing art direction. ' +
    'Each field has a capacity, not a target length: keep the entire structure brief, especially for NovelAI. ' +
    'Schema: "sceneStructure":{"intent":"character|action|environment|object|balanced","moment":"one visible instant",' +
    '"environment":"visible setting structure","scale":"important relative scale","clearance":"visible spacing where relevant",' +
    '"objects":[{"id":"o1","description":"short identifiable object phrase","placement":"","state":"","sizeRelation":""}],' +
    '"poses":[{"actor":"p1","phase":"","orientation":"","limbs":"","support":"","visibility":""}],' +
    '"relations":[{"actor":"p1","target":"o1","kind":"contact|support|occlusion|relative|scale","detail":"specific visible relationship"}],' +
    '"mustShow":["key visible feature"]}. Use empty strings and empty arrays where not applicable. ' +
    'At most 8 objects, 22 poses (one per character), 12 relations and 6 mustShow items; do not repeat information across fields. ' +
    'Return the planned facts only, not your deliberation or a claim that geometry has been verified.';

const intents = new Set(['character','action','environment','object','balanced']);
const relationKinds = new Set(['contact','support','occlusion','relative','scale']);
const rootText = {moment:180,environment:280,scale:200,clearance:200};
const objectText = {description:140,placement:180,state:140,sizeRelation:180};
const poseText = {phase:160,orientation:160,limbs:240,support:180,visibility:180};
const idPattern = /^[po][1-9][0-9]?$/;
const narrativeId = /\b[po][1-9][0-9]*\b/gi;
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const field = (value,key) => Object.hasOwn(value,key) ? value[key] : undefined;
const invalid = message => {throw Error('场景结构：'+message);};

function text(value,max,label) {
    if (value === undefined) return '';
    if (typeof value !== 'string') invalid(label+'须为文字。');
    const clean=value.trim().replace(/\s+/g,' ');
    if (clean.length>max) invalid(label+'超过 '+max+' 字符，请保留关键空间和动作信息后重试。');
    return clean;
}
// Compact complete phrases before the strict schema check. Never cut a word or a negation in half.
export function compactScene(s){
    if(!record(s))return;
    function shorten(value,max){
        if(typeof value!=='string'||value.length<=max)return value;
        const parts=[...new Set(value.trim().split(/(?<=[。！？；.!?;，,])\s*/u).filter(Boolean))];
        const kept=[];
        for(const part of parts){
            if([...kept,part].join(' ').length>max)break;
            kept.push(part);
        }
        return kept.length?kept.join(' '):value;
    }
    function fit(o,limits){
        if(record(o))for(const [key,n] of Object.entries(limits))if(typeof o[key]==='string')o[key]=shorten(o[key],n);
    }
    fit(s,rootText);
    for(const [key,limits] of [['objects',objectText],['poses',poseText],['relations',{detail:240}]]){
        if(Array.isArray(s[key]))s[key].forEach(row=>fit(row,limits));
    }
    if(Array.isArray(s.mustShow))s.mustShow=s.mustShow.map(v=>shorten(v,160));
}
function texts(value,fields,label) {
    return Object.fromEntries(Object.entries(fields).map(([key,max])=>[key,text(field(value,key),max,label+' '+key)]));
}
function rows(value,key,max) {
    const entries=field(value,key);
    if (entries===undefined) return [];
    if (!Array.isArray(entries) || entries.length>max) invalid(key+'须为数组，最多 '+max+' 项。');
    return entries;
}
function identifier(value,label) {
    if (typeof value!=='string' || !idPattern.test(value)) invalid(label+'编号无效。');
    return value;
}

/** Undefined/null means a legacy plan, not an inferred spatial plan. */
export function normalizeSceneStructure(value,characters=[]) {
    if (value===undefined || value===null) return undefined;
    if (!record(value)) invalid('须为对象。');
    if (!Array.isArray(characters)) invalid('人物须为数组。');
    const ids=new Set(['scene']);
    for (const role of characters) {
        const id=role?.id;
        if (typeof id!=='string' || !/^p[1-9][0-9]?$/.test(id) || ids.has(id)) invalid('人物编号缺失或重复。');
        ids.add(id);
    }
    const intent=field(value,'intent') ?? 'balanced';
    if (!intents.has(intent)) invalid('画面重点 intent 无效。');
    const objects=rows(value,'objects',SCENE_STRUCTURE_LIMITS.objects).map((entry,index)=>{
        if (!record(entry)) invalid('第 '+(index+1)+' 个物品须为对象。');
        const id=identifier(field(entry,'id'),'物品');
        if (!id.startsWith('o') || ids.has(id)) invalid('物品编号重复或与人物编号混用。');
        const content=texts(entry,objectText,'物品 '+id);
        if (!content.description) invalid('物品 '+id+'缺少可识别的描述。');
        if (content.description.match(narrativeId)) invalid('物品描述须使用名称，不放内部编号。');
        ids.add(id);
        return {id,...content};
    });
    const seenPoses=new Set();
    const poses=rows(value,'poses',SCENE_STRUCTURE_LIMITS.poses).map((entry,index)=>{
        if (!record(entry)) invalid('第 '+(index+1)+' 个姿态须为对象。');
        const actor=identifier(field(entry,'actor'),'姿态人物');
        if (!actor.startsWith('p') || !ids.has(actor)) invalid('姿态引用了不存在的人物 '+actor+'。');
        if (seenPoses.has(actor)) invalid('同一人物 '+actor+'的姿态重复，请合成一个动作瞬间。');
        seenPoses.add(actor);
        return {actor,...texts(entry,poseText,'姿态 '+actor)};
    });
    const relations=rows(value,'relations',SCENE_STRUCTURE_LIMITS.relations).map((entry,index)=>{
        if (!record(entry)) invalid('第 '+(index+1)+' 条关系须为对象。');
        const actor=identifier(field(entry,'actor'),'关系发起方');
        const target=field(entry,'target')==='scene' ? 'scene' : identifier(field(entry,'target'),'关系对象');
        const kind=field(entry,'kind');
        if (!ids.has(actor) || !ids.has(target)) invalid('关系引用了不存在的人物或物品。');
        if (actor===target) invalid('关系的两端不能是同一实体。');
        if (!relationKinds.has(kind)) invalid('关系类型 kind 无效。');
        const detail=text(field(entry,'detail'),240,'关系 detail');
        if (!detail) invalid('关系缺少具体描述 detail。');
        return {actor,target,kind,detail};
    });
    const mustShow=rows(value,'mustShow',SCENE_STRUCTURE_LIMITS.mustShow).map((entry,index)=>{
        const item=text(entry,160,'必须可见项目 '+(index+1));
        if (!item) invalid('mustShow 不能包含空白项目。');
        return item;
    });
    const result={intent,...texts(value,rootText,'场景'),objects,poses,relations,mustShow};
    let length=0;
    const inspect=value=>{
        if (typeof value!=='string') return value;
        length+=value.length;
        for (const token of value.match(narrativeId) ?? []) if (!ids.has(token.toLowerCase())) invalid('文字引用了不存在的编号 '+token+'。');
        return value;
    };
    transformSceneStructure(result,inspect);
    if (length>SCENE_STRUCTURE_LIMITS.totalText) invalid('文字总量超过 '+SCENE_STRUCTURE_LIMITS.totalText+' 字符，请精简后重试。');
    return result;
}

/** Transform only descriptive text; identifiers, enum values and metadata survive. */
export function transformSceneStructure(value,transformText) {
    if (typeof transformText!=='function') throw TypeError('transformText must be a function');
    if (!record(value)) return value;
    const mapText=(entry,fields)=>!record(entry) ? entry : {...entry,
        ...Object.fromEntries(Object.keys(fields).filter(key=>typeof entry[key]==='string')
            .map(key=>[key,transformText(entry[key])]))};
    const mapped=mapText(value,rootText);
    for (const [key,fields] of [['objects',objectText],['poses',poseText],['relations',{detail:240}]]) {
        if (Array.isArray(value[key])) mapped[key]=value[key].map(entry=>mapText(entry,fields));
    }
    if (Array.isArray(value.mustShow)) mapped.mustShow=value.mustShow.map(entry=>typeof entry==='string'?transformText(entry):entry);
    return mapped;
}

const compactJoin = parts => parts.filter(Boolean).join(', ');
const sentences = parts => parts.filter(Boolean).map(part=>part.trim().replace(/[.!?]+$/,'')+'.').join(' ');

/** Compile once from the raw plan. No input or locked style template is mutated. */
export function renderSceneStructure(plan,protocol) {
    if (!plan || typeof plan!=='object' || plan.sceneStructure===undefined || plan.sceneStructure===null) return plan;
    const structure=normalizeSceneStructure(plan.sceneStructure,plan.characters ?? []);
    const tagMode=protocol==='nai' || protocol==='comfy-tags';
    const join=tagMode?compactJoin:sentences;
    const names=new Map([['scene','the setting']]);
    for (const [index,role] of (plan.characters ?? []).entries()) names.set(role.id,'Subject '+(index+1));
    for (const object of structure.objects) names.set(object.id,object.description);
    const resolve=value=>value.replace(narrativeId,id=>names.get(id.toLowerCase()));
    const cue=(label,value)=>value ? (tagMode?resolve(value):label+': '+resolve(value)) : '';
    const environment=[cue('Instant',structure.moment),cue('Setting structure',structure.environment),
        cue('Relative scale',structure.scale),cue('Clearance',structure.clearance)];
    const objects=structure.objects.map(object=>join([
        object.description,cue('Placement',object.placement),cue('Current state',object.state),cue('Relative size',object.sizeRelation)
    ]));
    const relations=structure.relations.map(relation=>
        (tagMode ? names.get(relation.actor)+' with '+names.get(relation.target)+': ' :
            'Relation between '+names.get(relation.actor)+' and '+names.get(relation.target)+': ')+resolve(relation.detail));
    const required=structure.mustShow.length ?
        (tagMode?'keep visible: ':'Keep these features legible in this framing: ')+structure.mustShow.map(resolve).join('; ') : '';
    const extra=join([...environment,...objects,...relations,required]);
    const poses=new Map(structure.poses.map(pose=>[pose.actor,pose]));
    const characters=(plan.characters ?? []).map(role=>{
        const pose=poses.get(role.id);
        if (!pose) return {...role};
        const content=join([cue('Action phase',pose.phase),cue('Body orientation',pose.orientation),
            cue('Key limbs',pose.limbs),cue('Support or airborne state',pose.support),cue('Visibility',pose.visibility)]);
        return {...role,positive:join([content,role.positive])};
    });
    return {...plan,sceneStructure:structure,base:join([plan.base,extra]),characters};
}
