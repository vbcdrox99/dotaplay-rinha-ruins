import * as T from 'three'
import {getTerrainHeight} from './terreno'

const ease=T.MathUtils.smoothstep,tau=Math.PI*2
export function brokenFloor(parent:T.Group,strip=false){
 const tone=new T.Color()
 // As placas compartilham as bordas da fratura antes de se inclinarem.
 const faces:number[]=[],colors:number[]=[],indices:number[]=[]
 const plates:{first:number,last:number,seed:number,depth:number,along:number}[]=[]
 const sections=strip?10:14
 function corner(i:number,j:number){
  if(strip){
   const z=i/sections+.022*Math.sin(9*i+2*j)
   return new T.Vector3((j-1)*(.48+.11*Math.sin(13*i))+.09*Math.sin(i*4),0,z)
  }
  i%=sections
  const a=tau*(i+.23*Math.sin(17*i)+.19*Math.sin(7*i+4*j))/sections
  const d=[.64,1.14,1.66][j]+.16*Math.sin(19*i+8*j)+.08*Math.cos(3*i)
  return new T.Vector3(d*Math.sin(a),0,d*Math.cos(a))
 }
 for(let i=0;i<sections;i++)for(let j=0;j<2;j++){
  const seed=(i*.618+j*.39)%1
  if(!strip&&(seed<.12||j===1&&seed>.86))continue
  const corners=[corner(i,j),corner(i,j+1),corner(i+1,j+1),corner(i+1,j)]
  const mid=corners.reduce((v,p)=>v.add(p),new T.Vector3()).multiplyScalar(.25)
  const first=faces.length/3
  // Face exposta, chanfro claro e lateral de rocha úmida.
  for(let k=0;k<3;k++)for(const point of corners){
   const v=point.clone().lerp(mid,[.14,.035,.06][k])
   faces.push(v.x,0,v.z)
   tone.set([0x626255,0x898374,0x211e1b][k]).multiplyScalar(.56+.55*seed)
   colors.push(tone.r,tone.g,tone.b)
  }
  indices.push(first,first+1,first+2,first,first+2,first+3)
  for(let k=0;k<8;k++){
   const a=first+k,b=k%4===3?a-3:a+1
   indices.push(a,a+4,b,b,a+4,b+4)
  }
  plates.push({first,last:first+12,seed,depth:j,along:(i+.5)/sections})
 }
 const geo=new T.BufferGeometry()
 const coords=new T.Float32BufferAttribute(faces,3)
 geo.setAttribute('position',coords)
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices)
 const fracture=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.94,flatShading:true,side:T.DoubleSide}))
 fracture.frustumCulled=false
 const ground=new Float32Array(coords.count)
 parent.add(fracture)
 function anchor(center:T.Vector3,width=1,end?:T.Vector3,minHeight=-Infinity){
  fracture.position.set(center.x,0,center.z)
  const dx=end?end.x-center.x:0,dz=end?end.z-center.z:width
  const length=Math.hypot(dx,dz)||1
  for(let i=0;i<coords.count;i++){
   const x=faces[i*3]*width,z=faces[i*3+2]
   const px=x*dz/length+z*dx,pz=z*dz-x*dx/length
   coords.setXYZ(i,px,0,pz)
   ground[i]=Math.max(minHeight,getTerrainHeight(center.x+px,center.z+pz))
  }
 }
 function update(elapsed:number,strength=1){
  fracture.visible=elapsed>.015&&elapsed<1.5
  if(fracture.visible){
   for(const {first,last,seed,depth,along} of plates){
    const u=strip?elapsed-.65*along:elapsed-.025-.065*depth-.046*seed
    const lift=strip?ease(u,0,.13)*(1-ease(u,.16,.63)):ease(u,0,.115)*(1-.44*ease(u,.115,.39))*(1-ease(u,.62+.25*seed,1.32))
    for(let i=first;i<last;i++){
     const edge=(i-first)%4
     const inner=edge===0||edge===3
     const lean=(strip&&depth===0?!inner:inner)?1:.19
     const slope=1+(edge<2?-.36:.36)*Math.sin(seed*37)

     const rise=strength*lift*(.11+.35*seed)*lean*slope
     const cut=i-first>=8?.48:i-first>=4?.034:0
     coords.setY(i,ground[i]+rise-cut-.055*(1-lift))
    }
   }
   coords.needsUpdate=true
  }
 }
 return {anchor,update}
}
