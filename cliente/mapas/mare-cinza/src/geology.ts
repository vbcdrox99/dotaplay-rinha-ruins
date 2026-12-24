import * as T from 'three'
import {original} from './scene/buildTerrain'
import {mulberry32} from './utils/noise'

const {sin,cos,abs,min,max,hypot}=Math
const smooth=(a:number,b:number,x:number)=>T.MathUtils.smoothstep(x,a,b)
const rock=new T.Color(),loam=new T.Color(0x9a7954)
const sources=[[-5.55,-8.4],[5.55,-8.4],[-6.97,-1.1],[6.97,-1.1],[-5.95,5.55],[5.95,5.55],[-2.03,-7.45],[2.03,-7.45]]

export const bankX=(z:number)=>-3.8+.84*Math.exp(-((z-5.9)**2)/3)+.53*sin(z*.84)+.21*cos(z*1.38)-.26*max(0,-z-4)
export const streamWidth=(z:number)=>.55+.12*cos(z*2)+.59*Math.exp(-((z-3)**2)/2.5)+.2*sin(z*.64)
export const waterHeight=(z:number)=>-.046-.008*z
// As falhas seguem duas direções dominantes. A deformação em XZ quebra o paralelismo.
function lithology(x:number,z:number){
 const u=x+.42*sin(1.23*z+.35*x)+.13*cos(3.33*z+x)+.036*sin(13*x+7*z)
 const v=z+.39*cos(.84*x-.43*z)+.094*sin(3.67*x-z)+.037*cos(9*x+15*z)
 const a=sin(.77*v+.246*u+.36*cos(.8*u)+.6)
 const b=sin(.617*u-.297*v+.25*sin(v))
 const breakA=smooth(-.85,.25,sin(.66*u+.43*v))
 const breakB=smooth(-.45,.73,cos(.95*v-.39*u))
 const crevice=max((1-smooth(.005,.11,abs(a)))*breakA,(1-smooth(.004,.065,abs(b)))*breakB)
 const bank=smooth(.45,1.46,cos(u*.73+v*.51)+.68*sin(v*1.64-u*.36))
 const shelf=.047*Math.tanh(16*a)*breakA+.04*Math.tanh(12*b)*breakB
 const grain=.4*sin(.7*u+.84*v)+.28*cos(2.17*u-v)+.17*sin(3*v+2*u)
 const fade=smooth(1.68,2.46,hypot(x,z+1))*(1-smooth(9,15,hypot(x,z)))
 // Mantém as fundações assentadas nas mesmas cotas do P10.
 let weight=1
 for(const [cx,cz] of sources)weight=min(weight,smooth(.95,2.44,hypot(x-cx,z-cz)))
 let y=original(x,z)+fade*weight*(shelf+grain*.062-.052*crevice-.037*bank)
 const d=abs(x-bankX(z))/streamWidth(z)
 const reach=smooth(-8,-6,z)*(1-smooth(8.3,10.7,z))
 const channel=waterHeight(z)-.105+.105*d*d
 y+=(channel-y)*reach*(1-smooth(1.02,1.64,d))
 return {y,grain,bank,crevice,lip:(1-smooth(.04,.21,abs(a)))*breakA}
}
export function bedrock(){
 const inner=84,outer=12,half=inner+outer,n=half*2,stride=n+1
 const axis=(i:number)=>Math.sign(i)*(min(abs(i),inner)/7+max(0,abs(i)-inner)*2)
 const g=new T.PlaneGeometry(72,72,n,n).rotateX(-Math.PI/2)
 const {position:p,uv}=g.attributes
 const basic=new Float32Array(p.count*3),weathered=new Float32Array(p.count*3)
 
 for(let i=0;i<p.count;i++){
  const x=axis(i%stride-half),z=axis(Math.floor(i/stride)-half)
  const {y,grain,bank,crevice,lip}=lithology(x,z)
  p.setXYZ(i,x,y,z)
  const shift=.17*sin(.45*z+.7*x)+.18*cos(.76*x)
  uv.setXY(i,x*.92-z*.37+shift,z*.92+x*.37+.28*cos(.67*z))
  
  rock.setHex(0xb5c5cd).lerp(loam,bank*.56)
  rock.multiplyScalar((.87+grain*.24+.27*lip)*(1-.63*crevice))
  if(z>-7&&z<9)rock.lerp(new T.Color(0x425552),.65*(1-smooth(.9,1.68,abs(x-bankX(z))/streamWidth(z))))
  rock.toArray(basic,3*i)
  let occlusion=0
  for(const [a,b] of sources){
   const d=hypot((x-a)*.8,z-b)
   occlusion=max(occlusion,1-smooth(.61,2.7+grain*.44,d))
  }
  const rim=abs(abs(x)-10)+abs(z-3-6*Math.round((z-3)/6))
  occlusion=max(occlusion,.91*(1-smooth(.33,2.38,rim)),.7*(1-smooth(1.58,2.22,hypot(x,z+1))))
  rock.lerp(loam,occlusion*.52).multiplyScalar(1-occlusion*.71).toArray(weathered,3*i)
 }
 g.setAttribute('color',new T.BufferAttribute(basic,3))
 
 g.computeVertexNormals()
 // Interpolação nos mesmos triângulos que o Three.js usa em PlaneGeometry.
 function sample(x:number,z:number){
  if(abs(x)>12||abs(z)>12)return original(x,z)
  const a=x*7+half,b=z*7+half,i=Math.floor(a),j=Math.floor(b)
  const off=i+stride*j,u=a-i,v=b-j
  return u+v<=1?p.getY(off)*(1-u-v)+p.getY(off+1)*u+p.getY(off+stride)*v:
   p.getY(off+1)*(1-v)+p.getY(off+stride)*(1-u)+p.getY(off+stride+1)*(u+v-1)
 }
 const integrated=new T.BufferAttribute(weathered,3),plain=g.getAttribute('color')
 return {g,sample,tint:(wear:boolean)=>g.setAttribute('color',wear?integrated:plain)}
}

