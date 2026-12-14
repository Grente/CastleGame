// World coordinates are in metres. The dial order clockwise is green, blue, black, red.
export const LIMIT=106
export const scarecrow={x:5.5,z:11,name:'稻草人'}
export const regions=[
 {name:'风之草坡',color:'#79bc41',tint:'绿',caption:'翻过岩石坡，去茅屋旁听羊铃。',lake:null,
  sites:[{name:'风车丘',x:-36,z:-27},{name:'星石阵',x:39,z:-13},{name:'旅行营地',x:17,z:42}],
  groves:[[-57,-25,17],[59,-37,21],[46,27,10],[-43,38,9],[-76,64,25],[59,79,19],[-16,-78,23],[87,8,12],[-43,90,13]]
 },
 {name:'繁花湖畔',color:'#317cb8',tint:'蓝',caption:'雪山下有一片花海，沿水边走到木栈桥。',lake:{x:-7,z:50,rx:45,rz:29},
  sites:[{name:'花藤凉亭',x:-36,z:23},{name:'木栈桥',x:3,z:22},{name:'湖畔小屋',x:33,z:34}],
  groves:[[-65,11,10],[55,21,9],[-72,61,7],[71,58,8],[-57,-49,21],[45,-63,13],[87,1,12],[-19,-86,13]]
 },
 {name:'钟楼老城',color:'#d7353b',tint:'红',caption:'穿过彩旗与拱廊，沿石板街走到钟楼。',lake:null,
  sites:[{name:'镇心钟楼',x:-3,z:38},{name:'面包工坊',x:-23,z:26},{name:'红瓦驿站',x:21,z:23}],
  groves:[[-87,17,11],[88,38,10],[54,87,8],[-46,88,10],[-62,-78,13],[49,-79,16]]
 },
 {name:'蒸汽港湾',color:'#23212e',tint:'黑',caption:'海风吹过老码头，远处汽笛响了。',lake:null,
  sites:[{name:'起重吊塔',x:8,z:20},{name:'海港灯塔',x:-22,z:21},{name:'蒸汽工场',x:-32,z:-10,radius:8.65}],
  groves:[]
 }
].map(d=>({...d,groves:d.groves.map(([x,z,r])=>({x,z,r}))}))
export const dialOrder=[0,1,3,2]
// Same signed shore for foot traffic, relief mesh, water and cartography.
// Negative distances are in the lake. Low spits of land break the skyline.
export function lakeShore(x,z){
 const u=(x+7)/45,v=(z-50)/29
 let shore=(Math.sqrt(u*u+v*v)-1)*29+2.35*Math.sin(x*.21+z*.137)+1.49*Math.cos(z*.37-.25*x)+.82*Math.sin(z*.53+.38*x)
 for(const [cx,cz,w,d] of islets){
  if(Math.abs(x-cx)>w*4||Math.abs(z-cz)>d*4)continue
  const a=(x-cx)/w,b=(z-cz+.32*Math.sin(x*1.06)+.74*Math.sin(x*.413))/d
  shore=Math.max(shore,(1-Math.sqrt(a*a+b*b))*d)
 }
 if(z<32&&Math.abs(x-3)<7){
  let f=Math.min(1,Math.max(0,(7-Math.abs(x-3))/4))*Math.min(1,(32-z)/4)
  shore+=(21.8-z-shore)*f*f*(3-2*f)
 }
 return shore
}
export const islets=[[-29,34,16,5.4],[26,37,14,6],[-6,61,12.4,3.2],[-21,55,5,2.4],[33,34,8.7,7.4],[-36,23,7,6]]
export function inLake(index,x,z,margin=0){
 return index===3?z>25-margin:index===1&&lakeShore(x,z)<margin
}
