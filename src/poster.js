import {appearance} from './scene.js';
import {NATIVE_IMAGE_PROVIDERS, nativeImageOptions} from './image-providers.js';
import {SHOT_ROLE_LIMITS} from './shots.js';
import {normalizeSceneStructure} from './scene-structure.js';

export const POSTER_BRIEF_LIMIT = 16000;

export function posterCharacters(summary) {
    return (summary?.characters ?? []).filter(person => {
        const sex = person.identity?.sex ?? person.sex;
        // V4.2.1 lists only admitted female characters and omits sex in the roster.
        return person.character_id && person.name && !person.blocked && (person.worldProfile || !sex || sex==='female');
    }).map(person=>({id:person.character_id,name:person.name}));
}

export function posterCharacter(summary, id) {
    const profile = summary?.selected;
    const listed = posterCharacters(summary).find(person=>person.id===id);
    if (!listed || profile?.character_id!==id || (!profile.worldProfile && profile.identity?.sex!=='female') ||
        profile.status?.user_blocked || profile.status?.detached_from_active_timeline) {
        throw Error('所选角色的视觉档案已不可用，请重新选择。');
    }
    const {facts,items} = appearance(profile,false);
    const worn = items.filter(item=>['worn','partial'].includes(item.wearState)).map(({slot,name,design,wearState,members,condition,location})=>({
        slot,name,design,...(condition!==undefined && {condition}),
        ...(members?.length && {members:wearState==='partial' ? members : members.map(({location,...member})=>member)}),
        ...(wearState==='partial' ? {wearState,location} : {})
    }));
    if (!Object.keys(facts).length && !worn.length) throw Error('这份角色档案还没有可用于绘制海报的外貌或穿搭。');
    return {...listed,facts,worn};
}

export function posterOptions(connection, draw, design) {
    const options = {...draw,count:1};
    const protocol = connection.imageProtocol;
    if(design?.aspect){
        const aspect=design.aspect,ratio=aspect==='landscape'?1.5:aspect==='square'?1:2/3;
        if(protocol==='nai'){
            if(connection.naiAdjustment)connection={...connection,naiParameterContext:{kind:'poster',aspect:ratio}};
            else Object.assign(options,aspect==='landscape'?{width:1216,height:832}:aspect==='square'?{width:1024,height:1024}:{width:832,height:1216});
        }else if(Object.hasOwn(NATIVE_IMAGE_PROVIDERS,protocol)){
            const {aspects}=nativeImageOptions(protocol,connection.imageModel),choices=aspects??[];
            const error=s=>{const [w,h]=s.split(':').map(Number);return Math.abs(Math.log(w/h/ratio));};
            if(choices.length)connection={...connection,[protocol+'Aspect']:choices.reduce((a,b)=>error(a)<error(b)?a:b)};
        }else if(protocol!=='comfy'){
            const large=['seedream-json','minimax-json'].includes(connection.openaiReferenceMode);
            connection={...connection,otherSize:connection.openaiReferenceMode==='grok-json'?'auto':
                aspect==='square'?(large?'2048x2048':'1024x1024'):aspect==='landscape'?(large?'2496x1664':'1536x1024'):(large?'1664x2496':'1024x1536')};
        }
        return {connection:{...connection,planningDraw:options},draw:options};
    }
    if(protocol==='nai' && connection.naiAdjustment)connection={...connection,naiParameterContext:{kind:'poster',aspect:832/1216}};
    else if (protocol==='nai') Object.assign(options,{width:832,height:1216});
    else if (Object.hasOwn(NATIVE_IMAGE_PROVIDERS,protocol)) {
        const {aspects} = nativeImageOptions(protocol,connection.imageModel);
        if (aspects.includes('2:3')) connection = {...connection,[protocol+'Aspect']:'2:3'};
    } else if (protocol!=='comfy') connection = {...connection,otherSize:connection.openaiReferenceMode==='grok-json'?'auto':
        ['seedream-json','minimax-json'].includes(connection.openaiReferenceMode)?'1664x2496':'1024x1536'};
    return {connection:{...connection,planningDraw:options},draw:options};
}

export function composePoster(fields, tagMode = false) {
    const text = (key,limit=240) => {
        const value=typeof fields?.[key]==='string' ? fields[key].trim() : '';
        if(value.length>limit)throw Error('海报 '+key+' 超过 '+limit+' 字符，请精简关键画面信息后重试。');
        return value;
    };
    const appearance = text('appearance',1300);
    if (!appearance) throw Error('视觉模型未返回可用于立绘的角色外貌。');
    const outfit = typeof fields?.outfit==='string' ? fields.outfit.trim() : '';
    if (outfit.length>SHOT_ROLE_LIMITS.outfit) {
        throw Error('海报穿搭描述超过 ' + SHOT_ROLE_LIMITS.outfit + ' 字符。请精简为短摘要，保留服饰、配饰、鞋履及材质要点后重试。');
    }
    const plan = {
        base:tagMode ? 'solo, 1girl, full body, character splash art, ' + (text('background') || 'simple decorative backdrop') :
            'One standalone full-body character poster of the selected woman. ' + (text('background') || 'Use a quiet decorative background that complements her silhouette.'),
        shot:{framing:'full body, head to footwear visible, room around the silhouette',
            camera:'eye-level character view',layout:'one centered subject with a readable silhouette',
            focus:'the selected character’s face, costume and accessory details',
            lighting:text('lighting') || 'soft directional light with reflected color'},
        characters:[{id:'p1',positive:appearance,outfit,side:'center',
            pose:text('pose') || 'composed standing pose',expression:text('expression'),negative:''}],
        interactions:[],negative:'extra people, another character, cropped head, cropped feet, text, watermark',userDirected:true
    };
    const sceneStructure=normalizeSceneStructure(fields?.sceneStructure,plan.characters);
    return sceneStructure ? {...plan,sceneStructure} : plan;
}
