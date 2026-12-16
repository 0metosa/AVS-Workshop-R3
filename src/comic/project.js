import {sourceAt,withPassage,withPassages} from '../scene.js';
import {fandomCardKey} from '../fandom.js';
import {archiveScope} from '../identity.js';
import {comicSpec,comicSourceKey} from '../comics.js';

// Rebuild from the live floor. The text in an old index is evidence, never a fallback story.
export function resumeComicSource(ctx,entry){
    const {sourceKey,record}=entry;
    if(!entry.id||entry.id!==record?.historyId)throw Error('漫画编号已变化，请刷新作品库。');
    const where=archiveScope(ctx);
    if(!where||record.cardKey&&record.cardKey!==fandomCardKey(ctx)||record.scope&&record.scope!==where)
        throw Error('请先打开这部漫画原来的角色卡和聊天。');
    let key,start,end,story,parts,coord;
    try{[key,start,end,story,parts]=JSON.parse(sourceKey);coord=JSON.parse(key);}
    catch{throw Error('旧版漫画缺少可核对的来源，仍可阅读原图。');}
    if(!Array.isArray(coord)||JSON.stringify(coord.slice(0,3))!==where)throw Error('请先切回原聊天。');
    let source;
    if(coord[3]==='manual-comic'){
        source={key,scope:where,text:'手动漫画',visualText:'',index:null,manualComic:true};
    }else{
        if(!Number.isInteger(coord[3])||coord[3]<0||record.sourceIndex!=null&&record.sourceIndex!==coord[3])
            throw Error('原楼层编号失效，未打开编辑。');
        source=sourceAt(ctx,coord[3]);
        if(source.key!==key||source.text!==story||record.sourceRevision&&source.replyRevision!==record.sourceRevision)
            throw Error('第 '+coord[3]+' 楼内容或回复版本已变化，请切回原回复。');
        if(start!=null||end!=null){
            if(typeof parts==='string'&&parts.startsWith('[[')){
                const ranges=JSON.parse(parts);
                source=withPassages(source,ranges.map(([start,end,text])=>({start,end,text})));
            }else source=withPassage(source,{start,end,text:source.visualText.slice(start,end)});
        }
    }
    if(comicSourceKey(source)!==sourceKey)throw Error('原选段或正文读取设置已变化，未替换当前分镜。');
    return source;
}

export function comicIndex(record,id,page=0){
    const size=comicSpec(record.layout,record.pages,record).cells.length;
    const selected=record.panels.findIndex(p=>p.id===id);
    const index=selected>=0?selected:Math.max(0,Math.min(record.pages-1,Number.isInteger(page)?page:0))*size;
    return {page:Math.floor(index/size),panel:record.panels[index].id};
}

export function describeComicLayout(layout,pages,options={}){
    const spec=comicSpec(layout,pages,options);
    return spec.pages+' 页 × 每页 '+spec.cells.length+' 格，共 '+spec.count+' 格 · '+
        (spec.readingDirection==='rtl'?'右到左':'左到右')+'。'+(options.manual?'手写分镜不调用编写接口。':'先看分镜，确认后才逐格出图。');
}
export function describeComicSource(source){
    if(source.manualComic)return '手动漫画 · 本聊天独立草稿';
    const passage=source.passage;
    const positions=passage?('已选 '+(passage.ranges?.length??1)+' 段'):'整条回复';
    return '第 '+source.index+' 楼 · 回复版本 '+(Number(source.swipe??0)+1)+' · '+positions;
}

export function drawingRevision(panel){
    if(!panel.previousImageId)return panel;
    const previous=panel.previousRenderedSnapshot;
    return {...panel,imageId:panel.previousImageId,previousImageId:panel.imageId,
        scene:previous?.scene??panel.previousScene??panel.previousGeneration?.requestPlan??panel.scene,
        ...(previous?{blocking:previous.blocking,continuity:previous.continuity,beat:previous.beat}:{}),
        previousScene:panel.renderedSnapshot?.scene??panel.scene,
        renderedSnapshot:previous,previousRenderedSnapshot:panel.renderedSnapshot,
        artNeedsUpdate:false,letterAreas:panel.previousLetterAreas,previousLetterAreas:panel.letterAreas,
        generation:panel.previousGeneration,previousGeneration:panel.generation};
}

// Keep the original Blob IDs. A later redraw must not turn the previous
// previous picture into garbage, including after a two-way undo.
export function revisionArchive(panel){
    const retained=Array.isArray(panel.priorVersions)?panel.priorVersions:[];
    if(!panel.previousImageId)return retained;
    const prior={...panel.previousRenderedSnapshot,
        scene:panel.previousRenderedSnapshot?.scene??panel.previousScene??panel.previousGeneration?.requestPlan,
        imageId:panel.previousImageId,generation:panel.previousGeneration,letterAreas:panel.previousLetterAreas};
    return [prior,...retained.filter(v=>v.imageId!==prior.imageId)];
}

export function comicVersions(panel){
    const first=panel.imageId?[{imageId:panel.imageId,version:'current',label:'当前版',
        scene:panel.renderedSnapshot?.scene??panel.generation?.requestPlan??(!panel.artNeedsUpdate?panel.scene:undefined),
        generation:panel.generation}]:[];
    return [...first,...revisionArchive(panel).map((v,i)=>({...v,
        version:i===0&&panel.previousImageId?'previous':'saved:'+v.imageId,
        label:i===0&&panel.previousImageId?'上一版':'留存版 '+(panel.previousImageId?i:i+1)}))];
}

export function chooseComicVersion(panel,imageId){
    if(!imageId||!panel.imageId)throw Error('未找到这版画格。');
    if(panel.imageId===imageId)return panel;
    const history=revisionArchive(panel),chosen=history.filter(row=>row.imageId===imageId);
    if(chosen.length!==1)throw Error('原图已变化，请重新打开漫画库。');
    const {generation,scene,letterAreas,blocking,continuity,beat}=chosen[0];
    if(!scene?.base||!scene?.shot)throw Error('旧版只留有图片，缺少画面记录，可下载原图。');
    const previousRenderedSnapshot=panel.renderedSnapshot??(!panel.artNeedsUpdate?
        {scene:panel.generation?.requestPlan??panel.scene,blocking:panel.blocking,continuity:panel.continuity,beat:panel.beat}:
        {scene:panel.generation?.requestPlan});
    const restored={scene,blocking,continuity,beat};
    return {...panel,...restored,imageId,generation,letterAreas,renderedSnapshot:restored,artNeedsUpdate:false,
        previousImageId:panel.imageId,previousGeneration:panel.generation,previousLetterAreas:panel.letterAreas,
        previousScene:previousRenderedSnapshot.scene,previousRenderedSnapshot,
        priorVersions:history.filter(row=>row.imageId!==imageId)};
}
