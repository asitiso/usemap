'use strict'
const assert=require('node:assert/strict'),Battle=require('../sim.js'),X=require('../siege.js'),F=require('../citadel.js')
const T=require('../tactics.js'),{Missions,Schedule}=require('../data.js')
let checks=0
function test(title,fn,players=1,opt={}){
 const m=new Battle(Array.from({length:players},(_,i)=>({hero:i,reserve:8+i})),{seed:920,...opt})
 m.mob=[];m.fx=[];m.timers=[];m.spawnIn=3000;m.kills=m.wk=0
 const [p,q,r]=m.P
 for(const a of m.P){a.auto=300;a.bases=[]}
 const go=(...args)=>m.action(0,args)
 const step=(n=1)=>{for(let i=0;i<n;i++)m.tick(1/30)}
 const prize=n=>{m.quest={n};m.finishQuest(true)}
 try{fn({m,p,q,r,go,step,prize})}catch(e){console.error('FAILED',title);throw e}
 checks++
}
function opened(m){
 m.t=491;m.wave=25;m.gates=4;m.seals=3;m.schedule=Schedule.length-1
 m.invade=8;m.wildRound=3;m.bountyIndex=3
 m.tick(0)
}
function hold(m){
 m.objective={type:'call',end:600};m.schedule=8;m.stage=2
 const e=m.boss('heart',{x:385,y:270},1)
 return e
}
test('last gate advances immediately before and after the old marker',({m})=>{
 opened(m)
 assert.equal(m.stage,-1);assert.equal(m.front.length,2);assert.equal(m.objective.end,600)
 assert.deepEqual(m.mob.filter(X.guardian).map(e=>e.kind),['sol','luna'])
 m.t=511;m.tick(0);assert(m.stage===-1&&!m.mob.find(e=>e.kind==='call'))
})
test('the fourth gate drill still has a short stop',()=>{
 const m=Battle.practice({hero:3},4)
 const e=m.mob.find(e=>e.kind==='gate4');e.open=true
 m.strike(m.P[0],e,1e9,true);m.tick(1/30)
 assert.equal(m.state,'won');assert(!m.front.length)
})
test('gate held from range, ally can open it and interrupt the next spell',({m,p,q,step})=>{
 opened(m);const e=m.mob.find(e=>e.kind==='sol')
 e.cast=0;m.strike(p,e,100,true);assert(Math.abs(e.max-e.hp-28)<.001)
 q.x=e.x;q.y=e.y;step()
 assert(e.open&&e.warn);const before=m.hp
 m.strike(q,e,50,true)
 assert(e.stun&&m.blocks===1&&q.blocks===1&&!e.warn)
 step(69);assert.equal(m.hp,before)
},2)
test('failing to interrupt damages HQ and heals the surviving guardian',({m,step})=>{
 opened(m);const [a,b]=m.mob.filter(X.guardian)
 a.hp*=.5;a.cast=b.cast=0
 step(65);assert.equal(m.hp,95);assert(a.hp>a.max*.5)
})
for(const reverse of [false,true])test('defeat in either order, transfer and preserve cooldown '+reverse,({m,p,go,step})=>{
 opened(m);let [a,b]=m.mob.filter(X.guardian)
 if(reverse)[a,b]=[b,a]
 m.strike(p,a,1e9,true);step()
 assert.equal(m.front.filter(g=>g.lit).length,1);assert(m.stage===-1)
 m.strike(p,b,1e9,true);step()
 assert.equal(m.stage,0);assert(m.commandTime<510);assert(m.front.every(g=>g.lit))
 const e=m.mob.find(v=>v.kind==='ward')
 const c=m.mob.find(v=>v.kind==='call')
 p.x=960-e.x;go('relay',e.id);assert.equal(p.warps,1);assert.equal(p.relay,7)
 go('relay',c.id);assert.equal(p.warps,1)
 m.strike(p,e,1e9,true);assert.equal(c.armor,0)
 m.strike(p,c,1e9,true);step();assert.equal(m.stage,1)
})
test('the frost key reduces travel time and armour layers',({m,p,go,prize})=>{
 prize(5);opened(m)
 for(const e of m.mob.filter(X.guardian))m.strike(p,e,1e9,true)
 m.tick(0)
 const c=m.mob.find(v=>v.kind==='call')
 p.x=960-c.x;go('relay',c.id);assert.equal(p.relay,4)
 for(const e of m.mob.filter(e=>e.kind==='call'||e.kind==='ward'))m.strike(p,e,1e9,true)
 m.tick(0);assert.equal(m.mob.find(e=>e.kind==='mask').layers,1)
})
test('the heart stops timers but does not grant a win while hostile forces survive',({m,p,step})=>{
 const e=hold(m)
 const u=m.grunt(2,.15,.3),fort=m.boss('fort',{x:256,y:269},900,null,{aux:true,post:0,pulse:.001})
 m.posts.push({x:fort.x,y:fort.y,id:fort.id,captured:false})
 m.timers.push({at:0,n:.1});m.spawnIn=0;m.t=560;m.wave=28
 m.strike(p,e,1e9,true);assert.equal(m.timers.length,0);step(100)
 assert(m.final&&m.state==='play');assert.equal(m.mob.length,2);assert.equal(m.sweep.remaining,2)
 assert(fort.open&&fort.hp<=fort.max*.241)
 m.strike(p,u,1e8);m.strike(p,fort,1e8);step()
 assert.equal(m.state,'won');assert.equal(m.sweep.remaining,0);assert(m.sweep.done)
 m.overtime();step()
 assert(m.endlessAt&&!m.final&&m.wave===1&&!m.front.length&&m.mob.length>0)
})
test('survivors cannot disappear by running into HQ',({m,p,step})=>{
 const e=hold(m),u=m.grunt(2,.3,0);m.strike(p,e,999,true);step(62)
 assert(m.hp<=94&&m.get(u.id));assert.equal(m.state,'play')
})
test('sweep can result in a real defeat',({m,p,step})=>{
 m.t=599.92;m.wave=30
 const e=hold(m);m.grunt(0)
 m.strike(p,e,999,true);step(6)
 assert.equal(m.state,'lost');assert.equal(m.reason,'잔당 소탕 시간 초과')
})
test('swallowed enemies delay victory and are not clickable',({m,p,step})=>{
 const u=m.grunt(0);u.held=1;const e=hold(m);m.strike(p,e,999,true);step()
 assert.equal(m.state,'play');assert.equal(X.next(m,p),null)
 u.held=0;assert.equal(X.next(m,p),u)
 m.strike(p,u,999);step();assert.equal(m.state,'won')
})
test('sweep tracks the nearest threat even if a network tap arrives late',({m,p,step,go})=>{
 const e=hold(m),u=m.grunt(0);Object.assign(u,{x:57,y:280,hp:5,max:5})
 m.strike(p,e,999,true);go('sweep')
 assert(p.to&&p.pursuit)
 step(109);assert.equal(m.state,'won');assert(!p.pursuit&&p.cool[0])
})
test('long-range tap preserves manual movement and cancel',({m,p,go,step})=>{
 const e=m.grunt(0);Object.assign(e,{x:30,y:110,speed:0})
 go('go',680,275);go('press',e.id)
 assert.deepEqual(p.to,{x:680,y:275});assert(!p.pursuit.move)
 go('go',540,170);assert(!p.pursuit)
 step(45);go('press',e.id);assert(p.pursuit.move)
 go('switch');assert(!p.pursuit&&!p.to)
})

