'use strict'
const assert=require('node:assert/strict')
const Battle=require('../sim.js'),T=require('../tactics.js'),{Heroes,Names}=require('../data.js')
const x=x=>Number.isFinite(x)
const near=(a,b)=>Math.abs(a-b)<1e-6
let checks=0
function test(label,fn,v={}){
 const m=new Battle([{hero:0,...v}],{seed:348})
 m.mob=[];m.timers=[];m.spawnIn=1000;m.fx=[]
 const p=m.P[0];p.auto=100;p.bases=[]
 const act=(...a)=>m.action(0,a)
 const step=(frames=1)=>{for(let i=0;i<frames;i++)m.tick(1/30)}
 try{fn({m,p,act,step})}catch(e){console.error('Failed:',label);throw e}
 checks++
}
const boss=(m,x=493,y=230,hp=9000)=>m.boss('side',{x,y},hp,'표적',{side:true})
assert.equal(T.arts.length,22)
assert.equal(new Set(T.arts.map(a=>a[0])).size,22)
for(let i=0;i<Heroes.length;i++)test('level 20 '+Heroes[i].name,({m,p,act,step})=>{
 p.xp=T.xp.at(-1)-1;step()
 assert.equal(p.lv,19)
 p.xp++;step();assert.equal(p.lv,20)
 const b=boss(m)
 act('go',793,411);act('hit',b.id)
 assert.deepEqual(p.to,{x:793,y:411})
 assert.equal(p.artCD,9)
 assert(m.fx.some(f=>f.txt===T.arts[i][0]))
 assert(b.hp<b.max||p.hero===0)
 step(90);assert(p.artCD>5.9&&p.artCD<6.1)
 assert(m.P.every(t=>x(t.x+t.y+t.hp))&&m.mob.every(t=>x(t.x+t.y+t.hp)))
 act('aim',714,338)
 assert(p.artCD<6.1)
 step(181);assert.equal(p.artCD,0)
},{hero:i})
for(let i=0;i<6;i++)test('forge '+i,({m,p,act})=>{
 const r=T.relics[i],a=r.parts[0],b=r.parts[1]
 p.gold=600
 act('wish',i);assert.equal(p.wish,i)
 act('buy',a);assert(T.kit(p,a))
 const bill=T.recipe(p,i);assert.equal(bill.cost,r.cost+40);assert.deepEqual(bill.missing,[b])
 act('forge',i,bill.cost+40);assert.equal(p.relic,-1);assert.equal(p.gold,560)
 act('forge',i,bill.cost);assert.equal(p.relic,i)
 assert.equal(p.gear.length,0)
 assert(T.kit(p,a)&&T.kit(p,b))
 assert.equal(p.gold,520-r.cost)
 const amt=p.gold
 act('buy',b);act('forge',i,bill.cost)
 assert.equal(p.gold,amt)
})
test('bulk respects wish & live event',({m,p,act})=>{
 p.gold=420;p.wish=0
 act('wisdom',2);assert.equal(p.gold,420)
 act('wisdom',3);assert.equal(p.gold,150);assert.deepEqual(p.stats,[3,3,3])
 p.gold=420;m.t=290;act('wisdom',3);assert.equal(p.gold,420)
})
test('staggered main/sub window and empowered attack',({m,p,act,step})=>{
 p.lv=2
 let e=boss(m)
 act('hit',e.id);act('sub')
 assert.equal(p.links,1);assert(p.focus>0);assert.equal(p.auto,0)
 step()
 assert.equal(p.focus,0);assert.equal(m.shots.length,1);assert(m.shots[0].charge)
 step(6);assert.equal(p.empowered,1);assert.equal(m.shots.length,0)
 step(100);act('hit',e.id);step(100);act('sub')
 assert.equal(p.links,1)
})
test('command buffer casts exactly once',({m,p,act,step})=>{
 const e=boss(m);p.cool[0]=.15;act('hit',e.id);step(4);assert(p.queued)
 step(2);assert.equal(p.queued,null);assert(p.cool[0]>2)
 const old=e.hp;step(10);assert.equal(e.hp,old)
})
test('auto aim rejects empty range on lock-on heroes',({m,p,act})=>{
 act('aim',615,295);assert.equal(p.cool[0],0)
 const e=boss(m,618,288);act('aim',608,289);assert.equal(p.target,e.id);assert(e.hp<e.max)
},{hero:3})
test('direction aim at ground - no hostile required',({p,act})=>{
 act('aim',641,222);assert(p.cool[0]>0&&p.trace.b.x>p.x&&p.trace.b.y<p.y)
})
test('mark finisher and refund',({m,p,act})=>{
 const e=m.grunt(2);Object.assign(e,{x:545,y:310,max:250,hp:100})
 const before=p.gold
 assert(T.executeReady(e));act('hit',e.id)
 assert.equal(p.precision,1);assert.equal(p.gold,before+2)
 assert(near(p.cool[0],T.abilityCD(p)[0]*.6));assert.equal(e.hp,0)
})
test('avoid line, reward, keep path, cooldown and death',({m,p,act,step})=>{
 const e=boss(m,416,270)
 T.forecast(m,e,'line',{x:770,y:270},39,.47,30)
 assert(T.danger(m,p))
 act('go',900,110);act('dash')
 const q=p.dash.target
 assert(!T.inDanger(m.hazards[0],q))
 act('dash',20,493);assert.equal(p.dash.target,q)
 step(16)
 assert.equal(p.evaded,1);assert.equal(p.hp,p.max);assert(p.dashCD<4);assert(p.focus>0);assert(p.to)
 p.death=1;p.dashCD=0;act('dash');assert(!p.dash)
})
test('shield step and direct aim',({m,p,act,step})=>{
 act('dash',440,270);step(6)
 assert.equal(p.x,438);assert.equal(p.shield,21);assert.equal(m.shield,5)
},{rune:1})
test('storm step hits path only',({m,p,act})=>{
 const a=boss(m,586,270),b=boss(m,586,360)
 act('dash',860,270);assert(a.hp<a.max);assert.equal(b.hp,b.max)
},{rune:2})
test('ring has a safe core and a safe outside',({m,p,step})=>{
 const e=boss(m,416,270)
 const h=T.forecast(m,e,'ring',e,230,.37,26,{inner:87})
 assert(!T.inDanger(h,e));assert(!T.inDanger(h,{x:718,y:270}));assert(T.inDanger(h,p))
 step(12);assert(near(p.hp,p.max-26*.70+3/30));assert.equal(p.evaded,0);assert.equal(m.hazards.length,0)
})
test('killing the caster cancels pending damage',({m,p,step})=>{
 const e=boss(m)
 T.forecast(m,e,'disk',p,300,.6,60);e.hp=0;step(22);assert.equal(p.hp,100);assert.equal(m.hazards.length,0)
})
test('interruption clears telegraph and exposes the charger',({m,p,act,step})=>{
 p.lv=6;const e=m.boss('gate2',{x:532,y:220},1800)
 T.bossAttack(m,e,p);act('ult',e.x,e.y);step(40)
 assert(!m.hazards.length);assert(e.window>0);assert.equal(p.hp,p.max)
},{hero:17})

