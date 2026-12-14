import * as T from 'three'
import {group,ball,box,cyl,ring,flatRing,bake,rod,star,flower,palette} from './sculpt.mjs'
import {cabin} from './story.mjs'
import {clamp} from './world.mjs'
const pi=Math.PI,ink='#33203c',cream='#fff3bf',gold='#ffb82d',sea='#006970',mint='#51ffba',wood='#7c3929'
const sides=[-1,1],sin=Math.sin,cos=Math.cos
function disc(g,c,x,y,z,r,d=.12,n=36){
  return cyl(g,c,x,y,z,r,d,r,n).rotateX(pi/2)
}
function link(parent,c,r){
  const m=cyl(parent,c,0,0,0,r,1,r,12),up=new T.Vector3(0,1,0),v=new T.Vector3()
  return (a,b)=>{
    m.position.set(...a)
    v.set(...b).sub(m.position)
    m.position.addScaledVector(v,.5)
    m.scale.y=v.length()
    m.quaternion.setFromUnitVectors(up,v.normalize())
  }
}
function arrow(root,color){
  const g=group(root)
  for(const [c,z,r] of [[ink,0,.12],[color,.093,.072]]){
    for(const s of sides)rod(g,c,[-.28,s*.28,z],[.028,0,z],r)
    rod(g,c,[-.78,0,z],[0,0,z],r)
  }
  return g
}
function face(g,x,y,z,r){
  ball(g,cream,x,y,z,r*1.24,r*1.28,r*.57)
  ball(g,'#281834',x+.04,y,z+r*.4,r,r*1.08,r*.47)
  ball(g,'#ffffff',x-.09,y+.1,z+r*.86,r*.34)
  ball(g,cream,x+.14,y-.11,z+r*.85,r*.135)
}
function birdStage({root,w,mat,cloth,anim,neon}){
  const body=group(root,-5.45,1.14,0),down=group(body)
  ball(down,sea,0,0,0,1.91,1.24,1.08)
  ball(down,'#62d2ad',.23,-.3,.23,1.66,.9,.94)
  for(let j=0;j<3;j++){
    ball(down,['#0b6167','#139f99','#44c4bb'][j],-1.72,.16+j*.22,0,1.16,.23,.28).rotation.z=-.23-j*.18
  }
  for(const s of sides){
    cyl(down,'#b75d26',s*.72,-1.53,0,.13,1.39)
    for(let i=-1;i<=1;i++)ball(down,gold,s*.72+i*.2,-2.08,.23,.15,.15,.46)
  }
  box(down,wood,0,1.02,0,3.18,.45,1.23,.2)
  box(down,'#f27549',0,1.21,0,3.03,.17,1.23,.08)
  for(let j=-6;j<=6;j++)ball(down,cream,j*.215,1.02,.627,.043)
  bake(down,cloth)
  const wing=group(body,.6,.17,1.09)
  for(let j=0;j<5;j++){
    ball(wing,['#064669','#077780','#00a9a5','#26c8b2','#b1de46'][j],-1+j*.17,.29-j*.17,j*.05,1.24-.12*j,.265,.14).rotation.z=.15+j*.1
  }
  bake(wing,cloth)
  const perch=group(root,-5.3,-1.15,0)
  cyl(perch,'#a34925',0,-1.95,0,1.54,4,1.78,20)
  for(let i=0;i<16;i++)cyl(perch,i%2?wood:'#bb6937',1.3*cos(i*pi/8),-2,1.3*sin(i*pi/8),.29,3.86)
  cyl(perch,'#fbbe66',0,0,0,1.86,.36)
  for(let i=1;i<6;i++)flatRing(perch,'#c97739',0,.185,0,.28*i,.024)
  for(const y of [-.34,-.53,-2.2])flatRing(perch,gold,0,y,0,1.61,.105)
  // A brass spring lets the toy chest rock back on each hit.
  const stand=group(perch,10.2,0,0)
  cyl(stand,wood,0,-3.16,0,1.84,1.56,2.12)
  cyl(stand,gold,0,-2.45,0,1.95,.21)
  cyl(stand,wood,0,-1.22,0,.62,2.4)
  for(let j=0;j<6;j++)flatRing(stand,'#eda339',0,-2.3+.34*j,0,.92,.115).rotation.z=.075
  box(stand,wood,0,-.41,0,4.5,.32,1.94)
  box(stand,gold,0,-.56,0,4.25,.13,1.99)
  bake(perch,mat)
  const neck=Array.from({length:18},(_,i)=>ball(root,['#00767b','#21b7b2','#32cfc0','#f2bc37'][i%4],0,0,0,.49,.44,.45))
  const head=group(root),mask=group(head)
  ball(mask,'#008084',0,0,0,1.12,1.11,.96)
  ball(mask,'#41beaa',.03,-.14,.16,1.05,.88,.91)
  ball(mask,'#ffedaf',.27,-.31,.37,.81,.68,.71)
  for(let i=0;i<3;i++)ball(mask,[sea,'#00af9a','#ace043'][i],-.74+.29*i,.86,0,.19,.68,.18).rotation.z=1.12-i*.27
  face(mask,.08,.16,1,.353)
  ball(mask,'#ff8756',-.31,-.29,1.01,.21,.108,.057)
  // Two carved halves, with the tip at local (2.95,0).
  for(const [h,r,c] of [[.062,.39,'#ffb811'],[-.147,.258,'#ed681d']]){
    const b=cyl(mask,c,1.88,h,.18,.028,2.18,r,20)
    b.rotation.z=-pi/2+(h>0?-.05:.13)
  }
  ball(mask,wood,1.17,.16,.48,.073,.051,.03)
  for(const s of sides)ring(mask,gold,-.57,-.47,s*.76,.176,.045)
  bake(mask,mat)
  const reins=palette.map(c=>link(root,c,.035))
  const crate=group(root,4.9,1.38,0),panels=group(crate)
  crate.userData.radius=3.2
  box(panels,'#74312a',0,0,0,4.85,5.61,1.98,.32)
  for(let k=-2;k<=2;k++){
    box(panels,k%2?'#bd4b32':'#d85c34',k*.906,0,1,.89,5.25,.15,.048)
    for(const s of sides)ball(panels,'#862a24',k*.906,s*1.97,1.08,.046,.147,.014)
  }
  for(const s of sides){
    box(panels,wood,0,2.58*s,0,5.1,.48,2.32)
    box(panels,'#f49e40',0,2.57*s,1.18,5.1,.36,.12)
    box(panels,'#733729',2.23*s,0,1.06,.4,5.22,.17)
    for(const t of sides){
      box(panels,gold,2.18*s,2.37*t,1.27,.74,.8,.17)
      disc(panels,wood,2.18*s,2.37*t,1.38,.128,.11,6)
    }
  }
  ball(panels,ink,0,-1.04,1.14,1.79,.68,.17)
  for(let j=-4;j<=4;j++){
    const x=j*.356,y=Math.sqrt(1-(x/1.8)**2)
    for(const s of sides)cyl(panels,cream,x,-1.04+s*.381*y,1.332,.009,.49*y,.239,4).rotation.z=s>0?pi:0
  }
  cyl(panels,'#ffb145',0,-.005,1.32,.035,.54,.32,3)
  for(let i=-1;i<=1;i++)disc(panels,'#531834',i*.63,2.05,1.19,.25)
  bake(panels,mat)
  const normal=group(crate),cross=group(crate)
  for(const s of sides){
    face(normal,s*.93,.68,1.16,.483)
    box(normal,ink,s*.95,1.44,1.32,1.35,.22,.17).rotation.z=s*.35
    for(const t of sides)rod(cross,ink,[s*.93-.5,.72+t*.52,1.35],[s*.93+.5,.72-t*.52,1.35],.14)
  }
  bake(normal,mat);bake(cross,mat)
  const lives=[-1,0,1].map(i=>ball(crate,neon('#ffda48'),.63*i,2.05,1.29,.17))
  const key=group(root,2.39,1,1.36)
  const brass=group(key)
  disc(brass,wood,0,0,0,.67,.26,12);ring(brass,gold,0,0,.148,.54,.092)
  bake(brass,mat)
  const lens=neon('#ff8b46'),light=neon('#fff4b4')
  disc(key,lens,0,0,.16,.459)
  ring(key,light,0,0,.25,.27,.042)
  const shutter=group(key)
  for(let i=-1;i<=1;i++)box(shutter,ink,i*.26,0,.33,.21,.72,.08)
  bake(shutter,mat)
  const dash=Array.from({length:10},()=>ball(root,light,0,0,0,.055))
  const pointer=arrow(root,light)
  const acorn=group(root)
  ball(acorn,'#ff823b',0,0,0,.32,.4,.32)
  ball(acorn,wood,0,.21,0,.396,.24,.396)
  ball(acorn,'#99f647',.16,.49,0,.29,.089,.13).rotation.z=.57
  ring(acorn,cream,0,0,0,.51,.03)
  bake(acorn,mat)
  const tickets=sides.map(s=>{
    const g=group(root)
    box(g,cream,0,0,0,1.31,.79,.09)
    for(const t of sides)box(g,palette[+(s===1)],.51*t,0,.049,.18,.74,.03)
    bake(g,mat)
    star(g,mat).scale.setScalar(.55)
    return g
  })
  anim.push(()=>{
    const t=w.t,done=w.phase==='finish',r=w.reach
    acorn.visible=!!w.acorn
    if(w.acorn){
      acorn.position.set(w.acorn.x,w.acorn.y,-w.acorn.d)
      acorn.rotation.z=t*8
    }
    const x=-1.79-1.05*w.charge+(1.31+1.05*w.charge)*r,y=w.aim
    head.position.set(x,y,.48)
    wing.rotation.z=sin(t*4)*.092-.38*r
    for(let j=0;j<neck.length;j++){
      const u=j/(neck.length-1)
      neck[j].position.set(-4.04+(x+4.04)*u,1.32+(y-1.32)*u-.33*sin(u*pi),u*.44)
    }
    w.players.forEach((p,i)=>reins[i]([p.x+.41,p.y+.76,.3],[x-.58,y-.46+.085*sides[i],1.34]))
    key.position.y=w.lockY;key.visible=!done
    shutter.visible=!w.open
    const ready=w.aligned&&w.charge===1
    lens.color.set(!w.open?'#79677b':ready?mint:'#ff5538')
    light.color.set(ready?mint:'#fff695')
    dash.forEach((d,i)=>{
      d.visible=!done&&r<.1
      d.position.set(x+2.97+(2.36-x-2.97)*i/10,y,1.52)
    })
    pointer.visible=!done&&w.phase==='aim'
    pointer.position.set(1.45+.06*sin(6*t),y,1.66)
    pointer.rotation.z=Math.abs(w.lockY-y)<.4?0:Math.sign(w.lockY-y)*pi/2
    const kick=done?Math.max(0,1-w.elapsed*1.55):w.recoil
    crate.rotation.z=.017*sin(t*3)+.19*kick*sin(t*33)-(done?.14:0)
    crate.position.x=4.9+.42*kick
    normal.visible=!done&&kick<.28;cross.visible=!normal.visible
    lives.forEach((l,i)=>l.visible=i<3-w.strike)
    tickets.forEach((g,i)=>{
      g.visible=done
      const u=clamp(w.elapsed/1.6,0,1)
      g.position.set(4.9-5*u+1.03*sides[i],1.4+1.85*u+1.9*sin(u*pi),2.1)
      g.rotation.z=.23*sides[i]+.1*sin(t*5)
    })
  })
}

