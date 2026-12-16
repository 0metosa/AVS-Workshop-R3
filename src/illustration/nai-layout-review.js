import {gridValue,orderAt,positionCue} from './nai-layout.js';
import {frameNotices} from './nai-space.js';
import {checkPoints,replacePosition} from './nai-layout-state.js';

const point=v=>Math.round(v*100)+'%';
const place=r=>[['左上','上方','右上'],['左侧','中央','右侧'],['左下','下方','右下']][r.y<.4?0:r.y>=.6?2:1][r.x<.4?0:r.x>=.6?2:1];
const depth={foreground:'前景',midground:'中景',background:'后景'};
const choices={auto:'按方案',manual:'手动调整',off:'关闭坐标'};
export function showNaiLayout(card,request,inputs,draft){
    const original=request.naiLayout;
    if(!original||!inputs.positive)return;
    const doc=card.ownerDocument;
    const el=(tag,text,cls)=>{
        const n=doc.createElement(tag);if(cls)n.className=cls;
        if(text!==undefined)n.textContent=text;
        if(tag==='button')n.type='button';
        return n;
    };
    const fields=original.rows.map((_,i)=>inputs['character:'+i]);
    if(fields.some(n=>!n))return;
    const box=el('details',undefined,'avs-look avs-layout'),summary=el('summary');
    const state=structuredClone(draft??original);
    const values=state.rows;
    let selected=0;
    const label=i=>(i+1)+' · '+(values[i].name||'人物 '+(i+1));
    const canvas=request.body.parameters;
    const {camera,space,needed}=original;
    box.append(summary);
    const subtitle=[canvas.width+' × '+canvas.height,camera?.framing,camera?.camera].filter(Boolean).join(' · ');
    box.append(el('p',subtitle,'avs-frame-title'));
    const shot=[camera?.layout,camera?.focus].filter(Boolean);
    if(shot.length)box.append(el('p',shot.join(' · ')));
    if(space.length||needed.length){
        const detail=el('details',undefined,'avs-frame-details');
        detail.append(el('summary','空间与取景重点'));
        if(space.length)detail.append(el('p',space.join(' · ')));
        if(needed.length)detail.append(el('p','保留　'+needed.join(' · ')));
        box.append(detail);
    }
    const help=el('p','以观众看到的画面为准。景深和左右手单独记录。'+
        (state.v5?'可点格子或输入百分比。':'每个格子代表一个可选位置。'));
    const modes=el('div',undefined,'avs-frame-modes');
    const roster=el('div',undefined,'avs-frame-people');
    const board=el('div',undefined,'avs-frame-grid'),caption=el('p','','avs-frame-caption');
    board.setAttribute('role','group');board.setAttribute('aria-label','画面位置，左上角为起点');
    const exact=el('div',undefined,'avs-frame-exact');
    const order=el('p','','avs-frame-order'),notice=el('p','','avs-frame-alert');
    notice.setAttribute('role','status');
    const edit=el('button','修改全局镜头词','avs-frame-go');
    edit.onclick=()=>{
        const input=inputs.positive;
        input.focus({preventScroll:true});
        const found=shot.concat(camera?.framing,camera?.camera).find(s=>s&&input.value.includes(s));
        if(found){const at=input.value.indexOf(found);input.setSelectionRange(at,at+found.length);}
        input.scrollIntoView({block:'center',behavior:'instant'});
    };
    box.append(modes,help,roster,caption,board);
    if(state.v5)box.append(exact);
    box.append(order,notice,edit);
    inputs.positive.parentNode.before(box);
    const buttons=values.map((r,i)=>{
        const b=el('button'),name=el('strong',label(i)),info=el('span');
        b.dataset.framePerson=i;
        b.append(name,info);roster.append(b);
        b.onclick=()=>{selected=i;paint();};
        return {b,info};
    });
    const tiles=[],coords={};
    function updateCues(){
        for(const [i,row] of values.entries()){
            const cue=state.mode==='manual'?positionCue(row):state.mode==='auto'?row.auto.cue:original.rows[i].cue;
            const next=replacePosition(fields[i].value,row.cue,cue);
            row.cue=cue;
            if(next!==fields[i].value){
                fields[i].value=next;
                fields[i].dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}));
            }
        }
    }
    function selectMode(mode){
        state.mode=mode;
        state.enabled=mode==='manual'||(mode==='auto'&&values[0].auto.enabled);
        for(const [i,r] of values.entries()){
            const prev=original.rows[i];
            const pos=mode==='manual'?(original.enabled?prev:prev.proposed):mode==='auto'?prev.auto:prev;
            r.x=pos.x;r.y=pos.y;
        }
    }
    function move(point){
        if(state.mode!=='manual')selectMode('manual');
        Object.assign(values[selected],point);
        updateCues();
    }
    for(const [id,name] of Object.entries(choices)){
        const b=el('button',name);b.dataset.frameMode=id;
        b.onclick=()=>{
            if(state.mode!==id||id==='auto'){selectMode(id);updateCues();}
            paint();
        };
        modes.append(b);
    }
    for(let y=0;y<5;y++)for(let x=0;x<5;x++){
        const b=el('button'),p={x:gridValue((x+.5)/5),y:gridValue((y+.5)/5)};
        b.dataset.frameTile=x+','+y;
        b.onclick=()=>{move(p);paint();};
        tiles.push({b,p,x,y});board.append(b);
    }
    if(state.v5)for(const [key,title] of [['x','横向 %'],['y','纵向 %']]){
        const field=el('label',title),input=el('input');
        input.type='number';input.min='0';input.max='100';input.step='1';input.inputMode='numeric';
        input.dataset.frameAxis=key;
        input.oninput=()=>{
            if(input.value!==''&&input.validity.valid)move({[key]:Number(input.value)/100});
            paint(false);
        };
        coords[key]=input;field.append(input);exact.append(field);
    }
    function snapshot(){
        if(state.v5&&state.mode==='manual'&&Object.values(coords).some(n=>n.value===''||!n.validity.valid))
            throw Error('横向和纵向都需填写 0 到 100 的整数。');
        checkPoints(state);
        return structuredClone(state);
    }
    function paint(sync=true){
        const manual=state.mode==='manual';
        const active=values[selected];
        for(const b of modes.children)b.setAttribute('aria-pressed',String(b.dataset.frameMode===state.mode||
            state.mode==='legacy'&&b.dataset.frameMode==='auto'));
        for(const [i,{b,info}] of buttons.entries()){
            b.setAttribute('aria-pressed',String(i===selected));
            const r=values[i];
            info.textContent=[depth[r.depth],state.enabled?place(r):'无坐标',!manual&&r.source!=='自动'?r.source:''].filter(Boolean).join(' · ');
        }
        caption.textContent=label(selected)+(state.enabled?'　'+point(active.x)+' / '+point(active.y):'　点选格子设置站位');
        for(const {b,p,x,y} of tiles){
            const at=state.enabled?values.flatMap((r,i)=>gridValue(r.x)===p.x&&gridValue(r.y)===p.y?[i+1]:[]):[];
            b.textContent=at.length>3?at.length+' 人':at.join('·');
            b.setAttribute('aria-pressed',String(at.includes(selected+1)));
            b.setAttribute('aria-label','第 '+(y+1)+' 行第 '+(x+1)+' 列'+(at.length?'，人物 '+at.join('、'):''));
            b.dataset.used=String(!!at.length);
        }
        exact.hidden=!manual;
        if(sync&&state.v5)for(const key of ['x','y'])coords[key].value=String(Math.round(active[key]*100));
        const sequence=values.map((r,i)=>({...r,i}));
        if(state.enabled&&state.mode!=='legacy')sequence.sort(orderAt);
        order.textContent=state.enabled?'发送顺序　'+sequence.map(r=>label(r.i)).join(' → '):'不指定坐标，保留人物栏和当前文字。';
        const warnings=state.mode==='auto'||state.mode==='legacy'?[...state.issues]:[];
        try{snapshot();}catch(e){warnings.push(e.message);}
        warnings.push(...frameNotices(state,inputs.positive.value,fields.map(f=>f.value)));
        if(manual&&camera?.layout&&/\b(?:left|right|upper|lower|top|bottom)\b/i.test(camera.layout))
            warnings.push('已手动调位。请核对全局构图里的方向词。');
        notice.hidden=!warnings.length;notice.textContent=warnings.join('\n');
        summary.textContent='站位与镜头 · '+(state.enabled?(manual?'手动':'已定位')+' '+values.length+' 人':'模型安排')+
            (warnings.length?' · 待核对 '+warnings.length+' 项':'');
    }
    for(const f of [inputs.positive,...fields])f.addEventListener('input',()=>paint(false));
    paint();
    return {get(){try{return snapshot();}catch(error){card.open=true;box.open=true;notice.scrollIntoView({block:'center'});throw error;}},
        draft(){return structuredClone(state);}};
}
