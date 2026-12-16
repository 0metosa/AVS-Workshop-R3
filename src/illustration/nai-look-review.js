import {affirmativeWords} from './nai-terms.js';
import {includesCue,normalText} from './nai-vocabulary.js';

export function countNotice(positive,characters){
    const tokens=v=>affirmativeWords(String(v)).split(/[,;\n，]/).map(t=>normalText(t.replace(/(?:-?\d+(?:\.\d+)?)?::|[{}[\]]/g,'')));
    const tags=tokens(positive);
    const messages=[];
    if(characters.length>1&&tags.some(t=>['solo','one woman','one man','one person','single character'].includes(t)))messages.push('全局写了单人，实际有 '+characters.length+' 个人物栏');
    if(characters.length&&tags.includes('no humans'))messages.push('全局写了 no humans，但保留了人物栏');
    const counts=tags.flatMap(t=>{const m=t.match(/^(\d+)\s*(girl|boy|other)s?$/);return m?[[m[2],Number(m[1])]]:[];});
    const totals=new Map(counts);
    const total=[...totals.values()].reduce((s,v)=>s+v,0);
    if(characters.length&&counts.length&&total>characters.length)messages.push('全局人数超过人物栏数量');
    if(counts.some(([k,v])=>totals.get(k)!==v))messages.push('全局有互相冲突的人数词');
    if(characters.some(s=>tokens(s).some(t=>/^\d+\s*(girl|boy|other)s?$/.test(t)||t==='solo')))messages.push('人物栏含人数词，建议将总人数写在全局');
    if(characters.length>1&&total===1&&characters.every(v=>tokens(v).includes('girl'))&&totals.has('girl'))messages.push('全局只写了 1girl，请核对人数');
    return messages.join('。');
}

// Compare against the actual text areas, never a cached success flag.
// This component has no network, storage, or approval privileges.
export function showNaiLooks(card,request,inputs){
    if(!request.body?.parameters?.characterPrompts||!inputs.positive)return;
    const doc=card.ownerDocument;
    const make=(tag,text)=>{const el=doc.createElement(tag);el.textContent=text??'';return el;};
    const fields=request.body.parameters.characterPrompts.map((_,i)=>inputs['character:'+i]);
    if(fields.some(node=>!node))return;
    const alert=make('p');alert.className='avs-look-notice';alert.setAttribute('role','status');
    inputs.positive.parentNode.before(alert);
    function count(){
        const warning=countNotice(inputs.positive.value,fields.map(el=>el.value));
        alert.hidden=!warning;alert.textContent=warning?'请核对人数。'+warning+'。原词已保留。':'';
    }
    count();for(const el of [inputs.positive,...fields])el.addEventListener('input',count);
    for(const [i,editor] of fields.entries()){
        const data=request.naiLooks?.[i];
        if(!data||!Array.isArray(data.rows))continue;
        const name='人物 '+(i+1)+' · '+data.name;
        if(data.reason){
            const hint=make('p',name+'　'+data.reason);hint.className='avs-look-notice';
            editor.parentNode.before(hint);continue;
        }
        const detail=make('details'),title=make('summary');
        detail.className='avs-look';detail.dataset.lookRole=i;
        const origin=[data.wardrobe?'本次衣橱':'角色档案',Number.isInteger(data.floor)?'第 '+data.floor+' 楼':'',
            Number.isInteger(data.swipe)?'回复 '+(data.swipe+1):'',data.prior?'早前记录':''].filter(Boolean).join(' · ');
        detail.append(title,make('p',origin+'。按下方正向词核对，词意和画面效果仍需确认。'));
        const skipped=make('details'),other=make('summary');
        skipped.className='avs-look-skipped';skipped.append(other);
        let quiet=0;
        const rows=data.rows.map(entry=>{
            const line=make('div'),left=make('div'),state=make('span');
            line.className='avs-look-line';
            left.append(make('strong',entry.key),make('div',entry.source));
            if(entry.tags.length)left.append(make('div',entry.tags.join(', ')));
            line.append(left,state);
            let adopt;
            if(entry.offer){
                adopt=make('button',entry.human?'采用译词':'本次采用');adopt.type='button';
                adopt.setAttribute('aria-label',name+' 采用 '+entry.tags.join(', '));
                adopt.onclick=()=>{
                    const current=affirmativeWords(editor.value);
                    const tags=entry.tags.filter(t=>!includesCue(current,t));
                    if(!tags.length)return;
                    editor.value=[editor.value.trimEnd(),...tags].filter(Boolean).join(', ');
                    editor.dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}));
                    editor.focus({preventScroll:true});
                };
                line.append(adopt);
            }
            const passive=!entry.offer&&!entry.added.length&&(
                !entry.tags.length||['镜头外','本镜头不展示','未穿戴','物品已不可用','穿戴状态不明','仅有描述，穿戴未确认','当前剧情已变','本次外观有变','本次采用参考图'].includes(entry.reason));
            if(passive){skipped.append(line);quiet++;}
            else detail.append(line);
            return {entry,state,adopt,passive};
        });
        if(quiet){other.textContent='其他档案记录 · '+quiet+' 项';detail.append(skipped);}
        function paint(){
            let used=0,pending=0;
            const current=affirmativeWords(editor.value);
            for(const {entry,state,adopt,passive} of rows){
                const matched=entry.tags.filter(t=>includesCue(current,t)).length;
                const full=matched>0&&matched===entry.tags.length;
                if(adopt)adopt.hidden=full;
                const reason=entry.reason;
                const hidden=['镜头外','本镜头不展示','未穿戴','物品已不可用'].includes(reason);
                const conflict=!!reason&&!entry.offer;
                if(full)used++;
                if((!passive&&!full&&!hidden)||full&&conflict)pending++;
                state.textContent=full?(conflict?'已写入 · '+reason:entry.human?'已有译词':entry.added.length?'已补入':'已写入'):
                    (matched?'部分写入 · ':'')+(reason||'未在正向词中找到');
                state.dataset.tone=full&&!conflict?'ok':!full&&hidden?'skip':'check';
            }
            title.textContent=name+'　已写入 '+used+' 项'+(pending?' · 待核对 '+pending+' 项':'');
        }
        editor.addEventListener('input',paint);paint();editor.parentNode.before(detail);
    }
}
