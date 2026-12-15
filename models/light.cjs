'use strict'
// Orthographic software rasterizer for baked animation. Screen-space contact
// shade, warm key, cool edge lighting, metallic and luminous materials. No GPU
// or platform-specific DCC dependency at runtime or during builds.
const {cos,sin,hypot,max,min,abs,floor,ceil,pow,round}=Math
const samples=new Map()
function paint(name){
 if(samples.has(name))return samples.get(name)
 const hex=parseInt(name.slice(-6),16),type=name.length===7?name[0]:''
 const material=[hex>>16,(hex>>8)&255,hex&255,type==='+'?1:0,type==='*'?1:0,type==='~'?1:0]
 samples.set(name,material);return material
}
function raster(faces,size,angle,scale=.253,base=.665,center=.5,sy=.57){
 const len=size*size,z=new Float32Array(len).fill(-1e5),material=new Array(len)
 const ca=cos(angle),sa=sin(angle),cy=Math.sqrt(1-sy*sy),S=size*scale
 const projected=new Map()
 function proj(p){
  if(projected.has(p))return projected.get(p)
  const a=ca*p[0]-sa*p[1],b=sa*p[0]+ca*p[1]
  const v=[size*center+a*S,base*size+(b*sy-p[2]*cy)*S,(b*cy+p[2]*sy)*S]
  projected.set(p,v);return v
 }
 for(const face of faces){
  const a=proj(face[0]),b=proj(face[1]),c=proj(face[2])
  const mat=paint(face[3])
  const x=a[0],y=a[1],dx=b[0]-x,dy=b[1]-y,ex=c[0]-x,ey=c[1]-y,s=dx*ey-ex*dy
  if(abs(s)<.00005)continue
  const x0=max(0,ceil(min(x,b[0],c[0]))),x1=min(size-1,floor(max(x,b[0],c[0])))
  const y0=max(0,ceil(min(y,b[1],c[1]))),y1=min(size-1,floor(max(y,b[1],c[1])))
  const u=ey/s,v=-ex/s,w=-dy/s,l=dx/s
  for(let j=y0;j<=y1;j++){
   let h=(x0-x)*u+(j-y)*v,k=(x0-x)*w+(j-y)*l
   for(let i=x0;i<=x1;i++,h+=u,k+=w){
    if(h<-.0001||k<-.0001||h+k>1.0001)continue
    const d=a[2]+h*(b[2]-a[2])+k*(c[2]-a[2]),index=j*size+i
    if(d>z[index]){z[index]=d;material[index]=mat}
   }
  }
 }
 const pixels=Buffer.alloc(len*4)
 const quant=x=>min(255,max(0,round(x)))
 const offsets=[]
 for(const r of [.014,.036,.073]){
  for(let i=0;i<9;i++){
   const theta=6.283*i/9+44*r
   offsets.push([round(size*r*cos(theta))+size*round(size*r*sin(theta)),.6/(size*r)])
  }
 }
 let clip=false
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const n=y*size+x,d=z[n];if(d< -1e4)continue
  if(!x||!y||x===size-1||y===size-1)clip=true
  const m=material[n]
  const left=z[n-1],right=z[n+1],up=z[n-size],down=z[n+size]
  function derivative(a,b){
   if(a==null||abs(d-a)>4)return b==null||abs(b-d)>4?0:b-d
   if(b==null||abs(b-d)>4)return d-a
   return (b-a)*.5
  }
  const dx=derivative(left,right),dy=derivative(up,down)
  const nz=1/Math.sqrt(1+dx*dx+dy*dy),nx=-dx*nz,ny=-dy*nz
  let occ=0,edge=0
  for(let j=0;j<offsets.length;j++){
   const idx=n+offsets[j][0],dz=(z[idx]-d)*offsets[j][1]
   if(dz>.24)occ+=min(1,dz)
   if(j<9&&dz< -1.2)edge++
  }
  const ambient=max(.42,1-occ*.038)
  const dot=max(0,-.48*nx-.78*ny+.405*nz)
  const rim=pow(max(0,.79*nx-.48*ny+.18*nz),2)
  const metal=m[3],light=m[4],silk=m[5]
  const spec=pow(max(0,-nx*.32-ny*.51+nz*.796),metal?13:22)*(metal?132:19)
  const glint=metal*(.5+.5*sin(8*ny+2*nz))**8*45
  const key=.47+.79*dot+.13*(-ny)+.095*rim+light*.47
  const tint=ambient*max(.69,1-edge*.047)
  const jitter=(sin(13*x+19*y)*cos(x*3+y*17))*4
  const sky=rim*(metal?108:63)+(edge>1&&ny<0?edge*4:0)
  const curve=(n*4)
  const shine=(spec+glint+light*33+silk*dot*16)*ambient
  pixels[curve]=quant(m[0]*key*tint+shine+sky*.38+jitter)
  pixels[curve+1]=quant(m[1]*(key-.017)*tint+.94*shine+.71*sky+jitter)
  pixels[curve+2]=quant(m[2]*(key+.16-.28*dot)*tint+.8*shine+sky+6+jitter)
  pixels[curve+3]=255
 }
 return {pixels,clip}
}
module.exports=raster
