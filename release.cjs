'use strict'
process.chdir(__dirname)
const JSZip=require('jszip'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 require('./guide.cjs')
 const list=['index.html','guide.html','app.js','game.css','sim.js','checkpoint.js','citadel.js','siege.js','tactics.js','skills.js','bounties.js','bonds.js','orchestra.js','music.js','sound.js','data.js','combat.js','poses.js','actors.js','rituals.js','effects.js','view.js','icon.svg','server.cjs','같이하기.cmd','플레이-안내.md','공성전-안내.md','처음-시작.txt','달등지기.html','달등지기-안드로이드.apk','연출과-음악.md','전투-구현대조.md','영웅과-장비.md','동료와-중간보스.md',...fs.readdirSync('art/mobile').filter(n=>n.endsWith('.webp')).map(n=>'art/mobile/'+n)]
 const web=await JSZip.loadAsync(fs.readFileSync('달등지기-안드로이드.apk'),{checkCRC32:true})
 assert((await web.file('assets/game.html').async('nodebuffer')).equals(fs.readFileSync('달등지기.html')),'Refresh the embedded game with node android/build.cjs')
 const z=new JSZip()
 for(let f of list)z.file(f,fs.readFileSync(f))
 const path='달등지기-모바일.zip'
 fs.writeFileSync(path,await z.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:6}}))
 const files=await JSZip.loadAsync(fs.readFileSync(path),{checkCRC32:true})
 const dir='output/verify/'
 fs.mkdirSync(dir+'art/mobile',{recursive:true})
 for(let name of list){const data=await files.file(name).async('nodebuffer');assert.equal(Buffer.compare(data,fs.readFileSync(name)),0);fs.writeFileSync(dir+name,data)}
 console.log('release archive',list.length,fs.statSync(path).size,'bytes, CRC and content match.')
})().catch(e=>{console.error(e);process.exitCode=1})
