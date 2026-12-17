import {trialMarkup} from './illustration/nai-trial-view.js';
import {layoutStrip} from './daily/interface.js';
import {comfyParametersMarkup} from './comfy-parameters-view.js';
import {referenceStyleTestMarkup} from './reference-style-test-view.js';
import {connectionPanel,generationCategoryNavigation} from './connection-panel.js?v=315';
import {COMIC_LAYOUTS} from './comics.js';
import {portraitWorkbenchMarkup} from './portrait-view.js';
import {artReviewMarkup} from './art-review.js';
import {MODEL_NAMES} from './api.js';
import {DRAW_BRIEF_FIELDS} from './planning.js';
import {ARTIST_NAME_LIMIT, ARTIST_PROMPT_LIMIT, DEFAULT_ART_LABEL} from './anime-art.js';
import {ARTIST_SOURCES} from './artist-sources.js';
import {styleProfilesMarkup} from './style-profiles-view.js';
import {workQueueMarkup} from './work-queue-view.js';
import {imageEditorMarkup} from './image-editor.js';
import {vibeMarkup} from './vibe-view.js';
import {POSTER_BRIEF_LIMIT} from './poster.js';
import {REVISION_LIMIT} from './revision.js';
import {studioIcon} from './studio-icons.js';

export const STUDIO_PAGES = {
    draw:'剧情插画', comic:'剧情漫画', poster:'角色海报', prompts:'提示词与参数', tasks:'任务清单',
    styles:'画风与方案', gallery:'作品库', settings:'连接与设置'
};
export const STUDIO_GROUPS = {
    create:{label:'创作',entry:'draw',pages:['draw','comic','poster','prompts','tasks']},
    styles:{label:'画风',entry:'styles',pages:['styles']},
    gallery:{label:'作品库',entry:'gallery',pages:['gallery']},
    settings:{label:'设置',entry:'settings',pages:['settings']}
};
export function studioPageGroup(page) {
    return Object.keys(STUDIO_GROUPS).find(key=>STUDIO_GROUPS[key].pages.includes(page));
}


export const CANVASES = {'832x1216':'竖幅', '1216x832':'横幅', '1024x1024':'方形',
    '768x1344':'高竖幅', '1344x768':'宽横幅', '896x1152':'短竖幅', '1152x896':'短横幅'};

function artistPanelMarkup() {
    return `<section class="studio-group studio-stack studio-artist-controls" data-field="artistControls" aria-labelledby="avs-artist-config-title">
        <div class="studio-stack studio-artist-heading">
          <h4 class="studio-group-heading" id="avs-artist-config-title">画师串配置</h4>
          <p class="studio-note">选择已保存的画师串，或粘贴新串后保存并使用。</p>
        </div>
        <p class="studio-note studio-artist-requirement" data-field="naiArtistRequirement" role="status" aria-live="polite" hidden></p>
        <label>选择已保存的画师串<select data-field="artistChoice" data-lock></select></label>
        <div class="studio-grid studio-artist-entry-actions">
          <a class="studio-artist-source" data-field="artistBrowse" href="${ARTIST_SOURCES.gallery.href}" target="_blank" rel="noopener noreferrer">寻找画师串</a>
          <button type="button" data-field="artistNew" data-lock>粘贴新串</button>
          <button type="button" data-field="artistManage" data-jump="styles" data-reveal="artist-editor" data-lock>编辑当前串</button>
        </div>
        <p class="studio-note" data-field="artistModeNote" hidden></p>
        <details class="studio-card studio-stack studio-artist-editor" data-panel="artist-editor" open>
          <summary>导入或粘贴画师串</summary>
          <div class="studio-row studio-actions">
            <label class="studio-file">导入画师串文件<input data-field="artistImport" type="file" accept=".txt,.json,text/plain,application/json" data-lock></label>
            <label class="studio-file">从图片读取画师串与参数<input data-field="artistImageImport" type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" data-lock></label>
          </div>
          <p class="studio-note">本地读取，不消耗 API。文件或原图需要实际包含生成信息；转存、截图可能已丢失。读出的原文可含旧人物与场景，需要时再使用下方分离功能。</p>
          <section class="studio-card studio-stack" data-field="artistImportPanel" hidden>
            <label data-field="artistImportChoiceRow" hidden>文件中的画师串<select data-field="artistImportChoice" data-lock></select></label>
            <label class="studio-check"><input type="checkbox" data-field="artistImportUseParameters" checked data-lock>使用来源中可兼容的参数（推荐）</label>
            <label class="studio-check" data-field="artistImportSeedRow" hidden><input type="checkbox" data-field="artistImportUseSeed" data-lock>同时使用来源种子（固定随机结果）</label>
            <label class="studio-check" data-field="artistImportCountRow" hidden><input type="checkbox" data-field="artistImportUseCount" data-lock>同时使用来源张数（可能增加生图次数）</label>
            <p class="studio-note" data-field="artistImportStatus" role="status" aria-live="polite" style="white-space:pre-wrap;overflow-wrap:anywhere"></p>
            <button type="button" data-field="artistImportSaveAll" data-lock hidden>保存全部条目</button>
          </section>
          <p class="studio-note" data-field="artistEditingNote" role="status"></p>
          <label>正面画师串<textarea data-field="artistPositive" rows="4" maxlength="${ARTIST_PROMPT_LIMIT}" aria-describedby="avs-artist-direct-note" data-lock placeholder="粘贴画师标签、权重或画风描述"></textarea></label>
          <p class="studio-note" id="avs-artist-direct-note">纯画师串可直接按原文使用，保留标签、权重与顺序，无需分析。若混入旧人物、衣服或场景，它们也会保留。</p>
          <button type="button" data-field="artistAdaptScene" data-lock>自动分离旧画面（可选，保留原文）</button>
          <p class="studio-note" data-field="artistCompatibility" role="status" hidden></p>
          <div class="studio-artist-save-row">
            <label>名称（可选）<input data-field="artistName" maxlength="${ARTIST_NAME_LIMIT}" data-lock placeholder="留空自动命名，方便以后选择"></label>
            <button type="button" class="studio-primary" data-field="artistSave" data-lock>保存并使用</button>
          </div>
          <details class="studio-card studio-stack studio-artist-advanced" data-panel="artist-advanced">
            <summary>高级设置：负面词、导出与旧场景处理</summary>
            <label>负面词（可选）<textarea data-field="artistNegative" rows="2" maxlength="${ARTIST_PROMPT_LIMIT}" data-lock placeholder="需要额外排除的画面或画法"></textarea></label>
            <div class="studio-row studio-actions">
              <button type="button" data-field="artistExport" data-lock>导出画师串与参数</button>
            </div>
            <label class="studio-check"><input type="checkbox" data-field="artistAdaptive" data-lock>自动分离原串中的旧人物和场景（可选）</label>
            <p class="studio-note">仅在原串混入旧人物、服装或场景时使用。开启后可分析并检查片段，保留画风内容，让旧画面随本轮创作替换；原文始终保留。</p>
            <button type="button" data-field="artistAnalyze" data-lock>分析并查看片段</button>
            <p class="studio-note" data-field="artistTemplateStatus" role="status"></p>
            <details class="studio-card" data-field="artistTemplateDetails" hidden>
              <summary>查看保留与替换的片段</summary>
              <p class="studio-note">检查混合了画风与旧画面的片段，可指定保留或随剧情替换。保留片段的文字、顺序与权重保持原样。</p>
              <div class="studio-stack" data-field="artistTemplateParts"></div>
            </details>
            <p class="studio-note">需要指定插入位置时，可在正面用 <code>{{scene}}</code> 放置本轮画面，在负面用 <code>{{negative}}</code> 放置本轮排除项。</p>
            <div class="studio-stack studio-artist-management">
              <label>选择要更新或删除的画师串<select data-field="artistEdit" data-lock></select></label>
              <div class="studio-row studio-actions">
                <button type="button" data-field="artistUpdate" data-lock>更新所选</button>
                <button type="button" data-field="artistDelete" data-lock>删除所选</button>
              </div>
            </div>
          </details>
        </details>
        <details class="studio-card studio-artist-sources">
          <summary>更多画师串来源</summary>
          <p class="studio-note">打开来源挑选并复制画师串，再回到上方粘贴。不同来源的适用版本和说明见各条目。</p>
          <div class="studio-artist-source-grid">${Object.values(ARTIST_SOURCES).map(({name,href,note})=>
            `<div class="studio-stack studio-artist-source-item"><a class="studio-artist-source" href="${href}" target="_blank" rel="noopener noreferrer">${name}</a><p class="studio-note">${note}</p></div>`).join('')}</div>
        </details>
      </section>`;
}