test('every post needs an intentional attack; ward armor matches captures',({m,p,act})=>{
 for(const sec of [31,139,266]){m.t=sec;T.world(m,0)}
 assert.equal(m.posts.length,3)
 const towers=m.mob.filter(e=>e.kind==='fort')
 assert.equal(towers.length,3)
 const take=e=>{
  m.strike(p,e,1e7);assert(!e.open);assert.equal(e.hp,e.max)
  p.x=e.x+25;p.y=e.y;p.cool[0]=0;act('hit',e.id)
  assert(e.open&&e.hp<e.max)
  m.strike(p,e,1e7);assert(m.posts[e.post].captured)
 }
 take(towers[0])
 assert.equal(m.captures,1)
 m.t=510;m.schedule=7;m.wave=26;m.scheduleTick()
 const w=m.mob.find(e=>e.kind==='ward'),c=m.mob.find(e=>e.kind==='call')
 assert.equal(w.title,Names.ward);assert.equal(w.armor,640+2*970)
 assert.equal(c.armor,2200)
 take(towers[1]);assert.equal(w.armor,640+970)
 take(towers[2]);assert.equal(w.armor,640);assert.equal(p.captures,3)
 m.strike(p,w,1e7);assert.equal(c.armor,0)
 m.strike(p,c,1e7);m.scheduleTick()
 assert.equal(m.mob.find(e=>e.kind==='mask').layers,2)
})
test('fortresses fire during the final assault',({m,p,act})=>{
 m.t=31;T.world(m,0)
 const e=m.mob.find(e=>e.kind==='fort')
 p.x=e.x;p.y=e.y+46;act('hit',e.id);m.strike(p,e,1e7)
 m.posts[0].shot=10
 const enemy=m.grunt(1)
 Object.assign(enemy,{x:e.x,y:e.y+60})
 m.t=460;m.wave=23;m.scheduleTick()
 assert.equal(m.surge,3)
 m.t=462;T.world(m,0);assert(enemy.hp<enemy.max);assert.equal(m.surge,2)
 m.t=470;T.world(m,0);assert.equal(m.surge,1)
})
test('neutral monster can expire or give the whole team timed power',({m,p,act})=>{
 m.t=82;T.world(m,0)
 let e=m.mob.find(t=>t.kind==='wild')
 assert(!e.open);T.support(m,e,29)
 assert.equal(e.hp,0);assert.equal(m.bless,0);assert.equal(m.hunts,0)
 m.t=208;T.world(m,0);e=m.mob.find(t=>t.kind==='wild'&&t.hp>0)
 p.x=e.x;p.y=e.y-80;act('hit',e.id)
 assert(e.open);m.strike(p,e,1e6)
 assert.equal(m.hunts,1);assert.equal(m.bless,35);assert.equal(m.shield,7)
 const test=boss(m);m.strike(p,test,100);assert.equal(test.max-test.hp,122)
 T.world(m,36);assert.equal(m.bless,0);m.strike(p,test,100);assert.equal(test.max-test.hp,222)
})
test('arena damage zones and linked twin healing',({m,p,act})=>{
 m.wk=24;act('challenge',7);const {ring}=m.quest
 const [a,b]=m.mob
 assert(a.arena&&b.arena&&ring)
 p.x=24
 m.strike(p,b,100);assert.equal(b.max-b.hp,35)
 p.x=ring.x;p.y=ring.y;m.strike(p,b,100);assert.equal(b.max-b.hp,165)
 const old=b.hp
 m.runBoss(a,3);assert(b.hp>old)
 m.strike(p,a,1e5);const now=b.hp;m.runBoss(b,3);assert.equal(b.hp,now)
})
test('single trial and team mirror do not copy skills',({m,p,act})=>{
 m.t=112;p.hero=14;p.stats[1]=6
 act('challenge',4);const t=m.mob[0]
 assert.equal(t.image,14);assert.equal(t.cloneDamage,32);assert.equal(t.skin,-1)
 m.runBoss(t,3);assert.equal(m.hazards.length,0)
 m.finishQuest(true);m.t=402;act('challenge',3)
 assert.equal(m.mob.filter(e=>e.hp>0).length,3)
})
test('outpost reinforcement stops after capture',({m,p,act})=>{
 m.t=31;T.world(m,0)
 const post=m.mob.find(e=>e.kind==='fort')
 T.support(m,post,9)
 assert.equal(m.mob.filter(a=>!a.kind).length,2)
 p.x=post.x;p.y=post.y+38;act('hit',post.id);m.strike(p,post,1e6)
 const before=m.mob.filter(t=>!t.kind).map(t=>t.hp)
 T.world(m,1)
 assert(m.mob.filter(t=>!t.kind).some((t,i)=>t.hp<before[i]))
})
test('8 seats and party signals',()=>{
 const b=new Battle(Array.from({length:8},(_,i)=>({hero:i})),{seed:4})
 assert.equal(new Set(b.P.map(p=>p.x+','+p.y)).size,8)
 b.action(7,['ping','본부 수비']);assert.equal(b.signal.by,7);assert.equal(b.signal.x,480);assert.equal(b.signal.y,270)
 b.action(7,['ping','보스 합류']);assert.equal(b.signal.text,'본부 수비')
})
test('relic passives do not remove the component bonuses',({m,p,act,step})=>{
 p.gold=420
 act('forge',3,140);act('dash',703,233)
 const e=boss(m)
 p.lv=6;act('hit',e.id);act('sub')
 assert(near(p.dashCD,5.4-2));assert(near(p.cool[0],2.45*.78))
 step(108);assert.equal(p.dashCD,0)
})
test('two stacks on a final mask cannot both drop in one attack',({m,p,act})=>{
 const e=m.boss('mask',{x:400,y:228},8000,null,{layers:2,window:2})
 act('hit',e.id);assert.equal(e.layers,1);assert(!e.open);assert(!e.window)
 p.cool[0]=0;e.window=1;act('hit',e.id);assert(e.open)
})
for(const rune of [0,1,2])for(const kind of ['line','ring','disk'])test('smart dodge holds old move '+rune+' '+kind,({m,p,act,step})=>{
 const e=boss(m,410,270)
 T.forecast(m,e,kind,kind==='line'?{x:770,y:270}:kind==='disk'?p:e,kind==='line'?40:kind==='disk'?87:241,1.17,25,{inner:kind==='ring'?79:0})
 act('go',528,268);act('dash')
 step(36);assert.equal(p.evaded,1)
 assert.equal(p.hp,p.max)
 step(45);assert(p.to===null&&p.x===528&&p.y===268)
},{rune})
test('smart dodge honors fresh order',({m,p,act,step})=>{
 const e=boss(m,410,270)
 T.forecast(m,e,'ring',e,240,1.6,25,{inner:76})
 act('go',580,230);act('dash');step(6);assert(p.safeRoute)
 act('go',615,230);step(30)
 assert(!p.safeRoute);assert(p.x>530)
})
test('quick targeting never gives away mirror puzzle',({m,p,act,step})=>{
 const e=m.boss('gate3',{x:510,y:227},900)
 m.boss('double',{x:450,y:313},900)
 act('aim');assert(!e.open);assert(!p.cool[0])
 act('hit',e.id);assert(e.open)
})
test('combined clay damage does not apply wisdom a second time',({m,p,act,step})=>{
 p.stats[2]=10;p.lv=10;p.xp=600
 const target=boss(m,580,270,1e6)
 for(let i=0;i<5;i++)m.zone(p,p,'clay',155,5,50)
 act('sub');const z=m.own(p,'king')[0]
 assert.equal(m.own(p,'clay').length,0);assert(z)
 step();assert(near(target.max-target.hp,z.force))
},{hero:14})
console.log(checks+' combat checks passed, including all 22 masteries, 6 builds and 3 movement skills.')
