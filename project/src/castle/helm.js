import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const {PI,sin,cos,min,max}=Math, tau=2*PI, v=(...p)=>new T.Vector3(...p)

function texture(n,paint){
 const c=document.createElement('canvas')
 c.width=c.height=n
 paint(c.getContext('2d'),n)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}
function timber(c,n){
 let seed=1876
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 c.fillStyle='#eee5d9';c.fillRect(0,0,n,n)
 for(let j=0;j<710;j++){
  const y=rnd()*n,shift=rnd()*n
  c.lineWidth=.3+1.58*rnd()
  c.strokeStyle=['#4b211e23','#fff9dc88','#97553141','#311c181a'][j%4]
  c.beginPath()
  for(let i=0;i<=48;i++){
   const x=i*n/48
   c.lineTo(x,y+sin(x*.032+shift)*1.64+cos(y*.034+x*.051)*2.26+rnd()*.72)
  }
  c.stroke()
 }
}

// A fixed enamel dial, moving needle and a mechanical number window.
// Composite only when a reading changes, with independent refresh rates.
function instrument(i){
 const compass=i===1,speed=i===0
 const size=384,face=document.createElement('canvas')
 face.width=face.height=size
 const c=face.getContext('2d')
 const ink='#2d2630',red='#bd3226',paper='#ffedbd',teal='#145959'
 function dot(ctx,x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()
 }
 function arc(ctx,r,a,b,w,color){
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.arc(0,0,r,a-PI/2,b-PI/2);ctx.stroke()
 }
 function line(ctx,x,y,X,Y,w,color){
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()
 }
 function text(ctx,s,x,y,font,color){
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.font=font;ctx.fillText(s,x,y)
 }
 c.translate(size/2,size/2)
 const shade=c.createRadialGradient(-42,-68,4,0,0,192)
 if(compass){
  shade.addColorStop(0,'#285e5c');shade.addColorStop(.84,'#103737');shade.addColorStop(1,'#0d2227')
 }else{
  shade.addColorStop(0,'#fffbda');shade.addColorStop(.82,'#fce7b9');shade.addColorStop(1,'#c59556')
 }
 c.fillStyle=shade;c.fillRect(-192,-192,size,size)
 arc(c,174,0,tau,3,compass?'#e0af58':'#794524')
 if(compass){
  for(let j=0;j<72;j++){
   const a=j*tau/72,l=j%9===0?24:j%3===0?16:9
   line(c,sin(a)*165,-cos(a)*165,sin(a)*(165-l),-cos(a)*(165-l),j%9===0?6:3,paper)
  }
  arc(c,85,0,tau,2,'#c69c55')
  for(let j=0;j<8;j++){
   const n=j%2?70:109
   c.save();c.rotate(j*PI/4)
   for(let f of [-1,1]){
    c.beginPath();c.moveTo(0,0);c.lineTo(f*19,-34);c.lineTo(0,-n);c.closePath()
    c.fillStyle=f>0?'#947447':'#f2cc85';c.fill()
   }
   c.restore()
  }
  for(let j=0;j<4;j++)text(c,'NESW'[j],sin(j*PI/2)*127,-cos(j*PI/2)*127,'bold 39px Georgia',j?'#fff5d3':'#ff8751')
 }else{
  arc(c,155,-2.24,1.25,11,teal)
  arc(c,155,1.25,2.24,11,red)
  for(let j=0;j<=40;j++){
   const a=(j/20-1)*2.24,r=j%5?142:126
   line(c,sin(a)*165,-cos(a)*165,sin(a)*r,-cos(a)*r,j%5?3:6,j>=32?red:ink)
   if(j%5===0)text(c,String(speed?j:j/5),sin(a)*104,-cos(a)*104,'bold 30px Georgia',j>=32?red:ink)
  }
  text(c,speed?'航 速':'蒸 汽',0,-49,'bold 26px serif',teal)
  text(c,speed?'km/h':'bar',0,134,'bold 31px Georgia',ink)
 }
 const map=texture(size,()=>{})
 const material=new T.MeshBasicMaterial({map})
 const ctx=map.image.getContext('2d')
 ctx.translate(192,192)
 let prev='',last=-10
 return {material,read(t,value,night){
  material.color.setRGB(1,1-night*.23,1-night*.58)
  if(t-last<.075&&t>=last&&value!==0)return
  const label=compass?String(Math.round(value*360/tau+360)%360).padStart(3,'0')+'°':value.toFixed(1)
  if(label===prev)return
  last=t;prev=label
  const a=compass?value:(value/(speed?20:4)-1)*2.24
  ctx.drawImage(face,-192,-192)
  ctx.save();ctx.rotate(a)
  const r=compass?142:149
  ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(10,22);ctx.lineTo(0,compass?112:49);ctx.lineTo(-10,22);ctx.closePath()
  ctx.fillStyle=compass?'#ff623f':red;ctx.fill()
  ctx.strokeStyle=compass?'#ffe6b6':'#451f1c';ctx.lineWidth=2.5;ctx.stroke()
  if(compass)line(ctx,0,4,0,92,6,'#fff2ce')
  ctx.restore()
  dot(ctx,0,0,17,ink);dot(ctx,0,0,11,'#df9d44');dot(ctx,-3,-3,4,paper)
  const y=compass?72:77
  ctx.fillStyle='#996337';ctx.fillRect(-68,y-24,136,48)
  ctx.fillStyle='#172526';ctx.fillRect(-64,y-21,128,42)
  text(ctx,label,0,y+2,'bold 40px monospace','#ffdf8a')
  map.needsUpdate=true
 }}
}

