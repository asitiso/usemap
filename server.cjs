// Run node server.cjs --lan for play on the same trusted local network.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),os=require('node:os')
const Battle=require('./sim.js'),zlib=require('node:zlib')
const maxPlayers=8
const apkFile=path.join(__dirname,'달등지기-안드로이드.apk')
const port=Number(process.env.PORT)||4173,lan=process.argv.includes('--lan'),rooms=new Map()
function phones(){
 return Object.values(os.networkInterfaces()).flat()
  .filter(v=>v.family==='IPv4'&&!v.internal).map(v=>'http://'+v.address+':'+port+'/')
}
function qr(url){
 // The bundled npm QR encoder is optional. Keep the plain LAN link on other installs.
 try{
  const QRCode=require(path.join(path.dirname(process.execPath),'node_modules','npm','node_modules','qrcode-terminal','vendor','QRCode'))
  const q=new QRCode(-1,0)
  q.addData(url);q.make()
  let n=q.getModuleCount(),pixels=''
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)if(q.isDark(j,i))pixels+='M'+i+' '+j+'h1v1h-1z'
  return '<svg aria-label="휴대폰으로 스캔" viewBox="-4 -4 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges"><path d="'+pixels+'"/></svg>'
 }catch{return ''}
}
function welcome(install=false,guide=false){
 guide=!install&&guide&&fs.existsSync(path.join(__dirname,'guide.html'))
 const links=phones().map(s=>s+(install?'install':guide?'guide.html':'')),hasApp=fs.existsSync(apkFile)
 return `<!doctype html><html lang="ko"><meta charset="utf-8"><title>달등지기 · 휴대폰 연결</title>
 <meta name="viewport" content="width=device-width, initial-scale=1"><style>
 body{margin:0;color:#fff5da;text-align:center;background:linear-gradient(#02102166,#041222f0 66%),url(/art/mobile/landscape.webp) center/cover fixed;min-height:100vh;font:17px system-ui;display:grid;place-items:center;word-break:keep-all}main{padding:38px 6vw}section{display:flex;flex-wrap:wrap;gap:26px;justify-content:center;margin:32px 0}article{padding:14px;background:#fefaf0;color:#12223b;border-radius:16px;font-weight:700}svg{display:block;background:white;width:min(68vw,236px);margin:auto}h1{font-family:serif;font-size:38px}a{border-radius:10px;padding:14px 24px;display:inline-block;background:#ffdc86;color:#142036;font-weight:800;text-decoration:none}p{line-height:1.7}nav a{font-size:15px;border:1px solid #e0cd984f;color:#fcf2de;background:#0d2238bd;border-radius:28px;min-width:126px;margin:.4em;padding:.75em 1em}a.chosen{background:#ffe1a2;color:#0a2031}h1{margin:0 0 16px}section{margin:16px 0}article div{font-size:15px;margin-top:8px}
 </style><main><h1>달등지기</h1>
 ${hasApp?'<nav><a href="/phone" class="'+(!install&&!guide?'chosen':'')+'">바로 플레이 · 협동</a><a href="/phone?apk=1" class="'+(install?'chosen':'')+'">안드로이드 1인 설치판</a><a href="/phone?guide=1" class="'+(guide?'chosen':'')+'">전장 수첩</a></nav>':''}
 <p>휴대폰과 이 PC를 같은 Wi-Fi에 연결하세요.<br>카메라로 QR 코드를 찍거나 휴대폰 브라우저에 주소를 입력하세요.</p>
 <section>${links.map(s=>'<article>'+qr(s)+'<div>'+s+'</div></article>').join('')||'Wi-Fi 연결 후 이 페이지를 새로고침하세요.'}</section>
 <p>${guide?'휴대폰에서 영웅 기술, 조합, 장비와 공략을 검색할 수 있습니다.<br>다음에도 인터넷 없이 보려면 압축 파일의 guide.html을 따로 보관하세요.':install?'안드로이드 휴대폰에서 APK 받기를 누르세요.<br>설치 후에는 PC나 네트워크가 없어도 혼자 플레이할 수 있습니다.':'함께 플레이하려면 한 명이 협동에서 방을 만들고 다른 사람이 같은 번호를 선택하세요.<br>게임이 끝날 때까지 실행 창을 열어 두세요.'}</p>
 <a href="${guide?'/guide.html':'/'}">${guide?'이 PC에서 수첩 열기':'이 PC에서 플레이'}</a></main></html>`
}
const token=()=>crypto.randomBytes(16).toString('hex')
const types={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',webp:'image/webp'}
const hero=i=>Number.isInteger(i)&&i>=0&&i<22
function config(a){return {bondGoal:Number.isInteger(a.bondGoal)&&a.bondGoal>=0&&a.bondGoal<6?a.bondGoal:-1,preferLimit:a.preferLimit===true,manualSkills:a.manualSkills===true,hero:hero(a.hero)?a.hero:0,reserve:hero(a.reserve)&&a.reserve!==a.hero?a.reserve:-1,plan:Number.isInteger(a.plan)&&a.plan>=0&&a.plan<6?a.plan:0,random:a.random===true,rune:[1,2].includes(a.rune)?a.rune:0,wish:Number.isInteger(a.wish)&&a.wish>=0&&a.wish<6?a.wish:null,palette:[1,2].includes(a.palette)?a.palette:0}}
function brief(r){return {id:r.id,version:r.version,opt:r.opt,players:r.users.map((v,i)=>({hero:v.hero,reserve:v.reserve,ready:v.ready,i})),started:!!r.game}}
function broadcast(r){
 let packet=r.game?{game:r.game}:{room:brief(r)}
 let data='data: '+JSON.stringify(packet,(_,v)=>typeof v==='number'?Math.round(v*100)/100:v)+'\n\n'
 for(let [i,u] of r.users.entries()){if(u.pipe&&!u.pipe.writableEnded&&!u.pipe.destroyed&&u.pipe.writableLength<85000&&u.response.writableLength<85000)u.pipe.write((r.game?'':'data: {"slot":'+i+'}\n\n')+data)}
}
function remove(r,u){
 if(r.game){r.game.P[r.users.indexOf(u)].online=false;u.pipe?.end();u.pipe=null;u.until=Date.now()+90000;return}
 u.pipe?.write('data: {"closed":true}\n\n');u.pipe?.end()
 r.users.splice(r.users.indexOf(u),1);r.version++
 if(!r.users.length)rooms.delete(r.id)
 else broadcast(r)
}
function api(b,res,gzip){
 let send=(obj,status=200)=>{res.writeHead(status,{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
 let fail=x=>send({error:x},400),r=rooms.get(b.id)
 if(b.kind==='list')return send([...rooms.values()].filter(r=>!r.game&&r.users.length<maxPlayers).map(brief))
 if(b.kind==='make'){
  if(rooms.size>=32)return fail('진행 중인 방이 너무 많습니다')
  let id;do{id=String(crypto.randomInt(1000,9999))}while(rooms.has(id))
  let opt={mode:['입문','정규','극한'].includes(b.mode)?b.mode:'정규',allowSame:!!b.allowSame,allRandom:!!b.allRandom,fog:b.fog===true,tier:require('./tactics.js').tier(b.tier)}
  r={id,version:0,users:[],opt};rooms.set(id,r)
 }
 if(!r)return fail('종료된 방입니다')
 if(b.kind==='make'||b.kind==='join'){
  if(r.game||r.users.length>=maxPlayers)return fail('이미 시작했거나 가득 찬 방입니다')
  let u={...config(b),token:token(),ready:false,until:Date.now()+45000}
  if(r.opt.allRandom){
   const used=new Set(r.users.flatMap(x=>[x.hero,x.reserve]))
   const draw=()=>{let options=Array.from({length:22},(_,i)=>i).filter(i=>(r.opt.allowSame||!used.has(i))&&i!==u.reserve);return options[crypto.randomInt(options.length)]}
   if(u.reserve>=0){u.reserve=-1;u.reserve=draw()}
   u.hero=draw();u.random=true
  }
  if(!r.opt.allowSame&&r.users.some(v=>[v.hero,v.reserve].some(h=>h>=0&&(h===u.hero||h===u.reserve))))return fail('이미 선택된 영웅입니다. 다른 영웅을 골라주세요.')
  r.users.push(u);r.version++;broadcast(r);return send({token:u.token,id:r.id})
 }
 let i=r.users.findIndex(v=>v.token===b.token)
 if(i<0)return fail('방을 다시 선택하세요')
 let u=r.users[i]
 if(b.kind==='watch'){
  u.pipe?.end();u.response=res;u.until=Infinity
  if(r.game)r.game.P[i].online=true
  res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive',...(gzip?{'Content-Encoding':'gzip'}:{})})
  const pipe=u.pipe=gzip?zlib.createGzip({level:1,flush:zlib.constants.Z_SYNC_FLUSH}):res
  if(gzip){pipe.on('error',()=>res.destroy());pipe.pipe(res)}
  pipe.write('data: {"slot":'+i+'}\n\n');broadcast(r)
  res.on('close',()=>{
   if(gzip)pipe.destroy()
   if(u.pipe===pipe){u.pipe=null;u.until=Date.now()+90000;let p=r.game?.P[r.users.indexOf(u)];if(p)p.online=false}
  })
  return
 }
 if(b.kind==='resume')return send({ok:true})
 if(b.kind==='leave'){remove(r,u);return send({ok:true})}
 if(!r.game){
  if((b.kind==='kick'||b.kind==='nominate')&&i===0&&Number.isInteger(b.target)&&b.target>0&&r.users[b.target]){
   if(b.version!==r.version)return fail('대기 인원이 바뀌었습니다. 다시 확인하세요.')
   if(b.kind==='kick')remove(r,r.users[b.target])
   else if(r.users[b.target].pipe){
    const next=r.users[b.target]
    r.users[b.target]=u;r.users[0]=next;u.ready=next.ready=false;r.version++
   }
  }
  if(b.kind==='ready')u.ready=!u.ready
  if(b.kind==='begin'&&i===0&&u.pipe&&r.users.length>=2&&r.users.slice(1).every(u=>u.ready&&u.pipe)){r.game=new Battle(r.users,r.opt)}
  broadcast(r)
 }else if(b.kind==='dismiss'&&u.pipe){
  const j=b.target,g=r.game,peer=r.users[j]
  if(i!==g.leader||g.handoff!==b.epoch||i===j||!Number.isInteger(j)||!peer||g.state!=='play'||!g.P[j].online)return fail('방장과 접속 상태를 확인하세요')
  // Keep the seat index stable for in-flight commands. Revoking an invitation is
  // different from a routine disconnect, for which the same seat can be resumed.
  peer.pipe?.write('data: {"closed":true,"dismissed":true}\n\n')
  peer.token=token();remove(r,peer);peer.until=0
  g.P[j].removed=true;g.P[j].to=null;g.P[j].camp=null;g.P[j].pursuit=null
  g.note((j+1)+'P 내보내기 · 본부 자동 수비');broadcast(r)
 }else if(b.kind==='input'&&u.pipe){
  let a=b.args
  if(!Array.isArray(a)||a.length>4||a.some(v=>typeof v==='object'&&v!==null||typeof v==='string'&&v.length>32||typeof v==='number'&&(!Number.isFinite(v)||Math.abs(v)>1e9)))return fail('명령 확인')
  if(a[0]!=='ping'&&a[1]!=null&&!Number.isInteger(a[1])&&!['go','ult','aim','dash','tech'].includes(a[0]))return fail('잘못된 대상')
  if(a[2]!=null&&typeof a[2]!=='number'&&!(a[0]==='summon'&&['gold','ticket','roll'].includes(a[2])))return fail('잘못된 선택')
  r.game.action(i,a)
 }
 send({ok:true})
}
const server=http.createServer((req,res)=>{
 let url
 try{url=new URL(req.url,'http://localhost')}catch{res.writeHead(400);return res.end()}
 if(url.pathname==='/phone'&&req.socket.remoteAddress==='127.0.0.1'&&lan){
  res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});res.end(welcome(url.searchParams.get('apk')==='1'&&fs.existsSync(apkFile),url.searchParams.get('guide')==='1'));return
 }
 // Android download only on an explicitly started LAN host, after a separate user tap.
 if(lan&&(req.method==='GET'||req.method==='HEAD')&&['/install','/lantern.apk'].includes(url.pathname)){
  fs.readFile(apkFile,(err,buf)=>{
   if(err){res.writeHead(404);res.end();return}
   if(url.pathname==='/lantern.apk'){
    res.writeHead(200,{'Content-Type':'application/vnd.android.package-archive','Content-Length':buf.length,'Content-Disposition':'attachment; filename="lantern.apk"','Cache-Control':'no-store'})
    res.end(buf);return
   }
   const hash=crypto.createHash('sha256').update(buf).digest('hex')
   res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'})
   res.end(`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>달등지기 · 1인 설치판</title>
    <style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:linear-gradient(#08182966,#081829f6 66%),url('/art/mobile/landscape.webp') center/cover;font:17px/1.7 system-ui;color:#fff4d5;text-align:center;word-break:keep-all}main{max-width:490px;padding:40px 22px}img{width:60px}h1{font:700 36px serif;margin:12px}a{color:#ffe2a3;font-weight:720}.main{display:block;width:100%;padding:13px;border-radius:12px;background:#ffda8d;color:#231d13;text-decoration:none;margin:26px 0 16px}small{display:block;overflow-wrap:anywhere;color:#bdd3df;font-size:12px;margin-top:26px}</style>
    <main><img src="/icon.svg" alt=""><h1>달등지기</h1><p>안드로이드 8 이상 · 1인용 테스트 설치판<br>영웅 22명과 모든 구간을 오프라인으로 플레이합니다.</p>
    <a class="main" href="/lantern.apk" download>APK 받기 · ${(buf.length/1e6).toFixed(1)} MB</a>
    <a href="/">설치 없이 플레이 · 2~8인 협동</a><small>SHA-256<br>${hash}</small></main></html>`)
  })
  return
 }
 if(url.pathname==='/room'&&req.method==='POST'&&req.headers['content-type']==='application/json'){
  if(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host){res.writeHead(403);res.end();return}
  let data='';req.on('data',chunk=>{data+=chunk;if(data.length>4000)req.destroy()})
  req.on('end',()=>{try{api(JSON.parse(data),res,/\bgzip\b/.test(req.headers['accept-encoding']||''))}catch(e){console.error(e);if(!res.headersSent)res.writeHead(400);res.end()}});return
 }
 const f=url.pathname==='/'?'index.html':url.pathname.slice(1)
 if(!/^(index\.html|guide\.html|icon\.svg|game\.css|(?:app|view|sim|siege|citadel|checkpoint|data|combat|actors|poses|rituals|effects|orchestra|music|tactics|skills|bounties|bonds|sound|sw)\.js|art\/mobile\/[a-z-]+\.webp)$/.test(f)){res.writeHead(404);res.end();return}
 fs.readFile(path.join(__dirname,f),(e,buf)=>{if(e){res.writeHead(404);return res.end()}
  res.writeHead(200,{'Content-Type':types[f.split('.').pop()],'Cache-Control':'no-cache'});res.end(buf)})
})
// Timers on some Windows hosts are quantized to ~15.6 ms. Charge elapsed time,
 // not callback count. Keep simulation steps fixed, broadcast the newest result.
const stepMs=1000/30
let last=performance.now(),balance=0,nextRefresh=Date.now()+15000
setInterval(()=>{
 const now=performance.now()
 balance=Math.min(250,balance+now-last);last=now
 const steps=Math.floor(balance/stepMs)
 if(!steps)return
 balance-=stepMs*steps
 const wall=Date.now(),refresh=wall>=nextRefresh
 if(refresh)nextRefresh=wall+15000
 for(let r of rooms.values()){
  if(!r.game){
   for(let u of [...r.users])if(u.until<wall)remove(r,u)
   if(refresh&&r.users.length)broadcast(r)
   continue
  }
  if(!r.users.some(u=>u.until>wall)){rooms.delete(r.id);continue}
  if(r.game.state==='play'){
   for(let i=0;i<steps&&r.game.state==='play';i++)r.game.tick(1/30)
   broadcast(r)
  }else if(refresh)broadcast(r)
 }
},12).unref()
server.listen(port,lan?'0.0.0.0':'127.0.0.1',()=>{
 console.log('http://127.0.0.1:'+port)
 if(lan){
  for(let u of phones())console.log(u)
  const guide='http://127.0.0.1:'+port+'/phone'
  console.log('Phone connection: '+guide)
  if(process.platform==='win32'&&process.argv.includes('--open')){
   require('node:child_process').execFile('explorer.exe',[guide],{windowsHide:true},()=>{})
  }
 }
})
