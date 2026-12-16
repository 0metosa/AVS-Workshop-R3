// Preserve explicit contact subjects. The actor who starts a transfer does
// not necessarily own its last contact, and screen side never identifies a hand.
const clean=s=>String(s??'').trim().toLowerCase().replace(/[_\s]+/g,' ');
const parts=s=>s.split(/[,;，；]/).map(x=>x.trim()).filter(Boolean);
function push(list,s){
    if(s&&!list.some(a=>clean(a)===clean(s)))list.push(s);
}
function replaceIds(text,roles,objects,self){
    return text.replace(/\b[po]\d+\b/gi,raw=>{
        const id=raw.toLowerCase();
        if(objects.has(id))return objects.get(id);
        const role=roles.get(id);
        if(!role)return 'the object';
        if(id===self)return 'own';
        return role.side==='left'||role.side==='right'?'the person on the '+role.side:'subject '+role.number;
    });
}
function contactFor(rel,raw,roles){
    const ids=Array.from(new Set(raw.toLowerCase().match(/\bp\d+\b/g)??[]));
    const explicit=ids.length===1&&roles.has(ids[0])?ids[0]:'';
    if(ids.length>1||ids.length&&!explicit)return '';
    if(explicit)return explicit;
    if(/\b(?:giver|initiator|actor|holder)\b/i.test(raw)&&/\b(?:receiver|recipient|target)\b/i.test(raw))return '';
    if(/\b(?:recipient|receiver|target)(?:'s)?\b/i.test(raw))return rel.target;
    if(/\b(?:giver|initiator|actor)(?:'s)?\b/i.test(raw))return rel.actor;
    if(/\b(?:holder|owner)(?:'s)?\b/i.test(raw))return rel.holder;
    if(/\b(?:receiving|reaching|outstretched) (?:fingers|palm|hand|fingertips)\b/i.test(raw)&&rel.target&&/\b(?:reach|extend|open)/i.test(rel.response))return rel.target;
    if(rel.holder==='scene'&&rel.object)return '';
    if(rel.target&&/\b(?:left|right) (?:hand|fingers|palm)\b/i.test(raw)){
        const own=raw.match(/\b(left|right) (?:hand|fingers|palm)\b/i)[1].toLowerCase();
        const mentions=(id,action)=>clean([roles.get(id)?.pose,action].join(' ')).includes(own+' hand');
        if(mentions(rel.target,rel.response)&&!mentions(rel.actor,rel.action))return rel.target;
    }
    if(/\b(?:between|gap|apart|neither|both people)\b/i.test(raw))return '';
    if(!rel.holder&&rel.object&&rel.target)return '';
    if(rel.holder&&rel.holder!==rel.actor&&rel.object){
        if(/\b(?:grip|hold|grasp|clutch)\w*/i.test(raw))return rel.holder;
        return '';
    }
    return rel.actor;
}
export function naiContacts(plan,roles,lookup){
    const objects=new Map((plan.sceneStructure?.objects??[]).map(o=>[o.id,o.description]));
    const local=new Map([...roles.keys()].map(id=>[id,[]])),shared=[];
    const resolve=lookup??((s,id)=>replaceIds(s,roles,objects,id));
    for(const rel of plan.interactions??[]){
        if(!roles.has(rel.actor)||rel.target&&!roles.has(rel.target))continue;
        if(rel.object&&!roles.has(rel.holder)){
            const item=resolve(rel.object);
            if(![...objects.values()].some(s=>clean(s)===clean(item)))push(shared,item);
        }
        for(const clause of parts(rel.contact||'')){
            const id=contactFor(rel,clause,roles);
            if(!local.has(id)){push(shared,resolve(clause));continue;}
            const label=clause.replace(/^(?:p\d+|recipient|receiver|target|actor|giver|initiator|holder|owner)(?:'s)?\s+(?=(?:(?:left|right|both)\s+)?(?:hand|arm|palm|finger|thumb|elbow|wrist|knee|foot|leg|heel|shoulder|torso))/i,'');
            push(local.get(id),resolve(label,id));
        }
    }
    // Move a named person's *own* contact into their caption. Two-person
    // relationships and scene-wide geometry remain shared.
    let structure=plan.sceneStructure;
    if(Array.isArray(structure?.relations)){
        const relations=structure.relations.filter(r=>{
            if(!['contact','support','occlusion'].includes(r.kind)||!local.has(r.actor)||!objects.has(r.target))return true;
            if((r.detail.match(/\bp[1-9]\d*\b/gi)??[]).some(p=>p.toLowerCase()!==r.actor))return true;
            const item=objects.get(r.target);
            const label=resolve(r.detail.replace(/^p\d+(?:'s)?\s+/i,''),r.actor);
            push(local.get(r.actor),clean(label).includes(clean(item))?label:label+' ('+item+')');
            return false;
        });
        structure={...structure,relations};
    }
    return {shared,local,structure,resolve};
}
