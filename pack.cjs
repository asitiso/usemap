'use strict'
const fs=require('node:fs'),path=require('node:path')
const file=name=>path.join(__dirname,name)
const read=name=>fs.readFileSync(file(name),'utf8')
const encoded=name=>fs.readFileSync(file(name)).toString('base64')
const artPath='art/mobile/'
const webps=fs.readdirSync(file(artPath)).filter(f=>f.endsWith('.webp'))
const atlas=Object.fromEntries(webps.filter(n=>n!=='landscape.webp'&&n!=='wide.webp').map(n=>[n.slice(0,-5),encoded(artPath+n)]))
const foleyArg=process.argv.indexOf('--local-foley')
const foley=foleyArg<0?null:JSON.parse(fs.readFileSync(process.argv[foleyArg+1],'utf8'))
const init=`<script>
${foley?'window.localRangedFoley='+JSON.stringify(foley)+';':''}
window.mobileArt={};
for(const [id,b64] of Object.entries(${JSON.stringify(atlas)})){
 const t=atob(b64),bytes=new Uint8Array(t.length);
 for(let i=0;i<t.length;i++)bytes[i]=t.charCodeAt(i);
 window.mobileArt[id]=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
}
</script>`
const css=read('game.css').replace('art/mobile/landscape.webp','data:image/webp;base64,'+encoded(artPath+'landscape.webp'))
let page=read('index.html').replace('<link rel="stylesheet" href="game.css">',()=>'<style>'+css+'</style>')
 .replace('<body>',()=>'<body>'+init)
 .replace(/<script src="([\w.-]+)"><\/script>/g,(_,src)=>'<script>\n'+read(src)+'\n</script>')
 .replaceAll('icon.svg','data:image/svg+xml;base64,'+encoded('icon.svg'))
const target=file(foley?'달등지기-수노-효과음.html':'달등지기.html')
fs.writeFileSync(target,page)
console.log(path.basename(target),fs.statSync(target).size,'bytes')
