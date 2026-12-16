// Coordinates belong to the fitted source art, never to the CSS display or
// to the white page around it. All edits use the same local save callback.
const clamp=n=>Math.round(Math.min(1000,Math.max(0,n)));
export function letterPosition(art,p) {
    if(!(art?.width>0&&art.height>0)||![p?.x,p?.y].every(Number.isFinite))return;
    return [clamp((p.x-art.x)/art.width*1000),clamp((p.y-art.y)/art.height*1000)];
}
export function parseLetterPoint(raw){
    if(!raw.trim())return undefined;
    const pair=raw.trim().split(/\s*[,，]\s*|\s+/u);
    if(pair.length!==2||!pair.every(s=>s!==''&&Number.isFinite(Number(s))&&Number(s)>=0&&Number(s)<=1000))
        throw Error('请填两个 0 到 1000 之间的数字，如 120,250。留空可取消定位。');
    return pair.map(Number);
}
const contains=(r,p)=>p.x>=r.x&&p.x<=r.x+r.width&&p.y>=r.y&&p.y<=r.y+r.height;
const directions={left:[-1,0,'左'],up:[0,-1,'上'],down:[0,1,'下'],right:[1,0,'右']};
export function createLetterControls({document,field,busy,status,session,active,edit,select,repaint}){
    const views=new WeakMap();
    let gesture,placing;
    const live=(target,id,index)=>active(target)&&!busy()&&target.record?.panels.find(p=>p.id===id)?.letters[index];
    const current=(target,id)=>target===session()&&target.panel===id;
    function clearPlacing(){
        if(placing)placing.locate.textContent='点图定位这条文字';
        placing=undefined;
    }
    function move(target,id,index,position){
        const letter=live(target,id,index);
        if(!letter||!position)return;
        clearPlacing();
        return edit(target,id,index,{position,...(letter.anchor==='margin'?{anchor:'auto'}:{})});
    }
    function mount({target,panel,index,entry,advanced,anchor}){
        const id=panel.id;
        const state={anchor,id};
        if(!index)views.set(target,[]);
        views.get(target).push(state);
        const note=document.createElement('p');note.className='studio-note';note.setAttribute('role','status');state.note=note;
        for(const [key,title] of [['position','文字左上坐标 x,y（0—1000，留空自动）'],['target','尾线／声源坐标 x,y（0—1000，留空识别）']]){
            const label=document.createElement('label'),control=document.createElement('input');label.textContent=title;
            control.value=entry[key]?.join(',')??'';control.disabled=busy();control.dataset.lock='';control.dataset.avsLetter=key;
            state[key]=control;
            control.onchange=()=>{
                const letter=live(target,id,index);if(!letter||!current(target,id))return;
                try{
                    const parts=parseLetterPoint(control.value);
                    if(key==='position'&&parts)return move(target,id,index,parts);
                    return edit(target,id,index,{[key]:parts});
                }catch(error){control.value=letter[key]?.join(',')??'';status(error.message,'warning');}
            };
            label.append(control);advanced.append(label);
        }
        const arrows=document.createElement('div');arrows.className='avs-comic-nudge';
        const make=(label,click)=>{
            const button=document.createElement('button');button.type='button';button.textContent=label;
            button.disabled=busy();button.dataset.lock='';button.onclick=click;return button;
        };
        for(const [key,[dx,dy,name]] of Object.entries(directions)){
            const button=make(name,async()=>{
                await target.write;
                const letter=live(target,id,index);if(!letter||!current(target,id))return;
                const start=(target.paintRecord===target.record&&state.actual)||letter.position||[100,100];
                return move(target,id,index,[clamp(start[0]+dx*10),clamp(start[1]+dy*10)]);
            });
            button.dataset.avsNudge=key;button.setAttribute('aria-label','文字 '+(index+1)+' 向'+name+'微调');arrows.append(button);
        }
        const hint=document.createElement('span');hint.className='studio-note';hint.textContent='每次移动画面宽或高的 1%。格外文字首次移动时从画内左上方开始。';
        const locate=make('点图定位这条文字',()=>{
            if(!live(target,id,index)||!current(target,id))return;
            const cancel=placing?.locate===locate;clearPlacing();if(cancel)return;
            placing={target,id,index,locate,page:target.page};locate.textContent='取消点图定位';
            field('comicCanvas').scrollIntoView?.({block:'center',behavior:'instant'});
            status('请点这格画面内的文字左上角。位置只在本机调整。');
        });
        const reset=make('恢复自动定位',()=>{
            if(!live(target,id,index)||!current(target,id))return;
            clearPlacing();return edit(target,id,index,{position:undefined,target:undefined,anchor:'auto'});
        });
        advanced.append(note,hint,arrows,locate,reset);
    }
    function refresh(target){
        const id=target.panel;
        if(placing&&(placing.target!==target||placing.id!==id||placing.page!==target.page||!placing.locate.isConnected))clearPlacing();
        for(const [index,state] of (views.get(target)??[]).entries()){
            if(state.id!==id)continue;
            const letter=target.record.panels.find(p=>p.id===id)?.letters[index];if(!letter)continue;
            const hit=target.hitMap?.find(h=>h.panelId===id),row=hit?.rows.find(r=>r.entryIndex===index);
            state.actual=row&&!row.margin?letterPosition(hit.art,row):undefined;
            if(state.anchor&&document.activeElement!==state.anchor)state.anchor.value=letter.anchor;
            for(const key of ['position','target'])if(document.activeElement!==state[key])state[key].value=letter[key]?.join(',')??'';
            state.note.textContent=(state.actual?'实际位置 '+state.actual.join(', '):row?.margin?'放在格外留白':'')+(row?.warning?' · '+row.warning:'');
        }
    }
    function bind(){
        const canvas=field('comicCanvas');
        const location=event=>{
            const r=canvas.getBoundingClientRect();
            // Subtract the CSS border before mapping to canvas pixels.
            return {x:(event.clientX-r.left-(canvas.clientLeft||0))*canvas.width/(canvas.clientWidth||r.width),
                y:(event.clientY-r.top-(canvas.clientTop||0))*canvas.height/(canvas.clientHeight||r.height)};
        };
        canvas.addEventListener?.('pointerdown',event=>{
            const target=session();
            if(gesture||event.isPrimary===false||event.button>0||!target?.record||!active(target)||busy()||target.paintRecord!==target.record||target.paintPage!==target.page)return;
            const start=location(event),hit=target.hitMap?.find(h=>contains(h.frame,start));if(!hit)return;
            const selected=placing?.target===target&&placing.page===target.page&&placing.id===target.panel&&placing.locate.isConnected?placing:null;
            const row=!selected&&field('comicLetterDrag')?.checked&&[...hit.rows].reverse().find(r=>!r.margin&&Number.isInteger(r.entryIndex)&&contains(r.bounds??r,start));
            gesture={target,hit,row,start,pointer:event.pointerId,record:target.record,page:target.page,selected};
            canvas.setPointerCapture?.(event.pointerId);
            if(row){
                event.preventDefault();
                const preview=document.createElement('canvas');preview.width=canvas.width;preview.height=canvas.height;
                preview.getContext('2d').drawImage(canvas,0,0);gesture.preview=preview;
            }
        });
        const valid=d=>d.target===session()&&active(d.target)&&d.page===d.target.page&&d.record===d.target.record&&!busy();
        canvas.addEventListener?.('pointermove',event=>{
            if(!gesture?.row||event.pointerId!==gesture.pointer||!valid(gesture))return;
            const d=gesture;event.preventDefault();
            const p=location(event),ctx=canvas.getContext('2d'),r=d.row.bounds??d.row;
            ctx.drawImage(d.preview,0,0);ctx.save();ctx.strokeStyle='#0796dc';ctx.lineWidth=4;ctx.setLineDash?.([10,6]);
            ctx.strokeRect(r.x+p.x-d.start.x,r.y+p.y-d.start.y,r.width,r.height);ctx.restore();
        });
        canvas.addEventListener?.('pointerup',event=>{
            if(!gesture||event.pointerId!==gesture.pointer)return;
            const d=gesture;gesture=undefined;
            if(!valid(d)){if(d.preview&&active(d.target))void repaint(d.target);return;}
            const p=location(event),{target,hit,selected,row}=d;
            if(row){
                canvas.getContext('2d').drawImage(d.preview,0,0);
                if(Math.hypot(p.x-d.start.x,p.y-d.start.y)<1)return;
                void move(target,hit.panelId,row.entryIndex,letterPosition(hit.art,{x:row.x+p.x-d.start.x,y:row.y+p.y-d.start.y}));
                return;
            }
            if(!contains(hit.frame,p))return;
            if(selected){
                if(placing!==selected||selected.id!==hit.panelId||!contains(hit.art,p)){status('请点这条文字所属画格的画面内。','warning');return;}
                void move(target,hit.panelId,selected.index,letterPosition(hit.art,p));
            }else select(target,hit.panelId);
        });
        const cancel=event=>{
            if(gesture&&event.pointerId===gesture.pointer){
                const d=gesture;gesture=undefined;if(d.preview&&active(d.target))void repaint(d.target);
            }
        };
        canvas.addEventListener?.('pointercancel',cancel);canvas.addEventListener?.('lostpointercapture',cancel);
        const check=field('comicLetterDrag');
        if(check)check.onchange=()=>{canvas.style.touchAction=check.checked?'none':'pan-y';};
    }
    return {mount,refresh,bind,clear(){gesture=undefined;clearPlacing();}};
}
