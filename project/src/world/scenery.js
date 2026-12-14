import * as T from 'three'
const {sin,cos,PI}=Math,TAU=PI*2,Y=new T.Vector3(0,1,0)
const V=(...v)=>new T.Vector3(...v)
export function group(p,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
export function batch(parent,mat,shadow=true){
 let positions=[],normals=[],colors=[],tri=[],v=V(),n=V(),color=new T.Color(),matrix=new T.Matrix4(),normal=new T.Matrix3()
 function add(geo,c,p,scale,rotation){
  const rot=rotation.isQuaternion?rotation:new T.Quaternion().setFromEuler(new T.Euler(...rotation,'YXZ'))
  matrix.compose(V(...p),rot,V(...scale));normal.getNormalMatrix(matrix)
  const {position,normal:nn}=geo.attributes,k=positions.length/3
  color.setHex(c)
  for(let i=0;i<position.count;i++){
   v.fromBufferAttribute(position,i).applyMatrix4(matrix);n.fromBufferAttribute(nn,i).applyMatrix3(normal).normalize()
   let a=.904+Math.min(.13,Math.max(-.18,position.getY(i)*.08))+.061*sin(18*v.x+7*v.y+39*v.z)
   positions.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);colors.push(color.r*a,color.g*a,color.b*a)
  }
  if(geo.index)for(let index of geo.index.array)tri.push(k+index)
  else for(let i=0;i<position.count;i++)tri.push(k+i)
  geo.dispose()
 }
 return {
  add,
  box(c,x,y,z,w,h,d,rx=0,ry=0,rz=0){add(new T.BoxGeometry(),c,[x,y,z],[w,h,d],[rx,ry,rz])},
  cone(c,x,y,z,rTop,rBot,h,seg=16,rx=0,ry=0,rz=0){add(new T.CylinderGeometry(rTop,rBot,1,seg),c,[x,y,z],[1,h,1],[rx,ry,rz])},
  ball(c,x,y,z,w,h=w,d=w,seg=9){add(new T.SphereGeometry(1,seg,6),c,[x,y,z],[w,h,d],[0,0,0])},
  jewel(c,x,y,z,w,h=w,d=w,turn=0){add(new T.OctahedronGeometry(),c,[x,y,z],[w,h,d],[0,turn,0])},
  rock(c,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0){add(new T.DodecahedronGeometry(1),c,[x,y,z],[w,h,d],[rx,ry,rz])},
  ring(c,p,r,s,rx=0,ry=0,rz=0){add(new T.TorusGeometry(r,s,5,32),c,p,[1,1,1],[rx,ry,rz])},
  bar(c,r,p1,p2,end=r,seg=7){
   let a=V(...p1),delta=V(...p2).sub(a),mid=a.addScaledVector(delta,.5),h=delta.length()
   add(new T.CylinderGeometry(end,r,1,seg),c,mid.toArray(),[1,h,1],new T.Quaternion().setFromUnitVectors(Y,delta.normalize()))
  },
  finish(){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(tri)
   const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=shadow;parent.add(m);return m
  }
 }
}
export function lightMap(){
 let d=new Uint8Array(64*64*4)
 for(let i=0;i<4096;i++){
  let r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32
  d[i*4]=d[i*4+1]=d[i*4+2]=255;d[i*4+3]=255*Math.max(0,1-r)**2.7
 }
 let a=new T.DataTexture(d,64,64);a.magFilter=T.LinearFilter;a.needsUpdate=true;return a
}
// The bases, interaction radius and light effects share these seven positions.
export const starStones=Array.from({length:7},(_,i)=>{
 const a=i*TAU/7+.15
 return {a,x:2.221*sin(a),z:2.221*cos(a),h:[1.4,1.72,1.91,1.62,2.05,1.66,1.85][i]}
})
export function scenery(root,hgt){
 let s=9417
 const R=()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296)
 const wood=0x70412a,bark=0x4e2f24,honey=0xbd7141,gold=0xfdbb49,cream=0xffe4ac,teal=0x237178
 const stone=0x566175,red=0xc93e21,shade=0x193558,rose=0xa73a2a,amber=0xffca56
 const mist={value:new T.Color(0xb8dada)}
 function atmos(mat){
  mat.onBeforeCompile=shader=>{
   shader.uniforms.horizon=mist
   shader.vertexShader='varying float hDist;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n hDist=length(mvPosition.xyz);')
   shader.fragmentShader='varying float hDist;uniform vec3 horizon;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>','gl_FragColor.rgb=mix(gl_FragColor.rgb,horizon,smoothstep(23.,136.,hDist)*.99);\n#include <tonemapping_fragment>')
  }
  return mat
 }
 const paint=atmos(new T.MeshLambertMaterial({vertexColors:true})),lamp=atmos(new T.MeshBasicMaterial({vertexColors:true}))
 const spriteMap=lightMap(),halos=[]
 function halo(parent,x,y,z,size,col){
  const a=new T.Sprite(new T.SpriteMaterial({map:spriteMap,color:col,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  a.position.set(x,y,z);a.scale.setScalar(size);parent.add(a);halos.push(a);return a
 }
 function place(x,z){return group(root,x,hgt(x,z),z)}
 const mill=place(-36,-27),henge=place(39,-13),camp=place(17,42)
 mill.rotation.y=.61;camp.rotation.y=-2.8
 // The little bakery's mill, with a four-sail lattice and colored canvas.
 const rotor=group(mill,0,6.3,2.11)
 {
  const m=batch(mill,paint),light=batch(mill,lamp,false),b=batch(rotor,paint)
  m.cone(0xbca581,0,.09,0,2.76,2.95,.36,24)
  m.cone(0xf9d598,0,3.34,0,1.44,2.34,6.55,28)
  for(let j=0;j<3;j++) for(let i=0;i<18;i++){
   const a=(i+j*.5)*TAU/18,r=2.35-j*.029
   m.box([0x877462,0xb2a38a,0x94836d,0xa89b85][(i+j*5)%4],r*sin(a),.24+j*.24,r*cos(a),.783,.23,.18,0,a)
  }
  for(let [y,r,c] of [[.86,2.34,wood],[3.43,2.015,honey],[3.55,1.99,wood],[5.72,1.76,wood],[6.51,1.76,bark],[6.68,1.86,honey]]){
   m.cone(c,0,y,0,r-.012,r,.136,28)
  }
  for(let i=0;i<10;i++){
   let a=TAU*(i+.5)/10
   m.bar(wood,.065,[2.3*sin(a),.91,2.3*cos(a)],[1.49*sin(a),6.54,1.49*cos(a)])
   m.bar(honey,.062,[1.86*sin(a),4.71,1.86*cos(a)],[2.26*sin(a),5.55,2.26*cos(a)])
  }
  for(let i=0;i<6;i++){
   const rb=2.13-.313*i,rt=rb-.393
   m.cone([rose,0xc64823,red][i%3],0,6.98+.369*i,0,rt,rb,.46,22)
   m.cone(0x8d3020,0,6.77+.369*i,0,rb,rb,.078,22)
  }
  m.bar(bark,.052,[0,8.89,0],[0,10.54,0]);m.ball(gold,0,9.13,0,.238);m.ball(gold,0,10.54,0,.099)
  for(let i=0;i<11;i++)m.box(red,i*.142+.08,10.15+.078*sin(i*.66),0,.152,.55-.048*i,.052)
  for(let i=0;i<8;i++){
   let a=i*PI/4
   if(i>0)windowAt(2.2,2.08,a)
   if(i%2)windowAt(4.63,1.735,a)
  }
  function windowAt(y,r,a){
   const panel=(c,u,v,d,w,h,thick)=>m.box(c,u*cos(a)+(r+d)*sin(a),y+v,(r+d)*cos(a)-u*sin(a),w,h,thick,0,a)
   panel(bark,0,0,0,.8,1.23,.18)
   light.box(amber,(r+.108)*sin(a),y,(r+.108)*cos(a),.612,1.014,.054,0,a)
   panel(wood,0,0,.139,.055,1.04,.076);panel(wood,0,0,.139,.62,.061,.077)
   for(let s of [-1,1]){
    panel(teal,.536*s,0,.036,.295,1.1,.084)
    for(let j=0;j<5;j++)panel(0x419591,.536*s,-.412+j*.21,.088,.289,.061,.042)
   }
   panel(honey,0,-.646,.036,1.02,.109,.46);panel(honey,0,.65,.036,.98,.109,.46)
  }
  m.box(wood,0,1.31,2.285,1.53,2.15,.224)
  for(let i=0;i<8;i++)m.box(i%2?teal:0x2e7371,(i-3.5)*.157,1.266,2.426,.148,2.04,.082)
  m.bar(wood,.456,[0,1.78,2.464],[0,1.78,2.52],.456,18);m.bar(gold,.36,[0,1.78,2.52],[0,1.78,2.539],.36,20)
  m.bar(wood,.033,[0,1.40,2.55],[0,2.16,2.55]);m.bar(wood,.033,[-.38,1.78,2.55],[.38,1.78,2.55])
  m.ball(gold,.423,1,2.51,.085)
  m.box(red,0,2.54,2.37,1.93,.15,.73,.17)
  m.bar(bark,.23,[0,6.3,1.28],[0,6.3,2.6],.22,12)
  for(let j=0;j<4;j++){
   let a=j*PI/2+.17
   const panel=(c,x,y,z,w,h,d)=>b.box(c,x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),z,w,h,d,0,0,a)
   panel(wood,.0,2.52,.63,.129,4.91,.132)
   panel(honey,.98,3.22,.635,.074,3.56,.084)
   for(let i=0;i<9;i++){
    panel(i===1||i===7?rose:cream,.516,1.659+.391*i,.656,.88,.38,.041)
    panel(bark,.52,1.46+.391*i,.719,1.09,.061,.061)
   }
   panel(honey,.52,4.996,.71,1.072,.062,.062)
   panel(wood,.50,3.214,.742,.061,3.53,.05)
  }
  b.bar(wood,.433,[0,0,.49],[0,0,.87],.423,14);b.bar(gold,.317,[0,0,.88],[0,0,.99],.317,14)
  b.ball(teal,0,0,1.023,.205)
  for(let i=0;i<11;i++){
   const a=i*2.36,r=2.89
   if(cos(a)>.82)continue
   m.ball(0x7c9c41,sin(a)*r,.41,cos(a)*r,.481,.52,.389)
   for(let j=0;j<5;j++)m.ball([0xffb848,0xfff1be,0xe75768][j%3],sin(a)*r+.24*cos(j*1.32),.774+.15*R(),cos(a)*r+.24*sin(j*1.32),.103)
  }
  m.finish();b.finish();light.finish()
  halo(mill,0,1.75,2.62,2.44,gold)
 }
 // Seven rune markers around an animated armillary sphere.
 const orbit=group(henge,0,2.43,0)
 {
  let s=batch(henge,paint),l=batch(henge,lamp,false),o=batch(orbit,paint),j=batch(orbit,lamp,false)
  for(let [h,r,c] of [[.015,2.76,stone],[.16,2.41,0x97a69f],[.306,1.542,0x547788],[.451,1.36,0x8ca9ad],[.561,1.186,gold],[.66,1.123,shade]]){
   s.cone(c,0,h,0,r-.05,r,.155,20)
  }
  s.cone(teal,0,.984,0,.41,.78,.577,12)
  s.cone(gold,0,1.287,0,.48,.49,.07,12)
  s.ring(gold,[0,.282,0],1.856,.042,PI/2)
  for(const {a,x,z,h} of starStones){
   R() // Preserve the seeded campsite decoration beyond the stones.
   s.cone(0x3e586a,x,.231,z,.468,.495,.307,7)
   s.box(stone,x,h/2+.22,z,.609,h,.523,0,a)
   s.cone(0x61889e,x,h+.36,z,.24,.434,.281,6)
   s.jewel(teal,x,h+.61,z,.264,.423,.264,a)
   for(let e of [-1,1]){
    s.box(gold,x,h+.112,z,.627,.068,.548,0,a)
    l.jewel(0xffed8b,x+e*.265*sin(a),h+.606,z+e*.265*cos(a),.072,.154,.073,a)
    l.jewel(0x6cebd9,x+e*.27*sin(a),h*.66+.144,z+e*.27*cos(a),.125,.294,.074,a)
    for(let b=0;b<3;b++)l.box(0x94e2d0,x+e*.27*sin(a),.49+b*.109,z+e*.27*cos(a),.153-b*.03,.021,.03,0,a)
   }
  }
  o.ring(gold,[0,0,0],1.042,.04,.46,.19,.19)
  o.ring(teal,[0,0,0],1.132,.05,PI/2+.02,0,.36)
  o.ring(gold,[0,0,0],.91,.031,0,1.1,.36)
  j.jewel(0x4fdec8,0,0,0,.427,.798,.427)
  for(let i=0;i<8;i++){
   let a=i*PI/4
   o.jewel(gold,.666*sin(a),0,.666*cos(a),.09,.191,.09,a)
   j.ball(0xffec98,1.043*cos(a),.929*sin(a),.489*sin(a),i%2?.069:.105)
  }
  s.finish();l.finish();o.finish();j.finish()
  halo(orbit,0,0,0,4.18,0x56efe4)
 }
 // A canvas tent, pack boxes, kettle, embers and a clothesline.
 const fire=group(camp,1.36,0,1.08)
 {
  const c=batch(camp,paint),l=batch(camp,lamp,false),fl=batch(fire,lamp,false)
  const left=-.79
  for(let side of [-1,1]){
   for(let i=0;i<11;i++)c.box(i%4===0?0xfdc76b:0xe48238,left+side*.769,1.17,-2.26+i*.307,2.78,.073,.315,0,0,-side*.986)
   for(let j of [0,1]){
    let z=j?.974:-2.52
    c.bar(wood,.059,[left+side*1.63,.006,z],[left-side*.22,2.69,z])
    c.bar(cream,.017,[left,2.4,z],[left+side*1.62,.1,z+(.47*(j?1:-1))])
    c.bar(wood,.037,[left+side*1.62,.041,z+.47*(j?1:-1)],[left+side*1.673,.267,z+.52*(j?1:-1)])
   }
   for(let j=0;j<21;j++){
    let f=(j+.5)/21
    c.box(0x9c4823,left+side*.75*f,2.32-2.29*f,-2.38,1.52*f,.123,.055)
    c.box(0xc65b28,left+side*1.123*f,2.32-2.29*f,.916,.78*f,.113,.074)
   }
  }
  c.bar(bark,.083,[left,2.37,-2.68],[left,2.37,1.25])
  c.box(0x9a4438,left,.053,-.077,2.48,.078,2.62)
  for(let j=0;j<5;j++)c.box(0xf3b968,left,.095,.616+j*.102,2.28,.018,.028)
  c.bar(teal,.171,[left-.834,.227,-1.029],[left+.834,.227,-1.029],.171,10)
  for(let i=0;i<3;i++){
   let x=1.33+(i===1?.804:.0),y=i===2?.891:.302,z=-1.66
   c.box(honey,x,y,z,.75,.567,.653)
   for(let k of [-1,1]){
    c.box(wood,x,y+.219*k,z,.796,.067,.682)
    c.box(wood,x+.29*k,y,z,.072,.562,.712)
   }
   c.box(wood,x,y,z+.346,.746,.071,.065,0,0,.517)
  }
  for(let i=0;i<10;i++){
   let a=i*TAU/10
   c.rock([0x978274,0x786568,0x807366][i%3],1.36+.587*cos(a),.109,1.08+.587*sin(a),.246,.156,.185,.143,a,.158)
  }
  for(let i=0;i<3;i++){
   const a=i*TAU/3
   c.bar(wood,.054,[1.36+.792*sin(a),.07,1.08+.792*cos(a)],[1.36-.11*sin(a),1.745,1.08-.11*cos(a)])
   c.bar(0x593529,.071,[1.36+.403*sin(a),.143,1.08+.403*cos(a)],[1.36-.403*sin(a),.145+i*.064,1.08-.403*cos(a)])
  }
  c.bar(shade,.012,[1.36,1.49,1.08],[1.36,1.22,1.08])
  c.ring(shade,[1.36,.995,1.08],.224,.021)
  c.ball(0x363d43,1.36,.856,1.08,.263,.206,.263)
  c.cone(0x232630,1.36,1.018,1.08,.203,.215,.067)
  for(let i=0;i<6;i++)fl.jewel(i%2?0xff6723:0xffc639,.216*cos(i),.334,.21*sin(i),.114,.293+R()*.16,.128)
  for(let [x,y,z] of [[left,1.951,1.13],[1.32,1.405,-1.66]]){
   c.bar(bark,.036,[x,y+.174,z],[x,y+.438,z])
   l.cone(amber,x,y,z,.123,.148,.322,8)
   c.cone(wood,x,y+.193,z,.06,.19,.112,8);c.cone(wood,x,y-.184,z,.166,.123,.083,8)
   halo(camp,x,y,z+.118,1.75,amber)
  }
  halo(fire,0,.354,0,3.37,0xff6b14)
  c.finish();l.finish();fl.finish()
 }
 // Distant pine and birch groves break up the highland rim.
 for(let side=0;side<4;side++){
  const t=batch(root,paint,false)
  for(let j=0;j<12;j++){
   let offset=(j+R())*14-84,depth=81+14*R()
   for(let k=0;k<7;k++){
    let l=offset+10*(R()-.5),d=depth+7*(R()-.5)
    let x=side%2?l:(side===0?d:-d),z=side%2?(side===1?d:-d):l
    let y=hgt(x,z),h=2.48+R()*5.84
    t.bar(wood,.032*h,[x,y-.28,z],[x,y+.62*h,z],.014*h,5)
    if(j%4===2){
     t.rock(0x56786a,x,y+h*.601,z,h*.208,h*.409,h*.216)
     t.rock(0x7f9a59,x+h*.096,y+h*.67,z,h*.154,h*.314,h*.154)
    }else{
     for(let i=0;i<3;i++)t.cone([0x396661,0x41796d,0x63937b][i],x,y+h*(.41+.192*i),z,.015*h,h*(.216-.041*i),h*.45,7)
    }
   }
  }
  t.finish()
 }
 let day=new T.Color(0xb8dada),golden=new T.Color(0xe49c83),dark=new T.Color(0x203961)
 return (t,night,dusk)=>{
  mist.value.copy(day).lerp(golden,dusk).lerp(dark,night)
  rotor.rotation.z=-.267*t-.055*Math.sin(1.02*t)
  orbit.rotation.y=.465*t;orbit.rotation.z=.29*Math.sin(t*.72);orbit.position.y=2.43+.109*Math.sin(t*1.93)
  fire.rotation.y=t*2.02;fire.scale.y=.913+.127*sin(11*t)+.072*sin(21*t)
  for(let i=0;i<halos.length;i++)halos[i].material.opacity=(.25+night*.57+dusk*.29)*(.96+.04*sin(5.29*t+i))
 }
}
