import {resolveNaiParameters} from './nai-auto-parameters.js';
// Frame metadata is planning context only. It never changes a user's request.
const NATIVE_PROTOCOLS = new Set(['grok','gemini','seedream','qwen','minimax']);
const LATENT_CANVASES = new Set(['EmptyLatentImage','EmptySD3LatentImage','EmptyFlux2LatentImage',
    'EmptyStableCascadeLatentImage']);
const own = (value,key) => value && Object.hasOwn(value,key);
const record = value => value && typeof value==='object' && !Array.isArray(value);

export const FRAME_PLANNING_INSTRUCTION =
    'planningFrame describes the configured output canvas for this request, not the size of the room or the body. ' +
    'Unless planningFrame.locked is false, its selection is locked: compose for the supplied aspect or dimensions, and do not silently switch output size. If locked is false, automatic canvas selection is enabled: choose a coherent shot and state horizontal or vertical layout needs in shot.layout; the workshop will choose a bounded canvas for that shot. ' +
    'Select one coherent shot distance that contains the chosen action, its important contact points and the explicitly requested setting or objects. ' +
    'Choose camera distance, depth, placement and negative space to fit that canvas; do not choose portrait or landscape from the number of people alone. ' +
    'Do not combine conflicting close-up, upper-body, full-body and wide-shot directions. Distinguish intentional occlusion from out-of-frame cropping. ' +
    'When orientation is unknown, the provider or workflow determines the final canvas: do not claim a known width, height, ratio or guaranteed crop. ' +
    'Preserve the explicit user focus and the established stylized body proportions; canvas dimensions are not a realism requirement.';

function unknown(source,notes) {
    return {source,orientation:'unknown',locked:true,notes};
}

function dimension(value) {
    if (typeof value!=='number' && typeof value!=='string') return undefined;
    if (typeof value==='string' && !/^\d+$/.test(value.trim())) return undefined;
    const number=Number(value);
    return Number.isSafeInteger(number) && number>0 && number<=65536 ? number : undefined;
}

function orientation(width,height) {
    return width===height ? 'square' : width>height ? 'landscape' : 'portrait';
}

function dimensions(source,width,height,notes) {
    let a=width,b=height;
    while (b) [a,b]=[b,a%b];
    return {source,width,height,aspect:(width/a)+':'+(height/a),orientation:orientation(width,height),locked:true,
        ...(notes && {notes})};
}

function aspectFrame(value) {
    if (typeof value!=='string') return undefined;
    const aspect=value.trim(),match=/^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(aspect);
    if (!match) return undefined;
    const width=Number(match[1]),height=Number(match[2]);
    if (!(width>0 && height>0 && Number.isFinite(width) && Number.isFinite(height)) || width>65536 || height>65536) return undefined;
    return {source:'configured',aspect,orientation:orientation(width,height),locked:true};
}

function workflowFrame(config) {
    const graph=config.comfyWorkflow?.graph;
    if (!record(graph)) return unknown('workflow','The workflow does not expose a safely readable canvas.');
    const nodes=Object.values(graph).filter(record);
    // A literal initial latent is not enough to promise the final crop when
    // subsequent geometry changes are present. Unknown is safer than guessing.
    if (nodes.some(node=>/resize|upscale|crop|imagescale|latentscale/i.test(node.class_type ?? ''))) {
        return unknown('workflow','The workflow contains resize, upscale or crop nodes; final canvas is not inferred.');
    }
    const canvases=nodes.filter(node=>LATENT_CANVASES.has(node.class_type));
    if (!canvases.length) return unknown('workflow','No supported literal latent canvas was found; image-input and custom workflows keep their own dimensions.');
    const sizes=[];
    for (const node of canvases) {
        const width=dimension(node.inputs?.width),height=dimension(node.inputs?.height);
        if (!width || !height) return unknown('workflow','A workflow canvas uses linked, missing or invalid dimensions.');
        sizes.push([width,height]);
    }
    const unique=new Map(sizes.map(size=>[size.join('x'),size]));
    if (unique.size!==1) return unknown('workflow','The workflow has multiple different canvas sizes; no single output ratio is assumed.');
    const [width,height]=unique.values().next().value;
    return dimensions('workflow',width,height,'Read from supported literal latent canvas inputs; custom nodes or the service can still affect the final output.');
}

/** A bounded, JSON-safe description of the request's existing canvas setting. */
export function planningFrame(config={},draw) {
    const protocol=config.imageProtocol || 'nai';
    if (protocol==='comfy') return workflowFrame(config);
    if (protocol==='nai') {
        const options=record(draw) ? draw : record(config.planningDraw) ? config.planningDraw : {};
        const width=dimension(own(options,'width') ? options.width : 832);
        const height=dimension(own(options,'height') ? options.height : 1216);
        const valid=width>=64 && width<=2048 && height>=64 && height<=2048 &&
            width%64===0 && height%64===0 && width*height<=3145728;
        if(valid && config.naiAdjustment?.mode==='auto' && !config.naiParameterDecision) {
            const base={...options,width,height,steps:options.steps ?? 28,scale:options.scale ?? 5,rescale:options.rescale ?? 0,sampler:options.sampler ?? 'k_euler_ancestral',seed:options.seed ?? null,count:options.count ?? 1,quality:options.quality ?? false};
            const resolved=resolveNaiParameters({connection:config,draw:base,plan:{base:'',characters:[]},adjustment:config.naiAdjustment,bound:config.naiParameterBinding});
            const fixed=!!config.naiParameterBinding || ['comic','poster'].includes(config.naiParameterContext?.kind);
            return {...dimensions('workshop-auto',resolved.draw.width,resolved.draw.height),locked:fixed,
                notes:fixed?'Automatic parameters use the bound style or task canvas.':'Automatic canvas may adapt to the final shot within the existing pixel budget; describe layout needs clearly.'};
        }
        return valid ? dimensions('configured',width,height) :
            unknown('configured','Configured dimensions are invalid; fix the canvas before submitting the image request.');
    }
    if (NATIVE_PROTOCOLS.has(protocol)) {
        const value=config[protocol+'Aspect'] || '2:3';
        if (value==='auto') return unknown('provider-auto','The image provider chooses the canvas; do not promise an exact crop.');
        return aspectFrame(value) ?? unknown('configured','The configured aspect is not a readable numeric ratio.');
    }
    // Most compatible automatic sizes are omitted and belong to the provider.
    // The explicit MiniMax H3 adapter instead fixes its pure-text default to
    // aspect_ratio=2:3 (area=2K); describe that actual choice without guessing
    // the provider's resulting pixel dimensions.
    const value=config.otherSize || 'auto';
    if(value==='auto' && config.openaiReferenceMode==='minimax-json')return aspectFrame('2:3');
    if (value==='auto') return unknown('provider-auto','The image provider chooses the canvas; do not promise an exact crop.');
    const match=typeof value==='string' && /^(\d+)x(\d+)$/.exec(value);
    const width=match && dimension(match[1]),height=match && dimension(match[2]);
    return width && height ? dimensions('configured',width,height) :
        unknown('configured','The configured image size is not a readable width x height.');
}
