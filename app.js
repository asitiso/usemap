'use strict';
const $=id=>document.getElementById(id)
const pocket=location.hostname==='appassets.androidplatform.net'
const app=$('app'),canvas=$('arena'),over=$('over'),hud=$('hud'),home=$('home')
const I={
 dash:'M2 7h8l-5 10 11-10H9l4-5h8L9 15h6L3 22 M2 12h3',
 aim:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 1v6m0 10v6M1 12h6m10 0h6M10 12l2-2 2 2-2 2z',
 fort:'M3 20h18M5 20v-9l-2-2V4h4v3h3V4h4v3h3V4h4v5l-2 2v9M10 20v-6h4v6',
 feather:'M3 21 17 7m-7 8V8l5-5h6v7l-5 5h-3l-2 3H6',
 mirror:'M12 2 21 12 12 22 3 12Z M9 7a6 6 0 0 0 7 8 6 6 0 1 1-7-8Z',
 sun:'M12 7a5 5 0 1 0 .1 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
 knot:'M14 2 4 14h7l-1 8 10-13h-7ZM3 5h5m8 14h5',
 fang:'M2 6c6 4 14 4 20 0l-3 13-5-9-2 4-2-4-5 9Z',
 compass:'M12 2v3m0 14v3M2 12h3m14 0h3M12 4a8 8 0 1 0 .1 0M16 8l-2 6-6 2 2-6Z',
 star:'M12 2 15 8 22 9 17 14 18 21 12 18 6 21 7 14 2 9 9 8Z',
 cup:'M7 4H17V9Q17 15 12 15T7 9ZM7 6H3Q3 12 8 12M17 6H21Q21 12 16 12M12 15V20M8 21H16',
 help:'M22 12A10 10 0 1 1 2 12 10 10 0 1 1 22 12M9 9A3 3 0 1 1 14 11Q12 12 12 14M12 17h.01',
 settings:'M3 6h6m4 0h8M3 12h12m4 0h2M3 18h3m4 0h11M9 4h4v4H9ZM15 10h4v4h-4ZM6 16h4v4H6Z',
 full:'M8 4H4V8M16 4H20V8M4 16V20H8M20 16V20H16',
 x:'M5 5 19 19 M5 19 19 5',right:'M4 12H20M13 5 20 12 13 19',
 dice:'M3 4H21V20H3ZM8 9h.01m8 0h.01m-4 3h.01m-4 3h.01m8 0h.01',
 left:'M20 12H4M11 5 4 12 11 19',
 dual:'M4 7H20L16 3M20 17H4L8 21',
 gem:'M7 3H17L22 10L12 21L2 10ZM2 10H22M7 3L12 21L17 3',
 party:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20c0-9 16-9 16 0M17 5q6 4 0 7m2 3q3 1 3 5',
 info:'M2 5Q6 3 12 6Q18 3 22 5V20Q18 18 12 21Q6 18 2 20ZM12 6V21',
 bag:'M4 7H20L21 21H3ZM8 9V6a4 4 0 1 1 8 0V9M9 14H15',
 chart:'M5 19V12H8V19ZM11 19V5H14V19ZM17 19V9H20V19Z',
 flag:'M5 21V3C12 0 12 8 20 4V14C12 18 11 10 5 13',
 coin:'M21 12A9 9 0 1 1 3 12A9 9 0 1 1 21 12M12 7L16 12 12 17 8 12Z',
 check:'M4 12L10 18 20 6'
}
const ico=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+I[k]+'"/></svg>'
function btn(a,txt,cl='box',disabled=false,title=''){return '<button type="button" data-a="'+a+'" class="'+cl+'" '+(disabled?'disabled ':'')+(title?'aria-label="'+title+'" title="'+title+'"':'')+'>'+txt+'</button>'}
const chip=(a,txt,active=false,disabled=false)=>btn(a,txt,'chip'+(active?' active':''),disabled)
const row=(...a)=>'<div class="row grow">'+a.join('')+'</div>'
const stack=(...a)=>'<div class="stack">'+a.join('')+'</div>'
const cols=(...a)=>'<div class="cols">'+a.join('')+'</div>'
const note=s=>'<p>'+s+'</p>'
const pad=x=>String(x).padStart(2,'0'),time=x=>pad(Math.floor(Math.max(x,0)/60))+':'+pad(Math.floor(Math.max(0,x)%60))
function read(k,fallback){try{return JSON.parse(localStorage.getItem('lantern-'+k))??fallback}catch{return fallback}}
function save(k,v){try{localStorage.setItem('lantern-'+k,JSON.stringify(v))}catch{}}
let prefs=read('prefs',{sound:true,low:false,left:false,vibe:false,motion:true}),picks=read('stars',[]),records=read('records',[]),opt=read('setup',{mode:'정규',tier:1,plan:0,reserve:-1,allowSame:false}),medals=read('medals',[])
opt.tier=Tactics.tier(opt.tier)
let discoveries=read('discoveries',{pairs:0,deeds:0})
let hero=read('hero',0),filter='전체',random=false,m=null,me=0,menu='',substate={},lastStamp=0,shown=0,oldState='',terminal=false,lastPanel=0,toastTimer,paused=false,net=null
const gestures=new Map()
const heldUi=new Set(),hudTaps=new Map()
let lastHudTap=null
window.addEventListener('pointerdown',e=>{lastHudTap=null;if(e.target.closest('button,select,.panel'))heldUi.add(e.pointerId)},true)
for(let ev of ['pointerup','pointercancel'])window.addEventListener(ev,e=>{heldUi.delete(e.pointerId)},true)
let lastStock='',lastBase=100,lastLv=1,lastFlesh=0,lastCue=0,raidId=0
const player=()=>m.P[me]
const $H=()=>Heroes[hero]
function toast(text){
 $('toast').textContent=text;$('toast').className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').className='',2050)
}
function sound(kind,pan=0){if(prefs.sound!==false)Sounds.play(kind,pan)}
const flightAudio=new Map()
function combatAudio(p){
 if(p.flinch>lastFlesh)Sounds.play('wound',(p.x-480)/480)
 lastFlesh=p.flinch
 // Repeated room snapshots carry the same cast ID. Never infer a cast from
 // a cooldown adjustment, a buff or another player's identical hero colour.
 for(const f of m.fx){
  if(f.type!=='cast'||f.slot===5||f.owner!==me)continue
  let mask=flightAudio.get(f.id)||0
  if(mask===3)continue
  const age=f.d-f.life-(f.wait||0),cue=f.slot?f.d-f.life:age
  if(cue<-.012)continue
  if(!(mask&1)){
   if(cue<.137){
    Sounds.play(f.slot===0?'release':'cast',(f.x-480)/480,f)
    if(f.slot===4&&prefs.vibe)navigator.vibrate?.(28)
   }
   mask|=1
  }
  const contactKnown=f.slot!==0||f.land||f.miss
  if(age>=f.travel&&!(mask&2)&&(contactKnown||age-f.travel>=.112)){
   if(age-f.travel<.112&&(f.slot!==0||f.land)&&!f.miss){
    Sounds.play(f.slot===0?'land':'finish',(f.b.x-480)/480,f)
    if(f.melee&&prefs.vibe&&(f.art||f.heavy))navigator.vibrate?.(9)
   }
   mask|=2
  }
  flightAudio.set(f.id,mask)
 }
 while(flightAudio.size>72)flightAudio.delete(flightAudio.keys().next().value)
 for(const e of m.sparks){
  if(e.id<=lastCue)continue
  lastCue=e.id
  if(m.t-e.t>.48||e.who!==me&&e.who!==-1)continue
  if(e.key==='alarm'&&!Tactics.danger(m,p)&&!m.hazards.some(h=>h.base&&Tactics.inDanger(h,{x:480,y:270})))continue
  sound(e.key,e.key==='dash'?(p.x-480)/480:0)
  if(prefs.vibe&&e.key==='dodge')navigator.vibrate?.(15)
 }
}
function full(){if(pocket)return;try{if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('브라우저에서 전체 화면을 허용해주세요'));else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();else toast('홈 화면에 추가하면 전체 화면으로 열 수 있습니다')}catch{}}
function pref(){Sounds.adjust(prefs);save('prefs',prefs);hud.classList.toggle('mirror',!!prefs.left);Painter.resize(prefs.low);if(m&&(paused||terminal))Painter.paint(m,me,gestures)}
function star(id){return btn('fav:'+id,ico('star'),'star'+(picks.includes(id)?' on':''),false,picks.includes(id)?'즐겨찾기 해제':'즐겨찾기에 추가')}
function tile(id,prefix='select',sel=hero){
 let h=Heroes[id]
 return btn(prefix+':'+id,Art.sprite(id)+(picks.includes(id)?'<b class="flag">'+ico('star')+'</b>':'')+'<span>'+h.name+'</span>','tile'+(id===sel?' sel':''),false,h.name+' · '+h.role).replace('<button ','<button style="--hero:'+h.color+'" ')
}
const slot=SoloSlot.create()
let previousRun=null
function saveRun(){
 return !!(m&&!net&&!m.drill&&m.state==='play'&&slot.write(m))
}
function saveAtWave(){
 const game=m
 const commit=()=>{if(m===game&&!paused)saveRun()}
 if(window.requestIdleCallback)requestIdleCallback(commit,{timeout:1500})
 else setTimeout(commit,160)
}
function restoreRun(){
 if(!Art.images.every(a=>a.naturalWidth)){toast('전장 그림을 준비 중입니다');return}
 const run=slot.load()
 if(!run){showHome();toast('이어 할 전투가 없습니다');return}
 me=0;m=run;previousRun=null;enter()
 toast(Heroes[player().hero].name+' · '+time(m.t)+'부터 이어하기')
}
window.addEventListener('storage',e=>{if(!m&&e.key===SoloSlot.key)showHome()})
function showHome(){
 home.hidden=false;hud.hidden=true;app.classList.remove('playing')
 $('tools').innerHTML=btn('drills',ico('aim')+'<span>연습</span>','tool',false,'영웅과 보스 연습')+btn('records',ico('cup')+'<span>전투 기록</span>','tool',false,'전투 기록')+btn('help',ico('help')+'<span>조작법</span>','tool',false,'조작법')+btn('settings',ico('settings'),'tool icon',false,'설정')+(pocket?'':btn('full',ico('full'),'tool icon',false,'전체 화면'))
 let h=$H()
 Figures.limit([hero,opt.reserve]);Figures.warm(hero)
 $('picture').innerHTML=Art.portrait(hero,opt.palette)
 $('profile').innerHTML='<div class="row"><span class="heroTitle">'+h.title+'</span> · '+roleLabel(hero)+'</div><div class="row"><h1>'+h.name+'</h1>'+star(hero)+btn('inspect',ico('info')+' 기술','mini')+'</div><p>'+h.main.split('.')[0]+'.</p>'
 $('profile').querySelector('.row:nth-child(2)').insertAdjacentHTML('beforeend',btn('palette','외형','mini'))
 $('filter').innerHTML=['전체','동양','서양','즐겨찾기'].map((v,i)=>btn('filter:'+v,(i===3?ico('star'):'')+v+' <span>'+(i===0?22:i===3?picks.length+'/10':11)+'</span>',v===filter?'chosen':'')).join('')
 $('filter').lastElementChild.insertAdjacentHTML('beforebegin',roleList())
 const list=Order.filter(id=>roleMatches(id)||filter==='전체'||(filter==='동양'&&Heroes[id].east)||(filter==='서양'&&!Heroes[id].east)||(filter==='즐겨찾기'&&picks.includes(id)))
 $('grid').innerHTML=list.map(i=>tile(i)).join('')+btn('random',ico('dice')+'무작위','tile alt')+btn('compare',ico('dual')+'비교','tile alt')+(list.length?'':'<div style="grid-column:span 4">영웅의 별을 눌러 10명까지 모아 보세요.</div>')
 previousRun=slot.load()
 const again=previousRun&&Heroes[previousRun.P[0].hero]
 $('launch').classList.toggle('saved',!!again)
 $('launch').innerHTML=btn('setup',ico('settings')+opt.mode+(!again&&opt.reserve>=0?' · 교대전':'')+' ⌄')+
  btn('coop',ico('party')+' 협동')+(again?btn('start','새 전투')+btn('restore','이어하기<small>'+again.name+' '+time(previousRun.t)+'</small>','gold').replace('<button ','<button id="start-btn" '):btn('start','출전하기 '+ico('right'),'gold').replace('<button ','<button id="start-btn" '))
}
function options(id,except=-1){return Order.filter(i=>i!==except).map(i=>'<option value="'+i+'" '+(i===id?'selected':'')+'>'+Heroes[i].name+' · '+Heroes[i].role+'</option>').join('')}

function roleLabel(i){
 const u=Combat.book[i]
 return (i===12?'원거리 ↔ 근접':Combat.type(u))+' '+u.role
}
function roleList(){
 const opts=(name,list)=>'<optgroup label="'+name+'">'+list.map(v=>'<option '+(v===filter?'selected':'')+'>'+v+'</option>').join('')+'</optgroup>'
 return '<select data-change="style" aria-label="전투 거리 또는 역할로 찾기" class="rolepick'+(['전체','동양','서양','즐겨찾기'].includes(filter)?'':' chosen')+'"><option value="전체">역할</option>'+opts('공격 거리',['근접','중거리','원거리'])+opts('주 역할',['방어','돌격','사격','술사','지원'])+'</select>'
}
function roleMatches(id){
 const job=Combat.book[id]
 return filter===job.role||filter===Combat.type(job)||id===12&&filter==='근접'
}
function sampleLevels(){
 const level=substate.viewLevel||1
 return '<div class="previewRank">'+[1,10,20].map(n=>chip('chartLv:'+n,'Lv.'+n,n===level)).join('')+'</div>'
}
function characteristics(i,p=null){
 const form=i===12&&(p?p.form:substate.beast),h=Combat.profile({hero:i,form})
 const data=p?p.build:Combat.pack(i,substate.viewLevel||1,[0,0,0],form)
 const armor=p?Combat.armor(m,p):data.armor
 const tempo=p?Combat.tempo(m,p):data.pace
 const power=p?Combat.power(m,p,null,Tactics.kit(p,0)):data.power
 const stat=(k,val,accent='')=>'<div><small>'+k+'</small><b class="'+accent+'">'+val+'</b></div>'
 const actual=(cur,max)=>p?Math.ceil(cur)+' / '+max:max
 const mitigation=Math.round((1-Combat.factor(armor))*100)
 const toggle=!p&&i===12?chip('chartForm',form?'산신 보기':'백호 보기',form):''
 const subject=Combat.type(h)+' '+h.role+' · '+Combat.attr[h.key]+' 중심'
 return '<div class="attr" style="--hero:'+Heroes[i].color+'">'+
  '<div class="classLine"><b>'+subject+'</b>'+toggle+'</div>'+
  '<div class="attrGrid">'+Combat.attr.map((n,k)=>stat((h.key===k?'★ ':'')+n,data.vals[k],h.key===k?'amber':'')).join('')+
  stat('기본 공격',Math.round(power))+stat('평타 간격',tempo.toFixed(2)+'초')+stat('평타 거리',h.reach)+
  stat('생명력',actual(p?.hp,data.max),'mint')+stat('마나',actual(p?.mp,data.cap),'manaInk')+stat('방어력',Number(armor.toFixed(1))+' · '+mitigation+'%')+
  '</div><p><strong>'+h.trait+'</strong> '+h.tip+'</p></div>'
}
function matchup(p){
 const e=m.get(p.target),header=Object.values(Combat.attacks)
 const markup=Object.entries(Combat.table).map(([type,values],k)=>'<tr><th>'+header[k]+'</th>'+values.map((v,i)=>'<td class="'+(v>1?'mint':v<1?'danger':'')+(e&&Combat.defense(e)===i?' marked':'')+'">'+Math.round(v*100)+'</td>').join('')+'</tr>').join('')
 const target=e?Combat.defense(e):null
 return stack(
  e?note('현재 표적　<b class="amber">'+(e.title||['보병','질주병','중장갑'][e.type])+' · '+Combat.defenses[target]+'</b><br>일반 평타 '+Math.round(Combat.outgoing(e,'hero')*100)+'% · 직접 주문 '+Math.round(Combat.outgoing(e,'spell')*100)+'%'):'',
  note('내 영웅은 영웅 방어를 사용합니다. 적의 주문은 70%만 받으며, 방어력은 주문 외 피해를 '+Math.round((1-Combat.factor(Combat.armor(m,p)))*100)+'% 줄입니다.'),
  '<table class="matchup"><caption>공격 종류별 피해율 (%)</caption><thead><tr><th>공격</th>'+Combat.defenses.map((n,k)=>'<th class="'+(target===k?'marked':'')+'">'+n+'</th>').join('')+'</tr></thead><tbody>'+markup+'</tbody></table>',
  note('표는 방어력과 방벽, 기믹을 적용하기 전의 비율입니다. 중장갑 일반병은 방어력 8.5를 추가로 갖습니다.'),
  note('영웅의 기본 공격은 영웅형, 직접 사용한 공격 기술은 주문형입니다. 근접 영웅은 건물을 제외한 대형 적에게 110 안에서 평타 피해가 35% 늘어납니다.'),
  note('동료는 종류에 따라 일반·관통·공성·마법·혼돈으로 공격합니다. 중장갑 무리에는 마법, 질주병에는 관통, 건물에는 공성이 효과적입니다.'),
  chip('status','영웅 성장'))
}

