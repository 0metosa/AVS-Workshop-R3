import {withFrameHands} from '../illustration/nai-motion.js';

// The cast is authoritative. A panel-local p1 or the spelling of a name cannot link two frames.
export const COMIC_CONTINUITY_GUIDANCE=`
For every panel extend the schema with a compact blocking snapshot of the SAME instant:
"blocking":{"space":"","role":"","axis":"","change":"","actors":[{"id":"","side":"","gaze":"","outfit":"","left":"","right":"","action":""}]}.
Use space (<=32) as the same short continuity key throughout a continuous time/place, even across page breaks. Change keys for a parallel scene or time jump. role (<=32) is the Chinese narrative purpose, such as 铺垫, 动作, 反应 or 停顿. axis (<=64) is the camera side of the line of action. change (<=160, Chinese) explains a specific established transition INTO this frame, such as crossing the line, a handoff or changing clothes. Leave change empty for no established transition. These are recorded observations, never invented dialogue.
For each visible named archive subject, copy the exact scene.characters archiveId into blocking.actors.id. No p1, names, duplicates or off-screen cast here. Keep all other characters in scene.characters as usual. One short visual phrase per field, <=80 each. Use English for drawable details. side is screen left, center, right or empty. gaze is the current target. outfit is a consistent short wardrobe description. left and right name props held by the subject’s own hands, not screen sides. Use 空手 only for visibly empty, otherwise leave unknown fields blank. Use identical unique terms for each object throughout, distinguish paired objects, separate multiple items with 、. At handoff, only one owner records the prop, the other touches or releases in action; explain the change in the receiving panel. Use short action phrases for the current phase, optionally with a progress suffix, e.g. offering key 2/3. Do not repeat past or future states. Keep all fields consistent with scene, its interactions and sourceQuote. Do not copy IDs, style names or text for lettering into drawable fields. Keep continuity for additional non-redundant details only.
`;

const limits={space:32,role:32,axis:64,change:160};
const actorFields=['gaze','outfit','left','right','action'];
const sides={left:'左侧',center:'中央',right:'右侧'};
const emptyHand='空手';
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const key=v=>v.trim().replace(/\s+/g,' ').normalize('NFC');
function clean(input,limit,name){
    if(input==null)return '';
    if(typeof input!=='string')throw Error('分镜中的'+name+'须为文字。');
    const value=input.trim();
    if(Array.from(value).length>limit)throw Error(name+'超过 '+limit+' 字，请缩短后再试。');
    return value;
}
function visibleActors(panel){
    const roles=(panel.scene?.characters??[]).filter(r=>r.archiveId&&r.identityOverride!=='replace');
    return roles.filter(r=>roles.filter(s=>s.archiveId===r.archiveId).length===1);
}
function actorRecord(row){
    const side=row.side??'';
    if(typeof side!=='string'||(side&&!Object.hasOwn(sides,side)&&side!=='auto'))throw Error('人物站位请选择左、中、右，未知可留空。');
    const value={id:row.id,side:side==='auto'?'':side};
    for(const f of actorFields)value[f]=clean(row[f],80,'人物状态');
    for(const hand of ['left','right']){
        const items=value[hand].split('、').map(key).filter(Boolean);
        if(items.length>1&&items.includes(emptyHand))throw Error('同一只手不能既标记空手又持有物品。');
    }
    return value;
}

// No deductions from the last known wardrobe, plan text or another role with the same name.
export function panelBlocking(panel){
    const raw=panel?.blocking??{},actors=Array.isArray(raw.actors)?raw.actors:[];
    const fields=Object.fromEntries(Object.keys(limits).map(k=>[k,typeof raw[k]==='string'?raw[k]:'']));
    const list=visibleActors(panel);
    fields.actors=list.map(role=>{
        const matches=actors.filter(a=>a?.id===role.archiveId);
        const row=matches.length===1?matches[0]:{id:role.archiveId};
        const label=role.label||role.id||role.archiveId;
        const sameName=list.some(r=>r!==role&&r.label===label);
        return {...actorRecord(row),label:sameName?label+' · '+role.archiveId:label};
    });
    return fields;
}

function normalize(panel,raw){
    if(!record(raw))throw Error('画格人物状态格式无效。');
    const blocking={};
    for(const [field,limit] of Object.entries(limits))blocking[field]=clean(raw[field],limit,'分镜记录 '+field);
    const allowed=new Set(visibleActors(panel).map(r=>r.archiveId));
    if(!Array.isArray(raw.actors??[]))throw Error('人物状态列表格式无效。');
    blocking.actors=(raw.actors??[]).map(a=>{
        if(!allowed.delete(a?.id))throw Error('画格中的档案编号重复，或没有对应的出场人物。');
        return actorRecord(a);
    });
    return blocking;
}

