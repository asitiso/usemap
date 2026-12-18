'use strict'
// Nonmusical cues share the score's instrument buffers. Every voice has a
// stop, a short ramp and a real cap. The alarm keeps six reserved voice slots.
const Sounds=(()=>{
 const marks={
  tap:[.056,'ui'],shot:[.118,'combat'],spell:[.07,'combat'],big:[.64,'combat'],
  up:[.58,'ui'],end:[1.5,'alerts'],lost:[1.5,'alerts'],bad:[.52,'alerts'],alarm:[.72,'alerts'],
  dash:[.28,'combat'],dodge:[.35,'alerts'],art:[.8,'combat'],coin:[.25,'ui'],link:[.4,'combat'],
  streak:[1.2,'combat'],capture:[.7,'ui'],forge:[.65,'ui'],ping:[.55,'alerts'],seal:[.8,'alerts'],siege:[2,'alerts'],
  release:[.099,'combat'],land:[.093,'combat'],cast:[.034,'combat'],finish:[.04,'combat'],wound:[.58,'combat']
 }
 const volume=(v,base=.78)=>Math.min(1,Math.max(0,Number.isFinite(v)?v:base))
 // Pitch center, signature and high transient colour for every unique hero.
 const palette=[
  [62,'ink',1260],[45,'stone',410],[69,'blade',3200],[57,'bow',2300],
  [50,'bolt',4310],[74,'frost',2700],[65,'sun',1780],[58,'thorns',1120],
  [50,'gear',920],[43,'wood',520],[55,'bubble',712],[50,'skin',602],
  [69,'paper',2210],[77,'silk',3210],[46,'clay',717],[65,'water',1670],
  [70,'stage',1930],[50,'bronze',1360],[62,'bounce',630],[69,'glass',3710],
  [58,'flask',1390],[74,'star',6820]
 ]
 function create(ac,rand=Math.random){
  const samples=Score.bank(ac),bus={},master=ac.createGain(),fx=ac.createGain(),mix=ac.createGain()
  const projectFoley=new Map()
  for(const [name,encoded] of Object.entries(globalThis.localRangedFoley||{})){
   const pcm=atob(encoded)
   const buffer=ac.createBuffer(1,pcm.length/2,24000)
   const data=buffer.getChannelData(0)
   for(let n=0;n<data.length;n++){
    const bits=pcm.charCodeAt(n*2)|(pcm.charCodeAt(n*2+1)<<8)
    data[n]=(bits<<16>>16)/32768
   }
   projectFoley.set(name,buffer)
  }
  const limiter=ac.createDynamicsCompressor()
  limiter.threshold.value=-9;limiter.knee.value=6;limiter.ratio.value=12
  limiter.attack.value=.002;limiter.release.value=.147
  for(const [key,initial] of [['ui',.76],['combat',.94],['alerts',1]]){
   const target=bus[key]=ac.createGain()
   target.gain.value=initial;target.connect(fx)
  }
  const music=Score.create(ac,samples,mix)
  // Short, dark reflections bind the dry hits to the same space as the score.
  // Keep them behind the effect fader so zero volume also silences the tail.
  const reflections=Score.room(ac,fx)
  reflections.gain.value=.48;bus.combat.connect(reflections);bus.alerts.connect(reflections)
  fx.connect(mix);mix.connect(limiter)
  const ceiling=ac.createWaveShaper()
  ceiling.curve=Float32Array.from({length:4097},(_,i)=>.81*Math.tanh((i-2048)/1640))
  limiter.connect(ceiling);ceiling.connect(master);master.connect(ac.destination)
  master.gain.value=.93
  fx.gain.value=volume()**2
  const air=ac.createBuffer(1,Math.ceil(ac.sampleRate),ac.sampleRate)
  const data=air.getChannelData(0)
  for(let j=0;j<data.length;j++)data[j]=rand()*2-1
  let voices=[],last={},alarmTo=-1,enabled=true
  const ramp=(param,value)=>{
   const t=ac.currentTime;param.cancelScheduledValues(t)
   param.setTargetAtTime(value,t,.012)
   if(value===0)param.setValueAtTime(0,t+.09)
  }
  function level(v){ramp(fx.gain,volume(v)**2)}
  function mute(flag){enabled=!flag;ramp(master.gain,flag?0:.93)}
  function play(key,x=0,at=ac.currentTime,event=null){
   const args=marks[key]
   if(!args||!enabled||at-(last[key]??-10)<args[0])return false
   const important=args[1]==='alerts',limit=important?26:key==='release'||key==='land'?15:20
   voices=voices.filter(v=>v>at)
   if(voices.length>=limit)return false
   const adjust=key==='alarm'?.31:key==='bad'?.49:key==='siege'?.35:key==='cast'&&event?.slot===4?.45:key==='big'?.47:0
   if(adjust){
    const duration=key==='alarm'?.44:.33
    music.dim(at,adjust,duration)
    if(key==='alarm')alarmTo=at+duration
   }
   last[key]=at
   const detune=important?0:(rand()-.5)*(key==='land'?3.91:key==='release'?2.81:1.66)
   const bend=2**(detune/12)
   const duck=at<alarmTo&&!important?.49:1
   const part=bus[args[1]]
   const pan=ac.createStereoPanner&&Math.abs(x)>.06?ac.createStereoPanner():null
   if(pan){pan.pan.value=Math.max(-.57,Math.min(.57,x*.58));pan.connect(part)}
   const out=pan||part
   function sample(id,n,len,amp,dt=0,exact=false){
    if(voices.length>=limit)return
    const life=samples.note(id,n+(exact?0:detune),at+dt,len,amp*duck,out,0,.001,Math.min(.24,len*.48))
    if(life)voices.push(life)
   }
   function foley(id,gain){
    const clip=projectFoley.get(id)
    if(!clip||voices.length>=limit)return
    const node=ac.createBufferSource(),level=ac.createGain()
    node.buffer=clip;node.playbackRate.value=bend
    level.gain.value=gain*duck
    node.connect(level);level.connect(out)
    node.start(at)
    voices.push(at+clip.duration/bend)
   }
   function envelope(node,len,amp,rise,delay,fall){
    const g=ac.createGain(),start=at+delay,end=start+len
    g.gain.setValueAtTime(.00001,start)
    g.gain.linearRampToValueAtTime(amp*duck,start+rise)
    g.gain.exponentialRampToValueAtTime(Math.max(.0001,amp*duck*.141),start+len*.59)
    g.gain.exponentialRampToValueAtTime(.00001,end)
    node.connect(g);g.connect(out);voices.push(end+.006)
   }
   function tone(hz,d,amp,delay=0,end=hz,type='sine'){
    if(voices.length>=limit)return
    const v=ac.createOscillator(),t=at+delay
    v.type=type;v.frequency.setValueAtTime(hz*bend,t)
    v.frequency.exponentialRampToValueAtTime(end*bend,t+d*.81)
    envelope(v,d,amp,.004,delay);v.start(t);v.stop(t+d+.005)
   }
   function wind(hz,to,d,amp,delay=0,rise=.012,q=1.3){
    if(voices.length>=limit)return
    const n=ac.createBufferSource(),filter=ac.createBiquadFilter(),t=at+delay
    n.buffer=air;n.connect(filter);filter.type='bandpass';filter.Q.value=q
    filter.frequency.setValueAtTime(hz*bend,t);filter.frequency.exponentialRampToValueAtTime(to*bend,t+d*.8)
    envelope(filter,d,amp,Math.min(d*.51,rise),delay)
    n.start(t,rand()*.24);n.stop(t+d+.005)
   }
   function chime(seq,amp=.166,spacing=.077,length=.47){
    seq.forEach((n,i)=>sample(n>77?'bell':'harp2',n,length,amp,spacing*i,true))
   }
   const {hero=0,slot=0,tiger=false,heavy=false,art}=event||{}
   const [pitch,texture,freq]=palette[hero]
   const flavor=tiger?'claw':texture
   const projectile=event?.slot===0&&Number.isFinite(event.travel)&&!event.melee
   const loud=event&&art==='burst'||slot===4?1.31:slot>0?1.13:1
   const blunt=['stone','clay','wood','skin','bronze','sun','gear'].includes(flavor)
   const bright=['glass','star','frost','silk'].includes(flavor)
   const damp=['bubble','water','flask','ink'].includes(flavor)
   function spray(strength=1){
    wind(620,3300,.137,.184*strength,.001,.019,.65)
    const base=flavor==='bubble'?210:flavor==='ink'?320:505
    for(let j=0;j<3;j++){
     const n=base*(.78+rand()*.82)
     tone(n,.052+rand()*.052,.067*strength,.015+j*.022,n*1.57)
    }
   }
   function launch(){
    if(projectile){
     const flight=Math.max(.045,Math.min(.31,event.travel))
     const bow=flavor==='bow'
     const mechanical=flavor==='gear'||flavor==='stage'
     const airStart=Math.min(.029,flight*.22)
     if(bow){
      foley('bowLaunch',.29)
      sample('rim',56,.057,.14)
      // Two unequal modes give the bowstring a dry, short snap.
      tone(216,.069,.16,0,143,'triangle')
      tone(468,.043,.069,.002,413)
      wind(4740,1380,flight-airStart,.30,airStart,.009,1.8)
      tone(2780,Math.max(.035,flight-airStart),.028,airStart,814)
     }else{
      foley('magicLaunch',.22)
      if(mechanical)sample('rim',61,.066,.19)
      const body=flavor==='bolt'?129:flavor==='frost'?274:184
      tone(body*1.8,.074,.13,0,body,'triangle')
      wind(freq*1.2,Math.max(480,freq*.48),flight-airStart,.32,airStart,.018,flavor==='bolt'?1.45:.78)
      if(bright)tone(freq*.62,.078,.054,.006,freq*.34)
      else wind(freq*.62,260,.087,.15,.008,.007,.55)
     }
     return
    }
    if(flavor==='bow'){
     sample('short',62,.127,.169);sample('rim',71,.073,.143)
     wind(3410,930,.112,.19,.005,.007,.66);tone(455,.087,.067,.002,165,'triangle')
    }else if(flavor==='blade'||flavor==='claw'||flavor==='paper'){
     wind(559,freq*1.5,.14,.48,0,.056,.72)
     wind(1536,390,.142,.27,.023,.038)
     if(flavor==='blade')sample('metal',40,.076,.052,.033)
    }else if(blunt){
     wind(freq*.61,1990,.143,.31,.004,.057,.8)
     sample(flavor==='gear'?'rim':'short',pitch+3,.187,.128)
    }else if(damp){
     wind(1446,371,.166,.273,.005,.023,.54)
     tone(467,.102,.064,.017,277)
    }else if(flavor==='bolt'){
     wind(4000,1330,.089,.29,0,.002,.31)
     wind(7130,533,.098,.171,.077,.005,.59)
    }else if(flavor==='bounce'){
     sample('skin',73,.138,.19);tone(261,.15,.099,0,123)
    }else{
     wind(freq*.45,freq*1.23,.18,.176,0,.044,.81)
     sample(bright?'bell':'harp2',pitch+5,.226,.089)
    }
   }
   function land(){
    const k=loud*(key==='finish'?1.16:1)
    if(projectile){
     const bow=flavor==='bow'
     foley(bow?'bowLand':'magicLand',heavy?.42:.32)
     if(heavy){
      sample('metal',bow?58:47,.124,.142*k)
      wind(4170,930,.082,.26*k,0,.004,1.3)
     }else{
      sample(bow?'rim':'skin',bow?56:60,.092,(bow?.24:.17)*k)
      wind(bow?2440:3100,475,bow?.072:.132,.23*k,0,.005,.72)
     }
     tone(bow?239:190,.115,.15*k,.004,bow?92:65,'triangle')
     if(!bow){
      if(bright)sample('bell',pitch+5,.145,.082*k,.018)
      else wind(freq,Math.max(410,freq*.26),.148,.19*k,.013,.013,flavor==='bolt'?1.8:.68)
     }
     return
    }
    // Body, leading crack and a material-specific tail. Even tiny speakers
    // hear the upper impact layer above the low thump.
    const soft=!blunt&&!heavy&&flavor!=='blade'
    const take=rand(),base=blunt||take<.5?'tenor':take<.79?'skin':'rim'
    sample(base,base==='rim'?55+take*3:52+take*6,blunt?.27:.19,(soft?.18:.263)*k)
    if(blunt||heavy||slot===4)sample('drum',64+rand()*4,.348,.216*k,.009)
    tone(blunt?157:201,blunt?.198:.136,(soft?.115:.154)*k,0,blunt?57:82,'triangle')
    wind(1223+rand()*1114,319,.119,.298*k,0,.003,.51)
    if(heavy||flavor==='blade'||flavor==='gear'||flavor==='sun'){
     if(slot>0||take<.57)sample('metal',40+take*11,.093,(slot===4?.085:.058)*k,.004)
     wind(3970,834,.125,.173*k,.004,.007,1.21)
    }
    if(slot===4){
     sample('kettle2',47,.81,.267,.037,true)
     wind(675,116,.464,.263,.036,.055,.63)
    }
    if(flavor==='bow')sample('skin',67,.154,.169,.017)
    else if(flavor==='bronze')sample('bell',56,.71,.214,.012)
    else if(flavor==='wood'||flavor==='clay'||flavor==='stone'){
     sample('skin',55,.38,.298,.012)
     wind(1441,396,.233,.25,.036,.019,.53)
    }else if(flavor==='skin')sample('kettle',pitch,.64,.254)
    else if(bright||flavor==='stage')sample('bell',pitch+8,.31,.135,.014)
    else if(damp)spray(.65)
    else if(flavor==='bolt')wind(7132,773,.167,.286,0,.002,.53)
   }

   function spell(){
    const scale=slot===4?1.26:1
    if(slot===4){
     sample('drum',58,1.12,.452);sample('gong',54,1.17,.128)
     const low=blunt||flavor==='bolt'||flavor==='blade'||tiger
     sample(low?'brass':'horn2',low?38:50,.87,.208,.024,true)
     sample(low?'horn':'trem',low?45:62,.72,.152,.124,true)
     wind(171,1896,.329,.28,.006,.139,.57)
    }else if(slot===2)sample('harp2',pitch,.38,.171)
    else if(slot===3)sample('short2',pitch-3,.292,.221)
    if(damp){
     spray(scale)
     if(flavor==='water')wind(1760,702,.42,.43,.077,.07,.35)
     if(flavor==='flask')sample('bell',70,.366,.16,.046)
     if(flavor==='ink')wind(479,1864,.253,.332,.023,.076,.68)
    }else if(flavor==='bolt'){
     for(const t of [0,.032,.125,.214])wind(7672,287,.184,.263*scale,t,.004,.49)
     sample('drum',62,.612,.335)
    }else if(flavor==='bow'){
     // A swooping bird call cut through a short gust.
     tone(1312,.235,.097,.017,2055);tone(2093,.27,.081,.145,1002)
     wind(1282,4245,.303,.28,.026,.069,.62)
    }else if(flavor==='blade'||flavor==='claw'){
     for(const t of [0,.078,.142]){
      wind(661,4124,.159,.349,t,.042,.68);wind(3384,441,.149,.24,t+.033,.026,.7)
     }
     if(flavor==='blade')sample('metal',53,.213,.085,.124)
    }else if(blunt){
     sample(flavor==='skin'?'skin':'tenor',59,.535,.416)
     sample('kettle',50,.733,.245,.03)
     if(flavor==='bronze'||flavor==='sun')sample('bell',pitch,.884,.227)
     if(flavor==='gear')for(let j=0;j<3;j++)sample('metal',42+j*2,.102,.088,j*.075)
     wind(662,169,.355,.35,.066,.041,.55)
    }else{
     wind(473,freq,.302,.338,.01,.076,.86)
     sample('harp2',pitch-5,.33,.15)
     if(bright)chime([pitch+7,pitch+12,pitch+16],.122,.056,.37)
     else if(flavor==='bounce')tone(317,.284,.125,0,138,'triangle')
     else sample('pulse',pitch,.306,.177,.071)
    }
   }
   switch(key){
    case 'release':case 'shot':launch();break
    case 'land':case 'finish':land();break
    case 'spell':case 'cast':spell();break
    case 'big':sample('drum',57,1.1,.45);sample('call',57,.62,.26);sample('gong',55,.8,.21);break
    case 'tap':sample('rim',77,.07,.173);sample('harp2',72,.095,.082);break
    case 'wound':sample('tenor',54,.24,.224);wind(2242,315,.12,.206,.018);break
    case 'bad':sample('drum',66,.71,.483);sample('brass',44,.345,.255);sample('metal',39,.393,.217);break
    case 'alarm':
     sample('drum',62,.74,.43);sample('tenor',53,.218,.27,.115)
     sample('brass',39,.54,.345);sample('horn',46,.64,.33,.019)
     sample('trem',66,.42,.26,.055);wind(4903,630,.266,.328,.002,.014,.65)
     break
    case 'dash':wind(439,3330,.225,.42,.015,.081,.61);sample('short',59,.151,.149);break
    case 'dodge':chime([74,81],.191,.078,.36);wind(1375,5214,.2,.166);break
    case 'link':sample('pulse',67,.268,.16);chime([62,69],.175,.091,.38);break
    case 'streak':sample('snare2',61,.26,.193);chime([62,65,69],.146,.069);break
    case 'art':sample('horn2',62,.562,.168);sample('gong',64,.762,.149);chime([69,74,81],.119,.081,.63);break
    case 'coin':sample('metal',67,.1,.128);chime([81,86],.1,.069,.241);break
    case 'up':chime([62,69,74],.203,.102,.56);sample('pulse',62,.46,.157);break
    case 'capture':sample('call',53,.53,.167);chime([65,69,72],.158,.131,.572);break
    case 'seal':chime([62,69,74,77],.19,.115,.725);sample('gong',59,1.1,.133);break
    case 'forge':sample('metal',52,.41,.297);sample('skin',57,.28,.239);chime([69,76,81],.131,.122);break
    case 'ping':chime([77,74],.156,.135);tone(877,.24,.058,0,761);break
    case 'siege':for(const [i,n] of [50,53,57].entries()){sample('call',n,.54,.229,i*.27,true);sample('drum',59,.6,.364,i*.27)}break
    case 'end':sample('gong',60,1.57,.177);sample('call',62,.56,.173);chime([62,65,69,74],.154,.12,.69);break
    case 'lost':sample('drum',55,1.484,.475);sample('brass',41,1.32,.182);break
   }
   return true
  }
  return {play,level,mute,music,samples,count:()=>voices.filter(t=>t>ac.currentTime).length}
 }
 let ac,audio,musicScene='hall',muted=false,sfxOff=false,sleeping=false,lastFrame=-1
 function adjust(prefs){
  muted=prefs.sound===false;sfxOff=muted||prefs.volume===0
  if(!audio)return
  audio.level(prefs.volume);audio.music.adjust(muted?0:volume(prefs.music,.71))
  audio.mute(muted||sleeping)
 }
 function wake(prefs){
  if(prefs.sound===false||document.hidden)return
  try{
   if(!ac){
    ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
    audio=create(ac);adjust(prefs);audio.music.change(musicScene)
   }
   if(!sleeping&&(ac.state==='suspended'||ac.state==='interrupted'))ac.resume().catch(()=>{})
  }catch{}
 }
 function silence(flag){
  sleeping=!!flag
  if(!ac)return
  audio.mute(sleeping||muted)
  if(sleeping)ac.suspend().catch(()=>{})
  else if(!muted&&!document.hidden)ac.resume().catch(()=>{})
 }
 function step(m,paused){
  const t=ac?.currentTime||0
  if(!ac||muted||sleeping||paused||document.hidden||t-lastFrame<.049)return
  lastFrame=t
  musicScene=Score.scene(m);audio.music.change(musicScene)
  audio.music.advance(t)
 }
 function play(kind,pan=0,event=null){
  if(sfxOff||!audio||sleeping||ac.state!=='running'||document.hidden)return
  return audio.play(kind,pan,ac.currentTime,event)
 }
 function info(){return audio?{...audio.music.state(),context:ac.state,samples:audio.samples.size(),voices:audio.count(),muted,sleeping}:null}
 return {create,adjust,wake,play,volume,step,silence,info}
})()
