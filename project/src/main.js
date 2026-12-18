import * as T from 'three'
import {settingsPanel} from './ui/settings.js'
import {landscape} from './world/land.js'
import {cameras} from './core/camera.js'
import {dandy} from './actors/dandy.js'
import {castle} from './castle/castle.js'
import {townhouse} from './castle/townhouse.js'
import {thresholds} from './core/thresholds.js'
import {room} from './castle/room.js'
import {corridor} from './castle/corridor.js'
import {ember} from './castle/fire.js'
import {bed} from './castle/bed.js'
import {bridge} from './castle/bridge.js'
import {helm} from './castle/helm.js'
import {walkSpace} from './castle/interior.js'
import {panes,outsideView} from './core/windows.js'
import {music,musicEnabled,signal,tracks,currentTrack} from './audio/music.js'
import {stage} from './story/post-office.js'
import {guidingStar} from './story/guiding-star.js'
import {resident} from './actors/howl.js'
import {storyUI} from './ui/story-ui.js'
import {beacons,bellFlight} from './story/beacons.js'
import {heart} from './story/heart.js'
import {peaceBell} from './story/peacebell.js'

import {journey,clamp,smooth,mix} from './core/journey.js'
import {journal} from './ui/journal.js'
import {atlas} from './ui/atlas.js'
import {doorDial} from './ui/dial.js'
import {regions} from './world/regions.js'
const {max,min,hypot,exp}=Math
const proof=location.hash==='#proof'
const r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
const cam=new T.PerspectiveCamera(54,innerWidth/innerHeight,.039,330)
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.shadowMap.autoUpdate=false
const canvas=r.domElement;document.body.prepend(canvas)
const out=new T.Scene(),inn=new T.Scene(),loft=new T.Scene(),cab=new T.Scene(),pass=new T.Scene()
const worlds={out,hall:inn,corridor:pass,bed:loft,bridge:cab}
const hill=landscape(out),meadow=new T.Group(),crow=dandy(meadow),rig=new T.Group(),machine=new T.Group()
rig.add(machine);machine.position.x=3;out.add(rig,meadow)
const residence=new T.Group();rig.add(residence)
const home=townhouse(residence),house=castle(machine),lounge=room(inn,panes),suite=bed(loft,panes)
const gallery=corridor(pass,panes),pilotHouse=bridge(cab),wheel=helm(cab),exterior=outsideView(cam,worlds)
const dial=doorDial(inn)
const roomItems=inn.children.filter(o=>!o.isLight),actor=new T.Group(),magic=ember(actor,lounge.flame)
inn.add(actor)
const flyBy=bellFlight(out),glowLights=beacons(out),pulse=heart(inn,loft),ring=peaceBell(cab)

let quality=2380000,slow=0,cache=null,stored=false,prevScene,oldPose=''
let now=0,meal=null,weather=[1,0,0],sky=null,clock=performance.now(),lastTouch=0
const icons={
sun:'<circle cx="12" cy="12" r="4.5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2 2m11.6 11.6 2 2M4.2 19.8l2-2M17.8 6.2l2-2"/>',
sunset:'<path d="M3 17h18M6 20h12M6 14a6 6 0 0 1 12 0M12 2v3M3 5l2 2m14 0 2-2M1 12h2m18 0h2"/>',
moon:'<path d="M10 3a9 9 0 1 0 11 11A8 8 0 0 1 10 3Z"/><path d="M18 2v6m-3-3h6"/>',
note:'<path d="M9 17V5l11-2v12"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/><path class="slash" d="M2 2l20 20"/>',
gear:'<path d="M10 2h4l.6 2.7 2.2.9 2.4-1.4 2.7 2.9-1.5 2.3.8 2.1 2.1.5v3l-2.7.5-.9 2.1 1.1 2.1-2.6 2.4-2.6-1.6-1.5.5-.5 2h-3.2l-.6-2.4-2.1-.9-2.1 1.1-2.6-2.6 1.4-2.3-.9-2.2L1 13.4v-3l2.7-.7.9-2.1-1.1-2.1L6.3 3l2.1 1.3L10 4Z" transform="translate(1 1) scale(.9)"/><circle cx="12" cy="12" r="3.6"/>',
guide:'<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14"/>',
reset:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
screen:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
map:'<path d="m2 5 7-2 6 3 7-2v15l-7 2-6-3-7 2zM9 3v15m6-12v15"/>',
left:'<path d="m14.5 6-6 6 6 6"/>',right:'<path d="m9.5 6 6 6-6 6"/>',x:'<path d="M6 6l12 12M6 18 18 6"/>',
egg:'<path d="M21 13c0 5-4 8-9 8s-9-3-9-8l4 2 3-4 4 4 3-4 4 2ZM5 8c1-3 4-6 7-6s5 2 6 4"/>',
log:'<ellipse cx="7.5" cy="16.5" rx="5" ry="5"/><path d="M4 13 14 3c5-4 11 4 6 8l-9 9M11 11l6-6M6 17a1.5 1.5 0 1 1 2 1"/>',
arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
drag:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
flame:'<path d="M11 2c6 5 1 7 5 9 1-1 2-3 2-4 2 3 3 5 3 8a9 8 0 0 1-18 0c0-4 4-8 4-8 0 3 2 4 2 4 3-3 3-5 2-9Z"/><path d="M9 21q-2-4 3-8 5 4 3 8"/>'
}
const $=id=>document.getElementById(id),svg=name=>'<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>'
document.querySelectorAll('[data-icon]').forEach(b=>{b.insertAdjacentHTML('afterbegin',svg(b.dataset.icon));if(b.title)b.setAttribute('aria-label',b.title)})


