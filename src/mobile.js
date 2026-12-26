import {theme} from './mobile-theme.js?v=323';
import {archiveScope} from './identity.js';
import {sourceAt,passageRanges,withPassages} from './scene.js?v=315';
import {packetBrief} from './replay.js';
import {thumbnailView} from './thumbnail-view.js?v=317';
import {groups as dossierGroups,dossier} from './archive/dossier.js';
import {mergePeople,exportPeople,extract} from './archive/world.js?v=330';
const paths={
logo:'M12 2 3 18h5l4-7 4 7h5L12 2ZM8 22h8',创作:'M4 20l4-1L21 6l-3-3L5 16zM14 7l3 3M5 2v6M2 5h6',图库:'M3 5q0-2 2-2h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2ZM3 17l5-5 4 4 4-6 5 6M9 7a1 1 0 1 1-2 0 1 1 0 1 1 2 0',档案:'M5 3h15v18H5zM3 7h4m-4 5h4m-4 5h4M15 9a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M9 17q3.5-7 7 0',设置:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',x:'M6 6l12 12M6 18 18 6',go:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',ok:'M4 12l5 5L20 6',list:'M4 5h2m4 0h10M4 12h2m4 0h10M4 19h2m4 0h10',star:'M10 3Q9 11 2 12q7 1 8 9 1-8 8-9-7-1-8-9M19 2v6m-3-3h6',swap:'M3 8h17l-4-4M21 16H4l4 4',scan:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M2 12h20',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',back:'M15 5l-7 7 7 7'}
const ic=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>',esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

