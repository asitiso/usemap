'use strict'
// Real-time and deterministic campaigns share the same touch commands and the same live recipe quotes.
const {control}=require('./round.cjs'),Bonds=require('../bonds.js'),T=require('../tactics.js'),Skills=require('../skills.js')
function equip(m,i,queue){
 const a=m.P[i]
 if(a.manualSkills&&a.points){
  const n=Skills.recommended(a)
  if(n!=null)queue.push(['learn',n,a.ranks[n]])
 }
 if(a.death)return
 const types=i<6?Bonds.pairs[i].types:[i===6?3:5]
 if(i<6&&a.bondGoal!==i)queue.push(['bondPlan',i])
 const need=types.find(n=>!Bonds.inside(a,n))
 if(a.choices)queue.push(['treasure',i===1?2:1])
 if(need!==undefined){
  const c=Bonds.cost(a,need)
  if(a.gold>=c.g)queue.push(['mix',need,c.g,c.signature])
 }else if(a.pets[0]?.level===1&&a.moon){
  const c=Bonds.cost(a,a.pets[0].type,true)
  if(a.gold>=c.g)queue.push(['up',0,1+i%2,c.signature])
 }else if(!a.ascended&&a.pets[0]?.level===2&&a.gold>=90&&a.moon>=2){
  const type=a.pets[0].type
  if(i<3&&Bonds.mate(a,type))queue.push(['ascend',0,type,'p1'])
  else if(i>=3&&a.token)queue.push(['limit',0,type])
 }
 const captured=Object.create(m),next=[]
 captured.action=(_,v)=>next.push(v)
 if(!a.dashCD&&T.danger(m,a))queue.push(['dash'])
 else control(captured,i,!i)
 for(const v of next){
  if(v[0]==='mix'||v[0]==='treasure')continue
  if(v[0]==='stat'&&(need!=null||!a.ascended&&a.gold<125))continue
  queue.push(v)
 }
 if(a.lv>2&&!a.techCD){
  const e=m.get(m.bountyId)||T.quickTarget(m,a)
  if(e&&Math.hypot(a.x-e.x,a.y-e.y)<=320)queue.push(['tech',e.x,e.y])
 }
}
function model(){
 const Battle=require('../sim.js')
 for(const seed of [1738,428,7994,400]){
  const m=new Battle(Array.from({length:8},(_,i)=>({hero:i,manualSkills:i===7,rune:i%3,wish:i%6})),{seed})
  const next=m.P.map(()=>0)
  for(let step=0;step<18006&&m.state==='play';step++){
   for(let j=0;j<8;j++)if(next[j]<=m.t){
    const arr=[];equip(m,j,arr)
    for(const cmd of arr)m.action(j,cmd)
    next[j]=m.t+.3+j*.013
   }
   m.tick(1/30)
  }
  console.log(seed,m.state,m.reason,m.t,m.hp,m.bountyWins,m.reward,m.P.map(v=>[v.foundMask,v.deeds,v.pets.map(u=>u.level).join(),v.ranks.join()]))
 }
}
if(require.main===module)model()
module.exports={equip}
