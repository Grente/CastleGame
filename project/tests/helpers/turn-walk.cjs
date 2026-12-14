// Turn the camera by dragging the canvas, as the player would. Split longer
// arcs so an entire gesture fits in the phone's portrait viewport.
module.exports=async function pan(p,angle,phone=false,finger=null,dy=0){
 const {width:w,height:h}=p.viewportSize()
 const dx=-Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1010,h)/3.95
 const steps=Math.max(1,Math.ceil(Math.abs(dx)/(.67*w)))
 const x=w/2-dx/(2*steps),y=h*.46-dy/(2*steps)
 for(let i=0;i<steps;i++){
  if(phone){
   await finger('touchStart',x,y);await finger('touchMove',x+dx/steps,y+dy/steps);await finger('touchEnd')
  }else{
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx/steps,y+dy/steps);await p.mouse.up()
  }
 }
}

