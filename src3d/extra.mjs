// Shared-camera chapters. Distances are in stage units, d increases into the screen.
import {dt,clamp,names} from './world.mjs'
const side=i=>i?1:-1
const point=(x,d,y=0)=>({x,d,y})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.d-b.d)
const near=(a,b)=>distance(a,b)<1.08
const approach=(x,to,step)=>x+clamp(to-x,-step,step)
const gates=[[-3.6,4.6],[3.4,1.6],[-2,5.1],[-4.3,1.4],[4,4.3],[-3.7,2.4],[3.5,5.3],[-1,1.2],[2.9,3.8]]
export function prepare(w){
  const floor={...point(0,0),r:6.6,depth:4,type:'bank',live:true}
  if(w.n!==4)w.floors.push(floor)
  w.stars=[0,1,2].map(()=>({hit:false}))
  w.players=[0,1].map(id=>({...point(side(id)*1.45,-2),id,vx:0,vy:0,vd:0,walk:0,facing:0,
    inv:0,on:floor,extra:1,stun:0}))
  Object.assign(w,{gate:0,flight:point(0,0,2.8),notice:'',flash:0,rest:0})
  if(w.n===6){
    w.launch=[-10,-10]
    w.lift={...point(0,0),r:1.35,live:true,type:'lift'}
    w.floors.unshift(w.lift)
  }
  round(w)
  return w
}
function round(w){
  const j=w.index,s=side(j%2)
  Object.assign(w,{lead:j%2,charge:0,timer:0,elapsed:0,
    wave:-1,untilWave:1.5,shot:null,grips:[false,false],pads:[],notice:'',flash:0,pulling:[],open:0})
  if(w.n===3)startHive(w)
  if(w.n===4)nextGate(w)
  if(w.n===5){
    w.pads=[0,1].map(i=>point(side(i)*2,j===0?.8:side(i)*1.9*(j===2?-1:1)))
    w.anchors=[0,1].map(i=>point(side(i)*5.35,w.pads[i].d))
  }
  if(w.n===6){
    w.kiteX=0;w.lift.x=-s*2.6;w.lift.d=.2;w.lift.y=0;w.lift.live=j!==2
    w.pads=[0,1].map(i=>point(side(i)*(j===2?4:4.5),j===2?2:i===w.lead?-1.7:.2,j!==2&&i!==w.lead?3:0))
    if(j!==2)w.pads[1-w.lead].x=w.lift.x
    for(const p of w.players)if(p.on===w.lift)p.on=null
  }
}
function nextGate(w){
  const [x,y]=gates[w.gate]
  w.hoop=point(x,0,y)
  w.flaps=[-9,-9];w.burstTime=0
  w.timer=w.limit=[3.6,3.05,2.65][w.index]
  w.radius=[1.65,1.38,1.16][w.index]
}
function feedback(w,msg,p,type='miss'){
  w.notice=msg;w.flash=1.15;w.emit(type,p)
}
function award(w,p){
  w.stars[w.index].hit=true;w.rest=w.index===2?2.4:1.45
  w.emit('star',p);w.wave=-1;w.flash=0
  if(w.index===2)w.emit('win',p)
}
function walk(w,p,c){
  p.stun=Math.max(0,p.stun-dt);p.inv=Math.max(0,p.inv-dt)
  const v=p.stun?0:6/Math.max(1,Math.hypot(c.x,c.d))
  p.vx=approach(p.vx,v*c.x,dt*48);p.vd=approach(p.vd,v*c.d,dt*48)
  const speed=Math.hypot(p.vx,p.vd)
  if(speed>.2)p.facing=Math.atan2(p.vx,-p.vd)
  p.walk+=speed*dt
  p.x=clamp(p.x+p.vx*dt,-6.1,6.1);p.d=clamp(p.d+p.vd*dt,-3.55,3.55)
  if(c.jump&&!p.stun&&(p.on||p.extra)){
    if(!p.on)p.extra--
    w.emit(p.on?'jump':'double',p)
    p.on=null;p.vy=8.1
  }
  const h=p.y
  p.y+=(p.vy-=23*dt)*dt
  if(p.on===w.lift&&w.lift?.live&&distance(p,w.lift)<=1.38)p.y=w.lift.y
  p.on=null
  for(const f of w.floors){
    if(!f.live||f===w.lift&&distance(p,f)>1.38)continue
    if(p.vy<=0&&p.y<=f.y+.001&&h>=f.y-.03){
      if(p.vy<-3)w.emit('land',p)
      p.on=f;p.extra=1;p.vy=0;p.y=f.y;break
    }
  }
}
// Jump over the travelling pulse. It only cancels the affected player's current task.
function hit(w,p){
  p.inv=1.25;p.stun=.54;w.falls++
  if(w.n===3)w.hp=Math.max(0,w.hp-1)
  w.grips[p.id]=false
}
function pulse(w){
  if(w.wave<0){
    if((w.untilWave-=dt)<=0){w.wave=0;w.emit('back',point(0,4))}
    return
  }
  w.wave+=dt*(4.5+w.index*.85)
  for(const p of w.players){
    if(w.n===3&&w.cleared&&p.y>.55&&Math.abs(distance(p,point(0,4))-w.wave)<.06){
      w.cleared[p.id]=true
      if(w.cleared.every(Boolean)){
        w.cleared=null;w.cool=[0,0]
        feedback(w,'两人都跳过了！护盾和闪现已恢复',p,'recharge')
      }
    }
    if(!safe(w,p)&&p.y<.46&&Math.abs(distance(p,point(0,4))-w.wave)<.26){
      hit(w,p)
      feedback(w,'跳过红色波纹！',p)
    }
  }
  if(w.wave>10){
    w.wave=-1;w.untilWave=2.55-w.index*.41
  }
}
// Each bell/flower carries one charge. Firing from anywhere is intentional:
// the second player can dodge with a stored charge while the first marks the queen.
const stations=[
  [[-4.4,1.5],[4.4,-1.6]], [[-2,-2.4],[2.5,2]],
  [[3.9,1.6],[-4.4,-2]], [[-1.1,-2.1],[1.1,1.4]],
  [[-4,1.35],[4,1.35]], [[3.9,-2.35],[-3.9,-2.35]], [[-2.8,1.9],[2.8,1.9]]
]
function seedFlowers(w){
  w.lead=[0,1,w.pairs%2][w.index]
  w.pads=stations[2*w.index+w.pairs].map(([x,d])=>point(x,d))
  w.loaded=[false,false];w.energy=[0,0]
  w.mark=0
}
function startHive(w){
  Object.assign(w,{pairs:0,required:w.index===2?3:2,hp:6,reset:0,active:false,
    cool:[0,0],guard:0,dash:0,drops:[],swarm:null,attack:0,nextAttack:1.5,impact:0})
  for(const p of w.players)Object.assign(p,{x:side(p.id)*1.45,d:-2,y:0,on:w.floors[0],vx:0,vd:0,vy:0,inv:0,stun:0,facing:0})
  seedFlowers(w)
}
function hiveHazards(w){
  // Stagger the previews so every attack can be avoided on its own.
  const pattern=[['wave'],['swarm','rain','wave'],['rain','swarm','wave','swarm']][w.index]
  if((w.nextAttack-=dt)<=0){
    const kind=pattern[w.attack%pattern.length]
    const fromLeft=w.index===2?w.attack%4===1:Math.floor(w.attack/pattern.length)%2===0
    w.attack++
    w.nextAttack=[4.1,3.55,2.85][w.index]
    if(kind==='wave'){w.wave=0;w.cleared=[false,false];w.emit('back',point(0,4))}
    if(kind==='rain')w.drops=w.players.map(p=>({...point(p.x,p.d),time:1.34}))
    if(kind==='swarm'){
      const dir=fromLeft?1:-1
      w.swarm={dir,x:-7.5*dir,d:w.players[dir===1?0:1].d,warning:1.26}
    }
  }
  if(w.wave>=0)pulse(w)
  for(const drop of w.drops){
    if((drop.time-=dt)>0)continue
    w.emit('back',drop)
    for(const p of w.players)if(!safe(w,p)&&distance(p,drop)<1.42&&p.y<.6){
      hit(w,p);feedback(w,'被蜂蜜粘住了！跑出紫圈或跳起',p)
    }
  }
  w.drops=w.drops.filter(drop=>drop.time>0)
  const s=w.swarm
  if(s&&(s.warning-=dt)<=0){
    s.x+=s.dir*dt*(8+w.index)
    for(const p of w.players)if(!safe(w,p)&&Math.abs(p.d-s.d)<1.04&&Math.abs(p.x-s.x)<.78&&p.y<.83){
      hit(w,p);feedback(w,'蜂群冲过来时跳起，或跑出蓝带',p)
    }
    if(Math.abs(s.x)>7.5)w.swarm=null
  }
}
function clearHazards(w){
  w.wave=-1;w.swarm=null;w.drops=[];w.grips.fill(false)
}
function resolveCast(w){
  const id=w.shot.id
  w.shot=null
  const target=point(0,3.6,2)
  if(id===w.lead){
    w.mark=5-w.index*.6
    w.emit('pad',target)
    return
  }
  w.pairs++;w.mark=0;w.impact=.52
  w.hp=Math.min(6,w.hp+1)
  w.emit('bloom',target)
  if(w.pairs===w.required){
    w.open=10;w.flash=0
    // Allow time to read the new formation before the next attack.
    clearHazards(w);w.nextAttack=1.4
  }else{
    seedFlowers(w)
    w.notice='连击成功！去下一对花盘';w.flash=.83
  }
}
export function aligned(w){
  const [a,b]=w.players
  if(w.index===1)return a.x < -2&&b.x > 2
  if(w.index===2)return distance(a,b)<3.5
  return true
}
function skills(w,cmd){
  w.guard=Math.max(0,w.guard-dt)
  w.dash=Math.max(0,w.dash-dt)
  const [a,b]=w.players
  for(let i=0;i<2;i++)w.cool[i]=Math.max(0,w.cool[i]-dt)
  if(cmd[0].skill&&!w.cool[0]&&!a.stun){
    w.guard=2;w.cool[0]=8;w.emit('guard',a)
  }
  if(cmd[1].skill&&!w.cool[1]&&!b.stun){
    const {x,d}=cmd[1],len=Math.hypot(x,d)
    w.dx=len?x/len:Math.sin(b.facing)
    w.dd=len?d/len:-Math.cos(b.facing)
    w.dash=.24;w.cool[1]=2.4;w.emit('dash',b)
  }
  if(w.dash>0){
    b.x=clamp(b.x+w.dx*dt*10,-6.1,6.1)
    b.d=clamp(b.d+w.dd*dt*10,-3.55,3.55)
  }
}
function safe(w,p){
  return p.inv>0||(w.guard>0&&distance(p,w.players[0])<=2.5)||(p.id===1&&w.dash>0)
}
function hive(w,cmd){
  if(!w.active){
    if(!cmd.some(c=>c.act||c.press||c.skill||c.x||c.d||c.jump))return
    w.active=true
  }
  w.impact=Math.max(0,w.impact-dt)
  skills(w,cmd)
  hiveHazards(w)
  if(!w.hp){
    clearHazards(w);w.reset=2;w.shot=null;w.mark=w.open=w.charge=0
    return
  }
  if(w.open>0){
    w.open=Math.max(0,w.open-dt)
    w.grips=cmd.map((c,i)=>!!c.act&&!w.players[i].stun)
    for(const p of w.players)if(w.grips[p.id])p.facing=Math.atan2(-p.x,p.d-4)
    const charging=aligned(w)&&w.grips.every(Boolean)
    w.charge=clamp(w.charge+dt*(charging?1:-.36)/(2.45+w.index*.4),0,1)
    if(w.charge>=1){
      clearHazards(w);w.emit('unlock',point(0,4,2));award(w,point(0,4,3))
    }else if(!w.open){
      w.pairs--;w.charge=0;w.grips.fill(false);seedFlowers(w)
      feedback(w,'护盾恢复一层，再配合一次！',point(0,4,2))
    }
    return
  }
  for(const p of w.players){
    const i=p.id
    if(w.loaded[i]||w.shot?.id===i||w.mark&&i===w.lead)continue
    const collecting=!p.stun&&near(p,w.pads[i])&&p.y<.9
    w.energy[i]=clamp(w.energy[i]+(collecting?1.35:-.25)*dt,0,1)
    if(w.energy[i]===1){
      w.loaded[i]=true;w.emit('corn',p)
    }
  }
  if(w.shot){
    const p=w.players[w.shot.id]
    p.facing=Math.atan2(-p.x,p.d-4)
    if((w.shot.t+=dt)>=.58)resolveCast(w)
    return
  }
  if(w.mark>0){
    w.mark=Math.max(0,w.mark-dt)
    if(!w.mark)feedback(w,'印记消失，起手方再充一次能！',point(0,4,2))
  }
  const i=w.mark>0?1-w.lead:w.lead,p=w.players[i]
  if(!p.stun&&w.loaded[i]&&(cmd[i].act||cmd[i].press)){
    w.loaded[i]=false;w.energy[i]=0
    w.shot={id:i,x:p.x+side(i)*.73,d:p.d,y:p.y+1.35,t:0}
    p.facing=Math.atan2(-p.x,p.d-4);w.emit(i?'petal':'seed',p)
  }
}
function hiveGuide(w){
  if(w.reset)return '一起再试一次！从本轮重新开始'
  if(w.flash>0)return w.notice
  if(w.open){
    const form=['破盾了','大麦到左翼，小满到右翼','两人靠近'][w.index]
    return (aligned(w)?'一起按住施法，跳跃也别松手':form)+' · '+Math.ceil(w.open)+' 秒'
  }
  const i=w.mark?1-w.lead:w.lead
  if(w.shot)return w.shot.id?'花杖 · 绽放！':'金果铃 · 星种！'
  if(!w.active)return '站上同色花盘充能，'+names[w.lead]+'先施法，'+names[1-w.lead]+'接招'
  if(w.drops.length)return '蜂蜜雨！跑出紫圈或跳起'
  if(w.swarm)return '蜂群突袭！离开蓝带或跳过蜂群'
  if(w.wave>=0&&w.wave<8)return '跳过红色波纹，可以空中施法'
  return names[i]+(w.loaded[i]?'按住施法':near(w.players[i],w.pads[i])?'充能中，按住施法':'去踩'+(i?'红':'黄')+'花盘')+(w.mark?' · 接招还剩 '+Math.ceil(w.mark)+' 秒':' · '+names[1-i]+'接招')
}
function fly(w,cmd){
  const f=w.flight,i=w.lead
  const [x,y]=gates[w.gate]
  w.hoop.x=x+w.index*.45*Math.sin(w.elapsed*2.1)
  w.hoop.y=y+w.index*.29*Math.sin(w.elapsed*2.85)
  for(let k=0;k<2;k++)if(cmd[k].jump)w.flaps[k]=w.t
  if(w.flaps.every(t=>w.t-t<.7)&&w.aligned&&w.timer>0){
    w.burstTime=.45;w.flaps.fill(-9)
    w.emit('dash',f)
  }
  w.burstTime=Math.max(0,w.burstTime-dt)
  f.vx=approach(f.vx||0,cmd[i].x*5.9,25*dt)
  f.vy=approach(f.vy||0,cmd[1-i].d*4.3,24*dt)
  f.wind=w.index*Math.sin(w.elapsed*1.86)*.87
  f.x=clamp(f.x+dt*(f.vx+f.wind),-5.6,5.6)
  f.y=clamp(f.y+dt*f.vy,.55,5.95)
  for(const p of w.players){
    p.x=f.x+side(p.id)*.55;p.y=f.y+1.17;p.d=0;p.facing=0
  }
  w.timer-=dt*(w.burstTime?4:1)
  w.aligned=Math.hypot(f.x-w.hoop.x,f.y-w.hoop.y)<=w.radius
  if(w.timer>0)return
  if(!w.aligned){
    feedback(w,'错过了！再飞一次',f)
    w.falls++;nextGate(w);return
  }
  w.gate++
  if(w.gate%3===0)award(w,f)
  else {feedback(w,'穿过风环！',f,'checkpoint');nextGate(w)}
}
function tug(w,cmd){
  pulse(w)
  for(const p of w.players){
    const i=p.id
    if(!cmd[i].act||p.stun)w.grips[i]=false
    else if(!w.grips[i]&&near(p,w.pads[i])){w.grips[i]=true;w.emit('pad',p)}
  }
  for(const p of w.players){
    const i=p.id
    w.anchors[i].d=w.index===0?.8:w.index===1?-w.pads[i].d:side(i)*2.1*Math.sin(w.elapsed*1.08)
  }
  w.pulling=w.players.map(p=>w.grips[p.id]&&distance(p,w.anchors[p.id])<1.3)
  const tight=w.pulling.every(Boolean)
  w.charge=clamp(w.charge+(tight?1:-.64)*dt/(1.3+w.index*.45),0,1)
  if(w.charge>=1)award(w,point(0,4,3))
}
function roof(w,cmd){
  const i=w.lead,a=w.players[i],b=w.players[1-i],f=w.lift
  for(const p of w.players){
    const k=p.id
    const atControl=w.index<2&&k!==i ? p.on===f&&f.y>=2.94 : p.on&&near(p,w.pads[k])
    const hold=!!atControl&&(cmd[k].act||cmd[k].press)
    if(hold&&!w.grips[k])w.emit('pad',p)
    w.grips[k]=hold
  }
  if(w.index===2){
    if(w.charge<1){
      const tug=Number(w.grips[1])-Number(w.grips[0])
      w.kiteX=clamp(w.kiteX+dt*(tug*3.65+1.68*Math.cos(w.elapsed*1.24)),-2.85,2.85)
      const steady=Math.abs(w.kiteX)<1.02
      w.charge=clamp(w.charge+dt*(w.grips.every(Boolean)&&steady?.38:-.055),0,1)
      if(w.charge===1)w.emit('unlock',point(0,4,4))
    }else{
      for(const p of w.players)if(cmd[p.id].jump&&near(p,w.pads[p.id])&&p.vy>0)w.launch[p.id]=w.t
      if(w.launch.every(t=>w.t-t<.8))award(w,point(0,4,4))
    }
    return
  }
  // Weight interlock keeps the lift reachable when the other player gets there first.
  const up=w.grips[i]&&b.on===f
  f.y=approach(f.y,up?3:0,dt*(up?1.42:2.3))
  for(const p of w.players)if(p.on===f)p.y=f.y
  w.charge=f.y/3
  if(w.grips[1-i])award(w,b)
}
export function advance(w,cmd){
  w.t+=dt
  if(w.rest>0){
    if(w.n!==4)for(const p of w.players){
      walk(w,p,{x:0,d:0})
      if(w.index===2){p.facing=-side(p.id)*.25;p.cheer=true}
    }
    w.rest-=dt
    if(w.rest<=0){
      if(w.index===2)w.win=true
      else {w.index++;round(w)}
    }
    return
  }
  if(w.n===3&&w.reset>0){
    if((w.reset-=dt)<=0)round(w)
    return
  }
  w.elapsed+=dt;w.flash-=dt
  if(w.n===4)return fly(w,cmd)
  for(const p of w.players)walk(w,p,cmd[p.id])
  if(w.n===3)hive(w,cmd)
  if(w.n===5)tug(w,cmd)
  if(w.n===6)roof(w,cmd)
}
export function guide(w){
  const i=w.lead,a=names[i],b=names[1-i]
  if(w.rest>0||w.win)return w.index===2?['蜂后让路啦！','甩掉方脸怪了！','看，它终于笑了！','爸爸，我们把星星送回天上啦！'][w.n-3]:
    ['合击成功！下一轮换人起手','飞得漂亮！交换方向','解开了！去找下一对线扣','灯亮啦！'+(w.index?'一起放飞风筝':'交换分工')][w.n-3]
  if(w.n===3)return hiveGuide(w)
  if(w.flash>0)return w.notice
  if(w.n===4)return w.burstTime?'双翼加速！':a+'管左右 · '+b+'管升降 · '+(w.aligned?'一起跳加速穿环':'鸟胸对准金环')
  if(w.n===5){
    if(w.pulling?.every(Boolean))return '拉紧别松手！跳过红色波纹'
    const missing=w.grips.indexOf(false)
    return missing<0?'别松手！拉到两侧的同色光圈里':(w.grips.some(Boolean)?names[missing]:'两人')+'到同色圈按住互动，再向两边拉'
  }
  if(w.index===2){
    if(w.charge===1)return '松开互动，在同色圈一起跳，放飞风筝！'
    if(Math.abs(w.kiteX)>=1.02)return names[+(w.kiteX<0)]+'单独拉线，另一人松开，让风筝回到绿圈'
    return '风筝在圈内，两人站上同色圆台按住互动！'
  }
  return w.charge>.97?b+'在高处按互动点灯':a+'在色圈按住互动 · '+b+'站上升降台'
}
export function autopilot(w,p){
  const c={x:0,d:0,act:true,press:false,jump:false},i=p.id
  if(w.n===4){
    c.jump=w.aligned&&w.timer<1.12&&!w.burstTime&&w.flaps[i]<0
    if(i===w.lead)c.x=clamp((w.hoop.x-w.flight.x)*1.4,-1,1)
    else c.d=clamp((w.hoop.y-w.flight.y)*1.6,-1,1)
    return c
  }
  let to=w.pads[i]
  if(w.n===3){
    if(!i&&w.index===2&&w.open&&w.charge>.3)c.skill=true
    if(i&&w.index===1&&!w.open&&!w.loaded[i]&&distance(p,to)>5)c.skill=true
    if(w.open)to=point(side(i)*(w.index===2?1:4),-1.8)
    const s=w.swarm
    if(s&&s.warning<=0&&Math.abs(p.d-s.d)<1.45&&Math.abs(p.x-s.x)<3&&p.on)c.jump=true
  }
  if(w.n===5&&w.grips[i])to=w.anchors[i]
  if(w.n===6&&w.index===2&&Math.abs(w.kiteX)>.77)c.act=i===+(w.kiteX<0)
  const len=distance(p,to)
  if(len>.09){c.x=(to.x-p.x)/Math.max(len,.55);c.d=(to.d-p.d)/Math.max(len,.55)}
  if(w.wave>=0&&p.on&&distance(p,point(0,4))-w.wave<1.95&&distance(p,point(0,4))>w.wave)c.jump=true
  if(w.drops?.some(f=>f.time<.35&&near(p,f))&&p.on)c.jump=true
  if(w.n===6&&w.index===2&&w.charge===1&&p.on)c.jump=true
  return c
}
