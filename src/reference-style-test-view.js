import {STYLE_TEST_FAMILIES,STYLE_TEST_LABELS,STYLE_TEST_SCENE,STYLE_TEST_VERDICTS,STYLE_TEST_LEAKS,runStyleComparison,styleTestHTML,styleTestSummary,updateStyleTestReview,recoverInterruptedStyleTest} from './reference-style-test.js';
import {createStyleTestStore} from './reference-style-test-store.js';

export function referenceStyleTestMarkup() {
    return `<details class="studio-card studio-style-test"><summary>参考画风实测 · 原图与结果对照</summary>
      <p class="studio-note">NAI、GPT、Gemini、Grok、Qwen、Seedream、MiniMax 分别测试当前连接。每组生成两张：文字对照、相同文字＋参考原图。有文字画风时两张都使用。会消耗所选服务商额度；本工具不会自动判断画风合格。</p>
      <label>独立测试画面<textarea data-field="styleTestScene" rows="4" maxlength="2400" data-lock>${STYLE_TEST_SCENE}</textarea></label>
      <label>对照组数<select data-field="styleTestPairs" data-lock><option value="1">1 组 · 生成 2 张</option><option value="2">2 组 · 生成 4 张（用于复核随机差异）</option></select></label>
      <button type="button" data-field="styleTestRun" data-lock>用当前模型实测参考画风</button>
      <p class="studio-note" data-field="styleTestStatus" role="status">请选择保存了原图的参考图片，并在设置中选好生图连接。实测直接使用生图模型，不需要提示词 API。</p>
      <p class="studio-note">下方是最近50条测试记录的概览；不同型号、服务商和中转站仍需分别验收。</p>
      <p class="studio-note" data-field="styleTestCoverage"></p>
      <label>已保存测试<select data-field="styleTestHistory" data-lock><option value="">尚无实测记录</option></select></label>
      <div data-field="styleTestResults" class="studio-style-test-results"></div>
      <div data-field="styleTestReview" class="studio-stack" hidden>
        <p class="studio-note">对照原图查看面部与眼睛画法、线条、阴影与高光、肤色、布料材质和细节密度。检查是否照搬了参考图的人物、衣服或构图。单组接近不能证明稳定复现。</p>
        <label>人工评价<select data-field="styleTestVerdict" data-lock>${Object.entries(STYLE_TEST_VERDICTS).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label>
        <label>内容照搬检查<select data-field="styleTestLeak" data-lock>${Object.entries(STYLE_TEST_LEAKS).map(([key,label])=>`<option value="${key}">${label}</option>`).join('')}</select></label>
        <label>具体偏差与备注<textarea data-field="styleTestNote" rows="3" maxlength="2000" data-lock></textarea></label>
        <div class="studio-row studio-actions"><button type="button" data-field="styleTestSaveReview" data-lock>保存评价</button><button type="button" data-field="styleTestExport" data-lock>下载本次报告（含图片）</button><button type="button" data-field="styleTestDelete" data-lock>删除本次测试</button></div>
      </div>
    </details>`;
}

