import {readArtistString} from '../anime-art.js';
import {artistTemplateStatus,compileArtistTemplate} from '../artist-template.js';
import {REFERENCE_TECHNIQUE_FIELDS,REFERENCE_SIGNATURE_FIELDS} from '../style-analysis.js';
import {isNaiArtistRequired,assertNaiArtist} from '../nai-artist-policy.js';
import {fingerprintReference} from '../reference-image.js';

const destinations=Object.freeze({illustration:'插画',poster:'海报',comic:'漫画'});
const text=v=>typeof v==='string' && v.trim() ? v : '';
const pick=(record,keys)=>Object.fromEntries(keys.flatMap(k=>text(record?.[k])?[[k,record[k]]]:[]));
const traits={line:'线条',color:'色彩',light:'光影',rendering:'质感',composition:'画面层次',positive:'画风补充',negative:'排除项'};

function artistOnly(source,name){
    // Old photos can contain an entire scene in the metadata string.
    // Only a user-saved raw artist string or an approved fixed template is usable.
    const status=artistTemplateStatus(source);
    if(!['ready','raw'].includes(status))throw Error('原画师串尚未确认保留哪些片段，请先在画风页审核。');
    const words=readArtistString({name,...compileArtistTemplate(source)});
    return {...words,mode:'raw',...(text(source.id)?{id:source.id}:{})};
}

/** Whitelist style evidence. Never infer a style from the picture or final prompt. */
export function borrowCandidate(row,connection) {
    if(!text(row?.id)||row.poster&&(!text(row.poster.id)||!text(row.scope)||row.poster.scope!==row.scope))
        throw Error('请选择已保存的插画或归属明确的海报。');
    const saved=row.requestStyle||{};
    const artist=saved.artist||row.artistString;
    const name=(text(artist?.name)||text(saved.name)||text(row.styleTrace?.name)||'原图画风').slice(0,70);
    const style={name,borrowedFrom:row.id};
    const cues=[];
    if(artist){
        style.artist=artistOnly(artist,name);
        assertNaiArtist(connection,style.artist);
        cues.push('画师串　'+style.artist.positive);
        if(style.artist.negative)cues.push('负面串　'+style.artist.negative);
        if(artist.mode==='raw')cues.push('保留原串及权重。若串内含旧人物或场景，请取消后先在画风页整理。');
    }else{
        if(isNaiArtistRequired(connection))throw Error('这张图没有独立的画师串，当前 NovelAI 线路无法直接借用。');
        if(saved.reference){
            style.reference=true;
            Object.assign(style,pick(saved,Object.keys(traits)));
            if(saved.embeddedPrompt && !saved.metadataImageOnly && artistTemplateStatus(saved.embeddedPrompt)==='ready'){
                style.embeddedPrompt=artistOnly(saved.embeddedPrompt,name);
                cues.push('已确认画风片段　'+style.embeddedPrompt.positive);
                if(style.embeddedPrompt.negative)cues.push('排除片段　'+style.embeddedPrompt.negative);
            }
            for(const [key,allowed] of [['techniques',REFERENCE_TECHNIQUE_FIELDS],['signature',REFERENCE_SIGNATURE_FIELDS]]){
                const data=pick(saved[key],allowed);
                if(Object.keys(data).length){style[key]=data;cues.push(...Object.values(data));}
            }
            if(Array.isArray(saved.avoid)){
                style.avoid=saved.avoid.filter(text).slice(0,8);
                if(style.avoid.length)cues.push('避免　'+style.avoid.join('、'));
            }
        }else{
            Object.assign(style,pick(saved,['color','light']));
            if(row.styleTrace?.mode==='default'&&!style.color&&!style.light)cues.push('原作使用工坊默认画风，本次也使用默认画风。不会从成图反推新风格。');
        }
        for(const [key,label] of Object.entries(traits))if(style[key])cues.push(label+'　'+style[key]);
    }
    const imageId=style.reference && !artist ? text(saved.imageId) : '';
    if(!cues.length&&!imageId)throw Error('作品没有独立的画风记录，无法从最终提示词中可靠分离画风。');
    return {style,cues,imageId,expectedHash:imageId?row.referenceImageHash:undefined};
}

