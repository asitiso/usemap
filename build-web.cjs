'use strict'
const fs = require('node:fs')
const path = require('node:path')
const root = __dirname
const target = path.join(root, 'output', 'site')
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
const scripts = Array.from(source.matchAll(/<script src="([\w.-]+\.js)">/g), match => match[1])

fs.mkdirSync(path.join(target, 'art', 'mobile'), {recursive: true})
for (const name of ['game.css', 'icon.svg', 'guide.html', ...scripts]) {
  fs.copyFileSync(path.join(root, name), path.join(target, name))
}
const art = path.join(root, 'art', 'mobile')
for (const name of fs.readdirSync(art)) {
  if (/^[a-z-]+\.webp$/.test(name)) {
    fs.copyFileSync(path.join(art, name), path.join(target, 'art', 'mobile', name))
  }
}
fs.writeFileSync(path.join(target, 'index.html'),
  source.replace('<html lang="ko">', '<html lang="ko" data-hosting="static">'))
console.log('Built static game and guide in output/site')
