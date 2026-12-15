import * as T from 'three'

export const landing={doorZ:-3.537,standZ:-2.42,edge:-1.72,foot:1.12,height:2.013,stairX:4.548}
export const bridgeDeck=5.45
// Animation, live previews and movement all use the same door destinations.
export const exits={door:'hall',exit:'out',stairs:'corridor',down:'hall',bedroom:'bed',back:'corridor',bridge:'bridge',salon:'corridor'}
export const gallery={
 seatX:-1.43,windows:[-2.39,2.39],
 // Local +Z faces out of each doorway into the corridor.
 doors:{
  bedroom:{x:-2.59,z:0,yaw:Math.PI/2,r:1.62,stand:[-1.43,0]},
  bridge:{x:1.32,z:-3.8,yaw:0,r:1.85,stand:[1.32,-2.64]},
  down:{x:0,z:3.8,yaw:Math.PI,r:1.32,stand:[0,2.64]}
 }
}

// Room-local [left, right, back, front, top]. The small clearance around a
// solid keeps the near plane outside the furniture. Loose props stay passable.
const spaces = {
 hall:{
  bounds:[-5.4,5.4,-3.9,6.2],height:4.75,spawn:[.94,3.74],
  walls:[-5.04,5.04,-3.60,5.69],
  solids:[
   [-2.86,.50,.12,1.77,1.46],      // breakfast table
   [-2.86,-.41,-.54,.22,1.36],   // pair of spindle chairs
   [-3.43,-2.67,.74,1.56,1.36],
   [-5.4,-2.97,2.03,3.41,1.42],   // journal desk
   [-5.4,-2.93,-3.9,-1.92,1.46],  // couch
   [-3.25,-.36,-3.9,-2.77,2.92],  // cupboards
   [-.56,2.82,-3.9,-1.94,4.75],   // hearth and chimney
   [2.61,2.99,-3.9,-1.39,3.05],   // left edge of the landing
   [2.69,4.01,-1.96,-1.39,3.05],  // balustrade above the pottery alcove
   [3.64,4.01,landing.edge,landing.foot,2.94],
   [2.64,5.4,-3.9,-3.13,4.55],    // stair door and wall
   [-5.4,-2.93,5.48,6.2,3.15],    // aft shelving
   [3.05,5.4,5.48,6.2,3.15]
  ],
  points:[
   {id:'exit',x:-1.35,y:1.18,z:6,r:1.9,stand:[-1.35,5.03]},
   {id:'book',x:-3.96,y:1.19,z:2.85,r:1.55,stand:[-3.25,3.94]},
   {id:'fire',x:1.1,y:.94,z:-2.54,r:1.87,stand:[1,-1.35]},
   {id:'stairs',x:landing.stairX,y:landing.height+1,z:landing.doorZ,r:1.97,stand:[landing.stairX,landing.standZ],upstairs:true}
  ],
  floor(x,z){
   // Blend sideways onto the ramp and ease into both landings.
   if(z<=landing.edge&&x>=2.99)return landing.height
   const side=T.MathUtils.smoothstep(x,3.64,4.01)
   const u=T.MathUtils.clamp((landing.foot-z)/(landing.foot-landing.edge),0,1),edge=.08
   const rise=u<edge ? u*u/(2*edge) :
     u>1-edge ? 1-edge-(1-u)**2/(2*edge) : u-edge/2
   return landing.height*side*rise/(1-edge)
  }
 },
 corridor:{
  bounds:[-2.7,2.7,-3.9,3.9],height:3.58,spawn:[0,2.4],
  walls:[-2.25,2.25,-3.36,3.36],
  solids:[
   [-.52,.52,-3.9,-3.02,1.61], // vase beneath the round window
   [1.87,2.7,-1.18,1.18,2.82], // bookcase
   [gallery.seatX-1.08,gallery.seatX+1.08,-3.9,-3.01,1.04] // window seat
  ],
  points:Object.entries(gallery.doors).map(([id,door])=>({id,y:1.18,...door})),
  floor(){return 0}
 },
 bridge:{
  bounds:[-3.45,3.45,-2.25,3.9],height:3.65,spawn:[0,2.28],
  walls:[-3,3,-1.12,3.38],
  solids:[[-2.23,2.23,-2.25,-.32,1.58]],
  points:[
   {id:'drive',x:0,y:1.1,z:-.52,r:1.54,stand:[0,.66]},
   {id:'salon',x:0,y:1.1,z:3.86,r:1.36,stand:[0,3.05]}
  ],
  floor(){return 0}
 },
 bed:{
  bounds:[-2.95,4.7,-2.22,5.36],height:4.35,spawn:[1.94,3.64],
  walls:[-2.61,4.32,-1.9,4.84],
  solids:[
   [-1.26,1.26,-1.64,1.79,1.25], // bed and foot posts
   [-1.26,1.26,-1.64,-1.02,2.16],
   [-2.95,4.7,-2.22,-1.54,4.3],  // bookshelves
   [1.14,2.22,-1.65,-.42,2.18],  // nightstand and lamp
   [-2.95,-1.13,-1.65,-.35,1.38],
   [-2.95,-1.72,-.55,.42,1.31],
   [1.72,2.71,.16,1.18,1.18],     // journal stand
   [-2.95,-1.55,4.47,5.36,1.31],
   [3.62,4.7,4.47,5.36,1.56]
  ],
  points:[
   {id:'back',x:1.95,y:1.18,z:5.22,r:1.31,stand:[1.95,4.36]},
   {id:'book',x:2,y:1.03,z:.72,r:1.49,stand:[2.66,1.82]}
  ],
  floor(){return .025}
 }
}
export function walkSpace(name){
 const room=spaces[name]
 const [left,right,back,front]=room.walls
 const solids=room.solids.slice(),blocks=solids.map(rect=>rect.slice(0,4))
 function addSolid(rect){solids.push(rect);blocks.push(rect.slice(0,4))}
 function move(x,z,dx,dz){
  // Sweep both axes in short steps. Clamping just the blocked component
  // lets diagonal input glide along an edge and continue past its end.
  const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.08))
  dx/=steps;dz/=steps
  for(let i=0;i<steps;i++){
   let nx=T.MathUtils.clamp(x+dx,left,right),nz=T.MathUtils.clamp(z+dz,back,front)
   for(const [x1,x2,z1,z2] of blocks){
    if(z<=z1||z>=z2)continue
    if(x<=x1&&nx>x1)nx=x1
    if(x>=x2&&nx<x2)nx=x2
   }
   for(const [x1,x2,z1,z2] of blocks){
    if(nx<=x1||nx>=x2)continue
    if(z<=z1&&nz>z1)nz=z1
    if(z>=z2&&nz<z2)nz=z2
   }
   x=nx;z=nz
  }
  return [x,z]
 }
 return {...room,solids,blocks,addSolid,move}
}

