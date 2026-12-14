import * as T from 'three'

const {sin,cos,PI,min,max,exp}=Math,tau=2*PI
const point=(...p)=>new T.Vector3(...p)
const up=point(0,1,0)
const tint=[0x66ed90,0x5fc7ff,0xff6652,0xd3a6ff]
const glass=[
 ['#caff77','#339641','#0e4137','M52 223Q26 136 152 103Q162 227 52 223ZM32 248L127 138M64 212L63 169M89 183L129 175'],
 ['#befaff','#2889db','#192f6b','M23 198Q43 151 76 174T166 163M24 224Q44 188 82 208T165 198M39 150Q56 105 91 137T149 131'],
 ['#ffbf77','#d12e31','#641739','M36 207Q56 183 57 153A39 39 0 0 1 135 153Q136 183 156 207ZM80 225Q96 249 112 225M96 113V98'],
 ['#8666a3','#332552','#120f23','M95 111a17 17 0 1 0 1 0ZM96 146V239M62 162H130M30 186Q95 284 162 186M30 208V186H52M140 186H162V208']
]

// Each of the six panes carries the local seal in brass leading. A second
// texture controls the lamp behind the glass, leaving the leading opaque.
function pane(index,light){
 const canvas=document.createElement('canvas')
 canvas.width=192;canvas.height=352
 const c=canvas.getContext('2d'),[core,shade,rim,path]=glass[index]
 const grad=c.createRadialGradient(96,178,8,96,178,181)
 grad.addColorStop(0,light?'#fff7cc':core)
 grad.addColorStop(.55,light?'#ffb24c':shade)
 grad.addColorStop(1,light?'#42150b':rim)
 c.fillStyle=grad;c.fillRect(0,0,192,352)
 if(!light){
  const sheen=c.createLinearGradient(0,0,192,0)
  for(const [f,a] of [[0,'#180b16a0'],[.12,'#0000'],[.2,'#fffef345'],[.26,'#0000'],[.86,'#0000'],[1,'#180b16a0']])sheen.addColorStop(f,a)
  c.fillStyle=sheen;c.fillRect(0,0,192,352)
 }
 c.lineCap='round';c.lineJoin='round'
 const scroll=new Path2D('M13 311V76Q38 72 55 45L96 15L137 45Q154 72 179 76V311L96 338Z M13 97L96 52L179 97M13 263L96 305L179 263')
 for(const [shape,w] of [[scroll,4],[new Path2D(path),7]]){
  c.lineWidth=w+6;c.strokeStyle=light?'#170a03':'#392321';c.stroke(shape)
  c.lineWidth=w;c.strokeStyle=light?'#321703':'#ffdf8b';c.stroke(shape)
 }
 if(index===3){
  c.fillStyle=light?'#4b1d07':'#ffe89a'
  for(const [x,y,r] of [[47,119,12],[149,133,8],[96,81,9],[69,257,7],[117,264,5]]){
   c.beginPath()
   for(let i=0;i<8;i++){
    const a=PI*i/4,s=i%2?r*.31:r
    c.lineTo(x+s*sin(a),y+s*cos(a))
   }
   c.fill()
  }
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 return tex
}

// Fixed metalwork is batched once, including raised straps and fasteners.
function lanternFrame(root){
 const pos=[],norm=[],colors=[],idx=[]
 const p=point(),col=new T.Color()
 const gilt=0xf0b055,bronze=0xb8682f,pine=0x204b4d,base=0x392829,blue=0x438580
 function put(g,color,x,y,z,q){
  if(q)g.applyQuaternion(q)
  g.translate(x,y,z)
  const offset=pos.length/3,{position,normal}=g.attributes
  col.setHex(color)
  for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(position,i)
   const k=.943+.048*cos(p.y*37+p.x*18)+.042*cos(p.z*71+p.y*14)
   pos.push(p.x,p.y,p.z);colors.push(col.r*k,col.g*k,col.b*k)
   p.fromBufferAttribute(normal,i);norm.push(p.x,p.y,p.z)
  }
  for(const i of g.index.array)idx.push(i+offset)
  g.dispose()
 }
 const disk=(y,h,r,R,color,n=12)=>put(new T.CylinderGeometry(R,r,h,n,1,false,n===6?-PI/6:0),color,0,y,0)
 const stud=(x,y,z,r,c=gilt)=>put(new T.SphereGeometry(r,8,5),c,x,y,z)
 function rod(a,b,r,c){
  const v=b.clone().sub(a),m=a.clone().lerp(b,.5)
  put(new T.CylinderGeometry(r,r,v.length(),7),c,m.x,m.y,m.z,new T.Quaternion().setFromUnitVectors(up,v.normalize()))
 }
 for(const tier of [
  [-.046,.32,.388,.366,base], [.14,.07,.367,.353,bronze], [.223,.1,.349,.254,pine],
  [.285,.058,.25,.228,gilt], [.406,.2,.225,.167,bronze], [.525,.06,.184,.185,base],
  [.89,.72,.159,.092,pine], [1.25,.086,.152,.149,bronze], [1.33,.089,.144,.237,gilt],
  [1.415,.089,.254,.393,pine,6], [1.48,.066,.408,.409,bronze,6],[1.53,.038,.41,.40,gilt,6],
  [2.42,.082,.475,.518,bronze,6],[2.478,.046,.537,.539,gilt,6],
  [2.532,.068,.542,.488,base,6],[2.677,.227,.488,.197,blue,6],
  [2.816,.064,.222,.22,gilt],[2.903,.127,.18,.151,pine],
  [2.985,.047,.193,.207,bronze],[3.057,.106,.203,.064,gilt]
 ])disk(...tier)
 for(let i=0;i<6;i++){
  const a=(i-.5)*tau/6,polar=(r,y)=>point(r*sin(a),y,r*cos(a))
  rod(polar(.155,.545),polar(.1,1.22),.014,bronze)
  rod(polar(.383,1.53),polar(.452,2.413),.033,base)
  rod(polar(.406,1.53),polar(.473,2.4),.013,gilt)
  rod(polar(.486,2.561),polar(.186,2.804),.022,bronze)
  for(const [r,h] of [[.285,.232],[.382,1.5],[.47,2.433],[.495,2.553]])stud(sin(a)*r,h,cos(a)*r,.036)
  rod(polar(.214,1.38),polar(.139,1.13),.029,bronze)
 }
 for(let j=0;j<12;j++){
  const a=j*tau/12
  rod(point(.187*sin(a),2.826,.187*cos(a)),point(.17*sin(a),2.97,.17*cos(a)),.015,bronze)
 }
 stud(0,3.13,0,.092)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx)
 const m=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,shininess:24,specular:0x685136}))
 m.castShadow=m.receiveShadow=true;root.add(m)
}

