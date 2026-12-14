import * as T from 'three'

// A vine-covered lakeside belvedere, with petals carried by the breeze.
export function lakeGarden(root,hgt,road,u){
 const {sin,cos,PI}=Math
 let seed=841
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const terrace=new T.Group()
 terrace.position.set(-36,hgt(-36,23),23);root.add(terrace)
 const wood=0xffe3ad,trim=0x386c68,gold=0xdba04d
 const leaves=new T.IcosahedronGeometry(1,0),post=new T.CylinderGeometry(1,1,1,10)
 const dome=new T.CylinderGeometry(.17,3.08,1.85,8),blocks=new Map()
 const pose=new T.Object3D()
 function add(g,c,x,y,z,a,b,d,tilt=0){
  if(!blocks.has(g))blocks.set(g,[])
  pose.position.set(x,y,z);pose.scale.set(a,b,d);pose.rotation.set(0,tilt,0);pose.updateMatrix()
  blocks.get(g).push([pose.matrix.clone(),new T.Color(c)])
 }
 add(post,0xa89273,0,.15,0,2.96,.32,2.96)
 add(post,wood,0,.334,0,2.73,.1,2.73)
 add(dome,trim,0,4.93,0,1,1,1)
 add(post,gold,0,5.92,0,.177,.45,.177)
 add(leaves,gold,0,6.21,0,.23,.29,.23)
 for(let i=0;i<8;i++){
  let phi=i*PI/4,x=2.34*sin(phi),z=2.34*cos(phi)
  add(post,wood,x,2.11,z,.119,3.64,.119)
  for(const y of [.51,.8,3.46,3.77])add(post,trim,x,y,z,.19,.124,.19)
  for(let k=0;k<24;k++){
   let a=phi+k*PI/96,d=2.54+.15*sin(k*.74),Y=3.95+sin(k*.22)*.2
   add(leaves,k%2?0x487135:0x84a847,sin(a)*d,Y,cos(a)*d,.38,.237,.38,a)
   for(let j=0;j<5;j++)add(leaves,[0xb379c7,0xdc9cec,0xffcfc9][(i+k)%3],sin(a)*d,Y-.155*j,cos(a)*d,.167-j*.02,.139,.168-j*.02,rnd()*6)
  }
 }
 for(const [shape,list] of blocks){
  let mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial(),list.length)
  list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
  terrace.add(mesh)
 }
 // Far flowers read as ribbons, near flowers in land.js are actual petal meshes.
 const pts=[],colors=[],pinks=[[1,.94,.86],[1,.72,.78],[1,.34,.54],[.86,.61,.97],[1,.86,.25]]
 for(let i=0;i<69000;i++){
  const x=rnd()*128-65,z=rnd()*105-4
  const y=hgt(x,z)
  if(y<-.64||road(x,z)<.2||sin(z*1.59+1.85*sin(x*.19)+1.62)<-.76)continue
  pts.push(x,y+.245+rnd()*.216,z)
  colors.push(...pinks[Math.floor((.5+.45*sin(x*.1+z)+.2*rnd())*4.3)%5])
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(pts,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const mat=new T.ShaderMaterial({uniforms:u,vertexColors:true,transparent:true,depthWrite:false,
  vertexShader:`varying vec4 tint;uniform float night,dusk,time;
   void main(){
    vec4 pos=modelViewMatrix*vec4(position+vec3(.08*sin(time+position.z),0.,0.),1.);
    float d=length(pos.xyz);
    tint=vec4(color*mix(vec3(1.),vec3(.21,.27,.53),night)*mix(vec3(1.),vec3(1.,.68,.42),dusk),smoothstep(14.,33.,d)*(1.-smoothstep(63.,117.,d)));
    gl_Position=projectionMatrix*pos;gl_PointSize=clamp(118./d,1.,4.);
   }`,
  fragmentShader:`varying vec4 tint;void main(){if(distance(gl_PointCoord,vec2(.5))>.5)discard;gl_FragColor=tint;}`})
 root.add(new T.Points(geom,mat))
}
