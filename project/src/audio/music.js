// Original little waltz, "The South Wind", in G major.
let ctx,master,beat=0,start,enabled=false
const changes=[[43,55,59,62],[42,54,57,62],[40,52,55,59],[35,54,57,63],[36,52,55,60],[38,54,57,60],[43,55,59,62],[38,54,57,60],[40,55,59,64],[45,57,60,64],[38,57,60,66],[43,55,59,62],[36,52,55,60],[33,52,57,60],[38,54,57,60],[43,55,59,62]]
const melody=[
[71,0,69,67,74,0],[66,0,0,0,62,64],[67,0,71,0,76,74],[71,0,0,0,69,66],
[67,0,64,0,72,71],[69,0,66,0,62,66],[67,0,0,71,74,76],[74,0,0,0,69,71],
[79,0,76,74,71,0],[72,0,76,0,81,79],[78,0,74,0,72,69],[71,0,74,0,79,0],
[76,0,72,0,67,64],[69,0,0,72,71,69],[66,0,69,0,74,66],[67,0,0,0,0,0]]
function note(n,at,vol,life,soft=false){
 let gain=ctx.createGain(),freq=440*2**((n-69)/12)
 gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(vol,at+(soft?.048:.013));gain.gain.exponentialRampToValueAtTime(.0001,at+life)
 gain.connect(master)
 for(let [multiple,factor] of [[1,1],[2.004,.26],[3.013,.068],[4.012,soft?.021:.08]]){
 let o=ctx.createOscillator(),a=ctx.createGain();o.frequency.value=freq*multiple;a.gain.value=factor;o.connect(a).connect(gain);o.start(at);o.stop(at+life+.01)
 }
}
function schedule(){
 if(!enabled)return
 const tick=.277
 if(start<ctx.currentTime-.1)start=ctx.currentTime+.06
 while(start<ctx.currentTime+.44){
 let bar=Math.floor(beat/6)%16,k=beat%6,notes=changes[bar],m=melody[bar][k]
 if(k===0)note(notes[0],start,.116,2.2,true)
 if(k===2||k===4)notes.slice(1).forEach((n,i)=>note(n,start+i*.015,k===2?.036:.027,1.21,true))
 if(m){note(m,start,.081,melody[bar][k+1]?1.07:2.82);if(beat%192>94)note(m+12,start+.038,.016,1.73)}
 start+=tick+(beat%2?-.011:.011);beat++
 }
}
export function music(){
 if(!ctx){
 ctx=new (window.AudioContext||window.webkitAudioContext)()
 master=ctx.createGain();master.gain.value=.0001;master.connect(ctx.destination)
 let echo=ctx.createDelay(),wet=ctx.createGain();echo.delayTime.value=.412;wet.gain.value=.165;master.connect(echo).connect(wet).connect(ctx.destination);wet.connect(echo)
 setInterval(schedule,105)
 }
 enabled=!enabled
 if(enabled){ctx.resume();start=ctx.currentTime+.05;schedule()}
 master.gain.setTargetAtTime(enabled?.68:.00001,ctx.currentTime,.052)
 return enabled
}

export function signal(k){
 if(!enabled||!ctx)return
 const notes=k==='chapter'?[60,67,72,76,79]:k==='stone'?[76,83]:['星阵','船','湖','面包'].includes(k)?[72,74,79,84]:k==='bell'?[55,55,55]:k==='lamp'?[74,81]:k==='restore'?[60,67,69,74]:k==='ignite'?[52,59,64]:[]
 notes.forEach((n,i)=>{
  const at=ctx.currentTime+.05+i*(k==='bell'?1:.19)
  note(n,at,k==='bell'?.29:.115,k==='bell'?3.4:2.2)
  if(k==='bell')note(n+19,at,.064,2.7)
 })
}