// Bake stationary fittings by material and moving parts by their local pivots.
function batch(root){
 const bins=new Map()
 function add(geo,m,col,x,y,z,rot=null){
  if(rot)geo.applyQuaternion(rot.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...rot)))
  if(!bins.has(m))bins.set(m,{p:[],n:[],uv:[],colors:[],index:[]})
  const b=bins.get(m),base=b.p.length/3,color=new T.Color(col)
  const {position,normal,uv}=geo.attributes
  for(let k=0;k<position.count;k++){
   b.p.push(position.getX(k)+x,position.getY(k)+y,position.getZ(k)+z)
   b.n.push(normal.getX(k),normal.getY(k),normal.getZ(k))
   b.uv.push(uv.getX(k),uv.getY(k))
   b.colors.push(color.r,color.g,color.b)
  }
  if(geo.index)for(const i of geo.index.array)b.index.push(base+i)
  else for(let i=0;i<position.count;i++)b.index.push(base+i)
 }
 return {
  add,
  box:(m,c,x,y,z,w,h,d,r=0,rot)=>add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,c,x,y,z,rot),
  disc:(m,c,x,y,z,r,d,n=40)=>add(new T.CylinderGeometry(r,r,d,n).rotateX(PI/2),m,c,x,y,z),
  ring:(m,c,x,y,z,r,d,n=48)=>add(new T.TorusGeometry(r,d,8,n),m,c,x,y,z),
  bead:(m,c,x,y,z,r,h=r,d=r)=>add(new T.SphereGeometry(1,12,7).scale(r,h,d),m,c,x,y,z),
  bar:(m,c,a,b,r,R=r)=>{
   const A=v(...a),B=v(...b),dir=B.clone().sub(A),p=A.addScaledVector(dir,.5)
   add(new T.CylinderGeometry(R,r,dir.length(),12),m,c,p.x,p.y,p.z,new T.Quaternion().setFromUnitVectors(v(0,1,0),dir.normalize()))
  },
  pipe:(m,c,arr,r)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(arr.map(a=>v(...a))),20,r,8),m,c,0,0,0),
  finish(){
   for(const [material,b] of bins){
    const g=new T.BufferGeometry()
    for(const [k,list,n] of [['position',b.p,3],['normal',b.n,3],['color',b.colors,3],['uv',b.uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(list,n))
    g.setIndex(b.index)
    root.add(new T.Mesh(g,material))
   }
   bins.clear()
  }
 }
}

