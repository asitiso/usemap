'use strict'
// Volunteer fights share the same clock as the main siege. Nothing here can win or lose the campaign.
const Bounties=(()=>{
 const T=typeof module!=='undefined'?require('./tactics.js'):Tactics
 const names=[
  {name:'황동집게',start:38,seconds:18,hp:2840,level:5,color:'#ffb578',hint:'발밑 붉은 원에서 탈출',reward:'선택권 1장',mark:'동종',second:'고리 안쪽으로'},
  {name:'비단잉룡',start:280,seconds:20,hp:23800,level:15,color:'#ffdf79',hint:'잉룡 가까이 붙기',reward:'25G',mark:'금비늘',second:'금빛 광선 옆으로'},
  {name:'뇌운기린',start:435,seconds:20,hp:42200,level:20,color:'#a4d9ff',hint:'돌진선 옆으로',reward:'월석 1개',mark:'뇌옥',second:'번개가 닿기 전 회피'}
 ]
 const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
 const home={x:480,y:270}
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
 const field=q=>{
  const x=clamp(q.x,155,805)
  // Leave both mirrorable thumb clusters clear, even with the extra consumable.
  return {x,y:clamp(q.y,Math.abs(x-480)<185?195:166,Math.abs(x-480)>142?276:365)}
 }
 const at=(a,b,r)=>{
  const d=dist(a,b)||1
  return {x:a.x+(b.x-a.x)*r/d,y:a.y+(b.y-a.y)*r/d}
 }
 function init(m){
  m.bountyIndex=0;m.bountyId=0;m.bountyWins=[];m.bountyLog=[]
 }
 function active(m){return m.bountyId?m.get(m.bountyId):null}
 function spawn(m,i){
  const cfg=names[i]
  // Test several positions so a fresh bounty does not hide an existing objective.
  let q,max=-Infinity
  for(let n=0;n<8;n++){
   const angle=m.rotation+i*2.19+n*Math.PI/4,c=Math.cos(angle)
   const spot=field({x:480+Math.sign(c||1)*(150+118*Math.abs(c)),y:251+88*Math.sin(angle)})
   let clearance=180
   for(const e of m.mob)if(e.kind&&e.hp>0)clearance=Math.min(clearance,dist(spot,e))
   for(const p of m.P)clearance=Math.min(clearance,dist(spot,p))
   if(clearance>max){max=clearance;q=spot}
   if(max>=140)break
  }
  const e=m.boss('bounty',q,cfg.hp,cfg.name,{aux:true,open:true,size:45,bounty:i,cast:.64,counter:0,
    since:m.t,end:m.t+cfg.seconds,casts:0,rage:false})
  m.bountyId=e.id;m.bountyIndex=i+1
  m.effect('ultimate',e,cfg.color,110,.66)
  T.cue(m,'siege')
  return e
 }
 function tick(m){
  if(m.endlessAt||m.final||m.drill&&(m.drill.n<6||m.drill.n>8))return
  if(m.drill&&m.bountyIndex!==m.drill.n-6)return
  // Skip old windows when a replay or fixture starts in the middle of the game.
  let cfg=names[m.bountyIndex]
  while(cfg&&m.t>=cfg.start+cfg.seconds)cfg=names[++m.bountyIndex]
  if(cfg&&m.t>=cfg.start&&!m.bountyId&&!m.objective)spawn(m,m.bountyIndex)
 }
 function hint(e){
  const cfg=names[e.bounty]
  if(e.counter>0)return '약점 노출 · 피해 +60%'
  return e.second?cfg.second:cfg.hint
 }
 function defend(m,e,dt){
  if(m.t>=e.end){
   e.hp=0;e.warn=null;m.bountyId=0
   m.hazards=m.hazards.filter(h=>h.owner!==e.id)
   m.bountyLog.push({i:e.bounty,seconds:m.t-e.since,won:false})
   m.effect('ring',e,'#b4c5e3',84)
   m.note(e.title+' 퇴각 · 수비는 계속됩니다')
   return
  }
  e.counter=Math.max(0,e.counter-dt)
  if(e.warn||e.stun>0)return
  if(!e.rage&&e.hp<e.max*.5){
   e.rage=true;m.effect('ring',e,'#ff9975',103,.52)
   e.cast=Math.min(e.cast,.95);e.freshPhase=true
  }
  const p=m.P.reduce((best,v)=>!v.death&&(!best||dist(e,v)<dist(e,best))?v:best,null)
  if(!p)return
  e.cast-=dt
  if(e.cast>0){
   if(e.bounty===1&&e.counter===0&&!e.root){
    const angle=Math.atan2(e.y-270,e.x-480)+dt*(e.slow>0?.13:.28)
    const spot=field({x:480+226*Math.cos(angle),y:270+176*Math.sin(angle)})
    Object.assign(e,at(e,spot,Math.min(48*dt,dist(e,spot))))
   }
   return
  }
  if(dist(e,p)>440)return
  const second=e.second=e.rage&&(e.freshPhase||!e.second)
  e.freshPhase=false
  const wind=(m.easy?1.58:m.spicy?1.02:1.28)-(e.rage?.12:0)
  const cast=(kind,target,r,dmg,more)=>T.forecast(m,e,kind,target,r,wind,dmg,more)
  e.casts++
  if(e.bounty===0){
   if(second)cast('ring',e,232,25,{inner:86})
   else cast('disk',p,87,21)
  }else if(e.bounty===1){
   if(second)cast('line',at(e,p,405),48,28)
   else cast('ring',e,275,26,{inner:96})
  }else if(second)cast('disk',p,96,32,{chill:true})
  else{
   // Keep the entire rush collinear with the telegraphed target, including players on the HQ.
   // Push the landing point beyond the HQ instead of bending the hit area around it.
   const d=dist(e,p)
   const dir=d>1?{x:(p.x-e.x)/d,y:(p.y-e.y)/d}:{x:e.x>=480?-1:1,y:0}
   const extra=(v,c,low,high)=>Math.abs(v)<1e-7?Infinity:Math.max(0,((v>0?high:low)-c)/v)
   const room=Math.min(extra(dir.x,p.x,15,945),extra(dir.y,p.y,17,523))
   const extend=n=>({x:p.x+dir.x*Math.min(room,n),y:p.y+dir.y*Math.min(room,n)})
   let spot=extend(54)
   if(dist(spot,home)<89)spot=extend(238)
   cast('rush',spot,48,32)
  }
  e.cast=e.rage?1.68:2.37
 }
 function defeated(m,p,e){
  const i=e.bounty,cfg=names[i]
  if(m.bountyWins.includes(i)||m.bountyId!==e.id)return
  m.bountyId=0;m.bountyWins.push(i)
  m.bountyLog.push({i,seconds:m.t-e.since,won:true,by:p.i})
  m.hazards=m.hazards.filter(h=>h.owner!==e.id)
  e.warn=null
  for(let a of m.P){
   a.xp+=15
   if(!i)a.ticket++
   if(i===1)a.gold+=25
   if(i===2)a.moon++
  }
  T.banner(m,e.title+' 격파',cfg.mark+' 획득 · 전원 '+cfg.reward,cfg.color,-1,2.5)
  T.cue(m,'capture');m.effect('ultimate',e,cfg.color,127,.54)
 }
 return {names,init,active,tick,spawn,defend,defeated,hint}
})()
if(typeof module!=='undefined')module.exports=Bounties
