'use strict'
// OfflineAudioContext renders the exact browser score and attack engine.
// node tests/score.cjs [URL] [out file] [score|stress|check]
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
const rate=32000
function wave(data){
 const head=Buffer.alloc(44)
 head.write('RIFF');head.writeUInt32LE(data.length+36,4);head.write('WAVEfmt ',8)
 head.writeUInt32LE(16,16);head.writeUInt16LE(1,20);head.writeUInt16LE(2,22)
 head.writeUInt32LE(rate,24);head.writeUInt32LE(rate*4,28)
 head.writeUInt16LE(4,32);head.writeUInt16LE(16,34);head.write('data',36)
 head.writeUInt32LE(data.length,40)
 return Buffer.concat([head,data])
}
async function run(){
 const [url='http://127.0.0.1:4173/',file='output/score.wav',mode='score']=process.argv.slice(2)
 const b=await chromium.launch({executablePath:process.env.TESTCHROME||undefined,headless:true})
 const chunks=[],errors=[]
 try{
  const p=await b.newPage({hasTouch:true,viewport:{width:854,height:393}})
  p.on('pageerror',err=>errors.push(err.message))
  await p.exposeFunction('pushBytes',chunk=>chunks.push(Buffer.from(chunk,'base64')))
  await p.goto(url);await p.waitForFunction(()=>Art.images.every(a=>a.naturalWidth))
  const tests=mode==='stress'?[['watch',24],['horde',16],['boss',16],['siege',10]]:mode==='check'?[['check',1]]:[['hall',8],['watch',24],['horde',8],['boss',16],['siege',16],['won',4]]
  for(const [scene,bars] of tests){
   const report=await p.evaluate(async({scene,bars,rate,mode})=>{
    let seed=871
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const check=mode==='check',battle=mode==='stress'
    const dt=Score.duration(scene),len=check?22*5*1.3+2:dt*bars+(scene==='won'?2.2:.03)
    const ac=new OfflineAudioContext(2,Math.ceil(rate*len),rate)
    const mix=Sounds.create(ac,rand)
    mix.level(check?1:.78);mix.music.adjust(check?0:battle?.71:.88)
    if(!check){
     mix.music.change(scene)
     for(let j=0;j<bars;j++)mix.music.advance(j*dt)
    }
    let cases=[]
    if(battle){
     let seq=0
     for(let t=.05;t<len-.44;t+=.345){
      const hero=Math.floor(seq/8)%22,pan=Math.sin(seq*.47)*.71
      const f={hero,slot:0,heavy:seq%3===0}
      mix.play('release',pan,t,f);mix.play('land',pan,t+.153,f)
      if(seq%4===0){
       const what={hero,slot:seq%16/4+1}
       mix.play('cast',pan,t+.19,what);mix.play('finish',pan,t+.32,what)
      }
      if(seq%13===1)mix.play('alarm',0,t+.22)
      if(seq%13===2)mix.play('dash',.4,t)
      seq++
     }
    }else if(check){
     for(let hero=0;hero<22;hero++)for(let slot=0;slot<5;slot++){
      const t=(hero*5+slot)*1.3+.021
      if(!slot){
       mix.play('release',0,t,{hero,slot});mix.play('land',0,t+.186,{hero,slot})
      }else{
       const f={hero,slot}
       mix.play('cast',0,t,f);mix.play('finish',0,t+.22,f)
      }
      cases.push([hero,slot,t])
     }
    }
    const buffer=await ac.startRendering()
    const l=buffer.getChannelData(0),r=buffer.getChannelData(1)
    const pcm=new Int16Array(l.length*2);let max=0,s=0
    for(let i=0;i<l.length;i++){
     max=Math.max(max,Math.abs(l[i]),Math.abs(r[i]))
     s+=l[i]*l[i]+r[i]*r[i]
     pcm[2*i]=Math.round(l[i]*32767);pcm[2*i+1]=Math.round(r[i]*32767)
    }
    const misses=[]
    for(const [hero,slot,t] of cases){
     let peak=0
     for(let i=Math.floor(t*rate);i<(t+.6)*rate;i++)peak=Math.max(peak,Math.abs(l[i]))
     if(peak<.008)misses.push([hero,slot])
    }
    const data=new Uint8Array(pcm.buffer)
    for(let start=0;start<data.length;start+=524288){
     let str=''
     for(let j=start;j<Math.min(start+524288,data.length);j+=16384)str+=String.fromCharCode(...data.subarray(j,j+16384))
     await window.pushBytes(btoa(str))
    }
    return {bars:mix.music.state().bar,seconds:len.toFixed(2),peak:(20*Math.log10(max)).toFixed(2),rms:(10*Math.log10(s/l.length*.5)).toFixed(2),misses}
   },{scene,bars,rate,mode})
   console.log(scene,JSON.stringify(report))
   if(scene!=='check')assert.equal(report.bars,bars)
   assert.deepEqual(report.misses,[]);assert(+report.peak< -1&&+report.rms> -49)
  }
  assert.deepEqual(errors,[])
  fs.writeFileSync(file,wave(Buffer.concat(chunks)))
 }finally{await b.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
