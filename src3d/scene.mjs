import {harbor} from './harbor.mjs'
import * as T from 'three'
import {Orbit} from './orbit.mjs'
import {valley} from './valley.mjs'
import {actor} from './actors.mjs'
import {encounters} from './encounters.mjs'
import {drawStory} from './panorama.mjs'
import {bake,group,ball,box,cyl,ring,flatRing,rod,flower,fabric,star,bird,palette,painted} from './sculpt.mjs'
import {clamp,phase,birdPos,green,TAU,inside} from './world.mjs'
const pi=Math.PI
const cGold='#efae46',wood='#844424',blue='#193273'
function leafRide(base,w,q,mat,neon,anim){
  const leaf=group(base),deck=group(leaf)
  ball(deck,'#126038',0,-.14,0,1.27,.19,1.72)
  ball(deck,'#71ba27',0,-.04,0,1.22,.14,1.68)
  rod(deck,'#e2ed70',[0,.12,-1.67],[0,.12,1.67],.044)
  for(const s of [-1,1])for(let j=-2;j<=2;j++){
    rod(deck,'#bcdc4d',[0,.106,j*.45+.22],[s*(1-.105*j*j),.079,j*.45-.23],.033)
    ball(deck,'#489d36',s*(1-.12*j*j),.04,j*.53,.21,.14,.49).rotation.y=-s*.19*j
  }
  flower(deck,-.85,.12,.3,1.33,'#ffe48a')
  bake(deck,mat)
  const id=q.leader,g=q.glider,p=w.players[id]
  deck.traverse(m=>m.layers.set(id+1))
  const hoops=q.gates.map(a=>{
    const h=group(base,a.x,a.y,-a.d),dots=group(h)
    ring(dots,'#d86b22',0,0,0,1.61,.121)
    for(let k=0;k<12;k++)ball(dots,'#ffe289',1.6*Math.cos(k*pi/6),1.6*Math.sin(k*pi/6),0,.164)
    bake(dots,mat,false)
    ring(h,neon('#fff7af'),0,0,.07,1.54,.053)
    return h
  })
  const wind=group(base)
  for(let i=0;i<8;i++)ball(wind,neon('#d9fb97'),Math.sin(i*4)*.74,.2+.11*(i%3),i*.53,.033,.033,.26)
  anim.push(()=>{
    leaf.visible=wind.visible=q.done&&!g.landed
    if(!leaf.visible){hoops.forEach(h=>h.visible=false);return}
    leaf.position.set(p.x,p.y-.09,-p.d)
    leaf.rotation.z=-p.vx*.034
    wind.visible=g.wind
    wind.position.set(p.x,p.y-.52,-p.d+.35+w.t*6%1)
    hoops.forEach((h,i)=>{
      h.visible=g.gate<=i;h.rotation.z=w.t*(i%2?1:-1)
    })
  })
}
function island(f,n,material){
  const g=new T.Group(),r=f.r
  if(f.type==='bank'){
    box(g,wood,0,-1,0,10.05,1.5,6.31,.45)
    for(let i=-4;i<=4;i++)box(g,i%2?'#985434':'#6a3822',i*1.1,-1.15,0,1.05,1.76,6.36,.22)
    box(g,['#57992f','#d49a43','#254385'][n],0,-.24,0,10.22,.5,6.54,.24)
    if(n===0){
      for(let j=0;j<115;j++){
        const x=Math.sin(j*141.17)*4.32,z=Math.sin(j*51.82)*2.87
        const h=.04+.1*(Math.abs(x)/4)
        for(const s of [-1,1]){
          cyl(g,['#77ba47','#b2ca53','#387c36'][j%3],x+.035*s,.047,z,.005,h,.035,4).rotation.z=s*-.53
        }
      }
      for(let k=0;k<6;k++)ball(g,'#b99358',(k%2-.5)*.46,.003,2.36-k*.96,.36,.028,.245)
    }
    for(let i=0;i<16;i++){
      const x=4.75*(i%2?1:-1),z=(Math.floor(i/2)-3.5)*.76
      if(n===0){
        ball(g,i%3?'#639423':'#95bb3d',x,.04,z,.46,.19,.43)
        if(i%3!==2)flower(g,x,.1,z,.95,i%4?'#fff9cd':'#ff7a64')
      }else{
        box(g,n===2?'#eeac3f':'#ffd470',x,.015,z,.18,.052,.46)
        if(n===1&&i%4===1)flower(g,x,.04,z,1.36,'#ffd554')
      }
    }
    for(const side of [-1,1]){
      box(g,n===2?cGold:'#b88237',0,-.37,side*3.239,9.96,.10,.12)
      for(let i=-6;i<=6;i++)box(g,n===2?'#f5c667':'#e8de92',i*.69,.02,side*2.89,.39,.025,.053)
    }
    if(n===1)for(let i=-5;i<=5;i++)box(g,i%2?'#d99447':'#e7a555',i*.812,.018,0,.78,.045,5.51,.021)
    if(n===2)for(let i=0;i<4;i++)flatRing(g,i===3?cGold:'#739ab5',0,.036,0,1.48+i*.31,.022)
  }else if(n===0){
    cyl(g,'#d8af78',0,-2.3,0,r*.37,3.8,r*.49)
    for(let k=0;k<4;k++)flatRing(g,k%2?'#92704a':'#688136',0,-3.22-k*.245,0,r*(.49-.046*k),.13)
    cyl(g,'#fdebab',0,-.56,0,r,.33,r*.76)
    cyl(g,f.fragile?'#ba2961':'#ca2b16',0,-.224,0,r*.89,.48,r*1.04)
    flatRing(g,'#f75a25',0,-.395,0,r*.96,.12)
    for(let i=0;i<11;i++){
      const t=i*TAU/11,radius=r*(i%2?.5:.81)
      ball(g,'#fff2c6',Math.cos(t)*radius,.017,Math.sin(t)*radius,.118+i%3*.057,.042,.122+i%3*.057)
    }
    flatRing(g,'#fff0b9',0,-.94,0,r*.42,.156)
    for(let k=0;k<24;k++){
      const a=k*TAU/24
      box(g,'#ffb766',r*.978*Math.cos(a),-.265,r*.978*Math.sin(a),.046,.032,.145,.01).rotation.y=-a
    }
  }else if(n===1){
    cyl(g,wood,0,-.453,0,r,.745,r*.88,14)
    cyl(g,'#d5a344',0,-.124,0,r,.24,r,15)
    for(const h of [-.27,-.59])flatRing(g,'#ffcb77',0,h,0,r*.99,.061)
    for(let i=-3;i<=3;i++)box(g,i%2?'#f6c354':'#dc8c34',r*i*.256,.02,0,r*.23,.075,Math.sqrt(1-(i*.26)**2)*1.9*r)
  }else{
    cyl(g,'#88512c',0,-.32,0,r,.55,r*.9)
    cyl(g,'#225494',0,-.06,0,r,.141)
    for(const R of [.64,.9,1])flatRing(g,cGold,0,.008,0,r*R,.043)
    for(let i=0;i<16;i++){
      const a=i*TAU/16
      box(g,'#dea145',r*Math.cos(a),-.28,r*Math.sin(a),.35,.31,.27).rotation.y=-a
    }
  }
  bake(g,material)
  return g
}
function cottage(g,mat){
  cyl(g,'#71361e',0,1.39,0,1.65,2.78,1.76,20)
  cyl(g,'#b53329',0,3.28,0,.08,1.97,2.28,14)
  flatRing(g,cGold,0,2.35,0,2.16,.136)
  cyl(g,wood,0,4.76,0,.047,1.42)
  box(g,'#ff3825',.43,5.14,0,.91,.52,.046)
  box(g,cGold,0,1.093,1.62,1.49,2.23,.28,.14)
  box(g,'#fff2a2',0,1,1.72,1.21,2,.25)
  for(const s of [-1,1]){
    ball(g,'#ffd27e',s*1.24,1.34,1.19,.365,.365,.145)
    ring(g,wood,s*1.24,1.34,1.25,.407,.073)
    flower(g,s*1.99,0,1.45,1.6,'#ffb2a0')
  }
  bake(g,mat)
}
function trim(g,n,mat,occluders){
  for(let k=0;k<5;k++)for(const s of [-1,1]){
    const h=group(g,s*(7.9+Math.sin(5*k+s)*1.56),-2.4,-k*5.55)
    if(n===2){
      h.position.y=.3+Math.cos(k)*1.52
      const r=1.1+(k%3)*.47
      ring(h,'#b47b41',0,0,0,r,.16)
      for(let i=0;i<12;i++){
        const a=i*TAU/12
        box(h,'#df9940',r*Math.cos(a),r*Math.sin(a),0,.6,.22,.14).rotation.z=a
        if(i%3===0)rod(h,'#dfa453',[0,0,0],[r*Math.cos(a),r*Math.sin(a),0],.088)
      }
      h.rotation.y=-s*.55
    }else{
      cyl(h,n?'#708127':'#375729',0,-.27,0,.146,8.8,.35,10)
      for(let m=0;m<7;m++){
        const leaf=group(h,0,-2+m*.88,0)
        leaf.rotation.y=2*m;leaf.rotation.z=s*(.9+m*.045)
        ball(leaf,['#297040','#43822d','#85b23e'][m%3],0,.98,0,.52,1.62,.113)
        rod(leaf,'#b7c866',[0,.1,.107],[0,2.26,.074],.021)
      }
      if(n===1){
        ball(h,'#ed9e1e',0,3.69,0,.76,1.91,.76)
        for(let j=0;j<8;j++)flatRing(h,'#ffca32',0,2.48+j*.33,0,.63-Math.pow(j-3.5,2)*.014,.17)
      }else{
        flower(h,0,3.47,0,4.8,k%2?'#ffd535':'#ffe7bc')
        ball(h,'#63a135',0,-1.16,0,2.1,1.65,2.18)
      }
    }
  }
  for(const h of g.children){bake(h,mat,false);occluders.push(h)}
}
// Layer zero holds the shared world. Each player owns one additional layer.
function setView(camera,player=null){
  camera.layers.set(0)
  if(player!==1)camera.layers.enable(1)
  if(player!==0)camera.layers.enable(2)
}
export class Stage{
  constructor(canvas){
    this.orbit=new Orbit()
    const renderer=this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFSoftShadowMap
    renderer.autoClear=false
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(49,1,.15,125)
    this.canvas=canvas
    this.cloth=fabric()
    this.solid=painted()
    this.extras=[]
    this.bodies=[0,1].map(i=>{
      const g=group(this.scene)
      const rig=actor(g,i,this.cloth,this.solid)
      const shadow=ball(g,new T.MeshBasicMaterial({color:'#281007',transparent:true,opacity:.34,depthWrite:false}),0,0,0,.39,.013,.31)
      const dot=flatRing(g,new T.MeshBasicMaterial({color:palette[i]}),0,0,0,.43,.027)
      // Layers are not inherited, so tag the loaded GLB and fallback meshes too.
      const tag=()=>g.traverse(node=>node.layers.set(i+1))
      return {...rig,dot,shadow,ready:rig.ready.then(tag),backup(){rig.backup();tag()}}
    })
    const light=this.sun=new T.DirectionalLight('#fff0ce',2.3)
    this.nightLight=new T.Color("#899eff")
    light.castShadow=true
    Object.assign(light.shadow.camera,{left:-12,right:12,top:13,bottom:-13,near:1,far:62})
    light.shadow.mapSize.set(1024,1024);light.shadow.normalBias=.035;light.shadow.bias=-.0003
    const rim=new T.DirectionalLight('#fff7cf',1.48)
    rim.position.set(1,5,-7)
    this.scene.add(new T.HemisphereLight('#fffaee','#dabcaf',1.56),light,light.target,rim)
    const base=new T.BufferGeometry()
    base.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:280},()=>[Math.random()*22-11,Math.random()*8-2,-Math.random()*34]).flat(),3))
    this.sparks=new T.Points(base,new T.PointsMaterial({size:.058,color:'#fff8aa',opacity:.79,transparent:true}))
    this.scene.add(this.sparks)
    this.fx=Array.from({length:68},(_,i)=>box(this.scene,['#ffbf2e','#fff8b6','#ff6659'][i%3],0,-30,0,.072,.116,.04))
    this.idx=0
    this.focus=[null,null,null]
  }
  burst(p,count){
    if(!p)return
    for(let i=0;i<count;i++){
      const m=this.fx[this.idx++%this.fx.length]
      m.layers.set(p.id===0||p.id===1?p.id+1:0)
      m.position.set(p.x,(p.y||0)+.4,-p.d)
      m.userData={life:.47+Math.random()*.5,vx:Math.random()*6-3,vy:Math.random()*5+2,vz:Math.random()*6-3}
    }
  }
  init(w){
    if(this.course){
      this.scene.remove(this.course)
      this.course.traverse(m=>{if(m.userData.baked)m.geometry.dispose()})
      this.extras.forEach(m=>m.dispose());this.extras=[]
    }
    const base=this.course=group(this.scene),mat=this.solid,n=w.n
    const extra=m=>{this.extras.push(m);return m}
    const neon=c=>extra(new T.MeshBasicMaterial({color:c}))
    const assets=new Map()
    this.anim=[]
    this.orbit.reset()
    this.fade=[]
    for(const m of this.fx)m.userData.life=0
    this.occluders=[]
    this.prepareView=valley({scene:this.scene,root:base,w,mat,extra,anim:this.anim})
    this.focus=[null,null,null]
    this.split=false
    this.intro=n<3?1:0
    this.launched=false
    if(w.isles){
      harbor({root:base,w,extra,neon,mat,cloth:this.cloth,anim:this.anim,occluders:this.occluders})
      base.traverse(m=>{if(m.isMesh&&m.geometry.attributes.color)m.userData.baked=true})
      return
    }
    if(n>=3){
      const build=n>=7?drawStory:encounters
      build({root:base,w,neon,mat,extra,cloth:this.cloth,anim:this.anim,camera:this.camera})
      const glass=new Map()
      base.traverse(g=>{
        if(!g.userData.radius)return
        const pieces=[]
        g.traverse(m=>{
          if(!m.isMesh)return
          const original=m.material
          if(!glass.has(original)){
            const faded=extra(original.clone())
            faded.transparent=true;faded.opacity=.15;faded.depthWrite=false
            glass.set(original,faded)
          }
          pieces.push([m,original,glass.get(original)])
        })
        this.fade.push({g,pieces})
      })
      base.traverse(m=>{if(m.isMesh&&m.geometry.attributes.color)m.userData.baked=true})
      return
    }
    const vine=group(base)
    trim(vine,n,mat,this.occluders)
    for(let i=1;i<3;i++){
      const v=vine.clone();v.position.z=-i*26;base.add(v)
      this.occluders.push(...v.children)
    }
    for(const f of w.floors){
      if(f.type==='dial')continue
      const key=f.type+f.r
      if(!assets.has(key))assets.set(key,island(f,n,mat))
      const obj=assets.get(key).clone()
      base.add(obj)
      const mesh=obj.children[0]
      if(f.type==='cap'||n===2&&f.type!=='bank')mesh.material=extra(this.solid.clone())
      this.anim.push(()=>{
        obj.position.set(f.x,f.y-(1-f.alpha)*.5,-f.d)
        if(mesh.material!==mat){
          mesh.material.transparent=f.alpha<1;mesh.material.opacity=f.alpha;mesh.material.depthWrite=f.alpha>=1
          mesh.castShadow=f.live
          mesh.material.color.set(f.timer>1.27&&f.live?'#ff8070':'#ffffff')
        }
      })
    }
    for(const q of w.rounds){
      if(n===0)leafRide(base,w,q,this.solid,neon,this.anim)
      for(const pad of q.pads){
        const g=group(base,pad.x,pad.f.y+.03,-pad.d),color=palette[pad.id]
        const disk=cyl(g,color,0,.045,0,.97,.092)
        const light=neon(color)
        flatRing(g,light,0,.128,0,1.012,.06)
        flatRing(g,'#ffebbb',0,.108,0,.78,.026)
        const marker=group(g)
        const m=box(marker,light,0,0,0,.39,.39,.13);m.rotation.z=.785
        this.anim.push(()=>{
          g.visible=w.index===q.j
          disk.scale.y=pad.lit?.035:.092
          light.color.set(pad.lit?'#a2ffbd':color)
          marker.position.y=1.19+.13*Math.sin(w.t*4)
          marker.visible=!pad.near&&!q.done
        })
      }
      if(n===1){
        for(let i=0;i<2;i++){
          const f=q.paths[i][2],item=group(base)
          ball(item,'#efa120',0,0,0,.236,.555,.236)
          for(let j=-2;j<=2;j++)flatRing(item,'#ffdb44',0,j*.16,0,.205-j*j*.01,.062)
          for(const s of [-1,1])ball(item,'#559027',s*.178,-.267,0,.112,.321,.159).rotation.z=-s*.6
          flatRing(item,palette[i],0,-.68,0,.54,.07)
          const corn=bake(item,mat)
          this.anim.push(()=>{
            const owner=q.exchanged?1-i:i,p=w.players[owner],loaded=q.loaded[i]
            const pass=q.pass&&!q.exchanged
            corn.layers.set(loaded&&!pass?owner+1:0)
            item.visible=!q.done
            item.position.set(loaded?p.x:f.x,loaded?p.y+3.05:f.y+1+.13*Math.sin(w.t*4),loaded?-p.d:-f.d)
            if(pass){
              const u=q.pass/.96
              item.position.set(f.x*(1-2*u),f.y+2.8+1.28*Math.sin(pi*u),-f.d+(i?1:-1)*Math.sin(pi*u))
              item.rotation.z=2*pi*u
            }
            item.rotation.y=w.t;item.scale.setScalar(loaded?.65:1)
          })
        }
        const g=group(base),flap=bird(g,this.cloth)
        const trail=box(base,extra(new T.MeshBasicMaterial({color:'#ff532e',transparent:true,opacity:.4})),0,.938,-q.start-17,12,.04,.42)
        this.anim.push(()=>{
          const b=birdPos(w,q)
          g.visible=trail.visible=q.j===w.index&&!q.done
          g.position.set(b.x,b.y,-b.d);g.rotation.y=q.j===1?-pi/2:pi/2
          trail.material.opacity=.12+.43*Math.max(0,Math.sin(w.t*7))
          flap(w.t)
        })
      }
      if(n===2){
        const dial=group(base,0,.34,-q.start-13)
        cyl(dial,blue,0,0,0,5.6,.24)
        for(const r of [1.08,4.57,5.48])flatRing(dial,cGold,0,.15,0,r,.08)
        for(let j=0;j<24;j++){
          const a=j*pi/12
          box(dial,'#ffce69',5.02*Math.cos(a),.15,5.02*Math.sin(a),j%3?.28:.59,.086,.118).rotation.y=-a
        }
        bake(dial,mat)
        const hand=group(dial,0,1.18,0)
        box(hand,neon('#ff4e36'),0,0,0,10.89,.16,.2)
        const light=neon('#ff9123')
        cyl(dial,'#be762c',0,.74,0,.74,1.53)
        ball(dial,light,0,1.5,0,.63,.33,.63)
        flatRing(dial,light,0,1.49,0,.79,.056)
        this.anim.push(()=>{
          light.color.set(q.freeze?'#50faff':q.done?'#ffd04a':green(w,q)?'#68ff74':'#ff422d')
          hand.children[0].material.color.set(q.freeze?'#5bfaff':'#ff4e36')
          hand.rotation.y=phase(w,q)*TAU
          hand.visible=!q.done
        })
      }
    }
    for(const s of w.stars){
      const item=star(base,mat)
      this.anim.push(()=>{
        item.visible=!s.hit;item.position.set(s.f.x+s.offset,s.f.y+1.01+.16*Math.sin(w.t*2.5),-s.f.d)
        item.rotation.y=w.t*2.84
      })
    }
    const house=group(base,0,.04,-80)
    cottage(house,mat);this.occluders.push(house)
    base.traverse(m=>{if(m.isMesh&&m.geometry.attributes.color)m.userData.baked=true})
  }
  aimCamera(center,idx,len,angle,players){
    const cam=this.camera
    this.orbit.pose(cam,idx,center,len,angle,players)
    const dir=cam.position.clone().sub(center).normalize(),delta=new T.Vector3()
    for(const h of this.occluders){
      delta.copy(h.position).add(h.parent.position).sub(center)
      if(h.userData.gate&&players.some(p=>Math.hypot(p.x-h.position.x,p.d+h.position.z)<2.03)){
        h.visible=false;continue
      }
      const along=delta.dot(dir)
      h.visible=along<=.8||delta.addScaledVector(dir,-along).length()>(h.userData.gate?3.7:6.4)
    }
    this.prepareView(cam,center)
  }
  draw(w,dt,manual){
    const {canvas,renderer,camera,scene}=this
    const W=innerWidth,H=innerHeight
    if(this.W!==W||this.H!==H){
      this.W=W;this.H=H
      renderer.setPixelRatio(Math.min(1.65,devicePixelRatio,1980/W))
      renderer.setSize(W,H,false)
    }
    const [a,b]=w.players,mid=(a.d+b.d)/2
    const spread=Math.hypot(a.x-b.x,a.d-b.d)
    const split=(w.n<3||w.isles===true)&&(manual===1||manual===0&&spread>(this.split?6.2:8.1))
    if(split!==this.split)this.focus.fill(null)
    this.split=split
    this.orbit.layout(split)
    if(split||this.orbit.used||w.players.some(p=>p.walk>.015||!p.on))this.launched=true
    if(this.launched)this.intro*=Math.exp(-6.4*dt)
    // Refresh shadows for each view so hidden players don't cast stray shadows.
    renderer.shadowMap.autoUpdate=false
    for(const fn of this.anim)fn()
    for(const p of w.players){
      const {shadow,dot,animate}=this.bodies[p.id]
      animate(p,w.t,w,dt)
      const floor=w.floors.find(f=>f.live&&inside(p,f)&&p.y>=f.y-.05)
      shadow.visible=dot.visible=!!floor
      if(floor){shadow.position.set(p.x,floor.y+.091,-p.d);dot.position.copy(shadow.position)}
    }
    for(const m of this.fx){
      const f=m.userData;f.life-=dt;m.visible=f.life>0
      if(m.visible){m.position.x+=dt*f.vx;m.position.z+=dt*f.vz;m.position.y+=dt*f.vy;f.vy-=10*dt;m.rotation.z+=dt*5}
    }
    this.sun.intensity=2.3-1.42*(w.dusk||0)
    this.sun.color.set('#fff0ce').lerp(this.nightLight,.85*(w.dusk||0))
    this.sun.position.set(-9,19,9-mid);this.sun.target.position.set(0,0,-mid)
    this.sparks.position.z=-mid+6;this.sparks.position.y=.43*Math.sin(w.t)
    if(w.n>=3&&!w.isles){
      this.split=false
      setView(camera)
      renderer.shadowMap.needsUpdate=true
      camera.aspect=W/H;camera.updateProjectionMatrix()
      const flying=w.n===4
      const dist=w.n===7?Math.max(12.9,19.6/camera.aspect+1.8):
        w.n===8?Math.max(15.1,25.3/camera.aspect+1.25):Math.max(flying?15.6:17.5,(flying?21:20)/camera.aspect+2)
      const y=w.n===7?1.56:w.n===8?2:flying?3.95:1.68,z=flying?0:-.95
      const pitch=w.n>=7?.128:flying?0:.619
      const zoom=clamp((1-this.orbit.rigs[2].range)/.42,0,1)
      const target=new T.Vector3(0,y,z)
      const focus=new T.Vector3((a.x+b.x)*.5,(a.y+b.y)*.5+.9,-mid)
      target.lerp(focus,zoom)
      if(this.focus[2])target.copy(this.focus[2].lerp(target,1-Math.exp(-7*dt)))
      this.focus[2]=target
      this.aimCamera(target,2,dist,pitch,w.players)
      const eye=camera.position,ray=new T.Vector3(),delta=new T.Vector3()
      for(const {g,pieces} of this.fade){
        const hide=(w.n!==8||eye.z<1)&&w.players.some(p=>{
          ray.set(p.x,p.y+.86,-p.d).sub(eye)
          delta.copy(g.position).sub(eye)
          const t=ray.dot(delta)/ray.lengthSq()
          return t>0&&t<.98&&delta.addScaledVector(ray,-t).length()<g.userData.radius
        })
        for(const [m,solid,faded] of pieces)m.material=hide?faded:solid
      }
      renderer.setScissorTest(false);renderer.setViewport(0,0,W,H)
      renderer.clear();renderer.render(scene,camera)
      return
    }
    renderer.setScissorTest(true)
    for(let i=0;i<(this.split?2:1);i++){
      const idx=this.split?i:2,p=w.players[i],portrait=W<=H
      setView(camera,this.split?i:null)
      renderer.shadowMap.needsUpdate=true
      const width=this.split&&!portrait?W/2:W,height=this.split&&portrait?H/2:H
      const x0=portrait?0:width*i,y0=this.split&&portrait?(1-i)*height:0
      const aspect=width/height
      const X=this.split?p.x*(w.isles?1:.84):(a.x+b.x)*.5,D=this.split?p.d:mid
      const Y=this.split?p.y:(a.y+b.y)/2
      const gap=this.split?0:Math.abs(a.d-b.d)
      const intro=this.split?0:this.intro
      const turn=this.orbit.rigs[idx].angle
      const side=this.split?0:Math.abs((a.x-b.x)*Math.cos(turn)+(a.d-b.d)*Math.sin(turn))
      const finale=w.isles?clamp(w.fanfare*1.12,0,1):0
      const observatory=w.isles?clamp((D-7)/4,0,1):0
      const drums=w.isles?clamp((-X-7)/4,0,1):0
      const distance=T.MathUtils.lerp(Math.max(10.8,this.split?8.55/aspect:(side+5)/(.77*aspect),8.7+1.13*gap),Math.max(6.85,6.46/aspect),intro)
      const lead=w.isles?1.28:Math.max(.2,2.32-gap*.32)-1.91*intro
      const riding=this.split?p.ride:a.ride||b.ride
      const dest=new T.Vector3(X-lead*Math.sin(turn),riding?Y+.44:clamp(Y,0,1.67)*.49+.53+.52*intro,-D-lead*Math.cos(turn))
      if(w.isles){
        dest.y=1.04+1.51*finale+observatory*.85+drums*1.42+Math.max(Y,0)*.27
        this.sun.position.x=X-9;this.sun.target.position.x=X
        this.sparks.position.set(X,this.sparks.position.y,-D+5)
      }
      if(!this.focus[idx])this.focus[idx]=dest
      const center=this.focus[idx].lerp(dest,1-Math.exp(-9*dt))
      camera.aspect=aspect;camera.updateProjectionMatrix()
      const angle=w.isles?.51-observatory*.23-drums*.22-finale*.31:.667-.35*intro
      this.aimCamera(center,idx,distance,angle,this.split?[p]:w.players)
      renderer.setViewport(x0,y0,width,height);renderer.setScissor(x0,y0,width,height)
      renderer.clear();renderer.render(scene,camera)
    }
    renderer.setScissorTest(false)
  }
}
