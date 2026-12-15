'use strict'
// Only this builder needs marked. The field guide contains its own images, styling and script.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {marked}=require('marked')
const {Heroes,Order}=require('./data.js'),S=require('./skills.js'),T=require('./tactics.js')
const read=(file,enc='utf8')=>fs.readFileSync(path.join(__dirname,file),enc)
const esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
const embed=name=>'data:image/webp;base64,'+read('art/mobile/'+name+'.webp','base64')
const sheets=['core-field','east-field','west-field']
const css=sheets.map((name,i)=>'.sheet'+i+'{background-image:url('+embed(name)+')}').join('\n')
function figure(i){
 const [n,k,c]=i<10?[0,i,5]:i<16?[1,i-10,3]:[2,i-16,3]
 return '<span aria-hidden="true" class="sprite sheet'+n+'" style="background-size:'+(c*100)+'% 200%;background-position:'+(100*(k%c)/(c-1))+'% '+(100*Math.floor(k/c))+'%"></span>'
}
const gestures=['적 탭 또는 파란 버튼','초상 탭','보라색 버튼 탭 또는 드래그','달 문양에서 끌어 놓기']
const cards=Order.map(i=>{
 const h=Heroes[i],l=S.lessons[i],move=S.moves[i],names=S.labels(i)
 const facts=[h.main,h.subdesc,move.desc+' 대기 '+move.cd+'초.',h.ultdesc]
 const abilities=names.map((name,n)=>'<li><div><small>'+S.slots[n]+'</small><b>'+esc(name)+'</b><em>'+S.gates[n][0]+'레벨</em></div><p>'+esc(facts[n])+'</p><strong>'+gestures[n]+'</strong><details><summary>강화 '+S.gates[n].join(' · ')+'레벨</summary><p>'+esc(S.growth(i)[n])+'</p></details></li>').join('')
 const brief='<div class="bio">'+figure(i)+'<div><small>'+esc(h.title)+'</small><h2 id="hero-title">'+esc(h.name)+'</h2><p>'+(h.east?'동양':'서양')+' · '+esc(h.role)+' · '+(h.physical?'물리':'주문')+'</p></div></div>'
 const body=brief+'<div class="combo"><strong>'+esc(l.combo)+'</strong><b>'+esc(l.touch)+'</b>'+esc(l.tip)+'</div><ol class="skills">'+abilities+'</ol><p><strong>10레벨 진화</strong> · '+esc(h.cap)+'</p><p><strong>20레벨 비기 · '+esc(T.arts[i][0])+'</strong><br>'+esc(T.arts[i][1])+'</p>'
 return '<button class="card" data-hero="'+i+'" aria-haspopup="dialog">'+figure(i)+'<b>'+esc(h.name)+'</b><small>'+esc(h.role)+'</small></button><template id="h'+i+'">'+body+'</template>'
}).join('\n')
const tabs={heroes:'영웅 22',play:'조작',siege:'공성·협동',allies:'동료·보스',gear:'장비',source:'원작 대조'}
const docs={'플레이-안내.md':'play','공성전-안내.md':'siege','동료와-중간보스.md':'allies','영웅과-장비.md':'gear','전투-구현대조.md':'source'}
const groups=Object.fromEntries(Object.keys(tabs).map(k=>[k,[]]))
function format(s){
 // Keep online citations as opt-in links. Only the guide itself is needed when copied to a phone.
 return marked.parse(s.replace(/\[([^\]]+)\]\(([^)]+)\)/g,(_,label,to)=>{
  if(to==='영웅과-장비.md'&&/기술|영웅/.test(label))return '['+label+'](#heroes)'
  if(docs[to])return '['+label+'](#'+docs[to]+')'
  if(/^https:\/\//.test(to))return _
  return esc(label)+(to.startsWith('http://127.')?' ('+to+')':'')
 })).replace(/<a href="https:/g,'<a target="_blank" rel="noopener noreferrer" href="https:')
}
for(const [file,tab] of Object.entries(docs)){
 const [intro,...sections]=read(file).replace(/\r/g,'').split(/^## /m)
 const note=intro.split('\n\n').slice(2).join('\n\n').trim()
 if(note)groups[tab==='gear'?'heroes':tab].push(['바로 해 보기',note])
 for(const s of sections){
  let [title,...rest]=s.split('\n')
  let dest=tab
  if(tab==='gear'){
   if(title==='한눈에 비교하기')continue
   if(title==='이동기 세 가지')dest='play'
   if(title.startsWith('일반기')||title.startsWith('영웅별'))dest='heroes'
  }
  groups[dest].push([title,(title.startsWith('영웅별')?rest.join('\n').split(/^### /m)[0]:rest.join('\n')).trim()])
 }
}
const nav=Object.entries(tabs).map(([key,name])=>'<a href="#'+key+'">'+name+'</a>').join('')
const pages=Object.entries(groups).map(([k,items])=>{
 const body=items.map(([t,s])=>'<details class="chapter"><summary>'+esc(t)+'</summary><div>'+format(s)+'</div></details>').join('\n')
 return '<section data-page="'+k+'"><h2>'+tabs[k]+'</h2>'+(k==='heroes'?'<div class="grid">'+cards+'</div>':'')+body+'</section>'
}).join('\n')
const vars={CSS:css,NAV:nav,PAGES:pages,SCENE:embed('wide'),ICON:'data:image/svg+xml;base64,'+read('icon.svg','base64')}
const result=read('guide.template.html').replace(/\{\{([A-Z]+)\}\}/g,(_,key)=>{assert(vars[key],key);return vars[key]})
assert.equal((result.match(/class="card"/g)||[]).length,22)
assert.equal((result.match(/<ol class="skills">/g)||[]).length,22)
assert(!/(?:<img|<script [^>]+src=|<link [^>]+https?:)/i.test(result))
fs.writeFileSync(path.join(__dirname,'guide.html'),result)
console.log('Offline guide',Buffer.byteLength(result),'bytes,',Order.length,'heroes,',Object.values(groups).flat().length,'chapters.')
