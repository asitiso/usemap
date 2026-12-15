'use strict'
// Optional source rebuild. Game clients only use the compact local instrument bank.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const manifest=require('./sources.json')
const dir=path.join(__dirname,'../output/orchestra')
fs.mkdirSync(dir,{recursive:true})
async function fetchOne([name,file,sha,size]){
 assert(/^[a-z]+[12]?$/.test(name))
 const target=path.join(dir,name+'.wav')
 const good=b=>b.length===size&&b.subarray(0,4).toString()==='RIFF'&&crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')===sha
 if(fs.existsSync(target)&&good(fs.readFileSync(target)))return
 const link='https://raw.githubusercontent.com/'+manifest.repository+'/'+manifest.revision+'/'+file.split('/').map(encodeURIComponent).join('/')
 let message
 for(let i=0;i<3;i++)try{
  const r=await fetch(link,{signal:AbortSignal.timeout(45000)})
  if(!r.ok)throw Error('HTTP '+r.status)
  const data=Buffer.from(await r.arrayBuffer())
  if(!good(data))throw Error('sample integrity mismatch')
  fs.writeFileSync(target,data)
  console.log('verified',name,size);return
 }catch(e){message=e.message}
 throw Error(name+' '+message)
}
const queue=manifest.samples.slice()
async function worker(){while(queue.length)await fetchOne(queue.shift())}
Promise.all([worker(),worker(),worker(),worker()]).then(()=>console.log('Verified CC0 recordings',manifest.samples.length)).catch(e=>{console.error(e);process.exitCode=1})
