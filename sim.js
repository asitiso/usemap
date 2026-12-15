'use strict';
const Battle=(()=>{
const {Heroes:H,Mix:M,Names:N,Missions:Q,Schedule:S,Gear}=typeof module!=='undefined'?require('./data.js'):GD
const GDRef=typeof module!=='undefined'?require('./data.js'):GD
const T=typeof module!=='undefined'?require('./tactics.js'):Tactics
const K=typeof module!=='undefined'?require('./skills.js'):Skills
const B=typeof module!=='undefined'?require('./bounties.js'):Bounties
const D=typeof module!=='undefined'?require('./bonds.js'):Bonds
const F=typeof module!=='undefined'?require('./citadel.js'):Citadel
const X=typeof module!=='undefined'?require('./siege.js'):Siege
const W=typeof module!=='undefined'?require('./combat.js'):Combat
const C={x:480,y:270}, TAU=Math.PI*2
// Only used while a command is being resolved. No renderer state in saves or room packets.
const reaction=new WeakMap()
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const pt=a=>({x:a.x,y:a.y})
const ds=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const dist=(a,b)=>Math.sqrt(ds(a,b))
const at=(a,r,d)=>({x:a.x+Math.cos(r)*d,y:a.y+Math.sin(r)*d})
function lineDist(p,a,b){
 const x=b.x-a.x,y=b.y-a.y,t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1)
 return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)
}
function within(p){p.x=clamp(p.x,15,945);p.y=clamp(p.y,18,522);return p}
function near(a,b,d){return ds(a,b)<d*d}
function step(p,b,len){
 let d=dist(p,b);if(!d)return 0
 let k=Math.min(d,len);p.x+=(b.x-p.x)*k/d;p.y+=(b.y-p.y)*k/d;return k
}
const pet=(type,level=0)=>({type,level,def:true,lock:false,atk:0,bonus:0,other:-1})
const fresh=hero=>({hero,cool:[0,0,0],techCD:0,power:0,form:false,marks:[],history:[],trail:[],caught:[],streak:0})
function range(p){return p.hero===12&&p.form?165:[1,2,17].includes(p.hero)?226:320}
function prepare(p){
 for(let n=0;n<2;n++){if(p.bases.length===2)break
 let t=p.bag.findIndex((x,i)=>x>0&&!p.locks[i]);if(t<0)break
 p.bases.push(pet(t));p.bag[t]--}
}
function makePlayer(v,i,easy,count){
 const angle=i*TAU/Math.max(count,4)
 return {i,...fresh(v.hero),palette:v.palette||0,reserve:v.reserve??-1,stored:null,repick:false,random:!!v.random,swap:0,
 x:480+Math.cos(angle)*70,y:270+Math.sin(angle)*70,to:null,face:1,target:0,
 hp:100,max:100,shield:0,death:0,kills:0,waveKills:0,auto:0,walk:0,anim:0,
 gold:40+(easy?50:0)+(v.random?10:0),moon:0,ticket:0,bag:[0,0,0,0],locks:[false,false,false,false],deck:[],bases:[],pets:[],stash:[],stats:[0,0,0],training:-1,trained:[0,0,0],gear:[],talisman:0,potion:0,elixirCD:0,itemCD:0,item:6,
 lv:1,xp:0,trait:0,plan:v.plan??0,ascended:false,token:0,treasure:0,choices:0,odds:0,want:0,revives:0,
 immune:0,oneLife:false,ward:false,wardCD:0,blocked:0,ring:0,arcs:0,chain:false,hits:0,guard:0,inv:0,slow:0,flame:false,thaw:false,historyLog:[],missed:false,online:true}
}
class Match{
 constructor(players=[{hero:0}],opt={}){
 this.seed=opt.seed||Math.floor(Math.random()*2147483647)||43
 this.allowSame=!!opt.allowSame;this.mode=opt.mode||'정규';this.tier=T.tier(opt.tier);this.fog=!!opt.fog;this.easy=this.mode==='입문';this.spicy=this.mode==='극한'
 this.P=players.map((v,i)=>makePlayer(v,i,this.easy,players.length))
 this.t=0;this.state='play';this.id=0;this.siege=10;this.hp=100;this.max=100;this.shield=0;this.kills=0;this.wk=0;this.wave=0;this.boost=false;this.firstDanger=null;this.endlessAt=0
 this.mob=[];this.shots=[];this.fx=[];this.zones=[];this.events=[];this.timers=[];this.attempt=[];this.reward=[];this.objective=null;this.quest=null;this.booking=null;this.seals=0;this.gates=0;this.key=false;this.done=[];this.schedule=0;this.spawnIn=0;this.final=false;this.upgraded=false;this.reason=''
 T.init(this,players);B.init(this);X.init(this);F.init(this)
 for(const p of this.P){W.sync(p);K.init(p,players[p.i].manualSkills);D.init(p,players[p.i])}
 for(let p of this.P){for(let i=0;i<3;i++)this.draw(p)}
 for(let i=0;i<12;i++)this.grunt(0,i/12,0.4+0.35*this.rand())
 this.tick(0)
 }
 rand(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
 note(label,who=-1){this.events.push({id:++this.id,t:this.t,label,who});if(this.events.length>10)this.events.shift()}
 effect(type,a,color='#ffe399',r=48,d=.32,b=null,txt='',actor=a){
  const id=++this.id
  // In parties of five or more, no client draws damage numbers. Keep the event
  // counter stable but don't evict shared cues or send those numbers over Wi-Fi.
  if(type==='number'&&this.P.length>4)return
  if(this.fx.length>=125){
   const j=this.fx.findIndex(v=>v.type==='number'||v.type==='pop'||v.type==='ring')
   if(j>=0)this.fx.splice(j,1)
   else if(type==='number'||type==='pop')return
   else this.fx.shift()
  }
  const fx={id,type,...pt(a),color,r,d,life:d,b:b&&pt(b),txt}
  if(type==='title'&&this.P.length>1&&actor&&this.P[actor.i]===actor)fx.viewer=actor.i
  this.fx.push(fx);return fx
 }
 flight(p,slot,a,b=a,r=49,extra='',wait=0,travel){
  if(slot>0&&slot<5){
   p.castDir=dist(a,b)>6?Math.atan2(b.y-a.y,b.x-a.x):p.yaw??p.swingDir
   p.anim=slot===4?.405:slot===3?.292:.244;p.castLen=p.anim;p.yaw=p.castDir
   p.spell=slot;wait=wait||[0,.044,.048,.066,.114][slot]
  }
  const length=dist(a,b),melee=slot===0&&W.profile(p).reach<111
  if(travel==null)travel=melee?.086:length<6?.10:slot===0?clamp(.038+length/1740,.08,.209):clamp(.086+length/(slot===4?1270:1670),.107,slot===4?.39:.315)
  if(slot>0&&slot<5&&length>6&&extra!=='fan'&&extra!=='edge'){
   travel=clamp(.052+length/1490,.089,slot===4?.32:.225)
  }
  const d=wait+travel+(slot===0?.145:slot===4?.95:slot===5?(extra==='mastery'?.55:.17):slot===1?.445:.575)
  const f=this.effect('cast',a,H[p.hero].color,r,d,b)
  Object.assign(f,{owner:p.i,hero:p.hero,slot,travel})
  if(slot>0&&slot<5){
   if(a!==p)f.source=pt(p)
   if(p.ranks?.[slot-1]>1)f.rank=p.ranks[slot-1]
  }
  if(extra)f.art=extra
  if(wait)f.wait=wait
  if(p.form)f.tiger=1
  if(melee)f.melee=1
  return f
 }
 // Buffs, control, interrupts and combo eligibility respond at touch time.
 // Stagger hit reactions along a travelling front without delaying the player's next command.
 resolveCast(f,since=f.id){
  const line=f.art==='edge'||f.art==='fan'||f.slot===3&&(f.hero===2||f.hero===13)
  const span=f.hero===2&&f.slot===3?337:Math.max(dist(f,f.b),1)
  const time=t=>(f.wait||0)+f.travel*(line?clamp(dist(f,t)/span,.03,1):1)
  for(let t of this.fx){
   if(t.id<=since||t===f)continue
   if(t.type==='number'||t.type==='pop'||t.type==='ring'){
    if(t.type==='ring'&&t.color===f.color&&near(t,f.b,3))t.covered=1
    else t.life+=time(t)
   }
  }
  for(let e of this.mob)if(e.hp>0&&reaction.get(e)>since)e.flash=.142+time(e)
 }
 ready(p,k){return W.enough(this,p,k)}
 spend(p,k){W.spend(p,k)}
 // Auto attacks lock the type and stats at release. Bulky particle data never
 // crosses the network. Tiny pending contacts survive a saved solo run.
 release(p,e){
  const h=W.profile(p),d=W.power(this,p,e,T.kit(p,0)),charge=p.focus>0
  p.auto=W.tempo(this,p);p.swing=p.swingLen=Math.min(.365,p.auto);p.swingDir=Math.atan2(e.y-p.y,e.x-p.x)
  p.yaw=p.swingDir;p.swingDist=dist(p,e);p.struck=0
  p.strokes++;p.focus=0
  if(p.hero===2)p.power=0
  let alt=p.hero===2&&p.strokes%3===0||p.hero===11&&(this.t%1<.22||this.t%1>.78)
  const close=h.reach<=110
  const f=this.flight(p,0,p,e,close?60:43,charge?'burst':alt?'beat':'',
   close?0:p.swingLen*.34,close?p.swingLen*.44:clamp((p.swingDist-25)/1120,.066,.31))
  const shot={i:p.i,h:p.hero,id:e.id,x:p.x,y:p.y,d,charge,n:p.strokes,tiger:!!p.form,alt,fx:f.id,track:pt(e)}
  shot.close=close;shot.due=this.t+f.travel+(f.wait||0);this.shots.push(shot)
 }
 advanceShots(){
  for(let j=this.shots.length-1;j>=0;j--){
   const shot=this.shots[j],e=this.get(shot.id),f=this.fx.find(v=>v.id===shot.fx)
   const p=this.P[shot.i]
   if(shot.close&&(p.death||p.hero!==shot.h||p.dash||!e||!near(p,e,W.profile(p).reach+e.size+20))){
    this.shots.splice(j,1);if(f)f.life=0;continue
   }
   if(e){
    if(f&&(shot.close||f.d-f.life<=(f.wait||0))){f.x=p.x;f.y=p.y}
    // Tracking is independent of discarded graphics and checkpoint restoration.
    if(!near(e,shot.track,65)){this.shots.splice(j,1);if(f)f.life=0;continue}
    shot.track.x=e.x;shot.track.y=e.y
    if(f){f.b.x=e.x;f.b.y=e.y}
   }
   if(e&&shot.due>this.t+1e-6)continue
   this.shots.splice(j,1)
   if(e){
    if(shot.close)p.struck=.058
    const hp=e.hp,wall=e.armor
    this.contact(p,e,shot)
    if(f&&(e.hp<hp||e.armor<wall)){f.land=1;f.heavy=e.kind||e.type===2?1:0}
   }else if(f)f.miss=1
  }
 }
 contact(p,e,s){
  const {h,d,charge,n,alt,tiger}=s,physical=H[h].physical
  const hit=(v,scale=1)=>this.strike(p,v,d*scale,false,physical,'hero')
  if(p.hero===h&&!p.death)W.gain(p,charge?6:2)
  if(h===5&&!e.kind)e.slow=Math.max(e.slow,.55)
  if(h===7&&e.rose>0&&!p.death)p.hp=Math.min(p.max,p.hp+3)
  if(h===19&&n%4===0&&p.hero===h)p.techCD=Math.max(0,p.techCD-.6)
  if(h===20&&n%3===0)e.weak=Math.max(2,e.weak||0)
  if(h===6&&n%4===0||h===11&&alt){
   for(const a of this.P)if(!a.death&&near(a,s,150)){
    if(h===6)a.hp=Math.min(a.max,a.hp+4)
    else W.gain(a,3)
   }
   this.effect('ring',s,h===6?'#fce99d':'#81dfff',142,.32)
  }
  hit(e)
  if(charge)D.empowered(this,p,e,d)
  T.auto(this,p,e,d,charge)
  if(p.ring&&++p.ring%6===1&&p.shield<35){
   p.shield=Math.min(35,p.shield+6)
   this.effect('ring',p,'#a4ffca',44,.33)
  }
  const second=(amount,hero)=>{
   const t=this.closest(e,158,b=>b!==e&&T.validAuto(b))
   if(t){
    const arc=this.flight(p,5,e,t,32,'jump',0,.128);arc.hero=hero;arc.color=H[hero].color
    hit(t,amount);return true
   }
  }
  if(p.chain&&second(.8,4))p.arcs++
  if(h===4&&n%3===0||h===18&&n%2===1)second(h===4?.7:.55,h)
  // Cleaves hit a wider arc than missile splashes. Ink paints on behind the target.
  const r=tiger?74:h===11&&alt?99:h===2&&alt?92:h===15&&e.tide>0?102:W.book[h].reach<=110?68:43
  if(h===0){
   const end=at(e,Math.atan2(e.y-s.y,e.x-s.x),76)
   for(const t of this.mob)if(t!==e&&!t.kind&&!t.held&&t.hp>0&&lineDist(t,e,end)<t.size+25)hit(t,.42)
  }else this.area(e,r,b=>{if(b!==e&&!b.kind)hit(b,alt?.76:r>=68?.57:.42)})
 }
 draw(p){if(!p.deck.length)p.deck=[0,1,2,3];let m=p.deck.splice(Math.floor(this.rand()*p.deck.length),1)[0];p.bag[m]++;prepare(p)}
 edge(n=this.rand()){
 // Each side receives equal traffic, with varying positions and entry times.
 let f=n*4,k=Math.floor(f),x=20+(f-k)*920,y=18+(f-k)*504
 return [ {x,y:-12},{x:972,y},{x:960-x,y:552},{x:-12,y:540-y} ][k%4]
 }
 factor(){return (this.easy?.72:this.spicy?T.pressure(this.tier):1)*(1+.31*(this.P.length-1))}
 grunt(type,n=this.rand(),depth=1){
 const pos=this.edge(n),x=C.x+(pos.x-C.x)*depth,y=C.y+(pos.y-C.y)*depth
 let hp=(type===2?65:type===1?18:24)*(1+this.t/(this.easy?190:155))*this.factor()*(this.endlessAt?1+.12*this.wave:1)
 const e={id:++this.id,x,y,type,hp,max:hp,speed:dist(pos,C)/(type===1?6:type===2?14:11)*(.94+.17*this.rand()),size:type===2?20:15,flash:0,slow:0,stun:0,root:0}
 this.mob.push(e);return e
 }
 boss(kind,pos,hp,title,extra={}){
 let endgame=['call','ward','mask','heart'].includes(kind)
 const party=this.P.length,scale=1+.39*Math.min(3,party-1)+.095*Math.max(0,party-4)
  let v=hp*this.factor()*scale*(endgame?(this.easy?1.55:2.65):kind.startsWith('gate')?1.43:1)
 let e={id:++this.id,...pos,kind,title:title||N[kind],hp:v,max:v,size:32,flash:0,slow:0,stun:0,root:0,cast:1.8,phase:0,aim:null,speed:16,...extra}
 if(e.armor)e.maxArmor=e.armor
  this.mob.push(e);this.effect('ring',e,'#f96969',86,.65)
 return e
 }
 get(id){return this.mob.find(e=>e.id===id&&e.hp>0&&!e.held)}
 closest(a,d=1e4,filter=null){
  let best=null,sq=d*d
  for(let e of this.mob){if(e.hp<=0||e.held||e.kind==='chase'||(filter&&!filter(e)))continue
   let v=ds(a,e);if(v<sq){sq=v;best=e}}
  return best
 }
 area(a,r,fn){
  let n=0;for(let e of this.mob){if(e.hp>0&&!e.held&&near(a,e,r+e.size*.5)&&e.kind!=='chase'){fn(e);n++}}
  return n
 }
 hurtBase(n){
  if(this.shield>0){let z=Math.min(n,this.shield);this.shield-=z;n-=z}
  this.hp=Math.max(this.drill?.n===0?1:0,this.hp-n);if(n){this.damaged=true;this.effect('ring',C,'#ff7265',60,.4)}
 }
 hurt(p,n,spell=true,attack=spell?'spell':'normal'){
  if(p.death||p.inv>0)return
  if(p.hero===2&&p.guard>0){this.blast(p,p,134,60+this.t*.36+n*(p.lv>=10?2:1));return}
  if(spell&&p.ward){
   p.ward=false;p.wardCD=25;p.blocked++
   this.effect('title',p,'#d3afff',15,.69,null,'주문 방어');return
  }
  if(T.kit(p,4)&&++p.hits%3===0)return
  W.ensure(p);n*=W.incoming(this,p,attack)*(this.easy?.66:1)
  if(p.hero===17)p.power=Math.min(14,p.power+1)
  p.flinch=.32
  if(T.kit(p,5))n*=.68
  if(this.keep.aura>0)n*=.65
  if(p.hero===1&&near(p,C,125))n*=.55
  let s=Math.min(p.shield,n);p.shield-=s;p.hp-=n-s
  this.effect('number',p,'#ff8975',15,.5,null,'−'+Math.ceil(n-s))
  if(p.hp<=0){
   if(this.drill?.n===0){p.hp=p.max;p.inv=1;return}
   if(p.oneLife){p.oneLife=false;p.inv=2;p.hp=1;this.effect('title',p,'#a8faff',16,.88,null,'불사 발동');return}
   p.death=5;p.hp=0;p.to=null;p.missed=this.t>=160&&this.t<180||p.missed
   this.note('쓰러졌습니다 · 5초 뒤 부활',p.i)
  }
 }
 revive(p){p.death=0;p.hp=p.max;p.mp=Math.max(p.mp,p.cap*.55);p.inv=2;p.x=480;p.y=330;p.revives++;this.effect('ring',p,'#8afee1',72)}
 strike(p,e,n,skill=false,physical=H[p.hero].physical,attack=skill?'spell':null){
  if(!e||e.hp<=0||e.kind==='chase'||e.held)return
  if(e.aux&&!T.objectiveHit(this,p,e,skill))return
  if(e.kind==='bounty'&&e.counter>0)n*=1.6
  if(X.guardian(e))n=X.hit(this,p,e,n,skill)
  if(this.bless>0)n*=1.22
  if(p.relic===4&&e.hp<e.max*.35)n*=1.4
  if(attack)n*=W.outgoing(e,attack)
  else if(!e.kind&&e.type===2&&physical&&!(e.shred>0))n*=W.factor(8.5)
  if((physical?e.shred:e.weak)>0)n*=1.35
  if(!e.kind&&this.sealAlive&&this.mob.some(b=>b.kind==='seal'&&near(b,e,152)))n*=.48
  if(e.kind){
   if(e.arena&&this.quest?.ring)n*=near(p,this.quest.ring,this.quest.ring.r)?1.3:.35
   if(e.kind==='double'){if(skill){e.hp=0;this.note('허상입니다 · 그림자를 확인하세요',p.i)}return}
   if(e.armor>0){let block=Math.min(n,e.armor);e.armor-=block;n-=block
    if(!e.armor)this.effect('ring',e,'#89dfee',86,.5)
   }
   if(['gate1','gate2','gate3','gate4','mask','heart','seal'].includes(e.kind)){
    if(!e.open){
     let pass=skill
     if(e.kind==='gate1')pass=pass&&((p.x-e.x)*(480-e.x)+(p.y-e.y)*(270-e.y)<0)
     if(['gate2','gate4','mask'].includes(e.kind))pass=pass&&(e.window>0)
     if(e.kind==='gate3')pass=pass&&near(e,this.get(p.target)||p,3)
     if(pass){
      if(e.layers>1){e.layers--;e.window=0;this.note('가면 한 겹 파괴');n*=.2}
      else{e.open=true;this.note(e.title+' · 약점 개방');this.effect('ring',e,'#ffda72',94)}
     }
     if(!e.open){if(skill&&e.kind!=='mask')this.note(this.hint(e),p.i);return}
    }
   }
   if(['seal','heart'].includes(e.kind)&&!skill)n=Math.max(0,Math.min(n,e.hp-1))
   if(n<=0)return
  }
  p.damage+=Math.min(n,e.hp)
  e.hp-=n;e.flash=.142;e.knock=Math.round(Math.atan2(e.y-p.y,e.x-p.x)*100)/100
  if(skill)reaction.set(e,this.id+1)
  if(skill||e.kind)this.effect('number',e,skill?'#ffef91':'#ffffff',skill?18:12,.52,null,String(Math.ceil(n)))
  if(e.hp<=0)this.kill(p,e)
 }
 kill(p,e){
  e.hp=0;e.killed=true
  const fall=this.effect('pop',e,H[p.hero].color,e.size*1.35,.28)
  if(fall&&!e.kind){fall.body=e.type;fall.knock=e.knock}
  if(e.kind){
   if(!e.side&&!e.aux)T.cue(this,e.kind==='seal'?'seal':'capture')
   if(e.kind==='bounty'){
    B.defeated(this,p,e)
    for(const a of this.P){
     if(this.t-e.since<=8+1e-7)D.earn(this,a,0)
     D.sync(this,a)
    }
    return
   }
   if(e.aux){T.capture(this,p,e);if(e.kind==='fort')F.income(this);return}
   if(e.kind==='ward')for(let u of this.mob)if(u.kind==='call')u.armor=0
   if(e.kind==='seal'){F.income(this);this.seals++;this.sealAlive=false;for(let a of this.P){a.moon++;a.ticket++}this.note('봉인 해제 · 월석과 선택권 획득')}
   if(e.kind.startsWith('gate')){this.gates++;F.income(this);this.mob.forEach(u=>{if(u.kind==='double')u.hp=0});this.note('수문장 격파 · 골드 +35')}
   if(!e.side)for(let a of this.P){a.gold+=35;a.xp+=20}
   if(X.guardian(e))X.drop(this,e)
   if(e.kind==='heart')X.stop(this)
   return
  }
  p.kills++;this.kills++;T.kill(this,p,e)
  if(e.tag){p.waveKills++;this.wk++}
  if(e.coin&&this.t<300&&this.bonus<40){this.bonus++;this.P.forEach(a=>a.gold++)}
  if(this.kills===240||this.wk===24&&e.tag)this.note('새 투기장 해금 · 공세 기록 확인')
  for(let a of this.P){a.xp++;if(this.kills%5===0)a.gold++;if(a.hero===14)a.power=Math.min(20,a.power+1)}
  D.death(this,p,e)
  if(e.rose>0){p.hp=Math.min(p.max,p.hp+6)
   let m=p.lv>=10?2:1
   for(let a of this.mob)if(a.hp>0&&!a.kind&&!a.rose&&near(a,e,127)){a.rose=8;if(!--m)break}
  }
 }
 lunarHealing(e){X.heal(this,e)}
 hint(e){return ({sol:'원 안에서 기술로 차단',luna:'원 안에서 회복 차단',gate1:'방패를 돌아 뒤에서 적 탭',gate2:'돌진을 피한 뒤 적 탭',gate3:'그림자가 있는 본체 탭',gate4:'금빛 약점이 열릴 때 탭',mask:'가면이 빛날 때 탭',call:'증원 차단',ward:'보호막 해제',seal:'봉인에 주력기 사용',heart:'근원에 주력기 사용'})[e.kind]||'표적 집중'}
 mult(p){return (1+.38*(T.rank(p)-1))*(1+p.stats[2]*.095)}
 blast(p,q,r,d,fn,manual=true,kind='ring'){
  this.effect(kind,q,H[p.hero].color,r,.36)
  return this.area(q,r,e=>{if(fn)fn(e);this.strike(p,e,d,manual)})
 }
 line(p,a,b,d,w=32,manual=true,show=true){
  if(show)this.flight(p,5,a,b,w,'edge')
  let n=0;for(let e of this.mob)if(e.hp>0&&!e.held&&lineDist(e,a,b)<e.size+w){this.strike(p,e,d,manual);n++}
  return n
 }
 push(e,origin,n){if(!e.kind){let d=dist(e,origin)||1;step(e,origin,Math.min(-n,d-1));within(e)}else if(e.window>0)e.window+=.18}
 zone(p,q,type,r,life,force=0,extra={}){
  let z={...pt(q),i:p.i,hero:p.hero,type,r,life,duration:life,force,interval:0,color:H[p.hero].color,...extra};this.zones.push(z);return z
 }
 own(p,type){return this.zones.filter(z=>z.i===p.i&&z.type===type&&z.life>0)}
 stat(p,i,n=1){p.stats[i]+=n;W.sync(p)}
 savings(p){
  const gear=p.relic>=0?0:T.recipe(p,p.wish).cost
  const next=D.next(p),ally=next?.[2]||0,reserve=30+gear+ally
  const held=next?.[0]==='locked'||this.t>=280&&this.t<300
  return {gear,ally,reserve,held,spare:held?0:Math.max(0,p.gold-reserve)}
 }
 train(p){
  const n=p.training
  if(n<0||!p.online||this.drill)return
  const {spare}=this.savings(p)
  const price=n===3?90:30,count=Math.floor(spare/price)
  if(!count)return
  for(let k=0;k<3;k++)if(k===n||n===3){this.stat(p,k,count);p.trained[k]+=count}
  p.gold-=price*count
  this.effect('title',p,'#ffda7a',15,.78,null,['힘','민첩','지혜','균형'][n]+' +'+count)
 }
 unlock(p,what){if(!p[what]){p[what]=true;this.note('각성 · '+(what==='flame'?'서릿불':'해빙'),p.i)}}

main(p,e){
  if(p.cool[0]>0||!e||e.kind==='chase'||!near(p,e,range(p)+e.size))return
  const id=p.hero, q=pt(e),d=43*this.mult(p)*K.power(p,0),r=p.trait===1?102:81,cap=p.lv>=10
  const a=Math.atan2(e.y-p.y,e.x-p.x),b=at(p,a,490),o=pt(p)
  if(!T.opening(this,p,e)||!this.ready(p,0))return
  this.spend(p,0)
  const cash=T.executeReady(e)
  p.cool[0]=T.abilityCD(p)[0];p.anim=.22;p.queued=null
  const sweep=id===0||id===12&&!p.form
  const radius=id===17?r+p.power*4:r*(({1:1.45,2:1.1,5:1.3,9:1.45,11:1.35,12:1.3,15:1.3})[id]||1)
  const cast=this.flight(p,1,p,sweep?b:q,sweep?(id===12||p.power?r*.7:r*.38):radius,sweep?'edge':'')
  const hit=(scale=1,rad=r,f)=>this.blast(p,q,rad,d*scale,f)
  switch(id){
   case 0:{
    const n=this.line(p,o,b,d*1.4,p.power?r*.72:r*.38,true,false)
    if(cap&&p.trace&&lineDist(e,p.trace.a,p.trace.b)<72)hit(.85)
    p.trace={a:o,b};p.power=n>=3?1:0;break}
   case 1:hit(1.25,r*1.45,t=>{this.push(t,C,88);if(cap&&this.closest(t,40,u=>u!==t))this.strike(p,t,d*.5)});break
   case 2:hit(1.35,r*1.1);this.zone(p,q,'cuts',r,.66,d*.53);p.power=1;break
   case 3:p.mark=e.id;p.markAt=q;hit(1.5);break
   case 4:{
    let cur=e,used=[]
    for(let j=0;j<7&&cur;j++){used.push(cur);this.strike(p,cur,d*1.1,true);let next=this.closest(cur,152,u=>!used.includes(u));if(next&&j<6)this.flight(p,5,cur,next,30,'jump',.095+.048*j,.10);cur=next}
    p.power=Math.min(10,p.power+used.length)
    if(cap)this.strike(p,e,d,true);break}
   case 5:hit(.9);this.zone(p,q,'ice',r*1.3,6);break
   case 6:this.shield=Math.min(35,this.shield+(near(p,C,130)?3:1));hit(1.18);break
   case 7:hit(1.2,r,t=>t.rose=8);break
   case 8:{hit();let guns=this.own(p,'turret')
    if(guns.length<2)this.zone(p,q,'turret',155,999,d*.44,{age:0})
    else for(let z of guns)z.target=e.id;break}
   case 9:hit(1.35,r*1.45,t=>{this.push(t,q,-62);p.shield=Math.min(36,p.shield+3)});break
   case 10:{
    if(!e.kind&&p.caught.length<3){
     this.area(q,r*(p.wide?1.8:1)*(1+.06*(p.ranks[0]-1)),t=>{if(!t.kind&&p.caught.length<3){p.caught.push(t.id);t.held=p.i+1}})
     p.spit=4;p.wide=false;this.effect('ring',e,H[id].color,r)
    }else hit(1.8);break}
   case 11:hit(1.4,r*1.35);break
   case 12:if(p.form)hit(1.9,r*1.3);else this.line(p,p,b,d*1.22,r*.7,true,false)
    if(cap&&p.just){hit(1.25);p.just=false}break
   case 13:p.knot=q;hit(1.3,r,t=>t.slow=2);break
   case 14:hit(1.1);this.zone(p,q,'clay',125,7,d*(.27+Math.min(.6,p.power*.05)));p.power=0;break
   case 15:p.tide=q;hit(1.2,r*1.3,t=>{this.push(t,o,65);p.power=Math.min(8,p.power+1);t.tide=4});break
   case 16:{hit(1.1);if(p.puppet){let m=this.closest(p.puppet,225)
    if(m){this.flight(p,5,p.puppet,m,53,'echo');this.blast(p,m,r,d,null,false);if(cap&&e!==m)this.line(p,e,m,d*.6,20,false)}}
    break}
   case 17:hit(1.36+p.power*.32,r+p.power*4);p.power=0;break
   case 18:{hit(1.4);if(p.streak>=2&&cap){let b=this.closest(e,180,t=>t!==e)||e;this.flight(p,5,e,b,56,'jump',.16);this.blast(p,b,90,d*1.2)}let u=p.to?p.to:p;p.ball={...within(at(p,Math.atan2(u.y-p.y,u.x-p.x),72)),life:1.9,from:q,flight:(cast.wait||0)+cast.travel}
    break}
   case 19:hit(1.42);p.history.push(q);if(p.history.length>2)p.history.shift();break
   case 20:hit(1.35);p.history.push(e.kind||e.type);if(p.history.length>2)p.history.shift();p.pot=q;break
   case 21:p.marks=p.marks.filter(t=>t.id!==e.id);p.marks.push({...q,id:e.id});if(p.marks.length>3)p.marks.shift();hit(1.3);break
  }
  this.resolveCast(cast)
  if(cash)T.precision(this,p,e)
  T.cast(this,p,'main',q)
 }
 sub(p,automatic=false){
  let i=p.hero,cap=p.lv>=10,d=this.mult(p)*60*K.power(p,1),e=this.get(p.target),f=(t)=>{t.stun=t.kind?.35:1.65}
  if(!automatic&&(p.lv<2||p.cool[1]>0))return false
  if(!automatic&&!this.ready(p,1))return 'empty'
  let from=p,to=p,art='',since=this.id,points=null,radius=[57,196,98,98,215,104,110,104,112,120,110,174,111,93,118,179,85,135,65,118,178,74][i]
  switch(i){
   case 0:if(!p.trace)return false;from=p.trace.b;to=p.trace.a;art='edge';this.line(p,from,to,d,57,true,false);p.trace=null;break
   case 1:this.blast(p,p,196,d,t=>{this.push(t,p,-98);f(t)});break
   case 2:p.guard=2;this.blast(p,p,98,d*.6);break
   case 3:{let victim=this.get(p.mark)||p.markAt;if(!victim)return false;to=pt(victim);this.blast(p,victim,98,d*(1+p.power/70));p.power=0;p.mark=cap?(this.closest(victim,210,u=>u!==victim)?.id||0):0;p.markAt=null;break}
   case 4:if(!p.power)return false;this.blast(p,p,215,d*p.power/3);p.power=0;break
   case 5:{let zones=this.own(p,'ice');if(!zones.length)return false
    to=pt(zones[0]);radius=zones[0].r;for(let z of zones){
     if(z!==zones[0])this.flight(p,5,p,z,z.r,'ice')
     const frozen=[]
     this.blast(p,z,z.r,d,t=>{f(t);frozen.push(t)})
     if(frozen.filter(t=>t.killed).length>=5)this.unlock(p,'thaw')
     if(p.thaw)this.zone(p,z,'fire',z.r,4,d*.4)
     if(cap&&!z.again)this.zone(p,z,'ice',z.r,4,0,{again:true})
     z.life=0}break}
   case 6:to=C;this.shield=Math.min(35,this.shield+12);this.blast(p,C,110,d*.7);break
   case 7:{let u=this.mob.find(t=>t.rose>0&&t.hp>0);if(!u||p.hp>=p.max)return false;from=pt(u);u.rose=0;p.hp=Math.min(p.max,p.hp+42);this.blast(p,u,104,d);break}
   case 8:{let z=this.own(p,'turret')[0];if(!z)return false;from=pt(z);if(cap)this.zone(p,z,'drone',133,5,z.force);Object.assign(z,pt(p),{age:0});this.blast(p,z,112,d);break}
   case 9:this.zone(p,p,'vine',120,5,d*.36);break
   case 10:{
    if(!p.caught.length)return false
    const v=e||at(p,Math.atan2(p.y-270,p.x-480),145),q=within(at(p,Math.atan2(v.y-p.y,v.x-p.x),Math.min(280,Math.max(80,dist(p,v)))))
    this.mob.forEach(t=>{if(t.held===p.i+1){t.held=0;Object.assign(t,q)}})
    to=q;this.line(p,p,q,d*.75,32,true,false);this.blast(p,q,110,d*(1+p.caught.length*.45));p.wide=cap&&p.caught.length===3;p.caught=[];break}
   case 11:this.blast(p,p,174,d);if(this.t%1<.22||this.t%1>.78){this.zone(p,p,'echo',165,.32,d);if(cap)this.blast(p,C,155,d);this.note('정박 · 이중 파동',p.i)}break
   case 12:p.form=!p.form;W.sync(p,true);p.just=true;this.blast(p,p,111,d*.7);break
   case 13:if(p.trail.length<2&&!p.knot)return false
    from=p.knot||p.trail[0]||p
    points=p.trail.filter((_,j)=>j%3===0).map(pt)
    if(p.knot)points.push(pt(p.knot))
    this.mob.forEach(t=>{if(t.hp>0&&(p.trail.some(q=>near(q,t,64))||p.knot&&near(t,p.knot,93))){f(t);this.strike(p,t,d*1.4,true)}});p.trail=[];p.knot=null;break
   case 14:{let units=this.own(p,'clay');if(!units.length)return false;from=pt(units[0]);units.slice(1,5).forEach(z=>this.flight(p,5,z,p,42,'merge'));units.forEach(z=>z.life=0);this.zone(p,p,'king',235,8,d*(.55+.42*Math.min(3,units.length)+.18*Math.max(0,units.length-3)));break}
   case 15:if(!p.tide)return false;to=p.tide;this.blast(p,p.tide,179,d*(1+p.power*.09),t=>{this.push(t,p.tide,-90);if(cap&&t.tide>0)this.strike(p,t,d)});p.power=0;p.tide=null;break
   case 16:p.puppet=pt(p);this.blast(p,p,85,d*.7);break
   case 17:if(!near(p,C,135))return false;p.guard=2+.2*(p.ranks[1]-1);break
   case 18:if(!p.ball)return false;from=p.ball;p.ball=null;p.cool[0]=Math.min(.85-.15*(p.ranks[1]-1),p.cool[0]);break
   case 19:if(!p.history.length)return false;to=p.history.at(-1);if(cap&&p.history.length>1)this.flight(p,5,to,p.history[0],82,'echo',.16);for(let q of p.history.slice(cap?-2:-1).reverse())this.blast(p,q,118,d*1.3);break
   case 20:if(p.history.length<2)return false
    to=p.pot;radius=p.history[0]===p.history[1]?73:178;this.blast(p,p.pot,p.history[0]===p.history[1]?73:178,d*(p.history[0]===p.history[1]?2.8:1.4))
    if(cap&&!p.reuse)p.reuse=true;else{p.reuse=false;p.history=[]}break
   case 21:{let a=p.marks;if(a.length<2)return false;to=a[0];points=a.map(pt)
    for(let i=1;i<a.length;i++)this.line(p,a[i-1],a[i],d*1.7,45)
    if(a.length===3){this.line(p,a[2],a[0],d,45)
     if(cap){for(let u of this.mob){const t=a.map((v,i)=>{let w=a[(i+1)%3];return (u.x-v.x)*(w.y-v.y)-(u.y-v.y)*(w.x-v.x)})
      if(Math.max(...t)<=0||Math.min(...t)>=0)this.strike(p,u,d*1.5,true)}}}
    p.marks=[];break}
  }
  p.cool[1]=T.abilityCD(p)[1]
  if(!automatic){this.spend(p,1);T.cast(this,p,'sub',p)}
  const cast=this.flight(p,2,from,to,radius,art)
  if(points)cast.points=points
  this.resolveCast(cast,since);return true
 }
 ultimate(p,q){
  if(!p.ranks[3]||p.cool[2]>0||!this.ready(p,3))return
  this.spend(p,3)
  let i=p.hero,a=Math.atan2(q.y-p.y,q.x-p.x),d=this.mult(p)*130*K.power(p,3),c=H[i].color
  p.cool[2]=T.abilityCD(p)[2];T.cast(this,p,'ult',q)
  const fan=i===0||i===3||i===14||i===12&&p.form
  const cast=this.flight(p,4,p,fan?at(p,a,505):i===1?C:q,[38,278,150,38,216,172,163,177,142,172,166,150,150,172,38,186,155,221,110,191,190,150][i],fan?'fan':'')
  if(fan)cast.point=pt(q)
  if(i===16&&p.puppet)cast.points=[pt(p.puppet)]
  const hit=(r=155,amt=1,fn)=>this.blast(p,q,r,d*amt,fn)
  const zone=(type,r,n,amt)=>this.zone(p,q,type,r,n,d*amt)
  if(fan){
   for(let j=-2;j<=2;j++)this.line(p,p,at(p,a+j*.23,505),d*.64,38,true,false)
   if(i===14)for(let j=-1;j<2;j++)this.zone(p,at(q,j*2,46),'clay',145,8,d*.35)
   if(i===3)this.zone(p,q,'echo',168,.45,d)
  }else if(i===1)this.blast(p,C,278,d*1.6,e=>this.push(e,C,185))
  else if(i===2||i===4||i===11||i===12||i===21){hit();zone(['cuts','thunder','pulse','paper','meteor'][[2,4,11,12,21].indexOf(i)],i===4?216:150,4,.43)}
  else if(i===5||i===9||i===13){hit(172,1,t=>{t.root=t.kind?.65:4;if(i===9&&p.lv>=10)t.shred=6});zone(i===5?'ice':'vine',172,6,.25)}
  else if(i===6){hit();zone('sanctum',163,7,.27)}
  else if(i===7){this.mob.filter(t=>t.rose>0&&t.hp>0).slice(0,9).forEach(t=>this.blast(p,t,94,d*.75));hit(177,1.6)}
  else if(i===8){hit();for(let j=0;j<3;j++)this.zone(p,at(q,j*2.1,51),'drone',219,10,d*.38)}
  else if(i===10)hit(166,2.4,t=>this.push(t,q,84))
  else if(i===15){hit();zone('vortex',186,6,.32)}
  else if(i===16){hit();this.line(p,p,q,d,58,true,false);if(p.puppet)this.line(p,p.puppet,q,d,58,true,false)}
  else if(i===17)hit(221,1.6,t=>{t.stun=2.2;T.cancel(this,t)})
  else if(i===18){let u=q;for(let k=0;k<9;k++){let t=this.closest(u,230);if(!t)break;this.flight(p,5,u,t,58,'jump',.12+.061*k,.114);this.strike(p,t,d*.8,true);u=t}p.cool[0]=0}
  else if(i===19){hit(150,.5);zone('delay',191,1.2,3)}
  else if(i===20){hit();zone('fire',190,8,.42)}
  this.resolveCast(cast)
 }

 chaseTarget(p,e,manual=false){
  // A long-range tap arms precisely one cast. Keep a ground route the player chose.
  if(!e||p.death||e.kind==='chase')return
  const keep=manual&&p.to&&!p.pursuit?.move
  p.target=e.id;p.queued=null
  p.pursuit={id:e.id,move:!keep,until:this.t+5}
  this.track(p)
 }
 track(p){
  const a=p.pursuit
  if(!a)return
  const e=this.get(a.id)
  if(!e||p.death||!p.online||this.t>a.until||!T.visible(this,e)){
   if(a.move)p.to=null
   p.pursuit=null;return
  }
  const castRange=range(p)+e.size-3
  const r=Math.min(castRange,e.kind==='fort'&&!e.open?186:e.kind==='wild'&&!e.open?238:castRange)
  if(near(p,e,r)){
   if(a.move)p.to=null
   if(p.cool[0]>0||p.dash)return
   p.pursuit=null;this.action(p.i,['hit',e.id]);if(a.move)this.engage(p,e)
  }else if(a.move){
   const d=dist(p,e),keep=Math.min(r*.78,d)
   p.to=within({x:e.x+(p.x-e.x)*keep/d,y:e.y+(p.y-e.y)*keep/d})
  }
 }
 engage(p,e){
  if(!p.to&&W.profile(p).reach<=110&&e.hp>0&&T.validAuto(e)&&!near(p,e,W.profile(p).reach+e.size)){
   p.closeIn={id:e.id,until:this.t+1.85}
  }
 }
 approach(p){
  const e=this.get(p.closeIn.id),reach=W.profile(p).reach
  if(!e||p.death||p.dash||!p.online||this.t>=p.closeIn.until||!T.visible(this,e)||near(p,e,reach+e.size-6)||T.danger(this,p)){
   if(p.closeIn.moving)p.to=null
   p.closeIn=null;return
  }
  const dest=within(at(e,Math.atan2(p.y-e.y,p.x-e.x),reach*.8))
  if(this.hazards.some(h=>T.inDanger(h,dest))){p.to=null;p.closeIn=null;return}
  p.to=dest;p.closeIn.moving=true
 }
 evasion(p){D.dodge(this,p)}
 linkReward(p){if(this.t-p.lastDodge<=3)D.earn(this,p,2)}
 action(i,a){
  if(this.state!=='play'||!this.P[i]||!Array.isArray(a))return
  let p=this.P[i],[cmd,n,j,v]=a,q={x:clamp(+n||0,15,945),y:clamp(+j||0,17,523)},e=this.get(n)
  const warn=s=>{this.note(s,i);return false}
  if(['go','hit','aim','dash','sub','tech','ult','item','switch'].includes(cmd)&&p.death)return
  if(p.closeIn&&['go','aim','hit','press','dash','switch','relay','repick','sweep'].includes(cmd)){
   if(p.closeIn.moving)p.to=null
   p.closeIn=null
  }
  if(p.pursuit&&['go','aim','hit','dash','switch','relay','repick'].includes(cmd)){
   if(p.pursuit.move)p.to=null
   p.pursuit=null
  }
  if(p.studied<Math.min(18,p.lv))K.sync(p)
  if(cmd==='fog'&&i===this.leader&&[0,1].includes(n)&&!this.drill){
   this.fog=!!n;this.changed=true
   this.note(this.fog?'밤안개 · 본부에서 정찰 가능':'밤안개 해제');return
  }
  if(cmd==='beacon'&&this.fog&&!this.beaconCD&&!this.final){
   this.beacon=6;this.beaconCD=24;T.cue(this,'ping')
   this.note('신호탄 · 6초간 전장 전체 공개');return
  }
  if((cmd==='hit'||cmd==='press')&&e&&!T.visible(this,e))return warn('안개 속으로 사라진 적입니다')
  if(F.commands.includes(cmd))return F.action(this,p,cmd,n,j,v)
  if(cmd==='sweep'&&this.final&&!p.death){
   const target=X.next(this,p);if(!target)return
   X.transit(this,p,target);return this.chaseTarget(p,target)
  }
  if(cmd==='press'&&e&&!p.death){
   if(e.kind==='chase')return this.action(i,['hit',n])
   if(near(p,e,range(p)+e.size)&&T.isOpen(p,e)){this.action(i,['hit',n]);this.engage(p,e);return}
   this.chaseTarget(p,e,true);return
  }
  if(cmd==='learn'||cmd==='manualSkills')return K.choose(this,p,cmd,n,j)
  if(cmd==='tech')return K.cast(this,p,Number.isFinite(n)&&Number.isFinite(j)?q:null)
  if(['forge','wish','wisdom'].includes(cmd))return T.quick(this,p,cmd,n,j)
  if(cmd==='dash')return T.dash(this,p,Number.isFinite(n)&&Number.isFinite(j)?q:null)
  if(cmd==='relay'&&e&&!p.death){if(!X.transit(this,p,e))warn('달문 이동 조건을 확인하세요');return}
  if(cmd==='aim'){
   const pick=Number.isFinite(n)&&Number.isFinite(j)?T.aimTarget(this,p,q):T.quickTarget(this,p)
   if(!pick)return warn('사거리 안의 표적을 조준하세요')
   if(pick.ground)return this.main(p,pick)
   return this.action(i,['hit',pick.id])
  }
  if(cmd==='go'){p.to=q;p.safeRoute=null}
  if(cmd==='hit'&&e){
   if(e.kind==='chase')return warn('처치 불가 · 도망치세요')
   p.target=n;p.queued=null
   if(!T.opening(this,p,e))return
   if(p.cool[0]>0&&p.cool[0]<=.24&&near(p,e,range(p)+e.size)){p.queued={id:n,until:this.t+.3};return}
   if(!near(p,e,range(p)+e.size)){this.effect('ring',p,'#f7d18b',range(p),.65);return warn('사거리 밖 · 가까이서 다시 탭')}
   this.main(p,e)
  }
  if(cmd==='sub'&&!this.sub(p))warn(p.cool[1]>0?'보조기 준비 중':p.lv<2?'레벨 2에 해금':H[p.hero].subdesc)
  if(cmd==='ult')this.ultimate(p,q)
  if(cmd==='switch'&&p.reserve>=0&&p.swap<=0&&!p.dash){
   p.queued=null;p.lastSkill=''
   this.mob.forEach(t=>{if(t.held===p.i+1)t.held=0})
   p.caught=[];let old={};for(let key of Object.keys(fresh(p.hero)).concat(['mark','markAt','trace','puppet','tide','just','knot','pot','ball','wide','reuse']))old[key]=p[key]??null
   let next=p.stored||fresh(p.reserve);for(let k in old)delete p[k]
   p.stored=old;p.reserve=old.hero;Object.assign(p,next);p.swap=1;p.guard=p.swing=p.strokes=0;W.sync(p,true)
   this.note('교대 · '+H[p.hero].name,i)
  }
  if(cmd==='repick'&&this.t<20&&!p.repick&&!p.death&&H[n]&&p.reserve!==n&&p.hero!==n){
   if(p.random&&p.gold<10)return warn('보너스 10골드 필요')
   if(!this.allowSame&&this.P.some(b=>b!==p&&(b.hero===n||b.reserve===n)))return warn('팀원과 다른 영웅을 골라주세요')
   if(p.random)p.gold-=10;p.repick=true;const cd=p.cool,techCD=p.techCD
   Object.assign(p,fresh(n));p.cool=cd;p.techCD=techCD;p.queued=null;p.lastSkill='';p.puppet=null;p.trace=null;p.ball=null;p.guard=p.swing=p.strokes=0;W.sync(p,true)
   this.zones=this.zones.filter(z=>z.i!==p.i)
   this.mob.forEach(t=>{if(t.held===p.i+1)t.held=0})
  }
  if(cmd==='item'){
   if((j??p.item)===7&&p.potion){
    const full=p.potion===2
    if(p.hp>=p.max&&!(full&&(p.cool[0]||p.cool[1]||p.techCD)))return warn('지금은 사용할 필요가 없습니다')
    if(full){p.hp=p.max;p.mp=p.cap;p.cool[0]=p.cool[1]=p.techCD=0;p.elixirCD=35;p.queued=null;this.note('새벽 영약 · 회복과 일반기 초기화',i)}
    else p.hp=Math.min(p.max,p.hp+p.max*.55)
    p.potion=0;p.item=6;this.effect('ring',p,'#7affac',72);return
   }
   if((j??p.item)===6&&T.kit(p,6)&&p.itemCD<=0){
    let target=e||this.get(p.target)
    if(target&&near(p,target,360)){target.weak=4;p.itemCD=20;this.effect('beam',p,'#df95ff',5,.3,target)}else warn('사거리 안의 적을 지정하세요')
   }
  }
  if(cmd==='quickitem'&&((n===6&&T.kit(p,n))||(n===7&&p.potion)))p.item=n
  if(cmd==='revive'&&p.talisman&&p.death>0){p.talisman=0;this.revive(p)}
  if(cmd==='trait'&&p.lv>=6&&!p.trait&&[1,2].includes(n))p.trait=n
  if(cmd==='plan'&&Number.isInteger(n)&&M[n]){p.plan=n;p.bondGoal=-1;p.preferLimit=j===1}
  if(cmd==='bondPlan'&&Number.isInteger(n)&&D.pairs[n]){
   p.bondGoal=n;p.plan=D.pairs[n].types[0];p.preferLimit=false
   this.note(D.pairs[n].name+' 조합 예약',i)
  }
  if(cmd==='treasure'&&(p.choices||this.drill?.n===0)&&[1,2].includes(n)){p.choices=0;p.treasure=n}
  if(cmd==='boost'&&i===this.leader){this.boost=!this.boost;this.changed=true;this.note('다음 공세부터 '+(this.boost?'네 무리 · 적 8명 추가':'두 무리 · 표준 병력'))}
  if(cmd==='tier'&&i===this.leader&&this.t<20&&this.spicy&&Number.isInteger(n)&&n>this.tier&&!this.upgraded){this.tier=T.tier(n);this.upgraded=true;this.note('극한 '+this.tier+'단계 · 새로 등장하는 적부터 적용')}
  if(cmd==='ping'&&['본부 수비','보스 합류','재료 요청','합류할게요','골드 요청','목재 요청'].includes(n)&&!(p.pingAt>this.t)){
   const threat=this.mob.find(v=>v.hp>0&&v.kind&&!v.aux&&v.kind!=='chase'&&v.kind!=='double')
   const dest=n==='본부 수비'?C:n==='보스 합류'?threat||B.active(this)||this.mob.find(v=>v.kind==='captain')||p:p
   this.signal={...pt(dest),text:n,by:i,until:this.t+3}
   if(n==='골드 요청'||n==='목재 요청')p.request={kind:n==='목재 요청'?1:0,until:this.t+12}
   p.pingAt=this.t+2
   this.note(H[p.hero].name+' · '+n);T.cue(this,'ping')
  }
  if(cmd==='book'&&Number.isInteger(n)&&Q[n]&&!this.drill&&!this.endlessAt&&this.t<430&&!this.attempt.includes(n)){
   if(this.booking)return warn('이미 예약된 도전이 있습니다')
   this.booking={by:i,n,seen:this.t}
   this.note(Q[n][0]+' 예약 · 필수 목표 사이에 시작')
   return
  }
  if(cmd==='unbook'&&this.booking?.n===n&&(this.booking.by===i||this.leader===i)){
   this.booking=null;this.note('도전 예약 취소');return
  }
  if(cmd==='challenge')this.challenge(p,n)
  if(cmd==='abandon'&&this.quest?.by===i)this.finishQuest(false)
  if(cmd==='buy'&&Gear[n]){
   const cost=n===7?15:n===8?30:n===9?(p.potion===1?45:60):40
   if(p.gold<cost)return warn('골드 부족')
   if(n<7){
    if(T.kit(p,n))return
    if(p.gear.length<2)p.gear.push(n)
    else if([0,1].includes(j))p.gear[j]=n
    else return warn('교체할 장비를 선택하세요')
    if(n===6)p.item=6
    else if(!T.kit(p,6)&&p.potion)p.item=7
   }else if(n===7&&!p.potion){p.potion=1;p.item=7}
   else if(n===8&&!p.talisman)p.talisman=1
   else if(n===9&&p.potion!==2){
    if(p.elixirCD>0)return warn('새벽 영약을 다시 살 수 있을 때까지 '+Math.ceil(p.elixirCD)+'초')
    if(Number.isFinite(j)&&cost!==j)return warn('영약 가격을 다시 확인하세요')
    p.potion=2;p.item=7
   }
   else return warn('이미 보유 중입니다')
   p.gold-=cost;this.note(Gear[n][0]+' 구입',i)
  }
  if(cmd==='training'&&[-1,0,1,2,3].includes(n)&&!this.drill){
   p.training=n;this.note(n<0?'자동 수련 해제':'다음 공세부터 '+['힘','민첩','지혜','균형'][n]+' 자동 수련',i);return
  }
  if(cmd==='stat'&&[0,1,2].includes(n)){
   let amt=Number(j)||1
   if(amt>1&&this.t>=280&&this.t<300)return warn('쇄도전이 끝나면 일괄 구매 가능')
   if(!Number.isInteger(amt)||amt<1||p.gold<amt*30)return warn('골드 부족')
   p.gold-=amt*30;this.stat(p,n,amt)
  }
  if(cmd==='summon'&&[0,1,2,3].includes(n)){
   if(j==='ticket'&&p.ticket>0){p.ticket--;p.bag[n]++}
   else if(j==='gold'&&p.gold>=30){p.gold-=30;p.bag[n]++}
   else if(j==='roll'&&p.gold>=15){p.gold-=15;if(p.want!==n)p.odds=0;p.want=n
    let r=p.odds===2?n:Math.floor(this.rand()*4);p.bag[r]++;p.odds=r===n?0:p.odds+1;this.note(GDRef.Basics[r]+' 획득',i)
   }else return warn('소환권 또는 골드 부족')
   prepare(p)
  }
  if(cmd==='protect'&&[0,1,2,3].includes(n))p.locks[n]=!p.locks[n]
  if(['send','sell','deploy'].includes(cmd)&&[0,1,2,3].includes(n)&&p.bag[n]>0){
   if(p.locks[n]&&cmd!=='deploy')return warn('재료 잠금을 해제하세요')
   if(cmd==='sell'){let k=clamp(Math.floor(+j)||1,1,p.bag[n]);p.bag[n]-=k;p.gold+=k*8}
   if(cmd==='send'&&Number.isInteger(j)&&this.P[j]?.online&&j!==i){p.bag[n]--;this.P[j].bag[n]++;prepare(this.P[j]);this.note(H[p.hero].name+'의 '+GDRef.Basics[n]+' 전달')}
   if(cmd==='deploy'&&[0,1].includes(j)){if(p.bases[j]?.lock)return warn('출전 중인 동료가 잠겨 있습니다');if(p.bases[j])p.bag[p.bases[j].type]++;p.bases[Math.min(j,p.bases.length)]=pet(n);p.bag[n]--}
  }
  if(cmd==='back')return F.action(this,p,'formation',0)
  if(['lock','follow'].includes(cmd)){
   let u=(n===0?p.bases:n===1?p.pets:p.stash)[j];if(u){if(cmd==='lock')u.lock=!u.lock;else u.def=!u.def}
  }
  if(cmd==='exchange'&&p.stash[n]&&[0,1].includes(j)){
   if(p.pets[j]?.lock)return warn('출전 중인 동료가 잠겨 있습니다')
   let t=p.stash.splice(n,1)[0];if(p.pets[j])p.stash.push(p.pets[j]);p.pets[Math.min(j,p.pets.length)]=t
  }
  if(cmd==='mix'&&Number.isInteger(n)&&M[n]){
   let c=D.cost(p,n,false,typeof v==='string'&&v.startsWith('g.'))
   if(c.g!==j||c.signature!==v)return warn('재료가 변했습니다 · 다시 확인')
   if(p.gold<c.g)return warn('골드 부족')
   if(c.locked)return warn('기본 재료 잠금 중')
   D.consume(p,c)
   prepare(p);let s=pet(n,1);(p.pets.length<2?p.pets:p.stash).push(s)
   p.historyLog.push(M[n][0]);this.note(M[n][0]+(p.pets.includes(s)?' 출전':' 대기'),i)
  }
  if(['up','ascend','limit'].includes(cmd)&&p.pets[n]){
   let u=p.pets[n],m=M[u.type];if(u.lock)return warn('동료 잠금 중')
   if(cmd==='up'&&u.level===1&&[1,2].includes(j)){
    let c=D.cost(p,u.type,true,typeof v==='string'&&v.startsWith('g.'))
    if(c.locked||p.gold<c.g||p.moon<1)return warn('재료 잠금, 월석과 골드를 확인하세요')
    if(c.signature!==v)return warn('재료 재확인 필요')
    D.consume(p,c);p.moon--;u.level=2;u.bonus=j;prepare(p)
    if(this.t<240)D.earn(this,p,1)
   }else if(cmd!=='up'&&u.level===2&&!p.ascended){
    if(p.gold<90||p.moon<2)return warn('월석 2 · 90골드 필요')
    const o=D.mate(p,u.type)
    if(j!=null&&u.type!==j)return warn('승급할 동료가 바뀌었습니다')
    if(cmd==='limit'){if(!p.token)return warn('S 의뢰 증표 필요');p.token--;u.level=4}
    else{
     if(!o)return warn('잠기지 않은 희귀 '+M[m[4]][0]+' 필요')
     if(v!=null&&v!==(o.reserve?'s':'p')+o.index)return warn('동료가 바뀌었습니다 · 재확인 필요')
     o.stack.splice(o.index,1);u.other=m[4];u.level=3
     if(p.pets.length<2&&p.stash.length)p.pets.push(p.stash.shift())
    }
    p.gold-=90;p.moon-=2;p.ascended=true
   }else return
   let label=['','','전설','초월','한정'][u.level]+' '+m[0];p.historyLog.push(label);this.note(label,i);this.effect('ring',p,'#ffd54d',125)
  }
  if(['plan','bondPlan','treasure','exchange','mix','up','ascend','limit'].includes(cmd))D.sync(this,p)
 }
 eligible(p,n){
  return !!(p&&Q[n]&&Number.isInteger(n)&&!p.death&&!this.quest&&!this.attempt.includes(n)&&
   this.t>=Q[n][3]&&this.t<=430.01&&(n!==6||this.kills>=240)&&(n!==7||this.wk>=24))
 }
 missionGap(n){
  const t=this.t,end=t+Q[n][4]
  if(this.quest||this.objective||this.siege<10||this.bountyId)return false
  if(S[this.schedule]&&S[this.schedule][0]<=end)return false
  if(t<180&&end>=160||t<300&&end>=280)return false
  if(B.names.some((v,i)=>i>=this.bountyIndex&&v.start<=end))return false
  return true
 }
 bookingTick(){
  const b=this.booking
  if(!b)return
  const p=this.P[b.by]
  if(this.t>430.01||this.attempt.includes(b.n)||!p.online&&this.t-b.seen>5){
   this.booking=null;this.note(Q[b.n][0]+' 예약 종료 · 도전 횟수 유지');return
  }
  if(!p.online)return
  b.seen=this.t
  if(this.eligible(p,b.n)&&this.missionGap(b.n))this.challenge(p,b.n)
 }
 challenge(p,n){
  if(!this.eligible(p,n))return
  if(this.booking?.n===n)this.booking=null
  let q=Q[n]
  this.attempt.push(n);this.quest={by:p.i,n,end:this.t+q[4]}
  let how=[1,3,1,Math.max(this.P.length,3),1,1,1,2][n],a=this.rand()*TAU
  // The arena stays on the field, so players can still leave to rescue the home base.
  const ring=this.quest.ring=n>=6?{x:480+(Math.cos(a)<0?-204:204),y:270+74*Math.sin(a),r:155}:null
  if(ring)T.banner(this,q[0],'결투 원 안에서 피해 +30% · 바깥은 피해 감소','#ffe496')
  for(let k=0;k<how;k++){
   const model=n===4?p:this.P[k]||p,h=n===4?p.hero:this.P[k]?.hero??(p.hero+k)%22
   const pos=ring?at(ring,k*Math.PI,n===7?64:0):within(at(C,a+k*(n===3?TAU/how:.46),195))
   // A late optional encounter must last long enough for its pattern to be seen.
   // Use the mission clock, never the player's own damage, so upgrades still pay off.
   const delay=Math.max(0,this.t-[20,150,350,390,100,180,85,220][n])
   const clone=n===3||n===4,hp=[630,1550,9400,2700,2160,5440,2710,6600][n]+delay*[16,5,15,6,15,22,34,26][n]
   const power=clone?(1+(model.max-100)*.0016+model.stats[1]*.026)/(n===3?Math.max(1,how/3):1):1
   this.boss('side',pos,hp*power,q[0],{side:true,challenge:n,arena:!!ring,twin:k,cast:1.3+k*.79,
    armor:n===2?3600*this.factor():0,skin:n===7&&k?3:[1,4,0,-1,-1,3,4,1][n],art:n===1&&k===0||n===0?7:n===5?8:-1,
    image:h,cloneDamage:clone?26+Math.min(model.stats[1],10):0})
  }
  this.note(q[0]+' 시작')
 }
 finishQuest(ok){
  let n=this.quest.n;this.quest=null;this.mob.forEach(e=>{if(e.side)e.hp=0})
  this.note(Q[n][0]+(ok?' 성공 · '+Q[n][2]:' 종료'))
  if(!ok)return
  this.reward.push(n)
  for(let p of this.P){
   if(n===0)p.moon++
   if(n===1)p.choices++
   if(n===2){p.oneLife=true;p.ticket++;this.shield=35}
   if(n===3){p.ward=true;p.wardCD=0;p.token++;p.moon++}
   if(n===4||n===6)for(let j=0;j<3;j++)this.stat(p,j)
   if(n===5)this.key=true
   if(n===6)p.ring=1
   if(n===7)p.chain=true
   D.sync(this,p)
  }
 }
 overtime(){
  if(this.state!=='won'||this.P.length>1||this.endlessAt)return
  this.endlessAt=this.t;this.state='play';this.wave=0;this.objective=null;this.final=false;this.reason=''
  X.reset(this);this.timers=[];this.events=[];this.note('무한 수비 시작 · 전투력과 남은 본부 내구 유지')
 }
 scheduleTick(){
  if(this.final)return
  if(this.endlessAt&&this.t-this.endlessAt>=this.wave*20){
   this.wave++;F.wave(this);for(let p of this.P){p.gold+=15;this.draw(p);this.train(p)}
   const count=Math.min(60,24+this.wave*2),start=this.rand()
   for(let i=0;i<count;i++)this.timers.push({at:this.t+2*i/count,n:(start+i/count)%1,tag:i<2})
   if(this.wave%3===0)this.boss('side',at(C,this.rand()*TAU,185),4200+1150*this.wave,'밤의 군주',{side:true,skin:4,challenge:3})
  }
  if(!this.endlessAt&&this.t<600&&this.t>=this.wave*20){
   this.wave++;F.wave(this)
   if(this.wave>1)for(let p of this.P){p.gold+=10;this.draw(p);this.train(p)}
   const center=this.rand(),amount=(this.wave===24?46:Math.floor(9+this.wave*.58))+(this.boost?8:0)
   const packs=this.boost?4:2
   this.frontCount=packs
   for(let j=0;j<amount;j++)this.timers.push({at:this.t+(this.wave>1?1.2:0)+2*j/amount,tag:j<packs,n:(center+(j%packs)/packs+this.rand()*.18)%1})
   for(let k=0;k<packs;k++)this.effect('alert',this.edge((center+k/packs+.09)%1),'#ff9773',68,1.6)
   if(this.wave===9){this.boss('chase',{x:130,y:110},1,'추격자');this.note('생존전 · 20초 동안 추격자 회피')}
   if(this.wave===10){this.mob.forEach(e=>{if(e.kind==='chase')e.hp=0});for(let p of this.P)if(!p.missed){p.gold+=30;this.note('생존 성공 · 30골드',p.i)}}
   if(this.wave===15){this.bonus=0;this.note('쇄도전 · 처치당 추가 1골드')}
   if(this.wave===24)T.rally(this)
  }
  while(this.timers.length&&this.timers[0].at<=this.t){let t=this.timers.shift(),e=this.grunt(this.type(),t.n);e.tag=t.tag;e.coin=!this.endlessAt&&this.wave===15}
  if(this.endlessAt)return
  if(!this.drill&&this.gates===4&&this.schedule===S.length-1&&!this.objective)X.open(this)
  let s=S[this.schedule]
  if(s&&this.t>=s[0]&&!this.objective){
   this.schedule++;this.objective={end:s[1],type:s[2]}
   let k=s[2],a=this.rand()*TAU
   let loc={x:480+Math.cos(a)*285,y:270+Math.sin(a)*174}
   if(k==='gate1'){loc={x:480+Math.cos(a)*190,y:270+Math.sin(a)*120}}
   if(loc.y<155&&Math.abs(loc.x-480)<110)loc.x=loc.x<480?335:625
   if(k==='call')X.start(this)
   else{
    const mirror={x:960-loc.x,y:540-loc.y}
    if(k==='gate3')loc=T.site(loc,'mirror')
    let creature=this.boss(k,loc,k==='seal'?[235,680,1320][this.seals]:[790,1490,2600,3560][this.gates])
    if(k==='seal')this.sealAlive=true
    if(k==='gate3')this.boss('double',T.site(mirror,'mirror'),creature.max,N[k])
   }
  }
  X.advance(this)
 }
 type(){
  let k=this.rand(),heavy=(this.t>120?.12:.03)+(this.spicy?.04+.009*Math.min(9,this.tier)+.035*Math.max(0,Math.log10((this.tier+1)/10)):0)+.02*(this.P.length-1);return k<heavy?2:k<heavy+(this.t>60?.21:.12)?1:0
 }

runZone(z,dt){
  let p=this.P[z.i];z.life-=dt;z.interval-=dt
  if(z.boost>0)z.boost-=dt
  if(z.life<=0){
   if(z.type==='delay'){
    const burst=this.flight(p,5,z,z,z.r,'detonate',0,.025)
    burst.hero=z.hero??p.hero;burst.d=burst.life=.48;burst.color=z.color
    this.blast(p,z,z.r,z.force)
   }
   if(z.type==='sanctum'&&p.lv>=10)this.shield=Math.min(35,this.shield+12)
   if(z.type==='king'&&p.lv>=10)for(let j=0;j<2;j++)this.zone(p,at(z,j*3,38),'clay',140,5,z.force*.4)
   return
  }
  if(z.interval>0||z.type==='delay')return
  z.interval=z.type==='cuts'?.25:z.type==='clay'?.88:z.type==='king'?.61:.54
  if(['turret','clay','king','drone'].includes(z.type)){
   let b=this.get(z.target);if(!b||!near(z,b,z.r))b=this.closest(z,z.r,T.validAuto)
   if(b){
    const clay=z.type==='king'||z.type==='clay',f=this.flight(p,5,z,b,27,'summon',0,.12)
    f.hero=clay?14:8;f.color=z.color
    z.facing=Math.round(Math.atan2(b.y-z.y,b.x-z.x)*4/Math.PI)-(clay?0:1)
    this.strike(p,b,z.force*(clay?1:1+p.stats[2]*.06),false,true,clay?'normal':'pierce')
   }
   if(z.type==='turret'){z.age+=.4;z.interval=(.45-Math.min(.22,z.age*.015))*(z.boost>0?.5:1);z.force=18*this.mult(p)*K.power(p,0)}
   return
  }
  if(z.type==='sanctum')for(let a of this.P)if(!a.death&&near(z,a,z.r))a.hp=Math.min(a.max,a.hp+6)
  let charged=false
  this.area(z,z.r,t=>{
   if(z.type==='acid')t.shred=Math.max(t.shred||0,1.5)
   if(z.type==='battery'&&p.hero===4&&!charged){p.power=Math.min(10,p.power+1);charged=true}
   if(['ice','vine','vortex'].includes(z.type))t.slow=Math.max(t.slow,1.5)
   if(z.type==='vortex')this.push(t,z,-40)
   if(z.force)this.strike(p,t,z.force,false,z.type==='afterglow'?false:H[p.hero].physical)
  })
  if(z.force){
   const pulse=this.flight(p,5,z,z,z.r,'field',0,.09)
   pulse.hero=z.hero??p.hero;pulse.color=z.color;pulse.zone=z.type
  }
 }
 petTick(p,b,dt){
  b.atk-=dt;if(b.atk>0)return
  let home=(p.death||!p.online||b.def),loc=F.anchor(p,b),e=home?null:this.get(p.target)
  if(!e||!near(loc,e,270)||!T.validAuto(e))e=this.closest(loc,home?182:270,T.validAuto)
  if(!e)return
  let d=(p.relic===5?1.38:1)*(b.level?17:8)*(1+(T.rank(p)-1)*.31)*(b.level===4?3:b.level===3?2.35:b.level===2?1.7:1)*(b.bonus===1?1.3:1)*(1+.045*(p.stats[1]+p.stats[2]))
  if(!home&&p.treasure===2&&b.last!==e.id)d*=1.7;b.last=e.id
  b.atk=(b.level?.79:1.05)*(b.type===1&&!b.level?.68:1)*(b.bonus===2?.74:1)
  const f=this.flight(p,5,loc,e,22,'pet',0,.114)
  f.hero=[6,1,5,14,4,3][b.type];f.color=H[f.hero].color
     const act=(type)=>{
   if(b.level&&e.hp>0)D.onPet(this,p,type,e,d)
   if(type===0)this.area(e,b.level?76:45,t=>{
    if(b.level&&D.active(p,0)&&t.slow>0&&!t.ignited){
     t.ignited=true;p.procCount++;this.effect('ring',t,'#9deaff',50)
     this.area(t,50,v=>this.strike(p,v,d*.52,false,false))
    }
    this.strike(p,t,d,false,false,'magic')
   })
   else if(type===1){if(b.level)e.shred=Math.max(e.shred||0,3);this.strike(p,e,d,false,true,'normal')}
   else if(type===2)this.area(e,b.level?97:31,t=>{t.slow=Math.max(t.slow,b.level?2:.85);this.strike(p,t,d*.78,false,false,'pierce')})
   else if(type===3){if(!e.kind)e.stun=Math.max(e.stun,b.level?.48:.22);this.strike(p,e,d,false,true,'siege')}
   else if(type===4){e.weak=Math.max(e.weak||0,2);this.strike(p,e,d*1.6,false,false,'magic')}
   else if(type===5){this.strike(p,e,d*(e.hp<e.max*.33?3:1.85),false,true,'chaos')}
  }
  if(b.level===4)D.limit(this,p,b,e,d)
  // Combine setup before finishing damage when both roles share one attack.
  if(b.other>=0&&[0,5].includes(b.type)){act(b.other);act(b.type)}
  else {act(b.type);if(b.other>=0)act(b.other)}
 }
 runPlayer(p,dt){
  let lv=1+T.xp.filter(x=>p.xp>=x).length
  if(p.studied<Math.min(18,p.lv))K.sync(p)
  if(lv>p.lv){p.lv=lv;W.sync(p);K.sync(p);p.hp=Math.min(p.max,p.hp+16);this.effect('ring',p,'#ffde83',78)
   if([2,3,6,10].includes(lv))this.note({2:'초상 탭 · 보조기',3:'전술기 해금 · '+K.moves[p.hero].name,6:'궁극기 해금 · 달 문양을 끌어 사용',10:'고유 기술 진화 · '+H[p.hero].cap}[lv],p.i)
   if(lv===20){T.banner(this,'최고 레벨 · '+T.arts[p.hero][0],'주력기와 함께 자동 발동',H[p.hero].color,p.i,3);T.cue(this,'art',p)}
  }
  W.ensure(p)
  for(let b of p.bases)this.petTick(p,b,dt)
  for(let b of p.pets)this.petTick(p,b,dt)
  for(let k=0;k<3;k++){p.cool[k]=Math.max(0,p.cool[k]-dt);if(p.stored)p.stored.cool[k]=Math.max(0,p.stored.cool[k]-dt)}
  if(p.techCD>0)p.techCD=Math.max(0,p.techCD-dt)
  if(p.stored?.techCD>0)p.stored.techCD=Math.max(0,p.stored.techCD-dt)
  for(let k of ['auto','guard','swap','inv','relay','itemCD','elixirCD','anim','slow','flinch','swing','struck'])p[k]=Math.max(0,p[k]-dt)
  if(p.wardCD>0){
   p.wardCD=Math.max(0,p.wardCD-dt)
   if(!p.wardCD)p.ward=true
  }
  T.playerTick(this,p,dt)
  if(p.pursuit)this.track(p)
  if(p.closeIn)this.approach(p)
  if(p.caught.length&&(p.spit-=dt)<=0)this.sub(p,true)
  if(p.death>0){p.death-=dt;if(p.death<=0)this.revive(p);return}
  if(!p.online)p.to=near(p,C,58)?null:pt(C)
  const atBase=near(p,C,115)
  W.gain(p,dt*(p.build.recover+(atBase?3:0)))
  p.hp=Math.min(p.max,p.hp+dt*(p.build.regen+(atBase?(T.kit(p,2)?12:2.4)+1.5*this.keep.levels[0]:0)))
  if(p.to&&!p.dash){
   p.face=p.to.x<p.x?-1:1
   if(!p.swing&&!p.anim)p.yaw=Math.atan2(p.to.y-p.y,p.to.x-p.x)
   const x=p.x,y=p.y
   let k=step(p,p.to,dt*155*(T.kit(p,3)?1.3:1)*(p.slow>0?.65:1)*(p.haste>0?1.5:p.relic===5&&!near(p,C,170)?1.27:1))
   if(p.safeRoute&&this.hazards.some(h=>p.safeRoute.includes(h.id)&&T.inDanger(h,p))){
    p.x=x;p.y=y;k=0
   }
   p.walk+=k
   if(p.hero===3)p.power=Math.min(240,p.power+k)
   if(p.hero===13&&(!p.trail.length||!near(p,p.trail.at(-1),22))){
    if(p.lv>=10&&p.trail.slice(0,-4).some(u=>near(p,u,19)))this.zone(p,p,'vine',74,4,45)
    p.trail.push(pt(p));if(p.trail.length>24)p.trail.shift()
   }
   if(k>0&&near(p,p.to,1)){Object.assign(p,p.to);p.to=null}
  }
  if(p.ball){p.ball.life-=dt;if(p.ball.life<=1.9-(p.ball.flight||0)-.29&&near(p,p.ball,40)){p.cool[0]=0;p.streak++;p.ball=null;this.effect('ring',p,'#ffefba',64)}
   else if(p.ball.life<=0){p.streak=0;p.ball=null}}
  if(p.auto>0)return
  let e=this.get(p.target),r=W.profile(p).reach
  if(!e||!near(p,e,r+e.size)||!T.visible(this,e)||e.kind==='chase'||!T.validAuto(e)){
   const inReach=u=>T.visible(this,u)&&near(p,u,r+u.size)
   e=this.closest(p,r+55,u=>u.kind!=='double'&&(!u.kind||u.open||u.side||u.kind==='captain'||u.kind==='call'||u.kind==='ward')&&inReach(u))||this.closest(p,r+55,u=>T.validAuto(u)&&inReach(u))
  }
  if(!e)return
  if(!p.to)p.face=e.x<p.x?-1:1
  this.release(p,e)
 }
 runBoss(e,dt){
  if(X.guardian(e))return X.guardianTick(this,e,dt)
  if(e.kind==='bounty')return B.defend(this,e,dt)
  if(e.aux)return T.support(this,e,dt)
  if(['seal','heart','double'].includes(e.kind))return
  let p=null,best=Infinity
  for(let u of this.P)if(!u.death&&ds(u,e)<best){p=u;best=ds(u,e)}
  if(!p)return
  let k=e.kind
  if(e.challenge===0&&!e.warn){let a=Math.atan2(e.y-270,e.x-480)+dt*.62;Object.assign(e,at(C,a,210))}
  if(k==='chase'){step(e,p,dt*(this.easy?80:114));if(near(p,e,41)&&e.cast<=0){this.hurt(p,30,false);e.cast=.73}e.cast-=dt;return}
  if(e.stun>0)return
  if(k==='call'){this.callIn-=dt;if(this.callIn<=0){this.grunt(1);this.grunt(1);this.callIn=2.7}}
  if(k==='gate3'){
   const m=this.mob.find(u=>u.kind==='double'&&u.hp>0)
   if(m&&e.cast<=.3&&!e.warn&&!e.exchanged&&!e.open){const tmp=pt(m);Object.assign(m,pt(e));Object.assign(e,tmp);e.exchanged=true}
  }
  if((e.challenge===4||e.challenge===3)){
   step(e,p,dt*73);e.cast-=dt
   if(e.cast<=0&&near(e,p,50)){this.hurt(p,e.cloneDamage||28,false,'hero');e.cast=.85}return
  }
  if(e.challenge===7){
   e.heal=(e.heal??1.5)-dt
   if(e.heal<=0){e.heal+=3;let friend=this.mob.find(b=>b!==e&&b.challenge===7&&b.hp>0)
    if(friend&&friend.hp<friend.max){friend.hp=Math.min(friend.max,friend.hp+friend.max*.065);this.effect('beam',e,'#66ffae',6,.38,friend);this.effect('title',friend,'#87ffc1',15,.62,null,'쌍장 회복')}
   }
  }
  e.cast-=dt;e.window=Math.max(0,(e.window||0)-dt)
  if(!e.warn&&e.cast<=0){T.bossAttack(this,e,p);e.exchanged=false}
  if(!e.arena&&!e.warn&&k!=='gate1'&&!e.window&&k!=='gate3'&&k!=='gate4'&&!near(e,C,50))step(e,C,dt*e.speed*(e.slow>0?.5:1))
  if(near(e,C,53)&&!e.side){e.siege=(e.siege||0)-dt;if(e.siege<=0){this.hurtBase(3);e.siege=1.5}}
 }
 end(why){this.state=why?'lost':'won';this.reason=why||'어둠의 근원을 파괴했습니다'}
 tick(dt){
  if(this.state!=='play')return
  this.t+=dt
  if(Math.abs(this.t-Math.round(this.t))<1e-7)this.t=Math.round(this.t)
  for(let f of this.fx)f.life-=dt
  this.fx=this.fx.filter(f=>f.life>0)
  if(this.shots.length)this.advanceShots()
  this.scheduleTick()
  B.tick(this)
  if(this.booking)this.bookingTick()
  T.world(this,dt);F.tick(this,dt)
  this.spawnIn-=dt
  if(!this.final&&this.spawnIn<=0){
   let rate=this.endlessAt?Math.min(24,6+this.wave*.7):(this.t<90?2.5:this.t<180?3.1:this.t<420?4.1:5.5)*(this.wave===15?1.8:1)
   this.spawnIn+=1/(rate*(this.easy?.7:1)*(this.spicy?1.16:1))
   this.grunt(this.type()).coin=!this.endlessAt&&this.wave===15
  }
  for(let p of this.P)this.runPlayer(p,dt)
  for(let z of this.zones)this.runZone(z,dt)
  this.zones=this.zones.filter(z=>z.life>0)
  let live=0
  const screen=this.P.some(p=>W.profile(p).hold&&!p.death)
  if(screen){
   for(const p of this.P)p.blocksHeld=0
   for(const e of this.mob)if(e.hp>0&&e.wall!=null&&!W.holding(this,e))delete e.wall
  }
  for(let e of this.mob){
   if(e.hp<=0)continue
   for(let k of ['flash','slow','stun','root','rose','weak','shred','tide'])if(e[k]>0)e[k]=Math.max(0,e[k]-dt)
   if(e.kind){this.runBoss(e,dt);continue}
   live++
   if(e.held||e.stun>0||e.root>0)continue
   let speed=e.speed*(e.slow>0?.54:1)
   if(near(e,C,140)&&this.P.some(p=>p.treasure===1))speed*=.82
   let distract=this.P.find(p=>p.hero===1&&p.guard>0&&near(e,p,180))
   const block=screen&&!distract&&(e.wall!=null?this.P[e.wall]:W.screen(this,e))
   if(!block||!near(e,block,29))step(e,block||distract||C,dt*speed)
   e.cool=(e.cool||0)-dt
   if(e.cool<=0){
    const victim=block&&near(e,block,31)?block:this.P.find(p=>!p.death&&near(e,p,23))
    if(victim){e.lunge=Math.atan2(victim.y-e.y,victim.x-e.x);this.hurt(victim,e.type===2?8:3,false,e.type===1?'pierce':e.type===2?'siege':'normal');e.cool=1.65}
   }
   if(block)continue
   if(near(e,C,40)){
    // When the core has fallen, every survivor stands and attacks the base
    // until a defender deals with it. Reaching the gate is not a free kill.
    if(this.final){
     e.sack=(e.sack||0)-dt
     if(e.sack>0)continue
     e.sack=1.9
    }
    let u=this.P.find(p=>p.hero===17&&p.guard>0&&!p.death&&near(p,C,135))
    if(u){if(u.lv<10||u.power>0)this.hurt(u,6,false);u.power=Math.min(14,u.power+2)}
    else this.hurtBase(e.type===2?3:1)
    if(!this.final){e.hp=0;live--}
   }
  }
  this.mob=this.mob.filter(e=>e.hp>0)
  this.live=live
  if(live>=70&&this.drill?.n!==0)this.siege=Math.max(0,this.siege-dt)
  if(live<55)this.siege=Math.min(10,this.siege+dt*2)
  if(this.firstDanger===null&&(this.hp<this.max||this.siege<10||this.P.some(v=>v.death)))this.firstDanger=this.t
  if(this.quest){if(!this.mob.some(e=>e.side))this.finishQuest(true);else if(this.t>=this.quest.end)this.finishQuest(false)}
  let obj=this.objective
  if(obj&&obj.type!=='call'&&!this.mob.some(e=>e.kind===obj.type))this.objective=null
  if(this.hp<=0)this.end('달등 본부 파괴')
  else if(this.siege<=0)this.end('포위 한계 초과')
  else if(this.drill?.n>=6&&this.drill.n<=8&&this.bountyLog.length){
   const won=this.bountyWins.length>0
   this.end(won?'':'중간 보스 퇴각');if(won)this.reason='중간 보스 격파'
  }
  else if(X.cleared(this)){this.end('');this.reason='근원 파괴 · 전장 수복 완료'}
  else if(this.drill&&(!this.drill.n&&this.t>=this.drill.until||this.drill.n>0&&this.drill.n<5&&this.gates===this.drill.n)){
   this.end('');this.reason=this.drill.n?'약점 공략 성공':'기술 연습 완료'
  }
  else if(this.t>=600&&!this.endlessAt)this.end(this.final?'잔당 소탕 시간 초과':'반격 시간 초과')
  else if(this.objective&&this.t>=obj.end)this.end(N[obj.type]+' 시간 초과')
 }
}
Match.cost=D.cost;Match.next=D.next;Match.range=range;Match.combat=W;Match.reach=p=>W.profile(p).reach
// Short opt-in practice segments use the real attacks and combat loop without writing records.
Match.drills=[
 ['기술 체험','Lv.20에서 세 지휘관과 싸우며 연계와 회피를 익힙니다.',399,60,20],
 ['철갑 수문장','금빛 별 쪽으로 돌아가 등을 공격하세요.',120,30,7],
 ['돌진 수문장','돌진선에서 빠져나온 뒤 적을 탭하세요.',240,30,12],
 ['환영 수문장','발밑에 검은 그림자가 있는 쪽을 탭하세요.',360,30,17],
 ['빙벽 수문장','본부에 공격이 예고될 때 금빛 약점을 여세요.',480,30,20],
 ['최후 반격','지휘부와 근원을 격파하고 남은 적을 소탕하세요.',510,90,20],
 ...B.names.map(v=>[v.name,v.hint+' · 회피하면 약점이 드러납니다.',v.start,v.seconds,v.level]),
 ['월식문 돌파','두 문을 열고 지휘부를 격파한 뒤 마지막 적까지 처리하세요.',486,114,20]
]
Match.practice=function(v,n=0){
 const m=new Match([v],{mode:'정규'}),p=m.P[0],entry=Match.drills[n]
 const [title,desc,t,limit,level]=entry
 m.drill={n,start:t,until:t+limit,title,desc}
 m.t=t;m.mode='연습';m.wave=Math.floor(t/20)+1
 m.timers=[];m.fx=[];m.shots=[];m.events=[]
 m.schedule=n&&n<6?[0,1,3,5,6,7][n]:S.length;m.seals=Math.min(3,Math.max(0,n));m.gates=Math.max(0,Math.min(4,n-1))
 if(n>=6&&n<=8){m.bountyIndex=n-6;m.seals=[0,2,3][n-6];m.gates=[0,2,3][n-6];m.bonus=0}
 p.timber=12;p.lv=level;K.sync(p);p.xp=T.xp[level-2];p.gold=n?360:1200;p.token=1;p.moon=6;p.ticket=5;p.bag=[4,4,4,4]
 const stats=n>=6&&n<=8?[0,9,15][n-6]:n===5||n===9?9:Math.floor(level*.27)
 for(const j of [0,1,2])m.stat(p,j,stats)
 // Show the selected movement and equipment build in timed boss practice.
 if(n&&n!==6)m.action(0,['forge',p.wish,T.recipe(p,p.wish).cost])
 m.banner=null;m.sparks=[];m.fx=[]
 if(n===0){
  p.choices=1
  m.mob=[]
  for(let k=0;k<35;k++)m.grunt(k%3,(k+m.rand())/35,.51+m.rand()*.5)
 }else{
  m.mob=[];for(let k=0;k<16;k++)m.grunt(0,k/16,.64+m.rand()*.36)
 }
 if(n===5||n===9){
  // Standalone end-game drills start with a mid-run formation. These towers
  // belong to the same team as the player and use the normal defence code.
  m.posts=[304,656].map((x,i)=>({id:-(i+1),x,y:338,by:0,captured:true,shot:0}))
  m.captures=2;m.keep.levels[1]=2
  const partner=pet(p.plan,2);partner.bonus=2;p.pets.push(partner)
  m.drill.loadout='2단계 탑 2곳 · 전설 '+M[p.plan][0]
 }
 if(n===9)X.open(m)
 m.tick(0)
 return m
}
return Match
})()
if(typeof module!=='undefined')module.exports=Battle
