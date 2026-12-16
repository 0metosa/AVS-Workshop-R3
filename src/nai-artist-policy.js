import {resolveNaiConnection} from './nai-relay.js';
import {artistPromptTemplates,readArtistString} from './anime-art.js';
import {artistTemplateInput} from './artist-template.js';

// This policy governs submission, not the low-level preview/compiler APIs.
// A receipt in styleTrace is diagnostic text and cannot authorize a request.
const selectedArtists=new WeakMap();
const policyError=(code,message)=>Object.assign(new Error(message),{code});
const required=()=>policyError('NAI_ARTIST_REQUIRED','NovelAI 文生图需要先选择有效画师串。请在「画风」中选择或粘贴后保存。无串的历史图片或旧任务，请选串后从原文新建生成或重新加入清单；直接重试不会更改旧设置。');
const invalid=()=>policyError('NAI_ARTIST_INVALID','本次 NovelAI 画师串无效或提示词已变化。请重新选择有效画师串；自适应模板需先完成审核。本次未提交生图。');

export function isNaiArtistRequired(connection) {
    return resolveNaiConnection(connection ?? {}).imageProtocol==='nai';
}

/** Early UI preflight; does not analyze raw strings, contact an API, or mutate them. */
export function assertNaiArtist(connection,artist,{allowPending=false}={}) {
    if(!isNaiArtistRequired(connection))return null;
    if(artist===undefined || artist===null)throw required();
    try {
        if(typeof artist!=='object' || Array.isArray(artist) ||
            artist.negative!==undefined && typeof artist.negative!=='string' ||
            artist.mode!==undefined && !['raw','adaptive'].includes(artist.mode))throw invalid();
        const source=readArtistString(artist);
        // Local syntax validation never rewrites raw text or invokes a model.
        artistTemplateInput(source);
        if(allowPending && artist.mode==='adaptive')return {positive:source.positive,negative:source.negative};
        return artistPromptTemplates(artist);
    }catch{throw invalid();}
}

function promptFields(body) {
    const parameters=body?.parameters ?? body?.nai?.parameters;
    return {
        positive:body?.input ?? body?.prompt,
        negative:parameters?.negative_prompt,
        base:parameters?.v4_prompt?.caption?.base_caption,
        negativeBase:parameters?.v4_negative_prompt?.caption?.base_caption
    };
}

/** Register only the actual artist branch compiled by makeImageRequest.
 * The WeakMap keeps original templates and keys out of requests, logs and wire JSON.
 * Normal artist submission returns this same request before the optional vibe path.
 */
export function registerNaiArtistRequest(connection,request,artist) {
    if(!isNaiArtistRequired(connection) || !artist)return request;
    const templates=assertNaiArtist(connection,artist);
    selectedArtists.set(request,{templates:{...templates},fields:promptFields(request.body)});
    return request;
}

function isMaskedInfill(body) {
    const parameters=body?.parameters ?? body?.nai?.parameters;
    // A marker such as request.inpaint alone must not bypass text-generation policy.
    return (body?.action ?? body?.nai?.action)==='infill' &&
        typeof parameters?.image==='string' && !!parameters.image.trim() &&
        typeof parameters?.mask==='string' && !!parameters.mask.trim();
}

/** Must run before onRequest, serialization, or HTTP submission. */
export function assertNaiArtistRequest(connection,request,body=request?.body ?? request) {
    if(!isNaiArtistRequired(connection) || isMaskedInfill(body))return;
    const selected=request && typeof request==='object' && selectedArtists.get(request);
    if(!selected)throw required();
    const actual=promptFields(body);
    // Seed, reference data and transport wrappers may change independently.
    // Only the compiled positive/negative templates and their NAI caption copies
    // must remain the ones produced for the selected string.
    if(typeof actual.positive!=='string' || !actual.positive.trim() ||
        Object.keys(selected.fields).some(key=>actual[key]!==selected.fields[key]) ||
        body?.prompt!==undefined && body.prompt!==actual.positive)throw invalid();
}
