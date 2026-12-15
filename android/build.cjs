'use strict'
// Offline build on Windows. See BUILD.md for the toolchain locations.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),assert=require('node:assert/strict')
process.chdir(path.resolve(__dirname,'..'))
const out='output/android',tc='output/toolchain',keydir='output/local-key'
const build='달등지기-안드로이드.apk'
const jdk=fs.readdirSync(tc).find(v=>v.startsWith('jdk-')&&fs.existsSync(path.join(tc,v,'bin','javac.exe')))
const bin=jdk?path.join(tc,jdk,'bin'):path.join(process.env.JAVA_HOME||'','bin')
const platform=tc+'/platform.jar',sig=tc+'/signer.jar'
const env={...process.env}
const run=(cmd,...args)=>cp.execFileSync(cmd,args,{windowsHide:true,env,stdio:'inherit'})
const java=(cmd,...args)=>run(path.resolve(bin,cmd+'.exe'),...args)
const aapt=(...args)=>run(path.resolve(tc,'aapt2.exe'),...args)
for(const d of [out,'classes','dex','assets','signer'])fs.mkdirSync(d===out?d:out+'/'+d,{recursive:true})
run(process.execPath,'pack.cjs')
fs.copyFileSync('달등지기.html',out+'/assets/game.html')
java('javac','-encoding','UTF-8','--release','8','-classpath',platform,'-d',out+'/classes','android/src/kr/daldeung/watch/Lantern.java')
java('jar','cf',out+'/shell.jar','-C',out+'/classes','.')
java('java','-classpath',tc+'/r8.jar','com.android.tools.r8.D8','--min-api','26','--lib',platform,'--output',out+'/dex',out+'/shell.jar')
aapt('compile','--dir','android/res','-o',out+'/res.zip')
aapt('link','-I',platform,'--manifest','android/AndroidManifest.xml','-A',out+'/assets',out+'/res.zip','-o',out+'/base.apk')
java('javac','-encoding','UTF-8','-classpath',sig,'-d',out+'/signer','android/BuildPackage.java')
// A machine-local, per-project test certificate. Only the public certificate is shipped.
fs.mkdirSync(keydir,{recursive:true})
const keystore=keydir+'/test.p12',lock=keydir+'/secret.dpapi'
const dpapi=(op,value)=>cp.execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',
 '$bytes=[Convert]::FromBase64String([Console]::In.ReadToEnd()); Add-Type -AssemblyName System.Security; [Convert]::ToBase64String([Security.Cryptography.ProtectedData]::'+op+'($bytes,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser))'
 ],{windowsHide:true,input:value,encoding:'ascii'}).trim()
if(!fs.existsSync(keystore)){
 const fresh=crypto.randomBytes(32).toString('base64')
 fs.writeFileSync(lock,dpapi('Protect',fresh))
 env.LANTERN_TEST_PW=fresh
 java('keytool','-genkeypair','-noprompt','-keystore',keystore,'-storetype','PKCS12','-alias','lantern','-keyalg','RSA',
  '-keysize','3072','-validity','7300','-dname','CN=Lantern Offline Local Build','-storepass:env','LANTERN_TEST_PW')
}
env.LANTERN_TEST_PW=dpapi('Unprotect',fs.readFileSync(lock,'ascii'))
try{java('java','-classpath',sig+';'+out+'/signer','BuildPackage')}finally{delete env.LANTERN_TEST_PW}
const report=cp.execFileSync(path.resolve(tc,'aapt2.exe'),['dump','badging',out+'/game.apk'],{windowsHide:true,encoding:'utf8'})
assert(report.includes("application-label:'달등지기'"))
assert(report.includes('kr.daldeung.watch.Lantern'))
assert(!report.includes('android.permission.INTERNET'))
fs.writeFileSync(out+'/manifest-report.txt',report,'utf8')
// Check each non-deflated entry at its final APK offset.
const bytes=fs.readFileSync(out+'/game.apk')
let cursor=bytes.readUInt32LE(bytes.lastIndexOf(Buffer.from('504b0506','hex'))+16)
const entries=[]
while(bytes.readUInt32LE(cursor)===0x02014b50){
 const pos=bytes.readUInt32LE(cursor+42),nameLength=bytes.readUInt16LE(cursor+28)
 const name=bytes.toString('utf8',cursor+46,cursor+46+nameLength)
 const start=pos+30+bytes.readUInt16LE(pos+26)+bytes.readUInt16LE(pos+28)
 if(!bytes.readUInt16LE(cursor+10))assert.equal(start%4,0,'Alignment: '+name)
 entries.push(name)
 cursor+=46+nameLength+bytes.readUInt16LE(cursor+30)+bytes.readUInt16LE(cursor+32)
}
assert.deepEqual(entries.sort(),['AndroidManifest.xml','assets/game.html','classes.dex','res/drawable/moon.xml','resources.arsc'])
fs.copyFileSync(out+'/game.apk',build)
console.log('Verified APK',build,bytes.length,'bytes, SHA256',crypto.createHash('sha256').update(bytes).digest('hex'))
