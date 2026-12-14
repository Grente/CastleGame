import * as T from 'three'
import {stop,secrets,people,canSee} from './errands.js'
import {hgt} from '../world/land.js'
import {folk} from '../actors/folk.js'
import {wonders} from './wonders.js'

const {sin,cos,PI,min,max}=Math
const vec=(...v)=>new T.Vector3(...v),gold=0xffc76d,red=0xb63925
function group(root,x=0,y=0,z=0){
 const node=new T.Group();root.add(node);node.position.set(x,y,z);return node
}
const mats=new Map()
function mesh(parent,geo,col,x,y,z,light=false){
 const key=col+':'+light
 if(!mats.has(key))mats.set(key,light?new T.MeshBasicMaterial({color:col}):new T.MeshPhongMaterial({color:col,shininess:25,specular:0x665044}))
 const m=new T.Mesh(geo,mats.get(key))
 m.position.set(x,y,z);parent.add(m)
 return m
}
const box=(parent,c,x,y,z,w,h,d,light)=>mesh(parent,new T.BoxGeometry(w,h,d),c,x,y,z,light)
const disk=(parent,c,x,y,z,w,h)=>mesh(parent,new T.CylinderGeometry(w,w,h,20),c,x,y,z)
function line(parent,c,points,r,light=false){
 return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>vec(...p))),24,r,6),c,0,0,0,light)
}
function postBox(root){
 const q=group(root,5.58,0,-29.54)
 for(const [y,w,h,c] of [[.136,.38,.29,0x253842],[.32,.32,.15,0x48605a],[.52,.245,.33,0x923321],[1.12,.31,.91,red],[.7,.34,.069,gold],[1.52,.34,.065,gold],[1.69,.36,.143,0x982815],[1.61,.37,.04,0x573334]]){
  disk(q,c,0,y,0,w,h)
 }
 mesh(q,new T.SphereGeometry(.35,24,10,0,PI*2,0,PI*.5),red,0,1.73,0).scale.y=.63
 disk(q,gold,0,1.97,0,.078,.078)
 box(q,0x6c271c,0,1.34,.317,.52,.22,.09)
 box(q,0x211818,0,1.34,.369,.45,.085,.015)
 box(q,gold,0,1.469,.35,.53,.045,.15)
 box(q,0xffe8be,0,.993,.313,.34,.208,.04)
 for(const s of [-1,1])box(q,0xaa5332,.079*s,1.048,.34,.215,.016,.019).rotation.z=s*.62
 disk(q,0xc98643,0,1,.34,.035,.015).rotation.x=PI/2
 return q
}
function landing(root){
 const q=group(root,stop.x,0,stop.z)
 const halo=group(q)
 for(const r of [stop.r,stop.r-.29]){
  const m=mesh(halo,new T.TorusGeometry(r,.05,6,100),0xffda72,0,.17,0,true)
  m.rotation.x=PI/2
 }
 const light=new T.Mesh(new T.CylinderGeometry(stop.r,stop.r,3.25,72,1,true),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'varying float v;void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying float v;void main(){gl_FragColor=vec4(1.,.62,.129,.52*pow(1.-v,3.));}'
 }))
 q.add(light);light.position.y=1.63
 const sign=group(q)
 box(sign,0x753725,0,0,0,3.72,2.34,.3)
 box(sign,0xffe3a1,0,0,.175,3.6,2.22,.1,true)
 for(const s of [-1,1])box(sign,0xb75c31,.875*s,.51,.239,2.13,.09,.04).rotation.z=s*.565
 disk(sign,red,0,-.095,.28,.29,.095).rotation.x=PI/2
 mesh(sign,new T.OctahedronGeometry(.15),gold,0,-.09,.36,true)
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffe28a}),72)
 sparks.frustumCulled=false;q.add(sparks)
 const d=new T.Object3D()
 return (t,visible,p)=>{
  q.visible=visible;if(!visible)return
  q.position.y=hgt(stop.x,stop.z)+.12
  sign.position.y=6.36+.29*sin(t*1.8)
  sign.rotation.y=Math.atan2(p.x-stop.x,p.z-stop.z)
  halo.position.y=.075*sin(t*3)
  for(let i=0;i<72;i++){
   const a=i*2.4+t*.14,r=stop.r-.25*Math.cos(i),k=(t*.39+i*.37533)%1
   d.position.set(r*sin(a),k*4.8,r*cos(a));d.scale.set(.065,.29,.065).multiplyScalar(sin(k*PI))
   d.updateMatrix();sparks.setMatrixAt(i,d.matrix)
  }
  sparks.instanceMatrix.needsUpdate=true
 }
}
function envelope(root){
 const q=group(root)
 box(q,0xffe4ae,0,0,0,.55,.024,.36)
 for(const s of [-1,1]){
  box(q,0xb78b59,s*.133,.014,-.097,.34,.005,.009).rotation.y=s*.55
  box(q,0xbe995f,s*.154,.014,.105,.296,.005,.006).rotation.y=-s*.57
 }
 disk(q,red,0,.023,0,.066,.022)
 disk(q,gold,0,.038,0,.033,.006)
 return q
}
export function stage(out,hall,bed,bridge,g){
 const folkDraw=folk(out),wondersDraw=wonders(out)
 const mail=postBox(out),landingDraw=landing(out)
 const {story:plot}=g,s=plot.s
 const letterBox=group(hall,-3.501,1.06,2.947)
 const paper=envelope(letterBox)
 const pages=[0x73ae67,0x398ece,0xd94023,0x372550].map(c=>{
  const sheet=envelope(letterBox)
  box(sheet,c,.205,.022,-.093,.091,.01,.119)
  return sheet
 })
 const thread=line(hall,0xffcc54,[[-3.49,1.23,2.95],[-2.13,1.78,2.43],[-.88,1.49,1.49],[.61,1.71,.08],[1.15,1.21,-2.61]],.009,true)
 const bow=group(bed,2.105,1.05,.87)
 const knot=group(bridge.getObjectByName('bellSwing'),0,-1.29,.025)
 letterBox.rotation.order='YXZ'
 for(const q of [bow,knot]){
  for(const s of [-1,1]){
   line(q,0x57cafa,[[0,0,0],[s*.154,.112,0],[s*.22,.053,.024],[s*.173,-.023,.013],[0,0,.026]],.025)
   line(q,0x296bb1,[[0,0,0],[s*.077,-.104,.031],[s*.113,-.233,0],[s*.166,-.39,.047]],.031)
  }
  mesh(q,new T.SphereGeometry(.055,14,9),gold,0,0,.05)
 }
 const points=secrets.map(q=>({...q,y:0}))
 const locals=Object.entries(people).map(([id,person])=>({id,...person}))
 const visible=[]
 return {
  inside(t){
   const reading=plot.scene==='letter',assembling=plot.scene==='assemble'
   paper.visible=reading||s.step===3&&s.post===0
   letterBox.visible=paper.visible||assembling||s.step===4&&!s.bound
   const age=plot.sceneAge,travel=reading||assembling?min(1,age*1.75):0
   letterBox.position.y=1.153+.37*travel+sin(t*2.3)*.028
   letterBox.rotation.x=.16+travel*.88
   letterBox.rotation.y=.65+.35*travel+.06*sin(t*1.51)
   pages.forEach((a,i)=>{
    a.visible=!paper.visible
    a.rotation.y=(i-1.5)*.21*(1-travel)
    a.position.set((i%2-.5)*(.112+.46*travel),.026*i,(Math.floor(i/2)-.5)*(.08+.30*travel))
   })
   thread.visible=assembling;thread.geometry.setDrawRange(0,Math.floor(thread.geometry.index.count*min(1,max(0,(age-.22)*.76))/3)*3)
   bow.visible=plot.scene==='ribbon'||s.step===6&&!s.ribbon
   bow.rotation.y=-.42+.21*sin(t*2);bow.rotation.x=-.36
   bow.position.y=1.23+.032*sin(t*2)
   knot.visible=s.step===7
  },
  outside(t,night,eye){
   const i=g.region
   mail.visible=i===0;mail.position.y=mail.visible?hgt(mail.position.x,mail.position.z):0
   landingDraw(t,i===0&&s.step===3&&s.post===1,g.driving?g.c:eye)
   visible.length=0
   for(const p of locals){
    if(!canSee(p.id,g))continue
    p.y=hgt(p.x,p.z);p.active=plot.scene===p.id||p.id==='baker'&&plot.scene==='面包'
    const dx=eye.x-p.x,dz=eye.z-p.z
    p.face=people[p.id].face
    if(!p.active&&dx*dx+dz*dz<21)p.face=Math.atan2(dx,dz)
    visible.push(p)
   }
   folkDraw(t,night,eye,visible)
   const q=points[i]
   q.y=i===1?-.11:hgt(q.x,q.z)
   wondersDraw(t,i,night,s,points,q.scene===plot.scene||plot.scene==='baker'?plot.scene:'',plot.sceneAge)
  }
 }
}
