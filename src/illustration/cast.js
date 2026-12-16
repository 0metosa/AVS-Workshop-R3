// A single alias may identify several people. Keep the decision local to a
// selected excerpt, and never put story text, a prompt or profile data in it.
import {aliasKey,briefCastHints,matchingCharacters} from '../identity.js';

const namesOf=p=>[p.name,...(p.aliases||[]),p.identity?.name,p.identity?.romanName,...(p.identity?.aliases||[])]
    .filter(v=>typeof v==='string'&&v.trim());

function mentions(people,source,brief) {
    const list=new Map();
    for(const p of people){
        for(const name of namesOf(p)){
            const key=aliasKey(name);
            if(!list.has(key))list.set(key,{key,name,options:[]});
            list.get(key).options.push(p);
        }
    }
    const labels=[...list.values()].map(({key,name})=>({id:key,name}));
    const inSelection=new Set();
    const visible=source?.selectedText??source?.visualText??source?.text;
    if(visible==null){
        for(const p of people)if(aliasKey(p.name))inSelection.add(aliasKey(p.name));
    }else{
        for(const key of matchingCharacters(labels,visible,source.speaker))inSelection.add(key);
    }
    for(const text of briefCastHints(brief)){
        for(const key of matchingCharacters(labels,text))inSelection.add(key);
    }
    const all=new Set([...inSelection,...matchingCharacters(labels,source?.earlierInReply)]);
    return [...all].map(key=>{
        const row=list.get(key);
        const distinct=new Map(row.options.map(p=>[p.id,p]));
        return {...row,options:[...distinct.values()],direct:inSelection.has(key)};
    });
}

function describe(person){
    const src=person.archiveSource;
    const fact=person.facts?.overview?.['身份背景']||person.facts?.beauty?.['脸型轮廓']||'';
    const origin=src?'第 '+src.messageId+' 楼'+(Number.isInteger(src.swipe)?' · 回复 '+(src.swipe+1):''):
        (person.identity?.workLabel||person.identity?.work||'无档案楼层');
    return [person.name,String(fact).slice(0,60),origin,'编号 '+person.id].filter(Boolean).join(' · ');
}

function promptChoice(group,changed,{host,valid,signal,source}){
    const doc=host.document;
    return new Promise((resolve,reject)=>{
        signal?.throwIfAborted();
        const dialog=doc.createElement('dialog');
        dialog.className='studio-prompt-review avs-name-choice';
        const title=doc.createElement('h2');
        title.setAttribute('style','flex-shrink:0;overflow-wrap:anywhere');
        title.textContent=(changed?'候选已变化，请重新选择。':'')+'这段里的“'+group.name+'”是哪一位？';
        dialog.setAttribute('aria-label',title.textContent);dialog.append(title);
        let settled=false;
        function finish(value){
            if(settled)return;
            settled=true;
            signal?.removeEventListener('abort',cancel);
            dialog.close();dialog.remove();
            if(value===undefined)reject(Error('未选择同名人物，已取消本次编写。'));
            else if(valid&&!valid())reject(Error('原回复已变化，请重新选段。'));
            else resolve(value);
        }
        const cancel=()=>finish(undefined);
        const add=(caption,attribute,id)=>{
            const b=doc.createElement('button');b.type='button';
            // Let a tall list scroll instead of shrinking the multiline
            // controls until their text overlaps the next target.
            b.setAttribute('style','flex-shrink:0');
            b.textContent=caption;
            b.setAttribute(attribute,id??'');
            b.onclick=()=>finish(id);
            dialog.append(b);
        };
        for(const p of group.options)add(describe(p),'data-cast-id',p.id);
        if(source)add('这位未录入，不用同名档案','data-cast-unbound',null);
        add('取消','data-cast-cancel',undefined);
        dialog.oncancel=e=>{e.preventDefault();cancel();};
        signal?.addEventListener('abort',cancel,{once:true});
        doc.body.append(dialog);
        try{dialog.showModal();}catch(e){signal?.removeEventListener('abort',cancel);dialog.remove();reject(e);}
    });
}