// Máscara em metros, gerada uma vez. As rachaduras nascem nas fundações.
export function fractures(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=2048
 const ctx=canvas.getContext('2d')!
 const rand=mulberry32(266)
 ctx.fillStyle='#ffffff';ctx.fillRect(0,0,2048,2048)
 ctx.translate(1024,1024);ctx.scale(64,64)
 function branch(x:number,z:number,a:number,len:number,w:number,depth:number){
  const path=new Path2D();path.moveTo(x,z)
  const steps=Math.ceil(len*8)
  for(let i=0;i<steps;i++){
   const dir=a+(rand()-.5)*1.17
   x+=Math.cos(dir)*len/steps
   z+=Math.sin(dir)*len/steps
   path.lineTo(x,z)
   if(depth&&i===Math.floor(steps*.48))branch(x,z,dir+(rand()>.5?.9:-.9),len*.5,w*.53,depth-1)
  }
  for(const [size,alpha] of [[5,.14],[2,.32],[1,.78]]){
   ctx.strokeStyle='rgba(31,39,44,'+alpha+')';ctx.lineWidth=w*size;ctx.stroke(path)
  }
 }
 for(const [x,z] of sources){
  for(let i=0;i<7;i++)branch(x,z,i*.898+rand()*.64,1.52+rand()*2.75,.024+rand()*.039,2)
  for(let i=0;i<120;i++){
   const a=rand()*6.28,d=1+rand()**2*1.65
   const u=x+Math.cos(a)*d,v=z+Math.sin(a)*d
   ctx.fillStyle='rgba(67,54,38,'+(.1+.43*rand())+')'
   ctx.beginPath();ctx.ellipse(u,v,.022+rand()**3*.135,.009+rand()*.031,a,0,Math.PI*2);ctx.fill()
  }
 }
 const tex=new T.CanvasTexture(canvas)
 tex.anisotropy=4
 return tex
}

// Envelhecimento da cantaria calculado por vértice fora do loop.
export function groundContact(groups:T.Group[]){
 const changes:{g:T.BufferGeometry,original:T.BufferAttribute|T.InterleavedBufferAttribute,worn:T.BufferAttribute}[]=[]
 for(const group of groups)group.traverse(obj=>{
  if(!(obj instanceof T.Mesh))return
  const g=obj.geometry,p=g.attributes.position,c=g.attributes.color
  if(!c)return
  const colors=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const h=y-original(x,z)
   const mask=1-smooth(-.08,.65+.27*cos(4*x+z)+.13*sin(8*z),h)
   const dirt=mask*(.8+.16*cos(z*7.3+x*3.6))
   const rim=max(0,g.attributes.normal.getY(i))*.15
   colors.set([c.getX(i)*(1-.32*dirt+rim),c.getY(i)*(1-.42*dirt+rim),c.getZ(i)*(1-.58*dirt+rim)],i*3)
  }
  changes.push({g,original:c,worn:new T.BufferAttribute(colors,3)})
 })
 return (wear:boolean)=>changes.forEach(({g,original,worn})=>g.setAttribute('color',wear?worn:original))
}



// Fragmentos laminados, com o bordo de baixo enterrado na superfície local.
export function ledges(sample:(x:number,z:number)=>number){
 const rand=mulberry32(2658),pos:number[]=[],uv:number[]=[],rgb:number[]=[]
 function plate(x:number,z:number,w:number,d:number,h:number,a:number){
  const n=7+Math.floor(rand()*5),t=rand()*.28+.68
  const ring=Array.from({length:n},(_,i)=>{
   const b=(i+rand()*.38)*Math.PI*2/n,r=.77+.35*rand()
   const u=Math.cos(b)*r*w,v=Math.sin(b)*r*d
   const dx=u*cos(a)-v*sin(a),dz=u*sin(a)+v*cos(a)
   return [dx,dz,h*(.74+rand()*.29+v/d*.31)]
  })
  function vert(i:number,j:number){
   const [dx,dz,y]=i<0?[0,0,h]:ring[i%n]
   const scale=[1.08,1,.92][j],u=x+dx*scale,v=z+dz*scale
   const k=[.22,.59,1.1][j]*t
   pos.push(u,sample(u,v)+(j===0?-.14:j===1?y*.66:y),v)
   uv.push(.92*u-.37*v,.92*v+.37*u)
   rgb.push(.59*k,.67*k,.69*k)
  }
  for(let i=0;i<n;i++){
   vert(-1,2);vert(i+1,2);vert(i,2)
   for(let j=0;j<2;j++){
    vert(i,j);vert(i,j+1);vert(i+1,j)
    vert(i+1,j);vert(i,j+1);vert(i+1,j+1)
   }
  }
 }
 for(const [x,z] of sources){
  for(let i=0;i<25;i++){
   const a=rand()*6.28,r=.8+rand()*1.7,w=i<5?.38+rand()*.79:.04+.24*rand()**2
   const u=x+r*cos(a),v=z+r*sin(a)
   if(abs(u)<2.9)continue
   plate(u,v,w,w*(.39+.41*rand()),.025+w*.139,rand()*.75-.72)
  }
 }
 for(const sign of [-1,1])for(let i=0;i<13;i++){
  const w=.18+rand()**2*1.12
  plate(sign*(3+rand()*3),7.1+rand()*2,w,w*.54,.04+w*.13,rand()*.5-.5)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.computeVertexNormals()
 return g
}
