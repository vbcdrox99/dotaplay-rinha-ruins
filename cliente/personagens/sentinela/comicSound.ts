import charge from './charge.wav?url&inline'
import sweep from './sweep.wav?url&inline'
import rise from './rise.wav?url&inline'
import slam from './slam.wav?url&inline'
import {vid} from './timing'

// Recortes independentes do MP4 277cb5e7. Os ataques têm pré-rolagem.
const eclipseCues=[
 {url:charge,start:0,end:vid.release,rate:1.16},
 {url:sweep,start:vid.release,end:vid.sweep+235,rate:1.34},
 {url:rise,start:vid.takeoff-98,end:vid.impact,rate:1.54},
 {url:slam,start:vid.impact-300,end:vid.end,rate:1.13}
]
export function comicSound(track?:string){
 const cues=track?[{url:track,start:0,end:vid.end,rate:1}]:eclipseCues
 let ctx:AudioContext|undefined
 let decoded:Promise<AudioBuffer>[]=[]
 let channel:GainNode|undefined
 let start=0,scale=1
 const verify=location.search.includes('verify')
 function stop(){
  if(!ctx||!channel)return
  const out=channel
  channel=undefined
  out.gain.setTargetAtTime(0,ctx.currentTime,.008)
  setTimeout(()=>out.disconnect(),55)
 }
 function begin(ms:number){
  stop()
  if(!window.AudioContext)return
  try{
   const audio=ctx??=new AudioContext()
   if(!decoded.length)decoded=cues.map(c=>{
    const bytes=Uint8Array.from(atob(c.url.split(',')[1]),x=>x.charCodeAt(0))
    return audio.decodeAudioData(bytes.buffer)
   })
   const out=channel=audio.createGain()
   out.gain.value=.77
   out.connect(audio.destination)
   start=performance.now()
   scale=ms/vid.end
   if(verify)document.body.dataset.sound=''
   Promise.all([audio.resume(),Promise.all(decoded)]).then(([,buffers])=>{
    if(channel!==out)return
    const base=audio.currentTime-(performance.now()-start)/1000
    cues.forEach((cue,i)=>{
     const onset=base+cue.start*scale/1000
     const delay=Math.max(0,audio.currentTime-onset)
     const rate=i===0?buffers[i].duration/(cue.end*scale/1000):cue.rate
     if(delay*rate>=buffers[i].duration)return
     const source=audio.createBufferSource()
     source.buffer=buffers[i]
     source.playbackRate.value=rate
     const gain=audio.createGain()
     source.connect(gain).connect(out)
     const limit=base+cue.end*scale/1000
     gain.gain.setValueAtTime(1,Math.max(audio.currentTime,limit-.068))
     gain.gain.linearRampToValueAtTime(0,Math.max(audio.currentTime,limit))
     source.start(onset+delay,delay*rate)
     source.stop(Math.max(audio.currentTime,limit))
    })
    if(verify)document.body.dataset.sound=audio.state+' '+buffers.length
   }).catch(()=>{if(channel===out)stop()})
  }catch{stop()}
 }
 return {begin,stop}
}
