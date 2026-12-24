import * as T from 'three'
import {scene,rod} from './form'
import {mulberry32} from './utils/noise'
import {getTerrainHeight} from './scene/buildTerrain'
export function horizon(){
 const r=mulberry32(813)
 for(let i=0;i<21;i++){
 const x=-13+r()*10,z=-16.4-r()*2.6,y=getTerrainHeight(x,z),h=2.7+r()*3.8
 rod([x,y-.3,z],[x,y+h,z],.11,.025,0x324745,scene,6)
 for(let j=0;j<8;j++){
 const a=j*2.4+i,sz=h*(.152-j*.013)
 rod([x+.29*sz*Math.sin(a),y+h*(.18+j*.098),z+.22*sz*Math.cos(a)],[x+.055,y+h*(.47+j*.079),z],sz,.013,0x324745,scene,6)
 }
 }
}
export function air(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d')!,grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'white');grad.addColorStop(.4,'#ffffff88');grad.addColorStop(1,'#ffffff00')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const cloud=new T.CanvasTexture(canvas)
 const haze:T.Sprite[]=[]
 function add(x:number,y:number,z:number,w:number,h:number,d:number,c:number){
 const m=new T.Sprite(new T.SpriteMaterial({map:cloud,color:c,depthWrite:false,transparent:true,opacity:d,fog:false}))
 m.position.set(x,y,z);m.scale.set(w,h,1);m.userData.opacity=d;haze.push(m);scene.add(m)
 }
 add(-.7,.96,-1.07,6,3.3,.27,0xd1f1ff)
 add(.3,12,-5.82,7,8,.45,0xfff5d9)
 add(-1,7.8,-5.86,6,17,.21,0xd9f9ff)
 add(1.65,9.96,-6.15,3.9,1.76,.33,0xe1fbff)
 add(-2.1,5.44,-5,3.7,1.53,.5,0xe6ffff)
 add(-7.9,5,-15,9,9,.31,0xb1d5e3)
 add(-1,.77,-4.3,12,3.6,.51,0xabcdd9)
 add(4.6,1.27,-3.2,8,4.2,.28,0x9bbcc8)
 return (light:number,pan:boolean,visibility=1)=>{
 for(const m of haze){
  const depth=m.position.z>-4?.32:m.position.y>6?1.14:.75
  m.material.opacity=depth*visibility*m.userData.opacity*[1,.65,.25][light]*(pan?1:.42)
 }
 }
}
