import * as T from 'three'
import {group,ball,cyl,box,rod,ring,bake} from './sculpt.mjs'
const themes=[
// zenith, mist, water, forest, sunlight leaves, roofs
 ['#1b99dc','#ffedbc','#008e98','#08694e','#9bc93a','#db4634'],
 ['#258edf','#ffe49c','#238f9b','#367345','#dbbd35','#ae3425'],
 ['#1e154f','#817abf','#252566','#293264','#7167bb','#51448c'],
 ['#168ba5','#fed785','#197568','#1f7256','#a4a429','#bf5226'],
 ['#3376dc','#ffe0b5','#7292d8','#386ca3','#76ced0','#eb5862'],
 ['#2f1d64','#f0968b','#653467','#4c315f','#cd5985','#b13350'],
 ['#553687','#ffb980','#89497e','#423968','#d78956','#aa3456'],
 ['#289ba3','#ffedbc','#2a8983','#075842','#82ae38','#ad3931'],
 ['#292870','#ffb9a7','#404789','#283575','#8463ac','#df4068'],
 ['#2946ae','#ffdaa0','#118e9c','#08676c','#7eb736','#d6452f']
]
const pi=Math.PI,sin=Math.sin,cos=Math.cos
const vert=`
varying vec3 pos;
void main(){
 vec4 world=modelMatrix*vec4(position,1.);
 pos=world.xyz;
 gl_Position=projectionMatrix*viewMatrix*world;
}`
const shader=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader:vert,fragmentShader,uniforms,side:T.DoubleSide})
const sky=`
varying vec3 pos;
uniform vec3 high,low;
void main(){
 vec3 dir=normalize(pos-cameraPosition);
 float d=max(dot(dir,normalize(vec3(-.44,.33,-.84))),0.);
 vec3 c=mix(low,high,smoothstep(-.11,.39,dir.y));
 c+=vec3(1.,.68,.22)*(pow(d,20.)*.48+pow(d,600.)*1.8);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
const lake=`
varying vec3 pos;
uniform vec3 low,water;
uniform float clock;
void main(){
 vec2 q=pos.xz;
 float p=sin(.72*q.y+clock*.42)+sin(q.x*.49-clock*.6);
 float wave=sin(q.y*4.5+1.6*p+clock*.82)+sin(q.x*2.4+q.y+clock*.38)+sin(q.y*9.-q.x+p);
 float glint=smoothstep(2.36,2.95,wave)*.96;
 float faraway=smoothstep(19.,75.,length(cameraPosition-pos));
 vec3 c=mix(water,low,.10+.065*p+.035*wave+.63*faraway);
 c+=glint*vec3(.85,.74,.44)*(1.-faraway);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
export function valley({scene,root,w,mat,extra,anim}){
  const n=w.n,road=n<3,night=[2,5,6,8].includes(n),clouds=n===4
  const [high,low,water,pine,lime,tile]=themes[n]
  const color=c=>({value:new T.Color(c)})
  const uniform={high:color(high),low:color(low),water:color(water),clock:{value:0}}
  let seed=99381+n*251
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const between=(a,b)=>a+rand()*(b-a),pick=a=>a[Math.floor(rand()*a.length)]
  const geometry=g=>extra(g)
  const dome=new T.Mesh(geometry(new T.SphereGeometry(109,36,20)),extra(shader(sky,uniform)))
  dome.frustumCulled=false;dome.renderOrder=-3;dome.material.depthWrite=false
  const pond=new T.Mesh(geometry(new T.PlaneGeometry(290,320)),extra(shader(lake,uniform)))
  pond.rotation.x=-pi/2;pond.position.set(0,clouds?-18:n===8?-5.7:-5.1,road?-40:0)
  root.add(dome,pond)
  scene.fog=new T.Fog(low,road?10:17,road?62:73)
  // Batch painted pieces by shape. One instance buffer per primitive covers the entire valley.
  const shapes=[new T.SphereGeometry(1,10,7),new T.CylinderGeometry(.76,1,1,9),new T.CylinderGeometry(.045,1,1,12),new T.BoxGeometry(1,1,1),new T.CylinderGeometry(1,1,1,8)]
  const buckets=shapes.map(()=>[]),tmp=new T.Object3D(),up=new T.Vector3(0,1,0)
  const add=(k,c,x,y,z,a,b=a,d=a,rx=0,ry=0,rz=0)=>{
    tmp.position.set(x,y,z);tmp.scale.set(a,b,d);tmp.rotation.set(rx,ry,rz)
    tmp.updateMatrix();buckets[k].push([tmp.matrix.clone(),new T.Color(c)])
  }
  function thread(c,x,y,z,X,Y,Z,r){
    const v=new T.Vector3(X-x,Y-y,Z-z)
    tmp.position.set((x+X)/2,(y+Y)/2,(z+Z)/2)
    tmp.scale.set(r,v.length(),r);tmp.quaternion.setFromUnitVectors(up,v.normalize())
    tmp.updateMatrix();buckets[4].push([tmp.matrix.clone(),new T.Color(c)])
  }
  const bark=night?'#482841':'#763d28',cream='#ffdb83'
  function tree(x,y,z,s){
    const h=s*between(1.45,2.18)
    add(1,bark,x,y+h*.5,z,s*.19,h,s*.19)
    if(n===2||n===5||n===8){
      for(let k=0;k<3;k++)add(2,[pine,'#36547b',lime][k],x,y+h*(.58+.32*k),z,s*(.85-k*.145),s*1.63,s*(.85-k*.145))
    }else{
      for(let k=0;k<6;k++){
        const a=k*2.4,r=k===5?0:s*.53
        add(0,k===5?lime:k%2?pine:pick([pine,lime,'#4b962d']),x+cos(a)*r,y+h+(k===5?.58:.19*sin(k))*s,z+sin(a)*r,s*.76,s*.66,s*.78)
      }
    }
  }
  const mills=[]
  function tower(x,y,z,s,mill){
    const c=pick([tile,tile,night?'#474396':'#0f9093']),h=s*(mill?3.45:2.45)
    add(1,night?'#b37371':'#ed9f44',x,y+h*.5,z,s,h,s)
    add(2,c,x,y+h+s*.91,z,1.44*s,s*2.15,1.44*s)
    add(4,bark,x,y+h-.16*s,z,s*1.36,.13*s,s*1.36)
    add(0,cream,x,y+h+s*1.96,z,.129*s)
    for(let k=0;k<7;k++){
      const a=k*pi*2/7
      add(3,bark,x+.82*s*sin(a),y+h*.58,z+.82*s*cos(a),.43*s,.85*s,.14*s,0,a)
      add(3,'#ffdc69',x+.87*s*sin(a),y+h*.58,z+.87*s*cos(a),.285*s,.64*s,.11*s,0,a)
    }
    if(mill)mills.push([x,y+h*.73,z,s])
  }
  function island(x,z,r,y,k){
    if(clouds){
      for(let j=0;j<8;j++){
        const a=j*pi/4
        add(0,j%3?'#fff6ed':'#d7dcff',x+cos(a)*r*.72,y-r*.35,z+sin(a)*r*.64,r*.75,r*.42,r*.72)
      }
      add(0,'#fffdef',x,y,z,r,.49*r,r)
      if(k%4===0)tower(x,y+.38*r,z,r*.27,true)
      return
    }
    add(1,night?'#673963':'#996034',x,y-4.9,z,r*1.1,9.25,r*1.08)
    add(0,pine,x,y-.66,z,r*1.08,1.04,r*1.05)
    add(0,lime,x,y-.16,z,r,.72,r)
    if(k%3===0)tower(x,y,z,r*.31,k%2===0)
    else tree(x,y,z,r*.65)
    for(let j=0;j<6;j++){
      const a=j*1.047
      const X=x+cos(a)*r*.71,Z=z+sin(a)*r*.71
      if(j%3===1)tree(X,y,Z,r*.32)
      else add(0,j%2?pine:lime,X,y+.27,Z,r*.28,r*.3,r*.28)
      if(n===3||n===0)for(let t=0;t<5;t++)add(0,j%2?'#ff7656':'#fff0a5',X+.34*cos(t*1.257),y+1.42+.32*sin(t*1.257),Z,.25,.23,.18)
    }
  }
  const span=road?78:0
  for(let k=0;k<64;k++){
    const a=k*pi/32,r=between(45,74)
    // Keep the mountain belt outside the entire long course, including its ends.
    const x=r*cos(a),z=r*sin(a)-(road&&sin(a)<0?span:0)
    const h=between(10,31)
    add(0,pick([pine,water,lime]),x,-7,z,between(8,19),h*.75,12)
    if(k%2===0)for(let j=0;j<5;j++)add(0,night?'#eeabbd':'#fff5e3',x+j*2.45,8+h*.42+sin(j*2),z,4,between(1.3,3.3),2.8)
  }
  for(let k=0;k<(road?36:23);k++){
    const a=k*2.4,r=between(w.isles?26:20,39),x=road?(k%2?1:-1)*between(16,31):cos(a)*r
    const z=road?between(-93,14):sin(a)*r
    island(x,z,between(3,6),between(-4,2.4),k)
  }
  for(const side of [-1,1]){
    if(w.isles)continue
    if(road)for(let j=0;j<6;j++)island(side*(12.4+rand()*2),-j*15+1,3.2,-2.8,j+1)
    for(let j=0;j<4;j++)island((j-1.5)*8,side===1?16:-span-17,3.65,-3.01,j+(side===1?2:0))
    if(clouds)continue
    const x=side*(road?10.4:n===8?13.6:11.7)
    for(let j=0;j<(road?8:2);j++){
      const z=7-12*j
      add(1,bark,x,-1,z,.23,10,.24)
      add(0,cream,x,4,z,.265)
      for(let m=0;m<10;m++){
        const sag=u=>3.96-1.92*sin(u*pi/10)
        thread(bark,x,sag(m),z-m*1.2,x,sag(m+1),z-(m+1)*1.2,.033)
        if(m%2)add(0,m%3?'#fff1a5':'#ff683b',x,sag(m)-.22,z-m*1.2,.19,.275,.19)
        else add(2,m%4?tile:cream,x,sag(m)-.34,z-m*1.2,.36,.72,.14,pi,pi/2)
      }
    }
  }
  if(!clouds)for(let j=0;j<(road?175:70);j++){
    const x=between(-16,16),z=between(-span-15,15),s=between(.24,1.08)
    add(0,pick([pine,lime]),x,pond.position.y+.02,z,s,.075,s*.76)
    if(j%4===0)for(let k=0;k<5;k++)add(0,k%2?'#ff6c95':'#fff4b8',x+s*.23*cos(k*1.257),pond.position.y+.18,z+s*.23*sin(k*1.257),.17,.24,.17)
  }
  // Small propellers and balloons give parallax when circling the course.
  const motion=[]
  if(night){
    const stars=geometry(new T.BufferGeometry()),points=[]
    for(let j=0;j<840;j++){
      const angle=rand()*2*pi,r=between(35,87)
      points.push(r*cos(angle),between(6,49),r*sin(angle))
    }
    stars.setAttribute('position',new T.Float32BufferAttribute(points,3))
    dome.add(new T.Points(stars,extra(new T.PointsMaterial({color:'#ffefbf',size:.16,fog:false}))))
    const moon=ball(dome,extra(new T.MeshBasicMaterial({color:'#fff0bb',fog:false})),-22,14,-49,4.2)
    moon.renderOrder=-1
  }
  if(n===3){
    for(let j=0;j<10;j++){
      const g=group(root,14*sin(j*.628),3+sin(j*3.4),14*cos(j*.628))
      for(let r=0;r<6;r++)cyl(g,r%2?'#fdc135':'#e88815',0,r*.4,0,1.62-.12*(r-2.5)**2,.43)
      ball(g,'#4c2932',0,1.08,1.51,.48,.61,.18)
      rod(g,bark,[0,2.22,0],[0,5,0],.075)
      g.rotation.y=pi+j*.628
      bake(g,mat,false)
      motion.push(t=>{g.rotation.x=.133*sin(t*1.7+j)})
    }
  }
  if(n===0||n===1||n===3||n===7){
    for(let k=0;k<11;k++){
      const g=group(root),wings=[]
      ball(g,bark,0,0,0,.062,.09,.24)
      for(const s of [-1,1]){
        const wing=group(g)
        ball(wing,pick(['#ff8d14','#ffcf39','#f7525e']),s*.22,0,-.08,.26,.045,.23)
        ball(wing,'#ffeb9e',s*.18,0,.14,.18,.042,.14)
        bake(wing,mat,false);wings.push(wing)
      }
      motion.push(t=>{
        const a=t*.62+k*4.31
        g.position.set((k%2?1:-1)*((road?4.35:7.65)+cos(a)*1.77),1.75+sin(a*2)*.64,(road?2-k*7.4:cos(k*2.42)*4-4)+sin(a)*2)
        g.rotation.y=-a
        wings.forEach((v,j)=>v.rotation.z=(j?1:-1)*(.31+.85*sin(14*t+k)))
      })
    }
  }
  for(const [x,y,z,s] of mills.slice(0,6)){
    const base=group(root,x,y,z),rotor=group(base,0,0,s)
    base.rotation.y=Math.atan2(-x,-span/2-z);rotor.scale.setScalar(s)
    for(let j=0;j<4;j++){
      const wing=group(rotor);wing.rotation.z=j*pi/2
      box(wing,bark,0,.84,0,.075,1.7,.09)
      box(wing,cream,.15,1.15,.01,.29,1.02,.085)
    }
    ball(rotor,tile,0,0,.1,.22);bake(rotor,mat,false)
    motion.push(t=>{rotor.rotation.z=t*.64})
  }
  for(let k=0;k<(road?7:n===4?13:5);k++){
    const a=1.36+k*2.4,r=between(w.isles?26:18,35),h=between(5,11)
    const g=group(root,cos(a)*r,h,road?-span*k/7-9:sin(a)*r)
    if(road)g.position.x=(k%2?1:-1)*between(13,23)
    const s=between(.66,1.48);g.scale.setScalar(s)
    for(let i=0;i<10;i++){
      const a=i*pi/5
      ball(g,i%2?cream:pick([tile,tile,'#ff7451']),cos(a)*.63,0,sin(a)*.63,.61,1.41,.61)
    }
    cyl(g,bark,0,-2.05,0,.43,.48,.36,10)
    for(const s of [-1,1])rod(g,bark,[s*.33,-2,0],[s*.84,-.8,0],.042)
    ring(g,cream,0,-1.01,0,.77,.068).rotation.x=pi/2
    bake(g,mat,false)
    motion.push(t=>{g.position.y=h+sin(t*.61+k)*.54;g.rotation.y=t*.16+k})
  }
  const paint=extra(new T.MeshLambertMaterial())
  // Cut away foreground scenery on the viewer's side, independently for each viewport.
  const aim={value:new T.Vector3()}
  paint.onBeforeCompile=s=>{
    s.uniforms.aim=aim
    s.vertexShader='uniform vec3 aim;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec3 eye=normalize(cameraPosition-aim);
      vec3 delta=instanceMatrix[3].xyz-aim;
      if(dot(eye,delta)>1.5 && length(delta-eye*dot(eye,delta))<7.8 && instanceMatrix[3].y>-4.9)
        gl_Position=vec4(2.,2.,2.,1.);
    `)
  }
  shapes.forEach((geo,k)=>{
    const list=buckets[k],batch=extra(new T.InstancedMesh(geometry(geo),paint,list.length))
    list.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,c)})
    root.add(batch)
  })
  anim.push(()=>{uniform.clock.value=w.t;for(const f of motion)f(w.t)})
  if(w.isles){
    const nightSky=new T.Color('#120c49'),twilight=new T.Color('#554683'),lagoon=new T.Color('#152558')
    anim.push(()=>{
      uniform.high.value.set(high).lerp(nightSky,w.dusk)
      uniform.low.value.set(low).lerp(twilight,w.dusk)
      uniform.water.value.set(water).lerp(lagoon,w.dusk)
      scene.fog.color.copy(uniform.low.value)
      paint.color.setRGB(1-.87*w.dusk,1-.84*w.dusk,1-.49*w.dusk)
    })
  }
  return (cam,center)=>{
    dome.position.copy(cam.position)
    const offset=Math.max(0,cam.position.distanceTo(center)-(road?12:18))
    scene.fog.near=(road?10:17)+offset
    scene.fog.far=(road?62:73)+offset
    aim.value.copy(center)
    paint.uniformsNeedUpdate=true
  }
}
