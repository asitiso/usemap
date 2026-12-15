'use strict'
const assert=require('node:assert/strict')
const {equip}=require('./equip.cjs'),Battle=require('../sim.js'),F=require('../citadel.js')
for(const tier of [1,9,99,999])for(const n of [1,4,8]){
 const m=new Battle(Array.from({length:n},(_,i)=>({hero:i,rune:i%3,wish:i%6})),{seed:400,mode:'극한',tier})
 let high=0;const next=m.P.map(()=>0)
 for(let step=0;step<18006&&m.state==='play';step++){
  for(let j=0;j<n;j++)if(next[j]<=m.t){
   const arr=[];equip(m,j,arr)
   for(const cmd of arr)m.action(j,cmd)
   const a=m.P[j],k=m.keep
   for(let n of [0,1])if(k.levels[n]<3&&(!n||m.captures)&&a.timber>=F.buildPrice(m,n))m.action(j,['build',n,F.buildPrice(m,n)])
   if(m.hp<m.max-20&&F.canAid(m,a,0))m.action(j,['aid',0])
   next[j]=m.t+.3+j*.013
  }
  m.tick(1/30);high=Math.max(high,m.live)
 }
 assert.equal(m.state,'won',[tier,n,m.reason].join(' '))
 assert(m.front.every(v=>v.lit)&&m.sweep.done&&m.sweep.remaining===0)
 assert.equal(m.reward.length,8)
 // A solo commander can deliberately spend timber on emergency repairs.
 assert(m.keep.levels.every(v=>v>=2&&v<=3))
 assert.equal(m.keep.used+m.P.reduce((s,p)=>s+p.timber,0),(1+m.keep.found)*n)
 if(n>1)assert.deepEqual(m.keep.levels,[3,3])
 console.log([tier,n,m.state,m.reason,Math.floor(m.t),m.hp,high,m.reward.length,m.captures,m.gates,m.blocks].join(' '))
}
