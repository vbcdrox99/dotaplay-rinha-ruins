import * as T from 'three'
import {getTerrainHeight as height} from './scene/buildTerrain'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Conserva materiais diferentes para faces molhadas, calcário, metal e energia.
// A cor das pedras passa para os vértices, inclusive os valores de erosão.
export function sectors(roots:T.Group[],slate:T.MeshStandardMaterial[],bronze:T.Material,stone:T.MeshStandardMaterial){
 const paving=slate[0].clone(),mineral=stone.clone()
 paving.color.set(0xffffff);mineral.color.set(0xffffff)
 paving.vertexColors=mineral.vertexColors=true
 slate.push(paving)
 const distant:T.Mesh[]=[]
 const optimized=roots.map(root=>{
  root.updateMatrixWorld(true)
  const group=new T.Group()
  root.parent!.add(group)
  const batches=new Map<string,{mat:T.Material,small:boolean,parts:T.BufferGeometry[]}>()
  root.traverse(obj=>{
   if(!(obj instanceof T.Mesh))return
   const src=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry
   const materials:T.Material[]=Array.isArray(obj.material)?obj.material:[obj.material]
   const groups=materials.length===1?[{start:0,count:src.attributes.position.count,materialIndex:0}]:src.groups
   for(const {start,count,materialIndex} of groups){
    const m=materials[materialIndex!]
    const mat=m===bronze||!(m instanceof T.MeshStandardMaterial)?m:slate.includes(m)?paving:mineral
    const small=obj.name==='cascalho'
    const loc=new T.Vector3().setFromMatrixPosition(obj.matrixWorld)
    const id=[Math.floor(loc.x/7),Math.floor(loc.z/7),mat.id,small].join('/')
    if(!batches.has(id))batches.set(id,{mat,parts:[],small})
    const g=new T.BufferGeometry()
    for(const k of ['position','normal','uv']){
     const a=src.attributes[k]
     g.setAttribute(k,new T.Float32BufferAttribute(a.array.slice(start*a.itemSize,(start+count)*a.itemSize),a.itemSize))
    }
    if(mat===mineral||mat===paving){
     const c=new Float32Array(count*3),orig=src.attributes.color
     const tint=(m as T.MeshStandardMaterial).color.toArray()
     for(let j=0;j<c.length;j++)c[j]=tint[j%3]*(orig?orig.array[start*3+j]:1)
     g.setAttribute('color',new T.BufferAttribute(c,3))
     if(root===roots[0])g.setAttribute('gate',new T.BufferAttribute(new Float32Array(count).fill(obj.parent?.userData.gate?1:0),1))
    }
    batches.get(id)!.parts.push(g.applyMatrix4(obj.matrixWorld))
   }
  })
  for(const {mat,parts,small} of batches.values()){
   const mesh=new T.Mesh(mergeGeometries(parts),mat)
   mesh.castShadow=mesh.receiveShadow=true
   mesh.geometry.computeBoundingSphere()
   if(small)distant.push(mesh)
   group.add(mesh)
  }
  return group
 })
 return {optimized,distant}
}
export function terrain(res:number){
 const g=new T.PlaneGeometry(72,72,res,res).rotateX(-Math.PI/2)
 const pos=g.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i)
  pos.setY(i,height(x,z)-.055)
  g.attributes.uv.setXY(i,x,z)
 }
 g.computeVertexNormals()
 return g
}



// Manter a malha de 0,5 m ao redor do jogador. Fora de 12 m o relevo
// varia só em Z no extremo lateral. Estende cada faixa sem criar emendas.
export function outerTerrain(){
 const g=new T.PlaneGeometry(72,72,60,116).rotateX(-Math.PI/2)
 const p=g.attributes.position
 function coordinate(i:number,step:number){
  return Math.sign(i)*(Math.min(24,Math.abs(i))*.5+Math.max(0,Math.abs(i)-24)*step)
 }
 for(let i=0;i<p.count;i++){
  const x=coordinate(i%61-30,4),z=coordinate(Math.floor(i/61)-58,24/34)
  p.setXYZ(i,x,height(x,z)-.055,z)
  g.attributes.uv.setXY(i,x,z)
 }
 g.computeVertexNormals()
 return g
}
