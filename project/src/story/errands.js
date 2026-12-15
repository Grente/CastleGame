// All locations are on walkable ground. The delivery stop uses the castle's
// centre while the recipient waits just outside the parking circle.
export const stop={x:-3,z:-32,r:5.8}
export const desk={x:-3.89,y:1.34,z:2.92}
export const ribbon={x:2.01,y:1.31,z:.72}
export const fallingStar={x:-31.8,z:21.6}
export const howl={x:2.84,z:-.30}
export const people={
 mail:{x:6.8,z:-29,name:'邮差阿榛',face:-.3},
 dog:{x:8.36,z:-28.34,name:'阿榛的小狗',face:-.56},
 elder:{x:42.86,z:-10.52,name:'观星老人',face:.08},
 baker:{x:-18,z:26,name:'面包师',face:1.55}
}
export const secrets=[
 {x:39,z:-13,scene:'星阵',name:'七星之夜',hint:'星石阵边，七个尖顶还在等待星光。',found:'老人把七颗星的名字，换成了七个归家人的名字。'},
 {x:3,z:34,scene:'湖',name:'湖上的翅膀',hint:'沿木栈桥一直走，听听水面下的声音。',found:'睡莲打开，蓝蝶从水面飞向雪山。'},
 {x:-18,z:26,scene:'面包',name:'趁热送达',hint:'面包工坊门前，有人正数着刚出炉的面包。',found:'新鲜的长面包追着麦穗，一户一户飞过屋顶。'},
 {x:7,z:24,scene:'船',name:'无人当班的船',hint:'起重吊塔前，沿码头往海边走。',found:'没有水手，金色的风帆却自己鼓了起来。'}
]
export const stones=Array.from({length:7},(_,i)=>{
 const a=i*Math.PI*2/7+.15
 return {x:39+2.221*Math.sin(a),z:-13+2.221*Math.cos(a),i}
})
export const bits=n=>n.toString(2).replaceAll('0','').length
export function canSee(id,g){
 return id==='baker'?g.region===2:g.region===0&&(id!=='elder'||g.story.s.stars===127)
}
export function encounter(g,s,x,z){
 const d=p=>Math.hypot(x-p.x,z-p.z)
 if(!g.region){
  if(s.post===2&&d(people.mail)<3.75)return {id:'mail',label:'把信交给邮差阿榛'}
  if(s.stars!==127&&d(secrets[0])<5.2){
   const next=stones.filter(p=>!(s.stars&(1<<p.i))&&d(p)<2.2).sort((a,b)=>d(a)-d(b))[0]
   if(next)return {id:'stone'+next.i,label:'点亮星石  '+bits(s.stars)+' / 7'}
  }
  const who=['mail','dog','elder'].filter(id=>canSee(id,g)&&d(people[id])<(id==='dog'?1.86:2.57)).sort((a,b)=>d(people[a])-d(people[b]))[0]
  if(who)return {id:who,label:who==='dog'?'摸摸小狗':'和'+people[who].name+'说话'}
  if(s.stars===127&&d(secrets[0])<3.15)return {id:'奇遇0',label:'再看一次星雨'}
 }else{
  const i=g.region
  if(d(secrets[i])<[0,2.72,2.85,3.1][i])
   return {id:i===2?'baker':'奇遇'+i,label:['','轻触水面','和面包师说话','拉响码头的风铃'][i]}
 }
 return null
}
