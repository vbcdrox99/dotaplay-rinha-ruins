import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {scene,roof,giant} from './form'
export function sets(){
 scene.updateMatrixWorld(true)
 const bins=new Map<string,T.Mesh[]>()
 scene.traverse(m=>{
 if(!(m instanceof T.Mesh)||m.material.transparent||m.name)return
 let root:T.Object3D=m
 while(root.parent&&root!==giant&&root!==roof)root=root.parent
 if(m.geometry.attributes.position.count>30000)return
 const p=m.getWorldPosition(new T.Vector3())
 const id=[root.id,m.castShadow,m.material.flatShading,m.material.side,m.material.color.getHex(),Math.floor(p.x/12),Math.floor(p.z/12)].join('/')
 const group=bins.get(id)??[];group.push(m);bins.set(id,group)
 })
 for(const parts of bins.values()){
 if(parts.length<2)continue
 const geometries=parts.map(m=>{
 const g=m.geometry.clone().applyMatrix4(m.matrixWorld)
 for(const attr of Object.keys(g.attributes))if(!['normal','position'].includes(attr))g.deleteAttribute(attr)
 if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
 return g
 })
 const joined=mergeGeometries(geometries)
 joined.computeBoundingSphere()
 const m=new T.Mesh(joined,parts[0].material)
 m.castShadow=parts[0].castShadow;m.receiveShadow=true
 const target=parts[0].parent===roof?roof:scene
 parts.forEach(p=>p.removeFromParent());target.add(m)
 }
}



