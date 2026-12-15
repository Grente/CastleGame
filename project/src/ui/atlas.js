import {regions,LIMIT,inLake,scarecrow,lakeShore} from '../world/regions.js'
import {paths,blocks,villageTrail} from '../world/paths.js'
import {lambs} from '../world/maps/pasture.js'
import {hgt} from '../world/land.js'
import {landing,gallery} from '../castle/interior.js'
import {howl} from '../story/errands.js'

const {cos,sin,PI,abs,hypot,min,max,round,floor,exp}=Math,TAU=2*PI
const clamp=(v,a,b)=>max(a,min(b,v))
const ink='#4a3b2d',gold='#ffc768',shell='#fff6d8',green='#174b47'
const roomLabels={
 book:'手记',exit:'城堡大门',fire:'炉火',stairs:'二楼走廊',down:'客厅楼梯',
 bedroom:'卧室',back:'二楼走廊',bridge:'驾驶室',salon:'二楼走廊',drive:'驾驶舵轮'
}
const styles=`
#atlasTrigger{display:block;flex-shrink:0;position:relative;pointer-events:auto}
#binnacle{display:block;pointer-events:auto;touch-action:none;cursor:zoom-in}
#atlasTrigger .i{position:absolute;right:-2px;bottom:-2px;background:#183938;color:#fff5cd;padding:4px;width:24px;height:24px;border:1px solid #fae2ac;border-radius:50%;pointer-events:none;transition:transform .15s}
#atlasTrigger:hover .i{transform:scale(1.12)}
#atlas{position:absolute;inset:0;z-index:8;display:grid;place-items:center;pointer-events:auto;background:#081f23a6;backdrop-filter:blur(6px);touch-action:none}
#atlasFrame{display:flex;flex-direction:column;width:min(92vw,102vh,870px);height:min(91vh,112vw,792px);background:linear-gradient(122deg,#214f4e,#153333 69%);border:2px solid #cfaa68;border-radius:19px;box-shadow:0 0 0 4px #142d29,inset 0 0 0 3px #fce5a318,0 18px 68px #051a1dad;overflow:hidden;animation:unroll .19s ease}
@keyframes unroll{from{opacity:.15;transform:translateY(9px) scale(.98)}}
#atlasHead,#atlasFoot,#atlasLegend,#atlasControls{display:flex;align-items:center}
#atlasHead,#atlasFoot{padding:0 19px;flex-shrink:0;gap:14px}
#atlasHead{height:66px}
#atlasHead h2{margin:0;letter-spacing:.1em;white-space:nowrap}
#atlasHead>i{transform:rotate(45deg);width:14px;height:14px;border:2px solid #ffe9b6;box-shadow:0 0 0 3px #ffe9b630}
#atlasMarks{font-size:13px;letter-spacing:.09em;color:#ffdfa2;border-left:1px solid #fff8c939;padding-left:14px}
#atlasClose{width:40px;height:40px;margin-left:auto}
#atlasBody{position:relative;flex:1;min-height:0;background:#e4c18b;border-block:1px solid #d6ae71}
#atlasMap{position:absolute;width:100%;height:100%;inset:0;display:block;touch-action:none;cursor:grab}
#atlasMap:active{cursor:grabbing}
#atlasControls{position:absolute;right:15px;bottom:15px;flex-direction:column;gap:6px}
#atlasControls button{width:41px;height:41px;box-shadow:0 2px 5px #39250a45,inset 0 0 0 1px #ffe5b66a;color:#fff3d5;background:#183c3a;border:1px solid #3e4b36}
#atlasControls button:hover{background:#34645a}
#atlasControls button:disabled{opacity:.48}
#atlasFoot{height:56px;color:#f9edc9;font-size:13px}
#atlasLegend{gap:8px;white-space:nowrap}
#atlasLegend i{width:10px;height:10px;display:inline-block;margin-left:6px;flex-shrink:0;border:1px solid #ffedc0}
#atlasLegend .loc{clip-path:polygon(50% 0,100% 100%,50% 77%,0 100%);background:#fff7dc;width:14px;height:15px;border:0;margin:0}
#atlasLegend .pin{background:#ffc25c;transform:rotate(45deg)}
#atlasLegend .mark,#atlasLegend .discovered{border-radius:50%;border:2px solid #ffefc5}
#atlasLegend .discovered{background:#feb847;border-color:#ffc86e}
#atlasHint{margin-left:auto;color:#dedcbd;font-size:12px}
@media (max-width:840px),(orientation:portrait){
 #atlasTrigger .i{width:19px;height:19px;padding:3px}
 #atlasFrame{width:min(94vw,104vh);height:min(89vh,134vw)}
 #atlasHead{height:54px;padding:0 10px 0 16px;gap:10px}
 #atlasHead h2{font-size:21px}
 #atlasMarks{padding-left:10px;letter-spacing:0;font-size:12px}
 #atlasHead>i{width:11px;height:11px}
 #atlasFoot{height:44px;justify-content:center;padding:0 6px;font-size:12px}
 #atlasLegend{gap:6px}
 #atlasControls{right:10px;bottom:10px;gap:5px}
 #atlasHint{display:none}
}
@media (max-height:540px){
 #atlasFrame{width:min(93vw,130vh);height:93vh}
 #atlasHead{height:44px}
 #atlasFoot{display:none}
 #atlasControls button{width:33px;height:33px}
}
`
function line(c,x,z,X,Z,color,width=1){
 c.beginPath();c.moveTo(x,z);c.lineTo(X,Z);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function circle(c,x,z,r,color,stroke,width=1){
 c.beginPath();c.arc(x,z,r,0,TAU);c.fillStyle=color;c.fill()
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function poly(c,points,fill,stroke,width){
 c.beginPath()
 for(const [x,z] of points)c.lineTo(x,z)
 c.closePath();c.fillStyle=fill;c.fill()
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function text(c,s,x,z,size,col=ink,outline=shell,serif=false){
 c.font='600 '+size+'px '+(serif?'KaiTi,STKaiti,Georgia,serif':'"Microsoft YaHei","PingFang SC",sans-serif')
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
 if(outline){c.lineWidth=3.5;c.strokeStyle=outline;c.strokeText(s,x,z)}
 c.fillStyle=col;c.fillText(s,x,z)
}
function smooth(x){x=clamp(x,0,1);return x*x*(3-2*x)}
function meadowPaths(){
 const trails=[[],[],[],[]]
 for(let z=3;z<=43;z+=.4)trails[0].push([-1.61+sin((z-5.6)*.343)*2.04+17.7*smooth((z-21)/22),z])
 for(let x=-37;x<=-3;x+=.4)trails[1].push([x,15-42*smooth((-x-4)/32)+sin(x*.49)*1.5])
 for(let x=0;x<=40;x+=.4)trails[2].push([x,9-22*smooth(x/39)+sin(.37*x)*1.42])
 for(let z=23;z<=60;z+=.4)trails[3].push([villageTrail(z),z])
 return trails
}
// Sample the same height field as the terrain mesh. Trace level lines once
// when entering a region, never in the per-frame compass draw.
function contours(c){
 const N=115,step=2*LIMIT/N
 const grid=Array.from({length:N+1},(_,j)=>Array.from({length:N+1},(_,i)=>hgt(i*step-LIMIT,j*step-LIMIT)))
 for(let k=-6;k<=15;k++){
  const t=k*.6
  c.beginPath()
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const a=grid[j][i],b=grid[j][i+1],d=grid[j+1][i],e=grid[j+1][i+1]
   if(min(a,b,d,e)>t||max(a,b,d,e)<=t)continue
   const x=i*step-LIMIT,z=j*step-LIMIT
   let start=true
   function cross(m,n,X,Z,u,v){
    if((m>t)===(n>t))return
    const f=step*(t-m)/(n-m)
    if(start)c.moveTo(X+u*f,Z+v*f)
    else c.lineTo(X+u*f,Z+v*f)
    start=!start
   }
   cross(a,b,x,z,1,0);cross(b,e,x+step,z,0,1);cross(e,d,x+step,z+step,-1,0);cross(d,a,x,z+step,0,-1)
  }
  c.lineWidth=k%4?.19:.31;c.strokeStyle=k%4?'#795b332d':'#73562e46';c.stroke()
 }
}
function landscapeSheet(index){
 const region=regions[index],cv=document.createElement('canvas')
 cv.width=cv.height=1280
 const c=cv.getContext('2d'),palette=[['#c7cb8d','#4c8162'],['#bfd8a6','#4a8776'],['#ebc689','#ae5839'],['#bfa88d','#34695d']][index]
 let seed=735+index*11
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 c.translate(640,640);c.scale(640/LIMIT,640/LIMIT)
 c.fillStyle='#eddfb5';c.fillRect(-LIMIT,-LIMIT,2*LIMIT,2*LIMIT)
 // A light watercolour wash keeps uncharted ground distinct from the ink.
 for(let i=0;i<135;i++){
  const x=(rand()*2-1)*LIMIT,z=(rand()*2-1)*LIMIT,r=rand()*40+13
  const wash=c.createRadialGradient(x,z,0,x,z,r)
  wash.addColorStop(0,palette[0]+'a2');wash.addColorStop(1,palette[0]+'00')
  c.fillStyle=wash;c.fillRect(x-r,z-r,r*2,r*2)
 }
 for(let i=0;i<38000;i++){
  c.fillStyle=i%2?'#65492a12':'#fffbe947'
  c.fillRect(rand()*2*LIMIT-LIMIT,rand()*2*LIMIT-LIMIT,.29+rand()*.4,.21)
 }
 contours(c)
 c.lineJoin='round';c.lineCap='round'
 for(const {x,z,r} of region.groves){
  const wash=c.createRadialGradient(x,z,0,x,z,r*1.32)
  wash.addColorStop(0,palette[1]+'a5');wash.addColorStop(1,palette[1]+'00')
  c.fillStyle=wash;c.fillRect(x-r*1.33,z-r*1.33,r*2.66,r*2.66)
  const trees=[]
  for(let i=0;i<r*r*.052+5;i++){
   const a=rand()*TAU,d=r*Math.sqrt(rand())
   trees.push([x+cos(a)*d,z+sin(a)*d])
  }
  trees.sort((a,b)=>a[1]-b[1])
  for(const [u,v] of trees){
   if(inLake(index,u,v,.7))continue
   const s=1.1+rand()*1.1
   c.save();c.translate(u,v);c.scale(s,s)
   c.globalAlpha=.9
   const fill=rand()>.57?palette[1]:index===2?'#d79049':'#92ad79'
   line(c,0,-.4,0,1.1,'#6a5535',.2)
   if(index===3||rand()>.5){
    poly(c,[[0,-2.25],[-.68,-.76],[-.37,-.8],[-.98,.49],[0,.3],[.94,.49],[.39,-.8],[.67,-.76]],fill,'#46543b',.13)
    line(c,-.1,-1.59,-.45,-.65,'#faf1b2',.13)
   }else{
    circle(c,0,-.68,1.03,fill,'#565437',.15)
    line(c,0,.59,0,-.84,'#514a33',.14);line(c,0,-.23,-.4,-.7,'#514a33',.14)
   }
   c.restore()
  }
 }
 // The chart samples the playable shoreline, including the spits and islands.
 if(region.lake||index===3){
  const sea=document.createElement('canvas')
  sea.width=sea.height=800
  const brush=sea.getContext('2d'),paint=brush.createImageData(800,800)
  for(let j=0;j<800;j++)for(let i=0;i<800;i++){
   const x=(i-400)*LIMIT/400,z=(j-400)*LIMIT/400
   if(index===1&&(x< -60||x>45||z<13||z>87))continue
   const d=index===3?25-z:lakeShore(x,z)
   if(d>.79)continue
   const k=(j*800+i)*4,foam=d>.13||abs(d+1.43)<.14||abs(d+3.73)<.13
   const wave=3.4*sin(z*1.5+sin(.17*x))+4*rand(),v=clamp(1+d/14,0,1)
   paint.data[k]=foam?227:75+69*v+wave
   paint.data[k+1]=foam?245:140+57*v+wave
   paint.data[k+2]=foam?209:162+30*v+wave
   paint.data[k+3]=255
  }
  brush.putImageData(paint,0,0)
  c.drawImage(sea,-LIMIT,-LIMIT,LIMIT*2,LIMIT*2)
  for(let i=0;i<1250;i++){
   const u=rand()*LIMIT*2-LIMIT,v=rand()*LIMIT
   if(inLake(index,u,v,3.5))line(c,u,v,u+rand()*2+.4,v,'#e4fff886',.26)
  }
  if(index===1){
   line(c,3,21,3,36,'#92603a',2.46);line(c,-1,35,7,35,'#92603a',1.88)
   for(let j=22;j<36;j++)line(c,2,j,4,j,'#f2be80',.19)
  }else{
   poly(c,[[-21,46],[-13,42],[11,42],[13,46],[11,50],[-13,50]],'#66544c',ink,.36)
   c.fillStyle='#ffe7bd';c.fillRect(-15,43.5,25,5)
   for(let x of [-8,1])circle(c,x,46,1.65,'#ad5031',ink,.28)
  }
 }
 if(!index)for(const [x,z,yaw,s] of lambs){
  circle(c,x,z,.71*s,'#fffad7','#7e663e',.16)
  circle(c,x+.69*s*sin(yaw),z+.69*s*cos(yaw),.36*s,'#4f392d')
 }
 for(const [color,width] of [['#9b693f',2.93],['#fff3ca',2.16]]){
  c.strokeStyle=color;c.lineWidth=width
  for(const route of paths[index]||meadowPaths()){
   c.beginPath()
   for(const [x,z] of route)c.lineTo(x,z)
   c.stroke()
  }
 }
 // Roof outlines share the exact footprints used by the outdoor colliders.
 for(const [x,z,w,h] of blocks[index]){
  c.fillStyle='#594b3855';c.fillRect(x-w+.74,z-h+.92,w*2,h*2)
  if(index===3&&x===-22||index===0&&x===39){
   circle(c,x,z,w,'#9b997f','#625443',.43)
   continue
  }
  if(index===0&&x===17){
   poly(c,[[x-3,z+2],[x,z-3],[x+3,z+2]],'#c7974f',ink,.42)
   continue
  }
  if((index===0&&x===-36)||(index===1&&x===-36)){
   circle(c,x,z,w,'#c76849','#703b29',.41)
   circle(c,x,z,w*.52,'#f8eaca')
   continue
  }
  c.fillStyle=index===3?'#465966':index===0?'#b7783a':'#ae4c31';c.fillRect(x-w,z-h,w*2,h*2)
  c.fillStyle=index===3?'#778991':index===0?'#f9bf64':'#e08750';c.fillRect(x-w,z-h,w*2,h)
  c.strokeStyle='#7c3f2c';c.lineWidth=.3;c.strokeRect(x-w,z-h,w*2,h*2)
  line(c,x-w,z,x+w,z,'#ffe39e',.35)
 }
 return cv
}

function compass(c,x,y,r){
 c.save();c.translate(x,y)
 circle(c,0,0,r,'#ffe9b783',ink,.9)
 circle(c,0,0,r*.82,'transparent',ink,.5)
 for(let j=0;j<8;j++){
  const n=j%2?.56:1.12
  poly(c,[[0,-r*n],[-.15*r,0],[.15*r,0]],j===0?'#af482e':green,ink,.7)
  poly(c,[[0,-r*n],[0,0],[.15*r,0]],'#fff2c7')
  c.rotate(PI/4)
 }
 circle(c,0,0,2.5,gold,ink)
 text(c,'N',0,-r-11,15,ink,shell,true)
 c.restore()
}
function arrow(c,x,y,a,r){
 c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
 c.beginPath();c.moveTo(0,0);c.arc(0,0,2.4,-2.06,-1.08);c.closePath()
 c.fillStyle='#19484d54';c.fill()
 poly(c,[[0,-1.14],[.65,.77],[0,.46],[-.65,.77]],'#fffceb','#103c43',.22)
 c.restore()
}
function pin(c,x,y,r,k){
 if(k==='quest'){
  circle(c,x,y,r*1.26,'#1a3c38','#ffdb75',r*.22)
  const pts=[]
  for(let i=0;i<8;i++){
   const a=i*PI/4,len=r*(i%2?.43:1.08)
   pts.push([x+len*cos(a),y+len*sin(a)])
  }
  poly(c,pts,'#ffe796','#724714',.6)
  return
 }
 const color=k==='gold'||k==='home'?gold:k==='crow'?'#bce6c9':shell
 if(k==='home'){
  poly(c,[[x-r,y],[x,y-r],[x+r,y],[x,y+r]],color,'#61371c',r*.22)
  circle(c,x,y,r*.24,'#683929')
 }else circle(c,x,y,r*.74,color,green,r*.27)
}
const icon=d=>'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
export function atlas(game,toggle){
 const $=id=>document.getElementById(id)
 const mini=$('binnacle'),ctx=mini.getContext('2d')
 const css=document.createElement('style');css.textContent=styles;document.head.append(css)
 const trigger=document.createElement('button')
 trigger.id='atlasTrigger';trigger.title='打开地图 · M　滚轮缩放小地图'
 mini.before(trigger);trigger.append(mini)
 trigger.insertAdjacentHTML('beforeend',icon('M18 18l4 4M20 11a9 9 0 1 1-18 0 9 9 0 0 1 18 0M7 11h8M11 7v8'))
 mini.setAttribute('aria-label','打开地图')
 $('ui').insertAdjacentHTML('beforeend',`<div id="atlas" hidden>
 <section id="atlasFrame" role="dialog" aria-modal="true" aria-labelledby="atlasTitle">
 <div id="atlasHead"><i></i><h2 id="atlasTitle"></h2><span id="atlasMarks"></span><button id="atlasClose" aria-label="关闭地图" title="关闭地图 · Esc">${icon('M5 5l14 14M19 5 5 19')}</button></div>
 <div id="atlasBody"><canvas id="atlasMap" aria-label="拖动地图，滚轮或双指缩放"></canvas>
 <div id="atlasControls">
 <button title="放大地图" aria-label="放大地图" id="atlasIn">${icon('M5 12h14M12 5v14')}</button>
 <button title="缩小地图" aria-label="缩小地图" id="atlasOut">${icon('M5 12h14')}</button>
 <button title="回到当前位置" aria-label="回到当前位置" id="atlasHome">${icon('M12 5a7 7 0 1 1 0 14 7 7 0 1 1 0-14M12 2v4M12 18v4M2 12h4M18 12h4M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0')}</button>
 </div></div>
 <div id="atlasFoot"><div id="atlasLegend"></div><span id="atlasHint">拖动查看 · 滚轮或双指缩放</span></div>
 </section></div>`)
 const dlg=$('atlas'),map=$('atlasMap'),c=map.getContext('2d')
 let region=-1,chart,zoom=1,smallZoom=1,w=0,h=0,ratio=1,scale=1,cx=0,cz=0,prev=''
 const touches=new Map()
 function outdoors(){return game.zone==='out'}
 function position(){return game.driving?game.c:game.lens.position}
 function bounds(){return outdoors()?[-LIMIT,LIMIT,-LIMIT,LIMIT]:game.rooms[game.zone].bounds}
 function area(g){
  if(outdoors()){
   if(game.region!==region){region=game.region;chart=landscapeSheet(region)}
   g.drawImage(chart,-LIMIT,-LIMIT,LIMIT*2,LIMIT*2)
   g.strokeStyle='#876841';g.lineWidth=.53;g.strokeRect(-LIMIT,-LIMIT,LIMIT*2,LIMIT*2)
  }else{
   const [l,r,t,b]=bounds()
   g.fillStyle='#efdbaf';g.fillRect(l,t,r-l,b-t)
   for(let j=t+.5;j<b;j+=.5)line(g,l,j,r,j,'#82532633',.015)
   if(game.zone==='hall'){
    const {foot,edge,stairX}=landing
    g.fillStyle='#d3b888'
    g.fillRect(2.7,t,2.7,edge-t)
    for(let i=0;i<12;i++){
     const z=foot+(edge-foot)*i/12
     line(g,stairX-.66,z,stairX+.69,z,'#936f48',.07)
    }
   }
   g.fillStyle='#b6915c';g.strokeStyle='#765034';g.lineWidth=.048
   for(const [x,X,y,Y] of game.rooms[game.zone].blocks||[]){
    g.fillRect(x,y,X-x,Y-y);g.strokeRect(x,y,X-x,Y-y)
   }
   g.lineWidth=.09;g.strokeRect(l,t,r-l,b-t)
   if(game.zone==='corridor'){
    // The side walls have an arched window on either side of the bedroom
    // or bookcase. The window seat faces down the length of the corridor.
    const arch=(x,z,dx,dz)=>{
     line(g,x-dx*.77,z-dz*.77,x+dx*.77,z+dz*.77,green,.15)
     line(g,x-dx*.71,z-dz*.71,x+dx*.71,z+dz*.71,'#c2e6d9',.092)
    }
    circle(g,0,t,.16,'#c2e6d9',green,.048)
    arch(gallery.seatX,t,1,0)
    for(const z of gallery.windows)for(const x of [l,r])arch(x,z,0,1)
   }
  }
 }
 function baseMarkers(){
  if(!outdoors())return game.rooms[game.zone].points.map(a=>({...a,name:roomLabels[a.id]||a.label||'门边转盘',kind:['exit','down','back','salon'].includes(a.id)?'home':'pin'}))
  const all=regions[game.region].sites.map((a,i)=>({...a,kind:game.marks[i]?'gold':'pin'}))
  if(game.region===0){
   all.push({...scarecrow,kind:'crow'})
   all.push({x:6.8,z:-29,kind:'crow',name:'北坡邮站'})
  }
  if(!game.driving)all.push({x:game.c.x,z:game.c.z,name:game.town?'红门小屋':'移动城堡',kind:'home'})
  return all
 }
 function markers(){
  let list=baseMarkers()
  const goal=game.story.goal()
  if(game.zone==='hall'&&game.story.finished)list.push({...howl,name:'哈尔',kind:'crow'})
  if(game.story.canTravel&&outdoors()){
   const p=game.story.lightAt(game.region)
   if(goal?.name!=='风灯')list.push({...p,name:game.story.lit(game.region)?'风灯 · 已点亮':'风灯',kind:game.story.lit(game.region)?'gold':'pin'})
  }
  if(goal?.x!==undefined){
   list=list.filter(q=>hypot(q.x-goal.x,q.z-goal.z)>.15)
   list.push({...goal,kind:'quest',name:goal.name==='风灯'?game.area.tint+'色风灯':goal.name})
  }
  return list
 }
 function draw(){
  if(game.modal)return
  const p=position(),a=game.angle
  const {step,mask,heard,post,bound,ribbon,homecoming}=game.story.s
  const tag=[p.x,p.z,game.c.x,game.c.z,a,game.zone,game.region,game.driving,game.marks.join(''),step,mask,heard,post,bound,ribbon,homecoming,game.parked,smallZoom].join(',')
  if(prev===tag)return
  prev=tag
  const k=smallZoom*(outdoors()?1.83:12.5)
  ctx.setTransform(1,0,0,1,108,108);ctx.clearRect(-108,-108,216,216)
  circle(ctx,0,0,108,'#173b41')
  ctx.save();ctx.rotate(a)
  ctx.save();ctx.beginPath();ctx.arc(0,0,86,0,TAU);ctx.clip()
  ctx.scale(k,k);ctx.translate(-p.x,-p.z);area(ctx);ctx.restore()
  circle(ctx,0,0,86,'#0d443630','#eedca9',2)
  for(let j=0;j<48;j++){
   ctx.rotate(TAU/48)
   if(j<46&&j>0)line(ctx,0,-91,0,j%3===2?-103:-98,'#ffefbf',j%3===2?2.7:1.2)
  }
  for(const q of markers()){
   let x=(q.x-p.x)*k,z=(q.z-p.z)*k,d=hypot(x,z)
   const fixed=q.kind==='home'||q.kind==='quest'
   if(fixed&&d>73){x*=73/d;z*=73/d}
   if(q.kind==='quest'&&d>0&&d<26){x*=26/d;z*=26/d}
   if(fixed||d<=79)pin(ctx,x,z,fixed?11:8.6,q.kind)
  }
  ctx.translate(0,-94);ctx.rotate(-a)
  text(ctx,'N',0,1,26,shell,green,true)
  ctx.restore();arrow(ctx,0,0,0,15)
  mini.dataset.zoom=smallZoom.toFixed(2)
 }
 // Place names independently of the terrain raster, keeping type readable
 // at every zoom level and moving labels away from clustered landmarks.
 function labels(X,Y){
  const f=w>510?15:12,r=w>510?9:7
  const pins=markers().map(q=>({...q,u:X(q.x),v:Y(q.z)})).filter(q=>q.u>0&&q.u<w&&q.v>0&&q.v<h)
  const p=position(),px=X(p.x),py=Y(p.z)
  const occupied=[[px,py,15,15],[w-34,h-79,32,78],[56,h-25,52,23]]
  if(outdoors())occupied.push([w-41,48,36,46])
  for(const {u,v,kind} of pins){
   pin(c,u,v,r,kind)
   occupied.push([u,v,r,r])
  }
  for(const {u,v,name} of pins){
   const a=name.length*f/2+3,b=f/2+2
   const overlap=([x,y])=>occupied.reduce((sum,[X,Y,A,B])=>sum+max(0,a+A+2-abs(x-X))*max(0,b+B+2-abs(y-Y)),0)
   const options=[]
   for(const d of [r+4,r+14,r+28]){
    for(const [i,j] of [[0,-1],[0,1],[1,0],[-1,0],[1,1],[-1,-1],[-1,1],[1,-1]]){
     options.push([clamp(u+i*(a+d),a+5,w-a-5),clamp(v+j*(b+d),b+4,h-b-4)])
    }
   }
   const [x,y]=options.sort((A,B)=>overlap(A)-overlap(B))[0]
   if(hypot(x-u,y-v)>a+r+7)line(c,u,v,x,y,'#674428a1',1)
   text(c,name,x,y,f,ink,'#fff2ce');occupied.push([x,y,a,b])
  }
  arrow(c,px,py,-game.angle,w>510?13:10)
 }
 function render(){
  if(dlg.hidden)return
  const [l,r,t,b]=bounds()
  const base=min(w/(r-l),h/(b-t))*.94
  scale=base*zoom
  cx=clamp(cx,l,r);cz=clamp(cz,t,b)
  const X=x=>w*.5+(x-cx)*scale,Y=z=>h*.5+(z-cz)*scale
  c.setTransform(ratio,0,0,ratio,0,0)
  c.fillStyle='#e1c79a';c.fillRect(0,0,w,h)
  for(let j=0;j<w;j+=22)line(c,j,0,j,h,'#8856251b',1)
  for(let j=0;j<h;j+=22)line(c,0,j,w,j,'#8856251b',1)
  c.save();c.translate(X(0),Y(0));c.scale(scale,scale);area(c);c.restore()
  const shade=c.createRadialGradient(w/2,h/2,0,w/2,h/2,hypot(w,h)*.5)
  shade.addColorStop(.5,'#5a361200');shade.addColorStop(1,'#7546144f')
  c.fillStyle=shade;c.fillRect(0,0,w,h)
  labels(X,Y)
  if(outdoors())compass(c,w-(w>510?44:31),w>510?52:40,w>510?24:17)
  const ideal=min(88,w*.21)/scale,step=10**floor(Math.log10(ideal)),m=step*(ideal/step>=5?5:ideal/step>=2?2:1)
  const bars=m*scale,y=h-17
  line(c,18,y,18+bars,y,ink,2)
  for(let i=0;i<=2;i++)line(c,18+i*bars/2,y-5,18+i*bars/2,y+2,ink,1.7)
  text(c,parseFloat(m.toPrecision(3))+' 米',max(37,18+bars/2),y-14,12)
  $('atlasIn').disabled=zoom>=6;$('atlasOut').disabled=zoom<=.76
  map.dataset.zoom=zoom.toFixed(2)
 }
 function resize(){
  if(dlg.hidden)return
  w=map.clientWidth;h=map.clientHeight;ratio=min(2,devicePixelRatio||1)
  map.width=round(w*ratio);map.height=round(h*ratio)
  render()
 }
 function open(){
  if(!dlg.hidden)return
  const a=regions[game.region],out=outdoors()
  $('atlasTitle').textContent=out?a.name:game.zone==='corridor'?'二楼走廊':'室内地图'
  $('atlasHead').firstElementChild.style.background=a.color
  $('atlasMarks').textContent=out?'旅行印记  '+game.marks.filter(Boolean).length+' / 3':a.name
  $('atlasHint').textContent=game.story.goal()?'✦  '+game.story.goal().task:'拖动查看 · 滚轮或双指缩放'
  $('atlasLegend').innerHTML='<i class="loc"></i>当前位置<i class="pin"></i>'+(out?(game.town?'住宅':'城堡')+'<i class="mark"></i>地标<i class="discovered"></i>已收录':'出口<i class="mark"></i>可互动')
  const [l,r,t,b]=bounds()
  cx=(l+r)*.5;cz=(t+b)*.5;zoom=1
  dlg.hidden=false;resize();$('atlasClose').focus({preventScroll:true})
 }
 function close(){
  if(dlg.hidden)return
  dlg.hidden=true;touches.clear();prev=''
 }
 function view(f,x=w/2,y=h/2,X=x,Y=y){
  const old=zoom
  zoom=clamp(zoom*f,.76,6)
  cx+=((x-w/2)-(X-w/2)*old/zoom)/scale
  cz+=((y-h/2)-(Y-h/2)*old/zoom)/scale
  render()
 }
 function location(e){
  const b=map.getBoundingClientRect()
  return [e.clientX-b.left,e.clientY-b.top]
 }
 function pinch(){
  const [[x,y],[X,Y]]=touches.values()
  return [(x+X)*.5,(y+Y)*.5,max(1,hypot(x-X,y-Y))]
 }
 trigger.onclick=$('atlasClose').onclick=()=>toggle()
 dlg.onclick=e=>{if(e.target===dlg)toggle()}
 $('atlasIn').onclick=()=>view(1.35)
 $('atlasOut').onclick=()=>view(1/1.35)
 $('atlasHome').onclick=()=>{const p=position();cx=p.x;cz=p.z;render()}
 function wheel(e){e.preventDefault();return exp(-e.deltaY*(e.deltaMode===1?.05:e.deltaMode===2?.45:.0018))}
 map.addEventListener('wheel',e=>view(wheel(e),...location(e)),{passive:false})
 trigger.addEventListener('wheel',e=>{smallZoom=clamp(smallZoom*wheel(e),.45,4);draw()},{passive:false})
 map.onpointerdown=e=>{
  if(touches.size>=2)return
  map.setPointerCapture(e.pointerId);touches.set(e.pointerId,location(e))
 }
 map.onpointermove=e=>{
  if(!touches.has(e.pointerId))return
  const from=touches.get(e.pointerId),to=location(e),before=touches.size===2&&pinch()
  touches.set(e.pointerId,to)
  if(before){
   const [x,y,d]=pinch()
   view(d/before[2],before[0],before[1],x,y)
  }else view(1,...from,...to)
 }
 map.onpointerup=map.onpointercancel=map.onlostpointercapture=e=>touches.delete(e.pointerId)
 window.addEventListener('resize',resize)
 return {draw,open,close}
}
