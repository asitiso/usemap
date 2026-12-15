'use strict'
// Extract exactly what the published APK loads. Emulate its local secure origin;
// deliberately do not serve any other assets or requests.
const {chromium}=require('playwright'),{webkit}=require(process.env.PW_WEBKIT_DIR||'playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),JSZip=require('jszip')
const archive='달등지기-안드로이드.apk'
const root='https://appassets.androidplatform.net/'
async function test(engine,executablePath,payload,platform){
 const b=await engine.launch({headless:true,executablePath})
 let p,errors=[],blocked=[]
 try{
  const local=platform==='apk'
  const url=local?root:'https://lantern.example/'
  p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390},deviceScaleFactor:1})
  p.setDefaultTimeout(5500)
  p.on('pageerror',e=>errors.push(e.stack))
  await p.route(/^https?:\/\//,async route=>{
   if(route.request().url()===url)return route.fulfill({status:200,contentType:'text/html;charset=utf-8',body:payload})
   blocked.push(route.request().url().slice(0,80));return route.abort()
  })
  await p.goto(url)
  const tap=code=>p.tap('[data-a="'+code+'"]:visible')
  const view=f=>p.evaluate(f)
  const snap=async k=>{await p.waitForTimeout(180);await p.screenshot({path:'output/qa/'+platform+'-'+k+'.png'})}
  await p.waitForFunction(()=>Art.images.every(i=>i.naturalWidth))
  assert.equal(await view(()=>pocket),local)
  assert.equal(await p.locator('#grid .tile:not(.alt)').count(),22)
  await tap('select:12')
  await tap('fav:12')
  await p.reload()
  await p.waitForFunction(()=>Art.images.every(i=>i.naturalWidth))
  assert.equal(await view(()=>picks.includes(12)),true)
  await snap('home')
  if(local){
   await tap('coop')
   assert((await p.locator('#over').innerText()).includes('설치판'))
   await tap('close')
  }
  await tap('drills');await tap('practice:0')
  await p.waitForFunction(()=>m?.drill?.n===0&&m.t>399.1)
  await p.tap('#aim');await tap('sub')
  const stats=await view(()=>[player().lv,player().hero,player().links,player().form])
  assert.deepEqual(stats,[20,12,1,true])
  await p.tap('#tech');assert(await view(()=>player().techCD>0))
  assert.deepEqual(await view(()=>player().ranks),[5,5,5,3])
  await p.tap('#dash')
  assert(await view(()=>player().dashCD>0))
  await snap('battle')
  await tap('planned')
  await p.tap('#over [data-a^="forge:"]')
  assert(await view(()=>player().relic>=0))
  await view(()=>window.lanternPause())
  const t=await view(()=>m.t)
  await view(()=>advanceTime(2500));assert.equal(await view(()=>m.t),t)
  assert.equal(await view(()=>window.lanternBack()),true)
  await view(()=>advanceTime(62000))
  assert.deepEqual(await view(()=>[m.state,records.length,menu]),['won',0,'result'])
  await view(()=>window.lanternBack())
  assert(await view(()=>m===null))
  assert.equal(await view(()=>window.lanternBack()),false)
  await tap('drills');await tap('investDrill')
  assert.deepEqual(await view(()=>[menu,player().points,player().manualSkills]),['skills',14,true])
  await tap('learn:3:1');assert.equal(await view(()=>player().ranks[3]),2)
  await tap('manualSkills:0');assert.deepEqual(await view(()=>player().ranks),[5,5,5,3])
  await tap('close');await p.tap('#clock');await tap('practice:8')
  await p.waitForFunction(()=>m?.drill?.n===8&&m.bountyId&&m.hazards.length>0)
  await p.tap('#dash');await view(()=>advanceTime(2200))
  assert.equal(await view(()=>player().evaded),1)
  await view(()=>advanceTime(22000));await tap('home')
  await tap('start');await p.waitForFunction(()=>m.t>.25)
  assert(!await view(()=>paused))
  await tap('shop');await tap('buy:0');await tap('close')
  assert(await view(()=>player().gear[0]===0))
  await view(()=>advanceTime(61000));await snap('seal')
  assert.deepEqual(blocked,[])
  assert.deepEqual(errors,[])
  console.log(platform+' '+engine.name()+' offline payload, 22 heroes, gestures, storage, pause/back, gear and zero external requests passed.')
 }finally{if(errors.length||blocked.length)console.log(errors,blocked);await b.close()}
}
;(async()=>{
 fs.mkdirSync('output/qa',{recursive:true})
 const apk=await JSZip.loadAsync(fs.readFileSync(archive),{checkCRC32:true})
 const body=await apk.file('assets/game.html').async('nodebuffer')
 const html=fs.readFileSync('달등지기.html')
 assert(body.equals(html))
 await test(chromium,process.env.TESTCHROME||undefined,body,'apk')
 await test(webkit,process.env.TESTWEBKIT||undefined,html,'webkit')
})().catch(e=>{console.error(e);process.exitCode=1})
