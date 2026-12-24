import * as T from 'three'
import {mulberry32} from './utils/noise'
import {scene,giant,lump,rod,type P,stone} from './form'
import {getTerrainHeight as height} from './scene/buildTerrain'
export function banks(){
 const r=mulberry32(703)
 for(const side of [-1,1]){
 for(let i=0;i<45;i++){
 const z=r()*23-14,x=side*(8.4+2.6*r()+Math.sin(z*.8)*.68)
 const size=.2+r()**2*1.5
 for(let j=0;j<7;j++){
 const a=x+(r()-.5)*1.5,b=z+(r()-.5)*2.5,d=size/(1+j*.77)
 lump([a,height(a,b),b],[d,d*(.32+r()*.49),d*.8],stone,scene,0).rotation.set(.25*r(),r()*3,.44*r())
 }
 }}
 for(let i=0;i<75;i++){
 const a=r()*6.28,x=Math.cos(a)*1.35,z=1.5+Math.sin(a)*.99
 if(z>1.48&&x>-.5||x<-.95)continue
 const d=.09+r()**3*.31
 lump([x,height(x,z)-.04,z],[d,.46*d,d*.7],stone,scene,0).rotation.y=a
 }
 for(let j=0;j<27;j++){
 const x=(r()-.5)*12,z=5.4+r()*2.4
 const d=.14+r()**3*.63
 lump([x,height(x,z)+.052,z],[d,.53*d,.9*d],stone,scene,0)
 }
 // Vestígios de um passadiço inclinado na margem alta
 for(let i=0;i<8;i++){
 const x=-12+i*.86,y=3.02+i*.19,z=-15.5
 if(i%2===0)rod([x-.55,height(x,z)-.24,z],[x,y+.32,z],.19,.14,0x603f27,scene,6)
 if(i!==6){
 const timber=new T.Mesh(new T.BoxGeometry(.76,.17,1.68),new T.MeshStandardMaterial({color:0x603f27}))
 timber.position.set(x,y,z);timber.rotation.z=.21;timber.rotation.x=i===7?-.59:.09*Math.cos(i*5)
 timber.castShadow=timber.receiveShadow=true;scene.add(timber)
 }
 }
 rod([-12,2.72,-15],[-5.88,4.04,-15],.22,.18,0x603f27,scene,5)
 rod([-10,1.76,-15],[-8.45,3.67,-15],.14,.12,0x603f27,scene,5)
 giant.updateMatrixWorld(true)
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),hits:T.Intersection[]=[]
 const patches:P[]=[]
 for(const [x,z,w,l,low] of [[6.93,-9.12,1.81,1.73,7],[1.45,-10.45,1.44,1.3,6],[-2.17,-5.97,1.03,1.03,4],[1.85,-7.4,1.13,1.02,8.6],[3.45,-9.38,1.39,1.04,8],[3.56,-5.72,.79,.96,1]]){
 for(let i=0;i<98;i++){
 const a=r()*6.28,d=Math.sqrt(r())
 ray.set(new T.Vector3(x+w*Math.sin(a)*d,14,z+l*Math.cos(a)*d),down)
 hits.length=0;ray.intersectObject(giant,true,hits)
 if(!hits[0]||hits[0].point.y<low)continue
 const p=hits[0].point.toArray() as P
 const size=.14+r()*.24
 lump(p,[size,.07+r()*.088,size*.88],r()<.5?0x6e833a:0x475921,scene,1).rotation.y=a
 patches.push(p)
 }}
 const blades:number[]=[],colors:number[]=[]
 for(const [x,y,z] of patches){
 for(let i=0;i<8;i++){
 const a=x+r()*.17-.08,b=z+r()*.17-.08,h=.12+r()**2*.32
 blades.push(a-.024,y,b,a+.024,y,b,a+.16*r(),y+h,b+.12*r())
 colors.push(.048,.067,.013,.084,.095,.026,.32,.39,.087)
 }}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(blades,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
 const grass=new T.Mesh(g,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));grass.name='folhas';scene.add(grass)
 for(const [x,y,z] of patches.filter(([x,y,z])=>x>5.9&&y>8&&z>-8.56||x<-2.4&&z>-5.45).slice(0,17)){
 const h=.38+r()*1.94
 rod([x,y,z],[x+.09,y-h,z+.21],.055,.016,0x475921,scene,5)
 }
}



