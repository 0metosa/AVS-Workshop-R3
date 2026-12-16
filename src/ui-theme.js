import {installPanelLinks} from './daily/panel-links.js';
export function installAvsTheme(host){
 const key='__AVS_UI_THEME__'
 if(host[key]?.fast21)return host[key]
 host[key]?.destroy?.()
 const reduced=()=>true, links=installPanelLinks(host,reduced)
 const api={version:2,edition:21,fast21:true,links,reduced,mount(){},get:()=>'default',set:()=>'default',destroy(){links.destroy();if(host[key]===api)delete host[key]}}
 host[key]=api
 return api
}