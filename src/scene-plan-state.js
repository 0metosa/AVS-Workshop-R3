// Derived relations are valid only for the exact scene from which they came.
// Style selection, reference images and comic lettering do not change this key.
export function scenePlanKey(plan) {
    const fields=(value,keys)=>Object.fromEntries(keys.map(key=>[key,value?.[key] ?? '']));
    return JSON.stringify({base:plan?.base ?? '',negative:plan?.negative ?? '',
        shot:plan?.shot ? fields(plan.shot,['framing','camera','layout','focus','lighting']) : null,
        characters:(plan?.characters ?? []).map(role=>fields(role,['id','positive','negative','outfit','pose','expression','gaze','side','depth'])),
        interactions:(plan?.interactions ?? []).map(relation=>fields(relation,['actor','target','holder','action','response','object','contact']))});
}

export function retainSceneStructure(original,updated) {
    if (!original?.sceneStructure || scenePlanKey(original)===scenePlanKey(updated)) return updated;
    const {sceneStructure,...current}=updated;
    return current;
}

export function sceneStructureSummary(plan) {
    const data=plan?.sceneStructure;
    if (!data) return '';
    const labels={character:'人物',action:'动作与互动',environment:'环境空间',object:'物品',balanced:'人物与环境'};
    const names=new Map((plan.characters ?? []).map((role,index)=>[role.id,role.label || '人物 '+(index+1)]));
    const lines=['画面重点：'+(labels[data.intent] || '综合画面')];
    if(data.moment)lines.push('当前瞬间：'+data.moment);
    if(data.environment)lines.push('环境：'+data.environment);
    if(data.scale)lines.push('相对大小：'+data.scale);
    if(data.clearance)lines.push('空间留白：'+data.clearance);
    for(const object of data.objects ?? [])names.set(object.id,object.description);
    const named=value=>String(value).replace(/\b[po][1-9][0-9]*\b/g,id=>names.get(id) || id);
    for(const object of data.objects ?? [])lines.push('物品：'+[object.description,object.placement,object.state,object.sizeRelation].filter(Boolean).map(named).join('；'));
    for(const pose of data.poses ?? [])lines.push((names.get(pose.actor) || pose.actor)+'：'+
        [pose.phase,pose.orientation,pose.limbs,pose.support,pose.visibility].filter(Boolean).map(named).join('；'));
    for(const relation of data.relations ?? [])lines.push('关系：'+(names.get(relation.actor) || relation.actor)+' / '+
        (names.get(relation.target) || (relation.target==='scene'?'环境':relation.target))+' — '+named(relation.detail));
    if(data.mustShow?.length)lines.push('取景保留：'+data.mustShow.map(named).join('；'));
    return lines.join('\n');
}
