import samples from './piano.mp3'

// A chamber waltz on Joe Hisaishi's Merry-Go-Round of Life. Each bar
// contains a bass note, a right-hand voicing and six eighth-note slots.
// Empty slots let the previous key ring. The first bar is the pickup.
const refrain=[
 [43,[50,55,58],[62,0,67,0,70,0]],
 [36,[55,58,63],[74,0,0,0,74,0]],
 [38,[54,57,60],[72,0,70,0,69,0]],
 [43,[55,58,62],[70,0,0,0,0,0]],
 [41,[55,58,62],[67,0,70,0,74,0]],
 [36,[55,58,63],[79,0,0,0,79,0]],
 [41,[57,60,63],[79,0,77,0,75,0]],
 [34,[53,58,62],[77,0,0,0,0,0]],
 [38,[53,58,62],[69,0,74,0,77,0]],
 [33,[55,60,63],[81,0,0,0,79,0]],
 [38,[54,57,60],[77,0,76,0,77,0]],
 [43,[53,58,62],[79,0,0,0,77,0]],
 [36,[55,58,64],[76,0,0,0,74,0]],
 [39,[55,58,62],[72,0,70,0,72,0]],
 [33,[55,60,63],[74,0,0,0,72,0]],
 [38,[54,57,60],[67,0,69,0,0,0]]
]
// Pass the tune down to the left hand before the brighter second verse.
const interlude=[
 [38,[54,60,63],[81,84,82,81,75,74]],
 [43,[55,58,62],[67,0,0,0,62,0]],
 [41,[53,58,62],[65,0,62,0,58,0]],
 [39,[55,58,62],[63,0,0,0,67,70]],
 [38,[53,58,62],[69,0,70,0,74,0]],
 [36,[55,58,63],[75,0,0,74,72,0]],
 [33,[55,60,63],[70,0,67,0,63,0]],
 [38,[54,57,60],[66,0,0,0,0,0]]
]
const coda=[
 [38,[54,57,60],[74,0,75,74,72,69]],
 [43,[55,58,62],[70,0,0,0,67,0]],
 [46,[53,58,62],[65,0,70,0,77,0]],
 [39,[55,58,62],[74,0,0,0,70,0]],
 [36,[55,58,63],[67,0,63,0,60,0]],
 [45,[55,60,63],[63,0,67,0,72,0]],
 [38,[54,57,60],[69,0,66,0,62,0]],
 [31,[50,55,58],[67,0,0,0,0,0]]
]
const score=[...refrain,...interlude,...refrain,...coda]
let piano
export async function loadPiano(ctx){
 piano=await ctx.decodeAudioData(samples.buffer.slice(0))
}
export function carousel(ctx,bus,beat,at,fallback){
 const bar=Math.floor(beat/6)%score.length,k=beat%6
 const [bass,chord,notes]=score[bar]
 const reprise=bar>=24&&bar<40
 const pulse=30/(reprise?142:bar>=40?118:130)
 const length=pulse*([15,23,39,47].includes(bar)?1+.06*k:1)
 function play(key,offset,level,hold){
  const when=at+offset
  if(!piano){fallback(key,when,level*.14,hold+.7,true,bus);return}
  const slot=Math.min(7,Math.max(0,Math.round((key-36)/6)))
  const voice=ctx.createBufferSource(),gain=ctx.createGain()
  voice.buffer=piano
  voice.playbackRate.value=2**((key-36-6*slot)/12)
  gain.gain.setValueAtTime(level,when)
  gain.gain.setTargetAtTime(0,when+hold,.14)
  voice.connect(gain).connect(bus)
  voice.start(when,slot*4,3.95)
  voice.stop(when+hold+.8)
 }
 if(!k)play(bass,0,.42,4*pulse)
 if(k===2||k===4){
  chord.forEach((key,i)=>play(key,.008*i,k===2?.21:.15,1.35*pulse))
 }
 if(reprise&&k%2===1)play(chord[(k-1)/2]+12,0,.115,pulse*1.6)
 if(notes[k]){
  const next=notes.findIndex((note,j)=>j>k&&note)
  const hold=((next<0?6:next)-k)*length
  play(notes[k],.016,k===0?.88:.72,hold)
  if(reprise&&!k)play(notes[k]-12,.023,.28,hold)
 }
 return length
}
