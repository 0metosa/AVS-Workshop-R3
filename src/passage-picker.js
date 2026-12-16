import {passageRanges, withPassages} from './scene.js';

/** Selection stays local until the user confirms; closing discards only the draft. */
export function createPassagePicker({document,field,isCurrent,onConfirm,onStale,onGroups,onError=()=>{}}) {
    let source, segments=[], buttons=[], selected=new Set(), rangeStart=-1;
    const rangeMode = () => field('passageMode').value === 'range';
    const stale = () => {
        if (source && isCurrent(source)) return false;
        close();
        onStale();
        return true;
    };
    function render() {
        const count = selected.size;
        let chars=0;
        for (const index of selected) chars+=Array.from(segments[index].text).length;
        field('passageSummary').textContent = '已选 ' + count + ' 段 · ' + chars + ' 字';
        field('confirmPassages').disabled = !count || rangeStart >= 0;
        if(onGroups){
            field('splitPassages').disabled=count<2||rangeStart>=0;
            field('combinePassages').disabled=!count||rangeStart>=0;
        }
        field('clearPassageSelection').disabled = !count && rangeStart < 0;
        field('passageHelp').textContent = rangeStart >= 0 ?
            '已选起点，点终点加入这一范围；点同一段可只加入该段。' : rangeMode() ?
            '点起点，再点终点加入连续范围；可继续添加其它范围。' :
            '点选正文，可多选不相邻的段落；再次点击取消。选好后点“确认使用”。';
        for (const [index,button] of buttons.entries()) {
            const picked=selected.has(index);
            button.setAttribute('aria-pressed',String(picked));
            button.dataset.rangeStart = String(index === rangeStart);
            button.querySelector('.studio-passage-mark').textContent = index === rangeStart ? '起点' : picked ? '已选' : '未选';
        }
    }
    function close() {
        source=undefined;segments=[];buttons=[];selected=new Set();rangeStart=-1;
        field('passagePicker').hidden=true;
        field('pickPassage').setAttribute('aria-expanded','false');
        field('passageRows').replaceChildren();
    }
    function open(value) {
        if (source) {close();return;}
        const rows=passageRanges(value.visualText);
        if (!rows.length) throw Error('当前回复没有可选的正文片段。');
        source=value;segments=rows;selected=new Set();rangeStart=-1;
        const ranges=value.passage?.ranges ?? (value.passage ? [value.passage] : []);
        for (const [index,row] of rows.entries()) {
            if (ranges.some(range => row.start < range.end && row.end > range.start)) selected.add(index);
        }
        field('passageMode').value='multiple';
        buttons=rows.map((row,index) => {
            const button=document.createElement('button');
            button.type='button';button.dataset.lock='';
            const mark=document.createElement('span');
            mark.className='studio-passage-mark';mark.setAttribute('aria-hidden','true');
            const content=document.createElement('span');
            content.className='studio-passage-text';content.textContent=row.text;
            button.append(mark,content);
            button.onclick=()=>{
                if (stale()) return;
                if (!rangeMode()) {
                    if (selected.has(index)) selected.delete(index);else selected.add(index);
                } else if (rangeStart < 0) rangeStart=index;
                else {
                    for (let i=Math.min(rangeStart,index);i<=Math.max(rangeStart,index);i++) selected.add(i);
                    rangeStart=-1;
                }
                render();
            };
            return button;
        });
        field('passageRows').replaceChildren(...buttons);
        field('passagePicker').hidden=false;
        field('pickPassage').setAttribute('aria-expanded','true');
        render();
    }
    let adding=false;
    async function add(split){
        if(adding||stale()||rangeStart>=0||!selected.size)return;
        const origin=source;
        adding=true;
        try{
            await onGroups(origin,[...selected].sort((a,b)=>a-b).map(i=>segments[i]),split);
            if(origin===source)close();
        }catch(error){onError(error);}
        finally{adding=false;}
    }
    function bind() {
        if(onGroups){
            field('splitPassages').onclick=()=>add(true);
            field('combinePassages').onclick=()=>add(false);
        }
        field('passageMode').onchange=()=>{rangeStart=-1;render();};
        field('clearPassageSelection').onclick=()=>{selected.clear();rangeStart=-1;render();};
        field('cancelPassages').onclick=close;
        field('confirmPassages').onclick=()=>{
            if (stale() || rangeStart >= 0 || !selected.size) return;
            const value=withPassages(source,[...selected].map(index=>segments[index]));
            close();
            onConfirm(value);
        };
    }
    return {open,close,bind,refresh:render,get source(){return source;}};
}