function panes(root){
 const g=new T.CylinderGeometry(.448,.377,.89,6,1,true,-PI/6)
 const uv=g.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*6)
 const styles=glass.map((_,i)=>{
  const map=pane(i,false),emission=pane(i,true)
  map.wrapS=emission.wrapS=T.RepeatWrapping
  return new T.MeshLambertMaterial({map,emissive:0xffffff,emissiveMap:emission})
 })
 const body=new T.Mesh(g,styles[0]);body.position.y=1.97;root.add(body)
 return (region,heat,night)=>{
  body.material=styles[region]
  body.material.emissiveIntensity=.025+night*.08+heat*2.7
  body.material.color.setScalar(1-.47*heat)
 }
}

function glow(root){
 const pixels=new Uint8Array(64*64*4)
 for(let i=0;i<4096;i++){
  const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
  pixels.set([255,255,255,255*max(0,1-r)**2.75],4*i)
 }
 const map=new T.DataTexture(pixels,64,64)
 map.needsUpdate=true;map.magFilter=T.LinearFilter
 const light=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 light.position.y=1.99;root.add(light)
 const points=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffde75}),32)
 points.instanceMatrix.setUsage(T.DynamicDrawUsage)
 points.boundingSphere=new T.Sphere(point(0,2.5,0),3)
 root.add(points)
 const dummy=new T.Object3D(),warm=new T.Color(0xff9a35)
 return (t,region,heat,pulse,night)=>{
  light.material.color.setHex(tint[region]).lerp(warm,min(1,heat))
  light.material.opacity=.31+heat*(.66+.33*night)+pulse*.7
  light.scale.setScalar(2.65+heat*1.3+pulse*1.5+.09*sin(t*4))
  points.visible=heat>.035
  if(!points.visible)return
  for(let i=0;i<points.count;i++){
   const phase=(t*(.245+i%7*.036)+i*.619)%1,a=i*2.41+phase*1.8
   const r=.47+phase*(i%4*.147+.2)+pulse*.52
   const size=.026*heat*sin(phase*PI)*(.75+.38*sin(i*3.9+t*6))
   dummy.position.set(cos(a)*r,1.47+phase*(1.75+i%8*.118),sin(a)*r)
   dummy.scale.set(size,size*1.8,size)
   dummy.updateMatrix();points.setMatrixAt(i,dummy.matrix)
  }
  points.instanceMatrix.needsUpdate=true
 }
}

