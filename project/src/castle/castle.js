import * as T from "three";
const pi = Math.PI, tau=pi*2, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Y=V(0,1,0), m4=()=>new T.Matrix4(), {sin,cos}=Math;
export function castle(mount){
 // The world transform belongs to the driver. Keep the sprung chassis and
 // the four articulated legs in sibling spaces so the feet can stay planted.
 const suspension=new T.Group(),root=new T.Group()
 suspension.position.x=-3;root.position.x=3
 mount.add(suspension);suspension.add(root)
 let seed=448;
 const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296, pick=a=>a[Math.floor(rand()*a.length)];
 function texture(kind){
  let c=document.createElement('canvas'); c.width=c.height=512;
  let g=c.getContext('2d'), disk=(x,y,r,col)=>{g.fillStyle=col; g.beginPath();g.arc(x,y,r,0,tau);g.fill()};
  g.fillStyle='#ebe7da';g.fillRect(0,0,512,512)
  if(kind==='wood'){
   for(let y=0;y<520;y+=.65+rand()*2){
    g.strokeStyle=pick(['#662e1760','#9d643c66','#fff9d9ce','#fff9d954','#4e221a51']);g.lineWidth=.2+2*rand();
    g.beginPath();
    for(let x=0;x<=512;x+=4)g.lineTo(x,y+sin(.015*x+sin(y*.028))*4+sin(.051*x+.05*y)*1.5+rand()*.6);
    g.stroke()
   }
   for(let n=0;n<28;n++){let x=512*rand(),y=512*rand();g.save();g.translate(x,y);g.scale(3.1,.63);for(let j=6;j>0;j--)disk(0,0,j*(1+rand()),j%2?'#ffc38933':'#572d1362');g.restore()}
  }else{
   for(let i=0;i<800;i++){
    let x=512*rand(),y=512*rand(),r=rand()*rand()*27;
    disk(x,y,r,pick(['#fffcdd24','#4424160e','#7b4b300f','#fff6f313']));
    if(i>85)continue;
    for(let j=0;j<90;j++){
     let l=rand()*r*.68, a=rand()*tau;
     disk(x+l*cos(a),y+l*sin(a),rand()**2*3.6,pick(['#69402da0','#cf6629b0','#6c261592','#3b1b10a1','#ffc98a73']));
    }
    if(i%2==0)g.fillStyle='#84351033',g.fillRect(x,y,rand()*2,r*rand()*3);
   }
   for(let i=0;i<480;i++){let x=512*rand(),y=512*rand();g.fillStyle=pick(['#fffdcea7','#67301f68']);g.fillRect(x,y,22*rand(),.72)}
  }
  let im=g.getImageData(0,0,512,512);
  for(let i=0;i<im.data.length;i+=4){let k=(rand()-.5)*31;for(let j=0;j<3;j++)im.data[i+j]+=k}
  g.putImageData(im,0,0);
  let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map
 }
 const woodMap=texture('wood'),rust=texture('rust');
 const material=(p={})=>new T.MeshPhongMaterial({vertexColors:true,shininess:17,specular:0x2d2318,...p});
 function patina(mode){
  let c=document.createElement('canvas');c.width=c.height=256;let g=c.getContext('2d');
  let grad=g.createLinearGradient(0,0,132,269);
  const ramps={glass:[[0,'#2d6371'],[.13,'#92b7be'],[.285,'#cef4ff'],[.291,'#8eb5c4'],[.315,'#8cb8c4'],[.317,'#ddfcff'],[.327,'#dbfaff'],[.33,'#7aafbf'],[.52,'#518398'],[.75,'#214f66'],[1,'#5c9698']],alloy:[[0,'#9d6636'],[.225,'#ffe096'],[.35,'#fff9ca'],[.41,'#c59258'],[.65,'#d19654'],[.76,'#fff3bc'],[1,'#a76b35']]};
  for(let [i,c] of ramps[mode])grad.addColorStop(i,c);
  g.fillStyle=grad;g.fillRect(0,0,256,256);
  if(mode==='alloy'){g.globalCompositeOperation='multiply';g.globalAlpha=.7;g.drawImage(rust.image,0,0,256,256)}
  else if(mode==='glass'){g.globalCompositeOperation='multiply';g.globalAlpha=.13;g.drawImage(rust.image,0,0,256,256)}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex
 }
 const mats={m:material({map:rust,bumpMap:rust,bumpScale:.016,side:T.DoubleSide}),w:material({map:woodMap,bumpMap:woodMap,bumpScale:.014}),g:material({map:patina('alloy'),bumpMap:rust,bumpScale:.005,shininess:36,specular:0xffc871}),a:material({map:rust}),l:material({map:patina('glass'),emissive:0xffa434}),t:material({emissive:0xff912d})};
 const batch={},M=m4().makeTranslation(-3,0,0), unit=m4(), mat3=new T.Matrix3(),v=V(),c=new T.Color(),tmp=V();
 let dynamic=false, origin=M,part=0;
 const hinge=new T.Group();root.add(hinge);
 const parts=[{node:root},{node:hinge}],legs=[],stays=[],awnings=[]
 function carrier(parent,name,x,y,z){
  const node=new T.Group(),pivot=V(x,y,z)
  node.name=name;node.position.copy(pivot);parent.add(node)
  const slot={id:parts.length,node,pivot};parts.push(slot)
  return slot
 }
 function local(x,y,z,rx,ry,rz,fn){
  const before=origin;origin=origin.clone().multiply(m4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z));fn();origin=before
 }
 function shape(geo,p,s,col,r,kind='m'){
  if(col[0]==='!'){kind=col[1];col=col.slice(2)}
  let key=(dynamic?1:part)+kind, {P,N,U,C,I}=batch[key]??={P:[],N:[],U:[],C:[],I:[]}, offset=P.length/3;
  let a=geo.attributes;
  const tr=unit.makeTranslation(...p)
  if(r) tr.multiply(r.isQuaternion?m4().makeRotationFromQuaternion(r):m4().makeRotationFromEuler(new T.Euler(...r,'YXZ')))
  tr.scale(tmp.set(...s));tr.premultiply(origin); mat3.getNormalMatrix(tr);
  c.set('#'+col);
  for(let i=0;i<a.position.count;i++){
   v.fromBufferAttribute(a.position,i).applyMatrix4(tr);
   P.push(v.x,v.y,v.z);
   let baseShade=1;
   if(!dynamic&&kind!=='l'&&kind!=='t'){
    let dx=(v.x+3.3)/4.32,dz=v.z/3.66,dy=(v.y-4.65)/4.5;
    let dist=dx*dx+dz*dz+dy*dy;
    baseShade=.54+.46*Math.min(1,dist);
    if(v.y>1.9&&v.y<7.98&&v.z>1.92){
     let r=Math.sqrt((v.x+4.03)**2+(v.y-5)**2),front=Math.min(1,Math.max(0,(2.763-v.z)*4.31));
     baseShade*=1-front*.53*Math.max(0,1-Math.abs(r-1.11)*2.6);
    }
   }
   v.fromBufferAttribute(a.normal,i).applyNormalMatrix(mat3);
   baseShade*=1+Math.min(0,v.y)*.237;
   N.push(v.x,v.y,v.z);U.push(a.uv.getX(i),a.uv.getY(i));C.push(c.r*baseShade,c.g*baseShade,c.b*baseShade)
  }
  if(geo.index)for(let i of geo.index.array)I.push(offset+i);else for(let i=0;i<a.position.count;i++)I.push(offset+i)
 }
 let cube=new T.BoxGeometry(), ball=new T.SphereGeometry(1,16,10), bead=new T.SphereGeometry(1,6,4);
 const cache={};
 function cyl(x,y,z,r,h,col,rt=r,n=16,rot){
  let k=n+'-'+(rt/r).toFixed(3); shape(cache[k]??=new T.CylinderGeometry(rt/r,1,1,n),[x,y,z],[r,h,r],col,rot)
 }
 function box(x,y,z,w,h,d,col,rot){shape(cube,[x,y,z],[w,h,d],col,rot)}
 function orb(x,y,z,r,col,h=r,d=r){shape(r<.2?bead:ball,[x,y,z],[r,h,d],col)}
 const facing=[pi/2,0,0];
 function disk(x,y,z,r,d,col,n=20){cyl(x,y,z,r,d,col,r,n,facing)}
 function ring(x,y,z,r,d,col,rot,seg=30){
  const k='r'+seg+'-'+(d/r).toFixed(3);shape(cache[k]??=new T.TorusGeometry(1,d/r,6,seg),[x,y,z],[r,r,r],col,rot)
 }
 function rod(a,b,r,col,r1=r,n=9){
  const u=V(...a),w=V(...b);let len=u.distanceTo(w),mid=u.clone().lerp(w,.5), rot=new T.Quaternion().setFromUnitVectors(Y,w.sub(u).normalize());
  cyl(...mid.toArray(),r,len,col,r1,n,rot)
 }
 const brass='!gffcb85',gold='!gfff3be',black='!a291f26',ink='!a3b3032',iron='!a544f53', oxide='52817b',jade='76a48c',red='b75338',wine='872e2b',cream='ffe4b4',wood='!wb66b39',oak='!w6c3525',timber='!w79432a',bone='!wd09a57',light='!lffffff',lamp='!tffdb75';
 function pipe(pts,r=.13,col=oxide){
  let path=new T.CatmullRomCurve3(pts.map(a=>V(...a)));
  shape(new T.TubeGeometry(path,6*pts.length,r,9,false),[0,0,0],[1,1,1],col);
  for(let i=0;i<=1;i+=.2){
   let a=path.getPointAt(i),n=path.getTangentAt(i),P=d=>a.clone().addScaledVector(n,d*r).toArray();
   rod(P(-.3),P(.3),r*1.23,iron);rod(P(-.21),P(.13),r*1.28,brass)
  }
 }
 function window(x,y,z,w,h){
  box(x,y,z,w+.1,h+.11,.11,oak);box(x,y,z+.045,w,h,.06,light);
  box(x,y,z+.095,w,.035,.045,timber);box(x,y,z+.091,.037,h,.04,timber);
  box(x,y-h/2-.06,z+.06,w+.18,.085,.22,wood)
 }
 function port(x,y,z,r,ry=0,star=false){
  local(x,y,z,0,ry,0,()=>{
   disk(0,0,0,r*1.26,r*.42,ink,30);disk(0,0,.19*r,r*1.17,r*.18,brass,32);
   disk(0,0,.29*r,r*.89,r*.12,black,32);disk(0,0,.36*r,r*.81,.02,light,32)
   ring(0,0,.36*r,r*.86,.082*r,gold);
   ring(0,0,.23*r,r*1.15,.044*r,red)
   for(let i=0;i<(r>.4?16:8);i++){
    let a=tau*i/(r>.4?16:8);
    orb(r*cos(a),r*sin(a),.305*r,r*.062,ink)
   }
   for(let i=0;i<(star?4:2);i++)box(0,0,r*.42,r*.076,r*1.66,r*.073,star?brass:iron,[0,0,i*(star?.785:pi*.5)]);
   if(star){
    disk(0,0,.51*r,r*.34,.084*r,brass);disk(0,0,.59*r,r*.275,.081*r,lamp);
    for(let i=0;i<8;i++)orb(.33*r*sin(i*pi/4),.33*r*cos(i*pi/4),r*.573,.032*r,ink)
    if(r>.6){
     ring(0,0,.43*r,.635*r,.019,gold,undefined,48)
     ring(0,0,.615*r,.283*r,.022,gold,undefined,36)
     ring(0,0,.293*r,1.115*r,.011,ink,undefined,60)
     for(let i=0;i<48;i++){
      let a=i*tau/48;
      local(0,0,0,0,0,a,()=>{
       box(0,1.072*r,.289*r,.013,i%3===0?.054:.028,.012,ink)
       if(i%6===0){
        box(0,.632*r,.473*r,.073,.073,.02,ink,[0,0,.785])
        orb(0,.632*r,.493*r,.034,brass)
        rod([.023,.238*r,.646*r],[0,.067,.646*r],.025,red,.009)
       }
      })
     }
     orb(0,0,.665*r,.084,jade)
    }
   }
  })
 }
 const plates=['a55943','b16a50','ad624a','884338','a36254','b16e54','985040','8f5148','c18054'];
 function shell(x,y,z,R,H,D,palette=plates,small=false){
  local(x,y,z,0,0,0,()=>{
   orb(0,0,0,R*.997,ink,H*.994,D*.997)
   let rows=small?5:8;
   for(let j=0;j<rows;j++){
    const lat=j/rows*pi,step=pi/rows,count=Math.floor((small?6:12)*sin(step*.5+lat))+4,theta=tau/count;
    for(let i=0;i<count;i++){
     let a=theta*(i+j*.377),size=1.017+rand()*.008;
     let patch=new T.SphereGeometry(1,5,3,a+.004,theta-.009,lat+.002,step-.006);
     let uv=patch.attributes.uv;
     for(let i=0;i<uv.count;i++)uv.setXY(i,i%6/5,Math.floor(i/6)/3);
     shape(patch,[0,0,0],[R*size,H*size,D*size],pick(palette))
     if(!small)for(let t=0;t<6;t++){
      let f=a+.024+t*.17*theta,l=lat+step*.93;
      orb(-R*size*cos(f)*sin(l),H*size*cos(l),D*size*sin(f)*sin(l),.046,t%2?iron:brass)
     }
    }
   }
   for(let f of [-.705,-.38,.002,.38,.705]){
    let q=Math.sqrt(1-f*f),d=small?.032:.055;
    const scale=V(R*q*1.024,D*q*1.024,R*q);
    shape(new T.TorusGeometry(1,d/(R*q),6,56),[0,f*H,0],scale.toArray(),f===.002?brass:iron,facing)
   }
  })
 }
 shell(-.18,4.15,-.1,3.54,2.95,2.64);
 shell(-.98,6.27,-.06,2.74,2.27,2.38,['68847e','62857e','516968','547c74','788f7f','5d7671']);
 shell(-2.72,5.63,.74,1.49,1.92,1.56,plates,true)
 shell(1.77,5.95,.18,1.92,1.98,1.93,plates,true)
 shell(.8,3.23,-1.76,1.94,1.74,1.6,plates,true)
 // Four sprung mechanical legs with reinforced knees and articulated claws
 for(let s of [-1,1])for(let f of [-1,1]){
  let x=s*(f>0?2.15:2.48)-.24,z=f*1.1, a=[x,3.15,z], b=[x+s*1.19,1.59,z+.55*f], e=[x+s*.68,.35,z+f*.9];
  function brace(A,B,r){
   let v=t=>V(...A).lerp(V(...B),t).toArray()
   rod(A,B,r,black,r*.7,12);
   rod(v(.11),v(.72),r*1.18,red,r*.87,12)
   rod(v(.74),v(.95),.76*r,brass)
   for(let i of [.14,.2,.58,.68])rod(v(i),v(i+.05),r*(1.34-i*.45),i==.58?gold:iron)
   for(let j of [-1,1]){
    let u=t=>{let p=v(t);p[2]+=j*r;return p}
    rod(u(.12),u(.9),r*.19,brass);rod(u(.06),u(.6),r*.32,oxide)
   }
  }
  const joint=(label,p)=>carrier(mount,label+' '+s+','+f,p[0]-3,p[1],p[2])
  const upper=joint('Hip',a),lower=joint('Knee',b),foot=joint('Foot',e)
  const u=V().subVectors(lower.pivot,upper.pivot),l=V().subVectors(foot.pivot,lower.pivot)
  legs.push({s,f,upper,lower,foot,uLen:u.length(),lLen:l.length(),u:u.normalize(),l:l.normalize()})
  part=upper.id;brace(a,b,.38)
  part=lower.id;brace(b,e,.27)
  for(let p of [a,b,e]){
   part=p===a?0:p===b?lower.id:foot.id
   let [x,y,z]=p,r=p===a?.61:p===b?.412:.297;
   disk(x,y,z,r,2.9*r,iron,16);disk(x,y,z,r*.83,3.02*r,brass,20);
   disk(x,y,z,r*.61,3.15*r,oxide);disk(x,y,z,r*.36,3.32*r,black,6);
   disk(x,y,z,r*.21,3.42*r,gold,6);
   for(let i=0;i<8;i++)orb(x+r*.72*cos(i*pi/4),y+r*.72*sin(i*pi/4),z+f*1.52*r,r*.105,iron)
  }
  part=upper.id;pipe([[x,3.1,z],[x+s*1,2.98,z+.58*f],[x+s*1.47,2.53,z+.71*f],b],.093,oxide)
  part=foot.id
  for(let j=-1;j<=1;j++){
   let p=[e[0]+j*.53,.23,e[2]+.57*f],q=[e[0]+j*.8,-.2,e[2]+f*.95];
   rod(e,p,.21,oxide,.13);orb(...p,.157,brass);rod(p,q,.13,iron,.03)
  }
  orb(e[0],.1,e[2],.57,iron,.2,.5)
  part=0
 }
 // Inlaid port and water jackets
 port(-1.03,5,2.41,.89,-.15,true);
 port(-2.89,5.89,2.22,.474,-.34)
 port(-3.93,5.8,1.24,.32,-1.12)
 port(1.55,5.78,2.05,.474,.27);
 port(2.58,5.86,1.8,.26,.73);port(3.5,5.9,.83,.45,1.43)
 port(-.32,4.3,-2.71,.72,pi,true);
 port(1.43,6.18,-1.64,.38,pi-.15);
 port(-2.47,5.61,-2.23,.32,pi+.27)
 for(let i=-2;i<4;i++){
  let a=pi+i*.415;port(-.16+3.47*sin(a),3.91,2.62*cos(a)-.1,.167,a)
 }
 for(let j=0;j<2;j++){
  let y=j*.266;
  pipe([[-.13,4.9-y,2.56],[.41,5.28-y,2.67],[.67+y,6.37-y,2.24],[.39+y,7.24,1.93],[.47+y,7.38,1.37]],.112,j?oxide:brass)
  pipe([[-.53,3.43-y,2.27],[-1.41,3.38-y,2.51],[-2.55-y,3.81-y,2.13],[-3.07-y,4.48,1.9],[-3.09-y,5.02,1.71]],.127,j?brass:oxide)
  pipe([[2.5,4.07-y,1.5],[3.69+y,4.07-y,1.39],[4.09+y,4.81,1.16],[3.79+y,5.41,.7],[3.24,5.42,.51]],.112,j?oxide:brass)
 }
 pipe([[-2.16,4.68,2.04],[-2.22,5.27,2.24],[-1.96,6.46,2.34],[-1.75,6.82,2.06],[-1.75,7.8,1.3]],.134,oxide)
 pipe([[.1,2.65,1.89],[-.66,2.25,2.15],[-2.44,2.82,1.7],[-3.49,3.35,1.13],[-3.83,4.04,1.04],[-3.54,4.4,.89]],.187,iron)
 pipe([[-.15,2.95,-2.42],[-.19,3.46,-2.93],[-1.47,4.42,-2.61],[-1.59,5.87,-2.48],[-.81,6.02,-2.24]],.156,brass)
 pipe([[-3.4,5.46,-1.02],[-4.1,6.28,-.7],[-3.84,6.91,-.4],[-3.16,7.32,0]],.25,oxide)
 pipe([[2.33,4.77,-1.67],[3.54,4.38,-1.09],[3.58,3.15,-.77],[2.89,2.83,-.6]],.21,oxide)
 // Decorative scrolled fasciae and spindled galleries
 function rail(a,b,h=.65){
  let c=a.slice(),d=b.slice(); c[1]+=h; d[1]+=h;
  rod(c,d,.042,brass);rod(a,b,.033,iron)
  let n=Math.ceil(V(...a).distanceTo(V(...b))/.33);
  for(let j=0;j<=n;j++){
   let p=V(...a).lerp(V(...b),j/n),q=p.clone();q.y+=h;
   rod(p.toArray(),q.toArray(),j%3?.022:.039,ink,undefined,6)
   if(j%3===0)orb(...q.toArray(),.058,gold)
  }
 }
 function gallery(x,y,z,w,d,s=.41){
  box(x,y,z,w,.16,d,timber);box(x,y-.09,z,w+.04,.09,d-.09,brass);box(x,y-.18,z,w-.2,.12,d-.31,ink)
  for(let i of [-1,1]){
   rail([x+i*w*.49,y,z-d*.49],[x+i*w*.49,y,z+d*.49],s)
   rod([x+i*w*.36,y-.07,z+d*.43],[x+i*w*.36,y-.87,z-d*.21],.063,oak)
  }
  rail([x-w*.49,y,z+d*.49],[x+w*.49,y,z+d*.49],s)
 }
 // Timber chalets. The roof is individually coursed, with tin ridges, bricks and dormer shells
 function house(x,y,z,w,h,d,ry,pigment=cream,tiles=['9f3331','c04735','df5a38','d4553d','b3402b'],chim=false){
  local(x,y,z,0,ry,0,()=>{
   box(0,h/2,0,w,h,d,pigment);
   let height=w*.47,ro=.77;
   for(let i=0;i<8;i++){
    let k=(i+.5)/8;
    box(0,h+k*height,0,(1-k)*w,height/8+.005,d,pigment)
   }
   for(let i of [-1,1]){
    for(let j of [-1,1]){
     box(i*(w/2-.042),h/2,j*d/2,.11,h,.093,oak)
     rod([0,h+height,j*d*.51],[i*w/2,h,j*d*.51],.059,timber)
     rod([i*w/2,.04,j*d*.51],[i*w*.23,h*.38,j*d*.51],.046,timber,undefined,6)
    }
    box(0,.058,i*d*.51,w+.07,.14,.145,timber)
    box(0,h,i*d*.51,w+.118,.1,.143,bone)
    box(0,h+height*.45,i*d*.51,.08,height,.075,oak)
    let n=Math.max(1,Math.floor(w/.684));
    for(let j=0;j<n;j++)local((j+.5)*w/n-w*.5,h*.56,i*d*.5,0,i===1?0:pi,0,()=>window(0,0,0,w/n*.55,h*.52))
    local(i*w*.501,h*.54,0,0,i*pi/2,0,()=>window(0,0,0,d*.45,h*.53))
    let len=(w*.5+.16)/cos(ro);
    local(0,h+height,0,0,0,-ro*i,()=>{
     box(i*len*.5,0,0,len,.108,d+.376,oak)
     let n=Math.ceil((d+.375)/.25),m=Math.ceil(len/.26),bw=(d+.38)/n;
     for(let j=0;j<m;j++)for(let k=0;k<n;k++){
      box(i*(j+.5)*len/m,.08,(k+.5-n*.5)*bw,len/m+.016,.065+rand()*.023,bw*.981,pick(tiles),[0,0,-.101*i])
     }
     box(i*len,-.016,0,.054,.116,d+.392,brass)
    })
   }
   rod([0,h+height+.09,-d/2-.227],[0,h+height+.09,d/2+.227],.095,tiles[0])
   if(w>1.21)port(0,h+height*.4,d/2+.04,w*.088)
   if(chim){
    box(-w*.28,h+height*.57,-.22,.28,height*1.35,.309,red);
    for(let j=0;j<2;j++)box(-w*.28,h+height*1.25-.13*j,-.22,.35,.064,.35,cream)
   }
  })
 }
 gallery(-3.27,6.72,1.05,2.25,2.05);
 house(-3.27,6.83,.83,1.74,1.13,1.28,-.27,'f1d39c',undefined,true);
 gallery(-.63,6.2,2.07,1.99,1.12,.36);
 house(-.68,6.29,1.89,1.48,.91,.88,-.07)
 gallery(-1.21,7.69,.31,3.12,2.31);
 house(-1.22,7.74,.31,2.79,1.46,1.83,-.036,'ebc67a',undefined,true)
 gallery(2.53,6.92,1.26,2.17,2.11)
 house(2.47,7.02,1.186,1.66,1.22,1.2,.34)
 house(.48,7.14,-1.16,2.28,1.7,1.65,2.94,cream,undefined,true)
 house(-2.61,6.62,-1.22,1.58,1.27,1.34,3.21,'e3b17e')
 house(-2.79,3.72,1.94,1.21,.74,.87,-.58)
 gallery(-4.18,4.22,.05,1.73,1.73,.39)
 house(-4.305,4.31,-.12,1.12,.93,1.16,-.57,'f7ddad')
 house(1.47,3.51,-2.81,1.86,1.07,1.25,pi)
 // Clocktower and weather station
 local(.75,7.64,.39,0,0,-.033,()=>{
  cyl(0,1.04,0,.86,2.32,'ae5f40',.66,12)
  for(let i=0;i<12;i++)local(0,0,0,0,i*tau/12,0,()=>{
   box(0,1.96,.69,.335,.68,.094,light);box(.177,1.97,.701,.046,.74,.08,timber)
   box(0,1.99,.736,.381,.041,.069,brass)
  })
  for(let [y,r] of [[.07,.94],[1.43,1.01],[1.63,.83],[2.37,.89],[2.46,.92]])cyl(0,y,0,r,.117,y===1.43?iron:brass,r,24)
  port(0,.77,.858,.416)
  port(.79,.741,0,.345,pi*.5)
  for(let j=0;j<7;j++)cyl(0,2.57+.177*j,0,1.04*(1-j/7)**1.58,.199,j%2?'437a76':'5a9383',1.03*(1-(j+1)/7)**1.58,16)
  orb(0,3.78,0,.123,gold);cyl(0,3.99,0,.027,.779,ink)
 })
 // Boiler flues, spark arrestors, an access ladder
 const stacks=[]
 function stack(x,y,z,h,r,lean){
  local(x,y,z,.046,0,lean,()=>{
   cyl(0,.5*h,0,r*1.22,h,iron,r,24)
   for(let i=0;i<6;i++){
    let q=r*(1.233-.22*i/6);
    cyl(0,h*(i+.5)/6,0,q,h*.155,i==4?'da9b67':pick(['905147','6c4b45','9d5543']),q-r*.03,22)
    cyl(0,h*i/6,0,q*1.069,.079,i%2?iron:brass,q*1.069,22);
   }
   cyl(0,h-.31,0,r*1.11,.132,black,r*1.17,24)
   cyl(0,h-.146,0,r*1.23,.19,red,r*1.4,24)
   cyl(0,h-.016,0,r*1.47,.115,brass,r*1.47,24)
   cyl(0,h+.045,0,r*1.21,.013,black,r*1.21,24)
   for(let j=0;j<12;j++)orb(sin(j*pi/6)*r*1.326,h-.136,cos(j*pi/6)*r*1.326,.039,brass)
   stacks.push([V(0,h,0).applyMatrix4(origin),r])
   if(r>.32){
    for(let a of [-1,1])rod([a*.154,.05,r*1.46],[a*.154,h-.31,r*1.38],.024,iron)
    for(let i=.11;i<h-.31;i+=.249)box(0,i,r*(1.46-.08*i/h),.344,.031,.044,brass)
   }
  })
 }
 gallery(2.92,6.98,-.44,2.11,1.83,.5)
 stack(2.32,7.11,-.68,4.58,.367,-.138);
 stack(3.17,7.06,-.51,3.77,.384,-.233);
 stack(3.52,6.85,.403,2.62,.244,-.301);
 stack(-3.03,7.38,-.75,2.83,.258,.19)
 pipe([[3.21,6.08,1.33],[3.87,6.45,1.17],[4.12,6.98,.51],[4.15,7.55,.51],[3.64,7.73,.55]],.174,brass)
 function rope(a,b,q){
  let u=V(...a).lerp(V(...b),.5);u.y-=q;
  shape(new T.TubeGeometry(new T.CatmullRomCurve3([V(...a),u,V(...b)]),14,.018,5),[0,0,0],[1,1,1],ink)
 }
 rope([-3.35,8.81,-.65],[.86,11.72,.39],1.25)
 rope([.87,11.63,.39],[4.13,9.13,.32],1.09)
 rope([2.96,11.52,-.36],[4.34,7.24,.61],.36)
 rope([-4.7,4.65,.85],[-3.58,10.11,-.63],.36)
 rope([-4.62,4.73,-.78],[-3.58,10.13,-.66],.33)
 const flags=[]
 function flag(x,y,z,w){
  let geom=new T.PlaneGeometry(w,w*.411,14,4);
  const mesh=new T.Mesh(geom,new T.MeshLambertMaterial({color:0xca3123,side:T.DoubleSide}));
  mesh.position.set(x-3,y,z);root.add(mesh);flags.push([mesh,w])
 }
 flag(.896,11.79,.39,1.19)
 rod([-2.17,9.86,.42],[-2.17,11.37,.42],.03,iron)
 orb(-2.17,11.39,.42,.073,brass)
 flag(-2.17,11.16,.42,.81)
 // Wind scoops, a suspended service deck, relief valves and lifting tackle
 gallery(3.847,4.004,-.11,2.36,1.44,.41)
 rod([4.977,3.848,.376],[3.023,2.95,.099],.096,iron)
 rod([4.977,3.848,-.656],[2.945,2.95,-.74],.092,oxide)
 for(let z of [-.69,.38]){
  rod([-4.84,4.03,z],[-3.18,3.18,z],.107,iron)
  rod([-4.787,4.05,z],[-4.13,3.694,z],.129,brass)
 }
 for(let side of [-1,1]){
  let x=side*3.61,y=side<0?5.7:4.638,z=side<0?-.44:-.63;
  for(let i=0;i<3;i++)local(x,y+.457*i,z,0,.39*side,side*(.084+i*.256),()=>{
   const len=1.86-.153*i, p=[side*len,0,0];
   rod([0,0,0],p,.234,i===1?oxide:'8f4f39',.381,18)
   for(let t of [.16,.21,.62,.87,.98]){
    let r=.293+.156*t;
    rod([side*len*(t-.016),0,0],[side*len*(t+.015),0,0],r,t===.98?brass:iron,r,18)
   }
   rod([side*len*.99,0,0],[side*len*1.017,0,0],.367,black,.37,18);
   for(let j=-2;j<=2;j++){
    let u=.124*j;
    box(side*len*1.027,u,0,.046,.045,Math.sqrt(.366*.366-u*u)*2,brass)
   }
  })
 }
 rod([-4.88,4.2,.23],[-5.67,4.2,.23],.039,ink)
 rod([-4.83,4.64,.23],[-5.63,4.2,.23],.024,brass)
 rod([-5.61,4.2,.23],[-5.61,3.39,.23],.017,iron)
 ring(-5.61,3.32,.23,.082,.021,brass)
 cyl(-5.61,3.078,.23,.125,.31,lamp,.156,6)
 cyl(-5.61,3.25,.23,.208,.092,iron,.088,6)
 cyl(-5.61,2.925,.23,.109,.083,brass,.161,6)
 orb(-5.61,2.85,.23,.05,ink)
 rope([4.92,4.32,.45],[3.92,8.54,.47],.506)
 rod([-3.48,7.78,-.52],[-2.86,10.92,-.61],.067,oak)
 rod([-4.14,10.47,-.61],[-2.56,10.47,-.61],.042,brass)
 rope([-4.14,10.47,-.61],[-3.23,6.99,.78],.73)
 rope([-2.86,10.92,-.61],[.74,9.53,.36],.87)
 flag(-2.89,10.8,-.61,.698)
 function valve(x,y,z,r,ry=0){
  local(x,y,z,0,ry,0,()=>{
   disk(0,0,0,r*.91,r*.93,ink)
   disk(0,0,r*.39,r*.73,r*.23,brass)
   disk(0,0,r*.61,r*.13,r*.68,iron)
   for(let j=0;j<3;j++)box(0,0,r*.94,.041,r*2,.048,red,[0,0,pi/3*j])
   ring(0,0,r*.94,r,.046,red)
   disk(0,0,r*.99,r*.256,.102,gold,6)
  })
 }
 valve(.25,4.72,2.615,.26)
 valve(-1.34,2.747,2.213,.237,-.24)
 valve(2.88,5.19,1.53,.283,.48)
 for(let s of [-1,1]){
  let x=s*3.339-.24;
  for(let i of [-1,1]){
   part=legs.find(leg=>leg.s===s&&leg.f===i).lower.id
   let kneeX=x+(i<0?.33*s:0)
   for(let z of [1.31,1.73,2.103])disk(kneeX,1.59,(z+(i<0?.13:0))*i,.428,.068,z>2?oxide:brass)
   for(let j=0;j<14;j++){
    let a=tau*j/14;
    box(kneeX+.428*sin(a),1.59+.428*cos(a),(1.73+(i<0?.13:0))*i,.114,.096,.135,iron,[0,0,-a]);
   }
  }
 }
 part=0
 for(let i=0;i<3;i++){
  let y=2.423+.157*i;
  pipe([[-1.031,y,1.796],[-1.76,y+.148,1.93],[-2.77,y+.386,1.58],[-3.32,y+.791,.531]],.052,i===1?oxide:brass)
 }
 // Small volumes of light just outside the glass
 const haze=document.createElement('canvas');haze.width=haze.height=128;
 const hc=haze.getContext('2d'),hg=hc.createRadialGradient(64,64,0,64,64,64);
 hg.addColorStop(0,'rgba(255,175,72,.73)');hg.addColorStop(.31,'rgba(255,129,36,.36)');hg.addColorStop(1,'rgba(255,97,27,0)');hc.fillStyle=hg;hc.fillRect(0,0,128,128)
 const haloMat=new T.SpriteMaterial({map:new T.CanvasTexture(haze),depthWrite:false,transparent:true,blending:T.AdditiveBlending});
 for(let [x,y,z,r] of [[-1.21,5,2.982,3.41],[1.55,5.78,2.39,1.62],[-2.89,5.89,2.61,1.8],[.76,9.59,1.301,2.33],[-1.26,8.61,1.426,3.63],[-3.49,7.52,1.71,2.32],[2.52,7.61,1.36,2.16],[.58,3.18,3.26,.98],[2.28,3.18,3.26,.98],[-5.61,3.08,.44,.96]]){
  let o=new T.Sprite(haloMat);o.position.set(x-3,y,z);o.scale.setScalar(r);root.add(o)
 }
 // Suspended porch, iron stair stringers, glazed red door
 const porchX=1.42,porchY=1.88,porchZ=2.72;
 const stair=carrier(root,'Folding gangway',porchX-3,porchY,porchZ+1.235)
 local(porchX,porchY,porchZ,0,0,0,()=>{
  box(0,-.14,-.05,2.97,.18,2.65,iron)
  for(let i=0;i<13;i++){
   let z=-1.27+i*.2;
   box(0,-.045,z,3,.083,.193,pick([bone,wood,timber,wood]))
   for(let s of [-1,1])orb(s*1.39,-.003,z,.023,iron)
  }
  box(0,-.116,1.24,3.19,.18,.13,timber)
  box(0,-.21,1.29,3.13,.048,.057,brass)
  for(let s of [-1,1]){
   rail([s*1.47,0,-.98],[s*1.47,0,1.21],.693)
   rail([s*1.47,0,1.21],[s*.625,0,1.21],.693)
   rod([s*1.28,-.21,1.18],[s*.88,-.68,-1.27],.11,iron)
   part=stair.id
   rod([s*.54,-.166,1.13],[s*.54,-1.96,3.08],.073,iron)
   rail([s*.621,0,1.235],[s*.621,-1.69,3.06],.683)
   for(let j=0;j<6;j++){
    let v=j*.2;
    rod([s*.621,-1.69*v,1.235+1.823*v],[s*.621,.68-1.69*v,1.235+1.823*v],.028,iron)
   }
   part=0
  }
  part=stair.id
  for(let j=0;j<10;j++){
   let y=-.19*(j+1),z=1.38+j*.196;
   box(0,y,z,1.31,.093,.239,wood)
   box(0,y-.056,z+.102,1.34,.044,.063,brass)
  }
  part=0
  box(0,1.09,-.638,2.379,2.18,1.256,cream)
  for(let j=0;j<19;j++)box(0,.061+j*.114,-.021,2.394,.108,.061,pick(['!wdeaa70','!we3b379','!wfed696','!wf2ca89']))
  for(let s of [-1,1]){
   box(s*1.14,1.096,.03,.135,2.19,.18,timber)
   box(s*.546,.937,.085,.141,1.874,.168,timber)
   box(s*.526,.923,.16,.047,1.84,.064,bone)
   box(s*.555,.128,.127,.214,.256,.197,iron)
   box(s*1.15,1.8,.382,.125,.135,.762,timber)
   rod([s*1.15,1.417,.11],[s*1.15,1.807,.652],.05,oak)
   for(let j=0;j<3;j++)orb(s*1.14,.36+.656*j,.127,.032,brass)
  }
  box(0,1.917,.092,1.36,.142,.17,oak)
  box(0,1.86,.163,1.09,.036,.067,brass)
  box(0,.029,.144,1.07,.064,.23,bone)
  box(0,.941,.025,1.016,1.818,.031,black)

  box(0,1.989,.123,2.586,.18,.284,timber)
  for(let i=0;i<5;i++)for(let j=0;j<12;j++){
   box((j-5.5)*.238,2.38-(i+.5)*.121,-.51+i*.292,.235,.151,.345,pick(['bf4c36','9b3125','bf4934','d65a39']),[.48,0,0])
  }
  box(0,1.848,.842,2.923,.074,.073,brass)
  // A pair of curving wall lanterns
  for(let s of [-1,1])local(s*.854,1.367,.136,0,0,0,()=>{
   disk(0,0,-.05,.11,.084,iron)
   pipe([[0,0,0],[0,.126,.105],[0,.153,.22],[0,.087,.286]],.019,iron)
   cyl(0,-.079,.273,.096,.23,lamp,.112,8)
   for(let j=0;j<4;j++)rod([sin(j*pi/2)*.108,.045,.273+cos(j*pi/2)*.108],[sin(j*pi/2)*.094,-.193,.273+cos(j*pi/2)*.094],.013,ink)
   cyl(0,.062,.273,.156,.096,iron,.039,8);cyl(0,-.202,.273,.074,.061,brass,.127,8);orb(0,-.251,.273,.047,iron)
  })
  for(let s of [-1,1])local(s*1.022,0,.617,0,0,0,()=>{
   cyl(0,.179,0,.149,.353,'bf623d',.216,13);cyl(0,.341,0,.239,.069,'e18d54',.235,13);cyl(0,.378,0,.207,.01,ink)
   for(let i=0;i<16;i++){
    let a=rand()*tau;let b=[sin(a)*.29*rand(),.477+rand()*.26,cos(a)*.29*rand()]
    rod([0,.35,0],b,.038,'!a397053',.006,5)
    if(i%3===0)for(let j=0;j<5;j++)orb(b[0]+sin(j*tau/5)*.044,b[1]+cos(j*tau/5)*.041,b[2],.034,i%2?'!afff5bb':'!afc746b')
   }
  })
 })
 hinge.position.set(-3+porchX-.464,porchY+.045,porchZ+.091);
 dynamic=true;origin=m4();
 box(.464,.887,0,.94,1.774,.078,oak)
 for(let j=0;j<7;j++)box(.071+j*.131,.887,.035,.126,1.735,.05,pick(['!wa63124','!wb54528','!w9f3221','!wa93728']))
 for(let j of [.072,.787,1.684]){
  box(.46,j,.073,.913,.104,.044,'!w772722')
  box(.46,j-.036,.099,.912,.021,.016,brass)
  for(let x of [.083,.846])orb(x,j,.106,.021,brass)
 }
 port(.464,1.245,.072,.282,0,true)
 for(let y of [.215,.701,1.6]){
  box(.122,y,.113,.286,.049,.024,iron)
  for(let x of [.042,.197])orb(x,y,.133,.017,brass)
 }
 disk(.784,.921,.078,.066,.028,iron);orb(.784,.921,.173,.056,gold);disk(.784,.921,.122,.019,.082,brass)
 ring(.503,.623,.134,.077,.014,brass);orb(.503,.686,.128,.034,gold)
 dynamic=false;origin=M;
 // At rest the porch sets down its two brass jacks. Striped shop shades
 // unroll over the side galleries, bringing their flower boxes into view.
 const modelSeed=seed
 for(let s of [-1,1]){
  let x=porchX+s*1.27,z=porchZ+1.05,y=porchY-.18
  const stay=carrier(root,'Veranda jack '+s,x-3,y,z)
  stays.push(stay);part=stay.id
  cyl(x,y-.44,z,.1,.91,oxide,.147,10)
  cyl(x,y-1.15,z,.073,.89,brass,.078,10)
  for(let j of [.075,.16,.788,.888,1.476])cyl(x,y-j,z,j>1?.112:.15,.071,j<.75?brass:iron,undefined,12)
  cyl(x,y-1.58,z,.248,.151,oxide,.109,12)
  cyl(x,y-1.668,z,.272,.07,iron,undefined,12)
  let ax=s<0?-4.196:4.216,ay=s<0?5.32:5.362,az=s<0?.606:.677
  const shade=carrier(root,'Sun canopy '+s,ax-3,ay,az)
  awnings.push(shade);part=shade.id
  local(ax,ay,az,0,0,0,()=>{
   const cloth=s<0?'!a287b81':'!ab6452b'
   rod([-.988,0,0],[.988,0,0],.062,iron)
   for(let i=0;i<11;i++){
    const hue=i%2?'!affe3a6':cloth,xx=(i-5)*.18
    for(let j=0;j<4;j++){
     let t=(j+.5)/4
     box(xx,-.393*t-.048*sin(pi*t),t*1.49,.181,.044,.401,hue,[Math.atan((.393+.15*cos(pi*t))/1.49),0,0])
    }
    box(xx,-.448,1.49,.181,.145,.025,hue)
    disk(xx,-.5,1.49,.091,.028,hue,12)
    if(i%2===0){
     rod([xx,-.527,1.49],[xx,-.656,1.49],.009,brass)
     orb(xx,-.7,1.49,.051,lamp,.069)
    }
   }
   for(let q of [-1,1]){
    let u=q*.954
    rod([u,-.787,0],[u,-.4,1.486],.028,brass)
    orb(u,-.384,1.491,.064,brass)
    rod([u,-1.211,1.02],[u,-.375,1.439],.031,oxide)
   }
   box(0,-1.119,.97,1.89,.26,.392,wood)
   for(let a of [-1,1])box(0,-1.12+.109*a,.974,1.974,.048,.453,brass)
   for(let i=0;i<29;i++){
    let x=rand()*1.787-.893,y=-.96+.266*rand(),z=1+.19*rand()
    let col=pick(['!a91b641','!a577f29','!a537b41'])
    rod([x,-1.061,.934],[x,y,z],.022,col,.01,5)
    orb(x,y-.082,z,.078,col,.108,.09)
    if(i%2)continue
    let petals=pick(['!affcc59','!aff764a','!afff6cb','!af08295'])
    for(let k=0;k<5;k++)orb(x+.057*sin(k*tau/5),y+.057*cos(k*tau/5),z,.044,petals)
    orb(x,y,z+.05,.038,'!aeaaa24')
   }
  })
 }
 seed=modelSeed;part=0
 for(let [name,{P,N,U,I,C}] of Object.entries(batch)){
  let g=new T.BufferGeometry();
  for(let [k,arr,n] of [['position',P,3],['normal',N,3],['color',C,3],['uv',U,2]])g.setAttribute(k,new T.Float32BufferAttribute(arr,n))
  g.setIndex(I);
  const {node,pivot}=parts[Number(name.slice(0,-1))]
  if(pivot)g.translate(-pivot.x,-pivot.y,-pivot.z)
  let mesh=new T.Mesh(g,mats[name.slice(-1)]);
  mesh.castShadow=mesh.receiveShadow=true;
  node.add(mesh)
  delete batch[name]
 }
 function smokePuff(){
  const c=document.createElement('canvas');c.width=c.height=128;
  let g=c.getContext('2d');
  for(let j=0;j<97;j++){
   let a=rand()*tau,b=rand()*37,x=64+sin(a)*b,y=64+cos(a)*b,r=14+rand()*17;
   let d=g.createRadialGradient(x,y,0,x,y,r);
   d.addColorStop(0,'rgba(255,251,239,.264)');d.addColorStop(.63,'rgba(229,221,207,.095)');d.addColorStop(1,'rgba(247,245,235,0)');
   g.fillStyle=d;g.fillRect(0,0,128,128);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map
 }
 let puff=smokePuff(),smoke=[];
 for(let [p,r] of stacks)for(let j=0;j<14;j++){
  let m=new T.SpriteMaterial({map:puff,opacity:.31,depthWrite:false,rotation:rand()*tau}),o=new T.Sprite(m)
  root.add(o);smoke.push([o,p,r,j/14,rand()*tau])
 }
 const views={
  port:{eye:[-5.41,4.35,6.56],at:[-4.07,5.13,2.53],fov:41},
  roof:{eye:[4.91,11.58,6.69],at:[-1.62,9.16,0],fov:43},
  foot:{eye:[-9.65,1.24,5.11],at:[-6.15,1.47,1.81],fov:39},
  door:{eye:[-.46,3.61,6.43],at:[-1.57,2.856,2.872],fov:42}
 }
 const clamp=(q,min=0,max=1)=>Math.max(min,Math.min(max,q))
 const ease=q=>(q=clamp(q))*q*(3-2*q)
 const d=V(),bend=V(),normal=V(),link=V()
 function pose(park,stride,speed,trailX,trailZ,groundFn,heat){
  const ground=(x,z)=>groundFn?groundFn(x,z):0
  // Drained pistons keep the boiler low. The entrance has its own hand winch.
  const stance=(1-park)*heat,walk=speed*stance
  suspension.position.y=stance*.215+walk*.073*sin(stride*2-.7)
  suspension.rotation.set(walk*.013*sin(2*stride),0,walk*.029*cos(stride-.38))
  suspension.updateMatrix();root.updateMatrix()
  const folded=ease((.7-park)/.7)
  const extension=ease((park-.26)/.74)
  const groundY=clamp(ground(stair.pivot.x,5.98),-2,1.48)
  stair.node.scale.set(1,.28+((porchY-groundY)/1.854-.28)*extension,.37+.63*extension)
  stair.node.rotation.x=folded*2.14
  for(const {node,pivot} of stays){
   node.scale.y=.06+ease(park*1.16)*(Math.max(.08,(pivot.y-ground(pivot.x,pivot.z))/1.69)-.06)
  }
  for(const {node} of awnings){
   const amt=ease((park-.1)/.87)
   node.scale.set(1,.068+.932*amt,.055+.945*amt)
   node.visible=amt>.006
  }
  for(const {s,f,upper,lower,foot,uLen,lLen,u,l} of legs){
   const A=upper.node.position,B=lower.node.position,E=foot.node.position
   A.copy(upper.pivot).applyMatrix4(root.matrix).applyMatrix4(suspension.matrix)
   // Diagonal pairs alternate. During stance the planted foot slides backward
   // in chassis space at the same rate as the moving chassis advances.
   const phase=stride/tau+(s*f>0?.5:0)
   const step=phase-Math.floor(phase),plant=.54
   const swing=clamp((step-plant)/(1-plant))
   const advance=walk*pi*(plant*.5-step+ease(swing))
   E.copy(foot.pivot)
   E.x+=advance*trailX;E.z+=advance*trailZ
   E.y+=ground(E.x,E.z)+walk*.592*sin(pi*swing)**2
   normal.set(ground(E.x-.5,E.z)-ground(E.x+.5,E.z),1,ground(E.x,E.z-.5)-ground(E.x,E.z+.5)).normalize()
   foot.node.quaternion.setFromUnitVectors(Y,normal)
   // Solve both struts to the same knee, with a telescoping piston at full reach.
   d.subVectors(E,A)
   const distance=Math.max(.001,d.length())
   d.multiplyScalar(1/distance)
   const scale=Math.max(1,distance/((uLen+lLen)*.992))
   const proj=(distance*distance+scale*scale*(uLen*uLen-lLen*lLen))/(2*distance)
   const depth=Math.sqrt(Math.max(0,(scale*uLen)**2-proj**2))
   bend.copy(u).addScaledVector(d,-u.dot(d)).normalize()
   B.copy(A).addScaledVector(d,proj).addScaledVector(bend,depth)
   upper.node.quaternion.setFromUnitVectors(u,link.subVectors(B,A).normalize())
   lower.node.quaternion.setFromUnitVectors(l,link.subVectors(E,B).normalize())
   upper.node.scale.setScalar(scale);lower.node.scale.setScalar(scale)
  }
 }
 // Smoke is released into the world. Preserve the emission point at each
 // puff's birth, including changes of direction and suspension height.
 const tail=[],worldToBody=m4(),past=V()
 function remember(t){
  root.updateWorldMatrix(true,false)
  worldToBody.copy(root.matrixWorld).invert()
  let last=tail[tail.length-1]
  if(last && (t<last.t || t-last.t>2 || v.setFromMatrixPosition(root.matrixWorld).distanceToSquared(tmp.setFromMatrixPosition(last.mat))>100)){
   tail.length=0;last=null
  }
  if(!last||t-last.t>=.05){
   let slot=tail.length>=98?tail.shift():{mat:m4()}
   slot.t=t;slot.mat.copy(root.matrixWorld);tail.push(slot)
  }
 }
 function emitted(out,p,time){
  let lo=0,hi=tail.length-1
  while(hi-lo>1){
   const mid=(lo+hi)>>1
   if(tail[mid].t>time)hi=mid;else lo=mid
  }
  const a=tail[lo],b=tail[hi]
  out.copy(p).applyMatrix4(a.mat)
  if(a!==b)out.lerp(past.copy(p).applyMatrix4(b.mat),clamp((time-a.t)/(b.t-a.t)))
 }
 return {views,update(t,night=0,open=0,park=1,stride=0,speed=0,trailX=0,trailZ=-1,groundFn=null,heat=1){
  pose(park,stride,speed,trailX,trailZ,groundFn,heat)
  if(heat>0)remember(t)
  else tail.length=0
  hinge.rotation.y=-1.46*open;haloMat.opacity=night*.61;
  mats.l.emissiveIntensity=.016+night*(.27+1.7*heat);mats.t.emissiveIntensity=.34+night*1.38;
  for(let [mesh,w] of flags){
   let pos=mesh.geometry.attributes.position;
   for(let j=0;j<pos.count;j++){
    let u=j%15/14,v=.5-Math.floor(j/15)/4;
    pos.setXYZ(j,u*w*(1-.06*sin(u*7-t*6)),w*(v*.416*(1-u**1.65)+.066*sin(u*9-t*5.4)*u-u*.12),w*.136*sin(u*7-t*5.7+v)*u)
   }
   pos.needsUpdate=true;mesh.geometry.computeVertexNormals()
  }
  for(let [o,p,r,u,j] of smoke){
   let f=(t*(.22+r*.059)+u)%1,h=f*(3.54+1.73*r);
   // Warm-up starts at the chimney mouths and grows along the wind.
   o.visible=heat>f
   if(!o.visible)continue
   emitted(o.position,p,t-f/(.22+r*.059))
   o.position.x+=f*f*6.79+.321*sin(j+f*5)*f+.176*f;
   o.position.y+=h+.274*f*sin(j+f*6);o.position.z+=f*.46*cos(j+f*9);
   o.position.applyMatrix4(worldToBody)
   o.scale.setScalar(r*(1.72+f*6.31)*(1+.16*sin(j)));
   o.material.opacity=ease((heat-f)*5)*Math.min(1,34*f)*(.94-night*.5)*(1-f)**1.17;
   o.material.rotation=j+f*1.81;
   o.material.color.setRGB(.58+f*.35-night*.36,.572+f*.4-night*.344,.561+f*.41-night*.271)
  }
 }}
}
