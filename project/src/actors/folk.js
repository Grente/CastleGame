import * as T from 'three'

const {PI,sin,cos,min,max,abs,hypot,sqrt,atan2,exp}=Math
const V=(...v)=>new T.Vector3(...v),Y=V(0,1,0)
const TAU=PI*2,ink=0x261a23,cream=0xffebc6,paper=0xfff8df,gold=0xf8bb52,brass=0xbb6d2b
const chestnut=0x753b25,cocoa=0x432624,bark=0x552c21,garnet=0x932c25,red=0xc9402e
const teal=0x1b6268,deep=0x113b48,lagoon=0x348987,white=0xfff7e8
const clamp=(x,l=0,h=1)=>min(h,max(l,x))
const node=(parent,x=0,y=0,z=0)=>{
 const g=new T.Group()
 g.position.set(x,y,z);parent.add(g)
 return g
}
const ball=new T.SphereGeometry(1,14,10),dot=new T.SphereGeometry(1,9,7),orb=new T.SphereGeometry(1,24,18)
const block=new T.BoxGeometry()
const angle=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))

// Build in centimetres, merging cloth, skin, brass details and stitching
// into one indexed mesh per moving joint. Each NPC can be culled separately.
function workshop(material){
 const batches=new Map(),matrix=new T.Matrix4(),normal=new T.Matrix3()
 const pt=V(),n=V(),color=new T.Color()
 function put(parent,c,geo,origin=V(),size=V(1,1,1),rotation=new T.Quaternion()){
  if(!batches.has(parent))batches.set(parent,{xyz:[],norm:[],tint:[],ix:[]})
  const {xyz,norm,tint,ix}=batches.get(parent),offset=xyz.length/3
  matrix.compose(origin,rotation,size);normal.getNormalMatrix(matrix)
  const {position:p,normal:q}=geo.attributes
  color.setHex(c)
  for(let i=0;i<p.count;i++){
   pt.fromBufferAttribute(p,i).applyMatrix4(matrix)
   n.fromBufferAttribute(q,i).applyMatrix3(normal).normalize()
   xyz.push(pt.x,pt.y,pt.z);norm.push(n.x,n.y,n.z)
   const k=.953+n.y*.055+.024*cos(2.37*pt.x-5.8*pt.y+6.31*pt.z)
   tint.push(k*color.r,k*color.g,k*color.b)
  }
  const index=geo.index?.array
  for(let i=0;i<(index?.length??p.count);i++)ix.push(offset+(index?index[i]:i))
 }
 function finish(){
  for(const [parent,{xyz,norm,tint,ix}] of batches){
   const geo=new T.BufferGeometry()
   for(const [key,data] of [['position',xyz],['normal',norm],['color',tint]])geo.setAttribute(key,new T.Float32BufferAttribute(data,3))
   geo.setIndex(ix)
   const mesh=new T.Mesh(geo,material)
   parent.add(mesh);mesh.castShadow=true
  }
  batches.clear()
 }
 function ell(g,c,x,y,z,w,h=w,d=w,rz=0,rx=0,ry=0){
  const shape=max(w,h,d)>17?orb:max(w,h,d)>4?ball:dot
  put(g,c,shape,V(x,y,z),V(w,h,d),angle(rx,ry,rz))
 }
 function box(g,c,x,y,z,w,h,d,rz=0,rx=0,ry=0){
  put(g,c,block,V(x,y,z),V(w,h,d),angle(rx,ry,rz))
 }
 function rod(g,c,a,b,r,s=r,k=10){
  const v=V(...b).sub(V(...a))
  put(g,c,new T.CylinderGeometry(s,r,v.length(),k),V(...a).addScaledVector(v,.5),V(1,1,1),new T.Quaternion().setFromUnitVectors(Y,v.normalize()))
 }
 function line(g,c,path,r){
  put(g,c,new T.TubeGeometry(new T.CatmullRomCurve3(path.map(a=>V(...a))),max(6,path.length*3),r,6))
 }
 function ring(g,c,x,y,z,r,t,rx=0,ry=0){
  put(g,c,new T.TorusGeometry(r,t,6,24),V(x,y,z),V(1,1,1),angle(rx,ry,0))
 }
 // Rings follow [height, half-width, half-depth, forward, lateral].
 function shape(g,c,rows,fold=0,k=24){
  const geo=new T.BufferGeometry(),xyz=[],ix=[]
  rows.forEach(([y,w,d=w,z=0,x=0],j)=>{
   for(let i=0;i<k;i++){
    const a=TAU*i/k,f=1+fold*cos(a*8)
    xyz.push(x+w*sin(a)*f,y,z+d*cos(a)*f)
    if(j){
     const v=k*(j-1),a=v+i,b=v+(i+1)%k
     ix.push(a,b,a+k,a+k,b,b+k)
    }
   }
  })
  geo.setIndex(ix);geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.computeVertexNormals()
  put(g,c,geo)
 }
 function panel(g,c,path){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(path.flat(),3))
  geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();put(g,c,geo)
 }
 // Fitted fabric patches follow the changing radius of the underlying coat.
 function bib(g,c,rows){
  const pos=[],idx=[],n=12
  rows.forEach(([y,width,rx,rz],j)=>{
   for(let i=0;i<=n;i++){
    const x=(i*2/n-1)*width
    pos.push(x,y,rz*sqrt(max(0,1-(x/rx)**2)))
    if(j&&i){
     const p=j*(n+1)+i-1
     idx.push(p-n-1,p-n,p,p,p-n,p+1)
    }
   }
  })
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setIndex(idx);geo.computeVertexNormals();put(g,c,geo)
 }
 return {ell,box,rod,line,ring,shape,panel,bib,finish}
}

