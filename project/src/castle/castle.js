import * as T from "three";
import {boiler} from './boiler.js'
import {rigging} from './rigging.js'
import {crown} from './crown.js'
import {roofLane} from './rooflane.js'
import {skyGarden} from './garden.js'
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
  g.fillStyle='#f4f2ed';g.fillRect(0,0,512,512)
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
    if(i>53)continue;
    for(let j=0;j<90;j++){
     let l=rand()*r*.68, a=rand()*tau;
     disk(x+l*cos(a),y+l*sin(a),rand()**2*2.7,pick(['#69402da0','#cf6629b0','#6c261592','#3b1b10a1','#ffc98a73']));
    }
    if(i%2==0)g.fillStyle='#84351033',g.fillRect(x,y,rand()*2,r*rand()*3);
   }
   for(let i=0;i<480;i++){let x=512*rand(),y=512*rand();g.fillStyle=pick(['#fffdcea7','#67301f68']);g.fillRect(x,y,22*rand(),.72)}
  }
  let im=g.getImageData(0,0,512,512);
  for(let i=0;i<im.data.length;i+=4){let k=(rand()-.5)*22;for(let j=0;j<3;j++)im.data[i+j]+=k}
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
 const mats={v:material({specular:0x0b1210}),m:material({map:rust,bumpMap:rust,bumpScale:.016,side:T.DoubleSide}),w:material({map:woodMap,bumpMap:woodMap,bumpScale:.014}),g:material({map:patina('alloy'),bumpMap:rust,bumpScale:.005,shininess:36,specular:0xffc871}),a:material({map:rust}),l:material({map:patina('glass'),emissive:0xffa434}),t:material({emissive:0xff912d})};
 const batch={},M=m4().makeTranslation(-3,0,0), unit=m4(), mat3=new T.Matrix3(),v=V(),c=new T.Color(),tmp=V();
 let dynamic=false, origin=M,part=0;
 const hinge=new T.Group();root.add(hinge);
 const parts=[{node:root},{node:hinge}],legs=[],stays=[]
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
  const tint=a.color,shade=kind!=='l'&&kind!=='t'
  c.set('#'+col)
  for(let i=0;i<a.position.count;i++){
   v.fromBufferAttribute(a.position,i).applyMatrix4(tr);
   P.push(v.x,v.y,v.z);
   let baseShade=1;
   if(!dynamic&&shade){
    let dx=(v.x+3.3)/4.32,dz=v.z/3.66,dy=(v.y-4.65)/4.5;
    let dist=dx*dx+dz*dz+dy*dy;
    baseShade=.61+.39*Math.min(1,dist);
    // Crevices below eaves and around the belly stay cool even in full sun.
    if(v.y>4.45&&v.y<5.46)baseShade*=.77+.23*Math.min(1,Math.abs(v.y-5.08)*2)
   }
   v.fromBufferAttribute(a.normal,i).applyNormalMatrix(mat3);
   baseShade*=1+Math.min(0,v.y)*.207;
   const cool=.75+.25*v.y
   N.push(v.x,v.y,v.z);U.push(a.uv.getX(i),a.uv.getY(i))
   C.push(c.r*baseShade*(shade?.86+.14*cool:1)*(tint?tint.getX(i):1),
          c.g*baseShade*(shade?1.024:1)*(tint?tint.getY(i):1),
          c.b*baseShade*(shade?1.09+.42*(1-cool):1)*(tint?tint.getZ(i):1))
  }
  if(geo.index)for(let i of geo.index.array)I.push(offset+i);else for(let i=0;i<a.position.count;i++)I.push(offset+i)
 }
 let cube=new T.BoxGeometry(), ball=new T.SphereGeometry(1,16,10), bead=new T.SphereGeometry(1,6,4);
 const rivet=new T.IcosahedronGeometry(1)
 rivet.setAttribute('normal',rivet.attributes.position)
 const cache={};
 function cyl(x,y,z,r,h,col,rt=r,n=16,rot){
  let k=n+'-'+(rt/r).toFixed(3); shape(cache[k]??=new T.CylinderGeometry(rt/r,1,1,n),[x,y,z],[r,h,r],col,rot)
 }
 function box(x,y,z,w,h,d,col,rot){shape(cube,[x,y,z],[w,h,d],col,rot)}
 function orb(x,y,z,r,col,h=r,d=r){shape(r<.091?rivet:r<.2?bead:ball,[x,y,z],[r,h,d],col)}
 const facing=[pi/2,0,0];
 function disk(x,y,z,r,d,col,n=20){cyl(x,y,z,r,d,col,r,n,facing)}
 function ring(x,y,z,r,d,col,rot,seg=30){
  const k='r'+seg+'-'+(d/r).toFixed(3);shape(cache[k]??=new T.TorusGeometry(1,d/r,6,seg),[x,y,z],[r,r,r],col,rot)
 }
 function rod(a,b,r,col,r1=r,n=9){
  const u=V(...a),w=V(...b);let len=u.distanceTo(w),mid=u.clone().lerp(w,.5), rot=new T.Quaternion().setFromUnitVectors(Y,w.sub(u).normalize());
  cyl(...mid.toArray(),r,len,col,r1,n,rot)
 }
 const brass='!gffcb85',gold='!gfff3be',black='!a291f26',ink='!a3b3032',iron='!a544f53', oxide='52817b',jade='76a48c',red='b75338',cream='ffe4b4',wood='!wb66b39',oak='!w6c3525',timber='!w79432a',bone='!wd09a57',light='!lffffff',lamp='!tffdb75';
 function pipe(pts,r=.13,col=oxide){
  let path=new T.CatmullRomCurve3(pts.map(a=>V(...a)));
  shape(new T.TubeGeometry(path,6*pts.length,r,9,false),[0,0,0],[1,1,1],col);
  for(let i=0;i<=1;i+=.2){
   let a=path.getPointAt(i),n=path.getTangentAt(i),P=d=>a.clone().addScaledVector(n,d*r).toArray();
   rod(P(-.3),P(.3),r*1.23,iron);rod(P(-.21),P(.13),r*1.28,brass)
  }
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
    if(r>.42){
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
 const plates=['9f5c49','955245','974e3b','773e3f','a06154','954c3e','7c4947','774548','ac694e']
 const steel=['3e4851','455258','354251','303c46','475965','4b5057']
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
     if(!small&&j>1&&j<7)for(let t=0;t<5;t++){
      let f=a+.024+t*.20*theta,l=lat+step*.93;
      orb(-R*size*cos(f)*sin(l),H*size*cos(l),D*size*sin(f)*sin(l),.042,t%2?iron:'!a81756a')
     }
    }
   }
   for(let f of [-.705,-.38,.002,.38,.705]){
    let q=Math.sqrt(1-f*f),d=small?.032:.055;
    const scale=V(R*q*1.024,D*q*1.024,R*q);
    shape(new T.TorusGeometry(1,d/(R*q),6,56),[0,f*H,0],scale.toArray(),f===.002?'786857':iron,facing)
   }
  })
 }
 const kit={local,shape,box,orb,rod,cyl,ring,disk,rand,pick}
 shell(-.18,4.01,-.15,3.48,2.59,2.54,steel)
 shell(-.64,6.04,-.02,3.06,2.15,2.29,steel,true)
 shell(-2.59,4.08,.16,1.68,1.87,1.78)
 shell(1.79,5.63,.21,1.94,2.14,1.90,plates,true)
 shell(.8,3.39,-1.66,1.92,1.78,1.46,plates,true)
 // Four sprung mechanical legs with reinforced knees and articulated claws
 for(let s of [-1,1])for(let f of [-1,1]){
  // The veranda occupies the front right corner. Seat that hip outboard
  // and slightly aft, so its piston and knee clear the deck on a long stride.
  const byPorch=s===1&&f===1
  const x=byPorch?3.03:s*(f>0?2.15:2.48)-.24,z=byPorch?.58:f*1.1
  const a=[x,3.15,z],b=[x+s*1.19,1.59,z+.55*f],e=[x+s*(byPorch?1.22:.68),.35,z+f*.9]
  function brace(A,B,r){
   let v=t=>V(...A).lerp(V(...B),t).toArray()
   rod(A,B,r,black,r*.7,12);
   rod(v(.11),v(.72),r*1.18,A===a?'918341':'58765c',r*.87,12)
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
  legs.push({s,f,byPorch,upper,lower,foot,uLen:u.length(),lLen:l.length(),u:u.normalize(),l:l.normalize()})
  part=upper.id;brace(a,b,.313)
  // Overlapping brass skirts turn with the upper piston, not with the hull.
  local(...a,0,0,s*.643,()=>{
   for(let j=0;j<3;j++){
    const r=.619-j*.092,y=-.398-j*.386
    cyl(0,y,0,r,.45,j===1?'a28a49':'b7a452',r*.67,11)
    cyl(0,y-.212,0,r*1.053,.107,'5f6643',r,11)
    cyl(0,y-.147,0,r,.045,'dbbf70',r,11)
    for(let k=-2;k<=2;k++)orb(r*.901*sin(k*.67),y-.086,r*.901*cos(k*.67)*f,.047,ink)
   }
  })
  part=lower.id;brace(b,e,.191)
  for(let p of [a,b,e]){
   part=p===a?0:p===b?lower.id:foot.id
   let [x,y,z]=p,r=p===a?.508:p===b?.33:.242;
   disk(x,y,z,r,2.9*r,iron,16);disk(x,y,z,r*.83,3.02*r,brass,20);
   disk(x,y,z,r*.61,3.15*r,oxide);disk(x,y,z,r*.36,3.32*r,black,6);
   disk(x,y,z,r*.21,3.42*r,gold,6);
   for(let i=0;i<8;i++)orb(x+r*.72*cos(i*pi/4),y+r*.72*sin(i*pi/4),z+f*1.52*r,r*.105,iron)
  }
  if(f===1&&s===-1){
   // The port steam manifold occupies the space above this knee.
   part=lower.id
   pipe([[b[0]-.18,b[1]-.15,b[2]+.22],[b[0]-.32,1.015,b[2]+.39],
         [e[0]-.56,.605,e[2]+.25],[e[0]-.17,.362,e[2]+.139]],.068,oxide)
  }else{
   part=upper.id
   pipe([[x+s*.18,3.1,z+.59*f],[x+s*.92,2.998,z+.866*f],
         [x+s*1.54,2.53,z+.976*f],[b[0]+s*.19,b[1]+.095,b[2]+.263*f]],.083,oxide)
  }
  part=foot.id
  for(let j=-1;j<=1;j++){
   let p=[e[0]+j*.53,.23,e[2]+.57*f],q=[e[0]+j*.79,.074,e[2]+f*.915];
   let tip=[e[0]+j*.98,.012,e[2]+f*(j?1.078:1.263)]
   rod(e,p,.149,'406c62',.1);orb(...p,.129,'919148')
   rod(p,q,.109,'416665',.084);orb(...q,.099,'7f8b62');rod(q,tip,.099,'3b4f50',.019)
  }
  orb(e[0],.1,e[2],.367,iron,.135,.38)
  part=0
 }
 // A shipyard of rooms on cantilevered joists, below the boiler dome.
 const tileSlope=roofLane(kit,port)
 crown(kit)
 const bush=skyGarden(kit)
 for(const cluster of [
  [1.24,8.32,1.58,1.01,.95,.84],[1.96,8.13,1.59,.87,.83,.8],
  [2.71,7.88,1.14,1.17,1.02,.95],[3.51,7.83,.55,.82,.77,.77],
  [3.66,7.05,.99,.65,.67,.62],[3.98,6.22,1.47,.43,.41,.47],
  [1.96,7.85,-1.43,1.36,.96,.77],[2.77,7.46,-1.71,1.09,.76,.8],
  [-3.86,7.46,-.59,.576,.559,.78],[-3.91,7.32,.57,.477,.512,.554],
  [.11,5.39,2.91,.83,.68,.57],[.86,5.24,2.94,.74,.58,.55],
  [1.4,5.1,2.73,.44,.4,.47],[-.84,5.34,-2.92,.97,.64,.62]
 ])bush(...cluster)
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
 // Rotate a whole batched subassembly about its own axle.
 function movingPart(name,[x,y,z],add){
  const slot=carrier(root,name,x-3,y,z)
  part=slot.id;add();part=0
  return slot.node
 }
 const flutter=rigging(kit,root,movingPart)
 // Boiler flue, spark arrestor and an access ladder
 const stacks=[]
 function stack(x,y,z,h,r,lean){
  local(x,y,z,.046,0,lean,()=>{
   cyl(0,.5*h,0,r*1.22,h,iron,r,24)
   for(let i=0;i<6;i++){
    let q=r*(1.233-.22*i/6);
    cyl(0,h*(i+.5)/6,0,q,h*.155,i==4?'ab6b56':pick(['875043','754e4b','995845']),q-r*.03,22)
    cyl(0,h*i/6,0,q*1.069,.079,i%2?iron:brass,q*1.069,22);
   }
   cyl(0,h-.31,0,r*1.11,.132,black,r*1.17,24)
   cyl(0,h-.146,0,r*1.23,.19,red,r*1.4,24)
   cyl(0,h-.016,0,r*1.47,.115,'524342',r*1.47,24)
   for(let k of [.08,.24,.37,1.01,1.92,2.096,3.41]){
    const radius=r*(1.29+.032*k)
    cyl(0,h-k,0,radius,.103,k===.24?'a5785a':'473841',radius*1.045,24)
    ring(0,h-k+.05,0,radius,.028,'6d5a52',facing,24)
   }
   cyl(0,h+.045,0,r*1.21,.013,black,r*1.21,24)
   for(let j=0;j<12;j++)orb(sin(j*pi/6)*r*1.326,h-.136,cos(j*pi/6)*r*1.326,.039,brass)
   stacks.push([V(0,h,0).applyMatrix4(origin),r])
   local(0,0,0,0,2.7,0,()=>{
    for(let a of [-1,1])rod([a*.154,.05,r*1.46],[a*.154,h-.31,r*1.38],.024,iron)
    for(let i=.11;i<h-.31;i+=.249)box(0,i,r*(1.46-.08*i/h),.344,.031,.044,brass)
   })
  })
 }
 stack(2.90,6.64,-.64,5.28,.329,-.097)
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
 boiler(kit,port,valve)
 for(const {f,lower} of legs){
  part=lower.id
  const {x,y,z}=lower.pivot
  for(let offset of [-.34,.08,.38])disk(x+3,y,z+offset*f,.339,.068,offset>.3?oxide:brass)
  for(let j=0;j<14;j++){
   const a=tau*j/14
   box(x+3+.347*sin(a),y+.347*cos(a),z+.08*f,.095,.079,.128,iron,[0,0,-a])
  }
 }
 part=0
 // Small volumes of light just outside the glass
 const haze=document.createElement('canvas');haze.width=haze.height=128;
 const hc=haze.getContext('2d'),hg=hc.createRadialGradient(64,64,0,64,64,64);
 hg.addColorStop(0,'rgba(255,175,72,.73)');hg.addColorStop(.31,'rgba(255,129,36,.36)');hg.addColorStop(1,'rgba(255,97,27,0)');hc.fillStyle=hg;hc.fillRect(0,0,128,128)
 const haloMat=new T.SpriteMaterial({map:new T.CanvasTexture(haze),depthWrite:false,transparent:true,blending:T.AdditiveBlending});
 for(let [x,y,z,r] of [[-1.93,6.07,3.23,2.14],[1.61,6.03,2.97,2.45],[-3.66,6,2.13,1.49],[.68,9.84,1.57,1.48],[5.09,4.02,1.21,.94],[-.36,6.1,-3.09,2.49],[.58,3.18,3.26,.98],[2.28,3.18,3.26,.98]]){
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
   rail([s*1.47,0,1.21],[s*.706,0,1.21],.693)
   disk(s*.705,-.148,1.315,.093,.071,brass,12)
   disk(s*.705,-.148,1.357,.045,.035,iron,6)
   const knee=[s*.9,-.623,-.827]
   rod([s*1.28,-.21,1.18],knee,.096,iron)
   rod(knee,[s*.9,-.16,-.827],.097,iron)
   rod(knee,[s*.33,.093,-2.164],.095,iron)
   orb(...knee,.122,brass)
   part=stair.id
   // Carry the boards from below. The uprights terminate on the outside
   // of the treads rather than running a diagonal tube through their tops.
   rod([s*.548,-.258,1.244],[s*.548,-1.915,2.957],.065,iron)
   rod([s*.706,.693,1.235],[s*.706,-1.15,3.136],.042,brass)
   for(let j=0;j<10;j++){
    const z=1.38+j*.196,y=-.19*(j+1),top=.693-(z-1.235)*.9695
    rod([s*.706,y,z],[s*.706,top,z],.025,ink)
    rod([s*.64,y,z],[s*.724,y,z],.038,iron)
    if(j%3===0)orb(s*.706,top,z,.053,gold)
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
  local(0,2.443,-.67,.391,0,0,()=>{
   tileSlope(2.862,1.63)
   box(0,-.057,1.614,2.923,.111,.074,oak)
   box(0,-.037,1.666,2.94,.041,.048,brass)
  })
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
 // At rest the porch sets down its two brass jacks.
 for(let s of [-1,1]){
  let x=porchX+s*1.27,z=porchZ+1.05,y=porchY-.18
  const stay=carrier(root,'Veranda jack '+s,x-3,y,z)
  stays.push(stay);part=stay.id
  cyl(x,y-.44,z,.1,.91,oxide,.147,10)
  cyl(x,y-1.15,z,.073,.89,brass,.078,10)
  for(let j of [.075,.16,.788,.888,1.476])cyl(x,y-j,z,j>1?.112:.15,.071,j<.75?brass:iron,undefined,12)
  cyl(x,y-1.58,z,.248,.151,oxide,.109,12)
  cyl(x,y-1.668,z,.272,.07,iron,undefined,12)
 }
 part=0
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
  // Lower the hinge below the fascia as the stringers rotate under the deck.
  stair.node.position.y=stair.pivot.y-.342*folded
  stair.node.position.z=stair.pivot.z+.135*folded
  stair.node.scale.set(1,.28+((porchY-groundY)/1.854-.28)*extension,.37+.63*extension)
  stair.node.rotation.x=folded*2.14
  for(const {node,pivot} of stays){
   node.scale.y=.06+ease(park*1.16)*(Math.max(.08,(pivot.y-ground(pivot.x,pivot.z))/1.69)-.06)
  }
  for(const {s,f,byPorch,upper,lower,foot,uLen,lLen,u,l} of legs){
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
   // The outboard knee has a mechanical stop. When it reaches the stop,
   // telescope the two struts independently without dragging the planted foot.
   if(byPorch)B.x=Math.max(.76,B.x)
   upper.node.quaternion.setFromUnitVectors(u,link.subVectors(B,A).normalize())
   lower.node.quaternion.setFromUnitVectors(l,link.subVectors(E,B).normalize())
   upper.node.scale.setScalar(A.distanceTo(B)/uLen)
   lower.node.scale.setScalar(B.distanceTo(E)/lLen)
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
  flutter(t,stride)
  if(heat>0)remember(t)
  else tail.length=0
  hinge.rotation.y=-1.46*open;haloMat.opacity=night*.61;
  mats.l.emissiveIntensity=.016+night*(.27+1.7*heat);mats.t.emissiveIntensity=.34+night*1.38;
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
