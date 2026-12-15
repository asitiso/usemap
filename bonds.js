'use strict'
// Shared by the HUD and the authoritative simulation. A reservation never spends resources.
const Bonds=(()=>{
 const {Heroes,Mix:M}=typeof module!=='undefined'?require('./data.js'):GD
 const T=typeof module!=='undefined'?require('./tactics.js'):Tactics
 const B=typeof module!=='undefined'?require('./bounties.js'):Bounties
 const home={x:480,y:270}
 const pairs=[
  {name:'서릿불',types:[0,2],condition:'B 의뢰 · 은방울',effect:'불새가 감속된 적을 처음 치면 작은 폭발을 일으킵니다.',color:'#91dcff'},
  {name:'별사냥',types:[1,5],condition:'B 의뢰 · 길잡이별',effect:'질풍매가 방어 파쇄된 적을 공격하면 추가로 두 번 타격합니다. 대기 4초.',color:'#ffe296'},
  {name:'눈보라',types:[3,4],condition:'빙벽 거인 처치',effect:'일식늑대가 공격할 때 주변 적을 얼리고 마법에 취약하게 합니다. 대기 5초.',color:'#b1d2ff'},
  {name:'철벽진',types:[1,3],condition:'황동집게 · 동종',effect:'강화 평타가 본부에 보호막 4를 주고 주변 일반병을 기절시킵니다. 대기 6초.',color:'#ffcf72'},
  {name:'금빛 잔화',types:[0,4],condition:'비단잉룡 · 금비늘',effect:'공세병 또는 중장갑을 처치하면 2G를 얻고 폭발로 마법 취약을 퍼뜨립니다. 대기 5초.',color:'#ffa06c'},
  {name:'벼락날개',types:[2,5],condition:'뇌운기린 · 뇌옥',effect:'강화 평타를 치면 번개가 적 넷에 튀어 감속시킵니다. 대기 3초.',color:'#83ffef'}
 ]
 const deeds=[
  {name:'찰나의 사냥',hint:'중간 보스를 8초 안에 처치',gift:'15G'},
  {name:'첫 별',hint:'4분 전에 전설 동료 완성',gift:'재료 선택권 1장'},
  {name:'흘려치기',hint:'회피 성공 후 3초 안에 서로 다른 기술 연계',gift:'이후 회피 성공 시 궁극기 대기 −2초'}
 ]
 const specials=[
  ['화산의 깃','주변에 불길을 두 번 터뜨립니다.'],
  ['태산의 뿔','범위 안의 물리 방어를 깎고 일반병을 밀어냅니다.'],
  ['설원의 날개','넓은 지역을 얼려 멈추고 감속을 남깁니다.'],
  ['빙하 성채','주변 적을 기절시키고 본부 보호막을 4 회복합니다.'],
  ['검은 달','주변 적에게 마법 취약을 퍼뜨리고 아군을 회복합니다.'],
  ['창공의 왕','한 표적을 네 번 집중 공격합니다.']
 ]
 const roles=[
  ['광역','반경 76 마법 공격'],['파쇄','3초간 물리 피해 +35% · 중장갑 감쇄 무시'],['감속','반경 97 · 일반병 이동속도 −46%'],
  ['기절','일반병을 0.48초 기절'],['취약','2초간 마법 피해 +35%'],['마무리','적 체력 33% 미만일 때 3배 타격']
 ]
 function init(p,v){
  Object.assign(p,{bondMask:0,foundMask:0,bondGoal:readyGoal(v.bondGoal),preferLimit:!!v.preferLimit,deeds:0,
   bondTimers:[0,0,0,0,0,0],procCount:0,lastDodge:-10})
 }
 const readyGoal=i=>Number.isInteger(i)&&pairs[i]?i:-1
 const has=(u,n)=>u.type===n||u.other===n
 const inside=(p,n)=>p.pets.some(u=>has(u,n))
 const meet=(m,p,i)=>i<2?p.treasure===i+1:m.drill?.n===0|| (i===2?m.reward.includes(5):m.bountyWins.includes(i-3))
 const active=(p,i)=>!!(p.bondMask&(1<<i))
 function unavailable(m,p,i){
  if(meet(m,p,i)||m.drill?.n===0)return false
  if(i<2)return !!p.treasure||!p.choices&&m.quest?.n!==1&&(m.attempt.includes(1)||m.t>430)
  if(i===2)return m.quest?.n!==5&&(m.attempt.includes(5)||m.t>430)
  return m.t>=B.names[i-3].start+B.names[i-3].seconds
 }
 function sync(m,p){
  let mask=0
  for(let i=0;i<pairs.length;i++){
   if(!meet(m,p,i)||!pairs[i].types.every(n=>inside(p,n)))continue
   mask|=1<<i
   if(p.foundMask&(1<<i))continue
   const pair=pairs[i]
   p.foundMask|=1<<i
   if(i===0)p.flame=true
   p.historyLog.push('히든 '+pair.name)
   m.note('히든 발동 · '+pair.name,p.i)
   m.effect('ultimate',p,pair.color,122,.52);T.cue(m,'forge',p)
  }
  p.bondMask=mask
 }
 function earn(m,p,i){
  if(p.deeds&(1<<i)||m.endlessAt)return
  p.deeds|=1<<i
  if(i===0)p.gold+=15
  if(i===1)p.ticket++
  p.historyLog.push(deeds[i].name)
  m.note(deeds[i].name+' · '+deeds[i].gift,p.i);T.cue(m,'coin',p)
 }
 function dodge(m,p){
  p.lastDodge=m.t
  if(p.deeds&4)p.cool[2]=Math.max(0,p.cool[2]-2)
 }
 function activate(m,p,i,cd,q){
  if(!active(p,i)||p.bondTimers[i]>m.t)return false
  p.bondTimers[i]=m.t+cd;p.procCount++
  const pair=pairs[i]
  m.effect('title',q,pair.color,14,.8,null,pair.name,p)
  m.effect('ring',q,pair.color,i===3?153:99,.38)
  return true
 }
 const slow=(e,t)=>e.slow=Math.max(e.slow||0,t)
 const freeze=(e,t)=>e.stun=Math.max(e.stun||0,e.kind?.24:t)
 const weak=(e,t)=>e.weak=Math.max(e.weak||0,t)
 function empowered(m,p,e,d){
  if(activate(m,p,3,6,home)){
   m.shield=Math.min(35,m.shield+4)
   m.area(home,153,t=>{if(!t.kind)freeze(t,1.4)})
  }
  if(activate(m,p,5,3,e)){
   let last=e,hit=[]
   for(let i=0;i<4;i++){
    const v=m.closest(last,201,t=>T.validAuto(t)&&!hit.includes(t))
    if(!v)break
    hit.push(v);slow(v,2.4)
    m.effect('beam',i?last:p,'#92fffe',6,.33,v);m.strike(p,v,d*.73,false,false);last=v
   }
  }
 }
 function death(m,p,e){
  if(!(e.tag||e.type===2)||!activate(m,p,4,5,e))return
  p.gold+=2
  m.area(e,104,t=>{weak(t,3);m.strike(p,t,m.mult(p)*29,false,false)})
 }
 function onPet(m,p,type,e,d){
  if(type===5&&e.shred>0&&activate(m,p,1,4,e)){
   m.effect('slash',p,'#ffe795',18,.32,e)
   for(let j=0;j<2;j++)m.strike(p,e,d*.9,false,true)
  }
  if(type===4&&activate(m,p,2,5,e)){
   m.area(e,109,v=>{weak(v,3);freeze(v,1.65)})
  }
 }
 function limit(m,p,u,e,d){
  if(u.level!==4||u.specialAt>m.t)return
  // Store the cooldown on the companion so exchanging it cannot refresh the spell.
  u.specialAt=m.t+5
  m.effect('title',e,'#ffbafa',14,.76,null,specials[u.type][0],p)
  const r=[118,133,154,122,131,49][u.type]
  m.effect('ring',e,'#ffadf4',r,.45)
  switch(u.type){
   case 0:
    m.area(e,r,t=>m.strike(p,t,d*.85,false,false))
    m.zone(p,e,'afterglow',r,.62,d*.65,{interval:.42});break
   case 1:m.area(e,r,t=>{t.shred=Math.max(t.shred||0,4);m.push(t,home,38);m.strike(p,t,d,false,true)});break
   case 2:m.area(e,r,t=>{slow(t,3.5);freeze(t,1.42);m.strike(p,t,d*.57,false,false)});break
   case 3:m.shield=Math.min(35,m.shield+4);m.area(e,r,t=>{freeze(t,1.66);m.strike(p,t,d*.65,false,true)});break
   case 4:
    m.area(e,r,t=>{weak(t,4);m.strike(p,t,d*.74,false,false)})
    for(const ally of m.P)if(!ally.death)ally.hp=Math.min(ally.max,ally.hp+9)
    break
   case 5:for(let j=0;j<4;j++)m.strike(p,e,d*.73,false,true);break
  }
 }
 // Reserve only unprotected basic units. Previews and actual consumption use identical inputs.
 function available(p,i){return p.bag[i]+p.bases.filter(e=>e.type===i&&!e.lock).length}
 function cost(p,i,up=false,saveTickets=false){
  const ids=M[i].slice(2,4),missing=ids.filter(t=>!available(p,t)),field=ids.filter(t=>!p.bag[t]&&available(p,t))
  const tickets=saveTickets?0:Math.min(missing.length,p.ticket)
  const g=(up?50:20)+30*(missing.length-tickets),locked=ids.some(t=>p.locks[t])
  // The string is part of a quote, not a command. A changed purchase must be reviewed again.
  const signature=missing.length?[saveTickets?'g':'t',i,g,tickets,missing.join(''),field.join('')].join('.') : field.join()
  return {ids,missing,field,tickets,g,locked,signature}
 }
 function consume(p,c){
  p.gold-=c.g;p.ticket-=c.tickets
  for(let t of c.ids){
   if(p.bag[t])p.bag[t]--
   else{
    const k=p.bases.findIndex(b=>b.type===t&&!b.lock)
    if(k>=0)p.bases.splice(k,1)
   }
  }
 }
 function mate(p,i,locked=false){
  // Spare the deployed unit when an unlocked spare exists in reserve.
  for(const stack of [p.stash,p.pets]){
   const index=stack.findIndex(u=>u.type===M[i][4]&&u.level===1&&u.lock===locked)
   if(index>=0)return {stack,index,reserve:stack===p.stash,u:stack[index]}
  }
  return null
 }
 function primary(p,i){
  const all=[...p.pets,...p.stash]
  return all.find(u=>u.level>=3&&has(u,i))||
   all.filter(u=>u.type===i).sort((a,b)=>b.level-a.level||+a.lock- +b.lock)[0]
 }
 function next(p){
  if(p.bondGoal>=0){
   const id=p.bondGoal
   for(let type of pairs[id].types){
    if(inside(p,type))continue
    const k=p.stash.findIndex(t=>has(t,type))
    return k>=0?['exchange',k,0]:['mix',type,cost(p,type).g]
   }
   return ['bond',id,0]
  }
  const i=p.plan,u=primary(p,i)
  if(!u)return ['mix',i,cost(p,i).g]
  if(p.stash.includes(u))return ['exchange',p.stash.indexOf(u),0]
  const k=p.pets.indexOf(u)
  if(u.level>=3||u.level===2&&p.ascended)return null
  if(u.lock)return ['locked',k,0]
  if(u.level===1)return ['up',i,cost(p,i,true).g,k]
  if(p.preferLimit||mate(p,i)||mate(p,i,true))return [p.preferLimit?'limit':'ascend',i,90,k]
  const j=M[i][4]
  return ['mix',j,cost(p,j).g]
 }
 function forecast(p,i,limit=false,bond=-1){
  let gold=0,moon=0,token=0,items=[0,0,0,0],blocked=[]
  const add=(type,up=false)=>{
   for(let t of M[type].slice(2,4))items[t]++
   gold+=up?50:20
   if(up)moon++
  }
  if(bond>=0){
   for(let t of pairs[bond].types)if(!primary(p,t))add(t)
  }else{
   const u=primary(p,i),level=u?.level||0
   if(!level)add(i)
   if(level<2)add(i,true)
   if(level<3&&!p.ascended){
    gold+=90;moon+=2
    if(limit)token=1
    else if(!mate(p,i)){
     if(mate(p,i,true))blocked.push(M[M[i][4]][0])
     else add(M[i][4])
    }
   }
   if(u?.lock&&level<3)blocked.push(M[i][0])
  }
  const missing=items.map((v,t)=>Math.max(0,v-available(p,t)))
  const lack=missing.reduce((s,v)=>s+v,0),tickets=Math.min(lack,p.ticket)
  const due=gold+(lack-tickets)*30
  return {gold,moon,token,items,missing,tickets,due,blocked,protected:items.filter((v,t)=>v&&p.locks[t]).length>0}
 }
 function party(m,p){
  const counts=M.map((_,n)=>m.P.reduce((v,a)=>v+a.pets.filter(u=>has(u,n)).length,0))
  const need=m.siege<10?[2,0,3]:Heroes[p.hero].physical?[1,5,2,3]:[4,0,2,3]
  return {counts,add:need.find(t=>!counts[t]),dupes:counts.map((x,i)=>x>1?M[i][0]:'').filter(Boolean)}
 }
 return {pairs,deeds,specials,roles,init,meet,active,unavailable,sync,earn,dodge,empowered,death,onPet,limit,
   has,inside,available,cost,consume,mate,primary,next,forecast,party}
})()
if(typeof module!=='undefined')module.exports=Bonds
