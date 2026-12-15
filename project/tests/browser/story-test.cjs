const {launchBrowser}=require('../../scripts/browser.cjs'),fs=require('fs'),assert=require('node:assert/strict')
const { gameUrl: file, screenshots } = require('../../scripts/paths.cjs')
async function run(browser,phone){
 const viewport=phone?{width:390,height:844}:{width:1440,height:840}
 const folder=screenshots+'/四章实测/'+(phone?'手机竖屏':'桌面')
 fs.mkdirSync(folder,{recursive:true})
 const p=await browser.newPage({viewport,isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?1.5:1,offline:true})
 p.setDefaultTimeout(30000)
 let errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text());errors.push(m.text())}})
 p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
 const state=()=>p.evaluate(()=>window.inspect())
 const tick=(sec=0,paint=false)=>p.evaluate(([s,r])=>{window.advance(s,r);return window.inspect()},[sec,paint])
 const press=async k=>{
  if(phone&&k==='e'){
   if((await state()).modal==='talk')return p.tap('#talkNext')
   return p.touchscreen.tap(184,380)
  }
  if(phone&&['v','p','c','f','j'].includes(k))return p.tap('#'+({v:'view',p:'park',c:'pilot',f:'dialTrigger',j:'quest'}[k]))
  return p.keyboard.press(k)
 }
 const cdp=phone&&await p.context().newCDPSession(p)
 const finger=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:0}]})
 const move=async(k,sec)=>{
  const yaw=(await state()).angle
  await walk(k,sec)
  if(k==='a'||k==='d')assert.equal((await state()).angle,yaw,'Strafing keeps the heading')
 }
 const walk=async(k,sec)=>{
  if(!phone){await p.keyboard.down(k);await tick(sec);await p.keyboard.up(k);return}
  const box=await p.locator('#stick').boundingBox()
  const x=box.x+box.width/2,y=box.y+box.height/2,delta=box.width*.28
  const [u,v]={w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]}[k]
  await finger('touchStart',x,y);await finger('touchMove',x+u*delta,y+v*delta)
  await tick(sec/.8);await finger('touchEnd')
 }
 const use=async(sec=0,paint=false)=>{await press('e');return tick(sec,paint)}
 async function snap(i){await tick(.03,true);await p.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations===1).map(a=>a.finished.catch(()=>{}))));await p.waitForTimeout(150);await p.screenshot({path:folder+'/'+i+'.jpg',quality:93});console.log(folder,i)}
 const test=async(q)=>{const a=await state();for(let key of Object.keys(q))assert.deepEqual(key in a?a[key]:a.story[key],q[key],key+' '+JSON.stringify(a))}
 const done=async()=>{for(let j=0;j<4&&(await state()).modal==='talk';j++)await use(.1);await test({modal:''});await tick(.81)}
 const enter=async()=>{await test({near:'door'});await use(1.93);await test({where:'hall'})}
 const upstairs=async door=>{
  await test({where:'hall',near:'stairs'});await use(1.56);await test({where:'corridor'})
  if(door==='bedroom'){
   await p.reload();await test({where:'corridor',region:3,step:5})
   await snap('12a-穿过二楼走廊')
   await move('w',1.15);await move('a',.69)
  }else{
   await move('d',.635);await move('w',2.42)
  }
  await test({near:door});await use(1.56);await test({where:door==='bedroom'?'bed':'bridge'})
 }
 const exit=async i=>{
  await test({near:'exit'});await tick(.1,true);await press('f');await test({modal:'dial'})
  if(phone){
   const order=[0,1,3,2],from=(await state()).dest
   const a=(order.indexOf(i)-order.indexOf(from))*Math.PI*.5
   const b=await p.locator('#socket').boundingBox()
   await p.touchscreen.tap(b.x+b.width*(.5+.34*Math.sin(a)),b.y+b.height*(.5-.34*Math.cos(a)))
  }else for(let j=0;j<4&&(await state()).dest!==i;j++)await press('ArrowRight')
  await test({dest:i})
  if(i===1&&(await state()).story.step===3){await p.waitForTimeout(570);await snap('08-四色门盘')}
  await p.locator('#dialDoor')[phone?'tap':'click']();await tick(5.6)
  await test({where:'out',region:i})
 }
 await p.goto(file+'#proof')
 assert.deepEqual(errors,[])
 await test({step:0,heat:0,driving:false})
 await snap('01-停在荒野')
 await press('j');await snap('01a-任务手记')
 assert.equal(await p.locator('.leafRow.locked').count(),3)
 if(phone)await p.tap('#logClose');else await press('Escape')
 await press('c');await tick(1.87);await test({driving:false,step:0})
 await move('w',((await state()).origin[2]-15)/3.94)
 await move('d',1.78);await test({near:'crow'});await use(.84);await test({scene:'crow',heard:true,page:1})
 await snap('02-稻草人的话');await done()
 await move('a',1.78);await move('w',2.14);await use(1.26);await move('w',1.17);await enter()
 await test({step:1});await tick(3.3);await snap('03-冷灶')
 await move('d',1.75);await move('w',2.96)
 // The landing above the hearth must not offer ground-floor firewood.
 await move('a',.61);await test({near:'stairs'});await move('d',.61)
 await upstairs('bridge');await move('w',.82);await test({near:'drive'})
 await use(.6);await test({driving:false,heat:0,where:'bridge'});await snap('04-没有蒸汽')
 await move('s',1.14);await use(1.6);await test({where:'corridor',near:'bridge'})
 await move('w',2.54);await move('d',.635);await test({near:'down'});await use(1.56)
 await test({where:'hall',near:'stairs'})
 await move('w',2.23);assert.ok((await state()).origin[1]<1.65)
 // Return to the hall by reloading the saved checkpoint. This also tests cold saves.
 await p.reload();await test({step:1,where:'hall',heat:0})
 await move('w',2.45);await test({near:'wood'});await use(.45);await test({step:2,page:1});await snap('05-取柴');await done()
 await test({near:'ignite'});await use(1.56);await test({step:3,heat:1,scene:'ignite'})
 await snap('06-点燃炉火');await done();await test({near:'fire'})
 await use(.86);await test({modal:'fire'})
 for(let kind of ['egg','log']){
  await p.click('#feed');await p.click('#'+kind);await test({meal:kind})
  await tick(kind==='egg'?3.63:4.81);await test({meal:undefined})
 }
 await p.click('#back');await move('s',2.98);await move('a',1.1)
 await move('a',1.25);await move('w',.5)
 await test({near:'letter'});await use(1.35);await snap('06a-红蜡封的信');await done()
 await move('s',.5);await move('d',1.25);await test({near:'exit'})
 await tick(.04,true)
 assert.ok(await p.locator('#dialTrigger').isHidden())
 if(!phone)await press('f')
 await test({modal:'',post:1})
 if(!phone){
  await move('w',.53);await move('d',2.85);await move('w',2.96);await upstairs('bridge')
  await move('w',.83);await test({near:'drive'});await use(1.8,true)
  await test({where:'out',driving:true,cockpit:true});await snap('06aa-掌舵看邮站')
  await press('v');await tick(1.6,true);await test({view:0,driving:true})
 }else{
  await use(1.88,true);await test({where:'out'});await press('c');await tick(1.3,true)
 }
 await move('w',2.3);await snap('06b-驾车送信');await move('w',3.5);await tick(2.4,true)
 await test({post:2,driving:false,near:'mail'})
 await use(1.35);await snap('06c-邮差');await done();await tick(.01,true);await tick(.9);await snap('06d-第一章完成');await test({post:3,chapter:2})
 await p.reload();await test({near:'door',post:3});await enter();await move('a',1.1);await move('s',.587)
 const routes=[[0,'w',1.61,'a',1.23],[1,'a',1.1,'w',3.8],[2,'w',6.81,'a',.02],[3,'d',3.79,'w',3.64]]
 const undo={w:'s',s:'w',d:'a',a:'d'}
 for(const [i,a,t,b,d] of routes){
  await exit(i)
  if(i===2||i===3)await test({town:true,driving:false,near:'door'})
  await move(a,t);await move(b,d);await test({near:'lamp'})
  await tick(.21,true);await use(.01,true);await tick(1.46);await test({scene:'lamp',page:1,mask:2**(i+1)-1})
  await snap(['07-草坡回信','09-湖畔回信','10-钟楼回信','11-港口回信'][i]);await done()
  if(i===1){
   await press('j');await snap('09a-旅程');if(phone)await p.tap('#logClose');else await press('Escape')
  }
  await move(undo[b],d);await move(undo[a],t);await enter()
  if(i===1){await p.reload();await test({where:'hall',region:1,step:3,mask:3})}
  if(i!==3){await move('a',1.1);await move('s',.587)}
 }
 await test({step:4,mask:15})
 await move('a',1.96);await test({near:'assemble'});await use(1.5);await snap('11a-拼合回信');await done()
 await tick(.01,true);await tick(.8);await snap('11b-第二章完成');await test({complete:2})
 await move('d',1.96)
 await move('w',2.45);await test({near:'heart'});await tick(2.95);await snap('12-炉中的心脏')
 await use(.6);await test({step:5});await done()
 await move('s',1.33);await move('d',1.76);await move('w',1.84);await upstairs('bedroom')
 await move('w',.85);await test({near:'restore'});await tick(.1,true);await use(.02,true);await tick(1.1)
 await snap('13-归还心脏');await tick(2.35);await snap('14-床头的羽翼');await done();await test({step:6})
 await test({near:'ribbon'});await use(1.4);await snap('14a-蓝缎带');await done()
 await move('s',1.4);await test({near:'back'});await use(1.65);await test({where:'corridor',near:'bedroom',ribbon:true})
 await move('w',1.32);await move('a',1.27);await test({near:'bridge'});await use(1.69)
 await test({region:3,dest:3,town:true,where:'bridge'})
 await move('w',.8);await test({region:0,dest:0,town:false,park:1,driving:false,near:'bell'});await tick(2.1,true);await use(.01,true);await tick(.79)
 await test({step:7,scene:'bell'});await snap('15-停战钟');await use(.01,true);await tick(3.5);await snap('16-战争结束');await tick(2.1);await snap('16a-鸽群');await done()
 await tick(.02,true);await tick(.85);await snap('16b-三章完成')
 await test({complete:3,chapter:4,homecoming:0})
 await press('j');await snap('16c-第四章开启');assert.equal(await p.locator('.leafRow.done').count(),3)
 assert.match(await p.locator('.leafRow.active').innerText(),/第四章/)
 assert.ok(await p.locator('#homeAgain').isHidden())
 assert.equal(await p.locator('#questPage nav button:visible').count(),2)
 if(phone)await p.tap('#logClose');else await press('Escape')
 await test({near:'drive'});await use(1.6,true);await test({cockpit:true,driving:true})
 await move('w',.59);await press('p');await tick(1.93);await test({where:'out',driving:false,step:7})
 await p.reload();await test({step:7,mask:15,region:0,heat:1,where:'out'})
 await enter();await move('a',1.96);await tick(.1,true)
 await test({near:'ring',howlVisible:false});await use(1.4);await test({scene:'ring'})
 await snap('17-指路戒指');await done()
 await p.reload();await test({homecoming:1,where:'hall'})
 await move('a',1.1);await move('s',.587);await exit(1)
 // Walk past the shore toward the pavilion. The story pickup wins over the stamp.
 await move('d',7.41);await move('w',4.18);await test({near:'star'})
 await use(1.65);await test({scene:'star'});await snap('18-湖畔的流星');await done()
 await test({homecoming:2,near:'site'})
 await move('s',4.18);await move('a',7.41);await enter()
 await move('w',2.45);await test({near:'promise'})
 await use(.65,true);await test({scene:'promise',page:1,howlVisible:false})
 await use(2.3,true);await test({scene:'promise',page:2,howlVisible:true})
 assert.equal(await p.locator('#speaker').textContent(),'哈尔')
 await snap('19-哈尔归来');await done()
 await tick(.1,true);await test({near:'fire',complete:4,homecoming:3})
 await press('j');await snap('20-完整旅程')
 assert.equal(await p.locator('.leafRow.done').count(),4)
 assert.ok(await p.locator('#homeAgain').isVisible())
 if(phone)await p.tap('#logClose');else await press('Escape')
 // Reload the completed save and approach Howl in the room as a regular NPC.
 await p.reload();await tick(1,true)
 await test({where:'hall',region:1,howlVisible:true,complete:4})
 await snap('21-客厅的哈尔')
 await move('d',.91);await move('w',1.46);await test({near:'howl'})
 await use(1.35);await test({scene:'howl'});await snap('22-与哈尔交谈');await done()
 await test({near:'howl',complete:4})
 await move('s',1.46);await move('a',2.01);await move('s',.587);await exit(3)
 await tick(1.4);await snap('23-和平的港口')
 await move('d',3.67);await move('w',3.0);await press('v');await tick(.91);await press('v');await tick(.91)
 if(phone){await finger('touchStart',169,410);await finger('touchMove',266,357);await finger('touchEnd')}
 else{await p.mouse.move(601,405);await p.mouse.down();await p.mouse.move(698,352);await p.mouse.up()}
 await tick(2.84);await snap('24-白旗')
 if(phone)await p.tap('#settingsKey');else await press('Escape')
 await p.locator('#restart')[phone?'tap':'click']();await p.locator('#confirmProgress')[phone?'tap':'click']();await p.waitForFunction(()=>window.ready&&window.inspect().story.step===0)
 await test({step:0,heat:0,where:'out',mask:0})
 assert.deepEqual(errors,[])
 console.log(viewport,'PASS cold lock, four chapters, heart, peace, free drive, Howl at home, save & replay. Offline, no errors.')
 await p.close()
}
;(async()=>{
 const b=await launchBrowser()
 try{
 if(!process.argv.includes('mobile'))await run(b,false)
 if(!process.argv.includes('desktop'))await run(b,true)
 }finally{await b.close()}
})()
