import {startIsles,islesHint,islesTick,islesPilot} from './isles.mjs'
import {prepare,advance,autopilot,guide} from './extra.mjs'
import {openPage,storyTick,storyHint,storyPilot} from './story.mjs'
export const titles=['蘑菇树屋','长嘴鸟的晚餐','月光转盘','蜂后的擂台','云海双骑','方脸怪的线扣','笑脸屋的风筝','长嘴鸟啄箱怪','草地摩天轮']
export const names=['大麦','小满']
export const colors=['#ffce47','#ff6861']
export const dt=1/120, TAU=Math.PI*2
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const dist=(p,f)=>Math.hypot(p.x-f.x,p.d-f.d)
const empty={x:0,d:0}
export function create(n,emit=()=>{}){
  const w={n,t:0,index:0,emit,players:[],stars:[],rounds:[],floors:[],win:false,finish:0,falls:0}
  if(n===9)return startIsles(w)
  if(n>=7)return openPage(w)
  if(n>=3)return prepare(w)
  function floor(x,d,y,r,type,depth=r){
    const f={x,d,y,r,depth,type,home:x,live:true,alpha:1,offset:0}
    w.floors.push(f)
    return f
  }
  const bank=i=>floor(0,26*i,0,5.05,'bank',3.25)
  let from=bank(0)
  for(let j=0;j<3;j++){
    const start=26*j,end=bank(j+1)
    const q={j,start,from,end,leader:j%2,paths:[[],[]],pads:[],loaded:[false,false],stamps:[-99,-99],done:false,time:0,flash:0}
    w.rounds.push(q)
    const pad=(f,id,x=f.x,d=f.d)=>q.pads.push({f,id,x,d})
    function step(i,x,d,y,r,motion=0,type=['cap','bale','gear'][n]){
      const f=floor(x,start+d,y,r,type)
      f.motion=motion
      f.phase=j+d*.6+i
      f.path=i
      f.round=j
      q.paths[i].push(f)
      return f
    }
    if(n===0){
      const sign=j===1?-1:1
      const route=[
        [[-1.8,.35],[.5,.85],[2.6,1.25],[.6,.8],[-1.4,.45]],
        [[-2.4,.65],[.4,1.2],[2,.55],[-.6,.95],[-2,.4]],
        [[-1.8,.6],[1.5,1.2],[-1.6,1.65],[1.6,1.2],[-.8,.6]]
      ][j]
      route.forEach(([x,y],k)=>{
        const f=step(0,x*sign,5+4*k,y,1.92-.18*j,(k%2||j===2)?(.35+.4*j):0)
        f.live=false; f.alpha=.23
        f.fragile=j===2
        f.timer=-1
      })
      q.paths[1]=q.paths[0]
      pad(from,j%2,2.05*sign,start+1.4)
      pad(end,1-j%2,-2*sign,start+24.85)
      q.gates=[7,13,19].map((d,k)=>({x:sign*[.4,-2.1,1.6][k],d:start+d,y:3.3+Math.sin((d-1.4)/23.45*Math.PI)*1.55}))
      q.glider={gate:0,wind:false,landed:false}
    }else{
      for(let i=0;i<2;i++){
        const s=i?1:-1
        const row=n===1?[2.1,3.8,2.25,4,2.1]:[2,4,3.05,4.4,2.4]
        row.forEach((x,k)=>{
          const f=step(i,s*x,5+4*k,([.45,1,1.3,.85,.35])[k],k===2?1.93:1.78-.13*j,
            k===2?0:k%2?.6+.43*j:j*.36)
          if((n===2||n===1&&j>0)&&k>=3){f.live=false;f.alpha=.15}
          if(n===1&&k===2)f.kernel=i
        })
        if(n===1)pad(end,i,s*2,start+25)
        else pad(q.paths[i][2],i)
      }
    }
    if(n===2)q.dial=floor(0,start+13,.46,5.6,'dial')
    const sf=q.paths[j%2][n===0?2:1]
    w.stars.push({f:sf,hit:false,offset:Math.sign(sf.x)*.7})
    from=end
  }
  w.players=[0,1].map(id=>({id,x:id?1.2:-1.2,d:-.65,y:0,on:w.rounds[0].from,safe:w.rounds[0].from,
    vx:0,vd:0,vy:0,facing:id?-.27:.27,walk:0,grace:0,extra:1,buffer:0,inv:0,stumble:0,fail:0}))
  return w
}
export function inside(p,f,margin=.1){
  return f.type==='bank'?Math.abs(p.x-f.x)<f.r+margin&&Math.abs(p.d-f.d)<f.depth+margin:
    dist(p,f)<f.r+margin
}
function onPad(p,pad){return p.on===pad.f&&dist(p,pad)<1.13}
export function phase(w,q){
  const period=(w.n===1?4.4:5.6)-q.j*.6
  return (q.time/period)%1
}
export function green(w,q){const a=phase(w,q);return a>=.19&&a<.19+[.43,.33,.24][q.j]}
export function birdPos(w,q){
  const t=phase(w,q)
  return {x:(t*22-11)*(q.j===1?-1:1),d:q.start+17,y:1.32+Math.max(0,Math.abs(t-.5)-.25)*23}
}
export function clockHit(w,p,q){
  const a=phase(w,q)*TAU
  const x=p.x,d=p.d-q.start-13
  return Math.abs(x*Math.sin(a)-d*Math.cos(a))<.36&&Math.hypot(x,d)<5.5&&Math.hypot(x,d)>1.1&&p.y<1.82
}
function reset(w,p){
  const f=p.safe.live?p.safe:w.rounds[w.index].from
  p.on=f;p.y=f.y;p.x=f.x+(f.type==='bank'?(p.id?1.3:-1.3):0);p.d=f.d
  p.vx=p.vd=p.vy=p.buffer=0;p.inv=1.7;p.stumble=.23;p.fail++;w.falls++
  w.emit('back',p)
}
function activate(w,q){
  if(q.done)return
  q.done=true
  if(w.n===0){
    const p=w.players[q.leader]
    Object.assign(p,{x:q.pads[0].x,d:q.pads[0].d,vx:0,vd:0,vy:0,on:null,ride:true,facing:Math.PI})
  }
  w.emit('unlock',q.pads[0])
}
// The far player runs the bellows. Missing a ring stalls the leaf rather than
// dumping the rider back at the start of the entire crossing.
function glide(w,q,p,c){
  const g=q.glider,t=q.gates[g.gate]
  p.vx+=clamp(c.x*6-p.vx,-dt*28,dt*28)
  p.x=clamp(p.x+p.vx*dt,-3.9,3.9)
  const end=q.pads[1].d
  if(g.wind)p.d=Math.min(p.d+dt*(4.4+q.j*.52),t?.d??end)
  const u=(p.d-q.pads[0].d)/(end-q.pads[0].d)
  p.y=clamp(Math.min(u,1-u)*5,0,1)*2.5+1.55*Math.sin(u*Math.PI)
  if(t&&p.d===t.d&&Math.abs(t.x-p.x)<1.12){g.gate++;w.emit('pad',p)}
  if(p.d===end){
    g.landed=true
    Object.assign(p,{ride:false,on:q.end,safe:q.end,vx:0,y:0})
    w.emit('land',p)
  }
}
function mechanism(w,q,cmd){
  const at=q.pads.map(pad=>onPad(w.players[pad.id],pad))
  q.pads.forEach((pad,k)=>pad.near=at[k])
  q.flash=Math.max(0,q.flash-dt)
  if(w.n===0){
    q.held=at[0]&&cmd[q.leader].act
    if(q.held&&at[1]&&cmd[1-q.leader].act)activate(w,q)
    q.glider.wind=!!(at[1]&&cmd[1-q.leader].act)
    for(const f of q.paths[0]){
      if(f.fragile){
        if(f.timer===-1&&w.players.some(p=>p.on===f))f.timer=0
        if(f.timer>=0){f.timer+=dt;if(f.timer>3.35)f.timer=-1}
      }
      f.live=!!((q.done||q.held)&&(!f.fragile||f.timer<1.9))
    }
  }else if(w.n===1){
    if(q.j>0&&!q.exchanged&&q.loaded.every(Boolean)){
      for(const p of w.players){
        if(p.on===q.paths[p.id][2]&&cmd[p.id].act)q.stamps[p.id]=w.t
      }
      if(!q.pass&&q.stamps.every(t=>w.t-t<.85)){
        q.pass=dt;q.stamps.fill(-99);w.emit('seed',w.players[0])
      }
      if(q.pass&&(q.pass+=dt)>.96){
        q.exchanged=true
        for(const path of q.paths)for(const f of path)f.live=true
        w.emit('bloom',w.players[1])
      }
    }
    for(const p of w.players){
      const i=p.id
      if(p.on===q.paths[i][2]&&!q.loaded[i]){
        q.loaded[i]=true;w.emit('corn',p)
      }
      if(!q.done&&(!q.j||q.exchanged)&&q.loaded[i]&&at[i]&&cmd[i].press){
        q.stamps[i]=w.t;w.emit('pad',p)
      }
    }
    q.window=2.4-.55*q.j
    if((!q.j||q.exchanged)&&q.stamps.every(t=>w.t-t<q.window))activate(w,q)
  }else{
    if(!q.done)for(const p of w.players)if(at[p.id]&&cmd[p.id].press){
      if(green(w,q)){q.stamps[p.id]=w.t;w.emit('pad',p)}
      else{q.flash=.65;w.emit('miss',p)}
    }
    q.window=1.15-.19*q.j
    if(!green(w,q))q.stamps.fill(-99)
    if(at.every(Boolean)&&q.stamps.every(t=>w.t-t<q.window))activate(w,q)
    if(q.done)for(const path of q.paths)for(const f of path)f.live=true
  }
  for(const pad of q.pads){
    const lit=w.n===0?(q.done?q.glider.wind:pad.id===q.leader&&q.held):
      q.done||(!(w.n===1&&q.j&&!q.exchanged)&&w.t-q.stamps[pad.id]<q.window)
    if(lit&&!pad.lit&&w.n===0)w.emit('pad',pad)
    pad.lit=lit
  }
}
function move(w,q,p,c){
  if(p.ride){glide(w,q,p,c);return}
  p.inv=Math.max(0,p.inv-dt);p.stumble=Math.max(0,p.stumble-dt)
  if(p.stumble>0)c=empty
  const magnitude=Math.hypot(c.x,c.d)
  const speed=5.9/Math.max(1,magnitude)
  p.vx+=clamp(c.x*speed-p.vx,-dt*46,dt*46)
  p.vd+=clamp(c.d*speed-p.vd,-dt*46,dt*46)
  if(magnitude>.14)p.facing=Math.atan2(c.x,-c.d)
  if(p.on&&!p.on.live)p.on=null
  if(p.on){p.grace=.115;p.extra=1}
  else p.grace=Math.max(0,p.grace-dt)
  p.buffer=c.jump?.13:Math.max(0,p.buffer-dt)
  if(p.buffer&&(p.grace>0||p.extra)){
    const double=p.grace===0
    if(double)p.extra=0
    p.vy=double?8.05:9.25;p.buffer=p.grace=0;p.on=null
    w.emit(double?'double':'jump',p)
  }
  p.x+=p.vx*dt;p.d=clamp(p.d+p.vd*dt,q.start-3,q.start+28.8)
  const old=p.y,prev=p.on
  p.vy-=21*dt;p.y+=p.vy*dt;p.on=null
  if(p.vy<=0)for(const f of w.floors){
    if(!f.live||old<f.y-.002||p.y>f.y||!inside(p,f))continue
    p.y=f.y;p.on=f;p.vy=0
    if(prev!==f)w.emit('land',p)
    if(!f.fragile&&(!f.motion||p.fail>=2)&&f.type!=='cap'&&f.type!=='dial')p.safe=f
    if(f.type==='cap'&&!f.fragile)p.safe=f
    if(f.type==='bank'&&f===q.end&&!q.done&&w.n!==0)p.safe=w.n===1&&q.loaded[p.id]?q.end:q.from
    break
  }
  if(p.on)p.walk+=dt*Math.hypot(p.vd,p.vx)
  if(!q.done&&!p.inv){
    if(w.n===1){
      const b=birdPos(w,q)
      if(dist(p,b)<1.25&&Math.abs(p.y+.8-b.y)<.94){reset(w,p);return}
    }
    if(w.n===2&&clockHit(w,p,q)){reset(w,p);return}
  }
  if(p.y<-4.5){reset(w,p);return}
  const star=w.stars[q.j]
  if(!star.hit&&Math.hypot(star.f.x+star.offset-p.x,star.f.d-p.d,star.f.y+.5-p.y)<1.14){
    star.hit=true;w.emit('star',p)
  }
}
export function tick(w,cmd){
  if(w.isles)return islesTick(w,cmd)
  if(w.n>=7)return storyTick(w,cmd)
  if(w.n>=3)return advance(w,cmd)
  if(w.win)return
  w.t+=dt
  const q=w.rounds[w.index]
  if(w.n===2&&!q.done){
    q.freeze=Math.max(0,(q.freeze||0)-dt)
    q.cool=Math.max(0,(q.cool||0)-dt)
    if(!q.cool&&green(w,q)&&cmd.some(c=>c.skill)){
      q.freeze=2.3;q.cool=6;w.emit('guard',q.pads[0])
    }
  }
  if(!q.freeze)q.time+=dt
  for(const f of w.floors){
    if(f.motion){
      const old=f.x
      f.x=f.home+f.motion*Math.sin(w.t*(1.2+f.round*.38)+f.phase)
      for(const p of w.players)if(p.on===f)p.x+=f.x-old
    }
    f.alpha+=clamp((f.live?1:.21)-f.alpha,-dt*4,dt*4)
  }
  mechanism(w,q,cmd)
  for(const p of w.players)move(w,q,p,cmd[p.id])
  if(q.done&&w.players.every(p=>p.on===q.end)){
    if(w.index<2){
      w.index++
      for(const p of w.players){p.safe=q.end;p.fail=0}
      w.emit('checkpoint',q.end)
    }else if(w.players.every(p=>dist(p,q.end)<2.5)){
      w.finish+=dt
      if(w.finish>.34){w.win=true;w.emit('win',q.end)}
    }else w.finish=0
  }else w.finish=0
}
export function hint(w){
  if(w.isles)return islesHint(w)
  if(w.n>=7)return storyHint(w)
  if(w.n>=3)return guide(w)
  const q=w.rounds[w.index],a=names[q.leader],b=names[1-q.leader]
  if(w.n===0&&q.done&&!q.glider.landed){
    const g=q.glider
    return g.wind?a+'左右驾驶叶舟穿风环 · '+g.gate+' / 3':b+'回到对岸圆台，按住互动送风'
  }
  if(q.done&&w.index===2)return '一起靠近树屋门口'
  if(q.done)return '通路已固定，两人到前方岛上会合'
  if(w.n===0){
    if(!q.held)return a+'站上同色圆台，按住互动键'
    if(q.pads[1].near)return b+'按互动键固定蘑菇桥'
    return b+(q.j===2?'用二段跳过桥，蘑菇会缩回':'跳到对岸，在圆台上按互动键')
  }
  if(w.n===1&&q.j&&!q.exchanged&&q.loaded.every(Boolean))return q.pass?'玉米传递中！':'都站在采摘台上，按住互动互抛玉米'
  const left=q.stamps.map(t=>Math.max(0,t+q.window-w.t))
  if(Math.max(...left)>0)return names[left[0]>0?1:0]+'快按互动键！ '+Math.max(...left).toFixed(1)+' 秒'
  if(w.n===1){
    if(!q.loaded.some(Boolean))return '分走左右两路，拿同色玉米，跳过俯冲的鸟'
    if(!q.loaded.every(Boolean))return names[q.loaded[0]?1:0]+'去拿同色玉米，伙伴到对岸等候'
    return '到对岸同色圆台，在 '+q.window.toFixed(1)+' 秒内先后按互动键'
  }
  if(q.flash>0)return '错过了，等下次亮绿灯'
  if(q.freeze)return '时间暂停！一起踩亮圆台 · '+q.freeze.toFixed(1)+' 秒'
  if(!q.pads.every(p=>p.near))return green(w,q)&&!q.cool?'绿灯！按技能暂停指针':'分走两路，在钟面两侧跳过指针'
  return green(w,q)?'绿灯！两人一起按互动键':'跳过指针，等钟心亮绿灯'
}
function steer(p,dest,jump=false){
  const x=dest.x-p.x-p.vx*.057,d=dest.d-p.d-p.vd*.057
  const len=Math.max(.45,Math.hypot(x,d))
  return {x:x/len,d:d/len,jump}
}
export function pilot(w,p){
  if(w.isles)return islesPilot(w,p)
  if(w.n>=7)return storyPilot(w,p)
  if(w.n>=3)return autopilot(w,p)
  const q=w.rounds[w.index],i=p.id,path=q.paths[i]
  if(q.time<.85||p.stumble>0)return empty
  if(w.n===0&&q.done&&!q.glider.landed){
    if(i!==q.leader)return {...steer(p,q.pads[1]),act:true}
    const gate=q.gates[q.glider.gate]
    return {x:clamp(((gate?.x??0)-p.x)*2.2,-1,1),d:0}
  }
  if(w.n===0&&!q.done&&i===q.leader)return {...steer(p,q.pads[0]),act:true}
  if(p.on===q.end){
    if(q.done)return steer(p,{x:i?.9:-.9,d:q.end.d})
    const pad=q.pads.find(a=>a.id===i)
    return {...steer(p,pad),act:true,press:pad.near&&q.pads.every(a=>a.near)&&w.t-q.stamps[i]>.3}
  }
  if(p.on===q.from){
    const start={x:path[0].x,d:q.start+2.25}
    if(dist(p,start)>.29||!path[0].live)return steer(p,start)
    p.aim=0
  }else if(p.on){
    p.aim=path.indexOf(p.on)+1
    if(w.n===2&&!q.done&&p.on===path[2]){
      const a=phase(w,q)
      const jump=(a>.425&&a<.445)||(a>.93&&a<.95)
      return {...steer(p,p.on,jump),press:green(w,q)&&q.pads.every(p=>p.near)&&w.t-q.stamps[i]>.25}
    }
    if(w.n===1&&p.on===path[2]){
      if(q.j&&!q.exchanged)return {...steer(p,p.on),act:true}
      const future=(phase(w,q)+.86/(4.4-q.j*.6))%1
      if(Math.abs((future*22-11)*(q.j===1?-1:1)-path[3].x)<2)return steer(p,p.on)
    }
  }
  let target=path[p.aim]||{x:path.at(-1).x,d:q.end.d-.52}
  if(!p.on&&w.n===2&&!q.done&&p.aim===3)target=path[2]
  if(target.motion){
    const speed=Math.sqrt(Math.max(0,p.vy*p.vy+42*(p.y-target.y)))
    const arrival=w.t+Math.max(0,(p.vy+speed)/21)
    target={...target,x:target.home+target.motion*Math.sin(arrival*(1.2+q.j*.38)+target.phase)}
  }
  const jump=p.on?target.live!==false:p.extra&&p.vy<-.65&&dist(p,target)>1.75
  return steer(p,target,jump)
}
