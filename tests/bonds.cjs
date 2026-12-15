'use strict'
const assert=require('node:assert/strict')
const Battle=require('../sim.js'),T=require('../tactics.js'),B=require('../bounties.js'),D=require('../bonds.js'),{Mix,Heroes}=require('../data.js')
let tests=0
const tick=(m,n)=>{for(let i=0;i<n;i++)m.tick(1/30)}
function fixture(count=1,hero=0){
 const m=new Battle(Array.from({length:count},(_,i)=>({hero:i||hero})),{seed:7994}),p=m.P[0]
 m.mob=[];m.timers=[];m.spawnIn=999;m.bonus=0
 for(let a of m.P){
  a.gold=990;a.moon=6;a.token=1;a.bases=[];a.bag=[12,12,12,12];a.auto=30
 }
 const act=(...v)=>m.action(0,v)
 const mix=i=>{const c=Battle.cost(p,i);act('mix',i,c.g,c.signature)}
 const up=(i=0)=>{const c=Battle.cost(p,p.pets[i].type,true);act('up',i,1,c.signature)}
 const unit=(x=558,y=268)=>{const e=m.grunt(0);Object.assign(e,{x,y,hp:3e5,max:3e5,speed:0});return e}
 return {m,p,act,mix,up,unit}
}
function test(name,fn){
 try{fn();tests++}catch(e){console.error(name);throw e}
}
test('target quote aggregates repeated components and subtracts owned ones',()=>{
 const {m,p,mix,up,act}=fixture()
 m.t=241 // Exclude the separate early legendary reward from this cost check.
 p.ticket=2;p.bag=[1,2,0,0]
 let q=D.forecast(p,0)
 assert.deepEqual(q.items,[2,3,1,0]);assert.deepEqual(q.missing,[1,1,1,0])
 assert.equal(q.due,210);assert.equal(q.tickets,2);assert.equal(q.moon,3)
 mix(0);up();mix(2)
 assert.equal(p.ticket,0)
 q=D.forecast(p,0);assert.equal(q.gold,90);assert.equal(q.due,90);assert.equal(q.moon,2)
 act('ascend',0);assert.equal(p.gold,990-210)
 assert.equal(D.forecast(p,0).gold,0);assert.equal(Battle.next(p),null)
})
test('preserve tickets or reject a changed offer with same displayed total',()=>{
 const {p,m,act}=fixture();p.ticket=2;p.bag=[0,0,0,0]
 const c=Battle.cost(p,0);assert.equal(c.g,20)
 act('mix',0,c.g,'');assert.equal(p.pets.length,0) // missing resources must be acknowledged
 p.bag[0]++
 act('mix',0,c.g,c.signature);assert.equal(p.pets.length,0);assert.equal(p.ticket,2);assert.equal(p.gold,990)
 const cash=Battle.cost(p,0,false,true);assert.equal(cash.g,50)
 act('mix',0,50,cash.signature)
 assert.equal(p.pets.length,1);assert.equal(p.ticket,2);assert.equal(p.gold,940)
})
test('quoting a missing component for legend never charges twice',()=>{
 const {p,act,mix}=fixture();mix(1)
 p.bag=[0,0,0,0];p.bases=[];p.ticket=1
 const c=Battle.cost(p,1,true)
 assert.equal(c.g,80)
 act('up',0,2,c.signature);assert.equal(p.ticket,1) // compensated by the first-star mission
 assert.equal(p.gold,890);assert.equal(p.pets[0].level,2)
 act('up',0,2,c.signature);assert.equal(p.pets[0].bonus,2)
 assert.equal(p.gold,890);assert.equal(p.ticket,1)
})
test('inventory and in-field locks are both honored across moves',()=>{
 const {p,act,mix}=fixture()
 p.bases=[{type:2,lock:true}];p.bag[2]=0
 assert(Battle.cost(p,2).missing.includes(2))
 act('deploy',1,0);assert(p.bases[0].lock)
 act('protect',1);mix(2);assert.equal(p.pets.length,0)
 act('protect',1);mix(2);assert.equal(p.pets.length,1);assert(p.bases[0].lock)
})
test('spare from the stash is consumed directly without changing roles or buying copies',()=>{
 const {m,p,act,mix,up}=fixture()
 mix(0);mix(3);up();mix(2)
 assert.equal(p.stash[0].type,2)
 assert.equal(Battle.next(p)[0],'ascend')
 let before=p.gold;act('ascend',0,0,'p1');assert.equal(p.gold,before)
 act('ascend',0,0,'s0')
 assert.equal(p.stash.length,0);assert.equal(p.pets[1].type,3);assert.equal(p.pets[0].other,2)
 assert.equal(before-p.gold,90);assert.equal(Battle.next(p),null)
 act('plan',2);assert.equal(Battle.next(p),null)
})
test('protect the spare and disallow a hidden purchase when the target is in storage',()=>{
 const {p,act,mix,up}=fixture()
 mix(0);mix(3);up();mix(2);act('lock',2,0)
 const balance=p.gold;act('ascend',0);assert.equal(p.gold,balance)
 assert.equal(D.forecast(p,0).blocked.length,1)
 act('plan',2);assert.equal(Battle.next(p)[0],'exchange')
 act('lock',1,1);act('exchange',0,1);assert.equal(p.stash.length,1);assert.equal(p.pets[1].type,3)
})
test('legend reservation and optional limited route',()=>{
 const {p,mix,up,act}=fixture()
 act('plan',4,1);mix(4);assert.equal(Battle.next(p)[0],'up')
 up();assert.equal(Battle.next(p)[0],'limit');assert.equal(D.forecast(p,4,true).token,1)
 act('limit',0,1);assert.equal(p.token,1);act('limit',0,4);assert.equal(p.token,0)
 mix(0);up(1);act('limit',1,0);assert.equal(p.pets[1].level,2)
})
for(const [i,v] of D.pairs.entries())test(v.name+' condition, live behavior, replacement and discovery',()=>{
 const {m,p,mix,unit,act}=fixture()
 act('bondPlan',i)
 assert.deepEqual(Battle.next(p).slice(0,2),['mix',v.types[0]])
 for(const id of v.types)mix(id)
 assert(!D.active(p,i))
 if(i<2){p.choices=1;act('treasure',i+1)}
 else if(i===2){m.quest={n:5};m.finishQuest(true)}
 else{
  m.t=B.names[i-3].start
  const special=B.spawn(m,i-3);m.strike(p,special,1e8,true)
 }
 assert(D.active(p,i));assert.equal(p.foundMask,1<<i)
 const e=unit(),f=unit(630)
 if(i===0){m.petTick(p,p.pets[1],0);m.petTick(p,p.pets[0],0);assert(e.ignited)}
 if(i===1){
  m.petTick(p,p.pets[0],0);assert(e.shred>0)
  const old=e.hp;m.petTick(p,p.pets[1],0);assert(old-e.hp>70)
 }
 if(i===2){m.petTick(p,p.pets[1],0);assert(e.weak&&e.stun&&f.weak&&f.stun)}
 if(i===3){p.focus=1;p.auto=0;const old=m.shield;m.runPlayer(p,0);assert.equal(m.shield,old);m.t+=.31;m.advanceShots();assert.equal(m.shield-old,4);assert(e.stun>0)}
 if(i===4){e.type=2;const old=p.gold;m.strike(p,e,1e7);assert(f.weak>0);assert(p.gold>=old+2)}
 if(i===5){p.focus=1;p.auto=0;m.runPlayer(p,0);assert(m.shots.length);m.t+=.31;m.advanceShots();assert(e.slow&&f.slow)}
 assert(p.procCount>0)
 mix(v.types.includes(3)?0:3)
 act('exchange',0,0);assert(!D.active(p,i));assert(p.foundMask)
 act('exchange',0,0);assert(D.active(p,i));assert.equal(p.historyLog.filter(a=>a==='히든 '+v.name).length,1)
})
for(const [i,v] of D.specials.entries())test(v[0]+' has a unique on-field effect and cooldown',()=>{
 const {m,p,mix,up,act,unit}=fixture()
 mix(i);up();act('limit',0,i);p.hp=50
 const e=unit(),f=unit(615)
 const k=p.pets[0]
 m.petTick(p,k,0)
 assert.equal(k.specialAt,5)
 if(!i)assert.equal(m.own(p,'afterglow').length,1)
 if(i===1)assert(f.shred>=4&&f.x>615)
 if(i===2)assert(f.stun&&f.slow>=3)
 if(i===3)assert(f.stun&&m.shield===4)
 if(i===4)assert(p.hp===59&&f.weak>=4)
 if(i===5)assert(e.max-e.hp>310)
 m.t=2;k.atk=0;m.petTick(p,k,0);assert.equal(k.specialAt,5)
 m.t=5;k.atk=0;m.petTick(p,k,0);assert.equal(k.specialAt,10)
})
test('craft and combat challenges award once and never stack by toggling the party',()=>{
 const {m,p,up,mix,act}=fixture();mix(0);mix(3);up();up(1)
 assert.equal(p.ticket,1)
 p.cool[2]=24;m.evasion(p);assert.equal(p.cool[2],24)
 m.t=2.9;T.cast(m,p,'tech',p);T.cast(m,p,'main',p)
 assert(p.deeds&4);m.evasion(p);assert.equal(p.cool[2],22)
 for(let n=0;n<2;n++){const e=B.spawn(m,n);m.strike(p,e,1e6,true)}
 assert.equal(p.deeds,7);assert.equal(p.gold,990-140+25+15)
})
test('unrelated deaths do not unlock the five-target freeze',()=>{
 const {m,p,act,unit}=fixture(1,5);p.lv=3
 m.zone(p,p,'ice',100,6)
 for(let i=0;i<5;i++)unit().hp=0
 for(let i=0;i<5;i++)unit()
 act('sub');assert.equal(p.thaw,false)
 m.zone(p,p,'ice',100,6)
 for(let i=0;i<5;i++)unit().hp=1
 p.cool[1]=0;act('sub');assert(p.thaw);assert(m.own(p,'fire').length)
})
test('team role advice counts absorbed roles without double-counting one slot',()=>{
 const {m,p,mix,act,up}=fixture(2)
 mix(0);mix(2);up();act('ascend',0)
 m.action(1,['mix',0,20,''])
 assert.deepEqual(D.party(m,p).counts,[2,0,1,0,0,0])
 assert.deepEqual(D.party(m,p).dupes,[Mix[0][0]])
})
for(const [i,v] of B.names.entries()){
 test(v.name+' telegraph, dodge, counter, shared rewards, no double payouts',()=>{
  const {m,p,act}=fixture(2)
  m.t=v.start;m.schedule=8;m.wave=30;m.invade=8;m.posts=[];m.wildRound=3
  m.P.forEach(a=>{a.x=480;a.y=270})
  B.tick(m);const e=B.active(m)
  assert(e);e.x=315;e.y=270
  e.cast=0;B.defend(m,e,0)
  const h=m.hazards.at(-1);assert(h&&h.owner===e.id)
  assert.equal(h.kind,['disk','ring','rush'][i])
  assert(T.inDanger(h,p))
  act('dash')
  for(let j=0;j<42;j++){
   m.t+=1/30;T.playerTick(m,p,1/30);T.world(m,1/30)
  }
  assert(p.evaded===1&&e.counter>0)
  const hp=e.hp;m.strike(p,e,100,true);assert(Math.abs(hp-e.hp-160)<.001)
  m.strike(p,e,1e7,true);m.strike(p,e,1e7,true)
  assert.deepEqual(m.bountyWins,[i]);assert(!B.active(m));assert.equal(m.bountyLog.length,1)
  for(let a of m.P){
   assert.equal(a.gold,1005+(i===1?25:0));assert.equal(a.ticket,i===0?1:0);assert.equal(a.moon,i===2?7:6)
  }
 })
 test(v.name+' phase change and timeout do not change the mandatory quest or reward',()=>{
  const {m,p}=fixture();m.t=v.start;const e=B.spawn(m,i)
  e.x=295;e.y=266;e.hp=e.max*.47;e.cast=0
  B.defend(m,e,0);assert(e.rage&&e.second)
  assert.equal(m.hazards.at(-1).kind,['ring','line','disk'][i])
  m.t=v.start+v.seconds;B.defend(m,e,1/30)
  assert.equal(m.state,'play');assert.equal(m.hp,100);assert.equal(m.objective,null);assert.equal(m.hazards.length,0)
  assert.equal(m.bountyWins.length,0);assert.equal(p.gold,990);assert.equal(m.bountyLog[0].won,false)
  B.tick(m);assert(!B.active(m))
 })
 test(v.name+' selected practice victory and retreat are distinct',()=>{
  for(const win of [true,false]){
   const m=Battle.practice({hero:0},i+6),p=m.P[0],e=B.active(m)
   if(win)m.strike(p,e,1e7,true)
   else{e.hp=e.max=1e10;m.t=e.end-1/30}
   m.tick(1/30);assert.equal(m.state,win?'won':'lost')
  }
 })
}
test('qilin straight rush includes the targeted player near the lantern and field edges',()=>{
 for(const [x,y] of [[480,270],[430,247],[517,276],[15,303],[941,110],[600,523],[297,17]]){
  for(let j=0;j<12;j++){
   const {m,p}=fixture()
   const e=B.spawn(m,2),theta=j*Math.PI/6
   Object.assign(p,{x,y})
   Object.assign(e,{x:Math.min(860,Math.max(100,x+150*Math.sin(theta))),y:Math.min(425,Math.max(115,y+140*Math.cos(theta))),cast:0})
   B.defend(m,e,0)
   const h=m.hazards.at(-1);assert.equal(h.kind,'rush')
   assert(T.inDanger(h,p));assert(Number.isFinite(h.end.x+h.end.y))
   const det=(h.end.x-e.x)*(p.y-e.y)-(h.end.y-e.y)*(p.x-e.x)
   assert(Math.abs(det)<.00001)
  }
 }
})
test('bounty timing leaves all mandatory fights clear and starts no new bosses in endless',()=>{
 const {Schedule}=require('../data.js')
 for(const v of B.names)for(const [a,b] of Schedule)assert(v.start+v.seconds<=a||v.start>=b)
 const {m}=fixture();m.endlessAt=1;m.t=38;B.tick(m);assert(!B.active(m))
})
test('new tech and summoned roles never auto-finish a shielded objective',()=>{
 const {m,p,mix,up,act}=fixture();p.lv=20;mix(0);up();act('limit',0,0)
 const u=m.boss('heart',{x:p.x,y:p.y},1);u.open=true
 m.petTick(p,p.pets[0],0)
 assert.equal(u.hp,1)
 act('tech',p.x,p.y);assert.equal(u.hp,0);assert(m.final)
})
console.log(tests+' tests passed · quotes, storage, six hidden combinations, six limit moves, side bosses and mission integrity.')
