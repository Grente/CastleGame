import * as T from 'three'
const {sin,cos,PI,max,min,abs,pow,sqrt}=Math,TAU=2*PI,cl=x=>min(1,max(0,x)),ease=x=>(x=cl(x))*x*(3-2*x)
export function ember(root,offset){
 let seed=65,rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const group=(o)=>{let g=new T.Group;o.add(g);return g},s=group(root),cat=group(s),face=group(cat)
 s.position.set(...offset);face.position.y=.237
 function make(o,geo,col,x=0,y=0,z=0){
 let mat=col.isMaterial?col:new T.MeshBasicMaterial({color:col,side:T.DoubleSide})
 let b=new T.Mesh(geo,mat);b.position.set(x,y,z);o.add(b);return b
 }
 let sp=new T.SphereGeometry(1,24,16)
 function oval(o,col,x,y,z,w,h=w,d=w){let b=make(o,sp,col,x,y,z);b.scale.set(w,h,d);return b}
 function stroke(o,col,r,...pts){return make(o,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),18,r,6),col)}
 function glow(o,col,rad){
 let c=document.createElement('canvas');c.width=c.height=128;let g=c.getContext('2d'),gd=g.createRadialGradient(64,64,0,64,64,64)
 for(let [k,v] of [[0,1],[.27,.66],[.64,.13],[1,0]])gd.addColorStop(k,'rgba(255,255,255,'+v+')')
 g.fillStyle=gd;g.fillRect(0,0,128,128)
 let a=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),color:col,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));o.add(a);a.scale.set(rad,rad,1);return a
 }
 let aura=glow(s,0xff4b04,1.68);aura.position.set(0,.295,-.098)
 let outer=glow(s,0xff8d18,1.24);outer.position.set(0,.133,.169);outer.material.opacity=.24
 // dynamically swept flame volumes, each ring keeps a separate phase
 let tails=[]
 function tongue(x,z,w,h,dx,f,inner){
 let g=new T.SphereGeometry(1,14,22),p=g.attributes.position,col=[]
 for(let i=0;i<p.count;i++){
 let u=1-Math.floor(i/15)/22,c=new T.Color(inner?0xfffbae:0xffe144).lerp(new T.Color(inner?0xffa51f:0xff5514),ease(u*1.85)).lerp(new T.Color(inner?0xff7119:0xea2520),u*u)
 col.push(...c.toArray())
 }
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 let obj=make(cat,g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),x,.036,z);obj.frustumCulled=false
 tails.push((t,bite)=>{
 let tt=t*(6.1+1.5*sin(f))+f,yt=h*(1+.077*sin(tt*1.43)+.053*sin(tt*.66)+.084*bite)
 for(let j=0;j<=22;j++){
 let u=1-j/22,r=w*pow(max(.000001,sin(PI*pow(u,.631))),.66)*(1-.56*u)
 let a=u*u*(dx+.048*sin(tt-6*u)+.023*sin(tt*1.83+u*8)),b=.023*u*sin(u*8-tt*1.07)
 for(let k=0;k<=14;k++){let v=k*TAU/14;p.setXYZ(j*15+k,a-r*cos(v),u*yt,b+r*sin(v)*.652)}
 }p.needsUpdate=true
 })
 }
 for(let j=0;j<13;j++){
 let a=TAU*j/13; tongue(.19*cos(a),.091*sin(a)-.056,.106,.306+rnd()*.308,.151*cos(a),j*2.7,false)
 }
 tongue(0,-.07,.215,.592,.022,3,false)
 for(let a of [-1,1])tongue(a*.139,.047,.115,.513,a*.069,3.4+a,true)
 tongue(0,.05,.202,.365,0,5,true)
 let mat=new T.ShaderMaterial({vertexShader:`varying vec3 n;void main(){n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 n;void main(){float l=clamp(.65*n.y+.48-.19*n.z,0.,1.);vec3 c=mix(vec3(1.,.998,.65),vec3(1.,.548,.078),l);c=mix(c,vec3(1.,.41,.038),.73*smoothstep(.66,.94,abs(n.x)));gl_FragColor=vec4(c,1.);}`})
 oval(face,mat,0,-.018,.096,.199,.188,.119)
 let eyes=[],pupils=[],mouth=group(face);mouth.position.set(0,-.052,.218)
 oval(mouth,0x691a1a,0,0,0,.053,.052,.009)
 oval(mouth,0xfd7353,0,-.022,.005,.034,.023,.007)
 let smile=group(face)
 for(let a of [-1,1]){
 let e=group(face);e.position.set(.078*a,.026,.202);eyes.push(e)
 oval(e,0x743018,0,.003,-.001,.041,.049,.011)
 oval(e,0xfff9da,0,0,0,.038,.045,.012)
 let iris=group(e);pupils.push(iris)
 oval(iris,0x462023,0,0,.011,.024,.032,.008)
 oval(iris,0xb15f19,0,-.017,.017,.015,.011,.002)
 oval(iris,0xfffdea,-.007,.012,.018,.009)
 oval(iris,0xfffdea,.009,.004,.018,.0037)
 oval(face,0xff8154,.132*a,-.012,.185,.032,.013,.007)
 stroke(smile,0x7e311d,.0036,[0,-.033,.22],[a*.023,-.043,.22],[a*.04,-.032,.213])
 for(let k=0;k<2;k++)stroke(face,0xffef9b,.0032,[a*.134,-.031-k*.013,.187],[a*.186,-.024-k*.026,.174],[a*.213,-.02-k*.033,.149])
 let tooth=make(mouth,new T.ConeGeometry(.008,.017,7),0xfff2c8,a*.026,.03,.009);tooth.rotation.z=PI
 }
 oval(face,0x97361b,0,-.017,.218,.012,.008,.005)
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
 let bark=group(wood)
 function stick(o,x,y,z,r,end,col){
 let g=make(o,new T.CylinderGeometry(r,r,end,9),col,x,y,z);g.rotation.z=-PI/2;return g
 }
 stick(bark,.5,0,0,.069,1,0xbd6835)
 for(let j=0;j<18;j++){
 let a=j*TAU/18
 let col=[0x642717,0x7a391e,0x9e5226,0x54251c,0x884326,0xdb8a4b][j%6]
 stick(bark,.5,.058*sin(a),.058*cos(a),.013+rnd()*.009,.97+.06*rnd(),j>5&&j<10?0xdf9649:col)
 }
 for(let j=0;j<8;j++)stick(bark,1.016+j*.0004,0,0,.067-j*.008,.008,j%2?0xebac63:0xc7853e)
 let char=group(wood);for(let j=0;j<14;j++)oval(char,j%2?0xff4211:0xffae16,-.01+rnd()*.06,.067*sin(j*TAU/14),.067*cos(j*TAU/14),.033,.022,.021)
 let starGeo=new T.BufferGeometry(),st=[],colors=[],phase=[],flakes=[]
 for(let i=0;i<93;i++){
 phase.push([rnd(),rnd(),rnd(),rnd()])
 st.push(0,0,0);colors.push(1,.6+.4*rnd(),.15+rnd()*.34)
 if(i<12)flakes.push(oval(s,i%2?0xfe4613:0xff8e1c,0,0,0,.009,.026,.006))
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
 cat.position.y=.011*sin(t*4.2)+.044*wide-.032*chomp
 cat.scale.y=1+.027*sin(t*6.1)-.05*chomp
 face.rotation.z=.03*sin(t*2.67)+(egg?-.12:log?.083:0)*wide
 mouth.scale.set(.63+.61*open,.16+1.04*open,1);mouth.visible=!!kind&&open>.045;smile.visible=!mouth.visible
 let blink=pow(max(0,cos(t*1.93)),126)
 s.updateWorldMatrix(true,true)
 let anchor=s.worldToLocal(mouth.getWorldPosition(new T.Vector3()))
 if(egg){
 let u=1-ease(e/2.07)
 shell.position.copy(anchor).add(new T.Vector3(-.56*u,.64*sqrt(u)+.023,.045))
 shell.rotation.set(1.32-u*5.14,.21+u,-.26+5.78*u)
 shell.scale.setScalar(.9-.35*ease((e-1.75)*3.5)-.55*ease((e-2.18)*2.53))
 }
 if(log){
 let u=1-ease(e/1.15)
 wood.position.copy(anchor).add(new T.Vector3(.537*u,-.328*u,.026+.14*u))
 wood.rotation.set(.22*t,-.34,-.386-.17*u+.044*sin(e*6))
 let size=cl(1-(e-1.05)/3.09+.028*sin((e-1.05)*TAU/.604))
 bark.scale.x=.707*size;wood.scale.setScalar(.92*(1-ease((e-3.84)*4.14)));char.visible=e>.888
 }
 for(let i=0;i<2;i++){
 let dest=egg?shell.position:wood.position
 let focus=kind?(egg?1-ease((e-2)*3):1-ease((e-3.77)*2)):0
 pupils[i].position.set(focus*cl(abs(dest.x)*2.54)*.012*Math.sign(dest.x)-.004*(2*i-1),focus*(egg?.012:-.009),0)
 eyes[i].scale.y=1-.93*max(chomp,blink*.96)
 }
 for(let i=0;i<crumbs.length;i++){
 let a=crumbs[i],f=phase[i],u=egg?e-2.117-f[3]*.423:((e-1.2-f[3]*.22)%.604)
 a.visible=!!kind&&u>0&&u<.594&&(egg||e<4.33)
 if(!a.visible)continue
 a.material.color.setHex(egg?0xffefd0:i%2?0xff4513:0xffbb46)
 a.position.copy(anchor);a.position.x+=u*(f[0]-.45)*(egg?1.2:2.08);a.position.y+=u*(f[1]*.97+.12)-2*u*u;a.position.z+=.05+u*f[2]*.27
 a.rotation.set(6*u,31*u,21*u)
 a.scale.set(.7,1.3,.24).multiplyScalar((1-u/.6)*(egg?1:1.04))
 }
 let pp=starGeo.attributes.position
 for(let i=0;i<phase.length;i++){
 let [a,b,c,d]=phase[i],u=(a+t*(.3+b*.56))%1,x=(c-.5)*.72+u*.088*sin(d*15+u*4),y=.056+u*(.5+d*.77),z=b*.33-.238
 pp.setXYZ(i,x,y,z)
 if(i<12){let f=flakes[i];f.position.set(x,y*.82,z);f.rotation.set(u*11,b*6+u*5,sin(14*u+a*11));f.scale.set(.012,.037,.006).multiplyScalar(max(0,sin(u*PI))**3)}
 }
 pp.needsUpdate=true;for(let fn of tails)fn(t,chomp);aura.material.opacity=.64+.076*sin(13.4*t)+.2*chomp
 }
}

