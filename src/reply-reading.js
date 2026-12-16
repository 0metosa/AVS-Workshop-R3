// Shared source reader. This factory is also embedded verbatim in the archive Core.
// It parses a read-only copy: no HTML execution, chat write, or model request.
export function createReplyReader() {
    const revision='avs-reply-reading-2';
    const storageKey='avsReplyReading';
    const kinds=new Set(['narrative','reference','exclude']);
    const bodyNames=new Set(['content','now_plot','gametxt','story','narrative','正文','剧情正文']);
    const referenceNames=new Set(['status','status_bar','statusblock','state','character_status','character_state',
        'scene_state','scene_status','inventory','items','equipment','weather','location','time','memory','recap',
        'summary','stats','character_info','character_list','roster','角色状态','状态栏','物品状态','背包','当前状态','人物信息']);
    const excludedNames=new Set(['think','thinking','reasoning','analysis','planning','plan','wave_plan','choices','options',
        'wave_options','updatevariable','update','imgthink','comic_plan','image','image_prompt','img_prompt',
        'script','style','template','pre','code','textarea','button','select','option','iframe','svg','canvas',
        '思考','推理','行动选项','操作选项','写作计划']);
    const voidNames=new Set(['br','hr','img','input','meta','link','source','wbr','embed','area','base','track']);
    const blockNames=new Set(['p','div','li','blockquote','section','article','main','header','footer','table','tr',
        'h1','h2','h3','h4','h5','h6','ul','ol','dl','dt','dd','figure','figcaption','body','html']);
    const ordinaryNames=new Set([...blockNames,'span','strong','em','b','i','u','s','small','a','font','mark','sup','sub','center','summary']);
    const excludedLabel=/(?:^|[\s:_-])(?:options?|choices?|actions?_menu|next_actions?|suggestions?|plan(?:ning)?|reasoning|think(?:ing)?|analysis)(?:$|[\s:_-])|行动选项|可选行动|下一步(?:行动|选择)|操作选项|剧情选项|思维链|思考过程|写作计划|未来分支|^(?:思考|推理|分析|计划|规划)(?:过程|内容)?$/i;
    const referenceLabel=/状态|穿着|衣着|物品|背包|库存|天气|地点|位置|时间|记忆|回顾|人物信息|status|inventory|equipment|weather|location|memory|recap/i;
    const knownChoice=/^\s*(?:\d+[.、．)]|[①②③④⑤⑥]|[-*])\s*\*{0,2}(?:稳步推进|积极行动|出奇制胜|暧昧挑逗|彻底发癫|保守(?:行动|选择)?|激进(?:行动|选择)?|选项[一二三四五六\dA-F]|方案[一二三四五六\dA-F])/;
    const normalizeRules=input=>{
        if(input==null)return {};
        if(typeof input!=='object'||Array.isArray(input))throw Error('正文读取规则须为标签与用途的对应表。');
        const result={};
        for(const [raw,kind] of Object.entries(input)){
            const name=raw.trim().replace(/^<\/?|\/?\s*>$/g,'').toLowerCase();
            if(!name||name.length>80||/[\s<>"'=\/]/u.test(name)||['__proto__','constructor','prototype'].includes(name)||!kinds.has(kind))throw Error('正文模块规则的标签或用途无效。');
            if(Object.keys(result).length>=100)throw Error('自定义模块规则最多保存100条。');
            // Executable/UI blocks can never become prose by relabelling them.
            if(['script','style','iframe','svg','canvas','button','textarea','select','pre','code'].includes(name)&&kind!=='exclude')throw Error('代码和操作控件不能设置为正文或状态参考。');
            result[name]=kind;
        }
        return result;
    };
    function config(context) {
        const saved=context?.extensionSettings?.[storageKey];
        try{return {revision,rules:normalizeRules(saved?.rules)};}catch{return {revision,rules:{}};}
    }
    function saveConfig(context,rules) {
        const value={revision,rules:normalizeRules(rules)};
        if(!context?.extensionSettings)throw Error('当前宿主无法保存正文读取规则。');
        context.extensionSettings[storageKey]=value;
        context.saveSettingsDebounced?.();
        return value;
    }
    const policyKey=options=>JSON.stringify([revision,normalizeRules(options?.rules)]);
    function labelKind(name,title,rules) {
        if(Object.hasOwn(rules,name))return {kind:rules[name],reason:'custom'};
        if(excludedNames.has(name)||excludedLabel.test(' '+name+' ')||excludedLabel.test(title))return {kind:'exclude',reason:'options-or-internal'};
        if(bodyNames.has(name))return {kind:'narrative',reason:'story-container'};
        if(referenceNames.has(name)||referenceLabel.test(name)||referenceLabel.test(title))return {kind:'reference',reason:'state-module'};
        if(name==='details')return {kind:'reference',reason:'unclassified'};
        return null;
    }
    function temporal(label,text) {
        const prefix=(label+' '+text.slice(0,100)).toLowerCase();
        if(/(?:^|[\s:_-])(?:future|planned|hypothetical)(?:$|[\s:_-])|未来(?:状态|事件|分支|计划|安排)|(?:^|[\s:：，。])未来(?:将|会|要)|计划(?:于|在|将|明|后|换|穿|前往|要|[:：])|拟定|待执行|将要/.test(prefix))return 'future';
        if(/历史|回忆|记忆|过去|先前|上次|history|memory|recap|past/.test(prefix))return 'history';
        if(/当前|现在|此刻|本轮|current|present/.test(prefix))return 'current';
        return 'unspecified';
    }
    function parse(raw) {
        const root={name:'',start:0,openEnd:0,end:raw.length,children:[]},stack=[root],warnings=[];
        let at=0;
        const addText=(start,end)=>{
            if(end<=start)return;
            const children=stack.at(-1).children,last=children.at(-1);
            if(last?.name===null&&last.end===start){last.end=end;last.text+=raw.slice(start,end);}
            else children.push({name:null,start,end,text:raw.slice(start,end)});
        };
        while(at<raw.length){
            if(at===0||raw[at-1]==='\n'){
                const fence=/^[ \t]{0,3}(`{3,}|~{3,})[^\r\n]*(?:\r?\n|$)/.exec(raw.slice(at));
                if(fence){
                    const marker=fence[1],endRe=new RegExp('^[ \\t]{0,3}'+marker[0]+'{'+marker.length+',}[ \\t]*(?:\\r?\\n|$)','gm');
                    endRe.lastIndex=at+fence[0].length;const close=endRe.exec(raw),end=close?close.index+close[0].length:raw.length;
                    stack.at(-1).children.push({name:'#code',start:at,end,text:raw.slice(at,end),children:[]});at=end;continue;
                }
            }
            if(raw.startsWith('<!--',at)){
                const close=raw.indexOf('-->',at+4),end=close<0?raw.length:close+3;
                stack.at(-1).children.push({name:'#comment',start:at,end,text:raw.slice(at,end),children:[]});at=end;continue;
            }
            if(raw[at]==='<'){
                const token=/^<(\/?)([^\s<>"'=\/]+)(?=[\s/>])(?:[^>"']|"[^"]*"|'[^']*')*>/u.exec(raw.slice(at));
                if(token){
                    const name=token[2].toLowerCase(),end=at+token[0].length;
                    if(token[1]){
                        let pos=stack.length-1;while(pos>0&&stack[pos].name!==name)pos--;
                        if(pos>0){for(let i=stack.length-1;i>=pos;i--){stack[i].end=end;stack[i].closed=i===pos;}stack.length=pos;}
                        at=end;continue;
                    }
                    const node={name,start:at,openEnd:end,end:raw.length,closed:false,token:token[0],children:[]};
                    stack.at(-1).children.push(node);
                    if(voidNames.has(name)||/\/\s*>$/.test(token[0])){node.end=end;node.closed=true;}
                    else if(['script','style','textarea','pre','code','iframe','svg','canvas'].includes(name)){
                        const closing=new RegExp('</'+name+'\\s*>','ig');closing.lastIndex=end;const match=closing.exec(raw);
                        node.end=match?match.index+match[0].length:raw.length;node.closed=!!match;
                        node.text=raw.slice(end,match?.index??raw.length);at=node.end;continue;
                    }else {if(stack.length>=256)throw Error('正文模块嵌套过深，请检查回复格式。');stack.push(node);}
                    at=end;continue;
                }
            }
            let end=at+1;
            while(end<raw.length&&raw[end]!=='<'&&raw[end-1]!=='\n')end++;
            addText(at,end);at=end;
        }
        for(const node of stack.slice(1))warnings.push({tag:node.name,reason:'unclosed'});
        return {root,warnings};
    }
    const plain=node=>node.name===null?node.text:node.name==='#comment'||node.name==='#code'||excludedNames.has(node.name)?'':
        (node.children||[]).map(plain).join(blockNames.has(node.name)?'\n':'');
    function read(value,options={}) {
        const raw=String(value??''),rules=normalizeRules(options.rules),{root,warnings}=parse(raw);
        const chunks=[],references=[],excluded=[],modules=[];
        const breakLine=()=>{if(chunks.length&&!chunks.at(-1).text.endsWith('\n'))chunks.push({text:'\n',rawStart:null,rawEnd:null});};
        let hasBody=false;
        const inspect=node=>{
            if(node.name===null||node.name.startsWith('#'))return;
            const summary=node.children?.find(child=>child.name==='summary');
            node.title=summary?plain(summary).trim():'';
            node.classification=labelKind(node.name,node.title,rules);
            if(node.classification?.kind==='exclude'||node.classification?.kind==='reference')return;
            if(node.classification?.reason==='story-container'&&(node.closed||plain(node).trim()))hasBody=true;
            for(const child of node.children||[])inspect(child);
        };
        inspect(root);
        const moduleText=node=>{
            if(node.name===null)return node.text;
            if(node.name.startsWith('#')||labelKind(node.name,node.title||'',rules)?.kind==='exclude')return '';
            return (node.children||[]).map(moduleText).join(blockNames.has(node.name)?'\n':'');
        };
        function textPart(node,insideBody) {
            const text=node.text;
            const emit=(value,start,end)=>{
                if(!value)return;
                if(hasBody&&!insideBody){
                    const content=value.trim();
                    if(content)references.push({tag:'outside-body',title:'正文范围外的附加文字',text:content,start,end,
                        temporal:temporal('',content),confidence:'unclassified',scope:'reply-end'});
                }else chunks.push({text:value,rawStart:start,rawEnd:end});
            };
            // Recognize strongly labelled untagged choice menus, not arbitrary numbered prose.
            const lines=[...text.matchAll(/[^\n]*(?:\n|$)/g)].filter(m=>m[0]);
            const choices=lines.filter(m=>knownChoice.test(m[0]));
            const heading=/^\s*(?:#{1,6}\s*)?(?:【|\[)?(?:行动选项|可选行动|接下来你可以|下一步选择|请选择行动)(?:】|\])?\s*[:：]?\s*$/m.exec(text);
            if(choices.length>=2||heading){
                const from=heading?.index??choices[0].index;
                if(from)emit(text.slice(0,from),node.start,node.start+from);
                let to=text.length,seen=false;
                for(const line of lines.filter(m=>m.index>=from)){
                    if(/^\s*(?:\d+[.、．)]|[①②③④⑤⑥]|[-*])\s*/.test(line[0])){seen=true;continue;}
                    if(seen&&line[0].trim()&&!/^\s{2,}/.test(line[0])){to=line.index;break;}
                }
                excluded.push({tag:'plain-options',start:node.start+from,end:node.start+to,reason:'action-menu',text:text.slice(from,to)});
                breakLine();
                if(to<text.length)emit(text.slice(to),node.start+to,node.end);
                return;
            }
            emit(text,node.start,node.end);
        }
        function walk(node,insideBody=false) {
            if(node.name===null){textPart(node,insideBody);return;}
            if(node.name==='#code'||node.name==='#comment'){
                excluded.push({tag:node.name.slice(1),start:node.start,end:node.end,reason:'code-or-comment',text:raw.slice(node.start,node.end)});breakLine();return;
            }
            const cls=node.classification??labelKind(node.name,node.title||'',rules);
            if(cls?.kind==='exclude'){
                excluded.push({tag:node.name,start:node.start,end:node.end,reason:cls.reason,text:raw.slice(node.start,node.end)});
                modules.push({tag:node.name,title:node.title||'',kind:'exclude',reason:cls.reason});breakLine();return;
            }
            const unknown=node.name&&!cls&&!ordinaryNames.has(node.name)&&!voidNames.has(node.name)&&node.name!=='details';
            // An unknown wrapper around a recognised body is only a wrapper.
            const containsBody=n=>n.classification?.reason==='story-container'||(n.children||[]).some(containsBody);
            const looksLikeModule=unknown&&((hasBody&&!containsBody(node))||node.children?.some(child=>child.name==='table')||
                /^(?:当前(?:状态|地点|时间)?|姓名|地点|时间|天气|穿着|衣着|物品|Name|Location|Weather)\s*[:：]/i.test(plain(node).trim()));
            if(cls?.kind==='reference'||looksLikeModule){
                const text=moduleText(node).trim(),time=temporal(node.title||node.name,text);
                if(text)references.push({tag:node.name,title:node.title||'',text,start:node.start,end:node.end,
                    temporal:time,confidence:cls?.reason==='state-module'?'recognized':'unclassified',
                    scope:/\b(?:time_scope|scope)\s*=\s*["'](?:whole_reply|all)["']/i.test(node.token||'')?'whole-reply':'reply-end'});
                modules.push({tag:node.name,title:node.title||'',kind:'reference',reason:cls?.reason||'unclassified'});breakLine();return;
            }
            const isBody=cls?.kind==='narrative';
            if(isBody)modules.push({tag:node.name,title:node.title||'',kind:'narrative',reason:cls.reason});
            const block=blockNames.has(node.name)||isBody||node.name==='br';
            if(block)breakLine();
            for(const child of node.children||[])walk(child,insideBody||isBody);
            if(block)breakLine();
        }
        walk(root);
        const joined=chunks.map(row=>row.text).join(''),left=joined.length-joined.trimStart().length,right=joined.trimEnd().length;
        const narrative=joined.slice(left,right),spans=[];let position=0;
        for(const chunk of chunks){
            const start=Math.max(position,left),end=Math.min(position+chunk.text.length,right);
            if(end>start&&chunk.rawStart!=null)spans.push({start:start-left,end:end-left,rawStart:chunk.rawStart+start-position,rawEnd:chunk.rawStart+end-position});
            position+=chunk.text.length;
        }
        return {revision,policyKey:policyKey({rules}),narrative,references,excluded,modules,warnings,spans};
    }
    function referencePacket(reading,selection) {
        const end=selection?Math.max(-1,...reading.spans.filter(span=>span.start<selection.end&&span.end>selection.start).map(span=>span.rawEnd)):Infinity;
        return reading.references.filter(row=>row.temporal!=='future'&&(!selection||row.scope==='whole-reply'||row.end<=end))
            .map(({tag,title,text,temporal,confidence,scope,start,end})=>({tag,title,text,temporal,confidence,scope,start,end,
                use:'reference-only; verify time and subject; cannot establish an action, presence or override explicit narrative'}));
    }
    const instruction='【正文与辅助模块读取】只以已发生的正文作为人物出场、动作、事件和当前画面的主要证据。supplementary_state/辅助状态参考是独立参考，不是另一段剧情；必须核对人物、楼层及时间。正文明确变化优先于冲突状态栏，历史/记忆不代表现在，reply-end状态不得倒灌到同楼较早片段。未分类模块不能单独证实身份、出场、换装、移动或物品转移，名单不代表全员在场；其中与已确认人物一致的外貌、材质、服装结构等视觉信息可以审慎参考，不能因位于正文容器之外就一概丢弃。禁止把行动选项、未来分支、计划、示例和操作说明当成已发生事实。只有真实身份履历、已发生事件、时序及物品实际穿戴、位置、状态、归属在缺少依据时保留未知或原有效状态；原任务授权的视觉设计补全、原创细节与文学深描继续执行，不要求每项美术细节逐字出现在剧情正文。本次用户明确要求仍按任务原有最高优先级处理。';
    function inputText(reading) {
        const refs=referencePacket(reading);
        return reading.narrative+(refs.length?'\n\n【辅助状态参考：需核对时点，不是正文事件】\n'+JSON.stringify({supplementary_state:refs}):'');
    }
    return {revision,storageKey,read,config,saveConfig,normalizeRules,policyKey,referencePacket,instruction,inputText};
}

export const replyReader=createReplyReader();
