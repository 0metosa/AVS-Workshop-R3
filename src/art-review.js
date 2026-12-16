export function artReviewMarkup(prefix){return `<details class="studio-card studio-stack"><summary>检查成图与局部返工</summary><p class="studio-note">视觉模型给出可核对的问题与修复建议；检查不会自动重画。</p><button type="button" data-field="${prefix}Review" data-lock>检查当前成图 · 不生图</button><div class="studio-stack" data-field="${prefix}ReviewResult" role="status"></div></details>`;}
export function normalizeArtReview(raw){
    if(!Array.isArray(raw?.issues)||raw.issues.length>20)throw Error('审图模型未返回有效问题清单。');
    return {summary:typeof raw.summary==='string'?raw.summary:'',issues:raw.issues.map(issue=>{
        if(typeof issue.description!=='string'||typeof issue.suggestion!=='string')throw Error('审图意见缺少可执行说明。');
        const region=issue.region;if(region!==undefined&&(!Array.isArray(region)||region.length!==4||!region.every(n=>Number.isFinite(n)&&n>=0&&n<=1000)||region[2]<=region[0]||region[3]<=region[1]))throw Error('审图区域坐标无效。');
        return {description:issue.description,suggestion:issue.suggestion,region,severity:issue.severity==='major'?'major':'minor'};
    })};
}
export function createArtReview({document,field,prefix,getCurrent,analyze,edit,run,busy,status}){
    let epoch=0;
    function bind(){field(prefix+'Review').onclick=()=>run(async signal=>{
        const token=++epoch,row=await getCurrent();if(!row?.blob)throw Error('请先生成并选择成图。');
        const result=await analyze(row,signal);signal.throwIfAborted();const selected=await getCurrent();
        if(token!==epoch||selected?.id!==row.id)throw Error('成图已切换，旧审图结果未写入新作品。');
        const root=field(prefix+'ReviewResult'),summary=document.createElement('p');summary.textContent=result.summary;root.replaceChildren(summary);
        for(const issue of result.issues){
            const card=document.createElement('div'),text=document.createElement('p');card.className='studio-card';text.textContent=(issue.severity==='major'?'重点检查：':'可改进：')+issue.description+'\n建议：'+issue.suggestion;card.append(text);
            if(issue.region){const button=document.createElement('button');button.type='button';button.textContent='查看此区域并填写修复要求';button.onclick=async()=>{
                if(busy())return;try{const current=await getCurrent();if(current?.id!==row.id)throw Error('原图已切换，请重新检查。');await edit(row,{instruction:issue.suggestion,region:issue.region});}catch(error){status(error.message,'warning');}
            };card.append(button);}root.append(card);
        }
    });}
    return {bind,invalidate(){epoch++;field(prefix+'ReviewResult')?.replaceChildren();}};
}