function description(i,compare=false){
 let h=Heroes[i]
 const select=compare?'<select aria-label="비교할 영웅" data-change="'+(i===hero?'first':'second')+'">'+options(i,i===hero?substate.second:hero)+'</select>':''
 const top=compare?'<div class="compareHead">'+Art.portrait(i)+select+star(i)+'</div>':Art.portrait(i)+'<div class="row btw"><h3>'+h.name+' · '+h.title+'</h3>'+star(i)+'</div>'
 return '<div class="duel stack">'+top+characteristics(i)+note('<b class="amber">'+Skills.lessons[i].combo+'</b><br>'+Skills.lessons[i].tip)+note('<b class="mint">주력기 · '+h.mainName+'</b>　'+h.main)+note('<b class="mint">보조기 · '+h.sub+'</b>　'+h.subdesc)+note('<b class="lilac">전술기 · '+Skills.moves[i].name+'</b>　'+Skills.moves[i].desc)+note('<b class="amber">궁극기 · '+h.ult+'</b>　'+h.ultdesc)+note('<b class="amber">레벨 10</b>　'+h.cap)+note('<b class="mint">레벨 20 · '+Tactics.arts[i][0]+'</b>　'+Tactics.arts[i][1]+' 주력기와 함께 9초마다 발동합니다.')+btn('take:'+i,'이 영웅 선택','gold')+'</div>'
}
function modal(title,body,wide=false){
 const y=over.querySelector('.body')?.scrollTop||0
 const shortcut=menu==='drills'&&m?.drill?chip('home','영웅 선택'):menu==='compare'?btn('gallery','22명 도감','amber'):menu==='gallery'?btn('compare','두 명 비교','amber'):''
 over.innerHTML='<div class="panel'+(wide?' wide':'')+'" role="dialog" aria-label="'+title+'"><div class="ph"><h2>'+title+'</h2><div class="row">'+shortcut+(m&&menu!=='result'&&menu!=='drills'?'<b class="amber" id="wallet">'+player().gold+' G · 월석 '+player().moon+'</b>':'')+(menu==='result'?'':btn('close',ico('x'),'',false,'닫기'))+'</div></div><div class="body">'+body+'</div></div>'
 over.hidden=false;over.className=m&&!paused&&menu!=='result'?'playpanel':''
 over.querySelector('.body').scrollTop=y
}
function resultPanel(title,content,actions){
 modal(title,content)
 over.querySelector('.panel').insertAdjacentHTML('beforeend','<div class="resultActions">'+actions+'</div>')
}
function openPanel(key,obj={}){if(key!==menu)over.innerHTML='';menu=key;substate=obj;renderPanel()}
function closePanel(){if(menu==='result')return;menu='';over.hidden=true;over.innerHTML='';substate={}}
function saveSetup(){save('setup',opt);save('hero',hero)}
function tierControl(level,mid=false){
 const k=mid?'raiseBy':'tier',min=mid?m.tier+1:1
 return stack('<div class="tierCtl">'+chip(k+':-1','−')+'<span><b id="extremeLevel">'+level+'단계</b><small id="extremePower">적 체력 ×'+Tactics.pressure(level).toFixed(2)+'</small></span>'+chip(k+':1','+')+'</div>',
  '<input type="range" class="pressure" data-change="pressure" min="'+min+'" max="999" step="1" value="'+level+'" aria-label="극한 단계">',
  row(...[1,9,99,999].map(i=>chip('exactLevel:'+i,i+'단계',level===i,i<min))))
}
function ruleBox(){
 if(!m||m.drill)return ''
 const host=me===m.leader
 const name=m.mode+(m.spicy?' '+m.tier+'단계':'')+(net?' · '+(m.leader+1)+'P 방장':'')
 return stack('<h3>'+name+'</h3>',
 host&&m.spicy&&!m.upgraded&&m.t<20&&m.tier<999?chip('raise','극한 단계 변경 · 첫 20초에 한 번'):'',
 row(host?chip('boost',m.boost?'증원 끄기':'공세 증원',m.boost):'',host?chip('fog:'+(m.fog?0:1),m.fog?'밤안개 끄기':'밤안개 켜기',m.fog):''),
 note('다음 공세 · '+(m.boost?'네 무리, 적 8명 추가':'두 무리')+' · '+(m.fog?'밤안개':'전장 전체 시야')),
 m.fog?note('본부, 영웅, 사수 지점과 아군 탑이 안개를 걷습니다. 거점에서 신호탄을 쓰면 6초간 전장을 밝힙니다.'):'')
}
function setup(){
 const goal=opt.wish??(Heroes[hero].physical?0:1)
 return stack('<h3>난이도</h3>',row(...['입문','정규','극한'].map(n=>chip('mode:'+n,n,opt.mode===n))),
 note(opt.mode==='입문'?'시작 골드 +50 · 목재 1개 추가 · 여유 있는 공격 예고':opt.mode==='극한'?'단계를 올리면 적의 체력과 중갑병 비율이 증가합니다. 10단계부터 상승폭이 완만해집니다.':'10분 안에 수비와 반격 · 최대 30번의 공세'),
 opt.mode==='극한'?tierControl(opt.tier):'',
 btn('night',ico('compass')+'<span>밤안개 · '+(opt.fog?'켬':'끔')+'<small>먼 적을 가립니다. 아군과 점령한 탑이 시야를 밝힙니다.</small></span>','box'+(opt.fog?' active':'')),
   '<h3>기술 강화</h3>',row(chip('skillOption:0','추천 자동',!opt.manualSkills),chip('skillOption:1','직접 투자',!!opt.manualSkills)),
  note('일반기 3개와 궁극기를 1 · 2 · 3 · 6레벨에 배웁니다. 전투 중 체력 표시를 눌러 투자 방식을 바꿀 수 있습니다.'),
  '<h3>교대 영웅</h3>', '<select class="box" data-change="reserve" aria-label="교대 영웅"><option value="-1">없음 · 한 명으로 출전</option>'+options(opt.reserve,hero)+'</select>',
 '<h3>회피 기술</h3>',...Tactics.steps.map((v,n)=>btn('rune:'+n,glyph({...v,icon:'dash'})+'<span>'+v.name+' · '+v.cd+'초<small>'+v.desc+'</small></span>','box'+(n===(opt.rune||0)?' active':''))),
 '<h3>목표 장비</h3>',relicPicker(goal,false),note(Tactics.relics[goal].desc+' 전투 중에도 예약을 바꿀 수 있습니다.'),
 '<h3>첫 동료 조합 목표 · '+(Bonds.pairs[opt.bondGoal]?.name||(opt.preferLimit?'한정':'초월'))+'</h3>',cols(...Mix.map((a,i)=>btn('plan:'+i,Art.partner(i)+'<span>'+a[0]+'<small>'+a[1]+'</small></span>','box'+(opt.plan===i?' active':'')))),
 btn('close','확인','gold'))
}
function help(){
 return stack(note('한가운데 달등을 지키고 10분 안에 근원과 남은 적을 모두 쓰러뜨리세요. 아래에서도 적이 들어옵니다.'),
 ...[['빈 땅 탭','목적지까지 이동 · 평타는 자동'],['적을 가로질러 끌기','적이 가득해도 원하는 끝점으로 이동'],['적 탭','가까우면 이동하며 주력기를 씁니다. 멀면 최대 5초 동안 접근해 한 번 시전합니다. 직접 찍은 이동 경로가 있으면 그 길을 지킵니다.'],['주력 버튼','탭하면 사거리 안의 적을 선택하고, 끌면 위치나 방향을 직접 조준합니다. 원위치에 놓으면 취소됩니다.'],['회피 버튼','위험 구역에서 탭하면 탈출하고, 끌면 원하는 쪽으로 회피합니다. 회피 성공 시 강화 평타와 대기시간 1초 감소.'],['연계','3초 안에 서로 다른 공격 기술 두 개를 이어 쓰면 다음 평타가 주변까지 타격합니다.'],['마무리','금빛 원이 뜬 공세병과 중장갑을 주력기로 마무리하면 2G를 얻고 다음 주력기가 빨라집니다.'],['영웅 초상 탭','레벨 2부터 영웅 고유 보조기'],['보라색 전술기','3레벨부터 탭하면 자동 조준, 끌어 놓으면 위치 지정, 원위치에서 취소'],['달 문양을 끌어 놓기','6레벨부터 궁극기 · 11·16레벨에 강화 · 원위치에서 취소'],['기술 강화','내 체력 → 기술 강화에서 자동 또는 직접 투자를 고릅니다. 회피는 따로 쓸 수 있습니다.'],['중간 보스','황동집게 · 비단잉룡 · 뇌운기린을 제한 시간 안에 처치하면 조합 보상과 인장을 얻습니다. 본부 수비가 급하면 놓쳐도 됩니다.'],['외곽 작전','붉은 탑과 달사슴은 가까이 가서 탭하세요. 오른쪽 위 탑 표시는 각 목표로 가는 단축키입니다.'],['목표 장비','골드 아래 아이콘으로 제작합니다. 가진 재료는 가격에서 빠지고 효과가 유지됩니다.'],['본부 체력 탭','본부로 이동 · 근처에서 회복'],['가방과 예약 카드','출전 중 구매·합성 · 영웅과 적은 계속 움직임'],['공세 숫자 탭','특수전과 의뢰를 고르거나 조건이 맞을 때까지 한 개를 예약합니다. 전리품에서 획득 효과를 확인하세요.'],['탑 표시','본부와 방어탑을 올리고 지원 작전에서 수리, 방호, 영입, 동료 배치를 지시합니다.'],['자동 수련','가방 → 성장에서 설정합니다. 공세마다 장비와 다음 동료 비용, 비상금 30G를 남겨 둡니다.'],['이어하기','혼자 할 때 설정 → 일시 정지 → 저장하고 나가기를 누르면 영웅 선택 화면에서 이어 할 수 있습니다.'],['목표 안내 탭','멀면 공격할 곳까지 이동합니다. 도착한 뒤 다시 눌러 직접 기술을 쓰세요. 환영 수문장은 그림자로 본체를 구별해 전장에서 탭합니다.'],['포위','적 70마리부터 10초 감소 · 55마리 미만으로 줄여 회복']].map(([k,t])=>note('<strong class="amber">'+k+'</strong>　'+t)),
 '<hr>',note('1·3·5분대 봉인 세 곳과 짝수 분 수문장 네 명을 처치합니다. 네 번째 수문장을 잡으면 양쪽 월식문이 열립니다. 원 안에서 주문 예고가 뜰 때 기술을 맞히면 차단합니다. 지휘관 둘과 가면 장수를 쓰러뜨리고 근원을 파괴한 뒤 잔당까지 소탕하세요.'),note('금색 별은 첫 수문장의 등 뒤입니다. 두 번째는 돌진 직후, 세 번째는 발밑 그림자가 있는 쪽, 네 번째와 가면 장수는 금빛이 날 때 적을 탭하세요. 봉인과 근원의 마지막 일격은 기술로 넣어야 합니다.'))
}
function drills(){
 const optId=m?.drill?player().hero:hero
 return stack(row(Art.sprite(optId),'<h3>'+Heroes[optId].name+' · '+Heroes[optId].role+'</h3>',chip('investDrill','기술 강화 연습',true)),
  note('강화 연습에서는 14포인트를 직접 배분합니다. 기술 체험과 강화 연습에서 모든 히든 조합을 시험할 수 있습니다. 연습은 전적에 남지 않습니다.'),
  btn('practice:9',Art.emblem(4,9)+'<span>월식문 돌파 · 반격 전 과정<small>114초 · 방어탑 2곳과 전설 동료 지원 · 잔당 소탕까지</small></span>','box feature raidDrill'),
  '<h3>중간 보스 · 공격을 피하고 약점 공략</h3>', '<div class="trainingGrid bounties">'+Bounties.names.map((v,i)=>btn('practice:'+(6+i),Art.emblem(i)+'<span>'+v.name+' · '+v.seconds+'초<small>'+v.hint+'</small></span>','box drill')).join('')+'</div>',
  '<h3>기술과 필수 목표</h3>', '<div class="trainingGrid">'+Battle.drills.slice(0,6).map(([name,desc,start,sec],i)=>btn('practice:'+i,'<span>'+name+' · '+sec+'초<small>'+desc+'</small></span>','box drill'+(i===0?' active':''))).join('')+'</div>')
}
function practice(n,invest=false){
 if(net||!Battle.drills[n]||m&&!m.drill&&!terminal)return
 if(!Art.images.every(a=>a.naturalWidth)){toast('전장 그림을 준비 중입니다');return}
 if(m?.drill||m&&terminal)hero=player().hero
 if(hero===opt.reserve)opt.reserve=-1
 me=0;m=Battle.practice({hero,reserve:opt.reserve,plan:opt.plan,bondGoal:opt.bondGoal,preferLimit:opt.preferLimit,manualSkills:invest||opt.manualSkills,palette:opt.palette,rune:opt.rune,wish:opt.wish},n);enter()
 if(invest)openPanel('skills',{quick:true})
}
function start(){
 if(!Art.images.every(a=>a.naturalWidth)){toast('전장 그림을 준비 중입니다');return}
 slot.clear();previousRun=null;saveSetup();me=0;m=new Battle([{hero,reserve:opt.reserve,plan:opt.plan,bondGoal:opt.bondGoal,preferLimit:opt.preferLimit,manualSkills:opt.manualSkills,random,palette:opt.palette,rune:opt.rune,wish:opt.wish}],opt);enter()
}
function enter(){
 Figures.limit(m.P.flatMap(p=>[p.hero,p.reserve]));for(let p of m.P)Figures.warm(p.hero)
 home.hidden=true;hud.hidden=false;app.classList.add('playing');terminal=false;paused=false
 clearTimeout(toastTimer);$('toast').className=''
 oldState='';lastStamp=0;shown=0;balance=0;lastPanel=null;lastBase=m.hp;lastLv=player().lv;lastCue=0;raidId=0;lastStock='';lastFlesh=0;flightAudio.clear();gestures.clear();hudTaps.clear();menu='';closePanel();pref();hudSetup();updateHUD();Painter.paint(m,me,gestures);sound('up')
 if(!pocket&&matchMedia('(pointer:coarse)').matches&&!document.fullscreenElement&&document.documentElement.requestFullscreen&&prefs.full!==false){
  try{document.documentElement.requestFullscreen().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})}catch{}
 }
}
function exit(preserve=false){
 if(m&&!net&&!m.drill&&!terminal&&!preserve)slot.clear()
 clearTimeout(toastTimer);$('toast').className=''
 stopNetwork();m=null;menu='';paused=false;Sounds.silence(false);closePanel();gestures.clear();showHome();try{screen.orientation?.unlock?.()}catch{}
}
function action(...args){
 if(!m||terminal||paused)return
 if(net){netAction(args);return}
 m.action(me,args)
 combatAudio(player())
 check()
}
function check(){
 let p=player();updateDiscoveries(p)
 for(let a of m.events)if(a.id>shown){if(a.who<0||a.who===me)toast(a.label);shown=a.id}
 if(m.state!=='play'&&!terminal){
  if(!net&&!m.drill)slot.clear()
  terminal=true;gestures.clear();let win=m.state==='won';clearTimeout(toastTimer);$('toast').className='';$('toast').textContent=''
  if(m.drill){sound(win?'end':'lost');openPanel('result');return}
  if(m.endlessAt){
   save('longest',Math.max(read('longest',0),m.t-m.endlessAt));sound('lost');openPanel('result');return
  }
  let got=[win,win&&!m.damaged&&m.hp===m.max,m.reward.includes(6)||m.reward.includes(7),win&&m.spicy,p.flame,p.thaw,m.bountyWins.length===3]
  got.forEach((yes,i)=>{if(yes&&!medals.includes(i))medals.push(i)});save('medals',medals)
  let rec={hero:p.hero,manualSkills:p.manualSkills,bondGoal:p.bondGoal,preferLimit:p.preferLimit,plan:p.plan,wish:p.wish,rune:p.rune,relic:p.relic,captures:m.captures,links:p.links,evaded:p.evaded,damage:Math.floor(p.damage),mode:m.mode,tier:m.tier,fog:m.fog,fortify:m.keep.levels.slice(),blocks:p.blocks,sweep:m.sweep?.total||0,changed:!!m.changed,win,sec:m.t,why:m.reason,kills:m.kills,mix:p.historyLog.slice(),hp:m.hp,wave:m.wave,gear:p.gear.slice(),seals:m.seals,gates:m.gates,firstDanger:m.firstDanger,bountyWins:m.bountyWins.slice(),ranks:p.ranks.slice()}
  records.unshift(rec);records=records.slice(0,30);save('records',records);sound(win?'end':'lost');openPanel('result')
 }
}
function hudSetup(){
 const stat=(a,id,name)=>btn(a,'<span><b id="'+id+'Name"></b> <small id="'+id+'Text"></small></span><i><b id="'+id+'Bar"></b></i>'+(id==='life'?'<i class="manaLine"><b id="manaBar"></b></i><i class="xpLine"><b id="xpBar"></b></i>':''),'meter',false,name)
 $('left').innerHTML=stat('status','life','영웅 상태')+btn('shop',ico('coin')+'<span id="money"></span>','',false,'장비 구매')+btn('swap','<span id="reserve"></span><small>교대</small>','miniHero',false,'교대 영웅')
 $('center').innerHTML=stat('back','base','본부로 복귀')+btn('challenge','<span id="clock"></span><small id="wave"></small>','watch',false,'공세 기록과 도전')
 $('right').innerHTML=btn('challenge',ico('flag')+'<span id="kills"></span>','',false,'도전')+(net?btn('team',ico('party'),'',false,'팀'):'')+btn('settings',ico('settings'),'',false,'설정')
 $('bag').innerHTML='<button id="aux" class="radial aux" data-a="sub"><span class="inner" id="av"></span><span class="cd" id="subcd"></span><em id="subname"></em></button>'+btn('party',ico('bag')+'<span class="hidetiny">가방</span>','satchel',false,'가방')+btn('recipe','<span id="craft"></span>','',false,'목표 조합')
 const special=(id,icon,txt)=>'<button class="radial '+id+'" id="'+id+'" aria-label="'+txt+'"><span class="inner">'+ico(icon)+'</span><span class="cd" id="'+id+'CD"></span><em>'+txt+'</em></button>'
 $('cast').innerHTML=special('dash','dash','회피')+special('aim','aim','주력')+special('tech','gem','전술기')+'<button class="radial moon" id="moon"><span class="inner"><img src="icon.svg" alt="궁극기"></span><span class="cd" id="ultcd"></span><em id="ultname"></em></button>'+btn('lens','','lens',false,'빠른 장비')
 $('outposts').innerHTML=btn('mission',ico('fort')+'<span id="holds"></span><span id="aura"></span>','report',false,'거점과 전황')
 $('aim').querySelector('em').id='aimLabel'
 for(let id of ['aim','aux','tech','moon'])$(id).insertAdjacentHTML('beforeend','<span class="rankdots" id="'+id+'Dots" aria-hidden="true"></span>')
 $('notice').innerHTML=''
 $('buyBar').innerHTML=btn('planned','<span id="wantIcon"></span><span id="wantText"></span><i id="budget"></i>','forgequick',false,'목표 장비 확인')
}
function setText(id,t){let el=$(id);if(el&&el.textContent!==String(t))el.textContent=t}
function updateHUD(){
 if(!m)return
 const p=player(),h=Heroes[p.hero],x=m.t
 combatAudio(p)
 if(lastLv<p.lv&&p.lv!==20){
  sound('up')
  if(p.lv===4||p.lv===11||p.lv===16){
   const slot=p.lv===4?p.ranks.indexOf(2):3
   if(p.manualSkills)toast(p.lv===4?'내 체력 탭 · 기술 포인트 투자':'궁극기 강화 가능 · 내 체력 탭')
   else if(slot>=0)toast(Skills.labels(p.hero)[slot]+' '+p.ranks[slot]+'단계 · 자동 강화')
  }
 }
 if(lastBase>m.hp&&x-lastStamp>.5){sound('bad');lastStamp=x}
 
 lastBase=m.hp;lastLv=p.lv
 if(oldState!==[p.hero,p.reserve,p.form].join()){
  const move=Skills.moves[p.hero]
  // Mount the cached crest directly in the control. The selection paintings
  // and the tap-to-activate portrait keep the artwork the player picked.
  $('aim').querySelector('.inner').replaceChildren(SpellArt.motif(p.hero,0,p.form))
  $('tech').querySelector('.inner').innerHTML=ico(move.icon);$('tech').querySelector('em').textContent=move.name
  $('tech').setAttribute('aria-label','전술기 '+move.name)
  for(const [id,i] of [['aim',0],['aux',1],['moon',3]])$(id).setAttribute('aria-label',Skills.slots[i]+' '+Skills.labels(p.hero)[i])
  $('av').innerHTML=p.hero===12?Art.emblem(p.form?1:0,11):Art.sprite(p.hero);$('av').style.filter=Art.tones[p.palette];$('reserve').parentNode.hidden=p.reserve<0
  $('reserve').innerHTML=p.reserve>=0?Art.sprite(p.reserve):''
  oldState=[p.hero,p.reserve,p.form].join()
 }
 setText('lifeName',h.name+' Lv.'+p.lv);setText('lifeText',p.death?'부활 '+Math.ceil(p.death):p.points?'기술 +'+p.points:p.lv>=6&&!p.trait?'특성 +':Math.ceil(p.hp))
 $('lifeBar').style.width=Math.max(0,p.hp/p.max*100)+'%'
  $('manaBar').style.width=100*p.mp/p.cap+'%'
  const floorXP=Tactics.xp[p.lv-2]||0,nextXP=Tactics.xp[p.lv-1]
  $('xpBar').style.width=(nextXP==null?100:100*Math.max(0,Math.min(1,(p.xp-floorXP)/(nextXP-floorXP))))+'%'
  $('lifeBar').closest('button').classList.toggle('hurt',!!p.flinch&&prefs.motion!==false)
  $('av').parentNode.classList.toggle('wound',!!p.flinch&&prefs.motion!==false)
 setText('baseName',['달등','달등 Ⅰ','달등 Ⅱ','달등 Ⅲ'][m.keep.levels[0]]);setText('baseText',m.hp+(m.shield?' +'+m.shield:''));$('baseBar').style.width=100*m.hp/m.max+'%'
 if(net)$('right').querySelector('[data-a="team"]').classList.toggle('urgent',m.P.some(a=>a.i!==me&&a.online&&a.request?.until>x))
 setText('money',p.gold);setText('clock',time(m.drill?Math.max(0,Math.ceil(m.drill.until-x)):x-m.endlessAt));setText('wave',m.drill?'연습':m.endlessAt?'무한 '+m.wave:'공세 '+m.wave+'/30')
 setText('kills',m.siege<10?'포위 '+Math.ceil(m.siege):m.kills)
 $('kills').parentNode.classList.toggle('urgent',m.siege<10)
 $('kills').parentNode.classList.toggle('ready',!m.drill&&!m.booking&&!m.objective&&m.siege===10&&m.t<430&&Missions.some((_,n)=>m.eligible(p,n)))
 function ring(el,id,cd,max,level){
   const k=['aim','aux','tech','moon'].indexOf(el),low=k>=0&&p.mp+.0001<Combat.cost[k]&&p.lv>=level
   setText(id,p.lv<level?'Lv.'+level:cd>.01?Math.ceil(cd):low?'마나':'')
   $(el).classList.toggle('spent',low)
   $(el).style.setProperty('--ready',p.lv<level?'0%':100*Math.max(0,1-cd/max)+'%')
  }
 const cds=Tactics.abilityCD(p)
 ring('aux','subcd',p.cool[1],cds[1],2);ring('moon','ultcd',p.cool[2],cds[2],6)
 ring('tech','techCD',p.techCD,Skills.cooldown(p),3)
 ;['aim','aux','tech','moon'].forEach((v,i)=>setText(v+'Dots','•'.repeat(p.ranks[i])))
 ring('dash','dashCD',p.dashCD,Tactics.spell(p).cd,1)
 ring('aim','aimCD',p.cool[0],cds[0],1)
 setText('aimLabel',p.pursuit?(p.pursuit.move?'추격 중':'시전 예약'):p.cool[0]>0?h.mainName:'주력')
 $('dash').classList.toggle('evade',!!Tactics.danger(m,p)&&p.dashCD<=0)
 $('aim').classList.toggle('focused',p.focus>0||p.lastSkill==='sub'||p.lastSkill==='tech'||p.lastSkill==='ult')
 $('aim').classList.toggle('master',p.lv>=20&&!p.artCD)
 $('aux').classList.toggle('focused',p.lastSkill==='main'||p.lastSkill==='tech')
 $('tech').classList.toggle('focused',p.lv>=3&&!p.techCD&&!!p.lastSkill&&p.lastSkill!=='tech')
 $('dash').style.setProperty('--skill',Tactics.spell(p).color)
 updateStrategy(p)
 let ready=[!!p.trace,true,true,p.markAt||m.get(p.mark),p.power,m.own(p,'ice').length,true,p.hp<p.max&&m.mob.some(e=>e.rose>0),m.own(p,'turret').length,true,p.caught.length,true,true,p.trail.length>1||p.knot,m.own(p,'clay').length,p.tide,true,Math.hypot(p.x-480,p.y-270)<135,p.ball,p.history.length,p.history.length>1,p.marks.length>1]
 $('aux').classList.toggle('waiting',p.lv>=2&&!p.cool[1]&&!ready[p.hero])
 $('aux').classList.toggle('awakened',p.lv>=10)
 if(p.hero===11&&!p.cool[1])$('aux').style.setProperty('--ready',m.t%1*100+'%')
 setText('subname',p.hero===12?(p.form?'산신으로':'백호로'):h.sub);setText('ultname',h.ult)
 let u=Battle.next(p);setText('craft',nextLabel(p,u))
 $('craft').parentNode.classList.toggle('ready',!!u&&(u[0]==='bond'?Bonds.active(p,u[1]):p.gold>=u[2]&&(u[0]==='mix'&&!Battle.cost(p,u[1]).locked||u[0]==='up'&&p.moon>0&&!Battle.cost(p,u[1]).locked||u[0]==='ascend'&&p.moon>=2&&!!Bonds.mate(p,u[1])||u[0]==='limit'&&p.moon>=2&&p.token>0||u[0]==='exchange')))
 const lens=$('cast').querySelector('.lens');lens.hidden=!p.potion&&!Tactics.kit(p,6);lens.id='item';lens.hidden=p.death?!p.talisman:lens.hidden
 lens.textContent=p.death?'부활':p.item===7?(p.potion===2?'영약':'물약'):p.itemCD>0?Math.ceil(p.itemCD):'취약'
 const prize=Bounties.active(m)
 let active=m.mob.filter(e=>e.kind&&!e.aux&&!e.side&&!['chase','double'].includes(e.kind)&&e.hp>0)
 // Card order follows the two entrances, not the enemy creation order.
 if(active.length===2)active.sort((a,b)=>a.x-b.x)
 let remaining=m.objective?Math.max(0,Math.ceil(m.objective.end-x)):0
 let tb=active.map(e=>{
  const dest=orderDest(p,e)
     const warp=Siege.portal(m,p,e)
   const help=warp?'달문으로 이동':dest?(Siege.guardian(e)?'원 안으로 접근':e.kind==='gate1'&&!e.open?'등 뒤로 이동':'가까이 이동'):Siege.guardian(e)?e.warn?'지금 탭 · 차단':e.kind==='sol'?'본부 공격 차단':'회복 차단':e.open?'':hint(e)
  const life=e.armor>0?'방벽 '+Math.ceil(e.armor/e.maxArmor*100):Math.max(1,Math.ceil(e.hp/e.max*100))
  return btn('order:'+e.id,'<span>'+e.title+' '+life+'% <small>'+remaining+'초</small><small class="order">'+help+'</small></span>',warp?'warp':Siege.guardian(e)&&e.warn?'signal':'',e.kind==='gate3'&&!e.open)
 }).join('')
 if(m.final&&m.sweep){
  const target=Siege.next(m,p)
  const tip=!target?'포획 해제 대기':Siege.portal(m,p,target)?'달문 이동':orderDest(p,target)?'추격':'주력기'
  tb=btn('sweep','<span>잔당 소탕 · '+m.sweep.remaining+' <small>'+remaining+'초</small><small class="order">'+(target?.title||(target?['보병','질주병','중장갑'][target.type]:'포획 중'))+' · '+tip+'</small></span>','warp',!target)
 }
 if(!tb&&m.quest){
  const ring=m.quest.ring,outside=ring&&Math.hypot(p.x-ring.x,p.y-ring.y)>=ring.r
  tb=btn(outside?'duel':'challenge',Missions[m.quest.n][0]+' · '+Math.ceil(m.quest.end-x)+'초'+(outside?'　원으로 이동':''),'')
 }
 if(!tb&&prize){
  const help=prize.warn?(prize.second?Bounties.names[prize.bounty].second:Bounties.names[prize.bounty].hint):prize.counter>0?Bounties.hint(prize):orderDest(p,prize)?'탭하여 접근':Bounties.hint(prize),v=Bounties.names[prize.bounty]
  tb=btn('order:'+prize.id,'<span>중간 보스 · '+prize.title+' '+Math.ceil(prize.hp/prize.max*100)+'% <small>'+Math.ceil(prize.end-x)+'초</small><small class="order">'+help+'　·　'+v.reward+'</small></span>','prize'+(prize.counter>0?' exposed':''))
 }
 if(tb!==lastPanel&&!heldUi.size){$('targetbar').innerHTML=tb;lastPanel=tb}
 const blocked=m.mob.some(e=>e.kind&&(!e.aux||e===prize)&&e.y<(e.kind==='gate1'?218:193)&&e.hp>0&&Math.abs(e.x-480)<(active.length>1?284:179))
 if(!heldUi.size)$('targetbar').classList.toggle('dockLow',!!tb&&blocked)
 let msg=p.death?'부활까지 '+Math.ceil(p.death)+'초':m.siege<10?'포위 '+m.live+' · 55 미만으로 줄이세요':x<7?'땅 탭 이동 · 적 탭 공격':x<12?'적 사이를 끌어 놓으면 이동':x<19?'붉은 예고에 회피 탭':x<24?(p.lv>=3?'보라색 버튼 탭 · '+Skills.moves[p.hero].name:'레벨 3에 전술기 해금'):x<31?(p.lv>=3?Skills.lessons[p.hero].touch:'영웅 초상 탭 · 보조기'):x<38?'붉은 탑 근처에서 탑을 탭':x>=160&&x<180?'추격자 회피 · '+Math.ceil(180-x)+'초':x>=280&&x<300?'쇄도전 +'+m.bonus+'G':p.choices?'가방에서 보물 선택':m.quest?.ring?(m.quest.n===7?'연결된 적 하나에 집중':'원 안에서 피해 +30%'):m.quest?Missions[m.quest.n][0]+' 진행 중':''
 if(m.drill&&!p.death&&m.siege===10)msg=m.drill.n>=6?'':m.drill.n?(x-m.drill.start<6&&!active.some(e=>e.open)?m.drill.desc:'연습 · 시간 탭으로 구간 선택'):x-m.drill.start<8?Skills.lessons[p.hero].touch:x-m.drill.start<14?'달 문양을 끌어 궁극기':'연습 · 시간 탭으로 구간 선택'
 if(prize&&!p.death&&m.siege===10){
  if(m.quest)msg=prize.title+' · '+Math.ceil(prize.end-x)+'초'
  else if(x<280||x>=300||m.drill)msg=prize.counter>0?'금빛 약점 · 기술 집중':prize.warn?'예고에서 벗어나면 약점 노출':'선택 전투 · 놓쳐도 수비 계속'
 }
 const soon=Bounties.names[m.bountyIndex]
 if(!m.drill&&!m.endlessAt&&!m.quest&&!m.objective&&!p.death&&m.siege===10&&soon&&soon.start>x&&soon.start-x<=4)msg=soon.name+' · '+Math.ceil(soon.start-x)+'초 뒤'
 if(m.front.length&&!p.death&&m.siege===10){
  msg=m.final?'추가 증원 없음 · 남은 적을 탭':m.stage===-1?'원 안에서 기술로 주문 차단':m.stage===0?'호위관 격파 시 증원관 방벽 해제':m.stage===1?(m.key?'열쇠로 가면 한 겹 제거':'금빛일 때 기술로 가면 파괴'):'근원에 기술로 마지막 일격'
 }
 if(!msg){let n=Schedule[m.schedule];if(n&&n[0]-x<12)msg=Names[n[2]]+' · '+Math.ceil(n[0]-x)+'초 뒤'}
 setText('advice',msg);setText('wallet',p.gold+' G · 월석 '+p.moon)
 if(net&&menu==='skills'&&substate.spending&&!p.points)closePanel()
 if(!heldUi.size&&['party','formula','upgrade','challenge','ask','summon','shop','status','trainingPicker','skills','mission','orders','keep','team','spoils','bonds','goals','secrets','ex','design','designs'].includes(menu)){
  let stamp=[menu,menu==='status'?[p.form,Math.floor(m.t),p.buildId]:0,p.training,p.trained,menu==='trainingPicker'?[m.savings(p).reserve,m.savings(p).held]:0,menu==='shop'?Math.ceil(p.elixirCD):menu==='spoils'?[Math.floor(m.t),p.ward,p.oneLife]:0,(['mission','keep','orders','team','party'].includes(menu)?keepStamp(p):''),p.bondMask,p.deeds,p.bondGoal,p.preferLimit,p.plan,p.locks,p.odds,p.want,p.treasure,
   (['party','goals','upgrade','formula','ex'].includes(menu)?[...p.bases,...p.pets,...p.stash].map(u=>[u.type,u.level,+u.lock,+u.def,u.other].join('')).join('-'):''),
   (menu==='party'||menu==='goals'?m.P.map(a=>a.pets.map(u=>u.type+'_'+u.other).join(',')).join(' '):''),p.manualSkills,p.points,p.ranks,p.hero,p.gold,p.moon,p.relic,p.wish,m.bountyId,m.bountyWins.length,m.captures,m.captains,m.hunts,m.wildRound,p.pets.length,p.bag,p.bases.length,p.lv,p.trait,p.choices,p.ticket,p.gear,p.potion,m.quest?.n,m.booking?.n,m.reward.length,m.t<20,menu==='challenge'||menu==='ask'?[m.kills,m.wk,Math.floor(m.t),!!p.death]:0].join('/')
  if(stamp!==lastStock){lastStock=stamp;renderPanel()}
 }
}
// A boss card can act as a single tap approach order. The next tap still casts the skill.
function orderDest(p,e){
 if(!e||e.kind==='gate3'&&!e.open)return null
 const dx=e.x-480,dy=e.y-270,r=Math.hypot(dx,dy)||1
 if(Siege.guardian(e)&&Math.hypot(p.x-e.x,p.y-e.y)>112)return {x:e.x-dx/r*65,y:e.y-dy/r*65}
 const back=e.kind==='gate1'&&!e.open
 const behind=(p.x-e.x)*dx+(p.y-e.y)*dy>0
 if((!back||behind)&&Math.hypot(e.x-p.x,e.y-p.y)<Battle.range(p)+e.size-1)return null
 const k=back?68:-Math.min(126,r*.7)
 return {x:e.x+dx/r*k,y:e.y+dy/r*k}
}
function hint(e){return Battle.prototype.hint.call(m,e)}