function meadow({root,w,mat,cloth,anim,neon}){
  const bulbs=neon('#fff7ad'),green=neon(mint)
  const lamps=palette.map(c=>neon(c))
  const turf=group(root)
  box(turf,'#542e54',0,-4.97,-1.09,15,1.52,1.73,.25)
  for(let i=-9;i<=9;i++){
    box(turf,i%2?'#853859':'#ab4765',i*.76,-4.97,-.2,.73,1.18,.1,.08)
    disc(turf,gold,i*.76,-4.95,-.09,.136)
    ball(root,bulbs,i*.76,-4.95,0,.087)
  }
  for(const y of [-4.29,-5.59])box(turf,gold,0,y,-1.1,15,.135,2.1)
  for(const s of sides){
    const g=group(turf,s*9,s>0?.65:0,0)
    box(g,'#925640',0,-3.26,-.28,4.1,6.1,3.09,.46)
    box(g,'#47833a',0,-.53,-.28,4.22,.75,3.21,.32)
    box(g,'#98d637',0,-.19,-.28,4.21,.38,3.23,.19)
    for(let j=0;j<12;j++){
      const x=(j-5.5)*.33
      ball(g,j%2?'#729b26':'#8abe35',x,-.29,1.22,.266,.28+.25*sin(j*5)**2,.19)
      flower(g,x,0,-1.25,.95+.52*cos(j*2),[cream,'#ff7b79',gold][j%3])
      if(j%2)flower(g,x,-.11,1.21,.65,j%3?cream:'#fa61a0')
    }
    for(let j=0;j<20;j++){
      const x=(j%5-2)*.78
      box(g,j%3?'#9d5c3b':'#b37042',x,-1.05-Math.floor(j/5)*.77,1.24,.74,.725,.14,.064)
    }
    for(let j=-1;j<=1;j++){
      const x=s*(1.39+j*.31)
      ball(g,j?'#338752':'#63ac33',x,.27,-1.02,.35,.84-j*.25,.32).rotation.z=j*.16
    }
  }
  // Checkered boarding pennant.
  rod(turf,wood,[-7.48,0,-.66],[-7.48,2.52,-.66],.056)
  ball(turf,gold,-7.48,2.5,-.66,.107)
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)box(turf,(i+j)%2?'#f75843':cream,-7.58-.182*i,2.29-.18*j,-.66,.18,.18,.066,.01)
  bake(turf,mat)
  const hubs=[],cars=[],rims=[]
  const bell=group(root),bellLight=neon(gold)
  cyl(bell,bellLight,0,0,0,.19,.56,.42)
  flatRing(bell,gold,0,-.26,0,.39,.068)
  ball(bell,cream,0,-.35,0,.13)
  ring(bell,cream,0,.33,0,.12,.044)
  for(let k=0;k<2;k++){
    const x=sides[k]*3.56,body=group(root,x,2.48,-1.14),support=group(body)
    body.userData.radius=3.05
    const trim=k?'#872857':'#085577',metal=k?'#ff6e73':'#19baba'
    for(const s of sides){
      rod(support,trim,[0,0,-.2],[s*1.72,-6.75,-.2],.24)
      rod(support,gold,[0,0,.012],[s*1.72,-6.75,.012],.043)
    }
    for(let i=1;i<=4;i++)box(support,trim,0,-1.45*i,-.26,.75*i,.17,.29)
    bake(support,mat)
    const spin=group(body),wheel=group(spin)
    ring(wheel,trim,0,0,0,2.86,.176)
    ring(wheel,gold,0,0,.132,2.86,.065)
    ring(wheel,metal,0,0,0,2.54,.104)
    for(let i=0;i<12;i++){
      const a=i*pi/6
      rod(wheel,metal,[0,0,0],[2.78*cos(a),2.78*sin(a),0],.064)
      rod(wheel,gold,[.68*cos(a+.53),.68*sin(a+.53),.06],[2.57*cos(a),2.57*sin(a),.06],.032)
      disc(wheel,cream,2.86*cos(a),2.86*sin(a),.16,.153)
    }
    disc(wheel,trim,0,0,.21,.81,.41)
    ring(wheel,gold,0,0,.41,.7,.074)
    bake(wheel,mat)
    const hub=star(body,mat);hub.position.z=.56;hub.scale.setScalar(.92)
    hubs.push(hub);rims.push(spin)
    for(let i=0;i<36;i++){
      const a=i*pi/18
      ball(spin,i%3?bulbs:green,2.86*cos(a),2.86*sin(a),.284,i%3?.063:.096)
    }
    for(let i=0;i<6;i++){
      const g=group(root),cart=group(g)
      const player=i<2,shade=player?palette[i]:trim
      g.userData.radius=.84
      box(cart,shade,0,-.21,0,1.65,.41,1.13,.16)
      box(cart,cream,0,-.105,0,1.69,.095,1.16)
      box(cart,shade,0,.48,-.46,1.48,1.04,.23,.13)
      for(const s of sides){
        rod(cart,gold,[s*.714,0,-.14],[s*.714,1.69,-.14],.056)
        rod(cart,cream,[s*.714,1.66,-.14],[0,1.95,-.34],.054)
        rod(cart,trim,[s*.714,1.36,-.37],[0,.98,-1.19],.061)
      }
      ball(cart,shade,0,1.84,-.13,.961,.207,.56)
      for(let j=-3;j<=3;j++)ball(cart,j%2?shade:cream,j*.229,1.744,.245,.14,.146,.1)
      disc(cart,trim,0,-.16,.608,.22)
      bake(cart,mat)
      ball(g,player?lamps[i]:bulbs,0,-.16,.694,.135)
      if(!player)g.scale.setScalar(.65)
      cars.push({i,k,g})
    }
  }
  const paths=palette.map((c,i)=>{
    const pad=w.pads[i]
    cyl(root,c,pad.x,pad.y+.045,0,.69,.1)
    const rim=flatRing(root,lamps[i],pad.x,pad.y+.135,0,.585,.049)
    const path=group(root),points=Array.from({length:12},()=>ball(path,lamps[i],0,0,0,.059))
    const end=arrow(path,lamps[i])
    return {path,points,end,rim}
  })
  anim.push(()=>{
    const phase=w.phase,t=w.t
    bell.visible=!!w.bell
    if(w.bell){
      const p=w.players[w.bell.id]
      bell.position.set(p.x,p.y+2.14,.77)
      bell.rotation.z=.79*cos(w.bell.time*2.17)
      bellLight.color.set(w.bell.ready?mint:'#ff8433')
    }
    for(const {i,k,g} of cars){
      const a=pi+(i-.5)*pi/3+w.angles[k]
      g.position.set(sides[k]*3.56+2.86*cos(a),1.5+2.86*sin(a),i<2?0:-1.46)
      if(i>=2)g.rotation.z=sin(2*t+i)*.055
    }
    for(let i=0;i<2;i++){
      hubs[i].rotation.z=.18*sin(t*2+i)
      rims[i].rotation.z=w.angles[i]
      const {path,points,end,rim}=paths[i],p=w.players[i]
      const go=phase==='sync',dock=phase==='board',exit=phase==='exit'
      path.visible=(dock&&p.mode==='grass')||go||(exit&&p.mode!=='jump')
      const bright=(go&&w.green)||(exit&&w.lit[i])||phase==='finish'
      lamps[i].color.set(bright?mint:palette[i])
      rim.scale.setScalar((w.lit[i]?1.13:1)+.073*sin(t*4))
      if(!path.visible)continue
      const a=dock?{x:-7.42,y:.35}:p
      const b=exit?(p.mode==='land'?w.pads[i]:w.landing[i]):cabin(w,+go,i)
      const fly=p.mode!=='land',h=go?(i?1.5:1.06):dock?1.32:1.68
      const x=u=>a.x+(b.x-a.x)*u
      const y=u=>a.y+(b.y-a.y)*u+.35+h*4*u*(1-u)
      points.forEach((o,j)=>{
        const u=.08+(j+(t*3%1))*.063
        o.position.set(x(u),y(u),1.19+i*.08)
        o.scale.setScalar(.06+.022*sin(t*7-j))
      })
      end.position.set(x(.977),y(.977),.97+i*.08)
      end.rotation.z=Math.atan2(y(.977)-y(.84),x(.977)-x(.84))
      end.scale.setScalar(.78)
      if(!fly){
        points.forEach(o=>o.visible=false)
        end.position.set(b.x,b.y+2.43+.1*sin(t*5),.92)
        end.rotation.z=-pi/2
      }
    }
  })
}
export function drawStory(context){
  if(context.w.n===7)birdStage(context)
  else meadow(context)
}
