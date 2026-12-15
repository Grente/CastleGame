import * as T from 'three'

// Closed, tapered locks layered over the supplied bob. Points are in mm,
// relative to the soles. The same head joint carries the fringe and eyes.
export function hair(head){
 const pos=[],rgb=[],indices=[]
 const {sin,cos,PI}=Math
 const steps=23,sides=10
 function lock(points,width,depth,tone=1){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const base=pos.length/3
  for(let j=0;j<=steps;j++){
   const u=j/steps,p=curve.getPointAt(u),axis=curve.getTangentAt(u)
   const out=new T.Vector3(p.x,0,p.z-33).normalize()
   const across=out.cross(axis).normalize()
   const normal=axis.clone().cross(across).normalize()
   const r=.006+Math.pow(sin(PI*u),.64)*(1.23-.58*u)
   for(let k=0;k<sides;k++){
    const angle=2*PI*k/sides
    const v=p.clone().addScaledVector(across,r*width*sin(angle))
     .addScaledVector(normal,r*depth*cos(angle))
    pos.push(v.x*.001,v.y*.001-1.66,v.z*.001)
    const ridge=cos(angle)
    const gleam=Math.exp(-(((v.y-1835+6*sin(v.x*.065))/23)**2))
    const tint=tone*(.78+.22*ridge)*(.84+.17*sin(u*PI)+.16*gleam)
    const color=new T.Color(0xebc386).multiplyScalar(tint)
    rgb.push(color.r,color.g,color.b)
    if(!j)continue
    const a=base+(j-1)*sides+k,b=base+(j-1)*sides+(k+1)%sides
    indices.push(a,a+sides,b,b,a+sides,b+sides)
   }
  }
 }
 // The centre part splits asymmetrically and turns away from the pupils.
 lock([[-11,1890,76],[-22,1881,116],[-19,1830,156],[-9,1770,152],[7,1736,143]],14,6)
 lock([[-6,1901,62],[4,1881,118],[4,1831,158],[6,1777,153],[13,1730,144]],14,6,.96)
 lock([[5,1893,84],[20,1879,117],[27,1820,154],[23,1786,153],[13,1751,147]],8,5,1.08)
 lock([[-14,1896,83],[-12,1851,140],[-14,1804,163],[-6,1760,157],[5,1742,149]],4,2.5,1.17)
 for(const s of [-1,1]){
  const strand=(pts,...args)=>lock(pts.map(([x,y,z])=>[s*x,y,z]),...args)
  strand([[7,1900,48],[24,1901,88],[46,1864,126],[56,1812,145],[66,1757,123],[61,1737+s*8,117]],14,6,1.01)
  strand([[6,1898,47],[42,1895,82],[62,1840,120],[75,1775,124],[68,1735,115],[53,1696,108]],17,8,1.05)
  strand([[12,1903,42],[53,1894,66],[81,1845,91],[90,1788,103],[85,1715,99],[68,1662+s*4,97]],20,10,.96)
  strand([[19,1899,37],[64,1888,57],[94,1834,70],[101,1768,75],[108,1724,73],[101,1699,77]],21,10,.95)
  strand([[43,1888,50],[77,1850,95],[84,1786,116],[87,1744,109],[77,1715,109]],6,4,1.13)
  strand([[43,1888,50],[70,1826,117],[82,1760,126],[72,1703,111],[57,1680,104]],6,3,1.07)
  strand([[71,1852,69],[97,1813,72],[112,1755,70],[126,1732,62],[130,1716,58]],11,6,1.05)
 }
 // Shorter locks along the nape leave space for the upturned coat collar.
 for(let i=0;i<15;i++){
  const a=(86+188*i/14)*PI/180,d=cos(3.2*i)
  const at=(y,r,twist)=>[sin(a+twist)*r,y,33+cos(a+twist)*r]
  lock([at(1902,28,.24),at(1886,69,.11),at(1836,96,.03),
   at(1782,114+.5*d,-.02),at(1753,130+4*d,-.06),at(1717+6*d,145+6*d,-.14)],21,10,1+.07*d)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setIndex(indices)
 geo.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({vertexColors:true,emissive:0x997749,emissiveIntensity:.39})
 const mesh=new T.Mesh(geo,mat)
 mesh.castShadow=true
 head.add(mesh)
}
