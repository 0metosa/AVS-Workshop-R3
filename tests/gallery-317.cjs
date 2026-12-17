const {chromium}=require('playwright-core'),fs=require('fs')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
const p=await browser.newPage({viewport:{width:390,height:820},isMobile:true,hasTouch:true})
p.on('pageerror',e=>process.exitCode=1);p.on('pageerror',e=>console.log('ERROR',e.message,e.stack.slice(0,240)))
await p.route('**/*',r=>r.request().url()==='https://test.local/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="extensionsMenu"></div><div id="chat"></div><textarea id="send_textarea"></textarea><iframe hidden></iframe><iframe hidden></iframe>'}):r.abort())
await p.goto('https://test.local/')
await p.evaluate(()=>{
 let hook
 const ctx={extensionSettings:{},chat:Array.from({length:1491},(_,i)=>({mes:'第'+i+'楼 客厅里亮起了灯。',name:'测试角色',extra:{},swipe_info:[{}]})),chatId:'test',characterId:0,characters:[{name:'abc',avatar:'test.png'}],saveSettingsDebounced(){},eventTypes:{},eventSource:{on(){},off(){}},
  getRequestHeaders:()=>({}),messageFormatter:{stage:{},addHook:f=>hook=f},
  messageFormatting:(s,n,b,u,id)=>hook('<p>'+s+'</p>',{messageId:id}),
  updateMessageBlock(){window.refreshes++},saveChat:()=>new Promise(resolve=>window.finishSave=resolve)}
  ctx.chat[1466].mes=Array.from({length:24},(_,i)=>'第'+(i+1)+'段 测试正文。').join('<br>');
 window.ctx=ctx;window.hookRender=i=>hook(ctx.chat[i].mes,{messageId:i});
 ctx.chatMetadata={};
 let header={extensions:{}};
 ctx.saveChat=()=>{throw Error('unexpected full write')};
 window.__TAURITAVERN__={api:{chat:{current:{handle:()=>({ref:{kind:'character',fileName:'test'},metadata:{
  get:async()=>{throw Error("读取配图索引超时")},
  setExtension:({namespace,value})=>new Promise(resolve=>window.finishSave=()=>{header.extensions[namespace]=structuredClone(value);resolve()})
 }})}}}};
 window.SillyTavern={getContext:()=>ctx}
 window.refreshes=0
 window.fetch=async (url,opts)=>{
   if(url==='/api/images/upload')return Response.json({path:'/user/images/AVS/'+JSON.parse(opts.body).filename+'.png'})
   if(url==='/api/chats/get')return Response.json([{chat_metadata:{}},...ctx.chat])
   throw Error(url)
 }
})
const root='./',manifest=require('../manifest.json')
await p.route('https://test.local/ext/**',r=>{
 const f=root+new URL(r.request().url()).pathname.slice(5)
 if(f.endsWith('src/studio.js'))return r.fulfill({body:fs.readFileSync(f,'utf8').replace('const pictures = pictureLibrary','const pictures = window.lib=pictureLibrary').replace('void run(signal=>illustrate(signal,{source:selected,brief}));','window.freshTest={selected,brief};'),contentType:'text/javascript'})
 return r.fulfill({path:f,contentType:f.endsWith('.css')?'text/css':'text/javascript'})
})
await p.evaluate(async()=>{
 const {sourceAt}=await import('/ext/src/scene.js')
 ctx.chat[1490].mes='白色灯塔亮起。\n橘猫站在船上。'
 const source=sourceAt(ctx,1490)
 const can=document.createElement('canvas');can.width=512;can.height=768;
 const c=can.getContext('2d'), pixels=c.createImageData(512,768)
 for(let i=0;i<pixels.data.length;i++)pixels.data[i]=i%4===3?255:Math.random()*255
 c.putImageData(pixels,0,0)
 const blob=await new Promise(r=>can.toBlob(r))
 await new Promise((ok,bad)=>{
 const req=indexedDB.open('avs-illustration-studio',6)
 req.onupgradeneeded=()=>{
 const g=req.result.createObjectStore('gallery',{keyPath:'id'})
 g.createIndex('byDate','date')
 for(let i=0;i<52;i++)g.add({id:'pic'+i,blob,scope:JSON.stringify([null,0,'test']),date:i+1,index:1490,text:source.text,source:source.key,plan:{base:'OLD_PROMPT',characters:[]},title:'old'+i})
 }
 req.onsuccess=()=>{req.result.close();ok()};req.onerror=bad
 })
})
await p.addStyleTag({url:'/ext/'+manifest.css})
await p.evaluate(f=>import('/ext/'+f).then(()=>true),manifest.js)
await p.evaluate(()=>{const wrap=document.createElement('div');wrap.id='script_container_1';wrap.className='qr--buttons';document.body.append(wrap);
for(const label of ['AVS 状态','AVS 自检','AVS 配置API','AVS 角色审查录入','AVS 指定楼层扫描','AVS 重建视觉状态','AVS 停止录入','重新处理变量','重新读取初始变量','重试额外模型解析']){const b=document.createElement('div');b.className='qr--button';b.textContent=label;wrap.append(b)}})
if(await p.locator('.qr--button:visible').count()!==3||await p.locator('#extensionsMenu button').count()!==1)throw Error('entry count')
await p.locator('#extensionsMenu button').click()
console.log('wand OK')
p.setDefaultTimeout(5000)


