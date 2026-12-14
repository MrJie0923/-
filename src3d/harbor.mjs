import * as T from 'three'
import {group,ball,cyl,box,rod,ring,flatRing,flower,bake,star,palette} from './sculpt.mjs'
import {song} from './isles.mjs'
const {PI:pi,cos,sin}=Math, tau=pi*2
const gold='#ffbd38',sun='#ffe290',red='#e73c2f',oak='#8f4426',cedar='#bc6335',teal='#078881',blue='#103452',cream='#fff1bb'
const bunting=[red,gold,teal,cream]
function lantern(g,x,z,h){
  cyl(g,oak,x,h*.5,z,.065,h,.105,10)
  cyl(g,teal,x,.17,z,.15,.38,.19,10)
  for(const d of [-1,1])cyl(g,gold,x,h+d*.22,z,.18,.095,.18,10)
  ball(g,'#ff9b24',x,h,z,.237,.254,.237)
  ball(g,cream,x,h,z,.19,.27,.19)
  cyl(g,teal,x,h+.32,z,.03,.19,.295,8)
}
function bell(parent,mat,x,y,z){
  const b=group(parent,x,y,z)
  ring(b,oak,0,.39,0,.14,.045)
  ball(b,gold,0,.09,0,.31,.32,.31)
  cyl(b,gold,0,-.078,0,.29,.41,.42)
  flatRing(b,sun,0,-.26,0,.414,.046)
  flatRing(b,red,0,-.11,0,.373,.037)
  ball(b,oak,0,-.37,0,.13)
  bake(b,mat);return b
}
function turf(root,mat,cloth,w){
  const bouquet=group(root)
  for(let i=0;i<4;i++){
    const x=cos(i*2.4)*.34,z=sin(i*2.4)*.27
    flower(bouquet,x,0,z,.78+i*.135,[cream,red,gold,'#ff88aa'][i])
    ball(bouquet,'#39802e',x,.12,z,.094,.3,.095).rotation.z=cos(i*3)*.92
  }
  bake(bouquet,mat,false)
  for(const {x,d,r,id} of w.islands){
    const land=group(root,x,0,-d),garden=group(root,x,0,-d)
    cyl(land,oak,0,-3,0,r-.16,5.6,r*.75,64)
    cyl(land,cedar,0,-.64,0,r-.04,.76,r-.16,64)
    flatRing(land,gold,0,-.93,0,r-.13,.07)
    cyl(land,'#428434',0,-.29,0,r,.49,r,64)
    cyl(land,['#9fbe37','#7ebe42','#48ac76','#8abe3d'][id],0,-.12,0,r,.24,r+.04,72)
    for(let k=0;k<48;k++){
      const a=k*tau/48,C=cos(a),S=sin(a)
      ball(garden,k%2?'#59972c':'#6daa2c',C*(r-.18),-.23,S*(r-.18),.43,.2+.24*sin(k*4)**2,.39)
      if(k%3!==1)continue
      const u=x+C*(r-.34),v=-d+S*(r-.34)
      if((Math.abs(u)<2&&v<0)||(Math.abs(v)<2&&Math.abs(u)<10))continue
      const bush=bouquet.clone();bush.position.set(u,0,v);bush.rotation.y=k*5.12;root.add(bush)
      ball(garden,'#2f863f',C*(r-.14),.095,S*(r-.14),.4,.32,.49)
    }
    bake(garden,mat,false);bake(land,cloth,false)
  }
  root.remove(bouquet)
}
function bridges(root,mat,occluders){
  for(const ang of [0,pi/2,-pi/2]){
    const g=group(root);g.rotation.y=ang
    for(let k=0;k<11;k++){
      const z=-4.7-.435*k
      box(g,[cedar,'#da8341','#cb703b'][k%3],0,-.088,z,3.05,.193,.426,.035)
      for(const s of [-1,1])cyl(g,oak,s*1.21,.018,z,.047,.02,.047,8)
    }
    for(const s of [-1,1]){
      for(const z of [-5.21,-8.4])lantern(g,s*1.53,z,1.27)
      for(let k=0;k<8;k++){
        const pos=j=>[s*1.53,.88-.29*sin(pi*j/8),-5.21-.399*j]
        rod(g,sun,pos(k),pos(k+1),.046)
      }
      box(g,oak,s*1.26,-.29,-6.9,.27,.33,5.12)
      for(let k=0;k<4;k++)ball(g,cream,s*1.52,.72,-5.6-k*.78,.075)
    }
    bake(g,mat)
    // Separate flag garlands can be culled if the camera moves behind one.
    const gate=group(root,-6.82*sin(ang),0,-6.82*cos(ang));gate.rotation.y=ang
    for(const s of [-1,1]){
      cyl(gate,oak,s*1.78,1.81,0,.055,4.1,.09,10)
      ball(gate,gold,s*1.78,3.91,0,.14)
    }
    const at=k=>[-1.78+k*.356,3.81-.42*sin(k*pi/10),0]
    for(let k=0;k<10;k++){
      rod(gate,oak,at(k),at(k+1),.019)
      const [x,y]=at(k+.5)
      cyl(gate,bunting[k%4],x,y-.2,0,.173,.436,.005,4).rotation.y=0
    }
    gate.userData.gate=true
    bake(gate,mat);occluders.push(gate)
  }
}
function plaza(root,w,mat,anim,neon){
  const g=group(root)
  for(const ang of [0,pi/2,-pi/2]){
    const path=group(g);path.rotation.y=ang
    for(let k=0;k<5;k++)ball(path,k%2?'#d79c54':'#e9bb72',cos(k*pi)*.26,.002,-2.41-.47*k,.42,.023,.2)
  }
  cyl(g,oak,0,.013,0,2.56,.026,2.56,48)
  cyl(g,teal,0,.031,0,2.43,.015,2.43,48)
  for(const r of [2.49,2.28,1.23,.38])flatRing(g,sun,0,.036,0,r,.026)
  for(let k=0;k<16;k++){
    const ray=group(g);ray.rotation.y=k*pi/8
    const n=k%4===0?2.03:k%2?1.03:1.55
    cyl(ray,k%2?gold:cream,0,.046,-n/2,.012,n,.295,4).scale.z=.00069
    ray.children[0].rotation.x=-pi/2
    ball(ray,cream,0,.044,-2.154,.056,.023,.056)
  }
  bake(g,mat,false)
  for(const [i,p] of w.finalPads.entries()){
    const halo=flatRing(root,neon(palette[i]),p.x,.072,0,.72,.064)
    const light=flatRing(root,neon(cream),p.x,.079,0,.62,.044)
    anim.push(()=>{
      halo.visible=light.visible=w.index===3
      light.scale.setScalar(.82+.16*cos(w.t*5))
    })
  }
  const fill=cyl(root,neon('#fffaaa'),0,.065,0,.36,.03)
  anim.push(()=>{fill.scale.setScalar(.36*w.finish);fill.scale.y=.02})
  for(let i=0;i<3;i++){
    const a=(i-1)*pi*.5,b=bell(root,mat,sin(a)*3.57,1,-cos(a)*3.57)
    anim.push(()=>{b.visible=w.stars[i].hit;b.position.y=1.07+.18*sin(w.t*3+i);b.rotation.z=.21*cos(w.t*4+i)})
  }
}
function mill(root,mat,anim,w,occluders){
  const g=group(root,-13,0,-5.12),body=group(g)
  cyl(body,cream,0,1.44,0,.99,5.76,1.59,18)
  for(const y of [.32,3.95])cyl(body,teal,0,y,0,y>1?1.22:1.49,.24)
  cyl(body,red,0,5.3,0,.11,2.04,1.6,16)
  ball(body,gold,0,6.43,0,.22)
  for(const s of [-1,1]){
    box(body,oak,s*.56,1.58,1.18,.54,.78,.14)
    box(body,sun,s*.56,1.58,1.265,.39,.61,.055)
  }
  bake(body,mat);occluders.push(g)
  const rotor=group(g,0,4.1,1.59)
  for(let k=0;k<4;k++){
    const sail=group(rotor);sail.rotation.z=k*pi/2
    box(sail,oak,0,1.22,0,.122,2.65,.123)
    box(sail,teal,.26,1.61,0,.47,1.76,.08)
    for(let i=0;i<5;i++)box(sail,sun,.25,.88+i*.36,.05,.52,.073,.04,.018)
  }
  ball(rotor,red,0,0,.09,.33);ball(rotor,gold,0,0,.28,.21)
  bake(rotor,mat);anim.push(()=>rotor.rotation.z=w.t*.73)
}
function pads(root,w,mat,anim,neon){
  const g=group(root),shine=neon('#fffca3'),mint=neon('#8affef')
  function pad(p,i,r){
    cyl(g,oak,p.x,.015,-p.d,r+.1,.035)
    cyl(g,palette[i],p.x,.034,-p.d,r,.04)
    flatRing(g,cream,p.x,.054,-p.d,r*.9,.026)
    for(let j=0;j<12;j++)ball(g,sun,p.x+r*.74*cos(j*pi/6),.059,-p.d+r*.74*sin(j*pi/6),.042,.021,.042)
  }
  w.drums.forEach((p,i)=>{
    pad(p,i,1.06)
    const b=bell(root,mat,p.x,5.36,-p.d)
    const pulse=flatRing(root,shine,p.x,.065,-p.d,1.1,.05)
    anim.push(()=>{
      b.visible=i===0?w.chime<2:w.chime===0
      b.rotation.z=.22*sin(w.t*3+i);b.position.y=5.21+.14*sin(w.t*2+i)
      pulse.visible=i===w.chime;pulse.scale.setScalar(1.16+.12*sin(w.t*6))
    })
  })
  w.notes.forEach((p,k)=>{
    pad(p,k>>1,.79)
    for(let j=0;j<8;j++){
      const a=j*pi/4
      ball(g,k<2?'#ffdf5d':'#ff8193',p.x+cos(a)*.85,.02,-p.d+sin(a)*.85,.37,.051,.24).rotation.y=-a
    }
    const active=group(root,p.x,0,-p.d)
    flatRing(active,mint,0,.085,0,1.18,.078)
    const note=group(active,0,2.38,0)
    ball(note,shine,-.1,0,0,.21,.133,.115)
    rod(note,shine,[.06,0,0],[.06,.54,0],.045)
    rod(note,shine,[.06,.54,0],[.31,.43,0],.073)
    anim.push(()=>{
      active.visible=song[w.melody]===k
      note.position.y=2.32+sin(4*w.t)*.16
      note.rotation.y=w.t*1.7
    })
  })
  w.scopes.forEach((p,i)=>{
    pad(p,i,.97)
    const lock=flatRing(root,mint,p.x,.073,-p.d,1.04,.051)
    anim.push(()=>lock.visible=w.grips[i])
  })
  bake(g,mat,false)
}

