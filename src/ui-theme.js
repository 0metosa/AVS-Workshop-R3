import {installPanelLinks} from './daily/panel-links.js';
import {academySets,avsPaletteCss,academyCss} from './daily/academy.js';
// One preference for the archive UI, native workshop and detached AVS dialogs.
export const AVS_THEME_KEY='avs-ui-theme-v1';
export const AVS_THEME_MODES=Object.freeze(Object.fromEntries(Object.entries(academySets).map(([k,v])=>[k,v[0]])));
export const normalizeAvsTheme=value=>typeof value==='string'&&Object.hasOwn(AVS_THEME_MODES,value)?value:'default';

const themeRoots=[
    '#avs-illustration-studio','#avs-mascot-v4-root','#avs-v4-api-modal','#avs-v4-floating-inspector',
    '#avs-v4-range-scan-modal','#avs-v4-choice-picker','#avs-reply-reading-view','#avs-v4-startup-hint',
    '.studio-prompt-review','.studio-library-window','.avs-academy-confirm','.avs-academy-toast','.avs-inline-popup','dialog.avs-q-modal'
];
// Higher specificity is needed for the legacy archive's important color rules.
const themeScope=':is('+themeRoots.map(s=>s.startsWith('dialog')?'dialog.avs-q-modal.avs-q-modal.avs-q-modal':s+s+s).join(',')+')';
const selectedTheme='html[data-avs-theme] ';
const surface=selectedTheme+themeScope;
const rule=(suffix,body)=>surface+suffix+'{'+body+'}\n';
export const AVS_THEME_CSS=`
@layer avsSchool9,avsWindow8;
${avsPaletteCss()}
${rule('',`color-scheme:var(--avs-theme-scheme)!important;color:var(--avs-theme-text)!important;
 --academy-ink:var(--avs-theme-text)!important;--academy-muted:var(--avs-theme-muted)!important;
 --academy-blue:var(--avs-theme-accent)!important;--academy-highlight:var(--avs-theme-accent)!important;
 --academy-edge:var(--avs-theme-line)!important;--academy-paper:var(--avs-theme-page)!important;
 --academy-wash:var(--avs-theme-soft)!important;--academy-raised:var(--avs-theme-raised)!important;
 --academy-selected:var(--avs-theme-selected)!important;--academy-shadow:var(--avs-theme-shadow)!important;
 --academy-heading:var(--avs-theme-surface)!important;--academy-action:var(--avs-theme-primary)!important;
 --academy-green:var(--avs-theme-success)!important;--academy-amber:var(--avs-theme-gold)!important;--academy-error:var(--avs-theme-red)!important;
 --sky-ink:var(--avs-theme-text)!important;--sky-muted:var(--avs-theme-muted)!important;--sky-blue:var(--avs-theme-accent)!important;
 --sky-pink:var(--avs-theme-pink)!important;--sky-purple:var(--avs-theme-purple)!important;--sky-gold:var(--avs-theme-gold)!important;--sky-red:var(--avs-theme-red)!important;
 --SmartThemeBodyColor:var(--avs-theme-text);--SmartThemeBlurTintColor:var(--avs-theme-surface);
 --bg:var(--avs-theme-surface)!important;--fg:var(--avs-theme-text)!important;--sub:var(--avs-theme-muted)!important;--line:var(--avs-theme-line)!important;--soft:var(--avs-theme-soft)!important;`)}
${rule(':is(dialog,.avs-academy-confirm,.avs-academy-toast,.studio-prompt-review,.avs-inline-popup)', 'background:var(--avs-theme-surface)!important;border-color:var(--avs-theme-line)!important;box-shadow:var(--avs-theme-shadow)!important;')}
${rule(' :is(.dialog,.avs4l-panel,section[role="dialog"],.studio-library-window,.avs-task-notice,.v402-outfit)', 'background:var(--avs-theme-surface)!important;color:var(--avs-theme-text)!important;border-color:var(--avs-theme-line)!important;box-shadow:var(--avs-theme-shadow)!important;')}
${rule(' :is(.body,.studio-scroll,.avs4l-scroll)', 'background:var(--avs-theme-page)!important;color:var(--avs-theme-text)!important;scrollbar-color:var(--avs-theme-line) transparent;')}
${rule(' :is(header,footer,.head,.studio-nav,.studio-subnav,.avs-academy-heading,.avs-academy-actions,.avs4l-head)', 'background:var(--avs-theme-surface)!important;color:var(--avs-theme-text)!important;border-color:var(--avs-theme-line)!important;')}
${rule(' .head::before', 'background:var(--avs-theme-soft)!important;border-color:var(--avs-theme-line)!important;')}
${rule(' :is(h2,h3,h4,h5,strong,b,label,legend,summary,dt,dd,.key,.content,.v58-prose,.v58-asset-title,.v58-asset-val,.studio-brand-caption,.avs4l-fact-value)', 'color:var(--avs-theme-text)!important;')}
${rule(' :is(p,small,.muted,.studio-note,.v58-caption,.v58-asset-key,.avs-prose-role,.avs4l-fact-key)', 'color:var(--avs-theme-muted)!important;')}
${rule(' :is(fieldset,.studio-card,.studio-group,.studio-prompt-view,.studio-output,.studio-preparation,.v58-fact,.v58-asset,.v58-asset-row,.v58-item,.row,.info,pre,details,.avs4l-card,.avs4l-fact-row)', 'background:var(--avs-theme-surface)!important;color:var(--avs-theme-text)!important;border-color:var(--avs-theme-line)!important;')}
${rule(' :is(.studio-setup-actions,.studio-reference-entry,.studio-reference-help,.studio-reference-entries,.studio-metadata,.avs-ensemble-heading,.v402-history-hub,.avs-entity-design,.studio-contextbar)', 'background:var(--avs-theme-soft)!important;color:var(--avs-theme-text)!important;border-color:var(--avs-theme-line)!important;')}
${rule(' :is(button,select,input,textarea)', 'color:var(--avs-theme-text)!important;background:var(--avs-theme-input)!important;border-color:var(--avs-theme-line)!important;accent-color:var(--avs-theme-accent);')}
${rule(' :is(option,optgroup)', 'color:var(--avs-theme-text)!important;background:var(--avs-theme-input)!important;')}
${rule(' :is(input,textarea)::placeholder', 'color:var(--avs-theme-muted)!important;opacity:.8;')}
${rule(' :is(a,svg.avs4-icon,.avs-reading-arrow,.avs-task-glyph)', 'color:var(--avs-theme-accent)!important;')}
${rule(' :is(.eight,.v402-history-hub,.studio-generation-nav)', 'background:var(--avs-theme-soft)!important;border-color:var(--avs-theme-line)!important;box-shadow:none!important;')}
${rule(' :is(.eight>button,.studio-nav button,.studio-subnav button,.studio-generation-nav button)', 'background:transparent!important;box-shadow:none!important;')}
${rule(' :is(button[aria-pressed="true"],button[aria-current],details[open]>summary,.studio-passage-list button[aria-selected="true"])', 'background:var(--avs-theme-selected)!important;color:var(--avs-theme-accent)!important;border-color:var(--avs-theme-accent)!important;')}
${rule(' :is(.studio-primary,.avs-y-deepen,.avs-q-generate,.avs4l-primary,[data-avs-emphasis="primary"],.q-actions>button:last-child,.t-actions>button:last-child)', 'background:var(--avs-theme-primary)!important;color:var(--avs-theme-on-primary)!important;border-color:var(--avs-theme-primary)!important;')}
${rule(' :is(.studio-primary,.avs-y-deepen,.avs-q-generate,.avs4l-primary,[data-avs-emphasis="primary"]) :is(span,strong,svg)', 'color:inherit!important;')}
${rule(' :is(.danger,.avs-q-delete,[data-avs-emphasis="danger"],[data-level="error"],.studio-review-error,[data-error="true"])', 'color:var(--avs-theme-red)!important;background:var(--avs-theme-error-bg)!important;')}
${rule(' :is([data-level="warning"],.v402-quality-warning,.v58-design-pending,.studio-artist-requirement,[data-field="creationReadiness"])', 'color:var(--avs-theme-gold)!important;background:var(--avs-theme-warning-bg)!important;')}
${rule(' [data-level="success"]', 'color:var(--avs-theme-success)!important;background:var(--avs-theme-success-bg)!important;')}
${rule(' .studio-brand-mark', 'background:linear-gradient(140deg,#168fcb,#35bbef)!important;color:#fff!important;')}
${rule(' .studio-brand-mark svg', 'color:#fff!important;')}
${rule(' .pet :is(.gear,img)', 'background:var(--avs-theme-surface)!important;color:var(--avs-theme-accent)!important;border-color:var(--avs-theme-line)!important;')}
${rule(' .pet .bubble', 'background:var(--avs-theme-pink)!important;color:var(--avs-theme-page)!important;')}
${rule(' :is(button,summary,input,textarea,select):focus-visible', 'outline-color:var(--avs-theme-accent)!important;')}
${rule(':is(dialog)::backdrop', 'background:var(--avs-theme-backdrop)!important;')}
${rule(' :is(dialog,.dialog)::backdrop', 'background:var(--avs-theme-backdrop)!important;')}
@media(hover:hover){${rule(' :is(button,summary,.row):not(:disabled):hover', 'background:var(--avs-theme-selected)!important;color:var(--avs-theme-accent)!important;')}}
${themeScope} .avs-theme-settings{display:block;min-width:0;margin:0 0 12px;padding:12px 0;border:0;border-bottom:1px solid var(--avs-theme-line,#dfedf7);font:400 12px/1.75 "AVS UI Sans",system-ui,sans-serif;color:inherit;}
${themeScope} .avs-theme-settings legend{padding:0;margin:0 0 8px;font:inherit;color:inherit;}
${themeScope} .avs-theme-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;}
${themeScope} .avs-theme-options button{display:flex;align-items:center;justify-content:center;gap:5px;min-width:0;min-height:40px;margin:0;padding:7px 5px;border:1px solid var(--avs-theme-line,#c7e3f4)!important;border-radius:5px;background:var(--avs-theme-surface,#fff)!important;color:var(--avs-theme-text,#355e7a)!important;font:400 11.5px/1.5 "AVS UI Sans",system-ui,sans-serif!important;cursor:pointer;touch-action:manipulation;transition:background-color .15s,transform .15s;}
${themeScope} .avs-theme-options button[aria-pressed="true"]{background:var(--avs-theme-selected,#e4f5ff)!important;color:var(--avs-theme-accent,#087fbd)!important;border-color:var(--avs-theme-accent,#35ade2)!important;box-shadow:inset 0 -2px 0 var(--avs-theme-accent,#35ade2);}
${themeScope} .avs-theme-options svg{width:16px;height:16px;flex:none;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;}
${themeScope} .avs-theme-options button:active{transform:translateY(1px);}
${themeScope} .avs-theme-options button:focus-visible{outline:2px solid var(--avs-theme-accent,#35ade2);outline-offset:2px;}
${themeScope} .avs-theme-settings p{margin:7px 0 0!important;color:var(--avs-theme-muted,#657e95)!important;font:400 10.5px/1.75 "AVS UI Sans",system-ui,sans-serif!important;}
@media(prefers-reduced-motion:reduce){${themeScope} .avs-theme-options button{transition:none!important;transform:none!important;}}
${academyCss}
`;

