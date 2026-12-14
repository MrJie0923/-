import assert from 'node:assert/strict'
import {create,pilot,tick,hint,dt,clockHit} from './world.mjs'
import {sample,Pads,command} from './pads.mjs'
import {Orbit} from './orbit.mjs'
const still={x:0,d:0}
const mock=(index,axes,keys=[])=>({index,axes,buttons:Array.from({length:16},(_,i)=>({pressed:keys.includes(i)}))})
const pads=new Pads()
const a=mock(2,[.05,.16],[0,2]),b=mock(5,[-1,-1],[9])
let {values}=pads.poll([null,null,a])
assert.equal(values[0].x,0)
assert.equal(values[0].edge.act,true)
assert.equal(values[0].edge.jump,true)
assert.equal(values[1].edge.jump,undefined)
assert.equal(command(1,values[1],new Set(['ArrowUp'])).d,1)
assert.equal(command(0,values[0],new Set()).act,true)
values=pads.poll([a,b]).values
assert.ok(!values[0].edge.jump&&values[0].act)
assert.equal(values[1].edge.start,true)
assert.ok(values[1].x<0&&values[1].d>0)
assert.ok(pads.poll([b]).lost)
assert.deepEqual(pads.ids,[null,5])
pads.poll([b,a]);assert.deepEqual(pads.ids,[2,5])
pads.swap();assert.deepEqual(pads.ids,[5,2])
assert.equal(sample(mock(0,[0,0],[12])).d,1)
assert.equal(sample(mock(1,[0,0],[7])).act,true)
console.log('Controllers: sticks, deadzone, D-pad, edge, mixed keyboard, two slots, reconnect, swap OK')
const warp=(p,f,x=f.x,d=f.d)=>Object.assign(p,{x,d,y:f.y,on:f,vy:0})
for(let n=0;n<3;n++){
  const events=[]
  const w=create(n,e=>events.push(e))
  for(let i=0;i<240/dt&&!w.win;i++){
    tick(w,w.players.map(p=>pilot(w,p)))
    assert.ok(w.players.every(p=>Number.isFinite(p.y+p.x+p.d)))
  }
  console.log(n,w.t.toFixed(1),w.falls,w.stars.map(s=>s.hit),hint(w))
  assert.ok(w.win)
  assert.equal(events.filter(e=>e==='checkpoint').length,2)
  assert.equal(events.filter(e=>e==='unlock').length,3)
  assert.ok(w.stars.every(s=>s.hit))
  const one=create(n)
  for(let t=0;t<25/dt;t++)tick(one,[pilot(one,one.players[0]),still])
  assert.ok(!one.win&&!one.rounds.some(q=>q.done))
}
const jump=create(0)
tick(jump,[{...still,jump:true},still]);const initial=jump.players[0].vy
for(let i=0;i<55;i++)tick(jump,[still,still])
tick(jump,[{...still,jump:true},still])
assert.ok(initial>9&&jump.players[0].vy>7.8&&jump.players[0].extra===0)
const forest=create(0),q=forest.rounds[0]
warp(forest.players[0],q.from,q.pads[0].x,q.pads[0].d)
tick(forest,[{...still,act:true},still]);assert.ok(q.paths[0].every(f=>f.live))
tick(forest,[still,still]);assert.ok(q.paths[0].every(f=>!f.live))
const timed={...still,press:true}
const food=create(1),f=food.rounds[0]
food.players.forEach((p,i)=>warp(p,f.end,f.pads[i].x,f.pads[i].d))
tick(food,[timed,timed]);assert.ok(!f.done)
f.loaded.fill(true)
tick(food,[timed,still]);for(let t=0;t<3/dt;t++)tick(food,[still,still])
tick(food,[still,timed]);assert.ok(!f.done)
tick(food,[timed,still]);assert.ok(f.done)
const clock=create(2),c=clock.rounds[0]
clock.players.forEach((p,i)=>{warp(p,c.pads[i].f);p.inv=1})
assert.ok(clockHit(clock,clock.players[0],c))
tick(clock,[timed,timed]);assert.ok(!c.done&&c.flash>0)
c.time=1.55
tick(clock,[timed,timed]);assert.ok(c.done&&c.paths.flat().every(f=>f.live))
console.log('Partner gates, double jump, corn requirement, expiry and green window OK')

