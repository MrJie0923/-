import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {group,puppet} from './sculpt.mjs'

const maps={}
function weave(kind){
  if(maps[kind])return maps[kind]
  const canvas=document.createElement('canvas')
  const knit=kind==='Knit',denim=kind==='Denim'
  canvas.width=canvas.height=512
  const a=canvas.getContext('2d')
  a.fillStyle=knit?'#999999':'#fafafa';a.fillRect(0,0,512,512)
  if(knit){
    a.lineCap='round'
    for(let y=-64;y<576;y+=64)for(let x=0;x<512;x+=64)for(let s of [-1,1]){
      for(const [width,tone,shift] of [[31,170,1],[27,202,0],[21,235,0],[12,255,-2],[4,238,-4]]){
        a.strokeStyle='rgb('+tone+','+tone+','+tone+')';a.lineWidth=width
        a.beginPath();a.moveTo(x+32+s*7+shift,y+38)
        a.bezierCurveTo(x+32+s*10+shift,y+6,x+32+s*25+shift,y+13,x+32+s*23+shift,y-23)
        a.stroke()
      }
    }
  }
  const frame=a.getImageData(0,0,512,512),data=frame.data
  let seed=61
  for(let i=0;i<data.length;i+=4){
    seed=seed*16807%2147483647
    const x=i/4%512,y=Math.floor(i/2048)
    const v=data[i]-(seed/2147483647)*(knit?34:denim?69:45)+(knit?11:denim?24*Math.sin((x+y)*Math.PI/4):kind==='Yarn'?27*Math.sin((x-y*.2)*Math.PI/8):9*Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2))
    data[i]=data[i+1]=data[i+2]=v
  }
  a.putImageData(frame,0,0)
  const map=new T.CanvasTexture(canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;map.flipY=false
  map.colorSpace=T.SRGBColorSpace
  if(knit)map.repeat.set(.73,.65)
  return maps[kind]=map
}
let pending
function load(){
  if(!pending)pending=Promise.all(['Damai','Xiaoman'].map(async name=>{
    const key=name+'.glb'
    const loader=new GLTFLoader()
    const obj=window.packed?.[key]
      ? await loader.parseAsync(Uint8Array.from(atob(window.packed[key]),c=>c.charCodeAt(0)).buffer,'')
      : await loader.loadAsync('assets/'+key)
    obj.scene.traverse(part=>{
      if(!part.isMesh)return
      part.frustumCulled=false;part.castShadow=true;part.receiveShadow=true
      const m=part.material
      if(m.name!=='Polish'){
        m.map=m.bumpMap=weave(m.name)
        m.bumpScale=m.name==='Knit'?.013:.003
        m.color.multiplyScalar(m.name==='Knit'?1.34:1.25)
        // Warm grazing light on the fine fibres of the felt and yarn.
        m.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          float rim = pow(1. - clamp(dot(normal, normalize(vViewPosition)),0.,1.),3.);
          outgoingLight += (diffuseColor.rgb + vec3(.18,.084,.033))*rim*1.3;
          #include <opaque_fragment>`)
        }
      }
    })
    return obj.scene
  }))
  return pending
}
export function actor(parent,id,cloth,solid){
  const pivot=group(parent)
  let rig,joints={},stride=0,air=0,reach=0,impact=0,wasAir=false,wind=0,lift=0,lean=0,gesture=0,lastWorld
  const ready=load().then(assets=>{
    rig=clone(assets[id])
    rig.traverse(b=>{if(b.isBone)joints[b.name]=b})
    pivot.add(rig)
  })
  let fallback
  function animate(p,t,w=null,dt=1/60){
    if(!rig){
      if(fallback)fallback(p,t)
      return
    }
    pivot.visible=p.inv<=0||Math.floor(t*12)%4!==0
    pivot.position.set(p.x,p.y,-p.d)
    pivot.scale.setScalar((id?.87:.975)*(p.displayScale||1))
    if(lastWorld!==w){
      stride=air=reach=impact=wind=lift=lean=gesture=0;wasAir=false;lastWorld=w
    }
    const toward=p.facing
    const ease=1-Math.exp(-22*dt)
    pivot.rotation.y=p.studio||t<.1?toward:pivot.rotation.y+Math.atan2(Math.sin(toward-pivot.rotation.y),Math.cos(toward-pivot.rotation.y))*ease
    const jump=!p.on,cheer=p.cheer
    const grip=!cheer&&(p.pull||w?.grips?.[id]||w?.shot?.id===id)
    const ride=p.ride||w?.n===4
    const run=jump||ride?0:Math.min(1,Math.hypot(p.vx,p.vd)/4.6)
    const phase=p.walk*3.3,step=Math.sin(phase)*run
    const breath=Math.sin(t*3+id*.9),blink=(t+id*.68)%3.4
    const {Head,Torso,Pony}=joints
    stride+=(step-stride)*ease
    air+=(Number(jump)-air)*ease
    reach+=(Number(!!grip)-reach)*ease
    const burst=w?.isles&&p.dash>0
    wind+=(Number(!!burst)-wind)*ease
    lift+=(Number(p.pose==='reach'||!!p.boost)-lift)*ease
    const turning=Math.sin(toward-pivot.rotation.y)*run
    lean+=(turning-lean)*(1-Math.exp(-10*dt))
    gesture+=((p.beat>0?Math.sin(Math.PI*p.beat/.43):0)-gesture)*ease
    if(wasAir&&!jump)impact=.108
    wasAir=jump
    impact*=Math.exp(-12*dt)
    pivot.scale.y*=1-impact
    const bounce=cheer&&!p.studio?Math.max(0,Math.sin(t*9))*.245:0
    pivot.position.y+=Math.abs(step)*.065+bounce
    pivot.rotation.z=-lean*.18
    Torso.rotation.set(ride?.09:grip?-.12:run*.12,.095*stride,ride?.055*Math.cos(t*4):.032*step)
    Torso.rotation.x+=wind*.48+impact*1.75-lift*.16+.23*gesture
    Torso.rotation.z+=.14*gesture*(id?1:-1)
    Torso.position.y=.62+.009*breath
    Head.rotation.set((p.studio?-.13:ride?-.04:-.29)-run*.045+air*.105,-.133*stride+.047*Math.sin(t*1.65),.024*breath-.049*step)
    Head.rotation.x-=.32*lift+.16*wind+impact
    Head.rotation.y+=.23*lean
    if(Pony)Pony.rotation.set(.19*step+.07*breath+air*.32+.46*wind+.6*bounce,-.23*stride,.048*Math.cos(t*5))
    for(const s of [-1,1]){
      const arm=joints['Arm'+s],elbow=joints['Elbow'+s],leg=joints['Leg'+s],knee=joints['Knee'+s]
      const swing=s*stride
      joints['Eye'+s].scale.y=.05+.95*Math.min(1,Math.abs(blink-.12)/.105)
      const raise=cheer?2.33+.15*Math.cos(t*10):ride?1.39:.34+.04*breath+air*1.51-.09*reach
      arm.rotation.set(T.MathUtils.lerp(swing*.76-.31*air,-1.02,reach),0,s*raise)
      arm.rotation.x+=wind*.95-gesture*1.32-lift*.37
      arm.rotation.z+=s*(.74*lift+.24*gesture+.17*wind)
      elbow.rotation.x=-.14-.59*run-.34*reach-.12*air-.31*gesture
      leg.rotation.set(ride?-1.08:air*(s*.61-.35)-swing*.72,0,s*(ride?.49:.048))
      knee.rotation.x=ride?.99:air*.79+Math.max(0,-s*Math.cos(phase))*.93*run
      knee.rotation.x+=impact*2.85+bounce+.4*wind
      leg.rotation.x-=impact*1.5+.22*wind
      joints['Foot'+s].rotation.x=jump?.24:-knee.rotation.x*.35
    }
  }
  return {pivot,animate,ready,backup(){if(!rig&&!fallback)fallback=puppet(parent,id,cloth,solid)}}
}
