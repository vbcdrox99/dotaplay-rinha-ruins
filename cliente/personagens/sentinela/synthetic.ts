import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import source from './P1.glb?url&inline'
import type {CageRig} from './cageTypes'

type Finish = [number, number, number, number?]
const ivory:Finish=[0xd2cbbc,.48,.08]
const pearl:Finish=[0xe7e3d5,.38,.12]
const steel:Finish=[0x627180,.34,.68]
const dark:Finish=[0x283040,.4,.52]
const joint:Finish=[0x151521,.53,.24]
const cloth:Finish=[0x292634,.92,0]
const orange:Finish=[0xee4b14,.63,.03]
const brass:Finish=[0xc88b54,.36,.67]
const light:Finish=[0xff6520,.29,.12,1.9]

export async function synthetic(r:CageRig, material:T.MeshStandardMaterial){
 const bytes=Uint8Array.from(atob(source.split(',')[1]),char=>char.charCodeAt(0))
 const {scene}=await new GLTFLoader().parseAsync(bytes.buffer,'')
 scene.updateMatrixWorld(true)
 const meshes:T.Mesh[]=[]
 scene.traverse(obj=>{if(obj instanceof T.Mesh)meshes.push(obj)})
 if(meshes.length!==133)throw Error('Esperadas 133 peças do GLB P1')

 // Pivôs em metros, com +Z apontando para a frente.
 r.hips.position.y=.94
 r.chest.position.y=.14
 r.head.position.set(0,.48,.02)
 r.staff.position.set(0,-.318,.045)
 r.staffTip.position.set(0,.99,0)
 r.shoulderLanternTip.position.set(.26,.36,0)
 r.backpackVentTip.position.set(0,.26,-.16)
 const locks=[r.backCoat,r.coatL,r.coatR]
 for(const lock of locks){
  r.head.add(lock)
  lock.position.set(0,.25,-.045)
 }
 for(const side of [-1,1]){
  const right=side<0
  const upper=right?r.upperArmR:r.upperArmL
  const fore=right?r.forearmR:r.forearmL
  const thigh=right?r.thighR:r.thighL
  const shin=right?r.shinR:r.shinL
  upper.position.set(side*.276,.357,0)
  fore.position.y=-.307
  thigh.position.set(side*.14,-.04,0)
  shin.position.y=-.46
 }
 r.root.updateMatrixWorld(true)
 const groups=new Map<T.Group,T.BufferGeometry[]>()
 function add(bone:T.Group,geo:T.BufferGeometry,[hex,rough,metal,glow=0]:Finish){
  const g=geo.index?geo.toNonIndexed():geo
  for(const name of Object.keys(g.attributes))if(!['position','normal'].includes(name))g.deleteAttribute(name)
  const p=g.getAttribute('position')
  const colors=[],props=[]
  const color=new T.Color(hex)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const grain=Math.sin(39*x+12*y+4*Math.sin(21*z))+Math.sin(107*z+25*y)
   const value=.95+.055*grain+.09*g.attributes.normal.getY(i)
   colors.push(color.r*value,color.g*value,color.b*value)
   props.push(rough+.035*grain,metal,glow)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('aMatProps',new T.Float32BufferAttribute(props,3))
  if(!groups.has(bone))groups.set(bone,[])
  groups.get(bone)!.push(g)
 }
 function part(i:number,bone:T.Group,finish:Finish){
  const mesh=meshes[i]
  const geo=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
  const p=geo.attributes.position
  if(i===7||i===30||i===62||i===107||i===120){
   for(let j=0;j<p.count;j++){
    const y=p.getY(j),x=p.getX(j)
    if(i===7){
     const jaw=T.MathUtils.smoothstep(y,1.59,1.71)
     p.setX(j,x*(.76+.29*jaw))
    }else if(i>=107){
     const fold=Math.sin(59*y+12*x+5*p.getZ(j))*.012
     p.setZ(j,p.getZ(j)+fold)
     p.setX(j,x*.94+fold*.4)
    }else{
     p.setY(j,Math.min(1.532,y))
     p.setX(j,x+Math.sign(x)*.22*(y-1.41))
    }
   }
   geo.computeVertexNormals()
  }
  geo.applyMatrix4(bone.matrixWorld.clone().invert())
  add(bone,geo,finish)
 }
 // Índices da prancha exportada em P1, na ordem de travessia do GLB.
 ;[cloth,dark,steel,dark,brass,joint,joint].forEach((f,i)=>part(i,r.hips,f))
 ;[ivory,dark,steel,brass,steel,brass,joint,steel,steel].forEach((f,i)=>part(7+i,r.head,f))
 for(let i=16;i<30;i++)part(i,locks[i%3],i%4===0?ivory:pearl)
 ;[cloth,joint,dark,ivory,ivory,brass,steel,orange,brass,dark,steel,dark,steel].forEach((f,i)=>part(82+i,r.chest,f))
 for(const side of [-1,1]){
  const right=side<0
  const upper=right?r.upperArmR:r.upperArmL
  const fore=right?r.forearmR:r.forearmL
  const thigh=right?r.thighR:r.thighL
  const shin=right?r.shinR:r.shinL
  const foot=new T.Group()
  foot.name=shin.name+'_Foot'
  shin.add(foot)
  foot.position.set(0,-.36,0)
  foot.updateMatrixWorld(true)
  const arm=right?30:62
  const leg=right?107:120
  ;[ivory,steel,brass,dark,steel,steel].forEach((f,i)=>part(arm+i,upper,f))
  ;[steel,dark,ivory,steel].forEach((f,i)=>part(arm+6+i,fore,f))
  if(right){
   for(let i=0;i<4;i++){
    const y=-.283-.023*i
    add(fore,new T.BoxGeometry(.048,.019,.031).translate(.013,y,.069),steel)
    add(fore,new T.BoxGeometry(.019,.019,.042).translate(.033,y,.041),ivory)
   }
   add(fore,new T.BoxGeometry(.044,.034,.026).translate(-.003,-.292,.009),ivory)
  }else{
   for(let i=10;i<20;i++)part(arm+i,fore,i%2?dark:ivory)
  }
  ;[steel,brass,dark,steel,orange,joint].forEach((f,i)=>part((right?95:101)+i,r.chest,f))
  part(leg,thigh,cloth)
  ;[dark,brass,steel,steel,dark,joint,steel,dark,ivory,ivory,dark,brass].forEach((f,i)=>part(leg+1+i,i>=6?foot:shin,f))
  // Órbitas inclinadas e recortes da mandíbula.
  for(const [width,height,z,finish] of [[.087,.045,.097,joint],[.046,.011,.111,light]] as const){
   add(r.head,new T.SphereGeometry(1,10,6).scale(width/2,height/2,.015)
    .rotateZ(side*.34).rotateY(side*.39).translate(side*.045,.168,z),finish)
  }
  add(r.head,new T.BoxGeometry(.013,.056,.018).rotateZ(-side*.25).translate(side*.024,.106,.114),dark)
  add(r.head,new T.BoxGeometry(.008,.047,.014).translate(side*.017,.222,.1),brass)
  add(fore,new T.CylinderGeometry(.046,.044,.024,10).translate(0,-.255,.02),orange)
  add(thigh,new T.CylinderGeometry(.115,.093,.055,12).translate(0,-.426,.014),joint)
  add(upper,new T.CylinderGeometry(.065,.056,.044,10).translate(0,-.128,0),brass)
 }
 // Encaixes concêntricos, presilhas e lâminas do respirador.
 for(const side of [-1,1]){
  const upper=side<0?r.upperArmR:r.upperArmL
  const shin=side<0?r.shinR:r.shinL
  const foot=shin.getObjectByName(shin.name+'_Foot') as T.Group
  for(const [radius,depth,z,finish] of [[.052,.023,.092,joint],[.039,.022,.101,steel],[.026,.016,.114,dark],[.011,.009,.125,brass]] as const){
   add(upper,new T.CylinderGeometry(radius,radius,depth,10).rotateX(Math.PI/2).translate(side*.027,.006,z),finish)
  }
  add(shin,new T.CylinderGeometry(.044,.05,.028,10).translate(0,-.332,0),brass)
  add(shin,new T.CylinderGeometry(.062,.048,.074,8).translate(0,-.065,.028),joint)
  add(shin,new T.CylinderGeometry(.041,.054,.109,6).rotateX(.08).translate(0,-.17,.057),dark)
  add(shin,new T.BoxGeometry(.026,.09,.015).translate(0,-.173,.102),steel)
  add(foot,new T.BoxGeometry(.105,.023,.155).translate(0,-.064,.04),joint)
  add(foot,new T.BoxGeometry(.093,.029,.072).rotateX(.25).translate(0,-.014,.068),steel)
  for(let i=0;i<3;i++){
   add(r.chest,new T.BoxGeometry(.123,.021,.036).rotateZ(side*.25).translate(side*.064,.113-i*.032,.128),i===0?steel:dark)
   add(r.head,new T.BoxGeometry(.012,.033,.012).rotateZ(side*.15).translate(side*(.008+i*.016),.05+i*.005,.129-i*.004),i===0?joint:steel)
  }
  add(r.head,new T.BoxGeometry(.012,.028,.018).rotateZ(-side*.26).translate(side*.009,.116,.127),joint)
  add(r.head,new T.BoxGeometry(.063,.016,.021).rotateZ(side*.35).rotateY(side*.28).translate(side*.052,.193,.103),ivory)
  add(r.hips,new T.BoxGeometry(.021,.074,.022).translate(side*.058,-.115,.22),brass)
 }
 for(let i=0;i<3;i++){
  add(r.hips,new T.BoxGeometry(.14,.016,.025).translate(0,-.057-i*.09,.216),joint)
 }
 // Machado de haste. O engaste é o centro da palma direita.
 const axe=r.staff
 function shaft(y:number,h:number,radius:number,finish:Finish){
  add(axe,new T.CylinderGeometry(radius,radius,h,10).translate(0,y,0),finish)
 }
 shaft(.165,1.47,.019,dark)
 shaft(0,.23,.023,joint)
 for(let i=0;i<6;i++)shaft(.27+i*.038,.017,.022,i===0?orange:steel)
 for(const y of [-.56,-.125,.125,.59,.72,.89])shaft(y,.034,.029,brass)
 shaft(.807,.16,.042,steel)
 function blade(outline:number[][],depth:number,finish:Finish){
  const shape=new T.Shape(outline.map(([x,y])=>new T.Vector2(x,y)))
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelSegments:1,bevelSize:.005,bevelThickness:.004})
  add(axe,geo.translate(0,0,-depth/2).rotateY(-2.3),finish)
 }
 blade([[-.16,.96],[.04,.92],[.19,.85],[.34,.91],[.31,.76],[.245,.64],[.11,.51],[.14,.69],[.06,.74],[-.055,.73],[-.06,.84]],.043,dark)
 blade([[.34,.91],[.31,.76],[.245,.64],[.11,.51],[.215,.665],[.277,.772]],.048,pearl)
 blade([[.055,.88],[.17,.825],[.25,.84],[.192,.795],[.055,.816]],.052,brass)
 blade([[-.05,-.54],[-.02,-.54],[-.035,-.735],[-.066,-.697]],.008,orange)
 const parts:T.Mesh[]=[]
 for(const [bone,pieces] of groups){
  const mesh=new T.Mesh(mergeGeometries(pieces),material)
  mesh.name=bone.name+'_Mesh'
  mesh.castShadow=true
  mesh.receiveShadow=true
  bone.add(mesh)
  parts.push(mesh)
 }
 return parts
}
