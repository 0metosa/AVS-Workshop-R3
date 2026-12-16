import {comicSpec} from '../comics.js';
import {comicVersions,describeComicSource,resumeComicSource} from './project.js';

const missing=()=>Error('未找到该画格的留存版本，请重新打开漫画库。');
const ambiguous=()=>Error('同一原图对应多处画格，请从漫画库指定作品及画格。');
const text=x=>typeof x==='string'?x.trim():'';
const list=a=>Array.isArray(a)?a.map(text).filter(Boolean):[];

// Never display a raw source key. It can include the entire unfiltered floor,
// not just the passages used in this comic.
function location(saved,ctx){
    try{
        const source=resumeComicSource(ctx,saved);
        const quote=source.manualComic?'':source.passage?.text??source.visualText;
        const ranges=source.passage?(source.passage.ranges??[source.passage]).map(({start,end})=>[start,end]):[];
        return {canResume:true,reason:'',source:describeComicSource(source),excerpt:quote,ranges,
            floor:source.index,swipe:source.swipe??0,manual:!!source.manualComic};
    }catch(error){
        let label='来源未记录';
        try{
            const [key]=JSON.parse(saved.sourceKey);
            const [,,,index,swipe]=JSON.parse(key);
            if(Number.isInteger(index)&&index>=0&&Number.isInteger(swipe)&&swipe>=0)
                label='第 '+index+' 楼 · 回复版本 '+(swipe+1)+' · 未核对';
            else if(index==='manual-comic')label='手动漫画';
        }catch{ /* Older files may not even have floor coordinates. */ }
        return {canResume:false,reason:error.message,source:label,excerpt:'',ranges:[]};
    }
}

function materials(g,scene){
    const out=[];
    const people=(Array.isArray(scene?.characters)?scene.characters:[]).map(c=>{
        const name=text(c?.label)||text(c?.name);
        return name+(name&&text(c.archiveId)?'（档案 '+c.archiveId.slice(-6)+'）':'');
    }).filter(Boolean);
    if(people.length)out.push('出场人物　'+people.join('、'));
    if(!g)return [...out,'未保存这版的画风与参考记录。'].join('\n');
    const style=g.styleTrace?.name||g.styleName||g.requestStyle?.name||g.artistString?.name;
    out.push('画风　'+(text(style)||(g.styleTrace?.mode==='default'?'默认画风':'名称未记录')));
    const attached=g.styleTrace?.attachedImage??g.referenceUsage?.style??g.referenceSettings?.sendOriginal;
    if(attached!=null)out.push(attached?'请求附带画风原图':'请求未附画风原图');
    if(attached&&text(g.referenceImageHash))out.push('画风原图摘要　'+text(g.referenceImageHash).slice(0,12));
    const images=list(g.identityImages);
    if(images.length)out.push('人物参考　'+images.join('、'));
    if(g.vibeReferences?.ids?.length)out.push('氛围参考　'+g.vibeReferences.ids.length+' 份');
    if(g.recoveredPanel)out.push('补存只保留部分参数，未记录的附件无法核对。');
    return out.join('\n');
}

export function comicTrace(saved, imageId, ctx){
    const record=saved?.record;
    if(!saved?.id||!Array.isArray(record?.panels)||!imageId)throw missing();
    const byPanel=typeof imageId==='object';
    const matches=[];
    record.panels.forEach((panel,index)=>{
        if(byPanel&&panel.id!==imageId.panelId)return;
        const versions=comicVersions(panel);
        if(!versions.length && byPanel)versions.push({label:'未生成',version:'current',scene:panel.scene});
        for(const v of versions)if(byPanel?v.version===(imageId.version??'current'):v.imageId===imageId)
            matches.push({panel,index,versions,v});
    });
    if(!matches.length)throw missing();
    if(matches.length!==1)throw ambiguous();
    const {panel,index,versions,v}=matches[0];
    const size=comicSpec(record.layout,record.pages,record).cells.length;
    const page=Math.floor(index/size),localIndex=index%size;
    const where=location(saved,ctx);
    const versionSet=new Set(versions.map(row=>row.imageId));
    if(versionSet.size!==versions.length)throw ambiguous();
    const generation=v.generation,scene=v.scene;
    const quote=text(scene?.sourceQuote);
    const verifiedQuote=quote&&where.excerpt.includes(quote)?quote:'';
    const title=record.title||'未命名漫画';
    return {...where,historyId:saved.id,panelId:panel.id,title,index,page,localIndex,
        version:v.version,imageId:v.imageId,label:v.label,parentImageId:generation?.comicParentImageId,
        summary:where.source+' · 第 '+(page+1)+' 页第 '+(localIndex+1)+' 格 · '+v.label,
        versions:versions.map(({imageId,version,label})=>({imageId,version,label})),
        material:materials(generation,scene),scene:text(scene?.base),verifiedQuote,
        handWritten:!!scene?.userDirected,canRestore:!!(v.imageId&&scene?.base&&scene?.shot),
        saved,generation};
}

export async function findComicTrace(library,imageId,ctx,historyId){
    if(!imageId||typeof imageId!=='string')throw missing();
    if(historyId&&library.getComicHistory){
        const saved=await library.getComicHistory(historyId);
        if(saved?.id!==historyId)throw missing();
        return comicTrace(saved,imageId,ctx);
    }
    let offset=0,found;
    // Old installations can lack a direct history getter. Walk small batches
    // without reading gallery Blobs. Never pick the first of ambiguous matches.
    for(;;){
        const {rows,more}=await library.listHistory('comic',offset,24);
        for(const entry of rows){
            if(historyId&&entry.id!==historyId)continue;
            if(!entry.record?.panels?.some(p=>comicVersions(p).some(v=>v.imageId===imageId)))continue;
            if(found)throw ambiguous();
            found=comicTrace(entry,imageId,ctx);
            if(historyId)return found;
        }
        if(!more||!rows.length)break;
        offset+=rows.length;
    }
    if(!found)throw missing();
    return found;
}
