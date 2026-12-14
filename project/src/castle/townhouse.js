import * as T from 'three'

const {PI,sin,cos,atan2,hypot}=Math,half=PI/2
const v=(...p)=>new T.Vector3(...p),up=v(0,1,0)
const white=0xffffff,ivory=0xffe7b5,tan=0xd7a677,oak=0x84422b,dark=0x502d27,shade=0x2f2023
const fir=0x25565b,sage=0x39807a,peak=0xbb4e2f,clay=0xb35e40,bronze=0xb67b36,gold=0xffcc69

// A neutral underpainting preserves texture when the lighting changes.
function paper(size,paint){
 const c=document.createElement('canvas')
 c.width=c.height=size;paint(c.getContext('2d'),size)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}
function textures(r){
 const lime=paper(256,(g,n)=>{
  g.fillStyle='#f9f6ef';g.fillRect(0,0,n,n)
  for(let i=0;i<5300;i++){
   g.fillStyle=r()>.41?'#fffde732':'#39212315'
   const d=1+r()**6*14
   g.beginPath();g.ellipse(r()*n,r()*n,d,.26*d+1,r()*PI,0,2*PI);g.fill()
  }
 })
 const timber=paper(256,(g,n)=>{
  g.fillStyle='#f8f3eb';g.fillRect(0,0,n,n)
  for(let i=0;i<520;i++){
   const x=r()*n,y=r()*n-100
   g.lineWidth=.8+r()**2*4;g.strokeStyle=i%3?'#50211621':'#fffceb48'
   g.beginPath()
   for(let j=0;j<140;j+=7)g.lineTo(x+3.5*sin((j+y)*.03)+r(),y+j)
   g.stroke()
  }
  for(let j=0;j<4;j++){
   let x=r()*n,y=r()*n
   for(let i=1;i<5;i++){
    g.beginPath();g.ellipse(x,y,i*4,i*8,.13,0,2*PI)
    g.strokeStyle='#88453343';g.stroke()
   }
  }
 })
 const shingles=harbor=>paper(512,(g,n)=>{
  const colors=harbor?['#48a8ae','#36878e','#236975','#589596','#317c80']:['#f57844','#e25931','#c4462b','#e67549','#d45032']
  g.fillStyle=harbor?'#15313b':'#551e1f';g.fillRect(0,0,n,n)
  for(let j=-1;j<16;j++)for(let k=-1;k<=16;k++){
   const x=k*32+(j%2?16:0),y=j*32
   const wash=g.createLinearGradient(x,y,x+4,y+48)
   wash.addColorStop(0,harbor?'#204357':'#723026')
   wash.addColorStop(1,colors[Math.floor(r()*colors.length)])
   g.fillStyle=wash;g.strokeStyle=harbor?'#193847':'#572120';g.lineWidth=2.65
   g.beginPath();g.moveTo(x,y);g.lineTo(x+32,y);g.lineTo(x+32,y+36)
   g.quadraticCurveTo(x+20,y+55,x,y+37);g.closePath();g.fill();g.stroke()
   g.fillStyle='#ffcc812f';g.fillRect(x+4,y+11,2+r()*3,24)
   g.fillStyle='#3c151c33';g.fillRect(x+28,y+12,2,23)
  }
  for(let k=0;k<4200;k++){
   g.fillStyle=k%3?'#ffecc622':'#692c282b'
   g.fillRect(r()*n,r()*n,2,2)
  }
 })
 const curtains=night=>paper(256,(g,n)=>{
  const a=g.createLinearGradient(0,0,n*.53,n)
  a.addColorStop(0,night?'#df7532':'#95bacc')
  a.addColorStop(.56,night?'#ffe797':'#364d60')
  a.addColorStop(1,night?'#df8531':'#242f3d')
  g.fillStyle=a;g.fillRect(0,0,n,n)
  for(let i=0;i<2;i++){
   g.save()
   if(i){g.translate(n,0);g.scale(-1,1)}
   for(let j=0;j<5;j++){
    g.fillStyle=j%2?'#b6946450':'#ffe6b08d';g.beginPath()
    g.moveTo(0,0);g.lineTo(105-j*18,0);g.quadraticCurveTo(95-j*17,98,32-j*7,159)
    g.lineTo(58-j*12,n);g.lineTo(0,n);g.fill()
   }
   g.fillStyle='#e5b758';g.fillRect(0,158,36,5);g.fillRect(32,158,2,22)
   g.restore()
  }
  for(let i=1;i<9;i++){
   const x=i*28
   g.fillStyle=night?'#b56b2647':'#eafafa2a'
   g.fillRect(x,0,1+r()*5,n)
  }
  g.lineWidth=3;g.strokeStyle=night?'#843e26':'#303339'
  for(let s of [-1,1])for(let i=-5;i<=5;i++){
   g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64+s*n,n);g.stroke()
  }
  g.fillStyle=night?'#582c23':'#cddbea88';g.fillRect(0,0,n,8)
 })
 return {lime,timber,terracotta:shingles(false),harborRoof:()=>shingles(true),day:curtains(false),evening:curtains(true)}
}

