import {clamp} from './world.mjs'
const fresh=()=>({yaw:0,tilt:0,zoom:1,angle:0,elevation:0,range:1})
const bound=x=>Math.atan2(Math.sin(x),Math.cos(x))
export const lensKeys=['KeyJ','KeyL','KeyI','KeyK','Equal','Minus','KeyC']
export class Orbit{
  constructor(){this.reset()}
  reset(){
    this.rigs=[fresh(),fresh(),fresh()]
    this.split=false;this.used=false;this.input=2;this.demo=false
  }
  layout(split){
    if(this.split===split)return
    if(split){
      this.rigs[0]={...this.rigs[2]};this.rigs[1]={...this.rigs[2]}
    }else this.rigs[2]={...this.rigs[this.input===2?0:this.input]}
    this.split=split
  }
  center(i){
    this.rigs.forEach((r,k)=>{
      if(i==null||k===i)Object.assign(r,{yaw:0,tilt:0,zoom:1})
    })
    this.used=true
  }
  rotate(i,x,y,s=0){
    if(!(x||y||s))return
    const r=this.rigs[i]
    this.used=true;this.input=i
    r.yaw=bound(r.yaw+x);r.tilt=clamp(r.tilt+y,-.65,1.28)
    r.zoom=clamp(r.zoom*Math.exp(s),.58,1.68)
  }
  advance(dt,keys,samples,world){
    const key=c=>+keys.has(c)
    for(const i of this.split?[0,1]:[2]){
      const r=this.rigs[i]
      if(this.demo&&!this.used){
        const t=world.t
        r.yaw=Math.sin(t*.51)*(world.n<3?.18:world.n===4?.08:world.n>=7?.21:.42)
        r.tilt=(world.n<3?-.075:.049)*Math.sin(t*.79)
      }
      const p=i===2?samples.find(p=>p.rx||p.ry||p.edge.center):samples[i]
      if(p?.edge.center)this.center(i)
      this.rotate(i,dt*(key('KeyL')-key('KeyJ')+(p?.rx||0))*2.26,
        dt*(key('KeyI')-key('KeyK')+(p?.ry||0))*1.5,dt*(key('Minus')-key('Equal')))
      // Align the chart during shared aiming and frame the final fireworks.
      if(world?.isles&&(world.grips.every(Boolean)||world.fanfare)){
        r.yaw=0;r.tilt=0;r.zoom=1
      }
      const a=1-Math.exp(-15*dt)
      r.angle=bound(r.angle+bound(r.yaw-r.angle)*a)
      r.elevation+=(r.tilt-r.elevation)*a;r.range+=(r.zoom-r.range)*a
    }
  }
  pose(cam,i,target,distance,pitch,subjects=[]){
    const r=this.rigs[i],theta=r.angle
    const phi=clamp(pitch+r.elevation,.07,1.385)
    r.tilt=clamp(r.tilt,.07-pitch,1.385-pitch)
    const s=Math.sin(theta),c=Math.cos(theta),u=Math.sin(phi),v=Math.cos(phi)
    let len=distance*r.range
    const half=Math.tan(cam.fov*Math.PI/360)
    // Fit the two character capsules along the projected camera axes.
    for(const p of subjects){
      const x=p.x-target.x,y=p.y+.98-target.y,z=-p.d-target.z
      const front=x*s+z*c,along=front*v+y*u
      const width=(Math.abs(x*c-z*s)+.77)/(.9*cam.aspect*half)
      const height=(Math.abs(y*v-front*u)+1.15)/(.73*half)
      len=Math.max(len,along+Math.max(width,height))
    }
    cam.position.set(target.x+len*s*v,target.y+len*u,target.z+len*c*v)
    cam.lookAt(target.x,target.y,target.z)
  }
  local(cmd,id,n,riding=false){
    const a=this.rigs[this.split?id:2].angle
    // Flight, reins, and seats have fixed axes in the plane of their apparatus.
    if(n===4||n===7||n===8||riding)return cmd
    const c=Math.cos(a),s=Math.sin(a)
    return {...cmd,x:c*cmd.x-s*cmd.d,d:c*cmd.d+s*cmd.x}
  }
}
export function dragLens(canvas,active){
  const fingers=new Map()
  const slot=(orbit,e)=>!orbit.split?2:innerWidth>innerHeight?+(e.clientX>=innerWidth/2):+(e.clientY>=innerHeight/2)
  canvas.addEventListener('pointerdown',e=>{
    const o=active()
    if(!o||e.button>1)return
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,{o,i:slot(o,e),x:e.clientX,y:e.clientY})
    canvas.classList.add('dragging')
  })
  canvas.addEventListener('pointermove',e=>{
    const p=fingers.get(e.pointerId),o=active()
    if(!p||o!==p.o)return
    const x=e.clientX,y=e.clientY,f=Array.from(fingers.values()).find(f=>f!==p&&f.i===p.i)
    if(f){
      const len=(x,y)=>Math.max(8,Math.hypot(f.x-x,f.y-y))
      o.rotate(p.i,0,0,Math.log(len(p.x,p.y)/len(x,y)))
    }else o.rotate(p.i,(p.x-x)*5.8/innerWidth,(y-p.y)*2.35/innerHeight)
    p.x=x;p.y=y
  })
  canvas.addEventListener('lostpointercapture',e=>{
    fingers.delete(e.pointerId)
    if(!fingers.size)canvas.classList.remove('dragging')
  })
  canvas.addEventListener('wheel',e=>{
    const o=active()
    if(!o||e.ctrlKey)return
    e.preventDefault();o.rotate(slot(o,e),0,0,clamp(e.deltaY*(e.deltaMode?.045:.0014),-.23,.23))
  },{passive:false})
  canvas.addEventListener('dblclick',e=>{const o=active();if(o)o.center(slot(o,e))})
}