const tabbar=()=>row(...[['party','동료'],['shop','장비'],['summon','소환'],['status','성장']].map(([a,b])=>chip(a,b,a===menu)))
function petName(u){return ['','희귀 ','전설 ','초월 ','한정 '][u.level]+Mix[u.type][0]}
function compactPrice(p,c){
 return c.locked?'잠금':c.g+'G'+(c.tickets?' · '+c.tickets+'장':'')
}
function nextLabel(p,u){
 if(!u)return '동료'
 const [cmd,i,g]=u
 if(cmd==='locked')return '잠금 확인'
 if(cmd==='exchange')return Mix[p.stash[i].type][0]+' 출전'
 if(cmd==='bond')return Bonds.pairs[i].name+(Bonds.active(p,i)?' 발동':' 조건')
 if(cmd==='mix')return Mix[i][0]+(Battle.cost(p,i).locked?' 잠금':' '+g+'G')
 const moon=cmd==='up'?1:2,stage=cmd==='up'?'전설':cmd==='limit'?'한정':'초월'
 if(cmd==='limit'&&!p.token)return 'S 증표 필요'
 return stage+(p.moon<moon?' 월석 '+(moon-p.moon):' '+g+'G')
}
function countMask(n){let c=0;while(n){n&=n-1;c++}return c}
function pathInfo(p,goal=p.plan,limit=p.preferLimit,bond=p.bondGoal){
 const z=Bonds.forecast(p,goal,limit,bond)
 const shortage=z.missing.map((n,i)=>n?Basics[i]+' ×'+n:'').filter(Boolean)
 const high=Bonds.primary(p,goal)
 const name=p.ascended?(high?.level>=3?petName(high):'전설 '+Mix[goal][0]):(limit?'한정 ':'초월 ')+Mix[goal][0]
 const title=bond>=0?Bonds.pairs[bond].name:name
 const missing=[...shortage,z.moon>p.moon?'월석 ×'+(z.moon-p.moon):'',z.token&&!p.token?'S 증표':''].filter(Boolean)
 const costs=[z.gold+'G',z.moon?'월석 '+z.moon:'',z.token?'S 증표':''].filter(Boolean)
 const waiting=bond>=0&&!Bonds.meet(m,p,bond)
 return '<div class="pathinfo"><b>'+title+(z.gold?'까지　'+costs.join(' · '):waiting?' · 조건 대기':bond>=0&&!Bonds.active(p,bond)?' · 출전 필요':' · 완성')+'</b>'+
  (missing.length?'<small>부족　'+missing.join(' · ')+'</small>':'')+
  (shortage.length?'<small>부족분 구입 시 총 '+z.due+'G'+(z.tickets?' + 선택권 '+z.tickets+'장':'')+'</small>':'')+
  (z.blocked.length||z.protected?'<small class="danger">잠금 확인 · '+(z.blocked.join(', ')||'기본 재료')+'</small>':'')+
  (waiting?'<small>조건　'+Bonds.pairs[bond].condition+'</small>':'')+'</div>'
}
function rosterList(p,arr,n){
 return arr.map((u,i)=>{
  let name=n?petName(u):Basics[u.type]
  const b=chip('lock:'+n+':'+i,u.lock?'잠금 해제':'잠금',u.lock)
  const detail=u.level===4?Bonds.specials[u.type][0]+' · '+Bonds.specials[u.type][1]:n?Bonds.roles[u.type][1]+(u.other>=0?' + '+Mix[u.other][0]+'의 '+Bonds.roles[u.other][0]:''):'기본'
  const change=chip('follow:'+n+':'+i,u.def?(p.camp?'사수 중':'수비 중'):'동행 중',!u.def)
  const grade=n===1&&(u.level===1||u.level===2&&!p.ascended)
  return '<div class="box stack friend"><div class="row">'+(n?Art.partner(u.type,u.level):Art.sprite(u.type,true))+'<span><b>'+name+'</b><small>'+detail+'</small></span></div>'+row(b,n===2?chip('ex:'+i,'출전'):change,grade?chip('upgrade:'+i,'승급',false,u.lock):'')+'</div>'
 }).join('')
}
function party(p){
 const team=Bonds.party(m,p),add=team.add,u=Battle.next(p)
 const name=p.bondGoal>=0?Bonds.pairs[p.bondGoal].name:Mix[p.plan][0]
 const trial=m.drill?.n===0
 const treasure=p.choices||trial?stack(note(trial?'연습 · 인장 3개와 빙벽 조건 완료. 보물은 바꿀 수 있습니다.':'B 의뢰 · 이 판에서 쓸 보물을 고르세요.'),row(chip('treasure:1','은방울 · 감속',p.treasure===1),chip('treasure:2','길잡이별 · 강화',p.treasure===2))):''
 return stack(tabbar(),treasure,
 row(chip('bonds','히든 '+countMask(p.bondMask)+' / 6',!!p.bondMask),chip('goals','목표 · '+name),chip('summon','선택권 '+p.ticket)),
 '<div class="roles">'+team.counts.map((num,n)=>btn('formula:'+n,Bonds.roles[n][0]+(num?' '+num:''),'role'+(num?' on':''),false,Mix[n][0]+' · '+Bonds.roles[n][1])).join('')+'</div>',
 note((add!=null?'추천 '+Mix[add][0]+' · '+Mix[add][1]:'추천 역할 충족')+(team.dupes.length?'　중복 '+team.dupes.join(' · '):'')),
 '<div class="cols petgrid">'+Mix.map(([label,role,a,b],i)=>{
  const have=Bonds.primary(p,i)
  const info=have?p.stash.includes(have)?'대기 중':have.other===i?'흡수됨':'출전 중':compactPrice(p,Battle.cost(p,i))
  return btn('formula:'+i,Art.partner(i,have?.level)+'<span>'+label+'<small>'+info+'</small></span>','box'+((p.bondGoal>=0?Bonds.pairs[p.bondGoal].types.includes(i):p.plan===i)?' active':''))
 }).join('')+'</div>',
 row(chip('backpets','전체 수비'),chip('orders','지원 작전'),u?chip('recipe','다음 · '+nextLabel(p,u)):''),
 '<h3>상위 동료 '+p.pets.length+' / 2</h3>',rosterList(p,p.pets,1)||note('조합을 골라 동료를 합성하세요.'),
 p.stash.length?'<h3>대기 동료</h3>'+rosterList(p,p.stash,2):'',
 '<h3>기본 동료</h3>',rosterList(p,p.bases,0))
}
function costs(p,i,up,c){
 const info=[(up?'전설 50G · 월석 1':'합성 20G')]
 if(c.missing.length)info.push('보충 '+c.missing.map(t=>Basics[t]).join(', ')+(c.tickets?' · 선택권 '+c.tickets+'장':'')+(c.missing.length>c.tickets?' · '+30*(c.missing.length-c.tickets)+'G':''))
 let where=up?'upgrade':'formula',target=up?substate.id:i
 return note(info.join(' + '))+(c.field.length?note('<b class="danger">출전 해제 · '+c.field.map(t=>Basics[t]).join(', ')+'</b>'):'')+
 (c.missing.length&&p.ticket?chip(where+':'+target+':'+(substate.q===1?0:1),substate.q===1?'선택권 적용':'선택권 아끼기 · '+(c.tickets*30)+'G 더 사용'):'')
}
function showRecipe(p,i){
 const c=Battle.cost(p,i,false,substate.q===1),a=Mix[i],have=Bonds.primary(p,i)
 const k=p.pets.indexOf(have)
 const existing=have?row(k<0?chip('ex:'+p.stash.indexOf(have),'대기 동료 출전'):have.type===i&&(have.level===1||have.level===2&&!p.ascended)?chip('upgrade:'+k,'보유 동료 승급'):chip('party','출전 중'),chip('goals','예약 보기')):''
 return stack('<div class="row">'+Art.partner(i)+'<span>'+a[1]+' · '+Basics[a[2]]+' + '+Basics[a[3]]+'<small>'+Bonds.roles[i][1]+'</small></span></div>',existing,
  costs(p,i,false,c),p.pets.length===2?note('상위 자리가 차서 대기 명단에 추가됩니다.'):'',
  c.locked?btn('summon','소환에서 재료 잠금 해제'):btn('mix:'+i+':'+c.g+':'+c.signature,(have?'한 마리 더 · ':'')+compactPrice(p,c)+' 합성','gold',c.g>p.gold),
  p.ascended?row(chip('reserve:'+i+':0','동료 예약'),chip('party','목록')):row(chip('reserve:'+i+':0','초월 예약',p.bondGoal<0&&!p.preferLimit&&p.plan===i),chip('reserve:'+i+':1','한정 예약',p.bondGoal<0&&p.preferLimit&&p.plan===i),chip('party','목록')),
  note('초월 · 희귀 '+Mix[a[4]][0]+'의 '+Bonds.roles[a[4]][0]+'까지 수행합니다.'),
  note('한정 · '+Bonds.specials[i].join('　')+' 대기 5초.'),
  pathInfo(p,i,p.plan===i&&p.preferLimit,-1),chip('bonds','히든 조합 확인'))
}
function upgrade(p,k){
 const u=p.pets[k];if(!u)return note('출전 동료를 확인하세요.')
 const c=Battle.cost(p,u.type,true,substate.q===1),a=Mix[u.type],other=Bonds.mate(p,u.type)
 if(u.lock)return stack(note(petName(u)+' · 잠금을 풀면 승급할 수 있습니다.'),chip('lock:1:'+k,'잠금 해제'),chip('party','동료로'))
 const ready=p.gold>=90&&p.moon>=2
 const mate=other?(other.reserve?'대기 ':'출전 ')+Mix[a[4]][0]+' 소모':Bonds.mate(p,u.type,true)?'짝 동료 잠금 중':'희귀 '+Mix[a[4]][0]+' 필요'
 return stack('<div class="row">'+Art.partner(u.type,u.level+1)+'<h3>'+petName(u)+'</h3></div>',u.level===1?
  stack(note(Basics[a[2]]+' + '+Basics[a[3]]+' · 특성을 골라 승급하세요.'),costs(p,u.type,true,c),
   c.locked?chip('summon','재료 잠금 해제'):row(...['공격 +30%','간격 −26%'].map((s,i)=>btn('up:'+k+':'+(i+1)+':'+c.signature,'<span>'+s+'<small>'+compactPrice(p,c)+'</small></span>','box',p.moon<1||p.gold<c.g))),
   note(p.moon<1?'월석은 봉인 파괴 또는 C 의뢰로 얻습니다.':'특성은 초월과 한정 승급 뒤에도 유지됩니다.')):
  stack(note('월석 2 · 90G · 초월과 한정 중 한 번'),
   btn('ascend:'+k+':'+u.type+':'+(other?(other.reserve?'s':'p')+other.index:''),'<span>초월 · '+mate+'<small>'+a[1]+' + '+Mix[a[4]][1]+'</small></span>','box active',!other||!ready),
   !other?Bonds.mate(p,u.type,true)?chip('party','동료 잠금 확인'):chip('formula:'+a[4],Mix[a[4]][0]+' 조합'):'',
   btn('limit:'+k+':'+u.type,'<span>한정 · '+Bonds.specials[u.type][0]+'<small>S 증표 소모 · '+Bonds.specials[u.type][1]+' 대기 5초.</small></span>','box',!p.token||!ready)),
  chip('party','동료로'))
}
function goalPanel(p){
 const u=Battle.next(p)
 const picks=p.bondGoal>=0?Bonds.pairs[p.bondGoal].types:[p.plan,Mix[p.plan][4]]
 const current=p.bondGoal>=0?Bonds.pairs[p.bondGoal].name:p.preferLimit?'한정':'초월'
 return stack(row(...picks.map(n=>btn('formula:'+n,Art.partner(n)+'<span>'+Mix[n][0]+'<small>'+Bonds.roles[n][0]+'</small></span>','box'))),
  pathInfo(p),u?.[0]==='bond'&&Bonds.active(p,u[1])?note('<b class="mint">'+current+' 발동 중</b>'):u?btn('recipe','다음 · '+nextLabel(p,u),'gold'):note('완성했습니다.'),
  note('현재 가진 재료와 동료를 뺀 금액입니다. 예약한 뒤 직접 눌러 구매하세요.'),
  '<h3>'+(p.ascended?'승급 완료 · 초월과 한정은 한 판에 한 번':'목표 변경 · '+current)+'</h3>',
  p.ascended?row(chip('party','동료 편성'),chip('bonds','히든 조합')):row(chip('reserve:'+p.plan+':0','초월',p.bondGoal<0&&!p.preferLimit),chip('reserve:'+p.plan+':1','한정',p.bondGoal<0&&p.preferLimit),chip('bonds','히든',p.bondGoal>=0)),
  '<h3>팀의 동료 역할</h3>',...Bonds.roles.map(([a,b],i)=>{
   const who=m.P.filter(v=>Bonds.inside(v,i)).map(v=>Heroes[v.hero].name)
   return btn('formula:'+i,'<span>'+a+' · '+(who.join(', ')||'비어 있음')+'<small>'+b+'</small></span>','box')
  }),chip('party','동료로'))
}
function bondBook(p){
 const seen=discoveries.pairs|(p?.foundMask||0)
 const cards=Bonds.pairs.map((v,i)=>{
  const count=p?v.types.filter(t=>Bonds.inside(p,t)).length:0
  const flag=seen&(1<<i),taken=p&&Bonds.active(p,i)
  const met=p&&Bonds.meet(m,p,i),blocked=p&&Bonds.unavailable(m,p,i)
  const state=taken?'발동 중':p?(blocked?'이번 판 마감':(met?'조건 완료':'조건 대기')+' · '+count+'/2'):flag?'발견':'미발견'
  const icons='<div class="partners">'+v.types.map(t=>Art.partner(t)).join('')+'</div>'
  return '<div class="bondcard'+(taken?' breathing':'')+'" style="--tone:'+v.color+'"><div class="row">'+icons+'<div><b>'+v.name+' · '+state+'</b><small>'+v.types.map(t=>Mix[t][0]).join(' + ')+'</small></div></div>'+
    note('<strong>'+(met?'✓ ':'')+v.condition+'</strong>　'+v.effect)+
    (p&&!taken&&!blocked?row(p.bondGoal===i?chip('goals','예약 확인',true):chip('bondPlan:'+i,'조합 예약'),i<2&&(p.choices||m.drill?.n===0)?chip('party','보물 선택'):i<3&&!met&&!m.drill?chip('challenge','의뢰 확인'):''):'')+'</div>'
 })
 const tracked=p&&p.bondGoal>=0?p.bondGoal:-1
 if(tracked>0)cards.unshift(cards.splice(tracked,1)[0])
 return stack(p?row(chip('party','동료'),chip('goals','예약'),chip('secrets','히든 임무')):row(chip('records','전적'),chip('secrets','히든 임무')),
  note('발견 '+countMask(seen)+' / 6 · 동료 둘과 조건을 갖추면 자동 발동합니다. 초월에 흡수한 역할도 셉니다.'+(p?.procCount?' 발동 '+p.procCount+'회.':'')),
  ...cards,note('발견 기록은 남고 효과는 매 판 새로 얻습니다. 조합이 풀리면 효과가 멈춥니다.'))
}
function secretPanel(p){
 const seen=discoveries.deeds|(p?.deeds||0)
 return stack(row(chip('bonds','히든 조합'),p?chip('party','동료'):chip('records','전적')),
  note('숨은 임무 · 판마다 한 번 자동 지급합니다. 연습 결과는 기록하지 않습니다.'),
  ...Bonds.deeds.map((v,i)=>stack('<h3>'+v.name+' · '+(p?.deeds&(1<<i)?'성공':seen&(1<<i)?'발견':'도전')+'</h3>',note(v.hint+'　→　'+v.gift))),
  '<h3>해빙 · '+(p?.thaw?'발동':medals.includes(5)?'발견':'도전')+'</h3>',
  note('브린의 급속 냉각 한 번으로 적 다섯을 처치하면 이후 빙결 지점에 불길이 남습니다.'),
  '<h3>중간 보스</h3>',...Bounties.names.map((v,i)=>'<div class="bountyrow">'+Art.emblem(i)+'<span><b>'+v.name+' · '+time(v.start)+'</b><small>'+v.hint+'　'+v.mark+' + '+v.reward+'</small></span></div>'))
}
function updateDiscoveries(p){
 if(!p||m.drill)return
 const pairs=discoveries.pairs|p.foundMask,deeds=discoveries.deeds|p.deeds
 if(discoveries.pairs!==pairs||discoveries.deeds!==deeds){
  discoveries={pairs,deeds};save('discoveries',discoveries)
 }
}
function items(p){
 const relic=Tactics.relics[p.wish],bill=Tactics.recipe(p,p.wish)
 return stack(tabbar(),
 btn('planned',glyph(relic)+'<span>'+relic.name+' · '+(p.relic>=0?'완성':bill.cost+'G')+'<small>'+relic.desc+'</small></span>'+ico('right'),'box feature'),
 p.relic>=0?'':chip('designs','완성 장비 6종 · 목표 변경'),note('영웅 장비 '+p.gear.length+' / 2 · 장비 교체 시 이전 장비 소멸'),
 cols(...Gear.map(([name,desc],i)=>{
  const on=i<7?Tactics.kit(p,i):i===7?p.potion===1:i===8?p.talisman:p.potion===2
  const cost=i<7?40:i===7?15:i===8?30:p.potion===1?45:60,slot=i===9?7:i
  const wait=i===9?Math.ceil(p.elixirCD):0,upgrade=i===9&&p.potion===1
  const tag=on?p.item===slot?'등록':'보유':wait?wait+'초':i===7&&p.potion===2?'영약 보유':(upgrade?'교환 ':'')+cost+'G'
  return btn(on?'quickitem:'+slot:'buy:'+i+(i===9?':'+cost:''),(i===9?Art.emblem(8,10):'')+'<span>'+name+' <i>'+tag+'</i><small>'+desc+'</small></span>','box'+(on?' active':''),on?slot!==6&&slot!==7:p.gold<cost||wait>0||i===7&&p.potion===2)
 })),p.potion?btn('drink',(p.potion===2?'영약':'물약')+' 즉시 사용'):'',note('렌즈와 물약은 다시 눌러 빠른 사용에 등록합니다. 물약을 영약으로 교환하면 15G를 아낍니다. 사용한 영약은 35초 뒤 다시 구입할 수 있습니다.'))
}
function summons(p){
 return stack(tabbar(),note('선택권 '+p.ticket+' · 지정 구매 30G · 추가 무작위 15G'),note('네 종류 각각 25% · 같은 목표로 두 번 빗나가면 다음에 확정'),...Basics.map((n,i)=>stack(
 '<div class="row">'+Art.sprite(i,true)+'<b>'+n+' × '+p.bag[i]+'</b>'+chip('protect:'+i,p.locks[i]?'잠금 해제':'잠금',p.locks[i])+'</div>',
 row(chip('summon:'+i+':ticket','선택권',false,!p.ticket),chip('summon:'+i+':gold','지정',false,p.gold<30),chip('summon:'+i+':roll','무작위 '+(i===p.want?p.odds:0)+'/2',false,p.gold<15)),
 p.bag[i]?row(chip('deployPick:'+i,'출전'),chip('sellAsk:'+i,'판매',false,p.locks[i]),net?chip('give:'+i,'전달',false,p.locks[i]):''):'','<hr>')))
}
function skillPanel(p){
 const h=Heroes[p.hero],v=Skills.moves[p.hero],cd=Tactics.abilityCD(p),best=Skills.recommended(p)
 const desc=[h.main,h.subdesc,v.desc,h.ultdesc]
 const labels=Skills.labels(p.hero)
 const delay=[cd[0],cd[1],Skills.cooldown(p),cd[2]]
 const bonus=Skills.growth(p.hero)
 const control=['적 탭 · 주력 조준','영웅 초상 탭','보라색 버튼 탭 · 드래그','달 문양 드래그']
 const rows=labels.map((name,i)=>{
  const n=p.ranks[i],max=Skills.gates[i].length,level=Skills.nextLevel(p,i),can=Skills.can(p,i)
  const hint=n===max?'최고 단계':p.lv<level?'Lv.'+level+(n?' 강화':' 해금'):can?(i===best?'추천 +1':'강화 +1'):'포인트 대기'
  return btn('learn:'+i+':'+n,'<b>'+['주력','보조','전술','궁극'][i]+' · '+name+' <i>'+n+'/'+max+'</i></b><small>'+hint+'</small>','box studyrank'+(i===best?' active':'')+(can?' learnable':''),!can)
 })
 return stack(row(chip('manualSkills:0','추천 자동',!p.manualSkills),chip('manualSkills:1','직접 투자',p.manualSkills)),
  note(p.manualSkills?'남은 포인트 <b class="mint">'+p.points+'</b> · 새 기술은 자동으로 배웁니다.':'영웅별 추천 순서로 투자 중입니다.'),
  '<div class="cols studygrid">'+rows.join('')+'</div>',
  note('<b class="amber">'+Skills.lessons[p.hero].combo+'</b><br>'+Skills.lessons[p.hero].tip),
  ...labels.map((name,i)=>'<div class="study"><div><b>'+Skills.slots[i]+' · '+name+'</b><small>'+control[i]+' · 마나 '+Combat.cost[i]+' · '+Number(delay[i].toFixed(2))+'초</small></div><p>'+desc[i]+' <span>단계당 '+bonus[i]+'</span></p></div>'),
  note('궁극기는 6 · 11 · 16레벨에 배울 수 있습니다. 18레벨까지 포인트를 얻습니다. 교대하면 단계는 유지되고 대기시간은 영웅별로 흐릅니다.'),
  note('10레벨 · '+h.cap),note('20레벨 · '+Tactics.arts[p.hero].join(' ')),chip('status','능력치와 특성'))
}
const trainingModes=['힘','민첩','지혜','균형']
function trainingOptions(p){
 const {gear,ally,reserve,held,spare}=m.savings(p)
 return stack(
  row(chip('training:-1','끄기',p.training===-1),chip('training:3','균형 · 셋 다 +1 / 90G',p.training===3)),
  row(...trainingModes.slice(0,3).map((v,i)=>chip('training:'+i,v+' +1 / 30G',p.training===i))),
  note('이번 전투에서만 적용됩니다. 다음 공세부터 보상을 받은 뒤 남는 골드로 가능한 만큼 수련합니다.'),
  '<b>보관 '+reserve+'G　'+(held?'수련 대기 중':'현재 여유 '+spare+'G')+'</b>',
  note('목표 장비 '+gear+'G · 다음 동료 단계 '+ally+'G · 비상금 30G'),
  note('동료 승급이 잠겼거나 쇄도전 중이면 쉽니다. 기술 포인트에는 영향을 주지 않습니다.'),
  note('자동 수련 누적　'+p.trained.map((x,i)=>trainingModes[i]+' +'+x).join('　')),chip('status','영웅 성장'))
}
function status(p){
 let n=Battle.next(p),max=Math.floor(Math.max(0,p.gold-(n?n[2]:0))/30),batch=Math.floor(Math.max(0,p.gold-(p.relic<0?Tactics.recipe(p,p.wish).cost:0))/90)
 return stack(tabbar(),'<h3>'+Heroes[p.hero].name+' · Lv.'+p.lv+'　'+p.xp+' 경험치</h3>',
 btn('skills','기술 강화 · '+(p.manualSkills?'포인트 '+p.points:'추천 자동')+'　'+p.ranks.join(' / ')+ico('right'),'box skillopen'),
 p.lv>=6&&!p.trait?row(chip('trait:1','주력 범위 강화'),chip('trait:2','주력 쿨타임 감소')):note(p.trait?['','범위 강화','재사용 단축'][p.trait]:'레벨 6 특성 해금'),
 m.drill?'':chip('trainingPicker','자동 수련 · '+(trainingModes[p.training]||'끔')+ico('right'),p.training>=0),
 ...['힘 · 생명력','민첩 · 평타','지혜 · 기술'].map((a,i)=>row('<b>'+a+' +'+p.stats[i]+'</b>',chip('stat:'+i+':1','30G',false,p.gold<30),chip('confirmStat:'+i+':'+max,'최대 '+max,false,max<1||m.wave===15))),
 note('개별 최대 구매는 예약한 동료 비용을 남깁니다.'),
 chip('wisdomAsk:'+batch,'균형 강화 · 힘·민첩·지혜 +'+batch+' / '+batch*90+'G',false,!batch||m.t>=280&&m.t<300),note('균형 강화는 목표 장비 비용을 남깁니다.'),
 characteristics(p.hero,p),
  note('초당 생명력 +'+p.build.regen.toFixed(1)+' · 마나 +'+p.build.recover.toFixed(1)+'<br>평타 적중 시 마나 +2, 강화 평타 +6, 본부 곁에서 초당 +3'),
  chip('matchup','공격과 방어 상성표'+ico('right')),
  note('회피 · '+Tactics.spell(p).name+'　'+Tactics.spell(p).desc),note(Heroes[p.hero].main),note('보조기 · '+Heroes[p.hero].subdesc),note('전술기 · '+Skills.moves[p.hero].desc),note('궁극기 · '+Heroes[p.hero].ultdesc),note('레벨 10 · '+Heroes[p.hero].cap),note('레벨 20 · '+Tactics.arts[p.hero][0]+'　'+Tactics.arts[p.hero][1]+' 대기 9초'),
 note('서릿불 · '+(Bonds.active(p,0)?'발동':'은방울과 불새, 눈학을 함께 출전')),note('해빙 · '+(p.thaw?'발동':'브린의 빙결 한 번으로 다섯 적 처치')),
 m.t<20&&!p.repick?chip('change','다시 선택'+(p.random?' · 10G 반환':'')):'')
}
function prizeCard(p,i,won=true){
 const [title,desc]=Trophies[i]
 const status=['월석 지급',p.choices?'보물 선택 대기':'선택 완료',p.oneLife?'불사 준비':'불사 사용',p.ward?'방어 준비':Math.ceil(p.wardCD)+'초 뒤 충전', '세 능력치 +1','달문 이동 4초','평타 '+((p.ring-1)%6)+' / 6','연쇄 '+p.arcs+'회'][i]
 return '<div class="trophyCard">'+Art.emblem(i,10)+'<span><b>'+title+'</b>'+(won?'<em>'+status+(i===3?' · '+p.blocked+'회 방어':'')+'</em>':'')+'<small>'+desc+'</small></span></div>'
}
function spoils(p){
 return stack(note('성공한 도전의 보상을 장비 칸과 별도로 적용합니다.'),
  m.reward.length?'':'<h3>도전에서 얻을 수 있는 보상</h3>',
  ...(m.reward.length?m.reward:[0,1,2,3,4,5,6,7]).map(i=>prizeCard(p,i,m.reward.includes(i))),
  row(chip('challenge','도전 목록'),p.choices?chip('party','보물 선택',true):chip('status','영웅 성장')))
}
function challenges(p){
 const booked=m.booking
 const score=m.P.reduce((a,b)=>b.waveKills>a.waveKills?b:a)
 const ids=[0,6,4,1,5,7,2,3],order=i=>m.attempt.includes(i)?3:booked?.n===i?-1:m.eligible(p,i)?0:1
 ids.sort((a,b)=>order(a)-order(b))
 return stack(row('<b>처치 '+m.kills+' / 240　◆ '+m.wk+' / 24</b>',chip('spoils','전리품 '+m.reward.length+' / 8',!!m.reward.length)),
 note('내 처치 '+p.kills+' · 공세병 '+p.waveKills+' · 선두 '+Heroes[score.hero].name+' '+score.waveKills),
 m.quest?stack(note(Missions[m.quest.n][0]+' 진행 중'),m.quest.by===me?chip('abandonAsk','도전 포기'):''):note(m.t<430?'7분 10초까지 수락 · 잠긴 도전도 미리 예약할 수 있습니다.':'선택 도전이 마감됐습니다.'),
 booked?row('<b class="mint">'+Missions[booked.n][0]+' 예약</b>',booked.by===me||me===m.leader?chip('unbook:'+booked.n,'예약 취소'):'팀 예약'):'',
 ...ids.map(i=>{
  const [name,task,reward,t,sec]=Missions[i]
  const status=m.reward.includes(i)?'성공':m.attempt.includes(i)?m.quest?.n===i?'전투 중':'시도함':m.t>430?'마감':booked?.n===i?'예약 중':p.death?'부활 대기':m.t<t?time(t)+' 해금':i===6&&m.kills<240?'처치 부족':i===7&&m.wk<24?'표식 부족':m.quest?'다른 전투 중':''
  return btn('ask:'+i,Art.emblem(i,10)+'<span><b>'+name+' · '+(status||sec+'초')+'</b><small>'+task+'　/　'+Trophies[i][0]+'</small></span>','box trophyChoice'+(status==='성공'?' earned':!status?' available':''),m.attempt.includes(i)||m.t>430)
 }))
}
function askMission(p,i){
 const q=Missions[i],ready=m.eligible(p,i),safe=m.missionGap(i),by=m.booking
 const now=m.t,clock=Schedule[m.schedule]
 const conflict=!safe?'필수 목표·자동 전투 또는 포위와 겹칠 수 있습니다.':clock?'다음 필수 목표까지 '+Math.ceil(clock[0]-now)+'초':''
 return stack(note(q[1]+' · '+q[4]+'초'+(now<q[3]?' · '+time(q[3])+'에 해금':'')),
  i>=6?note('원 안에서 주는 피해가 30% 늘고 밖에서는 65% 줄어듭니다.'+(i===7?' 서로 회복하므로 한 명을 먼저 쓰러뜨리세요.':'')):'',
  prizeCard(p,i,false),ready?note(safe?conflict:'<b class="danger">'+conflict+'</b>'):'',
  ready?btn('accept:'+i,'도전 수락','gold'):'',
  by?note(Missions[by.n][0]+' 예약 중'):now<430&&(!ready||!safe)?stack(btn('book:'+i,'여유가 생기면 시작',ready?'box':'gold'),note('팀에서 한 개를 예약할 수 있습니다. 조건이 갖춰지고 다음 필수 목표와 겹치지 않을 때 자동으로 시작합니다. 7분 10초가 지나면 예약을 해제합니다.')):'',
  chip('challenge','도전 목록'))
}
function renderPanel(){
 let s=substate,p=m&&player(),i=s.id,yes=(label,a)=>stack(note(label),row(chip('close','취소'),btn(a,'확인','gold')))
 switch(menu){
 case 'settings':modal('환경 설정',stack(
 btn('pref:sound','<span>게임 소리</span><b class="mint">'+(prefs.sound!==false?'켬':'끔')+'</b>','box btw'),
 prefs.sound===false?'':'<label class="volume"><span>효과음 크기</span><input aria-label="효과음 크기" type="range" min="0" max="100" step="1" value="'+Math.round(Sounds.volume(prefs.volume)*100)+'" data-change="volume"><b id="db">'+Math.round(Sounds.volume(prefs.volume)*100)+'%</b></label>',
 prefs.sound===false?'':'<label class="volume scorevol"><span>배경 음악</span><input aria-label="배경 음악" type="range" min="0" max="100" step="1" value="'+Math.round(Sounds.volume(prefs.music,.71)*100)+'" data-change="music"><b id="musicdb">'+Math.round(Sounds.volume(prefs.music,.71)*100)+'%</b></label>',
 ...[['vibe','진동'],['left','왼손 조작'],['low','절전 · 효과 간소화'],['motion','타격 동작과 잔상'],['full','출전 시 전체 화면']].filter(([key])=>!pocket||key!=='full').map(([k,n])=>btn('pref:'+k,'<span>'+n+'</span><b class="mint">'+(prefs[k]!==false?'켬':'끔')+'</b>','box btw')),
 row(chip('help','조작법'),pocket?'':chip('full','전체 화면')),
 m?stack(ruleBox(),!net?btn('pause','일시 정지'):'',btn('quit','전투 나가기','box danger')):''
 ));break
 case 'drills':modal('전투 연습',drills());break
 case 'help':modal('터치 조작법',help());break
 case 'pause':modal('일시 정지',stack(btn('resume','계속하기','gold'),
  m.drill?'':chip('saveExit','저장하고 나가기'),chip('quit',m.drill?'연습 나가기':'전투 포기')));break
 case 'replaceRun':modal('새 전투',yes('저장된 '+Heroes[previousRun.P[0].hero].name+'의 '+time(previousRun.t)+' 전투를 지우고 출전할까요?','startFresh'));break
 case 'quit':modal('전투 나가기',yes(!net&&!m.drill?'저장한 진행 상황도 삭제됩니다. 전투를 포기할까요?':'진행 중인 전투를 떠날까요?','home'));break
 case 'inspect':modal('영웅 기술',stack(btn('practice:0','60초 기술 체험','gold'),sampleLevels(),description(hero)));break
 case 'palette':modal('영웅 외형',stack(note('모든 영웅에게 적용됩니다. 능력치는 같습니다.'),'<div class="trio">'+['달빛','비취','황금'].map((v,n)=>btn('tone:'+n,Art.portrait(hero,n)+v,'tone box'+(n===(opt.palette||0)?' active':''))).join('')+'</div>'));break
 case 'compare':modal('영웅 비교',stack(sampleLevels(),cols(description(hero,true),description(s.second,true))),true);break
 case 'gallery':modal('영웅 도감 · '+picks.length+' / 10', '<div class="gallery">'+Order.map(i=>{
   let h=Heroes[i]
   return '<div class="entry" style="--accent:'+h.color+'">'+btn('take:'+i,Art.portrait(i)+'<b>'+h.name+'</b><small>'+h.role+'</small>','entrypick')+star(i)+'</div>'
  }).join('')+'<div class="atlasfoot"><b>즐겨찾기 '+picks.length+' / 10</b>별을 눌러 영웅을 모으세요.<br>그림을 누르면 출전 영웅이 바뀝니다.</div></div>',true);break
 case 'records':modal('전투 기록',stack(row(chip('bonds','히든 조합 '+countMask(discoveries.pairs)+'/6'),chip('secrets','히든 임무 '+countMask(discoveries.deeds)+'/3')),'<h3>발견한 칭호 · '+medals.length+' / '+Titles.length+'</h3>',note(Titles.map((n,i)=>medals.includes(i)?'◆ '+n:'◇ '+n).join('　')),read('longest',0)?note('무한 수비 최고 시간 '+time(read('longest',0))):'','<hr>',records.length?'':note('첫 전투를 마치면 결과와 조합 순서를 볼 수 있습니다.'),
 ...records.map((r,i)=>btn('replay:'+i,'<div>'+Heroes[r.hero].name+' · '+r.mode+(r.mode==='극한'?' '+r.tier:'')+(r.fog?' · 밤안개':'')+(r.changed?' · 규칙 변경':'')+' · '+time(r.sec)+' · '+(r.win?'승리':'패배')+'<small>'+r.why+'　'+r.mix.join(' → ')+'</small><small>본부 '+r.hp+'　수문장 '+(r.gates||0)+(r.bountyWins?'　중간 보스 '+r.bountyWins.length:'')+'　'+(r.gear||[]).map(n=>Gear[n][0]).join(' · ')+(r.firstDanger!=null?'　첫 위험 '+time(r.firstDanger):'')+'</small><small>'+(r.links!=null?'연계 '+r.links+' · 회피 '+r.evaded+' · 거점 '+r.captures+' · 피해량 '+r.damage.toLocaleString('ko-KR'):'')+'</small></div>'))));break
 case 'setup':modal('출전 설정',setup());break
 case 'raise':modal('극한 단계 변경',stack(tierControl(i,true),note('20초 전에 한 번 올릴 수 있습니다. 이후에 등장하는 적에게 적용합니다.'),btn('applyTier','이 단계로 변경','gold',m.t>=20||me!==m.leader||m.upgraded)));break
 case 'design':modal('완성 장비',forgeCard(p,i));break
 case 'designs':modal('장비 선택',stack(relicPicker(p.wish,true),note('장비를 탭하면 효과와 제작에 쓸 재료를 확인합니다.'),row(chip('shop','기본 장비'),chip('planned','현재 목표'))));break
 case 'trainingPicker':modal('자동 수련',trainingOptions(p));break
 case 'wisdomAsk':modal('균형 강화',yes('힘, 민첩, 지혜를 모두 '+i+'씩 강화할까요? '+i*90+'G를 사용합니다.','wisdom:'+i));break
 case 'mission':modal('전황과 거점',missionPanel(p));break
 case 'keep':modal('본부 강화',keepPanel(p));break
 case 'orders':modal('지원 작전',ordersPanel(p));break
 case 'shop':modal('장비 상점',items(p));break
 case 'replace':modal('교체할 장비',stack(note(Gear[i][0]+' 구입 · 40G'),...p.gear.map((g,j)=>btn('purchase:'+i+':'+j,Gear[g][0]+' 버리기'))));break
 case 'bonds':modal('히든 조합',bondBook(p));break
 case 'secrets':modal('히든 임무',secretPanel(p));break
 case 'goals':modal('동료 조합 목표',goalPanel(p));break
 case 'party':modal('동료 편성',party(p));break
 case 'summon':modal('소환과 대기',summons(p));break
 case 'formula':modal(Mix[i][0]+' 조합',showRecipe(p,i));break
 case 'upgrade':modal('동료 승급',upgrade(p,i));break
 case 'skills':modal('기술 강화',skillPanel(p));break
 case 'status':modal('영웅 성장',status(p));break
 case 'matchup':modal('공격과 방어',matchup(p));break
 case 'change':modal('영웅 재선택',cols(...Order.map(n=>btn('repick:'+n,Heroes[n].name,'chip',n===p.hero||n===p.reserve))));break
 case 'ex':case 'deployPick':{
  const high=menu==='ex',who=high?p.stash[i]:null
  const plan=Bonds.pairs[p.bondGoal]?.types||[p.plan]
  modal('출전 자리',stack(note((high&&who?petName(who):Basics[i])+' 출전 · 교체한 동료는 대기합니다.'),
   ...[0,1].map(j=>{
    const u=(high?p.pets:p.bases)[j]
    const preserve=high&&u&&plan.some(t=>Bonds.has(u,t))&&p.pets.some(v=>v!==u&&!v.lock&&!plan.some(t=>Bonds.has(v,t)))
    const label=u?(high?petName(u):Basics[u.type]):'비어 있음'
    return btn((high?'exchange':'deploy')+':'+i+':'+j,'<span>'+(j+1)+'번 · '+label+'<small>'+(u?.lock?'잠금 중':preserve?'목표 조합에 필요':'이 자리에 출전')+'</small></span>','box'+(!u?.lock&&!preserve?' active':''),!!u?.lock)
   }),chip('party','동료로')))
  break
 }
 case 'sellAsk':modal('재료 판매',stack(note(Basics[i]+' × '+p.bag[i]),row(chip('sell:'+i+':1','하나 8G'),chip('sell:'+i+':'+Math.max(0,p.bag[i]-1),'한 개 남기기',false,p.bag[i]<2))));break
 case 'confirmStat':modal('일괄 강화',yes(s.q+'회에 '+30*s.q+'골드를 사용합니다.','stat:'+i+':'+s.q));break
 case 'spoils':modal('도전 전리품',spoils(p));break
 case 'challenge':modal('공세와 도전',challenges(p));break
 case 'ask':modal(Missions[i][0],askMission(p,i));break
 case 'abandonAsk':modal('도전 포기',yes('다시 도전할 수 없습니다.','abandon'));break
 case 'duty':{
  const a=m.P[i]
  if(me!==m.leader||!a?.online||i===me){menu='team';networkPanel(menu);break}
  modal(Citadel.playerName(a)+' 관리',stack(
   note('방장을 넘기면 이 팀원이 증원과 참가자 관리를 맡습니다.'),
   btn('nominate:'+i,'방장 위임'),
   note('내보내면 이번 전투에 다시 들어올 수 없습니다. 영웅은 본부에 남아 자동 수비합니다.'),
   row(chip('team','취소'),btn('dismissAsk:'+i,'내보내기','box danger'))))
  break
 }
 case 'nominate':modal('방장 위임',yes(Citadel.playerName(m.P[i])+'에게 방장을 넘길까요?','lead:'+i+':'+m.handoff));break
 case 'dismissAsk':modal('내보내기',yes(Citadel.playerName(m.P[i])+'의 이번 전투 참여를 종료할까요?','dismiss:'+i+':'+m.handoff));break
 case 'team':case 'coop':case 'room':case 'give':case 'kickAsk':networkPanel(menu);break
 case 'result':
  if(m.drill){
   resultPanel(m.drill.title+' · '+(m.state==='won'?'연습 완료':'다시 도전'),stack(
    note(Heroes[p.hero].name+' · '+m.reason+' · '+time(m.t-m.drill.start)),
    playerReport(p),trophy(p),note('연습 결과는 전적에 포함하지 않습니다.')),
    row(btn('practice:'+m.drill.n,'다시 연습','gold'),(m.drill.n<5||m.drill.n>=6&&m.drill.n<8)?chip('practice:'+(m.drill.n+1),'다음 구간'):'',chip('home','영웅 선택')))
   break
  }
  if(m.endlessAt){modal('무한 수비 종료',stack(note(Heroes[p.hero].name+' · '+m.reason),note('생존 '+time(m.t-m.endlessAt)+' · 무한 공세 '+m.wave+' · 총 처치 '+m.kills),note('최고 기록 '+time(read('longest',0))+'　기존 승리 기록은 유지됩니다.'),btn('home','영웅 선택','gold')));break}
  resultPanel(m.state==='won'?'달등을 지켰습니다':'수비 실패',stack(
  '<div class="row">'+Art.sprite(p.hero)+'<h3>'+Heroes[p.hero].name+' · '+m.reason+'</h3></div>',
  note(time(m.t)+'　공세 '+m.wave+' / 30　처치 '+m.kills+'　본부 '+m.hp),
  playerReport(p),trophy(p),note('봉인 '+m.seals+' / 3　수문장 '+m.gates+' / 4　도전 성공 '+m.reward.length),
  note('중간 보스 '+m.bountyWins.length+' / 3　'+m.bountyWins.map(i=>Bounties.names[i].mark).join(' · ')),note('기술 단계　'+Skills.slots.map((v,i)=>v+' '+p.ranks[i]).join(' · ')),
  m.firstDanger!=null?note('첫 위험 '+time(m.firstDanger)+' · 본부 피격, 포위 또는 영웅 사망'):'',
  note('히든 조합 '+countMask(p.foundMask)+' / 6　히든 임무 '+countMask(p.deeds)+' / 3'),note('성장 · '+(p.historyLog.join(' → ')||'기본 편성')),note('일반 장비 · '+(p.gear.map(i=>Gear[i][0]).join(' · ')||'없음'))),
  row(chip('home','영웅 선택'),m.state==='won'&&!net?btn('endless','무한 수비','gold'):'',
  !net&&m.state==='lost'&&m.objective&&m.objective.type!=='seal'?chip('practice:'+(m.objective.type==='call'?(m.stage===-1?9:5):+m.objective.type.at(-1)),'이 구간만 연습'):'',
  net?'':btn('retry','다시 도전',m.state==='won'?'chip':'gold')));break
 }
}

