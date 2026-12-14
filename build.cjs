const fs=require('node:fs')
const read=path=>fs.readFileSync(path,'utf8')
const images={}
for(const file of fs.readdirSync('assets')){
 if(!/\.(jpg|webp)$/.test(file))continue
 const mime=file.endsWith('jpg')?'jpeg':'webp'
 images[file]='data:image/'+mime+';base64,'+fs.readFileSync('assets/'+file).toString('base64')
}
const img=f=>{const uri=images[f];delete images[f];return uri}
const css=read('style.css').replace('assets/cover.webp',img('cover.webp')).replace('assets/page0.jpg',images['page0.jpg'])
let html=read('classic.html').replace(/<link rel="preload".*>/,'').replace('assets/logo.webp',img('logo.webp')).replace(/<link rel="stylesheet".*>/,()=>'<style>'+css+'</style>')
html=html.replace('<script src="world.js">','<script>window.packed='+JSON.stringify(images)+'</script><script src="world.js">')
html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>'<script>\n'+read(file)+'\n</script>')
fs.writeFileSync('纸上奇旅.html',html)
console.log('Offline game',Buffer.byteLength(html),'bytes')
