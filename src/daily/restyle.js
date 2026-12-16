import {borrowCandidate} from '../illustration/borrow-style.js';
import {isNaiArtistRequired} from '../nai-artist-policy.js';
import {pictureOrigin} from './provenance.js';
import {archiveScope} from '../identity.js';
import {fandomCardKey} from '../fandom.js';

// Rebuild from an archived scene. A composited caption alone is never a scene.
export function restyleSource(row,ctx){
    if(!row?.id || !row.blob?.size)throw Error('本机没有这张原图，请在作品库检查版本。');
    if(row.poster||row.regionEdit)throw Error('这里只能给完整插画换画风。海报和局部修图请从作品库打开原项目。');
    if(!row.scope||row.scope!==archiveScope(ctx)||!row.cardKey||row.cardKey!==fandomCardKey(ctx))
        throw Error('无法核对角色卡和聊天，请回到原聊天选择插画。');
    if(!row.model||!row.imageProtocol||!row.requestPlan?.base||!row.promptReview?.fields||
       (row.source!=='manual'&&(!row.replyRevision||!row.readingPolicy)))
        throw Error('旧图缺少独立画面、回复版本或审阅记录，无法安全替换画风。请打开原图核对。');
    const origin=pictureOrigin(row,ctx);
    if(!origin.valid)throw Error(origin.reason);
    return origin.source;
}

export function restyleStamp(row){
    return JSON.stringify([row.id,row.date,row.scope,row.cardKey,row.seriesId,row.source,row.index,row.passage,
        row.replyRevision,row.readingPolicy,row.model,row.imageProtocol,row.imageProvider,row.draw,row.requestPlan,
        row.requestStyle,row.promptReview,row.blob?.size,row.blob?.type,row.identityImages,row.referenceUsage]);
}

// Use only the saved style vocabulary. Never forward its photo, extracted scene,
// seed, old vibe, imported parameters, API settings or the old finished picture.
function choice(kind,value,connection){
    const raw=kind==='artist'?{artist:value}:value;
    const {style,cues}=borrowCandidate({id:'local',requestStyle:raw},connection);
    if(!cues.length)throw Error('只有参考原图，请先在画风页提取文字。');
    delete style.borrowedFrom;
    if(value.id)style.id=value.id;
    return {kind,id:value.id,style,example:cues[0].replace(/^[^　]+　/u,'')};
}
export function styleOptions(styles,artists,connection){
    const required=isNaiArtistRequired(connection);
    const options=[];
    for(const [kind,entries] of [['artist',artists],['style',required?[]:styles]]){
        const unique=new Set(),duplicates=new Set();
        for(const item of entries)if(unique.has(item?.id))duplicates.add(item?.id);else unique.add(item?.id);
        for(const item of entries){
            if(!item?.id||duplicates.has(item.id))continue;
            try{options.push(choice(kind,item,connection));}
            catch(error){options.push({kind,id:item.id,style:{name:item.name},disabled:true,example:error.message});}
        }
    }
    return options;
}
export function customStyle(text,connection){
    if(!text?.trim())throw Error('请先填写本次画风。');
    if(text.length>2000)throw Error('临时画风最多填写 2000 个字符。');
    const nai=isNaiArtistRequired(connection);
    const item=nai?{name:'本次画师串',positive:text,mode:'raw'}:{name:'本次手写画风',positive:text,reference:true};
    return {...choice(nai?'artist':'style',item,connection),kind:'custom'};
}
export function applyRestyle(config,option){
    if(!option||option.disabled)throw Error('请先选一份可用画风。');
    const connection={...config,referenceSettings:{sendOriginal:false},artistString:option.style.artist,preparedVibes:null};
    for(const key of ['referenceImageHash','naiParameterBinding','naiImportedQuality','naiImportedQualityText',
        'naiParameterDecision','naiAdjustment','naiParameterBaseDraw'])delete connection[key];
    return connection;
}
export function sameRoute(a,b){
    return ['imageProtocol','imageProvider','imageBase','imageModel','imageKey','naiRelayPayload','naiRelayTransport',
        'openaiReferenceMode','naiReferenceRelay','geminiTransport','comfyPromptMode'].every(k=>a[k]===b[k]) &&
        JSON.stringify(a.comfyWorkflow)===JSON.stringify(b.comfyWorkflow);
}

