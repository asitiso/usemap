'use strict'
const {control,run}=require('./round.cjs'),assert=require('node:assert/strict'),Battle=require('../sim.js'),{Heroes}=require('../data.js')
const fs=require('node:fs')
fs.mkdirSync('output',{recursive:true})
let drills=0,combos=0
const rounds=[],durations=[]
for(const {id:hero,name} of Heroes){
 for(let n=0;n<6;n++){
  let x=hero+1+n*442
  // Deterministic practice spawn layouts for regression. No changes to the production code.
  const rand=Math.random
  Math.random=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)
  let m
  try{m=Battle.practice({hero},n)}finally{Math.random=rand}
  let step=0
  while(m.state==='play'&&step++<2750){
   if(step%6===0)control(m,0)
   m.tick(1/30)
  }
  assert.equal(m.state,'won',name+' practice '+n+' '+m.reason)
  drills++
 }
 const m=new Battle([{hero}],{seed:55})
 let started=0
 for(let j=0;j<=18000&&m.state==='play';j++){
  let prev=m.quest
  if(j%6===0)control(m,0,true)
  if(!prev&&m.quest)started=m.t
  m.tick(1/30)
  if(prev&&!m.quest)durations.push({name,n:prev.n,seconds:+(m.t-started).toFixed(2)})
 }
 assert.equal(m.state,'won',name+' '+m.reason)
 assert.equal(m.reward.length,8,name+' '+JSON.stringify(m.reward))
 assert.equal(m.P[0].lv,20);assert.equal(m.seals,3);assert.equal(m.gates,4)
 rounds.push({name,seed:55,t:m.t,state:m.state,posts:m.captures,invaders:m.captains,lv:m.P[0].lv,quests:m.reward,kills:m.kills,links:m.P[0].links})
}
const more=[]
for(const players of [2,4,6,8]){
 const row=run(0,'정규',true,players,45)
 assert.equal(row.state,'won')
 assert.equal(row.quests,8)
 more.push(row)
}
let dodges=0
const T=require('../tactics.js')
for(const rune of [0,1,2])for(const kind of ['disk','ring','line']){
 for(let i=0;i<60;i++){
  const m=new Battle([{hero:0,rune}],{seed:901}),p=m.P[0]
  m.mob=[];m.timers=[];m.spawnIn=20
  const e=m.boss('side',{x:410,y:270},2e4,'대상',{side:true})
  T.forecast(m,e,kind,kind==='line'?{x:770,y:270}:kind==='disk'?p:e,kind==='line'?40:kind==='disk'?87:241,1.17,25,{inner:kind==='ring'?79:0})
  m.action(0,['go',480+160*Math.cos(i*.105),270+159*Math.sin(i*.105)]);m.action(0,['dash'])
  for(let n=0;n<36;n++)m.tick(1/30)
  assert.equal(p.evaded,1);dodges++
 }
}
fs.writeFileSync('output/campaign.json',JSON.stringify({drills,dodges,rounds,durations,more},null,2))
const twins=durations.filter(a=>a.n===7).map(q=>q.seconds)
console.log(drills,'practice fights,',rounds.length,'8-quest solo battles,',more.length,'multi-hero teams,',dodges,'dodge paths passed. Twins range',Math.min(...twins),Math.max(...twins))
