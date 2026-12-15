'use strict'
// Real HTTP streams, no synthetic game state. Includes a stale quote collision.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4173/'
const out='output/qa/'
fs.mkdirSync(out,{recursive:true})
async function run(){
 const browser=await chromium.launch({executablePath:process.env.TESTCHROME||undefined})
 const errors=[]
 const tap=(p,a)=>p.tap('[data-a="'+a+'"]:visible')
 async function phone(i){
  const p=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  p.setDefaultTimeout(7000)
  p.on('pageerror',e=>errors.push(e.stack))
  await p.goto(url);await p.evaluate(()=>{prefs.full=false;opt.mode='입문'})
  await tap(p,'select:'+i)
  return p
 }
 try{
  const [a,b,c]=await Promise.all([0,1,2].map(phone))
  await tap(a,'coop');await tap(a,'roomop:make')
  await a.waitForSelector('[data-a="roomop:begin"]')
  const id=await a.evaluate(()=>net.id)
  for(const v of [b,c]){
   await tap(v,'coop');await tap(v,'roomop:join:'+id)
   await v.waitForSelector('[data-a="roomop:ready"]')
  }
  await a.waitForFunction(()=>net.room.players.length===3)
  await tap(a,'kickAsk:1');await tap(a,'roomop:nominate:1')
  await b.waitForFunction(()=>me===0&&net.room.players[0].hero===1)
  await tap(a,'roomop:ready');await tap(c,'roomop:ready')
  await b.waitForFunction(()=>net.room.players.slice(1).every(v=>v.ready))
  await tap(b,'roomop:begin')
  await Promise.all([a,b,c].map(v=>v.waitForFunction(()=>m?.P?.length===3)))
  assert.deepEqual(await a.evaluate(()=>[me,player().hero,m.leader,m.P[m.leader].hero]),[1,0,0,1])
  await Promise.all([a,b].map(async v=>{await tap(v,'mission');await tap(v,'keep')}))
  // Use a synchronized intent so the second touch never hits the next price.
  await Promise.all([a,b].map(v=>v.evaluate(()=>action('build',0,2))))
  await c.waitForFunction(()=>m.keep.levels[0]===1&&m.events.some(e=>e.label.includes('강화 단계')))
  assert.deepEqual(await c.evaluate(()=>[m.max,m.P[0].timber+m.P[1].timber,m.P[2].timber]),[110,2,2])
  await tap(a,'close');await tap(b,'close')
  await tap(a,'team');await tap(a,'ping:목재 요청')
  await b.waitForFunction(()=>m.P[1].request?.kind===1)
  await tap(c,'team');await tap(c,'supply:1:1')
  await a.waitForFunction(()=>m.P[2].given[1]===1&&!player().request)
  await tap(c,'supply:0:0')
  await b.waitForFunction(()=>m.P[2].given[0]===30)
  await tap(b,'team');await tap(b,'lot')
  await c.waitForFunction(()=>m.lots?.rolls.length===3)
  assert.equal(await c.evaluate(()=>new Set(m.lots.rolls.map(v=>v.roll)).size),3)
  await b.screenshot({path:out+'team-gift.png'})
  await tap(b,'duty:2');await tap(b,'nominate:2');await tap(b,'lead:2:0')
  await c.waitForFunction(()=>m.leader===2&&m.handoff===1)
  await b.evaluate(()=>action('boost'));await b.evaluate(()=>net.pending)
  assert.equal(await b.evaluate(()=>m.boost),false)
  await tap(c,'close');await tap(c,'settings');await tap(c,'boost')
  await a.waitForFunction(()=>m.boost===true)
  await c.reload()
  await a.waitForFunction(()=>m.leader===0&&m.handoff===2&&!m.P[2].online)
  await tap(c,'coop');await tap(c,'roomop:resume')
  await c.waitForFunction(()=>m?.leader===0&&m.P[2].online)
  const old=await c.evaluate(()=>seat())
  await tap(b,'team');await tap(b,'duty:2');await tap(b,'dismissAsk:2')
  await tap(b,'dismiss:2:2')
  await a.waitForFunction(()=>m.P[2].removed&&!m.P[2].online)
  await c.waitForFunction(()=>!net&&!m&&!seat())
  const status=await c.evaluate(async old=>{
    const r=await fetch('/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...old,kind:'resume'})})
    return r.status
  },old)
  assert.equal(status,400)
  assert.deepEqual(errors,[])
  console.log('3 mobile browsers passed: lobby transfer, concurrent builds, timber request, timber and gold gifts, unique rolls, explicit and timeout leadership, reconnect, removal and revoked seat.')
 }finally{if(errors.length)console.error(errors);await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