// All distances below are relative to a lamp. Face the open ground at each
// site. On the harbour wall the fabric must blow away from the lighthouse.
const stageYaw=[PI+.29,PI-.16,PI+.095,PI-.50]
const ease=x=>(x=min(1,max(0,x)))*x*(3-2*x)
const hash=i=>((Math.imul(1597334677,i+3121)^Math.imul(i,3812015801))>>>0)/4294967296
export function finaleCamera(cam,position,region,age,portrait=0){
 const yaw=stageYaw[region],side=region===3?-1:1
 const lift=ease(age/2.52),pull=ease((age-1.92)/5.08)
 const d=5.23+1.14*lift+1.2*pull+portrait*2.08
 const pan=side*(.25+1.01*lift-.17*pull)
 const swing=pan+side*(-.78+1.6*pull)
 cam.position.set(position.x+sin(yaw)*d+cos(yaw)*swing,position.y+1.83+.42*lift+1.10*pull+(region===1?1.75+1.21*portrait:0),position.z+cos(yaw)*d-sin(yaw)*swing)
 cam.lookAt(position.x+cos(yaw)*pan,position.y+2.99+1.70*lift+.25*pull,position.z-sin(yaw)*pan)
 cam.fov=48+portrait*17+1.6*pull
}

// The halyard raises the rolled flag first, then the two pointed tips
// unfurl at slightly different rates. Cloth and pennants share one mesh.
function truceFlag(root){
 const mast=new T.Group(),head=new T.Group(),silk=new T.Group()
 root.add(mast,head,silk);mast.position.y=3.07
 const gold=new T.MeshPhongMaterial({color:0xf8b956,emissive:0x552600,shininess:42})
 const bronze=new T.MeshLambertMaterial({color:0x965224})
 function fit(parent,g,m,x,y,z){
  const mesh=new T.Mesh(g,m);parent.add(mesh);mesh.position.set(x,y,z)
 }
 fit(mast,new T.CylinderGeometry(.032,.05,3.72,9),gold,0,1.85,0)
 fit(mast,new T.CylinderGeometry(.008,.01,3.55,6),bronze,-.081,1.82,.018)
 fit(head,new T.SphereGeometry(.097,12,9),gold,0,.089,0)
 fit(head,new T.CylinderGeometry(.076,.055,.115,10),bronze,0,-.02,0)
 fit(head,new T.TorusGeometry(.142,.018,6,20),gold,0,.25,0)
 fit(head,new T.OctahedronGeometry(.084),new T.MeshBasicMaterial({color:0xfff5ab}),0,.25,0)
 const g=new T.BufferGeometry(),uvs=[],idx=[],strip=[]
 function panel(nx,ny,id){
  const n=strip.length
  for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
   uvs.push(i/nx,j/ny);strip.push(id)
   if(i&&j){
    const a=n+i*(ny+1)+j
    idx.push(a-ny-2,a-1,a,a-ny-2,a,a-ny-1)
   }
  }
 }
 panel(38,18,0);panel(34,2,1);panel(30,2,2)
 const p=new T.BufferAttribute(new Float32Array(strip.length*3),3)
 const color=new T.BufferAttribute(new Float32Array(strip.length*3),3)
 g.setAttribute('position',p.setUsage(T.DynamicDrawUsage))
 g.setAttribute('color',color.setUsage(T.DynamicDrawUsage));g.setIndex(idx)
 const sheet=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
 sheet.frustumCulled=false;silk.add(sheet)
 return (t,age,night,region)=>{
  const raise=age==null?1:ease(age/1.23)
  const roll=age==null?1:ease((age-.29)/1.71)
  mast.scale.y=raise;head.position.y=3.07+raise*3.72;head.scale.setScalar(raise)
  silk.visible=roll>.001
  if(!silk.visible)return
  silk.position.y=3.23+3.34*ease(age==null?1:(age-.27)/1.71)
  silk.scale.x=region===3?-1:1
  const clock=t*4.77,flutter=clock*.64,brightness=1-.21*night
  for(let i=0;i<strip.length;i++){
   const u=uvs[2*i],v=uvs[2*i+1],tail=strip[i],dist=Math.abs(2*v-1)
   const length=tail===1?3.98:tail===2?3.43:3.21
   const out=ease(roll*1.25-.25*u+.08*(v-.5)*sin(roll*PI))
   const a=clock-9.74*u+.86*v+.43*sin(3*u+flutter)+tail*.93
   const bend=sin(a),fold=cos(a),crease=sin(a*2.24+v*1.86)
   const tension=(.13+.87*ease(3*u))*out
   const x=.04+out*(u*length-(tail?0:.47*(1-dist)*u**4)-.08*bend*u-.063*u*sin(a*.41))
   let y=tail===1?-.026+v*.083:tail===2?-1.711+v*.066:-(1-v)*1.69
   y=y*out+u*(out*(-.18+.132*sin(a*.77)+.048*crease)+.15*sin(flutter)*out-(1-out)*.62)
   if(tail)y+=u*(tail===1?.22:-.27)*out
   const z=tension*(.32*bend+.051*crease+.12*sin(a*.54))-(tail?.19:0)*out
   p.setXYZ(i,x,y,z)
   // Shade both faces with warm ridges and cool valleys, so the folds
   // remain legible even in noon light or when backlit by a bright sky.
   const shadow=min(1,(.55-.37*fold+.09*crease+.08*(1-v))**2)
   const h=brightness*(tail===1||u===0||u===1||dist===1?.906:1)
   if(tail===2||u===0)color.setXYZ(i,h,h*(.66-shadow*.17),h*(.25-shadow*.11))
   else color.setXYZ(i,h*(1-.49*shadow),h*(.98-.35*shadow),h*(.89-.12*shadow))
  }
  p.needsUpdate=color.needsUpdate=true
 }
}

