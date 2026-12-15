'use strict'
// Small animated objects in flight. These share material and lighting rules
// with the character models. Each row is a pose or direction strip, not a logo.
const sharp=require('sharp'),path=require('node:path')
const {sculpt,add,lerp,rot,at,pi,tau,zero}=require('./sculpt.cjs')
const raster=require('./light.cjs')
const {cos,sin,abs,min,max,round}=Math
const gilt='+ec9f34',steel='+5d6883',sun='+ffe38a',glow='*b5ffff',cream='~fff3d2',dark='21162e'
function object(id,idx){
 const {orb,lathe,panel,strip,place,rod,tube,jewel,block,band,facets}=sculpt()
 const t=idx*tau/8
 const sides=fn=>{for(let s of [-1,1])fn(s)}
 const ray=(p,q,w,col)=>rod(p,q,w,.001,col,7)
 const spoke=(n,a,fn)=>{for(let j=0;j<n;j++)place(zero,a+j*tau/n,0,0,()=>fn(j))}
 if(id==='falcon'){
  const bend=.69*sin(t)+.23
  const back='823b24',tips='442028',ruf='ce7832'
  place(zero,0,-sin(t)*.08,0,()=>{
   // Torso, tail fan, white mantle, warm hood, eyes, curved ivory beak.
   orb([.04,0,0],[.59,.254,.195],back)
   orb([.19,0,-.06],[.45,.227,.18],cream)
   for(let i=-2;i<=2;i++){
    const d=i*.14
    const p=[-.34,0,0],q=[-1.06+.05*abs(i),d,.13]
    rod(p,q,.122,.079,tips)
    band(p,q,.64,.76,.109,cream)
   }
   orb([.48,0,.13],[.33,.274,.251],cream)
   orb([.63,0,.225],[.227,.211,.167],cream)
   tube([[.66,0,.12],[.94,0,.09],[1.018,0,0],[.978,0,-.109]],[.109,.089,.04,.005],gilt)
   sides(s=>{
    orb([.696,.19*s,.199],.071,dark)
    orb([.73,.236*s,.213],.024,sun)
    ray([.67,.16*s,.267],[.29,.24*s,.18],.049,cream)
    place([.24,.125*s,.05],-.12*s,0,s*bend,()=>{
     const wrist=[-.04,s*.66,.018]
     // A second hinge on the wrist gives a delayed downbeat.
     rod(zero,wrist,.194,.179,ruf)
     place(wrist,-.17*s,0,s*(.43*cos(t)-.19),()=>{
      for(let j=0;j<9;j++){
       const from=[.03-j*.056,s*.074,-.005*j]
       const tip=[-.26-.104*j,s*(.84-.057*j+.07*cos(j*1.8)),.005]
       const end=lerp(from,tip,.78)
       rod(from,end,.127-.005*j,.063,tips,8)
       band(from,tip,.33,.61,.107-j*.004,cream)
       ray(end,tip,.068,tips)
       ray([from[0],from[1],.069],[tip[0]*.68,tip[1]*.62,.096],.098,j%2?'e29244':ruf)
      }
     })
     for(let j=0;j<6;j++){
      const p=[-.088,s*.089*j,.059],q=[-.67-.026*j,.055+s*.082*j,-.016]
      rod(p,q,.135,.074,back)
      band(p,q,.64,.78,.104,'ebac67')
     }
    })
    rod([-.02,s*.29,-.044],[-.37,s*.37,-.118],.051,.032,gilt)
   })
  })
 }
 if(id==='moth'){
  orb(zero,[.468,.12,.116],'4b2152');orb([.28,0,0],.16,'842463')
  sides(s=>{
   tube([[.29,.04*s,0],[.61,.28*s,.14],[.69,.49*s,.13]],[.035,.027,.014],gilt)
   orb([.67,.49*s,.149],.057,'*ffabe3')
   place([0,s*.045,.07],s*.12,0,s*(.96*sin(t)+.18),()=>{
    for(let j=0;j<2;j++){
     const tip=[j?-.79:.39,(j?.62:1.04)*s,j?-.1:.04]
     const p=lerp(zero,tip,.69)
     rod(zero,p,.21,.31,'6e275d')
     ray(p,tip,.32,'8b256d')
     rod([0,0,.056],add(p,[0,0,.05]),.14,.293,'f16eb7')
     orb(add(p,[0,0,.3]),[.18,.17,.043],sun)
     orb(add(p,[0,0,.342]),[.12,.11,.03],'903897')
     orb(add(p,[0,0,.38]),.054,glow)
    }
   })
  })
 }
 if(id==='rose'){
  place(zero,t*.2,.27,.14,()=>{
   for(let j=0;j<3;j++){
    const d=.41-j*.131
    spoke(7-j,.61*j,()=>{
     place([d,0,.05+.115*j],0,.54*j-.34,0,()=>{
      const a=j===0?'7e153e':j===1?'be1251':'f33a67'
      orb(zero,[.37,.33,.118],a)
      orb([.13,0,.042],[.29,.31,.087],j?'ff6589':'ea2457')
      tube([[.22,-.21,.1],[.361,-.09,.127],[.39,.095,.126],[.27,.222,.112]],[.01,.028,.024,.005],'ff91a1')
     })
    })
   }
   spoke(4,0,()=>ray([0,0,-.11],[.921,0,.09],.155,'5f951d'))
   jewel([0,0,.46],.12,gilt)
  })
 }
 if(id==='gear'){
  place(zero,t*.125,-.26,-.33,()=>{
   lathe(zero,[[-.179,.41],[-.11,.68],[.1,.68],[.152,.51]],gilt)
   lathe(zero,[[.152,.55],[.174,.55],[.19,.42]],steel)
   spoke(8,0,()=>{
    block([.71,0,0],[.29,.247,.24],sun)
    orb([.49,0,.211],.061,sun)
   })
   jewel([0,0,.26],.274,'*52eeff')
  })
 }
 if(id==='paper'){
  place(zero,t,-.18,-.3,()=>{
   block(zero,[1.14,.66,.042],cream)
   block([0,0,.03],[.95,.53,.022],'c42827')
   block([0,0,.047],[.85,.42,.017],cream)
   block([.03,0,.07],[.75,.078,.022],'b12c3a')
   block([0,.055,.07],[.141,.323,.021],'b12c3a')
   for(let s of [-1,1])ray([-.49,0,0],[-.918,s*.17,.08],.074,gilt)
  })
 }
 if(id==='mask'){
  place(zero,1.04+.29*sin(t),.46,0,()=>{
   lathe(zero,[[-.71,.18,.1,.13],[-.27,.34,.52],[.23,.42,.64],[.59,.25,.44],[.66,.16,.19]],'8f3e8e',9)
   lathe([.21,0,0],[[-.67,.09,.07,.09],[-.19,.21,.52],[.26,.3,.57],[.52,.223,.37]],'f7cee9',9)
   sides(s=>{
    ray([0,.35*s,.23],[-.12,.71*s,.79],.24,gilt)
    rod([.508,.082*s,.01],[.4,.451*s,.23],.121,.064,'54123c')
    rod([.536,.139*s,.069],[.468,.351*s,.184],.056,.032,'*ff4081')
   })
   tube([[.397,-.278,-.21],[.456,0,-.37],[.397,.278,-.21]],[.032,.054,.03],'7e1458')
   jewel([.526,0,.35],.107,'*ff3577')
  })
 }
 if(id==='ball'){
  place(zero,t*.45,t,0,()=>{
   orb(zero,.693,cream,20,12)
   spoke(3,0,()=>lathe(zero,[[-.6,.2,.09,.29],[-.32,.3,.2,.39],[0,.31,.24,.426],[.32,.29,.2,.39],[.59,.2,.081,.31]],'e12b3c'))
   sides(s=>orb([0,0,s*.67],[.3,.3,.111],gilt))
  })
 }
 if(id==='time'){
  place(zero,t*.47,.28*sin(t),.19,()=>{
   sides(s=>{
    rod([0,0,.047*s],[0,0,.55*s],.097,.331,'b7c7ff')
    rod([0,0,.494*s],[0,0,.578*s],.392,.432,sun)
    rod([0,0,.578*s],[0,0,.641*s],.421,.311,gilt)
   })
   spoke(3,0,()=>rod([.374,0,-.51],[.374,0,.51],.042,.042,gilt))
   orb(zero,.157,'*fff09a')
  })
 }
 if(id==='vial'){
  place(zero,t*.28,.69*cos(t),.8*sin(t),()=>{
   orb([0,0,-.17],[.571,.571,.534],'286e53',12,9)
   lathe(zero,[[-.55,.35],[-.31,.583],[.02,.592],[.113,.483]],'85df32')
   lathe(zero,[[.124,.507],[.32,.23],[.59,.226],[.62,.302],[.7,.291]],'+e4edbc')
   rod([0,0,.69],[0,0,.866],.195,.21,'b56932')
   rod([0,0,.54],[0,0,.665],.299,.299,gilt)
   orb([.3,.49,.03],.115,glow)
   orb([.397,.423,-.126],.062,glow)
  })
 }
 if(id==='star'){
  place(zero,t*.24,-.57,-.33,()=>{
   spoke(6,t*.25,j=>ray(zero,[j%2?.61:.857,0,0],.204,sun))
   jewel(zero,.35,'*ffea81');orb([0,0,.25],.21,'*fffde9')
  })
 }
 if(id==='tower'||id==='drone'){
  const air=id==='drone'
  if(!air){
   lathe(zero,[[-.57,.61],[-.42,.71],[-.31,.57],[-.23,.34],[.09,.35]],steel,8)
   lathe(zero,[[-.44,.71],[-.3,.661],[-.27,.56]],gilt,8)
   spoke(4,pi*.25,()=>{
    block([.48,0,-.25],[.19,.21,.52],gilt)
    jewel([.48,0,.013],.103,glow)
   })
  }else{
   orb(zero,[.52,.52,.44],steel)
   rod(zero,[0,0,.65],.081,.056,gilt)
   place([0,0,.578],t*.5,0,0,()=>block(zero,[1.72,.13,.061],sun))
   sides(s=>orb([0,.51*s,.12],[.28,.17,.2],gilt))
  }
  place(zero,1.17+(air?.17*sin(t):t),0,0,()=>{
   lathe(zero,[[-.13,.41],[.25,.48],[.49,.35],[.64,.12]],gilt,10)
   orb([0,0,.58],.181,'*22e9ff')
   rod([.22,0,.22],[.86,0,.24],.217,.19,steel)
   band([0,0,.24],[.83,0,.24],.77,.96,.234,sun)
   orb([.855,0,.24],.097,glow)
  })
 }
 if(id==='warrior'){
  place(zero,t+.14,0,0,()=>{
   const terr='bd4f27',soft='ee863f'
   sides(s=>{
    rod([0,.18*s,-.36],[.12,.26*s,-.77],.152,.126,'54323a')
    block([.14,.26*s,-.81],[.32,.27,.157],terr)
    rod([0,.42*s,.12],[.24,.46*s,-.25],.175,.129,soft)
    orb([.02,.43*s,.144],[.232,.215,.196],terr)
   })
   lathe(zero,[[-.49,.42],[-.08,.34],[.13,.45],[.255,.215]],terr,8)
   lathe(zero,[[-.24,.392],[-.112,.375]],gilt,8)
   block([.09,0,.44],[.442,.53,.48],soft)
   block([.32,0,.496],[.054,.48,.082],dark)
   sides(s=>orb([.343,.125*s,.51],.058,'*ffc04c'))
   lathe([0,0,.55],[[0,.39],[.09,.307],[.224,.13],[.386,.11]],'66202a',9)
   block([.336,.505,-.13],[.161,.564,.735],terr)
   jewel([.42,.486,.04],.134,sun)
   rod([.227,-.472,-.56],[.45,-.45,.666],.048,.041,'552221')
   ray([.45,-.45,.66],[.48,-.43,.94],.113,gilt)
  })
 }
 return facets
}
module.exports=object

