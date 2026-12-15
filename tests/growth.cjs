'use strict'
const assert=require('node:assert/strict'),Battle=require('../sim.js'),S=require('../skills.js'),{Heroes}=require('../data.js'),T=require('../tactics.js')
let count=0
function test(name,fn){
 try{fn();count++}catch(e){console.error(name);throw e}
}
function setup(id=0,manualSkills=false){
 const m=new Battle([{hero:id,reserve:id===0?1:0,manualSkills}],{seed:1234}),p=m.P[0]
 m.mob=[];m.spawnIn=100;m.timers=[];p.bases=[];p.auto=60
 const level=n=>{p.xp=n>1?T.xp[n-2]:0;m.tick(1/30)}
 const unit=(x=620,y=274)=>{const e=m.grunt(0);Object.assign(e,{x,y,hp:1e6,max:1e6,speed:0});return e}
 return {m,p,level,unit,act:(...args)=>m.action(0,args)}
}
test('correct unlocks for the four active slots, no early attack on locked input',()=>{
 const {m,p,act,level,unit}=setup(),e=unit()
 act('tech',620,274);act('ult',620,274);act('sub');assert.equal(e.hp,e.max)
 assert.deepEqual(p.ranks,[1,0,0,0]);level(2);assert.deepEqual(p.ranks,[1,1,0,0])
 level(3);assert.deepEqual(p.ranks,[1,1,1,0])
 act('tech',620,274);assert(p.techCD>0);const hp=e.hp
 level(5);act('ult',620,274);assert.equal(e.hp,hp);assert.equal(p.cool[2],0)
 level(6);act('ult',620,274);assert(p.cool[2]>0)
 level(10);assert.equal(p.ranks[3],1)
 level(11);assert.equal(p.ranks[3],2)
 level(16);assert.equal(p.ranks[3],3)
})
test('manual point cap, stale double tap, invalid slot, and resume auto',()=>{
 const {m,p,level,act}=setup(0,true)
 level(5);assert.equal(p.points,2)
 act('learn',3,0);act('learn',9,0);act('learn',0,5);assert.equal(p.points,2)
 act('learn',2,1);act('learn',2,1);act('learn',2,2);assert.equal(p.points,1)
 level(6);assert.equal(p.ranks[3],1);assert.equal(p.points,1)
 level(11);act('learn',3,1);assert.equal(p.ranks[3],2)
 const left=p.points
 act('learn',3,2);assert.equal(p.points,left)
 level(18);assert.equal(p.points,12)
 act('manualSkills',0);assert.deepEqual(p.ranks,[5,5,5,3]);assert.equal(p.points,0)
 level(20);assert.equal(p.points,0);act('learn',0,5);assert.equal(p.ranks[0],5)
})
test('each choice modifies damage or actual cooldown',()=>{
 for(const i of [0,1,2,3]){
  const {p,level,act}=setup(0,true);level(16)
  const power=S.power(p,i),cd=T.abilityCD(p),tech=S.cooldown(p)
  act('learn',i,1)
  assert(S.power(p,i)>power)
  if(i===1)assert(T.abilityCD(p)[1]<cd[1])
  if(i===2)assert(S.cooldown(p)<tech)
  if(i===3)assert(T.abilityCD(p)[2]<cd[2])
 }
})
test('manual ranking makes an actual main hit stronger at the same hero level',()=>{
 const same=rank=>{
  const {act,unit,level}=setup(0,true);level(9)
  if(rank)act('learn',0,1)
  const e=unit();act('hit',e.id);return e.max-e.hp
 }
 assert(Math.abs(same(true)/same(false)-1.075)<1e-6)
})
test('independent cooldowns and shared ranks, including while the other hero plays',()=>{
 const {p,m,act,level,unit}=setup()
 level(10);const e=unit();act('tech',e.x,e.y);act('ult',e.x,e.y)
 const cd=p.techCD,ult=p.cool[2],r=[...p.ranks]
 act('switch');assert.equal(p.techCD,0);assert.equal(p.cool[2],0);assert.deepEqual(p.ranks,r)
 act('tech');for(let j=0;j<34;j++)m.tick(1/30)
 assert(p.techCD>0);act('switch')
 assert.equal(p.hero,0);assert(Math.abs(p.techCD-(cd-34/30))<1e-5);assert(p.cool[2]<ult)
})
test('defeat prevents casting, revival allows it',()=>{
 const {m,p,act,level,unit}=setup()
 level(5);unit();m.hurt(p,1000)
 act('tech',610,260);assert.equal(p.techCD,0)
 m.revive(p);act('tech',610,260);assert(p.techCD>0)
})
test('22 distinct sets of four named abilities, four descriptions of actual gains',()=>{
 const names=Heroes.flatMap(h=>S.labels(h.id))
 assert(names.every(t=>t&&t.trim()));assert.equal(new Set(names).size,88)
 for(const h of Heroes)assert.equal(S.growth(h.id).length,4)
})
test('repicking a hero does not refresh the third cooldown or spend points twice',()=>{
 const {act,p,level}=setup(0,true)
 level(4);act('tech',540,270)
 const cd=p.techCD
 act('repick',3);assert.equal(p.hero,3);assert.equal(p.techCD,cd);assert.equal(p.points,1)
 act('tech',610,280);assert.equal(p.techCD,cd)
})
test('a higher rank also improves defense, ball return and capture in a measurable way',()=>{
 const seen=[]
 for(const learn of [false,true]){
  const bell=setup(17,true),seal=setup(18,true),toad=setup(10,true)
  for(const v of [bell,seal,toad])v.level(10)
  if(learn)for(let r=1;r<5;r++){
   bell.act('learn',1,r);seal.act('learn',1,r);toad.act('learn',0,r)
  }
  bell.act('sub')
  seal.p.ball={life:1.8};seal.p.cool[0]=1;seal.act('sub')
  const target=toad.unit(toad.p.x+94,toad.p.y)
  toad.unit(target.x+96,target.y)
  toad.act('hit',target.id)
  seen.push([bell.p.guard,seal.p.cool[0],toad.p.caught.length])
 }
 assert.deepEqual(seen[0],[2,.85,1]);assert.deepEqual(seen[1],[2.8,.25,2])
})
for(const h of Heroes){
 test(h.name+' suggested touch sequence can be used in order at level 3',()=>{
   const {m,p,level,act,unit}=setup(h.id,true)
   level(3)
   p.hp=56
   const pack=[unit(p.x+80,p.y),unit(p.x+92,p.y+15),unit(p.x+89,p.y-23),unit(p.x+103,p.y+4),unit(p.x+98,p.y-19)]
   const lesson=S.lessons[h.id];assert(lesson.tip.length>10&&lesson.combo.length&&lesson.touch.length)
   for(const i of lesson.actions){
    const target=pack.find(e=>!e.held&&e.hp>0)
    if(i===0){assert.equal(p.cool[0],0);act('hit',target.id);assert(p.cool[0]>0)}
    else if(i===1){act('sub');assert(p.cool[1]>0)}
    else if(i===2){act('tech');assert(p.techCD>0)}
    else assert.fail('Unknown slot')
    for(let j=0;j<8;j++)m.tick(1/30)
   }
   assert(p.links>0)
  })
  test(h.name+' auto curve and large experience gains agree',()=>{
  const {p,level}=setup(h.id)
  for(let j=1;j<=20;j++){
   level(j);assert.equal(p.points,0)
   assert.equal(p.ranks.reduce((a,b)=>a+b),Math.min(18,j))
   const x=setup(h.id);x.level(j);assert.deepEqual(x.p.ranks,p.ranks)
   for(let i=0;i<4;i++)if(p.ranks[i])assert(S.gates[i][p.ranks[i]-1]<=j)
  }
  assert.deepEqual(p.ranks,[5,5,5,3])
 })
 test(h.name+' third move via tap and precise aim, no retarget or path cancellation',()=>{
  for(const aim of [false,true]){
   const {m,p,act,level,unit}=setup(h.id)
   level(10)
   const u=unit();p.target=u.id;act('go',204,213)
   if(h.id===0)p.trace={a:{x:420,y:270},b:{x:708,y:270}}
   if(h.id===2)p.guard=1.25
   if(h.id===5)u.slow=2
   if(h.id===6)p.hp=50
   if(h.id===7){u.rose=3;p.hp=30}
   if(h.id===8)m.zone(p,u,'turret',150,999,8,{age:1})
   if(h.id===18){p.ball={x:549,y:288,life:2};p.cool[0]=.86}
   if(h.id===21){unit(600,272);unit(599,274)}
   const oldPower=p.power
   act('tech',...(aim?[u.x,u.y]:[]))
   assert.equal(p.techCD,S.cooldown(p));assert.equal(p.target,u.id)
   assert.deepEqual(p.to,{x:204,y:213})
   const cd=p.techCD,amt=p.damage
   act('tech',605,260);assert.equal(p.damage,amt);assert.equal(p.techCD,cd)
   if(h.id===0)assert(m.own(p,'delay').length)
   if(h.id===1)assert(p.shield>0&&u.stun>0)
   if(h.id===2)assert(u.shred>0)
   if(h.id===3)assert(p.mark===u.id&&p.power>0)
   if(h.id===4)assert(m.own(p,'battery').length)
   if(h.id===5)assert(u.stun>0)
   if(h.id===6)assert(p.hp>50&&p.shield>0)
   if(h.id===7)assert(p.hp>30&&u.weak>0)
   if(h.id===8)assert(m.own(p,'drone').length&&m.own(p,'turret')[0].boost)
   if(h.id===9)assert(u.root>0)
   if(h.id===10)assert(m.own(p,'acid').length)
   if(h.id===11)assert(m.own(p,'delay').length)
   if(h.id===12)assert(u.root>0)
   if(h.id===13)assert(u.root>0&&p.knot)
   if(h.id===14)assert(m.own(p,'clay').length&&p.power===Math.min(oldPower+4,20))
   if(h.id===15)assert(p.tide&&p.power&&u.x>620)
   if(h.id===16)assert.equal(p.puppet.x,620)
   if(h.id===17)assert.equal(p.power,2)
   if(h.id===18)assert.equal(p.cool[0],0)
   if(h.id===19)assert(u.stun>0&&p.history.length===1)
   if(h.id===20)assert(p.pot&&p.history.length===2)
   if(h.id===21)assert.equal(p.marks.length,3)
   for(let j=0;j<51;j++)m.tick(1/30)
   assert(p.damage>0||h.id===6&&p.shield>0)
   assert(p.techCD<cd);assert(m.mob.every(v=>Number.isFinite(v.hp+v.x+v.y)))
  }
 })
}
console.log(count+' growth checks passed · 22 tap and drag casts, rank curves and manual/automatic upgrades.')
