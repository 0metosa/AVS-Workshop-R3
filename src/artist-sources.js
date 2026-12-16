import {MODELS} from './api.js';
import {ARTIST_NAME_LIMIT, readArtistString} from './anime-art.js';

export const ARTIST_SOURCES = {
    v45:{
        name:'NovelAI V4.5 画师串配方库',
        href:'https://github.com/2332239652/novelai-assistant/blob/master/artist-strings.md',
        note:'中文整串、权重及适用版本。'
    },
    v5:{
        name:'NovelAI V5 Full 画师串登记册',
        href:'https://github.com/2332239652/novelai-assistant/blob/master/v5-confirmed-artist-strings.md',
        note:'中文整串与作者记录的试画参数。'
    },
    koneMixes:{
        name:'Kone · V4.5 / V5 画师串合集',
        href:'https://kone.gg/s/wayward-wml/b8vrr_1t3BHsX29hd8-Qeb?p=1',
        note:'整串配方 · 韩语。分列 V4.5、V5 正负面词和参数；含成人向样例。作者分享，需按当前模型试画。'
    },
    koneV5:{
        name:'Kone · V5 画师串与调参分享',
        href:'https://kone.gg/s/somisoft/dBq-nMiDi6M-HWD2p6iQab?p=1',
        note:'整串配方 · 韩语。V5 多画师权重与调参记录；含成人向样例。作者分享，效果需自行试画。'
    },
    v5Notes:{
        name:'NovelAI Skills · V5 配方笔记',
        href:'https://github.com/Tsukumi233/novelai-skills/blob/main/skills/novelai/references/prompting.md',
        note:'配方笔记 · 英语。含清爽现代、立绘等组合和参数经验；作者自报测试，未作 AVS 画质验收。'
    },
    gallery:{
        name:'TAGs · 画师标签图鉴',
        href:'https://tags.gallery/en/novelai-artists',
        note:'标签图鉴。按画师名查单个标签与样图，可自行组合；不是整串配方。'
    },
    discord:{
        name:'NovelAI Discord 社区',
        href:'https://discord.gg/novelai',
        note:'社区分享 · 需 Discord 账号。可搜索 artist mix 或用户分享的生图提示词。'
    }
};

export function artistSourceFor(protocol,model) {
    if (protocol !== 'nai') return ARTIST_SOURCES.gallery;
    return model === MODELS[1] ? ARTIST_SOURCES.v5 : ARTIST_SOURCES.v45;
}

export function decodeArtistFile(filename,content) {
    const type = /\.(txt|json)$/i.exec(filename);
    if (!type) throw Error('请选择 TXT 或 JSON 画师串文件。');
    const raw = content.replace(/^\uFEFF/,'');
    if (type[1].toLowerCase()==='txt') {
        const title = filename.slice(0,-type[0].length).trim().slice(0,ARTIST_NAME_LIMIT);
        return readArtistString({name:title || '导入画师串',positive:raw});
    }
    let value;
    try { value = JSON.parse(raw); }
    catch { throw Error('画师串 JSON 格式不正确。'); }
    if (value && typeof value==='object' && !Array.isArray(value) && !Object.hasOwn(value,'positive')) {
        value = {...value,positive:value.prompt};
    }
    if (!value || Array.isArray(value) || typeof value.name!=='string' || typeof value.positive!=='string' ||
        (Object.hasOwn(value,'negative') && typeof value.negative!=='string')) {
        throw Error('画师串 JSON 须包含名称 name、正面词 positive（或 prompt）及可选负面词 negative，请查看使用说明中的文件示例。');
    }
    return readArtistString(value);
}