test('repeated tier request cannot spend a second player’s timber',({m,p,q,go})=>{
 p.timber=q.timber=15
 go('build',0,2);m.action(1,['build',0,2])
 assert.deepEqual([m.hp,m.max,p.timber,q.timber,m.keep.levels[0]],[110,110,13,15,1])
 go('build',1,2);assert.equal(m.keep.levels[1],0)
 for(const n of [3,4,5,4,0])go('build',0,n)
 assert.equal(m.max,130);assert.equal(p.timber,6)
 m.t=20;m.tick(0);assert.equal(m.shield,6)
},2)
test('tower upgrades add real reach and speed',({m,p,go})=>{
 m.captures=1;m.posts.push({captured:true,x:320,y:198,by:0,shot:0})
 const target=m.grunt(0);Object.assign(target,{x:320,y:442,max:2000,hp:2000})
 T.world(m,0);assert.equal(target.hp,2000)
 p.timber=5;go('build',1,2);go('build',1,3)
 T.world(m,0);assert(target.hp<1970&&m.posts[0].shot<1.13)
})
test('wood, heal and barrier cannot be overspent',({m,p,q,go})=>{
 p.timber=0;p.gold=25
 go('wood',1);go('wood',1);assert.equal(p.timber,1);assert.equal(p.gold,0)
 go('wood',-1);assert.equal(p.gold,15);assert.equal(p.timber,0)
 p.timber=2;go('aid',0);assert.equal(p.timber,2)
 m.hurtBase(30);q.hp=25;go('aid',0);m.action(1,['aid',0])
 const healed=25+q.max*.30;assert.equal(q.hp,healed);assert.equal(m.hp,82);assert.equal(q.timber,1)
 go('aid',1);assert.equal(m.shield,10)
 q.x=800 // Move outside this hero's passive protection radius.
 m.hurt(q,20);assert(Math.abs(q.hp-(healed-20*.7*.65))<1e-6);assert.equal(p.timber,0)
 F.tick(m,13);m.hurt(q,20);assert(Math.abs(q.hp-(healed-20*.7*1.65))<1e-6)
},2)
test('turns one real unit into a guard, never an objective or duplicate bounty',({m,p,go,step})=>{
 const a=m.boss('side',{x:p.x,y:p.y},100)
 const b=m.grunt(2,.13,.25);b.tag=true
 p.target=a.id;go('aid',2)
 assert(b.hp===0&&a.hp>0&&p.dragon?.heavy);assert.equal(m.kills,0);assert.equal(m.wk,0)
 step(2);assert(a.hp<a.max)
 F.tick(m,32);assert.equal(p.dragon,null);assert(p.dragonCD>0)
})
test('moving does not dislodge stationed companions, death returns them',({m,p,go})=>{
 p.bases=[{def:true,type:3}];p.pets=[{def:false,type:4}]
 go('formation',2);const post={x:p.x,y:p.y};p.x+=88
 assert.deepEqual(F.anchor(p,p.pets[0]),post)
 p.death=1;assert.deepEqual(F.anchor(p,p.pets[0]),{x:480,y:270});p.death=0
 m.posts.push({x:223,y:320,captured:false})
 go('formation',3);assert.deepEqual(p.camp,post)
 m.posts[0].captured=true;go('formation',3);assert.deepEqual(p.camp,{x:223,y:320})
 go('formation',1);assert(!p.camp&&F.anchor(p,p.bases[0])===p)
 go('back');assert(p.bases[0].def&&p.pets[0].def&&!p.camp)
})
test('gifts only reach online players with funds checked',({m,p,q,go})=>{
 go('supply',0,1);go('supply',7,0);q.online=false;go('supply',1,1)
 assert.deepEqual([p.timber,q.timber],[1,1])
 q.online=true;go('supply',1,1);go('supply',1,0)
 assert.deepEqual([p.timber,q.timber,p.gold,q.gold],[0,2,40,40])
 F.tick(m,1);go('supply',1,0);assert.deepEqual([p.gold,q.gold],[10,70])
 F.tick(m,1);go('supply',1,0);assert.deepEqual([p.gold,q.gold],[10,70])
},2)
test('handover checks generation and absence, rolls do not change enemies',({m,p,q,r,go})=>{
 const seed=m.seed;go('lot');assert.equal(m.seed,seed);assert.equal(new Set(m.lots.rolls.map(v=>v.roll)).size,3)
 go('lead',1,1);assert.equal(m.leader,0)
 go('lead',1,0);go('boost');assert.equal(m.leader,1);assert(!m.boost)
 q.online=false;F.tick(m,3.9);assert.equal(m.leader,1)
 F.tick(m,.2);assert.equal(m.leader,0);assert.equal(m.handoff,2)
 q.online=true;F.tick(m,1);assert.equal(m.leader,0)
},3)
test('recharging ward blocks magic but not ordinary attacks',({m,p,prize,step})=>{
 prize(3);m.hurt(p,10,false);assert(p.ward&&p.hp===90)
 m.hurt(p,15);assert(!p.ward&&p.hp===90&&p.blocked===1);m.hurt(p,15);assert.equal(p.hp,79.5)
 step(751);assert(p.ward&&p.wardCD===0);m.hurt(p,60);assert.equal(p.blocked,2)
})
test('survival and both arena prizes change attacks',({m,p,prize})=>{
 prize(2);m.hurt(p,250);assert(!p.death&&p.hp===1&&p.inv===2&&!p.oneLife)
 prize(6);prize(7)
 const a=m.grunt(0),b=m.grunt(0)
 for(const v of [a,b])Object.assign(v,{x:559,y:270,hp:1e8,max:1e8})
 for(let n=0;n<42;n++){p.auto=0;m.runPlayer(p,0);assert(m.shots.length);m.t+=.24;m.advanceShots()}
 assert.equal(p.arcs,42);assert.equal(p.shield,35);assert(b.hp<b.max)
})
test('elixir upgrade resets only basic abilities, cannot be duplicated',({p,go})=>{
 p.gold=300;go('buy',7);go('buy',9,60);assert.equal(p.potion,1)
 go('buy',9,45);assert.equal(p.potion,2);assert.equal(p.gold,240)
 go('item',0,7);assert.equal(p.potion,2)
 p.cool=[5,4,22];p.techCD=3;p.hp=1;go('item',0,7)
 assert.deepEqual(p.cool,[0,0,22]);assert(!p.techCD&&p.hp===p.max)
 go('buy',9);assert(!p.potion&&p.gold===240)
})
for(const n of [0,6,7])test('booking starts without pausing after unlock '+n,({m,p,go,step})=>{
 go('book',n);assert(m.booking);go('book',3);assert.equal(m.booking.n,n)
 step();assert(!m.quest&&!m.attempt.length)
 m.t=n===0?20:9;m.wave=2;m.kills=240;m.wk=24
 step();assert.equal(m.quest?.n,n);assert(!m.booking);assert.deepEqual(m.attempt,[n])
})
test('booking waits through contested windows and owner can cancel',({m,p,go,step})=>{
 m.t=33;m.wave=2
 go('book',0);step();assert(m.booking&&!m.quest)
 m.action(1,['unbook',0]);assert(m.booking);go('unbook',0);assert(!m.booking)
 go('book',4);m.t=431;step();assert(!m.booking&&!m.attempt.length)
},2)
test('training is opt-in per hero, not billed in menus or on first wave',({p,m,go,step})=>{
 p.gold=450;assert.equal(p.training,-1);go('training',4);go('training','1');m.train(p)
 assert.equal(p.training,-1)
 go('training',1);step()
 assert.equal(p.gold,450);assert.deepEqual(p.stats,[0,0,0])
 m.t=20;step();const r=m.savings(p)
 assert(p.gold>=r.reserve&&p.gold<r.reserve+30)
 assert.equal(p.gold+p.trained[1]*30,460)
 assert.deepEqual(p.stats,p.trained);assert(p.stats[1]>0)
 p.gold+=90;go('training',-1);const a=p.gold;m.train(p);assert.equal(p.gold,a)
})
test('balanced training and one-stat training never spend the protected sum',({p,m,go})=>{
 const r=m.savings(p);assert.equal(r.reserve,30+r.gear+r.ally)
 assert(r.gear>0&&r.ally>0)
 go('training',3);p.gold=r.reserve+260;m.train(p)
 assert.deepEqual(p.trained,[2,2,2]);assert.equal(p.max,124);assert.equal(p.hp,p.max)
 assert.equal(p.gold,r.reserve+80)
 go('training',2);m.train(p);assert.deepEqual(p.stats,[2,2,4])
 assert.equal(p.gold,r.reserve+20)
 p.relic=0;assert.equal(m.savings(p).gear,0)
})
test('training respects countdown, offline state, target lock and death',({m,go,p})=>{
 p.gold=600;go('training',0);p.online=false;m.train(p)
 p.online=true;m.t=280;m.train(p);m.t=299.99;m.train(p)
 m.t=300;p.pets=[{type:p.plan,level:1,lock:true}];m.train(p)
 assert.equal(p.gold,600);assert.equal(p.max,100)
 p.pets=[];p.hp=0;p.death=3;m.train(p)
 assert.equal(p.hp,0);assert(p.max>100&&p.gold<600)
})
test('practice has no automatic spending, endless mode follows the previous selection',({m,go,p,step})=>{
 m.drill={};go('training',1);assert.equal(p.training,-1)
 m.drill=null;p.gold=580;go('training',1);m.t=545;m.state='won';m.overtime();step()
 assert.equal(m.wave,1);assert(p.trained[1]>0)
})
test('short-range transformed hero closes to actual cast range, not just the hunting circle',({p,m,go,step})=>{
 go('repick',12);p.x=195;p.y=260;p.lv=3;go('sub')
 assert.equal(Battle.range(p),165)
 const e=m.boss('wild',{x:735,y:260},1000,'달사슴',{aux:true,life:28,size:32,cast:1.35})
 go('press',e.id);step(90)
 assert(e.open&&e.hp<e.max&&p.cool[0]>0);assert.equal(p.pursuit,null)
 assert(!m.events.some(x=>x.label.includes('사거리 밖')))
})
test('an order cannot track a hidden enemy behind the fog',({p,m,go,step})=>{
 m.fog=true;m.beacon=.1;p.x=200;p.y=264
 const e=m.grunt(0);e.x=910;e.y=240
 go('press',e.id);assert(p.pursuit);step(8)
 assert.equal(p.pursuit,null);assert.equal(p.to,null)
})
console.log(checks,'expedition checks passed')
