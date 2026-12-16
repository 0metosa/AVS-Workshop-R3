// Host-rendered manga lettering. Image models supply art and observations, never final glyphs.
export const MANGA_STYLES={auto:'按语气自动',oval:'对白圆泡',shout:'喊叫尖角泡',thought:'心声云泡',whisper:'耳语虚线泡',caption:'旁白方框',subtitle:'白字黑描边',effect:'拟声大字'};
export const MANGA_FLOWS={auto:'跟随作品',vertical:'日式竖排',horizontal:'横排'};
const FONT='"Noto Sans CJK SC","Noto Sans SC","Yu Gothic","Microsoft YaHei",sans-serif';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=n=>typeof n==='number'&&Number.isFinite(n);
export function mangaLetterOptions(raw) {
    const out={};
    for(const key of ['speaker','sourceQuote','effectSource'])if(raw[key]!==undefined){
        if(typeof raw[key]!=='string'||Array.from(raw[key]).length>1000)throw Error('漫画文字的说话者或来源格式无效。');
        out[key]=raw[key].trim();
    }
    for(const [key,choices] of [['style',MANGA_STYLES],['flow',MANGA_FLOWS]])if(raw[key]!==undefined){
        if(!Object.hasOwn(choices,raw[key]))throw Error('漫画文字样式或方向无效。');out[key]=raw[key];
    }
    for(const key of ['position','target','preferredPosition'])if(raw[key]!==undefined){
        const p=raw[key];if(!Array.isArray(p)||p.length!==2||!p.every(n=>finite(n)&&n>=0&&n<=1000))throw Error('漫画文字坐标须为 0—1000 的二维坐标。');out[key]=[...p];
    }
    for(const [key,min,max] of [['rotation',-75,75],['scale',0.6,2.5],['width',100,900]])if(raw[key]!==undefined){
        if(!finite(raw[key])||raw[key]<min||raw[key]>max)throw Error('漫画文字 '+key+' 超出可用范围。');out[key]=raw[key];
    }
    if(raw.adapted!==undefined)out.adapted=raw.adapted===true;
    return out;
}
export const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
const box=(art,b,pad=0)=>({x:art.x+b[0]*art.width/1000-pad,y:art.y+b[1]*art.height/1000-pad,width:(b[2]-b[0])*art.width/1000+pad*2,height:(b[3]-b[1])*art.height/1000+pad*2});
const point=(art,p)=>({x:art.x+p[0]*art.width/1000,y:art.y+p[1]*art.height/1000});
const inside=(a,b)=>a.x>=b.x&&a.y>=b.y&&a.x+a.width<=b.x+b.width&&a.y+a.height<=b.y+b.height;
const contains=(r,p)=>p.x>=r.x&&p.x<=r.x+r.width&&p.y>=r.y&&p.y<=r.y+r.height;
function crossesRect(a,b,r){
    let lo=0,hi=1;const dx=b.x-a.x,dy=b.y-a.y;
    for(const [p,q] of [[-dx,a.x-r.x],[dx,r.x+r.width-a.x],[-dy,a.y-r.y],[dy,r.y+r.height-a.y]]){
        if(!p){if(q<0)return false;continue;}const t=q/p;if(p<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);if(lo>hi)return false;
    }return hi>=lo;
}
function rotatePoint(p,c,angle){
    const rad=angle*Math.PI/180,x=p.x-c.x,y=p.y-c.y;
    return {x:c.x+Math.cos(rad)*x-Math.sin(rad)*y,y:c.y+Math.sin(rad)*x+Math.cos(rad)*y};
}
function tailSegment(row){
    if(!row.target||['effect','subtitle','caption'].includes(row.style))return;
    const c={x:row.x+row.width/2,y:row.y+row.height/2};
    const local=row.rotation?rotatePoint(row.target,c,-row.rotation):row.target,dx=local.x-c.x,dy=local.y-c.y;
    const t=1/Math.sqrt(dx*dx/(row.width*row.width/4)+dy*dy/(row.height*row.height/4));
    if(!Number.isFinite(t)||t>=1)return;
    const d=Math.hypot(dx,dy),length=Math.min(row.size*1.3,d*(1-t)-14);if(length<6)return;
    const start={x:c.x+dx*t,y:c.y+dy*t},points=[start,{x:start.x+dx/d*length,y:start.y+dy/d*length}];
    return row.rotation?points.map(p=>rotatePoint(p,c,row.rotation)):points;
}
export function mangaReadAfter(a,b,direction='rtl') {
    // Two balloons in the same horizontal band follow the chosen reading direction.
    if(b.y+b.height*.85<a.y)return false;
    if(a.y+a.height*.85<b.y)return true;
    return direction==='rtl'?b.x+b.width/2<=a.x+a.width/2:b.x+b.width/2>=a.x+a.width/2;
}
function targetFor(entry,areas,art) {
    if(entry.target)return point(art,entry.target);
    if(!entry.speaker)return;
    const byId=areas?.subjects?.filter(s=>s.id===entry.speaker)??[];
    const matches=byId.length?byId:areas?.subjects?.filter(s=>s.name===entry.speaker);
    const subject=matches?.length===1?matches[0]:undefined;
    return subject?.mouth?point(art,subject.mouth):subject?.face?point(art,[(subject.face[0]+subject.face[2])/2,subject.face[3]]):undefined;
}
function measure(ctx,entry,size,maxWidth,maxHeight,flow) {
    const style=entry.style&&entry.style!=='auto'?entry.style:entry.type==='sfx'?'effect':entry.type==='thought'?'thought':entry.type==='caption'?'caption':'oval';
    const vertical=flow==='vertical'&&!['effect','subtitle','caption'].includes(style);
    const font=(style==='effect'?'italic 900':'600')+' '+size+'px '+FONT;ctx.font=font;
    const pad=Math.ceil(size*(style==='effect'?.22:.72)),step=Math.ceil(size*1.35);
    const lines=[];
    if(vertical){
        const capacity=Math.floor((maxHeight-pad*2)/step);if(capacity<2)return;
        for(const paragraph of entry.text.split('\n')){
            let line=[];for(const char of Array.from(paragraph)){
                if(line.length===capacity){if(/^[，。！？；：、）》】」』…]$/u.test(char)&&line.length>1){const last=line.pop();lines.push(line.join(''));line=[last];}else{lines.push(line.join(''));line=[];}}
                line.push(char);
            }if(line.length)lines.push(line.join(''));
        }
        const width=lines.length*step+2*pad,height=Math.min(capacity,Math.max(...lines.map(l=>Array.from(l).length),1))*step+2*pad;
        if(width>maxWidth||height>maxHeight)return;
        return {font,size,step,pad,lines,width,height,vertical,style};
    }
    const limit=maxWidth-2*pad;if(limit<size)return;
    for(const paragraph of entry.text.split('\n')){
        let line='';for(const char of Array.from(paragraph)){
            if(line&&ctx.measureText(line+char).width>limit){if(/^[，。！？；：、）》】」』…]$/u.test(char)&&Array.from(line).length>1){const chars=Array.from(line),last=chars.pop();lines.push(chars.join(''));line=last;}else{lines.push(line);line='';}}line+=char;
        }if(line)lines.push(line);
    }
    const width=Math.max(size,...lines.map(l=>ctx.measureText(l).width))+2*pad,height=lines.length*step+2*pad;
    if(width>maxWidth+.1||height>maxHeight)return;
    return {font,size,step,pad,lines,width,height,vertical,style};
}
function rotatedBounds(row,angle) {
    const r=angle*Math.PI/180,w=Math.abs(Math.cos(r))*row.width+Math.abs(Math.sin(r))*row.height,h=Math.abs(Math.sin(r))*row.width+Math.abs(Math.cos(r))*row.height;
    // The stroke, cloud lobes and offset on a rotated bubble occupy space
    // outside the glyph rectangle. Reserve it before checking edges or neighbours.
    const pad=Math.ceil(Math.max(2,row.size*.065)+(row.style==='thought'?.035*Math.max(w,h):0));
    return {x:row.x+(row.width-w)/2-pad,y:row.y+(row.height-h)/2-pad,width:w+2*pad,height:h+2*pad};
}
function choicesFor(ctx,entry,index,art,areas,options) {
    const target=targetFor(entry,areas,art),sfx=entry.type==='sfx';
    let display=entry;
    if(!options.plainSubtitle&&!target&&entry.speaker&&!['caption','sfx'].includes(entry.type)){
        const role=options.characters?.find(r=>r.id===entry.speaker),name=role?.label||(/^p\d+$/.test(entry.speaker)?'角色'+entry.speaker.slice(1):entry.speaker);
        display={...entry,text:name+'：'+entry.text};
    }
    const nominal=clamp(Math.min(art.width,art.height)*.063,25,42)*(entry.scale??1)*(sfx?1.45:1);
    const flow=entry.flow&&entry.flow!=='auto'?entry.flow:options.letterFlow??'vertical';
    const faces=[...(areas?.faces??[]),...(areas?.subjects??[]).filter(s=>s.face).map(s=>s.face)].map(b=>box(art,b,10));
    const hands=(areas?.props??[]).map(b=>box(art,b,7));
    const bodies=(areas?.bodies??[]).map(b=>box(art,b));
    const spaces=(areas?.spaces??[]).map(b=>box(art,b));
    const candidates=[];
    const sizes=[nominal,nominal*.88,nominal*.76];
    if(nominal>=34&&!entry.position)sizes.push(nominal*.60);
    for(const size of sizes){
        const widths=entry.width?[art.width*entry.width/1000]:sfx?[art.width*.48,art.width*.68]:[art.width*.34,art.width*.46,art.width*.6];
        for(const width of widths){
          const heights=flow==='vertical'&&!sfx?[...new Set([3,4,5,7,10].map(n=>Math.min(art.height*.65,Math.ceil(size*1.35)*n+2*Math.ceil(size*.72))))]:[art.height*(sfx?.34:.65)];
          for(const height of heights){
            const row=measure(ctx,display,size,width,height,flow);if(!row)continue;
            const effect=areas?.effects?.find(e=>e.id===entry.effectSource||e.id===entry.speaker);
            const focus=entry.target?point(art,entry.target):effect?.point?point(art,effect.point):target;
            const anchors=entry.position?[point(art,entry.position)]:[];
            if(!anchors.length){
                for(const space of spaces)for(const dx of [0,1])for(const dy of [0,.5,1])anchors.push({x:space.x+dx*(space.width-row.width),y:space.y+dy*(space.height-row.height)});
                for(const y of [.035,.18,.38,.62,.82])for(const x of [.035,.25,.52,.82])anchors.push({x:art.x+x*(art.width-row.width),y:art.y+y*(art.height-row.height)});
                if(sfx&&focus)for(const [dx,dy] of [[-1.2,-.7],[.5,-.7],[-1.2,.3],[.5,.3],[-.6,-1.3],[-.6,.6]])anchors.unshift({x:focus.x+dx*row.width,y:focus.y+dy*row.height});
                if(entry.preferredPosition)anchors.unshift(point(art,entry.preferredPosition));
            }
            for(const p of anchors){
                const angle=entry.rotation??(sfx?(effect?.rotation??-10):0),candidate={...row,x:p.x,y:p.y,rotation:angle,entryIndex:index,entry,target};
                let bounds=rotatedBounds(candidate,angle);let constrained=false;
                if(entry.position&&bounds.width<=art.width&&bounds.height<=art.height){
                    const dx=clamp(bounds.x,art.x,art.x+art.width-bounds.width)-bounds.x,dy=clamp(bounds.y,art.y,art.y+art.height-bounds.height)-bounds.y;
                    candidate.x+=dx;candidate.y+=dy;constrained=!!(dx||dy);bounds=rotatedBounds(candidate,angle);
                }candidate.bounds=bounds;
                if(!inside(bounds,{x:art.x-.001,y:art.y-.001,width:art.width+.002,height:art.height+.002}))continue;
                // Manual positions are kept, with warnings; automatic choices never cover a face or contact.
                const faceHit=faces.some(b=>overlap(bounds,b)),propHit=hands.some(b=>overlap(bounds,b));
                if((faceHit||propHit)&&!entry.position)continue;
                const tail=tailSegment(candidate);
                const tailHit=tail&&(faces.some(b=>!contains(b,target)&&crossesRect(...tail,b))||hands.some(b=>crossesRect(...tail,b)));
                if(tailHit&&!entry.position)continue;
                if(tailHit)candidate.target=undefined;
                const body=bodies.reduce((n,b)=>n+overlap(bounds,b)/(bounds.width*bounds.height),0);
                const quiet=spaces.some(b=>inside(bounds,b));
                const fx=(bounds.x+row.width/2-art.x)/art.width,fy=(bounds.y+row.height/2-art.y)/art.height;
                const preferredX=entry.anchor?.endsWith('l')?0:entry.anchor?.endsWith('r')?1:options.readingDirection==='ltr'?0:1;
                const preferredY=entry.anchor?.startsWith('b')?1:0;
                const distance=focus?Math.hypot(bounds.x+row.width/2-focus.x,bounds.y+row.height/2-focus.y)/Math.max(art.width,art.height):0;
                candidate.score=(quiet?0:sfx?.2:2)+body*.8+Math.abs(fx-preferredX)*(sfx?.1:.7)+Math.abs(fy-preferredY)*(sfx?.1:1)+(nominal-size)*.1+distance*(sfx?14:2.5)+Math.abs(Math.log(row.height/row.width/1.35))*.4;
                candidate.warning=[(faceHit||propHit)&&'手动位置可能遮挡脸或关键物品',
                    tailHit&&'尾线穿过脸部或道具，已隐藏尾线',
                    constrained&&'手动位置超出边缘，已限制在本格内',
                    sfx&&!focus&&'拟声源未定位，请检查或指定声源坐标'].filter(Boolean).join('。');
                candidates.push(candidate);
            }
          }
        }
    }
    const seen=new Set();return candidates.sort((a,b)=>a.score-b.score).filter(r=>{const k=[r.x,r.y,r.width,r.height].map(v=>Math.round(v/8)).join('/');if(seen.has(k))return false;seen.add(k);return true;}).slice(0,45);
}
export function layoutMangaLetters(ctx,art,letters,areas,options={}) {
    const entries=letters.map((e,i)=>({...e,_index:i})).filter(e=>e.text?.trim());if(!entries.length)return [];
    if(entries.some(e=>e.anchor==='margin'))return null;
    // With no observation there is no reliable evidence of safe space; preserve the artwork.
    if(!areas?.spaces?.length&&!entries.every(e=>e.position))return null;
    const spoken=entries.filter(e=>e.type!=='sfx'),effects=entries.filter(e=>e.type==='sfx');
    let layouts=[{rows:[],score:0}];
    for(const entry of [...spoken,...effects]){
        const choices=choicesFor(ctx,entry,entry._index,art,areas,options),next=[];
        for(const state of layouts)for(const choice of choices){
            let row=choice;
            // Never publish overlapping text. A failed search is resolved by
            // moving the smallest required subset to the local caption strip.
            if(state.rows.some(p=>overlap(row.bounds,p.bounds)))continue;
            const tail=tailSegment(row);
            if(tail&&state.rows.some(p=>crossesRect(...tail,p.bounds)))continue;
            if(state.rows.some(p=>{const segment=tailSegment(p);return segment&&crossesRect(...segment,row.bounds);} ))continue;
            const previous=state.rows.filter(p=>p.entry.type!=='sfx').at(-1);
            if(entry.type!=='sfx'&&previous&&!mangaReadAfter(previous,row,options.readingDirection??'rtl')){
                if(!entry.position&&!previous.entry.position)continue;
                row={...row,score:row.score+40,warning:[row.warning,'手动位置与阅读方向不同，请核对对白顺序'].filter(Boolean).join('。')};
            }
            next.push({rows:[...state.rows,row],score:state.score+row.score});
        }
        layouts=next.sort((a,b)=>a.score-b.score).slice(0,40);if(!layouts.length)return null;
    }
    return layouts[0].rows.map(r=>({...r,manga:true}));
}
export function mangaMarginLetters(ctx,frame,letters,options={}) {
    for(let size=clamp(frame.width*.035,20,30);size>=16;size-=2){
        const rows=[];let y=frame.y+8;
        for(let i=0;i<letters.length;i++){
            const entry=letters[i];if(!entry.text?.trim())continue;
            const role=options.characters?.find(r=>r.id===entry.speaker),name=role?.label||(/^p\d+$/.test(entry.speaker??'')?'角色'+entry.speaker.slice(1):entry.speaker);
            const text=!options.plainSubtitle&&name&&!['caption','sfx'].includes(entry.type)?name+'：'+entry.text:entry.text;
            const row=measure(ctx,{...entry,text,style:'subtitle'},size,frame.width-24,10000,'horizontal');
            if(!row)throw Error('本格文字过长，请拆分文字或增加画格；文字未截断。');
            rows.push({...row,x:frame.x+12,y,rotation:0,manga:true,entryIndex:i,entry:{...entry,style:'subtitle'},margin:true});y+=row.height+5;
        }
        const height=y-frame.y+8;if(height<=frame.height*.6)return {rows,height};
    }
    throw Error('本格文字无法清晰排下，请拆分对白或增加画格；原图和文字已保留。');
}
function bubblePath(ctx,row) {
    const {x,y,width:w,height:h,style}=row,cx=x+w/2,cy=y+h/2;
    ctx.beginPath();
    if(style==='thought'&&typeof ctx.quadraticCurveTo==='function'){
        const count=12;ctx.moveTo(cx+w/2,cy);
        for(let i=0;i<count;i++){const a=(i+.5)/count*Math.PI*2,b=(i+1)/count*Math.PI*2;ctx.quadraticCurveTo(cx+Math.cos(a)*w*.56,cy+Math.sin(a)*h*.56,cx+Math.cos(b)*w/2,cy+Math.sin(b)*h/2);}ctx.closePath();
    }else if(style==='shout'||style==='thought'){
        const count=style==='shout'?28:48;
        for(let i=0;i<count;i++){
            const a=i/count*Math.PI*2,scale=style==='shout'?(i%2?.84:1):(1+.035*Math.cos(i*2*Math.PI/3));
            const px=cx+Math.cos(a)*w/2*scale,py=cy+Math.sin(a)*h/2*scale;i?ctx.lineTo(px,py):ctx.moveTo(px,py);
        }ctx.closePath();
    }else if(style==='caption'){ctx.rect(x,y,w,h);}
    else if(typeof ctx.ellipse==='function'){ctx.ellipse(cx,cy,w/2,h/2,0,0,Math.PI*2);}
    else {ctx.rect(x,y,w,h);}
}
function paintTail(ctx,row) {
    if(!row.target||!['oval','whisper','shout','thought'].includes(row.style)||row.margin)return;
    const {x,y,width:w,height:h}=row,cx=x+w/2,cy=y+h/2;
    const target=row.rotation?rotatePoint(row.target,{x:cx,y:cy},-row.rotation):row.target;
    const dx=target.x-cx,dy=target.y-cy;
    const t=1/Math.sqrt(dx*dx/(w*w/4)+dy*dy/(h*h/4));if(!Number.isFinite(t)||t>=1)return;
    const d=Math.hypot(dx,dy),length=Math.min(row.size*1.3,d*(1-t)-14);if(length<6)return;
    const sx=cx+dx*t*.97,sy=cy+dy*t*.97,ex=cx+dx*t+dx/d*length,ey=cy+dy*t+dy/d*length,nx=-dy/d*row.size*.18,ny=dx/d*row.size*.18;
    if(row.style==='thought'){
        for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(sx+(ex-sx)*(i+.5)/3,sy+(ey-sy)*(i+.5)/3,row.size*(.12-i*.025),0,Math.PI*2);ctx.fill();ctx.stroke();}return;
    }
    ctx.beginPath();ctx.moveTo(sx+nx,sy+ny);ctx.lineTo(ex,ey);ctx.lineTo(sx-nx,sy-ny);ctx.closePath();ctx.fill();ctx.stroke();
}
export function paintMangaLetters(ctx,rows) {
    for(const row of rows){
        ctx.save();const {x,y,width:w,height:h,size,style}=row;
        if(row.rotation){ctx.translate(x+w/2,y+h/2);ctx.rotate(row.rotation*Math.PI/180);ctx.translate(-x-w/2,-y-h/2);}
        ctx.lineJoin='round';ctx.lineWidth=Math.max(2,size*.065);ctx.fillStyle='#fff';ctx.strokeStyle='#151515';
        if(!['effect','subtitle'].includes(style)){
            if(style==='whisper')ctx.setLineDash?.([size*.2,size*.16]);
            paintTail(ctx,row);bubblePath(ctx,row);ctx.fill();ctx.stroke();ctx.setLineDash?.([]);
        }
        ctx.font=row.font;ctx.textAlign='center';ctx.textBaseline='middle';
        const outlined=['effect','subtitle'].includes(style);ctx.fillStyle=outlined?'#fff':'#111';ctx.strokeStyle='#111';ctx.lineWidth=outlined?Math.max(3,size*.13):0;
        if(row.vertical){
            row.lines.forEach((col,i)=>Array.from(col).forEach((ch,j)=>{
                const px=x+w-row.pad-row.step*(i+.5),py=y+row.pad+row.step*(j+.5);
                if(/[ー―（）「」『』【】]/u.test(ch)){ctx.save();ctx.translate(px,py);ctx.rotate(Math.PI/2);ctx.fillText(ch,0,0);ctx.restore();}
                else if(/[、。，．]/u.test(ch))ctx.fillText(ch,px+size*.2,py-size*.18);
                else ctx.fillText(ch,px,py);
            }));
        }else row.lines.forEach((line,i)=>{const px=x+w/2,py=y+row.pad+row.step*(i+.5);if(outlined)ctx.strokeText(line,px,py);ctx.fillText(line,px,py);});
        ctx.restore();
    }
}
