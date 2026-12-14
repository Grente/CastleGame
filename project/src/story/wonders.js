import * as T from 'three'
import {batch,group,lightMap,starStones} from '../world/scenery.js'

const {sin,cos,PI,pow,max,min,abs,atan2}=Math,tau=2*PI
const gold=0xffc85b,butter=0xffef98,ice=0x81ffff,ivory=0xfff7cf
const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const glaze=new T.MeshPhongMaterial({vertexColors:true,shininess:24,emissive:0x2a1811,side:T.DoubleSide})
const dusk={value:0}
glaze.onBeforeCompile=shader=>{
 shader.uniforms.nightLift=dusk
 shader.fragmentShader='uniform float nightLift;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',
  '#include <lights_fragment_end>\n reflectedLight.indirectDiffuse += diffuseColor.rgb * .52 * nightLift;')
}
const ease=x=>(x=min(1,max(0,x)),x*x*(3-2*x))
const frac=x=>x-Math.floor(x)
const up=new T.Vector3(0,1,0)
const v=(...a)=>new T.Vector3(...a)
const tmp=new T.Object3D(),ink=new T.Color()
let haloMap

// All copies of a motif share one dynamic instance buffer.
function scatter(root,shape,mat,n){
 const mesh=new T.InstancedMesh(shape,mat,n)
 mesh.frustumCulled=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(mesh)
 let k=0
 return {
  add(x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0,c){
   tmp.position.set(x,y,z);tmp.scale.set(w,h,d)
   if(rx.isQuaternion)tmp.quaternion.copy(rx)
   else tmp.rotation.set(rx,ry,rz,'YXZ')
   tmp.updateMatrix();mesh.setMatrixAt(k,tmp.matrix)
   if(c!=null)mesh.setColorAt(k,ink.setHex(c))
   k++
  },
  end(){
   mesh.count=k;mesh.visible=k>0;k=0
   mesh.instanceMatrix.needsUpdate=true
   if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
  }
 }
}

