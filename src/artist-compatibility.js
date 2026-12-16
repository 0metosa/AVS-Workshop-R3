// Local evidence only. These diagnostics never edit a template, classify its
// complete meaning, contact a model, or guarantee that an image will match it.
import {artistTemplateInput} from './artist-template.js';

const record=value=>!!value && typeof value==='object' && !Array.isArray(value);
const plain=value=>String(value ?? '').toLowerCase().replace(/_/g,' ').replace(/\s+/g,' ').trim();
const NEGATED=/\b(?:no|not|never|without|avoid|exclude|omit|rather than|instead of)\b|不要|避免|不画|没有/iu;
const SCENE_SLOT=/\{\{(?:scene|negative)\}\}/;

/** Recognize only complete comma/semicolon/newline tags and retain exact spans.
 * An emphasis wrapper is observed, not removed from the user's source text.
 * Escaped delimiters and artist/copyright names cannot become content evidence.
 */
function tags(value) {
    if(typeof value!=='string')return [];
    // The template parser retains a weighted group's whole source atom across
    // commas. Never turn a disabled/inverted or uncertain nested group into
    // independent positive evidence just by dropping its weight prefix.
    let atoms;
    try {atoms=artistTemplateInput({positive:value,negative:''}).positive;}
    catch {return [];}
    const allowed=[];let cursor=0;
    for(const atom of atoms) {
        const start=value.indexOf(atom.text,cursor);
        if(start<0)return [];
        cursor=start+atom.text.length;
        let marks=0;
        for(let index=0;index<atom.text.length;index++) {
            if(atom.text[index]==='\\') {index++;continue;}
            if(atom.text[index]===':' && atom.text[index+1]===':') {marks++;index++;}
        }
        if(marks) {
            const opening=/^[\s\[({]*([+-]?(?:\d+(?:\.\d*)?|\.\d+))::/.exec(atom.text);
            const weight=opening ? Number(opening[1]) : NaN;
            // Simple positive weighting is known; nested or otherwise complex
            // scopes are deliberately omitted instead of guessing polarity.
            if(marks!==2 || !Number.isFinite(weight) || weight<=0 || !/::[\s\])}]*$/.test(atom.text))continue;
        }
        allowed.push([start,cursor]);
    }
    const ranges=[];let start=0;
    for(let index=0;index<=value.length;index++) {
        if(value[index]==='\\') {index++;continue;}
        if(index===value.length || /[,;；，\r\n]/.test(value[index])) {
            ranges.push([start,index]);start=index+1;
        }
    }
    return ranges.flatMap(([start,end])=>{
        if(!allowed.some(([left,right])=>start>=left && end<=right))return [];
        let left=start,right=end,changed=true;
        while(changed) {
            const before=left;
            left+=/^\s*/.exec(value.slice(left,right))[0].length;
            const weight=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)::/.exec(value.slice(left,right));
            if(weight)left+=weight[0].length;
            else if(/[\[({]/.test(value[left] ?? ''))left++;
            changed=before!==left;
        }
        changed=true;
        while(changed) {
            const before=right;
            right-= /\s*$/.exec(value.slice(left,right))[0].length;
            if(value.slice(left,right).endsWith('::'))right-=2;
            else if(/[\])}]/.test(value[right-1] ?? ''))right--;
            changed=before!==right;
        }
        const text=value.slice(left,right),normalized=plain(text);
        return normalized && !/^(?:artist|copyright)\s*:/i.test(normalized) && !NEGATED.test(normalized)?
            [{start:left,end:right,text,normalized}]:[];
    });
}

function sceneFields(plan) {
    const fields=[];
    const add=(field,text)=>{if(typeof text==='string' && text.trim())fields.push({field,text});};
    add('base',plan?.base);
    for(const key of ['framing','camera','layout','focus','lighting'])add('shot.'+key,plan?.shot?.[key]);
    for(const [index,role]of (Array.isArray(plan?.characters)?plan.characters:[]).entries()) {
        for(const key of ['positive','outfit','pose','expression','gaze'])add('characters.'+index+'.'+key,role?.[key]);
    }
    for(const [index,pose]of (Array.isArray(plan?.sceneStructure?.poses)?plan.sceneStructure.poses:[]).entries()) {
        for(const key of ['phase','orientation','limbs','support','visibility'])add('sceneStructure.poses.'+index+'.'+key,pose?.[key]);
    }
    return fields;
}

function gender(role) {
    const value=plain(role?.positive);
    const female=/\b(?:woman|women|girl|girls|female)\b/u.test(value);
    const male=/\b(?:man|men|boy|boys|male)\b/u.test(value);
    return female===male?null:female?'female':'male';
}

