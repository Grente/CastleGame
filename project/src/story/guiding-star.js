import * as T from 'three'
import {batch,group,lightMap} from '../world/scenery.js'
import {dialOrder} from '../world/regions.js'
import {hgt} from '../world/land.js'
import {fallingStar,howl} from './errands.js'

const {sin,cos,PI}=Math
const ease=t=>T.MathUtils.smoothstep(t,0,1)
const gold=0xffc358,cream=0xfff5c5,blue=0x86edff

function glow(root,map,color,size){
 const halo=new T.Sprite(new T.SpriteMaterial({
  map,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending
 }))
 halo.scale.setScalar(size)
 root.add(halo)
 return halo
}

// Both shots use the same ring. Its stone is the origin so the falling
// light can land on the sapphire even while the setting sways.
function ring(){
 const root=new T.Group()
 const band=batch(root,new T.MeshPhongMaterial({
  vertexColors:true,shininess:38,specular:0xffedba,emissive:0x612905
 }),false)
 band.ring(gold,[0,-.15,-.034],.147,.019)
 for(const side of [-1,1]){
  band.ring(0xffdf81,[0,-.15,-.034+side*.017],.147,.006)
  band.ring(gold,[.085*side,-.012,-.024],.039,.007)
  band.ball(cream,.087*side,-.012,-.02,.014)
  band.bar(gold,.01,[.055*side,.024,-.027],[.133*side,-.064,-.034],.006)
 }
 band.ball(0xc0661a,0,0,-.033,.074,.074,.029,16)
 band.ring(0xffda75,[0,0,-.021],.065,.009)
 for(let i=0;i<12;i++){
  const a=i*PI/6
  band.ball(cream,.066*sin(a),.066*cos(a),-.012,.0065)
 }
 band.finish()
 const cut=new T.IcosahedronGeometry(.061),colors=[],ink=new T.Color()
 const tones=[0x184787,0x11b3de,0x1370be,0x7bffff,0x1294e8,0x3265ba,0x124da6]
 for(let i=0;i<cut.attributes.position.count;i++){
  ink.setHex(tones[Math.floor(i/3)%tones.length])
  colors.push(ink.r,ink.g,ink.b)
 }
 cut.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const gem=new T.Mesh(cut,new T.MeshBasicMaterial({vertexColors:true}))
 gem.position.z=-.02
 gem.scale.z=.69
 root.add(gem)
 return root
}

// A folded five-point star, with a cream ridge on each of its gold rays.
function star(){
 const p=[],colors=[],ink=new T.Color()
 function vertex(i){
  const r=i%2?.105:.271,a=i*PI/5
  return [r*sin(a),r*cos(a),0]
 }
 for(const side of [-1,1])for(let i=0;i<10;i++){
  p.push(0,0,side*.125,...vertex(i),...vertex(i+1))
  colors.push(1,1,.85)
  ink.setHex(i%2?0xffb034:0xffef96)
  colors.push(ink.r,ink.g,ink.b,ink.r,ink.g,ink.b)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
}

function glitter(root){
 const mesh=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial(),64)
 const pose=new T.Object3D(),ink=new T.Color()
 mesh.frustumCulled=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 for(let i=0;i<mesh.count;i++)mesh.setColorAt(i,ink.setHex([gold,cream,cream,blue][i%4]))
 root.add(mesh)
 return (n,place)=>{
  for(let i=0;i<n;i++){
   const size=place(pose.position,i)
   pose.scale.set(.61*size,1.56*size,.61*size)
   pose.updateMatrix()
   mesh.setMatrixAt(i,pose.matrix)
  }
  mesh.count=n
  mesh.instanceMatrix.needsUpdate=true
 }
}

