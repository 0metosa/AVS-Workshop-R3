import {SHOT_ROLE_LIMITS,assertCoherentFraming} from './shots.js';

export const REVISION_LIMIT = 800;
export const REVISION_GROUPS = {
    background:'背景与环境',framing:'景别与机位',light:'光线',layout:'构图与人物站位',outfit:'服饰与配饰',pose:'姿势与表情',raw:'提示词'
};

export function revisionFields(plan, manual = false, poster = false) {
    if (!plan?.shot) return plan?.base && Array.isArray(plan.characters) ? [
        {group:'raw',path:'base',label:'场景正面词'},{group:'raw',path:'negative',label:'场景负面词'},
        ...plan.characters.flatMap((role,index)=>['positive','negative'].map(key=>({group:'raw',path:'characters.'+index+'.'+key,
            label:(role.label || '人物 '+(index+1))+(key==='positive'?'正面词':'负面词')})))
    ] : [];
    const fields = [{group:'background',path:'base',label:'背景与环境'},
        ...(!poster ? [{group:'framing',path:'shot.framing',label:'景别'}] : []),
        {group:'framing',path:'shot.camera',label:'机位'},
        {group:'light',path:'shot.lighting',label:'光线'},{group:'layout',path:'shot.layout',label:'构图'}];
    for (const [index,role] of plan.characters.entries()) {
        const name = role.label || '人物 '+(index+1);
        const keys = [['outfit','outfit','穿搭'],['pose','pose','姿势'],['pose','expression','表情'],['pose','gaze','视线']];
        if (!poster) keys.push(['layout','side','左右位置'],['layout','depth','前后景']);
        fields.push(...keys.map(([group,key,label])=>({group,path:'characters.'+index+'.'+key,label:name+' · '+label})));
    }
    return fields;
}

export function revisionValue(plan,path) {
    return path.split('.').reduce((value,key)=>value?.[key],plan) ?? '';
}

export function applyRevision(plan, fields, changes) {
    if (!changes || Array.isArray(changes) || typeof changes!=='object') throw Error('缺少要修改的画面细节。');
    const updated = structuredClone(plan);
    let count=0;
    for (const {path,label} of fields) {
        if (!Object.hasOwn(changes,path)) continue;
        const value=changes[path];
        const keys=path.split('.'), key=keys.pop(), node=keys.reduce((parent,part)=>parent[part],updated);
        const limit=Math.max(path==='base'?2200:600,SHOT_ROLE_LIMITS[key]??0,revisionValue(plan,path).length);
        if (typeof value!=='string') throw Error(label+'的修改格式不正确。');
        if (value.length>limit) throw Error(label+'超过 '+limit+' 字符，请精简后再试。');
        const text=value.trim();
        const options = key==='side' ? ['auto','left','center','right'] : key==='depth' ? ['auto','foreground','midground','background'] : null;
        if (options && !options.includes(text)) throw Error(label+'的位置无效。');
        if (key==='framing')assertCoherentFraming(text);
        if (!text && ['base','positive','framing','focus'].includes(key)) throw Error(label+'不能留空。');
        if (revisionValue(plan,path)===text) continue;
        node[key]=text;
        count++;
    }
    if (!count) throw Error('选中的细节没有变化，请调整要求。');
    // Automatic relations belong to the original scene. A deliberate edit must
    // never be overridden by a stale relation retained from that old plan.
    delete updated.sceneStructure;
    return updated;
}

// Local shot alternatives affect the two existing camera fields only. The
// displayed names and the exact text used by renderShot share this table.
export const CAMERA_OPTIONS = {
    distance:{
        original:['原景别',''],close:['近景','close-up'],medium:['中景','medium shot'],
        full:['全身','full body'],wide:['远景','wide shot']
    },
    angle:{
        original:['原机位',''],eye:['平视','eye-level view'],low:['仰拍','low-angle view'],
        high:['俯拍','high-angle view'],side:['侧拍','side view']
    }
};

export function cameraChanges(plan,{distance='original',angle='original'}={}){
    if(!plan?.shot)throw Error('这张图没有单独保存的镜头信息，请改用手动编辑。');
    const changes={};
    for(const [group,choice,path] of [['distance',distance,'shot.framing'],['angle',angle,'shot.camera']]){
        const options=CAMERA_OPTIONS[group];
        if(!Object.hasOwn(options,choice))throw Error('请选择有效的拍摄方式。');
        const value=options[choice][1];
        if(value && revisionValue(plan,path)!==value)changes[path]=value;
    }
    return changes;
}

export function revisionSubjects(plan){
    return [{value:'scene',label:'画面整体'},...(plan.characters??[]).map((role,i)=>{
        const id=role.archiveId||role.id;
        return {value:String(i),label:'人物 '+(i+1)+(role.label?' · '+role.label:'')+(id?' · '+id:'')};
    })];
}

export function singleFields(plan,subject) {
    if(!revisionSubjects(plan).some(v=>v.value===subject))throw Error('原图人物已变化，请重新选择。');
    const list=revisionFields(plan,true);
    if(plan.shot)list.push({path:'shot.focus',label:'视觉焦点',group:'layout'});
    return list.filter(({path})=>subject==='scene'?!path.startsWith('characters.'):path.startsWith('characters.'+subject+'.'));
}

export function quickRevision(plan,mode,selection){
    let fields,changes;
    if(mode==='camera'){
        fields=revisionFields(plan,true).filter(v=>v.group==='framing');
        changes=cameraChanges(plan,selection);
    }else if(mode==='single'){
        const {subject,path,value}=selection;
        fields=singleFields(plan,subject).filter(v=>v.path===path);
        if(fields.length!==1)throw Error('这个字段不属于所选人物或画面。');
        changes={[path]:value};
    }else throw Error('请重新选择修改方式。');
    const updated=applyRevision(plan,fields,changes);
    // Edited fields are intentionally narrower than a group rewrite. Keep
    // object ownership, contacts and the other people. Do not re-inject an
    // old pose into the selected actor or old setting over a new background.
    if(plan.sceneStructure){
        const facts=updated.sceneStructure=structuredClone(plan.sceneStructure);
        if(mode==='single'){
            const {subject,path}=selection;
            if(path.endsWith('.pose')&&Array.isArray(facts.poses)){
                const actor=plan.characters[subject].id;
                facts.poses=facts.poses.filter(item=>item.actor!==actor);
            }
            if(path==='base')delete facts.environment;
        }
    }
    return updated;
}