export function installAvsTheme(host){
    const slot='__AVS_UI_THEME__';if(host[slot]?.version===2&&host[slot]?.edition===21)return host[slot];
    if([1,2].includes(host[slot]?.version))host[slot].destroy?.();
    const {document}=host,root=document.documentElement;
    const context=()=>{try{return host.SillyTavern?.getContext?.();}catch{return undefined;}};
    let stored;try{stored=host.localStorage.getItem(AVS_THEME_KEY);}catch{}
    let mode=normalizeAvsTheme(stored??context()?.extensionSettings?.avsUiTheme),persisted=true;
    const style=document.createElement('style');style.id='avs-shared-ui-theme';style.textContent=AVS_THEME_CSS;document.head.append(style);
    const motionKey='avs-ui-motion-v1';
    let quiet=false,kept=true;
    try{quiet=host.localStorage.getItem(motionKey)==='reduce';}catch{}
    const reduced=()=>quiet||!!host.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const text=()=> (persisted?'同步主题':'仅此页')+' · '+AVS_THEME_MODES[mode]+(kept?'':' · 动效偏好未保存');
    function update(){
        const motion=quiet?'reduce':'system';
        if(root.dataset.avsMotion!==motion)root.dataset.avsMotion=motion;
        for(const box of document.querySelectorAll('[data-avs-reduce]'))box.checked=quiet;
        if(root.dataset.avsTheme!==mode)root.dataset.avsTheme=mode;
        for(const button of document.querySelectorAll('[data-avs-theme-choice]')){const active=String(button.dataset.avsThemeChoice===mode);if(button.getAttribute('aria-pressed')!==active)button.setAttribute('aria-pressed',active);}
        for(const node of document.querySelectorAll('[data-avs-theme-status]'))if(node.textContent!==text())node.textContent=text();
    }
    function set(value){
        if(!Object.hasOwn(AVS_THEME_MODES,value))throw Error('请选择列表内的系统主题。');
        mode=value;persisted=false;
        try{host.localStorage.setItem(AVS_THEME_KEY,mode);persisted=true;}catch{}
        try{const ctx=context();if(ctx?.extensionSettings){ctx.extensionSettings.avsUiTheme=mode;ctx.saveSettingsDebounced?.();persisted=true;}}catch{}
        update();host.dispatchEvent(new host.CustomEvent('avs-theme-changed',{detail:{mode}}));return mode;
    }
    function mount(container){
        if(!container)return;const existing=container.querySelector('[data-avs-theme-settings]');
        if(existing?.dataset.avsThemeSettings==='21')return existing;
        existing?.remove();
        const card=document.createElement('fieldset');card.className='avs-theme-settings';card.dataset.avsThemeSettings='21';
        const title=document.createElement('legend');title.textContent='系统主题';const row=document.createElement('div');row.className='avs-theme-options';row.setAttribute('role','group');row.setAttribute('aria-label','AVS 系统主题');
        for(const [value,name] of Object.entries(AVS_THEME_MODES)){
            const button=document.createElement('button');button.type='button';button.dataset.avsThemeChoice=value;
            button.textContent=name;button.setAttribute('aria-pressed',String(value===mode));
            button.title=(value==='millennium'?'千年科学学园':name)+' · '+academySets[value][1];
            button.addEventListener('click',()=>{if(mode!==value)set(value);});
            row.append(button);
        }
        const line=document.createElement('div');line.className='avs-theme-line';
        const status=document.createElement('p');status.dataset.avsThemeStatus='';status.setAttribute('role','status');status.textContent=text();
        const label=document.createElement('label');label.dataset.schoolControl='';
        const box=document.createElement('input');box.type='checkbox';box.dataset.avsReduce='';box.checked=quiet;
        box.addEventListener('change',()=>{quiet=box.checked;kept=true;try{host.localStorage.setItem(motionKey,quiet?'reduce':'system');}catch{kept=false;}update();});
        label.title='关闭后跟随系统的动画设置';label.append(box,document.createTextNode('减少动效'));
        line.append(status,label);card.append(title,row,line);container.prepend(card);return card;
    }
    // The legacy scan/picker cards have inline important colors. Preserve their
    // exact default values as variable fallbacks rather than editing Core logic.
    const cards='#avs-v4-range-scan-modal>:first-child,#avs-v4-choice-picker>:first-child';
    function patchCards(){for(const card of document.querySelectorAll(cards))for(const [name,variable]of [['background','--avs-theme-surface'],['color','--avs-theme-text'],['border-color','--avs-theme-line']]){const old=card.style.getPropertyValue(name);if(old&&!old.includes(variable))card.style.setProperty(name,'var('+variable+','+old+')','important');}}
    const observer=new host.MutationObserver(records=>{if(records.some(r=>r.type==='childList'||r.target.matches?.(cards)))patchCards();});observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['style']});
    const onStorage=event=>{if(event.key===motionKey||event.key===null){quiet=event.newValue==='reduce';kept=true;update();}if(event.key!==AVS_THEME_KEY&&event.key!==null)return;mode=normalizeAvsTheme(event.newValue);persisted=true;update();};host.addEventListener('storage',onStorage);
    const links=installPanelLinks(host,reduced);
    const api={links,version:2,edition:21,reduced,get:()=>mode,set,mount,destroy(){links.destroy();observer.disconnect();host.removeEventListener('storage',onStorage);style.remove();delete root.dataset.avsTheme;delete root.dataset.avsMotion;if(host[slot]===api)delete host[slot];}};
    host[slot]=api;update();patchCards();return api;
}
