import * as T from 'three'
const {PI,sin,cos,max,min,hypot}=Math,TAU=2*PI
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=v(0,1,0)
const boxGeo=new T.BoxGeometry(),ovalGeo=new T.SphereGeometry(1,7,4),tuftGeo=new T.IcosahedronGeometry(1),poleGeo=new T.CylinderGeometry(1,1,1,7)
const q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
// Bake the small fixtures into vertex-coloured batches. Only the grazing
// heads have to send updated instance transforms to the GPU at runtime.
function batch(){
 const p=[],n=[],c=[],idx=[],m=new T.Matrix4(),norm=new T.Matrix3(),a=v(),b=v(),tint=new T.Color()
 let origin=new T.Matrix4()
 function add(g,col,x,y,z,w,h,d,r=q(0,0,0)){
  m.compose(v(x,y,z),r,v(w,h,d)).premultiply(origin)
  norm.getNormalMatrix(m);tint.set(col)
  const o=p.length/3,{position:P,normal:N,color:C}=g.attributes
  for(let j=0;j<P.count;j++){
   a.fromBufferAttribute(P,j).applyMatrix4(m)
   b.fromBufferAttribute(N,j).applyMatrix3(norm).normalize()
   p.push(a.x,a.y,a.z);n.push(b.x,b.y,b.z)
   const f=.94+.06*max(-1,min(1,P.getY(j)))
   c.push(tint.r*f*(C?C.getX(j):1),tint.g*f*(C?C.getY(j):1),tint.b*f*(C?C.getZ(j):1))
  }
  if(g.index)for(const j of g.index.array)idx.push(o+j)
  else for(let j=0;j<P.count;j++)idx.push(o+j)
 }
 return {
  set(matrix){origin=matrix},add,
  box:(col,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>add(boxGeo,col,x,y,z,w,h,d,q(rx,ry,rz)),
  orb:(col,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0)=>add(ovalGeo,col,x,y,z,w,h,d,q(rx,ry,rz)),
  tuft:(col,x,y,z,w,h=w,d=w)=>add(tuftGeo,col,x,y,z,w,h,d),
  rod(col,from,to,r,square=false){
   const dir=v(...to).sub(v(...from)),h=dir.length(),mid=v(...from).addScaledVector(dir,.5)
   add(square?boxGeo:poleGeo,col,mid.x,mid.y,mid.z,r,h,r,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
  },
  geometry(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
   g.setAttribute('color',new T.Float32BufferAttribute(c,3))
   g.setIndex(idx)
   return g
  }
 }
}
function tintSurface(g,fn){
 const a=g.attributes.position,cols=[]
 for(let i=0;i<a.count;i++){
  const p=v().fromBufferAttribute(a,i),color=fn(p)
  cols.push(color.r,color.g,color.b)
  a.setXYZ(i,p.x,p.y,p.z)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(cols,3))
 g.computeVertexNormals()
 return g
}
function sheep(){
 const body=batch(),head=batch()
 const wool=0xfff6da,shade=0xe2cfad,soot=0x372c32,charcoal=0x211d29
 const fleece=tintSurface(new T.SphereGeometry(1,20,13),p=>{
  const r=.046*cos(p.x*17)*cos(p.y*17)*cos(p.z*19)+.02*sin(p.z*25+p.y*9)
  p.multiplyScalar(1+r)
  return new T.Color(shade).lerp(new T.Color(0xfffdf5),min(1,.57+.49*p.y+4*r))
 })
 body.add(fleece,0xffffff,0,.736,0,.434,.434,.651)
 body.orb(wool,0,.827,-.598,.144,.19,.13,-.36)
 body.orb(shade,0,.786,.434,.299,.315,.263)
 for(const s of [-1,1])for(const f of [-1,1]){
  const x=.215*s,z=.349*f
  body.rod(soot,[x,.022,z],[x*.88,.445,z],.056)
  body.orb(shade,x,.415,z,.116,.188,.132)
  body.orb(charcoal,x,.032,z+.018,.073,.062,.092)
 }
 // The whole neck pivots about the shoulder. A leather collar carries a bell.
 head.orb(soot,0,.018,.174,.156,.167,.22)
 head.orb(0x8d3b26,0,.013,.235,.173,.185,.056)
 head.orb(0xc59636,0,-.186,.235,.043,.061,.042)
 head.orb(0x4a3935,0,.09,.41,.186,.224,.192)
 head.orb(soot,0,.004,.542,.144,.153,.176,.52)
 head.orb(charcoal,0,-.059,.648,.12,.09,.083)
 head.orb(wool,0,.276,.395,.186,.102,.178)
 for(const s of [-1,1]){
  head.orb(soot,s*.242,.155,.385,.14,.063,.074,0,-s*.13,-s*.25)
  head.orb(0x9d665b,s*.263,.159,.431,.09,.036,.036,0,-s*.13,-s*.25)
  head.orb(0xb68d62,s*.142,.111,.522,.04,.044,.037)
  head.orb(0x181421,s*.149,.111,.536,.035,.034,.031)
  head.orb(0xfff5d9,s*.155,.126,.56,.011)
  head.orb(0x0f1019,s*.061,-.042,.711,.017,.013,.018)
  head.orb(wool,s*.111,.234,.483,.104,.087,.091)
 }
 return [body.geometry(),head.geometry()]
}
// Keep the opening trail clear. The sheep graze in the low fields past
// the cottages, with the same coordinates on the chart and in the scene.
export const lambs=[
 [-18.6,42.55,.84,1.04],[-16.7,42.39,-.97,.87],[-18.51,45.26,1.16,.98],[-16.95,44.58,.37,.65],
 [-21.42,43.3,1.82,.98],[-22.15,45.39,-.31,.98],[-21.29,48.16,2.3,.84],
 [-18.29,52.31,-1.1,.97],[-16.43,51.8,-1.46,.72],[-19.73,53.43,1.29,1.05],[-17.37,54.28,-.48,.96],
 [-12.8,52.32,2.4,.88],[-15.7,55.33,1.82,.94],[-14.64,53.55,1.05,.61],
 [11.6,55.03,2.8,1.06],[12.53,56.78,-1.47,1],[14.18,57.32,-.78,.66],[9.03,57.61,.45,1.08],
 [16.36,55.9,2.68,1],[17.79,54.71,-1.99,1],[19.25,54.28,-1.53,.65],[20.53,53.25,1.72,1.03],
 [14.86,54.3,.18,.98],[13.85,48.6,2.89,.91],[16.95,49.9,-1.34,.98],[15.9,49.27,-.92,.61],
 [13.23,51.75,-2.87,1.07],[17.96,51.48,2.48,.99],[18.65,52.67,2.87,.77],[20.69,51.45,.39,.97],
 [-18.41,47.16,-.82,.99],[-16.98,48.25,.26,.77],[-20.74,49.8,1.81,.85],[-19.27,50.6,.05,1.12]
]
function placeFlocks(root,hgt,mat,shadows,random){
 const [body,head]=sheep().map(geometry=>{
  const mesh=new T.InstancedMesh(geometry,mat,lambs.length)
  mesh.castShadow=false;mesh.receiveShadow=true;root.add(mesh)
  return mesh
 })
 head.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const flock=lambs.map(([x,z,yaw,s],i)=>{
  const slope=v(hgt(x-.36,z)-hgt(x+.36,z),.83,hgt(x,z-.36)-hgt(x,z+.36)).normalize()
  const rot=new T.Quaternion().setFromUnitVectors(up,slope).multiply(q(0,yaw,0))
  const a=new T.Matrix4().compose(v(x,hgt(x,z),z),rot,v(s,s,s))
  body.setMatrixAt(i,a)
  body.setColorAt(i,new T.Color(i%5?0xfffbf7:0xead6be))
  shadows.push([x+.09,z+.06,s*(.8+.31*Math.abs(sin(yaw))),s*(.79+.31*Math.abs(cos(yaw)))])
  return {anchor:a.multiply(new T.Matrix4().makeTranslation(0,.821,.368)),phase:random()*TAU,rate:.54+random()*.59}
 })
 const m=new T.Matrix4(),r=new T.Euler(0,0,0,'YXZ')
 const tick=t=>{
  for(let j=0;j<flock.length;j++){
   const {anchor,phase,rate}=flock[j],p=t*rate+phase
   const graze=min(1,max(0,.94+sin(p)*1.08))
   r.set(.16+graze*graze*(3-2*graze)*1.12+.053*sin(p*5),sin(p*1.52)*.31,.076*sin(p*3))
   head.setMatrixAt(j,m.makeRotationFromEuler(r).premultiply(anchor))
  }
  head.instanceMatrix.needsUpdate=true
 }
 tick(0)
 head.computeBoundingSphere();head.boundingSphere.radius+=1.3
 return tick
}

// A hipped thatch roof built in narrow curved courses. The ragged eaves
// overhang the chalk walls, while the four hips terminate at the ridge.
function thatch(random){
 const pos=[],col=[],ix=[]
 const g=new T.BufferGeometry(),ends=[[1,1],[-1,1],[-1,-1],[1,-1]]
 for(let side=0;side<4;side++){
  const start=pos.length/3
  const [x,z]=ends[side],[u,w]=ends[(side+1)%4],count=side%2?42:64
  const streak=Array.from({length:count+1},()=>random())
  for(let j=0;j<=6;j++)for(let i=0;i<=count;i++){
   const s=i/count,t=max(0,j-1)/5,e=streak[i],f=sin(s*PI)
   const a=(x+(u-x)*s)*(3.89-2.52*t),b=(z+(w-z)*s)*(2.84-2.79*t)
   const h=(j===0?2.19:2.52)+1.97*t+.16*sin(PI*t)+.08*f*(e-.4-.96*f)*(1-t)
   const c=new T.Color(j===0?0x845026:0xda8c2f).lerp(new T.Color(j===0?0x9e6327:0xffcf59),.29*t+e*.49+.18*random())
   const k=pos.length/3
   pos.push(a,h,b);col.push(c.r,c.g,c.b)
   if(i&&j)ix.push(k-count-2,k-1,k,k-count-2,k,k-count-1)
  }
  // Short tapered straw tufts follow the curvature of each roof face.
  const axis=v(x+u,0,z+w).multiplyScalar(.005)
  for(let i=1;i<count-1;i++){
   const j=1+Math.floor(streak[i]*4)
   for(const row of [1,j]){
    const at=start+row*(count+1)+i,k=pos.length/3
    const p=v().fromArray(pos,3*at).add(axis)
    const tip=v().fromArray(pos,3*(at+count+1)).add(axis)
    const width=v().fromArray(pos,3*(at+1)).sub(p).multiplyScalar(.067+.039*streak[i])
    if(row===1)p.y-=streak[i]*.116
    const tone=new T.Color(streak[i]<.48?0xb97a2c:0xffda71)
    pos.push(...p.clone().sub(width).toArray(),...tip.toArray(),...p.add(width).toArray())
    for(let l=0;l<3;l++)col.push(tone.r,tone.g,tone.b)
    ix.push(k,k+1,k+2)
   }
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(ix);g.computeVertexNormals()
 return g
}
const homes=[
 [-12.2,44.8,1,.21,0x33675e],[7.5,51.8,.93,-.23,0x9e4430],[-25,53,.88,2.91,0x466062],
 [-10,62,.76,2.95,0x94643c],[23,58,.66,3.3,0x346a78]
]
export const cottageBlocks=homes.map(([x,z,s])=>[x,z,3.55*s,2.52*s])
function cottages(root,hgt,mat,lamp,R){
 const walls=batch(),glass=batch(),wood=0x754329,bark=0x483229,ochre=0xb37839
 for(const [x,z,s,angle,paint] of homes){
  const m=new T.Matrix4().compose(v(x,hgt(x,z),z),q(0,angle,0),v(s,s,s))
  walls.set(m);glass.set(m)
  const {box,rod,tuft}=walls
  box(0xd9c394,0,.45,0,6.68,3.85,4.36)
  box(0xffefd7,0,1.389,0,6.73,2.132,4.4)
  box(0x79634b,0,-.465,0,6.78,1.68,4.45)
  box(bark,0,2.263,0,7.52,.18,5.45)
  walls.add(thatch(R),0xffffff,0,0,0,1,1,1)
  for(let j=0;j<14;j++)box(j%2?0xc68539:0xe5a749,(j-6.5)*.211,4.473,0,.223,.13,.325,0,0,.019*sin(j*1.2))
  // Broad limewashed chimney with a stone cap and two terracotta flues.
  box(0xf7ead1,-1.23,4.016,-.34,.619,2.67,.608)
  box(0xa08b6d,-1.23,5.279,-.34,.743,.145,.706)
  for(const side of [-1,1]){
   rod(0xa44425,[-1.23+.147*side,5.34,-.34],[-1.23+.147*side,5.66,-.34],.118)
   rod(0x793b25,[-1.23+.147*side,5.59,-.34],[-1.23+.147*side,5.68,-.34],.142)
   for(let j=0;j<18;j++){
    if(side===1&&j>=10&&j<=13)continue
    box([0x9f8564,0xb39c73,0x93826b][j%3],(j-8.5)*.372,.217,side*2.239,.349,.346+R()*.13,.088,0,0,R()*.058)
   }
   for(let j=0;j<11;j++)box(j%3?0xb09b80:0xd1b493,3.34*side,.45+j*.167,2.165,.094+R()*.135,.148,.134+R()*.158)
  }
  function window(x,y,z,angle,flowers){
   const frame=m.clone().multiply(new T.Matrix4().makeTranslation(x,y,z)).multiply(new T.Matrix4().makeRotationY(angle))
   walls.set(frame);glass.set(frame)
   box(bark,0,0,0,1.15,1,.086)
   glass.box(0xffffff,0,0,.056,.962,.813,.042)
   box(wood,0,0,.099,.074,.85,.056)
   box(wood,0,0,.099,.992,.065,.052)
   for(let e of [-1,1]){
    box(paint,.78*e,0,.031,.366,.98,.053)
    for(let j=0;j<5;j++)box(0x202316,.78*e,.179*(j-2),.057,.322,.026,.018)
   }
   box(ochre,0,-.53,.083,1.35,.101,.273)
   if(flowers){
    box(wood,0,-.434,.191,1.12,.207,.22)
    for(let i=0;i<12;i++){
     const px=(i-5.5)*.089,py=R()*.12-.315
     tuft(0x567628,px,py,.251,.154,.12,.13)
     tuft([0xd74a51,0xf5e6c8,0xe68635][i%3],px,py+.116,.277,.077)
    }
   }
  }
  window(-1.91,1.317,2.206,0,true)
  window(-.132,1.317,2.206,0,false)
  window(3.37,1.33,0,PI/2,false)
  window(-3.37,1.33,0,-PI/2,true)
  window(.52,1.29,-2.206,PI,false)
  walls.set(m)
  box(bark,1.79,1.052,2.24,1.32,2.1,.148)
  for(let j=0;j<7;j++)box(j%2?wood:0x824e30,1.32+.156*j,1.03,2.33,.148,1.864,.059)
  for(let j of [-1,1])box(bark,1.785,1.015+j*.609,2.37,1.077,.09,.045)
  box(ochre,1.771,2.11,2.326,1.66,.129,.248)
  box(0x8b7256,1.794,.065,2.37,1.62,.176,.71)
  walls.orb(0xebaa45,2.131,.986,2.421,.061)
  box(0xcfa269,-.036,2.13,2.241,6.644,.1,.074)
 }
 const fences=batch()
 for(const [x0,z0,x1,z1,count] of [
  [-20,46,-20,41,5],[-20,41,-13,41,4],[-11,41,-7,40,3],
  [15,47,22,48,5],[22,48,23,54,4],[2,41,7,40,3],
  [-21,55,-18,56,2],[-5,56,-5,51,3],[-16,58,-11,58,3],
  [10,42,11,46,2],[9,59,14,59,2]
 ]){
  let old
  for(let j=0;j<=count;j++){
   const f=j/count,x=x0+(x1-x0)*f,z=z0+(z1-z0)*f,y=hgt(x,z)
   fences.box(wood,x,y+.42,z,.142,1.244,.15,0,.065*R(),R()*.06-.03)
   fences.box(0xc79863,x,y+1.035,z,.15,.044,.154)
   if(old)for(const h of [.415,.861])fences.rod(0x956039,[old[0],old[1]+h,old[2]],[x,y+h,z],.104,true)
   old=[x,y,z]
  }
 }
 for(const [b,m] of [[walls,mat],[glass,lamp],[fences,mat]]){
  const mesh=new T.Mesh(b.geometry(),m)
  mesh.receiveShadow=m===mat
  root.add(mesh)
 }
}

function granite(root,hgt,road,mat,grounding,R){
 const shapes=[0,1,2].map(k=>tintSurface(new T.IcosahedronGeometry(1,k===2?0:1),p=>{
  const fracture=.095*sin(7*p.x+9*p.y+11*p.z+k)+.059*sin(12*p.z+8*p.x)
  p.x*=1+fracture-.138*p.y
  p.z*=1+fracture+.062*p.y
  p.y=min(.75+.18*p.x+.07*k,p.y)+fracture
  const tint=new T.Color(0x737274).lerp(new T.Color(0xfff7df),min(1,max(0,.53+.49*p.y+fracture)))
  return tint
 }))
 const groups=[[],[],[]],tufts=batch()
 const tint=[0xd5ccbd,0xb9bfc2,0xddd4bf,0xb9b7ad,0xc4c2ba,0xd2cbbf]
 function rock(x,z,r,hero=false){
  const y=hgt(x,z)
  const h=r*(hero?.78+R()*.39:.48+.47*R()),d=r*(.63+.39*R())
  const scale=v(r,h,d),rot=q(R()*.41-.2,R()*TAU,R()*.41-.2)
  const matrix=new T.Matrix4().compose(v(x,y+h*.098,z),rot,scale)
  const small=r<.47
  groups[small?2:R()<.55?0:1].push([matrix,tint[Math.floor(R()*tint.length)]])
  if(small)return
  grounding.push([x+r*.23,z+.12*d,1.43*r,1.44*d])
  // Sprays of moss and saxifrage tucked into the sunlit cracks.
  if(hypot(x,z)>26&&!hero)return
  const count=hypot(x,z)>26?1:Math.ceil(r*4)
  for(let j=0;j<count;j++){
   const a=R()*TAU,px=x+.98*r*cos(a),pz=z+.87*d*sin(a),py=hgt(px,pz)
   tufts.tuft(j%2?0x8e9a39:0x99ae53,px,py+.061,pz,.198,.151,.161)
   for(let l=0;l<4;l++){
    const b=1.57*l,dy=.175+R()*.31
    tufts.add(tuftGeo,l%2?0xadb930:0x798e40,px+.11*cos(b),py+.168,pz+.116*sin(b),.048,dy*.66,.057,q(0,-b,-.55))
   }
  }
 }
 function cluster(x,z,r){
  rock(x,z,r,true)
  const a=R()*TAU
  for(let j=0;j<4;j++){
   const b=a+j*2.37,count=j===0?.67:j===1?.39:.17,rad=r*count
   const dx=x+cos(b)*r*(1.14+R()*.46),dz=z+sin(b)*r*(1.05+R()*.31)
   if(road(dx,dz)>rad*.72)rock(dx,dz,rad)
  }
 }
 for(const a of [
  [1.47,15.52,1.02],[.31,16.33,.38],[-5.47,11.41,1.03],[-3.52,11.67,.49],
  [3.36,12.41,.69],[4.13,6.06,1.11],[6.28,5.69,.57],[-6.71,7.81,.7],
  [-4.03,7.04,.52],[-8.86,8.77,.84],[2.2,3.06,.64],[7.32,2.11,.89],
  [9.04,.64,1.42],[-8.74,.6,.94],[-12.99,1.14,.71],
  [-6.17,16.89,.97],[-4.6,18.51,.42],[.47,19.7,.4],[3.48,19.51,1.21],
  [5.23,21.68,.85],[-6.56,22.67,.56],[-4.85,26.58,.81],
  [-22.3,13.2,1.51],[-23.85,11.39,.86],[-24.3,46.53,1.01],[13.52,33.6,.96],
  [27.24,12.23,1.39],[-17.77,-12.28,1.83],[-20,-11.11,1.13],[27.42,-22.36,1.58]
 ])cluster(...a)
 for(let i=0;i<126;i++){
  const a=R()*TAU,d=25+65*R(),x=cos(a)*d,z=sin(a)*d
  if((z>0&&z<63&&x>-30&&x<24)||road(x,z)<2.13)continue
  cluster(x,z,.39+R()**2*1.13)
 }
 for(let j=0;j<3;j++){
  const mesh=new T.InstancedMesh(shapes[j],mat,groups[j].length)
  for(const [i,[matrix,color]] of groups[j].entries()){
   mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))
  }
  mesh.receiveShadow=true;root.add(mesh)
 }
 const plants=new T.Mesh(tufts.geometry(),mat);root.add(plants)
}
export function pasture(root,hgt,road=()=>10){
 let seed=64921
 const R=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const grounding=[],mist={value:new T.Color(0xb8dada)}
 // A deterministic mottled rock surface. Texture coordinates are in metres,
 // so adjacent boulders keep the same lichen size regardless of their scale.
 const w=128,grain=new Uint8Array(w*w)
 for(let i=0;i<grain.length;i++)grain[i]=R()*255
 const noise=new T.DataTexture(grain,w,w,T.RedFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true
 function material(m,surface='paint'){
  m.customProgramCacheKey=()=>'pasture-'+surface
  m.onBeforeCompile=shader=>{
   shader.uniforms.farmMist=mist
   shader.uniforms.farmGrain={value:noise}
   shader.vertexShader='varying vec4 farmPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec4 farm=vec4(transformed,1.);
    #if defined(USE_INSTANCING) && ${surface==='wool'?0:1}
     farm=instanceMatrix*farm;
    #endif
    farmPoint=vec4(farm.xyz,length(mvPosition.xyz));`)
   shader.fragmentShader='varying vec4 farmPoint;uniform vec3 farmMist;uniform sampler2D farmGrain;\n'+shader.fragmentShader
    .replace('#include <tonemapping_fragment>',`gl_FragColor.rgb=mix(gl_FragColor.rgb,farmMist,smoothstep(22.,128.,farmPoint.w)*.975);
    #include <tonemapping_fragment>`)
   if(surface==='wool')shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 fleeceUV=farmPoint.xz+farmPoint.y*vec2(-.81,.73);
    float down=texture2D(farmGrain,fleeceUV*.154).r;
    float fluff=texture2D(farmGrain,fleeceUV*.59).r;
    diffuseColor.rgb*=.817+.18*smoothstep(.05,.73,down+.21*fluff)+.092*fluff;`)
   if(surface==='stone')shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 uvRock=farmPoint.xz+farmPoint.y*vec2(.75,.63);
    float grit=texture2D(farmGrain,uvRock*.48).r;
    float moss=texture2D(farmGrain,uvRock*.042).r+.28*grit;
    diffuseColor.rgb*=.84+.27*grit+.12*texture2D(farmGrain,uvRock*.14).r;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.52,.66,.31),smoothstep(.71,.89,moss)*.95);`)
  }
  return m
 }
 const paint=material(new T.MeshLambertMaterial({vertexColors:true}))
 const stones=material(new T.MeshLambertMaterial({vertexColors:true}),'stone')
 const fleece=material(new T.MeshLambertMaterial({vertexColors:true}),'wool')
 const lamp=material(new T.MeshBasicMaterial({vertexColors:true}))
 const graze=placeFlocks(root,hgt,fleece,grounding,R)
 cottages(root,hgt,paint,lamp,R)
 granite(root,hgt,road,stones,grounding,R)
 const clear=new T.Color(0xb8dada),amber=new T.Color(0xd49582),dark=new T.Color(0x203860)
 const glass=new T.Color(0x35434b),warm=new T.Color(0xffcb66)
 const update=(time,night=0,dusk=0)=>{
  graze(time)
  mist.value.copy(clear).lerp(amber,dusk).lerp(dark,night)
  lamp.color.copy(glass).lerp(warm,min(1,night*1.4+dusk*.79))
 }
 update(0)
 return Object.assign(update,{grounding})
}

