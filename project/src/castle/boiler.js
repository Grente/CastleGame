import * as T from 'three'

// The long return pipes wrap the round firebox. The short inspection rims
// follow the pipe tangent, including where the pipe curves under the hull.
export function boiler({local,shape,rod,cyl,disk,orb,ring,box,pick},port,valve){
 const {PI,sin,cos}=Math
 const iron='!a36414b',shadow='!a1f232d',oxide='4b7a75',red='954939'
 const copper='b97153',pewter='98998c',brass='!gdfbc73'
 const up=new T.Vector3(0,1,0),flat=[PI/2,0,0]
 const tube=new T.CylinderGeometry(1,1,1,12,1,true)
 function conduit(points,r,col,n=4){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  shape(new T.TubeGeometry(path,points.length*5,r,r>.21?14:8),[0,0,0],[1,1,1],col)
  for(let i=0;i<=n;i++){
   const t=.06+.88*i/n,p=path.getPointAt(t),dir=path.getTangentAt(t)
   const rotation=new T.Quaternion().setFromUnitVectors(up,dir)
   const sleeve=(size,width,color)=>shape(tube,p.toArray(),[r*size,r*width,r*size],color,rotation)
   sleeve(1.053,.48,shadow)
   sleeve(1.122,.345,i%3?pick([iron,'725049','754942']):pewter)
   if(r>.15)sleeve(1.151,.094,i%2?iron:'80564c')
  }
 }
 function intake(x,y,z,angle,tilt,r,len){
  local(x,y,z,tilt,angle,0,()=>{
   cyl(0,0,len*.5,r*1.16,len,copper,r*.89,16,flat)
   for(const t of [0,.37,.68,.91]){
    const radius=r*(1.27-.27*t)
    disk(0,0,len*t,radius,.087,t===.37?'915347':iron,16)
   }
   disk(0,0,len,.91*r,.04,shadow)
   disk(0,0,len+.024,.68*r,.03,'!a0d121a')
   ring(0,0,len+.033,.836*r,r*.142,pewter,undefined,20)
   for(let i=0;i<8;i++)orb(r*.91*cos(i*PI/4),r*.91*sin(i*PI/4),len+.068,r*.07,iron)
  })
 }
 // Round copper cheeks and a dark, recessed bank of cooling fins.
 local(-3.66,4.17,.95,.045,-.96,-.082,()=>{
  orb(.08,0,-.21,1.21,red,1.02,.92)
  // A single oval seat bridges the two cheeks. Keep all louvres inside the lip.
  shape(new T.CylinderGeometry(1,1,1,28),[-.054,-.105,.74],[.689,.35,.39],shadow,flat)
  shape(new T.TorusGeometry(1,.068,6,30),[-.054,-.105,.92],[.665,.381,.45],iron)
  for(let i=-3;i<=3;i++){
   const y=i*.097
   box(-.054,y-.105,.945,1.208*Math.sqrt(1-(y/.336)**2),.046,.072,i===3?pewter:iron,[.16,0,0])
  }
  for(const side of [-1,1]){
   orb(side*.849,.104,.413,.346,copper,.717,.474)
   for(let j=0;j<4;j++){
    const y=.296-.14*j
    if(side===1&&y>.02)continue
    orb(side*.85,y,.413+.47*Math.sqrt(1-((y-.104)/.717)**2),.042,iron)
   }
  }
  conduit([[.956,.38,.18],[.649,.582,.647],[.178,.642,.794],[-.701,.602,.902],[-1.075,.297,.358]],.208,'b26650',5)
  conduit([[-.978,-.132,.17],[-1.115,-.562,.543],[-.713,-.786,.841],[.425,-.764,.934],[.994,-.26,.341]],.17,'8e4c40',5)
  intake(.912,.315,.529,.122,-.125,.315,.668)
 })
 intake(-3.66,3.09,.83,-1.32,.11,.343,1.7)
 intake(-1.96,4.13,1.86,-.34,.16,.233,.795)
 // Scuffed rings of tubing emerge from under the lamp side of the terrace.
 for(let j=0;j<3;j++){
  const p=j*.289
  conduit([[-1.72,4.45-p,1.68],[-2.27,4.95-p,1.917],[-3.14,4.64-p,1.77],
   [-3.61,4.12-p,1.49],[-3.93,3.74-p,1.12]],.118,pick(['ac694b','7d423b','955346']),5)
 }
 for(let j=0;j<3;j++){
  const y=3.61-j*.407
  conduit([[-1.65,y+.324,1.92],[-2.01,y,2.16],[-2.88,y-.373,2.156],
    [-3.91,y-.514,1.602],[-4.37,y-.11,.748],[-3.86,y+.478,-.362]],
    j===0?.17:.146,['813937','745049','3a555e'][j],7)
 }
 // Pressure pipes and a hand valve on the lower boiler shell.
 conduit([[-1.86,3.54,2.12],[-1.85,4.22,2.144],[-1.29,4.62,2.38],[-.51,4.51,2.52],[-.27,3.31,2.525],[.37,3.14,2.22]],.126,oxide,6)
 disk(-1.66,3.22,2.165,.168,.379,iron,12)
 valve(-1.66,3.22,2.37,.196,-.16)
 for(let i=0;i<2;i++)conduit([[.11,2.61-.236*i,2.041],[-.54,2.435-.233*i,2.161],[-1.21,2.61-.22*i,2.13],[-2.06,2.996-.31*i,1.522]],.108,i?iron:'bb7352')
 // The port lookout and its paired, flared ventilators.
 for(const z of [-.04,.57])rod([-4.73,5.42,z],[-3.57,4.49,z],.076,iron)
 local(-4.64,5.46,.264,0,0,.025,()=>{
  cyl(0,-.25,0,.212,.62,iron,.661,14)
  cyl(0,.04,0,.702,.175,'537775',.746,16)
  // Stop at two posts before the casements, leaving a way onto the balcony.
  const rail=(j,h)=>[-.717*cos(j*.216),h,.717*sin(j*.216)]
  for(let j=-10;j<=10;j++){
   if(j%2===0)rod(rail(j,.081),rail(j,.553),.028,iron)
   if(Math.abs(j)===10)orb(...rail(j,.552),.056,brass)
   if(j<10)for(let h of [.232,.55])rod(rail(j,h),rail(j+1,h),h===.55?.034:.023,h===.55?pewter:iron)
  }
  for(let i=0;i<2;i++){
   const x=-.36+i*.22,z=-.159+i*.323,h=1.059+.26*i
   cyl(x,h*.51,z,.108,h,oxide,.099,9)
   cyl(x,h+.034,z,.113,.128,iron,.145,9)
   cyl(x,h+.135,z,.161,.069,'91b9aa',.161,10)
  }
 })
 // A maintenance hatch, cooling louvres and pressure lines on the far side.
 disk(-.33,4.05,-2.722,.625,.525,iron,24)
 port(-.33,4.05,-2.984,.525,PI)
 port(1.61,3.58,-3.132,.306,2.938)
 port(3.203,4.05,-.858,.357,1.913)
 for(let j=0;j<2;j++){
  const a=j*.248
  conduit([[-3.19,5.32,-.74],[-3.56,4.86,-1.22],[-3.21,4.095-a,-1.882],[-2.29,3.89-a,-2.414],[-1.62,4.708-a,-2.526],[-.43,5.126-a,-2.51]],.113,j?oxide:'956042',6)
  // Skirt the round starboard window and terminate above the moving hip.
  const dy=.277*j
  conduit([[1.45,4.93,-2.19],[2.58,4.985-dy,-1.917],[3.25,4.954-dy,-.991],
   [3.69,4.55-dy,-.031],[3.45,3.99-dy,.57],[2.835,3.932-dy,.703]],.108,j?'884b39':oxide,7)
 }
 valve(1.04,4.136,-3.138,.253,PI)
 local(-2.534,3.04,-1.902,0,-2.522,0,()=>{
  box(0,0,0,1.31,.821,.297,iron)
  box(0,0,.15,1.249,.681,.079,shadow)
  for(let i=-2;i<3;i++)box(0,.125*i,.203,1.136,.074,.164,'687878',[-.324,0,0])
  for(let s of [-1,1])for(let i of [-1,1])orb(.601*s,.36*i,.165,.036,brass)
 })
 for(let i=0;i<2;i++){
  const a=.286*i
  conduit([[2.23,2.502+a,-.769],[2.44,2.1+a,-1.886],[1.578,2.069+a,-2.77],[.237,2.309+a,-2.99],[-.65,2.28+a,-2.282],[-1.85,2.55+a,-1.82]],.123,i?'a9694c':iron,8)
 }
 // The bottom of the keel has overlapping bands instead of a smooth belly.
 for(let i=0;i<4;i++){
  const w=1.04+.314*i
  shape(new T.CylinderGeometry(1.09,.974,1,28),[-.236,1.514+i*.177,-.153],[w,.184,w*.803],i%2?'3a545b':'45424a')
  shape(new T.TorusGeometry(1,.036/w,5,32),[-.236,1.471+i*.177,-.153],[w,w*.815,w],i===1?'967457':shadow,flat)
 }
 // Window boxes at the back and under the projecting eastern bay.
 box(-.841,4.912,-2.996,1.675,.238,.657,'875149',[0,.08,0])
 box(-.841,5.014,-2.998,1.761,.084,.693,pewter,[0,.08,0])
 box(3.928,5.96,1.462,.787,.228,.365,'804e44',[0,.38,0])
}
