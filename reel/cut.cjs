const fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{once}=require('events')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const plan=require('./edit.json')
process.chdir(__dirname)
const A={},W=1080,H=1920,stage=createCanvas(W,H),c=stage.getContext('2d'),F=30
const butter='#ffda45',ivory='#fffaf0',ink='#162d31',red='#f24730'
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3
const fonts='"Microsoft YaHei"',kai='KaiTi'
const src=fs.readFileSync('../world.js','utf8').split('\n').slice(1,26)
const pad=i=>('00'+i).slice(-3)
let t,anon=process.argv.includes('hands')
function box(x,y,w,h,r,color){
 c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function text(s,x,y,size,color=ivory,align='center',font=fonts,outline=0){
 c.font='bold '+size+'px '+font;c.textAlign=align;c.textBaseline='middle';c.lineJoin='round'
 if(outline){c.lineWidth=outline;c.strokeStyle='#161513';c.strokeText(s,x,y)}
 c.fillStyle=color;c.fillText(s,x,y)
}
function line(x,y,x1,y1,color,width){
 c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.lineWidth=width;c.strokeStyle=color;c.lineCap='round';c.stroke()
}
function oval(x,y,w,h,k,color=red,lw=11){
 c.save();c.translate(x,y);c.rotate(-.07);c.lineWidth=lw;c.lineCap='round';c.strokeStyle=color;c.beginPath()
 for(let i=0;i<clamp(k)*165;i++){
  const a=i*.042-2.23;c.lineTo(Math.cos(a)*(w+Math.sin(a*4)*3),Math.sin(a)*h+Math.sin(a*3)*3+i*.074)
 }
 c.stroke();c.restore()
}
function fade(y,h,color,a,b){
 const g=c.createLinearGradient(0,y,0,y+h)
 g.addColorStop(0,color+a);g.addColorStop(1,color+b);c.fillStyle=g;c.fillRect(0,y,W,h)
}
function card(img,x,y,w,h,ang=0,trim=12,tape=true){
 c.save();c.translate(x,y);c.rotate(ang)
 c.shadowBlur=30;c.shadowOffsetY=16;c.shadowColor='#00162466'
 box(-w/2-trim,-h/2-trim,w+trim*2,h+trim*2,6,ivory)
 c.shadowColor='transparent'
 c.drawImage(img,-w/2,-h/2,w,h)
 if(tape){c.translate(0,-h/2);c.rotate(-.045);box(-100,-26,200,52,2,'#f9cd59ca')}
 c.restore()
}
function fill(img,x=.5,y=.5,zoom=1){
 let s=Math.max(W/img.width,H/img.height)*zoom
 c.drawImage(img,(W-img.width*s)*x,(H-img.height*s)*y,img.width*s,img.height*s)
}
function tag(s,x=65,y=198,color=butter){
 c.save();c.translate(x,y);c.rotate(-.046)
 c.font='bold 37px '+fonts;const w=c.measureText(s).width+52
 box(0,-38,w,73,9,color);text(s,25,0,37,ink,'left');c.restore()
}
function sub(){
 const row=plan.captions.find(r=>r[0]<=t&&r[1]>t)
 if(!row)return
 let [lo,hi,s]=row, [plain,hiLite]=s.split('|')
 const loud=s==='使劲儿！',sz=loud?101:Math.min(74,880/(plain.length+(hiLite?.length||0)*1.08))
 if(loud){hiLite=plain;plain=''}
 c.save();c.translate(522,loud?1390:1436)
 const z=.93+.07*ease((t-lo)*11)
 c.scale(z,z)
 if(loud)c.rotate(-.058)
 c.shadowColor='#12091188';c.shadowBlur=9;c.shadowOffsetY=6
 c.font='bold '+sz+'px '+fonts;const w=c.measureText(plain).width
 c.font='bold '+sz*1.08+'px '+fonts;const w2=c.measureText(hiLite||'').width
 text(plain,-(w+w2)/2,0,sz,'#fff','left',fonts,12)
 if(hiLite)text(hiLite,(w-w2)/2,0,sz*1.08,butter,'left',fonts,12)
 c.restore()
}
function grid(dark=false){
 c.drawImage(dark?A.dark:A.paper,0,0)
}
function code(y){
 c.save()
 for(let i=0;i<src.length;i++){
  c.font='31px Consolas, "Microsoft YaHei"';c.fillStyle=['#83cdb7','#f1cf7f','#e98b97','#f4f3dd'][i%4]
  c.fillText(src[i],50,y+i*53)
 }
 c.restore()
}
async function shot(name,i,z=1){
 let img=await loadImage('work/shots/'+name+pad(i)+'.jpg')
 fill(img,.5,.5,z)
}
async function drawing(i,mode='normal'){
 const im=await loadImage('work/kid'+pad(i)+'.jpg')
 if(anon||mode==='detail'){
   const s=(mode==='detail'?2.34:2.17)+.09*Math.sin(t*2)
   const x=i<40?.82:i<600?.15:.47
   grid()
   c.save();c.translate(540,915);c.rotate(-.047)
   c.beginPath();c.rect(-640,-365,1280,730);c.clip()
   c.drawImage(im,-540-(720*s-1080)*x,-765*s,720*s,1280*s)
   c.restore()
   const strip=(y)=>line(-30,y+26,1110,y-27,ivory,19)
   strip(550);strip(1280)
   text(t<1?'这一口牙':t<6?'我俩最爱玩':t<12?'关卡设计师':'第六关',540,314,50,ink,'center',kai)
   text(t<1?'她画的':t<6?'《双人成行》':t<12?'我闺女':'方脸怪的线扣',540,409,94,ink,'center',kai)
   line(401,464,687,457,red,9)
 }else fill(im,.44,.28,1.035+.045*Math.sin(t*.9))
}
function sketchClose(k){
 const s=2.2+k*.36
 c.drawImage(A.p5,533-374*s,777-369*s,1280*s,960*s)
}
function deck(){
 grid()
 text('她的前三关',540,213,75,ink,'center',kai)
 line(347,274,737,260,red,12)
 for(let j=0;j<3;j++){
  const v=ease((t-9.97-j*.405)*3.9)
  if(!v)continue
  const x=[366,667,395][j]+(1-v)*(j===1?900:-900)
  card(A['p'+j],x,530+348*j,601,451,[-.069,.073,-.025][j])
  text('0'+(j+1),[792,207,822][j],540+314*j,72,red,'center',kai)
 }
}
function task(){
 const k=ease((t-12)*2.8)
 grid(true)
 c.save();c.globalAlpha=.19;code(30-(t-12)*61);c.restore()
 for(let i=0;i<3;i++){
  const z=ease((t-12-.29*i)*3.4)
  if(z>0)card(A['p'+i],211+i*323,552+(1-z)*1390,306,229,(i-1)*.1,6,false)
 }
 text('我给 AI 出的题',540,254,54,ivory,'center',kai)
 const p=ease((t-12.89)*3.1)
 c.save();c.translate(540,847);c.scale(p,p)
 text('GPT-6.3 Astra',0,0,117,butter)
 line(-385,91,-385+765*ease((t-13.4)*2.4),79,'#ffc753',8)
 c.restore()
 if(t>14.56){
  const a=['按这几张画，做个网页游戏。','两个人，得一起才能过关。']
  box(86,1032,895,267,32,'#fafffa')
  const n=Math.floor((t-14.56)*13)
  for(let j=0;j<2;j++){
   const s=a[j].slice(0,Math.max(0,n-j*a[0].length))
   text(s,134,1110+j*94,52,ink,'left')
  }
  text('需求摘写',536,1340,32,'#c6dcd6')
 }
 if(t>=17.36){
  const v=ease((t-17.36)*1.85)
  c.save();c.translate(0,(1-v)*1920)
  grid(true);c.save();c.beginPath();c.rect(0,300,1080,1000);c.clip()
  code(320-(t-17.36)*95)
  c.restore();text('world.js',60,208,57,butter,'left')
  fade(758,500,'#10232b','00','ff')
  box(0,1258,1080,700,0,'#10232b')
  for(let i=0;i<2;i++){
    const s=A['player'+i],h=(i?318:362)*ease((t-17.5-i*.14)*2.7),w=h*s.width/s.height
    c.drawImage(s,385+304*i-w/2,1330-h-31*Math.abs(Math.sin(t*7+i)),w,h)
  }
  c.restore()
 }
}
async function classic(){
 const im=await loadImage('work/game'+pad(29+Math.round((t-18.8)*37))+'.jpg')
 const v=ease((t-18.8)*2.25)
 if(v<1)task()
 c.save();c.translate(0,(1-v)*1660)
 fill(A.grove,.54,.48,1.03)
 box(0,0,W,H,0,'#12282880')
 text('第一版',540,335,59,ivory,'center',kai)
 text('2D 蘑菇树屋',540,465,93,butter)
 c.save();c.beginPath();c.rect(0,599,1080,683);c.clip()
 const z=1.26
 c.drawImage(im,-94-(t-18.8)*28,491,1280*z,720*z)
 c.restore()
 line(0,599,1080,599,ivory,9);line(0,1282,1080,1282,ivory,9)
 c.restore()
}
function bug(){
 const fixed=t>=28.53
 grid()
 text('双人分屏',540,318,70,ink,'center',kai)
 const count=fixed?2:Math.floor(clamp((t-24.5)/1.28)*4)
 const x=[170,414,676,920]
 const w=1012,h=w*960/1440
 card(fixed?A.after:A.before,540,855,w,h,0,11,true)
 text(fixed?'一人一边，各走各的':'开发过程复现',540,1260,39,ink,'center',kai)
 if(!fixed){
  for(let j=0;j<count;j++){
   oval(x[j],887,78,117,1,red,10)
   text(String(j+1),x[j],721,65,ivory,'center',fonts,8)
  }
  if(t>=26)text('怎么有四个？',540,272+124,56,red,'center',kai)
 }else{
  text('改好了！',540,401,55,'#008163','center',kai)
  for(const x of [287,796]){line(x-35,690,x-4,721,butter,14);line(x-4,721,x+54,646,butter,14)}
 }
}
function more(){
 grid()
 text('又来四张！',540,270,85,ink,'center',kai)
 for(let j=0;j<4;j++){
   const v=ease((t-30.62-j*.34)*5)
   if(!v)continue
   const x=[359,692,345,676][j],y=566+j*198
   card(A['p'+(j+3)],x+(1-v)*(j%2===0?-1000:1000),y,640,480,(j%2===0?-.088:.08),10)
   c.save();c.translate(x+(1-v)*(j%2===0?-1000:1000)-221,y-219)
   box(-62,-43,124,86,8,red)
   text('0'+(j+4),0,0,56,ivory)
   c.restore()
 }
}
async function scene(){
 if(t<.88){
   await drawing(4+Math.floor(t*30))
   if(!anon)oval(577,1140,137,64,ease((t-.08)*3),red,9)
 }else if(t<1.68){
   sketchClose(ease((t-.88)*1.5))
   oval(519,876,362,161,ease((t-.88)*4))
 }else if(t<3){
   await shot('teeth',2+Math.floor((t-1.68)*38))
   tag('她画的怪，GPT 做进了游戏')
 }else if(t<6){
   await drawing(78+Math.floor((t-3)*36))
 }else if(t<8.57){
   await drawing(428+Math.floor((t-6)*80),'detail')
 }else if(t<10){
   await drawing(680+Math.floor((t-8.57)*105))
 }else if(t<12)deck()
 else if(t<18.8)task()
 else if(t<21.73)await classic()
 else if(t<24.1){
   await shot('pair',Math.floor((t-21.73)*40))
   tag('《纸上奇旅》 · 大麦和小满')
 }else if(t<30.63)bug()
 else if(t<32.36)more()
 else if(t<35.9){
   await shot('ride',5+Math.floor((t-32.36)*44))
   tag('05   云海双骑')
   if(t<33.48)card(A.p4,732,386,422,316,.059)
   if(t>=33.36&&t<34.46)text('←    左  右    →',511,470,72,butter,'center',fonts,11)
   if(t>=34.46)text('↑    高  低    ↓',511,470,72,butter,'center',fonts,11)
 }else if(t<39.59){
   const f=t<37.94?Math.floor((t-35.9)*29):124+Math.floor((t-37.94)*49)
   await shot('hive',f)
   tag('04   蜂后的擂台')
   if(t<36.92)card(A.p3,729,390,394,295,.062)
   if(t>=37.94)text('合  击 ！',540,419,94,butter,'center',fonts,10)
 }else if(t<41.33){
   if(t<40.34)sketchClose(1-ease((t-39.59)*1.5))
   else{
    grid();card(A.p5,540,913,1015,761,-.04,13,true)
    oval(320,832,186,159,ease((t-40.34)*3))
   }
 }else if(t<46.55){
   const j=Math.min(161,Math.floor((t-41.33)*30))
   await shot('rope',j)
   if(j<99){
     tag('06   方脸怪的线扣')
     if(j>22)text('←             →',540,1270,85,butter,'center',fonts,10)
   }
 }else if(t<48.76){
   await shot('kite',54+Math.floor((t-46.55)*47))
   tag('07   笑脸屋的风筝')
 }else if(t<51.03){
   await drawing(685+Math.floor((t-48.76)*61))
 }else{
   await drawing(824+Math.min(96,Math.floor((t-51.03)*31)))
 }
 if(t>=51){
   fade(1475,450,'#0b1919','00','de')
   c.save();c.globalAlpha=ease((t-51.22)*2)
   text('《纸上奇旅》',529,1563,59,butter,'center',fonts,8)
   text('关卡设计  /  我闺女     ·     陪玩  /  爸爸',524,1640,39,ivory,'center',fonts,6)
   c.restore()
 }
 if(!((t>=30.63&&t<32.36)||(t>=9.97&&t<12)||(t>=24.1&&t<30.63)||(anon&&t<1.65)))fade(1180,740,'#120d15','00','88')
 for(const cut of [1.68,19,21.73,28.53,32.36,35.9,41.33,44.68,46.55]){
  if(Math.abs(t-cut)<.09){c.globalAlpha=.36*(1-Math.abs(t-cut)/.09);box(0,0,W,H,0,ivory);c.globalAlpha=1}
 }
 sub()
}
async function assets(){
 for(let i=0;i<2;i++)A['player'+i]=await loadImage('../assets/p'+i+'0.webp')
 A.grove=await loadImage('../assets/grove.webp')
 for(const [key,take] of [['before','double'],['after','fixed']]){
   const frame=await loadImage('work/shots/'+take+'001.jpg')
   const cardView=A[key]=createCanvas(1440,960),g=cardView.getContext('2d')
   for(let side=0;side<2;side++)g.drawImage(frame,180,side*960+5,720,950,side*720,0,720,960)
   g.fillStyle=butter;g.fillRect(715,0,10,960)
 }
 for(let i=0;i<7;i++){
   const raw=await loadImage('../assets/page'+i+'.jpg')
   const page=createCanvas(1280,960),p=page.getContext('2d')
   p.translate(640,480);p.rotate(i<3?(i===0?-1:1)*Math.PI/2:0)
   if(i<3)p.drawImage(raw,-480,-640,960,1280)
   else p.drawImage(raw,-640,-480,1280,960)
   A['p'+i]=page
 }
 for(let dark=0;dark<=1;dark++){
  box(0,0,W,H,0,dark?'#112b32':'#ffefd3')
  for(let j=0;j<H;j+=58){
    line(0,j,W,j,dark?'#ffe9b60e':'#326c8330',1.8)
    line(j,0,j,H,dark?'#ffe9b60e':'#326c8330',1.8)
  }
  for(let j=0;j<34000;j++)box(Math.random()*W,Math.random()*H,Math.random()*3,2,0,dark?'#ffffdd10':'#331e0512')
  const g=createCanvas(W,H);g.getContext('2d').drawImage(stage,0,0);A[dark?'dark':'paper']=g
 }
}
async function draw(second){
 t=second;c.save();c.fillStyle=ink;c.fillRect(0,0,W,H);await scene();c.restore()
}
async function main(){
 await assets()
 if(process.argv.includes('cover')){
   await shot('teeth',8)
   fade(0,700,'#0d0927','b8','00')
   c.save()
   c.translate(0,1360);c.rotate(-.048)
   box(-120,-110,1340,900,0,ivory)
   c.drawImage(A.p5,-98,-87,1395,1046)
   c.restore()
   oval(337,1721,167,89,1,red,12)
   c.save();c.translate(533,272);c.rotate(-.044)
   text('闺女画的怪',0,0,143,ivory,'center',fonts,19)
   text('真能玩了！',9,158,161,butter,'center',fonts,20)
   c.restore()
   tag('GPT-6.3 Astra  ×  7 张手绘',346,1250)
   fs.writeFileSync('封面.jpg',stage.toBuffer('image/jpeg',96))
   return
 }
 if(process.argv.includes('preview')){
   const times=[.6,1.14,2,4.2,7.2,9.2,11.42,14.19,16.8,18.21,20.96,22.5,26.46,29.5,32.18,32.8,34,36.38,38.79,40.83,42.88,44.38,46.3,47.8,49.46,52.9]
   const g=createCanvas(6*240,Math.ceil(times.length/6)*427)
   for(let j=0;j<times.length;j++){
    await draw(times[j])
    g.getContext('2d').drawImage(stage,(j%6)*240,Math.floor(j/6)*427,240,427)
   }
   fs.writeFileSync('work/checkcut.jpg',g.toBuffer('image/jpeg',93))
   return
 }
 const out=anon?'我闺女出的第六关-不露脸版.mp4':'我闺女出的第六关.mp4'
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-r','30','-i','pipe:0','-i','work/mix.wav','-c:v','libx264','-preset','veryfast','-threads','6','-crf','17','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:a','aac','-b:a','192k','-af','volume=1.3dB','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit'],windowsHide:true})
 const done=once(ff,'exit')
 for(let j=0;j<plan.duration*F;j++){
   await draw(j/F)
   if(!ff.stdin.write(stage.data()))await once(ff.stdin,'drain')
   if(j%150===0)console.log(out,j)
   if(j%48===0)global.gc?.()
 }
 ff.stdin.end()
 if((await done)[0])throw Error('encode failed')
}
main().catch(e=>{console.error(t,e);process.exit(1)})