// A small neutral contact pool also follows people walking outside the
// castle's moving shadow frustum.
function groundShade(){
 const pixels=new Uint8Array(64*64*4)
 for(let i=0;i<4096;i++){
  const x=(i%64-31.5)/32,z=(Math.floor(i/64)-31.5)/32
  pixels.set([43,22,22,clamp(1-x*x-z*z)**2*152],i*4)
 }
 const tex=new T.DataTexture(pixels,64,64)
 tex.needsUpdate=true;tex.minFilter=tex.magFilter=T.LinearFilter
 return new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex,polygonOffset:true,polygonOffsetFactor:-1})
}
function common(parent,id,shadow){
 const root=node(parent)
 root.name=id;root.scale.setScalar(.01)
 const shade=new T.Mesh(new T.PlaneGeometry(id==='dog'?107:93,id==='dog'?173:68),shadow)
 shade.position.y=1.3;shade.rotation.x=-PI/2
 root.add(shade)
 return root
}
function eyes(b,g,x,y,z,w,h,iris,dog=false){
 const {ell,line}=b
 const eyelids=node(g,0,y,z)
 for(const s of [-1,1]){
  const u=x*s
  ell(eyelids,ink,u,0,0,w,h,1.6)
  ell(eyelids,iris,u,-.16*h,.54,w*.85,h*.83,1.42)
  ell(eyelids,0x150f1b,u,-.03*h,1.21,w*.65,h*.759,1.14)
  ell(eyelids,white,u-.28*w,.34*h,2.29,w*.29,h*.258,.44)
  ell(eyelids,gold,u+.39*w,-.46*h,2.19,w*.13,h*.114,.37)
  if(!dog)line(eyelids,ink,[[u-w*.93*s,.45*h,.99],[u,.947*h,.63],[u+w*.82*s,.73*h,.03],[u+w*1.18*s,.55*h,-.9]],.33)
 }
 return eyelids
}
const blink=(t,phase)=>1-.98*Math.max(0,1-abs((t+phase)%3.79-1.7)/.093)