// Run the new chapters through the public player input path, without skipping time.
const auto=w=>w.players.map(p=>pilot(w,p))
const runUntil=(w,ok,seconds,commands=auto)=>{
  for(let i=0;i<seconds/dt&&!ok(w);i++)tick(w,commands(w))
  assert.ok(ok(w),'Timed out in chapter '+(w.n+1)+' at '+hint(w))
}
for(let n=3;n<9;n++){
  const events=[],w=create(n,e=>events.push(e))
  let maxDrops=0
  runUntil(w,w=>w.win,80,w=>{
    assert.ok(w.players.every(p=>Number.isFinite(p.x+p.y+p.d)))
    maxDrops=Math.max(maxDrops,w.drops?.length??0)
    return auto(w)
  })
  assert.equal(w.stars.filter(s=>s.hit).length,3)
  assert.equal(events.filter(e=>e==='win').length,1)
  assert.equal(events.filter(e=>e==='star').length,3)
  if(n===3){assert.equal(maxDrops,2);assert.equal(events.filter(e=>e==='unlock').length,3)}
  if(n===4)assert.equal(w.gate,9)
  if(n===6)assert.ok(w.players.every(p=>p.cheer))
  for(const alone of [0,1]){
    const solo=create(n)
    for(let i=0;i<25/dt;i++)tick(solo,solo.players.map(p=>alone===p.id?pilot(solo,p):still))
    assert.equal(solo.stars.some(s=>s.hit),false)
    if(n===4)assert.equal(solo.gate,0)
  }
  console.log('Chapter',n+1,w.t.toFixed(1),'seconds, paired win and solo gates OK')
}
const hive=create(3)
runUntil(hive,w=>w.falls>0,5,w=>auto(w).map(c=>({...c,jump:false})))
assert.ok(!hive.stars[0].hit)
runUntil(hive,w=>w.win,55)
const flying=create(4)
runUntil(flying,w=>w.gate===2,10)
runUntil(flying,w=>w.falls>0,5,()=>[still,still])
assert.equal(flying.gate,2)
runUntil(flying,w=>w.win,40)
const knot=create(5)
runUntil(knot,w=>w.charge>.2,6)
const old=knot.charge
tick(knot,[still,still])
assert.ok(knot.charge<old&&!knot.grips.some(Boolean))
runUntil(knot,w=>w.win,40)
const roof=create(6)
runUntil(roof,w=>w.index===2&&w.charge===1,20)
tick(roof,[{...still,jump:true},still])
for(let i=0;i<130;i++)tick(roof,[still,still])
tick(roof,[still,{...still,jump:true}])
assert.ok(!roof.stars[2].hit)
runUntil(roof,w=>w.win,10)
console.log('Pulse damage, retries, interrupted tension and synchronized jump OK')

// Fourth chapter: no attack until someone moves, both casts required in order.
const idle=()=>[still,still]
const waitInGame=(w,seconds,cmd=idle)=>{
  for(let i=0;i<Math.round(seconds/dt);i++)tick(w,cmd(w))
}
const timer=create(3)
waitInGame(timer,12)
assert.equal(timer.attack,0)
assert.equal(timer.hp,6)
runUntil(timer,w=>w.mark>0,6)
waitInGame(timer,5.2)
assert.equal(timer.mark,0)
assert.equal(timer.pairs,0)
runUntil(timer,w=>w.open>0,12)
const hold={...still,act:true}
waitInGame(timer,1,()=>[hold,still])
assert.equal(timer.charge,0)
runUntil(timer,w=>!w.open,10,w=>auto(w).map(c=>({...c,act:false})))
assert.equal(timer.pairs,timer.required-1)
assert.equal(timer.stars[0].hit,false)
runUntil(timer,w=>w.index===1,16)
tick(timer,[hold,still])
runUntil(timer,w=>w.reset>0,45,idle)
waitInGame(timer,2.2)
assert.equal(timer.hp,6)
assert.equal(timer.index,1)
assert.ok(timer.stars[0].hit&&!timer.stars[1].hit)
assert.equal(timer.pairs,0)
const moves=[],battle=create(3,e=>moves.push(e))
runUntil(battle,w=>w.win,60)
assert.deepEqual(moves.filter(e=>['seed','petal'].includes(e)),
  ['seed','petal','seed','petal','petal','seed','petal','seed','seed','petal','petal','seed','seed','petal'])
