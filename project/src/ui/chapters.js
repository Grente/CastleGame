import {chapters,chapterNo,themes,lamps} from '../story/story.js'
import {bits,secrets,stones} from '../story/errands.js'
import {regions} from '../world/regions.js'
import {signal} from '../audio/music.js'
const $=id=>document.getElementById(id)
const design=`
#questPage{width:min(580px,95vw);max-height:92dvh;padding:25px 28px 20px;overflow:auto;touch-action:pan-y;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#dfc58a70 transparent}
#questPage button{touch-action:manipulation}
#questPage h2{display:flex;gap:10px;align-items:center;font-weight:500}
#questPage h2 svg{color:#efc476;height:25px}
#questPage h2 small{font:13px system-ui;letter-spacing:.04em;color:#c4d9ce}
#chapters{display:grid;gap:7px;margin:17px 0 11px}
.leafRow{padding:10px 14px;display:flex;align-items:center;gap:12px;border-radius:9px;border:1px solid transparent;position:relative;text-align:left}
.leafRow i{display:grid;place-items:center;width:32px;height:32px;border:1px solid currentColor;border-radius:50%;flex-shrink:0}
.leafRow svg{width:19px}
.leafRow .part{font:600 14px KaiTi,STKaiti,serif;letter-spacing:.08em;white-space:nowrap}
.leafRow b{font:600 19px/1.35 KaiTi,STKaiti,serif;letter-spacing:.07em}
.leafRow em{font-style:normal;font-size:13px;margin-left:auto;white-space:nowrap;letter-spacing:.08em}
.leafRow.locked{background:#070b0cf5;color:#a5a9a7}
.leafRow.locked i,.leafRow.locked em{color:#898e90}
.leafRow.active{background:linear-gradient(110deg,#6b5128,#443a23);border-color:#f6ce80;color:#ffe1a1}
.leafRow.active b{color:#fff6de}
.leafRow.done{background:#0b2124a1;color:#91ddbf;border-color:#9bdcc342}
.leafRow.done b{color:#d3eade}
#questPage nav{display:flex;margin-top:14px;gap:23px;border-bottom:1px solid #a997663d}
#questPage nav button{background:none;color:#b2ccc9;padding:8px 0 12px;font-size:15px;border-radius:0;border-bottom:2px solid transparent}
#questPage nav button[aria-pressed=true]{border-color:#ffd493;color:#ffe1a1}
#questNow{margin-top:13px;font-size:15px}
#questNow strong{display:block;font-size:13px;font-weight:400;letter-spacing:.06em;color:#9bccbd;margin-bottom:6px}
#questNow b{font-weight:600;font-size:17px;display:block;margin-bottom:3px}
#questPage footer{margin-top:12px}
#logClose{font-size:26px;line-height:1;color:#edd29c;top:20px;right:19px}
#letters{margin:5px 0}
#letters li span{font-size:14px}
#letters .found{color:#b3edce}
#replays{display:flex;flex-wrap:wrap;gap:10px}
#replays button{border:1px solid #edc0768a;background:#d69c3517;color:#ffd78f;font-size:14px;letter-spacing:.04em;border-radius:8px;padding:9px 13px;min-height:40px}
#replays button:hover{background:#d69c3530}
#chapterAward{position:absolute;z-index:6;top:14%;left:50%;width:min(548px,96vw);padding:15px 0 22px;pointer-events:none;text-align:center;color:#ffecbb;text-shadow:0 2px 6px #0a1b1b;background:linear-gradient(90deg,transparent,#10242ded 18%,#0b2b32f0 50%,#10242ded 82%,transparent)}
#chapterAward:before,#chapterAward:after{content:"";position:absolute;height:1px;left:6%;right:6%;background:linear-gradient(90deg,transparent,#ce9249,#fff0ba,#ce9249,transparent)}
#chapterAward:before{top:0}#chapterAward:after{bottom:0}
#chapterAward span{display:block;font-size:14px;letter-spacing:.32em;color:#ffe29f}
#chapterAward b{display:block;letter-spacing:.14em;font:600 clamp(25px,3vw,35px)/1.5 KaiTi,STKaiti,serif}
#chapterAward small{font-size:14px;letter-spacing:.08em;color:#d4f6e6}
#chapterAward i{position:absolute;left:50%;top:-21px;transform:translateX(-50%);border:1px solid #ffdf97;border-radius:50%;background:#1e4342;padding:7px;box-shadow:0 0 26px #facc73b3;display:grid}
#chapterAward svg{height:24px;width:24px}
#chapterAward header{margin-top:14px}
#chapterAward u{position:absolute;left:50%;top:50%;width:4px;height:4px;border-radius:55%;background:#fff2ad;box-shadow:0 0 7px 2px #ffac35}
@media (max-width:660px){
 #storyLog{padding:8px}#questPage{padding:19px 16px 16px}#questPage h2{font-size:23px}#chapterAward{top:28%}
 #logClose{top:14px;right:12px}.leafRow{gap:8px;padding:7px 9px}.leafRow b{font-size:16px;letter-spacing:.02em}
 .leafRow i{width:28px;height:28px}.leafRow .part,.leafRow em{font-size:12px;letter-spacing:.015em}
 #questPage nav{gap:16px}#questPage nav button{font-size:14px}#questNow{padding:10px 12px;font-size:14px}#questNow b{font-size:16px}
}
@media(max-width:355px){.leafRow i,#questPage h2 svg{display:none}#questPage h2 small{font-size:12px}#questPage nav{gap:10px}}
`
export const badges=['torch','lamp','heart','star']
const closing=['门盘的钥匙已到手','四地的回信已拼合','战争结束了，四盏风灯长明','哈尔回家了，去炉边和他说说话吧']
const keys=['刚刚启程','找到干柴','重新生火','取信','驾驶送信','抵达邮站','点亮风灯','拼合回信','接过心脏','归还心脏','寻找缎带','敲响停战钟','寻找戒指','接住流星','炉边的约定','自由探索']
export function chaptersUI(g,icon,guides){
 const plot=g.story,s=plot.s
 const style=document.createElement('style');style.textContent=design;document.head.append(style)
 $('questTheme').outerHTML='<div id="chapters"></div><nav><button>当前目标</button><button>四地回信</button><button hidden></button></nav>'
 $('ui').insertAdjacentHTML('beforeend','<aside id="chapterAward" role="status" hidden><i></i><header><span></span><b></b><small></small></header></aside>')
 $('questNow').insertAdjacentHTML('afterend','<div id="replays" hidden><button id="endAgain">重看升旗与鸽群</button><button id="homeAgain">重看哈尔归来</button></div>')
 const tabs=[...$('questPage').querySelectorAll('nav button')]
 const banner=$('chapterAward')
 const sparks=Array.from({length:24},()=>banner.appendChild(document.createElement('u')))
 let seen=plot.completed,since=-20
 function regionRow(i,found,label,info){
  const region=regions[i]
  return '<li style="--color:'+region.color+'"><i></i><b>'+region.name+'</b><small>'+label+'</small>'+
   '<span class="'+(found?'found':'')+'">'+info+'</span></li>'
 }
 function page(index){
  tabs.forEach((t,i)=>t.setAttribute('aria-pressed',i===index))
  $('replays').hidden=!(plot.peace&&index===0)
  $('homeAgain').hidden=!plot.finished
  if(index===0){
   const brief=plot.briefing()||guides[s.step]
   const task=plot.goal()?.task||'哈尔回家了'
   $('questNow').innerHTML='<strong>'+themes[plot.chapter]+'　·　'+keys[plot.trail()]+'</strong><b>'+task+'</b>'+brief
   $('letters').replaceChildren()
  }else if(index===2&&plot.finished){
   $('questNow').textContent=bits(s.secrets)===secrets.length?'四地的彩蛋都找到了。沿着来时的路，还能再看一次。':'每个地方都藏着一段小故事。路过时，不妨停下来看一看。'
   $('letters').innerHTML=secrets.map((q,i)=>{
    if(s.secrets&(1<<i))return regionRow(i,true,'已发现 · '+q.name,q.found)
    return regionRow(i,false,i===0?'星石 '+bits(s.stars)+'/'+stones.length:'待发现',q.hint)
   }).join('')
  }else{
   $('questNow').textContent=plot.canTravel?'已收下 '+plot.count+' / '+lamps.length+' 封回信。点亮风灯，就能读到当地居民的消息。':'送达第一封信后，点亮各地风灯就能收到回信。'
   $('letters').innerHTML=lamps.map((q,i)=>{
    const found=plot.lit(i)
    return regionRow(i,found,q.name,found?'<strong>'+q.speaker+'　</strong>'+q.text:'风灯未亮')
   }).join('')
  }
  $('questPage').scrollTop=0
 }
 tabs.forEach((t,i)=>t.onclick=()=>{
  if(t.getAttribute('aria-pressed')!=='true')signal('page')
  page(i)
 })
 function open(){
  $('chapterName').innerHTML=icon('feather')+'旅程手记 <small>'+plot.completed+' / '+chapters.length+' 章已完成</small>'
  $('chapters').innerHTML=chapters.map((title,i)=>{
   const state=i<plot.completed?'done':i===plot.chapter?'active':'locked'
   return '<div class="leafRow '+state+'"><i>'+icon(state==='done'?'check':state==='locked'?'lock':badges[i])+'</i><span class="part">'+chapterNo[i]+'</span><b>'+title+'</b><em>'+({done:'已完成',active:'进行中',locked:'未开启'}[state])+'</em></div>'
  }).join('')
  tabs[1].textContent='四地回信 '+plot.count+'/'+lamps.length
  tabs[2].hidden=!plot.finished
  if(plot.finished)tabs[2].textContent='彩蛋 '+bits(s.secrets)+'/'+secrets.length
  page(0)
 }
 function tick(t){
  if(g.modal||g.trans){banner.hidden=true;return}
  if(plot.completed>seen){
   since=t;seen=plot.completed
   const i=seen-1
   banner.querySelector('i').innerHTML=icon(badges[i])
   banner.querySelector('span').textContent=chapterNo[i]+'  ·  已完成'
   banner.querySelector('b').textContent=chapters[i]
   banner.querySelector('small').textContent=closing[i]
   signal('chapter')
  }
  const age=t-since
  banner.hidden=age>4.35
  if(banner.hidden)return
  const u=Math.min(1,age*2.25),fade=Math.min(1,(4.35-age)*1.4)
  banner.style.opacity=u*fade
  banner.style.transform='translate(-50%,'+((1-u)*18-(1-fade)*22)+'px) scale('+(.9+.1*u)+')'
  sparks.forEach((el,i)=>{
   const k=(age*.48+i*.147)%1,a=i*2.4,d=1-(1-k)**2
   el.style.transform='translate('+(Math.sin(a)*d*Math.min(innerWidth*.5,275))+'px,'+(Math.cos(a)*d*107)+'px) scale('+(1.55-k)+')'
   el.style.opacity=Math.sin(k*Math.PI)
  })
 }
 return {open,tick}
}
