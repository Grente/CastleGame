import * as T from 'three'

const {PI,sin,cos,max,min,pow}=Math, tau=2*PI
const clamp=x=>min(1,max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
const V=(x,y,z)=>new T.Vector3(x,y,z)
function add(parent,geometry,material){
 const o=geometry?new T.Mesh(geometry,material):new T.Group()
 parent.add(o)
 return o
}
function triangles(){
 const pos=[],colors=[]
 return {
  face(a,b,c,color){
   pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
   const rgb=new T.Color(color).toArray()
   colors.push(...rgb,...rgb,...rgb)
  },
  finish(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   g.computeVertexNormals()
   return g
  }
 }
}

// Two crowns of triangular facets meet at the gold setting.
function garnet(){
 const edge=[[0,.085],[.041,.135],[.088,.149],[.14,.139],[.183,.094],[.193,.04],[.17,-.013],[.117,-.072],[.053,-.127],[0,-.19]]
 const rim=edge.concat(edge.slice(1,-1).reverse().map(([x,y])=>[-x,y])).map(([x,y])=>V(x,y,0))
 const cut=triangles()
 for(const side of [1,-1]){
  const inside=rim.map(p=>V(p.x*.69,p.y*.69,side*.072))
  const ruby=[0xff9561,0xff5261,0xff2443,0xe42338,0xb60a32,0xff3241,0xff6e34,0x9f0933]
  for(let i=0;i<rim.length;i++){
   const j=(i+1)%rim.length
   cut.face(rim[i],rim[j],inside[j],ruby[(i+4)%8])
   cut.face(rim[i],inside[j],inside[i],ruby[(i+6)%8])
   cut.face(inside[i],inside[j],V(0,-.006,side*.102),ruby[(i*3+2)%8])
  }
 }
 const root=new T.Group()
 add(root,cut.finish(),new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,emissive:0x680309,specular:0xffb787,shininess:50}))
 const setting=new T.MeshPhongMaterial({color:0xffbb48,emissive:0xad4c0b,specular:0xfff1ba,shininess:38})
 add(root,new T.TubeGeometry(new T.CatmullRomCurve3(rim,true),76,.009,6,true),setting)
 const glint=add(root,new T.OctahedronGeometry(.024),new T.MeshBasicMaterial({color:0xfff3ae}))
 glint.position.set(0,-.005,.104)
 glint.scale.set(.77,1.86,.5)
 return root
}

function haloTexture(){
 const c=document.createElement('canvas')
 c.width=c.height=96
 const g=c.getContext('2d'),paint=g.createRadialGradient(48,48,0,48,48,48)
 for(const [r,a] of [[0,1],[.2,.66],[.5,.22],[.77,.055],[1,0]])paint.addColorStop(r,'rgba(255,255,255,'+a+')')
 g.fillStyle=paint;g.fillRect(0,0,96,96)
 return new T.CanvasTexture(c)
}
function halo(root,map,color,size){
 const light=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 light.scale.set(size,size,1)
 root.add(light)
 return light
}

