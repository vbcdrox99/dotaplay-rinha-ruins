import * as T from 'three'
import {scene,roof,stone,put,type P,V} from './form'
import {mulberry32} from './utils/noise'
import {getTerrainHeight} from './scene/buildTerrain'
const r=mulberry32(18777)
function spire(x:number,y:number,z:number,h:number,w:number){
 const g=new T.CylinderGeometry(w,.013,h,8,9),v=g.attributes.position
 const offset=r()*4
 for(let i=0;i<v.count;i++){
 const a=v.getY(i)/h+.5
 const scale=(.56+.55*a*a+.13*Math.cos(15*a+offset))*(.9+.19*r())
 v.setXYZ(i,v.getX(i)*scale+.12*w*Math.cos(7*a),v.getY(i),v.getZ(i)*scale)
 }
 g.computeVertexNormals()
 const m=put(g,[x,y-h/2,z],stone,roof)
 m.rotation.z=.13*(r()-.5);m.castShadow=false
}
export function understory(){
 const verts:number[]=[],colors:number[]=[]
 const base=new T.Color(),tip=new T.Color()
 function leaf(a:T.Vector3,b:T.Vector3,d:T.Vector3,shade:number){
 base.set(0x465934).multiplyScalar(shade*.67);tip.set(0xacc264).multiplyScalar(shade)
 verts.push(a.x,a.y,a.z,b.x,b.y,b.z,d.x,d.y,d.z)
 colors.push(base.r,base.g,base.b,base.r*1.37,base.g*1.37,base.b*1.37,tip.r,tip.g,tip.b)
 }
 function fern(p:P,size:number){
 const root=V(p)
 for(let j=0;j<8;j++){
 const a=j*2.4+r()*.4,L=size*(.44+r()*.76),rise=.5+r()*.87
 const side=new T.Vector3(-Math.sin(a),0,Math.cos(a))
 const axis=new T.Vector3(Math.cos(a),0,Math.sin(a))
 const point=(t:number)=>root.clone().addScaledVector(axis,L*t*t).add(new T.Vector3(0,L*t*(rise*1.74-t),0))
 const c=.49+r()*.7
 for(let i=0;i<8;i++){
 const t=i/8,b=point(t),e=point(t+.13)
 leaf(b,b.clone().addScaledVector(side,.024*L),e,c)
 for(const k of [-1,1]){
 const d=point(t+.19).addScaledVector(side,k*L*.19*(1-t*.83))
 leaf(b,e,d,c)
 }
 }
 }}
 // Assentar a vegetação sobre a face visível mais alta de cada margem.
 scene.updateMatrixWorld(true)
 const banks=scene.children.filter(o=>o instanceof T.Mesh&&o.material.color.getHex()===stone&&Math.abs(o.position.x)>5)
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0)
 for(const side of [-1,1]){
 for(let k=0;k<35;k++){
 const x=side*(7.3+r()*2.81),z=r()*16-9
 for(let i=0;i<4;i++){
 const a=x+(r()-.5)*1.42,b=z+(r()-.5)*1.24
 ray.set(new T.Vector3(a,4,b),down)
 const y=ray.intersectObjects(banks,false)[0]?.point.y??getTerrainHeight(a,b)
 if(y<0||y>3)continue
 if(i===0)fern([a,y-.04,b],.32+r()*.55)
 for(let j=0;j<18;j++){
 const root=new T.Vector3(a+r()*.35-.17,y-.08,b+r()*.33-.16)
 const end=root.clone().add(new T.Vector3(.24*(r()-.5),.11+r()*.35,.31*(r()-.5)))
 leaf(root,root.clone().add(new T.Vector3(.04,0,.03)),end,.45+r()*.56)
 }
 }
 }
 }
 function drape(p:P,length:number){
 const a=V(p)
 for(let j=0;j<18;j++){
 const b=a.clone().add(new T.Vector3((r()-.47)*.09,-length/18,.015*r()))
 leaf(a,a.clone().add(new T.Vector3(.027,0,.005)),b,.27)
 for(const k of [-1,1]){
 const tip=b.clone().add(new T.Vector3(k*.128*r(),-.14*r(),.08*r()))
 leaf(a,b,tip,.52+r()*.38)
 }
 a.copy(b)
 }}
 for(const [x,y,z,h] of [[5.93,8.1,-7.98,2.32],[7.95,8.18,-8.48,1.74],[1.23,7.1,-9.21,1.64],[-1.62,4.8,-5.45,1.52],[3.67,8.73,-8.84,1.67]]){
 for(let i=0;i<7;i++)drape([x+.43*r()-.21,y,z+.1*r()],h*(.32+r()*.75))
 }
 for(const [x,y,z,h] of [[-7.8,12,-3,4.57],[-5,13,-5,3.8],[-4.12,13,-6,2.81],[5.9,13,-3.1,3.7],[8.24,13,-4,4.56],[10,12,-7,3.7]]){
 for(let j=0;j<6;j++)spire(x+(r()-.5)*1.64,y,z+r()*1.2,h*(.64+.46*r()),.23+r()*.45)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 const m=new T.Mesh(g,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
 m.name='samambaias';m.receiveShadow=true;scene.add(m)
}
