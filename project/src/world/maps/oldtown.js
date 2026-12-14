import * as T from 'three'

// The shop fronts face local +Z. The avenue, side streets and rear yards are
// all walkable. Keep the central carriageway wide enough for the boiler.
const {sin,cos,PI,sqrt,abs,floor,hypot,atan2}=Math,Q=PI/2
// [x,z,width,depth,quarter turns,storeys,shop or -1 for a plain house]
const plots=[
 [-3,38,5.64,5.64,2,0,-1],
 [-23,26,6.72,5.8,1,3,0],[21,23,6.56,5.9,-1,4,1],
 [-16.1,31.7,6.34,5.73,1,4,3],[10.1,31.8,6.23,5.96,-1,3,0],
 [-16.1,38.1,5.7,5.73,1,3,2],[10.1,38.34,6.12,5.92,-1,4,1],
 [-16,17.47,6.47,5.89,1,3,2],[10.1,17.31,6.8,5.94,-1,4,3],
 [-16,10.55,6.62,5.9,1,4,1],[10.1,10.3,6.5,6,-1,3,2],
 [-23,14,6.44,5.78,0,3,3],[17.1,13.5,6.43,5.75,0,3,0],
 [-23.3,33.4,6.4,5.9,0,3,1],[17.4,33.2,6.63,6.09,2,3,3],
 [-3,52,7.9,7.65,2,4,-1],[-10.4,51.1,6.37,6.6,2,3,2],[4.34,51.1,6.25,6.48,2,3,0],
 [-17.1,51,6.34,6.4,2,4,0],[11.28,50.8,6.84,6.4,2,4,1],
 [-22.56,0,6.41,5.72,1,3,0],[16,.7,6.61,6.37,-1,3,1],
 [-15.8,-11,6.25,5.92,1,3,3],[10,-10.9,6.37,5.82,-1,4,0],
 [-21,-22,6.83,6.21,0,3,1],[17,-22,6.31,6.15,0,4,2]
]
const closeCount=plots.length
let state=5931
const roll=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
for(let i=-5;i<=5;i++){
 if(i!==0){
  // The break in the northern row is wide enough for a moving house.
  const house=[i*7-3,-35+roll(),6.48,6,0,2+floor(roll()*3),-1]
  if(abs(i)>1)plots.push(house)
 }
 if(i!==-2&&i!==3)plots.push([i*7-3,65+roll(),6.5,6.2,2,2+floor(roll()*3),-1])
}
for(let side of [-1,1])for(let i=-3;i<=7;i++){
 if(i!==2&&i!==4&&i!==-1)plots.push([side*36-2,i*7.2+roll(),6.54,6,-side,2+floor(roll()*3),-1])
 if(i%4!==0)plots.push([side*52-1+roll()*3,i*9,7.54,6.56,-side,2+floor(roll()*4),-1])
}
for(let i=0;i<40;i++){
 const a=PI*i/20,r=81+roll()*8
 plots.push([r*sin(a),r*cos(a)+1,7.6,7.3,Math.round(a/Q)+2,3+floor(roll()*3),-1])
}
export const townBlocks=plots.map(([x,z,w,d,t])=>t%2?[x,z,d*.5+.15,w*.5+.1]:[x,z,w*.5+.1,d*.5+.15])

