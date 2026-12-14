const fs=require('node:fs')
const {buildSync}=require('esbuild')
const read=p=>fs.readFileSync(p,'utf8')
buildSync({entryPoints:['src3d/main.mjs'],bundle:true,format:'iife',target:'es2022',minify:true,outfile:'adventure.js',legalComments:'inline',banner:{js:'/*! '+read('node_modules/three/LICENSE')+' */'}})
const images={}
for(const file of ['Damai.glb','Xiaoman.glb'])images[file]=fs.readFileSync('assets/'+file).toString('base64')
for(const file of fs.readdirSync('assets')){
  if(!/^(cover|logo|page\d|grove|garden|moon|hive|sky|theater|sunset|workshop|fair|p00|p10)\.(jpg|webp)$/.test(file))continue
  const mime=file.endsWith('jpg')?'jpeg':'webp'
  images[file]='data:image/'+mime+';base64,'+fs.readFileSync('assets/'+file).toString('base64')
}
const css=(read('style.css')+'\n'+read('src3d/game.css')).replace('assets/cover.webp',images['cover.webp']).replace('assets/page0.jpg',images['page0.jpg'])
let html=read('index.html').replace(/<link rel="preload".*>/,'').replace('assets/logo.webp',images['logo.webp']).replace(/<link rel="stylesheet".*>/g,'').replace('</head>',()=>'<style>'+css+'</style></head>')
delete images['cover.webp'];delete images['logo.webp']
html=html.replace(/<script src="adventure\.js(?:\?[^"]*)?"><\/script>/,()=>'<script>window.packed='+JSON.stringify(images)+'</script><script>'+read('adventure.js').replace(/<\/script/gi,'<\\/script')+'</script>')
fs.writeFileSync('纸上奇旅3D.html',html)
console.log('3D',Buffer.byteLength(html),'bytes')
