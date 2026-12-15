import {story} from '../story/story.js'
import {landing,exits} from '../castle/interior.js'
import {markKey} from '../story/progress.js'
import {stop,howl} from '../story/errands.js'
import {hgt,setRegion} from '../world/land.js'
import {regions,LIMIT,inLake,scarecrow} from '../world/regions.js'
import {townProps} from '../world/maps/oldtown.js'
import {blocks} from '../world/paths.js'
const {sin,cos,hypot,atan2,abs,min,max,PI}=Math
export const clamp=(x,l=0,h=1)=>min(h,max(l,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x)),mix=(x,y,u)=>x+(y-x)*u
const onPier=(i,x,z)=>i===1&&x>=1.62&&x<=4.38&&z>=21&&z<=36
const text={book:'翻阅手记',exit:'开门出去',stairs:'进入二楼走廊',down:'回到客厅楼梯',bedroom:'进入卧室',back:'回到二楼走廊',bridge:'进入驾驶室',salon:'回到二楼走廊',drive:'掌舵驾驶',fire:'看炉火'}
const returnDoor={down:'stairs',back:'bedroom',salon:'bridge'}
const turn=(a,b)=>atan2(sin(b-a),cos(b-a))
const damp=(dt,rate)=>1-Math.exp(-dt*rate)