/** Conservative warnings for raw mode. Empty results do not certify compatibility. */
export function rawArtistDiagnostics(artist,plan) {
    if(!record(artist) || artist.mode && artist.mode!=='raw' || !record(plan))return [];
    const roles=Array.isArray(plan.characters)?plan.characters:[],issues=[],seen=new Set();
    const add=(code,sourceField,span,sceneEvidence)=>{
        const id=code+'\n'+sourceField+'\n'+plain(span.text);
        if(!seen.has(id) && issues.length<12) {
            seen.add(id);issues.push({code,sourceField,span:{start:span.start,end:span.end,text:span.text},sceneEvidence});
        }
    };
    const positive=tags(artist.positive),genders=roles.map(gender);
    for(const tag of positive) {
        if(tag.normalized==='solo' && roles.length>1)add('RAW_CAST_COUNT_CONFLICT','positive',tag,
            [{field:'characters.length',text:String(roles.length)}]);
        const count=/^(\d+)\s*(girls?|boys?|women|woman|men|man)$/.exec(tag.normalized);
        if(count && roles.length && genders.every(Boolean)) {
            const target=/^(?:girl|girls|woman|women)$/.test(count[2])?'female':'male';
            const actual=genders.filter(value=>value===target).length;
            if(Number(count[1])!==actual)add('RAW_CAST_COUNT_CONFLICT','positive',tag,
                [{field:'characters',text:roles.map((role,index)=>'Subject '+(index+1)+': '+role.positive).join('; ')}]);
        }
    }
    const framing=typeof plan.shot?.framing==='string'?plan.shot.framing:'';
    const frames=tags(framing).map(tag=>tag.normalized);
    const full=frames.some(value=>/^full[- ]body(?:\b|$)/.test(value));
    const close=frames.some(value=>/^(?:close[- ]?up|extreme close[- ]?up|upper body|bust shot|face only)$/.test(value));
    if(full!==close)for(const tag of positive) {
        const rawFull=/^full[- ]body$/.test(tag.normalized);
        const rawClose=/^(?:close[- ]?up|extreme close[- ]?up|upper body|bust shot|face only)$/.test(tag.normalized);
        if(full && rawClose || close && rawFull)add('RAW_FRAMING_CONFLICT','positive',tag,[{field:'shot.framing',text:framing}]);
    }
    const facts=new Map();
    for(const entry of sceneFields(plan))for(const tag of tags(entry.text)) {
        if(tag.normalized.length<=96 && !SCENE_SLOT.test(tag.text) && !facts.has(tag.normalized))facts.set(tag.normalized,entry);
    }
    for(const tag of tags(artist.negative)) {
        const fact=facts.get(tag.normalized);
        if(fact && !SCENE_SLOT.test(tag.text))add('RAW_NEGATIVE_SCENE_CONFLICT','negative',tag,[{...fact}]);
    }
    return issues;
}

const historyError=()=>Object.assign(new Error('这张旧图的画师串与已编译提示词无法安全分离。请回到原回复重新提取草稿，再使用保存的画师串出图；无需手改原串。'),
    {code:'ARTIST_HISTORY_REPLAN_REQUIRED'});

/** Saved requestPlan is uncompiled. Legacy NAI plan is the compiled wire text.
 * Remove exactly one known leading wrapper; never search/delete arbitrary tags.
 */
export function historyArtistPlan(value) {
    const source=record(value)?value:{};
    if(source.requestPlan!==undefined && source.requestPlan!==null) {
        if(!record(source.requestPlan) || typeof source.requestPlan.base!=='string' || !source.requestPlan.base.trim())throw historyError();
        return structuredClone(source.requestPlan);
    }
    if(!record(source.plan) || typeof source.plan.base!=='string' || !source.plan.base.trim())throw historyError();
    const plan=structuredClone(source.plan);
    if(source.imageProvider==='comfy' || source.imageProtocol && source.imageProtocol!=='nai')return plan;
    // An explicit reference/default style is never reinterpreted as a raw artist.
    if(source.requestStyle && !source.requestStyle.artist)return plan;
    const artist=source.requestStyle?.artist ?? source.artistString;
    if(!artist)return plan;
    if(!record(artist) || artist.mode && artist.mode!=='raw' || typeof artist.positive!=='string' || !artist.positive.trim() ||
        artist.negative!==undefined && typeof artist.negative!=='string' || SCENE_SLOT.test(artist.positive) || SCENE_SLOT.test(artist.negative ?? ''))throw historyError();
    const prefix=artist.positive+', ';
    if(!plan.base.startsWith(prefix))throw historyError();
    plan.base=plan.base.slice(prefix.length);
    if(!plan.base.trim())throw historyError();
    if(artist.negative) {
        const original=typeof plan.negative==='string'?plan.negative:'';
        if(original===artist.negative)plan.negative='';
        else if(original.startsWith(artist.negative+', '))plan.negative=original.slice(artist.negative.length+2);
        else throw historyError();
    }
    return plan;
}
