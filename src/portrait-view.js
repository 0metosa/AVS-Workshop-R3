import {portraitMark} from './daily/interface.js';
import {portraitOwner,sharingMode,createPortraitReuse,referenceSourceMarkup,portraitText,resetPortraitDraft,transferLayout,checkPortraitPixels} from './portrait/reuse.js';
import {exportPortraitDesign,importPortraitDesign} from './portrait-transfer.js';
import {PORTRAIT_COMPOSITIONS,recommendPortrait,assertPortraitOutfit,portraitWardrobe,wardrobeLabel,PORTRAIT_FIELDS,PORTRAIT_REFERENCE_TYPES,PORTRAIT_PLAN_FIELDS,portraitDraftKey,portraitDesign,portraitPlanValues,editPortraitPlan,referenceSignature} from './portrait-project.js';
import {createReferenceSelector} from './reference-selection.js';
import {studioIcon} from './studio-icons.js';
import {assertParent,frozenDesign,resumePortrait} from './portrait/receipt.js';

export function portraitWorkbenchMarkup(){
    return `<div class="studio-stack" data-field="portraitWorkbench">
      <div class="studio-card studio-stack" data-field="portraitPending" hidden>
        <p class="studio-note" data-field="portraitPendingNote"></p>
        <button type="button" data-field="portraitTasks" data-lock>去任务页处理</button>
      </div>
      <div class="studio-row" data-field="portraitVersion" hidden>
        <span class="studio-note">续作会另存，保留原图</span>
        <button type="button" data-field="portraitDetach" data-lock>改为独立作品</button>
      </div>
      <div data-field="portraitCompositionBox" class="studio-stack">
        <div class="avs-portrait-intent">
          <strong>构图</strong>
          <button type="button" data-lock data-field="portraitRecommend" hidden>恢复推荐</button>
        </div>
        <div role="group" aria-label="构图" class="avs-portrait-choices">
          ${Object.entries(PORTRAIT_COMPOSITIONS).map(([key,c])=>`<button type="button" data-lock data-portrait-composition="${key}" aria-pressed="false">${portraitMark(key)}${c.label}</button>`).join('')}
        </div>
        <p class="studio-note" role="status" data-field="portraitCompositionHint"></p>
      </div>
      <div class="avs-portrait-options">
        <label hidden>拍摄造型<select data-field="portraitOutfit" data-lock><option value="">当前穿搭</option><option value="design">按参考与要求设计</option></select></label>
        <label>画面方向<select data-field="portraitAspect" data-lock><option value="portrait">竖向</option><option value="landscape">横向</option><option value="square">正方形</option></select></label>
        <div class="studio-stack"><button type="button" data-field="portraitWardrobeOpen" data-lock>选择套装</button><button type="button" data-field="portraitOutfitClear" data-lock hidden>恢复当前穿搭</button></div>
      </div>
      <p data-field="portraitOutfitSelected" class="studio-note"></p><p data-field="portraitWardrobeStatus" class="studio-note"></p>
      <label class="studio-check"><input type="checkbox" data-field="portraitManual" data-lock>手动编写提示词</label>
      <p class="studio-note" data-field="portraitModeStatus">按角色档案编写，审阅后再生成。</p>
      <details class="studio-card"><summary>分项编辑镜头、姿势、光影与造型</summary><div class="studio-stack">${Object.entries(PORTRAIT_FIELDS).map(([key,label])=>`<label>${label}<textarea rows="2" data-portrait-design="${key}" data-lock placeholder="填写的内容优先保留；留空由 AI 设计"></textarea></label>`).join('')}</div></details>
      <details class="studio-card studio-stack"><summary>复用创作模板（可选）</summary><label>已有模板<select data-field="portraitTemplate"><option value="">请选择模板</option></select></label><div class="studio-row"><button type="button" data-field="portraitTemplateLoad" data-lock>载入模板</button><button type="button" data-field="portraitTemplateDelete" data-lock>删除模板</button></div><label>模板名称（选填）<input data-field="portraitTemplateName" data-lock placeholder="留空使用本次需求摘要"></label><button type="button" data-field="portraitTemplateSave" data-lock>将当前设计和参考另存模板</button><div class="studio-row"><button type="button" data-field="portraitDesignExport" data-lock>导出当前海报设计</button><label class="studio-file-button">导入海报设计<input type="file" data-field="portraitDesignImport" accept="application/json,.json" data-lock></label></div><button type="button" data-field="portraitTemplateUndo" data-lock hidden>撤销本次模板载入</button></details><h4>参考图片</h4>${referenceSourceMarkup()}
      <details class="studio-card"><summary>按用途批量添加（12 类）</summary><div class="studio-reference-entries">${Object.entries(PORTRAIT_REFERENCE_TYPES).map(([key,label])=>`<label class="studio-reference-entry">${studioIcon(key)}<strong>${label}</strong><span>添加图片 · 可多张</span><input type="file" accept="image/png,image/jpeg,image/webp,image/avif" multiple data-portrait-upload="${key}" aria-label="${label}参考图片，可多张" data-lock></label>`).join('')}</div>
      </details><details class="studio-reference-help"><summary>参考图用法与容量</summary><p class="studio-note">同图可复用到多个分类；综合入口可自由指定任意内容、整体场景或人物替换。涂选只用于提取，不修改原图或角色档案。最多 24 个参考任务、总原图 96 MiB，单图 16 MiB。</p></details>
      <div class="studio-stack" data-field="portraitReferences"></div>
      <button type="button" class="studio-primary" data-field="portraitAnalyze" data-lock>编写提示词并审阅</button>
      <p class="studio-note" data-field="portraitAnalysisStatus" role="status"></p>
      <div class="studio-stack" data-field="portraitPreview" hidden>
        <p class="studio-note" data-field="portraitSummary"></p><pre class="studio-prompt-view" data-field="portraitAdopted"></pre>
        <details class="studio-card"><summary>编辑提示词方案 · 修改后更新发送预览</summary><div class="studio-stack" data-field="portraitPlanEditor"></div></details>
        <button type="button" data-field="portraitRecompile" data-lock>更新并审阅提示词</button>
        <button type="button" data-field="portraitRestorePlan" data-lock>恢复本轮 AI 方案 · 清除手动修改</button>
        <label>发送预览（在审阅弹窗中编辑）<textarea rows="12" readonly data-field="portraitWirePreview"></textarea></label>
        <p class="studio-note">参考图片供视觉提示词 API 分析，本流程不把它们自动发送到生图 API。已选画风原图仍按画风设置发送；具体采用情况见此预览。ComfyUI 实际画幅由工作流决定。</p>
      </div></div>`;
}

