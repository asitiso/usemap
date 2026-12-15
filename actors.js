'use strict'
// Directional miniature renderer. Only the chosen cast plus three shared grunt
// sheets are decoded. Atlas origin metadata keeps feet planted through lunges.
const Figures=(()=>{
 const {cos,sin,atan2,abs,max,min,round,PI:pi}=Math
 const turns=pi/4,angles=theta=>(round(theta/turns)+8)&7
 const images=new Map(),units=[34,31,34,35,31,36,35,35,34,34,34,34,34,34,33,33,34,34,34,34,33,30,32,19,16,22]
 const enemyFrame=[0,1,2,3,4,5,6,7,7,7,8,9,9,10,10,10,11]
 const heights=[21,20,20,21,20,19,21,21,21,20,15,20,20,21,21,20,21,19,17,21,20,21,21,13,9,16]
 const dim=[1,.968,.887,.73,.52,.21,0]
 function get(id){
  const def=MotionSheets[id];if(!def)return
  if(!images.has(id)){
   const img=new Image();img.decoding='async';img.src=window.mobileArt?.[def.filename]||'art/mobile/'+def.filename+'.webp'
   images.set(id,{...def,img,offsets:atob(def.ox)})
  }
  return images.get(id)
 }
 function warm(id){
  get(id);if(id===12)get(22)
  for(const v of [23,24,25])get(v)
 }
 function limit(ids){
  const needed=new Set(ids)
  if(needed.has(12))needed.add(22)
  for(const id of images.keys())if(id<23&&!needed.has(id))images.delete(id)
 }
 let shadow
 function foot(c,x,y,width,sx){
  if(!shadow){
   shadow=document.createElement('canvas');shadow.width=112;shadow.height=60
   const b=shadow.getContext('2d');b.scale(1,60/112)
   const g=b.createRadialGradient(56,56,0,56,56,56)
   g.addColorStop(0,'#0c0e1adb');g.addColorStop(.49,'#0e0a1995');g.addColorStop(1,'#10112700')
   b.fillStyle=g;b.fillRect(0,0,112,112)
  }
  c.drawImage(shadow,x-width*.48*sx,y-width*.21,width*sx,width*.48)
 }
 function draw(c,id,frame,angle,x,y,sc,scale=1,noShadow=false){
  const s=get(id)
  if(!s?.img.naturalWidth)return false
  const a=angles(angle),i=id>=23?enemyFrame[frame]:frame,index=(a*s.cols+i)*2
  const px=scale*units[id]/(s.sz*s.scale),bottom=y+heights[id]*scale
  const w=s.sz*px,ox=s.offsets.charCodeAt(index),oy=s.offsets.charCodeAt(index+1)
  if(!noShadow)foot(c,x,bottom,(id===24?39:id===23?32:id===25?50:[1,4,10,13,21,22].includes(id)?89:72)*scale,sc)
  c.drawImage(s.img,s.sz*i,s.sz*a,s.sz,s.sz,x-ox*px*sc,bottom-oy*px,w*sc,w)
  return true
 }
 function player(c,p,m,sc,shrink,still){
  const id=p.form&&p.hero===12?22:p.hero,close=Combat.profile(p).reach<=110
  let a=p.yaw??(p.face===-1?pi:pi*.25),q=0,x=p.x,y=p.y
  const s=p.swing&&p.swingLen?Math.max(0,1-p.swing/p.swingLen):1
  if(p.dash){
   a=atan2(p.dash.target.y-p.dash.start.y,p.dash.target.x-p.dash.start.x);q=3
   }else if(p.anim&&(!p.swing||s<.30||s>.66||p.spell===4)){
   const progress=1-p.anim/(p.castLen||.22)
   a=p.castDir??a
   if(close&&p.spell===1||id===2&&p.spell===3){
    q=progress<.17?7:progress<.38?9:progress<.68?10:progress<.85?11:13
    const surge=still?0:sin(progress*pi)*(id===1?17:id===9?9:14)
    x+=surge*cos(a);y+=surge*sin(a)
   }else q=progress<(p.spell===4?.42:.32)?14:15
  }else if(p.swing>0){
   a=p.swingDir??a
   q=s<.15?7:s<.30?8:s<(close?.43:.34)?9:s<.60||p.struck>0?10:s<.75?11:s<.88?12:13
   if(!still){
    const reach=[1,22,14].includes(id)?62:id===2?70:56
    const maxForward=close?min(34,max(-9,(p.swingDist||60)-reach)):0
    const lunge=close?maxForward*([-.13,-.2,.18,1,.83,.46,.1][q-7]||0):0
    x+=lunge*cos(a);y+=lunge*sin(a)
   }
  }else if(p.flinch>.22)q=16
  else if(p.to){a=atan2(p.to.y-p.y,p.to.x-p.x);q=1+Math.floor(p.walk/12)%6}
  if(!still&&[4,13,15,16,19,21].includes(id))y+=sin(m.t*3+p.i)*2.4
  return draw(c,id,q,a,x,y,sc,shrink?.77:1)
 }
 function mob(c,e,t,sc,rich,still){
  const id=23+e.type,attack=e.cool>1.32&&e.lunge!=null
  const a=attack?e.lunge:atan2(270-e.y,480-e.x)
  const strike=e.flash>0&&e.flash<=.143,running=!(e.stun||e.root||e.held)
  const walk=1+Math.floor((e.slow?.54:1)*t*(e.type===1?17:e.type===2?9:12)+e.id)%6
  const f=strike?16:attack?e.cool>1.55?10:e.cool>1.44?11:13:running?walk:0
  const r=still?0:strike?sin(pi*e.flash/.15)*(e.type===2?5:9):attack?(e.cool-1.32)*14:0
  const ang=strike?e.knock||0:a
  return draw(c,id,f,a,e.x+cos(ang)*r,e.y+sin(ang)*r,sc,1,!rich)
 }
 function fall(c,f,u,sc){
  if(u>.94)return
  const a=f.knock||0,d=21*(1-(1-u)**3)
  c.save();c.translate(f.x+cos(a)*d,f.y+sin(a)*d-u*(1-u)*36)
  c.rotate((cos(a)>0?1:-1)*u*1.42)
  c.globalAlpha*=dim[Math.min(6,Math.floor(u*7))]
  draw(c,23+f.body,16,a+pi,0,0,sc,1-u*.28,true);c.restore()
 }
 return {warm,limit,player,mob,draw,fall,foot,images}
})()