function outline(pts,depth=.027){
 const s=new T.Shape()
 s.moveTo(...pts[0])
 for(let i=1;i<pts.length;i++)s.lineTo(...pts[i])
 s.closePath()
 return new T.ExtrudeGeometry(s,{bevelEnabled:false,depth})
}
function star(n=5,r=.414){
 return outline(Array.from({length:2*n},(_,i)=>{
  const a=PI*i/n,k=i%2?r:1
  return [k*sin(a),k*cos(a)]
 }),.07)
}
function halo(root,x,y,z,size,color,alpha=.8){
 if(!haloMap)haloMap=lightMap()
 const o=new T.Sprite(new T.SpriteMaterial({map:haloMap,color,opacity:alpha,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 o.position.set(x,y,z);o.scale.setScalar(size);o.renderOrder=8;root.add(o);return o
}
function sparks(root,n){
 const mesh=scatter(root,new T.OctahedronGeometry(),new T.MeshBasicMaterial(),n)
 return {
  at(x,y,z,r,c=butter){if(r>.001)mesh.add(x,y,z,r*.61,r*1.32,r*.61,0,0,0,c)},
  end(){mesh.end()}
 }
}
function hint(root){
 const obj=group(root)
 const m=batch(obj,light,false)
 m.add(star(4,.36),butter,[0,0,0],[.17,.235,.21],[0,0,0])
 m.ring(gold,[0,0,0],.237,.012)
 for(let i=0;i<4;i++)m.jewel(ivory,.245*sin(i*PI/2),.245*cos(i*PI/2),0,.033,.049,.029)
 m.finish()
 halo(obj,0,0,0,1.3,0xffb734)
 return (t,y)=>{
  obj.position.y=y+.083*sin(t*2.7)
  obj.rotation.y=t*1.28
 }
}
function starCircle(root){
 const stones=starStones.map(({x,z,h,a})=>{
  const top=group(root,x,h+.61,z)
  const bead=batch(top,light,false)
  bead.jewel(0xffdf69,0,0,0,.286,.45,.286,a)
  bead.jewel(ivory,0,0,0,.216,.48,.312,a+PI/4)
  bead.ring(butter,[0,0,0],.39,.012,PI/2)
  bead.ring(ice,[0,-h-.40,0],.52,.025,PI/2)
  for(const d of [-1,1])bead.jewel(0xfff5a2,d*.293*sin(a),-.34*h-.466,d*.293*cos(a),.141,.327,.088,a)
  bead.finish()
  const flare=halo(top,0,0,0,2.1,gold)
  const ring=new T.Mesh(new T.TorusGeometry(1,.023,5,42),new T.MeshBasicMaterial({color:ice,transparent:true,depthWrite:false}))
  top.add(ring);ring.rotation.x=PI/2
  return {top,ring,flare,when:-10}
 })
 const beams=scatter(root,new T.CylinderGeometry(.72,1,1,12,1,true).translate(0,.5,0),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 t;void main(){gl_FragColor=vec4(mix(vec3(1.,.79,.39),vec3(.15,.76,1.),smoothstep(0.,.33,t.y)),(.155+.19*pow(abs(cos(t.x*31.416)),22.))*pow(1.-t.y,1.4));}`
 }),14)
 const sparksAt=sparks(root,560)
 const lines=scatter(root,new T.CylinderGeometry(1,1,1,6),new T.MeshBasicMaterial(),30)
 const from=v(),to=v(),q=new T.Quaternion()
 function link(a,b,p,c,w){
  if(!p)return
  from.set(a.x,a.h+.61,a.z);to.set(b.x,b.h+.61,b.z).lerp(from,1-p)
  const l=to.distanceTo(from)
  from.lerp(to,.5);to.sub(from).normalize()
  lines.add(from.x,from.y,from.z,w,l,w,q.setFromUnitVectors(up,to),0,0,c)
 }
 // A night-blue veil sits behind the seven stones. Only its inside surface
 // catches the light, leaving the player, the grass and the sky visible.
 const finale=group(root)
 const veil=new T.Mesh(new T.SphereGeometry(5.4,48,32),new T.ShaderMaterial({
  side:T.BackSide,transparent:true,depthWrite:false,uniforms:{amount:{value:0}},
  vertexShader:`varying vec3 p;varying float edge;void main(){
   p=position;vec4 v=modelViewMatrix*vec4(position,1.);
   edge=dot(normalize(normalMatrix*normal),normalize(v.xyz));gl_Position=projectionMatrix*v;
  }`,
  fragmentShader:`varying vec3 p;varying float edge;uniform float amount;
   void main(){
    float a=atan(p.x,p.z);
    float aurora=.5+.5*cos(p.y*2.+2.*sin(a*6.)+sin(a*19.));
    vec3 color=mix(vec3(.014,.04,.169),vec3(.05,.46,.72),pow(aurora,3.)*.7);
    gl_FragColor=vec4(color,amount*.88*smoothstep(.01,.55,edge)*smoothstep(-3.2,.7,p.y)*(1.-smoothstep(3.1,5.2,p.y)));
   }`
 }))
 veil.position.y=2.6;veil.renderOrder=-4;finale.add(veil)
 const haloGold=halo(finale,0,4.8,0,3.5,gold)
 const crown=group(finale,0,4.8,0),m=batch(crown,light,false)
 m.add(star(7),gold,[0,0,0],[.69,.69,.69],[0,0,0])
 m.add(star(7),ivory,[0,0,-.013],[.49,.49,1.12],[0,0,0])
 for(const angle of [-.52,.52])m.ring(ice,[0,0,0],.95,.015,PI/2+angle)
 m.finish()
 const meteor=scatter(finale,star(5),new T.MeshBasicMaterial(),6)
 let old=0,started=-30,previous=false
 return (t,mask,active,focus,elapsed)=>{
  if(active&&(focus&&!previous||old!==127))started=focus?t-elapsed:t-20
  previous=focus
  const age=t-started
  for(let i=0;i<7;i++){
   const a=stones[i],p=starStones[i],bit=1<<i
   a.top.visible=!!(mask&bit)
   if(!a.top.visible)continue
   if(!(old&bit))a.when=focus?t-elapsed:t
   const d=t-a.when,wave=ease(d*.84),charge=.5+.5*sin(t*3+i)
   a.flare.scale.setScalar(2.25+.42*charge+1.62*(1-wave))
   a.ring.scale.setScalar(.24+wave*1.82)
   a.ring.material.opacity=1-wave
   const beamH=(active?4.92:2.21)+1.8*(1-wave)+.36*charge
   const width=.093+.188*(1-wave)
   beams.add(p.x,p.h+.64,p.z,width,beamH,width)
   beams.add(p.x,p.h+.64,p.z,.024,beamH*.8,.024)
   for(let j=0;j<18;j++){
    const f=frac(t*.381+j*.61+i),angle=t*2.7+j*2.4
    const r=.19+f*.39+(1-wave)*.692
    sparksAt.at(p.x+r*sin(angle),p.h+.29+f*beamH*.68,p.z+r*cos(angle),.049*sin(f*PI),j%2?ice:butter)
   }
   for(const gap of [1,3]){
    const j=(i+gap)%7
    if(mask&(1<<j)){
     const u=ease((t-max(a.when,stones[j].when))*2.2)
     link(p,starStones[j],u,gap===1?butter:ice,gap===1?.016:.009)
    }
   }
   if(active)link(p,{x:0,z:0,h:4.19},ease(age*1.15),gold,.011)
  }
  old=mask;beams.end();lines.end()
  finale.visible=active
  if(active){
   const f=ease(age*.99)
   veil.material.uniforms.amount.value=f*(focus?1:1-.69*ease((age-4)/3))
   crown.rotation.set(.06*sin(t),.48+.52*sin(t*.89),.11*sin(t*1.52))
   crown.scale.setScalar(f)
   haloGold.material.opacity=f*(.55+.24*cos(t*3))
   for(let i=0;i<172;i++){
    const a=i*2.4+t*.046,b=.07+.92*frac(i*.731)
    const r=5.28*cos(b)
    sparksAt.at(r*sin(a),2.6+5.28*sin(b),r*cos(a),f*(.033+.026*cos(i*3.76+t*2.31)),i%3?ivory:ice)
   }
   for(let i=0;i<6;i++){
    const u=frac(age*.35+i*.227),phase=i*1.24
    for(let j=0;j<27;j++){
     const k=u-j*.007,x=-4.5+9*k,y=6.1-3.98*k+.73*sin(phase),z=-1.9+1.85*sin(k*PI+phase)
     const r=.206*f*sin(k*PI)
     if(r<=.002)continue
     if(j===0)meteor.add(x,y,z,r,r,r,0,.4,-3*k,ivory)
     else sparksAt.at(x,y,z,r*.36*(1-j/27),j%2?gold:ice)
    }
   }
   meteor.end()
  }
  sparksAt.end()
 }
}


// A curved parametric petal or sail keeps its edges sharply drawn when
// the camera goes around it. Coordinates and per-vertex dye vary together.
function patch(w,h,shape){
 const points=[],colors=[],uv=[],tri=[]
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
  const a=i/w,b=j/h
  const [x,y,z,c]=shape(a,b)
  points.push(x,y,z);colors.push(c.r,c.g,c.b);uv.push(a,b)
  if(i&&j){
   const k=j*(w+1)+i
   tri.push(k-w-2,k-1,k,k,k-w-1,k-w-2)
  }
 }
 const geo=new T.BufferGeometry()
 for(const [name,arr,n] of [['position',points,3],['color',colors,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,n))
 geo.setIndex(tri);geo.computeVertexNormals()
 return geo
}
function butterflies(root,count){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=192
 const c=canvas.getContext('2d'),wash=c.createRadialGradient(7,98,9,7,98,160)
 for(const [n,color] of [[0,'#ffe896'],[.27,'#b0ffff'],[.51,'#0ebff4'],[.82,'#1c62de'],[1,'#062453']])wash.addColorStop(n,color)
 c.fillStyle=wash;c.lineWidth=8;c.strokeStyle='#052744'
 const shape=new Path2D('M8,99C32,62,130,0,177,7 C198,55,166,84,115,107 Q150,158,81,180 L63,184 L68,169 Q32,170,8,99Z')
 c.fill(shape);c.stroke(shape)
 c.lineWidth=1.8;c.strokeStyle='#062547af'
 for(const [x,y] of [[177,7],[178,45],[157,80],[115,107],[119,146],[97,170],[68,169]]){
  c.beginPath();c.moveTo(8,99);c.quadraticCurveTo(58,119-y*.17,x,y);c.stroke()
 }
 for(let i=0;i<10;i++){
  const a=i*.28
  c.beginPath();c.fillStyle=i<6?'#e8ffff':'#ffda73'
  c.arc(i<6?103+61*cos(a):67+40*cos(a-1.56),i<6?24+59*sin(a):120+35*sin(a-1.56),4,0,tau);c.fill()
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 const wings=scatter(root,new T.PlaneGeometry(1,1).translate(.5,0,0),new T.MeshBasicMaterial({map:tex,alphaTest:.45,side:T.DoubleSide}),count*2)
 const body=scatter(root,new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({color:0x0d3359}),count)
 const q=new T.Quaternion(),tilt=new T.Quaternion(),turn=new T.Euler(0,0,0,'YXZ')
 return {
  fly(t,i,x,y,z,r){
   const a=.63+.39*sin(t*2.18+i)
   q.setFromEuler(turn.set(-a,PI+.86*cos(i+t),sin(1.61*t+i)*.36))
   body.add(x,y,z,.066*r,.481*r,.061*r,q)
   for(const d of [-1,1]){
    const flap=d*(.28+sin(t*14.3+i*2.38)*.86)
    tilt.setFromAxisAngle(up,flap).premultiply(q)
    wings.add(x,y,z,d*r,r,r,tilt)
   }
  },
  end(){body.end();wings.end()}
 }
}

function garden(root){
 const centers=[[.35,3.42,1.1],[-1.19,4.01,.91],[1.68,4.41,.86],[-2.4,3.2,.64],[2.88,3.25,.68]]
 for(let i=0;i<18;i++){
  const z=5.6+Math.floor(i/6)*1.59
  centers.push([(i%6-2.5)*(1.59+z*.058)+.56*cos(2.38*i),z+.26*sin(i*29),.62+.39*frac(i*.62)])
 }
 const petal=patch(4,6,(a,b)=>{
  const m=2*a-1
  return [m*.227*pow(sin(b*PI),.61),.192*b*b+.064*m*m,b*.62,ink.setHex(ivory).lerp(new T.Color(0xff2e98),b*b*.89+.08*abs(m))]
 })
 const lily=scatter(root,petal,light,centers.length*15)
 const disc=new T.CircleGeometry(1,28,.22,tau-.44).rotateX(-PI/2)
 const leaf=scatter(root,disc,new T.MeshBasicMaterial({side:T.DoubleSide}),centers.length*2)
 const pollen=scatter(root,new T.SphereGeometry(1,10,5),new T.MeshBasicMaterial({color:0xffd232}),centers.length)
 const sheen=scatter(root,new T.TorusGeometry(1,.009,4,42),new T.MeshBasicMaterial({color:0xfff8bb,transparent:true,opacity:.49}),centers.length)
 const sparksAt=sparks(root,140),swarm=butterflies(root,centers.length)
 return (t,age)=>{
  for(let i=0;i<centers.length;i++){
   const [x,z,r]=centers[i],d=age-i*.061
   if(d<0)continue
   const bloom=ease(d*1.08),b=r*ease(d*2.7),f=.5+.5*sin(t*1.9+i)
   const y=.115+.047*f
   leaf.add(x,.037+.016*f,z,b*.74,b,b*.69,0,i*2.4,0,i%2?0x289486:0x52a988)
   leaf.add(x+.48,.032+.016*f,z+.27,b*.5,b,b*.39,0,i*1.61,0,0x308773)
   sheen.add(x,.029,z,b*(1+f*.21),b*(1+.19*f),b,-PI/2)
   for(let j=0;j<15;j++){
    const inner=j>8
    const angle=inner?j*PI/3+.16:j*tau/9
    const k=inner?.64:.97
    lily.add(x,y,z,k*b,k*b,k*b,-1.19+bloom*(inner?.73:1.06),angle)
   }
   pollen.add(x,y+.12*b,z,b*.164,b*.091,b*.164)
   const fly=ease((d-.5)*.599)
   const a=t*.86+i*2.39
   if(fly>0){
    const X=x+fly*(.62*cos(a)+.14*sin(a*2.7))
    const Y=y+.18+fly*(1.77+.894*sin(a*.86)+.023*i+.269*cos(3.7*a))
    const Z=z+fly*(.21*cos(a*.38)+.81*sin(a))
    swarm.fly(t,i,X,Y,Z,(.309+.087*sin(i*4.33))*fly)
   }
   for(let j=0;j<6;j++){
    const p=frac(d*.659+j*.382),radius=.11+.386*p
    sparksAt.at(x+radius*sin(a+j),y+.09+p*1.5,z+radius*cos(a+j),sin(p*PI)*b*.051,j%2?ice:ivory)
   }
  }
  leaf.end();sheen.end();lily.end();pollen.end();swarm.end();sparksAt.end()
 }
}


function bakery(root){
 const shell=batch(new T.Group(),glaze,false)
 // A tapered, flour-dusted baguette with scored crust and sesame seeds.
 const bread=patch(20,12,(a,b)=>{
  const side=2*a-1,cut=tau*b,r=.213*pow(max(.0001,1-pow(side,4)),.52)
  const c=ink.setHex(0xc35718).lerp(new T.Color(0xffb445),.48+.36*sin(cut)+.14*cos(cut*5+a*12))
  return [side*.66,r*sin(cut)+.075*side*side,r*cos(cut),c]
 })
 const slice=new T.SphereGeometry(1,12,6)
 for(let i=-2;i<=2;i++){
  const x=.209*i
  shell.add(slice.clone(),0x9d4818,[x,.17+.022*abs(i),.036],[.06,.049,.137],[.3,-.51,0])
  shell.add(slice.clone(),0xffe299,[x+.014,.182+.022*abs(i),.037],[.048,.048,.122],[.3,-.51,0])
 }
 for(let i=0;i<16;i++){
  const x=i*.064-.47,a=.29+.39*sin(i*2.27)
  shell.ball(0xffdf8c,x,.212*sin(a)+.129*x*x,.213*cos(a),.021,.012,.011,6)
 }
 slice.dispose()
 const wing=batch(new T.Group(),glaze,false)
 for(let j=0;j<4;j++){
  const l=.42-j*.049
  wing.add(new T.SphereGeometry(1,9,5),j%2?0xfff7d7:0xffde99,
   [l*.62,.21-j*.099,-.026*j],[l,.114,.067],[0,0,.59-.138*j])
 }
 wing.ball(0xfffaf0,.124,.046,.056,.23,.133,.109)
 wing.ball(gold,.014,0,.119,.068)
 const loaf=scatter(root,bread,glaze,6)
 const dough=scatter(root,shell.finish().geometry,glaze,6)
 const feathers=scatter(root,wing.finish().geometry,glaze,12)
 const barley=batch(new T.Group(),light,false)
 barley.bar(gold,.011,[0,-.39,0],[0,.266,0])
 for(let i=0;i<6;i++){
  const d=i%2?1:-1
  barley.add(new T.SphereGeometry(1,6,4),i%2?0xffc32f:butter,[d*.051,.054*i,0],[.043,.103,.038],[0,0,-.53*d])
  barley.bar(butter,.008,[d*.074,.08+.054*i,0],[d*.135,.234+.044*i,0],.002)
 }
 const grains=scatter(root,barley.finish().geometry,light,24)
 const dust=sparks(root,132),q=new T.Quaternion(),angle=new T.Euler(0,0,0,'YXZ')
 const aux=new T.Quaternion(),edge=v(),axis=v(0,0,1)
 return (t,age)=>{
  for(let i=0;i<6;i++){
   const d=age-i*.194
   if(d<=0)continue
   const rise=ease(d*1.37),a=d*.48+i*PI/3
   const x=(1.06+.82*abs(cos(a)))*cos(a)*rise
   const y=2.23+rise*(.54+.57*sin(2*a+.43)+.143*cos(t*2.31+i))
   const z=-1.14+rise*(1.51+.54*sin(a))
   const r=rise*(.72+.154*sin(a))
   q.setFromEuler(angle.set(.33+.14*sin(a*4),.387*cos(a),.24*sin(a*3)))
   loaf.add(x,y,z,r,r,r,q);dough.add(x,y,z,r,r,r,q)
   for(const s of [-1,1]){
    edge.set(.522*r*s,.041*r,0).applyQuaternion(q)
    aux.setFromAxisAngle(axis,s*(.27+sin(t*9+i*2.042)*.656)).premultiply(q)
    feathers.add(x+edge.x,y+edge.y,z+edge.z,s*r,r,r,aux)
   }
   for(let j=0;j<22;j++){
    const u=frac(t*.857+j*.618),phi=j*1.756+u*1.74
    dust.at(x+.69*cos(phi),y-.95*u,z+.39*sin(phi),r*.049*sin(PI*u),j%2?butter:ivory)
   }
  }
  for(let i=0;i<24;i++){
   const u=frac(age*.178+i*.37571),a=age*.547+i*2.4
   const r=.78*sin(PI*u)*ease(age)
   grains.add((1.8+.66*sin(a))*cos(a),.48+u*3.69,.11+.873*sin(a),r,r,r,-.31*cos(2*a),.65*cos(a*2.46),.723*sin(a*1.51))
  }
  dough.end();loaf.end();feathers.end();grains.end();dust.end()
 }
}

function sailor(root){
 const boat=group(root)
 const hull=batch(boat,glaze,false),metal=batch(boat,light,false)
 const navy=0x144566,sea=0x00babc,oak=0x8c421a,rod=0xffac33
 // Long sweeping bow and gilded stern. Hull strakes and mouldings share
 // the same flare and sheer at both ends, including the underwater curve.
 const rail=(x,y,s)=>{
  const w=pow(max(.00001,1-x*x),.75),f=.16+.84*pow(y,.53)
  return [x*(1.85+.49*y),-.223+.87*y+.435*pow(x,4),s*w*.728*f]
 }
 for(const side of [-1,1]){
  const g=patch(24,9,(a,b)=>[...rail(a*2-1,b,side),ink.setHex(b<.7?navy:sea)])
  boat.add(new T.Mesh(g,glaze))
  for(const y of [.38,.69,1,1.24]){
   for(let k=0;k<24;k++){
    const u=k/12-1
    metal.bar(y===.69||y===1.24?butter:rod,y===1?.041:.019,rail(u,y,side),rail(u+1/12,y,side))
    if(y===1&&k%2===0)hull.bar(oak,.024,rail(u,y,side),rail(u,1.24,side))
   }
  }
  for(let i=-4;i<=4;i++){
   const [x,y,z]=rail(i*.19,.835,side)
   metal.ring(rod,[x,y,z],.082,.016)
   metal.ball(ivory,x,y,z,.068)
  }
 }
 hull.add(patch(21,2,(a,b)=>[...rail(a*2-1,1,2*b-1),ink.setHex(0xe8b576)]),0xffffff,[0,0,0],[1,1,1],[0,0,0])
 hull.bar(oak,.048,[-1.92,.934,0],[2.76,1.38,0])
 hull.bar(oak,.06,[-.36,.51,0],[-.36,4.61,0],.029)
 metal.bar(gold,.043,[-1.68,4.06,0],[.941,4.06,0])
 metal.bar(gold,.041,[-1.96,1.45,0],[1.093,1.45,0])
 for(let i=0;i<4;i++){
  const x=[-2.23,-1.54,1.11,2.43][i],y=i===3?1.32:.813
  const top=[-.36,4.48,0]
  metal.bar(gold,.012,top,[x,y,0])
  if(i===0||i===3)for(let j=1;j<9;j++){
   const f=j/9
   metal.ball(ivory,-.36+(x+.36)*f,4.48+(y-4.48)*f,0,.046)
  }
 }
 metal.add(star(7),butter,[-.36,4.62,0],[.29,.29,.29],[0,0,.3])
 metal.add(star(5),gold,[2.47,1.36,0],[.248,.248,.248],[0,0,0])
 metal.ring(butter,[-.36,4.62,0],.328,.012)
 hull.finish();metal.finish()
 const sails=group(boat,-.36,4.05,0)
 const satin=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.94})
 for(const jib of [false,true]){
  const g=patch(28,24,(u,w)=>{
   const bend=sin(w*PI),edge=min(u,w,1-u,1-w)
   const x=jib?.57+w*(.72+u*1.68):(.5-u)*(2.44+.385*w)-.051*pow(w,2)
   const y=jib?-.154-w*2.73+.17*w*u:-2.601*w+.151*sin(u*PI)*w
   const z=jib?-.072-.306*sin(u*PI)*bend:-.18-.515*bend-.072*sin(10*PI*u)
   const color=edge<.051?0xffae2b:edge<.071?0xfff9c3:jib?0xffcc5f:0xffda62
   return [x,y,z,ink.setHex(color).multiplyScalar(.8+.199*sin(10*PI*u+.78)+.127*bend)]
  })
  const face=new T.Mesh(g,satin)
  face.renderOrder=2;sails.add(face)
 }
 const crest=batch(sails,light,false)
 crest.ring(0xfff5a9,[0,-1.28,-.776],.761,.032)
 crest.ring(0xb26013,[0,-1.28,-.759],.87,.011)
 crest.add(star(8,.38),0x9a3e15,[0,-1.28,-.85],[.706,.734,.332],[0,0,0])
 crest.add(star(8,.376),0xfff8c5,[0,-1.28,-.872],[.607,.614,.18],[0,0,0])
 crest.jewel(0x00b6ab,0,-1.28,-.918,.127,.237,.102)
 for(let i=0;i<12;i++)crest.jewel(0x9a5611,.872*cos(i*PI/6),-1.28+.872*sin(i*PI/6),-.812,.044,.065,.039)
 crest.finish()
 halo(boat,-.36,4.62,0,2.2,0xffbe23)
 halo(boat,2.43,1.38,0,1.67,gold)
 halo(boat,0,.59,.71,6,0xffd269,.43)
 const wake=scatter(root,new T.PlaneGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.69,depthWrite:false}),120)
 const foam=sparks(root,232)
 return (t,age)=>{
  // The first voyage crosses the near water before reaching the steamer.
  // When it sails out of view it reforms in the golden wake.
  const d=age%18,a=ease(d*.96)*ease((18-d)/3),travel=ease(d/12)
  const x=1.14+.437*d+.14*sin(t),z=7.59+4.17*travel
  boat.position.set(x,-.505+.062*sin(2*t),z)
  boat.rotation.set(.056*sin(t*1.44),-.278-.536*travel,.044*cos(t*1.91))
  boat.scale.setScalar(a)
  sails.scale.y=.051+.949*ease((d-.26)*1.04)
  sails.scale.z=1+.05*cos(t*2.51)
  for(let i=0;i<120;i++){
   const k=frac(i*.683+t*.088),w=.098+.329*frac(i*.816)
   wake.add(x+1.72*sin(i*4.88)*(1-k*.52),-.495,z-.84-k*4.38,w*a,.037+.022*cos(i+t*4),1,-PI/2,0,.071*cos(t*2+i),i%3?gold:ivory)
  }
  for(let i=0;i<232;i++){
   const k=frac(i*.618034+t*.274),b=i*2.4+k*1.27
   const r=.063*a*sin(k*PI)
   if(i<112)foam.at(x+2.93*cos(b),-.42+4.53*k,z+1.21*sin(b),r,i%2?gold:ivory)
   else foam.at(x+1.68-k*6.34,-.413+.249*sin(k*PI),z+(i%2?-1:1)*(.433+1.34*k)-k*2+.162*sin(b),r,ice)
  }
  wake.end();foam.end()
 }
}


export function wonders(out){
 const groups=[starCircle,garden,bakery,sailor].map((build,i)=>{
  const at=group(out),show=group(at)
  at.visible=false
  if(i===2)at.rotation.y=PI/2
  const update=build(show),clue=i?group(at):null
  return {at,show,update,clue,tick:clue?hint(clue):null}
 })
 let last=-1,focused='',appeared=false,start=0
 return function update(t,region,night,s,points,focus,elapsed=0){
  dusk.value=night
  const {at,show,update,clue,tick}=groups[region],p=points[region]
  if(last!==region){
   if(last!==-1)groups[last].at.visible=false
   at.visible=true;last=region;focused='';appeared=false
  }
  at.position.set(p.x,region===1?-.81:region===3?0:p.y,p.z)
  const visible=!!(s.secrets&(1<<region))
  const active=focus===['星阵','湖','面包','船'][region]
  if(!region)update(t,s.stars,visible,active,elapsed)
  else{
   clue.visible=!visible&&focus!=='baker'
   if(clue.visible)tick(t,region===2?2.42:region===1?2.05:1.35)
   show.visible=visible
   if(visible){
    if(active&&!focused)start=t-elapsed
    else if(!appeared)start=t-4
    update(t,t-start)
   }
  }
  focused=active;appeared=visible
 }
}

