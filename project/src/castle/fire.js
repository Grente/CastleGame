import * as T from 'three'
const {sin,cos,PI,max,min,pow,sqrt}=Math,TAU=2*PI,cl=x=>min(1,max(0,x)),ease=x=>(x=cl(x))*x*(3-2*x)

// A single surface sweeps from the round coal bed into curling tongues.
// Paint the face on the front of the volume so it stays attached in profile.
function firelight(){
 return new T.ShaderMaterial({
  uniforms:{
   time:{value:0},bite:{value:0},open:{value:0},blink:{value:0},
   gaze:{value:new T.Vector2()},joy:{value:0}
  },
  vertexShader:`
   uniform float time,bite;
   varying vec3 point;
   float plume(float u,float width){return exp(-u*u/(width*width));}
   void main(){
    float t=time*3.8;
    float u=position.x/max(length(position.xy),.001);
    float v=position.y;
    float crown=plume(u+.08+.068*sin(t*.73),.215)*(.173+.026*sin(t*1.46));
    crown+=plume(u-.56-.062*sin(t*1.23),.128)*(.088+.026*sin(t*1.7));
    crown+=plume(u+.6+.051*cos(t*.92),.143)*(.105+.028*cos(t*1.52));
    float lift=smoothstep(-.21,.67,v);
    float eddy=.009*sin(13.*u+t)+.007*sin(23.*u-t*.76);
    float y=.218*v+lift*(crown+eddy+.029*bite);
    float sway=.044*sin(y*20.-t)+.021*cos(y*33.-t*1.1);
    float edge=.009*sin(v*11.-t*1.64)+.008*sin(v*18.+t*1.08);
    float x=position.x*(.278-.015*v+edge+.013*bite)+sway*smoothstep(.065,.387,y);
    point=vec3(x,y,.195*position.z);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
   }`,
  fragmentShader:`
   uniform float time,open,blink,joy;
   uniform vec2 gaze;
   varying vec3 point;
   float ink(float d){
    float aa=max(.00065,.65*fwidth(d));
    return 1.-smoothstep(-aa,aa,d);
   }
   void main(){
    vec2 p=point.xy;
    float t=time*3.;
    float wash=.036*sin(45.*p.x+23.*p.y-t)+.026*cos(62.*p.y-t*1.63)*sin(37.*p.x-t);
    float r=length((p-vec2(0.,.013))/vec2(.277,.231))+wash;
    vec3 color=mix(vec3(1.,.965,.445),vec3(1.,.829,.124),smoothstep(.04,.54,r));
    color=mix(color,vec3(1.,.467,.085),smoothstep(.4,.80,r));
    color=mix(color,vec3(.941,.18,.083),smoothstep(.72,1.03,r));
    color+=vec3(.033,.066,.024)*sin(t+28.*p.y+sin(36.*p.x))*.55;
    color+=vec3(.039,.185,.056)*smoothstep(.2,.41,p.y);
    if(point.z>0.){
     vec3 outline=vec3(.296,.126,.076);
     vec2 cheek=vec2(abs(p.x)-.154,p.y+.022);
     color=mix(color,vec3(1.,.339,.178),(.56+.26*joy)*(1.-smoothstep(.13,1.,length(cheek/vec2(.043,.024)))));
     vec2 eye=vec2(p.x-sign(p.x)*.101,p.y-.027);
     float lid=max(blink,joy);
     eye.y-=lid*(.009-.015*pow(min(1.,abs(eye.x)/.046),2.));
     float iris=length(eye/vec2(.047,.048-.044*lid));
     color=mix(color,outline,ink(iris-1.));
     vec2 pupil=eye-gaze;
     vec3 white=mix(vec3(1.,.997,.945),vec3(.165,.066,.046),ink(length(pupil)-.017));
     white=mix(white,vec3(1.),ink(length(pupil-vec2(-.005,.006))-.0047));
     color=mix(color,white,ink(iris-.906)*(1.-smoothstep(.58,.92,lid)));
     vec2 lip=vec2(p.x,p.y+.043);
     lip.y-=(1.-open)*.012*pow(min(1.,abs(lip.x)/.036),2.);
     float mouth=length(lip/vec2(.032+.048*open+.012*joy,.004+.063*open+.005*joy));
     vec3 inside=mix(vec3(.335,.081,.054),vec3(1.,.437,.324),ink(length(lip-vec2(0.,-.049))-.035)*open);
     color=mix(color,inside,ink(mouth-1.));
    }
    gl_FragColor=vec4(color,1.);
   }`
 })
}

