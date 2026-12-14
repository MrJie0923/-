const pressed=(p,i)=>!!(p.buttons[i]?.pressed||p.buttons[i]?.value>.55)
export const controls=[['KeyA','KeyD','KeyW','KeyS','Space','KeyE','KeyQ'],['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','Slash','Period']]
export function command(i,s,held,jump=false,press=false,skill=false){
  const [left,right,up,back,,action]=controls[i]
  return {x:+held.has(right)-held.has(left)||s.x,d:+held.has(up)-held.has(back)||s.d,
    jump,skill,act:held.has(action)||!!s.act,press}
}
export function sample(p){
  const b=Array.from({length:16},(_,i)=>pressed(p,i))
  let x=(b[15]?1:0)-(b[14]?1:0),d=(b[12]?1:0)-(b[13]?1:0)
  if(!(x||d)){
    x=p.axes[0]||0;d=-(p.axes[1]||0)
    const length=Math.hypot(x,d)
    const mul=length>.2?Math.min(1,(length-.2)/.7)/length:0
    x*=mul;d*=mul
  }
  const axis=v=>Math.abs(v)>.18?Math.sign(v)*(Math.abs(v)-.18)/.82:0
  return {x,d,rx:axis(p.axes[2]),ry:axis(p.axes[3]),center:b[11],jump:b[0],skill:b[3],act:b[2]||b[7],cancel:b[1],start:b[9],view:b[4],swap:b[5],
    next:x>.56||d<-.56,prev:x<-.56||d>.56}
}
export class Pads{
  constructor(){this.ids=[null,null];this.last=new Map()}
  swap(){this.ids.reverse()}
  poll(connected){
    const devices=Array.from(connected).filter(p=>p&&p.connected!==false)
    let lost=false
    for(const [i,id] of this.ids.entries()){
      if(id!==null&&!devices.some(p=>p.index===id)){
        this.ids[i]=null;this.last.delete(id);lost=true
      }
    }
    for(const pad of devices){
      const slot=this.ids.indexOf(null)
      if(slot>=0&&!this.ids.includes(pad.index))this.ids[slot]=pad.index
    }
    const values=this.ids.map(id=>{
      const pad=devices.find(p=>p.index===id)
      if(!pad)return {x:0,d:0,edge:{}}
      const value=sample(pad),old=this.last.get(id)||{},edge={}
      for(const k in value)edge[k]=!!value[k]&&!old[k]
      this.last.set(id,value)
      return {...value,edge}
    })
    return {values,lost}
  }
}