assert.equal(moves.filter(e=>e==='bloom').length,7)
assert.ok(moves.includes('recharge'))
assert.ok(moves.includes('guard')&&moves.includes('dash'))
const testPad=new Pads(),padSkill=mock(0,[0,0],[3])
assert.ok(testPad.poll([padSkill]).values[0].edge.skill)
assert.ok(!testPad.poll([padSkill]).values[0].edge.skill)
const shield=create(3),use={...still,skill:true}
shield.players[1].x=.5
shield.wave=6.05
tick(shield,[use,still])
assert.equal(shield.hp,6)
waitInGame(shield,.4)
tick(shield,[use,still])
assert.ok(shield.guard<1.7)
const dodge=create(3)
tick(dodge,[still,{...use,x:1}])
waitInGame(dodge,.25)
assert.ok(dodge.players[1].x>3.7&&dodge.dash===0)
console.log('Hive order, expiry, recovery, shared guard, dash and gamepad skill OK')

const bird=create(7),tap={...hold,press:true}
tick(bird,[hold,tap])
assert.equal(bird.phase,'aim')
waitInGame(bird,1.5,()=>[hold,still])
tick(bird,[hold,tap])
assert.equal(bird.phase,'strike')
waitInGame(bird,1.3)
assert.equal(bird.falls,1)
assert.equal(bird.strike,0)
runUntil(bird,w=>w.index===1,7)
assert.equal(bird.lead,1)
runUntil(bird,w=>w.index===2,7)
assert.equal(bird.lead,0)
waitInGame(bird,4,()=>[hold,still])
assert.ok(!bird.open)
tick(bird,[hold,tap])
waitInGame(bird,1.3)
assert.equal(bird.strike,2)
assert.equal(bird.falls,2)
runUntil(bird,w=>w.win,12)

const wheels=create(8),hop={...still,jump:true}
runUntil(wheels,w=>w.phase==='first',5)
waitInGame(wheels,1,()=>[hold,still])
assert.ok(wheels.angles[0]===0)
runUntil(wheels,w=>w.phase==='sync',8)
tick(wheels,[hop,hop])
assert.equal(wheels.phase,'sync')
runUntil(wheels,w=>w.green,2,idle)
tick(wheels,[hop,still])
waitInGame(wheels,1.2)
assert.ok(!wheels.lit.some(Boolean))
assert.equal(wheels.phase,'sync')
assert.ok(wheels.players[0].y<wheels.players[1].y)
runUntil(wheels,w=>w.phase==='second',8)
assert.ok(wheels.players[0].y>wheels.players[1].y)
runUntil(wheels,w=>w.phase==='exit',8)
tick(wheels,[hop,hop])
waitInGame(wheels,1)
assert.ok(wheels.players[0].x-wheels.players[1].x>1)
assert.ok(!wheels.win)
runUntil(wheels,w=>w.win,6)
console.log('Peck timing, alternating reins, blocked latch, missed transfer, seat swap and landing OK')

const lens=new Orbit(),viewPads=new Pads()
const frames=()=>{for(let k=0;k<100;k++)lens.advance(.016,new Set(),viewPads.poll([]).values)}
const stick=sample(mock(0,[0,0,.94,-.7],[11]))
assert.ok(stick.rx>.8&&stick.ry<-.5&&stick.center)
assert.equal(sample(mock(0,[0,0,.1,.05])).rx,0)
lens.layout(true);lens.rotate(0,Math.PI/2,.2,-1);frames()
const forward={x:0,d:1}
assert.ok(lens.local(forward,0,0).x<-.99)
assert.equal(lens.local(forward,1,0).d,1)
assert.equal(lens.local(forward,0,7).d,1)
lens.layout(false);lens.rotate(2,Math.PI*2,0);frames()
assert.ok(lens.local(forward,1,3).x<-.99)
lens.center();frames()
assert.ok(lens.local(forward,1,3).d>.99)
assert.ok(Math.abs(lens.rigs[2].range-1)<.001)
const leaf=create(0)
runUntil(leaf,w=>w.players[0].ride,16)
const startD=leaf.players[0].d
waitInGame(leaf,1)
assert.equal(leaf.players[0].d,startD)
waitInGame(leaf,3,()=>[still,hold])
assert.equal(leaf.players[0].d,leaf.rounds[0].gates[0].d)
runUntil(leaf,w=>w.index===1,10)
assert.ok(leaf.rounds[0].glider.landed)
const swapCorn=create(1)
runUntil(swapCorn,w=>w.index===1&&w.rounds[1].loaded.every(Boolean),32)
const path=swapCorn.rounds[1].paths[0]
assert.ok(!path[3].live)
waitInGame(swapCorn,1.3,()=>[hold,still])
assert.ok(!path[3].live)
runUntil(swapCorn,w=>w.rounds[1].exchanged,3)
assert.ok(path[3].live)
const frozen=create(2),dial=frozen.rounds[0]
dial.time=1.5
tick(frozen,[use,still]);waitInGame(frozen,1)
assert.equal(dial.time,1.5)
waitInGame(frozen,1.6)
assert.ok(dial.time>1.5)
const bell=create(8)
runUntil(bell,w=>w.bell?.ready,10)
tick(bell,[hop,still])
assert.ok(bell.bell&&!bell.bells)
tick(bell,[still,hop])
assert.equal(bell.bells,1)
runUntil(bell,w=>w.win,30)
assert.equal(bell.bells,2)
console.log('Orbit input, split independence, leaf gates, corn relay, clock brake and both bells OK')

