import * as T from 'three'
import {landing,gallery,exits} from '../castle/interior.js'
import {clamp,smooth,mix} from './journey.js'
const PI=Math.PI

// A second, live view is projected into the doorway in screen space. Its
// final pose becomes the first view of the destination after crossing.
export function thresholds(renderer,g,cam,worlds,rig){
 const buffer=new T.WebGLRenderTarget(2,2,{depthBuffer:true})
 buffer.texture.colorSpace=T.SRGBColorSpace
 const surface=new T.ShaderMaterial({
  uniforms:{viewMap:{value:buffer.texture}},
  vertexShader:`varying vec4 projected;
    void main(){
     projected=projectionMatrix*modelViewMatrix*vec4(position,1.);
     gl_Position=projected;
    }`,
  fragmentShader:`varying vec4 projected;
    uniform sampler2D viewMap;
    void main(){
     vec2 st=.5+.5*projected.xy/projected.w;
     gl_FragColor=texture2D(viewMap,st);
     #include <colorspace_fragment>
    }`
 })
 const quad=new T.PlaneGeometry()
 function opening(root,x,y,z,angle,w,h){
  const gate=new T.Mesh(quad,surface)
  gate.position.set(x,y,z);gate.rotation.y=angle;gate.scale.set(w,h,1)
  gate.visible=false;root.add(gate)
  return gate
 }
 const gates={
  door:opening(rig,1.42,2.82,2.78,0,.956,1.79),
  town:opening(rig,1.42,1.405,2.984,0,1.4,2.49),
  exit:opening(worlds.hall,-1.35,1.18,6.223,PI,1.36,2.33),
  stairs:opening(worlds.hall,landing.stairX,3.034,landing.doorZ-.009,0,1.066,1.99),
  back:opening(worlds.bed,1.95,1.18,5.312,PI,1.36,2.33),
  salon:opening(worlds.bridge,0,1.18,3.971,PI,1.36,2.33)
 }
 for(const [id,{x,z,yaw}] of Object.entries(gallery.doors)){
  gates[id]=opening(worlds.corridor,x-.075*Math.sin(yaw),1.18,z-.075*Math.cos(yaw),yaw,1.34,2.33)
 }
 const start=cam.clone(),eye=cam.clone(),door=cam.clone()
 const point=new T.Vector3(),rot=new T.Quaternion(),at=new T.Vector3()
 let active=null,gate=null,destination=null
 function begin(){
  const t=g.trans
  if(t&&exits[t.id]&&t!==active){
   active=t;start.copy(cam,false)
   gate=gates[t.id==='door'&&g.town?'town':t.id]
  }
  if(!t||!exits[t.id])active=gate=null
  destination=null
 }
 function pose(camera,x,y,z,tx,ty,tz,fov){
  camera.position.set(x,y,z);camera.lookAt(at.set(tx,ty,tz))
  camera.aspect=cam.aspect;camera.fov=fov
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function farSide(id,travel){
  const portrait=clamp((1.2-cam.aspect)/.8)
  const angle=portrait*14
  // All these cameras are beyond the opposite jamb. Each one faces into
  // a real 3D room or the selected outdoor map, with its own weather.
  switch(id){
   case 'door':pose(eye,-.94+travel*.67,1.51+.12*travel,5.62-travel*.89,-.12,1.19,-1.94,64+angle);break
   case 'exit':{
    const [x,z]=g.world(1.42,3.51+.5*travel)
    const [tx,tz]=g.world(1.42,17)
    const y=g.c.y+(g.town?1.85:3.5)
    pose(eye,x,y,z,tx,y-(g.town?-.8:1.55),tz,65+angle);break
   }
   case 'bridge':pose(eye,0,1.57,3.44-travel*.83,0,1.37,-1.51,64+angle);break
   case 'stairs':pose(eye,0,1.61,3.35-travel*.95,0,1.47,-3.76,65+angle);break
   case 'down':pose(eye,landing.stairX,landing.height+1.57,-3.13+travel*.71,4.31,1.46,2.43,66+angle);break
   case 'bedroom':pose(eye,1.83-travel*.42,1.58,4.77-travel*.74,.02,1.42,.14,63+angle);break
   case 'salon':
   case 'back':{
    const {x,z,yaw,stand}=gallery.doors[id==='back'?'bedroom':'bridge']
    const nx=Math.sin(yaw),nz=Math.cos(yaw)
    pose(eye,mix(x+.39*nx,stand[0],travel),1.58,mix(z+.39*nz,stand[1],travel),
     stand[0]+nx*5,1.28,stand[1]+nz*5,66+angle)
    break
   }
  }
 }
 function blend(a,b,f){
  point.lerpVectors(a.position,b.position,f)
  rot.slerpQuaternions(a.quaternion,b.quaternion,f)
  cam.fov=mix(a.fov,b.fov,f)
  cam.position.copy(point);cam.quaternion.copy(rot)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function adjust(){
  if(!active)return
  const {id,t,duration,apply}=active,f=t/duration
  const push=smooth((f-.385)/(apply-.385))
  farSide(id,push)
  if(active.done){
   blend(eye,cam,smooth((f-apply)/(1-apply)))
   return
  }
  if(f>.148)destination=exits[id]
  const walk=smooth(f/.353)
  const h=gate.scale.y,dist=mix(h*.83,.093,push)
  const yaw=gate.rotation.y+(id==='door'?g.c.face:0)
  const p=gate.position
  if(id==='door'){
   const [x,z]=g.world(p.x,p.z)
   point.set(x,p.y+g.c.y,z)
  }else point.copy(p)
  door.position.set(point.x+Math.sin(yaw)*dist,point.y+h*.088,point.z+Math.cos(yaw)*dist)
  door.rotation.set(-.035*(1-push),yaw,0,'YXZ')
  door.fov=mix(60+13*clamp((1.2-cam.aspect)/.8),eye.fov,push)
  blend(start,door,walk)
 }
 function preview(draw){
  if(!destination)return
  const {width,height}=renderer.domElement
  const scale=Math.min(1,1260/Math.max(width,height))
  buffer.setSize(Math.round(width*scale),Math.round(height*scale))
  renderer.setRenderTarget(buffer)
  draw(destination,eye,true)
  renderer.setRenderTarget(null)
  gate.visible=true
 }
 function finish(){if(gate)gate.visible=false}
 return {eye,begin,adjust,preview,finish,get destination(){return destination}}
}
