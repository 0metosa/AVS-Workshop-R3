import {installStudio} from './src/studio.js?v=3.1.6a';
const key='__AVS_ILLUSTRATION_STUDIO__';
if(window[key]?.kind==='extension' && !window[key].androidR3){
    window.toastr?.warning('请停用原版视觉工坊后重新启动酒馆。','AVS R3');
}else{
    installStudio(window, window, 'extension');
    window.addEventListener('pagehide', event=>{
        if (!event.persisted && window[key]?.androidR3) window[key].dispose();
    });
}
