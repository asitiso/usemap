'use strict'
// World-space spell director. The same small cast/zone records drive solo,
// replays and rooms. All particles are reconstructed from age and event ID.
function makeRituals({glow,shape,dot,ellipse,shards,glyph,white,gold,arrow,impact}){
 const {cos,sin,PI:pi,sqrt,hypot,max,min,abs,floor,atan2,pow}=Math,tau=2*pi
 const sat=v=>min(1,max(0,v)),frac=x=>x-floor(x),ease=v=>1-(1-sat(v))**3
 const rnd=(i,j=0)=>frac(sin(i*18.328+j*93.425)*15382.395)
 const life=(p,rise=.125,tail=.39)=>sat(min(p/rise,(1-p)/tail))
 const cloudCache=new Map(),seals=new Map(),ash='#c19969',moon='#aefbff',cream='#ffe5a4',blue='#6193ff'
 const tones=['#38ffd0','#65ffd1','#ff4819','#ffb335','#548bff','#49dfff','#ffc240','#ff317a','#ff8521','#98f26d','#9fe62a',
              '#ff9525','#b4cfff','#ff71d8','#ee6935','#24ceff','#b26cff','#ffd478','#ff6635','#826eff','#aaff3e','#ffaf3e']
 const whitehot=['#d8fff3','#bfffe5','#ffdb75','#ffeea4','#d7f5ff','#c1ffff','#fff5c1','#ffcae2','#ffecaa','#faffac','#ebff8d',
                 '#ffe995','#f4faff','#fff3fc','#ffd28f','#bcfffa','#f6bcff','#fff9bf','#ffeab7','#d5ecff','#e9ffad','#fff8dd']
 // Families name the material that appears at the contact point. Each slot
 // adds its own movement, target shape, direction, secondary hit and lifetime.
 const actions=[
  ['brush','retrace','seal','calligraphy'],
  ['ram','roar','stone','quake'],
  ['triple','parry','mooncut','inferno'],
  ['hawk','dive','hunt','flock'],
  ['chain','discharge','battery','storm'],
  ['freeze','snap','lance','glacier'],
  ['justice','ward','dawn','sanctum'],
  ['brand','drain','thorns','bloom'],
  ['forge','warp','overdrive','legion'],
  ['grasp','wall','sprout','grove'],
  ['swallow','spit','acid','geyser'],
  ['drum','offbeat','rhythm','march'],
  ['fan','shift','guardian','prayer'],
  ['knot','tighten','thread','loom'],
  ['clay','fuse','sentry','army'],
  ['flow','ebb','return','vortex'],
  ['twins','stage','switch','theatre'],
  ['peal','bulwark','echobell','vesper'],
  ['toss','catch','bounce','parade'],
  ['grain','rewind','stasis','hourglass'],
  ['brew','distil','reagent','ferment'],
  ['star','constellation','guide','meteors']
 ]
 function family(f){
  if(f.hero===12&&f.tiger)return ['pounce','shift','scroll','tiger'][f.slot-1]||'tiger'
  return actions[f.hero][f.slot-1]||actions[f.hero][3]
 }
 function patch(n){
  const b=document.createElement('canvas');b.width=b.height=n;return b
 }
 // A single deterministic noise field supplies soft broken mist, ash, embers
 // and scorch marks. Tint once instead of filtering each puff every frame.
 let scatter
 function texture(col){
  let b=cloudCache.get(col)
  if(b)return b
  const n=72
  if(!scatter){
   scatter=new Uint8ClampedArray(n*n)
   const grid=new Float32Array(4096)
   let state=3627
   for(let j=0;j<grid.length;j++){state=state*16807%2147483647;grid[j]=state/2147483647}
   const at=(x,y)=>grid[(x&63)+((y&63)<<6)]
   function noise(x,y){
    const u=floor(x),v=floor(y),a=frac(x),b=frac(y)
    return (at(u,v)*(1-a)+at(u+1,v)*a)*(1-b)+(at(u,v+1)*(1-a)+at(u+1,v+1)*a)*b
   }
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x+.5)/n,v=(y+.5)/n,r=hypot(u-.5,v-.5)*2
    const q=noise(u*6,v*6)*.52+noise(u*12,v*12)*.245+noise(u*26,v*26)*.155+noise(u*45,v*45)*.08
    scatter[x+y*n]=sat(1.7-r*1.7)**2*sat((q-.16)*1.49)*255
   }
  }
  b=patch(n)
  const c=b.getContext('2d'),buf=c.createImageData(n,n),data=buf.data,k=parseInt(col.substring(1,7),16)
  for(let j=0;j<n*n;j++){
   data[j*4]=k>>16;data[j*4+1]=(k>>8)&255;data[j*4+2]=k&255;data[j*4+3]=scatter[j]
  }
  c.putImageData(buf,0,0);cloudCache.set(col,b)
  return b
 }
 function vapour(c,x,y,r,h,colour,v,tilt=0){
  if(v<=.006||r<=.1||h<=.1)return
  const a=c.globalAlpha
  if(tilt){c.save();c.translate(x,y);c.rotate(tilt);x=y=0}
  c.globalAlpha=a*sat(v);c.drawImage(texture(colour),x-r,y-h,r*2,h*2)
  if(tilt)c.restore()
  else c.globalAlpha=a
 }
 // Streaks have a fine incandescent core, a translucent edge and tapered tips.
 function flare(c,x,y,r,col,amt=1,angle=0){
  if(amt<.01||r<=.5)return
  c.save();c.translate(x,y);c.rotate(angle);c.globalAlpha*=sat(amt)
  c.globalCompositeOperation='lighter'
  glow(c,0,0,r*.56,col,.94)
  glow(c,0,0,r*1.2,col,.65,.09)
  glow(c,0,0,r*.12,white,.99,4.9)
  const w=max(.8,r*.044)
  shape(c,[-r,0,-w,-w,0,-r*.64,w,-w,r,0,w,w,0,r*.64,-w,w],white)
  c.restore()
 }
 function shaft(c,x,y,w,h,col,v,a=0){
  if(v<=.003||w<.2||h<=0)return
  c.save();c.translate(x,y);if(a)c.rotate(a)
  c.globalAlpha*=sat(v);c.globalCompositeOperation='lighter'
  const g=c.createLinearGradient(0,0,0,-h)
  g.addColorStop(0,white);g.addColorStop(.07,col+'d3');g.addColorStop(.38,col+'6c');g.addColorStop(.83,col+'16');g.addColorStop(1,col+'00')
  shape(c,[-w*.5,0,-w*1.22,-h,w*.87,-h,w*.52,0],g)
  shape(c,[-w*.17,0,-w*.18,-h,w*.32,-h,w*.18,0],g)
  glow(c,0,0,w*1.95,col,.87,.27);c.restore()
 }
 function sigil(col,n=8){
  const key=col+n
  let b=seals.get(key);if(b)return b
  const d=320,r=d/2
  b=patch(d)
  const c=b.getContext('2d');c.translate(r,r)
  c.lineJoin='round';c.lineCap='round'
  const ring=(r,w,s=0,l=tau)=>ellipse(c,0,0,r,r,col,w,s,l)
  ring(149,1.7);ring(140,2.6);ring(128,1.1);ring(112,1.3);ring(41,1.3)
  const t=tau/n
  for(let k=0;k<n;k++){
   c.rotate(t)
   ring(153,3.1,.11,t-.22)
   c.strokeStyle=col;c.lineWidth=1.7
   c.beginPath();c.moveTo(0,-145);c.lineTo(13,-112);c.lineTo(0,-78);c.lineTo(-13,-112);c.closePath();c.stroke()
   c.beginPath();c.moveTo(0,-112);c.quadraticCurveTo(27,-43,sin(t)*112,-cos(t)*112);c.stroke()
   shape(c,[0,-132,5,-115,0,-102,-5,-115],col)
   shape(c,[0,-77,4,-45,0,-31,-4,-45],col)
   for(let j=1;j<6;j++){
    c.save();c.rotate(j*t/6);const len=j===3?13:j%2===0?7:4
    c.fillStyle=col;c.fillRect(-1.4,-139,2.8,len)
    if(j===3)shape(c,[-4,-121,0,-127,4,-121,0,-115],col)
    c.restore()
   }
  }
  if(seals.size>20)seals.delete(seals.keys().next().value)
  seals.set(key,b);return b
 }
 function seal(c,x,y,r,col,v,angle,n=8,squash=1){
  if(v<=.01||r<1)return
  c.save();c.globalAlpha*=sat(v);c.globalCompositeOperation='lighter'
  c.translate(x,y);c.scale(1,squash);c.rotate(angle);c.drawImage(sigil(col,n),-r,-r,r*2,r*2)
  c.restore()
 }
 // A phased shock front, not a UI range marker. Ripples vary in width and
 // opacity along their perimeter and cast fading light into the surface.
 function wave(c,x,y,r,col,v,w=5,sy=.77,phase=0,n=4){
  if(v<=.01||r<2)return
  c.save();c.translate(x,y);c.scale(1,sy);c.globalAlpha*=sat(v);c.globalCompositeOperation='lighter'
  c.rotate(phase)
  const k=tau/n
  ellipse(c,0,0,r,r,col+'3f',w*1.6)
  for(let j=0;j<n;j++){
   c.rotate(k)
   const inner=max(1,r-w*(.3+rnd(j)*.7))
   c.beginPath();c.arc(0,0,r,0,k)
   c.arc(0,0,inner,k,0,true);c.fillStyle=col+'63';c.fill()
   ellipse(c,0,0,r,r,white+'dd',max(1.1,w*.26),0,k*(.17+.56*rnd(j,4)))
  }
  c.restore()
 }
 function fissures(c,x,y,r,seed,col,v,n=9){
  if(v<=.01)return
  c.save();c.translate(x,y);c.scale(1,.76);c.globalAlpha*=sat(v)
  c.beginPath()
  for(let j=0;j<n;j++){
   const d=r*(.5+.55*rnd(seed,j)),a=seed+j*2.4
   c.moveTo(0,0)
   for(let i=1;i<=6;i++){
    const l=d*i/6,k=a+(rnd(j,i)-.5)*.39,X=l*cos(k),Y=l*sin(k)
    c.lineTo(X,Y)
    if(i===4){c.lineTo(X+cos(k+.63)*d*.2,Y+sin(k+.63)*d*.2);c.moveTo(X,Y)}
   }
  }
  c.strokeStyle='#231728';c.lineWidth=4;c.stroke()
  c.translate(0,-1.8);c.strokeStyle=col;c.lineWidth=1.3;c.stroke();c.restore()
 }
 function rock(c,x,y,r,a,dark=false){
  if(r<.45)return
  c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
  shape(c,[-1,.3,-.73,-.58,.01,-1,.91,-.27,.83,.57,-.22,1],dark?'#443547':'#784331')
  shape(c,[-1,.3,-.73,-.58,.01,-1,.91,-.27,.19,.22],dark?'#746577':'#bd8152')
  shape(c,[-.73,-.58,.01,-1,.91,-.27,-.32,-.52],dark?'#ffc377':'#ffd991')
  c.restore()
 }
 function debris(c,x,y,r,v,seed,rich,fire=false){
  if(v<0||v>=1)return
  const alpha=c.globalAlpha
  for(let j=0;j<(rich?19:8);j++){
   const p=sat(v*(.88+.54*rnd(seed,j))),a=seed+2.4*j,d=(.14+.72*rnd(j,seed))*r
   const h=(.17+rnd(seed+j,1)*.48)*r,px=x+cos(a)*d*p,py=y+sin(a)*d*.74*p
   c.globalAlpha=alpha*life(p,.06,.38)
   const gy=py-4*h*p*(1-p)
   if(j%3===1)vapour(c,px,py,11+d*.44,14+d*.26,fire?'#a64e34':ash,.8)
   else{
    glow(c,px,py+2,11,'#170d22',.68,.35)
    if(fire)glow(c,px,gy,11,'#ff690f',.96)
    rock(c,px,gy,(1.7+5*rnd(j,4))*(1-.42*p),a+7*p,fire)
   }
  }
  c.globalAlpha=alpha
 }

