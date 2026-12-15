'use strict'
const {chromium}=require('playwright'),{webkit}=require(process.env.PW_WEBKIT_DIR||'playwright')
const assert=require('node:assert/strict'),fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4173/'
fs.mkdirSync('output/qa',{recursive:true})
async function war(page,prefix='raid'){
 const view=f=>page.evaluate(f)
 const tap=a=>page.tap('[data-a="'+a+'"]:visible')
 const seen=new Set()
 const snaps=async k=>{await page.screenshot({path:'output/qa/'+prefix+'-'+k+'.png'})}
 const targets=[]
 const last=()=>view(()=>[m.state,m.reason,m.t,m.hp,m.stage,m.blocks,m.front.filter(v=>v.lit).length,player().warps,m.sweep])
 const information=()=>view(()=>{
  const p=player()
  const e=m.mob.find(e=>e.kind==='ward'&&e.hp>0)||m.mob.find(e=>e.hp>0&&e.kind&&!e.aux)
  const target=e&&document.querySelector('[data-a="order:'+e.id+'"]')
  const targetBar=document.querySelector('#targetbar button')
  const button=target||targetBar
  const mid=el=>{if(!el||el.disabled)return null;const r=el.getBoundingClientRect();const x=r.x+r.width*.5,y=r.y+r.height*.5;return document.elementFromPoint(x,y)?.closest('button')===el?[x,y]:null}
  const weak=e?.window||e?.open
  const go=!!e&&(!!orderDest(p,e)||!!Siege.portal(m,p,e))
  const timeToStrike=e&&(e.kind==='mask'?weak:Siege.guardian(e)?e.warn||e.cast>2.2:true)
  const cast=e&&!go&&(!timeToStrike||p.cool[0]>.24)
  let action=cast&&timeToStrike?!p.techCD?'tech':!p.cool[1]?'aux':null:'card'
  return {kind:e?.kind,stage:m.stage,state:m.state,pos:p.death||!action?null:mid(action==='card'?button:document.getElementById(action)),go,act:action,cd:p.cool[0],text:button?.textContent,t:m.t}
 })
 await tap('drills');await tap('practice:9')
 await page.waitForFunction(()=>m&&m.stage===-1)
 // Spend a few actions providing cover at the base. No game state is edited.
 await tap('mission');await tap('keep');await tap('fortify:0:2')
 await tap('orders');await tap('aid:1')
 for(let f=0;f<250;f++){
  await page.evaluate(()=>advanceTime(385))
  const v=await information()
  if(v.state!=='play')break
  if(!v.kind&&v.stage!==3)continue // A lethal hit can be rendered one frame before the next group appears.
   const key=v.stage+'-'+(v.kind||'sweep')
  if(!seen.has(key)){
   seen.add(key)
   targets.push([key,Math.round(v.t),v.text])
   await snaps(key)
  }
  if(v.pos&&v.act)await page.touchscreen.tap(...v.pos)
 }
 await snaps('result')
 return [await last(),targets]
}
async function test(engine,execPath){
 const prefix=engine.name(),b=await engine.launch({headless:true,executablePath:execPath}),errors=[]
 const page=await b.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1})
 page.setDefaultTimeout(6500)
 page.on('pageerror',e=>errors.push(e.message))
 const view=f=>page.evaluate(f),tap=a=>page.tap('[data-a="'+a+'"]:visible')
 const snap=s=>page.screenshot({path:'output/qa/'+prefix+'-'+s+'.png'})
 const origin=async()=>{
  await page.goto(url);await page.waitForFunction(()=>Art.images.every(e=>e.naturalWidth))
  await view(()=>{prefs.full=false})
 }
 try{
  await origin()
  await tap('setup');await tap('mode:극한');await tap('exactLevel:99');await tap('tier:1');await tap('night')
  await snap('levels');await tap('close');await tap('start')
  assert.deepEqual(await view(()=>[m.tier,m.fog]),[100,true])
  await view(()=>advanceTime(2600));await snap('night')
  await tap('settings');await tap('raise');await tap('exactLevel:999');await tap('applyTier')
  await tap('mission');await tap('beacon')
  assert(await view(()=>m.tier===999&&m.upgraded&&m.beacon>0))
  await tap('settings');await tap('boost');await tap('close')
  await view(()=>advanceTime(20000))
  assert(await view(()=>m.beacon===0&&m.frontCount===4))
  await tap('settings');await tap('quit');await tap('home')
  await tap('setup');await tap('mode:정규');await tap('night');await tap('close')
  await tap('start');await tap('shop');await tap('status');await tap('trainingPicker')
  assert.equal(await view(()=>player().training),-1)
  await snap('training');await tap('training:2')
  assert.equal(await view(()=>player().training),2)
  await page.tap('#center [data-a=challenge]')
  await tap('ask:0');await tap('book:0')
  assert.equal(await view(()=>m.booking.n),0)
  await view(()=>advanceTime(21000))
  assert(await view(()=>!m.booking&&m.quest?.n===0))
  // Exercise reward, shop and pricing at fixed damage/treasury rather than racing drops.
  await view(()=>{for(const e of m.mob.filter(e=>e.side))m.strike(player(),e,1e7,true);player().gold=250;advanceTime(100)})
  await page.tap('#center [data-a=challenge]');await tap('spoils');await snap('rewards')
  assert((await page.locator('.trophyCard').textContent()).includes('월석'))
  await tap('close');await tap('shop');await tap('buy:7');await tap('buy:9:45');await snap('tonic');await tap('close')
  await view(()=>{const p=player();p.hp=30;p.cool=[8,7,31];p.techCD=4;updateHUD()})
  await page.tap('#item')
  assert(await view(()=>player().hp===player().max&&player().cool[0]===0&&!player().techCD&&player().cool[2]>20&&player().elixirCD>30))
  await tap('settings');await tap('quit');await tap('home')
  await tap('select:12');await tap('drills');await tap('practice:0')
  await snap('spirit');await page.tap('#aux');await snap('tiger')
  assert(await view(()=>player().form&&Battle.range(player())===165))
  await tap('mission');await tap('keep')
  for(const price of [2,3,4])await tap('fortify:0:'+price)
  await snap('fortified')
  assert(await view(()=>m.max===130&&m.keep.levels[0]===3))
  await tap('wood:1');await tap('wood:-1');await tap('orders');await snap('assistance')
  await tap('aid:2');await tap('mission');await tap('orders');await tap('formation:2')
  const here=await view(()=>[player().camp,!!player().dragon,m.t])
  assert(here[0]&&here[1])
  await tap('back');await view(()=>advanceTime(700))
  assert(await view(()=>Math.hypot(player().x-player().camp.x,player().y-player().camp.y)>30))
  await page.tap('#center [data-a=challenge]');await tap('home')
  await tap('select:0')
  // A victory can also use walking. Test a deliberate warp separately from
  // the full raid, with the far fortification ready before the first touch.
  await tap('drills');await tap('practice:5')
  await page.waitForSelector('#targetbar button.warp',{timeout:2500})
  const pre=await view(()=>[player().x,player().y,player().warps,player().relay])
  assert.deepEqual(pre.slice(2),[0,0])
  await snap('warp-ready')
  await page.tap('#targetbar button.warp',{timeout:2500})
  const post=await view(()=>[player().x,player().y,player().warps,player().relay])
  assert.equal(post[2],1);assert(post[3]>5&&post[3]<=7)
  assert(Math.hypot(post[0]-pre[0],post[1]-pre[1])>240)
  await page.waitForTimeout(180);await snap('warp-landed')
  await page.tap('#center [data-a=challenge]')
  assert(await view(()=>{const r=document.querySelector('[data-a=home]').getBoundingClientRect();return r.width>0&&r.y>0&&r.bottom<innerHeight}))
  await tap('home')
  console.log(prefix,'explicit gate travel',pre,post)
  const [last,targets]=await war(page,prefix+'-raid')
  console.log(prefix,'touch battle',last,targets.map(v=>v[0]))
  assert.deepEqual([last[0],last[4],last[6],last[8]?.remaining],['won',4,2,0])
  assert(last[5]>0&&last[8].total>0)
  assert.deepEqual(targets.map(v=>v[0]).sort(),['-1-sol','-1-luna','0-call','0-ward','1-mask','2-heart','3-sweep'].sort())
  assert.deepEqual(errors,[])
 }finally{if(errors.length)console.error(errors);await b.close()}
}
;(async()=>{
 await test(chromium,process.env.TESTCHROME)
 if(process.argv.includes('--webkit'))await test(webkit,process.env.TESTWEBKIT)
})().catch(e=>{console.error(e);process.exitCode=1})