if(require.main===module)(async()=>{
 const names=['falcon','moth','rose','gear','paper','mask','ball','time','vial','star','tower','drone','warrior']
 const size=72,W=size*8,H=size*(names.length+14),aa=size*3
 const sheets=[]
 let row=0
 for(const name of names){
  const bird=name==='falcon'||name==='moth',sy=bird?.73:.66
  const mesh=Array.from({length:8},(_,j)=>object(name,j))
  const angles=bird?Array.from({length:8},(_,k)=>k*pi/4):[.44]
  let extent=0
  for(const a of angles)for(const frame of mesh)for(const tri of frame)for(const [x,y,z] of tri.slice(0,3)){
   const dx=cos(a)*x-sin(a)*y,dy=sy*(sin(a)*x+cos(a)*y)-sqrt1(sy)*z
   extent=max(extent,abs(dx),abs(dy))
  }
  const scale=.47/extent
  for(const a of angles){
   for(let j=0;j<mesh.length;j++){
    const {pixels,clip}=raster(mesh[j],aa,a,scale,.5,.5,sy)
    if(clip)throw Error(name)
    const input=await sharp(pixels,{raw:{width:aa,height:aa,channels:4}}).resize(size,size).png().toBuffer()
    sheets.push({input,top:size*row,left:size*j})
   }
   row++
  }
 }
 const out=path.resolve(__dirname,'..','art','mobile','sorcery.webp')
 const info=await sharp({create:{width:W,height:H,channels:4,background:'#00000000'}}).composite(sheets).webp({quality:86,alphaQuality:89,effort:5}).toFile(out)
 console.log(W,H,info.size)
 await sharp(out).flatten({background:'#16313b'}).resize(408).png().toFile(path.resolve(__dirname,'..','output','sorcery.png'))
})().catch(e=>{console.error(e);process.exitCode=1})
function sqrt1(s){return Math.sqrt(1-s*s)}
