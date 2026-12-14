import * as T from 'three'
import {regions,lakeShore} from './regions.js'
import {paths,blocks,cottages,villageTrail} from './paths.js'
import {wilds} from './wilds.js'
import {pasture} from './maps/pasture.js'
import {oldtown} from './maps/oldtown.js'
import {harbor} from './maps/harbor.js'
import {lakeGarden} from './maps/lakegarden.js'
import { scenery } from './scenery.js'
const {sin,cos,PI,max,min,pow,abs,exp,floor,sqrt}=Math,ta=PI*2,cl=x=>min(1,max(0,x))
let seed=818
export function R(){ seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296 }
const nums=Float32Array.from({length:65536},R)
function n(x,y){
 let a=floor(x),b=floor(y),i=(a&255)+(b&255)*256,j=((a+1)&255)+(b&255)*256
 x-=a;y-=b;x*=x*(3-2*x);y*=y*(3-2*y)
 return (nums[i]*(1-x)+nums[j]*x)*(1-y)+(nums[(i+256)&65535]*(1-x)+nums[(j+256)&65535]*x)*y
}
function canvas(w,h){
 let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')
}
function tile(x,y,size){
 let i=floor(x),j=floor(y);x-=i;y-=j
 x=x*x*(3-2*x);y=y*y*(3-2*y)
 let a=nums[i+j*256],b=nums[(i+1)%size+j*256],c=nums[i+((j+1)%size)*256],d=nums[(i+1)%size+((j+1)%size)*256]
 return (a*(1-x)+b*x)*(1-y)+(c*(1-x)+d*x)*y
}
function noise(){
 let g=canvas(512,512),im=g.createImageData(512,512),d=im.data
 for(let j=0;j<512;j++)for(let i=0;i<512;i++){
 let s=0,r=0
 for(let k=1;k<=64;k*=2){
 let v=tile(i*k/128,j*k/128,k*4)-.5;s+=v/pow(k,.78);r+=(abs(v)-.245)/pow(k,.6)
 }
 let a=(i+j*512)*4; d[a]=128+s*167;d[a+1]=128+r*241;d[a+2]=R()*255;d[a+3]=255
 }
 g.putImageData(im,0,0);let tex=new T.CanvasTexture(g.canvas);tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex
}
// An atlas of layered relief. Each successive slice occludes the crags behind it.
function panorama(){
 let W=8192,H=1024,g=canvas(W,H),im=g.createImageData(W,H),d=im.data
 for(let l=0;l<3;l++){
  let peaks=new Float32Array(W),prev=new Float32Array(W)
  for(let i=0;i<W;i++){
   let x=i/W*ta-PI, f=cos(x*6+1.1+l*4)*.038+cos(x*14+.5-l)*.017
   let base= [0.087,.012,-.073][l]+f
   for(let b=1;b<192;b*=2)base+=(n(sin(x)*7.4*b,cos(x)*7.4*b+67.15+l*5)-.5)*.123/pow(b,.84)
   peaks[i]=prev[i]=base*1280
  }
  let lim=l===2?15:79
  for(let k=0;k<lim;k++){
   let last=0
   for(let i=0;i<W;i++){
    let drift=sin(k*.045)*42+cos(i/74)*k*.71, x=(i+drift+W)%W,a=floor(x)
    let v=peaks[a]+(peaks[(a+1)%W]-peaks[a])*(x-a)
    let fac=min(1,k/10),q=(n(i*.039,k*.22)-.47)*17+(n(i*.13,k*.5)-.5)*14+(n(i*.51,k*.83)-.48)*8
    let h=v-k*(l==2?19:5.2)+fac*q,steep=(last-h)*.24
    let sun=cl(.57-steep*.63-q*.011),snow=cl((h+q*2-100+(n(x*.016,4)-.45)*85)*.03+sun*.6)
    last=h
    let mist=cl(.20-l*.081+(.12-h/1280)*.89)
    let r=95+sun*55+snow*(46+sun*47),b=154+sun*40+snow*49,G=143+sun*36+snow*63
    if(l==2){r=51+sun*42;G=120+sun*35;b=128+sun*23}
    let y0=max(0,floor(704-max(h,prev[i])-1)),y1=min(H,k==lim-1?H:floor(704-h)+2)
    if(l==2&&k==0)y0-=floor(R()*10)
    prev[i]=h
    for(let y=y0;y<y1;y++){
     let j=4*(i+W*y);d[j]=r*(1-mist)+mist*224;d[j+1]=G*(1-mist)+mist*234;d[j+2]=b*(1-mist)+mist*235;d[j+3]=255
    }
   }
  }
 }
 g.putImageData(im,0,0)
 let t=new T.CanvasTexture(g.canvas);t.wrapS=T.RepeatWrapping;return t
}
const head=`uniform float time,night,dusk;uniform sampler2D noiseTex;
float ns(vec2 p){return texture2D(noiseTex,p).r;}
vec3 mood(vec3 c){c=mix(c,c*vec3(1.24,.68,.44)+vec3(.03,.002,.04),dusk);return mix(c,c*vec3(.16,.30,.49)+vec3(.006,.025,.076),night);}
`
function heaven(root,u){
 let mat=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{...u,range:{value:panorama()}},
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}`,
  fragmentShader:head+`