// Branching discharges are re-formed in short steps. A thin core remains
 // inside the blue corona; the strike connects clouds to real target positions.
 function lightning(c,x,y,tx,ty,seed,v=1,rich=true,scale=1){
  const dx=tx-x,dy=ty-y,l=hypot(dx,dy)
  if(l<5||v<.01)return
  c.save();c.globalAlpha*=sat(v);c.globalCompositeOperation='lighter'
  c.translate(x,y);c.rotate(atan2(dy,dx))
  const k=rich?15:9,w=min(l*.24,44),stroke=(col,size)=>{c.lineWidth=size*scale;c.strokeStyle=col;c.stroke()}
  c.lineCap='round';c.lineJoin='round'
  c.beginPath();c.moveTo(0,0)
  for(let j=1;j<=k;j++){
   const p=j/k,s=p*l,b=sin(p*pi)*w
   const h=(rnd(seed,j)-.5)*b*.91+sin(2*pi*p+seed)*b*.29
   c.lineTo(s,h)
   if(j%3===1&&j<k-1&&rich){
    const m=(rnd(j,seed)>.5?1:-1)*w*(.6+rnd(j,seed+14))
    c.lineTo(s+l*.078,h+m*.5);c.lineTo(s+l*.033,h+m*.63)
    c.lineTo(s+l*.14,h+m);c.moveTo(s,h)
   }
  }
  stroke('#276eff38',14);stroke('#4f8fff9d',6.6);stroke('#85e9ff',3.6);stroke(white,1.26)
  glow(c,l,0,32,moon,.96)
  c.restore()
 }
 function thunder(c,x,y,r,p,seed,rich,sky=true){
  if(p<0||p>=1)return
  const v=life(p,.07,.48),h=min(320,135+r)
  if(sky){
   if(rich){
    vapour(c,x,y-h*.86,r*.79,55,'#182453',v*.9)
    vapour(c,x+26,y-h*.84,r*.53,40,blue,.58*v)
   }
   lightning(c,x+sin(seed)*56,y-h,x,y,seed+floor(p*6),v,rich,1.27)
   flare(c,x,y,r*.66,moon,v,.03)
  }
  const n=rich?5:3
  for(let j=0;j<n;j++){
   const a=j*tau/n+seed,d=r*(.4+.6*rnd(seed,j))*ease(p*2.5)
   const q=x+d*cos(a),s=y+d*sin(a)*.88
   lightning(c,x,y-7,q,s,floor(p*5)*13+j,v*(.67+.29*sin(seed+j)),false,.68)
   glow(c,q,s,23,moon,.66*v)
  }
 }
 function spire(c,x,y,w,h,lean,v,col=moon){
  if(w<.1||h<.5||v<=.01)return
  c.save();c.translate(x,y);c.rotate(lean);c.globalAlpha*=sat(v)
  glow(c,0,0,w*2.48,'#339ad1',.74,.56)
  c.scale(w,h)
  shape(c,[-.95,-.11,-.7,-.64,.15,-1,.92,-.59,.92,.03,-.22,.1],'#164075d9')
  shape(c,[-.95,-.11,-.7,-.64,-.13,-.49,-.22,.1],'#529bea')
  shape(c,[-.7,-.64,.15,-1,-.13,-.49],white)
  shape(c,[-.13,-.49,.15,-1,.92,-.59],'#71ddff')
  shape(c,[-.13,-.49,.92,-.59,.75,-.04,-.22,.1],'#3486c7')
  shape(c,[-.13,-.49,.42,-.54,-.22,.1],'#92ebff')
  shape(c,[-.95,-.11,.17,-.47,-.22,.1],'#83cfffaf')
  shape(c,[-.7,-.64,-.09,-.515,.92,-.59,-.07,-.45],col)
  shape(c,[-.13,-.49,-.19,-.15,-.31,-.535],white);c.restore()
  glow(c,x,y,w*2.4,col,v*.57,.43)
 }
 function crystal(c,x,y,r,p,seed,rich,n=8,size=1,rest=false){
  if(p<0||p>=1)return
  n=rich?n:max(4,floor(n*.62))
  const v=rest?.85:life(p,.09,.4)
  for(let j=0;j<n;j++){
   const a=(j+.3)*tau/n+seed,d=r*(.52+.39*rnd(j,seed))
   const u=rest?1:ease((p-.16*rnd(seed,j)) * 4.35),h=size*min(106,r*.64)*(.53+.58*rnd(j,2))*u
   const X=x+d*cos(a),Y=y+d*sin(a)*.93
   spire(c,X,Y,h*.198,h,cos(a)*.52,v)
   if(rich&&j%2===0){
    spire(c,X-12,Y+4,h*.108,h*.53,cos(a)*.25-.39,v)
    flare(c,X+sin(cos(a)*.52)*h,Y-h*.85,h*.36,moon,v*.88,p*.52)
   }
  }
 }
 function sun(c,x,y,r,v,seed,rich,ring=false){
  if(v<0||v>1)return
  const a=life(v,.14,.48)
  shaft(c,x,y,r*.25,230+r*.85,'#ffcf67',.8*a,-.11)
  if(rich)for(let j=-2;j<=2;j++){
   const d=r*.22*j
   shaft(c,x+d,y+5*sin(j),max(2,r*(j===0?.11:.056)),155+r*rnd(seed,j),j===-1?white:cream,a*.83,-.11)
  }
  if(ring)for(let j=0;j<8;j++){
   const t=j*pi*.25,d=r*.81
   shaft(c,x+d*cos(t),y+d*sin(t)*.96,8,92+sin(j+v*7)*31,'#ffdf76',a*.72,-.052)
  }
  flare(c,x-6,y-36,r*.79,cream,a)
  if(rich){
   const k=c.globalAlpha
   c.globalCompositeOperation='lighter'
   for(let j=0;j<17;j++){
    const l=frac(v+j*.618),t=j*2.4+v,rad=r*(.16+.69*rnd(seed,j))
    const X=x+rad*cos(t),Y=y+rad*sin(t)*.65-l*86
    c.globalAlpha=k*life(l)*a
    glow(c,X,Y,9,gold,.92);dot(c,X,Y,1.7,white)
   }
   c.globalAlpha=k;c.globalCompositeOperation='source-over'
  }
 }
 // Cuts move across the target. Staggered planes let the arms finish before
 // the last ember leaves the strike; no line stays attached to the player.
 function slash(c,x,y,r,angle,v,col,rich=true,tiger=false){
  if(v<0||v>=1)return
  c.save();c.translate(x,y);c.rotate(angle)
  const u=ease(v*1.46),a=life(v,.13,.56)
  c.globalAlpha*=a;c.globalCompositeOperation='lighter'
  const w=1-v*.76,l=r*(.38+.76*u),tip=r*(1.17*u-.04)
  c.translate(tip,0)
  const g=c.createLinearGradient(-2*l,0,0,0)
  g.addColorStop(0,col+'00');g.addColorStop(.6,col+'85');g.addColorStop(.93,col);g.addColorStop(1,white)
  for(let j=tiger?-1:0;j<=(tiger?1:0);j++){
   c.save();c.translate(-abs(j)*r*.12,j*12)
   for(let k=0;k<3;k++){
    const wd=r*w*[.38,.18,.047][k]*(tiger?.57:1)
    c.beginPath();c.moveTo(-l*1.88,-l*.07)
    c.bezierCurveTo(-l*1.3,l*.15-wd,-l*.38,l*.14-wd,1,-l*.18)
    c.quadraticCurveTo(-l*.77,l*.26+wd*.4,-l*1.88,-l*.07)
    c.fillStyle=k===2?white:g;c.globalAlpha*=k===0?.32:k===1?2.4:1;c.fill()
   }
   if(rich){
    glow(c,-l*.68,0,r*.85,col,.79,.21)
    for(let k=0;k<8;k++){
     const q=rnd(k,3)-.5,X=-l*1.52*rnd(k,4),Y=q*r*v*.8
     shape(c,[X-9,Y+1,X,Y-.8,X+3,Y+.46,X-3,Y+1.8],k%2?col:white)
    }
   }
   c.restore()
  }
  c.restore()
 }
 function cuts(c,x,y,r,p,h,rich,big=false,tiger=false){
  const count=big?(rich?7:4):3
  for(let j=0;j<count;j++){
   const q=(p-j*.58/count)*2.25
   const a=(j%2===0?-.46:.55)+.11*j+(j%3===2?pi:0)
   slash(c,x+cos(j*4)*r*(big?.33:.15),y+sin(j*4)*r*(big?.52:.19),r*(big?.86:.94),a,q,tones[h],rich,tiger)
   if(h===2&&big&&rich)shaft(c,x+cos(j)*r*.55,y+sin(j)*r*.36,14,103,'#ff6713',life(q)*.8,.15)
  }
 }
 function meteor(c,x,y,r,p,seed,rich,fiery=true){
  if(p<0||p>=1)return
  const k=sat(p/.57),len=r*6.5+92,dx=-.48,dy=1
  const X=x-dx*len*(1-k),Y=y-dy*len*(1-k)
  const col=fiery?'#ff8522':moon
  if(p<.79){
   glow(c,x,y,r*2.5,col,k*.61,.39)
   for(let j=rich?13:6;j>=0;j--){
    const t=j/(rich?14:7),xx=X-dx*t*len*.94+4*sin(seed+j*4),yy=Y-t*len*.94
    const v=life(p/.79,.14,.32)*(1-t),size=(.55+.66*(1-t))*r
    vapour(c,xx,yy,size,size*1.44,fiery?(j%3?'#fa5b12':'#512534'):'#54bfff',v*1.32,.42)
    if(j%2===0)glow(c,xx,yy,.81*size,col,v*.92)
   }
   glow(c,X,Y,r*1.75,col,.8)
   if(fiery)rock(c,X,Y,r*.63,seed+p*5,true)
   else shards(c,X,Y,2,r*.98,moon)
   flare(c,X,Y+4,r*1.1,col,1,.34)
  }
  if(p>=.57){
   const t=(p-.57)/.43
   wave(c,x,y,r*2.93*ease(t),col,1-t,5,.56)
   flare(c,x,y,r*2.8,col,1-t)
   if(rich)debris(c,x,y,44,t,seed,false,fiery)
  }
 }

