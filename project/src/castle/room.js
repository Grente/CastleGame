import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {walkSpace,doorway,journal,landing} from './interior.js'
export function room(root,panes){
 const pi=Math.PI, sin=Math.sin,cos=Math.cos, V=T.Vector3,TAU=pi*2,white=0xffffff;
 let seed=4319;
 const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296), pick=a=>a[Math.floor(R()*a.length)],mix=(a,b,u)=>a+(b-a)*u;
 const tex=(draw,w=512,h=w)=>{const c=document.createElement('canvas'); c.width=w;c.height=h;draw(c.getContext('2d'),w,h); const m=new T.CanvasTexture(c);m.wrapS=m.wrapT=T.RepeatWrapping;m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;return m};
 const grained=(type)=>tex((ctx,w,h)=>{
  ctx.fillStyle='#f4f0e8';ctx.fillRect(0,0,w,h);
  let wood=type==='wood',cloth=type==='cloth', plaster=type==='plaster';
  for(let i=0;i<(wood?1000:22000);i++){
    ctx.fillStyle=ctx.strokeStyle=R()<.34?'#fffbe926':'#34211f1b';
    let x=R()*w,y=R()*h,d=R()**5*35+1;
    if(wood){
      let a=R()*2.8;
      ctx.lineWidth=R()**3*4+.5;ctx.beginPath();
      for(let j=-100;j<450;j+=9)ctx.lineTo(x+j,y+sin(j*.024)*a+cos((x+j)*.019+y*.03)*5+R());
      ctx.stroke();
    }else{
      ctx.beginPath();ctx.ellipse(x,y,d,d*(.1+R()*.85),R()*3,0,TAU);ctx.fill();
    }
  }
  if(cloth)for(let i=0;i<w;i+=4){ctx.fillStyle='#37191127';ctx.fillRect(i,0,1,h);ctx.fillRect(0,i,w,1)}
  if(!wood){ctx.fillStyle=plaster?'#fff5e1d6':cloth?'#fef9e686':'#f7ebe123';ctx.fillRect(0,0,w,h)}
  let b=ctx.getImageData(0,0,w,h);
  for(let i=0;i<b.data.length;i+=4){
   let n=(R()-.5)*(wood?25:plaster?16:47);for(let j=0;j<3;j++)b.data[i+j]+=n;
  }
  ctx.putImageData(b,0,0)
 })
 const wood=grained('wood'),stone=grained('stone'),cloth=grained('cloth');
 const radial=tex(g=>{let grad=g.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'#fff');grad.addColorStop(.48,'#ffffff96');grad.addColorStop(1,'#ffffff00');g.fillStyle=grad;g.fillRect(0,0,128,128)},128)
 const phong=(map,shininess=5,specular=0x17140e)=>new T.MeshPhongMaterial({map,vertexColors:true,shininess,specular,side:T.DoubleSide});
 const plaster=phong(grained("plaster")), W=phong(wood),S=phong(stone),P=phong(null),F=phong(cloth),G=phong(null,36,0x857151),I=phong(stone,19,0x5d5044);
 const basic=p=>new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,...p}), A=basic({transparent:true,map:radial,opacity:.78,depthWrite:false}),H=basic({map:radial,transparent:true,opacity:.65,depthWrite:false,blending:T.AdditiveBlending}),L=basic({}),E=basic({}),D=basic({});
 let buffers=new Map();
 function shape(geo,x,y,z,c,m=P,rot=[],tx=1,ty=1){
  if(rot.isQuaternion)geo.applyQuaternion(rot);else{if(rot[0])geo.rotateX(rot[0]);if(rot[1])geo.rotateY(rot[1]);if(rot[2])geo.rotateZ(rot[2])}
  geo.translate(x,y,z)
  let b=buffers.get(m);
  if(!b)buffers.set(m,b={p:[],n:[],u:[],c:[],idx:[]});
  const i0=b.p.length/3,att=geo.attributes,uv=att.uv.array,n=att.normal.array,p=att.position.array,clr=new T.Color(c);
  if(geo.index)for(let i of geo.index.array)b.idx.push(i+i0);
  else for(let i=0;i<p.length/3;i++)b.idx.push(i+i0)
  const shift=(m===W||m===I||m===S||m===F||m===plaster)?R():0;
  for(let i=0,a=0;i<p.length;i+=3,a+=2){
   b.p.push(p[i],p[i+1],p[i+2]);b.n.push(n[i],n[i+1],n[i+2]);b.u.push(uv[a]*tx+shift,uv[a+1]*ty+shift)
   let v=1;
   if(m.isMeshPhongMaterial){
    v=(1-.27*Math.max(0,-n[i+1]))*(.75+.25*Math.min(1,Math.abs(p[i+1])*3))*(.75+.25*Math.min(1,(p[i+2]+4)*3));
   }
   b.c.push(clr.r*v,clr.g*v,clr.b*v)
  }
 }
 function box(x,y,z,w,h,d,c,m=W,r=0,rot=[]){
   shape(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,c,m,rot,m===W?.35+w*.55:m===S?1+w*.45:1,m===W?.18+h*.43:m===S?1+h*.53:1);
 }
 function ball(x,y,z,w,h,d,c,m=P,rot=[],n=12){shape(new T.SphereGeometry(1,n,n*.7|0).scale(w,h,d),x,y,z,c,m,rot)}
 function cyl(x,y,z,r,h,c,m=P,rb=r,n=16,rot=[]){shape(new T.CylinderGeometry(r,rb,h,n),x,y,z,c,m,rot)}
 function rod(a,b,r,c,m=P,rEnd=r,n=8){
   let A=new V(...a),B=new V(...b),q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),B.clone().sub(A).normalize()),M=A.clone().lerp(B,.5);
   cyl(M.x,M.y,M.z,rEnd,A.distanceTo(B),c,m,r,n,q)
 }
 function pipe(pts,r,c,m=P,n=16,seg=6){shape(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new V(...v))),n,r,seg),0,0,0,c,m)}
 function ring(x,y,z,r,s,c,m=P,rot=[pi/2],n=24){shape(new T.TorusGeometry(r,s,6,n),x,y,z,c,m,rot)}
 function shade(x,y,z,w,d,a=A,c=0x22101a,rot=[-pi/2]){shape(new T.PlaneGeometry(w,d),x,y,z,c,a,rot)}
 function jar(x,y,z,r,h,c,m=G,type=0){
  const prof=[[[0,0],[.52,0],[.56,.06],[.9,.25],[1,.48],[.91,.67],[.48,.82],[.42,.93],[.52,.94],[.53,1],[.33,1],[.31,.76],[0,.74]],
  [[0,0],[.94,0],[1,.06],[1,.62],[.39,.73],[.31,.92],[.41,.94],[.39,1],[.23,1],[.2,.8],[0,.8]],
  [[0,0],[.65,0],[.92,.12],[1,.94],[1,1],[.91,1],[.86,.18],[0,.16]],
  [[0,0],[.46,0],[.47,.1],[.86,.5],[1,1],[.92,1],[.76,.57],[.4,.2],[0,.2]]][type];
  shape(new T.LatheGeometry(prof.map(q=>new T.Vector2(q[0]*r,q[1]*h)),16),x,y,z,c,m);
  shade(x,y+.003,z,3.5*r,3*r)
 }
 const gold=0xf8bc53,brass=0xb06f37,dark=0x422629,edge=0x663726,oak=0xaf6342,cream=0xffebbc,black=0x261b22,moss=0x8baf58,cyan=0x347477,red=0xaa392d;
 // timber room and uneven boards
 box(0,-.15,1,11.2,.22,12,dark);
 for(let i=0;i<32;i++)box(0,-.041,i*.345-3.83,11,.078,.338,pick([0x8d5139,0x965239,0xa1603e,0x88533e]),W,.008);
 box(0,2.55,-4.08,11,5.3,.17,0xe0b679,plaster);
 for(let k of [-1,1]){
  box(5.54*k,2.55,1,11,5.3,.15,0xb48562,plaster,0,[0,pi/2]);
  box(5.41*k,.19,1,.17,.39,11,edge);
  for(let i=0;i<5;i++){
   let z=i*2.36-3.76;
   box(5.38*k,2.48,z,.24,5,.27,dark);
   box(0,4.8,z,11,.28,.32,dark)
   rod([k*5.32,3.68,z],[k*4.05,4.87,z],.18,edge,W,.21,4)
  }
 }
 // Split the aft wall into jambs and a lintel, leaving a recessed exit.
 box(-3.776,2.55,6.36,3.45,5.3,.2,0xc39970,plaster)
 box(2.426,2.55,6.36,6.15,5.3,.2,0xc39970,plaster)
 box(-1.35,3.784,6.36,1.405,2.86,.2,0xc39970,plaster)
 box(0,5,1,11,.11,11,edge)
 for(let x of [-5.24,-3.31,-.38,2.55,3.85,5.3]){box(x,2.52,-3.88,.18,5,.19,edge);shade(x,2.5,-3.97,.67,7,A,black,[])}
 for(let y of [.21,3.55,4.67])box(0,y,-3.83,11,y<1?.38:.18,.21,edge)
 box(0,.412,-3.82,11,.04,.28,oak)
 // Keep the furniture seed independent of the former garden texture.
 for(let i=0;i<700*4;i++)R()
 for(let k=0;k<2;k++){
  let x=-4.32+k*5.72,z=k?6.15:-3.73,dir=k?-1:1;
  shape(new T.PlaneGeometry(1.79,2.41),x,1.98,z,white,panes)
  for(let i=-2;i<=2;i++)box(x+i*.44,1.98,z+dir*.06,Math.abs(i)==2?.12:.046,2.55,.12,edge)
  for(let i=-2;i<=2;i++)box(x,1.98+i*.6,z+dir*.07,1.9,Math.abs(i)==2?.14:.045,.13,edge)
  box(x,.76,z+dir*.11,2.12,.1,.38,oak,W,.022)
  for(let s of [-1,1]){
   for(let i=0;i<4;i++)pipe([[x+s*(.26+i*.19),3.31,z+dir*.19],[x+s*(.5+i*.14),2.54,z+dir*(.21+cos(i)*.05)],[x+s*(.87+i*.032),1.93,z+dir*.22],[x+s*(.76+i*.118),.98+cos(i)*.07,z+dir*.24]],.108,[0xf7c074,cream,0xf7c074,cream][i],F,9,8)
   ring(x+s*.908,1.94,z+dir*.22,.18,.03,red,F)
  }
 }
 // velvet couch
 for(let s of [-1,1]){
  for(let dz of [-.345,.345])cyl(-4.22+s*.91,.19,-2.61+dz,.071,.36,oak,W,.043)
  box(-4.22+s*1.02,.562,-2.61,.26,.53,1.05,0x4d7976,F,.1)
  cyl(-4.22+s*1.02,.787,-2.61,.157,1.087,cyan,F,.157,24,[pi/2])
  ring(-4.22+s*1.02,.787,-2.052,.132,.011,gold,G,[])
  ball(-4.22+s*1.02,.787,-2.05,.034,.034,.02,brass,G)
 }
 shade(-4.22,.008,-2.61,3.9,2.2)
 box(-4.22,.335,-2.61,2.31,.17,1.01,edge,W,.05)
 box(-4.22,.51,-2.51,1.91,.234,.83,0x70a79b,F,.106)
 box(-4.22,1,-3.02,2.12,.91,.36,0x619281,F,.17,[-.14])
 for(let i=-3;i<4;i++)for(let j=0;j<2;j++)ball(-4.22+i*.276,1.025+j*.21,-2.854-j*.026,.03,.03,.026,brass,G)
 box(-4.77,.896,-2.65,.55,.58,.25,0xcf6934,F,.123,[-.39,.24,-.25])
 // sideboards, crockery
 const glaze=[0x2f7774,0x88a45a,0x67323a,0x41707a,0xffebbe,0xcb6538,0x3b6850,0xffd989,0x94583a];
 function clutter(x,y,z,n,step=.207){
  for(let i=0;i<n;i++){
   let h=.14+R()*.31,r=step*(.29+R()*.176),a=x+step*i;
   jar(a,y,z,r,h,pick(glaze),G,i%3?1:0)
   if(i%3){
    cyl(a,y+h*1.045,z,.34*r,h*.11,oak,W)
    cyl(a,y+.36*h,z,r*1.01,h*.26,pick([cream,gold,0xbb914d]),F)
   }
  }
 }
 function bouquet(x,y,z,r=.15,h=.36){
  jar(x,y,z,r,h,cyan);
  for(let i=0;i<22;i++){
   let xo=(R()-.5)*r*3.4,yo=R()*h*.8+h*1.26,zo=(R()-.5)*r*2.5;
   rod([x,y+h*.77,z],[x+xo,y+yo,z+zo],.004,0x788e43,P,.003,4)
   ball(x+xo,y+yo,z+zo,.036,.045,.036,pick([gold,0xffde41,0xffd6bc,0xec7747]),P,[],7)
   ball(x+xo*.65,y+yo*.82,z+zo*.65,.059,.018,.023,0x708037,P,[0,0,xo*4],6)
  }
 }
 for(let i=0;i<2;i++){
  let x=i?-1.036:-2.502,w=i?1.19:1.42,h=i?1.15:2.18,c=i?0xe6a13f:moss,ed=i?0xb97935:0x598139;
  box(x,h/2+.06,-3.53,w,h,.66,ed,W,.035)
  shade(x,.02,-3.3,w*1.75,1.66)
  box(x,h+.091,-3.54,w+.136,.095,.826,c,W,.027)
  box(x,h+.013,-3.54,w+.05,.055,.741,ed,W,.012)
  for(let j=-5;j<=5;j++)ball(x+w*j/11,h+.007,-3.16,.044,.044,.036,c,W,[],7)
  for(let s of [-1,1]){
   box(x+s*(w/2-.059),h/2,-3.175,.119,h,.152,c,W,.015)
   cyl(x+s*(w/2-.059),h/2,-3.07,.039,h*.86,ed,W)
   for(let y of [.115,h-.101])box(x+s*(w/2-.059),y,-3.128,.187,.113,.226,c,W,.016)
  }
  const n=i?4:1;
  for(let j=0;j<n;j++){
    let y=.22+j*.245;
    box(x,y,-3.162,w-.254,.237,.12,c,W,.02)
    box(x,y,-3.091,w-.353,.17,.033,ed,W,.01)
    box(x,y,-3.07,w-.404,.126,.023,c,W,.007)
    for(let s of [-.22,.22]){ball(x+s*w,y,-3.05,.049,.05,.018,edge,G);ball(x+s*w,y,-3.006,.039,.04,.038,gold,G)}
  }
  if(!i){
   box(x,.92,-3.18,1.13,1.134,.056,0x353123)
   cyl(x,1.46,-3.18,.568,.06,0x353123,P,.568,32,[pi/2])
   pipe(Array.from({length:13},(_,j)=>[x+.556*cos(j*pi/12),1.46+.556*sin(j*pi/12),-3.11]),.057,c,W,19,8)
   for(let j=0;j<3;j++)box(x,.38+j*.477,-3.061,1.115,.043,.33,c,W,.012)
   clutter(x-.422,.404,-3.042,5)
   for(let a=-1;a<=1;a++)for(let j=0;j<=3;j++)jar(x+a*.327,.88+j*.063,-3.04,.122,.085,[cream,cyan,cream][a+1],G,3)
   for(let a=-1;a<=1;a++){
    cyl(x+a*.306,1.57,-3.034,.208,.056,cream,G,.168,22,[pi/2])
    ring(x+a*.306,1.57,-2.999,.153,.015,cyan,G,[])
    ring(x+a*.306,1.57,-2.999,.108,.008,brass,G,[])
   }
   bouquet(x-.465,h+.14,-3.42)
   clutter(x-.11,h+.14,-3.43,4)
  }else{
   for(let j=0;j<3;j++){
    box(x,1.74+j*.51,-3.637,1.17,.059,.537,edge,W,.014)
    clutter(x-.442,1.772+j*.51,-3.508,5)
   }
   clutter(x-.42,h+.14,-3.33,5)
  }
 }
 // rough-hewn hearth and copper hood
 const X=1.10,Z=-2.75;
 const rock=[0x827375,0x95796a,0x877977,0x776861,0x685554,0x8d7970];
 function brick(x,y,z,w,h,d,c,ang=0,rough=.009){
  let b=new RoundedBoxGeometry(w,h,d,2,.038);
  let p=b.attributes.position,phase=R()*30;
  for(let i=0;i<p.count;i++){
   let a=p.getX(i),v=p.getY(i),s=p.getZ(i),j=phase+a*12+s*21+v*10;
   p.setXYZ(i,a+sin(j)*rough,v+cos(j*.7)*rough,s+sin(j*1.1)*rough)
  }
  b.computeVertexNormals();shape(b,x,y,z,c,S,[0,ang])
 }
 shade(X,.011,Z-.28,4.76,3.72)
 box(X,.22,Z-.359,2.96,.443,1.56,0x382e30,S)
 box(X,.464,Z-.374,3.003,.089,1.738,0x8b807a,S)
 for(let n=0;n<2;n++)for(let j=0;j<7;j++){
  let x=X+(j-3)*.427,y=n*.257+.131;
  brick(x,y,Z+.481,.423,.247,.34,pick(rock))
 }
 box(X,1.25,-3.69,2.81,1.68,.25,0x261e23,S)
 for(let j=0;j<8;j++)for(let i=-3;i<=3;i++){
  let x=X+(i+(j%2)*.48)*.42;
  if(x>X+1.376)continue;
  brick(x,.598+j*.194,-3.509+R()*.021,.418,.191,.218,pick([0x493036,0x523535,0x70504a,0x7e5043,0x674445]),0,.006)
 }
 for(let k of [-1,1])for(let j=0;j<6;j++)for(let i=0;i<3;i++)brick(X+k*1.28,.615+j*.266,-3.33+i*.372,.34,.262,.37,pick(rock))
 for(let i=0;i<5;i++)brick(X+(i-2)*.638,2.027,Z-.076,.635,.234,1.429,pick(rock));
 box(X,2.217,Z-.13,3.343,.17,1.612,edge,W,.037)
 box(X,2.305,Z-.13,3.441,.063,1.669,oak,W,.022)
 // flared metal chimney
 box(X,4.17,-3.3,1.112,1.65,.947,0x765049,I,.079)
 for(let i=0;i<7;i++){
  let u=i/7,w=mix(2.469,1.009,Math.sqrt(u)),d=mix(1.4,.72,Math.sqrt(u))
  box(X,2.465+u*1.122,-3.007-u*.33,w,.245,d,pick([0x63403b,0x563938,0x684337]),I,.039)
  box(X,2.39+u*1.122,-3.007-u*.33,w+.065,.051,d+.044,brass,I,.011)
 }
 // clock, candles, brass pots on mantelpiece
 function candle(x,y,z,h,r){
   cyl(x,y+.025,z,r*2,.05,brass,G,r*2.23)
   cyl(x,y+h/2+.046,z,r,h,cream)
   ball(x,y+h+.096,z,r*.31,r*1.01,r*.32,0xffde7c,L)
   shade(x,y+h+.096,z+.026,r*11,r*12,H,0xd26322,[])
 }
 for(let s of [-1,1])for(let k=0;k<3;k++)candle(X+s*(1.104+k*.158),2.34,-2.324+R()*.17,.142+R()*.35,.052+R()*.019)
 let face=tex((g,w,h)=>{
  g.fillStyle='#edc68c';g.fillRect(0,0,w,h);
  g.translate(w/2,h/2)
  for(let i=0;i<60;i++){
   g.fillStyle='#623229';g.fillRect(i%5?-2:-5,-233,i%5?4:10,i%5?16:37);
   g.rotate(TAU/60)
  }
  g.fillStyle='#58291e';g.rotate(.46);g.fillRect(-10,-189,20,224);g.rotate(-2.11);g.fillRect(-14,-143,28,170)
 },512)
 const clock=phong(face);
 cyl(X,2.79,-2.216,.5,.132,edge,W,.51,56,[pi/2])
 shape(new T.CircleGeometry(.441,48),X,2.79,-2.137,white,clock)
 ring(X,2.79,-2.13,.436,.026,gold,G,[],42)
 ring(X,2.79,-2.147,.198,.009,brass,G,[],42)
 ball(X,2.79,-2.116,.036,.036,.024,gold,G)
 for(let k of [-1,1]){
  jar(X+.707*k,2.34,-2.209,.162,.415,0xc9783c,I)
  ring(X+.707*k,2.55,-2.209,.148,.014,gold,G)
 }
 // cauldron with bail chain
 const iron=0x383238;
 const potProf=[[0,0],[.156,.009],[.24,.037],[.312,.113],[.363,.252],[.363,.341],[.343,.408],[.358,.436],[.335,.458],[.32,.421],[.324,.319],[.302,.16],[.216,.067],[0,.039]];
 shape(new T.LatheGeometry(potProf.map(v=>new T.Vector2(...v)),36),X-.056,1.279,Z-.103,iron,I)
 for(let j of [.13,.356,.434])ring(X-.056,1.279+j,Z-.103,j===.13?.322:.36,.016,0x2c262d,G,undefined,36)
 for(let k of [-1,1]){
  let x=X-.056+k*.367;
  ball(x,1.64,Z-.103,.058,.046,.041,0x51413e,I)
  rod([x,1.65,Z-.103],[X-.055,2.12,Z-.103],.015,black,G)
 }
 // polished tea kettle on front left
 let a=X-.672,b=Z+.232;
 shade(a,.536,b,.67,.55);shade(a,.537,b,.53,.48)
 for(let i=0;i<3;i++){
  let o=TAU/3*i;
  ball(a+sin(o)*.132,.547,b+cos(o)*.132,.03,.044,.03,black,I)
 }
 let kettle=[[0,0],[.149,.005],[.189,.023],[.212,.069],[.203,.152],[.178,.211],[.13,.25],[.127,.274],[0,.274]];
 shape(new T.LatheGeometry(kettle.map(p=>new T.Vector2(...p)),32),a,.558,b,0x383037,I)
 for(let [y,r,c] of [[.591,.195,iron],[.627,.21,iron],[.815,.132,brass],[.837,.143,iron]])ring(a,y,b,r,.008,c,G)
 ball(a,.841,b,.141,.038,.141,0x464045,I)
 cyl(a,.893,b,.019,.05,brass,G,.014)
 ball(a,.922,b,.042,.022,.042,brass,G)
 pipe([[a-.155,.755,b],[a-.203,.901,b],[a-.179,1.012,b],[a,1.098,b],[a+.18,1.01,b],[a+.208,.903,b],[a+.155,.755,b]],.019,iron,I,29)
 pipe([[a-.107,1.064,b],[a,1.098,b],[a+.107,1.065,b]],.03,edge,W,10)
 pipe([[a+.159,.663,b],[a+.227,.71,b+.055],[a+.274,.806,b+.098],[a+.305,.834,b+.113]],.036,0x453538,I)
 rod([a+.133,.67,b],[a+.233,.713,b+.06],.078,0x40373b,I,.041,16)
 ring(a+.303,.834,b+.113,.035,.007,brass,G,[0,0,-1.02])
 for(let s of [-1,1])ball(a+s*.165,.762,b+.024,.037,.032,.032,brass,G)
 // Split logs, growth rings, fractured charcoal, ash
 let endTex=tex((g,w,h)=>{
  g.fillStyle='#ebae6e';g.fillRect(0,0,w,h);g.translate(237,224)
  for(let j=0;j<42;j++){
   g.beginPath();g.strokeStyle=pick(['#94522a98','#ae692795','#ffdb9399']);g.lineWidth=1+R()*8;
   for(let i=0;i<=120;i++){
    let t=TAU*i/120,r=j*8+sin(t*5+j*.1)*6+sin(t*8)*4+R()*3;g.lineTo(cos(t)*r,sin(t)*r)
   }
   g.stroke();
  }
  for(let j=0;j<10;j++){g.rotate(R()*TAU);g.fillStyle='#431b13b0';g.beginPath();g.moveTo(300,0);g.lineTo(50+R()*141,-4);g.lineTo(311,-13);g.fill()}
 })
 let end=phong(endTex);
 function log(x,y,z,r,d,s=.05){
  let v=R()*.92;
  cyl(x,y,z,r,d,0x653421,W,r*.95,7,[pi/2,s,v*.16])
  shape(new T.CircleGeometry(.838*r,7),x+sin(s)*d*.501,y,z+cos(s)*d*.501,white,end,[0,s])
  for(let i=0;i<5;i++){
   let t=i*TAU/5+v,l=sin(t)*r*.86,e=cos(t)*r*.86;
   rod([x+l-s*d*.41,y+e,z-d*.44],[x+l+s*d*.43,y+e,z+d*.43],r*.11,pick([0x97633e,0x895232,0x321a18]),W,r*.16,5)
  }
 }
 shade(X+.74,.539,Z+.301,1.14,.55);shade(X+.905,.012,Z+1.039,2.021,1.08);for(let i=0;i<4;i++)for(let j=0;j<4-i;j++)log(X+.785+.151*(j-(3-i)/2),.588+i*.137,Z-.067+R()*.136,.077+R()*.013,.902+R()*.14,R()*.22-.1)
 for(let i=0;i<4;i++)for(let j=0;j<5-i;j++)log(X+.905+.206*(j-(4-i)/2),.116+i*.176,Z+.927+R()*.136,.105,.607+R()*.14,R()*.21-.105)
 // One crosswise bundle of dry kindling can be lifted from the larger pile.
 const kindling=new T.Group()
 {
  const pileSeed=seed,rest=buffers,y=.932
  buffers=new Map()
  log(0,y,0,.071,.79,0)
  for(let j=0;j<6;j++){
   const angle=(j+.5)*TAU/6
   log(.148*sin(angle),y+.148*cos(angle),0,.078,.697+.114*R(),R()*.053-.026)
  }
  for(let s of [-1,1]){
   cyl(0,y,.179*s,.225,.078,0xca3822,F,.225,18,[pi/2])
   for(let k of [-1,1])ring(0,y,.179*s+.035*k,.227,.01,gold,G,[])
   pipe([[.046,1.162,.18*s],[.033,1.228,.272*s],[-.043,1.227,.17*s],[0,1.171,.18*s]],.016,0xe75829,F)
   ball(0,1.167,.18*s,.041,.031,.033,gold,G)
  }
  finish(kindling);buffers=rest;seed=pileSeed
  kindling.position.set(2.01,0,-1.655)
  kindling.rotation.y=-1.226
  kindling.name='引火柴'
  root.add(kindling)
 }
 // scattered ash
 ball(X,.522,Z,.638,.051,.414,0x75615c,S)
 for(let i=0;i<344;i++){
   let u=R()*TAU,r=.277+R()*.475,x=X+cos(u)*r,z=Z+sin(u)*r*.769;
   if(x>X+.6)continue;
   let a=.005+R()**3*.031;
   ball(x,.534+Math.max(0,.037-(r-.3)*.106),z,a,a*.68,a*.85,pick([0xc3aaa0,0x8b8076,0x625665,0x493939]),S,[0,u],5)
 }
 for(let j=0;j<6;j++){
  let z=Z-.143+j*.068,u=R()*.23-.114;
  cyl(X,.56,z,.044,.81,pick([0x432b26,0x352728,0x402525]),S,.052,7,[0,u,pi/2])
  for(let i=0;i<19;i++){
   let x=X+R()*.76-.38;
   ball(x,.598,z+R()*.052,.006+R()*.031,.004+R()*.009,.005+R()*.013,pick([0xfa7421,0xee471a,0xaf2612,0xffae4c]),E,[0,R(),.1],6)
  }
 }
 for(let i=0;i<128;i++){
  let u=R()*TAU,r=.16+R()*.261;
  let x=X+cos(u)*r*1.074,z=Z+sin(u)*r*.75;
  ball(x,.584+R()*.018,z,.019+R()*.025,.023,.017+R()*.013,pick([iron,black,0x493431,0x342328]),I,[0,u],6)
 }
 const coalGlow=H.clone()
 shade(X,.608,Z,.984,.73,coalGlow,0xfd4d09)
 shade(X,.894,Z-.39,1.73,1.29,coalGlow,0xd53f04,[])
 // flowered table runner and cast-iron breakfast
 const tx=-1.18,tz=.944,ty=.893;
 shade(tx,.009,tz,5.1,3.051)
 for(let s of [-1,1])for(let j of [-1,1]){
  let x=tx+s*1.25,z=tz+j*.481;
  cyl(x,.38,z,.106,.735,edge,W,.071)
  for(let y of [.127,.39,.655])ball(x,y,z,.117,.112,.117,oak,W)
  for(let y of [.056,.213,.592,.695])cyl(x,y,z,.116,.042,dark,W)
 }
 box(tx,.727,tz,2.81,.187,1.126,edge,W,.023)
 for(let j=0;j<7;j++)box(tx,.846,tz+(j-3)*.2,3.1,.093,.199,j%2?0xc27841:0xd38b50,W,.011)
 for(let s of [-1,1]){
  box(tx,.804,tz+s*.673,3.033,.042,.057,edge,W,.009)
  for(let i=-7;i<=7;i++){
   let x=tx+.182*i;
   cyl(x,.74,tz+s*.568,.079,.033,0x894429,W,.079,12,[pi/2])
   ball(x,.736,tz+s*.594,.035,.035,.013,brass,G)
  }
 }
 // cloth
 const weave=tex((g,w,h)=>{
  g.fillStyle='#f5d8ac';g.fillRect(0,0,w,h);
  for(let i=0;i<64;i++){
   g.fillStyle=i%4?'#7f2b1a1c':'#963c2899';
   g.fillRect(i*8,0,i%4?2:9,h);g.fillRect(0,i*8,i%4?2:9,w)
  }
  for(let s of [26,43,469,486]){g.fillStyle='#9b3a29';g.fillRect(s,0,5,h)}
 });
 const runner=phong(weave)
 shape(new T.PlaneGeometry(.84,1.414),tx-.264,ty+.004,tz,white,runner,[-pi/2],1,1.71)
 shape(new T.PlaneGeometry(.84,.453),tx-.264,ty-.221,tz+.706,white,runner,[],1,.51)
 for(let j=0;j<38;j++)cyl(tx-.67+.022*j,ty-.48,tz+.712,.008,.083,j%5?cream:red,F,.004,5)
 function saucer(x,y,z,r){
  shade(x,y+.003,z,r*3,r*3)
  cyl(x,y+.032,z,r,.05,cream,G,r*.62,36)
  ring(x,y+.059,z,r*.92,.007,cyan,G,undefined,36)
  ring(x,y+.059,z,r*.796,.004,brass,G,undefined,32)
 }
 function tea(x,z){
  saucer(x,.897,z,.176)
  jar(x,.955,z,.11,.162,cream,G,2)
  ring(x+.114,1.039,z,.051,.012,cream,G,[])
  ring(x,1.104,z,.108,.007,cyan,G)
  cyl(x,1.102,z,.097,.005,0x7a361a,G,.097,24)
  for(let j=0;j<8;j++){
   let a=TAU*j/8;
   ball(x+sin(a)*.096,1.046,z+cos(a)*.096,.013,.024,.013,0x426e6c,G,[],6)
  }
 }
 tea(tx+1.176,tz+.271);tea(tx-.669,tz-.41)
 bouquet(tx-1.284,.894,tz-.266,.123,.392)
 const panX=tx+.177,panZ=tz+.021;
 shade(panX,.9,panZ,1.35,1.07)
 cyl(panX,.94,panZ,.429,.058,0x302733,I,.39,42)
 ring(panX,.981,panZ,.423,.026,iron,I,undefined,40)
 rod([panX+.352,.958,panZ+.114],[panX+.731,1.01,panZ+.33],.039,iron,G,.06)
 rod([panX+.496,.984,panZ+.191],[panX+.732,1.011,panZ+.331],.051,edge,W,.066,16)
 for(let j of [-1,1]){
  let x=panX+j*.164,z=panZ-.095+j*.023
  for(let i=0;i<8;i++)ball(x+sin(i*1.44)*.046,.983,z+cos(i*1.44)*.052,.119,.019,.124,0xfff3cc,P,[],9)
  ball(x-.012,1.006,z-.009,.081,.055,.079,0xffa913,G,[],18)
  for(let [off,w,c] of [[0,.09,0xc14327],[.021,.018,0xffc387],[-.028,.011,0xffcf90]]){
   let strip=new T.PlaneGeometry(.491,w,38,2)
   let p=strip.attributes.position
   for(let i=0;i<p.count;i++){
    let t=p.getX(i),z=off+p.getY(i);
    p.setXYZ(i,t,.019*cos(t*36+j*2)+z*.08*sin(t*32),z+.017*sin(t*26))
   }
   strip.computeVertexNormals()
   shape(strip,panX,1.007+(off?.002:0),panZ+.194+j*.056,c,P)
  }
 }
 let bx=tx-.785,bz=tz+.224;
 saucer(bx,.901,bz,.332)
 for(let j=0;j<3;j++){
  let x=bx+(j-1)*.135,y=1.06+Math.abs(j-1)*-.01+(j===1?.112:0),z=bz+.018*j;
  ball(x,y,z,.132,.108,.235,0xed8c2b,plaster,[-.047,.194,-.04],19)
  for(let s of [-1,0,1])ball(x+s*.022,y+.099-Math.abs(s)*.009,z+s*.086,.081,.016,.016,0xffcf75,P,[s*.23,.45],9)
 }
 saucer(tx+.926,.897,tz-.292,.264)
 for(let j=0;j<6;j++){
  let x=tx+.926+.116*cos(TAU*j/5),z=tz-.292+.116*sin(TAU*j/5),y=1.037+(j===5?.106:0);
  ball(x,y,z,.093,.087,.092,j%3?red:moss,G)
  rod([x,y+.048,z],[x+.01,y+.112,z],.006,dark)
  ball(x+.035,y+.102,z,.043,.013,.019,moss,P,[0,.57,.4],7)
 }
 jar(tx-.103,.896,tz-.5,.104,.247,0xe8a734,G,1)
 cyl(tx-.103,1.144,tz-.5,.063,.026,oak,W)
 jar(tx+.36,.895,tz-.507,.101,.266,0xffe9cc,G)
 ring(tx+.455,1.055,tz-.507,.049,.014,cream,G,[])
 // spindle chairs
 for(let [x,z] of [[tx-1.212,tz-1.076],[tx+.305,tz-1.036],[tx-1.782,tz+.21]]){
  shade(x,.013,z,1.24,1.09)
  box(x,.48,z,.741,.106,.624,oak,W,.034)
  for(let s of [-1,1])for(let j of [-1,1]){
   let h=j<0?1.277:.49;
   cyl(x+s*.306,h/2,z+j*.258,.036,h,edge,W,.048)
   ball(x+s*.306,h,z+j*.258,.059,.067,.059,oak,W,[],8)
  }
  box(x,1.159,z-.261,.689,.162,.079,oak,W,.03)
  for(let j=-2;j<=2;j++)cyl(x+j*.091,.826,z-.262,.023,.574,edge,W)
 }
 // handwoven tapestry, two horses in profile
 const woven=tex((g,w,h)=>{
  const red='#ae4136',teal='#28555a',yellow='#edb459',beige='#f1c381', ochre='#a76442';
  const rect=(x,y,v,u,c)=>{g.fillStyle=c;g.fillRect(x,y,v,u)}
  rect(0,0,w,h,red);rect(12,12,w-24,h-24,yellow);rect(20,20,w-40,h-40,teal);rect(63,84,w-126,h-168,beige)
  function diamond(x,y,d,c){g.save();g.translate(x,y);g.rotate(pi/4);rect(-d*.5,-d*.5,d,d,c);g.restore()}
  for(let j=0;j<12;j++)for(let x of [42,470]){
   let y=64+j*58;diamond(x,y,29,red);diamond(x,y,17,yellow)
  }
  for(let y of [49,719])for(let j=0;j<7;j++){
   let x=86+j*57;diamond(x,y,37,yellow);diamond(x,y,17,red)
  }
  for(let y of [96,188,520,644])rect(60,y,392,7,ochre);
  for(let j=0;j<6;j++)for(let y of [145,589]){
   let x=99+j*63;diamond(x,y,46,j%2?teal:red);diamond(x,y,24,yellow);diamond(x,y,11,ochre)
  }
  for(let y of [225,494])for(let j=0;j<12;j++)diamond(87+31*j,y,22,j%2?red:ochre)
  for(let s of [-1,1]){
   g.save();g.translate(256,233);g.scale(s,.94)
   g.fillStyle=teal;g.fill(new Path2D('M 23 65 L 36 41 L 27 20 L 51 36 L 57 18 Q 91 31 113 103 L 159 94 Q 179 90 184 147 L 180 198 L 171 145 L 161 176 L 173 225 L 153 225 L 131 173 L 139 150 L 103 155 L 106 215 L 87 225 L 92 157 L 81 150 L 67 221 L 47 226 L 64 153 L 50 91 L 22 106 L 9 94 Z'))
   g.fillStyle=red;g.fill(new Path2D('M 63 22 Q 96 55 116 103 L 153 99 L 144 142 L 108 145 L 96 100 Q 77 49 63 22'))
   diamond(126,121,21,yellow);diamond(126,121,10,red);rect(38,59,9,9,beige)
   g.restore()
  }
  for(let i=0;i<h;i+=3)rect(0,i,w,1,'#330d0952')
  for(let i=0;i<w;i+=2)rect(i,0,1,h,'#ffecbd36')
 },512,768)
 const tapestry=phong(woven)
 // The horse tapestry now hangs on the uninterrupted right wall.
 shade(5.44,1.91,2.14,2.21,3.061,A,black,[0,-pi/2])
 shape(new T.PlaneGeometry(1.138,1.78),5.33,1.91,2.14,white,tapestry,[0,-pi/2])
 rod([5.33,2.83,1.46],[5.33,2.83,2.82],.033,brass,G)
 for(const z of [1.51,2.77])rod([5.33,2.83,z],[5.48,2.83,z],.036,brass,G)
 for(let j=0;j<23;j++){
  let z=1.601+j*.049
  cyl(5.33,.965,z,.012,.133,j%3?gold:red,F,.019,5)
  if(j%3===0)ring(5.33,2.818,z,.05,.012,brass,G,[],8)
 }
 for(let [x,z,r,h,c] of [[3.311,-3.287,.22,.986,0x9e4831],[2.887,-3.272,.178,.746,0xb75635],[3.092,-2.954,.142,.387,0x629652],[3.423,-2.744,.17,.598,cyan],[2.952,-2.464,.206,.83,0xd78841]]){
   jar(x,.009,z,r,h,c)
   for(let s of [-1,1])pipe([[x+s*r*.422,h*.9,z],[x+s*r*.902,h*.92,z],[x+s*r*1.179,h*.812,z],[x+s*r*.821,h*.631,z]],r*.087,c,G,11)
   for(let y of [.46,.54])ring(x,h*y+.01,z,r,.01,gold,G)
 }
 // The top tread meets the landing outside the upstairs corridor.
 const {stairX,edge:topZ,foot,height:floorY,doorZ}=landing
 const tread=(foot-topZ)/12,rise=floorY/12
 box(4.057,floorY-.148,-2.83,2.682,.201,2.22,edge,W)
 for(let j=0;j<10;j++)box(4.057,floorY-.026,topZ-.111-j*.222,2.682,.052,.216,j%3?oak:0x905031,W,.005)
 box(3.281,floorY-.122,topZ,1.136,.232,.116,edge,W,.014)
 for(const x of [2.81,3.702]){
  box(x,.89,-1.79,.133,1.78,.14,edge,W,.01)
  box(x,.136,-1.79,.196,.262,.19,oak,W,.012)
  box(x,1.801,-1.79,.192,.108,.198,oak,W,.012)
 }
 for(let j=0;j<=5;j++){
  const x=2.80+j*.207
  cyl(x,floorY+.399,topZ,.043,.816,edge,W)
  ball(x,floorY+.43,topZ,.071,.105,.071,oak,W)
  for(const dy of [.222,.643])cyl(x,floorY+dy,topZ,.054,.038,brass,G)
 }
 rod([2.78,floorY+.828,topZ],[3.84,floorY+.828,topZ],.067,oak,W)
 rod([2.763,floorY+.828,topZ],[2.763,floorY+.828,-3.44],.06,oak,W)
 for(const z of [topZ,-2.08,-2.46,-2.84,-3.24])box(2.754,floorY+.394,z,.068,.835,.068,edge,W)
 for(let j=0;j<12;j++){
  let y=rise*(j+1)-.0295,z=foot-(j+.5)*tread
  box(stairX,y/2,z,1.506,y-.036,tread,edge,W)
  box(stairX,y,z-.004,1.58,.059,tread+.046,oak,W,.017)
  box(stairX,y-.046,z+.137,1.58,.019,.064,brass,W,.008)
  for(let s of [-1,1]){
   let x=stairX+s*.712;
   cyl(x,y+.418,z,.042,.837,edge,W,.041,9)
   for(let dy of [.18,.56])ball(x,y+dy,z,.059,.109,.059,oak,W,[],8)
   for(let dy of [.109,.271,.639])cyl(x,y+dy,z,.057,.026,brass,G,.057,9)
  }
 }
 for(let s of [-1,1]){
  let x=stairX+s*.712;
  rod([x,.921,foot],[x,floorY+.884,topZ],.074,oak,W,.074,12)
  rod([x,.835,foot],[x,floorY+.798,topZ],.046,edge,W,.046,10)
  box(x,.56,foot,.168,1.12,.168,edge,W,.021)
  for(let y of [.08,.241,1.107])box(x,y,foot,.226,.062,.226,oak,W,.011)
  ball(x,1.244,foot,.112,.111,.112,brass,G)
  box(x,floorY+.439,topZ,.119,.927,.119,edge,W,.018)
  ball(x,floorY+.97,topZ,.089,.09,.089,brass,G)
 }
 box(stairX,.90,-2.851,1.506,1.8,2.26,edge,W)
 box(4.05,3.281,-3.658,2.67,2.57,.08,dark,W)

 // One deep green door, with an amber star set into the brass porthole.
 const hallBuffers=buffers,landingSeed=seed
 buffers=new Map()
 const green=0x28605b,pine=0x154143
 box(stairX,3.034,doorZ-.027,1.04,1.965,.027,pine,W)
 for(let j=-3;j<=3;j++)box(stairX+j*.149,3.034,doorZ,.146,1.972,.064,j%2?green:0x316963,W,.008)
 for(let s of [-1,1]){
  box(stairX+s*.463,3.034,doorZ+.049,.111,1.966,.056,pine,W,.01)
  box(stairX+s*.405,3.034,doorZ+.054,.017,1.816,.026,brass,G)
 }
 for(const y of [2.145,2.803,3.923]){
  box(stairX,y,doorZ+.056,.956,.102,.058,pine,W,.012)
  box(stairX,y,doorZ+.086,.919,.019,.016,brass,G)
  for(let s of [-1,1])ball(stairX+s*.46,y,doorZ+.085,.021,.021,.012,gold,G)
 }
 box(stairX,2.476,doorZ+.04,.674,.41,.034,pine,W,.012)
 box(stairX,2.476,doorZ+.06,.603,.338,.034,green,W,.012)
 box(stairX+.352,2.991,doorZ+.057,.082,.209,.047,brass,G,.015)
 rod([stairX+.352,3.019,doorZ+.074],[stairX+.352,3.019,doorZ+.167],.032,brass,G)
 ball(stairX+.352,3.019,doorZ+.171,.062,.062,.059,gold,G)
 const glassY=3.383
 cyl(stairX,glassY,doorZ+.053,.271,.045,0xffb550,L,.271,40,[pi/2])
 ring(stairX,glassY,doorZ+.086,.278,.032,brass,G,[],40)
 ring(stairX,glassY,doorZ+.102,.249,.009,gold,G,[],40)
 const star=new T.Shape()
 for(let i=0;i<16;i++){
  const a=i*pi/8,r=i%2?.09:i%4?.177:.237
  const x=r*cos(a),y=r*sin(a)
  if(i)star.lineTo(x,y);else star.moveTo(x,y)
 }
 star.closePath()
 shape(new T.ShapeGeometry(star),stairX,glassY,doorZ+.079,0xfff2ad,L)
 const rays=star.getPoints(),point=v=>[stairX+v.x,glassY+v.y,doorZ+.086]
 for(let i=1;i<rays.length;i++){
  rod(point(rays[i-1]),point(rays[i]),.009,edge,G,.009,5)
 }
 shade(stairX,glassY,doorZ+.141,1.075,1.075,H,0xe27527,[])
 // Pivot on the outside of the moulding to keep it clear of the jamb.
 const stairDoor=new T.Group(),doorPanel=new T.Group()
 stairDoor.position.set(stairX-.53,2.04,doorZ+.091)
 doorPanel.position.copy(stairDoor.position).negate()
 stairDoor.add(doorPanel);root.add(stairDoor)
 finish(doorPanel);buffers=hallBuffers
 for(const y of [2.145,2.803,3.923]){
  cyl(stairX-.53,y,doorZ+.091,.025,.164,brass,G)
  for(let s of [-1,1])ball(stairX-.53,y+s*.084,doorZ+.091,.026,.019,.026,gold,G)
 }
 for(const s of [-1,1]){
  const x=stairX+s*.599
  box(x,3.025,doorZ+.023,.132,2.024,.198,edge,W,.017)
  box(x,3.012,doorZ+.127,.082,1.781,.026,oak,W,.007)
  for(const y of [2.103,3.955]){
   box(x,y,doorZ+.046,.132,.156,.224,edge,W,.019)
   box(x,y,doorZ+.158,.134,.053,.022,brass,G,.006)
  }
  cyl(x,4.254,doorZ+.205,.058,.212,0xffdf96,L)
  for(const y of [4.132,4.376])cyl(x,y,doorZ+.205,.075,.043,brass,G)
  shade(x,4.254,doorZ+.28,.59,.68,H,0xf59736,[])
 }
 box(stairX,4.263,doorZ+.042,1.35,.452,.243,edge,W,.018)
 box(stairX,4.515,doorZ+.044,1.395,.076,.271,oak,W,.013)
 box(stairX,4.46,doorZ+.171,1.34,.02,.03,brass,G)
 box(stairX,2.024,doorZ+.039,1.068,.022,.24,brass,G)
 for(let s of [-1,1])box(stairX+s*.292,4.265,doorZ+.174,.342,.026,.026,brass,G,.006)
 box(stairX,4.265,doorZ+.185,.152,.152,.051,brass,G,.008,[0,0,pi/4])
 box(stairX,4.265,doorZ+.215,.099,.099,.021,green,W,.006,[0,0,pi/4])
 // A framed view of the mountain lake fills the wall beside the landing.
 const wallX=3.339
 box(2.769,3.274,-3.508,.11,2.514,.206,edge,W,.012)
 box(wallX,3.679,-3.561,1.031,1.589,.118,0xedc488,plaster)
 box(3.283,4.514,-3.504,1.138,.104,.224,oak,W,.014)
 for(let i=-3;i<=3;i++)box(wallX+.147*i,2.448,-3.562,.143,.87,.111,0x945538,W,.009)
 for(const y of [2.095,2.872])box(wallX,y,-3.49,1.037,.127,.136,edge,W,.017)
 const lake=tex(g=>{
  const sky=g.createLinearGradient(0,0,0,512)
  sky.addColorStop(0,'#357eaa');sky.addColorStop(.41,'#ffdf99')
  sky.addColorStop(.61,'#e7bb78');sky.addColorStop(.62,'#83beaf');sky.addColorStop(1,'#2c6976')
  g.fillStyle=sky;g.fillRect(0,0,384,512)
  g.fillStyle='#fff4bc';g.beginPath();g.arc(233,149,46,0,TAU);g.fill()
  const layer=(color,path)=>{g.fillStyle=color;g.fill(new Path2D(path))}
  layer('#7d91a0','M0 192L80 128 153 211 207 193 249 225 320 155 384 217V295H0Z')
  layer('#fff3d9','M43 158L80 128 119 171 87 153 84 166 71 148Z M281 194L320 155 354 188 318 174 316 184 308 176Z')
  layer('#476d70','M0 201Q75 195 159 260L221 292 300 267 384 202V317H0Z')
  layer('#819548','M0 259Q90 244 187 319H0Z M239 319Q306 278 384 276V319Z')
  g.fillStyle='#fff5c6'
  for(let i=0;i<12;i++)g.fillRect(233-29*R(),324+i*6,26+39*R(),1+3*R())
  layer('#335948','M0 356Q86 365 187 455Q312 378 384 390V512H0Z')
  for(let i=0;i<36;i++){
   const x=R()*384,y=383+R()*125+70*sin(x*pi/384)
   g.fillStyle=pick(['#fde087','#ffb465','#f5e9c0']);g.beginPath();g.arc(x,y,2+4*R(),0,TAU);g.fill()
  }
  g.lineWidth=4;g.strokeStyle='#394256'
  g.stroke(new Path2D('M80 66Q92 65 100 74Q107 64 118 62 M124 93Q134 92 141 98Q149 89 156 90'))
 },384,512)
 box(wallX,3.663,-3.468,.866,1.115,.071,edge,W,.02)
 box(wallX,3.663,-3.43,.797,1.045,.026,brass,G,.009)
 box(wallX,3.663,-3.418,.758,1.002,.016,cream,plaster)
 shape(new T.PlaneGeometry(.675,.9),wallX,3.663,-3.407,white,phong(lake))
 seed=landingSeed
 for(let i=0;i<15;i++)R() // Keep the grain offsets of the remaining furniture.
 for(let i=0;i<3;i++){
  let z=.525-i*.759,y=1.437+i*.514;
  box(5.371,y+.73,z,.106,.79,.631,oak,W,.026)
  box(5.308,y+.73,z,.051,.693,.536,dark,W,.021)
  box(5.268,y+.73,z,.042,.629,.481,0xffdead,plaster)
  ball(5.241,y+.819,z,.016,.158,.158,0x748852,plaster)
  for(let j=0;j<5;j++)ball(5.235,y+.74-j*.04,z,.011,.054,.092-j*.006,0x687248,plaster,[],8)
  for(let k of [-1,1])ball(5.228,y+.649,z+k*.091,.017,.109,.047,0x3f7674,plaster,[.65*k],8)
  ball(5.227,y+.54,z,.02,.072,.078,red,plaster,[],8)
 }
 // chandelier and sconces
 function lantern(x,y,z){
   rod([x,y,z],[x,4.99,z],.014,black,G);
   cyl(x,y+.174,z,.064,.181,brass,I,.216)
   cyl(x,y-.068,z,.15,.309,0xffe1a1,L,.126)
   for(let j=0;j<6;j++){
    let u=TAU*j/6;rod([x+cos(u)*.159,y+.104,z+sin(u)*.159],[x+cos(u)*.13,y-.229,z+sin(u)*.13],.011,brass,G)
   }
   cyl(x,y-.251,z,.163,.074,brass,I,.093)
   ball(x,y-.326,z,.047,.077,.047,gold,G)
   shade(x,y-.067,z+.156,1.446,1.446,H,0xf49c3a,[])
 }
 lantern(2.22,4.02,-1.81);lantern(-2.266,3.132,.223)
 // Aft gallery, navigation instruments and the log desk face the open aisle.
 const exitDoor=doorway(root,-1.35,6.105)
 const pages=journal(root,-3.96,.957,2.85,.43)
 for(let x of [-5.21,-2.671,-.034,2.793,5.23])box(x,2.38,6.116,.18,4.88,.186,edge)
 for(let y of [3.538,4.663])box(0,y,6.076,11,.17,.19,edge)
 for(let x of [-3.97,4.14]){
  box(x,.669,5.93,1.825,1.34,.399,edge,W,.043)
  for(let j=0;j<3;j++){
   box(x,.242+.391*j,5.696,1.61,.369,.076,oak,W,.018)
   for(let k of [-1,1])ball(x+k*.471,.242+.391*j,5.617,.046,.044,.035,brass,G)
  }
  box(x,1.318,5.892,1.916,.11,.568,oak,W,.033)
  bouquet(x+.528,1.383,5.905,.141,.407)
  clutter(x-.651,1.383,5.834,5,.191)
  for(let i=0;i<2;i++){
   box(x,2.097+.64*i,5.956,1.86,.067,.479,edge,W,.023)
   clutter(x-.718,2.129+.64*i,5.915,7,.229)
  }
 }
 // Banners on the port wall.
 for(let z of [-.168,3.294]){
  box(-5.232,2.162,z,.086,1.838,1.209,edge,W)
  shape(new T.PlaneGeometry(1.128,1.748),-5.179,2.162,z,white,tapestry,[0,pi/2])
 }
 R() // former starboard banner
 const dx=-4.082,dz=2.716
 shade(dx,.016,dz,3.2,2.31)
 box(dx,.888,dz,2.01,.133,1.157,oak,W,.026)
 box(dx,.736,dz,1.946,.173,1.023,edge,W,.018)
 for(let x of [dx-.846,dx+.846])for(let z of [dz-.446,dz+.446]){
  cyl(x,.387,z,.071,.722,edge,W,.048)
  for(let y of [.134,.63])cyl(x,y,z,.081,.048,brass,I)
 }
 jar(-3.393,.967,2.352,.105,.183,cyan,G)
 for(let j=-1;j<2;j++)rod([-3.395,1.094,2.353],[-3.395+.084*j,1.447-.05*j*j,2.351],.014,edge,W)
 for(let j=0;j<4;j++){
  let r=.061*j
  box(-4.789,.98+r,2.609,.424,.041,.457,cream,P)
  for(let h of [-.026,.026])box(-4.789,.98+r+h,2.609,.459,.016,.475,[red,cyan,edge,brass][j],F)
 }
 candle(-4.807,.963,3.079,.3,.062)
 for(let i=0;i<22;i++)R() // former steering stand's wood grain offsets
 lantern(3.602,3.192,3.078);lantern(-4.102,3.1,2.57)
 function finish(parent){
 for(let [m,b] of buffers){
   let g=new T.BufferGeometry();
   for(let [name,a,n] of [['position',b.p,3],['normal',b.n,3],['uv',b.u,2],['color',b.c,3]])g.setAttribute(name,new T.Float32BufferAttribute(a,n));
   g.setIndex(b.idx)
   let mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=!!m.isMeshPhongMaterial;
   if(m.transparent)mesh.renderOrder=m===A?1:2;
   parent.add(mesh)
 }
 buffers.clear()
 }
 finish(root)
 const hemi=new T.HemisphereLight(0xffeee2,0xb97859,1.06);
 function light(x,y,z,c,i,d){
  let q=new T.PointLight(c,i,d,1.56);
  q.position.set(x,y,z);root.add(q);return q
 }
 const flame=light(X,.927,Z+.098,0xff771b,0,3);
 flame.color.set(0xff771b);
 const key=light(-3.881,2.494,-2.877,0xffebbf,8.5,7),ambient=light(-1.714,2.767,.893,0xffd69c,5,6),stairLamp=light(3.632,3.678,-2.016,0xffce91,5,5.8);
 light(.159,3.227,4.903,0xffd799,6.15,7)
 const sun=new T.DirectionalLight(0xffe5b2,1.49);
 sun.position.set(-4.973,4.545,2.248);
 sun.target.position.set(.257,.422,-2.196);
 sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-6.8,right:6.8,top:5.8,bottom:-5.8,near:.12,far:17});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00037;sun.shadow.normalBias=.013;
 root.add(hemi,sun,sun.target);
 const views={
  hall:{eye:[-.565,1.985,4.647],at:[-.094,1.394,-2.9],fov:44},
  fire:{eye:[1.1,1.25,-.74],at:[1.1,.9,-2.75],fov:37},
  stairs:{eye:[3.014,1.742,2.064],at:[3.82,1.943,-2.4],fov:49}
 }
 function update(t,night=0,doorOpen=0,bookOpen=0,stairsOpen=0,heat=1,woodTaken=false){
  exitDoor(doorOpen)
  stairDoor.rotation.y=-1.453*stairsOpen
  pages(bookOpen,t)
  let f=.95+.071*sin(t*14)+.047*sin(t*29)+.064*sin(t*6)
  kindling.visible=!woodTaken&&heat<.01
  flame.intensity=1.175*f*heat;
  E.visible=heat>0
  E.color.setRGB(heat,f*.9*heat,.77*heat);
  H.opacity=.604-night*.191;
  coalGlow.opacity=H.opacity*heat
  key.intensity=7.5-night*6.936;
  ambient.intensity=5.025+night*1.339;
  stairLamp.intensity=3.08+night;
  hemi.intensity=1.17-.514*night;
  sun.intensity=1.606-night*1.266
 }
 update(0)
 return {views,flame:[X,.6,Z],update,walk:walkSpace('hall')}
}

