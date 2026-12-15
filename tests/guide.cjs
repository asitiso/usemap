'use strict'
// Only reads the public file, in a mobile viewport with network access blocked for static copies.
const {pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict')
const {Heroes,Order}=require('../data.js'),S=require('../skills.js'),T=require('../tactics.js')
const wk=process.argv.includes('--webkit'),engine=wk?'webkit':'chromium'
const target=process.argv.slice(2).find(s=>s!=='--webkit')||'guide.html'
const uri=/^https?:|^file:/.test(target)?target:pathToFileURL(path.resolve(target)).href
const driver=require(wk&&process.env.PW_WEBKIT_DIR||'playwright')[engine]
;(async()=>{
 const browser=await driver.launch({executablePath:(wk?process.env.TESTWEBKIT:process.env.TESTCHROME)||undefined,headless:true})
 try{
  const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844}})
  let errors=[]
  const p=await context.newPage()
  p.setDefaultTimeout(4800)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',req=>{if(/^https?:/.test(req.url())&&req.url()!==uri)errors.push(req.url())})
  if(uri.startsWith('file:'))await context.setOffline(true)
  await p.goto(uri)
  const get=s=>p.locator(s)
  const shot=async name=>p.screenshot({path:'output/qa/guide-'+name+'-'+engine+'.png'})
  const fit=async tag=>{
   const bad=await p.evaluate(()=>Array.from(document.querySelectorAll('body, section:not([hidden]),.grid,table,dialog[open],.skills, .chapter[open]>div')).filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.tagName,el.className,el.scrollWidth,el.clientWidth]))
   assert.deepEqual(bad,[],tag+' '+JSON.stringify(bad))
  }
  assert.equal(await get('.card:visible').count(),22)
  await shot('home')
  await p.tap('[data-hero="0"]')
  for(const i of Order){
   assert.equal(await get('#hero-title').textContent(),Heroes[i].name)
   const text=await get('#profile').textContent()
   assert(text.includes(S.lessons[i].touch));assert(text.includes(T.arts[i][0]))
   assert.equal(await get('.skills>li').count(),4)
   for(const [n,label] of S.labels(i).entries()){
    assert(text.includes(label)&&text.includes(S.growth(i)[n]))
   }
   if(i===0){await shot('hero');await get('.skills summary').nth(0).tap();assert(await get('.skills details[open] p').isVisible())}
   await fit('profile '+i)
   await p.tap('#next')
  }
  assert.equal(await get('#hero-title').textContent(),Heroes[0].name)
  await p.tap('#prev')
  assert.equal(await get('#hero-title').textContent(),Heroes[Order.at(-1)].name)
  await p.tap('#close')
  for(const query of ['묵화난무','직녀','철벽진','장비','단독 결투','목재','월식문','달문 이동','달빛 결계','3.33','8인','여기 사수']){
   await p.fill('input',query)
   if(['묵화난무','직녀'].includes(query)){
    assert.equal(await get('.card:visible').count(),1)
    await p.tap('.card:visible')
    assert((await get('#profile').textContent()).includes(query))
    assert(!(await get('#next').isVisible()))
    await p.tap('#close')
   }else{
    assert((await get('main').innerText()).replace(/\s/g,'').includes(query.replace(/\s/g,'')),query)
    if(query==='철벽진')await shot('mix')
   }
   await fit(query)
  }
  await p.fill('input','없는공략555')
  assert.equal(await get('section:visible').count(),0)
  await p.tap('#clear')
  const ids=await get('nav a').evaluateAll(items=>items.map(it=>it.hash.slice(1)))
  assert.equal(ids.length,6)
  for(const size of [[320,568],[390,844],[667,375],[844,390],[1200,810]]){
   await p.setViewportSize({width:size[0],height:size[1]})
   for(const id of ids){
    await p.tap('nav a[href="#'+id+'"]')
    await p.waitForSelector('section[data-page="'+id+'"]:visible')
    await p.evaluate(()=>document.querySelectorAll('section:not([hidden]) details').forEach(d=>{d.open=true}))
    await fit(id+' '+size[0])
    if(id==='gear'&&size[0]===320)await shot('small')
   }
  }
  assert.equal(await get('.chapter').count(),31)
  assert.deepEqual(errors,[])
  console.log(engine,uri.startsWith('file:')?'offline':'HTTP','guide passed, 22 heroes, 88 skills, 12 searches, 31 chapters, 5 viewports, 0 external requests.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
