// Read locally embedded generation metadata. This never infers a style from pixels.
const MIB = 1024 * 1024;
const DEFAULT_MAX_BYTES = 32 * MIB;
const DEFAULT_MAX_TEXT = MIB;
const DEFAULT_MAX_PIXELS = 16 * MIB;
const PNG = [137,80,78,71,13,10,26,10];
const textKeys = new Set(['comment','parameters','description','prompt','negativeprompt','negative_prompt','uc','usercomment','imagedescription','software','source']);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const present = value => typeof value === 'string' && !!value.trim();
const ascii = bytes => Array.from(bytes, byte => String.fromCharCode(byte)).join('');
const utf8 = bytes => new TextDecoder('utf-8',{fatal:true}).decode(bytes);
const own=(value,key)=>Object.hasOwn(value,key);
const parseRecord=value=>{
    if(record(value))return value;
    if(typeof value==='string'&&/^\s*\{/.test(value))try {const parsed=JSON.parse(value);return record(parsed)?parsed:null;}catch{}
    return null;
};
const nestedOf=data=>{
    const extension=parseRecord(data?.nai) ?? {};
    return {...extension,...(parseRecord(extension.parameters) ?? {}),...(parseRecord(data?.parameters) ?? {})};
};
const numberFields=['seed','steps','width','height','scale','cfg_scale','cfg_rescale','params_version','ucPreset','n_samples',
    'skip_cfg_above_sigma','extra_noise_seed','strength','noise','uncond_scale','sigma_min','sigma_max','rho','tag_hint_qt','tag_hint_uc_preset'];
const flagFields=['qualityToggle','dynamic_thresholding','prefer_brownian','deliberate_euler_ancestral_bug',
    'use_coords','use_order','legacy_uc','straight_alpha','sm','sm_dyn'];
const promptFields=['prompt','input','positive','uc','negative_prompt','negative'];
const MAX_GENERATION_BYTES=64*1024,MAX_GENERATION_NODES=2048,MAX_GENERATION_TEXT=16*1024;

function modelFromSource(value) {
    if(typeof value!=='string'||!/novelai/i.test(value))return undefined;
    if(/\b(?:v?4[. -]5|4-5)\s*[- ]?full\b/i.test(value))return 'nai-diffusion-4-5-full';
    if(/\bv?5\s*[- ]?full\b/i.test(value))return 'nai-diffusion-5-full';
}
function identifier(value) {
    return typeof value==='string'&&value.length<=200&&!/[\r\n\0]/.test(value)&&
        !/(?:https?:\/\/|Bearer\s|Basic\s|\bsk-[\w-]+|\b(?:api[_-]?key|authorization|password|token)\s*[:=])/i.test(value)?value:undefined;
}
function finite(value) {
    return typeof value==='number'&&Number.isFinite(value) || typeof value==='string'&&/^-?\d+(?:\.\d+)?$/.test(value)&&Number.isFinite(Number(value));
}
function coordinates(value) {
    if(!record(value)||!finite(value.x)||!finite(value.y))return undefined;
    return {x:value.x,y:value.y};
}
function character(value) {
    if(!record(value))return undefined;
    const result={};
    for(const key of ['prompt','uc','positive','negative','char_caption'])if(typeof value[key]==='string')result[key]=value[key];
    if(typeof value.enabled==='boolean')result.enabled=value.enabled;
    const center=coordinates(value.center);if(center)result.center=center;
    if(Array.isArray(value.centers))result.centers=value.centers.slice(0,MAX_GENERATION_NODES+1).map(coordinates).filter(Boolean);
    return Object.keys(result).length?result:undefined;
}
function v4Caption(value) {
    if(!record(value))return undefined;
    const result={};
    if(record(value.caption)) {
        const caption={};
        if(typeof value.caption.base_caption==='string')caption.base_caption=value.caption.base_caption;
        if(Array.isArray(value.caption.char_captions))caption.char_captions=value.caption.char_captions.slice(0,MAX_GENERATION_NODES+1).map(character).filter(Boolean);
        if(Object.keys(caption).length)result.caption=caption;
    }
    for(const key of ['use_coords','use_order','legacy_uc'])if(typeof value[key]==='boolean')result[key]=value[key];
    return Object.keys(result).length?result:undefined;
}
function receipt(value) {
    if(!record(value))return undefined;
    const result={};
    if(value.version===1)result.version=1;
    if(['auto','manual'].includes(value.mode))result.mode=value.mode;
    for(const key of ['model','profile'])if(identifier(value[key])!==undefined)result[key]=value[key];
    for(const key of ['reasons','changedKeys'])if(Array.isArray(value[key]))result[key]=value[key].slice(0,32).filter(item=>
        typeof item==='string'&&/^(?:[A-Z][A-Z0-9_]{0,79}|draw\.(?:width|height|steps|scale|rescale|sampler)|connection\.naiAdvanced)$/.test(item));
    const effective=record(value.effective)?value.effective:record(value.effectiveDraw)?value.effectiveDraw:null;
    if(effective) {
        const draw={};
        for(const key of ['width','height','steps','scale','rescale'])if(finite(effective[key]))draw[key]=effective[key];
        if(identifier(effective.sampler)!==undefined)draw.sampler=effective.sampler;
        if(Object.keys(draw).length)result.effective=draw;
    }
    return Object.keys(result).length?result:undefined;
}
// Explicit native generation fields only. References, images, credentials,
// endpoints and arbitrary provider/request objects are never retained here.
function generationOf(data,includeNested=true) {
    if(!record(data))return {};
    const result={};
    for(const key of numberFields)if(finite(data[key])||key==='skip_cfg_above_sigma'&&data[key]===null)result[key]=data[key];
    for(const key of flagFields)if(typeof data[key]==='boolean')result[key]=data[key];
    for(const key of promptFields)if(typeof data[key]==='string')result[key]=data[key];
    for(const key of ['model','sampler','noise_schedule','source','software'])if(identifier(data[key])!==undefined)result[key]=data[key];
    for(const [from,to]of [['Source','source'],['Software','software']])if(!own(result,to)&&identifier(data[from])!==undefined)result[to]=data[from];
    const description=typeof data.Description==='string'?data.Description:data.description;
    if(typeof description==='string')result.description=description;
    for(const key of ['v4_prompt','v4_negative_prompt']) {const value=v4Caption(data[key]);if(value)result[key]=value;}
    if(Array.isArray(data.characterPrompts))result.characterPrompts=data.characterPrompts.slice(0,MAX_GENERATION_NODES+1).map(character).filter(Boolean);
    const decision=receipt(data.naiParameterDecision);if(decision)result.naiParameterDecision=decision;
    // A complete request's native parameters win over an outer saved draft.
    if(includeNested) {
        Object.assign(result,generationOf(nestedOf(data),false));
    }
    const effective=result.naiParameterDecision?.effective;
    if(effective)for(const [from,to]of [['width','width'],['height','height'],['steps','steps'],['scale','scale'],['rescale','cfg_rescale'],['sampler','sampler']]) {
        if(!own(result,to)&&own(effective,from))result[to]=effective[from];
    }
    return result;
}
function boundedGeneration(value,warn) {
    let nodes=0,tooLong=false;
    const visit=(item,depth=0)=>{
        if(++nodes>MAX_GENERATION_NODES||depth>12)throw Error('budget');
        if(typeof item==='string'&&new TextEncoder().encode(item).length>MAX_GENERATION_TEXT)tooLong=true;
        if(item&&typeof item==='object')for(const child of Object.values(item))visit(child,depth+1);
    };
    try {
        visit(value);
        if(tooLong||new TextEncoder().encode(JSON.stringify(value)).length>MAX_GENERATION_BYTES)throw Error('budget');
        return Object.keys(value).length?value:undefined;
    } catch {warn('图片生成参数归档超过读取上限，已省略；主提示词仍保留。');}
}
function negativeOf(data) {
    const nested=nestedOf(data);
    return [nested.v4_negative_prompt?.caption?.base_caption,data.v4_negative_prompt?.caption?.base_caption,
        nested.uc,nested.negative_prompt,nested.negative,data.uc,data.negative_prompt,data.negative].find(value=>typeof value==='string');
}

function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
        crc ^= byte;
        for (let bit=0;bit<8;bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function parametersOf(data) {
    const result = {};
    const numeric = ['seed','steps','width','height','scale','cfg_scale','cfg_rescale','params_version','ucPreset'];
    for (const key of numeric) {
        const value = data[key];
        if ((typeof value === 'number' || typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value)) &&
            Number.isFinite(Number(value))) result[key] = Number(value);
    }
    for (const key of ['model','sampler','noise_schedule']) {
        if (typeof data[key] === 'string' && data[key].length <= 200 && !/[\r\n\0]/.test(data[key])) result[key] = data[key];
    }
    if (typeof data.qualityToggle === 'boolean') result.qualityToggle = data.qualityToggle;
    return Object.keys(result).length ? result : undefined;
}

function fromObject(data, source, depth=0, warn=()=>{}) {
    if (!record(data) || depth>5) return null;
    const nested=nestedOf(data);
    const actual=[nested.v4_prompt?.caption?.base_caption,data.v4_prompt?.caption?.base_caption].find(present);
    const positive = [actual,data.prompt,data.input,data.positive,nested.prompt,nested.input,nested.positive].find(present);
    if (positive !== undefined) {
        if(actual!==undefined&&[data.prompt,data.input,data.positive,nested.prompt,nested.input,nested.positive].some(value=>present(value)&&value!==actual))
            warn('图片旧 prompt/input 与实际 v4 全局提示词不同，已优先读取 v4 全局原文；人物分栏单独保留。');
        const actualNegative=[nested.v4_negative_prompt?.caption?.base_caption,data.v4_negative_prompt?.caption?.base_caption].find(value=>typeof value==='string');
        if(actualNegative!==undefined&&[data.uc,data.negative_prompt,data.negative,nested.uc,nested.negative_prompt,nested.negative].some(value=>typeof value==='string'&&value!==actualNegative))
            warn('图片旧负面提示词与实际 v4 全局负词不同，已优先读取 v4 全局原文。');
        const negative=negativeOf(data) ?? '';
        const parameters = {...parametersOf(data),...parametersOf(nested)};
        return {positive,negative,source,...(Object.keys(parameters).length ? {parameters} : {}),generation:generationOf(data)};
    }
    for (const key of ['parameters','nai','data','metadata','comment','Comment','generation','generation_data','image','extra']) {
        let child = data[key];
        if (typeof child === 'string' && /^\s*\{/.test(child)) {
            try { child=JSON.parse(child); } catch { continue; }
        }
        const found = typeof child==='string' ? fromWebUi(child,source) : fromObject(child,source,depth+1,warn);
        if (found) {
            const parameters={...parametersOf(data),...parametersOf(nested),...found.parameters};
            return {...found,...(Object.keys(parameters).length?{parameters}:{}),generation:{...generationOf(data),...found.generation}};
        }
    }
    const description=[data.Description,data.description].find(present),software=data.Software ?? data.software;
    if(description!==undefined&&typeof software==='string'&&/novelai/i.test(software)) {
        const comment=parseRecord(data.Comment ?? data.comment) ?? {};
        return fromObject({...data,positive:description,parameters:{...nested,...comment,...nestedOf(comment)}},source,depth+1,warn);
    }
    return null;
}

function fromWebUi(text, source) {
    const settings = [...text.matchAll(/\r?\nSteps:\s*\d+[^\r\n]*(?:\r?\n|$)/g)].at(-1);
    const content = settings ? text.slice(0,settings.index) : text;
    const marker = /\r?\nNegative prompt:[ \t]?/.exec(content);
    if (!settings && !marker) return null;
    const positive = marker ? content.slice(0,marker.index) : content;
    if (!positive.trim()) return null;
    const negative = marker ? content.slice(marker.index+marker[0].length) : '';
    const parameters = {};
    if (settings) {
        const values = settings[0].trim();
        for (const [label,key] of [['Steps','steps'],['Seed','seed'],['CFG scale','scale']]) {
            const value = values.match(new RegExp('(?:^|,\\s*)'+label+':\\s*(-?\\d+(?:\\.\\d+)?)'))?.[1];
            if (value !== undefined && Number.isFinite(Number(value))) parameters[key] = Number(value);
        }
        for (const [label,key] of [['Sampler','sampler'],['Model','model']]) {
            const value = values.match(new RegExp('(?:^|,\\s*)'+label+':\\s*([^,\\r\\n]{1,200})'))?.[1];
            if (value) parameters[key] = value.trim();
        }
        const size = values.match(/(?:^|,\s*)Size:\s*(\d+)x(\d+)/);
        if (size) { parameters.width=Number(size[1]); parameters.height=Number(size[2]); }
    }
    return {positive,negative,source,...(Object.keys(parameters).length ? {parameters} : {})};
}

function fromTexts(entries, format, warn) {
    const fragments=[],headers={};
    for(const [key,text]of entries) {
        const name=key.toLowerCase();
        if(['source','software'].includes(name)&&identifier(text)!==undefined)headers[name]=text;
        const object=parseRecord(text);if(object)fragments.push(object);
    }
    const merge=result=>{
        if(!result)return null;
        const parameters=Object.assign({},...fragments.map(value=>({...parametersOf(value),...parametersOf(nestedOf(value))})),result.parameters);
        const generation=Object.assign({},headers,parameters,...fragments.map(value=>generationOf(value)),result.generation);
        if(!generation.model)generation.model=modelFromSource(generation.source);
        if(generation.model===undefined)delete generation.model;
        const negative=result.negative || fragments.map(negativeOf).find(value=>typeof value==='string') ||
            entries.find(([key])=>['negativeprompt','negative_prompt','uc'].includes(key.toLowerCase()))?.[1] || '';
        if(![generation.prompt,generation.input,generation.positive].some(value=>typeof value==='string'))generation.prompt=result.positive;
        if(![generation.uc,generation.negative_prompt,generation.negative].some(value=>typeof value==='string'))generation.uc=negative;
        return {...result,negative,...(Object.keys(parameters).length?{parameters}:{}),generation};
    };
    // A known prompt field wins over a generic Description such as a camera caption.
    for (const [key,text] of entries) {
        if (!['comment','usercomment','parameters','prompt'].includes(key.toLowerCase())) continue;
        const source = format+' '+key;
        if (/^\s*\{/.test(text)) {
            try {
                const found = fromObject(JSON.parse(text),source,0,warn);
                if (found) return merge(found);
            } catch {
                // A field explicitly named prompt can begin with legal NAI {weight} syntax.
                if (key.toLowerCase()!=='prompt') warn('图片中的 '+key+' JSON 无法读取，已跳过。');
            }
        }
        const webui = fromWebUi(text,source);
        if (webui) return merge(webui);
        if (key.toLowerCase()==='prompt' && present(text)) return merge({positive:text,negative:'',source});
    }
    const software = entries.find(([key])=>key.toLowerCase()==='software')?.[1] ?? '';
    if (/novelai/i.test(software)) {
        const description = entries.find(([key])=>key.toLowerCase()==='description')?.[1];
        if (present(description)) return merge({positive:description,negative:'',source:format+' Description'});
    }
    return null;
}

async function inflate(bytes, format, limit) {
    if (typeof DecompressionStream !== 'function') throw Error('当前浏览器不支持读取压缩图片元数据。');
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format)).getReader();
    const chunks = [];
    let length=0;
    try {
        for (;;) {
            const {done,value} = await reader.read();
            if (done) break;
            length += value.byteLength;
            if (length>limit) throw Error('图片元数据解压后超过读取上限，已跳过。');
            chunks.push(value);
        }
    } finally {
        try { await reader.cancel(); } catch { /* A failed decoder is already closed. */ }
        reader.releaseLock();
    }
    const result = new Uint8Array(length);
    let offset=0;
    for (const chunk of chunks) { result.set(chunk,offset); offset+=chunk.length; }
    return result;
}

async function pngTexts(bytes, limit, warn) {
    const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength), entries=[];
    let used=0;
    for (let at=8,count=0;at+12<=bytes.length && count<4096;count++) {
        const size = view.getUint32(at), end=at+12+size;
        if (end>bytes.length) { warn('PNG 元数据块不完整，已停止读取。'); break; }
        const type = ascii(bytes.subarray(at+4,at+8));
        if (type==='IEND') break;
        if (['tEXt','iTXt','zTXt'].includes(type)) {
            const data = bytes.subarray(at+8,at+8+size), zero=data.indexOf(0);
            const key = zero>=1 && zero<=79 ? ascii(data.subarray(0,zero)) : '';
            if (textKeys.has(key.toLowerCase())) {
                if (size>limit || used>=limit) { warn('图片元数据超过读取上限，已跳过。'); break; }
                if (crc32(bytes.subarray(at+4,at+8+size))!==view.getUint32(at+8+size)) {
                    warn('PNG '+key+' 元数据校验失败，已跳过。'); at=end; continue;
                }
                try {
                    let raw;
                    if (type==='tEXt') raw=data.subarray(zero+1);
                    else if (type==='zTXt') {
                        if (data[zero+1]!==0) throw Error('PNG 元数据使用了不支持的压缩方式。');
                        raw=await inflate(data.subarray(zero+2),'deflate',limit-used);
                    } else {
                        const flag=data[zero+1],method=data[zero+2];
                        const languageEnd=data.indexOf(0,zero+3),translatedEnd=data.indexOf(0,languageEnd+1);
                        if (languageEnd<0 || translatedEnd<0 || flag>1 || method!==0) throw Error('PNG 国际文本块格式无效。');
                        raw=data.subarray(translatedEnd+1);
                        if (flag) raw=await inflate(raw,'deflate',limit-used);
                    }
                    used += raw.byteLength;
                    if (used>limit) throw Error('图片元数据超过读取上限，已跳过。');
                    // tEXt is Latin-1 by specification; NovelAI also writes UTF-8 in this field.
                    let text;
                    try { text=utf8(raw); } catch (error) { if (type==='iTXt') throw error; text=ascii(raw); }
                    entries.push([key,text]);
                } catch (error) { warn(error instanceof TypeError ? 'PNG 文本编码或压缩数据无效，已跳过。' : error.message); }
            }
        }
        at=end;
    }
    return entries;
}