// Distinct silhouettes and accessories keep the three residents readable
// across a street. All features are in the moving head's own coordinates.
function portrait(b,g,id,skin){
 const {ell,shape,line,rod,ring,box}=b
 const mail=id==='mail',baker=id==='baker',old=id==='elder'
 const hair=old?0xe4d7bd:mail?0x863f23:0x442525
 const hairLight=old?0xfff0d4:mail?0xbc6836:0x713f2d
 const blush=mail?0xf09372:old?0xb05f46:0xe68663
 shape(g,skin,[[-19,0,0,2],[-18.1,7.2,8,3],[-15.6,13,12.2,2.1],[-11.5,17.9,15.8,1.5],[-6,20.5,18.9,.4],[1,21.1,20],[7,20.8,19.4],[14,17.4,16],[18.8,11.6,12],[21,0]],0,40)
 const lids=eyes(b,g,7.5,mail?.1:1,18.58,mail?2.97:2.53,mail?3.91:3.17,mail?0x33746d:0x96491e)
 for(const s of [-1,1]){
  ell(g,skin,20.5*s,-3,-.6,3.45,5,3)
  ell(g,blush,21.99*s,-3,1.13,1.73,3.14,1.61)
  if(mail)ell(g,gold,21.74*s,-7.61,1.6,1.45,1.8,1.46)
  // Cheeks sit tangent to the face rather than floating on a frontal plane.
  ell(g,blush,12*s,-5.8,15.29,3.78,1.77,.53,.04*s,-.06,s*.59)
  if(mail){
   for(let j=0;j<3;j++){
    const x=9.1+j*1.58
    ell(g,0xb76246,x*s,-4.8+(j%2),.48+19.14*sqrt(1-(x/20.7)**2),.31)
   }
  }
  line(g,hair,[[s*4.1,6.81,19.2],[s*6.97,7.61,18.52],[s*10,7.69,17.12],[s*12.95,6.28,15.71]],old?1.53:.87)
  ell(g,hair,18.96*s,6.36,.76,4.83,10.77,10.13,s*.095)
 }
 ell(g,skin,0,-3.58,19.23,mail?2.22:old?3.94:3.42,mail?2.25:3.4,mail?2.31:3.72)
 ell(g,blush,0,-4.3,mail?20.97:22.03,mail?1.31:2.46,mail?.97:1.87,mail?.59:1.14)
 ell(g,hair,0,4,-8,22.5,19.9,16)
 if(mail){
  line(g,0x963937,[[-4.14,-8.91,17.64],[-2,-10.08,17.51],[.2,-10.44,17.39],[2.88,-9.8,17.59],[4.18,-8.84,17.66]],.57)
  for(let s of [-1,1]){
   ell(g,hair,s*18.9,1.65,9.64,4.24,13.6,5.6,s*.14,.2)
   ell(g,hairLight,s*19.1,3.65,13.27,.93,8.87,1.3,s*.18,.23)
   for(let j=0;j<4;j++){
    ell(g,j%2===0?hair:0x9b4c29,s*(16+.78*j),-7.52-j*4.17,-8+j*1.07,5.63-.46*j,4.67,5.79,s*(j%2?.56:-.52))
   }
   ell(g,red,s*18.86,-22.2,-4,4.3,1.96,4.63)
   ell(g,hair,s*19,-26.12,-3,3.6,4.38,4.5)
  }
  // Side-swept fringe and a woven peaked courier cap.
  ell(g,hair,-6.84,14.19,13.22,14.08,5.36,6,.42)
  ell(g,hair,12.9,11,10.12,9.14,4.92,5.54,-.77)
  line(g,hairLight,[[-16,9.47,15.89],[-12,10,18.04],[-6,12.36,19.27],[-.32,16.1,18.45]],.69)
  const cap=node(g,0,15,-1);cap.rotation.set(-.015,-.068,-.065)
  shape(cap,teal,[[-.74,20,17],[1.46,22.87,21],[4.49,25.51,23,1.05],[9.34,25.65,22.51,2.8],[12.69,23.26,20.33,4.15],[14.67,18.32,17.13,3.92],[16.16,0,0,3]])
  shape(cap,deep,[[-1.53,23.6,22.49],[.18,24.14,23.14],[4.57,25.58,24.03]])
  shape(cap,gold,[[3.83,25.32,23.96],[4.6,25.5,24]])
  ell(cap,deep,0,-1.2,16.43,20.23,1.77,11,0,.105)
  ell(cap,brass,0,-1.5,16.56,20.24,1.04,11.27,0,.105)
  ell(cap,gold,0,7.03,25.17,5.8,4.75,.93)
  box(cap,deep,0,7.03,26.12,7.68,4.89,.5)
  line(cap,gold,[[-3.94,9.17,26.48],[0,6.34,26.48],[3.93,9.17,26.48]],.42)
  ell(cap,gold,0,16.52,1.75,2.54,1.1,2.62)
 }else{
  if(old){
   // Close-cropped white beard under wire spectacles.
   ell(g,hair,0,-15,6.8,17.53,12.33,13.85)
   for(let i=-3;i<=3;i++){
    const k=abs(i)
    ell(g,k%2?hair:hairLight,i*4.83,-18.06+k*2.74,15.09-k*1.14,5.04,10.14-k*.71,6.26,-i*.093)
   }
  }
  ell(g,0x53242a,0,-10.3,old?19.7:17.39,4.73,2.23,1.14)
  ell(g,0xd57461,0,-11.46,old?20.58:18.25,2.67,.74,.41)
  for(const s of [-1,1]){
   ell(g,hair,5.95*s,-8,19.1,6.91,2.96,3.36,-.18*s)
   ell(g,hairLight,5.03*s,-7.3,21.46,4.85,1.34,1.15,-.18*s)
   if(old){
    ring(g,0x543834,s*7.76,.53,21.43,6.34,.63,0,s*.092)
    ring(g,gold,s*7.76,.53,21.82,6.26,.326,0,s*.092)
    rod(g,0x463733,[14*s,.87,20.6],[22.04*s,.75,.25],.49)
    line(g,paper,[[11.76*s,3.63,21.63],[10.55*s,4.79,21.93],[9.51*s,5.22,22.23]],.31)
   }
  }
  if(old){
   line(g,brass,[[-1.87,1,22],[0,1.85,22.75],[1.87,1,22]],.52)
   const cap=node(g,0,13,0);cap.rotation.z=.08
   ell(cap,0x40312e,0,.36,15.7,20.5,1.92,11.4,0,.159)
   ell(cap,0x674738,0,1.14,-1.16,23.14,5.16,23)
   ell(cap,0x946349,0,6.68,-.29,25.6,9.13,25)
   for(let k=-2;k<=2;k++){
    const a=k*.69
    line(cap,0x634632,[0,.36,.72,1.28,1.72].map(t=>[25.65*sin(a)*sin(t),6.84+9.22*cos(t),25.05*cos(a)*sin(t)-.24]),.36)
   }
   ell(cap,0x52332c,0,16.24,-.3,2.07,1.25,2.07)
  }else{
   const hat=node(g,0,13,-1);hat.rotation.z=-.08
   shape(hat,0xe6d4af,[[0,21.8,20],[1.77,23.47,21.58],[11.3,23.61,21.96],[15,20.65,19]])
   for(let i=0;i<14;i++){
    const a=TAU*i/14
    ell(hat,i%2?white:paper,sin(a)*19.64,17.82+.79*cos(3*a),cos(a)*17.37,7.76,11.63,8.22)
   }
   ell(hat,white,0,23.43,0,21.15,8.56,20)
   shape(hat,white,[[.5,22.92,21.08],[2,23.8,21.94],[10.45,24.85,22.64]])
   shape(hat,0x965635,[[1.37,23.93,22.04],[2.15,24.06,22.11]])
  }
 }
 return lids
}

