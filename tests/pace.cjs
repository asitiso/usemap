'use strict'
// Bot with deliberately infrequent decisions. Exercises the fight at a relaxed tap cadence.
const Battle=require('../sim.js'),T=require('../tactics.js'),{Heroes}=require('../data.js')
const home={x:480,y:270},d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function run({hero=0,seed=142,mode='정규',tier=1,interval=1.2,safe=true,spend=true,patrol=true,tech=true,hunt=true}={}){
 const m=new Battle([{hero,rune:hero%3,wish:hero%6}],{seed,mode,tier}),p=m.P[0]
 let i=0,dying=0,lowestBase=100,high=0,inputs=0
 function decide(){
  const act=(...args)=>{m.action(0,args);inputs++}
  if(p.death)return
  if(safe&&T.danger(m,p)&&!p.dashCD)return act('dash')
  const priority=m.mob.filter(e=>e.hp>0&&e.kind&&!e.aux&&!['chase','double'].includes(e.kind))
  const o=priority.find(e=>e.kind==='ward')||priority[0]
  const boss=o||hunt&&m.get(m.bountyId)||m.mob.find(e=>e.kind==='captain')||patrol&&m.mob.find(e=>e.kind==='fort'||e.kind==='wild')
  if(boss){
   const e=boss,r=d(home,e)||1,f=e.kind==='gate1'?65:-70
   const dest={x:e.x+f*(e.x-480)/r,y:e.y+f*(e.y-270)/r}
   if(d(p,dest)>38&&(!p.to||d(p.to,dest)>64))return act('go',dest.x,dest.y)
   if(e.kind==='gate1'&&!e.open&&d(p,dest)>39)return
   if(!e.open&&['gate2','gate4','mask'].includes(e.kind)&&!e.window)return
   if(p.cool[0]<.2)return act('hit',e.id)
   if(!p.cool[2]&&p.lv>=6)return act('ult',e.x,e.y)
   if(tech&&!p.techCD&&p.lv>=3)return act('tech',e.x,e.y)
   if(!p.cool[1]&&p.lv>=2)return act('sub')
   return
  }
  if(d(p,home)>97&&!p.to)return act('go',480,343)
  if(spend){
   const bill=T.recipe(p,p.wish),c=Battle.cost(p,0)
   if(p.relic<0&&p.gold>=bill.cost)return act('forge',p.wish,bill.cost)
   if(!p.pets.length&&p.gold>=c.g)return act('mix',0,c.g,c.signature)
   if(!p.trait&&p.lv>=6)return act('trait',2)
   if(p.relic>=0&&!T.kit(p,0)&&p.gold>=40)return act('buy',0)
   if(p.relic>=0&&p.gold>=90)return act('wisdom',Math.floor(p.gold/90))
  }
  if(p.cool[0]<.2&&T.quickTarget(m,p))return act('aim')
  if(tech&&p.lv>=3&&!p.techCD&&T.quickTarget(m,p))return act('tech')
  if(p.lv>=2&&p.lastSkill&&p.cool[1]<=0)return act('sub')
  if(p.lv>=6&&!p.cool[2]&&m.live>=40)return act('ult',home.x,home.y)
 }
 let next=0
 while(i++<18100&&m.state==='play'){
  if(m.t>=next){decide();next=m.t+interval}
  m.tick(1/30);high=Math.max(high,m.live);lowestBase=Math.min(lowestBase,m.hp);if(p.death)dying++
 }
 return {hero:Heroes[hero].name,mode,tier,seed,interval,safe,spend,patrol,tech,hunt,won:m.state==='won',bounties:m.bountyWins.slice(),end:m.state==='won'?'승리':m.reason,t:Math.round(m.t),base:Math.round(lowestBase),high,inputs,downs:Math.ceil(dying/150),posts:m.captures,dodge:p.evaded,links:p.links,precision:p.precision}
}
module.exports={run}
if(require.main===module){
 const results=[]
 for(const hero of [0,1,3,7,8,10,12,15,18,21]){
  for(const mode of ['입문','정규','극한'])results.push(run({hero,seed:716+hero*9,mode,interval:1.25,tier:mode==='극한'?7:1}))
 }
 for(const a of [{safe:false},{spend:false},{patrol:false},{interval:2.4},{interval:.7}])results.push(run(a))
 console.table(results)
}
