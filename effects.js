'use strict'
// Curved strokes, moving crests and contact bursts. Geometry is generated from
// a compact cast event. A browser rasterizes each motif just once, on demand.
const SpellArt=(()=>{
 const cache=new Map(),tau=Math.PI*2,pi=Math.PI,cos=Math.cos,sin=Math.sin
 const white='#fffde7',ink='#0b1733',gold='#ffc859'
 const clamp=t=>Math.max(0,Math.min(1,t))
 const names=Combat.book.map(v=>v.shape)
 const shadows=['#027f87','#105955','#cb242d','#b95015','#3464ce','#2767af','#d98a12','#af144f','#ba5721','#487d22','#479541','#c05214','#4565a3','#9b398f','#a73923','#1e70d9','#842f88','#ab531f','#d63942','#5d459f','#518733','#9261ad']
 const spin=[5,8,12,13,18,19,21]
 function motif(id,phase=0,tiger=false){
  const sy=tiger?'claw':names[id],key=sy+'-'+phase
  if(cache.has(key))return cache.get(key)
  const b=document.createElement('canvas');b.width=b.height=112
  const c=b.getContext('2d');c.translate(56,56);c.scale(2,2)
  const col=Heroes[id].color,shade=shadows[id]
  c.lineCap='round';c.lineJoin='round'
  const path=(d,a=col,s=ink,w=1.7)=>{
   const p=new Path2D(d)
   if(a){c.fillStyle=a;c.fill(p)}
   if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke(p)}
  }
  const oval=(x,y,r,h,fill,edge=null,w=1.3)=>{
   c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fillStyle=fill;c.fill()
   if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
  }
  const repeat=(n,fn)=>{c.save();for(let i=0;i<n;i++){fn(i);c.rotate(tau/n)}c.restore()}
  const shine=(x,y,r)=>{c.save();c.translate(x,y);c.scale(r,r);path('M0 -1Q0 0 1 0Q0 0 0 1Q0 0 -1 0Q0 0 0 -1',white,null);c.restore()}
  switch(sy){
   case 'ink':
    path('M-24 -14Q-5 -6 4 -12C22 -19 27 9 9 14Q-2 18 -25 6L-8 6L-23 0L-8 -1Z',col,ink,2.6)
    path('M-19 -7Q-3 -1 6 -9Q16 -11 19 -1Q12 -5 7 0Q-4 6 -19 -7M-12 3L12 6L1 10Z',ink,null)
    path('M-7 7Q13 13 18 3Q16 16 -7 7',white,null)
    oval(-16,12,4,2,col,ink);shine(12,-5,6);break
   case 'horn':
    path('M-17 -13L-1 -15L12 -7L18 6L10 15L-8 13L-20 19L-16 4L-23 -5Z',shade)
    path('M-8 -7Q10 -11 22 -23Q19 -6 5 0L-5 7Z',gold)
    path('M-14 -6Q0 -2 8 6L14 13L2 15L-2 8L-12 6Z');oval(3,5,3,2,white)
    path('M-14 -12L-20 -21L-5 -12Z',col);shine(16,-14,5);break
   case 'slash':
    path('M-20 -22Q30 -10 18 10Q12 21 -21 23C7 13 11 0 -20 -22',shade,ink,2)
    path('M-18 -21C36 -4 11 20 -18 22C20 9 7 -8 -18 -21',white,gold,1.5)
    path('M-20 -14Q12 2 -18 14Q-4 0 -20 -14',col,null)
    shine(14,5,6);break
   case 'claw':
    for(const k of [-1,0,1]){
     c.save();c.translate(3-Math.abs(k)*7,k*13)
     path('M-19 -6 Q7 -7 22 2 Q6 -1 -18 6L-10 1Z',white,'#668ed2');c.restore()
    }break
   case 'falcon':{
    const wing=[24,15,7,16][phase]
    for(const d of [-1,1]){
     c.save();c.scale(1,d)
     path('M10 2 Q5 '+(-wing)+' -19 '+(-wing)+' L-10 '+(-wing*.6)+' L-23 '+(-wing*.62)+'L-12 '+(-wing*.27)+'L-18 -4 L-2 3Z',shade)
     path('M7 0 Q5 '+(-wing*.73)+' -16 '+(-wing*.91)+'L-5 '+(-wing*.3)+'L-13 '+(-wing*.44)+'L-2 1Z',col,null)
     c.restore()
    }
    path('M-22 -9L-7 -4Q3 -5 12 -6L23 0L9 5L-7 4L-22 9L-17 0Z',white)
    path('M14 -2L24 0L15 4Z',gold);oval(10,-1,2,2,ink);break}
   case 'bolt':
    path('M-24 7L-3 -14L-1 -6L13 -13L8 -6L25 -4L-3 13L-1 5L-16 13L-10 5Z',col,'#233a84',2)
    path('M-16 6L-1 -8L-5 0L19 -5L1 8L3 1Z',white,null);shine(13,-7,8);break
   case 'frost':
    path('M-22 0L-8 -12L8 -10L24 0L7 11L-9 12Z',shade)
    path('M-22 0L-8 -12L8 -10L24 0L4 2L-6 -4Z',col,white,1)
    path('M-6 -4L24 0L-8 5Z',white,null)
    path('M-7 12L-10 20L5 14L10 7Z',col);shine(5,-10,6);break
   case 'sun':
    repeat(8,i=>path(i%2?'M-3 -7L0 -18L3 -7Z':'M-5 -7L0 -25L5 -7Z',gold,shade,1.2))
    oval(0,0,12,12,col,ink);oval(0,0,9,9,white,shade)
    path('M-6 -5L0 -8L6 -5L5 4L0 8L-5 4Z',gold,shade);shine(0,-1,6);break
   case 'rose':
    repeat(6,()=>path('M-6 1Q-18 -16 -8 -21Q2 -25 10 -15L7 -3Z',shade,ink))
    repeat(5,()=>path('M-1 4Q-14 -4 -8 -14Q-2 -19 10 -7L3 3Z',col,'#852750',1.5))
    oval(0,0,7,7,shade,white);shine(1,0,6);break
   case 'cog':
    repeat(8,()=>path('M-6 -14L-5 -23L5 -23L6 -14Z',gold,ink))
    oval(0,0,18,18,shade,ink,2);oval(0,0,14,14,gold,white)
    repeat(4,()=>oval(0,10,2.4,2.4,shade))
    path('M-8 -5L0 -9L8 -5L8 5L0 9L-8 5Z',shade,ink);oval(0,0,4,4,col,white);break
   case 'root':
    path('M-20 13Q-19 -14 21 -16Q18 12 -10 15Z',col)
    path('M-19 19Q-2 -13 20 -16L10 -7Q-13 9 -13 20Z',shade)
    path('M-11 -5L-17 -20L0 -11M8 9L12 21L17 -1',gold)
    path('M-5 2L9 0M0 -3L-3 -8',null,white);break
   case 'gulp':
    oval(4,-3,16,16,col,ink,2.3);oval(5,1,13,12,shade)
    oval(7,-6,10,9,col);oval(11,-9,6,4,white);oval(-14,10,7,7,col,ink)
    oval(-12,8,3,2,white);oval(-15,-12,5,5,col,ink);shine(16,5,5);break
   case 'drum':
    for(const j of [0,1,2]){c.save();c.translate(13-j*14,0);const v=11+5*j
     c.scale(v/21,v/21);path('M-4 -22Q21 0 -4 22Q5 0 -4 -22',j===0?white:j===1?gold:col,shade,1.4);c.restore()}
    shine(17,0,5);break
   case 'paper':
    path('M-21 5L-6 -18L22 -7L12 21Z',white,ink)
    path('M-16 4L-5 -13L17 -4L9 16Z',null,'#cc5042',2)
    path('M-1 -6L-4 8M-9 -4L6 3L-2 1L8 11M9 -4L5 5',null,'#9b2927',2.5)
    path('M-11 -9L-22 -21L-6 -19Z',gold);break
   case 'silk':
    for(let d of [-1,1]){
     c.save();c.scale(1,d*[1,.65,.26,.67][phase])
     path('M0 1Q-6 -12 16 -22Q25 -8 2 0Q-16 -5 -16 -19Q-2 -19 0 1Z',col)
     path('M3 -3Q5 -14 14 -15Q13 -6 3 -3',shade,null);oval(12,-12,3,4,white);c.restore()
    }oval(0,0,11,3,white,ink);break
   case 'clay':
    path('M-22 -6L-8 -19L10 -15L22 -2L12 16L-8 20L-23 7Z',shade)
    path('M-11 -15L7 -15L18 -5L8 1L-13 -3Z',col,ink)
    path('M-6 2L9 3L6 14L-8 17Z',col,ink)
    path('M-13 -11L2 -11L5 -5L-6 -6Z',gold,null)
    path('M-22 0L-13 6L-9 17M15 -4L14 11',null,white,1.4);break
   case 'tide':
    path('M-20 17Q-10 14 -9 -5Q-5 -24 12 -19Q24 -15 21 0Q17 -8 13 1Q9 20 -20 17',shade)
    path('M-22 15C-3 12 -13 -18 5 -18Q21 -18 20 -5Q8 -13 7 -1Q6 15 -22 15',col,white)
    path('M-15 11Q-5 5 0 -8Q0 7 -15 11',white,null);oval(-14,-11,4,4,white);break
   case 'doll':
    path('M-18 -19L-6 -14L3 -21L13 -14L19 -17L16 5L2 20L-14 12Z',col,ink,2)
    path('M-14 -8L-3 -2L-9 4Z M14 -9L4 -3L9 4Z',shade,ink)
    path('M-5 9Q0 14 7 7',null,ink,2);shine(2,-11,6);break
   case 'bell':
    oval(0,16,6,6,gold,ink);oval(0,-17,5,5,col,ink)
    path('M-21 14L-14 3Q-14 -16 0 -16Q15 -16 14 3L21 14Z',shade)
    path('M-14 6Q-12 -14 0 -14Q7 -13 7 5Z',gold,null)
    path('M-20 13L-18 7L17 7L21 13Z',col,ink)
    shine(-4,-5,8);break
   case 'ball':
    oval(0,0,20,20,white,ink,2)
    repeat(3,()=>path('M0 0Q3 -10 -10 -16Q0 -23 10 -16Q16 -6 0 0',shade,null))
    oval(0,0,7,7,gold,ink);shine(12,-8,5);break
   case 'sand':
    path('M-12 -15Q-12 -4 -3 0Q-11 5 -12 16H12Q11 5 3 0Q12 -5 12 -15Z',col,ink)
    path('M-9 -10L9 -10L0 0Z M0 4L-9 14H9Z',gold,null)
    for(const d of [1,-1]){c.save();c.scale(1,d);path('M-16 -14L-16 -20L16 -20L16 -14Z',gold,ink);c.restore()}shine(1,0,4);break
   case 'potion':
    path('M-14 -12L-7 -19L0 -10C25 -15 26 18 4 19Q-19 16 -9 -6Z',white,ink,2.1)
    path('M-8 3Q-4 -3 4 1L17 -4C27 21 -9 24 -8 3',shade,ink)
    oval(4,7,9,7,col);oval(10,-5,5,2,white)
    path('M-22 -14L-11 -24L-6 -17L-17 -8Z',gold,ink);oval(-15,11,4,4,col,ink);break
   case 'star':
    repeat(4,()=>path('M-7 -2L0 -26L7 -2',gold,shade,1.6))
    oval(0,0,9,9,white,ink);shine(0,0,18);oval(0,0,4,4,'#fff');break
  }
  cache.set(key,b);return b
 }

 // Lit props are a 368 KB sheet for the entire roster. Hand-drawn emblems
 // stay on the touch controls and double as an immediate loading fallback.
 const models=new Image(),objectRow={3:0,13:8,7:16,8:17,12:18,16:19,18:20,19:21,20:22,21:23}
 models.decoding='async';models.src=window.mobileArt?.sorcery||'art/mobile/sorcery.webp'
 function object(c,row,pose,x,y,dim,angle=0){
  if(!models.naturalWidth)return false
  const offset=-dim*.5
  if(angle){c.save();c.translate(x,y);c.rotate(angle);x=y=0}
  c.drawImage(models,(pose&7)*72,row*72,72,72,x+offset,y+offset,dim,dim)
  if(angle)c.restore()
  return true
 }
 function glyph(c,id,x,y,r,a,t,tiger=false,rich=true){
  if(!(r>.6))return
  if(!tiger&&objectRow[id]!=null){
   const wing=id===3||id===13,step=wing?(Math.round(a*4/pi)+8)&7:0
   const pose=Math.floor(t*(wing?29:id===18||id===12?25:id===16?11:18))
   if(object(c,objectRow[id]+step,pose,x,y,r*(wing?2.46:2.04),wing?a-step*pi/4:id===7||id===8?a+2*t:id===16?.18*sin(t*7):0))return
  }
  const frame=(id===3||id===13)?(Math.floor(t*14)&3):0
  const b=motif(id,frame,tiger)
  c.save();c.translate(x,y)
  if(id===17||id===16||id===20)a=sin(t*11)*.21
  else if(spin.includes(id)&&!tiger)a+=t*(id===19?6:10)
  c.rotate(a)
  if(rich&&r>15){
   c.globalAlpha*=.22;c.fillStyle=Heroes[id].color;c.beginPath();c.arc(0,0,r*.98,0,tau);c.fill();c.globalAlpha/=.22
  }
  c.drawImage(b,-r,-r,2*r,2*r);c.restore()
 }
 function dot(c,x,y,r,color){
  if(r<=.2)return
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function ellipse(c,x,y,rx,ry,col,w,start=0,length=tau){
  if(rx<.1||ry<.1||w<=0)return
  c.beginPath();c.ellipse(x,y,rx,ry,0,start,start+length)
  c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 function blade(c,x,y,r,a,w,colour){
  c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(-r*.27,-r)
  c.bezierCurveTo(r*.83,-r*.53,r*.8,r*.38,-r*.37,r)
  c.bezierCurveTo(r*.68-w,r*.33,r*.7-w,-r*.51,-r*.27,-r)
  c.fillStyle=colour;c.fill();c.restore()
 }

 // Baked soft falloffs and seeded flecks. A bolt has its own position, height,
 // shadow and lifetime. No luminous ray stays tethered to the caster.
 const lights=new Map()
 function glow(c,x,y,r,color,alpha=1,aspect=1){
  if(r<=.1||alpha<=.005)return
  let canvas=lights.get(color)
  if(!canvas){
   canvas=document.createElement('canvas');canvas.width=canvas.height=80
   const p=canvas.getContext('2d'),g=p.createRadialGradient(40,40,0,40,40,40)
   g.addColorStop(0,color);g.addColorStop(.2,color+'bc');g.addColorStop(.5,color+'51');g.addColorStop(.74,color+'1a');g.addColorStop(1,color+'00')
   p.fillStyle=g;p.fillRect(0,0,80,80)
   if(lights.size>94)lights.clear()
   lights.set(color,canvas)
  }
  const old=c.globalAlpha
  c.globalAlpha=old*clamp(alpha)
  c.drawImage(canvas,x-r,y-r*aspect,r*2,r*2*aspect);c.globalAlpha=old
 }
 function shape(c,points,col){
  c.beginPath();c.moveTo(points[0],points[1])
  for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1])
  c.closePath();c.fillStyle=col;c.fill()
 }
 function arrow(c,x,y,angle,r,phase,col){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(r,r)
  // Shaft, warm binding, two differently lit planes of the head and flights.
  shape(c,[-43,-1.8,-6,-1.5,-6,1.4,-43,1.7],'#45221a')
  shape(c,[-44,-1.05,-6,-1.08,-6,.32,-44,.09],'#ffc96a')
  shape(c,[-15,-5.8,1,0,-14,5.8,-11,0],'#47607a')
  shape(c,[-16,-5.8,1,0,-11,.25],'#f2f6f8')
  shape(c,[-15,5.8,1,0,-11,.9],'#9ec9cd')
  shape(c,[-42,-.5,-48,-5.1,-39,-5.8,-31,-.7],'#b84a20')
  shape(c,[-43,-1,-46,-5,-42,-5.2,-35,-1],'#ffe7b0')
  shape(c,[-43,.4,-48,4.9,-39,5.4,-31,.5],'#de7e29')
  c.fillStyle='#ffec99';c.fillRect(-19,-1.42,4,3);c.fillRect(-22,-1.36,1,2.72)
  glow(c,-4,0,9,col,.61)
  c.restore()
 }
 function shards(c,x,y,a,r,col){
  c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
  shape(c,[-1.48,0,-.61,-.58,.29,-.39,1.12,.015,-.146,.53,-.94,.37],'#206299')
  shape(c,[-1.26,0,-.61,-.58,.29,-.39,1.12,.015,-.285,.11],col)
  shape(c,[-.68,-.04,1.12,.015,-.21,.46],'#56aff4')
  shape(c,[-.61,-.58,1.12,.015,-.534,-.118],white)
  shape(c,[-1.27,.02,-.59,-.58,-.534,-.118],'#d5ffff')
  c.restore()
 }
 const part=(seed,n)=>Math.abs(sin(seed*5.753+n*93.11))
 function impact(c,f,v,rich,still){
  if(v<0||v>=1||f.miss)return
  const {x,y}=f.b,h=f.hero,dir=Math.atan2(y-f.y,x-f.x),hand=f.melee
  const strong=f.art==='burst'||f.art==='beat'||f.slot!==0&&f.slot!==5
  const a=c.globalAlpha,col=f.color
  const colour=hand&&!f.tiger?(h===9?'#d4ec71':h===2?'#ff7726':'#ffd680'):col
  const range=(strong?1.32:1)*(hand?1.23:1)
  const t=1-v,x0=x-4*cos(dir),y0=y-4*sin(dir)
  const dust=hand||h===8||h===3||h===14
  if(dust){
   const n=rich?5:2
   for(let j=0;j<n;j++){
    const phi=j*2.73+f.id
    const r=11+v*18*part(f.id,j)
    glow(c,x+r*cos(phi),y+9+r*.42*sin(phi)-v*11,(12+12*v)*range,'#c1a480',.6*t,.7)
   }
  }
  c.globalCompositeOperation='lighter'
  glow(c,x0,y0,(34+16*v)*range,colour,t*t*.94)
  glow(c,x0,y0,16*t*range,white,t)
  if(!still)for(let i=0,n=rich?strong?15:10:5;i<n;i++){
   const phi=dir+4.37*i+f.id,amount=part(f.id,i)
   const d=(.3+.8*amount)*(9+43*(1-t*t))*range
   const sx=x0+cos(phi)*d,sy=y0+sin(phi)*d*.71-(12+11*amount)*sin(v*pi)+14*v*v
   c.globalAlpha=a*(1-v*v)
   const radius=(.3+1.71*part(i,3))*t
   if(h===5&&i%3===1)shards(c,sx,sy,phi+v*3,2+4*t,col)
   else if(dust||h===4){
    c.save();c.translate(sx,sy);c.rotate(phi+v*.84)
    shape(c,[-(2+5*amount)*t,0,0,-radius,2+3*t,0,-2,radius],i%2?colour:white)
    c.restore()
   }else dot(c,sx,sy,1.52*radius,i%2?col:white)
   if(rich&&i%3===0)glow(c,sx,sy,7*t,colour,.83)
  }
  c.globalCompositeOperation='source-over';c.globalAlpha=a
 }
 function sweep(c,f,u,rich,reduced){
  if(u<.765||u>1.46||reduced)return
  const v=(u-.765)/.695,amp=sin(v*pi),h=f.hero
  const a=Math.atan2(f.b.y-f.y,f.b.x-f.x)
  const x=f.b.x,y=f.b.y
  const direct=[1,9,10,14].includes(h)&&!f.tiger
  if(direct){
   if(h===1||h===14)glow(c,x-13*cos(a),y-13*sin(a),18,f.color,amp*.56)
   return
  }
  const n=f.tiger?3:h===2&&f.art?2:1
  const radius=h===2?52:f.tiger?28:31
  c.save()
  for(let j=0;j<n;j++){
   const phi=a+.41*(f.id%2?1:-1)
   const cross=(v-.57)*1.51
   c.save();c.translate(x-8*cos(a),y-8*sin(a));c.rotate(phi);c.translate(j*6,cross*radius*.56)
   c.rotate(.46*cross)
   const cut=c.createLinearGradient(0,-radius,0,radius)
   cut.addColorStop(0,f.color+'00');cut.addColorStop(.46,f.color+'c4');cut.addColorStop(.79,white);cut.addColorStop(1,f.color+'00')
   c.globalCompositeOperation='lighter';c.globalAlpha*=.74*amp
   c.beginPath();c.moveTo(-29,-radius);c.quadraticCurveTo(21,0,-18,radius*.78)
   c.quadraticCurveTo(10,3,-29,-radius);c.fillStyle=cut;c.fill()
   if(rich)glow(c,-6,1,22,f.color,.4,1.5)
   c.restore()
  }
  c.restore()
 }
 function missile(c,f,t,rich,reduced,offset=0,delay=0){
  t-=delay
  if(t<0)return
  const h=f.hero,a=Math.atan2(f.b.y-f.y,f.b.x-f.x)+offset
  const dist=Math.hypot(f.b.x-f.x,f.b.y-f.y)
  const pet=f.art==='pet'||f.art==='summon',auto=f.slot===0,edge=f.art==='edge'||f.art==='fan'
  const u=t/f.travel,g=clamp(u)
  const life=f.d-(f.wait||0)-delay,v=(t-f.travel)/Math.max(.06,life-f.travel)
  const dx=cos(a),dy=sin(a),alpha=c.globalAlpha
  if(f.melee){
   sweep(c,f,u,rich,reduced)
   if(!f.miss)impact(c,f,v,rich,reduced)
   return
  }
  const col=f.color,arrowShot=h===3&&auto
  const r=pet?5:auto?(f.art?13:10):f.slot===5?11:edge?Math.min(26,Math.max(17,f.r*.46)):17
  const launch=Math.min(dist*.27,pet?6:auto?35:21)
  const z0=pet?9:!auto?11:h===18?29:22
  const rise=(reduced||edge||h===4)?0:Math.min(72,dist*(h===18||h===20?.37:arrowShot?.085:h===3?.265:.095))
  const slope=u=>(dist-launch)*u+launch
  const height=u=>z0*(1-u)+4*u*(1-u)*rise
  const pos=u=>[f.x+dx*slope(u),f.y+dy*slope(u)-height(u)]
  const [x,y]=pos(g),dir=Math.atan2(dy*(dist-launch)+z0-4*(1-2*g)*rise,dx*(dist-launch))
  if(dist>2&&u<1.05){
   glow(c,x,y+height(g)+12,Math.min(24,r*1.5),'#081020',.62,.36)
   if(!arrowShot)glow(c,x,y+height(g)+9,r*3.38,col,.34,.6)
  }

  if(!reduced&&v<.54){
   const n=pet?3:arrowShot?5:rich?edge?19:13:6
   for(let j=n;j>0;j--){
    const age=j/n,travel=u-age*Math.min(.82,(edge?.157:arrowShot?.05:.094)/f.travel)
    if(travel<0||travel>=1)continue
    const [px,py]=pos(travel),s=part(f.id,j),theta=f.id+j*4.21
    const spray=(edge?r*1.04:r*.9)*(age*.93+.22)*s
    const sx=px+cos(theta)*spray,sy=py+sin(theta)*spray-age*age*8
    c.globalAlpha=alpha*(1-age*age)*clamp(1-2*v)
    if(arrowShot){dot(c,sx,sy,1+1.2*(1-age),'#e9af62');continue}
    if(h===0||h===7||h===16){
     glow(c,sx,sy,r*(1.6-age*.5),h===0?'#071e21':h===7?'#81244c':'#38183c',.99)
     if(j%3!==0)dot(c,sx,sy,1.1+r*(.3+.19*s)*(1-age),h===0?'#06272e':'#9d2348')
    }else if(h===5&&j%3===1){
     shards(c,sx,sy,dir+.34*sin(theta),r*(.29+.24*s),col)
    }else if(h===11||h===17){
     if(j%3===1)ellipse(c,sx,sy,6+age*13,6+age*13,col+'83',2,dir-.9,1.8)
    }else if(h===15||h===10)glow(c,sx,sy,r*(1.26-age),col,.9)
    else glow(c,sx,sy,r*(1.77-age),shadows[h],.89)
    if(j%2===1&&rich){
     c.globalCompositeOperation='lighter'
     glow(c,sx,sy,r*.83,col,.83)
     dot(c,sx,sy,1.3+1.04*s,white)
     c.globalCompositeOperation='source-over'
    }
   }
  }
  c.globalAlpha=alpha
  if(arrowShot){
   if(!f.miss||v<0){
    c.globalAlpha*=1-clamp(v*2.4)
    const stick=Math.max(0,v)*9
    arrow(c,x+cos(dir)*stick,y+sin(dir)*stick,dir,1.01,g,col)
    c.globalAlpha=alpha
   }
  }else if(u<1){
   c.globalCompositeOperation='lighter'
   glow(c,x,y,r*(edge?2.2:2.55),col,h===0?.53:1)
   c.globalCompositeOperation='source-over'
   if(h===4)bolt(c,f,dir,x,y,Math.min(slope(g),r*3.42),r*.97,t)
   if(h===0){
    dot(c,x,y,r*.92,'#082124');glow(c,x,y,r*.86,'#2e9c8b',.54)
    for(let j=0;j<3;j++)ellipse(c,x,y,r*(.86+j*.14),r*(.86+j*.14),j===1?white:col,2+j*.46,t*21+j*2.2,1.6)
    dot(c,x+r*.29,y-r*.32,r*.235,white)
   }else if(h===5){
    shards(c,x,y,dir,r*1.12,col)
    if(!auto)for(let j of [-1,1])shards(c,x-19*dx+12*dy*j,y-19*dy-12*dx*j,dir+j*.22,.71*r,col)
   }else if(h===11){
    for(const i of [1,.76,.52])ellipse(c,x,y,r*1.5*i,r*1.5*i,white,2.5,dir-1.23,2.46)
   }else if([3,7,8,9,12,13,16,17,18,19,20,21].includes(h)&&!pet){
    glyph(c,h,x,y,r*1.47,dir,t,f.tiger,false)
    c.globalCompositeOperation='lighter'
    glow(c,x+dx*4,y+dy*4,r*.82,col,.47);c.globalCompositeOperation='source-over'
   }else{
    glow(c,x,y,r*1.37,shadows[h],.96)
    c.globalCompositeOperation='lighter'
    for(let j=0;j<4;j++){
     const a=t*24+pi*.5*j
     glow(c,x+.33*r*cos(a),y+.35*r*sin(a),r*.97,col,.96)
    }
    glow(c,x,y,r*.72,white);c.globalCompositeOperation='source-over'
   }
   if(h===2&&f.slot!==0){
    for(const j of [-1,1])blade(c,x-5*dx,y-5*dy,r*1.5,dir+.55*j,6,j<0?'#ff712a':gold)
   }
  }
  if(!edge&&(auto&&f.land||f.slot===5))impact(c,f,v,rich&&!pet,reduced)
  
 }
 function bolt(c,f,a,x,y,span,w,t){
  const seed=Math.floor(24*t)+f.id
  c.save();c.translate(x,y);c.rotate(a)
  c.beginPath();c.moveTo(0,0)
  for(let i=1;i<=7;i++){
   const dx=-span*i/7,dy=sin(seed*i+25*i)*w*.55
   c.lineTo(dx,dy)
   if(i===3){c.lineTo(dx+3,dy-w*.9);c.lineTo(dx-w*2,dy-w*1.6);c.moveTo(dx,dy)}
  }
  c.lineWidth=w*.51;c.strokeStyle='#447bec99';c.stroke()
  c.lineWidth=Math.max(3,w*.26);c.strokeStyle='#80dfff';c.stroke()
  c.lineWidth=Math.max(1.6,w*.14);c.strokeStyle=white;c.stroke();c.restore()
 }
 const stage=makeRituals({glow,shape,dot,ellipse,shards,glyph,white,gold,shadows,arrow,impact})
 function draw(c,ev,me,rich=true,reduced=false){
  let f=ev
  if(ev.type!=='cast'){
   if(ev.type==='riposte'&&ev.b){
    const p=1-ev.life/ev.d,fx={...ev,slot:5,hero:ev.hero??0,art:'burst'}
    if(p>=0)impact(c,fx,p,rich,reduced)
    return
   }
   const hazard=ev.type==='slash'&&ev.color==='#ff8868'
   const id=hazard?2:ev.type==='slash'?3:ev.color==='#66ffae'?9:ev.color==='#df95ff'?20:4
   f={...ev,slot:5,hero:id,travel:ev.d*.64,art:hazard?'edge':ev.type==='dash'?'dash':ev.color==='#6bdffe'?'jump':'echo'}
  }
  const own=f.owner==null||f.owner===me
  const t=f.d-f.life-(f.wait||0)
  if(!f.b)return
  if(!rich&&!own&&f.slot===5&&f.art==='field')return
  c.save()
  if(!own)c.globalAlpha=rich?.68:.52
  if(f.slot===5&&f.art==='field')c.globalAlpha*=.72
  const detail=rich&&own&&!reduced
  if(!stage.cast(c,f,t,detail,reduced,missile)&&t>=0){
   if(f.melee||Math.hypot(f.b.x-f.x,f.b.y-f.y)>=5)missile(c,f,t,detail,reduced)
   else impact(c,f,t/f.d,detail,reduced)
  }
  c.restore()
 }
 return {draw,glyph,motif,stage,object}
})()
