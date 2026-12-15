'use strict'
// Only save local simulation data. In-flight orders, cooldowns, random seed and
// deadlines remain on the simulation clock. Transient sound and particles expire.
const SoloSlot=(()=>{
 const Game=typeof module!=='undefined'?require('./sim.js'):Battle
 const heroes=(typeof module!=='undefined'?require('./data.js'):GD).Heroes
 const key='lantern-solo-v1'
 function encode(g){
  if(!g||g.state!=='play'||g.P.length!==1||g.drill)return null
  return JSON.stringify({...g,fx:[],sparks:[],events:[]})
 }
 function decode(raw){
  if(!raw)return null
  try{
   const g=JSON.parse(raw),p=g.P[0]
   if(g.state!=='play'||g.drill||g.P.length!==1||p.i!==0||!Number.isInteger(p.hero)||!heroes[p.hero]||
      ![g.t,g.wave,g.hp,g.max,g.id,g.seed,p.hp,p.max,p.lv,p.gold].every(Number.isFinite)||
      g.hp<=0||g.t<0||(!g.endlessAt&&g.t>=600)||!g.keep||
      ![g.mob,g.posts,g.front,g.timers,g.zones,g.hazards,g.events,g.fx,g.sparks,g.attempt,g.reward,
        p.bag,p.pets,p.bases,p.stash,p.cool,p.ranks,p.trained].every(Array.isArray))return null
   Game.combat.ensure(p)
   if(!Array.isArray(g.shots))g.shots=[]
   return Object.setPrototypeOf(g,Game.prototype)
  }catch{return null}
 }
 function create(storage=()=>window.localStorage){
  // Compare against the exact last write. A stale browser tab must never erase
  // a newer, different run on the same device.
  let seen=null
  function load(){try{seen=storage().getItem(key);return decode(seen)}catch{return null}}
  function commit(data){
   try{
    const db=storage()
    if(db.getItem(key)!==seen)return false
    if(data===null)db.removeItem(key)
    else db.setItem(key,data)
    seen=data
    return true
   }catch{return false}
  }
  function write(g){try{const raw=encode(g);return !!raw&&commit(raw)}catch{return false}}
  return {load,write,clear:()=>commit(null)}
 }
 return {key,create,encode,decode}
})()
if(typeof module!=='undefined')module.exports=SoloSlot