let tipEnd=0,tipAt=''
function hideTip(){
 tipEnd=0;$('tip').classList.remove('shown')
}
function tip(s,title='',duration=2.6){
 const root=$('tip'),heading=root.firstElementChild
 heading.textContent=title;heading.hidden=!title
 root.lastElementChild.textContent=s
 root.classList.add('shown');tipEnd=now+duration;tipAt=g.nearby()?.id||''
}
const g=journey({hall:lounge.walk,corridor:walkSpace('corridor'),bed:suite.walk,bridge:walkSpace('bridge')},tip,cam.clone(),signal),{c}=g
const plot=g.story,quest=storyUI(g,command),events=stage(out,inn,loft,cab,g)
const starlight=guidingStar(out,inn,g),howl=resident(inn,g)
const settings=settingsPanel(g,svg,command)
const rigView=cameras(g,cam,lounge.views.fire),eye=g.lens.position
const passage=thresholds(r,g,cam,worlds,rig)
const titles=['第三人称','第一人称','俯视视角']
const viewTitle=()=>g.cockpit?'第一人称 · 掌舵':titles[g.view]
const guide=journal(g),compass=atlas(g,()=>command('m')),nextDoor=dial.init(g,command)
const weatherBtns=[...$('weather').children],keys=new Set(),pointers=new Map()
let touch=matchMedia('(pointer: coarse)').matches;const stick=[0,0];let stickID=null
function resetMove(){
 keys.clear();pointers.clear();stick[0]=stick[1]=0;stickID=null
 $('stick').firstElementChild.style.transform=''
 document.querySelectorAll('.down').forEach(el=>el.classList.remove('down'))
}
function refresh(){
 settings.refresh()
 quest.refresh(touch)
 const play=!g.modal,fire=g.modal==='fire'
 $('ui').classList.toggle('hide',!!meal)
 $('during').hidden=!meal
 $('keys').hidden=$('pad').hidden=!play
 $('focus').hidden=!fire
 $('book').hidden=g.modal!=='book'
 $('help').hidden=g.modal!=='help'
 $('tools').hidden=!!g.modal&&!fire
 $('settingsKey').hidden=fire
 $('status').hidden=!play
 $('notice').hidden=!play
 if(!play){hideTip();$('prompt').hidden=true;$('dialTrigger').hidden=true;oldPose=''}
 $('dial').hidden=g.modal!=='dial'
 if(!fire)$('food').hidden=true
 if(g.modal==='book')guide.open()
 const hide=g.zone!=='out'
 $('pilot').hidden=hide||g.town
 $('park').hidden=g.town
 $('keys').classList.toggle('inside',hide)
 lastTouch=now
}
function updateHud(){
 if(g.modal)return
 quest.draw(cam)
 const hold=!!g.trans
 const {sites}=g.area
 let a=hold?null:g.nearby(),outdoor=g.zone==='out'
 let focus=g.driving?c:eye
 let site=outdoor&&sites.find(s=>hypot(focus.x-s.x,focus.z-s.z)<12)
 let mode=g.driving?'驾驶':outdoor?'漫游':''
 const opening=plot.s.step===0&&!plot.s.heard
 const top=outdoor?site?.name||(opening?'':g.area.name):''
 if(tipEnd&&!hold&&((tipAt==='approach'||tipAt==='land')&&a?.id==='door'||a?.id==='exit'&&tipAt!=='exit'))hideTip()
 const exit=a?.id==='exit'
 const chatting=a?.id==='crow'||a?.id==='howl'
 const reading=!!tipEnd&&tipAt===a?.id&&(chatting?$('tip').firstElementChild.textContent==='稻草人':['approach','site','door'].includes(a?.id))
 const prompt=reading?'':exit?'开门去'+regions[g.dest].name:a&&!g.driving?(a.id==='site'?sites[a.i].name+' · ':'')+a.label:''
 const line=mode?mode+' · '+viewTitle():viewTitle()
 const tag=[prompt,line,top,hold,g.parked,g.marks.join(''),g.zone,g.region,g.cockpit,touch].join('/')
 if(tag!==oldPose){
   oldPose=tag
   $('local').hidden=!top;$('local').textContent=top;$('state').textContent=line
   const hint=a?.id==='approach'
   $('prompt').hidden=!prompt
   $('prompt').replaceChildren()
   if(!hint&&!touch&&prompt){
    const key=document.createElement('kbd');key.textContent='E';$('prompt').append(key)
   }
   const label=(touch&&!hint?'轻触画面 · ':'')+prompt
   $('prompt').classList.toggle('chat',chatting)
   if(chatting&&prompt){
    const action=document.createElement('button')
    if(!touch)action.append($('prompt').firstElementChild)
    action.append(label)
    action.onclick=()=>{if(!g.modal&&g.nearby()?.id===a.id)command('e')}
    $('prompt').append(action)
   }else $('prompt').append(label)
   $('dialTrigger').hidden=!exit||!plot.canTravel

   $('hint').firstElementChild.textContent=g.cockpit?'A/D 平移 · 拖动转向':'A/D 平移 · Shift 加速'
   $('park').lastElementChild.textContent=g.parked?'收梯':'驻屋'
   $('pilot').lastElementChild.textContent=g.driving?(g.atHelm||g.cockpit?'离舵':'漫游'):plot.warm?'驾驶':'冷炉'
   $('pilot').hidden=!outdoor||g.town
   $('park').hidden=g.town
   $('keys').querySelectorAll('button').forEach(b=>b.disabled=hold)
   Array.from($('signals').children).forEach((e,i)=>e.classList.toggle('lit',g.marks[i]))
 }
 compass.draw()
}
function close(){
 if(g.modal==='atlas')compass.close()
 g.modal=g.modal==='help'&&settings.returnToSettings?'settings':''
 resetMove();refresh()
}
function command(k){
 if(!['settings','replay','replayHome','j','m','f','v','g','c','e','p','h','?','escape','arrowleft','arrowright','a','d','enter','space'].includes(k))return
 if(!proof&&!['a','d'].includes(k))tickControls()
 if(meal||g.trans)return
 if(g.modal){
  if(g.modal==='settings'){
   if(k==='escape'&&!settings.back())close()
   else if((k==='h'||k==='?')&&!$('settingsHome').hidden){g.modal='help';refresh()}
   return
  }
  if(g.modal==='talk'){
   if(['e','escape','enter','space'].includes(k)){
    const scene=plot.scene
    plot.advance(k==='escape')
    if(plot.scene==='promise'&&plot.pageNo===2)signal('reunion')
    else if(plot.scene&&scene!=='bell')signal(scene===plot.scene?'page':plot.scene)
    refresh()
   }
   return
  }
  if(g.modal==='story'){
   if(k==='replay'&&plot.peace){plot.replay();signal('bell');refresh()}
   else if(k==='replayHome'&&plot.finished){plot.replay(true);signal('promise');refresh()}
   else if(['j','escape','e'].includes(k))close()
   return
  }
  if(g.modal==='atlas'){if(k==='m'||k==='escape')close();return}
  if(g.modal==='dial'){
   if(['arrowleft','a','arrowright','d'].includes(k))nextDoor(k==='a'||k==='arrowleft'?-1:1)
   if(k==='escape'||k==='f'||k==='e'){
    close()
    if(k==='e'){g.use();refresh()}
   }
   return
  }
  if(k==='escape'||k==='e'&&g.modal!=='help'||k==='?'&&g.modal==='help'){close();return}
  if(g.modal==='book'&&['arrowleft','arrowright','a','d'].includes(k))guide.advance(k==='a'||k==='arrowleft'?-1:1)
  return
 }
 lastTouch=now
 if(k==='escape'||k==='settings'){g.modal='settings';resetMove();refresh();return}
 if(k==='j'){g.modal='story';signal('book');resetMove();refresh();return}
 if(k==='m'){
  g.modal='atlas';signal('map');resetMove();refresh();compass.open();return
 }
 if(k==='f'){
  if(!plot.warm)plot.cold()
  else if(!plot.canTravel)tip('把红蜡封的信交给北坡邮站的阿榛。','还缺门盘的钥匙')
  else if(g.nearby()?.id==='exit'){g.modal='dial';dial.select(g.dest);signal('dial')}
  else tip('走近一层的红门，再转动门旁的四色转盘')
 }else if(k==='v'||k==='g'){
  const next=k==='g'?(g.view===2?0:2):[2,0,1][g.view]
  if(g.driving&&(g.cockpit||next===1))g.switchCab(next)
  else if(k==='v')rigView.toggle()
  else rigView.overview()
 }else if(k==='c')g.pilot()
 else if(k==='p')g.parkAction()
 else if(k==='e'){hideTip();g.use()}
 else if(k==='?'||k==='h')g.modal='help'
 else return
 if(k!=='v'&&k!=='g')resetMove()
 refresh()
}
for(let [b,k] of [['view','v'],['pilot','c'],['park','p'],['back','e'],['settingsKey','settings'],['shut','escape']]){
 $(b).onclick=()=>command(k)
}
// Browsers may drop the first click after a joystick drag or deliver a
// delayed click to a different button underneath a just-closed dialog.
// A stationary touch on a control owns exactly one activation on release.
const taps=new Map()
let suppressClick=false
document.addEventListener('pointerdown',e=>{
 suppressClick=false
 if(e.pointerType!=='touch')return
 const target=e.target.closest('button:not([data-move]),#storyTalk')
 if(target)taps.set(e.pointerId,{target,x:e.clientX,y:e.clientY})
},true)
document.addEventListener('pointercancel',e=>taps.delete(e.pointerId),true)
document.addEventListener('pointerup',e=>{
 if(e.pointerType!=='touch')return
 const tap=taps.get(e.pointerId)
 suppressClick=!!tap||e.target===canvas
 if(!tap)return
 taps.delete(e.pointerId)
 if(hypot(e.clientX-tap.x,e.clientY-tap.y)<15&&tap.target.contains(document.elementFromPoint(e.clientX,e.clientY)))tap.target.click()
},true)
document.addEventListener('click',e=>{
 if(suppressClick&&e.detail){e.preventDefault();e.stopImmediatePropagation()}
},true)
$('help').querySelector('button').onclick=close
for(let id of ['book','help'])$(id).onclick=e=>{if(e.target===$(id))close()}
$('feed').onclick=()=>{
 $('food').hidden=!$('food').hidden
 if(!$('food').hidden)signal('feed')
}
for(let kind of ['egg','log'])$(kind).onclick=()=>{
 if(g.modal!=='fire'||meal)return
 signal(kind)
 $('food').hidden=true;meal={kind,start:now+(proof?0:min(.3,(performance.now()-clock)/1000)),duration:kind==='egg'?3.5:4.7}
 $('during').firstElementChild.textContent=kind==='egg'?'嚼蛋壳…':'啃木柴…';refresh()
}
function selectWeather(index){
 weatherBtns.forEach((a,j)=>{a.classList.toggle('on',index===j);a.setAttribute('aria-pressed',String(index===j))})
}
const initialTime=Number($('weather').dataset.initial)||0
weather=weatherBtns.map((_,i)=>+(i===initialTime))
selectWeather(initialTime)
weatherBtns.forEach((b,i)=>b.onclick=()=>{
 if(meal)return
 sky={from:weather.slice(),to:i,start:now}
 selectWeather(i)
 tip(b.title)
})
function showMusicState(on){
 $('music').classList.toggle('on',on);$('music').setAttribute('aria-pressed',String(on))
 $('music').title=on?'关闭背景音乐':'开启背景音乐';$('music').setAttribute('aria-label',$('music').title)
}
showMusicState(musicEnabled())
$('music').onclick=()=>{
 try{
 const on=music()
 showMusicState(on)
 tip(on?tracks[currentTrack()]+(currentTrack()===0?'  ·  钢琴改编':'  ·  3/4'):'背景音乐已关闭')
 }catch{tip('当前浏览器无法播放音乐')}
}
if(!document.fullscreenEnabled)$('screen').hidden=true
$('screen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{tip('浏览器不支持全屏')}}
document.onfullscreenchange=()=>{$('screen').title=document.fullscreenElement?'退出全屏':'全屏';$('screen').setAttribute('aria-label',$('screen').title)}
document.onfullscreenchange()
const movement=key=>{
 if(key.startsWith('Key'))return key.slice(3).toLowerCase()
 if(key.startsWith('Shift'))return 'shift'
 return key.toLowerCase()
}
function hold(k,down){
 if(!['w','a','s','d','shift'].includes(k))return
 if(keys.has(k)!==down)tickControls()
 if(down)keys.add(k);else keys.delete(k)
 document.querySelector('[data-move="'+k+'"]')?.classList.toggle('down',down)
}
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return
 touch=false
 const k=movement(e.code||e.key)
 if(g.modal==='settings'&&(k==='enter'||k==='space'))return
 if(['escape','j','m','f','w','a','s','d','e','v','g','p','c','shift','arrowleft','arrowright'].includes(k))e.preventDefault()
 if(!e.repeat)command(e.key==='?'?'?':k)
 if(!g.modal&&!g.trans)hold(k,true)
})
document.addEventListener('keyup',e=>hold(movement(e.code),false))
window.onblur=resetMove
document.addEventListener('visibilitychange',()=>{resetMove();clock=performance.now()})
document.querySelectorAll('[data-move]').forEach(b=>{
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);hold(b.dataset.move,true)}
 b.onpointerup=b.onlostpointercapture=b.onpointercancel=()=>hold(b.dataset.move,false)
})
const pad=$('stick')
function moveStick(e){
 if(stickID!==e.pointerId)return
 tickControls()
 const box=pad.getBoundingClientRect()
 let x=(e.clientX-box.left-box.width/2)/(box.width*.35),z=(e.clientY-box.top-box.height/2)/(box.height*.35),len=hypot(x,z)
 stick[0]=len>.11?x/max(1,len):0;stick[1]=len>.11?z/max(1,len):0
 pad.firstElementChild.style.transform='translate('+stick[0]*box.width*.35+'px,'+stick[1]*box.width*.35+'px)'
}
pad.onpointerdown=e=>{e.preventDefault();touch=e.pointerType==='touch';stickID=e.pointerId;pad.setPointerCapture(stickID);moveStick(e)}
pad.onpointermove=moveStick
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(stickID===e.pointerId){tickControls();stickID=null;stick.fill(0);pad.firstElementChild.style.transform=''}}
const span=()=>{let [a,b]=Array.from(pointers.values());return hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{
 if(g.modal||g.trans)return
 lastTouch=now;canvas.setPointerCapture(e.pointerId);touch=e.pointerType==='touch';pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,press:true,tap:e.pointerType==='touch'});if(pointers.size>1)for(let q of pointers.values())q.tap=q.press=false
}
canvas.onpointermove=e=>{
 let q=pointers.get(e.pointerId);if(!q||g.modal||g.trans)return
 let dx=e.clientX-q.x,dy=e.clientY-q.y,before=pointers.size===2?span():0
 q.x=e.clientX;q.y=e.clientY;if(hypot(q.x0-q.x,q.y0-q.y)>10)q.tap=q.press=false;lastTouch=now
 if(pointers.size===2){if(before>0)g.zoom=clamp(g.zoom*span()/before,.68,2.15)}
 else{
 let rate=3.95/min(1010,innerHeight)
 g.look(-dx*rate)
 const free=g.view===1||g.cockpit
 g.pitch=clamp(g.pitch+dy*rate,free?-1.1:g.view===2?.4:-.48,free?1.25:g.view===2?1.4:1.22)
 }
}
canvas.onpointercancel=e=>pointers.delete(e.pointerId)
canvas.onpointerup=e=>{
 const q=pointers.get(e.pointerId);pointers.delete(e.pointerId)
 if(q?.press&&hypot(e.clientX-q.x0,e.clientY-q.y0)<9&&!pointers.size){
  const action=g.nearby()
  if(action?.id==='exit'&&dial.hit(e.clientX,e.clientY,cam))command('f')
  else if(q.tap&&action&&!g.driving&&action.id!=='approach')command('e')
 }
 lastTouch=now
}
canvas.onwheel=e=>{e.preventDefault();if(!g.modal&&!g.trans){g.zoom=clamp(g.zoom*exp(-e.deltaY*(e.deltaMode===1?.048:e.deltaMode===2?.4:.00145)),.64,2.25);lastTouch=now}}
function resize(){
 stored=false;cam.aspect=innerWidth/innerHeight
 r.setPixelRatio(min(devicePixelRatio,cam.aspect<.9?1.7:1.5,Math.sqrt(quality/(innerWidth*innerHeight))))
 r.setSize(innerWidth,innerHeight)
}
window.addEventListener('resize',resize)
resize();refresh()



