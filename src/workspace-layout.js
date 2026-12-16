import {studioIconUrl} from './studio-icons.js';

const actions={make:'play',reviewGroups:'play',recoverGroups:'refresh',comicPlan:'comic',comicGenerate:'play',comicExport:'download',portraitAnalyze:'analyze',portraitRecompile:'refresh',posterMake:'play',drawDraft:'play',save:'save',setupBack:'back',styleBack:'check'};

/** One real button per action; controllers keep their listeners, guards and state. */
export function createWorkspaceLayout({host,field,page,busy,portraitAction}){
    let mounted=false,observer,lastPortraitAction='portraitAnalyze';
    const slots=new Map();
    function hidden(node,value){if(node.hidden!==value)node.hidden=value;}
    function refresh(){
        if(!mounted)return;
        const current=page(),show=new Set();let primary;
        if(current==='draw'){
            const grouped=!field('groupBox').hidden&&field('groupBox').dataset.single!=='true';
            if(grouped&&!field('reviewGroups').hidden){primary='reviewGroups';show.add(primary);}
            if(grouped&&!field('recoverGroups').hidden){primary='recoverGroups';show.add(primary);}
            if(!primary){primary='make';show.add(primary);}
        }
        else if(current==='comic'){
            const planned=!field('comicEditor').hidden;
            show.add('comicPlan');primary='comicPlan';
            if(planned){primary=field('comicGenerate').hidden&&!field('comicExport').disabled?'comicExport':'comicGenerate';show.add(primary);}
        }else if(current==='poster'){
            if(!busy())lastPortraitAction=portraitAction();
            primary=lastPortraitAction;show.add(primary);
            if(primary!=='portraitAnalyze')show.add('portraitAnalyze');
        }else if(current==='prompts'){primary='drawDraft';show.add(primary);}
        else if(current==='settings'){primary='save';show.add('save');show.add('setupBack');}
        else if(current==='styles'){primary='styleBack';show.add(primary);}
        for(const [name,slot]of slots){hidden(slot,!show.has(name));field(name).classList.toggle('studio-primary',name===primary);slot.dataset.primary=String(name===primary);}
        const dock=field('actionDock');dock.dataset.activePage=current;
        dock.dataset.single=String(show.size===1);
        const plan=field('comicPlan'),planLabel=!field('comicEditor').hidden?'重新分镜':'生成分镜草稿';if(plan.textContent!==planLabel)plan.textContent=planLabel;
        const analyze=field('portraitAnalyze'),analyzeLabel=field('portraitManual').checked?'审阅手动提示词':primary==='portraitAnalyze'?'编写提示词并审阅':'重新编写并审阅';if(analyze.textContent!==analyzeLabel)analyze.textContent=analyzeLabel;
        const footer=dock.parentElement;
        const hasOther=!field('cancel').hidden||!field('retryDrawing').hidden||!field('progressBox').hidden||!!field('status').textContent;
        footer.classList.toggle('studio-footer-empty',show.size===0&&!hasOther);
    }
    function mount(){
        if(mounted)return;mounted=true;
        const dock=field('actionDock');
        for(const [name,icon]of Object.entries(actions)){
            const button=field(name),slot=host.document.createElement('div');
            slot.className='studio-dock-slot';slot.dataset.studioAction=name;
            button.style.setProperty('--studio-action-icon',studioIconUrl(icon));
            slot.append(button);dock.append(slot);slots.set(name,slot);
        }
        if(host.MutationObserver){
            observer=new host.MutationObserver(refresh);
            for(const name of [...Object.keys(actions),'groupBox','comicEditor','portraitPreview','progressBox','cancel','retryDrawing'])observer.observe(field(name),{attributes:true,attributeFilter:['hidden','disabled']});
            observer.observe(field('portraitAnalysisStatus'),{childList:true});observer.observe(field('status'),{childList:true});
        }
        refresh();
    }
    return {mount,refresh,dispose(){observer?.disconnect();slots.clear();mounted=false;}};
}
