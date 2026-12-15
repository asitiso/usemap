'use strict'
// Issue at most one game command per decision. A purchase is one simulation command
// even though navigating a shop on a real phone can require multiple taps.
const {run}=require('./pace.cjs'),{Heroes}=require('../data.js'),assert=require('node:assert/strict'),fs=require('node:fs')
const trials=[]
for(const mode of ['입문','정규'])for(const hunt of [true,false]){
 const rows=Heroes.map(h=>run({hero:h.id,mode,seed:716+h.id*9,interval:1.25,tech:hunt,hunt}))
 trials.push(...rows)
 const all=rows.filter(r=>r.won).length,tally=[0,1,2].map(i=>rows.filter(r=>r.bounties.includes(i)).length)
 console.log(mode,hunt?'focus bounties with tactical skill':'ordinary aiming, no tactical skill',all+'/'+Heroes.length,'side bosses',tally)
 for(const r of rows){
  assert(r.won,r.hero+' '+mode+' '+r.end)
  if(hunt)assert.deepEqual(r.bounties,[0,1,2])
  assert(r.inputs<=1+r.t/1.25)
 }
}
fs.mkdirSync('output',{recursive:true})
fs.writeFileSync('output/relaxed.json',JSON.stringify(trials,null,2))
