// Read-only guide to the exact, editable character captions. Never serialize
// the guide as an image parameter or replay it after an edit.
import {normalText} from './nai-vocabulary.js';
import {naiContacts} from './nai-contact.js';

const trim=s=>normalText(s).replace(/^(?:the|an?|one) /,'');
const pattern=/\b(?:hands?|fingers?|fingertips?|arms?|wrist|foot|feet|hip|support|grip|holding|offering|reaching|knees?|leaning|seated|sitting|standing|floating|airborne|legs?|suspended|braced|touching|gap|bowing|crouching|kneeling|squatting|running|jumping|lying|walking)\b/i;
export function motionReview(plan){
    if(!plan?.shot||!plan.characters.length)return;
    const seen=new Map();
    const roles=new Map(plan.characters.map((c,i)=>[c.id,{...c,number:i+1}]));
    const contacts=naiContacts(plan,roles);
    const notes=plan.characters.map((role,i)=>{
        const m=role.naiMotion?.pose===role.pose?role.naiMotion:null;
        const pose=plan.sceneStructure?.poses?.find(p=>p.actor===role.id);
        const bound=(plan.interactions??[]).filter(r=>[r.actor,r.target,r.holder].includes(role.id));
        const actions=m?.actions??[];
        const warnings=[...(m?.warnings??[])];
        const items=[...new Set([
            ...actions.filter(a=>a.verb==='hold'||a.verb==='offer').map(a=>a.name),
            ...bound.filter(r=>r.holder===role.id).map(r=>r.object)
        ].filter(Boolean))];
        for(const item of items){
            const id=trim(item);
            if(!seen.has(id))seen.set(id,new Set());
            seen.get(id).add(i);
        }
        const links=bound.map(r=>{
            const actor=role.id===r.actor;
            const other=plan.characters.findIndex(c=>c.id===(actor?r.target:r.actor));
            const word=actor?r.action:role.id===r.target?r.response:'';
            return word&&{word,label:other<0?'动作':(actor?'面向':'回应')+'人物 '+(other+1)};
        }).filter(Boolean);
        const local=contacts.local.get(role.id)??[];
        const described=[role.pose,pose?.limbs,...local,...links.map(a=>a.word)].filter(Boolean).join(', ').toLowerCase();
        for(const side of ['left','right']){
            const phrases=described.split(/[,;]/).filter(s=>s.includes(side+' hand'));
            if(phrases.some(s=>/grip|hold|grasp|clutch/.test(s))&&phrases.some(s=>/empty|reaching|has released/.test(s)))
                warnings.push((side==='left'?'左手':'右手')+'同时有抓握和空手或伸手描述');
        }
        const rows=[...actions,...links,...local.filter(c=>!role.pose?.includes(c)).map(word=>({word,label:'接触'}))];
        if(!actions.length&&role.pose)rows.unshift({label:'姿势',word:role.pose});
        for(const [k,label] of [['phase','当前动作'],['orientation','朝向'],['limbs','肢体'],['support','支撑'],['visibility','遮挡与画外']]){
            if(pose?.[k]&&!/\b[po]\d+\b/i.test(pose[k]))rows.push({word:pose[k],label});
        }
        const name=role.naiLook?.name||role.label||'';
        return {i,name,items,rows,warnings};
    });
    for(const [item,ids] of seen)if(ids.size>1)for(const i of ids)
        notes[i].warnings.push(item+' 标给了多人，请核对是否共同持有');
    return notes.some(n=>n.rows.length||n.warnings.length||n.items.length)?notes:undefined;
}

export function showMotionReview(card,request,inputs){
    if(!request.naiMotionNotes?.length)return;
    const doc=card.ownerDocument;
    const make=(tag,text='')=>{const el=doc.createElement(tag);el.textContent=text;return el;};
    const box=make('details'),title=make('summary');
    box.className='avs-look avs-motion';box.dataset.motionReview='';
    box.append(title);
    const rows=[];
    for(const n of request.naiMotionNotes){
        const input=inputs['character:'+n.i];
        if(!input||(!n.rows.length&&!n.warnings.length&&!n.items.length))continue;
        const line=make('div'),info=make('div'),state=make('span');
        line.className='avs-look-line';
        const actor='人物 '+(n.i+1)+(n.name?' · '+n.name:'');
        const detail=make('div'),issue=make('div');
        info.append(make('strong',actor),detail,issue);
        const edit=make('button','修改动作');edit.type='button';
        edit.setAttribute('aria-label',actor+' 修改动作');edit.dataset.motionEdit=String(n.i);
        const original=request.body.parameters.characterPrompts[n.i].prompt;
        const refresh=()=>{
            const edited=input.value!==original;
            const cues=edited?input.value.split(/[,;，\n]/).map(t=>t.trim()).filter(t=>pattern.test(t)):
                n.rows.map(a=>a.label+(a.word?' · '+a.word:''));
            detail.textContent=Array.from(new Set(cues)).join('\n')||(edited?'以你编辑的正向词为准':'');
            const other=n.items.filter(item=>!cues.some(c=>c.includes(item)));
            if(!edited&&other.length)detail.textContent+='\n持有 · '+other.join('、');
            issue.textContent=edited?'':n.warnings.join('。');
            state.dataset.tone=issue.textContent?'check':'ok';
            state.textContent=edited?'已手改':issue.textContent?'待核对':'';
            return !!issue.textContent;
        };
        edit.onclick=()=>{
            const text=input.value,first=n.rows.find(r=>r.word&&text.includes(r.word))?.word||
                text.split(/[,;，\n]/).find(s=>pattern.test(s))?.trim();
            input.focus({preventScroll:true});
            if(first){const start=text.indexOf(first);input.setSelectionRange(start,start+first.length);}
            input.scrollIntoView({block:'center',behavior:'instant'});
        };
        line.append(info,state,edit);box.append(line);
        rows.push({refresh,input});
    }
    if(!rows.length)return;
    const update=()=>{
        const pending=rows.filter(r=>r.refresh()).length;
        title.textContent='动作与持物 · '+rows.length+' 人'+(pending?' · '+pending+' 人待核对':'');
    };
    box.append(make('p','左右手按人物自身区分。点“修改动作”可直接编辑本次出图文字。'));
    inputs.positive.parentNode.before(box);
    for(const r of rows)r.input.addEventListener('input',update);
    update();
}
