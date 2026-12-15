'use strict'
// Force eight simultaneous chains. Count what is actually drawn per viewer, not just the events.
const assert=require('node:assert/strict'),fs=require('node:fs')
const wk=process.argv.includes('--webkit'),engine=wk?'webkit':'chromium'
const url=process.argv[2]||'http://127.0.0.1:4173/'
const driver=require(wk&&process.env.PW_WEBKIT_DIR||'playwright')[engine]
fs.mkdirSync('output/qa',{recursive:true})
;(async()=>{
 const browser=await driver.launch({headless:true,executablePath:(wk?process.env.TESTWEBKIT:process.env.TESTCHROME)||undefined})
 try{
  const p=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true})
  await p.goto(url);await p.waitForFunction(()=>Art.images.every(a=>a.naturalWidth))
  const result=await p.evaluate(()=>{
   m=new Battle([0,8,4,5,13,12,1,18].map(hero=>({hero})),{seed:440});enter();Painter.resize()
   const ctx=canvas.getContext('2d'),original=ctx.fillText,items=[]
   ctx.fillText=function(t,x,y,...a){items.push({t,x,y});original.call(ctx,t,x,y,...a)}
   const frames=[]
   for(const q of m.P){
    q.x=q.i===7?138:470+q.i*12;q.y=q.i===7?226:293
    Tactics.cast(m,q,'sub',q);Tactics.cast(m,q,'tech',q)
    m.effect('title',q,'#ebf6ff',14,.8,null,'기술 '+q.i)
    q.burst=7;q.spree=1;Tactics.kill(m,q,{x:q.x,y:q.y})
   }
   m.effect('title',{x:259,y:310},'#affeef',18,.8,null,'주문 차단')
   m.effect('number',m.P[2],'#ffaebc',16,.8,null,'777')
   for(let id=0;id<8;id++){
    items.length=0
    Painter.paint(m,id,new Map())
    const pick=s=>items.filter(v=>v.t===s)
    const titles=items.filter(v=>['연계 · 강화 평타','기술 '+id,'8 연속 처치'].includes(v.t))
    frames.push({id,chains:pick('연계 · 강화 평타').length,spells:items.filter(v=>v.t.startsWith('기술 ')).map(v=>v.t),streaks:pick('8 연속 처치').length,team:pick('주문 차단').length,ally:pick('루포').length,rows:titles.map(v=>v.y)})
   }
   const numbers=m.fx.filter(f=>f.type==='number').length
   Painter.paint(m,0,new Map())
   const photo=canvas.toDataURL()
   ctx.fillText=original
   const solo=new Battle()
   solo.effect('number',solo.P[0],'#ffaebc',16,.8,null,'777')
   return {frames,photo,numbers,solo:solo.fx.filter(f=>f.type==='number').length}
  })
  const {photo,...stats}=result
  fs.writeFileSync('output/qa/stack-'+engine+(stats.frames[0].chains>1?'-before':'')+'.png',Buffer.from(photo.split(',')[1],'base64'))
  console.log(engine,'first view',stats.frames[0],stats.numbers,'large party numbers')
  for(const v of stats.frames){
   assert.equal(v.chains,1);assert.equal(v.streaks,1);assert.deepEqual(v.spells,['기술 '+v.id])
   assert.equal(v.team,1);assert.equal(v.ally,v.id===7?0:1)
   for(const [i,y] of v.rows.entries())for(const z of v.rows.slice(i+1))assert(Math.abs(y-z)>=17)
  }
  assert.equal(stats.numbers,0);assert.equal(stats.solo,1)
  console.log(engine,'8 perspectives with own triggers, team alert and distant ally verified.')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