function leaf(c,x,y,r,a,rose){
  if(r<.5)return
  c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
  const edge=rose?'#9f1245':'#285420',lit=rose?'#ff99b6':'#c4ff77'
  c.beginPath();c.moveTo(-.9,.26);c.quadraticCurveTo(-.14,-.84,.98,-.31);c.quadraticCurveTo(.55,.62,-.9,.26);c.fillStyle=edge;c.fill()
  c.beginPath();c.moveTo(-.9,.26);c.quadraticCurveTo(-.14,-.91,.98,-.31);c.quadraticCurveTo(.12,-.16,-.9,.26);c.fillStyle=lit;c.fill()
  c.restore()
 }
 function briar(c,x,y,r,t,a,rose=false){
  if(t<.02)return
  c.save();c.translate(x,y);c.rotate(a)
  const d=r*ease(t),w=min(12,r*.131)
  c.scale(d,w)
  const branch=new Path2D('M0 0Q.23 -3 .53 -.62Q.85 2.14 1 -2C.95 2 .71 3 .49 .68Q.28 -1.6 0 2Z')
  c.fillStyle=rose?'#5d183f':'#513724';c.fill(branch)
  c.beginPath();c.moveTo(.015,-.05);c.quadraticCurveTo(.25,-2.6,.54,-.67);c.quadraticCurveTo(.82,1.69,1,-2)
  c.quadraticCurveTo(.8,2.6,.53,-.02);c.quadraticCurveTo(.25,-2.48,.01,.66)
  c.fillStyle=rose?'#ee4881':'#9fcc42';c.fill()
  shape(c,[.19,-.9,.1,-3,.29,-.86,.73,.28,.83,2.36,.65,.57],rose?'#ff739a':'#d7d16e')
  c.scale(1/d,1/w)
  leaf(c,d*.54,-w*1.22,w*1.37,-.5,rose)
  leaf(c,d*.87,w*.72,w*1.11,.52,rose)
  c.restore()
 }
 function garden(c,x,y,r,p,seed,rose,rich,count=8,reverse=false){
  if(p<=0||p>=1)return
  const old=c.globalAlpha,col=rose?'#f34681':'#abed4b',gain=life(p,.1,.34)
  c.globalAlpha*=gain
  for(let j=0;j<(rich?count:5);j++){
   const a=j*tau/(rich?count:5)+seed,d=r*(.66+.35*rnd(seed,j))
   const X=x+cos(a)*d,Y=y+sin(a)*d*.9,t=sat((p-rnd(j,seed)*.15)*2.4)
   if(reverse)briar(c,X,Y,d*.87,t,a+pi,rose)
   else briar(c,x,y,d,t,a,rose)
   if(rose||j%3===1){
    const X1=x+(X-x)*(reverse?1-t:t),Y1=y+(Y-y)*(reverse?1-t:t)
    glow(c,X1,Y1,31,col,.58)
    if(rose)glyph(c,7,X1,Y1-9,22,0,p*.5,false,false)
   }
  }
  if(rich)for(let j=0;j<21;j++){
   const a=j*2.4+1.94*p,d=(.24+.64*rnd(seed,j))*r*(reverse?1-p:p),t=frac(.43*j+p)
   const X=x+d*cos(a),Y=y+d*sin(a)-44*t
   c.globalAlpha=old*gain*life(t)
   leaf(c,X,Y,3+7*rnd(j),a+p*6,rose)
   if(j%4===0)glow(c,X,Y,11,col,.57)
  }
  c.globalAlpha=old
 }
 function silk(c,a,b,v,t,col,rich,loose=0,stars=false){
  if(v<=.01)return
  const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy)
  if(d<.5)return
  c.save();c.globalAlpha*=sat(v)
  c.translate(a.x,a.y);c.rotate(atan2(dy,dx))
  c.globalCompositeOperation='lighter'
  const n=rich?3:1
  for(let j=0;j<n;j++){
   const wobble=loose*(sin(t*6+j*2))
   c.beginPath();c.moveTo(0,0)
   c.bezierCurveTo(d*.29,wobble-4,d*.74,-wobble+4,d,0)
   c.strokeStyle=col+'4a';c.lineWidth=5.4/(j+1);c.stroke()
   c.strokeStyle=j?col+'91':white;c.lineWidth=j?.86:1.72;c.stroke()
   const p=frac(t*1.7+j*.328)
   glow(c,p*d,3*(1-p)*p*(1-2*p)*(wobble-4),stars?11:7,col,.93)
  }
  c.restore()
  if(stars)flare(c,b.x,b.y,19,col,v)
 }
 function web(c,x,y,r,seed,p,v,col,rich){
  const n=rich?9:6
  c.save();c.globalAlpha*=v;c.translate(x,y);c.rotate(seed*.71)
  c.globalCompositeOperation='lighter'
  for(let i=0;i<n;i++){
   const a=i*tau/n,b=a+tau/n
   c.beginPath();c.moveTo(0,0);c.lineTo(r*cos(a),r*sin(a))
   for(let j=1;j<=3;j++){
    const d=j*r/3
    c.moveTo(d*cos(a),d*sin(a));c.quadraticCurveTo(d*.73*cos((a+b)/2),d*.73*sin((a+b)/2),d*cos(b),d*sin(b))
   }
   c.strokeStyle=col+'75';c.lineWidth=3.8;c.stroke();c.strokeStyle=white+'db';c.lineWidth=1;c.stroke()
   const t=r*frac(p+i*.62)
   glow(c,t*cos(a),t*sin(a),11,col)
  }
  c.restore()
 }
 function whirl(c,x,y,r,p,seed,rich,inward=false,green=false){
  if(r<3||p<0||p>=1)return
  const col=green?'#bcff48':'#35d9ff',shade=green?'#306332':'#0047a7'
  const v=life(p,.1,.31),s=1-(1-p)*(1-p)
  c.save();c.globalAlpha*=v;c.translate(x,y);c.scale(1,.79)
  if(inward)c.scale(-1,1)
  c.rotate(seed+3.92*p)
  const n=rich?6:4
  for(let j=0;j<n;j++){
   const d=r*(.83+.16*sin(j*3.15+seed))*(inward?1-.28*s:.49+.52*s)
   c.rotate(tau/n)
   const k=(j%2?.09:.18)*d
   c.beginPath();c.moveTo(d,0);c.bezierCurveTo(d*.67,-.96*d,-d*.48,-.34*d,0,0)
   c.bezierCurveTo(-.13*d,-.29*d,d*.68-k,-.65*d,d,0)
   c.fillStyle=shade+'b8';c.fill()
   c.beginPath();c.moveTo(d,0);c.bezierCurveTo(d*.74,-.86*d,-d*.4,-.4*d,0,0)
   c.bezierCurveTo(-.28*d,-.32*d,d*.68,-.82*d,d,0)
   c.fillStyle=col+'db';c.fill()
   c.globalCompositeOperation='lighter';glow(c,d*.72,-d*.26,25,col,.72)
   const turns=rich?9:4
   for(let l=0;l<turns;l++){
    const a=frac((inward?-p:p)+rnd(l,j)),rad=d*a
    const X=rad*cos(a*3.45+2.49),Y=rad*sin(a*3.45+2.49)
    dot(c,X,Y,(1+3*rnd(j,l))*life(a),l%2?col:moon)
   }
   c.globalCompositeOperation='source-over'
  }
  c.restore()
 }
 function spray(c,x,y,r,p,seed,rich,geyser=false){
  const col=geyser?'#a1ffd6':'#7fedff'
  const a=c.globalAlpha
  if(p<0||p>=1)return
  for(let i=0;i<(rich?21:10);i++){
   const v=sat((p-.16*rnd(seed,i))*1.35)
   const d=r*(.24+.68*rnd(i,seed)),angle=seed+i*2.4
   const h=(geyser?1.78:.54)*(r*.26+d*.68),z=h*4*v*(1-v)
   const X=x+d*v*cos(angle),Y=y+d*v*.84*sin(angle)-z
   c.globalAlpha=a*life(v,.06,.22)
   if(geyser&&i%3===0)shaft(c,x,y,22,z*1.2,col,.55,cos(angle)*v*.61)
   glow(c,X,Y,13,col,.92)
   c.save();c.translate(X,Y);c.rotate(cos(angle)*v)
   const w=1.55+2.33*rnd(i)
   shape(c,[0,-w*1.6,w,0,.47*w,w,-.68*w,w,-w,0],i%3?col:moon)
   dot(c,.35,-1,w*.54,white);c.restore()
   if(i%4===1)vapour(c,X,Y,23,28,col,.97)
  }
  c.globalAlpha=a
 }
 function poison(c,x,y,r,p,v,rich,isFire=false){
  if(v<.01)return
  const col=isFire?'#ff851e':'#94e93f',mid=isFire?'#dd3c16':'#51852a'
  const n=rich?13:6
  c.save();c.globalAlpha*=v
  for(let j=0;j<n;j++){
   const t=frac(j*.617+p),d=r*(.11+.61*rnd(j)),a=j*2.4+p
   const X=x+cos(a)*d,Y=y+sin(a)*d*.81
   const rad=r*(.21+t*.23),lift=t*(isFire?60:46)
   vapour(c,X,Y-lift*.43,rad,rad*.92,mid,life(t)*1.39)
   glow(c,X,Y-2,rad*.96,col,life(t)*.64,.78)
   if(!isFire){
    const n=3.2+3.85*rnd(12,j)
    ellipse(c,X-13,Y-lift,n,n,'#ecff96ad',1.32)
    dot(c,X-15,Y-lift-2,1.61,white)
   }else shaft(c,X,Y,6+12*rnd(0,j),lift*1.8,col,life(t)*.85,sin(j+t*5)*.12)
  }
  c.restore()
 }