let oldShadow='',lastTick=0,windowCamera=null
const throughWindows=outsideView(passage.eye,worlds)
function draw(dt){
 pulse(now,plot.heart,weather[2])
 ring(now,plot.s.step,plot.scene==='bell'&&plot.pageNo===1?plot.sceneAge:null)
 events.inside(now)
 starlight.inside(now)
 howl.update(now,weather[2])
 passage.preview(paint)
 const ending=plot.scene==='bell'?['bridge','out','hall'][plot.pageNo-1]:plot.scene==='promise'?'hall':null
 paint(ending||(g.cockpit?'bridge':g.zone),cam,false)
 passage.finish()
}
function paint(zone,lens,preview){
 const scene=worlds[zone],night=weather[2],low=quality<1e6
 const outside=scene===out
 const open=preview?0:g.open,activeDoor=preview?null:g.trans?.id
 windowCamera=outside||rigView.locked?null:(preview?throughWindows:exterior)(zone,c)
 rig.visible=outside&&!plot.finale&&!['星阵','湖','船','mail','elder','dog'].includes(plot.scene)
 if(outside||windowCamera){
  const view=windowCamera||lens
  const focus=outside&&!preview&&!plot.finale?(g.driving?c:eye):view.position
  hill(now,night,weather[1],view,c.x,c.z,focus.x,focus.z,low)
  flyBy(now,c,plot.scene==='bell'&&!plot.finale,night)
  events.outside(now,night,view.position)
  starlight.outside(now)
  glowLights(now,g.region,plot.lightAt(g.region),plot.lit(g.region),plot.peace,night,plot.canTravel,plot.finale&&plot.pageNo===2?plot.sceneAge:null)
  meadow.visible=g.region===0
  if(meadow.visible)crow(now,night,weather[1],view.position)
 }
 if(outside){
  rig.position.set(c.x,c.y,c.z);rig.rotation.y=c.face
  machine.visible=!g.town;residence.visible=g.town
  if(g.town)home.update(now,night,open,plot.heat,g.region===3)
  else house.update(now,night,open,smooth(g.park),c.stride,c.speed,c.dx,c.dz,g.ground,plot.heat)
 }else if(scene===inn){
  lounge.update(now,night,activeDoor==='exit'?open:0,g.book,activeDoor==='stairs'?open:0,plot.heat,plot.s.step>=2)
  actor.visible=plot.heat>.015
  actor.children[0].scale.setScalar(smooth(plot.heat))
  if(actor.visible)magic(now,meal?.kind,meal?max(0,now-meal.start):0)
 }else if(scene===pass){
  gallery.update(now,night,weather[1],activeDoor,open)
 }else if(scene===cab){
  pilotHouse.update(now,night,weather[1],open)
  wheel.update(now,night,c.pace,-c.face,c.steering,plot.heat)
 }else suite.update(now,night,open,g.book)
 if(windowCamera){
  r.shadowMap.needsUpdate=prevScene===out||!oldShadow
  r.render(out,windowCamera)
  r.clearDepth()
 }
 let stamp=[g.region,g.zone,g.driving,g.cockpit,plot.s.step,activeDoor,g.modal,Math.round(c.x*3),Math.round(c.z*3),Math.round(g.park*8),Math.round(c.face*5),Math.round(g.open*10)].join()
 if(preview||prevScene!==scene||oldShadow!==stamp||!low&&now-lastTick>.08){
  r.shadowMap.needsUpdate=true
  if(!preview){oldShadow=stamp;prevScene=scene;lastTick=now}
 }
 if(rigView.locked&&low&&g.modal==='fire'&&plot.heat===1){
  if(!stored){
   if(!cache)cache=new T.WebGLRenderTarget(canvas.width,canvas.height)
   cache.setSize(canvas.width,canvas.height);actor.visible=false
   r.setRenderTarget(cache);r.render(inn,cam);r.setRenderTarget(null)
   actor.visible=true;stored=true
  }
  const shown=roomItems.filter(o=>o.visible)
  for(let o of shown)o.visible=false
  inn.background=cache.texture;r.render(inn,cam);inn.background=null
  for(let o of shown)o.visible=true
 }else{
  stored=false
  r.autoClear=!windowCamera
  r.render(scene,lens)
  r.autoClear=true
 }
}
function frame(dt,render=true){
 if(g.modal==='settings'||g.modal==='help'&&settings.returnToSettings)dt=0
 now+=dt
 if(tipEnd&&now>tipEnd)hideTip()
 if(sky){
  stored=false
  let f=clamp((now-sky.start)/4.6)
  weather=sky.from.map((v,i)=>mix(v,+(sky.to===i),smooth(f)))
  if(f>=1)sky=null
 }
 if(meal){
  let k=(now-meal.start)/meal.duration
  $('during').lastElementChild.style.width=100*clamp(k)+'%'
  if(k>=1){meal=null;refresh()}
 }
 let dx=+keys.has('d')-keys.has('a')+stick[0],dz=+keys.has('s')-keys.has('w')+stick[1]
 if(dx||dz||g.trans)lastTouch=now
 const oldPlace=g.region
 if(!proof&&g.trans?.through)dt=min(dt,.092)
 g.tick(dt,[dx,dz,keys.has('shift')||hypot(...stick)>.94])
 if(plot.scene==='bell'&&plot.pageNo===1&&plot.sceneAge>3.28){plot.advance();refresh()}
 if(oldPlace!==g.region)dial.select(g.dest)
 if(g.trans?.id==='post'&&!g.trans.stopped){
  g.trans.stopped=true;resetMove()
 }
 $('wash').style.opacity=g.fade
 const f=g.trans?.through?g.trans.t/g.trans.duration:0
 $('ui').style.opacity=f?1-smooth(min(f,1-f)*6):''
 const idle=g.modal||g.trans||pointers.size?0:max(0,now-lastTouch-2.4)
 passage.begin()
 rigView.tick(dt,idle)
 passage.adjust()
 g.scanCrow(cam.position,dt)
 if(render){quest.tick(now);updateHud();draw(dt)}
}
function tickControls(){
 if(proof||!window.ready)return
 const stamp=performance.now(),dt=(stamp-clock)/1000
 if(dt<.003)return
 clock=stamp
 frame(min(.6,dt),false)
}
function live(){
 const at=performance.now(),dt=min((at-clock)/1000,.6)
 clock=at
 if(!g.modal&&!document.hidden){
  slow=dt>.089?slow+1:max(0,slow-1)
  if(slow>=3&&quality>380000){quality=dt>.195?380000:max(380000,quality*.65);slow=0;resize()}
 }
 frame(dt);requestAnimationFrame(live)
}
frame(0);window.ready=true
if(proof){
 $('start').hidden=true
 window.advance=(seconds=.016,paint=true)=>{
  while(seconds>.034){frame(1/30,false);seconds-=1/30}
  frame(seconds,paint)
 }
 window.inspect=()=>({howlVisible:howl.visible,story:{...plot.s,chapter:plot.chapter+1,heat:plot.heat,page:plot.pageNo,scene:plot.scene,age:plot.sceneAge,complete:plot.completed,goal:plot.goal()?.task},where:g.zone,town:g.town,fade:g.fade,portal:passage.destination,cockpit:g.cockpit,windowEye:windowCamera?.position.toArray(),region:g.region,dest:g.dest,door:g.open,modal:g.modal,transition:g.trans?.id,driving:g.driving,park:g.park,near:g.nearby()?.id,view:g.view,angle:g.angle,origin:eye.toArray(),pitch:rigView.tilt,blend:rigView.blend,fov:cam.fov,orientation:cam.quaternion.toArray(),castle:c,meal:meal?.kind,marks:g.marks,weather,zoom:g.zoom,cam:cam.position.toArray(),tri:r.info.render.triangles})
}else requestAnimationFrame(()=>{
 const loader=$('start')
 loader.addEventListener('transitionend',()=>{loader.hidden=true},{once:true})
 loader.style.opacity=0
 clock=performance.now();requestAnimationFrame(live)
})
