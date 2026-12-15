'use strict'
const assert=require('node:assert/strict')
const Battle=require('../sim.js'),slot=require('../checkpoint.js'),{control}=require('./round.cjs')
const {Heroes}=require('../data.js')
let maxBytes=0,resumes=0,sieges=0,last=0
const snap=g=>JSON.parse(slot.encode(g)||'null')
const newRun=()=>new Battle([{hero:0}],{seed:201})
const db={value:null,getItem(){return this.value},setItem(k,d){this.value=d},removeItem(){this.value=null}}
const a=slot.create(()=>db),b=slot.create(()=>db)
const session=newRun()
assert.equal(a.load(),null)
assert.equal(a.write(session),true)
assert.equal(b.load().seed,session.seed)
session.tick(.1)
assert.equal(a.write(session),true)
assert.equal(b.clear(),false)
assert.equal(b.write(session),false)
assert.equal(b.load().t,session.t)
assert.equal(a.clear(),true)
assert.equal(b.write(session),false)
assert.equal(a.load(),null)
assert.equal(slot.create(()=>{throw Error('storage unavailable')}).write(session),false)
assert.equal(slot.encode(new Battle([{hero:0},{hero:1}])),null)
assert.equal(slot.encode(Battle.practice({hero:2},1)),null)
for(const x of [null,'','{','{}','[]','"__proto__"','null','{"P":[{}]}'])assert.equal(slot.decode(x),null)
for(const h of Heroes){
 const {id}=h
 const g=new Battle([{hero:id,reserve:(id+7)%22}],{mode:'정규',seed:901,fog:true})
 let restored=slot.decode(slot.encode(g))
 const step=(b,f)=>{
  if(f%6===0)control(b,0,true)
  b.tick(1/30)
 }
 for(let f=0;f<18000&&g.state==='play';f++){
  step(g,f);step(restored,f)
  if(f%317===1||g.stage!==restored.stage||(g.t>=480&&f%17===0)||g.state!=='play'){
   const tag=h.name+' '+g.t.toFixed(3)+' phase '+g.stage
   const norm=v=>JSON.parse(JSON.stringify({...v,fx:[],sparks:[],events:[]}))
   assert.deepEqual(norm(restored),norm(g),tag)
   if(g.state==='play'){
    const data=slot.encode(restored)
    maxBytes=Math.max(maxBytes,Buffer.byteLength(data))
    restored=slot.decode(data)
    assert(restored instanceof Battle,tag)
    resumes++;if(g.stage===-1)sieges++;if(g.stage===3)last++
   }
  }
 }
 assert.equal(g.state,'won',h.name)
 assert.equal(slot.encode(restored),null)
 restored.overtime()
 restored.tick(1/30)
 assert.equal(slot.decode(slot.encode(restored)).wave,1)
}
assert(sieges>0&&last>0)
console.log('Deterministic solo saves',resumes,'across',Heroes.length,'campaigns, incl.',sieges,'gate fights,',last,'sweep states, plus endless. Max bytes',maxBytes)
