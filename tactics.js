'use strict'
// The simulation calls these rules on both the offline client and the room host.
// All positions, ability timing, loot and upgrades come from simulation time.
const Tactics=(()=>{
 const {Heroes,Gear}=typeof module!=='undefined'?require('./data.js'):GD
 const home={x:480,y:270},tau=2*Math.PI
 const pos=v=>({x:v.x,y:v.y}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const limit=(v,min,max)=>Math.max(min,Math.min(max,v))
 const inside=a=>({x:limit(a.x,22,938),y:limit(a.y,26,514)})
 const along=(p,q,d)=>{
  const r=dist(p,q)||1
  return inside({x:p.x+d*(q.x-p.x)/r,y:p.y+d*(q.y-p.y)/r})
 }
 const onRing=(a,r=1)=>({x:480+306*r*Math.cos(a),y:270+159*r*Math.sin(a)})
 const nextTo=(a,rad,d)=>inside({x:a.x+d*Math.cos(rad),y:a.y+d*Math.sin(rad)})
 const lineDistance=(a,b,p)=>{
  const x=b.x-a.x,y=b.y-a.y,k=limit(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1)
  return Math.hypot(a.x+k*x-p.x,a.y+k*y-p.y)
 }
 const xp=[15,39,78,125,180,247,324,412,510,615,720,826,934,1044,1156,1270,1386,1504,1624]
 const rank=p=>p.lv<=6?p.lv:6+(p.lv-6)*4/14
 const steps=[
  {name:'바람 걸음',cd:5.4,range:136,desc:'더 멀리 이동하고 1.2초간 가속합니다.',color:'#70ffe2'},
  {name:'수호 걸음',cd:8,range:112,desc:'착지할 때 주변 아군에게 보호막을 주고 본부 근처면 내구를 보호합니다.',color:'#ffc765'},
  {name:'낙뢰 걸음',cd:7,range:122,desc:'지나간 경로에 번개를 남겨 피해를 줍니다.',color:'#a3c7ff'}
 ]
 const relics=[
  {name:'질풍의 깃',parts:[0,3],cost:65,desc:'평타 세 번마다 번개가 적 셋에게 튑니다.',role:'지속 공격',color:'#5fe3f0',icon:'feather'},
  {name:'월식 거울',parts:[1,6],cost:65,desc:'주력기가 적중한 자리에서 0.6초 후 마력 폭발이 일어납니다.',role:'주문 폭발',color:'#c5a1ff',icon:'mirror'},
  {name:'해오름 인장',parts:[2,5],cost:55,desc:'보조기를 쓸 때 본부와 내 주변에 보호막을 주고, 약한 아군의 생명력을 회복합니다.',role:'본부 수호',color:'#ffcd78',icon:'sun'},
  {name:'벼락 매듭',parts:[1,3],cost:60,desc:'기술 연계 시 이동기 대기 시간이 2초 줄고, 이동기 후 주력기가 빨리 돌아옵니다.',role:'기동 연계',color:'#72e7b8',icon:'knot'},
  {name:'밤사냥꾼',parts:[0,4],cost:65,desc:'체력 35% 이하인 표적에 40% 추가 피해를 주고, 공세병을 처치하면 회복합니다.',role:'마무리',color:'#ff917d',icon:'fang'},
  {name:'별의 나침반',parts:[2,6],cost:55,desc:'동료 공격력과 거점 사거리가 증가하고 본부에서 멀리 나가면 가속합니다.',role:'소환 지휘',color:'#ffdb80',icon:'compass'}
 ]
 const arts=[
  ['쌍월필','먹선과 직각으로 두 번째 선을 그립니다.'],
  ['해태의 결계','본부 주변을 한 번에 밀어내고 본부에 보호막을 보탭니다.'],
  ['불꽃의 보법','즉시 반격 자세를 취하고 표적에 연속 잔상을 남깁니다.'],
  ['창공의 쌍매','매 두 마리가 적진 양쪽을 가르고 이동의 힘을 채웁니다.'],
  ['천둥 왕관','주변 다섯 적에게 번개가 내려 전하를 채웁니다.'],
  ['푸른 혜성','표적과 본부 사이의 적을 얼리고 새 빙판을 남깁니다.'],
  ['여명의 기도','살아 있는 팀 전체를 회복하고 본부를 보호합니다.'],
  ['만개','주변에 장미 표식을 퍼뜨리고 적 수에 따라 생명력을 흡수합니다.'],
  ['황동 정찰대','이동식 포탑 두 대가 표적 양쪽에 6초간 출현합니다.'],
  ['숲의 심장','본부 근처의 적을 뿌리로 묶고 방어력을 낮춥니다.'],
  ['왕두꺼비의 잔치','넓은 충격파를 일으키고 다음 포획 범위를 넓힙니다.'],
  ['세 겹의 울림','표적과 영웅과 본부에서 동시에 북이 울립니다.'],
  ['일월합일','산신의 종이비와 백호의 일격이 함께 나갑니다.'],
  ['은하수','내 위치와 매듭과 본부를 잇는 삼각형의 가장자리를 조입니다.'],
  ['수호왕 강림','거대한 토우가 본부 앞을 6초간 지킵니다.'],
  ['해일','멀리 밀어낸 적을 소용돌이로 다시 모읍니다.'],
  ['쌍둥이 무대','인형이 표적 반대편에 서서 양쪽 무대를 한꺼번에 공격합니다.'],
  ['금종','본부를 지키는 종이 울려 공세를 멈추고 진동을 충전합니다.'],
  ['빛나는 곡예','공을 던진 방향 양옆에도 충격파를 만들고 다음 연속 보너스를 준비합니다.'],
  ['시간의 고리','표적 아래에 시차를 두고 폭발하는 모래시계를 두 개 놓습니다.'],
  ['비밀 약제','적에게는 불길을, 본부에는 치유 지대를 남깁니다.'],
  ['북극성','가장 최근 두 별을 본부와 잇고 표적에 별비를 내립니다.']
 ]
 const captains=[
  {name:'잿불 멧돼지',hint:'돌진선 옆으로',color:'#ff9761',pattern:'rush'},
  {name:'황혼의 부엉이',hint:'빛줄기 밖으로',color:'#899fff',pattern:'line'},
  {name:'가시꽃 여왕',hint:'고리 안쪽으로',color:'#ff7799',pattern:'ring'}
 ]
 const kit=(p,n)=>p.gear.includes(n)||!!relics[p.relic]?.parts.includes(n)
 const spell=p=>steps[p.rune]||steps[0]
 function recipe(p,n){
  let r=relics[n]
  if(!r)return null
  const missing=r.parts.filter(v=>!p.gear.includes(v))
  return {cost:r.cost+missing.length*40,missing,using:r.parts.filter(v=>p.gear.includes(v))}
 }
 function isOpen(p,e){
  if(e.kind==='fort')return e.open||dist(p,e)<=195
  if(e.kind==='wild')return e.open||dist(p,e)<=248
  return true
 }
 function validAuto(e){return !e.aux||e.kind==='captain'||e.open}
 function init(m,players){
  m.beacon=0;m.beaconCD=0;m.posts=[];m.hazards=[];m.bless=0;m.captures=0;m.hunts=0;m.captains=0;m.surge=0;m.invade=0;m.wildRound=0
  m.banner=null;m.sparks=[]
  // Separate sequence for outpost locations so hero selection does not change the opening draw.
  m.rotation=(m.seed%71)/71*tau
  for(let p of m.P){
   const v=players[p.i]
   Object.assign(p,{rune:steps[v.rune]?v.rune:0,dash:null,dashCD:0,haste:0,focus:0,artCD:0,
    relic:-1,wish:relics[v.wish]?v.wish:(Heroes[p.hero].physical?0:1),forgeNotified:false,
    lastSkill:'',lastCast:-10,empowered:0,precision:0,evaded:0,links:0,burst:0,maxBurst:0,spree:0,
    relicStack:0,queued:null,damage:0,captures:0,champions:0,hunts:0,autoSkill:false,catchCount:0})
  }
 }
 function banner(m,text,detail,color='#ffe1a0',who=-1,life=2){
  m.banner={id:++m.id,t:m.t,until:m.t+life,text,detail,color,who}
 }
 function cue(m,key,p=null){
  const v={id:++m.id,t:m.t,key,who:p?.i??-1}
  if(m.sparks.length>=10)m.sparks.shift()
  m.sparks.push(v)
 }
 function purchase(m,p,n,quoted){
  const r=relics[n],bill=recipe(p,n)
  if(!r||!bill)return
  if(quoted!=null&&quoted!==bill.cost)return m.note('장비 비용 변경 · 다시 확인하세요',p.i)
  if(p.relic>=0)return m.note('완성 장비는 한 판에 하나입니다',p.i)
  if(p.gold<bill.cost)return m.note('완성 비용이 부족합니다',p.i)
  p.gold-=bill.cost
  p.relic=p.wish=n
  p.gear=p.gear.filter(x=>!r.parts.includes(x))
  if(kit(p,6)&&!p.potion)p.item=6
  p.historyLog.push(r.name)
  m.effect('ultimate',p,r.color,90,.4)
  banner(m,r.name+' 완성',r.role+' · 재료 효과 유지',r.color,p.i)
  cue(m,'forge',p)
 }
 function quick(m,p,cmd,n,quoted){
  if(cmd==='wish'&&relics[n]&&p.relic<0){
   p.wish=n;p.forgeNotified=false;m.note(relics[n].name+' 예약',p.i);return
  }
  if(cmd==='forge')return purchase(m,p,n,quoted)
  if(cmd==='wisdom'){
   const max=Math.floor(Math.max(0,p.gold-(p.relic<0?recipe(p,p.wish).cost:0))/90)
   if(!max||m.t>=280&&m.t<300||n!==max)return m.note('일괄 구매 조건을 다시 확인하세요',p.i)
   for(let j=0;j<3;j++)m.stat(p,j,max)
   p.gold-=max*90;m.note('세 능력치 +'+max,p.i)
  }
 }
 function mastery(m,p,q){
  if(p.lv<20||p.artCD>0)return
  p.artCD=9
  const d=m.mult(p)*72,u=pos(p),a=Math.atan2(q.y-p.y,q.x-p.x),col=Heroes[p.hero].color
  const strike=(v,r=118,k=1,f=null)=>m.blast(p,v,r,d*k,f,true)
  const zone=(v,type,r,s,k)=>m.zone(p,v,type,r,s,d*k)
  const ray=(v,w,width=36)=>m.line(p,v,w,d,width,true)
  const stop=e=>{if(!e.kind)e.stun=1.4;else if(e.window>0)e.window+=.45}
  const nearby=(r,fn)=>{for(let t of m.P)if(!t.death&&dist(p,t)<=r)fn(t)}
  const addShield=amt=>{m.shield=Math.min(35,m.shield+amt)}
  m.flight(p,5,p,q,99,'mastery',.04)
  m.effect('title',p,col,13,1.05,null,arts[p.hero][0]);cue(m,'art',p)
  switch(p.hero){
   case 0:ray(nextTo(q,a+Math.PI/2,270),nextTo(q,a-Math.PI/2,270),54);break
   case 1:strike(home,232,1,t=>m.push(t,home,105));addShield(5);break
   case 2:p.guard=Math.max(p.guard,1.6);zone(q,'cuts',140,1,.65);break
   case 3:for(let k of [-1,1])ray(nextTo(u,a+1.5*k,69),nextTo(q,a-1.5*k,118));p.power=200;break
   case 4:{let num=0;m.area(q,218,e=>{if(num++<5){m.flight(p,5,{x:e.x-20,y:e.y-103},pos(e),53,'jump',.03*num);m.strike(p,e,d*1.45,true)}});p.power=10;break}
   case 5:ray(home,q,52);strike(q,154,.7,stop);zone(q,'ice',154,6,.15);break
   case 6:nearby(1200,t=>{t.hp=Math.min(t.max,t.hp+32);m.effect('ring',t,'#81ffaf',49)});addShield(8);break
   case 7:{const num=strike(q,189,.9,e=>e.rose=8);p.hp=Math.min(p.max,p.hp+Math.min(55,7*num));break}
   case 8:for(let j of [0,Math.PI])zone(nextTo(q,j,80),'drone',168,6,.38);break
   case 9:strike(home,180,1,e=>{if(!e.kind)e.root=2.4;e.shred=5});break
   case 10:strike(q,185,1.4,stop);p.wide=true;break
   case 11:for(let v of [home,u,q])strike(v,154,.73);break
   case 12:strike(q,141,1.2);zone(q,'paper',145,4,.32);break
   case 13:ray(u,q);ray(q,home);ray(home,u);break
   case 14:zone(home,'king',212,6,.79);break
   case 15:strike(q,175,.92,e=>m.push(e,u,72));zone(q,'vortex',205,4,.32);break
   case 16:p.puppet=inside({x:960-q.x,y:540-q.y});strike(p.puppet,138);ray(p.puppet,q);break
   case 17:strike(home,175,.95,stop);p.guard=2;p.power=Math.min(14,p.power+7);break
   case 18:for(let k of [-1,1])strike(nextTo(q,a+1.57*k,85),116,.9);p.streak=2;break
   case 19:zone(q,'delay',166,.45,1);zone(q,'delay',192,1.5,1.5);break
   case 20:zone(q,'fire',143,5,.31);zone(home,'sanctum',162,5,.21);break
   case 21:for(let t of p.marks.slice(-2))ray(t,home);zone(q,'meteor',137,3,.42);break
  }
 }

// Skill chaining is input-based. Periodic damage and companion hits cannot charge it.
 function cast(m,p,k,at){
  if(m.t-p.lastCast<=3&&k!==p.lastSkill&&p.lastSkill){
   p.links++;m.linkReward(p);p.focus=3.5;p.auto=0;p.lastSkill=''
   if(p.relic===3)p.dashCD=Math.max(0,p.dashCD-2)
   m.effect('title',p,'#8efbe2',13,.72,null,'연계 · 강화 평타');cue(m,'link',p)
  }else{p.lastSkill=k;p.lastCast=m.t}
  if(k==='main'){
   if(p.relic===1)m.zone(p,at,'delay',114,.6,38*m.mult(p))
   mastery(m,p,at)
  }
  if(k==='sub'&&p.relic===2){
   m.shield=Math.min(35,m.shield+4)
   for(let ally of m.P)if(!ally.death&&dist(p,ally)<220){
    ally.shield=Math.min(45,ally.shield+8)
    if(ally.hp<ally.max*.6)ally.hp=Math.min(ally.max,ally.hp+24)
   }
   m.effect('ring',p,'#a2ffd8',220)
  }
 }
 function auto(m,p,e,d,empowered=p.focus>0){
  if(empowered){
   if(arguments.length<5)p.focus=0
   p.empowered++
   const burst=m.effect('riposte',p,Heroes[p.hero].color,20,.32,e)
   burst.hero=p.hero
   m.blast(p,e,83,d*.68,null,false)
   if(e.hp>0)m.strike(p,e,d*.6)
  }
  if(p.relic===0&&++p.relicStack%3===0){
   let hit=[e],last=e
   while(hit.length<4){
    const q=m.closest(last,161,v=>!hit.includes(v)&&validAuto(v))
    if(!q)break
    hit.push(q);m.effect('beam',last,'#6bdffe',3,.16,q);m.strike(p,q,d*.7,false,false);last=q
   }
  }
 }
 function executeReady(e){return !e.kind&&(e.tag||e.type===2)&&e.hp>0&&e.hp<=e.max*.4&&!e.held}
 function precision(m,p,e){
  if(e.hp>0&&e.held!==p.i+1)m.strike(p,e,e.max*4,true,false)
  if(!e.killed)return
  p.gold+=2;p.precision++;p.cool[0]*=.6;m.effect('title',e,'#ffdc6b',14,.87,null,'마무리 +2G',p)
  cue(m,'coin',p)
 }
 function kill(m,p,e){
  if(p.relic===4&&e.tag)p.hp=Math.min(p.max,p.hp+6)
  p.burst=p.spree>0?p.burst+1:1;p.spree=1.18;p.maxBurst=Math.max(p.maxBurst,p.burst)
  if(p.burst===8||p.burst%20===0){
   m.effect('title',e,'#ffd764',16,.98,null,p.burst+' 연속 처치',p);cue(m,'streak',p)
  }
 }
 function abilityCD(p){
  const base=[0,10,11,12,16,18,19,20,21].includes(p.hero)?3.5:7
  const scale=kit(p,1)?.78:1
  const subStep=Math.max(0,(p.ranks?.[1]||1)-1),ultStep=Math.max(0,(p.ranks?.[3]||1)-1)
  return [2.45*(p.trait===2?.72:1)*scale,base*scale*(1-.05*subStep),(kit(p,1)?26:33)-3*ultStep]
 }
 function inDanger(h,p){
  if(h.kind==='line'||h.kind==='rush')return lineDistance(h,h.end,p)<=h.r
  const d=dist(p,h.end)
  return d<=h.r&&(!h.inner||d>=h.inner)
 }
 function danger(m,p){return m.hazards.find(h=>inDanger(h,p))||null}
 function dashPoint(m,p,v){
  const skill=spell(p)
  if(v&&dist(v,p)>1)return along(p,v,skill.range)
  const goal=p.to&&dist(p.to,p)>8?p.to:null
  const threat=danger(m,p)
  if(!threat)return along(p,goal||(dist(home,p)>80?home:{x:p.x+p.face*64,y:p.y}),goal?Math.min(dist(goal,p),skill.range):skill.range)
  let best=-1e9,q
  for(let i=0;i<24;i++){
   const r=nextTo(p,tau*i/24,skill.range)
   let val=dist(r,p)*.4-(goal?dist(r,goal)*.33:dist(r,home)*.21)
   for(let h of m.hazards)if(inDanger(h,r))val-=1200
   if(val>best){q=r;best=val}
  }
  return q
 }
 function dash(m,p,point){
  if(p.dashCD>0||p.death||p.dash)return
  const target=dashPoint(m,p,point)
  if(!target||dist(target,p)<5)return
  const start=pos(p)
  // A smart dodge should not walk straight back into the same attack.
  // Only the pre-existing move is held, any new ground order overrides the hold.
  p.safeRoute=!point&&p.to?m.hazards.filter(h=>inDanger(h,p)&&!inDanger(h,target)).map(h=>h.id):null
  p.dashCD=spell(p).cd;p.dash={start,target,t:0}
  p.inv=Math.max(.24,p.inv);p.slow=0;p.face=target.x<p.x?-1:1
  if(p.relic===3)p.cool[0]=Math.max(0,p.cool[0]-.85)
  if(p.rune===0)p.haste=1.2
  if(p.rune===2)m.line(p,start,target,54*m.mult(p),39,false)
  m.effect('dash',start,spell(p).color,24,.31,target);cue(m,'dash',p)
 }
 function playerTick(m,p,dt){
  for(let k of ['dashCD','haste','focus','artCD','spree'])if(p[k]>0)p[k]=Math.max(0,p[k]-dt)
  if(p.lastSkill&&m.t-p.lastCast>3)p.lastSkill=''
  if(p.death){p.queued=p.safeRoute=p.dash=null;p.lastSkill='';p.focus=0;p.spree=0;return}
  if(p.safeRoute&&(!p.to||!m.hazards.some(h=>p.safeRoute.includes(h.id))))p.safeRoute=null
  if(p.dash){
   const {start,target}=p.dash
   p.dash.t+=dt
   const r=Math.min(1,p.dash.t/.145),frac=1-(1-r)**2
   p.x=start.x+(target.x-start.x)*frac;p.y=start.y+(target.y-start.y)*frac
   if(r===1){
    p.dash=null
    if(p.rune===1){
     for(let a of m.P)if(!a.death&&dist(a,p)<141)a.shield=Math.min(50,a.shield+21)
     if(dist(p,home)<141)m.shield=Math.min(35,m.shield+5)
     m.effect('ring',p,'#ffd68e',140)
    }
   }
  }
  if(p.queued){
   const {id,until}=p.queued,e=m.get(id)
   if(m.t>until||!e||p.target!==id)p.queued=null
   else if(!p.cool[0]){p.queued=null;m.main(p,e)}
  }
 }

// All telegraphs use the same shapes as the hit tests. Lock the target once.
 function forecast(m,e,kind,target,r,wind,damage,extra={}){
  const h={...pos(e),id:++m.id,owner:e.id,kind,end:pos(target),r,wind,life:wind,damage,marked:[],...extra}
  for(let p of m.P)if(!p.death&&inDanger(h,p))h.marked.push(p.i)
  m.hazards.push(h)
  e.warn=h.id
  if(damage>16)cue(m,'alarm')
  return h
 }
 function avoid(m,p){
  p.evaded++;m.evasion(p);p.focus=3.2;p.dashCD=Math.max(0,p.dashCD-1)
  m.effect('title',p,'#7dffda',14,.78,null,'회피 성공');cue(m,'dodge',p)
 }
 function resolve(m,h){
  const src=m.get(h.owner)
  if(!src||src.warn!==h.id)return
  src.warn=null
  if(h.kind==='rush'){
   Object.assign(src,h.end)
   src.window=2.3
   if(src.kind==='captain')src.stun=.72
  }
  if(h.kind==='line'||h.kind==='rush')m.effect('slash',h,'#ff8868',h.r,.32,h.end)
  else m.effect(h.inner?'hollow':'ring',h.end,'#ff835d',h.r,.38,h.inner?{x:h.inner,y:0}:null)
  for(let p of m.P){
   if(p.death)continue
   if(inDanger(h,p)&&p.inv<=0){
    const blocked=p.ward
    m.hurt(p,h.damage)
    if(h.chill&&!blocked)p.slow=1.65
   }else if(h.marked.includes(p.i)){
    avoid(m,p)
    if(src.kind==='bounty'&&!src.counter){
     src.counter=2.4;m.effect('title',src,'#fff196',14,.76,null,'약점 노출')
    }
   }
  }
  if(src.kind==='bounty'&&h.inner&&!src.counter&&m.P.some(p=>!p.death&&dist(p,src)<h.inner)){
   src.counter=2.4;m.effect('title',src,'#fff196',14,.76,null,'안쪽 공략')
  }
  if(src.kind==='luna')m.lunarHealing(src)
  if(h.base&&inDanger(h,home))m.hurtBase(h.base)
  if(m.spicy&&src.kind==='mask')m.hurtBase(1)
 }
 function cancel(m,e){
  if(e.kind==='bounty'&&e.warn)e.counter=2.4
  e.aim=null;e.warn=null;e.cast=3
  if(e.kind==='gate2')e.window=2.2
 }
 function hazardTick(m,dt){
  if(!m.hazards.length)return
  for(let h of m.hazards){
   h.life-=dt
   const e=m.get(h.owner)
   if(!e||e.warn!==h.id){h.life=0;continue}
   if(h.life<=0)resolve(m,h)
  }
  m.hazards=m.hazards.filter(h=>h.life>0)
 }
 function choose(m,e){
  let best=null,d=Infinity
  for(let p of m.P)if(!p.death&&dist(p,e)<d){d=dist(p,e);best=p}
  return best
 }
 function walk(e,v,n){
  const d=dist(e,v)||1,k=Math.min(1,n/d)
  e.x+=(v.x-e.x)*k;e.y+=(v.y-e.y)*k
 }
 function bossAttack(m,e,p){
  const k=e.kind
  const wind=m.easy?1.48:m.spicy?.91:1.13
  e.casts=(e.casts||0)+1
  e.cast=wind+(m.spicy?1.66:2.6)
  const cfg={base:e.side?0:3,chill:e.challenge===5}
  if(e.challenge===6){
   if(e.casts%2)forecast(m,e,'line',along(e,p,265),39,wind,30,cfg)
   else forecast(m,e,'ring',e,179,wind,28,{inner:76})
  }else if(e.challenge===7){
   forecast(m,e,e.twin?'disk':'line',e.twin?p:along(e,p,272),e.twin?64:34,wind,19,cfg)
  }else if(k==='gate2'){
   forecast(m,e,'rush',inside(p),40,wind,29,cfg)
  }else if(k==='gate4'){
   e.window=wind+.78
   forecast(m,e,'disk',home,101,wind,25,{base:7,chill:true})
  }else if(k==='mask'){
   e.window=wind+1.25
   if(e.casts%2===0)forecast(m,e,'ring',e,265,wind,40,{inner:90})
   else forecast(m,e,'line',along(e,p,490),50,wind,38,cfg)
  }else if(k==='gate1'){
   forecast(m,e,'line',along(e,p,376),52,wind,27,cfg)
  }else if(e.challenge===5||e.challenge===2||k==='ward'){
   forecast(m,e,'ring',e,248,wind,28,{inner:88,chill:e.challenge===5})
  }else if(k==='gate3'&&e.casts%2===1&&!e.open){
   forecast(m,e,'disk',p,80,wind,21,cfg)
  }else forecast(m,e,'disk',p,72,wind,22,cfg)
 }
 // Static tap targets must clear both mirrored skill banks on short phones.
 // The unbounded flow of enemies and player movement still use the full field.
 function site(pos,role=''){
  const side=pos.x<480?-1:1,dx=Math.abs(pos.x-480)
  let {x,y}=pos
  if(dx>208&&y>219){
   y=212+Math.min(9,(y-218)*.08)
   if(role==='tower')x=480+side*Math.max(325,dx)
  }else if(dx>103&&y>286){
   if(y<348)y=279
   else x=480+side*94
  }
  const top=dx>276?184:dx<180?144:126
  return {x,y:Math.min(role==='mirror'&&Math.abs(x-480)<183?357:409,Math.max(top,y))}
 }
 function spawnPost(m){
  const i=m.posts.length
  // Three positions rotate each run. Keep them away from corner touch controls.
  const a=m.rotation+tau/3*i
  const q=site(onRing(a,1.17),'tower')
  const e=m.boss('fort',q,[620,1630,3310][i],['적 전초소','적 봉화대','적 성루'][i],{aux:true,post:i,pulse:8,cast:2,size:33})
  m.posts.push({...q,id:e.id,captured:false,shot:0})
  banner(m,'외곽 기지 발견','붉은 탑 가까이 가서 탭 · 점령하면 자동 방어','#ffd8a7')
 }
 function spawnChampion(m,i){
  const k=i%3,info=captains[k]
  const q=onRing(m.rotation+1.13+i*1.79,1.14)
  const hp=158+2.3*m.t+m.t*m.t*.014
  m.boss('captain',q,hp,info.name,{aux:true,style:k,cast:1.85,size:29,atk:1.7,turn:i%2?-1:1})
  if(!m.objective&&!m.quest)banner(m,info.name+' 침입',info.hint+' · 회피하면 다음 평타 강화',info.color)
 }
 function spawnWild(m){
  const n=m.wildRound++
  let q=site(onRing(m.rotation+Math.PI/3+tau*n/3,.94))
  const e=m.boss('wild',q,[580,1870,4200][n],'달사슴',{aux:true,life:28,size:32,cast:1.35})
  e.end=m.t+e.life
  banner(m,'달사슴 출현','28초 안에 사냥 · 팀 전체에 달빛 축복','#96ffdc')
 }
 function rally(m){
  // First pulse at 7:40 and two more while the final assault closes in.
  m.surge=3;m.volleyAt=m.t+1.5
  banner(m,'최후 공세','점령한 탑 '+m.captures+'곳에서 지원 사격 · 20초 뒤 마지막 수문장','#ffce78',-1,3.5)
  cue(m,'siege')
 }
 function volley(m){
  if(!m.surge||m.t<m.volleyAt)return
  m.surge--;m.volleyAt=m.t+5
  for(let post of m.posts)if(post.captured){
   let hit=0
   for(let t of m.mob)if(t.hp>0&&!t.held&&!t.kind&&dist(t,post)<385){
    m.effect('beam',post,'#8acaff',3,.37,t)
    m.strike(m.P[post.by],t,117*(1+.35*m.keep.levels[1]),false,false)
    if(++hit>=5)break
   }
   m.effect('ring',post,'#aaeaff',102,.53)
  }
 }
 function fortressTick(m,dt){
  for(let post of m.posts){
   if(!post.captured)continue
   post.shot-=dt
   if(post.shot>0)continue
   const p=m.P[post.by],tier=m.keep.levels[1],r=(p.relic===5?285:218)+26*tier
   const e=m.closest(post,r,u=>!u.kind||u.kind==='captain')
   if(!e)continue
   post.shot=1.32-.1*tier
   m.effect('beam',post,'#94ebff',3,.17,e)
   m.strike(p,e,(14+5*rank(p))*(1+.35*tier),false,false)
   if(!e.kind)e.slow=Math.max(e.slow,.92)
  }
 }
 function world(m,dt){
  hazardTick(m,dt)
  if(m.beacon>0)m.beacon=Math.max(0,m.beacon-dt)
  if(m.beaconCD>0)m.beaconCD=Math.max(0,m.beaconCD-dt)
  if(m.bless>0)m.bless=Math.max(0,m.bless-dt)
  if(m.banner&&m.banner.until<m.t)m.banner=null
  if(m.drill){
   if(m.drill.n===0&&m.t-m.drill.start>=[.5,16,33][m.invade])spawnChampion(m,m.invade++)
  }else if(!m.endlessAt&&!m.final){
   if(m.t>=[31,139,266][m.posts.length])spawnPost(m)
   if(m.t>=[82,208,400][m.wildRound])spawnWild(m)
   if(m.t>=[14,72,153,181,217,335,414,459][m.invade])spawnChampion(m,m.invade++)
  }
  fortressTick(m,dt);volley(m)
 }

function support(m,e,dt){
  const p=choose(m,e)
  if(e.kind==='fort'){
   if(m.final)return
   e.pulse-=dt
   if(e.pulse<=0){
    e.pulse=m.easy?23:17
    const a=Math.atan2(e.y-270,e.x-480)
    for(let i of [0,1]){
     const v=m.grunt(i?1:2)
     Object.assign(v,nextTo(e,a+i*1.32,34))
     v.speed=dist(v,home)/(i?6:10)
    }
    m.effect('ring',e,'#ff7960',60)
   }
   if(e.open&&p&&!e.warn&&dist(e,p)<220&&(e.cast-=dt)<=0){
    forecast(m,e,'disk',p,69,m.easy?1.55:1.1,21);e.cast=3.45
   }
  }else if(e.kind==='wild'){
   e.life-=dt
   if(e.life<=0){
    e.hp=0
    if(e.open)m.note('달사슴이 달아났습니다')
    return
   }
   if(e.open&&p&&!e.warn&&(e.cast-=dt)<=0){
    forecast(m,e,'ring',e,223,m.easy?1.55:1.16,23,{inner:77});e.cast=3.7
   }
  }else if(e.kind==='captain'){
   if(e.stun>0||e.root>0||e.warn)return
   const d=dist(e,home),fast=e.slow>0?.5:1
   if(d>62)walk(e,home,(e.style?23:31)*dt*fast)
   else{
    e.atk-=dt
    if(e.atk<=0){m.hurtBase(m.easy?1:3);e.atk=2.8}
   }
   e.cast-=dt
   if(e.cast>0||!p)return
   const wind=m.easy?1.52:m.spicy?.85:1.16
   if(e.style===0){
    let q=dist(e,p)<193?p:home
    forecast(m,e,'rush',along(e,q,Math.min(186,dist(e,q)+32)),43,wind,23)
   }else if(e.style===1)forecast(m,e,'line',along(e,p,440),39,wind,23)
   else forecast(m,e,'ring',e,215,wind,24,{inner:77})
   e.cast=2.15
  }
 }
 function capture(m,p,e){
  if(e.kind==='fort'){
   const fort=m.posts[e.post]
   if(fort){fort.captured=true;fort.by=p.i;m.captures++;p.captures++}
   for(let v of m.P){v.gold+=22;v.xp+=18}
   const ward=m.mob.find(v=>v.kind==='ward'&&v.hp>0)
   if(ward&&ward.armor)ward.armor=Math.max(0,ward.armor-970*m.factor())
   m.effect('ultimate',e,'#77ffe8',118,.65)
   banner(m,'거점 탈환 '+m.captures+' / 3','자동 방어 개시 · 팀 골드 +22','#9cffed')
  }else if(e.kind==='wild'){
   p.hunts++;m.hunts++;m.bless=35
   m.shield=Math.min(35,m.shield+7)
   for(let t of m.P){t.gold+=12;t.xp+=15;t.hp=t.death?0:Math.min(t.max,t.hp+25)}
   banner(m,'달빛 축복 · 35초','팀 공격력 +22% · 회복과 본부 보호막','#b0ffda')
  }else if(e.kind==='captain'){
   m.captains++;p.champions++
   for(let t of m.P){t.gold+=8;t.xp+=10}
   m.effect('title',e,'#ffd776',16,.9,null,'지휘관 격파 +8G')
  }
  cue(m,e.kind==='captain'?'streak':'capture')
 }
 function objectiveHit(m,p,e,skill){
  if(e.kind!=='fort'&&e.kind!=='wild'||e.open)return true
  if(!skill||p.target!==e.id||!isOpen(p,e))return false
  e.open=true
  m.effect('ring',e,'#82ffe1',75)
  return true
 }
 function opening(m,p,e){
  if(!e||!['fort','wild'].includes(e.kind)||isOpen(p,e))return true
  m.effect('ring',e,'#ffd598',e.kind==='fort'?195:248,.72)
  m.note(e.kind==='fort'?'점령 원 안으로 이동한 뒤 탑을 탭하세요':'달사슴 가까이 가서 탭하세요',p.i)
  return false
 }
 // Only ordinary troops can disappear in the night. Critical objectives and
 // all telegraphs remain available on small displays, including during a sweep.
 function fogged(m){return !!(m.fog&&!m.final&&m.beacon<=0)}
 function visible(m,e){
  if(!fogged(m)||e.kind||e.flash>0)return true
  const at=(q,r)=>(e.x-q.x)**2+(e.y-q.y)**2<=r*r
  if(at(home,200+12*m.keep.levels[0]))return true
  for(const p of m.P)if(!p.death&&(at(p,304)||p.camp&&p.online&&at(p.camp,192)))return true
  for(const s of m.posts)if(s.captured&&at(s,223+26*m.keep.levels[1]))return true
  return false
 }
 function tier(n){return Math.min(999,Math.max(1,Math.floor(+n||1)))}
 function pressure(n){
  const z=tier(n)
  return z<=9?1.18+.065*z:1.765+.58*Math.log10((z+1)/10)
 }
 function targetScore(m,p,e){
  if(e.held||e.hp<=0||!visible(m,e)||e.kind==='chase'||e.kind==='double'||e.kind==='gate3'&&!e.open||!isOpen(p,e))return -Infinity
  const r=dist(p,e)
  if(r>m.constructor.range(p)+e.size-1)return -Infinity
  if(!validAuto(e)&&p.target!==e.id)return -Infinity
  return (e.id===p.target?850:0)+(e.kind?400:0)+(executeReady(e)?300:0)+(e.tag?100:0)-dist(home,e)*.51-r*.38
 }
 const requiresTarget=[3,4,10,20,21]
 function aimTarget(m,p,q){
  const range=m.constructor.range(p)
  const goal=dist(p,q)>range-1?along(p,q,range-1):pos(q)
  let target=null,best=Infinity
  for(let v of m.mob){
   if(v.held||v.hp<=0||!visible(m,v)||v.kind==='chase'||dist(p,v)>=range+v.size||!isOpen(p,v))continue
   const offset=dist(goal,v)
   if(offset<=v.size+(requiresTarget.includes(p.hero)?55:29)&&offset<best){target=v;best=offset}
  }
  if(target||requiresTarget.includes(p.hero))return target
  return {...goal,id:-1,size:1,ground:true,hp:0}
 }
 function quickTarget(m,p){
  let best=-Infinity,choice
  for(let e of m.mob){
   const score=targetScore(m,p,e)
   if(score>best){best=score;choice=e}
  }
  return choice
 }
 return {site,xp,rank,steps,spell,arts,visible,fogged,tier,pressure,kit,abilityCD,relics,recipe,captains,init,world,support,capture,
  validAuto,objectiveHit,isOpen,opening,cast,auto,kill,executeReady,precision,quick,playerTick,danger,dash,dashPoint,
  forecast,cancel,bossAttack,quickTarget,aimTarget,inDanger,cue,banner,rally}
})()
if(typeof module!=='undefined')module.exports=Tactics
