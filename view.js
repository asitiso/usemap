'use strict';
const Art=(()=>{
 const root='art/mobile/',sources=['core-field','east-field','west-field','enemy','friends','raids','duskgarden','strongholds','bounties','expedition','trophies','forms']
 const url=f=>window.mobileArt?.[f]||root+f+'.webp'
 const images=sources.map(f=>{const im=new Image();im.src=url(f);return im})
 const dims=[[1774,887],[1536,1024],[1536,1024]],original=['roster','east-six','west-six']
 function portrait(id,palette=0){
  let [n,x,y,r,b]=Portraits[id],w=r-x,h=b-y,s=Math.max(w,h),[W,H]=dims[n]
  let clip=id===6?'clip-path:polygon(0 0,100% 0,100% 80%,90% 86%,90% 100%,0 100%);':id===7?'clip-path:polygon(9% 0,100% 0,100% 100%,0 100%,0 87%,9% 80%);':''
  return '<span class="portrait" style="filter:'+tones[palette]+'"><i style="'+clip+'width:'+w*100/s+'%;height:'+h*100/s+'%;left:'+(1-w/s)*50+'%;top:'+(1-h/s)*50+'%;background-image:url('+url(original[n])+');background-size:'+W*100/w+'% '+H*100/h+'%;background-position:'+x*100/(W-w)+'% '+y*100/(H-h)+'%"></i></span>'
 }
 function frame(id){return id<10?[0,id,5]:id<16?[1,id-10,3]:[2,id-16,3]}
 function sprite(id,pet=false){
  let [n,k,c]=pet?[4,id,5]:frame(id)
  return '<i class="sprite" style="background-image:url('+url(sources[n])+');background-size:'+c*100+'% 200%;background-position:'+(k%c)*100/(c-1)+'% '+Math.floor(k/c)*100+'%"></i>'
 }
 function emblem(index,sheet=8){
  return '<i class="sprite" style="background-image:url('+url(sources[sheet])+');background-size:300% 300%;background-position:'+index%3*50+'% '+Math.floor(index/3)*50+'%"></i>'
 }
 function partner(i,rank=1){return i===5||rank>=3?emblem(3+i):sprite(i+5,true)}
 const tones=['none','hue-rotate(88deg) saturate(1.2)','sepia(.9) saturate(1.6)']
 return {images,frame,portrait,sprite,tones,emblem,partner}
})()
const Painter=(()=>{
const canvas=document.getElementById('arena'),ctx=canvas.getContext('2d',{alpha:false})
const pi=Math.PI,tau=pi*2,hq={x:480,y:270}
let w=0,h=0,sc=1,quality=true,still=false,packed=false,manualLow=false
// Cache the fixed battlefield and all eight facing/shape variants at render resolution.
// The CSS and the 960 x 540 input system stay independent of the backing store.
let floor=null,stamps=[]
function resize(low=false){
 manualLow=!!low
 still=typeof prefs!=='undefined'&&prefs.motion===false||window.matchMedia('(prefers-reduced-motion: reduce)').matches
 let a=canvas.offsetWidth,b=canvas.offsetHeight
 if(a<10||b<10)return
 const limit=low?1050:packed?1120:1900
 let d=Math.min(devicePixelRatio||1,low||packed?1.25:2,limit/a)
 quality=!low
 const nw=Math.round(d*a),nh=Math.round(d*b)
 if(w===nw&&h===nh)return
 w=canvas.width=nw;h=canvas.height=nh;sc=Math.min(1.2,Math.max(.77,960*h/(w*540)))
 floor=null;stamps=[]
}
function circle(p,r,col,fill=null,l=2,arc=tau){
 if(!p||!(r>0))return
 ctx.beginPath();ctx.ellipse(p.x,p.y,r*sc,r,0,-pi/2,-pi/2+arc)
 if(fill){ctx.fillStyle=fill;ctx.fill()}if(col){ctx.strokeStyle=col;ctx.lineWidth=l;ctx.stroke()}
}
function line(a,b,c,l=2){if(!b)return;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineWidth=l;ctx.strokeStyle=c;ctx.stroke()}
function label(s,x,y,c='#ffffff',size=13){
 ctx.font='bold '+size+'px system-ui, sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#091729de';ctx.strokeText(s,x,y);ctx.fillStyle=c;ctx.fillText(s,x,y)
}
function shadow(x,y,size){
 ctx.beginPath();ctx.ellipse(x,y+size*.34,size*.32*sc,size*.109,0,0,tau);ctx.fillStyle='#0815256e';ctx.fill()
}
function ground(){
 const bg=Art.images[6]
 ctx.setTransform(1,0,0,1,0,0)
 if(!floor&&bg.naturalWidth){
  floor=document.createElement('canvas');floor.width=w;floor.height=h
  const b=floor.getContext('2d',{alpha:false})
  // Only the cached ground receives a light dusk tint. Heroes, enemies and
  // telegraphs keep their own contrast and need no per-frame color filter.
  b.drawImage(bg,0,0,w,h);b.fillStyle='#0316290c';b.fillRect(0,0,w,h)
 }
 if(floor)ctx.drawImage(floor,0,0)
 else{ctx.fillStyle='#31475e';ctx.fillRect(0,0,w,h)}
 ctx.setTransform(w/960,0,0,h/540,0,0)
}
function stampEnemy(i,x,y,size,flip){
 const key=i+(flip?4:0)
 let stamp=stamps[key]
 if(!stamp){
  const a=Art.images[3],side=a.naturalWidth/3
  if(!side)return
  stamp=stamps[key]=document.createElement('canvas')
  stamp.width=Math.max(1,Math.round(size*sc*w/960));stamp.height=Math.max(1,Math.round(size*h/540))
  const b=stamp.getContext('2d')
  if(flip)b.setTransform(-1,0,0,1,stamp.width,0)
  b.drawImage(a,i%3*side,Math.floor(i/3)*side,side,side,0,0,stamp.width,stamp.height)
 }
 ctx.setTransform(1,0,0,1,0,0)
 ctx.drawImage(stamp,Math.round(x*w/960-stamp.width*.5),Math.round(y*h/540-stamp.height*.5))
 ctx.setTransform(w/960,0,0,h/540,0,0)
}
function draw(n,i,cols,x,y,size,flip=false){
 let a=Art.images[n];if(!a.naturalWidth)return
 let side=a.naturalWidth/cols,sw=size*sc
 if(flip){ctx.save();ctx.translate(x,0);ctx.scale(-1,1);x=0}
 ctx.drawImage(a,i%cols*side,Math.floor(i/cols)*side,side,side,x-sw/2,y-size/2,sw,size)
 if(flip)ctx.restore()
}
function hero(id,x,y,size,f=false){draw(...Art.frame(id),x,y,size,f)}
function bar(p,frac,c,size,d){let x=p.x-size/2,y=p.y-d
 ctx.fillStyle='#081622dc';ctx.fillRect(x-1,y-1,size+2,6);ctx.fillStyle=c;ctx.fillRect(x,y,size*Math.max(0,frac),4)}
function star(p,r,col){ctx.beginPath();for(let i=0;i<8;i++){let a=i*pi*.25,x=i%2?r*.34:r;ctx.lineTo(p.x+Math.cos(a)*x,p.y+Math.sin(a)*x)}ctx.closePath();ctx.fillStyle=col;ctx.fill()}

// Combat radii are measured in battlefield coordinates. Do not apply sprite aspect correction here.
function reach(v,r,edge,fill=null,width=2){
 if(!v||r<=0)return
 ctx.beginPath();ctx.arc(v.x,v.y,r,0,tau)
 if(fill){ctx.fillStyle=fill;ctx.fill()}
 if(edge){ctx.lineWidth=width;ctx.strokeStyle=edge;ctx.stroke()}
}
function warn(h,p){
 const t=Math.min(1,Math.max(0,1-h.life/h.wind)),unsafe=Tactics.inDanger(h,p)
 const c=unsafe?'#ff765e':'#ffc486',fill=unsafe?'#da283c60':'#d5523938'
 const q=h.end
 ctx.save()
 if(h.kind==='rush'||h.kind==='line'){
  const angle=Math.atan2(q.y-h.y,q.x-h.x)
  ctx.beginPath();ctx.arc(h.x,h.y,h.r,angle+pi/2,angle+1.5*pi)
  ctx.arc(q.x,q.y,h.r,angle-pi/2,angle+pi/2);ctx.closePath()
  ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=2;ctx.stroke()
  const tip={x:h.x+t*(q.x-h.x),y:h.y+t*(q.y-h.y)}
  ctx.lineCap='round';line(h,tip,'#f93c4c43',h.r*1.85)
  ctx.setLineDash([9,8]);line(h,q,c,2);ctx.setLineDash([])
  for(let dir of [-1,1])line(tip,{x:tip.x-20*Math.cos(angle+.72*dir),y:tip.y-20*Math.sin(angle+.72*dir)},'#fff4d1',3)
 }else{
  ctx.beginPath();ctx.arc(q.x,q.y,h.r,0,tau)
  if(h.inner){ctx.moveTo(q.x+h.inner,q.y);ctx.arc(q.x,q.y,h.inner,0,tau)}
  ctx.fillStyle=fill;ctx.fill('evenodd')
  reach(q,h.r,c)
  const edge=h.r-((h.r-(h.inner||4))*t)
  reach(q,edge,'#ffe2a4',null,2.25)
  if(h.inner)reach(q,h.inner,'#8deecd','#42c8a716')
  else{line({x:q.x-7,y:q.y},{x:q.x+7,y:q.y},c);line({x:q.x,y:q.y-7},{x:q.x,y:q.y+7},c)}
 }
 if(unsafe){
  const y=Math.max(74,Math.min(466,p.y+62))
  label((h.inner?'고리 피하기 ':h.kind==='rush'?'돌진 ':'회피 ')+h.life.toFixed(1),p.x,y,'#ffb9a1',15)
 }
 ctx.restore()
}
function duel(m,p){
 const a=m.quest.ring,inside=Math.hypot(p.x-a.x,p.y-a.y)<a.r
 const tint=inside?'#7fffd8':'#ffe0a3'
 reach(a,a.r,tint+'c6',inside?'#20997625':'#dd862423',2.8)
 ctx.setLineDash([4,13]);reach(a,a.r-8,tint+'96',null,1.6);ctx.setLineDash([])
 for(let i=0;i<8;i++){
  const r=tau*i/8
  star({x:a.x+a.r*Math.cos(r),y:a.y+a.r*Math.sin(r)},i%2?5:9,tint)
 }
 const actors=m.mob.filter(e=>e.arena&&e.hp>0)
 if(actors.length===2){
  const [l,r]=actors
  ctx.setLineDash([9,6]);line(l,r,'#68ffbfaa',3);ctx.setLineDash([])
  label('회복 '+Math.ceil(l.heal||1.5),a.x,a.y-14,'#b1ffdb',13)
 }
 label(inside?'결투 피해 +30%':'원 안으로',a.x,a.y+a.r-28,tint,16)
}
function front(m,p,rich){
 if(!m.front.length)return
 // A quiet edge treatment transforms the same arena without moving the base.
 if(m.stage<3){
  ctx.fillStyle='#30144735';ctx.fillRect(0,0,960,540)
  if(rich){ctx.strokeStyle='#a689ed35';ctx.lineWidth=14;ctx.strokeRect(0,0,960,540)}
 }
 for(let g of m.front){
  const tone=g.lit?'#7affef':g.kind==='sol'?'#ffac6b':'#e9a5ff'
  const r=g.lit?59:114,inside=Math.hypot(p.x-g.x,p.y-g.y)<r
  ctx.setLineDash([9,8])
  reach(g,r,tone+(inside?'de':'99'),tone+(inside?'16':'08'),inside?3:1.6)
  ctx.setLineDash([])
  if(!g.lit){
   if(rich){ctx.globalAlpha=.55;draw(9,4,3,g.x,g.y-10,140);ctx.globalAlpha=1}
   if(canvas.offsetWidth>701)label(inside?'기술로 차단':'원 안에서 강화',g.x,g.y+64,tone,14)
  }else{
   ctx.globalAlpha=.84;draw(9,4,3,g.x,g.y,74);ctx.globalAlpha=1
   reach(g,34,'#80ffe8','#5cfff22b',2)
   if(!m.mob.some(t=>t.kind&&t.hp>0&&Math.hypot(t.x-g.x,t.y-g.y)<82))
    label(p.relay>0?Math.ceil(p.relay)+'초':'달문',g.x,g.y+47,tone,13)
  }
 }
}
function outpost(v,time,tier){
 shadow(v.x,v.y,70)
 reach(v,35,'#7ff5d794','#72ffd216',1.5)
 if(tier){
  draw(9,6,3,v.x,v.y-5,75+tier)
  label('◆'.repeat(tier),v.x,v.y+37,'#a4fbff',12)
 }else draw(7,1,3,v.x,v.y-5,73)
 if(quality)star({x:v.x+22,y:v.y-28},6+1.1*Math.sin(time*3),'#9affe5')
}
function techGuide(g,p,m){
 const c='#dec1ff',move=Skills.moves[p.hero],q=Skills.point(m,p,g.aim)
 ctx.setLineDash([9,9]);reach(p,Skills.range,c+'b8',c+'08');ctx.setLineDash([])
 reach(g.start,16,'#fff2ce','#0f243852',1.8)
 if(g.move&&!g.aim){label('취소',g.start.x,g.start.y-38,'#fff1d0',15);return}
 if(p.hero===2){
  const a=Math.atan2(q.y-p.y,q.x-p.x)
  for(let j=-1;j<=1;j++)line(p,{x:p.x+337*Math.cos(a+j*.32),y:p.y+337*Math.sin(a+j*.32)},c+'47',move.r*2)
 }else if(p.hero===13||p.hero===16){
  const v=p.hero===16&&p.puppet?p.puppet:p
  line(v,q,c+'55',p.hero===13?64:54)
  if(p.hero===16){reach(v,move.r,c,c+'18');reach(q,move.r,c,c+'18')}
 }else reach(q,move.r,c,c+'28')
 line(p,q,c,2);star(q,11,c)
 label(move.name,q.x,Math.max(26,q.y-28),c,16)
}
function aimGuide(g,p,m){
 const dash=g.type==='dash'
 const q=dash?Tactics.dashPoint(m,p,g.aim):g.aim?Tactics.aimTarget(m,p,g.aim):Tactics.quickTarget(m,p)
 const c=dash?Tactics.spell(p).color:'#91eeff'
 const r=dash?Tactics.spell(p).range:Battle.range(p)
 ctx.setLineDash([8,8]);reach(p,r,c+'b8',c+'0c',1.6);ctx.setLineDash([])
 reach(g.start,16,'#fff2ce','#0f243852',1.8)
 if(g.move&&!g.aim){label('취소',g.start.x,g.start.y-38,'#fff1d0',15);return}
 if(!q){if(g.aim)reach(g.aim,28,'#ffaf9c','#ff938d36');return}
 if(dash){
  line(p,q,c+'55',28);line(p,q,c,3);reach(q,25,c,c+'33')
  if(p.rune===1)reach(q,141,c,c+'1b')
 }else if(p.hero===0||(p.hero===12&&!p.form)){
  const a=Math.atan2(q.y-p.y,q.x-p.x),tip={x:p.x+490*Math.cos(a),y:p.y+490*Math.sin(a)}
  line(p,tip,c+'4d',(p.trait===1?102:81)*(p.power||p.hero===12?1.4:.76));line(p,tip,c,2)
 }else{
  const scale=({1:1.45,2:1.1,4:1.88,5:1.3,9:1.45,11:1.35,12:1.3,15:1.3})[p.hero]||1
  reach(q,(p.trait===1?102:81)*scale,c,c+'24');line(p,q,c,2)
 }
 if(!q.ground&&!dash)reach(q,q.size+10,'#ffef95',null,2.8)
 star(q,10,c)
}

function zone(z,time,rich,me){
 let c=z.color,k=z.type
 if(['turret','clay','king','drone'].includes(k)){
  let size=k==='king'?67:35;shadow(z.x,z.y,size)
  const air=k==='drone',grow=z.boost>0
  const index=k==='turret'?3:air?4:k==='clay'?5:6
  const radius=k==='king'?37:22
  circle(z,radius,grow?'#7cfff4':c,null,1.7,Math.min(1,z.life/(z.duration||z.life))*tau)
  const posY=z.y-(air?11+Math.sin(time*6)*3:2)
  const turn=air?Math.floor(time*25):(z.facing??Math.round(Math.atan2(270-z.y,480-z.x)*4/pi))
  if(!SpellArt.object(ctx,k==='turret'?24:air?25:26,turn,z.x,posY,k==='king'?74:47))
   draw(11,index,3,z.x,posY,k==='king'?72:42,z.x>480)
 }else SpellArt.stage.field(ctx,z,time,rich&&z.i===me,still,z.i===me)
}
function foe(e,m,p,rich){
 if(e.held)return
 let {x,y,kind:k,size}=e, t=m.t,selected=p.target===e.id, big=!!k
 let fake=k==='double',mask=k==='mask',sp=e.type===1
 let sizePx=big?(k==='seal'?78:k==='heart'?128:k==='bounty'||Siege.guardian(e)?107:k==='captain'?73:k==='fort'?80:mask?105:81):sp?53:e.type===2?57:60
 if(k==='gate1'&&!e.open){
  ctx.beginPath();let a=Math.atan2(270-y,480-x)
  ctx.arc(x,y,43,a-1.45,a+1.45);ctx.strokeStyle='#ff9869';ctx.lineWidth=5;ctx.stroke()
  star({x:x-50*Math.cos(a),y:y-50*Math.sin(a)},9,'#ffeb8e')
 }
 if(k==='seal')reach(e,152,'#da6bfa65','#852da224',1.5)
 if((k==='fort'||k==='wild')&&!e.open){
  const rr=k==='wild'?248:195,inRange=Tactics.isOpen(p,e),col=inRange?'#a0fce2':k==='wild'?'#8cefd8':'#ffd188'
  if(selected||Math.hypot(p.x-x,p.y-y)<rr+70){
   ctx.setLineDash([7,11]);reach(e,rr,col+'90',col+'0b',1.5);ctx.setLineDash([])
  }
  label(k==='wild'?'달사슴 '+Math.ceil(e.life)+'초':inRange?'탭 · 점령':selected?'원 안에서 탭':'적 거점',x,y-48,col,14)
 }
 if(selected||big)circle(e,sizePx*.43,selected?'#ffd889':e.window?'#ffe972':e.open?'#f8af5b':'#fa7267',null,2)
 if(!fake&&big)shadow(x,y,sizePx*.81)
 let bob=e.stun||e.root||k==='seal'||k==='heart'||k==='fort'?0:Math.sin(11*t+e.id)*(sp?3:1.9)
 if(e.flash>.04&&e.flash<=.143&&big){
  const recoil=2.6*Math.sin(e.flash/.15*pi)
  x+=Math.cos(e.knock||0)*recoil;y+=Math.sin(e.knock||0)*recoil
 }
 if(k==='bounty'){
  draw(8,e.bounty,3,x,y+bob,sizePx,x<480)
  const col=e.counter>0?'#ffed86':e.rage?'#ff7f66':Bounties.names[e.bounty].color
  ctx.setLineDash([9,6]);circle(e,54,col,null,e.counter>0?4:1.8);ctx.setLineDash([])
  label(e.counter>0?'약점 '+e.counter.toFixed(1)+'초':e.title+(e.rage?' · 격노':''),x,y-60,col,15)
 }
 else if(Siege.guardian(e)||k==='ward'||k==='call'){
  draw(9,k==='call'?0:k==='ward'?1:k==='luna'?2:3,3,x,y+bob,sizePx,x<480)
  if(Siege.guardian(e)){
   const title=e.stun>0?'차단 성공':e.warn?(k==='sol'?'본부 공격':'달빛 회복'):e.title
   label(title,x,y-59,e.stun>0?'#93ffdf':e.warn?'#ffcf88':'#fff5ce',15)
  }
 }
 else if(k==='fort'||k==='heart'||k==='captain'||k==='wild'||e.art>=0){
  let ix=k==='fort'?0:k==='heart'?2:k==='captain'?3+e.style:k==='wild'?6:e.art
  draw(7,ix,3,x,y+bob,sizePx,k!=='fort'&&k!=='heart'&&x<480)
 }
 else if(e.side&&e.skin===-1)hero(e.image,x,y+bob,sizePx)
 else if(!k){if(!Figures.mob(ctx,e,t,sc,rich,still))stampEnemy(sp?2:e.type===2?3:e.y>270?1:0,x,y+bob,sizePx,sp?x>480:x<480)}
 else if(mask){
  draw(11,e.open?8:7,3,x,y+bob,sizePx,x>480)
  if(!e.open)label(e.window>0?'가면 '+e.layers+' · 지금 공격':'가면 '+e.layers,x,y-59,e.window>0?'#ffef74':'#ffdbc1',14)
 }
 else draw(5,e.skin??({gate1:0,gate2:1,gate3:2,double:2,gate4:3,seal:5,heart:5,call:4,ward:0,chase:4}[k]??1),3,x,y+bob,sizePx,x<480)
 ctx.globalAlpha=1
 if(e.slow>0||e.stun>0||e.root>0)circle(e,sizePx*.32,'#85eaff','#49ceff32',2)
 if(e.weak>0||e.shred>0||e.rose>0||e.tag||e.coin||p.mark===e.id)star({x:x+10,y:y-16},7,e.tag?'#ffe36b':e.rose?'#fb6bb0':e.coin?'#ffd982':'#a1e9ff')
 if(Tactics.executeReady(e)){reach(e,19,'#ffe27a','#ff9a2325');star({x:x-12,y:y-16},7,'#ffe37d')}
 if(selected){ctx.fillStyle='#ffdf82';let v=y-sizePx*.5-3;ctx.beginPath();ctx.moveTo(x,v);ctx.lineTo(x-8,v-9);ctx.lineTo(x+8,v-9);ctx.fill()}
 if((big||selected)&&k!=='chase'&&(!(k==='fort'||k==='wild')||e.open))bar(e,e.hp/e.max,big?'#ff7770':'#ffc96d',big?54:28,sizePx*.46)
 if(e.armor>0){circle(e,sizePx*.56,'#9bdcff','#79d7ff22',2);bar(e,Math.min(1,e.armor/(e.maxArmor||2200)), '#ace7ff',54,sizePx*.46+7)}
 if(k==='captain')label(e.title,x,y-43,'#ffc590',13)
 if(k==='chase')label('무적',x,y-44,'#ffd39e')
 if(big&&k!=='double'&&k!=='gate3'&&k!=='side'&&!e.open&&e.window>0){star({x,y:y-6},18,'#ffed5c');circle(e,47,'#ffe233',null,3)}
 if(k==='gate3')circle({x,y:y+27},15,null,'#162138b8')
 if(e.side)label(e.arena&&m.quest?.n===7?(e.twin?'달의 장수':'해의 장수'):e.skin===-1?Heroes[e.image].name+'의 그림자':e.title,x,y-52,'#ffd1b5',13)
}
function player(a,m,p){
 const col=Heroes[a.hero].color,me=a.i===p.i
 if(a.death)return
 let {x,y,hero:i}=a
 const sz=(!me&&m.P.length>4?54:a.form?82:70)+Math.sin((a.to?a.walk*.09:m.t*3))*(a.to?2.3:1.4)
 if(a.puppet&&i===16){ctx.globalAlpha=.69;SpellArt.glyph(ctx,16,a.puppet.x,a.puppet.y-8,26,0,m.t);ctx.globalAlpha=1}
 if(i===3&&a.markAt&&!m.fx.some(f=>f.owner===a.i&&f.hero===3&&f.slot===1&&f.d-f.life<(f.wait||0)+f.travel))star(a.markAt,13,'#ffd584')
 if(i===13&&a.trail.length)for(let n=1;n<a.trail.length;n++)line(a.trail[n-1],a.trail[n],col,3)
 if(i===21||i===19){const points=i===21?a.marks:a.history;points.forEach((t,n)=>{star(t,10,col);if(n&&i===21)line(points[n-1],t,col,2)})}
 if(i===18&&a.ball){let g=a.ball,frac=Math.min(1,(1.9-g.life-(g.flight||0))/.37)
  star(g,21,'#ffed87');circle(g,32,'#fff4a7')
  if(frac>=0&&g.from)SpellArt.glyph(ctx,18,g.from.x+(g.x-g.from.x)*frac,g.from.y+(g.y-g.from.y)*frac-62*Math.sin(frac*pi),16,0,m.t,false,false)
 }
 ctx.beginPath();ctx.ellipse(x,y+18,34*sc,17,0,0,tau);ctx.fillStyle='#5aecff1c';ctx.fill();ctx.strokeStyle=me?'#8be9cbda':'#979ce9b1';ctx.lineWidth=1.6;ctx.stroke()
 if(a.focus>0){reach(a,38,'#abffdb','#98ffe619');for(let n=0;n<3;n++)star({x:x+38*Math.cos(m.t*4+n*tau/3),y:y+38*Math.sin(m.t*4+n*tau/3)},7,'#baffed')}
 if(m.bless>0)reach(a,42,'#65f7c99a')
 if(a.guard||a.inv||a.shield)circle(a,41,a.guard?'#ffe286':'#9dfcff','#93ecff2b')
 if(a.blocksHeld&&Combat.profile(a).hold)for(let k=0;k<Math.min(a.blocksHeld,3);k++)
  star({x:x+12*(k-1),y:y+33},5,'#ffe596')
 if(i===6&&me)reach(a,150,'#fce99d70',null,1.3)
 if(a.flinch>0)circle(a,35,'#ff9f81',null,1+7*a.flinch)
 ctx.save()
 if(a.palette&&'filter' in ctx)ctx.filter=Art.tones[a.palette]
 if(!Figures.player(ctx,a,m,sc,!me&&m.P.length>4,still))hero(i,0+x,y-4,sz,a.face<0)
 ctx.restore()
 const lift=me?Math.min(y-15,i===10?48:63):53
 bar(a,a.hp/a.max,me?'#74f1ba':'#85b9ff',48,lift)
 if(me&&a.cap>0)bar(a,a.mp/a.cap,'#78bdff',48,lift-5)
 if(!me){
  // A pile of overlapping names obscures the player and nearby boss telegraphs.
  const crowded=m.P.some(b=>b!==a&&!b.death&&Math.abs(b.x-x)<62&&Math.abs(b.y-y)<55)
  if(!crowded)label(Heroes[i].name,x,y-50,'#ffeaab')
 }else if(a.form||a.caught.length||a.power>0&&[3,4,17].includes(i))label(a.form?'백호':a.caught.length?'포획 '+a.caught.length:'◆ '+Math.round(a.power),x,y-lift-9,'#ffeaab')
}
const captions=[]
function caption(f,t){
 const x=Math.min(868,Math.max(92,f.x)),base=Math.max(68,f.y-63-36*t),r=f.r*f.txt.length*.52+5
 const above=Math.max(0,Math.floor((f.y-167)/23))
 // Stack concurrent feedback away from the player's aim point, within the field.
 for(let n=0;n<6;n++){
  const y=base+(n<=above?-n:n-above)*23
  if(captions.some(v=>Math.abs(v.y-y)<21&&Math.abs(v.x-x)<v.r+r))continue
  captions.push({x,y,r});label(f.txt,x,y,f.color,f.r);break
 }
}
function effect(f,me=0,rich=true){
 if(f.covered)return
 if(f.life>f.d){
  if(f.type==='pop'&&f.body!=null)Figures.draw(ctx,23+f.body,0,(f.knock||0)+pi,f.x,f.y,sc,1,!rich)
  return
 }
 if(f.type==='cast'||f.type==='beam'||f.type==='slash'||f.type==='riposte'||f.type==='dash')return SpellArt.draw(ctx,f,me,rich,still)
 let t=1-f.life/f.d,k=f.type,c=f.color
 ctx.globalAlpha=Math.max(0,1-t*t)
 if(k==='pop'&&f.body!=null&&rich&&!still)Figures.fall(ctx,f,t,sc)
 if(k==='title')caption(f,t)
 else if(k==='hollow'){reach(f,f.r,c,null,4-3*t);reach(f,f.b.x,c,null,3)}
 else if(k==='number'){if(quality)label(f.txt,f.x,f.y-f.r-30*t,c,f.r)}
 else if(k==='pop'||k==='ultimate'){for(let j=0;j<(k==='pop'?4:12);j++){let a=(j+f.id)*2.4;star({x:f.x+f.r*t*Math.cos(a),y:f.y+f.r*t*Math.sin(a)},(1-t)*(k==='pop'?5:15),c)}}
 else circle(f,f.r*(1-(1-t)**3),c,c+'20',4-3*t)
 ctx.globalAlpha=1
}
let fogLayer,fogHole
function mist(m){
 // Minor GPU cost on high-DPI phones: one fixed 240 × 135 alpha mask with cached holes.
 if(!fogLayer){
  fogLayer=document.createElement('canvas');fogLayer.width=240;fogLayer.height=135
  fogHole=document.createElement('canvas');fogHole.width=fogHole.height=164
  const b=fogHole.getContext('2d'),fade=b.createRadialGradient(82,82,0,82,82,82)
  fade.addColorStop(0,'#000');fade.addColorStop(.84,'#000');fade.addColorStop(.94,'#0009');fade.addColorStop(1,'#0000')
  b.fillStyle=fade;b.fillRect(0,0,164,164)
 }
 const c=fogLayer.getContext('2d')
 c.globalCompositeOperation='copy';c.fillStyle='#080d28cb';c.fillRect(0,0,240,135)
 c.globalCompositeOperation='destination-out'
 function lit(v,r){
  const d=r*.27
  c.drawImage(fogHole,v.x*.25-d,v.y*.25-d,2*d,2*d)
 }
 lit(hq,200+12*m.keep.levels[0])
 for(const a of m.P)if(!a.death){lit(a,304);if(a.camp&&a.online)lit(a.camp,192)}
 for(const s of m.posts)if(s.captured)lit(s,223+26*m.keep.levels[1])
 ctx.drawImage(fogLayer,0,0,960,540)
}
function paint(m,id,gestures){
 if(!w||!m||!m.P[id])return
 // A sustained crowd reduces only the backing buffer resolution. The input
 // coordinates, character silhouettes and cast warnings stay the same.
 const crowded=m.mob.length>=(packed?80:115)
 if(crowded!==packed){packed=crowded;resize(manualLow)}
 let p=m.P[id],rich=quality&&m.mob.length<75&&m.P.length<=4
 ground()
 ctx.font='bold 14px sans-serif';ctx.textAlign='center'
 if(Tactics.fogged(m))mist(m)
 if(m.front.length)front(m,p,rich)
 const tier=m.keep.levels[0]
 if(tier){
  ctx.beginPath();ctx.ellipse(480,267,72,46,0,0,tau);ctx.strokeStyle='#ffc96b94';ctx.lineWidth=1.5+tier*.5;ctx.stroke()
  label('◆'.repeat(tier),480,312,'#ffda7c',13)
 }
 if(m.keep.aura>0){
  circle(hq,64,'#86fff4','#9affef15',2,m.keep.aura*tau/12)
  label('결계 '+Math.ceil(m.keep.aura),480,198,'#affffa',14)
 }
 if(m.shield>0)circle(hq,57,'#93efff','#62dcff29',2)
 let lit=m.t*1.7
 circle(hq,53,'#ffdf872d','#ffc2510c',1.5)
 if(rich){for(let i=0;i<8;i++){let a=i*pi/4+lit/9;star({x:480+52*sc*Math.cos(a),y:270+52*Math.sin(a)},2+Math.sin(lit), '#ffe59dbe')}}
 if(!p.death&&(p.to||p.closeIn||m.objective||[...gestures.values()].some(g=>g.type==='field'))){
  ctx.setLineDash([5,9]);reach(p,Battle.reach(p),'#ffe99c93',null,1.9);ctx.setLineDash([])
 }
 if(m.hp<35||m.siege<10){ctx.strokeStyle='rgba(255,73,32,'+(.38+.18*Math.sin(m.t*7))+')';ctx.lineWidth=18;ctx.strokeRect(0,0,960,540)}
 if(m.quest?.ring)duel(m,p)
 for(let f of m.fx)if(f.type==='cast'&&f.slot>0)SpellArt.stage.floor(ctx,f,id,rich,still)
 for(let z of m.zones)if(m.P.length<5||z.i===id||['turret','king','sanctum','vine','ice'].includes(z.type))zone(z,m.t,rich,id)
 if(p.to){ctx.setLineDash([5,7]);line(p,p.to,'#8dffedbc',2);ctx.setLineDash([]);circle(p.to,16,'#81ffeb','#49eddd33');star(p.to,6,'#8dffdc')}
 for(let post of m.posts)if(post.captured)outpost(post,m.t,m.keep.levels[1])
 for(let z of m.zones)if(z.i===id||rich)SpellArt.stage.fieldAir(ctx,z,m.t,rich&&z.i===id,still,z.i===id)
 for(let f of m.fx)if(f.type==='cast'&&f.slot>0)SpellArt.stage.between(ctx,f,id,rich,still)
 for(let h of m.hazards)warn(h,p)
 for(let e of m.mob)if(!e.kind&&(!m.fog||Tactics.visible(m,e)))foe(e,m,p,rich)
 for(let e of m.mob)if(e.kind)foe(e,m,p,rich)
 for(let a of m.P){
  if(a.camp&&!a.death&&a.online&&(a===p||m.P.length<=4)){
   reach(a.camp,49,a===p?'#c2ffe2':'#7adce6','#6cfff31e',1.5)
   if(a===p)label('사수',a.camp.x,a.camp.y-54,'#afffe7',13)
  }
  if(a.dragon){
   const q=Citadel.anchor(a,a.dragon),x=q.x+Math.cos(a.i+.8)*64,y=q.y+Math.sin(a.i+.8)*76
   draw(9,5,3,x,y,47,q.x<480)
   if(a===p)circle({x,y},21,'#aaeaff',null,2,a.dragon.life*tau/32)
  }
  if(m.keep.aura>0&&!a.death)circle(a,35,'#86fff4','#7effff15',2)
  let n=0;for(let s of [...a.bases,...a.pets]){
   if(a.i!==id&&m.P.length>4&&!s.level)continue
   const b=Citadel.anchor(a,s),v=n++*1.58+a.i*.38+m.t*.38
   const x=b.x+Math.cos(v)*(b===a?44:62),y=b.y+Math.sin(v)*(b===a?36:52)
   if(s.level>1)circle({x,y},s.level>=3?23:19,s.level===4?'#ffacfa':s.level===3?'#7ffff0':'#ffe887')
   if(s.type===5||s.level>=3)draw(8,3+s.type,3,x,y,s.level>=3?49:37)
   else draw(4,s.type+(s.level?5:0),5,x,y,s.level?37:27)
  }
 }
 if(m.final){
  const focus=Siege.next(m,p)
  if(focus){
   reach(focus,35+Math.sin(m.t*5)*2,'#ffe79a','#ffdd710f',3)
   star({x:focus.x,y:focus.y-41},9,'#ffde76')
  }
 }
 for(let f of m.fx)if(f.type==='pop')effect(f,id,rich)
 for(let a of m.P)if(a.i!==id)player(a,m,p)
 player(p,m,p)
 captions.length=0
 for(let f of m.fx)if(f.type!=='title'&&f.type!=='number'&&f.type!=='pop')effect(f,id,rich)
 if(rich)for(let f of m.fx)if(f.type==='number')effect(f)
 // Keep imminent danger legible on top of even the brightest allied ultimates.
 for(let h of m.hazards)if(Tactics.inDanger(h,p)&&h.life<.5)warn(h,p)
 // Team-wide cues such as an interrupt take precedence over this player's chain.
 for(let f of m.fx)if(f.type==='title'&&f.viewer==null)effect(f)
 if(m.P.length>1)for(let f of m.fx)if(f.viewer===id)effect(f)
 if(m.P.length>1&&!p.death){
  const x=p.x,y=p.y-53
  ctx.beginPath();ctx.moveTo(x,y+7);ctx.lineTo(x-9,y-3);ctx.lineTo(x+9,y-3);ctx.closePath()
  ctx.fillStyle='#77ffdb';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#0c3039';ctx.stroke()
 }
 const s=m.signal
 if(s&&s.until>m.t){
  const c=s.text==='본부 수비'?'#ffcc74':'#94f4ff'
  const t=1-(s.until-m.t)%1
  reach(s,40+18*t,c,null,3)
  for(let j=0;j<4;j++)star({x:s.x+52*Math.cos(j*pi/2),y:s.y+52*Math.sin(j*pi/2)},7,c)
  label(Heroes[m.P[s.by].hero].name+' · '+s.text,s.x,s.y<176?s.y+68:s.y-71,c,16)
 }
 for(let g of gestures.values()){
  if(g.type==='tech'){techGuide(g,p,m)}else if(g.type==='dash'||g.type==='aim'){aimGuide(g,p,m)}else if(g.type==='ult'){
   circle(g.start,14,'#fff5c7','#10192988')
   if(g.aim){let q=g.aim,c='#ffe18a'
    if([0,3,14].includes(p.hero)||p.hero===12&&p.form){let a=Math.atan2(q.y-p.y,q.x-p.x);ctx.fillStyle='#ffd24a38';ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.arc(p.x,p.y,505,a-.49,a+.49);ctx.closePath();ctx.fill();ctx.strokeStyle=c;ctx.stroke()}
    else reach(p.hero===1?hq:q,({1:278,4:216,5:172,7:177,9:172,10:166,13:172,15:186,17:221,18:230,19:191,20:190})[p.hero]||155,c,'#ffd87938')
    line(p,q,c);star(q,12,c)
   }
  }else if(g.type==='item')line(p,g.last,'#fb9aff',3)
  else if(g.move)circle(g.last,18,'#8dffe8','#4befc152',3)
  else circle(g.start,18,g.enemy?'#ffc982':'#88ffda')
 }
}
return {resize,paint}
})()