function exifTexts(bytes, limit) {
    if (ascii(bytes.subarray(0,6))==='Exif\0\0') bytes=bytes.subarray(6);
    if (bytes.length<8) return [];
    const order=ascii(bytes.subarray(0,2));
    if (!['II','MM'].includes(order)) return [];
    const little=order==='II',view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    const u16=at=>at>=0 && at+2<=bytes.length ? view.getUint16(at,little) : undefined;
    const u32=at=>at>=0 && at+4<=bytes.length ? view.getUint32(at,little) : undefined;
    if (u16(2)!==42) return [];
    const entries=[],visited=new Set();
    let used=0;
    function directory(at,depth=0) {
        if (!Number.isInteger(at) || depth>3 || visited.has(at)) return;
        visited.add(at);
        const count=u16(at);
        if (count===undefined || count>512 || at+2+count*12+4>bytes.length) return;
        for (let i=0;i<count;i++) {
            const entry=at+2+i*12,tag=u16(entry),type=u16(entry+2),count=u32(entry+4);
            if (tag===0x8769 && type===4 && count===1) { directory(u32(entry+8),depth+1); continue; }
            if (![0x9286,0x010e,0x0131].includes(tag) || ![1,2,7].includes(type) || !count || used+count>limit) continue;
            const start=count<=4 ? entry+8 : u32(entry+8);
            if (!Number.isInteger(start) || start+count>bytes.length) continue;
            used+=count;
            let raw=bytes.subarray(start,start+count),text;
            if (tag===0x9286) {
                if (raw.length<8) continue;
                const prefix=ascii(raw.subarray(0,8)); raw=raw.subarray(8);
                try {
                    if (prefix.startsWith('UNICODE')) {
                        const order=raw[0]===0xfe && raw[1]===0xff ? 'utf-16be' :
                            raw[0]===0xff && raw[1]===0xfe ? 'utf-16le' : little?'utf-16le':'utf-16be';
                        text=new TextDecoder(order,{fatal:true}).decode(raw);
                    } else if (prefix.startsWith('ASCII') || prefix==='\0'.repeat(8)) text=utf8(raw);
                    else continue;
                } catch { continue; }
            } else { try { text=utf8(raw); } catch { text=ascii(raw); } }
            text=text.replace(/\0+$/,'');
            entries.push([tag===0x9286?'UserComment':tag===0x010e?'Description':'Software',text]);
        }
    }
    directory(u32(4));
    return entries;
}

