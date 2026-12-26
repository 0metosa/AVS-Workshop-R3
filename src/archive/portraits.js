import {groups,dossier,wardrobe} from './dossier.js';
import {extract} from './world.js?v=330';

const key=p=>'world:'+p.name;
export function localWardrobe(state,id){
    const p=state.people.find(x=>key(x)===id);
    return {character_id:id,outfits:(p?.outfits||[]).map((name,i)=>{
        const outfit_id=id+':'+i;
        const pieces={'整体穿搭风格':name,...wardrobe(p.sets?.[name])};
        return {outfit_id,character_id:id,name,item_details:Object.entries(pieces).map(([slot,fact],j)=>({
            item_id:outfit_id+':'+j,owner_id:id,slot,name:fact,design:{fact}
        }))};
    })};
}
export function withLocalPeople(summary,state,id){
    const people=state.people.filter(p=>p.base||p.current||p.guess||p.history.length||extract(p));
    const p=people.find(x=>key(x)===id);
    const characters=[...(summary.characters||[]),...people.map(x=>({worldProfile:true,character_id:key(x),name:x.name}))];
    if(!p)return {...summary,characters};
    const data=dossier(p);
    const projected={};
    for(const [group,keys] of Object.entries(groups)){
        if(group==='scene'||p.locked&&['beauty','body','overview'].includes(group))continue;
        for(const k of keys)if(data[k]&&k!=='当前具体位置')(projected[group]??={})[k]={fact:data[k]};
    }
    const base=p.base||extract(p);
    projected.appearance={基础外貌:{fact:base},...(!p.locked&&p.guess?{推断参考:{fact:p.guess}}:{})};
    if(p.current)(projected.clothing??={}).当前衣装={fact:p.current};
    const selected={worldProfile:true,character_id:id,identity:{name:p.name},visual59:{groups:projected}};
    return {...summary,characters,selected};
}