export function withPlannedBlocking(panel,raw){
    if(raw==null||raw==='')return panel;
    return {...panel,blocking:normalize(panel,raw)};
}

// Editable short fields are distinct from long planned descriptions. Replace only a
// field the user changed and leave a hand-written prompt exactly as entered.
export function setPanelBlocking(panel,raw){
    const blocking=normalize(panel,raw),updated={...panel,blocking};
    if(!panel.scene||panel.scene.userDirected)return updated;
    const prev=panelBlocking(panel).actors;
    let changed=false;
    const poses=new Set();
    const characters=(panel.scene.characters??[]).map(role=>{
        const before=prev.find(a=>a.id===role.archiveId);
        const next=blocking.actors.find(a=>a.id===role.archiveId);
        if(!before||!next)return role;
        const patch={};
        for(const f of ['side','gaze','outfit']){
            if(before[f]===next[f]||(!next[f]&&before[f]!==role[f]))continue;
            patch[f]=next[f]||(f==='side'?'auto':'');
        }
        // Keep the old action in the prior version only. A changed hand must
        // not compete with the previous pose/contact in the submitted prompt.
        const moved=before.left!==next.left||before.right!==next.right||actionText(before.action)!==actionText(next.action);
        if(moved&&(before.left||before.right||before.action)){
            patch.pose=actionText(next.action);
            poses.add(role.id);
        }
        if(!Object.keys(patch).length)return role;
        changed=true;
        return {...role,...patch};
    });
    if(changed){
        const {sceneStructure,...scene}=panel.scene;
        updated.scene={...scene,characters};
        if(poses.size&&Array.isArray(scene.interactions))
            updated.scene.interactions=scene.interactions.filter(r=>![r.actor,r.target,r.holder].some(id=>poses.has(id)));
        if(poses.size&&panel.continuity&&(panel.continuity===panel.blocking?.change||prev.some(a=>panel.continuity===a.action)))
            updated.continuity='';
    }
    return updated;
}

// A later expert revision owns its explicit values. Never let an earlier short
// snapshot restore the wardrobe, position or action that the user just changed.
export function reconcileBlocking(panel,scene){
    if(!panel.blocking||!scene||panel.scene===scene)return {...panel,scene};
    const previous=panel.scene;
    const before=visibleActors(panel);
    const next=visibleActors({scene});
    const blocking={...panel.blocking,actors:[]};
    for(const row of panel.blocking.actors??[]){
        const old=before.find(r=>r.archiveId===row.id),now=next.find(r=>r.archiveId===row.id);
        if(!old||!now)continue;
        const actor={...row};
        for(const f of ['side','outfit','gaze'])if((old[f]??'')!==(now[f]??'')){
            const v=now[f]??'';
            actor[f]=(f==='side'&&!Object.hasOwn(sides,v))||Array.from(v).length>80?'':v;
        }
        if((old.pose??'')!==(now.pose??''))actor.action=actor.left=actor.right='';
        blocking.actors.push(actor);
    }
    if(['camera','layout'].some(k=>(previous.shot?.[k]??'')!==(scene.shot?.[k]??'')))blocking.axis='';
    return {...panel,scene,blocking};
}

const actionParts=s=>s.match(/^(.+?)\s+([1-9]\d{0,2})\/([1-9]\d{0,2})$/u);
function progress(s){
    const p=actionParts(s);
    return p&&+p[2]<=+p[3]?{name:p[1],step:+p[2],total:+p[3]}:null;
}
function actionText(value){
    const p=progress(value);
    if(!p)return value;
    if(p.total===1)return p.name;
    return (p.step===1?'beginning ':p.step===p.total?'finishing ':'mid-action ')+p.name;
}
const handText=v=>v===emptyHand?'empty':v.replaceAll('、',', ');
export function naiPanelMotion(panel,scene){
    if(!panel.blocking||!scene?.shot||panel.scene?.userDirected)return {scene,notes:currentFrameNotes(panel)};
    const b=panelBlocking(panel);
    const actors=b.actors.map(a=>({...a,action:actionText(a.action)}));
    const projected=withFrameHands(scene,actors);
    for(const role of projected.characters){
        const match=actors.find(a=>a.id===role.archiveId);
        if(!match||role.identityOverride==='replace')continue;
        if(match.side&&match.side!==role.side)role.side=match.side;
        for(const field of ['gaze','outfit']){
            if(!match[field])continue;
            const old=role[field]||'';
            if(!old.toLowerCase().includes(match[field].toLowerCase()))role[field]=[old,match[field]].filter(Boolean).join(', ');
        }
    }
    return {scene:projected,notes:[panel.continuity,b.axis&&'camera axis '+b.axis].filter(Boolean).join(', ')};
}
export function currentFrameNotes(panel,splitMotion=false){
    const legacy=panel.continuity??'';
    if(!panel.blocking||panel.scene?.userDirected)return legacy;
    const b=panelBlocking(panel),lines=[legacy,b.axis&&'camera axis '+b.axis];
    for(const a of b.actors){
        const index=panel.scene.characters.findIndex(r=>r.archiveId===a.id);
        const values=[a.side&&'screen '+a.side,a.gaze&&'gaze '+a.gaze,a.outfit&&'wearing '+a.outfit,
            splitMotion?'':a.left&&'left hand '+handText(a.left),splitMotion?'':a.right&&'right hand '+handText(a.right),splitMotion?'':actionText(a.action)];
        if(values.some(Boolean))lines.push('Subject '+(index+1)+' '+values.filter(Boolean).join(', '));
    }
    return lines.filter(Boolean).join('. ');
}

