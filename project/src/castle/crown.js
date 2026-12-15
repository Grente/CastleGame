// The iron cap shares the chassis' material batches, including the night glass.
import * as T from 'three'
export function crown({local,shape,box,orb,rod,cyl,ring,disk,rand,pick}){
 const {sin,cos,PI,sqrt}=Math,tau=2*PI,flat=[PI/2,0,0],one=[1,1,1]
 const seam='!a222632',iron='!a3a4650',gunmetal='485967',blue='58717b',tin='9ca8a6'
 const bone='ede4c8',ivory='fff3d1',oxide='936352',red='a43935'
 const R=2.83,H=2.61,D=2.46
 const bolt=new T.IcosahedronGeometry(1)
 function rivet(x,y,z,r,color){
  shape(bolt,[x,y,z],[r,r,r],color)
 }

 local(-.83,8.04,-.1,0,0,0,()=>{
  // Stagger the gores around the two sight glasses. The recessed undercoat
  // shows through as a fine dark joint between sheets.
  shape(new T.SphereGeometry(.996,48,18,0,tau,0,2.1),[0,0,0],[R,H,D],seam)
  const belts=[
   [0,.5,6,.27,['9faeac','91a2a7','9babb1']],
   [.5,1.14,10,-.44,['82969e','85999d','7a9199','8199a1']],
   [1.14,1.85,12,-.2,['495b6a','566875','5a6d78']]
  ]
  for(const [top,end,count,shift,palette] of belts){
   const arc=tau/count
   for(let i=0;i<count;i++){
    const a=i*arc+shift,r=1.003+rand()*.005
    const panel=new T.SphereGeometry(r,7,6,PI/2+a+.002,arc-.005,top,end-top-.005)
    shape(panel,[0,0,0],[R,H,D],pick(palette))
    for(let j=0;j<7;j++){
     const t=j<4?end-.045:top+(end-top)*(j-3)*.25
     const angle=a+(j<4?(j+.23)*arc/4:.027)
     const x=r*R*sin(t)*sin(angle),y=r*H*cos(t),z=r*D*sin(t)*cos(angle)
     if(y<.37||z>0&&((x-.17)**2+(y-1.44)**2<.74||((x+1.93)*1.2)**2+(y-1)**2<.48))continue
     // Clear the hatch gasket, mast foot and the service deck's mounting pads.
     if(Math.hypot(x-.14,z+.21)<.65||Math.hypot(x+1.58,z+.21)<.26||
        (y<1.82&&Math.hypot(x-2.46,z+.24)<.9))continue
     rivet(x,y,z,j===0?.069:.052,j===0?tin:gunmetal)
    }
   }
  }
  // A flared seat sunk into the curved hull, a shadowed bore and a
  // rolled, worn enamel lip. Both apertures are deep when seen in profile.
  function sight(x,y,r,yaw,tilt){
   const z=D*sqrt(1-(x/R)**2-(y/H)**2)
   // Lift the entire flange along its axis so even the lower bolts clear the
   // curved plates. Only the tapered black socket runs back into the cap.
   const lift=.174*r,reach=lift*cos(tilt)
   local(x+reach*sin(yaw),y+lift*sin(tilt),z+reach*cos(yaw),-tilt,yaw,0,()=>{
    const tube=(back,front,start,end,col)=>{
     shape(new T.CylinderGeometry(front*r,back*r,(end-start)*r,32,1,true),
           [0,0,(start+end)*.5*r],one,col,flat)
    }
    tube(1.42,1.28,-1.2,.14,seam)
    tube(1.28,1.14,.14,.24,gunmetal)
    tube(1.14,.98,.24,.26,iron)
    tube(.99,.94,.258,.696,blue)
    tube(.68,.67,.32,.71,'1e2730')
    disk(0,0,r*.368,.738*r,.056*r,'!a060d17',32)
    ring(0,0,.33*r,1.009*r,.048*r,iron)
    ring(0,0,.624*r,.955*r,.086*r,iron)
    ring(0,0,.692*r,.827*r,.166*r,bone,undefined,32)
    for(let i=0;i<12;i++){
     const x=r*sin(i*tau/12),y=r*cos(i*tau/12)
     rivet(x*1.19,y*1.19,.205*r,.089*r,tin)
     if(i%2===0)rivet(.84*x,.84*y,.842*r,.047*r,oxide)
    }
   })
  }
  sight(.17,1.44,.563,.026,.258)
  sight(-1.93,1.03,.487,-.654,.181)

  // Broken ivory bulwark. The outer plate, inner return and cap all
  // follow the same ellipse; cut-outs go all the way through the rim.
  local(0,0,0,-.018,0,.064,()=>{
   const rx=3.12,rz=2.83,underside='3a4650'
   function band(a,b,y,h,col,r=1){
    const seg=Math.ceil((b-a)*22)
    const face=new T.CylinderGeometry(r,r,1,seg,1,true,a,b-a)
    shape(face,[0,y+h/2,0],[rx,h,rz],col)
   }
   function rim(a,b,y,col,inner=.96,outer=1){
    const cap=new T.RingGeometry(inner,outer,Math.ceil((b-a)*22),1,a-PI/2,b-a)
    shape(cap,[0,y,0],[rx,rz,1],col,[-PI/2,0,0])
   }
   // A radial face matches the exact inside and outside radii at each cut.
   const endFace=new T.PlaneGeometry(1,1)
   function edge(t,low,high){
    const x=rx*sin(t),z=rz*cos(t)
    shape(endFace,[.98*x,(low+high)*.5,.98*z],[.04*Math.hypot(x,z),high-low,1],'a48672',[0,Math.atan2(-z,x),0])
   }
   band(0,tau,-.62,.34,iron,.969)
   band(0,tau,-.53,.075,gunmetal,.982)
   for(const y of [-.53,-.455])rim(0,tau,y,gunmetal,.969,.982)
   rim(0,tau,-.62,underside,.79,.969)
   const n=18,step=tau/n
   for(let i=0;i<n;i++){
    const start=i*step-.16,end=start+step-.002
    const color=pick(['e5d9c1','ded6c0','f2e8d0','e5ddc6'])
    const high=.52+rand()*.045
    const cuts=i===0||i===5||i===12||i===16?[[.061,high-.187],[end-start,high]]:
               i===17||i===7?[[.227,high],[.292,high-.106],[end-start,high]]:[[end-start,high]]
    let a=start,last=-.37
    for(const [offset,y] of cuts){
     const b=start+offset
     band(a,b,-.37,y+.37,color)
     band(a,b,-.37,y+.37,'8d8174',.96)
     rim(a,b,y,ivory)
     rim(a,b,-.37,underside,.96)
     edge(a,Math.min(last,y),Math.max(last,y))
     a=b;last=y
    }
    edge(end,-.37,last)
    const t=start+.026
    for(const y of [-.31,.244])rivet(rx*sin(t),y,rz*cos(t),.031,'6f635d')
    if(i%3===1){
     const clip=cuts[0][1]<high?start+.089:t
     box(rx*sin(clip),high-.118,rz*cos(clip),.065,.224,.062,iron,[0,clip,0])
    }
    if(i%2===0){
     const a=start+step*.5
     // Brace the underside back into the curved plate, clear of the roof tiles.
     rod([rx*.738*sin(a),-.822,rz*.738*cos(a)],[rx*.92*sin(a),-.568,rz*.92*cos(a)],.079,iron,.106,6)
    }
   }
  })
  // A rear ventilator and a low round access cover on the summit.
  local(-.19,1.21,-2.12,-.36,PI,0,()=>{
   box(0,0,0,1.31,.71,.37,gunmetal)
   box(0,0,.19,1.16,.6,.04,seam)
   for(let i=-2;i<=2;i++)box(0,.116*i,.23,1.06,.063,.13,blue,[.31,0,0])
  })
  cyl(.14,2.53,-.21,.57,.218,iron,.52,24)
  cyl(.14,2.656,-.21,.483,.086,blue,.43,24)
  for(let i=0;i<8;i++)rivet(.14+.39*sin(i*PI/4),2.696,-.21+.39*cos(i*PI/4),.045,tin)
 })

 // Mast and crank, cantilevered over the port side of the cap.
 local(-2.41,10.06,-.31,0,-.16,.042,()=>{
  cyl(0,.078,0,.19,.49,gunmetal,.13,10)
  cyl(0,.415,0,.118,.27,tin,.093,10)
  for(const y of [.292,.42])cyl(0,y,0,.177,.093,iron,.164,10)
  local(-.53,.624,0,0,0,-.105,()=>{
   box(0,0,0,1.46,.108,.36,tin)
   box(0,-.07,0,1.39,.043,.32,iron)
   for(const z of [-.149,.149]){
    rod([.56,-.326,z*.38],[-.636,-.091,z],.056,blue,.028,6)
    rod([-.688,.224,z],[.686,.224,z],.022,iron)
    for(let i=-3;i<=3;i++)box(i*.223,.122,z,.023,.226,.023,iron)
   }
  })
  const mast=-.233
  cyl(mast,1.24,0,.085,1.29,bone,.074,10)
  cyl(mast,1.116,0,.091,.082,blue)
  rod([mast,1.13,0],[.9,1.19,0],.044,iron,.026)
  rod([.9,1.19,0],[.9,1.48,0],.037,tin)
  rod([.9,1.48,0],[1.15,1.48,0],.034,tin)
  cyl(1.17,1.519,0,.053,.176,oxide)
  // The open lower gallery reveals the mast under the lookout.
  local(mast,1.62,0,0,-.35,0,()=>{
   cyl(0,0,0,.43,.11,blue,.58,12)
   cyl(0,.128,0,.46,.22,seam,.51,12)
   cyl(0,.532,0,.584,.625,bone,.635,12)
   cyl(0,.842,0,.63,.054,iron,.605,12)
   cyl(0,.919,0,.628,.128,ivory,.192,12)
   ring(0,1.003,0,.07,.018,iron,undefined,10)
   for(let i=0;i<12;i++)local(0,0,0,0,(i+.5)*tau/12,0,()=>{
    box(0,.134,.51,.088,.181,.067,i%2?blue:tin)
    if(i%3!==1){
     box(0,.561,.595,.163,.192,.036,seam,[-.078,0,0])
     box(0,.456,.595,.207,.026,.064,tin)
    }else rivet(0,.77,.605,.025,oxide)
   })
  })
 })

 // A crooked red skylight and the circular maintenance deck beside it.
 local(.743,9.84,.965,-.144,.86,.157,()=>{
  box(0,0,0,.824,.859,.923,red)
  box(0,.436,0,.899,.069,1.032,'bd473c')
  for(const x of [-.437,.437])box(x,.441,0,.033,.095,1.071,'783c39')
  box(0,.02,.463,.718,.735,.04,seam)
  box(0,.026,.487,.621,.61,.026,'!l657077')
  for(const s of [-1,1]){
   box(.38*s,.008,.511,.071,.88,.076,bone)
   box(0,.395*s,.511,.812,.071,.076,ivory)
  }
  box(0,0,.518,.047,.735,.046,iron)
  box(0,-.45,.489,1.039,.077,.738,iron)
  rod([-.487,-.053,.832],[.487,-.053,.832],.029,bone)
  for(const x of [-.48,0,.48])rod([x,-.411,.832],[x,-.053,.832],.021,tin)
 })
 local(1.632,9.64,-.338,0,0,-.1,()=>{
  cyl(0,-.639,0,.496,1.24,gunmetal,.55,18)
  cyl(0,-.051,0,.742,.185,tin,.805,24)
  cyl(0,.044,0,.816,.06,iron,.816,24)
  // Stop the rail at two end posts on the exposed side of the balcony.
  const start=-.29,arc=3.96
  for(const [h,r,col] of [[.402,.036,ivory],[.169,.026,tin]]){
   const rail=new T.TorusGeometry(.753,r,6,20,arc).rotateZ(start-PI/2)
   shape(rail,[0,h,0],one,col,[-PI/2,0,0])
  }
  for(let i=0;i<=8;i++)local(0,0,0,0,start+i*arc/8,0,()=>{
   const end=i===0||i===8
   cyl(0,.23,.753,end?.037:.026,.337,tin,undefined,8)
   if(end)orb(0,.402,.753,.049,ivory)
   if(i%2===1)rod([0,-.105,.638],[0,-.76,.504],.078,blue,.051,6)
  })
  cyl(0,.318,0,.236,.57,blue,.2,16)
  cyl(0,.604,0,.238,.091,iron,.234,16)
  cyl(0,.878,0,.206,.478,'b7a281',.274,16)
  cyl(0,1.14,0,.289,.074,iron,.283,16)
  cyl(0,1.182,0,.229,.026,seam,.221,16)
 })
}
