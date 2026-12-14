'use strict'
const $=s=>document.querySelector(s)
const iconPaths={
 play:'<path fill="currentColor" d="M6 4Q6 2 8 3L21 11Q23 12 21 13L8 21Q6 22 6 20Z"/>',
 book:'<path d="M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21M5 9l4 1m6 0 4-1"/>',
 movie:'<rect x="2" y="5" width="20" height="15" rx="3"/><path d="M10 9 16 12.5 10 16Z" fill="currentColor" stroke-width="1"/>',
 sound:'<path d="M3 9H7L12 5V19L7 15H3ZM16 8Q19.5 12 16 16M19 5Q25 12 19 19"/>',
 mute:'<path d="M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15"/>',
 full:'<path d="M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14"/>',
 shrink:'<path d="M10 4V10H4M20 10H14V4M14 20V14H20M4 14H10V20"/>',
 pad:'<path d="M8 6H16Q20 6 21 11L22.4 17Q22 22 17 17L15 15H9L7 17Q2 22 1.6 17L3 11Q4 6 8 6Z M6 11H10M8 9V13M15 12h.1M18 10h.1"/>',
 arrow:'<path d="M4 12H20M14 6L20 12L14 18"/>',
 left:'<path d="M20 12H4M10 6L4 12L10 18"/>',
 pause:'<path d="M8 6V18M16 6V18" stroke-width="4"/>',
 close:'<path d="M5 5L19 19M5 19L19 5"/>',
 home:'<path d="m2 11 10-8 10 8M5 9V21H10V15H14V21H19V9"/>',
 restart:'<path d="M3 4V10H9M3 10A9 9 0 1 1 4 17"/>'
}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+iconPaths[k]+'</svg>'
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
const modal=$('#modal'),hud=$('#hud'),held=new Set(),jumps=[false,false]
let world=null,watch=false,screen='',page=0,after=0,acc=0,prev=0
let music=true,ac,volume,beat=0,nextBeat=0
const controls=[['KeyA','KeyD','KeyW'],['ArrowLeft','ArrowRight','ArrowUp']]
const scores=[0,0,0]
function audio(){
  if(!window.AudioContext)return
  if(!ac){
    ac=new AudioContext()
    volume=ac.createGain();volume.connect(ac.destination)
  }
  if(ac.state==='suspended')ac.resume().catch(()=>{})
  volume.gain.setTargetAtTime(music?.5:0,ac.currentTime,.015)
}
function note(midi,length=.4,gain=.08,delay=0,type='sine'){
  if(!music||!ac||ac.state!=='running')return
  const osc=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay
  osc.frequency.value=440*Math.pow(2,(midi-69)/12);osc.type=type
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.02)
  g.gain.exponentialRampToValueAtTime(.0001,t+length)
  osc.connect(g);g.connect(volume)
  osc.start(t);osc.stop(t+length+.05)
}
function musicLoop(){
  if(!music||!ac||document.hidden||ac.currentTime<nextBeat)return
  const tone=world?[0,5,-3][world.n]:0
  const scale=[60,64,67,74,72,67,64,67,57,60,64,71,72,64,60,64,53,60,65,69,72,69,65,60,55,62,67,69,71,67,62,59]
  const i=beat++%scale.length
  if(i%8===0)note(scale[i]+tone-12,2.7,.077)
  note(scale[i]+tone,1.35,.037)
  if(i%4===2)note(scale[(i+1)%32]+tone+12,1.5,.025,.09)
  nextBeat=ac.currentTime+(world?.285:.38)
}
function signal(type,x,y,id=0){
  if(type==='land'){burst(x,y,'#fff3c1',4);note(41,.12,.04);return}
  if(type==='jump'){note(65+id*5,.17,.065);note(72+id*5,.19,.03,.05);return}
  if(type==='star'||type==='win'){
    burst(x,y,'#fff6b1',type==='star'?22:100)
    ;(type==='win'?[60,64,67,72,76,79,84]:[79,83,86]).forEach((n,i)=>note(n,.77,.133,.085*i))
  }else{
    burst(x,y,colors[id],type==='pad'?14:30)
    const n=({back:50,pad:68+id*4,unlock:74,dock:81})[type]
    note(n,.6,.11);note(n+7,.7,.09,.15)
  }
}
const button=(key,label,ic,style='')=>'<button class="'+style+'" data-do="'+key+'">'+(ic?icon(ic):'')+label+'</button>'
function clearInput(){held.clear();jumps.fill(false)}
function show(key='',html=''){
  screen=key;clearInput()
  $('#home').inert=hud.inert=!!key
  html=html.replace(/src="assets\/([^"]+)"/g,(_,f)=>'src="'+asset(f)+'"')
  modal.hidden=!key
  modal.innerHTML=key?'<button class="round close" aria-label="关闭" data-do="close">'+icon('close')+'</button><div class="panel">'+html+'</div>':''
  $('#top').hidden=!!key
}
function home(){
  show();world=null;watch=false;particles.length=0
  $('#home').hidden=$('#cover').hidden=false;hud.hidden=$('[data-do=pause]').hidden=true
}
function start(n=0,demo=false){
  show();world=makeWorld(n,signal);watch=demo;acc=0;after=0;particles.length=0
  $('#home').hidden=$('#cover').hidden=true;hud.hidden=$('[data-do=pause]').hidden=false
  $('#zone').textContent=chapterNames[n]
  $('#part').textContent='0'+(n+1)
  setControls()
  updateHUD()
}
function setControls(){
  $('#keys').className=watch?'watch':''
  $('#keys').innerHTML=watch?'演示中　'+button('take','双人接手','play')+button('skip','下一关','arrow')+button('home','退出','close'):
    '<span>大麦 <kbd>A</kbd><kbd>D</kbd> 移动 <kbd>W</kbd> 跳</span><span>小满 <kbd>←</kbd><kbd>→</kbd> 移动 <kbd>↑</kbd> 跳</span>'
  $('#touch').hidden=watch
}
function updateHUD(){
  const aim=hint(world),count=world.stars.filter(s=>s.hit).length
  if($('#aim').textContent!==aim)$('#aim').textContent=aim
  const text='★'.repeat(count)+'☆'.repeat(3-count)
  if($('#stars').textContent!==text)$('#stars').textContent=text
}
function pause(){
  if(!world||world.win)return
  show('pause','<h2>'+chapterNames[world.n]+'</h2>'+button('continue','继续冒险','play','gold')+
    '<div class="actions">'+button('retry','重新开始','restart')+button('help','操作指南','pad')+button('chapters','章节选择','book')+button('home','回到首页','home')+'</div>')
}
function chapters(){
  show('chapters','<h2>章节选择</h2><div class="chapters">'+chapterNames.map((name,i)=>
    '<button class="chapter" data-do="level'+i+'"><img src="assets/'+views[i]+'.webp" alt=""><small>第'+('一二三'[i])+'章 '+('★'.repeat(scores[i]))+'</small>'+name+'</button>').join('')+'</div><div class="actions">'+button('sketch','翻看原画','book')+button('demo','观看演示','movie')+'</div>')
}
function help(){
  show('help','<h2>操作指南</h2><div class="guide">'+names.map((name,i)=>'<div><img src="assets/p'+i+'0.webp" alt=""><strong>'+name+'</strong><p><kbd>'+['A','←'][i]+'</kbd><kbd>'+['D','→'][i]+'</kbd> 移动　<kbd>'+['W','↑'][i]+'</kbd> 跳跃</p></div>').join('')+'</div>'+
    '<p>两人共用一个键盘，分别踩住自己颜色的按钮。</p><p>收集沿途的纸星星，一起走进树屋。掉下去会在附近重来。</p><p>按 Esc 暂停，按 R 重玩本关。触屏请横过来玩。</p><div class="actions">'+button(world?'continue':'start',world?'继续冒险':'开始冒险','play','gold')+'</div>')
}
function sketch(){
  const captions=['高高低低的圆墩变成了蘑菇。一个人踩住按钮，另一个人先过河。','长嘴怪最爱吃玉米。爸爸和女儿一起开饭，它就让出一条路。','四格大转盘藏在月光下的钟楼里。两块吊板都坐满，它才肯转。']
  show('sketch','<h2>原画手册 · '+(page+1)+' / 3</h2><div class="album"><button class="round" aria-label="上一页" data-do="prev">'+icon('left')+'</button><div class="drawing '+(page===0?'first':'')+'"><img alt="第'+(page+1)+'关手绘原稿" src="assets/page'+page+'.jpg"></div><button class="round" aria-label="下一页" data-do="next">'+icon('arrow')+'</button></div><p>'+captions[page]+'</p><div class="actions">'+button('level'+page,'进入「'+chapterNames[page]+'」','play','gold')+'</div>')
}
function finish(){
  const n=world.n,count=world.stars.filter(s=>s.hit).length
  if(watch&&n<2){start(n+1,true);return}
  if(!watch)scores[n]=Math.max(scores[n],count)
  const title=watch?'演示结束':n===2?'我们到家啦！':chapterNames[n]+' · 完成'
  const line=watch?'现在，轮到你们一起出发了。':n===2?'献给画下这段冒险的女儿，和陪她一起闯关的爸爸。':'这一页，你们找到了 '+count+' 颗纸星星。'
  show('win','<h2>'+title+'</h2><div style="font-size:2.2em;color:#ffcd55;letter-spacing:.3em">'+'★'.repeat(count)+'☆'.repeat(3-count)+'</div><p>'+line+'</p><div class="actions">'+button(watch?'start':n===2?'sketch':'skip',watch?'开始冒险':n===2?'翻看原画':'下一章',n===2?'book':'arrow','gold')+button('retry','再来一次','restart')+button('home','回到首页','home')+'</div>')
}
function closePanel(){
  if(screen==='win'||world?.win)home()
  else if(world&&screen!=='pause')pause()
  else show()
}
function act(k){
  audio();note(74,.23,.06)
  if(k.startsWith('level')){start(+k.slice(-1));return}
  switch(k){
    case 'start':scores.fill(0);start();break
    case 'demo':start(0,true);break
    case 'take':
      if(world.win)start(world.n)
      else {watch=false;clearInput();setControls()}
      break
    case 'continue':show();break
    case 'home':home();break
    case 'retry':start(world.n,watch);break
    case 'skip':start((world.n+1)%3,watch);break
    case 'chapters':chapters();break
    case 'sketch':page=0;sketch();break
    case 'prev':page=(page+2)%3;sketch();break
    case 'next':page=(page+1)%3;sketch();break
    case 'pause':pause();break
    case 'close':closePanel();break
    case 'help':help();break
    case 'full':
      if(document.fullscreenElement)document.exitFullscreen()
      else document.documentElement.requestFullscreen?.().catch(()=>{})
      break
    case 'sound':
      music=!music;audio()
      $('[data-do=sound]').innerHTML=icon(music?'sound':'mute')
      $('[data-do=sound]').ariaLabel=music?'关闭声音':'开启声音'
      break
  }
}
document.addEventListener('fullscreenchange',()=>{$('[data-do=full]').innerHTML=icon(document.fullscreenElement?'shrink':'full')})
document.addEventListener('click',e=>{
  const target=e.target.closest('[data-do]')
  if(target){target.blur();act(target.dataset.do)}
  else if(e.target===modal)closePanel()
})
function down(code){
  if(held.has(code))return
  held.add(code)
  if(code==='KeyW')jumps[0]=true
  if(code==='ArrowUp')jumps[1]=true
}
addEventListener('keydown',e=>{
  const code=e.code
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(['Escape','KeyR','Enter',...controls.flat()].includes(code)&&e.repeat){e.preventDefault();return}
  if(code==='Escape'){screen?closePanel():pause();return}
  if(screen==='sketch'&&['ArrowRight','ArrowLeft'].includes(code)){act(code==='ArrowLeft'?'prev':'next');return}
  if(screen)return
  if(!world&&code==='Enter'&&e.target===document.body)act('start')
  if(world&&code==='KeyR')act('retry')
  if(world&&controls.flat().includes(code)){e.preventDefault();down(code)}
})
addEventListener('keyup',e=>held.delete(e.code))
addEventListener('blur',clearInput)
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();if(world&&!screen&&!watch)pause()}})
$('#touch').innerHTML=controls.map(group=>'<div>'+group.map((code,i)=>'<button data-code="'+code+'">'+'←→↑'[i]+'</button>').join('')+'</div>').join('')
for(const b of document.querySelectorAll('[data-code]')){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down(b.dataset.code)}
  b.onlostpointercapture=()=>held.delete(b.dataset.code)
}
function frame(now){
  const dt=Math.min(.066,(now-prev)/1000);prev=now
  musicLoop()
  if(world&&!screen){
    acc+=dt
    while(acc>=stepTime&&!world.win){
      const input=watch?world.players.map(p=>pilot(world,p)):controls.map(([l,r],i)=>({dir:Number(held.has(r))-Number(held.has(l)),jump:jumps[i]}))
      tick(world,input)
      acc-=stepTime;jumps.fill(false)
    }
    updateHUD()
    if(world.win){after+=dt;if(after>1.1)finish()}
  }
  if(!screen)paint(world,now/1000,dt)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
