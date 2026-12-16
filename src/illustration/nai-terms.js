// Offsets always refer to the user's unmodified UTF-16 textarea string.
// A group can contain several cues. It is never an editable single cue.
const separator=/[,，;；\r\n]/;
const closing={'{':'}','[':']','(':')'};
export const normalCue=value=>value.toLowerCase().trim().replace(/[_\s]+/g,' ');
const number=/[+-]?(?:\d+(?:\.\d*)?|\.\d+)::/y;
export function readTerms(text){
    const cues=[],groups=[],stack=[],positive=[],unmarked=[];
    const fail=(at,reason)=>({cues:[],groups:[],plain:text,visible:text,error:{at,reason}});
    let first=0,marked=false,hidden=0,level=1,verbatim=false;
    const add=(s)=>{unmarked.push(s);if(!hidden)positive.push(s);};
    function end(i){
        const raw=text.slice(first,i);
        const value=raw.trim();
        if(value){
            const start=first+raw.indexOf(value);
            const key=normalCue(value);
            const editable=!marked&&!stack.length&&!verbatim&&!/[\\\[\]{}()|:@<>\n]/.test(value)&&
                !/^(?:artist|copyright|text|character|quality)\s*[:：]|(?:^|\s)(?:dataset|rating:)\b/i.test(value);
            cues.push({value,key,start,end:start+value.length,weight:level,editable,verbatim});
        }
        first=i+1;marked=false;
    }
    function open(at,span,kind,factor){
        if(stack.length>80||!Number.isFinite(factor))return false;
        const group={at,span,kind,factor,end:0};
        groups.push(group);
        stack.push({group,parent:level});
        if(factor<=0)hidden++;
        level*=factor;marked=true;
        return true;
    }
    function close(at,span){
        const {group,parent}=stack.pop();
        group.end=at+span;
        if(group.factor<=0)hidden--;
        level=parent;marked=true;
    }
    for(let i=0;i<text.length;i++){
        const ch=text[i];
        if(ch==='\\'){
            if(i===text.length-1)return fail(i,'末尾转义符不完整');
            add(text[++i]);marked=true;continue;
        }
        if(!stack.length&&/^[Tt]$/.test(ch)&&(i===0||separator.test(text[i-1])||/\s/.test(text[i-1]))&&/^text\s*:/i.test(text.slice(i,i+8))){
            verbatim=true;add(text.slice(i));break;
        }
        if(separator.test(ch)){
            end(i);unmarked.push(ch);positive.push(ch);continue;
        }
        const boundary=i===0||/[\s,，;；{[(]/.test(text[i-1])||text.slice(i-2,i)==='::';
        if(boundary&&/[0-9+.-]/.test(ch)){
            number.lastIndex=i;const m=number.exec(text);
            if(m&&!(stack.at(-1)?.group.kind==='::'&&/^(?:\s*$|\s*(?:[,;，；)\]}]|::))/.test(text.slice(number.lastIndex)))){
                end(i);
                if(!open(i,m[0].length,'::',Number(m[0].slice(0,-2))))return fail(i,'权重层级或数值异常');
                i+=m[0].length-1;first=i+1;continue;
            }
        }
        if(ch===':'&&text[i+1]===':'){
            if(stack.at(-1)?.group.kind!=='::')return fail(i,'双冒号缺少对应的数字权重');
            if(!text.slice(stack.at(-1).group.at+stack.at(-1).group.span,i).trim())return fail(i,'空的权重组');
            end(i);close(i,2);first=i+2;i++;continue;
        }
        if(ch==='{'||ch==='['){
            end(i);
            if(!open(i,1,ch,ch==='{'?1.05:1/1.05))return fail(i,'权重层级过多');
            continue;
        }
        if(ch==='}'||ch===']'){
            if(closing[stack.at(-1)?.group.kind]!==ch)return fail(i,'括号没有配对');
            end(i);close(i,1);continue;
        }
        add(ch);
    }
    if(stack.length)return fail(stack.at(-1).group.at,stack.at(-1).group.kind==='::'?'数字权重没有闭合':'括号没有闭合');
    end(text.length);
    return {cues,groups,plain:unmarked.join(''),visible:positive.join('')};
}

// The planner has no authority to write weight syntax. Unwrap its positive
// groups as plain content and never turn zero or negative groups into facts.
// Never called on the saved artist, manual draft, negative template or review.
export function plannerWords(value){
    if(typeof value!=='string'||!/[{}[\]]|::/.test(value))return value;
    const r=readTerms(value);
    if(r.error)return value.replace(/(?:^|(?<=[\s,，;；]))[+-]?(?:\d+(?:\.\d*)?|\.\d+)::[^,，;\n]*/g,'')
        .replace(/::|[{}[\]]/g,'');
    return r.visible.replace(/(?:\s*[,，;；]\s*){2,}/g,', ').replace(/^[\s,，;；]+|[\s,，;；]+$/g,'');
}
export const affirmativeWords=value=>{
    if(!value||!/[{}[\]]|::/.test(value))return value??'';
    const scan=readTerms(value);
    return scan.error?value:scan.visible;
};