const el=k=>p.locator('[data-field='+k+']')
await p.locator('[data-avs-tab=gallery]').click()
await el('openImageLibrary').click()
await el('history').locator('button').first().waitFor()
require('node:assert/strict').equal(await el('history').locator('button').count(),24)
await el('history').locator('img').first().scrollIntoViewIfNeeded()
await p.waitForFunction(()=>document.querySelector('[data-field=history] img')?.naturalWidth>0)
await p.waitForFunction(async()=>!!(await lib.getThumb('pic51')))
const sizes=await p.evaluate(async()=>[(await lib.getThumb('pic51')).size,(await lib.getImage('pic51')).blob.size])
if(!(sizes[0]<sizes[1]))throw Error('thumbnail size')
console.log('thumbnail',sizes)
await el('closeImageLibrary').click()
await p.evaluate(()=>{const read=lib.getImage;window.reads=0;lib.getImage=(...args)=>{reads++;return read(...args)}})
await el('openImageLibrary').click()
await p.waitForFunction(()=>document.querySelector('[data-field=history] img')?.naturalWidth>0)
if(await p.evaluate(()=>document.querySelector('[data-field=historyDetail]').hidden===false))throw Error('eager full preview')
await el('history').locator('button').first().click()
await el('aiRevision').click()
await el('freshNone').click()
await el('freshParts').locator('input').last().check()
await el('freshScene').fill('夜晚的海')
await el('freshForm').locator('button[type=submit]').click()
require('node:assert/strict').deepEqual(await p.evaluate(()=>[freshTest.selected.selectedText,freshTest.brief,JSON.stringify(freshTest).includes('OLD_PROMPT')]),['橘猫站在船上。',{scene:'夜晚的海'},false])
console.log('edit',await p.evaluate(async()=>{
 await lib.setFavorite('image','pic51',true);await lib.renameImage('pic51','title317')
 const scope=JSON.stringify([null,0,'test'])
 const page=await lib.listHistory('image',0,24,{scope,favorite:true,query:'title317'},true)
 if((await lib.listHistory('image',0,24,{scope:'[null,0,"other"]'},true)).rows.length)throw Error('wrong scope')
 if(page.rows.length!==1||page.rows[0].blob)throw Error('index error')
 await lib.drop('pic51')
 if(await lib.getThumb('pic51')||(await lib.listHistory('image',0,24,{favorite:true})).rows.length)throw Error('stale index')
 return 'ok'
}))
}finally{await browser.close()}
})()