const PI=Math.PI
function drawing(draw){
 const cv=document.createElement('canvas');cv.width=cv.height=512
 const c=cv.getContext('2d');draw(c)
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}
function gradient(c,stops){
 const grad=c.createLinearGradient(0,0,0,512)
 for(const [t,color] of stops)grad.addColorStop(t,color)
 c.fillStyle=grad;c.fillRect(0,0,512,512)
}
let brass,oak,green,cream,red,lit,shadow,cover,page
const block=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,8),plane=new T.PlaneGeometry()
function materials(){
 if(brass)return
 const fin=(color,shininess=10)=>new T.MeshPhongMaterial({color,shininess})
 brass=fin(0xd99a43,35);oak=fin(0x612c20);green=fin(0x265562);cream=fin(0xffdf98)
 shadow=fin(0x281518);red=fin(0xb13723);lit=new T.MeshBasicMaterial({color:0xffdf89})
 cover=new T.MeshPhongMaterial({map:drawing(c=>{
  gradient(c,[[0,'#497075'],[1,'#14333c']])
  c.strokeStyle=c.fillStyle='#ffdf8a'
  c.lineWidth=5
  for(const k of [16,30])c.strokeRect(k,k,512-k*2,512-k*2)
  c.translate(256,244)
  for(let i=0;i<16;i++){
   c.rotate(PI/8);c.beginPath();c.moveTo(0,-50);c.lineTo(i%2?7:22,-70);c.lineTo(0,i%2?-103:-145);c.lineTo(i%2?-7:-22,-70);c.closePath();c.stroke()
  }
  c.beginPath();c.arc(0,0,30,0,PI*2);c.fill()
  c.font='bold 28px serif';c.textAlign='center';c.fillText('FIELD NOTES',0,188)
 })})
 page=new T.MeshPhongMaterial({side:T.DoubleSide,map:drawing(c=>{
  gradient(c,[[0,'#edcc85'],[.65,'#ffe1a7'],[1,'#e0c283']])
  c.fillStyle='#6b3d1d';c.font='italic 32px serif';c.fillText('Journal',47,69)
  c.strokeStyle='#865724';c.lineWidth=3
  c.strokeRect(22,22,468,468)
  for(let i=0;i<24;i++){
   let y=103+i*15
   c.beginPath()
   for(let j=0;j<175-i%5*12;j++)c.lineTo(49+j*2.3,y+2.3*Math.sin(j*2)+2*Math.cos(j*.59+i))
   c.stroke()
  }
 })})

}
function group(root,x=0,y=0,z=0,ry=0){
 const o=new T.Group();o.position.set(x,y,z);o.rotation.y=ry;root.add(o);return o
}
// Batch fixtures by moving part to retain the baked rooms' low draw count.
function batch(root){
 const all=new Map()
 function model(geo,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const q=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz))
  const mx=new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,d))
  const key=geo.id+'-'+mat.id
  if(!all.has(key))all.set(key,{geo,mat,items:[]})
  all.get(key).items.push(mx)
 }
 return {
  box:(...a)=>model(block,...a),orb:(...a)=>model(sphere,...a),sheet:(...a)=>model(plane,...a),
  finish(){
   for(let {geo,mat,items} of all.values()){
    const mesh=new T.InstancedMesh(geo,mat,items.length)
    items.forEach((m,i)=>mesh.setMatrixAt(i,m));root.add(mesh)
   }
  }
 }
}

