const fs=require('node:fs'),{spawn,spawnSync}=require('node:child_process'),{once}=require('node:events')
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas')
const {makeWorld,tick,pilot,hint}=require('./world')
const stage=createCanvas(1280,720)
const fps=30,rate=44100
const document={getElementById:()=>stage,createElement:()=>createCanvas(96,96)}
const renderer=new Function('document','window','Image','devicePixelRatio','innerWidth','innerHeight','addEventListener','colors','names',fs.readFileSync('paint.js','utf8')+'\nreturn {paint,sprite,art,lights,burst,particles}')(
 document,{},class{},1,1280,720,()=>{},['#ffd044','#ff7366'],['大麦','小满'])
const {paint,sprite,art,lights,burst,particles}=renderer
const ctx=stage.getContext('2d')
const sound=new Float32Array(rate*65)
let frame=0
function note(p,len,volume,delay=0){
  const start=Math.floor((frame/fps+delay)*rate),freq=440*2**((p-69)/12)
  for(let i=0;i<len*rate;i++){
    const t=i/rate,v=Math.min(1,t*110)*Math.exp(-4.9*t/len)
    sound[start+i]+=volume*v*(Math.sin(t*freq*6.283)+.17*Math.sin(t*freq*12.568))
  }
}
function signal(event,x,y,id=0){
  if(event==='jump'){note(70+id*5,.23,.05);return}
  if(event==='land'){burst(x,y,'#ffe3a7',4);return}
  const ch=event==='win'?[60,64,67,72,76,79,84]:event==='star'?[79,83,86]:[69,76]
  ch.forEach((p,i)=>note(p,.72,.1,i*.084))
  burst(x,y,'#ffdf7a',event==='win'?120:20)
}
function text(str,x,y,size,color='#ffecbc'){
  ctx.save();ctx.font='bold '+size+'px "Microsoft YaHei"';ctx.textAlign='center';ctx.fillStyle=color
  ctx.shadowColor='#0008';ctx.shadowBlur=5;ctx.shadowOffsetY=2;ctx.fillText(str,x,y);ctx.restore()
}
function dim(a){
  ctx.fillStyle='rgba(4,23,27,'+a+')'
  ctx.fillRect(0,0,1280,720)
}
function cover(t,end=false){
  sprite('cover',640,360,1280,720)
  lights(t)
  text('大 麦 与 小 满',298,209,24,'#ffdf84')
  ctx.save();ctx.translate(298,325);ctx.rotate(-.065)
  sprite('logo',0,0,525,175)
  ctx.restore()
  if(end){
    text('献给画下这段冒险的女儿',298,468,25)
    text('和陪她一起闯关的爸爸',298,510,25)
  }
}
const tune=[60,64,67,74,72,67,64,67,57,60,64,71,72,64,60,64,53,60,65,69,72,69,65,60,55,62,67,69,71,67,62,59]
const out='preview/gameplay.mp4'
const send=async(proc,key=0)=>{
  if(frame%9===0){
    const i=frame/9%32
    note(tune[i]+key,1.28,.077)
    if(i%8===0)note(tune[i]-12+key,2.8,.12)
    if(i%4===2)note(tune[(i+1)%32]+12+key,1.2,.042,.1)
  }
  if(!proc.stdin.write(stage.data()))await once(proc.stdin,'drain')
  frame++
}
async function main(){
  for(const id of [...Object.keys(art),'logo','cover','page0','page1','page2']){
    const img=await loadImage('assets/'+id+(id.startsWith('page')?'.jpg':'.webp'))
    art[id]=img
  }
  const proc=spawn('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1280x720','-r',String(fps),'-i','pipe:0','-an','-c:v','libx264','-threads','4','-crf','17','-preset','veryfast','-pix_fmt','yuv420p',out],{windowsHide:true,stdio:['pipe','inherit','inherit']})
  const done=once(proc,'exit')
  for(let i=0;i<72;i++){cover(i/fps);dim(Math.max(0,(i-60)/12));await send(proc)}
  for(let n=0;n<3;n++){
    particles.length=0
    const w=makeWorld(n,signal),title=['蘑菇树屋','长嘴鸟的晚餐','月光转盘'][n],key=[0,5,-3][n]
    for(let i=0;i<68;i++){
      sprite(['grove','garden','moon'][n],640,360,1280,720)
      dim(.69)
      ctx.save();ctx.translate(379,360);ctx.rotate(-.045)
      ctx.fillStyle='#ffefd0';ctx.fillRect(-304,-231,608,462)
      ctx.rotate((n===0?-1:1)*Math.PI/2)
      sprite('page'+n,0,0,444,592);ctx.restore()
      text('第  '+('一二三'[n])+'  章',951,315,28,'#ffce60')
      text(title,951,398,53);lights(i/fps)
      dim(Math.max(0,1-i/9,(i-58)/10));await send(proc,key)
    }
    let finish=0
    for(let i=0;i<30*26&&finish<35;i++){
      for(let j=0;j<4;j++)tick(w,w.players.map(p=>pilot(w,p)))
      paint(w,frame/fps,1/fps)
      if(w.win)finish++
      ctx.fillStyle='#09232bcb';ctx.beginPath();ctx.roundRect(32,33,275,45,25);ctx.fill()
      text('0'+(n+1)+'    '+title,125,63,20)
      text(w.stars.map(s=>s.hit?'★':'☆').join(' '),249,63,19,'#ffce60')
      if(!w.win){
        ctx.fillStyle='#09232bc9';ctx.beginPath();ctx.roundRect(421,639,438,47,23);ctx.fill()
        text(hint(w),640,670,20)
      }
      dim(Math.max(0,1-i/10,(finish-24)/11))
      await send(proc,key)
    }
    console.log(title,frame,w.win,w.stars.filter(s=>s.hit).length)
    if(!w.win)throw new Error('Incomplete scene')
  }
  for(let i=0;i<105;i++){
    cover(i/fps,true)
    dim(Math.max(0,1-i/12,(i-80)/25))
    await send(proc)
  }
  proc.stdin.end()
  if((await done)[0]!==0)throw new Error('Encoding failed')
  const pcm=sound.slice(0,Math.floor(rate*frame/fps))
  for(let i=1;i<=rate;i++)pcm[pcm.length-i]*=i/rate
  const r=spawnSync('ffmpeg',['-y','-loglevel','error','-i',out,'-f','f32le','-ar','44100','-ac','1','-i','pipe:0','-c:v','copy','-c:a','aac','-b:a','128k','-movflags','+faststart','纸上奇旅.mp4'],{input:Buffer.from(pcm.buffer),windowsHide:true})
  if(r.status!==0)throw new Error(String(r.stderr))
  fs.unlinkSync(out)
}
main().catch(err=>{console.error(err);process.exit(1)})
