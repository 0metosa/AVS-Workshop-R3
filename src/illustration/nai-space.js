// Compile spatial evidence for the NAI character-caption route only.
// Keep unabridged source facts for editing, alternative providers and history.
const ids=/\b[po][1-9]\d*\b/gi;
const join=parts=>parts.filter(Boolean).join(', ');
const key=s=>s.trim().toLowerCase().replace(/[\s_]+/g,' ');
function distinct(parts){
    const used=new Set();
    return parts.filter(p=>{if(!p||used.has(key(p)))return false;used.add(key(p));return true;});
}
export function spaceResolver(plan){
    const names=new Map([['scene','the setting']]);
    for(const o of plan.sceneStructure?.objects??[])names.set(o.id,o.description);
    const people=plan.characters??[];
    const colors=people.map(r=>r.positive?.match(/\b(black|silver|brown|white|pink|red|auburn|green|blonde?|blue|teal|lavender|grey|gray|purple|golden) hair\b/i)?.[1]?.toLowerCase());
    people.forEach((r,i)=>{
        const hair=colors[i];
        const desc=hair&&colors.filter(v=>v===hair).length===1?'the '+hair+'-haired figure':
            people.length===1?'the figure':people.length===2?(i?'the other figure':'one figure'):'another figure';
        names.set(r.id,desc);
    });
    return (text,self)=>String(text||'').replace(ids,raw=>{
        const id=raw.toLowerCase();
        if(id===self)return 'own';
        if(self&&id[0]==='p'&&people.length===2)return 'the other person';
        return names.get(id)||'';
    });
}
export function naiSpace(plan,resolve){
    const s=plan.sceneStructure;
    if(!s)return plan;
    const sceneText=v=>resolve(v);
    const objects=s.objects.map(o=>join(distinct([o.description,o.placement,o.state,o.sizeRelation].map(sceneText))));
    const relations=s.relations.map(r=>{
        const words=sceneText(r.detail);
        const actors=[r.actor,r.target].filter(id=>id!=='scene'&&!r.detail.toLowerCase().match(ids)?.includes(id))
            .map(sceneText).filter(n=>n&&!key(words).includes(key(n)));
        return actors.length?actors.join(' and ')+' — '+words:words;
    });
    const important=s.mustShow.map(sceneText);
    const extra=distinct([...important,...relations,sceneText(s.clearance),sceneText(s.scale),
        sceneText(s.environment),...objects,sceneText(s.moment)]).filter(word=>!key(plan.base).includes(key(word)));
    const characters=plan.characters.map(r=>{
        const pose=s.poses.find(p=>p.actor===r.id);
        if(!pose)return r;
        const cues=distinct([pose.phase,pose.orientation,pose.limbs,pose.support,pose.visibility].map(v=>
            resolve(v.replace(new RegExp('^'+r.id+"(?:'s)?\\s+",'i'),''),r.id))).filter(cue=>!key(r.positive).includes(key(cue)));
        return {...r,positive:join([...cues,r.positive])};
    });
    return {...plan,characters,base:join([plan.base,...extra])};
}

// Notices are editorial aids. Inspect the edited fields, never force a crop,
// erase a hand-written weight or enlarge a room against the story.
export function frameNotices(layout,global,roles){
    const issues=[];
    const text=key(global),need=key([layout.camera?.focus,...layout.needed].filter(Boolean).join(', '));
    const clause=pattern=>text.split(/[,;，\n]/).some(part=>!/\b(no|not|avoid|without)\b/.test(part)&&pattern.test(part));
    const close=clause(/\b(headshot|face only|extreme close[- ]?up|tight portrait|bust shot|upper body)\b|脸部特写|半身/);
    const full=clause(/\b(full[- ]body|wide shot|panoramic view)\b|全身|远景/);
    if(close&&full)issues.push('全局同时包含近景和全身或远景，请核对景别。');
    if(close&&/\b(feet|boots?|shoes?|heels?|footwork|ground contact|steps under|full body)\b|鞋|脚下/.test(need))
        issues.push('近景可能裁掉脚下的重点。请核对景别与支撑点。');
    if(clause(/\b(headshot|face only|tight face close[- ]?up)\b|脸部特写/)&&/\b(hand|hands|fingers?|handle|grip|wrist|contact|handoff|fingertips?)\b|交接|手指/.test(need))
        issues.push('脸部特写可能裁掉交接或手部接触。请核对主体及道具。');
    if(clause(/\b(low[- ]angle|from below)\b/)&&clause(/\b(high[- ]angle|from above|overhead view)\b/))
        issues.push('全局同时描述俯拍和仰拍，请核对观察方向。');
    if(layout.enabled){
        roles.forEach((v,i)=>{
            const m=layout.rows[i];
            const side=m.x<.4?'left':m.x>=.6?'right':'center';
            const s=key(v);
            const explicit=Array.from(s.matchAll(/(?:^|,\s*)(?:on the |screen |in the (?:upper |lower )?)(left|right|center)(?= of the frame| side of the frame|\s*(?:,|$))/g),match=>match[1]);
            if(explicit.some(x=>x!==side)||s.includes('centered in the frame')&&side!=='center'||
                m.y>=.4&&/\bupper (left|center|right) of the frame/.test(s)||m.y<.6&&/\blower (left|center|right) of the frame/.test(s))
                issues.push('人物 '+(i+1)+' 的位置词和坐标可能不一致。请核对正向词。');
        });
    }
    return issues;
}
