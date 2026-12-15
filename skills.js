'use strict'
// One set of ranks per player. Cooldowns and the transient state of each hero stay independent.
const Skills=(()=>{
 const {Heroes}=typeof module!=='undefined'?require('./data.js'):GD
 const T=typeof module!=='undefined'?require('./tactics.js'):Tactics
 const home={x:480,y:270}
 const pos=a=>({x:a.x,y:a.y})
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const range=300
 const gates=[[1,4,6,8,10],[2,4,6,8,10],[3,4,6,8,10],[6,11,16]]
 const slots=['주력기','보조기','전술기','궁극기']
 // name, guide, radius, base cooldown, symbol
 const moves=[
  ['낙관','붉은 인장을 찍습니다. 마지막 먹선 위에 찍으면 한 번 더 터집니다.',95,8,'gem'],
  ['철벽','지점을 내리쳐 적을 기절시키고, 맞힌 수만큼 자신을 보호합니다.',127,10,'fort'],
  ['홍월','부채꼴로 세 번 베어냅니다. 반격 중에는 방어도 깎습니다.',58,8,'fang'],
  ['매의 눈','무리의 방어를 깎고 가장 가까운 적에게 매를 붙입니다. 사냥 거리도 충전합니다.',113,9,'feather'],
  ['벼락돌','3초간 번개를 모으는 돌을 놓습니다. 타격할 때마다 전하가 쌓입니다.',103,10,'knot'],
  ['빙창','서리 창을 터뜨려 적을 늦춥니다. 이미 느린 적은 얼고 피해가 두 배입니다.',104,8,'star'],
  ['새벽빛','지점 주변 아군의 생명력을 회복하고 보호막을 씌웁니다. 달등도 보호할 수 있습니다.',135,12,'sun'],
  ['가시비','장미를 뿌리고 마법에 취약하게 만듭니다. 이미 꽃이 핀 적에게서 생명을 빼앗습니다.',116,9,'sun'],
  ['과충전','선택한 자리에 정찰기를 띄웁니다. 설치한 포탑도 4초간 두 배 빠르게 발사합니다.',165,11,'knot'],
  ['싹틔우기','적을 뿌리로 묶고 그 수에 따라 근처 아군의 생명력을 회복합니다.',126,10,'feather'],
  ['독무','철갑을 부식시키는 독 안개를 폅니다. 삼킨 적이 많을수록 피해가 큽니다.',119,9,'fang'],
  ['장단','두 번 울리는 북을 놓습니다. 정박에 쓰면 즉시 세 번째 울림이 퍼집니다.',115,8,'sun'],
  ['호부','산신은 백호를 불러 적을 묶고, 백호는 종이 부적으로 적을 밀어냅니다.',112,9,'mirror'],
  ['실타래','직녀와 지점을 잇는 실을 놓습니다. 지나간 적을 묶고 실 조이기용 매듭을 남깁니다.',32,8,'knot'],
  ['초병','합체에 쓸 토우를 한 기 보냅니다. 흙을 소모하지 않고 흙을 4 모읍니다.',135,9,'fort'],
  ['역류','적을 본부 바깥으로 밀어내고 물을 모읍니다. 썰물의 귀착점도 옮깁니다.',130,8,'mirror'],
  ['막간','기존 꼭두각시에서 새 무대까지 실을 긋고 양쪽에 동시에 피해를 줍니다.',85,9,'dual'],
  ['잔향','종을 한 번 울린 뒤 진동을 두 칸 모읍니다. 본부 근처에서 울리면 보호막도 줍니다.',132,10,'fort'],
  ['외줄타기','지점에 공을 튕깁니다. 날아오던 공이 있으면 바로 받아 주력기를 초기화합니다.',103,8,'star'],
  ['멈춘 모래','적을 잠시 멈추고 모래가 다 흐르면 폭발합니다. 되돌리기의 공격 기록에 추가합니다.',118,10,'mirror'],
  ['촉매','주변에 독을 뿌립니다. 마지막 재료를 복제해 집중약을 바로 쓸 수 있습니다.',106,9,'gem'],
  ['길잡이별','별을 떨어뜨려 주변 적 셋까지 별을 새기고 이미 별이 있던 적에게 추가 피해를 줍니다.',134,10,'star']
 ].map(([name,desc,r,cd,icon])=>({name,desc,r,cd,icon}))
 function labels(i){
  const h=Heroes[i]
  return [h.mainName,h.sub,moves[i].name,h.ult]
 }
 // The short sequence is used on the field. Longer explanations belong in the roster and reference.
 const lessons=[
  ['021','먹선 위에 낙관을 찍어 한 번 더 터뜨린 뒤 먹선을 되짚습니다.'],
  ['120','적을 끌어모아 기절시킨 뒤 본부 밖으로 밀어냅니다.'],
  ['120','반격을 켠 2초 안에 홍월로 방어를 깎고 연속 공격합니다.'],
  ['201','매의 눈으로 방어를 깎고 매를 붙입니다. 달리는 중에 표식을 터뜨리세요.'],
  ['201','벼락돌을 먼저 놓고 번개를 옮깁니다. 전하가 모이면 방출합니다.'],
  ['021','서리밭에서 느려진 적에게 빙창을 맞혀 피해를 두 배로 만들고 얼립니다.'],
  ['012','본부 가까이서 두 번 보호하고, 새벽빛을 아군과 달등이 함께 닿는 곳에 둡니다.'],
  ['02','튼튼한 적에게 표식을 남기고 가시비로 회복합니다. 체력이 모자라면 초상으로 흡수합니다.'],
  ['02','포탑이 있는 곳에 적을 모아 4초간 연사합니다. 수비 위치를 바꿀 때 초상을 누릅니다.'],
  ['021','적을 한데 모으고 묶어서 아군을 회복한 뒤 주위에 가시벽을 만듭니다.'],
  ['021','일반병을 삼킨 채 독무를 깔아 위력을 높이고 4초 안에 뱉습니다.'],
  ['210','박자에 맞춰 장단을 세 번 울리고 다음 박자에 초상을 눌러 파동을 더합니다.'],
  ['210','산신의 호부로 적을 묶고 백호로 변해 가까이서 덮칩니다.'],
  ['201','달리며 실을 긋고 적에게 매듭을 남깁니다. 지나간 길에 적이 모이면 초상을 누릅니다.'],
  ['201','초병으로 흙을 모으고 토우를 하나 더 불러 두 병사를 합칩니다.'],
  ['021','밀물과 역류로 멀리 보낸 적을 새 물결의 중심으로 다시 모읍니다.'],
  ['102','초상으로 꼭두각시를 두고 다른 자리에서 함께 공격합니다. 막간으로 새 무대를 정합니다.'],
  ['120','달등 근처에서 충돌을 막고 잔향으로 진동을 더 모은 뒤 한 번에 울립니다.'],
  ['020','던진 공이 돌아오기 전에 외줄타기로 받아 주력기를 즉시 한 번 더 씁니다.'],
  ['021','모래 자국과 멈춘 모래의 위치를 기억합니다. 10레벨부터 양쪽을 다시 공격합니다.'],
  ['021','촉매로 마지막 재료를 복제한 뒤 초상을 눌러 한곳에 집중약을 던집니다.'],
  ['21','적이 둘 이상 모인 곳에 별을 새기고 초상으로 연결합니다. 세 개면 삼각형을 만듭니다.']
 ].map(([order,tip],i)=>{
  const actions=Array.from(order,Number),names=labels(i)
  return {actions,tip,combo:actions.map(n=>names[n]).join(' → '),
   touch:actions.map(n=>['적 탭','초상',moves[i].name][n]).join(' → ')}
 })
 function growth(i){
  const a=['위력 +7.5%','위력 +7.5% · 대기 −5%','위력 +14% · 대기 −4%','위력 +16% · 대기 −3초']
  if(i===10)a[0]='포획 반경 +6% · 직접 타격 위력 +7.5%'
  if(i===17)a[1]='보호 시간 +0.2초 · 대기 −5%'
  if(i===18)a[1]='회수 후 주력기 대기 상한 −0.15초 · 대기 −5%'
  return a
 }
 function init(p,manual=false){
  p.ranks=[1,0,0,0];p.points=0;p.studied=1;p.manualSkills=!!manual
 }
 const nextLevel=(p,i)=>gates[i]?.[p.ranks[i]]
 function can(p,i,level=p.lv){
  return Number.isInteger(i)&&i>=0&&i<4&&p.points>0&&nextLevel(p,i)<=level
 }
 function recommended(p,level=p.lv){
  // A support's second spell and a summoner's field skill can be worth more than raw damage.
  const order=[6,11,17,19].includes(p.hero)?[3,1,0,2]:[4,8,13,14,16].includes(p.hero)?[3,2,0,1]:[3,0,1,2]
  return order.find(i=>can(p,i,level))
 }
 function fill(p,level=p.lv){
  while(p.points>0){
   let i=recommended(p,level)
   if(i==null)break
   p.ranks[i]++;p.points--
  }
 }
 function sync(p){
  // Resolve every skipped level in order, including XP bursts from a boss.
  let level=Math.min(18,p.lv)
  while(p.studied<level){
   const n=++p.studied,fixed=gates.findIndex(x=>x[0]===n)
   if(fixed>=0)p.ranks[fixed]=1
   else p.points++
   if(!p.manualSkills){
    // For multi-level gains, only ranks legal at that level are considered.
    fill(p,n)
   }
  }
 }
 function choose(m,p,cmd,i,expected){
  sync(p)
  if(cmd==='manualSkills'&&(i===1||i===0)){
   p.manualSkills=!!i
   if(!i)fill(p)
   m.note(i?'직접 강화 · 남은 포인트 '+p.points:'추천 순서로 자동 강화',p.i)
  }else if(cmd==='learn'&&p.manualSkills&&can(p,i)&&expected===p.ranks[i]){
   p.ranks[i]++;p.points--;T.cue(m,'up',p)
   m.note(labels(p.hero)[i]+' '+p.ranks[i]+'단계',p.i)
  }
 }
 function power(p,i){return 1+Math.max(0,p.ranks[i]-1)*(i===3?.16:i===2?.14:.075)}
 function cooldown(p){
  return moves[p.hero].cd*(T.kit(p,1)?.78:1)*(1-.04*Math.max(0,p.ranks[2]-1))
 }
 function point(m,p,aim){
  if(!aim){
   if(p.hero===6){ // Find an injured ally first, or shield the base.
    let a=m.P.filter(v=>!v.death&&dist(p,v)<=range&&v.hp<v.max*.85).sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]
    return pos(a||(dist(home,p)<=range?home:p))
   }
   const lock=m.get(p.target)
   const target=lock&&T.validAuto(lock)&&lock.kind!=='chase'&&dist(p,lock)<=range+lock.size?lock:T.quickTarget(m,p)
   if(target)return point(m,p,target)
   const close=m.closest(p,range,v=>T.validAuto(v)&&v.kind!=='double'&&v.kind!=='gate3')
   return pos(close||p)
  }
  const k=Math.min(1,range/(dist(p,aim)||1))
  return {x:p.x+(aim.x-p.x)*k,y:p.y+(aim.y-p.y)*k}
 }
 function cast(m,p,aim){
  sync(p)
  if(!p.ranks[2])return m.note('전술기는 3레벨에 열립니다',p.i)
  if(p.techCD>0||p.death||!m.ready(p,2))return
  m.spend(p,2)
  const i=p.hero,move=moves[i],q=point(m,p,aim),r=move.r
  const a=Math.atan2(q.y-p.y,q.x-p.x)
  const d=m.mult(p)*power(p,2)*49
  const blast=(scale=1,fn,where=q,rad=r)=>m.blast(p,where,rad,d*scale,fn)
  const zone=(s,time,dmg,extra)=>m.zone(p,q,s,r,time,d*dmg,extra)
  const hold=e=>{e.root=Math.max(e.root,e.kind?.32:2)}
  const heal=(v,n)=>{v.hp=Math.min(v.max,v.hp+n);m.effect('ring',v,'#93ffae',44,.4)}
  const add=(v,key,n)=>{v[key]=Math.max(v[key]||0,n)}
  p.techCD=cooldown(p);p.anim=.22
  const cast=m.flight(p,3,p,q,r,'tech')
  if(i===16&&p.puppet)cast.points=[pos(p.puppet)]
  switch(i){
   case 0:{
    const path=p.trace
    if(path){
     const {a,b}=path,dx=b.x-a.x,dy=b.y-a.y
     const t=Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.y-a.y)*dy)/(dx*dx+dy*dy||1)))
     if(Math.hypot(q.x-a.x-dx*t,q.y-a.y-dy*t)<67)zone('delay',.48,1.1)
    }
    blast(1.4);break
   }
   case 1:{
    const count=blast(1.07,e=>add(e,'stun',e.kind?.22:1.45))
    p.shield=Math.min(46,p.shield+Math.min(26,5+4*count));break
   }
   case 2:
    if(p.guard>0)m.area(q,124,e=>add(e,'shred',4))
    for(let j=-1;j<=1;j++)m.line(p,p,{x:p.x+337*Math.cos(a+j*.32),y:p.y+337*Math.sin(a+j*.32)},d*.71,r,true,false)
    break
   case 3:{
    blast(.96,e=>add(e,'shred',4))
    let v=m.closest(q,r+30,T.validAuto)
    p.mark=v?.id||0;p.markAt=pos(v||q);p.power=Math.min(240,p.power+108);break
   }
   case 4:zone('battery',3,.29);break
   case 5:blast(1.16,e=>{
    if(e.slow>0){add(e,'stun',e.kind?.33:1.48);m.strike(p,e,d*1.16,true)}
    add(e,'slow',2.8)
   });break
   case 6:
    for(let v of m.P)if(!v.death&&dist(v,q)<=r){
     heal(v,14+4*p.ranks[2]);v.shield=Math.min(49,v.shield+8+2*p.ranks[2])
    }
    if(dist(home,q)<=r)m.shield=Math.min(35,m.shield+3+p.ranks[2])
    blast(.79);break
   case 7:{
    let roses=0;blast(.94,e=>{if(e.rose>0)roses++;e.rose=8;add(e,'weak',3.9)})
    if(roses)heal(p,Math.min(30,roses*6));break
   }
   case 8:
    zone('drone',4,.55)
    for(let v of m.own(p,'turret')){v.boost=4;v.interval=0;m.effect('ring',v,'#ffcc6c',49)}
    break
   case 9:{
    const n=blast(.9,hold)
    if(n)for(let v of m.P)if(!v.death&&dist(v,q)<r+16)heal(v,Math.min(n,6)*4)
    break
   }
   case 10:zone('acid',3.5,.245+.071*p.caught.length);break
   case 11:
    blast(.9);zone('delay',.68,.91)
    if(m.t%1<.22||m.t%1>.78)blast(.85,null,q,r+55)
    break
   case 12:blast(1.2,e=>p.form?m.push(e,p,93):hold(e));break
   case 13:{
    p.knot=pos(q)
    for(let t=0;t<=1;t+=.125)m.area({x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t},r,hold)
    m.line(p,p,q,d*1.6,r,true,false);break
   }
   case 14:zone('clay',6,.44);p.power=Math.min(20,p.power+4);break
   case 15:
    p.tide=pos(q);blast(1.02,e=>{e.tide=4;m.push(e,home,78);p.power=Math.min(8,p.power+1)})
    break
   case 16:{
    const from=p.puppet||p
    m.line(p,from,q,d*.74,27,true,false);blast(.86,null,from);blast(.86);p.puppet=pos(q);break
   }
   case 17:
    blast(1.22)
    if(dist(q,home)<=r)m.shield=Math.min(35,m.shield+3+p.ranks[2])
    p.power=Math.min(14,p.power+2);break
   case 18:
    if(p.ball){m.flight(p,5,p.ball,q,58,'jump');p.ball=null;p.streak++;p.cool[0]=0}
    blast(1.39);break
   case 19:
    blast(.54,e=>add(e,'stun',e.kind?.42:1.5));zone('delay',1.1,1.18)
    p.history.push(pos(q));if(p.history.length>2)p.history.shift()
    break
   case 20:{
    const v=m.closest(q,r+31,T.validAuto),type=p.history.at(-1)??v?.kind??v?.type??0
    p.history=[type,type];p.pot=pos(q);zone('acid',3,.25);break
   }
   case 21:{
    const old=p.marks.map(v=>v.id)
    const stars=[]
    blast(1.05,e=>{
     if(old.includes(e.id))m.strike(p,e,d*.89,true)
     if(stars.length<3)stars.push({...pos(e),id:e.id})
    })
    p.marks=[...p.marks.filter(w=>!stars.some(v=>v.id===w.id)),...stars].slice(-3);break
   }
  }
  m.resolveCast(cast)
  T.cast(m,p,'tech',q)
  m.effect('title',q,'#e6d2ff',14,.72,null,move.name,p)
  // The successful flight owns the cast sound for both solo and rooms.
 }
 return {moves,slots,gates,range,labels,growth,lessons,init,nextLevel,can,recommended,sync,choose,power,cooldown,point,cast}
})()
if(typeof module!=='undefined')module.exports=Skills