export function helm(root){
 const bronze=new T.MeshPhongMaterial({vertexColors:true,specular:0x9f7d4e,shininess:37})
 const wood=new T.MeshPhongMaterial({vertexColors:true,specular:0x502619,shininess:12,map:texture(384,timber)})
 const paint=new T.MeshPhongMaterial({vertexColors:true,specular:0x465459,shininess:18})
 const light=new T.MeshBasicMaterial({vertexColors:true})
 const black=0x211922,teak=0xb46536,honey=0xd48644,mahogany=0x683323,ink=0x12373d,sea=0x286668,gold=0xe6a243,edge=0xffda77,brass=0xa65a2c
 const body=new T.Group()
 body.name='驾驶台';root.add(body)
 const b=batch(body)
 // Cabinet and waxed, rounded walnut worktop.
 b.box(wood,mahogany,0,.48,-1.29,4.12,.96,1.13,.067)
 b.box(paint,ink,0,.112,-1.289,4.22,.185,1.21,.042)
 b.box(bronze,gold,0,.188,-1.289,4.23,.029,1.22,.008)
 b.box(paint,sea,0,.555,-.736,4.04,.688,.076,.021)
 for(let i=-2;i<=2;i++){
  const x=i*.776
  b.box(bronze,brass,x,.569,-.679,.753,.607,.063,.015)
  b.box(paint,ink,x,.569,-.651,.715,.568,.045,.012)
  b.box(paint,sea,x,.569,-.632,.676,.529,.043,.022)
  for(let j=0;j<5;j++)b.box(paint,ink,x,.459+j*.053,-.604,.45,.025,.033,.009)
  for(const side of [-1,1])b.bead(bronze,gold,x+.293*side,.773,-.607,.022)
 }
 b.box(wood,teak,0,.946,-1.327,4.25,.166,1.24,.055)
 b.box(bronze,gold,0,.913,-.704,4.166,.021,.023,.006)
 b.box(wood,mahogany,0,.873,-.724,4.055,.075,.046,.008)
 b.box(bronze,brass,0,1.04,-1.56,4.16,.051,.678,.014)
 b.box(paint,ink,0,1.142,-1.606,4.165,.196,.636,.041)
 b.box(paint,sea,0,1.212,-1.594,4.133,.108,.611,.022)
 b.box(bronze,gold,0,1.262,-1.58,4.104,.021,.604,.009)
 b.box(wood,mahogany,0,1.302,-1.707,4.068,.073,.377,.028)
 for(let j=-16;j<=16;j++){
  b.bead(bronze,gold,j*.123,1.139,-1.287,.014)
  if(j%2)b.bead(bronze,edge,j*.123,.936,-.706,.009)
 }
 // The three dials are canted towards the pilot's seat.
 const gauges=[0,1,2].map(instrument)
 for(let i=0;i<3;i++){
  const mid=i===1,x=(i-1)*.54,y=mid?1.48:1.375,z=mid?-1.308:-1.23
  const r=mid?.211:.224
  const pod=new T.Group()
  pod.name=['航速表','罗盘','蒸汽压力表'][i]
  pod.position.set(x,y,z);pod.rotation.order='YXZ'
  pod.rotation.y=(1-i)*.241;pod.rotation.x=mid?-.213:-.282
  body.add(pod)
  const d=batch(pod)
  d.disc(paint,ink,0,0,-.068,r+.026,.196,52)
  d.disc(bronze,brass,0,0,.022,r+.02,.056,60)
  d.disc(paint,black,0,0,.05,r,.018,60)
  d.ring(bronze,gold,0,0,.055,r+.003,.016,64)
  d.ring(bronze,edge,0,0,.066,r-.003,.005,56)
  d.ring(bronze,brass,0,0,.064,r-.024,.008,60)
  d.add(new T.CircleGeometry(r-.025,64),gauges[i].material,0xffffff,0,0,.062)
  for(let a=0;a<tau-.01;a+=PI/4){
   const X=sin(a)*(r+.003),Y=cos(a)*(r+.003)
   d.bead(bronze,brass,X,Y,.068,.011,.011,.008)
   d.box(paint,black,X,Y,.076,.012,.002,.001,0,[0,0,a-.35])
  }
  d.finish()
 }


 // Bent steam lines, enamel indicators, throttle quadrants and switches.
 for(const s of [-1,1]){
  for(let k=0;k<2;k++){
   const a=s*(.903+k*.155),c=s*(1.9-k*.155),y=1.49-k*.096,z=-1.744+k*.073
   b.pipe(bronze,k?brass:gold,[[a,1.31,z],[a,y-.041,z],[a+.063*s,y,z],[c-.063*s,y,z],[c,y-.041,z],[c,1.31,z]],.024)
   for(const x of [a,c])b.bar(bronze,edge,[x,1.323,z],[x,1.373,z],.043,.036)
  }
  for(let j=0;j<5;j++){
   const x=s*(.94+j*.211)
   b.disc(bronze,gold,x,1.205,-1.272,.063,.045,20)
   b.ring(paint,black,x,1.205,-1.248,.044,.01,20)
   b.bead(light,[0xffc766,0x65e3b7,0xf86c35,0xffce74,0x66bcb6][j],x,1.205,-1.242,.038,.038,.03)
   b.bead(light,0xfff4c2,x-.01,1.219,-1.215,.009)
  }
  const x=1.21*s
  b.box(bronze,brass,x,1.052,-.985,.343,.066,.438,.022)
  b.box(paint,ink,x,1.087,-.985,.318,.039,.409,.02)
  b.box(paint,black,x,1.11,-.985,.054,.011,.364,.005)
  for(let k=-4;k<=4;k++)b.box(bronze,edge,x-.091*s,1.11,-.985+k*.038,k%2?.039:.079,.007,.009)
  b.bar(bronze,gold,[x,1.11,-.995],[x,1.384,-.89],.031,.02)
  b.bead(bronze,brass,x,1.131,-.986,.055)
  b.bead(bronze,gold,x,1.351,-.904,.049,.024,.049)
  b.bead(paint,s>0?0xb12c23:sea,x,1.408,-.88,.071,.077,.071)
  b.bead(bronze,edge,x,1.476,-.88,.031,.009,.031)
  for(const X of [.71,1.704]){
   b.box(wood,mahogany,X*s,1.06,-1.009,.484,.071,.354,.017)
   b.box(bronze,brass,X*s,1.096,-1.009,.466,.038,.321,.014)
   b.box(paint,ink,X*s,1.116,-1.009,.444,.021,.301,.008)
   for(let j=-1;j<=1;j++){
    const u=(X+j*.133)*s,z=j===s?-1.051:-.939
    b.bar(bronze,gold,[u,1.115,-.995],[u,1.155,-.995],.049,.042)
    b.bar(bronze,edge,[u,1.146,-.995],[u,1.24,z],.016)
    b.bead(paint,j===s?0xbb3126:0xf7d797,u,1.241,z,.028,.035,.028)
   }
  }
 }
 b.disc(paint,ink,0,1.058,-1.014,.139,.598)
 b.disc(bronze,gold,0,1.058,-.78,.147,.027)
 b.disc(bronze,brass,0,1.058,-.739,.112,.102)
 b.finish()

 // Tilt the full shaft once. The wheel spins in its own local plane.
 const axle=new T.Group(),wheel=new T.Group()
 axle.position.set(0,1.06,-.66)
 axle.rotation.x=-.168
 body.add(axle);axle.add(wheel)
 wheel.name='木舵'
 const w=batch(wheel)
 w.ring(wood,teak,0,0,0,.313,.038,80)
 w.ring(wood,mahogany,0,0,.018,.313,.026,80)
 w.ring(wood,honey,0,0,.026,.313,.019,80)
 for(const r of [.289,.337])w.ring(bronze,gold,0,0,.029,r,.0065,80)
 w.ring(bronze,edge,0,0,.045,.313,.002,80)
 for(let k=0;k<8;k++){
  const a=k*PI/4,ray=(r,z=0)=>[sin(a)*r,cos(a)*r,z]
  const profile=[[.03,.068],[.031,.114],[.019,.132],[.015,.151],[.022,.183],[.023,.204],[.017,.235],[.02,.251],[.029,.262],[.028,.301],[.026,.353],[.016,.377],[.019,.389],[.026,.413],[.026,.431],[.02,.439],[0,.442]]
  w.add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),16).rotateZ(-a),wood,k%2?teak:honey,0,0,0)
  for(const [r,d,q] of [[.097,.024,.034],[.122,.01,.03],[.25,.011,.024],[.27,.016,.032],[.356,.014,.031],[.372,.008,.023],[.435,.007,.026]]){
   w.bar(bronze,gold,ray(r-d/2),ray(r+d/2),q)
  }
  w.bead(bronze,edge,...ray(.44),.017)
  w.box(bronze,brass,...ray(.313),.042,.075,.089,.009,[0,0,-a])
  w.bead(bronze,gold,...ray(.313,.044),.014)
  w.bead(bronze,edge,...ray(.081,.057),.009)
 }
 w.disc(wood,mahogany,0,0,0,.103,.096)
 w.ring(bronze,gold,0,0,.046,.094,.011)
 w.disc(bronze,brass,0,0,.052,.087,.017)
 w.disc(paint,ink,0,0,.061,.069,.009)
 w.ring(bronze,edge,0,0,.064,.066,.004)
 for(let k=0;k<8;k++){
  const a=k*PI/4,L=k%2?.039:.056
  w.add(new T.ConeGeometry(.01,L,4),bronze,k%2?gold:edge,L/2*sin(a),L/2*cos(a),.066,[0,0,-a])
 }
 w.bead(bronze,gold,0,0,.069,.016)
 w.finish()
 let turn=0,last=0
 function update(t,night=0,speed=0,heading=0,steering=0,heat=1){
  const dt=max(0,t-last)
  last=t
  turn+=(steering-turn)*(1-Math.exp(-dt*6))
  wheel.rotation.z=PI/8-turn*1.45
  const pace=min(1,max(0,Math.abs(speed)/9.3))
  gauges[0].read(t,min(40,Math.abs(speed)*3.6),night)
  gauges[1].read(t,(heading%tau+tau)%tau,night)
  gauges[2].read(t,heat*(2.15+pace*5.35+.084*sin(3*t)),night)
  light.color.setScalar(.25+.75*heat)
  bronze.emissive.setRGB(.118*night,.041*night,.009*night)
  wood.emissive.setRGB(.051*night,.014*night,.003*night)
 }
 update(0)
 return {update}
}