export function journey(rooms,tip,lens,cue=()=>{}){
 // The first-person camera is the only navigation reference. Third person
 // draws from a boom behind it. Neither has a character or collision capsule.
 const eye=lens.position
 const c={x:-3,z:0,y:hgt(-3,0),face:0,speed:0,pace:0,steering:0,stride:0,dx:0,dz:-1}
 const harbors=regions.map(()=>({x:-3,z:0,face:0}))
 const marks=regions.map((area,i)=>{
  try{const saved=JSON.parse(localStorage.getItem(markKey(i)));if(Array.isArray(saved)&&saved.length===3)return saved.map(Boolean)}catch{}
  return [false,false,false]
 })
 const g={lens,c,zone:'out',region:0,dest:0,driving:false,cockpit:false,atHelm:false,parked:false,park:0,open:0,view:0,angle:0,pitch:0,zoom:1,modal:'',fade:0,trans:null,book:0,
  // Both the town and the harbor use a fixed townhouse and the same red door.
  get town(){return this.region===2||this.region===3},get marks(){return marks[this.region]},get area(){return regions[this.region]}}
 const plot=g.story=story(g,tip)
 function placeHowl(){
  // Include the bent elbow, the moving coat and the camera's near plane.
  rooms.hall.addSolid([howl.x-.61,howl.x+.61,howl.z-.55,howl.z+.55,1.94])
 }
 if(plot.finished)placeHowl()
 function travelTo(i){
  if(i===g.region)return
  harbors[g.region]={x:c.x,z:c.z,face:c.face}
  g.region=i
  setRegion(i)
  Object.assign(c,harbors[i],{speed:0,stride:0,dx:0,dz:-1})
  c.y=hgt(c.x,c.z)
 }
 const local=(x,z)=>[(x-c.x)*cos(c.face)-(z-c.z)*sin(c.face),(x-c.x)*sin(c.face)+(z-c.z)*cos(c.face)]
 const world=(x,z)=>[c.x+x*cos(c.face)+z*sin(c.face),c.z-x*sin(c.face)+z*cos(c.face)]
 const ground=(x,z)=>hgt(...world(x+3,z))-c.y
 function elevation(x,z,first=false){
  if(g.zone!=='out')return rooms[g.zone].floor(x,z)+(first?1.83:1.55)
  const [u,v]=local(x,z)
  if(g.town){
   const step=smooth((4.48-v)/.68)*(1-smooth((abs(u-1.42)-.87)/.5))
   return hgt(x,z)+(first?1.78:1.55)+.18*step
  }
  const ramp=1-smooth((abs(u-1.42)-.63)/.78)
  const rise=1-smooth((v-3.92)/2.32)
  const level=onPier(g.region,x,z)?-.11:hgt(x,z)
  const stair=smooth(g.park)*ramp*rise*smooth((v-1.68)/1.52)
  // Give the lens clearance below the suspended boiler, without stopping it.
  const radius=hypot(u,v)
  const clearance=first?mix(1.44,2.26,smooth((radius-1.85)/1.5)):1.56-.63*(1-smooth((radius-2.35)/1.72))
  return mix(level+clearance,c.y+(first?3.64:3.38),stair)
 }
 // Use the whole low camera boom for conversation. Its ground anchor can
 // already be beyond the post by the time the rendered camera reaches it.
 let talkingRange=false,linger=0
 function scanCrow(camera,dt){
  if(g.zone!=='out'||g.region!==0||g.driving||g.trans){
   talkingRange=false;linger=0;return
  }
  const x=scarecrow.x-eye.x,z=scarecrow.z-eye.z
  const dx=camera.x-eye.x,dz=camera.z-eye.z
  const t=clamp((x*dx+z*dz)/max(.001,dx*dx+dz*dz))
  const ground=hgt(scarecrow.x,scarecrow.z)
  const height=mix(eye.y,camera.y,t)-ground
  const gap=hypot(x-t*dx,z-t*dz,max(0,height-3.6))
  const extra=talkingRange ? .52 : 0
  talkingRange=hypot(x,z)<5.1+extra||gap<3.7+extra
  linger=talkingRange?1.05:max(0,linger-dt)
 }
 function nearby(){
  const {x,z}=eye
  if(g.zone!=='out'){
   const room=rooms[g.zone],upstairs=g.zone==='hall'&&room.floor(x,z)===landing.height
   const item=(g.zone!=='hall'||room.floor(x,z)===0)&&plot.nearby(x,z)
   if(item)return item
   let q=room.points.filter(a=>!!a.upstairs===upstairs&&hypot(a.x-x,a.z-z)<a.r)
    .sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z))[0]
   if(q?.id==='fire'&&plot.s.step===1)return {id:'wood',label:'拾取干柴'}
   return q?{...q,label:q.id==='drive'&&!plot.warm?'查看锅炉压力':q.id==='drive'&&g.town?'靠近船舵返回草坡':text[q.id]}:null
  }
  if(g.driving)return {id:'land',label:'停驻放梯'}
  const [u,v]=local(x,z),gap=abs(u-1.42)
  if(g.town&&v>=3&&v<5.08&&gap<1.37)return {id:'door',label:'推开红门'}
  if(!g.town&&v>1.7&&v<8.65&&gap<2.48){
   if(!g.parked)return {id:'land',label:'放下楼梯'}
   if(g.park<.99)return {id:'approach',label:'正在放下楼梯…'}
   if(v<=4.54&&gap<1.06)return {id:'door',label:'开门进屋'}
   return {id:'approach',label:gap<.92?'沿楼梯走到红门前':'对准楼梯，走到红门前'}
  }
  const lamp=plot.nearby(x,z)
  if(lamp)return lamp
  if(!g.region&&(linger>0||hypot(x-scarecrow.x,z-scarecrow.z)<5.1))return {id:'crow',label:'和稻草人对话'}
  const {sites}=g.area
  for(let i=0;i<sites.length;i++){
   let s=sites[i]
   if(hypot(x-s.x,z-s.z)<(s.radius||6.9))return {id:'site',label:g.marks[i]?'查看印记':'收集旅行印记',i}
  }
  return null
 }
 let footView=0
 function look(da){g.angle+=da}
 function orient(a){g.angle=a;g.pitch=g.view===2?1.045:0;g.zoom=1}
 function transact(id,duration,move,after,apply=0.68){
  const through=Object.hasOwn(exits,id)
  g.trans={id,duration,move,after,apply,t:0,done:false,through};c.speed=c.pace=c.steering=0
  if(through||id==='drive'||id==='release'||id==='post')cue(id)
 }
 function arrive(zone,[x,z],a=0){
  if(g.driving)g.view=footView
  g.zone=zone;g.driving=g.cockpit=g.atHelm=false;c.speed=c.pace=c.steering=0;orient(a)
  eye.set(x,elevation(x,z),z)
  plot.arrive()
 }
 function drive(inCab=false){
  if(!plot.warm){plot.cold();return}
  if(g.town){tip('进屋上楼，穿过二楼走廊进右边的驾驶室，靠近船舵即可回到草坡。',g.area.name);return}
  footView=g.view
  g.view=inCab?1:g.view
  g.zone='out';g.parked=false;g.driving=true;g.atHelm=inCab;g.cockpit=g.view===1;orient(c.face)
  plot.arrive()
 }
 function switchCab(next){
  transact('perspective',.48,null,()=>{
   g.view=next;g.cockpit=next===1;orient(g.angle)
  },.5)
 }
 function pilot(){
  if(g.zone!=='out'){
   if(['drive','bridge','stairs'].includes(nearby()?.id))use()
   else tip(g.zone==='bridge'?'靠近船舵再按 E':'二楼走廊尽头，右边带舵轮的门通往驾驶室')
   return
  }
  if(!g.driving){drive();if(g.driving)cue('drive');return}
  if(g.atHelm||g.cockpit){
   transact('release',.86,null,()=>{
    g.parked=true
    arrive('bridge',rooms.bridge.points[0].stand)
    tip('已离舵')
   },.55)
  }else{arrive('out',world(1.42,7.4),c.face);cue('release');tip('自由漫游')}
 }
 function park(){
  if(g.town)return
  g.parked=!g.parked
  cue(g.parked?'lower':'raise')
  if(g.driving&&g.parked){
   transact('park',1.59,null,()=>{arrive('out',world(1.42,7.35),c.face);tip('沿楼梯走到红门前','城堡已停驻')},.81)
  }else if(!plot.warm)tip(g.parked?'楼梯放下后，走到红门前':'锅炉还冷着，先进屋生火。',g.parked?'城堡停驻':'楼梯已收起')
  else if(g.zone==='out')tip(g.parked?'楼梯放下后，走到红门前':'按 C 驾驶城堡',g.parked?'城堡停驻':'楼梯已收起',2.7)
  else tip(g.parked?'城堡已停驻，楼梯已放下':'已收梯 · 出门时会自动放下')
 }
 function use(){
  let a=nearby();if(!a){
    if(g.zone==='out'){
      let [x,z]=world(1.42,6.25)
      let dist=hypot(x-eye.x,z-eye.z)
      tip(dist<10?'走近红门，再按 E':'靠近门或地标再按 E · 距红门 '+Math.round(dist)+' 米')
    }else tip('靠近门、书本或家具再按 E')
    return
  }
  const {id}=a
  if(id==='exit'&&!plot.canTravel)g.dest=g.region
  if(id==='land'){park();return}
  if(id==='approach'){tip(a.label,'红门在楼梯尽头',2.6);return}
  if(plot.act(id)){
    if(id==='promise')placeHowl()
    if(plot.scene)cue(plot.scene)
    else if(id.startsWith('stone'))cue('stone',Number(id.slice(5)))
    return
  }
  const {sites}=g.area
  if(id==='site'){
    if(g.marks[a.i]){tip('已收录 · '+sites[a.i].name);return}
    g.marks[a.i]=true
    cue('stamp')
    try{localStorage.setItem(markKey(g.region),JSON.stringify(g.marks))}catch{}
    tip(g.marks.every(Boolean)?'三枚印记已集齐 · 回屋翻开手记吧':'获得「'+sites[a.i].name+'」印记 · '+g.marks.filter(Boolean).length+' / 3')
    return
  }
  if(id==='door'){
    const [u,v]=local(eye.x,eye.z),old=g.angle
    g.pitch=0;g.zoom=1
    transact(id,1.61,s=>{
      g.angle=old+turn(old,c.face)*smooth(s*2.3)
      const x=mix(u,1.42,smooth(s*2.1)),z=mix(v,3.14,smooth(s*1.49))
      ;[eye.x,eye.z]=world(x,z)
      g.open=smooth((s-.16)*2.8)
    },()=>arrive('hall',rooms.hall.spawn),.69)
    return
  }
  if(id==='exit'){
   // Load the selected horizon before the latch moves.
   g.parked=true;travelTo(g.dest)
   const facing=atan2(eye.x-a.x,eye.z-a.z),old=g.angle
   g.zoom=1;g.pitch=0
   transact(id,max(1.44,(1-g.park)*1.98),s=>{
     g.angle=old+turn(old,facing)*smooth(s*2.3)
     g.open=smooth((s-.17)*2.86)
   },()=>{
    arrive('out',world(1.42,4.01),c.face+PI);if(g.view!==2)g.pitch=[.09,.122,-.126,-.049][g.region]
   })
  }else if(exits[id]){
   const zone=exits[id],from=returnDoor[id],old=g.angle
   g.pitch=0;g.zoom=1
   transact(id,id==='bridge'||id==='salon'?1.35:1.45,s=>{
    g.angle=old+turn(old,a.yaw??(from?PI:0))*smooth(s*2.8)
    g.open=smooth((s-.17)*2.86)
   },()=>{
    if(from){
     const door=rooms[zone].points.find(q=>q.id===from)
     arrive(zone,door.stand,door.yaw?door.yaw-PI:PI)
    }else arrive(zone,rooms[zone].spawn,zone==='bed'?.28:0)
    if(zone==='bridge'&&g.town)tip('走近船舵，自动回到风之草坡',g.area.name,2.8)
   })
  }
  if(id==='drive'&&g.town)return
  if(id==='drive'&&!plot.warm){plot.cold();return}
  if(id==='drive')transact(id,.94,null,()=>drive(true),.54)
  if(id==='fire'||id==='book'){g.modal=id;cue(id)}
 }
 // Keep the landing and extended stairs clear even when the driver turns.
 function canPark(x,z){
  return abs(x)<=LIMIT-9&&abs(z)<=LIMIT-9&&!inLake(g.region,x,z,9)&&
   (g.region!==0||hypot(x-scarecrow.x,z-scarecrow.z)>=7.7)&&g.area.sites.every(s=>hypot(x-s.x,z-s.z)>=11.25)&&
   !blocks[g.region].some(([cx,cz,rx,rz])=>abs(x-cx)<rx+8.4&&abs(z-cz)<rz+8.4)
 }
 function passable(x,z){
  if(abs(x)>LIMIT||abs(z)>LIMIT)return false
  if(g.town){
   const [u,v]=local(x,z)
   if(u>-3.78&&u<3.78&&v>-3.18&&v<3.37)return false
  }
  if(g.region===2&&townProps.some(([cx,cz,w,d])=>abs(x-cx)<w&&abs(z-cz)<d))return false
  if(!onPier(g.region,x,z)&&inLake(g.region,x,z,.28))return false
  return !blocks[g.region].some(([cx,cz,rx,rz])=>abs(x-cx)<rx+.13&&abs(z-cz)<rz+.13)
 }
 function outside(dx,dz){
  const count=Math.max(1,Math.ceil(hypot(dx,dz)/.09))
  const [beforeX,beforeZ]=local(eye.x,eye.z)
  for(let i=0;i<count;i++){
   if(passable(eye.x+dx/count,eye.z))eye.x+=dx/count
   if(passable(eye.x,eye.z+dz/count))eye.z+=dz/count
  }
  // Stop at the closed threshold. Align only the last steps on the narrow ramp.
  let [u,v]=local(eye.x,eye.z)
  if(g.town)return
  const front=g.parked?3.98:6.21
  if(abs(u-1.42)<1.27&&beforeZ>=front&&v<front)v=front
  else if(abs(u-1.42)<1.27&&beforeZ>3.12&&v<beforeZ&&g.parked&&beforeZ<front)v=beforeZ
  if(g.parked&&v>3.18&&v<6.07&&abs(beforeX-1.42)<.68&&v<beforeZ&&abs(u-beforeX)<.01){
   u=mix(u,1.42,1-Math.exp((v-beforeZ)*1.9))
  }
  ;[eye.x,eye.z]=world(u,v)
 }
 function fly(dx,dz,dt,boost){
  const indoors=g.zone!=='out'
  const distance=dt*(indoors?(boost?3.12:2.08):(boost?6.95:3.94))
  if(dx||dz){
   if(indoors)[eye.x,eye.z]=rooms[g.zone].move(eye.x,eye.z,dx*distance,dz*distance)
   else outside(dx*distance,dz*distance)
  }
  eye.y=mix(eye.y,elevation(eye.x,eye.z),damp(dt,13))
 }
 function steer(dx,dz,dt,boost){
  // The hull follows a horizontal drag. Its feet can step sideways or
  // backwards without swinging the cabin around to face the travel vector.
  const offset=turn(c.face,g.angle)
  c.steering=clamp(-offset*2,-1,1)
  c.face+=offset*damp(dt,6)
  let speed=(boost?9.3:5.42)*(1-smooth(g.park*2)),x0=c.x,z0=c.z
  let steps=max(1,Math.ceil(dt*speed/.08)),dist=dt*speed/steps
  for(let j=0;j<steps;j++){
   if(canPark(c.x+dx*dist,c.z))c.x+=dx*dist
   if(canPark(c.x,c.z+dz*dist))c.z+=dz*dist
  }
  const d=hypot(c.x-x0,c.z-z0)
  c.pace=d/max(.00001,dt)
  c.speed=mix(c.speed,clamp(d/max(.001,dt*5.4)),damp(dt,10))
  c.stride+=d*2.04
  if(d>1e-6){
   c.dx=((c.x-x0)*cos(c.face)-(c.z-z0)*sin(c.face))/d
   c.dz=((c.x-x0)*sin(c.face)+(c.z-z0)*cos(c.face))/d
  }
  c.y=hgt(c.x,c.z)
  if(plot.atPost()){
   const x=c.x,z=c.z,face=c.face
   g.parked=true
   transact('post',1.88,f=>{
    const u=smooth(f/.71)
    c.x=mix(x,stop.x,u);c.z=mix(z,stop.z,u);c.y=hgt(c.x,c.z);c.face=face+turn(face,0)*u
   },()=>{
    plot.deliveredToStop()
    arrive('out',[5.75,-26.92],-.46)
    tip('把信交给红邮筒旁的阿榛','已抵达北坡邮站',2.8)
   },.72)
  }
 }
 function tick(dt,[dx,dz,boost]){
  plot.tick(dt)
  g.park=clamp(g.park+(g.parked?1:-1)*dt/.99)
  g.fade=0
  g.book=clamp(g.book+(g.modal==='book'?1:-1)*dt*2.5)
  g.open=max(0,g.open-dt*1.85)
  if(g.trans){
   const a=g.trans;a.t+=dt;let f=clamp(a.t/a.duration)
   const {through}=a
   if(!through)g.fade=smooth(1-abs(f-a.apply)/min(.27,1-a.apply))
   if(!a.done){
    a.move?.(min(f,a.apply))
    if(a.id==='door')fly(0,0,dt,false)
    if(f>=a.apply){
     a.done=true;a.after()
     if(through)g.open=0
     else g.fade=1
    }
   }
   if(f>=1)g.trans=null
   return
  }
  if(g.modal){c.speed=c.pace=c.steering=0;return}
  // Rotate one normalized input vector into camera space for every view.
  // Small joystick movements retain their analog speed.
  const mag=max(1,hypot(dx,dz)),yaw=g.angle
  const ux=(cos(yaw)*dx+sin(yaw)*dz)/mag,uz=(-sin(yaw)*dx+cos(yaw)*dz)/mag
  if(g.driving)steer(ux,uz,dt,boost)
  else{
   c.speed=0
   fly(ux,uz,dt,boost)
   if(g.town&&g.zone==='bridge'){
    const wheel=rooms.bridge.points.find(p=>p.id==='drive')
    if(hypot(eye.x-wheel.x,eye.z-wheel.z)<=wheel.r+.04){
     travelTo(0);g.dest=0;g.parked=true;g.park=1
     cue('exit')
     plot.arrive()
     const mission=plot.s.step===6&&plot.s.ribbon
     tip(mission?'城堡已停稳，钟在船舵左侧':matchMedia('(pointer: coarse)').matches?'城堡已停稳，轻触画面掌舵':'城堡已停稳，按 E 掌舵','风之草坡',2.3)
    }
   }
  }
 }
 // Only the last story checkpoint is restored. Navigation starts on safe ground.
 const saved=plot.s
 if(saved.step>0){
  const i=saved.step>=3&&Number.isInteger(saved.region)&&regions[saved.region]?saved.region:0
  g.dest=i;travelTo(i);g.parked=true;g.park=1
  const room=Object.hasOwn(rooms,saved.zone)?saved.zone:'out'
  if(saved.post===2&&i===0){
   c.x=stop.x;c.z=stop.z;c.y=hgt(c.x,c.z)
  }
  if(room==='out'&&saved.post===2&&i===0)arrive('out',[5.75,-26.92],-.46)
  else if(room==='out')arrive('out',world(1.42,4.01),c.face+PI)
  else arrive(room,rooms[room].spawn,room==='bed'?.28:0)
 }else arrive('out',world(1.42,48))
 return Object.assign(g,{nearby,scanCrow,elevation,pilot,switchCab,look,parkAction:park,use,tick,local,world,ground,rooms})
}
