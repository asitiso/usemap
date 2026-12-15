'use strict'
const assert=require('node:assert/strict')
const Battle=require('../sim.js'),{Heroes}=require('../data.js')
const center={x:480,y:270}
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function control(m,i,quest=false){
 const p=m.P[i],send=(...a)=>m.action(i,a)
 if(p.death)return
 if(quest&&!m.objective&&!m.quest){
  const n=[[22,0],[101,4],[156,1],[182,5],[212,6],[265,7],[351,2],[396,3]].find(([t,n])=>t<m.t&&m.t<t+15&&!m.attempt.includes(n))
  if(n)send('challenge',n[1])
 }
 if(p.gold>=40&&!p.gear.includes(0))send('buy',0)
 if(!p.pets.length){
  const c=Battle.cost(p,0)
  if(p.gold>=c.g)send('mix',0,c.g,c.signature)
 }else if(!p.gear.includes(1)&&p.gold>=40)send('buy',1)
 if(p.gold>=30&&p.pets.length&&p.gear.length===2)send('stat',p.stats[1]<=p.stats[2]*2?1:2,1)
 if(p.lv>=6&&!p.trait)send('trait',2)
 if(p.choices)send('treasure',1)
 let b=m.mob.find(u=>u.kind==='ward')||m.mob.find(u=>u.kind&&u.hp>0&&!['double','chase'].includes(u.kind))
 let q={x:480,y:324}
 if(b){
  let dist=d(b,center)||1,offset=b.kind==='gate1'?60:-75
  q={x:b.x+(b.x-480)/dist*offset,y:b.y+(b.y-270)/dist*offset}
 }
 if(d(p,q)>10&&(!p.to||d(p.to,q)>12))send('go',q.x,q.y)
 let e=b||m.closest(p,Battle.range(p))
 if(e&&!p.cool[0]&&d(p,e)<Battle.range(p)+e.size){
  if(!b||b.open||(b.kind!=='gate1'||d(p,q)<40)&&(!['gate2','gate4','mask'].includes(b.kind)||b.window>0))send('hit',e.id)
 }
 if(p.lv>=2&&!p.cool[1]&&m.t%1<.21)send('sub')
 if(p.lv>=6&&!p.cool[2]&&e&&d(p,e)<300&&(!b||b.open))send('ult',e.x,e.y)
}
function run(hero,mode,quest=false,players=1,seed=45){
 const m=new Battle(Array.from({length:players},(_,k)=>({hero:(hero+6*k)%22})),{mode,seed})
 let peak=0
 for(let f=0;f<=18010&&m.state==='play';f++){
  if(!(f%6))for(let i=0;i<players;i++)control(m,i,quest&&!i)
  m.tick(1/30);peak=Math.max(peak,m.live)
  if(f%300===0)assert(m.mob.every(v=>isFinite(v.hp+v.x+v.y)))
 }
 return {hero:Heroes[hero].name,mode,players,state:m.state,reason:m.reason,t:Math.round(m.t),kills:m.kills,hp:m.hp,peak,lv:m.P[0].lv,seals:m.seals,gates:m.gates,quests:m.reward.length,posts:m.captures,invaders:m.captains,links:m.P[0].links,death:m.P[0].revives}
}
if(require.main===module){
 const results=Heroes.map((_,i)=>run(i,process.argv[2]||'정규',process.argv.includes('quest')))
 results.push(run(0,'입문',true),run(4,'정규',true,2),run(3,'정규',true,4))
 console.table(results)
 if(process.argv.length===2){
  assert(results.every(x=>x.state==='won'&&x.seals===3&&x.gates===4&&x.lv===20))
  assert(results.some(x=>x.quests===8))
 }
}
module.exports={run,control}