export function blockingSummary(panel){
    if(!panel?.blocking)return '';
    const b=panelBlocking(panel),lines=[b.role,b.space&&'场景 '+b.space,b.axis&&'轴线 '+b.axis].filter(Boolean);
    for(const a of b.actors){
        const bits=[sides[a.side],a.gaze&&'看向 '+a.gaze,a.outfit,a.left&&'左手 '+a.left,a.right&&'右手 '+a.right,a.action].filter(Boolean);
        if(bits.length)lines.push(a.label+' · '+bits.join('，'));
    }
    if(b.change)lines.push('变化说明 '+b.change);
    return lines.join(' · ');
}

function owners(snapshot){
    const items=new Map();
    for(const actor of snapshot.actors){
        for(const hand of ['left','right']){
            const label=hand==='left'?'左手':'右手';
            for(const item of actor[hand].split('、').map(key).filter(i=>i&&i!==emptyHand)){
                if(!items.has(item))items.set(item,new Map());
                const people=items.get(item);
                if(!people.has(actor.id))people.set(actor.id,{actor,hands:new Set()});
                people.get(actor.id).hands.add(label);
            }
        }
    }
    return items;
}
const different=(a,b)=>a&&b&&key(a)!==key(b);
const opposite=(a,b)=>(a==='left'&&b==='right')||(a==='right'&&b==='left');
function oppositeGaze(a,b){
    const side=v=>['左','左侧','向左','left','screen left'].includes(v)?'left':
        ['右','右侧','向右','right','screen right'].includes(v)?'right':'';
    return opposite(side(a),side(b));
}

// Compare explicit snapshots, never borrow a future state. A cut, an unknown
// scene or an unrecorded frame cannot prove a continuity error.
export function continuityIssues(panels){
    const issues=[];
    let previous;
    for(const [index,panel] of panels.entries()){
        const b=panelBlocking(panel),items=owners(b);
        function note(code,message,from=index-1){
            issues.push({from,to:index,code,message,explained:!!b.change.trim()});
        }
        for(const [item,people] of items)if(people.size>1){
            note('duplicate',item+' 在同一格由 '+Array.from(people.values(),v=>v.actor.label).join('、')+' 持有，请核对是否共同拿取。',index);
        }
        if(previous&&b.space&&key(previous.b.space)===key(b.space)){
            const prior=previous.b;
            const axisChanged=different(prior.axis,b.axis);
            if(axisChanged)note('axis','镜头轴线由“'+prior.axis+'”转为“'+b.axis+'”。');
            for(const actor of b.actors){
                const before=prior.actors.find(a=>a.id===actor.id);
                if(!before)continue;
                const who=actor.label;
                if(!axisChanged&&opposite(before.side,actor.side))note('side',who+' 从画面'+sides[before.side]+'移到'+sides[actor.side]+'。');
                if(!axisChanged&&oppositeGaze(before.gaze,actor.gaze))note('gaze',who+' 的视线从“'+before.gaze+'”转为“'+actor.gaze+'”。');
                if(different(before.outfit,actor.outfit))note('outfit',who+' 的穿搭由“'+before.outfit+'”改为“'+actor.outfit+'”。');
                const a=progress(before.action),c=progress(actor.action);
                if(a&&c&&key(a.name)===key(c.name)&&a.total===c.total&&c.step<a.step)
                    note('action',who+' 的动作从“'+before.action+'”退回“'+actor.action+'”。');
            }
            for(const [item,people] of items){
                const last=previous.items.get(item);
                if(people.size!==1||last?.size!==1)continue;
                const [first]=last.values(),[second]=people.values();
                if(first.actor.id!==second.actor.id){
                    note('handoff',item+' 由 '+first.actor.label+' 的'+[...first.hands].join('和')+'转到 '+second.actor.label+' 的'+[...second.hands].join('和')+'，请核对交接。');
                }else if(![...first.hands].some(hand=>second.hands.has(hand))){
                    note('hand',second.actor.label+' 的'+item+' 从'+[...first.hands].join('和')+'转到'+[...second.hands].join('和')+'。');
                }
            }
        }
        previous={b,items};
    }
    return issues;
}
