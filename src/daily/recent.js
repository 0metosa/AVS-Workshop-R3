import {archiveScope} from '../identity.js';
import {fandomCardKey} from '../fandom.js';
import {resumeComicSource} from '../comic/project.js';

// The three shortcuts are read-only. Only the user can select an editor or recover a frame.
export function createRecentWorks({document,field,context,pictures,restyle,eligible,openImage,openComic,onError,busy}){
    let current=0,pending=0,url;
    function clear(){
        if(!restyle)return;
        if(url){URL.revokeObjectURL(url);url=null;}
        const tile=field('recentStyle');tile.hidden=true;tile.replaceChildren();
    }
    function bound(){
        const ctx=context();
        return {scope:archiveScope(ctx),cardKey:fandomCardKey(ctx),cardScope:JSON.stringify([ctx.groupId??null,ctx.characterId??null])};
    }
    function action(label,root,exec,valid){
        const b=document.createElement('button');b.type='button';b.textContent=label;
        b.onclick=async()=>{
            if(!valid()||b.disabled||busy())return;
            b.disabled=true;
            try{await exec();}catch(e){onError(e.message,'warning');}
            finally{b.disabled=false;}
        };
        root.append(b);
    }
    async function recent(){
        const ticket=++current,filter=bound(),root=field('recentWorks');
        clear();root.replaceChildren();
        if(!filter.scope){root.textContent='打开聊天后可继续上次的作品。';return;}
        const same=()=>current===ticket&&filter.scope===bound().scope&&filter.cardKey===bound().cardKey;
        try{
            const rows=await Promise.all(['illustration','poster','comic'].map(async media=>
                (await pictures.listHistory(media==='comic'?'comic':'image',0,1,{...filter,media})).rows[0]));
            if(!same())return;
            for(const [i,row] of rows.entries()){
                if(!row?.id)continue;
                const label=row.title||row.poster?.name||row.record?.title||(row.index!=null?'第 '+row.index+' 楼':'手写画面');
                action(['插画','海报','漫画'][i]+' · '+label,root,()=>i===2?openComic(row.id):openImage(row),same);
            }
            const item=rows[0];
            if(restyle&&eligible(item)){
                const tile=field('recentStyle'),img=document.createElement('img'),caption=document.createElement('span');
                img.alt='最近一张插画';img.src=url=URL.createObjectURL(item.blob);
                caption.textContent=item.title||item.styleName||'最近的插画';
                const floor=document.createElement('small');floor.textContent=item.index==null?'最近的手写插画':'最近的插画 · 第 '+item.index+' 楼';
                caption.prepend(floor);tile.append(img,caption);tile.hidden=false;
                action('换画风',tile,()=>restyle(item),same);
            }
            if(!root.children.length)root.textContent='当前聊天还没有作品。';
        }catch{if(same())root.textContent='暂时无法读取最近作品，请打开相应图库查看。';}
    }
    async function tasks(){
        const ticket=++pending,filter=bound(),root=field('pendingPanels');
        root.replaceChildren();
        if(!filter.scope)return;
        const same=()=>pending===ticket&&filter.scope===bound().scope&&filter.cardKey===bound().cardKey;
        try{
            for(const entry of await pictures.comicRecovery.list()){
                const row=await pictures.getComicHistory(entry.historyId);
                if(!same())return;
                if(!row?.record||row.record.scope!==filter.scope||row.record.cardKey!==filter.cardKey)continue;
                let label='';
                try{
                    resumeComicSource(context(),row);
                    const hold=await pictures.comicRecovery.view({key:row.sourceKey,record:row.record,cardKey:filter.cardKey,reply:row.record.sourceRevision});
                    if(!same()||!hold||entry.panelId!==hold.panelId)continue;
                    label=entry.volatile?'仅当前页可取，请先下载':({ready:'只补保存',accepted:'按原编号取回',unknown:'确认受理情况'})[hold.state]||'查看进度';
                }catch{label='请核对原楼层和回复版本';}
                if(!same())return;
                action('漫画 · '+(row.title||row.record.title||'分镜')+' · 第 '+(entry.index+1)+' 格 · '+label,
                    root,()=>openComic(row.id,entry.panelId),same);
            }
        }catch{if(same())root.textContent='无法读取待处理画格。请从原漫画查看，勿重复生成。';}
    }
    return {recent,tasks,dispose(){current++;pending++;if(url)URL.revokeObjectURL(url);},reset(){clear();current++;pending++;field('recentWorks').replaceChildren();field('pendingPanels').replaceChildren();}};
}
