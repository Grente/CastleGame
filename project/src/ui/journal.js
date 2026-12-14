import {signal} from '../audio/music.js'
const {min}=Math
const drawings=[
 '<path d="M39 134v-16h74v16M75 32v84M75 42l38 50H75M70 55l-29 45h29M22 139h105M51 64q-25-9-30 8M105 48q25-7 26 6"/>',
 '<path d="M49 132l8-77 18-15 19 15 7 77zM67 132v-18q9-12 17 0v18M31 136h88"/>'+[0,90,180,270].map(r=>'<g transform="rotate('+(r+18)+' 75 65)"><path d="M75 65V16h-11v34h11M64 24h11M64 32h11M64 41h11" fill="#e8ce97"/></g>').join('')+'<circle cx="75" cy="65" r="6" fill="#ca874a"/>',
 '<path d="M19 111l4-53h18l5 53M58 102l3-58 11-4 12 3 2 60M102 112l4-48h20l4 48M16 114q43 18 117 0"/><ellipse cx="75" cy="76" rx="49" ry="17" transform="rotate(-28 75 76)"/><path d="M75 9l3 10 9 4-9 2-3 12-3-12-10-2 10-4Z"/>',
 '<path d="M15 105l47-62 69 64zM63 44l20 61m-21-60 25-21M62 45 45 27M48 105l17-37 11 37M20 112h111M58 127l39 8m-37-1 38-7M82 128q-15-9-2-21c-2 8 14 11 2 21Z"/>'
]
export function journal(game){
 let i=0
 const el=id=>document.getElementById(id)
 const field=[
  ['原野来信','岩石坡下，羊群正沿着小路往茅草屋走。\n\n我把三枚印记留在了草坡上。沿着岔路去找找，回家再翻这本手记，纸上会多出一些故事。'],
  ['风车丘','顺着西北边的小路走。等叶片绕过塔顶，阳光就会在红瓦上画出一个十字。','风车停转的那一分钟，我听见了麦穗碰撞的声音。磨坊主人送了我一把面粉，明早可以烤一炉面包。'],
  ['星石阵','东边的石柱之间有一座悬空的星盘。即便是在正午，它也记得星星的位置。','在石环正中抬头，白天的星也落进了我的手心。原来星盘一直指向的，是那扇亮着灯的舷窗。'],
  ['旅行营地','向南找一缕细烟。旅行者们把帐篷搭在避风处，柴火旁还留着一个座位。','水壶响了三次，最后一个旅人也到了。我们轮流讲路上的见闻，讲到篝火变成一小朵红花。']
 ]
 const sketches=[
  null,
  ['<path d="M12 132h126M24 127h100M21 59l54-42 54 42H21M32 59v68M119 59v68M50 59v68M100 59v68M25 62q10 26 20 10t22 3t26-2t21 3t13-11M75 8v10"/>','<path d="M24 137l41-80h20l41 80M68 58l-12 81m27-81 12 81M56 76h38M42 99h66M16 49q12-6 26 0t26 0t26 0t26 0M80 37V12l24 25z"/>','<path d="M16 132h118M32 129V76l37-34 37 34v53M18 83l50-50 50 50m-26-29V29h12v36M45 128V93h20v35m12-42h17v18H77z"/>'],
  ['<path d="M26 139h98M49 139V51H101V139M37 51h76L75 12zM75 64v13l10 5M67 139v-28h16v28"/><circle cx="75" cy="77" r="19"/>','<path d="M23 117q-12-54 53-54t52 54zM41 71l10 21m11-27 11 20m12-20 9 21M48 48q-12-10 0-20m27 21q-14-14 0-27m21 27q-10-10 1-20"/>','<path d="M22 52h106v68H22zM23 54l52 40 52-40M22 120l39-38m67 38L89 82"/>'],
  ['<path d="M25 132h100M42 131l7-74h36l7 74M40 57h53V34H40zM38 32l27-19 29 19M50 58l39 73m-5-72-39 72M82 41l53 22-1 9-51-17M131 69v26q0 13-9 2"/>',sketchTower(),'<path d="M19 132V74l32-22v24l32-22v24l27-18 5-35h12l4 107H19M35 97h16v16H35zM68 97h16v16H68zM96 132V96h18v36M120 16q-32 8-47-4"/>']
 ]
 function sketchTower(){return '<path d="M20 138h110M46 136l12-76h35l11 76M49 59h52V46H49zM58 45V28l17-12 18 12v17M53 84h44M50 102h49M32 25L12 17M116 37h26M111 22l13-9"/>'}
 const tales=[
  null,
  [
   ['花藤凉亭','沿湖向西，紫色的花藤爬上了绿顶凉亭。','隔着一串紫花看雪山，山尖像是落在花瓣上。'],
   ['木栈桥','从城堡沿小路走向湖边，找到伸到水中的木桥。','我坐在木桥尽头等风，雪山的倒影被一尾鱼搅碎了。'],
   ['湖畔小屋','顺着湖的东岸走，花径尽头有一间绿顶小屋。','推开窗，甜香一下子涌进屋里。主人送我一束刚采下的野花。']
  ],
  [
   ['镇心钟楼','沿主路向南，钟楼就在小镇中央。','钟声落下来时，枝头的一片枫叶正好停在表盘上。'],
   ['面包工坊','在路口往西，空气里有暖烘烘的麦香。','我把一片脆面包掰成两半，另一半留给了火炉边的朋友。'],
   ['红瓦驿站','沿彩旗向东拐，找一座红瓦驿站。','没有寄出的信夹在了书里，等下一阵顺风。']
  ],
  [
   ['起重吊塔','朝海边走，东面的吊塔正向客轮伸出长臂。','一箱橙子刚刚上岸，码头上的风都有了甜味。'],
   ['海港灯塔','沿着码头往西，找到红白相间的高塔。','隔着蒸汽看过去，灯光像一枚漂在海上的金币。'],
   ['蒸汽工场','从灯塔向北绕过仓库，循着白汽去找红砖工场。','学徒把第一颗亲手做的黄铜齿轮放进我的掌心，还带着一点热气。']
  ]
 ]
 function show(){
   const passages=game.region?[[game.area.name,game.area.caption+'\n\n这里藏着三枚旅行印记。打开地图找找它们，回到屋里再翻这本书。'],...tales[game.region]]:field
   let row=passages[i],got=i&&game.marks[i-1],all=game.marks.every(Boolean)
   el('stencil').innerHTML='<svg viewBox="0 0 150 160" fill="none" stroke="'+(got?'#a45430':'#74603e')+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"><ellipse cx="75" cy="80" rx="73" ry="78" stroke-width=".7" stroke-dasharray="1 4"/>'+(i&&game.region?sketches[game.region][i-1]:drawings[i])+'</svg>'
   el('folio').textContent=i?(got?'✦  印记已收录':'◇  未到访'):'旅行手记  ·  '+game.marks.filter(Boolean).length+' / 3'
   el('leaf').querySelector('h2').textContent=row[0]
   el('leaf').querySelector('p').textContent=!i&&all&&game.region?'这里的三枚印记都收齐了。\n\n转动红门旁的四色转盘，看看下一趟旅程会把我们带到哪里。':!i&&all?'三枚印记都找到了。\n\n城堡的窗台上放着一小袋面粉、一颗星和一枚带着松香的炭块。今晚，就把家停在这里吧。':row[got?2:1]
   el('booknav').querySelector('span').textContent=(i+1)+' / 4'
   el('prev').disabled=i===0;el('next').disabled=i===3
   el('leaf').classList.remove('turn');void el('leaf').offsetWidth;el('leaf').classList.add('turn')
 }
 function advance(d){
  const next=Math.max(0,min(3,i+d))
  if(next===i)return
  i=next;signal('page');show()
 }
 el('prev').onclick=()=>advance(-1);el('next').onclick=()=>advance(1)
 return {advance,open(){i=0;show()}}
}
