import {NATIVE_IMAGE_PROVIDERS, nativeImageOptions} from './image-providers.js';
import {FANDOM_WORK_TYPES} from './fandom.js';
import {TASK_PRESETS, TASK_PRESET_LIMIT} from './task-presets.js';
import {comfyProfilesMarkup} from './comfy-profiles-view.js';
import {storageMarkup} from './storage-view.js';

function nativeImageConnection(protocol) {
    const provider = NATIVE_IMAGE_PROVIDERS[protocol];
    const models = Object.entries(provider.models);
    const options = values => [...new Set(values)].map(value =>
        `<option value="${value}">${value === 'auto' ? '自动' : value}</option>`).join('');
    const capabilities = models.map(([id]) => nativeImageOptions(protocol,id));
    return `<div class="studio-stack" data-field="${protocol}Connection" hidden>
        <label>API 地址<input data-field="${protocol}Base" type="url" data-lock></label>
        <label>${provider.keyLabel || provider.label} API Key<input data-field="${protocol}Key" type="password" autocomplete="off" data-lock></label>
        ${provider.customModels ? `<label>${protocol==='seedream'?'生图模型或部署 ID':'生图模型（可手填日期版本）'}<input data-field="${protocol}Model" list="avs-${protocol}-models" maxlength="160" autocomplete="off" data-lock></label>
            <datalist id="avs-${protocol}-models">${models.map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</datalist>` :
            `<label>生图模型<select data-field="${protocol}Model" data-lock>${models.map(([id,label]) =>
            `<option value="${id}">${label}</option>`).join('')}</select></label>`}
        ${protocol==='gemini'?'<label>图片接口<select data-field="geminiTransport" data-lock><option value="interactions">Interactions（默认）</option><option value="generateContent">generateContent（兼容部分中转）</option></select></label>':''}
        <div class="studio-grid studio-grid-compact">
            <label>画幅比例<select data-field="${protocol}Aspect" data-lock>${options(capabilities.flatMap(c => c.aspects))}</select></label>
            <label>分辨率<select data-field="${protocol}Resolution" data-lock>${options(capabilities.flatMap(c => c.resolutions))}</select></label>
            ${protocol === 'grok' ? '<label data-field="grokQualityRow">画质<select data-field="grokQuality" data-lock><option value="auto">随模型</option><option value="low">低</option><option value="medium">中</option></select></label>' : ''}
        </div>
        ${protocol==='seedream'?`<label>图片水印<select data-field="seedreamWatermark" data-lock><option value="default">跟随服务端</option><option value="on">开启</option><option value="off">关闭</option></select></label>
          <p class="studio-note">使用火山方舟 / BytePlus 图片协议。不同地域和渠道的模型 ID 可能不同，可直接填写控制台部署 ID；未知 ID 按保守文生图配置，不猜测参考图能力。</p>`:''}
        ${protocol==='qwen'?`<div class="studio-row"><button type="button" data-qwen-base="https://dashscope.aliyuncs.com" data-lock>北京地址</button>
          <button type="button" data-qwen-base="https://dashscope-intl.aliyuncs.com" data-lock>新加坡地址</button></div>
          <p class="studio-note">千问 Qwen-Image 原生同步图片接口。模型、密钥和服务域名须属于同一地域，可填写控制台工作空间域名。不要填写 compatible-mode 聊天地址。2.0 可接受的提示词较短，复杂画风或多人场景建议选 3.0；超预算会提示，不自动截短。旧版异步模型请使用对应兼容服务或 ComfyUI。</p>`:''}
        ${protocol==='minimax'?`<div class="studio-row"><button type="button" data-minimax-base="https://api.minimax.cn/v1" data-lock>国内地址</button>
          <button type="button" data-minimax-base="https://api.minimax.io/v1" data-lock>国际地址</button></div>
          <label data-field="minimaxWatermarkRow" hidden>图片水印<select data-field="minimaxWatermark" data-lock><option value="default">跟随服务端</option><option value="on">开启</option><option value="off">关闭</option></select></label>
          <p class="studio-note">使用 MiniMax 图片接口，密钥与服务区域须对应，基础地址包含 /v1。H3 文生图关闭自动扩写；带参考图时服务端会强制扩写，所以画师串采用纯文字路线。旧 image-01 系列提示词上限较短，超限会提示，不自动截短；旧型号只支持人物图参考。H3 最长等待约十分钟，失败不自动重发。</p>`:''}
    </div>`;
}

export function generationCategoryNavigation(location) {
    return `<nav class="studio-generation-nav" aria-label="本轮生图类目 · ${location}">

        <button type="button" data-generation-category="comfy" aria-pressed="false" data-lock>ComfyUI</button>
        <button type="button" data-generation-category="other" aria-pressed="false" data-lock>其它模型</button>
      </nav>`;
}

/** Connection settings are grouped by the user's task; all controller fields stay stable. */
export function connectionPanel(modelButtons) {
    return `
      <div class="studio-setup-actions">
        <div class="studio-actions"><button type="button" class="studio-primary" data-field="save" data-lock>保存连接与偏好</button><button type="button" data-field="setupBack" data-lock>返回创作</button></div>
        <nav class="studio-setup-shortcuts" aria-label="设置分类">
          <button type="button" data-connection-jump="imageConnectionSection">生图连接</button>
          <button type="button" data-connection-jump="visionConnectionSection">提示词</button>
          <button type="button" data-connection-jump="schoolReading">人物来源</button>
          <button type="button" data-connection-jump="schoolBackup">备份空间</button>
        </nav>
      </div>
      <label>视觉模型失败后重试<select data-field="visionRetryLimit" data-lock>
        <option value="5">最多 5 次</option><option value="2">最多 2 次</option><option value="0">不重试</option>
        <option value="continuous">持续重试，直到取消（可能重复计费）</option></select></label>
      <div class="studio-group studio-stack">
        <h3 class="studio-group-heading">AI 扫楼 API</h3>
        <label class="studio-check"><input type="checkbox" data-field="scanSeparate">单独配置扫楼 API</label>
        <p class="studio-note">默认共用视觉模型。此处只影响 AI 扫楼，本地扫楼不调用模型。</p>
        <div data-field="scanFields" hidden>
          <label>独立地址<input data-field="scanBase" type="url" autocomplete="off"></label>
          <label>模型名称<input data-field="scanModel" autocomplete="off"></label>
          <label>独立密钥<input data-field="scanKey" type="password" autocomplete="off"></label>
          <p class="studio-note">沿用「在此浏览器记住密钥」偏好。请使用兼容 Chat Completions 的服务。</p>
        </div>
        <button type="button" data-field="saveScan">保存扫楼设置</button>
        <span role="status" data-field="scanStatus"></span>
      </div>
      <div data-field="themeSettings"></div>
      <div class="studio-group studio-stack" data-field="imageConnectionSection">
        <h3 class="studio-group-heading">生图连接</h3>
        <p class="studio-note">选择本轮生图类目，配置对应的连接。</p>
        ${generationCategoryNavigation('设置')}
          <label hidden>使用的接口<select data-field="imageProvider" data-lock hidden>
            <option value="official">NovelAI 官方生图 API</option>
            <option value="other">其它生图 API</option>
            <option value="comfy">ComfyUI 工作流</option>
          </select></label>
        <div class="studio-stack studio-generation-pane" data-generation-pane="nai">
          <h4 class="studio-group-heading">NovelAI 连接</h4>
          <label>服务来源<select data-field="naiService" data-lock><option value="official">NovelAI 官方</option><option value="relay">NovelAI 中转</option></select></label>
        <fieldset class="studio-models" data-field="naiModelRow">
          <legend data-field="naiModelLabel">生图模型</legend>
          <div class="studio-model-buttons">${modelButtons}</div>
          <input type="hidden" data-field="naiModel">
        </fieldset>
          <div class="studio-stack" data-field="officialConnection">
            <label>API 地址<input data-field="naiBase" type="url" readonly></label>
            <label>NovelAI Token<input data-field="naiKey" type="password" autocomplete="off" data-lock></label>
          </div>
          <div class="studio-stack studio-generation-host" data-field="naiRelayHost" hidden></div>
          <p class="studio-note">画师串、画幅与采样参数在「画风 → NovelAI」中设置。</p>
          <button type="button" data-jump="styles">调整画师串与出图参数</button>
        </div>
        <div class="studio-stack studio-generation-pane" data-generation-pane="other" hidden>
          <h4 class="studio-group-heading">其它模型连接</h4>
          <p class="studio-note">GPT、Gemini、Grok、Qwen、Seedream 与 MiniMax 在这里选择。NovelAI 中转请使用 NovelAI 类目。</p>
          <div class="studio-stack studio-generation-host" data-field="otherModelsHost">
          <div class="studio-stack" data-field="otherConnection" hidden>
            <div data-field="naiRelayReferenceRow" hidden><label class="studio-check"><input type="checkbox" data-field="naiRelayReference" data-lock>此 NAI 中转明确支持原图精确参考</label><p class="studio-note">按接口说明开启，仅记住当前端点。未确认时不发送精确参考；本轮明确要求原图时会停止提示，不会悄悄改成文字出图。</p></div>
            <label>兼容协议<select data-field="otherProtocol" data-lock>
              <option value="openai">OpenAI 兼容图片生成</option>
              <option value="nai">NovelAI 参数接口（含中转）</option>
              <option value="grok">${NATIVE_IMAGE_PROVIDERS.grok.label}</option>
              <option value="gemini">${NATIVE_IMAGE_PROVIDERS.gemini.label}</option>
              <option value="seedream">${NATIVE_IMAGE_PROVIDERS.seedream.label}</option>
              <option value="qwen">${NATIVE_IMAGE_PROVIDERS.qwen.label}</option>
              <option value="minimax">${NATIVE_IMAGE_PROVIDERS.minimax.label}</option>
            </select></label>
            <div class="studio-stack" data-field="compatibleConnection">
              <label>API 地址<input data-field="otherBase" type="url" data-lock></label>
              <p class="studio-note" data-nai-only>NAI 中转请按服务商说明填写地址。原生转发可选 NovelAI 参数接口；常用 images/generations 中转可选 OpenAI 兼容，并在下方使用自动识别或 NovelAI 中转 JSON。可填写基础地址 /v1 或完整生图端点。原图精确参考还需服务商支持并在上方确认。</p>
              <label>API 密钥<input data-field="otherKey" type="password" autocomplete="off" data-lock></label>
              <div class="studio-row studio-actions"><label class="studio-grow">生图模型名<input data-field="otherModel" autocomplete="off" data-lock></label>
                <button type="button" data-field="otherModels" data-lock>获取模型</button></div>
              <details class="studio-card studio-stack" data-field="otherReferenceModeRow"><summary>参考图与中转参数（可选）</summary><label>图片参数与参考图方式<select data-field="otherReferenceMode" data-lock><option value="auto">自动识别已知 GPT／NAI 图片模型</option><option value="nai-json">NovelAI 中转参数 JSON（images/generations）</option><option value="nai-envelope">NovelAI nai 扩展 JSON（images/generations，按服务商说明）</option><option value="nai-native">NovelAI 原生 JSON 转发（ai/generate-image）</option><option value="nai-stream">NovelAI 流式转发（ai/generate-image-stream）</option><option value="edits">服务商确认支持 GPT 格式图片文件上传（images/edits）</option><option value="qwen-json">服务商确认支持 Qwen 图片 JSON（images/generations）</option><option value="grok-json">服务商确认支持 Grok 图片 JSON（images/edits）</option><option value="seedream-json">服务商确认支持 Seedream JSON（images/generations）</option><option value="minimax-json">服务商确认支持 MiniMax H3 JSON（images/edits）</option></select></label><p class="studio-note">NAI 4.5／5 在自动识别下使用 NovelAI 中转参数 JSON，继续用当前地址与密钥；自定义别名可显式选择 NovelAI 中转 JSON，再用上方按钮选择4.5或5参数格式。nai 扩展包装请按服务商说明选择。兼容聊天、文生图和参考图是三项不同能力。同名 images/edits 也可能要求不同格式，请按服务商说明选择。仅记住当前地址与模型，换地址或模型后不继承；未确认的参考方式会停止，不会去掉原图或自动换协议重发。</p><p class="studio-note">Gemini 兼容文生图可继续使用本协议；参考图需服务商明确支持，Google 官方地址请使用 Gemini 原生图片接口。Grok、Qwen 的原生 JSON 与 GPT 图片文件格式不同；Seedream、MiniMax 中转可选择上方各自的 JSON 方式，完整参数也可使用对应原生协议。MiniMax H3 带图会强制扩写，不能锁定画师串；纯文字会关闭扩写。</p></details>
              <p class="studio-note" data-field="naiRelayStatus" role="status" hidden></p>
              <label data-field="otherSizeRow">画幅<select data-field="otherSize" data-lock>
                <option value="auto">由服务商决定</option>
                <option value="1024x1024">方形 · 1024 × 1024</option>
                <option value="1024x1536">竖幅 · 1024 × 1536</option>
                <option value="1536x1024">横幅 · 1536 × 1024</option><option value="2048x2048" data-relay-size hidden>方形 · 2048 × 2048</option><option value="1664x2496" data-relay-size hidden>竖幅 · 1664 × 2496</option><option value="2496x1664" data-relay-size hidden>横幅 · 2496 × 1664</option>
              </select></label>
              <label data-field="otherReplyRow">回图格式<select data-field="otherReply" data-lock>
                <option value="default">服务商默认</option>
                <option value="b64_json">Base64（服务商支持时）</option>
              </select></label>
              <small data-field="gptReplyNote" hidden>GPT Image 使用服务商默认回图格式。</small>
            </div>
            ${nativeImageConnection('grok')}
            ${nativeImageConnection('gemini')}
            ${nativeImageConnection('seedream')}
            ${nativeImageConnection('qwen')}
            ${nativeImageConnection('minimax')}
          </div>
          </div>
        </div>
        <div class="studio-stack studio-generation-pane" data-generation-pane="comfy" hidden>
          <h4 class="studio-group-heading">ComfyUI 连接与工作流</h4>
          <div class="studio-stack" data-field="comfyConnection" hidden>
            <label>ComfyUI 地址<input data-field="comfyBase" type="url" placeholder="http://192.168.1.20:8188" data-lock></label>
            <p class="studio-note">连接已经运行的自部署 ComfyUI。手机访问电脑时填电脑的局域网地址，127.0.0.1 指当前浏览器所在设备。服务需允许局域网访问及酒馆网页跨域读取。</p>
            <button type="button" data-field="comfyQuickTest" data-lock>仅测试连接（不下载节点）</button>
            <button type="button" data-field="comfyTest" data-lock>检查连接与工作流</button>
            <details class="studio-card">
              <summary>认证（可选）</summary>
              <label>服务访问令牌（Bearer）<input data-field="comfyKey" type="password" autocomplete="off" data-lock></label>
              <p class="studio-note">用于你的服务入口认证。官方 Comfy 云账户及付费 API 节点需要另外的接入方式，不是此处的令牌。</p>
            </details>
            <label class="studio-file">导入工作流 JSON（API／普通节点图）<input data-field="comfyImport" type="file" accept=".json,application/json" data-lock></label>
            <p class="studio-note">API 格式 JSON 可离线导入。普通节点图会读取当前服务器节点说明，仅转换能够确认的控件与连线；自定义前端控件、虚拟节点或子图无法确认时，请在 ComfyUI 导出 API 格式。本操作只读取节点说明，不会提交出图。</p>
            <button type="button" data-field="comfyDelete" data-lock>删除已保存工作流</button>
            <p class="studio-note" data-field="comfyStatus"></p>
            <p class="studio-note" data-field="comfyCheckStatus" role="status" style="white-space:pre-wrap;overflow-wrap:anywhere"></p>
            ${comfyProfilesMarkup()}
            <label>提示词格式<select data-field="comfyPromptMode" data-lock>
              <option value="tags">标签（适合 SDXL 等）</option>
              <option value="prose">自然语言（适合 FLUX 等）</option>
            </select></label>
            <details class="studio-card studio-stack" data-field="comfyBindings" hidden>
              <summary>工作流节点设置</summary>
              <label>正面词<select data-field="comfyPositive" data-lock></select></label>
              <label>负面词<select data-field="comfyNegative" data-lock></select></label>
              <label>回图节点<select data-field="comfyOutput" data-lock></select></label>
              <label>种子入口<select data-field="comfySeed" data-lock></select></label>
              <p class="studio-note">复杂工作流可指定一个种子入口，未指定时保留各节点原值。用 {{positive}} / %prompt%、{{negative}} / %negative_prompt% 和 {{seed}} / %seed% 可指定替换位置；工作流里的尺寸与其它参数保持原样。</p>
            </details>
          </div>
        </div>
      </div>

      <div class="studio-group studio-stack" data-field="visionConnectionSection">
        <h3 class="studio-group-heading">提示词 API</h3>
        <p class="studio-note">把剧情、角色档案和本轮要求整理成画面提示词。手写提示词出图时可以不配置。</p>
          <label>API 地址<input data-field="visionBase" type="url" data-lock></label>
          <div class="studio-row studio-actions"><label class="studio-grow">提示词模型名<input data-field="visionModel" autocomplete="off" data-lock></label>
            <button type="button" data-field="models" data-lock>获取模型</button></div>
          <label>提示词 API 密钥<input data-field="visionKey" type="password" autocomplete="off" data-lock></label>
          <p class="studio-note">上传参考图片时，这个模型还需支持看图。</p>
          <label class="studio-check"><input data-field="useVisionPreset" type="checkbox" data-lock>正文创作使用对话补全预设</label>
          <p class="studio-note">画风提取使用独立的看图分析规则，沿用上方支持看图的连接，不带入正文创作预设。</p>
          <div class="studio-row studio-actions" data-field="visionPresetRow" hidden>
            <label class="studio-grow">所选预设<input data-field="visionPresetName" readonly placeholder="请选预设"></label>
            <button type="button" data-field="chooseVisionPreset" data-lock>选择预设</button>
          </div>
      </div>

      <details class="studio-group studio-stack" data-field="schoolReading">
        <summary class="studio-group-heading">同人和角色资料（可选）</summary>
        <p class="studio-note">决定绘图时读取哪些人物资料。角色卡和世界书中的当前设定优先。</p>
          <label class="studio-check"><input type="checkbox" data-field="fandomEnabled" data-lock>同人作品人物联网搜索</label>
          <div class="studio-stack" data-field="fandomWorks" hidden>
            <p class="studio-note">按当前角色卡或群聊保存。搜索使用上方的视觉提示词 API，需接口和模型都支持联网。</p>
            ${Object.entries(FANDOM_WORK_TYPES).map(([type,label])=>`
              <label class="studio-check"><input type="checkbox" data-fandom-type="${type}" data-lock>${label}</label>
              <div class="studio-card studio-stack" data-fandom-work="${type}" hidden>
                <label>作品名称（必填）<input data-fandom-value="title" aria-required="true" maxlength="100" autocomplete="off" data-lock></label>
                <label>同人作品链接（选填）<input data-fandom-value="url" type="url" maxlength="500" autocomplete="off" data-lock></label>
                <label>同人作品人物（选填）<input data-fandom-value="characters" maxlength="400" placeholder="多个人物可用顿号分隔" data-lock></label>
              </div>`).join('')}
            <p class="studio-note" data-field="fandomConnectionStatus" role="status" hidden></p>
          </div>
          <label>读取多少前文<select data-field="contextCount" aria-label="前文范围" data-lock><option value="0">只读取目标楼层</option><option value="2">附带前两条 AI 回复作背景</option></select></label>
          <label class="studio-check"><input type="checkbox" data-field="useArchive" data-lock>有资料时参考 AVS 角色档案</label>
      </details>

      <details class="studio-group studio-stack">
        <summary class="studio-group-heading">高级：任务要求与请求记录</summary>
        <p class="studio-note">需要调整提取方式或排查接口问题时再展开，不影响日常一键绘图。</p>
          <details class="studio-card studio-stack">
            <summary>专业知识与审美指导</summary>
            <label class="studio-check"><input type="checkbox" data-field="knowledgeCreative" data-lock checked>正文：主动视觉设计与专业美术指导</label>
            <label class="studio-check"><input type="checkbox" data-field="knowledgeAesthetic" data-lock checked>默认画风：增强商业二次元审美指导</label>
            <label class="studio-check"><input type="checkbox" data-field="knowledgeReference" data-lock checked>参考图片：专业观察与画法迁移指导</label>
            <p class="studio-note">默认启用，关闭可作对照。参考画风和画师串按所选来源表现；画风提取忠实观察原图。仅关闭此处的审美指导不会更换已选画风。沿用原有调用，不额外增加分析轮次。</p>
          </details>
          <details class="studio-card studio-stack">
            <summary>任务预设</summary>
            <label>选择任务<select data-field="taskPreset" data-lock>${Object.entries(TASK_PRESETS).map(([value,{label}])=>
                `<option value="${value}">${label}</option>`).join('')}</select></label>
            <label>任务要求<textarea rows="4" data-field="taskPresetText" maxlength="${TASK_PRESET_LIMIT}" data-lock></textarea></label>
            <div class="studio-row studio-actions">
              <button type="button" data-field="taskPresetSave" data-lock>保存此任务预设</button>
              <button type="button" data-field="taskPresetReset" data-lock>恢复此任务默认</button>
            </div>
          </details>
          <details class="studio-card studio-stack">
            <summary>查看 AVS 最近提交的内容</summary><p class="studio-note">这里显示交给浏览器前的内容。插件可能继续修改请求，最终内容以服务端收到的为准。</p>
            <label>查看哪一步<select data-field="requestStage"><option value="vision">视觉提示词</option>
              <option value="image">生图</option></select></label>
            <pre class="studio-prompt-view" data-field="requestPreview"></pre>
          </details>
      </details>

      <div class="studio-group studio-stack">
        <h3 class="studio-group-heading">通知与密钥</h3>
        <label class="studio-check"><input data-field="remember" type="checkbox" data-lock>在此浏览器记住密钥</label>
        <label class="studio-check"><input type="checkbox" data-field="toasts" data-lock>完成或失败时发送酒馆通知</label>
      </div>
      ${storageMarkup().replace('class="studio-card studio-stack"','class="studio-group studio-stack" data-field="schoolBackup"')}`;
}
