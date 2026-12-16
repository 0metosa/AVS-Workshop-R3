import {spaceResolver,naiSpace} from './illustration/nai-space.js';
import {includesCue} from './illustration/nai-vocabulary.js';
import {naiContacts} from './illustration/nai-contact.js';
import {identityCaption} from './identity.js';
import {renderSceneStructure,normalizeSceneStructure} from './scene-structure.js';

export const SHOT_FIELDS = {framing:'景别', camera:'视角与机位', layout:'构图', focus:'视觉焦点', lighting:'光线'};
export const SHOT_ROLE_FIELDS = {outfit:'这一幕的穿搭', pose:'动作与姿势', expression:'表情', gaze:'视线'};
export const SHOT_ROLE_LIMITS = {outfit:1600,pose:1200,expression:280,gaze:280};
export const SHOT_ACTION_FIELDS = {action:'发起者动作', response:'接收者动作', object:'互动道具', contact:'接触点与道具位置'};
export const SHOT_SIDES = {auto:'自动', left:'左', center:'中', right:'右'};
export const SHOT_DEPTHS = {auto:'自动', foreground:'前景', midground:'中景', background:'后景'};

const shotText = (value, max = 280) => typeof value === 'string' ? value.trim().replace(/\s+/g,' ').slice(0,max) : '';
const shotFields = (value, fields) => Object.fromEntries(Object.keys(fields).map(key => {
    const text=shotText(value?.[key],281);
    if(text.length>280)throw Error(fields[key]+'超过 280 字符，请保留关键镜头或接触信息后重试。');
    return [key,text];
}));
const shotOption = (value, choices) => Object.hasOwn(choices,value) ? value : 'auto';
const roleFields = (role,index) => Object.fromEntries(Object.keys(SHOT_ROLE_FIELDS).map(key => {
    const limit = SHOT_ROLE_LIMITS[key];
    const text = typeof role?.[key]==='string' ? role[key].trim().replace(/\s+/g,' ') : '';
    if (text.length>limit) {
        if(key==='pose')throw Error('第 '+(index+1)+' 个人物的动作与姿势超过 '+limit+' 字符（当前 '+text.length+' 字符）。请重新提取镜头，只保留这一刻的姿势、支撑与接触关系；无需缩短正文或角色档案。');
        if(key!=='outfit')throw Error('第 '+(index+1)+' 个人物的'+SHOT_ROLE_FIELDS[key]+'超过 '+limit+' 字符，请精简关键动作后重试。');
        throw Error('第 ' + (index+1) + ' 个人物的穿搭描述超过 ' + limit + ' 字符。请精简为短摘要，保留服饰、配饰、鞋履及材质要点后重试。');
    }
    return [key,text];
}));

export function assertCoherentFraming(framing) {
    // Only reject explicit standalone mutually exclusive distances. Natural
    // descriptions and negated crop directions remain the planner's concern.
    const clauses=String(framing ?? '').toLowerCase().replace(/_/g,' ').split(/[,;；，]/).map(value=>value.trim());
    const full=clauses.some(value=>/^(?:full[- ]body|wide shot|very wide shot|scene[- ]wide view|panoramic view)$/.test(value));
    const close=clauses.some(value=>/^(?:close[- ]?up|extreme close[- ]?up|headshot|upper body|bust shot|face only)$/.test(value));
    if(full && close)throw Error('镜头方案同时包含近景和全身或远景，请保留一种能交代关键动作的景别。');
}

export function normalizeShot(plan, characters) {
    if (!plan.shot) return {};
    const shot = shotFields(plan.shot,SHOT_FIELDS);
    assertCoherentFraming(shot.framing);
    if (!shot.framing || !shot.focus) throw Error('结构化镜头须包含景别和视觉焦点。');
    const ids = new Set();
    for (const [index, role] of characters.entries()) {
        const input = plan.characters[index];
        const id = shotText(input.id,16);
        if (!/^p[1-9][0-9]?$/.test(id) || ids.has(id)) throw Error('人物 ' + (index+1) + ' 的镜头编号缺失或重复。');
        ids.add(id);
        Object.assign(role,{id},roleFields(input,index),{
            side:shotOption(input.side,SHOT_SIDES),depth:shotOption(input.depth,SHOT_DEPTHS)
        });
    }
    if (!Array.isArray(plan.interactions) || plan.interactions.length > 12) throw Error('镜头互动关系须为数组，最多 12 条。');
    const interactions = plan.interactions.map((relation,index) => {
        const actor = shotText(relation?.actor,16), target = shotText(relation?.target,16);
        const details = shotFields(relation,SHOT_ACTION_FIELDS);
        if (!ids.has(actor) || target && (!ids.has(target) || target === actor) || !details.action) {
            throw Error('第 ' + (index+1) + ' 条互动关系缺少有效的人物或动作。');
        }
        const holder = shotText(relation?.holder,16);
        if (holder && holder !== 'scene' && !ids.has(holder)) throw Error('第 ' + (index+1) + ' 条互动的道具归属无效。');
        return {actor,target,holder,...details};
    });
    return {shot,interactions};
}

const shotList = (...parts) => parts.filter(Boolean).join(', ');
const shotSentences = parts => parts.filter(Boolean).map(part => part.trim().replace(/[.!?]+$/,'') + '.').join(' ');
const screenSide = role => role.side && role.side !== 'auto' ? role.side : '';
const screenDepth = role => role.depth && role.depth !== 'auto' ? role.depth : '';

