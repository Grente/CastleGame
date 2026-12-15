// A continuous canopy, with small sprays of leaves along the outer lobes.
// Build the sphere topology once so adjoining faces share the same noise.
import * as T from 'three'
export function skyGarden({shape,rand}){
 const sphere=new T.IcosahedronGeometry(1,5).attributes.position
 const rays=[],faces=[],seen=new Map()
 for(let i=0;i<sphere.count;i++){
  const v=new T.Vector3().fromBufferAttribute(sphere,i)
  const key=v.toArray().map(n=>Math.round(n*10000)).join()
  if(!seen.has(key)){seen.set(key,rays.length);rays.push(v)}
  faces.push(seen.get(key))
 }
 const palette=[0x247a66,0x3bb978,0x6ada6a,0xaced6c,0xdff67f].map(c=>new T.Color(c))
 const tint=new T.Color(),up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0)
 return function bush(x,y,z,rx,ry,rz){
  const positions=[],normals=[],colors=[],uv=[],triangles=faces.slice(),sprays=[]
  function vertex(p,n,light){
   const k=T.MathUtils.clamp(light*4,0,3.999),i=Math.floor(k)
   tint.lerpColors(palette[i],palette[i+1],k-i)
   // Train the two high planters around the outside of the elliptical collar.
   // Offset both the canopy and the stems so no isolated leaf pierces a plate.
   let px=p.x
   if(y>7&&y+p.y*ry>7.13){
    const zRatio=(z+p.z*rz+.1)/2.83
    const rim=3.12*Math.sqrt(Math.max(0,1-zRatio*zRatio))
    const side=Math.sign(x),distance=(x+px*rx+.83)*side
    if(distance<rim+.046)px+=side*(rim+.046-distance)/rx
   }
   positions.push(px,p.y,p.z)
   normals.push(n.x,n.y,n.z)
   // Compensate for the warm tint of the hull's shared paint texture.
   colors.push(tint.r*1.05,tint.g*1.25,tint.b*1.32)
   uv.push(.39*p.x+.18*p.z,.43*p.y+.11*p.z)
  }

  // Each ray meets the outer envelope of an irregular cluster of crowns.
  const phase=rand()*6.28,hue=(rand()-.5)*.14
  const lobes=Array.from({length:16},(_,i)=>{
   const axis=new T.Vector3().setFromSphericalCoords(.53+.13*rand(),
    Math.acos(1-2*(i+.15+.7*rand())/16),phase+2.4*i+.3*rand())
   return {axis,radius:.34+.14*rand()}
  })
  for(const ray of rays){
   let r=.71,centre=null
   for(const {axis,radius} of lobes){
    const projection=ray.dot(axis)
    const h2=radius*radius-axis.lengthSq()+projection*projection
    if(h2<0||projection<=0)continue
    const hit=projection+Math.sqrt(h2)
    if(hit>r){r=hit;centre=axis}
   }
   const p=ray.clone().multiplyScalar(r+.133*(rand()-.5))
   const n=centre?p.clone().sub(centre).normalize().lerp(ray,.37).normalize():ray.clone()
   n.y+=.31;n.normalize()
   const light=.4+.32*p.y+.199*n.y+(r-.85)*.39+hue+.39*(rand()-.5)
   vertex(p,n,light)
   if(rand()<.74+.1*n.y)sprays.push({p,n,light})
  }

  for(const {p,n,light} of sprays){
   const side=new T.Vector3().crossVectors(Math.abs(n.y)>.97?right:up,n).normalize()
   const along=new T.Vector3().crossVectors(n,side)
   const angle=rand()*6.28,span=.121+.081*rand(),count=rand()<.48?2:3
   for(let j=0;j<count;j++){
    const twist=angle+j*1.94+rand()*.62,len=span*(.69+.4*rand())
    const slope=.12+.38*rand(),width=.26+rand()*.17
    const forward=along.clone().multiplyScalar(Math.cos(twist)).addScaledVector(side,Math.sin(twist))
    const across=new T.Vector3().crossVectors(n,forward)
    const shade=light+rand()*.28-.073,start=positions.length/3
    function leaf(t,s,lift){
     const point=p.clone().addScaledVector(forward,len*t).addScaledVector(across,len*s*width)
      .addScaledVector(n,len*(t*slope+lift))
     vertex(point,n,shade+t*.13)
    }
    leaf(0,0,-.23);leaf(.59,-1,.08);leaf(1,.19,0);leaf(.54,1,.11)
    triangles.push(start,start+1,start+3,start+1,start+2,start+3)
   }
  }
  const foliage=new T.BufferGeometry()
  for(const [name,array,size] of [['position',positions,3],['normal',normals,3],['color',colors,3],['uv',uv,2]]){
   foliage.setAttribute(name,new T.Float32BufferAttribute(array,size))
  }
  foliage.setIndex(triangles)
  shape(foliage,[x,y,z],[rx,ry,rz],'!vffffff')
 }
}
