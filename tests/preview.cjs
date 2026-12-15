'use strict'
// A real-time touch walkthrough in the standalone game. The overlay and the
// audio fork below live only in the recording process, outside the game.
const {chromium}=require('playwright'),{once}=require('node:events'),{spawn}=require('node:child_process')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
const {observe}=require('./touch-run.cjs')
const ffmpeg=process.env.FFMPEG||'output/toolchain/ffmpeg.exe'
const uri=process.argv[2]||pathToFileURL(path.resolve('output/verify/달등지기.html')).href
const prefix='output/preview'
const sleep=t=>new Promise(resolve=>setTimeout(resolve,t))
function showInput(){
 const tracks=new Map()
 function dot(x,y,size){
  const d=document.createElement('i')
  d.setAttribute('aria-hidden','true')
  d.style.cssText='position:fixed;z-index:2147483646;pointer-events:none;left:'+x+'px;top:'+y+'px;box-sizing:border-box;border-radius:50%;background:#fff8c15e;border:2px solid white;box-shadow:0 0 0 1px #05142677,0 2px 9px #0b192688;width:'+size+'px;height:'+size+'px;transform:translate(-50%,-50%)'
  document.body.append(d)
  return d
 }
 const fade=d=>{d.animate([{opacity:1,scale:1},{opacity:0,scale:1.26}],{duration:375}).onfinish=()=>d.remove()}
 addEventListener('pointerdown',e=>{tracks.set(e.pointerId,dot(e.clientX,e.clientY,28))},true)
 addEventListener('pointermove',e=>{
  const d=tracks.get(e.pointerId)
  if(!d)return
  d.style.left=e.clientX+'px';d.style.top=e.clientY+'px'
  fade(dot(e.clientX,e.clientY,7))
 },true)
 for(const kind of ['pointerup','pointercancel'])addEventListener(kind,e=>{
  const d=tracks.get(e.pointerId)
  if(d){fade(d);tracks.delete(e.pointerId)}
 },true)
 // Route an additional copy of the synthesized soundtrack to a file. No microphone.
 const connect=AudioNode.prototype.connect
 AudioNode.prototype.connect=function(dest,...args){
  const result=connect.call(this,dest,...args)
  if(dest===this.context.destination&&!window.gameRecord){
   const output=this.context.createMediaStreamDestination()
   connect.call(this,output)
   const audio=new MediaRecorder(output.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:128000}),chunks=[]
   const done=new Promise(resolve=>audio.onstop=resolve)
   audio.ondataavailable=e=>chunks.push(e.data)
   const from=(performance.timeOrigin+performance.now())/1000
   audio.start(500)
   window.gameRecord=async()=>{
    audio.stop();await done
    const bytes=new Uint8Array(await new Blob(chunks).arrayBuffer())
    let encoded=''
    for(let i=0;i<bytes.length;i+=16384)encoded+=String.fromCharCode(...bytes.subarray(i,i+16384))
    return {from,data:btoa(encoded)}
   }
  }
  return result
 }
}
async function capture(){
 const browser=await chromium.launch({executablePath:process.env.TESTCHROME,headless:true})
 const errors=[],frames=[],actions=[]
 try{
  const page=await browser.newPage({hasTouch:true,isMobile:true,deviceScaleFactor:1,viewport:{width:1160,height:540},screen:{width:1160,height:540}})
  page.setDefaultTimeout(5500)
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(showInput)
  await page.goto(uri)
  await page.waitForFunction(()=>Art.images.every(e=>e.naturalWidth))
  // Stay in the fixed capture viewport. A headless fullscreen change resizes the screencast surface.
  await page.evaluate(()=>{prefs.full=false})
  const cdp=await page.context().newCDPSession(page)
  cdp.on('Page.screencastFrame',({data,metadata,sessionId})=>{
   cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
   const time=metadata.timestamp
   if(!time||frames.length&&time-frames.at(-1).time<.021)return
   frames.push({time,image:Buffer.from(data,'base64')})
  })
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x,y,id:1,radiusX:1,radiusY:1}]})
  const drag=async(a,b)=>{
   await touch('Start',a.x,a.y)
   for(let i=1;i<=6;i++){
    await sleep(33);await touch('Move',a.x+(b.x-a.x)*i/6,a.y+(b.y-a.y)*i/6)
   }
   await sleep(105);await touch('End')
  }
  const menu=async(name,hold=640)=>{
   await page.tap('[data-a="'+name+'"]:visible')
   await sleep(hold)
  }
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:1160,maxHeight:540,everyNthFrame:1})
  await sleep(300)
  await menu('select:0',1280)
  await menu('drills',1220)
  await menu('practice:9',980)
  await menu('mission',580)
  await menu('keep',690)
  await menu('fortify:0:2',500)
  await menu('orders',700)
  await menu('aid:1',470)
  if(await page.evaluate(()=>!!menu))await menu('close',330)
  await page.tap('#left [data-a=status]');await sleep(810)
  await menu('trait:2',480)
  if(await page.evaluate(()=>!!menu))await menu('close',350)
  let end,last
  const began=Date.now()
  while(Date.now()-began<128000){
   const v=await page.evaluate(observe)
   if(v.state!=='play'){end=v;break}
   const name=v.event||(v.stage===3?'sweep':null)
   if(name&&last!==name){console.log('target',name,v.t,'health',v.hp);last=name}
   if(v.id==='menu'){await menu('close');continue}
   if(v.pos){
    actions.push([v.t,v.id])
    if(v.id==='ult')await drag(v.pos,v.more)
    else if(v.id==='run')await drag({x:400,y:178},v.pos)
    else await page.touchscreen.tap(v.pos.x,v.pos.y)
   }
   await sleep(v.pos?370:120)
  }
  await sleep(2850)
  const until=await page.evaluate(()=>(performance.timeOrigin+performance.now())/1000)
  await cdp.send('Page.stopScreencast')
  const audio=await page.evaluate(()=>gameRecord())
  assert.deepEqual(errors,[])
  assert.equal(end?.state,'won',end?.reason)
  assert.equal(end.sweep.remaining,0)
  assert(actions.some(a=>a[1]==='ult'))
  fs.writeFileSync(prefix+'.webm',Buffer.from(audio.data,'base64'))
  const stats={from:frames[0].time,until,length:until-frames[0].time,audioDelay:audio.from-frames[0].time,frames:frames.length,
    result:end.reason,blocks:end.blocks,sweep:end.sweep.total,actions}
  fs.writeFileSync(prefix+'.json',JSON.stringify(stats,null,2))
  console.log('recorded',frames.length,'frames',stats.length,'s, audio offset',stats.audioDelay,stats.result)
  assert(Math.abs(stats.audioDelay)<5)
  return {frames,stats}
 }finally{await browser.close()}
}
async function encode({frames,stats}){
 const target=prefix+'.mp4'
 const ff=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','mjpeg','-framerate','30','-i','pipe:0',
  '-itsoffset',String(stats.audioDelay),'-i',prefix+'.webm','-c:v','libx264','-profile:v','high','-crf','20',
  '-pix_fmt','yuv420p','-threads','3','-preset','fast','-c:a','aac','-b:a','128k','-ar','48000','-t',String(stats.length),
  '-movflags','+faststart','-metadata','title=달등지기 · 월식문 돌파',target],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const closing=once(ff,'close')
 let i=0
 for(let k=0;k<stats.length*30;k++){
  const t=stats.from+k/30
  while(i+1<frames.length&&frames[i+1].time<t+1/60)i++
  if(!ff.stdin.write(frames[i].image))await once(ff.stdin,'drain')
 }
 ff.stdin.end()
 assert.equal((await closing)[0],0)
 assert(fs.statSync(target).size>200000)
 console.log('verified',target,fs.statSync(target).size)
}
capture().then(encode).catch(e=>{console.error(e);process.exitCode=1})