export function createPortraitView({host,field,library,scope,person,busy,run,uniqueId,readWardrobe,onAnalyze,onPrepare,onGenerate,environmentKey,status,selectionEditor,cardKey=()=>null,templates=()=>[],saveTemplates=()=>{},confirm=async()=>true,download=()=>{},isOpen=()=>true,pending,openTasks,temporaryStyleKey=()=>''}) {
    const {document,Option}=host,selector=selectionEditor??createReferenceSelector(host);let current,epoch=0,wardrobeDialog;
    const wrapper=()=>field('portraitWorkbench');
    const reuse=createPortraitReuse({host,field,library,cardKey,active:()=>current,
        isCurrent:t=>valid(t)&&!busy(),changed,paintReferences,uniqueId,status});
    const valid=t=>!!t&&t===current&&t.scope===scope()&&t.id===person()&&t.cardKey===cardKey();
    const ready=t=>{try{return valid(t)&&t.prepared?.revision===t.draft.revision&&t.prepared.environment===environmentKey()&&!!field('posterBrief').value.trim();}catch{return false;}};
    function availability(){
        if(field('posterMake'))field('posterMake').disabled=!!busy()||!ready(current);
        if(field('portraitAnalyze'))field('portraitAnalyze').disabled=!!busy()||!valid(current)||!field('posterBrief').value.trim();
        field('portraitVersion').hidden=!valid(current)||!current.draft.parent;
        if(!valid(current))field('portraitPending').hidden=true;
    }
    const styleChanged=t=>!t.draft.design.manual&&(t.draft.result?.temporaryStyleKey||'')!==temporaryStyleKey();
    async function inspectPending(t){
        if(!pending||!valid(t))return;
        const check=t.pendingCheck={};
        const rows=await pending().catch(()=>null);
        if(!valid(t)||t.pendingCheck!==check)return;
        if(!rows){
            field('portraitPending').hidden=false;
            return field('portraitPendingNote').textContent='无法读取本机任务。草稿可以编辑，暂不提交。';
        }
        const row=rows.find(r=>r.poster?.scope===t.scope&&r.poster.id===t.id&&r.card===t.cardKey);
        field('portraitPending').hidden=!row;
        if(!row)return;
        const text=row.state==='ready'?(row.volatile?'原图仅当前页可取，请先下载。':'已回图，请只补保存。'):
            row.remote?'已受理，请按原编号取回。':'上次提交状态未知，请先核对服务端。';
        field('portraitPendingNote').textContent=text;
        return text;
    }
    async function checkBefore(t){
        const held=await inspectPending(t);
        if(!valid(t))throw Error('角色已切换，请重新打开本次海报。');
        if(held)throw Error(held+' 到任务页处理，未发出新请求。');
    }
    function save(t){
        t.saveRequested=true;if(t.saving)return t.write;t.saving=true;
        t.write=t.write.catch(()=>{}).then(async()=>{
            while(t.saveRequested){t.saveRequested=false;
                const record={...(t.cardKey?{cardKey:t.cardKey}:{}),draft:structuredClone(t.draft),assets:[...t.assets].map(([id,blob])=>({id,blob}))};
                const stored=await library.commitPosterProject(t.key,record,t.storageRevision);t.storageRevision=stored.storageRevision;t.unsaved=false;
            }
        }).catch(error=>{t.saveRequested=false;t.unsaved=true;if(valid(t))field('portraitAnalysisStatus').textContent='草稿尚未保存：'+error.message+'。当前内容仍保留在本窗口。';}).finally(()=>{t.saving=false;});
        return t.write;
    }
    function changed(t,planOnly=false){if(!valid(t))return;t.draft.revision++;if(!planOnly){t.draft.analysisDirty=true;for(const ref of t.draft.references)if(!ref.include?.trim())delete ref.analysis;}t.prepared=undefined;field('portraitAnalysisStatus').textContent='方案已修改，请分析或更新发送预览。';availability();void save(t);}
    function formDesign(t){
        const fields=Object.fromEntries([...wrapper().querySelectorAll('[data-portrait-design]')].map(el=>[el.dataset.portraitDesign,el.value]));
        const outfitId=field('portraitOutfit').value,prior=t.draft.design;
        const brief=field('posterBrief').value,manual=field('portraitManual').checked;
        const composition=prior.compositionMode==='manual'||manual?prior.composition:recommendPortrait(brief);
        const aspect=prior.aspectMode==='manual'||manual?field('portraitAspect').value:PORTRAIT_COMPOSITIONS[composition].aspect;
        const outfit=outfitId===prior.outfitId&&prior.outfit?prior.outfit:t.outfits.find(o=>o.outfit_id===outfitId);
        return portraitDesign({manual,brief,fields,aspect,aspectMode:prior.aspectMode,
            composition,compositionMode:prior.compositionMode,outfitId,
            outfit:outfitId&&outfitId!=='design'?outfit:undefined,promptOverrides:t.draft.planEdits});
    }
    function paintComposition(t){
        const d=t.draft.design,preset=PORTRAIT_COMPOSITIONS[d.composition],auto=d.compositionMode!=='manual';
        field('portraitCompositionBox').hidden=!!d.manual;
        field('portraitAspect').value=d.aspect;
        for(const b of wrapper().querySelectorAll('[data-portrait-composition]'))
            b.setAttribute('aria-pressed',String(b.dataset.portraitComposition===d.composition));
        field('portraitRecommend').hidden=auto&&d.aspectMode!=='manual';
        field('portraitCompositionHint').textContent=(auto?'推荐':'已选')+'「'+preset.label+'」'+preset.hint+
            (d.aspectMode==='manual'?' 保留手选方向。':'')+
            (t.draft.planEdits?.framing?' 已有手改景别，选择构图将替换该项。':'');
    }
    function paintOutfitChoices(t){
        const d=t.draft.design,select=field('portraitOutfit');
        const choices=[new Option('当前穿搭',''),new Option('按本次参考与要求设计','design'),
            ...t.outfits.map(o=>new Option(wardrobeLabel(o),o.outfit_id))];
        if(d.outfitId&&d.outfitId!=='design'&&!t.outfits.some(o=>o.outfit_id===d.outfitId)){
            choices.push(new Option(d.outfit?'已选快照':'套装明细缺失',d.outfitId));
        }
        select.replaceChildren(...choices);select.value=d.outfitId;
    }
    function paintReferences(t){
        if(valid(t))reuse.paintLoan(t);
        if(!valid(t))return;
        for(const url of t.urls??[])host.URL.revokeObjectURL(url);t.urls=new Set();
        field('portraitReferences').replaceChildren(...t.draft.references.map(ref=>{
            const card=document.createElement('div');card.className='studio-card studio-stack';
            const title=document.createElement('strong');title.textContent=ref.fileName+' · '+PORTRAIT_REFERENCE_TYPES[ref.type];card.append(title);
            const original=t.assets.get(ref.assetId);
            if(!original?.size){
                const warn=document.createElement('p'),remove=document.createElement('button');
                warn.textContent='参考原图已丢失，请移除后重新选择。';remove.type='button';remove.dataset.lock='';remove.textContent='移除此参考';
                remove.onclick=()=>{if(!valid(t)||busy())return;t.draft.references=t.draft.references.filter(v=>v!==ref);changed(t);paintReferences(t);};
                card.append(warn,remove);return card;
            }
            const image=document.createElement('img'),url=host.URL.createObjectURL(original);t.urls.add(url);image.className='studio-reference-thumb';image.alt=ref.fileName;image.loading='lazy';image.decoding='async';image.src=url;image.onload=image.onerror=()=>{host.URL.revokeObjectURL(url);t.urls.delete(url);};card.append(image);
            for(const [key,labelText] of [['include','参考／采用什么'],['exclude','不要带入什么（选填）']]){
                const label=document.createElement('label'),input=document.createElement('textarea');label.textContent=labelText;input.rows=2;input.value=ref[key]??'';input.disabled=busy();input.dataset.lock='';
                input.onchange=()=>{if(!valid(t)||busy())return;ref[key]=input.value;changed(t);};label.append(input);card.append(label);
            }
            const row=document.createElement('div');row.className='studio-row';
            const select=document.createElement('select');select.setAttribute('aria-label','复用到分类');select.append(...Object.entries(PORTRAIT_REFERENCE_TYPES).map(([id,text])=>new Option(text,id)));select.value=ref.type;select.disabled=busy();select.dataset.lock='';row.append(select);
            for(const [label,action] of [
                ['复用到所选分类',()=>{if(t.draft.references.length>=24)throw Error('最多 24 个参考任务。');t.draft.references.push({...structuredClone(ref),id:uniqueId(),type:select.value,analysis:undefined,regions:[]});changed(t);paintReferences(t);}],
                ['涂抹指定区域',()=>selector.open(t.assets.get(ref.assetId),ref.regions,async regions=>{if(!valid(t)||busy())throw Error('角色或任务已切换。');ref.regions=regions;changed(t);paintReferences(t);await save(t);if(t.unsaved)throw Error('本机保存未完成，选区仍保留在当前窗口，请重试保存。');},ref.fileName)],
                ['移除此参考',()=>{t.draft.references=t.draft.references.filter(r=>r!==ref);if(!t.draft.references.some(r=>r.assetId===ref.assetId))t.assets.delete(ref.assetId);changed(t);paintReferences(t);}]
            ]){const button=document.createElement('button');button.type='button';button.textContent=label;button.disabled=busy();button.dataset.lock='';button.onclick=()=>{if(!valid(t)||busy())return;Promise.resolve().then(action).catch(error=>status(error.message,'warning'));};row.append(button);}
            card.append(row);
            const note=document.createElement('p');note.className='studio-note';note.textContent=(ref.regions?.length?'已保存 '+ref.regions.length+' 个区域。 ':'')+
                (ref.analysis?.signature===referenceSignature(ref)?'提取：'+Object.values(ref.analysis.features).join('；'):'尚未分析最新要求。');card.append(note);return card;
        }));
    }
    function paintPlan(t){
        if(!t.draft.result?.plan)field('portraitPlanEditor').replaceChildren();
        const result=t.draft.result;field('portraitPreview').hidden=!result?.plan;if(!result?.plan)return;
        field('portraitSummary').textContent=result.summary??'';field('portraitAdopted').textContent=(result.adopted??[]).join('\n');
        const editorDetails=field('portraitPlanEditor').closest('details');if(editorDetails)editorDetails.hidden=t.draft.design.manual===true;
        if(t.draft.design.manual){field('portraitPlanEditor').replaceChildren();return;}
        const values={...portraitPlanValues(result.plan),...t.draft.planEdits};
        field('portraitPlanEditor').replaceChildren(...Object.entries(PORTRAIT_PLAN_FIELDS).map(([key,title])=>{
            const label=document.createElement('label'),input=document.createElement('textarea');label.textContent=title;input.value=values[key]??'';input.rows=2;input.dataset.portraitPlan=key;input.dataset.lock='';input.disabled=busy();
            input.oninput=input.onchange=()=>{(t.draft.planEdits??={})[key]=input.value;changed(t,true);};label.append(input);return label;
        }));
    }
    async function activate(){
        if(!valid(current)){
            field('portraitPending').hidden=true;
            field('portraitVersion').hidden=true;
            reuse.close();reuse.paintLoan(null);
            // Reset the visible form before the next owner is loaded, including a failed or empty selection.
            field('portraitManual').checked=false;paintMode();
            const blank={draft:{design:portraitDesign()},outfits:[]};
            paintComposition(blank);paintOutfitChoices(blank);
            for(const input of wrapper().querySelectorAll('[data-portrait-design]'))input.value='';
            for(const name of ['portraitWardrobeStatus','portraitOutfitSelected','portraitAnalysisStatus'])field(name).textContent='';
            field('portraitPlanEditor').replaceChildren();field('portraitOutfitClear').hidden=true;
            field('portraitTemplateUndo').hidden=true;field('portraitTemplateName').value='';
            field('portraitWirePreview').value='';field('portraitSummary').textContent='';field('portraitAdopted').textContent='';
        }
        const id=person(),selectedScope=scope(),selectedCard=cardKey(),request=++epoch;selector.dispose();wardrobeDialog?.remove();wardrobeDialog=undefined;
        if(!id||!selectedScope){for(const url of current?.urls??[])host.URL.revokeObjectURL(url);current=undefined;field('posterBrief').value='';field('portraitPreview').hidden=true;field('portraitReferences').replaceChildren();availability();return;}
        if(valid(current)){availability();await inspectPending(current);return;}
        for(const url of current?.urls??[])host.URL.revokeObjectURL(url);
        current=undefined;field('posterBrief').value='';field('portraitPreview').hidden=true;field('portraitReferences').replaceChildren();field('portraitAnalysisStatus').textContent='正在读取本角色海报草稿…';availability();
        const active=()=>request===epoch&&selectedScope===scope()&&selectedCard===cardKey()&&id===person();
        let key=portraitDraftKey(selectedScope,id),stored,wardrobe;
        const [saved,closet]=await Promise.allSettled([library.getPosterProject(key),readWardrobe(id)]);
        if(!active())return;
        if(saved.status!=='fulfilled'){status('读取海报草稿失败，原草稿未覆盖：'+saved.reason.message,'warning');return;}
        stored=saved.value;wardrobe=closet.status==='fulfilled'?closet.value:{ok:false,error:closet.reason.message};
        // Old drafts keep their key. Only fork on a confirmed card collision (e.g. a reused ST slot).
        if(stored?.cardKey&&stored.cardKey!==selectedCard){
            if(!selectedCard)throw Error('无法核对角色卡，原草稿未改动。请重新打开聊天。');
            key=JSON.stringify(['portrait',selectedScope,id,selectedCard]);
            stored=await library.getPosterProject(key);
            if(!active())return;
            if(stored&&stored.cardKey!==selectedCard)throw Error('草稿与当前角色卡不符，原草稿未改动。');
        }
        let outfits=[];
        try{outfits=portraitWardrobe(wardrobe,id);}catch(error){wardrobe={ok:false,error:error.message};}
        const t={id,scope:selectedScope,cardKey:selectedCard,key,assets:new Map((stored?.assets??[]).map(a=>[a.id,a.blob])),outfits,storageRevision:stored?.storageRevision??0,write:Promise.resolve(),
            draft:stored?.draft??{revision:0,design:portraitDesign(),references:[]}};
        current=t;
        field('posterBrief').maxLength=16000;
        field('portraitTemplateUndo').hidden=true;
        field('portraitTemplateName').value='';
        field('portraitWirePreview').value='';
        field('portraitWardrobeStatus').textContent=wardrobe?.ok===false?'衣橱读取未完成。'+wardrobe.error:
            t.outfits.length?'衣橱有 '+t.outfits.length+' 套可供查看。':'衣橱暂无套装，可按本次要求设计。';
        field('portraitAnalysisStatus').textContent=stored?'已打开这个角色的草稿，生成前需再次审阅。':'';
        restoreForm(t);paintTemplates();await inspectPending(t);
    }
    async function addFiles(type,files){
        const t=current;if(!valid(t)||busy())throw Error('请先选择角色并等待任务结束。');
        if(t.draft.references.length+files.length>24)throw Error('最多 24 个参考任务。');
        let bytes=[...t.assets.values()].reduce((s,b)=>s+b.size,0);
        const additions=[];
        for(const file of files){
            if(file.size>16*1024*1024||!/^image\/(png|jpeg|webp|avif)$/i.test(file.type))throw Error('参考图须为 PNG、JPEG、WebP 或 AVIF，单张不超过 16 MiB。');
            const hash=host.createImageBitmap&&host.crypto?.subtle?(await checkPortraitPixels(host,file)).hash:host.crypto?.subtle?Array.from(new Uint8Array(await host.crypto.subtle.digest('SHA-256',await file.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join(''):uniqueId();
            if(!valid(t)||busy())throw Error('上传期间角色或任务已切换。');
            if(!t.assets.has(hash)&&!additions.some(a=>a.assetId===hash))bytes+=file.size;if(bytes>96*1024*1024)throw Error('本写真参考原图总计超过 96 MiB，请移除部分原图。');
            additions.push({assetId:hash,blob:file,id:uniqueId(),type,fileName:file.name,bytes:file.size,include:'',exclude:'',regions:[]});
        }
        for(const {blob,...ref} of additions){t.assets.set(ref.assetId,blob);t.draft.references.push(ref);}changed(t);paintReferences(t);
    }
    async function analyze(signal){
        const t=current;if(!valid(t))throw Error('请先选择角色。');t.draft.design=formDesign(t);if(!t.draft.design.brief.trim())throw Error('请填写海报需求，或主动开启手动编写后填写完整提示词。');const revision=t.draft.revision;
        if(!t.draft.design.manual&&t.draft.design.outfitId&&t.draft.design.outfitId!=='design')
            assertPortraitOutfit(t.draft.design.outfit,t.id,t.draft.design.outfitId);
        const styleKey=t.draft.design.manual?'':temporaryStyleKey();
        const isCurrent=()=>valid(t)&&revision===t.draft.revision&&(t.draft.design.manual||styleKey===temporaryStyleKey());
        await checkBefore(t);signal.throwIfAborted();
        if(!isCurrent())throw Error('草稿或画风已变化，请重新编写。');
        if(!t.draft.design.manual){
            for(const ref of t.draft.references){
                const source=t.assets.get(ref.assetId);
                if(!source?.size)throw Error('参考原图已丢失，请移除后重新选择。');
                if(ref.workId)await checkPortraitPixels(host,source,ref.assetId);
            }
            if(t.draft.styleLoan&&t.draft.references.some(ref=>ref.type==='style'))
                throw Error('请保留一种画风来源。移除画风文字或看图借画风的参考后，再编写海报。');
            signal.throwIfAborted();if(!isCurrent())throw Error('角色或海报内容已变，请重新编写。');
        }
        const result=t.draft.design.manual?{plan:{base:t.draft.design.brief,negative:'',characters:[],userDirected:true},summary:'手动编写模式：档案已读取，最终文本由你决定。',adopted:[],conflicts:[]}:await onAnalyze(t.draft.styleLoan?{...t.draft.design,borrowedStyle:portraitText(t.draft.styleLoan)}:t.draft.design,t.draft.references,t.assets,signal,async results=>{
            if(!isCurrent())throw Error('海报草稿已改变，旧提取结果未覆盖新草稿。');
            for(const result of results){const ref=t.draft.references.find(r=>r.id===result.id);if(ref&&referenceSignature(ref)===result.signature)ref.analysis=result;}await save(t);paintReferences(t);
        });
        signal.throwIfAborted();if(!isCurrent())throw Error('海报草稿已改变，请重新分析。');
        if(result.conflicts?.length){field('portraitAnalysisStatus').textContent='请在要求或参考卡片中明确以下冲突后重试：\n'+result.conflicts.join('\n');return;}
        t.draft.result=styleKey?{...result,temporaryStyleKey:styleKey}:result;t.draft.originalPlan=structuredClone(result.plan);t.draft.resultRevision=revision;t.draft.analysisDirty=false;await save(t);
        if(!isCurrent())throw Error('保存期间角色或草稿已改变，请重新打开海报。');
        paintPlan(t);await prepare(signal);
        if(valid(t))await generatePrepared(t,signal);
    }
    async function prepare(signal){
        const t=current;if(!valid(t)||!t.draft.result?.plan)throw Error('请先分析得到海报方案。');
        await checkBefore(t);
        if(styleChanged(t))throw Error('本轮借用画风已改变，请重新编写后审阅。');
        // Editing design/references invalidates analysis; plan-only edits may be recompiled locally.
        if(t.draft.analysisDirty)throw Error('参考、造型或要求已改变，请重新分析以更新提示词。');
        const values=Object.fromEntries([...field('portraitPlanEditor').querySelectorAll('[data-portrait-plan]')].map(el=>[el.dataset.portraitPlan,el.value]));
        const plan=t.draft.design.manual?{...t.draft.result.plan,base:t.draft.design.brief}:editPortraitPlan(t.draft.result.plan,values),revision=t.draft.revision,environment=environmentKey();
        const parent=t.draft.parent;
        if(parent)assertParent(await library.getImage(parent.id),t,parent.id);
        if(t.draft.planEdits)t.draft.design.promptOverrides=structuredClone(t.draft.planEdits);
        const design=await frozenDesign(host,t.draft,{...t.draft.design,...(t.draft.result.archiveSeal?{archiveSeal:t.draft.result.archiveSeal}:{}),...(t.draft.styleLoan?{borrowedStyle:portraitText(t.draft.styleLoan)}:t.draft.result.borrowedStyle?{borrowedStyle:t.draft.result.borrowedStyle}:{})});
        if(!valid(t)||revision!==t.draft.revision||environment!==environmentKey())throw Error('预览期间角色、草稿或线路已改变，请重新更新预览。');
        const prepared=await onPrepare(plan,design,signal);signal.throwIfAborted();
        if(!valid(t)||revision!==t.draft.revision||environment!==environmentKey())throw Error('预览期间角色、草稿或线路已改变，请重新更新预览。');
        t.draft.result.plan=plan;t.draft.resultRevision=revision;t.planEdited=false;t.prepared={...prepared,revision,environment,parent};
        field('portraitWirePreview').value=prepared.preview;field('portraitAnalysisStatus').textContent='提示词已就绪，请核对后决定是否生成。';await save(t);availability();
    }
    async function generatePrepared(t,signal){
        if(!ready(t))throw Error('角色、草稿或线路已改变，请重新审阅。');
        await checkBefore(t);
        if(!ready(t))throw Error('角色、草稿或线路已改变，请重新审阅。');
        try{
            const result=await onGenerate(t.prepared,signal);
            if(valid(t)&&result?.promptReview){
                t.draft.lastApprovedPrompts=structuredClone(result.promptReview);t.draft.lastGeneratedImage=result.id;
                if(t.draft.parent&&result.id){
                    t.prepared.parent=t.draft.parent={id:result.id,seriesId:result.seriesId||result.id};
                }
                await save(t);
            }
            return result;
        }finally{if(valid(t))await inspectPending(t).catch(()=>{});}
    }
    function paintMode(){
        const manual=field('portraitManual').checked;field('portraitModeStatus').textContent=manual?'请填写完整提示词。跳过自动编写，不会自动加入档案、套装或分项参考。':'按角色档案编写，审阅后再生成。';
        field('portraitAnalyze').textContent=manual?'审阅手动提示词':'编写提示词并审阅';field('portraitRestorePlan').hidden=manual;
    }
    function paintOutfit(t){
        if(!valid(t))return;
        const {outfitId,manual,outfit}=t.draft.design;
        let label='沿用当前穿搭。';
        if(outfitId==='design')label='按本次要求和参考设计服装。';
        else if(outfitId){
            try{
                assertPortraitOutfit(outfit,t.id,outfitId);
                const live=t.outfits.find(o=>o.outfit_id===outfitId);
                const changed=!live||JSON.stringify(live)!==JSON.stringify(outfit);
                label=wardrobeLabel(outfit)+' · '+outfit.item_details.length+' 件。'+
                    (changed?'使用已存快照。衣橱已变或不可用，可重新选装。':'本次拍摄使用快照，不改档案。');
            }catch(error){label=error.message;}
        }
        field('portraitOutfitSelected').textContent=(manual?'仅供核对。':'')+label;
        field('portraitOutfitClear').hidden=!outfitId;
    }
    async function openWardrobe(){
        const t=current;if(!valid(t)||busy())return;
        const result=await readWardrobe(t.id);if(!valid(t)||busy())return;
        let outfits=[],problem;
        try{outfits=portraitWardrobe(result,t.id);}catch(e){problem=e.message;}
        const selected=field('portraitOutfit').value;
        wardrobeDialog?.remove();const modal=document.createElement('dialog');wardrobeDialog=modal;modal.className='studio-prompt-review studio-wardrobe-dialog';modal.setAttribute('aria-label','角色已有服装');
        modal.innerHTML='<header><h2>选择套装</h2><button type="button" aria-label="关闭衣橱">×</button></header><div class="studio-review-scroll studio-wardrobe-list"></div><footer><button type="button" data-wardrobe-back>返回</button><button type="button" class="studio-primary" data-wardrobe-use>确认选择</button></footer>';
        const list=modal.querySelector('.studio-wardrobe-list'),apply=modal.querySelector('[data-wardrobe-use]');
        const info=document.createElement('p');info.className='studio-note';
        info.textContent=(result?.name||'当前角色')+' · '+t.id+' · 仅对这张海报生效。'+(problem?' '+problem:'');list.append(info);
        const choices=[{outfit_id:'',name:'沿用当前穿搭'},{outfit_id:'design',name:'按本次要求与参考设计'},...outfits];
        let choice=choices.find(o=>o.outfit_id===selected);
        if(choice?.item_details&&JSON.stringify(choice)!==JSON.stringify(t.draft.design.outfit))choice=undefined;
        for(const outfit of choices){
            const group=document.createElement('div'),button=document.createElement('button'),title=document.createElement('span'),hint=document.createElement('small');
            button.type='button';button.dataset.wardrobeId=outfit.outfit_id;
            const isSaved=outfit.outfit_id&&outfit.outfit_id!=='design';
            title.textContent=isSaved?wardrobeLabel(outfit):outfit.name;
            const items=outfit.item_details??[];
            if(isSaved){
                try{assertPortraitOutfit(outfit,t.id,outfit.outfit_id);}
                catch(error){button.disabled=true;hint.textContent=error.message;if(choice===outfit)choice=undefined;}
            }
            button.setAttribute('aria-pressed',String(choice===outfit));
            if(items.length&&!button.disabled)hint.textContent=items.length+' 件 · '+items.map(item=>item.name||item.slot).join('、');
            button.append(title,hint);button.onclick=()=>{choice=outfit;apply.disabled=false;for(const b of list.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button));};group.append(button);
            if(items.length&&!button.disabled){const details=document.createElement('details'),summary=document.createElement('summary'),text=document.createElement('p');summary.textContent='查看完整套装明细';text.textContent=items.map(item=>[item.name,item.design?.fact,item.design?.prose].filter(Boolean).join('\n')).join('\n\n');details.append(summary,text);group.append(details);}
            list.append(group);
        }
        apply.disabled=!choice;
        const close=()=>{modal.close();modal.remove();if(wardrobeDialog===modal)wardrobeDialog=undefined;};
        modal.querySelector('header button').onclick=modal.querySelector('[data-wardrobe-back]').onclick=close;
        apply.onclick=()=>{
            if(!choice||!valid(t)||busy())return;
            t.outfits=outfits;
            t.draft.design.outfitId=choice.outfit_id;
            if(choice.item_details)t.draft.design.outfit=structuredClone(choice);else delete t.draft.design.outfit;
            paintOutfitChoices(t);field('portraitOutfit').onchange();close();
        };document.body.append(modal);modal.showModal();
    }
    function paintTemplates(){
        const value=field('portraitTemplate').value;field('portraitTemplate').replaceChildren(new Option('请选择模板',''),...templates().map(t=>new Option(t.name,t.key)));field('portraitTemplate').value=value;
    }
    function restoreForm(t){
        field('portraitWirePreview').value='';field('portraitSummary').textContent='';field('portraitAdopted').textContent='';
        reuse.paintLoan(t);
        t.draft.design=portraitDesign(t.draft.design);
        field('posterBrief').value=t.draft.design.brief;field('portraitManual').checked=t.draft.design.manual===true;field('portraitAspect').value=t.draft.design.aspect;
        for(const input of wrapper().querySelectorAll('[data-portrait-design]'))input.value=t.draft.design.fields[input.dataset.portraitDesign]??'';
        paintOutfitChoices(t);paintComposition(t);paintMode();paintOutfit(t);paintReferences(t);paintPlan(t);availability();
    }
    async function saveTemplate(){
        const t=current;if(!valid(t)||busy())return;t.draft.design=formDesign(t);if(!t.draft.design.brief.trim())throw Error('先填写海报需求，再保存模板。');
        const key=JSON.stringify(['portrait-template',uniqueId()]),name=field('portraitTemplateName').value.trim()||t.draft.design.brief.slice(0,32);
        const revision=t.draft.revision,owner=await portraitOwner(host,t,cardKey());
        if(!valid(t)||busy()||t.draft.revision!==revision)throw Error('已切换角色或草稿，请再次保存。');
        await library.commitPosterProject(key,{draft:structuredClone(t.draft),assets:[...t.assets].map(([id,blob])=>({id,blob})),sourceCharacterId:t.id,portraitOwner:owner,name},0);
        saveTemplates([...templates(),{key,name}]);if(!valid(t))return;paintTemplates();field('portraitTemplate').value=key;field('portraitAnalysisStatus').textContent='模板已保存，包含需求、套装快照、参考原图和选区。';
    }
    async function loadTemplate(){
        const t=current,key=field('portraitTemplate').value;if(!valid(t)||busy()||!key)return;const saved=await library.getPosterProject(key);if(!valid(t)||busy())return;if(!saved?.draft)throw Error('模板资料已不可用。');
        await applyProject(t,saved);
    }
    async function applyProject(t,saved){
        const revision=t.draft.revision,owner=await portraitOwner(host,t,cardKey());
        const current=()=>valid(t)&&!busy()&&revision===t.draft.revision;
        if(!current())return;
        const mode=sharingMode(saved,t,owner);
        let draft,assets;
        if(mode==='composition'){
            const choice=await reuse.chooseLayout(t,saved);if(!choice||!current())return;
            const design=transferLayout(formDesign(t),saved.draft.design,choice.includeAspect);
            draft=resetPortraitDraft(t.draft,design,revision+1);assets=new Map(t.assets);
        }else{
            const design=portraitDesign(saved.draft.design);
            design.manual=false;
            draft=resetPortraitDraft(saved.draft,design,revision+1);
            assets=new Map((saved.assets??[]).map(a=>[a.id,a.blob]));
            for(const ref of draft.references){
                const original=assets.get(ref.assetId);
                if(!original?.size)throw Error('模板原图已丢失，当前设计未改动。');
                if(host.createImageBitmap&&host.crypto?.subtle)await checkPortraitPixels(host,original,/^[a-f0-9]{64}$/i.test(ref.assetId)?ref.assetId:undefined);
            }
        }
        if(!current())return;
        t.undoTemplate={draft:structuredClone(t.draft),assets:new Map(t.assets)};
        t.draft=draft;t.assets=assets;t.prepared=undefined;restoreForm(t);field('portraitTemplateUndo').textContent='撤销本次模板载入';field('portraitTemplateUndo').hidden=false;await save(t);
        if(valid(t)&&!t.unsaved)field('portraitAnalysisStatus').textContent=mode==='composition'?'已按选择复用构图。请填写当前角色的要求，重新编写并审阅。':'已载入当前角色的模板，请重新编写并审阅。手写模式需自行开启。';
    }
    async function resumeWork(row){
        const t=current;
        if(!valid(t)||!isOpen()||busy())throw Error('请先打开这张海报所属人物的创作页。');
        assertParent(row,t,row.id);
        const revision=t.draft.revision;
        const verify=()=>{
            if(!valid(t)||!isOpen()||revision!==t.draft.revision)throw Error('人物或草稿已变化，未载入旧海报。');
        };
        return run(async signal=>{
            await checkBefore(t);await t.write;verify();
            if(t.unsaved)throw Error('当前草稿尚未保存，请先处理保存问题。');
            const read=()=>library.getImage(row.id);
            const stored=await read();
            assertParent(stored,t,row.id);
            const {draft,assets,reasons}=await resumePortrait(host,library,t,stored);
            verify();
            const note=['为 '+stored.poster.name+' 另存一个版本。保留原图，载入后可撤销。',
                t.draft.design.brief||t.draft.references.length?'将替换当前海报草稿。':'',
                '载入 '+draft.references.length+' 项参考。'+(draft.styleLoan?'沿用原稿借用的画风文字。':'画风和线路按当前选择。'),
                ...reasons,reasons.length?'确认后将略过缺失项，需重新编写并审阅。':'生成前需重新审阅。'].filter(Boolean).join('\n');
            if(!await confirm(note,{title:'继续编辑海报',accept:reasons.length?'略过缺失项并载入':'载入原稿'}))return false;
            verify();signal?.throwIfAborted();
            assertParent(await read(),t,row.id);
            verify();signal?.throwIfAborted();
            const saved=await library.commitPosterProject(t.key,{cardKey:t.cardKey,draft,assets:[...assets].map(([id,blob])=>({id,blob}))},t.storageRevision);
            t.storageRevision=saved.storageRevision;
            verify();
            t.undoTemplate={draft:t.draft,assets:t.assets};
            t.draft=draft;t.assets=assets;t.prepared=undefined;restoreForm(t);
            field('portraitTemplateUndo').textContent='撤销载入原稿';field('portraitTemplateUndo').hidden=false;
            field('portraitAnalysisStatus').textContent='已打开原稿。'+(reasons.length?'另有参考缺失，需重新编写。':'按当前设置重新审阅。')+' 可在模板内撤销载入。';
            return true;
        },true);
    }
    function bind(){
        reuse.bind();
        field('portraitTasks').onclick=()=>{if(!busy()&&valid(current))openTasks?.();};
        field('portraitDetach').onclick=()=>{
            const t=current;if(!valid(t)||busy()||!t.draft.parent)return;
            delete t.draft.parent;changed(t,true);
            field('portraitAnalysisStatus').textContent='下一张将另存为独立作品，当前内容已保留。';
        };
        for(const input of wrapper().querySelectorAll('[data-portrait-upload]'))input.onchange=()=>{const files=[...input.files];input.value='';void addFiles(input.dataset.portraitUpload,files).catch(error=>status(error.message,'warning'));};
        const designChanged=()=>{
            const t=current;if(!valid(t)||busy())return;
            try{t.draft.design=formDesign(t);}
            catch(error){changed(t);field('portraitAnalysisStatus').textContent=error.message;return;}
            t.planEdited=false;paintComposition(t);paintOutfit(t);changed(t);
        };
        const selectComposition=composition=>{
            const t=current;if(!valid(t)||busy())return;
            const d=t.draft.design;
            d.compositionMode=composition?'manual':'auto';
            d.composition=composition||recommendPortrait(d.brief);
            if(!composition)d.aspectMode='auto';
            if(t.draft.planEdits)delete t.draft.planEdits.framing;
            designChanged();
        };
        for(const button of wrapper().querySelectorAll('[data-portrait-composition]'))
            button.onclick=()=>selectComposition(button.dataset.portraitComposition);
        field('portraitRecommend').onclick=()=>selectComposition();
        for(const input of wrapper().querySelectorAll('[data-portrait-design]'))input.oninput=input.onchange=designChanged;
        field('posterBrief').oninput=field('posterBrief').onchange=designChanged;
        field('portraitAspect').onchange=()=>{if(!valid(current)||busy())return;current.draft.design.aspectMode='manual';designChanged();};
        field('portraitOutfit').onchange=designChanged;
        field('portraitAnalyze').onclick=()=>run(analyze);
        field('portraitRecompile').onclick=()=>run(async signal=>{await prepare(signal);if(ready(current))await generatePrepared(current,signal);});
        field('portraitRestorePlan').onclick=()=>{const t=current;if(!valid(t)||busy()||!t.draft.originalPlan)return;t.draft.planEdits={};t.draft.result.plan=structuredClone(t.draft.originalPlan);changed(t,true);paintPlan(t);};
        field('portraitDesignExport').onclick=()=>void(async()=>{const t=current;if(!valid(t)||busy())return;t.draft.design=formDesign(t);const blob=await exportPortraitDesign({draft:t.draft,assets:[...t.assets].map(([id,blob])=>({id,blob})),sourceCharacterId:t.id,portraitOwner:await portraitOwner(host,t,cardKey())});if(!valid(t))return;download(blob,'AVS-portrait-design.json');})().catch(error=>status(error.message,'warning'));
        field('portraitDesignImport').onchange=()=>{const input=field('portraitDesignImport'),file=input.files?.[0];input.value='';if(!file||busy())return;void(async()=>{if(file.size>192*1024*1024)throw Error('海报设计文件过大。');const t=current,saved=importPortraitDesign(await file.text());if(valid(t)&&!busy())await applyProject(t,saved);})().catch(error=>status(error.message,'warning'));};
        for(const [name,action]of [['portraitTemplateSave',saveTemplate],['portraitTemplateLoad',loadTemplate]])field(name).onclick=()=>void action().catch(error=>status(error.message,'warning'));
        field('portraitTemplateDelete').onclick=async()=>{const key=field('portraitTemplate').value;if(!key||busy())return;if(!await confirm('删除所选模板？当前草稿会保留。',{title:'删除模板',accept:'删除',danger:true}))return;await library.removePosterProject(key);saveTemplates(templates().filter(t=>t.key!==key));paintTemplates();};
        field('portraitTemplateUndo').onclick=()=>{const t=current;if(!valid(t)||busy()||!t.undoTemplate)return;t.draft=t.undoTemplate.draft;t.assets=t.undoTemplate.assets;t.undoTemplate=undefined;t.prepared=undefined;restoreForm(t);field('portraitTemplateUndo').hidden=true;void save(t);};
        field('portraitManual').onchange=()=>{paintMode();designChanged();};field('portraitWardrobeOpen').onclick=()=>void openWardrobe().catch(error=>status(error.message,'warning'));field('portraitOutfitClear').onclick=()=>{field('portraitOutfit').value='';paintOutfit(current);designChanged();};
        field('portraitPlanEditor').addEventListener('change',()=>{if(current)current.planEdited=true;});
        field('posterMake').textContent='确认提示词并生成海报';field('posterMake').onclick=()=>run(async signal=>{
            const t=current;if(!ready(t))throw Error('请先分析并浏览当前线路的最终提示词。');await generatePrepared(t,signal);availability();
        });
    }
    return {bind,activate,availability,resumeWork,
        hasStyleReference:()=>!!(valid(current)&&(current.draft.styleLoan||current.draft.references?.some(ref=>ref.type==='style'))),
        isActive:id=>valid(current)&&current.id===id,canGenerate:()=>ready(current),primaryAction(){if(ready(current))return 'posterMake';return valid(current)&&current.draft.result?.plan&&!current.draft.analysisDirty&&!styleChanged(current)?'portraitRecompile':'portraitAnalyze';},snapshot(){if(!ready(current))throw Error('请先分析并浏览本次海报提示词。');return structuredClone({design:current.prepared.design??current.draft.design,result:current.draft.result,parent:current.prepared.parent,
        style:current.prepared.style,draw:current.prepared.draw,referenceSettings:current.prepared.connection?.referenceSettings});},
        dispose(){++epoch;reuse.close();wardrobeDialog?.remove();selector.dispose();for(const url of current?.urls??[])host.URL.revokeObjectURL(url);current=undefined;}};
}
