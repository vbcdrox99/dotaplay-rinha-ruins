import * as T from 'three'
import rockURL from './ardosia.png?inline'
import columnURL from './cantaria.png?inline'

function surface(url:string,metres:number){
 const normals=new T.Texture()
 const albedo=new T.TextureLoader().load(url,t=>{
  // A altura aparente é uma aproximação. Filtra os grãos antes de estimar as derivadas.
  const size=768,canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')!
  ctx.drawImage(t.image as HTMLImageElement,0,0,size,size)
  const data=ctx.getImageData(0,0,size,size)
  const luma=new Float32Array(size*size)
  for(let i=0;i<luma.length;i++){
   const j=i*4
   luma[i]=(.21*data.data[j]+.72*data.data[j+1]+.07*data.data[j+2])/255
  }
  for(let i=0;i<luma.length;i++){
   const j=i*4,x=i%size,y=Math.floor(i/size)
   const dx=x>1&&x<size-2?(luma[i-2]-luma[i+2])*2.5:0
   const dy=y>1&&y<size-2?(luma[i+2*size]-luma[i-2*size])*2.5:0
   const inv=127/Math.sqrt(1+dx*dx+dy*dy)
   data.data[j]=128+dx*inv;data.data[j+1]=128+dy*inv;data.data[j+2]=128+inv;data.data[j+3]=255
  }
  ctx.putImageData(data,0,0)
  normals.image=canvas;normals.needsUpdate=true
 })
 albedo.colorSpace=T.SRGBColorSpace
 for(const t of [normals,albedo]){
  t.anisotropy=4;t.wrapS=t.wrapT=T.MirroredRepeatWrapping
  t.repeat.setScalar(1/metres)
 }
 return {albedo,normals}
}
export const shale=surface(rockURL,8.2),marble=surface(columnURL,5.2)

// Projeta a pintura no plano dominante de cada triângulo já agrupado.
// Os relevos individuais preservam a projeção original.
export function projection(group:T.Group){
 const pairs:{g:T.BufferGeometry,source:T.BufferAttribute,painted:T.BufferAttribute}[]=[]
 group.traverse(o=>{
  if(!(o instanceof T.Mesh)||!o.geometry.attributes.color)return
  const g=o.geometry,p=g.attributes.position,n=g.attributes.normal
  const uv=new Float32Array(p.count*2)
  for(let i=0;i<p.count;i+=3){
   const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i))
   for(let j=i;j<i+3;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
    uv[2*j]=ny>.72?x:nx>nz?z:x
    uv[2*j+1]=ny>.72?z:y
   }
  }
  pairs.push({g,source:g.attributes.uv,painted:new T.BufferAttribute(uv,2)})
 })
 return (enable:boolean)=>pairs.forEach(({g,source,painted})=>g.setAttribute('uv',enable?painted:source))
}
