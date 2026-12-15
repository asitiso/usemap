'use strict'
// Offline instrument pack. Source hashes and CC0 provenance live in sources.json.
// 24 kHz mono for small devices. Four-bit adaptive differences avoid codec and
// autoplay differences across WKWebView, Chromium and Android offline installs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process')
const root=path.resolve(__dirname,'..')
const ff=process.env.FFMPEG||path.join(root,'output/toolchain/ffmpeg.exe')
const rate=24000
// Measured roots (MIDI note, with fractional cents), trimmed duration, tail.
const spec={
 bass:[38,3.1],cello:[43,3.26],cello2:[53,3.18],short:[50,1.06],short2:[50,1.13],
 pulse:[62,.65],pulse2:[62,.68],violin:[69,3.14],viola:[58.97,3.1],trem:[69,2.74],
 horn:[53,2.85],horn2:[60,2.96],call:[57,.66],brass:[50.03,2.69],fanfare:[74.06,2.29],
 flute:[69,2.87],pipe:[76,2.65],harp:[55,2.44],harp2:[62,2.17],bell:[84.12,1.98],
 kettle:[49.48,1.82],kettle2:[46.94,1.74],metal:[60,.72],gong:[60,2.79],drum:[60,1.94],
 skin:[60,.64],rim:[60,.65],snare:[60,.394],snare2:[60,.49],tenor:[60,.71]
}
const steps=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767]
const adjust=[-1,-1,-1,-1,2,4,6,8]
function encode(pcm){
 const bytes=Buffer.alloc(Math.ceil(pcm.length/2))
 let s=0,i=0,noise=0,total=0
 for(let k=0;k<pcm.length;k++){
  const d=pcm[k]-s,a=steps[i],q=Math.min(7,Math.floor(Math.abs(d)*4/a)),c=d<0?q|8:q
  s=Math.min(32767,Math.max(-32768,s+(c>7?-1:1)*((a*(2*q+1))>>3)))
  bytes[k>>1]|=c<<(4*(k&1))
  i=Math.min(88,Math.max(0,i+adjust[q]))
  noise+=(s-pcm[k])**2;total+=pcm[k]**2
 }
 return {snr:10*Math.log10(total/noise),data:bytes.toString('base64')}
}
let bank={},seconds=0
for(const [name,,sha] of require('./sources.json').samples){
 const file=path.join(root,'output/orchestra',name+'.wav')
 const b=fs.readFileSync(file)
 assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,name)
 const pcm=execFileSync(ff,['-loglevel','error','-i',file,'-ac','1','-af','highpass=f=27','-ar',String(rate),'-f','f32le','-'],{maxBuffer:8e6,windowsHide:true})
 const a=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.byteLength/4)
 const [note,d]=spec[name],n=Math.min(a.length,Math.floor(d*rate))
 let peak=.00001
 for(let i=0;i<n;i++)peak=Math.max(peak,Math.abs(a[i]))
 const start=Math.max(0,a.findIndex(v=>Math.abs(v)>.035*peak)-144)
 const data=new Int16Array(Math.min(a.length-start,n))
 let rms=0
 for(let j=0;j<data.length;j++){
  const v=a[j+start]/peak*.956*Math.min(1,j/31,(data.length-1-j)/Math.min(n*.22,rate*.24))
  data[j]=Math.min(32767,Math.max(-32767,Math.round(v*32767)));rms+=v*v
 }
 rms=Math.sqrt(rms/data.length)
 let packed=encode(data)
 if(packed.snr<26){
  const bytes=Buffer.alloc(data.length);let err=0,total=0
  for(let i=0;i<data.length;i++){
   const x=data[i],code=Math.round(127*Math.log1p(255*Math.abs(x)/32768)/Math.log(256))
   bytes[i]=code|(x<0?128:0)
   err+=(Math.abs(x)-32768*Math.expm1(code*Math.log(256)/127)/255)**2;total+=x*x
  }
  packed={snr:10*Math.log10(total/err),data:bytes.toString('base64')}
  bank[name]=[note,packed.data,8]
 }else bank[name]=[note,packed.data]
 console.log(name,Math.round(start/24)+'ms','RMS',rms.toFixed(3),'SNR',packed.snr.toFixed(1))
 seconds+=data.length/rate
}
const out=path.join(root,'orchestra.js')
fs.writeFileSync(out,"'use strict'\n// VSCO 2 Community Edition · CC0. See score/sources.json and score/encode.cjs.\nconst OrchestraBank={rate:"+rate+",steps:"+JSON.stringify(steps)+",adjust:"+JSON.stringify(adjust)+",sounds:"+JSON.stringify(bank)+"}\n")
console.log(Object.keys(bank).length,seconds.toFixed(2)+'s',fs.statSync(out).size+' bytes')
