import * as T from 'three'
import {clamp,mix,smooth} from './journey.js'
import {hgt} from '../world/land.js'
import {scarecrow} from '../world/regions.js'
import {people,fallingStar,howl} from '../story/errands.js'
import {finaleCamera} from '../story/beacons.js'
import {townBlocks} from '../world/maps/oldtown.js'
import {harborWalls} from '../world/maps/harbor.js'
const {sin,cos,exp,min,max,abs,hypot,atan2,sqrt}=Math
const vec=()=>new T.Vector3()
const shortTurn=(a,b)=>Math.atan2(sin(b-a),cos(b-a))
const damp=(a,b,dt,k)=>mix(a,b,1-exp(-k*dt))
const ease=x=>x*x*x*(x*(x*6-15)+10)
const aerial=1.045
const third=0,first=1,top=2
const homes=townBlocks.map(([x,z,rx,rz],i)=>[x-rx,x+rx,z-rz,z+rz,i?16:24])

export function cameras(g,cam,hearth){
 const lens=g.lens,eye=lens.position,c=g.c
 const rear=vec(),front=vec(),target=vec(),offset=vec()
 const from=vec(),rotFrom=new T.Quaternion(),endRot=new T.Quaternion()
 let personal=0,above=0,mode=null,oldZone='',oldDrive=false,oldFire=false,oldCab=false
 let lastScene=''
 let shift=null,fovFrom=0,lock=false
 let pitch=0,yaw=0,zoom=1
 let arm=1,once=false,standingY=0,passSide=0
 const eyeProfile=[{tilt:0,scale:1},{tilt:0,scale:1},{tilt:aerial,scale:1}]
 // First -> third -> overhead. Pitch and zoom are remembered per mode.
 function toggle(next=(g.view+2)%3){
  if(next===g.view)return
  eyeProfile[g.view]={tilt:g.pitch,scale:g.zoom}
  g.view=next;pitch=g.pitch=eyeProfile[next].tilt;zoom=g.zoom=eyeProfile[next].scale
  if(personal===1)above=+(next===top)
  mode={from:personal,to:+(next===first),high:above,peak:next===first?above:+(next===top),t:0}
 }
 function overview(){toggle(g.view===top?third:top)}
 // Keep the boom above low furniture. For tall pieces, intersect the boom
 // with the room footprints and ease in as the sightline nears a corner.
 function clearFurniture(room,sx,sz,x,z,rise,span){
  let reach=span
  for(const [left,right,back,front,top] of room.solids){
   if(top+.08<=min(eye.y,eye.y+rise))continue
   const cx=(left+right)/2-eye.x,cz=(back+front)/2-eye.z
   const w=(right-left)/2-.055,d=(front-back)/2-.055
   const miss=max(0,abs(cx*sz-cz*sx)-abs(sz)*w-abs(sx)*d)
   if(miss>=.38)continue
   const rx=w+miss*abs(sz),rz=d+miss*abs(sx)
   const xa=(cx-rx)/(x||1e-9),xb=(cx+rx)/(x||1e-9)
   const za=(cz-rz)/(z||1e-9),zb=(cz+rz)/(z||1e-9)
   const enter=max(0,min(xa,xb),min(za,zb)),leave=min(span,max(xa,xb),max(za,zb))
   if(enter>leave+1e-6)continue
   const height=eye.y+rise*(rise>=0?enter:leave)/span
   const fade=smooth(max(miss/.38,(height-top-.08)/.24))
   reach=min(reach,mix(enter,span,fade))
  }
  return reach
 }
 function insideBoom(room,sx,sz,a,tall,portrait,zoom,dt){
  const [x1,x2,z1,z2]=room.bounds
  const tilt=clamp(.19+a,-.22,1.53)
  const span=(1.94+portrait*.18)/zoom
  const run=span*cos(.19),rise=span*sin(.19)-.30
  const orbit=clamp(a+mix(atan2(rise,run),.19,tall),-.26,1.53)
  const ceiling=room.height-.43-eye.y
  let distance=mix(hypot(run,rise),min(3.8/zoom,ceiling),tall)
  const x=sx*cos(orbit),z=sz*cos(orbit),y=sin(orbit)
  const farWall=g.zone==='hall'&&eye.x>=2.99?-3.05:z1+.33
  if(x!==0)distance=min(distance,max(0,(x>0?x2-.24-eye.x:x1+.24-eye.x)/x))
  if(z!==0)distance=min(distance,max(0,(z>0?z2-.73-eye.z:farWall-eye.z)/z))
  if(y>0)distance=min(distance,max(0,ceiling/y))
  // First choose a wall-safe endpoint, then retract on that exact line.
  const safe=distance>.001?clearFurniture(room,sx,sz,x,z,y*distance,distance)/distance:1
  arm=min(safe,damp(arm,safe,dt,11))
  distance*=arm
  rear.set(eye.x+x*distance,eye.y+y*distance,eye.z+z*distance)
  rear.y=max(rear.y,room.floor(rear.x,rear.z)+.42)
  return tilt
 }
 // Intersect the lens arm with the townhouse and its neighbouring façades.
 // Once the lens clears the rooftops the overhead view can span the street.
 function streetReach(x,z,height){
  let reach=1
  function wall(x1,x2,z1,z2,roof){
   if(height>roof+7)return
   const a=(x1-eye.x)/(x||1e-9),b=(x2-eye.x)/(x||1e-9)
   const u=(z1-eye.z)/(z||1e-9),v=(z2-eye.z)/(z||1e-9)
   const start=max(0,min(a,b),min(u,v)),end=min(max(a,b),max(u,v))
   if(start<end){
    const stop=max(0,start-.12/max(.1,hypot(x,z)))
    reach=min(reach,mix(stop,1,smooth((height-roof)/7)))
   }
  }
  wall(c.x-3.78,c.x+3.78,c.z-3.18,c.z+3.37,c.y+10)
  for(const house of g.region===3?harborWalls:homes)wall(...house)
  return reach
 }
 function outsideBoom(sx,sz,a,tall,portrait,dt,zoom){
  const near=smooth((13-hypot(eye.x-c.x,eye.z-c.z))/8)
  // Frame the whole meadow pair in a portrait viewport, easing back to
  // a centred boom as the camera turns away or approaches the stair.
  const dx=c.x-eye.x,dz=c.z-eye.z
  const forward=-(dx*sx+dz*sz)/max(.01,hypot(dx,dz))
  const framing=g.region===0?(1-tall)*(1-near)*smooth((forward-.38)/.57):0
  const wide=portrait*framing
  // Preserve the initial composition, then orbit about the navigation
  // point. Only a mode change or explicit zoom can extend the camera arm.
  const base=.30+.098*near-.141*wide
  const span=(mix(6.45+1.12*portrait,4.48,near)+8.02*wide)/zoom
  const run=span*cos(base),rise=span*sin(base)-.79
  const radius=mix(hypot(run,rise),(36+portrait*6)/zoom,tall)
  const orbit=clamp(a+mix(atan2(rise,run),.14,tall),-.39,1.533)
  let distance=radius*cos(orbit)
  let height=radius*sin(orbit)
  const right=framing*mix(.82+1.6*smooth((1.72-cam.aspect)/.59),2.72,portrait)/zoom
  // Pitch up near the ground by sliding along the same sphere.
  const floor=hgt(eye.x+sx*distance+sz*right,eye.z+sz*distance-sx*right)+.96
  if(eye.y+height<floor){
   height=min(radius,floor-eye.y)
   distance=sqrt(max(0,radius*radius-height*height))
  }
  // A low boom can pass behind the boiler. Retract the lens, then release
  // it progressively as the sight line moves clear or rises above the roof.
  const along=clamp(dx*sx+dz*sz,0,distance)
  const side=hypot(dx-sx*along,dz-sz*along)
  const altitude=eye.y+height*(1-personal)
  const obstructed=(1-smooth((forward+.26)/.58))*(1-smooth((side-2.75)/2.38))*(1-smooth((altitude-c.y-12)/7))
  const x=sx*distance+sz*right,z=sz*distance-sx*right
  const reach=g.town?streetReach(x,z,altitude):1-obstructed*(1-clamp((along-4.4)/max(distance,.01)))
  arm=min(reach,damp(arm,reach,dt,8+15*tall))
  let xx=eye.x+x*arm,zz=eye.z+z*arm
  // Rise vertically past the eaves before swinging out over a roof.
  const y=eye.y+height*mix(arm,1,smooth(tall*4))
  // Keep a low boom clear of the hat if the navigation point has already
  // passed the post. The ground path, manual look and first person stay free.
  if(g.region===0&&tall<.5){
   const x=xx-scarecrow.x,z=zz-scarecrow.z
   const across=x*sz-z*sx,behind=x*sx+z*sz
   const close=(1-smooth((abs(across)-.3)/1.85))*(1-smooth(tall*2))*
     smooth((4.75-behind)/4.7)*smooth((behind+4)/3.65)
   if(close>.001){
    if(!passSide)passSide=abs(across)<.3?-1:Math.sign(across)
    const bow=close*2.68,slide=passSide*close*2.08*smooth((1.5-behind)/2.62)
    xx+=sx*bow+sz*slide;zz+=sz*bow-sx*slide
   }else passSide=0
  }else passSide=0
  rear.set(xx,max(hgt(xx,zz)+.96,y),zz)
  const [u,v]=g.local(eye.x,eye.z)
  const porch=g.town?0:g.park*smooth((6.7-v)/2.85)*smooth((v-1.8)/1.4)*(1-smooth((abs(u-1.42)-.95)/.94))*smooth((forward-.47)/.36)
  return clamp(a+mix(-.061+.061*near+.198*porch,.14,tall),-.58,1.53)
 }
 function tick(dt,idle){
  const interior=g.zone!=='out',driving=g.driving,fire=g.modal==='fire'||g.story.scene==='ignite',zoneChanged=oldZone!==g.zone||oldCab!==g.cockpit
  const portrait=clamp((1.13-cam.aspect)/.67)
  const aimYaw=g.cockpit?shortTurn(c.face,g.angle):g.angle+(g.view===0?.042*sin(idle*.199)*smooth(idle):0)
  let shot=g.story.scene
  if(g.story.finale)shot=g.story.pageNo===2?'flags':'breakfast'
  if(shot==='ignite')shot=''
  if(shot==='promise'&&g.story.pageNo===2)shot='reunion'
  // A direct camera move from behind Howl to his close-up crosses his face.
  const cut=shot!==lastScene&&(
   ['flags','breakfast','howl','reunion'].includes(lastScene)||
   ['flags','breakfast','howl','reunion'].includes(shot)||
   shot==='bell'&&g.zone!=='bridge'||g.zone!=='hall'&&(lastScene==='promise'||shot==='promise'))
  if(cut)shift=null
  const switched=once&&!cut&&!zoneChanged&&(oldDrive!==driving||oldFire!==fire||lastScene!==shot)
  lastScene=shot
  if(switched){
   from.copy(cam.position);rotFrom.copy(cam.quaternion);fovFrom=cam.fov
   shift={t:0,span:fire||oldFire?.52:.88,high:driving!==oldDrive}
  }
  if(!once||zoneChanged||switched){
   yaw=aimYaw;pitch=g.pitch;zoom=g.zoom;arm=1
   if(zoneChanged){
    mode=null;personal=+(g.view===first);above=+(g.view===top);shift=null
    for(const [i,s] of eyeProfile.entries()){s.tilt=i===top?aerial:0;s.scale=1}
   }
  }else{
   yaw+=shortTurn(yaw,aimYaw)*(1-exp(-dt*18))
   pitch=damp(pitch,g.pitch,dt,10);zoom=damp(zoom,g.zoom,dt,12)
  }
  if(mode){
   mode.t=clamp(mode.t+dt/.74)
   const f=ease(mode.t)
   personal=mix(mode.from,mode.to,f)
   above=mix(mode.high,mode.peak,f)
   if(mode.t>=1)mode=null
  }
  eyeProfile[g.view].tilt=pitch;eyeProfile[g.view].scale=zoom
  const thirdPitch=mix(eyeProfile[third].tilt,eyeProfile[top].tilt,above)
  const thirdZoom=mix(eyeProfile[third].scale,eyeProfile[top].scale,above)
  const firstPitch=eyeProfile[first].tilt,firstZoom=eyeProfile[first].scale
  const sx=sin(yaw),sz=cos(yaw),tall=above
  let pitchBias=driving ? .15 : interior ? .055 : -.068
  if(!interior&&!driving&&!g.town&&g.park>.1){
   const [u,v]=g.local(eye.x,eye.z)
   const looking=smooth((cos(yaw-c.face)-.6)/.37)
   const landing=smooth((6.45-v)/2.45)*smooth((v-1.95)/1.13)*(1-smooth((abs(u-1.42)-.6)/.87))
   pitchBias+=.39*g.park*landing*looking
  }
  const firstTilt=clamp(firstPitch+pitchBias,-1.12,1.39)
  const firstFov=clamp(((interior||driving?73:69)+portrait*11)/Math.sqrt(firstZoom),36,106)
  let thirdFov,thirdTilt
  if(driving){
    front.set(c.x-sx*5.56,c.y+4.98,c.z-sz*5.56)
    // Keep the postal circle visible above the roof while delivering the first letter.
    const delivering=(g.story.s.post===1?1:0)*(1-tall)
    const tilt=clamp(.24+.56*delivering+thirdPitch,-.085,1.54)
    // Leave room above the lookout mast in landscape, including the walking bob.
    const follow=mix(20.4,24.2,portrait),postal=23.2+portrait*6.3
    const d=max(12.6,mix(mix(follow,postal,delivering),36+portrait*9,tall)/thirdZoom)
    rear.set(c.x+sx*d*cos(tilt),c.y+5.1+d*sin(tilt),c.z+sz*d*cos(tilt))
    thirdTilt=tilt-.16*delivering;thirdFov=mix(49,64,portrait)
  }else{
    const floorEye=g.elevation(eye.x,eye.z,true)
    // Smooth changes over hills and steps while limiting lag on steep slopes.
    standingY=zoneChanged||switched||!once?floorEye:
      clamp(damp(standingY,floorEye,dt,15),floorEye-.095,floorEye+.12)
    front.set(eye.x,standingY,eye.z)
    if(interior){
     thirdTilt=insideBoom(g.rooms[g.zone],sx,sz,thirdPitch,tall,portrait,thirdZoom,dt)
     thirdFov=clamp(mix(70,88,portrait)/thirdZoom**(.33+.24*tall),45,108)
    }else{
     thirdTilt=outsideBoom(sx,sz,thirdPitch,tall,portrait,dt,thirdZoom)
     thirdFov=mix(54,73,portrait)
    }
  }
  lens.rotation.set(-firstTilt,yaw,0,'YXZ')
  lens.fov=firstFov;lens.aspect=cam.aspect
  cam.position.lerpVectors(rear,front,personal)
  // Follow a raised arc around the hull when moving in or out of the cab.
  if(driving&&personal>0&&personal<1){
    const x=cam.position.x-c.x,z=cam.position.z-c.z
    const roof=1-smooth((hypot(x,z)-3.02)/2.53)
    cam.position.y=max(cam.position.y,c.y+4.98+roof*8.5)
  }
  cam.rotation.set(-mix(thirdTilt,firstTilt,personal),yaw,0,'YXZ')
  cam.fov=mix(thirdFov,firstFov,personal)
  if(g.cockpit){
   cam.position.set(0,1.935+.017*c.speed*sin(c.stride*2),.55+.16*portrait)
   cam.rotation.set(-clamp(.143+pitch,-.99,1.32),yaw,0,'YXZ')
   cam.fov=clamp(mix(68,82,portrait)/Math.sqrt(zoom),44,98)
  }
  if(fire){
   cam.position.set(...hearth.eye);cam.lookAt(...hearth.at);cam.fov=mix(hearth.fov,52,portrait)
  }
  const show=(x,y,z,tx,ty,tz,fov)=>{cam.position.set(x,y,z);cam.lookAt(tx,ty,tz);cam.fov=fov}
  if(shot==='flags'){
   finaleCamera(cam,g.story.lightAt(g.region),g.region,g.story.sceneAge,portrait)
  }else if(shot==='breakfast'){
   show(...hearth.eye,...hearth.at,mix(hearth.fov,52,portrait))
  }else if(shot==='ring'){
   show(-2.57+.21*portrait,1.93,3.49+.12*portrait,-3.5,1.44,2.95,40+18*portrait)
  }else if(shot==='star'){
   const {x,z}=fallingStar,h=hgt(x,z)
   show(x+.58+.11*portrait,h+1.65,z-1.98-.36*portrait,x,h+1.34,z,42+14*portrait)
  }else if(shot==='promise'){
   show(1.31,1.34,-.61+.38*portrait,1.28,.88,-2.61,40+14*portrait)
  }else if(shot==='reunion'||shot==='howl'){
   const entering=shot==='reunion'
   const d=(entering?2.25-.23*smooth(g.story.sceneAge/4):1.48)+.25*portrait
   const a=entering?.02:-.44
   show(howl.x+d*sin(a),1.61,howl.z+d*cos(a),howl.x-(entering?.22:0)*(1-portrait),entering?1.38:1.49,howl.z,39+17*portrait)
  }else if(shot==='letter'||shot==='assemble'){
   show(-2.24+portrait*.42,1.93+portrait*.3,3.69+portrait*.24,-3.52,1.41,2.96,44+portrait*26)
  }else if(shot==='ribbon'){
   show(1.29,1.65,2.17+portrait*.65,2.11,1.11,.87,42+portrait*12)
  }else if(Object.hasOwn(people,shot)){
   const p=people[shot],dog=shot==='dog',h=hgt(p.x,p.z)
   const a=p.face+(dog?.39:.2)
   const d=(dog?1.68:2.61)+portrait*.86
   show(p.x+d*sin(a),h+(dog?1.09:1.53),p.z+d*cos(a),p.x,h+(dog?.42:1.12),p.z,44+portrait*12)
  }else if(shot==='星阵'){
   const h=hgt(39,-13)
   show(43+2*portrait,h+5+2*portrait,-5+3*portrait,39,h+2.4,-13,55+portrait*10)
  }else if(shot==='湖'){
   show(3,3.5+.8*portrait,33.8-3.1*portrait,3,.86,39.6,57+11*portrait)
  }else if(shot==='面包'){
   show(-12.8+2.1*portrait,2.2+.65*portrait,25+.6*portrait,-18,1.98,26,50+12*portrait)
  }else if(shot==='船'){
   show(11+.6*portrait,2.9+.2*portrait,23.4-.45*portrait,10,1.07-.07*portrait,32.7+.3*portrait,56+13*portrait)
  }else if(shot==='restore'){
   cam.position.set(.12,1.79,3.3);cam.lookAt(0,1.23,.1);cam.fov=mix(53,66,portrait)
  }else if(shot==='bell'){
   cam.position.set(.02,2.01,1.16+.31*portrait);cam.lookAt(-.6-.18*portrait,2.12,-1.47);cam.fov=mix(53,67,portrait)
  }else if(shot==='crow'||shot==='lamp'){
   const crow=shot==='crow',a=crow?scarecrow:g.story.lightAt(g.region),y=hgt(a.x,a.z)
   cam.position.set(a.x+(crow?-1.21:.4),y+2.09,a.z+(g.region?-1:1)*(4.73+portrait*.88))
   if(g.region===3)cam.position.set(a.x+3.09+portrait*.52,y+2.24,a.z-3.54-portrait*.6)
   cam.lookAt(a.x,y+(crow?1.56:1.35),a.z);cam.fov=mix(50,65,portrait)
  }
  if(shift){
   shift.t=clamp(shift.t+dt/shift.span)
   const f=smooth(shift.t)
   endRot.copy(cam.quaternion);target.copy(cam.position)
   cam.position.lerpVectors(from,target,f)
   if(shift.high){
    offset.subVectors(target,from)
    cam.position.y+=min(8,offset.length()*.18)*4*f*(1-f)
   }
   cam.quaternion.slerpQuaternions(rotFrom,endRot,f)
   cam.fov=mix(fovFrom,cam.fov,f)
   if(shift.t>=1)shift=null
  }
  lock=fire&&!shift
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  once=true;oldZone=g.zone;oldDrive=driving;oldFire=fire;oldCab=g.cockpit
 }
 return {tick,toggle,overview,get locked(){return lock},get blend(){return personal},get tilt(){return pitch}}
}
