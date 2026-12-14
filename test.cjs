const {makeWorld,tick,pilot,hint}=require('./world')
const assert=require('node:assert/strict')
for(let n=0;n<3;n++){
  let falls=0
  const w=makeWorld(n,t=>{if(t==='back')falls++})
  for(let t=0;t<60*120&&!w.win;t++){
    tick(w,w.players.map(p=>pilot(w,p)))
    if(t%120===0&&process.argv.includes('-v'))console.log(n,t/120,w.players.map(p=>[Math.round(p.x),Math.round(p.y),w.floors.indexOf(p.on)]),hint(w))
  }
  console.log(n,w.win,w.time,falls,w.stars.map(s=>s.hit),w.players.map(p=>[p.x,p.y]),hint(w))
  if(!w.win||falls||!w.stars.every(s=>s.hit))process.exitCode=1
  const solo=makeWorld(n)
  for(let i=0;i<15*120;i++)tick(solo,[pilot(solo,solo.players[0]),{dir:0}])
  assert.ok(!solo.win&&!solo.puzzles.some(q=>q.done))
}
