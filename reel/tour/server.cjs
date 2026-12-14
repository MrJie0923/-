const fs=require('node:fs'),http=require('node:http'),esbuild=require('esbuild'),path=require('node:path')
process.chdir(path.join(__dirname,'../..'))
const port=32986
const dir='reel/work/tour'
fs.mkdirSync(dir,{recursive:true})
const plan=require('./plan.cjs')
const bundle=esbuild.buildSync({entryPoints:['reel/tour/camera.mjs'],bundle:true,write:false,format:'iife',define:{innerWidth:'window.renderWidth',innerHeight:'window.renderHeight',devicePixelRatio:'1'}}).outputFiles[0].contents
const server=http.createServer((req,res)=>{
 const url=req.url
 if(url==='/'){res.setHeader('Content-Type','text/html;charset=utf-8');return res.end('<title>纸上奇旅 · 全章演示</title><body style="background:#14232e;color:white;text-align:center"><p>载入中</p><canvas style="max-width:98%;max-height:84vh"></canvas><script src="/tour.js"></script>')}
 if(url==='/tour.js'){res.setHeader('Content-Type','text/javascript');return res.end(bundle)}
 if(/^\/assets\/(Damai.glb|Xiaoman.glb|[a-z]+\.webp)$/.test(url)&&fs.existsSync('.'+url))return fs.createReadStream('.'+url).pipe(res)
 const name=url.match(/^\/[pv]([a-z]+)(\d{3})\.jpg$/)
 if(name&&plan.some(([key,,a,b])=>key===name[1]&&Number(name[2])<(b-a)*30)&&req.method==='POST'&&req.headers.origin==='http://127.0.0.1:'+port&&+req.headers['content-length']<4e6){
  const out=fs.createWriteStream(dir+url)
  req.pipe(out)
  out.on('finish',()=>{res.end('ok');if(url.includes('000.'))console.log(url)})
  return
 }
 res.writeHead(404);res.end()
})
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))
setTimeout(()=>server.close(),1200000)
