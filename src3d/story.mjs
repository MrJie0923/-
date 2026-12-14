// Chapters 8 and 9 play in a vertical plane. The simulation owns every moving
// anchor so the AI, arrow previews and rendered seats use the same coordinates.
import {dt,clamp,names} from './world.mjs'
const pi=Math.PI, side=i=>i?1:-1,pt=(x,y,d=0)=>({x,y,d})
const smooth=x=>x*x*(3-2*x)
const towards=(a,b,s)=>a+clamp(b-a,-s,s)
function star(w,target){
  const last=w.index===2
  w.stars[w.index++].hit=true
  w.emit('star',target)
  if(last){
    w.index=2;w.phase='finish';w.elapsed=0
    w.players.forEach(p=>{p.cheer=true;p.facing=-side(p.id)*.2;p.vx=0;p.ride=false})
    w.emit('win',target)
  }
}
function notice(w,text,target){
  w.notice=text;w.flash=1.1;w.emit('miss',target)
}
export function openPage(w){
  w.stars=[0,1,2].map(()=>({hit:false}))
  w.players=[0,1].map(id=>({...pt(0,0),id,inv:0,vx:0,vd:0,walk:0,facing:.6,on:true}))
  Object.assign(w,{elapsed:0,charge:0,grips:[false,false],flash:0,rest:0})
  if(w.n===7){
    w.aim=3.95;w.reach=0;w.recoil=0;w.strike=0
    w.players.forEach(p=>Object.assign(p,{...pt(-5.48+side(p.id)*.72,2.44),displayScale:.94}))
    wind(w)
  }else{
    w.phase='board';w.angles=[0,0];w.lit=[false,false];w.taps=[-10,-10];w.bells=0
    w.players.forEach(p=>Object.assign(p,{...pt(-9.6+p.id*1.52,0),displayScale:.84,mode:'grass'}))
    w.pads=[pt(9.85,.65),pt(8.05,.65)]
    w.landing=[pt(8.88,.65),pt(7.57,.65)]
    w.floors=[{...pt(-9,0),type:'bank',r:1.95,depth:1.4,live:true},
              {...pt(9,.65),type:'bank',r:1.95,depth:1.4,live:true}]
  }
  return w
}

// The reins and the beak trade hands after each successful strike.
function wind(w){
  w.phase='aim';w.lead=w.index%2;w.elapsed=w.charge=w.reach=0
  w.grips.fill(false);w.flash=0
  w.acorn=w.index?{x:2.35,y:2.78,d:-.55,hit:[false,false]}:null
  target(w)
}
function target(w){
  const t=w.elapsed
  w.lockY=[.36,2.92+.64*Math.sin(1.43*t),1.48+1.57*Math.cos(1.18*t)][w.index]
  w.open=w.index!==2||t%3.8>1.32
  w.aligned=w.open&&Math.abs(w.aim-w.lockY)<[.59,.49,.43][w.index]
}
function peck(w,cmd){
  const a=w.lead,b=1-a
  for(const p of w.players){
    if(cmd[p.id].jump&&p.on&&w.acorn){p.hop=0;p.on=false;w.emit('jump',p)}
    if(!p.on){
      const u=Math.min(1,(p.hop+=dt)/.82)
      p.y=2.44+4.7*u*(1-u);p.on=u===1
    }
  }
  if(w.acorn){
    const nut=w.acorn
    nut.x=2.35-Math.max(0,w.elapsed-.34)*7.6
    for(const p of w.players)if(!nut.hit[p.id]&&Math.abs(p.x-nut.x)<.44){
      nut.hit[p.id]=true
      if(p.y<3.07){
        w.charge=0;notice(w,'橡果把缰绳碰松了，再拉一次！',p)
      }else w.emit('pad',p)
    }
    if(nut.x < -7.2)w.acorn=null
  }
  w.recoil=Math.max(0,w.recoil-dt)
  if(w.phase==='strike'){
    const u=w.elapsed
    w.reach=u<.29?smooth(u/.29):1-smooth(clamp((u-.42)/.61,0,1))
    if(u>=.29&&!w.contact){
      w.contact=true
      const hit=pt(2.36,w.aim)
      w.emit('back',hit)
      if(w.aligned){
        w.recoil=.65;w.strike++
        w.emit('bloom',hit)
        if(w.strike===3)star(w,hit)
      }else{
        w.falls++
        notice(w,w.open?'啄偏了，沿箭头调整鸟嘴！':'盖子挡住了，等它打开！',hit)
      }
    }
    if(u>1.18){
      if(w.aligned)star(w,pt(2.32,w.aim))
      wind(w)
    }
    return
  }
  w.aim=clamp(w.aim+cmd[b].d*3.18*dt,-.42,4.15)
  target(w)
  w.grips[a]=!!cmd[a].act
  const old=w.charge
  w.charge=clamp(old+(w.grips[a]?1:-1.6)*dt/[1.45,1.72,1.96][w.index],0,1)
  if(old<1&&w.charge===1)w.emit('pad',w.players[a])
  if(cmd[b].press){
    if(w.charge<1){
      notice(w,'等'+names[a]+'拉满缰绳再啄！',w.players[b]);return
    }
    w.phase='strike';w.elapsed=0;w.flash=0;w.contact=false;w.grips[b]=true
    w.emit('seed',w.players[b])
  }
}