// The leaf opens toward the viewer, revealing the live view in the frame.
export function doorway(root,x,z,isCabin=false){
 materials()
 const frame=group(root,x,0,z,PI),panel=group(frame,-.67,.02,0)
 const f=batch(frame),leaf=batch(panel)
 f.box(shadow,0,1.18,-.48,1.64,2.4,.15)

 for(let side of [-1,1]){
  f.box(oak,side*.745,1.21,-.115,.15,2.42,.55)
  f.box(brass,side*.75,1.21,.177,.038,2.42,.024)
  for(let y of [.14,2.27])f.box(oak,side*.742,y,.02,.235,.255,.405)
 }
 f.box(oak,0,2.43,-.074,1.85,.203,.54)
 f.box(brass,0,2.46,.208,1.72,.034,.022)
 f.box(brass,0,.037,.1,1.77,.059,.27)
 f.orb(brass,0,2.415,.211,.127,.127,.041)
 f.orb(lit,0,2.415,.256,.076,.076,.021)
 leaf.box(shadow,.67,1.17,-.036,1.35,2.33,.079)
 for(let i=0;i<7;i++)leaf.box(isCabin?green:red,.099+i*.19,1.17,.025,.184,2.31,.064)
 for(let y of [.17,1.21,2.18]){
  leaf.box(oak,.67,y,.075,1.34,.102,.061)
  for(let i=0;i<6;i++)leaf.orb(brass,.103+.227*i,y,.113,.021,.021,.015)
 }
 leaf.box(brass,.67,1.693,.072,.56,.56,.042,0,0,PI/4)
 leaf.box(lit,.67,1.693,.096,.46,.46,.022,0,0,PI/4)
 for(let j of [-1,1])leaf.box(oak,.67,1.693,.123,.037,.477,.04,0,0,PI/4*j)
 leaf.box(oak,1.12,.956,.084,.183,.352,.069)
 leaf.orb(brass,1.12,.992,.168,.078,.078,.093)
 f.finish();leaf.finish()
 return n=>{panel.rotation.y=-1.49*n}
}

export function journal(root,x,y,z,yaw=0){
 materials()
 const base=group(root,x,y,z,yaw),board=group(base,0,.101,0),leaf=group(base,0,.084,0)
 const a=batch(base),b=batch(board),c=batch(leaf)
 const w=.437,d=.55
 a.box(green,w/2,.015,0,w,.03,d)
 a.box(cream,w/2,.055,0,w-.021,.061,d-.024)
 a.sheet(page,w/2,.086,0,w-.029,d-.028,1,-PI/2)
 a.box(red,.283,.09,.235,.04,.004,.20)
 a.box(oak,.006,.06,0,.043,.094,d)
 b.box(green,w/2,0,0,w,.026,d)
 b.sheet(cover,w/2,.014,0,w,d,1,-PI/2)
 b.sheet(page,w/2,-.014,0,w-.023,d-.025,1,PI/2)
 for(let t of [-.21,-.14,.14,.21])a.box(brass,.008,.059,t,.052,.11,.026)
 c.sheet(page,w/2,0,0,w-.025,d-.025,1,-PI/2)
 a.finish();b.finish();c.finish()
 return (n,t)=>{
  board.rotation.z=3.003*n
  leaf.rotation.z=n*(1.491+.96*Math.sin(t*2.74))
  leaf.visible=n>.052
 }
}
