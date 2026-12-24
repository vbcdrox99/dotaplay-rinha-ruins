import {Vector3} from 'three'
export const obstacles:number[][]=[]
export function original(x:number,z:number){
 return .025*Math.sin(z*1.4)+.012*Math.cos(x*2)+Math.min(6,Math.max(0,Math.abs(x)-5))*(.16+.07*Math.cos(z))
}
export function clampToWalkable(p:Vector3,_prev:Vector3){
 const v=p.clone()
 v.x=Math.max(-8,Math.min(8,v.x))
 v.z=Math.max(-9,Math.min(7,v.z))
 for(const [x,z,r] of obstacles){
 const d=Math.hypot(v.x-x,v.z-z)
 if(d<r){v.x=x+(d?(v.x-x)/d:1)*r;v.z=z+(d?(v.z-z)/d:0)*r}
 }
 v.y=getTerrainHeight(v.x,v.z)
 return v
}

type Surface=(x:number,z:number)=>number
let surface:Surface=original
export function setSurface(next:Surface){surface=next}
export function getTerrainHeight(x:number,z:number){return surface(x,z)}
