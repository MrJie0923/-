import {create,pilot,tick,green} from '../../src3d/world.mjs'
import plan from './plan.cjs'
import fs from 'node:fs'
const frames={},events=[]
for(const [name,n,lo,hi,start,end] of plan){
 const w=create(n,(type,p)=>{
   if(w.t>=start&&w.t<end)events.push([lo+(w.t-start)/(end-start)*(hi-lo),type,p?.id??-1])
 })
 let steps=0
 for(let i=0;i<(hi-lo)*30;i++){
   const limit=Math.round(120*(start+(end-start)*i/(30*(hi-lo))))
   while(steps<limit&&!w.win){tick(w,w.players.map(p=>pilot(w,p)));steps++}
   const q=w.rounds[w.index]
   frames[lo*30+i]={n,shot:name,i,stars:w.stars.filter(a=>a.hit).length,charge:w.charge||0,open:w.open||0,gate:w.gate||0,
     armor:w.required-w.pairs,loaded:q?.loaded,mark:w.mark,held:q?.held,aligned:w.aligned,done:q?.done,green:n===2&&green(w,q)}
 }
}
fs.writeFileSync(new URL('../work/cues.json',import.meta.url),JSON.stringify({events,frames}))
console.log(events.filter(([,v])=>!['jump','double','land'].includes(v)).map(([t,v])=>t.toFixed(1)+' '+v).join(', '))
