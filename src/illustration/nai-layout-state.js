import {gridValue,hasOverlap,orderAt,positionCue} from './nai-layout.js';

// Receipts contain only screen points and opaque local match keys. No source
// passages, names, provider credentials or planner responses in the journal.
function mark(value){
    let a=2166136261,b=2246822519;
    for(let i=0;i<value.length;i++){
        const v=value.charCodeAt(i);
        a=Math.imul(a^v,16777619);b=Math.imul(b^v,3266489917);
    }
    return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');
}
const validKey=x=>typeof x==='string'&&/^[a-f0-9]{16}$/.test(x);
const sane=v=>Number.isFinite(v)&&v>=0&&v<=1;
const slot=r=>mark(r.key);
export function layoutReceipt(layout){
    if(!layout?.rows?.length)return;
    return {version:1,mode:layout.mode,enabled:layout.enabled,stamp:mark(layout.frameKey),
        rows:layout.rows.map(r=>({key:slot(r),x:r.x,y:r.y}))};
}
export function cleanLayout(value){
    if(!value||value.version!==1||!['auto','manual','off','legacy'].includes(value.mode)||
        typeof value.enabled!=='boolean'||!validKey(value.stamp)||!Array.isArray(value.rows)||value.rows.length<1||value.rows.length>22||
        value.rows.some(r=>!validKey(r?.key)||!sane(r.x)||!sane(r.y))||
        new Set(value.rows.map(r=>r.key)).size!==value.rows.length||value.enabled&&hasOverlap(value.rows))return {};
    return {layout:{version:1,mode:value.mode,enabled:value.enabled,stamp:value.stamp,rows:value.rows.map(({key,x,y})=>({key,x,y}))}};
}
export function checkPoints(layout){
    if(!layout?.enabled)return;
    if(layout.rows.some(r=>!sane(r.x)||!sane(r.y)||!layout.v5&&(gridValue(r.x)!==r.x||gridValue(r.y)!==r.y)))
        throw Error('请为每个人物选取画面内的位置。');
    if(hasOverlap(layout.rows))throw Error('有两人占用同一位置。请分别点选，或将坐标交给模型。');
}
const personKey=/^(character(?:-negative)?):(\d+)$/;
function mapFields(fields,indices){
    if(!fields)return fields;
    const result={};
    for(const [key,value] of Object.entries(fields)){
        const m=key.match(personKey);
        if(!m)result[key]=value;
        else {
            const to=indices.indexOf(Number(m[2]));
            if(to>=0)result[m[1]+':'+to]=value;
        }
    }
    return result;
}

// Apply one permutation to all views, including the saved original/edited
// pairs. Input textareas are still in the order they had when opened.
export function commitLayout(request,layout,preserveOrder=false){
    if(!layout)return;
    checkPoints(layout);
    const p=request.body.parameters,old=request.naiLayout.rows;
    const pos=p.v4_prompt,neg=p.v4_negative_prompt;
    const rows=layout.rows.slice();
    if(layout.enabled&&!preserveOrder)rows.sort(orderAt);
    const indices=rows.map(row=>old.findIndex(r=>r.key===row.key));
    if(indices.includes(-1)||new Set(indices).size!==old.length||indices.length!==old.length||
       [p.characterPrompts,pos?.caption?.char_captions,neg?.caption?.char_captions].some(a=>a?.length!==old.length))
        throw Error('人物和站位未能一一对应，请重新编写本次画面。');
    const center=rows.map(r=>layout.enabled?{x:r.x,y:r.y}:{x:.5,y:.5});
    p.use_coords=pos.use_coords=layout.enabled;
    p.characterPrompts=indices.map((j,i)=>({...p.characterPrompts[j],center:center[i]}));
    for(const c of [pos.caption,neg.caption])c.char_captions=indices.map((j,i)=>({...c.char_captions[j],centers:[center[i]]}));
    if(request.naiLooks)request.naiLooks=indices.map(j=>request.naiLooks[j]);
    if(request.naiMotionNotes)request.naiMotionNotes=indices.map((j,i)=>{
        const old=request.naiMotionNotes[j];
        return {...old,i,rows:old.rows.map(r=>({...r,label:r.label.replace(/人物 (\d+)/g,(_,n)=>'人物 '+(indices.indexOf(Number(n)-1)+1))}))};
    });
    request.naiLayout={...layout,rows:rows.map((r,i)=>({...r,...center[i]}))};
    if(request.promptReview){
        const receipt=request.promptReview;
        receipt.fields=mapFields(receipt.fields,indices);
        receipt.originals=mapFields(receipt.originals,indices);
        receipt.layout=layoutReceipt(request.naiLayout);
    }
}

