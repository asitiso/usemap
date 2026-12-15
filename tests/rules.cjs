'use strict'
const assert=require('node:assert/strict')
const Battle=require('../sim.js'),{Mix,Schedule,Names}=require('../data.js')
let passes=0
function test(name,fn){
 let m=new Battle([{hero:0,reserve:4}],{seed:1234})
 m.mob=[];m.spawnIn=100;m.timers=[]
 fn(m,m.P[0],(...a)=>m.action(0,a))
 passes++
}
test('spawn around both lower corners and the upper half',m=>{
 const pts=Array.from({length:400},(_,i)=>m.edge(i/400))
 for(let check of [p=>p.y>540&&p.x<100,p=>p.y>540&&p.x>860,p=>p.x<0,p=>p.y<0,p=>p.x>960])assert(pts.some(check))
})
test('target independent of movement, swap & cool-down', (m,p,send)=>{
 let e=m.boss('side',{x:512,y:235},1200)
 send('go',820,388);send('hit',e.id);assert.deepEqual(p.to,{x:820,y:388})
 const t=p.cool[0];assert(t>0);send('switch');assert.equal(p.hero,4);assert.equal(p.cool[0],0);send('switch');assert.equal(p.hero,4)
 m.tick(1.1);send('switch');assert.equal(p.hero,0);assert(p.cool[0]>0&&p.cool[0]<t)
})
test('locked inventory, cost confirmation and role fusion',(m,p,send)=>{
 p.gold=900;p.bag=[6,6,6,6];p.moon=3
 send('protect',0);send('mix',0,20,'');assert.equal(p.gold,900);send('protect',0)
 send('mix',0,50,'');assert.equal(p.gold,900)
 send('mix',0,20,'');assert.equal(p.gold,880)
 send('mix',2,20,'');send('up',0,1,'');send('ascend',0)
 assert.equal(p.pets[0].level,3);assert.equal(p.pets[0].other,2)
 assert.equal(p.gold,720);assert.equal(p.moon,0)
 p.choices=1;send('treasure',1);assert(p.flame)
})
for(const [i,[name]] of Mix.entries())test(name,(m,p,send)=>{
 p.gold=900;p.bag=[3,3,3,3];p.moon=3;p.token=1
 send('mix',i,20,'');send('up',0,2,'');send('limit',0);assert.equal(p.pets[0].level,4)
 assert.equal(p.pets[0].bonus,2);assert.equal(p.token,0)
})
test('third draw guarantee, protection and lending',(m,p,send)=>{
 p.gold=45;p.odds=2;p.want=1
 const n=p.bag[1]
 send('summon',1,'roll');assert.equal(p.bag[1],n+1)
 let t=new Battle([{hero:0},{hero:1}]),[a,b]=t.P
 a.bag[1]=1;const k=b.bag[1];t.action(0,['send',1,1]);assert.equal(b.bag[1],k+1);assert.equal(a.bag[1],0)
})
test('two arena unlocks at different thresholds',(m,p,send)=>{
 m.kills=240;m.wk=23;send('challenge',7);assert(!m.quest)
 send('challenge',6);assert.equal(m.quest.n,6);m.finishQuest(true);m.wk=24
 send('challenge',7);assert.equal(m.quest.n,7);m.finishQuest(true);assert(p.chain);assert.deepEqual(p.stats,[1,1,1])
})
test('gear use, revive and cap', (m,p,send)=>{
 p.gold=180;send('buy',6);send('buy',1);send('buy',5);assert.deepEqual(p.gear,[6,1]);assert.equal(p.gold,100)
 send('item',0,6);assert.equal(p.itemCD,0)
 let e=m.boss('side',{x:500,y:240},1000);send('item',e.id,6);assert.equal(p.itemCD,20);assert.equal(e.weak,4)
 send('buy',8);m.hurt(p,300);assert(p.death>0);send('revive');assert.equal(p.hp,p.max);assert(!p.talisman)
})
test('HQ failure',m=>{m.hp=0;m.tick(1/30);assert.equal(m.reason,'달등 본부 파괴')})
test('siege failure',m=>{
 m.siege=.01;for(let i=0;i<76;i++)m.grunt(2)
 m.tick(1/30);assert.equal(m.reason,'포위 한계 초과')
})
for(const [index,[,end,kind]] of Schedule.entries())test('timeout '+kind,m=>{
 m.t=end-1/30;m.schedule=index+1;m.wave=30
 m.objective={type:kind,end};m.boss(kind,{x:320,y:280},100)
 m.tick(1/30);assert.equal(m.reason,(kind==='call'?'반격':Names[kind])+' 시간 초과')
})
test('heart needs a direct final hit', (m,p,send)=>{
 m.t=600-1/30;m.stage=2;m.schedule=8;m.wave=30;m.objective={type:'call',end:600}
 const e=m.boss('heart',{x:370,y:265},12);e.open=true;m.strike(p,e,900)
 assert.equal(e.hp,1);send('hit',e.id);m.tick(1/30);assert.equal(m.state,'won')
 m.overtime();m.tick(1/30);assert.equal(m.state,'play');assert.equal(m.wave,1);assert(m.endlessAt>=600)
})
test('AFK despite advanced defenders',m=>{
 const p=m.P[0];p.gold=900;p.moon=10;p.token=1;p.bag=[4,4,4,4]
 m.action(0,['mix',0,20,'']);m.action(0,['up',0,1,'']);m.action(0,['limit',0])
 for(let i=0;i<3500;i++)m.tick(1/30)
 assert.equal(m.reason,'외곽 봉인 시간 초과')
})
console.log(passes+' rules passed')
