import * as T from 'three'
import {mulberry32} from './utils/noise'
type Point=[number,number]

// Campo de pigmento em coordenadas do mundo. As células são apenas máscaras 2D.
export function mineralWash(){
 const rand=mulberry32(906),canvas=document.createElement('canvas')
 canvas.width=canvas.height=2048
 const c=canvas.getContext('2d')!
 c.fillStyle='#888888';c.fillRect(0,0,2048,2048)
 c.translate(1024,1024);c.scale(64,64)
 const sites:Point[]=[]
 for(let j=-12;j<=12;j++)for(let i=-10;i<=10;i++)
  sites.push([(i+rand()*.91)*1.94,(j+rand()*.94)*1.61])
 for(const [x,y] of sites){
  let cell:Point[]=[[-5,-5],[5,-5],[5,5],[-5,5]]
  for(const [u,v] of sites){
   const a=u-x,b=v-y,h=(a*a+b*b)*.5
   if(h===0||h>15)continue
   const points:Point[]=[]
   cell.forEach(([p,q],i)=>{
    const [s,t]=cell[(i+1)%cell.length],d=p*a+q*b-h,e=s*a+t*b-h
    if(d<=0)points.push([p,q])
    if((d<=0)!==(e<=0))points.push([p+(s-p)*d/(d-e),q+(t-q)*d/(d-e)])
   })
   cell=points
  }
  c.save();c.translate(x,y)
  c.beginPath()
  cell.forEach(([a,b],i)=>{
   const [p,q]=cell[(i+1)%cell.length]
   c.lineTo(a,b)
   const d=.38+.32*rand()
   c.lineTo(a+(p-a)*d*.83,b+(q-b)*d*.83)
   c.lineTo((a+(p-a)*d)*.94,(b+(q-b)*d)*.94)
  })
  c.closePath();c.clip()
  const tone=rand()*35+112,ochre=rand()*33-15
  const gradient=c.createLinearGradient(-1,-.8,.5,1)
  gradient.addColorStop(0,`rgb(${tone+ochre+17},${tone+14},${tone-ochre+13})`)
  gradient.addColorStop(1,`rgb(${tone+ochre-16},${tone-11},${tone-ochre-9})`)
  c.fillStyle=gradient;c.fill()
  c.lineJoin='bevel'
  c.lineWidth=.12;c.strokeStyle='rgba(22,29,37,.26)';c.stroke()
  c.lineWidth=.034;c.strokeStyle='rgba(12,19,30,.72)';c.stroke()
  c.translate(.029,.041);c.lineWidth=.018;c.strokeStyle='rgba(246,216,159,.52)';c.stroke()
  const angle=rand()*2.2-1.1
  for(let k=0;k<65;k++){
   c.save();c.translate(rand()*2.7-1.35,rand()*2.7-1.35);c.rotate(angle+.28*rand())
   const l=.08+rand()*.86,w=.008+rand()**3*.19
   c.fillStyle=k%3?'rgba(211,204,160,.20)':'rgba(25,36,55,.29)'
   c.beginPath();c.moveTo(-l*.5,w*.2);c.lineTo(-l*.33,-w*.56);c.lineTo(l*.35,-w*.27)
   c.lineTo(l*.5,0);c.lineTo(l*.1,w*.23);c.lineTo(l*.23,w*.39);c.lineTo(-l*.3,w*.42);c.fill();c.restore()
  }
  c.restore()
 }
 const tex=new T.CanvasTexture(canvas)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
 return tex
}
