// Local fallback for complete, literal facts only. Never scan a paragraph
// looking for a colour: it could describe the past, a reflection or a negation.
const colors = {
    银白:'silver-white',银灰:'silver-gray',银:'silver',纯白:'white',雪白:'white',白:'white',
    乌黑:'black',墨黑:'black',黑:'black',灰:'gray',金:'gold',浅金:'light gold',琥珀:'amber',
    褐:'brown',深棕:'dark brown',棕:'brown',红:'red',深红:'dark red',粉:'pink',粉红:'pink',
    紫:'purple',淡紫:'lavender',蔚蓝:'sky blue',蓝:'blue',深蓝:'dark blue',藏蓝:'navy blue',
    水蓝:'aqua',浅蓝:'light blue',青绿:'teal',翠绿:'emerald green',碧绿:'green',绿:'green',
    黄:'yellow',淡黄:'pale yellow',橙:'orange',米白:'ivory',米:'beige',酒红:'burgundy'
};
const styles = {
    高马尾:'high ponytail',低马尾:'low ponytail',单马尾:'ponytail',马尾辫:'ponytail',马尾:'ponytail',
    双马尾:'twintails',低双马尾:'low twintails',双辫:'twin braids',单麻花辫:'single braid',侧马尾:'side ponytail',
    齐刘海:'blunt bangs',空气刘海:'wispy bangs',斜刘海:'swept bangs',中分:'parted bangs',
    齐耳短发:'bob cut',波波头:'bob cut',短发:'short hair',及肩发:'shoulder-length hair',齐肩发:'shoulder-length hair',
    长发:'long hair',长直发:'long straight hair',直发:'straight hair',卷发:'curly hair',长卷发:'long curly hair',
    披肩长发:'long hair down',披发:'hair down',盘发:'hair up',丸子头:'hair bun',双丸子头:'double bun',
    姬发式:'hime cut',波浪卷发:'wavy hair',长波浪发:'long wavy hair',及腰长发:'waist-length hair'
};
const shapes = {'鹅蛋脸':'oval face','椭圆脸':'oval face','圆脸':'round face','杏眼':'almond-shaped eyes','上挑眼':'upturned eyes','下垂眼':'droopy eyes'};
const clothes = {
    短外套:'jacket',外套:'jacket',夹克:'jacket',西装外套:'blazer',大衣:'coat',风衣:'trench coat',
    衬衫:'shirt',衬衣:'shirt',短袖衬衫:'short-sleeved shirt',长袖衬衫:'long-sleeved shirt',毛衣:'sweater',针织衫:'knit sweater',
    上衣:'top',连帽衫:'hoodie',卫衣:'sweatshirt',背心:'tank top',连衣裙:'dress',长裙:'long skirt',
    短裙:'short skirt',半身裙:'skirt',百褶裙:'pleated skirt',长裤:'pants',牛仔裤:'jeans',短裤:'shorts',
    围巾:'scarf',领带:'necktie',领结:'bow tie',蝴蝶结:'bow',披肩:'shawl',披风:'cape',斗篷:'cloak',
    手套:'gloves',连裤袜:'pantyhose',丝袜:'stockings',长筒袜:'thighhighs',短袜:'socks',
    高跟鞋:'high heels',平底鞋:'flats',运动鞋:'sneakers',短靴:'boots',长靴:'tall boots',皮靴:'leather boots',
    发夹:'hairclip',发卡:'hairclip',发箍:'headband',发带:'hair ribbon',发簪:'hair stick',缎带:'ribbon',
    耳钉:'stud earrings',耳环:'earrings',项链:'necklace',吊坠:'pendant',手镯:'bangle',手链:'bracelet',
    戒指:'ring',眼镜:'glasses',腰带:'belt',贝雷帽:'beret',胸针:'brooch'
};
const ornaments={'星形':'star','星型':'star','星星':'star','月牙形':'crescent','心形':'heart','蝴蝶形':'butterfly','花形':'flower'};
function garment(value) {
    const noun=Object.keys(clothes).sort((a,b)=>b.length-a.length).find(k=>value.endsWith(k));
    if(!noun)return '';
    let rest=value.slice(0,-noun.length);
    const shape=Object.keys(ornaments).find(k=>rest.startsWith(k)||rest.endsWith(k));
    if(shape)rest=rest.replace(shape,'');
    const color=rest&&colors[rest.replace(/色$/,'')];
    if(rest&&typeof color!=='string')return '';
    return [color,ornaments[shape],clothes[noun]].filter(Boolean).join(' ');
}
export function literalWords(field,value,wear) {
    if(typeof value!=='string'||!value.trim()||value.length>64)return [];
    const parts=value.trim().replace(/[。.]$/,'').split(/[、，,；;]/).map(t=>t.trim());
    if(parts.length>4)return [];
    const tags=parts.map(word=>{
        if(wear)return garment(word);
        if(field==='发色发质'||field==='虹膜与瞳孔'){
            const hair=field==='发色发质';
            const color=colors[word.replace(hair?/^(?:发色为?)|(?:头发|发丝|发)$/g:/^(?:虹膜为?|瞳色为?)|(?:眼睛|眼瞳|瞳|眼|虹膜)$/g,'').replace(/色$/,'')];
            return typeof color==='string'&&((hair&&color==='gold'?'blonde':color)+(hair?' hair':' eyes'));
        }
        if(['具体发型','发长刘海与鬓发'].includes(field))return styles[word];
        if(['脸型轮廓','眼型与眼神'].includes(field))return shapes[word];
    });
    return tags.every(tag=>typeof tag==='string'&&tag)?[...new Set(tags)]:[];
}