function boots(b,parent,side,x,pant,mail){
 const {rod,ell,box,line}=b
 const leg=node(parent,x,72,side*2.6)
 leg.rotation.y=side*.12
 rod(leg,pant,[0,-3,0],[0,-49,0],10.8,8.42)
 const leather=mail?chestnut:0x492c27
 rod(leg,leather,[0,mail?-32:-51,0],[0,-64,0],8.18,7.39)
 if(mail){
  rod(leg,cocoa,[0,-34,0],[0,-38,0],9.65,9.75)
  box(leg,brass,4.6*side,-36.4,8,4,3.32,1)
 }else rod(leg,pant,[0,-48,0],[0,-54,0],9.57,9.28)
 ell(leg,leather,0,-63,4.26,8.68,7.86,14.43)
 ell(leg,cocoa,0,-69,4.41,9,2.6,14.62)
 for(let i=0;i<3;i++)line(leg,0xac8055,[[-4,-55.9-i*1.55,8+i*2.01],[0,-55.3-i*1.55,9+i*2.01],[4,-55.9-i*1.55,8+i*2.01]],.38)
 return leg
}

function villager(parent,b,shadow,id){
 const {ell,shape,box,rod,ring,line,panel}=b
 const mail=id==='mail',old=id==='elder',baker=id==='baker'
 const root=common(parent,id,shadow),trunk=node(root)
 const skin=mail?0xffbc89:old?0xae633e:0xefa56a
 const shirt=mail?teal:old?0xebd7aa:0x387689
 const pant=mail?0x162f40:old?0x454444:0x344255
 const width=mail?23:old?25:28
 const legs=[-1,1].map(s=>boots(b,root,s,s*(mail?10.52:12.45),pant,mail))
 ell(trunk,pant,0,73,0,width,13.17,15.01)
 rod(trunk,skin,[0,120,0],[0,140,0],9.21)
 const head=node(trunk,0,151,1.35),lids=portrait(b,head,id,skin)
 if(mail){
  // Fluted skirt, brass piping, bright knotted scarf and courier's satchel.
  shape(trunk,deep,[[42,0],[43,26,18],[45,27,19.6],[53,27,19],[79,21.7,15.2],[85,0]],.043,40)
  shape(trunk,gold,[[44.9,27.4,19.85],[46.1,27.47,20]],.043,40)
  shape(trunk,teal,[[58,26.74,18.96],[59,27.2,19.4],[72,24.19,17],[90,19.23,13.2],[110,22.4,16.01],[120,24.76,14],[126,22.64,11.5],[130,9.74,8.46]],.015,40)
  panel(trunk,lagoon,[[-8,129,10],[-17,121,11.64],[-3.41,105.55,16.03],[1,109.6,16.73]])
  panel(trunk,lagoon,[[1,109.6,16.73],[3.41,105.55,16.03],[17,121,11.64],[8,129,10]])
  for(const s of [-1,1]){
   for(const [y,z] of [[72,17],[82,15.04],[95,13.89],[104,15.18]])ell(trunk,gold,5.6*s,y,z,1.13,1.13,.74)
   line(trunk,lagoon,[[s*7.36,57.86,19.1],[s*5.17,79.39,16.02],[s*4.73,90.14,13.32]],.57)
  }
  ell(trunk,red,0,128,0,15.65,6.21,14.13)
  ell(trunk,garnet,0,125.55,1.51,15.22,3.07,13.2)
  ell(trunk,red,-7.23,124,13.29,5.43,4.17,4.33,.42)
  ell(trunk,red,-12.4,119.24,14.89,7.88,2.42,2.82,.74)
  ell(trunk,0xf06039,-6.43,118,16.01,3.74,7.94,2.4,.11)
  ell(trunk,gold,-7.76,123.04,17.37,1.54,1.54,.8)
  line(trunk,cocoa,[[19,117,-6],[14,126,-6],[13,127,7],[8,119,15.48],[-6,101,15.69],[-18,86,11.02],[-26,78,9.12]],2.69)
  line(trunk,0xb5642c,[[12,126,10],[8,119,18.07],[-6,101,18.28],[-17,86,14.02],[-24,77,11.2]],.59)
  line(trunk,cocoa,[[14,126,-6],[11.1,120,-12.44],[1.1,109,-16.41],[-7.46,98,-13.69],[-16.3,87,-9.23],[-22.5,79,2.26]],2.64)
  box(trunk,brass,1.11,109.01,-19.03,6.41,2.32,1.01,-.76)
  const bag=node(trunk,-21.89,72.1,10.2)
  bag.rotation.y=-.61;bag.rotation.z=-.126
  box(bag,cocoa,0,0,0,26.66,20.03,10.23)
  box(bag,0x9e4826,0,.34,4.87,25.03,18.03,2.67)
  box(bag,0xc06d32,0,4.82,5.52,26.71,9.47,3.17)
  box(bag,0x7c321e,0,-.9,7.69,5.16,12.13,1.64)
  for(const s of [-1,1]){
   box(bag,cocoa,10.61*s,.38,7.29,2.86,20.71,1.58)
   ell(bag,gold,10.61*s,5.95,8.37,1.02,.9,.49)
  }
  for(let j=0;j<12;j++)box(bag,gold,-11.67+2.14*j,-7.31,6.22,1.31,.37,.48)
  ell(bag,gold,0,-2.52,8.58,2.35,2.35,1.05)
  box(bag,paper,-3.32,9.7,0,13.81,6.95,1.26,.17)
  // A folded letter held by the lower corner.
  const letter=node(trunk,11.26,104.57,24)
  letter.rotation.z=.164;letter.rotation.x=-.128
  box(letter,0xae693c,0,-.5,-.4,26.43,17.77,.93)
  box(letter,paper,0,0,.13,26.41,17.34,.83)
  for(const s of [-1,1]){
   rod(letter,0xdfb47a,[0,-1.22,.7],[13*s,8.52,.7],.37)
   rod(letter,0xe4c08b,[4*s,.63,.69],[13*s,-8.4,.71],.28)
  }
  ell(letter,garnet,0,-1.19,.97,2.7,2.7,.9)
  ring(letter,red,0,-1.19,1.83,1.93,.28)
  box(letter,gold,0,-1.19,1.96,1.97,1.97,.49,PI/4)
 }else if(old){
  // A wool waistcoat with checked piping, watch chain, cotton collar.
  shape(trunk,shirt,[[82,15,10],[117,17,10],[129,9,7]])
  shape(trunk,0x805238,[[72,24.18,16.98],[75,25.21,17.6],[87,26.56,18.94],[102,26.28,18.56],[119,25.54,17.15],[126,22.15,13],[129,11.21,10]],0,32)
  shape(trunk,0x503227,[[73,25,17.67],[75.1,25.43,17.92]])
  b.bib(trunk,cream,[[102.75,.3,27,19.32],[114.3,6.8,26,18.42],[119,8.69,26,17.97],[125,10.77,22.74,14.86],[128,8.7,15.74,12.62]])
  for(const s of [-1,1]){
   line(trunk,cocoa,[[10.89*s,125,14.66],[6.81*s,114.27,17.33],[.21*s,101.92,19.02]],1.15)
   for(let k=0;k<3;k++){
    const x=(11+4*k)*s,f=sqrt(1-(x/26.5)**2)
    line(trunk,0x976844,[[x,76,17.94*f],[x,94.23,19.04*f],[x,111,18.18*f],[x,121,16.76*f]],.45)
   }
   rod(trunk,bark,[9*s,86,18.09],[20*s,88,12.41],1.5)
  }
  for(let j=0;j<4;j++)ell(trunk,gold,0,79.7+j*6.87,j===0?18.64:19.18,1.1,1.1,.64)
  line(trunk,gold,[[0,91.62,19.13],[4.54,82.37,19.5],[10.13,80.9,18.85],[15.47,87.23,16.9]],.42)
  ring(trunk,gold,15.48,87.61,16.95,2.37,.53)
  line(trunk,0x563226,[[-21,87,-11.42],[-12,85,-17.19],[0,84,-18.79],[12,85,-17.19],[21,87,-11.42]],1.76)
  box(trunk,brass,0,84,-20.54,4.66,4.25,.76)
  box(trunk,bark,0,84,-21,3.25,2.63,.78)
  const scope=node(trunk,0,104.6,27.38)
  scope.rotation.z=.305;scope.rotation.y=-.25
  for(const [l,r,d,c] of [[-31,-26,3.3,bark],[-26,-10,3.2,gold],[-12,1,3.7,brass],[-2,18,4.4,0x874823],[18,26,4.65,brass],[23,31,5.81,gold],[30,32,6,0x523d2d]]){
   rod(scope,c,[l,0,0],[r,0,0],d,d,20)
   rod(scope,gold,[l,0,0],[l+.87,0,0],d+.56,d+.56,20)
  }
  ell(scope,0x295b69,32.32,0,0,.72,5.03,5.03)
  ell(scope,0xb3ffff,32.85,2.03,1.07,.36,1.17,1.23)
 }else{
  shape(trunk,shirt,[[73,27.6,18.73],[86,31.71,20.16],[103,31.71,21.1],[121,28,16.11],[127,20.55,12],[129,9.48,7.71]])
  for(const s of [-1,1]){
   line(trunk,paper,[[15*s,126,-3],[15*s,126,7],[14*s,116,15.38],[13*s,110,17.68]],2.42)
   ell(trunk,gold,12.7*s,114,18.67,1.5,1.5,.85)
   line(trunk,cream,[[15*s,126,-3],[12*s,118,-15.58],[0,107,-20.68],[14*-s,92,-18.74],[19*-s,84,-17.21]],2.29)
   line(trunk,cream,[[0,84,-22.4],[9*s,87,-22.7],[12*s,81,-21.74],[0,84,-22.4]],1.84)
   line(trunk,paper,[[0,84,-22.42],[6*s,76,-23.46],[8*s,67,-22.71]],2.02)
  }
  b.bib(trunk,cream,[[84,20.01,32.42,21.29],[94,18.3,32.45,21.54],[103,16.46,32.47,21.97],[113,15.4,30.09,19.27],[117,14.78,29.56,18.12]])
  line(trunk,0xc48841,[[-13.77,114,17.24],[-6.7,114,18.96],[0,114,19.47],[6.7,114,18.96],[13.77,114,17.24]],.39)
  shape(trunk,cream,[[50,29,21],[52,31.62,22],[78,30.6,21.6],[86,32.28,21.32]],.017,32)
  shape(trunk,0xa66239,[[53,31.88,22.71],[54.7,31.88,22.71]])
  shape(trunk,paper,[[81,32.5,21.95],[86,32.72,21.97]])
  shape(trunk,garnet,[[119,14.66,14.58],[125,18.84,15.88],[130,12,11]])
  ell(trunk,red,-5.89,120,15.01,5.18,4.18,3.52)
  ell(trunk,red,-9.58,113.8,17.92,2.99,7,2.12,-.45)
  ell(trunk,red,-3.98,112.4,18.64,2.78,8.68,2.09,.19)
  box(trunk,0xe9c39a,0,68.31,21.28,25.01,12.3,2.08)
  box(trunk,cream,0,67.42,22.44,22.48,9.8,1.24)
  box(trunk,0xad653a,0,73.38,22.93,24.81,1.04,1.52)
  for(const s of [-1,1])for(let i=0;i<3;i++){
   ell(trunk,0xbc712f,s*2,64.35+i*2.69,23.48,1.92,.87,.74,s*.57)
  }
  const bread=node(trunk,22.3,100,20.5)
  bread.rotation.z=-.36;bread.rotation.x=-.08
  ell(bread,0xc27530,0,0,0,8.33,36.72,7.67)
  ell(bread,0xe49837,0,2.07,1.13,7.97,34.59,7.43)
  for(let k=0;k<5;k++){
   const a=4.16+k*6.31,scale=sqrt(1-(a/36.72)**2)
   ell(bread,0xffcc74,0,a,1.35+7.33*scale,5.71*scale,1.57,1.03,.37,-.12)
   ell(bread,0xbd632b,.33,a-.6,1.71+7.58*scale,4.37*scale,.59,.89,.37,-.12)
  }
  shape(bread,0xbf7c49,[[-37,5.96],[-34,7.04],[-13,9.48],[-7,10.05]],.043,32)
  shape(bread,0xe4b774,[[-10.23,10.27],[-6.76,10.41]],.026,32)
  ring(bread,red,0,-16,0,9.53,.68,PI/2)
  ell(bread,garnet,0,-16,9.11,2.52,2.46,1.18)
 }
 const arms=[]
 for(const s of [-1,1]){
  const upper=[s*width,117,0],elbow=[s*(width+6),94,s===1?6:3]
  const hand=old?[s*16,105+s*5.1,27+s*4]:s===1?(mail?[20.8,99.2,25.4]:[22.45,95.17,27.74]):mail?[-30.02,87.4,13.91]:[-34.67,73.65,10.72]
  const arm=node(trunk,...upper)
  const local=p=>p.map((v,i)=>v-upper[i]),e=local(elbow),h=local(hand)
  const cuff=e.map((v,i)=>v*.25+h[i]*.75)
  const sleeve=mail?teal:shirt
  ell(arm,sleeve,0,0,0,8.62,8.93,9.2)
  rod(arm,sleeve,[0,0,0],e,8.6,6.64)
  ell(arm,sleeve,...e,6.7)
  rod(arm,sleeve,e,cuff,6.56,5.41)
  rod(arm,skin,cuff,h,4.54)
  rod(arm,baker?0xe3d8ba:mail?deep:0xcba773,cuff,cuff.map((v,i)=>v*.74+e[i]*.26),6.14,6.63)
  if(mail)rod(arm,gold,cuff,cuff.map((v,i)=>v*.96+e[i]*.04),6.19)
  ell(arm,skin,...h,5.31,5.37,4.94)
  for(let i=0;i<4;i++){
   const holding=old||s===1
   const x=h[0]+(holding?-2.05*s:-3.1+i*2.06),y=h[1]+(holding?2.82-i*1.87:-2.78)
   ell(arm,skin,x,y,h[2]+(holding?3.88:1.92),holding?4.2:1.31,holding?1.38:3.57,1.56,.12*s)
  }
  ell(arm,skin,h[0]-3.3*s,h[1]+2.58,h[2]+2.12,2.3,3.63,2.05,-s*.51)
  arms.push(arm)
 }
 return {root,head,lids,legs,arms,trunk}
}

