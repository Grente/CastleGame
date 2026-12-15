// The houses share the castle's static batches. Each facade has its own
// outward-facing coordinate system, with the rooms extending back along -Z.
import * as T from 'three'
export function roofLane({local,shape,box,orb,rod,cyl,ring,rand,pick},port){
 const pi=Math.PI,oak='!w674438',beam='!w896244',dark='!a342d31',iron='!a485456'
 const brass='!gdeb16f',ivory='ffedd0'
 const red=['aa3730','a93634','c54d39','a43c36','c65045','963833','b14840','d06a50']
 const ochre=['af794e','bc8350','d7a864','be8051','c7975b']
 const teal=['49746b','5b7d70','60857b','438081','466764']
 const plaster=['f3dfba','ffedce','fff3d8','fff3d8','ffe1b1']

 // Model the exposed lip as part of each tile. The arch and chipped corners
 // catch sunlight, while the black underlay shows through missing slivers.
 const tile=new T.PlaneGeometry(1,1,3,2)
 const spots=tile.attributes.position
 for(let i=0;i<spots.count;i++){
  const x=spots.getX(i),edge=i%4===0||i%4===3
  spots.setXYZ(i,x,(edge?0:.16)+(i<4?.05:i<8?.66:-.16),i<4?-.5:edge?.44:.5)
 }
 tile.computeVertexNormals()
 const triangle=new T.ShapeGeometry(new T.Shape().moveTo(-.5,0).lineTo(.5,0).lineTo(0,1).closePath())
 const block=new T.BoxGeometry(),cutBlock=block.clone(),cutTile=tile.clone()
 // The batcher consumes each panel immediately, so only two scratch meshes
 // are needed to mitre the whole street. Leave the porch rectangular.
 function panel(fit,x,y,z,w,h,d,col,base=block){
  if(!fit)return shape(base,[x,y,z],[w,h,d],col)
  const cut=base===tile?cutTile:cutBlock
  const src=base.attributes.position,dst=cut.attributes.position
  for(let i=0;i<src.count;i++){
   const py=y+h*src.getY(i),pz=z+d*src.getZ(i)
   dst.setXYZ(i,fit(x+w*src.getX(i),py,pz),py,pz)
  }
  cut.computeVertexNormals()
  shape(cut,[0,0,0],[1,1,1],col)
 }
 const archShape=new T.Shape().moveTo(-.5,-.5).lineTo(.5,-.5).lineTo(.5,.3)
 archShape.quadraticCurveTo(.5,.5,0,.5).quadraticCurveTo(-.5,.5,-.5,.3).closePath()
 const arch=new T.ShapeGeometry(archShape,4)
 for(let i=0;i<arch.attributes.uv.count;i++){
  const uv=arch.attributes.uv
  uv.setXY(i,uv.getX(i)+.5,uv.getY(i)+.5)
 }
 function casement(x,y,z,w,h,frame=oak){
  const glass=pick(['!l75969a','!l596c76','!l6a7a84','!l819394'])
  shape(arch,[x,y,z+.015],[w+.08,h+.085,1],frame)
  shape(arch,[x,y,z+.018],[w+.021,h+.035,1],dark)
  shape(arch,[x,y,z+.021],[w-.043,h-.028,1],glass)
  box(x,y+.16*h,z+.038,w+.013,.033,.043,dark)
  if(w>.26)box(x,y,z+.036,.028,h,.04,dark)
  box(x,y-h*.5-.033,z+.048,w+.126,.06,.139,beam)
 }
 function dormer(x,h,rise,d,w,top){
  // End the shallow dormer at the tile pitch and below the projecting
  // boiler rim. A flashing lip closes the sill on the curved tile tops.
  const depth=(top+.055)*d*.5/rise
  local(x,h+.045,.009,0,0,.018-rand()*.036,()=>{
   box(0,top*.47,-depth*.5,w,top*1.12,depth,ivory)
   box(0,top*.55,.017,w*.76,top*.83,.055,oak)
   box(0,top*.54,.05,w*.58,top*.71,.028,'!l606f78')
   box(0,top*.55,.076,.028,top*.8,.034,beam)
   box(0,.014,.035,w+.064,.055,.14,iron)
   for(const s of [-1,1])box(s*w*.5,top*.464,-depth*.49,.044,top*1.064,depth,red[1])
   box(0,top+.031,-depth*.44,w+.12,.056,depth+.14,pick(red),[.033,0,0])
   box(0,top+.009,.09,w+.13,.043,.068,ivory)
  })
 }
 // Lay the same overlapping, staggered courses on the houses and the porch.
 function tileSlope(span,len,tiles=red,fit){
  panel(fit,0,-.038,len*.5,span,.103,len,oak)
  const cols=Math.ceil(span/.222),rows=Math.ceil(len/.252)
  const tw=span/cols,td=len/rows
  for(let j=0;j<rows;j++){
   const stagger=j%2*.5
   for(let i=0;i<cols+stagger;i++){
    const x0=Math.max(0,i-stagger),x1=Math.min(cols,i+1-stagger)
    panel(fit,((x0+x1)*tw-span)*.5,.024+.008*rand(),(j+.48)*td+.012*rand(),
      (x1-x0)*tw*.989,.052+.017*rand(),td+.033,pick(tiles),tile)
   }
  }
  for(const end of [-1,1])panel(fit,end*(span*.5-.034),-.003,len*.5,.068,.152,len+.026,beam)
 }
 function roof(w,h,d,rise,tiles,joint){
  const pitch=Math.atan2(rise,d*.5),len=Math.hypot(d*.5,rise)+.195,span=w+.34
  const cp=Math.cos(pitch),sp=Math.sin(pitch)
  for(const s of [-1,1]){
   const gable=triangle.clone().scale(d,rise,1).rotateY(s*pi/2).translate(s*w*.5,h,-d*.5)
   if(joint){
    const pos=gable.attributes.position
    for(let i=0;i<pos.count;i++)pos.setX(i,joint(s*.5,pos.getY(i),pos.getZ(i))-s*.006)
    gable.computeVertexNormals()
   }
   shape(gable,[0,0,0],[1,1,1],pick(plaster))
   local(0,h+rise,-d*.5,pitch,s===1?0:pi,0,()=>{
    const fit=joint&&((x,y,z)=>s*joint(s*x/span,h+rise+cp*y-sp*z,-d*.5+s*(sp*y+cp*z)))
    tileSlope(span,len,tiles,fit)
    for(let x=-w*.47;x<=w*.49;x+=.39)panel(fit,x,-.13,len-.246,.066,.096,.438,oak)
    panel(fit,0,-.084,len-.018,span,.109,.102,beam)
    const end=x=>[fit?fit(x,-.086,len+.049):x,-.086,len+.049]
    rod(end(-span*.5),end(span*.5),.042,iron,.042,7)
   })
  }
  const ridge=s=>[joint?joint(s*.5,h+rise+.046,-d*.5):s*span*.5,h+rise+.046,-d*.5]
  rod(ridge(-1),ridge(1),.089,tiles[1],.084,9)
 }
 // Diagonal knee braces and closely spaced joists carry each projecting room.
 function platform(w,d,fit){
  panel(fit,0,-.08,-d*.5,w,.158,d+.1,oak)
  panel(fit,0,-.042,.053,w,.063,.058,beam)
  panel(fit,0,-.698,-.815,w-.086,.136,.158,oak)
  const beams=Math.ceil(w/.54)
  for(let i=0;i<=beams;i++){
   const x=(i/beams-.5)*(w-.22)
   panel(fit,x,-.195,-d*.5+.067,.112,.118,d+.05,beam)
   panel(fit,x,-.195,.087,.126,.132,.092,iron)
   rod([fit(x,-.18,.024),-.18,.024],[fit(x,-.69,-.813),-.69,-.813],.077,oak,.077,4)
   panel(fit,x,-.432,-.797,.094,.564,.093,beam)
  }
 }
 // Walk the shared front corners in order from the port balcony.
 const corners=[
  [-4.013,1.084],[-3.109,2.437],[-.582,3.108],[.294,3.024],
  [2.729,2.286],[3.756,1.079],[3.871,-1.044],[2.391,-2.357],
  [1.055,-2.631],[-1.337,-2.827],[-3.287,-1.784],[-4.031,-.694]
 ]
 // The vertical bisector of each street corner is shared by the two houses.
 // Compensate for each facade's roll before applying the cut in local space.
 const heading=corners.map(([x,z],i)=>{
  const [bx,bz]=corners[(i+1)%corners.length]
  return Math.atan2(z-bz,bx-x)
 })
 const mitre=heading.map((a,i)=>Math.tan((a-heading[(i+heading.length-1)%heading.length])*.5))
 function room(i,y,tilt,h,d,rise,n,wall,tiles,dormers=[],bay=-1){
  const [ax,az]=corners[i],[bx,bz]=corners[(i+1)%corners.length]
  const yaw=heading[i],w=Math.hypot(ax-bx,az-bz),st=Math.sin(tilt),ct=Math.cos(tilt)
  const x=(ax+bx)/2+Math.cos(yaw)*st*h*.5,z=(az+bz)/2-Math.sin(yaw)*st*h*.5
  const left=mitre[i],right=mitre[(i+1)%corners.length]
  const joint=(u,y,z)=>(u*w+((u-.5)*left+(u+.5)*right)*z+st*(y-h*.5))/ct
  const fit=(x,y,z)=>joint(x/w,y,z)
  local(x,y,z,0,yaw,tilt,()=>{
   platform(w,d,fit)
   panel(fit,0,h*.5,-d*.5,w,h,d,wall)
   panel(fit,0,h-.067,0,w,.132,.116,oak)
   for(const s of [-1,1]){
    panel(fit,s*(w*.5-.04),h*.5,.007,.08,h+.111,.112,beam)
    panel(fit,s*(w*.5-.043),h-.059,-d*.5,.085,.111,d,oak)
   }
   const span=(w-.11)/n
   // The wheel occupies both central lights. Its recessed backing seats in
   // the plaster and clears the top beam, the eaves and the projecting bay.
   const wheel=i===1,passage=i===4?1:i===5?0:-1,balcony=i===11
   if(wheel)port(0,.587,.084,.438,0,true)
   for(let k=0;k<n;k++){
    if(k===passage||wheel&&(k===1||k===2))continue
    const u=(k+.5-n*.5)*span
    if(k&&k%2===0)box(u-span*.5,h*.48,.01,.062,h,.079,beam)
    const wh=h*(.425+rand()*.105)*(balcony?.81:1),ww=Math.min(.403,span*.503)
    if(k===bay){
     const bw=span*.91
     box(u,h*.457,.102,bw,h*.728,.252,beam)
     box(u,h*.804,.14,bw+.042,.073,.329,oak,[.069,0,0])
     casement(u,h*.464,.23,ww,Math.min(wh+.047,h*.52))
     for(const s of [-1,1]){
      const x=u+bw*.386*s
      rod([x,.017,.024],[x,h*.093,.189],.033,iron,.033,6)
     }
    }else{
     const middle=h*(balcony?.577:.518)
     casement(u,middle,.001,ww,wh)
     if(k===1&&span>.79){
      for(const s of [-1,1]){
       box(u+s*ww*.758,middle,.054,ww*.298,wh,.034,'618176',[0,-s*.34,0])
       for(const k of [-1,1])box(u+s*ww*.758,middle+wh*.343*k,.076,ww*.328,.031,.028,iron)
      }
     }
    }
   }
   roof(w,h,d,rise,tiles,joint)
   for(const u of dormers)dormer(u,h,rise,d,.405+rand()*.079,i===8?.306:wheel?.339:.48)
  })
 }
 // Uneven eaves across the bow, with a small ochre passage between houses.
 room(0,5.55,.028,1.18,1.47,.624,2,'f2d197',ochre)
 room(1,5.45,.073,1.40,2.08,.774,4,'fff4dd',red,[-.65,.452],3)
 room(2,5.58,.023,1.55,1.64,.578,1,'dfbe84',ochre)
 room(3,5.51,-.066,1.39,1.786,.751,3,'fff3d9',red,[.39])
 room(4,5.45,-.063,1.226,1.49,.704,2,'fce8c6',red)
 // Turn the narrow street round the boiler, continuing to the stern.
 room(5,5.388,.012,1.174,1.451,.625,2,'edcd9d',ochre)
 room(6,5.473,.056,1.37,1.804,.76,3,'fff2d0',red,[-.272])
 room(7,5.535,.014,1.29,1.442,.473,2,'eed3b2',teal)
 room(8,5.376,-.044,1.522,1.95,.797,3,'ffe8c1',red,[-.817],1)
 room(9,5.464,.037,1.19,1.586,.624,3,'f4d696',ochre)
 room(10,5.382,-.069,1.289,1.55,.492,2,'faeccf',red)
 room(11,5.451,.041,1.173,1.256,.473,2,'e3c19e',teal)

 // A covered passage to a tiny lookout, supported by a rose-coloured bay.
 local(3.904,4.74,1.532,0,.38,-.072,()=>{
  box(0,.479,-.658,1.529,1.011,1.32,'cf816a')
  box(0,.018,-.648,1.607,.153,1.419,'934e43')
  cyl(0,-.197,-.644,.398,.294,iron,.625,9)
  for(let i=-1;i<=1;i++)casement(i*.455,.524,.008,.238,.572)
  for(const u of [-.365,-.913])local(.766,.5,u,0,pi*.5,0,()=>casement(0,0,0,.271,.597))
 })
 local(4.164,5.7,1.235,0,.304,-.065,()=>{
  // The passage stops at the turret's near face. A short neck under the
  // eaves joins the two walls without cutting through its window panes.
  box(-.034,.292,-.379,1.193,.609,.758,'eddcbb')
  box(-.034,.023,-.38,1.226,.109,.819,oak)
  box(.625,.273,-.201,.188,.493,.244,oak)
  for(const s of [-1,1])for(const x of s===1?[.362]:[-.056,.362]){
   local(x,.315,s===1?0:-.758,0,s===1?0:pi,0,()=>casement(0,0,0,.174,.306))
  }
  roof(1.293,.594,.758,.277,red,u=>u*1.226-.034)
 })
 local(5.097,5.293,.82,.022,0,-.04,()=>{
  cyl(0,-.144,0,.241,.307,'6d7e7d',.419,10)
  cyl(0,-.319,0,.115,.116,iron,.249,10)
  cyl(0,.034,0,.443,.125,iron,.451,10)
  cyl(0,.554,0,.375,.976,'fff0ce',.387,10)
  for(let j=0;j<10;j++){
   local(0,0,0,0,(j+.5)*pi/5,0,()=>{
    box(0,.591,.371,.176,.587,.022,dark)
    box(0,.598,.39,.125,.512,.028,'!l859b97')
    box(.109,.55,.373,.049,.926,.075,beam)
   })
  }
  cyl(0,.235,0,.443,.071,ivory,.444,10)
  cyl(0,.962,0,.453,.093,oak,.481,10)
  for(let i=0;i<5;i++){
   const r=.528*(1-i/5)**1.23
   cyl(0,1.093+i*.126,0,r,.146,red[(i*3+2)%red.length],r*.841-.041,10)
  }
  cyl(0,1.706,0,.131,.233,iron,.031,8)
  orb(0,1.87,0,.058,brass)
  rod([0,-.366,0],[0,-.982,0],.013,dark,.013,6)
  ring(0,-1.02,0,.054,.014,iron,undefined,8)
  cyl(0,-1.123,0,.142,.103,iron,.044,6)
  cyl(0,-1.282,0,.074,.226,'!tffdda1',.126,6)
  for(const s of [-1,1])rod([s*.119,-1.172,0],[s*.078,-1.395,0],.014,dark,.014,5)
  cyl(0,-1.418,0,.047,.073,dark,.096,6)
 })
 return tileSlope
}