export function renderShot(plan, protocol, preserveProps=protocol==='nai') {
    if (!plan.shot) return renderSceneStructure(plan,protocol);
    assertCoherentFraming(plan.shot.framing);
    const tagMode = protocol === 'nai';
    const {framing,camera,layout,focus,lighting} = plan.shot;
    const roles = new Map(plan.characters.map((role,index) => [role.id,{...role,number:index+1}]));
    const interactions = (plan.interactions ?? []).filter(rel => roles.has(rel.actor) && (!rel.target || roles.has(rel.target)));
    const subject = id => 'Subject ' + roles.get(id).number;
    const resolve=tagMode&&preserveProps?spaceResolver(plan):null;
    const contact=resolve?naiContacts(plan.sceneStructure?
        {...plan,sceneStructure:normalizeSceneStructure(plan.sceneStructure,plan.characters)}:plan,roles,resolve):null;
    const interactionsText = interactions.map(rel => shotSentences([
        subject(rel.actor) + ' ' + rel.action + (rel.target ? ' (directed toward ' + subject(rel.target) + ')' : ''),
        rel.target && rel.response && subject(rel.target) + ' ' + rel.response,
        rel.object && 'Object in this action: ' + rel.object + (roles.has(rel.holder) ? ' (held by ' + subject(rel.holder) + ')' : ''),
        rel.contact && 'Physical contact and object placement: ' + rel.contact
    ])).join(' ');
    const providerDirections = {
        openai: 'Keep each named subject and the specified interaction distinct. Respect the planned framing and keep requested contact and key props visible.',
        gemini: 'Maintain identity across changes in wardrobe and viewpoint. Use the depth and subject assignments when interpreting the scene and any attached references.',
        grok: 'Use the stated left-to-right and foreground-to-background arrangement. Make it clear who initiates each action and who receives it.'
    };
    const base = tagMode
        ? (plan.userDirected ? shotList(focus,framing,camera,layout,plan.base,lighting) :
            shotList(framing,camera,layout,plan.base,lighting,focus))
        : shotSentences([plan.base,...Object.entries({Framing:framing, Camera:camera, Layout:layout, Focus:focus, Lighting:lighting})
            .map(([label,value]) => value && label + ': ' + value), interactionsText,providerDirections[protocol]]);
    const characters = plan.characters.map(role => {
        const leftRight = screenSide(role), depth = screenDepth(role);
        const fixed = role.drawIdentity ? identityCaption(role.drawIdentity,role.positive,!tagMode,role.appearanceChanged) : role.positive;
        if (!tagMode) return {...role,positive:shotSentences([
            fixed, leftRight && 'Position in the frame: ' + leftRight, depth && 'Depth: ' + depth,
            role.outfit && 'Outfit at this instant: ' + role.outfit, role.pose && 'Pose and action: ' + role.pose,
            role.expression && 'Expression: ' + role.expression, role.gaze && 'Gaze: ' + role.gaze
        ])};
        const own=contact?.local.get(role.id)??[];
        const pose=plan.sceneStructure?.poses?.find(p=>p.actor===role.id);
        const roleText=[fixed,role.pose,pose?.limbs,pose?.phase,pose?.support].filter(Boolean).join(', ').toLowerCase();
        const contains=s=>s&&(/^[A-Za-z -]+$/.test(s)?includesCue(roleText,s):roleText.includes(s.toLowerCase()));
        const actions = interactions.filter(rel => rel.actor === role.id || rel.target === role.id || preserveProps && rel.holder === role.id).map(rel => {
            const outgoing = rel.actor === role.id;
            const other = roles.get(outgoing ? rel.target : rel.actor);
            const position = !contact && other && shotList(screenSide(other),screenDepth(other));
            const action = outgoing ? rel.action : rel.target===role.id?rel.response:'';
            const prop = rel.holder===role.id && rel.object;
            const word=contact?contact.resolve(action||'',role.id):action;
            const object=prop&&contact?contact.resolve(prop,role.id):prop;
            return shotList(word,word && position && 'interacting with the person at ' + position,
                object && !(contact&&(contains(object)||word&&word.toLowerCase().includes(object.toLowerCase()))) && object,!contact && outgoing && rel.contact);
        });
        const details=own.filter(c=>!contains(c));
        const motion=role.naiMotion?.pose===role.pose&&role.naiMotion?.actions?.length;
        return {...role,positive:shotList(fixed,...(motion&&contact?[role.pose,role.outfit]:[role.outfit,role.pose]),role.expression,role.gaze,
            (contact&&role.frameCue) || leftRight && (leftRight === 'center' ? 'centered in the frame' : 'on the ' + leftRight),depth && 'in the ' + depth,...actions,...details)};
    });
    if(!contact)return renderSceneStructure({...plan,base,characters},protocol);
    const rendered=naiSpace({...plan,base:resolve(base),characters:characters.map(c=>({...c,positive:resolve(c.positive,c.id)})),
        sceneStructure:contact.structure},resolve);
    const normalize = value => value.trim().toLowerCase().replace(/[_\s]+/g,' ');
    const seen = new Set(rendered.base.split(/[,;\n]/).map(normalize));
    const extra = contact.shared.filter(cue=>!seen.has(normalize(cue)));
    return extra.length ? {...rendered,base:shotList(rendered.base,...extra)} : rendered;
}
