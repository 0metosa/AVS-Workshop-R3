import {showNaiWeights} from './illustration/nai-weight-review.js';
import {showNaiLayout} from './illustration/nai-layout-review.js';
import {priorForLayout,commitLayout,layoutReceipt} from './illustration/nai-layout-state.js';
import {showMotionReview} from './illustration/nai-motion-review.js';
import {showNaiLooks} from './illustration/nai-look-review.js';
import {registerNaiArtistRequest} from './nai-artist-policy.js';
import {comfySlots,isComfySlotBound} from './comfyui.js';

// Adapters edit the final wire fields; no model runs after user approval.
import {showFrameCheck,checkFinalPrompt} from './author330.js';
export function requestPromptFields(request) {
    const body=request.body,fields=[];
    const field=(key,label,value,write,required=false)=>fields.push({key,label,value:String(value??''),write,required});
    if(request.comfy){
        for(const slot of comfySlots(request.comfy.workflow.graph)){
            const kinds=['positive','negative'].filter(kind=>isComfySlotBound(slot,request.comfy.workflow[kind],kind));
            if(!kinds.length)continue;
            field('node:'+slot.id,'工作流 '+slot.node+' · '+slot.key,body.prompt[slot.node].inputs[slot.key],value=>{body.prompt[slot.node].inputs[slot.key]=value;},kinds.includes('positive'));
        }
    }else if(typeof body?.get==='function'){
        if(body.has('prompt'))field('positive','正向提示词',body.get('prompt'),value=>{body.set('prompt',value);request.prompt=value;},true);
        if(body.has('negative_prompt'))field('negative','负向提示词',body.get('negative_prompt'),value=>body.set('negative_prompt',value));
    }else if(body?.parameters && typeof body.input==='string'){
        const p=body.parameters;
        field('positive','全局正向提示词',body.input,value=>{body.input=value;if(typeof body.prompt==='string')body.prompt=value;if(p.v4_prompt?.caption)p.v4_prompt.caption.base_caption=value;request.prompt=value;},true);
        field('negative','全局负向提示词',p.negative_prompt,value=>{p.negative_prompt=value;if(p.v4_negative_prompt?.caption)p.v4_negative_prompt.caption.base_caption=value;});
        (p.characterPrompts??[]).forEach((role,i)=>{
            field('character:'+i,'人物 '+(i+1)+' · 正向',role.prompt,value=>{role.prompt=value;const c=p.v4_prompt?.caption?.char_captions?.[i];if(c)c.char_caption=value;});
            field('character-negative:'+i,'人物 '+(i+1)+' · 负向',role.uc,value=>{role.uc=value;const c=p.v4_negative_prompt?.caption?.char_captions?.[i];if(c)c.char_caption=value;});
        });
    }else{
        if(typeof body?.prompt==='string')field('positive','正向提示词',body.prompt,value=>{body.prompt=value;request.prompt=value;},true);
        else if(typeof body?.input==='string')field('positive','正向提示词',body.input,value=>{body.input=value;request.prompt=value;},true);
        else {
            const textParts=[];
            for(const row of body?.contents??[])for(const part of row.parts??[])if(typeof part.text==='string')textParts.push(part);
            if(Array.isArray(body?.input))for(const part of body.input)if(typeof part.text==='string')textParts.push(part);
            for(const row of body?.input?.messages??[])for(const part of row.content??[])if(typeof part.text==='string')textParts.push(part);
            textParts.forEach((part,i)=>field('text:'+i,'发送文本 '+(i+1),part.text,value=>{part.text=value;request.prompt=textParts.map(p=>p.text).join('\n');},i===0));
        }
        if(typeof body?.negative_prompt==='string')field('negative','负向提示词',body.negative_prompt,value=>{body.negative_prompt=value;});
        else if(typeof body?.parameters?.negative_prompt==='string')field('negative','负向提示词',body.parameters.negative_prompt,value=>{body.parameters.negative_prompt=value;});
    }
    if(!fields.length)throw Error('本线路没有可审阅的提示词字段，本轮未提交生图。');
    return fields;
}
// Keep an explicitly edited field when the new shot did not change it.
// A literal prefix/suffix can surround the new compiled text. An edit
// inside a changed field needs a human decision; never splice by guess.
export function revisionInputs(request,prior){
    prior=priorForLayout(request,prior,true);
    const values={},conflicts=[];
    for(const field of requestPromptFields(request)){
        const previous=prior?.fields?.[field.key];
        if(typeof previous!=='string'||previous===field.value)continue;
        if(!prior.originals){conflicts.push([field.label,previous]);continue;}
        if(!Object.hasOwn(prior.originals,field.key))continue;
        const original=prior.originals[field.key];
        if(original===field.value){values[field.key]=previous;continue;}
        const at=original?previous.indexOf(original):-1;
        if(at>=0 && previous.lastIndexOf(original)===at && !field.key.startsWith('character')){
            values[field.key]=previous.slice(0,at)+field.value+previous.slice(at+original.length);
        }else conflicts.push([field.label,previous]);
    }
    return {values,conflicts};
}

