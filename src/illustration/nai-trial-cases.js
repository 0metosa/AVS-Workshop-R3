import {planLayout} from './nai-layout.js';
import {markDistribution} from './nai-distribution.js';
import {appearance} from '../scene.js';

// Isolated adult cast. Never look up a current card, character or conversation.
const cast=[
    {id:'actor-a',name:'林岚',age:28,hair:'银色',cut:'高马尾，齐刘海',eyes:'琥珀色',coat:'藏蓝色短外套',item:'星形金发夹',shoes:'黑色短靴'},
    {id:'actor-b',name:'乔夏',age:31,hair:'黑色',cut:'齐耳短发',eyes:'绿色',coat:'白衬衫',item:'红色围巾',shoes:'棕色平底鞋'}
];
export const trialCases={
    rain:{label:'双人递伞',seed:172904,
        story:'雨夜，车站玻璃顶下。林岚站在左侧上一级台阶，右手将一把黄伞递向下方的乔夏，伞柄仍在林岚手中。乔夏坐在长椅上，左手伸向伞柄，指尖尚未碰到。',
        focus:'两人都在画面左侧，林岚在上，乔夏在下，右侧留出站台。清楚看见递伞的两只手和伞柄。',
        checks:['两人发色、衣服和配饰各自正确','黄伞只有一把，林岚右手仍握着','乔夏伸左手，指尖和伞柄间仍有空隙','站姿和坐姿分明，站台右边有纵深']},
    face:{label:'单人半身',seed:172905,
        story:'午后，林岚靠窗侧过脸，窗外树影映在身后的墙上。她望向镜头，嘴角轻轻上扬。银色高马尾和星形金发夹都在画面里。',
        focus:'取胸部以上的半身近景，眼睛清晰，脸部不被树影遮挡。',
        checks:['银色高马尾、齐刘海、琥珀眼和星形金发夹齐全','视线朝向镜头，微笑自然','浅色窗光保留面部层次，树影留在背景','保持所选画师的线条、脸型和上色特点']},
    hall:{label:'全身与环境',seed:172906,
        story:'傍晚，乔夏穿着白衬衫、深蓝色百褶长裙和棕色平底鞋，戴着红围巾，站在车站大厅的石地面上。她左手提着棕色皮包，右臂自然垂下。身后的高拱窗透进夕光，左侧一排长椅通向远处。',
        focus:'竖幅全身像，从头到鞋完整入镜。左手和皮包清晰可见，人物与长椅分开。',
        checks:['黑色短发、绿眼、红围巾、白衬衫、深蓝长裙和棕色平底鞋','左手提包，右臂自然下垂，提手没有穿过手掌','双脚完整入画并接地，身后长椅透视连贯','衬衫、褶裙、皮包与石地面有不同质感，光影方向一致']}
};
export function trialSource(id){
    if(!Object.hasOwn(trialCases,id))throw Error('请选择实测场景。');
    const item=trialCases[id];
    const roles=id==='rain'?[0,1]:[id==='face'?0:1];
    const looks=roles.map(index=>{
        const p=cast[index],fact=value=>({fact:value});
        const clothing={上身外衣:fact(p.coat)},accessories={[index?'颈饰':'发饰']:fact(p.item)};
        const entries=[['上身外衣',p.coat],[index?'颈饰':'发饰',p.item],['鞋履',p.shoes]];
        if(id==='hall'){
            clothing.下身外衣=fact('深蓝色百褶长裙');
            entries.push(['下身外衣','深蓝色百褶长裙'],['包袋','棕色皮包']);
        }
        const record={visual59:{groups:{overview:{实际年龄:fact(p.age+' 岁，成年')},
            beauty:{发色发质:fact(p.hair),具体发型:fact(p.cut),虹膜与瞳孔:fact(p.eyes)},clothing,accessories}},
            ng_items:entries.map(([slot,name],j)=>({slot,name,item_id:p.id+'-'+j,wear_state:'worn',quantity:1,design:fact(name),legal_owner_id:p.id}))};
        return {name:p.name,id:p.id,...appearance(record,false),archiveSource:{messageId:6,timing:'selected reply'}};
    });
    return {source:{index:6,selectedText:item.story,visualText:item.story,castChoices:{}},looks,
        people:roles.map(i=>({...cast[i],...(id==='hall'?{skirt:'深蓝色百褶长裙',bag:'棕色皮包'}:{})}))};
}

