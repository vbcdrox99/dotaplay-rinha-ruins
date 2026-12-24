import * as T from 'three'
const n=320, step=.25
export const basin=new T.PlaneGeometry(80,80,n,n).rotateX(-Math.PI/2)
const v=basin.attributes.position
for(let i=0;i<v.count;i++){
 const x=v.getX(i),z=v.getZ(i),r=Math.hypot(x*.68,z-1.52+.23*Math.sin(x*3)+.08*Math.cos(x*6))
 v.setY(i,-.085+.036*Math.sin(x+z)*Math.cos(z*.6)+(.33+.044*Math.sin(x*3)+.046*Math.cos(z*4))*Math.max(0,Math.min(1,1.4-r))+
 .23*Math.max(0,Math.abs(x)-7+Math.sin(z*.6))+.14*Math.max(0,-z-8)+.21*Math.max(0,z-7))
}
basin.computeVertexNormals()
export function getTerrainHeight(x:number,z:number){
 const a=(x+40)/step,b=(z+40)/step,i=Math.floor(a),j=Math.floor(b),u=a-i,w=b-j,k=i+j*(n+1)
 const y=(d:number)=>v.getY(k+d)
 return u+w<=1?y(0)*(1-u-w)+y(1)*u+y(n+1)*w:y(n+2)*(u+w-1)+y(1)*(1-w)+y(n+1)*(1-u)
}
export const blocks=[[-1.02,-7.32,.93],[1.17,-1.1,1.01],[-5.65,.27,.94],[-2.1,2,.52],[1.3,2.6,.45],[-6.4,-3,.54],[5.4,-3,.5],[-1.6,-4,.43],[-4.85,-1,1.65],[2.05,-2.65,1.68],[7.55,-6,1.7],[-3.82,-3.15,1.21],[0,-8.7,1.8],[4,-9,3.7]]
export function clampToWalkable(p:T.Vector3,_prev:T.Vector3){
 const q=p.clone()
 for(let i=0;i<4;i++){
 q.x=T.MathUtils.clamp(q.x,-8.7,8.7)
 q.z=T.MathUtils.clamp(q.z,-10,8)
 for(const [x,z,r] of blocks){
 const dx=q.x-x,dz=q.z-z,d=Math.hypot(dx,dz)
 if(d<r){q.x=x+(d?dx/d:1)*r;q.z=z+(d?dz/d:0)*r}
 }}
 q.y=getTerrainHeight(q.x,q.z)
 return q
}