export function applyReviewedPrompts(request,values,connection,style,prior){
    if(prior)priorForLayout(request,prior);
    const fields=requestPromptFields(request);
    for(const f of fields){if(!Object.hasOwn(values,f.key))continue;const value=String(values[f.key]);if(f.required&&!value.trim())throw Error(f.label+'不能为空。');if(value.length>250000)throw Error(f.label+'过长，请整理后确认。');}
    for(const f of fields)if(Object.hasOwn(values,f.key))f.write(String(values[f.key]));
    if(request.comfy){for(const kind of ['positive','negative'])request.comfy[kind]=[...new Set(comfySlots(request.comfy.workflow.graph).filter(s=>isComfySlotBound(s,request.comfy.workflow[kind],kind)).map(s=>request.body.prompt[s.node].inputs[s.key]))].join('\n');request.prompt=request.comfy.positive;}
    if(request.comfy&&connection?.avsMode==='author')checkFinalPrompt(connection,request,values);
    // Explicit user edits create a new, native-caption-consistent receipt.
    registerNaiArtistRequest(connection,request,style?.artist??connection.artistString);
    const sent=Object.fromEntries(requestPromptFields(request).map(f=>[f.key,f.value]));
    const originals={};
    for(const f of fields){
        const original=request.promptReview?.originals?.[f.key]??f.value;
        if(original!==sent[f.key])originals[f.key]=original;
    }
    request.promptReview={version:1,confirmedAt:Date.now(),fields:sent,originals,...(request.naiLayout?{layout:layoutReceipt(request.naiLayout)}:{})};
    return request;
}
export function requestPromptSummary(request){return requestPromptFields(request).map(f=>f.label+'\n'+f.value).join('\n\n');}
export function requestParameterSummary(request){
    const body=request.body,p=body?.parameters;if(p&&typeof body.input==='string')return '画幅 '+p.width+'×'+p.height+' · '+p.steps+' 步 · '+p.sampler+' · 引导 '+p.scale+' · 种子 '+p.seed;
    if(request.comfy){
        const k=Object.values(body.prompt).find(n=>n.class_type==='KSampler')?.inputs;
        const size=body.prompt[k?.latent_image?.[0]]?.inputs;
        return '工作流 · '+request.model+(Number.isInteger(size?.width)&&Number.isInteger(size?.height)?' · '+size.width+'×'+size.height:'')+' · 种子 '+(request.comfy.seed??'由工作流决定')+
            (k?.sampler_name==='dpmpp_2m'?' · DPM++ 2M':k?.sampler_name==='euler'?' · Euler':'')+
            (k&&Number.isFinite(k.steps)&&Number.isFinite(k.cfg)?' · '+k.steps+' 步 · CFG '+k.cfg:'');
    }
    const size=typeof body?.get==='function'?body.get('size'):body?.size??body?.aspect_ratio;
    return size?'画幅：'+size:'画幅：按当前模型配置';
}
async function digest(host,data){if(host.crypto?.subtle)return[...new Uint8Array(await host.crypto.subtle.digest('SHA-256',data))].map(n=>n.toString(16).padStart(2,'0')).join('');let a=2166136261,b=2246822519;for(const v of new Uint8Array(data)){a=Math.imul(a^v,16777619);b=Math.imul(b^v,3266489917);}return data.byteLength+':'+(a>>>0).toString(16)+':'+(b>>>0).toString(16);}
async function signature(host,request){
    const body=request.body;let value;
    if(typeof body?.entries==='function'){
        value=await Promise.all([...body.entries()].map(async([key,item])=>[key,typeof item==='string'?item:{type:item.type,size:item.size,hash:await digest(host,await item.arrayBuffer())} ]));
    }else value=body;
    const data=new TextEncoder().encode(JSON.stringify([request.path,request.model,value]));
    return digest(host,data);
}
export function createPromptReview(host,lastTap=()=>undefined){
    const {document}=host,approvals=new WeakMap(),drafts=new Map();let active,dialog;
    // The second tap of a double click can hit the now exposed Cancel button.
    // Limit interception to this workshop, one matching pointer position and a short window.
    let removeGuard;
    function shield(event){
        removeGuard?.();
        if(!event?.detail||!Number.isFinite(event.clientX)||!document.addEventListener)return;
        const block=e=>{
            if(!e.detail||Math.hypot(e.clientX-event.clientX,e.clientY-event.clientY)>18)return;
            if(!e.target?.closest?.('#avs-illustration-studio, .studio-prompt-review'))return;
            e.preventDefault();e.stopImmediatePropagation();
        };
        const release=()=>{document.removeEventListener('click',block,true);clearTimeout(timer);removeGuard=undefined;};
        const timer=setTimeout(release,360);
        removeGuard=release;
        document.addEventListener('click',block,true);
    }
    const cancelled=()=>Object.assign(new Error('提示词草稿已保留，未提交生图。'),{code:'PROMPT_REVIEW_CANCELLED'});
    function ensure(){
        if(dialog)return;dialog=document.createElement('dialog');dialog.className='studio-prompt-review';dialog.setAttribute('aria-label','出图前提示词审阅');
        dialog.innerHTML='<header><div><h2 data-review-title>确认生图提示词</h2><p>编辑下方实际发送文本，确认后开始生图。</p></div><button type="button" data-review-back aria-label="返回修改">×</button></header><div class="studio-review-scroll" data-review-content></div><p class="studio-review-error" data-review-error role="status"></p><footer><button type="button" data-review-cancel>返回修改 · 保留草稿</button><button type="button" class="studio-primary" data-review-confirm>确认并生成</button></footer>';
        document.body.append(dialog);dialog.querySelector('[data-review-back]').onclick=dialog.querySelector('[data-review-cancel]').onclick=e=>{shield(e);active?.finish(false);};
        dialog.addEventListener('click',event=>{
            const tap=lastTap();
            if(!event.detail||!event.target?.closest?.('button'))return;
            if(event.detail>1||tap&&event.timeStamp-tap.when<420&&Math.hypot(tap.x-event.clientX,tap.y-event.clientY)<18){
                event.preventDefault();event.stopImmediatePropagation();
            }
        },true);
        dialog.addEventListener('input',event=>{
            const message=dialog.querySelector('[data-review-error]');
            if((event.target?.dataset?.reviewField||event.target?.dataset?.weight==='allow')&&message.textContent.includes('个 T5。'))message.textContent='';
        });
        dialog.addEventListener('cancel',event=>{event.preventDefault();active?.finish(false);});
        dialog.querySelector('[data-review-confirm]').onclick=async event=>{
            const current=active;if(!current||current.submitting)return;current.submitting=true;
            const confirm=dialog.querySelector('[data-review-confirm]');confirm.disabled=true;
            try{
                current.signal?.throwIfAborted();if(!current.valid())throw Error('角色、正文或设置已改变，请重新编写并审阅。');
                for(const row of current.rows)if(row.accept&&!row.accept.checked){
                    row.accept.focus();throw Error('请先核对未自动合并的原文。');
                }
                const counters=current.rows.map(row=>row.weights?.ready).filter(Boolean);
                if(counters.length)await Promise.all(counters);
                if(active!==current)return;
                current.signal?.throwIfAborted();
                if(!current.valid())throw Error('角色、正文或设置已改变，请重新编写并审阅。');
                for(const row of current.rows)row.weights?.check();
                // Validate every field before applying any batch member.
                for(const row of current.rows)for(const f of row.fields)if(f.required&&!row.inputs[f.key].value.trim())throw Error(f.label+'不能为空。');
                const prepared=current.rows.map(row=>({row,layout:row.layout?.get(),
                    values:Object.fromEntries(row.fields.map(f=>[f.key,row.weights?.text(f.key,f.value,row.inputs[f.key].value)??row.inputs[f.key].value]))}));
                for(const {row,values} of prepared)for(const f of row.fields)if(values[f.key].length>250000)throw Error(f.label+'过长，请整理后确认。');
                for(const {row,values,layout} of prepared){
                    const {request,connection,style}=row.entry;
                    if(row.entry.trial&&row.fields.some(f=>values[f.key]!==f.value))throw Error('测试内容已变化，请取消后重新审阅。');
                    applyReviewedPrompts(request,values,connection,style);
                    if(layout)commitLayout(request,layout,layout.mode==='legacy');
                    approvals.set(request,await signature(host,request));
                }
                current.signal?.throwIfAborted();if(!current.valid())throw Error('审阅期间来源已改变，未提交生图。');shield(event);current.finish(true);
            }catch(error){dialog.querySelector('[data-review-error]').textContent=error.message;}
            finally{current.submitting=false;confirm.disabled=false;}
        };
    }
    async function approved(request){return approvals.has(request)&&approvals.get(request)===await signature(host,request);}
    async function open(entries,{signal,scope,title='审阅并确认生图',valid=()=>true}={}){
        if(active)throw Error('已有提示词正在审阅。');signal?.throwIfAborted();if(!valid())throw Error('创作来源已改变。');ensure();
        const content=dialog.querySelector('[data-review-content]');content.replaceChildren();dialog.querySelector('[data-review-title]').textContent=title;dialog.querySelector('[data-review-error]').textContent='';
        const swap=entries.length===1&&entries[0].swap;
        dialog.classList.toggle('avs-swap-review',!!swap);
        dialog.querySelector('[data-review-confirm]').textContent=swap?'确认生成 1 张':'确认并生成';
        dialog.querySelector('header p').textContent=swap?'可修改下方提示词。取消后仅在本页保留修改。':'编辑下方实际发送文本，确认后开始生图。';
        dialog.querySelector('[data-review-cancel]').textContent=swap?'取消并留稿':'返回修改 · 保留草稿';
        const trial=entries.every(entry=>entry.trial);
        if(trial){
            dialog.querySelector('[data-review-confirm]').textContent='确认生成 '+entries.length+' 张';
            dialog.querySelector('header p').textContent='已锁定这组提示词和种子。确认后逐张提交，可能计费。';
            dialog.querySelector('[data-review-cancel]').textContent='取消实测';
        }
        const rows=entries.map((entry,index)=>{
            let accept;
            const card=document.createElement('details');card.open=index===0;const summary=document.createElement('summary');summary.textContent=entry.label||'第 '+(index+1)+' 张 · '+entry.request.model;card.append(summary);
            const note=document.createElement('p');note.className='studio-note';note.textContent='模型：'+entry.request.model+' · '+(entry.request.styleImage?'发送画风原图':'画风采用文字或当前工作流')+' · 人物原图 '+(entry.request.referenceUsage?.characters??0)+' 张'+(entry.style?.artist?' · 画师串：'+(entry.style.name||entry.style.artist.name||'已选画师串'):'')+(entry.note?'\n'+entry.note:'')+'\n'+requestParameterSummary(entry.request);card.append(note);
            if(entry.trial){
                const p=entry.request.body.parameters;
                const names=entry.request.naiLayout?.rows.map((r,i)=>'人物 '+(i+1)+' '+(r.name||'')+
                    (p.use_coords?' ('+r.x+', '+r.y+')':'')).join('  ·  ');
                note.textContent=entry.request.model+' · '+(entry.style?.artist?.name||'当前画师串')+'\n'+entry.note+'\n'+requestParameterSummary(entry.request)+
                    (names?'\n'+names:'');
            }
            if(entry.swap){
                const count=entry.request.referenceUsage?.characters??0;
                note.textContent=entry.request.model+' · '+requestParameterSummary(entry.request)+(count?' · 人物附图 '+count+' 张':' · 不附人物图')+
                    (entry.note?'\n'+entry.note:'');
                summary.textContent='实际发送内容';
            }
            if(entry.conflicts?.length){
                const tip=document.createElement('p');tip.className='studio-note';
                tip.textContent='以下旧提示词与新内容有冲突，未自动合并。请对照后在下方修改。';
                card.append(tip);
                for(const [name,prior] of entry.conflicts){
                    const old=document.createElement('details'),label=document.createElement('summary'),body=document.createElement('p');
                    label.textContent='查看原图的'+name;body.className='studio-note';body.textContent=prior;
                    old.append(label,body);card.append(old);
                }
                if(entry.swap){
                    const label=document.createElement('label');label.className='avs-swap-check';
                    accept=document.createElement('input');accept.type='checkbox';accept.dataset.swapCheck='';
                    label.append(accept,'我已核对未合并的文字，以本页内容为准');
                    card.append(label);
                }
            }
            const fields=requestPromptFields(entry.request),inputs={},draftKey=JSON.stringify([scope,entry.reviewKey,entry.note,entry.label,entry.request.model,layoutReceipt(entry.request.naiLayout),entry.request.naiLooks?.map(p=>[p?.id,p?.floor,p?.swipe,p?.wardrobe]),fields.map(f=>[f.key,f.value])]);
            for(const f of fields){const label=document.createElement('label'),input=document.createElement('textarea');label.textContent=f.label;input.rows=f.required?8:3;input.readOnly=!!entry.trial;input.value=entry.trial?f.value:drafts.get(draftKey)?.[f.key]??f.value;input.dataset.reviewField=f.key;input.setAttribute('aria-label',(entry.label||'第 '+(index+1)+' 张')+' '+f.label);label.append(input);card.append(label);inputs[f.key]=input;}
            showFrameCheck(card,entry,fields,inputs);
            const weights=showNaiWeights(card,entry,inputs);
            if(entry.trial){
                content.append(card);
                return {entry,fields,inputs,draftKey,weights};
            }
            showNaiLooks(card,entry.request,inputs);
            showMotionReview(card,entry.request,inputs);
            const layout=showNaiLayout(card,entry.request,inputs,drafts.get(draftKey)?.layout);
            content.append(card);return{entry,fields,inputs,draftKey,accept,layout,weights};
        });
        const count=document.createElement('p');count.className='studio-note';count.textContent='本次确认 '+entries.length+' 个出图请求。'+(title.includes('漫画')?'漫画文字由排字图层呈现；此处编辑画面提示词。':'');content.prepend(count);
        if(swap){
            count.className='avs-swap-transition';
            count.textContent=(swap.floor==null?'手写插画':'第 '+swap.floor+' 楼')+' · 另存新版';
            const change=document.createElement('strong');
            change.textContent=swap.from+'  →  '+swap.to;count.prepend(change);
        }
        content.scrollTop=0;
        return new Promise((resolve,reject)=>{
            const stop=()=>active?.finish(false,signal?.reason);const current={rows,signal,valid,finish(ok,reason){if(active!==current)return;signal?.removeEventListener('abort',stop);for(const row of current.rows){
                row.weights?.dispose();
                if(row.entry.trial)continue;
                if(ok)drafts.delete(row.draftKey);
                else drafts.set(row.draftKey,{...Object.fromEntries(Object.entries(row.inputs).map(([key,node])=>[key,node.value])),layout:row.layout?.draft()});
            }while(drafts.size>30)drafts.delete(drafts.keys().next().value);active=undefined;dialog.close();ok?resolve(entries):reject(reason instanceof Error?reason:trial?Object.assign(Error('已取消实测，未提交生图。'),{code:'PROMPT_REVIEW_CANCELLED'}):cancelled());}};active=current;signal?.addEventListener('abort',stop,{once:true});dialog.showModal();
        });
    }
    return{open,approved,cancelStyle(){if(active?.rows.some(row=>row.entry.swap))active.finish(false);},dispose(){removeGuard?.();active?.finish(false);dialog?.remove();dialog=undefined;}};
}