const barrows=[[5.624,17.5,-Q,0],[-11.54,17.7,Q,3],[5.529,31.74,-Q,1],[-11.722,33.526,Q,2],[14.06,27.637,PI,0],[-22.25,19.17,0,3]]
const pots=[[-10.763,13.49],[4.39,13.29],[-10.368,28.353],[4.546,28.565],[-10.138,37.746],[4.227,37.251],[14.126,18.381],[-19.158,19.492]]
export const townProps=[...barrows.map(([x,z,a])=>abs(a)===Q?[x,z,.82,1.59]:[x,z,1.59,.82]),...pots.map(([x,z])=>[x,z,.543,.543])]
const V=(...a)=>new T.Vector3(...a),axis=V(0,1,0)
function paper(width,height,paint){
 const cv=document.createElement('canvas');cv.width=width;cv.height=height
 const g=cv.getContext('2d');paint(g,width,height)
 const m=new T.CanvasTexture(cv)
 m.anisotropy=4;m.colorSpace=T.SRGBColorSpace
 return m
}
function shops(i,R){
 return paper(768,384,g=>{
  const dark=['#79301e','#215257','#a04827','#273b59'][i]
  const base=['#ae5138','#387474','#c56740','#305678'][i],gold='#ffdc8a'
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const edge=(c,x,y,w,h,k=2)=>{g.strokeStyle=c;g.lineWidth=k;g.strokeRect(x,y,w,h)}
  const oval=(c,x,y,rx,ry,a=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,a,0,PI*2);g.fill()}
  const text=(s,y,size,c=gold)=>{g.fillStyle=c;g.font='bold '+size+'px Georgia,serif';g.textAlign='center';g.fillText(s,384,y)}
  rect(dark,0,0,768,384);rect(base,15,9,738,368)
  for(let j=0;j<42;j++)rect('#130b221f',18+j*18,0,1.2,384)
  for(let m=0;m<2;m++){
   const x=39+m*427
   rect('#30232a',x,92,263,207);edge(gold,x-2,90,267,211,4)
   const sheen=g.createLinearGradient(0,102,0,295)
   sheen.addColorStop(0,'#674c41');sheen.addColorStop(.42,'#283848');sheen.addColorStop(1,'#b56939')
   rect(sheen,x+7,98,249,194)
   for(let j=0;j<3;j++){
    const y=176+54*j
    for(let k=0;k<5;k++){
     let a=x+27+51*k
     if(i===0){
      oval('#8d4825',a,y-8,20,9,-.26)
      oval('#ed9e4e',a,y-11,20,9,-.26)
      for(let l=0;l<3;l++)oval('#ffda90',a-10+10*l,y-9-l*3,2,6,-.71)
     }else if(i===1){
      oval('#294b35',a,y-10,8,11)
      rect('#6c8360',a-2,y-28,4,14);rect('#fdca66',a-6,y-14,12,9)
      rect('#ffdc88',a-3,y-31,6,3)
     }else if(i===2){
      let c=['#e68a37','#247075','#a84d38','#e5b457','#e4c288'][(k+m*3+j)%5]
      oval(c,a,y-13,14,14);oval(c,a,y-5,21,5);rect('#5e2926',a-14,y-12,28,5)
     }else{
      oval('#edab7a',a,y-8,8,8)
      for(let l=0;l<12;l++){
       const dx=a+(R()-.5)*35,dy=y-16-R()*16
       oval(l%3===2?'#93b344':['#eee5cf','#ffc349','#d94a53'][(j+k+m)%3],dx,dy,4,4)
      }
     }
    }
    rect('#3a2820',x+5,y,253,5);rect('#b28846',x+6,y,252,2)
   }
   for(let j=0;j<3;j++){
    rect('#ffffff25',x+13+j*87,98,20,192)
    if(j)rect(dark,x+1+j*86,94,6,200)
   }
   rect(dark,x+2,145,259,6)
   edge(gold,x,320,263,41)
   for(let j=0;j<7;j++)oval(gold,x+27+j*35,341,5,4)
  }
  rect('#281b25',322,86,124,298)
  rect(dark,328,92,112,292)
  edge(gold,334,98,100,276);edge(gold,340,245,88,118)
  rect('#31404b',340,104,88,134);rect('#b3daec4d',344,108,79,67)
  rect('#cca968',382,104,4,134);rect('#cca968',340,168,88,4)
  oval(gold,421,262,6,6)
  rect(dark,12,4,744,72);rect('#291812',16,10,736,61)
  rect(dark,18,11,732,57);edge(gold,22,14,724,50)
  text(['BOULANGERIE','AUBERGE DU SOLEIL','CHAPELLERIE','MARCHÉ AUX FLEURS'][i],55,41)
  for(let x of [67,701])for(let s of [-1,1]){
   oval(gold,x+15*s,36,10,3,.35*s);oval(gold,x,42,5,9)
  }
  for(let j=0;j<7500;j++)rect(R()>.5?'#14303520':'#f9edc31c',R()*768,R()*384,1+R()*2,1+R()*2)
 })
}
function pane(night,R){
 return paper(128,192,(g,w,h)=>{
  const rect=(c,x,y,l,d)=>{g.fillStyle=c;g.fillRect(x,y,l,d)}
  const wash=g.createLinearGradient(0,0,w,h)
  wash.addColorStop(0,night?'#fcc277':'#a0b9c0');wash.addColorStop(.57,night?'#fff5bc':'#415667')
  wash.addColorStop(1,night?'#ec8239':'#233041')
  rect(wash,0,0,w,h)
  for(let j=0;j<2;j++){
   g.save();if(j){g.translate(w,0);g.scale(-1,1)}
   g.fillStyle=night?'#f9863678':'#f4e9bf89'
   g.beginPath();g.moveTo(0,0);g.lineTo(44,0);g.quadraticCurveTo(34,77,12,112);g.lineTo(22,h);g.lineTo(0,h);g.fill()
   g.restore()
  }
  for(let j=0;j<7;j++)rect('#ffeecc35',R()*127,0,3*R()+1,192)
  for(let x of [0,61,120])rect('#402723',x,0,8,192)
  for(let y of [0,53,117,184])rect('#412c24',0,y,128,8)
  for(let x of [3,63,122])rect('#eed69c',x,0,4,192)
  for(let y of [2,55,119,186])rect('#e3ca91',2,y,124,4)
  rect('#1516215f',0,0,128,12)
 })
}
function clockFace(){
 return paper(512,512,g=>{
  g.translate(256,256)
  const m=g.createRadialGradient(-43,-31,0,0,0,251)
  m.addColorStop(0,'#fff4cb');m.addColorStop(.8,'#fce7a7');m.addColorStop(1,'#c59347')
  g.fillStyle=m;g.fillRect(-256,-256,512,512)
  g.strokeStyle=g.fillStyle='#513121'
  for(let r of [247,222,154,145,16]){g.beginPath();g.arc(0,0,r,0,PI*2);g.lineWidth=r===154?8:4;g.stroke()}
  for(let j=0;j<60;j++){g.rotate(PI/30);g.fillRect(-3,-244,j%5?4:8,j%5?12:22)}
  g.font='bold 45px Georgia,serif';g.textAlign='center';g.textBaseline='middle'
  for(const n of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']){g.fillText(n,0,-185);g.rotate(PI/6)}
  for(const [a,len] of [[-.99,111],[1.04,154]]){
   g.save();g.rotate(a)
   g.beginPath();g.moveTo(-8,26);g.lineTo(-9,-len*.52);g.lineTo(-15,-len*.69)
   g.lineTo(0,-len);g.lineTo(15,-len*.69);g.lineTo(9,-len*.52);g.lineTo(8,26);g.fill()
   g.restore()
  }
 })
}

function prism(){
 const pts=[[-.5,0,.5],[.5,0,.5],[0,1,.5],[-.5,0,-.5],[.5,0,-.5],[0,1,-.5]]
 const p=[0,1,2,5,4,3,1,4,5,1,5,2,3,0,2,3,2,5]
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.flatMap(i=>pts[i]),3))
 g.computeVertexNormals();return g
}

