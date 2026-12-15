'use strict'
// Play a full game through the mobile surface. Only read the battle and layout
// when deciding what to tap. Never send game commands or change a stat here.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4173/',squad=process.argv.includes('--eight'),pair=squad||process.argv.includes('--coop')
const realtime=pair||process.argv.includes('--realtime')
const tag=process.env.RUNNAME||(squad?'eight':pair?'coop':realtime?'mobile':'fast')
const path='output/touch-'+tag
if(require.main===module)fs.mkdirSync(path,{recursive:true})
function observe(){
 if(!m)return {state:'lost',reason:'not in game'}
 const p=player(),center={x:480,y:270},d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const screen=(e)=>({x:Math.round(e.x*innerWidth/960),y:Math.round(e.y*innerHeight/540)})
 const at=b=>{if(!b||b.disabled)return null;const r=b.getBoundingClientRect(),x=r.x+r.width*.5,y=r.y+r.height*.5;return document.elementFromPoint(x,y)?.closest('button')===b?{x,y}:null}
 const point=e=>{
  for(const [x,y] of [[0,0],[-18,0],[18,0],[0,22],[0,-22],[-22,14],[22,14],[0,32],[0,-34],[-33,0],[34,0]]){
   const q={x:e.x+x,y:e.y+y},v=screen(q)
   if(document.elementFromPoint(v.x,v.y)===canvas&&targetAt(q)===e.id)return v
  }
 }
 const data={state:m.state,t:+m.t.toFixed(2),reason:m.reason,hp:m.hp,life:p.hp,kills:m.kills,lv:p.lv,rank:p.ranks,charge:p.cool[2],tech:p.techCD,awards:m.reward,encounters:m.bountyWins,seal:m.seals,gates:m.gates,stage:m.stage,blocks:m.blocks,sweep:m.sweep,
 posts:m.captures,hero:p.hero,slot:p.i,team:m.P.length,level:m.keep.levels,ranks:p.stats,trained:p.trained,links:p.links,evades:p.evaded,relic:p.relic,pets:p.pets.length,bag:p.bag,position:[p.x,p.y],wood:p.timber,coins:p.gold,menu,training:p.training}
 const act=(id,pos=null,more=null)=>({...data,id,pos,more})
 const tap=sel=>act(sel,at(document.querySelector(sel)))
 if(m.state!=='play')return data
 if(menu)return act('menu')
 if(p.death)return data
 const mob=m.mob.filter(e=>e.hp>0&&e.kind&&!e.held&&e.kind!=='chase'&&e.kind!=='double')
 const tb=document.querySelector('#targetbar button')
 if(m.final)return tap('[data-a="sweep"]')
 let e=mob.find(e=>e.kind===(me?'call':'ward'))||mob.find(e=>e.kind===(me?'luna':'sol'))||mob.find(e=>!e.aux)||m.get(m.bountyId)||mob.find(e=>e.kind==='captain')||mob.find(e=>['fort','wild'].includes(e.kind))
 if(e){
  data.event=e.kind;data.hpBoss=Math.round(100*e.hp/e.max)
  const card=at(document.querySelector('[data-a="order:'+e.id+'"]'))
  const dest=orderDest(p,e),warp=Siege.portal(m,p,e)
  const target=point(e)
  const circle=m.quest?.ring
  if(e.side&&circle&&d(p,circle)>circle.r&&!p.to)return tap('[data-a="duel"]')
  if(card&&(warp||dest)){
   if(!p.to||warp||dest&&d(p.to,dest)>30)return act('approach',card)
   return data
  }
  if(Tactics.danger(m,p)&&p.dashCD<=0&&!Siege.guardian(e)&&!['gate1','mask'].includes(e.kind))return tap('#dash')
  if(!card&&(!Tactics.isOpen(p,e)||d(p,e)>Battle.range(p)+e.size-1)){
   if(p.pursuit?.id===e.id&&p.pursuit.move)return data
   if(target&&!p.to)return act('pursue',target)
   if(!p.to||d(p.to,e)>135){
    const q={x:e.x+(480-e.x)*.18,y:e.y+(270-e.y)*.18}
    return act('run',screen(q))
   }
   return data
  }
  if(['mask','gate4','gate2'].includes(e.kind)&&!e.window&&!e.open)return data
  if(Siege.guardian(e)&&!e.warn&&e.cast<1.28&&!e.stun)return data
  if((card||target)&&p.cool[0]<.14)return act(card?'attack':'field',card||target)
  if(p.lv>=6&&!p.cool[2]&&(!['gate1','gate2','gate3','gate4','mask'].includes(e.kind)||e.open)){
   const o=at(document.getElementById('moon')),r=d(p,e)||1
   if(o){
    const dx=(e.x-p.x)*innerWidth/960,dy=(e.y-p.y)*innerHeight/540,n=Math.hypot(dx,dy)||1
    const span=Math.min(60,Math.max(16,10+50*r/390))
    return act('ult',o,{x:o.x+dx*span/n,y:o.y+dy*span/n})
   }
  }
  if(p.lv>=3&&!p.techCD)return tap('#tech')
  if(p.lv>=2&&!p.cool[1]&&!document.querySelector('#aux').classList.contains('waiting'))return tap('#aux')
  return data
 }
 if(d(p,center)>99&&!p.to)return tap('[data-a="back"]')
 if(Tactics.danger(m,p)&&!p.dashCD)return tap('#dash')
 if(p.training<0)return act('training')
 if(!me&&m.t<17&&!m.booking&&!m.attempt.includes(0))return act('book')
 if(p.lv>=6&&!p.trait)return act('trait')
 if(p.relic<0&&p.gold>=Tactics.recipe(p,p.wish).cost)return act('forge')
 if(!p.pets.length&&p.gold>=Battle.cost(p,0).g)return act('mix')
 for(const n of [0,1]){
  const fee=Citadel.buildPrice(m,n)
  if(fee&&(!n||m.captures)&&p.timber>=fee)return act('build',null,n)
 }
 if(!me&&!m.quest&&!m.objective&&m.t<417&&m.siege===10){
  for(const n of [4,5,6,7,1,2,3])if(m.eligible(p,n)&&m.missionGap(n))return act('ask',null,n)
 }
 if(p.cool[0]<.15&&Tactics.quickTarget(m,p))return tap('#aim')
 if(p.lv>=3&&!p.techCD&&Tactics.quickTarget(m,p))return tap('#tech')
 if(p.lv>=2&&p.lastSkill&&!p.cool[1]&&!document.getElementById('aux').classList.contains('waiting'))return tap('#aux')
 return data
}
async function run(p,i){
 const session=await p.context().newCDPSession(p)
 const press=(pnt,t)=>session.send('Input.dispatchTouchEvent',{type:'touch'+t,touchPoints:pnt?[{x:pnt.x,y:pnt.y,id:1,radiusX:1,radiusY:1}]:[]})
 async function drag(a,b){await press(a,'Start');await press(b,'Move');await press(null,'End')}
 const count={},seen=new Set()
 let last=-1,next=0,stale=0
 const tally=a=>count[a]=(count[a]||0)+1
 const ctl=async a=>{
  const sel=a.startsWith('#')?a:(a.endsWith(':')?'[data-a^="'+a+'"]':'[data-a="'+a+'"]')
  await p.locator(sel+':visible').first().tap({timeout:1100})
  tally(a)
  if(realtime)await p.waitForTimeout(125)
 }
 const type=async()=>p.evaluate(()=>menu)
 const close=async()=>{const k=await type();if(k&&k!=='result')await ctl('close')}
 const start=Date.now()
 while(Date.now()-start<690000){
  const v=await p.evaluate(observe)
  const key=v.event?String(v.stage||'')+'-'+v.event:v.stage===3?'sweep':null
  if(key&&!seen.has(key)){
   seen.add(key)
   if((!squad||i===0||i===4)&&['gate3','gate4','sol','luna','sweep','ward','mask','call','bounty','heart'].includes(v.event||key))await p.screenshot({path:path+'/'+i+'-'+key+'.png'})
  }
  if(v.t>=next||v.state!=='play'){
   if(squad)assert.equal(v.slot,i)
   const wall=(Date.now()-start)/1000
   fs.writeFileSync(path+'/'+i+'.json',JSON.stringify({wall,...v,count,seen:[...seen]},null,2))
   console.log(i,v.t,v.state,v.hp,v.event||'',v.awards?.length,v.gates,v.blocks,v.stage,v.reason)
   next+=20
  }
  if(v.t===last){if(++stale>25)throw Error('Game unresponsive')}else stale=0
  last=v.t
  if(v.state!=='play'){
   await p.waitForTimeout(350);await p.screenshot({path:path+'/'+i+'-end.png'})
   assert.equal(v.state,'won',v.reason)
   assert.equal(v.sweep.remaining,0)
   assert.deepEqual(v.rank,[5,5,5,3]);assert.equal(v.gates,4);assert.equal(v.seal,3)
   assert(v.relic>=0&&v.pets&&v.encounters.length>0)
   assert(count.ult>0&&count['#tech']>0)
   return
  }
  try{
   if(v.id==='menu')await close()
   else if(v.id==='training'){await ctl('#left [data-a=status]');await ctl('trainingPicker');await ctl('training:3')}
   else if(v.id==='book'){await ctl('#center [data-a=challenge]');await ctl('ask:0');await ctl('book:0')}
   else if(v.id==='ask'){await ctl('#center [data-a=challenge]');await ctl('ask:'+v.more);await ctl('accept:'+v.more)}
   else if(v.id==='build'){
    await ctl('mission');await ctl('keep')
    // A teammate may already have built this level between opening the two panels.
    const price=[2,3,4][v.level[v.more]],action='fortify:'+v.more+':'+price
    if(await p.locator('[data-a="'+action+'"]:visible:enabled').count())await ctl(action)
    else tally('teammate-built')
    await close()
   }
   else if(v.id==='trait'){await ctl('#left [data-a=status]');await ctl('trait:2');await close()}
   else if(v.id==='forge'){await ctl('planned');await ctl('forge:')}
   else if(v.id==='mix'){await ctl('recipe');if(await type()==='formula')await ctl('mix:')}
   else if(v.id&&v.pos){
    if(v.id==='run')await drag({x:385,y:190},v.pos)
    else if(v.id==='ult')await drag(v.pos,v.more)
    else await p.touchscreen.tap(v.pos.x,v.pos.y)
    tally(v.id)
   }
  }catch(err){
   tally('retry')
   console.log(i,v.t,v.id,err.message.split('\n')[0])
   if(count.retry>8)throw err
   await close()
  }
  if(!realtime)await p.evaluate(()=>window.advanceTime(620))
  else await p.waitForTimeout(v.id?450:275)
 }
 throw Error('No result')
}
module.exports={observe}
if(require.main===module)(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.TESTCHROME})
 const errors=[]
 try{
  const pages=await Promise.all((squad?[0,8,4,5,13,12,1,18]:pair?[0,8]:[0]).map(async id=>{
   const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390}})
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto(url);await p.waitForFunction(()=>Art.images.every(t=>t.naturalWidth))
   await p.tap('[data-a="select:'+id+'"]')
   return p
  }))
  const [a,...peers]=pages,tap=(p,k)=>p.tap('[data-a="'+k+'"]:visible')
  if(pair){
   await tap(a,'coop');await tap(a,'roomop:make')
   await a.waitForSelector('[data-a="roomop:begin"]')
   const code=await a.evaluate(()=>net.id)
   for(const b of peers){
    await tap(b,'coop');await tap(b,'roomop:join:'+code);await tap(b,'roomop:ready')
   }
   await a.waitForFunction(n=>net.room.players.length===n&&net.room.players.slice(1).every(v=>v.ready),pages.length)
   await a.screenshot({path:path+'/room.png'})
   await tap(a,'roomop:begin')
  }else await tap(a,'start')
  await Promise.all(pages.map(p=>p.waitForFunction(()=>m?.state==='play')))
  await Promise.all(pages.map(run))
  const status=await Promise.all(pages.map(page=>page.evaluate(()=>[m.state,m.t,m.hp,m.kills,m.captures,m.gates,m.blocks,m.sweep.remaining,m.reward.length,m.P.length])))
  for(const r of status)assert.deepEqual(r,status[0])
  console.log('Agreed final status',...status[0])
  for(const page of pages)assert(await page.evaluate(()=>{
   const actions=[...document.querySelectorAll('.resultActions button')]
   return actions.length>0&&actions.every(b=>{
    const r=b.getBoundingClientRect()
    return r.y>=0&&r.bottom<=innerHeight&&document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5)?.closest('button')===b
   })
  }))
  if(!pair){
   await tap(a,'endless')
   await a.waitForFunction(()=>m.endlessAt&&m.state==='play'&&m.wave===1)
   await tap(a,'settings');await tap(a,'pause');await tap(a,'saveExit')
   await a.reload();await a.waitForFunction(()=>Art.images.every(t=>t.naturalWidth))
   await tap(a,'restore');assert(await a.evaluate(()=>m.endlessAt&&m.wave===1&&player().lv===20&&!m.final))
   await tap(a,'settings');await tap(a,'quit');await tap(a,'home')
   assert(await a.evaluate(()=>!previousRun&&records.length===1))
  }else for(const page of pages)await tap(page,'home')
  assert.deepEqual(errors,[])
  console.log('Full touch campaign passed',tag)
 }finally{
  if(errors.length)console.error(errors)
  await browser.close()
 }
})().catch(e=>{console.error(e);process.exitCode=1})
