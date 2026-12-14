import * as T from 'three'
import {regions,inLake} from './regions.js'
import {blocks} from './paths.js'
const {PI,sin,cos,sqrt,atan2,min,max,floor,hypot}=Math,TAU=2*PI
const V=(...a)=>new T.Vector3(...a), Y=V(0,1,0)
const boxShape=new T.BoxGeometry(),gemShape=new T.IcosahedronGeometry(),jewel=new T.OctahedronGeometry()
const pole=new T.CylinderGeometry(1,1,1,9),pine=new T.CylinderGeometry(.033,1,1,9),bough=new T.CylinderGeometry(.34,1,1,7)
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
}
function pen(root,mat,light){
 const map=new Map()
 function add(geo,c,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  const glowing=c<0,id=glowing?-geo.id:geo.id
  if(!map.has(id))map.set(id,{geo,m:glowing?light:mat,list:[]})
  const rot=rx.isQuaternion?rx:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
  const mx=new T.Matrix4().compose(V(x,y,z),rot,V(sx,sy,sz))
  map.get(id).list.push([mx,new T.Color(Math.abs(c))])
 }
 return {
  add,
  box:(...args)=>add(boxShape,...args),
  orb:(c,x,y,z,w,h=w,d=w,a=0)=>add(gemShape,c,x,y,z,w,h,d,.19,a,.17),
  rod:(c,p,q,width,slim=false)=>{
   const a=V(...p),delta=V(...q).sub(a),ctr=a.addScaledVector(delta,.5),len=delta.length()
   add(slim?bough:pole,c,ctr.x,ctr.y,ctr.z,width,len,width,new T.Quaternion().setFromUnitVectors(Y,delta.normalize()))
  },
  finish(){
   for(const {geo,m,list} of map.values()){
    const mesh=new T.InstancedMesh(geo,m,list.length)
    list.forEach(([mx,c],i)=>{mesh.setMatrixAt(i,mx);mesh.setColorAt(i,c)})
    root.add(mesh)
   }
  }
 }
}
// A shallow wave field reflecting sky, tree line and fragmented sun glints.
function water(root,uniforms,lake){
 const mat=new T.ShaderMaterial({uniforms,vertexShader:`
  varying vec3 p;
  void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}
 `,fragmentShader:`
 varying vec3 p;
 uniform vec4 lake;uniform sampler2D noiseTex,terrain;uniform float time,world,night,dusk;
 float n(vec2 a){return texture2D(noiseTex,a).r;}
 void main(){
  vec2 pos=p.xz;
  vec3 view=normalize(cameraPosition-p);
  float t=time*.3;
  vec2 uv=pos*vec2(.092,.32);
  float swell=n(uv+vec2(t*.21,t*.1));
  float riffle=n(uv*1.88+vec2(-t*.16,t*.12));
  float wave=swell*.65+riffle*.35;
  bool bay=world==3.;
  float depth=32.-.81-dot(texture2D(terrain,pos/240.+.5).rg,vec2(63.75,.25));
  float edge=bay?pos.y-25.:depth*3.7;
  float fres=pow(1.-max(.0,view.y),3.);
  vec3 deep=bay?vec3(.032,.242,.357):vec3(.018,.324,.518);
  vec3 aqua=bay?vec3(.076,.412,.514):vec3(.062,.59,.635);
  vec3 col=mix(aqua,deep,smoothstep(-.7,6.6,edge*1.59+wave*2.6));
  float skyline=n(pos*.037+vec2((wave-.5)*.061,.0));
  vec3 reflection=mix(vec3(.695,.843,.899),vec3(.21,.478,.512),smoothstep(.38,.82,skyline));
  col=mix(col,reflection,fres*(bay?.65:.26));
  if(bay)col=mix(col,vec3(.72,.83,.862),smoothstep(54.,171.,distance(cameraPosition,p)));
  col+=(bay?.227:.073)*(wave-.5)+.063*(riffle-.5);
  col=mix(col,vec3(.306,.171,.326)+col*vec3(.79,.519,.308),dusk);
  col=mix(col,col*vec3(.211,.278,.53)+vec3(.012,.03,.077),night);
  float fleck=smoothstep(.726,.825,wave+.039*cos(uv.y*59.+swell*11.));
  float line=smoothstep(.7,.83,riffle)*smoothstep(.69,.87,swell);
  float lane=exp(-.027*pow(abs(pos.x-lake.x-6.+wave*2.),2.));
  float foam=(1.-smoothstep(.08,.71,abs(edge-.32+.13*sin(uv.y*6.+t*4.))))*smoothstep(.29,.62,wave);
  col+=mix(vec3(1.,.95,.831),vec3(1.,.531,.129),dusk)*(fleck*(.24+lane*.62)+line*.45+foam*.32)*(1.-night*.41);
  gl_FragColor=vec4(col,1.);
 }`})
 const plane=new T.Mesh(new T.PlaneGeometry(lake?114:504,lake?78:228).rotateX(-PI/2),mat)
 if(lake)plane.position.set(lake.x,-.81,lake.z);else plane.position.set(0,-.55,139)
 root.add(plane)
}