import {mossLatent} from './moss-frame.js?v=332';
export function mobileStudio({host,dialog,context,settings,save,field,go,archive,pictures,draw,inspectArt,scan,busy,stop,insert,downloadBlob,originalHistorySource}){

    const doc=host.document,mount=doc.createElement('div'),root=mount.attachShadow({mode:'open'});
    mount.id='avs-mobile';dialog.append(mount);
    const $=q=>root.querySelector(q);
    root.innerHTML=`<style>${theme}</style><div id="app"><header id="bar"></header><div id="insertion" role="status"></div><main></main><div id="progress" class="row" role="status"></div><footer></footer><nav></nav></div><dialog></dialog><div id="toast" role="status"></div>`;
    const main=$('main'),sheet=$('dialog'),thumbs=thumbnailView(host,pictures),mini=thumbnailView(host,pictures);
    const opts=()=>settings().r32??={};
    let page=0,epoch=0,serial=0,source,followLatest=true,parts=[],marked=new Set(),brief='',tab=0,selected,version=0,scope,group=[],cards=[],limit=24,url,toastTimer,globalPage=false,search='',loading,jobText='',scanInfo;
    const actions=new Map();
    const bind=fn=>{actions.set(++serial,fn);return serial;};
    const button=(t,fn,c='soft',extra='')=>`<button type="button" class="${c}" data-act="${bind(fn)}" ${extra}>${t}</button>`;
    const icon=(i,fn,title)=>button(ic(i),fn,'icon',`aria-label="${title}"`);
    const link=(t,fn)=>button(t,fn,'link'),primary=(t,fn)=>button(t,fn,'primary');
    const row=(t,d,fn,i='',end=ic('go'))=>button(`${i&&ic(i)}<span class="grow"><span>${esc(t)}</span><small>${esc(d)}</small></span>${end}`,fn,'item');
    const pair=(a,b)=>`<div class="pair">${a+b}</div>`;
    const choices=(values,v,fn)=>`<div class="choice">${values.map((x,i)=>button(x,()=>fn(i),v===i?'active':'')).join('')}</div>`;
    const check=(id,t,v)=>`<label><input type="checkbox" id="${id}" ${v?'checked':''}>${t}</label>`;
    const box=(id,t,v,max=1200)=>`<label class="field">${t}<textarea id="${id}" maxlength="${max}">${esc(v)}</textarea></label>`;
    const sw=(name,desc,value,fn)=>row(name,desc,fn,'',`<span class="switch ${value?'yes':''}" role="switch" aria-checked="${!!value}"></span>`);
    function toast(t){
        if(sheet.open){$('#notice').textContent=t;return;}
        $('#toast').textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',3800);
    }
    const guard=fn=>async e=>{try{await fn(e);}catch(err){toast(err?.message||'操作已取消');}};
    root.addEventListener('click',guard(async e=>{
        const el=e.target.closest('[data-act]');if(!el)return;
        if(scope!==archiveScope(context())){reset();open();return;}
        await actions.get(Number(el.dataset.act))?.(e);
    }));
    const prune=()=>{
        const nodes=new Set([...root.querySelectorAll('[data-act]')].map(n=>Number(n.dataset.act)));
        for(const k of actions.keys())if(!nodes.has(k))actions.delete(k);
    };
    function release(){if(url)host.URL.revokeObjectURL(url);url=null;mini.clear();}
    function close(){if(sheet.open)sheet.close();sheet.replaceChildren();release();}
    function show(title,content,back){
        sheet.innerHTML=`<header>${back?icon('back',back,'返回'):''}<h2 class="grow">${esc(title)}</h2>${icon('x',close,'关闭')}</header><div id="notice" role="alert"></div><article>${content}</article>`;
        if(!sheet.open)sheet.showModal();
        prune();
    }
    sheet.oncancel=e=>{e.preventDefault();close();};
    // Keep one set of live controls, including their listeners and transient files.
    const scroll=field('scroll'),dock=field('actionDock').parentElement;
    const tools=doc.createElement('div');
    tools.id='tools';
    tools.innerHTML='<slot name="body"></slot><slot name="dock"></slot>';
    main.after(tools);
    // Modal dialogs must remain rendered even when the tool body is hidden.
    // A hidden showModal() still makes the rest of the WebView inert.
    const overlays=doc.createElement('slot');
    overlays.name='overlays';
    $('#app').after(overlays);
    for(const modal of scroll.querySelectorAll(':scope > dialog')){
        modal.slot=overlays.name;
        mount.append(modal);
    }
    scroll.slot='body';dock.slot='dock';mount.append(scroll,dock);
    const titles={draw:'插画高级选项',comic:'剧情漫画',poster:'角色海报',prompts:'提示词与参数',tasks:'任务清单',styles:'画风与方案',gallery:'全部作品',settings:'连接与设置'};
    field('profilesOpen').textContent='原档案与本地扫楼';
    const panels=scroll.querySelector('section[data-page="settings"]');
    const groups=[
        ['visionBase','视觉模型 API'],['scanSeparate','扫楼 API'],['visionRetryLimit','视觉模型失败重试'],
        ['comfyBase','生图连接与工作流'],['contextCount','人物来源与上下文'],
        ['taskPreset','任务预设与请求记录'],['schoolBackup','备份与存储空间'],
        ['themeSettings','外观偏好'],['toasts','通知与密钥']
    ];
    function sectionFor(key){
        let node=field(key);
        while(node&&node.parentElement!==panels)node=node.parentElement;
        return node;
    }
    let route=null,trail=[],homeTop=0,changing=false;
    function directory(){
        show('连接与设置',groups.map(([key,title])=>{
            const el=sectionFor(key);
            if(!el||el.hidden||!el.childElementCount)return '';
            return row(title,'',()=>advanced('settings',key));
        }).join(''));
    }
    function chrome(){
        const title=route?.title;
        $('#bar').innerHTML=(route?icon('back',pop,'返回')+'<strong class="grow">'+esc(title)+'</strong>':
            '<strong>'+ic('logo')+'AVS 视觉工坊</strong><small class="grow">R3.3.0</small>')+
            (route?.name==='settings'?icon('list',directory,'设置分类'):route?.name==='tasks'?'':icon('list',()=>advanced('tasks'),'任务清单'))+
            icon('x',()=>dialog.close(),'关闭工坊');
        const active=route?({settings:3,gallery:1,styles:page===3?3:0}[route.name]??0):page;
        $('nav').innerHTML=nav.map((t,i)=>button(ic(t)+t,()=>switchTo(i),i===active?'accent':'',i===active?'aria-current="page"':'')).join('');
        $('#app').classList.toggle('detail',!!route);
    }
    function advanced(name,anchor){
        if(!dialog.classList.contains('mobile32')||scope!==archiveScope(context()))open(0);
        if(name==='settings'&&!anchor)return directory();
        enter(name,anchor);
    }
    function enter(name,anchor,restore,internal=false){
        close();
        if(!route)homeTop=main.scrollTop;
        else if(!restore&&(name!==route.name||anchor!==route.anchor)){
            trail.push({...route,top:scroll.scrollTop});
            if(trail.length>24)trail.shift();
        }
        const group=name==='settings'?(anchor&&sectionFor(anchor)||sectionFor('comfyBase')):null;
        for(const el of panels.children)el.classList.toggle('outside-group',!!group&&el!==group);
        if(group?.tagName==='DETAILS')group.open=true;
        const title=group?groups.find(([k])=>sectionFor(k)===group)?.[1]:null;
        const current=route={name,anchor,title:title||titles[name]};
        mount.dataset.tool=name;
        mount.dataset.group=anchor||'';
        chrome();
        if(!internal){
            changing=true;
            try{go(name);}finally{changing=false;}
        }
        scroll.scrollTop=restore?.top||0;
        $('#bar button').focus({preventScroll:true});
        host.requestAnimationFrame(()=>{
            if(current!==route)return;
            if(restore){scroll.scrollTop=restore.top;return;}
            if(!anchor)return;
            const target=field(anchor);
            for(let p=target;p&&p!==scroll;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
            if(target!==group&&target?.getBoundingClientRect().bottom>scroll.getBoundingClientRect().bottom)
                target.scrollIntoView({block:'center'});
        });
        prune();
    }
    function pop(){
        if(!route)return false;
        const prev=trail.pop();
        if(prev)enter(prev.name,prev.anchor,prev);
        else switchTo(page,homeTop);
        return true;
    }
    function leave(){
        route=null;trail=[];delete mount.dataset.tool;delete mount.dataset.group;
        for(const el of panels.children)el.classList.remove('outside-group');
    }
    dialog.addEventListener('cancel',e=>{
        if(e.target===dialog&&route&&!e.defaultPrevented){e.preventDefault();pop();}
    });
    function insertion(chat,message,step,time,background){
        const el=$('#insertion');
        if(!step||chat!==scope){
            el.replaceChildren();
            if(background&&dialog.open&&chat===scope&&!sheet.open)toast(message);
            return;
        }
        el.textContent='插入正文 '+step+'/6 · '+time+'　'+message;
    }
    function reset(){$('#insertion').replaceChildren();source=null;followLatest=true;marked.clear();brief='';selected=null;group=[];cards=[];tab=0;scanInfo=null;search='';page=0;close();thumbs.clear();}
    function open(i=page){
        if(scope!==archiveScope(context())){reset();scope=archiveScope(context());i=0;}
        dialog.classList.add('mobile32');
        if(scope)void archive.load().catch(()=>{});
        switchTo(i);
    }
    function switchTo(i,top=0){close();leave();page=i;render(top);}
    const nav=['创作','图库','档案','设置'];
    function render(top=main.scrollTop){
        const n=++epoch;
        thumbs.clear();
        chrome();
        $('footer').innerHTML='';
        main.innerHTML='<p>正在读取…</p>';
        void guard(async()=>{await [create,gallery,profiles,preferences][page](n);if(epoch===n)main.scrollTop=top;prune();})();
        progress();
    }
    function progress(){
        const running=busy()||loading;
        $('#progress').innerHTML=running?`<span>${esc(jobText||'正在准备…')}</span>`+link('取消',stop):'';
    }
    function choose(s){
        source=s;parts=passageRanges(source.visualText);marked=new Set(parts.map((_,i)=>i));
    }
    function floors(){
        const chat=context().chat,items=[];
        for(let i=chat.length-1;i>=0;i--)if(!chat[i]?.is_user&&!chat[i]?.is_system&&chat[i]?.mes)items.push(i);
        show('选择楼层','<input id="floor" type="search" inputmode="numeric" placeholder="输入楼层号"><div id="floors"></div>'+link('跟随最新回复',()=>{followLatest=true;choose(sourceAt(context()));brief='';switchTo(0);}));
        const update=()=>{
            const q=$('#floor').value.trim();
            $('#floors').innerHTML=items.filter(i=>String(i).startsWith(q)).sort((a,b)=>Number(b===Number(q)&&!!q)-Number(a===Number(q)&&!!q)).slice(0,45).map(i=>row('第 '+i+' 楼',String(chat[i].mes).slice(0,50),()=>{followLatest=false;choose(sourceAt(context(),i));brief='';switchTo(0);})).join('')||'<p>没有匹配的回复。</p>';
            prune();
        };
        $('#floor').oninput=update;update();
    }
    const engines=[
        ['classic','经典','沿用 R3.2.4 提示词和采样参数'],
        ['author','原作者增强','R1.10.5 选段、构图与人物互动，保留工作流参数'],
    ];
    function engineMenu(){
        show('绘图模式',engines.map(([id,title,desc])=>row(title,desc,()=>{
            if(busy())throw Error('请等待当前任务结束。');
            settings().avsMode=id;save();workflow();
        },'',(settings().avsMode||'author')===id?'✓':'')).join('')+
            '<p>对新建 ComfyUI 任务生效。重绘沿用原图模式。两种模式都保留工作流的采样和 LoRA 设置。</p>',workflow);
    }
    function workflow(){
        const list=settings().comfyProfiles||[];
        show('ComfyUI 工作流',row('绘图模式',engines.find(x=>x[0]===(settings().avsMode||'author'))?.[1],engineMenu)+list.map(p=>row(p.name,p.id===settings().activeComfyProfile?'当前使用':'',async()=>{
            if(busy())throw Error('当前任务完成后再切换。');
            const el=field('comfyProfileChoice');el.value=p.id;await el.onchange();close();render();
        })).join('')+row('导入与管理工作流','保留原始 ComfyUI JSON',()=>advanced('settings','comfyProfileChoice'),'设置'));
    }
    const frames=[
        ['auto','自动','按出图提示词判断，多人、并排和远景优先横图，特写和拥抱优先竖图'],
        ['portrait','竖图','适合单人和双人特写'],
        ['landscape','横图','适合多人互动和宽阔场景'],
        ['original','跟随工作流','使用导入尺寸，适合锁定参数的网关']
    ];
    const samplers=[
        ['original','跟随工作流','沿用导入的采样器，适合锁定参数的网关'],
        ['euler','Euler','日常版默认，线条较柔和'],
        ['dpmpp_2m','DPM++ 2M','轮廓更锐利，细节对比更鲜明']
    ];
    function samplerMenu(){
        show('MOSS 采样器',samplers.map(([key,label,desc])=>row(label,desc,()=>{
            if(busy())throw Error('请等待当前任务结束。');
            settings().mossSampler=key;save();close();render();
        },'',(settings().mossSampler||'original')===key?'✓':'')).join('')+
            '<p>用于新插画和随文配图。原词重画保留原图采样器。</p>');
    }
    function frameMenu(){
        show('MOSS 插画画幅',frames.map(([key,label,desc])=>row(label,desc,()=>{
            if(busy())throw Error('请等待当前任务结束。');
            settings().mossFrame=key;save();close();render();
        },'',(settings().mossFrame||'auto')===key?'✓':'')).join('')+
            '<p>用于新插画和随文配图。只交换工作流宽高，原词重画沿用历史尺寸。</p>');
    }
    function create(){
        try{
            const live=sourceAt(context(),followLatest?'latest':source?.index??'latest');
            if(source&&source.key!==live.key)brief='';
            if(!source||live.key!==source.key||source.replyRevision!==live.replyRevision)choose(live);
        }catch{source=null;}
        const title=settings().comfyWorkflow?.name||'工作流';
        const toolsMenu=()=>show('插画工具',[
            ['插画高级选项','分组、张数与快捷参数','draw'],
            ['提示词与参数','编辑草稿、人物和镜头','prompts'],
            ['画风与参考图','参考图、工作流参数与画风方案','styles']
        ].map(([label,desc,id])=>row(label,desc,()=>advanced(id))).join(''));
        main.innerHTML=`<div class="modes" role="group" aria-label="创作方式">
            ${button('剧情插画'+ic('down'),toolsMenu,'current','aria-label="剧情插画工具" aria-haspopup="dialog"')}${button('剧情漫画',()=>advanced('comic'), '')}${button('角色海报',()=>advanced('poster'),'')}
            </div><div class="line space"><h3>绘图文段</h3>${button('<span>'+esc(title)+'</span>'+ic('down'),workflow,'workflow')}</div>
            <div class="box source"><div class="line">${button((source?'第 '+source.index+' 楼':'选择楼层')+ic('down'),floors,'')}<small id="count"></small>${link('全选',()=>{marked=marked.size===parts.length?new Set():new Set(parts.map((_,i)=>i));sync();})}</div>
            ${source?parts.map((p,i)=>button(`<span class="mark">${ic('ok')}</span>${esc(p.text)}`,()=>{marked.has(i)?marked.delete(i):marked.add(i);sync();},'pick')).join(''):'<p>请先打开有 AI 回复的聊天。</p>'}</div>
            <div class="line space"><h3>画面要求 <span class="muted">（选填）</span></h3>${link(ic('设置')+'绘图设置',()=>show('绘图设置',options().slice(0,7).map(x=>x[1]()).join('')))}</div>
            ${mossLatent(settings().comfyWorkflow?.graph)!=null?'<div class="line" style="flex-wrap:wrap">'+link('MOSS 画幅 · '+(frames.find(f=>f[0]===settings().mossFrame)?.[1]||'自动')+ic('down'),frameMenu)+link('采样器 · '+(samplers.find(s=>s[0]===settings().mossSampler)?.[1]||'跟随工作流')+ic('down'),samplerMenu)+'</div>':''}
            <textarea id="brief" maxlength="800" aria-label="画面要求" placeholder="描述想要的构图、动作或光线…">${esc(brief)}</textarea>
            <div class="line">${link('角色档案 · '+(field('useArchive').checked?'已参考':'已关闭'),()=>settingPage('参考角色'))}${link('随文配图 · '+(settings().automaticDrawing?.prepare?'开':'关'),autoDraw)}</div>`;
        $('#brief').oninput=e=>brief=e.target.value;
        function sync(){
            $('#count').textContent='已选 '+marked.size+' 段';
            const all=$('.source .link');all.textContent=marked.size===parts.length?'取消全选':'全选';
            root.querySelectorAll('.pick').forEach((b,i)=>{b.classList.toggle('on',marked.has(i));b.setAttribute('aria-pressed',marked.has(i));b.querySelector('svg').style.visibility=marked.has(i)?'visible':'hidden';});
        }
        sync();
        $('footer').innerHTML=primary(ic('star')+(opts().review===false?'开始生成图片':'生成并审阅提示词'),()=>{
            if(!source||!marked.size)throw Error('请先选择正文。');
            const chosen=marked.size===parts.length?source:withPassages(source,parts.filter((_,i)=>marked.has(i)));
            return submit({...chosen},brief);
        });
    }
    async function submit(s,req,row,repeat=false,keep=false){
        if(busy()||loading)throw Error('已有任务正在进行。');
        loading=true;close();progress();
        try{await draw(s,req,row,repeat,keep);}finally{loading=false;progress();}
    }
    function redraw(row,repeat=false){
        if(field('imageLibrary').open)field('imageLibrary').close();
        if(route)open(1);
        const s=originalHistorySource(row);
        if(!s||s.index===null||row.poster)throw Error('请在原聊天、原回复中重绘剧情插画。');
        const packet=row.scenePacket;
        show(repeat?'原词重画':'重新绘制',`<small>第 ${s.index} 楼 · ${esc(row.model)} · ${repeat?'不调用视觉模型':packet?'沿用原选段和档案快照':'旧图无请求快照，将按原文与当前设置生成'}</small>`+
            (repeat?'':box('newBrief','画面要求',packetBrief(packet).scene||'',800))+check('keep','保持原种子',opts().seed)+
            primary(repeat?'开始重画':'重新生成提示词',()=>submit(s,$('#newBrief')?.value.trim()||'',row,repeat,$('#keep').checked)),()=>preview(row));
    }
    async function gallery(n){
        if(!archiveScope(context())){main.innerHTML='<p>打开聊天后可按聊天查看图库。</p>'+link('管理全部作品',()=>advanced('gallery'));return;}
        const result=await pictures.listHistory('image',0,limit,{scope:archiveScope(context()),favorite:tab===1,inserted:tab===2},true);
        if(n!==epoch)return;
        const sets=new Map();
        cards=result.rows;
        for(const c of cards){
            const id=c.seriesId||c.id;
            if(!sets.has(id))sets.set(id,[]);
            sets.get(id).push(c);
        }
        const groups=[...sets.values()];
        main.innerHTML=`<div class="line"><h1>图库</h1>${link('管理全部作品',()=>advanced('gallery'))}</div>`+choices(['全部','收藏','已插入'],tab,i=>{tab=i;limit=24;render();})+
            (groups.length?'<div class="grid">'+groups.map(g=>{
                const c=g[0];return button(`<img alt="作品缩略图"><span class="badge">${g.length} 版</span><b>${esc(c.title||c.poster?.name||'第 '+c.index+' 楼')}</b><small>${esc(c.styleName||c.model||'插画')}</small>`,async()=>preview(await pictures.getImage(c.id)),'pic');
            }).join('')+'</div>':'<p>当前聊天还没有符合条件的作品。</p>')+
            (result.more?link('加载更多',()=>{limit+=24;render();}):'');
        root.querySelectorAll('.pic img').forEach((img,i)=>thumbs.show(img,groups[i][0]));
    }
    async function preview(row){
        if(!row?.blob)throw Error('找不到原图。');
        if(!dialog.open||route||row.scope&&row.scope!==archiveScope(context()))return;
        if(!group.some(c=>c.id===row.id)){
            const related=await pictures.series(row);
            group=related.length?related:[row];
        }
        if(!dialog.open||route||row.scope&&row.scope!==archiveScope(context()))return;
        selected=row;version=Math.max(0,group.findIndex(c=>c.id===row.id));
        release();url=host.URL.createObjectURL(row.blob);
        const swap=async i=>{if(i>=0&&i<group.length)await preview(await pictures.getImage(group[i].id));};
        show((row.title||'第 '+row.index+' 楼')+' · '+(version+1)+'/'+group.length,
            `<img class="hero" src="${url}" alt="插画预览"><div class="row versions">`+
            group.map((_,i)=>button(`<img class="thumb" alt="版本 ${i+1}">`,()=>swap(i),i===version?'active':'')).join('')+
            `</div><div class="line"><small>${esc(row.model)}</small>${link(row.favorite?'取消收藏':'收藏',async()=>{await pictures.setFavorite('image',row.id,!row.favorite);row.favorite=!row.favorite;await preview(row);})}</div>`+
            pair(row.poster?button('海报管理',()=>advanced('gallery')):button('重新绘制',()=>redraw(row)),primary('插入正文',()=>{close();return insert(row);}))+
            `<div class="line">${row.poster?'':link('原词重画',()=>redraw(row,true))}${link('查看请求与差异',()=>requestInfo(row))}${link('下载',()=>downloadBlob(row.blob,'AVS-'+row.index+'.'+row.blob.type.split('/')[1]))}</div>`);
        root.querySelectorAll('.thumb').forEach((img,i)=>mini.show(img,group[i]));
        $('.versions .active')?.scrollIntoView({block:'nearest',inline:'nearest'});
        let x;$('.hero').ontouchstart=e=>x=e.touches[0].clientX;
        $('.hero').ontouchend=guard(e=>{const d=e.changedTouches[0].clientX-x;if(Math.abs(d)>44)return swap(version+(d<0?1:-1));});
    }
    function inspection(image){
        show('检查成图','<p>将缩小后的图片及相关绘图资料发送给已配置的视觉模型，可能产生 API 费用。需要支持看图的模型。</p>'+
            primary('发送并检查一次',async()=>{
                show('正在检查',link('取消检查',stop));
                try{
                    const report=await inspectArt(image);
                    if(sheet.open&&selected===image)show('成图检查','<p>'+esc(report.summary)+'</p>'+report.issues.map(i=>'<h3>'+esc(i.description)+'</h3><p>'+esc(i.suggestion)+'</p>').join(''),()=>preview(image));
                }catch(e){if(sheet.open&&selected===image)show('检查未完成','<p>'+esc(e.message)+'</p>',()=>preview(image));}
            }),()=>preview(image));
    }
    function requestInfo(row){
        const p=row.scenePacket;
        const code=(t,v)=>`<h3>${t}</h3><pre>${esc(typeof v==='string'?v:JSON.stringify(v,null,2))}</pre>`;
        show('请求与差异',(p?code('画面要求 · 首版 → 本版',((p.first?.scene??(p.first?'':packetBrief(p).scene))||'未填')+' → '+(packetBrief(p).scene||'未填'))+
            code('Token 用量',p.usage||'服务未返回')+code('视觉模型请求',p.body)+code('原始返回',p.raw):'<p>这张图没有保存视觉请求。</p>')+
            link('检查成图 · 手动发送',()=>inspection(row))+code('绘图模式',engines.find(x=>x[0]===(row.avsMode||'classic'))?.[1])+code('最终绘图词',{正向:row.plan?.base,负向:row.plan?.negative,种子:row.seed}),()=>preview(row));
    }

    function autoDraw(){
        const el=field('workAutoMode');
        show('随文自动配图',[...el.options].map(o=>row(o.textContent,el.value===o.value?'已选择':'',async()=>{
            close();el.value=o.value;await el.onchange();render();
        })).join('')+row('数量、间隔与自动插入','进入任务设置',()=>advanced('tasks','workAutoMode')));
    }
    function settingPage(q){search=q;switchTo(3);}
    function toggle(k,v){opts()[k]=v;save();close();render();}
    function options(){
        const config=opts();
        const en=field('useArchive');
        const choose=(name,values,fn)=>show(name,values.map(([t,v])=>row(t,'',()=>fn(v))).join(''));
        return [
            ['随文配图 自动插入 数量 间隔',()=>row('随文自动配图',field('workAutoMode').selectedOptions[0]?.textContent,autoDraw)],
            ['审阅 提示词',()=>sw('生成前审阅提示词','手动 ComfyUI 插画',config.review!==false,()=>toggle('review',config.review===false))],
            ['参考角色 档案',()=>sw('绘图时参考角色档案','与 AI 维护分开控制',en.checked,()=>{
                en.checked=!en.checked;settings().preferences={...settings().preferences,useArchive:en.checked};save();close();render();
            })],
            ['种子 随机 重画 重绘',()=>sw('重绘保持原种子','默认随机，每次可以单独调整',config.seed,()=>toggle('seed',!config.seed))],
            ['工作流 绘图模式 原作者增强 经典 MOSS Anima',()=>row('工作流',settings().comfyWorkflow?.name||'导入或切换',workflow)],
            ['风格 画风 画师串',()=>row('画风与参考图','管理画师串、风格和方案',()=>advanced('styles'))],
            ['上下文 楼层',()=>row('上下文楼层数',field('contextCount').value+' 楼',()=>advanced('settings','contextCount'))],
            ['世界书 角色档案 录入 CORE 维护',()=>sw('AI 自动维护','仅当前聊天 · 使用视觉模型 API',archive.enabled(),()=>{
                const change=()=>{archive.toggle();close();render();};
                if(archive.enabled())change();else show('开启本聊天自动维护？','<p>使用视觉模型 API。之后的新回复会按所选模式发送剧情和相关人物设定，包括世界书里停用的人物档案。会产生 API 费用，在本机保存结果。重启后仍有效。</p>'+primary('同意并开启',change));
            })],
            ['模式 智能 每次 批量',()=>row('维护模式',({smart:'智能维护',all:'每次回复',batch:'按楼层批量'})[config.mode||'smart'],()=>choose('维护模式',[['智能维护 · 首次出现及外貌变化','smart'],['每次回复 · 处理匹配角色','all'],['按楼层批量','batch']],v=>toggle('mode',v)))],
            ['批量间隔',()=>row('批量间隔',(config.interval||5)+' 次回复',()=>choose('批量间隔',[3,5,10,20].map(v=>[v+' 次回复',v]),v=>toggle('interval',v)))],
            ['全局 继承',()=>sw('跨聊天继承','同世界书共享基础特征与衣装库',config.inherit!==false,()=>toggle('inherit',config.inherit===false))],
            ['AI 扫楼 补档',()=>row('AI 扫楼补档','快速补档或重建历史',async()=>scanDialog(await archive.load()))],
            ['导入 导出 JSON 迁移',()=>row('迁移档案','选择外貌、衣装、造型及历史',async()=>transfer(await archive.load()))],
            ['视觉模型 API 地址 密钥',()=>row('视觉模型 API',field('visionModel').value||'地址、模型和密钥',()=>advanced('settings','visionBase'))],
            ['独立 扫楼 API 密钥',()=>row('扫楼 API',field('scanSeparate').checked?'使用独立连接':'共用视觉模型',()=>advanced('settings','scanSeparate'))],
            ['ComfyUI 生图连接 服务',()=>row('ComfyUI 连接',field('comfyBase').value,()=>advanced('settings','comfyBase'))],
            ['重试 格式',()=>row('视觉模型失败重试',field('visionRetryLimit').selectedOptions[0]?.textContent,()=>advanced('settings','visionRetryLimit'))],
            ['请求 Token 差异',()=>row('查看请求与差异','在图库打开对应作品查看',()=>switchTo(1))],
            ['本地 扫楼 补充 原档案 旧版',()=>row('原档案与本地扫楼','零 Token 检索、导出和手动补充',()=>{close();field('profilesOpen').click();})],
            ['补全 AI 推断 缺项',()=>sw('新角色缺项补全','缺少基础外貌时额外请求一次，可能计费',config.repair,()=>toggle('repair',!config.repair))],
            ['更多 高级 备份 清理 通知 密钥 预设 请求 迁移 空间 人物来源',()=>row('连接与高级设置','连接、提示词预设与存储空间',()=>advanced('settings'))]
        ];
    }
    function preferences(){
        main.innerHTML='<h1>设置</h1><input class="space" type="search" id="q" aria-label="搜索设置" placeholder="搜索开关、扫楼、API…"><div id="results"></div>';
        const update=()=>{
            search=$('#q').value;
            const terms=search.toLowerCase().trim().split(/\s+/);
            const items=options();
            $('#results').innerHTML=[['配图与重绘',0,7],['角色与世界书',7,13],['模型与请求',13,18],['其他',18,21]].map(([t,a,b])=>{
                const list=items.slice(a,b).filter(([k])=>terms.every(x=>(t+k).toLowerCase().includes(x)));
                return list.length?'<h3 class="section">'+t+'</h3>'+list.map(x=>x[1]()).join(''):'';
            }).join('')||'<p>没有匹配项。试试“种子”“维护”或“扫楼”。</p>';
            prune();
        };
        $('#q').value=search;$('#q').oninput=update;update();
    }
    function ensure(state){if(!archive.active(state))throw Error('聊天已变化，请重开档案。');}
    async function profiles(n){
        const state=await archive.load();if(n!==epoch)return;ensure(state);
        const data=globalPage?state.shared:state.people;
        main.innerHTML=`<div class="line"><h1>角色档案</h1>${link(ic('swap')+'迁移档案',()=>transfer(state))}</div>`+
            choices(['当前聊天','全局档案库'],Number(globalPage),v=>{globalPage=!!v;render();})+
            `<h2 class="space">${esc(state.world.replace(/\.png$/i,''))}</h2><p>${data.length} 位角色 · ${globalPage?'仅共享基础外貌与衣装库':'本地登记不计费，开启维护后首次出场再深度建档。'}</p>`+
            (state.failed.length?'<p>部分世界书未能读取，请检查绑定后刷新。</p>':'')+
            `<div class="line"><small id="archiveLog">${esc(archive.log)}</small>${link('刷新名单',()=>{if(archive.busy)throw Error('请先暂停任务');archive.clear();render();})}</div>`+
            data.map(p=>button(`<span class="portrait">${esc(p.name[0])}</span><span class="grow">${esc(p.name)}${p.user?' · User':''}<small>${esc((p.base||p.guess||'本地已登记').slice(0,28))}</small></span><small>${globalPage?'共享':!p.history.length&&!p.user?'待登场':archive.enabled()?'维护中':'已暂停'}</small>`+ic('go'),()=>person(state,p),'item')).join('')+
            (globalPage&&!data.length?'<p>当前世界还没有共享档案。可在迁移档案中发布。</p>':'')+
            row('AI 自动维护',archive.enabled()?'已开启':'已关闭',()=>settingPage('维护'),'设置')+
            row('AI 扫楼补档',archive.busy?'处理中 · 点击查看':'快速补档或重建历史',()=>scanDialog(state),'scan')+
            row('原档案与本地扫楼','查阅旧角色、衣装和手动补充',()=>field('profilesOpen').click(),'book');
    }
    function details72(state,p){
        ensure(state);
        const values=dossier(p);
        const labels=['基本资料','五官与妆发','体貌','衣装','饰品','最近画面'];
        show(p.name+' · 视觉档案','<p>只记录有依据的项目，空项保留。锁定的基础外貌优先于 AI 记录。</p>'+
            Object.values(dossierGroups).map((fields,i)=>'<details><summary>'+labels[i]+' · '+fields.filter(k=>values[k]).length+'/'+fields.length+'</summary>'+
                fields.map(k=>'<h3>'+k+'</h3><p>'+esc(values[k]||'待补充')+'</p>').join('')+'</details>').join('')+
            row('AI 深化本角色','选择楼层范围后发送给扫楼 API',()=>{
                scanInfo={names:[p.name],from:0,to:state.chat.length-1,deepen:true};
                scanDialog(state);
            }),()=>person(state,p));
    }
    function person(state,p){
        ensure(state);
        if(globalPage)return show(p.name,`<pre>${esc(p.base||p.guess||'未补全')}</pre><h3>衣装库</h3><p>${esc(p.outfits.join('、')||'暂无')}</p>`+link('迁移至当前聊天',()=>transfer(state)));
        const back=()=>person(state,p);
        show(p.name+(p.user?' · User':''),`<small>${esc(p.aliases.join('、')||'已登记')} · ${p.history.length} 条本地快照</small>`+
            box('base','基础外貌',p.base)+check('lock','锁定基础外貌',p.locked)+box('guess','AI 推断 · 明确剧情优先',p.guess,500)+box('outfit','当前衣装',p.current,500)+
            row('72 项视觉档案',Object.keys(dossier(p)).length+' 项已记录 · 查看或 AI 深化',()=>details72(state,p))+
            row('查看世界书依据','只读，不改变世界书',()=>show('原始设定',`<pre>${esc(extract(p)||'暂无明确外貌描述')}</pre>`,back))+
            row('衣装库',p.outfits.length+' 套',()=>show('衣装库',p.outfits.map(t=>row(t,'设为当前造型 · 沿用已记录妆发与配饰',async()=>{ensure(state);p.current=t;p.manualAt=state.chat.length-1;await archive.persist(state);back();})).join('')||'<p>暂无衣装</p>',back))+
            row('历史快照','本聊天与迁入记录分开显示',()=>show('历史快照',`<pre>${esc([...p.history].reverse().map(x=>'第 '+x.floor+' 楼 · '+x.appearance+' '+x.outfit).join('\n')||'暂无')}</pre><h3>迁入历史 · 仅供查阅</h3><pre>${esc(p.past.map(x=>x.floor+' · '+x.appearance+' '+x.outfit).join('\n')||'暂无')}</pre>`,back))+
            primary('保存档案',async()=>{
                ensure(state);if(archive.busy)throw Error('请先暂停档案任务。');
                p.base=$('#base').value.trim();p.locked=$('#lock').checked;p.guess=$('#guess').value.trim();p.current=$('#outfit').value.trim();
                if(p.current&&!p.outfits.includes(p.current))p.outfits.push(p.current);
                p.manualAt=state.chat.length-1;
                await archive.persist(state,opts().inherit!==false);close();render();toast('已保存至本机');
            }));
    }
    function transfer(state){
        ensure(state);
        const parts=()=>Object.fromEntries(['base','outfits','current','history'].map(k=>[k,$('#part-'+k).checked]));
        const apply=async data=>{
            ensure(state);if(archive.busy)throw Error('请先暂停档案任务。');
            const count=mergePeople(state,data,parts());await archive.persist(state);globalPage=false;close();render();toast('匹配 '+count+' 位角色，保留原有资料');
        };
        show('迁移档案','<p>按姓名匹配，保留目标已有字段。迁入的历史不会套用到新楼层。</p>'+
            check('part-base','基础外貌及锁定状态',true)+check('part-outfits','衣装库',true)+check('part-current','最新造型',true)+check('part-history','历史快照 · 仅供查阅',false)+
            pair(button('导出 JSON',()=>{ensure(state);downloadBlob(new Blob([JSON.stringify(exportPeople(state,parts()),null,2)],{type:'application/json'}),'AVS-3.3.json');}),button('导入 JSON',()=>$('#file').click()))+
            '<input type="file" accept=".json,application/json" hidden id="file">'+
            row('共享到全局档案库','保存当前基础外貌和衣装库',async()=>{ensure(state);await archive.persist(state,true);close();render();toast('已共享');},'book')+
            row('从全局档案库继承','补充当前聊天中缺少的基础资料',()=>apply({format:'AVS-3.2',people:state.shared}),'swap'));
        $('#file').onchange=guard(async e=>{
            const file=e.target.files[0];if(!file)return;
            if(file.size>20000000)throw Error('文件超过 20 MB。');
            await apply(JSON.parse(await file.text()));
        });
    }
    function scanDialog(state){
        ensure(state);
        if(archive.busy)return show('AI 档案任务',`<p id="scanLog">${esc(archive.log)}</p>`+primary('暂停',()=>{archive.stop();close();render();}));
        const info=scanInfo??{from:0,to:state.chat.length-1,names:state.people.map(p=>p.name),full:false};
        let label;
        try{const r=scan();label=(r.separate?'独立':'共用视觉模型')+' · '+new URL(r.url).host+' · '+r.model;}catch{label='请先配置连接';}
        show('AI 扫楼补档',row('扫楼 API',label,()=>settingPage('扫楼 API'),'设置')+
            `<label class="field">模式<select id="depth"><option value="quick">快速补档 · 首次和近期特征</option><option value="full" ${info.full?'selected':''}>完整历史 · 按楼层分析变更</option><option value="deepen" ${info.deepen?'selected':''}>深化 · 重新检查 72 项</option></select></label>
            <div class="pair"><label class="field">从第几楼<input type="number" id="from" value="${info.from}"></label><label class="field">到第几楼<input type="number" id="to" value="${info.to}"></label></div>`+
            `<div class="line"><h3>选择角色</h3>${link('全选 / 清空',()=>{const els=[...root.querySelectorAll('#names input')],v=!els.every(x=>x.checked);els.forEach(x=>x.checked=v);})}</div>`+
            `<div id="names">${state.people.map((p,i)=>check('p'+i,esc(p.name),info.names.includes(p.name))).join('')}</div><p>将向上述服务发送匹配的剧情片段与角色外貌设定（含停用的人物条目），可能分批计费。已完成的批次会自动复用。</p>`+
            primary(scanInfo?'继续扫楼':'确认并开始扫楼',async()=>{
                ensure(state);
                scanInfo={from:$('#from').valueAsNumber,to:$('#to').valueAsNumber,full:$('#depth').value==='full',deepen:$('#depth').value==='deepen',names:state.people.filter((p,i)=>$('#p'+i).checked).map(p=>p.name)};
                show('AI 扫楼','<p id="scanLog">准备中…</p>'+primary('暂停',()=>archive.stop()));
                try{await archive.analyze(scanInfo);scanInfo=null;if($('#scanLog'))close();render();toast(archive.log);}
                catch(e){if($('#scanLog'))close();render();toast(e.name==='AbortError'?'已暂停，重新打开可继续':e.message);}
            }));
    }
    function onClose(){leave();close();thumbs.clear();epoch++;selected=null;group=[];actions.clear();}
    dialog.addEventListener('close',onClose);
    const update=()=>{archive.clear();if(dialog.open){reset();open(0);}else{reset();if(archiveScope(context()))void archive.load().catch(()=>{});}};
    const ctx=context(),event=ctx.eventTypes?.CHAT_CHANGED;
    if(event)ctx.eventSource?.on?.(event,update);
    return {open,advanced,redraw,pop,insertion,navigate(name,anchor){if(route&&!changing&&route.name!==name)enter(name,anchor,null,true);},completed(row){if(dialog.open&&!route){group=[];void guard(()=>preview(row))();}},
        stage(t){jobText=t;if(dialog.open)progress();},
        archiveStatus(t){for(const el of root.querySelectorAll('#archiveLog,#scanLog'))el.textContent=t;},
        dispose(){if(event)ctx.eventSource?.off?.(event,update);onClose();clearTimeout(toastTimer);mount.remove();}};

}
