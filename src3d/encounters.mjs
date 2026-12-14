import {aligned} from './extra.mjs'
import * as T from 'three'
import {group,ball,box,rod,ring,flatRing,cyl,bake,flower,bird,star,palette} from './sculpt.mjs'
const pi=Math.PI,cream='#fff1c0',plum='#451e36',gold='#ffae18',aqua='#29eecb',ink='#241533'
const sides=[-1,1]
const celebrating=w=>w.rest>0||w.win
const pos=(p,h=0)=>[p.x,p.y+h,-p.d]
function cord(root,c,r=.05){
  const m=cyl(root,c,0,0,0,r,1,r,10),up=new T.Vector3(0,1,0)
  return (from,to)=>{
    m.visible=!!from
    if(!from)return
    const a=new T.Vector3(...from),b=new T.Vector3(...to)
    m.position.lerpVectors(a,b,.5);m.scale.y=a.distanceTo(b)
    m.quaternion.setFromUnitVectors(up,b.sub(a).normalize())
  }
}
function smile(g,y,z,width,depth,c=plum,r=.045){
  let last
  for(let j=-8;j<=8;j++){
    const x=j/8,p=[x*width,y+x*x*depth,z]
    if(last)rod(g,c,last,p,r)
    last=p
  }
}
function spool(g,x,y,z,c){
  for(let i=-3;i<=3;i++)cyl(g,c,x,y+i*.12,z,.44,.115)
  for(const s of sides)cyl(g,'#ab542b',x,y+s*.48,z,.59,.16)
  cyl(g,cream,x,y+.62,z,.16,.25)
}
function deck({root,w,mat}){
  const g=group(root),n=w.n-3
  const edge=['#843442','','#25357b','#933244'][n],face=['#f7af45','','#7855a1','#dc7743'][n]
  box(g,edge,0,-.68,0,13.84,1.05,8.74,.48)
  box(g,gold,0,-.27,0,13.91,.22,8.84,.11)
  box(g,face,0,-.14,0,13.8,.26,8.7,.13)
  for(let i=-10;i<=10;i++){
    for(const s of sides)box(g,cream,i*.61,.01,s*4,.34,.025,.053)
    ball(g,i%2?gold:cream,i*.61,-.62,4.36,.126)
  }
  for(const s of sides)for(let i=-6;i<=6;i++)box(g,cream,s*6.55,.01,i*.59,.052,.03,.32)
  if(!n){
    for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++){
      const x=i*1.72+j%2*.86
      cyl(g,(i+j)%2?'#ffc353':'#ffce6f',x,.003,j*1.49,.94,.024,.94,6)
    }
    for(const s of sides){
      spool(g,s*5.55,.53,-3.15,palette[+(s>0)])
      for(let k=0;k<3;k++)flower(g,s*(4.2+k*.44),0,-3.7,1.35-k*.26,k%2?'#ff74a1':cream)
      for(let j=0;j<3;j++)ball(g,gold,s*(4.4+j*.26),-.58,4.44,.22,j===1?.88:.52,.16)
    }
  }else if(n===2){
    for(const r of [1.5,2.25,3.15,3.36])flatRing(g,r===3.15?gold:'#c087ca',0,.013,0,r,.032)
    for(const s of sides){
      box(g,'#352769',s*5.35,.008,0,1.5,.04,7.8)
      for(let j=-3;j<=3;j++)for(const k of sides)
        rod(g,cream,[s*5.1,.05,j+k*.24],[s*5.52,.05,j],.047)
      spool(g,s*6,.55,-3.7,s>0?'#ef4677':'#f99e2e')
    }
  }else{
    for(let i=-4;i<=4;i++)box(g,i%2?'#dc7546':'#e8834e',i*1.47,0,0,1.45,.045,7.82)
    for(const s of sides)for(let j=-3;j<=3;j++)flower(g,s*6.55,.03,j,.72+Math.cos(j)*.2,j%2?'#fb8cab':cream)
  }
  bake(g,mat)
}
// These charms float beside the puppets, so both remain readable even when facing away.
function hiveMagic({w,root,neon,mat,cloth,anim,extra},boss){
  const mint=neon(aqua),ivory=neon('#fffbd2')
  const halo=group(boss,0,-.12,-.46)
  ring(halo,mint,0,0,0,2.1,.045)
  const seals=[]
  for(let k=0;k<3;k++){
    const angle=(k-1)*.46,h=group(halo,2.1*Math.sin(angle),-2.1*Math.cos(angle),.31)
    cyl(h,plum,0,0,0,.45,.14,.45,6).rotation.x=pi/2
    cyl(h,aqua,0,0,.08,.385,.12,.385,6).rotation.x=pi/2
    ball(h,cream,0,0,.18,.15)
    bake(h,mat,false);seals.push(h)
  }
  const bloom=group(boss,0,-.52,1.12)
  for(let j=0;j<10;j++){
    const h=group(bloom);h.rotation.z=j*pi/5
    ball(h,j%2?'#ff7bb5':'#ffee80',0,.72,0,.21,.56,.16)
  }
  ball(bloom,cream,0,0,0,.47)
  bake(bloom,mat,false)
  const dome=group(root)
  const glass=extra(new T.MeshBasicMaterial({color:'#65fff5',transparent:true,opacity:.18,depthWrite:false}))
  ball(dome,glass,0,.22,0,2.5,2.65,2.5)
  flatRing(dome,mint,0,.21,0,2.5,.052)
  const shimmer=flatRing(dome,ivory,0,.5,0,1,.019)
  const petals=Array.from({length:12},(_,k)=>ball(root,k%2?ivory:neon('#ff73a7'),0,0,0,.12,.065,.12))
  const link=cord(root,mint,.055)
  const charms=sides.map((s,i)=>{
    const shade=i?'#f73d72':'#ffb510',shine=neon(i?'#ff72bd':'#ffe13a')
    const tool=group(root),g=group(tool)
    if(i){
      rod(g,'#483870',[0,-.59,0],[0,.04,0],.066)
      ball(g,gold,0,-.55,0,.096)
      for(let j=0;j<6;j++){
        const a=j*pi/3
        ball(g,shade,.25*Math.sin(a),.25*Math.cos(a),0,.16,.16,.102)
      }
      ball(g,cream,0,0,.05,.19)
    }else{
      ring(g,plum,0,.31,0,.14,.053)
      ball(g,shade,0,0,0,.31,.29,.31)
      cyl(g,'#ff8313',0,-.13,0,.29,.18,.35)
      flatRing(g,cream,0,-.2,0,.33,.044)
      ball(g,plum,0,-.29,0,.106)
      for(const k of sides)ball(g,'#60d177',.16*k,.28,.07,.22,.083,.11).rotation.z=k*.57
    }
    bake(g,mat,false)
    const glow=ring(tool,shine,0,0,0,.49,.032)
    const bolt=group(root),beam=cord(root,shine,.095),core=cord(root,ivory,.047)
    if(i){
      for(let j=0;j<5;j++){
        const h=group(bolt);h.rotation.z=j*pi*.4
        ball(h,shade,0,.3,0,.17,.29,.16)
      }
      ball(bolt,cream,0,0,.12,.24);bake(bolt,mat,false)
    }else star(bolt,mat)
    const tail=Array.from({length:7},(_,j)=>ball(root,j%2?ivory:shine,0,0,0,.19-j*.024))
    const band=group(root)
    const strip=extra(new T.MeshBasicMaterial({color:shade,transparent:true,opacity:.34,depthWrite:false}))
    box(band,strip,s*4.31,.053,0,4.58,.04,7.9)
    box(band,shine,2*s,.081,0,.055,.03,7.9)
    return ()=>{
      const p=w.players[i],cast=w.shot?.id===i,active=w.grips[i],t=w.t
      tool.visible=!celebrating(w)&&!w.reset
      tool.position.set(p.x+s*.73,p.y+1.35+.085*Math.sin(4*t+i),-p.d)
      tool.rotation.set(-.4,0,-s*.27+.15*Math.sin(t*5))
      tool.scale.setScalar(cast?.62:active?1.24:1)
      glow.visible=w.loaded[i]||!!w.open
      glow.scale.setScalar(.48+.06*Math.cos(t*8))
      const target=[boss.position.x,boss.position.y-.48,-3.1]
      const from=active&&tool.visible?tool.position.toArray():null
      beam(from,target)
      core(from&&aligned(w)?from.map((v,k)=>v+(k===1?.075:.05)):null,[target[0],target[1]+.075,-3.05])
      band.visible=w.index===1&&w.open>0&&tool.visible
      strip.opacity=(i?p.x>2:p.x< -2)?.14:.4+.1*Math.cos(6*t)
      const marked=w.mark>0&&w.lead===i
      bolt.visible=cast||marked
      if(marked)bolt.position.set(...target)
      bolt.rotation.z=t*5;bolt.scale.setScalar(marked?1.28:.82)
      const fly=(m,a)=>{
        const f=w.shot
        m.position.set(f.x*(1-a)+a*target[0],f.y*(1-a)+target[1]*a+1.85*Math.sin(pi*a),-f.d*(1-a)+a*target[2])
      }
      if(cast)fly(bolt,w.shot.t/.58)
      tail.forEach((m,j)=>{
        m.visible=cast
        if(cast)fly(m,Math.max(0,w.shot.t/.58-.046*(j+1)))
      })
    }
  })
  anim.push(()=>{
    dome.visible=w.guard>0&&!celebrating(w)&&!w.reset
    dome.position.set(...pos(w.players[0]))
    const a=w.guard%1*pi*.5
    shimmer.position.y=.21+2.65*Math.cos(a)
    shimmer.scale.setScalar(2.5*Math.sin(a))
    const b=w.players[1]
    petals.forEach((m,k)=>{
      m.visible=w.dash>0&&!celebrating(w)&&!w.reset
      if(!m.visible)return
      const d=Math.min(k*.24,(.24-w.dash)*13)
      m.position.set(b.x-d*w.dx+Math.sin(k*2)*.31,b.y+.65+.52*Math.cos(k*3+w.t*11),-b.d+d*w.dd)
      m.rotation.z=k+w.t*9
    })
    halo.visible=!w.open&&!celebrating(w)&&!w.reset
    seals.forEach((m,i)=>m.visible=i<w.required-w.pairs)
    bloom.visible=w.impact>0||w.charge>0
    bloom.rotation.z=w.t*4
    bloom.scale.setScalar(w.impact?1.8-2.6*w.impact:.2+.92*w.charge)
    link(w.index===2&&w.open&&!celebrating(w)?pos(w.players[0],.35):null,pos(w.players[1],.35))
    for(const update of charms)update()
  })
}
function swarmArt({root,w,anim,extra,neon,cloth}){
  const lane=group(root)
  const blue=extra(new T.MeshBasicMaterial({color:'#1b62fc',transparent:true,opacity:.46,depthWrite:false}))
  box(lane,blue,0,.17,0,13.35,.016,2.08)
  const edges=neon('#73faff')
  for(const s of sides)box(lane,edges,0,.19,s*1.04,13.35,.025,.06)
  const arrows=group(lane)
  for(let i=-5;i<=5;i++)for(const k of sides)
    rod(arrows,edges,[i*1.2-.24,.21,k*.32],[i*1.2+.16,.21,0],.06)
  const bees=group(lane)
  for(let j=-1;j<=1;j++){
    const b=group(bees,-Math.abs(j)*.39,.62,j*.665)
    ball(b,plum,0,0,0,.48,.32,.32)
    for(const x of [-.2,.13])ball(b,gold,x,0,0,.117,.33,.334)
    for(const s of sides){
      ball(b,'#b5faff',-.12,.32,.17*s,.25,.26,.105).rotation.x=s*.5
      ball(b,cream,.33,.1,.17*s,.108)
      ball(b,ink,.40,.12,.19*s,.061)
    }
  }
  bake(bees,cloth)
  anim.push(()=>{
    const s=w.swarm
    lane.visible=!!s
    if(!s)return
    lane.position.z=-s.d
    lane.rotation.y=s.dir===1?0:pi
    arrows.position.x=(w.t*3%1.2)-.6
    bees.position.set(s.dir*s.x,.08*Math.sin(w.t*23),0)
    blue.opacity=s.warning>0?.41+.22*Math.sin(w.t*15):.25
  })
}
function queen(ctx){
  const {root,w,cloth,mat,anim,neon}=ctx
  const boss=group(root),g=group(boss)
  boss.userData.radius=2.1
  ball(g,plum,0,-.51,0,1.13,1.27,.98)
  for(const y of [-1.22,-.53,.12])ball(g,gold,0,y,0,y<-1?.97:1.16,.34,y<-1?.85:1.01)
  ball(g,'#68343d',0,.67,0,1.33,1.18,1.05)
  ball(g,'#ffe095',0,.63,.35,1.24,1.02,.96)
  for(const s of sides){
    ball(g,ink,s*.47,.8,1.239,.145,.213,.092)
    ball(g,'#ffffff',s*.47+.036,.87,1.32,.046)
    ball(g,'#ff8263',s*.75,.49,1.09,.185,.105,.092)
    rod(g,plum,[s*.63,1.46,0],[s*1.15,2.34,.12],.052)
    ball(g,plum,s*1.15,2.34,.12,.19)
    ball(g,plum,s*1.13,-.22,.27,.25,.55,.25).rotation.z=-s*.83
    ball(g,'#ffc04c',s*1.49,-.02,.39,.285)
    ball(g,plum,s*.45,-1.59,.18,.23,.45,.27)
  }
  smile(g,.33,1.28,.29,.15)
  cyl(g,gold,0,1.87,0,.53,.4,.43)
  for(let j=0;j<6;j++){
    const a=j*pi/3,x=.46*Math.sin(a),z=.46*Math.cos(a)
    cyl(g,gold,x,2.19,z,.035,.4,.26,5);ball(g,'#e03746',x,2.39,z,.088)
  }
  ball(g,'#e33965',0,1.95,.51,.133)
  bake(g,cloth)
  const wings=sides.map(s=>{
    const a=group(boss,s*.81,.08,-.4)
    for(let j=0;j<2;j++){
      const h=group(a,s*(1.27-.27*j),.69-j*.97)
      h.rotation.z=s*(.45-j*.73)
      ball(h,'#83c7da',0,0,0,1.52-j*.41,.64-j*.11,.169)
      ball(h,'#e2fcff',0,0,.047,1.45-j*.41,.56-j*.11,.164)
      for(const k of sides)rod(h,'#a1dce5',[-s*.89,0,.21],[s*.66,k*.24,.192],.036)
    }
    bake(a,mat);return a
  })
  swarmArt(ctx)
  const drops=sides.map(()=>{
    const marker=group(root),orb=group(marker)
    flatRing(marker,neon('#a311bb'),0,.18,0,1.42,.095)
    flatRing(marker,neon('#ff9fea'),0,.17,0,1.2,.047)
    ball(orb,'#942768',0,0,0,.41,.51,.41)
    flatRing(orb,gold,0,.04,0,.403,.058)
    ball(orb,cream,.16,.18,.34,.077)
    bake(orb,cloth)
    return {marker,orb}
  })
  anim.push(()=>{
    const t=w.t,hit=celebrating(w)
    const x=hit?0:Math.sin(t*1.6)*(w.open?.1:1.03)
    boss.position.set(x,2.65+.15*Math.cos(t*3)-(hit?.52:0),-4.22)
    boss.rotation.z=hit?.4*Math.sin(t*14):.065*Math.sin(t*3)
    boss.rotation.x=.19+w.impact*.39
    wings.forEach((a,i)=>a.rotation.y=sides[i]*Math.sin(t*22)*.55)
    drops.forEach(({marker,orb},j)=>{
      const f=w.drops[j]
      marker.visible=!!f
      if(!f)return
      marker.position.set(...pos(f))
      orb.position.y=.32+4.3*(1-(1-f.time/1.34)**2)
      orb.rotation.z=t*3
    })
  })
  hiveMagic(ctx,boss)
}
// The same square puppet pursues the bird, gets tangled on stage and becomes a house.
function puppetFace(root,cloth,home=false){
  const face=group(root),g=group(face)
  face.userData.radius=2.55
  box(g,home?'#ecac58':'#b54261',0,0,0,4.65,3.86,1.78,.52)
  box(g,home?'#ffce82':'#e86053',0,0,.69,4.38,3.54,.52,.26)
  for(const s of sides){
    ball(g,'#ff9678',s*1.47,-.32,.95,.39,.234,.085)
    for(let k=-2;k<=2;k++)box(g,cream,s*2,k*.52,.976,.046,.28,.035)
    cyl(g,gold,s*2.34,.27,.26,.35,.19).rotation.z=pi/2
    ring(g,cream,s*2.17,.28,.75,.225,.06)
  }
  cyl(g,plum,0,-.045,1,.018,.46,.32,3).rotation.y=.53
  bake(g,cloth)
  const fierce=group(face),cross=group(face),happy=group(face)
  for(const s of sides){
    for(const a of [fierce,happy]){
      ball(a,cream,s*.85,.53,1,.515,.56,.146)
      ball(a,plum,s*.85,.46,1.11,.27,.334,.114)
      ball(a,'#ffffff',s*.85+.072,.56,1.213,.071)
    }
    box(fierce,ink,s*.87,1.11,1.15,1.18,.19,.2).rotation.z=s*.29
    for(const k of sides)box(cross,ink,s*.85,.57,1.07,.18,1.17,.19).rotation.z=k*.78
    smile(group(happy,s*.85),1.27,1.05,.28,-.1,plum,.06)
  }
  for(const a of [fierce,cross]){
    smile(a,-1.04,1.06,1.36,.5,ink,.35)
    for(let j=-4;j<=4;j++)cyl(a,cream,j*.293,-.97+j*j*.024,1.39,.17,.4,.016,5)
    bake(a,cloth)
  }
  smile(happy,-1.06,1.06,1.18,.54,plum,.106)
  bake(happy,cloth)
  return {face,expression(state){fierce.visible=state===0;cross.visible=state===1;happy.visible=state===2}}
}
function theatre({w,root,cloth,anim,neon}){
  const {face,expression}=puppetFace(root,cloth)
  const threads=sides.map(()=>cord(root,cream,.061))
  const anchors=palette.map(c=>flatRing(root,neon(c),0,.16,0,1.26,.079))
  anim.push(()=>{
    face.position.set(.48*Math.sin(w.t*2)*(1-w.charge),2.52+.13*Math.sin(w.t*3),-4.22)
    face.scale.x=1+.19*w.charge
    face.rotation.x=.23;face.rotation.z=(celebrating(w)?.18:.057)*Math.sin(w.t*6)
    expression(celebrating(w)&&w.index===2?2:w.charge>.4?1:0)
    threads.forEach((line,i)=>{
      const dest=w.anchors[i],guide=anchors[i]
      guide.visible=w.grips[i]&&!celebrating(w)
      guide.position.set(dest.x,.16,-dest.d)
      guide.material.color.set(w.pulling[i]?aqua:palette[i])
      const src=w.grips[i]?w.players[i]:w.pads[i]
      line(celebrating(w)?null:pos(src,w.grips[i]?1:.3),[face.position.x+sides[i]*2.28*face.scale.x,2.73,-3.44])
    })
  })
}
function clouds({w,root,cloth,mat,anim,neon,camera}){
  const ride=group(root),flap=bird(ride,cloth)
  ride.scale.setScalar(1.55)
  const {face,expression}=puppetFace(root,cloth)
  face.scale.setScalar(.88)
  const hoop=group(root),light=neon(gold)
  ring(hoop,'#832e22',0,0,0,1,.123)
  ring(hoop,light,0,0,.05,1,.091)
  for(let j=0;j<12;j++)ball(hoop,cream,Math.sin(j*pi/6),Math.cos(j*pi/6),.11,.049)
  const target=flatRing(root,light,0,0,0,.26,.059)
  target.rotation.x=0
  const sparks=[]
  for(let j=0;j<22;j++){
    const g=group(root)
    for(let k=-1;k<=1;k++)ball(g,k?'#ffe9dd':'#fff9e9',k*.69,0,0,.95,k?.56:.93,.95)
    bake(g,mat,false)
    g.position.set(sides[j%2]*(10.7+j%6),Math.sin(j*7)*5+2,0);sparks.push(g)
  }
  anim.push(()=>{
    const f=w.flight,t=w.t
    ride.position.set(f.x,f.y,0);ride.rotation.z=-(f.vx||0)*.023
    ride.rotation.x=w.burstTime*.63
    flap(t*.7+w.burstTime*1.74)
    face.position.set(Math.sin(t*.76)*6.8,3.1+Math.cos(t*1.24)*2,-8+Math.sin(t*3))
    face.rotation.z=Math.sin(t*2)*.14
    expression(celebrating(w)?1:0)
    // Preserve the projected centre as the ring comes closer to the riders.
    const z=5.55*w.timer/w.limit,k=1-z/Math.max(15.6,camera.position.z)
    hoop.position.set(w.hoop.x*k,3.95+(w.hoop.y-3.95)*k,z)
    hoop.scale.setScalar(w.radius);hoop.rotation.z=t
    hoop.visible=target.visible=!celebrating(w)
    target.position.set(w.hoop.x,w.hoop.y,0)
    light.color.set(w.burstTime?'#7bffff':w.aligned?'#53ff9b':'#ffcf31')
    sparks.forEach((g,j)=>g.position.z=(j*7.3+t*7)%30-23)
  })
}
function town({w,root,cloth,mat,anim,neon}){
  const {face,expression}=puppetFace(root,cloth,true)
  expression(2);face.position.set(0,2,-4.23);face.rotation.x=.19
  const roof=group(face)
  for(const s of sides)box(roof,'#b53338',s*1.32,2.25,0,3.15,.42,2.3,.16).rotation.z=-s*.37
  spool(roof,0,3.23,0,'#31ab99')
  bake(roof,mat)
  const lift=group(root),lamps=[]
  cyl(lift,'#117886',0,-.2,0,1.34,.4)
  cyl(lift,'#7fe1c3',0,-.025,0,1.34,.09)
  flatRing(lift,cream,0,0,0,1.24,.057)
  bake(lift,mat)
  const pulley=cord(root,cream),lantern=star(root,mat),kite=group(root)
  for(const s of sides){
    const l=ball(face,neon(gold),s*1.66,.04,1,.23)
    lamps.push(l)
    const wing=group(kite)
    box(wing,s>0?'#ff4b52':'#ffd04c',s*.36,0,0,.72,1.44,.09,.035)
    rod(wing,cream,[s*.7,.7,.08],[-s*.7,-.7,.08],.032)
  }
  for(let j=0;j<5;j++)box(kite,j%2?'#fff7a5':'#ff5862',-.87-j*.28,-.89-.19*j,0,.32,.21,.095).rotation.z=j*.35
  ball(kite,cream,0,0,.12,.15)
  kite.rotation.z=pi/4
  bake(kite,cloth)
  const lines=sides.map(()=>cord(root,cream,.039))
  const guide=ring(root,neon(aqua),0,0,0,1.18,.063)
  anim.push(()=>{
    lift.position.set(...pos(w.lift));lift.visible=w.index<2
    lantern.position.set(w.lift.x,4.05+.12*Math.cos(w.t*4),-w.lift.d)
    lantern.rotation.y=w.t*2;lantern.visible=lift.visible&&!celebrating(w)
    pulley(lift.visible?pos(w.lift,.1):null,[0,5.2,-4])
    lamps.forEach((l,i)=>l.material.color.set(w.stars[i].hit?aqua:'#ba5328'))
    kite.visible=w.index===2
    const released=w.stars[2].hit?Math.min(1,(2.4-w.rest)/2.4):0
    guide.visible=kite.visible&&!released&&w.charge<1
    guide.position.set(0,2+w.charge*2.45,-.6)
    guide.rotation.x=-.54
    kite.position.set(w.kiteX+released*3,2+w.charge*2.45+released*1.46,-.6-released*2)
    kite.rotation.z=pi/4+.22*Math.cos(w.t*3)
    lines.forEach((l,i)=>l(kite.visible&&!released?pos(w.players[i],1):null,kite.position.toArray()))
  })
}
export function encounters(ctx){
  const {w,root,neon,anim}=ctx
  if(w.n===4)return clouds(ctx)
  deck(ctx)
  if(w.n===3)queen(ctx)
  if(w.n===5)theatre(ctx)
  if(w.n===6)town(ctx)
  for(let i=0;i<2;i++){
    const plate=group(root),light=neon(palette[i])
    cyl(plate,plum,0,.038,0,1.025,.07)
    cyl(plate,palette[i],0,.089,0,.93,.065)
    flatRing(plate,light,0,.14,0,.98,.075)
    flatRing(plate,cream,0,.15,0,.75,.026)
    const petals=group(plate),charged=new T.Color(aqua)
    if(w.n===3){
      for(let k=0;k<10;k++){
        const h=group(petals);h.rotation.y=pi*k/5
        ball(h,i?'#ff9fbe':'#fff492',0,.086,.96,.233,.103,.36)
      }
      flatRing(petals,i?'#af1640':'#bf6215',0,.16,0,1.08,.071)
      bake(petals,ctx.mat,false)
    }
    const pointer=cyl(plate,w.n===3?plum:light,0,1.1,0,.244,.39,.01,5)
    anim.push(()=>{
      const f=w.pads[i],p=w.players[i]
      const active=w.n===3?w.loaded[i]:w.grips[i]
      plate.visible=!(w.n===6&&w.index<2&&i!==w.lead)&&!celebrating(w)
      if(w.n===5&&w.grips[i])plate.visible=false
      if(w.n===3){
        plate.visible=!celebrating(w)&&!w.reset&&!w.open&&!active&&w.shot?.id!==i&&!(w.mark&&i===w.lead)
        petals.rotation.y=w.t*.61
        petals.scale.setScalar(.94+w.energy[i]*.32)
        light.color.set(palette[i]).lerp(charged,w.energy[i])
      }
      plate.position.set(...pos(f))
      if(w.n!==3)light.color.set(active?aqua:palette[i])
      pointer.position.y=1.08+.16*Math.cos(w.t*5)
      pointer.visible=Math.hypot(f.x-p.x,f.d-p.d)>1.08
    })
  }
  if(w.n!==6){
    // Draw the hit area at constant width, clipped to the board.
    const shader=ctx.extra(new T.ShaderMaterial({
      uniforms:{radius:{value:0}},transparent:true,depthWrite:false,
      vertexShader:'varying vec2 xy; void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 xy;uniform float radius;
        void main(){
          float d=abs(length(xy-vec2(0.,4.))-radius);
          float a=1.-smoothstep(.2,.48,d);
          if(a<.01) discard;
          gl_FragColor=vec4(mix(vec3(1.,.91,.45),vec3(1.,.04,.21),smoothstep(.025,.09,d)),a);
        }`
    }))
    const wave=new T.Mesh(new T.PlaneGeometry(13.6,8.52),shader)
    wave.userData.baked=true;wave.rotation.x=-pi/2;wave.position.y=.21
    root.add(wave)
    anim.push(()=>{
      wave.visible=w.wave>=0
      shader.uniforms.radius.value=w.wave
    })
  }
}
