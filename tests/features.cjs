'use strict'
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs')
const url=process.argv[2]||'http://127.0.0.1:4173/'
const dir='output/qa/expansion/'
fs.mkdirSync(dir,{recursive:true})
async function run(){
 const browser=await chromium.launch({headless:true,executablePath:process.env.TESTCHROME||undefined})
 const errors=[]
 try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:1})
  page.setDefaultTimeout(5200)
  page.on('pageerror',e=>errors.push(e.stack))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  const tap=a=>page.locator('[data-a="'+a+'"]:visible').first().tap()
  const view=(f,a)=>page.evaluate(f,a)
  const wait=f=>page.waitForFunction(f)
  const snapshot=()=>view(()=>JSON.parse(render_game_to_text()))
  const snap=async n=>{await page.waitForTimeout(160);await page.screenshot({path:dir+n+'.png'})}
  const session=await page.context().newCDPSession(page)
  async function touch(type,...points){
   const touchPoints=points.map(({x,y},i)=>({x,y,id:i+1,radiusX:1,radiusY:1}))
   await session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
  }
  await page.goto(url);await wait(()=>Art.images.every(i=>i.naturalWidth))
  await tap('records');await tap('bonds');await tap('secrets');await tap('close')
  await tap('setup');await tap('skillOption:1');await tap('close');await tap('start')
  await page.tap('#tech')
  assert.equal((await snapshot()).player.techCD,0)
  await view(()=>{player().xp=Tactics.xp[6];advanceTime(100);updateHUD()})
  await tap('status');assert.equal((await snapshot()).menu,'skills')
  assert.equal((await snapshot()).player.points,4)
  await tap('learn:2:1');assert.deepEqual((await snapshot()).skills.ranks,[1,1,2,1])
  await tap('learn:0:1');await snap('investment')
  await tap('manualSkills:0');assert.equal((await snapshot()).player.points,0)
  await tap('close')
  // A single point is one tap on the HP bar and a second on the skill. No close tap needed.
  await tap('status');await tap('skills');await tap('manualSkills:1');await tap('close')
  await view(()=>{player().xp=Tactics.xp[7];advanceTime(70);updateHUD()})
  await tap('status');assert.equal((await snapshot()).player.points,1)
  const names=await view(()=>Array.from(document.querySelectorAll('.studyrank b'),e=>e.innerText))
  assert((await snapshot()).skills.labels.every((name,i)=>names[i].includes(name)))
  await page.locator('.studyrank.learnable').last().tap()
  assert.equal((await snapshot()).menu,'')
  assert.equal((await snapshot()).player.points,0)
  const box=await page.locator('#tech').boundingBox()
  const start={x:box.x+box.width/2,y:box.y+box.height/2}
  await touch('Start',start)
  await touch('Move',{x:start.x-50,y:start.y-25})
  await touch('Move',start);await touch('End')
  assert.equal((await snapshot()).player.techCD,0)
  const ground={x:440,y:184}
  await touch('Start',ground)
  await touch('Start',ground,start)
  await touch('Move',{x:135,y:248},{x:start.x-57,y:start.y-26})
  await snap('two-touch-tech')
  const pending=await snapshot()
  assert.deepEqual(pending.gestures.map(a=>a[0]).sort(),['field','tech'])
  await touch('End')
  const action=await snapshot()
  assert(action.player.techCD>0&&action.player.to.x<168&&action.player.to.y>323)
  // Select a bond through touch. No field unit needs to be sold or manually re-summoned.
  await view(()=>{let p=player();p.gold=400;p.bag=[0,0,0,0];p.bases=[];p.ticket=2;p.moon=5;updateHUD()})
  await tap('party');await tap('formula:0');await snap('ticket')
  await tap('formula:0:1')
  assert.equal(await view(()=>document.querySelector('[data-a^="mix:"]').textContent),'80G 합성')
  await tap('formula:0:0');await page.tap('[data-a^="mix:0:20:"]')
  assert.equal((await snapshot()).player.ticket,0)
  await view(()=>{player().bag=[5,5,5,5];updateHUD()})
  await tap('recipe');await page.tap('[data-a^="up:0:1:"]')
  await tap('party');await tap('formula:1');await page.tap('[data-a^="mix:1:20:"]')
  await tap('recipe');let a=await snapshot()
  assert.equal(a.player.stash[0].type,2)
  assert.equal(a.companions.goal[0],'ascend')
  await tap('recipe');await snap('consume-spare')
  await tap('ascend:0:0:s0')
  a=await snapshot();assert.deepEqual(a.player.pets.map(v=>v.type),[0,1])
  assert.equal(a.player.pets[0].other,2);assert.equal(a.player.stash.length,0)
  await tap('party');await tap('goals');await snap('roles');await tap('close')
  await tap('settings');await tap('quit');await tap('home')
  await tap('setup');await tap('skillOption:0');await tap('close')
  // Direct practice buttons use real boss attacks and the same order/dodge/skill path as the match.
  await tap('drills');await snap('drills')
  await tap('investDrill')
  assert.equal((await snapshot()).player.points,14)
  assert((await page.locator('#over .body').innerText()).includes(require('../skills.js').lessons[0].combo))
  assert.equal((await snapshot()).menu,'skills')
  assert.deepEqual((await snapshot()).skills.ranks,[1,1,1,1])
  const rankStart=(await snapshot()).t
  for(const i of [3,3,0,0,0,0,1,1,1,1,2,2,2,2]){
   const r=(await snapshot()).skills.ranks[i]
   await tap('learn:'+i+':'+r)
  }
  const ranked=await snapshot()
  assert.deepEqual(ranked.skills.ranks,[5,5,5,3])
  assert.equal(ranked.menu,'');assert(ranked.t>rankStart)
  assert.equal(await view(()=>!!opt.manualSkills),false)
  await tap('challenge')
  for(let i=0;i<3;i++){
   await tap('practice:'+(i+6))
   await view(()=>advanceTime(670))
   await wait(()=>m.hazards.some(h=>h.owner===m.bountyId))
   await snap('bounty-'+i)
   assert.equal(await view(()=>m.mob.find(e=>e.kind==='bounty').bounty),i)
   if(!i){
    const pos=await view(()=>[player().x,player().y])
    await page.tap('#dash');await view(()=>advanceTime(1360))
    assert.equal(await view(()=>player().evaded),1)
    assert(!await view(([x,y])=>player().x===x&&player().y===y,pos))
    assert(await view(()=>Bounties.active(m)?.counter>0))
    await page.tap('#targetbar button');await snap('counter')
   }
   await view(()=>{const u=Bounties.active(m);if(u){u.hp=1;m.shots.length=0;player().cool[0]=0;player().x=u.x+30;player().y=u.y;player().to=null;player().auto=2;updateHUD()}})
   if(await view(()=>m.state==='play'))await page.tap('#targetbar button')
   await wait(()=>m.state==='won')
   assert.deepEqual((await snapshot()).bounty.cleared,[i])
  }
  await tap('home')
  await tap('drills');await tap('practice:0');await tap('party');await tap('treasure:1');await tap('bonds');await tap('bondPlan:0')
  const before=(await snapshot()).t
  await tap('recipe');await tap('recipe')
  assert.deepEqual((await snapshot()).companions.active,['서릿불'])
  assert((await snapshot()).t>before)
  await tap('party');await tap('bonds');await snap('bond-book');await tap('goals');await tap('reserve:0:0')
  await tap('recipe');await page.tap('[data-a^="up:0:2:"]');await tap('recipe');await tap('limit:0:0')
  assert.equal((await snapshot()).player.pets[0].level,4)
  await tap('party');await tap('treasure:2')
  assert.deepEqual((await snapshot()).companions.active,[])
  await tap('close')
  assert.equal(await view(()=>discoveries.pairs),0)
  assert.equal(await view(()=>records.length),0)
  // Include consumables and all thumb buttons when checking their actual hit points in both orientations.
  await view(async()=>{action('buy',7);updateHUD();if(document.fullscreenElement)await document.exitFullscreen();screen.orientation?.unlock?.()})
  for(const left of [false,true]){
   if(left){await tap('settings');await tap('pref:left');await tap('close')}
   for(const [width,height] of [[844,390],[667,375],[568,320],[915,412],[1024,768],[375,812],[360,640],[320,568]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(165)
    const v=await view(()=>{
     const ids=['aim','aux','tech','moon','item','dash']
     const buttons=ids.map(i=>document.getElementById(i))
     const boxes=buttons.map(b=>b.getBoundingClientRect())
     const fail=[]
     boxes.forEach((r,i)=>{
      const x=r.x+r.width/2,y=r.y+r.height/2,b=buttons[i]
      if(document.elementFromPoint(x,y)?.closest('button')!==b||r.width<40||r.height<40)fail.push([b.id,x,y])
      for(let j=0;j<i;j++){
       const a=boxes[j]
       if(Math.hypot(a.x+a.width/2-x,a.y+a.height/2-y)<(r.width+a.width)/2)fail.push([ids[i],ids[j],'overlap'])
      }
     })
     return fail
    })
    assert.deepEqual(v,[],[left,width,height,JSON.stringify(v)].join(' '))
    if(width===568||width===375)await snap('fit-'+width+'-'+(left?'left':'right'))
   }
  }
  await page.setViewportSize({width:844,height:390});await page.waitForTimeout(165)
  await tap('settings');await tap('quit');await tap('home')
  await tap('start')
  await view(()=>{
   const p=player();p.gold=300;p.bag=[3,3,3,3]
   m.t=38;m.wave=2;m.invade=1;m.schedule=0
   advanceTime(60)
   const e=Bounties.active(m)
   e.hp=1;p.x=e.x-35;p.y=e.y;p.auto=2;updateHUD()
  })
  await page.tap('#targetbar button')
  await wait(()=>m.bountyWins.length===1)
  await tap('party');await tap('bonds');await tap('bondPlan:3')
  await tap('recipe');await tap('recipe')
  assert.equal((await snapshot()).player.bondMask,8)
  await tap('settings');await tap('quit');await tap('home')
  await page.reload();await wait(()=>Art.images.every(i=>i.naturalWidth))
  assert.equal(await view(()=>discoveries.pairs),8)
  await tap('records');await tap('bonds');assert((await page.locator('.body').innerText()).includes('발견 1 / 6'))
  await tap('close');await tap('start')
  assert.equal((await snapshot()).player.bondMask,0)
  assert.deepEqual(errors,[])
  console.log('Touch expansion passed: 3 bosses, 2-pointer tech, 4 skill ranks, discovery persistence, spare and ticket quotes, 16 layouts.')
 }finally{if(errors.length)console.error(errors);await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