// Night-blue mantle, folded diagonally over the bolster and the left side
// of the quilt. Narrow gilt bands follow the folds of the actual surface.
function mantle(root){
 const g=new T.PlaneGeometry(1,1,44,40),p=g.attributes.position,colors=[]
 function surface(u,v,lift=0){
  const wave=sin(17*u+1.1*v+sin(v*8)*.32)
  const z=-.675+1.86*v+.034*sin(v*PI)*wave-.106*u+.043*cos(7*u)
  const x=-.514+.088*sin(v*3.67+1)+(u-.5)*(.39+.43*smooth(v*1.85))+.028*sin(v*12)
  const arch=1.19-.258*smooth((z+.67)/.39)
  return V(x,arch+.042*wave+.019*sin(z*7+u*5)+.057*sin(u*PI)+lift,z)
 }
 for(let i=0;i<p.count;i++){
  const u=(i%45)/44,v=Math.floor(i/45)/40
  const {x,y,z}=surface(u,v)
  p.setXYZ(i,x,y,z)
  const trim=i%45===2||i%45===42||Math.floor(i/45)===37
  const tone=trim?new T.Color(0xf3be57):new T.Color(0x0d243a).lerp(new T.Color(0x247381),.51+sin(17*u+v)*.32)
  colors.push(...tone.toArray())
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 add(root,g,new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:14,specular:0x7d6496}))
 // Gilt embroidered stars and a single pearl-white feather on the mantle.
 const sewing=triangles()
 for(let i=0;i<18;i++){
  const u=.16+.65*(i%3)/2+.035*sin(i*7),v=.15+.139*Math.floor(i/3)+.024*cos(i)
  const peak=surface(u,v,.011)
  for(let j=0;j<8;j++){
   const edge=k=>surface(u+sin(k*PI/4)*(k%2?.013:.045),v+cos(k*PI/4)*(k%2?.006:.022),.009)
   sewing.face(peak,edge(j),edge(j+1),0xffd978)
  }
 }
 const shaft=t=>V(-.3-.425*t,1.041+.049*sin(PI*t),.772-.612*t-.068*sin(PI*t))
 for(let i=0;i<28;i++){
  const t=i/28,a=shaft(t),b=shaft(t+1/28),stem=V(.005,0,-.002)
  sewing.face(a.clone().sub(stem),a.clone().add(stem),b.clone().add(stem),0xffd563)
  sewing.face(a.clone().sub(stem),b.clone().add(stem),b.clone().sub(stem),0xffd563)
  if(i<6)continue
  for(const s of [-1,1]){
   const w=.095*sin(PI*(t-.18)/.82)**.74*s*(i%7?.97:.77)
   const c=shaft(t+.076).add(V(.83*w,.015,-.57*w))
   sewing.face(a,b,c,s===1?0xfff4d3:0xb7dce2)
   sewing.face(b,c,c.clone().add(V(-.017,0,-.026)),s===1?0xf8dcab:0x92bfce)
  }
 }
 add(root,sewing.finish(),new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
}