export function ember(root,offset){
 let seed=65,rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const group=(o)=>{let g=new T.Group;o.add(g);return g},s=group(root),spirit=group(s)
 s.position.set(...offset)
 function make(o,geo,col,x=0,y=0,z=0){
 let mat=col.isMaterial?col:new T.MeshBasicMaterial({color:col,side:T.DoubleSide})
 let b=new T.Mesh(geo,mat);b.position.set(x,y,z);o.add(b);return b
 }
 function glow(o,col,rad){
 let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),gd=g.createRadialGradient(64,64,0,64,64,64)
 for(let [k,v] of [[0,1],[.27,.66],[.64,.13],[1,0]])gd.addColorStop(k,'rgba(255,255,255,'+v+')')
 g.fillStyle=gd;g.fillRect(0,0,128,128)
 let a=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),color:col,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));o.add(a);a.scale.set(rad,rad,1);return a
 }
 let aura=glow(s,0xff4b04,1.68);aura.position.set(0,.295,-.098)
 let outer=glow(s,0xff8d18,1.24);outer.position.set(0,.133,-.081);outer.material.opacity=.24
 const flame=firelight(),uniforms=flame.uniforms
 const surface=new T.SphereGeometry(1,152,48).rotateX(PI/2)
 make(spirit,surface,flame)
 const mouth=group(spirit),anchor=new T.Vector3()
 mouth.position.set(0,-.043,.19)
 let shell=group(s),wood=group(s)
 let geo=new T.SphereGeometry(.101,48,16,0,TAU,1.52,PI-1.52),p=geo.attributes.position
 for(let j=0;j<49;j++){let h=.03*rnd()-.018;p.setY(j,j==48?p.getY(0):h)}
 let eggMat=new T.MeshStandardMaterial({color:0xfff2d7,emissive:0xb37754,roughness:.79,side:T.DoubleSide})
 let eg=make(shell,geo,eggMat);eg.scale.y=1.16
 let inGeo=geo.clone();let inner=make(shell,inGeo,new T.MeshBasicMaterial({color:0xffedc7,side:T.BackSide}));inner.scale.set(.968,1.126,.968)
 let rim=new T.BufferGeometry(),rp=[]
 for(let j=0;j<49;j++){
 for(let k of [1,.962])rp.push(k*p.getX(j),p.getY(j)*1.16,k*p.getZ(j))
 }
 rim.setAttribute('position',new T.Float32BufferAttribute(rp,3))
 let idx=[];for(let j=0;j<96;j+=2)idx.push(j,j+1,j+2,j+1,j+3,j+2);rim.setIndex(idx);make(shell,rim,0xfffde8)
 // Merge the bark strips and growth rings in log space, so a single
 // charcoal front can progress from the bitten end through the grain.
 const pieces=[],shades=[]
 function stick(x,y,z,r,end,col){
  const g=new T.CylinderGeometry(r,r,end,9).rotateZ(-PI/2).translate(x,y,z)
  const p=g.attributes.position,c=new T.Color(col)
  for(const i of g.index.array){
   pieces.push(p.getX(i),p.getY(i),p.getZ(i))
   shades.push(c.r,c.g,c.b)
  }
 }
 stick(.5,0,0,.069,1,0xbd6835)
 for(let j=0;j<18;j++){
  let a=j*TAU/18
  let col=[0x642717,0x7a391e,0x9e5226,0x54251c,0x884326,0xdb8a4b][j%6]
  stick(.5,.058*sin(a),.058*cos(a),.013+rnd()*.009,.97+.06*rnd(),j>5&&j<10?0xdf9649:col)
 }
 for(let j=0;j<8;j++)stick(1.016+j*.0004,0,0,.067-j*.008,.008,j%2?0xebac63:0xc7853e)
 const timber=new T.BufferGeometry()
 timber.setAttribute('position',new T.Float32BufferAttribute(pieces,3))
 timber.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 const scorch={value:0}
 const bark=make(wood,timber,new T.ShaderMaterial({
  vertexColors:true,uniforms:{scorch},
  vertexShader:`
   varying vec3 grain,point;
   void main(){
    point=position;grain=color;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 grain,point;
   uniform float scorch;
   void main(){
    float line=point.x+.043*sin(93.*point.y+12.*point.x)+.065*sin(149.*point.z);
    float black=1.-smoothstep(scorch-.26,scorch+.13,line);
    vec3 ash=vec3(.004,.003,.002)+.031*grain;
    gl_FragColor=vec4(mix(grain,ash,black),1.);
    #include <colorspace_fragment>
   }`
 }))
 const spark=new T.SphereGeometry(1,8,8),tip=spark.attributes.position
 for(let i=0;i<tip.count;i++){
  const y=tip.getY(i)
  tip.setX(i,tip.getX(i)*(1-.53*y)+.53*y*y)
 }
 let starGeo=new T.BufferGeometry(),st=[],colors=[],phase=[],flakes=[]
 for(let i=0;i<93;i++){
 phase.push([rnd(),rnd(),rnd(),rnd()])
 st.push(0,0,0);colors.push(1,.6+.4*rnd(),.15+rnd()*.34)
 if(i<12)flakes.push(make(s,spark,i%2?0xf04019:0xff9921))
 }
 starGeo.setAttribute('position',new T.Float32BufferAttribute(st,3));starGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 let stars=new T.Points(starGeo,new T.PointsMaterial({size:.008,vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));s.add(stars);stars.frustumCulled=false
 let crumbs=[]
 for(let i=0;i<42;i++)crumbs.push(make(s,new T.TetrahedronGeometry(.009+rnd()*.009),0xffedca))
 return function(t,kind,dt=0){
 let egg=kind==='egg',log=kind==='log',e=dt
 shell.visible=!!egg&&e<2.58;wood.visible=!!log&&e<4.09
 let chomp=egg?max(0,sin((e-1.97)*11))*ease((e-1.91)*10)*(1-ease((e-2.9)*8)):log?pow(.5-.5*cos((e-1.03)*TAU/.604),2)*ease((e-.98)*7)*(1-ease((e-3.98)*7)):0
 let wide=egg?ease((e-1)*1.54)*(1-ease((e-2)*5)):log?ease((e-.38)*1.8)*(1-ease((e-4)*3)):0
 let open=max(0,.97*wide*(1-.84*chomp)+.31*chomp)
 const finished=kind?ease((e-(egg?2.82:3.98))*7)*(1-ease((e-(egg?3.26:4.48))*5)):0
 const tilt=.049*sin(t*2.17)+.039*sin(t*1.31)
 spirit.position.set(.009*sin(t*2),.23+.009*sin(t*4.2)+.022*wide-.019*chomp+.012*finished,0)
 spirit.scale.y=1+.025*sin(t*5.1)-.044*chomp
 spirit.rotation.z=tilt+(egg?-.14:log?.102:0)*wide
 uniforms.time.value=t
 uniforms.open.value=open
 uniforms.bite.value=chomp
 uniforms.blink.value=max(chomp,pow(max(0,cos(t*1.87+1.12*sin(t))),110))
 uniforms.joy.value=finished
 s.worldToLocal(mouth.getWorldPosition(anchor))
 if(egg){
 let u=1-ease(e/2.07)
 shell.position.copy(anchor).add(new T.Vector3(-.56*u,.64*sqrt(u)+.023,.045))
 shell.rotation.set(1.32-u*5.14,.21+u,-.26+5.78*u)
 shell.scale.setScalar(.9-.35*ease((e-1.75)*3.5)-.55*ease((e-2.18)*2.53))
 }
 if(log){
 let u=1-ease(e/1.15)
 // Keep the log in front of the woodpile until it reaches the mouth.
 wood.position.copy(anchor).add(new T.Vector3(.537*u,-.328*u,.026+.24*ease(4*u)))
 wood.rotation.set(.22*e,-.54,-.386-.17*u+.044*sin(e*6),'ZYX')
 let size=cl(1-(e-1.05)/3.09+.028*sin((e-1.05)*TAU/.604))
 bark.scale.x=.707*size;wood.scale.setScalar(.92*(1-ease((e-3.84)*4.14)))
 scorch.value=-.24+1.63*ease((e-.64)/3.17)
 }
 const focus=egg?1-ease((e-2)*3):log?1-ease((e-3.77)*2):0
 const glance=ease(sin(t*1.13)*4-2)*sin(t*.85)
 uniforms.gaze.value.set(.013*(focus*(egg?-1:1)+(1-focus)*glance),.004+.008*sin(t*1.68)*(1-focus)+focus*(egg?.011:-.016))
 for(let i=0;i<crumbs.length;i++){
 let a=crumbs[i],f=phase[i],u=e-2.117-f[3]*.423
 a.visible=egg&&u>0&&u<.594
 if(!a.visible)continue
 a.position.copy(anchor);a.position.x+=u*(f[0]-.45)*1.2;a.position.y+=u*(f[1]*.97+.12)-2*u*u;a.position.z+=.05+u*f[2]*.27
 a.rotation.set(6*u,31*u,21*u)
 a.scale.set(.7,1.3,.24).multiplyScalar(1-u/.6)
 }
 let pp=starGeo.attributes.position
 for(let i=0;i<phase.length;i++){
 let [a,b,c,d]=phase[i],u=(a+t*(.3+b*.56))%1,x=(c-.5)*.72+u*.088*sin(d*15+u*4),y=.056+u*(.5+d*.77),z=b*.33-.238
 pp.setXYZ(i,x,y,z)
 if(i<12){let f=flakes[i];f.position.set(x,y*.82,z);f.rotation.z=.43*sin(14*u+a*11);f.scale.set(.012,.027,.006).multiplyScalar(max(0,sin(u*PI))**3)}
 }
 pp.needsUpdate=true;aura.material.opacity=.51+.076*sin(13.4*t)+.16*chomp
 }
}