function postDog(parent,b,shadow){
 const {ell,box,line,ring,shape,rod}=b
 const fur=0xe69337,caramel=0xbc5e25,biscuit=0xffdaa0,milk=0xfff2d5
 const root=common(parent,'dog',shadow)
 const legs=[],ears=[]
 for(const s of [-1,1])for(const front of [-1,1]){
  const leg=node(root,11.56*s,27,front*21.7)
  rod(leg,milk,[0,-8,0],[0,-21,0],6,5.57)
  ell(leg,front<0?fur:biscuit,0,-4,0,7.91,10.13,8.26)
  ell(leg,milk,0,-21.6,1.68,6.21,5.57,8.02)
  for(let i=-1;i<=1;i++)ell(leg,milk,3.15*i,-23.76,6.43,2.31,3.04,3.53)
  legs.push(leg)
 }
 const trunk=node(root)
 ell(trunk,fur,0,30,-1.1,18.68,17.09,39.17)
 ell(trunk,cream,0,26,1.81,17.8,13.64,33.96)
 ell(trunk,milk,0,31,21.91,18.63,19.32,17.79)
 const tail=node(trunk,0,32,-33.91)
 line(tail,fur,[[0,0,0],[0,6,-8.09],[0,14.4,-14.48],[0,24.16,-12.5],[0,28.4,-4.33]],6.5)
 line(tail,milk,[[0,27.91,-4.58],[0,28,3.21],[0,22,7.24],[0,16.48,3.33]],6.82)
 ell(tail,milk,0,16.48,3.33,6.82)
 // Pack, flap, envelope badge and harness.
 shape(trunk,red,[[35.2,17,16.13,22.43],[39.2,19.4,18.3,22.3],[46.2,18.93,18.56,22.43],[48.16,17.44,16.31,22.96]])
 ell(trunk,garnet,0,40.42,39.74,13.66,4.74,3.12,.08)
 ell(trunk,red,-10.82,39.1,40.08,5.04,4.57,4.48)
 ell(trunk,red,-14.33,32.06,38.68,3.57,9.47,3.08,-.42)
 ell(trunk,red,-10.82,31,39.73,3.06,8.03,3.32,.22)
 ring(trunk,gold,0,35.44,41.77,2.54,.77)
 ell(trunk,gold,0,31.54,42.2,3.63,3.16,2.87)
 for(const z of [-13,4]){
  line(trunk,chestnut,[[-18,28,z],[-18,38,z],[-10,45.1,z],[0,47.3,z],[10,45.1,z],[18,38,z],[18,28,z]],2.09)
 }
 for(const s of [-1,1]){
  const bag=node(trunk,18.6*s,33,-4.41)
  bag.rotation.y=PI*.5*s;bag.rotation.x=-.08*s
  box(bag,deep,0,0,0,23.02,17.62,8.42)
  box(bag,teal,0,0,4.28,22.06,15.7,1.47)
  box(bag,lagoon,0,4.82,5.42,22.84,7.89,2.12)
  box(bag,cream,0,-.52,6.62,10.59,7.64,.72)
  line(bag,chestnut,[[-4.95,2.82,7.01],[0,-.74,7.01],[4.95,2.82,7.01]],.42)
  ell(bag,red,0,-.66,7.12,1.42,1.18,.35)
  for(let x of [-8.6,8.6]){
   box(bag,cocoa,x,-.33,6.46,2.61,17.5,1.43)
   ell(bag,gold,x,.35,7.39,1.07,1.07,.61)
  }
 }
 const head=node(trunk,0,56.36,25.85)
 ell(head,fur,0,0,0,24.22,19.18,21.33)
 for(const s of [-1,1]){
  const ear=node(head,15.67*s,11.35,-2)
  ears.push(ear)
  shape(ear,caramel,[[-4,10,4.39],[3,10.51,5.05],[12,8.12,4.35],[21,4.41,2.51],[24,2.58,1.7],[25,0]])
  shape(ear,0xf39d45,[[-3,9.33,3,2.38],[5,10.04,3.42,2.28],[12,7.99,3.25,2],[21.23,4.39,1.89,1.22],[24,1.77,1,.76],[24.64,0]])
  shape(ear,0xf38a7d,[[1.05,5.12,1.77,4.61],[5.92,7.73,2.15,4.68],[14,4.91,1.64,4.26],[21,0,0,2.74]])
  ell(head,milk,s*13.71,-6.68,7.4,11.3,8.03,11.19,s*.22)
  ell(head,0xffad6c,s*16.08,-5.35,18.17,3.72,1.45,.88,.15*s)
  ell(head,biscuit,s*10.01,8.29,16.91,3.95,1.73,1.86,-.2*s)
 }
 const lids=eyes(b,head,10.21,1.4,19.58,3.31,4.16,0x88411d,true)
 b.bib(head,milk,[[-9,8.55],[-4,7.5],[0,4.1],[4,3.43],[8,3.04],[12,2.76],[15,2.44],[17,2.21],[18.53,2.07],[19.03,1.43],[19.27,.24]].map(([y,w])=>{
  const f=sqrt(max(.001,1-(y/19.42)**2))
  return [y,w,24.65*f,21.87*f]
 }))
 ell(head,milk,0,-12.04,12,14.8,7.44,9.9)
 ell(head,0x3e2324,0,-10.33,22.54,7.07,6.59,4.62)
 const tongue=node(head,0,-10,26.27)
 ell(tongue,0xea625c,0,-3.43,.81,4.21,5.78,2.94)
 line(tongue,0xb74444,[[0,-1.26,3.52],[0,-3.27,3.78],[0,-5.32,3.68]],.34)
 for(const s of [-1,1]){
  ell(head,ink,s*5.55,-7.82,22.47,7.01,4.65,5.45,s*.17)
  ell(head,milk,s*5.85,-6.91,22.52,7.65,5.16,6.03,s*.18)
  for(let i=0;i<3;i++)ell(head,0x894429,s*(6+i*1.75),-6.54-1.59*(i%2),28.59-i*.28,.49)
 }
 ell(head,ink,0,-3.41,27.98,5.61,3.88,3.8)
 ell(head,0x685458,-1.26,-2.04,31.21,2.37,.85,.62)
 return {root,head,trunk,lids,ears,legs,tail,tongue}
}

