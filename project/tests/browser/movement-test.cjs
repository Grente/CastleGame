const {launchBrowser}=require('../../scripts/browser.cjs'),fs=require('fs'),assert=require('node:assert/strict'),pan=require('../helpers/turn-walk.cjs')
const { gameUrl: file, screenshots } = require('../../scripts/paths.cjs')
;(async()=>{
 const browser=await launchBrowser()
 try{
 for(const phone of [false,true]){
 const dir=screenshots+'/进出门实测/'+(phone?'手机竖屏':'桌面')
 fs.mkdirSync(dir,{recursive:true})
 const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1216,height:720},isMobile:phone,hasTouch:phone,offline:true})
 const cdp=phone&&await p.context().newCDPSession(p)
 const finger=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:0}]})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 const tick=(s=0,r=false)=>p.evaluate(([s,r])=>{window.advance(s,r);return window.inspect()},[s,r])
 const snap=async n=>{await tick(0,true);await p.screenshot({path:dir+'/'+n+'.jpg',quality:92})}
 const key=k=>p.keyboard.press(k)
 const change=async i=>{if(phone)await p.tap('#view');else await key('v');const a=await tick(.92);assert.equal(a.view,i);return a}
 const distance=a=>Math.hypot(...a.cam.map((n,i)=>n-a.origin[i]))
 const move=async(keys,sec)=>{
  if(phone){
   const box=await p.locator('#stick').boundingBox()
   const x=box.x+box.width/2,y=box.y+box.height/2
   const dx=+keys.includes('d')-keys.includes('a'),dz=+keys.includes('s')-keys.includes('w')
   const scale=box.width*.28/Math.hypot(dx,dz)
   await finger('touchStart',x,y);await finger('touchMove',x+dx*scale,y+dz*scale)
   const moved=await tick(sec/.8)
   await finger('touchEnd')
   return moved
  }
  for(const k of keys)await p.keyboard.down(k)
  const moved=await tick(sec)
  for(const k of keys)await p.keyboard.up(k)
  return moved
 }
 const near=(a,b)=>assert.ok(Math.abs(a-b)<.015,'Expected '+a+' to be close to '+b)
 await p.goto(file+'#proof')
 const base=await tick()
 for(const [name,view] of [['16-第三人称',0],['17-俯视',2],['18-第一人称',1]]){
  const a=view?await change(view):base
  await snap(name)
  await pan(p,0,phone,finger,view===2?-91:178)
  const b=await tick(1)
  assert.equal(b.view,view)
  assert.ok(Math.abs(b.pitch-a.pitch)>.28)
  if(view!==1)assert.ok(Math.abs(distance(b)-distance(a))<.015,JSON.stringify([distance(a),distance(b)]))
  console.log(name,phone?'mobile':'desktop','pitch',a.pitch,b.pitch,'distance',distance(a),distance(b))
  await pan(p,0,phone,finger,view===2?91:-178);await tick(1)
  const diagonal=await move('wa',.5)
  near(diagonal.angle,a.angle)
  near(diagonal.origin[0],a.origin[0]-1.97/Math.SQRT2)
  near(diagonal.origin[2],a.origin[2]-1.97/Math.SQRT2)
  const back=await move('sd',.5)
  near(back.origin[0],a.origin[0]);near(back.origin[2],a.origin[2])
 }
 await change(0)
 const left=await move('a',1.71)
 near(left.angle,base.angle);near(left.origin[2],base.origin[2]);near(left.origin[0],base.origin[0]-3.94*1.71)
 const more=await move('w',1.01)
 near(more.origin[0],left.origin[0]);near(more.origin[2],left.origin[2]-3.94*1.01)
 const right=await move('d',1.6)
 near(right.angle,base.angle);near(right.origin[2],more.origin[2]);near(right.origin[0],more.origin[0]+3.94*1.6)
 console.log('A W D',base.origin,left.origin,more.origin,right.origin)
 await p.addInitScript(()=>localStorage.setItem('meadow.fourLetters.v1',JSON.stringify({step:7,mask:15,region:2,zone:'bridge',heard:true})))
 await p.reload()
 const initial=await tick(.03,true)
 assert.ok(initial.town&&!initial.driving)
 await snap('19-老城窗外')
 const returned=await move('w',.83)
 assert.equal(returned.region,0);assert.equal(returned.dest,0);assert.equal(returned.driving,false);assert.equal(returned.park,1)
 assert.equal((await tick()).near,'drive');await tick(.22);await snap('20-自动回草坡')
 await key('e')
 let pilot=await tick(1.23,true)
 assert.equal(pilot.cockpit,true);assert.equal(pilot.region,0);assert.equal(pilot.view,1)
 await snap('21-草坡掌舵')
 const start=await tick(.9)
 const side=await move('d',.41)
 near(side.angle,start.angle);near(side.castle.face,start.castle.face)
 near(side.castle.x,start.castle.x+5.42*.41);near(side.castle.z,start.castle.z)
 await pan(p,Math.PI/2,phone,finger)
 const turned=await tick(1.2)
 near(turned.castle.face,Math.PI/2)
 const forward=await move('w',.41)
 near(forward.castle.x,start.castle.x);near(forward.castle.z,start.castle.z)
 await change(0);await change(2);await change(1)
 assert.equal((await tick()).cockpit,true)
 assert.deepEqual(errors,[])
 console.log('PASS strafing, diagonal speed, 3 camera modes, drag steering, town helm to grass')
 await p.close()
 }
 }finally{await browser.close()}
})()
