'use strict'
// Closeups of the same miniatures, with the camera higher for the face and
// shoulder silhouette. Kept independent of the in-game animation cache.
const sharp=require('sharp'),raster=require('./light.cjs'),{miniature}=require('./cast.cjs')
const settings=[
 [.41,1.06,1.09,.42],[.32,.89,1.05,.37],[.425,1.045,1.01,.47],[.458,1.104,.951,.43],
 [.34,.96,1.196,.435],[.47,1.13,.98,.465],[.443,1.14,1.04,.445],[.453,1.065,1.13,.426],
 [.427,.91,.858,.45],[.423,.91,.978,.47],[.426,.917,1.105,.418],[.433,1.046,1.079,.445],
 [.414,1.017,1.064,.447],[.348,.83,1.34,.455],[.474,1.106,1.026,.47],[.486,1.01,1.15,.424],
 [.443,1.096,1.15,.457],[.445,.944,1.11,.47],[.436,1.026,1.02,.42],[.47,1.108,1.14,.384],
 [.464,1.052,.996,.44],[.41,.868,1.048,.461],[.369,.944,1.04,.379],[.376,.899,.868,.4]
]
async function run(){
 const sz=168,w=sz*6,h=sz*4,draw=[]
 for(let i=0;i<24;i++){
  let [s,y,d,x]=settings[i]
  if([0,2,3,5,6,7,14,18,20].includes(i)){d=Math.PI-d;x=1-x}
  const {pixels}=raster(miniature(i,0),sz*3,d,s*1.07,y+.124,x,.3)
  const input=await sharp(pixels,{raw:{width:sz*3,height:sz*3,channels:4}}).resize(sz).png().toBuffer()
  draw.push({input,left:(i%6)*sz,top:Math.floor(i/6)*sz})
 }
 const output=sharp({create:{width:w,height:h,channels:4,background:'#00000000'}}).composite(draw)
 const info=await output.webp({quality:90,effort:5,smartSubsample:true}).toFile('art/mobile/faces.webp')
 console.log(info.size)
 await sharp('art/mobile/faces.webp').flatten({background:'#2d3847'}).resize(720).png().toFile('output/face-preview.png')
}
run().catch(e=>{console.error(e);process.exitCode=1})
