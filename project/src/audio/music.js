import {carousel,loadPiano} from './carousel.js'
import {interactionMusic} from './cues.js'

export const tracks=['人生的旋转木马','南风小圆舞曲']
let ctx,master,bus,beat=0,start,enabled=false,track=0
const cues=interactionMusic(),muteKey='meadow.cues.muted'
let audible=true
try{audible=localStorage.getItem(muteKey)!=='1'}catch{}

// Either channel can be the first one unlocked by a user gesture.
function audio(){
 if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)()
 if(ctx.state!=='running')ctx.resume().catch(()=>{})
 return ctx
}
// Original little waltz, "The South Wind", in G major.
const changes=[[43,55,59,62],[42,54,57,62],[40,52,55,59],[35,54,57,63],[36,52,55,60],[38,54,57,60],[43,55,59,62],[38,54,57,60],[40,55,59,64],[45,57,60,64],[38,57,60,66],[43,55,59,62],[36,52,55,60],[33,52,57,60],[38,54,57,60],[43,55,59,62]]
const melody=[
[71,0,69,67,74,0],[66,0,0,0,62,64],[67,0,71,0,76,74],[71,0,0,0,69,66],
[67,0,64,0,72,71],[69,0,66,0,62,66],[67,0,0,71,74,76],[74,0,0,0,69,71],
[79,0,76,74,71,0],[72,0,76,0,81,79],[78,0,74,0,72,69],[71,0,74,0,79,0],
[76,0,72,0,67,64],[69,0,0,72,71,69],[66,0,69,0,74,66],[67,0,0,0,0,0]]
function note(n,at,vol,life,soft=false,output=master){
 let gain=ctx.createGain(),freq=440*2**((n-69)/12)
 gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(vol,at+(soft?.048:.013));gain.gain.exponentialRampToValueAtTime(.0001,at+life)
 gain.connect(output)
 for(let [multiple,factor] of [[1,1],[2.004,.26],[3.013,.068],[4.012,soft?.021:.08]]){
 let o=ctx.createOscillator(),a=ctx.createGain();o.frequency.value=freq*multiple;a.gain.value=factor;o.connect(a).connect(gain);o.start(at);o.stop(at+life+.01)
 }
}
function schedule(){
 if(!enabled||!bus)return
 if(start<ctx.currentTime-.1)start=ctx.currentTime+.06
 while(start<ctx.currentTime+.85){
  if(track===0)start+=carousel(ctx,bus,beat,start,note)
  else{
   const bar=Math.floor(beat/6)%16,k=beat%6,notes=changes[bar],m=melody[bar][k]
   if(k===0)note(notes[0],start,.116,2.2,true,bus)
   if(k===2||k===4)notes.slice(1).forEach((n,i)=>note(n,start+i*.015,k===2?.036:.027,1.21,true,bus))
   if(m){
    note(m,start,.081,melody[bar][k+1]?1.07:2.82,false,bus)
    if(beat%192>94)note(m+12,start+.038,.016,1.73,false,bus)
   }
   start+=.277+(beat%2?-.011:.011)
  }
  beat++
 }
}
function begin(){
 if(!enabled)return
 if(bus){
  bus.gain.cancelScheduledValues(ctx.currentTime)
  bus.gain.setTargetAtTime(0,ctx.currentTime,.06)
 }
 bus=ctx.createGain()
 bus.connect(master)
 beat=0;start=ctx.currentTime+.06
 schedule()
}
export function currentTrack(){return track}
export function musicEnabled(){return enabled}
export function chooseTrack(index){
 if(index===track||!tracks[index])return
 track=index
 begin()
}
export function music(){
 audio()
 if(!master){
  master=ctx.createGain();master.gain.value=.0001;master.connect(ctx.destination)
  const echo=ctx.createDelay(),wet=ctx.createGain()
  echo.delayTime.value=.281;wet.gain.value=.115
  master.connect(echo).connect(wet).connect(ctx.destination);wet.connect(echo)
  // Keep synthesized notes available if the browser lacks an MP3 decoder.
  loadPiano(ctx).catch(()=>{}).then(()=>{if(!bus)begin()})
  setInterval(schedule,105)
  enabled=true
 }else{
  enabled=!enabled
  if(enabled)begin()
 }
 master.gain.setTargetAtTime(enabled?.68:.00001,ctx.currentTime,.052)
 return enabled
}

export function cuesEnabled(){return audible}
export function toggleCues(){
 audible=!audible
 try{if(audible)localStorage.removeItem(muteKey);else localStorage.setItem(muteKey,'1')}catch{}
 if(audible)signal('stamp')
 else{
  cues.stop()
  if(bus){
   bus.gain.cancelScheduledValues(ctx.currentTime)
   bus.gain.setTargetAtTime(1,ctx.currentTime,.1)
  }
 }
}
export function signal(key,index){
 if(!audible||!(window.AudioContext||window.webkitAudioContext))return
 let context
 try{context=audio()}catch{return}
 cues.play(context,key,index,enabled&&track===0,enabled&&bus)
}
