import {regions,scarecrow} from '../world/regions.js'
import {hgt} from '../world/land.js'
import {stop,desk,ribbon,people,secrets,bits,encounter,fallingStar,howl} from './errands.js'

import {readStory, restartProgress, storyKey as key} from './progress.js'
const {hypot}=Math
export const chapters=['荒野上的炉火','门上的颜色','心脏的归还','星光指引的归途']
export const chapterNo=['第一章','第二章','第三章','第四章']
export const themes=['点燃冷灶，送出第一封信','用同一扇门，去四个地方','把心脏还给他，把战争停下来','循着戒指的光，把哈尔带回家']
export const lamps=[
 {x:3.36,z:10.36,name:'稻草人旁',speaker:'牧羊人',text:'我把羊赶下山了。山口的门今晚开着，两边的孩子都能来我家睡。'},
 {x:1.19,z:19.55,name:'木栈桥头',speaker:'摆渡人',text:'我把最后一条船推下了水。只要对岸也亮着灯，我就过去接人。'},
 {x:-1.36,z:32.55,name:'钟楼广场',speaker:'守钟人',text:'钟楼收到了两封停战书。两边都签了字，可谁也听不见对岸的钟。'},
 {x:-18.45,z:19.48,name:'海港灯塔旁',speaker:'灯塔看守',text:'船长们约好了，听见三声钟响就一起返航。你能让海峡两岸同时听见吗？'}
]
const home={x:1.1,z:-2.54,y:1.37},wood={x:2.01,z:-1.66,y:.98}
const bedside={x:.08,z:1.28,y:1.45},bell={x:-.92,z:-.76,y:2.37}
function read(){
 try{
  const s=readStory()
  if(!Number.isInteger(s?.step)||s.step<0||s.step>7||!Number.isInteger(s.mask)||s.mask<0||s.mask>15||
   (s.step<3&&s.mask!==0)||(s.step>=4)!==(s.mask===15))return null
  return s
 }catch{return null}
}
export function story(g,tip){
 const s=read()||{step:0,mask:0,heard:false,region:0,zone:'out'}
 // A v1 save that already reached the colour dial keeps the unlocked doors.
 s.post=Number.isInteger(s.post)?Math.max(0,Math.min(3,s.post)):s.step>=3?3:0
 s.bound=s.bound??(s.step>=4)
 s.ribbon=s.ribbon??(s.step>=6)
 // Step 7 still means peace everywhere in the world. Old endings start at
 // the desk, with the lamps, discoveries and unlocked doors intact.
 if(s.step!==7||!Number.isInteger(s.homecoming)||s.homecoming<0||s.homecoming>3)s.homecoming=0
 s.stars=(s.stars|0)&127;s.secrets=((s.secrets|0)&14)|(s.stars===127?1:0)
 let age=0,echo=false
 let heat=s.step>=3?1:0,lines=[],focus='',talkAt=0,canSave=true
 const count=()=>lamps.filter((_,i)=>s.mask&(1<<i)).length
 const lit=i=>!!(s.mask&(1<<i))
 const next=()=>!lit(g.dest)?g.dest:lamps.findIndex((_,i)=>!lit(i))
 const chapter=()=>s.step===7?3:s.post<3?0:!s.bound?1:2
 const finished=()=>s.step===7&&s.homecoming===3
 const completed=()=>finished()?4:chapter()
 const canTravel=()=>s.step>=3&&s.post===3
 const needsDesk=()=>s.step===3&&s.post===0||s.step===4&&!s.bound
 function briefing(){
  if(s.step===3&&s.post===0)return '绕到餐桌左边，在摊开的手记旁拿起红蜡封的信。'
  if(s.step===3&&s.post===1)return '从客厅右侧上楼，推开星芒门，走到走廊尽头。圆窗右边的舵轮门通往驾驶室。靠近船舵按 E，也可在户外按 C。向北驶入邮站的金色光圈，城堡会自动停驻。'
  if(s.step===3&&s.post===2)return '靠近北坡邮筒旁的阿榛，把信亲手交给她。'
  if(s.step===4&&!s.bound)return '将四封回信带到一层左边的书桌旁。按 E 把四张信纸拼在一起。'
  if(s.step===6&&!s.ribbon)return '床边的矮书桌上有一条蓝缎带，拿上它去修补钟绳。'
  if(s.step===7)return [
   '回一楼客厅，绕到餐桌左边。哈尔留在书桌上的戒指，正朝着红门发光。',
   '在客厅红门旁转动门盘，选蓝色去繁花湖畔。沿小路向西走，接住花藤凉亭前的流星。',
   '带着星光回到一楼炉台，在火灵身旁呼唤哈尔的名字。'
  ][s.homecoming]
 }
 function atPost(){
  return g.driving&&g.region===0&&s.step===3&&s.post===1&&Math.hypot(g.c.x-stop.x,g.c.z-stop.z)<stop.r
 }
 function deliveredToStop(){
  s.post=2;save()
 }
 function trail(){
  if(s.step<3)return s.step
  if(s.step===3)return 3+s.post
  if(!s.bound)return 7
  if(s.step===4)return 8
  if(s.step===5)return 9
  if(s.step===6)return s.ribbon?11:10
  return 12+s.homecoming
 }
 function save(){
  s.region=g.region;s.zone=g.zone
  try{localStorage.setItem(key,JSON.stringify(s))}catch{canSave=false}
 }
 function arrive(){
  if(g.zone==='hall'&&s.step===0)s.step=1
  if(s.step>0||s.heard)save()
 }
 function say(scene,...pages){
  focus=scene;age=0;lines=pages;talkAt=0;g.modal='talk'
  if(!echo)save()
 }
 function advance(skip=false){
  if(focus==='baker'&&!skip){wonder(2);return}
  if(!skip&&++talkAt<lines.length){
   age=0
   return
  }
  age=0;echo=false
  g.modal='';focus='';lines=[];talkAt=0
 }
 function cold(){
  tip(s.step===2?'把干柴放进炉膛，点燃炉火。':'先到一层炉台右边取干柴，再生火。','锅炉里没有蒸汽',3.3)
 }
 function lightAt(i){
  const q=lamps[i]
  return {...q,y:hgt(q.x,q.z)}
 }
 function nearby(x,z){
  const within=(p,r)=>hypot(p.x-x,p.z-z)<r
  if(g.zone==='hall'){
   if(s.step===7){
    if(s.homecoming===0&&within(desk,1.96))return {id:'ring',label:'戴上哈尔的指路戒指'}
    if(s.homecoming===2&&within(home,2.02))return {id:'promise',label:'在炉边呼唤哈尔'}
    if(finished()&&within(howl,1.7)&&hypot(howl.x-x,howl.z-z)<hypot(home.x-x,home.z-z))return {id:'howl',label:'和哈尔说话'}
   }
   if(needsDesk()&&within(desk,1.96))return {id:s.post===0?'letter':'assemble',label:s.post===0?'取走红蜡封的信':'拼合四封回信'}
   if(s.step===1&&(within(wood,1.66)||within(home,1.73)))return {id:'wood',label:'拾取干柴'}
   if(s.step===2&&within(home,2.02))return {id:'ignite',label:'添柴，点燃冷灶'}
   if(s.step===4&&s.bound&&within(home,2.02))return {id:'heart',label:'接过魔法师的心脏'}
  }
  if(g.zone==='bed'&&s.step===5&&within(bedside,1.96))return {id:'restore',label:'把心脏还给他'}
  if(g.zone==='bed'&&s.step===6&&!s.ribbon&&within(ribbon,1.76))return {id:'ribbon',label:'拾起蓝缎带'}
  if(g.zone==='bridge'&&s.step===6&&s.ribbon&&within(bell,1.99))return {id:'bell',label:'系上缎带，敲响停战钟'}
  if(g.zone==='out'&&!g.driving&&g.region===1&&s.step===7&&s.homecoming===1&&within(fallingStar,2.85))
   return {id:'star',label:'接住花丛中的流星'}
  if(g.zone==='out'&&!g.driving&&canTravel()&&s.step===3&&!lit(g.region)&&within(lamps[g.region],3.65))
   return {id:'lamp',label:'点亮'+regions[g.region].tint+'色风灯'}
  if(g.zone==='out'&&!g.driving)return encounter(g,s,x,z)
  return null
 }
 function wonder(i){
  const first=!(s.secrets&(1<<i))
  s.secrets|=1<<i
  const q=secrets[i]
  say(q.scene,[q.name,q.found,'继续探索',first?'意外的发现':regions[i].name])
 }
 function ending(){
  say('bell',['四地的回音','第一声，钟楼应和。第二声，海面安静了。第三声刚响，对岸也传来了钟声。','望向窗外','停战钟已敲响'],
   ['战争结束了','白旗升起，鸽群飞过屋顶，船队转向了家乡。今天，四个地方都能听见同一个好消息。','回到炉边'],
   ['火灵','我把早饭做好了。哈尔飞去给最后一艘船引路，船都靠岸了，他的那份还在这儿呢。你看，书桌上有什么在发光？',echo?'结束回放':'去看看戒指','第三章完成 · 四盏风灯长明'])
 }
 function homecoming(){
  say('promise',['炉边的呼唤','你对着炉火轻声说：“哈尔，那天你接住了流星，今天换我接住你。往亮着炉火的地方走吧，我在这里等你。”','伸出戴着戒指的手','炉火映亮了戒指'],
   ['哈尔','我听见你叫我，一回头就看见了那扇红门。我回来了。咦，平底锅里还给我留了一个鸡蛋？',echo?'结束回放':'欢迎回家','第四章完成 · 哈尔留在了客厅'])
 }
 function replay(home=false){
  if(s.step!==7||home&&!finished())return
  echo=true
  if(home)homecoming()
  else ending()
 }
 function act(id){
  if(id==='letter'&&s.step===3&&s.post===0){
   s.post=1
   say('letter',['未寄出的信','“阿榛，别再把信退回来了。就算找不到收信人，也请替我在每一扇门外留一盏灯。”','带上信','获得红蜡封信件'],
    ['火灵','北坡的邮筒还在。去二楼走廊尽头，圆窗右边挂着舵轮的那间就是驾驶室。你朝北开进金色光圈，我来帮你停稳。','去送信'])
  }else if(id==='mail'){
   if(s.post===2){
    s.post=3
    say('mail',['邮差阿榛','这枚蜡印！我等了它整整一个冬天。那场大雾以后，山口再也没来过一封信。','交给她','北坡邮站 · 信件送达'],
     ['邮差阿榛','我把门盘的钥匙交给你。去草坡、湖畔、老城和海港点亮风灯吧。四处的回信合在一起，就是一张回家的地图。','收下钥匙','四色门盘已开启'])
   }else say('mail',['邮差阿榛',s.step===7?'你听，风里再也没有警报了。今天要送的信，每一封都找到了主人。':'东边的石阵原本有七盏星灯。观星的老先生说，点亮它们，白天也能看见流星。'])
  }else if(id==='dog')say('dog',['邮差的小狗','它把鼻尖埋进你的掌心，又摇着尾巴跑去闻邮袋。袋子里藏着一小块烤得金黄的面包。','拍拍它的头'])
  else if(id==='elder'&&s.stars===127)say('elder',['观星老人','我把七颗星换成了七个孩子的名字。每当他们找不到家，抬头就能认出自己的那一颗。','和他一起看星星'])
  else if(id==='baker')say('baker',['面包师','最后一炉要赶在晚饭前送到。替我把这扇窗推开一点，好吗？','推开窗'])
  else if(id.startsWith('stone')&&g.region===0){
   const i=Number(id.slice(5));if(!(i>=0&&i<7)||s.stars&(1<<i))return false
   s.stars|=1<<i
   if(s.stars===127)wonder(0)
   else{save();tip('沿石环寻找下一颗暗淡的星石','星石亮起  ·  '+bits(s.stars)+' / 7',1.45)}
  }else if(id==='奇遇'+g.region)wonder(g.region)
  else if(id==='assemble'&&s.step===4&&!s.bound){
   s.bound=true
   say('assemble',['四封回信','四张信纸的缺口拼成了一颗心。金线从纸上浮起来，沿着桌角一路延伸到炉火里。','跟随金线','四地的回音已汇合'],
    ['火灵','听见了吗？楼上传来了第二个人的呼吸声。他找到回来的路了。','回到炉边'])
  }else if(id==='ribbon'&&s.step===6&&!s.ribbon){
   s.ribbon=true
   say('ribbon',['蓝缎带','缎带上缝着四个小小的结。把它系在断开的钟绳上，四盏风灯就能把钟声送到两岸。','带去船舵旁','获得蓝缎带'])
  }else if(id==='crow'){
   if(s.step<3){
    s.heard=true
    say('crow',['稻草人','听，山那头又响起了空袭警报。城堡停了三天，只有你一个人敢过来。'],
     ['稻草人','拉下楼梯，推开红门。炉子右边还有一捆干柴。等烟囱冒烟，我就知道你平安了。','去城堡生火'])
   }else if(s.step===7)say('crow',['稻草人','听见了吗？今天山谷里响的，全是羊铃。','去看看羊群'])
   else say('crow',['稻草人','西北边有风车，东边立着石环。等大家回来了，我们就在南边的篝火旁吃晚饭。'])
  }else if(id==='wood'&&s.step===1){
   s.step=2
   say('wood',['柴捆下的字条','“要是我没回来，替我照看一下炉子。那小家伙怕冷，别让它一个人过夜。”','收好干柴','获得一捆干柴和一盒火柴'])
  }else if(id==='ignite'&&s.step===2){
   s.step=3
   say('ignite',['火灵','好暖和……水壶又响了！现在城堡也能走了。','听它说下去','锅炉恢复蒸汽 · 已可驾驶'],
    ['火灵','魔法师把心借给了我，自己却在战火里迷了路。我能听见他的心跳，可他听不见回家的声音。'],
    ['火灵','左边的书桌上有封没寄出去的信。请把它送到北坡邮站，交给一个叫阿榛的邮差。','去找信件'])
  }else if(id==='lamp'&&canTravel()&&s.step===3&&!lit(g.region)){
   const q=lamps[g.region]
   s.mask|=1<<g.region
   const lines=[[q.speaker,q.text,'收下回信',regions[g.region].name+' · 风灯已亮  '+count()+' / 4']]
   if(s.mask===15){
    s.step=4
    lines.push(['最后一封信','每一张信纸都只有四分之一枚印章。把它们带回一层的书桌，看看能拼出什么。','回到书桌'])
   }
   say('lamp',...lines)
  }else if(id==='heart'&&s.step===4&&s.bound){
   s.step=5
   say('heart',['火灵','他回来了，就在楼上。快把这颗心还给他！','小心捧起心脏','获得魔法师的心脏'],
    ['火灵','别担心我。现在有四处人家愿意分我一盏灯的火，我想留在这里，自己选的。','去楼上'])
  }else if(id==='restore'&&s.step===5){
   s.step=6
   say('restore',['魔法师','原来我一直把自己的心跳当成了远处的鼓声。谢谢你，我终于能听见他们在说什么了。','听听他的办法','心脏已归还'],
    ['魔法师','两岸都签了停战书，可钟绳断了。床边的书上有条蓝缎带，带上它去修好钟绳吧。','找蓝缎带'])
  }else if(id==='bell'&&s.step===6&&s.ribbon){
   s.step=7;ending()
  }else if(id==='ring'&&s.step===7&&s.homecoming===0&&g.zone==='hall'){
   s.homecoming=1
   say('ring',['指路戒指','信纸下面压着一枚戒指。你刚戴上它，蓝宝石就亮了。一线微光越过餐桌，落在门盘的蓝色那一格。','问问火灵','获得哈尔的指路戒指'],
    ['火灵','我们解开契约以后，哈尔的旧魔法也快用完了。瞧，戒指指向了我们初遇的那片花海。去湖边的花藤凉亭找找吧！','去繁花湖畔'])
  }else if(id==='star'&&s.step===7&&s.homecoming===1&&g.region===1&&g.zone==='out'&&!g.driving){
   s.homecoming=2
   say('star',['花海里的流星','星光碰到戒指的一瞬间，你看见少年哈尔站在花丛里。那是很久以前，他把心交给火灵的夜晚。','听听风里的声音','流星落进了戒指'],
    ['风里的声音','风里传来哈尔的声音：“回家的门……在哪儿呢？”你握紧戒指，想起城堡里那团一直亮着的炉火。','把星光带回城堡'])
  }else if(id==='promise'&&s.step===7&&s.homecoming===2&&g.zone==='hall'){
   s.homecoming=3;homecoming()
  }else if(id==='howl'&&finished()&&g.zone==='hall'){
   say('howl',['哈尔',[
    '你听，羊铃响了。要是今天不赶路，我们就把窗户都打开，在这里晒一下午太阳吧。',
    '花藤凉亭旁边那片花海，我小时候常去。下次一起去吧，带上野餐篮，走慢一点。',
    '钟楼又报时了。以前我听到钟响就得出门，现在只要记得把水壶从炉子上拿下来。',
    '刚才港口有一艘船向我们鸣笛。船长认得这扇红门，还说下次会捎些橘子来。'
   ][g.region],'陪他坐一会儿'])
  }else return false
  return true
 }
 function goal(){
  const indoor=g.zone!=='out',step=s.step
  const room=(id,name,task=name)=>({...g.rooms[g.zone].points.find(p=>p.id===id),name,task})
  if(finished())return null
  if(g.driving&&s.post===1)return {...stop,y:hgt(stop.x,stop.z)+6.5,name:'北坡邮站',task:'驶入北坡邮站的金色光圈'}
  if(g.driving)return {name:'停驻',task:'停驻放梯，再下车继续旅程'}
  if(!indoor){
   const e=g.lens.position,[x,z]=g.world(1.42,4.1),near=hypot(e.x-x,e.z-z)<6
   if(step===7&&s.homecoming===1&&g.region===1)
    return {...fallingStar,y:hgt(fallingStar.x,fallingStar.z)+2.42,name:'流星',task:'去花藤凉亭前接住流星'}
   if(step===0&&!s.heard&&!near&&!g.parked)
    return {...scarecrow,y:hgt(scarecrow.x,scarecrow.z)+3.9,name:'稻草人',task:'上坡找城堡右边的稻草人'}
   if(step===3&&s.post===1)return {x,z,y:g.c.y+5,name:'掌舵',task:'按 C 或点「驾驶」，送信去北坡'}
   if(step===3&&s.post===2)return {...people.mail,y:hgt(people.mail.x,people.mail.z)+2.34,task:'把信交给邮筒旁的阿榛'}
   if(step===3&&s.post===3&&!lit(g.region)){
    const q=lightAt(g.region)
    return {...q,y:q.y+3.38,name:'风灯',task:'点亮'+q.name+'的风灯'}
   }
   if(g.town)return {x,z,y:g.c.y+2.83,name:'小屋红门',task:near?'推开小屋的红门':step===3?'回红门小屋，换一种颜色':'回到红门小屋'}
   return {x,z,y:g.c.y+4.76,name:'城堡红门',task:!g.parked?'到红门下放下楼梯':near?'走上楼梯，推开红门':step===3&&s.post===3?'回城堡，转动门盘换个颜色':'回到城堡'}
  }
  if(g.zone==='bed'&&step===6&&!s.ribbon)return {...ribbon,name:'蓝缎带',task:'取走床边书上的蓝缎带'}
  if(g.zone==='bed')return step===5?{...bedside,name:'床尾',task:'走到床边，把心脏还给他'}:room('back','二楼走廊',step===6&&s.ribbon?'出卧室左转，去走廊尽头敲钟':'推门回到二楼走廊')
  if(g.zone==='bridge'&&s.post===1)return room('drive','船舵','掌舵前往北坡邮站')
  if(g.zone==='bridge')return step===6&&s.ribbon?{...bell,name:'停战钟',task:'走到船舵左侧，敲响停战钟'}:room('salon','二楼走廊','推门回到二楼走廊')
  const toBed=step===5||step===6&&!s.ribbon
  const toBridge=step===3&&s.post===1||step===6&&s.ribbon
  if(g.zone==='corridor'){
   if(toBed)return room('bedroom','卧室','找走廊中段左侧的月牙蓝门')
   if(toBridge)return room('bridge','驾驶室','到走廊尽头，推开圆窗右侧的舵轮门')
   return room('down','客厅楼梯','从走廊入口回客厅')
  }
  if(toBed||toBridge)return room('stairs','二楼走廊',toBed?'上楼推开星芒门，去卧室':'上楼推开星芒门，去驾驶室')
  if(step<=1)return {...wood,name:'干柴',task:'拾取炉台右侧的干柴'}
  if(step===2)return {...home,name:'冷灶',task:'靠近炉膛，添柴生火'}
  if(needsDesk())return {...desk,name:'书桌',task:s.post===0?'去左边的书桌取信':'在左边的书桌拼合四封回信'}
  if(step===3&&s.post===2)return room('exit','红门','出门把信交给阿榛')
  if(step===3){
   const i=next(),a=regions[i]
   return room('exit','四色门',lit(g.dest)?'去红门旁，转到'+a.tint+'色':'从红门去'+a.name)
  }
  if(step===4)return {...home,name:'心脏',task:'靠近炉台，接过心脏'}
  if(step===7){
   if(s.homecoming===0)return {...desk,name:'指路戒指',task:'到左侧书桌拿起指路戒指'}
   if(s.homecoming===1)return room('exit','四色门',g.dest===1?'推开红门，去繁花湖畔':'到红门旁，把门盘转到蓝色')
   return {...home,name:'炉火',task:'带着星光，在炉边呼唤哈尔'}
  }
 }
 function dialText(i){
  if(s.step===7&&s.homecoming===1&&i===1)return '戒指的光指向花藤凉亭'
  if(s.step!==3)return regions[i].caption
  return lamps[i].name+'的风灯  ·  '+(lit(i)?'已点亮':'等待火种')
 }

 return {
  s,arrive,advance,act,nearby,goal,lightAt,cold,lit,next,dialText,replay,atPost,deliveredToStop,briefing,trail,
  restart(index){return restartProgress(s,index)},
  get canTravel(){return canTravel()},get completed(){return completed()},get finished(){return finished()},
  get sceneAge(){return age},get finale(){return focus==='bell'&&talkAt>=1},
  get warm(){return s.step>=3},get heat(){return heat},get chapter(){return chapter()},
  get count(){return count()},get peace(){return s.step===7},get canSave(){return canSave},
  get heart(){if(!s.bound&&s.step===4)return 0;return Math.min(3,Math.max(0,s.step-3))},
  get page(){return lines[talkAt]},get scene(){return focus},get pageNo(){return talkAt+1},get total(){return lines.length},
  tick(dt){if(focus)age+=dt;heat=Math.min(1,heat+dt*(s.step>=3?1.1:0))}
 }
}
