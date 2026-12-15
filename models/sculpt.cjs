'use strict'
// Offline miniature sculptor. Units face local +X, +Y is the character's
// right hand and Z is up. A joint is a rigid 3D frame, never a deformed image.
const {sin,cos,sqrt,hypot,PI:pi}=Math,tau=pi*2
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const mul=(a,r)=>[a[0]*r,a[1]*r,a[2]*r]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>mul(a,1/(hypot(...a)||1))
const lerp=(a,b,t)=>add(mul(a,1-t),mul(b,t))
const basis=[[1,0,0],[0,1,0],[0,0,1]],zero=[0,0,0]
const at=(p,r,az,elev=0)=>add(p,[r*cos(az)*cos(elev),r*sin(az)*cos(elev),r*sin(elev)])
const rot=(p,yaw,pitch=0,roll=0)=>{
 let [x,y,z]=p
 ;[y,z]=[cos(roll)*y-sin(roll)*z,sin(roll)*y+cos(roll)*z]
 ;[x,z]=[cos(pitch)*x-sin(pitch)*z,sin(pitch)*x+cos(pitch)*z]
 return [x*cos(yaw)-y*sin(yaw),x*sin(yaw)+y*cos(yaw),z]
}
function sculpt(){
 let origin=zero,axes=basis
 const facets=[]
 function pos(x,y,z){
  const [f,r,u]=axes
  return [origin[0]+x*f[0]+y*r[0]+z*u[0],origin[1]+x*f[1]+y*r[1]+z*u[1],origin[2]+x*f[2]+y*r[2]+z*u[2]]
 }
 function place(p,yaw,pitch,roll,fn,scale=1){
  const old=origin,frame=axes
  origin=pos(...p)
  axes=basis.map(v=>{
   const [x,y,z]=rot(v,yaw,pitch,roll)
   return mul(add(add(mul(frame[0],x),mul(frame[1],y)),mul(frame[2],z)),scale)
  })
  fn();origin=old;axes=frame
 }
 function tri(a,b,c,color){facets.push([a,b,c,color])}
 function patch(a,b,c,d,col){tri(a,b,c,col);tri(c,d,a,col)}
 const panel=(list,col)=>{
  const pts=list.map(q=>pos(...q))
  for(let i=2;i<pts.length;i++)tri(pts[0],pts[i-1],pts[i],col)
 }
 function loft(rings,color,n=10,finish=true){
  if(finish){
   const top=rings.at(-1),base=rings[0]
   for(let j=1;j<n-1;j++){
    tri(base[0],base[j],base[j+1],color)
    tri(top[0],top[j+1],top[j],color)
   }
  }
  for(let i=1;i<rings.length;i++){
   const a=rings[i-1],b=rings[i]
   for(let j=0;j<n;j++){const k=(j+1)%n;patch(a[j],a[k],b[k],b[j],color)}
  }
 }
 function lathe(p,slices,col,n=12,offset=0){
  const rings=slices.map(([z,rx,ry=rx,ox=0,oy=0])=>{
   const ring=[]
   for(let i=0;i<n;i++){
    const a=tau*i/n+offset
    ring.push(pos(p[0]+ox+rx*cos(a),p[1]+oy+ry*sin(a),p[2]+z))
   }
   return ring
  })
  loft(rings,col,n)
 }
 function orb(p,r,col,n=10,steps=6){
  const [x,y,z]=typeof r==='number'?[r,r,r]:r
  const slices=[]
  for(let i=0;i<=steps;i++){
   const a=pi*i/steps
   slices.push([-z*cos(a),Math.max(.001,x*sin(a)),Math.max(.001,y*sin(a))])
  }
  lathe(p,slices,col,n)
 }
 function block(p,size,col,b=.14){
  const [x,y,z]=mul(size,.5),d=Math.min(x,y,z)*b,ring=[]
  for(const [z1,o] of [[-z,d],[-z+d,0],[z-d,0],[z,d]]){
   const u=x-o,v=y-o
   ring.push([[u,v-d],[u-d,v],[-u+d,v],[-u,v-d],[-u,-v+d],[-u+d,-v],[u-d,-v],[u,-v+d]].map(([a,h])=>pos(p[0]+a,p[1]+h,p[2]+z1)))
  }
  loft(ring,col,8)
 }
 function tube(points,radii,color,n=8){
  const tangents=points.map((q,i)=>unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)])))
  let last=Math.abs(tangents[0][2])>.8?[1,0,0]:[0,0,1]
  const rings=points.map((p,i)=>{
   const z=tangents[i],x=unit(cross(last,z)),y=unit(cross(z,x));last=y
   const r=typeof radii==='number'?radii:radii[i],rx=Array.isArray(r)?r[0]:r,ry=Array.isArray(r)?r[1]:r
   const ring=[]
   for(let j=0;j<n;j++){
    const a=tau*j/n,u=rx*cos(a),v=ry*sin(a)
    ring.push(pos(p[0]+x[0]*u+y[0]*v,p[1]+x[1]*u+y[1]*v,p[2]+x[2]*u+y[2]*v))
   }
   return ring
  })
  loft(rings,color,n)
 }
 const rod=(a,b,r,s,col,n=9)=>tube([a,b],[r,s],col,n)
 const band=(a,b,x,y,r,c)=>rod(lerp(a,b,x),lerp(a,b,y),r,r,c,10)
 const jewel=(p,r,col)=>lathe(p,[[-r*1.15,.001],[0,r],[r*.9,.48*r],[1.16*r,.001]],col,6)
 function strip(list,c,rim,w=.018){
  for(let i=1;i<list.length;i++)panel([...list[i-1],list[i][1],list[i][0]],c)
  if(rim)for(const j of [0,1])tube(list.map(v=>v[j]),w,rim,5)
 }
 return {facets,place,orb,block,rod,tube,band,lathe,panel,jewel,strip}
}
module.exports={sculpt,add,sub,mul,lerp,rot,unit,at,pi,tau,zero}
