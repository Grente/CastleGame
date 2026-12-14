import * as T from 'three'

// x, z, overall width, depth, eaves, roof, brick. The same layout feeds the chart.
const brick=0xbc6848,oxide=0x9e4331,steel=0x39626b,iron=0x233b48,tar=0x192b35,
 teak=0x86502f,oak=0xb67741,coal=0x3b3841,coral=0xdb4f33,ivory=0xffebbc,
 stone=0xa59c85,copper=0xd88936,gilt=0xf8bc4d,teal=0x238884,glass=0x40818a
const sheds=[
 [-32,-10,14,12,8,steel,brick],[-44,-11,8,10,6,oxide,stone],
 [-39,11,10,17,6,teal,oxide],[-52,11,12,17,7,steel,brick],
 [27,7,13,12,6,teal,brick],[43,7,12,12,8,steel,oxide],[58,7,12,12,6,oxide,brick],
 [28,-14,14,12,7,steel,oxide],[45,-13,13,14,6,brick,stone],
 [-79,-7,15,13,7,teal,oxide],[75,-25,14,14,8,steel,brick],
 [-38,-43,13,14,7,oxide,brick],[-54,-43,13,14,7,steel,oxide],[34,-51,16,13,7,steel,brick],
 [-20,-70,12,14,6,oxide,stone],[25,-79,14,14,8,teal,brick]
]
const goods=[
 [-8.8,15.15,2,2],[5.35,14.1,2,1],[-13.7,20.6,3,1],[15,21.2,3,2],
 [-29,15.6,2,2],[21.7,16,3,2],[43,16,2,1],[-28,1,2,1],[-16,-17,3,2],[28,-30,3,2],
 [-35,-21,2,1],[-20,-3,3,2],[-60,20,3,2],[85,18,3,1]
]
const towers=[[8,20,1],[-63,20,.83],[54,20,1.14],[79,19,.77]]
const posts=[[-9.7,16.8],[12.9,19],[-18,15],[-33,21],[20,17],[34,17],[50,19],[-51,22],[-18,-17],[-21,2],[17,-4]]
const stacks=[[-36,-18,21],[-30,-18,17],[33,-22,19],[39,-22,18],[-58,-50,24],[27,-88,21],[78,-35,20]]
// Only solid buildings should retract the camera, not the open crane frames.
export const harborWalls=[
 [-24.3,-19.7,18.7,23.3,16],
 ...sheds.map(([x,z,w,d,h])=>[x-w/2,x+w/2,z-d/2,z+d/2,h+w*.193]),
 ...stacks.map(([x,z,h])=>[x-1.23,x+1.23,z-1.23,z+1.23,h])
]
export const harborBlocks=[
 [-22,21,2.24,2.24],
 ...towers.map(([x,z,k])=>[x,z,k*2.06,k*2.06]),
 ...sheds.map(([x,z,w,d])=>[x,z,w*.5+.22,d*.5+.22]),
 ...goods.map(([x,z,n,m])=>[x,z,n*.66,m*.61]),
 ...stacks.map(([x,z])=>[x,z,1.23,1.23]),
 ...posts.map(([x,z])=>[x,z,.17,.17])
]
const {PI,sin,cos,abs,min,max}=Math,half=PI/2,up=new T.Vector3(0,1,0)
const V=(x,y,z)=>new T.Vector3(x,y,z)
const color=n=>new T.Color(n)
function group(root,x,y,z,angle=0,k=1){
 const g=new T.Group();g.position.set(x,y,z);g.rotation.y=angle;g.scale.setScalar(k);root.add(g);return g
}
// Share primitive geometry between the quay, vessels, and distant silhouettes.
function builder(root,materials,forms){
 const packs=new Map(),q=new T.Quaternion(),v=new T.Vector3(),euler=new T.Euler(0,0,0,'YXZ')
 let mode=0
 function part(type,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const key=type*10+mode
  if(!packs.has(key))packs.set(key,{shape:forms[type],mat:materials[mode],list:[]})
  if(rx!==null)q.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
  packs.get(key).list.push([new T.Matrix4().compose(V(x,y,z),q,V(w,h,d)),color(c)])
 }
 const box=(c,...args)=>part(0,c,...args)
 const cyl=(c,x,y,z,r,h,...rpy)=>part(1,c,x,y,z,r,h,r,...rpy)
 const ball=(c,x,y,z,w,h=w,d=w,...rpy)=>part(2,c,x,y,z,w,h,d,...rpy)
 const tube=(c,x,y,z,r,...rpy)=>part(3,c,x,y,z,r,r,r,...rpy)
 const lid=(c,x,y,z,r,h,...rpy)=>part(4,c,x,y,z,r,h,r,...rpy)
 const rod=(c,r,x1,y1,z1,x2,y2,z2)=>{
  v.set(x2-x1,y2-y1,z2-z1)
  const len=v.length()
  q.setFromUnitVectors(up,v.normalize())
  part(5,c,(x1+x2)*.5,(y1+y2)*.5,(z1+z2)*.5,r,len,r,null)
 }
 const lit=(...args)=>{mode=1;box(0xffeabc,...args);mode=0}
 const lamp=(x,y,z,r)=>{mode=2;ball(0xffe491,x,y,z,r);mode=0}
 function finish(){
  for(const {shape,mat,list} of packs.values()){
   const mesh=new T.InstancedMesh(shape,mat,list.length)
   list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
   root.add(mesh)
  }
  packs.clear()
 }
 return {box,cyl,ball,tube,lid,rod,lit,lamp,finish}
}
function haze(mat,value){
 mat.onBeforeCompile=s=>{
  s.uniforms.harbormist=value
  s.vertexShader='varying float dist;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n dist=length(mvPosition.xyz);')
  s.fragmentShader='varying float dist;uniform vec3 harbormist;\n'+s.fragmentShader.replace('#include <tonemapping_fragment>','gl_FragColor.rgb=mix(gl_FragColor.rgb,harbormist,.965*smoothstep(19.,174.,dist));\n#include <tonemapping_fragment>')
 }
 return mat
}
export function harbor(root,hgt){
 let seed=33901
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const mist={value:color(0xc2e3ed)},day=color(0xb1d3de),duskCol=color(0xe9ad89),blue=color(0x284568)
 const windows=haze(new T.MeshBasicMaterial({color:glass}),mist)
 const mats=[haze(new T.MeshLambertMaterial(),mist),windows,new T.MeshBasicMaterial()]
 const shapes=[new T.BoxGeometry(),new T.CylinderGeometry(1,1,1,12),new T.SphereGeometry(1,12,8),new T.TorusGeometry(1,.136,4,16),new T.CylinderGeometry(.13,1,1,16),new T.CylinderGeometry(1,1,1,5)]
 const model=(g)=>builder(g,mats,shapes),yard=model(root)
 const {box,cyl,ball,lid,tube,rod,lit,lamp}=yard
 const steam=[],flares=[],ships=[]
 function smoke(x,y,z,r){steam.push([x,y,z,r])}

 // Red and cream Fresnel tower with twin galleries, a brass lantern and finial.
 const lx=-22,lz=21
 cyl(iron,lx,.28,lz,2.28,.65)
 for(let j=0;j<6;j++){
  const r=2.10-.152*j,y=1.46+j*1.77
  cyl(j%2?coral:ivory,lx,y,lz,r,1.79)
  cyl(j%2?oxide:stone,lx,y-.83,lz,r+.044,.105)
  const a=.73*j
  box(iron,lx+r*sin(a),y,lz-r*cos(a),.64,1.06,.15,0,-a)
  lit(lx+(r+.095)*sin(a),y,lz-(r+.095)*cos(a),.464,.856,.06,0,-a)
 }
 for(const [y,r] of [[5.92,2.21],[11.23,2.08]]){
  cyl(iron,lx,y,lz,r,.21);cyl(gilt,lx,y+.108,lz,r,.06)
  for(let j=0;j<16;j++){
   const a=j*PI/8,x=lx+(r-.12)*sin(a),z=lz+(r-.12)*cos(a)
   rod(steel,.04,x,y,z,x,y+.89,z)
   rod(iron,.08,x,y,z,lx+(r-.76)*sin(a),y-.85,lz+(r-.76)*cos(a))
   for(const u of [.5,.9])rod(iron,.04,x,y+u,z,lx+(r-.12)*sin(a+PI/8),y+u,lz+(r-.12)*cos(a+PI/8))
  }
 }
 cyl(coral,lx,11.66,lz,1.32,.71)
 cyl(gilt,lx,12.09,lz,1.27,.17)
 lamp(lx,13,lz,.91);flares.push([lx,13,lz,6])
 for(let j=0;j<8;j++)cyl(iron,lx+1.09*sin(j*PI/4),13,lz+1.09*cos(j*PI/4),.051,1.85)
 cyl(iron,lx,13.92,lz,1.34,.15);lid(oxide,lx,14.67,lz,1.52,1.4);cyl(iron,lx,15.6,lz,.085,1.3);ball(gilt,lx,16.19,lz,.17)
 // Shore wall, mooring posts and a pair of recessed narrow-gauge tram rails.
 box(0x484351,0,-.69,24.94,269,1.33,.61)
 for(let i=-70;i<=70;i++){
  box(i%2?0x998574:0xb1a48d,i*1.79,.002,24.79,1.77,.13,.89)
  box(steel,i*1.79,-.42,25.3,.16,1.06,.19)
  if(i%3===0){
   const x=i*1.79
   cyl(iron,x,.18,24.46,.23,.34);cyl(iron,x,.37,24.46,.325,.13);cyl(copper,x,.41,24.46,.336,.065)
   if(abs(x)<23)for(let k=0;k<3;k++)tube(teak,x,.12+k*.076,24.46,.296,half)
  }
 }
 // Keep the tram rails alongside the townhouse, clear of its foundations.
 for(const x of [1.55,2.89]){
  box(coal,x,.004,-40,.186,.014,127);box(0x9a9586,x,.016,-40,.081,.024,127)
  for(let i=-32;i<24;i+=2)box(iron,x,.012,i,.33,.019,.135)
 }
 for(const sign of [-1,1]){
  box(steel,86*sign,-.5,58,6,1.8,66)
  for(let i=0;i<43;i++)ball(0x656873,86*sign+1.3*sin(i*38),.03,26+1.5*i,3.2,1+random(),2.8)
  cyl(iron,86*sign,1,91,2.76,3);cyl(sign<0?coral:teal,86*sign,4,91,1.58,4)
  lamp(86*sign,6.6,91,.61);flares.push([86*sign,6.6,91,5])
 }

 // Cast-iron dockyard cranes. The long lattice jibs and hoists project over the tide.
 for(const [x,z,k] of towers){
  const crane=(X,Y,Z)=>[x+X*k,Y*k,z+Z*k]
  const bar=(c,r,a,b)=>rod(c,r*k,...crane(...a),...crane(...b))
  const panel=(c,a,w,h,d)=>box(c,...crane(...a),w*k,h*k,d*k)
  const disc=(c,a,r,h)=>cyl(c,...crane(...a),r*k,h*k)
  panel(coal,[0,.2,0],4.36,.48,4.36)
  for(const s of [-1,1])for(const b of [-1,1]){
   bar(oxide,.216,[1.75*s,.48,1.75*b],[1.15*s,4.33,1.15*b])
   bar(copper,.078,[1.71*s,.53,1.71*b],[1.15*s,4.33,-1.15*b])
   bar(oxide,.086,[1.71*s,.53,1.71*b],[-1.15*s,4.33,1.15*b])
   panel(iron,[1.75*s,.56,1.75*b],.81,.43,.81)
   panel(coral,[1.75*s,.86,1.75*b],.594,.27,.594)
  }
  disc(iron,[0,4.44,0],2.35,.38);disc(copper,[0,4.7,0],2.14,.22)
  disc(oxide,[0,5.03,0],1.81,.48);panel(iron,[0,5.35,0],4.1,.35,4.27)
  panel(coral,[.42,6.73,.09],2.83,2.4,2.77)
  for(const b of [-1,1]){
   panel(iron,[.42,7.11,-1.325*b],2.56,1.28,.18)
   panel(iron,[.42+1.42*b,7.11,0],.13,1.28,2.53)
   for(let i=-1;i<2;i++){
    lit(...crane(.42+.802*i,7.11,-1.435*b),.67*k,1.02*k,.075*k)
    lit(...crane(.42+1.51*b,7.11,.803*i),.055*k,1.02*k,.66*k)
   }
   bar(iron,.12,[1.34,8,-.78*b],[.96,10.23,-.78*b])
   bar(iron,.13,[-.62,8,-.78*b],[.96,10.23,-.78*b])
   bar(iron,.042,[.96,10.23,-.78*b],[-4.51,10.98,12])
   bar(iron,.05,[.96,10.23,-.78*b],[2.07,6.6,-2.6])
   for(let j=0;j<9;j++){
    const point=(u,h)=>[-.94-u*.41+b*.51,5.54+u*.48+h,1.14+u*1.21]
    bar(coral,.106,point(j,0),point(j+1,0));bar(oxide,.12,point(j,1),point(j+1,1))
    bar(copper,.063,point(j,j%2),point(j+1,1-j%2))
    if(b===1)bar(iron,.062,point(j,0),[-1.45-j*.41,5.54+j*.48,1.14+j*1.21])
   }
   bar(iron,.034,[-4.59+b*.14,10.8,12],[-4.59+b*.14,5.04,12])
   panel(iron,[2.12,6.06,-2.1+b*.44],1.86,1.535,.79)
   bar(oxide,.22,[1.86,5.79,-1.61],[2.02,5.79,-2.48])
  }
  panel(iron,[.42,8.042,.09],3.34,.22,3.36)
  panel(copper,[.42,8.18,.09],3.08,.115,3.06)
  panel(gilt,[-4.59,10.515,12],1.27,1.02,.61);panel(iron,[-4.59,5.23,12],.47,.52,.47)
  tube(copper,...crane(-4.59,4.87,12),.274*k)
  for(let j=0;j<=14;j++)panel(steel,[1.91,.72+j*.29,-.77],.239,.051,.57)
  for(const s of [-1,1])bar(steel,.035,[1.93,.56,-.77+.31*s],[1.93,5.31,-.77+.31*s])
  lamp(...crane(.96,10.41,0),.13*k)
 }
 // Pier-side stores and steamworks, recessed green glazing and copper ventilators.
 for(const [x,z,w,d,h,roof,wall] of sheds){
  const y=hgt(x,z)
  box(wall,x,y+h/2,z,w,h,d)
  for(const [j,a,b] of [[.45,.9,iron],[h-.21,.34,stone],[h,.27,tar]])box(b,x,y+j,z,w+.2,a,d+.2)
  const ht=w*.193
  for(let j=0;j<9;j++)box(wall,x,y+h+.112+ht*(j+.5)/9,z,w*(1-j/9),ht/9+.033,d-.084)
  for(const a of [-1,1]){
   box(roof,x+w*a*.25,y+h+ht*.5+.27,z,w*.56,.29,d+.93,0,0,-a*.368)
   const f=z+a*d*.5,s=x+a*w*.5
   for(let j=-2;j<=2;j++){
    const px=x+j*w*.2,pz=z+j*d*.2
    box(j===0?tar:iron,px,y+h*.56,f+a*.09,w*.148,h*.63,.16)
    box(iron,s+.066*a,y+h*.56,pz,.16,h*.63,d*.153)
    lit(s+.163*a,y+h*.565,pz,.082,h*.533,d*.125)
    box(steel,s+.207*a,y+h*.56,pz,.087,.11,d*.143)
    if(j===0){
     box(iron,x,y+2.1,f+.22*a,w*.25,4.2,.21)
     for(let b=0;b<7;b++)box(b%2?teak:oak,x+(b-3)*w*.03,y+2,f+.335*a,w*.031,3.89,.086)
     for(const k of [-1,1])box(iron,x+k*w*.057,y+1.94,f+.392*a,.05,1,.084)
     box(roof,x,y+4.26,f+.65*a,w*.32,.19,1.13,.16*a)
    }else{
     lit(px,y+h*.56,f+.201*a,w*.123,h*.54,.077)
     box(iron,px,y+h*.56,f+a*.261,.088,h*.6,.078)
     box(iron,px,y+h*.56,f+a*.261,w*.13,.09,.077)
     box(stone,px,y+h*.26,f+a*.188,w*.143,.161,.258)
    }
   }
   for(let j=-1;j<=1;j++){
    const v=d*.325*j
    box(steel,s+a*.155,y+h*.5,z+v,.18,h,.15)
    box(wall,x+.303*w*j,y+h*.5,f+.153*a,.32,h,.28)
    box(steel,x+.303*w*j,y+h*.5,f+.311*a,.066,h,.072)
   }
   box(steel,x,y+h+ht*.44,f+a*.084,w*.244,.71,.22)
   for(let j=0;j<3;j++)box(iron,x,y+h+ht*.44+(j-1)*.18,f+a*.21,w*.224,.067,.103)
  }
  box(iron,x,y+h+ht+.22,z,.35,.28,d+.94)
  for(let n=0;n<3;n++){
   const a=z+(n-1)*d*.292
   cyl(steel,x,y+h+ht+.46,a,.45,.67)
   lid(roof,x,y+h+ht+.88,a,.682,.426)
  }
 }
 for(const [x,z,h] of stacks){
  cyl(oxide,x,h*.45,z,1.06,h*.9)
  cyl(iron,x,.72,z,1.36,1.44)
  for(let j=0;j<10;j++)cyl(j%2?coal:brick,x,h*(.09*j+.061),z,1.112,.244)
  cyl(stone,x,h*.92,z,1.13,.14*h);cyl(oxide,x,h*.93,z,1.23,.041*h)
  cyl(iron,x,h-.21,z,1.27,.45);cyl(0x1a202b,x,h+.04,z,.93,.085)
  smoke(x,h,z,1.25)
 }
 for(const z of [-4.7,-2.2]){
  rod(steel,.32,-27,4,z,-18,4,z);rod(steel,.32,-18,4,z,-18,.01,z)
  for(let j=0;j<5;j++)rod(copper,.391,-25+j*1.4,4,z,-24.87+j*1.4,4,z)
  ball(copper,-18,4,z,.361)
 }
 // Distant terraced rows and stack silhouettes frame the inland approach.
 for(let i=-9;i<=9;i++){
  for(let a=0;a<3;a++){
   const x=a===0?13*i:a===1?127+random()*7:-127-random()*7,z=a===0?-126+random()*8:i*8-53
   const h=6+random()*12,w=6+random()*6
   box(i%2?neutral(i):stone,x,h/2,z,w,h,12)
   box(i%2?steel:oxide,x,h,z,w+1,1.3,13)
   if(i%3===0)cyl(oxide,x+3,h*.85,z,1.44,h*1.7)
  }
 }
 function neutral(i){return i%3===0?0x697378:0x927166}
 // Quayside cargo. Thin slats, diagonal strapping, staves, rope, warm lanterns.
 for(const [x,z,n,m] of goods){
  for(let j=0;j<n;j++)for(let k=0;k<m;k++)for(let a=0;a<=(j===0?1:0);a++){
   const X=x+(j-(n-1)*.5)*1.23,Y=.57+1.14*a,Z=z+(k-(m-1)*.5)*1.17
   box(0x875334,X,Y,Z,1.122,1.08,1.078)
   for(const s of [-1,1]){
    box(oak,X+s*.47,Y,Z,.118,1.135,1.128)
    box(oak,X,Y+s*.48,Z,1.15,.129,1.143)
    box(0xd19a59,X,Y,Z+s*.56,1.19,.106,.061,0,0,s*.77)
   }
  }
  const X=x+.5*n*1.23-.46,Z=z+.5*m*1.17-.532
  cyl(teak,X,1.67,Z,.43,1.09)
  for(let l=0;l<3;l++)cyl(iron,X,1.67+(l-1)*.424,Z,.449,.092)
  cyl(oak,X,2.214,Z,.4,.027)
 }
 for(const [x,z] of posts){
  cyl(tar,x,.39,z,.213,.774);cyl(iron,x,2.01,z,.084,3.77)
  for(const y of [.68,.901,3.41,3.8])cyl(copper,x,y,z,.128,.109)
  lid(iron,x,3.95,z,.42,.19);lamp(x,4.26,z,.266)
  lid(teal,x,4.62,z,.494,.312);ball(gilt,x,4.85,z,.105)
  for(let i=0;i<4;i++)cyl(iron,x+.297*sin(i*half),4.245,z+.297*cos(i*half),.024,.636)
  flares.push([x,4.26,z,2.76])
 }
 yard.finish()

 // Passenger liner. Each strake follows the same changing bow width and sheer.
 function liner(x,z,scale,angle){
  const hull=group(root,x,-.55,z,angle,scale)
  const b=model(hull),pts=[],norm=[],idx=[],col=[]
  const sheer=u=>.61*Math.pow(abs(u),3)-.19*u
  const width=u=>3.64*Math.pow(max(.003,1-u**4),.59)
  const curve=(u,y,s)=>[u*(16+.66*y),y+sheer(u),s*width(u)*(.879+.032*y)]
  function strip(a,b,d,f,c){
   const off=pts.length/3,t=V(...b).sub(V(...a)),j=V(...f).sub(V(...a)),n=t.cross(j).normalize()
   if((f[1]===a[1]&&n.y<0)||n.z*a[2]<0)n.negate()
   const tint=color(c).multiplyScalar(.72+.28*min(1,abs(a[2])/1.2))
   for(const v of [a,b,d,f]){pts.push(...v);norm.push(...n.toArray());col.push(tint.r,tint.g,tint.b)}
   idx.push(off,off+1,off+2,off,off+2,off+3)
  }
  for(let j=0;j<32;j++){
   const u=j/16-1,v=(j+1)/16-1
   for(const s of [-1,1]){
    for(const [lo,hi,c] of [[-.75,.68,oxide],[.68,.81,coral],[.81,2.88,tar],[2.88,3.015,gilt],[3.015,3.42,iron],[3.42,3.61,ivory]]){
     const a=curve(u,lo,s),b=curve(v,lo,s),f=curve(u,hi,s),d=curve(v,hi,s)
     if(s>0)strip(a,b,d,f,c);else strip(b,a,f,d,c)
    }
    const a=curve(u,3.61,s),d=curve(v,3.61,s)
    b.rod(iron,.044,...a,a[0],a[1]+.89,a[2])
    for(const h of [.411,.91])b.rod(h>.5?oak:ivory,.039,a[0],a[1]+h,a[2],d[0],d[1]+h,d[2])
    if(j>1&&j<31){
     const [xx,yy,zz]=curve(u,2.26,s)
     b.ball(gilt,xx,yy,zz,.211,.211,.212);b.ball(iron,xx,yy,zz+.092*s,.146)
     b.lamp(xx,yy,zz+.194*s,.086)
    }
   }
   strip(curve(u,3.61,1),curve(v,3.61,1),curve(v,3.61,-1),curve(u,3.61,-1),oak)
  }
  const mesh=new T.BufferGeometry()
  mesh.setIndex(idx)
  for(const [name,a] of [['position',pts],['normal',norm],['color',col]])mesh.setAttribute(name,new T.Float32BufferAttribute(a,3))
  const skin=haze(new T.MeshLambertMaterial({vertexColors:true}),mist)
  hull.add(new T.Mesh(mesh,skin))
  for(const [n,y,w,d] of [[11,4.54,23,5.72],[9,6.27,19,5.16],[6,7.92,13.6,4.46]]){
   b.box(ivory,0,y,0,w,1.72,d)
   b.box(teak,0,y+.77,0,w+.64,.16,d+.83)
   b.box(ivory,0,y+.87,0,w+.77,.086,d+.92)
   for(const s of [-1,1]){
    for(let i=-n;i<=n;i++){
     b.box(iron,i,y,s*(d*.5+.025),.69,.916,.064)
     b.lit(i,y,s*(d*.5+.079),.56,.752,.064)
     if(i%2===0)b.cyl(ivory,i,y,s*(d*.5+.28),.052,1.608)
    }
    for(let i=-2;i<=2;i++){
     b.box(iron,s*(w*.5+.052),y,i,.12,.87,.608)
     b.lit(s*(w*.5+.14),y,i,.063,.73,.481)
    }
   }
  }
  b.box(iron,-7.71,8.32,0,3.58,1.25,6.61)
  b.box(ivory,-7.71,9.01,0,3.91,.29,7.06)
  for(let i=-2;i<=2;i++)b.lit(-9.518,8.32,i*1.228,.07,.89,1.068)
  for(const s of [-1,1]){
   for(let i=-1;i<=1;i++)b.lit(-7.71+i*1.12,8.32,s*3.317,.977,.89,.068)
   for(let i=-1;i<=2;i++){
    const dx=i*4.07,dz=3.36*s
    b.ball(coral,dx,6.04,dz,1.72,.439,.469)
    b.ball(ivory,dx,6.14,dz,1.83,.357,.529)
    b.ball(0xa47954,dx,6.35,dz,1.36,.231,.39)
    for(const j of [-1,1]){
     b.rod(steel,.069,dx+j*1.37,5.41,dz*.82,dx+j*1.37,7.15,dz*.82)
     b.rod(steel,.059,dx+j*1.37,7.15,dz*.82,dx+j*1.37,7.28,dz*1.09)
     b.rod(steel,.036,dx+j*1.37,7.28,dz*1.09,dx+j*1.37,6.16,dz)
    }
   }
  }
  for(const dx of [-2.25,2.55]){
   for(const [h,w,r,c] of [[9.1,1,1.47,iron],[10.6,3.54,1.21,coral],[11.7,.53,1.23,ivory],[12.16,.3,1.27,gilt],[12.87,1.15,1.29,tar],[13.49,.147,1.36,steel],[13.58,.06,1.22,0x100f15]]){
    b.cyl(c,dx+.123*(h-9),h,0,r,w,0,0,-.122)
   }
   for(let j=0;j<3;j++)b.cyl(oxide,dx+.124*j,9.664+j,0,1.23,.09,0,0,-.122)
   const local=V(dx+.55,13.6,0).applyMatrix4(hull.matrixAutoUpdate?(hull.updateMatrix(),hull.matrix):hull.matrix)
   smoke(...local.toArray(),1.43*scale)
   for(const s of [-1,1]){
    b.rod(iron,.039,dx+.56,12.5,s*1.19,dx+2.2,8.79,2.31*s)
    b.rod(iron,.039,dx+.56,12.5,s*1.19,dx-2.2,8.79,2.31*s)
   }
  }
  for(const a of [-1,1]){
   const u=11.63*a,h=a===1?14.79:16.51
   b.cyl(teak,u,(3.63+h)*.5,0,.102,h-3.63)
   b.cyl(iron,u,4.53,0,.25,1.87)
   b.cyl(gilt,u,h*.76,0,.547,.21);b.lamp(u,h,0,.137)
   for(const s of [-1,1]){
    b.rod(iron,.044,u,h-1.34,0,u*.48,8.87,s*2.456)
    b.rod(iron,.042,u,h-.62,0,16.61*a,4.26,s*.71)
    b.rod(teak,.064,u,h*.78,0,u,h*.78,2.79*s)
    b.rod(iron,.039,u,h-.53,0,u,h*.78,2.79*s)
    b.tube(coral,u*.98,4.37,s*3.016,.386)
   }
   for(let j=0;j<8;j++)b.box(a===1?teal:coral,u+.165*j+.08,h-.56+sin(.64*j)*.148,0,.19,.834-.035*j,.068)
  }
  b.finish();ships.push(hull)
 }
 liner(-4,46,1,.21);liner(53,77,.67,-.63)
 // Animated silhouette overhead, with brass ribs, a suspended car and a rudder.
 const air=group(root,24,26,81)
 {
  const b=model(air)
  b.ball(0xe9c183,0,0,0,11,3.28,3.3)
  b.ball(oxide,0,0,0,11.12,.37,3.36)
  for(let j=-4;j<=4;j++){
   const x=j*2.18,r=3.33*Math.sqrt(1-(x/11)**2)
   b.cyl(j===-4||j===4?oxide:teak,x,0,0,r,j%2?.123:.175,0,0,half)
  }
  b.box(steel,0,-4.06,0,7.45,1.63,1.91)
  b.box(copper,0,-4.826,0,7.54,.239,2.06)
  for(const s of [-1,1]){
   for(let j=-3;j<=3;j++)b.lit(j,-4.042,1.01*s,.79,.741,.056)
   b.rod(teak,.098,-3.21,-3.39,s,-5.4,-1.94,2.08*s)
   b.rod(teak,.098,3.21,-3.39,s,5.4,-1.94,2.08*s)
   b.box(oxide,9.02,.56*s,0,3.31,.28,8.42,0,0,.26)
   b.box(teal,8.85,2.37*s,0,3.02,3.39,.27,0,0,-s*.53)
  }
  b.finish()
 }

 // Steam expands downwind. The halo and vapour billboards share a single draw.
 const uniforms={time:{value:0},night:{value:0},dusk:{value:0}}
 {
  const geo=new T.InstancedBufferGeometry(),quad=new T.PlaneGeometry(),sources=[],phases=[]
  geo.setAttribute('position',quad.attributes.position);geo.setIndex(quad.index)
  for(const source of steam)for(let j=0;j<16;j++){
   sources.push(...source);phases.push(j/16,random()*6.28)
  }
  for(const source of flares){sources.push(...source);phases.push(-1,0)}
  geo.setAttribute('source',new T.InstancedBufferAttribute(new Float32Array(sources),4))
  geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(phases),2));geo.instanceCount=phases.length/2
  const fog=new T.Mesh(geo,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
   vertexShader:`
   attribute vec4 source; attribute vec2 seed; varying vec2 v;
   varying vec4 tint; uniform float time,night,dusk;
   void main(){
    vec3 p=source.xyz;float size=source.w;v=position.xy*2.;
    if(seed.x<0.){
     tint=vec4(1.,.69,.22,.28+night*.61+dusk*.31);
    }else{
     float a=fract(seed.x+time*.105),k=seed.y;
     p+=vec3(1.85*a+13.*a*a+sin(9.*a+k)*a*1.5,a*10.+.33*sin(k+a*6.),2.*cos(k)*a);
     size*=1.22+7.8*a;
     tint=vec4(mix(vec3(.95,.97,.98)-dusk*vec3(.02,.244,.35),vec3(.28,.32,.49),night),.63*(1.-a)*(1.-a));
    }
    vec4 mv=modelViewMatrix*vec4(p,1.);mv.xy+=position.xy*size;
    tint.a*=1.-smoothstep(63.,179.,length(mv.xyz));
    gl_Position=projectionMatrix*mv;
   }`,fragmentShader:`
   varying vec2 v; varying vec4 tint;
   void main(){
    float a=max(0.,1.-dot(v,v));
    gl_FragColor=vec4(tint.rgb,tint.a*a*a);
   }`}))
  fog.frustumCulled=false;root.add(fog)
 }
 // Broken waterline shadows and glints under the hull.
 const shade=new T.MeshBasicMaterial({color:0x16354a,transparent:true,depthWrite:false,opacity:.46})
 const glint=new T.MeshBasicMaterial({color:0x92dde9,transparent:true,depthWrite:false,opacity:.54})
 for(const ship of ships){
  const k=ship.scale.x
  const water=group(root,ship.position.x,-.504,ship.position.z,ship.rotation.y,k)
  const foot=new T.Mesh(new T.CircleGeometry(1,36),shade)
  foot.rotation.x=-half;foot.scale.set(18,5.4,1);water.add(foot)
  const ripples=new T.InstancedMesh(new T.PlaneGeometry(),glint,61)
  for(let j=0;j<61;j++){
   const x=random()*34-17,z=(widthLocal(x)+random()*1.27)*(j%2?1:-1)
   ripples.setMatrixAt(j,new T.Matrix4().compose(V(x,.013,z),new T.Quaternion().setFromEuler(new T.Euler(-half,0,.09*sin(.13*x))),V(.28+random()*2,.04+random()*.121,1)))
  }
  water.add(ripples)
 }
 function widthLocal(x){return 3.97*Math.pow(max(.002,1-(x/17.5)**4),.59)}
 const unlit=color(0x4d97ac),illuminated=color(0xffc754),warm=color(0xffbb63)
 return (t,night,dusk)=>{
  uniforms.time.value=t;uniforms.night.value=night;uniforms.dusk.value=dusk
  mist.value.copy(day).lerp(duskCol,dusk).lerp(blue,night)
  windows.color.copy(unlit).lerp(warm,dusk*.82).lerp(illuminated,night)
  ships.forEach((a,i)=>{a.position.y=-.55+.094*sin(t*.886+i);a.rotation.x=.017*sin(t*.63+i*2)})
  air.position.set(-18+52*sin(t*.021),25.5+1.14*sin(.396*t),77+13*cos(t*.021))
  air.rotation.y=Math.atan2(13*sin(t*.021),52*cos(t*.021));air.rotation.z=.061*cos(.55*t)
  glint.opacity=(.46+.13*cos(2.3*t))*(1.-night*.72)
 }
}
