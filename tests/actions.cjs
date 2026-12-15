'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4173/'
const dir='output/qa/'
fs.mkdirSync(dir,{recursive:true})
async function run(){
 const b=await chromium.launch({headless:true,executablePath:process.env.TESTCHROME||undefined})
 const errs=[]
 try{
  const page=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1})
  page.setDefaultTimeout(4800)
  page.on('pageerror',e=>errs.push(e.stack))
  page.on('response',r=>{if(r.status()>=400)errs.push(r.status()+' '+r.url())})
  const tap=a=>page.tap('[data-a="'+a+'"]:visible')
  const view=(f,a)=>page.evaluate(f,a)
  const wait=f=>page.waitForFunction(f)
  const snap=async n=>{await page.waitForTimeout(130);await page.screenshot({path:dir+n+'.png'})}
  const middle=async s=>{const r=await page.locator(s).boundingBox();assert(r,s);return {x:r.x+r.width/2,y:r.y+r.height/2}}
  const session=await page.context().newCDPSession(page)
  async function touch(type,...points){
   const touchPoints=points.map(({x,y},i)=>({x,y,id:i+1,radiusX:1,radiusY:1}))
   await session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
  }
  async function swipe(id,dx,dy,cancel=false,preview=null){
   const a=await middle(id)
   await touch('Start',a);await touch('Move',{x:a.x+dx,y:a.y+dy})
   if(preview)await snap(preview)
   if(cancel)await touch('Move',a)
   await touch('End')
  }
  await page.goto(url);await wait(()=>Art.images.every(i=>i.naturalWidth))
  await tap('select:0');await tap('setup');await tap('rune:1');await tap('build:3');await tap('close');await tap('start')
  await view(()=>{
   const p=player();p.lv=20;p.xp=1624;p.auto=140;p.bases=[];p.gold=500
   m.mob=[];m.spawnIn=300;m.timers=[];updateHUD()
  })
  assert.deepEqual(await view(()=>[player().rune,player().wish]),[1,3])
  await swipe('#tech',-48,-26,true,'tech-guide')
  assert.equal(await view(()=>player().techCD),0)
  await swipe('#aim',-60,-28,true,'aim-guide')
  assert.equal(await view(()=>player().cool[0]),0)
  await swipe('#dash',42,-65,true,'step-guide')
  assert.equal(await view(()=>player().dashCD),0)
  // Two contacts. A finger holds the direction guide as a second finger picks the new movement point.
  const aim=await middle('#aim'),ground={x:390,y:189}
  await touch('Start',ground,aim)
  await touch('Move',{x:92,y:267},{x:aim.x+35,y:aim.y-53})
  await snap('two-hands')
  assert.deepEqual(await view(()=>[...gestures.values()].map(a=>a.type).sort()),['aim','field'])
  await touch('End')
  let u=await view(()=>player())
  assert(u.to&&u.to.x<130&&u.to.y>340);assert(u.cool[0]>0&&u.artCD>0);assert(u.trace.b.x>u.x)
  await page.tap('#aux')
  assert.equal(await view(()=>player().links),1)
  const y=await view(()=>player().y)
  await swipe('#dash',0,-60,false)
  await view(()=>advanceTime(190));u=await view(()=>player())
  assert(u.y<y-55);assert.equal(u.shield,21);assert(u.dashCD>0);assert(u.to)
  await tap('shop');assert.equal(await view(()=>menu),'shop');await tap('buy:1');await tap('close')
  await tap('planned');await snap('forge')
  const before=await view(()=>[m.t,player().gold])
  await tap('forge:3:100')
  const after=await view(()=>[m.t,player().gold,player().relic,player().gear])
  assert(after[0]>=before[0]);assert.deepEqual(after.slice(1),[before[1]-100,3,[]])
  const id=await view(()=>{
   m.t=31;m.wave=2;m.mob=[];m.invade=1;m.timers=[];m.spawnIn=30
   const p=player();p.x=480;p.y=263;p.to=null;p.cool=[0,0,0]
   Tactics.world(m,0)
   const t=m.mob.find(e=>e.kind==='fort');t.hp=1
   updateHUD();return t.id
  })
  await tap('mission');await tap('route:'+id)
  await view(()=>advanceTime(2250));await tap('mission');await tap('focus:'+id)
  await wait(()=>m.captures===1)
  assert(await view(()=>m.posts[0].captured))
  await view(()=>{m.kills=320;m.wk=26;player().x=480;player().y=270;updateHUD()})
  await page.tap('#center [data-a=challenge]');await tap('ask:7');await tap('accept:7')
  await wait(()=>m.quest?.n===7)
  await snap('duel-incoming')
  await tap('duel');await view(()=>advanceTime(1550))
  assert(await view(()=>Math.hypot(player().x-m.quest.ring.x,player().y-m.quest.ring.y)<155))
  await snap('duel-inside')
  await tap('settings');await tap('quit');await tap('home')
  await tap('drills');await snap('training');await tap('practice:0')
  await view(()=>advanceTime(61000))
  assert.deepEqual(await view(()=>[m.state,menu,records.length,medals.length]),['won','result',0,0])
  await tap('practice:1')
  await view(()=>{const e=m.mob.find(a=>a.kind==='gate1');e.x=470;e.y=150;updateHUD()})
  await page.tap('#targetbar button')
  await view(()=>advanceTime(1950));await page.tap('#targetbar button')
  assert(await view(()=>m.mob.find(e=>e.kind==='gate1')?.open))
  await page.tap('#center [data-a=challenge]');await tap('practice:5')
  assert(await view(()=>m.mob.some(e=>e.kind==='ward'&&e.armor>0&&typeof e.title==='string')))
  await snap('last-stand')
  await view(()=>{player().potion=1;player().item=7;updateHUD()})
  await tap('settings');await tap('pref:left');await tap('close')
  assert((await middle('#dash')).x<230)
  await view(async()=>{if(document.fullscreenElement)await document.exitFullscreen();screen.orientation?.unlock?.()});await page.waitForTimeout(180)
  for(const [width,height] of [[844,390],[667,375],[568,320],[915,412],[1024,768],[375,812],[360,640]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(140)
   const hidden=await view(()=>{
    const missing=[]
    const buttons=[...document.querySelectorAll('#hud button')]
    const w=innerWidth,h=innerHeight
    for(const v of buttons){
     if(!v.offsetWidth||!v.offsetHeight)continue
     const r=v.getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2
     if(r.left<-.5||r.right>w+.5||r.top<-.5||r.bottom>h+.5||document.elementFromPoint(cx,cy)?.closest('button')!==v)missing.push([v.id||v.dataset.a,cx,cy])
    }
    return missing
   })
   assert.deepEqual(hidden,[],width+'×'+height+' '+JSON.stringify(hidden))
   if(width===568||width===375)await snap('left-'+width)
  }
  await tap('settings');await tap('quit');await tap('home')
  assert.deepEqual(errs,[])
  console.log('Two-finger movement + aim, cancel, dash, recipe, outpost, arena, training, weak side order, 7 left-handed layouts passed.')
 }finally{if(errs.length)console.error(errs);await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
