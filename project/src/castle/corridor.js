import * as T from 'three'
import {gallery} from './interior.js'

const {PI,sin,cos}=Math, tau=2*PI
const v=(...p)=>new T.Vector3(...p)
const gold=0xf4be62, brass=0xbc7736, amber=0xffdf8b, dark=0x452427, walnut=0x713828,
 oak=0xa85834, teal=0x276970, blue=0x324e77, red=0x98363c, ivory=0xffe4ac

function texture(w,h,paint){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h;paint(canvas.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

// Woven compass roses run from the stair door to the two cabins.
function runner(c,w,h){
 const flax='#fac47d',blue='#254953',red='#9f3641',white='#ffe39c'
 function diamond(x,y,a,b,color){
  c.fillStyle=color;c.beginPath()
  c.moveTo(x-a,y);c.lineTo(x,y-b);c.lineTo(x+a,y);c.lineTo(x,y+b);c.fill()
 }
 for(const [inset,color] of [[0,blue],[6,flax],[10,red],[16,blue],[43,flax],[49,red],[60,'#df7855'],[64,red]]){
  c.fillStyle=color;c.fillRect(inset,inset,w-2*inset,h-2*inset)
 }
 for(const side of [29,w-29])for(let i=30;i<h;i+=36){
  diamond(side,i,11,16,flax);diamond(side,i,5,9,red)
 }
 for(const end of [29,h-29])for(let i=64;i<w-32;i+=32)diamond(i,end,13,8,white)
 for(let y=176;y<h;y+=224){
  diamond(160,y,96,110,flax);diamond(160,y,91,105,blue)
  diamond(160,y,74,87,'#bb6045');diamond(160,y,71,83,blue)
  c.save();c.translate(160,y)
  for(let i=0;i<8;i++){
   c.rotate(PI/4)
   diamond(0,i%2?34:22,10,i%2?30:17,i%2?white:flax)
  }
  c.restore()
  diamond(160,y,21,21,red);diamond(160,y,11,11,white)
  for(const x of [86,234])for(const offset of [-79,79]){
   diamond(x,y+offset,16,29,flax);diamond(x,y+offset,10,18,blue)
  }
 }
 c.fillStyle='#2d102521'
 for(let i=0;i<h;i+=3)c.fillRect(0,i,w,1)
}

// Positions are authored in a window bay or a door's local frame. Batch
// static details by material and geometry. Only the hinge groups move.
function fixtures(root){
 const batches=new Map(),local=new T.Matrix4(),up=v(0,1,0)
 function frame(x=0,z=0,angle=0,width=1){
  local.makeRotationY(angle).setPosition(x,0,z)
  if(width!==1)local.scale(v(width,1,1))
 }
 function put(geo,mat,color,p,scale=[1,1,1],rot=[]){
  const k=geo.id+'-'+mat.id
  if(!batches.has(k))batches.set(k,{geo,mat,items:[]})
  const q=rot.isQuaternion?rot:new T.Quaternion().setFromEuler(new T.Euler(...rot))
  const matrix=new T.Matrix4().compose(v(...p),q,v(...scale)).premultiply(local)
  batches.get(k).items.push([matrix,new T.Color(color)])
 }
 function finish(){
  for(const {geo,mat,items} of batches.values()){
   const mesh=new T.InstancedMesh(geo,mat,items.length)
   items.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,col)})
   mesh.castShadow=mesh.receiveShadow=!!mat.isMeshPhongMaterial
   root.add(mesh)
  }
  batches.clear()
 }
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,10,7),cylinder=new T.CylinderGeometry(1,1,1,10)
 function rod(mat,color,p1,p2,r){
  const a=v(...p1),b=v(...p2),dir=b.clone().sub(a)
  put(cylinder,mat,color,a.lerp(b,.5).toArray(),[r,dir.length(),r],new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
 }
 return {frame,put,finish,rod,
  box:(m,c,x,y,z,w,h,d,rot)=>put(cube,m,c,[x,y,z],[w,h,d],rot),
  orb:(m,c,x,y,z,w,h=w,d=w,rot)=>put(ball,m,c,[x,y,z],[w,h,d],rot)}
}

