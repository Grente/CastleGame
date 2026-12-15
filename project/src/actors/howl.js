import * as T from 'three'
import packed from './howl.bin'
import atlas from './howl.webp'
import {howl} from '../story/errands.js'
import {hair} from './hair.js'

// The lids follow the curve of the supplied eyeballs. Closing them reveals
// the underlying face, so the skin still matches the lighting in the room.
function eyes(){
 return new T.ShaderMaterial({
  side:T.DoubleSide,
  uniforms:{blink:{value:0},gaze:{value:0},light:{value:1}},
  vertexShader:`
   #include <common>
   #include <skinning_pars_vertex>
   varying vec2 point;
   varying float side;
   void main(){
    point=(uv*2.-1.)*vec2(1.,.60);
    side=sign(position.x);
    #include <skinbase_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    #include <project_vertex>
   }`,
  fragmentShader:`
   uniform float blink,gaze,light;
   varying vec2 point;
   varying float side;
   void main(){
    float x=point.x*side;
    float curve=max(0.,1.-x*x);
    float seam=.067*x-.09*curve;
    float top=seam+(.425+.043*x)*pow(curve,.74)*(1.-blink);
    float bottom=seam-(.183-.035*x)*pow(curve,.82)*(1.-blink);
    float y=point.y;
    float edge=min(.11,fwidth(y)*.55);
    float width=(.068+.034*x)*sqrt(curve);
    if(y>top+width || y<bottom-.026*curve || curve<.001)discard;
    vec2 v=point-vec2(gaze-side*.044,.045);
    float r=length(v);
    vec3 white=mix(vec3(.4,.31,.27),vec3(.85,.81,.71),curve);
    vec3 iris=mix(vec3(.028,.25,.33),vec3(.009,.026,.071),smoothstep(-.25,.19,v.y));
    iris+=.035*vec3(.1,.8,1.)*sin(atan(v.y,v.x)*27.)*smoothstep(.22,.46,r);
    iris=mix(iris,vec3(.008,.026,.057),smoothstep(.39,.485,r));
    iris=mix(vec3(.004,.01,.024),iris,smoothstep(.224-edge,.24+edge,r));
    vec3 eye=mix(iris,white,smoothstep(.47-edge,.48+edge,r));
    eye*=.56+.44*smoothstep(0.,.24,top-y);
    float glint=1.-smoothstep(.054-edge,.083+edge,length(v-vec2(-.136,.083)));
    float sparkle=1.-smoothstep(.016,.055+edge,length(v-vec2(.15,-.16)));
    eye=mix(eye,vec3(1.,.977,.92),max(glint,.68*sparkle));
    eye=mix(vec3(.24,.115,.07),eye,smoothstep(-.02-edge,.022+edge,y-bottom));
    eye=mix(eye,vec3(.056,.025,.023),smoothstep(-.028-edge,edge,y-top));
    gl_FragColor=vec4(eye*light,1.);
    #include <colorspace_fragment>
   }`
 })
}

// Repair the lip surface in millimetres around the mouth centre. Both
// sides of a UV seam use the same curvature.
function smoothLips(pos,normals,k){
 let x=pos[k]*1000,y=pos[k+1]*1000-1691
 const z=pos[k+2]*1000
 const amount=1-T.MathUtils.smoothstep(Math.hypot(x/36,y/17,(z-124)/22),.65,1)
 if(!amount)return
 // The scan folds one vertex under the left corner. Put it back inside
 // the triangle formed by its neighbours, even when the head turns.
 if(normals[k+2]<0&&Math.abs(x+18)<3&&Math.abs(y+5)<2){
  x=-14.8125;y=-4.667
  pos[k]=x*.001
 }
 // Align the three existing rings of the scan with the smile. Sculpt
 // the peaks and the recess in the face itself, under the same skinning.
 const u=Math.abs(x)/21,fade=1-T.MathUtils.smoothstep(u,.15,1)
 const bell=t=>Math.exp(-t*t)
 y+=amount*((1.35+.6*u)*bell(y/6)+.8*fade*bell((y+5)/1.9))
 pos[k+1]=(1691+y)*.001
 const h=y-2.55*u*u
 const top=h-2.2,bottom=h+3.62
 const upper=1.7*bell(top/2.1),lower=2.25*bell(bottom/2.55),groove=.95*bell(h/1.1)
 const depth=fade*(upper+lower-groove)
 pos[k+2]=(T.MathUtils.lerp(z,129-.017*x*x+.29*y-.006*y*y,amount*.9)+depth)*.001
 // Soften the slope across the crease for the room's moving light.
 const nx=.027*x+.005*x*depth
 const ny=-.21+.016*y+fade*(.25*top*upper+.17*bottom*lower-.53*h*groove)
 const s=127/Math.hypot(nx,ny,1)
 normals[k]=Math.round(T.MathUtils.lerp(normals[k],nx*s,amount))
 normals[k+1]=Math.round(T.MathUtils.lerp(normals[k+1],ny*s,amount))
 normals[k+2]=Math.round(T.MathUtils.lerp(normals[k+2],s,amount))
}

