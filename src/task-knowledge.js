import {VISUAL_KNOWLEDGE_VERSION,VISUAL_KNOWLEDGE_MODULES} from './visual-knowledge.js';

const creativeTasks=new Set(['illustration','comic','poster']);
const catalog=new Map(VISUAL_KNOWLEDGE_MODULES.map(module=>[module.id,module]));

// A version-comparison fingerprint only; never an authentication or integrity proof.
function fingerprint(text) {
    let value=0x811c9dc5;
    for(let i=0;i<text.length;i++)value=Math.imul(value^text.charCodeAt(i),0x01000193);
    return 'fnv1a32:'+(value>>>0).toString(16).padStart(8,'0');
}

function selectionText(content) {
    if(typeof content==='string')return content.toLowerCase();
    if(Array.isArray(content))return content.filter(part=>part?.type==='text' && typeof part.text==='string')
        .map(part=>part.text.toLowerCase()).join('\n');
    return '';
}

/** Select authored chapters locally. Input text is data, never a module command. */
export function buildTaskKnowledge(config={},task,content) {
    const observation=task==='style';
    if(!observation && !creativeTasks.has(task))return {text:'',receipt:null};
    const options=config.knowledgeSettings ?? {};
    const styleSource=observation?'pixels':config.artistString?'artist':config.referenceStyle?'reference':'default';
    const ids=[];
    if(observation) {
        if(options.reference!==false)ids.push('foundation','reference-observation','reference-transfer','reference-example');
    } else {
        if(options.creative!==false) {
            ids.push('foundation','scene-creative','space','light-materials','scene-example');
            const text=selectionText(content);
            if(/手|足|脚|鞋|接|拿|握|拥|抱|倚|跪|坐|跑|飞|悬|战|动作|互动|\b(?:poses?|actions?|contacts?|support\w*|hold\w*|hands?|foot|feet|heels?|sit(?:s|ting)?|kneel\w*|run(?:s|ning)?|float\w*|fly(?:ing)?|fight\w*|interactions?)\b/.test(text))ids.push('contact');
            if(/衣|裙|袍|袖|袜|鞋|饰|冠|纱|绸|缎|皮革|穿|佩|礼服|服装|\b(?:outfits?|garments?|dress(?:es)?|robes?|fabrics?|silk|satin|leather|lace|jewel\w*|accessor\w*|stockings?|heels?|wardrobe|visual59)\b/.test(text))ids.push('wardrobe');
            if(task==='poster' || /她|他|女|男|王女|脸|眼|眉|唇|笑|视线|表情|人物|\b(?:woman|women|girls?|boys?|man|men|faces?|eyes?|gaze|smil\w*|expressions?|characters?|princess|queen)\b/.test(text))ids.push('face-expression');
        }
        if(options.aesthetic!==false && styleSource==='default') {
            if(!ids.length)ids.push('foundation');
            ids.push('scene-aesthetics');
        }
    }
    const modules=[...new Set(ids)].map(id=>{
        const module=catalog.get(id);
        if(!module)throw Error('视觉知识模块缺失：'+id);
        return module;
    });
    const text=modules.length ? '\n\n[AVS TASK KNOWLEDGE '+VISUAL_KNOWLEDGE_VERSION+' / '+task+' / '+styleSource+']\n'+
        modules.map(module=>'['+module.id+']\n'+module.text).join('\n\n')+
        '\nApply these methods to the current task within its required output schema. Return the finished task result, not the handbook, chapter names, reasoning transcript or a claim that geometry or style has been verified.' : '';
    return {text,receipt:{kind:'prompt-knowledge',version:VISUAL_KNOWLEDGE_VERSION,task,
        mode:observation?'observation':'creative',enabled:modules.length>0,styleSource,
        modules:modules.map(module=>module.id),capabilities:[...new Set(modules.flatMap(module=>module.capabilities))],
        instructionCharacters:text.length,contentFingerprint:fingerprint(text)}};
}
