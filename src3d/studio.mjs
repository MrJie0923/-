import * as T from 'three'
import {actor} from './actors.mjs'
import {group,flatRing,cyl,bake,box,ball} from './sculpt.mjs'

export class Studio{
  constructor(stage,asset){
    const scene=this.scene=new T.Scene()
    this.renderer=stage.renderer;this.camera=new T.OrthographicCamera(-2,2,2,-2,.1,50)
    const sun=new T.DirectionalLight('#ffebd3',2.45)
    sun.position.set(-3,5,4);sun.castShadow=true
    Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.3,far:12})
    sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.015
    const rim=new T.DirectionalLight('#ffce86',4.65)
    rim.position.set(-2,3,-3)
    scene.add(sun,rim,new T.HemisphereLight('#fff6ea','#eccaa4',1.48))
    const base=group(scene)
    cyl(base,'#65311d',0,-.104,0,.848,.16,.818,80)
    cyl(base,'#ae5529',0,-.061,0,.875,.095,.88,80)
    cyl(base,'#2a6562',0,-.017,0,.832,.035,.832,80)
    for(const h of [-.14,-.021])flatRing(base,'#fabb58',0,h,0,.86,.018)
    for(let i=0;i<56;i++){
      const a=i*Math.PI/28
      box(base,'#f3cb81',Math.sin(a)*.769,0,Math.cos(a)*.769,.049,.007,.012).rotation.y=a
    }
    bake(base,stage.solid)
    this.plinths=[base,base.clone()]
    scene.add(this.plinths[1])
    this.actors=[0,1].map(i=>actor(scene,i))
    this.refs=[0,1].map(i=>{
      const texture=new T.TextureLoader().load(asset('p'+i+'0.webp'))
      texture.colorSpace=T.SRGBColorSpace
      const plane=new T.Sprite(new T.SpriteMaterial({map:texture}))
      plane.scale.set(i?1.46:1.18,2.22,1)
      scene.add(plane)
      return plane
    })
    this.shadows=this.plinths.map(()=>ball(scene,new T.MeshBasicMaterial({color:'#171310',transparent:true,opacity:.46}),0,.006,0,.432,.008,.229))
    this.mode=0;this.compare=true;this.id=0;this.reset()
    this.holder=document.querySelector('#turn')
    this.holder.onpointerdown=e=>{
      this.spin=false
      this.holder.setPointerCapture(e.pointerId)
      this.drag=[e.clientX,e.clientY,this.yaw,this.pitch]
    }
    this.holder.onpointermove=e=>{
      if(!this.drag)return
      const [x,y,yaw,pitch]=this.drag
      this.yaw=yaw+(e.clientX-x)*.012;this.pitch=T.MathUtils.clamp(pitch+(e.clientY-y)*.005,-.16,.55)
    }
    this.holder.onlostpointercapture=()=>{this.drag=null}
    this.holder.onwheel=e=>{e.preventDefault();this.scale(-Math.sign(e.deltaY)*.1)}
  }
  scale(d){this.zoom=T.MathUtils.clamp(this.zoom+d,.8,1.9)}
  reset(){this.yaw=.69;this.zoom=1;this.pitch=.064;this.spin=false}
  draw(t,dt){
    const W=innerWidth,H=innerHeight,aspect=W/H
    const {scene,renderer,camera,mode,id,compare,zoom}=this
    if(W!==this.W||H!==this.H||renderer.shadowMap.autoUpdate===false){
      this.W=W;this.H=H
      renderer.setPixelRatio(Math.min(1.8,devicePixelRatio,2160/W));renderer.setSize(W,H,false)
      renderer.shadowMap.autoUpdate=true
    }
    if(this.spin)this.yaw+=dt*.94
    const h=Math.max(4.03,(compare?4.65:2.57)/aspect)/zoom
    const mid=1.035+Math.max(0,zoom-1)*.59
    const gap=compare?Math.min(h*aspect*.231,1.38):0
    camera.left=-.5*h*aspect;camera.right=-camera.left
    camera.top=.5*h;camera.bottom=-camera.top;camera.updateProjectionMatrix()
    camera.position.set(0,mid+Math.sin(this.pitch)*7,7*Math.cos(this.pitch));camera.lookAt(0,mid,0)
    for(const [i,m] of this.refs.entries()){
      m.visible=compare&&id===i
      m.position.set(-gap,1.11,0)
      this.actors[i].pivot.visible=i===id
      this.plinths[i].visible=this.shadows[i].visible=i===1||compare
      this.plinths[i].position.x=this.shadows[i].position.x=i?gap:-gap
    }
    const jump=mode===2?Math.max(0,Math.sin(t*4.23))*.33:0
    this.actors[id].animate({x:gap,d:0,y:jump,id,inv:0,on:!jump,studio:true,displayScale:id?1.156:1.026,
      vx:mode===1?6:0,vd:0,walk:t*4.5,cheer:mode===3,pull:mode===4,ride:mode===5,facing:this.yaw},t,null,dt)
    renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);renderer.clear();renderer.render(scene,camera)
  }
}
