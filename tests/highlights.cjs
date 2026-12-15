'use strict'
const {chromium}=require('playwright'),{spawn}=require('node:child_process')
const {once}=require('node:events'),{pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs')
const {setup}=require('./spell-scene.cjs')
const ffmpeg=process.env.FFMPEG||'output/toolchain/ffmpeg.exe'
const scenes=[[3,0],[2,0],[0,3],[2,1],[5,1],[13,2],[20,3],[4,4],[5,4],[6,4],[21,4]]
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.TESTCHROME})
 try{
  const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:960,height:540},deviceScaleFactor:1})
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.goto(process.argv[2]||pathToFileURL(path.resolve('달등지기.html')).href)
  await p.tap('#start-btn')
  const cues=[]
  const frames=60,fps=30
  const ff=spawn(ffmpeg,['-y','-hide_banner','-loglevel','error','-f','mjpeg','-r',String(fps),'-i','pipe:0','-c:v','libx264','-pix_fmt','yuv420p','-crf','19','output/highlight-video.mp4'],{stdio:['pipe','inherit','inherit']})
  const end=once(ff,'close')
  let idx=0
  for(const [id,slot] of scenes){
   const v=await p.evaluate(setup,{id,slot,label:true,gather:11,lv:12})
   const {wait=0,travel,f:x}=v.f
   cues.push([idx*2+.28,id,slot,wait,travel])
   const a=await p.evaluate(({v,frames})=>{
    const src=document.querySelector('#arena'),c=document.createElement('canvas')
    c.width=960;c.height=540;const g=c.getContext('2d')
    const out=[]
    for(let j=0;j<frames;j++){
     if(j>=9)m.tick(1/30)
     Painter.paint(m,me,gestures);g.drawImage(src,0,0,960,540)
     const grad=g.createLinearGradient(0,0,0,123)
     grad.addColorStop(0,'#081222ed');grad.addColorStop(1,'#08122200')
     g.fillStyle=grad;g.fillRect(0,0,960,123)
     g.fillStyle='#fff2cf';g.font='bold 26px "Malgun Gothic",system-ui'
     g.fillText(v.hero+' · '+v.title,29,49)
     g.fillStyle='#b9dcf4';g.font='bold 16px "Malgun Gothic",system-ui'
     g.fillText(v.slot?Skills.slots[v.slot-1]:'기본 공격',29,76)
     g.textAlign='right';g.fillStyle='#ece1bc';g.fillText('달등지기 1.3',931,46);g.textAlign='left'
     out.push(c.toDataURL('image/jpeg',.92).split(',')[1])
    }
    return out
   },{v,frames})
   for(let f of a)if(!ff.stdin.write(Buffer.from(f,'base64')))await once(ff.stdin,'drain')
   idx++
  }
  ff.stdin.end();if((await end)[0]!==0)throw Error('video encoder failed')
  const total=scenes.length*2
  const data=await p.evaluate(async ({cues,total})=>{
   const rate=32000,ac=new OfflineAudioContext(2,total*rate,rate)
   const mix=Sounds.create(ac);mix.level(.86);mix.music.adjust(.65)
   mix.music.change('boss')
   for(let t=0;t<total;t+=.186)mix.music.advance(t)
   for(const [t,hero,slot,wait,flight] of cues){
    mix.play(slot?'cast':'release',-.24,t+(slot?0:wait),{hero,slot})
    mix.play(slot?'finish':'land',.21,t+wait+flight,{hero,slot,heavy:true})
   }
   const pcm=await ac.startRendering(),l=pcm.getChannelData(0),r=pcm.getChannelData(1)
   const wav=new Uint8Array(44+l.length*4),d=new DataView(wav.buffer)
   for(const [i,s] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']])for(let j=0;j<s.length;j++)wav[i+j]=s.charCodeAt(j)
   d.setUint32(4,wav.length-8,true);d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,2,true)
   d.setUint32(24,rate,true);d.setUint32(28,rate*4,true);d.setUint16(32,4,true);d.setUint16(34,16,true);d.setUint32(40,l.length*4,true)
   for(let i=0;i<l.length;i++){d.setInt16(44+i*4,l[i]*32767,true);d.setInt16(46+i*4,r[i]*32767,true)}
   return await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(new Blob([wav]))})
  },{cues,total})
  fs.writeFileSync('output/highlight-audio.wav',Buffer.from(data,'base64'))
  if(errors.length)throw Error(errors.join('\n'))
  const mix=spawn(ffmpeg,['-y','-hide_banner','-loglevel','error','-i','output/highlight-video.mp4','-i','output/highlight-audio.wav','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart','달등지기-스킬시연.mp4'],{stdio:'inherit'})
  if((await once(mix,'close'))[0]!==0)throw Error('audio mux failed')
  console.log('22 seconds, 11 real game renders with synchronized effects and score')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