varying vec3 dir;uniform sampler2D range;uniform float world;
vec2 skyField(float x,float h){
 vec2 p=vec2(x*1.273239545-time*.004,h*2.1);
 float mist=ns(p*vec2(.8,2.)+ns(p*2.)*.08);
 float vapor=ns(p*.77+ns(p*1.8)*.137)*.75+ns(p*2.8)*.19+ns(p*9.2)*.06;
 return vec2(mist,vapor);
}
float rand(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
 vec3 d=normalize(dir);float h=d.y/max(.08,length(d.xz)),x=atan(d.x,-d.z);
 float k=smoothstep(-.05,.55,h),l=smoothstep(-.05,.24,h);
 vec3 c=mix(vec3(1.,.971,.845),vec3(.31,.719,.884),l);
 c=mix(c,vec3(.111,.475,.784),k);
 vec3 dc=mix(vec3(1.,.899,.54),vec3(.995,.392,.243),l);
 dc=mix(dc,vec3(.273,.26,.53),k);
 if(world==0.) c=mix(c,vec3(.025,.415,.695),.45*smoothstep(.11,.53,h));
 if(world==1.) c=mix(c,vec3(.02,.41,.717),.69*smoothstep(-.05,.41,h));
 if(world==3.) c=mix(c,vec3(.72,.79,.81),.35);
 c=mix(c,dc,dusk);
 c=mix(c,mix(vec3(.267,.422,.58),vec3(.027,.067,.204),smoothstep(-.06,.37,h)),night);
 vec2 uv=vec2(x,h);float dis=distance(uv,vec2(-.19,.237-.1*dusk));
 float sun=exp(-dis*5.4);
 vec2 air=skyField(x,h);
 if(abs(x)>2.60)air=mix(skyField(mod(x,6.2831853),h),air,smoothstep(-3.14,-2.61,-abs(x)));
 float mist=air.x,vapor=air.y;
 float cv=smoothstep(.57,.73,vapor+(.26-h)*.45-.19*exp(-dis*5.));
 vec3 cloud=mix(vec3(.825,.902,.97),vec3(1.,.997,.922),smoothstep(.42,.73,vapor+sun*.14));
 cloud=mix(cloud,mix(vec3(.657,.245,.34),vec3(1.,.684,.284),smoothstep(.45,.68,vapor)),dusk);
 c=mix(c,cloud,cv*(1.-.94*night)*.97);
 float mh=world==1.?(h-.013)*.795:world==3.?h*3.2:h;
 vec2 mountain=vec2(x/6.283185+.5,clamp((mh+.25)/.8,0.,1.));
 vec4 m=textureGrad(range,mountain,fract(dFdx(mountain)+.5)-.5,fract(dFdy(mountain)+.5)-.5);
 if(world==1.)m.rgb=mix(m.rgb*vec3(.58,.746,.805),vec3(.96,.995,1.),smoothstep(.68,.90,m.r+mh*.64));
 float haze=clamp(.32-h*.73+.29*(mist-.5),.135,.51);
 if(world==1.)haze*=.59;
 vec3 mc=mix(m.rgb,vec3(m.r*.95+.08,m.g*.52+.036,m.b*.52+.12),dusk);
 mc=mix(mc,vec3(.042,.096,.213)+m.rgb*m.rgb*vec3(.236,.31,.44),night);
 c=mix(c,mix(mc,c,haze),m.a*(1.-smoothstep(.34,.43,mh)));
 float fog=smoothstep(.403,.741,ns(vec2(x*1.4323945-time*.003,h*5.3))*.78+mist*.28)*exp(-abs(h-.026)*7.7);
 if(world==1.)fog*=.71;
 c=mix(c,mix(vec3(1.,1.,.977)-dusk*vec3(0.,.374,.53),vec3(.28,.44,.71),night),fog*.81);
 c+=vec3(1.,.81,.42)*(sun*.31+.43*exp(-dis*18.))*(1.-night);
 vec2 st=uv*98.03944;vec2 cell=floor(st);cell.x=mod(cell.x,616.);float idx=rand(cell);
 vec2 off=vec2(rand(cell+1.),rand(cell-1.))*.6+.2;
 float sr=length(fract(st)-off);
 c+=night*step(.922,idx)*smoothstep(.02,.24,h)*(.64+.36*sin(idx*5267.+time*(1.+idx)))*(.72*exp(-sr*sr*136.)+.23*exp(-sr*9.));
 gl_FragColor=vec4(c,1.);
}`
 })
 let sky=new T.Mesh(new T.SphereGeometry(244,48,28),mat);sky.renderOrder=-100;sky.frustumCulled=false;root.add(sky)
}

// A single world-space height field drives walking, fields, and mounted landmarks.
function smooth(x){x=cl(x);return x*x*(3-2*x)}
let region=0
const sites=regions.map(r=>r.sites.map(a=>[a.x,a.z]))
const lines=paths.map(row=>(row||[]).flatMap(line=>line.slice(1).map(([x,z],i)=>{
 const [a,b]=line[i],dx=x-a,dz=z-b
 return [a,b,dx,dz,1/(dx*dx+dz*dz),min(x,a)-5,max(x,a)+5,min(z,b)-5,max(z,b)+5]
})))
export function setRegion(i){
 if(regions[i])region=i
}
function slope(x,z){
 if(region===3)return z>25?-3.5:0
 if(region===2)return 0
 const edge=max(abs(x),abs(z)),r=sqrt(x*x+z*z)
 const roll=sin(x*.067+z*.039)*.94+cos(z*.081-x*.024)*.84+sin(x*.119-z*.10)*.31
 const meadow=.081*sin(.297*x+.22*z)+.07*cos(.31*z-.152*x)
 const rim=smooth((edge-72)/36)*(3.4+1.88*cos(x*.19+z*.076)+1.26*sin(z*.33))-19*smooth((edge-109)/11)
 if(region===0){
  const hill=4.46*smooth((z-5)/36)+2.36*smooth((z-24)/31)+2.84*smooth((-z-6)/41)
  const valley=1.43*smooth((abs(x+2)-4)/28)
  return meadow+1.32*roll*smooth((r-8)/28)+rim-hill-valley+4.1*smooth((r-59)/42)
 }
 const d=lakeShore(x,z),h=meadow+1.28*roll*smooth((r-10)/18)+rim
 const shore=-.81+.235*max(-8,min(19,d))+.042*sin(x*1.35+z*.33)
 const foreground=smooth((23-z)/11)*smooth((24-abs(x))/11)
 return shore+(3.86+h-shore)*smooth((d-4)/(16-8*foreground))
}
const levels=sites.map((row,i)=>{
 region=i
 const points=i===0?[...row,...cottages]:row
 return points.map(([x,z,w])=>[x,z,slope(x,z),w?w+.65:3.45])
})
region=0
export function hgt(x,z){
 let y=slope(x,z)
 if(region>1)return y
 if(region===1&&z>16.5&&z<24.5&&abs(x-3)<4){
  const b=smooth((z-16.5)/3)*smooth((24.5-z)/3)*smooth((4-abs(x-3))/2.1)
  y+=(-.17-y)*b
 }
 for(let i=0;i<levels[region].length;i++){
  if(i===1&&region===1)continue
  const site=levels[region][i],u=x-site[0],v=z-site[1],r2=u*u+v*v
  if(r2<81)return site[2]+(y-site[2])*smooth((sqrt(r2)-site[3])/(9-site[3]))
 }
 return y
}
const trail=z=>-1.61+sin((z-5.6)*.343)*2.04+17.7*smooth((z-21)/22)
const west=x=>15-42*smooth((-x-4)/32)+sin(x*.49)*1.5
const east=x=>9-22*smooth(x/39)+sin(.37*x)*1.42
function road(x,z){
 if(region){
  let d=100
  for(let line of lines[region]){
   if(x<line[5]||x>line[6]||z<line[7]||z>line[8])continue
   let ax=x-line[0],az=z-line[1],s=cl((ax*line[2]+az*line[3])*line[4])
   d=min(d,(ax-s*line[2])**2+(az-s*line[3])**2)
  }
  d=sqrt(d)-(region===2?2.46:region===3?1.74:.63)
  for(const a of sites[region])d=min(d,sqrt((x-a[0])**2+(z-a[1])**2)-4)
  if(region===2)d=min(d,max(abs(x+3)-8,abs(z-36)-6))
  return d+(n(x*2,z*2)-.5)*.39
 }
 let d=8
 if(z>1&&z<46)d=max(3-z,z-43,abs(x-trail(z))-(z<22?.98:1.32))
 if(z>21&&z<63)d=min(d,max(23-z,z-60,abs(x-villageTrail(z))-1.18))
 if(x> -39&&x< -1)d=min(d,max(x+3,-37-x,(abs(z-west(x))-.94-.5*sin(-.105*x-.38))*.73))
 if(x> -1&&x<42)d=min(d,max(-x,x-40,(abs(z-east(x))-.87-.42*sin(.088*x))*.76))
 if(abs(x+36)<6&&abs(z+27)<6)d=min(d,Math.hypot(x+36,z+27)-3.41)
 if(abs(x-39)<6&&abs(z+13)<6)d=min(d,Math.hypot(x-39,z+13)-3.75)
 if(abs(x-17)<7&&abs(z-42)<7)d=min(d,Math.hypot(x-17,z-42)-4.09)
 return d+(n(x*2,z*2)-.5)*.34
}
// Linear, packed RG height retains millimetric precision without float-texture extensions.
function fieldAtlas(){
 const W=768,data=new Uint8Array(4*W*W)
 for(let j=0;j<W;j++)for(let i=0;i<W;i++){
  let x=(i+.5)*(240/W)-120,z=(j+.5)*(240/W)-120,h=4*(hgt(x,z)+32),k=(i+j*W)*4
  data[k]=floor(h);data[k+1]=Math.round((h-floor(h))*255)
  data[k+2]=cl(.5+road(x,z)*.39)*255
  data[k+3]=255*(n(x*.155,z*.155+8)*.53+n(x*.34,z*.34)*.23+n(x*.051,z*.051)*.24)
 }
 const a=new T.DataTexture(data,W,W)
 a.minFilter=a.magFilter=T.LinearFilter;a.needsUpdate=true
 return a
}
const field=head+`
uniform sampler2D terrain;
uniform vec2 home;
uniform float world;
uniform sampler2D shadows;
uniform vec4 lake;

