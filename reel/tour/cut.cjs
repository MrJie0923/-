const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
process.chdir(path.join(__dirname,'..'))
const {frames}=require('./../work/cues.json')
const P=process.argv.includes('p'),tag=P?'p':'v',W=P?1080:1920,H=P?1920:1080,X=W/2
const stage=createCanvas(W,H),c=stage.getContext('2d'),A={},stem='纸上奇旅-七关演示-'+(P?'竖屏':'横屏')
const names=['蘑菇树屋','长嘴鸟的晚餐','月光转盘','蜂后的擂台','云海双骑','方脸怪的线扣','笑脸屋的风筝']
const yellow='#ffe175',white='#fff7df',navy='#10272a',dark='#071b24'
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-(1-clamp(x))**3
function box(x,y,w,h,k,r=0){
 c.fillStyle=k;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function txt(s,x,y,size,k=white,a='center',font='"Microsoft YaHei"'){
 c.font='bold '+size+'px '+font;c.textAlign=a;c.textBaseline='middle'
 c.fillStyle=k;c.fillText(s,x,y)
}
function shade(y,h,a,b){
 const g=c.createLinearGradient(0,y,0,y+h)
 g.addColorStop(0,dark+a);g.addColorStop(1,dark+b)
 box(0,y,W,h,g)
}
function cover(img,z=1,anchor=.5,v=.5){
 const s=Math.max(W/img.width,H/img.height)*z
 c.drawImage(img,(W-img.width*s)*anchor,(H-img.height*s)*v,img.width*s,img.height*s)
}
function shadow(blur=14){
 c.shadowBlur=blur;c.shadowOffsetY=4;c.shadowColor='#051018e6'
}
function logo(x,y,w){c.drawImage(A.logo,x-w/2,y-w/6,w,w/3)}
function title(t,poster){
 if(!P&&!poster){cover(A.mainMenu,1+.025*t);return}
 if(P){
  cover(A.grove,1.1)
  box(0,0,W,H,navy+'99')
  const w=1800+32*t,h=w*A.cover.height/A.cover.width,y=235-10*t
  c.drawImage(A.cover,W-w,y,w,h)
  shade(0,y,'aa','ff');shade(y,200,'ff','00')
  shade(y+h-300,300,'00','ff');box(0,Math.floor(y+h)-1,W,H,dark)
  logo(X,1210,990)
  txt('双 人 合 作 冒 险',X,230,45,yellow)
  txt('七 关 实 机 演 示',X,1465,56)
 }else{
  cover(A.cover)
  logo(466,486,914)
  txt('七 关 实 机 演 示',458,716,52,yellow)
 }
}
function chapters(t){
 if(!P){cover(A.chapterMap,1+.023*t);return}
 cover(A.grove,1.15)
 box(0,0,W,H,dark+'d9')
 txt('章节选择',X,216,66,yellow)
 const parts=[[116,162],[377,163],[641,162],[901,161],[248,359],[510,357],[773,360]]
 parts.forEach(([x,y],n)=>{
  const k=ease((t-.068*n)/.28),a=n<6?(n%2?758:322):X,b=461+Math.floor(n/2)*319
  c.save();c.globalAlpha=k;c.translate(a,b+52*(1-k));c.scale(.95+.05*k,.95+.05*k)
  c.drawImage(A.chapterMap,x,y,262,194,-216,-160,432,320);c.restore()
 })
}
const caps=[
 [9,'踩住圆台，架起蘑菇桥'],
 [11.5,'别松手！小满先过桥'],
 [14.5,'到对岸，按下红色开关锁住桥'],
 [17,'一人一路，拿到自己的玉米'],
 [21,'小心！长嘴鸟俯冲过来了'],
 [23,'一起把晚餐送上桌'],
 [25,'分头上钟盘，跳过红指针'],
 [28.6,'等钟心亮绿灯，一起按！'],
 [32,'金果铃撒星种，花杖接着开花'],
 [35,'这次换小满先出招！'],
 [37.5,'跳过冲击波，再破最后一层盾'],
 [40,'两道光合在一起，别松手！'],
 [44,'大麦管左右，小满管升降'],
 [47.7,'对准金环，变绿就穿过去！'],
 [52,'一人抓住一边的线扣'],
 [54,'往两边拉，跳起来也别松手'],
 [58,'嘿，方脸怪笑了！'],
 [60,'我踩机关，你上去点灯'],
 [62.5,'换你来，轮到我了！'],
 [65,'一起拉紧风筝线'],
 [67.55,'一起跳，起飞！']
]
function hud(t,f){
 const split=f.shot==='split'
 if(split){
  if(P)box(0,H/2-3,W,6,yellow)
  else box(X-3,0,6,H,yellow)
 }
 shade(0,P?470:226,'be','00')
 if(split&&P){
  shade(814,146,'00','b0')
  shade(960,130,'88','00')
 }else shade(P?1260:840,P?660:240,'00','c6')
 const y=P?211:89,x=P?68:86
 c.save()
 const start=[9,17,25,32,44,52,60][f.n]
 c.translate(-33*(1-ease((t-start)/.33)),0)
 box(x,y-32,85,64,yellow,15)
 txt('0'+(f.n+1),x+42,y-1,41,navy)
 shadow()
 txt(names[f.n],x+107,y,P?52:47,white,'left')
 c.restore()
 const val=f.n===3?(f.armor?'护盾 × '+f.armor:f.charge>=.999?'合击成功':'合击 '+Math.floor(f.charge*100)+'%'):f.n===4?'风环  '+f.gate+' / 3':null
 c.save()
 if(val){
  const cx=P?820:W-191
  box(cx-119,y-33,238,66,dark+'c9',33)
  txt(val,cx,y,36,yellow)
 }else if(!P||!split){
  const cx=P?754:W-264
  for(let n=0;n<7;n++){
   const r=n===f.n?12:7
   c.save();c.translate(cx+n*33,y);c.rotate(Math.PI/4);box(-r,-r,r*2,r*2,n<=f.n?yellow:white+'77',2);c.restore()
  }
 }
 c.restore()
 const [lo,s]=caps.filter(a=>a[0]<=t).pop()
 const bridge=f.shot==='bridge'
 const y0=P?(split?957:bridge?1577:1487):988,size=P?56:51
 c.save()
 if(!P&&bridge)c.translate(-532,0)
 const yp=y0+14*(1-ease((t-lo)/.19))
 if(split)box(X-s.length*size/2-46,yp-51,s.length*size+92,102,dark+'e9',52)
 shadow(10)
 c.font='bold '+size+'px "Microsoft YaHei"'
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineWidth=6;c.strokeStyle='#05161c99'
 c.strokeText(s,X,yp);txt(s,X,yp,size,lo===58||lo===67.55?yellow:white)
 c.restore()
}
function end(t){
 cover(A.sunset,1.06-.012*t)
 box(0,0,W,H,dark+'9c')
 shade(0,H,'00','c6')
 const y=P?873:535
 for(let n=0;n<7;n++){
  const u=n-3,k=ease((t-.068*n)/.52)
  c.save();c.globalAlpha=k;c.translate(X+u*(P?129:212)*k,y+(u*u)*(P?16:9)+160*(1-k))
  c.rotate(u*.101)
  shadow(28)
  const w=P?232:343,h=w*.75
  box(-w/2-9,-h/2-9,w+18,h+18,white,4)
  c.shadowColor='transparent'
  if(n<3){c.rotate(n===0?-Math.PI/2:Math.PI/2);c.drawImage(A[n],-h/2,-w/2,h,w)}
  else c.drawImage(A[n],-w/2,-h/2,w,h)
  c.restore()
 }
 logo(X,P?492:217,P?900:830)
 c.save();shadow()
 c.globalAlpha=ease((t-.55)/.47)
 txt('献给画下这七关的你',X,P?1285:873,P?74:72,yellow,'center','KaiTi')
 c.globalAlpha=ease((t-1.25)/.55)
 txt('关卡设计  ·  女儿      冒险搭档  ·  爸爸',X,P?1412:980,38)
 c.restore()
 box(0,0,W,H,'rgba(4,15,20,'+clamp((t-3.45)/.51)+')')
}
async function draw(j){
 const t=j/30,f=frames[j]
 if(f){
  const file=tag+f.shot+String(Math.max(f.i,1)).padStart(3,'0')+'.jpg'
  const img=await loadImage('work/tour/'+file)
  c.drawImage(img,0,0,W,H)
  if(t>=9)hud(t,f)
  if(f.shot==='cast'){
   shade(P?1110:773,P?810:307,'00','e8')
   c.save();shadow()
   const y=P?1354:897
   txt('大麦',X-147,y,72,yellow)
   txt('×',X,y,49)
   txt('小满',X+147,y,72,'#ff9481')
   txt('爸爸和女儿，掉进了自己的画里',X,y+100,40)
   c.restore()
  }
 }else if(t<4)title(t-2,false)
 else if(t<9)chapters(t-7)
 else end(t-70)
 const dist=Math.min(...[2,4,7,9,17,25,32,44,52,60,70].map(s=>Math.abs(s-t)))
 if(dist<.16)box(0,0,W,H,'rgba(255,242,199,'+.39*(1-dist/.16)**2+')')
}
async function main(){
 await Promise.all(['cover','grove','logo','sunset','mainMenu','chapterMap',0,1,2,3,4,5,6].map(async k=>{
  const file=typeof k==='number'?'../assets/page'+k+'.jpg':['mainMenu','chapterMap'].includes(k)?'work/'+k+'.jpg':'../assets/'+k+'.webp'
  A[k]=await loadImage(file)
 }))
 title(.6,true)
 fs.writeFileSync(stem+'封面.jpg',stage.toBuffer('image/jpeg',96))
 if(process.argv.includes('proof')){
  const w=P?234:464,h=P?416:261,cols=P?5:3,times=[.55,2.9,5.3,8.4,10.8,12.8,16.2,19.4,21.5,24.3,27.6,30.9,34,36.6,38.7,41.7,46,51,53,57,59,61,64.2,68.4,72.9]
  const gallery=createCanvas(w*cols,h*Math.ceil(times.length/cols)),g=gallery.getContext('2d')
  for(let i=0;i<times.length;i++){
   await draw(Math.round(times[i]*30))
   g.drawImage(stage,i%cols*w,Math.floor(i/cols)*h,w,h)
  }
  fs.writeFileSync('work/proof-'+tag+'.jpg',gallery.toBuffer('image/jpeg',92))
  return
 }
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','30','-i','pipe:0','-i','work/quest.wav','-c:v','libx264','-preset','veryfast','-threads','6','-crf','17','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','192k','-af','volume=4.4dB,alimiter=limit=0.86:level=false:latency=true','-movflags','+faststart',stem+'.mp4'],{stdio:['pipe','inherit','inherit'],windowsHide:true})
 const done=once(ff,'exit')
 for(let j=0;j<2220;j++){
  await draw(j)
  if(!ff.stdin.write(stage.data()))await once(ff.stdin,'drain')
  if(j%48===0)global.gc?.()
  if(j%300===0)console.log(tag+' '+(j/30)+'s')
 }
 ff.stdin.end()
 if((await done)[0])throw Error('encode failed')
}
main().catch(e=>{console.error(e);process.exit(1)})