function astrolabe(c,x,y,r,v,rot,h=19){
  if(v<=.01||r<1)return
  c.save();c.translate(x,y);c.globalAlpha*=sat(v);c.globalCompositeOperation='lighter'
  const col=tones[h]
  c.rotate(rot)
  ellipse(c,0,0,r,r,col,2.3)
  for(let j=0;j<12;j++){
   c.rotate(pi/6)
   shape(c,[-1.2,-r*.95,0,-r*1.07,1.2,-r*.95,0,-r*.75],gold)
  }
  for(let j=0;j<3;j++){
   c.rotate(pi/3)
   ellipse(c,0,0,r*.46,r,j?col:cream,1.67)
   glow(c,r*.46*cos(rot*2),r*sin(rot*2),13,cream,.94)
  }
  c.restore()
 }
 function scroll(c,x,y,r,a){
  if(r<=1)return
  c.save();c.translate(x,y);c.rotate(a);c.scale(r/16,r/16)
  shape(c,[-6,-17,7,-16,6,0,8,14,-5,16,-7,3],'#fcf3c9')
  shape(c,[-5,-15,5,-14,4,-10,-5,-10],'#db473a')
  shape(c,[-3,-6,3,-6,1,-1,4,2,-1,1,4,8,-2,4,-4,9,-2,0,-4,-1,-1,-2],'#b33d32')
  c.restore()
 }
 function inkSeal(c,x,y,r,v,t){
  if(v<=0)return
  c.save();c.translate(x,y);c.rotate(-.12);c.scale(r*.01,r*.0085)
  c.globalAlpha*=sat(v)
  c.fillStyle='#670e23';c.fillRect(-65,-65,130,130)
  c.strokeStyle='#ff543e';c.lineWidth=7;c.strokeRect(-62,-62,124,124)
  c.strokeStyle='#ffc08a';c.lineWidth=3.7;c.strokeRect(-56,-56,112,112)
  for(let k=0;k<4;k++){
   c.rotate(pi/2);c.beginPath();c.moveTo(-45,-45);c.lineTo(-6,-45);c.lineTo(-6,-13);c.lineTo(-29,-13)
   c.lineTo(-29,-28);c.lineTo(-17,-28);c.moveTo(-45,-33);c.lineTo(-45,-2);c.lineTo(-23,-2)
   c.lineWidth=7;c.stroke()
  }
  c.globalCompositeOperation='lighter';glow(c,0,0,124,'#fd322e',.56);c.restore()
  if(t>0)shaft(c,x,y,r*.31,r*1.42,'#f53b26',v*.73)
 }
 function rosette(c,x,y,r,v){
  if(v<=0)return
  c.save();c.globalAlpha*=sat(v)
  glyph(c,7,x,y,r*1.2,0,v*.41,false,false)
  c.restore();flare(c,x,y,r*.42,'#ff6088',v)
 }
 function shell(c,x,y,r,v,col,seed,bell=false){
  if(v<=0||r<1)return
  c.save();c.translate(x,y);c.globalAlpha*=sat(v);c.globalCompositeOperation='lighter'
  const g=c.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,col+'00');g.addColorStop(.74,col+'13');g.addColorStop(.96,col+'7a');g.addColorStop(1,white+'d9')
  c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=g;c.fill()
  for(let j=0;j<3;j++){
   c.rotate(tau/3)
   ellipse(c,0,0,r*1.04,r*1.04,col,2.9,seed,1.3)
   if(bell){ellipse(c,0,0,r*.6,r*.97,cream,1.48,seed,2.3)}
  }
  c.restore()
 }
 function horn(c,x,y,r,v,seed,rich){
  if(v<=0||v>=1)return
  const p=ease(v),alpha=life(v,.16,.4)
  wave(c,x,y,p*r,tones[1],alpha,9,.76,v)
  fissures(c,x,y,r*p,seed,cream,alpha,rich?10:5)
  for(let j=0;j<(rich?8:4);j++){
   const a=j*tau/(rich?8:4),d=r*p*.72,t=sin(v*pi)
   const X=x+d*cos(a),Y=y+.76*d*sin(a),h=(24+25*rnd(seed,j))*t
   c.save();c.translate(X,Y);c.rotate(cos(a)*.51);c.globalAlpha*=alpha
   shape(c,[-h*.147,0,-h*.29,-h*.55,h*.04,-h,h*.27,-h*.56,h*.15,1],'#345f5a')
   shape(c,[-h*.147,0,-h*.29,-h*.55,h*.04,-h,-h*.08,-h*.59,3,2],'#e7c785')
   shape(c,[-h*.08,-h*.59,h*.04,-h,h*.27,-h*.56],'#8dffe4')
   c.restore()
   vapour(c,X,Y,26,13,'#aea374',alpha)
  }
 }
 function bell(c,x,y,r,v,rich,h,reverse=false){
  const n=rich?4:3
  for(let j=0;j<n;j++){
   const t=(v-j*.39/n)/.71
   if(t<0||t>=1)continue
   const d=(reverse?(1-t)**1.7:1-(1-t)**1.75)*r
   wave(c,x,y-j*5,d,j%2?whitehot[h]:tones[h],life(t,.13,.42),6.9-3*t,.91,2*t,5)
   if(j===0&&rich)for(let k=0;k<12;k++){
    const a=k*pi/6,X=x+cos(a)*d,Y=y+sin(a)*d*.91
    shaft(c,X,Y,6,21+sin(k+v*8)*19,cream,life(t)*.9)
   }
  }
 }
 // All range-sized surface marks use unscaled world radii. Projected foot
 // circles are decorative and stay inside that area.
 function floorFX(c,f,me,rich,still){
  if(f.type!=='cast'||!f.slot||f.slot===5&&f.art!=='mastery')return
  const own=f.owner===me,s=f.slot,h=f.hero,col=tones[h],a=family(f),big=s===4
  if(!own&&!rich&&!big)return
  const el=f.d-f.life,t=el-(f.wait||0),p=(t-f.travel)/(f.d-(f.wait||0)-f.travel)
  const origin=f.source||f,b=f.b,r=f.r,x=b.x,y=b.y
  const lift=sat(el*(big?7:14)),v=lift*sat(1-p),cap=big?61:s===3?44:38
  const power=1+.044*((f.rank||1)-1)
  const first=el/(big?.68:.355)
  c.save();if(!own)c.globalAlpha*=rich?.36:.19
  if(big&&own&&rich&&!still){
   // Local, brief light adaptation on terrain only. No frozen controls,
   // screen shake, letterbox, full-screen white flash or animated camera.
   c.fillStyle='#100d25';const k=c.globalAlpha
   c.globalAlpha*=life(el/f.d,.15,.77)*.205;c.fillRect(0,0,960,540);c.globalAlpha=k
  }
  if(first<1&&s!==5){
   const e=life(first,.18,.55)
   glow(c,origin.x,origin.y+16,cap*1.7,col,e*.68,.64)
   if(big||s===2||s===3)seal(c,origin.x,origin.y+16,cap*(.85+.26*lift),col,e*.96,still?0:first*.7,big?8:6,.55)
   else wave(c,origin.x,origin.y+16,(21+first*24)*power,col,e*.8,3,.51)
  }
  const linear=f.art==='fan'||f.art==='edge'||a==='mooncut'||a==='thread'
  if(!linear&&p<1){
   const n=s===1?6:8,rad=r*(.75+.25*lift)
   if(s===3||big){
    const gain=v*(p>0?.52:1)
    if(h===6||h===17||h===19||h===21||h===16||h===11){
     seal(c,x,y,rad,col,gain*(big?.41:.61),still?0:el*(big?.48:-.79),n)
    }else wave(c,x,y,rad,col,gain*.56,3.2,1,el*.43,7)
   }
   if(a==='seal')inkSeal(c,x,y,r*(.68+.43*lift),v,p)
   else if(a==='hourglass'||a==='stasis')astrolabe(c,x,y,rad*.81,v*.68,el*.48)
   else if((h===1||h===14||h===8||h===2)&&p>=0){
    vapour(c,x,y,r*1.23,r*.9,'#211420',v*.93)
    if(rich)fissures(c,x,y,r*ease(p*5),f.id,col,v*.64)
   }else if(h===13&&big)web(c,x,y,rad,f.id,el,.46*v,col,rich)
   glow(c,x,y,min(208,r*.94)*power,col,(p<0?.29:.51)*v,.81)
   if(p>=0&&p<.7&&h!==19&&h!==0){
    const t1=p/.7
    wave(c,x,y,r*ease(t1),col,(1-t1)*.7,big?9:4,.91,still?0:t1*.46)
   }
  }
  c.restore()
 }

