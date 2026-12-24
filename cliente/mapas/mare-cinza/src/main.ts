import {finishA,anchorB,softFar} from './direction'
import {strength} from './atmosphere'
import {sculpture} from './sculpture'
import {installSkills} from '../../../personagens/sentinela/skills'
import {study} from './study'
import {monuments,sculpt,pigment,scenery} from './atelier'
import {bedrock,groundContact,ledges} from './geology'
import {projection} from './pigment'
import {original,setSurface} from './scene/buildTerrain'
import {inventory} from './inventory'
import {sectors,terrain,outerTerrain} from './sectors'
import {alchemist} from '../../../personagens/sentinela/alchemist'
import {configureTerrain} from '../../../personagens/sentinela/terreno'
import * as terrainAdapter from './scene/buildTerrain'
import {finish} from './finish'
import {recesses,insetGeometry} from './entalhes'
import * as T from 'three'
import {createCameraSystem} from './engine/camera'
import {mulberry32} from './utils/noise'
import {getTerrainHeight as height,obstacles} from './scene/buildTerrain'
const rand=mulberry32(73), pi=Math.PI
const scene=new T.Scene(), extra=new T.Group(), renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
scene.background=new T.Color(0xcccbbc)
const key=new T.DirectionalLight(0xffefd5,2.1)
key.position.set(-8,13,5)
const sky=new T.HemisphereLight(0xddeeff,0x958780,1.65)
scene.add(extra,key,sky)
// Camadas de tinta quebrada e veios com uma borda de desgaste.
const canvas=document.createElement('canvas')
canvas.width=canvas.height=512
const ctx=canvas.getContext('2d')!
ctx.fillStyle='#b4bdbd';ctx.fillRect(0,0,512,512)
// Manchas de pigmento com feixes de pinceladas na mesma direção.
for(let i=0;i<640;i++){
 const w=i<130?70+rand()*100:10+rand()*49
 ctx.save()
 ctx.translate(rand()*512,rand()*512)
 ctx.rotate(-.55+rand()*.73+(i%7===0?1.4:0))
 ctx.fillStyle=['#485e72','#819fa6','#e9dabb','#fff6dc','#90765e','#596f70'][Math.floor(rand()*6)]
 for(let k=0;k<9;k++){
  const y=w*(rand()-.5)*.46,l=w*(.46+rand()*.52),t=w*(.018+rand()*.118)
  ctx.globalAlpha=.08+rand()*.18
  ctx.beginPath();ctx.moveTo(-l*.56,y);ctx.lineTo(-l*.21,y-t)
  ctx.lineTo(l*.51,y-t*.64);ctx.lineTo(l*.38,y);ctx.lineTo(-l*.35,y+t*.25);ctx.fill()
 }
 ctx.restore()
}
for(let i=0;i<15;i++){
 let x=rand()*512,y=rand()*512
 const dx=rand()*30-15
 ctx.beginPath();ctx.moveTo(x,y)
 for(let j=0;j<8;j++){
  ctx.lineTo(x+=dx+rand()*24-12,y+=rand()*17)
  if(j===4){ctx.lineTo(x-dx*2,y+6);ctx.lineTo(x-dx*3+6,y+23);ctx.moveTo(x,y)}
 }
 ctx.save();ctx.translate(1.5,1.5);ctx.strokeStyle='#fff1cd9e';ctx.lineWidth=2;ctx.stroke();ctx.restore()
 ctx.strokeStyle='#233747bb';ctx.lineWidth=1.4;ctx.stroke()
}
const map=new T.CanvasTexture(canvas)
map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(.19,.19)
function paint(color:number){return new T.MeshStandardMaterial({color,map,roughness:.92})}
const stone=paint(0x92adba),edge=paint(0xc5c7b7),dark=paint(0x374850),bronze=paint(0xae8059)
function put(parent:T.Object3D,g:T.BufferGeometry,m:T.Material|T.Material[],x:number,y:number,z:number){
 const obj=new T.Mesh(g,m);obj.position.set(x,y,z);parent.add(obj);return obj
}
function shape(points:number[][]){
 return new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
}
function carve(parent:T.Object3D,s:T.Shape,d:number,m:T.Material,x=0,y=0,z=0,b=.055){
 return put(parent,new T.ExtrudeGeometry(s,{depth:d,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:16}),[m,edge],x,y,z-d/2)
}
const ground=terrain(360)
const floor=put(scene,ground,paint(0x414d54),0,0,0)
// Recorte de Voronoi antes de lascar as bordas.
const oldTiles=new T.Group();scene.add(oldTiles)
const p10Surface=floor.material,strata=bedrock(),bed=paint(0xffffff)
bed.vertexColors=true;bed.userData.bed=true
const world=new T.Group(),polish=new T.Group()
scene.add(world,polish)
const seeds:T.Vector2[]=[]
for(let j=-11;j<=11;j++)for(let i=-10;i<=10;i++){
 seeds.push(new T.Vector2((i+rand())*2.05,(j+rand())*1.87))
}
const slate=[0x89969a,0x748995,0x7a898e,0x959990,0x798487,0x8a8982].map(paint)
for(const center of seeds){
 const {x,y:z}=center
 if(Math.hypot(x*.91,z)>14+rand()*4)continue
 let cell=[new T.Vector2(-5,-5),new T.Vector2(5,-5),new T.Vector2(5,5),new T.Vector2(-5,5)]
 for(const other of seeds){
  const n=other.clone().sub(center)
  if(n.lengthSq()>40||other===center)continue
  const limit=n.lengthSq()/2,next:T.Vector2[]=[]
  cell.forEach((a,i)=>{
   const b=cell[(i+1)%cell.length],da=a.dot(n)-limit,db=b.dot(n)-limit
   if(da<=0)next.push(a)
   if(da*db<0)next.push(a.clone().lerp(b,da/(da-db)))
  })
  cell=next
 }
 const outline:T.Vector2[]=[]
 cell.forEach((a,i)=>{
  const b=cell[(i+1)%cell.length],l=a.distanceTo(b)
  if(l<.09)return
  outline.push(a.clone().lerp(b,Math.min(.23,(.038+rand()*.12)/l)))
  if(l>.85){
   outline.push(a.clone().lerp(b,.37).multiplyScalar(.99))
   outline.push(a.clone().lerp(b,.46).multiplyScalar(1-(.12-rand()*.09)*Math.min(.8,l*.43)))
   outline.push(a.clone().lerp(b,.57))
  }
  outline.push(a.clone().lerp(b,1-Math.min(.24,(.04+rand()*.09)/l)))
 })
 if(outline.length<3)continue
 const shrink=.959-rand()*.036
 const s=new T.Shape(outline.map(v=>v.set(v.x*shrink,-v.y*shrink)))
 const tile=carve(oldTiles,s,.18,slate[Math.floor(rand()*slate.length)],x,-.126+rand()*.035,z,.019)
 tile.name='laje';tile.rotation.x=-pi/2
 const {position:v,uv}=tile.geometry.attributes
 // Limita o chanfro em cantos agudos de células estreitas.
 const radius=Math.max(...outline.map(pt=>pt.length()))+.06
 for(let i=0;i<v.count;i++){
  const len=Math.hypot(v.getX(i),v.getY(i))
  if(len>radius)v.setXY(i,v.getX(i)*radius/len,v.getY(i)*radius/len)
  const u=x+v.getX(i),w=z-v.getY(i)
  v.setZ(i,v.getZ(i)+height(u,w))
  uv.setXY(i,u+x*.52,w+z*.78)
 }
 tile.geometry.computeVertexNormals()
}
function ring(parent:T.Object3D,r:number,t:number,m:T.Material,x:number,y:number,z:number){
 return put(parent,new T.TorusGeometry(r,t,8,56),m,x,y,z)
}
const towers:T.Group[]=[]
function pillar(x:number,z:number,h:number,yaw:number){
 const p=new T.Group();world.add(p);p.userData.h=h;towers.push(p)
 p.position.set(x,height(x,z),z);p.rotation.y=yaw
 obstacles.push([x,z,1.48])
 const broken=z>0, ornate=x<0&&!broken
 const side=Math.sign(x)
 const s=new T.Shape()
 s.moveTo(-2.04,-.36)
 s.lineTo(-1.94,.12)
 s.bezierCurveTo(-1.38,.15,-1.08,.43,-1.03,1.12)
 s.lineTo(-.85,1.28);s.lineTo(-.99,1.51)
 s.bezierCurveTo(-1.04,1.91,-.75,2.1,-.89,2.39)
 s.lineTo(-.76,2.55);s.lineTo(-.84,2.8)
 if(broken){
  s.lineTo(-.72,h-.48);s.lineTo(-.54,h-.44);s.lineTo(-.38,h)
  s.lineTo(-.17,h-.09);s.lineTo(.05,h-.7);s.lineTo(.48,h-.98);s.lineTo(.76,h-1.42)
 }else{
  s.lineTo(-.98,h*.54);s.lineTo(-.78,h*.56);s.lineTo(-.89,h*.6)
  s.lineTo(-.89,h-2.99)
  s.quadraticCurveTo(-.95,h-1.98,-2.18,h-1.93)
  s.lineTo(-2.32,h-1.49);s.lineTo(-1.96,h-1.36);s.lineTo(-.9,h-1.36)
  s.lineTo(-.85,h-1.11);s.lineTo(-.97,h-.98)
  s.lineTo(-2.44,h-1.04);s.lineTo(-2.54,h-.42);s.lineTo(-2.21,h-.29)
  s.lineTo(-.88,h-.3);s.lineTo(-.81,h+.66);s.lineTo(-.43,h+.73)
  s.lineTo(-.18,h+.48);s.lineTo(.12,h+.55);s.lineTo(.87,h+.42)
  s.lineTo(.88,h-.31);s.lineTo(1.75,h-.31);s.lineTo(1.94,h-.48)
  s.lineTo(2.14,h-.36);s.lineTo(2.4,h-.4);s.lineTo(2.35,h-1.04)
  s.lineTo(.87,h-1.04);s.lineTo(.91,h-1.4);s.lineTo(2.03,h-1.43)
  s.lineTo(1.99,h-1.94);s.quadraticCurveTo(.91,h-1.98,.88,h-2.91)
  s.lineTo(.82,h*.51);s.lineTo(.67,h*.48);s.lineTo(.88,h*.46)
 }
 s.lineTo(.96,2.68);s.lineTo(.85,2.39);s.lineTo(1.02,2.01)
 s.lineTo(.8,1.79);s.quadraticCurveTo(1.24,1.28,1.09,.89)
 s.bezierCurveTo(1.18,.42,1.55,.19,2.11,.08);s.lineTo(2.28,-.36)
 const holes=[[-1.12,.34,.15],[-.52,.76,.30],[.54,.45,.27],[.31,1.17,.16],
 [-.41,1.58,.17],[.42,1.97,.247],[-.39,2.46,.195],[.47,2.72,.13]]
 if(!broken)holes.push([-.48,3.25,.13],[.39,3.77,.186],[1.56,h-.68,.12],[-1.56,h-.68,.12])
 for(const [a,b,r] of holes){
  const hole=new T.Path()
  for(let j=0;j<14;j++){
   const angle=-2*pi*j/14,rad=r*(.9+rand()*.19)
   const u=a+rad*Math.cos(angle),v=b+rad*1.13*Math.sin(angle)
   if(!j)hole.moveTo(u,v);else hole.lineTo(u,v)
  }
  hole.closePath();s.holes.push(hole)
 }
 const cuts=recesses(s,h,broken,ornate)
 const body=carve(p,s,1.21,paint(x<0?0xb1ccd5:0x95b3c6),0,0,0,.042)
 body.material=[(body.material as T.Material[])[0],edge.clone()]
 const parts=[body]
 for(const level of [0,1]){
  const surface=paint(level?0x81959c:0x34464c)
  const part=put(p,insetGeometry(cuts,level),[surface,surface],0,0,level?-.498:-.445)
  part.geometry.translate(0,0,part.position.z+.605)
  part.position.z=-.605
  parts.push(part)
 }
 for(const part of parts){
 const g=part.geometry
 const {position:v,uv}=g.attributes
 const tint:number[]=[]
 const lean=broken?side*.26:z< -5?0:side*.074
 const bend=(y:number)=>lean*y+.13*Math.sin(y*1.59+side)
 for(let i=0;i<v.count;i++){
  const a=v.getX(i),b=v.getY(i),c=v.getZ(i)
  const depth=Math.abs(c-.605)
  const back=part===body&&depth<.61
  const erosion=.94+.06*Math.sin(a*17+b*11)*Math.cos(b*29)
  const value=erosion*(back?.29:1)*Math.min(1.12,.49+Math.max(0,b)*.22)
  tint.push(value*.97,value,value*1.03)
  uv.setXY(i,a+x+c*.43,b+z)
  v.setXYZ(i,a+bend(b),b+.052*Math.sin(a*4+b),c+(c-.605)*(.46*Math.exp(-Math.max(0,b)*1.66)+.075*Math.sin(a*3+b*2)))
 }
 g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
 g.computeVertexNormals()
 for(const mat of part.material as T.MeshStandardMaterial[])mat.vertexColors=true
 }
 // Contrafortes baixos que se alargam em direção ao chão.
 for(const dir of [-1,1]){
  const foot=new T.Shape()
  foot.moveTo(-.14,-.25);foot.lineTo(-.16,1.96)
  foot.bezierCurveTo(.22,1.49,.11,.42,1.22,.15)
  foot.lineTo(1.48,-.19)
  const root=carve(p,foot,.28,stone,dir*.81,.01,.45,.034)
  root.rotation.y=dir===1?-.94:-2.32
 }
}
for(const sign of [-1,1]){
 pillar(sign*5.55,-8.4,sign<0?7.15:8.15,-sign*.16)
 pillar(sign*6.97,-1.1,sign<0?8.85:7.25,-sign*.38)
 pillar(sign*5.95,5.55,sign<0?5.35:4.7,-sign*.55)
 const arc=new T.Shape()
 arc.moveTo(-3,-.45);arc.lineTo(-3,5);arc.lineTo(-1.25,4.98);arc.lineTo(-1.04,4.87);arc.lineTo(-.86,5);arc.lineTo(3,5);arc.lineTo(3,-.45);arc.lineTo(2.42,-.45);arc.lineTo(2.32,2.45)
 arc.absarc(0,2.45,2.32,0,pi,false);arc.lineTo(-2.42,-.45)
 for(let i=-2;i<=1;i++){
 const z=i*6
 const base=height(10,z)
 carve(extra,arc,.8,stone,sign*10,base,z).rotation.y=pi/2
 const pier=shape([[-1.16,-.42],[-1,.14],[-.69,.61],[-.59,2.31],[-.81,2.43],[-.82,2.67],[.82,2.67],[.81,2.43],[.59,2.31],[.68,.52],[1,.1],[1.11,-.42]])
 carve(extra,pier,1.03,stone,sign*10,height(10,z+3),z+3).rotation.y=pi/2
 }
}
// Duas metades de um único monólito. O vazio se alarga na passagem.
for(const sign of [-1,1]){
 const gate=new T.Group();gate.userData.gate=true;world.add(gate)
 gate.position.set(0,height(0,-7.45),-7.45);gate.scale.x=sign
 obstacles.push([sign*2.03,-7.45,1.23])
 const s=new T.Shape()
 s.moveTo(.65,-.2)
 s.absarc(0,1.56,1.62,-1.15,1.47,false)
 for(const [x,y] of [[.16,5.6],[.09,5.87],[.17,6.06],[.16,10.32],[1.66,10.15],[1.85,9.68],[3.54,9.65],[3.45,8.61],[1.68,8.55],[1.72,7.86],[3,7.77],[2.97,7.12],[2.15,7.08],[1.82,6.54],[1.84,5.3],[1.63,5.15],[1.84,4.85],[1.97,3.04],[2.34,2.32],[2.12,1.98],[2.49,.48],[3.04,.09],[3.07,-.24]])s.lineTo(x,y)
 for(const [x,y,r] of [[1.15,4.45,.19],[1.51,3.36,.13],[1.96,.82,.14],[2.73,9.15,.22],[.63,7.6,.14]]){
  const hole=new T.Path();hole.absarc(x,y,r,0,2*pi);s.holes.push(hole)
 }
 const grooves=[
 [[.36,3.49],[.63,3.79],[.62,6.63],[.93,7.02],[.43,7.48]],
 [[.47,8.1],[.92,8.54],[1.28,8.87],[2.19,8.95],[2.41,9.41],[1.19,9.34],[.44,9.8]],
 [[1.14,5.06],[1.37,5.55],[1.38,7.29],[2.57,7.41],[1.14,7.6]]
 ].map(shape)
 s.holes.push(...grooves)
 carve(gate,s,1.44,stone,0,0,0,.065)
 for(const c of grooves)carve(gate,c,1.18,dark,0,0,0,.036)
 const lip=put(gate,new T.TorusGeometry(1.77,.095,7,48,2.59),edge,0,1.56,.775)
 lip.rotation.z=-1.13
}
const rock=new T.DodecahedronGeometry(1,0)
for(const p of towers)for(let i=0;i<30;i++){
 const a=rand()*pi*2,r=1+rand()*1.8,x=p.position.x+r*Math.cos(a),z=p.position.z+r*Math.sin(a)
 if(Math.abs(x)<2.1)continue
 const w=.08+rand()**3*.55
 const obj=put(extra,rock,i%3?stone:dark,x,height(x,z)+w*.1,z)
 if(w<.16)obj.name='cascalho'
 obj.scale.set(w,w*(r<1.6?1.55:.48),w*.76);obj.rotation.y=a
}
const seal=new T.Group();extra.add(seal);seal.name='selo';seal.position.set(0,.026,-1);seal.rotation.x=-pi/2
const cyan=new T.MeshBasicMaterial({color:0x8de5e9})
for(let i=0;i<12;i++){
 const a=i*pi/6,s=new T.Shape()
 s.absarc(0,0,1.65,.029,.49,false);s.absarc(0,0,.81,.49,.029,true)
 carve(seal,s,.14,edge,0,0,-.04,.022).rotation.z=a
 carve(seal,shape([[1,-.06],[1.3,-.06],[1.38,.09],[1.23,.02],[1,.02]]),.018,i%3?bronze:cyan,0,0,.063,.006).rotation.z=a+.26
}
put(seal,new T.CylinderGeometry(.8,.8,.16,48),dark,0,0,-.03).rotation.x=pi/2
for(const r of [.28,.55,.83,1.53])ring(seal,r,.036,r===1.53?bronze:cyan,0,0,.06)
const random=mulberry32(179)
for(let i=0;i<340;i++){
 const a=random()*pi*2,r=10+random()*6,x=Math.cos(a)*r,z=Math.sin(a)*r
 const w=.08+random()**2*.69
 const shard=put(polish,rock,i%3===0?dark:stone,x,height(x,z)-.035,z)
 shard.scale.set(w,w*(.18+random()*.62),w*.52);shard.rotation.y=a
}
for(const t of towers){
 for(let j=0;j<7;j++){
  const a=j*2.39,x=t.position.x+1.44*Math.cos(a),z=t.position.z+1.4*Math.sin(a)
  const h=.16+random()**3*1.44
  const splinter=shape([[-.29,-.14],[-.15,h*.45],[.07,h],[.19,h*.79],[.21,h*.3],[.36,0]])
  carve(polish,splinter,.25,stone,x,height(x,z),z,.024).rotation.y=a
 }
}
async function start(){
configureTerrain(terrainAdapter,floor)
const warriors=await alchemist(scene),hero=warriors.actor
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
key.position.multiplyScalar(2)
key.castShadow=true
key.shadow.mapSize.set(2048,2048)
Object.assign(key.shadow.camera,{left:-19,right:19,bottom:-19,top:19,far:70})
key.shadow.camera.updateProjectionMatrix()
key.shadow.normalBias=.022
scene.traverse(o=>{if(o instanceof T.Mesh){if(!o.parent?.name)o.castShadow=o!==floor;o.receiveShadow=true}})
const cam=createCameraSystem(renderer.domElement,floor)
cam.restore({...cam.snapshot(),z:4,distance:39})
if(location.search.includes('detalhe'))cam.restore({...cam.snapshot(),inspect:true,eye:[-1.2,2.45,12.7]})
function resize(){
 const fixed=location.search.includes("lab")
 const w=fixed?1920:innerWidth,h=fixed?1080:innerHeight
 renderer.setSize(w,h);cam.resize(w,h)
 cam.camera.setViewOffset(w,h,0,-.085*h,w,h)
}
resize();addEventListener('resize',resize)
const horizon=new T.Group()
scene.add(horizon)
for(let i=-4;i<=4;i++){
 const x=i*5.6+1.3,z=-19-Math.cos(i*4)*4,h=11+Math.sin(i*17)*4
 const outline=shape([[-1.6,-1],[-.93,1],[-.72,h-3],[-2.38,h-2.4],[-2.43,h-1.52],[-.87,h-1.48],[-.81,h],[.82,h-.25],[.94,h-1.48],[2.26,h-1.6],[2.14,h-2.39],[.85,h-3],[1.15,-1]])
 const ruin=carve(horizon,outline,1.2,stone,x,height(x,z)-.6,z)
 ruin.rotation.z=Math.sin(i*8)*.125
 ruin.rotation.y=i*.26
}

const chips=put(scene,ledges(strata.sample),bed,0,0,0);chips.receiveShadow=true
const roots=[world,extra,polish,horizon,oldTiles]
const {optimized,distant}=sectors(roots,slate,bronze,stone)
const grounds=[terrain(144),terrain(108),terrain(72)]
const adaptive=outerTerrain()
const carving=sculpture(scene,towers,stone)
const detail=document.querySelector<HTMLSelectElement>('#detail')!
const settled=[...distant,...optimized[2].children.filter((o):o is T.Mesh=>o instanceof T.Mesh)].map(mesh=>{
 const p=mesh.geometry.attributes.position,s=p.clone()
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i)
  s.setY(i,p.getY(i)+strata.sample(x,z)-original(x,z)-.018)
 }
 return [mesh,p,s] as const
})
const ageStone=groundContact(optimized.slice(0,3)),uvs=optimized.slice(0,3).map(projection)
const trim=put(scene,monuments(towers), (optimized[0].children[0] as T.Mesh).material,0,0,0)
trim.castShadow=trim.receiveShadow=true
for(const b of carving.batches)if(b.category==='portal')b.mesh.userData.gate=true
const sculpted=[...optimized[0].children as T.Mesh[],trim,...carving.batches.filter(b=>b.category==='arquitetura'||b.category==='portal').map(b=>b.mesh)]
const silhouette=sculpt(sculpted,towers)
silhouette(false)
const uniqueStone=sculpt(sculpted,towers,true)
ageStone(true)
const patina=pigment([...sculpted,...optimized[1].children as T.Mesh[]])
const valley=scenery(scene,stone,strata.sample)
const fx=finish(scene,key,sky,map,bronze,slate,cyan,bed)
const button=(id:string)=>document.querySelector<HTMLButtonElement>('#'+id)!
const select=(id:string)=>document.querySelector<HTMLSelectElement>('#'+id)!
const labArt=study(scene,strata.sample)
const exhibit=document.querySelector<HTMLInputElement>('#exhibit')!
const gust=select('wind')
const steps=select('steps'),mode=select('view')
const controls=document.querySelector('aside')!,measurements=document.querySelector('section')!
const meter=document.querySelector<HTMLElement>('#meter')!
const glow=document.querySelector<HTMLInputElement>('#glow')!
const iso=button('iso'),heroView=button('hero')
button('control').onclick=()=>{controls.hidden=!controls.hidden;measurements.hidden=true}
button('bench').onclick=()=>{measurements.hidden=!measurements.hidden;controls.hidden=true}
function cameraButtons(){
 iso.classList.toggle('active',!cam.isInspectMode)
 heroView.classList.toggle('active',cam.isInspectMode)
}
iso.onclick=()=>{cam.setInspectMode(false);cameraButtons()}
heroView.onclick=()=>{
 const {x,y,z}=cam.targetPosition
 cam.restore({...cam.snapshot(),inspect:true,eye:[x+3.7,y+3.1,z+7.25]})
 cameraButtons()
}
const profile=document.querySelector<HTMLSelectElement>('#profile')!
const flip=document.querySelector<HTMLButtonElement>('#compare')!
const test=document.querySelector<HTMLButtonElement>('#test')!
const output=document.querySelector('output')!
const params=new URLSearchParams(location.search)
const [artSwitch,gravitySwitch,softSwitch]=['finishA','anchorB','softFar'].map(k=>document.getElementById(k) as HTMLInputElement)
artSwitch.checked=params.get('a')!=='0'
gravitySwitch.checked=params.get('b')!=='0'
softSwitch.checked=params.get('soft')!=='0'
function artOptions(){
 const active=revision>=10&&mode.selectedIndex===0
 artSwitch.disabled=gravitySwitch.disabled=!active
 finishA.value=Number(active&&artSwitch.checked)
 anchorB.value=Number(active&&gravitySwitch.checked)
 softSwitch.disabled=!finishA.value||q===2
 softFar.value=Number(!softSwitch.disabled&&softSwitch.checked)
}
for(const option of [artSwitch,gravitySwitch,softSwitch])option.onchange=artOptions
exhibit.checked=true
function showStudy(){
 labArt.group.visible=exhibit.checked&&current===10&&revision>=3
 gust.disabled=!labArt.group.visible
}
exhibit.onchange=showStudy
if(params.has("near"))cam.restore({...cam.snapshot(),z:1.5,distance:20})
if(params.has('foto'))document.body.classList.add('foto')
const lab=params.has('lab')&&location.hostname==='127.0.0.1'
const day=document.querySelector<HTMLButtonElement>('#day')!
let night=params.has('night'),sunset=!night&&params.has('sunset')
day.onclick=()=>{if(!running){const nextNight=sunset;sunset=!night&&!sunset;night=nextNight;stage(current)}}
const target=90,budget=1000/target
const revisions=select('revision')
revisions.selectedIndex=Number(params.get('rev')??document.documentElement.dataset.rev??3)
let revision=0
let current=7,after=!params.has('before'),running=false,cancel=false,report='',q=0
const spells=installSkills(scene,cam.camera,hero,warriors.rig,()=>current===10&&!running,cam.setPoseDirect)
const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'indisponível'
let shadow=0,shadowCalls=0
function trackShadows(){
scene.traverse(o=>{
 if(o instanceof T.Mesh)o.onAfterShadow=()=>{
  shadow=renderer.info.render.triangles;shadowCalls=renderer.info.render.calls
 }
})
}
function stage(n:number){
 if(n!==10)spells.cancel(true)
 current=n
 q=n>=6?profile.selectedIndex:0
 const palette=n===10&&revisions.selectedIndex===11
 const baseline=palette?10:Math.min(3,revisions.selectedIndex)
 revision=n===10?(after?revisions.selectedIndex:baseline):0
 showStudy()
 trim.visible=revision>=4
 if(revision>=10)uniqueStone(true);else silhouette(revision>=4)
 if(revision<5)patina(false)
 valley.stage(revision,night,sunset,q,mode.selectedIndex===1)
 chips.visible=revision>=3
 revisions.disabled=n!==10
 settled.forEach(([mesh,p,s])=>mesh.geometry.setAttribute('position',revision?s:p))
 floor.material=revision?bed:p10Surface
 setSurface(revision?strata.sample:original)
 strata.tint(revision>=3);ageStone(revision>=3);if(revision>=5)patina(true);uvs.forEach(set=>set(revision>=2))
 const opt=n>=7||n===6&&after
 const cap=[4,2,1][q]
 for(const [i,option] of Array.from(detail.options).entries())option.disabled=i>cap
 if(n>=7&&detail.selectedIndex>cap)detail.selectedIndex=cap
 const batch=opt||(lab&&params.get("isolate")==="terrain")
 const reduced=opt||(lab&&params.get("isolate")==="merge")
 const visible=[true,n>=2,n>=7,n>=3&&revision<10,revision===0]
 roots.forEach((o,i)=>{
  o.visible=visible[i]&&!batch
  optimized[i].visible=visible[i]&&batch
  optimized[i].children.forEach(m=>m.castShadow=i!==3)
 })
 floor.geometry=revision?strata.g:n>=7&&(n===10||after)&&q===0?adaptive:reduced?grounds[q]:ground
 floor.renderOrder=n>=7&&(n===10||after)?5:0
 const size=[2048,1536,1024][q]
 if(key.shadow.mapSize.x!==size){
  key.shadow.map?.dispose();key.shadow.map=null
  key.shadow.mapSize.set(size,size)
 }
 renderer.setPixelRatio([1,.85,.7][q])
 resize()
 const combat=n===10
 document.body.classList.toggle('combat',combat)
 renderer.toneMapping=combat?T.ACESFilmicToneMapping:T.NoToneMapping
 renderer.toneMappingExposure=combat?(night?1.8:sunset?1.52:1.32)*.86:1
 const fov=combat?33:40
 if(cam.camera.fov!==fov){
  const view=cam.snapshot()
  view.distance=Math.min(52,Math.max(18,view.distance*Math.tan(cam.camera.fov*pi/360)/Math.tan(fov*pi/360)))
  cam.camera.fov=fov;cam.camera.updateProjectionMatrix();cam.restore(view)
 }
 strength.value=mode.selectedIndex?0:Number(glow.value)/100
 warriors.lift.value=revision>=10&&mode.selectedIndex!==1?(night?.63:1):0
 artOptions()
 fx.stage(n,q,night,sunset,mode.selectedIndex===1,revision)
 cameraButtons()
 day.textContent=night?"Noite":sunset?"Entardecer":"Dia"
 document.getElementById("levels")!.hidden=n<7
 for(const b of carving.batches)b.near=false
 trackShadows()
 flip.textContent=n===10&&revisions.selectedIndex>=4?(after?'Depois · R'+revision:'Antes · R'+baseline):n>=6&&after?'Depois':'Antes'
 document.getElementById('looks')!.hidden=!palette
 for(const id of ['before','after'])button(id).setAttribute('aria-pressed',String(after===(id==='after')))
 profile.disabled=flip.disabled=test.disabled=n<6
 steps.selectedIndex=n-1
 document.getElementById('badge')!.textContent=revision?'R'+revision:'P'+n
 report=''
}
revisions.onchange=()=>{after=true;stage(10)}
steps.onchange=()=>stage(steps.selectedIndex+1)
mode.onchange=()=>stage(current)
glow.oninput=()=>{strength.value=mode.selectedIndex?0:Number(glow.value)/100;fx.emission()}
flip.onclick=()=>{after=!after;stage(current)}
button('before').onclick=()=>{if(after)flip.click()}
button('after').onclick=()=>{if(!after)flip.click()}
profile.onchange=()=>stage(current)
detail.onchange=()=>{after=true;stage(current)}
addEventListener('keydown',e=>{
 if(running){if(e.key==='Escape')cancel=true;return}
 if(e.code==='KeyN'&&!e.repeat)day.click()
 if(e.code==='KeyB'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&current===10&&revisions.selectedIndex===11)flip.click()
 if(e.key==='Tab'&&!e.repeat){e.preventDefault();cam.toggleInspectMode();cameraButtons()}
 if(/^[0-9]$/.test(e.key)&&!(current===10&&/^[1-6]$/.test(e.key)))stage(+e.key||10)
})
addEventListener('resize',()=>{cancel=true})
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel=true})
button('panorama').onclick=()=>{const {x,y,z}=cam.targetPosition;cam.restore({...cam.snapshot(),inspect:true,eye:[x-1.35,y+10,z+21]});cameraButtons()}
const verify=params.has('verify')
let warmup=true
const stats=()=>({camera:renderer.info.render.triangles-shadow,shadow,calls:renderer.info.render.calls-shadowCalls,shadowCalls})
let last=performance.now(),since=last,frames=0,fps=0
function level(){return current>=7&&(current===10||after)?Math.min(detail.selectedIndex,[4,2,1][q]):0}
function render(){
 const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now
 const t=params.has("foto")&&!running?3.15:now/1000
 if(current===10&&spells.active()&&!running)cam.stopMovement()
 cam.update(current===10&&spells.active()&&!running?0:dt)
 hero.position.copy(cam.targetPosition)
 hero.position.y=height(hero.position.x,hero.position.z)+(current>=2&&Math.hypot(hero.position.x,hero.position.z+1)<1.68?.12:0)
 hero.rotation.y=cam.facingAngle
 warriors.animator.update(dt,t,running&&!cam.isInspectMode?4.4:cam.currentSpeed,false,cam.turnRate)
 spells.update(dt)
 if(labArt.group.visible)labArt.update(t,[0,.58,1.9][gust.selectedIndex],night,sunset,hero.position);fx.animate(t);valley.update(t,strength.value,hero.position)
 for(const mesh of distant){
  const sphere=mesh.geometry.boundingSphere!
  mesh.visible=q===0||sphere.center.distanceTo(cam.targetPosition)-sphere.radius<(q===1?12:7)
 }
 carving.update(level(),cam.targetPosition,cam.camera.position,q,current>=9&&(current===10||after))
 shadow=shadowCalls=0
 const finishWarmup=warmup&&!spells.active()?spells.prime():undefined
 warmup=false
 renderer.getDrawingBufferSize(fx.canvasSize.value);renderer.render(scene,cam.camera)
 finishWarmup?.()
 if(verify)document.body.dataset.test=JSON.stringify({x:hero.position.x,z:hero.position.z,actors:'0'})
 frames++
 if(frames===2&&fps===0){since=now;frames=0;fps=-1}
 if(now-since>500||frames===1&&fps===0){
  if(frames>1&&now-since>500){fps=1000*frames/(now-since);frames=0;since=now}
  const s=stats()
  output.textContent=(fps>0?fps.toFixed(1)+' FPS · ':'FPS … · ')+renderer.domElement.width+' × '+renderer.domElement.height+
   '\n'+s.camera.toLocaleString('pt-BR')+' tris · '+s.calls+' chamadas'
  meter.textContent='Meta ≥ 90 FPS · 11,11 ms\nSombras  '+shadow+' △ · '+shadowCalls+' chamadas\n'+report
 }
}
const next=()=>new Promise<number>(resolve=>requestAnimationFrame(()=>resolve(performance.now())))
async function measure(){
 if(running)return
 running=true
 cancel=false
 const saved=cam.snapshot(),original=after,chosen=detail.selectedIndex,results=[]
 const block=(e:Event)=>{if(!(e instanceof KeyboardEvent&&e.key==="Escape"))e.stopImmediatePropagation()}
 const inputs=["pointerdown","keydown","wheel"]
 inputs.forEach(k=>window.addEventListener(k,block,true))
 document.body.classList.add('busy')
 const median=(a:number[])=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)]
 const load=lab&&params.has('pressure')
 const series=lab&&params.has('series'),savedRev=revisions.selectedIndex
 const plan=series?(params.has('reverse')?[10,9,8,7,6,5,4,3]:[3,4,5,6,7,8,9,10]):lab&&params.has("single")?[chosen]:load?[0,3,5,7,9,12,16]:lab&&params.has('sweep')?[-1,0,1,2,3,4]:[-1,chosen]
 for(const trial of plan){
  const stress=load?carving.pressure(trial):0
  const variant=trial>=0
  if(series)revisions.selectedIndex=trial
  detail.selectedIndex=series||current===10&&trial<0?chosen:load?4:Math.max(0,trial)
  after=variant;stage(current)
  cam.restore(saved)
  render()
  const density=lab&&!load?inventory(revision?roots.slice(0,4):roots,floor,chips.visible?[...carving.batches,...valley.items.filter(b=>b.category!=='luz'&&b.category!=='aves'),{mesh:trim,tier:0,category:'escultura'},{mesh:chips,category:'lâminas',tier:0}]:carving.batches):undefined
  report='Aquecendo · Esc cancela'
  const begin=await next()
  let warm=begin
  while(!cancel&&warm-begin<2500){
   const u=(warm-begin)/2500
   if(!saved.inspect)cam.setPoseDirect(1.04*Math.sin(2*pi*u),4-8*Math.sin(pi*u)**2,pi*2*u)
   warm=await next()
  }
  const passes=[]
  for(let k=0;k<(load?1:3)&&!cancel;k++){
   report='Volta '+(k+1)+'/3 · Esc cancela'
   const start=await next(),times:number[]=[]
   let prev=start,peak=0
   while(prev-start<5000&&!cancel){
    const u=(prev-start)/5000
    if(!saved.inspect)cam.setPoseDirect(1.04*Math.sin(2*pi*u),4-8*Math.sin(pi*u)**2,pi*2*u)
    const now=await next()
    times.push(now-prev);prev=now
    peak=Math.max(peak,stats().camera)
   }
   if(cancel)break
   const intervals=times.map(ms=>Math.round(ms*1000)/1000)
   const slow=times.sort((a,b)=>b-a).slice(0,Math.ceil(times.length*.01))
   const late=times.filter(ms=>ms>budget).length
   passes.push({intervals,late,frames:times.length,maxMs:times[0],p99Ms:slow[slow.length-1],fps:times.length*1000/(prev-start),low:1000*slow.length/slow.reduce((a,b)=>a+b),peak})
  }
  if(cancel)break
  results.push({revision,stress,variant:variant?'Depois':'Antes',level:level(),density,...stats(),fps:median(passes.map(p=>p.fps)),low:median(passes.map(p=>p.low)),passes})
 }
 if(load)carving.pressure(0)
 inputs.forEach(k=>window.removeEventListener(k,block,true))
 revisions.selectedIndex=savedRev;detail.selectedIndex=chosen;after=original;cam.restore(saved);stage(current)
 document.body.classList.remove('busy')
 running=false
 report=cancel?'Cancelado':results.map(r=>r.variant+' '+r.fps.toFixed(1)+' FPS · 1% '+r.low.toFixed(1)+' · atrasos '+r.passes.reduce((a,p)=>a+p.late,0)).join('\n')
 return {gpu,night,sunset,target,budget,uncapped:params.has('free'),isolate:params.get("isolate"),step:current,profile:profile.value,body:warriors.triangles,study:labArt.group.visible,width:renderer.domElement.width,height:renderer.domElement.height,results}
}
const download=document.querySelector<HTMLAnchorElement>('#save')!
test.onclick=async()=>{
 if(running)return
 const data=await measure()
 if(!data||cancel)return
 if(download.href)URL.revokeObjectURL(download.href)
 download.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
 download.download=(revision?'R'+revision:'P'+current)+'-'+(night?'noite':sunset?'entardecer':'dia')+'-90fps.json'
 download.hidden=false
}
detail.selectedIndex=Number(params.get("detail")??1)
profile.selectedIndex=Number(params.get('q'))||0
if(params.has("clay"))mode.selectedIndex=1
const initial=Number(params.get('step')??document.documentElement.dataset.step)
stage([1,2,3,4,5,6,7,8,9,10].includes(initial)?initial:10)
if(params.has("hero"))heroView.click()
if(params.has('frente')){cam.restore({...cam.snapshot(),inspect:true,eye:[-1.39,2.22,-1.15]});cameraButtons()}
if(params.has("estudo")||document.documentElement.dataset.study==="1"){cam.restore({...cam.snapshot(),inspect:true,eye:[-.45,4.5,14.8]});cameraButtons()}
render();since=last=performance.now();frames=fps=0;renderer.setAnimationLoop(render)
if(params.has('arte')){cam.restore({...cam.snapshot(),inspect:true,eye:[-2.1,6.9,31]});cameraButtons()}
if(params.has('vista')){cam.restore({...cam.snapshot(),inspect:true,eye:[-1.35,10,25]});cameraButtons()}
if(lab&&!params.has("check")){
 measure().then(data=>fetch('/result',{method:'POST',body:JSON.stringify(data)}))
}
if(params.has('bosque')){cam.setPoseDirect(-2.2,.8,Math.PI);cam.restore({...cam.snapshot(),inspect:true,eye:[-3.2,6.8,18]});cameraButtons()}

}
void start().catch(error=>{console.error(error);document.body.textContent=String(error)})
