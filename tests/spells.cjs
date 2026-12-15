'use strict'
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const assert=require('node:assert/strict'),sharp=require('sharp')
const scene=require('./spell-scene.cjs')
const {chromium}=require('playwright')
const webkit=!!process.env.CHECK_WEBKIT
const dir=path.resolve(__dirname,'..','output',process.env.SPELL_DIR||'spell-review')
const url=process.argv[2]||pathToFileURL(path.resolve(__dirname,'..','달등지기.html')).href
const ids=process.env.SPELL_HEROES?process.env.SPELL_HEROES.split(',').map(Number):Array.from({length:23},(_,i)=>i)
;(async()=>{
 const b=webkit?await require(process.env.PW_WEBKIT_DIR||'playwright').webkit.launch():await chromium.launch({executablePath:process.env.TESTCHROME})
 try{
  fs.mkdirSync(dir,{recursive:true})
  const page=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:960,height:540},reducedMotion:process.env.REDUCED?'reduce':'no-preference'})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.goto(url);await page.tap('#start-btn',{timeout:10000})
  await page.evaluate(low=>{paused=true;Painter.resize(!!low)},process.env.LOW)
  const map=[],codes=new Set()
  for(let raw of ids){
   const id=raw===22?12:raw,form=raw===22,images=[]
   for(const slot of [0,1,2,3,4]){
    const info=await page.evaluate(scene.setup,{id,slot,form,moving:slot>0})
    if(slot){
     assert(Math.abs((info.cap-info.mp)-info.spent)<.001,JSON.stringify(info))
     if(!form){assert(!codes.has(info.code),info.code);codes.add(info.code)}
    }
    const f=info.f
    const arrival=Math.ceil(30*(f.travel+(f.wait||0)))
    const tail=Math.round((f.d-f.travel-(f.wait||0))*30)
    const frames=[Math.floor(.52*arrival),arrival+Math.max(1,Math.floor(tail*(slot===4?.26:.31))),arrival+Math.floor(tail*.65)]
    if(f.art==='fan'||f.art==='edge'||id===2&&slot===3)frames[1]=Math.round(arrival*.66)
    const frames64=await page.evaluate(({frames,slot})=>{
     const canvas=document.getElementById('arena')
     let shots=[]
     for(let i=0;i<=Math.max(35,frames[2]+1);i++){
      if(i)m.tick(1/30)
      if(i%3===0||frames.includes(i))Painter.paint(m,me,gestures)
      if(frames.includes(i)){
       const c=document.createElement('canvas');c.width=443;c.height=282
       c.getContext('2d').drawImage(canvas,187,133,443,282,0,0,443,282)
       shots.push(c.toDataURL('image/jpeg',.92).split(',')[1])
      }
     }
     return {shots,life:player().hp,moved:player().x<307||player().y<301}
    },{frames,slot})
    assert(frames64.life>0)
    if(slot)assert(frames64.moved,'movement blocked by '+info.title)
    assert.equal(frames64.shots.length,3)
    for(const [j,s] of frames64.shots.entries())images.push({input:Buffer.from(s,'base64'),left:j*443,top:slot*282})
    map.push([raw,slot,info.hero,info.title||'기본 공격',info.code,arrival,tail])
   }
   await sharp({create:{width:1329,height:1410,channels:3,background:'#182536'}}).composite(images).webp({quality:87}).toFile(path.join(dir,raw+'.webp'))
  }
  fs.writeFileSync(path.join(dir,'casts.json'),JSON.stringify(map,null,1))
  assert.deepEqual(errors,[])
  console.log(webkit?'WebKit':'Chromium',map.length,'attack/ability render sequences with motion and cost checks,',codes.size,'distinct skills, no page errors')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
