import {spaceResolver} from './nai-space.js';
import {matchingCharacters} from '../identity.js';

// The projected center of a visible subject is independent of a floor,
// an anatomical hand, a gaze direction and front-to-back depth.
export function layoutInstruction(protocol,portrait=false){
    if(protocol!=='nai')return '';
    return '\nFor NovelAI compose ONE view for the actual canvas. Use the viewer’s screen for side. '+
        'When composition warrants a particular screen location, add optional "naiFrame":{"x":0.3,"y":0.7} to '+
        (portrait?'the result':'each visible character in this scene')+
        '. Finite numbers 0..1 from top left, center of visible silhouette, never a joint. Omit when unknown. '+
        'Use distinct centers and order top to bottom, then left to right. Never turn depth, physical height, gaze or hand side into a screen coordinate. '+
        'Keep the stated setting, including tight spaces. In sceneStructure use visible boundaries, scale, support, occlusion and clearance for the action. '+
        'Fit focal contact and important props inside one crop, including on narrow canvases. Preserve intentional cuts. '+
        'Write only shared geometry in layout, individual screen positions in side/naiFrame, with depth separate. No coordinates, IDs or explanations in drawable text.';
}
const axis={left:.3,center:.5,right:.7};
const valid=v=>Number.isFinite(v)&&v>=0&&v<=1;
const sideAt=x=>x<.4?'left':x>=.6?'right':'center';
const keyOf=(scene,r)=>JSON.stringify([scene.shot?.framing,scene.shot?.camera,scene.shot?.layout,r.side,r.depth,r.id,r.archiveId]);
const position=/^(?:正|仍|则)?(?:位于|站在|坐在|悬浮在|停在|置于|在|居)?(?:画面|画幅|镜头|构图)(?:的)?(左上|左下|右上|右下|正中|中央|中间|左|右|上|下)(?:角|方|部|侧|边|偏中)?(?:[，。；、,;\s]|$)/u;
function readLiteral(scene,input,people,portrait){
    const result=new Map(),seen=new Set();
    const direct=portrait?(input.design?.fields?.camera||input.design?.brief||input.posterDirections):
        (input.drawingBrief?.scene||input.drawingBrief?.focus||input.requestedFocus);
    const s=direct||scene.sourceQuote;
    if(!s||typeof s!=='string'||s.length>480||/曾经|然后|随后|回忆|原先|不要|不在|而非|之前|将要|如果|或者|接着|后来|先前|[“”「」"？?]/u.test(s))return result;
    if(!direct&&(portrait||input.drawingBrief?.omit||!input.selectedReply?.includes(s)||
        input.selectedPassages?.length&&!input.selectedPassages.some(x=>x.text?.includes(s))))return result;
    for(let clause of s.split(/[，。；,;\n]/u)){
        clause=clause.trim();
        let role;
        const name=people.flatMap(p=>[p.name,...(p.aliases??[])]).filter(n=>typeof n==='string'&&n&&clause.startsWith(n)).sort((a,b)=>b.length-a.length)[0];
        if(name&&!portrait){
            const ids=matchingCharacters(people,name);
            const roles=scene.characters.filter(r=>ids.includes(r.archiveId));
            if(ids.length!==1||roles.length!==1||roles[0].identityOverride==='replace')continue;
            role=roles[0];clause=clause.slice(name.length).trim();
            if(!direct){
                const matched=matchingCharacters(people,role.evidence||'');
                if(matched.length!==1||matched[0]!==role.archiveId||!s.includes(role.evidence))continue;
            }
        }else if(direct&&scene.characters.length===1)role=scene.characters[0];
        const word=clause.match(position)?.[1];
        if(!role||!word||/^(上|下)$/.test(word)&&!/(?:上|下)(?:方|部|侧|边)/.test(clause))continue;
        if(seen.has(role.id)){result.delete(role.id);continue;}
        seen.add(role.id);
        const x=word.includes('左') ? .3 : word.includes('右') ? .7 : .5;
        const y=word.includes('上') ? .3 : word.includes('下') ? .7 : .5;
        const lateral=word==='左'||word==='右';
        const vertical=word==='上'||word==='下';
        result.set(role.id,{x,y,lateral,vertical,source:direct?'本次指定':'当前片段'});
    }
    return result;
}

// Only fresh planner output is read here. A changed camera invalidates
// the projection without modifying the character archive or source text.
export function planLayout(protocol,scene,raw,input,people=[],portrait=false){
    if(protocol!=='nai'||!scene.shot||!scene.characters.length)return scene;
    const literals=readLiteral(scene,input,people,portrait);
    for(const r of scene.characters){
        const value=(portrait?raw:raw.characters?.find(c=>c.id===r.id))?.naiFrame;
        let sample=literals.get(r.id);
        if(sample){
            if(sample.vertical)sample.x=axis[r.side]??.5;
            r.side=sideAt(sample.x);
            if(sample.lateral){
                if(valid(value?.x)&&valid(value?.y)&&sideAt(value.x)===r.side){
                    sample.x=value.x;sample.y=value.y;sample.lateral=false;
                }
            }
        }
        if(!sample&&value!=null){
            if(!valid(value?.x)||!valid(value?.y))sample={issue:'位置数值无效，已忽略'};
            else if(Object.hasOwn(axis,r.side)&&r.side!==sideAt(value.x))sample={issue:'横坐标与左右位置不符，已沿用文字站位'};
            else sample={x:value.x,y:value.y,source:'镜头方案'};
        }
        if(sample)r.naiFrame={...sample,frame:keyOf(scene,r)};
    }
    return scene;
}
export const gridValue=value=>(2*Math.min(4,Math.floor(value*5))+1)/10;
const toPoint=(v,v5)=>v5?Math.round(v*100)/100:gridValue(v);
export const orderAt=(a,b)=>a.y-b.y||a.x-b.x;
export const hasOverlap=points=>new Set(points.map(p=>p.x+','+p.y)).size!==points.length;
export function positionCue({x,y}){
    const side=sideAt(x);
    const vertical=y<.4?'upper':y>=.6?'lower':'';
    if(vertical)return 'in the '+vertical+' '+side+' of the frame';
    return side==='center'?'centered in the frame':'on the '+side+' of the frame';
}
const pointName=p=>p.x+','+p.y;
export function computeLayout(plan,v5){
    const people=plan.characters??[],shot=plan.shot,issues=[];
    const rows=people.map((r,index)=>{
        const hint=shot&&r.naiFrame?.frame===keyOf(plan,r)?r.naiFrame:null;
        if(hint?.issue)issues.push('人物 '+(index+1)+' · '+hint.issue);
        const literalSide=!!hint?.lateral;
        const exact=!literalSide&&valid(hint?.x)&&valid(hint?.y);
        const side=shot&&Object.hasOwn(axis,r.side)?r.side:'';
        const x=exact?toPoint(hint.x,v5):axis[side]??.5,y=exact?toPoint(hint.y,v5):.5;
        const unique=r.archiveId&&people.filter(other=>other.archiveId===r.archiveId).length===1;
        const roleId=r.id&&people.filter(other=>other.id===r.id).length===1?r.id:index;
        const key=JSON.stringify(unique?['archive',r.archiveId]:['slot',roleId,r.archiveId||'']);
        return {index,key,name:r.naiLook?.name||r.label||'',side,depth:r.depth||'',x,y,exact,literalSide,source:exact||literalSide?hint.source:side?'左右站位':'自动'};
    });
    const any=rows.some(r=>r.exact||r.literalSide||r.side&&r.side!=='center'&&rows.length>1);
    let enabled=!!shot&&any;
    // Reserve explicit points first. Legacy side labels can occupy one of
    // two columns on their own side. Never guess a height to resolve a tie.
    const used=new Set();
    if(enabled){
        for(const r of rows.filter(r=>r.exact)){
            if(used.has(pointName(r)))enabled=false;
            used.add(pointName(r));
        }
        for(const r of rows.filter(r=>!r.exact)){
            const pair=rows.filter(v=>!v.exact&&v.side===r.side);
            const left=pair.length===2?[.1,.3]:[.3,.1];
            const columns=r.side==='left'?left:r.side==='right'?[.7,.9]:[.5];
            const x=columns.find(x=>!used.has(x+','+r.y));
            if(x===undefined)enabled=false;
            else if(x!==r.x){r.x=x;r.source='同侧错开';}
            used.add(pointName(r));
        }
        if(!enabled)issues.push('多人位置重合，已关闭坐标。可在下方分别点选位置。');
    }
    if(enabled&&rows.some(r=>!r.side&&!r.exact)){
        enabled=false;
        issues.push('有人的画面位置未定，本次由模型安排。');
    }
    if(enabled)rows.sort(orderAt);
    for(const row of rows){
        row.proposed={x:row.x,y:row.y};
        row.cue=enabled?positionCue(row):row.side?positionCue({x:axis[row.side],y:.5}):'';
        if(!enabled){row.x=.5;row.y=.5;}
        row.auto={enabled,x:row.x,y:row.y,cue:row.cue};
    }
    const structure=plan.sceneStructure;
    const resolve=spaceResolver(plan);
    const readable=value=>resolve(value);
    const camera=shot?{framing:shot.framing||'',camera:shot.camera||'',layout:shot.layout||'',focus:shot.focus||''}:null;
    return {v5,rows,enabled,mode:'auto',issues,camera,
        space:structure?[structure.environment,structure.scale,structure.clearance].filter(Boolean).map(readable):[],
        needed:(structure?.mustShow??[]).map(readable),
        frameKey:JSON.stringify([v5,camera,rows.map(r=>[r.key,r.side,r.depth,r.x,r.y])])};
}
export function projectedPlan(plan,layout){
    const roles=layout.rows.map(r=>({...plan.characters[r.index],frameCue:r.cue}));
    return {...plan,characters:roles};
}
