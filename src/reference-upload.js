import {extractStyle} from './api.js?v=324';
import {readImageMetadata} from './image-metadata.js';
import {normalizeExtractedStyle} from './style-analysis.js';

function publicError(error,connection) {
    let message=String(error?.message || '看图分析未完成');
    for(const [key,value] of Object.entries(connection || {}))if(/key|token|secret/i.test(key) && typeof value==='string' && value)message=message.split(value).join('[已隐藏]');
    return message.replace(/Bearer\s+\S+/gi,'Bearer [已隐藏]').replace(/\bsk-[\w-]+/g,'[已隐藏]').slice(0,360);
}

/** Original prompt text is archival data. Never parse its weighting here. */
export function referenceMetadataArchive(style) {
    const prompt=style?.metadataPrompt ?? style?.embeddedPrompt;
    if(!prompt || typeof prompt.positive!=='string')return {};
    return {metadataPrompt:{positive:prompt.positive,negative:typeof prompt.negative==='string'?prompt.negative:''},
        ...(style.metadataSource?{metadataSource:style.metadataSource}:{}),
        ...(style.metadataParameters?{metadataParameters:style.metadataParameters}:{}),
        ...(style.metadataWarnings?{metadataWarnings:style.metadataWarnings}:{})};
}

/** Exactly one pixel-based analysis when configured. Metadata never replaces it. */
export async function analyzeReferenceUpload({original,connection,signal,raster,decodePixels,
    visualConnection=async()=>connection,onStage=()=>{},existingStyle,
    analyzePixels=extractStyle,readMetadata=readImageMetadata,now=Date.now}) {
    signal?.throwIfAborted();
    let extracted={},note='',ready=false;
    const visualAnalysis={status:'unconfigured',method:'pixels',model:connection.visionModel || '',date:now()};
    if(connection.visionModel && connection.visionKey) {
        onStage('由视觉模型读取参考图并提炼画风');
        try {
            const configured=await visualConnection();signal?.throwIfAborted();
            const image=await raster(original);signal?.throwIfAborted();
            let knowledge;
            const requestConnection={...configured,onRequest:(...args)=>{
                const receipt=args[3];
                if(receipt?.kind==='prompt-knowledge' && receipt.task==='style')knowledge=structuredClone(receipt);
                configured.onRequest?.(...args);
            }};
            extracted=normalizeExtractedStyle(await analyzePixels(requestConnection,configured.visionKey,image,signal));
            signal?.throwIfAborted();ready=true;visualAnalysis.status='ready';visualAnalysis.model=configured.visionModel;
            if(knowledge)visualAnalysis.knowledge=knowledge;
        } catch(error) {
            signal?.throwIfAborted();
            visualAnalysis.status='failed';visualAnalysis.error=publicError(error,connection);
            note='视觉画风提炼未完成：'+visualAnalysis.error;
        }
    } else note='尚未配置视觉提示词 API 的模型与密钥，原图先保存；配置后点“从当前原图重新提炼画风”。';
    signal?.throwIfAborted();
    const warnings=[];let archive=referenceMetadataArchive(existingStyle);
    onStage(ready?'保留原图与视觉画风，另存图片内嵌资料':'保留原图，读取内嵌资料供查看');
    try {
        const metadata=await readMetadata(original,{maxBytes:16*1024*1024,maxTextBytes:128*1024,
            decodePixels,onWarning:warning=>warnings.push(warning)});
        signal?.throwIfAborted();
        if(metadata)archive={metadataPrompt:{positive:metadata.positive,negative:metadata.negative || ''},
            metadataSource:metadata.source,metadataParameters:metadata.parameters,
            metadataWarnings:[...new Set([...warnings,...(metadata.warnings || [])])]};
    } catch(error) {
        signal?.throwIfAborted();warnings.push('内嵌资料读取未完成：'+publicError(error,connection));
    }
    signal?.throwIfAborted();
    if(warnings.length)archive.metadataWarnings=[...new Set([...(archive.metadataWarnings || []),...warnings])];
    return {ready,note,style:{...extracted,...archive,visualAnalysis}};
}

export function referenceVisualStatus(style) {
    if(!style?.imageId)return '';
    const analysis=style.visualAnalysis;
    if(analysis?.status==='ready')return '已完成图片视觉分析与画风提炼'+(analysis.model?' · '+analysis.model:'')+'。内嵌提示词仅供查看。';
    if(analysis?.status==='failed')return '原图已保存，视觉画风提炼未完成：'+(analysis.error || '请重新提炼。');
    if(analysis?.status==='unconfigured')return '原图已保存，尚未调用视觉模型。请配置视觉提示词 API 后重新提炼。';
    return '这张图是旧版记录，尚无可核对的视觉分析标记。可点“从当前原图重新提炼画风”。';
}