// See scripts/export-howl.py. Each 14-byte vertex holds position, UV,
// normal and neck weight. The two materials share one rig.
function character(){
 const bytes=new DataView(packed.buffer,packed.byteOffset,packed.byteLength)
 const count=bytes.getUint32(0,true),cloth=bytes.getUint32(4,true)
 const pos=new Float32Array(count*3),uv=new Uint16Array(count*2)
 const normals=new Int8Array(count*3)
 const joints=new Uint8Array(count*4),weights=new Float32Array(count*4)
 // Feather out atlas bleed across the cheeks and turned-up white collar.
 // Bind-pose coordinates keep the retouching in place as the head turns.
 const retouch=new Float32Array(count*2)
 const fade=(u,v,w)=>1-T.MathUtils.smoothstep(Math.hypot(u,v,w),.53,1)
 for(let i=0,k=8;i<count;i++,k+=14){
  for(let axis=0;axis<3;axis++){
   pos[3*i+axis]=bytes.getInt16(k+axis*2,true)/16000
   normals[3*i+axis]=bytes.getInt8(k+10+axis)
  }
  uv[2*i]=bytes.getUint16(k+6,true)
  uv[2*i+1]=bytes.getUint16(k+8,true)
  const x=Math.abs(pos[3*i]),y=pos[3*i+1],z=pos[3*i+2]
  if(y>1.52){
   retouch[2*i]=fade((x-.049)/.036,(y-1.714)/.039,(z-.104)/.032)
   retouch[2*i+1]=fade((x-.072)/.045,(y-1.609)/.088,(z-.05)/.067)
  }
  const upper=T.MathUtils.smoothstep(y,.98,1.44)
  let head=packed[k+13]/255
  if(x<.054&&y>1.635&&y<1.71&&z>.068){
   smoothLips(pos,normals,3*i)
   // Both lips follow the skull. Ease back to the neck weights below
   // the lower lip so it does not fold when Howl nods and turns.
   const smooth=T.MathUtils.smoothstep
   const follow=smooth(y,1.635,1.673)*smooth(z,.068,.10)*(1-smooth(x,.039,.054))
   head=T.MathUtils.lerp(head,1,follow)
  }
  joints[4*i+1]=1;joints[4*i+2]=2
  weights[4*i]=1-upper;weights[4*i+1]=upper*(1-head);weights[4*i+2]=upper*head
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(pos,3))
 geo.setAttribute('normal',new T.BufferAttribute(normals,3,true))
 geo.setAttribute('uv',new T.BufferAttribute(uv,2,true))
 geo.setAttribute('skinIndex',new T.BufferAttribute(joints,4))
 geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
 geo.setAttribute('retouch',new T.BufferAttribute(retouch,2))
 geo.setIndex(new T.BufferAttribute(new Uint16Array(packed.buffer,packed.byteOffset+8+14*count),1))
 geo.addGroup(0,cloth,0)
 geo.addGroup(cloth,geo.index.count-cloth,1)
 const map=new T.TextureLoader().load(atlas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 const fabric=new T.MeshLambertMaterial({map,emissive:0xffffff})
 fabric.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 retouch; varying vec2 finishMask; varying vec3 lipPoint;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nfinishMask=retouch;\nlipPoint=position*1000.-vec3(0.,1691.,124.);')
  shader.fragmentShader='varying vec2 finishMask; varying vec3 lipPoint;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 tint=diffuseColor.rgb;
    float cheek=finishMask.x*(1.-smoothstep(.34,.53,tint.g));
    float collar=finishMask.y*(1.-smoothstep(.26,.51,tint.r-tint.g));
    tint=mix(tint,max(tint,vec3(.86,.53,.34)),cheek);
    // A shallow cupid's bow and two softly lit planes across the UV seam.
    float mask=1.-smoothstep(.68,1.,length(lipPoint/vec3(38.,16.,22.)));
    float u=abs(lipPoint.x)/21.;
    float aa=clamp(.55*fwidth(lipPoint.y),.22,2.8);
    if(mask>0.){
     float bow=exp(-65.*(u-.23)*(u-.23));
     float h=lipPoint.y-2.55*u*u-.36*bow+.31*exp(-96.*u*u);
     float fade=1.-smoothstep(.69,1.05,u);
     float upper=1.-smoothstep(.24,1.,length(vec2(u,(h-1.1)/(2.95+1.05*bow))));
     float lower=1.-smoothstep(.35,1.,length(vec2(u*1.18,(h+2.45)/3.45)));
     float shadow=1.-smoothstep(.12,1.,length(vec2(u*1.6,(h+6.3)/2.65)));
     float shine=1.-smoothstep(.05,1.,length(vec2((lipPoint.x+1.7)/7.2,(h+2.65)/1.56)));
     vec3 skin=vec3(.946,.678,.49);
     skin=mix(skin,vec3(.62,.315,.245),upper*.75);
     skin=mix(skin,vec3(.87,.45,.345),lower*.79);
     skin*=1.-.27*shadow;
     skin+=vec3(.21,.245,.22)*shine;
     float width=.37+.21*bow+.24*smoothstep(.30,.72,u);
     float crease=1.-smoothstep(width-aa,width+aa,abs(h));
     float hollow=1.-smoothstep(.1,2.2,abs(h));
     skin=mix(skin,vec3(.107,.043,.039),fade*(.41*hollow+(.37+.16*smoothstep(.06,.45,u))*crease));
     tint=mix(tint,skin,mask);
    }
    diffuseColor.rgb=mix(tint,vec3(.94,.89,.83),collar);
   `)
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=diffuseColor.rgb;')
 }
 const face=eyes()
 const model=new T.SkinnedMesh(geo,[fabric,face])
 const hips=new T.Bone(),spine=new T.Bone(),head=new T.Bone()
 model.add(hips);hips.add(spine);spine.add(head)
 spine.position.y=1.16;head.position.y=.5
 model.bind(new T.Skeleton([hips,spine,head]))
 hair(head)
 model.castShadow=true
 const root=new T.Group()
 root.add(model)
 root.position.set(howl.x,.015,howl.z)
 root.rotation.y=-.6
 // A soft contact shadow stays under the boots when the sun goes down.
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=64
 const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32)
 gradient.addColorStop(0,'rgba(35,14,14,.7)')
 gradient.addColorStop(1,'rgba(35,14,14,0)')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64)
 const shade=new T.Mesh(new T.PlaneGeometry(.95,.72),new T.MeshBasicMaterial({
  map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false
 }))
 shade.rotation.x=-Math.PI/2;shade.position.z=.04
 root.add(shade)
 return {root,spine,head,fabric,expression:face.uniforms}
}

export function resident(hall,g){
 let actor,previous=0,turn=0
 return {
  get visible(){return !!actor?.root.visible},
  update(t,night){
   const plot=g.story
   // Defer geometry expansion and texture decoding until the return trip.
   if(!actor){
    if(plot.s.step!==7||plot.s.homecoming<2)return
    actor=character()
    hall.add(actor.root)
   }
   const {root,spine,head,fabric,expression}=actor
   const arrival=plot.scene==='promise'
   root.visible=plot.finished&&(!arrival||plot.pageNo===2)
   if(!root.visible)return
   const speaking=arrival||plot.scene==='howl'
   const eye=g.lens.position,dx=eye.x-howl.x,dz=eye.z-howl.z
   const nearby=g.zone==='hall'&&Math.hypot(dx,dz)<3.25&&!g.modal
   const yaw=speaking?(arrival?.02:-.44)-root.rotation.y:nearby?Math.atan2(dx,dz)-root.rotation.y:0
   const target=T.MathUtils.clamp(Math.atan2(Math.sin(yaw),Math.cos(yaw)),-.52,.52)
   turn=T.MathUtils.damp(turn,target,6,Math.max(0,t-previous))
   previous=t
   const beat=(t+.21*Math.sin(t*.87))%8.6
   expression.blink.value=1-T.MathUtils.smoothstep(Math.min(Math.abs(beat-3.25),Math.abs(beat-7.02)),.01,.136)
   expression.gaze.value=.022*Math.sin(t*1.82)+.096*turn
   expression.light.value=.94-night*.29
   const breath=Math.sin(2.17*t)
   spine.rotation.set(.009*breath,.29*turn,.009*Math.sin(1.37*t))
   spine.position.y=1.16+.004*breath
   const nod=speaking?.082*Math.sin(Math.PI*Math.min(1,plot.sceneAge/1.65)):0
   head.rotation.set(.063+nod-.013*breath,.71*turn+.024*Math.sin(1.51*t),.027*Math.sin(1.17*t))
   fabric.emissiveIntensity=.23+.14*night+(arrival?.63*Math.max(0,1-plot.sceneAge):0)
  }
 }
}