export async function chooseCast(people,options,fingerprint){
    const {source,brief,automatic=false,archiveEnabled=true,signal,valid}=options;
    const force=!!source?.forceCastChoice;
    const groups=mentions(people,source,brief);
    const scope=source&&fingerprint([source.groupId,source.key,source.index,source.swipe,source.replyRevision,
        source.readingPolicy,(source.passage?.ranges??[source.passage]).map(r=>[r?.start,r?.end]),briefCastHints(brief)]);
    const prior=source?.castChoices;
    const previous=!force&&archiveEnabled&&scope&&prior?.version===1&&scope===prior.scope?prior.byMention??{}:{};
    const next={},accepted=new Map(),seen=new Set(),restricted=new Set(),decisions=new Map();
    for(const group of groups){
        const {name,options:candidates,key}=group;
        const part=fingerprint(key),old=previous[part];
        seen.add(part);
        let id=candidates[0].id;
        if(candidates.length>1||old||force){
            // Roster order may vary after a reload. A changed ID, alias,
            // version or snapshot invalidates the remembered decision.
            const stamp=fingerprint(candidates.map(p=>[p.id,p.name,p.archiveSource?.messageId,
                p.archiveSource?.swipe,p.archiveSource?.snapshot,p.identity?.work]).sort((a,b)=>a[0].localeCompare(b[0])));
            if(old&&old.stamp===stamp&&(old.id===null||candidates.some(p=>p.id===old.id))){
                id=old.id;
            }else{
                if(automatic)throw Error('有同名人物，请打开原段选择角色后再准备画面。');
                id=await promptChoice(group,!!old,options);
            }
            next[part]={id,stamp};
            decisions.set(key,id);
            for(const p of candidates)restricted.add(p.id);
        }
        if(id!=null){
            if(!accepted.has(id))accepted.set(id,[]);
            accepted.get(id).push({name,key,chosen:!!next[part],direct:group.direct});
        }
    }
    if(Object.keys(previous).some(k=>!seen.has(k)))throw Error('原来选择的人物已失效。请重选人物，或关闭本次档案参考。');
    signal?.throwIfAborted();
    if(valid&&!valid())throw Error('原回复已变化，请重新选段。');
    if(source){
        if(Object.keys(next).length)source.castChoices={version:1,scope,byMention:next};
        else delete source.castChoices;
        delete source.forceCastChoice;
    }
    // If a shared alias names A, B can still appear by a different,
    // unambiguous name. Remove that alias from B's planner input.
    return people.filter(p=>!restricted.has(p.id)||accepted.has(p.id)).map(p=>{
        if(!source||!restricted.has(p.id))return p;
        const denied=new Set([...decisions].filter(([,id])=>id!==p.id).map(([key])=>key));
        const allowed=(accepted.get(p.id)||[]).filter(v=>v.chosen);
        const person={...p};
        const excluded=namesOf(p).filter(a=>denied.has(aliasKey(a)));
        if(excluded.length)person.castExcluded=excluded;
        if(p.aliases)person.aliases=p.aliases.filter(a=>!denied.has(aliasKey(a)));
        if(p.identity?.aliases)person.identity={...p.identity,aliases:p.identity.aliases.filter(a=>!denied.has(aliasKey(a)))};
        if(allowed.length){
            person.castNames=allowed.map(v=>v.name);
            person.castRequired=allowed.some(v=>v.direct);
            if(p.archiveSource)person.archiveSource={...p.archiveSource,confirmedAs:person.castNames};
        }
        return person;
    });
}

export function checkCast(plan,looks,source,brief){
    if(!source.passage&&!source.groupId&&!source.castChoices)return;
    const used=new Set();
    const texts=[source.selectedText??source.visualText??source.text,source.earlierInReply,...briefCastHints(brief)]
        .filter(v=>typeof v==='string');
    const chosen=looks.filter(p=>p.castNames?.length).map(p=>({id:p.id,aliases:p.castNames}));
    for(const role of plan.characters??[]){
        const evidence=role.evidence?.trim();
        if(!role.archiveId)continue; // Roles without a profile remain valid.
        const person=looks.find(p=>p.id===role.archiveId);
        if(!person||used.has(person.id))throw Error('编写结果的人物编号与所选档案不符，请核对后重新编写。');
        if(evidence&&!texts.some(t=>t.includes(evidence)))throw Error('人物依据不在所选时点，请核对原段。');
        if(evidence){
            const named=matchingCharacters(looks,evidence);
            if(named.length&&!named.includes(person.id))throw Error('人物编号与原文姓名冲突，请核对后重新编写。');
            const matches=matchingCharacters(chosen,evidence);
            if((matches.length===1&&matches[0]!==person.id&&named.length<=1)||
                (person.castExcluded?.length&&matchingCharacters([{id:person.id,aliases:person.castExcluded}],evidence).length))
                throw Error('人物编号与选定的同名人物冲突，请核对后重新编写。');
        }
        used.add(person.id);
    }
    for(const person of looks)if(person.castRequired&&!used.has(person.id))
        throw Error('编写结果缺少已选人物“'+person.name+'”的档案编号，请核对后重新编写。');
}