export function createReferenceStyleTestView({host,field,run,readInput,stage,notify,cancel,confirm,isCurrent=()=>true,store=createStyleTestStore(host)}) {
    const {document,URL}=host;
    let current,records=[],running=false,disposed=false,selection=0;
    const fallback=new Map(),urls=new Set(),downloads=new Set();
    const valid=()=>!disposed && isCurrent();
    function revoke() {for(const url of urls)URL.revokeObjectURL(url);urls.clear();}
    function status(message){if(valid())field('styleTestStatus').textContent=message;}
    function options() {
        if(!valid())return;
        const select=field('styleTestHistory');select.replaceChildren();
        const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent=records.length?'选择已保存的测试':'尚无实测记录';select.append(placeholder);
        for(const record of records) {
            const option=document.createElement('option');option.value=record.id;
            option.textContent=new Date(record.date).toLocaleString()+' · '+record.target.model+' · '+(STYLE_TEST_VERDICTS[record.review.verdict] || '待人工评估');
            select.append(option);
        }
        if(current)select.value=current.id;
        field('styleTestCoverage').textContent=STYLE_TEST_FAMILIES.map(family=>{
            const rows=records.filter(row=>row.target.family===family),complete=rows.filter(row=>row.status==='complete');
            return STYLE_TEST_LABELS[family]+'：'+(!rows.length?'未实测':!complete.length?'实测未完成':complete.some(row=>row.review.verdict!=='pending')?'已有人工评价':'已有结果，待人工评估');
        }).join('；');
    }
    function remember(report) {
        const summary=styleTestSummary(report);
        records=[summary,...records.filter(row=>row.id!==report.id)].sort((a,b)=>b.date-a.date);options();
    }
    function show(report) {
        if(!valid())return;
        current=report;revoke();
        const results=field('styleTestResults');results.replaceChildren();
        field('styleTestReview').hidden=!report;
        if(!report)return;
        const node=(tag,text)=>{const element=document.createElement(tag);element.textContent=text;return element;};
        results.append(node('p',(STYLE_TEST_LABELS[report.target.family] || '未确认类别')+' · '+report.target.model+' · '+report.target.endpoint));
        for(const warning of report.warnings)results.append(node('p',warning));
        function image(blob,label) {
            const figure=document.createElement('figure');figure.append(node('figcaption',label));
            if(blob) {
                const img=document.createElement('img'),url=URL.createObjectURL(blob);urls.add(url);
                img.src=url;img.alt=label;img.loading='lazy';figure.append(img);
                const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener';link.textContent='打开原尺寸';figure.append(link);
            }
            return figure;
        }
        results.append(image(report.original,'用户参考原图'));
        for(const pair of report.pairs) {
            const row=document.createElement('div');row.className='studio-style-test-pair';
            for(const [key,label]of [['control',report.hasTextStyle?'文字画风对照':'仅画面文字对照'],['reference','相同文字＋参考原图']]) {
                const entry=pair[key],figure=image(entry.blob,'第 '+pair.index+' 组 · '+label);
                figure.append(node('p',({pending:'尚未提交',running:'正在生成',complete:'已返回图片，效果待评估',failed:'请求失败',cancelled:'已取消等待',unknown:'上次等待已中断，服务端状态未知'})[entry.status]));
                if(entry.error)figure.append(node('p',entry.error));
                if(entry.evidence)figure.append(node('p','请求图片数：'+entry.evidence.imageCount+'；接口：'+entry.path));
                row.append(figure);
            }
            results.append(row);
        }
        field('styleTestVerdict').value=report.review.verdict;
        field('styleTestLeak').value=report.review.contentLeak;
        field('styleTestNote').value=report.review.note;
        remember(report);
    }
    async function persist(report) {
        try {await store.put(report);fallback.delete(report.id);}
        catch(error) {fallback.set(report.id,report);status('本次结果未能保存，请立即下载报告。'+error.message);return false;}
        return true;
    }
    async function loadHistory() {
        try {records=await store.list();options();}
        catch(error){status(error.message);}
    }
    field('styleTestRun').onclick=()=>run(async signal=>{
        if(running)return;
        running=true;++selection;
        try {
            stage('准备参考画风实测');
            const input=await readInput(signal);
            const report=await runStyleComparison({...input,scene:field('styleTestScene').value,pairs:Number(field('styleTestPairs').value),
                crypto:host.crypto,signal,onChange:show,checkpoint:persist});
            remember(report);
            const saved=await persist(report);
            if(saved)status(report.status==='complete'?'对照图片已保存；请比较画风并填写评价。':
                '测试未全部完成，已有结果已保存。未自动重试；已提交请求可能仍由服务商计费。');
        } finally {running=false;}
    });
    field('styleTestHistory').onchange=async()=>{
        const id=field('styleTestHistory').value,token=++selection;
        if(!id)return;
        try {const report=recoverInterruptedStyleTest(fallback.get(id) || await store.get(id));if(valid() && token===selection && !running)show(report);}
        catch(error){status(error.message);}
    };
    field('styleTestSaveReview').onclick=async()=>{
        if(!current || running)return;
        try {
            updateStyleTestReview(current,{verdict:field('styleTestVerdict').value,contentLeak:field('styleTestLeak').value,note:field('styleTestNote').value});
            remember(current);if(await persist(current))status('已保存人工评价。');
        }catch(error){status(error.message);}
    };
    field('styleTestExport').onclick=()=>run(async()=>{
        if(!current)return;
        updateStyleTestReview(current,{verdict:field('styleTestVerdict').value,contentLeak:field('styleTestLeak').value,note:field('styleTestNote').value});
        remember(current);await persist(current);
        const html=await styleTestHTML(current),blob=new Blob([html],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob);
        downloads.add(url);
        const a=document.createElement('a');a.href=url;a.download='AVS_reference_style_'+current.target.family+'_'+current.date+'.html';
        document.body.append(a);a.click();a.remove();status('已生成含原图、对照结果与请求证据的离线报告。');
        host.setTimeout(()=>{URL.revokeObjectURL(url);downloads.delete(url);},30000);
    });
    field('styleTestDelete').onclick=async()=>{
        if(!current || running)return;
        const selected=current;
        if(!await confirm('删除当前测试原图副本、对照结果与评价？所选参考画风本身会保留。'))return;
        if(!valid() || current!==selected || running)return;
        try {await store.remove(selected.id);fallback.delete(selected.id);records=records.filter(row=>row.id!==selected.id);current=undefined;show();options();status('已删除本次测试。');}
        catch(error){status(error.message);}
    };
    void loadHistory();
    return {close(){if(running)cancel();},dispose(){disposed=true;++selection;if(running)cancel();revoke();for(const url of downloads)URL.revokeObjectURL(url);downloads.clear();}};
}
