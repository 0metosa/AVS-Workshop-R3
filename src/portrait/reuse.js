import {fingerprintReference,REFERENCE_IMAGE_MAX_BYTES} from '../reference-image.js';
import {historyMetadata} from '../library.js';
import {portraitDesign,PORTRAIT_REFERENCE_TYPES,PORTRAIT_COMPOSITIONS} from '../portrait-project.js';

const COMPOSITIONS=Object.fromEntries(Object.entries(PORTRAIT_COMPOSITIONS).map(([key,value])=>[key,value.label]));
const ASPECTS={portrait:'竖向',landscape:'横向',square:'正方形'};
const TECHNIQUES={line:'线条',color:'色彩',light:'光影',rendering:'质感',composition:'层次'};

export async function portraitOwner(host,t,card){
    if(!t?.scope||!t.id||!card||!host.crypto?.subtle)return '';
    const data=JSON.stringify(['avs-poster-owner-v1',t.scope,card,t.id]);
    return Array.from(new Uint8Array(await host.crypto.subtle.digest('SHA-256',new TextEncoder().encode(data))),
        n=>n.toString(16).padStart(2,'0')).join('');
}

// Free-form descriptions can mention names, clothes, held objects or an old
// scene even inside a field labelled "lighting". Only bounded enums may cross.
export function sharingMode(saved,t,owner){
    if(!saved?.draft?.design)throw Error('方案已失效，当前草稿已保留。');
    return !!owner&&owner===saved.portraitOwner&&saved.sourceCharacterId===t.id?'same':'composition';
}
export function transferLayout(design,source,includeAspect){
    const next=portraitDesign(design);
    if(Object.hasOwn(COMPOSITIONS,source.composition)){
        next.composition=source.composition;
        next.compositionMode='manual';
    }else if(!includeAspect)throw Error('旧模板没有独立构图，只有画面方向可用。');
    if(includeAspect){
        if(!Object.hasOwn(ASPECTS,source.aspect))throw Error('模板缺少有效画面方向。');
        next.aspect=source.aspect;next.aspectMode='manual';
    }
    return next;
}
export function resetPortraitDraft(draft,design,revision){
    const refs=structuredClone(draft.references??[]);
    for(const ref of refs)delete ref.analysis;
    const loan=portraitText(draft.styleLoan);
    return {design,references:refs,revision,analysisDirty:true,planEdits:{},
        ...(loan?{styleLoan:loan}:{})};
}
export function portraitText(source){
    if(!source||source.artist)return;
    const traits={};
    for(const k of Object.keys(TECHNIQUES)){
        const value=source[k];
        if(typeof value==='string'&&value.trim()&&value.length<=2000&&!/https?:\/\/|Bearer\s|sk-[a-z0-9_-]{8,}/i.test(value))traits[k]=value;
    }
    if(!Object.keys(traits).length)return;
    return {...traits,reference:true,name:'作品画风文字'};
}
export function describePortraitText(style){
    return Object.entries(TECHNIQUES).filter(([k])=>style?.[k]).map(([k,title])=>title+' · '+style[k]).join('\n');
}
export function checkPortraitWork(row,id,scope,card){
    if(!row||!id||row.id!==id||!scope||row.scope&&row.scope!==scope||historyMetadata(row).scope!==scope||
        row.poster?.scope&&row.poster.scope!==scope||row.cardKey&&row.cardKey!==card)
        throw Error('作品或聊天已变化，请切回原聊天后重新选择。');
    if(!row.blob?.size)throw Error('本机原图已丢失或为空，未加入海报。');
}
export async function checkPortraitPixels(host,blob,expected){
    if(!blob?.size||blob.size>REFERENCE_IMAGE_MAX_BYTES)throw Error('原图为空或超过 16 MiB。');
    const b=new Uint8Array(await blob.slice(0,48).arrayBuffer());
    const chars=new TextDecoder('ascii').decode(b);
    const type=[137,80,78,71,13,10,26,10].every((n,i)=>b[i]===n)?'image/png':
        b[0]===255&&b[1]===216&&b[2]===255?'image/jpeg':
        chars.startsWith('RIFF')&&chars.slice(8,12)==='WEBP'?'image/webp':
        chars.slice(4,8)==='ftyp'&&/avi[fs]/.test(chars.slice(8))?'image/avif':'';
    if(!type||blob.type!==type)throw Error('实际图片格式与文件类型不符，请使用 PNG、JPEG、WebP 或 AVIF。');
    const hash=await fingerprintReference(blob,host.crypto,expected);
    if(!hash)throw Error('当前浏览器无法校验图片，请使用本机回环或安全连接。');
    let image;
    try{image=await host.createImageBitmap(blob);}catch{throw Error('原图无法解码，请检查图片是否完整。');}
    try{
        const {width,height}=image;
        if(!width||!height||width>8192||height>8192||width*height>32_000_000)throw Error('原图过大，单边最多 8192 像素，总计最多 3200 万像素。');
        return {hash,width,height};
    }finally{image.close();}
}
export function addPortraitReference(t,value,id){
    const {blob,hash,type,workId,fileName,include,exclude}=value;
    if(!Object.hasOwn(PORTRAIT_REFERENCE_TYPES,type))throw Error('请选择图片用途。');
    if(t.draft.references.length>=24)throw Error('本次最多使用 24 项参考。');
    if(t.draft.references.some(r=>r.assetId===hash&&r.type===type))throw Error('这张图已加入此用途，修改原有参考即可。');
    const total=[...t.assets.values()].reduce((n,b)=>n+b.size,0)+(t.assets.has(hash)?0:blob.size);
    if(total>96*1024*1024)throw Error('本次海报参考原图合计超过了 96 MiB。');
    t.assets.set(hash,blob);
    t.draft.references.push({id,assetId:hash,type,fileName,bytes:blob.size,include,exclude,regions:[],...(workId?{workId}:{})});
}

