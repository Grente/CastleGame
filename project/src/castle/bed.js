import * as T from "three"
import {walkSpace,doorway,journal} from './interior.js'

// A stargazer's room. All patterns are drawn locally, the bed linen is a draped mesh.
export function bed(root,panes){
 const pi=Math.PI, tau=pi*2, {sin,cos,pow,abs}=Math, v=(...a)=>new T.Vector3(...a)
 let seed=22914
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296), pick=a=>a[Math.floor(rnd()*a.length)]
 function texture(n,draw,repeat=[1,1]){
  const canvas=document.createElement('canvas'); canvas.width=canvas.height=n
  const c=canvas.getContext('2d'); draw(c,n)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace; map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(...repeat);map.anisotropy=4
  return map
 }
 function grain(c,n,num){
  const d=c.getImageData(0,0,n,n)
  for(let i=0;i<d.data.length;i+=4){
   const w=(rnd()-.5)*num;d.data[i]+=w; d.data[i+1]+=w; d.data[i+2]+=w
  }
  c.putImageData(d,0,0)
 }
 function floral(c,n){
  c.fillStyle='#ffdb98';c.fillRect(0,0,n,n)
  const petal=(x,y,rot,s,col)=>{
   c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s)
   c.fillStyle=col;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-6,-5,-14,-24,0,-37);c.bezierCurveTo(14,-25,6,-6,0,0)
   c.fill();c.stroke();c.beginPath();c.moveTo(0,0);c.lineTo(0,-27);c.stroke();c.restore()
  }
  function flower(x,y,r){
   c.save();c.translate(x,y);c.scale(r,r)
   for(let j=0;j<9;j++)petal(0,0,tau*j/9,1,'#ae5140')
   for(let j=0;j<6;j++)petal(0,0,tau*j/6,.62,'#ec8b53')
   c.fillStyle='#ffc340';c.beginPath();c.arc(0,0,8,0,tau);c.fill();c.stroke();c.restore()
  }
  c.strokeStyle='#703735';c.lineWidth=1.9
  for(let i=-1;i<5;i++)for(let j=-1;j<5;j++){
   c.save();c.translate(64+i*128,64+j*128);if((i+j)%2) c.rotate(pi)
   c.beginPath(); c.moveTo(0,0);c.bezierCurveTo(0,-60,100,-46,128,-128);c.moveTo(0,0);c.bezierCurveTo(-27,69,71,60,54,19);c.bezierCurveTo(48,9,31,21,42,26);c.stroke()
   for(let k=0;k<4;k++)petal(23+k*18,-36-k*10,k%2?.95:-.25,.82,k%2?'#6c7935':'#798e60')
   for(let k=0;k<3;k++)petal(k*15,40,.1+k*.38,.64,'#ae772a')
   flower(0,0,(i+j)%2?.78:1.12)
   for(let k=0;k<4;k++){
    c.fillStyle='#c64254';c.beginPath();c.arc(55+10*sin(k*1.3),-9-11*cos(k*1.3),4,0,tau);c.fill();c.stroke()
   }
   c.restore()
  }
  grain(c,n,26)
 }
 const tex=texture(512,floral,[4,2]), silk=tex.clone();silk.repeat.set(3,1.4);silk.needsUpdate=true
 const stripe=texture(128,(c,n)=>{c.fillStyle='#8f3c8a';c.fillRect(0,0,n,n);c.fillStyle='#fe92ae';c.fillRect(0,0,128,63);grain(c,n,30)},[1,6])
 const timber=texture(256,(c,n)=>{
  c.fillStyle='#daaa8a';c.fillRect(0,0,n,n)
  for(let j=0;j<460;j++){
   const y=rnd()*n,f=rnd()*9
   c.strokeStyle=pick(['#66221230','#60231b38','#ffbe7238','#6d45202b']); c.lineWidth=rnd()*2
   c.beginPath();for(let i=0;i<=16;i++)c.lineTo(i*16,y+sin(i*.785+f)*2+.5*sin(i*2+f))
   c.stroke()
  }
  grain(c,n,22)
 })
 const dots=texture(128,(c,n)=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,1],[.27,.75],[.67,.19],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,n,n)
 })
 const phong=(o={})=>new T.MeshPhongMaterial(o)
 const gold=phong({specular:0xffd172,shininess:32}),mat=phong({specular:0x19131c,shininess:16}), wood=phong({specular:0x42281c,map:timber}),
 cloth=phong({map:tex,side:T.DoubleSide}),roll=phong({map:silk}),fur=phong({map:stripe}), glac=phong({specular:0xffffff,shininess:65}),
 lum=new T.MeshBasicMaterial(),shade=new T.MeshBasicMaterial({map:dots,transparent:true,depthWrite:false,opacity:.79})
 const amber=0xd88b28, shine=0xffdc71, ochre=0xb86a1f,cocoa=0x672b25,plum=0x3c1d2c
 const axis=v(0,1,0)
 const boxG=new T.BoxGeometry(), sphere=new T.SphereGeometry(1,18,12),beadG=new T.SphereGeometry(1,7,5),cyl=new T.CylinderGeometry(1,1,1,14),wire=new T.CylinderGeometry(1,1,1,6),circle=new T.TorusGeometry(1,.053,6,26),plane=new T.PlaneGeometry()
 const batches=new Map()
 const jewels=[0xd53565,0x4dcdc5,0xffbb41,0x708edd,0x966ac6]
 function put(geo,material,col,p,s,rot){
  const k=geo.id+'-'+material.id
  if(!batches.has(k)) batches.set(k,{geo,material,items:[]})
  const q=rot?.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...(rot||[0,0,0])))
  batches.get(k).items.push([new T.Matrix4().compose(v(...p),q,v(...s)),new T.Color(col)])
 }
 const block=(col,x,y,z,w,h,d,r,m=wood)=>put(boxG,m,col,[x,y,z],[w,h,d],r)
 const orb=(col,x,y,z,w,h=w,d=w,m=mat,r)=>put(sphere,m,col,[x,y,z],[w,h,d],r)
 const bead=(col,x,y,z,s,h=s,m=gold)=>put(beadG,m,col,[x,y,z],[s,h,s])
 const rod=(col,a,b,w,m=gold,g=cyl)=>{
  const start=v(...a),end=v(...b),dir=end.clone().sub(start)
  put(g,m,col,start.lerp(end,.5).toArray(),[w,dir.length(),w],new T.Quaternion().setFromUnitVectors(axis,dir.normalize()))
 }
 const pin=(col,a,b,w=.005,m=gold)=>rod(col,a,b,w,m,wire)
 function loop(x,y,z,r,col=shine,rx=0,ry=0,rz=0,m=gold){put(circle,m,col,[x,y,z],[r,r,r],[rx,ry,rz])}
 const contact=(x,y,z,w,d)=>put(plane,shade,0x260e18,[x,y,z],[w, d,1],[-pi/2,0,0])
 function glow(x,y,z,w,c,o){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:dots,color:c,blending:T.AdditiveBlending,transparent:true,opacity:o,depthWrite:false}))
  sprite.position.set(x,y,z);sprite.scale.set(w,w,1);root.add(sprite);return sprite
 }
 function meshGrid(n,m,point){
  const geo=new T.PlaneGeometry(1,1,n,m),p=geo.attributes.position
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++) p.setXYZ(j*(n+1)+i,...point(i/n,j/m))
  geo.computeVertexNormals()
  return geo
 }
 // Paneled walls, a library and an arched window.
 block(0x413056,0,2.25,-2.33,12,5,.15)
 block(0x372250,-3.04,2.25,1.412,.15,5,8.57)
 block(0x2c1c32,0,4.42,.5,12,.1,10)
 for(let i=-11;i<22;i++)block(i%4===2?0x8a4c37:0x774430,0,-.05,i*.27,12,.09,.266)
 // Antique rug
 block(0x6f2431,0,.007,.07,4.95,.016,4.3,undefined,mat)
 for(let i=0;i<3;i++){
  const b=i*.06,c=[ochre,0x213854,0xe59f44][i]
  for(const j of [-1,1]){
   block(c,0,.019,j*(2.13-b)+.07,4.93-2*b,.006,.026)
   block(c,j*(2.45-b),.019,.07,.026,.006,4.26-2*b)
  }
 }
 for(let i=-23;i<=23;i++){
  block(0xd7913d,i*.1,.02,1.93,.07,.015,.07,[0,pi/4,0],mat)
  pin(0xe7b578,[i*.102,.016,2.21],[i*.102+.03*sin(i),.017,2.37],.012,mat)
 }
 const colors=[0x215b67,0x2d4e7f,0x6a365d,0x723126,0xa34536,0x72522a,0x344139,0x1d7772,0x633838]
 function bottle(x,y,z,s){
  const col=pick(jewels)
  orb(col,x,y+s*.8,z,s*.55,s*.8,s*.55,glac)
  rod(col,[x,y+1.15*s,z],[x,y+2*s,z],.195*s,glac)
  rod(amber,[x,y+1.89*s,z],[x,y+2.14*s,z],.255*s)
  bead(shine,x,y+2.23*s,z,.15*s)
  loop(x,y+.78*s,z,s*.56,shine,pi/2)
 }
 for(let a=0;a<4;a++){
  const x=-2.03+a*1.72,z=-2.13
  block(0x341f29,x,1.94,z,1.73,4,.14)
  for(let j=-1;j<=1;j+=2){
   block(0x865038,x+.84*j,1.94,-1.945,.094,4,.47)
   block(ochre,x+.84*j,1.94,-1.7,.025,4,.027)
  }
  for(let j=0;j<7;j++){
   const y=.23+.53*j
   block(0x885333,x,y,-1.925,1.66,.079,.45)
   block(0xe89a47,x,y+.005,-1.691,1.675,.018,.019)
   let u=x-.76
   while(u<x+.66){
    if(rnd()<.13&&u<x+.38){
     bottle(u+.13,y+.046,-1.88,.13+rnd()*.063);u+=.28; continue
    }
    let w=.06+rnd()*.071,h=.29+rnd()*.158,z=-1.78+rnd()*.047
    const t=u+w/2
    block(pick(colors),t,y+.04+h*.5,z-.135,w-.004,h,.27,undefined,mat)
    block(amber,t,y+.08,z,w-.01,.012,.009,undefined,gold)
    block(amber,t,y+h-.01,z,w-.01,.01,.009,undefined,gold)
    if(rnd()<.65)block(0xe5c27c,t,y+h*.655,z,w*.6,.024,.009,undefined,mat)
    u+=w
   }
  }
 }
 // The spines sit in shadow beneath the lip of each shelf.
 const shelfShade=texture(128,(c,n)=>{
  const g=c.createLinearGradient(0,0,0,n)
  g.addColorStop(0,'#1a0f18e0');g.addColorStop(.42,'#1a0f182e');g.addColorStop(.75,'#200a1009');g.addColorStop(1,'#200a1094')
  c.fillStyle=g;c.fillRect(0,0,n,n)
 })
 const aged=new T.MeshBasicMaterial({map:shelfShade,transparent:true,depthWrite:false})
 for(let a=0;a<4;a++)for(let j=0;j<7;j++)put(plane,aged,0xffffff,[-2.03+a*1.72,.495+.53*j,-1.705],[1.594,.462,1])
 // Keep the procedural fabrics stable after replacing the painted sky.
 for(let i=0;i<540;i++)rnd()
 const win=panes
 const wz=.6,wy=2.18
 put(new T.CircleGeometry(1.055,54),win,0xffffff,[-2.937,wy,wz],[1,1,1],[0,pi/2,0])
 const dayGlass=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(256,(c,n)=>{
  const g=c.createLinearGradient(0,0,n,n)
  g.addColorStop(0,'#86caff');g.addColorStop(.41,'#ffeeaf');g.addColorStop(.63,'#ffffee');g.addColorStop(1,'#ffbd74')
  c.fillStyle=g;c.fillRect(0,0,n,n);grain(c,n,18)
 })})
 put(new T.CircleGeometry(1.055,54),dayGlass,0xffffff,[-2.933,wy,wz],[1,1,1],[0,pi/2,0])
 for(const r of [1.09,1.014,.82,.35])loop(-2.91,wy,wz,r,r===1.014?plum:amber,0,pi/2)
 for(let j=0;j<12;j++){
  let a=j*tau/12,b=(j+.5)*tau/12
  pin(plum,[-2.89,wy+.35*cos(a),wz+.35*sin(a)],[-2.89,wy+cos(a),wz+sin(a)],.02)
  bead(shine,-2.857,wy+.82*cos(b),wz+.82*sin(b),.05)
 }
 const daylight=glow(-2.79,wy,wz,3.95,0xffd287,.47)
 const velvet=phong({color:0x87314c,side:T.DoubleSide,specular:0x6f4a59,shininess:9})
 for(const s of [-1,1]){
  const curtain=(u,w)=>[-2.798+.056*sin(u*36+w*2),3.99-w*3.89,wz+s*(.48+.69*sin(w*3)+u*(1.21-.55*sin(w*3)))]
  put(meshGrid(48,19,curtain),velvet,0xffffff,[0,0,0],[1,1,1])
  for(let i=0;i<16;i++)rod(shine,curtain(i/16,.543),curtain((i+1)/16,.543),.013)
  for(let i=0;i<27;i++)rod(amber,curtain(.014,i/27),curtain(.014,(i+1)/27),.012)
 }
 // Carved bed. The layered arch is edged in gilt beads.
 block(0x6c3225,0,.356,0,2.055,.36,2.734)
 block(amber,0,.28,0,2.069,.04,2.77)
 block(shine,0,.448,0,2.08,.035,2.781)
 contact(0,.04,0,3.48,4.42)
 for(const x of [-1.032,1.032]) for(const z of [-1.346,1.612]){
  const top=z<0?1.79:.595
  if(z>0){
   rod(amber,[x,.249,1.268],[x,.249,z],.043)
   rod(amber,[x,.304,1.268],[x,.304,z],.021)
   contact(x,.036,z,.42,.49)
  }
  rod(amber,[x,.04,z],[x,top,z],.074)
  for(const y of [.09,.49,top-.14,top]) {
   rod(shine,[x,y-.024,z],[x,y+.024,z],.097);bead(ochre,x,y+.04,z,.087,.042)
  }
  orb(shine,x,top+.087,z,.084,.113,.084,gold)
  bead(0x75f2cc,x,top+.186,z,.043,.068,glac)
 }
 const crown=x=>2.062-.388*x*x
 const arch=meshGrid(44,1,(u,w)=>[2*u-1,(1-w)*crown(2*u-1)+w*.401,-1.34])
 put(arch,gold,0xcf7b24,[0,0,0],[1,1,1])
 for(let i=0;i<44;i++){
  let x=i/22-1,b=x+1/22
  for(const [o,w,c] of [[0,.036,shine],[.121,.022,shine],[.163,.015,0x79362b]]){
   pin(c,[x,crown(x)-o,-1.316],[b,crown(b)-o,-1.316],w)
  }
  bead(shine,x+.022,crown(x+.022)-.068,-1.31,.023,.038)
 }
 loop(0,1.56,-1.302,.243,shine)
 for(let i=0;i<32;i++){
  const a=i*tau/32,d=i%2?.222:.35
  pin(shine,[.1*sin(a),1.56+.1*cos(a),-1.306],[d*sin(a),1.56+d*cos(a),-1.305],.011)
 }
 orb(0x32b2b4,0,1.56,-1.27,.115,.115,.057,glac);loop(0,1.56,-1.233,.12,shine)
 // Hand-fitted mattress and a floral counterpane with a pleated, weighted edge.
 block(0xffe4bf,0,.608,0,1.99,.244,2.675,undefined,mat)
 orb(0xf8d597,0,.696,-.871,.978,.131,.566)
 const blanket=(u,t)=>{
  const a=(u-.5)*2,j=Math.max(0,abs(a)-.716)/.284,b=Math.max(0,t-.882)/.118,x=Math.sign(a)*(j>0?.973+.15*sin(j*1.49):abs(a)*1.358),z=-.52+2.117*t
  const f=sin(z*14+u*4)+.45*sin(z*29+u*8)+.29*sin(z*22-u*15)
  return [x+Math.sign(a)*.034*j*f,.881-.064*a*a-.496*j*j-.365*b*b+.269*j*j*b*b+.021*f+.017*sin(u*38+z*3)+.036*sin(x*5.5+t*5),z-.105*b*b+.027*sin(u*11)+.037*b*sin(u*37)]
 }
 put(meshGrid(74,56,blanket),cloth,0xffffff,[0,0,0],[1,1,1])
 for(let i=0;i<62;i++){
  for(const t of [0,.046,.938,1])pin(t===0||t===1?0x943f3b:shine,blanket(i/62,t),blanket((i+1)/62,t),.014)
 }
 function tassel(x,y,z,h){
  bead(shine,x,y,z,.025,.026);bead(0xb04737,x,y-.043,z,.021,.034,mat)
  for(let k=-1;k<=1;k++)pin(k===0?0xd97241:0x933231,[x,y-.05,z],[x+.013*k+.009*sin(z*17),y-h,z+.013*k],.014,mat)
 }
 for(let i=0;i<32;i++){
  let [x,y,z]=blanket(i/31,1);tassel(x,y,z+.023,.115+.02*cos(i))
 }
 for(const u of [0,1]) for(let i=0;i<34;i++){
  const b=blanket(u,i/34)
  pin(0x993333,b,blanket(u,(i+1)/34),.018)
  if(i%2===0) tassel(...b,.134)
 }
 // Plump pillows and a cylindrical bolster with gimp bindings.
 for(const x of [-.47,.47]){
   orb(0xfff2cb,x,1.137,-1.061,.57,.396,.207,mat,[-.32,0,x*.25])
   orb(0xffffff,x,1.12,-.954,.52,.372,.219,roll,[-.32,0,x*.25])
 }
 rod(0xffffff,[-.85,.967,-.666],[.85,.967,-.666],.178,roll,new T.CylinderGeometry(1,1,1,32))
 for(const side of [-1,1]){
  orb(0x9d3541,side*.845,.967,-.666,.047,.178,.178)
  for(const u of [.735,.78,.844])loop(u*side,.967,-.666,.178,shine,0,pi/2)
  bead(shine,.885*side,.967,-.666,.052)
  tassel(.888*side,.969,-.666,.176)
 }
 // A striped velveteen rabbit, with floppy ears and sewn features.
 const bx=.31, by=1.101, bz=.865
 contact(bx,.926,bz,.92,.68)
 orb(0xffffff,bx,by,bz,.188,.236,.155,fur,[-.17,.25,-.12])
 for(const j of [-1,1]){
  orb(0xffffff,bx+.174*j,by+.016,bz+.053,.068,.146,.065,fur,[.27,0,j*.54])
  orb(0xd56f97,bx+.136*j,by-.14,bz+.143,.097,.083,.131,mat,[-.3,0,.08])
  orb(0xffe3bf,bx+.136*j,by-.128,bz+.257,.058,.047,.019)
  orb(0xb25797,bx+.12*j-.015,by+.437,bz-.04,.072,.208,.061,mat,[.04,0,-j*.28])
  orb(0xffabb3,bx+.12*j-.015,by+.437,bz+.006,.036,.167,.023,mat,[.04,0,-j*.28])
 }
 orb(0xcc6594,bx-.006,by+.249,bz,.21,.185,.16)
 for(const j of [-1,1]){
  const x=bx+.089*j+.012
  orb(0x291b31,x,by+.264,bz+.143,.024,.029,.018,glac)
  bead(0xffffff,x+.007,by+.274,bz+.162,.007,.007,lum)
  orb(0xff98a1,x+j*.033,by+.222,bz+.129,.036,.019,.012)
 }
 orb(0xffe6c5,bx+.022,by+.213,bz+.149,.081,.057,.043)
 bead(0x823754,bx+.026,by+.228,bz+.19,.026,.016,mat)
 for(const j of [-1,1]){
  pin(0x4c153b,[bx+.026,by+.228,bz+.191],[bx+.026,by+.21,bz+.195],.003,mat)
  pin(0x4c153b,[bx+.026,by+.21,bz+.195],[bx+.026+j*.026,by+.216,bz+.192],.003,mat)
 }
 for(const j of [-1,1])orb(0x3699a1,bx+.022+j*.05,by+.122,bz+.157,.058,.038,.024,mat,[0,0,.27*j])
 bead(amber,bx+.021,by+.122,bz+.181,.028)
 // Leather-bound folios stacked beside the bed.
 function stack(x,z,count,y=.03){
  contact(x,y+.002,z,.881,.91)
  for(let i=0;i<count;i++){
   const t=(rnd()-.5)*.73,w=.38+rnd()*.17,d=.32+rnd()*.09,h=.048+rnd()*.048,c=pick(colors)
   const a=x+.065*sin(i*21),b=z+.035*cos(i*8)
   const book=(col,u,l,m,ww,hh,dd,material=mat)=>block(col,a+u*cos(t)+m*sin(t),y+l,b-u*sin(t)+m*cos(t),ww,hh,dd,[0,t,0],material)
   book(0xe8c288,0,h*.5,0,w-.024,h-.017,d-.02)
   book(c,0,h*.5,d*.5,w,h,.028)
   for(let j of [.006,h-.006])book(c,0,j,0,w,.012,d)
   for(let u of [-.41,-.33,.33,.41])book(amber,u*w,h*.5,d*.5,.011,h+.009,.031,gold)
   book(ochre,0,h*.5,d*.5,.112,h*.51,.031,gold)
   book(shine,0,h+.001,0,w*.8,.003,d*.8,gold)
   book(c,0,h+.004,0,w*.76,.003,d*.77)
   book(ochre,0,h+.006,0,w*.306,.003,d*.202,gold)
   book(shine,0,h+.006,-d*.172,w*.414,.002,.007,gold)
   book(shine,0,h+.006,d*.172,w*.414,.002,.007,gold)
   for(const side of [-1,1])for(const k of [-1,1])book(amber,side*w*.416,h+.005,k*d*.401,.033,.006,.036,gold)
   y+=h+.009
  }
  return y
 }
 stack(1.45,.62,9);stack(1.5,1.245,5)
 stack(-1.48,1.1,9);stack(-1.38,1.57,4);stack(-2.21,1.58,7)
 stack(2.08,-1.062,14);stack(2.68,-.809,7)
 // Nightstand with brass-and-glass orrery lamp.
 function chest(x,y,z){
  contact(x,.037,z,1.671,1.5)
  block(cocoa,x,y*.5,z,.84,y,.7);block(amber,x,y-.07,z,.88,.05,.74)
  block(0x8f5741,x,y,z,.924,.096,.78)
  for(const k of [-1,1]){
   rod(ochre,[x+.405*k,.05,z+.381],[x+.405*k,y-.068,z+.381],.027)
   for(let i=0;i<12;i++)bead(shine,x+.405*k,.071+y*.071*i,z+.381,.021,.029)
  }
  for(let j=0;j<3;j++){
   let h=(j+.48)*(y-.09)/3
   block(ochre,x,h,z+.353,.78,(y-.14)/3,.029)
   block(0xa7573d,x,h,z+.371,.746,(y-.22)/3,.019)
   for(const s of [-1,1])bead(shine,x+s*.186,h,z+.405,.036,.032)
  }
 }
 chest(1.644,.796,-.986);chest(-1.681,.94,-.91);chest(-2.29,.879,-.07)
 const lx=1.569,ly=1.725,lz=-1.02
 rod(ochre,[lx,.84,lz],[lx,ly-.135,lz],.057)
 for(const [h,w,d] of [[.883,.219,.038],[.946,.144,.06],[1.11,.104,.17],[1.31,.136,.039],[1.366,.099,.056],[2.035,.114,.051],[2.145,.042,.085]]){
  orb(shine,lx,h,lz,w,d,w,gold)
 }
 const glass=phong({transparent:true,opacity:.36,emissive:0xf89435,specular:0xffedd2,shininess:9,depthWrite:false})
 orb(0xffdda3,lx,ly,lz,.302,.302,.302,glass)
 orb(0xffefb9,lx,ly,lz,.225,.227,.225,lum)
 for(let j=0;j<5;j++) loop(lx,ly,lz,.315,amber,0,j*pi/5,.3)
 for(const h of [-.183,0,.183]){
  const r=Math.sqrt(.319*.319-h*h)
  loop(lx,ly+h,lz,r,shine,pi/2)
  for(let j=0;j<20;j++)bead(pick(jewels),lx+r*sin(j*pi/10),ly+h,lz+r*cos(j*pi/10),.029,.029,glac)
 }
 for(let j=0;j<10;j++){
  const a=tau*j/10,b=tau*(j+1)/10
  for(let k=0;k<8;k++){
   const t=k/8,u=a+(b-a)*t
   bead(k===4?0xf95663:0xffe39d,lx+.324*sin(u),ly-.04-.108*sin(t*pi),lz+.324*cos(u),.016,k===4?.041:.016,k===4?glac:gold)
  }
 }
 const aura=glow(lx+.164,ly+.041,lz+.211,1.42,0xffab42,.61)
 bottle(1.883,.846,-.763,.105)
 const leftY=stack(-1.678,-.94,6,.993)
 bottle(-1.671,leftY,-.933,.127)
 // Peacock quills with individual filaments, overlapping eye spots in relief.
 function feather(x,y,z,len,lean){
  const p=(t,w=0,f=0)=>[x+t*len*lean+w*.8+f*.6,y+t*len-.025*w*lean,z+sin(t*2.4)*.16-w*.6+f*.8]
  for(let j=0;j<12;j++)pin(0xcaac5e,p(j/12),p((j+1)/12),.007)
  for(let i=0;i<45;i++){
   const t=.12+.78*i/45
   const w=(.047+.047*t+.02*sin(i*1.494))*len
   for(const s of [-1,1]){
    pin(pick([0x33756a,0x285e6d,0x579940,0x2e7664,0x125255]),p(t),p(t+.086,s*w),.006,mat)
    pin(i%2?0x127671:0x299981,p(t+.008),p(t+.089,s*w*.881),.004,mat)
   }
  }
  const r=[0,.637,-lean*.83]
  for(const [d,w,h,c] of [[.012,.112,.163,0x399777],[.036,.091,.122,0xc9af3d],[.055,.076,.095,0x23bfd0],[.074,.055,.061,0x203587],[.09,.033,.042,0x17144d]]){
   const a=p(.879-.63*d,.002,d)
   orb(c,...a,w*len,h*len,.019,mat,r)
  }
 }
 for(const [x,y,z] of [[1.645,.033,.16],[-2.22,.931,-.067],[2.85,.033,-1.235]]){
  bottle(x,y,z,.246)
  for(let i=0;i<3;i++)feather(x,y+.425,z,1.02-.14*abs(i-1),-.322+i*.29)
 }
 // Astronomer's tools, braids of glass ornaments, crystal drops and motes.
 const ax=-1.91,ay=1.25,az=.709
 for(let j=0;j<3;j++){
  const a=j*tau/3
  rod(ochre,[ax+.302*sin(a),.04,az+.302*cos(a)],[ax,ay-.168,az],.036,wood)
 }
 orb(0x255478,ax,ay,az,.234,.234,.234,glac)
 rod(amber,[ax-.22,ay-.46,az],[ax+.22,ay+.46,az],.013)
 loop(ax,ay,az,.431,amber)
 loop(ax,ay,az,.277,shine,0,1.141,-.3)
 loop(ax,ay,az,.31,amber,pi/2,0,-.34)
 loop(ax,ay,az,.401,shine,1.013,0,.66)
 bead(shine,ax+.235,ay+.48,az,.051)
 const newGem=new T.OctahedronGeometry(1); for(let j=0;j<11;j++){
  const x=-2.6+.658*j,z=-1.48+.109*sin(j*12),y=2.18+.94*rnd()
  pin(0xe8ae61,[x,4.3,z],[x,y,z],.004)
  for(let i=0;i<10;i++){
   bead(pick(jewels),x,y+.092*i,z,.027,i%3?.031:.058,glac)
  }
  const r=.078+.066*rnd()
  loop(x,y,z,r,shine,0,j*.436)
  put(newGem,glac,pick(jewels),[x,y-r*1.56,z],[r*.546,r*.934,r*.546])
 }
 for(let j=0;j<106;j++){
  const t=j/105
  bead(j%4===0?0xffce76:0xd8963a,-2.7+6*t,2.99-.645*abs(sin(t*tau)),-1.37,.022,j%4===0?.046:.019,j%4===0?lum:gold)
 }
 // The far wall is open only at the stair doorway. A small desk beside the
 // bedside stacks keeps the book visible on approach from the landing.
 const door=doorway(root,1.95,5.233,true)
 const turnPage=journal(root,2.014,.873,.72,-.34)
 block(cocoa,2.21,.836,.665,.784,.071,.795)
 block(ochre,2.21,.775,.665,.747,.049,.773)
 contact(2.245,.031,.655,1.13,1.274)
 for(let x of [1.918,2.514])for(let z of [.354,.983]){
  rod(cocoa,[x,.036,z],[x,.811,z],.046,wood)
  bead(ochre,x,.181,z,.061,.069)
 }
 block(0x392349,4.805,2.2,1.6,.19,4.5,7.94)
 block(0x35284e,-.88,2.2,5.51,4.27,4.5,.184)
 block(0x35284e,3.748,2.2,5.51,2.19,4.5,.184)
 block(0x35284e,1.95,3.425,5.51,1.415,2.15,.184)
 for(let j=0;j<6;j++){
  const z=-1.87+j*1.412
  block(cocoa,4.661,2.21,z,.149,4.387,.132)
  block(amber,4.576,2.21,z,.026,4.386,.026)
  block(plum,.884,4.34,z,7.606,.117,.144)
  if(j>0&&j<5){
   const k=z-.712
   block(0x162f54,4.61,1.956,k,.065,1.88,.989,undefined,mat)
   for(let h of [1.017,2.87])block(ochre,4.542,h,k,.065,.048,1.057)
   for(let u of [-1,1])block(ochre,4.542,1.941,k+u*.481,.065,1.899,.049)
   for(let r of [.252,.37])loop(4.535,1.932,k,r,amber,0,pi/2)
   for(let i=0;i<6+j;i++){
    const a=i*tau/(6+j),b=a+tau*(2+j)/(6+j)
    const spot=t=>[4.488,1.932+.356*sin(t),k+.356*cos(t)]
    bead(shine,...spot(a),.031,.031,lum)
    pin(amber,spot(a),spot(b),.007)
   }
   for(let h of [1.274,2.603])bead(shine,4.507,h,k,.037,.071)
  }
 }
 for(let x of [-2.76,-1.355,.63,3.061,4.49])block(cocoa,x,2.192,5.344,.154,4.38,.149)
 for(let y of [.23,3.261,4.017]){
  block(0x733730,4.583,y,1.571,.127,.121,7.742)
  if(y>3)block(0x733730,.839,y,5.256,7.49,.121,.122)
 }
 // Recessed writing cabinet and an orrery at the west end of the gallery.
 chest(-2.129,.796,4.987)
 chest(4.197,.622,4.999)
 stack(-2.28,4.966,3,.854)
 bottle(-1.876,.869,4.908,.205)
 orb(0x3796a4,4.17,1.135,4.984,.199,.199,.199,glac)
 for(let k=0;k<5;k++)loop(4.17,1.135,4.984,.32,shine,k*.606,k*.628)
 rod(ochre,[4.17,.648,4.984],[4.17,.964,4.984],.049)
 rod(amber,[4.17,.693,4.984],[4.17,.745,4.984],.204)
 const nightAlcove=panes
 put(new T.CircleGeometry(.871,42),nightAlcove,0xffffff,[-.259,1.981,5.298],[1,1,1],[0,pi,0])
 put(new T.CircleGeometry(.871,42),dayGlass,0xffffff,[-.259,1.981,5.293],[1,1,1],[0,pi,0])
 for(let r of [.911,.833,.721])loop(-.259,1.981,5.266,r,amber)
 for(let i=0;i<12;i++){
  let a=i*pi/6
  pin(plum,[-.259,1.981,5.251],[-.259+.85*cos(a),1.981+.85*sin(a),5.251],.012)
  bead(shine,-.259+.721*cos(a),1.981+.721*sin(a),5.222,.033)
 }
 glow(-.259,1.981,5.231,2.14,0xffcc69,.08)
 for(const {geo,material,items} of batches.values()){
  const m=new T.InstancedMesh(geo,material,items.length)
  for(let i=0;i<items.length;i++){
   m.setMatrixAt(i,items[i][0]);m.setColorAt(i,items[i][1])
  }
  m.castShadow=!material.transparent&&material!==lum&&material!==win&&material!==glac&&material!==gold
  m.receiveShadow=material!==lum&&material!==win
  root.add(m)
 }
 const dust=new T.BufferGeometry()
 const dustV=new Float32Array(144*3)
 for(let i=0;i<144;i++){
  dustV[3*i]=rnd()*5-2.5;dustV[3*i+1]=rnd()*3+.25;dustV[3*i+2]=rnd()*3.3-1.2
 }
 dust.setAttribute('position',new T.BufferAttribute(dustV,3))
 const specks=new T.Points(dust,new T.PointsMaterial({map:dots,size:.026,transparent:true,opacity:.71,blending:T.AdditiveBlending,depthWrite:false,color:0xffda8a}))
 root.add(specks)
 const skyLight=new T.HemisphereLight(0xffdbbd,0xb487a3,1.19)
 const sun=new T.DirectionalLight(0xffd39e,1.49)
 sun.position.set(3.2,5,3.34); sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-3.6,right:3.6,top:3.6,bottom:-3.6,near:1,far:14})
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.013;sun.shadow.bias=-.00025;sun.shadow.camera.updateProjectionMatrix()
 const lamp=new T.PointLight(0xffab4a,4.3,4.35,1.71);lamp.position.set(lx,ly,lz)
 const blue=new T.PointLight(0x8cd6fe,6,5.66,1.77);blue.position.set(-2.45,2.31,.59)
 const landing=new T.PointLight(0xffd394,4.26,6.12,1.63)
 landing.position.set(1.36,2.85,3.76)
 root.add(lamp,blue,sun,skyLight,landing)
 return {
  walk:walkSpace('bed'),
  views:{bed:{eye:[3.25,2.46,4.3],at:[0,1.05,0],fov:36}},
  update(t,night=0,doorOpen=0,bookOpen=0){
   door(doorOpen);turnPage(bookOpen,t)
   aura.material.opacity=.55+.039*sin(t*3.59)+night*.14
   specks.position.set(.039*sin(t*.5),.11*sin(.35*t),.068*cos(.41*t))
   specks.rotation.y=t*.029
   lamp.intensity=4.31+.1*sin(3.59*t)+night*1.15
   sun.intensity=1.89-night*1.35;skyLight.intensity=1.29-.5*night
   dayGlass.opacity=.035*(1-night)
   daylight.material.opacity=.115-night*.06
   daylight.material.color.setRGB(1-.67*night,.65-.23*night,.34+.66*night)
   blue.intensity=9.81-night*5.58;blue.color.setRGB(1-.76*night,.664-night*.19,.39+night*.61)
  }
 }
}