function organ(root,mat,w,anim,occluders){
  const g=group(root,13,0,-4.35)
  occluders.push(g)
  const stand=group(g)
  box(stand,oak,0,.46,0,5.42,1.46,1.48)
  box(stand,red,0,1.15,0,5.73,.21,1.62)
  for(let k=0;k<14;k++){
    const x=(k-6.5)*.36
    box(stand,cream,x,.83,.82,.34,.68,.19,.035)
    if(k%7!==2&&k%7!==6)box(stand,blue,x+.18,.975,.94,.19,.39,.095,.025)
  }
  for(let k=0;k<11;k++){
    const x=(k-5)*.47,h=3+cos(x*2.32)*1.06
    cyl(stand,k%2?gold:teal,x,h/2+.7,0,.21,h)
    cyl(stand,sun,x,h+.68,0,.34,.5,.19)
    cyl(stand,oak,x,h+.934,0,.294,.02)
    flatRing(stand,gold,x,h+.94,0,.336,.047)
    flower(stand,x,h+.94,0,1.32,k%2?cream:'#ff7182')
  }
  bake(stand,mat)
  for(let i=0;i<6;i++){
    const light=star(g,mat)
    light.position.set((i-2.5)*.83,1.69,.6);light.scale.setScalar(.51)
    anim.push(()=>{light.visible=i<w.melody;light.rotation.y=w.t*2+i})
  }
}
function observatory(root,w,mat,anim,neon,occluders){
  const panel=group(root,0,2.65,-16.3),g=group(panel)
  occluders.push(panel)
  box(g,oak,0,0,-.24,5.97,3.86,.47,.22)
  box(g,gold,0,0,-.15,5.78,3.66,.42,.19)
  box(g,blue,0,0,-.07,5.56,3.47,.34,.13)
  for(const s of [-1,1]){
    cyl(g,oak,s*2.36,-2.16,0,.13,1.32)
    cyl(g,teal,s*2.36,-2.48,0,.19,.47)
    ball(g,gold,s*2.36,1.99,0,.19)
  }
  for(let k=0;k<86;k++)ball(g,k%3?'#9ed6ee':sun,cos(4.8*k)*2.56,sin(k*3.48)*1.48,.11,.024)
  bake(g,mat)
  const white=neon(cream),aqua=neon('#3fffe2'),aim=group(panel)
  const sight=ring(aim,white,0,0,0,.39,.033)
  for(const s of [-1,1]){
    box(aim,white,.44*s,0,0,.19,.04,.04)
    box(aim,white,0,.44*s,0,.04,.19,.04)
  }
  const charge=ring(aim,aqua,0,0,.02,.3,.042)
  anim.push(()=>{
    aim.visible=w.locks<3
    aim.position.set(w.scope.x,w.scope.d,.68)
    sight.material=w.charge>0?aqua:white;charge.scale.setScalar(.3*w.charge)
  })
  w.targets.forEach(({x,d},i)=>{
    const light=star(panel,mat);light.position.set(x,d,.27)
    const done=ring(panel,aqua,x,d,.32,.24,.025)
    anim.push(()=>{
      done.visible=i<w.locks
      light.scale.setScalar(i===w.locks?.44+.06*sin(w.t*4):i<w.locks?.33:.14)
    })
  })
  for(const s of [-1,1]){
    const telescope=group(root,s*3.21,0,-13.34),scope=group(telescope)
    for(let i=0;i<3;i++)rod(telescope,oak,[.39*cos(i*tau/3),0,.39*sin(i*tau/3)],[0,1.12,0],.054)
    ball(telescope,gold,0,1.13,0,.17)
    rod(scope,blue,[0,1,.48],[0,1.57,-.52],.183)
    rod(scope,gold,[0,1.48,-.38],[0,1.66,-.62],.25)
    rod(scope,teal,[0,.97,.54],[0,1.09,.34],.144)
    scope.rotation.y=.47*s;bake(telescope,mat);occluders.push(telescope)
  }
}
function wisps(root,w,anim,neon){
  const glow=neon('#fffc74'),white=neon('#fff9df')
  w.wisps.forEach((p,i)=>{
    const light=group(root,p.x,p.y,-p.d)
    ball(light,glow,0,0,0,.146,.185,.14)
    ring(light,glow,0,0,0,.35,.017)
    const wings=[-1,1].map(s=>ball(light,white,s*.19,.106,0,.144,.077,.046))
    const spot=flatRing(root,glow,p.x,.05,-p.d,.25,.028)
    anim.push(()=>{
      spot.visible=!p.hit
      if(p.hit){
        const a=w.t*2.3+i*2.4,owner=w.players[p.owner]
        light.scale.setScalar(.49)
        const r=w.fanfare?1.68:.78
        light.position.set(owner.x+r*cos(a),1.48+owner.y+.23*sin(a*2)+w.fanfare*.71,-owner.d+r*sin(a))
        if(!light.userData.tagged){light.traverse(m=>m.layers.set(p.owner+1));light.userData.tagged=true}
      }else light.position.y=p.y+.135*sin(w.t*3+i)
      light.rotation.y=.78*sin(w.t*2+i)
      wings.forEach((wing,k)=>wing.rotation.z=(k?1:-1)*(.5+sin(w.t*23)*.64))
    })
  })
}
// A single dynamic point cloud for every spark and the trails behind it.
function fireworks(root,w,anim,extra){
  const rounds=7,spokes=56,trail=7
  const positions=new Float32Array(rounds*spokes*trail*3),colors=new Float32Array(positions.length)
  const geo=extra(new T.BufferGeometry())
  geo.setAttribute('position',new T.BufferAttribute(positions,3))
  geo.setAttribute('color',new T.BufferAttribute(colors,3))
  const material=extra(new T.PointsMaterial({size:.087,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  const cloud=new T.Points(geo,material)
  cloud.frustumCulled=false;root.add(cloud)
  const dyes=['#ffad36','#ff5684','#72fff4','#fff282','#b79aff','#ff9260','#ffeb80'].map(c=>new T.Color(c))
  const rays=Array.from({length:spokes},(_,i)=>{
    const a=i*2.39996,z=1-2*i/spokes,r=Math.sqrt(1-z*z)
    return [cos(a)*r,sin(a)*r,z]
  })
  anim.push(()=>{
    cloud.visible=!!w.fanfare
    if(!cloud.visible)return
    let k=0
    for(let b=0;b<rounds;b++){
      const t=w.fanfare-.3-b*.57
      if(t<0||t>1.64)continue
      const x=[-3.7,3.7,0][b%3],y=b%3===2?5.28:4.21
      for(const [dx,dy,dz] of rays)for(let s=0;s<trail;s++){
        const age=t-s*.023
        if(age<0)continue
        const radius=2.57*(1-Math.exp(-age*2.8))
        const power=Math.max(0,1-age/1.49)*(1-s/trail)
        positions[k]=x+radius*dx;positions[k+1]=y+radius*dy-age*age*1.19;positions[k+2]=-2.3+radius*dz
        const dye=dyes[b]
        colors[k++]=power*dye.r;colors[k++]=power*dye.g;colors[k++]=power*dye.b
      }
    }
    geo.setDrawRange(0,k/3)
    geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true
  })
}
export function harbor({root,w,extra,mat,cloth,neon,anim,occluders}){
  turf(root,mat,cloth,w)
  bridges(root,mat,occluders)
  plaza(root,w,mat,anim,neon)
  mill(root,mat,anim,w,occluders)
  pads(root,w,mat,anim,neon)
  organ(root,mat,w,anim,occluders)
  observatory(root,w,mat,anim,neon,occluders)
  wisps(root,w,anim,neon)
  fireworks(root,w,anim,extra)
}
