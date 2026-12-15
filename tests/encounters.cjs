'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs')
const Battle=require('../sim.js'),{control}=require('./round.cjs'),{Heroes}=require('../data.js')
const T=require('../tactics.js'),B=require('../bounties.js')
const step=1/30
// Fixed seeds give reproducible comparisons without putting random fixtures into the shipped code.
function practice(hero,n){
 const rand=Math.random;let seed=hero+329*n
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 try{return Battle.practice({hero},n)}finally{Math.random=rand}
}
function play(m,quest){
 const p=m.P[0];let warnings=0,hazards=new Set()
 for(let frame=0;frame<=18010&&m.state==='play';frame++){
  if(frame%6===0){
   control(m,0,quest)
   const e=B.active(m)
   if(e){
    if(T.danger(m,p)&&!p.dashCD)m.action(0,['dash'])
    if(!p.techCD&&p.lv>=3&&Math.hypot(e.x-p.x,e.y-p.y)<313)m.action(0,['tech',e.x,e.y])
   }
  }
  m.tick(step)
  if(m.bountyId){
   assert(!m.objective)
   for(const h of m.hazards)if(h.owner===m.bountyId&&!hazards.has(h.id)){hazards.add(h.id);warnings++}
  }
 }
 assert.equal(m.state,'won',Heroes[p.hero].name+' '+(m.drill?.title||'정규')+' '+m.reason)
 assert.equal(m.bountyWins.length,m.drill?1:3,Heroes[p.hero].name+' missed '+JSON.stringify(m.bountyLog))
 if(quest){
  assert.equal(m.seals,3);assert.equal(m.gates,4);assert.equal(m.reward.length,8);assert.deepEqual(p.ranks,[5,5,5,3])
 }
 return {hero:p.hero,trial:m.drill?.n,hp:m.hp,t:+m.t.toFixed(2),warnings,seconds:m.bountyLog.map(r=>+r.seconds.toFixed(2))}
}
let campaign=[],trials=[]
for(let h=0;h<Heroes.length;h++){
 campaign.push(play(new Battle([{hero:h}],{seed:55}),true))
 for(let n=6;n<9;n++)trials.push(play(practice(h,n),false))
}
const range=rows=>[Math.min(...rows),Math.max(...rows)]
const times=B.names.map((e,i)=>[e.name,range(campaign.map(m=>m.seconds[i])),range(trials.filter(g=>g.trial===6+i).map(v=>v.seconds[0]))])
fs.mkdirSync('output',{recursive:true})
fs.writeFileSync('output/encounters.json',JSON.stringify({times,campaign,trials},null,2))
console.log('All 22 regular campaigns with 8 challenges and 3 bounties & 66 individual drills passed.',times)
