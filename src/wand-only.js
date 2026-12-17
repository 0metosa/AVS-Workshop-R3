// Legacy Tavern Helper scripts rebuild their own quick replies on each chat change.
const labels=new Set(['AVS状态','AVS自检','AVS配置API','AVS角色审查录入','AVS指定楼层扫描',
    'AVS重建视觉状态','AVS停止录入']);
const buttons='.qr--button,#tt-custom-qr-strip button,#tt-custom-qr-strip .menu_button,[id^="script_container_"] .menu_button';
export function wandOnly(doc){
    const style=doc.createElement('style');
    style.textContent='#avs-mascot-v4-root .pet,#avs-v4-floating-inspector .avs4l-ball,[data-avs-legacy-hidden],.qr--buttons:has(>[data-avs-legacy-hidden]):not(:has(>:not([data-avs-legacy-hidden]))){display:none!important}';
    doc.head.append(style);
    function update(button){
        const label=button.querySelector('.qr--button-label')??button;
        button.toggleAttribute('data-avs-legacy-hidden',labels.has(label.textContent.replace(/\s/g,'')));
    }
    function scan(el){
        if(el.matches(buttons))update(el);
        el.querySelectorAll(buttons).forEach(update);
    }
    scan(doc.documentElement);
    const observer=new MutationObserver(records=>{
        for(const r of records){
            const target=r.target.nodeType===1?r.target:r.target.parentElement;
            if(!target||target.closest('#chat,dialog'))continue;
            const parent=target.closest(buttons);
            if(parent)update(parent);
            else for(const node of r.addedNodes)if(node.nodeType===1&&!node.matches('#chat,dialog,.mes'))scan(node);
        }
    });
    observer.observe(doc.documentElement,{childList:true,subtree:true,characterData:true});
    return ()=>{observer.disconnect();style.remove();doc.querySelectorAll('[data-avs-legacy-hidden]').forEach(b=>b.removeAttribute('data-avs-legacy-hidden'));};
}
