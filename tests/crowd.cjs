'use strict'
// Real pointer events in a packed arena, using the same offline HTML as the APK.
// Measures JS and browser timing on this host. This is not a phone or display benchmark.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
const uri=process.argv[2]||pathToFileURL(path.resolve('달등지기.html')).href
async function run(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.TESTCHROME||undefined})
 const summary=[],errors=[]
 try{
  for(const low of process.env.CROWD_LOW==='1'?[true]:process.env.CROWD_LOW==='0'?[false]:[false,true]){
   const page=await browser.newPage({hasTouch:true,isMobile:true,deviceScaleFactor:Number(process.env.CROWD_DPR)||2,viewport:{width:844,height:390}})
   page.on('pageerror',e=>errors.push(e.stack))
   await page.goto(uri);await page.waitForFunction(()=>Art.images.every(a=>a.naturalWidth))
   const cdp=await page.context().newCDPSession(page)
   await cdp.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CROWD_RATE)||4})
   const touch=(type,...pts)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pts.map(([x,y],i)=>({id:i+1,x,y,radiusX:1,radiusY:1}))})
   await page.evaluate(low=>{
    prefs.low=low;prefs.full=false;prefs.vibe=false;pref()
    m=new Battle([{hero:0}],{seed:44});enter()
    m.mob=[];m.spawnIn=55;m.timers=[];m.invade=8
    // Use the official training rule so the test observes a full sample instead of timing out at 10 s.
    m.drill={n:0,start:0,until:60,title:'crowd'}
    m.schedule=8
    const p=player()
    p.xp=Tactics.xp.at(-1)
    for(let i=0;i<200;i++){
     const v=m.grunt(i%3,(i+m.rand())/200,.21+.76*m.rand())
     // Keep the presentation load constant and keep a densely occupied screen.
     v.hp=v.max=1e8;v.speed=3
    }
    advanceTime(60)
    window.probe={interval:[],live:[],up:[],missed:[],latency:[],logic:[],paint:[],sawTech:false,sawUlt:false,quit:false}
    const draw=Painter.paint
    Painter.paint=(...a)=>{const t=performance.now();draw(...a);probe.paint.push(performance.now()-t)}
    const tick=m.tick.bind(m)
    m.tick=(...a)=>{const t=performance.now();tick(...a);probe.logic.push(performance.now()-t)}
    let prev=0
    requestAnimationFrame(function sample(){
     const t=performance.now()
     if(prev)probe.interval.push(t-prev)
     probe.live.push(m.live)
     if(player().techCD>0)probe.sawTech=true
     if(player().cool[2]>0)probe.sawUlt=true
     prev=t
     if(!probe.quit)requestAnimationFrame(sample)
    })
    addEventListener('pointerup',e=>{
     if(e.target.id!=='arena')return
     const q=world(e),dest=player().to,ts=e.timeStamp
     probe.up.push(!!dest&&Math.hypot(q.x-dest.x,q.y-dest.y)<2)
     if(!probe.up.at(-1))probe.missed.push({time:m.t,dest,q,hero:player().hero})
     requestAnimationFrame(()=>probe.latency.push(performance.now()-ts))
    })
   },low)
   const box=async id=>{const r=await page.locator('#'+id).boundingBox();return [r.x+r.width/2,r.y+r.height/2]}
   const tech=await box('tech'),ult=await box('moon')
   await page.waitForTimeout(370)
   await page.tap('#aim')
   await page.tap('#aux')
   for(let i=0;i<12;i++){
    const a=[410,175],b=[i%2?228:595,118+34*(i%4)]
    await touch('Start',a)
    if(i===1||i===4){
     const t=i===1?tech:ult
     await touch('Start',a,t)
     await touch('Move',b,[t[0]-53,t[1]-26])
    }else await touch('Move',b)
    await touch('End')
    await page.waitForTimeout(140)
   }
   await page.waitForTimeout(260)
   const stats=await page.evaluate(()=>{
    probe.quit=true
    const pct=(a,n)=>Math.round([...a].sort((x,y)=>x-y)[Math.floor(a.length*n)]*10)/10
    return {low:prefs.low,canvas:[canvas.width,canvas.height],minLive:Math.min(...probe.live),maxLive:Math.max(...probe.live),
     seconds:+m.t.toFixed(2),frames:probe.interval.length,medianFrameMs:pct(probe.interval,.5),p95FrameMs:pct(probe.interval,.95),
     drawCallMs:pct(probe.paint,.5),simCallMs:pct(probe.logic,.5),missed:probe.missed,
     nextFrameMs:probe.latency.map(x=>Math.round(x)),moveOK:probe.up.filter(Boolean).length,links:player().links,ultimate:probe.sawUlt,tech:probe.sawTech,ends:m.state}
   })
   console.log(stats)
   await page.screenshot({path:'output/crowd-'+(low?'low':'default')+'.png'})
   summary.push(stats)
   assert.equal(stats.moveOK,12);assert.equal(stats.nextFrameMs.length,12)
   assert(stats.ultimate&&stats.tech&&stats.links>=2);assert.equal(stats.ends,'play')
   assert(stats.minLive>=170)
   await page.close()
  }
  assert.deepEqual(errors,[])
  fs.writeFileSync('output/crowd'+(process.env.CROWD_MEASURE||'')+'.json',JSON.stringify(summary,null,2))
 }finally{if(errors.length)console.error(errors);await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