function handle(code){
 let [a,b,c,d]=code.split(':'),n=Number(b),j=Number(c),p=m?.P[me]
 if(a==='full')return full()
 if(a==='close'||a==='resume'){if(menu==='room')return leaveRoom();if(menu==='kickAsk')return openPanel('room');paused=false;Sounds.silence(false);closePanel();return}
 if(a==='pause'){window.lanternPause();return}
 if(a==='saveExit'&&paused&&!net&&!m.drill){
  if(saveRun())exit(true)
  else toast('저장 실패 · 다른 탭이나 저장 공간을 확인하세요')
  return
 }
 if(a==='home'){exit();return}
 if(a==='endless'&&m?.state==='won'&&!net){m.overtime();enter();return}
 if(a==='palette')return openPanel('palette')
 if(a==='gallery')return openPanel('gallery')
 if(a==='tone'){opt.palette=n;saveSetup();closePanel();showHome();return}
 if((a==='swap'||a==='repick')&&gestures.size)return toast('조준을 마친 뒤 교대하세요')
 if(a==='retry'){hero=p.hero;opt.manualSkills=p.manualSkills;opt.bondGoal=p.bondGoal;opt.preferLimit=p.preferLimit;opt.plan=p.plan;opt.reserve=p.reserve;start();return}
 if(a==='pref'){prefs[b]=prefs[b]===false;pref();if(b==='sound'&&prefs.sound){Sounds.wake(prefs);sound('tap')}renderPanel();return}
 if(a==='fav'){
  if(picks.includes(n))picks=picks.filter(i=>i!==n)
  else if(picks.length<10)picks.push(n)
  else return toast('10명 선택 완료 · 별을 한 번 더 누르면 해제')
  save('stars',picks);showHome();if(menu)renderPanel();return
 }
 if(a==='filter'){filter=b;showHome();return}
 if(a==='chartLv'||a==='chartForm'){
  if(a==='chartLv')substate.viewLevel=n
  else substate.beast=!substate.beast
  renderPanel();return
 }
 if(a==='matchup'&&p)return openPanel('matchup')
 if(a==='random'){random=true;hero=Order.filter(i=>i!==hero&&i!==opt.reserve)[Math.floor(Math.random()*(Order.length-1-(opt.reserve>=0?1:0)))];filter='전체';showHome();toast('무작위 선택 · 시작 골드 +10');return}
 if(['select','take','replay'].includes(a)){
  if(a==='replay'){opt.manualSkills=records[n].manualSkills??opt.manualSkills;opt.bondGoal=records[n].bondGoal??-1;opt.preferLimit=!!records[n].preferLimit;opt.plan=records[n].plan;opt.wish=records[n].wish;opt.rune=records[n].rune;opt.mode=records[n].mode;opt.fog=!!records[n].fog;opt.tier=records[n].tier||1;n=records[n].hero;filter='전체'}
  random=false;hero=n;if(hero===opt.reserve)opt.reserve=-1;saveSetup();closePanel();showHome();return
 }
 if(a==='compare')return openPanel('compare',{second:Order.find(i=>i!==hero)})
 if(a==='night'){opt.fog=!opt.fog;saveSetup();renderPanel();return}
 if(a==='raise')return openPanel('raise',{id:Tactics.tier(m.tier+1)})
 if(a==='applyTier'){
  if(m.t<20&&!m.upgraded&&m.leader===me)action('tier',substate.id)
  else toast('단계 변경 가능 시간이 지났습니다')
  closePanel();return
 }
 if(a==='raiseBy'||a==='exactLevel'){
  if(menu==='raise')substate.id=Math.max(m.tier+1,Tactics.tier(a==='raiseBy'?substate.id+n:n))
  else{opt.tier=Tactics.tier(n);saveSetup();showHome()}
  renderPanel();return
 }
 if(a==='tier'||a==='mode'||a==='plan'){
  if(a==='tier')opt.tier=Tactics.tier(opt.tier+n);else if(a==='mode')opt.mode=b;else {opt.plan=n;opt.bondGoal=-1;opt.preferLimit=false}
  saveSetup();showHome();renderPanel();return
 }
 if(a==='restore'&&!m)return restoreRun()
 if(a==='start'&&!m){
  previousRun=slot.load()
  if(previousRun)return openPanel('replaceRun')
  return start()
 }
 if(a==='startFresh'&&!m)return start()
 if(a==='drills'||a==='challenge'&&m?.drill)return openPanel('drills')
 if(a==='investDrill')return practice(0,true)
 if(a==='practice')return practice(n)
 if(a==='skillOption'){opt.manualSkills=!!n;saveSetup();renderPanel();return}
 if(a==='status'&&!menu&&p?.points)return openPanel('skills',{quick:true})
 if(a==='skills')return openPanel('skills')
 if(a==='manualSkills'||a==='learn'){
  substate.spending=a==='learn'&&substate.quick&&p.points===1
  action(a,n,j)
  if(!net&&substate.spending&&!p.points)return closePanel()
  renderPanel();return
 }
 if(a==='rune'||a==='build'){opt[a==='rune'?'rune':'wish']=n;saveSetup();renderPanel();return}
 if(a==='planned')return openPanel('design',{id:p.wish})
 if(a==='sweep'){action('sweep');return}
 if(a==='order'){
  const e=m.get(n)
  if(!e||e.kind==='gate3'&&!e.open)return
  if(Siege.portal(m,p,e))return action('relay',n)
  const pt=orderDest(p,e)
  if(pt)action('go',pt.x,pt.y)
  else action('hit',n)
  return
 }
 if(a==='duel'){
  const z=m.quest?.ring
  if(z)action('go',z.x+(z.x>480?-76:76),z.y+58)
  return
 }
 if(a==='route'){
  const target=m.get(n)
  if(!target){closePanel();return toast('목표가 사라졌습니다')}
  const r=Math.hypot(target.x-480,target.y-270)||1
  action('go',target.x+(480-target.x)*Math.min(.7,124/r),target.y+(270-target.y)*Math.min(.7,124/r))
  closePanel();return
 }
 if(['design','designs','mission','keep','orders','spoils','wisdomAsk','trainingPicker'].includes(a))return openPanel(a,{id:n})
 if(a==='summon'&&!b)return openPanel('summon')
 if(['goals','bonds','secrets','inspect','records','settings','help','setup','coop','team','shop','party','challenge','status','change','quit','formula','upgrade','ex','deployPick','sellAsk','confirmStat','ask','abandonAsk','give','kickAsk','duty','nominate','dismissAsk'].includes(a))return openPanel(a,{id:n,q:j})
 if(a==='roomop'){roomOp(b,c);return}
 if(a==='dismiss'&&net){
  const room=net;request('dismiss',{target:n,epoch:j},room).then(()=>{if(net===room)openPanel('team')}).catch(e=>toast(e.message))
  return
 }
 if(!p)return
 if(a==='recipe'){
  let u=Battle.next(p);if(!u)return openPanel('party')
  let [cmd,i,price]=u
  if(cmd==='mix'){
   let z=Battle.cost(p,i);if(z.locked||z.g>p.gold||z.field.length||z.missing.length)return openPanel('formula',{id:i})
   action('mix',i,z.g,z.signature);closePanel()
  }else if(cmd==='exchange')openPanel('ex',{id:i})
  else if(cmd==='locked')openPanel('upgrade',{id:i})
  else if(cmd==='bond')openPanel('bonds')
  else openPanel('upgrade',{id:u[3]})
  return
 }
 if(a==='buy'&&n<7&&p.gear.length===2)return openPanel('replace',{id:n})
 let args={
  fortify:['build',n,j],swap:['switch'],back:['go',480,324],focus:['hit',n],backpets:['back'],reserve:['plan',n,j===1?1:0],summon:['summon',n,c],ping:['ping',b],accept:['challenge',n],purchase:['buy',n,j],
  ascend:['ascend',n,j,d],mix:['mix',n,j,d||''],up:['up',n,j,d||''],drink:['item',0,7]
 }[a]||[a,n,j]
 action(...args)
 if(['unbook','fortify','wood','supply','lot','boost','fog','follow','lock','protect','treasure','summon','buy','backpets','quickitem','stat','trait'].includes(a)&&menu!=='confirmStat')renderPanel()
 else if(['purchase','sell','ex','exchange','deploy','send'].includes(a))openPanel(a==='purchase'?'shop':a==='sell'?'summon':'party')
 else closePanel()
}
// Some mobile browsers suppress the synthetic click just after a swipe. Take
// HUD buttons on the actual release and discard the matching compatibility click.
app.addEventListener('click',e=>{
 // WebKit can retarget the compatibility click to a control in the just-opened
 // panel with an entirely different pointer ID. Match the release position as
 // well. A new physical press always clears the previous release token.
 if(e.detail&&lastHudTap&&performance.now()-lastHudTap.t<350&&
    (e.pointerId===lastHudTap.id||Math.hypot(e.clientX-lastHudTap.x,e.clientY-lastHudTap.y)<=12||
     (!e.pointerId&&e.target.closest('button')===lastHudTap.b))){
  lastHudTap=null;e.preventDefault();return
 }
 let b=e.target.closest('button[data-a]')
 if(!b||b.disabled){if(e.target===over&&menu!=='result')handle('close');return}
 if((b.id==='aux'||b.id==='item')&&e.detail)return
 sound('tap');handle(b.dataset.a)
})
app.addEventListener('input',e=>{
 if(e.target.dataset.change==='pressure'){
  const n=Tactics.tier(e.target.value)
  if(menu==='raise')substate.id=n
  else opt.tier=n
  setText('extremeLevel',n+'단계');setText('extremePower','적 체력 ×'+Tactics.pressure(n).toFixed(2))
  for(let b of over.querySelectorAll('[data-a^="exactLevel:"]'))b.classList.toggle('active',b.dataset.a==='exactLevel:'+n)
  return
 }
 const which=e.target.dataset.change
 if(which!=='volume'&&which!=='music')return
 prefs[which]=Number(e.target.value)/100
 Sounds.adjust(prefs);setText(which==='music'?'musicdb':'db',Math.round(prefs[which]*100)+'%')
})
app.addEventListener('change',e=>{
 let k=e.target.dataset.change,v=Number(e.target.value)
 if(k==='style'){filter=e.target.value;showHome();return}
 if(k==='pressure'){if(menu==='setup'){saveSetup();showHome()}return}
 if(k==='volume'||k==='music'){save('prefs',prefs);if(k==='volume')sound('up');return}
 if(k==='reserve'){opt.reserve=v;saveSetup();showHome()}
 else if(k==='first'){hero=v;random=false;if(opt.reserve===hero)opt.reserve=-1;showHome()}
 else if(k==='second')substate.second=v
 else if(k==='roomReserve')opt.reserve=v
 renderPanel()
})
function world(e){
 let r=canvas.getBoundingClientRect(),vertical=matchMedia('(orientation:portrait)').matches
 return vertical?{x:960*(e.clientY-r.top)/r.height,y:540*(r.right-e.clientX)/r.width}:{x:960*(e.clientX-r.left)/r.width,y:540*(e.clientY-r.top)/r.height}
}
function targetAt(q){
 let best=null,score=Infinity
 for(let e of m.mob){
  if(e.hp<=0||e.held||!Tactics.visible(m,e))continue
  let d=Math.hypot(q.x-e.x,q.y-e.y)
  if(d<(e.kind==='bounty'?55:e.kind?45:e.size+6)&&d-(e.kind?5:0)<score){best=e;score=d-(e.kind?5:0)}
 }
 return best?.id||0
}
app.addEventListener('pointerdown',e=>{
 Sounds.wake(prefs)
 if(!m||terminal||paused||e.button>0)return
 // Coarse pointers may snap to the nearest button even when the finger
 // is actually over the canvas. Resolve the physical point before choosing
 // a skill or a target, keeping normal menu controls and their padding intact.
 const physical=e.pointerType==='touch'&&(e.target===canvas||hud.contains(e.target))?document.elementFromPoint(e.clientX,e.clientY):null
 const surface=physical===canvas||physical&&hud.contains(physical)?physical:e.target
 const b=surface.closest('#hud button[data-a]')
 if(e.pointerType==='touch'&&b&&!b.disabled&&b.id!=='aux'&&b.id!=='item'){
  hudTaps.set(e.pointerId,{b,x:e.clientX,y:e.clientY})
  return
 }
 let el=surface.closest('#moon,#item,#arena,#aux,#dash,#aim,#tech');if(!el)return
 let type=el.id==='moon'?'ult':el.id==='arena'?'field':el.id==='aux'?'sub':el.id
 if(menu)closePanel()
 if(type==='ult'&&player().cool[2]>0||type==='dash'&&player().dashCD>0||type==='tech'&&player().techCD>0)return
 if(type==='ult'&&player().lv<6)return toast('레벨 6부터 궁극기를 사용할 수 있습니다')
 if(type==='tech'&&player().lv<3)return toast('레벨 3부터 전술기를 사용할 수 있습니다')
 if(type!=='field'&&[...gestures.values()].some(t=>t.type===type))return
 let q=world(e)
 gestures.set(e.pointerId,{type,snapped:surface!==e.target,start:q,last:q,client:[e.clientX,e.clientY],enemy:targetAt(q),move:false,hero:player().hero,item:player().item,dead:!!player().death})
 el.setPointerCapture(e.pointerId);e.preventDefault()
})
function motion(e){
 let g=gestures.get(e.pointerId);if(!g||!m)return
 let q=world(e),p=player(),d=Math.hypot(e.clientX-g.client[0],e.clientY-g.client[1])
 if(d>=10)g.move=true
 g.last=q
 if(['ult','aim','dash','tech'].includes(g.type)){
  let dx=q.x-g.start.x,dy=q.y-g.start.y,k=dz(dx,dy)
  const far=g.type==='dash'?Tactics.spell(p).range:g.type==='aim'?Battle.range(p):g.type==='tech'?Skills.range:390
  const r=g.type==='dash'?far:far*Math.min(1,(d-10)/50)
  g.aim=d>12?{x:Math.max(15,Math.min(945,p.x+dx/k*r)),y:Math.max(17,Math.min(523,p.y+dy/k*r))}:null
 }
}
function dz(x,y){return Math.hypot(x,y)||1}
app.addEventListener('pointermove',motion)
app.addEventListener('pointerup',e=>{
 const tap=hudTaps.get(e.pointerId)
 if(tap){
  hudTaps.delete(e.pointerId)
  const {b,x,y}=tap
  lastHudTap={b,t:performance.now(),id:e.pointerId,x:e.clientX,y:e.clientY}
  if(b.isConnected&&!b.disabled&&m&&!terminal&&!paused&&Math.hypot(e.clientX-x,e.clientY-y)<=14){
   sound('tap');handle(b.dataset.a)
  }
  return
 }
 let g=gestures.get(e.pointerId)
 if(!g||!m)return
 motion(e);gestures.delete(e.pointerId);const p=player()
 if(g.snapped)lastHudTap={t:performance.now(),id:e.pointerId,x:e.clientX,y:e.clientY}
 if(g.hero!==p.hero||g.dead!==!!p.death)return
 if(g.type==='sub'){if(Math.hypot(e.clientX-g.client[0],e.clientY-g.client[1])<=24)action('sub');return}
 if(g.type==='aim'||g.type==='dash'||g.type==='tech'){
  if(g.aim)action(g.type,g.aim.x,g.aim.y)
  else if(!g.move)action(g.type)
  return
 }
 if(g.type==='ult'){if(g.aim)action('ult',g.aim.x,g.aim.y);return}
 if(g.type==='item'){
  if(g.dead){if(!g.move)action('revive');return}
  if(g.item!==p.item)return
  if(!g.move)action('item',0,p.item)
  else if(p.item===6&&targetAt(g.last))action('item',targetAt(g.last),6)
  return
 }
 if(g.move)action('go',g.last.x,g.last.y)
 else if(g.enemy)action('press',g.enemy)
 else if(Math.hypot(g.start.x-480,g.start.y-270)<43)action('go',480,324)
 else action('go',g.start.x,g.start.y)
})
for(let ev of ['pointercancel','lostpointercapture'])app.addEventListener(ev,e=>{gestures.delete(e.pointerId);hudTaps.delete(e.pointerId)})
window.addEventListener('blur',()=>{gestures.clear();hudTaps.clear();heldUi.clear()})
window.addEventListener('resize',()=>{gestures.clear();hudTaps.clear();heldUi.clear();Painter.resize(prefs.low);if(m&&(paused||terminal))Painter.paint(m,me,gestures)})
window.addEventListener('keydown',e=>{
 if(e.key==='f')full()
 if(e.key==='Escape'&&menu&&menu!=='result')handle('close')
})
window.addEventListener('contextmenu',e=>e.preventDefault())
window.lanternPause=()=>{
 if(!m||m.state!=='play'||net||paused||terminal)return
 gestures.clear();hudTaps.clear();heldUi.clear()
 paused=true;Sounds.silence(true);saveRun();openPanel('pause')
}
window.lanternBack=()=>{
 if(menu==='result'){exit();return true}
 if(menu){handle('close');return true}
 if(!m)return false
 if(net)openPanel('settings')
 else window.lanternPause()
 return true
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)window.lanternPause()
 Sounds.silence(document.hidden||paused)
})
window.addEventListener('pagehide',()=>{window.lanternPause();Sounds.silence(true)})
window.addEventListener('pageshow',()=>Sounds.silence(document.hidden||paused))
let prev=0,balance=0,uiTime=0
function stepGame(sec){
 if(!m||terminal||paused)return
 if(!net){
  const waveBefore=m.wave
  balance+=sec
 while(balance>=1/30-1e-10&&m.state==='play'){m.tick(1/30);balance-=1/30}
  if(waveBefore!==m.wave&&!m.drill&&m.state==='play')saveAtWave()
 }
 check()
}
function frame(ts){
 let dt=Math.min(.12,(ts-prev)/1000);prev=ts
 if(m&&!terminal&&!paused){
  stepGame(dt);combatAudio(player());Painter.paint(m,me,gestures)
  if(ts-uiTime>95){uiTime=ts;updateHUD()}
 }
 Sounds.step(m,paused)
 requestAnimationFrame(frame)
}
window.advanceTime=ms=>{if(m){stepGame(ms/1000);Painter.paint(m,me,gestures);updateHUD()}}
window.render_game_to_text=()=>JSON.stringify(!m?{mode:'hero select',hero:$H().name,count:Heroes.length,picks,filter,menu,opt}:{mode:m.state,t:m.t,wave:m.wave,rules:{fog:m.fog,beacon:m.beacon,boost:m.boost,tier:m.tier,fronts:m.frontCount},offense:{phase:Siege.phase(m),doors:m.front,opened:m.breachTime,assault:m.commandTime,counters:m.blocks,sweep:m.sweep},coordinates:'960×540 · left top (0,0), x right y down',hq:{x:480,y:270,hp:m.hp,max:m.max,shield:m.shield,keep:m.keep},leader:m.leader,menu,paused,player:player(),combat:{role:Combat.profile(player()).role,reach:Battle.reach(player()),style:Combat.type(Combat.profile(player())),armor:Combat.armor(m,player()),pace:Combat.tempo(m,player()),shots:m.shots?.length||0,casts:m.fx.filter(v=>v.type==='cast'&&v.slot<5).map(v=>[v.owner,v.hero,v.slot,v.art||'',Math.round(1000*(v.travel+(v.wait||0)+v.life-v.d))])},skills:{cost:Combat.cost,labels:Skills.labels(player().hero),ranks:player().ranks,readyIn:[player().cool[0],player().cool[1],player().techCD,player().cool[2]],unlock:[1,2,3,6]},hero:Heroes[player().hero].name,kills:m.kills,waveKills:m.wk,quest:m.quest,booking:m.booking,objective:m.objective,reason:m.reason,team:m.P.length,enemyCount:m.live,siege:m.siege,targets:m.mob.filter(e=>e.kind),drill:m.drill||null,companions:{goal:Battle.next(player()),quote:Bonds.forecast(player(),player().plan,player().preferLimit,player().bondGoal),active:Bonds.pairs.filter((v,i)=>Bonds.active(player(),i)).map(v=>v.name),roles:Bonds.party(m,player()).counts},signal:m.signal||null,hazards:m.hazards,posts:m.posts,blessing:m.bless,runestones:m.reward,champions:m.captains,bounty:{active:m.bountyId,cleared:m.bountyWins,next:m.drill||m.endlessAt?null:Bounties.names[m.bountyIndex]?.start,log:m.bountyLog},gestures:[...gestures.values()].map(v=>[v.type,v.aim]),enemies:m.mob.filter(e=>!e.kind&&Tactics.visible(m,e)).slice(0,45).map(e=>[e.id,Math.round(e.x),Math.round(e.y),Math.ceil(e.hp),e.type]),zones:m.zones.map(z=>[z.type,z.x,z.y])})
showHome();requestAnimationFrame(frame)

