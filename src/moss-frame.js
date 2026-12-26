// Only the Daily graph, with a single unambiguous latent and sampler.
export function mossLatent(graph) {
    const nodes=Object.values(graph||{});
    if(!nodes.some(n=>n.class_type==='UNETLoader' && /(?:^|[/\\])moss_image[_\.]/i.test(n.inputs?.unet_name)))return;
    const samples=nodes.filter(n=>n.class_type==='KSampler');
    if(samples.length!==1)return;
    const id=samples[0].inputs?.latent_image?.[0], node=graph[id];
    if(node?.class_type!=='EmptyFlux2LatentImage')return;
    const {width,height}=node.inputs;
    if(Number.isInteger(width)&&Number.isInteger(height)&&width>0&&height>0&&width!==height)return id;
}
export function wideScene(text,count=0) {
    const scene=(text.split(/Scene to illustrate:/i).pop().split(/Draw fine tapered outlines/i)[0]).toLowerCase();
    if(count>=3||/subject\s*3\b|三人|四人|多人合影|群像|众人|\b(?:three|four|five|[3-9])[- ](?:adult|friend|character|people|person|figure|women|men|girl|boy)|\b[3-9](?:girls|boys)|\b(?:1girl,\s*2boys|2girls,\s*1boy|trio|group photo)\b/.test(scene))return true;
    if(/特写|拥抱|亲吻|接吻|\b(?:close[- ]?up|embrac\w*|hugg?\w*|kiss\w*)\b/.test(scene))return false;
    return /并肩|并排|对战|战斗|远景|全景|横构图|\b(?:side[- ]by[- ]side|duel|battle|fighting|panoram\w*|establishing shot|wide landscape|landscape orientation)\b/.test(scene);
}
export function applyMossFrame(request,mode,count) {
    if(!request.comfy||!['auto','portrait','landscape'].includes(mode))return;
    const graph=request.comfy.workflow.graph,id=mossLatent(graph);
    if(id==null)return;
    const wide=mode==='auto'?wideScene(request.comfy.positive||'',count):mode==='landscape';
    const {width,height}=graph[id].inputs;
    if(wide===(width>height))return;
    const workflow=structuredClone(request.comfy.workflow);
    for(const g of [workflow.graph,request.body.prompt])Object.assign(g[id].inputs,{width:height,height:width});
    request.comfy.workflow=workflow;
}

export function applyMossSampler(request,choice) {
    if(!['euler','dpmpp_2m'].includes(choice)||!request.comfy)return;
    const graph=request.comfy.workflow.graph;
    if(mossLatent(graph)==null)return;
    const id=Object.keys(graph).find(key=>graph[key].class_type==='KSampler');
    const current=graph[id].inputs.sampler_name;
    if(typeof current!=='string'||current===choice)return;
    const workflow=structuredClone(request.comfy.workflow);
    workflow.graph[id].inputs.sampler_name=choice;
    request.body.prompt[id].inputs.sampler_name=choice;
    request.comfy.workflow=workflow;
}
