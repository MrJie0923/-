// Local frame exporter for the three.js levels. No changes to the playable build.
const fs=require('node:fs'),http=require('node:http'),esbuild=require('esbuild')
const path=require('node:path')
process.chdir(path.join(__dirname,'..'))
fs.mkdirSync('reel/work/shots',{recursive:true})
const port=32985
const bundle=esbuild.buildSync({entryPoints:['reel/lens.mjs'],bundle:true,write:false,format:'iife',define:{innerWidth:'1080',innerHeight:'1920',devicePixelRatio:'1'}}).outputFiles[0].contents
const server=http.createServer((req,res)=>{
 const url=req.url
 if(url==='/'){res.setHeader('Content-Type','text/html;charset=utf-8');return res.end('<title>纸上奇旅 · 短片取景</title><body style="background:#241b32;color:white;text-align:center"><p>载入中</p><canvas style="height:86vh"></canvas><script src="/reel.js"></script>')}
 if(url==='/reel.js'){res.setHeader('Content-Type','text/javascript');return res.end(bundle)}
 if(/^\/assets\/(Damai.glb|Xiaoman.glb|[a-z]+\.webp)$/.test(url)&&fs.existsSync('.'+url))return fs.createReadStream('.'+url).pipe(res)
 if(/^\/[a-z]+\d{3}\.jpg$/.test(url)&&req.method==='POST'&&req.headers.origin==='http://127.0.0.1:'+port&&+req.headers['content-length']<4e6){
  const file='reel/work/shots'+url
  const out=fs.createWriteStream(file)
  req.pipe(out)
  out.on('finish',()=>{res.end('ok');if(url.includes('000.'))console.log(url)})
  return
 }
 res.writeHead(404);res.end()
})
server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'))
setTimeout(()=>server.close(),1200000)
