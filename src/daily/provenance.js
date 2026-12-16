import {archiveScope} from '../identity.js';
import {fandomCardKey} from '../fandom.js';
import {sourceAt,withPassage} from '../scene.js';
import {PORTRAIT_COMPOSITIONS,PORTRAIT_REFERENCE_TYPES} from '../portrait-project.js';

// A version must follow the exact source, never the most recent story with the same title.
export function pictureOrigin(row,ctx){
    const bad=reason=>({valid:false,reason});
    if(!row)return bad('尚未选中作品。');
    const scope=archiveScope(ctx);
    if(!scope||row.scope&&row.scope!==scope||row.cardKey&&row.cardKey!==fandomCardKey(ctx))
        return bad('请先切回原角色卡和聊天。');
    if(row.poster){
        if(!row.poster.id||row.poster.scope!==scope||row.source!==JSON.stringify(['poster',scope,row.poster.id]))
            return bad('无法核对海报的原角色和聊天。');
        return {valid:true};
    }
    if(row.source==='manual')return row.scope===scope?{valid:true,source:{key:'manual',text:'',index:null}}:
        bad('旧手写图没有保存所属聊天。');
    if(!Number.isInteger(row.index))return bad('缺少原楼层记录。');
    try{
        let s=sourceAt(ctx,row.index);
        if(s.key!==row.source||s.text!==row.text||row.replyRevision&&s.replyRevision!==row.replyRevision||
            row.readingPolicy&&s.readingPolicy!==row.readingPolicy)return bad('原楼层、回复版本或正文读取规则有变化。请切回原版本。');
        if(row.passage)s=withPassage(s,row.passage);
        return {valid:true,source:{...s,moment:row.moment}};
    }catch{return bad('找不到当时的正文或选段。原图仍可查看和下载。');}
}
const short=id=>String(id??'').slice(-8);
export function traceLines(row,origin){
    const lines=[];
    const add=(label,value)=>{if(value!==undefined&&value!==null&&value!=='')lines.push([label,String(value)]);};
    if(row.poster){
        const design=row.posterDesign;
        add('角色',row.poster.name+' · '+row.poster.id);
        const a=row.archiveSnapshot?.archiveSource;
        add('档案',a?.messageId!=null?'第 '+a.messageId+' 楼'+(a.swipe!=null?' · 回复 '+(a.swipe+1):''):a?.revision!=null?'修订 '+a.revision:row.archiveSnapshot?'已保留人物快照':'旧作没有人物快照');
        add('构图',PORTRAIT_COMPOSITIONS[design?.composition]?.label);
        add('造型',design?.outfitId?[design.outfit?.name,design.outfitId].filter(Boolean).join(' · '):design?'沿用当时的角色设定':'未记录');
        add('海报要求',design?.brief);
        for(const ref of design?.referenceSources??[])add('参考用途',[PORTRAIT_REFERENCE_TYPES[ref.type],ref.workId||ref.id].filter(Boolean).join(' · '));
    }else if(row.source==='manual')add('来源','手写提示词');
    else{
        let swipe;
        try{swipe=JSON.parse(row.source)[4];}catch{}
        add('来源',Number.isInteger(row.index)?'第 '+row.index+' 楼'+(Number.isInteger(swipe)?' · 回复 '+(swipe+1):''):'旧作未记录楼层');
        if(row.passage){
            for(const r of row.passage.ranges??[row.passage])add('选段 '+(r.start+1)+'–'+r.end,r.text);
        }else add('正文',origin.source?.visualText||'当前无法核对当时的可读正文');
        if(row.group)add('分组',row.group.label||row.group.id||row.group.groupId);
        const seen=new Set();
        for(const p of row.moment?.people??[]){
            seen.add(p.id);
            add('档案',[p.name,p.id,p.floor!=null?'第 '+p.floor+' 楼':'',p.swipe!=null?'回复 '+(p.swipe+1):''].filter(Boolean).join(' · '));
        }
        for(const c of row.requestPlan?.characters??[]){
            const id=c.archiveId||c.id;
            if(!seen.has(id))add('画面人物',[c.label,c.archiveId].filter(Boolean).join(' · '));
        }
    }
    add('画风',row.requestStyle?.name||row.styleName||row.styleTrace?.name||'未单独记录');
    if(row.requestStyle?.borrowedFrom)add('借用自',row.requestStyle.borrowedFrom);
    add('画师串',row.requestStyle?.artist?.positive||row.artistString?.positive);
    add('绘制',[row.imageProtocol,row.model,row.resultSize?.width&&row.resultSize?.height?row.resultSize.width+' × '+row.resultSize.height:''].filter(Boolean).join(' · '));
    if(row.regionEdit)add('局部修改',row.regionEdit.instruction);
    add('作品编号',row.id);
    add('上一版',row.parentId||row.regionEdit?.originalId);
    return lines;
}
export function versionLabels(records,selected){
    const index=new Map(records.map((v,i)=>[v.id,i+1]));
    return records.map((v,i)=>{
        const parent=v.parentId||v.regionEdit?.originalId;
        const from=parent?(index.has(parent)?'从第 '+index.get(parent)+' 版修改':'上版未找到'):
            v.id===v.seriesId||!v.seriesId?'初稿':'同系列';
        return {id:v.id,selected:v.id===selected,label:'第 '+(i+1)+' 版 · '+from+' · '+short(v.id)};
    });
}
export function createWorkTrace({document,field,context,pictures,choose,busy}){
    let turn=0;
    function reset(){turn++;field('workVersions').replaceChildren();field('workSource').replaceChildren();}
    function show(row){
        reset();if(!row)return;
        const own=turn,origin=pictureOrigin(row,context()),dest=field('workSource');
        field('workOriginState').textContent=origin.valid?'':origin.reason;
        field('workOriginState').hidden=origin.valid;
        for(const [k,v] of traceLines(row,origin)){
            const label=document.createElement('dt'),value=document.createElement('dd');
            label.textContent=k;value.textContent=v;dest.append(label,value);
        }
        const list=field('workVersions');
        if(!row.id)return;
        list.textContent='正在读取版本…';
        void pictures.imageVersions(row).then(versions=>{
            if(own!==turn)return;
            if(!versions.some(v=>v.id===row.id))versions.push(row);
            const buttons=versionLabels(versions,row.id).map(v=>{
                const button=document.createElement('button');button.type='button';button.dataset.versionId=v.id;
                button.textContent=v.label;button.setAttribute('aria-pressed',String(v.selected));
                button.onclick=async()=>{
                    if(v.selected||busy()||own!==turn)return;
                    button.disabled=true;
                    try{
                        const selected=await pictures.getImage(v.id);
                        if(own!==turn||busy())return;
                        if(!selected?.blob||selected.scope!==row.scope||selected.cardKey!==row.cardKey||
                            (selected.seriesId||selected.id)!==(row.seriesId||row.id))throw Error('原版本已失效，请刷新作品库。');
                        choose(selected);
                    }catch(e){if(own===turn)list.textContent=e.message;}
                    finally{button.disabled=false;}
                };
                return button;
            });
            list.replaceChildren(...buttons);
        }).catch(()=>{if(own===turn)list.textContent='暂时无法读取其他版本。原图仍可查看和下载。';});
    }
    return {show,reset};
}