export function workshopPanel(samplers) {
    const tabButtons = Object.entries(STUDIO_GROUPS).map(([key,{label,entry}]) =>
        `<button type="button" data-avs-tab="${entry}" data-avs-group="${key}" aria-pressed="false" data-av-tone="${({create:1,styles:2,gallery:3,settings:4})[key]}"><span class="av-liquid" aria-hidden="true">${studioIcon(key)}</span><span>${label}</span></button>`).join('');
    const creationButtons = Object.entries({draw:'插画',comic:'漫画',poster:'海报',prompts:'提示词',tasks:'任务'}).map(([key,label])=>
        `<button type="button" data-avs-tab="${key}" data-subtab="true" aria-pressed="false">${studioIcon(key)}<span>${label}</span></button>`).join('');
    const sizes = Object.entries(CANVASES).map(([key,label]) =>
        `<option value="${key}">${label} · ${key.replace('x',' × ')}</option>`).join('');
    const samplerOptions = Object.entries(samplers).map(([key,label]) => `<option value="${key}">${label}</option>`).join('');
    const modelButtons = Object.entries(MODEL_NAMES).map(([id, label]) =>
        `<button type="button" data-nai-model="${id}" aria-pressed="false" data-lock>${label}</button>`).join('');
    return `
    <header class="studio-brand-header"><button type="button" aria-label="返回" title="返回" data-field="pageBack">${studioIcon('back')}</button><span class="avs-sign"><span class="avs-emblem" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round"><path d="m5.5 17 1.2-4 10-10a1.4 1.4 0 0 1 2 0L21 5.3a1.4 1.4 0 0 1 0 2l-10 10L5 19Zm9-11 4 4M4 22h16M5 3v5M2.5 5.5h5"/></svg></span><span class="avs-byline"><h2 class="avs-name">视觉工坊</h2><span class="avs-release"><b>AVS</b>R1.8.0-ng.21</span></span></span><button type="button" data-field="pageMenu" aria-label="切换页面" aria-controls="avs-top-nav avs-create-nav" aria-expanded="false" hidden>菜单</button><button type="button" class="studio-close" data-field="close" aria-label="关闭视觉工坊" title="关闭">${studioIcon('close')}</button></header>
    <nav id="avs-top-nav" class="studio-nav" aria-label="视觉工坊主分类">${tabButtons}</nav>
    <nav id="avs-create-nav" class="studio-subnav" data-field="creationNav" aria-label="创作类型">${creationButtons}</nav>
    <div class="studio-scroll" data-field="scroll">
      <div class="studio-preparation" data-field="creationContext">
        <div class="avs-shortcuts">
          <button type="button" data-field="routeLink" data-lock>
            <span class="avs-shortcut-label" data-preparation-step="connection">${studioIcon('settings')}生图连接</span>
            <span class="avs-shortcut-value" data-field="creationRoute"></span>
          </button>
          <button type="button" data-jump="styles" data-field="styleLink" data-lock>
            <span class="avs-shortcut-label" data-preparation-step="style">${studioIcon('styles')}本次画风</span>
            <span class="avs-shortcut-value" data-field="defaultArtNote"></span>
            <span class="avs-shortcut-value" data-field="temporaryStyle" hidden>借用画风</span>
          </button>
        </div>
        <button type="button" class="avs-missing" data-field="creationSetup" data-lock hidden>
          <span class="studio-note" data-field="creationReadiness" role="status" aria-live="polite"></span>
          <span data-preparation-step="content" data-field="issueAction"></span>
        </button>
        <div class="studio-contextbar" data-field="borrowStyleBar" hidden><p data-field="borrowedStyleNote" class="studio-note" role="status"></p><button type="button" data-field="clearBorrowedStyle" data-lock>清除借用</button></div>
      </div>
      <p class="studio-note" data-field="archiveStatus" role="status" hidden></p>
      
      <section data-page="draw"><div class="studio-page-head avs-section-title"><h3>剧情插画</h3><p class="studio-note">选好正文，确认后出图</p></div><div class="studio-group studio-stack avs-create-form"><button type="button" data-field="profilesOpen">角色视觉档案</button>
          <div class="studio-grid studio-grid-compact">
            <label>绘图方式<select data-field="mode" data-lock><option value="scene">AI 楼层配图</option><option value="manual">手写提示词</option></select></label>
            <label data-field="floorGroup">目标楼层<select data-field="floor" data-lock></select></label>
          </div>
          <label data-field="focusGroup">画面重点（可选）<input data-field="focus" maxlength="400" placeholder="例如，画她走过雨后的桥" data-lock></label>
        <p class="studio-note" data-field="fandomStatus" role="status" hidden></p>
        <p class="studio-note" data-field="excerpt"></p>
        <div class="studio-row studio-actions" data-field="passageActions">
          <button type="button" data-field="replyReading">正文预览与规则</button>
          <button type="button" data-field="pickPassage" data-lock aria-expanded="false">指定正文片段</button>
          <button type="button" data-field="clearPassage" data-lock hidden>恢复自动选画面</button>
        </div>
        <div class="studio-stack" data-field="passagePicker" hidden>
          <label>选取方式<select data-field="passageMode" data-lock>
            <option value="multiple">逐段多选</option><option value="range">连续范围</option>
          </select></label>
          <p class="studio-note" data-field="passageHelp" role="status"></p>
          <div class="studio-passage-list" data-field="passageRows" role="group" aria-label="选择正文片段" tabindex="0"></div>
          <p class="studio-note" data-field="passageSummary" role="status" aria-live="polite"></p>
          <div class="studio-actions">
            <button type="button" data-field="clearPassageSelection" data-lock>清空已选</button>
            <button type="button" data-field="cancelPassages" data-lock>取消</button>
            <button type="button" class="studio-primary" data-field="confirmPassages" data-lock disabled>确认使用</button>
          </div>
          <p class="studio-note">点「确认使用」将所选内容合成一幅。要连续画几幅，可在下方分组。</p>
          <div class="avs-batch-actions">
            <button type="button" data-field="combinePassages" data-lock>合为一组</button>
            <button type="button" data-field="splitPassages" data-lock>分开画</button>
          </div>
        </div>
        </div>
        <section data-field="groupBox" class="studio-group studio-stack avs-group-board" hidden>
          <h4 class="studio-group-heading">分组插画</h4>
          <p class="studio-note">每组单独编写。可以换楼继续加组，取消勾选的组会留在当前聊天。</p>
          <p class="studio-note" role="status" data-field="groupSummary"></p>
          <button type="button" data-lock data-field="groupSwitch" hidden>先画单张</button>
          <div class="studio-stack" data-field="groupList"></div>
          <button type="button" class="studio-primary" data-field="reviewGroups" data-lock hidden>编写并审阅所选</button>
          <button type="button" data-field="recoverGroups" data-lock hidden>只取回或补保存</button>
        </section>
        <figure data-field="result" hidden>
          <figcaption data-field="caption"></figcaption>
          <div class="avs-version-tools">
            <button type="button" data-field="swapPreview" hidden data-lock>给这张换画风</button>
            <button type="button" data-field="pairPreview" hidden data-lock>对照两版</button>
          </div>
          <button class="studio-image-button" type="button" data-field="zoom" aria-label="查看原图"><img data-field="image" alt="本次生成的插画"></button>
          <div class="studio-row studio-actions">
            <button type="button" data-field="previewCamera" data-lock hidden>换个镜头</button>
            <button type="button" data-field="previewAI" data-lock hidden>按选段重新画</button>
            <button type="button" data-field="previewSingle" data-lock hidden>改一处</button>
            <button type="button" data-field="redrawPreview" data-lock hidden>原词重画</button>
            <button type="button" data-field="borrowPreviewStyle" data-lock>只借这张的画风</button>
            <button type="button" data-field="insertPreviewArt" data-lock>插入正文</button>
            <button type="button" data-field="editPreviewRegion" data-lock>涂选局部修图</button>
            <a data-field="download">下载原图</a><button type="button" data-jump="gallery">查看历史</button>
          </div>
          <div class="studio-row studio-actions" data-field="previewVersions" hidden>
            <button type="button" data-field="olderPreview">上一版</button>
            <output data-field="versionLabel" aria-label="当前版本"></output>
            <button type="button" data-field="newerPreview">下一版</button>
          </div>
        </figure><details class="studio-group studio-stack">
          <summary>张数与快捷参数</summary>
          <div class="studio-grid studio-grid-compact" data-field="naiCanvasControls">
            <label data-field="canvasRow">画幅<select data-field="canvas" data-nai-manual data-lock>${sizes}<option value="custom">自定义</option></select></label>
            <label data-field="widthGroup">宽度<input type="number" data-field="width" step="64" min="64" max="2048" data-nai-manual data-lock></label>
            <label data-field="heightGroup">高度<input type="number" data-field="height" step="64" min="64" max="2048" data-nai-manual data-lock></label>
          </div>
          <div class="studio-grid studio-grid-compact">
            <label>每次张数<select data-field="count" data-lock><option>1</option><option>2</option><option>3</option><option>4</option></select></label>
            <label data-field="seedRow">种子<input type="number" data-field="seed" min="0" max="4294967295" placeholder="留空为随机" data-lock></label>
          </div>
          <p class="studio-note" data-field="otherDraw" hidden></p>
          <button type="button" data-jump="styles">本轮画风与出图参数</button>
        </details></section>

      <dialog class="studio-library-window studio-brief-window" data-field="freshDialog">
        <header><h2>按选段重新画</h2><button type="button" data-field="freshBack">返回</button></header>
        <form class="studio-brief-form" data-field="freshForm">
          <div class="studio-scroll studio-stack">
            <p data-field="freshLabel"></p>
            <label>这次想画什么？<textarea data-field="freshScene" maxlength="800" rows="4" required placeholder="例如，从岸边仰望灯塔，橘猫在船头回望，画面以月色为主"></textarea></label>
            <p class="studio-note">使用当前工作流和画风，从正文重新编写提示词。原图保留，不沿用旧提示词。</p>
            <div class="studio-row"><button type="button" data-field="freshAll">全选</button><button type="button" data-field="freshNone">清空选择</button></div>
            <div data-field="freshParts" class="studio-stack"></div>
            <p data-field="freshError" role="alert"></p>
          </div>
          <footer><button class="studio-primary" type="submit">重新编写并审阅</button></footer>
        </form>
      </dialog>
      <dialog class="studio-library-window studio-brief-window" data-field="drawBrief" aria-labelledby="avs-brief-title">
        <header><h2 id="avs-brief-title">本轮想画什么？</h2><button type="button" data-field="drawBriefBack" autofocus>返回</button></header>
        <form class="studio-brief-form" data-field="drawBriefForm">
          <div class="studio-scroll studio-stack">
            <p class="studio-note" data-field="drawBriefSource"></p>
            <p class="studio-note">每项都可以留空。填写的要求与正文有出入时，以你这次填写的为准。</p>
            <div class="studio-grid">${Object.entries(DRAW_BRIEF_FIELDS).slice(0,4).map(([key,{label,max,hint}])=>
                `<label>${label}<input name="${key}" maxlength="${max}" placeholder="${hint}" autocomplete="off"></label>`).join('')}</div>
            ${Object.entries(DRAW_BRIEF_FIELDS).slice(4).map(([key,{label,max,hint}])=>
                `<label>${label}<textarea name="${key}" maxlength="${max}" rows="2" placeholder="${hint}"></textarea></label>`).join('')}
          </div>
          <footer><button class="studio-primary" type="submit">编写并审阅</button></footer>
        </form>
      </dialog>

      <section data-page="comic" hidden><div class="studio-page-head avs-section-title"><h3>剧情漫画</h3><p class="studio-note">先看分镜，再逐格画</p></div><div class="studio-group studio-stack avs-create-form">
        <div class="avs-comic-origin"><label>剧情来源楼层<select data-field="comicFloor" data-lock></select></label>
        <button type="button" data-field="comicPickPassage" data-lock aria-expanded="false">选择正文片段</button></div>
        <div class="avs-comic-row">
          <p class="studio-note" data-field="comicSource"></p>
          <button type="button" data-field="comicClearPassage" data-lock hidden>改用整楼</button>
        </div>
        <div class="studio-stack" data-field="comicPassagePicker" hidden>
          <label>选取方式<select data-field="comicPassageMode" data-lock>
            <option value="multiple">逐段多选</option><option value="range">连续范围</option>
          </select></label>
          <p class="studio-note" data-field="comicPassageHelp" role="status"></p>
          <div class="studio-passage-list" data-field="comicPassageRows" role="group" aria-label="选择正文片段" tabindex="0"></div>
          <p class="studio-note" data-field="comicPassageSummary" role="status" aria-live="polite"></p>
          <div class="studio-actions">
            <button type="button" data-field="comicClearPassageSelection" data-lock>清空已选</button>
            <button type="button" data-field="comicCancelPassages" data-lock>取消</button>
            <button type="button" class="studio-primary" data-field="comicConfirmPassages" data-lock disabled>确认使用</button>
          </div>
        </div>
        <div class="studio-grid studio-grid-compact avs-format">
          <label>每页版式<select data-field="comicLayout" data-lock>${Object.entries(COMIC_LAYOUTS).map(([key,layout]) =>
              `<option value="${key}">${layout.name}</option>`).join('')}</select></label>
          <label>页数<select data-field="comicPages" data-lock><option>1</option><option>2</option><option>3</option></select></label>
        </div>
        ${layoutStrip(COMIC_LAYOUTS)}
        <details class="studio-card" data-field="comicRangeDetails"><summary>查看分镜原文</summary><p class="avs-comic-excerpt" data-field="comicExcerpt"></p></details>
        <label data-field="comicFocusBox">画面重点（选填）<input data-lock data-field="comicFocus" maxlength="400" placeholder="例如，突出她递出钥匙时的犹豫"></label>
        <p class="studio-note" data-field="comicFandomStatus" role="status" hidden></p>
        <label class="studio-check"><input type="checkbox" data-field="comicManual" data-lock>手动编写各格提示词</label><div class="studio-stack" data-field="comicManualBox" hidden><p class="studio-note">每格填写完整画面提示词；此模式不调用提示词 API 代写。对白与拟声词仍可在分镜编辑区添加。</p><div class="studio-stack" data-field="comicManualInputs"></div></div>
        <details class="studio-card studio-stack"><summary>阅读与排字偏好 · 默认日式</summary><div class="studio-grid">
          <label>阅读方向<select data-field="comicReading" data-lock><option value="rtl">日式 · 右到左</option><option value="ltr">左到右</option></select></label>
          <label>文字方向<select data-field="comicFlow" data-lock><option value="vertical">日式竖排</option><option value="horizontal">横排</option></select></label>
          <label>文字表现<select data-field="comicLetterStyle" data-lock><option value="manga">漫画气泡与拟声</option><option value="subtitle">白字黑描边字幕</option></select></label>
          <button type="button" data-field="comicApplyLetterStyle" data-lock hidden>应用读序与文字样式 · 不生图</button>
        </div></details>
        <p class="studio-note avs-comic-count" data-field="comicEstimate" role="status"></p>
        <button type="button" class="studio-primary" data-field="comicPlan" data-lock>生成分镜草稿</button>
        <div class="studio-stack" data-field="comicEditor" hidden>
          <h3 data-field="comicTitle"></h3>
          <p class="studio-note" data-field="comicWorkStatus" role="status"></p>
          <div data-field="comicRescue" class="studio-card studio-stack" hidden></div>
          <p class="studio-note" data-field="comicAdaptation"></p>
          <div class="avs-comic-row">
            <label>预览页<select data-field="comicPage" data-lock></select></label>
            <button type="button" data-field="comicFirstGap" data-lock hidden>定位未画格</button>
          </div>
          <div class="studio-storyboard" data-field="comicStoryboard" aria-label="分镜节奏与顺序"></div>
          <button type="button" class="studio-primary" data-field="comicGenerate" data-lock>确认分镜并生成</button>
          <div class="studio-row studio-actions">
            <button type="button" data-field="comicExport" data-lock>下载本页 PNG</button>
            <button type="button" data-field="comicInsert" data-lock>插入本页到正文</button>
          </div>
          <canvas class="studio-comic-canvas" data-field="comicCanvas" role="img" aria-label="当前漫画页预览"></canvas>
          <label>当前画格<select data-field="comicPanel" data-lock></select></label>
          <details class="studio-group studio-stack" data-field="comicLettersEditor"><summary>对白与排字</summary>
            <label class="studio-check"><input type="checkbox" data-field="comicAutoScan" data-lock>出图后自动识别落字区</label>
            <p class="studio-note">按页将画格缩略图发送到「设置」中配置的视觉模型。白字黑描边优先排在画内留白，拥挤画格使用格外留白。</p>
            <div class="studio-stack" data-field="comicLetters"></div>
            <button type="button" data-field="comicAddLetter" data-lock>添加文字</button>
          </details>
          <div class="studio-row"><button type="button" data-field="comicRead">阅读与放大</button><label class="studio-check"><input type="checkbox" data-field="comicLetterDrag">启用文字拖动（关闭后正常滚动）</label></div>
          <p class="studio-note">点预览图可选格。展开「对白与排字」改字或挪气泡。放不下时，文字会移到格外。</p>
          <button type="button" data-field="comicScan" data-lock>识别本页落字区（调用视觉模型）</button>
          ${artReviewMarkup('comic')}
          <details class="studio-group studio-stack" data-field="comicSingleControls"><summary>单格重画与专业编辑</summary>
          <p class="studio-note" data-field="comicQuote"></p>
          <div class="studio-row studio-actions">
            <button type="button" data-field="comicSingle" data-lock>生成这格</button>
            <button type="button" data-field="comicRepeat" data-lock hidden>原词重画</button>
            <button type="button" data-field="comicManualRevision" data-lock>手改后画</button>
            <button type="button" data-field="comicAiRevision" data-lock>按要求重写这格</button>
            <button type="button" data-field="comicUndo" data-lock hidden>切换上一版</button>
            <button type="button" data-field="comicRegion" data-lock>涂选局部修图</button>
          </div>
          <details class="studio-card studio-stack">
            <summary>编辑画面与格序</summary>
            <label>画面内容<textarea rows="3" maxlength="1200" data-field="comicScene" data-lock></textarea></label>
            <label>景别与取景<input maxlength="280" data-field="comicFraming" data-lock></label>
            <label>这一格的叙事作用<input maxlength="600" data-field="comicBeat" data-lock></label>
            <label>本格连续状态（衣装、道具归属、位置与变化）<textarea rows="3" maxlength="1600" data-field="comicContinuity" data-lock></textarea></label>
            <div class="studio-row studio-actions">
              <button type="button" data-field="comicEarlier" data-lock>移到前一格</button>
              <button type="button" data-field="comicLater" data-lock>移到后一格</button>
              <button type="button" data-field="comicPreviousPage" data-lock>移至上一页同位置</button>
              <button type="button" data-field="comicNextPage" data-lock>移至下一页同位置</button>
            </div>
          </details></details>
        </div>
      </div></section>

      <section data-page="poster" hidden><div class="studio-page-head avs-section-title"><h3>角色海报</h3><p class="studio-note">使用当前聊天的角色档案</p></div><div class="studio-group studio-stack avs-create-form">
        <label>档案角色<select data-field="posterPerson" data-lock>
          <option value="">请选择女性角色</option>
        </select></label>
        <p class="studio-note" data-field="posterStatus" role="status"></p>
        <label>海报画面（必填）<textarea rows="2" data-field="posterBrief" maxlength="${POSTER_BRIEF_LIMIT}"
          required placeholder="例如，傍晚的车站，她挥手告别" data-lock></textarea></label>
        ${portraitWorkbenchMarkup()}
        <button type="button" class="studio-primary" data-field="posterMake" data-lock disabled>确认提示词并生成海报</button>
        <figure data-field="posterResult" hidden>
          <img data-field="posterImage" alt="角色海报立绘">
          <figcaption data-field="posterCaption"></figcaption>
          <div class="studio-row studio-actions"><a data-field="posterDownload" download>下载原图</a>
            <button type="button" data-field="insertPosterArt" data-lock>插入正文</button></div>
          <button type="button" data-field="editPosterRegion" data-lock>涂选局部修图</button>
          ${artReviewMarkup('poster')}
        </figure>
      </div></section>

      <section data-page="prompts" hidden><div class="studio-page-head"><h3>提示词与参数</h3><p class="studio-note">需要精细调整时再进入这里。可编辑场景、人物、镜头，并管理本线路的出图参数。</p></div><div class="studio-group studio-stack"><h4 class="studio-group-heading">画面草稿</h4>

        <p class="studio-note" data-field="draftSource"></p>
        <p class="studio-note" data-field="draftIdentities" hidden></p>
        <details class="studio-card studio-stack" data-field="sceneStructureBox" hidden>
          <summary>查看本轮场景与动作关系</summary>
          <pre class="studio-prompt-view" data-field="sceneStructureSummary"></pre>
          <p class="studio-note" data-field="sceneStructureNote"></p>
        </details>
        <div class="studio-row studio-actions">
          <button type="button" data-field="plan" data-lock>从楼层提取草稿</button>
          <button type="button" data-field="copyPrompt">复制当前提示词</button>
        </div>
        <details class="studio-card studio-stack" data-field="shotDetails" hidden>
          <summary>编辑镜头方案</summary>
          <div class="studio-grid" data-field="shotFields"></div>
          <div class="studio-stack" data-field="shotActions"></div>
        </details>
        <label><span data-field="positiveLabel">正面提示词</span><textarea data-field="positive" rows="4" data-lock placeholder="场景、人数、动作、镜头和光影"></textarea></label>
        <label>负面提示词<textarea data-field="negative" rows="2" data-lock></textarea></label>
        <label class="studio-check" data-field="applyStyleGroup"><input type="checkbox" data-field="applyStyle" data-lock>使用所选画风</label>
        <div class="studio-row studio-actions"><h3>独立人物提示词</h3><button type="button" data-field="addRole" data-lock>添加人物</button></div>
        <div class="studio-stack" data-field="roles"></div>
        <button class="studio-secondary" type="button" data-field="drawDraft" data-lock>按这份提示词生成</button>
      </div><div class="studio-group studio-stack"><h4 class="studio-group-heading">本线路配方与参数入口</h4><p class="studio-note">画师串、参考画风与路线参数在「画风」对应类目中调整；ComfyUI 参数由工作流管理。</p><button type="button" data-jump="styles">前往本轮画风与参数</button><details class="studio-card studio-stack" data-field="expertRecipeBox">
          <summary>专家配方</summary>
          <p class="studio-note" data-field="recipeRoute"></p>
          <label>本线路配方<select data-field="recipeList" data-lock></select></label>
          <p class="studio-note" data-field="recipeSummary"></p>
          <div class="studio-row studio-actions">
            <button type="button" data-field="recipeApply" data-lock>应用所选配方</button>
            <button type="button" data-field="recipeExport" data-lock>导出</button>
            <button type="button" data-field="recipeDelete" data-lock>删除</button>
          </div>
          <label>新配方名称<input maxlength="60" data-field="recipeName" data-lock placeholder="例如 · 青灯近景"></label>
          <label class="studio-check"><input type="checkbox" data-field="recipeWithStyle" checked data-lock>带上当前参考色彩与辅光</label>
          <div class="studio-row studio-actions">
            <button type="button" data-field="recipeSave" data-lock>将当前参数另存为配方</button>
            <label class="studio-file">导入配方<input type="file" accept=".json,application/json" data-field="recipeImport" data-lock></label>
          </div>
        </details><details class="studio-card studio-stack" data-field="naiReferencePanel" data-generation-control="nai" hidden>
          <summary>重画旧图 · NovelAI 人物参考</summary>
          <label class="studio-check"><input type="checkbox" data-field="naiReferenceEnabled" data-lock>重画时使用原图已保存的人物参考图</label>
          <p class="studio-note">每张使用精确参考的插画额外消耗 Anlas。设定一次后可继续一键出图。</p>
          <div class="studio-grid" data-field="naiReference45">
            <label>4.5 强度<input type="number" min="0.05" max="1" step="0.05" data-field="naiStrength45" data-lock></label>
            <label>4.5 保真度<input type="number" min="0" max="1" step="0.05" data-field="naiFidelity45" data-lock></label>
          </div>
          <label data-field="naiReference5">5 Full 强度<input type="number" min="0.05" max="5" step="0.05" data-field="naiStrength5" data-lock></label>
        </details><details class="studio-card studio-stack" data-field="naiPresetControls" data-generation-control="nai" data-nai-only>
          <summary>绘图预设</summary>
          <div class="studio-row studio-actions">
            <label class="studio-grow">选择预设<select data-field="drawPreset" data-nai-manual data-lock></select></label>
            <button type="button" data-field="presetApply" data-nai-manual data-lock>应用</button>
          </div>
          <label>自定义预设名称<input data-field="presetName" maxlength="50" data-nai-manual data-lock placeholder="例如 暖调竖幅"></label>
          <div class="studio-row studio-actions">
            <button type="button" data-field="presetSave" data-nai-manual data-lock>保存当前参数</button>
            <button type="button" data-field="presetDelete" data-nai-manual data-lock>删除自定义预设</button>
          </div>
        </details><details class="studio-card studio-stack" data-field="naiSamplingControls" data-generation-control="nai" data-nai-only>
          <summary>采样与出图偏好</summary>
          <div class="studio-grid">
            <label>采样器<select data-field="sampler" data-nai-manual data-lock>${samplerOptions}</select></label>
            <label>步数 <output data-field="stepsOut"></output><input type="range" data-field="steps" min="1" max="50" data-nai-manual data-lock></label>
            <label>引导强度 <output data-field="scaleOut"></output><input type="number" data-field="scale" min="0" max="100" step="0.1" data-nai-manual data-lock></label>
            <label>CFG Rescale <output data-field="rescaleOut"></output><input type="range" data-field="rescale" min="0" max="1" step="0.05" data-nai-manual data-lock></label>
            <label class="studio-check"><input type="checkbox" data-field="quality" data-nai-manual data-lock>NovelAI 自动质量标签（使用画师串时暂停）</label>
            <button type="button" data-field="resetDraw" data-nai-manual data-lock>恢复绘图默认值</button>
          </div>
        </details></div></section>

      <section data-page="tasks" hidden><div class="studio-page-head"><h3>任务清单</h3><p class="studio-note">先在插画、漫画或海报中选好内容，再添加到清单。每项会记住自己的画风与参数。</p></div><div class="studio-group studio-stack"><h4 class="studio-group-heading">本次添加的内容</h4><label>添加哪类画面<select data-field="taskSourceKind"><option value="draw">剧情插画</option><option value="comic">剧情漫画</option><option value="poster">角色海报</option></select></label><p class="studio-note">可通过上方创作入口选择具体楼层、分镜或角色。</p></div><details class="studio-group studio-stack" data-field="workBriefBox">
        <summary>插画批量要求（可不填）</summary>
        <p class="studio-note">加入清单时记住这些要求，各楼仍画自己的剧情。海报和漫画沿用各自页面的内容。</p>
        ${Object.entries(DRAW_BRIEF_FIELDS).map(([key,{label,max,hint}])=>
            `<label>${label}<textarea rows="2" data-field="queueBrief-${key}" maxlength="${max}" placeholder="${hint}"></textarea></label>`).join('')}
      </details>${workQueueMarkup()}</section>
      <section data-page="styles" hidden><div class="studio-page-head"><h3>画风与方案</h3><p class="studio-note">选择生图方式后，设置对应的画师串、工作流或参考图。</p><button type="button" data-field="styleBack" data-lock>使用当前画风，返回创作</button></div>
        ${generationCategoryNavigation('画风')}
        <div class="studio-group studio-stack"><h4 class="studio-group-heading">当前画风</h4><p class="studio-note" data-field="styleStatus" role="status"></p><button type="button" data-field="styleDefault" data-lock>恢复默认画风</button><p class="studio-note" data-field="referenceTransport" role="status" hidden></p></div>
        <div class="studio-stack studio-generation-pane" data-generation-pane="nai">
          <h4 class="studio-group-heading">NovelAI · 画师串与出图参数</h4>
          ${trialMarkup()}
          <div class="studio-stack studio-generation-host" data-field="naiStyleHost"></div>
          <div class="studio-group studio-stack" data-field="naiParametersHost">
            <h4 class="studio-group-heading">影响出图的参数</h4>
            <div class="studio-nai-adjustment studio-stack" role="group" aria-label="NovelAI 参数调整方式">
              <div class="studio-nai-adjust-buttons">
                <button type="button" data-field="naiAdjustAuto" aria-pressed="false" data-lock>自动调整参数</button>
                <button type="button" data-field="naiAdjustManual" aria-pressed="true" data-lock>手动调整参数</button>
              </div>
              <p class="studio-note" data-field="naiAdjustStatus">当前使用手动参数。自动调整会为本轮选择参数，手动设置会保留；切换方式不会开始生图。</p>
              <output class="studio-nai-adjust-preview" data-field="naiAdjustPreview" role="status" aria-live="polite">本轮有效参数将在生成前显示。</output>
            </div>
            <p class="studio-note">画幅、采样与人物参考按所选 NovelAI 型号生效。自动调整时可查看结果；切回手动后继续编辑自己的设置。</p>
          </div><details class="studio-card studio-stack" data-field="naiAdvancedControls" data-generation-control="nai" data-nai-only>
            <summary>高级采样参数（可选）</summary>
            <p class="studio-note">不展开即可一键生图。修改后点“应用高级参数”；按 NAI 4.5／5 分别记住，画师串原文不改写。不同中转支持范围以服务商说明为准。</p>
            <label>噪声调度<select data-field="naiNoiseSchedule" data-nai-manual data-lock><option value="karras">Karras</option><option value="exponential">Exponential</option><option value="polyexponential">Polyexponential</option></select></label>
            <p class="studio-note" data-field="naiScheduleNote"></p>
            <label class="studio-check"><input type="checkbox" data-field="naiDecrisper" data-nai-manual data-lock>Decrisper（抑制高引导强度伪影）</label>
            <label class="studio-check"><input type="checkbox" data-field="naiBrownian" data-nai-manual data-lock>偏好 Brownian 噪声</label>
            <label class="studio-check"><input type="checkbox" data-field="naiEulerBug" data-nai-manual data-lock>兼容旧版 Euler Ancestral 末步行为</label>
            <label class="studio-check"><input type="checkbox" data-field="naiUseOrder" data-nai-manual data-lock>按人物分栏顺序引导布局</label>
            <label>Variety Boost sigma 阈值（可留空）<input type="number" data-field="naiSkipCfgSigma" min="0" step="any" data-nai-manual data-lock placeholder="留空沿用标准行为"></label>
            <details class="studio-stack"><summary>服务商额外采样参数 JSON</summary><p class="studio-note">仅供明确知道接口参数的用户使用，只接受平面的标量字段。不允许覆盖画师串、人物分栏、参考图片、模型或传输协议；不支持的参数会由接口报错，不会自动换协议重发。</p><textarea data-field="naiExtraJson" rows="5" spellcheck="false" data-nai-manual data-lock placeholder="{}"></textarea></details>
            <div class="studio-row"><button type="button" data-field="naiAdvancedApply" data-nai-manual data-lock>应用高级参数</button><button type="button" data-field="naiAdvancedReset" data-nai-manual data-lock>恢复高级参数默认值</button></div>
            <p class="studio-note" data-field="naiAdvancedStatus" role="status"></p>
          </details>
          <details class="studio-card studio-stack" data-field="naiLegacyControls">
            <summary>兼容旧配置 · NAI 氛围参考</summary>
            <p class="studio-note">用于查看和管理已有氛围参考配置。使用画师串时不叠加这组参考。</p>
            ${vibeMarkup()}
          </details>
        </div>
        <div class="studio-stack studio-generation-pane" data-generation-pane="comfy" hidden>
          <div class="studio-group studio-stack"><h4 class="studio-group-heading">ComfyUI · 当前工作流</h4>
            <p class="studio-note" data-field="comfyCategorySummary" role="status">请在设置中选择连接与工作流。</p>
            <button type="button" data-field="comfyCategoryManage" data-jump="settings">管理连接与工作流</button>
          </div>
          <div class="studio-stack studio-generation-host" data-field="comfyStyleHost">${comfyParametersMarkup()}<details class="studio-card studio-stack"><summary>工作流提示词模板（可选）</summary><div class="studio-stack" data-field="comfyArtistHost"></div></details></div>
        </div>
        <div class="studio-stack studio-generation-pane" data-generation-pane="other" hidden>
          <h4 class="studio-group-heading">其它模型 · 画风与参考</h4>
          <p class="studio-note">支持 GPT、Gemini、Grok、Qwen、Seedream 与 MiniMax；可用选项随当前模型显示。</p>
          <div class="studio-stack studio-generation-host" data-field="otherStyleHost"><details class="studio-card studio-stack"><summary>文字画风模板（可选）</summary><div class="studio-stack" data-field="otherArtistHost"></div></details></div>
        </div>
        <div class="studio-stack" data-field="generationStyleStaging" hidden>${artistPanelMarkup()}<div class="studio-group studio-stack" data-field="referenceStyleControls"><h4 class="studio-group-heading">参考图片</h4>
        
        
        

        <p class="studio-note">上传后由视觉模型读取图片，提炼线条、色彩、光影、五官与材质等画风；人物与画面内容按本轮要求。内嵌提示词另存为查看资料，不代替看图分析。未配置视觉提示词 API 时先保存原图，配置后可重新提炼。</p>
        <label>当前参考<select data-field="styles" data-lock></select></label>
        
        
        <a class="studio-artist-source" href="https://www.pixiv.net/ranking.php?mode=monthly" target="_blank" rel="noopener noreferrer" aria-label="打开 Pixiv 月度热榜（新标签页）">打开 Pixiv 月度热榜</a>
        <p class="studio-note">去 Pixiv 月榜挑图，手动保存到设备后，再回来上传参考图。</p>
        <label class="studio-file">上传参考图 · 自动看图提炼画风<input data-field="upload" type="file" accept="image/png,image/jpeg,image/webp" data-lock></label>
        <p class="studio-note" data-field="styleVisualStatus" role="status" hidden></p>
        <button type="button" data-field="styleReanalyze" data-lock>从当前原图重新提炼画风</button>
        <label class="studio-check" data-field="sendNaiStyleRow"><input type="checkbox" data-field="sendNaiStyle" data-lock>NAI 同时发送画风原图（额外消耗点数）</label>
        <label class="studio-check" data-field="sendStyleOriginalRow" hidden><input type="checkbox" data-field="sendStyleOriginal" data-lock checked>同时发送画风原图（推荐；关闭后只用文字画风）</label>
        <details class="studio-card" data-field="naiStyleOptions" hidden>
          <summary>原图画风参考设置（随所选画风保存）</summary>
          <p class="studio-note">只在发送原图时生效，与人物参考设置分开保存。强度越高越偏向原图，也可能带入原图的姿态或配色。</p>
          <div class="studio-grid studio-grid-compact" data-field="naiStyle45">
            <label>V4.5 强度<input data-field="naiStyleStrength45" type="number" min="0.01" max="1" step="0.05" value="0.6" data-lock></label>
            <label>V4.5 忠实度<input data-field="naiStyleFidelity45" type="number" min="0" max="1" step="0.05" value="0.4" data-lock></label>
          </div>
          <label>图片适配方式<select data-field="naiStyleFit" data-lock><option value="contain">完整保留图片（默认）</option><option value="cover">填满画布，允许裁切边缘</option><option value="balanced">兼顾填满与保留画面</option></select></label>
          <label data-field="naiStyle5">V5 强度<input data-field="naiStyleStrength5" type="number" min="0.01" max="5" step="0.1" value="1.25" data-lock></label>
        </details>
        ${referenceStyleTestMarkup()}
        <details class="studio-card" data-field="metadataCard" hidden>
          <summary>图片内嵌资料（默认仅查看）</summary>
          <p class="studio-note" data-field="metadataStatus" role="status"></p>
          <label>作者正面提示词<textarea data-field="metadataPositive" rows="3" readonly></textarea></label>
          <label>作者负面提示词<textarea data-field="metadataNegative" rows="2" readonly></textarea></label>
          <p class="studio-note">原图参数仅供查看，不自动更改当前生图配置。人物与穿搭仍按本轮正文、档案及用户要求绘制。</p>
          <pre class="studio-artist-fragment" data-field="metadataParams"></pre>
          <div class="studio-row studio-actions">
            <button type="button" data-field="metadataAnalyze" data-lock>分析内嵌词方案（可选）</button>
            <button type="button" data-field="metadataVisual" data-lock>从原图另存视觉画风</button>
          </div>
          <div class="studio-stack" data-field="metadataParts"></div>
        </details>
        <details class="studio-card studio-stack" data-panel="reference-editor">
          <summary>编辑或新建画风</summary>
          <p class="studio-note">使用默认画风时，下方编辑栏为空。默认画风会在出图时自动加入。</p>
          <label>预设名称<input data-field="styleName" maxlength="70" data-lock></label>
          <div class="studio-grid" data-field="styleFields"></div>
          <details class="studio-card">
            <summary>人物与衣料的画风细节（自动提取）</summary>
            <div class="studio-stack" data-field="styleTechniques"></div>
          </details>
          <details class="studio-card">
            <summary>画法与细节取舍（自动提取，可选调整）</summary>
            <div class="studio-stack" data-field="styleSignature"></div>
            <label>需要避免的画法<textarea data-field="styleAvoid" rows="3" maxlength="1134" data-lock placeholder="每行一条，最多 8 条"></textarea></label>
          </details>
          <label>补充画风要求<textarea data-field="stylePositive" rows="3" data-lock></textarea></label>
          <label>画风排除项<textarea data-field="styleNegative" rows="2" data-lock></textarea></label>
          <div class="studio-row studio-actions">
            <button type="button" data-field="styleUpdate" data-lock>更新所选画风</button>
            <button type="button" data-field="styleNew" data-lock>另存为新画风</button>
            <button type="button" data-field="styleRemove" data-lock>删除所选画风</button>
          </div>
        </details>
      </div></div>${styleProfilesMarkup()}</section>

      <section data-page="gallery" hidden><div class="studio-page-head"><h3>作品库</h3><p class="studio-note">选择作品查看原图和来历，或接着编辑。</p></div>
        <div class="studio-grid studio-grid-compact studio-actions">
          <button type="button" class="avs-shelf" data-field="openComicLibrary" data-lock data-av-tone="1"><span class="av-liquid" aria-hidden="true">${studioIcon('comic')}</span>漫画库</button>
          <button type="button" class="avs-shelf" data-field="openImageLibrary" data-lock data-av-tone="2"><span class="av-liquid" aria-hidden="true">${studioIcon('gallery')}</span>插画与海报</button>
        </div>
        <section class="studio-group studio-stack"><h4 class="studio-group-heading">当前聊天最近的作品</h4>
          <div class="avs-daily-list" data-field="recentWorks"></div>
          <div class="avs-quick-swap" data-field="recentStyle" hidden></div>
          <button type="button" data-field="galleryTasks">查看待画与待保存任务</button>
        </section>
      </section>

      <dialog class="studio-library-window" data-field="imageLibrary" aria-labelledby="avs-image-library-title">
        <header><h2 id="avs-image-library-title">插画与海报</h2><button type="button" data-field="closeImageLibrary" autofocus>返回</button></header>
        <div class="studio-scroll studio-stack">
        <p class="studio-note" data-field="historyLabel"></p>
        <div class="studio-grid">
          <label>作品类型<select data-field="imageHistoryKind"><option value="">全部</option><option value="illustration">插画</option><option value="poster">海报</option></select></label>
          <label>图片范围<select data-field="imageHistoryScope"><option value="all">全部角色卡</option><option value="chat">当前聊天</option><option value="current">当前角色卡</option></select></label>
          <label>搜索名称或画风<input data-field="imageHistorySearch" maxlength="100"></label>
          <label class="studio-check"><input type="checkbox" data-field="imageHistoryFavorites">只看收藏</label>
        </div>
        <div class="studio-gallery" data-field="history"></div>
        <div class="studio-row studio-actions">
          <button type="button" data-field="imageHistoryPrev">上一批</button>
          <button type="button" data-field="imageHistoryNext">下一批</button>
        </div>
        <figure data-field="historyDetail" hidden>
          <button type="button" data-field="imageHistoryBack">返回列表</button>
          <div class="avs-version-tools">
            <button type="button" data-field="swapHistory" hidden data-lock>给这张换画风</button>
            <button type="button" data-field="pairHistory" hidden data-lock>对照两版</button>
          </div>
          <button class="studio-image-button" type="button" data-field="historyZoom" aria-label="查看原图"><img data-field="historyImage" alt="历史插画"></button>
          <p data-field="historyMeta"></p>
          <p class="studio-note" data-field="workOriginState" hidden></p>
          <details class="studio-card avs-work-trace" data-role="workTrace">
            <summary>来源与版本</summary>
            <div class="avs-daily-list" data-field="workVersions"></div>
            <dl data-field="workSource"></dl>
          </details>
          <div class="avs-daily-list">
            <button type="button" class="studio-primary" data-field="resumePosterWork" data-lock hidden>继续编辑海报</button>
            <button type="button" class="studio-primary" data-field="resumePictureWork" data-lock hidden>继续编辑插画</button>
          </div>
          <div class="studio-row studio-actions"><button type="button" data-field="imageFavorite">收藏</button><button type="button" data-field="editHistoryRegion" data-lock>涂选局部修图</button></div>
          <details class="studio-card" data-field="metadataBox">
            <summary>查看出图参数与提示词</summary>
            <dl class="studio-metadata" data-field="metadataValues"></dl>
            <pre class="studio-prompt-view" data-field="metadataPrompt"></pre>
          </details>
          <div class="studio-row studio-actions">
            <a data-field="historyDownload">下载原图</a>
            <button type="button" data-field="borrowPictureStyle" data-lock>只借这张的画风</button>
            <button type="button" data-field="insertHistoryArt" data-lock>插入正文</button>
            <button type="button" data-field="jumpToPassage" hidden>回到原句</button>
            <button type="button" data-field="redrawHistory" data-lock hidden>原词重画</button>
            <button type="button" data-field="historyCamera" data-lock hidden>换个镜头</button>
            <button type="button" data-field="historySingle" data-lock hidden>改一处</button>
            <button type="button" data-field="manualRevision" data-lock hidden>只改海报提示词</button>
            <button type="button" data-field="aiRevision" data-lock hidden>按选段重新画</button>
            <button type="button" data-field="recipeCompare" data-lock hidden>以当前配方对照</button>
            <button type="button" data-field="reuse" data-lock>载入原参数到工坊</button>
            <button type="button" data-field="removeImage" data-lock>删除记录</button>
          </div>
          <form class="studio-row studio-actions" data-field="imageRename">
            <label class="studio-grow">图片名称<input data-field="imageName" maxlength="54" required></label>
            <button type="submit" data-lock>保存名称</button>
          </form>
        </figure>
        <details class="studio-card" data-field="compareBox" hidden>
          <summary>并排比较生成结果</summary>
          <div class="studio-grid studio-compare">
            <figure>
              <label>左侧插画<select data-field="compareLeft"></select></label>
              <img data-field="compareLeftImage" alt="左侧插画">
              <figcaption data-field="compareLeftCaption"></figcaption>
            </figure>
            <figure>
              <label>右侧插画<select data-field="compareRight"></select></label>
              <img data-field="compareRightImage" alt="右侧插画">
              <figcaption data-field="compareRightCaption"></figcaption>
            </figure>
          </div>
        </details>
        </div>
      </dialog>

      <dialog class="studio-library-window" data-field="comicLibrary" aria-labelledby="avs-comic-library-title">
        <header><h2 id="avs-comic-library-title">漫画库</h2><button type="button" data-field="closeComicLibrary" autofocus>返回</button></header>
        <div class="studio-scroll studio-stack">
          <p class="studio-note" data-field="comicHistoryStatus" role="status"></p>
          <div class="studio-grid">
            <label>图片范围<select data-field="comicHistoryScope"><option value="all">全部角色卡</option><option value="chat">当前聊天</option><option value="current">当前角色卡</option></select></label>
            <label>搜索名称或画风<input data-field="comicHistorySearch" maxlength="100"></label>
            <label class="studio-check"><input type="checkbox" data-field="comicHistoryFavorites">只看收藏</label>
          </div>
          <div class="studio-gallery studio-comic-gallery" data-field="comicHistoryCards"></div>
          <div class="studio-row studio-actions">
            <button type="button" data-field="comicHistoryPrev">上一批</button>
            <button type="button" data-field="comicHistoryNext">下一批</button>
          </div>
          <figure data-field="comicHistoryDetail" hidden>
            <div class="studio-row studio-actions">
              <button type="button" data-field="comicHistoryBack">返回列表</button>
              <label class="studio-grow">预览页<select data-field="comicHistoryPage"></select></label>
              <button type="button" class="studio-primary" data-field="comicHistoryResume">继续编辑本页</button>
              <button type="button" data-field="comicHistoryDownload">下载本页 PNG</button>
              <button type="button" data-field="comicHistoryInsert">把本页插入正文</button>
              <button type="button" data-field="comicFavorite" data-lock>收藏</button>
            </div>
            <canvas class="studio-comic-canvas" data-field="comicHistoryCanvas" role="img" aria-label="已保存漫画页"></canvas>
            <details class="studio-card">
              <summary>查看出图参数与提示词</summary>
              <label>画格<select data-field="comicHistoryPanel"></select></label>
              <label data-field="comicHistoryVersionLabel">版本<select data-field="comicHistoryVersion"><option value="current">当前</option><option value="previous">上一版</option></select></label>
              <dl class="studio-metadata" data-field="comicHistoryParams"></dl>
              <pre class="studio-prompt-view" data-field="comicHistoryPrompt"></pre>
            </details>
            <form class="studio-row studio-actions" data-field="comicHistoryRename">
              <label class="studio-grow">漫画名称<input data-field="comicHistoryName" maxlength="54" required></label>
              <button type="submit">保存名称</button>
            </form>
            <div class="studio-row studio-actions">
              <button type="button" data-field="comicHistoryClearPage">删除本页画格</button>
              <button type="button" data-field="comicHistoryDelete">删除漫画</button>
            </div>
          </figure>
        </div>
      </dialog>

      <dialog class="studio-library-window studio-insert-window" data-field="chatArtDialog" aria-labelledby="avs-chat-art-title">
        <header><h2 id="avs-chat-art-title">插入正文</h2><button type="button" data-field="chatArtBack" autofocus>返回</button></header>
        <div class="studio-scroll studio-stack">
          <p class="studio-note" data-field="chatArtTitle"></p>
          <label>插到哪一楼<select data-field="chatArtFloor"></select></label>
          <div class="studio-row" data-field="chatArtJump" hidden><input data-field="chatArtNumber" type="number" min="0" placeholder="楼号，留空显示全部"><button type="button" data-field="chatArtLocate">定位</button></div>
          <div class="studio-grid" data-field="chatArtPlace">
            <label>正文段落<select data-field="chatArtBlock"></select></label>
            <label>插入位置<select data-field="chatArtPosition">
              <option value="after">段落之后</option>
              <option value="before">段落之前</option>
              <option value="cursor">在光标处</option>
            </select></label>
          </div>
          <label>查看本段，点正文可定位到光标处<textarea data-field="chatArtText" rows="5" readonly></textarea></label>
          <details class="studio-card" data-field="chatArtManage" hidden>
            <summary>本楼已插入的图片</summary>
            <div class="studio-stack" data-field="chatArtAttached"></div>
          </details>
        </div>
        <footer class="studio-stack">
          <div data-field="chatArtMeter" hidden>
            <strong data-field="chatArtStep"></strong>
            <progress data-field="chatArtProgress" aria-label="正文插图已完成步骤" max="6" value="0" style="display:block;width:100%;height:10px;margin-top:5px;accent-color:#0876c9"></progress>
          </div>
          <p data-field="chatArtStatus" class="studio-note" role="status"></p>
          <button type="button" data-field="chatArtBackground" hidden>关闭窗口，后台继续</button>
          <button type="button" class="studio-primary" data-field="chatArtInsert">确认插入</button>
        </footer>
      </dialog>

      <dialog class="studio-library-window" data-field="revisionDialog" aria-labelledby="avs-revision-title">
        <header><h2 id="avs-revision-title" data-field="revisionTitle"></h2><button type="button" data-field="revisionBack">返回</button></header>
        <form class="studio-scroll studio-stack" data-field="revisionForm">
          <p class="studio-note" data-field="revisionTarget"></p>
          <label data-field="revisionRecipeRow" hidden>修改配方<select data-field="revisionRecipe"></select></label>
          <fieldset class="studio-card studio-stack"><legend>允许修改的内容</legend><div class="studio-grid" data-field="revisionGroups"></div></fieldset>
          <label data-field="revisionDirectionsRow">这张图怎么改<textarea data-field="revisionDirections" rows="3"
            maxlength="${REVISION_LIMIT}" placeholder="例如镜头拉远，露出人物全身"></textarea></label>
          <div class="studio-stack" data-field="revisionFields" hidden></div>
          <label class="studio-check" data-field="revisionSeedRow" hidden><input type="checkbox" data-field="keepSeed">沿用这张图的种子</label>
          <label>应用范围<select data-field="revisionScope">
            <option value="once">仅本次使用</option><option value="card">记住本卡</option><option value="recipe">另存修改配方</option>
          </select></label>
          <label data-field="revisionNameRow" hidden>修改配方名称<input data-field="revisionName" maxlength="60"></label>
          <p class="studio-note" data-field="revisionError" role="status"></p>
          <button type="submit" class="studio-primary">审阅修改后的提示词</button>
        </form>
      </dialog>

      <section data-page="settings" hidden><div class="studio-page-head"><h3>连接与设置</h3><p class="studio-note">先设置生图连接。需要自动编写画面时，再设置提示词 API。</p></div>${connectionPanel(modelButtons)}</section>
      ${imageEditorMarkup()}
    </div>
    <footer class="studio-footer">
      <div data-field="progressBox" class="studio-progress" hidden>
        <p data-field="progressText"></p>
        <progress data-field="progress" max="1" aria-label="生图任务进度"></progress>
      </div>
      <p data-field="status" role="status" aria-live="polite"></p>
      <div class="studio-action-dock" data-field="actionDock" aria-label="当前页面主要操作"></div>
      <div class="studio-row studio-actions">
        <button type="button" class="studio-primary studio-grow" data-field="make" data-lock>一键画当前回复</button>
        <button type="button" data-field="retryDrawing" data-lock hidden>用现有草稿重试</button>
        <button type="button" data-field="cancel" hidden>取消任务</button>
      </div>
    </footer>`;
}
