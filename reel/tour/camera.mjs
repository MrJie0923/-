import {Stage} from '../../src3d/scene.mjs'
import {create,pilot,tick} from '../../src3d/world.mjs'
import plan from './plan.cjs'
const status=document.querySelector('p'),out=document.querySelector('canvas'),ctx=out.getContext('2d')
const game=document.createElement('canvas'),stage=new Stage(game)
const render=stage.renderer.render.bind(stage.renderer)
const bg=document.createElement('canvas'),back=bg.getContext('2d')
let shot,w,t,P,Y,D
const ease=x=>x*x*(3-2*x)
stage.renderer.render=(scene,camera)=>{
 const [a,b]=w.players,x=(a.x+b.x)/2,d=(a.d+b.d)/2,k=ease(t)
 function lens(cx,y,z,r,p,yaw=0){
  camera.position.set(cx+Math.sin(yaw)*r*Math.cos(p),y+r*Math.sin(p),z+Math.cos(yaw)*r*Math.cos(p))
  camera.lookAt(cx,y,z)
 }
 if(shot==='cast')lens(0,1.05,.77,P?8.7-.7*k:4.75-.82*k,.17,-.28+.53*k)
 if(shot==='soar'||shot==='wings'||shot==='rings'){
   const close=shot==='soar',wide=shot==='rings'
   const r=close?(P?10.4:6.9):(P?12.9:9.6)+(wide?3:0)
   const m=wide?.57:close?.99:.85
   lens(m*w.flight.x,m*(w.flight.y+.79)+(1-m)*3.7,-.08,r,.065,wide?.14-.29*k:(close?-.14+.28*k:.25-.48*k))
 }
 if(['bridge','field','food','time','dial'].includes(shot)){
   const clock=shot==='dial',mush=shot==='bridge'
   const elev=(a.y+b.y)/2
   Y+=(elev-Y)*.108
   D+=(d-D)*.34
   const r=mush?(P?16:11.7):clock?(P?20.8:11.7):(P?25.4:14)
   lens(x*.9,.95+Y*.66,-D-(clock?.15:mush?1.1:1.12),r,clock?.92:mush?.51:.68,(k-.5)*(clock?-.41:.21))
 }
 if(shot==='split'){
   const left=camera.layers.isEnabled(1),p=left?a:b
   lens(p.x*.94,1+p.y*.67,-p.d-(left?.42:1.18),left?7.9:10.4,left?.45:.64,left?-.15:.09)
 }
 if(shot==='boss'||shot==='swarm'||shot==='power'){
   const last=shot==='power',zoom=last?Math.min(1,k*1.45):0
   lens(0,1.68,-1.06,(P?24:14.9)-zoom*(P?7:2.7),.57-.18*zoom,(shot==='swarm'?.13:-.12)*(1-2*k))
 }
 if(shot==='monster')lens(0,2.3,-3.38,(P?12.7:7.6)+k*(P?20.8:7.35),.24+.18*k,-.12+.12*k)
 if(shot==='tug')lens(0,1.26,-1,(P?31.8:15.6)-.71*k,.55-.13*k,.084-.15*k)
 if(shot==='smile')lens(0,2.47,-3.45,(P?16:9)-2.86*k,.28,-.08+.18*k)
 if(['lift','swap'].includes(shot))lens(0,1.89,-.74,(P?26.2:14.5)-1.53*k,.39,(shot==='lift'?1:-1)*(.14-.2*k))
 if(shot==='sky')lens((P?.45:1.45)*k,1.71+1.02*k,-1.58,(P?26.5:16.2),.44-.33*k,-.087+.21*k)
 render(scene,camera)
}
async function capture(prefix){
 P=prefix==='p'
 const W=window.renderWidth=bg.width=out.width=P?1080:1920,H=window.renderHeight=bg.height=out.height=P?1920:1080
 for(const [name,n,lo,hi,start,end] of plan){
  if(location.hash&&!location.hash.slice(1).split(',').includes(prefix+name))continue
  const img=new Image()
  img.src='/assets/'+['grove','garden','moon','hive','sky','theater','sunset'][n]+'.webp'
  await img.decode()
  await new Promise(requestAnimationFrame)
  const scale=Math.max((W+32)/img.width,(H+32)/img.height)
  back.filter='brightness(0.91) blur(3px)'
  back.drawImage(img,(W-img.width*scale)/2,(H-img.height*scale)/2,img.width*scale,img.height*scale)
  shot=name
  w=create(n,(e,p)=>stage.burst(p,e==='win'?60:e==='land'?3:15))
  stage.init(w)
  let steps=0
  const frames=(hi-lo)*30
  for(let i=0;i<frames;i++){
   t=i/frames
   const limit=Math.round((start+(end-start)*t)*120)
   while(steps<limit&&!w.win){tick(w,w.players.map(p=>pilot(w,p)));steps++}
   if(!i){
     Y=(w.players[0].y+w.players[1].y)/2
     D=(w.players[0].d+w.players[1].d)/2
     stage.fx.forEach(m=>m.userData.life=0)
   }
   if(name==='cast'){
     w.t=i/30
     w.players.forEach((p,j)=>{p.cheer=t>.58;p.facing=(j?-.17:.17)*(1+.73*Math.sin(w.t*2));p.x=(j?1:-1)*1.06})
   }
   stage.draw(w,1/30,name==='split'?1:2)
   ctx.drawImage(bg,0,0)
   ctx.drawImage(game,0,0)
   status.textContent=(P?'竖屏':'横屏')+' · '+name+' · '+(i+1)+' / '+frames
   const blob=await new Promise(r=>out.toBlob(r,'image/jpeg',.94))
   const result=await fetch('/'+prefix+name+String(i).padStart(3,'0')+'.jpg',{method:'POST',body:blob})
   if(!result.ok)throw Error(result.status)
  }
 }
}
async function main(){
 await Promise.all(stage.bodies.map(b=>b.ready))
 await capture('v')
 await capture('p')
 status.textContent='取景完成'
}
main().catch(e=>status.textContent=e.stack)
