const { gameUrl, screenshots } = require('./paths.cjs')
const {launchBrowser}=require('./browser.cjs'),fs=require('fs'),path=require('node:path')
const prefix = process.env.P || path.join(screenshots, '手动', 'game')
fs.mkdirSync(path.dirname(prefix), {recursive:true})
;(async()=>{
 let b=await launchBrowser()
 try{
 let w=+process.env.W||1160,h=+process.env.H||680,p=await b.newPage({viewport:{width:w,height:h},offline:true,isMobile:w<500,hasTouch:w<500})
 p.on('console',m=>{if(m.type()==='error') console.log(m.text())});p.on('pageerror',e=>console.log(e));p.setDefaultTimeout(50000)
 await p.goto(gameUrl+'#proof')
 const tick=async(s,r=false)=>p.evaluate(([s,r])=>window.advance(s,r),[+s,r])
 for(let key of process.argv.slice(2)){
  if(key.startsWith('!')){
    await tick(.004,true)
    await p.screenshot({path:prefix+key.slice(1)+'.jpg',quality:93});console.log(key)
  }else if(key.startsWith('~'))await tick(+key.slice(1))
  else if(key==='_')console.log(await p.evaluate(()=>window.inspect()))
  else if(key.startsWith('#'))await p.locator(key).click()
  else if(key.length>1&&'wasd'.includes(key[0])){await p.keyboard.down(key[0]);await tick(+key.slice(1));await p.keyboard.up(key[0])}
  else await p.keyboard.press(key)
 }
 }finally{await b.close()}
})()
