'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict')
async function run(){
 const b=await chromium.launch({executablePath:process.env.TESTCHROME||undefined,headless:true})
 try{
  const p=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
  const errs=[]
  p.on('pageerror',e=>errs.push(e.stack))
  await p.goto(process.argv[2]||'http://127.0.0.1:4173/')
  await p.tap('[data-a="settings"]')
  await p.tap('[data-a="pref:sound"]')
  assert.equal(await p.evaluate(()=>prefs.sound),false)
  await p.tap('[data-a="pref:sound"]')
  await p.locator('.volume input[data-change=volume]').fill('46')
  await p.locator('.volume input[data-change=volume]').dispatchEvent('change')
  await p.reload();assert.equal(await p.evaluate(()=>prefs.volume),.46)
  const report=await p.evaluate(async()=>{
   const keys=['tap','shot','spell','bad','big','up','end','lost','alarm','dash','dodge','art','coin','link','streak','capture','forge','ping','seal','siege']
   const sampleRate=32000
   const ac=new OfflineAudioContext(2,sampleRate*86,sampleRate)
   const synth=Sounds.create(ac,()=>Math.random())
   synth.level(1)
   const play=(key,t)=>synth.play(key,0,t)
   keys.forEach((key,i)=>play(key,i*2+.18))
   for(let k=0;k<410;k++){
    const t=41+k/10
    play('shot',t)
    if(k%10===0)play('spell',t)
    if(k%18===0){play('alarm',t);play('dash',t+.12);play('dodge',t+.27)}
    if(k%70===0)for(const key of keys)play(key,t+.4)
   }
   const data=(await ac.startRendering()).getChannelData(0)
   function measure(from,to){
    let peak=0,ss=0
    for(const value of data.subarray(from*sampleRate,to*sampleRate)){
     peak=Math.max(peak,Math.abs(value));ss+=value*value
    }
    const db=v=>v===0?-Infinity:+(20*Math.log10(v)).toFixed(2)
    return {peak:db(peak),rms:db(Math.sqrt(ss/((to-from)*sampleRate)))}
   }
   const pieces=keys.map((v,i)=>[v,measure(i*2,i*2+2)])
   return {pieces,mix:measure(41,83),tail:measure(84,86)}
  })
  assert(report.pieces.every(([,m])=>m.peak>-49&&m.peak<-1))
  assert(report.mix.peak<-1&&report.mix.rms>-55)
  assert(report.tail.peak<-84)
  console.log(report.pieces.length,'cues audible. Stress mix dBFS',report.mix,'tail dBFS',report.tail.peak)
  assert.deepEqual(errs,[])
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
