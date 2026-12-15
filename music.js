'use strict'
// 달등지기 · 성문 앞의 달 (Moon at the Gate). Original 32-bar theme,
// variations, orchestration and cadences. No recordings of a game soundtrack.
const Score=(()=>{
 const bpm=108
 const dB=v=>10**(v/20)
 const colors={hall:0,watch:1,horde:2,boss:3,siege:4,won:5,lost:6}
 // D minor, with a Dorian answering strain. Bass, inside voice, fifth,
 // third, high colour. The final A carries a leading tone back to D.
 const chords={
  d:[38,50,57,53,64],b:[34,46,53,50,57],f:[41,53,60,57,64],
  c:[36,48,55,52,62],g:[31,43,50,46,57],a:[33,45,52,49,58],
  s:[33,45,52,50,55],e:[40,52,58,55,62],j:[35,47,53,50,57],
  k:[38,50,57,54,64],r:[36,48,55,51,62],m:[33,45,52,48,55]
 }
 const route=['dbfc','gbsd','dbfc','egsa','fbcd','jgsa','dbgc','bsad'].join('')
 const march=['ddbc','gbed','bbfc','egsa','dfcg','bbsa','ddfc','gsad'].join('')
 // The minor sixth at the top of the second call gives way to descending
 // thirds. Entries are MIDI note and duration in eighths. A zero is a breath.
 const melody=[
  [[62,3],[69,1],[67,2],[65,2]], [[62,2],[65,1],[69,1],[70,3],[69,1]],
  [[69,3],[65,1],[60,2],[65,2]], [[67,4],[64,2],[60,2]],
  [[58,2],[62,2],[67,3],[65,1]], [[62,3],[58,1],[65,2],[62,2]],
  [[64,2],[62,2],[57,3],[60,1]], [[62,5],[0,2],[57,1]],
  [[62,2],[69,2],[74,3],[72,1]], [[70,2],[69,1],[65,1],[62,4]],
  [[60,2],[65,2],[69,2],[72,2]], [[76,3],[74,1],[72,2],[67,2]],
  [[67,2],[70,1],[69,1],[67,2],[64,2]], [[62,2],[58,2],[62,2],[65,2]],
  [[64,2],[62,3],[57,1],[62,2]], [[61,5],[0,2],[64,1]],
  [[65,4],[72,2],[69,2]], [[70,3],[69,1],[65,2],[62,2]],
  [[64,3],[67,1],[72,2],[76,2]], [[74,4],[69,3],[65,1]],
  [[65,2],[67,1],[69,1],[71,2],[74,2]], [[70,3],[67,1],[62,4]],
  [[64,3],[62,1],[57,2],[62,2]], [[61,3],[64,1],[69,2],[0,2]],
  [[74,2],[69,1],[67,1],[65,2],[69,2]], [[70,4],[65,2],[62,2]],
  [[58,2],[62,1],[65,1],[67,3],[70,1]], [[72,2],[67,2],[64,2],[60,2]],
  [[62,3],[65,1],[70,2],[69,2]], [[67,2],[64,2],[62,2],[57,2]],
  [[61,2],[64,2],[69,3],[67,1]], [[65,2],[62,5],[0,1]]
 ]
 const brassLine=[
  [[50,2],[50,1],[57,1],[62,3],[0,1]],[[53,3],[52,1],[50,2],[57,2]],
  [[58,2],[53,2],[62,3],[60,1]],[[55,2],[60,1],[62,1],[64,3],[60,1]],
  [[58,2],[55,2],[50,2],[55,2]],[[53,2],[58,2],[62,3],[65,1]],
  [[64,3],[62,1],[58,2],[55,2]],[[57,4],[50,2],[0,2]],
  [[58,3],[62,1],[65,4]],[[62,2],[53,2],[58,1],[62,1],[65,2]],
  [[60,3],[65,1],[69,3],[65,1]],[[67,4],[64,2],[60,2]],
  [[58,2],[55,2],[52,2],[58,2]],[[55,2],[62,2],[58,2],[55,2]],
  [[57,3],[62,1],[64,2],[62,2]],[[61,4],[57,2],[0,2]]
 ]
 const endings={
  won:[['b',[[62,2],[65,1],[70,1],[74,4]]],['c',[[72,3],[67,1],[76,3],[72,1]]],['k',[[78,2],[76,2],[74,4]]],['k',[[74,6],[0,2]]]],
  lost:[['d',[[65,3],[64,1],[62,4]]],['r',[[60,3],[55,1],[51,4]]],['d',[[53,2],[52,2],[50,4]]],['d',[[50,5],[0,3]]]]
 }
 function decode(ac,id){
  const {rate,sounds,steps,adjust}=OrchestraBank,[note,str,u]=sounds[id]
  const bytes=atob(str),b=ac.createBuffer(1,bytes.length*(u?1:2),rate),data=b.getChannelData(0)
  let s=0,i=0
  if(u){
   const lookup=Float32Array.from({length:256},(_,c)=>(c>127?-1:1)*Math.expm1((c&127)*Math.log(256)/127)/255)
   for(let j=0;j<bytes.length;j++)data[j]=lookup[bytes.charCodeAt(j)]
  }else for(let j=0;j<data.length;j++){
   const code=(bytes.charCodeAt(j>>1)>>(4*(j&1)))&15,a=steps[i],v=code&7
   s=Math.min(32767,Math.max(-32768,s+(code>7?-1:1)*((a*(v*2+1))>>3)))
   data[j]=s/32768
   i=Math.min(88,Math.max(0,i+adjust[v]))
  }
  return {note,b}
 }
 function bank(ac){
  const samples=new Map()
  function get(id){
   if(!samples.has(id))samples.set(id,decode(ac,id))
   return samples.get(id)
  }
  function note(id,pitch,time,duration,amp,out,pan=0,rise=.009,release=.09){
   const inst=get(id),start=Math.max(0,time),speed=2**((pitch-inst.note)/12)
   const life=Math.min(inst.b.duration/speed-.002,duration)
   if(life<.025||amp<.0001)return
   const s=ac.createBufferSource(),g=ac.createGain()
   s.buffer=inst.b;s.playbackRate.value=speed
   const up=Math.min(rise,life*.18),end=start+life
   g.gain.setValueAtTime(.00001,start)
   g.gain.linearRampToValueAtTime(amp,start+up)
   g.gain.setValueAtTime(amp,Math.max(start+up,end-Math.min(life*.58,release)))
   g.gain.linearRampToValueAtTime(0,end)
   s.connect(g)
   if(pan&&ac.createStereoPanner){
    const p=ac.createStereoPanner()
    p.pan.value=Math.max(-1,Math.min(1,pan));g.connect(p);p.connect(out)
   }else g.connect(out)
   s.start(start);s.stop(end+.006)
   return end+.006
  }
  return {get,note,size:()=>samples.size}
 }
 function room(ac,out){
  // Sparse stereo early returns plus a dark, short decay. The direct sound
  // stays centered for mono phone playback, even when the return is bypassed.
  const input=ac.createGain()
  for(const [ms,gain,side,cut] of [[.043,.16,-.68,4900],[.079,.145,.71,3850],[.123,.093,-.19,2400]]){
   const d=ac.createDelay(1),tone=ac.createBiquadFilter(),feedback=ac.createGain(),a=ac.createGain()
   tone.type='lowpass';tone.frequency.value=cut;feedback.gain.value=.46;a.gain.value=gain
   d.delayTime.value=ms;input.connect(d);d.connect(tone);tone.connect(feedback);feedback.connect(d);tone.connect(a)
   if(ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=side;a.connect(p);p.connect(out)}
   else a.connect(out)
  }
  return input
 }

function duration(scene){return 240/(scene==='hall'?84:scene==='won'?94:scene==='lost'?72:bpm)}
 function orchestrate(scene,index,time,play){
  const part=colors[scene],hall=!part,final=part>=5,battle=part>=2&&!final,brave=part>=3&&!final
  const bar=duration(scene),bt=bar/4,beat=bar/8
  const k=index%32,j=index%8,stanza=Math.floor(index/8)%8
  const end=final?endings[scene][index]:null
  if(final&&!end)return
  const marchOn=brave&&(part===4||stanza%4<2)
  const chord=end?end[0]:(marchOn?march:route)[k]
  const [bass,root,fifth,third,colour]=chords[chord]
  const theme=end?end[1]:marchOn?brassLine[k%16]:melody[k]
  const thin=hall||!battle&&stanza%4===2||brave&&stanza%4===3
  const swell=[.83,.88,.94,1,.9,.96,1.04,.9][j]
  const line=(id,n,start,len,amp,side=0,attack=.018,release=.137)=>{
   const drift=sinKey(index,start,n,id.length)
   const late=Math.max(-.012,drift*.011)+.014
   play(id,n+drift*.039,time+start*beat+late,len*beat+Math.min(.15,release*.47),
    amp*swell*(1+drift*.043),side,attack,release)
  }
  const drum=(id,n,start,loud,pan=.03,max=1.65)=>line(id,n,start,max/beat,loud,pan,.001,.1)
  const str=(n,at,len,amp,pan)=>line(n>=66?'violin':n>=57?'viola':n>=49?'cello2':'cello',n,at,len,amp,pan,.092,.223)
  const harp=(n,at,len,gain)=>line(n>=60?'harp2':'harp',n,at,len,gain,-.22,.004,.31)
  const horn=(n,at,len,gain,pan=.17)=>line(n<57?'horn':'horn2',n,at,len,gain,pan,.023,.159)
  const finalScale=final&&index===3?.63:1
  const ending=scene==='lost'
  // Contrabass pedal and alternating sustained desks. Separate samples and
  // asymmetric entries avoid the organ-like effect of parallel block chords.
  line('bass',bass,0,thin?7.5:4.8,(hall?.115:.166)*finalScale,-.055,.036,.31)
  if(!thin&&!final)line('bass',j===7?bass+7:bass,5.27,2.5,.138,-.06,.027,.22)
  str(third,0,6.7,finalScale*(thin?.109:.149),.34)
  str(fifth+(j%4!==3&&!ending?12:0),j%2?.89:.11,j%2?6.1:7.6,finalScale*(battle?.088:.095),-.44)
  if(!thin||hall&&j%2===0)str(root+12,4.16,3.62,finalScale*.093,-.25)
  if(!hall&&!final&&j===6)line('trem',colour,1,6.7,.094,.34,.35,.26)
  if(!final&&(hall||!brave||thin)){
   const plucks=[root,fifth,third+12,fifth+12,colour,third+12,fifth,root+12]
   for(let z=0;z<8;z++){
    if(hall&&[3,6].includes(z)||!hall&&![0,3,6].includes(z))continue
    const ix=stanza%2?([0,2,1,5,3,2,4,6][z]):z
    harp(plucks[ix],z,4.7,(hall?.25:.149)*(z%3?.76:1))
   }
  }
  // Reed and horn question / string answer. The first and last half of each
  // phrase have different lead players. A third voice joins the siege finale.
  let at=0
  for(const [n,len] of theme){
   if(n){
    const peak=(len>=3?1.1:1)*(j===7?.86:1)*finalScale
    const soft=hall||part===1&&(stanza%2===0)
    if(ending){str(n,at,len,.235*peak,-.17);if(index<2)horn(n-12,at,len,.113)}
    else if(final){horn(n-12,at,len,.205*peak);line('fanfare',n,at+.025,len,.138*peak,-.23,.031,.22)}
    else if(soft&&j<4||hall&&stanza%2===1){
     line(n>=72?'pipe':'flute',n,at,len,.179*peak,-.13,.035,.175)
     if(len>=3)harp(n-12,at,4,.144)
    }else if(hall||soft&&j>=4){
     str(n,at,len,.215*peak,-.18);if(j===5||j===7)horn(n-12,at,len,.087)
    }else{
     const voice=marchOn?n:n-12
     horn(voice,at,len,(battle?.215:.184)*peak)
     if(brave&&(j===0||j>=4||part===4)){
      line('fanfare',voice+12,at+.04,len,(part===4?.118:.084)*peak,-.32,.034,.124)
     }else if(j%2===0)str(voice+12,at+.08,len,.11*peak,-.41)
    }
   }
   at+=len
  }
  if(!final&&j%4===3){
   const answer=chord==='a'?[69,67,64,61]:[fifth+12,third+12,root+12,fifth]
   for(let z=0;z<4;z++)harp(answer[z],4+z,3.7,.136)
  }
  if(final){
   if(ending){
    if(index<3)drum('drum',54-index,0,.38)
    if(index===0)drum('gong',51,0,.127,.13,3.15)
   }else{
    if(index<3){
     drum('gong',60,0,index===2?.193:.121,.26,2)
     drum('kettle',root,0,.304,-.1)
     drum('skin',60,3,.326,-.19,.68)
     if(!index)for(const n of [0,1.5,2,3,4,4.5])drum('snare',60,n,.12,.28,.31)
    }
    line('bell',root+24,0,6,.12,.06,.001,.35)
    for(let i=0;i<4;i++)harp([root,fifth,third+12,root+24][i],i*.78,4,.16)
   }
   return
  }
  if(hall){
   if(j===0||j===5)line('bell',root+24,0,5,.088,.35,.001,.42)
   if(j===7)line('trem',fifth+12,1,6,.053,.25,.23,.31)
   return
  }
  // Snap of small bow sections alternates between seats. Unequal groupings
  // in the upper line play across the slower 4/4 bass march.
  if(!thin)for(let i=0;i<8;i++){
   const accent=i===0||i===3||i===6
   if(!battle&&!accent&&i!==4)continue
   const n=[root,root+12,fifth,third+12,root,fifth,root+12,third][i]
   if(i===0||i===4||battle&&i%2===0)
    line((index+i/2)%2?'short':'short2',i===0||i===4?root:fifth,i,1.27,accent?.17:.136,.21,.004,.18)
   if(i||brave)line((index+i)%2?'pulse2':'pulse',n<56?n+12:n,i+.026,1.08,accent?.153:.093,-.48,.008,.12)
  }
  if(brave){
   line('brass',root,0,j%2?3.4:5.5,.15,.32,.024,.16)
   if(j!==7)for(const q of [0,3,6])line('call',q===3?fifth:root,q+.08,1.17,.159,.26,.005,.13)
   if(j>=5)line('trem',third+12,.27,7,.12,-.39,.16,.22)
  }
  const drums=battle?1:thin?.36:.64
  if(!thin||j%2===0){
   drum('drum',59,0,.43*drums)
   drum(index%2?'kettle':'kettle2',root,0,.31*drums,-.23)
   if(battle)drum('tenor',58,3,.38,.2,.65)
  }
  if(!thin)drum('skin',61,4,.39*drums,.15,.58)
  if(j%2||battle)drum('rim',59,6,.27*drums,-.29,.41)
  if(battle){
   drum('snare',58,2,.132,.31,.38)
   drum('snare2',61,6,.195,.35,.39)
   if(j%4===0){drum('gong',j?57:61,0,brave?.192:.126,.42,2.3);drum('drum',57,4,.35)}
   if(j===3||j===7)for(let i=0;i<4;i++)drum(i%2?'snare2':'snare',59+i*.57,6+i*.5,.106+.021*i,.34,.34)
   if(brave){
    drum('tenor',63,1.5,.247,-.23,.31)
    drum('kettle2',fifth-12,5,.262,-.26)
    drum('skin',57,6.5,.32,-.11,.64)
   }
  }
 }
 function sinKey(i,t,n,k){return Math.sin(i*37.41+t*17.137+n*9.541+k*1.231)}

function scene(m){
  if(!m)return 'hall'
  if(m.state==='won')return 'won'
  if(m.state==='lost')return 'lost'
  if(m.final||m.stage||m.front?.length||m.t>=486&&!m.endlessAt)return 'siege'
  if(m.mob.some(e=>e.hp>0&&e.kind&&(!e.aux||e.kind==='bounty'||e.kind==='captain')&&e.kind!=='double'))return 'boss'
  if(m.live>=38||m.siege<10||m.wave===15||m.hp<m.max*.42||m.endlessAt)return 'horde'
  return 'watch'
 }
 function create(ac,samples,output){
  const level=ac.createGain(),duck=ac.createGain(),send=room(ac,duck),mix=ac.createGain()
  mix.connect(duck);mix.connect(send)
  duck.connect(level);level.connect(output)
  level.gain.value=0
  let next=0,bar=0,now='',want='',volume=0,part=null,hold=-1
  function fade(t){
   if(!part)return
   const g=part.gain
   g.cancelScheduledValues(t);g.setTargetAtTime(0,t,.038)
   const old=part
   if(ac.state==='running')setTimeout(()=>old.disconnect(),470)
   part=null
  }
  function change(target){
   const t=ac.currentTime
   if(want===target)return
   if(!target||!want||colors[target]>=5||colors[want]>=5||target==='hall'||want==='hall'){
    fade(t);bar=0;next=t+.038;now=''
   }
   want=target
  }
  function adjust(v){
   const t=ac.currentTime
   volume=v
   const g=level.gain
   g.cancelScheduledValues(t);g.setTargetAtTime(v*v*1.03,t,.022)
   if(v<=0){g.setValueAtTime(0,t+.14);fade(t)}
  }
  function dim(t,depth=.55,length=.4){
   if(t<hold&&depth>.41)return
   hold=t+length*.5
   const g=duck.gain
   g.cancelScheduledValues(t)
   g.setTargetAtTime(depth,t,.015)
   g.setTargetAtTime(1,t+length,.12)
  }
  function advance(t=ac.currentTime){
   if(!volume||!want)return
   if(!part){part=ac.createGain();part.connect(mix);next=t+.035}
   if(next<t-.06)next=t+.04
   if(next>t+.18)return
   if(now!==want)now=want
   if(colors[now]>=5&&bar>=4)return
   const dest=part
   orchestrate(now,bar,next,(id,n,when,len,amp,x,attack,r)=>{
    samples.note(id,n,when,len,amp,dest,x,attack,r)
   })
   next+=duration(now);bar++
  }
  return {change,advance,dim,adjust,state:()=>({scene:now,target:want,next,bar,volume})}
 }
 return {bank,create,orchestrate,scene,room,duration,colors}
})()
