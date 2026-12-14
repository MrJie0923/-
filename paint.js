'use strict'
const canvas=document.getElementById('scene'),ctx=canvas.getContext('2d')
const art={},views=['grove','garden','moon'],tiles=['moss','cap','hay','corn','blue','plank']
function asset(key){return window.packed?.[key]||'assets/'+key}
for(const id of [...views,...tiles,'bird','wheel','star','door',...Array.from({length:10},(_,i)=>'p'+(i<5?0:1)+i%5)]){
  const im=art[id]=new Image()
  im.src=asset(id+'.webp')
}
function resize(){
  const scale=Math.min(devicePixelRatio||1,2,2560/innerWidth)
  canvas.width=innerWidth*scale
  canvas.height=innerHeight*scale
}
addEventListener('resize',resize);resize()
const particles=[]
const glow=document.createElement('canvas')
glow.width=glow.height=96
const gc=glow.getContext('2d'),grad=gc.createRadialGradient(48,48,0,48,48,48)
for(const [t,c] of [[0,'#ffffe4'],[.085,'#ffe993'],[.16,'#ffbb33a1'],[.38,'#ffb21f48'],[1,'#ffa00b00']])grad.addColorStop(t,c)
gc.fillStyle=grad;gc.fillRect(0,0,96,96)
const dust=Array.from({length:90},()=>[Math.random()*1350,Math.random()*850,Math.random(),Math.random()*6.28])
function lights(t){
  ctx.save();ctx.globalCompositeOperation='lighter'
  for(const [x,y,r,phase] of dust){
    const size=5+29*r*r
    ctx.globalAlpha=.15+.65*(.5+.5*Math.sin(t*1.9+phase))
    ctx.drawImage(glow,x-35+Math.sin(t*.64+phase)*19,((y-t*(6+r*11))%850+850)%850-60,size,size)
  }
  ctx.restore()
}
function burst(x,y,color,count=12){
  for(let i=0;i<count;i++){
    const angle=Math.random()*Math.PI*2,speed=30+Math.random()*195
    particles.push({x,y,dx:Math.cos(angle)*speed,dy:Math.sin(angle)*speed-105,time:0,life:.35+Math.random()*.65,color})
  }
}
function sparks(dt){
  ctx.save()
  for(let i=particles.length-1;i>=0;i--){
    const s=particles[i]
    s.time+=dt
    if(s.time>s.life){particles.splice(i,1);continue}
    s.x+=s.dx*dt;s.y+=s.dy*dt;s.dy+=420*dt
    ctx.globalAlpha=1-s.time/s.life;ctx.fillStyle=s.color
    ctx.fillRect(s.x,s.y,5,6)
    ctx.drawImage(glow,s.x-12,s.y-12,28,28)
  }
  ctx.restore()
}
function sprite(key,x,y,width,height,ax=.5,ay=.5){
  const im=art[key]
  if(im?.naturalWidth)ctx.drawImage(im,x-width*ax,y-height*ay,width,height)
}
function oval(x,y,rx,ry,color){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()
}
function path(points,color,line=2,dash=[]){
  ctx.beginPath();ctx.setLineDash(dash);ctx.lineCap='round';ctx.lineJoin='round'
  for(const [x,y] of points)ctx.lineTo(x,y)
  ctx.lineWidth=line;ctx.strokeStyle=color;ctx.stroke();ctx.setLineDash([])
}
function badge(x,y,id,small=false){
  const color=colors[id]
  ctx.save();ctx.translate(x,y);ctx.scale(small?.88:1,small?.88:1)
  ctx.shadowColor='#0009';ctx.shadowBlur=6
  ctx.beginPath();ctx.roundRect(-33,-29,66,28,14)
  ctx.fillStyle='#122b2bfd';ctx.fill();ctx.shadowBlur=0
  ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke()
  ctx.beginPath();ctx.moveTo(-7,-1);ctx.lineTo(0,7);ctx.lineTo(7,-1)
  ctx.fillStyle=color;ctx.fill()
  ctx.font='bold 16px "Microsoft YaHei", sans-serif';ctx.textAlign='center'
  ctx.fillText(names[id],0,-9)
  ctx.restore()
}
function pressure(p,t){
  const x=p.f.x+p.offset,y=p.f.y,color=colors[p.id]
  ctx.save()
  ctx.shadowColor=color;ctx.shadowBlur=p.lit?24:12
  oval(x,y+2,46,11,'#5e381a')
  oval(x,y-1,45,10,'#fbd990')
  oval(x,y-3,40,10,'#7f4018')
  oval(x,p.lit?y-4:y-10,38,9,p.lit?'#fff4c9':color)
  oval(x-4,p.lit?y-8:y-14,25,2,'#fff8ceae')
  ctx.restore()
  if(!p.lit)badge(x,y-34+Math.sin(t*4)*4,p.id,true)
}
function drawPlayer(p,t,offset){
  const moving=p.on&&Math.abs(p.vx)>25
  const k=!p.on?4:moving?[1,2,3,2][Math.floor(p.walk/26)%4]:0
  const h=(p.id?95:110)*(k===4?.93:1)
  const im=art['p'+p.id+k],width=h*(im.naturalWidth/im.naturalHeight||.7)
  const x=p.x+offset,y=p.y
  if(p.on)oval(x,y,33,7,'#27150b7d')
  ctx.save()
  ctx.translate(x,y-(moving?Math.abs(Math.sin(p.walk/52*Math.PI))*5:0))
  ctx.scale(p.dir,1)
  if(p.blink)ctx.globalAlpha=.68+.32*Math.cos(p.blink*36)
  ctx.shadowColor='#161008a0';ctx.shadowOffsetY=3;ctx.shadowBlur=5
  const idle=!moving&&p.on?Math.sin(t*3.3+p.id)*1.4:0
  sprite('p'+p.id+k,0,2,width,h+idle,.5,1)
  ctx.restore()
  {
    ctx.save();ctx.shadowBlur=3;ctx.shadowColor='#241704'
    path([[x-6,y-h-16],[x,y-h-10],[x+6,y-h-16]],colors[p.id],4)
    ctx.restore()
  }
}
function tile(f){
  const k=f.art,x=f.x,y=f.y,w=f.w
  const h=w*[.41,.61,.41,.275,.33,.37][k]
  ctx.save()
  if(k===1){
    ctx.globalAlpha=.34+.66*f.reveal
    const g=ctx.createLinearGradient(0,y+75,0,760)
    g.addColorStop(0,'#805434');g.addColorStop(.28,'#57402a');g.addColorStop(1,'#351c1400')
    const bend=(x%3-1)*22
    ctx.beginPath()
    ctx.moveTo(x-22,y+66);ctx.bezierCurveTo(x-31,y+144,x+bend,624,x-48,780)
    ctx.lineTo(x+58,780);ctx.bezierCurveTo(x+16+bend,630,x+14,y+130,x+23,y+66)
    ctx.fillStyle=g;ctx.fill()
    for(let j=-2;j<=2;j++){
      ctx.beginPath();ctx.moveTo(x+9*j,y+87);ctx.bezierCurveTo(x+10*j,y+166,x+10*j+bend,635,x+22*j,780)
      ctx.strokeStyle='#f2b87625';ctx.lineWidth=3;ctx.stroke()
    }
    sprite('moss',x,y+h-3,w*.64,w*.23)
  }else if(f.reveal===0){ctx.restore();return}
  if(f.reveal<1){ctx.globalAlpha=.38+.62*f.reveal;ctx.translate(0,18*(1-f.reveal))}
  ctx.shadowColor='#1a101061';ctx.shadowBlur=12;ctx.shadowOffsetY=10
  sprite(tiles[k],x,y,w*1.07,h,.5,[.19,.085,.29,.13,.14,.57][k])
  ctx.restore()
}
function puzzleArt(w,q){
  const t=w.time,m=q.mid
  if(w.n===0&&!q.done){
    // Hand-drawn thread joining the stations, following the original sketch.
    const pts=[[q.left,q.start.y-8],...q.steps.map(f=>[f.x,f.y-9]),[q.right,q.end.y-8]]
    ctx.lineDashOffset=-t*24
    path(pts,'#fff8cacc',2.6,[3,10]);ctx.lineDashOffset=0
  }else if(w.n===1){
    const h=566*Math.sin(Math.max(0,q.progress-.38)*2.53)
    const bob=6*Math.sin(t*3+q.i)
    const x=m+130,y=380+bob+h
    sprite('hay',x+16,y+204,202,117)
    ctx.save()
    ctx.translate(x,y);ctx.rotate(.055*Math.sin(t*2.4))
    sprite('bird',0,0,365,339)
    ctx.restore()
    if(q.progress>0&&q.progress<.42){
      const a=q.progress/.42
      sprite('corn',q.left+130+285*a,399-96*Math.sin(a*3.14)-39*a+h,87,28)
    }
  }else if(w.n===2){
    ctx.save();ctx.translate(m,509.5);ctx.rotate(q.angle||0)
    ctx.shadowColor='#08071690';ctx.shadowBlur=21;ctx.shadowOffsetY=9
    sprite('wheel',0,0,534,525)
    ctx.restore()
    for(const f of q.steps){
      path([[f.x-60,f.y-24],[f.x,f.y-104],[f.x+60,f.y-24]],'#704728',5)
      path([[f.x-60,f.y-24],[f.x,f.y-104],[f.x+60,f.y-24]],'#ffd888',2,[4,4])
      oval(f.x,f.y-104,9,9,'#6f4124');oval(f.x,f.y-105,6,6,'#ffdb77')
    }
  }
}
function paint(w,t,dt){
  const W=canvas.width,H=canvas.height
  ctx.setTransform(W/1280,0,0,H/720,0,0)
  ctx.clearRect(0,0,1280,720)
  if(!w){lights(t);return}
  const bg=art[views[w.n]]
  if(bg.naturalWidth){
    const ratio=Math.max(W/bg.naturalWidth,H/bg.naturalHeight)*1.11
    const bw=bg.naturalWidth*ratio,bh=bg.naturalHeight*ratio
    ctx.setTransform(1,0,0,1,0,0)
    ctx.drawImage(bg,(W-bw)*(.25+.5*w.camera/1100),(H-bh)*.46,bw,bh)
  }
  const scale=Math.min(W/1280,H/666)
  ctx.setTransform(scale,0,0,scale,(W-1280*scale)*.5,(H-720*scale)*.5)
  const g=ctx.createLinearGradient(0,-20,0,760)
  g.addColorStop(0,'#0b141e69');g.addColorStop(.27,'#0b141e0a');g.addColorStop(.68,'#10222535');g.addColorStop(1,'#03141cc9')
  ctx.fillStyle=g;ctx.fillRect(-1800,-1800,5000,5000)
  ctx.save();ctx.translate(-w.camera,0)
  for(const q of w.puzzles)puzzleArt(w,q)
  sprite('door',w.goal,555,231,235,.5,1)
  for(const f of w.floors)tile(f)
  for(const q of w.puzzles)if(q.i===0||w.puzzles[0].done)for(const p of q.pads)pressure(p,w.time)
  for(const s of w.stars)if(!s.hit){
    const y=s.y+6*Math.sin(w.time*3+s.x)
    ctx.save()
    ctx.translate(s.x,y);ctx.rotate(.18*Math.sin(w.time*2))
    ctx.drawImage(glow,-65,-65,130,130)
    ctx.shadowColor='#ffa800';ctx.shadowBlur=12
    sprite('star',0,0,46,45)
    ctx.restore()
  }
  const [one,two]=w.players
  const crowded=Math.abs(one.y-two.y)<85?Math.max(0,59-Math.abs(one.x-two.x))/2:0
  const offset=(one.x<=two.x?-1:1)*crowded
  drawPlayer(one,w.time,offset);drawPlayer(two,w.time,-offset)
  sparks(dt)
  ctx.restore();lights(t)
}