function triangle(){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,0,1,0],3))
 geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2))
 geo.computeVertexNormals()
 return geo
}

// Local +Z faces the avenue. The entry has a genuine cutout from y=.18
// to 2.63, leaving room behind the red door for a live view of the hall.
export function townhouse(root){
 let seed=9317
 const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const pick=a=>a[Math.floor(r()*a.length)]
 const {lime,timber,terracotta,harborRoof,day,evening}=textures(r)
 const matte=new T.MeshLambertMaterial()
 const stone=new T.MeshLambertMaterial({map:lime})
 const wood=new T.MeshLambertMaterial({map:timber})
 const tiles=new T.MeshLambertMaterial({map:terracotta})
 let slate
 const glass=new T.MeshLambertMaterial({map:day,emissiveMap:evening,emissive:0xffffff})
 const lamp=new T.MeshBasicMaterial({color:0xffdc7b})
 const cube=new T.BoxGeometry(),gable=triangle(),flat=new T.PlaneGeometry()
 const ball=new T.IcosahedronGeometry(1),post=new T.CylinderGeometry(1,1,1,12)
 const pot=new T.CylinderGeometry(1,.68,1,10),ring=new T.TorusGeometry(1,.105,6,24)
 const hinge=new T.Group();hinge.position.set(.74,.18,3.10);root.add(hinge)
 const batches=new Map(),basis=new T.Matrix4(),euler=new T.Euler(),rotation=new T.Quaternion()
 let parent=root
 const place=(x=0,y=0,z=0,a=0)=>basis.makeRotationY(a).setPosition(x,y,z)
 function add(geo,mat,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const key=geo.id+','+mat.id+','+parent.id
  if(!batches.has(key))batches.set(key,{parent,geo,mat,all:[]})
  const q=rx.isQuaternion?rx:rotation.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
  const M=new T.Matrix4().compose(v(x,y,z),q,v(w,h,d)).premultiply(basis)
  batches.get(key).all.push([M,c])
 }
 const box=(...a)=>add(cube,matte,...a)
 const plaster=(...a)=>add(cube,stone,...a)
 const timbered=(...a)=>add(cube,wood,...a)
 const beam=(c,x,y,z,w,h,d)=>timbered(c,x,y,z,h,w,d,0,0,half)
 const orb=(c,x,y,z,w,h=w,d=w)=>add(ball,matte,c,x,y,z,w,h,d,.36,.28,.29)
 const cyl=(...a)=>add(post,matte,...a)
 const band=(c,x,y,z,r)=>add(ring,matte,c,x,y,z,r,r,r)
 function bar(c,x,y,z,X,Y,Z,w,material=wood){
  const dir=v(X-x,Y-y,Z-z),length=dir.length()
  add(cube,material,c,(x+X)/2,(y+Y)/2,(z+Z)/2,w,length,w,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
 }
 const greens=[0x648838,0x3b703c,0x7b9a41,0x2f653e]
 const petals=[0xf75348,0xffc33e,0xff876f,0xe92d42,0xffe2b0,0xed6782]
 function posy(x,y,z,size=1){
  const color=pick(petals)
  for(let j=0;j<5;j++){
   const a=2*PI*j/5
   orb(color,x+.044*size*cos(a),y+.043*size*sin(a),z,.052*size,.047*size,.05*size)
  }
  orb(gold,x,y,z+.048*size,.032*size)
 }
 function leaves(x,y,z,w,n){
  for(let i=0;i<n;i++){
   const a=x+w*((i+r())/n-.5),b=y+.064+r()*.13
   orb(pick(greens),a,b,z,.14,.16,.15)
   orb(pick(greens),a+.06,b+.1,z-.042,.09,.114,.09)
   if(i%2===0)posy(a,b+.066,z+.12,.72+r()*.42)
  }
 }
 function planter(x,y,z,w){
  beam(0x88402c,x,y,z,w,.205,.297)
  beam(0xc36a40,x,y+.076,z,w+.071,.072,.348)
  for(const s of [-1,1]){
   box(fir,x+s*w*.33,y-.056,z,.053,.291,.363)
   orb(bronze,x+s*w*.33,y,z+.186,.025)
  }
  leaves(x,y+.075,z,w-.05,Math.round(w*7))
 }
 function flowers(x,z,h){
  add(pot,stone,clay,x,h*.5,z,.285,h,.285)
  cyl(0xd47951,x,h-.077,z,.318,.109,.318)
  cyl(dark,x,h,z,.262,.046,.262)
  cyl(tan,x,h*.45,z,.248,.034,.248)
  for(let j=0;j<12;j++){
   const a=j*PI/6
   const yy=h+.217+.24*r()
   orb(pick(greens),x+cos(a)*.16,yy-.095,z+sin(a)*.148,.2,.249,.18)
   if(j%2)posy(x+cos(a)*.233,yy+.043,z+sin(a)*.221,1.21)
  }
 }
 function window(x,y,z,w,h,shutters=false,flowers=false){
  box(shade,x,y,z+.02,w+.15,h+.19,.105)
  add(flat,glass,white,x,y,z+.082,w,h,1)
  for(const s of [-1,1]){
   timbered(ivory,x+s*(w+.03)*.5,y,z+.109,.061,h+.14,.102)
   beam(ivory,x,y+s*(h+.04)*.5,z+.117,w+.153,.083,.117)
   if(shutters){
    const u=x+s*(w*.5+.263)
    timbered(fir,u,y,z+.048,.314,h+.12,.075)
    for(let i=-1;i<=1;i++)timbered(i?sage:0x4a9684,u+.094*i,y,z+.101,.087,h+.037,.038)
    for(const t of [-1,1]){
     beam(fir,u,y+t*h*.377,z+.129,.32,.063,.032)
     orb(bronze,u+s*.08,y+t*h*.377,z+.155,.026)
    }
   }
  }
  box(0xe4bd81,x,y,z+.119,.051,h,.045)
  box(0xe4bd81,x,y+h*.168,z+.12,w,.057,.051)
  plaster(0xf1ce94,x,y-h*.5-.139,z+.135,w+.335,.13,.369)
  if(flowers)planter(x,y-h*.5+.021,z+.283,w+.133)
 }

 // Inset door and the stone sill under the opening.
 const cream=0xffda96,bone=0xffedc5,jamb=1.42
 plaster(cream,0,1.655,-.095,6.9,3.67,5.59)
 plaster(cream,-1.355,1.655,2.831,4.19,3.67,.338)
 plaster(cream,2.775,1.655,2.831,1.35,3.67,.338)
 plaster(cream,jamb,3.06,2.831,1.36,.86,.338)
 plaster(bone,0,4.845,.03,6.96,2.77,6.08)
 plaster(tan,jamb,.086,3,1.92,.184,.93)
 plaster(0xe1bd93,jamb,.038,3.55,2.12,.091,.417)
 const ashlar=[0xc9956d,0xbb8466,0xe1b189,0xd19b77]
 for(let i=0;i<4;i++){
  place(0,0,0,i*half)
  const width=i%2?6:6.9,d=i%2?3.45:3
  for(let j=0;j<2;j++){
   const n=9+(j%2)
   for(let k=0;k<n;k++){
    const a=width*((k+.5)/n-.5),w=width/n
    if(!i&&a+w*.5>.7&&a-w*.5<2.14)continue
    plaster(pick(ashlar),a,.134+j*.271,d,w-.017,.26,.182)
   }
  }
  const b=width*.5-.075
  for(let s of [-1,1]){
   timbered(dark,s*b,3.34,d+.058,.187,5.74,.198)
   for(let j=0;j<4;j++)plaster(pick(ashlar),s*(b-(j%2?.075:.021)),.136+j*.26,d+.109,j%2?.43:.31,.251,.222)
   bar(dark,s*b,5.54,d+.106,s*(b-.65),6.17,d+.106,.128)
  }
  for(let y of [3.352,3.537,6.123])beam(dark,0,y,d+.079,width+.22,.155,.248)
  beam(0xc08651,0,3.466,d+.191,width+.24,.05,.076)
  if(i){
   beam(oak,0,.592,d+.059,width,.099,.21)
   for(let x of [-1.405,1.405]){
    window(x,1.79,d,1.12,1.737,true,i===2)
    window(x,4.83,d+.086,1.135,1.626,true,x<0)
    bar(oak,x-.536,3.662,d+.108,x+.54,4.012,d+.108,.093)
   }
   timbered(dark,0,3.315,d+.091,.164,5.74,.194)
  }
 }
 place()
 // The projecting left bay contains three tall leaded casements.
 beam(oak,-1.49,.568,3.055,3.79,.087,.227)
 beam(oak,2.883,.567,3.061,.948,.094,.212)
 for(const x of [-3.017,.021]){
  timbered(dark,x,1.876,3.104,.185,2.805,.242)
  for(let y of [.731,2.737,3.106])box(oak,x,y,3.133,.239,.107,.301)
  for(let s of [-1,1])bar(oak,x,2.68,3.152,x+s*.415,3.291,3.152,.093)
 }
 beam(fir,-1.506,2.775,3.1,3.154,.238,.31)
 beam(0xffd894,-1.506,2.811,3.268,3.04,.034,.032)
 for(let k=-1;k<=1;k++)window(-1.501+k*.924,1.777,3.064,.777,1.635)
 planter(-1.502,.865,3.324,2.82)
 for(let j=-4;j<=4;j++){
  const c=j%2?0xffedbe:0x397b71,x=-1.494+j*.354
  box(c,x,3.012,3.352,.357,.073,.797,.404)
  box(c,x,2.852,3.707,.354,.117,.056)
  cyl(c,x,2.801,3.707,.176,.055,.072,half)
 }
 beam(dark,-1.495,3.208,3.178,3.45,.105,.29)
 // Gold and turquoise fanlight. The arch is entirely above the portal.
 for(let s of [-1,1]){
  const x=jamb+s*.803
  for(let j=0;j<8;j++)plaster(pick(ashlar),x,.326+j*.296,3.067,.241,.289,.286)
  plaster(ivory,x,.32,3.128,.354,.274,.337)
  plaster(tan,x,2.551,3.104,.356,.139,.313)
  timbered(oak,jamb+s*.705,1.406,3.131,.056,2.465,.141)
 }
 add(new T.CircleGeometry(1,25,0,PI),matte,fir,jamb,2.64,3.096,.668,.646,1)
 for(let i=0;i<=10;i++){
  const a=(i-5)*PI/11
  plaster(i===5?ivory:pick(ashlar),jamb+.758*sin(a),2.627+.758*cos(a),3.11,.218,i===5?.26:.201,.252,0,0,-a)
  if(i%2)bar(gold,jamb,2.64,3.12,jamb+.664*sin(a),2.64+.663*cos(a),3.12,.026,matte)
 }
 add(new T.CircleGeometry(1,16,0,PI),matte,bronze,jamb,2.64,3.13,.171,.171,1)
 beam(oak,jamb,2.64,3.116,1.447,.088,.182)
 // A lantern, wall bracket and hand-painted pots flank the entrance.
 const lx=2.81
 box(fir,lx,2.254,3.094,.139,.471,.137)
 box(dark,lx,2.464,3.312,.065,.072,.572)
 bar(dark,lx,2.152,3.141,lx,2.441,3.443,.057)
 band(bronze,lx,2.371,3.551,.095)
 const bulb=new T.Mesh(new T.CylinderGeometry(.164,.114,.368,6),lamp)
 bulb.position.set(lx,2.047,3.551);root.add(bulb)
 for(let s of [-1,1]){
  cyl(fir,lx,2.047+.211*s,3.551,.193,.068,.193)
  cyl(bronze,lx,2.047+.249*s,3.551,.139,.04,.139)
  for(let a of [-1,1])bar(fir,lx+s*.116,1.875,3.551+a*.09,lx+s*.135,2.231,3.551+a*.108,.024,matte)
 }
 flowers(2.921,3.385,.562)
 flowers(.298,3.363,.476)
 // Chevron panels and a brass ring on the swinging door leaf. All moving
 // instances are local to the hinge and share the static material set.
 parent=hinge
 box(shade,.68,1.225,0,1.345,2.437,.095)
 for(let k=0;k<9;k++)timbered(pick([0xb63425,0xbb432c,0x9f2c21]),.088+k*.148,1.224,.034,.146,2.414,.061)
 for(let x of [.075,1.283])timbered(0x862521,x,1.221,.074,.116,2.42,.076)
 for(let y of [.099,.945,2.344]){
  beam(0x88271e,.68,y,.083,1.196,.127,.078)
  beam(bronze,.68,y+.055,.117,1.221,.021,.017)
 }
 for(let s of [-1,1]){
  const x=.68+s*.255
  for(let z of [-1,1]){
   box(0x7e2d21,x,.519+.296*z,.096,.46,.054,.045)
   box(0x7e2d21,x+.202*z,.514,.096,.05,.575,.045)
   orb(gold,.68+s*.576,1.223+1.111*z,.028)
  }
  for(let k=0;k<3;k++)bar(0xe97c44,.68,1.303+.199*k,.071,.68+s*.497,1.591+.199*k,.071,.037,matte)
 }
 cyl(fir,.68,1.758,.089,.313,.081,.313,half)
 band(gold,.68,1.758,.141,.32)
 for(let i=0;i<8;i++){
  const a=i*PI/4
  bar(gold,.68,1.758,.141,.68+.265*sin(a),1.758+.265*cos(a),.141,.024,matte)
 }
 cyl(bronze,.68,1.758,.152,.116,.074,.116,half)
 orb(gold,.68,1.758,.203,.087)
 band(gold,.68,1.584,.222,.157)
 box(dark,1.155,1.101,.127,.113,.246,.042)
 orb(gold,1.155,1.155,.208,.082)
 // As the leaf swings toward the street, the camera sees the inner frame.
 for(let i=0;i<7;i++)timbered(i%2?0x9d4229:0x8f3223,.106+i*.191,1.223,-.049,.188,2.398,.029)
 for(let s of [-1,1])timbered(0x6f2e22,.68+s*.598,1.222,-.067,.124,2.417,.05)
 for(let y of [.098,.951,2.342]){
  beam(0x713222,.68,y,-.071,1.197,.131,.054)
  for(const x of [.138,.39,.962,1.228])orb(bronze,x,y,-.104,.023)
 }
 box(dark,1.153,1.117,-.088,.119,.27,.054)
 orb(0xe1aa5d,1.153,1.153,-.148,.069)
 parent=root


 // The roof is set across the road with a lower cross-gable over the bay.
 // Horizontal tile rows run parallel to each eave, even on the small dormer.
 function roof(x,y,z,w,h,depth,overhang){
  const tilt=atan2(h,w*.5),run=hypot(h,w*.5)+overhang
  for(let s of [-1,1]){
   const a=x+s*(w*.25+.5*overhang*cos(tilt)),b=y+h*.5-overhang*.5*sin(tilt)
   add(cube,tiles,white,a,b,z,depth,.155,run,s*tilt,half)
   for(let t of [-1,1]){
    box(dark,a,b-.089,z+t*depth*.5,run,.183,.154,0,0,-s*tilt)
    box(0xdca262,a,b-.082,z+t*(depth*.5+.08),run,.042,.028,0,0,-s*tilt)
   }
   box(peak,a+s*run*.5*cos(tilt),b-run*.5*sin(tilt),z,.114,.16,depth+.111)
  }
  cyl(peak,x,y+h+.013,z,.116,depth+.244,.116,half)
 }
 function truss(x,y,z,w,h){
  add(gable,stone,cream,x,y,z,w,h,1)
  for(let s of [-1,1]){
   bar(dark,x+s*w*.491,y,z+.038,x,y+h,z+.038,.158)
   bar(oak,x+s*w*.411,y,z+.029,x+s*w*.198,y+h*.49,z+.029,.105)
   timbered(dark,x+s*w*.209,y+h*.263,z+.077,.101,h*.526,.096)
  }
  timbered(dark,x,y+h*.49,z+.031,.124,h*.982,.128)
  beam(dark,x,y+h*.463,z+.056,w*.5,.112,.151)
  beam(dark,x,y,z+.056,w+.067,.166,.144)
  const H=y+h*.351,R=Math.min(.552,w*.112)
  cyl(dark,x,H,z+.119,R+.072,.142,R+.072,half)
  add(post,glass,white,x,H,z+.194,R,.079,R,half)
  band(gold,x,H,z+.242,R)
  for(let i=0;i<8;i++){
   const a=i*PI/4
   bar(0xc98843,x,H,z+.254,x+R*sin(a),H+R*cos(a),z+.254,.029,matte)
  }
  orb(gold,x,H,z+.253,.084)
 }
 place(0,0,0,half)
 roof(0,6.197,0,6.15,2.922,7.764,.479)
 for(let a of [-half,half]){
  place(0,0,0,a);truss(0,6.166,3.485,6.15,2.923)
 }
 place()
 // Projecting upper storey, under-eave braces and the glazed dormer.
 plaster(0xf7c67c,-1.408,4.867,3.153,3.641,2.595,.293)
 for(let x of [-3.15,-1.406,.327]){
  timbered(dark,x,4.865,3.343,.143,2.556,.186)
  bar(oak,x,3.072,3.147,x,3.554,3.497,.128)
 }
 for(let x of [-2.267,-.546]){
  window(x,4.861,3.311,1.117,1.581,false,true)
  for(let s of [-1,1])bar(oak,x+s*.724,5.531,3.347,x+s*.291,6.11,3.347,.096)
 }
 beam(dark,-1.405,3.589,3.335,3.823,.179,.299)
 truss(-1.406,6.17,3.306,3.718,2.269)
 roof(-1.406,6.157,2.104,3.762,2.304,3.337,.246)
 window(1.853,4.858,3.084,1.344,1.713,true,true)
 for(let s of [-1,1])bar(oak,1.853+s*1.314,3.634,3.135,1.853+s*.86,4.024,3.135,.113)
 plaster(cream,1.76,6.651,1.946,1.566,1.232,1.515)
 add(gable,stone,cream,1.76,7.269,2.707,1.566,.978,1)
 roof(1.76,7.242,1.893,1.606,1.051,1.916,.176)
 for(const s of [-1,1])timbered(dark,1.76+s*.694,6.934,2.714,.12,.988,.15)
 window(1.76,6.988,2.71,.84,.792)
 // A stone stack on the far side with paired clay chimney pots.
 plaster(0xb86546,2.416,8.43,-.878,.929,2.761,.74)
 for(let i=0;i<7;i++)for(let j=0;j<3;j++){
  if(r()>.45)plaster(pick([0xd57651,0xa84536,0xc26948]),2.416+(j-1)*.299,8.502+i*.18,-.499,.277,.152,.039)
 }
 for(let j=0;j<3;j++)plaster(j===1?ivory:oak,2.416,9.69+j*.116,-.878,1.164,.111,.875)
 for(let s of [-1,1]){
  const x=2.416+s*.243
  cyl(peak,x,10.148,-.878,.169,.462,.169)
  cyl(0x8c3121,x,10.343,-.878,.208,.104,.208)
  cyl(shade,x,10.399,-.878,.151,.028,.151)
 }
 // Each static material/shape combination is submitted once.
 const color=new T.Color()
 for(let {parent,geo,mat,all} of batches.values()){
  const batch=new T.InstancedMesh(geo,mat,all.length)
  all.forEach(([matrix,rgb],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color.setHex(rgb))})
  batch.castShadow=mat!==glass&&geo!==ball
  batch.receiveShadow=mat!==glass
  parent.add(batch)
 }
 batches.clear()
 return {update(t,night=0,open=0,warm=1,harbor=false){
  tiles.map=harbor?(slate??=harborRoof()):terracotta
  hinge.rotation.y=-1.5*open
  glass.color.setScalar(1-night*.94)
  glass.emissiveIntensity=.048+night*(.461+.669*warm)
  lamp.color.setRGB(1,.78+night*.109+.021*sin(t*4.6),.264+night*.086)
 }}
}
