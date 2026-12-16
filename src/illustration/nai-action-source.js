// Literal backstop, not a second scene planner. Read a short selected beat or
// an explicit pose direction only. Never scan history for present actions.
import {matchingCharacters} from '../identity.js';

const nouns={
    黄伞:'yellow umbrella',黄色雨伞:'yellow umbrella',雨伞:'umbrella',伞:'umbrella',伞柄:'umbrella handle',
    铜钥匙:'copper key',银钥匙:'silver key',钥匙:'key',钥匙柄:'key handle',钥匙环:'key ring',
    茶杯:'teacup',瓷杯:'porcelain cup',咖啡杯:'coffee cup',玻璃杯:'glass',杯子:'cup',杯柄:'cup handle',
    托盘:'tray',书:'book',书本:'book',笔记本:'notebook',信封:'envelope',信:'letter',纸张:'paper',手机:'phone',
    花束:'bouquet',玫瑰:'rose',手提箱:'suitcase',行李箱:'suitcase',扇子:'fan',折扇:'folding fan',
    门把手:'doorknob',门框:'door frame',桌面:'tabletop',桌沿:'edge of the table',桌子:'table',桌:'table',
    椅背:'chair back',长椅:'bench',窗台:'windowsill',栏杆:'railing',墙壁:'wall',墙:'wall',地面:'ground'
};
const places={长椅:'bench',椅子:'chair',沙发:'sofa',台阶:'steps',地上:'ground',地面:'ground',床沿:'edge of the bed',窗台:'windowsill'};
const signals={'比耶':'v sign','比出剪刀手':'v sign','比心':'finger heart','托腮':'under own chin','挥手':'waving',
    '叉腰':'on own hip','扶腰':'on own hip','撩起头发':'in own hair','捂嘴':'covering own mouth','捂住嘴':'covering own mouth','贴着脸颊':'on own cheek'};
