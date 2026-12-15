'use strict'
const Battle=require('../sim.js'),X=require('../siege.js'),assert=require('node:assert/strict')
const {Heroes}=require('../data.js')
function one(hero,n,seed){
 const real=Math.random;Math.random=()=>seed
 const m=Battle.practice({hero,plan:hero%6},n);Math.random=real
 const p=m.P[0],send=(...a)=>m.action(0,a)
 send('build',0,2);send('aid',1)
 let next=m.t+1
 for(let f=0;f<3600&&m.state==='play';f++){
  m.tick(1/30)
  if(m.t<next||p.death)continue
  next=m.t+.55
  let e=m.mob.find(u=>u.kind==='ward'&&u.hp>0)||m.mob.find(u=>u.kind&&u.hp>0&&!u.aux)
  if(!e){if(m.final)send('sweep');continue}
  const d=Math.hypot(e.x-p.x,e.y-p.y)
  const gate=X.guardian(e)
  if(X.portal(m,p,e)){send('relay',e.id);continue}
  if(d>(gate?112:Battle.range(p)+e.size-1)){
   const r=Math.hypot(e.x-480,e.y-270)||1,a=gate?65:Math.min(126,r*.7)
   send('go',e.x-(e.x-480)/r*a,e.y-(e.y-270)/r*a)
   continue
  }
  if(e.kind==='mask'&&!e.open&&!e.window||gate&&!e.warn&&e.cast<=2.2)continue
  if(p.cool[0]<.24)send('hit',e.id)
  else if(!p.techCD)send('tech')
  else if(!p.cool[1])send('sub')
 }
 return [m.state==='won',Math.round(m.hp),Math.round(m.t-m.drill.start),m.blocks,p.warps,p.revives,m.reason]
}
for(const seed of [.73963,.28797,.4965])for(let n of [5,9]){
 let stats=Heroes.map(h=>[h.name,...one(h.id,n,seed)])
 console.log(seed,n,stats.filter(r=>r[1]).length,'/22 won, worst HQ',Math.min(...stats.map(r=>r[2])),'slowest',Math.max(...stats.map(r=>r[3])),'seconds')
 for(const r of stats)assert(r[1]&&r[6]<9,r.join(' '))}