// The second wheel turns in the opposite direction. Each passenger switches
// levels at the transfer point and rides back up to the far bank.
export function cabin(w,k,i){
  const angle=pi+side(i)*pi/6+w.angles[k]
  return pt(side(k)*3.56+2.86*Math.cos(angle),1.5+2.86*Math.sin(angle))
}
function leap(w,p,end,duration,height){
  p.start=pt(p.x,p.y);p.end=end;p.duration=duration;p.height=height
  p.time=0;p.on=false;p.ride=false;p.facing=1.29;p.vx=0
  w.emit('jump',p)
}
function airborne(p){
  const u=clamp((p.time+=dt)/p.duration,0,1)
  p.x=p.start.x+(p.end.x-p.start.x)*u
  p.y=p.start.y+(p.end.y-p.start.y)*u+p.height*4*u*(1-u)
  // Both arcs clear the carriage back. Keep the two riders in separate lanes.
  p.d=-(p.id?.58:1.78)*Math.sin(pi*u)
  if(u===1){p.on=true;p.d=0;return true}
  return false
}
function step(p,c,min,max){
  p.vx=towards(p.vx,c.x*4.6,dt*44)
  p.x=clamp(p.x+p.vx*dt,min,max)
  p.walk+=dt*Math.abs(p.vx)
  if(Math.abs(p.vx)>.05)p.facing=Math.sign(p.vx)*1.26
}
function enter(w,phase){
  w.phase=phase;w.elapsed=0;w.charge=0;w.grips.fill(false);w.flash=0
}
function wheels(w,cmd){
  const ps=w.players
  if(w.phase==='board'){
    for(const p of ps){
      const c=cmd[p.id]
      if(p.mode==='grass'){
        step(p,c,-10.5,-7.36)
        if(p.x<=-8.48||!(c.act||c.press))continue
        p.mode='boarding';leap(w,p,cabin(w,0,p.id),.84,1.32)
      }
      if(p.mode==='boarding'&&airborne(p)){
        p.mode='seat';p.ride=true;p.facing=.2;w.emit('pad',p)
      }
    }
    w.charge=ps.filter(p=>p.ride).length/2
    if(w.charge===1){star(w,ps[0]);enter(w,'first')}
  }else if(w.phase==='first'||w.phase==='second'){
    const k=Number(w.phase==='second')
    w.grips=cmd.map(c=>!!c.act)
    if(w.bell){
      const b=w.bell
      b.time+=dt
      b.ready=Math.abs(Math.cos(b.time*2.17))<.74
      if(cmd[b.id].jump){
        if(b.ready){
          w.bells++;w.bell=null;w.emit('bloom',ps[b.id]);w.flash=0
        }else notice(w,'铃铛变绿再跳！',ps[b.id])
      }
    }else if(w.grips.every(Boolean)){
      w.charge=clamp(w.charge+dt/4.6,0,1)
      if(w.bells===k&&w.charge>=.48){
        w.bell={id:1-k,time:0,ready:false};w.emit('checkpoint',ps[1-k])
      }
    }
    w.angles[k]=side(k)*pi*smooth(w.charge)
    for(const p of ps)Object.assign(p,cabin(w,k,p.id))
    if(w.charge===1){
      enter(w,k?'exit':'sync')
      w.emit('checkpoint',ps[1])
    }
  }else if(w.phase==='sync'){
    // The receiving wheel rocks past the dock. A missed beat costs no stars.
    w.angles[1]=.39*Math.cos(w.elapsed*1.56)
    w.green=Math.abs(w.angles[1])<.263
    for(const p of ps){
      const i=p.id
      if(cmd[i].jump){
        if(w.green){w.taps[i]=w.t;w.emit('pad',p)}
        else notice(w,'等箭头变绿再跳！',p)
      }
      w.lit[i]=w.green&&w.t-w.taps[i]<.95
    }
    if(w.lit.every(Boolean)){
      w.lit.fill(false)
      w.angles[1]=0
      for(const p of ps)leap(w,p,cabin(w,1,p.id),1.12,p.id?1.5:1.06)
      enter(w,'swap')
    }
  }else if(w.phase==='swap'){
    for(const p of ps)if(!p.on&&airborne(p)){p.ride=true;p.facing=.28}
    if(ps.every(p=>p.ride)){star(w,ps[0]);enter(w,'second')}
  }else if(w.phase==='exit'){
    for(const p of ps){
      const i=p.id,c=cmd[i]
      if(p.mode==='seat'&&c.jump){
        p.mode='jump';leap(w,p,w.landing[i],.89,1.68)
      }
      if(p.mode==='jump'&&airborne(p)){
        p.mode='land';w.emit('land',p)
      }
      if(p.mode!=='land')continue
      step(p,c,7.47,10.6)
      const on=Math.abs(p.x-w.pads[i].x)<.69&&(c.act||c.press)
      if(on&&!w.lit[i])w.emit('pad',p)
      w.lit[i]=!!on
    }
    w.charge=clamp(w.charge+dt*(w.lit.every(Boolean)?1.16:-.65),0,1)
    if(w.charge===1)star(w,ps[0])
  }
}