const number=/^(?:那|这)?(?:一[把只本份柄张朵束个封支面枚]|那把|这把)?/;
const transitions=/接着|随后|之前|之后|然后|终于|刚才|准备|就要|原本|本来|想要|过去|将要|正要|打算|开始|上一次|轮到|即将|如果|假如|曾经|仿佛|似乎|忽然|而是|刚刚|[“”「」『』"？?]|回忆|打算|下一秒|下一刻|一会儿|又把|再把|接过.{1,14}(?:递|放|转)/;
const noAction=/不要|不许|禁止|别让|避免|没有|不再|不应|放弃|并非|绝不|并不|不能|除非|例如|好像|或者|似的|比如|举例/;
const handRe=/^(?:她|他|用|以|伸出|抬起|举起|将|的|她的|他的|再用|正用|并用|只用|则用|还用|仍用|另一只)?(左手|右手|双手|两手)(.*)$/;
const handName={'左手':'left','右手':'right','双手':'both','两手':'both'};
const gap=/尚未(?:碰|触|接)|还没(?:碰|触|接)|未(?:碰到|触及|接触)|相隔|仍有空隙|留有空隙/;
const known=(dict,k)=>Object.hasOwn(dict,k)?dict[k]:'';
function handEvent(clause,next){
    const match=clause.match(handRe);
    if(!match)return;
    const side=handName[match[1]],tail=match[2].replace(/^(?:仍然|正|还|仍|依旧|轻轻|紧紧|已经|刚刚|刚)/,'');
    if(tail==='比心'&&side==='both')return [side,'gesture','heart hands'];
    if(tail==='合十'&&side==='both')return [side,'gesture','palms together'];
    if(known(signals,tail))return [side,'gesture',signals[tail]];
    if(/^(?:空着|空空|摊开|张开)$/.test(tail))return [side,'free',''];
    if(/^(?:藏在背后|背在身后|放在背后)$/.test(tail))return [side,'gesture','behind back'];
    if(/^(?:被.+挡住|被遮挡)$/.test(tail))return [side,'hidden',''];
    let verb,target;
    const give=tail.match(/^(?:将|把)(.{1,12}?)(?:递给|递向|递出|送向|伸向)/);
    if(give){verb='offer';target=give[1];}
    else {
        const m=tail.match(/^(握着|握住|紧握|拿着|拿起|提着|举着|抱着|捧着|端着|托着|接住|接过|持着|持|握|拿|提|端|捧|递出|递着|伸向|探向|伸出|伸过去|碰到|触碰|触到|轻触|搭在|按在|撑着|撑在|扶着|撑住|松开了|松开|放开)(.*)$/);
        if(!m)return;
        target=m[2];
        verb=/^(伸向|探向|伸出|伸过去)$/.test(m[1])?'reach':/^(触|碰|轻触|搭在|按在)/.test(m[1])?'touch':
            /^(撑|扶)/.test(m[1])?'support':/^(松|放)/.test(m[1])?'release':/^递/.test(m[1])?'offer':'hold';
    }
    if(verb==='reach'&&gap.test(next))verb='gap';
    const bare=target.replace(number,'').replace(/(?:上|处)$/,'');
    const object=known(nouns,bare);
    if(!object&&(bare||!['reach','gap'].includes(verb)))return;
    return [side,verb,object];
}
function oneMoment(scene,input,portrait){
    const direct=portrait?(input.design?.fields?.pose||input.design?.brief||input.posterDirections):
        (input.drawingBrief?.scene||input.requestedFocus);
    if(input.drawingBrief?.omit)return {};
    if(direct)return {direct:true,quote:direct};
    if(portrait||input.drawingBrief?.focus||input.drawingBrief?.characters)return {};
    const quote=scene.sourceQuote;
    if(!quote||!input.selectedReply?.includes(quote))return {};
    if(input.selectedPassages?.length&&!input.selectedPassages.some(s=>s.text?.includes(quote)))return {};
    return {direct:false,quote};
}
export function literalMotion(scene,input,people,portrait){
    const {direct,quote}=oneMoment(scene,input,portrait);
    const result=new Map();
    if(typeof quote!=='string'||quote.length>360||transitions.test(quote)||noAction.test(quote))return result;
    if(portrait&&input.observations?.some(o=>['pose','props','composite'].includes(o.type))&&!input.design?.fields?.pose)return result;
    const single=scene.characters.length===1&&(portrait||direct);
    const repeated=new Set();
    for(const sentence of quote.split(/[。！!；;\n]/).map(s=>s.trim()).filter(Boolean)){
        const parts=sentence.split(/[，,]/).map(s=>s.trim());
        let role=single?scene.characters[0]:null;
        if(!portrait){
            // A later name may be the recipient in the same clause.
            // Only a unique leading subject can own the following verb.
            const prefix=people.flatMap(p=>[p.name,...(p.aliases??[])].filter(n=>typeof n==='string'&&n&&parts[0].startsWith(n)))
                .sort((a,b)=>b.length-a.length)[0];
            if(prefix){
                const ids=matchingCharacters(people,prefix);
                const candidates=scene.characters.filter(r=>ids.includes(r.archiveId));
                if(ids.length!==1||candidates.length!==1)continue;
                role=candidates[0];
                if(role.identityOverride==='replace')continue;
                if(!direct){
                    const evidence=matchingCharacters(people,role.evidence||'');
                    if(evidence.length!==1||evidence[0]!==role.archiveId||!quote.includes(role.evidence))continue;
                }
                parts[0]=parts[0].slice(prefix.length).trim();
                if(/^(?:看见|看着|看向|让|叫|请|要求|想起|记得|说|希望|告诉|听说|提到|以为|认为|梦见|的朋友)/.test(parts[0]))continue;
            }else if(matchingCharacters(people,parts[0]).length)continue;
        }
        if(!role)continue;
        let stance='',support='';
        const hands=[];
        for(const [i,part] of parts.entries()){
            if(i&&matchingCharacters(people,part).some(id=>id!==role.archiveId)&&!handRe.test(part))break;
            const current=part.replace(/^(?:正|正好|仍然|还在|仍|则|她|他)(?=坐在|站在|跪在|倚靠|悬浮)/,'');
            const sit=current.match(/^(坐在|跪在|站在)(?:左侧|右侧)?(?:上一级|下一级)?(长椅|椅子|台阶|沙发|地面|地上|床沿|窗台)(?:上|边)?$/);
            if(sit)stance=({'坐在':'sitting on','跪在':'kneeling on','站在':'standing on'})[sit[1]]+' the '+places[sit[2]];
            if(/^(?:悬浮在空中|漂浮在空中|悬在半空|腾空)$/.test(current))stance='floating in midair';
            if(/^(?:身体|上身|上半身)?(?:微微|略微|稍稍)?前倾$/.test(current))support='leaning forward';
            const weight=current.match(/^(?:重心落在|重心在|重心移到)(左|右)(脚|腿)(?:上)?$/);
            if(weight)support='weight on '+(weight[1]==='左'?'left':'right')+' '+(weight[2]==='脚'?'foot':'leg');
            const hand=handEvent(current,parts[i+1]||'');
            if(hand)hands.push(hand);
        }
        if(!hands.length&&!stance&&!support)continue;
        if(result.has(role.id))repeated.add(role.id);
        result.set(role.id,{hands,stance,support,direct,quote:sentence});
    }
    // A multi-beat account is not a licence to take the final state.
    for(const id of repeated)result.delete(id);
    return result;
}
