const {launchBrowser}=require('../../scripts/browser.cjs'),fs=require('node:fs'),assert=require('node:assert/strict'),pan=require('../helpers/turn-walk.cjs')
const { gameUrl: file, screenshots } = require('../../scripts/paths.cjs')
async function run(browser,phone){
 const dir=screenshots+'/四地奇遇/'+(phone?'手机竖屏':'桌面')
 fs.mkdirSync(dir,{recursive:true})
 const p=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:840},deviceScaleFactor:phone?1.5:1,isMobile:phone,hasTouch:phone,offline:true})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.log(e.text())}})
 p.on('request',r=>{if(!r.url().startsWith('file:'))errors.push(r.url())})
 const tick=(s=0,r=false)=>p.evaluate(([s,r])=>{window.advance(s,r);return window.inspect()},[s,r])
 const snap=async name=>{await tick(.01,true);await p.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations===1).map(a=>a.finished.catch(()=>{}))));await p.waitForTimeout(130);await p.screenshot({path:dir+'/'+name+'.jpg',quality:93});console.log(name)}
 const press=k=>p.keyboard.press(k)
 const use=async()=>{if(!phone)await press('e');else if((await tick()).modal==='talk')await p.tap('#talkNext');else await p.touchscreen.tap(187,385);await tick(.05)}
 const cdp=phone&&await p.context().newCDPSession(p)
 const finger=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:0}]})
 const walk=async(x,z)=>{
  const a=await tick(),dx=x-a.origin[0],dz=z-a.origin[2]
  const delta=Math.atan2(-dx,-dz)-a.angle
  if(Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))>.05)await pan(p,delta,phone,finger)
  await tick(.32)
  if(phone){
   const box=await p.locator('#stick').boundingBox(),x=box.x+box.width*.5,y=box.y+box.height*.5
   await finger('touchStart',x,y);await finger('touchMove',x,y-box.width*.28)
  }else await p.keyboard.down('w')
  const b=await tick(Math.hypot(dx,dz)/3.94/(phone?.8:1))
  if(phone)await finger('touchEnd');else await p.keyboard.up('w')
  console.log(b.origin,b.near)
  return b
 }
 const at=async id=>{let a=await tick();assert.equal(a.near,id,JSON.stringify(a))}
 const hints=[/星石阵/,/木栈桥/,/面包工坊/,/起重吊塔/]
 const titles=['七星之夜','湖上的翅膀','趁热送达','无人当班的船']
 const checkJournal=async(count,stars=0)=>{
  await tick(.02,true)
  assert.equal(await p.locator('#questTitle').textContent(),'四章完结 · 彩蛋 '+count+'/4')
  assert.match(await p.locator('#questText').textContent(),count===4?/集齐/:hints[count])
  assert.ok(await p.locator('#goalPoint').isHidden())
  if(phone)await p.tap('#quest');else await press('j')
  const page=p.locator('#questPage'),tabs=page.locator('nav button')
  assert.deepEqual(await tabs.allTextContents(),['当前目标','四地回信 4/4','彩蛋 '+count+'/4'])
  await tabs.nth(1)[phone?'tap':'click']()
  assert.equal(await page.locator('#letters .found').count(),4)
  await tabs.last()[phone?'tap':'click']()
  assert.equal(await page.locator('#letters .found').count(),count)
  const rows=await page.locator('#letters li').allTextContents()
  assert.equal(rows.length,4)
  for(let i=0;i<4;i++){
   assert.equal(rows[i].includes(titles[i]),i<count)
   if(i>=count)assert.match(rows[i],hints[i])
  }
  if(!count)assert.ok(rows[0].includes('星石 '+stars+'/7'))
  if(stars===3||count===4)await snap(count?'10-彩蛋集齐':'03a-彩蛋线索')
  await tabs.first()[phone?'tap':'click']()
 }
 await p.addInitScript(()=>{const key='meadow.fourLetters.v1';if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({step:7,mask:15,region:0,zone:'out',heard:true,homecoming:3}))})
 await p.goto(file+'#proof')
 await walk(5,6);await walk(9,-27.4);await at('dog');await use();await tick(1.6);await snap('02-邮差的小狗');await use()
 await checkJournal(0)
 if(phone)await p.tap('#logClose');else await press('j')
 await walk(34,-10)
 for(let i=0;i<7;i++){
  const a=i*2*Math.PI/7+.15
  await walk(39+3.45*Math.sin(a),-13+3.45*Math.cos(a))
  await at('stone'+i);await use()
  assert.equal((await tick()).story.stars,(2<<i)-1)
  if(i===2){
   await tick(.23);await snap('03-点亮星石')
   await checkJournal(0,3)
   if(phone)await p.tap('#logClose');else await press('j')
  }
 }
 assert.equal((await tick()).story.scene,'星阵')
 await tick(3.02);await snap('04-七星之夜');await use()
 await walk(42.9,-9.36);await at('elder');await use();await tick(1.9);await snap('05-观星老人');await use()
 for(let i=1;i<4;i++){
  await p.evaluate(i=>{const key='meadow.fourLetters.v1',s=JSON.parse(localStorage.getItem(key));s.region=i;localStorage.setItem(key,JSON.stringify(s))},i)
  await p.reload()
  assert.equal((await tick()).story.secrets,(1<<i)-1)
  await checkJournal(i)
  if(phone)await p.tap('#logClose');else await press('j')
  if(i===2||i===3){
   await press('c');await press('p')
   const locked=await tick(2.4,true)
   assert.ok(locked.town&&!locked.driving&&locked.park===1&&locked.region===i)
   assert.ok(await p.locator('#pilot').isHidden()&&await p.locator('#park').isHidden())
  }
  for(const point of [null,[[3,18],[3,34]],[[-3,21],[-13,22.5],[-17.5,25.5]],[[-1.6,21],[0,23.75],[7,23.75]]][i])await walk(...point)
  await at(i===2?'baker':'奇遇'+i)
  await use()
  if(i===2){await tick(1.5);await snap('07-面包师');await use()}
  await tick(3.05);assert.equal((await tick()).story.secrets,(2<<i)-1)
  await snap([null,'06-湖上的翅膀','08-趁热送达','09-无人当班的船'][i]);await use()
 }
 await checkJournal(4)
 await p.locator('#endAgain')[phone?'tap':'click']()
 let a=await tick(3.76,true)
 assert.equal(a.story.scene,'bell');assert.equal(a.story.page,2)
 await tick(1.68);await snap('11-重看升旗');await use();await use()
 assert.equal((await tick()).story.complete,4)
 if(phone)await p.tap('#quest');else await press('j')
 await p.locator('#homeAgain')[phone?'tap':'click']()
 a=await tick(.5,true)
 assert.equal(a.story.scene,'promise');assert.equal(a.howlVisible,false)
 await use();a=await tick(2.3,true)
 assert.equal(a.story.page,2);assert.equal(a.howlVisible,true)
 for(let j=0;j<4&&(await tick()).modal==='talk';j++)await use()
 a=await tick(.8,true)
 assert.equal(a.modal,'')
 assert.equal(a.where,'out');assert.equal(a.region,3)
 assert.equal(a.story.complete,4);assert.equal(a.story.secrets,15)
 assert.deepEqual(errors,[])
 console.log('PASS',dir,'four encounters, seven stones, epilogue hints and progress, fixed houses, replay, saves, no errors')
 await p.close()
}
;(async()=>{const b=await launchBrowser()
try{if(!process.argv.includes('mobile'))await run(b,false);if(!process.argv.includes('desktop'))await run(b,true)}finally{await b.close()}})()