// A pair of feathered wings unfolds from the sun on the headboard.
function pin(root,stone,map){
 const brooch=add(root)
 brooch.position.set(0,1.665,-1.119)
 const wings=triangles()
 for(const s of [-1,1])for(let i=0;i<6;i++){
  const base=V(s*(.043+i*.005),.038-i*.018,.025)
  const tip=V(s*(.708-i*.077),.291-i*.064,.143)
  const middle=V(s*(.36-i*.03),.038-i*.033,.092)
  const a=middle.clone().add(V(.012*s,.046,.017)),b=middle.clone().add(V(.022*s,-.033,.011))
  middle.z+=.029
  wings.face(base,a,middle,0xffdc8c)
  wings.face(base,middle,b,0xdc8029)
  wings.face(a,tip,middle,0xfff6c0)
  wings.face(middle,tip,b,0xf4b742)
 }
 add(brooch,wings.finish(),new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
 const gem=stone.clone()
 gem.scale.setScalar(.87)
 gem.position.z=.07
 brooch.add(gem)
 const aura=halo(brooch,map,0xff8445,1.49)
 aura.position.z=.023
 return {brooch,aura}
}

export function heart(inn,loft){
 const nest=add(loft),charm=add(inn),stone=garnet(),map=haloTexture()
 charm.add(stone)
 mantle(nest)
 const {brooch,aura}=pin(nest,stone,map)
 const nimbus=halo(charm,map,0xff5726,1.14)
 nimbus.position.z=-.084
 const gold=new T.MeshBasicMaterial({color:0xffdc7a}),star=new T.MeshBasicMaterial({color:0xfff7cb})
 const orbits=[]
 for(const s of [-1,1]){
  const axis=add(charm),r=s<0?.302:.331
  const orbit=add(axis,new T.TorusGeometry(r,.0044,5,52),gold)
  const planet=add(orbit,new T.OctahedronGeometry(.029),star)
  planet.position.x=r
  orbits.push({axis,orbit,s})
 }
 const trail=add(nest)
 const flash=halo(trail,map,0xffc164,1.63)
 flash.position.set(-.28,1.47,-.47)
 const rays=new T.InstancedMesh(new T.OctahedronGeometry(),star,76)
 rays.frustumCulled=false
 const pose=new T.Object3D()
 const begin=V(-.155,1.568,1.17),end=V(-.28,1.49,-.52)
 const bedPath=new T.CubicBezierCurve3(begin,V(-.17,2.39,.89),V(-.77,1.86,.18),end)
 let previous=-1,start=0
 charm.visible=nest.visible=brooch.visible=trail.visible=false
 return function(t,stage,night=0){
  if(stage!==previous){
   if(stage===3)start=previous===2?t:t-8
   previous=stage
   const room=stage===1?inn:loft
   room.add(charm,rays)
   nest.visible=stage>=2
  }
  const age=stage===3?t-start:0
  charm.visible=stage>0&&age<2.13
  rays.visible=stage>0&&age<3.89
  trail.visible=age>1.43&&age<3.13
  brooch.visible=age>1.96
  if(!stage)return
  const phase=tau*t*1.07
  const beat=pow(max(0,cos(phase)),16)+.53*pow(max(0,cos(phase-1.42)),24)
  const flight=smooth((age-.11)/1.69),fade=smooth((age-1.67)/.46)
  if(charm.visible){
   if(stage===1)charm.position.set(1.1,1.5,-2.27)
   else bedPath.getPoint(flight,charm.position)
   charm.position.y+=.033*sin(t*2.15)*(1-flight)
   charm.scale.setScalar((1-fade)*(1+.254*sin(flight*PI)))
   stone.scale.setScalar(1+.117*beat)
   stone.rotation.set(-.12,.33*sin(t*1.44)+tau*flight,.09*sin(t*1.28))
   nimbus.material.opacity=.63+.18*beat+night*.12
   for(const {axis,orbit,s} of orbits){
    axis.rotation.set(1.044+.108*sin(t*1.57+s),s*.231,s*(.66+.22*cos(t*.91)))
    orbit.rotation.z=s*t*1.95
   }
  }
  if(trail.visible)flash.material.opacity=1.19*smooth((age-1.43)/.48)*(1-smooth((age-1.91)/1.22))
  if(brooch.visible){
   const u=smooth((age-1.96)/.81)
   brooch.scale.set(u*(1+.12*sin(PI*u)),u,u)
   aura.material.opacity=.38+.12*beat+.12*night
  }
  if(!rays.visible)return
  const sparks=stage===1?22:76
  for(let i=0;i<sparks;i++){
   const a=i*2.39996,p=(i*.618034+t*.47)%1
   let scale
   if(stage===1||i<25){
    const r=.224+.172*p
    pose.position.copy(charm.position)
    pose.position.x+=r*cos(a+t*.73)
    pose.position.y+=(p-.5)*.854
    pose.position.z+=r*sin(a+t*.73)*.55
    scale=.019*sin(PI*p)*(1-fade)
   }else if(age<1.65){
    bedPath.getPoint(p,pose.position)
    pose.position.x+=.139*sin(7*p+a)
    pose.position.y+=.102*cos(3*p+a)
    pose.position.z+=.13*sin(a)
    scale=.012*sin(PI*p)*smooth((p-flight)*7)
   }else{
    const k=clamp((age-1.65)/(1.29+(i%9)*.12)),r=1-(1-k)**3
    pose.position.set(end.x+1.18*r*sin(a),end.y+r*(.5+(i%7)*.19)-1.298*k*k,end.z+.78*r*cos(a))
    scale=.032*sin(PI*k)
   }
   pose.rotation.set(.37*sin(a+t),t+a,.23*cos(t+a))
   pose.scale.set(scale*.52,scale*1.76,scale*.48)
   pose.updateMatrix()
   rays.setMatrixAt(i,pose.matrix)
  }
  rays.count=sparks
  rays.instanceMatrix.needsUpdate=true
 }
}