/* Local co-op. A room owns the simulation. The phone keeps just its seat and controls. */
let lobby=[],roomBusy=false,notice='',roomStamp=0
function seat(v){
 try{
  if(v===undefined)return JSON.parse(sessionStorage.getItem('lantern-seat'))
  if(v)sessionStorage.setItem('lantern-seat',JSON.stringify({id:v.id,token:v.token}))
  else sessionStorage.removeItem('lantern-seat')
 }catch{}
}
function squadPanel(p){
 const leader=me===m.leader
 const roll=m.lots&&m.lots.rolls[0],wait=roll?Math.max(0,Math.ceil(m.lots.time+20-m.t)):0
 const vote=roll?note('선봉 추천 · '+Citadel.playerName(m.P[roll.i])+' '+roll.roll+'점'):''
 const entries=m.P.map(a=>{
  const isMe=a.i===me,select=leader&&!isMe&&a.online
  const request=a.request?.until>m.t?a.request.kind:-1
  const score=m.lots?.rolls.find(x=>x.i===a.i)?.roll
  const line=Citadel.playerName(a)+(a.i===m.leader?' · 방장':'')+(isMe?' · 나':'')
  return '<div class="crew"><div class="crewLine">'+Art.sprite(a.hero)+'<span><b>'+line+'</b><small>'+
   (a.online?a.gold+'G · 목재 '+a.timber+' · 처치 '+a.kills:(a.removed?'퇴장':'자리 비움')+' · 자동 수비')+'</small></span>'+
   (score?'<strong>'+score+'점</strong>':'')+(select?chip('duty:'+a.i,'관리'):'')+'</div>'+
   (isMe||!a.online?'':row(...['30G','목재 1'].map((name,j)=>chip('supply:'+a.i+':'+j,(request===j?'요청 · ':'')+name+' 보내기',request===j,!!p.donateCD&&p.lastDonation===a.i||(j?p.timber<1:p.gold<30)))))+'</div>'
 })
 return stack(cols(...['본부 수비','보스 합류','재료 요청','합류할게요','골드 요청','목재 요청'].map(x=>chip('ping:'+x,x))),
  row(chip('summon','재료 전달'),leader?chip('lot',wait?'다시 추첨 '+wait+'초':'선봉 추첨',false,wait>0):chip('keep','본부 강화')),
  vote,...entries,note('선봉 추첨은 참여할 수 있는 팀원에게 각각 다른 수를 배정합니다. 가장 높은 사람이 보스 공략을 맡도록 추천합니다.'))
}
function networkPanel(which){
 if(which==='coop'){
  if(document.documentElement.dataset.hosting==='static')return modal('같은 Wi-Fi에서 협동',stack(note('이 사이트에서는 혼자 플레이할 수 있습니다. 협동은 PC에서 게임의 로컬 서버를 열고 같은 Wi-Fi에 연결해 시작하세요.')))
  if(pocket||location.protocol==='file:')return modal('같은 Wi-Fi에서 협동',stack(note(pocket?'설치판은 인터넷 없이 혼자 플레이할 수 있습니다. 협동은 휴대폰 브라우저에서 시작합니다.':'파일로 열면 혼자 플레이할 수 있습니다.'),note('협동하려면 PC에서 같이하기.cmd를 실행한 뒤, 각 기기로 같은 Wi-Fi에 연결하고 표시된 주소를 여세요.'),btn('close','확인','gold')))
  let last=seat()
  modal('협동 · 2~8명',stack(last?btn('roomop:resume','이전 방 '+last.id+' 복귀','gold'):'',
   note('내 영웅 · '+$H().name+(opt.reserve>=0?' / '+Heroes[opt.reserve].name:'')+'　'+opt.mode+'　같은 Wi-Fi에서 참여'),
   row(chip('roomop:same','중복 영웅 '+(opt.allowSame?'허용':'금지'),opt.allowSame),chip('roomop:random','전원 무작위 '+(opt.allRandom?'켬':'끔'),opt.allRandom)),
   btn('roomop:make','방 만들기','gold',roomBusy),
   row('<h3>참여 가능한 방</h3>',chip('roomop:list','새로 고침',false,roomBusy)),
   notice?note(notice):'',...lobby.map(r=>btn('roomop:join:'+r.id,'<div>'+r.id+' · '+r.opt.mode+' · '+r.players.length+'/8<small>'+r.players.map(v=>Heroes[v.hero].name).join(' · ')+(r.opt.allowSame?'　중복 허용':'')+'</small></div>','box',roomBusy))))
  if(!substate.loaded){substate.loaded=true;roomOp('list')}
  return
 }
 if(!net)return
 if(which==='room'){
  let r=net.room
  if(!r)return modal('협동 대기실',note('방에 연결하고 있습니다.'))
  modal('협동 '+r.id+' · '+r.opt.mode+(r.opt.mode==='극한'?' '+r.opt.tier:'')+(r.opt.fog?' · 안개':'')+' '+r.players.length+'/8',stack(
   note((r.opt.allRandom?'전원 무작위 · ':'')+'다른 기기에서 같은 주소를 열고 협동에서 '+r.id+' 방을 누르세요.'),
   '<div class="roomActions">'+(me?btn('roomop:ready',r.players[me]?.ready?'준비 취소':'준비 완료','gold'):btn('roomop:begin','함께 출전','gold',r.players.length<2||r.players.slice(1).some(v=>!v.ready)))+chip('roomop:leave','나가기')+'</div>',
   '<div class="seats">'+r.players.map((v,i)=>'<div class="seat'+(me===i?' mine':'')+'">'+Art.sprite(v.hero)+'<b>'+Heroes[v.hero].name+(v.reserve>=0?' / '+Heroes[v.reserve].name:'')+(i===me?' · 나':'')+'</b><span class="'+(v.ready?'mint':'')+'">'+(i?(v.ready?'준비 완료':'대기'):'방장')+'</span>'+(!me&&i?btn('kickAsk:'+i,ico('settings'),'seatLeave',false,Heroes[v.hero].name+' 관리'):'')+'</div>').join('')+'</div>'))
  return
 }
 if(which==='kickAsk')return modal('대기실 관리',stack('<strong>'+Heroes[net.room.players[substate.id]?.hero]?.name+'</strong>',note('위임하면 자리를 맞바꾸고 두 사람의 준비 상태를 초기화합니다.'),btn('roomop:nominate:'+substate.id,'방장 위임'),row(chip('roomop:lobby','취소'),btn('roomop:kick:'+substate.id,'내보내기','box danger'))))
 if(which==='give')return modal(Basics[substate.id]+' 하나 전달',stack(...m.P.filter(p=>p.i!==me).map(p=>btn('send:'+substate.id+':'+p.i,Heroes[p.hero].name+' · '+(p.online?'연결됨':'자리 비움'),'box',!p.online))))
 if(which==='team')modal('협동 · '+net.id,squadPanel(player()))
}
async function request(kind,info={},room=net){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),4000)
 try{
  let r=await fetch('/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,id:room?.id,token:room?.token,...info}),signal:controller.signal})
  let v=await r.json();if(v.error)throw new Error(v.error);return v
 }finally{clearTimeout(timer)}
}
function stopNetwork(){
 const old=net
 if(!old)return
 net=null;old.stop.abort();seat(null);request('leave',{},old).catch(()=>{});me=0
}
function leaveRoom(){stopNetwork();closePanel();showHome()}
async function roomOp(k,id){
 if(k==='leave')return leaveRoom()
 if(k==='random'){opt.allRandom=!opt.allRandom;saveSetup();renderPanel();return}
 if(k==='same'){opt.allowSame=!opt.allowSame;saveSetup();renderPanel();return}
 if(k==='lobby')return openPanel('room')
 if(roomBusy)return
 roomBusy=true
 try{
  if(k==='list'){
   lobby=await request('list');notice=lobby.length?'':'참여할 방이 없습니다. 새 방을 만들어 보세요.'
  }else if(['make','join','resume'].includes(k)){
   saveSetup()
   let info=k==='resume'?seat():await request(k,{...opt,hero,random,id})
   if(k==='resume')await request('resume',{},info)
   if(menu!=='coop'){if(k!=='resume')request('leave',{},info).catch(()=>{});return}
   net={...info,stop:new AbortController(),room:null};seat(net);openPanel('room');watchRoom(net)
  }else if(net){await request(k,{target:Number(id),version:net.room?.version});if((k==='kick'||k==='nominate')&&net)openPanel('room')}
 }catch(e){
   if(k==='resume')seat(null)
   notice=/[가-힣]/.test(e.message)?e.message:'협동 서버를 확인하세요. PC에서 같이하기.cmd로 열 수 있습니다.'
   if(menu==='coop'||menu==='room')toast(notice)
 }finally{roomBusy=false;if(menu==='coop')renderPanel()}
}
function netAction(args){
 roomStamp=Date.now()
 const current=net
 current.pending=(current.pending||Promise.resolve()).then(()=>{
  if(current===net)return request('input',{args},current)
 }).catch(()=>{if(current===net)toast('입력 전송 실패 · 연결을 확인하세요')})
}
async function watchRoom(v){
 let failures=0
 while(net===v){
  try{
   let stream=await fetch('/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'watch',id:v.id,token:v.token}),signal:v.stop.signal})
   if(!stream.ok)break
   let reader=stream.body.getReader(),decoder=new TextDecoder(),buf=''
   while(net===v){
    let chunk=await reader.read();if(chunk.done)break
    buf+=decoder.decode(chunk.value,{stream:true})
    let end
    while((end=buf.indexOf('\n\n'))>=0){
     let entry=buf.slice(0,end);buf=buf.slice(end+2)
     if(!entry.startsWith('data: '))continue
     let packet=JSON.parse(entry.slice(6))
     if(net!==v)return
     if(packet.closed){seat(null);v.dismissed=!!packet.dismissed;throw new Error('closed')}
     failures=0
     if(packet.slot!=null)me=packet.slot
     if(packet.room){let changed=JSON.stringify(net.room)!==JSON.stringify(packet.room);net.room=packet.room;if(menu!=='kickAsk'||changed)openPanel('room')}
     if(packet.game){
      const old=m
      m=Object.setPrototypeOf(packet.game,Battle.prototype)
      if(!old)enter()
      else{
       combatAudio(player())
       if(menu&&menu!=='result'&&!heldUi.size&&roomStamp&&Date.now()-roomStamp>95){roomStamp=0;renderPanel()}
      }
      check()
     }
    }
   }
  }catch(e){if(e.message==='closed'||v.stop.signal.aborted)break}
  if(net!==v)return
  if(++failures>8)break
  toast('협동 재연결 중');await new Promise(r=>setTimeout(r,1100))
 }
 if(net===v){net=null;me=0;exit();toast(v.dismissed?'방장이 전투 참여를 종료했습니다':'협동 연결 종료 · 협동 메뉴에서 다시 참여하세요')}
}

function updateStrategy(p){
 const build=Tactics.relics[p.wish],bill=Tactics.recipe(p,p.wish)
 setText('holds',m.posts.length?m.captures+'/'+m.posts.length:'본부')
 setText('aura',m.fog&&!m.final?(m.beacon>0?'시야 '+Math.ceil(m.beacon):m.beaconCD?'안개':'정찰'):m.bless?'축복 '+Math.ceil(m.bless):m.mob.some(v=>v.kind==='wild'&&v.hp>0)?'달사슴':'')
 $('outposts').hidden=false
 const upgrade=m.keep.levels.some((v,i)=>v<3&&(!i||m.captures)&&p.timber>=Citadel.buildPrice(m,i))
 $('outposts').firstElementChild.classList.toggle('ready',upgrade)
 const display=$('buyBar'),craft=p.relic<0,ready=craft&&p.gold>=bill.cost
 display.hidden=!!m.endlessAt&&!craft
 $('wantText').textContent=craft?(ready?'완성 '+bill.cost+'G':build.name):'완성'
 if($('wantIcon').dataset.n!==String(p.wish)){
  $('wantIcon').innerHTML=ico(build.icon);$('wantIcon').dataset.n=p.wish
  display.style.setProperty('--accent',build.color)
 }
 $('budget').style.width=craft?Math.min(100,100*p.gold/bill.cost)+'%':'100%'
 display.classList.toggle('afford',ready)
 let news=m.banner,show=news&&news.until>m.t&&(news.who===me||news.who===-1)
 let note=$('notice')
 if(show&&news.id!==raidId){
  raidId=news.id;note.style.setProperty('--accent',news.color)
  note.innerHTML='<b>'+news.text+'</b><span>'+news.detail+'</span>'
 }
 note.hidden=!show||!!menu||!!m.objective||!!m.quest||!!m.bountyId
}

function glyph(r){return '<i class="glyph" style="--hue:'+r.color+'">'+ico(r.icon)+'</i>'}
function relicPicker(selected,active){
 return '<div class="cols relics">'+Tactics.relics.map((v,n)=>{
  const cost=active?Tactics.recipe(player(),n).cost:v.cost+80
  return btn((active?'design:':'build:')+n,glyph(v)+'<span>'+v.name+'<small>'+v.role+' · '+cost+'G</small></span>','box'+(selected===n?' active':''))
 }).join('')+'</div>'
}
function forgeCard(p,n){
 const v=Tactics.relics[n],r=Tactics.recipe(p,n),made=p.relic===n
 return stack('<div class="row">'+glyph(v)+'<h3>'+v.name+' · '+v.role+'</h3></div>',note(v.desc),
 '<div class="parts">'+v.parts.map(i=>'<div class="part '+(Tactics.kit(p,i)?'have':'')+'"><b>'+Gear[i][0]+'</b><small>'+Gear[i][1]+'</small><i>'+(made?'적용 중':Tactics.kit(p,i)?'보유 · 0G':'40G')+'</i></div>').join('<b>+</b>')+'</div>',
 made?stack(note('두 재료의 능력과 완성 효과를 모두 사용 중입니다.'),chip('shop','장비 상점')):
 stack(note('제작비 '+v.cost+'G · 없는 재료만 추가 구매합니다.'),note('완성 장비는 한 판에 하나입니다. 사용한 재료의 효과를 유지하고 장비 칸을 비웁니다.'),
 btn('forge:'+n+':'+r.cost,p.gold>=r.cost?r.cost+'G로 완성':(r.cost-p.gold)+'G 더 필요','gold',p.gold<r.cost),
 row(chip('wish:'+n,n===p.wish?'현재 예약':'목표로 예약',p.wish===n),chip('designs','다른 장비 보기'))))
}
function commandTabs(){
 return '<div class="commandtabs">'+[['mission','거점'],['keep','본부 강화'],['orders','지원 작전']].map(([k,s])=>chip(k,s,menu===k)).join('')+'</div>'
}
function payTab(p){
 return '<div class="income">'+Art.emblem(8,9)+'<b>목재 '+p.timber+'</b><small>본부 '+m.hp+' / '+m.max+(m.shield?'　방벽 '+m.shield:'')+'</small></div>'
}
function keepPanel(p){
 const levels=m.keep.levels
 const upgrades=levels.map((lv,i)=>{
  const price=Citadel.buildPrice(m,i),locked=i&&!m.captures
  const explanation=i?'점령한 모든 탑 · 피해 +35%, 사거리 +26, 간격 −0.1초':'내구 +10 · 공세마다 방벽 +2 · 주변 영웅 초당 회복 +1.5'
  const tip=!price?'최고 단계':locked?'거점 점령 필요':'목재 '+price+' · 강화'
  return btn('fortify:'+i+':'+price,Art.emblem(i?6:7,9)+'<span><b>'+(i?'방어탑':'달등 본부')+' '+lv+' / 3</b><small>'+explanation+'</small></span><strong>'+tip+'</strong>','box keepRow',locked||!price||p.timber<price)
 })
 return stack(commandTabs(),payTab(p),...upgrades,
  row(chip('wood:1','25G로 목재 구입',false,p.gold<25),chip('wood:-1','목재 판매 +15G',false,!p.timber)),
  note('목재는 개인 소유입니다. 매 3공세를 마치거나 봉인·수문장·거점을 공략하면 각자 1개씩 받습니다.'),
  note('강화는 팀 전체에 적용합니다. 이후에 탈환한 탑도 즉시 같은 단계가 됩니다. 방벽은 최대 35입니다.'),
  net?chip('team','팀원에게 지원'):'')
}
function formation(p){
 const units=[...p.bases,...p.pets,...(p.dragon?[p.dragon]:[])]
 const all=units.length&&units.every(u=>u.def)
 const small=m.posts.map((u,i)=>u.captured?chip('formation:'+(3+i),'탑 '+(i+1),all&&p.camp?.x===u.x&&p.camp?.y===u.y):'').join('')
 return stack(row(chip('formation:0','본부 수비',all&&!p.camp),chip('formation:1','전원 동행',units.length&&units.every(u=>!u.def)),chip('formation:2','여기 사수',!!p.camp,!!p.death)),small?row(small):'')
}
function ordersPanel(p){
 return stack(commandTabs(),payTab(p),...Citadel.skills.map(([title,desc,cd],n)=>{
  const t=Math.ceil(Citadel.cooldown(m,p,n)),ok=Citadel.canAid(m,p,n)
  const why=t?t+'초':!p.timber?'목재 부족':!ok?n===2?'적 없음':'회복 완료':'목재 1'
  const icon=n===2?Art.emblem(5,9):glyph({icon:n?'mirror':'fort',color:n?'#7ceae3':'#efce8a'})
  return btn('aid:'+n,icon+'<span><b>'+title+'</b><small>'+desc+'</small></span><strong>'+why+'</strong>','box keepRow',!ok)
 }),'<h3>동료에게 명령'+(p.dragon?' · 깃발용 '+Math.ceil(p.dragon.life)+'초':'')+'</h3>',formation(p),
 note('여기 사수는 현재 영웅의 위치에 동료를 남깁니다. 개별 명령은 가방을 열어 바꿀 수 있습니다.'),
 note('수리와 결계의 대기 시간은 팀이 공유합니다. 깃발은 지정한 적을 우선 영입하고 없으면 가까운 일반 적을 고릅니다. 영입한 적은 처치 보상을 주지 않습니다.'))
}
function keepStamp(p){
 return [m.leader,m.handoff,m.fog,Math.ceil(m.beaconCD),p.timber,m.keep.levels,m.hp,m.max,m.shield,m.stage,
  (menu==='orders'||menu==='party')?[p.camp?.x,p.camp?.y,!!p.death,p.dragon?.def,...p.pets.map(x=>x.def),...p.bases.map(x=>x.def)]:0,
  menu==='orders'?[Math.ceil(p.dragon?.life||0),Math.ceil(p.dragonCD),...m.keep.cool.map(Math.ceil),Citadel.canAid(m,p,0),Citadel.canAid(m,p,2)]:0,
  menu==='team'?[m.lots?.time,Math.floor(m.t),...m.P.map(a=>[a.hero,a.online,a.timber,a.gold,a.request?.until,a.i===p.i&&a.donateCD>0?a.lastDonation:-1])]:0].join('|')
}
function missionPanel(p){
 let pts=m.mob.filter(t=>t.hp>0&&t.aux)
 const times=['0:31','2:19','4:26']
 const stats=[['거점',m.captures+'/3'],['지휘관',m.captains],['달사슴',m.hunts],['공세병',m.wk]]
 const meStats=[['연계',p.links],['회피',p.evaded],['마무리',p.precision],['최다 연속',p.maxBurst]]
 const statsBox=v=>'<div class="scorecard">'+v.map(([s,n])=>'<span><b>'+n+'</b>'+s+'</span>').join('')+'</div>'
 const queue=Schedule[m.schedule]
 return stack(commandTabs(),
  m.fog&&!m.final?chip('beacon',m.beaconCD?'신호탄 · '+Math.ceil(m.beaconCD)+'초 뒤 준비':'신호탄 · 6초간 전장 공개',!m.beaconCD,!!m.beaconCD):'',
  '<h3>'+m.mode+(m.spicy?' '+m.tier+'단계':'')+' · '+(m.endlessAt?'무한 수비':m.boost?'증원 공세':'일반 공세')+' · '+m.P.length+'명</h3>',
  statsBox(stats),m.drill?.loadout?note('연습 지원 · '+m.drill.loadout):'',
  note(m.objective?(m.objective.type==='call'?Siege.phase(m):Names[m.objective.type])+' 기한 '+time(m.objective.end):m.endlessAt?'무한 공세 · 세 공세마다 우두머리':queue?time(queue[0])+' 다음 목표 · '+Names[queue[2]]:m.drill?'연습 중':'근원을 파괴했습니다.'),
  ...pts.map(t=>row('<b>'+(t.kind==='fort'?'거점 '+(t.post+1)+' · ':'')+t.title+'</b>',chip('route:'+t.id,'접근'),chip('focus:'+t.id,'기술'))),
  note('접근을 누르면 그곳으로 이동합니다. 탑 근처에서 탑을 탭해 점령하면 주변 적을 공격합니다. 남은 적 탑은 마지막 호위관의 방어를 강화합니다.'),
  '<h3>중간 보스 '+m.bountyWins.length+' / 3</h3>',
  ...Bounties.names.map((v,i)=>'<div class="bountyrow">'+Art.emblem(i)+'<span><b>'+v.name+' · '+(m.bountyWins.includes(i)?'격파':m.bountyLog.some(l=>l.i===i)?'퇴각':i<m.bountyIndex?'전투 중':time(v.start))+'</b><small>'+v.mark+' · '+v.reward+'　'+v.hint+'</small></span></div>'),
  m.posts.length<3?note('다음 탑 · '+times[m.posts.length]):'',
  m.bless?note('달빛 축복 · 공격력 22% 증가'):'',
  '<h3>'+Heroes[p.hero].name+' · 피해량 '+Math.floor(p.damage).toLocaleString('ko-KR')+'</h3>',statsBox(meStats),
  note('장비 · '+[p.relic>=0?Tactics.relics[p.relic].name:'',...p.gear.map(n=>Gear[n][0])].filter(Boolean).join(' · ')),
  chip('spoils','도전 전리품 '+m.reward.length+' / 8'),m.reward.length?'<div class="lootrow">'+m.reward.map(n=>Art.emblem(n,10)).join('')+'</div>':note('공세 숫자를 누르면 도전을 선택할 수 있습니다.'),
  row(chip('challenge','의뢰·투기장'),chip('status','성장')))
}
function playerReport(p){
 return '<div class="scorecard">'+[m.drill?['처치',p.kills]:['거점',m.captures+'/3'],['지휘관',m.captains],['연계',p.links],['회피',p.evaded]].map(([k,v])=>'<span><b>'+v+'</b>'+k+'</span>').join('')+'</div>'
}
function trophy(p){
 return (m.front.length?note('달문 '+m.front.filter(g=>g.lit).length+' / 2 · 차단 '+p.blocks+' · 전이 '+p.warps+(m.sweep?' · 소탕 '+(m.sweep.total-m.sweep.remaining)+' / '+m.sweep.total:'')):'')+note('내 피해량 '+Math.floor(p.damage).toLocaleString('ko-KR')+' · 최다 연속 '+p.maxBurst+' · 마무리 '+p.precision)+
  (p.relic>=0?'<div class="row">'+glyph(Tactics.relics[p.relic])+'<b>'+Tactics.relics[p.relic].name+'</b></div>':'')
}