// Articulated doves. A single instanced mesh carries the whole flock. The
// shoulders lead the wrists on each upstroke, with a momentary glide.
function doves(root,count){
 const body=[],wing=[],colors=[],col=new T.Color()
 function face(c,a,b,d){
  col.setHex(c)
  for(const v of [a,b,d]){
   body.push(v[0],v[1],v[2]);wing.push(v[3]||0)
   colors.push(col.r,col.g,col.b)
  }
 }
 const pearl=0xfffdf1,powder=0xe2eaf6,cool=0xa1b6d0,blue=0xc4d2e7
 // Closed elliptical cross sections carry the keel, arched neck and rounded crown.
 const profile=[[-.223,.024,.019,.012],[-.153,.082,.001,.048],[-.092,.102,-.025,.07],[-.01,.096,-.056,.084],
 [.055,.105,-.052,.08],[.093,.122,-.035,.068],[.114,.165,-.015,.059],[.14,.178,.023,.052],
 [.164,.176,.086,.045],[.182,.162,.101,.034],[.193,.141,.117,.016],[.194,.129,.128,0]]
 function section(i,k){
  const [x,hi,lo,r]=profile[i],a=k*PI/5
  return [x,(hi+lo)/2+(hi-lo)*.5*cos(a),r*sin(a)]
 }
 for(let i=1;i<profile.length;i++)for(let k=0;k<10;k++){
  const shade=[pearl,pearl,0xfafbf9,powder,blue,cool,blue,powder,0xfafbf9,pearl][k]
  const A=section(i-1,k),B=section(i,k),C=section(i,k+1),D=section(i-1,k+1)
  face(shade,A,B,C);face(shade,A,C,D)
 }
 for(const s of [-1,1]){
  const bill=[.244,.111,0],base=[.181,.124,.027*s]
  face(0xffb745,bill,base,[.18,.139,0]);face(0xde6b2f,bill,base,[.185,.109,0])
  const eye=[.161,.145,.049*s],rim=k=>[.161+.009*cos(k),.145+.009*sin(k),.048*s]
  for(let i=0;i<9;i++)face(0x222e43,eye,rim(i*tau/9),rim((i+1)*tau/9))
  face(0xffffff,[.162,.145,.05*s],[.166,.15,.05*s],[.162,.151,.05*s])
  // A fanned tail and overlapping tips at the end of the hand-wing.
  const fan=k=>[-.354+.044*k*k,.036-.017*k*k,.136*k*s]
  for(let i=0;i<5;i++)face(i%2?powder:pearl,[-.13,.069,0],fan(i*.2),fan((i+1)*.2))
  const edge=k=>[.102-.028*k,.075-.003*k,s*(.258-.004*k),1]
  const root=k=>[.068-.024*k,.052,.043*s,1]
  const tip=(k,l)=>[.086-.041*k-.089*(k/8)**2,.082,s*(.548-.011*k-.0026*k*k-l),1]
  for(let i=0;i<8;i++){
   const A=root(i),B=edge(i),C=edge(i+1),D=root(i+1)
   face(i<5?pearl:powder,A,B,C);face(i<5?pearl:blue,A,C,D)
   const shade=i%2?0xf4f6ff:pearl
   const a=tip(i,.041),b=tip(i+.31,.009),d=tip(i+.67,.008),e=tip(i+1,.044)
   face(shade,B,a,b);face(shade,B,b,d);face(powder,B,d,e);face(powder,B,e,C)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(body,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('wing',new T.Float32BufferAttribute(wing,1))
 const phase=Float32Array.from({length:count},(_,i)=>tau*hash(i+37))
 g.setAttribute('phase',new T.InstancedBufferAttribute(phase,1))
 const mat=new T.ShaderMaterial({
  uniforms:{time:{value:0},sun:{value:1}},side:T.DoubleSide,vertexColors:true,
  vertexShader:`
   attribute float wing,phase;
   uniform float time,sun;
   varying vec3 shade;
   void main(){
    vec3 p=position;
    shade=color*sun;
    if(wing>.5){
     float k=time*(12.5+sin(phase)) + phase;
     float beat=.13+.91*sin(k);
     float bend=beat+.54*sin(k-.96)-.18;
     float inner=max(0.,min(abs(p.z),.249)-.043),outer=abs(p.z)-inner-.043;
     p.z=sign(p.z)*(.043+inner*cos(beat)+outer*cos(bend));
     p.y+=inner*sin(beat)+outer*sin(bend);
     p.x+=.027*sin(k-1.0)*outer*3.;
     shade*=.82+.18*cos(k-1.3);
    }
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec3 shade;
   void main(){
    gl_FragColor=vec4(shade,1.);
    #include <colorspace_fragment>
   }`
 })
 const flock=new T.InstancedMesh(g,mat,count),dummy=new T.Object3D()
 flock.frustumCulled=false;root.add(flock);flock.instanceMatrix.setUsage(T.DynamicDrawUsage)
 let n=0
 function bird(x,y,z,yaw,pitch,bank,size){
  dummy.position.set(x,y,z)
  dummy.rotation.set(bank,yaw,pitch,'YZX')
  dummy.scale.setScalar(size);dummy.updateMatrix()
  flock.setMatrixAt(n++,dummy.matrix)
 }
 function end(t,night){
  mat.uniforms.time.value=t;mat.uniforms.sun.value=1-.15*night
  flock.count=n;flock.instanceMatrix.needsUpdate=true;n=0
 }
 return {bird,end}
}

function flight(root){
 const {bird,end}=doves(root,46)
 return (t,age,night,region)=>{
  // The first flock skims the camera. Two more flights rise over the
  // pennants as it draws back, each fanning out on a different line.
  if(age!=null&&age<9.7){
   for(let i=0;i<32;i++){
    const group=i<8?0:i<19?1:2
    const k=i-[0,8,19][group],side=group===1?-1:1
    const u=age-[.96,2.68,4.73][group]-k*.135
    if(u< -1.8||u>3.18)continue
    const speed=3.99+hash(i+5)*1.18,offset=(k%3-1)
    const x=side*(u*speed+.65)
    const y=3.29+group*.53+.52*offset+.9*u+.67*hash(i+64)+.125*sin(u*3+i)
    const z=1.28+1.43*hash(i)+.71*cos(u*1.2+i*.96)+.15*(group===0)
    const yaw=Math.atan2(.85*sin(u*1.2+i*.96),side*speed)
    bird(x,y,z,yaw,.163+.058*cos(u*3+i),.37*cos(1.2*u+i),1.01+.35*hash(i+42))
   }
  }
  // Keep a loose, smaller flock turning in the open sky after the story.
  // In the clock square it circles on the street side of the tower.
  const clock=age==null?t:age
  const spread=age==null?1:ease((age-.3)/3.4)
  for(let i=0;i<14;i++){
   const r=4.02+hash(i)*3.95,a=clock*.515+i*.41+sin(i*11)*.53
   const base=region===2?4.72:-4.6
   const z=base+sin(a)*(region===2?2.44:r*.38)
   const size=age==null?1:ease((age-.62-.07*i)*1.45)
   if(!size)continue
   const x=cos(a)*r*spread
   const y=3.1+spread*(3.8+hash(i+41)*2.1)+sin(clock*1.1+i)*.47
   bird(x,y,z,Math.atan2(-.45*cos(a),-sin(a)),.124*cos(a+i),-.27,size*(1.06+.31*hash(i+91)))
  }
  end(t,night)
 }
}

// Distinct 3D quills break in the wind and drift under gravity. Crossed
// metallic glints accompany the halyard and spread from the top of the mast.
function drift(root){
 const plume=new T.BufferGeometry(),positions=[],colors=[],color=new T.Color()
 function tri(c,a,b,d){
  color.setHex(c);for(const v of [a,b,d]){positions.push(...v);colors.push(...color.toArray())}
 }
 const vein=u=>[u*.12*sin(u*2.5),u-.5,u*u*.176]
 for(let k=0;k<9;k++){
  const a=vein(k/9),b=vein((k+1)/9)
  for(const s of [-1,1]){
   const rim=u=>{
    const [x,y,z]=vein(u)
    return [x+s*(s>0?.119:.081)*sin(PI*u),y+.06*sin(PI*u),z+.027*sin(PI*u)]
   }
   const c=rim(k/9),d=rim((k+1)/9)
   tri(0xfffdef,a,b,d);tri(s===1?0xe4ecf4:0xf4f2df,a,c,d)
  }
  tri(0xe5ba6c,a,b,[a[0]-.012,a[1],a[2]])
 }
 plume.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 plume.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const star=new T.Shape()
 for(let i=0;i<8;i++){
  const radius=i%2?.13:i%4?.64:1
  const a=i*PI/4
  star[i?'lineTo':'moveTo'](sin(a)*radius,cos(a)*radius)
 }
 function instances(geo,n,mat){
  const mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,...mat}),n)
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh)
  return mesh
 }
 const fall=instances(plume,46,{vertexColors:true})
 const sparks=instances(new T.ShapeGeometry(star),153,{color:0xffed86})
 const dummy=new T.Object3D()
 function place(mesh,i,x,y,z,rx,ry,rz,size){
  dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz)
  dummy.scale.setScalar(size);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
 }
 return (age,t)=>{
  fall.visible=sparks.visible=age!=null&&age<11
  if(!fall.visible)return
  for(let i=0;i<46;i++){
   const u=age-1.13-4.13*hash(i+136)
   const size=.15+.24*hash(i+27),a=u*2.3+i
   const x=(hash(i+87)-.5)*10+cos(a)*.61-.47*u
   const y=6.95-u*.95+.35*sin(a)+1.4*hash(i+47)
   const z=.64+hash(i)*3+.41*sin(a*.8)
   place(fall,i,x,y,z,sin(a*.65),i+u*.65,1.23*cos(a)+i,size*ease(u*2)*ease((5.36-u)*1.5))
  }
  for(let i=0;i<153;i++){
   const u=age-.16-hash(i+29)*4.55
   const a=i*2.4+u*1.15,b=3.04+3.62*ease((age-.44)/1.8)
   const r=.23+u*(.43+2.18*hash(i+111)),z=.7+.4*cos(a)+hash(i)*1.72
   const size=(.039+.059*hash(i+1))*(.72+.28*sin(t*10+i))*ease(u*3)*ease(2.7-u)
   place(sparks,i,sin(a)*r,b+u*(hash(i+77)*2.49-1.36)-u*u*.39,z,0,0,.14*sin(i+u*1.3),size)
  }
  sparks.instanceMatrix.needsUpdate=fall.instanceMatrix.needsUpdate=true
 }
}

