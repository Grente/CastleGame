import * as T from 'three'
import {hgt} from '../world/land.js'
import {scarecrow} from '../world/regions.js'

const {PI,cos,sin,abs,max,min,sqrt,pow}=Math, tau=2*PI
const v3=(...v)=>new T.Vector3(...v)
const mix=(a,b,u)=>a+(b-a)*u
function group(parent,x=0,y=0,z=0){
 const g=new T.Group()
 parent.add(g);g.position.set(x,y,z)
 return g
}
function texture(w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 draw(canvas.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

// Cylindrical UVs put the seam behind the head. Paint the smile around the
// curved surface, including the divisions between the four enamel teeth.
function turnipFace(){
 return texture(1536,448,(ctx,w,h)=>{
  const ivory=ctx.createLinearGradient(0,0,0,h)
  ivory.addColorStop(0,'#eae1ce');ivory.addColorStop(.28,'#fffef3')
  ivory.addColorStop(.68,'#fffef3');ivory.addColorStop(1,'#e1d6c6')
  ctx.fillStyle=ivory;ctx.fillRect(0,0,w,h)
  ctx.translate(w/2,h*18/36);ctx.scale(w/(tau*20),-h/36)
  ctx.fillStyle=ctx.strokeStyle='#161621'
  for(const sign of [-1,1]){
   ctx.beginPath();ctx.ellipse(12.45*sign,4.65,1.7,1.91,0,0,tau);ctx.fill()
  }
  ctx.fillStyle='#fcfeff';ctx.lineWidth=1.68
  ctx.beginPath();ctx.moveTo(-21.6,-5.1)
  ctx.bezierCurveTo(-18.9,-2.25,18,-2.1,21.6,-5.1)
  ctx.bezierCurveTo(19.9,-9.85,11,-13.18,.2,-13.3)
  ctx.bezierCurveTo(-10.8,-13.35,-20,-9.69,-21.6,-5.1);ctx.closePath()
  ctx.fill();ctx.stroke();ctx.clip();ctx.lineWidth=1.49
  for(let i of [-1,0,1]){
   ctx.beginPath();ctx.moveTo(10.4*i,-2);ctx.lineTo(12.2*i,-15);ctx.stroke()
  }
 })
}

// Closed horizontal rings, ordered from the hem up. Extra parameters allow
// a turned brim, folds, and the tapered lower half of the porcelain face.
function rings(rows,n=40,deform=null){
 const xyz=[],uv=[],index=[],first=rows[0][0],span=rows.at(-1)[0]-first
 for(let j=0;j<rows.length;j++){
  const [y,rx,rz=rx,z=0,x=0]=rows[j]
  for(let i=0;i<=n;i++){
   const a=(i/n-.5)*tau
   let p=[x+rx*sin(a),y,z+rz*cos(a)]
   if(deform)p=deform(p,a,j)
   xyz.push(...p);uv.push(i/n,span?(y-first)/span:j/(rows.length-1))
   if(i<n&&j){
    const k=(j-1)*(n+1)+i
    index.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index);g.computeVertexNormals()
 const normal=g.attributes.normal
 for(let k=0;k<normal.count;k+=n+1){
  const a=v3().fromBufferAttribute(normal,k).add(v3().fromBufferAttribute(normal,k+n)).normalize()
  for(let i of [k,k+n])normal.setXYZ(i,a.x,a.y,a.z)
 }
 return g
}

export function dandy(root){
 // Use garment pattern units here: the shoulder line is y=0.
 const {x,z}=scarecrow
 const post=group(root,x,hgt(x,z)-.08,z),unit=.01055
 post.name='草坡稻草人';post.rotation.y=-.52;post.scale.setScalar(unit)
 const pivot=group(post,0,183,0),coat=group(pivot,0,58,0)
 const head=group(coat,.8,51,2.4),hat=group(head,.5,11,0)
 const ink=0x141422,black=0x25232c,wool=0x40414d,fold=0x292936
 const edge=0x535563,blue=0x73b5ed,pink=0xffc4b4,glove=0xfffbee
 const materials=new Map(),outlines=new Map(),lit=[]
 let seed=5963
 const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const tweed=texture(384,384,(ctx,w,h)=>{
  ctx.fillStyle='#fdfdfd';ctx.fillRect(0,0,w,h)
  for(let i=0;i<w;i+=3){
   ctx.fillStyle='rgba(38,33,44,'+(.025+rng()*.074)+')'
   ctx.fillRect(i,0,1,h);ctx.fillRect(0,i,w,1)
  }
  for(let i=0;i<2800;i++){
   ctx.fillStyle='rgba(56,45,58,'+rng()*.17+')'
   ctx.fillRect(rng()*w,rng()*h,2+rng()*7,1)
  }
 })
 tweed.wrapS=tweed.wrapT=T.RepeatWrapping
 function mat(color,map=null){
  if(color?.isMaterial)return color
  if(!map&&[black,wool,fold,edge,blue,0x65699b,0x878fbd].includes(color))map=tweed
  const key=color+'-'+(map?.id||0)
  if(!materials.has(key)){
   const m=new T.MeshStandardMaterial({color,map,roughness:.89,emissive:color,emissiveIntensity:.16,emissiveMap:map})
   materials.set(key,m);lit.push(m)
  }
  return materials.get(key)
 }
 function rim(thickness){
  if(!outlines.has(thickness)){
   const m=new T.MeshBasicMaterial({color:ink,side:T.BackSide})
   m.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','vec3 transformed = position + normal * '+thickness.toFixed(3)+';')
   }
   m.customProgramCacheKey=()=>'suit-rim'+thickness
   outlines.set(thickness,m)
  }
  return outlines.get(thickness)
 }
 function mesh(parent,geo,col,thickness=0){
  const o=new T.Mesh(geo,mat(col))
  parent.add(o);o.castShadow=true
  if(thickness)o.add(new T.Mesh(geo,rim(thickness)))
  return o
 }
 function bead(o,col,x,y,z,w,h=w,d=w){
  const b=mesh(o,new T.SphereGeometry(1,16,10).scale(w,h,d),col)
  b.position.set(x,y,z);return b
 }
 function line(o,col,pts,r,n=16){
  const path=new T.CatmullRomCurve3(pts.map(p=>v3(...p)))
  return mesh(o,new T.TubeGeometry(path,n,r,7,false),col)
 }
 function stem(o,col,a,b,r,R=r,outline=0){
  const v=v3(...a),delta=v3(...b).sub(v)
  const obj=mesh(o,new T.CylinderGeometry(R,r,delta.length(),16),col,outline)
  obj.position.copy(v).addScaledVector(delta,.5)
  obj.quaternion.setFromUnitVectors(v3(0,1,0),delta.normalize())
  return obj
 }
 // Cut and bevel separate pieces for the lapels, silk knot and folded collar.
 function panel(o,color,points,z,depth=.8,round=.45,outline=.4){
  const shape=new T.Shape(points.map(p=>new T.Vector2(...p)))
  shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:3,bevelThickness:round,bevelSize:round,curveSegments:8})
  const obj=mesh(o,geo,color,outline);obj.position.z=z;return obj
 }

 // A split chestnut stake and a real spiral of lashings, visible below the tails.
 stem(post,0x815335,[-4,-12,0],[0,207,0],5.1,4.1,.43)
 for(let i=0;i<12;i++){
  const a=i*tau/12,points=[]
  for(let j=0;j<=7;j++){
   const r=5.16-j*.12,phi=a+sin(j*1.6+i)*.046
   points.push([-3.75+j*.49+r*sin(phi),j*27,r*cos(phi)])
  }
  line(post,i%3?0x68422e:0xa9774c,points,.12,22)
 }
 for(const [start,count] of [[101,5],[171,6]]){
  const loop=[]
  for(let i=0;i<=count*18;i++){
   const a=i*tau/18,y=start+i*.076
   loop.push([-3.8+y*.018+5.04*sin(a),y,5.04*cos(a)])
  }
  line(post,0xbd8853,loop,.78,count*15)
 }
 stem(coat,0x9b6943,[0,3,1],[.8,42,2],2.42,1.84,.6)
 line(coat,0xd6a472,[[.8,8,3.27],[1,24,3.62],[1.5,38,3.75]],.31)

 // Smooth face with pin eyes. Place the pipe against the actual corner of
 // the mouth so that it follows the nod of the head, including in profile.
 const face=mat(0xffffff,turnipFace())
 mesh(head,rings([[-18,.1],[-17.5,5],[-16,9.9],[-13,14.15],[-9.5,17.54],[-5,19.65],[0,20.1],[5,19.96],[9.33,18.27],[11.6,14.32],[14.6,11],[17.6,7.5],[18,.1]],64),face,.83)
 const bowl=group(head,47.4,-9.2,15.2)
 bowl.rotation.z=-.24
 line(head,0x271e27,[[16.65,-5.28,9.75],[22,-6.2,11.45],[33,-7.83,13.6],[47.9,-10,15.2]],1.04)
 stem(head,0x8c5737,[42.1,-9.12,14.72],[46.5,-9.81,15.2],1.21,1.42)
 mesh(bowl,rings([[-6.4,.2],[-6.3,2.2],[-5.9,2.78],[4.3,3.43],[5.6,3.46],[5.9,2.71],[5.68,2.25],[2.5,1.9],[2.3,0]],28),0xaf6641,.59)
 stem(bowl,0x301e25,[0,3.77,0],[0,4.13,0],2.35)
 stem(bowl,0x723e2e,[0,4.25,0],[0,5.28,0],3.52)
 
 // Slightly rolled brim, flared silk crown and a muted mulberry hatband.
 hat.rotation.z=-.082
 mesh(hat,rings([[-1.42,.1],[-1.4,17,16],[-1.12,35,31],[-.72,37.25,32.5],[.36,37.6,32.8],[1,36.1,31.8],[1.32,15.3,14.8],[1.2,0]],64,([x,y,z],a)=>[x,y+.00197*x*x+.011*z,z]),0x181721,.68)
 mesh(hat,rings([[.38,15.91,15.44],[3,15.72,15.5],[12,15.8,15.8],[27.4,17.2,16.5],[35,18.06,17.34],[36.34,17.8,17.1],[36.9,16.78,16.15],[37,0]],56),0x39353d,.72)
 mesh(hat,rings([[1.12,15.82,15.36],[1.39,16.28,15.89],[7.94,16.13,15.97],[8.4,15.65,15.64]],48),0x99676f,.52)
 line(hat,0x5e5256,[[-10.4,9,11.94],[-11,24,12.35],[-11.42,35,13.34]],.26)
 line(hat,0x27232b,[[11.7,9,10.68],[12.2,24,11.47],[13.16,35,11.77]],.33)


 // Narrow-waisted frock coat. A curved bib sits on the chest rather than
 // floating above the shoulders. The two blue jacket fronts share a seam.
 const cut=[[-62,22.46,16.05],[-58,20.55,15.55],[-53,20.52,15.47],[-47,22.84,16.2],[-37,27.54,18.1],[-22,31.43,19.87],[-8,32.08,20.52],[4,33.4,19.93],[10,31.35,18.61],[13.2,23.15,16.8],[14,11,13.7],[14,0,0]]
 mesh(coat,rings(cut,52),wool,.84)
 function surface(x,y){
  let first=1
  while(first<cut.length-1&&y>cut[first][0])first++
  const p=cut[first-1],q=cut[first],f=min(1,max(0,(y-p[0])/(q[0]-p[0]||1)))
  const rx=mix(p[1],q[1],f),rz=mix(p[2],q[2],f)
  return rz*sqrt(max(0,1-x*x/(rx*rx)))
 }
 function front(o,col,path,alt=0){
  const a=panel(o,col,path,0,1.2,.44,0)
  const geo=a.geometry,p=geo.attributes.position
  // Subdivide the broad faces to keep them in contact with the rounded chest.
  const xyz=[],v=v3(),u=v3(),w=v3()
  function tess(a,b,c,d){
   if(d===0){
    for(let point of [a,b,c])xyz.push(point.x,point.y,point.z+surface(point.x,point.y)+alt)
    return
   }
   const ab=a.clone().lerp(b,.5),bc=b.clone().lerp(c,.5),ac=c.clone().lerp(a,.5)
   tess(a,ab,ac,d-1);tess(ab,b,bc,d-1);tess(ac,bc,c,d-1);tess(ab,bc,ac,d-1)
  }
  for(let j=0;j<p.count;j+=3){
   v.fromBufferAttribute(p,j);u.fromBufferAttribute(p,j+1);w.fromBufferAttribute(p,j+2)
   tess(v,u,w,abs((u.x-v.x)*(w.y-v.y)-(w.x-v.x)*(u.y-v.y))>48?3:0)
  }
  const shaped=new T.BufferGeometry()
  shaped.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  const tex=[]
  for(let j=0;j<xyz.length;j+=3)tex.push(xyz[j]/39,xyz[j+1]/47)
  shaped.setAttribute('uv',new T.Float32BufferAttribute(tex,2));shaped.computeVertexNormals()
  a.geometry=shaped;geo.dispose()
  const border=path.map(([x,y])=>[x,y,surface(x,y)+alt+1.37])
  border.push(border[0])
  for(let j=1;j<border.length;j++){
   const [x,y]=border[j-1],[X,Y]=border[j]
   line(o,ink,[border[j-1],...([.25,.5,.75].map(t=>{
    const i=mix(x,X,t),k=mix(y,Y,t);return [i,k,surface(i,k)+alt+1.44]
   })),border[j]],.54,8)
  }
 }
 front(coat,blue,[[0,-35.75],[-17.73,-13.12],[-17.84,8],[0,12],[17.84,8],[17.73,-13.12]],.04)
 front(coat,pink,[[0,-13.5],[-9.32,-3],[-9.4,9.15],[0,5],[9.4,9.15],[9.32,-3]],1.28)
 for(let y of [-18.3,-25.4,-31.6])bead(coat,0x263856,.6,y,surface(.6,y)+2,1.04,1.26,.57)
 line(coat,ink,[[2,-36,19.73],[-5,-39.4,18.98],[-7.4,-49,16.1]],.59)
 bead(coat,ink,1,-44,17.54,2.97,2.83,1.24)
 bead(coat,0x504c55,1,-43.86,18.19,2,1.95,1)
 for(let side of [-1,1]){
  const part=group(coat)
  part.scale.x=side
  front(part,edge,[[2.34,-34.88],[14.55,-11.37],[16.59,10.66],[21.47,12.41],[28.68,-9.47],[21.38,-8.57],[26.27,-17.79],[14.48,-26.22]],1.42)
  const collar=panel(part,pink,[[.43,5.3],[7.12,17.89],[12.21,14.65],[6,-1.87]],14.8,1.56,.64,.54)
  collar.rotation.x=.20;collar.rotation.y=.215
  const tie=group(part,1.71,1.9,24.72)
  tie.rotation.y=.321;tie.rotation.z=side*.034
  panel(tie,0x65699b,[[.05,2.26],[7.6,6.51],[17.83,10.45],[20.48,10.11],[21.5,7.19],[21.66,-5.84],[20.47,-9.3],[17.31,-10.08],[11.41,-8.36],[.3,-3.13]],-1.41,2.96,1.02,.67)
  line(tie,0x4c4b78,[[1,1,2.6],[8.44,1.69,2.68],[12.87,3.02,2.57]],.59)
  line(tie,0x858ebb,[[1,-1,2.56],[6.72,-2.1,2.66],[10.15,-2.12,2.56]],.48)
 }
 panel(coat,0x858db6,[[-3.09,4.86],[2.69,4.97],[3.43,2.91],[2.57,-1.69],[-2.42,-1.88],[-3.26,.72]],24.62,2.29,.96,.65)

 // Each sleeve is a single rippled surface that turns back inside the cuff.
 // The glove fingers are separate tapered tubes with rounded ends.
 function finger(o,points,r){
  const path=new T.CatmullRomCurve3(points.map(p=>v3(...p)))
  const g=new T.TubeGeometry(path,14,1,9,false),p=g.attributes.position
  for(let j=0;j<=14;j++){
   const u=j/14,v=path.getPointAt(u),rad=r*(1-.52*u**.81)*sqrt(min(1,(1-u)*9))
   for(let i=0;i<=9;i++){
    const k=j*10+i,point=v3().fromBufferAttribute(p,k).sub(v).multiplyScalar(rad).add(v)
    p.setXYZ(k,point.x,point.y,point.z)
   }
  }
  g.computeVertexNormals();mesh(o,g,glove,.36)
 }
 for(let sign of [-1,1]){
  const part=group(coat);part.scale.x=sign
  const sleeve=group(part)
  sleeve.rotation.z=-PI/2
  const rows=[[17.1,2],[19,10],[23,14.5],[29,16.67],[34,16.4],[39,13.48],[41,11.4],[46,12.73],[53,11.43],[57,12.43],[63,11.63],[74,11.31],[83,10.4],[88,10.89],[95,10.23],[104,11.36],[111,11.27],[121,11.77],[130,13.69],[137.15,15.04],[137.37,13.42],[128.22,11.76],[122,8.61],[121,0]]
  const shape=rings(rows,48,([ly,x,z],a,j)=>{
   const f=.98+.057*sin(a*5+.037*x)+.034*sin(a*7-x*.093)+.026*cos(a*11+x*.174)
   const hem=j===19||j===20
   const notch=hem?1.39*sin(a*8)+1.64*sin(a*5+2)-6.84*max(0,cos(a-.04))**12-4*max(0,cos(a-2))**14:0
   const center=-3.71+4.27*((x-74)/70)**2+.8*sin(x*.102+sign)+sign*.82
   return [ly*f-center,x+notch+.15*ly*sin(x*.21),z*f]
  })
  mesh(sleeve,shape,wool,.71)
  for(const [x,y,dir] of [[38,-5,1],[43,-7,1],[49,-5,-1],[85,-8,1],[114,-9,-1]]){
   const d=x<60?1:.52
   line(part,fold,[[x,y-3,8.2],[x+3*dir*d,y,10.94],[x+8*dir*d,y+5,10.1]],.86*d)
  }
  stem(part,0x896040,[120,0,0],[146.5,3,0],3.62,2.69,.42)
  const hand=group(part,145.9,3,0)
  hand.rotation.z=sign>0?-.012:.063
  stem(hand,glove,[-1.35,0,0],[8,-.75,0],3.82,4.18,.43)
  stem(hand,glove,[-.9,0,0],[1.23,0,0],5.42,5.08,.44)
  const palm=mesh(hand,new T.SphereGeometry(1,24,16).scale(8.89,5.09,3.47),glove,.47)
  palm.position.set(11.6,-.11,.02)
  finger(hand,[[9.2,-2,1.13],[14.1,-5.02,1.4],[18.37,-10.93,1.7],[23.39,-13.51,2.07]],2.46)
  finger(hand,[[15.04,-2.6,.5],[21.78,-3.02,.8],[27.6,-4.32,1],[33.18,-3.7,.95]],2.02)
  finger(hand,[[15.44,-.16,0],[23.21,-.36,.15],[31.84,.87,.29],[37.05,2.83,.66]],2.07)
  finger(hand,[[14.7,1.46,-.15],[23.38,3.62,-.24],[32.87,8,.17],[37.44,8.61,.51]],2.04)
  finger(hand,[[13.97,2.81,.03],[20.1,7.65,-.16],[25.42,14.19,.58],[29.23,16.58,.79]],1.95)
 }


 // A cutaway coat with two long points. Attach the waist ring to the same
 // pivot as the jacket and travel the gust down each side with a phase lag.
 const tails=[]
 for(const side of [-1,1]){
  const n=32,m=24,g=new T.PlaneGeometry(1,1,n,m),pos=g.attributes.position
  const fabric=mat(wool).clone()
  fabric.side=T.DoubleSide;lit.push(fabric)
  const tail=mesh(coat,g,fabric)
  tail.frustumCulled=false
  const hem=mat(0x20202d).clone();hem.side=T.DoubleSide;lit.push(hem)
  const border=new T.PlaneGeometry(1,1,n,1),trim=mesh(coat,border,hem)
  trim.frustumCulled=false
  const seam=new T.PlaneGeometry(1,1,1,m),binding=mesh(coat,seam,hem)
  binding.frustumCulled=false
  const bp=border.attributes.position,sp=seam.attributes.position
  const lines=Array.from({length:n+1},(_,i)=>{
   const a=i*PI/n
   const len=20+42*(1-cos(a))*.5+40*max(0,sin(a*1.12))**4+3.6*sin(a*7)**2
   return {a,len,sa:sin(a),ca:cos(a)}
  })
  tails.push((t,gust)=>{
   for(let j=0;j<=m;j++){
    const u=j/m,k=u*u
    for(let i=0;i<=n;i++){
     const {a,len,sa,ca}=lines[i],f=u*len/84
     const wave=sin(2.93*t-f*5.71+.5*side+.57*sa)
     const billow=f*(16+13.4*gust+wave*7.25)
     const width=20.7+(1-Math.exp(-4.2*f))*21+f*13.2+2.38*sin(7*a)*f
     const shift=side*(sa*width+f*(.76-ca)*4.47+u**3*7.75)
     const x=shift+billow*f*1.63
     const y=-57.6-u*len+f*f*(5.7+wave*5.65+10.6*gust)-4*k*sa
     const z=ca*(15.61+f*12.07)-f*f*(44+26*gust+side*7)+f*(8.19*sin(6*a+u*3-t*2.83)+8*wave)
     pos.setXYZ(j*(n+1)+i,x,y,z)
     if(j===m){
      bp.setXYZ(i,x,y+.26,z);bp.setXYZ(i+n+1,x,y-1.33,z-.21)
     }
     if(i===0){
      sp.setXYZ(j*2,x+side*.67,y,z+.34);sp.setXYZ(j*2+1,x-side*.73,y,z+.27)
     }
    }
   }
   for(const geo of [g,border,seam]){geo.attributes.position.needsUpdate=true;geo.computeVertexNormals()}
  })
 }
 let nod=0,last=0
 return (t,night=0,dusk=0,camera)=>{
  // A small downward nod keeps the face legible from the low path.
  const dx=camera.x-post.position.x,dz=camera.z-post.position.z,d=Math.hypot(dx,dz)
  const frontness=(dx*sin(post.rotation.y)+dz*cos(post.rotation.y))/max(.05,d)
  const angle=Math.atan2(post.position.y+292*unit-camera.y,d)
  const aim=min(.53,max(0,angle))*min(1,max(0,frontness*1.5))*min(1,max(0,(10-d)/4.5))
  nod+=(aim-nod)*(1-Math.exp(-6*(t-last)))
  last=t
  const gust=.5+.32*sin(t*1.6)+.18*sin(t*3.37+.55)
  pivot.rotation.z=.018*sin(t*1.64+.33)-.021*gust
  pivot.rotation.y=.051*sin(t*1.07)-.027
  head.rotation.z=-.028+.042*sin(1.56*t+1.17)
  head.rotation.y=.059*sin(1.05*t+.5)
  head.rotation.x=nod+.024*sin(1.73*t)
  hat.rotation.x=-.056+.021*sin(t*2.08+2.48)
  for(const m of lit)m.emissiveIntensity=(m===face ? .325 : .185)*(1-.805*night-.348*dusk)
  for(const tail of tails)tail(t,gust)
 }
}




