import type {Mesh,Vector3} from 'three'

// Cada laboratório configura o terreno antes de montar o combate.
type Terrain = {
 getTerrainHeight(x:number,z:number):number
 clampToWalkable(point:Vector3,previous:Vector3):Vector3
}
let terrain:Terrain
export let floor:Mesh

export function configureTerrain(next:Terrain,mesh:Mesh){
 terrain=next
 floor=mesh
}
export function getTerrainHeight(x:number,z:number){
 return terrain.getTerrainHeight(x,z)
}
export function clampToWalkable(point:Vector3,previous:Vector3){
 return terrain.clampToWalkable(point,previous)
}