export function referenceSourceMarkup(){
    return `<div class="studio-row avs-portrait-pick">
        <button type="button" data-field="portraitGalleryOpen" data-lock>从作品库选图</button>
        <label class="studio-file-button">从设备选图<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" data-field="portraitFileOpen" data-lock></label>
    </div>
    <p class="studio-note">先选图，再指定借画风、姿势、衣服等用途。加入草稿不会发送图片。</p>
    <div class="studio-card" data-field="portraitLoanPanel" hidden>
        <p class="studio-note" data-field="portraitLoanNote"></p>
        <button type="button" data-field="portraitLoanRemove" data-lock>移除借用画风</button>
    </div>`;
}

export function createPortraitReuse({host,field,library,cardKey,active,isCurrent,changed,paintReferences,uniqueId,status}){
    const doc=host.document;
    let current;
    function close(){
        if(!current)return;
        current.close();
    }
    function modal(t,label,kind){
        close();
        const root=doc.createElement('dialog'),urls=new Set(),rev=t.draft.revision,card=cardKey();
        root.className='studio-prompt-review avs-portrait-pick-dialog';
        root.setAttribute('aria-label',label);root.setAttribute('data-portrait-'+kind,'');
        const node=(parent,tag,text,attr)=>{
            const el=doc.createElement(tag);
            if(text!=null)el.textContent=text;
            if(attr)el.setAttribute('data-'+attr,'');
            if(tag==='button')el.type='button';
            parent.append(el);return el;
        };
        const top=node(root,'header'),heading=node(top,'h2',label);
        const exit=node(top,'button','×');exit.setAttribute('aria-label','关闭');
        const body=node(root,'div');body.className='studio-review-scroll';
        const error=node(root,'p',null,'portrait-problem');error.className='studio-review-error';error.setAttribute('role','alert');error.hidden=true;
        const foot=node(root,'footer'),cancel=node(foot,'button','取消','reference-cancel');
        const submit=node(foot,'button',kind==='reuse'?'采用构图':'加入海报',kind==='reuse'?'reuse-apply':'reference-add');
        submit.className='studio-primary';submit.hidden=true;
        const release=()=>{for(const u of urls)host.URL.revokeObjectURL(u);urls.clear();};
        const check=()=>{
            if(current!==m||!isCurrent(t)||t.draft.revision!==rev||card!==cardKey())throw Error('角色、聊天或草稿已变化，未替换当前设计。');
        };
        const reset=()=>{release();error.hidden=true;body.replaceChildren();submit.hidden=true;submit.onclick=null;body.scrollTop=0;};
        const attempt=fn=>async()=>{
            if(m.running||current!==m)return;
            m.running=true;submit.disabled=true;error.hidden=true;
            try{check();await fn();}
            catch(e){if(current===m){error.textContent=e.message;error.hidden=false;}}
            finally{m.running=false;submit.disabled=false;}
        };
        const m={root,node,body,heading,submit,attempt,check,reset,
            image(parent,blob,name){
                const img=node(parent,'img'),url=host.URL.createObjectURL(blob);urls.add(url);
                img.alt=name;img.src=url;img.decoding='async';return img;
            },
            close(){
                if(current!==m)return;
                current=undefined;release();root.close();root.remove();m.resolve?.(null);
            }};
        current=m;cancel.onclick=exit.onclick=m.close;root.oncancel=e=>{e.preventDefault();m.close();};
        doc.body.append(root);
        try{root.showModal();}catch(e){m.close();throw e;}
        return m;
    }
    function chooseLayout(t,saved){
        const d=saved.draft.design,composition=Object.hasOwn(COMPOSITIONS,d.composition)?COMPOSITIONS[d.composition]:'';
        const aspect=Object.hasOwn(ASPECTS,d.aspect)?ASPECTS[d.aspect]:'';
        if(!composition&&!aspect)throw Error('旧模板没有可独立沿用的构图或方向。');
        const m=modal(t,'只借用构图','reuse');
        m.node(m.body,'p','方案来自其他角色、聊天或旧版本。仅采用下列选择，保留当前人物自己的要求、衣物和参考。');
        m.node(m.body,'p','不会载入原人物的文字、套装、道具、图像、提示词或画风。请重新编写并审阅。');
        m.node(m.body,'strong',composition?'构图 · '+composition:'旧模板未单独记录构图');
        const tag=m.node(m.body,'label'),check=m.node(tag,'input',null,'reuse-aspect');
        check.type='checkbox';check.checked=!!aspect;check.disabled=!composition||!aspect;
        m.node(tag,'span',aspect?'同时采用画面方向 · '+aspect:'沿用当前方向');
        m.submit.hidden=false;
        return new Promise(resolve=>{
            m.resolve=resolve;
            m.submit.onclick=m.attempt(()=>{resolve({includeAspect:check.checked});m.close();});
        });
    }
    function paintLoan(t){
        const style=portraitText(t?.draft?.styleLoan);
        field('portraitLoanPanel').hidden=!style;
        field('portraitLoanNote').textContent=style?'本次借用画风，仅使用文字。\n'+describePortraitText(style):'';
    }
    function open(file){
        const t=active();
        if(!isCurrent(t))throw Error('请先选择已录入的角色。');
        const m=modal(t,file?'选择参考用途':'从当前聊天选图','source');
        const {node,body,submit,check,attempt}=m;
        async function preview(row,offset){
            const id=row?.id;
            if(!file)checkPortraitWork(row,id,t.scope,cardKey());
            const blob=file||row.blob,info=await checkPortraitPixels(host,blob);
            check();m.reset();
            m.heading.textContent='选择参考用途';
            const name=file?file.name:'作品 '+id.slice(-8);
            m.image(body,blob,name);
            node(body,'p',name+' · '+info.width+' × '+info.height+' · '+Math.ceil(blob.size/1024)+' KiB');
            const style=file?null:portraitText(row.requestStyle);
            const label=node(body,'label');node(label,'span','采用什么');
            const pick=node(label,'select',null,'reference-purpose');
            pick.append(new host.Option('请选择用途',''));
            if(style)pick.append(new host.Option('只用作品已保存的画风文字','style-text'));
            for(const [value,title]of Object.entries(PORTRAIT_REFERENCE_TYPES)){
                pick.append(new host.Option(value==='style'?'看图借画风与笔触':title,value));
            }
            const notice=node(body,'p','请先选用途。','reference-notice');
            const extra=node(body,'div');extra.hidden=true;
            function input(caption,attr){
                const l=node(extra,'label');node(l,'span',caption);
                const el=node(l,'textarea',null,attr);el.rows=2;el.maxLength=2000;return el;
            }
            const include=input('想采用的细节（选填）','reference-include');
            const exclude=input('不要采用什么（选填）','reference-exclude');
            pick.onchange=()=>{
                submit.hidden=!pick.value;extra.hidden=!pick.value||pick.value==='style-text';
                notice.textContent=!pick.value?'请先选用途。':pick.value==='style-text'?
                    '只用以下文字，替代本次海报的参考画风。不会上传这张图，不复制原人物、服饰或提示词。\n'+describePortraitText(style):
                    '点击「编写提示词并审阅」时会将图片发给视觉提示词 API 提取指定内容。不会把这张参考图直接附给生图 API。手写模式不提取。';
            };
            if(!file){
                const back=node(body,'button','返回作品列表','reference-back');
                back.onclick=attempt(()=>list(offset));
            }
            submit.onclick=attempt(async()=>{
                const type=pick.value,yes=include.value,no=exclude.value;
                if(id){
                    const fresh=await library.getImage(id);
                    checkPortraitWork(fresh,id,t.scope,cardKey());
                    await checkPortraitPixels(host,fresh.blob,info.hash);
                    if(type==='style-text'&&JSON.stringify(portraitText(fresh.requestStyle))!==JSON.stringify(style))
                        throw Error('这张作品的画风已变，请重新预览。');
                }
                check();
                if(pick.value!==type||include.value!==yes||exclude.value!==no)throw Error('选择已变，请重新确认。');
                if(type==='style-text'){
                    if(!style)throw Error('这张图没有可独立借用的画风文字。');
                    t.draft.styleLoan={...style};paintLoan(t);
                }else{
                    addPortraitReference(t,{blob,hash:info.hash,workId:id,fileName:name,type,include:yes,exclude:no},uniqueId());
                }
                changed(t);paintReferences(t);m.close();
                field('portraitAnalysisStatus').textContent=type==='style-text'?'本次海报已借用文字画风，未发送图片。':'已加入参考，编写时按用途提取。';
            });
        }
        async function list(offset=0){
            m.reset();m.heading.textContent='从当前聊天选图';
            const items=await library.listHistory('image',offset,6,{scope:t.scope});
            check();
            node(body,'p',items.rows.length?'点选作品查看原图，再指定本次用途。':'本聊天还没有保存的作品。');
            const grid=node(body,'div',null,'portrait-works');
            for(const row of items.rows){
                const item=node(grid,'button');
                item.setAttribute('data-portrait-work',row.id);
                const name=(row.poster?'海报':'插画')+' · '+row.id.slice(-8);
                try{checkPortraitWork(row,row.id,t.scope,cardKey());
                    if(row.blob.size<=REFERENCE_IMAGE_MAX_BYTES&&/^image\/(png|jpeg|webp|avif)$/.test(row.blob.type))m.image(item,row.blob,name);
                    node(item,'span',name);item.onclick=attempt(()=>preview(row,offset));
                }catch(e){node(item,'span',e.message);item.disabled=true;}
            }
            if(offset)node(body,'button','上一页').onclick=attempt(()=>list(offset-6));
            if(items.more)node(body,'button','下一页').onclick=attempt(()=>list(offset+6));
        }
        return attempt(()=>file?preview(null,0):list())();
    }
    function bind(){
        const launch=file=>{try{void open(file);}catch(e){status(e.message,'warning');}};
        field('portraitGalleryOpen').onclick=()=>launch(null);
        field('portraitFileOpen').onchange=e=>{const file=e.target.files?.[0];e.target.value='';if(file)launch(file);};
        field('portraitLoanRemove').onclick=()=>{
            const t=active();if(!isCurrent(t))return;
            delete t.draft.styleLoan;changed(t);paintLoan(t);
        };
    }
    return {bind,close,chooseLayout,paintLoan};
}
