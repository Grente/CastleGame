import * as T from 'three'
import {signal} from '../audio/music.js'
import {regions,dialOrder} from '../world/regions.js'

const TAU=2*Math.PI
const el=id=>document.getElementById(id)
// The wall fixture, the contextual button and the interactive dial share
// one painted enamel face. Only the enamel turns under the fixed pointer.
function enamel(){
 const cv=document.createElement('canvas');cv.width=cv.height=768
 const c=cv.getContext('2d');c.scale(1.5,1.5);c.translate(256,256)
 const circle=(r,fill,line='#241d20',width=3)=>{
  c.beginPath();c.arc(0,0,r,0,TAU);c.fillStyle=fill;c.fill()
  c.strokeStyle=line;c.lineWidth=width;c.stroke()
 }
 const metal=c.createLinearGradient(-148,-226,162,245)
 ;['#8a4c22','#ffd791','#7a4227','#ffcb73','#a76a33'].forEach((t,i)=>metal.addColorStop(i/4,t))
 circle(254,metal);circle(245,'#251e22','#673f23')
 const palette=[['#639e29','#85c83d','#38641e','#caff74'],['#225894','#3486bd','#133269','#9dddfc'],['#af1e30','#f64141','#7d1824','#ffa294'],['#12131c','#272431','#0e0c15','#807d8b']]
 for(const i of dialOrder){
  const [low,main,shade,glint]=palette[i]
  const grad=c.createRadialGradient(-20,10,8,0,0,238)
  grad.addColorStop(0,low);grad.addColorStop(.47,main);grad.addColorStop(.91,main);grad.addColorStop(1,shade)
  c.beginPath();c.moveTo(0,0);c.arc(0,0,239,-TAU*3/8,-TAU/8);c.closePath()
  c.fillStyle=grad;c.fill();c.strokeStyle='#171521';c.lineWidth=3.5;c.stroke()
  c.fillStyle=glint;c.globalAlpha=.61
  const gloss=new Path2D('M-1 -23 C-2 -50 -1 -58 -6 -75 S-9 -100 -8 -123 S-17 -169 -15 -188 Q-12 -227 0 -227 Q12 -223 14 -202 C21 -174 9 -129 10 -109 C12 -83 5 -66 1 -23Z')
  c.fill(gloss);c.globalAlpha=.84
  c.strokeStyle=glint;c.lineWidth=6;c.lineCap='round'
  for(const [a,b] of [[-2.12,-1.77],[-1.72,-1.66]]){c.beginPath();c.arc(0,0,219,a,b);c.stroke()}
  c.globalAlpha=.34;c.strokeStyle='#190e1a';c.lineWidth=4;c.beginPath();c.arc(0,0,222,-1.34,-1.04);c.stroke()
  c.globalAlpha=1;c.rotate(TAU/4)
 }
 circle(27,'#45251a')
 const pin=c.createRadialGradient(-8,-10,1,1,2,25)
 pin.addColorStop(0,'#ffe1a1');pin.addColorStop(.45,'#de9551');pin.addColorStop(1,'#733516')
 circle(24,pin,'#261819')
 return cv
}
export function doorDial(root){
 const plate=enamel(),texture=new T.CanvasTexture(plate)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 const pivot=new T.Group()
 pivot.position.set(-2.54,1.58,5.87);pivot.rotation.y=Math.PI;root.add(pivot)
 const brass=new T.MeshStandardMaterial({color:0xd58a44,metalness:.54,roughness:.32,emissive:0x492710})
 const iron=new T.MeshStandardMaterial({color:0x211821,roughness:.54})
 function mesh(geometry,material,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material);pivot.add(m);m.position.set(x,y,z);return m
 }
 mesh(new T.CylinderGeometry(.394,.413,.14,56).rotateX(Math.PI/2),iron,0,0,-.072)
 mesh(new T.TorusGeometry(.376,.019,10,56),brass)
 const disk=mesh(new T.CircleGeometry(.37,64),new T.MeshBasicMaterial({map:texture}),0,0,.014)
 const stem=new T.CatmullRomCurve3([[0,.36,-.111],[0,.46,-.091],[0,.466,.062],[0,.323,.064]].map(p=>new T.Vector3(...p)))
 mesh(new T.TubeGeometry(stem,24,.016,9),iron)
 mesh(new T.ConeGeometry(.044,.123,10).rotateZ(Math.PI),brass,0,.315,.066)
 mesh(new T.SphereGeometry(.034,12,10),iron,0,.377,.062)
 const ray=new T.Raycaster()
 const dir=new T.Vector2(),src=plate.toDataURL()
 el('smallWheel').src=src
 el('dialFace').src=src
 let slot=0
 const buttons=[...document.querySelectorAll('#sectors button')]
 let plot
 function select(i){
  const d=regions[i],idx=dialOrder.indexOf(i)
  slot+=((idx-slot%4+9)%4)-1
  el('sectors').style.transform=el('smallWheel').style.transform='rotate('+(-90*slot)+'deg)'
  disk.rotation.z=slot*TAU/4
  el('dialName').textContent=d.name
  el('dialName').style.setProperty('--tint',d.color)
  el('dialName').dataset.color=d.tint
  el('dialDesc').textContent=plot?.dialText(i)||d.caption
  for(let b of buttons)b.setAttribute('aria-pressed',String(+b.dataset.place===i))
  el('landing').textContent=d.name
 }
 const hit=(x,y,cam)=>{
  dir.set(x/innerWidth*2-1,1-2*y/innerHeight)
  ray.setFromCamera(dir,cam)
  return ray.intersectObject(disk,false).length>0
 }
 return {hit,select,init(g,command){
  plot=g.story
  const choose=i=>{
   if(g.dest!==i)signal('colour',i)
   g.dest=i;select(i)
  }
  const step=d=>choose(dialOrder[(dialOrder.indexOf(g.dest)+d+4)%4])
  el('dialLeft').onclick=()=>step(-1)
  el('dialRight').onclick=()=>step(1)
  for(const b of buttons)b.onclick=()=>choose(Number(b.dataset.place))
  el('dialDoor').onclick=()=>command('e')
  el('dialTrigger').onclick=()=>command('f')
  el('dialClose').onclick=()=>command('escape')
  el('dial').onclick=e=>{if(e.target===el('dial'))command('escape')}
  select(g.dest)
  return step
 }}
}
