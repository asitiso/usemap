'use strict'
// Eight separate phone-sized contexts against the actual local server.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4173/'
const screenshots='output/qa/'
fs.mkdirSync(screenshots,{recursive:true})
async function run(){
 const browser=await chromium.launch({executablePath:process.env.TESTCHROME||undefined,headless:true})
 const errs=[],encodings=new Set()
 const tap=(p,a)=>p.tap('[data-a="'+a+'"]:visible')
 const make=async i=>{
  const p=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
  p.setDefaultTimeout(10000)
  p.on('pageerror',e=>errs.push(e.stack))
  p.on('response',r=>{
   if(r.status()>=400)errs.push(r.status()+' '+r.url())
   if((r.headers()['content-type']||'').includes('text/event-stream'))encodings.add(r.headers()['content-encoding']||'identity')
  })
  await p.goto(url)
  await p.waitForFunction(()=>Art.images.every(v=>v.naturalWidth))
  await tap(p,'select:'+i)
  if(i===7){await tap(p,'setup');await tap(p,'skillOption:1');await tap(p,'rune:2');await tap(p,'build:3');await tap(p,'close')}
  return p
 }
 try{
  const pages=await Promise.all(Array.from({length:8},(_,i)=>make(i)))
  const [a,...rest]=pages
  await tap(a,'coop');await tap(a,'roomop:make');await a.waitForSelector('[data-a="roomop:begin"]')
  const room=await a.evaluate(()=>net.id)
  for(let p of rest){
   await tap(p,'coop');await tap(p,'roomop:join:'+room);await tap(p,'roomop:ready')
  }
  await a.waitForFunction(()=>net.room.players.length===8&&net.room.players.slice(1).every(q=>q.ready))
  const ids=await a.evaluate(async()=>(await request('list')).map(r=>r.id))
  assert(!ids.includes(room),'Full lobby must be hidden')
  await a.screenshot({path:screenshots+'lobby8.png'})
  await tap(a,'roomop:begin')
  await Promise.all(pages.map((p,i)=>p.waitForFunction(i=>m?.P.length===8&&me===i&&player().hero===i,i)))
  assert(await a.evaluate(()=>m.P[7].rune===2&&m.P[7].wish===3&&m.P[7].manualSkills&&!m.P[0].manualSkills))
  assert(await a.evaluate(()=>new Set(m.P.map(v=>[v.x,v.y].join())).size===8))
  await Promise.all(pages.map(async(p,i)=>{
   const s=await p.context().newCDPSession(p)
   const fire=(type,pts)=>s.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pts})
   const pt=(x,y)=>({id:1,x,y,radiusX:1,radiusY:1})
   await fire('Start',[pt(402,177)])
   await fire('Move',[pt(180+i*65,115+(i%2)*118)])
   await fire('End',[])
   await p.tap('#dash')
   await p.tap('#aim')
  }))
  await a.waitForFunction(()=>m.P.every(v=>v.walk>0&&v.dashCD>0))
  await a.screenshot({path:screenshots+'eight.png'})
  await tap(pages[3],'team');await tap(pages[3],'ping:본부 수비')
  await a.waitForFunction(()=>m.events.some(e=>e.label.includes('본부 수비')))
  const g=pages[7]
  await tap(g,'shop');await tap(g,'buy:1');await tap(g,'close')
  await a.waitForFunction(()=>m.P[7].gear.includes(1))
  await g.reload();await tap(g,'coop');await tap(g,'roomop:resume')
  await g.waitForFunction(()=>me===7&&m?.P.length===8&&player().hero===7&&player().gear[0]===1&&player().rune===2&&player().manualSkills)
  await a.waitForFunction(()=>m.P[7].online)
  await tap(g,'status')
  if(await g.evaluate(()=>menu==='status'))await tap(g,'skills')
  await tap(g,'manualSkills:0')
  await a.waitForFunction(()=>!m.P[7].manualSkills)
  await tap(g,'close')
  await tap(g,'team');await g.screenshot({path:screenshots+'team8.png'});await tap(g,'close')
  const spans=await Promise.all(pages.map(p=>p.evaluate(()=>m.t)))
  assert(Math.max(...spans)-Math.min(...spans)<1.5,'Slow packet delivery')
  assert.deepEqual(errs,[])
  console.log('8 browser contexts passed. Room hidden at 8, unique slots, touch motion, dash, ping, gear and resume. Streaming:',[...encodings],'timestamps',spans)
  await Promise.all(pages.map(async p=>{await tap(p,'settings');await tap(p,'quit');await tap(p,'home')}))
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
