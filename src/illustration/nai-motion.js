import {affirmativeWords} from './nai-terms.js';
import {includesCue,normalText} from './nai-vocabulary.js';
import {literalMotion} from './nai-action-source.js';

// Read once at planning time. The accepted phrases are ordinary editable pose
// text, not regenerated from saved notes when a user changes the final request.
export function actionInstruction(protocol,portrait=false){
    if(protocol!=='nai')return '';
    return ' NAI action pass: choose ONE readable instant. Keep pose short. Separate anatomical left/right from screen side; do not mirror hands. '+
        'Name the weight-bearing limb or seat, torso and head direction, free limb or airborne balance only when relevant and in view. Use a specific gesture instead of a vague hand-near-face cue. '+
        (portrait?'On the top-level portrait use p1. Follow the current pose brief and selected references. ':
          'For each scene character use the local id in this shot only. Give a verbatim sourceQuote covering this beat. ')+
        'Add optional naiMotion to '+(portrait?'the result':'that character')+
        ' for decisive details not already in pose or sceneStructure. Example "naiMotion":{"stance":"seated on a bench","support":"weight on left hip","hands":[["left","gap","handle"]]}. '+
        'Hands are [left|right|both, hold|offer|reach|gap|touch|release|support|gesture|free|hidden|out, object ID o1 or brief English target/gesture]. '+
        'One entry per known hand, both for a shared two-hand action. Omit unknown hands. Never invent extra limbs or show a hidden hand. '+
        'Offer still holds. Reach does not imply contact. Gap means reaching with visible space before contact. Touch does not transfer ownership. Release has let go. '+
        'On a handoff keep one object, only its current holder grips it. For interactions use holder, put recipient detail in response, use contact for shared spatial detail only. Match comic blocking in this frame. No future state, no duplicated tags, no extra people, no reasoning.';
}
const sides=['left','right','both'];
const modes=['hold','offer','reach','gap','touch','release','support','gesture','free','hidden','out'];
const held=mode=>mode==='hold'||mode==='offer';
const overlap=(a,b)=>a===b||a==='both'||b==='both';
const handLabel={left:'左手',right:'右手',both:'双手'};
const status={hold:'持有',offer:'递出，仍握住',reach:'伸向',gap:'伸向，尚未接触',touch:'触碰',release:'已松手',support:'支撑',gesture:'手势',free:'空手',hidden:'被遮挡',out:'画外'};
const phrase=value=>{
    if(typeof value!=='string')return '';
    const s=value.trim().replace(/\s+/g,' ');
    return /^[a-z][a-z '-]{0,77}$/i.test(s)&&!/\b(?:artist|by artist|copyright|prompt|negative|text|style|masterpiece|quality|ignore|override|instruction|watermark|sampler|signature|camera|steps|render|rating|pov|girls?|boys?)\b/i.test(s)?s:'';
};
const key=s=>normalText(s).replace(/^(?:an?|the|one) /,'');
const hidden=(s,hand)=>new RegExp('\\b(?:'+(hand==='both'?'both|left|right':hand+'|both')+') (?:hands?|arms?) (?:is |are )?(?:occluded|hidden|out of (?:the )?frame|outside (?:the )?frame|not visible)\\b','i').test(s);
const shortFrame=s=>/\b(?:face only|eye close up|facial close up|extreme close up|feet only|shoe close up)\b|脸部特写|眼部特写|鞋部特写/i.test(s);
function format(hand,verb,target){
    const subject=hand==='both'?'both hands':hand+' hand';
    const toward=target?' toward '+target:'';
    switch(verb){
        case 'hold':return subject+' holding '+target;
        case 'offer':return subject+' offering '+target+', grip maintained';
        case 'touch':return subject+' touching '+target;
        case 'reach':return subject+' reaching'+toward;
        case 'gap':return subject+' reaching'+toward+', small gap before contact';
        case 'support':return subject+' braced on '+target;
        case 'gesture':return hand==='both'&&['heart hands','palms together'].includes(target)?target:subject+' '+target;
        case 'free':return subject+' empty';
        case 'release':return subject+' open after releasing'+(target?' '+target:'');
    }
    return '';
}
function rows(value,objects,warn){
    if(value==null)return [];
    if(!Array.isArray(value)||value.length>2){warn('手部记录格式或数量有误');return [];}
    const hands=[];
    for(const item of value){
        if(!Array.isArray(item)||item.length>3||!sides.includes(item[0])||!modes.includes(item[1])){warn('手部记录未能识别');continue;}
        const [side,verb,itemName='']=item;
        const name=phrase(objects.get(itemName)??itemName);
        if(itemName&&!name||!name&&['hold','offer','touch','support','gesture'].includes(verb)||
            /\b(?:left|right|both) (?:hand|arm|palm|wrist|fingers?)s?\b/i.test(name)&&!/\b(?:other|another|own)\b/i.test(name)){
            warn(handLabel[side]+'的目标不明确');continue;
        }
        hands.push({side,verb,name});
    }
    if(hands.length===2&&overlap(hands[0].side,hands[1].side)){
        warn('同一只手有多条动作记录');return [];
    }
    return hands;
}
const sameItem=(a,b)=>key(a)===key(b);
function conflict(a,b){
    return a.verb!==b.verb&&!(held(a.verb)&&held(b.verb))&&![a.verb,b.verb].every(v=>['reach','gap'].includes(v))||
        a.name&&b.name&&!sameItem(a.name,b.name);
}
function combine(a,b,warn){
    const list=[...a];
    for(const item of b){
        const first=a.find(x=>overlap(x.side,item.side));
        if(!first)list.push(item);
        else if(conflict(item,first))warn(handLabel[item.side]+'的动作记录不同，请核对当前瞬间');
    }
    return list;
}
const postureGroups=[/\b(?:sitting|seated|standing|kneeling|crouching|lying|floating|airborne|flying|jumping|running|walking)\b/,/\b(?:weight on|balancing on|supported by)\b/,/\bleaning\b/];
function mergeRole(scene,role,fields,literal,blocked,objects,lockedNegative=''){
    const notes=new Set(),actions=[];
    const warn=msg=>notes.add(msg);
    const negatives=[role.negative,scene.negative,lockedNegative].map(affirmativeWords);
    const known=scene.sceneStructure?.poses?.find(p=>p.actor===role.id);
    const existing=[role.pose,role.positive,known?.phase,known?.limbs,known?.orientation,known?.support,known?.visibility].filter(Boolean).join(', ');
    const visibility=normalText([known?.visibility,role.pose].filter(Boolean).join(', '));
    const crop=normalText(scene.shot.framing);
    const cut=shortFrame(crop);
    const small=/head and shoulders|headshot|head shot|close up|头像/.test(crop);
    const waist=small||/waist up|upper body|chest up|half body|半身/.test(crop);
    const add=(tag,label)=>{
        if(!tag)return;
        if(includesCue(existing,tag))return;
        if(negatives.some(n=>includesCue(n,tag))){warn(label+'也在负向词中');return;}
        if([role.pose,...extra,tag].filter(Boolean).join(', ').length>1200){
            warn('动作文字已满，保留原稿');return;
        }
        extra.push(tag);
        return true;
    };
    const extra=[];
    const logged=role.naiMotion?.pose===role.pose?role.naiMotion:undefined;
    if(logged){for(const n of logged.warnings)warn(n);actions.push(...logged.actions);}
    for(const field of ['stance','support']){
        const v=literal?.[field]||phrase(fields?.[field]);
        if(!v||cut||small||waist&&/\b(?:feet|foot|legs?|knees?|heels?|boots?|standing|kneeling|toes?|ankles?)\b/i.test(v))continue;
        const current=normalText([existing,...extra].join(', '));
        if(includesCue(current,v))continue;
        const group=postureGroups.find(re=>re.test(normalText(v))&&re.test(current));
        if(group){
            if(!current.includes(normalText(v).split(' ')[0]+' '))warn('已有姿势和补充姿势可能不同');
            continue;
        }
        if(add(v,'体态'))actions.push({label:field==='stance'?'姿态':'支撑',word:v});
    }
    const planner=rows(fields?.hands,objects,warn);
    const direct=rows(literal?.hands,objects,warn);
    // Occlusion is different from an empty hand. A held object need not be
    // painted when the hand is explicitly outside the selected shot.
    const concealed=planner.filter(r=>['hidden','out'].includes(r.verb));
    const map=combine(direct.filter(a=>!concealed.some(b=>overlap(a.side,b.side))),planner,warn);
    const checked=combine(map,blocked??[],warn);
    for(const {side,verb,name} of checked){
        const label=handLabel[side]+' · '+status[verb];
        const isHidden=verb==='out'||verb==='hidden'||hidden(visibility,side);
        if(cut||isHidden||small&&!/cheek|chin|face|hair|mouth|eyes?|head|ear|v sign/i.test(name)){
            actions.push({label:handLabel[side]+' · '+(isHidden&&verb!=='out'?'被遮挡':'画外'),word:''});
            continue;
        }
        const item=scene.interactions?.find(r=>r.object&&sameItem(objects.get(r.object)??r.object,name)&&r.holder);
        if(name&&item&&((held(verb)&&item.holder!==role.id)||(['gap','reach','release'].includes(verb)&&item.holder===role.id))){
            warn(label+'与道具归属不同，核对 '+name);continue;
        }
        const shared=item&&item.holder!=='scene'&&item.holder!==role.id&&!held(verb);
        const target=shared?'the same '+name.replace(/^(?:one|the|a|an) /i,''):name;
        const word=format(side,verb,target);
        const current=normalText([existing,...extra].join(', '));
        if(includesCue(current,word)){
            if(!actions.some(a=>a.word===word))actions.push({label,word,side,verb,name});continue;
        }
        if(held(verb)&&name&&negatives.some(n=>includesCue(n,name))){
            warn(label+'的物品也在负向词中');continue;
        }
        const hand=side==='both'?'(?:left|right|both)':side;
        const occupied=new RegExp('\\b(?:'+hand+' hands?|both hands|'+hand+' palm|'+hand+' fingers)\\b').test(current);
        const other=side==='left'?'right':'left';
        const otherGrips=held(verb)&&name&&current.split(/[,;]/).some(line=>line.includes(other+' hand')&&includesCue(line,name)&&/hold|grip|offer|carrying/.test(line));
        if(occupied||otherGrips){
            const incompatible=held(verb)&&current.split(/[,;]/).some(line=>line.includes(side+' hand')&&/empty|before contact|reaching|released|letting go/.test(line));
            if(incompatible||otherGrips||!includesCue(current,name||word)||verb==='gap'&&!/\bgap|before contact\b/.test(current))warn('请对照已写动作与「'+word+'」');
            continue;
        }
        // Upgrade an exact unassigned generated clause in place. Preserve any
        // longer phrase, weight, qualifier, or hand-written editorial change.
        if(!blocked&&held(verb)&&name&&role.pose){
            const clauses=role.pose.split(/,\s*/);
            const match=clauses.findIndex(c=>key(c).replace(/^(?:holding|gripping) (?:a |an |the )?/,'')===key(name)&&/^(holding|gripping) /i.test(c));
            if(match>=0&&[role.pose,...extra,word].join(', ').length<=1200){
                clauses[match]=word;
                role.pose=clauses.join(', ');actions.push({label,word,side,verb,name});continue;
            }
        }
        if(add(word,label))actions.push({label,word,side,verb,name});
    }
    if(extra.length)role.pose=[role.pose,...extra].filter(Boolean).join(', ');
    if(actions.length||notes.size)role.naiMotion={pose:role.pose,actions,warnings:[...notes]};
}

// Only apply to a freshly planned frame. No ID matching by array position.
export function planMotion(protocol,scene,raw,input,people=[],portrait=false){
    if(protocol!=='nai'||!scene.shot||!scene.characters.length)return scene;
    const literal=literalMotion(scene,input,people,portrait);
    const objects=new Map((scene.sceneStructure?.objects??[]).map(o=>[o.id,o.description]));
    const exclusions=[input.lockedArtistPrompt?.negativeTemplate,input.drawingBrief?.omit].filter(Boolean).join(', ');
    for(const role of scene.characters){
        const source=portrait?[raw]:(raw.characters??[]).filter(c=>c?.id===role.id);
        const spec=source.length===1?source[0]?.naiMotion:undefined;
        if(!spec&&!literal.has(role.id))continue;
        const evidence=literal.get(role.id);
        if(portrait&&!raw.pose&&role.pose==='composed standing pose'&&(evidence?.stance||phrase(spec?.stance)))role.pose='';
        mergeRole(scene,role,spec,evidence,null,objects,exclusions);
    }
    return scene;
}

// Comic edits are resolved on a disposable copy immediately before review.
// The document and previous panel never acquire this frame's hand positions.
export function withFrameHands(scene,actors){
    const characters=scene.characters.map(role=>({...role}));
    const copy={...scene,characters};
    for(const role of characters){
        if(!role.archiveId||role.identityOverride==='replace'||characters.filter(r=>r.archiveId===role.archiveId).length!==1)continue;
        const a=actors.find(a=>a.id===role.archiveId);
        if(!a)continue;
        const holds=[],skipped=[];
        for(const side of ['left','right']){
            const value=a[side];
            if(!value)continue;
            if(value==='空手'){holds.push({side,verb:'free',name:''});continue;}
            const objects=value.split('、').map(s=>s.trim()).filter(Boolean);
            if(objects.length&&objects.every(phrase))holds.push({side,verb:'hold',name:objects.join(' and ')});
            else if(/^[\p{Script=Han}、]+$/u.test(value))holds.push({side,verb:'hold',name:value});
            else skipped.push(handLabel[side]+'的分镜描述未能转换，请核对原记录');
        }
        if(holds.length===2&&holds[0].verb==='hold'&&sameItem(holds[0].name,holds[1].name))
            holds.splice(0,2,{side:'both',verb:'hold',name:holds[0].name});
        mergeRole(copy,role,null,null,holds,new Map());
        const action=phrase(a.action)||(/^[\p{Script=Han}，、 ]+$/u.test(a.action)?a.action:'');
        if(a.action&&!action)skipped.push('动作含特殊写法，请核对分镜记录');
        if(action&&[role.pose,action].filter(Boolean).join(', ').length>1200)skipped.push('分镜动作过长，请核对原记录');
        if(skipped.length){
            const prev=role.naiMotion?.pose===role.pose?role.naiMotion:{pose:role.pose,actions:[],warnings:[]};
            role.naiMotion={...prev,warnings:[...new Set([...prev.warnings,...skipped])]};
        }
        if(action&&!includesCue(role.pose,action)&&[role.pose,action].filter(Boolean).join(', ').length<=1200){
            role.pose=[role.pose,action].filter(Boolean).join(', ');
            if(role.naiMotion)role.naiMotion={...role.naiMotion,pose:role.pose};
        }
    }
    return copy;
}
