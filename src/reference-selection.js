const colors=['#00a6e8','#f19100','#9b61ef','#26b478'];
const clamp=n=>Math.max(0,Math.min(1,n));
export function selectionRegionsForAnalysis(regions=[],dimensions={width:1,height:1}) {
    return regions.map((region,index)=>{
        const painted=(region.strokes??[]).filter(s=>s.tool!=='erase');let bounds,loX=1,loY=1,hiX=0,hiY=0,count=0;
        for(const stroke of painted)for(const p of stroke.points){const ry=stroke.radius*dimensions.width/dimensions.height;loX=Math.min(loX,p[0]-stroke.radius);loY=Math.min(loY,p[1]-ry);hiX=Math.max(hiX,p[0]+stroke.radius);hiY=Math.max(hiY,p[1]+ry);count++;}
        if(count)bounds=[loX,loY,hiX,hiY].map(v=>Math.round(clamp(v)*1000));
        return {region:index+1,color:region.mode==='exclude'?'#ef425c':colors[index%colors.length],mode:region.mode,note:region.note,boundsHint:bounds};
    });
}
export async function referenceRegionDetails(host,blob,regions) {
    const image=await decoded(host,blob),areas=selectionRegionsForAnalysis(regions,{width:image.naturalWidth,height:image.naturalHeight}).filter(r=>r.mode!=='exclude'&&r.boundsHint);
    if(!areas.length)return;
    const columns=Math.min(3,areas.length),cell=300,canvas=host.document.createElement('canvas');canvas.width=columns*cell;canvas.height=Math.ceil(areas.length/columns)*cell;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.font='18px sans-serif';
    for(const [i,area] of areas.entries()){
        const [l,t,r,b]=area.boundsHint,w=(r-l)/1000*image.naturalWidth,h=(b-t)/1000*image.naturalHeight,pad=Math.max(w,h)*.5+Math.max(6,Math.min(image.naturalWidth,image.naturalHeight)*.015);
        const sx=Math.max(0,l/1000*image.naturalWidth-pad),sy=Math.max(0,t/1000*image.naturalHeight-pad),sw=Math.min(image.naturalWidth-sx,w+pad*2),sh=Math.min(image.naturalHeight-sy,h+pad*2),scale=Math.min((cell-16)/sw,(cell-36)/sh);
        const x=(i%columns)*cell,y=Math.floor(i/columns)*cell;ctx.fillStyle='#182d41';ctx.fillText('Region '+area.region,x+8,y+23);ctx.drawImage(image,sx,sy,sw,sh,x+(cell-sw*scale)/2,y+30,sw*scale,sh*scale);
    }return canvas.toDataURL('image/png');
}
async function decoded(host,blob){const url=host.URL.createObjectURL(blob),image=new host.Image();try{image.src=url;await image.decode();return image;}finally{host.URL.revokeObjectURL(url);}}
function drawRegions(ctx,regions,width,height) {
    for(const [index,region] of regions.entries()){
        const layer=ctx.canvas.ownerDocument.createElement('canvas');layer.width=width;layer.height=height;
        const ink=layer.getContext('2d');ink.strokeStyle=region.mode==='exclude'?'#ef425c':colors[index%colors.length];ink.fillStyle=ink.strokeStyle;ink.globalAlpha=.45;ink.lineCap=ink.lineJoin='round';
        for(const stroke of region.strokes??[]){
            ink.globalCompositeOperation=stroke.tool==='erase'?'destination-out':'source-over';ink.lineWidth=stroke.radius*width*2;
            ink.beginPath();for(const [i,p] of stroke.points.entries())i?ink.lineTo(p[0]*width,p[1]*height):ink.moveTo(p[0]*width,p[1]*height);ink.stroke();
            if(stroke.points.length===1){const p=stroke.points[0];ink.beginPath();ink.arc(p[0]*width,p[1]*height,stroke.radius*width,0,Math.PI*2);ink.fill();}
        }ctx.drawImage(layer,0,0);
    }
}
export async function referenceSelectionMap(host,blob,regions,maxSide=900) {
    const image=await decoded(host,blob),canvas=host.document.createElement('canvas'),scale=Math.min(1,maxSide/Math.max(image.naturalWidth,image.naturalHeight));
    canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
    const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const overlay=host.document.createElement('canvas');overlay.width=canvas.width;overlay.height=canvas.height;
    drawRegions(overlay.getContext('2d'),regions,canvas.width,canvas.height);ctx.drawImage(overlay,0,0);
    return canvas.toDataURL('image/png');
}
export function createReferenceSelector(host) {
    const {document}=host;let modal,active;
    function dispose(){active=undefined;modal?.close();modal?.remove();modal=undefined;}
    async function open(blob,regions,onSave,title='涂抹要借鉴的区域') {
        dispose();const token={};active=token;const image=await decoded(host,blob);if(active!==token)return;
        modal=document.createElement('dialog');modal.className='studio-library-window studio-reference-selector';
        modal.innerHTML=`<header><h2></h2><button type="button" data-close>取消</button></header>
          <div class="studio-stack studio-reference-body">
            <p class="studio-note">涂抹要借鉴的部分；浏览模式可滚动与放大查看。</p>
            <div class="studio-grid studio-grid-compact"><label>区域含义<select data-mode><option value="borrow">借用这里</option><option value="exclude">排除这里</option><option value="replace">标出要替换的人物</option></select></label><label>工具<select data-tool aria-label="工具"><option value="brush">画笔</option><option value="erase">橡皮</option><option value="pan">浏览</option></select></label></div>
            <div class="studio-row"><label class="studio-grow">画笔粗细<input data-size type="range" min="6" max="140" value="35"></label><button type="button" data-undo>撤销</button><button type="button" data-redo>重做</button><button type="button" data-out>缩小</button><button type="button" data-in>放大</button></div>
            <details class="studio-card studio-stack" data-region-settings><summary>区域说明与多区域管理</summary><div class="studio-row"><select data-region aria-label="区域"></select><button type="button" data-add>新增区域</button><button type="button" data-remove>删除区域</button><button type="button" data-clear>清空本区</button></div><label>区域用途说明<textarea data-note rows="2"></textarea></label></details>
            <div class="studio-reference-viewport"><div data-stage><canvas data-original></canvas><canvas data-overlay aria-label="涂选参考区域"></canvas></div></div><p data-status role="status"></p>
          </div><footer><button type="button" data-save class="studio-primary">保存选区 · 不生图</button></footer>`;
        modal.querySelector('h2').textContent=title;(document.getElementById?.('avs-illustration-studio')??document.body).append(modal);
        const q=s=>modal.querySelector(s),canvas=q('[data-overlay]'),original=q('[data-original]'),stage=q('[data-stage]');
        const scale=Math.min(1,1400/Math.max(image.naturalWidth,image.naturalHeight));canvas.width=original.width=Math.round(image.naturalWidth*scale);canvas.height=original.height=Math.round(image.naturalHeight*scale);
        original.getContext('2d').drawImage(image,0,0,original.width,original.height);
        let draft=structuredClone(regions?.length?regions:[{mode:'borrow',note:'',strokes:[]}]),index=0,undo=[],redo=[],stroke,pointer,zoom=1,noteEditing=false;
        const checkpoint=()=>{undo.push(structuredClone(draft));if(undo.length>60)undo.shift();redo=[];};
        const paint=()=>{const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);drawRegions(ctx,draft,canvas.width,canvas.height);};
        const render=()=>{q('[data-region]').replaceChildren(...draft.map((r,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent='区域 '+(i+1)+(r.note?' · '+r.note.slice(0,20):'');return o;}));q('[data-region]').value=String(index);q('[data-note]').value=draft[index].note;q('[data-mode]').value=draft[index].mode;paint();};
        q('[data-close]').onclick=dispose;
        q('[data-region]').onchange=()=>{index=Number(q('[data-region]').value);render();};
        q('[data-note]').oninput=()=>{if(q('[data-note]').value===draft[index].note)return;if(!noteEditing)checkpoint();noteEditing=true;draft[index].note=q('[data-note]').value;};
        q('[data-note]').onchange=()=>{noteEditing=false;render();};
        q('[data-mode]').onchange=()=>{checkpoint();draft[index].mode=q('[data-mode]').value;render();};
        q('[data-add]').onclick=()=>{if(draft.length>=24){q('[data-status]').textContent='每张图片最多 24 个参考区域。';return;}checkpoint();draft.push({mode:'borrow',note:'',strokes:[]});index=draft.length-1;render();};
        q('[data-remove]').onclick=()=>{checkpoint();draft.splice(index,1);if(!draft.length)draft.push({mode:'borrow',note:'',strokes:[]});index=Math.min(index,draft.length-1);render();};
        q('[data-clear]').onclick=()=>{checkpoint();draft[index].strokes=[];paint();};
        q('[data-undo]').onclick=()=>{if(!undo.length)return;redo.push(structuredClone(draft));draft=undo.pop();index=Math.min(index,draft.length-1);render();};
        q('[data-redo]').onclick=()=>{if(!redo.length)return;undo.push(structuredClone(draft));draft=redo.pop();index=Math.min(index,draft.length-1);render();};
        const resize=()=>{stage.style.width=Math.round(Math.min(canvas.width,Math.max(230,modal.clientWidth-35))*zoom)+'px';};
        q('[data-in]').onclick=()=>{zoom=Math.min(4,zoom*1.4);resize();};q('[data-out]').onclick=()=>{zoom=Math.max(.6,zoom/1.4);resize();};
        q('[data-tool]').onchange=()=>{canvas.style.touchAction=q('[data-tool]').value==='pan'?'auto':'none';};
        const point=e=>{const r=canvas.getBoundingClientRect();return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)];};
        canvas.onpointerdown=e=>{if(pointer!==undefined||q('[data-tool]').value==='pan')return;e.preventDefault();checkpoint();pointer=e.pointerId;canvas.setPointerCapture?.(pointer);
            stroke={tool:q('[data-tool]').value,radius:Number(q('[data-size]').value)/canvas.getBoundingClientRect().width/2,points:[point(e)]};draft[index].strokes.push(stroke);paint();};
        canvas.onpointermove=e=>{if(e.pointerId!==pointer||!stroke)return;e.preventDefault();if(stroke.points.length>=5000){q('[data-status]').textContent='这笔已达到长度上限，请松开后继续。';return;}
            const p=point(e),last=stroke.points.at(-1);if(Math.hypot(p[0]-last[0],p[1]-last[1])>.001){stroke.points.push(p);paint();}};
        for(const name of ['onpointerup','onpointercancel','onlostpointercapture'])canvas[name]=e=>{if(e.pointerId===pointer){pointer=stroke=undefined;}};
        q('[data-save]').onclick=async()=>{q('[data-save]').disabled=true;try{await onSave(structuredClone(draft.filter(r=>r.strokes.length||r.note)));dispose();}catch(error){q('[data-status]').textContent=error.message;q('[data-save]').disabled=false;}};
        modal.addEventListener('cancel',event=>{event.preventDefault();dispose();});render();modal.showModal();resize();
    }
    return {open,dispose};
}
