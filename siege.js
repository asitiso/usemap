'use strict'
// Shared by the offline battle and the authoritative room. A liberated gate shortens
// the return trip across the field. No combat step, purchase or travel pauses the clock.
const Siege=(()=>{
 const T=typeof module!=='undefined'?require('./tactics.js'):Tactics
 const {Schedule:S}=typeof module!=='undefined'?require('./data.js'):GD
 const home={x:480,y:270}
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const point=a=>({x:a.x,y:a.y})
 const guardian=e=>e.kind==='luna'||e.kind==='sol'
 const hostile=e=>e.hp>0&&!['wild','chase','double'].includes(e.kind)
 const endTarget=e=>guardian(e)||['call','ward','mask','heart'].includes(e.kind)
 const label=['지휘부 격파','가면 장수','근원 파괴','잔당 소탕','전장 수복']
 function init(m){
  m.front=[];m.sweep=null;m.breachTime=null;m.commandTime=null;m.blocks=0
  for(let p of m.P){p.relay=0;p.warps=0;p.blocks=0;p.pursuit=null}
 }
 function phase(m){
  if(m.endlessAt)return '무한 수비'
  if(m.stage===-1)return '월식문 돌파'
  return label[m.stage]||'달등 수비'
 }
 function gates(m,won=false){
  // Always reachable on an ultra-wide phone. The two flanks trade places each run.
  let flip=m.rotation<Math.PI?-1:1,dir=Math.sin(m.rotation*3)<0?-1:1
  m.front=[-1,1].map((s,k)=>({x:480+flip*s*260,y:220+dir*s*6,lit:won,kind:k?'luna':'sol'}))
 }
 function open(m){
  m.schedule=S.length;m.objective={type:'call',end:600};m.breachTime=m.t;m.stage=-1
  gates(m)
  for(const g of m.front){
   const e=m.boss(g.kind,point(g),(g.kind==='sol'?14900:12900)*(m.easy?.65:1),null,{size:39,cast:g.kind==='sol'?1.4:2.35})
   g.owner=e.id
  }
  m.note('월식문이 열렸습니다 · 가까이 가서 기술로 차단')
  T.cue(m,'siege')
 }
 function start(m){
  if(!m.front.length)gates(m,true)
  m.stage=0;m.commandTime=m.t;m.callIn=0
  const [a,b]=m.front
  m.boss('call',point(a),4350,null,{armor:2200*m.factor()})
  m.boss('ward',point(b),3700,null,{armor:(640+970*m.posts.filter(z=>!z.captured).length)*m.factor()})
  m.note('지휘부 진입 · 먼 상대의 이름을 탭하면 관문 이동')
 }
 function drop(m,e){
  const g=m.front.find(v=>v.owner===e.id)
  if(!g||g.lit)return
  g.lit=true;m.effect('ultimate',g,'#9affdf',118,.65)
  m.note(e.title+' 격파 · 달문 탈환')
  for(const p of m.P){p.hp=p.death?0:Math.min(p.max,p.hp+18)}
 }
 function guardianTick(m,e,dt){
  if(!e.open&&m.P.some(p=>!p.death&&dist(p,e)<=114)){
   e.open=true;m.effect('ring',e,'#99f6ff',114,.38)
  }
  e.cast-=dt
  if(e.stun>0||e.warn||e.cast>0)return
  const wind=m.easy?2.55:m.spicy?1.52:2.02
  if(e.kind==='sol')T.forecast(m,e,'disk',home,104,wind,26,{base:m.easy?2:5})
  else T.forecast(m,e,'ring',e,245,wind,26,{inner:113})
  e.cast=wind+2.65
 }
 function heal(m,e){
  if(e.kind!=='luna'||m.easy)return
  const ally=m.mob.find(v=>v.hp>0&&v.kind==='sol')||e
  const amount=Math.min(ally.max-ally.hp,ally.max*.095)
  if(amount>0){
   ally.hp+=amount
   m.effect('beam',e,'#f8c2ff',6,.42,ally)
   m.effect('title',ally,'#c3ffcf',16,.72,null,'달빛 회복')
  }
 }
 function hit(m,p,e,n,skill){
  if(dist(e,p)>114||p.death)return e.open||m.easy?n:n*.28
  e.open=true
  if(skill&&e.warn){
   T.cancel(m,e);e.stun=1.95;m.blocks++;p.blocks++
   m.effect('title',e,'#affeef',18,.8,null,'주문 차단')
   T.cue(m,'dodge',p)
  }
  return n*(e.stun>0?1.78:1.34)
 }
 function advance(m){
  if(m.objective?.type!=='call'||m.endlessAt||m.final)return
  if(m.stage===-1&&m.front.every(g=>g.lit)){
   start(m)
  }else if(m.stage===0&&!m.mob.some(e=>(e.kind==='call'||e.kind==='ward')&&e.hp>0)){
   m.stage=1
   m.boss('mask',{x:740,y:222},m.easy?8100:13600,null,{layers:m.key?1:2})
   m.note('가면 장수 · 금빛 약점을 공격')
  }else if(m.stage===1&&!m.mob.some(e=>e.kind==='mask'&&e.hp>0)){
   m.stage=2
   m.boss('heart',{x:220,y:222},m.easy?3800:6300)
   // The garrison is on the field before the core dies. No units spawn after it falls.
   for(let i=0;i<12;i++){
    const e=m.grunt(i%3===1?2:0,(m.rotation/(Math.PI*2)+i/12)%1,.89)
    e.tag=true
   }
   m.note('근원에 기술을 적중시켜 증원을 끊으세요')
  }
 }
 function stop(m){
  m.final=true;m.stage=3;m.timers=[]
  // An unclaimed enemy site becomes a vulnerable, non-producing ruin.
  for(const e of m.mob)if(e.kind==='fort'&&e.hp>0){
   e.open=true;e.hp=Math.min(e.hp,e.max*.24);e.warn=null
  }
  m.sweep={start:m.t,total:m.mob.filter(hostile).length,remaining:0,done:null}
  m.sweep.remaining=m.sweep.total
  m.note('증원 차단 · 금빛 별이 뜬 적부터 소탕')
  T.cue(m,'siege')
 }
 function cleared(m){
  if(!m.final||!m.sweep)return false
  m.sweep.remaining=m.mob.filter(hostile).length
  if(m.sweep.remaining)return false
  m.sweep.done=m.t;m.stage=4;return true
 }
 function next(m,p){
  if(!m.final||!m.sweep)return null
  // Prioritize enemies about to hit home. Already captured enemies still count
  // until the skill releases or defeats them, but cannot receive a target order.
  let best=null,cost=Infinity
  for(let e of m.mob)if(hostile(e)&&!e.held){
   const s=dist(e,home)*(e.kind==='fort'?2:1)+dist(e,p)*.21
   if(s<cost){best=e;cost=s}
  }
  return best
 }
 function portal(m,p,e){
  if(!e||p.relay>0||p.dash||p.death||!m.front.length||m.endlessAt||dist(p,e)<300)return null
  let best=dist(p,e)-142,found=null
  for(const g of m.front)if(g.lit&&dist(g,e)<best){found=g;best=dist(g,e)}
  return found
 }
 function transit(m,p,e){
  const g=portal(m,p,e)
  if(!g)return false
  m.effect('ring',p,'#a5ffff',76,.45)
  p.x=g.x+(g.x<480?45:-45);p.y=g.y+25
  p.relay=m.key?4:7;p.warps++;p.inv=Math.max(p.inv,.68)
  p.to=null;p.queued=null;p.safeRoute=null;p.target=e.id;p.face=p.x>e.x?-1:1
  m.effect('ring',p,'#99ffef',98,.51)
  T.cue(m,'dodge',p)
  return true
 }
 function reset(m){
  m.front=[];m.stage=undefined
  for(let p of m.P){p.relay=0;p.pursuit=null}
 }
 return {init,phase,guardian,endTarget,open,start,hit,drop,guardianTick,heal,advance,stop,cleared,next,portal,transit,reset}
})()
if(typeof module!=='undefined')module.exports=Siege
