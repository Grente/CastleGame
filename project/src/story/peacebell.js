import * as T from 'three'

// A cast bell suspended from the lintel, with a braided pull.
export function peaceBell(cab){
 const axis=new T.Group(),stem=new T.Group()
 stem.position.set(-.94,3.27,-1.42)
 cab.add(stem);stem.add(axis);axis.name='bellSwing'
 const brass=new T.MeshPhongMaterial({color:0xd79737,specular:0xffdfa5,shininess:33,side:T.DoubleSide})
 const gold=new T.MeshPhongMaterial({color:0xffdc87,specular:0xffe9bd,shininess:18})
 const rope=new T.MeshLambertMaterial({color:0xba4125})
 function add(g,m,y,parent=axis){
  const o=new T.Mesh(g,m)
  o.position.y=y;parent.add(o);return o
 }
 const ring=(r,d,y)=>add(new T.TorusGeometry(r,d,8,32).rotateX(Math.PI/2),gold,y)
 add(new T.BoxGeometry(.42,.112,.24),brass,-.04,stem)
 add(new T.CylinderGeometry(.025,.022,.42,9),brass,-.23)
 const shape=[[.018,0],[.124,-.03],[.15,-.108],[.166,-.225],[.207,-.30],[.266,-.347],[.266,-.365],[.23,-.365],[.163,-.314],[.117,-.147],[.035,-.096]]
 add(new T.LatheGeometry(shape.map(q=>new T.Vector2(...q)),36),brass,-.408)
 ring(.152,.014,-.525);ring(.235,.014,-.736)
 add(new T.SphereGeometry(.064,16,12),gold,-.826)
 add(new T.CylinderGeometry(.013,.013,.456,10),rope,-1.05)
 add(new T.TorusGeometry(.078,.017,9,24),gold,-1.34)
 const tail=add(new T.CylinderGeometry(.021,.047,.126,16),rope,-1.48)
 const glow=add(new T.PlaneGeometry(),new T.MeshBasicMaterial({color:0xffde77,side:T.DoubleSide}),-.62)
 glow.scale.set(.07,.07,1);glow.position.z=.188;glow.rotation.z=Math.PI/4
 // Three chimes cast thin expanding halos from the lip of the bell.
 const halo=add(new T.RingGeometry(.976,1,72),new T.MeshBasicMaterial({
  color:0xffdf8a,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false
 }),-.654)
 halo.position.z=.18
 const dust=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xffefad}),19)
 dust.frustumCulled=false;dust.instanceMatrix.setUsage(T.DynamicDrawUsage);axis.add(dust)
 const dummy=new T.Object3D()
 return (t,step,elapsed)=>{
  const oscillating=elapsed!=null&&elapsed<3.6&&step===7
  stem.visible=step>=6
  if(!stem.visible)return
  axis.rotation.z=oscillating?Math.sin(elapsed*6.28)*.48*Math.min(1,3.6-elapsed):.022*Math.sin(t*1.63)
  tail.rotation.z=.14*Math.sin(t*2.6)
  const u=oscillating&&elapsed<3?elapsed%1:1,pulse=(1-u)**3
  gold.emissive.setRGB(.28,.12,.015).multiplyScalar(step===6?.61+.38*Math.sin(t*3):.16+2.3*pulse)
  rope.color.setHex(step===7?0xfff5cc:0xba4125)
  brass.emissive.setRGB(.55*pulse,.18*pulse,.014*pulse)
  halo.visible=dust.visible=u<1
  if(!halo.visible)return
  halo.scale.setScalar(.232+.36*(1-(1-u)**2))
  halo.material.opacity=.87*(1-u)**2
  for(let i=0;i<dust.count;i++){
   const a=i*2.4+u*.47,r=.208+u*(.23+.067*(i%5))
   const size=.013*Math.sin(Math.PI*u)*(.78+.34*Math.cos(i*11+t*12))
   dummy.position.set(r*Math.cos(a),-.654+r*Math.sin(a)+u*u*.31,.15+.09*Math.cos(i+u))
   dummy.scale.set(size,size*2.55,size);dummy.rotation.z=a
   dummy.updateMatrix();dust.setMatrixAt(i,dummy.matrix)
  }
  dust.instanceMatrix.needsUpdate=true
 }
}
