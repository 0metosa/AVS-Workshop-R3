import {naiModelFormat,NAI_MODEL_IDS} from '../nai-relay.js';
import {localT5} from './nai-t5.js';
import {normalCue,readTerms} from './nai-terms.js';

// No user input or provider endpoint is sent to a tokenizer service.
// A suggested target helps the planner distribute the *remaining* space.
// Only the final review inspects the actual combined outgoing strings.
export async function distributionHint(config,template){
    if((config.imageProtocol||'nai')!=='nai'||!template)return '';
    const model=naiModelFormat(config.imageModel||config.naiModel);
    let size='';
    if(model===NAI_MODEL_IDS[0]){
        const count=await localT5();
        if(count){
            const surface=readTerms(template.positiveTemplate.replaceAll('{{scene}}','')+', '+(config.naiImportedQualityText||''));
            const left=Math.max(0,480-count(surface.plain).tokens);
            size=' Approximate working space after the selected style: '+left+' T5 pieces per image, shared across positive base and ALL roles. This is a soft planning target. Protect all essential details even when space is short.';
        }
    }else if(model===NAI_MODEL_IDS[1])size=' V5 Full: keep the base concise. Do not use a shared V4.5 ceiling for character fields.';
    return '\nDistribute information per frame.'+size+
        ' Reserve the base for count, current setting, framing, focal interaction and relevant light. Give EACH person room for identity, distinctive hair, current clothing and accessories, hand, prop, action phase and position. Keep distinct outfits and hand ownership local. '+
        'State each fact once in the right field. Shorten incidental scenery and filler first, never omit a person to save space. Do not import people, costumes, poses, counts or backgrounds from the style sample. Never echo the style or output weights, limits or budget notes.';
}

const stamp=values=>{
    let h=2166136261;
    const text=JSON.stringify(values);
    for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
    return text.length.toString(36)+'-'+(h>>>0).toString(36);
};
const globalMark=p=>stamp([p.base,p.shot?.framing,p.shot?.camera,p.shot?.layout,p.shot?.focus,p.shot?.lighting]);
const personMark=r=>stamp([r.positive,r.outfit||'',r.pose||'',r.expression||'',r.gaze||'']);
export function markDistribution(scene,protocol,template){
    if(protocol==='nai'&&template&&scene.shot){
        scene.naiOrder=globalMark(scene);
        for(const role of scene.characters)role.naiOrder=personMark(role);
    }
    return scene;
}
const cast=/^(?:\d+\s*(?:girls?|boys?|others?|people)|solo|no humans|girl|woman|adult woman|boy|man|adult man|female|male|other)$/i;
const face=/\b(?:hair|bangs|eyes|eye color|eyepatch|ponytail|twintails|braids?|hairclip|hairpin|bob cut|hair bun|freckles|face)\b/;
const action=/\b(?:hands?|fingers?|grip|holding|grasping|reaching|offering|support|contact|sitting|standing|walking|posing|kneeling|outstretched|lifting|held|resting on)\b/;
const place=/\b(?:of the frame|in the frame|in the foreground|in the midground|in the background)\b/;
const wardrobe=/\b(?:dress|shirt|skirt|coat|jacket|vest|uniform|sweater|scarf|boots?|heels?|pants|earrings?|necklace|bracelet|gloves?|sandals?|shoes?|tights|stockings|flats)\b/;
export function personImportance(key){
    return cast.test(key)?0:face.test(key)?1:action.test(key)?2:place.test(key)?3:wardrobe.test(key)?4:6;
}
const words=s=>(s||'').split(/[,，]/).map(normalCue).filter(Boolean);
function arrange(value,priority){
    // Only plain, self-contained generated comma tags can move. Treat prose,
    // text rendering, grouped weights and escaped delimiters as indivisible.
    if(!value||/[\\{}[\]():;|。！？\r\n]|[.!?](?:\s|$)/u.test(value))return value;
    const seen=new Set(),rows=[];
    for(const part of value.split(/[,，]/)){
        const text=part.trim(),key=normalCue(text);
        if(!key||seen.has(key))continue;
        rows.push({text,key,rank:priority(key)});seen.add(key);
    }
    if(!rows.length)return value;
    if(!rows.some(r=>r.text.length>105||/^(?:with|and|or|but|as|while|whose|then|its|his|her|their|which|that|to|of|than)\b/.test(r.key))){
        rows.sort((a,b)=>a.rank-b.rank);
    }
    return rows.map(r=>r.text).join(', ');
}
// The automatic pass runs before artist-slot insertion. No template text
// enters this function. Never merge two people or split a weighted group.
export function distributeRendered(plan,rendered){
    if(!plan.naiOrder&&!plan.characters?.some(r=>r.naiOrder))return rendered;
    const focal=new Set([plan.shot?.focus,...(plan.sceneStructure?.mustShow??[])].flatMap(words));
    const camera=new Set([plan.shot?.camera,plan.shot?.framing,plan.shot?.layout].flatMap(words));
    const scene=new Set(words(plan.base));
    const globalRank=k=>cast.test(k)?0:focal.has(k)?1:camera.has(k)?2:scene.has(k)?3:4;
    const base=plan.naiOrder===globalMark(plan)?arrange(rendered.base,globalRank):rendered.base;
    const characters=rendered.characters.map((r,i)=>{
        const original=plan.characters[i];
        if(!original?.naiOrder||original.naiOrder!==personMark(original)||original.drawIdentity||original.identityOverride==='replace')return r;
        const body=new Set(words(original.pose)),wear=new Set(words(original.outfit));
        const anchors=new Set((original.naiLook?.rows??[]).filter(r=>!r.reason).flatMap(r=>r.tags.map(normalCue)));
        const rank=k=>Math.min(personImportance(k),body.has(k)?2:wear.has(k)?4:anchors.has(k)?1:6);
        return {...r,positive:arrange(r.positive,rank)};
    });
    return {...rendered,base,characters};
}
