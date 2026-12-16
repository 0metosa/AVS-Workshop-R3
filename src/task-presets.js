export const TASK_PRESET_LIMIT = 4000;
export const TASK_PRESETS = {
    illustration:{label:'剧情插画',text:'把当前正文创作为有视觉重心的完整插画方案。运用审美、想象力和专业美术方法，主动设计未规定的镜头、环境空间、造型细节与光影材质；使人物、动作、物品和空间关系清晰。明确身份、当前状态与关键剧情保持协调，本轮要求优先。'},
    comic:{label:'剧情漫画分镜',text:'主动设计有叙事表现力的分镜、空间层次、动作阶段与光影材质，相邻画格清楚推进故事。每格呈现一个当前瞬间，服装、道具归属和人物位置随剧情连续变化。运用大胆但自洽的二次元镜头语言，用短对白补充画面表达。'},
    poster:{label:'角色写真设计',text:'以用户明确要求、已选造型和分项参考为依据，设计商业二次元人物写真。统一镜头、姿态、人物剪影、环境空间与光照关系；在用户留白处主动发挥审美和想象力，保留已指定的身份、衣装、动作与画风。提取图像事实与创作补全分开处理，不把写真回写成剧情事实。'},
    style:{label:'参考画风提取',text:'提取这张图真正有辨识度的画法：线条轻重、形状简化、眼睛与高光结构、阴影形状和软硬边、材质画法、细节疏密及有意省略。保留可迁移的造型比例和色彩关系，不带入原人物与服装。不要用泛泛的画风名或自动添加写实细节代替观察。'}
};

export function taskPresetText(overrides, key) {
    const value = overrides?.[key];
    return typeof value === 'string' ? value.trim().slice(0,TASK_PRESET_LIMIT) : TASK_PRESETS[key]?.text ?? '';
}

export function requestPreview(data, secrets = []) {
    if (data instanceof FormData) {
        return Array.from(data.entries(),([key,value])=>({key,value:typeof value==='string' ? requestPreview(value,secrets) :
            '[附件 · '+(value.type || 'binary')+' · '+value.size+' 字节]'}));
    }
    if (Array.isArray(data)) return data.map(value=>requestPreview(value,secrets));
    if (data && typeof data==='object') return Object.fromEntries(Object.entries(data).map(([key,value])=>[
        key,/authorization|(?:api|access|auth)[_-]?(?:key|token)|password|^(?:secret|key|token)$/i.test(key) ? '[已隐藏]' :
            /reference_image|b64_json/i.test(key) ? '[参考图片数据已省略]' : requestPreview(value,secrets)
    ]));
    if (typeof data!=='string') return data;
    if (/^data:(?:image|application\/octet-stream)\//i.test(data) || /^[a-z0-9+/=]{600,}$/i.test(data)) return '[图片数据已省略]';
    return secrets.filter(Boolean).reduce((value,secret)=>value.replaceAll(secret,'[已隐藏]'),data);
}