export function storyTick(w,cmd){
  w.t+=dt;w.elapsed+=dt;w.flash-=dt
  if(w.phase==='finish'){
    w.reach=Math.max(0,w.reach-dt*1.75)
    if(w.elapsed>2.55)w.win=true
    return
  }
  if(w.n===7)peck(w,cmd)
  else wheels(w,cmd)
}
export function storyHint(w){
  const a=names[w.lead],b=names[1-w.lead]
  if(w.phase==='finish')return w.n===7?'箱子怪投降了！里面藏着两张车票！':'爸爸，过了这片草地就到家啦！'
  if(w.flash>0)return w.notice
  if(w.n===7){
    if(w.phase==='strike')return !w.contact?'长嘴鸟，冲呀！':!w.aligned?'哎呀，差一点！':'啄中了！下一轮交换分工'
    if(w.acorn)return '箱子怪反击！橡果靠近时两人跳起来'
    if(w.charge<1)return (w.index?'换手！':'')+a+'按住互动拉缰绳，'+b+'上下瞄准'
    if(!w.open)return '缰绳拉满，等箱扣打开'
    if(w.aligned)return a+'别松手，'+b+'快按互动啄箱扣！'
    return b+'把鸟嘴往'+(w.lockY>w.aim?'上':'下')+'移，变绿按互动啄！'
  }
  const missing=w.players.find(p=>p.mode==='grass')
  if(w.bell)return names[w.bell.id]+(w.bell.ready?'现在按跳跃敲铃！':'等头顶的铃铛变绿，按跳跃！')
  switch(w.phase){
    case 'board':return missing?(w.charge?names[missing.id]:'两人')+'往右走到旗子旁，按互动上车':'坐稳啦！'
    case 'first':case 'second':return '两人一起按住互动，转动'+(w.phase==='first'?'左':'右')+'边的摩天轮'
    case 'sync':return !w.green?'看箭头！变绿时两人一起按跳跃换座':w.lit.includes(true)?names[w.lit.indexOf(false)]+'快跳！':'现在一起跳，交换上下位置！'
    case 'swap':return '换到另一边！'
    case 'exit':return w.players.some(p=>p.mode!=='land')?'按跳跃，沿箭头落到右边草地':'走到同色圆台，两人按住互动点亮终点'
  }
}
export function storyPilot(w,p){
  const c={x:0,d:0,act:false,press:false,jump:false},i=p.id
  if(w.n===7){
    if(w.phase!=='aim'||w.elapsed<.62)return c
    if(w.acorn&&p.on&&w.acorn.x>p.x&&w.acorn.x-p.x<2.87)c.jump=true
    if(i===w.lead)c.act=true
    else{
      c.d=clamp((w.lockY-w.aim)*3.8,-1,1)
      c.act=c.press=w.aligned&&w.charge===1&&w.elapsed>2.85
    }
  }else if(w.bell){
    c.jump=w.bell.id===i&&w.bell.ready
  }else if(w.phase==='board'){
    if(w.t>.5+i*.45){c.x=1;c.act=true}
  }else if(['first','second'].includes(w.phase))c.act=w.elapsed>.5
  else if(w.phase==='sync')c.jump=w.green&&w.elapsed>2.82+i*.2&&!w.lit[i]
  else if(w.phase==='exit'){
    if(p.mode==='seat')c.jump=w.elapsed>.64+i*.55
    if(p.mode==='land'){
      c.x=clamp((w.pads[i].x-p.x)*2.7,-1,1)
      c.act=true
    }
  }
  return c
}
