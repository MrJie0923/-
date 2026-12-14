import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const pi=Math.PI
const shared=new Map()
export const palette=['#ffc233','#f24144']
function geo(key,f){if(!shared.has(key))shared.set(key,f());return shared.get(key)}
function place(parent,child,x,y,z){
  child.position.set(x,y,z);parent.add(child);return child
}
export function group(parent,x=0,y=0,z=0){return place(parent,new T.Group(),x,y,z)}
function part(p,g,c,x,y,z,sx,sy,sz){
  const m=new T.Mesh(g,c instanceof T.Material?c:geo(c,()=>new T.MeshStandardMaterial({color:c,roughness:.81})))
  m.scale.set(sx,sy,sz);return place(p,m,x,y,z)
}
export function ball(p,c,x,y,z,a,b=a,d=a){
  return part(p,geo('ball',()=>new T.SphereGeometry(1,16,11)),c,x,y,z,a,b,d)
}
export function box(p,c,x,y,z,a,b,d,r=.09){
  return part(p,geo([a,b,d,r].join(','),()=>new RoundedBoxGeometry(a,b,d,2,r)),c,x,y,z,1,1,1)
}
export function cyl(p,c,x,y,z,a,b,d=a,n=36){
  const ratio=Math.round(1000*d/a)/1000
  return part(p,geo('c'+ratio+':'+n,()=>new T.CylinderGeometry(1,ratio,1,n)),c,x,y,z,a,b,a)
}
export function ring(p,c,x,y,z,r,t){
  return part(p,geo('o'+Math.round(t/r*1000),()=>new T.TorusGeometry(1,t/r,8,44)),c,x,y,z,r,r,r)
}
export function flatRing(...args){const m=ring(...args);m.rotation.x=-pi/2;return m}
export function rod(p,c,a,b,r){
  const start=new T.Vector3(...a),end=new T.Vector3(...b)
  const middle=start.clone().lerp(end,.5)
  const m=cyl(p,c,middle.x,middle.y,middle.z,r,start.distanceTo(end),r,9)
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize())
  return m
}
// Bake the painted pieces of each rigid part into one mesh. Moving joints stay independent.
export function bake(g,material,shadow=true){
  const parts=[]
  g.updateWorldMatrix(true,true)
  const inv=g.matrixWorld.clone().invert()
  g.traverse(m=>{
    if(!m.isMesh)return
    const a=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
    a.applyMatrix4(inv.clone().multiply(m.matrixWorld))
    if(material.userData.planar){
      const {position:v,uv}=a.attributes
      for(let i=0;i<v.count;i++)uv.setXY(i,v.getX(i)*.38+v.getY(i)*.12,v.getZ(i)*.38+v.getY(i)*.31)
    }
    const colors=new Float32Array(a.attributes.position.count*3)
    const color=m.material.color
    for(let i=0;i<colors.length;i+=3)color.toArray(colors,i)
    a.setAttribute('color',new T.BufferAttribute(colors,3))
    parts.push(a)
  })
  g.clear()
  const mesh=new T.Mesh(mergeGeometries(parts),material)
  mesh.castShadow=shadow;mesh.receiveShadow=true
  g.add(mesh);parts.forEach(a=>a.dispose())
  return mesh
}
export function fabric(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=384
  const c=canvas.getContext('2d')
  c.fillStyle='#ded7cb';c.fillRect(0,0,384,384)
  for(let x=0;x<384;x+=12)for(let y=-16;y<=384;y+=16)for(const s of [-1,1]){
    c.fillStyle=s>0?'#f9f6f0':'#ffffff'
    c.beginPath();c.ellipse(x+6+s*2.9,y,2.6,8.5,s*.36,0,2*pi);c.fill()
  }
  const t=new T.CanvasTexture(canvas)
  t.wrapS=t.wrapT=T.RepeatWrapping
  return new T.MeshStandardMaterial({vertexColors:true,map:t,bumpMap:t,bumpScale:.028,roughness:.97})
}
export function painted(){
  const c=document.createElement('canvas');c.width=c.height=512
  const cx=c.getContext('2d')
  cx.fillStyle='#e4dfd8';cx.fillRect(0,0,512,512)
  for(let j=0;j<30000;j++){
    const x=Math.random()*512,y=Math.random()*512
    cx.strokeStyle=j%2?'#fffcebc4':'#45260336'
    cx.beginPath();cx.lineWidth=Math.random()*2+.32
    cx.moveTo(x,y);cx.lineTo(x+Math.random()*6-3,y+Math.random()*10);cx.stroke()
  }
  const t=new T.CanvasTexture(c)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
  const m=new T.MeshStandardMaterial({vertexColors:true,map:t,bumpMap:t,bumpScale:.022,roughness:.87})
  m.userData.planar=true
  return m
}
function petal(p,c,x,y,z,k){
  const b=ball(p,c,x,y,z,.055,.255,.072);b.rotation.z=k;return b
}
export function puppet(parent,id,cloth,solid){
  const root=group(parent),body=group(root,0,.51,0),skin='#ffbc88',hair=id?'#6b301e':'#432319'
  const suit=id?'#c72b30':'#246582',shirt=id?'#e73732':'#ffad1d'
  const core=group(body),head=group(body,0,.87,.025)
  ball(core,shirt,0,.29,0,.37,.42,.273)
  ball(core,suit,0,.115,0,.36,.265,.288)
  if(id){
    cyl(core,suit,0,.08,0,.27,.3,.412)
    flatRing(core,'#ffe3ac',0,-.065,0,.39,.018)
    ball(core,'#a42026',0,.42,-.18,.39,.3,.225)
    for(let i=0;i<3;i++)box(core,'#edb06c',0,.46-i*.133,.267,.17,.044,.049)
  }else{
    box(core,suit,0,.26,.197,.48,.38,.18)
    for(const s of [-1,1]){
      box(core,suit,s*.202,.47,.173,.088,.4,.117).rotation.z=-s*.25
      ball(core,'#efad3d',s*.18,.344,.287,.037)
    }
    box(core,'#317c97',0,.24,.298,.21,.148,.029)
  }
  flatRing(core,id?'#ff5846':'#f4a31a',0,.55,0,.272,.072)
  for(const s of [-1,1])box(core,'#774328',s*.224,.39,-.085,.081,.56,.372).rotation.z=-s*.28
  box(core,'#764023',0,.31,-.31,.52,.55,.245)
  box(core,'#a9592e',0,.42,-.437,.51,.245,.087)
  box(core,'#eaa84a',0,.314,-.489,.114,.093,.031)
  box(core,'#884724',0,.192,-.452,.33,.125,.044)
  bake(core,cloth)
  ball(head,skin,0,.024,0,.414,.407,.403)
  ball(head,hair,0,.117,-.085,.442,.407,.42)
  for(let i=0;i<15;i++){
    const a=i*2*pi/15
    ball(head,i%3?hair:'#874327',.322*Math.sin(a),.24+.107*Math.cos(a),.335*Math.cos(a)-.04,.127,.16,.115).rotation.z=-.31
  }
  for(const s of [-1,1]){
    ball(head,skin,s*.398,0,0,.079,.101,.064)
    ball(head,'#ef825b',s*.234,-.066,.328,.083,.054,.031)
    ball(head,'#321915',s*.159,.05,.373,.052,.073,.04)
    ball(head,'#fffbe6',s*.15,.077,.408,.015)
    ball(head,hair,s*.16,.178,.34,.073,.022,.021).rotation.z=s*.13
    if(!id)ball(head,hair,s*.257,-.181,.235,.135,.148,.102)
  }
  if(!id){
    for(let i=-2;i<=2;i++)ball(head,hair,i*.08,-.255+.01*i*i,.25,.123,.148,.083)
    rod(head,hair,[0,.43,0],[.065,.701,.012],.036)
    ball(head,hair,.046,.693,.012,.051,.079,.05).rotation.z=.65
  }
  ball(head,'#ed8359',0,-.036,.403,id?.056:.101,.059,.076)
  ball(head,'#541f18',0,-.167,.364,.094,.057,.02)
  ball(head,'#fc907e',0,-.184,.38,.052,.021,.012)
  bake(head,cloth)
  let tail
  if(id){
    tail=group(head,0,.405,-.218)
    for(let i=-2;i<=2;i++){
      ball(tail,i%2?hair:'#8a4626',i*.067,.048,-.247,.097,.142,.312).rotation.x=-.28
      ball(tail,hair,i*.062,-.096,-.458,.079,.173,.078).rotation.x=.43
    }
    for(const s of [-1,1])ball(tail,'#ff3330',s*.149,.068,0,.19,.116,.085).rotation.z=s*.44
    ball(tail,'#b31120',0,.056,-.03,.09)
    bake(tail,cloth)
  }
  const limbs=[]
  for(const s of [-1,1]){
    const arm=group(body,s*.332,.44,0)
    ball(arm,shirt,s*.059,-.146,0,.127,.241,.13).rotation.z=s*.25
    ball(arm,skin,s*.109,-.363,.023,.103,.108,.095)
    ball(arm,skin,s*.1,-.342,.108,.044)
    bake(arm,cloth)
    const leg=group(root,s*.155,.48,0)
    ball(leg,id?'#ffefd1':suit,0,-.16,0,.113,.222,.122)
    box(leg,'#743a23',0,-.363,.045,.24,.182,.34)
    box(leg,'#412314',0,-.44,.045,.249,.065,.35)
    bake(leg,cloth)
    limbs.push({s,arm,leg})
  }
  if(id)root.scale.setScalar(.89)
  return (p,t)=>{
    const run=Math.min(1,Math.hypot(p.vx,p.vd)/4),stride=Math.sin(p.walk*3.75)*run
    root.position.set(p.x,p.y,-p.d)
    root.rotation.y+=Math.atan2(Math.sin(p.facing-root.rotation.y),Math.cos(p.facing-root.rotation.y))*.36
    body.position.y=.52+(p.on?Math.abs(stride)*.066:.04)+.012*Math.sin(t*4)
    body.rotation.x=p.on?run*.16:-.06
    head.rotation.z=.035*Math.sin(t*4.1)
    head.rotation.x=-(1-run)*.23
    if(tail)tail.rotation.x=.18*stride+.12*Math.cos(t*5)
    for(const {s,arm,leg} of limbs){
      arm.rotation.z=s*(p.cheer?2.37+.24*Math.sin(t*10):p.on?.04:1.12)
      arm.rotation.x=p.on?s*stride*.86:0
      leg.rotation.x=p.on?-s*stride*.84:s*.59
    }
    root.visible=p.inv<=0||Math.floor(t*12)%4!==0
  }
}
export function star(parent,mat){
  const g=group(parent)
  for(let k=0;k<5;k++){
    const a=k*pi*.4
    const m=cyl(g,k%2?'#ffb510':'#ffdd4a',.26*Math.sin(a),.26*Math.cos(a),0,.023,.6,.29,5)
    m.rotation.z=-a
  }
  ball(g,'#ffce26',0,0,0,.354,.354,.268)
  bake(g,mat)
  return g
}
export function flower(g,x,y,z,s,c){
  const h=group(g,x,y,z);h.scale.setScalar(s)
  rod(h,'#437333',[0,0,0],[0,.43,0],.032)
  for(let i=0;i<5;i++){
    const a=i*pi*.4
    ball(h,c,.12*Math.cos(a),.43+.12*Math.sin(a),0,.102,.102,.053)
  }
  ball(h,'#ffb21b',0,.43,.06,.098)
}
export function bird(g,mat){
  const a=group(g)
  ball(a,'#136d7c',0,.13,0,.8,.67,.79)
  ball(a,'#9dad33',.1,.31,.27,.73,.64,.56)
  for(const s of [-1,1]){
    ball(a,'#eaf7dd',s*.491,.49,.639,.235)
    ball(a,'#102135',s*.49,.49,.827,.116)
    ball(a,'#fff6eb',s*.48,.535,.918,.036)
    for(let i=0;i<3;i++)petal(a,'#17a2ab',s*(.06+i*.11),1.029-i*.031,.1,-s*(i+1)*.23)
  }
  ball(a,'#ffa610',0,.239,1.06,.421,.173,.91)
  ball(a,'#e77a1e',0,-.019,1.045,.345,.09,.675).rotation.x=.189
  for(let i=0;i<5;i++)ball(a,i%2?'#f87b1e':'#ad3616',0,-.44-.138*i,.02,.26,.154,.26)
  bake(a,mat)
  const wings=[-1,1].map(s=>{
    const wing=group(g,.58*s,.18,0)
    for(let i=0;i<3;i++)ball(wing,i%2?'#288598':'#18b3a6',s*(.54-.08*i),0,-.234*i,.61,.107,.196)
    bake(wing,mat);return wing
  })
  return t=>wings.forEach((wing,i)=>wing.rotation.z=(i?1:-1)*Math.sin(t*11)*.59)
}
