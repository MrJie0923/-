'use strict'
const chapterNames=['蘑菇树屋','长嘴鸟的晚餐','月光转盘']
const names=['大麦','小满'], colors=['#ffd044','#ff7366']
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const stepTime=1/120
function makeWorld(n,signal=()=>{}){
  const floors=[],stars=[],puzzles=[],players=[]
  function floor(x,y,w,art){
    const f={x,y,w,art,live:true,reveal:1,base:y}
    floors.push(f)
    return f
  }
  function star(x,y){stars.push({x,y,hit:false})}
  const banks=[floor(135,560,470,n*2),floor(1160,550,380,n*2),floor(2170,550,390,n*2)]
  const goal=2240
  for(let i=0;i<2;i++){
    let start=banks[i],end=banks[i+1]
    const left=start.x+start.w/2-80,right=end.x-end.w/2+78,mid=(left+right)/2
    const pads=[],steps=[]
    const pad=(f,id,x=f.x)=>pads.push({f,id,x,lit:false,offset:x-f.x})
    const puzzle={pads,steps,done:false,progress:0,start,end,left,right,mid,i}
    puzzles.push(puzzle)
    if(n===0){
      pad(start,i,left)
      const a=floor(left+192,445,158,1),b=floor(mid+5,345,175,1),c=floor(right-176,430,165,1)
      steps.push(a,b,c)
      pad(end,1-i,right)
      star(b.x,b.y-76)
    }else if(n===1){
      // The high perch and the corn press have to be occupied together.
      const perch=floor(left+115,435,162,2)
      pad(perch,1-i)
      pad(start,i,left-25)
      const corn=floor(mid+10,465,295,3)
      steps.push(corn)
      puzzle.perch=perch
      star(corn.x,355)
    }else{
      const top=floor(left+147,435,154,5),low=floor(left+147,584,154,5)
      steps.push(top,low)
      pad(top,1-i)
      pad(low,i)
      star(mid,247)
    }
    if(n!==2)for(const f of steps){f.live=false; f.reveal=0}
  }
  star(2080,460)
  const world={n,players,banks,floors,stars,puzzles,goal,signal,time:0,camera:0,win:false,finish:0}
  for(let id=0;id<2;id++){
    const x=110+id*98
    players.push({id,x,y:banks[0].y,dir:1,v:0,vx:0,on:banks[0],safe:banks[0],safeX:x,buffer:0,grace:.1,walk:0,land:0,blink:0})
  }
  return world
}
function hint(w){
  const q=w.puzzles.find(a=>!a.done)
  if(!q)return '一起走进发光的树屋'
  const [a,b]=q.pads
  const who=p=>names[p.id],color=p=>p.id?'红':'黄'
  if(w.n===0){
    if(!a.lit)return who(a)+'踩住'+color(a)+'色按钮，唤醒蘑菇'
    return who(b)+'跳过蘑菇，踩亮对岸的'+color(b)+'色按钮'
  }
  if(w.n===1)return (a.lit||b.lit)?who(a.lit?b:a)+'也站上按钮，喂饱长嘴鸟':'一高一低，按颜色站上两个按钮'
  return q.running?'抓稳啦！一起转到对岸':who(a)+'跳上层，'+who(b)+'直接走到下层'
}
function padsUpdate(w,q,dt){
  const [a,b]=q.pads
  for(const p of q.pads){
    p.x=p.f.x+p.offset
    const player=w.players[p.id]
    const was=p.lit
    p.lit=!!(q.done||q.running||(player.on===p.f&&Math.abs(player.x-p.x)<49))
    if(!was&&p.lit)w.signal('pad',p.x,p.f.y,p.id)
  }
  if(!q.done&&!q.running&&a.lit&&b.lit){
    if(w.n===2)q.running=true
    else q.done=true
    w.signal('unlock',q.mid,430)
  }
  if(w.n===2){
    if(q.running){
      q.progress=Math.min(1,q.progress+dt/2.8)
      const t=q.progress,tween=t*t*(3-2*t)
      // Swing both seats rigidly around the hub. Once docked they stay there.
      const radius=Math.hypot(q.mid-q.left-147,74.5)
      const delta=Math.asin(74.5/radius)
      q.angle=tween*(Math.PI-2*delta)
      for(const [k,f] of q.steps.entries()){
        const angle=Math.PI+delta+q.angle
        const dx=q.mid+radius*Math.cos(angle)-f.x,dy=509.5+radius*Math.sin(angle)+k*149-f.y
        f.x+=dx; f.y+=dy
        for(const p of w.players)if(p.on===f){p.x+=dx;p.y+=dy}
      }
      if(t===1){
        q.running=false;q.done=true;w.signal('dock',q.mid,420)
        for(const p of w.players){p.safe=p.on;p.safeX=p.on.x}
      }
    }
    return
  }
  if(w.n===1&&q.done)q.progress=Math.min(1,q.progress+dt*1.3)
  for(const f of q.steps){
    const active=q.done||(w.n===0&&a.lit)
    f.reveal=clamp(f.reveal+(active?4:-2.5)*dt,0,1)
    f.live=f.reveal>.35
    if(w.n===1){
      const dy=f.base+Math.sin(w.time*2+q.i)*21-f.y
      f.y+=dy
      for(const p of w.players)if(p.on===f)p.y+=dy
    }
  }
}
function tick(w,commands,dt=stepTime){
  if(w.win)return
  w.time+=dt
  for(const q of w.puzzles)padsUpdate(w,q,dt)
  for(const p of w.players){
    const cmd=commands[p.id],other=w.players[1-p.id]
    p.land=Math.max(0,p.land-dt);p.blink=Math.max(0,p.blink-dt)
    if(w.puzzles.some(q=>q.running&&q.steps.includes(p.on))){
      collect(w,p)
      p.vx=0
      continue
    }
    if(cmd.jump)p.buffer=.14
    else p.buffer=Math.max(0,p.buffer-dt)
    p.grace=p.on?.105:Math.max(0,p.grace-dt)
    if(p.buffer>0&&p.grace>0){
      p.v=-743;p.buffer=0;p.grace=0;p.on=null;w.signal('jump',p.x,p.y,p.id)
    }
    const dir=cmd.dir
    if(dir)p.dir=dir
    p.vx+=clamp(dir*352-p.vx,-dt*3650,dt*3650)
    const gate=w.puzzles.find(q=>!q.done)
    let limit=2322
    if(gate&&w.n!==0)limit=gate.mid-30
    const dock=w.n===2?w.puzzles.filter(q=>q.done).at(-1):null
    p.x=clamp(p.x+dt*p.vx,Math.max(dock?dock.mid:38,other.x-1025),Math.min(limit,other.x+1025))
    const from=p.y
    p.v+=dt*1720;p.y+=dt*p.v
    const prev=p.on
    p.on=null
    if(p.v>=0)for(const f of w.floors){
      if(f.live&&Math.abs(p.x-f.x)<f.w/2+6&&from<=f.y+.6&&p.y>=f.y){
        p.y=f.y;p.v=0;p.on=f
        if(prev!==f){p.land=.13;w.signal('land',p.x,p.y,p.id)}
        if(w.banks.includes(f)||w.puzzles.some(q=>q.done&&q.steps.includes(f))){
          p.safe=f;p.safeX=clamp(p.x,f.x-f.w/2+42,f.x+f.w/2-42)
        }
      }
    }
    if(p.on)p.walk+=Math.abs(p.vx)*dt
    if(p.y>835){
      const f=p.safe
      p.x=p.safeX;p.y=f.y;p.v=p.vx=0;p.on=f;p.blink=.45
      w.signal('back',p.x,p.y-48,p.id)
    }
    collect(w,p)
  }
  let [l,r]=w.players.map(p=>p.x).sort((a,b)=>a-b)
  const target=clamp(Math.min((l+r)/2-483,l-109),0,1100)
  w.camera+=(target-w.camera)*(1-Math.exp(-dt*5.3))
  const together=w.puzzles.every(q=>q.done)&&w.players.every(p=>p.on===w.banks[2]&&Math.abs(p.x-w.goal)<90)
  w.finish=together?w.finish+dt:0
  if(w.finish>.45){w.win=true;w.signal('win',w.goal,464)}
}
function collect(w,p){
  for(const s of w.stars)if(!s.hit&&Math.hypot(s.x-p.x,s.y-p.y+51)<72){
    s.hit=true;w.signal('star',s.x,s.y)
  }
}
// The preview controls both characters with the same physics and inputs as the keyboard.
function pilot(w,p){
  const idle={dir:0,jump:false}
  if(w.time<.75+p.id*.3)return idle
  function to(x,f,jump=true){
    p.autoX=x
    const dist=x-p.x-p.vx*.035
    return {dir:Math.abs(dist)>7?Math.sign(dist):0,jump:!!(jump&&p.on&&p.on!==f)}
  }
  if(!p.on&&p.autoX!=null)return to(p.autoX,null,false)
  for(const q of w.puzzles){
    const [a,b]=q.pads
    if(p.on===q.end&&p.x>=q.right-55&&q.done)continue
    if(p.x>q.right+60)continue
    if(q.running)return idle
    if(!q.done&&w.n!==0){
      const pad=q.pads.find(t=>t.id===p.id)
      if(p.on===q.start&&p.x<q.left-30)return to(q.left,q.start,false)
      return to(pad.x,pad.f,w.n!==2||pad===a)
    }
    if(!q.done&&p.id===a.id)return to(a.x,a.f,false)
    if(p.on===q.start){
      if(p.x<q.left-12)return to(q.left+14,q.start,false)
      if(!q.steps[0].live)return idle
      if(w.n===2)return idle
    }
    if(p.on===q.end)return to(q.right,q.end,false)
    if(w.n===1&&p.on===q.perch)return to(q.steps[0].x-40,q.steps[0])
    if(p.on&&q.steps.includes(p.on)){
      const k=q.steps.indexOf(p.on)
      if(w.n===1&&p.x<q.mid+85)return to(q.mid+110,p.on,false)
      const f=q.steps[k+1]
      if(f&&w.n===0)return to(f.x,f)
      return to(q.right,q.end)
    }
    if(p.on===q.start&&w.n===1&&p.x<q.left+52)return to(q.left+72,q.start,false)
    if(p.on===q.start&&w.n===1)return to(q.steps[0].x-93,q.steps[0])
    if(p.on===q.start)return to(q.steps[0].x,q.steps[0])
    return {dir:p.autoX==null?1:Math.abs(p.autoX-p.x-p.vx*.035)>7?Math.sign(p.autoX-p.x-p.vx*.035):0,jump:false}
  }
  return to(w.goal+(p.id?29:-36),w.banks[2],false)
}
if(typeof module!=='undefined')module.exports={makeWorld,tick,pilot,hint}
