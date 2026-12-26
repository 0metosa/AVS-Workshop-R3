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
 ctx.name1='小宇';ctx.characters[0].name='无限回廊';ctx.characters[0].avatar='无限回廊.png';ctx.characters[0].data={character_book:{entries:[{comment:'薇拉角色性格档案',key:['薇拉'],content:'外貌：银发',disable:true},{comment:'林千尺角色构筑',content:'姓名：林千尺'}]}};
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
 if(f.endsWith('src/studio.js'))return r.fulfill({body:fs.readFileSync(f,'utf8').replace('const pictures = pictureLibrary','const pictures = window.lib=pictureLibrary').replace('return run(signal=>illustrate(signal,{source,brief,previous:replay||repeat?row:null,replay,keepSeed}),true);','window.freshTest={source,brief};'),contentType:'text/javascript'})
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
 g.createIndex('bySource',['source','date','id'])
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
const mob=p.locator('#avs-mobile')
const shot=async name=>{if(process.env.AVS_SHOTS){await p.waitForTimeout(290);await p.screenshot({path:process.env.AVS_SHOTS+'/'+name+'.png'})}}
await mob.locator('#brief').waitFor()
await shot('create')
// R3.2.1 · real controls in the shared mobile navigation, no test-only router.
{
const tap=t=>mob.getByText(t,{exact:true}).filter({visible:true}).first().click()
const back=()=>mob.locator('#bar button').first().click()
const view=mob.locator('[data-field=scroll]')
const assert=require('node:assert/strict')
async function check(name){
 await p.waitForFunction(()=>document.querySelector('#avs-mobile').dataset.tool)
 const [width,content,height]=await view.evaluate(el=>[el.clientWidth,el.scrollWidth,el.clientHeight])
 assert(width>0&&height>80&&content<=width+1,'overflow in '+name)
 assert.equal(await mob.locator('nav [aria-current=page]:visible').count(),1)
 await shot(name)
}
await p.setViewportSize({width:320,height:720})
await tap('设置')
for(const [t,name] of [['扫楼 API','scan321'],['视觉模型 API','api321'],['ComfyUI 连接','comfy321'],['上下文楼层数','context321']]){
 await tap(t)
 if(name==='scan321'){
    await mob.locator('[data-field=scanSeparate]').check()
    await mob.locator('[data-field=scanBase]').waitFor()
    await mob.locator('[data-field=scanSeparate]').uncheck()
    await mob.locator('[data-field=saveScan]').click()
    await mob.locator('[data-field=scanStatus]').getByText(/共用/).waitFor()
 }
 await check(name)
 await back()
}
await tap('连接与高级设置')
await shot('settings321')
await tap('任务预设与请求记录')
await check('presets321')
await view.evaluate(el=>el.scrollTop=76)
await mob.locator('#bar [aria-label=设置分类]').click()
await tap('备份与存储空间')
await check('storage321')
await back()
await p.waitForFunction(()=>document.querySelector('[data-field=scroll]').scrollTop>50)
await tap('创作')
await mob.locator('#brief').fill('月光')
for(const [t,name] of [['剧情漫画','comic'],['角色海报','poster'],['提示词与参数','prompts'],['画风与参考图','styles'],['插画高级选项','draw']]){
 if(!['comic','poster'].includes(name))await tap('剧情插画')
 await tap(t)
 await check(name+'321')
 if(name==='comic'){
    await mob.locator('[data-field=routeLink]').click()
    await mob.locator('[data-field=comfyBase]').waitFor()
    await p.keyboard.press('Escape')
    await mob.locator('[data-field=comicPlan]').waitFor()
 }
 await back()
}
await p.setViewportSize({width:900,height:900})
await mob.locator('#bar [aria-label="任务清单"]').click()
await check('tasks321')
await p.keyboard.press('Escape')
await mob.locator('#brief').waitFor()
assert.equal(await mob.locator('#brief').inputValue(),'月光')
await mob.locator('#brief').fill('')
await p.setViewportSize({width:390,height:820})
console.log('mobile navigation, scan save, return position and draft OK')
}

