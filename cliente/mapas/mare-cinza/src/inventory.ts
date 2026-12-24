import * as T from 'three'
type Entry={mesh:T.Mesh,tier:number,category:string}

// Atribuição pelo centroide no plano horizontal. Sem jogadores, efeitos ou repetições de sombra.
export function inventory(roots:T.Group[],floor:T.Mesh,details:Entry[]){
 const zones=[
  {name:'núcleo',area:256},
  {name:'entorno',area:768},
  {name:'fundo',area:4160}
 ].map(z=>({...z,counts:{} as Record<string,number>,total:0}))
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 function count(m:T.Mesh,category:string){
  const g=m.geometry,p=g.attributes.position,index=g.index
  const n=index?index.count:p.count
  function read(v:T.Vector3,i:number){
   v.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(m.matrixWorld)
  }
  for(let i=0;i<n;i+=3){
   read(a,i);read(b,i+1);read(c,i+2)
   const x=Math.abs((a.x+b.x+c.x)/3),z=Math.abs((a.z+b.z+c.z)/3+1)
   const zone=zones[x<=8&&z<=8?0:x<=16&&z<=16?1:2]
   zone.counts[category]=(zone.counts[category]||0)+1
   zone.total++
  }
 }
 count(floor,'terreno')
 roots.forEach((root,i)=>{
  root.updateMatrixWorld(true)
  root.traverse(m=>{
   if(m instanceof T.Mesh){
    const key=i===3?'horizonte':m.name==='laje'||m.parent?.name==='selo'?'piso':
      i===2||m.geometry.type==='DodecahedronGeometry'?'margens':'arquitetura'
    count(m,key)
   }
  })
 })
 for(const b of details)if(b.mesh.visible)count(b.mesh,b.category)
 const total=zones.reduce((t,z)=>t+z.total,0)
 return {total,perM2:total/5184,zones:zones.map(z=>({...z,perM2:z.total/z.area}))}
}
