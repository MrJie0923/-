import {dt,clamp,inside,names} from './world.mjs'
export const zones=['风车岛','八音花园','观星台','风铃广场']
export const islands=[[-13,0,4.9],[13,0,4.9],[0,13,5.1],[0,0,6]]
export const song=[0,3,1,2,0,2]
const pt=(x,d,y=0)=>({x,d,y})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.d-b.d)
const near=(p,a,r=1.08)=>distance(p,a)<r&&p.on
const side=i=>i?1:-1
export function startIsles(w){
  w.isles=true;w.dusk=0
  w.stars=[0,1,2].map(()=>({hit:false}))
  w.islands=islands.map(([x,d,r],id)=>({...pt(x,d),r,id,live:true,type:'island'}))
  const bridge=(x,d,r,depth)=>({...pt(x,d),r,depth,type:'bank',live:true})
  w.floors.push(...w.islands,bridge(-6.95,0,2.55,1.51),bridge(6.95,0,2.55,1.51),bridge(0,6.95,1.51,2.55))
  w.players=[0,1].map(id=>({...pt(side(id)*1.28,-2.65),id,facing:-side(id)*.25,on:w.islands[3],safe:w.islands[3],
    vx:0,vy:0,vd:0,walk:0,inv:0,dash:0,cool:0,air:1,boost:false,pose:'',beat:0}))
  w.drums=[pt(-14.82,0),pt(-11.18,0)]
  w.notes=[pt(11.46,-1.48),pt(11.46,1.48),pt(14.54,-1.48),pt(14.54,1.48)]
  w.scopes=[pt(-1.94,12.1),pt(1.94,12.1)]
  w.finalPads=[pt(-1.84,0),pt(1.84,0)]
  w.wisps=[[-3.7,-3.6],[3.7,-3.6],[-15.9,-2.5],[15.9,-2.5],[-3.35,15.6],[3.35,15.6]].map(([x,d])=>({...pt(x,d,2.3),hit:false}))
  Object.assign(w,{step:0,chime:0,melody:0,beat:0,charge:0,flash:0,by:3,scope:pt(0,0),locks:0,
    targets:[pt(1.65,1.12),pt(-1.67,-.67),pt(.52,.76)],grips:[false,false],fanfare:0,respawn:0})
  return w
}
function say(w,s,time=1.45){w.notice=s;w.flash=time}
function award(w,k,p){
  w.stars[k].hit=true;w.emit('star',p)
  w.index=w.stars.filter(s=>s.hit).length
  say(w,zones[k]+'的风铃响了！'+(w.index===3?'一起回广场放烟花':'去下一座岛吧'))
}
function move(w,p,c){
  p.fromBounce=p.boost
  p.landed=false;p.pose='';p.inv=Math.max(0,p.inv-dt)
  p.cool=Math.max(0,p.cool-dt);p.beat=Math.max(0,p.beat-dt)
  const aimed=w.grips[p.id]&&!w.stars[2].hit&&c.act
  const len=Math.hypot(c.x,c.d),speed=6.45/Math.max(1,len)
  if(!aimed&&len>.13)p.facing=Math.atan2(c.x,-c.d)
  if(!aimed&&c.skill&&p.cool===0){
    p.dash=.235;p.cool=1.32;w.emit('dash',p)
    p.vx=Math.sin(p.facing)*12.6;p.vd=-Math.cos(p.facing)*12.6
  }
  if(p.dash>0)p.dash=Math.max(0,p.dash-dt)
  else{
    p.vx+=clamp((aimed?0:c.x*speed)-p.vx,-52*dt,52*dt)
    p.vd+=clamp((aimed?0:c.d*speed)-p.vd,-52*dt,52*dt)
  }
  if(c.jump&&!aimed&&(p.on||p.air>0)&&!p.boost){
    if(!p.on)p.air--
    p.vy=p.on?8.6:7.65
    w.emit(p.on?'jump':'double',p);p.on=null
  }
  p.x+=p.vx*dt;p.d+=p.vd*dt
  // Low rope rails catch a runner but let a deliberate jump clear them.
  if(p.y<.62&&p.on?.type==='bank'){
    const f=p.on
    if(f.d&&Math.abs(p.x)>1.29){p.x=clamp(p.x,-1.29,1.29);p.vx=0}
    if(f.x&&Math.abs(p.d)>1.29){p.d=clamp(p.d,-1.29,1.29);p.vd=0}
  }
  // Keep the actors in front of the instruments and the star chart.
  if(Math.abs(p.x)<3.18&&p.d>15.8){p.d=15.8;p.vd=0}
  if(Math.abs(p.x-13)<2.94&&p.d>3.16){p.d=3.16;p.vd=0}
  if(Math.abs(p.x+13)<1.68&&p.d>3.29){p.d=3.29;p.vd=0}
  if(p.y<1.46)for(const x of [-3.21,3.21]){
    const dx=p.x-x,dd=p.d-13.34,r=Math.hypot(dx,dd)
    if(r<.68){p.x=x+(r?dx/r:1)*.68;p.d=13.34+(r?dd/r:0)*.68}
  }
  const old=p.y,floor=p.on
  p.y+=(p.vy-=22*dt)*dt;p.on=null
  if(p.vy<=0&&old>=-.001&&p.y<=0){
    const f=w.floors.find(f=>inside(p,f,.025))
    if(f){
      if(!floor&&p.vy< -3){p.landed=true;w.emit('land',p)}
      p.on=f;p.y=p.vy=0;p.air=1;p.boost=false
      if(f.type==='island'&&distance(f,p)<f.r-.78)p.safe=f
    }
  }
  if(p.on)p.walk+=dt*Math.hypot(p.vx,p.vd)
  if(p.y< -3.8){
    const f=p.safe
    Object.assign(p,{x:f.x+side(p.id)*.88,y:0,d:f.d-.47,on:f,vx:0,vd:0,vy:0,dash:0,inv:.85,boost:false,air:1})
    w.falls++;w.emit('back',p)
  }
  for(const s of w.wisps)if(!s.hit&&distance(p,s)<.98&&Math.abs(p.y+.86-s.y)<.94){
    s.hit=true;s.owner=p.id;w.emit('corn',p);say(w,'拾到萤火 · '+w.wisps.filter(a=>a.hit).length+' / 6',.9)
  }
}
function drums(w,cmd){
  const i=w.chime,j=1-i,[a,b]=[w.players[i],w.players[j]]
  if(a.landed&&!a.fromBounce&&near(a,w.drums[i])){
    if(near(b,w.drums[j])){
      b.vy=14.5;b.on=null;b.air=0;b.boost=true;a.beat=.38;w.emit('double',b);w.flash=0
    }else say(w,names[j]+'先站上自己的鼓面')
  }
  if(b.boost&&b.y>3.52&&distance(b,w.drums[j])<1.52){
    b.pose='reach'
    if(cmd[j].act||cmd[j].press){
      w.emit('pad',b);w.chime++
      if(w.chime===2)award(w,0,b)
      else say(w,'第一声！落地后交换分工')
    }
  }
}
function music(w,cmd){
  const k=song[w.melody],i=k>>1,p=w.players[i]
  if(!near(p,w.notes[k]))return
  p.pose='drum'
  if(cmd[i].press||p.landed){
    p.beat=.42;w.beat=.42;w.flash=0;w.emit('note'+k,p)
    if(++w.melody===song.length)award(w,1,p)
  }
}
function stars(w,cmd){
  w.grips=w.players.map((p,i)=>!!(near(p,w.scopes[i])&&cmd[i].act))
  for(const p of w.players)if(w.grips[p.id]){
    p.pose='scope';p.facing=Math.PI
  }
  const s=w.scope,t=w.targets[w.locks]
  if(w.grips[0])s.x=clamp(s.x+cmd[0].x*dt*2.55,-2.26,2.26)
  if(w.grips[1])s.d=clamp(s.d+cmd[1].d*dt*2.25,-1.15,1.27)
  w.charge=clamp(w.charge+(w.grips.every(Boolean)&&distance(s,t)<.4?1.28:-1.87)*dt,0,1)
  if(w.charge>=1){
    w.charge=0;w.emit('pad',pt(t.x,16.3,2.65+t.d))
    if(++w.locks===3){w.grips.fill(false);award(w,2,w.islands[2])}
  }
}
export function islesTick(w,cmd){
  if(w.win)return
  w.t+=dt;w.flash-=dt;w.beat-=dt
  const dusk=w.fanfare?1:[0,.14,.31,.58][w.index]
  w.dusk=Math.min(dusk,w.dusk+dt*(w.fanfare?.58:.13))
  if(w.fanfare){
    w.fanfare+=dt
    if(w.fanfare>w.nextSpark){
      const k=w.nextSpark
      w.emit('bloom',pt(Math.cos(7*k)*3.7,2.35,2.35+Math.sin(4*k)))
      w.nextSpark+=.57
    }
    if(w.fanfare>4.2)w.win=true
    return
  }
  for(const p of w.players)move(w,p,cmd[p.id])
  if(!w.stars[0].hit)drums(w,cmd)
  if(!w.stars[1].hit)music(w,cmd)
  if(!w.stars[2].hit)stars(w,cmd)
  w.by=w.islands.findIndex(f=>w.players.some(p=>distance(f,p)<f.r+.46)&&!w.stars[f.id]?.hit)
  if(w.index===3){
    const ready=w.players.map((p,i)=>!!(near(p,w.finalPads[i])&&cmd[i].act))
    w.players.forEach((p,i)=>{if(ready[i]){p.pose='reach';p.facing=-side(i)*.45}})
    w.finish=clamp(w.finish+dt*(ready.every(Boolean)?.84:-1.2),0,1)
    if(w.finish===1){
      w.fanfare=dt;w.nextSpark=.3;w.emit('win',pt(0,0,2))
      for(const p of w.players){p.cheer=true;p.pose='';p.facing=-side(p.id)*.36;p.vx=p.vd=0}
    }
  }
}
export function islesHint(w){
  if(w.fanfare)return w.fanfare<1.25?'听，三座岛的风铃一起响了！':'抬头看！是我们的烟花！'
  if(w.flash>0)return w.notice
  if(w.index===3)return w.finish>0?'一起按住互动 · 烟花蓄力 '+Math.round(w.finish*100)+'%':'回到中央广场，踩同色圆台一起按住互动放烟花'
  if(w.by===0){
    const i=w.chime
    return w.players[1-i].boost?names[1-i]+'在空中按住互动摘铃！':'各站同色鼓，'+names[i]+'跳起落鼓，弹飞'+names[1-i]
  }
  if(w.by===1)return names[song[w.melody]>>1]+'到发光花朵上按互动或跳落 · '+w.melody+' / 6'
  if(w.by===2)return w.grips.every(Boolean)?'大麦管左右，小满管上下，对准星星 · '+w.locks+' / 3':'站上同色观星台，按住互动，再用方向键瞄准'
  return w.index?'沿木桥去地图上还没打勾的岛':'沿木桥任选一座岛 · 跳起来收集萤火'
}
// Keep the demo on the same input path as two players. Route via the hub when
// changing spokes so the pilot never cuts across open water.
export function islesPilot(w,p){
  const i=p.id,c={x:0,d:0},k=w.stars.findIndex(s=>!s.hit)
  if(w.t<1.5||w.fanfare)return c
  const steer=to=>{
    const x=to.x-p.x-p.vx*.058,d=to.d-p.d-p.vd*.058
    const m=Math.max(.42,Math.hypot(x,d))
    return {...c,x:x/m,d:d/m}
  }
  // Pick up the first two fireflies on the way out of the plaza.
  if(w.t<3.5&&!w.wisps[i].hit&&w.index===0){
    const f=w.wisps[i]
    return {...steer(f),jump:!!p.on&&distance(p,f)<1.76}
  }
  if(k<0){
    if(p.d>4.4)return steer(pt(side(i)*.64,1))
    return {...steer(w.finalPads[i]),act:true}
  }
  if(k===0||k===1){
    if(Math.abs(p.d)>1.08&&Math.abs(p.x)<9)return steer(pt(side(i)*1.15,0))
    if(Math.abs(p.x-w.islands[k].x)>3.8)return steer(w.islands[k])
    if(k===0){
      if(p.boost)return {...c,act:true}
      const go=w.players.every((a,j)=>near(a,w.drums[j],.46))
      return {...steer(w.drums[i]),jump:!!(go&&w.chime===i)}
    }
    const note=song[w.melody],to=w.notes[note>>1===i?note:i*2+1-(note%2)]
    return {...steer(to),press:!!(i===note>>1&&near(p,to,.44)&&w.beat<=0)}
  }
  if(p.x>9&&Math.abs(p.d)>.83)return steer(pt(12,0))
  if(Math.abs(p.x)>1&&p.d<4)return steer(pt(0,0))
  if(p.d<9.7)return steer(pt(side(i)*.64,11))
  if(!near(p,w.scopes[i],.56)&&!w.grips[i])return steer(w.scopes[i])
  const to=w.targets[w.locks]
  return {...c,act:true,x:i?0:clamp((to.x-w.scope.x)*3,-1,1),d:i?clamp((to.d-w.scope.d)*3,-1,1):0}
}
