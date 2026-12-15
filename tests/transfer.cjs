'use strict'
// Exercise the distribution screen with a reserved example address. No LAN port is opened.
const {chromium}=require('playwright'),vm=require('node:vm'),assert=require('node:assert/strict')
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path')
const root=path.resolve(process.argv[2]||'.'),expected=fs.readFileSync(path.join(root,'달등지기-안드로이드.apk'))
const src=fs.readFileSync(path.join(root,'server.cjs'),'utf8')
let receive
const context={
 __dirname:root,USB:false,URL,console:{log:()=>{}},process:{execPath:process.execPath,argv:['node','server.cjs','--lan'],env:{PORT:'4174'}},
 setInterval(){return {unref(){}}},performance,require:k=>{
  if(k==='node:http')return {createServer(fn){receive=fn;return {listen(){}}}}
  if(k==='node:os')return {networkInterfaces:()=>({wifi:[{family:'IPv4',internal:false,address:'192.0.2.40'}]})}
  if(k.startsWith('.'))return require(path.join(root,k))
  return require(k)
 }
}
vm.runInNewContext(src,context)
function get(url,remote='127.0.0.1'){
 return new Promise((resolve,reject)=>{
  let payload={}
  try{receive({method:'GET',url,headers:{},socket:{remoteAddress:remote}},{writeHead(status,headers){Object.assign(payload,{status,headers})},end(data){resolve({...payload,data})}})}catch(e){reject(e)}
 })
}
async function test(){
 const home=await get('/phone'),switchTo=await get('/phone?apk=1')
 for(const u of [home,switchTo])assert.equal(u.status,200)
 assert(home.data.includes('192.0.2.40:4174/'));assert(switchTo.data.includes('192.0.2.40:4174/install'))
 assert.equal((await get('/phone','192.0.2.2')).status,404)
 const book=await get('/phone?guide=1')
 assert.equal(book.status,200);assert(book.data.includes('192.0.2.40:4174/guide.html'))
 const guide=await get('/guide.html','192.0.2.2')
 assert.equal(guide.status,200);assert(guide.data.equals(fs.readFileSync(path.join(root,'guide.html'))))
 assert.equal((await get('/guide.cjs')).status,404)
 const app=await get('/install'),binary=await get('/lantern.apk','192.0.2.2')
 assert(app.data.includes(crypto.createHash('sha256').update(expected).digest('hex')))
 assert(binary.data.equals(expected));assert.equal(binary.headers['Content-Type'],'application/vnd.android.package-archive')
 for(const bad of ['/server.cjs','/output/local-key/test.p12','/progress.md'])assert.equal((await get(bad)).status,404)
 const b=await chromium.launch({headless:true,executablePath:process.env.TESTCHROME||undefined})
 try{
  const p=await b.newPage({viewport:{width:1100,height:800}})
  await p.route('**/*',async route=>{
   const loc=new URL(route.request().url()),r=await get(loc.pathname+loc.search)
   await route.fulfill({body:r.data,status:r.status,headers:r.headers})
  })
  await p.goto('http://127.0.0.1:4174/phone')
  await p.screenshot({path:'output/qa/phone.png'})
  await p.locator('a[href="/phone?apk=1"]').click()
  await p.waitForSelector('text=APK 받기를')
  await p.screenshot({path:'output/qa/apk-qr.png'})
  await p.locator('a[href="/phone?guide=1"]').click()
  await p.waitForSelector('text=이 PC에서 수첩 열기')
  await p.screenshot({path:'output/qa/book-qr.png'})
  await p.setViewportSize({width:390,height:844})
  await p.goto('http://192.0.2.40:4174/guide.html')
  assert.equal(await p.locator('.card').count(),22)
  await p.goto('http://192.0.2.40:4174/install')
  await p.screenshot({path:'output/qa/dl.png'})
 }finally{await b.close()}
 console.log('Local transfer and metadata passed. QR available:',home.data.includes('<svg'))
}
test().catch(e=>{console.error(e);process.exitCode=1})