await mob.getByText('档案',{exact:true}).click()
await mob.getByText('薇拉',{exact:false}).filter({visible:true}).first().waitFor()
await shot('characters')
await mob.getByText('薇拉',{exact:false}).filter({visible:true}).first().click()
await mob.getByText('72 项视觉档案',{exact:true}).click()
await mob.getByText('AI 深化本角色',{exact:true}).waitFor()
await shot('profile330')
await mob.locator('dialog [aria-label=关闭]').click()
await mob.getByText('迁移档案',{exact:true}).click()
await shot('transfer')
await mob.locator('dialog [aria-label=关闭]').click()
await mob.getByText('AI 扫楼补档',{exact:true}).click()
await shot('scan')
await mob.locator('dialog [aria-label=关闭]').click()
await mob.getByText('设置',{exact:true}).click()
await shot('settings')
await mob.getByText('工作流',{exact:true}).filter({visible:true}).first().click()
await mob.getByText('绘图模式',{exact:true}).click()
await mob.getByText('原作者增强',{exact:true}).waitFor()
await shot('modes330')
await mob.getByText('经典',{exact:true}).click()
await mob.getByText('绘图模式',{exact:true}).click()
await mob.getByText('原作者增强',{exact:true}).click()
await mob.locator('dialog [aria-label=关闭]').click()
await mob.locator('#q').fill('种子')
await mob.getByText('重绘保持原种子',{exact:true}).click()
await mob.getByText('图库',{exact:true}).click()
await mob.locator('.pic').first().click()
await shot('preview')
await mob.locator('dialog[open]').getByText('重新绘制',{exact:true}).click()
await mob.locator('#newBrief').fill('夜晚的海')
await shot('redraw320')
await mob.getByText('重新生成提示词',{exact:true}).click()
require('node:assert/strict').deepEqual(await p.evaluate(()=>[freshTest.source.text,freshTest.brief,JSON.stringify(freshTest).includes('OLD_PROMPT')]),['白色灯塔亮起。\n橘猫站在船上。',{scene:'夜晚的海'},false])
await mob.getByText('管理全部作品').click()
await p.evaluate(async()=>{
 const f=k=>document.querySelector('[data-field='+k+']')
 const el=k=>document.querySelector('[data-p='+k+']')
 const assert=(v,m)=>{if(!v)throw Error(m)}
 const wait=async check=>{for(let n=0;n<120;n++){if(check())return;await new Promise(r=>setTimeout(r,25))}throw Error('等待扫楼失败 '+el('status')?.textContent)}
 assert(!f('scanSeparate').checked&&f('scanFields').hidden,'shared default')
 const prior=window.fetch,urls=[]
 window.fetch=async(url,opts)=>{
   if(!url.startsWith('https://scan.invalid/')&&!url.startsWith('https://shared.invalid/'))return prior(url,opts)
   urls.push(url)
   return Response.json({choices:[{message:{content:JSON.stringify({records:[{floor:1490,appearance:'橘色',outfit:''}]})}}]})
 }
 f('visionBase').value='https://shared.invalid/v1';f('visionKey').value='shared';f('visionModel').value='normal'
 for(let pass=0;pass<2;pass++){
   if(pass){
     f('scanSeparate').click();assert(!f('scanFields').hidden,'settings not opened')
     f('scanBase').value='https://scan.invalid/v1';f('scanModel').value='reader';f('scanKey').value='test';f('saveScan').click()
   }
   f('profilesOpen').click();await wait(()=>el('body')&&!el('body').hidden&&el('add').onclick)
   if(!pass){el('name').value='橘猫';el('add').click();await wait(()=>el('person').value)}
   el('mode').value='full';el('from').value='1490';el('scanConsent').checked=true;el('ai').click()
   await wait(()=>el('analysis').childElementCount===1)
   el('close').click();await new Promise(r=>setTimeout(r,70))
 }
 assert(urls.join(',')==='https://shared.invalid/v1/chat/completions,https://scan.invalid/v1/chat/completions','wrong routes '+urls)
 window.fetch=prior
})
console.log('scan provider UI passed')
p.setDefaultTimeout(5000)


const el=k=>p.locator('[data-field='+k+']')
await mob.locator('#bar').getByText('全部作品').waitFor()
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
await el('closeImageLibrary').click()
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

// R3.2.2 · the main tabs hide the tool body. A modal inside it would
// block every tap while both the save progress and the exit remain invisible.
await mob.locator('nav').getByText('图库',{exact:true}).click()
const art=k=>p.locator('[data-field=chatArt'+k+']')
const openArt=async()=>{
 await mob.locator('.pic').first().click()
 await mob.locator('dialog[open]').getByText('插入正文',{exact:true}).click()
 await art('Insert').waitFor()
}
await openArt()
await art('Dialog').locator('header [data-av-nav=close]').click()
await art('Dialog').waitFor({state:'hidden'})
await openArt()
await art('Insert').click()
await p.waitForFunction(()=>typeof window.finishSave==='function')
await art('Meter').waitFor()
await art('Background').waitFor()
// Simulate a WebView skin that hides native meters, and a short viewport.
await p.addStyleTag({content:'progress{display:none!important}'})
await p.setViewportSize({width:320,height:400})
await art('Dialog').locator('.studio-scroll').evaluate(el=>el.scrollTop=el.scrollHeight)
const assertInsert=require('node:assert/strict')
assertInsert.match(await art('Heading').textContent(),/正在插入 3\/6/)
const bar=await art('Progress').boundingBox()
const fill=await art('Progress').locator('div').boundingBox()
const body=await art('Dialog').locator('.studio-scroll').boundingBox()
assertInsert.ok(bar.y>=0&&bar.y+bar.height<=body.y&&bar.height>=6&&fill.width===bar.width/2,'pinned insertion progress')
await shot('insert323')
await p.setViewportSize({width:390,height:820})
await p.evaluate(()=>window.finishSave())
await p.waitForFunction(()=>document.querySelector('[data-field=chatArtStep]').textContent.includes('已保存 6/6'))
assertInsert.equal(await art('Heading').textContent(),'已保存')
await art('Back').click()
await art('Dialog').waitFor({state:'hidden'})
await openArt()
await art('Number').fill('1466')
await art('Locate').click()
await p.evaluate(()=>window.finishSave=null)
await art('Insert').click()
await p.waitForFunction(()=>typeof window.finishSave==='function')
await art('Background').click()
await mob.locator('#insertion').waitFor()
assertInsert.match(await mob.locator('#insertion').textContent(),/插入正文 3\/6.*1466/)
await art('Dialog').waitFor({state:'hidden'})
await mob.locator('nav').getByText('创作',{exact:true}).click()
await mob.locator('#brief').waitFor()
await p.evaluate(()=>window.finishSave())
await p.waitForFunction(()=>document.querySelector('[data-field=chatArtStep]').textContent.includes('已保存 6/6'))
await mob.locator('#insertion').waitFor({state:'hidden'})
console.log('mobile gallery: close, save 1490, background save 1466 OK')
}finally{await browser.close()}
})()
