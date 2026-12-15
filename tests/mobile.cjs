'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const url=process.argv[2]||'http://127.0.0.1:4173/'
const root=path.resolve(__dirname,'../output/qa')
fs.mkdirSync(root,{recursive:true})
async function test(){
const b=await chromium.launch({headless:true,executablePath:process.env.TESTCHROME||undefined})
const errors=[],conf={viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1}
const make=async(cfg=conf)=>{
 const p=await b.newPage(cfg)
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 p.setDefaultTimeout(4500)
 await p.goto(url);await p.waitForFunction(()=>Art.images.every(i=>i.naturalWidth))
 return p
}
try{
 const page=await make(),view=(f,a)=>page.evaluate(f,a),shot=async (n,p=page)=>{await p.waitForTimeout(120);await p.screenshot({path:root+'/'+n+'.png'})}
 const tap=(s,p=page)=>p.tap('[data-a="'+s+'"]:visible'),query=()=>view(()=>JSON.parse(render_game_to_text()))
 const cdp=await page.context().newCDPSession(page)
 const point=(x,y)=>({x,y,id:1,radiusX:1,radiusY:1})
 const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
 async function drag(x,y,dx,dy,cancel=false,preview=false){
  await touch('Start',point(x,y))
  await touch('Move',point(dx,dy))
  if(preview)await shot('aim')
  if(cancel)await touch('Move',point(x,y))
  await touch('End')
 }
 let ss=await query();assert.equal(ss.count,22);await shot('landing')
 await tap('compare');await page.selectOption('select[data-change="second"]','21');await shot('compare')
 for(const n of [0,21]){
  const lesson=require('../skills.js').lessons[n]
  const text=await page.locator('#over .body').innerText()
  assert(text.includes(lesson.combo)&&text.includes(lesson.tip))
 }
 await tap('gallery')
 assert.equal(await page.locator('#over .entrypick').count(),22)
 await page.tap('#over [data-a="fav:21"]');assert.equal((await query()).picks[0],21)
 await page.tap('#over [data-a="fav:21"]');await tap('close')
 for(let i=0;i<11;i++){await tap('select:'+i);await tap('fav:'+i)}
 assert.equal((await query()).picks.length,10);await tap('filter:즐겨찾기');assert.equal(await page.locator('#grid .tile:not(.alt)').count(),10)
 await page.reload();await page.waitForFunction(()=>Art.images.every(i=>i.naturalWidth))
 assert.equal((await query()).picks.length,10);await tap('filter:동양');assert.equal(await page.locator('#grid .tile:not(.alt)').count(),11)
 await tap('filter:서양');assert.equal(await page.locator('#grid .tile:not(.alt)').count(),11)
 await tap('filter:전체');await tap('select:0');await tap('palette');await tap('tone:1')
 await tap('setup');await page.selectOption('select[data-change="reserve"]','4');await tap('mode:입문');await tap('close')
 await tap('start');await page.waitForSelector('#moon')
 await view(()=>{advanceTime(20000);let p=player();p.auto=2;m.mob=[];let e=m.grunt(2);Object.assign(e,{x:420,y:260,hp:1234,max:1234,speed:0});p.x=452;p.y=280;p.to=null})
 assert((await query()).player.lv>=3)
 await page.touchscreen.tap(706,172)
 const to=(await query()).player.to;assert(to)
 await page.touchscreen.tap(369,188)
 let u=(await query()).player;assert(u.cool[0]>0);assert.deepEqual(u.to,to);assert(u.target);let old=u.cool[0]
 await drag(369,188,257,126);u=(await query()).player;assert(u.to.x<320&&u.to.y<190);assert(u.cool[0]<=old)
 await tap('sub');u=await query();if(!u.player.cool[1])console.log('sub',u.hero,u.menu,u.player.lv,u.player.cool,u.player.trace,await view(()=>$('toast').textContent));assert(u.player.cool[1]>0)
 await page.tap('#tech');assert((await query()).player.techCD>0)
 await view(()=>{let p=player();p.xp=Math.max(p.xp,Tactics.xp[4]);advanceTime(60)})
 assert((await query()).player.lv>=6)
 const r=await page.locator('#moon').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
 await drag(x,y,x-42,y-33,true);assert.equal((await query()).player.cool[2],0)
 await drag(x,y,x-42,y-33,false,true);assert((await query()).player.cool[2]>0)
 await tap('swap');await page.waitForTimeout(180);assert.equal((await query()).hero,'창뢰')
 await tap('party');let t=(await query()).t;await tap('formula:0');await page.tap('[data-a^="mix:"]');await page.waitForTimeout(200)
 u=await query();assert(u.t>t);assert.equal(u.player.pets.length,1)
 await tap('shop');await tap('buy:0');assert((await query()).player.gear.includes(0));await tap('close')
 await tap('party');await tap('summon');assert.equal((await query()).menu,'summon')
 await tap('protect:0');assert((await query()).player.locks[0])
 await tap('protect:0');await tap('status');assert.equal((await query()).menu,'status')
 await tap('close')
 await tap('settings');await tap('pause');let stamp=(await query()).t;await page.waitForTimeout(130);assert.equal((await query()).t,stamp)
 await tap('resume');await view(()=>advanceTime(40000));await shot('objective')
 await view(()=>advanceTime(70000));assert.equal((await query()).mode,'lost')
 await shot('lost');await tap('retry');assert.equal((await query()).mode,'play')
 await tap('settings');await tap('quit');await tap('home');assert.equal((await query()).mode,'hero select')
 await tap('records');await shot('records');await tap('close')
 await tap('setup');await page.selectOption('select[data-change="reserve"]','-1');await tap('close')
 let tested=await view(()=>{
  const checked=[]
  for(let i=0;i<22;i++){
   hero=i;showHome();start()
   const p=player();p.lv=10;p.xp=1500;p.hp=47
   m.mob=[]
   for(let n=0;n<6;n++){let e=m.grunt(0);Object.assign(e,{x:640+n*8,y:255+n*4,hp:5000,max:5000})}
   action('go',640,152);action('hit',m.mob[0].id)
   if([20,21].includes(i)){p.cool[0]=0;action('hit',m.mob[3].id)}
   action('sub');let used=p.cool[0]>0&&p.cool[1]>0
   action('tech',640,253);action('ult',651,245)
   checked.push([i,used&&p.cool[2]>0&&p.techCD>0])
   advanceTime(170);exit()
  }
  return checked
 })
 assert.deepEqual(tested.filter(a=>!a[1]),[])
 const {control}=require('./round.cjs')
 await page.addScriptTag({content:'const center={x:480,y:270},d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);'+control.toString()})
 const result=await view(()=>{
  hero=0;opt.mode='정규';opt.palette=0;showHome();start()
  m=new Battle([{hero:0}],{seed:45});enter()
  for(let i=0;i<18010&&m.state==='play';i++){
   if(!(i%6))control(m,0,true)
   m.tick(1/30)
   if(!(i%150))Painter.paint(m,me,gestures)
  }
  advanceTime(0)
  return [m.state,m.seals,m.gates,m.reward.length]
 })
 assert.deepEqual(result,['won',3,4,8]);await shot('won')
 await tap('endless');await view(()=>advanceTime(2500))
 assert.equal((await query()).mode,'play');await shot('endless')
 await view(()=>advanceTime(480000));assert.equal((await query()).mode,'lost')
 assert(await view(()=>read('longest',0)>0));await tap('home')
 await view(()=>{hero=0;opt.palette=0;showHome();start();advanceTime(20000)})
 const density=await view(async()=>{
  let results=[]
  for(let count of [50,100,200]){
   m=new Battle([{hero:0}],{mode:'정규',seed:112})
   m.mob=[];m.timers=[];m.spawnIn=6
   for(let j=0;j<count;j++)m.grunt(j%3,j/count,.67+.32*m.rand())
   let then=performance.now()
   for(let i=0;i<120;i++){m.tick(1/60);Painter.paint(m,me,gestures)}
   if(m.state!=='play')throw Error(m.reason)
   results.push({count,ms:Math.round(performance.now()-then),live:m.live})
  }
  return results
 })
 console.log('Touch, stars, 22 heroes, menus and results passed. 120 browser draw + logic steps per batch',density)
 await shot('crowd')
 const tall=await make({...conf,viewport:{width:390,height:844}});await shot('portrait',tall);await tap('start',tall)
 await tall.waitForFunction(()=>canvas.offsetWidth>canvas.offsetHeight)
 // Pick empty ground so a randomly spawned enemy cannot turn the movement test into an attack.
 const dst=await tall.evaluate(()=>{
  for(let y=645;y<=718;y+=9)for(let x=235;x<=272;x+=8){
   const v=world({clientX:x,clientY:y})
   if(document.elementFromPoint(x,y)===canvas&&m.mob.every(e=>Math.hypot(e.x-v.x,e.y-v.y)>48))return {x,y,v}
  }
 })
 assert(dst)
 await tall.touchscreen.tap(dst.x,dst.y)
 const goal=await tall.evaluate(()=>player().to)
 assert(goal&&goal.x>630&&goal.y<235&&Math.hypot(goal.x-dst.v.x,goal.y-dst.v.y)<3)
 await tall.close()
 if(url.startsWith('http')){
  const host=await make(),guest=await make()
  await tap('select:4',guest);await tap('coop',host);await tap('roomop:make',host)
  await host.waitForSelector('[data-a="roomop:begin"]')
  const id=await host.evaluate(()=>net.id)
  await tap('coop',guest);await tap('roomop:join:'+id,guest);await tap('roomop:ready',guest)
  await shot('lobby',host);await tap('roomop:begin',host)
  await guest.waitForFunction(()=>m?.P.length===2&&me===1)
  await tap('party',guest);await tap('summon',guest)
  const item=await guest.evaluate(()=>player().bag.findIndex(n=>n>0))
  const amount=await host.evaluate(i=>player().bag[i],item)
  await tap('give:'+item,guest);await tap('send:'+item+':0',guest)
  await host.waitForFunction(([i,n])=>player().bag[i]===n+1,[item,amount])
  await tap('close',guest)
  await tap('shop',guest);await tap('buy:0',guest);await tap('close',guest);await tap('team',guest);await tap('ping:보스 합류',guest)
  await host.waitForFunction(()=>m.P[1].gear.includes(0)&&m.events.some(v=>v.label.includes('보스 합류')))
  await guest.reload();await tap('coop',guest);await tap('roomop:resume',guest)
  await guest.waitForFunction(()=>me===1&&m?.P[1].hero===4&&player().gear[0]===0)
  for(let p of [guest,host]){await tap('settings',p);await tap('quit',p);await tap('home',p)}
  console.log('Co-op and reconnection passed')
 }
 assert.deepEqual(errors,[]);console.log('Mobile QA passed',url)
}finally{if(errors.length)console.error(errors);await b.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