// Change only an isolated, generated positioning clause. A weighted phrase,
// an explicit deletion and anatomical left/right are never reinterpreted.
export function replacePosition(text,prior,next){
    if(!prior||prior===next)return text;
    const parts=text.split(/(,\s*|;\s*|\n)/);
    const matches=parts.map((word,i)=>word.trim()===prior?i:-1).filter(i=>i>=0);
    if(matches.length!==1)return text;
    const i=matches[0];
    parts[i]=parts[i].replace(prior,next);
    return parts.join('');
}
function storedOrder(layout,prior){
    const record=cleanLayout(prior?.layout).layout;
    if(!record){
        if(prior?.layout)throw Error('保存的站位记录无效，未套用旧人物栏。请从原稿重新编写。');
        return {indices:layout.rows.map(r=>r.index)};
    }
    const indices=layout.rows.map(r=>record.rows.findIndex(p=>p.key===slot(r)));
    if(indices.includes(-1)||record.rows.length!==indices.length||new Set(indices).size!==indices.length)
        throw Error('人物已改变，未套用原站位或旧人物栏。请从当前画面重新编写。');
    return {record,indices};
}
export function priorForLayout(request,prior,revision=false){
    const a=request.naiLayout;
    if(!a||!prior?.fields)return prior;
    const {record,indices}=storedOrder(a,prior);
    if(revision&&(!record||record.stamp!==mark(a.frameKey)||record.mode==='auto')){
        return {...prior,fields:mapFields(prior.fields,indices),originals:mapFields(prior.originals,indices)};
    }
    const next=structuredClone(a);
    const originals={...prior.originals};
    if(record){
        next.enabled=record.enabled;next.mode=record.mode;
        for(const [i,r] of next.rows.entries()){
            const old=record.rows[indices[i]];
            r.x=old.x;r.y=old.y;
            if(record.enabled&&record.mode==='manual'){
                const cue=positionCue(r);
                if(revision){
                    const p=request.body.parameters;
                    const role=p.characterPrompts[i];
                    const field='character:'+indices[i];
                    if(typeof originals[field]==='string')originals[field]=replacePosition(originals[field],r.cue,cue);
                    role.prompt=replacePosition(role.prompt,r.cue,cue);
                    p.v4_prompt.caption.char_captions[i].char_caption=role.prompt;
                }
                r.cue=cue;
            }
        }
        if(next.mode!=='auto')next.issues=[];
    }else{
        // NG.16 kept the input order. Never apply its edited words to
        // different people just because a new compositor can sort them.
        next.mode='legacy';
        next.enabled=!!a.camera&&a.rows.length>1&&a.rows.some(r=>['left','right'].includes(r.side));
        for(const r of next.rows){
            r.x=next.enabled?({left:.3,right:.7}[r.side]??.5):.5;r.y=.5;r.cue='';
        }
        if(next.enabled&&hasOverlap(next.rows)){
            next.enabled=false;next.issues=['旧作人物位置重合，已关闭坐标。'];
        }
    }
    next.rows=next.rows.map((r,i)=>({...r,order:indices[i]})).sort((a,b)=>a.order-b.order);
    commitLayout(request,next,true);
    return revision&&prior.originals?{...prior,originals}:prior;
}