export function corridor(root,panes){
 let seed=8863
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=colors=>colors[Math.floor(rnd()*colors.length)]
 const phong=opts=>new T.MeshPhongMaterial({shininess:8,specular:0x282020,...opts})
 const wood=phong({map:texture(256,256,c=>{
  c.fillStyle='#fff3df';c.fillRect(0,0,256,256)
  for(let i=0;i<440;i++){
   const y=rnd()*256,f=rnd()*tau
   c.strokeStyle=pick(['#6d32252a','#854a282c','#fff6db85'])
   c.lineWidth=.3+2*rnd();c.beginPath()
   for(let a=0;a<=256;a+=8)c.lineTo(a,y+sin(a*.025+f)*2.3+sin(a*.074+f)*.65)
   c.stroke()
  }
 })})
 const paper=phong({map:texture(256,256,c=>{
  c.fillStyle='#ffe3ae';c.fillRect(0,0,256,256)
  for(let x=-32;x<=288;x+=32)for(let y=-32;y<=288;y+=64){
   c.save();c.translate(x,y+(x%64?32:0));c.rotate(PI/4)
   c.strokeStyle='#981e1b31';c.lineWidth=1.4;c.strokeRect(-22,-22,44,44)
   c.fillStyle='#a7402638'
   for(let i=0;i<4;i++){
    c.rotate(PI/2);c.beginPath();c.ellipse(0,6,3,6,0,0,tau);c.fill()
   }
   c.restore()
  }
 })})
 const iron=phong({shininess:33,specular:0x976749}),mat=phong(),silk=phong({side:T.DoubleSide})
 const light=new T.MeshBasicMaterial(),white=0xffffff
 const haloMap=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [x,col] of [[0,'#fff'],[.35,'#ffffff94'],[1,'#ffffff00']])g.addColorStop(x,col)
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:.77,map:haloMap})
 const glow=new T.SpriteMaterial({color:0xff862b,map:haloMap,transparent:true,opacity:.48,depthWrite:false,blending:T.AdditiveBlending})
 const {frame,put,finish,rod,box,orb}=fixtures(root)
 const sheet=new T.PlaneGeometry(),loop=new T.TorusGeometry(1,.056,6,40)
 const contact=(x,y,z,w,d)=>put(sheet,shade,0x311321,[x,y,z],[w,d,1],[-PI/2])

 // Staggered boards, a high timber vault and chamfered ribs.
 box(wood,dark,0,-.12,0,5.6,.16,8.1)
 for(let i=0;i<23;i++){
  const z=(i-11)*.344,join=(i%3-1)*1.42+rnd()*.51-.25
  for(const [a,b] of [[-2.78,join],[join,2.78]])box(wood,pick([0xab6246,0xa25a3d,0xb36946,0x955039]),(a+b)/2,-.033,z,b-a-.005,.064,.339)
 }
 box(wood,dark,0,3.74,0,5.8,.16,8.1)
 for(let j=-8;j<=8;j++)box(wood,j%2?0x894631:0x74382c,j*.324,3.635,0,.318,.07,8)
 for(const s of [-1,1]){
  box(paper,white,0,1.82,s*4.018,5.54,3.7,.18)
  box(wood,walnut,0,.368,s*3.912,5.5,.736,.025)
  box(wood,oak,0,.747,s*3.907,5.5,.087,.036)
  box(wood,dark,0,.093,s*3.907,5.5,.186,.039)
  // Stop the panelling at the jambs of the side door.
  for(const [a,b] of s<0?[[-3.96,-.853],[.853,3.96]]:[[-3.96,3.96]]){
   const z=(a+b)/2
   box(wood,dark,s*2.65,.403,z,.12,.806,b-a)
   box(wood,oak,s*2.594,.79,z,.21,.094,b-a)
   box(wood,brass,s*2.53,.704,z,.03,.025,b-a)
   box(wood,walnut,s*2.552,.104,z,.154,.201,b-a)
  }
  for(let i=-9;i<=9;i++){
   if(s<0&&Math.abs(i)<=2)continue
   box(wood,walnut,s*2.57,.429,i*.407,.072,.481,.39)
   box(wood,oak,s*2.526,.427,i*.407,.028,.4,.309)
  }
  box(wood,walnut,s*2.54,3.384,0,.32,.306,7.92)
  box(wood,oak,s*2.542,3.225,0,.36,.074,7.96)
  for(const r of [.054,.09]){
   const y=3.19+r,x=s*(1.18+r*5.6)
   rod(iron,brass,[x,y,-3.85],[x,y,3.85],r)
   for(const z of [-3.66,-1.195,1.195,3.66]){
    rod(iron,gold,[x,y,z-.034],[x,y,z+.034],r+.021)
    rod(iron,brass,[x,y+r,z],[x,3.395,z],.023)
   }
  }
 }
 for(const z of [-3.66,-1.195,1.195,3.66]){
  box(wood,dark,0,3.492,z,5.32,.222,.232)
  box(wood,oak,0,3.366,z,5.32,.042,.249)
  for(const s of [-1,1]){
   box(wood,walnut,2.558*s,1.711,z,.246,3.422,.266)
   box(wood,dark,2.417*s,1.72,z,.058,3.44,.162)
   // Leave the corner above the reading seat clear of the curtain rod.
   if(s>0||z>-3.66)box(wood,walnut,2.124*s,3.023,z,1.23,.166,.193,[0,0,-s*.79])
   for(const y of [.23,.78,2.56,3.174]){
    box(wood,oak,2.529*s,y,z,.326,.146,.317)
    box(iron,brass,2.53*s,y,z,.342,.038,.332)
   }
  }
 }
 put(sheet,phong({map:texture(320,1248,runner)}),white,[0,.012,0],[1.59,6.18,1],[-PI/2])
 for(let j=-22;j<=22;j++)for(const s of [-1,1])box(mat,ivory,.035*j,.007,s*3.132,.022,.01,.094+.012*sin(j))

 // Sunlight actually enters from the left. The plaster has open arches,
 // so the fanlights and mullions cast the same pattern onto the floor.
 const arch=new T.Shape()
 arch.moveTo(-1.24,2.28);arch.lineTo(-.77,2.28)
 arch.absarc(0,2.28,.77,PI,0,true)
 arch.lineTo(1.24,2.28);arch.lineTo(1.24,3.62);arch.lineTo(-1.24,3.62);arch.closePath()
 const spandrel=new T.ShapeGeometry(arch,18)
 const hoop=new T.TorusGeometry(.79,.063,7,36,PI),fan=new T.TorusGeometry(.31,.024,6,24,PI)
 const halfDisc=new T.CircleGeometry(.775,36,0,PI)
 // A cinched drape with actual folds and an embroidered lower edge.
 function curtain(side){
  const geo=new T.PlaneGeometry(1,1,20,24),pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
   const u=geo.attributes.uv.getX(i),t=geo.attributes.uv.getY(i)
   const gather=Math.min(1,Math.abs(t-.33)*2.3)
   const width=.132+.216*gather**1.65
   const x=.842+(u-.5)*width-.112*t**4
   const y=.842+t*2.29+.046*sin(3*PI*u)*(1-t)**5
   pos.setXYZ(i,side*x,y,.195+.066*gather+.042*sin(6*PI*u+.78*t))
  }
  geo.computeVertexNormals()
  return geo
 }
 const drapes=[curtain(-1),curtain(1)]
 const velvet=phong({side:T.DoubleSide,map:texture(96,256,c=>{
  c.fillStyle='#fff2ec';c.fillRect(0,0,96,256)
  c.fillStyle='#df9a65'
  for(const x of [5,10,85,90])c.fillRect(x,0,2,256)
  for(const y of [7,232,239])c.fillRect(0,y,96,3)
 })})
 for(const s of [-1,1]){
  frame(s*2.7,0,-s*PI/2)
  for(const end of [-1,1])box(paper,white,end*3.76,2.2,-.075,.48,2.9,.15)
  box(paper,white,0,1.78,-.075,2.39,3.56,.15)
 }
 // The end bay is narrower and sits just left of the round window.
 const bays=gallery.windows.flatMap(z=>[[-2.7,z,PI/2],[2.7,z,-PI/2]])
 bays.push([gallery.seatX,-3.904,0,.88])
 for(const [x,z,angle,width] of bays){
  frame(x,z,angle,width)
  if(angle)put(spandrel,paper,white,[0,0,0])
  put(halfDisc,panes,white,[0,2.28,.006])
  put(sheet,panes,white,[0,1.537,.006],[1.55,1.486,1])
  put(hoop,wood,walnut,[0,2.28,.038])
  put(fan,iron,brass,[0,2.28,.058])
  for(let i=1;i<6;i++){
   const a=i*PI/6
   const ray=r=>[cos(a)*r,2.28+sin(a)*r,.051]
   rod(iron,brass,ray(.301),ray(.753),.017)
   orb(iron,gold,...ray(.31),.033)
  }
  box(wood,oak,0,.864,.096,1.94,.103,.467)
  box(iron,brass,0,.884,.327,1.92,.021,.023)
  for(const y of [1.52,2.28])box(wood,walnut,0,y,.05,1.568,y>2?.072:.036,.085)
  box(wood,walnut,0,1.59,.055,.061,1.423,.092)
  box(iron,brass,0,1.59,.105,.018,1.423,.013)
  orb(iron,brass,0,1.52,.139,.042)
  rod(iron,brass,[-.995,3.14,.214],[.995,3.14,.214],.025)
  for(const a of [-1,1]){
   if(angle)box(paper,white,1.002*a,1.532,-.075,.464,1.496,.15)
   box(wood,walnut,.79*a,1.588,.034,.117,1.492,.162)
   put(drapes[(1+a)/2],velvet,0x963947,[0,0,0])
   orb(iron,gold,.986*a,3.14,.214,.061)
   box(iron,gold,.838*a,1.59,.251,.182,.081,.057)
   rod(iron,gold,[.818*a,1.6,.28],[.777*a,1.427,.261],.012)
   orb(iron,gold,.777*a,1.397,.261,.033,.067,.031)
  }
 }
 frame()
 put(new T.CircleGeometry(.377,44),panes,white,[0,2.04,-3.892])
 for(const [r,col] of [[.42,walnut],[.389,gold],[.328,brass]]){
  put(loop,iron,col,[0,2.04,-3.84],[r,r,r])
 }
 for(let i=0;i<8;i++){
  const a=i*PI/4
  const ray=r=>[cos(a)*r,2.04+sin(a)*r,-3.833]
  rod(iron,brass,ray(.327),ray(.39),.01)
  orb(iron,gold,...ray(.384),.022)
 }
 // All three doors share a stepped lintel. Each leaf has its own emblem.
 const hinges={}
 const brassDisc=new T.CircleGeometry(1,48)
 const moonShape=new T.Shape()
 moonShape.absarc(0,0,.287,PI*.32,PI*1.68,false)
 moonShape.bezierCurveTo(-.201,-.205,-.201,.205,cos(PI*.32)*.287,sin(PI*.32)*.287)
 const crescent=new T.ShapeGeometry(moonShape)
 const star=new T.Shape()
 for(let i=0;i<16;i++){
  const a=i*PI/8,r=i%2?.109:i%4?.22:.309
  if(i)star.lineTo(r*cos(a),r*sin(a));else star.moveTo(r,0)
 }
 star.closePath()
 for(const [id,{x,z,yaw}] of Object.entries(gallery.doors)){
  const stairs=id==='down',cab=id==='bridge',paint=stairs?0x28605b:cab?teal:blue,ink=stairs?0x154143:cab?0x173b3f:0x1f2c47
  frame(x,z,yaw)
  box(wood,dark,0,1.2,-.098,1.578,2.37,.036)
  for(const s of [-1,1]){
   box(wood,walnut,.778*s,1.24,.011,.21,2.48,.263)
   box(wood,paint,.777*s,1.234,.145,.145,2.34,.06)
   for(const dx of [-1,1])box(iron,brass,(.779+.071*dx)*s,1.23,.177,.022,2.31,.021)
   for(const y of [.177,2.254]){
    box(wood,oak,.807*s,y,.039,.261,.26,.324)
    box(iron,brass,.807*s,y,.174,.267,.071,.081)
    orb(iron,gold,.807*s,y,.222,.026)
   }
   for(const y of [.55,1,1.45,1.9])orb(iron,gold,.777*s,y,.184,.019)
  }
  box(wood,walnut,0,2.439,0,1.79,.179,.33)
  box(wood,oak,0,2.551,.028,1.91,.071,.373)
  box(iron,brass,0,2.503,.035,1.824,.025,.347)
  for(const s of [-1,1])orb(iron,gold,.8*s,2.421,.171,.033)
  box(iron,brass,0,2.471,.185,.163,.163,.056,[0,0,PI/4])
  box(iron,paint,0,2.471,.219,.102,.102,.018,[0,0,PI/4])
  box(iron,brass,0,.024,.021,1.347,.044,.342)
  const hinge=hinges[id]=new T.Group()
  // Swing around the outer edge of the moulding so the panel clears both jambs.
  hinge.position.set(-.665,0,.11).applyAxisAngle(v(0,1,0),yaw).add(v(x,0,z))
  hinge.rotation.y=yaw
  root.add(hinge)
  const leaf=fixtures(hinge)
  leaf.frame(.665,-.11)
  leaf.box(wood,ink,0,1.201,-.039,1.307,2.282,.066)
  for(let j=-3;j<=3;j++)leaf.box(wood,paint,j*.187,1.2,.01,.181,2.279,.046)
  for(const a of [-1,1]){
   leaf.box(wood,ink,.6*a,1.197,.057,.124,2.287,.058)
   leaf.box(iron,brass,.536*a,1.208,.084,.019,2.158,.018)
  }
  for(const y of [.15,.767,2.235]){
   leaf.box(wood,ink,0,y,.059,1.311,.113,.073)
   leaf.box(iron,brass,0,y,.099,1.27,.023,.013)
   rod(iron,brass,[-.665,y-.066,.11],[-.665,y+.066,.11],.034)
  }
  leaf.box(wood,ink,0,.46,.052,.957,.412,.048)
  leaf.box(wood,paint,0,.46,.083,.872,.33,.035)
  const rim=stairs?.36:.433
  leaf.put(brassDisc,stairs?light:mat,stairs?0xffb550:ink,[0,1.577,.039],[rim,rim,1])
  leaf.put(loop,iron,brass,[0,1.577,.065],[rim,rim,rim])
  if(stairs){
   leaf.put(new T.ShapeGeometry(star),light,0xfff2ad,[0,1.577,.055])
   const p=star.getPoints().map(a=>[a.x,1.577+a.y,.064])
   for(let i=1;i<p.length;i++)leaf.rod(iron,walnut,p[i-1],p[i],.012)
  }else if(cab){
   leaf.put(loop,iron,gold,[0,1.577,.098],[.29,.29,.52])
   for(let i=0;i<8;i++){
    const a=i*PI/4,ray=r=>[cos(a)*r,1.577+sin(a)*r,.098]
    leaf.rod(iron,gold,ray(.043),ray(.374),.022)
    leaf.orb(iron,gold,...ray(.371),.035)
   }
   leaf.orb(iron,gold,0,1.577,.099,.101,.101,.058)
   leaf.orb(iron,0x4acaca,0,1.577,.15,.064,.064,.038)
  }else{
   leaf.put(crescent,light,amber,[-.026,1.57,.064])
   for(const [u,y,r] of [[.135,1.62,.07],[.025,1.48,.031],[.237,1.49,.024],[-.08,1.91,.019]]){
    leaf.orb(light,ivory,u,y,.067,r*.24,r,.012)
    leaf.orb(light,ivory,u,y,.068,r*.8,r*.24,.012)
   }
  }
  leaf.box(iron,brass,.428,1,.076,.112,.237,.061)
  leaf.rod(iron,gold,[.43,1,.087],[.43,1,.192],.036)
  leaf.orb(iron,gold,.43,1,.188,.068)
  leaf.finish()
 }

 // The reading seat nestles under the narrow end window.
 frame(gallery.seatX,-3.87,0,.94)
 box(wood,walnut,0,.264,.354,1.825,.443,.575)
 box(wood,oak,0,.48,.365,1.923,.08,.628)
 const pillow=new T.SphereGeometry(1,20,14)
 const pos=pillow.attributes.position
 const round=t=>Math.sign(t)*Math.abs(t)**.58
 for(let i=0;i<pos.count;i++){
  const x=round(pos.getX(i)),y=round(pos.getY(i)),z=pos.getZ(i)
  pos.setXYZ(i,x*(1+.13*y*y),y*(1+.13*x*x),z*(1-.36*Math.exp(-8*(x*x+y*y))))
 }
 pillow.computeVertexNormals()
 for(const x of [-.456,.456]){
  box(wood,oak,x,.257,.647,.828,.321,.038)
  orb(iron,gold,x,.253,.697,.043)
  orb(silk,teal,x,.546,.384,.466,.114,.32)
  const tilt=x<0?.18:-.16
  put(pillow,silk,x<0?0xbd5345:0xe8a24e,[x*1.23,.806,.433],[.204,.158,.109],[-.28,0,tilt])
  orb(silk,ivory,x*1.23,.826,.504,.026,.026,.013)
 }
 contact(0,.007,.475,2.69,.924)
 frame(2.67,0,-PI/2)
 box(wood,dark,0,1.404,.184,1.876,2.676,.143)
 for(const s of [-1,1]){
  box(wood,walnut,s*.934,1.376,.395,.152,2.714,.471)
  box(wood,oak,s*.934,1.375,.628,.116,2.65,.061)
  box(iron,brass,s*.934,1.375,.659,.026,2.65,.017)
  box(wood,walnut,s*.426,.362,.406,.824,.578,.437)
  box(wood,oak,s*.426,.356,.633,.707,.448,.032)
  orb(iron,gold,s*.271,.372,.681,.047)
 }
 box(wood,oak,0,2.75,.401,2.12,.113,.578)
 for(let j=0;j<5;j++){
  const y=.704+j*.494
  box(wood,walnut,0,y,.382,1.825,.07,.511)
  box(wood,oak,0,y,.638,1.803,.033,.017)
  if(j===4)break
  const globe=j===2
  for(let x=-.835;x<(globe?-.29:.718);){
   const w=.075+rnd()*.069,h=.252+rnd()*.157
   const col=pick([teal,blue,red,0x5e8159,0xb27852,0xc59442,0x7e4555]),z=.558+rnd()*.046
   box(mat,col,x+w/2,y+.035+h/2,z-.146,w,h,.292)
   for(const dy of [.072,.107,h-.013])box(iron,brass,x+w/2,y+dy,z+.002,w,.012,.006)
   x+=w+.011
  }
  if(globe){
   // A miniature brass armillary and a stack of folios on the middle shelf.
   rod(iron,brass,[.128,y+.042,.46],[.128,y+.081,.46],.129)
   rod(iron,gold,[.128,y+.073,.46],[.128,y+.213,.46],.018)
   orb(iron,0x4fb4b2,.128,y+.26,.46,.094)
   for(let k=0;k<4;k++)put(loop,iron,gold,[.128,y+.26,.46],[.174,.174,.174],[k*.65,k*.74,.28])
   for(let i=0;i<4;i++){
    const top=y+.041+i*.078,x=.571+.014*sin(i*3.8),cover=[red,blue,teal,walnut][i]
    box(mat,ivory,x,top+.035,.414,.419,.057,.268)
    for(const dy of [.003,.068])box(mat,cover,x,top+dy,.414,.442,.013,.285)
    box(mat,cover,x-.212,top+.035,.414,.029,.07,.27)
   }
  }
 }
 contact(0,.008,.507,2.58,.84)
 // Small things left on the sills. The tall centre vase sits between
 // the door swings, below a round window looking toward the horizon.
 const jar=new T.LatheGeometry([[0,0],[.62,0],[1,.38],[.97,.62],[.45,.86],[.53,.97],[.47,1],[0,1]].map(a=>new T.Vector2(...a)),14)
 function bouquet(x,y,z,size,num){
  put(jar,iron,pick([teal,0x3c7386,0xb46738]),[x,y,z],[.135*size,.297*size,.135*size])
  put(loop,iron,gold,[x,y+.279*size,z],[.071*size,.071*size,.071*size],[PI/2,0,0])
  for(let i=0;i<num;i++){
   const a=i*2.4,dx=.211*cos(a)*rnd()*size,dz=.111*sin(a)*size
   const top=y+(.432+.246*rnd())*size
   rod(mat,0x68824b,[x,y+.28*size,z],[x+dx,top,z+dz],.008*size)
   orb(mat,pick([0x73964a,0x457251]),x+dx*.76,y*.41+top*.59,z+dz*.67,.04*size,.102*size,.023*size,[a*.3,0,-1.02*cos(a)])
   const petal=pick([0xffae3a,0xff7354,0xffedaa,0xed8599])
   for(let j=0;j<5;j++){
    const t=j*tau/5
    orb(mat,petal,x+dx+.035*size*cos(t),top+.035*size*sin(t),z+dz,.032*size,.033*size,.025*size)
   }
   orb(mat,0xffbc3a,x+dx,top,z+dz+.028*size,.029*size)
  }
 }
 frame(0,-3.88)
 box(wood,oak,0,.84,.238,.799,.087,.528)
 box(wood,walnut,0,.73,.253,.701,.164,.406)
 for(const x of [-.28,.28])for(const z of [.118,.391]){
  rod(wood,walnut,[x,0,z],[x,.67,z],.054)
  for(const y of [.094,.603])orb(iron,brass,x,y,z,.071,.045,.071)
 }
 orb(iron,gold,0,.73,.483,.041)
 contact(0,.007,.3,1.26,.703)
 bouquet(0,.884,.271,1.065,14)
 for(const s of [-1,1]){
  for(const z of [-2.39,2.39]){
   frame(s*2.7,z,-s*PI/2)
   bouquet(s*.462,.916,.152,.725,7)
   for(let i=0;i<3;i++){
    const h=.15+rnd()*.159
    put(jar,iron,pick([blue,red,teal,brass]),[-s*(.223+i*.161),.916,.161],[.07,h,.068])
   }
  }
  // Copper service lines and pressure gauges on the stair wall.
  frame(s*1.73,3.9,PI)
  for(const x of [-.38,.3]){
   rod(iron,brass,[x,0,.154],[x,3.509,.154],.062)
   for(const y of [.31,1.08,1.98,2.76])rod(iron,walnut,[x,y,.154],[x,y+.106,.154],.09)
  }
  rod(iron,brass,[-.38,1.77,.154],[.3,1.77,.154],.052)
  for(const r of [.241,.217])put(loop,iron,brass,[0,1.77,.241],[r,r,r])
  put(brassDisc,mat,ivory,[0,1.77,.24],[.218,.218,1])
  for(let i=-5;i<=5;i++){
   const a=i*.432,ray=r=>[r*sin(a),1.77+r*cos(a),.244]
   rod(mat,dark,ray(.152),ray(.189),.009)
  }
  rod(mat,red,[0,1.77,.248],[s*.087,1.893,.248],.014)
  orb(iron,walnut,0,1.77,.25,.032)
 }
 frame()
 // Hanging faceted lanterns, warm pools of light, and drifting dust.
 const bulb=new T.LatheGeometry([[0,-.226],[.136,-.16],[.195,.046],[.152,.154],[0,.183]].map(p=>new T.Vector2(...p)),8)
 function lamp(x,y,z){
  const mount=x===0?3.602:x<0?2.972:3.107
  if(x>0)box(wood,walnut,x,mount+.042,z-.253,.108,.091,.603)
  rod(iron,brass,[x,y+.14,z],[x,mount,z],.016)
  rod(iron,brass,[x,mount-.039,z],[x,mount,z],.049)
  put(bulb,light,0xffeaa6,[x,y,z])
  for(const [dy,r] of [[.168,.173],[.22,.116],[-.164,.14],[-.219,.071]]){
   rod(iron,brass,[x,y+dy-.026,z],[x,y+dy+.026,z],r)
  }
  for(let i=0;i<8;i++){
   const p=(r,h)=>[x+r*cos(i*PI/4),y+h,z+r*sin(i*PI/4)]
   rod(iron,walnut,p(.14,-.172),p(.199,.045),.013)
   rod(iron,walnut,p(.199,.045),p(.154,.15),.013)
  }
  orb(iron,gold,x,y-.262,z,.047,.068,.047)
  const haze=new T.Sprite(glow);haze.position.set(x,y,z);haze.scale.setScalar(1.12);root.add(haze)
 }
 for(const z of [-1.42,1.42])lamp(0,2.954,z)
 lamp(2.258,2.227,-3.324)
 for(const z of [-1.195,1.195])lamp(-2.092,2.159,z)
 finish()
 const ambient=new T.HemisphereLight(0xffecd8,0xe0a17e,1.05)
 const sun=new T.DirectionalLight(0xffe6ac,2.5)
 sun.position.set(-6.3,4.65,-2.36);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-5.35,right:5.35,bottom:-4,top:4,near:.1,far:17})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.016;sun.shadow.bias=-.00029
 root.add(ambient,sun)
 const lamps=[]
 for(const [x,y,z] of [[0,2.53,1.45],[0,2.49,-1.38],[-1.89,2.09,-.2],[2,2.17,-2.99]]){
  const l=new T.PointLight(0xffcf8c,3.2,5.38,1.62)
  l.position.set(x,y,z);root.add(l);lamps.push(l)
 }
 const particles=new T.BufferGeometry()
 const motes=Array.from({length:125},()=>[rnd()*4-2,rnd()*2.85+.29,rnd()*6.65-3.29])
 particles.setAttribute('position',new T.Float32BufferAttribute(motes.flat(),3))
 const dust=new T.Points(particles,new T.PointsMaterial({map:haloMap,color:0xffdf91,size:.027,transparent:true,opacity:.68,depthWrite:false,blending:T.AdditiveBlending}))
 root.add(dust)
 return {update(t,night,dusk,door,open){
  for(const id in hinges)hinges[id].rotation.y=gallery.doors[id].yaw-(door===id?1.49*open:0)
  ambient.intensity=1.07-.44*night-.16*dusk
  ambient.color.setRGB(1-.66*night, .84-.39*night,.71+.29*night)
  sun.intensity=2.75-2.13*night-.87*dusk
  sun.color.setRGB(1-.65*night,.83-.28*night-.36*dusk,.56+.44*night-.3*dusk)
  for(const [i,l] of lamps.entries())l.intensity=(i<2?4.62:2.64)*(1+.34*night+.017*sin(2.8*t+i))
  dust.position.set(.09*sin(t*.24),.13*cos(t*.45),.15*sin(t*.33))
 }}
}
