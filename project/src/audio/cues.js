// Short melodies in G. A zero leaves an eighth-note rest. Keep the four
// door colours and the seven stones distinct even with the waltz muted.
const phrases={
 book:[62,71],page:[74,79],map:[67,74,71],dial:[62,69,74],
 lower:[62,0,59,0,55],raise:[55,59,62],door:[55,62,0,71,74],exit:[62,67,0,74,79],
 stairs:[62,67,71],down:[71,67,62],bedroom:[67,71,74],back:[74,71,67],bridge:[50,57,62],salon:[62,59,55],
 drive:[43,0,50,55,0,62,0,67],release:[62,55,50],post:[55,62,71,0,69,67],
 crow:[62,67,0,69,71],mail:[67,71,0,74,69],baker:[64,67,71],dog:[74,71,0,74],elder:[67,74,0,83],
 wood:[55,62,67],ignite:[43,50,55,62,67,71,0,74],letter:[62,71,0,69,67],
 lamp:[69,74,0,78,81],assemble:[67,71,74,0,79,83],heart:[55,62,0,0,67,71],
 restore:[55,62,0,67,71,74,0,79],ribbon:[71,74,79],
 ring:[74,81,0,83,79],star:[86,83,81,0,79,74,79],
 promise:[55,62,0,67,71,0,74],reunion:[67,74,71,0,79,78,74,0,79],howl:[62,71,69,67],
 fire:[67,71,0,74,71],feed:[71,74],stamp:[67,74,79],
 '星阵':[67,71,74,79,0,83,86],'船':[55,62,69,0,74,79],
 '湖':[74,79,83,0,81,79],'面包':[67,71,74,0,71,79],
 chapter:[55,62,67,71,0,74,0,79],bell:[55,55,55]
}
const colours=[67,74,71,62],stars=[67,69,71,74,76,79,83]
// Match the shell cracking, the five bites of wood and the contented smile.
const meals={
 egg:[[0,74],[.16,79],[.48,83],[2.09,79],[2.35,74],[2.57,71],[2.93,79]],
 log:[[0,55],[.2,62],[.6,67],[1.33,62],[1.94,67],[2.54,71],[3.15,69],[3.75,62],[4.08,67]]
}

function melody(key,index){
 if(meals[key])return meals[key]
 if(key==='colour')return [[0,colours[index]]]
 if(key==='stone')return [[0,stars[index]],[.14,stars[index]+7]]
 const step=key==='bell'?1:key==='page'?.08:.19
 return phrases[key]?.map((n,i)=>[i*step,n]).filter(([,n])=>n)
}

// A soft struck tine. The bright harmonics decay faster than the body.
function strike(ctx,out,n,at,level,life,bell){
 const hz=440*2**((n-69)/12)
 const partials=bell?[[1,1,1],[1.004,.38,.9],[2.01,.3,.63],[2.99,.3,.76],[4.18,.1,.4]]
                    :[[1,1,1],[2.006,.31,.52],[3.98,.14,.24],[5.42,.06,.13]]
 for(const [ratio,volume,decay] of partials){
  if(hz*ratio>=ctx.sampleRate/2)continue
  const osc=ctx.createOscillator(),amp=ctx.createGain(),end=at+life*decay
  osc.frequency.value=hz*ratio
  amp.gain.setValueAtTime(0,at)
  amp.gain.linearRampToValueAtTime(level*volume,at+(bell?.024:.009))
  amp.gain.exponentialRampToValueAtTime(.0001,end)
  osc.connect(amp).connect(out)
  osc.start(at);osc.stop(end)
 }
}

export function interactionMusic(){
 let voice,until=0,lastKey='',lastTime=-1
 function stop(){
  if(voice)voice.gain.setTargetAtTime(0,voice.context.currentTime,.024)
  voice=null;until=0;lastKey=''
 }
 function play(ctx,key,index,minor,backing){
  const notes=melody(key,index)
  if(!notes)return
  const now=ctx.currentTime,quiet=key==='page'||key==='feed'||key==='colour'
  if(key===lastKey&&now-lastTime<.08)return
  if(now<until&&(lastKey==='bell'||key==='page'))return
  stop()
  lastTime=now;lastKey=key
  voice=ctx.createGain();voice.connect(ctx.destination)
  const bell=key==='bell',level=bell?.145:quiet?.065:.119
  until=now+notes.at(-1)[0]+(bell?1:quiet?.1:.23)
  if(backing){
   const gain=backing.gain
   gain.cancelScheduledValues(now)
   gain.setTargetAtTime(bell?.25:quiet?.84:.57,now,.045)
   gain.setTargetAtTime(1,until,.32)
  }
  notes.forEach(([delay,pitch],i)=>{
   const n=minor&&[4,6,11].includes(pitch%12)?pitch-1:pitch
   const length=bell?4.6:quiet?.67:i===notes.length-1?2:1.18
   strike(ctx,voice,n,now+.012+delay,level*(n>=79?.69:n<60?1.19:1),length,bell)
  })
 }
 return {play,stop}
}