function xmlEntities(text) {
    return text.replace(/&(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);/gi,value=>{
        const named={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"};
        if(own(named,value))return named[value];
        const code=value[2]?.toLowerCase()==='x'?parseInt(value.slice(3,-1),16):Number(value.slice(2,-1));
        return Number.isInteger(code)&&code>0&&code<=0x10ffff&&!(code>=0xd800&&code<=0xdfff)?String.fromCodePoint(code):'\ufffd';
    });
}
// Common XMP prompt attributes/elements only, not a general RDF interpreter.
// No DOM/network/entity expansion is involved; unsupported packets remain inert.
function xmpTexts(bytes,limit,warn) {
    if(bytes.length>limit) {warn('XMP 元数据超过读取上限，已跳过。');return [];}
    let xml;
    try {xml=utf8(bytes);}catch {warn('XMP 文本编码无效，已跳过。');return [];}
    if(/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(xml)) {warn('XMP 包含不支持的实体定义，已跳过。');return [];}
    xml=xml.replace(/<!--[\s\S]*?-->/g,'');
    const entries=[];
    let used=0;
    const add=(name,value)=>{
        const key=name.split(':').at(-1).toLowerCase();
        if(!textKeys.has(key)||entries.length>=128)return;
        const text=xmlEntities(value),size=new TextEncoder().encode(text).length;
        if(used+size>limit)return;
        used+=size;entries.push([key,text]);
    };
    const scan=xml.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g,value=>' '.repeat(value.length));
    let count=0;
    for(const match of scan.matchAll(/<([A-Za-z_][\w.:-]*)\b[^>]*>/g)) {
        if(++count>2048)break;
        for(const attribute of match[0].matchAll(/\b([A-Za-z_][\w.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g))
            add(attribute[1],attribute[2]??attribute[3]);
        const name=match[1],key=name.split(':').at(-1).toLowerCase();
        if(!textKeys.has(key)||name.toLowerCase()==='rdf:description'||match[0].endsWith('/>'))continue;
        const start=match.index+match[0].length,end=scan.indexOf('</'+name,start);
        if(end<0||!/^\s*>/.test(xml.slice(end+name.length+2,end+name.length+34)))continue;
        const body=xml.slice(start,end);
        // A simple RDF language/list wrapper is permitted inside dc:description.
        const pieces=body.split(/(<!\[CDATA\[[\s\S]*?\]\]>)/g);
        const value=pieces.map(piece=>piece.startsWith('<![CDATA[')?piece.slice(9,-3):
            xmlEntities(piece.replace(/<[^>]{0,4096}>/g,''))).join('');
        // add() decodes entities once; preserve already decoded element text.
        add(name,value.replaceAll('&','&amp;'));
    }
    return entries;
}

function jpegTexts(bytes, limit, warn) {
    const entries=[];
    let used=0;
    for (let at=2,count=0;at+4<=bytes.length && count<512;count++) {
        if (bytes[at++]!==0xff) break;
        while (bytes[at]===0xff) at++;
        const marker=bytes[at++];
        if ([0xda,0xd9].includes(marker)) break;
        if (marker===0x01 || marker>=0xd0 && marker<=0xd7) continue;
        const size=(bytes[at]<<8)|bytes[at+1];
        if (size<2 || at+size>bytes.length) break;
        if (marker===0xe1 && used<limit) {
            const payload=bytes.subarray(at+2,at+size),header='http://ns.adobe.com/xap/1.0/\0';
            const found=ascii(payload.subarray(0,header.length))===header?
                xmpTexts(payload.subarray(header.length),limit-used,warn):exifTexts(payload,limit-used);
            used+=found.reduce((sum,[,text])=>sum+new TextEncoder().encode(text).length,0);
            entries.push(...found);
        } else if(marker===0xfe && used<limit) {
            const raw=bytes.subarray(at+2,at+size);
            if(raw.length<=limit-used) {
                let text;try {text=utf8(raw);}catch {text=ascii(raw);}
                used+=raw.length;entries.push(['Comment',text]);
            }
        }
        at+=size;
    }
    return entries;
}

function webpTexts(bytes, limit, warn) {
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),entries=[];
    let used=0;
    const end=Math.min(bytes.length,view.getUint32(4,true)+8);
    for (let at=12,count=0;at+8<=end && count<512;count++) {
        const type=ascii(bytes.subarray(at,at+4)),size=view.getUint32(at+4,true);
        if (at+8+size>end) break;
        if (['EXIF','XMP '].includes(type) && used<limit) {
            const payload=bytes.subarray(at+8,at+8+size);
            const found=type==='EXIF'?exifTexts(payload,limit-used):xmpTexts(payload,limit-used,warn);
            used+=found.reduce((sum,[,text])=>sum+new TextEncoder().encode(text).length,0);
            entries.push(...found);
        }
        at+=8+size+(size%2);
    }
    return entries;
}

async function stealthTexts(bytes, mime, decodePixels, limit, maxPixels, warn) {
    if (typeof decodePixels!=='function') return [];
    const pixels=await decodePixels(bytes,mime),{width,height,data}=pixels ?? {};
    if (!Number.isInteger(width) || !Number.isInteger(height) || width<=0 || height<=0 ||
        width*height>maxPixels || !(data instanceof Uint8Array || data instanceof Uint8ClampedArray) ||
        data.length!==width*height*4) return [];
    for(const channels of ['alpha','rgb']) {
        const count=width*height*(channels==='rgb'?3:1);
        let position=0;
        const bit = () => {
            const pixel=channels==='rgb'?Math.floor(position/3):position;
            const channel=channels==='rgb'?position%3:3;
            const x=Math.floor(pixel/height),y=pixel%height;position++;
            return data[(y*width+x)*4+channel]&1;
        };
        const read = length => {
            const result=new Uint8Array(length);
            for (let i=0;i<length;i++) for (let b=0;b<8;b++) result[i]=(result[i]<<1)|bit();
            return result;
        };
        if(count<15*8+32)continue;
        const magic=ascii(read(15)),prefix=channels==='rgb'?'stealth_rgb':'stealth_png';
        if(![prefix+'comp',prefix+'info'].includes(magic))continue;
        let length=0;
        for(let b=0;b<32;b++)length=length*2+bit();
        if(!length||length%8||length>limit*8||position+length>count) {
            warn('图片隐写元数据长度无效或超过读取上限，已跳过。');return [];
        }
        try {
            const payload=read(length/8),expanded=magic.endsWith('comp')?await inflate(payload,'gzip',limit):payload;
            return [['Comment',utf8(expanded)]];
        } catch(error) {warn(error instanceof TypeError?'图片隐写元数据无效，已跳过。':error.message);return [];}
    }
    return [];
}

/**
 * Embedded metadata only; no network requests or visual inference.
 * decodePixels?(bytes,mime) => {width,height,data:RGBA} enables PNG alpha/RGB
 * stealth `info` (UTF-8) and `comp` (gzip) reads without changing source pixels.
 * includeGeneration:true adds a bounded, allowlisted native generation archive;
 * absent/false preserves the existing public result fields.
 * No recognized prompt returns null. onWarning? also receives warnings when no prompt survives.
 */
export async function readImageMetadata(source, options={}) {
    const maxBytes=Math.min(DEFAULT_MAX_BYTES,Number(options.maxBytes)||DEFAULT_MAX_BYTES);
    const maxText=Math.min(DEFAULT_MAX_TEXT,Number(options.maxTextBytes)||DEFAULT_MAX_TEXT);
    const maxPixels=Math.min(DEFAULT_MAX_PIXELS,Number(options.maxPixels)||DEFAULT_MAX_PIXELS);
    const warnings=[];
    const warn=message=>{
        if (warnings.length>=12 || warnings.includes(message)) return;
        warnings.push(message);
        try { options.onWarning?.(message); } catch { /* UI callbacks cannot break parsing. */ }
    };
    if (!(source instanceof Uint8Array) && !(source instanceof Blob)) return null;
    if ((source instanceof Blob ? source.size : source.byteLength)>maxBytes) {
        warn('图片超过元数据读取大小上限，已跳过。'); return null;
    }
    try {
        const bytes=source instanceof Uint8Array ? source : new Uint8Array(await source.arrayBuffer());
        let entries=[],format,mime;
        if (bytes.length>=8 && PNG.every((value,i)=>bytes[i]===value)) {
            format='PNG'; mime='image/png'; entries=await pngTexts(bytes,maxText,warn);
        } else if (bytes.length>=4 && bytes[0]===0xff && bytes[1]===0xd8) {
            format='JPEG'; entries=jpegTexts(bytes,maxText,warn);
        } else if (bytes.length>=12 && ascii(bytes.subarray(0,4))==='RIFF' && ascii(bytes.subarray(8,12))==='WEBP') {
            format='WebP'; entries=webpTexts(bytes,maxText,warn);
        } else return null;
        let result=fromTexts(entries,format,warn);
        if (!result && mime) {
            const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
            const width=bytes.length>=24 ? view.getUint32(16) : 0,height=bytes.length>=24 ? view.getUint32(20) : 0;
            if (width && height && width*height<=maxPixels) {
                try { result=fromTexts(await stealthTexts(bytes,mime,options.decodePixels,maxText,maxPixels,warn),'PNG stealth',warn); }
                catch { warn('图片隐写元数据未能读取，已跳过。'); }
            }
        }
        if(!result)return null;
        const {generation,...standard}=result;
        const archive=options.includeGeneration===true?boundedGeneration(generation ?? {},warn):undefined;
        return {...standard,...(archive?{generation:archive}:{}),...(warnings.length?{warnings}:{})};
    } catch { warn('图片元数据格式损坏，已跳过。'); return null; }
}