function field(c,z,time,rich,still,own){
  const {x,y,r,type:k}=z
  const h=z.hero??max(0,Heroes.findIndex(q=>q.color===z.color))
  const col=tones[h],age=(z.duration||z.life)-z.life
  const t=still?.31:age,u=frac(t/.54),v=sat(age*4+.23)*sat(z.life*4+.06)
  const seed=1+floor(x*.58+y*16)%47
  c.save();c.globalAlpha*=v*(own?.92:rich?.55:.33)
  // The true reach remains a continuous, quiet perimeter. Material lives
  // inside, and its last pulse falls away with the actual remaining time.
  ellipse(c,x,y,r,r,z.color+'94',1.5)
  glow(c,x,y,r*1.08,col,.28)
  if(k==='ice'){
   const a=c.globalAlpha
   c.globalAlpha*=.69
   vapour(c,x,y,r*1.13,r*1.13,'#abe6ff',.91)
   fissures(c,x,y,r*.89,seed,moon,.66,rich?10:5)
   crystal(c,x,y,r,.7,seed,rich,rich?13:7,.47,true)
   c.globalAlpha=a
  }else if(k==='vortex')whirl(c,x,y,r,frac(t*.42),seed,rich,true)
  else if(k==='sanctum'){
   seal(c,x,y,r*.99,cream,.34,t*.2,8)
   for(let j=0;j<(rich?8:4);j++){
    const a=t*.3+tau*j/(rich?8:4)
    shaft(c,x+cos(a)*r*.82,y+sin(a)*r*.82,6,54+26*sin(t*4+j),cream,.55)
   }
  }else if(k==='vine'){
   if(h===13)web(c,x,y,r,seed,t*.69,.58,col,rich)
   else for(let j=0;j<(rich?9:6);j++){
    const a=seed+j*tau/(rich?9:6)
    briar(c,x+r*.55*cos(a),y+r*.55*sin(a),r*.41,1,a+t*.03)
   }
  }else if(k==='fire'||k==='acid'){
   poison(c,x,y,r,t*.56,.86,rich,k==='fire'&&h!==20)
  }else if(k==='delay'){
   const elapsed=sat(age/(z.duration||1.2))
   if(h===0)inkSeal(c,x,y,r*.72,1,0)
   else if(h===19)astrolabe(c,x,y,r*.81,.69,-tau*elapsed)
   else if(h===11)bell(c,x,y,r,elapsed,rich,h)
   wave(c,x,y,r*(1-elapsed),cream,.86,4,1)
  }else if(k==='thunder'||k==='battery'){
   if(k==='battery'){
    rock(c,x,y-8+sin(t*4)*4,17,t*.7,true)
    glow(c,x,y-10,24,col,.62)
   }else if(rich){
    vapour(c,x,y,r*1.19,r,'#122344',.63)
    vapour(c,x+30,y+20,r*.92,r*.8,blue,.43)
   }
   wave(c,x,y,r*(.92-.17*u),moon,.21,3,1,t)
  }else if(k==='pulse'||k==='echo'||k==='afterglow'){
   wave(c,x,y,r*(.4+.6*u),col,life(u)*.78,7,1,seed)
  }else if(k==='cuts')vapour(c,x,y,r*1.13,r*.92,'#682a35',.87)
  else if(k==='meteor'||k==='paper')seal(c,x,y,r*1.03,col,.37,t*.3,6)
  c.restore()
 }
 // Draw just the falling/rising parts above the units. Boss danger and
 // manual aim guides are painted later. Distant party spells are cheaper.
 function fieldAir(c,z,time,rich,still,own){
  if(still||!own&&!rich)return
  const {x,y,r,type:k}=z,age=(z.duration||z.life)-z.life
  if(age<.10)return
  const t=age-.1,seed=1+floor(x*.58+y*16)%47
  c.save();c.globalAlpha*=sat(z.life*3)*(own?.71:.29)
  if(k==='thunder'||k==='battery'){
   const n=k==='battery'?1:rich?2:1
   for(let j=0;j<n;j++){
    const w=t/.54+j/n,u=frac(w),step=floor(w)+seed+j*77,d=r*(.25+.61*rnd(step,4)),a=step*2.411
    const X=x+cos(a)*d,Y=y+sin(a)*d
    if(k==='battery')lightning(c,x,y-11,X,Y,step+floor(u*4),life(u)*.88,false,.88)
    else{
     lightning(c,X+cos(a)*52,Y-r*.86-83,X,Y,step+floor(u*5),life(u,.056,.68),rich,.87)
     flare(c,X,Y,42,moon,life(u,.09,.77),-.07)
    }
   }
  }else if(k==='cuts'){
   const n=z.duration<1?1:rich?3:1
   for(let j=0;j<n;j++){
    const phase=t/.51+j/n,step=seed+floor(phase)+j*31
    slash(c,x+sin(step*3)*r*.43,y+cos(step*5)*r*.47,r*.76,step*1.22,frac(phase),tones[2],rich)
   }
  }else if(k==='meteor'||k==='paper'){
   const paper=k==='paper',n=rich?(paper?10:5):paper?5:2
   for(let j=0;j<n;j++){
    const phase=t/(paper?1.18:.97)+j/n,p=frac(phase),step=seed+floor(phase)+j*21,d=r*(.11+.76*rnd(step,1))
    const X=x+d*cos(step*3.89),Y=y+d*sin(step*3.89)
    if(paper){
     const h=146*(1-p),x1=X+sin(p*7+step)*21
     const a=c.globalAlpha;c.globalAlpha*=life(p)
     shaft(c,x1,Y-h,6,54,moon,.57)
     scroll(c,x1,Y-h,11,step+p*3);c.globalAlpha=a
     if(p>.77)flare(c,X,Y,26,moon,life((p-.77)/.23))
    }else meteor(c,X,Y,17+4*rnd(step),p,step,rich)
   }
  }else if(k==='sanctum'&&rich){
   for(let j=0;j<9;j++){
    const a=j*2.4+t*.5,u=frac(j*.54+t*.78)
    flare(c,x+cos(a)*r*.77,y+sin(a)*r*.84-u*38,13,cream,life(u))
   }
  }else if(k==='vortex'&&rich){
   for(let j=0;j<7;j++){
    const a=t*3+j*2.4,p=frac(t*.9+j*.618),d=r*(1-p)
    glow(c,x+cos(a)*d,y+sin(a)*d-32*p,10,moon,life(p))
   }
  }else if(k==='ice'&&rich){
   for(let j=0;j<6;j++){
    const a=j*2.4,u=frac(t*.61+j*.23)
    flare(c,x+cos(a)*r*rnd(1,j),y+sin(a)*r*.68-u*22,13,moon,life(u)*.78,t)
   }
  }else if(k==='pulse')wave(c,x,y,r*frac(t*1.9),cream,life(frac(t*1.9))*.66,5,.9)
  c.restore()
 }
 function between(c,f,me,rich,still){
  if(f.type!=='cast'||!f.slot||f.slot>4||!f.b)return
  const h=f.hero,age=f.d-f.life,t=age-(f.wait||0),own=f.owner===me
  const p=(t-f.travel)/max(.01,f.d-(f.wait||0)-f.travel)
  const detail=own&&rich&&!still
  c.save()
  c.globalAlpha*=own?1:rich?.52:.34
  charge(c,f,age,detail,still)
  if(p>=0){
   c.globalAlpha*=h===6?.58:h===4?.74:h===17?.73:h===2?.86:.95
   contact(c,f,p,detail,still)
  }
  c.restore()
 }
 function charge(c,f,age,rich,still){
  const big=f.slot===4,h=f.hero,col=tones[h],origin=f.source||f
  const a=atan2(f.b.y-origin.y,f.b.x-origin.x)
  const v=age/(big?.53:.286)
  if(v<0||v>=1)return
  const amt=life(v,.21,.59)
  const r=big?46:26,k=big?24:19
  const x=origin.x+cos(a)*k,y=origin.y+sin(a)*k-(big?29:17)
  glow(c,x,y,r,col,amt*.86)
  flare(c,x,y,r*(.53+.57*v),whitehot[h],amt*(big?.96:.63),a*.1)
  if(still||!rich)return
  const n=big?18:7
  if(big){
   shaft(c,origin.x,origin.y+14,17,135,col,amt*.56)
   for(let j=0;j<6;j++){
    const t=age*6+j*1.047
    shaft(c,origin.x+cos(t)*37,origin.y+sin(t)*18+16,5,60+rnd(j,h)*55,col,amt*.83,sin(t)*.11)
   }
  }
  for(let j=0;j<n;j++){
   const t=v*1.03+j*2.4,d=(1-v)*r*(.7+.94*rnd(j,h)),px=x+cos(t)*d,py=y+sin(t)*d*.69
   glow(c,px,py,big?9:6,col,amt)
   dot(c,px,py,amt*(big?1.84:1.44),white)
  }
 }

