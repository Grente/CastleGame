import * as T from 'three'
import {bridgeDeck} from '../castle/interior.js'
import {badges,chaptersUI} from './chapters.js'
import {chapterNo,chapters} from '../story/story.js'
import {bits,secrets} from '../story/errands.js'
const $=id=>document.getElementById(id)
const icons={
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 torch:'<path d="M13 2c-4 6 3 7-1 11 0-3-2-5-4-5 1 4-4 5-3 10a8 8 0 0 0 15-2c1-6-4-11-7-14Z"/><path d="M14 22c2-3 1-5-1-7-1 3-5 4-2 7"/>',
 lamp:'<path d="M11 5c-5-5 7-5 2 0M6 8l4-3h4l4 3 2 1H4zM6 9l1 10h10l1-10M8 19l-2 3h12l-2-3M12 11l2 4-2 2-2-2z"/>',
 heart:'<path d="M12 21 3 12a5.6 5.6 0 0 1 8-8l1 1 1-1a5.6 5.6 0 0 1 8 8Z"/><path d="m3 12 5-1 2-3 3 7 2-4 6 1"/>',
 bell:'<path d="M9 20q3 5 6 0M5 12V9a7 7 0 0 1 14 0v3l3 5H2zM12 2V1M6 14h12"/>',
 star:'<path d="M12 1c0 7 5 11 11 11-6 0-11 4-11 11C12 16 7 12 1 12 7 12 12 8 12 1Z"/>',
 ring:'<path d="m7 5 2-3h6l2 3-5 5zM7 5h10"/><path d="M9 8a7 7 0 1 0 6 0"/>',
 feather:'<path d="M3 22 18 7M7 18l-1-4 2-5 9-7 5-1-1 8-3 1 1 2-5 4z"/>'
}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+icons[k]+'</svg>'
const styles=`
#quest,#storyLog,#storyTalk{--ink:#123032;--cream:#fff2cb;--copper:#efc079}
#quest{position:absolute;left:var(--pad);top:calc(var(--pad) + 105px);display:grid;grid-template-columns:32px auto;align-items:center;gap:3px 11px;text-align:left;white-space:normal;color:var(--cream);padding:11px 23px 12px 12px;background:linear-gradient(104deg,#102d30ed,#102d30c2 82%,#102d3052);border-radius:5px 15px 15px 5px;border-left:2px solid var(--copper);box-shadow:0 3px 14px #0002;text-shadow:0 1px 3px #14272a;max-width:min(335px,42vw)}
#quest:hover{background:#173837ef}
#questIcon{grid-row:1 / 3;width:32px;height:32px;color:var(--copper);display:grid;place-items:center;background:#f8cc6a10;border:1px solid #f0c17a99;border-radius:50%}
#questIcon svg{width:20px;height:20px}
#quest small{display:block;color:#ffdb91;font-size:13px;font-weight:600;letter-spacing:.09em}
#questText{font-size:15px;line-height:1.45;font-weight:500;text-wrap:pretty}
#questRoute{display:flex;grid-column:2;align-items:center;gap:6px;color:#bfe4d9;font-size:12px}
#questRoute i{display:block;border:solid currentColor;border-width:0 1px 0 0;width:0;height:10px;position:relative;margin:0 4px}
#questRoute i:before{content:"";position:absolute;top:0;left:-2px;width:4px;height:4px;transform:rotate(45deg);border:solid currentColor;border-width:1.5px 0 0 1.5px}
#goalPoint{position:absolute;pointer-events:none;width:24px;height:32px;translate:-50% -100%;filter:drop-shadow(0 1px 3px #34210ee6);animation:guideBob 2.3s ease-in-out infinite}
#goalPoint:before,#goalPoint:after{content:"";position:absolute;transform:rotate(45deg);background:#154346bd;border:2px solid #ffe7a0;left:5px;top:5px;width:14px;height:14px}
#goalPoint:after{left:10px;top:10px;width:4px;height:4px;background:#ffe9a2}
@keyframes guideBob{50%{transform:translateY(-5px)}}
#storyTalk,#storyLog{position:absolute;inset:0;pointer-events:auto;z-index:7;display:grid;overflow:auto;touch-action:pan-y;justify-items:center;align-items:end;padding:18px 12px max(5.8vh,env(safe-area-inset-bottom));background:linear-gradient(transparent 50%,#09161772)}
#talkBox,#questPage{box-sizing:border-box;width:min(620px,95vw);color:var(--cream);border:1px solid #ffd990b8;border-radius:15px;background:linear-gradient(122deg,#15373af7,#112428f9);box-shadow:0 10px 38px #070e164d,inset 0 0 0 4px #143035,inset 0 0 0 5px #f5d89638;animation:notice-in .25s ease-out}
#talkBox{padding:18px 26px 15px;cursor:pointer;touch-action:manipulation}
#talkBox header{display:flex;align-items:center;gap:11px;color:#ffda92;font:600 19px/1.5 KaiTi,STKaiti,serif;letter-spacing:.07em}
#talkBox header:after{content:"";height:1px;flex:1;background:linear-gradient(to right,#eac48091,transparent)}
#talkIcon{width:25px;height:25px;display:flex}
#speech{white-space:pre-line;letter-spacing:.04em;font:500 clamp(18px,1.48vw,23px)/1.62 KaiTi,STKaiti,serif;margin:10px 0;text-wrap:pretty}
#talkBox footer{display:flex;gap:10px;justify-content:space-between;align-items:center;color:#abdace;font-size:14px}
#talkNext{padding:5px 0 5px 12px;font-size:15px;letter-spacing:.04em;color:#ffe2a2}
#talkNext kbd{width:23px;height:23px;font-size:14px}
#talkNext:after{content:"";width:6px;height:6px;transform:rotate(45deg);border:solid currentColor;border-width:1.5px 1.5px 0 0}
#storyLog{align-items:center;padding:14px;background:#0717177d;backdrop-filter:blur(5px)}
#questPage{position:relative;max-height:92vh;overflow-y:auto;padding:26px 32px;background:radial-gradient(ellipse at 70% -40%,#305a53,transparent 70%),#112d32}
#questPage h2{font:600 26px/1.5 KaiTi,STKaiti,serif;letter-spacing:.12em;margin:0 0 6px;color:#ffe0a0}
#questTheme{margin:0;color:#dbe9dd}
#questNow{padding:13px 16px;margin:18px 0 12px;line-height:1.7;background:#061c2099;border-left:2px solid var(--copper)}
#questNow b{color:#ffd992;font-weight:500}
#letters{padding:0;list-style:none}
#letters li{display:grid;grid-template-columns:21px 1fr auto;align-items:center;gap:4px 10px;border-top:1px solid #f3db971e;padding:11px 1px}
#letters li i{display:block;width:15px;height:15px;border:1px solid #f6e0ae;border-radius:50%;background:var(--color)}
#letters li small{color:#b1d2c9;font-size:13px}#letters li span{grid-column:2/-1;color:#ffeaca;line-height:1.7}
#letters strong{color:#ffd581;font-size:14px}
#questPage footer{font-size:13px;color:#b3d4ce;line-height:1.7}
@media (max-width:840px),(orientation:portrait){
 #quest{top:calc(max(19px,env(safe-area-inset-top)) + 79px);max-width:min(278px,78vw);padding:7px 12px 8px 10px;display:flex;flex-direction:column;align-items:flex-start;gap:2px}
 #quest small,#questRoute{font-size:12px}#questText{font-size:14px}#questIcon{display:none}
 #storyTalk{padding-bottom:max(21px,env(safe-area-inset-bottom))}
 #talkBox{padding:14px 19px 12px}#speech{font-size:18px}#talkBox header{font-size:18px}
 #questPage{padding:21px 19px 24px}#questPage h2{font-size:21px}#letters li{gap:3px 6px}
 #talkNext{font-size:14px;flex-shrink:0}#talkBox footer{font-size:13px}
}
@media (max-height:530px){
 #quest{top:82px;padding:5px 9px;max-width:37vw;display:block}#questIcon,#questRoute{display:none}
 #questText{font-size:13px}#quest small{font-size:12px}
 #storyTalk{padding-bottom:8px}#talkBox{padding:9px 18px}#speech{font-size:16px;margin:4px 0}
}
`
const sceneIcons={crow:'feather',wood:'torch',ignite:'torch',lamp:'lamp',heart:'heart',restore:'heart',bell:'bell',ring:'ring',promise:'heart',howl:'feather'}
const guides=[
 '山那边传来警报，城堡的烟囱一点动静也没有。从牧场沿小路上坡，可以找城堡右边的稻草人问路，也可以直接到红门下放梯，走上去再推门。',
 '城堡失去了蒸汽。走到炉台前，找右边用红布扎好的小捆干柴。',
 '你找到了干柴和火柴。把干柴放进冷灶，划亮火柴。',
 '在红门旁转动门盘，选好颜色后开门。靠近风灯传递火种，再回红门换一种颜色。顺序随你。',
 '四封回信都到了。走到炉边，接过火灵手里的心脏。',
 '小心捧着他的心，从客厅右侧上楼，推开星芒门。走廊中段左侧有一扇带月牙的蓝门，推门进入卧室，走到床边。',
 '带上缎带，出卧室左转，沿走廊走到尽头。推开圆窗右边的舵轮门，拉动船舵左侧的钟绳，让两岸同时听见停战的约定。',
 '回到一层客厅，随时可以在炉边找到哈尔。四扇门也都还开着，去看看风灯上的白旗，找找各地的彩蛋吧。'
]
export function storyUI(g,command){
 const root=$('ui'),plot=g.story,s=plot.s
 const style=document.createElement('style');style.textContent=styles;document.head.append(style)
 root.insertAdjacentHTML('beforeend',`
 <div id="goalPoint" hidden></div>
 <button id="quest" title="查看剧情与回信（J）"><span id="questIcon"></span><small id="questTitle"></small><span id="questText"></span><span id="questRoute"><i></i><span></span></span></button>
 <div id="storyTalk" hidden><section id="talkBox" role="dialog" aria-labelledby="speaker" aria-describedby="speech">
 <header><span id="talkIcon"></span><b id="speaker"></b></header>
 <div id="speech" aria-live="polite"></div><footer><span id="receipt"></span><button id="talkNext"><kbd>E</kbd><span></span></button></footer></section></div>
 <div id="storyLog" hidden><section id="questPage" role="dialog" aria-labelledby="chapterName">
 <button class="close" title="返回游戏" id="logClose">×</button><h2 id="chapterName"></h2><p id="questTheme"></p><div id="questNow"></div><ul id="letters"></ul><footer id="saveNote"></footer>
 </section></div>`)
 $('quest').onclick=()=>command('j')
 $('storyTalk').onclick=()=>command('e')
 $('logClose').onclick=()=>command('escape')
 $('storyLog').onclick=e=>{if(e.target===$('storyLog'))command('escape')}
 const book=chaptersUI(g,icon,guides)
 $('endAgain').onclick=()=>command('replay')
 $('homeAgain').onclick=()=>command('replayHome')
 const up=new T.Vector3(0,1,0),point=new T.Vector3()
 let last=''
 function refresh(touch){
  const page=plot.page
  $('quest').hidden=!!g.modal
  $('goalPoint').hidden=true
  $('storyTalk').hidden=g.modal!=='talk'
  $('storyLog').hidden=g.modal!=='story'
  if(g.modal==='talk'&&page){
   $('talkIcon').innerHTML=icon(sceneIcons[plot.scene]||'star')
   $('speaker').textContent=page[0];$('speech').textContent=page[1]
   $('talkNext').firstElementChild.hidden=touch
   $('talkNext').lastElementChild.textContent=page[2]||(plot.pageNo<plot.total?'继续':'知道了')
   $('receipt').textContent=page[3]||(plot.total>1?plot.pageNo+' / '+plot.total:'')
  }
  if(g.modal==='story'){
   book.open()
   $('saveNote').textContent=plot.canSave?'故事进度自动保存在当前浏览器。旅行印记可自由收集。':'当前浏览器禁用了本地存储，进度只在这次游玩中保留。'
   $('questPage').scrollTop=0
  }
 }
 function draw(cam){
  const goal=plot.goal(),tag=[goal?.task,s.step,s.mask,g.driving,s.post,s.bound,s.ribbon,s.homecoming,s.secrets,g.region,g.zone].join()
  const marker=$('goalPoint')
  marker.hidden=true
  if(tag!==last){
   last=tag
   const chapter=plot.chapter
   if(plot.finished){
    const count=bits(s.secrets),local=g.zone==='out'&&!(s.secrets&(1<<g.region))
    $('questIcon').innerHTML=icon('star')
    $('questTitle').textContent='四章完结 · 彩蛋 '+count+'/'+secrets.length
    $('questText').textContent=count===secrets.length?'四地彩蛋已集齐':local?secrets[g.region].hint:'翻开手记，看看四地的线索'
    $('quest').title='查看彩蛋线索与回信（J）'
   }else{
    $('questIcon').innerHTML=icon(badges[chapter])
    $('questTitle').textContent=chapterNo[chapter]+' · '+chapters[chapter]+(chapter===1?'　'+plot.count+'/4':'')
    $('questText').textContent=goal?.task
   }
   $('questRoute').hidden=goal?.x===undefined
  }
  if(goal?.x===undefined)return
  const eye=g.driving?g.c:g.lens.position,dx=goal.x-eye.x,dz=goal.z-eye.z,d=Math.hypot(dx,dz)
  const angle=Math.atan2(dx,-dz)+g.angle
  $('questRoute').firstElementChild.style.transform='rotate('+angle+'rad)'
  $('questRoute').lastElementChild.textContent=d<1.75?'就在附近':Math.ceil(d)+' 米'
  if(g.trans||d<1.36)return
  point.set(goal.x,goal.y+(goal.id?1.02:0),goal.z)
  if(g.cockpit){
   point.x-=g.c.x;point.y-=g.c.y+bridgeDeck;point.z-=g.c.z
   point.applyAxisAngle(up,-g.c.face);point.z+=3.55
  }
  point.project(cam)
  if(point.z>1||point.z< -1||Math.abs(point.x)>.955||point.y>.79||point.y<-.78)return
  marker.style.left=(50+point.x*50)+'%';marker.style.top=(50-point.y*50)+'%';marker.hidden=false
 }
 return {refresh,draw,tick:book.tick}
}