export const styleTitle=row=>row?.requestStyle?.artist?.name||row?.requestStyle?.name||row?.styleName||'原画风';
const symbol={
    brush:'<path d="M9 14 18 3a2 2 0 0 1 3 3L10 16M4 16a3.7 3.7 0 1 1 6 4c-2 2-6 1-8 1 2-2 1-3 2-5Z"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    pen:'<path d="m4 16 12-12 4 4-12 12H4v-4Zm9-9 4 4M12 20h8"/>',
    layers:'<path d="M3 8 12 3l9 5-9 5-9-5Zm0 5 9 5 9-5m-18 5 9 5 9-5"/>',
    next:'<path d="m9 6 6 6-6 6"/>'
};
function icon(doc,key){
    const box=doc.createElement('span');
    box.setAttribute('aria-hidden','true');
    box.className='avs-swap-icon';
    box.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+symbol[key]+'</svg>';
    return box;
}

export function createRestylePicker(host,markTap){
    const doc=host.document;
    let cancel;
    function add(parent,tag,text,cls){
        const node=doc.createElement(tag);if(cls)node.className=cls;
        if(tag==='button')node.type='button';
        if(text)node.textContent=text;
        parent.append(node);return node;
    }
    function pick({row,options,config}){
        if(cancel)throw Error('请先完成当前的画风选择。');
        const modal=doc.createElement('dialog');
        modal.className='studio-prompt-review avs-swap';
        modal.setAttribute('aria-label','给插画换画风');
        const head=add(modal,'header'),title=add(head,'h2','给插画换画风');
        title.prepend(icon(doc,'brush'));
        const back=add(head,'button',null,'avs-swap-back');back.append(icon(doc,'close'));
        back.autofocus=true;back.setAttribute('aria-label','取消换画风');
        const body=add(modal,'div',null,'studio-review-scroll');
        const info=add(body,'div',null,'avs-swap-origin');
        const img=add(info,'img');img.alt='选中的原版插画';
        const caption=add(info,'div');
        add(caption,'small',row.index==null?'手写插画':'第 '+row.index+' 楼'+(row.passage?' · 选段插画':' · 插画'));
        add(caption,'strong',row.title||styleTitle(row));
        add(caption,'span',(row.title?styleTitle(row)+' · ':'')+row.model);
        const nai=isNaiArtistRequired(config);
        add(body,'p','保留原图和人物设定，不替换正文配图。','avs-swap-intro');
        if(row.identityImages?.length)add(body,'p','仍按原版发送 '+row.identityImages.length+' 张人物参考图。');
        const shelf=add(body,'div',null,'avs-swap-shelf');
        add(shelf,'h3',nai?'选择画师串':'选择画风');
        add(shelf,'small','选好后先审阅');
        const active=options.filter(x=>!x.disabled);
        const inactive=options.filter(x=>x.disabled);
        let prior;
        try{
            const stored=row.requestStyle;
            if(stored?.artist)prior=choice('artist',stored.artist,config);
            else if(stored?.id)prior=choice('style',stored,config);
        }catch{ /* Old style metadata is optional. Do not label a partial match as the original. */ }
        const identical=o=>prior?.kind===o.kind&&o.id===prior.id&&JSON.stringify(prior.style)===JSON.stringify(o.style);
        const buttons=[];
        if(active.length>5){
            const search=add(body,'input');search.type='search';search.placeholder='搜索名称或画风文字';search.setAttribute('aria-label',search.placeholder);
            const no=add(body,'p','没有匹配的画风。');no.hidden=true;
            search.oninput=()=>{
                const query=search.value.trim().toLowerCase();
                for(const [node,option] of buttons)node.hidden=!JSON.stringify(option.style).toLowerCase().includes(query);
                no.hidden=buttons.some(([node])=>!node.hidden);
            };
        }
        const list=add(body,'div',null,'avs-swap-list');
        for(const option of [...active].sort((a,b)=>Number(identical(a))-Number(identical(b)))){
            const b=add(list,'button');
            b.dataset.swap=option.kind;b.dataset.swapId=option.id;
            b.append(icon(doc,option.kind==='artist'?'pen':'layers'));
            const copy=add(b,'span');
            add(copy,'strong',option.style.name+(identical(option)?' · 原方案':''));
            add(copy,'small',option.example);b.title=option.example;
            b.append(icon(doc,'next'));
            buttons.push([b,option]);
        }
        const custom=add(body,'details',null,'avs-swap-custom');custom.open=!active.length;
        const summary=add(custom,'summary',nai?'手写本次画师串':'手写本次画风');
        summary.prepend(icon(doc,'pen'));
        const input=add(custom,'textarea');input.rows=3;input.maxLength=2000;
        input.setAttribute('aria-label',summary.textContent);
        input.placeholder=nai?'粘贴原画师串，保留权重和顺序':'例如，淡彩水墨，留白，青绿与暖金';
        const msg=add(custom,'p');msg.setAttribute('role','status');
        const next=add(custom,'button','查看提示词','studio-primary');next.dataset.swap='custom';next.disabled=true;
        input.oninput=()=>{next.disabled=!input.value.trim();msg.textContent='';};
        if(inactive.length){
            const unavailable=add(body,'details');
            add(unavailable,'summary','暂不可用 · '+inactive.length);
            for(const item of inactive)add(unavailable,'p',item.style.name+'　'+item.example);
        }
        const foot=add(modal,'footer');
        add(foot,'p','仅本次生效。画风用文字，不发送原图。'+(row.vibeReferences?'本次不沿用旧氛围参考。':''));
        return new Promise((resolve,reject)=>{
            let done=false;
            const finish=(result,error)=>{
                if(done)return;
                done=true;cancel=null;
                if(modal.open)modal.close();
                modal.remove();if(img.src)host.URL.revokeObjectURL(img.src);
                if(error)reject(error);else resolve(result);
            };
            cancel=()=>finish(null);
            modal.oncancel=e=>{e.preventDefault();finish(null);};
            back.onclick=modal.onclose=cancel;
            for(const [b,option] of buttons)b.onclick=e=>{markTap?.(e);finish(option);};
            next.onclick=e=>{try{markTap?.(e);finish(customStyle(input.value,config));}catch(error){msg.textContent=error.message;}};
            try{
                img.onerror=()=>finish(null,Error('插画预览无法解码，请先检查本机原图。'));
                img.src=host.URL.createObjectURL(row.blob);
                doc.body.append(modal);modal.showModal();
            }catch(error){finish(null,error);}
        });
    }
    // Compare only the direct parent of this version. No canvas, pixel rewrite or upload.
    async function compare(before,after,valid){
        if(cancel||!valid())return;
        const modal=doc.createElement('dialog');
        modal.className='studio-prompt-review avs-swap avs-pair-view';
        modal.setAttribute('aria-label','对照两版插画');
        const head=add(modal,'header'),title=add(head,'h2','对照两版插画');
        title.prepend(icon(doc,'layers'));
        const back=add(head,'button',null,'avs-swap-back');back.append(icon(doc,'close'));
        back.autofocus=true;back.setAttribute('aria-label','关闭对照');
        const body=add(modal,'div',null,'studio-review-scroll');
        const labels=add(body,'div',null,'avs-pair-head');
        for(const [tag,row] of [['原版',before],['新版',after]]){
            const block=add(labels,'div');add(block,'small',tag);add(block,'strong',styleTitle(row));
        }
        const stage=add(body,'div',null,'avs-pair-images');
        const right=add(stage,'img'),left=add(stage,'img');
        right.alt='新版 · '+styleTitle(after);left.alt='原版 · '+styleTitle(before);
        const grip=add(stage,'span','‹  ›');grip.setAttribute('aria-hidden','true');
        const slider=add(stage,'input');slider.type='range';slider.min='0';slider.max='100';slider.value='50';
        slider.setAttribute('aria-label','左右拖动对照线');
        const foot=add(modal,'footer'),keys=[];
        function set(value){
            stage.style.setProperty('--split',value+'%');
            slider.value=String(value);
            slider.setAttribute('aria-valuetext','左侧原版 '+value+'%，右侧新版 '+(100-value)+'%');
            grip.hidden=value===0||value===100;
            for(const [b,position] of keys)b.setAttribute('aria-pressed',String(value===position));
        }
        for(const [caption,position] of [['原版',100],['对照',50],['新版',0]]){
            const b=add(foot,'button',caption);b.dataset.pair=String(position);
            b.onclick=()=>set(position);keys.push([b,position]);
        }
        slider.oninput=()=>set(Number(slider.value));
        set(50);
        const release=()=>{
            if(cancel!==release)return;
            cancel=null;
            if(modal.open)modal.close();
            modal.remove();
            for(const image of [left,right])if(image.src)host.URL.revokeObjectURL(image.src);
        };
        back.onclick=modal.onclose=cancel=release;
        try{
            left.src=host.URL.createObjectURL(before.blob);
            right.src=host.URL.createObjectURL(after.blob);
            await Promise.all([left.decode(),right.decode()]);
            if(cancel!==release||!valid())return release();
            const ratio=right.naturalWidth/right.naturalHeight;
            stage.style.setProperty('--ratio',String(ratio));
            const same=Math.abs(left.naturalWidth/left.naturalHeight-ratio)<0.001;
            add(body,'p',same?'左右拖动分界线，对照画面细节。':'两版比例不同，已按原比例适屏。可整张切换查看。');
            doc.body.append(modal);modal.showModal();
        }catch(error){
            if(cancel===release){release();throw Error('这两张本机图片未能打开，原图保持不变。');}
        }
    }
    return {pick,compare,clear:()=>cancel?.(),get active(){return !!cancel;}};
}