export function guidingStar(out,hall,g){
 const plot=g.story,s=plot.s,map=lightMap()
 const room=group(hall),garden=group(out,fallingStar.x,0,fallingStar.z)
 room.visible=garden.visible=false
 const jewel=ring(),caught=jewel.clone(),ember=star(),comet=ember.clone()
 const glint=glow(jewel,map,blue,.61),fire=glow(ember,map,blue,1.65)
 const light=glow(comet,map,gold,2.1),dust=glitter(room),tail=glitter(garden)
 room.add(jewel,ember)
 garden.add(comet,caught)
 garden.rotation.y=Math.atan2(.58,-1.98)
 return {
  inside(t){
   const reading=plot.scene==='ring',promise=plot.scene==='promise'
   const desk=reading||s.homecoming===0,returning=promise&&plot.pageNo===2
   const guiding=s.homecoming===1&&!reading&&g.zone==='hall'&&!g.trans
   const age=plot.sceneAge
   room.visible=s.step===7&&(desk||guiding||s.homecoming===2||promise)&&g.modal!=='fire'
   if(!room.visible)return
   jewel.visible=desk
   ember.visible=!desk&&!returning&&!guiding
   if(guiding){
    // Follow the blue sector as the enamel disk turns on the wall.
    const angle=dialOrder.indexOf(g.dest)*PI/2
    dust(32,(p,i)=>{
     const u=(t*.39+i/32)%1,r=sin(PI*u)
     p.set(-3.5+u*(.96-.22*cos(angle))+.31*r,
           1.52+u*(.06+.22*sin(angle))+.34*r+.051*r*sin(i*2.4+t*3),
           2.95+2.86*u)
     return .018*r*(.7+.3*cos(i*5+t*4))
    })
    return
   }
   if(returning){
    // Two spirals of starlight rise around the coat, then drift apart.
    dust(age<2.4?64:0,(p,i)=>{
     const u=ease((age-(i%9)*.056)/1.9)
     const a=i*2.4+age*2.9,r=.43+.12*sin(i)+.25*u*u
     p.set(howl.x+r*sin(a),.16+(i%16)*.07+1.34*u,howl.z+r*cos(a))
     // Keep the foreground sparks clear of his face as the camera arrives.
     const clear=p.z>howl.z?ease((Math.abs(p.x-howl.x)-.18)/.18):1
     return (.012+.009*(i%3))*sin(PI*u)*clear
    })
    return
   }
   if(desk){
    const lift=reading?(plot.pageNo>1?1:ease(age/.89)):0
    jewel.position.set(-3.5,1.52+.17*lift+.024*sin(t*2.3),2.95)
    jewel.rotation.set(-.24,1.04+.23*sin(t*1.59),-.29+.12*cos(t*1.17),'YXZ')
    glint.material.opacity=.49+.26*sin(t*3.2)
   }else{
    ember.position.set(1.52+.035*sin(t*2.4),1.29+.047*cos(t*2.7),-2.4)
    ember.rotation.set(0,.45*sin(t),.22*cos(2*t))
    ember.scale.setScalar(.39+.026*sin(t*4))
    fire.material.opacity=.8+.16*cos(t*4)
   }
   const center=desk?jewel.position:ember.position
   dust(16,(p,i)=>{
    const k=(i*.618+t*.49)%1,a=i*2.4+t,r=(desk?.23:.12)+.076*k
    p.set(center.x+r*sin(a),center.y-.32+.57*k,center.z+r*cos(a))
    return .013*sin(PI*k)
   })
  },
  outside(t){
   const taking=plot.scene==='star'
   garden.visible=g.region===1&&s.step===7&&(s.homecoming===1||taking)
   if(!garden.visible)return
   garden.position.y=hgt(fallingStar.x,fallingStar.z)
   const age=taking?(plot.pageNo===1?plot.sceneAge:3):0
   const lift=ease(age/.89),fall=ease((age-.67)/.99)
   caught.visible=taking
   caught.scale.setScalar(1.36*lift)
   caught.position.set(0,1.07+.48*lift,0)
   caught.rotation.set(-.08,.13*cos(t),-.25+.07*sin(2*t))
   const k=1-fall
   comet.position.set(.11*sin(t*1.82)*k,1.55+k*(.23*lift+.07*sin(t*2.67)),.042)
   comet.rotation.set(0,.33*cos(t*2.1),.17*sin(t*2.59)+fall*PI*.8)
   comet.scale.setScalar(.13+k*(.87+.06*sin(t*3.5)))
   light.material.opacity=.71+.18*sin(t*4)
   tail(64,(p,i)=>{
    const f=(t*.83+i*.618)%1,a=i*2.4+t
    p.copy(comet.position)
    if(i<40){
     const r=(.1+.17*f)*k
     p.x+=f*k*(.71+.13*cos(f*4+t*2))+r*sin(a)
     p.y+=1.31*f*k
     p.z+=r*cos(a)
     return .042*k*sin(PI*f)
    }
    const r=.28+.23*f+.19*sin(PI*fall)
    p.x+=r*sin(a);p.y+=.99*(f-.59);p.z+=r*cos(a)
    return .024*sin(PI*f)
   })
  }
 }
}
