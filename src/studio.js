import {setupNavigation} from './daily/interface.js';
import {createRestylePicker,restyleSource,styleOptions,applyRestyle,restyleStamp,sameRoute,styleTitle} from './daily/restyle.js';
import {queueJournal,rehydrateTask,belongsToChat} from './daily/queue-journal.js';
import {createWorkTrace,pictureOrigin} from './daily/provenance.js';
import {createRecentWorks} from './daily/recent.js';
import {resumeComicSource,revisionArchive} from './comic/project.js';
import {currentFrameNotes,blockingSummary,naiPanelMotion} from './comic/continuity.js';
import {posterOrigin,posterRoster,verifyPosterSelection} from './portrait/entry.js?v=330';
import {createGroupView} from './illustration/group-view.js';
import {makeBorrowedStyle} from './illustration/borrow-style.js';
import {installAvsTheme} from './ui-theme.js';
import {createPromptReview,requestPromptSummary,applyReviewedPrompts,revisionInputs} from './prompt-review.js?v=332';
import {normalizeNaiAdjustment,resolveNaiParameters} from './nai-auto-parameters.js';
import {boundStyleParameters} from './style-profiles.js';
import {NAI_ADVANCED_DEFAULTS,normalizeNaiAdvanced} from './nai-advanced.js';
import {comfyConnectionInfo} from './comfy-connection.js';
import {createComfyParametersView} from './comfy-parameters-view.js';
import {historyArtistPlan,rawArtistDiagnostics} from './artist-compatibility.js';
import {generationCategory,assertGenerationCategory,createGenerationCategories,captureGenerationCategory,selectGenerationCategory} from './generation-categories.js';
import {createCategoryKeyStore} from './category-keys.js';
import {naiConnectionProtocol,resolveNaiConnection,assertNaiRelayConnection,imageConnectionBindingKey} from './nai-relay.js';
import {analyzeReferenceUpload,referenceMetadataArchive,referenceVisualStatus} from './reference-upload.js?v=324';
import {trialView} from './illustration/nai-trial-view.js';
import {createReferenceStyleTestView} from './reference-style-test-view.js';
import {replyReader} from './reply-reading.js';
import {openReplyReadingView} from './reply-reading-view.js';
import {RECIPE_ROUTES, recipeRoute, snapshotRecipe, readRecipe, decodeRecipeFile, encodeRecipeFile, comparableRecipe} from './recipes.js';
import {comicPanelOptions,comicSpec,comicFingerprint} from './comics.js';
import {createComicView} from './comic-view.js';
import {createComicHistory} from './comic-history.js';
import {SHOT_FIELDS, SHOT_ROLE_FIELDS, SHOT_ACTION_FIELDS, SHOT_SIDES, SHOT_DEPTHS, SHOT_ROLE_LIMITS, normalizeShot} from './shots.js';
import {NAI_REFERENCE_DEFAULTS, prepareNaiPortrait,prepareNaiReference} from './nai-reference.js';
import {archiveScope} from './identity.js';
import {FANDOM_WORK_TYPES, adaptedDrawingCard, configuredFandomWorks, fandomCardKey, mergeFandomLooks, readDrawingCanon, scopeFandom} from './fandom.js';
import {sourceAt, prose, optionalLooks, priorContext, withPassage, passageKey} from './scene.js?v=315';
import {createPassagePicker} from './passage-picker.js';
import {MODELS, MODEL_NAMES, OFFICIAL_NAI, IMAGE_PATHS, STYLE_FIELDS, SAMPLERS, DRAW_DEFAULTS, knownNaiModel, isGptImageModel, endpoint, extractStyle, analyzeArtistTemplate, searchFandom, planScene, planComic, planPoster, rewriteScene, scanComicArt, generate as generateImage, generatedImageInfo, drawOptions, compileImagePrompt, makeImageBody, makeImageRequest, identityImageLimit, supportsStyleImage, availableModels} from './api.js?v=330';
import {NATIVE_IMAGE_PROVIDERS, nativeImageOptions} from './image-providers.js';
import {scanSettings} from './archive/scan-api.js?v=330';
import {localWardrobe,withLocalPeople} from './archive/portraits.js';
import {archiveService} from './archive/world.js?v=330';
import {applyMossFrame,applyMossSampler} from './moss-frame.js?v=332';
import {mobileStudio} from './mobile.js?v=332';
import {packetBrief} from './replay.js';
import {createProfiles,store as profileStore} from './profiles.js?v=324';
import {thumbnailView} from './thumbnail-view.js?v=317';
import {pictureLibrary,historyMatches} from './library.js?v=320';
import {createAcademyFeedback} from './theme.js';
import {chatPresetManager, presetNames, visionPreset} from './presets.js';
import {workshopPanel, CANVASES, STUDIO_PAGES, studioPageGroup} from './panel.js?v=330';
import {DRAW_BRIEF_FIELDS, readDrawBrief} from './planning.js';
import {DEFAULT_ART_LABEL, readArtistString, REFERENCE_TECHNIQUE_FIELDS} from './anime-art.js';
import {REFERENCE_SIGNATURE_FIELDS} from './style-analysis.js';
import {artistSourceFor} from './artist-sources.js';
import {decodeArtistImport,encodeArtistRecipe} from './artist-import.js';
import {materializeArtistImport,normalizeImportedRecipe} from './artist-import-state.js';
import {artistEditorEntry,artistEditorAdaptive} from './artist-editor-state.js';
import {assertNaiArtist,isNaiArtistRequired} from './nai-artist-policy.js';
import {artistTemplateInput, artistTemplateStatus, setArtistTemplatePart} from './artist-template.js';
import {readImageMetadata} from './image-metadata.js';
import {createEmbeddedStyleView} from './embedded-style-view.js';
import {importComfyWorkflow, comfyWorkflowChoices, comfySeedBinding, validateComfyWorkflow, testComfyConnection, checkComfyWorkflow, inspectComfyServer} from './comfyui.js';
import {createChatArtView} from './chat-art.js?v=3.2.4';
import {posterCharacters, posterCharacter, posterOptions} from './poster.js?v=330';
import {TASK_PRESETS, taskPresetText, requestPreview} from './task-presets.js';
import {createRevisionView} from './revision-view.js?v=315';
import {createStyleProfilesView} from './style-profiles-view.js';
import {createWorkQueue} from './work-queue.js';
import {createWorkQueueView} from './work-queue-view.js';
import {direct,gate,remember} from './lite-policy.js';
import {shouldIllustrate} from './api.js?v=330';
import {createAutomaticDrawing} from './automatic-drawing.js';
import {createStorageView} from './storage-view.js?v=3.1.5';
import {createComfyProfilesView} from './comfy-profiles-view.js';
import {applyComfyProfile,captureCurrentComfyProfile} from './comfy-profiles.js';
import {wandOnly} from './wand-only.js';
import {createImageEditor} from './image-editor.js';
import {makeInpaintRequest,inpaintSupport,prepareEditInstruction} from './inpaint.js?v=324';
import {createNaiVibeStore,prepareNaiVibes,applyNaiVibes,assertNaiVibeCompatible} from './nai-vibe.js';
import {createVibeView} from './vibe-view.js';
import {fingerprintReference} from './reference-image.js';
import {geminiImageTransport,geminiImagePath} from './image-providers.js';
import {createNaiStyleCache} from './nai-style-cache.js';
import {scenePlanKey,sceneStructureSummary} from './scene-plan-state.js';
import {normalizeStoredReferenceStyles} from './reference-style-state.js';
import {createPortraitView} from './portrait-view.js';
import {portraitSubject,portraitLabel,portraitArchiveCharacter,referenceSignature} from './portrait-project.js?v=330';
import {referenceSelectionMap,referenceRegionDetails} from './reference-selection.js';
import {planPortrait,extractPortraitReferences} from './api.js?v=330';
import {reviewArtwork} from './api.js?v=330';
import {createArtReview} from './art-review.js';
import {styleImagePreference,wantsStyleImage} from './request-style-trace.js';
import {creationReadiness} from './creation-readiness.js';
import {createWorkspaceLayout} from './workspace-layout.js';

import {chooseNames,momentReceipt,momentLabel} from './moment.js?v=315';
import {makeIllustrationStorage} from './illustration-store.js';
import {archiveTransport} from './avs-text.js?v=324';
export function installStudio(host, owner, kind, css, warm=true) {
    const {document, Option, MutationObserver, Image, URL} = host;
    const slot = '__AVS_ILLUSTRATION_STUDIO__', legacy = '__AVS_VISUAL_WORKSHOP_R2__', version = '1.10.5-r3.3.2';
    const existing = host[slot];
    if (existing) {
        const order = version.localeCompare(existing.version ?? '', 'en', {numeric:true});
        if (order < 0 || (order === 0 && (existing.kind === 'extension' || existing.owner === owner))) return existing;
    }
    existing?.dispose();
    const previousBridge = host[legacy];
    const sharedTheme=installAvsTheme(host);
    let lastStudioTap;
    const stylePicker=createRestylePicker(host,event=>{
        if(event.detail)lastStudioTap={when:event.timeStamp,x:event.clientX,y:event.clientY};
    });
    let autoEpoch=0;const autoHistory=new Map(),autoTickets=new Map(),autoRequests=new WeakSet(),liveAuto=new WeakMap();
    const autoOptions=()=>settings().automaticDrawing||{};
    function autoStatus(message){const el=field('liteStatus');if(el)el.textContent=message;}
    const promptReview=createPromptReview(host,()=>lastStudioTap);
    async function reviewRequests(entries,signal,title,valid=()=>true){
        signal?.throwIfAborted();const scope=archiveScope(context());
        await promptReview.open(entries,{signal,scope,title,valid:()=>!disposed&&scope===archiveScope(context())&&valid()});
        signal?.throwIfAborted();if(!valid())throw Error('创作内容已改变，请重新审阅。');
    }
    async function generate(connection,key,request,signal,onReceiving,taskId){
        const resuming=connection.imageProtocol==='comfy'&&!!taskId;
        const unattended=autoRequests.delete(request);
        const valid=()=>!request.reviewValid||request.reviewValid();
        if(!unattended&&!resuming&&!await promptReview.approved(request))await reviewRequests([{request,connection,style:{artist:connection.artistString},note:request.momentNote,label:'确认本次出图'}],signal,'审阅并确认生图',valid);
        if(!valid())throw Error('创作来源已改变，本轮未提交生图。');
        if(!unattended&&!resuming&&!await promptReview.approved(request))throw Error('提示词或参数已改变，请重新审阅。');
        if(!resuming&&request.beforeReviewedSubmit)await request.beforeReviewedSubmit();
        if(!resuming&&host.navigator?.onLine===false){
            const local=connection.imageProtocol==='comfy'&&['localhost','127.0.0.1','[::1]'].includes(new URL(connection.imageBase).hostname);
            if(!local)throw Object.assign(Error('浏览器已离线，本次未提交。联网后请重新确认。'),{illustrationPaused:true,notSent:true});
            await testComfyConnection(connection.imageBase,key,signal);
            signal?.throwIfAborted();
            if(!valid())throw Error('创作来源已改变，本轮未提交生图。');
        }
        const receipt=request.illustration;
        if(!receipt||resuming)return generateImage(connection,key,request,signal,onReceiving,taskId);
        const {id,source,draw,previous,queue}=receipt;
        const sameOwner=()=>receipt.scope===archiveScope(context())&&(!receipt.cardKey||receipt.cardKey===fandomCardKey(context()))&&
            (receipt.poster?receipt.poster.scope===receipt.scope:matches(source));
        if(!valid()||!sameOwner())throw Error('原聊天或回复已切换。');
        const ticket=await illustrationStore.begin(id,source,connection,request,draw,previous,queue?.id);
        let attempted=false;
        try{
            if(receipt.checkpoint)await receipt.checkpoint();
            if(queue)await queue.checkpoint({...queue.checkpointData,receiptId:id});
            signal?.throwIfAborted();
            if(!valid()||!sameOwner())throw Error('原聊天或回复已切换。');
            attempted=true;
            const blob=await generateImage(connection,key,request,signal,onReceiving,taskId);
            receipt.staged=await illustrationStore.stage(ticket,blob);
            return blob;
        }catch(error){
            const rejected=ticket&&attempted&&!ticket.remote&&[400,401,402,403,404,405,413,415,422,429].includes(error?.status);
            if(ticket&&(!attempted||rejected)){
                // Release the slot only before submission or after an explicit rejection.
                const removed=await illustrationStore.drop(id,ticket).then(v=>v!==false,()=>false);
                if(removed&&receipt.group&&receipt.checkpoint)await receipt.checkpoint('open');
                if(removed&&queue?.checkpointData?.receiptId===id){
                    const {receiptId,...rest}=queue.checkpointData;
                    await queue.checkpoint(rest);
                }
                if(removed&&rejected)throw Object.assign(error,{illustrationPaused:true,illustrationRejected:true});
            }
            if(attempted){
                const suffix=ticket.remote?'请到「任务」按原编号取回。':'服务端受理情况未核实。请先核对服务端，未自动重发。';
                throw Object.assign(Error(error.message+' '+suffix),{illustrationPaused:true});
            }
            throw error;
        }finally{if(ticket)await illustrationStore.release(id);}
    }
    const listeners = [];
    const localStyle = css ? document.createElement('style') : null;
    if (localStyle) { localStyle.textContent = css; document.head.append(localStyle); }
    const viewportStyle = document.createElement('style');
    document.head.append(viewportStyle);
    const viewport = host.visualViewport;
    let navigation;
    function syncDialogViewport() {
        const width = viewport?.width || host.innerWidth;
        const height = viewport?.height || host.innerHeight;
        const nextViewport = ':root {'
            + '--avs-visible-top:' + (viewport?.offsetTop ?? 0) + 'px;'
            + '--avs-visible-left:' + (viewport?.offsetLeft ?? 0) + 'px;'
            + '--avs-visible-width:' + width + 'px;'
            + '--avs-visible-height:' + height + 'px;}';
        if(viewportStyle.textContent!==nextViewport)viewportStyle.textContent=nextViewport;
        navigation?.fit(height);
    }
    syncDialogViewport();
    host.addEventListener('resize', syncDialogViewport);
    for (const name of ['resize','scroll']) viewport?.addEventListener(name, syncDialogViewport);
    listeners.push(() => {
        host.removeEventListener('resize', syncDialogViewport);
        for (const name of ['resize','scroll']) viewport?.removeEventListener(name, syncDialogViewport);
        viewportStyle.remove();
    });
    const id = 'avs-illustration-studio';
    const defaults = {visionBase:'https://api.openai.com/v1', visionModel:'', naiBase:OFFICIAL_NAI,
        comfyBase:'http://127.0.0.1:8188',comfyPromptMode:'tags',
        naiModel:MODELS[0], imageProvider:'official', otherProtocol:'openai', otherBase:'', otherModel:'', otherSize:'auto', otherReply:'default',
        grokBase:NATIVE_IMAGE_PROVIDERS.grok.base, grokModel:'grok-imagine-image-2.0', grokAspect:'2:3', grokResolution:'1K', grokQuality:'auto',
        geminiTransport:'interactions',geminiBase:NATIVE_IMAGE_PROVIDERS.gemini.base, geminiModel:'gemini-nano-banana-2.1', geminiAspect:'2:3', geminiResolution:'1K',
        seedreamBase:NATIVE_IMAGE_PROVIDERS.seedream.base,seedreamModel:'doubao-seedream-5-5-261028',seedreamAspect:'2:3',seedreamResolution:'2K',seedreamWatermark:'default',
        qwenBase:NATIVE_IMAGE_PROVIDERS.qwen.base,qwenModel:'qwen-image-3.0-pro',qwenAspect:'2:3',qwenResolution:'2K',
        minimaxBase:NATIVE_IMAGE_PROVIDERS.minimax.base,minimaxModel:'MiniMax-H3-Image',minimaxAspect:'2:3',minimaxResolution:'2K',minimaxWatermark:'default'};
    const nativeProtocols = Object.keys(NATIVE_IMAGE_PROVIDERS);
    const keyKinds = ['vision','nai','other','comfy',...nativeProtocols];
    const styleNames = {line:'线条',color:'色彩',light:'明暗与光照',rendering:'上色与材质',composition:'画面疏密'};
    const techniqueNames={face:'面部与脸型绘法',eyes:'眼睛、眼睑与睫毛绘法',hair:'头发绘法',skin:'肤色与肌肤绘法',fabric:'布料绘法',accessories:'配饰绘法'};
    const signatureNames={medium:'整体画法',shapeLanguage:'形状与简化方式',lineHierarchy:'线条轻重',shadowDesign:'阴影怎么画',highlightDesign:'高光怎么画',detailBudget:'细节疏密与省略'};
    const builtInPresets = [
        {id:'portrait', name:'剧情竖幅', draw:{width:832,height:1216}},
        {id:'landscape', name:'宽幅场景', draw:{width:1344,height:768}},
        {id:'draft', name:'快速构图', draw:{width:768,height:768,steps:16}},
    ];
    const pictures = pictureLibrary(host, id);
    const naiStyleCache=createNaiStyleCache({readImage:async imageId=>referenceBlob(await pictures.getStyleImage(imageId)),
        prepare:(blob,v5,options)=>prepareNaiReference(host,blob,v5,options),crypto:host.crypto});
    const feedback = createAcademyFeedback(host);
    const uniqueId = () => host.crypto.randomUUID?.() ?? Array.from(host.crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8,'0')).join('');
    const temporaryPictures = new Map();
    const fandomCache = new Map();
    let dialog, observer, entry, job, phase, activePage = 'draw', lastCreationPage='draw', lastCreationKind='draw', disposed = false, refreshVersion = 0;
    let preparationMounted=false,preparationPending=false;
    let previewUrl, historyUrl, detail, previewRow, rows = [], draftAnchor = null;
    let posterUrl, posterPreview, posterPeople = [], posterScope = '', posterRevision = 0;
    let historyRows = [], historyOffset = 0, historyVersion = 0, historyManaging = false;
    let pickedPassage, recovery,manualComicSource,manualOwner;
    const comicTextDrafts=new Map();
    let briefSource, briefRetry;
    let lastNaiPortrait, draftStyle, draftReference, draftUserDirected = false, artistDraftTemplate, qualityTouched=false;
    let artistDraftImportedRecipe,artistImportBatch,artistImportIndex=0,artistImportEpoch=0;
    let originalDraft,draftSceneStructure,draftSceneStructureKey,draftNaiOrder;
    const thumbnailUrls = [], tiles=thumbnailView(host,pictures);
    const roleBindings = new WeakMap();
    const requestLog = {};
    let fandomFormCard,styleProfiles,workQueue,queueView,automatic,storageView,comfyProfiles,vibeStore,vibeView,imageEditor;
    let applyingProfile=false;
    let naiTrials,referenceStyleTests,comfyParameters,activeNaiAdvancedModel,lastNaiParameterDecision;
    let generationCategories=null, genericKeyOwner='other';
    let comfyObjectInfoCache,comfyImportEpoch=0;
    const fields=new Map();
    function field(key){
        const cached=fields.get(key);
        if(cached && dialog.contains(cached))return cached;
        const el=dialog.querySelector('[data-field="'+key+'"]');
        if(el)fields.set(key,el);else fields.delete(key);
        return el;
    }
    const text = key => field(key).value.trim();
    const checked = key => field(key).checked;
    const passagePicker = createPassagePicker({document,field,isCurrent:isSelectedFloor,
        onGroups:(origin,parts,split)=>groups.add(origin,parts,split),onError:error=>notify(error.message,'warning'),
        onConfirm:source=>{pickedPassage=source;groups.single();showSource(source);field('make').focus({preventScroll:true});},
        onStale:()=>{pickedPassage=null;try {showSource(selectedFloor());} catch { /* The reply may have been deleted. */ }
            setStatus('回复已变更，请重新选择片段。','warning');}});
    const settings = () => (context().extensionSettings[id] ??= {...defaults});
    const save = () => {context().saveSettingsDebounced();schedulePreparation();};
    const borrowedStyle=makeBorrowedStyle({host,scope:()=>archiveScope(context()),card:()=>fandomCardKey(context()),
        readWork:id=>pictures.getImage(id),readConnection:()=>readConnections(),
        readImage:id=>pictures.getStyleImage(id),validateBlob:referenceBlob,supportsImage:supportsStyleImage,valid:()=>!disposed});
    listeners.push(()=>borrowedStyle.clear());
    function clearBorrowedStyle(){
        borrowedStyle.clear();
        schedulePreparation();
    }
    async function borrowPictureStyle(row){
        if(job||!row)return;
        if(!await borrowedStyle.preview(row))return;
        if(job||disposed){clearBorrowedStyle();return;}
        const target=borrowedStyle.target,title=borrowedStyle.title;
        const result=await go(target==='illustration'?'draw':target);
        if(disposed||borrowedStyle.target!==target||result?.ok===false)return;
        if(target==='poster'&&portraitView.hasStyleReference?.()){
            setStatus('这份海报另有画风参考。请先清除临时借用，或在海报中移除原画风参考。','warning');
            return;
        }
        setStatus('已为当前聊天的'+title+'临时选用画风。原画风设置未变。');
    }
    const embeddedView=createEmbeddedStyleView({document,field,busy:()=>!!job,onError:error=>notify(error.message,'warning'),
        onClassify:(style,part,index,kind)=>{
            const current=activeStyle();
            if (job || current?.id!==style.id || current.embeddedPrompt!==style.embeddedPrompt) throw Error('当前画风已变化，请重新检查。');
            const prepared=setArtistTemplatePart(current.embeddedPrompt,part,index,kind);
            return saveEmbeddedStyle(current,prepared);
        }});
    const revisions = createRevisionView({document,field,settings,save,run,
        cardKey:()=>fandomCardKey(context()),rewrite:rewriteSelected});
    const comicPicker=createPassagePicker({document,
        field:name=>field('comic'+name[0].toUpperCase()+name.slice(1)),isCurrent:isSelectedFloor,
        onConfirm:source=>{pickedPassage=source;showSource(source);void comicView.refresh();},
        onStale:()=>{pickedPassage=null;void refresh();setStatus('回复已变更，请重新选择分镜原文。','warning');}});
    function comicSelection(){
        if(comicPicker.source)throw Error('请先确认或取消本次漫画选段。');
        const source=sceneSelection();
        if(checked('comicManual')&&activePage==='comic'){
            const owner=JSON.stringify([fandomCardKey(context()),source.key,source.replyRevision,passageKey(source.passage)]);
            if(owner!==manualOwner){rememberComicInputs();manualOwner=owner;syncComicManual(false);}
        }
        return {...source,focus:checked('comicManual')?'':text('comicFocus')};
    }
    const comicView = createComicView({
        host,field,library:pictures,uniqueId,card:()=>fandomCardKey(context()),
        currentComicCard:()=>fandomCardKey(context()),readComicConnection:()=>readConnections(),
        fetchComicOriginal:(connection,remote,output,signal)=>{
            if(connection.imageProtocol!=='comfy'||!remote)throw Error('无法核对原任务编号。');
            return generateImage(connection,connection.imageKey,{comfy:{workflow:{output}}},signal,()=>stage('读取原画格'),remote);
        },
        isActive:() => dialog?.open && activePage === 'comic' && !disposed,
        busy:() => !!job,sceneSelection:comicSelection,matches,requestPlan:compileComic,renderImage:drawComicPanel,
        scanArt:scanComicPageArt,autoScan:()=>checked('comicAutoScan'),
        generationOptions:comicGenerationOptions,prepareImage:prepareComicPanel,reviewImages:async(entries,signal,valid)=>reviewRequests(entries,signal,'审阅漫画 · 整批画格',valid),run,stage,status:setStatus,recoverPhase,openRevision:revisions.open,insert:chatArtOpen,
        confirm:feedback.confirm,download:downloadBlob
    });
    const illustrationStore=makeIllustrationStorage({host,name:id,pictures,context,run,notify,confirm:feedback.confirm,
        card:()=>fandomCardKey(context()),readConnection:()=>readConnections(),download:downloadBlob,
        fetchOriginal:(connection,remote,output,signal)=>{
            if(connection.imageProtocol!=='comfy'||typeof remote!=='string'||!/^[\w-]{1,120}$/.test(remote))
                throw Error('缺少有效原任务编号，不能取回。');
            return generateImage(connection,connection.imageKey,{comfy:{workflow:{output}}},signal,()=>stage('读取原任务图片'),remote);
        },
        afterSave:async row=>{
            workQueue?.markSaved(row);
            const old=temporaryPictures.get(row.source)??[];
            temporaryPictures.set(row.source,old.filter(v=>v.id!==row.id));
            if(dialog?.open){await refresh();go('gallery');field('imageLibrary').showModal();await loadImageHistory(row.id);inspect(row);}
        }});
    const groups=createGroupView({host,name:id,field,context,makeId:uniqueId,notify,busy:()=>!!job,run,
        confirm:feedback.confirm,prepare:prepareGroup,deliver:deliverGroup,openImage:openGroupImage,pictures,
        journal:illustrationStore,validSource:matches,stage,onModeChange:()=>workspaceLayout.refresh(),
        review:(entries,signal,valid)=>reviewRequests(entries,signal,'审阅分组插画',valid)});
    const chatArt = createChatArtView({host,field,context,busy:()=>!!job,uniqueId,confirm:feedback.confirm,notify,onProgress:(...args)=>mobile?.insertion(...args),onInserted:markInsertedArt});
    const workTrace=createWorkTrace({document,field,context,pictures,choose:row=>{
        inspect(row);field('historyDetail').scrollIntoView({block:'start'});
    },busy:()=>historyManaging||!!job});
    const recent=createRecentWorks({document,field,context,pictures,restyle:row=>swapStyle(row.id),eligible:canSwap,busy:()=>!!job,onError:setStatus,
        openComic:(id,panel)=>comicHistory.openWork(id,panel),
        openImage:async row=>{
            const target=await pictures.getImage(row.id);
            if(!target?.blob||target.scope!==archiveScope(context())||target.cardKey&&target.cardKey!==fandomCardKey(context()))
                throw Error('这张图不在当前聊天，请重新选择。');
            if(job||activePage!=='gallery'||!dialog.open)return;
            historyOffset=0;
            field('imageHistoryScope').value='chat';field('imageHistoryKind').value=target.poster?'poster':'illustration';
            field('imageHistorySearch').value='';field('imageHistoryFavorites').checked=false;
            field('imageLibrary').showModal();await loadImageHistory(target.id);
            if(field('imageLibrary').open&&detail?.id===target.id)field('historyDetail').scrollIntoView({block:'start'});
        }});
    const comicHistory = createComicHistory({host,field,context,library:pictures,beforeChange:()=>comicView.beforeResume(),busy:()=>!!job,confirm:feedback.confirm,
        download:downloadBlob,writeDetails:writeImageDetails,changed:()=>comicView.invalidate(),insert:chatArt.open,
        historyFilter:()=>galleryFilter('comic'),resume:resumeComic});
    async function resumeComic(saved,page,localIndex,stillOpen){
        if(job)throw Error('请等待当前任务结束再切换漫画。');
        resumeComicSource(context(),saved);
        await comicView.beforeResume();
        const valid=()=>!job&&stillOpen()&&(()=>{try{resumeComicSource(context(),saved);return true;}catch{return false;}})();
        const active=await pictures.getComic(saved.sourceKey);
        if(!valid())throw Error('漫画或回复已变化，请重新打开。');
        const record=await pictures.activateComicHistory(saved,active?.revision??0,valid);
        if(!valid())throw Error('聊天已切换，请回原聊天打开漫画。');
        const source=resumeComicSource(context(),saved),spec=comicSpec(record.layout,record.pages,record);
        const current=record.panels[page*spec.cells.length+localIndex];
        if(!current)throw Error('画格已移动，请重新打开漫画库。');
        closePassagePicker();
        field('mode').value='scene';
        rememberComicInputs();manualOwner=undefined;
        manualComicSource=source.manualComic?source:null;
        field('comicManual').checked=!!source.manualComic||record.panels.every(p=>p.scene.userDirected);
        field('comicLayout').value=record.layout;field('comicPages').value=String(record.pages);
        if(source.index!==null){
            const option=String(source.index);
            for(const name of ['floor','comicFloor']){
                const node=field(name);
                if(![...node.options].some(o=>o.value===option))node.append(new Option('#'+option,option));
                node.value=option;
            }
        }
        pickedPassage=source.passage?source:null;
        if(checked('comicManual')){
            manualOwner=JSON.stringify([fandomCardKey(context()),source.key,source.replyRevision,passageKey(source.passage)]);
            comicTextDrafts.set(manualOwner,record.panels.map(p=>p.scene.base));
        }
        syncComicManual(false);
        comicView.locate(record.historyId,page,current.id);
        go('comic');
        setStatus('已打开第 '+(page+1)+' 页，可继续编辑。');
    }
    const portraitView=createPortraitView({host,field,library:pictures,
        isOpen:()=>!!dialog?.open&&activePage==='poster'&&!disposed,pending:()=>illustrationStore.list(),openTasks:()=>go('tasks'),scope:()=>archiveScope(context()),person:()=>text('posterPerson'),busy:()=>!!job,
        run,uniqueId,status:setStatus,environmentKey:portraitEnvironmentKey,temporaryStyleKey:()=>borrowedStyle.keyFor('poster'),templates:()=>settings().portraitTemplates??[],saveTemplates:list=>{settings().portraitTemplates=list;save();},confirm:feedback.confirm,download:downloadBlob,
        cardKey:()=>fandomCardKey(context()),readWardrobe:async id=>{if(id?.startsWith('world:'))return localWardrobe(await archive.load(),id);const bridge=profiles.external(context())??await profiles.read(context());return typeof bridge?.wardrobeDetail==='function'?bridge.wardrobeDetail(id):{outfits:[]};},
        onAnalyze:analyzePortraitProject,onPrepare:preparePortraitProject,
        onGenerate:(prepared,signal)=>drawPoster(signal,undefined,prepared.plan,prepared)});
    const artworkReview=async(row,signal)=>{
        const connection=readConnections({vision:true});if(!connection.visionKey||!connection.visionModel)throw Error('请配置支持读图的视觉提示词 API。');
        return reviewArtwork({...connection,visionRetryLimit:0},await raster(row.blob,1200),{plan:row.requestPlan,design:row.posterDesign,approvedPrompts:row.promptReview?.fields,archive:row.archiveSnapshot},signal);
    };
    const workspaceLayout=createWorkspaceLayout({host,field,page:()=>activePage,busy:()=>!!job,portraitAction:()=>portraitView.primaryAction()});
    const comicReview=createArtReview({document,field,prefix:'comic',getCurrent:()=>comicView.imageForEdit(),analyze:artworkReview,
        edit:(row,initial)=>imageEditor.open(row,initial),run,busy:()=>!!job,status:setStatus});
    const posterReview=createArtReview({document,field,prefix:'poster',getCurrent:()=>{
        if(posterPreview?.poster.scope!==archiveScope(context())||posterPreview?.poster.id!==text('posterPerson'))throw Error('请先选择本角色的成图。');return posterPreview;
    },analyze:artworkReview,
        edit:(row,initial)=>imageEditor.open(row,initial),run,busy:()=>!!job,status:setStatus});
    function chatArtOpen(image) { return chatArt.open(image); }
    async function markInsertedArt(image) {
        try {
            const asset=image.asset ?? '';
            if (asset.startsWith('image:')) await pictures.markInserted('image',asset.slice(6));
            else if (asset.startsWith('comic:')) {
                const match=/^comic:(.*):\d+:[\da-f]+$/.exec(asset);
                if (match) await pictures.markInserted('comic',match[1]);
            }
        } catch(error) {
            settings().storagePreferences={...settings().storagePreferences,retentionDays:0};save();
            void storageView?.refresh();
            throw Error('正文已保存，但图库保护标记失败，已关闭自动清理。'+error.message);
        }
    }
    function setStatus(message, level = 'info') {
        field('status').textContent = message;
        field('status').dataset.level = level;
        schedulePreparation();
    }
    function preparationState(kind=lastCreationKind,{needsVision}={}) {
        let connection,style;
        try {connection=readConnections();style=selectedDrawingStyle(kind==='draw'?'illustration':kind,connection);}
        catch(error) {return {ready:false,missing:[{step:'connection',message:error.message,page:'settings'}],steps:[{id:'connection',ready:false},{id:'style',ready:false},{id:'content',ready:true}]};}
        const manual=kind==='draw'&&text('mode')==='manual'||kind==='comic'&&checked('comicManual');
        let hasContent,contentMessage,contentField;
        if(kind==='poster'){needsVision=needsVision??!checked('portraitManual');hasContent=!!text('posterPerson')&&!!text('posterBrief').trim();contentField=text('posterPerson')?'posterBrief':'posterPerson';contentMessage=text('posterPerson')?'写一句你想画的内容。':'请选择档案角色。';}
        else if(manual){const panels=[...field('comicManualInputs').querySelectorAll('textarea')];hasContent=kind==='comic'?panels.length>0&&panels.every(n=>n.value.trim()):!!text('positive');contentField=kind==='comic'?'comicManualInputs':'positive';contentMessage=kind==='comic'?'先填写每一格的手动提示词。':'先在提示词页填写本次画面。';}
        else {try{hasContent=!!selectedSource().text;}catch{}contentField=kind==='comic'?'comicFloor':'floor';contentMessage='先打开有 AI 正文的聊天并选择楼层。';}
        const result=creationReadiness({connection,style,needsVision:needsVision??!manual,hasContent,contentField,contentMessage,
            styleImageUnsupported:wantsStyleImage(connection,style)&&!supportsStyleImage(connection)});
        result.route=({nai:'NovelAI',comfy:'ComfyUI',other:'其它模型'})[generationCategories?.active]??'生图连接';
        result.model=modelLabel(connection.imageModel||'')||'尚未选择模型';
        return result;
    }
    function schedulePreparation() {
        if(!preparationMounted||preparationPending||disposed)return;
        preparationPending=true;
        host.queueMicrotask(()=>{preparationPending=false;if(!disposed){syncPreparation();workspaceLayout.refresh();}});
    }
    function syncPreparation() {
        if(!preparationMounted)return;
        let borrowed;
        if(borrowedStyle.active){
            try{borrowed=borrowedStyle.select(readConnections(),borrowedStyle.target);}
            catch{borrowedStyle.clear();}
            if(!borrowed)notify('聊天或连接已变化，临时画风已清除。','warning');
        }
        const showBorrow=!!borrowed && (borrowedStyle.target==='illustration'?['draw','prompts'].includes(activePage):activePage===borrowedStyle.target);
        field('borrowStyleBar').hidden=!showBorrow;
        field('defaultArtNote').hidden=showBorrow;
        field('temporaryStyle').hidden=!showBorrow;
        field('borrowedStyleNote').textContent=showBorrow?borrowedStyle.title+'临时画风 · '+borrowed.name+(borrowed.imageId?' · 确认出图时附画风原图':' · 仅文字')+(borrowedStyle.target==='comic'?' · 续画及重画保持原画风':''):'';
        const state=preparationState();
        field('creationRoute').textContent=state.route?(state.model==='尚未选择模型'?state.route:state.model):'配置连接';
        field('routeLink').title=state.route?state.route+' · '+state.model:'设置生图连接';
        const message=state.missing[0];
        field('creationReadiness').textContent=message?.message??'配置齐全，可以开始创作。';
        field('creationReadiness').hidden=state.ready;
        field('creationContext').dataset.ready=String(state.ready);
        field('creationSetup').hidden=!message;
        field('issueAction').textContent=message?({connection:'去设置',style:'选画风',content:'去填写'})[message.step]:'';
        for(const item of state.steps){const node=dialog.querySelector('[data-preparation-step="'+item.id+'"]');node.dataset.ready=String(item.ready);node.setAttribute('aria-label',({connection:'连接',style:'画风',content:'内容'})[item.id]+(item.ready?'已准备':'待准备'));}
    }
    function openPreparation(issue) {
        const page=issue?.page??'settings';
        if(page!==activePage)go(page,undefined,undefined,issue?.field);
        if(issue?.message&&page==='settings')setStatus(issue.message,'warning');
        let target=issue?.field&&field(issue.field);
        if(issue?.field==='comicManualInputs'){
            const inputs=[...target.querySelectorAll('textarea')];
            target=inputs.find(input=>!input.value.trim())??inputs[0]??target;
        }
        if(target){for(let parent=target.parentElement;parent&&parent!==dialog;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
            target.scrollIntoView?.({block:'center'});if(target.type!=='hidden')target.focus?.({preventScroll:true});}
    }
    function context() {
        const current = host.SillyTavern?.getContext?.();
        if (!current) throw Error('酒馆页面尚未就绪，请等待聊天加载。');
        return current;
    }
    function notify(message, type = 'success') {
        setStatus(message, type);
        if (checked('toasts')) feedback.notice(message, type, 'AVS 视觉工坊');
    }
    function stage(name, complete = null, total = 1) {
        phase = name;mobile?.stage(name);
        field('progressBox').hidden = false;
        field('progressText').textContent = name;
        field('progress').max = total;
        if (complete === null) field('progress').removeAttribute('value');
        else field('progress').value = complete;
    }

    function keyStorage(storageName) {
        const fallback = new Map();
        return {
            get(key) { try { return host[storageName].getItem(key) ?? fallback.get(key); } catch { return fallback.get(key); } },
            set(key, value) {
                try {
                    if (value) host[storageName].setItem(key, value);
                    else host[storageName].removeItem(key);
                    fallback.delete(key);
                } catch {
                    if (value) fallback.set(key, value);
                    else fallback.delete(key);
                }
            }
        };
    }
    const sessionKeys = keyStorage('sessionStorage'), rememberedKeys = keyStorage('localStorage');
    const keyId = (kind, url) => id + '|' + kind + '|' + url.trim();
    const categoryKeys=createCategoryKeyStore({id,session:sessionKeys,remembered:rememberedKeys});
    function readKey(kind,url,category=genericKeyOwner) {
        return categoryKeys.read(kind,url,kind==='other'?category:undefined);
    }
    function writeKey(kind,url,key,category=genericKeyOwner) {
        categoryKeys.write(kind,url,key,{remember:checked('remember'),category:kind==='other'?category:undefined});
    }
    function genericOwner(values) {
        return generationCategory({...values,imageProvider:'other',imageProtocol:values.otherProtocol==='nai'?'nai':'openai'});
    }
    function categoryValues() {
        return {...Object.fromEntries(Object.keys(defaults).map(key=>[key,text(key)])),
            otherReferenceBinding:settings().otherReferenceBinding,
            naiReferenceRelayBase:settings().naiReferenceRelayBase,
            selectedStyle:settings().selectedStyle || '',applyStyle:checked('applyStyle'),draw:readDraw()};
    }
    function captureCurrentCategory() {
        if(!generationCategories)return;
        generationCategories=captureGenerationCategory(generationCategories,generationCategories.active,categoryValues());
        settings().generationCategories=generationCategories;
    }
    function syncGenerationCategoryUI() {
        if(!generationCategories)return;
        const active=generationCategories.active,nai=active==='nai',comfy=active==='comfy';
        dialog.dataset.generationCategory=active;
        for(const button of dialog.querySelectorAll('[data-generation-category]'))button.setAttribute('aria-pressed',String(button.dataset.generationCategory===active));
        for(const pane of dialog.querySelectorAll('[data-generation-pane]'))pane.hidden=pane.dataset.generationPane!==active;
        const move=(name,target)=>{const node=field(name),parent=field(target);if(node && parent && node.parentElement!==parent)parent.append(node);};
        move('otherConnection',nai?'naiRelayHost':'otherModelsHost');
        field('naiRelayHost').hidden=!nai || text('imageProvider')!=='other';
        field('naiService').value=text('imageProvider')==='other' && nai?'relay':generationCategories.categories.nai.service;
        const host=nai?'naiStyleHost':comfy?'comfyStyleHost':'otherStyleHost';
        move('artistControls',nai?host:comfy?'comfyArtistHost':'otherArtistHost');move('referenceStyleControls',host);move('applyStyleGroup',host);
        // NovelAI text generation uses the selected string; legacy reference pictures remain saved.
        field('referenceStyleControls').hidden=nai;
        for(const name of ['naiCanvasControls','naiReferencePanel','naiPresetControls','naiSamplingControls','naiAdvancedControls'])move(name,'naiParametersHost');
        move('seedRow',nai?'naiParametersHost':comfy?'comfyStyleHost':'generationStyleStaging');
        move('expertRecipeBox',host);
        field('expertRecipeBox').hidden=comfy;
        const workflow=settings().comfyWorkflow;
        field('comfyCategorySummary').textContent=workflow?`${workflow.name || '当前工作流'} · ${text('comfyPromptMode')==='prose'?'自然语言':'标签'}提示词`:'尚未导入工作流，请前往设置。';
        // One protocol control is moved with its connection, never duplicated.
        for(const option of field('otherProtocol').options) {
            option.hidden=nai?!['nai','openai'].includes(option.value):option.value==='nai';
            option.disabled=option.hidden;
        }
        for(const option of field('otherReferenceMode').options) {
            const naimode=option.value.startsWith('nai-');
            option.hidden=option.value!=='auto' && (nai?!naimode:naimode);
            option.disabled=option.hidden;
        }
        const title=field('artistControls').querySelector('h4');
        if(title)title.textContent=nai?'画师串配置':comfy?'工作流提示词模板（可选）':'文字画风要求（可选）';
        const caption=field('artistControls').querySelector('.studio-artist-heading .studio-note');
        if(caption)caption.textContent=nai?'选择已保存的画师串，或粘贴新串后保存并使用。':comfy?'按工作流所用模型填写标签或自然语言；不会转换为 NovelAI 权重。':'可填写自然语言画风描述；画师标签是否有效取决于当前模型，不会套用 NovelAI 权重。';
        field('artistBrowse').hidden=!nai;
        if(typeof comfyParameters!=='undefined')comfyParameters?.refresh();
        schedulePreparation();
    }
    function initializeGenerationCategories() {
        const saved=settings();
        genericKeyOwner=genericOwner(saved);
        categoryKeys.migrateOther(saved.otherBase || '',genericKeyOwner);
        generationCategories=createGenerationCategories(saved,defaults);
        if(generationCategories.active==='nai')generationCategories.active='comfy';
        field('visionRetryLimit').value=saved.visionRetryLimit??'5';
        field('visionRetryLimit').onchange=()=>{settings().visionRetryLimit=field('visionRetryLimit').value;save();};
        // Apply only after the old form has been populated. Native fields/workflows remain independent.
        restoreGenerationCategory(selectGenerationCategory(generationCategories,generationCategories.active,defaults));
    }
    function restoreGenerationCategory(selection) {
        if(selection.state.active==='nai')throw Error('已停用 NovelAI，请使用 ComfyUI。');
        const saved=settings();generationCategories=selection.state;
        for(const [name,value] of Object.entries(selection.fields)) {
            if(Object.hasOwn(defaults,name))field(name).value=value;
            else if(['otherReferenceBinding','naiReferenceRelayBase'].includes(name))saved[name]=value;
        }
        genericKeyOwner=generationCategories.active==='nai' && text('imageProvider')==='other'?'nai':
            generationCategories.active==='other'?'other':genericKeyOwner;
        field('otherKey').value=readKey('other',text('otherBase'));
        saved.selectedStyle=selection.selectedStyle;
        field('applyStyle').checked=selection.applyStyle;
        draftStyle=undefined;draftReference=undefined;
        setDraw(selection.draw);
        for(const name of Object.keys(defaults))saved[name]=text(name);
        saved.draw=readDraw();saved.generationCategories=generationCategories;
        syncGenerationCategoryUI();
    }
    function switchGenerationCategory(target,options={}) {
        if(job)return;
        if(generationCategories.active===target && (!options.naiService || options.naiService===generationCategories.categories.nai.service))return;
        const saved=settings();
        for(const kind of keyKinds)writeKey(kind,text(kind+'Base'),text(kind+'Key'));
        // Save edits without invoking generation validation or a network probe.
        for(const name of Object.keys(defaults))saved[name]=text(name);
        captureCurrentCategory();
        restoreGenerationCategory(selectGenerationCategory(generationCategories,target,defaults,options));
        save();syncImageFields();populateStyles();showArtistEditor(currentArtist()?.id);
        setStatus('已切换本轮生图类目：'+({nai:'NovelAI',comfy:'ComfyUI',other:'其它模型'})[target]+'。');
    }
    function migrateImageConnection(stored) {
        if (stored.imageProvider || !stored.naiBase) return;
        let official = false;
        try { official = new URL(stored.naiBase).origin === OFFICIAL_NAI; } catch { /* Keep the prior address for editing. */ }
        if (stored.naiBase === OFFICIAL_NAI) return;
        const old = keyId('nai',stored.naiBase);
        if (!official) {
            stored.imageProvider = 'other';
            stored.otherProtocol = 'nai';
            stored.otherBase = stored.naiBase;
            stored.otherModel = stored.naiModel || MODELS[0];
        }
        const next = official ? keyId('nai', OFFICIAL_NAI) : keyId('other', stored.otherBase);
        if (!sessionKeys.get(next)) sessionKeys.set(next, sessionKeys.get(old) || '');
        if (!rememberedKeys.get(next)) rememberedKeys.set(next, rememberedKeys.get(old) || '');
        stored.naiBase = OFFICIAL_NAI;
        save();
    }
    function currentProtocol() {
        const provider=text('imageProvider');
        const protocol=provider==='other'?text('otherProtocol') || 'openai':provider==='comfy'?'comfy':'nai';
        const resolved=provider==='other'?naiConnectionProtocol({imageProtocol:protocol,imageModel:text('otherModel'),openaiReferenceMode:readOpenAIReferenceMode()}):protocol;
        // Pending aliases stay in the chosen editor. readConnections resolves the actual wire protocol separately.
        if(typeof generationCategories!=='undefined' && generationCategories && provider==='other') {
            if(generationCategories.active==='nai' && resolved==='openai')return 'nai';
            if(generationCategories.active==='other' && resolved==='nai')return 'openai';
        }
        return resolved;
    }
    function thirdPartyNaiModel() {
        if (text('imageProvider') === 'other' && !nativeProtocols.includes(currentProtocol())) return knownNaiModel(text('otherModel'));
    }
    function selectedNaiModel() {
        return thirdPartyNaiModel() ?? text('naiModel');
    }
    function selectNaiModel(model) {
        if (!MODELS.includes(model)) return;
        if (model !== selectedNaiModel()) {
            const stored = settings();
            if (thirdPartyNaiModel()) {
                field('otherModel').value = model;
                if (stored.imageProvider === 'other' && stored.otherBase === text('otherBase') &&
                    stored.otherProtocol === text('otherProtocol')) stored.otherModel = model;
            } else {
                field('naiModel').value = model;
                stored.naiModel = model;
            }
            save();
            syncImageFields();
        }
        if (!job) {
            phase='';
            field('progressBox').hidden=true;
            field('progressText').textContent='';
        }
        const prior=!job && recovery?.originalModel && recovery.valid() ?
            '下方原任务重试仍使用 '+modelLabel(recovery.originalModel)+'；要按当前设置生成，请到「创作 → 提示词」点击「按这份提示词生成」，无需重新提取。' : '';
        setStatus('已选择 ' + modelLabel(model) + '。'+prior);
    }
    function syncImageFields() {
        const other = text('imageProvider') === 'other';
        const protocol = currentProtocol(), native = nativeProtocols.includes(protocol);
        const generic = other && protocol === 'openai';
        const nai = protocol === 'nai';
        const comfy = protocol === 'comfy';
        const explicitModel = thirdPartyNaiModel();
        field('officialConnection').hidden = other || comfy;
        field('comfyConnection').hidden = !comfy;
        field('expertRecipeBox').hidden = comfy;
        field('otherConnection').hidden = !other;
        field('compatibleConnection').hidden = native;
        for (const kind of nativeProtocols) field(kind + 'Connection').hidden = protocol !== kind;
        field('minimaxWatermarkRow').hidden=protocol!=='minimax' || !nativeImageOptions('minimax',text('minimaxModel')).watermark;
        if (!nativeImageOptions('minimax',text('minimaxModel')).watermark) field('minimaxWatermark').value='default';
        if (native) {
            const allowed = nativeImageOptions(protocol,text(protocol + 'Model'));
            for (const [suffix, values] of [['Aspect',allowed.aspects],['Resolution',allowed.resolutions]]) {
                const name = protocol + suffix, select = field(name), current = text(name);
                select.replaceChildren(...values.map(value => new Option(value === 'auto' ? '自动' : value,value)));
                select.value = values.includes(current) ? current : values.includes(defaults[name])?defaults[name]:values[0];
            }
            field('grokQualityRow').hidden = protocol !== 'grok' || !allowed.qualities.length;
        }
        field('naiRelayStatus').hidden=!(other && nai);
        if(other && nai) {
            const route=resolveNaiConnection({imageProtocol:text('otherProtocol'),imageModel:text('otherModel'),imageBase:text('otherBase'),
                imageProvider:'other',openaiReferenceMode:readOpenAIReferenceMode()});
            field('naiRelayStatus').textContent=route.imageProtocol!=='nai'?'当前别名尚未确认 NovelAI 包装，请按服务商说明选择 NovelAI 参数接口或下方中转 JSON。确认前不会提交生图。':'当前使用你的中转地址和密钥 · '+
                (route.naiRelayTransport==='generations'?'images/generations · '+(route.naiRelayPayload==='nai-extension'?'nai 扩展 JSON':'NovelAI 参数 JSON'):
                    route.naiRelayTransport==='stream'?'NovelAI 流式转发':'NovelAI 原生参数转发')+'。原图参考需要下方确认服务商支持。';
        }
        field('otherSizeRow').hidden = !generic;
        syncOtherReferenceMode();
        const gptImage = generic && isGptImageModel(text('otherModel'));
        field('otherReplyRow').hidden = !generic || gptImage;
        field('gptReplyNote').hidden = !gptImage;
        field('naiModelRow').hidden = !nai && !explicitModel;
        field('naiModelLabel').textContent = other && !explicitModel ? 'NovelAI 参数格式' : '生图模型';
        const selected = selectedNaiModel();
        for (const button of dialog.querySelectorAll('[data-nai-model]')) {
            button.setAttribute('aria-pressed', String(button.dataset.naiModel === selected));
        }
        field('canvasRow').hidden = !nai;
        field('seedRow').hidden = !nai && !comfy;
        field('naiReferencePanel').hidden = !nai || other && !naiRelayApproved(text('otherBase'));
        field('naiRelayReferenceRow').hidden=!nai || !other;
        field('naiRelayReference').checked=naiRelayApproved(text('otherBase'));
        field('naiRelayReference').disabled=!!job || !naiRelayBase();
        field('naiReference45').hidden = selected !== MODELS[0];
        field('naiReference5').hidden = selected !== MODELS[1];
        for (const detail of dialog.querySelectorAll('[data-nai-only]')) detail.hidden = !nai;
        field('otherDraw').hidden = !other && !comfy;
        field('otherDraw').textContent = comfy ? 'ComfyUI · '+(settings().comfyWorkflow?.name || '请在「设置」导入工作流') : other
            ? (native ? modelLabel(text(protocol + 'Model')) + ' · ' + text(protocol + 'Aspect') + ' · ' + text(protocol + 'Resolution')
                : '其它生图 API · ' + (text('otherModel') || '请在设置页选择模型') +
                    (generic ? ' · 画幅：' + (text('otherSize') === 'auto' ? '自动' : text('otherSize')) : ''))
            : '';
        drawLabels();
        syncRecipes();
        syncArtistChoice();
        vibeView?.describe();
        if(typeof syncGenerationCategoryUI==='function')syncGenerationCategoryUI();
        if(typeof syncNaiAdvancedUI==='function')syncNaiAdvancedUI();
        if(typeof comfyParameters!=='undefined')comfyParameters?.refresh();
        if(typeof syncNaiAdjustmentUI==='function')syncNaiAdjustmentUI();
        if(artistDraftImportedRecipe || artistImportBatch) {try {showArtistImport();}catch(error){field('artistImportStatus').textContent=error.message;}}
    }
    function attachVisionRetry(connection){
        const retryScope=archiveScope(context());
        connection.visionRetryLimit=settings().visionRetryLimit??'5';
        Object.defineProperties(connection,{
            visionValid:{value:()=>!disposed&&archiveScope(context())===retryScope},
            onVisionRetry:{value:message=>{if(!disposed&&dialog?.open)stage(message);}}
        });

    }
    function readConnections({vision = false, image = false, persist = false, task} = {}) {
        const stored = settings();
        const connection = Object.fromEntries(Object.keys(defaults).map(key => [key, text(key)]));
        connection.avsMode=stored.avsMode==='classic'?'classic':'author';
        const other = connection.imageProvider === 'other';
        for (const kind of keyKinds) connection[kind + 'Key'] = text(kind + 'Key');
        connection.taskPresets = {...stored.taskPresets};
        connection.knowledgeSettings=Object.fromEntries(['creative','aesthetic','reference'].map(key=>[key,stored.knowledgeSettings?.[key]!==false]));
        const traceScope=archiveScope(context());
        connection.onRequest = (type,path,body,styleTrace)=>{
            if (disposed || traceScope!==archiveScope(context())) return;
            const secrets=keyKinds.map(kind=>connection[kind+'Key']).filter(Boolean);
            requestLog[type] = path + '\n' +
                (styleTrace ? (styleTrace.kind==='prompt-knowledge'?'本次提示词任务与知识模块（客户端请求）':'本次画风链路（仅核对客户端请求）')+'\n'+JSON.stringify(styleTrace,null,2)+'\n\nAVS 提交内容\n' : '') +
                JSON.stringify(requestPreview(body,secrets),null,2).slice(0,120000);
            showRequestPreview();
        };
        connection.imageProtocol = other?text('otherProtocol') || 'openai':currentProtocol();
        connection.artistString = currentArtist();
        const imageKind = connection.imageProtocol==='comfy' || nativeProtocols.includes(connection.imageProtocol) ?
            connection.imageProtocol : other ? 'other' : 'nai';
        connection.imageBase = connection[imageKind + 'Base'];
        connection.imageKey = connection[imageKind + 'Key'];
        connection.imageModel = connection[imageKind + 'Model'];
        if (imageKind==='comfy') {
            connection.comfyWorkflow = settings().comfyWorkflow;
            connection.imageModel = connection.comfyWorkflow?.name;
        }
        const sourceImageBase=connection.imageBase;
        connection.openaiReferenceMode=readOpenAIReferenceMode(sourceImageBase,connection.imageModel);
        Object.assign(connection,resolveNaiConnection(connection));
        if(typeof generationCategories!=='undefined' && generationCategories)connection.generationCategory=generationCategories.active;
        if((image || vision && task!=='style') && connection.generationCategory)assertGenerationCategory(connection,connection.generationCategory);
        if(image || persist)assertNaiRelayConnection(connection);
        if (vision || (persist && connection.visionBase)) endpoint(connection.visionBase,'/chat/completions');
        const imageValidationBase=connection.imageProtocol==='minimax'?connection.imageBase?.replace(/\/(?:image_generation|images\/(?:generations|edits))\/*$/,''):connection.imageBase;
        if (image || (persist && connection.imageBase)) endpoint(imageValidationBase,connection.imageProtocol==='gemini'?geminiImagePath(connection):
            connection.imageProtocol==='minimax' && ['image-01','image-01-live'].includes(connection.imageModel)?'/image_generation':IMAGE_PATHS[connection.imageProtocol]);
        if (vision && task!=='style' && checked('useVisionPreset')) {
            const ctx = context();
            connection.promptPreset = visionPreset(chatPresetManager(ctx), text('visionPresetName'), ctx);
        }
        if (persist) {
            for (const kind of keyKinds) {
                const base = kind + 'Base';
                const oldKey = keyId(kind, stored[base] || defaults[base]);
                if (kind!=='other' && oldKey !== keyId(kind,connection[base])) {
                    sessionKeys.set(oldKey,''); rememberedKeys.set(oldKey,'');
                }
                writeKey(kind,connection[base],connection[kind + 'Key']);
            }
            for (const key of Object.keys(defaults)) stored[key] = connection[key];
            stored.preferences = {contextCount:Number(text('contextCount')), useArchive:checked('useArchive'), toasts:checked('toasts')};
            stored.useVisionPreset = checked('useVisionPreset');
            stored.visionPresetName = text('visionPresetName');
            if(typeof captureCurrentCategory==='function')captureCurrentCategory();
            save();
        }
        connection.naiModel = selectedNaiModel();
        connection.naiReference = readNaiReference();
        attachVisionRetry(connection);
        if(connection.imageProtocol==='nai' && typeof currentNaiAdvanced==='function')connection.naiAdvanced=currentNaiAdvanced();
        connection.naiReferenceRelay=connection.imageProtocol==='nai' && other && naiRelayApproved(sourceImageBase,connection);
        connection.referenceSettings=referenceSnapshot(selectedDrawingStyle(),connection);
        if(connection.imageProtocol==='nai' && typeof currentNaiAdjustment==='function') {
            connection.naiAdjustment=currentNaiAdjustment();
            if(connection.naiAdjustment.mode==='auto')connection.naiParameterBinding=matchingNaiParameterBinding(connection);
        }
        if(connection.imageProtocol==='nai' && connection.artistString?.importedRecipe) {
            const imported=materializeArtistImport({artist:connection.artistString,connection,draw:readDraw()});
            connection.naiImportedQuality=imported.quality;connection.naiImportedQualityText=imported.qualityText;
        }
        return connection;
    }
    async function chooseVisionPreset() {
        const choices = presetNames(chatPresetManager(context()));
        if (!choices.length) throw Error('酒馆暂未提供可读的对话补全预设。');
        const name = await feedback.choose('选择对话补全预设',choices,text('visionPresetName'));
        if (name === null || disposed) return;
        field('visionPresetName').value = name;
        settings().visionPresetName = name;
        settings().useVisionPreset = true;
        save();
        setStatus('已使用预设：' + name);
    }
    function savedStyles() {
        const saved = settings();
        if (!Array.isArray(saved.styles)) {
            saved.styles = saved.style ? [{id:'previous', name:saved.styleName || '之前的参考画风', ...saved.style}] : [];
            saved.selectedStyle = saved.styles[0]?.id || '';
            save();
        }
        const normalized=normalizeStoredReferenceStyles(saved.styles);
        if(normalized.changed) {saved.styles=normalized.styles;save();}
        return saved.styles;
    }
    function activeStyle() { return savedStyles().find(style => style.id === settings().selectedStyle); }
    const comfyFields = {positive:'comfyPositive',negative:'comfyNegative',output:'comfyOutput',seed:'comfySeed'};
    function showComfyWorkflow(workflow) {
        field('comfyCheckStatus').textContent='';
        field('comfyBindings').hidden = !workflow;
        field('comfyDelete').disabled = !!job || !workflow;
        field('comfyStatus').textContent = workflow ? workflow.name+' · '+Object.keys(workflow.graph).length+' 个节点 · 已自动保存' :
            '请在 ComfyUI 导出 API 格式 JSON。尺寸、采样器和模型使用工作流中的设置。';
        if (!workflow) {
            for (const name of Object.values(comfyFields)) field(name).replaceChildren();
            return;
        }
        const choices=comfyWorkflowChoices(workflow);
        if (!Object.hasOwn(workflow,'seed')) {
            const seeded={...workflow,seed:comfySeedBinding(workflow)};
            if (settings().comfyWorkflow===workflow) {settings().comfyWorkflow=seeded;save();}
            workflow=seeded;
        }
        const options={positive:choices.positive,negative:choices.negative,output:choices.outputs,seed:choices.seeds};
        const defaults={positive:'请选择正面节点',negative:'沿用工作流',output:'自动读取回图',seed:'沿用各节点原种子'};
        for (const [key,name] of Object.entries(comfyFields)) {
            const select=field(name);
            select.replaceChildren(new Option(defaults[key],''),...options[key].map(row=>new Option(row.label,row.id)));
            select.value=workflow[key] ?? '';
        }
        if (!workflow.positive) field('comfyBindings').open=true;
    }
    function comfyServerScope() {
        return JSON.stringify([archiveScope(context()),text('comfyBase'),text('comfyKey')]);
    }
    function comfyParameterScope() {
        return JSON.stringify([comfyServerScope(),[...new Set(Object.values(settings().comfyWorkflow?.graph??{}).map(node=>node.class_type))].sort()]);
    }
    function currentComfyObjectInfo() {
        return comfyObjectInfoCache?.scope===comfyServerScope()?comfyObjectInfoCache.objectInfo:undefined;
    }
    function rememberComfyObjectInfo(objectInfo,scope) {
        if(scope!==comfyServerScope() || disposed || !dialog.open)return false;
        comfyObjectInfoCache={scope,objectInfo};
        comfyParameters?.setMetadata(objectInfo,{scope:comfyParameterScope()});
        return true;
    }
    async function importComfyFile(file,signal) {
        if(file.size>2*1024*1024)throw Error('工作流 JSON 超过 2 MiB。');
        const epoch=++comfyImportEpoch,scope=comfyServerScope(),previous=settings().comfyWorkflow,protocol=currentProtocol();
        const isCurrent=()=>!disposed && dialog.open && epoch===comfyImportEpoch && scope===comfyServerScope() &&
            previous===settings().comfyWorkflow && protocol===currentProtocol();
        const raw=await file.text();signal?.throwIfAborted();
        if(!isCurrent())throw Error('导入期间聊天、连接或工作流已变化，本次未覆盖当前工作流，请重新导入。');
        let workflow;
        try {workflow=importComfyWorkflow(raw,file.name.replace(/\.json$/i,''),{filename:file.name,objectInfo:currentComfyObjectInfo()});}
        catch(error) {
            if(error.code!=='COMFY_UI_SCHEMA_REQUIRED')throw error;
            stage('读取当前 ComfyUI 节点说明以转换工作流');
            const result=await inspectComfyServer(text('comfyBase'),text('comfyKey'),signal);signal?.throwIfAborted();
            if(!isCurrent())throw Error('读取节点说明期间连接或工作流已变化，本次未导入。');
            rememberComfyObjectInfo(result.objectInfo,scope);
            workflow=importComfyWorkflow(raw,file.name.replace(/\.json$/i,''),{filename:file.name,objectInfo:result.objectInfo});
        }
        signal?.throwIfAborted();
        if(!isCurrent())throw Error('导入期间连接或工作流已变化，本次未覆盖当前工作流。');
        const stored=settings(),proposal={...stored,comfyWorkflow:workflow,
            ...(Array.isArray(stored.comfyProfiles)?{comfyProfiles:structuredClone(stored.comfyProfiles)}:{})};
        captureCurrentComfyProfile(proposal,uniqueId);
        for(const key of ['comfyWorkflow','comfyProfiles','activeComfyProfile','comfyPromptMode'])if(Object.hasOwn(proposal,key))stored[key]=proposal[key];
        save();comfyProfiles?.refresh();showComfyWorkflow(stored.comfyWorkflow);syncImageFields();
        if(currentComfyObjectInfo())comfyParameters?.setMetadata(currentComfyObjectInfo(),{scope:comfyParameterScope()});
        field('comfyCheckStatus').textContent=[workflow.importSource?.format==='ui'?'普通节点图已转换为 API 节点图。':'API 节点图已导入，可离线查看与编辑。',
            ...(workflow.importWarnings??[]),'请检查连接与工作流，确认服务器模型、节点与输入可用。'].join('\n');
        setStatus(workflow.positive?'已导入 '+Object.keys(workflow.graph).length+' 个节点。':'工作流已导入，请选择接收正面提示词的节点。');
    }
    async function checkCurrentComfy(signal,quick=false) {
        const base=text('comfyBase'),key=text('comfyKey'),workflow=settings().comfyWorkflow,scope=comfyServerScope();
        const isCurrent=()=>!disposed && dialog.open && scope===comfyServerScope() && workflow===settings().comfyWorkflow;
        const start=Date.now();
        const elapsed=()=>((Date.now()-start)/1000).toFixed(1)+' 秒';
        const showVersion=version=>'服务器可达'+(version?' · '+version:'')+'（'+elapsed()+'）';
        const onConnected=version=>{
            if(!isCurrent())return;
            stage('连接成功，下载节点说明');
            field('comfyCheckStatus').textContent=showVersion(version)+'，正在下载节点说明（最长 120 秒）。';
        };
        stage('检查 ComfyUI 服务连接');
        field('comfyCheckStatus').textContent='正在读取系统信息（最长 30 秒）。';
        let result;
        try {
            if(quick){
                const version=await testComfyConnection(base,key,signal);
                signal.throwIfAborted();
                if(!isCurrent())return;
                const msg=showVersion(version)+'，未下载节点或检查工作流。';
                field('comfyCheckStatus').textContent=msg;
                setStatus(msg,'success');
                return;
            }
            result=workflow?await checkComfyWorkflow(base,key,workflow,signal,onConnected):{...await inspectComfyServer(base,key,signal,onConnected),issues:[],warnings:[]};
            signal.throwIfAborted();
        }catch(error) {
            if(!isCurrent())return;
            field('comfyCheckStatus').textContent=signal.aborted?'检查已取消，尚未确认工作流依赖。':'检查未完成 · '+error.message;
            throw error;
        }
        if(!isCurrent())return;
        rememberComfyObjectInfo(result.objectInfo,scope);
        const issues=result.issues.map(issue=>(issue.node?'节点 #'+issue.node+' · ':'')+issue.message);
        const local=comfyConnectionInfo(base,{pageUrl:host.location?.href});
        field('comfyCheckStatus').textContent=['服务器可达'+(result.version?' · '+result.version:''),
            workflow?issues.length?'工作流需处理：'+issues.join('；'):'节点与依赖检查通过，尚未提交生图。':'节点说明已读取，可导入 API JSON 或可确认控件映射的普通节点图。',
            ...local.warnings,...(result.warnings??[])].join('\n');
        setStatus(workflow?issues.length?'已连接，工作流存在未解决的问题。':'连接与依赖检查通过。实际模型执行仍需出图验证。':
            '已连接 ComfyUI，并读取服务器参数选项。',issues.length?'warning':'success');
        return result;
    }
    const savedArtists = () => Array.isArray(settings().artistStrings) ? settings().artistStrings : [];
    const findArtist = id => savedArtists().find(artist=>artist.id===id);
    const currentArtist = () => findArtist(settings().artistByProtocol?.[currentProtocol()]);
    const editedArtist = () => findArtist(text('artistEdit'));
    function activeArtistStyle() {
        const artist = currentArtist();
        return artist ? {name:artist.name,artist} : null;
    }
    function syncArtistChoice() {
        const select = field('artistChoice'), effective = chosenArtStyle(), artist = effective?.artist, protocol = currentProtocol();
        select.replaceChildren(new Option(protocol==='nai'?'请选择画师串（NovelAI 必选）':'关闭 · 使用当前画风',''),...savedArtists().map(row=>new Option(row.name,row.id)),
            ...(artist && !findArtist(artist.id) ? [new Option('历史画师串 · '+artist.name,artist.id)] : []));
        select.value = artist?.id ?? '';
        const source = artistSourceFor(protocol,selectedNaiModel()), browse = field('artistBrowse');
        browse.href = source.href;
        browse.title = '在新标签页打开' + source.name;
        browse.setAttribute('aria-label','寻找画师串，在新标签页打开'+source.name);
        const baseLabel = effective?.artist ? '画师串「'+effective.artist.name+'」' : protocol==='nai'?'NovelAI · 请先选择画师串':
            effective?.reference ? '参考画风「'+effective.name+'」' :
            DEFAULT_ART_LABEL+(effective?.name ? ' · 配方光色「'+effective.name+'」' : '');
        const label=baseLabel;
        field('defaultArtNote').hidden = false;
        field('defaultArtNote').textContent = effective?.artist?.name || (protocol==='nai'?'未选画师串':effective?.name||'默认画风');
        field('defaultArtNote').title=label;
        field('styleStatus').textContent = '当前生效 · '+label;
        const requirement=field('naiArtistRequirement');
        requirement.hidden=protocol!=='nai';
        requirement.textContent=artist?'NovelAI 已使用「'+artist.name+'」。':'NovelAI 生图需要画师串。选择已有条目，或粘贴新串后保存并使用。';
        field('styleDefault').hidden=protocol==='nai';
        field('sendNaiStyleRow').hidden = !!artist || protocol!=='nai' || !effective?.imageId;
        field('sendStyleOriginalRow').hidden=!!artist || protocol==='nai' || protocol==='comfy' || !effective?.imageId;
        field('naiStyleOptions').hidden = !!artist || protocol!=='nai' || !effective?.imageId;
        field('naiStyle45').hidden = selectedNaiModel()===MODELS[1];
        field('naiStyle5').hidden = selectedNaiModel()!==MODELS[1];
        describeReferenceTransport(effective);
        const note = field('artistModeNote');
        note.hidden = !artist;
        field('applyStyleGroup').hidden = !!artist;
        field('quality').disabled=!!job || !!artist;
        if(field('artistAdaptScene'))field('artistAdaptScene').hidden=!artist || protocol!=='nai';
        const templateState=artist && artistTemplateStatus({...artist,mode:artist.mode==='raw'?'raw':'adaptive'});
        note.textContent = (templateState==='raw' ? '使用原串，旧画面内容会保留。' :
            templateState==='ready' ? '固定画风已锁定，人物与场景随正文替换。' :
            templateState==='review' ? '有画师串片段需要检查，尚未用于出图。' : '首次使用将自动分析画师串中的画风与旧画面。') +
            (protocol==='nai' ? (artist?.importedRecipe?.enabled!==false && artist?.importedRecipe?.model===selectedNaiModel() && artist?.importedRecipe?.quality?.qualityToggle===true?' 采用来源记录的质量增强开关。':' 未启用额外默认质量标签。') : '');
    }
    function setArtistChoice(id) {
        if (draftReference?.history) { draftStyle=undefined; draftReference=undefined; }
        (settings().artistByProtocol ??= {})[currentProtocol()] = id;
        save();
        syncArtistChoice();
        if (!applyingProfile) void styleProfiles?.selectionChanged();
    }
    function showArtistEditor(id,draft,{keepImport=false}={}) {
        artistImportEpoch++;
        if(!keepImport){artistImportBatch=undefined;artistImportIndex=0;}
        const artist = findArtist(id), select = field('artistEdit');
        select.replaceChildren(new Option('新建画师串',''),...savedArtists().map(row=>new Option(row.name,row.id)));
        select.value = artist?.id ?? '';
        for (const [name,key] of [['artistName','name'],['artistPositive','positive'],['artistNegative','negative']]) {
            field(name).value = (draft ?? artist)?.[key] ?? '';
        }
        const value=draft ?? artist;
        field('artistAdaptive').checked = artistEditorAdaptive(artist,draft);
        artistDraftTemplate=value?.template;
        artistDraftImportedRecipe=value?.importedRecipe;
        showArtistImport();
        showArtistTemplate(value);
        syncArtistEditorButtons();
    }
    function artistEditorValue() {
        return artistEditorEntry({name:text('artistName'),positive:field('artistPositive').value,negative:field('artistNegative').value,
            adaptive:checked('artistAdaptive'),template:artistDraftTemplate,importedRecipe:artistDraftImportedRecipe},editedArtist()?.name || '我的画师串 '+(savedArtists().length+1));
    }
    function sameArtistText(a,b) {
        return !!a && !!b && a.positive===b.positive && (a.negative || '')===(b.negative || '') &&
            (a.mode==='raw')===(b.mode==='raw');
    }
    function showArtistTemplate(artist) {
        const value=artist && {...artist,mode:artist.mode==='raw'?'raw':'adaptive'};
        const state=value ? artistTemplateStatus(value) : 'pending';
        const status=field('artistTemplateStatus'), details=field('artistTemplateDetails'), rows=field('artistTemplateParts');
        rows.replaceChildren();
        const messages={raw:'直接使用原串，系统不会替换其中已有的人物和场景。',
            pending:'尚未分析，保存后首次使用会自动分析；修改正面或负面原文后重新分析。',
            review:'存在待检查片段，或没有可锁定的正面画风。请检查后再出图。',
            ready:'分析已就绪。固定画风按原文保留，旧画面片段随正文替换。'};
        status.textContent=messages[state];
        details.hidden=!['ready','review'].includes(state);
        if (details.hidden) return;
        details.open=state==='review';
        const fragments=artistTemplateInput(value);
        for (const kind of ['positive','negative']) {
            for (const fragment of fragments[kind]) {
                const choice=value.template.decisions[kind].find(row=>row.index===fragment.index)?.kind;
                const row=document.createElement('label'), caption=document.createElement('span'), source=document.createElement('pre');
                caption.textContent=(kind==='positive'?'正面':'负面')+'片段 '+(fragment.index+1);
                source.className='studio-artist-fragment';
                source.textContent=fragment.text;
                const select=document.createElement('select');
                select.dataset.lock='';
                select.disabled=!!job;
                select.replaceChildren(new Option('保留画风','fixed'),new Option('随剧情替换','scene'),new Option('待检查','review'));
                select.value=choice;
                select.onchange=()=>{
                    let current;
                    try {current=artistEditorValue();} catch {return;}
                    if (!sameArtistText(current,value) || current.template!==value.template) return;
                    let updated;
                    try {updated=setArtistTemplatePart(current,kind,fragment.index,select.value);}
                    catch(error) {notify(error.message,'warning'); showArtistTemplate(current); return;}
                    artistDraftTemplate=updated.template;
                    const saved=editedArtist();
                    if (sameArtistText(saved,updated)) {
                        settings().artistStrings=savedArtists().map(entry=>entry.id===saved.id?{...entry,mode:updated.mode,template:updated.template}:entry);
                        save(); syncArtistChoice();
                    }
                    showArtistTemplate(updated);
                };
                row.append(caption,source,select); rows.append(row);
            }
        }
    }
    function persistArtistTemplate(artist,prepared) {
        const saved=findArtist(artist.id);
        if (!sameArtistText(saved,artist)) return;
        settings().artistStrings=savedArtists().map(entry=>entry.id===artist.id?{...entry,mode:prepared.mode,template:prepared.template}:entry);
        save();
        if (text('artistEdit')===artist.id && field('artistPositive').value===artist.positive && field('artistNegative').value===(artist.negative || '')) {
            artistDraftTemplate=prepared.template;
            showArtistTemplate(prepared);
        }
        syncArtistChoice();
    }
    function requireCreationArtist(connection,style) {
        try {
            if(connection.generationCategory)assertGenerationCategory(connection,connection.generationCategory);
            return assertNaiArtist(connection,style?.artist,{allowPending:true});
        }
        catch(error) {
            if (isNaiArtistRequired(connection)) {
                go('styles');
                if(!field('artistPositive').value.trim())showArtistEditor(style?.artist?.id || currentArtist()?.id);
                const editor=dialog.querySelector('[data-panel="artist-editor"]');
                if(editor)editor.open=true;
                field('artistPositive').focus();
            }
            throw error;
        }
    }
    async function prepareArtist(connection,signal,reference=chosenArtStyle()) {
        const artist=reference?.artist,existing=connection.artistString;
        requireCreationArtist(connection,reference);
        connection.referenceStyle=!!reference?.reference && !artist;
        if (!artist) { delete connection.artistString;await prepareEmbeddedReference(reference,connection,signal);return; }
        let prepared={...artist,mode:artist.mode==='raw'?'raw':'adaptive'};
        if(artistTemplateStatus(prepared)==='pending' && existing?.id===artist.id && sameArtistText(existing,artist) &&
            existing.mode===prepared.mode && artistTemplateStatus(existing)==='ready')prepared=existing;
        if (artistTemplateStatus(prepared)==='pending') {
            if (!connection.visionModel || !connection.visionKey) throw Error('自动适配画师串需要视觉提示词 API。请配置连接，或在画师串管理中关闭自动替换后直接使用原串。');
            stage('分析画师串中的固定画风和旧画面');
            prepared=await analyzeArtistTemplate(connection,connection.visionKey,prepared,signal);
            signal.throwIfAborted();
            if (disposed) throw Error('工坊已关闭。');
            persistArtistTemplate(artist,prepared);
        }
        if (artistTemplateStatus(prepared)==='review') {
            showArtistEditor(artist.id);
            go('styles');
            dialog.querySelector('[data-panel="artist-editor"]').open=true;
            dialog.querySelector('[data-panel="artist-advanced"]').open=true;
            field('artistTemplateDetails').open=true;
            throw Error('画师串有混合或不确定的片段。请在「查看保留与替换的片段」中检查后再出图。');
        }
        connection.artistString=prepared;
    }
    async function analyzeArtistEditor(signal) {
        const artist=artistEditorValue(), selected=text('artistEdit');
        const connection=readConnections({vision:true});
        if (artist.mode==='raw') throw Error('请先开启自动替换，再分析画师串。');
        if (!connection.visionModel || !connection.visionKey) throw Error('请先配置视觉提示词 API。');
        stage('分析画师串中的固定画风和旧画面');
        const prepared=await analyzeArtistTemplate(connection,connection.visionKey,artist,signal);
        signal.throwIfAborted();
        if (disposed || !dialog.open || selected!==text('artistEdit') || !sameArtistText(artist,artistEditorValue())) return;
        artistDraftTemplate=prepared.template;
        const saved=findArtist(selected);
        if (sameArtistText(saved,prepared)) persistArtistTemplate(saved,prepared);
        showArtistTemplate(prepared);
        setStatus(artistTemplateStatus(prepared)==='ready'?'画师串分析完成。未保存的原文修改请点击保存。':'分析完成，请检查标出的片段。');
    }
    function syncArtistEditorButtons() {
        for (const key of ['artistUpdate','artistDelete']) field(key).disabled = !!job || !editedArtist();
        const selected=editedArtist();
        field('artistSave').textContent=selected?'更新并使用':'保存并使用';
        field('artistEditingNote').textContent=selected?'正在编辑「'+selected.name+'」。想保存另一条串，请点「粘贴新串」。':'正在新建画师串，保存后立即使用。';
    }
    function artistImportConnection() {
        // No endpoint/key validation or network access is needed to preview local data.
        const protocol=currentProtocol(),other=text('imageProvider')==='other';
        return resolveNaiConnection({imageProtocol:other?text('otherProtocol'):protocol,
            imageProvider:text('imageProvider'),imageModel:other?text('otherModel'):text('naiModel'),
            imageBase:other?text('otherBase'):text('naiBase'),openaiReferenceMode:readOpenAIReferenceMode(),
            naiModel:selectedNaiModel(),naiAdvanced:currentNaiAdvanced()});
    }
    function importedArtistProposal(artist) {
        return materializeArtistImport({artist,connection:artistImportConnection(),draw:readDraw()});
    }
    function showArtistImport() {
        if(!field('artistImportPanel'))return;
        const recipe=artistDraftImportedRecipe,batch=artistImportBatch;
        field('artistImportPanel').hidden=!recipe && !batch;
        field('artistImportChoiceRow').hidden=!(batch?.entries.length>1);
        field('artistImportSaveAll').hidden=!(batch?.entries.length>1);
        const choice=field('artistImportChoice');
        choice.replaceChildren(...(batch?.entries??[]).map((entry,index)=>new Option(entry.artist.name || '画师串 '+(index+1),String(index))));
        choice.value=String(artistImportIndex);
        field('artistImportUseParameters').checked=recipe?.enabled!==false;
        field('artistImportUseParameters').disabled=!!job || !recipe;
        field('artistImportSeedRow').hidden=recipe?.seed===undefined;
        field('artistImportCountRow').hidden=recipe?.count===undefined;
        field('artistImportUseSeed').checked=recipe?.useSeed===true;
        field('artistImportUseCount').checked=recipe?.useCount===true;
        const messages=[...(batch?.warnings??[])];
        if(recipe) {
            const result=importedArtistProposal({name:'导入参数预览',positive:'仅核对来源参数',
                negative:'',mode:'raw',importedRecipe:recipe}),report=result.report;
            const labels={'draw.width':'宽度','draw.height':'高度','draw.steps':'步数','draw.scale':'CFG','draw.rescale':'CFG 重标','draw.sampler':'采样器',
                'naiAdvanced.noiseSchedule':'噪声调度','naiAdvanced.decrisper':'Decrisper','naiAdvanced.brownian':'Brownian','naiAdvanced.eulerBug':'Euler 旧行为',
                'naiAdvanced.useOrder':'人物分栏顺序','naiAdvanced.skipCfgAboveSigma':'Sigma 阈值','naiAdvanced.extraJson':'额外采样参数',
                'quality.qualityToggle':'来源质量增强','quality.ucPreset':'负面预设编号','quality.tag_hint_qt':'质量提示编号',
                'quality.tag_hint_uc_preset':'负面提示编号',qualityText:'作者独立质量词',seed:'来源种子',count:'来源张数'};
            const describe=(path,values=false)=>{
                let value=path.split('.').reduce((row,key)=>row?.[key],recipe);
                const label=labels[path]??path.replace(/^retained\./,'来源额外字段：');
                if(!values || value===undefined)return label;
                if(path==='draw.sampler')value=SAMPLERS[value]??value;
                if(typeof value==='boolean')value=value?'开启':'关闭';
                if(['qualityText','naiAdvanced.extraJson'].includes(path))value='已保留原文';
                return label+' = '+value;
            };
            messages.unshift('来源：'+recipe.source.label+(recipe.source.modelName?' · '+recipe.source.modelName:''));
            messages.push('当前 NovelAI 格式：'+(MODEL_NAMES[selectedNaiModel()]??selectedNaiModel()));
            if(report.applied.length)messages.push('可采用：'+report.applied.map(path=>describe(path,true)).join('、'));
            if(report.retained.length)messages.push('已保留，未自动采用：'+report.retained.map(path=>describe(path)).join('、'));
            if(report.rejected.length)messages.push('当前不可采用：'+report.rejected.map(path=>describe(path)).join('、'));
            if(report.missing.length)messages.push('来源未提供：'+report.missing.map(path=>describe(path)).join('、')+'；保留当前设置。');
            messages.push(...report.warnings);
            messages.push('保存并使用后生效。自动模式优先采用来源配方；手动模式会将可用值填入当前参数，之后可自行修改。');
        } else messages.push('仅含提示词，未读取到可绑定的 NovelAI 参数；不会补造来源参数。');
        field('artistImportStatus').textContent=[...new Set(messages)].join('\n');
    }
    function commitArtistEntries(entries,selectedIndex,{replace=false}={}) {
        const existing=replace?editedArtist():null;
        if(replace && (!existing || entries.length!==1))throw Error('请先选择要更新的画师串。');
        // Validate every row and parameter proposal before touching saved settings.
        const proposed=entries.map((entry,index)=>({ ...artistEditorEntry({...entry.artist,adaptive:entry.artist.mode==='adaptive',
            importedRecipe:entry.recipe??entry.artist.importedRecipe},'导入画师串 '+(index+1)),id:index===0 && existing?existing.id:findArtist(entry.savedId)?.id ?? uniqueId()}));
        const selected=proposed[selectedIndex]??proposed[0],applied=importedArtistProposal(selected);
        if(new Set(proposed.map(row=>row.id)).size!==proposed.length)throw Error('导入列表存在重复的已保存条目，请重新导入。');
        const replacements=new Map(proposed.map(row=>[row.id,row]));
        const next=[...savedArtists().map(row=>replacements.get(row.id)??row),...proposed.filter(row=>!findArtist(row.id))];
        const stored=settings();
        stored.artistStrings=next;
        (stored.artistByProtocol??={})[currentProtocol()]=selected.id;
        if(currentNaiAdjustment().mode==='manual' && selected.importedRecipe) {
            if(applied.manualDraw){stored.draw={...applied.manualDraw};setDraw(applied.manualDraw);}
            if(applied.manualAdvanced){(stored.naiAdvancedByModel??={})[selectedNaiModel()]={...applied.manualAdvanced};setNaiAdvancedFields(applied.manualAdvanced);}
        } else if(selected.importedRecipe?.enabled!==false && selected.importedRecipe) {
            const explicit={...readDraw()};
            if(selected.importedRecipe.useSeed && applied.report.applied.includes('seed'))explicit.seed=selected.importedRecipe.seed;
            if(selected.importedRecipe.useCount && applied.report.applied.includes('count'))explicit.count=selected.importedRecipe.count;
            stored.draw=explicit;setDraw(explicit);
        }
        if(typeof captureCurrentCategory==='function')captureCurrentCategory();
        if(artistImportBatch) {
            if(entries===artistImportBatch.entries || artistImportBatch.entries.length===1)artistImportBatch=undefined;
            else artistImportBatch.entries[artistImportIndex]={...artistImportBatch.entries[artistImportIndex],artist:selected,
                recipe:selected.importedRecipe,savedId:selected.id};
        }
        save();syncArtistChoice();showArtistEditor(selected.id,undefined,{keepImport:true});syncNaiAdjustmentUI();
        if(!applyingProfile)void styleProfiles?.selectionChanged();
        setStatus((existing?'已更新并启用':'已保存 '+proposed.length+' 条并启用')+'「'+selected.name+'」。'+
            (selected.importedRecipe?'来源参数与未采用字段均已随串保存，请查看导入结果。':''));
    }
    function saveArtist(replace) {
        const artist=artistEditorValue();
        const savedId=artistImportBatch?.entries[artistImportIndex]?.savedId;
        commitArtistEntries([{artist,...(savedId?{savedId}:{})}],0,{replace});
    }
    function rememberArtistImportDraft() {
        if(!artistImportBatch)return;
        const artist=artistEditorValue();artistImportBatch.entries[artistImportIndex]={...artistImportBatch.entries[artistImportIndex],artist,recipe:artist.importedRecipe};
    }
    function artistImportScope() {
        return JSON.stringify([archiveScope(context()),currentProtocol(),text('imageProvider'),text('otherProtocol'),text('otherModel'),text('otherBase'),text('naiBase'),selectedNaiModel()]);
    }
    async function importArtistFile(file,image=false) {
        if(!file || job)return;
        const epoch=++artistImportEpoch,scope=artistImportScope();
        if(file.size>(image?32*1024*1024:2*1024*1024))throw Error(image?'请选择 32 MiB 以内的原始图片。':'请选择 2 MiB 以内的画师串文件。');
        let result;
        if(image) {
            const metadata=await readImageMetadata(file,{includeGeneration:true,decodePixels:decodeReferencePixels});
            if(!metadata)throw Error('图片未找到可读取的画师串/提示词。请使用含生成信息的原图，截图或平台转存可能已移除资料。');
            result=decodeArtistImport({filename:file.name,metadata});
        } else result=decodeArtistImport({filename:file.name,text:await file.text()});
        if(disposed || !dialog.open || job || epoch!==artistImportEpoch || scope!==artistImportScope()) {
            if(!disposed && dialog.open)setStatus('导入期间编辑对象或连接已变化，本次结果未覆盖当前内容，请重新导入。','warning');return;
        }
        // File preferences cannot opt this user into repeated charges or a fixed seed.
        result.entries=result.entries.map(entry=>entry.recipe?{...entry,recipe:normalizeImportedRecipe({...entry.recipe,useSeed:false,useCount:false})}:entry);
        artistImportBatch=result;artistImportIndex=0;
        const first=result.entries[0];
        showArtistEditor('',{...first.artist,importedRecipe:first.recipe},{keepImport:true});
        setStatus('已本地读取 '+result.entries.length+' 条画师串。检查导入结果后点「保存并使用」。');
    }
    async function deleteArtist() {
        const entry = editedArtist();
        if (!entry || !await feedback.confirm('删除画师串「'+entry.name+'」？',{title:'删除画师串',accept:'删除',danger:true})) return;
        const saved = settings();
        saved.artistStrings = savedArtists().filter(row=>row.id!==entry.id);
        for (const [protocol,id] of Object.entries(saved.artistByProtocol ?? {})) {
            if (id===entry.id) delete saved.artistByProtocol[protocol];
        }
        save();
        syncArtistChoice();
        showArtistEditor();
        setStatus('已删除画师串。');
    }
    const activeRecipeRoute = () => recipeRoute({imageProtocol:currentProtocol(),imageProvider:text('imageProvider')});
    function drawingStyle() {
        const selected=activeStyle();
        if(selected?.reference || selected?.artist)return selected;
        const accents = settings().recipeAccents ?? {};
        const route = activeRecipeRoute();
        return Object.hasOwn(accents,route) ? accents[route] : selected;
    }
    function clearRecipeStyle() {
        const saved = settings();
        if (saved.recipeAccents) delete saved.recipeAccents[activeRecipeRoute()];
    }
    function selectStyle(id = '') {
        if(currentProtocol()!=='nai' && settings().artistByProtocol)delete settings().artistByProtocol[currentProtocol()];
        draftStyle = undefined;
        draftReference = undefined;
        clearRecipeStyle();
        settings().selectedStyle = id;
        field('applyStyle').checked = true;
        saveStyleChoice();
        populateStyles();
        if (!applyingProfile) void styleProfiles?.selectionChanged();
    }
    function saveStyleChoice(){
        // Restore reads the active category first. Update just its appearance
        // without accepting an unsaved connection edit or a temporary loan.
        if(typeof generationCategories!=='undefined'&&generationCategories){
            const saved=settings();
            generationCategories=captureGenerationCategory(generationCategories,generationCategories.active,
                {selectedStyle:saved.selectedStyle||'',applyStyle:field('applyStyle').checked});
            saved.generationCategories=generationCategories;
        }
        save();
    }
    function populateStyles() {
        const styles = savedStyles(), selected = activeStyle();
        const options = [new Option(DEFAULT_ART_LABEL,''), ...styles.map(style => new Option(style.name, style.id))];
        field('styles').replaceChildren(...options);
        field('styles').value = selected?.id || '';
        field('styleName').value = selected?.name || '';
        field('stylePositive').value = selected?.positive || '';
        field('styleNegative').value = selected?.negative || '';
        field('styleUpdate').disabled = !selected || !!job;
        field('styleRemove').disabled = !selected || !!job;
        field('styleReanalyze').disabled = !selected?.imageId || !!job;
        for (const key of STYLE_FIELDS) field('style-' + key).value = selected?.[key] || '';
        for (const key of REFERENCE_TECHNIQUE_FIELDS) field('technique-'+key).value=selected?.techniques?.[key] || '';
        for (const key of REFERENCE_SIGNATURE_FIELDS) field('signature-'+key).value=selected?.signature?.[key] || '';
        field('styleAvoid').value=Array.isArray(selected?.avoid)?selected.avoid.join('\n'):'';
        const effective = chosenArtStyle(),reference=effective?.reference?effective:selected;
        const snapshot=effective===draftStyle?draftReference?.referenceSettings:undefined;
        setNaiStyleOptions(snapshot?.naiStyleReference ?? reference?.naiStyleReference ?? {},snapshot?.sendOriginal ?? reference?.naiStyleReference?.enabled ?? settings().sendNaiStyle===true);
        field('sendStyleOriginal').checked=snapshot?.sendOriginal ?? reference?.sendOriginal!==false;
        field('styleLink').title=effective?.name || '选择默认、参考图片或画师串';
        field('styleVisualStatus').textContent=referenceVisualStatus(selected);
        field('styleVisualStatus').hidden=!selected?.imageId;
        embeddedView.render(selected);
        syncArtistChoice();
    }
    function describeReferenceTransport(style,requestConnection) {
        const output=field('referenceTransport');
        output.hidden=!style?.reference;
        if (output.hidden) return;
        const connection=requestConnection ?? applyDraftReference(readConnections(),style);
        const source=styleSourceLabel(style);
        output.textContent=!style.imageId ? '参考方式 · '+source+'，没有可发送的原图。' :
            !supportsStyleImage(connection) ? connection.referenceSettings?.sendOriginal ? '原图参考未就绪 · 当前线路或型号尚未确认图片输入，本轮将停止；请核对连接协议与参考图传输方式，或明确关闭原图。' : '参考方式 · 当前线路只使用'+source+'，不发送画风原图。' :
            connection.referenceSettings?.sendOriginal===false ? '参考方式 · 按本轮设置，只使用'+source+'，不发送原图。' :
            connection.imageProtocol==='nai' && !(connection.referenceSettings?.sendOriginal ?? checked('sendNaiStyle')) ?
                '参考方式 · 当前只使用'+source+'。开启「NAI 同时发送画风原图」后才会附图，并额外消耗点数。' :
                '参考方式 · 将发送画风原图，同时使用'+source+'；人物与穿搭按本轮资料绘制。'+
                (connection.imageProtocol==='minimax'?' MiniMax 带图编辑会由服务端强制扩写，实际扩写结果会随回图记录。':'');
    }
    function naiRelayBase(base=text('otherBase')) {
        try {
            const route=resolveNaiConnection({imageProtocol:text('otherProtocol') || 'nai',imageProvider:'other',imageBase:base,
                imageModel:text('otherModel'),openaiReferenceMode:readOpenAIReferenceMode(base,text('otherModel'))});
            return endpoint(route.imageBase || base,IMAGE_PATHS.nai).replace(/-stream$/,'');
        }catch{return '';}
    }
    function naiRelayApproved(base,route) {
        let key;
        try {key=route?.imageProtocol==='nai'?endpoint(route.imageBase,IMAGE_PATHS.nai).replace(/-stream$/,''):naiRelayBase(base);}
        catch{return false;}
        return !!key && settings().naiReferenceRelayBase===key;
    }
    function openAIReferenceBindingKey(base=text('otherBase'),model=text('otherModel')) {
        return imageConnectionBindingKey(base,model);
    }
    function readOpenAIReferenceMode(base=text('otherBase'),model=text('otherModel'),binding=settings().otherReferenceBinding) {
        const key=openAIReferenceBindingKey(base,model);
        return key && binding?.key===key && ['edits','qwen-json','grok-json','seedream-json','minimax-json','nai-json','nai-envelope','nai-native','nai-stream'].includes(binding.mode)?binding.mode:'auto';
    }
    function syncOtherReferenceMode() {
        field('otherReferenceModeRow').hidden=text('imageProvider')!=='other' || text('otherProtocol')!=='openai';
        const mode=readOpenAIReferenceMode();
        field('otherReferenceMode').value=mode;
        const defaultSize=field('otherSize').querySelector?.('option[value="auto"]');
        if(defaultSize)defaultSize.textContent=mode==='minimax-json'?'默认竖幅 · 2K（关闭纯文字扩写）':'由服务商决定';
        for(const option of field('otherSize').querySelectorAll?.('[data-relay-size]') ?? [])option.hidden=!['seedream-json','minimax-json'].includes(mode);
        field('otherReferenceMode').disabled=!!job || !openAIReferenceBindingKey();
    }
    function saveOriginalStyleOption() {
        const enabled=checked('sendStyleOriginal'),selected=activeStyle();
        if(draftStyle?.reference && chosenArtStyle()===draftStyle) {
            draftStyle={...draftStyle,sendOriginal:enabled};
            draftReference={...draftReference,referenceSettings:{...draftReference?.referenceSettings,sendOriginal:enabled}};
        } else if(selected?.imageId) settings().styles=savedStyles().map(row=>row.id===selected.id?{...row,sendOriginal:enabled}:row);
        save();describeReferenceTransport(chosenArtStyle());
    }
    function readNaiStyleOptions() {
        return {strength45:text('naiStyleStrength45') || NAI_REFERENCE_DEFAULTS.strength45,
            fidelity45:text('naiStyleFidelity45') || NAI_REFERENCE_DEFAULTS.fidelity45,
            strength5:text('naiStyleStrength5') || NAI_REFERENCE_DEFAULTS.strength5,fit:text('naiStyleFit') || 'contain'};
    }
    function setNaiStyleOptions(options={},enabled=settings().sendNaiStyle===true) {
        field('sendNaiStyle').checked=enabled===true;
        const fallback=settings().naiStyleReference ?? {};
        for (const [key,name] of Object.entries({strength45:'naiStyleStrength45',fidelity45:'naiStyleFidelity45',strength5:'naiStyleStrength5'})) {
            field(name).value=options[key] ?? fallback[key] ?? NAI_REFERENCE_DEFAULTS[key];
        }
        field('naiStyleFit').value=options.fit ?? fallback.fit ?? 'contain';
    }
    function saveNaiStyleOptions() {
        const options=readNaiStyleOptions(),enabled=checked('sendNaiStyle'),saved=settings(),selected=activeStyle();
        saved.sendNaiStyle=enabled;saved.naiStyleReference={...options};
        if(draftStyle?.reference && chosenArtStyle()===draftStyle) {
            // Editing a loaded draft changes that draft's reference settings,
            // not a different style still selected in the background menu.
            draftStyle={...draftStyle,naiStyleReference:{...options,enabled}};
            draftReference={...draftReference,referenceSettings:{sendOriginal:enabled,naiStyleReference:{...options}}};
        } else if(selected?.imageId) saved.styles=savedStyles().map(row=>row.id===selected.id?{...row,naiStyleReference:{...options,enabled}}:row);
        save();describeReferenceTransport(chosenArtStyle());vibeView?.describe();
    }
    function referenceSnapshot(style,connection) {
        return {sendOriginal:!!style?.imageId && (connection.imageProtocol==='nai'?checked('sendNaiStyle'):connection.imageProtocol==='comfy'?false:checked('sendStyleOriginal')),
            naiStyleReference:readNaiStyleOptions()};
    }
    function guardVibeReference(connection) {
        let active=connection.naiPreciseReferenceActive;
        if(active===undefined) {
            const style=chosenArtStyle();
            applyDraftReference(connection,style);
            if(connection.artistString)return;
            const plan=getDraft();
            const setting=connection.referenceSettings ?? referenceSnapshot(style,connection);
            active=!!(style?.reference && !style.artist && style.imageId && setting.sendOriginal && supportsStyleImage(connection)) ||
                !!(connection.naiReference?.enabled && plan?.characters?.length===1 && plan.characters[0].imageToken && supportsStyleImage(connection));
        }
        assertNaiVibeCompatible({...connection,naiPreciseReferenceActive:active===true});
    }
    function styleSourceLabel(style) {
        if(style.visualAnalysis?.status==='ready')return '图片视觉分析提炼的画风';
        if(style.visualAnalysis?.status)return '参考原图（视觉提炼尚未完成）';
        return style.metadataImageOnly===true?'原图画风参考（内嵌原文待分析）':style.embeddedPrompt?'图片内嵌提示词':style.imageId ?
            STYLE_FIELDS.some(key=>style[key]) || style.positive || Object.values(style.techniques ?? {}).some(Boolean) ? '看图提取的画风描述' : '原图画风参考（尚无文字画风）' : '手动设置的画风文字';
    }
    function saveEmbeddedStyle(style,prepared) {
        const current=savedStyles().find(entry=>entry.id===style.id);
        if (!current || current.embeddedPrompt!==style.embeddedPrompt) throw Error('画风原文已变化，请重新选择。');
        const updated={...current,embeddedPrompt:prepared,metadataImageOnly:false};
        settings().styles=savedStyles().map(entry=>entry.id===style.id?updated:entry);
        save();
        if (settings().selectedStyle===style.id) populateStyles();
        return updated;
    }
    async function prepareEmbeddedReference(style,connection,signal) {
        if (!style?.embeddedPrompt) return;
        if (style.metadataImageOnly===true) {
            const enabled=connection.referenceSettings?.sendOriginal ?? (connection.imageProtocol==='nai'?style.naiStyleReference?.enabled ?? checked('sendNaiStyle'):style.sendOriginal!==false);
            if (!style.imageId || !enabled || !supportsStyleImage(connection)) throw Error('这套画风尚未分析内嵌提示词，目前只用原图。请开启可用的原图参考，或分析内嵌画风后再使用文字模式。');
            return;
        }
        let prepared=style.embeddedPrompt;
        if (artistTemplateStatus(prepared)==='pending') {
            if (!connection.visionKey || !connection.visionModel) throw Error('已读取图片内嵌提示词，请配置视觉提示词 API 后分析画风片段。');
            stage('分析图片内嵌提示词中的画风片段');
            prepared=await analyzeArtistTemplate(connection,connection.visionKey,prepared,signal);
            signal.throwIfAborted();
            if (disposed) throw Error('工坊已关闭。');
            saveEmbeddedStyle(style,prepared);
            // Existing callers hold this request-local style object as a snapshot.
            style.embeddedPrompt=prepared;
        }
        if (artistTemplateStatus(prepared)==='review') {
            go('styles');
            field('metadataCard').open=true;
            throw Error('图片内嵌提示词有待检查片段。请先确认保留的画风与要替换的旧画面。');
        }
    }
    async function reanalyzeEmbeddedReference(signal) {
        const style=activeStyle(),source=style?.embeddedPrompt ?? style?.metadataPrompt;
        if(!source)throw Error('当前图片没有内嵌提示词资料。');
        const connection=readConnections({vision:true});
        if(!connection.visionKey || !connection.visionModel)throw Error('请先配置视觉提示词 API。');
        stage('按用户选择分析内嵌词，另存文字方案');
        const prepared=await analyzeArtistTemplate(connection,connection.visionKey,
            style.embeddedPrompt || {name:style.name,...source,mode:'adaptive'},signal);
        signal.throwIfAborted();
        if(disposed || !dialog.open || activeStyle()?.id!==style.id)throw Error('当前参考画风已变化，请重新选择。');
        if(style.embeddedPrompt)saveEmbeddedStyle(style,prepared);
        else {
            const {metadataPrompt,...archive}=referenceMetadataArchive(style);
            addStyle({name:style.name.slice(0,64)+' · 内嵌词',...archive,embeddedPrompt:prepared,reference:true,
                imageId:style.imageId,sendOriginal:style.sendOriginal!==false,
                ...(style.naiStyleReference?{naiStyleReference:style.naiStyleReference}:{})},false);
        }
        if(artistTemplateStatus(prepared)==='review')field('metadataCard').open=true;
        setStatus(artistTemplateStatus(prepared)==='ready'?'已按选择启用内嵌词方案；看图提炼版仍保留。':'已完成文字分析，请检查不确定片段。');
    }
    function addStyle(style, replace) {
        const saved = settings(), list = savedStyles();
        const previous = replace ? activeStyle() : null;
        const effective=chosenArtStyle();
        const preserveSource=replace && (draftReference?.history || !effective?.reference || effective.id!==previous?.id);
        if(!replace && currentProtocol()!=='nai' && saved.artistByProtocol)delete saved.artistByProtocol[currentProtocol()];
        const row = {...previous,...style, id:previous?.id || uniqueId()};
        const index = list.indexOf(previous);
        if (index >= 0) list[index] = row;
        else list.push(row);
        saved.selectedStyle = row.id;
        if(!preserveSource) {
            draftStyle = undefined;
            draftReference = undefined;
            clearRecipeStyle();
            field('applyStyle').checked = true;
        }
        saveStyleChoice();
        populateStyles();
    }
    function saveStyle(replace) {
        const name = text('styleName'), positive = text('stylePositive'), negative = text('styleNegative');
        const traits = Object.fromEntries(STYLE_FIELDS.map(key => [key, text('style-' + key)]));
        const techniques=Object.fromEntries(REFERENCE_TECHNIQUE_FIELDS.map(key=>[key,text('technique-'+key)]).filter(([,value])=>value));
        const signature=Object.fromEntries(REFERENCE_SIGNATURE_FIELDS.map(key=>[key,text('signature-'+key)]).filter(([,value])=>value));
        const avoid=text('styleAvoid').split(/\r?\n/).map(value=>value.trim()).filter(Boolean);
        if (avoid.length>8 || avoid.some(value=>value.length>140)) throw Error('需要避免的画法最多 8 行，每行最多 140 字符。');
        const selected=activeStyle();
        if (!name || !selected?.embeddedPrompt && !selected?.imageId && ![positive, negative, ...Object.values(traits),...Object.values(techniques),...Object.values(signature),...avoid].some(Boolean)) {
            throw Error('请为画风命名，并填写至少一项美术特征或提示词。');
        }
        const carry=selected ? Object.fromEntries(['imageId','embeddedPrompt','metadataPrompt','visualAnalysis','metadataSource','metadataParameters','metadataWarnings','metadataImageOnly','sendOriginal','techniques','signature','avoid','naiTags','naiTagsSource','naiStyleReference']
            .filter(key=>selected[key]!==undefined).map(key=>[key,selected[key]])) : {};
        if (selected && (STYLE_FIELDS.some(key=>(traits[key] || '')!==(selected[key] || '')) ||
            REFERENCE_TECHNIQUE_FIELDS.some(key=>(techniques[key] || '')!==(selected.techniques?.[key] || '')) ||
            REFERENCE_SIGNATURE_FIELDS.some(key=>(signature[key] || '')!==(selected.signature?.[key] || '')) ||
            JSON.stringify(avoid)!==JSON.stringify(selected.avoid ?? []))) {carry.naiTags=undefined;carry.naiTagsSource=undefined;}
        addStyle({...carry,name,...traits,techniques,signature,avoid,positive,negative,reference:true},replace);
        notify(replace ? '已更新画风。' : '已保存新画风。');
    }

    function currentNaiAdjustment() {
        return normalizeNaiAdjustment(settings().naiAdjustment) ?? {version:1,mode:'manual'};
    }
    function matchingNaiParameterBinding(connection,draw=readDraw()) {
        const artist=connection.artistString ?? selectedDrawingStyle()?.artist;
        if(connection.imageProtocol!=='nai' || !artist?.id)return;
        const keys=['imageProtocol','imageProvider','imageModel','naiModel','naiRelayTransport','naiRelayPayload','naiAdvanced','naiAdjustment','naiImportedQuality','naiImportedQualityText'];
        const snapshot={style:{kind:'artist',id:artist.id},connection:Object.fromEntries(keys.filter(key=>connection[key]!==undefined).map(key=>[key,connection[key]])),draw};
        const bound=boundStyleParameters(snapshot,settings().styleBindings);
        return bound?{draw:structuredClone(bound.draw),connection:Object.fromEntries(['naiAdvanced','naiImportedQuality','naiImportedQualityText'].filter(key=>bound.connection[key]!==undefined).map(key=>[key,structuredClone(bound.connection[key])]))}:
            artist.importedRecipe?materializeArtistImport({artist,connection,draw}).binding:undefined;
    }
    function describeNaiParameterDecision(decision) {
        if(!decision)return '自动模式将在生成本轮画面计划后确定参数。';
        const values=decision.effective ?? decision.effectiveDraw ?? {};
        const label=({bound:'画师串绑定方案',portrait:'近景肖像',"full-body":'全身画面',"two-cast":'双人画面',group:'多人画面',environment:'环境画面',base:'通用画面',manual:'手动设置'})[decision.profile] || decision.profile || decision.mode;
        return '最近一次请求 · '+(MODEL_NAMES[decision.model] || decision.model)+' · '+(decision.mode==='auto'?'自动':'手动')+' · '+label+' · '+values.width+' × '+values.height+
            ' · '+values.steps+' 步 · CFG '+values.scale+' · '+(SAMPLERS[values.sampler] || values.sampler)+' · Rescale '+values.rescale;
    }
    function syncNaiAdjustmentUI() {
        if(!field('naiAdjustAuto'))return;
        const auto=currentNaiAdjustment().mode==='auto';
        field('naiAdjustAuto').setAttribute('aria-pressed',String(auto));
        field('naiAdjustManual').setAttribute('aria-pressed',String(!auto));
        for(const control of dialog.querySelectorAll('[data-nai-manual]'))control.disabled=!!job || auto;
        field('quality').disabled=!!job || auto || !!chosenArtStyle()?.artist;
        field('presetDelete').disabled=!!job || auto || builtInPresets.some(preset=>preset.id===text('drawPreset'));
        field('naiAdjustStatus').textContent=auto?
            '自动模式：优先使用同画师串、同型号绑定参数；无绑定时依据本轮镜头与人物选择保守方案。手动值保留，种子与张数仍由你决定。':
            '手动模式：使用你填写并应用的参数，普通切换画师串不会自动覆盖它们；导入后保存并使用会填入来源可用值，之后可自行修改。';
        field('naiAdjustPreview').textContent=lastNaiParameterDecision?describeNaiParameterDecision(lastNaiParameterDecision):
            auto?'自动参数会在本轮画面计划生成后显示；此处的手动参数保留作切回时使用。':'当前使用手动参数。';
    }
    function setNaiAdjustment(mode) {
        if(job)return;
        saveDraw();
        settings().naiAdjustment=normalizeNaiAdjustment({version:1,mode});lastNaiParameterDecision=undefined;save();syncNaiAdjustmentUI();
        setStatus(mode==='auto'?'已启用自动调整参数；下一次生图随当前画面自动选择。':'已启用手动调整参数，原手动值已保留。');
    }
    function currentNaiAdvanced(model=selectedNaiModel()) {
        const value=settings().naiAdvancedByModel?.[model] ?? settings().naiAdvanced;
        return normalizeNaiAdvanced(value,model);
    }
    function setNaiAdvancedFields(value) {
        const next={...NAI_ADVANCED_DEFAULTS,...normalizeNaiAdvanced(value)};
        field('naiNoiseSchedule').value=next.noiseSchedule;
        for(const [name,key]of [['naiDecrisper','decrisper'],['naiBrownian','brownian'],['naiEulerBug','eulerBug'],['naiUseOrder','useOrder']])field(name).checked=next[key];
        field('naiSkipCfgSigma').value=next.skipCfgAboveSigma ?? '';
        field('naiExtraJson').value=next.extraJson || '';
    }
    function syncNaiAdvancedUI(force=false) {
        if(!field('naiAdvancedControls'))return;
        const model=selectedNaiModel();
        if(force || activeNaiAdvancedModel!==model) {
            activeNaiAdvancedModel=model;setNaiAdvancedFields(currentNaiAdvanced(model));
            field('naiAdvancedStatus').textContent='本型号已保存的高级参数正在生效；未填写时使用默认值。';
        }
        const v5=model===MODELS[1];
        for(const option of field('naiNoiseSchedule').options)option.disabled=v5 && option.value!=='karras';
        field('naiScheduleNote').textContent=v5?'NAI 5 使用保守的 Karras 配置；此界面不假定所有服务商都支持其它调度。':'其它调度及 Decrisper 等选项是否生效，请核对当前服务商与型号的支持范围。';
    }
    function storeNaiAdvanced(value,model=selectedNaiModel()) {
        const next=normalizeNaiAdvanced(value,model);
        (settings().naiAdvancedByModel ??= {})[model]=structuredClone(next);
        if(model===selectedNaiModel()){activeNaiAdvancedModel=undefined;syncNaiAdvancedUI();}
        save();return next;
    }
    function applyNaiAdvancedFields() {
        const sigma=text('naiSkipCfgSigma');
        const value={noiseSchedule:text('naiNoiseSchedule'),decrisper:checked('naiDecrisper'),brownian:checked('naiBrownian'),
            eulerBug:checked('naiEulerBug'),useOrder:checked('naiUseOrder'),extraJson:field('naiExtraJson').value,
            ...(sigma!==''?{skipCfgAboveSigma:Number(sigma)}:{})};
        storeNaiAdvanced(value);
        field('naiAdvancedStatus').textContent='已应用并保存本型号高级参数，画师串保持原文；尚未提交生图。';
        setStatus('NovelAI 高级参数已保存。');
    }
    function showArtistCompatibility(style,plan) {
        if(!field('artistCompatibility'))return;
        const diagnostics=rawArtistDiagnostics(style?.artist,plan);
        field('artistCompatibility').hidden=!diagnostics.length;
        field('artistCompatibility').textContent=diagnostics.length?'原串与当前画面存在明确冲突：'+
            diagnostics.map(item=>item.span.text+' ↔ '+item.sceneEvidence.map(value=>value.text).join(' / ')).join('；')+
            '。原串仍会完整发送；需要替换旧画面时，可选“自动分离旧画面”。':'';
    }
    function readDraw() {
        const values = Object.fromEntries(Object.keys(DRAW_DEFAULTS).map(key => [key,text(key)]));
        return {...drawOptions(values), quality:checked('quality')};
    }
    function drawLabels() {
        for (const key of ['steps','scale','rescale']) field(key + 'Out').textContent = text(key);
        const custom = currentProtocol() === 'nai' && field('canvas').value === 'custom';
        field('widthGroup').hidden = !custom;
        field('heightGroup').hidden = !custom;
    }
    function setDraw(draw = {}) {
        const values = {...DRAW_DEFAULTS, ...draw};
        for (const [key,value] of Object.entries(DRAW_DEFAULTS)) field(key).value = values[key] ?? value;
        field('quality').checked = !!values.quality;
        const size = text('width') + 'x' + text('height');
        field('canvas').value = Object.hasOwn(CANVASES, size) ? size : 'custom';
        drawLabels();
    }
    function saveDraw() {
        settings().draw = readDraw();
        settings().naiModel = text('naiModel');
        if(typeof captureCurrentCategory==='function')captureCurrentCategory();
        save();
    }
    const expertRecipes = () => settings().expertRecipes ?? [];
    const currentRecipe = () => expertRecipes().find(recipe => recipe.id === text('recipeList') && recipe.route === activeRecipeRoute());
    function describeRecipe() {
        const recipe = currentRecipe();
        const route = activeRecipeRoute();
        const connection = readConnections();
        field('recipeRoute').textContent = RECIPE_ROUTES[route] + ' · ' + (modelLabel(connection.imageModel) || '请选择生图模型');
        if (recipe) {
            const {draw,aspect,resolution,size,precise} = recipe.config;
            const summary = draw ? [draw.width+'×'+draw.height,'步数 '+draw.steps,SAMPLERS[draw.sampler],'引导 '+draw.scale,
                draw.seed == null ? '' : '种子 '+draw.seed,precise?.enabled ? '单人精确参考' : '']
                : [aspect || size,resolution,recipe.config.quality ? '画质 '+recipe.config.quality : ''];
            field('recipeSummary').textContent = [modelLabel(recipe.model),...summary,recipe.style?.name].filter(Boolean).join(' · ');
        } else field('recipeSummary').textContent = '';
        for (const name of ['recipeApply','recipeExport','recipeDelete']) field(name).disabled = !!job || !recipe;
        if (activePage === 'gallery') field('recipeCompare').hidden = !comparableRecipe(detail,connection);
    }
    function syncRecipes(id = text('recipeList')) {
        const route = activeRecipeRoute();
        const list = expertRecipes().filter(recipe=>recipe.route===route);
        field('recipeList').replaceChildren(...(list.length ? list.map(recipe=>new Option(recipe.name,recipe.id)) :
            [new Option('暂无配方','')]));
        field('recipeList').value = list.find(recipe=>recipe.id===id)?.id ?? list[0]?.id ?? '';
        describeRecipe();
    }
    function saveExpertRecipe(data) {
        const saved = settings(), list = expertRecipes();
        if (list.length >= 64) throw Error('最多可保存 64 套专家配方。');
        const row = {...data,id:uniqueId()};
        saved.expertRecipes = [...list,row];
        save();
        syncRecipes(row.id);
        return row;
    }
    function createExpertRecipe() {
        const connection = readConnections();
        const row = saveExpertRecipe(snapshotRecipe(text('recipeName'),connection,connection.imageProtocol === 'nai' ? readDraw() : undefined,
            checked('recipeWithStyle') ? drawingStyle() : null));
        field('recipeName').value = '';
        setStatus('已保存配方「'+row.name+'」。','success');
    }
    function applyExpertRecipe() {
        const chosen = currentRecipe();
        if (!chosen) return;
        const row = readRecipe(chosen), cfg = row.config, saved = settings();
        const p = currentProtocol();
        const applied = {};
        if (p === 'nai') {
            field('naiModel').value = cfg.format;
            if (row.route === 'nai-compatible') applied.otherModel = row.model;
            setDraw({...cfg.draw,count:Number(text('count')) || 1});
            field('naiReferenceEnabled').checked = cfg.precise.enabled;
            for (const [key,input] of Object.entries(naiRefInputs)) field(input).value = cfg.precise[key];
            saved.naiReference = readNaiReference();
        } else if (nativeProtocols.includes(p)) {
            field(p+'Model').value = row.model;
            syncImageFields();
            Object.assign(applied,{[p+'Model']:row.model,[p+'Aspect']:cfg.aspect,[p+'Resolution']:cfg.resolution});
            if (p==='gemini') applied.geminiTransport=cfg.transport ?? 'interactions';
            if (p==='grok') applied.grokQuality = cfg.quality ?? 'auto';
            if (p==='seedream' || p==='minimax') applied[p+'Watermark']=cfg.watermark ?? 'default';
        } else {
            Object.assign(applied,{otherModel:row.model,otherSize:cfg.size,otherReply:cfg.reply});
        }
        for (const [key,value] of Object.entries(applied)) {
            field(key).value = value;
            saved[key] = value;
        }
        if(row.style)(saved.recipeAccents ??= {})[row.route]=row.style;
        else if(saved.recipeAccents)delete saved.recipeAccents[row.route];
        draftStyle = undefined;
        draftReference = undefined;
        field('applyStyle').checked = true;
        if (p === 'nai') {
            saved.naiAdjustment=normalizeNaiAdjustment(cfg.naiAdjustment) ?? {version:1,mode:'manual'};
            if(typeof storeNaiAdvanced==='function')storeNaiAdvanced(cfg.naiAdvanced ?? {});
            saveDraw();
        }
        else save();
        syncImageFields();
        populateStyles();
        if(p==='nai' && row.route==='nai-compatible' && cfg.naiRelayTransport) {
            field('otherProtocol').value='openai';saved.otherProtocol='openai';
            const key=openAIReferenceBindingKey(),mode=cfg.naiRelayTransport==='native'?'nai-native':cfg.naiRelayTransport==='stream'?'nai-stream':cfg.naiRelayPayload==='nai-extension'?'nai-envelope':'nai-json';
            saved.otherReferenceBinding=key?{key,mode}:null;
        }
        if(cfg.referenceSettings) {setNaiStyleOptions(cfg.referenceSettings.naiStyleReference,cfg.referenceSettings.sendOriginal);field('sendStyleOriginal').checked=cfg.referenceSettings.sendOriginal;if(p==='nai')saveNaiStyleOptions();else saveOriginalStyleOption();}
        setStatus('已应用「'+row.name+'」。','success');
    }
    async function removeExpertRecipe() {
        const recipe = currentRecipe();
        if (!recipe || !await feedback.confirm('删除「'+recipe.name+'」？',{title:'删除专家配方',accept:'删除',danger:true})) return;
        settings().expertRecipes = expertRecipes().filter(row=>row.id!==recipe.id);
        save();
        syncRecipes();
        setStatus('已删除配方。');
    }
    function downloadBlob(blob,filename) {
        const link = document.createElement('a'), url = URL.createObjectURL(blob);
        link.href = url; link.download = filename;
        document.body.append(link);
        try { link.click(); }
        finally { link.remove(); host.setTimeout(()=>URL.revokeObjectURL(url),20000); }
    }

    function drawingPresets() {
        return [...builtInPresets, ...(settings().drawingPresets ?? [])];
    }
    function populateDrawPresets(selected = field('drawPreset').value) {
        const presets = drawingPresets();
        const select = field('drawPreset');
        select.replaceChildren(...presets.map(preset => new Option(preset.name, preset.id)));
        select.value = presets.find(preset => preset.id === selected)?.id ?? presets[0].id;
        field('presetDelete').disabled = !!job || builtInPresets.some(preset => preset.id === select.value);
        if(typeof syncNaiAdjustmentUI==='function')syncNaiAdjustmentUI();
    }
    function storeDrawPreset() {
        const name = text('presetName');
        if (!name) throw Error('请输入自定义预设名称。');
        const saved = settings();
        const row = {id:uniqueId(), name, draw:readDraw(), model:selectedNaiModel()};
        saved.drawingPresets = [...(saved.drawingPresets ?? []), row];
        save();
        populateDrawPresets(row.id);
        field('presetName').value = '';
        notify('已保存绘图预设「' + name + '」。');
    }
    function applyDrawPreset() {
        const row = drawingPresets().find(preset => preset.id === text('drawPreset'));
        if (!row) return;
        if (row.model) selectNaiModel(row.model);
        setDraw(row.draw);
        saveDraw();
        setStatus('已应用绘图预设「' + row.name + '」。');
    }
    async function deleteDrawPreset() {
        const saved = settings();
        const row = saved.drawingPresets?.find(preset => preset.id === text('drawPreset'));
        if (!row || !(await feedback.confirm('删除绘图预设「' + row.name + '」？', {title:'删除绘图预设',accept:'删除',danger:true}))) return;
        saved.drawingPresets = saved.drawingPresets.filter(preset => preset.id !== row.id);
        save();
        populateDrawPresets();
        setStatus('已删除绘图预设。');
    }

    const sameFloor = (first, second) => first?.key === second?.key && first?.text === second?.text && first?.readingPolicy === second?.readingPolicy && (!second?.replyRevision||first?.replyRevision===second.replyRevision);
    function selectedFloor() {
        if (activePage!=='comic'&&text('mode') === 'manual') return {key:'manual', text:'', index:null};
        if(activePage==='comic'&&manualComicSource&&checked('comicManual')&&manualComicSource.scope===archiveScope(context()))return {...manualComicSource};
        try{return sourceAt(context(), text('floor') || 'latest');}
        catch(error){if(activePage==='comic'&&checked('comicManual')){const scope=archiveScope(context());if(scope)return{key:JSON.stringify([...JSON.parse(scope),'manual-comic',0]),scope,text:'手动漫画',visualText:'',index:null,manualComic:true};}throw error;}
    }
    function selectedSource() {
        const source = selectedFloor();
        return sameFloor(source,pickedPassage) ? withPassage(source,pickedPassage.passage) : source;
    }
    function matches(source) {
        if(source?.restyleManual)return source.scope===archiveScope(context());
        if(source?.manualComic)return source.scope===archiveScope(context())&&checked('comicManual');
        try {
            const current = source.index === null ? selectedFloor() : sourceAt(context(),source.index);
            return sameFloor(current,source);
        } catch { return false; }
    }
    function isSelectedFloor(source) {
        try { return sameFloor(selectedFloor(),source); }
        catch { return false; }
    }
    function isSelected(source) {
        if (!isSelectedFloor(source)) return false;
        const passage = selectedSource().passage;
        return passageKey(passage) === passageKey(source.passage);
    }
    function showSource(source) {
        const manual = source.index === null;
        const passage = source.passage;
        field('excerpt').textContent = manual ? '手写模式 · 在「提示词」填写画面。' :
            '#' + source.index + ' · ' + (passage ? '已指定 ' + (passage.ranges?.length ?? 1) + ' 段 · ' : '') +
            (source.selectedText ?? source.visualText).replace(/\s+/g,' ').slice(0,150);
        field('clearPassage').hidden = !passage;
        field('make').textContent = manual ? '按手写提示词生成' : passage ? (passage.ranges ? '画已选片段' : '画这一段') :
            text('floor') === 'latest' ? '一键画当前回复' : '一键画所选楼层';
        syncRecovery();
    }
    function closePassagePicker() { passagePicker.close();comicPicker.close(); }
    function openPassagePicker() { passagePicker.open(selectedSource()); }
    function floorLabel(index) { return index === null ? '手写提示词' : '第 ' + index + ' 楼'; }
    const pictureSourceLabel = row => row.poster ? '角色海报' : floorLabel(row.index);
    function portraitFile(row) { return 'AVS-' + (row.poster ? 'poster' : row.index ?? 'manual') + '-' + (row.seed ?? 'original') + '.' + row.blob.type.split('/')[1]; }

    function modelLabel(model) {
        return MODEL_NAMES[knownNaiModel(model)] ?? Object.values(NATIVE_IMAGE_PROVIDERS).map(provider=>provider.models[model]).find(Boolean) ?? model;
    }
    function pictureLabel(row) {
        return row.model ? [
            modelLabel(row.model), (row.resultSize ?? row.draw) ? (row.resultSize?.width ?? row.draw?.width) + '×' + (row.resultSize?.height ?? row.draw?.height) : '', row.seed == null ? '' : '种子 ' + row.seed, row.styleName
        ].filter(Boolean).join(' · ') : '旧版预览';
    }
    function paintPoster() {
        const row = posterPreview;
        const show = dialog.open && row?.poster.scope===archiveScope(context()) && row.poster.id===text('posterPerson');
        if (posterUrl) URL.revokeObjectURL(posterUrl);
        posterUrl = show ? URL.createObjectURL(row.blob) : null;
        const image = field('posterImage'), link = field('posterDownload');
        field('posterResult').hidden = !posterUrl;
        if (!posterUrl) {
            image.removeAttribute('src'); link.removeAttribute('href');
            return;
        }
        image.src = link.href = posterUrl;
        link.download = portraitFile(row);
        field('posterCaption').textContent = row.poster.name + ' · ' + pictureLabel(row);
    }
    function syncPosterControls() {
        const selected = posterScope===archiveScope(context()) && posterPeople.some(person=>person.id===text('posterPerson'));
        field('posterMake').disabled = !!job || !selected;
        if(selected)portraitView.availability();
    }
    async function readPosterArchive(id) {
        const originalBridge=profiles.external(context());
        const bridge=originalBridge??await profiles.read(context());
        if (typeof bridge?.fullInspector!=='function') throw Error('请先启用配套的 AVS 角色视觉档案。');
        const origin=posterOrigin(context());
        const summary=withLocalPeople(await bridge.fullInspector(id?.startsWith('world:')?undefined:id),await archive.load(),id);
        posterOrigin(context(),origin);
        if(originalBridge!==profiles.external(context()))throw Error('档案实例已更换，请重新选择角色。');
        if(id)verifyPosterSelection(summary,id);
        return summary;
    }
    async function refreshPoster(preferred,origin) {
        const revision = ++posterRevision, scope = archiveScope(context()),cardKey=fandomCardKey(context());
        const select = field('posterPerson'), status = field('posterStatus');
        const here=()=>!disposed&&revision===posterRevision&&scope===archiveScope(context())&&cardKey===fandomCardKey(context());
        const prior = preferred ?? (scope===posterScope ? select.value : '');
        if (scope!==posterScope) field('posterBrief').value = '';
        posterScope = scope;
        posterPeople = [];
        select.replaceChildren(new Option('请选择角色',''));
        status.textContent=scope?'正在读取角色档案…':'请先打开留有视觉档案的角色聊天。';
        syncPosterControls();paintPoster();
        if(!scope){await portraitView.activate();return {ok:false,error:status.textContent};}
        try {
            if(origin)posterOrigin(context(),origin);
            const summary=await readPosterArchive(preferred);
            if(!here())throw Error('已切换聊天或人物，请重新选择。');
            const people=posterRoster(summary);
            const snapshot=preferred?verifyPosterSelection(summary,preferred,origin):null;
            posterPeople=people;
            select.append(...people.map(person=>new Option(person.display,person.id)));
            if(people.some(person=>person.id===prior))select.value=prior;
            else if(!prior&&people.length===1)select.value=people[0].id;
            status.textContent=people.length ? ('') : '本聊天还没有可用的角色视觉档案。';
            const id=select.value;
            syncPosterControls();paintPoster();
            await portraitView.activate();
            if(!here()||select.value!==id)throw Error('已切换聊天或人物，请重新选择。');
            if(origin){
                verifyPosterSelection(await readPosterArchive(id),id,snapshot);
                if(!here()||select.value!==id||!dialog.open||activePage!=='poster')
                    throw Error('人物或页面已切换，请重新打开海报。');
                posterOrigin(context(),origin);
                if(!portraitView.isActive(id))throw Error('未能加载这位角色的海报草稿，请检查本机存储。');
            }
            return {ok:true};
        }catch(error){
            if(here()&&(!preferred||!select.value||select.value===preferred)){
                select.value='';status.textContent=error.message;
                syncPosterControls();paintPoster();
                await portraitView.activate().catch(()=>{});
            }
            return {ok:false,error:error.message};
        }finally{
            if(!disposed&&revision===posterRevision&&activePage==='poster')schedulePreparation();
        }
    }
    const versionSeries = row => row?.id ? rows.filter(item =>
        (item.seriesId || item.id) === (row.seriesId || row.id)) : [];
    function paintPreview(row, history = false) {
        const url = history ? historyUrl : previewUrl;
        if (url) URL.revokeObjectURL(url);
        const next = row?.blob ? URL.createObjectURL(row.blob) : null;
        if (history) historyUrl = next;
        else {
            previewUrl = next;
            previewRow = row;
            field('redrawPreview').hidden = !row?.plan;
            const revisable=!!row?.id && !!row?.plan && !row.regionEdit && !row.poster && !!originalHistorySource(row);
            field('swapPreview').hidden=!canSwap(row);
            field('pairPreview').hidden=!row?.parentId||!canSwap(row);
            field('previewAI').hidden=!Number.isInteger(originalHistorySource(row)?.index);
            field('previewCamera').hidden=!revisable || !row?.requestPlan?.shot;
            field('previewSingle').hidden=!revisable || !(row?.requestPlan?.base||row?.plan?.base);
            field('redrawPreview').textContent=row?.regionEdit?'继续局部修图':'原词重画';
            const versions = versionSeries(row);
            const index = versions.indexOf(row);
            field('previewVersions').hidden = versions.length < 2 || index < 0;
            field('olderPreview').hidden = index >= versions.length - 1;
            field('newerPreview').hidden = index <= 0;
            field('versionLabel').textContent = (versions.length - index) + ' / ' + versions.length;
        }
        const holder = field(history ? 'historyDetail' : 'result');
        const image = field(history ? 'historyImage' : 'image');
        const link = field(history ? 'historyDownload' : 'download');
        holder.hidden = !next;
        if (!next) {
            image.removeAttribute('src'); link.removeAttribute('href'); return;
        }
        image.src = next;
        link.href = next;
        link.download = portraitFile(row);
        field(history ? 'historyMeta' : 'caption').textContent = (row.title ? row.title+' · ' : '')+pictureSourceLabel(row) +
            (row.passage ? ' · ' + row.passage.text.replace(/\s+/g,' ').slice(0,32) : '') + ' · ' + pictureLabel(row);
    }
    function changePreviewVersion(offset) {
        if (!previewRow) return;
        const versions = versionSeries(previewRow);
        const next = versions[versions.indexOf(previewRow) + offset];
        if (next) paintPreview(next);
    }
    function clearThumbnails() {
        tiles.clear();
        if(dialog)for(const side of ['Left','Right'])field('compare'+side+'Image').removeAttribute('src');
        for (const url of thumbnailUrls.splice(0)) if(url)URL.revokeObjectURL(url);
    }
    async function loadImageHistory(preferred=detail?.id) {
        const version = ++historyVersion;
        field('historyLabel').textContent = '读取插图库…';
        try {
            const limit = 24;
            const filter=galleryFilter('image');
            const temporary = [...temporaryPictures.values()].flat().filter(row=>historyMatches(row,'image',filter)).sort((a,b)=>b.date-a.date);
            const local = temporary.slice(historyOffset,historyOffset+limit);
            const saved = await pictures.listHistory('image',Math.max(0,historyOffset-temporary.length),limit-local.length,filter,true);
            if (!field('imageLibrary').open || version!==historyVersion) return;
            historyRows = [...local,...saved.rows];
            if (!historyRows.length && historyOffset) {
                historyOffset=Math.max(0,historyOffset-limit);
                return loadImageHistory();
            }
            field('imageHistoryPrev').hidden = !historyOffset;
            field('imageHistoryNext').hidden = !saved.more;
            if (temporary.length>historyOffset+limit) field('imageHistoryNext').hidden = false;
            await renderHistory(preferred);
        } catch(error) {
            if (!field('imageLibrary').open || version!==historyVersion) return;
            if (historyOffset) field('historyLabel').textContent = '无法读取插图库 · '+error.message;
            else {
                historyRows = [...temporaryPictures.values()].flat().slice(0,24);
                field('imageHistoryPrev').hidden = true;
                field('imageHistoryNext').hidden = true;
                await renderHistory(preferred);
                field('historyLabel').textContent = '无法读取本机插图库 · '+error.message;
            }
        }
    }
    let selection=0;
    async function selectCard(row,scroll=false){
        const ticket=++selection,version=historyVersion;
        try{
            const full=row.blob?row:await pictures.getImage(row.id);
            if(ticket!==selection||version!==historyVersion||!field('imageLibrary').open)return;
            if(!full?.blob)throw Error('找不到原图，请刷新图库。');
            inspect(full);
            if(scroll)field('historyDetail').scrollIntoView({block:'start'});
        }catch(error){if(ticket===selection&&version===historyVersion)notify(error.message,'warning');}
    }
    async function renderHistory(preferred) {
        if (!field('imageLibrary').open) return;
        clearThumbnails();
        field('historyLabel').textContent = historyRows.length ? '选择插画或角色海报查看原图' : '还没有保存的插画或角色海报。';
        const cards = historyRows.map((row,index) => {
            const button = document.createElement('button');
            button.type = 'button';
            const thumb = document.createElement('img'), label = document.createElement('span');
            thumb.alt = ''; thumb.loading = 'lazy';
            thumb.decoding="async";tiles.show(thumb,row);
            label.textContent = row.poster ? (row.title || row.poster.name) + ' · 角色海报' :
                row.title || (row.date ? floorLabel(row.index) : '旧版预览');
            button.title = row.date ? new Date(row.date).toLocaleString() : '旧版预览';
            button.append(thumb,label);
            button.onclick = () => {
                if (historyManaging) return;
                void selectCard(row,true);
            };
            return button;
        });
        field('history').replaceChildren(...cards);
        detail=null;paintPreview(null,true);workTrace.reset();
        refreshComparison();
        const target=preferred&&historyRows.find(row=>row.id===preferred);
        if(target)await selectCard(target);
    }
    function refreshComparison() {
        const box = field('compareBox');
        box.hidden = historyRows.length < 2;
        for (const [position, defaultIndex] of [['Left',0], ['Right',1]]) {
            const select = field('compare' + position);
            const selection = select.selectedOptions[0]?.dataset.generation;
            if (box.hidden) {
                select.replaceChildren();
                field('compare' + position + 'Image').removeAttribute('src');
                continue;
            }
            const options = historyRows.map((row,index) => {
                const option = new Option((row.title || '图 '+(index+1))+' · '+pictureLabel(row),String(index));
                option.dataset.generation = row.id;
                return option;
            });
            select.replaceChildren(...options);
            select.value = options.find(option => option.dataset.generation === selection)?.value ?? String(defaultIndex);
            renderComparison(position);
        }
    }
    async function renderComparison(position) {
        if(!field('compareBox').open)return;
        const version=historyVersion;
        const index = Number(field('compare'+position).value);
        const card=historyRows[index];
        if(!card)return;
        const row=card.blob?card:await pictures.getImage(card.id).catch(()=>null);
        if(!row?.blob||version!==historyVersion||Number(field('compare'+position).value)!==index||!field('compareBox').open)return;
        thumbnailUrls[index]??=URL.createObjectURL(row.blob);
        field('compare'+position+'Image').src = thumbnailUrls[index];
        field('compare'+position+'Caption').textContent = pictureLabel(row);
    }
    function originalHistorySource(row) {
        return pictureOrigin(row,context()).source;
    }
    async function resumePosterWork(){
        const row=detail;
        if(!row?.poster||job)return;
        const origin=pictureOrigin(row,context());
        if(!origin.valid)throw Error(origin.reason);
        const result=await go('poster',row.poster.id);
        if(!result?.ok)throw Error(result?.error||'原角色无法载入。');
        if(!dialog.open||activePage!=='poster'||!pictureOrigin(row,context()).valid||text('posterPerson')!==row.poster.id)return;
        await portraitView.resumeWork(row);
    }
    function openImageInsertion(row) {
        if (!row?.blob) return;
        const original=originalHistorySource(row);
        if(row.passage&&!original)throw Error('请先切回这张图的原聊天和原回复版本，再选择插图位置。');
        return chatArt.open({label:row.title || (row.poster ? row.poster.name+' · 角色海报' : '剧情插画'),
            asset:'image:'+row.id,floor:original?.index,passage:row.passage,load:()=>row.blob});
    }
    function openHistorySource(row) {
        const source = originalHistorySource(row);
        if (!source) throw Error('请先打开此插画的原聊天和原回复版本。');
        field('imageLibrary').close();
        field('mode').value = source.index === null ? 'manual' : 'scene';
        if (source.index!==null) field('floor').value = String(source.index);
        pickedPassage = source.passage ? source : null;
        showSource(source);
        return source;
    }
    function inspect(row) {
        detail = row;
        field('imageFavorite').textContent=row?.favorite?'取消收藏':'收藏';
        paintPreview(row,true);
        workTrace.show(row);
        const origin=pictureOrigin(row,context());
        field('swapHistory').hidden=!canSwap(row);
        field('pairHistory').hidden=!row?.parentId||!canSwap(row);
        field('borrowPictureStyle').hidden=!row?.id||!origin.valid;
        field('editHistoryRegion').hidden=!origin.valid;
        field('insertHistoryArt').hidden=!origin.valid;
        field('jumpToPassage').hidden=!row?.passage||!origin.valid;
        const editable = !!row?.plan && !!originalHistorySource(row);
        field('reuse').hidden = !!row?.regionEdit || !editable || row?.imageProtocol==='comfy';
        const posterRedraw = !!row?.requestPlan && !!row.poster && origin.valid;
        field('resumePictureWork').hidden=!(origin.source&&row?.id&&!row.poster&&!row.regionEdit&&(row.requestPlan?.base||row.plan?.base));
        field('resumePosterWork').hidden=!(origin.valid&&row?.poster&&row?.posterDesign&&!row.regionEdit);
        field('redrawHistory').hidden = !editable && !posterRedraw;
        field('redrawHistory').textContent=row?.regionEdit?'继续局部修图':'原词重画';
        field('manualRevision').hidden = !posterRedraw;
        field('aiRevision').textContent=posterRedraw?'提出修改要求':'重新绘制';
        field('aiRevision').hidden = !posterRedraw&&!Number.isInteger(origin.source?.index);
        const quick=!!row?.id && editable && !row.regionEdit && !row.poster;
        field('historyCamera').hidden=!quick || !row?.requestPlan?.shot;
        field('historySingle').hidden=!quick || !(row?.requestPlan?.base||row?.plan?.base);
        field('recipeCompare').hidden = !editable || !comparableRecipe(row,readConnections());
        if (row?.regionEdit) for (const key of ['manualRevision','aiRevision','recipeCompare']) field(key).hidden=true;
        field('removeImage').hidden = !row?.id;
        field('imageName').value = row?.title ?? '';
        if (row) writeImageDetails(row,field('metadataValues'),field('metadataPrompt'));
    }
    function openHistoryRevision(manual,quick,row=detail) {
        if(!manual&&!row?.poster)return mobile.redraw(row);
        if(row?.imageProtocol==='nai'||row?.imageProvider==='official')throw Error('此版本已停用 NovelAI 生图。');
        const plan=row?.requestPlan?.base ? row.requestPlan : row?.plan;
        if (!plan) throw Error('这张图片没有可编辑的提示词。');
        const scope=archiveScope(context());
        const valid = () => scope===archiveScope(context()) && (!row.scope||row.scope===scope) && (!row.cardKey||row.cardKey===fandomCardKey(context())) &&
            (row.poster ? row.poster.scope===scope : !!originalHistorySource(row));
        if (!valid()) throw Error('请先打开此图片所属的原聊天。');
        revisions.open({plan,manual,quick,seed:row.seed,kind:row.poster?'poster':'illustration',label:row.title || pictureSourceLabel(row),valid,
            useOriginalStyle:true,artistString:row.requestStyle?.artist,imageProtocol:row.imageProtocol,
            imageModel:row.model,naiModel:row.naiFormat ?? row.naiModel,openaiReferenceMode:row.openaiCompatibilityMode,
            begin:()=>field('imageLibrary').close(),
            submit:async (revised,signal,keepSeed=false)=>{
                if (!valid()) throw Error('原聊天已切换，请重新选择。');
                if (row.poster) {
                    field('imageLibrary').close();
                    go('poster',row.poster.id);
                    return drawPoster(signal,row,revised);
                }
                const source=openHistorySource(row);
                return illustrate(signal,{previous:row,source,revision:revised,keepSeed});
            }});
    }
    function writeImageDetails(row,values,prompt) {
        const native = NATIVE_IMAGE_PROVIDERS[row.imageProtocol];
        const draw = row.draw ?? {};
        const method=row.styleTrace?.method ?? row.referenceUsage?.method;
        const methodLabel=({'nai-precise':'NAI 精确参考','openai-multipart':'OpenAI 图片文件上传','qwen-compatible-json':'Qwen 兼容图片 JSON','gemini-image-input':'Gemini 图片输入','grok-image-input':'Grok 图片输入','grok-compatible-json':'Grok 兼容图片 JSON','qwen-image-input':'Qwen 原生图片输入','seedream-image-input':'Seedream 图片输入','minimax-image-input':'MiniMax 图片输入','seedream-compatible-json':'Seedream 兼容图片 JSON','minimax-compatible-json':'MiniMax H3 兼容图片 JSON','text-only':'仅文字（未附画风原图）','comfy-text':'ComfyUI 画风文字','image-input':'图片输入'})[method] ?? method;
        const params = [['模型',row.model && modelLabel(row.model)], ['种子',row.seed],
            [row.artistString ? '画师串' : '画风',row.artistString?.name ?? row.styleName],
            ['画风使用方式',row.styleReferenceMode],
            ['提示词处理',({required:'服务端强制扩写',disabled:'关闭自动扩写'})[row.nativeOptions?.promptEnhancement ?? row.promptEnhancement]],
            ['兼容参数方式',({'edits':'GPT 图片文件','qwen-json':'Qwen JSON','grok-json':'Grok JSON','seedream-json':'Seedream JSON','minimax-json':'MiniMax H3 JSON'})[row.openaiCompatibilityMode]],
            ['服务端扩写后提示词',row.servicePrompt],
            ['原作资料',row.fandomSources?.map(item=>item.name+' '+item.url).join('\n')],
            ['回图尺寸',row.resultSize && row.resultSize.width+'×'+row.resultSize.height]];
        if (row.poster) params.unshift(['类型','角色海报'],['档案角色',row.poster.name]);
        if (native) params.push(['接口',native.label],['画幅比例',row.nativeOptions?.aspect],['分辨率',row.nativeOptions?.resolution],
            ['画质',row.nativeOptions?.quality],['请求尺寸',row.nativeOptions?.size],
            ...(row.imageProtocol==='gemini'?[['图片接口',row.nativeOptions?.transport ?? 'interactions']]:[]),
            ...(['seedream','minimax'].includes(row.imageProtocol)?[['水印',({default:'服务端默认',on:'开启',off:'关闭'})[row.nativeOptions?.watermark ?? 'default']]]:[]));
        else if (row.imageProtocol==='openai') params.push(['接口','OpenAI 兼容'],['请求画幅',row.otherSize],
            ['请求回图格式',row.otherReply==='b64_json' ? 'Base64' : '服务商默认']);
        else if (row.imageProtocol==='comfy') params.push(['接口','ComfyUI'],
            ['提示词格式',row.comfyPromptMode==='prose' ? '自然语言' : '标签']);
        else if (row.model) params.push(['接口','NovelAI'],['请求尺寸',draw.width && draw.width+'×'+draw.height],
            ['采样器',SAMPLERS[draw.sampler] ?? draw.sampler],['步数',draw.steps],['引导强度',draw.scale],
            ['CFG Rescale',draw.rescale],['自动质量标签',draw.quality==null ? null : draw.quality?'开启':'关闭']);
        if(row.styleTrace)params.push(['本次编译画风',({default:'默认画风',reference:'参考画风',artist:'画师串'})[row.styleTrace.mode] || row.styleTrace.mode],
            ['画风名称',row.styleTrace.name],['本轮要求画风原图',row.styleTrace.requestedImage?'是':'否'],
            ['客户端请求附画风原图',row.styleTrace.attachedImage?'是':'否'],['请求内参考图数量',row.styleTrace.imageCount],
            ['附图方式',methodLabel],
            ['画风链路核对范围','仅客户端请求，不代表服务端已使用或画风相似度达标']);
        if(row.referenceUsage)params.push(...(!row.styleTrace ? [['本次请求附画风原图',row.referenceUsage.style?'是':'否']] : []),['人物参考图数量',row.referenceUsage.characters ?? 0],
            ...(!row.styleTrace ? [['附图方式',methodLabel]] : []));
        if (row.recipeComparison) params.push(['出图方式','原镜头 · 当前参数对照']);
        if (row.identityImages?.length) params.push([row.naiReference?'NAI 精确角色参考':'人物参考图',row.identityImages.join('、')]);
        if (row.naiReference) params.push(['精确参考强度',row.model===MODELS[1]?row.naiReference.strength5:row.naiReference.strength45]);
        if (row.naiReference && row.model===MODELS[0]) params.push(['精确参考保真度',row.naiReference.fidelity45]);
        const positions=row.promptReview?.layout;
        if(positions?.version===1&&Array.isArray(positions.rows)){
            const values=positions.rows.map((r,i)=>'人物 '+(i+1)+'　'+Math.round(100*r.x)+'% / '+Math.round(100*r.y)+'%');
            params.push(['人物站位',positions.enabled?(positions.mode==='manual'?'手动':'按方案')+' · 横向 / 纵向':'模型安排']);
            if(positions.enabled)params.push(['发送顺序',values.join('　')]);
        }
        if (row.requestPlan?.shot) params.push(...Object.entries(SHOT_FIELDS).map(([key,label])=>[label,row.requestPlan.shot[key]]));
        if (row.regionEdit) params.push(['局部修图模型',row.editModel],['修改要求',row.regionEdit.instruction],['改动强度',row.regionEdit.strength]);
        if (row.vibeReferences) params.push(['氛围参考数量',row.vibeReferences.ids?.length],
            ['氛围参考强度',row.vibeReferences.strengths?.join(' / ')],['氛围信息提取度',row.vibeReferences.informationExtracted?.join(' / ')]);
        values.replaceChildren(...params.filter(([,value])=>value!=null && value!=='').flatMap(([label,value])=>{
            const name=document.createElement('dt'), cell=document.createElement('dd');
            name.textContent=label; cell.textContent=String(value);
            return [name,cell];
        }));
        if (!row.plan) {
            prompt.textContent='这张插画由旧版生成，当时没有保存实际生图请求。';
            return;
        }
        const prompts = ['正面提示词',row.plan.base,'负面提示词',row.plan.negative || '—'];
        for (const [i,role] of (row.plan.characters ?? []).entries()) {
            prompts.push('人物 '+(i+1),role.positive,'人物负面提示词',role.negative || '—');
        }
        prompt.textContent=prompts.join('\n');
    }
    const snippets=new WeakMap();
    let lastFloors,floorsReady;
    async function refresh(reset = false) {
        if (!dialog?.open) return;
        schedulePreparation();
        if(field('archiveStatus')){field('archiveStatus').hidden=true;field('archiveStatus').textContent='';}
        syncFandom(reset);
        void groups.sync(reset);
        const latestRequest = ++refreshVersion, select = field('floor');
        const ctx=context(),chat = ctx.chat || [], prior = reset ? 'latest' : (select.value || 'latest');
        const rules=replyReader.config(ctx),policy=replyReader.policyKey(rules);
        let misses=0;
        const items=[['latest','最新 AI 回复']];
        for(let i=chat.length-1;i>=0;i--){
            const m=chat[i];
            if(!m||typeof m!=='object'||m.is_user||m.is_system||m.extra?.isSmallSys)continue;
            const raw=String(m.mes??'');
            let row=snippets.get(m);
            if(!row||row.raw!==raw||row.policy!==policy){
                if(++misses%40===0){
                    await new Promise(resolve=>host.setTimeout(resolve,0));
                    if(latestRequest!==refreshVersion||!dialog?.open||context().chat!==chat)return;
                }
                const body=replyReader.read(raw,rules).narrative;
                row={raw,policy,label:body?body.replace(/\s+/g,' ').slice(0,42):''};
                snippets.set(m,row);
            }
            if(row.label)items.push([String(i),'#'+i+' · '+row.label]);
        }
        const comic=field('comicFloor');
        if(!lastFloors || lastFloors.length!==items.length ||
           items.some(([v,t],i)=>lastFloors[i][0]!==v||lastFloors[i][1]!==t)){
            for(const el of [select,comic]){
                const fragment=document.createDocumentFragment();
                for(const [value,label] of items)fragment.append(new Option(label,value));
                el.replaceChildren(fragment);
            }
            lastFloors=items;
        }
        select.value=prior;
        if(select.selectedIndex<0)select.value='latest';
        field('comicFloor').value=select.value;
        const manual = text('mode') === 'manual';
        field('floorGroup').hidden = manual;
        field('focusGroup').hidden = manual;
        field('plan').hidden = manual;
        field('passageActions').hidden = manual;
        let source;
        paintPreview(null); rows = [];
        try {
            const floor = selectedFloor();
            if (!sameFloor(floor,pickedPassage)) pickedPassage = null;
            if (passagePicker.source && !sameFloor(floor,passagePicker.source)) closePassagePicker();
            source = selectedSource();
            showSource(source);
            if (activePage === 'comic') void comicView.refresh();
        } catch(error) {
            if (activePage === 'comic') void comicView.refresh();
            closePassagePicker();
            field('passageActions').hidden = true;
            syncRecovery();
            field('excerpt').textContent = error.message;
            return;
        }
        let saved = [];
        try { saved = await pictures.list({...source,scope:archiveScope(context()),cardKey:fandomCardKey(context())}); }
        catch { if (!job && latestRequest === refreshVersion) setStatus('本机图库暂不可用，仍可下载生成的原图。','warning'); }
        if (latestRequest !== refreshVersion || !dialog.open || !isSelectedFloor(source)) return;
        rows = [...(temporaryPictures.get(source.key) || []).filter(row => row.text === source.text && row.scope===archiveScope(context()) && (!row.cardKey || row.cardKey===fandomCardKey(context())) && (!row.replyRevision||row.replyRevision===source.replyRevision)), ...saved].slice(0,30);
        paintPreview(rows[0]);
        if (detail && field('imageLibrary').open) inspect(detail);
    }
    function syncTaskSource() {
        const chosen=text('taskSourceKind');
        if(['draw','comic','poster'].includes(chosen))lastCreationKind=chosen;
        field('workBriefBox').hidden=lastCreationKind!=='draw';
        field('workAdd').textContent='将本次'+({draw:'插画',comic:'漫画',poster:'海报'}[lastCreationKind] || '插画')+'加入清单';
    }
    function go(page, posterId, origin, anchor) {
        if(!Object.hasOwn(STUDIO_PAGES,page))page='draw';
        try{dialog.avsJourney?.leave(activePage,page);}catch(e){console.warn('AVS 导航历史不可用',e);navigation?.reset();}
        mobile?.navigate(page,anchor);
        dialog.dataset.activePage=page;
        if(page!==activePage&&!job)field('status').textContent='';
        const enteringComic = page === 'comic' && activePage !== 'comic';
        activePage = page;
        const group=studioPageGroup(page);
        if(group==='create')lastCreationPage=page;
        if(['draw','comic','poster'].includes(page))lastCreationKind=page;
        if(page==='prompts')lastCreationKind='draw';
        if (page==='comic' && text('mode')==='manual') { field('mode').value='scene'; void refresh(); }
        for(const element of dialog.querySelectorAll('section[data-page]')){
            const selected=element.dataset.page===page;
            if(element.hidden===selected)element.hidden=!selected;
            element.style.setProperty('display',selected?'grid':'none','important');
        }
        for (const button of dialog.querySelectorAll('[data-avs-tab]')) button.setAttribute('aria-pressed', String(button.dataset.avsGroup ? button.dataset.avsGroup===group : button.dataset.avsTab===page));
        const scroll = field('scroll'); scroll.scrollTop = 0;
        field('creationNav').hidden=group!=='create';
        field('creationContext').hidden=!['draw','comic','poster','prompts'].includes(page);
        // The previous selection is not evidence for the new page.
        const status=field('archiveStatus');
        if(page!==status.dataset.forPage)status.textContent='';
        status.hidden=!status.textContent;
        field('artistManage').hidden=false;
        field('taskSourceKind').value=lastCreationKind;syncTaskSource();
        if(typeof syncGenerationCategoryUI==='function')syncGenerationCategoryUI();
        if (page !== 'draw') closePassagePicker();
        else if(typeof comicPicker!=='undefined')comicPicker.close();
        field('make').hidden=page!=='draw';
        syncRecovery();
        if (page === 'tasks') {queueView?.refresh();void illustrationStore.render();void recent.tasks();}
        if (page === 'gallery') void recent.recent();
        if (page === 'comic') void comicView.refresh(enteringComic);
        const openingPoster=page==='poster'?refreshPoster(posterId,origin):undefined;
        if (page !== 'gallery') {
            if (field('imageLibrary').open) field('imageLibrary').close();
            comicHistory.close();
        }
        schedulePreparation();
        dialog.avsJourney?.enter(page,posterId||origin,openingPoster,lastCreationPage);
        if(page==='styles'&&mobile)field('styleBack').textContent='使用当前画风并返回';
        return openingPoster;
    }

    const fandomSetup = () => settings().fandomByCard?.[fandomCardKey(context())];
    const fandomWorkFields = type => {
        const toggle = dialog.querySelector('[data-fandom-type="'+type+'"]');
        const form = dialog.querySelector('[data-fandom-work="'+type+'"]');
        return {toggle,form,inputs:[...form.querySelectorAll('[data-fandom-value]')]};
    };
    function fandomStatus(message = '') {
        for (const key of ['fandomStatus','comicFandomStatus','fandomConnectionStatus']) {
            field(key).textContent = message;
            field(key).hidden = !message;
        }
    }
    function showFandomSetup(config) {
        const enabled = config === true || config?.enabled === true;
        field('fandomEnabled').checked = enabled;
        field('fandomWorks').hidden = !enabled;
        for (const type of Object.keys(FANDOM_WORK_TYPES)) {
            const {toggle,form,inputs} = fandomWorkFields(type), work = config?.works?.[type];
            toggle.checked = work?.selected === true;
            form.hidden = !toggle.checked;
            for (const input of inputs) input.value = work?.[input.dataset.fandomValue] ?? '';
        }
        const {issue} = configuredFandomWorks(config);
        fandomStatus(issue ? issue + ' 填好前按本卡出图。' : '');
    }
    function syncFandom(reset = false) {
        const card = fandomCardKey(context());
        if (!reset && fandomFormCard===card) return;
        fandomFormCard = card;
        showFandomSetup(fandomSetup());
    }
    function saveFandom() {
        const card = fandomCardKey(context());
        if (!card || fandomFormCard!==card) return syncFandom(true);
        const works = Object.fromEntries(Object.keys(FANDOM_WORK_TYPES).map(type=>{
            const {toggle,inputs} = fandomWorkFields(type);
            return [type,{selected:toggle.checked,...Object.fromEntries(inputs.map(input=>
                [input.dataset.fandomValue,input.value.trim()]))}];
        }));
        const config = {enabled:checked('fandomEnabled'),works};
        (settings().fandomByCard ??= {})[card] = config;
        save();
        showFandomSetup(config);
    }
    const readBindings = scope => settings().identityBindings?.[scope] ?? {};
    const imageKey = (scope, id) => JSON.stringify([scope,id]);
    const naiRefInputs = {strength45:'naiStrength45', fidelity45:'naiFidelity45', strength5:'naiStrength5'};
    function readNaiReference() {
        return {enabled:checked('naiReferenceEnabled'),...Object.fromEntries(Object.entries(naiRefInputs)
            .map(([key,input]) => [key,text(input) || NAI_REFERENCE_DEFAULTS[key]]))};
    }
    async function identityImages(plan, connection, scope, signal, styleReference) {
        const limit = identityImageLimit(connection,plan.characters.length,!!styleReference);
        if (!limit) return [];
        const chosen = plan.characters.map((role,index) => ({role,index})).filter(({role}) => role.imageToken).slice(0,limit);
        return Promise.all(chosen.map(async ({role,index}) => {
            const current = readBindings(scope)[role.archiveId];
            const image = await pictures.getIdentityImage(imageKey(scope,role.archiveId));
            if (current?.type !== 'fan' || current.imageToken !== role.imageToken || image?.token !== role.imageToken) {
                throw Error('「' + role.label + '」的人物参考图已变更，请重新提取草稿，或在人物分栏取消发送参考图。');
            }
            signal.throwIfAborted();
            const reference = {subject:index+1, name:role.label, image};
            if (connection.imageProtocol === 'nai') {
                stage('准备 NAI 精确角色参考');
                const v5 = (knownNaiModel(connection.imageModel) ?? connection.naiModel)===MODELS[1];
                if (lastNaiPortrait?.token !== image.token || lastNaiPortrait.v5 !== v5) {
                    lastNaiPortrait = {token:image.token,v5,data:await prepareNaiPortrait(host,image.blob,v5)};
                }
                reference.naiData = lastNaiPortrait.data;
            }
            return reference;
        }));
    }
    function addShotControl(container,label,key,value,options) {
        const wrapper = document.createElement('label');
        wrapper.textContent = label;
        const input = document.createElement(options ? 'select' : 'input');
        input.dataset.shotValue = key;
        input.dataset.lock = '';
        input.disabled = !!job;
        if (options) input.replaceChildren(...Object.entries(options).map(([id,title]) => new Option(title,id)));
        else input.maxLength = SHOT_ROLE_LIMITS[key] ?? 280;
        input.value = value ?? '';
        wrapper.append(input);
        container.append(wrapper);
    }
    function showShot(plan) {
        const box = field('shotDetails'), fields = field('shotFields'), actions = field('shotActions');
        box.hidden = !plan.shot;
        fields.replaceChildren(); actions.replaceChildren();
        field('positiveLabel').textContent = plan.shot ? '场景与人数' : '正面提示词';
        if (!plan.shot) return;
        for (const [key,label] of Object.entries(SHOT_FIELDS)) addShotControl(fields,label,key,plan.shot[key]);
        const names = Object.fromEntries(plan.characters.map((role,index) =>
            [role.id, role.label ? '人物 ' + (index+1) + ' · ' + role.label : '人物 ' + (index+1)]));
        for (const [index,relation] of (plan.interactions ?? []).entries()) {
            const row = document.createElement('fieldset'), title = document.createElement('legend');
            row.className = 'studio-card studio-grid';
            title.textContent = '互动 ' + (index+1);
            row.append(title);
            addShotControl(row,'发起者','actor',relation.actor,names);
            addShotControl(row,'对象','target',relation.target,{'':'无指定对象',...names});
            addShotControl(row,'道具当前所在','holder',relation.holder,{'':'未明确',scene:'场景中',...names});
            for (const [key,label] of Object.entries(SHOT_ACTION_FIELDS)) addShotControl(row,label,key,relation[key]);
            const remove = document.createElement('button');
            remove.type = 'button'; remove.textContent = '移除这条互动'; remove.dataset.lock = ''; remove.disabled = !!job;
            remove.onclick = () => row.remove();
            row.append(remove);
            actions.append(row);
        }
    }
    const shotInputs = container => Object.fromEntries(Array.from(container.querySelectorAll('[data-shot-value]'),
        input => [input.dataset.shotValue,input.value.trim()]));

    function addRole(role = {}) {
        const count = field('roles').children.length, limit = currentProtocol() === 'nai' && selectedNaiModel() === MODELS[0] ? 6 : 22;
        if (count >= limit) throw Error('当前模型最多支持 ' + limit + ' 个独立人物提示词。');
        const card = document.createElement('fieldset');
        card.className = 'studio-role studio-stack';
        card.innerHTML = `<legend>人物提示词</legend><label>人物正面词<textarea rows="2" data-role="positive" data-lock></textarea></label>
            <label>人物负面词<textarea rows="2" data-role="negative" data-lock></textarea></label>
            <button type="button" data-lock>移除此人物</button>`;
        for (const key of ['positive','negative']) card.querySelector('[data-role="'+key+'"]').value = role[key] || '';
        if (role.label) card.querySelector('legend').textContent = role.label + ' · 原作身份已绑定';
        if (role.identity?.imageToken) {
            const label = document.createElement('label'), check = document.createElement('input');
            label.className = 'studio-check';
            check.type = 'checkbox'; check.checked = role.useReferenceImage; check.dataset.lock = ''; check.dataset.role = 'image';
            label.append(check,'发送人物参考图（支持的线路）');
            card.append(label);
        }
        if (role.id) {
            const details = document.createElement('details'), summary = document.createElement('summary');
            details.className = 'studio-card studio-stack';
            summary.textContent = '站位、穿搭和动作';
            details.append(summary);
            addShotControl(details,'左右位置','side',role.side,SHOT_SIDES);
            addShotControl(details,'前后景','depth',role.depth,SHOT_DEPTHS);
            for (const [key,label] of Object.entries(SHOT_ROLE_FIELDS)) addShotControl(details,label,key,role[key]);
            card.prepend(details);
        }
        roleBindings.set(card,role);
        card.querySelector('button').onclick = () => {
            card.remove();
            for (const row of field('shotActions').children) {
                const values = shotInputs(row);
                if (values.actor === role.id || values.target === role.id || values.holder === role.id) row.hidden = true;
            }
        };
        field('roles').append(card);
        if (job) for (const node of card.querySelectorAll('[data-lock]')) node.disabled = true;
    }
    function setDraft(plan, source = null, applyStyle = true, savedStyle, savedReference) {
        originalDraft=undefined;draftSceneStructure=undefined;draftSceneStructureKey=undefined;draftNaiOrder=undefined;
        draftAnchor = source;
        draftStyle = savedStyle ? structuredClone(savedStyle) : undefined;
        draftReference = savedReference && (savedReference.history || savedStyle?.reference) ? structuredClone(savedReference) : undefined;
        if(savedStyle?.reference && !draftReference) {
            const {enabled,...options}=savedStyle.naiStyleReference ?? {};
            draftReference={referenceSettings:{sendOriginal:!!savedStyle.imageId && wantsStyleImage({imageProtocol:currentProtocol()},savedStyle),
                naiStyleReference:{...readNaiStyleOptions(),...options}}};
        }
        draftUserDirected = plan.userDirected === true;
        draftNaiOrder=plan.naiOrder;
        field('positive').value = plan.base;
        field('negative').value = plan.negative || '';
        field('roles').replaceChildren();
        for (const role of plan.characters) addRole(role);
        showShot(plan);
        draftSceneStructureKey=scenePlanKey(getDraft());
        originalDraft=plan;
        draftSceneStructure=plan.sceneStructure ? structuredClone(plan.sceneStructure) : undefined;
        field('sceneStructureBox').hidden=!draftSceneStructure;
        field('sceneStructureSummary').textContent=sceneStructureSummary(plan);
        field('sceneStructureNote').textContent='这些关系随本次草稿保存。手动改变画面或动作后，旧自动关系会停用，以你当前填写的内容为准。';
        field('applyStyle').checked = applyStyle;
        const confirmed = plan.characters.filter(role => role.label).map(role => role.label);
        field('draftIdentities').hidden = !confirmed.length;
        field('draftIdentities').textContent = confirmed.length ? '已匹配原作身份 · ' + confirmed.join('、') : '';
        field('draftSource').textContent = source ? '草稿来源 · ' + floorLabel(source.index)
            + (source.passage ? ' · 指定片段' : '') + (plan.sourceQuote ? ' · ' + plan.sourceQuote.slice(0,100) : '') : '可直接填写，或从所选 AI 楼层提取再编辑。';
        syncArtistChoice();
    }
    function getDraft() {
        const characters = Array.from(field('roles').children, card => {
            const role = roleBindings.get(card);
            return {positive:card.querySelector('[data-role="positive"]').value.trim(),
                negative:card.querySelector('[data-role="negative"]').value.trim(),
                archiveId:role?.archiveId, label:role?.label, id:role?.id, ...shotInputs(card),
                ...(role?.naiOrder&&{naiOrder:role.naiOrder}),...(role?.naiFrame&&{naiFrame:role.naiFrame}),...(role?.naiLook&&{naiLook:role.naiLook}),...(role?.naiMotion&&{naiMotion:role.naiMotion}),
                drawIdentity:role?.drawIdentity, appearanceChanged:role?.appearanceChanged,
                identity:role?.identity,identityBase:role?.identityBase,fandomSource:role?.fandomSource,
                imageToken:card.querySelector('[data-role="image"]')?.checked ? role?.identity?.imageToken : undefined};
        }).filter(role => role.positive || role.negative);
        if (characters.some(role => !role.positive)) throw Error('有人物分栏只填了负面词，请补上人物正面词。');
        const draft = {base:text('positive'),negative:text('negative'),characters,...(draftUserDirected && {userDirected:true}),...(draftNaiOrder&&{naiOrder:draftNaiOrder})};
        if (field('shotDetails').hidden) return draft;
        const ids = new Set(characters.map(role => role.id).filter(Boolean));
        let number = 1;
        for (const role of characters) {
            if (role.id) continue;
            while (ids.has('p' + number)) number++;
            role.id = 'p' + number;
            ids.add(role.id);
        }
        const shot = shotInputs(field('shotFields'));
        const interactions = Array.from(field('shotActions').children).filter(row => !row.hidden).map(shotInputs);
        const current={...draft,...normalizeShot({shot,interactions,characters},characters)};
        if(originalDraft&&scenePlanKey(current)===draftSceneStructureKey&&settings().avsMode!=='classic'&&currentProtocol()==='comfy'){
            return {...originalDraft,...current,characters:characters.map((role,i)=>({...originalDraft.characters[i],...role}))};
        }
        if(draftSceneStructure && scenePlanKey(current)===draftSceneStructureKey) return {...current,sceneStructure:structuredClone(draftSceneStructure)};
        if(draftSceneStructure)field('sceneStructureNote').textContent='你已修改画面或动作，旧自动关系已停用；本轮按当前填写的内容生成。重新提取草稿可更新关系。';
        return current;
    }
    const chosenArtStyle = (kind,connection) => (kind==='illustration'?borrowedStyle.select(connection):null) ?? (draftReference?.history ? (checked('applyStyle') ? draftStyle ?? null : null) : activeArtistStyle() ??
        (checked('applyStyle') ? (draftStyle?.artist ? drawingStyle() : draftStyle ?? drawingStyle()) : null));
    const selectedDrawingStyle = (kind,connection) => (kind&&connection?borrowedStyle.select(connection,kind):null) ?? activeArtistStyle() ?? (currentProtocol()==='nai'?null:checked('applyStyle') ? drawingStyle() : null);
    async function copyPrompt(signal) {
        const connection=readConnections(),choice=chosenArtStyle('illustration',connection);
        if(!choice?.borrowedFrom)applyDraftReference(connection,choice);
        const scope=archiveScope(context());
        const draft=scopeFandom(getDraft(),configuredFandomWorks(fandomSetup()).works);
        await prepareArtist(connection,signal,choice);
        signal.throwIfAborted();
        if (disposed || scope!==archiveScope(context())) throw Error('角色聊天已切换，请重新复制。');
        const style = connection.artistString ?
            {name:connection.artistString.name,artist:connection.artistString} : choice;
        const protocol = connection.imageProtocol;
        const naiBody=protocol==='nai' ? makeImageBody(connection,draft,style,readDraw()) : null;
        const compiled=protocol==='comfy' ? makeImageRequest(connection,draft,style,readDraw()).comfy : naiBody ?
            {base:naiBody.input,negative:naiBody.parameters.negative_prompt,
                characters:naiBody.parameters.characterPrompts.map(role=>({positive:role.prompt,negative:role.uc}))} :
            compileImagePrompt(protocol,draft,style);
        const value = protocol==='nai' ? JSON.stringify(compiled,null,2) :
            protocol==='comfy' ? [compiled.positive,compiled.negative && '负面词\n'+compiled.negative].filter(Boolean).join('\n\n') : compiled.base;
        if (host.navigator.clipboard?.writeText) await host.navigator.clipboard.writeText(value);
        else {
            const box = document.createElement('textarea');
            box.value = value; dialog.append(box); box.select();
            try { if (!document.execCommand('copy')) throw Error('浏览器未授予复制权限。'); }
            finally { box.remove(); }
        }
        setStatus('已复制实际生图提示词。');
    }
    function loadHistory() {
        if (!detail?.plan) return;
        if(detail.imageProtocol==='nai'||detail.imageProvider==='official')throw Error('旧版 NovelAI 图片仅供查看。');
        const source = openHistorySource(detail);
        const {model, plan, draw, seed} = detail;
        const historicalPlan=historyArtistPlan(detail);
        if(typeof generationCategories!=='undefined' && generationCategories) {
            captureCurrentCategory();
            const target=generationCategory({imageProtocol:detail.imageProtocol || 'nai',imageProvider:detail.imageProvider || 'official',imageModel:model});
            restoreGenerationCategory(selectGenerationCategory(generationCategories,target,defaults,target==='nai'?{naiService:detail.imageProvider==='other'?'relay':'official'}:{}));
        }
        field('imageProvider').value = detail.imageProvider || 'official';
        if(detail.imageProtocol==='comfy' || detail.imageProvider==='comfy') {
            if(!detail.comfyWorkflow)throw Error('这张历史图片缺少原工作流，无法载入编辑。');
            settings().comfyWorkflow=structuredClone(detail.comfyWorkflow);
            settings().comfyPromptMode=detail.comfyPromptMode || 'tags';
            settings().activeComfyProfile='';
            field('comfyPromptMode').value=settings().comfyPromptMode;
            showComfyWorkflow(settings().comfyWorkflow);save();comfyProfiles?.refresh();
        }
        if (detail.imageProvider === 'other') {
            const protocol = detail.imageProtocol || 'openai';
            field('otherProtocol').value = protocol;
            if (nativeProtocols.includes(protocol)) {
                field(protocol + 'Model').value = model;
                syncImageFields();
                field(protocol + 'Aspect').value = detail.nativeOptions?.aspect ?? defaults[protocol + 'Aspect'];
                field(protocol + 'Resolution').value = detail.nativeOptions?.resolution ?? defaults[protocol + 'Resolution'];
                if (protocol === 'grok') field('grokQuality').value = detail.nativeOptions?.quality ?? 'auto';
                if (protocol==='seedream' || protocol==='minimax') field(protocol+'Watermark').value=detail.nativeOptions?.watermark ?? 'default';
            } else {
                field('otherModel').value = model;
                field('otherSize').value = detail.otherSize || 'auto';
                if (!isGptImageModel(model)) field('otherReply').value = detail.otherReply || defaults.otherReply;
            }
        }
        if(detail.imageProtocol==='gemini')field('geminiTransport').value=detail.nativeOptions?.transport ?? 'interactions';
        field('naiModel').value = knownNaiModel(detail.naiModel) ?? knownNaiModel(model) ?? MODELS[0];
        if ((detail.imageProtocol || 'nai') === 'nai') {
            field('naiReferenceEnabled').checked = !!detail.naiReference?.enabled;
            for (const [key,input] of Object.entries(naiRefInputs)) field(input).value = detail.naiReference?.[key] ?? NAI_REFERENCE_DEFAULTS[key];
        }
        if((detail.imageProtocol || 'nai')==='nai') {
            settings().naiAdjustment=normalizeNaiAdjustment(detail.naiAdjustment) ?? {version:1,mode:'manual'};
            lastNaiParameterDecision=detail.naiParameterDecision;
            if(typeof storeNaiAdvanced==='function')storeNaiAdvanced(detail.naiAdvanced ?? {});
        }
        setDraw({...draw, seed, count:1}); saveDraw();
        syncImageFields();
        const editable = detail.requestPlan ? {...detail.requestPlan,
            characters:detail.requestPlan.characters.map(role => ({...role,
                identity:role.imageToken ? {...role.identity,imageToken:role.imageToken} : role.identity,useReferenceImage:!!role.imageToken}))} : historicalPlan;
        const referenceState=historyDraftReference(detail);
        if ((detail.imageProtocol || 'nai')==='nai' && referenceState?.referenceSettings) {
            setNaiStyleOptions(referenceState.referenceSettings.naiStyleReference,referenceState.referenceSettings.sendOriginal);
        }
        if(referenceState?.referenceSettings)field('sendStyleOriginal').checked=referenceState.referenceSettings.sendOriginal;
        setDraft(editable,source.index === null ? null : source,!!detail.requestStyle,detail.requestStyle,{...referenceState,history:true});
        go('prompts');
        setStatus('已载入当时的提示词、参数与种子。'+(referenceState?.inferred ? '此旧图未完整记录原图设置，已依据旧记录恢复开关；缺失强度采用当前值，可在画风中调整。' : ''));
    }
    async function removeHistory() {
        await manageImageHistory(async record=>{
            if (!await feedback.confirm('删除这张插画及其出图记录？',{title:'删除插画',accept:'删除',danger:true})) return;
            const temporary = temporaryPictures.get(record.source) ?? [];
            if (temporary.some(row=>row.id===record.id)) {
                temporaryPictures.set(record.source,temporary.filter(row=>row.id!==record.id));
            } else await pictures.drop(record.id);
        });
    }
    async function manageImageHistory(update) {
        if (!detail?.id || historyManaging) return;
        historyManaging=true;
        const record=detail;
        try {
            await update(record);
            await loadImageHistory(record.id);
            await refresh();
        } catch(error) {
            if (field('imageLibrary').open) field('historyLabel').textContent=error.message;
        } finally { historyManaging=false; }
    }
    async function raster(file,maxSide=1536) {
        const url = URL.createObjectURL(file);
        try {
            const img = new Image(); img.src = url; await img.decode();
            const scale = Math.min(1, maxSide / Math.max(img.naturalWidth,img.naturalHeight));
            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1,Math.round(img.naturalWidth * scale));
            canvas.height = Math.max(1,Math.round(img.naturalHeight * scale));
            const draw = canvas.getContext('2d'); draw.fillStyle = 'white';
            draw.fillRect(0,0,canvas.width,canvas.height); draw.drawImage(img,0,0,canvas.width,canvas.height);
            return canvas.toDataURL('image/png');
        } finally { URL.revokeObjectURL(url); }
    }
    function showRequestPreview() {
        field('requestPreview').textContent = requestLog[text('requestStage')] || '还没有发送这一步的请求。';
    }
    function showTaskPreset() {
        field('taskPresetText').value = taskPresetText(settings().taskPresets,text('taskPreset'));
    }
    function syncRecovery() {
        const button=field('retryDrawing');
        button.hidden = !recovery || (recovery.reviewOnly && !['draw','prompts'].includes(activePage)) || !recovery.valid();
        if (!button.hidden) button.textContent = recovery.label;
        button.title=recovery?.originalModel ? '保留失败任务当时的模型和参数：'+modelLabel(recovery.originalModel)+'。如需使用当前连接设置，请从提示词页生成。' : '';
    }
    async function recoverPhase(signal,{attempt,retry,valid,label,originalModel}) {
        recovery=undefined;
        syncRecovery();
        try { return await attempt(); }
        catch(error) {
            if (error.code!=='AVS_TEXT_STOPPED' && !error.illustrationPaused && !disposed && valid() && (!signal.aborted || error.comfyTask || error.comfySubmissionUnknown)) {
                recovery={valid,submissionUnknown:!!error.comfySubmissionUnknown,
                    originalModel:error.comfyTask || error.comfySubmissionUnknown ? undefined : originalModel,
                    label:error.comfyTask ? '取回原 ComfyUI 任务' : error.comfySubmissionUnknown ? '检查队列后重新提交' : label,
                    retry:nextSignal=>retry(nextSignal,error.comfyTask)};
                syncRecovery();
            }
            throw error;
        }
    }
    function lock(value) {
        for (const element of dialog.querySelectorAll('[data-lock]')) element.disabled = value;
        groups.lock(value);
        if (!value && passagePicker.source) passagePicker.refresh();
        if (!value && typeof comicPicker!=='undefined' && comicPicker.source) comicPicker.refresh();
        field('cancel').hidden = !value;
        if (!value) {
            field('comfyDelete').disabled = !settings().comfyWorkflow;
            field('styleRemove').disabled = !activeStyle();
            field('styleUpdate').disabled = !activeStyle();
            field('styleReanalyze').disabled = !activeStyle()?.imageId;
            syncArtistEditorButtons();
            field('quality').disabled=!!chosenArtStyle()?.artist;
            if(typeof syncNaiAdjustmentUI==='function')syncNaiAdjustmentUI();
            if(typeof comfyParameters!=='undefined')comfyParameters?.refresh();
            field('presetDelete').disabled = builtInPresets.some(preset => preset.id === text('drawPreset'));
            if(typeof syncNaiAdjustmentUI==='function')syncNaiAdjustmentUI();
            syncPosterControls();
            describeRecipe();
            comicView.availability();
            syncRecovery();
        }
    }
    async function run(action, rethrow=false, parentSignal, fromQueue=false) {
        if (storageView?.busy) { if(rethrow) throw Error('正在迁移或清理，请等待完成。');return; }
        if (job) { if (rethrow) throw Error('已有任务正在运行，请等待它完成。'); return; }
        const resumeQueue=workQueue && !fromQueue && !workQueue.state().paused;
        if (resumeQueue) workQueue.pause();
        job = new AbortController();
        const controller=job, cancelParent=()=>controller.abort(parentSignal?.reason);
        if (parentSignal?.aborted) cancelParent();
        else parentSignal?.addEventListener('abort',cancelParent,{once:true});
        lock(true);
        setStatus('');
        try {
            stage('读取设置');
            job.signal.throwIfAborted();
            return await action(job.signal);
        } catch(error) {
            if (!disposed) {
                if(error.code==='PROMPT_REVIEW_CANCELLED')setStatus(error.message,'info');
                else if (error.code==='AVS_TEXT_STOPPED'||error.comfySubmissionUnknown) notify(error.message, 'warning');
                else if (job.signal.aborted) setStatus('已取消等待。此前已完成的图片保留。', 'warning');
                else notify(phase + '失败 · ' + error.message, 'error');
            }
            if (rethrow) throw error;
        } finally {
            parentSignal?.removeEventListener('abort',cancelParent);
            job = null;
            if (!disposed) {
                lock(false); field('progressBox').hidden = true;mobile?.stage("");
                styleProfiles?.refresh(); void styleProfiles?.syncCard(); comfyProfiles?.refresh();vibeView?.describe();
                if (resumeQueue) workQueue.resume();
            }
        }
    }
    async function rewriteSelected(target,fields,directions,signal) {
        const connection=readConnections({vision:true});
        if (!connection.visionKey || !connection.visionModel) throw Error('请在「设置」中填写视觉提示词 API 的模型与密钥。');
        if (target.useOriginalStyle) {
            connection.artistString=target.artistString;
            connection.imageProtocol=target.imageProtocol || connection.imageProtocol;
            connection.imageModel=target.imageModel;
            connection.naiModel=target.naiModel;
            connection.openaiReferenceMode=target.openaiReferenceMode;
            requireCreationArtist(connection,{artist:target.artistString});
        } else await prepareArtist(connection,signal);
        const valid=target.valid ?? (()=>true);
        stage('重写所选画面细节');
        return recoverPhase(signal,{
            attempt:()=>rewriteScene(connection,connection.visionKey,target.plan,fields,directions,signal),
            retry:async nextSignal=>target.submit(await rewriteSelected(target,fields,directions,nextSignal),nextSignal),
            valid,label:'重试重写提示词'
        });
    }
    async function analyze(file, signal) {
        const connection=readConnections();
        const scope=archiveScope(context()),valid=()=>scope===archiveScope(context());
        if(file.size>16*1024*1024)throw Error('请选择 16 MB 内的 PNG、JPEG 或 WebP 参考图。');
        const original=await referenceBlob(file);signal.throwIfAborted();
        const name=String(file.name || '参考图').replace(/\.[^.]+$/, '').slice(0,70) || '参考图画风';
        const canUsePixels=supportsStyleImage(connection) && (connection.imageProtocol!=='nai' || settings().sendNaiStyle!==false);
        const naiOptions=connection.imageProtocol==='nai'?{...readNaiStyleOptions(),enabled:settings().sendNaiStyle!==false}:undefined;
        const result=await analyzeReferenceUpload({original,connection,signal,raster,decodePixels:decodeReferencePixels,
            visualConnection:()=>readConnections({vision:true,task:'style'}),onStage:stage});
        signal.throwIfAborted();
        if(!valid() || disposed)throw Error('角色聊天已切换，请重新选择参考图。');
        const imageId=uniqueId();
        await pictures.putStyleImage(imageId,original);
        if(signal.aborted || !valid() || disposed) {
            await pictures.removeStyleImage(imageId).catch(()=>{});signal.throwIfAborted();
            throw Error('角色聊天已切换，请重新选择参考图。');
        }
        addStyle({name,...result.style,reference:true,imageId,sendOriginal:true,...(naiOptions?{naiStyleReference:naiOptions}:{})},false);
        if(!qualityTouched && !Object.hasOwn(settings().draw ?? {},'quality')) {
            field('quality').checked=true;saveDraw();
        }
        const attached=naiOptions?.enabled?' NAI 出图将附精确画风原图，可能额外消耗 Anlas。':canUsePixels?' 出图会同时发送参考原图。':'';
        notify(result.ready?'已由视觉模型看图提炼并保存画风。'+attached:
            '参考原图已保存，视觉画风提炼尚未完成。'+(result.style.visualAnalysis.status==='unconfigured'?'请配置视觉提示词 API 后重新提炼。':'详情见参考图片下方的分析状态。'),result.ready?'success':'warning');
    }
    async function referenceBlob(blob) {
        if (!blob || blob.size>16*1024*1024) throw Error('参考图不存在或超过 16 MB。');
        const bytes=new Uint8Array(await blob.slice(0,16).arrayBuffer());
        const png=[137,80,78,71,13,10,26,10];
        const type=bytes.length>=8 && png.every((value,index)=>bytes[index]===value) ? 'image/png' :
            bytes.length>=3 && bytes[0]===255 && bytes[1]===216 && bytes[2]===255 ? 'image/jpeg' :
            bytes.length>=12 && new TextDecoder('ascii').decode(bytes.subarray(0,4))==='RIFF' &&
                new TextDecoder('ascii').decode(bytes.subarray(8,12))==='WEBP' ? 'image/webp' : '';
        if (!type) throw Error('无法识别参考图，请上传 PNG、JPEG 或 WebP 原图。');
        return blob.type===type ? blob : new Blob([blob],{type});
    }
    async function decodeReferencePixels(bytes,mime) {
        const blob=new Blob([bytes],{type:mime});
        const url=URL.createObjectURL(blob);
        try {
            const image=new Image(); image.src=url; await image.decode();
            const width=image.naturalWidth,height=image.naturalHeight;
            if (!width || !height || width*height>16000000) throw Error('参考图像素超过隐写读取上限。');
            const canvas=document.createElement('canvas'); canvas.width=width; canvas.height=height;
            const context=canvas.getContext('2d',{willReadFrequently:true});
            if (!context) throw Error('无法创建图片元数据读取画布。');
            context.drawImage(image,0,0);
            return {width,height,data:context.getImageData(0,0,width,height).data};
        } finally {URL.revokeObjectURL(url);}
    }
    async function visualStyleFromSaved(signal) {
        const style=activeStyle(),connection=readConnections({vision:true,task:'style'});
        if(!style?.imageId)throw Error('当前画风没有保存原图，请重新上传。');
        if(!connection.visionModel || !connection.visionKey)throw Error('请先配置支持看图的视觉提示词 API。');
        stage('读取原图并提取绘画方式');
        const original=await referenceBlob(await pictures.getStyleImage(style.imageId));signal.throwIfAborted();
        const result=await analyzeReferenceUpload({original,connection,signal,raster,decodePixels:decodeReferencePixels,
            existingStyle:style,onStage:stage});
        signal.throwIfAborted();
        if(disposed || !dialog.open || activeStyle()?.id!==style.id)throw Error('当前参考画风已变化，请重新选择。');
        if(!result.ready)throw Error(result.note+' 原有画风与原图保留。');
        addStyle({name:style.name.slice(0,64)+' · 看图',...result.style,reference:true,imageId:style.imageId,
            sendOriginal:style.sendOriginal!==false,...(style.naiStyleReference?{naiStyleReference:style.naiStyleReference}:{})},false);
        setStatus('已看图提炼并启用视觉画风。原有版本保留，内嵌提示词仅作资料查看。');
    }

    async function styleImage(style,connection,signal) {
        if (style?.artist) return;
        if (style?.imageId || wantsStyleImage(connection,style)) stage('检查画风原图与生图连接');
        if(!style?.imageId) {
            if(wantsStyleImage(connection,style))throw Error('本轮要求发送画风原图，但原图记录已丢失。请重新上传或明确关闭原图参考。');
            return;
        }
        describeReferenceTransport(style,connection);
        const nai=connection.imageProtocol==='nai';
        const options=connection.referenceSettings?.naiStyleReference ?? style.naiStyleReference ?? readNaiStyleOptions();
        const enabled=wantsStyleImage(connection,style);
        const hasText=!!style.embeddedPrompt && style.metadataImageOnly!==true || STYLE_FIELDS.some(key=>style[key]) || !!style.positive || Object.values(style.techniques ?? {}).some(Boolean) || Object.values(style.signature ?? {}).some(Boolean);
        if (!supportsStyleImage(connection)) {
            if ((enabled || connection.referenceSettings?.sendOriginal) && nai && connection.imageProvider==='other' && !connection.naiReferenceRelay) {
                throw Error('当前 NAI 中转未确认能发送画风原图。若服务商明确支持原图精确参考，请在「设置 → 生图连接」勾选「此 NAI 中转明确支持原图精确参考」并保存；仅支持文字生图还不够。若不支持，请在「画风」明确关闭 NAI 原图参考，只用已提炼的文字画风。');
            }
            if (enabled || connection.referenceSettings?.sendOriginal) throw Error('所选线路未确认能发送画风原图。请在连接中选择对应原生图片协议，或按服务商说明确认兼容接口的参考图传输方式；也可明确关闭原图，只用文字画风。');
            if(!hasText)throw Error('这套画风只有原图。请启用原图参考，或先从原图提取文字画风后再使用文字模式。');
            return;
        }
        if(!hasText && !enabled) throw Error('这套画风只有原图。请启用原图参考，或先从原图提取文字画风后再使用文字模式。');
        if (!enabled) return;
        try {
            if (nai) {
                stage('准备 NAI 原图精确画风参考');
                const prepared=await naiStyleCache.prepare(style.imageId,{v5:(knownNaiModel(connection.imageModel) ?? connection.naiModel)===MODELS[1],fit:options.fit || 'contain'},signal);
                signal?.throwIfAborted();
                if(connection.referenceImageHash && !prepared.sourceHash) throw Error('当前浏览器无法核对历史原图，请重新选择原图后开始新任务。');
                if(connection.referenceImageHash && connection.referenceImageHash!==prepared.sourceHash) throw Error('历史记录使用的画风原图已被替换，请重新选择原图。');
                connection.preparedNaiStyleReference={...options,fit:options.fit || 'contain'};
                connection.preparedNaiStyleImageHash=prepared.sourceHash;
                return {...prepared,options:connection.preparedNaiStyleReference};
            }
            const saved=await pictures.getStyleImage(style.imageId);signal?.throwIfAborted();
            if(!saved)throw Error('保存的画风原图不存在。');
            const blob=await referenceBlob(saved);
            const sourceHash=await fingerprintReference(blob,host.crypto,connection.referenceImageHash,signal);
            connection.preparedStyleImageHash=sourceHash;
            const buffer=new Uint8Array(await blob.arrayBuffer());
            let binary='';for(let i=0;i<buffer.length;i+=32768)binary+=String.fromCharCode(...buffer.subarray(i,i+32768));
            return {image:{blob,type:blob.type,data:btoa(binary)},sourceHash};
        } catch(error) {
            signal?.throwIfAborted();field('referenceTransport').hidden=false;
            field('referenceTransport').textContent='原图未发送 · '+error.message;
            throw Error('画风原图未能读取或处理，本轮未发送生图请求。请重新上传，或明确关闭原图参考后只用文字画风。'+error.message);
        }
    }
    async function listModels(signal, kind = 'vision') {
        const modelField = kind + 'Model';
        const url = text(kind + 'Base'), key = text(kind + 'Key');
        const suffix = kind === 'vision' ? '/chat/completions' : IMAGE_PATHS[currentProtocol()];
        stage('等待接口返回模型列表');
        const models = await availableModels(url,key,signal,suffix);
        if (!models.length) {
            setStatus('接口返回空列表，可手填模型名。');
            return;
        }
        if (!dialog.open || disposed) return;
        field('progressBox').hidden = true;
        const model = await feedback.choose('选择' + (kind === 'vision' ? '视觉模型' : '生图模型') + ' · ' + models.length + ' 个',
            models,text(modelField));
        if (model === null || disposed || signal.aborted) return;
        field(modelField).value = model;
        const stored = settings();
        stored[kind + 'Base'] = url;
        stored[modelField] = model;
        if (kind === 'other') {
            stored.imageProvider = 'other';
            stored.otherProtocol = text('otherProtocol');
            stored.otherSize = text('otherSize');
            stored.otherReply = text('otherReply');
        }
        writeKey(kind,url,key);
        save();
        syncImageFields();
        setStatus('已使用模型：' + model);
    }
    async function compile(source, connection, signal, brief, style=selectedDrawingStyle(),planningDraw=readDraw()) {
        requireCreationArtist(connection,style);
        if (source.index === null) throw Error('请选择 AI 回复作为画面来源。');
        if (!connection.visionModel || !connection.visionKey) throw Error('请在「设置」中填写视觉模型与密钥。');
        await prepareArtist(connection,signal,style);
        stage('读取' + floorLabel(source.index) + '与角色资料');
        const found = await drawingLooks(source,connection,signal,brief);
        const looks=await chooseNames(found,{host,signal,source,brief,archiveEnabled:checked('useArchive'),valid:()=>matches(source),automatic:source.automatic===true});
        source.moment=momentReceipt(source,looks,checked('useArchive'));
        if(source.moment&&field('archiveStatus')&&['draw','prompts'].includes(activePage)&&matches(source)){
            const status=field('archiveStatus');
            status.dataset.forPage=activePage;status.textContent=momentLabel(source);status.hidden=false;
        }
        signal.throwIfAborted();
        if (!matches(source)) throw Error('原楼层已变更，请重新选择。');
        stage('等待视觉模型编译提示词');
        const plan = await planScene({...connection,recordScene:packet=>{
            source.scenePacket={...packet,looks:structuredClone(looks)};
        },visionValid:connection.visionValid,onVisionRetry:connection.onVisionRetry,planningDraw,referenceStyle:!!style?.reference,referenceDrawing:style},
            connection.visionKey,source,looks,signal,brief);
        if (!matches(source)) throw Error('原楼层已变更，请重新选择。');
        if(plan.skipIllustration)throw Object.assign(Error('此回复没有适合自动配图的新画面。'),{code:'PROMPT_REVIEW_CANCELLED'});
        return plan;
    }
    async function drawingLooks(source,connection,signal,brief) {
        const ctx = context();
        const reportPage=activePage;
        const reportArchive = result => {
            if (disposed || signal.aborted || activePage!==reportPage|| !matches(source)) return;
            const messages = {
                read:'已读取 '+result.count+' 位角色的外貌与穿搭',
                empty:'本轮没有匹配到可用的角色档案，继续按正文和角色卡绘制',
                unavailable:'未连接到已启用的角色档案参考，本轮未提交生图',
                disabled:'本轮未启用角色档案参考',
                timeout:'档案读取超时，本轮未提交生图',
                error:'档案读取失败，本轮未提交生图'
            };
            const status = field('archiveStatus');
            status.dataset.forPage=reportPage;
            status.textContent = '角色档案 · '+(messages[result.status] || '未获得可用资料');
            status.hidden = false;
        };
        const [canon,looks] = await Promise.all([readDrawingCanon(ctx,owner,source,signal),
            optionalLooks(profiles.external(ctx)??(checked('useArchive')?await profiles.read(ctx):null),source,{},checked('useArchive'),undefined,brief,reportArchive)]);
        if(checked('useArchive')&&archiveScope(ctx))await archive.enrich(looks,source,brief);
        source.cardCanon = canon;
        if (!matches(source)) throw Error('原楼层已变更，请重新选择。');
        signal.throwIfAborted();
        const {works,issue} = configuredFandomWorks(fandomSetup());
        const adapted = adaptedDrawingCard(canon);
        if (!works.length || adapted) {
            fandomStatus(issue ? issue + ' 填好前按本卡出图。' : works.length && adapted ? '按角色卡的改编设定出图。' : '');
            return looks;
        }
        const key = JSON.stringify([connection.visionBase,connection.visionModel,
            source.key,source.selectedText ?? source.visualText,canon,brief,works]);
        let discovered = fandomCache.get(key);
        if (!discovered) {
            stage('联网核对原作角色');
            try {
                discovered = await searchFandom(connection,canon,source,brief,works,signal);
                signal.throwIfAborted();
                if (fandomCache.size>=24) fandomCache.delete(fandomCache.keys().next().value);
                fandomCache.set(key,discovered);
            } catch {
                signal.throwIfAborted();
                if (!matches(source)) throw Error('原楼层已变更，请重新选择。');
                fandomStatus('视觉提示词 API 未完成联网搜索，已按本卡设定继续出图。');
                return looks;
            }
        }
        if (!matches(source)) throw Error('原楼层已变更，请重新选择。');
        const people = mergeFandomLooks(looks,discovered);
        const found = people.filter(person=>person.identity?.type==='fan');
        fandomStatus(found.length ? '同人资料 · '+found.map(person=>
            (person.identity.workLabel || person.identity.work)+'／'+person.identity.name).join('、') :
            '未核实到原作角色，已按角色卡出图。');
        return people;
    }
    function sceneSelection() {
        if (passagePicker.source) throw Error('请先点击“确认使用”，或取消本次选段。');
        const source = selectedSource();
        if (source.index !== null) {
            source.background = priorContext(context(), source.index, Number(text('contextCount')));
            source.focus = text('focus');
        }
        return source;
    }
    function beginIllustration() {
        if (job || field('drawBrief').open) return;
        const source = sceneSelection();
        if (source.index === null) return run(illustrate);
        const form = field('drawBriefForm');
        form.reset();
        const retry = briefRetry && sameFloor(source,briefRetry.source) &&
            passageKey(source.passage)===passageKey(briefRetry.source.passage);
        const values = retry ? briefRetry.values : {focus:source.focus};
        for (const key of Object.keys(DRAW_BRIEF_FIELDS)) form.elements.namedItem(key).value = values[key] ?? '';
        briefSource = source;
        field('drawBriefSource').textContent = floorLabel(source.index) + (source.passage ? ' · 指定正文片段' : '');
        field('drawBrief').showModal();
    }
    function submitIllustrationBrief(event) {
        event.preventDefault();
        const source = briefSource, modal = field('drawBrief');
        if (!modal.open || !source || job) return;
        const brief = readDrawBrief(Object.fromEntries(new host.FormData(event.currentTarget)));
        briefSource = undefined;
        modal.close();
        if (!matches(source) || !isSelected(source)) {
            notify('回复已变更，请从当前回复重新打开本轮画面。','warning');
            return;
        }
        briefRetry = {source,values:brief};
        const selected = {...source,focus:''};
        void run(signal=>illustrate(signal,{source:selected,brief}));
    }
    async function createDraft(signal,source=sceneSelection()) {
        const connection = readConnections({vision:true});
        const style=selectedDrawingStyle('illustration',connection);
        const plan = await recoverPhase(signal,{attempt:()=>compile(source,connection,signal,undefined,style),
            retry:next=>createDraft(next,source),valid:()=>matches(source),label:'重试提取提示词'});
        setDraft(plan,source,checked('applyStyle'));
        go('prompts');
        setStatus('草稿已就绪，可编辑后出图。');
    }
    function redrawConnection(record) {
        const connection = readConnections();
        const referenceState=historyDraftReference(record);
        connection.artistString=record.requestStyle?.artist ?? record.artistString ?? undefined;
        connection.referenceImageHash=referenceState?.referenceImageHash;
        connection.preparedVibes=record.preparedVibes ?? null;
        connection.referenceSettings=referenceState?.referenceSettings ? structuredClone(referenceState.referenceSettings) : undefined;
        const imageProtocol = record.imageProtocol || 'nai';
        if(imageProtocol==='nai')throw Error('已停用 NovelAI 生图，旧图仍可查看。');
        const imageProvider = record.imageProvider || 'official';
        if (imageProtocol==='comfy') {
            endpoint(connection.comfyBase,IMAGE_PATHS.comfy);
            return {...connection,imageProtocol,imageProvider,generationCategory:'comfy',imageKey:connection.comfyKey,imageBase:connection.comfyBase,
                avsMode:record.avsMode||'classic',imageModel:record.model,comfyWorkflow:record.comfyWorkflow,comfyPromptMode:record.comfyPromptMode};
        }
        const kind = nativeProtocols.includes(imageProtocol) ? imageProtocol : imageProvider === 'other' ? 'other' : 'nai';
        const historyCategory=generationCategory({imageProtocol,imageProvider,imageModel:record.model});
        const useCurrentGeneric=typeof generationCategories!=='undefined' && generationCategories &&
            (historyCategory==='other' && generationCategories.active==='other' || historyCategory==='nai' && generationCategories.active==='nai' && connection.imageProvider==='other');
        const bank=typeof generationCategories!=='undefined' && generationCategories && kind==='other' && !useCurrentGeneric?
            historyCategory==='nai'?generationCategories.categories.nai.relay:generationCategories.categories.other.generic:null;
        const sourceImageBase = bank?.otherBase ?? connection[kind + 'Base'];
        const historyKey=bank?readKey('other',sourceImageBase,historyCategory):connection[kind+'Key'];
        const restoredNai=resolveNaiConnection({imageProtocol,imageProvider,imageBase:sourceImageBase,imageModel:record.model,
            naiRelayTransport:record.naiRelayTransport,naiRelayPayload:record.naiRelayPayload});
        const imageBase=restoredNai.imageBase;
        endpoint(imageProtocol==='minimax'?imageBase?.replace(/\/(?:image_generation|images\/(?:generations|edits))\/*$/,''):imageBase,
            imageProtocol==='minimax' && ['image-01','image-01-live'].includes(record.model)?'/image_generation':IMAGE_PATHS[imageProtocol]);
        const openaiReferenceMode=bank?readOpenAIReferenceMode(sourceImageBase,record.model,bank.otherReferenceBinding):readOpenAIReferenceMode(sourceImageBase,record.model);
        const usage=record.referenceUsage;
        const savedReferenceMode=record.openaiCompatibilityMode || ({'openai-multipart':'edits','qwen-compatible-json':'qwen-json','grok-compatible-json':'grok-json','seedream-compatible-json':'seedream-json','minimax-compatible-json':'minimax-json'})[usage?.method];
        if(imageProtocol==='openai' && savedReferenceMode && savedReferenceMode!=='auto' && (record.openaiCompatibilityMode || usage?.style===true || Number(usage?.characters)>0)) {
            const effectiveMode=openaiReferenceMode==='auto' && isGptImageModel(record.model)?'edits':openaiReferenceMode;
            if(effectiveMode!==savedReferenceMode) throw Error('历史附图传输方式已改变，或当前地址尚未确认该方式。请在连接中重新选择原来的参考图传输方式，或载入提示词后按当前设置开始新任务；本次未提交。');
        }
        return {...connection,imageProtocol,imageProvider,generationCategory:historyCategory,imageBase,imageKey:historyKey,[kind+'Base']:sourceImageBase,[kind+'Key']:historyKey,imageModel:record.model,
            naiModel:record.naiModel || knownNaiModel(record.model) || bank?.naiModel || connection.naiModel,
            naiAdvanced:record.naiAdvanced ? structuredClone(record.naiAdvanced) : undefined,
            naiImportedQuality:record.naiImportedQuality ? structuredClone(record.naiImportedQuality) : undefined,
            naiImportedQualityText:record.naiImportedQualityText,
            naiAdjustment:record.naiAdjustment ? structuredClone(record.naiAdjustment) : undefined,
            naiParameterDecision:record.naiParameterDecision ? structuredClone(record.naiParameterDecision) : undefined,
            naiParameterBinding:record.naiParameterBinding ? structuredClone(record.naiParameterBinding) : undefined,
            naiParameterBaseDraw:record.naiParameterBaseDraw ? structuredClone(record.naiParameterBaseDraw) : undefined,
            naiReferenceRelay:imageProtocol==='nai' && imageProvider==='other' && (bank?bank.naiReferenceRelayBase===endpoint(restoredNai.imageBase,IMAGE_PATHS.nai).replace(/-stream$/,''):naiRelayApproved(sourceImageBase,restoredNai)),otherSize:record.otherSize,
            naiRelayTransport:restoredNai.naiRelayTransport,naiRelayPayload:restoredNai.naiRelayPayload,naiRelayConflict:undefined,
            openaiReferenceMode,
            ...(imageProtocol==='gemini'?{geminiTransport:record.nativeOptions?.transport ?? 'interactions'}:{}),
            otherReply:record.otherReply,naiReference:record.naiReference,
            [imageProtocol + 'Aspect']:record.nativeOptions?.aspect,
            [imageProtocol + 'Resolution']:record.nativeOptions?.resolution,
            ...(['seedream','minimax'].includes(imageProtocol)?{[imageProtocol+'Watermark']:record.nativeOptions?.watermark ?? 'default'}:{}),
            ...(imageProtocol === 'grok' ? {grokQuality:record.nativeOptions?.quality ?? 'auto'} : {})};
    }
    function validateImageConnection(connection) {
        if (connection.imageProtocol==='comfy') return validateComfyWorkflow(connection.comfyWorkflow);
        if (connection.imageProvider === 'official' && !connection.imageKey) throw Error('请在「设置」中填写 NovelAI Token。');
        const provider = NATIVE_IMAGE_PROVIDERS[connection.imageProtocol];
        if (provider && !connection.imageKey) throw Error('请在「设置」中填写 ' + provider.label + ' 的 API Key。');
        if (!connection.imageModel) throw Error('请在「设置」选择或填写生图模型。');
    }
    function rememberComicInputs(){
        if(!manualOwner)return;
        const saved=comicTextDrafts.get(manualOwner)??[];
        [...field('comicManualInputs').querySelectorAll('textarea')].forEach((n,i)=>{saved[i]=n.value;});
        comicTextDrafts.delete(manualOwner);comicTextDrafts.set(manualOwner,saved);
        while(comicTextDrafts.size>8)comicTextDrafts.delete(comicTextDrafts.keys().next().value);
    }
    function syncComicManual(keep=true){
        if(!field('comicManual'))return;
        field('comicFocusBox').hidden=checked('comicManual');field('comicManualBox').hidden=!checked('comicManual');
        if(!checked('comicManual'))return;
        if(keep!==false)rememberComicInputs();
        const saved=comicTextDrafts.get(manualOwner)??[];
        let spec;try{spec=comicSpec(text('comicLayout'),text('comicPages'));}catch{return;}
        field('comicManualInputs').replaceChildren(...Array.from({length:spec.count},(_,i)=>{const label=document.createElement('label'),input=document.createElement('textarea');label.textContent='第 '+(i+1)+' 格 · 手动提示词';input.rows=3;input.value=saved[i]??'';input.dataset.comicManual=String(i);input.dataset.lock='';input.setAttribute('aria-label','第 '+(i+1)+' 格手动提示词');label.append(input);return label;}));
    }
    async function compileComic(source,spec,signal) {
        if(checked('comicManual')){
            const values=[...field('comicManualInputs').querySelectorAll('textarea')].map(n=>n.value.trim());
            if(values.length!==spec.count||values.some(v=>!v))throw Error('请填写当前 '+spec.count+' 格各自的手动提示词。');
            return {layout:spec.layout,pages:spec.pages,title:'手动漫画',documentVersion:2,readingDirection:spec.readingDirection,letteringStyle:spec.letteringStyle,letterFlow:spec.letterFlow,cast:[],adaptation:'用户手动编写，各格提示词在生图前整批审阅。',panels:values.map((base,i)=>({id:'panel-'+(i+1),scene:{base,negative:'',characters:[],shot:{framing:'as specified in the prompt',focus:'as specified in the prompt',camera:'',layout:'',lighting:''},interactions:[],userDirected:true},letters:[],beat:'手动分镜 '+(i+1),continuity:''}))};
        }
        const connection = readConnections({vision:true});
        if (!connection.visionModel || !connection.visionKey) throw Error('请在「设置」中填写视觉模型与密钥。');
        const style = selectedDrawingStyle('comic',connection);
        await prepareArtist(connection,signal,style);
        const input = source.passage ? source : withPassage(source,{start:0,end:source.visualText.length,text:source.visualText});
        stage('读取第 '+source.index+' 楼的故事与角色资料');
        const looks = await drawingLooks(input,connection,signal);
        signal.throwIfAborted();
        if (!matches(source)) throw Error('原楼层已变更。');
        stage('规划 '+spec.count+' 格漫画');
        const plan = await planComic({...connection,visionValid:connection.visionValid,onVisionRetry:connection.onVisionRetry,planningDraw:readDraw(),referenceStyle:!!style?.reference,referenceDrawing:style},connection.visionKey,input,looks,spec,signal);
        if (!matches(source)) throw Error('原楼层已变更。');
        return plan;
    }
    async function comicGenerationOptions(original,signal,source=sceneSelection(),parameterOptions={}) {
        if (!matches(source)) throw Error('原楼层已变更，请重新选择。');
        const connection = original ? redrawConnection(original) : readConnections({image:true});
        validateImageConnection(connection);
        const selectedStyle=original ? original.requestStyle : selectedDrawingStyle('comic',connection);
        requireCreationArtist(connection,selectedStyle);
        const reference=await styleImage(selectedStyle,connection,signal);
        if (!original) await prepareArtist(connection,signal,selectedStyle);
        signal.throwIfAborted();
        if (!matches(source)) throw Error('原楼层已变更，请重新选择。');
        const parameterReplay=parameterOptions.parameterReplay!==false && !!original?.naiParameterDecision;
        if(original && !parameterReplay) {delete connection.naiParameterDecision;delete connection.naiParameterBaseDraw;}
        const draw=original ? {...(parameterReplay?original.draw:original.naiParameterBaseDraw ?? original.draw),seed:null,count:1} : readDraw();
        const style=original ? original.requestStyle : connection.artistString&&!selectedStyle?.borrowedFrom ?
            {name:connection.artistString.name,artist:connection.artistString} : selectedStyle;
        return {connection,draw,style,reference,parameterReplay,scope:archiveScope(context()),cardKey:fandomCardKey(context()),
            fandomWorks:configuredFandomWorks(fandomSetup()).works,source};
    }
    async function scanComicPageArt(blobs,signal,contexts=[],override) {
        const connection = override ?? readConnections();
        if (!connection.visionModel || !connection.visionKey) throw Error('请在「设置」中填写支持读图的视觉模型与密钥。');
        const images = [];
        for (const blob of blobs) {
            signal.throwIfAborted();
            images.push(await raster(blob,768));
        }
        signal.throwIfAborted();
        return scanComicArt(connection,images,signal,contexts);
    }
    async function generationDetails(blob,request,connection,draw,plan,style,references) {
        const url = URL.createObjectURL(blob);
        const img = new Image();
        try { img.src=url; await img.decode(); }
        finally { URL.revokeObjectURL(url); }
        const {body,model} = request;
        const protocol = connection.imageProtocol;
        const native = NATIVE_IMAGE_PROVIDERS[protocol];
        const nativeOptions = native ? {
            ...(protocol==='gemini'?{transport:geminiImageTransport(connection)}:{}),
            aspect:connection[protocol+'Aspect'] ?? body.aspect_ratio ?? body.response_format?.aspect_ratio,
            resolution:connection[protocol+'Resolution'] ?? body.resolution?.toUpperCase() ?? body.response_format?.image_size,
            quality:body.quality,
            ...(['seedream','qwen','minimax'].includes(protocol)?{size:body.size ?? body.parameters?.size}:{}),
            ...(['seedream','minimax'].includes(protocol)?{watermark:connection[protocol+'Watermark'] ?? 'default'}:{}),
            ...(protocol==='minimax'?{promptEnhancement:body.images?.length?'required':'disabled'}:{})
        } : undefined;
        const form = body instanceof FormData;
        const result = {date:Date.now(),model,naiModel:connection.naiModel,styleName:style?.name,...(request.promptReview?{promptReview:structuredClone(request.promptReview)}:{}),
            ...(protocol==='nai' && request.naiImportedQuality?{naiImportedQuality:structuredClone(request.naiImportedQuality)}:{}),
            ...(protocol==='nai' && request.naiImportedQualityText!==undefined?{naiImportedQualityText:request.naiImportedQualityText}:{}),
            ...(protocol==='nai' && (request.naiAdvanced ?? connection.naiAdvanced) ? {naiAdvanced:structuredClone(request.naiAdvanced ?? connection.naiAdvanced)}:{}),
            ...(protocol==='nai' && request.naiParameterDecision ? {naiAdjustment:{version:1,mode:request.naiParameterDecision.mode},naiParameterDecision:structuredClone(request.naiParameterDecision),
                naiParameterBaseDraw:structuredClone(request.naiParameterBaseDraw),
                ...(request.naiParameterBinding?{naiParameterBinding:structuredClone(request.naiParameterBinding)}:{})}:{}),
            ...(protocol==='nai' && connection.imageProvider==='other'?{naiRelayTransport:connection.naiRelayTransport,naiRelayPayload:connection.naiRelayPayload}:{}),
            ...(protocol==='minimax' || protocol==='openai' && connection.openaiReferenceMode==='minimax-json'?generatedImageInfo(blob):{}),
            ...(protocol==='openai' && connection.openaiReferenceMode && connection.openaiReferenceMode!=='auto'?{openaiCompatibilityMode:connection.openaiReferenceMode}:{}),
            ...(protocol==='openai' && connection.openaiReferenceMode==='minimax-json'?{promptEnhancement:body.images?.length?'required':'disabled'}:{}),
            scope:archiveScope(context()),cardKey:fandomCardKey(context()),retentionManaged:true,
            ...(request.vibeReferences && {vibeReferences:request.vibeReferences,preparedVibes:request.vibeSnapshot ?? connection.preparedVibes}),
            ...(style?.artist && {artistString:style.artist}),
            ...(request.referenceUsage && {referenceUsage:request.referenceUsage}),
            ...(request.styleTrace && {styleTrace:request.styleTrace}),
            ...(request.styleImage && (connection.preparedNaiStyleImageHash || connection.preparedStyleImageHash) && {referenceImageHash:connection.preparedNaiStyleImageHash || connection.preparedStyleImageHash}),
            ...(style?.reference && {styleReferenceMode:(request.styleImage?'原图＋':'')+
                styleSourceLabel(style),
                styleMetadataSource:style.metadataSource,
                referenceSettings:{sendOriginal:!!request.styleImage,...(request.styleImage && connection.preparedNaiStyleReference ?
                    {naiStyleReference:{...connection.preparedNaiStyleReference}} : {})}}),
            fandomSources:(plan.characters ?? []).filter(role=>role.fandomSource).map(role=>({name:role.label,url:role.fandomSource})),
            imageProvider:connection.imageProvider,imageProtocol:protocol,
            otherSize:protocol==='openai' ? (form ? body.get('size') : body.size) : undefined,
            otherReply:protocol==='openai' && (form ? body.get('response_format') : body.response_format)==='b64_json' ? 'b64_json' : undefined,
            draw,nativeOptions,naiReference:protocol==='nai' && references.length ? connection.naiReference : undefined,
            identityImages:references.map(ref=>ref.name),resultSize:{width:img.naturalWidth,height:img.naturalHeight},
            seed:request.comfy?.seed ?? body.parameters?.seed,
            plan:protocol==='nai' ? {base:body.input,negative:body.parameters.negative_prompt,
                characters:(body.parameters.characterPrompts ?? []).map(role=>({positive:role.prompt,negative:role.uc}))} :
                {base:request.prompt,negative:'',characters:[]}};
        if (protocol==='nai') {
            const params=body.parameters;
            result.draw={...draw,width:params.width,height:params.height,steps:params.steps,scale:params.scale,
                sampler:params.sampler,rescale:params.cfg_rescale,quality:params.qualityToggle};
        }
        if (request.comfy) {
            const {workflow,mode,positive,negative}=request.comfy;
            Object.assign(result,{avsMode:connection.avsMode||'classic',comfyWorkflow:workflow,comfyPromptMode:mode,plan:{base:positive,negative,characters:[]}});
        }
        if (plan.shot) result.requestPlan={shot:plan.shot};
        return result;
    }
    async function prepareComicPanel(panel,cell,index,options,signal,pending) {
        if (!pending.prepared) {
            const {connection,draw,style} = pending.original || options.parameterReplay ? options : {...options,...comicPanelOptions(options.connection,options.draw,cell,index)};
            const space = panel.letters.some(letter=>letter.text.trim()) ? ', natural areas of uncluttered background where composition allows' : '';
            if (options.fandomWorks.length && !options.canon) options.canon = await readDrawingCanon(context(),owner,options.source,signal);
            const scene = scopeFandom(panel.scene,adaptedDrawingCard(options.canon) ? [] : options.fandomWorks);
            const motion=connection.imageProtocol==='nai'&&panel.blocking?naiPanelMotion(panel,scene):null;
            const continuity=motion?motion.notes:panel.blocking?currentFrameNotes(panel):panel.continuity;
            const plan = {...(motion?.scene??scene),base:scene.base+', single text-free comic panel, artwork to the edges'+space+(continuity?(motion?', ':'\nCurrent-frame continuity: ')+continuity:''),
                negative:[scene.negative,'text, lettering, speech bubbles, panel borders, caption bands, letterbox bars'].filter(Boolean).join(', ')};
            const reference = Object.hasOwn(options,'reference') ? options.reference : await styleImage(style,connection,signal);
            const references = await identityImages(plan,connection,options.scope,signal,reference);
            signal.throwIfAborted();
            const request = await prepareImageRequest(connection,plan,style,draw,references,reference,signal);
            if(pending.nativePromptReview?.fields)applyReviewedPrompts(request,pending.nativePromptReview.fields,connection,style,pending.nativePromptReview);pending.prepared={connection,draw,style,scene,plan,references,request,
                note:[panel.beat,panel.blocking?blockingSummary(panel):panel.continuity,panel.letters.some(v=>v.text?.trim())?'对白在本机叠加，不随画面提交。':''].filter(Boolean).join('\n')};
        }
        return pending.prepared;
    }
    async function drawComicPanel(panel,cell,index,options,signal,pending){
        await prepareComicPanel(panel,cell,index,options,signal,pending);
        const {connection,draw,style,scene,plan,references,request}=pending.prepared;
        if(pending.delivery)request.reviewValid=pending.delivery.valid;
        if(options.beforeGenerate)await options.beforeGenerate(request);
        const produce=async stageResult=>{
            const blob = await generate(connection,connection.imageKey,request,signal,()=>stage('读取第 '+(index+1)+' 格回图'),pending.task);
            if(stageResult)await stageResult(blob);
            const generation = await generationDetails(blob,request,connection,draw,plan,style,references);
            return {blob,generation:{...generation,scope:options.scope,cardKey:options.cardKey,requestPlan:scene,requestStyle:style}};
        };
        const delivery=pending.delivery;
        return delivery?delivery.store.wrap(delivery,pending.prepared,panel,uniqueId(),signal,produce):produce();
    }
    async function portraitArchiveSeal(profile){
        const bytes=new TextEncoder().encode(JSON.stringify(profile));
        if(host.crypto?.subtle){
            const hash=await host.crypto.subtle.digest('SHA-256',bytes);
            return [...new Uint8Array(hash)].map(n=>n.toString(16).padStart(2,'0')).join('');
        }
        // Non-secure local LAN origins may lack WebCrypto. Detect revisions
        // in that case using a non-cryptographic checksum, never as identity.
        let a=0x811c9dc5,b=0x9e3779b9;
        for(const n of bytes){a=Math.imul(a^n,0x01000193);b=Math.imul(b^n,0x85ebca6b);}
        return ['rev',bytes.length,a>>>0,b>>>0].join('-');
    }
    function portraitEnvironmentKey(){
        const connection=readConnections();
        return JSON.stringify([archiveScope(context()),fandomCardKey(context()),text('posterPerson'),connection,readDraw(),selectedDrawingStyle('poster',connection)]);
    }
    function portraitDrawingStyle(connection,design,refs=[]){
        const selected=selectedDrawingStyle('poster',connection);
        if(selected?.borrowedFrom&&(design.borrowedStyle||refs.some(r=>r.type==='style')||portraitView.hasStyleReference?.()))
            throw Error('本次有两种画风。请清除临时借用，或移除海报已借的画风文字和画风参考后重新编写。');
        if(design.borrowedStyle&&selected?.artist)throw Error('画师串已锁定，请先明确选择使用画师串或作品画风。');
        return design.borrowedStyle??selected;
    }
    async function analyzePortraitProject(design,refs,assets,signal,onProgress) {
        const scope=archiveScope(context()),cardKey=fandomCardKey(context()),id=text('posterPerson'),connection=readConnections({vision:true});
        if(!connection.visionKey||!connection.visionModel)throw Error('请配置支持图片像素分析的视觉提示词 API。');
        const style=portraitDrawingStyle(connection,design,refs);
        const isCurrent=()=>scope===archiveScope(context())&&cardKey===fandomCardKey(context())&&id===text('posterPerson');
        const observations=refs.filter(ref=>ref.analysis?.signature===referenceSignature(ref)).map(ref=>ref.analysis);
        const pending=refs.filter(ref=>!observations.some(r=>r.id===ref.id));
        for(let index=0;index<pending.length;){
            signal.throwIfAborted();if(!isCurrent())throw Error('角色聊天已切换。');
            const batch=[],images=[];let views=0;
            while(index+batch.length<pending.length&&batch.length<3){const ref=pending[index+batch.length],cost=ref.regions?.some(r=>r.strokes?.length)?3:1;if(batch.length&&views+cost>4)break;batch.push(ref);views+=cost;}
            stage('读取第 '+(index+1)+'—'+(index+batch.length)+' 张参考图的指定部分');index+=batch.length;
            for(const ref of batch){const blob=assets.get(ref.assetId);if(!blob)throw Error('参考原图已丢失，请重新上传。');
                images.push({id:ref.id,url:await raster(blob,1200)});
                if(ref.regions?.some(region=>region.strokes?.length)){
                    images.push({id:ref.id,selection:true,url:await referenceSelectionMap(host,blob,ref.regions)});
                    const detail=await referenceRegionDetails(host,blob,ref.regions);if(detail)images.push({id:ref.id,detail:true,url:detail});
                }
            }
            const result=await extractPortraitReferences({...connection,visionValid:connection.visionValid,onVisionRetry:connection.onVisionRetry,portraitBrief:design.brief},batch,images,signal);signal.throwIfAborted();
            if(!isCurrent())throw Error('角色聊天已切换，旧分析未写入新角色。');observations.push(...result);await onProgress(result);
        }
        stage('统一人物、造型、镜头、空间与光影');
        const archive=portraitArchiveCharacter(await readPosterArchive(id),id);
        const character=portraitSubject(archive,design),archiveSeal=await portraitArchiveSeal(archive);
        signal.throwIfAborted();if(!isCurrent())throw Error('角色聊天已切换。');
        if(style?.artist)connection.artistString=style.artist;
        // Never send local artwork / reference identifiers to the planner.
        const planningStyle=style?.borrowedFrom?{...style}:style;
        if(style?.borrowedFrom){
            delete planningStyle.borrowedFrom;delete planningStyle.imageId;
            if(style.artist)planningStyle.artist={positive:style.artist.positive,negative:style.artist.negative,mode:style.artist.mode};
        }
        const result=await planPortrait({...posterOptions(connection,readDraw(),design).connection,referenceDrawing:planningStyle},character,design,observations.map(o=>({...o,type:refs.find(r=>r.id===o.id)?.type})),signal);
        if(!isCurrent())throw Error('角色聊天已切换。');return {...result,archiveSeal};
    }
    async function preparePortraitProject(plan,design,signal) {
        const scope=archiveScope(context()),cardKey=fandomCardKey(context()),id=text('posterPerson'),archiveCharacter=portraitArchiveCharacter(await readPosterArchive(id),id);
        if(design.archiveSeal&&design.archiveSeal!==await portraitArchiveSeal(archiveCharacter))
            throw Error('角色档案在编写之后有变化，请重新编写并审阅这张海报。');
        signal.throwIfAborted();
        if(scope!==archiveScope(context())||cardKey!==fandomCardKey(context())||id!==text('posterPerson'))throw Error('角色聊天已切换。');
        const {connection,draw}=posterOptions(readConnections({vision:true,image:true}),readDraw(),design);
        const selectedStyle=portraitDrawingStyle(connection,design);
        if(design.borrowedStyle&&!selectedStyle?.imageId)connection.referenceSettings={...connection.referenceSettings,sendOriginal:false};
        validateImageConnection(connection);requireCreationArtist(connection,selectedStyle);await prepareArtist(connection,signal,selectedStyle);
        const reference=await styleImage(selectedStyle,connection,signal),style=connection.artistString&&!selectedStyle?.borrowedFrom?{name:connection.artistString.name,artist:connection.artistString}:selectedStyle;
        const request=await prepareImageRequest(connection,plan,style,draw,[],reference,signal);signal.throwIfAborted();
        if(scope!==archiveScope(context())||cardKey!==fandomCardKey(context())||id!==text('posterPerson'))throw Error('角色聊天已切换。');
        const body=request.body,parameters=body?.parameters;
        const prompt=typeof body?.get==='function'?body.get('prompt'):parameters?body.input:typeof body?.prompt==='string'?body.prompt:request.prompt;
        const characters=parameters?.characterPrompts??[];
        const preview=[portraitLabel(design,plan),'正向提示词',prompt,'',...(characters.length?characters.flatMap((c,i)=>['人物 '+(i+1),c.prompt,'人物负向',c.uc??'','']):[]),
            '负向提示词',parameters?.negative_prompt??body?.negative_prompt??'本路径未单独发送负向字段',
            '', '实际模型：'+request.model,'画幅：'+(parameters?parameters.width+'×'+parameters.height:body?.size??body?.aspect_ratio??'按当前模型／工作流'),
            '本轮画风：'+(style?.name??'默认二次元画风'),
            '参考图用于分析；生图直传：'+(request.styleImage?'已选画风原图':'未发送画风原图')].join('\n');
        return {plan,design,archiveCharacter,scope,cardKey,id,connection,draw,style,reference,request,preview,portraitNote:portraitLabel(design,plan)};
    }
    function posterSnapshot(character){
        const copy=structuredClone(character),origin=copy.archiveSource;
        const swipe=Number.isInteger(origin?.messageId)?context().chat?.[origin.messageId]?.swipe_id:null;
        if(Number.isInteger(swipe)&&swipe>=0)origin.swipe=swipe;
        return copy;
    }
    async function drawPoster(signal, previous, revision, approved) {
        const scope = archiveScope(context()), id = previous?.poster.id ?? text('posterPerson');
        const cardKey=fandomCardKey(context());
        const brief = text('posterBrief');
        const selectedStyle=approved?.style ?? (previous ? previous.requestStyle : selectedDrawingStyle());
        if((previous?.cardKey&&previous.cardKey!==cardKey)||(approved?.cardKey&&approved.cardKey!==cardKey))throw Error('请切回原角色卡再制作海报。');
        const valid=()=>scope===archiveScope(context()) && cardKey===fandomCardKey(context()) && (!!previous || id===text('posterPerson')) &&
            (!approved?.environment||approved.environment===portraitEnvironmentKey());
        if (!scope || !id || previous && previous.poster.scope!==scope) throw Error('请在该档案所属聊天中选择角色。');
        const parent=previous??approved?.parent;
        async function readParent(){
            if(!parent?.id)return;
            const row=await pictures.getImage(parent.id);
            if(!row?.blob?.size||row.poster?.id!==id||row.poster.scope!==scope||row.scope!==scope||
               row.cardKey!==cardKey||(row.seriesId||row.id)!==(parent.seriesId||parent.id))
                throw Error('原海报已移除或人物不符，未发起新生成。');
            return row;
        }
        const prior=await readParent();
        if((await illustrationStore.list?.())?.some(r=>r.poster?.id===id&&r.poster.scope===scope))
            throw Error('该角色有未处理的海报，请先到任务页核对。未发起新生成。');
        stage('读取所选角色的视觉档案');
        const character = portraitArchiveCharacter(await readPosterArchive(id),id);
        if(approved&&(approved.scope!==scope||approved.id!==id||JSON.stringify(character)!==JSON.stringify(approved.archiveCharacter)))throw Error('角色档案已改变，请更新海报预览。');
        signal.throwIfAborted();
        if (!valid()) throw Error('角色聊天已切换，请重新选择。');
        const options = approved ?? (previous ? {connection:redrawConnection(previous),draw:{...previous.draw,seed:null,count:1}} :
            posterOptions(readConnections({vision:true,image:true}),readDraw()));
        const {connection,draw} = options;
        validateImageConnection(connection);
        requireCreationArtist(connection,selectedStyle);
        const reference = approved?.reference ?? await styleImage(selectedStyle,connection,signal);
        if (!previous&&!approved) await prepareArtist(connection,signal,selectedStyle);
        const style = approved?.style ?? (previous ? previous.requestStyle : connection.artistString ?
            {name:connection.artistString.name,artist:connection.artistString} : selectedStyle);
        let plan = revision ?? previous?.requestPlan;
        if(!plan)throw Error('请在海报创作区填写需求并编写、审阅本次提示词。旧成图可先载入草稿再编辑。');
        signal.throwIfAborted();
        if (!valid()) throw Error('角色聊天已切换，请重新选择。');
        const request = approved?.request ?? await prepareImageRequest(connection,plan,style,draw,[],reference,signal);
        request.reviewValid=valid;
        const changes=prior?.promptReview?.fields&&(revision||approved)?revisionInputs(request,prior.promptReview):null;
        if(prior?.promptReview?.fields)applyReviewedPrompts(request,changes?.values??prior.promptReview.fields,connection,style,changes?undefined:prior.promptReview);
        await reviewRequests([{request,connection,style,reviewKey:[scope,cardKey,id,prior?.id],conflicts:changes?.conflicts,
            label:'海报 · '+character.name+' · '+id,note:['本轮需求　'+(approved?.design?.brief??previous?.posterDesign?.brief??brief),
            approved?.portraitNote||'按本次审阅的造型与构图生成。',prior?'另存新版本，原图保留。':''].filter(Boolean).join('\n')}],signal,'审阅海报提示词',valid);
        await readParent();
        if(approved&&JSON.stringify(portraitArchiveCharacter(await readPosterArchive(id),id))!==JSON.stringify(approved.archiveCharacter))throw Error('角色档案在审阅期间发生变化，请更新海报草稿。');
        if(field('portraitWirePreview'))field('portraitWirePreview').value=requestPromptSummary(request);
        if (!valid()) throw Error('角色、聊天或设置已切换，请重新审阅。');
        const pictureId=uniqueId(),source=JSON.stringify(['poster',scope,id]),poster={scope,id,name:character.name};
        const archiveSnapshot=previous?.archiveSnapshot?structuredClone(previous.archiveSnapshot):posterSnapshot(approved?.archiveCharacter??character);
        const posterDesign=structuredClone(approved?.design??previous?.posterDesign);
        Object.defineProperty(request,'illustration',{configurable:true,value:{id:pictureId,scope,card:cardKey,cardKey,
            source:{key:source,index:null,text:''},poster,draw,plan,style,archiveSnapshot,posterDesign,previous:parent}});
        stage('等待 '+modelLabel(request.model)+' 生成角色海报');
        const blob=await generate(connection,connection.imageKey,request,signal,()=>stage('读取角色海报回图'));
        const details=await generationDetails(blob,request,connection,draw,plan,style,[]);
        const row={...details,id:pictureId,scope,cardKey,seriesId:parent?.seriesId||parent?.id||pictureId,...(parent?.id?{parentId:parent.id}:{}),
            title:prior?.title||character.name,poster,source,text:'',index:null,
            blob,requestPlan:plan,requestStyle:style,archiveSnapshot,...(posterDesign?{posterDesign}:{})};
        let saved=true;
        try {await illustrationStore.finish(row);}
        catch {saved=false;temporaryPictures.set(source,[row,...(temporaryPictures.get(source)||[])]);}
        finally{await illustrationStore.render();}
        if (disposed) return;
        if (valid()) {
            posterPreview=row;paintPoster();
            if(activePage==='poster'&&!field('posterResult').hidden)field('posterResult').scrollIntoView({block:'nearest'});
        }
        if(!saved)throw Error(request.illustration.staged?'海报已回图，到任务页只补保存。':'海报仅当前页可取，请立即下载原图，再到任务页补保存。');
        notify('已生成'+character.name+'的角色海报，可在作品库查看。');
        return row;
    }
    function historyDraftReference(record) {
        let referenceSettings=record.referenceSettings ?? (typeof record.styleReferenceMode==='string' ?
            {sendOriginal:record.styleReferenceMode.includes('原图')} : undefined);
        let inferred=false;
        if (!referenceSettings && record.requestStyle?.reference && record.requestStyle.imageId) {
            const {enabled,...savedOptions}=record.requestStyle.naiStyleReference ?? {};
            referenceSettings={sendOriginal:styleImagePreference({imageProtocol:record.imageProtocol || 'nai'},record.requestStyle) ?? !!record.referenceImageHash,
                naiStyleReference:{...readNaiStyleOptions(),...savedOptions}};
            inferred=true;
        }
        if (!referenceSettings && !record.referenceImageHash) return undefined;
        return {referenceSettings,referenceImageHash:record.referenceImageHash,...(inferred?{inferred:true}:{})};
    }
    function applyDraftReference(connection,style) {
        if (draftReference?.history) {
            if (style!==chosenArtStyle()) return connection;
            if (style?.artist) connection.artistString=structuredClone(style.artist);
            else delete connection.artistString;
            if (!style?.reference) {
                delete connection.referenceSettings;
                delete connection.referenceImageHash;
                return connection;
            }
        } else if (!style?.reference || style!==draftStyle || !draftReference) return connection;
        if (draftReference.referenceSettings) connection.referenceSettings=structuredClone(draftReference.referenceSettings);
        else delete connection.referenceSettings;
        if (draftReference.referenceImageHash) connection.referenceImageHash=draftReference.referenceImageHash;
        else delete connection.referenceImageHash;
        return connection;
    }
    async function illustrate(signal, {edited = false, replay=null, previous = null, recipeComparison = false, source = sceneSelection(), brief, revision, restyle, keepSeed=false} = {}) {
        if (previous) {
            if (previous.source !== source.key || previous.text !== source.text) throw Error('原回复已切换，请从原楼层的历史重画。');
            if (previous.identityImages?.length && !previous.requestPlan) {
                throw Error('此旧图使用了人物参考图。请从原文重新提取草稿，以应用当前保存的参考图。');
            }
            if(!restyle&&!replay)source = previous.passage ? withPassage(source,previous.passage) : selectedFloor();
        }
        const useDraft = !replay&&(edited || !!previous || source.index === null);
        const connection = {...(restyle ? restyle.connection : previous && !recipeComparison ? redrawConnection(previous) : readConnections({vision:!useDraft, image:true})),
            mossSampler:previous && !replay && !recipeComparison ? 'original' : settings().mossSampler||'original',
            mossFrame:previous && !replay && !recipeComparison ? 'original' : settings().mossFrame||'auto'};
        const selectedStyle=restyle ? restyle.style : previous && !recipeComparison ? previous.requestStyle :
            useDraft && !recipeComparison ? chosenArtStyle('illustration',connection) :
            recipeComparison ? selectedDrawingStyle() : selectedDrawingStyle('illustration',connection);
        if (useDraft && !previous && !recipeComparison) applyDraftReference(connection,selectedStyle);
        if (recipeComparison && !comparableRecipe(previous,connection)) throw Error('对照需要与原图相同的生图线路和模型。');
        let draw = previous && !recipeComparison ? {...previous.draw,seed:keepSeed?previous.seed:null,count:1} : readDraw();
        if (recipeComparison) draw = {...draw,seed:previous.seed ?? null,count:1};
        validateImageConnection(connection);
        requireCreationArtist(connection,selectedStyle);
        const reference = await styleImage(selectedStyle,connection,signal);
        if (!previous || recipeComparison) await prepareArtist(connection,signal,selectedStyle);
        if (edited && draftAnchor && !isSelected(draftAnchor)) {
            throw Error('草稿来自另一条回复。请选择原楼层，或从当前楼层重新提取草稿。');
        }
        if(replay){
            if(!connection.visionKey)throw Error('请先配置视觉模型密钥。');
            stage('沿用原始请求，重新编写提示词');
            const looks=replay.looks||[];
            revision=await planScene({...connection,visionModel:replay.body.model,replayScene:replay,
                visionRetryLimit:settings().visionRetryLimit,visionValid:()=>matches(source),onVisionRetry:t=>stage(t),
                recordScene:packet=>{source.scenePacket={...packet,looks,first:replay.first??packetBrief(replay)};},
                planningDraw:draw,referenceDrawing:selectedStyle},connection.visionKey,source,looks,signal,brief);
        }else if (!useDraft) {
            const planned=await recoverPhase(signal,{attempt:()=>compile(source,connection,signal,brief,selectedStyle,draw),
                retry:next=>illustrate(next,{source,brief}),valid:()=>matches(source),label:'重试提取提示词'});
            setDraft(planned,source,checked('applyStyle'));
            if (brief) briefRetry = undefined;
        }
        const jobArtist=selectedStyle?.borrowedFrom ? null : connection.artistString && {name:connection.artistString.name,artist:connection.artistString};
        const style = restyle ? restyle.style : previous && !recipeComparison ? previous.requestStyle : jobArtist ?? selectedStyle;
        const initial = revision ?? (previous ? historyArtistPlan(previous) : getDraft());
        const {works} = restyle?{works:[]}:configuredFandomWorks(fandomSetup());
        if (useDraft && source.index!==null && works.length && !source.cardCanon) {
            source.cardCanon = await readDrawingCanon(context(),owner,source,signal);
            if (!matches(source)) throw Error('原楼层已变更，请重新选择。');
        }
        const plan = restyle?initial:scopeFandom(initial,adaptedDrawingCard(source.cardCanon) ? [] : works);
        if(typeof showArtistCompatibility==='function')showArtistCompatibility(style,plan);

        if (!previous) saveDraw();
        if (!restyle && isSelectedFloor(source) && activePage !== 'draw') go('draw');
        const scope = archiveScope(context());
        const cardKey=fandomCardKey(context());
        const valid = () => scope===archiveScope(context()) && matches(source) && (!restyle||restyle.valid());
        const references = await identityImages(plan,connection,scope,signal,reference);
        if(restyle&&references.length!==(previous.referenceUsage?.characters??previous.identityImages?.length??0))
            throw Error('本次人物附图与原版不同，已停止。请从原图核对人物参考。');
        const preparedRequests=[],reviews=[];
        const moment=source.moment??previous?.moment??(edited?draftAnchor?.moment:undefined);
        for(let i=0;i<draw.count;i++){
            const seed=draw.seed==null?'':keepSeed?draw.seed:(draw.seed+i)%4294967296;
            const request=await prepareImageRequest(connection,plan,style,{...draw,seed},references,reference,signal);
            const prior=replay?null:previous?.promptReview;
            if(restyle){
                request.reviewValid=valid;
                request.beforeReviewedSubmit=async()=>{
                    stage('核对原图和画风');
                    try{
                        await restyle.verify();
                        if(!dialog.open){const result=open();if(!result.ok)throw Error(result.error);}
                    }catch(error){
                        const reason=/画风原图|原图指纹/.test(error.message)?'插画文件已变更或无法核对，请重新打开原版。':error.message;
                        throw Object.assign(Error('未提交生图。'+reason),{illustrationPaused:true,notSent:true});
                    }
                    stage('等待 '+modelLabel(request.model)+' 返回新版插画',0,1);
                };
            }
            const changes=(revision||restyle)&&prior?.fields?revisionInputs(request,prior):null;
            if(prior?.fields)applyReviewedPrompts(request,changes?.values??prior.fields,connection,style,changes?undefined:prior);
            preparedRequests.push(request);
            reviews.push({request,connection,style,conflicts:changes?.conflicts,
                ...(restyle?{swap:{from:restyle.from,to:style.name,floor:source.index}}:{}),
                reviewKey:[source.key,source.replyRevision,passageKey(source.passage),previous?.id,...(restyle?['restyle',style.id,style.name]:[])],
                note:momentLabel(source,moment),label:'插画 '+(i+1)+' / '+draw.count});
        }
        if(settings().r32?.review===false&&!restyle&&connection.imageProtocol==='comfy'){
            for(const item of preparedRequests)autoRequests.add(item);
        }else await reviewRequests(reviews,signal,restyle?'确认新版插画':'审阅插画提示词',valid);
        let completed = 0, storedCount = 0, waitingCount=0, pending;
        const finish=async (nextSignal,task)=>{
            while (completed<draw.count) {
                const i=completed;
                nextSignal.throwIfAborted();
                if (!valid()) throw Error('原楼层已变更，剩余图片已停止。');
                const seed = draw.seed == null ? '' : keepSeed ? draw.seed : (draw.seed + i) % 4294967296;
                const request = pending ??= preparedRequests[completed];
                const {model} = request;
                const pictureId=uniqueId();
                Object.defineProperty(request,'illustration',{configurable:true,value:{id:pictureId,source:{...source,moment},draw,scope,previous,cardKey,plan,style}});
                stage('等待 ' + modelLabel(model) + ' 返回第 ' + (i+1) + '/' + draw.count + ' 张', i, draw.count);
                let blob;
                try {
                    blob = await recoverPhase(nextSignal,{label:'按原设置重试 · '+modelLabel(model),originalModel:model,valid,retry:finish,
                        attempt:()=>generate(connection,connection.imageKey,request,nextSignal,()=>stage('读取第 '+(i+1)+' 张回图',i,draw.count),task)});
                } catch(error) {
                    // A definite HTTP rejection has released the local slot. Only this single
                    // illustration may reopen its frozen prompt. Never replay an ambiguous POST.
                    if(error.illustrationRejected && !nextSignal.aborted && !disposed && draw.count===1 &&
                        !task && connection.imageProtocol!=='comfy' && valid()){
                        const canReview=()=>{
                            try {
                                if(disposed || !valid() || cardKey!==fandomCardKey(context()) || !isSelected(source))return false;
                                const current=readConnections();
                                return ['imageProtocol','imageProvider','imageBase','imageModel','imageKey',
                                    'openaiReferenceMode','naiRelayTransport','naiRelayPayload'].every(k=>current[k]===connection[k]);
                            } catch { return false; }
                        };
                        if(canReview()){
                            recovery={label:'重新审阅这张插画',valid:canReview,reviewOnly:true,
                                retry:async signal=>{
                                    await reviewRequests(reviews,signal,'重新审阅被拒绝的插画',canReview);
                                    if(!canReview())throw Error('正文、角色或连接已变，请重新选择。');
                                    request.reviewValid=canReview;
                                    return finish(signal);
                                }};
                            syncRecovery();
                        }
                    }
                    throw error;
                }
                const details = await generationDetails(blob,request,connection,draw,plan,style,references);
                const row = {...details,id:pictureId,scope,cardKey,scenePacket:source.scenePacket??previous?.scenePacket,
                    seriesId:previous?.seriesId || previous?.id || pictureId,title:previous?.title,
                    source:source.key,text:source.text,index:source.index,passage:source.passage,blob,recipeComparison,
                    readingPolicy:source.readingPolicy,replyRevision:source.replyRevision,moment,parentId:previous?.id,
                    requestPlan:plan,requestStyle:style};
                let paused=false;
                try { await illustrationStore.finish(row); storedCount++; }
                catch { paused=true;if(request.illustration.staged)waitingCount++;temporaryPictures.set(source.key, [row,...(temporaryPictures.get(source.key)||[])]); }
                finally{await illustrationStore.render();}
                completed++;
                pending=undefined;
                task=undefined;
                stage('已收到 ' + completed + '/' + draw.count + ' 张',completed,draw.count);
                if (isSelectedFloor(source)) {
                    ++refreshVersion;
                    rows = [row, ...rows.filter(item => item.source === row.source || !item.source)].slice(0,30);
                    paintPreview(row);
                    if (activePage === 'draw' && dialog.open && completed === 1) {
                        field('result').scrollIntoView({block:'nearest'});
                    }
                }
                if(restyle&&!paused&&dialog.open&&valid()){
                    // Opening a completed child must not overwrite an unrelated draft.
                    if(activePage!=='draw'||!isSelectedFloor(source)){
                        go('gallery');
                        if(!field('imageLibrary').open)field('imageLibrary').showModal();
                        await loadImageHistory(row.id);
                        if(valid()&&field('imageLibrary').open){
                            inspect(row);field('historyDetail').scrollIntoView({block:'start'});
                        }
                    }
                }
                if(!paused&&completed===draw.count)mobile?.completed(row);
                if(paused)throw Object.assign(Error('第 '+completed+' 张已回图，后续未提交。'+
                    (waitingCount?'到任务页点「只补保存」。':'原图仅当前页可取，请先下载。')),{illustrationPaused:true});
            }
            const target = !isSelectedFloor(source) && source.index !== null ? '，见' + floorLabel(source.index) + '的历史' : '';
            notify('已生成 ' + completed + ' 张插画' + target + '。' + (waitingCount?'有 '+waitingCount+' 张可到「任务」只补保存。':'')+(storedCount+waitingCount<completed?'另有原图仅当前页可取，请立即下载。':''));
        };
        return finish(signal);
    }

    async function prepareGroup(source,row,ordinals,signal,index){
        const connection=readConnections({vision:true,image:true});
        const selected=selectedDrawingStyle('illustration',connection);
        validateImageConnection(connection);requireCreationArtist(connection,selected);
        source.background=priorContext(context(),source.index,Number(text('contextCount')));
        source.focus='';
        const scope=archiveScope(context()),draw={...readDraw(),count:row.count};
        const reference=await styleImage(selected,connection,signal);
        signal.throwIfAborted();
        if(!matches(source))throw Error('第 '+(index+1)+' 组原文已变化。');
        const planned=await compile(source,connection,signal,readDrawBrief({focus:row.focus}),selected,draw);
        const style=connection.artistString&&!selected?.borrowedFrom?{name:connection.artistString.name,artist:connection.artistString}:selected;
        const {works}=configuredFandomWorks(fandomSetup());
        const plan=scopeFandom(planned,adaptedDrawingCard(source.cardCanon)?[]:works);
        const references=await identityImages(plan,connection,scope,signal,reference);
        const choices=source.moment?.people??[];
        const take=plan.shot;
        const note=['第 '+source.index+' 楼 · 回复 '+(source.swipe+1)+' · 本组 '+row.count+' 张',
            '画面要求　'+(row.focus||'按原文'),'实际选段',...(source.passage.ranges??[source.passage]).map(r=>(r.start+1)+'–'+r.end+'　'+r.text),
            '画风　'+(style?.name||'当前默认画风'),
            '镜头　'+([take?.framing,take?.camera,take?.focus].filter(Boolean).join(' · ')||plan.base),
            ...choices.map(p=>'参考档案　'+p.name+' · '+p.id+' · 第 '+p.floor+' 楼'+
                (p.confirmedAs?.length?' · 对应“'+p.confirmedAs.join('、')+'”':'')),
            source.moment?.unbound?'本组 '+source.moment.unbound+' 处同名引用按未录入处理。':'',
            ...plan.characters.map((p,i)=>[p.label||'人物 '+(i+1),p.outfit,p.pose].filter(Boolean).join(' · ')),
            ...(!choices.length?[source.moment?.enabled?'无可核对的前序档案，按所选内容编写。':'本组未使用档案。']:[]),
            source.moment?.priorIncomplete?'较长前文仅采用最近完整句。':''].filter(Boolean).join('\n');
        const result=[];
        for(const i of ordinals){
            const seed=draw.seed==null?'':(draw.seed+i)%4294967296;
            const request=await prepareImageRequest(connection,plan,style,{...draw,seed},references,reference,signal);
            request.reviewValid=()=>matches(source);
            result.push({request,connection,draw,style,plan,references,note});
        }
        return result;
    }
    async function deliverGroup(item,signal,checkpoint){
        const {entry,source,slot,scope,group,card,label}=item;
        const {request,connection,draw,style,plan,references}=entry;
        const id=slot.id;
        const receipt={id,source,scope,draw,group,checkpoint,plan,style,cardKey:card};
        Object.defineProperty(request,'illustration',{value:receipt});
        stage('正在绘制');
        field('progressText').textContent=entry.label+' · 正在绘制';
        const blob=await generate(connection,connection.imageKey,request,signal,()=>stage('正在接收图片'));
        stage('保存插画');
        const details=await generationDetails(blob,request,connection,draw,plan,style,references);
        const row={...details,id,scope,cardKey:card,seriesId:id,source:source.key,text:source.text,index:source.index,
            scenePacket:source.scenePacket,passage:source.passage,replyRevision:source.replyRevision,readingPolicy:source.readingPolicy,moment:source.moment,group,blob,
            requestPlan:plan,requestStyle:style};
        try{await illustrationStore.finish(row);}
        catch{
            if(!receipt.staged){
                temporaryPictures.set(row.source,[row,...(temporaryPictures.get(row.source)||[])]);
                if(isSelectedFloor(source))paintPreview(row);
                throw Error('本机空间不足，仅当前页可取。请立即下载原图。');
            }
            throw Error('原图已保留。请点击「只取回或补保存」，不会重画已完成的组。');
        }finally{await illustrationStore.render();}
        if(isSelectedFloor(source)&&dialog.open){++refreshVersion;rows=[row,...rows].slice(0,30);paintPreview(row);}
    }
    async function openGroupImage(row){
        go('gallery');field('imageLibrary').showModal();await loadImageHistory(row.id);
        if(row.scope!==archiveScope(context())||row.cardKey!==fandomCardKey(context()))throw Error('请回到原聊天查看。');
        inspect(row);
    }

    async function prepareImageRequest(connection,plan,style,draw,references,reference,signal) {
        requireCreationArtist(connection,style);
        let request=makeImageRequest(connection,plan,style,draw,references,reference);
        applyMossSampler(request,connection.mossSampler);
        applyMossFrame(request,connection.mossFrame,plan.characters?.length);
        if(request.naiParameterDecision && typeof syncNaiAdjustmentUI==='function') {lastNaiParameterDecision=request.naiParameterDecision;syncNaiAdjustmentUI();}
        if (style?.artist) return request;
        connection.naiPreciseReferenceActive=!!(request.body?.parameters?.director_reference_images?.length || request.body?.parameters?.director_reference_images_cached?.length);
        if(connection.preparedVibes?.images?.length)assertNaiVibeCompatible(connection,request);
        if (!Object.hasOwn(connection,'preparedVibes')) {
            if (connection.vibeConfig?.enabled===false) connection.preparedVibes=null;
            else if (connection.vibeConfig && vibeStore && connection.imageProtocol==='nai' && connection.imageModel===MODELS[0]) {
                const saved=await vibeStore.load(), expected=connection.vibeConfig;
                if(expected.enabled && expected.items.some(item=>item.enabled))assertNaiVibeCompatible(connection,request);
                const items=expected.items.map(item=>{
                    const stored=saved.items.find(row=>row.id===item.id);
                    if ((!stored || stored.hash!==item.hash) && item.enabled) throw Error('本任务使用的氛围参考已删除或替换，请重新加入待画清单。');
                    return stored?{...stored,...item}:null;
                }).filter(Boolean);
                connection.preparedVibes=await prepareNaiVibes(connection,{...expected,items},vibeStore,signal);
            } else connection.preparedVibes=vibeView ? await vibeView.prepare({...connection,artistString:undefined},signal) : null;
        }
        signal?.throwIfAborted();
        return applyNaiVibes(request,connection.preparedVibes);
    }
    function sameJobSource(snapshot) {
        if (snapshot.scope!==archiveScope(context())||snapshot.card&&typeof fandomCardKey==='function'&&snapshot.card!==fandomCardKey(context())) return false;
        if (snapshot.kind==='poster') return true;
        return matches(snapshot.source);
    }
    function jobConnection(snapshot) {
        const connection=structuredClone(snapshot.connection), p=connection.imageProtocol;
        attachVisionRetry(connection);
        for (const kind of keyKinds) if (!connection[kind+'Key']) connection[kind+'Key']=readKey(kind,connection[kind+'Base'] || '',generationCategory(connection)==='nai'?'nai':'other');
        const keyKind=p==='comfy'||nativeProtocols.includes(p)?p:connection.imageProvider==='other'?'other':'nai';
        connection.imageKey=connection.imageKey || connection[keyKind+'Key'];
        return connection;
    }
    async function captureDrawingJob(sourceOverride,{automatic=false}={}) {
        const sourcePage=activePage==='tasks'?text('taskSourceKind'):activePage;
        const kind=sourceOverride?'illustration':sourcePage==='poster'?'poster':sourcePage==='comic'?'comic':'illustration';
        const scope=archiveScope(context()), card=fandomCardKey(context()), person=kind==='poster'?text('posterPerson'):undefined;
        const comicInfo=kind==='comic'?comicView.queueSnapshot():null;
        if(kind==='comic' && !comicInfo)throw Error('请先为所选楼层生成漫画分镜。');
        const source=sourceOverride ?? (kind==='poster'?{index:null,text:'',key:'poster',visualText:''}:comicInfo?comicInfo.source:sceneSelection());
        if (kind!=='poster' && source.index===null && !source.manualComic) throw Error('请先选择一条 AI 回复，手写草稿可直接从提示词页出图。');
        const connection=readConnections({vision:checked('useVisionPreset')});
        const style=selectedDrawingStyle(automatic?'':kind,connection), raw={...connection};delete raw.onRequest;
        requireCreationArtist(connection,style);
        if(kind==='illustration'){
            raw.mossFrame=settings().mossFrame||'auto';
            raw.mossSampler=settings().mossSampler||'original';
        }
        if(!style?.borrowedFrom)raw.referenceSettings=referenceSnapshot(style,connection);
        const snapshot={kind,scope,card,source:structuredClone(source),connection:structuredClone(raw),style:structuredClone(style),draw:readDraw(),
            brief:briefRetry && sameFloor(source,briefRetry.source)?structuredClone(briefRetry.values):readDrawBrief(settings().workBrief),
            comicAutoScan:kind==='comic'&&checked('comicAutoScan'),posterBrief:kind==='poster'?text('posterBrief'):undefined,fandomWorks:configuredFandomWorks(fandomSetup()).works};
        if (vibeStore) {
            const state=await vibeStore.load();
            snapshot.connection.vibeConfig={enabled:state.enabled,normalize:state.normalize,items:state.items.map(({id,hash,enabled,strength,informationExtracted})=>({id,hash,enabled,strength,informationExtracted}))};
        }
        let label='第 '+source.index+' 楼剧情插画';
        if (kind==='poster') {
            const approved=portraitView.snapshot();snapshot.plan=approved.result.plan;snapshot.posterDesign=approved.design;
            if(approved.parent)snapshot.posterParent=approved.parent;
            if(approved.style)snapshot.style=structuredClone(approved.style);if(approved.draw)snapshot.draw=structuredClone(approved.draw);
            if(approved.referenceSettings)snapshot.connection.referenceSettings=structuredClone(approved.referenceSettings);
            snapshot.character=portraitArchiveCharacter(await readPosterArchive(person),person);
            label=snapshot.character.name+' · 角色海报';
        } else if (kind==='comic') {
            const info=comicInfo;
            if (!info) throw Error('请先为所选楼层生成漫画分镜。');
            Object.assign(snapshot,info);label='第 '+source.index+' 楼 · '+info.title;
            const baseline=info.generationBaseline;
            if (baseline) {
                const old=redrawConnection(baseline);delete old.onRequest;
                snapshot.connection=structuredClone(old);snapshot.style=structuredClone(baseline.requestStyle);
                delete snapshot.connection.naiParameterDecision;delete snapshot.connection.naiParameterBaseDraw;
                snapshot.draw={...(baseline.naiParameterBaseDraw ?? baseline.draw),count:1,seed:null};
            }
        }
        requireCreationArtist(snapshot.connection,snapshot.style);
        if (!sameJobSource(snapshot)) throw Error('来源已变更，请重新加入待画清单。');
        return {snapshot,label};
    }
    async function prepareJobPlan(snapshot,connection,signal) {
        let style=snapshot.style;
        connection.artistString=style?.artist;
        await prepareArtist(connection,signal,style);
        if (connection.artistString&&!style?.borrowedFrom) style={name:connection.artistString.name,artist:connection.artistString};
        if (!sameJobSource(snapshot)) throw Error('请先打开本任务所属的原聊天和回复版本。');
        if(snapshot.kind==='poster'&&!snapshot.plan)throw Error('旧清单缺少已编写的海报方案，请在海报页重新编写并审阅。');
        const plan=snapshot.plan ?? await compile(snapshot.source,connection,signal,snapshot.brief,style,snapshot.draw);
        signal.throwIfAborted();
        if (!sameJobSource(snapshot)) throw Error('任务来源已变更，本次未提交生图。');
        return {plan,style};
    }
    async function executeDrawingJob(snapshot,signal,task={}) {
        if (!sameJobSource(snapshot)) throw Error('请先打开本任务所属的原聊天和回复版本。');
        const permit=liveAuto.get(snapshot);
        const pending=task.checkpointData?.receiptId;
        if(snapshot.kind!=='comic' && pending){
            if(snapshot.kind==='poster'&&snapshot.card!==fandomCardKey(context()))throw Error('请打开海报所属的原角色卡。');
            const row=await illustrationStore.recover(pending,signal);
            if(snapshot.kind==='poster'&&(row.poster?.scope!==snapshot.scope||row.poster.id!==snapshot.character.id||row.cardKey!==snapshot.card))
                throw Error('补存编号与原海报不符，请核对作品库。');
            const {receiptId,nextSeed,naiParameters,...saved}=task.checkpointData;
            const completed=(saved.completed||0)+1;
            await task.checkpoint({...saved,completed,lastImageId:row.id});
            if(completed<snapshot.draw.count)throw Error('本张已保存。请再次点击开始，审阅余下的图片。');
            notify('原图已经入库，没有重新生成。');return {imageId:row.id};
        }
        const connection=jobConnection(snapshot);
        if(snapshot.kind==='poster'&&JSON.stringify(portraitArchiveCharacter(await readPosterArchive(snapshot.character.id),snapshot.character.id))!==JSON.stringify(snapshot.character))throw Error('本任务角色档案已更新，请重新编写并加入清单。');
        if(task.checkpointData?.referenceImageHash)connection.referenceImageHash=task.checkpointData.referenceImageHash;
        if (snapshot.kind!=='comic' && (Number(task.checkpointData?.completed)||0)>=snapshot.draw.count) return {imageId:task.checkpointData.lastImageId};
        validateImageConnection(connection);
        if (snapshot.kind==='comic') return executeComicJob(snapshot,connection,signal,task);
        let draw={...snapshot.draw}, config=connection;
        if (snapshot.kind==='poster') ({connection:config,draw}=posterOptions(connection,draw,snapshot.posterDesign));
        const reference=await styleImage(task.checkpointData?.style ?? snapshot.style,config,signal);
        const {plan,style}=await prepareJobPlan({...snapshot,plan:task.checkpointData?.plan ?? snapshot.plan,
            style:task.checkpointData?.style ?? snapshot.style},config,signal);
        if(!snapshot.source.moment&&task.checkpointData?.moment)snapshot.source.moment=task.checkpointData.moment;
        let checkpoint={...task.checkpointData,plan,style,...(snapshot.source.moment?{moment:snapshot.source.moment}:{})};
        await task.checkpoint?.(checkpoint);
        const referenceImageHash=config.preparedNaiStyleImageHash || config.preparedStyleImageHash || reference?.sourceHash || config.referenceImageHash;
        if(referenceImageHash) {checkpoint={...checkpoint,referenceImageHash};await task.checkpoint?.(checkpoint);}
        const references=snapshot.kind==='poster'?[]:await identityImages(plan,config,snapshot.scope,signal,reference);
        let last, completed=Number(task.checkpointData?.completed)||0;
        for (let i=completed;i<draw.count;i++) {
            signal.throwIfAborted();if (!sameJobSource(snapshot)) throw Error('任务来源已变更，其余图片已停止。');
            const seed=draw.seed==null?(i===completed && Number.isInteger(checkpoint.nextSeed)?checkpoint.nextSeed:
                host.crypto.getRandomValues(new Uint32Array(1))[0]):(draw.seed+i)%4294967296;
            checkpoint={...checkpoint,completed:i,nextSeed:seed};await task.checkpoint?.(checkpoint);
            const frozen=checkpoint.naiParameters;
            const requestConnection=frozen?{...config,naiParameterDecision:structuredClone(frozen.decision),
                naiParameterBaseDraw:structuredClone(frozen.baseDraw),
                ...(frozen.advanced?{naiAdvanced:structuredClone(frozen.advanced)}:{}),
                naiImportedQuality:frozen.quality?structuredClone(frozen.quality):undefined,naiImportedQualityText:frozen.qualityText}:config;
            const requestDraw=frozen?{...draw,...frozen.decision.effective,seed}:{...draw,seed};
            const request=await prepareImageRequest(requestConnection,plan,style,requestDraw,references,reference,signal);
            if(permit)autoRequests.add(request);
            request.reviewValid=()=> (!permit||permit.valid()) && sameJobSource(snapshot)&&(snapshot.kind!=='poster'||snapshot.card===fandomCardKey(context()));
            request.momentNote=momentLabel(snapshot.source);
            if(snapshot.kind==='poster')request.beforeReviewedSubmit=async()=>{
                if(snapshot.posterParent){
                    const previous=await pictures.getImage(snapshot.posterParent.id);
                    if(!previous?.blob?.size||previous.poster?.id!==snapshot.character.id||previous.scope!==snapshot.scope||previous.cardKey!==snapshot.card||
                        (previous.seriesId||previous.id)!==snapshot.posterParent.seriesId)throw Error('原海报已移除或人物不符，未发起新生成。');
                }
                if(JSON.stringify(portraitArchiveCharacter(await readPosterArchive(snapshot.character.id),snapshot.character.id))!==JSON.stringify(snapshot.character))throw Error('审阅期间角色档案已更新，本轮未提交生图。请重新编写海报。');
            };
            if(request.naiParameterDecision) {
                checkpoint={...checkpoint,naiParameters:{decision:structuredClone(request.naiParameterDecision),baseDraw:structuredClone(request.naiParameterBaseDraw),
                    ...(request.naiAdvanced?{advanced:structuredClone(request.naiAdvanced)}:{}),
                    ...(request.naiImportedQuality?{quality:structuredClone(request.naiImportedQuality)}:{}),
                    ...(request.naiImportedQualityText!==undefined?{qualityText:request.naiImportedQualityText}:{})}};
                await task.checkpoint?.(checkpoint);
            }
            stage('绘制清单任务 · 第 '+(i+1)+' / '+draw.count+' 张');
            const pictureId=uniqueId();
            const poster=snapshot.kind==='poster'?{scope:snapshot.scope,id:snapshot.character.id,name:snapshot.character.name}:undefined;
            const source=poster?JSON.stringify(['poster',snapshot.scope,poster.id]):snapshot.source.key;
            const archiveSnapshot=poster?posterSnapshot(snapshot.character):undefined;
            if(poster&&snapshot.posterParent&&!task.comfyTask){
                const parent=await pictures.getImage(snapshot.posterParent.id);
                if(!parent?.blob?.size||parent.poster?.id!==poster.id||parent.scope!==poster.scope||parent.cardKey!==snapshot.card)
                    throw Error('原海报已移除或人物不符，请重新核对。');
                const prior=parent.promptReview;
                const changes=prior?.fields?revisionInputs(request,prior):null;
                if(changes)applyReviewedPrompts(request,changes.values,config,style);
                await reviewRequests([{request,connection:config,style,reviewKey:[poster.scope,snapshot.card,poster.id,parent.id],
                    label:'海报 · '+poster.name+' · '+poster.id,note:'清单海报另存为新版本，保留原图。',conflicts:changes?.conflicts}],
                    signal,'审阅海报提示词',request.reviewValid);
            }
            Object.defineProperty(request,'illustration',{configurable:true,value:{id:pictureId,source:poster?{key:source,index:null,text:''}:snapshot.source,
                draw:requestDraw,plan,style,scope:snapshot.scope,card:snapshot.card,cardKey:snapshot.card,queue:task,
                ...(poster?{poster,archiveSnapshot,posterDesign:snapshot.posterDesign,previous:snapshot.posterParent}:{})}});
            const blob=await generate(config,config.imageKey,request,signal,()=>stage('读取清单回图'),i===completed?task.comfyTask:undefined);
            const details=await generationDetails(blob,request,config,draw,plan,style,references);
            last={...details,id:pictureId,seriesId:pictureId,scope:snapshot.scope,cardKey:snapshot.card,
                ...(poster&&snapshot.posterParent?{parentId:snapshot.posterParent.id,seriesId:snapshot.posterParent.seriesId}:{}),
                title:poster?.name,poster,source,text:poster?'':snapshot.source.text,index:poster?null:snapshot.source.index,
                scenePacket:snapshot.source.scenePacket,passage:snapshot.source.passage,replyRevision:snapshot.source.replyRevision,readingPolicy:snapshot.source.readingPolicy,moment:snapshot.source.moment,blob,requestPlan:plan,requestStyle:style,...(poster?{archiveSnapshot,posterDesign:structuredClone(snapshot.posterDesign)}:{})};
            try {if(request.illustration)await illustrationStore.finish(last);else await pictures.add(last);}
            catch {temporaryPictures.set(source,[last,...(temporaryPictures.get(source)||[])]);throw Error(request.illustration?.staged?'已回图，到任务页只补保存。':'仅当前页可取，请在图库下载原图。');}
            finally{if(request.illustration)await illustrationStore.render();}
            checkpoint={completed:i+1,lastImageId:last.id,plan,style,...(snapshot.source.moment?{moment:snapshot.source.moment}:{}),...(referenceImageHash?{referenceImageHash}:{})};await task.checkpoint?.(checkpoint);
            if(permit){
                autoStatus('第 '+snapshot.source.index+' 楼已保存 '+(i+1)+' 张');
                if(permit.insert&&permit.valid()){
                    try{
                        const warning=await chatArt.appendAutomatic({floor:snapshot.source.index,label:'剧情插画',asset:'image:'+last.id,blob},permit.valid,
                            (message,step)=>{
                                const line='自动插图 '+step+'/6 · '+message;
                                autoStatus(line);
                                stage(line,step-1,6);
                            });
                        autoStatus(warning||'已插入第 '+snapshot.source.index+' 楼。');
                    }catch(e){
                        const message='已存图库，请核对原楼层。'+e.message;
                        autoStatus(message);
                        notify(message,'warning');
                    }
                }
            }
        }
        if (!last) {notify('这项任务的图片已全部保存，请在图库查看。');return {imageId:task.checkpointData?.lastImageId};}
        if (snapshot.kind==='poster' && snapshot.scope===archiveScope(context())) {posterPreview=last;paintPoster();}
        else if (sameJobSource(snapshot) && isSelectedFloor(snapshot.source)) {rows=[last,...rows].slice(0,30);paintPreview(last);}
        notify(permit?'自动绘图已存入图库。':'清单图片已保存，可查看后确认插入正文。');
        return {imageId:last.id};
    }
    async function executeComicJob(snapshot,connection,signal,task) {
        let record=await pictures.getComic(snapshot.comicSource);
        if(record&&await pictures.comicRecovery?.has(record.historyId))throw Error('请回到原漫画处理待保存画格，未新增生成。');
        const fingerprint=comicFingerprint;
        if (!record || record.historyId!==snapshot.comicHistory || fingerprint(record)!==snapshot.comicFingerprint) throw Error('分镜已变更，请把最新版重新加入清单。');
        if (record.panels.every(panel=>panel.imageId&&!panel.artNeedsUpdate)) return {comicId:record.historyId};
        const baseline=record.generationBaseline ?? record.panels.find(panel=>panel.imageId && panel.generation)?.generation;
        if (baseline) connection.preparedVibes=baseline.preparedVibes ?? baseline.vibeSnapshot ?? null;
        const reference=await styleImage(snapshot.style,connection,signal);
        connection.artistString=snapshot.style?.artist;await prepareArtist(connection,signal,snapshot.style);
        const style=connection.artistString&&!snapshot.style?.borrowedFrom?{name:connection.artistString.name,artist:connection.artistString}:snapshot.style;
        delete connection.naiParameterDecision;delete connection.naiParameterBaseDraw;
        const options={connection,draw:snapshot.draw,style,reference,parameterReplay:false,scope:snapshot.scope,cardKey:snapshot.card,fandomWorks:snapshot.fandomWorks,source:snapshot.source};
        const spec=comicSpec(record.layout,record.pages,record),reviewedPanels=new Map(),entries=[];
        if(!task.comfyTask&&!task.submissionUnknown){
            for(let i=0;i<record.panels.length;i++){
                const panel=record.panels[i];if(panel.imageId&&!panel.artNeedsUpdate)continue;
                const progress=task.checkpointData??{},frozen=progress.panelId===panel.id?progress.naiParameters:undefined;
                const seed=snapshot.draw.seed??(progress.panelId===panel.id&&Number.isInteger(progress.panelSeed)?progress.panelSeed:host.crypto.getRandomValues(new Uint32Array(1))[0]);
                const replay=frozen?{...connection,naiParameterDecision:structuredClone(frozen.decision),naiParameterBaseDraw:structuredClone(frozen.baseDraw),
                    ...(frozen.advanced?{naiAdvanced:structuredClone(frozen.advanced)}:{}),naiImportedQuality:frozen.quality?structuredClone(frozen.quality):undefined,naiImportedQualityText:frozen.qualityText}:connection;
                const local={...options,connection:replay,parameterReplay:!!frozen,draw:{...snapshot.draw,...(frozen?frozen.decision.effective:{}),seed}},pending={};
                const prepared=await prepareComicPanel(panel,spec.cells[i%spec.cells.length],i,local,signal,pending);reviewedPanels.set(i,pending);entries.push({...prepared,label:'清单漫画第 '+(i+1)+' 格'});
            }
            await reviewRequests(entries,signal,'审阅清单漫画 · 整批画格',()=>sameJobSource(snapshot));
        }
        let first=true;
        for (let i=0;i<record.panels.length;i++) {
            const panel=record.panels[i];if (panel.imageId&&!panel.artNeedsUpdate) continue;
            signal.throwIfAborted();if (!sameJobSource(snapshot)) throw Error('漫画来源已变更，其余画格已停止。');
            const progress=task.checkpointData ?? {}, done=record.panels.filter(row=>row.imageId&&!row.artNeedsUpdate).length;
            if (first && (task.comfyTask || task.submissionUnknown) && progress.panelId && progress.panelId!==panel.id) {
                throw Error('原待取回画格已变更，请先核对服务端结果，再把当前分镜重新加入清单。');
            }
            const baseSeed=reviewedPanels.get(i)?.prepared?.draw?.seed??(snapshot.draw.seed==null?(progress.panelId===panel.id && Number.isInteger(progress.panelSeed)?progress.panelSeed:
                host.crypto.getRandomValues(new Uint32Array(1))[0]):snapshot.draw.seed);
            const frozen=progress.panelId===panel.id?progress.naiParameters:undefined;
            const panelCheckpoint={completed:done,panelId:panel.id,panelSeed:baseSeed,...(frozen?{naiParameters:frozen}:{})};
            await task.checkpoint?.(panelCheckpoint);
            options.connection=frozen?{...connection,naiParameterDecision:structuredClone(frozen.decision),naiParameterBaseDraw:structuredClone(frozen.baseDraw),
                ...(frozen.advanced?{naiAdvanced:structuredClone(frozen.advanced)}:{}),
                naiImportedQuality:frozen.quality?structuredClone(frozen.quality):undefined,naiImportedQualityText:frozen.qualityText}:connection;
            options.draw={...snapshot.draw,...(frozen?frozen.decision.effective:{}),seed:baseSeed};
            options.beforeGenerate=async request=>{
                if(request.naiParameterDecision)await task.checkpoint?.({...panelCheckpoint,naiParameters:{decision:structuredClone(request.naiParameterDecision),baseDraw:structuredClone(request.naiParameterBaseDraw),
                    ...(request.naiAdvanced?{advanced:structuredClone(request.naiAdvanced)}:{}),
                    ...(request.naiImportedQuality?{quality:structuredClone(request.naiImportedQuality)}:{}),
                    ...(request.naiImportedQualityText!==undefined?{qualityText:request.naiImportedQualityText}:{})}});
            };
            const pending=reviewedPanels.get(i)??{};pending.task=first?task.comfyTask:undefined;first=false;
            const store=pictures.comicRecovery;
            if(store)pending.delivery={store,key:snapshot.comicSource,record,index:i,cardKey:snapshot.card,
                reply:snapshot.source.replyRevision,task:pending.task,valid:()=>sameJobSource(snapshot)};
            let result;
            try{
                result=await drawComicPanel(panel,spec.cells[i%spec.cells.length],i,options,signal,pending);
                if(result.ticket)record=await store.finish(pending.delivery,result.ticket,panel,result.generation);
            }catch(error){
                if(store&&await store.has(record.historyId)){
                    comicView.invalidate();if(activePage==='comic')await comicView.refresh(true);
                    throw Error('本批已暂停。请回到原漫画处理第 '+(i+1)+' 格，未追加生成。');
                }
                throw error;
            }
            if(!result.ticket){
                const imageId=uniqueId();
                const next={...record,scope:snapshot.scope,cardKey:snapshot.card,retentionManaged:true,
                    generationBaseline:record.generationBaseline ?? result.generation,
                    panels:record.panels.map((row,index)=>index===i?{...row,imageId,artNeedsUpdate:false,priorVersions:revisionArchive(row),previousImageId:row.imageId,
                        previousGeneration:row.generation,previousLetterAreas:row.letterAreas,letterAreas:undefined,generation:result.generation}:row)};
                try {record=await pictures.commitComic(snapshot.comicSource,next,record.revision,[[imageId,result.blob]]);}
                catch(error) {
                    const recovered={...result.generation,id:imageId,seriesId:imageId,scope:snapshot.scope,cardKey:snapshot.card,
                        source:snapshot.source.key,text:snapshot.source.text,index:snapshot.source.index,passage:snapshot.source.passage,
                        title:'漫画第 '+(i+1)+' 格 · 保存恢复',blob:result.blob,date:Date.now(),retentionManaged:false,
                        comicRecovery:{historyId:record.historyId,panelId:panel.id}};
                    try {await pictures.add(recovered);} catch {temporaryPictures.set(recovered.source,[recovered,...(temporaryPictures.get(recovered.source)||[])]);}
                    throw Error('画格已回图，但漫画保存失败；原图已保留在插图库，请核对分镜后再处理。'+error.message);
                }
            }
            await task.checkpoint?.({completed:done+1,lastPanelId:panel.id});
            if(snapshot.comicAutoScan && panel.letters.some(letter=>letter.text.trim())) {
                try {
                    const [letterAreas]=await scanComicPageArt([result.blob],signal,[{characters:panel.scene.characters.map(role=>({id:role.id,name:role.label,appearance:role.positive,pose:role.pose})),letters:panel.letters}],connection);
                    if(!sameJobSource(snapshot))throw Error('漫画来源已改变。');
                    record=await pictures.commitComic(snapshot.comicSource,{...record,panels:record.panels.map(row=>row.id===panel.id?{...row,letterAreas}:row)},record.revision,[]);
                } catch(error) {signal.throwIfAborted();setStatus('画格已保存，自动落字识别未完成：'+error.message,'warning');}
            }
        }
        comicView.invalidate();if (activePage==='comic') await comicView.refresh(true);
        notify('清单漫画已保存，可在漫画库确认插入正文。');return {comicId:record.historyId};
    }
    async function prepareAutomaticDrawing(source,signal) {
        const options=autoOptions(),scope=archiveScope(context());
        if(direct(options)){
            const skip=gate(autoHistory,scope,source,context().chat,options);
            if(skip){autoStatus('跳过 · '+skip);return null;}
        }
        const prepared=await captureDrawingJob(source,{automatic:true});
        if(direct(options)){
            const c=jobConnection(prepared.snapshot);
            if(!['gemini','comfy'].includes(c.imageProtocol))throw Error('自动提交仅支持 Gemini 原生或 ComfyUI，请先切换连接。');
            validateImageConnection(c);
            if(!c.visionKey||!c.visionModel)throw Error('请先配置提示词模型。');
            if(options.mode==='smart'){
                autoStatus('正在判断是否值得绘制…');
                const draw=await run(next=>shouldIllustrate(c,source,next),true,signal);
                if(!draw){autoStatus('跳过 · 本轮没有突出画面');return null;}
            }
            signal.throwIfAborted();
            if(!sameJobSource(prepared.snapshot))return null;
            prepared.snapshot.draw.count=Math.max(1,Math.min(4,Math.floor(Number(options.count)||1)));
            prepared.policy=JSON.stringify(options);
        }
        prepared.snapshot.automatic=true;prepared.snapshot.source.automatic=true;
        await run(async next=>{
            const connection=jobConnection(prepared.snapshot);
            // No image preparation, upload or generation until the user starts this draft.
            const result=await prepareJobPlan(prepared.snapshot,connection,next);
            prepared.snapshot.plan=result.plan;prepared.snapshot.style=result.style;
            if (isSelectedFloor(source)) setDraft(result.plan,source,true,result.style);
        },true,signal);
        prepared.label='第 '+source.index+' 楼 · 已准备画面';

        return prepared;
    }
    async function openDrawingFloor({index,source,kind,validate}) {
        if (job || dialog?.open) throw Error('请先完成或关闭正在编辑的任务。');
        const result=open();
        if (!result.ok) throw Error(result.error);
        await floorsReady;
        validate();
        if (![...field('floor').options].some(option=>option.value===String(index))) throw Error('原楼层已失效，请重新选择。');
        closePassagePicker();comicPicker.close();
        pickedPassage=null;
        if (kind==='draw' && activePage==='comic')go('draw');
        if (kind==='comic' && checked('comicManual')) {
            rememberComicInputs();field('comicManual').checked=false;syncComicManual();
        }
        if(kind==='comic')manualComicSource=null;
        field('mode').value='scene';field('floor').value=String(index);
        await refresh();
        if(disposed || !dialog?.open)return;
        validate();
        if(job || !isSelected(source))throw Error('原楼层或选择已变更，请重新选择。');
        if(kind==='comic'){go('comic');return;}
        groups.single();go('draw');showSource(source);beginIllustration();
    }
    async function selectInlineDrawing({index,passage,queue,source:origin}) {
        if (job) throw Error('请等待当前任务完成后再选择新的正文。');
        const result=open();if (!result.ok) throw Error(result.error);
        await floorsReady;
        if(!dialog?.open||!matches(origin))throw Error('打开工坊时聊天或回复版本已变化，请重新选择正文。');
        field('mode').value='scene';field('floor').value=String(index);await refresh();
        const current=sourceAt(context(),index);
        if(!sameFloor(current,origin))throw Error('打开工坊时聊天或回复版本已变化，请重新选择正文。');
        const source=withPassage(current,passage);
        pickedPassage=source;groups.single();go('draw');showSource(source);
        if (queue) {const entry=await captureDrawingJob(source);queueView.add(entry.snapshot,entry.label);}
        else beginIllustration();
    }
    function canSwap(row){
        try {restyleSource(row,context());return true;}catch{return false;}
    }
    async function latestInReply({source,scope}){
        const cardKey=fandomCardKey(context());
        const list=await pictures.list({...source,scope,cardKey});
        return list.find(canSwap)?.id;
    }
    async function compareVersion(row,selected){
        if(!row?.parentId||!canSwap(row)||stylePicker.active)return;
        const [before,after]=await Promise.all([pictures.getImage(row.parentId),pictures.getImage(row.id)]);
        if(!before?.blob?.size||!after?.blob?.size||before.id!==row.parentId||after.id!==row.id||
            after.parentId!==before.id||after.seriesId!==(before.seriesId||before.id)||
            before.scope!==after.scope||before.cardKey!==after.cardKey||restyleStamp(row)!==restyleStamp(after))
            throw Error('找不到对应的原版本，未替换当前插画。');
        await stylePicker.compare(before,after,()=>!disposed&&dialog.open&&selected()===row&&canSwap(after));
    }
    let choosing=false;
    async function swapStyle(id,placement){
        if(choosing||disposed||job)return;
        choosing=true;
        try {
            const owner=archiveScope(context()),card=fandomCardKey(context());
            const check=()=>{
                if(disposed||owner!==archiveScope(context())||card!==fandomCardKey(context()))
                    throw Error('已换聊天或角色卡，请回到原聊天重新选择。');
                placement?.();
            };
            const row=await pictures.getImage(id);
            check();
            if(row?.id!==id)throw Error('本机没有这张原图，请重新选择。');
            const source=restyleSource(row,context()),stamp=restyleStamp(row);
            if(source.index===null)Object.assign(source,{scope:owner,restyleManual:true});
            if(!dialog)build();
            const fingerprint=await fingerprintReference(row.blob,host.crypto);
            check();
            const original=redrawConnection(row);
            validateImageConnection(original);
            const current=readConnections();
            if(['imageBase','imageProvider','imageProtocol','imageModel'].some(k=>original[k]!==current[k]))
                throw Error('请在设置切回原图的生图类型和型号（'+row.model+'），或从原文新建插画。');
            const choices=()=>styleOptions(savedStyles(),savedArtists(),original);
            const selected=await stylePicker.pick({row,config:original,options:choices()});
            if(!selected||disposed)return;
            const valid=()=>{
                try{
                    check();
                    if(!sameRoute(current,readConnections())||!sameRoute(original,redrawConnection(row)))return false;
                    if(selected.kind==='custom')return true;
                    const match=choices().find(o=>o.kind===selected.kind&&o.id===selected.id);
                    return !!match&&!match.disabled&&JSON.stringify(match.style)===JSON.stringify(selected.style);
                }catch{return false;}
            };
            const verify=async()=>{
                const saved=await pictures.getImage(id);
                check();
                restyleSource(saved,context());
                if(fingerprint)await fingerprintReference(saved.blob,host.crypto,fingerprint);
                if(stamp!==restyleStamp(saved)||!valid())throw Error('原图、画风或连接已改变，请重新选择并审阅。');
            };
            await verify();
            const connection=applyRestyle(original,selected);
            const restyle={style:selected.style,connection,valid,verify,from:styleTitle(row)};
            if(job)throw Error('已有绘图任务，请完成后再选择。');
            try{await run(signal=>illustrate(signal,{source,previous:row,restyle}),true);}
            catch(error){
                if(!disposed&&!dialog.open&&error.code!=='PROMPT_REVIEW_CANCELLED'&&!checked('toasts'))
                    feedback.notice(error.message,'warning','插画换画风');
            }
        }finally{choosing=false;}
    }

    async function handleInlineImage({action,entry,messageIndex,check}) {
        if(action==='restyle')return swapStyle(entry.asset.slice(6),check);
        if (job) throw Error('请等待当前绘图任务完成。');
        const result=open();if (!result.ok) throw Error(result.error);
        if (action==='remove'||action==='move') return chatArt.open({manage:true,label:entry.label || '正文配图',asset:entry.asset,floor:messageIndex,
            load:()=>{throw Error('请从图库选择原图后再插入。');}});
        const inlineScope=archiveScope(context());
        await floorsReady;
        if(!dialog?.open||archiveScope(context())!==inlineScope)return;
        if (!entry.asset?.startsWith('image:')) {go('gallery');field('openComicLibrary').click();return;}
        const row=await pictures.getImage(entry.asset.slice(6));
        if(!dialog?.open||archiveScope(context())!==inlineScope)return;
        if (!row?.blob) throw Error('这张图的本机原图已不存在，可从正文查看服务器图片。');
        detail=row;
        if (action==='redraw') {
            if (row.regionEdit) return imageEditor.open(row);
            if (row.poster) {go('poster',row.poster.id);return run(signal=>drawPoster(signal,row));}
            openHistorySource(row);return run(signal=>illustrate(signal,{previous:row}));
        }
        go('gallery');field('imageLibrary').showModal();await loadImageHistory(row.id);inspect(row);
        if (action==='edit') {if(row.regionEdit)return imageEditor.open(row);openHistoryRevision(false);}
    }
    async function generateRegionEdit(args,signal) {
        const connection=redrawConnection(args.row);
        const instruction=await prepareEditInstruction(connection,args.instruction,signal);
        const request=await makeInpaintRequest(connection,{...args,instruction});
        stage('等待局部修图回图');
        const blob=await generate(connection,connection.imageKey,request,signal,()=>stage('读取局部修图回图'));
        return {blob,request,connection};
    }
    async function storeRegionEdit(result,args) {
        const previous=args.row;
        const details=await generationDetails(result.blob,result.request,result.connection,previous.draw || readDraw(),previous.requestPlan || {characters:[]},previous.requestStyle,[]);
        const row={...previous,...details,id:uniqueId(),parentId:previous.id,seriesId:previous.seriesId || previous.id,model:previous.model,editModel:result.request.model,
            scope:previous.scope,cardKey:previous.cardKey,
            blob:result.blob,requestPlan:previous.requestPlan,requestStyle:previous.requestStyle,
            regionEdit:{instruction:args.instruction,strength:args.strength,originalId:previous.id},date:Date.now()};
        if (previous.comicTarget) await comicView.saveImageEdit(previous.comicTarget,row);
        else {await pictures.add(row);if (row.poster) {posterPreview=row;paintPoster();}else {rows=[row,...rows];paintPreview(row);}}
        notify('局部修图已另存新版本，原图保留。');
    }
    function captureStyleProfile() {
        const connection=readConnections(), style=selectedDrawingStyle();
        if(connection.generationCategory)assertGenerationCategory(connection,connection.generationCategory);
        if (connection.imageProtocol==='comfy') connection.comfyProfileId=settings().activeComfyProfile;
            const keys=['imageProtocol','imageProvider','imageModel','naiModel','comfyPromptMode','otherSize','otherReply',
            ...nativeProtocols.flatMap(protocol=>[protocol+'Aspect',protocol+'Resolution',protocol+'Quality',protocol+'Watermark']),
            'naiReference','referenceSettings','geminiTransport','comfyWorkflow','comfyProfileId','naiRelayTransport','naiRelayPayload','naiAdvanced','naiAdjustment','naiImportedQuality','naiImportedQualityText'];
        return {style:style?.artist ? {kind:'artist',id:style.artist.id} : style?.reference ?
            {kind:'reference',id:style.id} : {kind:'default'},
            connection:structuredClone(Object.fromEntries(keys.filter(key=>connection[key]!==undefined).map(key=>[key,connection[key]]))),draw:readDraw(),
            ...(style && !style.artist && !style.reference ? {accent:{name:style.name,color:style.color,light:style.light}} : {})};
    }
    function applyStyleProfile(snapshot,meta={}) {
        if(meta.reason==='bound') {
            if(snapshot.connection?.imageProtocol==='nai' && typeof currentNaiAdjustment==='function') {syncNaiAdjustmentUI();return {deferred:true,mode:currentNaiAdjustment().mode};}
            if(snapshot.connection?.naiAdvanced && typeof storeNaiAdvanced==='function')storeNaiAdvanced(snapshot.connection.naiAdvanced);
            if(snapshot.accent)(settings().recipeAccents ??= {})[activeRecipeRoute()]=structuredClone(snapshot.accent);
            setDraw(snapshot.draw);saveDraw();syncImageFields();populateStyles();return;
        }
        applyingProfile=true;
        try {
            const {connection,style,draw}=snapshot, p=connection.imageProtocol, saved=settings();
            if(generationCategories) {
                captureCurrentCategory();
                const target=generationCategory(connection);
                if(target==='nai')throw Error('此版本已停用 NovelAI 生图。');
                restoreGenerationCategory(selectGenerationCategory(generationCategories,target,defaults,
                    target==='nai'?{naiService:connection.imageProvider==='official'?'official':'relay'}:{}));
            }
            field('imageProvider').value=p==='comfy'?'comfy':p==='nai' && connection.imageProvider==='official'?'official':'other';
            if (p!=='comfy') field('otherProtocol').value=p;
            if (p==='nai') {
                field('naiModel').value=connection.naiModel || connection.imageModel;
                if (connection.imageProvider!=='official') {
                    field('otherModel').value=connection.imageModel;
                    if(connection.naiRelayTransport) {
                        field('otherProtocol').value='openai';
                        const key=openAIReferenceBindingKey(),mode=connection.naiRelayTransport==='native'?'nai-native':connection.naiRelayTransport==='stream'?'nai-stream':connection.naiRelayPayload==='nai-extension'?'nai-envelope':'nai-json';
                        saved.otherReferenceBinding=key?{key,mode}:null;
                    } else if(saved.otherReferenceBinding?.key===openAIReferenceBindingKey() && saved.otherReferenceBinding.mode?.startsWith('nai-'))saved.otherReferenceBinding=null;
                }
            } else if (nativeProtocols.includes(p)) {
                if(p==='gemini')field('geminiTransport').value=connection.geminiTransport ?? 'interactions';
                field(p+'Model').value=connection.imageModel;
                syncImageFields();
            }
            else if (p==='openai') field('otherModel').value=connection.imageModel;
            for (const key of ['comfyPromptMode','otherSize','otherReply','geminiTransport',...nativeProtocols.flatMap(protocol=>[protocol+'Aspect',protocol+'Resolution',protocol+'Quality',protocol+'Watermark'])]) {
                if (connection[key]!==undefined) field(key).value=connection[key];
            }
            if (p==='comfy' && connection.comfyWorkflow) {
                const existing=saved.comfyProfiles?.find(row=>row.id===connection.comfyProfileId &&
                    JSON.stringify(row.workflow)===JSON.stringify(connection.comfyWorkflow) && row.promptMode===connection.comfyPromptMode);
                if (existing) applyComfyProfile(saved,existing.id);
                else {
                    saved.activeComfyProfile='';saved.comfyWorkflow=structuredClone(connection.comfyWorkflow);
                    saved.comfyPromptMode=connection.comfyPromptMode || 'tags';
                    captureCurrentComfyProfile(saved,uniqueId);
                }
                showComfyWorkflow(saved.comfyWorkflow);
            }
            if(p==='nai')saved.naiAdjustment=normalizeNaiAdjustment(connection.naiAdjustment) ?? {version:1,mode:'manual'};
            if(p==='nai' && typeof storeNaiAdvanced==='function')storeNaiAdvanced(connection.naiAdvanced ?? {});
            if (connection.naiReference) {
                saved.naiReference=structuredClone(connection.naiReference);
                field('naiReferenceEnabled').checked=!!connection.naiReference.enabled;
                for (const [key,input] of Object.entries(naiRefInputs)) field(input).value=connection.naiReference[key] ?? NAI_REFERENCE_DEFAULTS[key];
            }
            (saved.artistByProtocol ??= {})[p]=style.kind==='artist'?style.id:'';
            saved.selectedStyle=style.kind==='reference'?style.id:'';
            clearRecipeStyle(); draftStyle=undefined; draftReference=undefined; field('applyStyle').checked=true;
            if (snapshot.accent) (saved.recipeAccents ??= {})[activeRecipeRoute()]=structuredClone(snapshot.accent);
            setDraw(draw);saveDraw();
            for (const key of Object.keys(defaults)) saved[key]=text(key);
            save();syncImageFields();populateStyles();
            if(connection.referenceSettings) {setNaiStyleOptions(connection.referenceSettings.naiStyleReference,connection.referenceSettings.sendOriginal);field('sendStyleOriginal').checked=connection.referenceSettings.sendOriginal;if(p==='nai')saveNaiStyleOptions();else saveOriginalStyleOption();}
            comfyProfiles?.refresh();
        } finally {applyingProfile=false;}
    }
    function galleryFilter(kind) {
        const prefix=kind==='comic'?'comicHistory':'imageHistory';
        const scopeFilter=field(prefix+'Scope').value;
        return {...(kind==='image'?{media:text('imageHistoryKind')}:{}),
            ...(scopeFilter==='chat'?{scope:archiveScope(context())||'no-open-room'}:{}),
            ...(['current','chat'].includes(scopeFilter)?{cardKey:fandomCardKey(context()),
            cardScope:JSON.stringify([context().groupId ?? null,context().characterId ?? null])}:{}),
            query:text(prefix+'Search'),favorite:checked(prefix+'Favorites') || undefined};
    }
    function restoreWorkbenchSettings() {
        const stored=settings();
        activeNaiAdvancedModel=undefined;lastNaiParameterDecision=undefined;
        if(!stored.naiAdjustment)stored.naiAdjustment={version:1,mode:'manual'};
        generationCategories=null;
        genericKeyOwner=genericOwner(stored);categoryKeys.migrateOther(stored.otherBase || '',genericKeyOwner);
        const dependent=new Set(nativeProtocols.flatMap(protocol=>[protocol+'Aspect',protocol+'Resolution']));
        for (const [key,value] of Object.entries(defaults)) if (!dependent.has(key)) field(key).value=stored[key] ?? value;
        for (const protocol of nativeProtocols) {
            const allowed=nativeImageOptions(protocol,text(protocol+'Model'));
            for (const [suffix,values] of [['Aspect',allowed.aspects],['Resolution',allowed.resolutions]]) {
                const name=protocol+suffix,select=field(name),value=stored[name] ?? defaults[name];
                select.replaceChildren(...values.map(item=>new Option(item==='auto'?'自动':item,item)));
                select.value=values.includes(value)?value:values.includes(defaults[name])?defaults[name]:values[0];
            }
        }
        for (const kind of keyKinds) field(kind+'Key').value=readKey(kind,text(kind+'Base'));
        field('applyStyle').checked=true;draftStyle=undefined;draftReference=undefined;
        setNaiStyleOptions(stored.naiStyleReference,stored.sendNaiStyle===true);
        setDraw(stored.draw);initializeGenerationCategories();syncImageFields();populateStyles();showArtistEditor(currentArtist()?.id);
        for (const key of Object.keys(DRAW_BRIEF_FIELDS)) field('queueBrief-'+key).value=stored.workBrief?.[key] ?? '';
        showTaskPreset();showComfyWorkflow(stored.comfyWorkflow);comfyProfiles?.refresh();styleProfiles?.refresh();queueView?.refresh();
        automatic?.settingsChanged();void vibeView?.refresh();comicView.invalidate();void refresh(true);
    }
    let scanConfig,mobile;
    const archive=archiveService({host,context,access:profileStore(host),vision:()=>readConnections({vision:true}),scan:()=>scanConfig.resolve(),
        settings,save,changed:t=>mobile?.archiveStatus(t)});
    const profiles=createProfiles({host,field,context,downloadBlob,scanConnection:()=>scanConfig.resolve(),scanLimit:()=>settings().visionRetryLimit??5,connection:()=>readConnections({vision:true})});
    const restoreLegacyButtons=wandOnly(document);
    function initializeWorkbench() {
        styleProfiles=createStyleProfilesView({host,field,settings,save,capture:captureStyleProfile,onApply:applyStyleProfile,
            cardKey:()=>fandomCardKey(context()),uniqueId,confirm:feedback.confirm,status:setStatus,busy:()=>!!job});
        const journal=queueJournal({host,key:id+'-work-queue',settings,save});
        workQueue=createWorkQueue({execute:(snapshot,signal,task)=>run(async next=>{
            const permit=autoTickets.get(task.id);autoTickets.delete(task.id);
            const source=await rehydrateTask(host,snapshot,context,readConnections,task,pictures);
            if(permit&&!task.restored){
                if(!permit.valid())throw Error('自动绘图设置或原文已变化。');
                liveAuto.set(source,permit);
            }
            next.throwIfAborted();return executeDrawingJob(source,next,task);
        },true,signal,true),uniqueId,...journal});
        automatic=createAutomaticDrawing({host,context,settings:()=>({...autoOptions(),prepare:autoOptions().prepare===true&&!workQueue.isPaused(),generate:true}),isBusy:()=>!!job,
            onPrepare:prepareAutomaticDrawing,onGenerate:prepared=>{
                if(prepared.policy){
                    const s=prepared.snapshot,options=autoOptions();
                    const epoch=autoEpoch;const valid=()=>epoch===autoEpoch&&!disposed&&direct(autoOptions())&&JSON.stringify(autoOptions())===prepared.policy&&sameJobSource(s);
                    if(!valid()||workQueue.isPaused())return;
                    const id=uniqueId();
                    autoTickets.set(id,{valid,insert:options.insert===true});
                    try{workQueue.enqueue(s,{label:prepared.label,id,held:false});}
                    catch(e){autoTickets.delete(id);throw e;}
                    remember(autoHistory,s.scope,s.source);autoStatus('第 '+s.source.index+' 楼已加入自动绘图队列');return;
                }
                workQueue.enqueue(prepared.snapshot,{label:prepared.label,held:true});notify('自动草稿已加入待审阅清单，确认后才会生图。');},
            onError:error=>{autoStatus(error.message);notify('自动画面 · '+error.message,'warning')}});
        void illustrationStore.mount(field('pendingImages'));
        queueView=createWorkQueueView({host,field,queue:workQueue,matches:s=>belongsToChat(s,context()),capture:()=>captureDrawingJob(),settings,saveSettings:save,
            onAutomaticChange:()=>{
                autoEpoch++;autoTickets.clear();automatic.settingsChanged();

            },onError:error=>notify(error.message,'warning'),confirm:feedback.confirm});
        comfyParameters=createComfyParametersView({host,field,workflow:()=>settings().comfyWorkflow,scope:comfyParameterScope,onLoadMetadata:()=>run(checkCurrentComfy),busy:()=>!!job,status:setStatus,onApply:next=>{
            settings().comfyWorkflow=next;captureCurrentComfyProfile(settings(),uniqueId);save();
            showComfyWorkflow(settings().comfyWorkflow);comfyProfiles?.refresh();syncImageFields();
        }});
        comfyProfiles=createComfyProfilesView({host,field,settings,save,run,status:setStatus,uniqueId,confirm:feedback.confirm,
            connection:()=>({base:text('comfyBase'),key:text('comfyKey')}),onApply:({workflow,promptMode})=>{
                field('comfyPromptMode').value=promptMode;showComfyWorkflow(workflow);syncImageFields();}});
        vibeStore=createNaiVibeStore(host);
        vibeView=createVibeView({host,field,store:vibeStore,connection:()=>applyDraftReference(readConnections(),chosenArtStyle()),run,busy:()=>!!job,
            confirm:feedback.confirm,status:setStatus,download:downloadBlob,referenceGuard:guardVibeReference,onChange:syncArtistChoice});
        storageView=createStorageView({host,field,library:pictures,settings,save,
            replaceSettings:next=>{context().extensionSettings[id]=next;save();},download:downloadBlob,
            confirm:feedback.confirm,changed:change=>{
                if (change?.settings) restoreWorkbenchSettings();
                else {comicView.invalidate();if (field('imageLibrary').open) void loadImageHistory();}
            },context,busy:()=>!!job});
        imageEditor=createImageEditor({host,field,busy:()=>!!job,run,
            connection:row=>redrawConnection(row),generateEdit:generateRegionEdit,onResult:storeRegionEdit,status:setStatus});
        for (const view of [styleProfiles,queueView,comfyProfiles,storageView,vibeView,imageEditor]) view.bind();
        automatic.bind();void styleProfiles.syncCard();
    }

    function action(key, fn) {
        field(key).onclick = async () => {
            try { await fn(); }
            catch(error) { notify(error.message,'error'); }
        };
    }
    let initStage='创建界面', building=false;
    function build() {
        if(building)throw Error('工坊正在初始化');
        building=true;
        try { assemble(); }
        catch {
            const message='AVS R3 初始化失败（'+initStage+'），请重新打开工坊。';
            console.warn(message);
            try { api.dispose(); } finally {
                dialog?.remove();entry?.remove();
                if(host[slot]===api)delete host[slot];
                if(host[legacy]===api)delete host[legacy];
                // Fresh controllers, with no recursive warm-up or task retry.
                installStudio(host,owner,kind,css,false);
            }
            throw Error(message);
        } finally { building=false; }
    }
    function assemble() {
        dialog = document.createElement('dialog');
        dialog.id = id;
        // Replacing a primary button with progress controls must not turn
        // the second tap into Cancel. This does not touch host controls.
        let press;
        dialog.addEventListener('click',event=>{
            if(!event.detail)return;
            const btn=event.target.closest?.('button');
            if(!btn)return;
            if(press&&btn!==press.btn&&event.timeStamp-press.when<420&&
                Math.hypot(event.clientX-press.x,event.clientY-press.y)<18&&
                (btn===field('cancel')||btn.closest('[data-field=actionDock]'))){
                event.preventDefault();event.stopImmediatePropagation();return;
            }
            press={btn,when:event.timeStamp,x:event.clientX,y:event.clientY};lastStudioTap={when:press.when,x:press.x,y:press.y};
        },true);
        dialog.setAttribute('aria-label','AVS 视觉工坊');
        dialog.innerHTML = workshopPanel(SAMPLERS);
        for(const n of dialog.querySelectorAll('[data-field]'))if(!fields.has(n.dataset.field))fields.set(n.dataset.field,n);
        document.body.append(dialog);
        initStage='加载设置与连接';
        sharedTheme.mount(field('themeSettings'));
        navigation=dialog.avsJourney=setupNavigation({host,dialog,field,scope:()=>{
            const ctx=context(),scope=archiveScope(ctx);
            return scope?JSON.stringify([scope,fandomCardKey(ctx)]):null;
        }});
        for (const key of STYLE_FIELDS) {
            const label = document.createElement('label');
            label.textContent = styleNames[key];
            const input = document.createElement('input');
            input.dataset.field = 'style-' + key;
            input.dataset.lock = '';
            input.maxLength = 340;
            label.append(input); field('styleFields').append(label);
        }
        for (const key of REFERENCE_TECHNIQUE_FIELDS) {
            const label=document.createElement('label'); label.textContent=techniqueNames[key];
            const input=document.createElement('textarea'); input.rows=2; input.maxLength=480;
            input.dataset.field='technique-'+key; input.dataset.lock='';
            label.append(input); field('styleTechniques').append(label);
        }
        for (const key of REFERENCE_SIGNATURE_FIELDS) {
            const label=document.createElement('label'); label.textContent=signatureNames[key];
            const input=document.createElement('textarea'); input.rows=2; input.maxLength=300;
            input.dataset.field='signature-'+key; input.dataset.lock='';
            label.append(input); field('styleSignature').append(label);
        }
        const stored = settings();
        if(!stored.naiAdjustment) {
            const legacy=!!stored.draw || !!stored.naiAdvanced || !!stored.naiAdvancedByModel || !!stored.artistStrings?.length || !!stored.generationCategories;
            stored.naiAdjustment={version:1,mode:legacy?'manual':'auto'};save();
        }
        for (const key of Object.keys(DRAW_BRIEF_FIELDS)) {
            field('queueBrief-'+key).value=stored.workBrief?.[key] ?? '';
            field('queueBrief-'+key).onchange=()=>{
                settings().workBrief=readDrawBrief(Object.fromEntries(Object.keys(DRAW_BRIEF_FIELDS).map(name=>[name,text('queueBrief-'+name)])));save();
            };
        }
        revisions.bind();
        field('taskPreset').onchange = showTaskPreset;
        for(const [key,name] of Object.entries({creative:'knowledgeCreative',aesthetic:'knowledgeAesthetic',reference:'knowledgeReference'})) {
            field(name).checked=stored.knowledgeSettings?.[key]!==false;
            field(name).onchange=()=>{(settings().knowledgeSettings ??= {})[key]=checked(name);save();};
        }
        showTaskPreset();
        field('requestStage').onchange = showRequestPreview;
        showRequestPreview();
        action('taskPresetSave',()=>{
            (settings().taskPresets ??= {})[text('taskPreset')]=text('taskPresetText');
            save();
            notify('已保存'+TASK_PRESETS[text('taskPreset')].label+'预设。');
        });
        action('taskPresetReset',()=>{
            delete settings().taskPresets?.[text('taskPreset')];
            save(); showTaskPreset();
            notify('已恢复此任务的默认预设。');
        });
        field('sendNaiStyle').checked = stored.sendNaiStyle===true;
        field('sendNaiStyle').onchange=saveNaiStyleOptions;
        field('naiStyleFit').value=stored.naiStyleReference?.fit ?? 'contain';
        field('naiStyleFit').onchange=saveNaiStyleOptions;
        field('sendStyleOriginal').onchange=saveOriginalStyleOption;
        field('otherReferenceMode').onchange=()=>{
            const key=openAIReferenceBindingKey(),mode=text('otherReferenceMode');
            if(!key)throw Error('请先填写有效的接口地址与生图模型。');
            settings().otherReferenceBinding=['edits','qwen-json','grok-json','seedream-json','minimax-json','nai-json','nai-envelope','nai-native','nai-stream'].includes(mode)?{key,mode}:null;save();syncImageFields();
        };
        field('naiRelayReference').onchange=()=>{
            settings().naiReferenceRelayBase=checked('naiRelayReference')?naiRelayBase():'';save();syncImageFields();
        };
        const styleRefFields={strength45:'naiStyleStrength45',fidelity45:'naiStyleFidelity45',strength5:'naiStyleStrength5'};
        for (const [key,name] of Object.entries(styleRefFields)) {
            field(name).value=stored.naiStyleReference?.[key] ?? NAI_REFERENCE_DEFAULTS[key];
            field(name).onchange=saveNaiStyleOptions;
        }
        field('quality').onchange=()=>{qualityTouched=true;};
        field('fandomEnabled').onchange = saveFandom;
        for (const type of Object.keys(FANDOM_WORK_TYPES)) {
            const {toggle,inputs} = fandomWorkFields(type);
            for (const input of [toggle,...inputs]) input.onchange = saveFandom;
        }
        syncFandom();
        migrateImageConnection(stored);
        genericKeyOwner=genericOwner(stored);categoryKeys.migrateOther(stored.otherBase || '',genericKeyOwner);
        for (const [key,value] of Object.entries(defaults)) field(key).value = stored[key] ?? value;
        field('naiModel').value = knownNaiModel(text('naiModel')) ?? MODELS[0];
        field('naiBase').value = OFFICIAL_NAI;
        for (const kind of keyKinds) {
            const base = field(kind + 'Base'), key = field(kind + 'Key');
            key.value = readKey(kind,base.value);
            base.oninput = () => {
                key.value = readKey(kind,base.value);
                if(kind==='other') {syncOtherReferenceMode();field('naiRelayReference').checked=naiRelayApproved(base.value);field('naiRelayReference').disabled=!!job || !naiRelayBase(base.value);}
                if(kind==='comfy'){comfyObjectInfoCache=undefined;comfyParameters?.refresh();field('comfyCheckStatus').textContent='地址已变化，请重新检查连接与工作流。';}
            };
            if(kind==='comfy')key.oninput=()=>{comfyObjectInfoCache=undefined;comfyParameters?.refresh();field('comfyCheckStatus').textContent='认证已变化，请重新检查连接与工作流。';};
        }
        field('remember').checked = keyKinds.some(kind => rememberedKeys.get(kind==='other'?id+'|other@'+genericKeyOwner+'|'+text('otherBase'):keyId(kind,field(kind+'Base').value)));
        field('contextCount').value = stored.preferences?.contextCount ?? 0;
        field('useArchive').checked = stored.preferences?.useArchive ?? true;
        field('toasts').checked = stored.preferences?.toasts ?? true;
        field('comicAutoScan').checked = stored.comicAutoScan ?? false;
        field('visionPresetName').value = stored.visionPresetName || '';
        field('useVisionPreset').checked = !!stored.useVisionPreset;
        field('visionPresetRow').hidden = !checked('useVisionPreset');
        setDraw(stored.draw);
        field('naiReferenceEnabled').checked = stored.naiReference?.enabled ?? false;
        for (const [key,input] of Object.entries(naiRefInputs)) field(input).value = stored.naiReference?.[key] ?? NAI_REFERENCE_DEFAULTS[key];
        for (const name of ['naiReferenceEnabled',...Object.values(naiRefInputs)]) field(name).onchange = () => {
            settings().naiReference = readNaiReference();
            save();
        };
        initializeGenerationCategories();
        syncImageFields();
        showComfyWorkflow(stored.comfyWorkflow);
        showArtistEditor(currentArtist()?.id);
        populateDrawPresets();
        populateStyles();
        setDraft({base:'',negative:'',characters:[]});
        // Only work with the workshop's own, static navigation buttons.
        initStage='绑定导航';
        const tabs=new Set(dialog.querySelectorAll('nav button[data-avs-tab]'));
        const tabOf=e=>{const b=e.target.closest?.('button[data-avs-tab]');return tabs.has(b)&&!b.disabled?b:null;};
        let touch, pending, replay;
        const targetPage=b=>b.dataset.avsGroup==='create'?lastCreationPage:b.dataset.avsTab;
        function switchTab(b){
            const page=targetPage(b);
            if(dialog.open && page && Object.hasOwn(STUDIO_PAGES,page))go(page);
        }
        function cancelTap(){
            touch=null;host.clearTimeout(pending);replay=null;
        }
        dialog.addEventListener('close',cancelTap);
        dialog.addEventListener('pointerdown',e=>{
            cancelTap();
            const b=tabOf(e);
            if(b&&e.isPrimary&&e.pointerType==='touch')touch={b,id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp};
        },true);
        dialog.addEventListener('pointercancel',cancelTap,true);
        dialog.addEventListener('pointerup',e=>{
            const down=touch;touch=null;
            if(!down||down.id!==e.pointerId||down.b!==tabOf(e)||e.timeStamp-down.t>650||
                Math.hypot(e.clientX-down.x,e.clientY-down.y)>10)return;
            const b=down.b,from=activePage;
            pending=host.setTimeout(()=>{
                if(disposed||!dialog.open||activePage!==from||!b.getClientRects().length)return;
                replay={b,until:host.performance.now()+450};
                switchTab(b);
            },90);
        },true);
        dialog.addEventListener('click',e=>{
            const b=tabOf(e);if(!b)return;
            e.preventDefault();e.stopPropagation();
            host.clearTimeout(pending);
            if(e.detail&&replay?.b===b&&host.performance.now()<replay.until){replay=null;return;}
            switchTab(b);
        },true);

        for (const button of dialog.querySelectorAll('[data-jump]')) {
            button.onclick = () => {
                go(button.dataset.avsGroup==='create'?lastCreationPage:button.dataset.avsTab || button.dataset.jump);
                if(button.dataset.reveal) {
                    const editor=dialog.querySelector('[data-panel="'+button.dataset.reveal+'"]');
                    if(editor) {editor.open=true;editor.scrollIntoView?.({block:'start'});}
                }
            };
        }
        for(const button of dialog.querySelectorAll('[data-generation-category]'))button.onclick=()=>switchGenerationCategory(button.dataset.generationCategory);
        action('naiAdjustAuto',()=>setNaiAdjustment('auto'));
        action('naiAdjustManual',()=>setNaiAdjustment('manual'));
        action('naiAdvancedApply',applyNaiAdvancedFields);
        action('naiAdvancedReset',()=>{storeNaiAdvanced({});setStatus('已恢复本型号高级参数默认值。');});
        for(const name of ['naiNoiseSchedule','naiDecrisper','naiBrownian','naiEulerBug','naiUseOrder','naiSkipCfgSigma','naiExtraJson'])field(name).oninput=()=>{field('naiAdvancedStatus').textContent='高级参数有未应用修改，请点击“应用高级参数”。';};
        action('artistAdaptScene',()=>run(async signal=>{
            field('artistAdaptive').checked=true;saveArtist(!!editedArtist());
            await analyzeArtistEditor(signal);
            if(artistTemplateStatus(artistEditorValue())==='review') {dialog.querySelector('[data-panel="artist-advanced"]').open=true;field('artistTemplateDetails').open=true;}
        }));
        field('naiService').onchange=()=>switchGenerationCategory('nai',{naiService:text('naiService')});
        for (const button of dialog.querySelectorAll('[data-nai-model]')) {
            button.onclick = () => {
                selectNaiModel(button.dataset.naiModel);
            };
        }
        field('canvas').onchange = () => {
            const size = text('canvas');
            if (size !== 'custom') [field('width').value,field('height').value] = size.split('x');
            drawLabels();
        };
        for (const key of ['steps','scale','rescale']) field(key).oninput = drawLabels;
        field('useVisionPreset').onchange = () => {
            field('visionPresetRow').hidden = !checked('useVisionPreset');
            settings().useVisionPreset = checked('useVisionPreset');
            save();
        };
        for (const name of ['imageProvider','otherProtocol','otherSize','grokModel','grokAspect','grokResolution',
            'geminiModel','geminiAspect','geminiResolution','geminiTransport','seedreamModel','seedreamAspect','seedreamResolution','seedreamWatermark',
            'qwenModel','qwenAspect','qwenResolution','minimaxModel','minimaxAspect','minimaxResolution','minimaxWatermark']) field(name).onchange = syncImageFields;
        for (const protocol of ['seedream','qwen']) field(protocol+'Model').oninput=syncImageFields;
        for (const button of dialog.querySelectorAll('[data-qwen-base]')) button.onclick=()=>{
            field('qwenBase').value=button.dataset.qwenBase;field('qwenKey').value=readKey('qwen',text('qwenBase'));
            setStatus('已选择 Qwen 服务地址，请核对同地域的密钥与模型，再保存连接。');
        };
        for (const button of dialog.querySelectorAll('[data-minimax-base]')) button.onclick=()=>{
            field('minimaxBase').value=button.dataset.minimaxBase;field('minimaxKey').value=readKey('minimax',text('minimaxBase'));
            setStatus('已选择 MiniMax 服务地址，请核对对应区域的密钥，再保存连接。');
        };
        field('taskSourceKind').onchange=syncTaskSource;

        field('otherModel').oninput = syncImageFields;
        field('comfyImport').onchange = event=>{
            const file=event.target.files[0]; event.target.value='';
            if(file)void run(signal=>importComfyFile(file,signal));
        };
        action('comfyQuickTest',()=>run(signal=>checkCurrentComfy(signal,true)));
        action('comfyTest',()=>run(signal=>checkCurrentComfy(signal)));
        action('comfyDelete',async()=>{
            const workflow=settings().comfyWorkflow;
            if (!workflow || !await feedback.confirm('删除已保存的工作流「'+workflow.name+'」？',{title:'删除工作流',accept:'删除',danger:true})) return;
            if (disposed || !dialog.open || settings().comfyWorkflow!==workflow) return;
            if (comfyProfiles) comfyProfiles.clearCurrent();
            else {delete settings().comfyWorkflow;save();showComfyWorkflow();}
            syncImageFields();
            setStatus('已删除工作流。');
        });
        for (const [key,name] of Object.entries(comfyFields)) field(name).onchange=()=>{
            const workflow=settings().comfyWorkflow;
            if (!workflow) return;
            settings().comfyWorkflow={...workflow,[key]:text(name)};
            field('comfyCheckStatus').textContent='设置已变化，请重新检查连接与工作流。';
            save();
            comfyProfiles?.captureCurrent();
        };
        field('comfyPromptMode').onchange=()=>{settings().comfyPromptMode=text('comfyPromptMode');save();comfyProfiles?.captureCurrent();};
        for (const name of ['floor','mode','comicFloor']) field(name).onchange = () => {
            manualComicSource=null;
            if (name==='comicFloor') { field('floor').value=text('comicFloor'); field('mode').value='scene'; }
            if(name==='mode'&&text('mode')==='manual'){draftAnchor=null;go('prompts');}
            pickedPassage = null;
            closePassagePicker();
            return refresh();
        };
        field('drawPreset').onchange = () => {
            field('presetDelete').disabled = builtInPresets.some(preset => preset.id === text('drawPreset'));
            if(typeof syncNaiAdjustmentUI==='function')syncNaiAdjustmentUI();
        };
        for (const position of ['Left','Right']) field('compare' + position).onchange = () => renderComparison(position);
        field('styles').onchange = () => selectStyle(text('styles'));
        field('applyStyle').onchange = ()=>{saveStyleChoice();syncArtistChoice();};
        field('artistChoice').onchange = () => {setArtistChoice(text('artistChoice'));showArtistEditor(currentArtist()?.id);};
        action('artistManage',()=>{
            go('styles');showArtistEditor(currentArtist()?.id);
            dialog.querySelector('[data-panel="artist-editor"]').open=true;
            field('artistPositive').focus();
        });
        action('artistNew',()=>{
            go('styles');showArtistEditor();
            dialog.querySelector('[data-panel="artist-editor"]').open=true;
            field('artistPositive').focus();
        });
        field('artistEdit').onchange = () => showArtistEditor(text('artistEdit'));
        field('artistName').oninput=()=>{artistImportEpoch++;};
        for (const name of ['artistPositive','artistNegative','artistAdaptive']) field(name).oninput=()=>{
            artistImportEpoch++;
            try {showArtistTemplate(artistEditorValue());} catch {showArtistTemplate();}
        };
        for(const [key,image]of [['artistImport',false],['artistImageImport',true]])field(key).onchange=async event=>{
            const file=event.target.files[0];event.target.value='';
            try {await importArtistFile(file,image);}catch(error){notify(error.message,'error');}
        };
        field('artistImportChoice').onchange=()=>{
            try {
                const next=Number(text('artistImportChoice'));rememberArtistImportDraft();artistImportIndex=next;
                const entry=artistImportBatch.entries[next];showArtistEditor('',{...entry.artist,importedRecipe:entry.recipe},{keepImport:true});
            } catch(error){field('artistImportChoice').value=String(artistImportIndex);notify(error.message,'error');}
        };
        for(const [control,key]of [['artistImportUseParameters','enabled'],['artistImportUseSeed','useSeed'],['artistImportUseCount','useCount']])field(control).onchange=()=>{
            artistImportEpoch++;
            try {if(artistDraftImportedRecipe){artistDraftImportedRecipe=normalizeImportedRecipe({...artistDraftImportedRecipe,[key]:checked(control)});showArtistImport();}}
            catch(error){notify(error.message,'error');}
        };
        action('artistImportSaveAll',()=>{if(!artistImportBatch)throw Error('导入列表已保存完成，请重新导入后再保存。');rememberArtistImportDraft();commitArtistEntries(artistImportBatch.entries,artistImportIndex);});
        action('artistSave',()=>saveArtist(!!editedArtist()));
        action('artistUpdate',()=>saveArtist(true));
        action('artistDelete',deleteArtist);
        action('artistExport',()=>{
            const artist=artistEditorValue(),connection=artistImportConnection(),draw=readDraw();
            const bound=matchingNaiParameterBinding({...connection,artistString:{...artist,id:editedArtist()?.id}},draw);
            const exportDraw={...draw,...bound?.draw},exportAdvanced={...currentNaiAdvanced(),...bound?.connection?.naiAdvanced};
            const source=artist.importedRecipe ?? (connection.imageProtocol==='nai'?normalizeImportedRecipe({version:1,enabled:true,naiSource:true,
                model:selectedNaiModel(),source:{kind:'file',label:'AVS 当前画师串与参数',modelName:selectedNaiModel()},
                draw:Object.fromEntries(['width','height','steps','scale','rescale','sampler'].map(key=>[key,exportDraw[key]])),
                naiAdvanced:exportAdvanced,...(draw.seed!==null?{seed:draw.seed}:{}),count:draw.count}):undefined);
            const payload=encodeArtistRecipe(artist,source);
            downloadBlob(new Blob([payload],{type:'application/json'}),artist.name+'.json');
        });
        action('artistAnalyze',()=>run(analyzeArtistEditor));
        action('metadataAnalyze',()=>run(reanalyzeEmbeddedReference));
        action('metadataVisual',()=>run(visualStyleFromSaved));
        naiTrials=trialView({host,version,field,run,stage,review:reviewRequests,generate,download:downloadBlob,
            scope:()=>archiveScope(context()),valid:()=>!disposed&&!!dialog?.open,cancel:()=>job?.abort('user'),
            confirm:message=>feedback.confirm(message,{title:'删除本组实测',accept:'删除',danger:true}),
            read:live=>{
                const connection=readConnections({image:true,vision:live});
                validateImageConnection(connection);
                return {connection,draw:readDraw()};
            }});
        referenceStyleTests=createReferenceStyleTestView({host,field,run,stage,notify,
            isCurrent:()=>!disposed && !!dialog?.isConnected,cancel:()=>job?.abort('user'),
            confirm:message=>feedback.confirm(message,{title:'删除参考画风测试',accept:'删除',danger:true}),
            readInput:async signal=>{
                const connection=readConnections({image:true});validateImageConnection(connection);
                const style=structuredClone(selectedDrawingStyle());
                if(!style?.reference || style.artist || !style.imageId)throw Error('请先选择已保存原图的参考画风，再开始实测。');
                const testing={...connection,referenceSettings:{...connection.referenceSettings,sendOriginal:true}};
                const original=await referenceBlob(await pictures.getStyleImage(style.imageId));
                signal.throwIfAborted();
                const reference=await styleImage(style,testing,signal);
                signal.throwIfAborted();
                return {connection:testing,style,reference,original,draw:{...readDraw(),count:1}};
            }});

        field('upload').onchange = event => {
            const file = event.target.files[0]; event.target.value = '';
            if (file) run(signal => analyze(file,signal));
        };
        action('close', () => dialog.close());
        field('pageBack').onclick=()=>navigation.stepBack(go,()=>sharedTheme.links.exit(dialog,field('close'),true));
        action('cancel', () => job?.abort('user'));
        action('save', () => { scanConfig.persist(); readConnections({persist:true}); saveDraw(); notify('连接与偏好已保存。'); });
        action('resetDraw', () => { setDraw(); saveDraw(); setStatus('已恢复绘图默认值。'); });
        action('presetApply', applyDrawPreset);
        action('presetSave', storeDrawPreset);
        action('presetDelete', deleteDrawPreset);
        comicView.bind();
        comicHistory.bind();
        chatArt.bind();
        scanConfig=scanSettings({field,text,checked,settings,save,readKey,writeKey,vision:()=>readConnections({vision:true})});
        profiles.bind();
        action('galleryTasks',()=>go('tasks'));
        action('resumePictureWork',()=>openHistoryRevision(true));
        action('resumePosterWork',resumePosterWork);
        field('compareBox').ontoggle=()=>{if(field('compareBox').open)refreshComparison();};
        action('openImageLibrary', () => {
            historyOffset=0;
            field('imageLibrary').showModal();
            return loadImageHistory();
        });
        action('closeImageLibrary', () => field('imageLibrary').close());
        action('imageHistoryPrev', () => { if (!historyManaging) { historyOffset=Math.max(0,historyOffset-24); return loadImageHistory(); } });
        action('imageHistoryNext', () => { if (!historyManaging) { historyOffset+=24; return loadImageHistory(); } });
        field('imageLibrary').addEventListener('close',()=>{
            historyVersion++;
            clearThumbnails();
            historyRows=[];workTrace.reset();
            if(activePage==='gallery'&&dialog.open)void recent.recent();
            detail=null;
            field('history').replaceChildren();
            paintPreview(null,true);
            refreshComparison();
        });
        action('imageHistoryBack', () => field('history').scrollIntoView({block:'start'}));
        for (const position of ['Left','Right']) field('compare'+position).onchange = () => renderComparison(position);
        field('imageRename').onsubmit = event => {
            event.preventDefault();
            const name = text('imageName');
            if (!name) return;
            void manageImageHistory(async row=>{
                const temporary=temporaryPictures.get(row.source) ?? [];
                if (temporary.some(item=>item.id===row.id)) {
                    temporaryPictures.set(row.source,temporary.map(item=>item.id===row.id?{...item,title:name}:item));
                } else await pictures.renameImage(row.id,name);
            });
        };
        field('comicManual').onchange=()=>{if(!checked('comicManual'))manualComicSource=null;syncComicManual();void refresh();};for(const name of ['comicLayout','comicPages'])field(name).addEventListener('change',syncComicManual);
        field('comicAutoScan').onchange = () => {
            settings().comicAutoScan = checked('comicAutoScan');
            save();
        };
        field('recipeList').onchange = describeRecipe;
        action('recipeSave',createExpertRecipe);
        action('recipeApply',applyExpertRecipe);
        action('recipeDelete',removeExpertRecipe);
        action('recipeExport',() => {
            const recipe = currentRecipe();
            if (!recipe) return;
            downloadBlob(new Blob([encodeRecipeFile(recipe)],{type:'application/json'}),'AVS-'+recipe.route+'-recipe.json');
        });
        field('recipeImport').onchange = async event => {
            const file = event.target.files[0]; event.target.value = '';
            if (!file) return;
            try {
                if (file.size > 65536) throw Error('配方文件超过读取上限。');
                const row = saveExpertRecipe(decodeRecipeFile(await file.text()));
                setStatus('已导入「'+row.name+'」 · '+RECIPE_ROUTES[row.route]+'。','success');
            } catch(error) { notify(error.message,'error'); }
        };
        action('models', () => run(signal => listModels(signal)));
        action('otherModels', () => run(signal => listModels(signal,'other')));
        action('chooseVisionPreset', chooseVisionPreset);
        action('addRole', () => addRole());
        action('copyPrompt',()=>run(copyPrompt));
        action('plan', () => run(createDraft));
        action('make', beginIllustration);
        field('posterPerson').onchange = () => {
            if(text('posterPerson'))field('posterStatus').textContent='';
            syncPosterControls();paintPoster();syncRecovery();
            void portraitView.activate().catch(error=>setStatus(error.message,'warning')).finally(()=>{
                if(!disposed&&activePage==='poster')schedulePreparation();
            });
        };
        action('posterMake', () => run(signal=>drawPoster(signal)));
        portraitView.bind();
        comicReview.bind();posterReview.bind();
        action('drawBriefBack', () => field('drawBrief').close());
        field('drawBriefForm').onsubmit = submitIllustrationBrief;
        field('drawBrief').addEventListener('close',()=>{
            if (!field('drawBrief').open) briefSource = undefined;
        });
        passagePicker.bind();groups.bind();comicPicker.bind();
        action('comicPickPassage',()=>comicPicker.open(selectedSource()));
        action('comicClearPassage',()=>{pickedPassage=null;closePassagePicker();showSource(selectedFloor());void comicView.refresh();});
        action('replyReading', () => openReplyReadingView(host,context));
        action('pickPassage', openPassagePicker);
        action('clearPassage', () => { pickedPassage = null; closePassagePicker(); showSource(selectedFloor()); });
        action('redrawPreview', () => previewRow?.regionEdit?imageEditor.open(previewRow):run(signal => illustrate(signal,{previous:previewRow})));
        action('insertPreviewArt',()=>openImageInsertion(previewRow));
        action('insertPosterArt',()=>openImageInsertion(posterPreview));
        action('editPreviewRegion',()=>imageEditor.open(previewRow));
        action('editPosterRegion',()=>imageEditor.open(posterPreview));
        action('editHistoryRegion',()=>imageEditor.open(detail));
        action('comicRegion',async()=>imageEditor.open(await comicView.imageForEdit()));
        action('imageFavorite',async()=>{
            const row=detail;if (!row?.id) return;
            await pictures.setFavorite('image',row.id,!row.favorite);row.favorite=!row.favorite;
            inspect(row);await loadImageHistory(row.id);
        });
        for (const name of ['imageHistoryScope','imageHistoryKind','imageHistorySearch','imageHistoryFavorites']) field(name).onchange=()=>{historyOffset=0;return loadImageHistory();};
        const redrawFromLibrary = comparison => {
            const row=detail;
            if (row?.regionEdit) {field('imageLibrary').close();return imageEditor.open(row);}
            if (row?.poster) {
                field('imageLibrary').close();
                go('poster',row.poster.id);
                return run(signal=>drawPoster(signal,row));
            }
            openHistorySource(row);
            return run(signal=>illustrate(signal,{previous:row,recipeComparison:comparison}));
        };
        action('jumpToPassage',()=>{
            const source=originalHistorySource(detail);
            if(!source?.passage)throw Error('请先切回原聊天、原楼层和回复版本。');
            const root=document.querySelector('#chat .mes[mesid="'+source.index+'"] .mes_text');
            if(!root)throw Error('请先在聊天中加载第 '+source.index+' 楼。');
            const quote=source.passage.ranges?.[0]?.text??source.passage.text;
            const walker=document.createTreeWalker(root,4),parts=[];
            let line='',node;
            while(node=walker.nextNode()){
                if(node.parentElement?.closest('button,pre,code,details,script,style,wave_options,status,statusbar,[hidden]'))continue;
                parts.push({node,start:line.length});line+=node.data;
            }
            const at=line.indexOf(quote);
            if(at<0||line.lastIndexOf(quote)!==at)throw Error('页面文字无法唯一匹配，请回到原楼层手动选段。');
            const range=document.createRange(),start=parts.findLast(p=>p.start<=at),end=parts.findLast(p=>p.start<at+quote.length);
            range.setStart(start.node,at-start.start);range.setEnd(end.node,at+quote.length-end.start);
            field('imageLibrary').close();dialog.close();
            host.requestAnimationFrame(()=>{
                if(!matches(source)||!root.isConnected)return;
                start.node.parentElement.scrollIntoView({block:'center',behavior:'instant'});
                const chat=document.querySelector('#chat'),box=chat.getBoundingClientRect();
                chat.scrollTop+=range.getBoundingClientRect().top-box.top-box.height/3;
                const selection=host.getSelection();selection.removeAllRanges();selection.addRange(range);
            });
        });
        action('redrawHistory', () => redrawFromLibrary(false));
        action('previewCamera',()=>openHistoryRevision(true,'camera',previewRow));
        action('previewAI',()=>openHistoryRevision(false,undefined,previewRow));
        action('previewSingle',()=>openHistoryRevision(true,'single',previewRow));
        action('historyCamera',()=>openHistoryRevision(true,'camera'));
        action('historySingle',()=>openHistoryRevision(true,'single'));
        action('manualRevision',()=>openHistoryRevision(true));
        action('aiRevision',()=>openHistoryRevision(false));
        action('recipeCompare', () => redrawFromLibrary(true));
        action('olderPreview', () => changePreviewVersion(1));
        action('newerPreview', () => changePreviewVersion(-1));
        action('drawDraft', () => {if(text('mode')!=='manual'&&!draftAnchor){notify('请主动选择“手写提示词”，或先由提示词 API 编写草稿。','warning');return;}return run(signal => illustrate(signal,{edited:true}));});
        action('retryDrawing',async()=>{
            const task=recovery;
            if (task?.valid()) {
                if (task.submissionUnknown && !await feedback.confirm('上次提交可能已被 ComfyUI 接受。请先检查队列和历史；再次提交可能重复生成。仍要重新提交吗？',
                    {title:'确认重新提交',accept:'重新提交'})) return;
                if (task===recovery && task.valid()) return run(task.retry);
            }
            syncRecovery();
            if(task?.reviewOnly)setStatus('正文、角色或连接已变，请重新选择后审阅。','warning');
        });
        action('styleUpdate', () => saveStyle(true));
        action('styleNew', () => saveStyle(false));
        action('styleReanalyze',()=>run(visualStyleFromSaved));
        action('styleDefault', () => {
            if(currentProtocol()==='nai') {go('styles');field('artistChoice').focus();return;}
            const selectedArtists = settings().artistByProtocol;
            if (selectedArtists) delete selectedArtists[currentProtocol()];
            selectStyle();
            setStatus('已恢复默认画风。');
        });
        action('styleRemove', async () => {
            const selected = activeStyle();
            if (!selected || !(await feedback.confirm('删除画风「' + selected.name + '」？', {title:'删除画风',accept:'删除',danger:true}))) return;
            const effective=chosenArtStyle(),wasEffective=effective?.reference && effective.id===selected.id;
            const data = settings(); data.styles = savedStyles().filter(style => style.id !== selected.id);
            if(wasEffective)selectStyle();
            else {if(data.selectedStyle===selected.id)data.selectedStyle='';saveStyleChoice();populateStyles();}
            setStatus('已删除「'+selected.name+'」。'+field('styleStatus').textContent+'。');
        });
        action('reuse', loadHistory);
        action('pairPreview',()=>compareVersion(previewRow,()=>previewRow));
        action('pairHistory',()=>compareVersion(detail,()=>detail));
        action('swapHistory',()=>swapStyle(detail.id));
        action('swapPreview',()=>swapStyle(previewRow.id));
        action('borrowPictureStyle',()=>borrowPictureStyle(detail));
        action('borrowPreviewStyle',()=>borrowPictureStyle(previewRow));
        action('clearBorrowedStyle',()=>{clearBorrowedStyle();setStatus('已清除临时借用，恢复原画风。');});
        dialog.addEventListener('change',event=>{
            if(borrowedStyle.active && ['styles','artistChoice','applyStyle','imageProvider','otherProtocol','sendStyleOriginal','sendNaiStyle'].includes(event.target.dataset?.field))clearBorrowedStyle();
        });
        dialog.addEventListener('click',event=>{
            const name=event.target.closest?.('[data-field]')?.dataset?.field;
            if(borrowedStyle.active && ['styleNew','styleDefault','artistUse','artistSave'].includes(name))clearBorrowedStyle();
        });
        action('insertHistoryArt',()=>openImageInsertion(detail));
        action('removeImage', removeHistory);
        action('zoom', () => { if (previewUrl) host.open(previewUrl,'_blank','noopener'); });
        action('historyZoom', () => { if (historyUrl) host.open(historyUrl,'_blank','noopener'); });
        const readingChanged=()=>{pickedPassage=null;closePassagePicker();briefRetry=undefined;
            if(field('drawBrief').open)field('drawBrief').close();
            if(dialog.open)void refresh();};
        host.addEventListener('avs-reply-reading-changed',readingChanged);
        listeners.push(()=>host.removeEventListener('avs-reply-reading-changed',readingChanged));
        dialog.addEventListener('close', () => {
            stylePicker.clear();naiTrials?.close();referenceStyleTests?.close();
            ++refreshVersion;
            ++posterRevision;
            closePassagePicker();
            chatArt.close();
            if (field('drawBrief').open) field('drawBrief').close();
            if (field('revisionDialog').open) field('revisionDialog').close();
            if (field('imageLibrary').open) field('imageLibrary').close();
            comicHistory.close();
            paintPreview(null);
            paintPoster();
        });
        const events = context();
        for (const name of ['CHAT_CHANGED','CHARACTER_MESSAGE_RENDERED','MESSAGE_SWIPED','MESSAGE_EDITED','MESSAGE_DELETED']) {
            const event = events.eventTypes?.[name];
            if (!event || !events.eventSource?.on) continue;
            const handler = () => {
                if (name === 'CHAT_CHANGED') {
                    autoEpoch++;navigation?.reset();sharedTheme.links.forget(dialog);
                    rememberComicInputs();manualOwner=undefined;manualComicSource=null;
                    field('comicManualInputs').replaceChildren();field('comicFocus').value='';
                    comicView.invalidate();
                    clearBorrowedStyle();
                    stylePicker.clear();promptReview.cancelStyle();recent.reset();
                    if(activePage==='gallery')void recent.recent();
                    if(activePage==='tasks')void recent.tasks();
                    queueView?.refresh();
                    if(field('imageLibrary').open)field('imageLibrary').close();
                    comicHistory.close();
                    void illustrationStore.render();
                    delete requestLog.vision;
                    delete requestLog.image;
                    showRequestPreview();
                    pickedPassage = null;
                    closePassagePicker();
                    if (draftAnchor) setDraft({base:'',negative:'',characters:[]});
                    if (dialog.open && activePage==='poster') void refreshPoster();
                    void styleProfiles?.syncCard();
                }
                return refresh(name === 'CHAT_CHANGED');
            };
            events.eventSource.on(event,handler);
            listeners.push(() => (events.eventSource.off ?? events.eventSource.removeListener)?.call(events.eventSource,event,handler));
        }
        initStage='初始化工作区与队列';
        initializeWorkbench();
        initStage='布局与首页';
        workspaceLayout.mount();
        preparationMounted=true;
        dialog.addEventListener('input',schedulePreparation);
        dialog.addEventListener('change',schedulePreparation);
        dialog.addEventListener('click',event=>{
            const name=event.target.closest?.('[data-field]')?.dataset.field;
            if(!['make','plan','drawDraft','comicPlan','portraitAnalyze'].includes(name)||job)return;
            const kind=name==='comicPlan'?'comic':name==='portraitAnalyze'?'poster':'draw';
            const state=preparationState(kind,{needsVision:name==='drawDraft'?false:name==='plan'?true:undefined});
            const issue=state.missing[0];
            if(issue){event.preventDefault();event.stopImmediatePropagation();openPreparation(issue);}
        },true);
        field('creationSetup').onclick=()=>openPreparation(preparationState().missing[0]);
        field('routeLink').onclick=()=>go('settings');
        field('setupBack').onclick=field('styleBack').onclick=()=>mobile?.pop()||go(navigation.back(lastCreationPage));
        for(const button of dialog.querySelectorAll('[data-connection-jump]'))button.onclick=()=>{
            const target=field(button.dataset.connectionJump);
            if(!target||target.hidden)return;
            if(target.tagName==='DETAILS')target.open=true;
            const anchor=target.querySelector('summary,h3')||target;
            anchor.tabIndex=-1;anchor.focus({preventScroll:true});
            target.scrollIntoView({block:'start',behavior:sharedTheme.reduced()?'instant':'smooth'});
        };
        go('draw');
        mobile=mobileStudio({host,dialog,settings,save,context,field,go,archive,pictures,originalHistorySource,downloadBlob,
            inspectArt:row=>run(signal=>artworkReview(row,signal),true),scan:()=>scanConfig.resolve(),stop:()=>job?.abort(),busy:()=>!!job,insert:openImageInsertion,
            draw:(source,scene,row,repeat,keepSeed)=>{
                if(!matches(source))throw Error('原文或回复版本已变，请重新选择。');
                const replay=!repeat&&row?.scenePacket;
                if(!replay&&!repeat){
                    source.background=priorContext(context(),source.index,Number(text('contextCount')));
                    source.focus='';
                }
                closePassagePicker();groups.single();go('draw');
                field('mode').value='scene';field('floor').value=String(source.index);
                pickedPassage=source.passage?source:null;showSource(source);
                const brief=readDrawBrief({...packetBrief(replay),scene});
                return run(signal=>illustrate(signal,{source,brief,previous:replay||repeat?row:null,replay,keepSeed}),true);
            }});
        archive.bind();
    }
    function open(options) {
        if(building)return {ok:false,error:'工坊正在初始化'};
        if (disposed) return {ok:false,error:'该工坊实例已关闭。'};
        try {
            context();
            if (!dialog) build();
            if (!dialog.open) {
                syncDialogViewport();
                navigation.entry(options?.openingPoster===true);
                dialog.showModal();
                if(!options?.openingPoster)mobile?.open();else mobile?.advanced('poster');
                if(activePage==='tasks')void illustrationStore.render();
                floorsReady=refresh();
                if (!options?.openingPoster && activePage==='poster') void refreshPoster();
            }
            return {ok:true};
        } catch(error) { return {ok:false,error:error.message}; }
    }
    function visible() {
        if (!dialog?.open || !dialog.isConnected) return {ok:false,error:'工坊弹窗尚未打开。'};
        const bounds = dialog.getBoundingClientRect();
        const x = Math.max(0,Math.min(host.innerWidth-1,bounds.left+bounds.width/2));
        const y = Math.max(0,Math.min(host.innerHeight-1,bounds.top+bounds.height/2));
        const hit = document.elementFromPoint(x,y);
        return bounds.width>0 && bounds.height>0 && (hit===dialog || dialog.contains(hit)) ?
            {ok:true} : {ok:false,error:'工坊未显示在酒馆页面最上层。'};
    }
    function openFromMenu() {
        const result = open();
        if (!result.ok) (host[slot]?.academyNotice ?? feedback.notice)(result.error,'error','AVS 视觉工坊');
        return result;
    }
    function mount() {
        const menu = document.querySelector('#extensionsMenu');
        if (!menu || entry?.isConnected) return;
        entry = document.createElement('button');
        entry.type = 'button'; entry.id = id + '-open';
        entry.className = 'list-group-item flex-container flexGap5 interactable';
        entry.innerHTML = '<i class="fa-solid fa-palette" aria-hidden="true"></i><span>AVS 视觉工坊</span>';
        entry.onclick = openFromMenu; menu.append(entry);
    }
    const api = {androidR3:true,kind,owner,version,open,openFromMenu,activate:visible,
        ...archiveTransport(host,owner,kind,()=>!disposed && host[slot]===api),
        async openCharacterPoster(characterId,origin){
            if(!characterId||job)return {ok:false,error:job?'请等待当前任务结束。':'缺少人物编号。'};
            try{
                const expected={...origin,...posterOrigin(context(),origin)};
                const result=open({openingPoster:true});
                if(!result.ok)return result;
                return await go('poster',characterId,expected);
            }catch(error){return {ok:false,error:error.message};}
        },
        academyConfirm:feedback.confirm, academyNotice:feedback.notice,
        async verifyVisible() {
            await new Promise(resolve => host.requestAnimationFrame(() => host.requestAnimationFrame(resolve)));
            return visible();
        },
        close() { if (dialog?.open) dialog.close(); },
        dispose() {
            if (disposed) return;
            disposed = true; mobile?.dispose();archive.dispose();restoreLegacyButtons(); profiles.dispose(); navigation?.reset(); job?.abort('user'); observer?.disconnect(); workspaceLayout.dispose();feedback.dispose();portraitView.dispose();recent.dispose();stylePicker.clear();promptReview.dispose();
            for (const remove of listeners) remove();
            if (previewUrl) URL.revokeObjectURL(previewUrl);
            if (posterUrl) URL.revokeObjectURL(posterUrl);
            if (historyUrl) URL.revokeObjectURL(historyUrl);
            clearThumbnails();
            naiStyleCache.close();
            for (const controller of [comicView,automatic,queueView,workQueue,styleProfiles,comfyProfiles,comfyParameters,storageView,vibeView,imageEditor,naiTrials,referenceStyleTests]) controller?.dispose?.();
            if (dialog) comicHistory.close();
            chatArt.dispose();
            groups.dispose();illustrationStore.dispose();dialog?.remove(); entry?.remove(); localStyle?.remove(); pictures.close();
            if (host[slot] === api) delete host[slot];
            if (host[legacy] === api) {
                if (previousBridge) host[legacy] = previousBridge;
                else delete host[legacy];
            }
        }
    };
    host[slot] = api;
    host[legacy] = api;
    try { chatArt.attach(); } catch { /* The gallery can still be used before the host formatter is available. */ }
    mount();
    // The roster is cheap and local. Do not start model maintenance until enabled.
    try{
        const ctx=context(),event=ctx.eventTypes?.CHAT_CHANGED;
        const prime=()=>{if(!mobile&&!disposed&&archiveScope(context()))void archive.load().catch(()=>{});};
        if(event&&ctx.eventSource?.on){ctx.eventSource.on(event,prime);listeners.push(()=>ctx.eventSource.off?.(event,prime));}
        prime();
    }catch{/* The host may still be starting. */}

    if (!entry) {
        observer = new MutationObserver(() => { mount(); if (entry) observer.disconnect(); });
        observer.observe(document.documentElement,{subtree:true,childList:true});
    }
    if(warm){
        try {if((settings().automaticDrawing?.prepare||settings().r32?.chats)&&!dialog) build();}
        catch { console.warn('AVS R3 自动绘图未预加载，请手动打开一次工坊。'); }
    }
    return host[slot];
}