function route(connection){
    return JSON.stringify([connection.imageProvider,connection.imageBase,connection.imageProtocol,connection.imageModel,
        connection.openaiReferenceMode,connection.naiModel,connection.naiRelayTransport,connection.naiRelayPayload,
        connection.generationCategory,connection.comfyWorkflow?.id,connection.comfyWorkflow?.graph,
        connection.visionBase,connection.visionModel,connection.comfyPromptMode]);
}

// Selection is in memory only. Completed queue entries keep their original request-local copy.
export function makeBorrowedStyle({host,scope,card,readWork,readConnection,readImage,validateBlob,supportsImage,valid}){
    let current,loading=false,closePreview,epoch=0;
    const clear=()=>{epoch++;current=undefined;closePreview?.();};
    // The caller supplies a fresh per-request copy, never a shared connection.
    function select(connection,kind='illustration'){
        if(!current)return;
        if(!valid()||current.scope!==scope()||current.card!==card?.()||current.route!==route(connection)){
            clear();return;
        }
        if(kind!==current.target)return;
        const style=structuredClone(current.style);
        if(style.imageId&&!supportsImage(connection))throw Error('当前连接无法使用已选画风原图，请清除借用后重选。');
        connection.artistString=style.artist;
        delete connection.naiParameterBinding;
        delete connection.naiImportedQuality;
        delete connection.naiImportedQualityText;
        connection.referenceSettings={sendOriginal:!!style.imageId};
        if(style.imageId)connection.referenceImageHash=current.hash;
        else delete connection.referenceImageHash;
        return style;
    }
    async function preview(row){
        if(loading||closePreview||!valid())return false;
        const room=scope(),owner=card?.(),ticket=epoch;
        const check=work=>{
            if(!room||work?.scope!==room||card&&(!owner||work.cardKey!==owner))
                throw Error('请回到作品的原聊天和角色卡。旧图若没有卡片记录，无法核对来源。');
            if(readWork&&(!work.blob?.size||work.id!==row.id||row.poster?.id!==work.poster?.id))
                throw Error('本机作品已失效，无法借用画风。请重新打开作品。');
        };
        check(row);
        const connection=readConnection(),binding=route(connection);
        const candidate=borrowCandidate(row,connection);
        const {style,cues,imageId,expectedHash}=candidate;
        const same=()=>ticket===epoch&&valid()&&room===scope()&&owner===card?.()&&binding===route(readConnection());
        let blob,hash,warning='',url;
        loading=true;
        try{
            if(imageId){
                try{
                    if(!supportsImage(connection))throw Error('当前线路未确认支持画风附图。');
                    const data=await validateBlob(await readImage(imageId));
                    hash=await fingerprintReference(data,host.crypto,expectedHash);
                    if(!hash)throw Error('设备无法核验画风原图。');
                    const image=await host.createImageBitmap(data);
                    const size=image.width*image.height;image.close();
                    if(!size||size>16000000)throw Error('画风原图解码尺寸无效或超过 1600 万像素。');
                    blob=data;
                }catch{
                    warning='画风原图缺失、已变更或当前线路未确认支持附图。';
                    if(!cues.length)throw Error(warning+'本图没有可单独使用的画风文字。');
                    warning+='本次只能选用下列文字。';
                }
            }
            if(!same())return false;
            const doc=host.document;
            const add=(parent,tag,caption)=>{
                const node=doc.createElement(tag);
                if(caption)node.textContent=caption;
                parent.append(node);return node;
            };
            const modal=doc.createElement('dialog');
            modal.className='studio-prompt-review avs-borrow-choice';
            modal.setAttribute('aria-label','只借这张的画风');
            add(add(modal,'header'),'h2','只借这张的画风');
            const body=add(modal,'div');body.className='studio-review-scroll';
            const label=add(body,'label','用到哪里');
            const target=add(label,'select');target.dataset.field='borrowTarget';
            target.setAttribute('aria-label','用到哪里');
            for(const [kind,caption] of Object.entries(destinations))add(target,'option',caption).value=kind;
            target.value='illustration';
            add(body,'p','「'+style.name+'」 · 只用于当前聊天选定的创作类型。清除、切换聊天或线路、刷新后结束。');
            add(body,'p','不带入原人物、动作、正文、成图和参数。已排队任务和原版本重画仍用原画风。');
            const note=add(body,'p');
            for(const cue of cues)add(body,'p',cue);
            if(warning)add(body,'p',warning);
            let toggle;
            if(blob){
                const img=add(body,'img');
                img.alt='保存在本机的画风原图';
                url=host.URL.createObjectURL(blob);img.src=url;
                const label=add(body,'label');
                toggle=add(label,'input');toggle.type='checkbox';
                toggle.dataset.field='borrowAttachImage';
                label.append('明确附上这张画风原图。确认出图时会发送整张参考图，原图中的人物和构图也可能影响结果。');
                if(!cues.length)add(body,'p','这套画风只有原图，勾选后才可使用。');
            }
            const footer=add(modal,'footer');
            const back=add(footer,'button','取消'),use=add(footer,'button','用于插画');
            back.type=use.type='button';back.autofocus=true;use.className='studio-primary';
            target.onchange=()=>{
                use.textContent='用于'+(destinations[target.value]||'创作');
                note.textContent=target.value==='poster'?'请再选目标人物。若海报草稿已借用其他画风，请先移除其中一种。':
                    target.value==='comic'?'用于新分镜和首次出图。已出图的漫画续画沿用原作画风。':'用于插画和分组。自动任务不使用临时借用。';
            };
            target.onchange();
            use.disabled=!cues.length;
            if(toggle)toggle.onchange=()=>{use.disabled=!cues.length&&!toggle.checked;};
            const ok=await new Promise(resolve=>{
                let done=false;
                const finish=accepted=>{
                    if(done)return;
                    done=true;closePreview=undefined;modal.close();modal.remove();
                    resolve(accepted);
                };
                closePreview=()=>finish(false);
                back.onclick=closePreview;
                use.onclick=()=>{if(!use.disabled&&Object.hasOwn(destinations,target.value))finish({target:target.value,attach:!!toggle?.checked});};
                modal.oncancel=ev=>{ev.preventDefault();finish(false);};
                modal.onclose=closePreview;
                doc.body.append(modal);
                try{modal.showModal();}catch{finish(false);}
            });
            if(!ok)return false;
            if(!same())throw Error('聊天或连接已改变，请重新预览。');
            if(readWork){
                const latest=await readWork(row.id);
                check(latest);
                if(!same())throw Error('聊天或连接已改变，请重新预览。');
                if(JSON.stringify(borrowCandidate(latest,connection))!==JSON.stringify(candidate))
                    throw Error('作品的画风记录已改变，请重新预览。');
            }
            if(ok.attach){style.imageId=imageId;style.sendOriginal=true;}
            else if(!cues.length)throw Error('请先确认使用本机画风原图。');
            current={scope:room,card:owner,route:binding,style,hash,target:ok.target};
            return true;
        }finally{
            if(url)host.URL.revokeObjectURL(url);
            loading=false;
        }
    }
    function keyFor(kind){
        if(!current||current.target!==kind)return '';
        return JSON.stringify([current.style.borrowedFrom,current.style.imageId?current.hash:null]);
    }
    return {select,preview,clear,keyFor,get active(){return !!current;},get target(){return current?.target;},
        get title(){return destinations[current?.target]||'';}};

}
