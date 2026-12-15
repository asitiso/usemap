'use strict'
// One set of prices and rules serves touch previews, single player and co-op.
const Citadel=(()=>{
 const T=typeof module!=='undefined'?require('./tactics.js'):Tactics
 const {Heroes}=typeof module!=='undefined'?require('./data.js'):GD
 const home={x:480,y:270}
 const pos=v=>({x:v.x,y:v.y})
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const levels=['본부','방어탑']
 const skills=[
  ['긴급 수리','본부 내구 +12 · 살아 있는 팀원 체력 30% 회복',24],
  ['달빛 결계','12초간 모든 영웅 피해 35% 감소 · 본부 방벽 +10',36],
  ['깃발 영입','가까운 일반 적을 32초간 아군 용으로 바꿔 동료와 배치',35]
 ]
 const commands=['build','wood','aid','supply','formation','lead','lot']
 const playerName=p=>(p.i+1)+'P '+Heroes[p.hero].name
 function init(m){
  m.keep={levels:[0,0],cool:[0,0],aura:0,shielded:0,repairs:0,found:0,used:0,orders:0}
  m.leader=0;m.handoff=0;m.offlineFor=0;m.lots=null
  for(const p of m.P)Object.assign(p,{timber:m.easy?2:1,given:[0,0],camp:null,dragon:null,dragonCD:0,contributed:0,donateCD:0})
 }
 function income(m,count=1){
  for(const p of m.P)p.timber+=count
  m.keep.found+=count
 }
 function wave(m){
  if(m.wave>1&&m.wave%3===1)income(m)
  const gain=m.keep.levels[0]*2
  if(gain)addShield(m,gain)
 }
 function addShield(m,amount){
  let current=m.shield
  m.shield=Math.min(35,current+amount)
  m.keep.shielded+=m.shield-current
 }
 function leader(m,i){
  const p=m.P[i]
  if(!p?.online||m.leader===i)return
  m.leader=i;m.handoff++;m.offlineFor=0
  m.note('새 방장 · '+playerName(p))
 }
 function buildPrice(m,i){return [2,3,4][m.keep.levels[i]]??0}
 function assign(m,p,n){
  if(!Number.isInteger(n)||n<0||n>5)return
  if(n===2&&p.death)return m.note('부활 후 현재 위치를 지정할 수 있습니다',p.i)
  const site=m.posts[n-3]
  if(n>=3&&!site?.captured)return m.note('먼저 거점을 점령하세요',p.i)
  p.camp=n===2?pos(p):n>=3?pos(site):null
  for(const a of [...p.bases,...p.pets])a.def=n!==1
  if(p.dragon)p.dragon.def=n!==1
  m.keep.orders++
  m.effect('ring',p.camp||(n?p:home),'#96ffee',76,.4)
  m.note(n===1?'전원 동행':n===0?'전원 본부 수비':'지정한 위치를 수비합니다',p.i)
 }
 function anchor(p,u){return p.death||!p.online?home:u.def?p.camp||home:p}
 function recruit(m,p){
  const valid=e=>e&&!e.kind&&!e.held&&e.hp>0&&dist(p,e)<=315
  let e=m.get(p.target)
  if(!valid(e))e=m.closest(p,315,valid)
  return valid(e)?e:null
 }
 function cooldown(m,p,n){return n===2?p.dragonCD:m.keep.cool[n]}
 function canAid(m,p,n){
  if(!skills[n]||p.timber<1||cooldown(m,p,n)>0)return false
  if(n===0&&m.hp===m.max&&!m.P.some(v=>!v.death&&v.hp<v.max))return false
  if(n===2&&(p.death||!recruit(m,p)))return false
  return true
 }
 function aid(m,p,n){
  if(!canAid(m,p,n))return m.note('목재와 발동 조건을 확인하세요',p.i)
  const k=m.keep
  if(n===0){
   const heal=Math.min(12,m.max-m.hp)
   m.hp+=heal;k.repairs+=heal
   for(const a of m.P)if(!a.death){
    a.hp=Math.min(a.max,a.hp+a.max*.30)
    m.effect('ring',a,'#adffd4',64,.51)
   }
   m.effect('title',home,'#baffd7',16,.8,null,'수리 +'+heal)
  }else if(n===1){
   k.aura=12;addShield(m,10)
   m.effect('ultimate',home,'#7ef4ff',174,.65)
  }else{
   const e=recruit(m,p)
   // Conversion never grants a second reward as a kill or an assault-wave kill.
   e.hp=0;p.dragon={life:32,atk:0,def:p.camp!=null||p.bases[0]?.def!==false,heavy:e.type===2}
   m.effect('beam',e,'#98ffe6',3,.5,anchor(p,p.dragon))
   m.effect('ring',e,'#82ecff',64,.52)
  }
  if(n===2)p.dragonCD=skills[n][2];else k.cool[n]=skills[n][2]
  p.timber--;k.used++;m.note(playerName(p)+' · '+skills[n][0]);T.cue(m,'capture')
 }
 function action(m,p,cmd,n,j,v){
  const k=m.keep,warn=s=>m.note(s,p.i)
  if(cmd==='lot'&&p.i===m.leader&&m.P.length>1&&(!m.lots||m.t>=m.lots.time+20)){
   const seats=m.P.filter(u=>u.online&&!u.death)
   if(!seats.length)return
   // Independent stream so rolling cannot change the position of the next threat.
   const pool=Array.from({length:100},(_,i)=>i+1),rolls=[]
   let seed=(m.seed+Math.round(m.t*30))>>>0
   for(const u of seats){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    rolls.push({i:u.i,roll:pool.splice(Math.floor(seed/4294967296*pool.length),1)[0]})
   }
   rolls.sort((a,b)=>b.roll-a.roll)
   const a=m.P[rolls[0].i]
   m.lots={time:m.t,rolls};m.note('선봉 추천 · '+playerName(a)+' '+rolls[0].roll+'점')
   T.cue(m,'ping');return
  }
  if(cmd==='formation')return assign(m,p,n)
  if(cmd==='lead'&&m.leader===p.i&&m.handoff===j&&Number.isInteger(n))return leader(m,n)
  if(cmd==='build'&&[0,1].includes(n)){
   const cost=buildPrice(m,n)
   if(!cost||cost!==j)return warn('팀 강화 단계가 바뀌었습니다')
   if(p.timber<cost)return warn('목재 부족')
   if(n===1&&!m.captures)return warn('거점 점령 후 탑을 강화하세요')
   p.timber-=cost;p.contributed+=cost;k.used+=cost;k.levels[n]++
   if(n===0){m.max+=10;m.hp+=10}
   for(const z of n?m.posts.filter(a=>a.captured):[home])m.effect('ring',z,'#a1fff3',96,.55)
   m.note(playerName(p)+' · '+levels[n]+' '+k.levels[n]+'단계 완성')
   T.cue(m,'forge');return
  }
  if(cmd==='aid'&&[0,1,2].includes(n))return aid(m,p,n)
  if(cmd==='wood'){
   if(n===1&&p.gold>=25){p.gold-=25;p.timber++;warn('목재 +1 · 25G 사용')}
   else if(n===-1&&p.timber>0){p.timber--;p.gold+=15;warn('목재 판매 · 15G 획득')}
   else warn('보유량을 확인하세요')
   return
  }
  if(cmd==='supply'&&Number.isInteger(n)&&n!==p.i&&[0,1].includes(j)){
   const a=m.P[n]
   if(!a?.online)return warn('팀원이 접속 중이 아닙니다')
   if(p.donateCD>0&&n===p.lastDonation)return
   const key=j?'timber':'gold',amount=j?1:30
   if(p[key]<amount)return warn('자원이 부족합니다')
   p[key]-=amount;a[key]+=amount;p.given[j]+=amount;p.lastDonation=n;p.donateCD=.65;if(a.request?.kind===j)a.request=null
   m.note(playerName(p)+' → '+playerName(a)+' · '+(j?'목재 1':'30G'));T.cue(m,'ping',a)
  }
 }
 function tick(m,dt){
  const k=m.keep
  if(!m.P[m.leader]?.online){
   m.offlineFor+=dt
   if(m.offlineFor>=4)leader(m,m.P.findIndex(a=>a.online))
  }else m.offlineFor=0
  for(let j=0;j<2;j++)if(k.cool[j]>0)k.cool[j]=Math.max(0,k.cool[j]-dt)
  if(k.aura>0)k.aura=Math.max(0,k.aura-dt)
  for(const p of m.P){
   if(p.donateCD>0)p.donateCD=Math.max(0,p.donateCD-dt)
   if(p.dragonCD>0)p.dragonCD=Math.max(0,p.dragonCD-dt)
   const u=p.dragon
   if(!u)continue
   if((u.life-=dt)<=0){p.dragon=null;continue}
   u.atk-=dt
   if(u.atk>0)continue
   const loc=anchor(p,u),target=m.closest(loc,225,T.validAuto)
   if(!target)continue
   u.atk=.96
   const damage=(18+8*T.rank(p))*(u.heavy?1.25:1)
   m.effect('beam',loc,'#8eedff',2.8,.24,target)
   m.area(target,57,t=>{if(!t.kind)t.slow=Math.max(t.slow,1.2);m.strike(p,t,damage,false,false)})
  }
 }
 return {commands,skills,init,income,wave,anchor,action,tick,buildPrice,cooldown,canAid,playerName}
})()
if(typeof module!=='undefined')module.exports=Citadel
