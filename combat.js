'use strict'
// Shared by the offline client and authoritative room. One source of truth for
// the roster, both comparison sheets, damage, movement range and resource bars.
const Combat=(()=>{
 const attr=['힘','민첩','지혜']
 const roles=['방어','돌격','사격','술사','지원']
 // Role, primary, str/agi/int, gains per level, base armor, basic reach,
 // base interval (before agility), base damage, impact pattern and innate.
 const book=[
  [3,2,[12,12,22],[.70,.65,1.25],-3.6,264,.53,4,'ink','먹 번짐','평타가 뒤쪽 76까지 번져 관통합니다.'],
  [0,0,[26,10,10],[1.45,.50,.65],3.0,73,.69,11,'horn','길목 봉쇄','주변 65 안에서 적 셋을 붙잡고 본부 곁에서 받는 피해가 45% 줄어듭니다.'],
  [1,1,[17,23,10],[.90,1.25,.45],-2,70,.47,4,'slash','홍련 연격','평타 세 번째마다 붉은 검풍이 퍼집니다. 삼연참 뒤의 평타는 2.3배입니다.'],
  [2,1,[13,22,12],[.70,1.30,.60],-3,321,.55,5,'falcon','활공','멀리 있는 적에게 평타 피해가 최대 32% 증가합니다.'],
  [3,2,[14,14,21],[.65,.70,1.25],-2,240,.58,7,'bolt','잔류 전하','세 번째 평타가 근처의 다른 적에게 70%로 튑니다.'],
  [3,2,[16,11,21],[.85,.55,1.20],0,229,.62,9,'frost','찬 바람','평타가 적을 0.55초 늦추고 이미 얼어붙은 적에게 피해를 25% 더 줍니다.'],
  [4,0,[21,10,18],[1.15,.50,.95],2,82,.67,12,'sun','여명 오라','평타 네 번마다 자신과 주변 아군을 회복시킵니다. 가까운 아군은 방어력 +2.'],
  [3,2,[12,15,21],[.65,.75,1.20],-3,218,.55,6,'rose','핏빛 향기','장미 낙인이 있는 적을 평타로 치면 체력 3을 흡수합니다.'],
  [2,1,[18,18,12],[.95,1.10,.55],1,244,.56,10,'cog','맞물림','설치한 포탑 130 안에서 평타 간격이 20% 짧아집니다.'],
  [0,0,[25,9,15],[1.40,.40,.80],3.8,95,.74,13,'root','뿌리 방벽','발밑 74 안의 적 셋을 붙잡습니다. 멈춰 있을 때 물리 방어력 +4.'],
  [1,0,[22,15,11],[1.20,.85,.55],-.1,106,.62,10,'gulp','배불리','삼킨 적 한 명당 평타 피해 +15%, 방어력 +1.'],
  [4,0,[19,13,16],[1.10,.65,.85],-.2,174,.62,12,'drum','강박','매초 정박에 맞은 평타는 더 넓게 퍼지며 가까운 아군 마나를 3 회복합니다.'],
  [1,1,[16,18,15],[.85,1.05,.70],-2,248,.57,9,'paper','두 얼굴','부적을 날리는 산신에서 백호로 변하면 발톱 피해 ×1.6, 방어력 +3.'],
  [4,1,[12,21,15],[.60,1.20,.80],-2.5,202,.52,5,'silk','비단 날개','이동 중 평타 간격이 18% 짧아집니다.'],
  [1,0,[23,11,14],[1.30,.55,.75],1,91,.68,13,'clay','군왕의 호위','주변 170의 토우 수에 따라 평타 피해가 최대 36% 증가합니다.'],
  [3,2,[14,13,22],[.75,.60,1.25],-2,214,.55,6,'tide','물보라','밀물에 휩쓸린 적을 평타로 치면 물결이 넓게 퍼집니다.'],
  [2,1,[13,19,17],[.65,1.05,.90],-2.8,258,.59,10,'doll','합동극','꼭두각시 주위 150 안의 적에게 평타가 35% 더 강합니다.'],
  [0,0,[27,8,14],[1.40,.40,.80],4.5,79,.76,13,'bell','철벽 종각','주변 68 안에서 적 셋을 붙잡습니다. 적에게 맞으면 진동이 쌓입니다.'],
  [2,1,[17,20,11],[.95,1.15,.50],-2,234,.57,9,'ball','연속 곡예','홀수 번째 평타가 55%의 위력으로 다음 적에게 한 번 더 튑니다.'],
  [3,2,[11,14,24],[.60,.65,1.35],-3.1,283,.66,9,'sand','시간차','네 번째 평타마다 전술기 대기시간이 0.6초 짧아집니다.'],
  [4,2,[16,10,23],[.85,.50,1.25],-.4,183,.65,10,'potion','부식약','세 번째 평타에 적을 2초간 마법에 취약하게 만듭니다.'],
  [2,2,[11,16,22],[.55,.85,1.20],-3.6,346,.73,15,'star','천체 관측','별을 새긴 적에게 평타 피해 +45%. 가장 긴 평타 사거리입니다.']
 ].map(([role,key,base,grow,plate,reach,period,force,shape,trait,tip],hero)=>
   ({hero,role:roles[role],key,base,grow,plate,reach,period,force,shape,trait,tip,hold:[0,65,0,0,0,0,0,0,0,74,0,0,0,0,0,0,0,68,0,0,0,0][hero]}))
 const tiger={...book[12],reach:78,shape:'claw',period:.52,plate:1}
 const profile=p=>p.hero===12&&p.form?tiger:book[p.hero]
 const type=h=>h.reach<=110?'근접':h.reach<210?'중거리':'원거리'
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const pack=(i,lv=1,stats=[0,0,0],form=false)=>{
  const h=profile({hero:i,form}),steps=Math.max(0,lv-1)
  const vals=h.base.map((x,k)=>x+Math.floor(h.grow[k]*steps+.00001)+stats[k])
  const [str,agi,int]=vals
  const rank=lv<=6?lv:6+(lv-6)*4/14
  return {vals,max:52+4*str+8*stats[0],cap:15*int,regen:.05*str,recover:3.2+.19*int,
   armor:Math.round((h.plate+.3*agi)*10)/10,
   pace:Math.max(.21,h.period/(1+.02*agi+.011*(rank-1))-.0055*stats[1]),
   power:(h.force+vals[h.key]+(6.9+Math.max(0,h.period-.54)*17)*(rank-1))*(1+.115*stats[1])*(form?1.6:1)}
 }
 function sync(p,exchange=false){
  const s=pack(p.hero,p.lv,p.stats,p.form)
  const first=!p.cap
  const transfer=(n,old,next)=>!old?next:Math.min(next,exchange||first?next*n/old:n+Math.max(0,next-old))
  p.hp=p.death?0:transfer(p.hp,p.max,s.max)
  p.mp=transfer(p.mp,p.cap,s.cap)
  p.max=s.max;p.cap=s.cap
  if(first){p.strokes=0;p.blocksHeld=0;p.flinch=0;p.swing=0;p.swingDir=0;p.struck=0}
  p.build=s;p.buildId=p.hero*100+p.lv+(p.form?50:0)
 }
 function ensure(p){if(!p.build||p.hero*100+p.lv+(p.form?50:0)!==p.buildId)sync(p,true)}
 const cost=[11,15,21,42]
 function gain(p,n){if(!p.death)p.mp=Math.min(p.cap,p.mp+n)}
 function enough(m,p,k){
  ensure(p)
  if(p.mp+.0001>=cost[k])return true
  m.note('마나 '+Math.ceil(cost[k]-p.mp)+' 부족 · 평타로 회복',p.i);return false
 }
 function spend(p,k){p.mp=Math.max(0,p.mp-cost[k])}
 const covers=(m,p)=>!!m?.P.some(v=>v!==p&&v.hero===6&&!v.death&&dist(v,p)<=150)
 function armor(m,p){return p.build.armor+(p.hero===9&&!p.to&&!p.dash?4:p.hero===10?p.caught.length:0)+(covers(m,p)?2:0)}
 const factor=v=>v>=0?1/(1+.06*v):2-Math.pow(.94,-v)
 const defenses=['경장','보통','중갑','건물','영웅','비무장']
 const attacks={normal:'일반',pierce:'관통',siege:'공성',magic:'마법',chaos:'혼돈',spell:'주문',hero:'영웅'}
 const table={
   normal:[1,1.5,1,.7,1,1],pierce:[2,.75,1,.35,.5,1.5],siege:[1,.5,1,1.5,.5,1.5],
   magic:[1.25,.75,2,.35,.5,1],chaos:[1,1,1,1,1,1],spell:[1,1,1,1,.7,1],hero:[1,1,1,.5,1,1]
 }
 function defense(e){
  if(!e.kind)return [1,0,2][e.type]??5
  if(e.kind==='heart'||e.kind==='seal'||e.kind==='fort')return 3
  if(e.kind==='wild'||e.kind==='ward')return 5
  // Monsters and guardians already have a timed defensive mechanic. Reserve
  // heroic spell resistance for duellists, enemy champions and player copies.
  if(e.kind==='bounty')return [2,0,1][e.bounty]??2
  if(e.side||e.kind==='captain'||e.kind==='double'||e.kind==='chase')return 4
  return 2
 }
 function incoming(m,p,attack){return table[attack][4]*(attack==='spell'?1:factor(armor(m,p)))}
 function outgoing(e,attack){
  // The steel shell is an armor value, separate from the finite boss barrier.
  const v=attack==='spell'||e.kind||e.type!==2||e.shred>0?0:8.5
  return table[attack][defense(e)]*factor(v)
 }
 function tempo(m,p){
  let pace=p.build.pace
  if(p.hero===13&&p.to)pace*=.82
  if(p.hero===8&&m?.zones.some(z=>z.i===p.i&&z.type==='turret'&&z.life>0&&dist(z,p)<=130))pace*=.8
  return Math.max(.18,pace)
 }
 function power(m,p,e,glove=false){
  let d=p.build.power*(glove?1.45:1)
  if(e&&e.kind&&defense(e)!==3&&profile(p).reach<=110&&dist(p,e)<=110)d*=1.35
  if(p.hero===2&&p.power)d*=2.3
  if(p.hero===3&&e)d*=1+.32*Math.min(1,dist(p,e)/book[3].reach)
  if(p.hero===5&&e&&(e.root>0||e.stun>0))d*=1.25
  if(p.hero===10)d*=1+.15*p.caught.length
  if(p.hero===14&&m)d*=1+Math.min(3,m.zones.filter(z=>z.i===p.i&&z.life>0&&(z.type==='clay'||z.type==='king')&&dist(z,p)<=170).length)*.12
  if(p.hero===16&&e&&p.puppet&&dist(e,p.puppet)<=150)d*=1.35
  if(p.hero===21&&e&&p.marks.some(v=>v.id===e.id))d*=1.45
  return d
 }
 // A shield bearer intercepts up to three simultaneous grunts, briefly. The
 // enemies resume their approach if the hero moves away, dies or changes roles.
 function screen(m,e){
  if(e.screened)return null
  for(const p of m.P){
   if(p.death||p.blocksHeld>=3)continue
   const r=profile(p).hold
   if(r&&dist(p,e)<=r){
    e.screened=true;e.wall=p.i;e.clash=m.t+1.25;p.blocksHeld++
    return p
   }
  }
  return null
 }
 function holding(m,e){
  const p=m.P[e.wall]
  if(!p||p.death||!profile(p).hold||m.t>=e.clash||dist(p,e)>profile(p).hold+9)return null
  p.blocksHeld++;return p
 }
 return {attr,roles,book,profile,type,pack,sync,ensure,cost,gain,enough,spend,covers,armor,factor,defenses,attacks,table,defense,incoming,outgoing,tempo,power,screen,holding}
})()
if(typeof module!=='undefined')module.exports=Combat
