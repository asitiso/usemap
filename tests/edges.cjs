'use strict'
// Synthetic layout fixture for the hardest-to-tap static targets. One real
// touch per layout then exercises the browser's coarse-pointer hit expansion.
const {chromium}=require('playwright'),{webkit}=require(process.env.PW_WEBKIT_DIR||'playwright')
const assert=require('node:assert/strict')
const url=process.argv[2]||'http://127.0.0.1:4173/'
const sizes=[[568,320],[640,280],[640,360],[720,320],[844,390],[926,428],[1024,768],[1280,720],[390,844],[360,640],[320,568]]
async function check(type,executablePath){
 const b=await type.launch({headless:true,executablePath})
 const p=await b.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
 const errors=[],bad=[],taps=[]
 let samples=0
 p.on('pageerror',e=>errors.push(e.message))
 try{
  await p.goto(url)
  await p.waitForFunction(()=>Art.images.every(i=>i.naturalWidth))
  await p.evaluate(()=>{prefs.full=false;window.domTap=null;window.addEventListener('pointerdown',e=>domTap=e.target.closest('button')?.id||e.target.nodeName,true)})
  await p.tap('[data-a=drills]');await p.tap('[data-a="practice:3"]')
  await p.evaluate(()=>{paused=true;player().potion=1;player().item=7})
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});await p.waitForTimeout(90)
   for(const left of [false,true]){
    const info=await p.evaluate(left=>{
     prefs.left=left;pref();paused=true
     const rect=canvas.getBoundingClientRect(),portrait=innerHeight>innerWidth,errors={}
     const atPoint=q=>document.elementFromPoint(portrait?rect.right-rect.width*q.y/540:rect.x+q.x*rect.width/960,portrait?rect.y+q.x*rect.height/960:rect.top+q.y*rect.height/540)
     const tally=(kind,q)=>{
      const b=atPoint(q)?.closest('button')
      if(!b)return
      const k=kind+' '+(b.id||b.dataset.a?.split(':')[0]||'other')
      const x=errors[k]||(errors[k]=[0,Math.round(q.x),Math.round(q.y)])
      x[0]++
     }
     let count=0
     for(let i=0;i<360;i+=3){
      const a=i*Math.PI/180,X=Math.cos(a),Y=Math.sin(a)
      const ring=r=>({x:480+306*r*X,y:270+159*r*Y})
      const loc={x:480+285*X,y:270+174*Y}
      if(loc.y<155&&Math.abs(loc.x-480)<110)loc.x=loc.x<480?335:625
      const real=Tactics.site(loc,'mirror'),copy=Tactics.site({x:960-loc.x,y:540-loc.y},'mirror')
      Object.assign(m.mob.find(e=>e.kind==='gate3'),real);Object.assign(m.mob.find(e=>e.kind==='double'),copy);updateHUD()
      tally('real',real);tally('copy',copy);count+=2
     }
     const bar=document.getElementById('targetbar')
     bar.hidden=true
     for(let i=0;i<360;i+=3){
      const a=i*Math.PI/180
      for(const [name,r] of [['tower',1.17],['wild',.94]]){
       tally(name,Tactics.site({x:480+306*r*Math.cos(a),y:270+159*r*Math.sin(a)},name));count++
      }
     }
     bar.hidden=false
     const r=document.getElementById('tech').getBoundingClientRect()
     const x=Math.round(portrait?r.right+5:r.x+r.width/2),y=Math.round(portrait?r.y+r.height/2:r.y-5)
     return {errors,count,x,y}
    },left)
    samples+=info.count
    if(Object.keys(info.errors).length)bad.push({width,left,errors:info.errors})
    const {x,y}=info
    const id=await p.evaluate(({x,y})=>{
     if(document.elementFromPoint(x,y)!==canvas)return null
     const q=world({clientX:x,clientY:y}),h=player()
     Object.assign(h,{x:480,y:240,to:null,pursuit:null,techCD:0,target:0,auto:60,inv:20,death:0,cool:[0,0,0]})
     const e=m.boss('fort',q,5000,'탑',{aux:true,post:0,pulse:8,size:33})
     m.posts=[{...q,id:e.id,captured:false,shot:0}]
     m.mob=m.mob.filter(t=>t.kind==='gate3'||t.kind==='double'||t.id===e.id)
     for(const a of m.mob)if(a!==e){a.x=400;a.y=175}
     window.domTap=null;paused=false;return e.id
    },{x,y})
    assert(id,'Need an exposed point for the input test')
    await p.touchscreen.tap(x,y)
    const [actual,tech,raw]=await p.evaluate(()=>{paused=true;const u=player();return [u.target,u.techCD,domTap]})
    if(id!==actual||tech>0)bad.push({width,left,id,actual,tech,raw,x,y})
    taps.push(raw)
   }
  }
  assert.deepEqual(errors,[])
  console.log(type.name(),samples,'static targets,',taps.length,'touches and',taps.filter(k=>k==='tech').length,'redirected by browser.',bad.length,'layouts to fix.')
  if(bad.length)throw Error(JSON.stringify(bad.slice(0,7)))
 }finally{await b.close()}
}
;(async()=>{await check(chromium,process.env.TESTCHROME);if(process.argv.includes('--webkit'))await check(webkit,process.env.TESTWEBKIT)})().catch(e=>{console.error(e);process.exitCode=1})