// Allow structured phrases with an exact leading fact plus texture details.
// Reject temporal or speculative prose and mixed colours as an automatic source.
export function factWords(field,value,wear){
    const whole=literalWords(field,value,wear);
    if(whole.length||!value||value.length>420||/不|未|没有|已|曾|改|时而|之前|原|往日|过往|或|似乎|可能|转为|变|换|褪|渐变|挑染|异色|不同|脱|取下|摘下|落在|放在|搭在|手持/.test(value))return whole;
    const [first,...rest]=value.split(/[，。；,;、]/);
    if(!first||!rest.length)return [];
    if(rest.some(t=>/(?:发色|颜色|银|白|黑|金|灰|绿|蓝|红|紫|棕|褐|橙|青|粉|黄|色|双瞳|头发|假发|发型|辫|马尾|短发|长发)/.test(t)))return [];
    return literalWords(field,first,wear);
}

export const normalText=value=>String(value??'').toLowerCase().replace(/[_\s-]+/g,' ').trim();
export function includesCue(value,cue) {
    // Whole words, including inside NAI weights; "short hair" ≠ "short hairclip".
    return (' '+normalText(value).replace(/[^a-z0-9 ]/g,' ').replace(/ +/g,' ')+' ').includes(' '+normalText(cue)+' ');
}
const incompatible=[
    /\b(?:silver|white|black|blonde|gold|golden|brunette|brown|red|pink|green|blue|orange|purple|gray|grey|aqua|lavender|teal|burgundy|navy|ivory|yellow)(?: [a-z]+){0,2} hair\b/,
    /\b(?:[a-z]+ eyes|heterochromia)\b/,
    /\b(?:ponytail|twintails|hair down|hair up|braids?|bun|bob cut|pixie cut|buzz cut|bald)\b/,
    /\b(?:long|short|medium|shoulder length|waist length)(?: straight| curly| wavy)? hair\b/,
    /\b(?:bangs|forehead)\b/,/\b(?:straight|wavy|curly) hair\b/,/\b(?:oval|round|heart shaped) face\b/,
    /\b(?:dress|gown|kimono|uniform|jumpsuit)\b/,/\b(?:coat|jacket|blazer|hoodie|cloak|cape|raincoat)\b/,
    /\b(?:shirt|top|sweater|blouse|vest)\b/,/\b(?:pants|jeans|shorts|skirt)\b/,
    /\b(?:shoes?|boots?|heels?|flats|loafers|sandals|sneakers|barefoot)\b/,/\b(?:stockings|pantyhose|socks|thighhighs|bare legs)\b/,
    /\b(?:hairclip|hair clip|hairpin|hair ribbon|headband|hair ornament|hair stick)\b/,
    /\b(?:scarf|choker|necktie|bow tie|necklace)\b/,/\b(?:earrings?|ear studs?)\b/
];
export function occupied(cue,value) {
    const current=normalText(value),tag=normalText(cue);
    const noun=tag.split(' ').at(-1);
    if(!['hair','eyes','face','cut','down','up','bun'].includes(noun)&&includesCue(current,noun))return true;
    return incompatible.some(re=>re.test(tag)&&re.test(current))||
        (/\b(?:pants|jeans|skirt|shorts|shirt|blouse|sweater)\b/.test(tag)&&/\b(?:dress|kimono|jumpsuit|gown)\b/.test(current))||
        (/\b(?:bob cut|short hair)\b/.test(tag)&&/\b(?:ponytail|long hair|twintails)\b/.test(current))||
        (/\b(?:ponytail|long hair|twintails)\b/.test(tag)&&/\b(?:bob cut|short hair|hair down)\b/.test(current));
}
