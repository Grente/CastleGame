import * as T from 'three'
import {doorway} from './interior.js'

// Separate local space for the wheelhouse. All five elevations have real
// openings, so the outdoor pass is visible between the timber and brass.
export function bridge(root){
 const {PI,cos,sin,hypot}=Math,tau=2*PI,V=(...args)=>new T.Vector3(...args),up=V(0,1,0)
 let seed=47380
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const pick=a=>a[Math.floor(rnd()*a.length)]
 function texture(w,h,draw){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h
  draw(cv.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;return tex
 }
 const grain=texture(512,256,(c,w,h)=>{
  c.fillStyle='#fff5e5';c.fillRect(0,0,w,h)
  for(let i=0;i<1620;i++){
   c.strokeStyle=rnd()>.44?'#3207091b':'#fffcdf46';c.lineWidth=.2+1.8*rnd()**3
   const x=rnd()*(w+240)-240,y=rnd()*h,len=rnd()*296
   c.beginPath()
   for(let j=0;j<len;j+=6)c.lineTo(x+j,y+2.4*cos(j*.056+y)+.6*rnd()+3.1*sin(x*.02+y*.2+j*.027))
   c.stroke()
  }
 })
 const fade=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'white');g.addColorStop(.4,'#ffffff89');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const phong=(map=null,specular=0x281c12,shininess=15)=>new T.MeshPhongMaterial({map,specular,shininess,vertexColors:true,side:T.DoubleSide})
 const plain=options=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...options})
 const wood=phong(grain,0x1a0e07,6),metal=phong(null,0x835532,36),paint=phong(),lit=plain({})
 const ambientShade=plain({map:fade,depthWrite:false,transparent:true,opacity:.72})
 const glow=plain({map:fade,depthWrite:false,transparent:true,opacity:.38,blending:T.AdditiveBlending})
 const post=0x522c22,mahogany=0x874332,oak=0xb97043,ink=0x251b21,teal=0x276065,deep=0x153b42,
       bronze=0x98552d,brass=0xd18a43,honey=0xffc869,cream=0xffe3ac,red=0xaf3220,white=0xffffff
 // Static details are baked into a handful of meshes, one per finish.
 const batches=new Map(),frame=new T.Matrix4(),pos=V(),normal=V()
 function orient(x=0,z=0,yaw=0){frame.makeRotationY(yaw);frame.setPosition(x,0,z)}
 function place(geo,mat,col,x,y,z,rot=[],u=1,v=1){
  const q=rot.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...rot))
  const model=new T.Matrix4().makeRotationFromQuaternion(q).setPosition(x,y,z).premultiply(frame)
  let b=batches.get(mat)
  if(!b){b={p:[],n:[],c:[],uv:[],ix:[]};batches.set(mat,b)}
  const index=b.p.length/3,a=geo.attributes,color=new T.Color(col),jitter=mat===wood?rnd():0
  for(let i=0;i<a.position.count;i++){
   pos.fromBufferAttribute(a.position,i).applyMatrix4(model)
   normal.fromBufferAttribute(a.normal,i).transformDirection(model)
   const occlusion=mat.isMeshPhongMaterial?(1-.24*Math.max(0,-normal.y))*(.74+.26*Math.min(1,Math.abs(pos.y)*4)):1
   b.p.push(pos.x,pos.y,pos.z);b.n.push(normal.x,normal.y,normal.z)
   b.c.push(color.r*occlusion,color.g*occlusion,color.b*occlusion)
   b.uv.push(a.uv.getX(i)*u+jitter,a.uv.getY(i)*v+jitter)
  }
  if(geo.index)for(const i of geo.index.array)b.ix.push(index+i)
  else for(let i=0;i<a.position.count;i++)b.ix.push(index+i)
 }
 const box=(x,y,z,w,h,d,c,m=wood,rot=[])=>place(new T.BoxGeometry(w,h,d),m,c,x,y,z,rot,.3+w*.38,.28+h*.71)
 const ball=(x,y,z,r,c,m=metal,sy=1,sz=1)=>place(new T.SphereGeometry(r,8,6).scale(1,sy,sz),m,c,x,y,z)
 const ring=(x,y,z,r,s,c,m=metal,rot=[])=>place(new T.TorusGeometry(r,s,6,32),m,c,x,y,z,rot)
 function rod(p,q,r,c,m=metal,end=r,n=12){
  const a=V(...p),d=V(...q).sub(a),center=a.clone().addScaledVector(d,.5)
  place(new T.CylinderGeometry(end,r,d.length(),n),m,c,center.x,center.y,center.z,new T.Quaternion().setFromUnitVectors(up,d.normalize()))
 }
 function pipe(points,r,c=bronze){
  place(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p))),24,r,8),metal,c,0,0,0)
 }
 const sheet=(x,y,z,w,h,c,m,rot=[])=>place(new T.PlaneGeometry(w,h),m,c,x,y,z,rot)
 const shadow=(x,z,w,d)=>sheet(x,.013,z,w,d,0x210c15,ambientShade,[-PI/2])
 function lamp(x,y,z,s=1){
  const p=(h)=>[x,y+s*h,z]
  for(const side of [-1,1]){
   rod(p(side*.166),p(side*.203),.119*s,bronze,metal,.109*s)
   rod(p(side*.128),p(side*.16),.113*s,honey)
   rod(p(side*.20),p(side*.265),.106*s,deep,paint,.054*s)
   ball(...p(side*.274),.032*s,brass)
  }
  rod(p(-.13),p(.13),.09*s,0xffdf85,lit,.09*s,16)
  for(let j=0;j<6;j++){
   const X=x+.095*s*sin(j*tau/6),Z=z+.095*s*cos(j*tau/6)
   rod([X,y-.14*s,Z],[X,y+.14*s,Z],.007*s,bronze)
  }
  sheet(x,y,z+.109*s,.78*s,.86*s,0xffa041,glow)
 }
 // Quarter-round cheeks turn each opening back into the structural ribs.
 function elbow(x,y,sx,sy,r){
  const pts=[[0,0]]
  for(let i=0;i<=10;i++){
   const a=i*PI/20
   pts.push([r-r*sin(a),r-r*cos(a)])
  }
  const path=new T.Shape(pts.map(([u,v])=>new T.Vector2(sx*u,sy*v)))
  place(new T.ExtrudeGeometry(path,{depth:.085,bevelEnabled:false}),paint,teal,x,y,-.043)
  const arc=pts.slice(1).map(([u,v])=>[x+sx*u,y+sy*v,.054])
  pipe(arc,.016,honey)
  for(const [u,v] of [[.18,.18],[.48,.08],[.08,.48]])ball(x+sx*u*r,y+sy*v*r,.059,.017,brass)
 }
 function windowBay(ax,az,bx,bz,main=false){
  const w=hypot(bx-ax,bz-az),edge=w*.5
  orient((ax+bx)/2,(az+bz)/2,-Math.atan2(bz-az,bx-ax))
  box(0,.403,-.068,w+.055,.94,.14,deep,paint)
  box(0,3.49,-.06,w+.06,.49,.14,post)
  box(0,.43,.011,w-.065,.65,.043,teal,paint)
  const panels=Math.max(2,Math.round(w/.56))
  for(let j=0;j<panels;j++){
   const x=((j+.5)/panels-.5)*w
   box(x,.438,.047,w/panels-.055,.575,.047,deep,paint)
   box(x,.435,.077,w/panels-.099,.524,.019,teal,paint)
   for(let y of [.206,.665])ball(x,y,.095,.016,brass)
  }
  for(const [y,h,d,c,m] of [[.08,.167,.21,post,wood],[.161,.024,.22,brass,metal],[.788,.061,.16,bronze,metal],[.861,.115,.26,oak,wood],[.921,.032,.213,honey,metal],[3.25,.053,.204,brass,metal],[3.329,.106,.231,mahogany,wood],[3.418,.027,.24,honey,metal],[3.547,.15,.19,deep,paint]]){
   box(0,y,.029,w+.058,h,d,c,m)
  }
  for(const sign of [-1,1]){
   const x=sign*(edge-.033)
   box(x,2.09,-.027,.085,2.42,.155,deep,paint)
   box(x-sign*.042,2.09,.066,.026,2.364,.042,brass,metal)
   for(let k=0;k<8;k++)ball(x,1.06+.285*k,.058,.014,honey)
   elbow(sign*(edge-.063),3.24,-sign,-1,main?.48:.315)
   elbow(sign*(edge-.063),.925,-sign,1,.19)
  }
  for(let z of [.176,.135])rod([-edge,.812,z],[edge,.812,z],.018,brass)
  rod([-edge,3.517,.15],[edge,3.517,.15],.043,bronze)
  for(let x=-edge+.21;x<edge;x+=.445){
   rod([x-.021,3.517,.15],[x+.021,3.517,.15],.057,honey)
   ball(x,.865,.165,.015,brass)
  }
 }
 // The broad central windshield has no vertical divider.
 const coast=[[-3.45,2.26],[-3.45,.53],[-3.45,-1.12],[-1.8,-2.25],[1.8,-2.25],[3.45,-1.12],[3.45,.53],[3.45,2.26]]
 for(let i=1;i<coast.length;i++)windowBay(...coast[i-1],...coast[i],i===4)
 orient()
 for(const [x,z] of coast){
  const f=Math.abs(x)<2,s=Math.sign(x)
  rod([x,0,z],[x,3.63,z],f?.086:.101,deep,paint)
  for(const y of [.104,.85,1.04,2.97,3.295,3.58]){
   rod([x,y-.052,z],[x,y+.052,z],.118,bronze)
   for(let v of [-.04,.04])rod([x,y+v-.009,z],[x,y+v+.009,z],.128,honey)
  }
  const X=x-s*(f?.034:.087),Z=z+(f?.087:.016)
  rod([X,.96,Z],[X,3.24,Z],.033,bronze)
  for(let y of [1.17,2.14,2.86])rod([X,y-.018,Z],[X,y+.018,Z],.046,brass)
  if(f){
   rod([x,2.84,z],[x+s*.12,2.84,z+.22],.036,bronze)
   rod([x+s*.12,2.84,z+.22],[x+s*.12,2.716,z+.22],.022,brass)
   lamp(x+s*.12,2.515,z+.22,.79)
  }
 }


 // Honey-coloured boards with staggered joints and a compass inlaid in the deck.
 for(let i=0;i<24;i++){
  const z=-2.125+i*.26,w=6.96-2*Math.max(0,-1.05-z)*1.46
  const left=-w/2,cut=-.97+1.82*rnd()
  for(let [a,b] of [[left,cut],[cut,-left]]){
   box((a+b)/2,-.061,z,b-a-.012,.122,.255,pick([oak,0xb9764a,0xa36343,0xa9653b]))
   for(let x of [a+.069,b-.069])ball(x,.002,z,.014,bronze,metal,.27)
  }
  box(0,3.72,z,w+.11,.14,.254,pick([mahogany,post,0x6f3930]))
 }
 box(0,-.15,.95,7,.099,6.42,ink)
 box(0,3.85,.95,7,.16,6.42,ink)
 for(const z of [-1.11,.53,2.26,3.76]){
  box(0,3.61,z,6.84,.18,.194,post)
  box(0,3.519,z,6.85,.022,.133,bronze,metal)
  for(const s of [-1,1]){
   rod([s*3.38,2.93,z],[s*2.66,3.63,z],.088,mahogany,wood,.105,6)
   const x=s*2.45
   rod([x,3.354,z-.096],[x,3.354,z+.096],.092,brass)
   box(x,3.431,z,.109,.17,.105,bronze,metal)
  }
 }
 for(let x of [-2.45,2.45])rod([x,3.354,-1.74],[x,3.354,3.94],.069,bronze)
 for(const [r,col] of [[.966,post],[.926,honey],[.76,brass],[.28,bronze]]){
  ring(0,.004,1.565,r,.014,col,metal,[PI/2,0,0])
 }
 for(let j=0;j<32;j++){
  const a=j*tau/32
  box(.842*sin(a),.007,1.565+.842*cos(a),.016,.011,j%2?.054:.113,honey,metal,[0,a,0])
  if(j%4===0){
   const d=j%8?.495:.718
   for(let s of [-1,1]){
    const path=new T.Shape([new T.Vector2(0,0),new T.Vector2(.09*s,.183),new T.Vector2(0,d)])
    place(new T.ShapeGeometry(path),metal,s<0?brass:deep,0,.012,1.565,[PI/2,0,-a])
   }
  }
 }
 shadow(0,-1.1,5.81,3.13)
 shadow(0,3.838,3.73,1.48)
 for(const s of [-1,1]){
  orient()
  shadow(s*3.22,1.34,1.42,6)
  orient(3.45*s,3.05,-s*PI/2)
  box(0,1.8,-.073,1.736,3.75,.16,teal,paint)
  for(let i=-3;i<=3;i++)box(.222*i,1.8,.012,.213,3.65,.028,mahogany)
  for(let y of [.15,1.06,2.91,3.48])box(0,y,.074,1.66,.124,.131,post)
  for(let x of [-.51,.51]){
   rod([x,.02,.118],[x,3.61,.118],.064,bronze)
   for(let y of [.46,1.22,2.65,3.04])rod([x,y-.039,.118],[x,y+.039,.118],.089,brass)
  }
  box(0,1.88,.091,.4,.82,.115,deep,paint)
  lamp(0,1.893,.24,1.3)
 }
 const chart=phong(texture(768,448,(g,w,h)=>{
  g.fillStyle='#ffdfa2';g.fillRect(0,0,w,h)
  g.strokeStyle='#8e543c';g.lineWidth=3;g.strokeRect(12,12,w-24,h-24)
  g.fillStyle='#79a39a';g.beginPath();g.moveTo(17,17)
  for(let j=0;j<=65;j++)g.lineTo(17+j*11.29,175+77*sin(j*.17)+32*cos(j*.57)+rnd()*31)
  g.lineTo(w-17,17);g.closePath();g.fill();g.stroke()
  g.lineWidth=.85;g.strokeStyle='#7041277a'
  for(let i=0;i<13;i++){
   g.beginPath();g.moveTo(24,29+32*i);g.lineTo(742,29+32*i);g.stroke()
   g.beginPath();g.moveTo(87+49*i,20);g.lineTo(87+49*i,421);g.stroke()
  }
  g.strokeStyle='#9c3225';g.lineWidth=5;g.setLineDash([9,10])
  g.beginPath();g.moveTo(51,275);g.bezierCurveTo(156,114,478,436,708,222);g.stroke()
  g.setLineDash([]);g.lineWidth=2;g.translate(589,112)
  for(let j=0;j<16;j++){
   g.rotate(PI/8);g.beginPath();g.moveTo(-8,-8);g.lineTo(0,-(j%2?50:78));g.lineTo(8,-8)
   g.fillStyle=j%2?'#ffdda6':'#78452a';g.fill();g.stroke()
  }
  g.beginPath();g.arc(0,0,64,0,tau);g.stroke()
 }))
 orient(0,3.90,PI)
 for(const s of [-1,1]){
  const x=s*2.055
  box(x,1.87,-.087,2.77,3.823,.18,deep,paint)
  for(let i=-5;i<=5;i++)box(x+i*.23,1.76,.02,.218,3.6,.041,teal,paint)
  for(let h of [.131,.86,2.995,3.51])box(x,h,.077,2.737,.144,.187,mahogany)
  for(let u of [-1.181,1.181])box(x+u,1.83,.073,.099,3.74,.173,post)
  if(s===1){
   box(x,1.989,.085,2.109,1.329,.105,post)
   box(x,1.989,.15,2.037,1.247,.035,brass,metal)
   sheet(x,1.989,.174,1.948,1.155,white,chart)
   for(let j=-3;j<=3;j++)rod([x+j*.26,.922,.199],[x+j*.26+.136,1.143,.16],.068,cream,paint)
   box(x,.901,.19,2.23,.076,.413,oak)
  }else{
   for(let j=0;j<3;j++){
    const y=1.082+j*.573
    box(x,y,.152,2.148,.065,.41,oak)
    box(x,y,.358,2.16,.026,.023,brass,metal)
    for(let i=-7;i<=7;i++){
     const u=x+.13*i,h=.251+.199*rnd()
     box(u,y+h/2+.036,.174,.123,h,.214,pick([red,0x274258,0x686439,0x823830,0xde9d51,0x284441]),paint)
     for(let v of [.081,h-.021])box(u,y+v,.286,.112,.016,.013,honey,metal)
    }
    rod([x-1.05,y+.141,.324],[x+1.05,y+.141,.324],.014,brass)
   }
  }
 }
 box(0,3.045,-.078,1.51,1.382,.185,deep,paint)
 // Match the brass and enamel inlay on the other side of the door.
 for(const s of [-1,1]){
  box(.326*s,2.788,.041,.36,.026,.054,brass,metal)
  box(.565*s,2.788,.045,.067,.067,.062,honey,metal,[0,0,PI/4])
 }
 box(0,2.788,.046,.213,.213,.067,brass,metal,[0,0,PI/4])
 box(0,2.788,.091,.161,.161,.039,deep,paint,[0,0,PI/4])
 ball(0,2.788,.113,.054,0x58bbba,metal,1,.45)
 const door=doorway(root,0,3.90,true)
 for(const [m,b] of batches){
  const geo=new T.BufferGeometry()
  for(const [name,array,size] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]]){
   geo.setAttribute(name,new T.Float32BufferAttribute(array,size))
  }
  geo.setIndex(b.ix)
  const shell=new T.Mesh(geo,m)
  shell.renderOrder=m===glow?3:m===ambientShade?1:0
  root.add(shell)
 }
 const skylight=new T.HemisphereLight(0xffefd7,0xc68975,1.43)
 const sun=new T.DirectionalLight(0xffe6b2,1.54)
 sun.position.set(-3.2,4.9,2.05)
 const desk=new T.PointLight(0xffbf7c,3.9,5.9,1.55)
 desk.position.set(.54,2.77,.58)
 const aft=new T.PointLight(0xffc786,4.6,6.2,1.63)
 aft.position.set(-.29,2.59,1.985)
 root.add(sun,skylight,desk,aft)
 const noon=new T.Color(0xffeac6),copper=new T.Color(0xffb673),blue=new T.Color(0xadcfff)
 function update(t,night=0,dusk=0,doorOpen=0){
  door(doorOpen)
  sun.color.copy(noon).lerp(copper,dusk).lerp(blue,night)
  skylight.color.copy(sun.color)
  sun.intensity=1.48-night*1.1-dusk*.39
  skylight.intensity=1.45-night*.72
  glow.opacity=.39+.29*night+.12*dusk+.021*sin(t*4.42)
  desk.intensity=3.08+night*2.21
  aft.intensity=4.42+night*1.09
 }
 update(0)
 return {update}
}

