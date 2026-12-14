import {Stage} from '../src3d/scene.mjs'
import {create,pilot,tick} from '../src3d/world.mjs'
const status=document.querySelector('p'),out=document.querySelector('canvas'),ctx=out.getContext('2d')
out.width=1080;out.height=1920
const game=document.createElement('canvas'),stage=new Stage(game)
const render=stage.renderer.render.bind(stage.renderer)
const bg=document.createElement('canvas')
bg.width=1080;bg.height=1920
const back=bg.getContext('2d')
let frame,shot,w,t
const take=[
 ['teeth',5,0,66],['rope',5,8,162],['pair',0,0,108],['jump',0,1.65,120],
 ['hive',3,1,210],['ride',4,2,192],['kite',6,8,162],['spin',2,1,105],['corn',1,1,99]
]
stage.renderer.render=(scene,camera)=>{
 let [a,b]=w.players
 const x=(a.x+b.x)/2,d=(a.d+b.d)/2
 // Centre, elevation, orbit radius, pitch, heading
 function lens(cx,y,z,r,p,yaw=0){
   camera.position.set(cx+Math.sin(yaw)*r*Math.cos(p),y+r*Math.sin(p),z+Math.cos(yaw)*r*Math.cos(p))
   camera.lookAt(cx,y,z)
 }
 const k=t*t*(3-2*t)
 if(shot==='teeth')lens(0,2.15,-3.55,10.6+7*k,.305,-.11+.17*k)
 if(shot==='pair')lens(0,1,-d,8.3-.8*k,.19,-.28+.5*k)
 if(shot==='jump'||shot==='corn'||shot==='spin'){
  const gap=Math.abs(a.x-b.x)
  lens(x,.85,-d-.55,Math.max(14,(gap+2.7)*2.27),.72,.1-.21*k)
 }
 if(shot==='rope')lens(0,1.2,-1.35,30-1*k-16*Math.max(0,(t-.67)/.33)**2,.59-k*.19)
 if(shot==='hive')lens(0,1.68,-.87,22+1.6*Math.sin(t*3.14),.58-.15*k,.15-.28*k)
 if(shot==='ride')lens(w.flight.x*.91,w.flight.y+.75,0,11.6-1.8*k,.05,-.27+.55*k)
 if(shot==='kite')lens(0,2.15,-1.22,25-.9*k,.36,.06-.14*k)
 if(shot==='double'||shot==='fixed'){
   if(shot==='double')camera.layers.enableAll()
   lens(shot==='double'?0:camera.layers.isEnabled(1)?a.x:b.x,1.02,-.26,7.6,.43)
 }
 render(scene,camera)
}
async function main(){
 await Promise.all(stage.bodies.map(b=>b.ready))
 // Recreate the old split-screen mistake in the exporter only.
 take.unshift(['double',0,0,2],['fixed',0,0,2])
 for(const [name,n,start,count] of take){
  if(location.hash&&!location.hash.includes(name))continue
  const img=new Image()
  img.src='/assets/'+['grove','garden','moon','hive','sky','theater','sunset'][n]+'.webp'
  await img.decode()
  const scale=Math.max(1100/img.width,1950/img.height)
  back.filter='brightness(0.86) blur(3px)'
  back.drawImage(img,(1080-img.width*scale)/2,-15,img.width*scale,img.height*scale)
  shot=name
  w=create(n,(e,p)=>stage.burst(p,e==='win'?55:e==='land'?3:13))
  stage.init(w)
  for(let j=0;j<120*start;j++)tick(w,w.players.map(p=>pilot(w,p)))
  for(frame=0;frame<count;frame++){
    t=frame/count
    if(name==='pair')w.t+=1/30
    else for(let j=0;j<4&&!w.win;j++)tick(w,w.players.map(p=>pilot(w,p)))
    const comparison=name==='double'||name==='fixed'
    if(comparison){
      w.players.forEach((p,i)=>{p.x=i?1.1:-1.1;p.facing=i?-.1:.1})
    }
    stage.draw(w,1/30,comparison?1:2)
    ctx.drawImage(bg,0,0)
    ctx.drawImage(game,0,0)
    if(comparison){ctx.fillStyle='#ffe175';ctx.fillRect(0,955,1080,10)}
    status.textContent='第 '+(n+1)+' 关 · '+name+' · '+(frame+1)+' / '+count
    const blob=await new Promise(r=>out.toBlob(r,'image/jpeg',.942))
    const result=await fetch('/'+name+String(frame).padStart(3,'0')+'.jpg',{method:'POST',body:blob})
    if(!result.ok)throw Error(result.status)
  }
 }
 status.textContent='取景完成'
}
main().catch(e=>status.textContent=e.stack)
