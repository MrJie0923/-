'use strict'
import {create as makeWorld,tick,hint,pilot,titles as chapterNames,names,dt as stepTime} from './world.mjs'
import {Stage} from './scene.mjs'
import {dragLens,lensKeys} from './orbit.mjs'
import {Studio} from './studio.mjs'
import {Pads,controls,command} from './pads.mjs'
const asset=key=>window.packed?.[key]||'assets/'+key
const views=['grove','garden','moon','hive','sky','theater','sunset','workshop','fair']
const pads=new Pads(),presses=[false,false],skills=[false,false]
let stage,settings=0,devices='',samples=[],padError=false
let gallery,visiting=false,ready=false,modelError=false
const $=s=>document.querySelector(s)
const iconPaths={
 view:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M12 5V19"/>',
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
const titleOf=n=>n===9?'风铃群岛':chapterNames[n]
const total=chapterNames.length,scores=Array(total).fill(0)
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
  const tone=world?[0,5,-3,-5,7,-2,2,-1,4,2][world.n]:0
  const scale=[60,64,67,74,72,67,64,67,57,60,64,71,72,64,60,64,53,60,65,69,72,69,65,60,55,62,67,69,71,67,62,59]
  const i=beat++%scale.length
  if(i%8===0)note(scale[i]+tone-12,2.7,.077)
  note(scale[i]+tone,1.35,.037)
  if(i%4===2)note(scale[(i+1)%32]+tone+12,1.5,.025,.09)
  nextBeat=ac.currentTime+(world?.285:.38)
}
function signal(type,p){
  const id=p.id||0
  stage.burst(p,type==='win'?55:type==='land'?3:13)
  if(type.startsWith('note')){
    const key=[60,64,67,72][+type.at(-1)]
    note(key,.77,.16);note(key+12,.39,.07,.014);return
  }
  if(type==='seed'||type==='petal'||type==='bloom'){
    const notes={seed:[57,69],petal:[76,81,88],bloom:[60,67,72,76,84]}[type]
    notes.forEach((n,i)=>note(n,.38,.09,.047*i,type==='seed'?'triangle':'sine'))
    return
  }
  if(type==='guard'||type==='dash'){note(type==='guard'?52:79,.28,.09);note(type==='guard'?64:91,.33,.06,.08);return}
  if(type==='land'){note(41,.12,.04);return}
  if(type==='jump'||type==='double'){note(65+id*5,.17,.065);note(type==='jump'?72:81,.19,.03,.05);return}
  if(type==='star'||type==='win'){
    ;(type==='win'?[60,64,67,72,76,79,84]:[79,83,86]).forEach((n,i)=>note(n,.77,.133,.085*i))
  }else{
    const n=({back:50,pad:68+id*4,unlock:74,checkpoint:81,corn:78,miss:47,recharge:86})[type]
    note(n,.6,.11);note(n+7,.7,.09,.15)
  }
}
const button=(key,label,ic,style='')=>'<button class="'+style+'" data-do="'+key+'">'+(ic?icon(ic):'')+label+'</button>'
function clearInput(){held.clear();jumps.fill(false);presses.fill(false);skills.fill(false)}
function show(key='',html=''){
  screen=key;clearInput()
  $('#home').inert=hud.inert=!!key
  html=html.replace(/src="assets\/([^"]+)"/g,(_,f)=>'src="'+asset(f)+'"')
  modal.hidden=!key
  modal.innerHTML=key?'<button class="round close" aria-label="关闭" data-do="close">'+icon('close')+'</button><div class="panel">'+html+'</div>':''
  $('#top').hidden=!!key
}
function home(){
  show();world=null;watch=false
  visiting=false;$('#studio').hidden=$('#loading').hidden=true
  $('#game').classList.remove('visiting')
  $('#scene').hidden=$('[data-do=view]').hidden=true
  $('#game').classList.remove('playing');$('#cover').style.backgroundImage=''
  $('#home').hidden=$('#cover').hidden=false;hud.hidden=$('[data-do=pause]').hidden=true
}
function stageReady(){
  if(stage)return true
  show()
  try{stage=new Stage($('#scene'))}
  catch(e){
    console.error(e)
    show('gpu','<h2>无法启动 3D 画面</h2><p>请开启浏览器图形加速后重试，或用支持 WebGL 2 的浏览器打开。</p><p><a href="纸上奇旅.html">进入经典版</a></p>')
    return false
  }
  Promise.all(stage.bodies.map(b=>b.ready)).catch(err=>{
    console.error(err);modelError=true
    stage.bodies.forEach(b=>b.backup())
    if(visiting){home();show('load','<h2>角色文件加载失败</h2><p>请打开单文件版，或刷新网页重试。</p>')}
  }).finally(()=>{ready=true;$('#loading').hidden=true})
  return true
}
function enterStudio(){
  if(!stageReady())return
  if(modelError){show('load','<h2>角色文件加载失败</h2><p>请打开单文件版，或刷新网页重试。</p>');return}
  if(!gallery){
    gallery=new Studio(stage,asset)
    gallery.actors.forEach(a=>a.ready.catch(()=>{}))
  }
  visiting=true;show()
  $('#game').classList.add('visiting')
  $('#top').hidden=$('#home').hidden=true
  $('#studio').hidden=$('#scene').hidden=false
  $('#loading').hidden=ready
  stage.W=null
}
function studioControl(k){
  if(k.startsWith('pose'))gallery.mode=+k.slice(-1)
  if(k.startsWith('cast'))gallery.id=+k.slice(-1)
  $('#keepsake').textContent=gallery.id?'女儿小满 · 风筝发夹':'大麦爸爸 · 麦穗胸针'
  if(k==='bigger'||k==='smaller')gallery.scale(k==='bigger'?.17:-.17)
  if(k==='reset')gallery.reset()
  if(k==='rotate')gallery.spin=!gallery.spin
  if(k==='compare'){
    gallery.compare=!gallery.compare;gallery.zoom=1
    $('[data-do=compare]').setAttribute('aria-pressed',gallery.compare)
  }
  document.querySelectorAll('.twins button').forEach((b,i)=>b.setAttribute('aria-pressed',i===gallery.id))
  document.querySelectorAll('#poses button').forEach((b,i)=>b.setAttribute('aria-pressed',i===gallery.mode))
}
function start(n=0,demo=false){
  show()
  if(!stageReady())return
  $('#loading').hidden=ready
  world=makeWorld(n,signal);watch=demo;acc=0;after=0
  stage.init(world)
  stage.orbit.demo=watch
  settingsLead=-1
  $('#game').classList.add('playing')
  $('#scene').hidden=false
  $('[data-do=view]').hidden=n>=3&&!world.isles
  $('#challenge').hidden=n<3||world.isles===true
  $('#team').hidden=n!==3
  hud.classList.toggle('isles',!!world.isles)
  hud.classList.toggle('hive',n===3)
  hud.classList.toggle('clockwork',n===2)
  document.querySelectorAll('#touch button:nth-child(7)').forEach(b=>b.textContent=n===2?'停':world.isles?'冲':'')
  document.querySelectorAll('#touch button:nth-child(6)').forEach(b=>b.textContent=n===3?'放':'按')
  $('#home').hidden=true;hud.hidden=$('[data-do=pause]').hidden=false
  $('#zone').textContent=titleOf(n)
  $('#part').textContent=world.isles?'探索':'0'+(n+1)
  setControls()
  updateHUD()
}
let settingsLead=-1
function setControls(){
  $('#keys').className=watch?'watch':''
  $('#keys').innerHTML=watch?'演示中　'+button('take','双人接手','play')+(world.isles?'':button('skip','下一关','arrow'))+button('home','退出','close'):
    names.map((name,i)=>'<span>'+name+'　'+(pads.ids[i]!=null?'手柄 '+(pads.ids[i]+1)+'　<kbd>A</kbd> 跳　<kbd>X</kbd> 互动':'<kbd>'+['WASD','↑↓←→'][i]+'</kbd> 移动　<kbd>'+['空格','Enter'][i]+'</kbd> 跳　<kbd>'+['E','/'][i]+'</kbd> 互动')+'</span>').join('')
  if(!watch&&world.n===3)$('#keys').innerHTML=names.map((name,i)=>{
    const gamepad=pads.ids[i]!=null
    return '<span>'+name+' · '+['金果铃','花杖'][i]+'　'+(gamepad?'左摇杆':['WASD','↑↓←→'][i])+'　<kbd>'+(gamepad?'A':['空格','Enter'][i])+'</kbd> 跳　<kbd>'+(gamepad?'X':['E','/'][i])+'</kbd> 施法 <b id="power'+i+'"></b> <kbd>'+(gamepad?'Y':['Q','.'][i])+'</kbd> <em id="skill'+i+'"></em></span>'
  }).join('')
  if(!watch&&(world.n===2||world.isles))$('#keys').querySelectorAll('span').forEach((el,i)=>{
    el.innerHTML+='　<kbd>'+(pads.ids[i]!=null?'Y':['Q','.'][i])+'</kbd> '+(world.isles?'冲刺':'停表')
  })
  if(!watch&&world.n===4)$('#keys').innerHTML=names.map((name,i)=>'<span>'+name+'　'+(pads.ids[i]!=null?'手柄 '+(pads.ids[i]+1)+' 左摇杆':['A D 左右 · W S 升降','← → 左右 · ↑ ↓ 升降'][i])+'　<kbd>'+(pads.ids[i]!=null?'A':['空格','Enter'][i])+'</kbd> 跳</span>').join('')
  if(!watch&&world.n===7){
    settingsLead=world.lead
    $('#keys').innerHTML=names.map((name,i)=>{
      const pad=pads.ids[i]!=null,key='<kbd>'+(pad?'X':['E','/'][i])+'</kbd>'
      const pull=world.lead===i
      $('#touch div:nth-child('+(i+1)+') button:nth-child(6)').textContent=pull?'拉':'啄'
      return '<span>'+name+'　'+(pull?'按住 '+key+' 拉缰绳':'<kbd>'+(pad?'左摇杆':['W S','↑ ↓'][i])+'</kbd> 瞄准　'+key+' 啄')+'　<kbd>'+(pad?'A':['空格','Enter'][i])+'</kbd> 跳</span>'
    }).join('')
  }
  $('#touch').hidden=watch
}
const chart=$('#atlas').getContext('2d')
function drawMap(w){
  const c=chart
  c.clearRect(0,0,340,232)
  const dot=(x,y,r,color,edge)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
    if(edge){c.lineWidth=3;c.strokeStyle=edge;c.stroke()}
  }
  c.fillStyle='#ebbd71';c.fillRect(62,155,216,11);c.fillRect(165,52,10,110)
  for(const {x,d,r,id} of w.islands){
    const done=w.stars[id]?.hit||(id===3&&w.index===3),X=170+8*x,Y=160-8*d
    dot(X,Y,8*r,done?'#0e8977':'#396050',done?'#ffe376':'#9cc98b')
    c.fillStyle='#fff6c4';c.textAlign='center';c.font='bold 24px sans-serif'
    c.fillText((done?'✓ ':'')+['风车','花园','观星','广场'][id],X,id===2?101:225)
  }
  for(const p of w.wisps)if(!p.hit)dot(170+8*p.x,160-8*p.d,4,'#f5ffad')
  for(const p of w.players){
    const x=170+8*p.x,y=160-8*p.d
    const turn=stage.orbit.rigs[stage.split?p.id:2].angle
    c.save();c.translate(x,y);c.rotate(-turn);c.fillStyle='#fff3c3'
    c.beginPath();c.moveTo(0,-22);c.lineTo(-6,-13);c.lineTo(6,-13);c.fill();c.restore()
    dot(x,y,10,p.id?'#ff524a':'#ffc231','#fff5ce')
  }
}
function updateHUD(){
  if(!watch&&world.n===7&&settingsLead!==world.lead)setControls()
  if(world.isles){
    chart.canvas.hidden=!!world.fanfare
    if(!world.fanfare)drawMap(world)
  }
  const info=world.isles?'风铃 '+world.index+' / 3　·　萤火 '+world.wisps.filter(s=>s.hit).length+' / 6　·　'+['自动','分屏','同屏'][settings]:world.n===8?['草地上车','空中换座','到达对岸'][world.index]+'　·　双人同屏':world.n>=3?'第 '+(world.index+1)+' / 3 轮　·　双人同屏':'路段 '+(world.index+1)+' / 3　·　'+['自动视角','双人分屏','同屏'][settings]
  if($('#progress').textContent!==info)$('#progress').textContent=info
  if(world.n>=3&&!world.isles){
    const w=world,done=w.rest>0||w.win
    let boss=''
    if(w.n===3){
      const lives='共享　'+'♥'.repeat(w.hp)+'♡'.repeat(6-w.hp)
      if($('#team').textContent!==lives)$('#team').textContent=lives
      boss=done?'蜂后 · 命中！':w.reset?'准备重试':w.open?'破盾 · 合力 '+Math.floor(w.charge*100)+'%':'蜂后 · 护盾 '+(w.required-w.pairs)+' / '+w.required
      if(!watch)for(let i=0;i<2;i++){
        const el=$('#power'+i)
        const state=done?'★':w.reset?'…':w.open?(w.grips[i]?'蓄力':'按住'):w.shot?.id===i?'施法':w.mark&&w.lead===i?'印记':w.loaded[i]?'就绪':Math.floor(w.energy[i]*100)+'%'
        if(el.textContent!==state)el.textContent=state
        const skill=$('#skill'+i),cd=Math.ceil(w.cool[i])
        const display=cd?cd+'秒':['护盾','闪现'][i]
        if(skill.textContent!==display){
          skill.textContent=display
          const key=$('#touch div:nth-child('+(i+1)+') button:last-child')
          key.textContent=cd||'盾闪'[i]
        }
      }
    }
    let status=boss,amount=w.charge
    switch(w.n){
      case 3: if(!w.open)amount=1-w.pairs/w.required;break
      case 4:
        status='风环　'+w.gate+' / 9'+(w.index?'　侧风 '+(w.flight.wind>0?'→':'←'):'')
        amount=w.timer/w.limit;break
      case 5: status='拉力　'+Math.round(100*w.charge)+'%';break
      case 6: status=w.index===2?'放飞风筝':'点亮屋檐　'+(w.index+Number(done))+' / 2';break
      case 7:
        status='箱扣　'+w.strike+' / 3　·　'+(w.phase==='finish'?'胜利':w.phase==='strike'?'啄击':w.charge<1?'拉力 '+Math.floor(w.charge*100)+'%':w.aligned?'啄！':w.open?'瞄准':'遮挡')
        break
      case 8:
        status=w.bell?'敲铃 · '+names[w.bell.id]:({board:'上车',first:'左轮',sync:'换座',swap:'换座中',second:'右轮',exit:'点亮圆台',finish:'到家啦'})[w.phase]
        if(w.phase==='sync')amount=w.green?1:0
        if(w.phase==='swap')amount=w.elapsed/1.12
        break
    }
    const label=$('#challenge span')
    if(label.textContent!==status)label.textContent=status
    $('#challenge i').style.transform='scaleX('+Math.max(0,amount)+')'
    $('#challenge').classList.toggle('boss',w.n===3&&!w.open)
  }
  const aim=hint(world),count=world.stars.filter(s=>s.hit).length
  if($('#aim').textContent!==aim)$('#aim').textContent=aim
  const text='★'.repeat(count)+'☆'.repeat(3-count)
  if($('#stars').textContent!==text)$('#stars').textContent=text
}
function pause(){
  if(!world||world.win)return
  show('pause','<h2>'+titleOf(world.n)+'</h2>'+button('continue','继续冒险','play','gold')+
    '<div class="actions">'+button('retry','重新开始','restart')+button('help','操作指南','book')+button('pads','手柄设置','pad')+button('chapters','章节选择','book')+button('home','回到首页','home')+'</div>')
}
function chapters(){
  show('chapters','<h2>章节选择</h2><div class="chapters">'+chapterNames.map((name,i)=>
    '<button class="chapter" data-do="level'+i+'"><img src="assets/'+views[i]+'.webp" alt=""><small>第'+('一二三四五六七八九'[i])+'章 '+('★'.repeat(scores[i]))+'</small>'+name+'</button>').join('')+'</div><div class="actions">'+button('sketch','翻看原画','book')+button('demo','完整演示','movie')+button('newdemo','新篇演示','movie','gold')+'</div>')
}
function help(){
  show('help','<h2>操作指南</h2><div class="guide">'+names.map((name,i)=>'<div><img src="assets/p'+i+'0.webp" alt=""><strong>'+name+'</strong><p><kbd>'+['WASD','↑↓←→'][i]+'</kbd> 移动</p><p><kbd>'+['空格','Enter'][i]+'</kbd> 跳　<kbd>'+['E','/'][i]+'</kbd> 互动</p></div>').join('')+'</div>'+
    (world?.n===3?'<p>站在同色花盘上充满能量。按住互动键施法，先手留下印记，搭档在倒计时结束前接招。破盾后按提示站位，两人一起按住互动键。跳过红波纹，跑出紫圈和蓝带。每次连击补一颗心。大麦按 Q 保护身边的搭档，小满按句号键沿移动方向闪现。手柄按 Y。</p>':'')+
    (world&&world.n!==3?'<p>'+[
      '踩住圆台维持蘑菇桥。搭档跳过桥后站到另一边的圆台按住互动送风，第一人用左右方向驾驶叶舟穿过三个环。',
      '走两条路线，在中间采摘玉米。第二段起同时在采摘台按住互动互抛玉米，避开长嘴鸟后到终点限时交粮。',
      '绿灯时按 Q 或句号键（手柄 Y）停表 2.3 秒。两人站上钟面圆台，趁绿灯按互动。',
      '',
      '一人控制左右，一人控制升降。绿环内两人一起按跳跃能加速穿环，侧风和风环都会变化。',
      '先抓住线扣，按住互动走到两侧的同色光圈里。第二轮要斜着拉，第三轮要跟着光圈移动。',
      '一人按住圆台升起搭档，搭档在高处互动点灯。风筝偏移时只让反方向的一方拉线，回到绿圈一起拉满，再同时起跳。',
      '一人拉满缰绳，一人上下瞄准，箱扣变绿按互动啄击。换手前跳过飞来的橡果。',
      '旗子旁按互动上车。一起按住互动转轮，铃铛变绿由对应的人按跳跃。箭头变绿一起跳到对面，再转到右边，跳到草地踩同色圆台。',
      '风车岛轮流跳鼓弹起搭档，在空中按互动。花园跟着亮光合奏。观星台一起按住互动，大麦管左右，小满管上下。集齐三枚风铃回广场放烟花。按 Q 或句号键冲刺，手柄按 Y。'
    ][world.n]+'</p>':'')+
    (!world||world.n<3||world.isles?'<p>空中再按一次跳可以二段跳。脚下色圈指示落点。</p>':'')+
    '<p>拖动场景环视，滚轮或双指缩放，点指南针或按 C 回正。键盘 J L 旋转，I K 俯仰，+ − 缩放。手柄右摇杆环视，按下回正。</p><p>手柄左摇杆移动，A 跳，X 互动。前三章和风铃群岛 V 或 LB 切换分屏，可分别转动镜头。Esc 暂停，R 重玩。</p><div class="actions">'+button(world?'continue':'start',world?'继续冒险':'开始冒险','play','gold')+button('pads','手柄设置','pad')+'</div>')
}
function sketch(){
  const captions=['“爸爸，咱俩怎么变成毛线人了？”大麦踩住圆台，小满踩着蘑菇过河。','小满认出了画里的长嘴鸟。分头摘玉米，给它凑一顿晚饭吧！','画纸上的四格转盘滴答响了起来。跳过指针，趁绿灯亮起一起按下开关。',
    '大麦摇铃，小满挥杖。踩同色花盘充能，轮流施法打碎护盾，最后一起蓄力！',
    '长嘴鸟来接你们啦！一个人管左右，一个人管高低，每穿过三个风环就换一次。',
    '方脸怪被线缠住了。抓住两边的线扣，往相反方向拉，别让红波纹把手震松。',
    '点亮屋檐，放飞风筝。咦？风筝线那头还夹着两页新画！',
    '两个鸟头画的是同一只长嘴鸟。一个人拉紧缰绳，另一个人瞄准箱扣，等它变绿就啄！',
    '箱子里有两张车票！一起转动摩天轮，沿箭头换座，再跳到右边的草地上。']
  show('sketch','<h2>原画手册 · '+(page+1)+' / '+total+'</h2><div class="album"><button class="round" aria-label="上一页" data-do="prev">'+icon('left')+'</button><div class="drawing '+(page===0?'first':page>=3?'landscape':'')+'"><img alt="第'+(page+1)+'关手绘原稿" src="assets/page'+page+'.jpg"></div><button class="round" aria-label="下一页" data-do="next">'+icon('arrow')+'</button></div><p>'+captions[page]+'</p><div class="actions">'+button('level'+page,'进入「'+chapterNames[page]+'」','play','gold')+'</div>')
}
function finish(){
  const n=world.n,count=world.stars.filter(s=>s.hit).length
  if(world.isles){
    const amount=world.wisps.filter(s=>s.hit).length
    show('win','<h2>风铃响彻群岛</h2><p>三座岛，三声铃。你们一起点亮了夜空！</p><p>收集萤火　'+amount+' / 6　'+(amount===6?'一只都没错过！':'')+'</p><div class="actions">'+button('isles',watch?'双人出发':'再玩一次','play','gold')+button('chapters','章节选择','book')+button('home','回到首页','home')+'</div>')
    return
  }
  if(watch&&n<total-1){start(n+1,true);return}
  if(!watch)scores[n]=Math.max(scores[n],count)
  const title=watch?'演示结束':n===total-1?'我们到家啦！':chapterNames[n]+' · 完成'
  const line=n===total-1?'大麦和小满从摩天轮跳回了书桌。两张车票变成了书签。小满问：“爸爸，下一关你来画？”<br>献给画下这段冒险的女儿，和陪她一起闯关的爸爸。':watch?'现在，轮到你们一起出发了。':'这一页，你们找到了 '+count+' 颗纸星星。'
  show('win','<h2>'+title+'</h2><div style="font-size:2.2em;color:#ffcd55;letter-spacing:.3em">'+'★'.repeat(count)+'☆'.repeat(3-count)+'</div><p>'+line+'</p><div class="actions">'+button(watch?'start':n===total-1?'sketch':'skip',watch?'开始冒险':n===total-1?'翻看原画':'下一章',n===total-1?'book':'arrow','gold')+button('retry','再来一次','restart')+button('home','回到首页','home')+'</div>')
}
function closePanel(){
  if(screen==='win'||world?.win)home()
  else if(world&&screen!=='pause')pause()
  else show()
}
function act(k){
  audio();note(74,.23,.06)
  if(visiting&&k!=='home'){studioControl(k);return}
  if(k==='studio'){enterStudio();return}
  if(k.startsWith('level')){start(+k.slice(-1));return}
  switch(k){
    case 'isles':start(9);break
    case 'isledemo':start(9,true);break
    case 'start':start();break
    case 'newdemo':start(7,true);break
    case 'demo':start(0,true);break
    case 'take':
      if(world.win)start(world.n)
      else {watch=false;stage.orbit.demo=false;clearInput();setControls()}
      break
    case 'continue':show();break
    case 'home':home();break
    case 'retry':start(world.n,watch);break
    case 'skip':start((world.n+1)%total,watch);break
    case 'chapters':chapters();break
    case 'pads':padSettings();break
    case 'swap':pads.swap();break
    case 'view':if(world?.n>=3&&!world.isles)break;settings=(settings+1)%3;break
    case 'sketch':page=world?.isles?0:world?.n??0;sketch();break
    case 'prev':page=(page+total-1)%total;sketch();break
    case 'next':page=(page+1)%total;sketch();break
    case 'pause':pause();break
    case 'center':stage.orbit.center();break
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
  controls.forEach((keys,i)=>{
    if(code===keys[4])jumps[i]=true
    if(code===keys[5])presses[i]=true
    if(code===keys[6])skills[i]=true
  })
}
function padSettings(){
  show('pads','<h2>手柄设置</h2><div class="padTest">'+names.map((name,i)=>'<div><strong>'+name+'</strong><small id="assigned'+i+'"></small><kbd id="test'+i+'">等待输入</kbd></div>').join('')+'</div>'+
    '<p>连接后在游戏窗口按一下手柄按钮。支持双手柄，或一个手柄搭配键盘。</p><p>左摇杆或十字键移动，A / × 跳跃，X / □ 互动，第四关 Y / △ 放技能，群岛 Y / △ 冲刺，菜单键暂停。</p><p>LB 切换视角，RB 交换手柄。菜单里用方向键选择，A 确认，B 返回。</p>'+
    '<div class="actions">'+button('swap','交换手柄','restart')+button('close','完成','play','gold')+'</div>')
}
function menu(edge){
  const options=[...document.querySelectorAll(screen?'#modal button:not(.close)':'#home button')].filter(b=>!b.hidden)
  const chosen=options.findIndex(b=>b.matches('.padfocus'))
  if(edge.cancel&&screen){closePanel();return}
  if(screen==='pads'&&chosen<0&&!edge.start)return
  if(edge.jump||edge.start){
    const target=options[chosen<0?0:chosen]
    target?.classList.remove('padfocus')
    target?.click()
  }else if((edge.next||edge.prev)&&options.length){
    const next=chosen<0?0:(chosen+(edge.prev?-1:1)+options.length)%options.length
    options.forEach((b,i)=>b.classList.toggle('padfocus',i===next))
    options[next].scrollIntoView({block:'nearest'})
  }
}
function poll(){
  let list=[]
  try{list=navigator.getGamepads()}catch{padError=true}
  const result=pads.poll(list)
  samples=result.values
  const sig=pads.ids.join('-')
  if(devices!==sig){
    devices=sig
    const count=pads.ids.filter(id=>id!=null).length
    $('#pads').textContent=count?'手柄 × '+count:'手柄设置'
    if(world)setControls()
    if(result.lost&&world&&!screen&&!watch)pause()
  }
  if(screen==='pads')samples.forEach((s,i)=>{
    const id=pads.ids[i],pad=list[id],status=$('#assigned'+i),test=$('#test'+i)
    const text=padError?'浏览器未开放手柄接口':id==null?'键盘可用 · 等待手柄':'手柄 '+(id+1)+(pad?.mapping==='standard'?' · 标准映射':' · 请核对按键')
    if(status.textContent!==text)status.textContent=text
    const key=s.skill?'技能':s.act?'互动':s.jump?'跳跃':s.next||s.prev?'移动':'等待输入'
    if(test.textContent!==key)test.textContent=key
    test.classList.toggle('pushed',key!=='等待输入')
  })
  if(document.hidden)return
  for(const [i,s] of samples.entries()){
    const e=s.edge
    if(visiting){
      if(e.cancel||e.start){home();return}
      if((e.next||e.prev)&&Math.abs(s.d)>.55)studioControl('pose'+(gallery.mode+(e.next?1:5))%6)
      if(e.jump)studioControl('cast'+(1-gallery.id))
      if(e.act)studioControl('compare')
      gallery.yaw+=s.x*.035
      continue
    }
    if(e.swap){pads.swap();return}
    if(!world||screen){
      if(screen==='pads'&&e.start){closePanel();return}
      if(e.jump||e.start||e.prev||e.next||e.cancel){menu(e);return}
      continue
    }
    if(e.start){pause();return}
    if(e.view)act('view')
    if(watch&&e.jump){act('take');return}
    if(e.jump)jumps[i]=true
    if(e.act)presses[i]=true
    if(e.skill)skills[i]=true
  }
}
addEventListener('keydown',e=>{
  const c=e.code==='NumpadEnter'?'Enter':e.code==='NumpadDivide'?'Slash':e.code
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(visiting){
    if(c==='Escape')home()
    if(['ArrowRight','ArrowLeft'].includes(c))studioControl('cast'+(1-gallery.id))
    if(['ArrowDown','ArrowUp'].includes(c))studioControl('pose'+(gallery.mode+(c==='ArrowUp'?5:1))%6)
    return
  }
  if(e.repeat&&['Escape','KeyR','KeyV',...controls.flat()].includes(c)){e.preventDefault();return}
  if(c==='Escape'){screen?closePanel():pause();return}
  if(screen==='sketch'&&['ArrowRight','ArrowLeft'].includes(c)){act(c==='ArrowLeft'?'prev':'next');return}
  if(screen)return
  if(!world){if(c==='Enter'&&e.target===document.body)act('start');return}
  if(lensKeys.includes(c)){e.preventDefault();if(c==='KeyC')stage.orbit.center();else held.add(c);return}
  if(c==='KeyR')act('retry')
  if(c==='KeyV')act('view')
  if(controls.flat().includes(c)){e.preventDefault();down(c)}
})
addEventListener('keyup',e=>held.delete(e.code==='NumpadEnter'?'Enter':e.code==='NumpadDivide'?'Slash':e.code))
addEventListener('blur',clearInput)
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();if(world&&!screen&&!watch)pause()}})
$('#touch').innerHTML=controls.map((group,id)=>'<div>'+group.map((code,i)=>'<button data-code="'+code+'">'+('←→↑↓跳按'+'盾闪'[id])[i]+'</button>').join('')+'</div>').join('')
for(const b of document.querySelectorAll('[data-code]')){
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down(b.dataset.code);b.classList.add('pushed')}
  b.onlostpointercapture=()=>{held.delete(b.dataset.code);b.classList.remove('pushed')}
}
dragLens($('#scene'),()=>world&&!screen&&!visiting?stage.orbit:null)
const compass=$('#compass svg'),cameraHelp=$('#compass span')
function frame(now){
  const dt=Math.min(.1,(now-prev)/1000);prev=now
  poll();musicLoop()
  if(visiting&&ready){
    gallery.draw(now*.001,dt)
    if($('[data-do=rotate]').ariaPressed!==String(gallery.spin))$('[data-do=rotate]').ariaPressed=String(gallery.spin)
    $('.legends').hidden=!gallery.compare||gallery.zoom>1.08
  }
  if(world&&!screen&&ready){
    const lens=stage.orbit
    lens.advance(dt,held,samples,world)
    const rig=lens.rigs[lens.split?Math.min(1,lens.input):2]
    compass.style.transform='rotate('+rig.angle+'rad)'
    const help=lens.used?'回正 · C':'拖动环视 · 滚轮缩放'
    if(cameraHelp.textContent!==help)cameraHelp.textContent=help
    acc+=dt
    while(acc>=stepTime&&!world.win){
      tick(world,watch?world.players.map(p=>pilot(world,p)):samples.map((s,i)=>lens.local(command(i,s,held,jumps[i],presses[i],skills[i]),i,world.n,world.players[i].ride||world.isles&&world.grips[i])))
      acc-=stepTime;jumps.fill(false);presses.fill(false);skills.fill(false)
    }
    updateHUD()
    stage.draw(world,dt,settings)
    $('#split').hidden=!stage.split
    if(world.win){after+=dt;if(after>1.1)finish()}
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
const query=new URLSearchParams(location.search)
if(query.has('studio'))enterStudio()
const direct=Number(query.get('demo')??query.get('chapter'))
if(!visiting&&(query.has('isles')||Number.isInteger(direct)&&direct>=1&&direct<=total)){
  if(query.has('isles'))start(9,query.get('isles')==='demo')
  else start(direct-1,query.has('demo'))
  addEventListener('keydown',audio,{once:true})
  addEventListener('pointerdown',audio,{once:true})
}