vec3 palette(float f,vec3 base){
 if(world==0.)return mix(vec3(.166,.292,.064),vec3(.974,.91,.292),f);
 if(world==1.)return mix(vec3(.034,.312,.093),vec3(.689,.875,.259),f);
 if(world==2.)return mix(vec3(.289,.211,.072),vec3(1.,.759,.235),f);
 if(world==3.)return mix(vec3(.036,.143,.194),vec3(.459,.708,.604),f);
 return base;
}
vec4 sampleLand(vec2 p){return texture2D(terrain,p/240.+.5);}
float heightAt(vec4 cell){return dot(cell.rg,vec2(63.75,.25))-32.;}
float shoreAt(vec2 p){return world==1.?(heightAt(sampleLand(p))+.81)*3.7:200.;}
float shadeNear(vec2 p,vec2 center,float radius){
 vec2 v=(p-center)/radius;
 return smoothstep(.08,1.,dot(v,v));
}
float shading(vec2 p){
 float sh=smoothstep(.28,1.2,length((p-home-vec2(.64,.46))/vec2(5.4,4.3)));
 return min(sh,texture2D(shadows,p/240.+.5).r);
}
vec3 haze(vec3 c,float d){
 return mix(mood(c),mix(mix(vec3(.72,.855,.852),vec3(.83,.584,.51),dusk),vec3(.124,.22,.378),night),.975*smoothstep(32.,138.,d));
}
`
function ground(root,u){
 const mat=new T.ShaderMaterial({uniforms:u,vertexShader:`
 varying vec3 w;
 void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:field+`
 varying vec3 w;
 void main(){
 vec2 p=w.xz;vec4 cell=sampleLand(p);
 vec3 noise=texture2D(noiseTex,p*.18).rgb;float f=cell.a;
 float dist=distance(cameraPosition,w);
 vec3 c=mix(vec3(.082,.323,.135),vec3(.756,.822,.252),f);
 c=palette(f,c);
 float sw=sin(p.x*.8-p.y*2.31-time*2.3+noise.r*1.7);
 c+=.09*(noise.r-.5)+.015*sw;
 float a=(cell.b-.5)*2.56+(noise.g-.5)*.46+(noise.b-.5)*.16;
 vec3 dirt=mix(vec3(.724,.61,.398),vec3(1.,.912,.702),noise.r*.71+f*.36+noise.b*.16);
 if(world>=2.){
  bool quay=world==3.;
  vec2 block=quay?p*vec2(.73,1.23):p*vec2(2.42,3.62);
  block+=.043*(noise.rg-.5);
  block.x+=mod(floor(block.y),2.)*.5;
  vec2 cellID=floor(block);
  vec2 uv=fract(block)-.5;
  float stone=fract(sin(dot(cellID,vec2(39.17,197.56)))*4713.27);
  float seam=length(pow(abs(uv)*2.,vec2(4.)));
  float joints=smoothstep(.64,1.,seam)*(1.-smoothstep(12.,44.,dist));
  vec3 granite=mix(vec3(.30,.303,.336),vec3(.594,.57,.503),stone);
  vec3 paving=mix(vec3(.45,.417,.398),vec3(.83,.758,.668),stone);
  c=quay?granite:mix(paving,granite,smoothstep(.04,.51,cell.b)*.86);
  c+=vec3(.071,.05,.034)*(noise.r-.45)+.115*(noise.b-.45)+.167*(f-.44);
  c*=1.-joints*(.48+.52*uv.y);
  if(!quay)c+=.115*vec3(1.,.775,.45)*(1.-smoothstep(.04,.13,abs(cell.b-.5)));
  else c=mix(c,c*vec3(.66,.75,.93),smoothstep(.64,.86,ns(p*.072)));
 }else{
  if(world==1.){
   float band=ns(p*vec2(.055,.096)+vec2(0.,sin(p.x*.158)*.067))*.65+ns(p*.22)*.24+noise.g*.11;
   vec3 buds=mix(vec3(.985,.51,.73),vec3(.98,.933,.44),step(.48,ns(p*.038)));
   c=mix(c,buds,.47*smoothstep(.56,.775,band+noise.b*.097)*smoothstep(6.,34.,dist));
  }
  c=mix(dirt,c,smoothstep(-.29,.15,a));
 }
 float shore=shoreAt(p);
 c=mix(vec3(.375,.561,.17)*(.74+.53*noise.r),c,smoothstep(.0,1.2,shore+noise.g-.5));
 float sh=shading(p);
 c*=mix(vec3(.45,.53,.59),vec3(1.),sh);
 c*=1.-.18*smoothstep(38.,103.,length(p));
 gl_FragColor=vec4(haze(c,dist),1.);}`})
 // Independent terrain patches allow the frustum to discard the rest of the world.
 for(let i=0;i<6;i++)for(let j=0;j<6;j++){
  const seg=region===1?64:region===0?38:region===3?40:1
  let g=new T.PlaneGeometry(40,40,seg,seg);g.rotateX(-PI/2);g.translate(i*40-100,0,j*40-100)
  let p=g.attributes.position
  for(let k=0;k<p.count;k++)p.setY(k,hgt(p.getX(k),p.getZ(k)))
  root.add(new T.Mesh(g,mat))
 }
 if(region)return
 let rocks=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial(),1170)
 let q=new T.Object3D()
 for(let i=0;i<rocks.count;i++){
  const village=i%6===0
  let z=village?23+37*R():4+39*R(),x=(village?villageTrail(z):trail(z))+(R()-.5)*3.3
  if(i%3===1){x=-4-R()*32;z=west(x)+(R()-.5)*3.2}
  if(i%3===2){x=R()*39;z=east(x)+(R()-.5)*3.2}
  let s=.023+R()**4*.104
  q.position.set(x,hgt(x,z),z);q.scale.set(s,s*(.235+R()*.28),s*.86);q.rotation.y=R()*6.28;q.updateMatrix();rocks.setMatrixAt(i,q.matrix)
  rocks.setColorAt(i,new T.Color([0xd4af85,0xb8a17a,0xe6c291,0x968574,0xa4967d][i%5]))
 }
 root.add(rocks)
}
function petalGeometry(){
 let g=new T.InstancedBufferGeometry(),pos=[],colors=[]
 function tri(a,b,c,col){pos.push(...a,...b,...c);for(let j=0;j<3;j++)colors.push(...col)}
 let green=[0,.46,.146]
 tri([-.007,0,0],[.007,0,0],[0,1.05,0],green)
 for(let j=0;j<2;j++){
  let a=j*2.44,t=.43+.16*j,x=sin(a),z=cos(a)
  tri([0,t,0],[x*.103+z*.051,t+.128,z*.103-x*.051],[x*.19,t+.199,z*.19],green)
 }
 let pet=(a,r,h)=>[cos(a)*r,h+cos(a)*r*.42,sin(a)*r]
 for(let j=0;j<5;j++){
  let a=j*ta/5,L=pet(a-.51,.078,1.034),end=pet(a,.114,1.048),rt=pet(a+.51,.078,1.034),ct=[0,.992,0]
  tri(ct,L,end,[1,1,1]);tri(ct,end,rt,[.96,.91,.96]);tri(pet(a,.038,1.013),[0,1.053,0],pet(a+ta/5,.038,1.013),[1,.65,.052])
 }
 g.setAttribute('petal',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 return g
}
function bladeGeometry(thin){
 let g=new T.InstancedBufferGeometry()
 const coords=thin?[-1,0,0,1,0,0,0,1,0]:[-1,0,0,1,0,0,-.64,.55,0,.64,.55,0,0,1,0]
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 if(!thin)g.setIndex([0,1,2,1,3,2,2,3,4])
 return g
}
function meadow(root,u){
 const stride=10
 const material=bloom=>new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,defines:bloom?{BLOOM:1}:{},
 vertexShader:field+`
 attribute vec4 seed; varying vec3 col;
 #ifdef BLOOM
 attribute vec3 petal;
 #endif
 void main(){
 vec2 xz=modelMatrix[3].xz+seed.xy;
 vec4 cell=sampleLand(xz);
 float blade=seed.z,dir=seed.w,y=position.y;
 float path=(cell.b-.5)*2.56;
 float sz=(.235+cell.a*.505+.245*blade)*smoothstep(-.1,.46,path+.19*sin(dir))*smoothstep(-.1,.9,1.-abs(dir-2.)*.05);
 sz*=smoothstep(.03,1.18,shoreAt(xz)+blade*.48);
 if(world==0.)sz*=1.-.57*max(smoothstep(19.,26.,xz.y),1.-smoothstep(2.,6.,length(xz-vec2(-10.,6.6))));
 // The postman and her dog keep a small patch of ground clear next to the postbox.
 if(world==0.)sz*=.14+.86*smoothstep(2.6,4.8,length(xz-vec2(7.73,-27.92)));
 if(world==1.)sz*=.64;
 float sh=shading(xz);
 vec3 origin=vec3(xz.x,heightAt(cell)-.049,xz.y);
 float dist=distance(cameraPosition,origin);
 float lod=smoothstep(10.,33.,dist);
 float sun=clamp(.231+cell.a*.764+(blade-.5)*.49,0.,1.)*(.34+.66*sh);
 float phase=time*1.7+xz.y*.57-xz.x*.25+.45*sin(xz.x*.49+xz.y*.38+time*.68);
 float gust=pow(.5+.5*sin(phase),3.),breeze=sin(phase*2.6+dir*.54);
 float bend=.14+.18*sin(dir)+.68*gust+.086*breeze;
 float w=(.069+.043*blade+lod*.084)*position.x;
 vec3 v=vec3(w*cos(dir),y*sz,w*sin(dir));
 vec3 grass=mix(vec3(.023,.199,.137),vec3(.674,.834,.194),pow(sun,1.32));
 grass=palette(pow(sun,1.32),grass);
 col=mix(grass*.554,grass+vec3(.194,.122,.037),y);
 col+=vec3(.15,.122,.045)*gust*y*y+vec3(.067,.03,.016)*breeze;
 #ifdef BLOOM
 float bunch=ns(xz*.108);
 float band=ns(xz*vec2(.055,.096)+vec2(0.,sin(xz.x*.158)*.067))*.76+.24*ns(xz*.22);
 sz*=world==1.?1.91*smoothstep(.2,.618,band+.225*bunch):1.43*smoothstep(.224,.482,bunch-blade*.21);
 v=vec3(mat2(cos(dir),sin(dir),-sin(dir),cos(dir))*position.xz*sz*(.88+.34*sin(dir)),sz*y).xzy;
 float r=world==1.?.174+.764*ns(xz*.064)+(blade-.5)*.58:bunch*.36+blade*.64;
 if(petal.r>.8)col=petal.b<.1?petal:petal*(r<.473?vec3(1.06,1.042,.982):r<.62?vec3(1.1,.855,.35):r<.745?vec3(1.13,.557,.766):vec3(.787,.58,1.));
 else col=grass;
 if(world==1.&&petal.r>.8&&petal.b>.1)col=petal*1.17*(r<.33?vec3(.734,.44,1.):r<.49?vec3(1.,.35,.627):r<.59?vec3(1.,.699,.811):r<.718?vec3(1.09,1.04,1.):vec3(1.,.789,.085));
 bend*=.58;
 #endif
 #ifdef BLOOM
 if(world==1.)v.xz*=1.38;
 #endif
 v.x+=bend*sz*y*y;v.z+=sin(dir+phase)*sz*.14*y*y;v.y-=.422*sz*y*y*y*bend*bend;
 v*=1.-smoothstep(24.,37.,dist);
 col=haze(col,dist);
 gl_Position=projectionMatrix*viewMatrix*vec4(origin+v,1.);
 }`,fragmentShader:'varying vec3 col;void main(){gl_FragColor=vec4(col,1.);}'})
 const green=material(false),floral=material(true)
 let bases=[bladeGeometry(false),bladeGeometry(true),petalGeometry()]
 // Reuse a small set of seeded grids. Ground position comes from the same
 // height atlas as the terrain, so camera motion never slides individual plants.
 let groups=[]
 const counts=[7600,3550,1770,650,310,245,83]
 for(let variety=0;variety<5;variety++){
  let seeds=new T.InstancedBufferAttribute(Float32Array.from({length:4*7600},(_,i)=>i%4<2?(R()-.5)*stride:i%4===2?R():R()*ta),4)
  let petals=new T.InstancedBufferAttribute(Float32Array.from({length:4*1390},(_,i)=>i%4<2?(R()-.5)*stride:i%4===2?R():R()*ta),4)
  groups.push([0,0,1,1,1,2,2].map((type,level)=>{
   let g=new T.InstancedBufferGeometry(),b=bases[type]
   g.setAttribute('position',b.attributes.position)
   if(type===2)g.setAttribute('petal',b.attributes.petal)
   if(b.index)g.setIndex(b.index)
   g.setAttribute('seed',type===2?petals:seeds);g.instanceCount=counts[level]
   return g
  }))
 }
 let slots=[]
 for(let i=0;i<81;i++){
  let a=new T.Mesh(new T.InstancedBufferGeometry(),green),b=new T.Mesh(groups[0][5],floral)
  a.frustumCulled=b.frustumCulled=false
  root.add(a,b);slots.push([a,b])
 }
 let frustum=new T.Frustum(),PV=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),7.95)
 return function(cam,fx,fz,low){
  if(!cam)return
  cam.updateMatrixWorld()
  frustum.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  let x0=Math.round(cam.position.x/stride),z0=Math.round(cam.position.z/stride),active=0
  
  for(let ix=x0-4;ix<=x0+4;ix++)for(let iz=z0-4;iz<=z0+4;iz++){
   let x=ix*stride,z=iz*stride
   sphere.center.set(x,hgt(x,z)+.34,z)
   if(!frustum.intersectsSphere(sphere))continue
   let d=sphere.center.distanceTo(cam.position)
   if(d>41)continue
   let level=d<11?0:d<17?1:d<24?2:d<32?3:4
   if(low)level=min(4,level+1+(d>9?1:0))
   let [a,b]=slots[active++],geo=groups[((ix*67+iz*97)%5+5)%5]
   const src=geo[level],dst=a.geometry
   if(dst.attributes.seed!==src.attributes.seed||dst.attributes.position!==src.attributes.position){
    dst.setAttribute('position',src.attributes.position);dst.setAttribute('seed',src.attributes.seed);dst.setIndex(src.index)
   }
   const cuts=low?[0,9,11,17,41]:[11,17,24,32,41]
   const fade=smooth((d-(cuts[level-1]||4))/(cuts[level]-(cuts[level-1]||4)))
   dst.instanceCount=Math.round(counts[level]+((level===4?65:counts[level+1])-counts[level])*fade)
   a.visible=true;a.position.set(x,0,z)
   b.visible=region===1?d<34:d<26 && level<4
   if(b.visible){
    const close=d<17&&!low
    b.geometry=geo[close?5:6]
    b.geometry.instanceCount=region===1?(close?1390:548):(close?245:83)
    b.position.set(x,0,z)
   }
  }
  for(let j=active;j<slots.length;j++)slots[j][0].visible=slots[j][1].visible=false
 }
}
function sparks(root,u){
 let p=[],q=new T.BufferGeometry()
 for(let i=0;i<350;i++)p.push(R()*44-22,R()*1.32+.76,R()*44-22)
 q.setAttribute('position',new T.Float32BufferAttribute(p,3))
 let fireflies=new T.Points(q,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:field+`
 uniform vec2 focus;
 varying float power;
 void main(){
 float i=position.x*6.3;
 vec2 xz=focus+mod(position.xz-focus+22.,44.)-22.;
 vec3 p=vec3(xz.x,heightAt(sampleLand(xz))+position.y,xz.y)+vec3(sin(time*.58+i)*.6,.23*cos(time*1.1+i),cos(time*.7+i)*.43);
 vec4 mv=viewMatrix*vec4(p,1.);
 power=night*pow(.5+.5*cos(i+time*(1.33+.7*sin(i))),2.)*(1.-smoothstep(14.,22.,distance(focus,xz)));
 gl_Position=projectionMatrix*mv;gl_PointSize=clamp(288./-mv.z,4.,56.);
 }`,fragmentShader:`varying float power;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,1.,.33,power*(.42*exp(-r*6.)+1.-smoothstep(.014,.143,r)));}`}))
 fireflies.frustumCulled=false;root.add(fireflies)
 return fireflies
}
// Prebake canopy footprints once, instead of comparing every blade with every tree.
function shadowMap(grounding){
 const W=512,u=W/240,data=new Uint8Array(W*W).fill(255)
 const shade=(x,z,w,d,a)=>{
  const px=(x+120)*u,pz=(z+120)*u
  for(let j=max(0,floor(pz-d*u));j<min(W,pz+d*u);j++)for(let i=max(0,floor(px-w*u));i<min(W,px+w*u);i++){
   const q=((j+.5-pz)/(d*u))**2+((i+.5-px)/(w*u))**2
   data[i+j*W]=min(data[i+j*W],255*(1-a*(1-smooth(q))))
  }
 }
 for(const [x,z,w,d] of blocks[region])shade(x+.76,z+.46,w+2.34,d+2.2,.7)
 for(const [x,z,w,d] of grounding)shade(x,z,w,d,.57)
 const a=new T.DataTexture(data,W,W,T.RedFormat)
 a.minFilter=a.magFilter=T.LinearFilter;a.needsUpdate=true
 return a
}
export function landscape(root){
 const u={time:{value:0},night:{value:0},dusk:{value:0},noiseTex:{value:noise()},terrain:{value:null},shadows:{value:null},world:{value:0},lake:{value:new T.Vector4()},home:{value:new T.Vector2(-3,0)},focus:{value:new T.Vector2()}}
 heaven(root,u)
 const cache=[]
 let active
 function install(){
  if(active)active.chunk.visible=false
  if(!cache[region]){
   const chunk=new T.Group(),terrain=fieldAtlas()
   ground(chunk,u)
   const marks=region?null:scenery(chunk,hgt)
   const nature=wilds(chunk,u,region,hgt,road)
   const life=[pasture,lakeGarden,oldtown,harbor][region](chunk,hgt,road,u)
   const shadow=shadowMap(nature.grounding.concat(life?.grounding||[]))
   root.add(chunk)
   cache[region]={chunk,terrain,shadow,marks,nature,life,index:region}
  }
  active=cache[region]
  active.chunk.visible=true
  u.world.value=region;u.terrain.value=active.terrain;u.shadows.value=active.shadow
  const lake=regions[region].lake
  if(lake)u.lake.value.set(lake.x,lake.z,lake.rx,lake.rz)
  else u.lake.value.set(900,900,1,1)
 }
 install()
 const blades=new T.Group();root.add(blades)
 const grass=meadow(blades,u),flies=sparks(root,u)
 let hemi=new T.HemisphereLight(0xfff4df,0xc5baa6,1.69),sun=new T.DirectionalLight(0xffe5b1,2.92),fill=new T.DirectionalLight(0xffedda,1.12)
 sun.position.set(-12,16,-6);fill.position.set(9,7,14);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-15,right:15,bottom:-15,top:15,near:1,far:52})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.032;sun.shadow.bias=-.00026;sun.shadow.mapSize.set(1536,1536)
 root.add(hemi,sun,sun.target,fill)
 let blue=new T.Color(0x709aff),gold=new T.Color(0xff9244),day=new T.Color(0xffebce),haze=new T.Color(0xfff3ea)
 return (t,night,dusk,cam,cx=-3,cz=0,fx=0,fz=0,low=false)=>{
  u.time.value=t;u.night.value=night;u.dusk.value=dusk;flies.visible=night>.01&&region<2
  u.home.value.set(cx,cz);u.focus.value.set(fx,fz)
  if(active.index!==region)install()
  blades.visible=region<2
  if(region<2)grass(cam,fx,fz,low)
  active.marks?.(t,night,dusk);active.nature.tick(t,night,dusk);active.life?.(t,night,dusk)
  let h=hgt(cx,cz)
  sun.position.set(cx-12,h+16,cz-6);sun.target.position.set(cx,h,cz)
  sun.color.copy(day).lerp(gold,dusk).lerp(blue,night);sun.intensity=3.04-night*1.69
  hemi.color.copy(haze).lerp(gold,dusk*.71).lerp(blue,night);hemi.intensity=1.67-night*1.07-dusk*.29
  fill.color.copy(day).lerp(gold,dusk*.78).lerp(blue,night);fill.intensity=1.13-night*.7-dusk*.29
 }
}