export function beacons(out){
 const root=new T.Group(),peaceScene=new T.Group()
 root.visible=false;root.add(peaceScene);out.add(root)
 lanternFrame(root)
 const illuminate=panes(root),shine=glow(root),flag=truceFlag(peaceScene)
 const flock=flight(peaceScene),particles=drift(peaceScene)
 let current=-1,ignition=-50,wasLit=false
 return (time,region,position,lit,peace,night=0,enabled=true,finaleAge=null)=>{
  root.visible=!!(enabled&&position)
  if(!root.visible){current=-1;return}
  root.position.copy(position)
  if(current!==region){current=region;ignition=time-30}
  else if(lit&&!wasLit)ignition=time
  wasLit=lit
  const age=max(0,time-ignition)
  const flare=finaleAge==null?0:1.05*ease(finaleAge*2.3)*ease(2.38-finaleAge)
  const pulse=lit?sin(min(age*1.24,1)*PI)+flare:0
  const heat=lit?(1-exp(-age*7))*(1+.047*sin(time*6.7)+.125*pulse):0
  illuminate(region,heat,night);shine(time,region,heat,pulse,night)
  peaceScene.visible=!!peace
  if(peace){
   peaceScene.rotation.y=stageYaw[region]
   flag(time,finaleAge,night,region)
   flock(time,finaleAge,night,region)
   particles(finaleAge,time)
  }
 }
}

// The bridge camera sits 2.39 metres forward of the castle and 6.31 metres
// above its base. Keep both passes outside the glass, below the lintel.
export function bellFlight(out){
 const group=new T.Group(),{bird,end}=doves(group,21)
 group.visible=false;out.add(group)
 let start=0
 return (time,c,ringing,night)=>{
  if(ringing&&!group.visible)start=time
  group.visible=ringing
  if(!ringing)return
  const age=time-start
  group.position.set(c.x,c.y+6.34,c.z)
  group.rotation.y=c.face
  group.translateX(-1.12)
  group.translateZ(-7.06)
  for(let i=0;i<21;i++){
   const second=i>=9,k=second?i-9:i
   const u=((age+5-(second?2.29:.69)-k*.165)%7+7)%7-5
   if(u< -2.1||u>1.98)continue
   const x=(second?-1:1)*u*(3.65+hash(i)*1.26)
   const y=.31+(k%3-1)*.39+.49*hash(i+19)+.53*u+.063*sin(u*4.2+i)
   const z=-.15-2.5*hash(i+76)+.51*sin(i+u)
   bird(x,y,z,second?PI-.13:-.13,.125,.19*cos(i+u),1.18+.52*hash(i+4))
  }
  end(time,night)
 }
}