// Each cluster is built once for instancing. The broad leaves and sprays of
// needles sit outside a solid crown so a view from above still has depth.
function foliageTexture(fir){
 let seed=fir?88:268
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256
 const c=canvas.getContext('2d')
 function branch(x,y,X,Y,b,w){
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle='rgb('+b+' '+b+' '+b+')';c.lineWidth=w;c.stroke()
 }
 function dab(x,y,r,a,l){
  c.fillStyle='rgb('+l+' '+l+' '+l+')';c.beginPath();c.ellipse(x,y,r,r*(.29+rnd()*.33),a,0,TAU);c.fill()
 }
 if(fir){
  branch(128,212,128,15,117,3)
  for(let j=0;j<13;j++)for(const d of [-1,1]){
   let y=13+j*12.3,x=128,rad=(.46+j*.047)*(77+rnd()*40)
   for(let i=0;i<12;i++){
    const q=i/11,px=128+d*rad*q,py=y+q*34+sin(q*PI)*18
    const b=floor(125+93*q+15*rnd())
    branch(x,y+q*31+sin(q*PI)*18,px,py,b,5)
    for(let j=0;j<6;j++)dab(px+rnd()*6-3,py+rnd()*9,5+rnd()*13,d*(rnd()*1.56-.45),b)
    x=px
   }
  }
 }else{
  for(let j=0;j<68;j++){
   const r=89*sqrt(rnd()),a=rnd()*TAU,x=128+sin(a)*r,y=128+cos(a)*r
   const b=156+rnd()*64-y*.16
   for(let i=0;i<26;i++){
    const dx=cos(i*2.4)*rnd()*27,dy=sin(i*2.4)*rnd()*26
    dab(x+dx,y+dy,4+rnd()*9,rnd()*3,floor(min(255,b+55*rnd()-dy*.87)))
   }
  }
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
 return map
}
const tuft=new T.PlaneGeometry(1,1)
const crown=new T.CylinderGeometry(.035,1,1,16,2,true)
{
 const p=crown.attributes.position
 for(let i=0;i<p.count;i++){
  const t=i%17/16*TAU,f=1+.07*sin(t*7)+.072*cos(t*5)
  p.setXYZ(i,p.getX(i)*f,p.getY(i)+(.52-p.getY(i))*.089*cos(7*t),p.getZ(i)*f)
 }
 crown.computeVertexNormals()
}
const spray=[foliageTexture(false),foliageTexture(true)]
export function wilds(root,u,index,hgt,road){
 const reg=regions[index],lake=reg.lake,grounding=[],anim=[]
 if(index===3)water(root,u,null)
 if(index>=2)return {grounding,tick(){}}
 let seed=20268+index*471
 const R=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const mist={value:new T.Color()},day=new T.Color(0xb8dada),evening=new T.Color(0xe49c83),nightSky=new T.Color(0x203961)
 const bark=0x53302a,oak=0x975733,honey=0xc48349,red=0xb93321,gold=0xeba844,cream=0xffe5bf,ink=0x29394a,teal=0x216270,lamp=-0xffcf70
 function haze(m){
  m.onBeforeCompile=s=>{
   s.uniforms.farTint=mist
   s.vertexShader='varying float mistRange;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nmistRange=length(mvPosition.xyz);')
   s.fragmentShader='varying float mistRange;uniform vec3 farTint;\n'+s.fragmentShader.replace('#include <tonemapping_fragment>','gl_FragColor.rgb=mix(gl_FragColor.rgb,farTint,smoothstep(19.,128.,mistRange)*.995);\n#include <tonemapping_fragment>')
  }
  return m
 }
 const mat=haze(new T.MeshLambertMaterial({flatShading:true})),light=haze(new T.MeshBasicMaterial())
 const art=p=>pen(p,mat,light)
 const b=art(root),{box,orb,rod,add}=b
 const foliage=spray.map(map=>{
  const material=haze(new T.MeshBasicMaterial({map,alphaTest:.34,side:T.DoubleSide}))
  const base=material.onBeforeCompile
  material.onBeforeCompile=shader=>{
   base(shader)
   shader.uniforms.windTime=u.time;shader.uniforms.blueHour=u.night;shader.uniforms.sunset=u.dusk
   shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    vec3 transformed=position;
    transformed.x+=.028*sin(windTime*1.5+instanceMatrix[3].x*.73+instanceMatrix[3].z*.64+position.y*.5)*(position.y+.65);
   `)
   shader.fragmentShader='uniform float blueHour,sunset;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight*=mix(vec3(.91,.91,.83),vec3(.12,.24,.4),blueHour)*mix(vec3(1.),vec3(1.,.48,.25),sunset);
    #include <opaque_fragment>
   `)
  }
  return pen(root,material,light)
 })
 let twigSeed=53243
 const bud=()=>((twigSeed=(Math.imul(twigSeed,1664525)+1013904223)>>>0)/4294967296)
 // Layered silhouettes, side branches and lighter sunlit crown tufts.
 const leafPalette=[
 [[0x385842,0x668947,0xa3c54b],[0x405d39,0x8eac3c,0xe4ce49],[0x145552,0x26886b,0x76ad64]],
 [[0x275956,0x388a7c,0x86c78f],[0x25515b,0x396b60,0x72a984],[0x275950,0x72a253,0xc5d755]],
 [[0x852428,0xc3331c,0xff7428],[0xaa3a18,0xff7823,0xffbf40],[0x82172e,0xb42222,0xee4320],[0x996026,0xe2a02e,0xffdd53]],
 [[0x13232e,0x214449,0x367477],[0x22283c,0x264661,0x42868c],[0x122433,0x1c3a4b,0x34626c]]
 ][index]
 function tree(x,z,h,conifer){
  const y=hgt(x,z),c=leafPalette[floor(R()*leafPalette.length)]
  grounding.push([x+.14*h,z+.06*h,h*.43,h*.39])
  add(bough,bark,x,y+h*.308,z,h*.048,h*.707,h*.051,0,R()*TAU,.043)
  const detail=hypot(x,z)<82
  if(conifer){
   for(let i=0;i<4;i++){
    const w=h*(.246-i*.049)
    const a=R()*TAU,cy=y+h*(.331+i*.186),ch=h*(.501-i*.049)
    add(detail?crown:pine,c[i<1?0:i===3?2:1],x,cy,z,w,ch,w,.028,a,.026)
    if(detail)for(let j=0;j<7;j++){
     const t=j*TAU/7+a,tx=sin(t),tz=cos(t),l=w*(.91+.19*bud())
     foliage[1].add(tuft,c[i>1&&j%2?2:1],x+l*tx*.73,cy-ch*.245+(bud()-.5)*.17*w,z+l*tz*.73,1.39*l,ch*.77,1,-.66,t,(bud()-.5)*.41)
    }
   }
  }else{
   const a=R()*TAU
   orb(c[0],x,y+h*.595,z,h*.31,h*.326,h*.31,a)
   for(let j=0;j<5;j++){
    const f=j*2.4+a,k=.246-.022*j,dx=h*k*sin(f),dz=h*k*cos(f),v=y+h*(.521+j*.076)
    if(j<3)rod(oak,[x,y+.27*h,z],[x+dx,v,z+dz],h*.029,true)
    const r=h*(.161+.112*R())
    orb(c[j<3?1:2],x+dx,v,z+dz,r*.84,r*(.70+.31*R()),r*.84,f)
    orb(c[2],x+dx*1.12,v+.115*h,z+dz*1.12,r*.62,r*.482,r*.59,f+.7)
    if(detail)for(let m=0;m<13;m++){
     const phi=f+m*2.4,ty=.08+.88*cos(m*1.89+.72),rad=r*sqrt(max(0,1-ty*ty)),sz=r*(1.31+bud()*.53)
     foliage[0].add(tuft,c[ty>.4||j>2?2:1],x+dx+sin(phi)*rad,v+r*ty,z+dz+cos(phi)*rad,sz*1.23,sz,1,-ty*1.35,phi,bud()-.5)
    }
   }
  }
  if(R()<.56)orb(c[1],x+.53,y+.3,z-.77,.91,.69,.84)
 }
 for(const {x,z,r} of reg.groves){
  for(let i=0;i<r*r*.119+5;i++){
   const a=R()*TAU,d=r*sqrt(R()),X=x+cos(a)*d,Z=z+sin(a)*d
   if(road(X,Z)<1.3||inLake(index,X,Z,2)||hypot(X+3,Z)<12||reg.sites.some(pt=>hypot(X-pt.x,Z-pt.z)<6.5))continue
   const fir=index===3||index!==2&&R()<(index===1?.67:.23)
   tree(X,Z,(fir?5.33:4.18)+(fir?5.7:4.06)*R(),fir)
  }
 }
 if(lake){
  water(root,u,lake)
  for(let j=0;j<86;j++){
   const a=R()*TAU
   for(let k=0;k<5;k++){
    const d=R()*1.75,theta=a+k*.011
    const x=lake.x+(lake.rx+d)*sin(theta),z=lake.z+(lake.rz+d)*cos(theta),y=hgt(x,z)
    if(Math.abs(x-3)<4||y<-.77||y>.075||road(x,z)<.55)continue
    if(j%3){
     const h=.18+R()**2*1.02
     orb([0x78877f,0xa2a492,0x777e80,0x6a7359][k%4],x,y,z,h,h*.65,h*.91,a)
    }else{
     rod(0x788844,[x,y-.15,z],[x+.21,y+1.25,z],.039,true)
     rod(0x94492b,[x+.157,y+.93,z],[x+.22,y+1.31,z],.063)
    }
   }
  }
 }


 // Timber-framed inns with ridge tiles, dormers, hanging signs and awnings.
 function cottage(x,z,k,fisher=false){
  const y=hgt(x,z),h=fisher?3.42:k%2?5.98:4.27
  const roof=fisher?teal:[red,0xbb4323,0xd2642f,0xb0362c][k%4],frame=fisher?0x225164:bark
  const wall=fisher?0xd4eae1:[cream,0xffd9a8,0xe49959,0xf9ce8c][k%4]
  box(0x67584f,x,y-.21,z,6.69,1.41,5.63)
  box(wall,x,y+h*.5,z,6.43,h,5.35)
  for(let i=0;i<11;i++){
   const t=(i+.5)/11
   box(wall,x,y+h+t*2.53,z,6.45*(1-t)+.2,.262,5.33)
  }
  for(let s of [-1,1]){
   const xx=x+s*1.75
   box(0x612b23,xx,y+h+1.11,z,4.84,.24,6.67,0,0,-s*.664)
   for(let i=0;i<8;i++)box(i%2?roof:fisher?0x2b7981:0xd85728,x+s*(3.67-i*.465),y+h-.196+i*.361,z,.68,.126,6.54,0,0,-s*.66)
   box(frame,x+s*3.16,y+h*.5,z,.26,h,5.74)
   box(frame,x,y+h-.04,z+s*2.74,6.88,.24,.19)
   box(frame,x,y+.47,z+s*2.74,6.66,.18,.18)
   for(let i=-2;i<=2;i++){
    const a=x+i*1.547
    box(frame,a,y+h*.5,z+s*2.74,.14,h,.153)
    if(i===0)box(frame,x,y+h+1.219,z+s*2.74,.14,2.51,.161)
   }
   const f=z+s*2.84
   for(let side of [-1,1])for(let j=0;j<(h>5?2:1);j++){
    const a=x+side*2.26,c=y+1.77+2.28*j
    box(frame,a,c,f,1.26,1.68,.11)
    box(lamp,a,c,f+s*.062,1.013,1.373,.12)
    box(frame,a,c,f+s*.14,.088,1.41,.08)
    box(frame,a,c+.16,f+s*.14,1.03,.11,.08)
    box(oak,a,c-.82,f+s*.12,1.41,.22,.45)
    for(let q=0;q<5;q++)orb([0xf99c8b,0xffd753,0xe45b53][q%3],a-.51+q*.253,c-.65,f+s*.27,.179)
   }
   box(frame,x,y+1.26,f,1.59,2.52,.16)
   box(fisher?0xb1543c:teal,x,y+1.2,f+s*.133,1.29,2.25,.12)
   orb(gold,x+.47,y+1.17,f+s*.217,.092)
   for(let j=0;j<11;j++){
    const col=j%2?cream:k===2?teal:roof
    box(col,x+(j-5)*.41,y+2.72,f+s*.69,.408,.109,1.53,s*.33)
    box(col,x+(j-5)*.41,y+2.35,f+s*1.38,.408,.38,.09)
   }
   if(k===1||k===2){
    box(oak,x,y+3.61,f+s*.13,1.84,.92,.25)
    if(k===1){
     orb(gold,x,y+3.61,f+s*.28,.717,.321,.101)
     for(let j=-1;j<=1;j++)box(cream,x+j*.29,y+3.68,f+s*.38,.072,.301,.044,0,0,.39)
    }else{
     box(cream,x,y+3.61,f+s*.28,1.03,.66,.064)
     for(let j of [-1,1])box(teal,x+.231*j,y+3.71,f+s*.334,.086,.59,.08,0,0,-j*.98)
    }
   }
  }
  box(roof,x,y+h+2.7,z,.39,.32,6.85)
  box(0x8d4938,x+2.06,y+h+1.64,z+.74,.71,3.221,.71)
  box(0xae6051,x+2.06,y+h+3.23,z+.74,.91,.32,.91)
 }
 if(index===1){
  cottage(33,34,0,true)
  // Plank jetty with mooring bollards, side berths and rope guard rails.
  for(let j=0;j<45;j++){
   box(j%3?honey:oak,3,-.213,20.16+j*.36,3.05,.22,.345)
  }
  for(let s of [-1,1]){
   box(bark,3+s,-.417,28,.247,.286,16.17)
   for(let i=0;i<6;i++){
    const zz=21+i*2.94,xx=3+s*1.426
    rod(bark,[xx,-2.93,zz],[xx,.86,zz],.132)
    rod(cream,[xx,.71,zz],[xx,.91,zz],.166)
    if(i===5)continue
    for(let j=0;j<6;j++){
     const pt=k=>[xx,.697-.35*sin(k*PI/6),zz+k*2.94/6]
     rod(0xe7be86,pt(j),pt(j+1),.035)
    }
   }
   for(let i=0;i<8;i++)box(i%2?oak:honey,3+s*(1.61+i*.36),-.213,34.87,.35,.22,2.49)
  }
 }
 b.finish()
 for(const brush of foliage)brush.finish()
 return {grounding,tick(t,night,dusk){
  mist.value.copy(day).lerp(evening,dusk).lerp(nightSky,night)
  for(const move of anim)move(t)
 }}
}