// Free roam has its own entry and may be explored in any order.
{
  const events=[],w=create(9,e=>events.push(e))
  runUntil(w,w=>w.win,45)
  assert.equal(w.index,3)
  assert.equal(w.falls,0)
  assert.equal(w.chime,2)
  assert.equal(w.locks,3)
  assert.deepEqual(events.filter(e=>e.startsWith('note')),['note0','note3','note1','note2','note0','note2'])
  assert.deepEqual(w.wisps.slice(0,2).map(s=>s.owner),[0,1])
  assert.equal(events.filter(e=>e==='win').length,1)
  assert.ok(events.filter(e=>e==='bloom').length>=6)
}
{
  const w=create(9),[a,b]=w.players
  const place=(p,f,t)=>warp(p,w.islands[f],t.x,t.d)
  const press={...hold,press:true}
  // Start at the organ and try pressing the other player's note.
  place(a,1,w.notes[0]);place(b,1,w.notes[3])
  tick(w,[still,press]);assert.equal(w.melody,0)
  for(const k of [0,3,1,2,0,2]){
    place(w.players[k>>1],1,w.notes[k])
    tick(w,k<2?[press,still]:[still,press])
  }
  assert.ok(w.stars[1].hit&&!w.stars[0].hit)
  place(a,0,w.drums[0])
  tick(w,[{...still,jump:true},still]);waitInGame(w,1)
  assert.equal(w.chime,0);assert.equal(b.boost,false)
  place(b,0,w.drums[1])
  tick(w,[{...still,jump:true},still]);waitInGame(w,2.4,()=>[still,hold])
  assert.equal(w.chime,1);assert.equal(a.boost,false)
  tick(w,[still,{...still,jump:true}]);waitInGame(w,2.4,()=>[hold,still])
  assert.ok(w.stars[0].hit)
  place(a,2,w.scopes[0]);place(b,2,w.scopes[1])
  Object.assign(w.scope,w.targets[0])
  waitInGame(w,1,()=>[hold,still]);assert.equal(w.locks,0)
  waitInGame(w,.55,()=>[hold,hold]);assert.ok(w.charge>.6)
  waitInGame(w,.55);assert.equal(w.charge,0)
  for(const t of w.targets){
    Object.assign(w.scope,t);waitInGame(w,.8,()=>[hold,hold])
  }
  assert.equal(w.index,3)
  place(a,3,w.finalPads[0]);place(b,3,w.finalPads[1])
  waitInGame(w,2,()=>[still,hold]);assert.equal(w.finish,0)
  waitInGame(w,6,()=>[hold,hold]);assert.ok(w.win)
}
{
  const w=create(9),p=w.players[0]
  tick(w,[{...still,skill:true,x:1},still]);assert.ok(p.vx>10)
  waitInGame(w,.38);tick(w,[use,still]);assert.equal(p.dash,0)
  warp(p,w.islands[1]);waitInGame(w,.2)
  runUntil(w,w=>w.falls===1,3,()=>[{x:1,d:0},still])
  assert.equal(p.on,w.islands[1])
  const o=new Orbit()
  o.rigs[2].angle=Math.PI/2
  assert.equal(o.local({x:0,d:1},0,9).x,-1)
  assert.equal(o.local({x:0,d:1},0,9,true).x,0)
}
console.log('Wind chimes: free route, two-way launch, music, interrupted star lock, rescue, fireworks OK')
