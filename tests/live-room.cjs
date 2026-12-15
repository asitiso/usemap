'use strict'
// Run one complete co-op match over loopback at real server speed, using a private temporary host.
// Launch separately from the short suite. A complete run takes roughly nine minutes.
const {spawn}=require('node:child_process'),fs=require('node:fs'),{once}=require('node:events')
const Battle=require('../sim.js'),{control}=require('./round.cjs'),T=require('../tactics.js'),assert=require('node:assert/strict')
const {equip}=require('./equip.cjs'),F=require('../citadel.js')
const advanced=process.env.LIVE_BUILDS==='1'
const port=Number(process.env.TEST_PORT)||4177,url='http://127.0.0.1:'+port+'/room'
const players=[],signals=new AbortController(),latencies=[]
const report=port===4177?'output/live-room.json':'output/live-room-'+port+'.json'
let commands=0,peak=0,maxDelta=0,started=0,time=0,last=-1
fs.mkdirSync('output',{recursive:true})
async function post(kind,p={},data={}){
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,id:p.id,token:p.token,...data}),signal:signals.signal})
 if(!r.ok)throw Error(kind+' '+r.status+' '+await r.text())
 return r
}
const json=async(...args)=>(await post(...args)).json()
let fail,finish
const result=new Promise((resolve,reject)=>{finish=resolve;fail=reject})
function record(g){
 const ping=latencies.slice().sort((a,b)=>a-b)
 const stats={wallSeconds:+((performance.now()-started)/1000).toFixed(2),state:g.state,reason:g.reason,t:+g.t.toFixed(2),hp:g.hp,peak,players:players.length,kills:g.kills,posts:g.captures,
  front:g.front,stage:g.stage,blocks:g.blocks,sweep:g.sweep,base:g.keep.levels,orders:g.keep.orders,used:g.keep.used,leader:g.leader,fog:g.fog,rolls:g.lots?.rolls.length||0,
  champions:g.captains,quests:g.reward,bounties:g.bountyWins,encounters:g.bountyLog,combinations:g.P.map(a=>a.foundMask),deeds:g.P.map(a=>a.deeds),ranks:g.P.map(a=>a.ranks),grades:g.P.map(a=>a.pets.map(u=>u.level)),seals:g.seals,gates:g.gates,commands,serverUpdates:players.map(s=>s.frames),
  maxTimeDifference:+maxDelta.toFixed(2),inputMsMedian:Math.round(ping[Math.floor(ping.length*.5)]||0),inputMs95:Math.round(ping[Math.floor(ping.length*.95)]||0)}
 fs.writeFileSync(report,JSON.stringify(stats,null,2))
 console.log(stats.t,stats.state,'HP',stats.hp,'gates',stats.gates,'quests',stats.quests.length,'slots',Math.min(...stats.serverUpdates),'orders',commands)
 return stats
}
async function watch(p){
 const res=await post('watch',p)
 assert.equal(res.headers.get('content-encoding'),'gzip')
 p.stream=true
 const dec=new TextDecoder()
 let part=''
 for await(const chunk of res.body){
  part+=dec.decode(chunk,{stream:true})
  let end
  while((end=part.indexOf('\n\n'))>=0){
   const item=part.slice(0,end);part=part.slice(end+2)
   if(!item.startsWith('data: '))continue
   const pkg=JSON.parse(item.slice(6))
   if(pkg.slot!=null){p.seat=pkg.slot;assert.equal(p.seat,p.i)}
   const g=pkg.game
   if(!g)continue
   assert.equal(g.P.length,8);assert(g.t>=p.t);assert.equal(g.P[p.i].hero,p.i)
   p.t=g.t;p.frames++;time=Math.max(time,g.t);p.state=g.state
   if(g.t>1)maxDelta=Math.max(maxDelta,time-Math.min(...players.map(a=>a.t)))
   if(p.i===0){
    peak=Math.max(peak,g.live)
    if(Math.floor(g.t/30)>last){record(g);last=Math.floor(g.t/30)}
   }
   if(g.state!=='play'){
    if(players.every(s=>s.state===g.state))finish(record(g))
    continue
   }
   if(p.busy||g.t<p.next)continue
   p.next=g.t+.3+p.i*.013
   const m=Object.setPrototypeOf(g,Battle.prototype),queue=[]
   m.action=(i,a)=>queue.push(a)
   if(advanced){
    equip(m,p.i,queue)
    let a=m.P[p.i]
    if(p.i<2){
     const cost=F.buildPrice(m,p.i)
     if((!p.i||m.captures)&&cost&&a.timber>=cost)queue.push(['build',p.i,cost])
    }
    if(!p.i&&!m.lots)queue.push(['lot'])
    if(p.i===2&&!m.beaconCD&&!m.final)queue.push(['beacon'])
    if(p.i===3&&m.t>25&&!m.keep.orders)queue.push(['formation',0])
    if(p.i===4&&m.t>=455&&F.canAid(m,a,1)&&!m.final)queue.push(['aid',1])
   }
   else if(T.danger(m,m.P[p.i])&&!m.P[p.i].dashCD)queue.push(['dash'])
   else control(m,p.i,!p.i)
   if(!queue.length)continue
   p.busy=true
   ;(async()=>{
    try{
     for(let args of queue){
      const start=performance.now()
      await json('input',p,{args});commands++
      latencies.push(performance.now()-start)
     }
    }finally{p.busy=false}
   })().catch(fail)
  }
 }
 if(!signals.signal.aborted)throw Error('Slot disconnected: '+p.i)
}
async function run(){
 const host=spawn(process.execPath,['server.cjs'],{env:{...process.env,PORT:port},windowsHide:true})
 host.stderr.pipe(process.stderr)
 const timeout=setTimeout(()=>fail(Error('Room test timed out')),666000)
 try{
  await Promise.race([once(host.stdout,'data'),once(host,'exit').then(()=>{throw Error('Host exited')})])
  for(let i=0;i<8;i++){
   const opts={id:players[0]?.id,hero:i,mode:'정규',fog:advanced,manualSkills:advanced&&i===7,rune:i%3,wish:i%6}
   const session=await json(i?'join':'make',{},opts)
   const p={...session,i,t:0,frames:0,next:0}
   players.push(p)
   watch(p).catch(e=>{if(!signals.signal.aborted)fail(e)})
   if(i)await json('ready',p)
  }
  while(!players.every(p=>p.stream))await new Promise(resolve=>setTimeout(resolve,20))
  started=performance.now();await json('begin',players[0])
  const stats=await result
  assert.equal(stats.state,'won',stats.reason)
  if(advanced){
   assert.deepEqual(stats.bounties,[0,1,2])
   assert.deepEqual(stats.base,[3,3]);assert(stats.used>=18&&stats.orders>0)
   assert(stats.fog&&stats.rolls===8)
   assert.equal(stats.quests.length,8)
   assert.deepEqual(stats.combinations.slice(0,6),[1,2,4,8,16,32])
   assert(stats.ranks.every(v=>v.join()==='5,5,5,3'))
   assert(stats.grades.every((v,i)=>v[0]===(i<3?3:4)))
  }
  assert.equal(stats.stage,4);assert.equal(stats.front.length,2)
  assert(stats.front.every(v=>v.lit)&&stats.sweep.done&&stats.sweep.remaining===0)
  assert.equal(stats.seals,3);assert.equal(stats.gates,4);assert.equal(stats.posts,3)
  assert(Math.min(...stats.serverUpdates)>stats.t*25)
  assert(stats.maxTimeDifference<2)
  assert(Math.abs(stats.wallSeconds-stats.t)<2)
  console.log('Real-time 8-client co-op campaign passed.')
 }finally{clearTimeout(timeout);signals.abort();host.kill()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