export function oldtown(root,hgt){
 let seed=54696
 const R=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const white=0xffffff,cream=0xffeab9,umber=0x532e28,oak=0x814735,gilt=0xd88f37,brass=0xffcc60,metal=0x283440
 const shadow=0x302738,slate=0x4d5360,stone=0xb0866b,copper=0x318781
 const day=new T.Color(0xb9dbdc),evening=new T.Color(0xde9074),midnight=new T.Color(0x193256)
 const mist={value:new T.Color()},dark={value:0}
 const cube=new T.BoxGeometry(),wallTop=prism(),sheet=new T.PlaneGeometry(),dome=new T.IcosahedronGeometry(),round=new T.CircleGeometry(1,36)
 const post=new T.CylinderGeometry(1,1,1,8),cap=new T.CylinderGeometry(.022,1,1,8),spire=new T.CylinderGeometry(.16,1,1,4)
 const taper=new T.CylinderGeometry(.64,1,1,8),sphere=new T.SphereGeometry(1,10,6)
 const tileMap=paper(512,512,g=>{
  g.fillStyle='#aaa7ad';g.fillRect(0,0,512,512)
  for(let j=-1;j<18;j++)for(let k=-1;k<17;k++){
   let x=32*k+16*(j&1),y=32*j,v=floor(177+R()*59)
   g.fillStyle='rgb('+v+','+v+','+v+')'
   g.fillRect(x+1,y,31,32)
   g.beginPath();g.arc(x+16.5,y+31,15.5,0,PI);g.fill()
   g.strokeStyle='#14162277';g.lineWidth=3;g.stroke()
   g.fillStyle='#ffffff28';g.fillRect(x+4,y+15,4,22)
  }
  for(let i=0;i<5000;i++){g.fillStyle='#31231020';g.fillRect(R()*512,R()*512,3,2)}
 })
 const grain=paper(256,256,g=>{
  g.fillStyle='#f6f0e9';g.fillRect(0,0,256,256)
  for(let j=0;j<13000;j++){
   g.fillStyle=R()>.41?'#52332c11':'#fffde22b'
   g.fillRect(R()*256,R()*256,R()*4+1,1+R()*3)
  }
 })
 function air(material,nightMap=null){
  material.onBeforeCompile=s=>{
   s.uniforms.townMist=mist;s.uniforms.darkHour=dark
   s.vertexShader='varying float townDepth;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n townDepth=length(mvPosition.xyz);')
   s.fragmentShader='varying float townDepth;uniform vec3 townMist;uniform float darkHour;\n'+s.fragmentShader.replace('#include <tonemapping_fragment>','gl_FragColor.rgb = mix(gl_FragColor.rgb,townMist,.995*smoothstep(18.,122.,townDepth));\n#include <tonemapping_fragment>')
   if(nightMap){
    s.uniforms.eveningMap={value:nightMap}
    s.fragmentShader='uniform sampler2D eveningMap;\n'+s.fragmentShader.replace('#include <map_fragment>','diffuseColor*=mix(texture2D(map,vMapUv),texture2D(eveningMap,vMapUv),darkHour);')
   }
  }
  material.customProgramCacheKey=()=>nightMap?'townNight':'town'
  return material
 }
 const matte=air(new T.MeshLambertMaterial()),plaster=air(new T.MeshLambertMaterial({map:grain}))
 const tiles=air(new T.MeshLambertMaterial({map:tileMap}))
 const light=air(new T.MeshBasicMaterial())
 const windows=air(new T.MeshBasicMaterial({map:pane(false,R)}),pane(true,R))
 const shopFronts=Array.from({length:4},(_,i)=>air(new T.MeshBasicMaterial({map:shops(i,R)})))
 const clock=air(new T.MeshBasicMaterial({map:clockFace()}))
 const shadows=paper(128,128,g=>{
  const grad=g.createRadialGradient(64,64,0,64,64,64)
  grad.addColorStop(0,'#ffffffd1')
  grad.addColorStop(.348,'#ffffffab')
  grad.addColorStop(.669,'#ffffff52')
  grad.addColorStop(1,'#ffffff00')
  g.fillStyle=grad;g.fillRect(0,0,128,128)
 })
 const halo=new T.MeshBasicMaterial({map:shadows,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const pools=new T.MeshBasicMaterial({map:shadows,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const batches=new Map(),basis=new T.Matrix4(),rot=new T.Quaternion(),sc=V(),pos=V(),ang=new T.Euler()
 function place(x,y,z,a=0){basis.makeRotationY(a).setPosition(x,y,z)}
 function add(geo,mat,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const key=geo.id+','+mat.id
  if(!batches.has(key))batches.set(key,{geo,mat,all:[]})
  const q=rx.isQuaternion?rx:rot.setFromEuler(ang.set(rx,ry,rz,'YXZ'))
  const mx=new T.Matrix4().compose(pos.set(x,y,z),q,sc.set(w,h,d)).premultiply(basis)
  batches.get(key).all.push([mx,color])
 }
 const box=(...a)=>add(cube,matte,...a),wall=(...a)=>add(cube,plaster,...a)
 const orb=(c,x,y,z,r,s=r,d=r)=>add(dome,matte,c,x,y,z,r,s,d,.4,.2,.12)
 const cyl=(c,x,y,z,r,h,d=r)=>add(post,matte,c,x,y,z,r,h,d)
 const face=(m,x,y,z,w,h)=>add(sheet,m,white,x,y,z,w,h,1)
 function bar(c,x,y,z,X,Y,Z,r){
  const v=V(X-x,Y-y,Z-z),l=v.length()
  add(cube,matte,c,(x+X)*.5,(y+Y)*.5,(z+Z)*.5,r,l,r,new T.Quaternion().setFromUnitVectors(axis,v.normalize()))
 }
 const rose=[0xff8198,0xffecd5,0xff4043,0xfcb143,0xec4f2d]
 const awnings=[0xbd382c,0x1f7369,0xdc8839,0x364e76]
 const stucco=[0xf0c282,0xfae4b8,0xe88f73,0x9dc6b2,0xf0cb90,0xf2aa76,0xd98261,0xf0dba6,0x99b3c8,0xd7a989]
 const roofs=[0xb24028,0xdb6234,0x935354,0x426177,0xbf5036,0x983731,0x676778]
 const shutters=[0x426a53,0x347071,0x872b23,0x295363,0x2b6551]
 function planter(x,y,z,w){
  box(0x76392b,x,y,z,w,.21,.32)
  box(0xbf763b,x,y+.085,z,w+.07,.052,.36)
  box(0x397045,x,y+.159,z,w,.149,.31)
  for(let i=0;i<7;i++){
   const a=x+(R()-.5)*w,h=y+.16+R()*.19
   orb(i%2?0x699a35:0x396b3e,a,h,z,.18,.147,.245)
   orb(rose[floor(R()*rose.length)],a,h+.074*R(),z+.179,.085,.094,.091)
  }
 }
 function shade(x,y,z,width,c,count=13,depth=1.14){
  const slope=.34,L=width/count
  box(umber,x,y-.12,z+.48,width+.13,.09,depth,slope)
  for(let j=0;j<count;j++){
   const a=x+L*(j+.5-count*.5),color=j%2?cream:c
   box(color,a,y-.12,z+depth*.45,L+.005,.077,depth+.14,slope)
   box(color,a,y-.423,z+depth*.93,L+.003,.238,.05)
   add(post,matte,color,a,y-.55,z+depth*.93,L*.5,.052,.09,Q)
  }
  for(const a of [x-width*.49,x+width*.49]){
   bar(metal,a,y-.96,z,a,y-.41,z+depth*.88,.056)
  }
 }
 // Gold silhouette badges extend out from the facades, readable down the street.
 function swingingSign(i,x,y,z){
  box(metal,x,y+.534,z+.81,.079,.076,1.62)
  bar(metal,x,y+.147,z,x,y+.534,z+.55,.067)
  for(let s of [-1,1])bar(gilt,x,y+.55,z+1.06+s*.264,x,y+.191,z+1.06+s*.264,.037)
  add(post,matte,gilt,x,y-.11,z+1.06,.518,.093,.433,0,0,Q)
  add(post,matte,[0x7f3127,0x1e5461,0x7f3224,0x255348][i],x,y-.11,z+1.06,.471,.143,.391,0,0,Q)
  const X=z+1.06,Y=y-.101
  if(i===0){
   add(sphere,matte,brass,x,Y,X,.105,.126,.321,.38)
   for(let j=-1;j<=1;j++)box(umber,x,Y-.041*j,X+j*.133,.217,.091,.022,.52)
  }else if(i===1){
   add(post,matte,brass,x,Y,X,.146,.182,.146,0,0,Q)
   for(let j=0;j<10;j++)box(brass,x,Y+.228*cos(j*.2*PI),X+.228*sin(j*.2*PI),.179,.098,.033,j*.2*PI)
  }else if(i===2){
   box(brass,x,Y+.026,X,.174,.221,.316)
   box(cream,x,Y-.092,X,.182,.062,.559)
   box(umber,x,Y-.021,X,.181,.045,.329)
  }else{
   for(let j=0;j<6;j++)orb(cream,x,Y+.148*cos(j*PI/3),X+.148*sin(j*PI/3),.15,.093,.094)
   orb(brass,x,Y,X,.166,.106,.106)
  }
 }
 function frontage(w,d,H,floors,gable,trim,shop,detailed,front,roofH){
  // Coordinates share a facade plane at z=d.
  const jamb=w*.5-.083,N=w>6.16?3:2
  const deck=H/floors
  if(detailed){
   for(const i of [-1,1])box(umber,i*jamb,H*.5,d,.147,H,.144)
   box(stone,0,.238,d,w,.481,.16)
   box(cream,0,.477,d,w,.073,.21)
   if(floors>=3)box(umber,0,deck+.012,d,w,.161,.203)
   box(umber,0,H-.036,d,w,.186,.187)
  }
  if(gable){
   if(detailed){
    box(umber,0,H+roofH*.47,d,.139,roofH*.941,.135)
    box(umber,0,H+roofH*.44,d,w*.55,.121,.157)
    for(const i of [-1,1]){
     bar(umber,i*jamb,H,d,0,H+roofH-.125,d,.193)
     box(oak,i*w*.239,H+roofH*.243,d,.12,roofH*.47,.131)
    }
   }
   face(windows,0,H+roofH*.29,d+.088,.76,1.06)
   if(detailed)box(umber,0,H+roofH*.29-.53,d+.127,.97,.106,.232)
  }
  for(let j=0;j<floors;j++){
   if(!j&&front&&shop>=0){
    face(shopFronts[shop],0,deck*.5,d+.12,w-.285,deck-.03)
    shade(0,deck*.764,d+.12,w-.37,awnings[shop])
    box(umber,0,deck+.018,d+.142,w+.105,.142,.513)
    box(gilt,0,deck-.059,d+.314,w-.18,.062,.151)
    for(const i of [-1,1]){
     const u=i*w*.47
     box(umber,u,deck*.48,d+.26,.17,deck*.96,.27)
     box(gilt,u,deck*.48,d+.403,.038,deck*.96,.019)
     box(stone,u,.174,d+.265,.3,.348,.346)
    }
    box(stone,0,.056,d+.292,1.47,.112,.53)
    planter(-w*.282,.411,d+.333,1.8)
    swingingSign(shop,w*.429,deck+.69,d+.124)
    continue
   }
   const y=deck*(j+.5)+.06
   if(detailed&&j>1)box(umber,0,j*deck,d,w,.121,.128)
   if(detailed&&j>0)for(const sign of [-1,1]){
    const u=sign*(w*.5-.11)
    bar(umber,u,(j+.134)*deck,d,u-.553*sign,j*deck,d,.099)
    bar(umber,u,(j+.831)*deck,d,u-.648*sign,(j+1)*deck,d,.099)
   }
   for(let i=0;i<N;i++){
    const X=w*(i-(N-1)*.5)/N,l=detailed?1.037:.921,h=detailed?1.539:1.473
    face(windows,X,y,d+.059,l,h)
    if(!detailed)continue
    box(umber,X,y,d+.011,l+.905*.105,h+.175,.059)
    box(cream,X,y-h*.5-.056,d+.093,l+.247,.125,.35)
    if(i!==N-1)box(umber,X+w*.5/N,y,d,.106,deck,.11)
    if(j!==0&&(front||j%2)){
     for(const sign of [-1,1]){
      const a=X+sign*(l+.271)*.5
      box(trim,a,y,d+.068,.259,h+.119,.086)
      if(front)for(const k of [-1,1])box(umber,a,y+k*h*.39,d+.126,.257,.062,.048)
     }
    }
    if(front&&j>0&&((i+j)%3===0||j===1&&i===0))planter(X,y-h*.5+.021,d+.272,l+.027)
   }
  }
 }

 function house([x,z,w,d,t,floors,shop],idx){
  const h=hgt(x,z),a=t*Q,close=idx<closeCount,medium=idx<closeCount+34
  const H=floors*(2.755+R()*.326)
  const rH=w*(.394+.164*R()),lean=atan2(rH,w*.5)
  const tint=stucco[(idx*3+floor(R()*4))%stucco.length],tiled=roofs[(idx+floor(R()*3))%roofs.length]
  const trim=shutters[(idx+1)%shutters.length]
  place(x,h,z,a)
  wall(tint,0,(H-2.6)*.5,0,w,H+2.6,d)
  add(wallTop,matte,tint,0,H,0,w,rH,d)
  const e=close?.35:.205
  for(const j of [-1,1]){
   add(cube,tiles,tiled,j*w*.25,H+rH*.5,0,hypot(w*.5,rH)+e*1.4,.174,d+e*2,0,0,-j*lean)
   if(close)for(const s of [-1,1]){
    box(umber,j*w*.25,H+rH*.5-.09,s*(d*.5+e),hypot(w*.5,rH)+e*1.4,.217,.149,0,0,-j*lean)
    box(0xedbd83,j*w*.25,H+rH*.5-.125,s*(d*.5+e+.078),hypot(w*.5,rH)+e*1.4,.047,.023,0,0,-j*lean)
   }
  }
  box(tiled,0,H+rH+.031,0,.25,.189,d+.76)
  const flueX=w*.225,flueZ=-d*.29
  wall(0xa75b42,flueX,H+rH*.71,flueZ,.59,rH*.8+.882,.51)
  if(medium){
   box(cream,flueX,H+rH*1.11+.417,flueZ,.77,.14,.691)
   box(umber,flueX,H+rH*1.11+.51,flueZ,.624,.062,.562)
   for(const j of [-1,1]){
    cyl(0xb33b23,flueX+j*.15,H+rH*1.11+.68,flueZ,.116,.289)
    if(close)cyl(0x863320,flueX+j*.15,H+rH*1.11+.814,flueZ,.149,.052)
   }
  }
  if(close&&idx%2===1){
   // projecting bay and its little hipped roof, along a side wall
   const x1=-w*.5-.215,Y=H-1.42
   wall(tint,x1,Y,0,.712,2.27,1.979)
   box(umber,x1,Y-1.13,0,.855,.212,2.16)
   box(cream,x1,Y-.96,0,.819,.146,2.091)
   add(spire,matte,tiled,x1,Y+1.64,0,.854,1.11,1.59,0,PI/4)
   place(x+cos(a)*x1,h,z-sin(a)*x1,a-Q)
   face(windows,0,Y,.365,1.208,1.556)
  }
  for(let j=0;j<4;j++){
   place(x,h,z,a+Q*j)
   const side=j%2
   frontage(side?d:w,(side?w:d)*.5,H,floors,!side,trim,shop,close,j===0,rH)
  }
 }
 for(let i=1;i<plots.length;i++)house(plots[i],i)

 // The square revolves around the mechanical clock and its open bell storey.
 function belfry(){
  const x=-3,z=38,y=hgt(x,z)
  place(x,y,z)
  wall(0xf5c892,0,4.313,0,5.65,10.24,5.65)
  wall(0xcd774b,0,10.46,0,5.35,4.47,5.35)
  for(const [Y,w,h,c] of [[.27,6.20,.58,stone],[.62,6.07,.126,cream],[3.77,6.06,.28,stone],[3.98,6.26,.18,cream],
   [8.05,6.10,.38,umber],[8.26,6.29,.14,gilt],[8.49,5.86,.32,cream],[12.43,5.82,.21,cream],[12.65,6.05,.275,umber],[12.833,6.36,.143,gilt]]){
   box(c,0,Y,0,w,h,w)
  }
  for(let j=0;j<4;j++){
   place(x,y,z,j*Q)
   for(const s of [-1,1]){
    box(0x9a6246,s*2.602,4.32,2.78,.416,7.51,.261)
    for(let k=0;k<17;k++)box(k%2?0xc89468:0xdfbc8d,s*2.602,.859+k*.417,2.927,k%2?.521:.376,.391,.158)
    box(cream,s*2.366,10.48,2.68,.338,4.01,.318)
    box(gilt,s*2.366,10.48,2.84,.106,4,.1)
   }
   // Arched portal, oak double doors, gold stars
   box(shadow,0,1.21,2.849,2.62,2.43,.116)
   add(post,matte,shadow,0,2.318,2.849,1.31,.12,1.27,Q)
   for(let k=0;k<11;k++){
    const a=(k-5)*PI/11
    box(k===5?cream:0xc9956a,1.44*sin(a),2.185+1.44*cos(a),2.959,.38,k===5?.46:.29,.294,0,0,-a)
   }
   for(const i of [-1,1]){
    box(0xd2a577,i*1.411,1.104,2.963,.31,2.25,.3)
    box(0x5a2d23,.615*i,1.098,2.937,1.163,2.191,.107)
    for(const a of [.571,1.607])box(0x7c3927,.615*i,a,3,1.008,.893,.032)
    orb(brass,.146*i,1.082,3.06,.075)
    box(cream,i*1.414,2.164,2.997,.46,.13,.4)
    for(const v of [-1,1])bar(brass,0,2.219,2.931,.76*i,2.81+v*.21,2.931,.055)
   }
   for(let k=-1;k<=1;k++){
    const X=k*1.324
    box(umber,X,6.163,2.886,1.12,2.556,.172)
    face(windows,X,6.163,2.981,.944,2.368)
    box(cream,X,4.853,2.964,1.213,.18,.364)
    add(wallTop,matte,0xb96542,X,7.414,2.964,1.394,.464,.223)
   }
   for(let k=0;k<13;k++){
    box(umber,-2.755+.459*k,4.56,3.077,.066,.88,.069)
    box(umber,-2.755+.459*k,12.264,2.798,.124,.341,.234,PI*.154)
   }
   box(umber,0,5.01,3.077,5.76,.133,.107)
   add(post,matte,umber,0,10.505,2.763,1.938,.19,1.938,Q)
   add(round,clock,white,0,10.505,2.892,1.697,1.697,1)
   for(const [r,c] of [[1.865,gilt],[1.704,brass]])add(new T.TorusGeometry(r,.071,6,42),matte,c,0,10.505,2.893,1,1,1)
   for(const s of [-1,1])for(const v of [-1,1])orb(brass,s*1.723,10.505+v*1.347,2.798,.142)
  }
  place(x,y,z)
  add(spire,matte,0x2d7472,0,14.532,0,4.766,3.413,4.766,0,PI/4)
  for(const s of [-1,1])for(const v of [-1,1]){
   bar(gilt,s*3.405,12.85,v*3.405,s*.553,16.187,v*.553,.114)
   cyl(umber,s*.635,16.87,v*.635,.085,1.64)
  }
  box(gilt,0,16.197,0,1.72,.16,1.72)
  add(taper,matte,brass,0,16.752,0,.52,.689,.52)
  cyl(gilt,0,16.402,0,.576,.108)
  add(spire,matte,copper,0,18.598,0,1.465,1.964,1.465,0,PI/4)
  cyl(umber,0,19.951,0,.045,1.48)
  add(sphere,matte,brass,0,19.64,0,.19,.19,.19)
  add(wallTop,matte,0xc94126,.561,19.941,0,.479,1.113,.065,0,0,-Q)
 }
 belfry()

 // Cast iron street lamps, flower barrows, and striped canvas market stalls.
 function lamppost(x,z){
  place(x,hgt(x,z),z)
  cyl(metal,0,1.763,0,.082,3.636)
  for(const [h,r,w,c] of [[.088,.29,.328,metal],[.642,.162,.81,metal],[1.061,.2,.066,gilt],
    [1.139,.125,.129,metal],[3.264,.17,.129,gilt],[3.451,.225,.258,metal],[3.62,.345,.085,metal],[4.259,.43,.095,metal]]){
   cyl(c,0,h,0,r,w)
  }
  add(taper,light,cream,0,3.936,0,.377,.573,.377,PI)
  for(let i=0;i<6;i++){
   const a=PI*i/3
   bar(metal,.236*sin(a),3.59,.236*cos(a),.37*sin(a),4.274,.37*cos(a),.029)
  }
  add(cap,matte,metal,0,4.469,0,.421,.341,.421)
  orb(brass,0,4.669,0,.098)
  add(sheet,halo,0xffb363,0,3.96,0,2.74,2.74,1,0,Math.PI)
  add(sheet,pools,0xffb459,0,.012,0,6.81,6.81,1,-Q)
 }
 for(let i=0;i<6;i++)for(const x of [-11.125,5.53])lamppost(x,9.82+i*6.39)
 for(const z of [21,33.7])for(const x of [-26.3,23.97])lamppost(x,z)
 const rim=new T.TorusGeometry(.446,.071,5,18)
 function stall(x,z,a,i){
  place(x,hgt(x,z),z,a)
  for(const s of [-1,1]){
   box(umber,s*1.466,1.316,-.59,.083,2.7,.09)
   box(umber,s*1.466,1.16,.59,.08,2.32,.09)
   add(rim,matte,oak,s*1.059,.516,.654,1,1,1)
   add(post,matte,gilt,s*1.059,.516,.654,.092,.154,.092,Q)
   for(let j=0;j<4;j++)box(umber,s*1.059,.516,.654,.046,.871,.051,0,0,j*.785)
  }
  shade(0,2.57,-.693,3.183,awnings[i],9,1.488)
  box(umber,0,.684,0,3.014,.441,1.2)
  for(let j=-1;j<=1;j++){
   box(oak,j*.967,.927,.028,.934,.223,1.183,.141)
   box(0xd28e55,j*.967,.968,.615,.972,.129,.096)
   const c=[0xffb52f,0xe6502e,0x9ab335,0xffdf7f]
   for(let k=0;k<16;k++){
    const b=(k%4-1.5)*.216+j*.967,d=(floor(k/4)-1.5)*.231
    if(i%2){
     orb(0x42662a,b,1.116-d*.16,d,.154)
     orb(rose[floor(R()*rose.length)],b,1.154-d*.155+R()*.162,d,.11,.131,.112)
    }else orb(c[1+j+i/2],b,1.094-d*.136,d,.126,.126,.14)
   }
  }
 }
 for(const [x,z,a,i] of barrows)stall(x,z,a,i)
 // Each pennant has a shared top edge with its wire. Only the lower points
 // flex so the garlands stay anchored when gusts pass along the street.
 const flagGeo=new T.BufferGeometry()
 flagGeo.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,0,-1,0,.5,0,0],3));flagGeo.computeVertexNormals()
 const flag=air(new T.MeshLambertMaterial({side:T.DoubleSide}))
 const flutter={value:0},paintFlags=flag.onBeforeCompile
 flag.onBeforeCompile=s=>{
  paintFlags(s);s.uniforms.breeze=flutter
  s.vertexShader='uniform float breeze;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n float wave=sin(breeze*3.4+instanceMatrix[3].x*.87+instanceMatrix[3].z*.83);transformed.z+=max(0.,-position.y)*(.28*wave+.22);transformed.y+=(-position.y)*(.066*wave+.061);')
 }
 flag.customProgramCacheKey=()=> 'oldtownPennants'
 function garland(x,z,X,Z,y0,y1,sag){
  const n=Math.round(hypot(X-x,Z-z)/1.052),yaw=-atan2(Z-z,X-x),L=hypot(X-x,Z-z)/n
  const point=f=>[x+(X-x)*f,y0+(y1-y0)*f-4*f*(1-f)*sag,z+(Z-z)*f]
  place(0,0,0)
  for(let i=0;i<n;i++){
   const a=point(i/n),b=point((i+1)/n),m=point((i+.5)/n)
   bar(umber,...a,...b,.028)
   add(flagGeo,flag,[0xe04c30,0xffd34a,cream,0x348e88,0x456a96][i%5],...m,L*.78,.923+R()*.327,1,0,yaw,atan2(b[1]-a[1],L))
   add(dome,light,cream,a[0],a[1]-.073,a[2],.071,.087,.071)
  }
 }
 garland(-13.3,29.82,7.32,31.449,10.223,8.075,2.25)
 garland(-13.3,37.65,7.32,39.592,7.8,9.181,1.771)
 for(const x of [-17.89,13.22])garland(x,16.47,x,29.92,7.32,6.603,1.273)
 // A few setbacks behind the belfry catch a second line of colour.
 garland(-14.861,48.4,14.18,47.945,8.45,8.65,2.463)
 // Low curb stones, terracotta pots and the maple crowns of the square.
 place(0,0,0)
 for(let side of [-1,1])for(let k=0;k<34;k++){
  const z=6.349+1.095*k
  if(z>20&&z<28)continue
  const x=side*6.74-3
  box(k%4?0xaca49a:0xbdb099,x,.024,z,.353,.066,1.074)
  box(0x4a4650,x-side*.233,.005,z,.118,.01,1.091)
 }
 for(const [i,[x,z]] of pots.entries()){
  place(x,hgt(x,z),z)
  add(taper,matte,0xa44c36,0,.406,0,.486,.8,.486,PI)
  cyl(0xd68047,0,.791,0,.542,.158)
  cyl(0x432823,0,.873,0,.447,.052)
  const height=i<2?2.876:3.647
  cyl(0x70402b,0,height*.49,0,.115,height)
  for(let j=0;j<7;j++){
   const a=j*PI/3,r=j===6?0:.61
   const u=r*sin(a),v=r*cos(a),h=height+(j===6?.945:R()*.461)
   bar(0x633e2b,0,1.802,0,u,h,v,.101)
   orb(0x753723,u,h-.321,v,.832,.732,.778)
   orb(j%2?0xb3491d:0xb46024,u,h,v,.925,.923,.954)
   for(let k=0;k<6;k++){
    const b=R()*PI*2
    orb([0xf47e1d,0xe94916,0xf89f1d,0xffc32f][floor(R()*4)],u+.609*sin(b),h+R()*.696,v+.606*cos(b),.481,.5,.59)
   }
  }
  for(let j=0;j<12;j++){
   const a=j*PI/6
   orb(0x4d772d,.348*cos(a),.946,.348*sin(a),.214,.188,.216)
   orb(rose[j%5],.429*cos(a),1.075,.429*sin(a),.089)
  }
 }
 // Small groups of dry maple leaves collect against the gutters.
 const cut=new T.Shape()
 cut.moveTo(0,-.32)
 for(const [u,v] of [[-.33,-.44],[-.31,-.22],[-.52,.02],[-.35,.02],[-.43,.31],[-.13,.15],[-.15,.4],[0,.64],[.15,.4],[.13,.15],[.43,.31],[.35,.02],[.52,.02],[.31,-.22],[.33,-.44],[.034,-.32],[.061,-.57],[0,-.57]])cut.lineTo(u,v)
 cut.closePath()
 const maple=new T.ShapeGeometry(cut)
 place(0,0,0)
 for(const [x,z] of pots){
  for(let j=0;j<49;j++){
   const a=R()*PI*2,r=.68+R()**1.9*4.56
   const X=x+r*sin(a),Z=z+r*cos(a),s=.096+R()*.132
   add(maple,matte,[0xe37325,0xa8401f,0xf6b332,0xd64e27][j%4],X,.009+R()*.016,Z,s,s,1,-Q,a+R())
  }
 }
 const rgb=new T.Color()
 for(const {geo,mat,all} of batches.values()){
  const mesh=new T.InstancedMesh(geo,mat,all.length)
  all.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,rgb.setHex(c))})
  mesh.receiveShadow=mat.isMeshLambertMaterial
  mesh.castShadow=mat.isMeshLambertMaterial&&geo!==dome&&geo!==flagGeo&&geo!==maple
  root.add(mesh)
 }
 batches.clear()
 const tick=(time,night=0,dusk=0)=>{
  dark.value=Math.min(1,night+dusk*.694)
  halo.opacity=.063+.543*dark.value
  pools.opacity=.327*dark.value
  flutter.value=time
  mist.value.copy(day).lerp(evening,dusk).lerp(midnight,night)
  light.color.setRGB(1,.87-night*.192,.72-night*.39)
  clock.color.setRGB(1,.95-night*.121,.861-night*.434)
  for(const m of shopFronts)m.color.setRGB(1-night*.27,1-night*.456,1-night*.654)
 }
 tick.grounding=[...barrows.map(([x,z,a])=>abs(a)===Q?[x,z,1.7,2.54]:[x,z,2.54,1.7]),...pots.map(([x,z])=>[x+.32,z,2.061,1.751])]
 tick(0)
 return tick
}