// Freeze the intermediate plan, not a final provider request. Both sides pass
// through the production renderer and the user's effective artist template.
// Rain replays the NG.17/18 transfer example. Some repeated cues are deliberate.
function umbrella(){
    const plan={base:'train station, rainy night, glass roof, 2girls, rainy night, full body, glass roof, side view, station lights, train station, umbrella handle between two hands',
        characters:[
            {id:'p1',archiveId:'actor-a',label:'林岚',positive:'girl, adult woman, calm, silver hair, high ponytail, silver hair, high ponytail, amber eyes, high ponytail, blunt bangs',
            negative:'blue eyes',outfit:'navy blue jacket, gold star hairclip, black boots, navy blue jacket',
            pose:'standing on the steps, right hand offering yellow umbrella, grip maintained',expression:'smile',gaze:'looking down',side:'left',depth:'midground'},
            {id:'p2',archiveId:'actor-b',label:'乔夏',positive:'girl, adult woman, surprised, bob cut, black hair, green eyes, bob cut, green eyes',negative:'amber eyes',
            outfit:'white shirt, brown flats, red scarf, white shirt, red scarf',pose:'sitting on the bench, left hand reaching toward umbrella handle, small gap before contact',
            expression:'surprised',gaze:'looking up',side:'left',depth:'foreground'}],
        shot:{framing:'full body',camera:'side view',layout:'two figures on the left, clear view of the platform on the right',focus:'umbrella handle between two hands',lighting:'station lights'},
        interactions:[{actor:'p1',target:'p2',holder:'p1',object:'yellow umbrella',action:'offers it',response:'reaches out',contact:''}],
        sceneStructure:{intent:'action',environment:'glass canopy above a narrow platform',clearance:'a small gap between fingers and handle',
            objects:[{id:'o1',description:'station bench',placement:'along the platform edge'}],
            poses:[{actor:'p1',orientation:'torso turned toward p2'},{actor:'p2',visibility:'one foot partly occluded by o1'}],
            relations:[{actor:'p2',target:'o1',kind:'relative',detail:'p2 near the end of o1'}],mustShow:['two hands and the umbrella handle']},
        negative:'crowd'};
    for(const person of plan.characters){
        person.naiMotion={pose:person.pose,actions:[{label:'动作',word:person.pose}],warnings:[]};
    }
    return planLayout('nai',plan,{characters:[{id:'p1',naiFrame:{x:.28,y:.31}},{id:'p2',naiFrame:{x:.27,y:.73}}]},{});
}
function single(id){
    const close=id==='face';
    const shot=close?{framing:'upper body',camera:'eye level',layout:'three-quarter view',focus:'sharp eyes',lighting:'soft afternoon window light'}:
        {framing:'full body',camera:'eye level',layout:'vertical composition, feet in frame',focus:'left hand holding the bag handle',lighting:'warm sunset light from tall windows'};
    const role=close?
        {archiveId:'actor-a',label:'林岚',positive:'girl, adult woman, silver hair, high ponytail, blunt bangs, amber eyes, silver hair, high ponytail',
        outfit:'navy blue jacket, gold star hairclip',pose:'standing by the window, head turned toward viewer',expression:'gentle smile',gaze:'looking at viewer',negative:'blue eyes'}:
        {archiveId:'actor-b',label:'乔夏',positive:'girl, adult woman, black hair, bob cut, green eyes, bob cut',
        outfit:'white shirt, long navy blue pleated skirt, red scarf, brown flats',pose:'standing, both feet on stone floor, left hand holding brown leather handbag, right arm at side',
        expression:'calm',gaze:'looking ahead',negative:'high heels'};
    return {base:close?'window, leaf shadows on wall behind subject, 1girl, solo, upper body, window, sharp eyes':
        'spacious railway station hall, stone floor, tall arched windows, 1girl, solo, full body, row of benches receding on the left, stone floor, feet in frame',
        shot,characters:[{...role,id:'p1',side:'center',depth:'midground'}],interactions:[],
        negative:close?'crowd, shadow over eyes':'crowd, cropped feet'};
}
export function trialPlan(id,variant){
    if(!Object.hasOwn(trialCases,id)||!['A','B'].includes(variant))throw Error('实测方案无效。');
    const plan=id==='rain'?umbrella():single(id);
    return variant==='A'?plan:markDistribution(plan,'nai',true);
}