// A moving brush / crescent / formation has width along its path. Preserve
 // all live fronts even in low detail and keep the fan offsets in sync with damage.
 function stroke(c,f,offset,progress,rich,still){
  if(progress<0||progress>=1.66)return
  const h=f.hero,a=atan2(f.b.y-f.y,f.b.x-f.x)+offset
  const d=hypot(f.b.y-f.y,f.b.x-f.x),p=sat(progress),v=sat((1.66-progress)/.68)
  const k=h===0||h===12?1:.8,r=f.r*k,col=tones[h],dx=cos(a),dy=sin(a)
  const X=f.x+dx*p*d,Y=f.y+dy*p*d
  c.save();c.globalAlpha*=v*sat(progress*8)
  if(!still){
   const n=rich?18:7
   for(let j=1;j<=n;j++){
    const q=j/n,u=progress-q*(h===0?.82:.42)
    if(u<=0||u>1)continue
    const seed=floor(u*32)+offset*8
    const l=(rnd(seed,11)-.5)*r*.88*q
    const x=f.x+dx*u*d+l*dy,y=f.y+dy*u*d-l*dx
    if(h===0){
     vapour(c,x,y,r*(.95+q*.35),r*.72,'#041522',.62-q*.54,a)
     vapour(c,x,y-4,r*.86,r*.53,'#072d32',.63-q*.52,a)
     glow(c,x,y-8,r*.55,col,(1-q)*.49)
     if(rich)dot(c,x+dy*l*2,y-dx*l*2-14,1+4*rnd(seed)*(1-q),j%4?'#071a22':'#7bffee')
    }else if(h===14){
     vapour(c,x,y,26,18,ash,(1-q)*.93)
     if(j%3===0)rock(c,x,y-11,3+q*2,seed)
    }else glow(c,x,y-20,21,col,(1-q)*.67)
   }
  }
  if(progress<1.05){
   glow(c,X,Y+10,r,'#11152a',.62,.4)
   if(h===0){
    c.save();c.translate(X,Y-10);c.rotate(a)
    glow(c,0,0,r*1.5,col,.86)
    shape(c,[-r*1.96,-.69*r,-r*.43,-r*.45,-.1*r,-.77*r,.25*r,-.3*r,.45*r,.06*r,.28*r,.39*r,-.39*r,.83*r,-.35*r,.47*r,-2.15*r,.36*r,-1.28*r,.1*r,-2.1*r,-.1*r,-.9*r,-.21*r],'#041828')
    for(let j=0;j<7;j++){
     const q=r*(j-3)*.19
     shape(c,[-r*(1.2+rnd(j)),q,.29*r-rnd(j,6)*.52*r,q-4,.15*r,q+2],j%3?'#0e4a4a':moon)
    }
    flare(c,r*.12,0,r*.88,col,.86);c.restore()
   }else if(h===14){
    const frame=1+floor(progress*18)%6
    Figures.draw(c,14,frame,a,X,Y-3,1,.76)
    glow(c,X,Y,28,'#ff6424',.6)
   }else if(h===3){
    const z=22+sin(p*pi)*38+sin(p*8+offset*5)*6
    glyph(c,3,X,Y-z,29,a,p*.49,false,false)
    flare(c,X+dx*13,Y+dy*13-z,16,col,.68)
   }else if(f.tiger){
    slash(c,X,Y-16,38,a,.38,col,rich,true)
    if(abs(offset)<.01)Figures.draw(c,22,9,a,X,Y-16,1,1.2)
   }else{
    for(let j=-2;j<=2;j++){
     const t=a+j*.42
     scroll(c,X+cos(t)*32,Y+sin(t)*32-12,16,t+pi*.5+p*.66)
    }
    slash(c,X,Y-10,46,a+.5*pi,.38,col,rich)
   }
  }
  c.restore()
 }
 function delivery(c,f,t,rich,still,missile){
  const h=f.hero,b=f.b,x=b.x,y=b.y,mode=family(f),s=f.slot
  const r=f.r,d=hypot(x-f.x,y-f.y),a=atan2(y-f.y,x-f.x),u=t/f.travel,p=sat(u),el=t+f.wait
  const col=tones[h],after=sat(1-(t-f.travel)*2.8)
  if(f.art==='fan'){
   for(let j=-2;j<=2;j++)stroke(c,f,.23*j,u-abs(j)*.032,rich,still)
   return
  }
  if(f.art==='edge'){stroke(c,f,0,u,rich,still);return}
  if(mode==='mooncut'){
   for(let j=-1;j<=1;j++){
    const k=a+.32*j,t1=u-(j+1)*.095
    if(t1<0||t1>=1.37)continue
    const X=f.x+cos(k)*337*sat(t1),Y=f.y+sin(k)*337*sat(t1)
    slash(c,X,Y-11,69,k+pi/2,.12+t1*.59,col,rich)
    vapour(c,X,Y,28,16,'#ff5719',.7)
   }
   return
  }
  if(mode==='thread'||mode==='theatre'||mode==='switch'||mode==='twins'||mode==='tighten'||mode==='constellation'){
   if(f.points){
    let last=mode==='constellation'?f.points[0]:f
    for(let z of f.points){
     const target=h===16?b:z
     silk(c,h===16?z:last,target,after,t,col,rich,mode==='tighten'?25*(1-p):21*(1-p),h===21)
     last=z
    }
    if(mode==='constellation'&&f.points.length>=3)silk(c,last,f.points[0],after,t,col,rich,0,true)
   }
   if(mode!=='constellation'&&(mode!=='switch'||!f.points))silk(c,f,b,after,t,col,rich,26*(1-p)+3)
   if(h===16&&u<1)glyph(c,h,f.x+(x-f.x)*p,f.y+(y-f.y)*p-38*sin(p*pi),23,a,t,false,false)
   return
  }
  if(mode==='chain'){
   if(after>0)lightning(c,f.x+17*cos(a),f.y-21,f.x+p*(x-f.x),f.y+p*(y-f.y)-21*(1-p),f.id+floor(t*28),after,rich)
   return
  }
  if(mode==='guide'||mode==='meteors'){
   meteor(c,x,y,s===4?35:24,p*.57+max(0,t-f.travel)*1.12,f.id,rich,s===4)
   return
  }
  if(mode==='seal'||mode==='justice'||mode==='dawn'||mode==='storm'||mode==='sanctum'||mode==='glacier'||mode==='vesper'||mode==='grove'||mode==='inferno'){
   if(mode==='seal'&&u<1)inkSeal(c,x,y-(1-p**2)*136,r*.78,p,.22)
   else if(mode==='storm'||mode==='glacier'){
    if(u<1)shaft(c,x,y,23,p*220,col,.82*p)
   }else if(h===6||h===17)shaft(c,x,y,7,226,col,.79*after)
   return
  }
  if(mode==='swallow'&&d>12){
   for(let i=0;i<(rich?8:3);i++){
    const k=frac(p+.13*i),r0=sin(pi*k)*21
    glow(c,x+(f.x-x)*k+r0*sin(i),y+(f.y-y)*k-r0*cos(i),12,col,after*.92)
   }
   return
  }
  if(d<5)return
  if(h===1||h===2||h===9||h===15||h===17||mode==='pounce'){
   if(u<1){
    const X=f.x+p*(x-f.x),Y=f.y+p*(y-f.y)
    if(h===2||mode==='pounce'){
     c.save();c.globalAlpha*=.58
     Figures.draw(c,h===2?2:22,floor(p*3)+8,a,X,Y-4,1,.96,true)
     c.restore()
     slash(c,X,Y-6,46,a+.42,p*.68,col,rich,h===12)
    }else if(h===9)briar(c,f.x,f.y+6,d,p,a)
    else if(h===15){
     for(let j=-2;j<=2;j++){
      const r=29-abs(j)*5,X1=X+sin(a)*18*j,Y1=Y-cos(a)*18*j
      vapour(c,X1,Y1-8,r,r,'#2f8de0',.98)
      glow(c,X1,Y1-12,r*.94,moon,.81)
     }
    }else if(h===17)wave(c,X,Y,15+p*21,col,1,6,1)
    else{
     for(let j=0;j<7;j++){
      const t1=sat(p-.053*j),v=f.x+t1*(x-f.x),w=f.y+t1*(y-f.y)
      vapour(c,v,w+7,32,19,ash,1-j*.12)
     }
     glow(c,X,Y,36,col,.95)
     rock(c,X,Y-8,9,2*p)
    }
   }
   return
  }
  if(u<1||t-f.travel<.125)missile(c,f,t,rich,still)
 }

