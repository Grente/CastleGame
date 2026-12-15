import * as T from 'three'
import {bridgeDeck,gallery} from '../castle/interior.js'

// Draw the same landscape used for walking, then reset depth for the room.
// Each pane writes depth before the wall, keeping the landscape visible
// within the frame. The bridge has real openings so it needs no mask.
export const panes=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
export function outsideView(cam,rooms){
 const world=cam.clone(),up=new T.Vector3(0,1,0)
 const projection=new T.Matrix4(),frustum=new T.Frustum()
 const ports={
  hall:[[-4.32,1.98,-3.73,1.54],[1.40,1.98,6.15,1.54]],
  corridor:[[0,2.04,-3.86,.45],[gallery.seatX,1.93,-3.87,1.43],
   ...gallery.windows.flatMap(z=>[[-2.64,1.93,z,1.43],[2.64,1.93,z,1.43]])],
  bed:[[-2.937,2.18,.6,1.08],[-.259,1.981,5.298,.89]]
 }
 for(const [name,shapes] of Object.entries(ports)){
  ports[name]=shapes.map(([x,y,z,r])=>new T.Sphere(new T.Vector3(x,y,z),r))
  rooms[name].traverse(o=>{
   if(o.material===panes){o.renderOrder=-999;o.castShadow=o.receiveShadow=false}
  })
 }
 return (name,c)=>{
  if(ports[name]){
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
   if(!ports[name].some(s=>frustum.intersectsSphere(s)))return null
  }
  world.copy(cam,false)
  const front=name==='bridge'
  world.position.z-=front?3.55:1.1
  world.position.applyAxisAngle(up,c.face)
  world.position.x+=c.x
  world.position.y+=c.y+(front?bridgeDeck:name==='hall'?2.1:6)
  world.position.z+=c.z
  world.quaternion.setFromAxisAngle(up,c.face).multiply(cam.quaternion)
  world.updateMatrixWorld()
  return world
 }
}
