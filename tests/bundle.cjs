'use strict'
const {spawn}=require('child_process'),{once}=require('events'),path=require('path')
;(async()=>{
 let srv=spawn(process.execPath,['server.cjs'],{cwd:'output/verify',env:{...process.env,PORT:'4176'},windowsHide:true})
 srv.stderr.pipe(process.stderr)
 const verify=async (url,file="tests/mobile.cjs")=>{
  const p=spawn(process.execPath,[file,url],{stdio:'inherit',windowsHide:true})
  const [exit]=await once(p,'exit')
  if(exit!==0)throw Error('error during verification for '+url)
 }
 try{
  await once(srv.stdout,'data')
  for(const suite of ['mobile','actions','features','party','leadership','clarity','commandphone','resume','edges','audio'])await verify('http://127.0.0.1:4176/', 'tests/'+suite+'.cjs')
 }finally{srv.kill()}
 const offline=require('node:url').pathToFileURL(path.resolve('output/verify/달등지기.html')).href
 await verify(require('node:url').pathToFileURL(path.resolve('output/verify/guide.html')).href,'tests/guide.cjs')
 await verify(offline);await verify(offline,'tests/actions.cjs');await verify(offline,'tests/features.cjs');await verify(offline,'tests/commandphone.cjs');await verify(offline,'tests/resume.cjs');await verify(offline,'tests/edges.cjs')
})().catch(e=>{console.error(e);process.exitCode=1})