function contact(c,f,p,rich,still){
  if(p<0||p>=1)return
  const h=f.hero,a=family(f),big=f.slot===4,b=f.point||f.b,r=f.r,x=b.x,y=b.y,col=tones[h],hot=whitehot[h]
  const v=life(p,.08,.51),k=ease(p*1.5),seed=f.id
  if(f.art==='fan'||f.art==='edge'||a==='mooncut')return
  if(still){
   if(h===5)crystal(c,x,y,r,.57,seed,false,5,.72)
   else if(h===9||h===7)garden(c,x,y,r,.53,seed,h===7,false,5)
   else if(h===4)lightning(c,x+20,y-118,x,y,seed,v,false)
   else if(h===6)shaft(c,x,y,24,144,col,v)
   else glow(c,x,y,r*.66,col,v)
   return
  }
  if(f.slot!==5&&p<.46){
   const scale=1+.055*((f.rank||1)-1)
   flare(c,x,y,min(big?94:50,r*.52)*scale,hot,(1-p/.46)*.87,.13)
  }
  switch(a){
   case 'seal':
    for(let j=-1;j<=1;j++)shaft(c,x+29*j,y,7,110,'#ff3e31',v*.87)
    wave(c,x,y,r*k,'#ff6040',v,5,.85);break
   case 'ram':case 'stone':case 'quake':
    horn(c,x,y,r,p,seed,rich)
    debris(c,x,y,r*.9,p,seed,rich)
    if(a==='stone')shell(c,f.x,f.y-4,43,v*.8,moon,p)
    if(big)bell(c,x,y,r,p,rich,h)
    break
   case 'roar':
    bell(c,x,y,r,p,rich,h,true)
    if(rich)for(let j=0;j<8;j++){
     const d=r*(1-p),a=j*pi/4+p*.5
     vapour(c,x+cos(a)*d,y+sin(a)*d,28,22,ash,v)
    }
    break
   case 'triple':case 'pounce':case 'inferno':
    cuts(c,x,y,r,p,h,rich,big,f.tiger)
    if(big)poison(c,x,y,r,p,v,rich,true)
    break
   case 'parry':
    shell(c,x,y-6,47,v,col,p*3)
    slash(c,x,y,77,p*5,p,'#ff9966',rich)
    break
   case 'hawk':case 'dive':case 'hunt':{
    if(a==='hawk'||a==='hunt'){
     c.save();c.globalAlpha*=v
     glyph(c,3,x+r*.26*cos(p*5),y-56+r*.21*sin(p*5),a==='hunt'?43:27,pi+p*5,p*.68,false,false)
     c.restore()
     if(a==='hunt')for(let j=0;j<3;j++){
      const a=j*2.094+p*.9
      arrow(c,x+cos(a)*r*(1-p),y+sin(a)*r*(1-p)-27,pi+a,.79,p,col)
     }
    }else{
     for(let j=-1;j<=1;j++){
      const u=sat(2.8*p-.1*abs(j))
      if(u<1)arrow(c,x+(1-u)*65+j*19,y-(1-u)*156,1.97,1.09,u,col)
     }
     slash(c,x,y,r*.75,-.64,p,cream,rich,true)
    }
    break}
   case 'chain':case 'discharge':case 'battery':case 'storm':
    thunder(c,x,y,r*(big?.72:.87),p,seed,rich,a==='storm'||a==='battery')
    if(big&&rich)for(let j=0;j<3;j++){
     const u=p*1.63-.22*j,X=x+cos(seed+j*2.1)*r*.65,Y=y+sin(seed+j*2.1)*r*.64
     if(u>0&&u<1)lightning(c,X-38,Y-233,X,Y,seed+j+floor(u*6),life(u),true,.98)
    }
    break
   case 'freeze':case 'snap':case 'lance':case 'glacier':
    crystal(c,x,y,r,p,seed,rich,big?12:a==='snap'?10:6,a==='freeze'?.68:a==='lance'?.54:1.04)
    if(a==='lance'||a==='snap'){
     const height=life(p,.26,.51)*97
     spire(c,x,y,15,height,.22,v)
     spire(c,x-19,y+3,9,height*.64,-.44,v)
    }
    if(big&&rich)for(let j=0;j<6;j++){
     const a=j*2.4,d=r*(.25+.37*rnd(seed,j))
     meteor(c,x+cos(a)*d,y+sin(a)*d,13,p*1.37-.062*j,seed+j,false,false)
    }
    break
   case 'justice':case 'ward':case 'dawn':case 'sanctum':
    sun(c,x,y,r,p,seed,rich,big)
    if(a==='ward'||big)shell(c,x,y-9,a==='ward'?66:93,v*.84,cream,p*.86,true)
    if(a==='justice')shaft(c,480,270,13,106,cream,v*.76)
    break
   case 'brand':case 'drain':case 'thorns':case 'bloom':
    if(a==='brand')rosette(c,x,y-14,36*k,v)
    else if(a==='drain'){
     rosette(c,f.x,f.y,34*(1-p),v)
     shell(c,x,y,41,v*.83,col,p*3)
    }else{
     garden(c,x,y,r,p,seed,true,rich,big?11:7)
     if(big)rosette(c,x,y-23,59*k,v)
    }
    break
   case 'forge':case 'warp':case 'overdrive':case 'legion':
    for(let j=0;j<(big?3:1);j++){
     const X=x+(big?cos(j*2.1)*51:0),Y=y+(big?sin(j*2.1)*51:0)
     shaft(c,X,Y,11,111,col,v*.91)
     if(a==='overdrive')lightning(c,X,Y-76,X,Y,seed+floor(p*4),v,false,.65)
     seal(c,X,Y+5,38,cream,v,4*p,8,.61)
     if(rich)debris(c,X,Y,62,p,j+seed,false,true)
    }
    if(a==='warp')seal(c,f.x,f.y,45,col,v,-p*2,8,.71)
    break
   case 'grasp':case 'wall':case 'sprout':case 'grove':
    garden(c,x,y,r,p,seed,false,rich,big?11:7,a==='grasp'||a==='grove')
    if(a==='sprout'||big)for(let i=-1;i<=1;i++){
     const X=x+i*34,Y=y+19*i
     shaft(c,X,Y,10,112,col,v*.67)
     flare(c,X,Y-48*p,23,hot,v)
    }
    break
   case 'swallow':case 'spit':case 'acid':case 'geyser':
    if(a==='acid')poison(c,x,y,r,p,v,rich)
    else if(a==='swallow')whirl(c,x,y,r,p,seed,rich,true,true)
    else{
     spray(c,x,y,r,p,seed,rich,big)
     if(big){
      whirl(c,x,y,r,p,seed,rich,false,true)
      shaft(c,x,y,42,244,moon,v*.91)
     }
    }
    break
   case 'drum':case 'offbeat':case 'rhythm':case 'march':
    bell(c,x,y,r,p,rich,h)
    if(a==='offbeat')bell(c,x,y,r*.74,p,rich,h,true)
    if(a==='rhythm'||big)debris(c,x,y,r*.84,p,seed,rich,true)
    break
   case 'shift':case 'guardian':case 'scroll':case 'prayer':
    for(let j=0;j<(rich?12:6);j++){
     const a=j*2.4+p*2,d=(.23+.58*rnd(seed,j))*r*(f.slot===2?1-p:k)
     const X=x+d*cos(a),Y=y+d*sin(a)*.85
     const alpha=c.globalAlpha;c.globalAlpha*=v
     scroll(c,X,Y-44*sin(p*pi),10+4*rnd(j,1),a)
     c.globalAlpha=alpha
    }
    if(a==='guardian'||a==='shift'){
     c.save();c.globalAlpha*=v*.76
     Figures.draw(c,22,7+floor(p*6),atan2(y-f.y,x-f.x),x,y-29*sin(p*pi),1,1.22)
     c.restore()
     cuts(c,x,y,r*.73,p,12,rich,false,true)
    }
    if(big)sun(c,x,y,r*.51,p,seed,rich)
    break
   case 'knot':case 'tighten':case 'thread':case 'loom':
    web(c,x,y,r*max(.21,a==='tighten'?1-p:k),seed,p,v*.86,col,rich)
    if(a==='tighten')for(let q of f.points||[])web(c,q.x,q.y,54*(1-p),seed,p,v*.55,col,false)
    if(big)for(let j=0;j<(rich?7:3);j++){
     const a=j*2.4+p,d=r*.68
     const alpha=c.globalAlpha;c.globalAlpha*=v
     glyph(c,13,x+cos(a)*d,y+sin(a)*d-33*sin(pi*p),20,a,p,false,false)
     c.globalAlpha=alpha
    }
    break
   case 'clay':case 'fuse':case 'sentry':
    debris(c,x,y,r*.69,p,seed,rich)
    horn(c,x,y,min(r*.78,97),p,seed,false)
    if(a==='fuse')shaft(c,x,y,29,123,'#ff8b38',v)
    if(a==='sentry')shell(c,x,y,41,v*.72,gold,p)
    break
   case 'flow':case 'ebb':case 'return':case 'vortex':
    whirl(c,x,y,r,p,seed,rich,a==='ebb'||big)
    if(a!=='ebb')spray(c,x,y,r,p,seed,rich)
    if(a==='return')bell(c,x,y,r,p,false,15)
    break
   case 'twins':case 'stage':case 'switch':case 'theatre':
    for(let j=0;j<(big?7:a==='twins'?2:3);j++){
     const a=j*2.4+p,X=x+r*.53*cos(a),Y=y+r*.48*sin(a)
     shaft(c,X,Y,5,165,col,v*.81,sin(a)*.16)
     const alpha=c.globalAlpha;c.globalAlpha*=v
     glyph(c,16,X,Y-42*sin(p*pi),big?25:17,0,p,false,false)
     c.globalAlpha=alpha
    }
    break
   case 'peal':case 'bulwark':case 'echobell':case 'vesper':
    bell(c,x,y,r,p,rich,h)
    if(a==='bulwark'||big)shell(c,x,y-3,58,v,col,p*3,true)
    if(a==='echobell'||big)for(let i=0;i<(big?6:3);i++){
     const a=i*tau/(big?6:3)
     shaft(c,x+r*.62*cos(a),y+r*.62*sin(a),10,153,cream,v*.77)
    }
    if(big)debris(c,x,y,r*.79,p,seed,rich)
    break
   case 'toss':case 'catch':case 'bounce':case 'parade':
    if(a==='catch')shell(c,x,y,36,v,col,-p*4)
    else if(a==='bounce')spray(c,x,y,r,p,seed,rich)
    else debris(c,x,y,r*.69,p,seed,rich,true)
    for(let j=0;j<(big?9:4);j++){
     const a=j*2.4+p,d=r*(.6+.34*rnd(seed,j))*k
     flare(c,x+cos(a)*d,y+sin(a)*d-53*sin(p*pi),18,j%2?cream:col,v,p)
    }
    break
   case 'grain':case 'rewind':case 'stasis':case 'hourglass':
    astrolabe(c,x,y,r*.78,v,(a==='rewind'?-3:2)*p,19)
    if(big||a==='stasis'){
     shaft(c,x,y,16,143,blue,v*.72)
     if(big)for(let j=0;j<2;j++){
      c.save();c.translate(x,y-44);if(j)c.scale(1,-1)
      c.globalAlpha*=v
      shape(c,[-35,-52,35,-52,0,0],'#896bf56e')
      shape(c,[-23,-42*(1-j?p:1-p),23,-42*(1-j?p:1-p),0,0],'#ffd45c99')
      ellipse(c,0,-52,36,10,cream,2.5);c.restore()
     }
    }
    if(rich)for(let j=0;j<24;j++){
     const a=j*2.4-p*4,t=frac(p+j*.23),d=r*.78*sin(t*pi)
     glow(c,x+cos(a)*d,y+sin(a)*d-48*t,4,cream,v)
    }
    break
   case 'brew':case 'distil':case 'reagent':case 'ferment':
    poison(c,x,y,r,p,v,rich)
    if(a==='distil'||big)spray(c,x,y,r*.8,p,seed,rich)
    if(a==='reagent')whirl(c,x,y,r,p,seed,rich,true,true)
    if(big)shaft(c,x,y,21,161,col,v*.54)
    break
   case 'star':case 'constellation':case 'guide':case 'meteors':
    if(a==='star')flare(c,x,y-24,47,hot,v,p*.39)
    if(a==='constellation'){
     for(let q of f.points||[])astrolabe(c,q.x,q.y,48,v,p*3,21)
    }else if(big){
     if(rich)for(let j=0;j<4;j++){
      const a=seed+j*2.4,d=r*(.52+.38*rnd(seed,j))
      meteor(c,x+cos(a)*d,y+sin(a)*d,23,p*1.44-j*.12,seed+j,true)
     }
     debris(c,x,y,r*.88,p,seed,rich,true)
    }else if(a==='guide')astrolabe(c,x,y,61,v,p*3.1,21)
    break
  }
 }

