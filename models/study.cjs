'use strict'
const sharp=require('sharp'),render=require('./light.cjs'),{miniature}=require('./cast.cjs')
const args=process.argv.slice(2)
const ids=args[0].split(',').map(Number),frames=(args[1]||'0,8,10,11,16').split(',').map(Number)
const d=+args[2]||.79,cols=frames.length,size=165,aa=2
;(async()=>{
 let composite=[]
 for(const [y,id] of ids.entries())for(const [x,f] of frames.entries()){
  const mesh=miniature(id,f)
  const {pixels,clip}=render(mesh,size*aa,d,id>=23?.249:.184,.64)
  const input=await sharp(pixels,{raw:{width:size*aa,height:size*aa,channels:4}}).resize(size).png().toBuffer()
  if(clip)console.log('clip',id,f)
  composite.push({input,left:x*size,top:y*size})
 }
 await sharp({create:{width:size*cols,height:size*ids.length,channels:4,background:'#35454d'}}).composite(composite).png().toFile('output/'+(args[3]||'study')+'.png')
})()
