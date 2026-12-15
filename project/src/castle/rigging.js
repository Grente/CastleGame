import * as T from 'three'

// The panels of the curved, ribbed awning share a leading edge. Keep the
// centre section high enough for the passage through the red door.
export function rigging({shape,local,rod,orb,disk,ring},root,movingPart){
 const {sin,cos,PI}=Math
 const metal='!a344749',brass='!gc8b776',bone='e5d5ac'
 const one=[1,1,1],zero=[0,0,0]
 const point=p=>new T.Vector3(...p)
 function spline(knots,r,col){
  const curve=new T.CatmullRomCurve3(knots.map(point))
  shape(new T.TubeGeometry(curve,knots.length*4,r,6,false),zero,one,col)
 }
 const edge=[
  [-1.75,5.06,2.41],[-.69,5.04,3.38],[.99,4.98,3.55],
  [2.63,4.86,3.05],[4.13,4.48,2.14],[5.91,3.46,.54]
 ]
 const ribs=[
  [-1.62,4.53,2.23],[-.94,4.21,2.96],[.68,4.37,3.12],
  [2.41,4.36,2.71],[3.62,3.84,2.29],[5.91,3.46,.54]
 ]
 for(let j=0;j<edge.length-1;j++){
  const tip=j===edge.length-2
  const cloth=new T.PlaneGeometry(1,1,10,6)
  const {position,uv}=cloth.attributes
  const colors=[]
  for(let i=0;i<position.count;i++){
   const u=uv.getX(i),v=1-uv.getY(i),s=sin(PI*u)
   const top=point(edge[j]).lerp(point(edge[j+1]),u)
   const foot=point(ribs[j]).lerp(point(ribs[j+1]),u)
   top.y-=s*(tip?.22:.074)
   foot.y+=s*(tip?.11:.125)
   const p=top.lerp(foot,v)
   const billow=(.14+.048*s)*sin(PI*v)*(tip?1-u:1)
   p.z+=billow+.05*s
   p.x+=billow*.52
   position.setXYZ(i,p.x,p.y,p.z)
   const k=.59+.4*Math.sin(u*PI)**2-.23*v
   colors.push(k,k,k+.038)
  }
  cloth.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  cloth.computeVertexNormals()
  shape(cloth,zero,one,j%2?'93904c':'878c57')
  for(const row of [0,3,6]){
   let line=[]
   for(let i=0;i<=10;i+=2)line.push(new T.Vector3().fromBufferAttribute(position,row*11+i).toArray())
   spline(line,row===0?.078:row===6?.046:.013,row===0?(j%2?'7f4a42':bone):metal)
  }
  const rib=[]
  for(let i=0;i<=6;i+=2)rib.push(new T.Vector3().fromBufferAttribute(position,11*i).toArray())
  spline(rib,.046,metal)
  orb(...rib[0],.107,brass)
  if(!tip)rod(rib.at(-1),[edge[j][0]*.83,4.93,edge[j][2]-.78],.049,metal)
 }
 // A tapered spar and a small angled wind rotor at its tip.
 rod([2.6,4.031,1.35],[5.91,3.46,.54],.207,'49635a',.104)
 rod([2.74,4.007,1.316],[3.09,3.946,1.23],.26,metal,.242)
 rod([3.02,3.959,1.247],[3.1,3.945,1.228],.256,brass)
 const hub=[6.18,3.43,.56],yaw=.755
 local(...hub,0,yaw,0,()=>{
  disk(0,0,-.23,.17,.674,metal,12)
  for(let z of [-.35,-.26,-.14,.02])ring(0,0,z,.182,.039,brass,undefined,12)
  orb(0,0,.204,.155,'c5b768',.155,.194)
 })
 const rotor=movingPart('Tail rotor',hub,()=>{
  local(...hub,0,yaw,0,()=>{
   for(let j=0;j<6;j++)local(0,0,0,0,0,j*PI/3,()=>{
    rod([0,.11,.102],[.077,.57,.102],.032,metal,.038,6)
    const vane=new T.PlaneGeometry(1,1,2,6),{position,uv}=vane.attributes
    for(let i=0;i<position.count;i++){
     const t=uv.getY(i),side=uv.getX(i)-.5
     const width=.02+.32*Math.pow(sin(t*PI),.61)
     position.setXYZ(i,.058+.18*t*t+width*side,.434+t*.842,.131+side*width*(.38-t*.29))
    }
    vane.computeVertexNormals()
    shape(vane,zero,one,j%2?'55435a':'594956')
   })
  })
 })
 const axis=new T.Vector3(sin(yaw),0,cos(yaw))
 // Flags slide along a pair of stays from the flue's yard to the tower.
 const top=[4.69,10.88,-.393],bottom=[4.24,6.98,.47]
 rod([4.24,6.35,.47],bottom,.035,metal)
 orb(...bottom,.063,brass)
 rod([3.22,10.78,-.454],[4.852,10.897,-.381],.034,metal,.021)
 rod([3.23,10.48,-.451],[4.09,10.848,-.413],.018,metal)
 orb(...top,.053,brass)
 const cable=t=>top.map((v,i)=>v+(bottom[i]-v)*t+(i===0?.16*sin(PI*t):0))
 spline([0,.25,.5,.75,1].map(cable),.019,metal)
 spline([[4.29,10.861,-.407],[4.24,9.42,-.14],[4.09,7.81,.17],bottom],.013,metal)
 const cloth=new T.BufferGeometry(),colors=[],idx=[],sails=[]
 const hues=[0xd55348,0xfff0be,0xf9edcd,0xf3bb4a,0xbac161,0xe36747,0xf2be99,0xffecbf,0x6197a3,0xf0dbb4]
 for(let j=0;j<hues.length;j++){
  const color=new T.Color(hues[j]),w=[.76,.62,.71,.63,.52,.64,.55,.74,.44,.48][j]
  for(let row=0;row<3;row++){
   const t=(j+.34+row*.37)/hues.length
   const [x,y,z]=cable(t)
   for(let k=0;k<=7;k++){
    const a=sails.length,u=k/7
    sails.push([x-3,y,z,w,u,j,row])
    const shade=.9+.1*sin(k*.86+j)
    colors.push(color.r*shade,color.g*shade,color.b*shade)
    if(k&&row)idx.push(a-9,a-1,a,a-9,a,a-8)
   }
  }
 }
 const pos=new T.BufferAttribute(new Float32Array(sails.length*3),3)
 cloth.setAttribute('position',pos)
 cloth.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 cloth.setIndex(idx)
 const flags=new T.Mesh(cloth,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 flags.name='Signal flags'
 root.add(flags)
 return (t,stride)=>{
  rotor.quaternion.setFromAxisAngle(axis,t*1.23+stride*.74)
  for(let i=0;i<sails.length;i++){
   const [x,y,z,w,u,j,row]=sails[i],wave=u*6.35-t*4.8+j*1.13+row*.14
   pos.setXYZ(i,x+w*u*(.9+.075*sin(wave)),y+u*(.062*sin(wave)-.105+.017*row),z+.138*u*sin(wave+.76))
  }
  pos.needsUpdate=true
  cloth.computeVertexNormals()
 }
}