function cast(c,f,t,rich,still,missile){
  const h=f.hero,b=f.b,s=f.slot,age=f.d-f.life
  if(s===5){
   if(f.art==='field')return true // Rendered continuously by the area, including quiet frames.
   if(t<0)return true
   if(f.art==='dash'){
    const d=hypot(f.b.x-f.x,f.b.y-f.y)
    if(d>0)for(let i=0;i<6;i++){
     const u=sat(t/f.travel-i*.075)
     vapour(c,f.x+(f.b.x-f.x)*u,f.y+(f.b.y-f.y)*u,21,11,f.color,life(t/f.d)*(1-i*.16))
    }
    return true
   }
   if(f.art==='jump'&&h===4){
    lightning(c,f.x,f.y-2,b.x,b.y-9,f.id+floor(t*22),life(age/f.d),rich,.81)
    return true
   }
   if(f.art==='edge'&&(h===0||h===12||h===3)){
    stroke(c,f,0,t/f.travel,rich,still);return true
   }
   if(f.art==='edge'&&[13,16,21].includes(h)){
    silk(c,f,b,life(t/f.d),t,tones[h],rich,16,h===21);return true
   }
   if(f.art==='ice'||f.art==='detonate'||f.art==='mastery'){
    const p=sat(t/(f.d-(f.wait||0))),v=life(p)
    if(f.art==='mastery'){
     seal(c,b.x,b.y,f.r*ease(p*3),whitehot[h],v*.83,-p*.54,8)
     shaft(c,b.x,b.y,13,193,tones[h],v*.84)
     flare(c,b.x,b.y,52,whitehot[h],v)
    }else if(f.art==='ice')crystal(c,b.x,b.y,f.r,p,f.id,rich,6)
    else{
     if(h===19)astrolabe(c,b.x,b.y,f.r*ease(p*3),v,p*4)
     if(h===0)inkSeal(c,b.x,b.y,f.r,v,p)
     if(h===11)bell(c,b.x,b.y,f.r,p,rich,h)
     flare(c,b.x,b.y,71,tones[h],v)
     if(!still)debris(c,b.x,b.y,f.r*.76,p,f.id,rich,true)
    }
    return true
   }
   return false
  }
  if(!s)return false
  if(t<0)return true
  const p=(t-f.travel)/max(.01,f.d-(f.wait||0)-f.travel)
  if(p<.82)delivery(c,f,t,rich,still,missile)
  if(p>=0&&p<.49&&f.art!=='fan'&&f.art!=='edge'&&f.hero!==6&&f.hero!==17){
   const u=p/.49
   if(h===2||f.tiger)slash(c,b.x,b.y-6,min(f.r*.66,66),-.53,u,tones[h],rich,f.tiger)
   else if(!still)impact(c,f,u,false,false)
  }
  return true
 }
 return {cast,floor:floorFX,between,field,fieldAir,actions,family}
}