export function folk(out){
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const shadow=groundShade(),b=workshop(material),cast=new Map()
 for(const id of ['mail','elder','baker','dog']){
  const rig=id==='dog'?postDog(out,b,shadow):villager(out,b,shadow,id)
  rig.root.visible=false
  Object.assign(rig,{stride:0,speed:0,last:-1,nod:0,turn:0,stepOut:0})
  cast.set(id,rig)
 }
 b.finish()
 return (t,night,eye,people)=>{
  const glow=.038+night*.089
  material.emissive.setRGB(glow,glow*.77,glow*.55)
  for(const rig of cast.values())rig.root.visible=false
  for(const {id,x,y,z,face=0,active=false} of people){
   const rig=cast.get(id)
   if(!rig)continue
   const {root,head,trunk,lids,legs}=rig,dog=id==='dog'
   const elapsed=t-rig.last,dt=clamp(elapsed,0,.15),first=rig.last<0||elapsed>.6
   const dx=eye.x-x,dz=eye.z-z,d=hypot(dx,dz),near=clamp((9-d)*.25)
   const gap=face-root.rotation.y
   root.rotation.y=first?face:root.rotation.y+atan2(sin(gap),cos(gap))*(1-exp(-dt*(active?9:5)))
   // A few little steps toward a visitor, returning to the handler's side.
   // Keep the dog's paws inside the existing interaction radius.
   if(dog){
    const to=active?.05:.19*clamp((4.8-d)*.43)+.046*sin(t*2.3)
    rig.stepOut+=(to-rig.stepOut)*(1-exp(-dt*6))
   }
   const px=x+sin(root.rotation.y)*rig.stepOut,pz=z+cos(root.rotation.y)*rig.stepOut
   const travel=first?0:min(1,hypot(root.position.x-px,root.position.z-pz))
   rig.last=t;root.position.set(px,y,pz);root.visible=true
   const delta=atan2(dx,dz)-root.rotation.y
   const look=near*clamp((cos(delta)+.16)*1.3)
   const turn=clamp(atan2(sin(delta),cos(delta)),-.54,.54)*look
   const nod=clamp(atan2(y+(dog?.56:1.51)-eye.y,max(.2,d)),-.39,.31)*look
   const approach=1-exp(-8*dt)
   rig.turn+=(turn-rig.turn)*approach;rig.nod+=(nod-rig.nod)*approach
   const tempo=dog?1.72:1,speed=dt>0?clamp(travel/(dt*(dog?.89:1.12))):rig.speed
   rig.speed+=(speed-rig.speed)*approach
   rig.stride+=travel*(dog?11.12:6.52)
   const step=sin(rig.stride),swing=step*rig.speed
   const phase=dog?1.41:id==='mail'?.28:id==='elder'?2.73:1.05
   const slow=t*1.6+phase,beats=t*tempo
   lids.scale.y=blink(t,phase)
   trunk.position.y=.53*sin(slow)+1.47*abs(swing)
   trunk.rotation.y=.024*sin(slow*.61)+.059*swing
   head.rotation.set(rig.nod-.013+.029*cos(slow)+(active?.043*sin(beats*7.6):0),rig.turn+.062*sin(slow*.57),.044*sin(slow*.8))
   for(let i=0;i<legs.length;i++){
    const l=legs[i],sign=dog?i===0||i===3?1:-1:i===0?1:-1
    l.rotation.x=(dog?.45:.347)*swing*sign
    l.position.y=(dog?27:72)+max(0,-cos(rig.stride)*sign)*rig.speed*(dog?3.9:5.4)
   }
   if(dog){
    head.rotation.z+=.114*cos(1.5*slow)+(active?.11:0)
    rig.tongue.scale.y=.89+.15*cos(t*8)
    rig.tail.rotation.z=(active?.54:.334)*sin(t*(active?10:6.8))
    rig.tail.rotation.x=.12*cos(t*5.2)
    rig.ears.forEach((ear,i)=>{
     const twitch=max(0,cos(t*3.15+2*i))**9
     ear.rotation.z=(i===0?1:-1)*(.486+.28*twitch+.07*sin(slow))
     ear.rotation.x=.13*sin(t*2.4+i*.34)+.13*abs(swing)
    })
   }else{
    const free=id!=='elder'
    rig.arms[0].rotation.x=free?.042*sin(slow)-.25*swing:.026*sin(slow)
    rig.arms[1].rotation.x=.021*sin(slow+.65)
   }
  }
 }
}
