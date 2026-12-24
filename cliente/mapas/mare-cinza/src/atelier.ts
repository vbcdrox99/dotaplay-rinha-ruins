import {finishA,anchorB} from './direction'
import {bankX,streamWidth} from './geology'
import * as T from 'three'
import {mulberry32} from './utils/noise'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {sin,cos,PI,abs,max}=Math
const smooth=(a:number,b:number,v:number)=>T.MathUtils.smoothstep(v,a,b)
type Point=[number,number]
const rnd=mulberry32(4621)
function slab(points:Point[],depth:number,edge=.028){
 const s=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
 return new T.ExtrudeGeometry(s,{depth,bevelThickness:edge,bevelSize:edge,bevelSegments:1})
}
function collect(){
 const parts:T.BufferGeometry[]=[]
 function add(geo:T.BufferGeometry,color:number,x:number,y:number,z:number,angle=0){
  const g=geo.index?geo.toNonIndexed():geo
  g.rotateY(angle).translate(x,y,z)
  const p=g.attributes.position,c=new T.Color(color),colors=[]
  for(let i=0;i<p.count;i++){
   const a=p.getX(i),b=p.getY(i),d=p.getZ(i),n=g.attributes.normal
   const v=.9+.22*n.getY(i)+.07*sin(a*6+b*3+d)
   colors.push(c.r*v,c.g*v,c.b*v)
   g.attributes.uv.setXY(i,abs(n.getX(i))>.72?d:a,abs(n.getY(i))>.78?d:b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));parts.push(g)
 }
 return {add,build:()=>mergeGeometries(parts)}
}
function arc(r:number,w:number,a:number,b:number,y:number){
 const pts:Point[]=[]
 for(let j=0;j<2;j++)for(let i=0;i<=8;i++){
  const t=a+(b-a)*(j?1-i/8:i/8)
  pts.push([(r+j*w)*cos(t),y+(r+j*w)*sin(t)])
 }
 return slab(pts,.09,.014)
}
export function monuments(towers:T.Group[]){
 const {build,add}=collect()
 // Arquivolta partida em aduelas, com incisão interna e fechos.
 for(let i=0;i<21;i++){
  const a=-.56+i*.201
  if(i===2||i===17)continue
  add(arc(1.87,.19+rnd()*.07,a,a+.18,1.56),i%4?0xb1b1a0:0x737c78,0,0,-6.71)
  if(i%3!==0)add(arc(1.93,.041,a+.022,a+.15,1.56),0x495965,0,0,-6.597)
 }
 for(const s of [-1,1]){
  const pts:Point[]=[[.18,3.9],[.18,10.25],[.37,11.65],[.66,11.32],[.82,11.42],[1.42,10.04],[.7,9.63],[.38,8.07],[.32,4.04]]
  add(slab(pts.map(([x,y])=>[x*s,y]),1.48,.031),0xa7bcb9,0,0,-8.17)
  for(let j=0;j<4;j++){
   const x=.76+.18*j,y=4.24+.68*j
   add(slab([[0,0],[.095,.27],[.06,.5],[-.03,.28]],.05,.009),0xd5c6a3,s*x,y,-6.7)
  }
 }
 for(const t of towers){
  const {x,z,y}=t.position,sign=Math.sign(x)
  for(let i=0;i<5;i++){
   const a=i*1.21+.6,h=.95+rnd()*2.05,w=.29+rnd()*.38
   const toe=slab([[-w,-.34],[-w*.7,.53],[-w*.56,h*.76],[.04,h],[.13,h*.63],[.35,.58],[.78,.24],[1.55,.02],[1.6,-.27]],.24,.04)
   add(toe,i%2?0x90a3a0:0x80969d,x+.7*cos(a),y,z-.7*sin(a),a)
  }
  if(z>3)continue
  // Linhas entalhadas nas travessas, interrompidas pelo desgaste.
  for(let i=0;i<2;i++){
   const h=t.userData.h-.67,d=i?1:-1
   const line=new T.CatmullRomCurve3([.95,1.14,1.38,1.69,1.96,2.2].map((u,k)=>{
    const v=h+[0,.16,.19,.17,-.17,-.1][k]
    return new T.Vector3(d*u+(z< -5?0:sign*.074)*v+.13*sin(v*1.59+sign),v,.72)
   }))
   add(new T.TubeGeometry(line,18,.048,5,false).applyMatrix4(t.matrixWorld),0xc9c3aa,0,0,0)
  }
 }
 return build()
}

// A mesma transformação é aplicada à pedra, aos recortes e aos relevos.
export function sculpt(meshes:T.Mesh[],towers:T.Group[],unique=false){
 const pairs=meshes.map(m=>{
  const g=m.geometry,p=g.attributes.position,u=p.clone(),norm=g.attributes.normal
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=Math.sign(x)
   if(m.userData.gate||g.attributes.gate?.getX(i)||(!g.attributes.gate&&abs(x)<2.7&&z< -6)){
    const f=smooth(3.78,7,y)
    u.setXYZ(i,x*(1+.18*f),y+f*.95,z+f*.08*sin(x*2))
    continue
   }
   const k=(s>0?3:0)+(z< -4?0:z<2?1:2)
   const t=towers[k],h=t.userData.h,b=y-t.position.y,a=x-t.position.x
   const f=smooth(.08,h,b),tip=smooth(h-2.8,h-.3,b)
   const bend=[-.94,.39,-.62,.44,1.1,-.36][k]*f+.16*sin(b*.96+k)*smooth(0,2,b)
   const loss=tip*max(0,[a-.65,-a-1.9,a,-a-.36,a-.82,-a][k])
   const edge=smooth(.3,.95,abs(a))*.09*sin(7*b+z)*cos(4*x-y)
   if(unique){
    const wing=smooth(.56,2.38,abs(a))*tip
    const fracture=wing*(a<0?[.22,1.3,0,.86,.08,0]:[1.03,.11,0,.13,1.22,0])[k]
    const skew=[.11,-.22,.22,-.23,.17,-.28][k]
    const waist=1+sin(f*PI)*[.13,-.13,.08,-.09,.12,-.05][k]
    const crown=tip*[.23,.72,.04,.28,.59,.02][k]*smooth(.18,.94,b-h+.63)
    const offset=a*waist+skew*f+edge-Math.sign(a)*(loss*.47+fracture*.38)
    u.setXYZ(i,t.position.x+offset+bend,b*[.93,1.13,1.11,1.19,.94,.88][k]+t.position.y-loss*.64+tip*a*skew+crown-fracture*.52,z+.29*f*sin(.69*b+k)+.044*sin(4*b+x*3)+tip*a*skew*.31)
    continue
   }
   u.setXYZ(i,x+bend+edge-Math.sign(a)*loss*.54,b*[.92,1.17,1.16,1.24,.97,.86][k]+t.position.y-loss*.76+tip*a*.13*s,z+.23*f*sin(.69*b+k)+.048*sin(4*b+x*3))
  }
  g.setAttribute('position',u);g.deleteAttribute('normal');g.computeVertexNormals()
  const n=g.attributes.normal
  g.computeBoundingSphere();g.boundingSphere!.radius+=3
  return (on:boolean)=>{g.setAttribute('position',on?u:p);g.setAttribute('normal',on?n:norm)}
 })
 return (on:boolean)=>pairs.forEach(f=>f(on))
}
export function pigment(meshes:T.Mesh[]){
 // Estima convexidade e cavidades por vizinhança dos vértices coincidentes.
 const cache=meshes.map(m=>{
  const g=m.geometry,p=g.attributes.position,c=g.attributes.color,n=g.attributes.normal
  if(!c)return ()=>{}
  const paint=c.clone(),key=(i:number)=>Math.round(p.getX(i)*100)*1e8+Math.round(p.getY(i)*100)*1e4+Math.round(p.getZ(i)*100)
  const sums=new Map<number,T.Vector3>()
  for(let i=0;i<p.count;i++){
   const k=key(i),v=sums.get(k)??new T.Vector3()
   v.x+=n.getX(i);v.y+=n.getY(i);v.z+=n.getZ(i);sums.set(k,v)
  }
  const normal=new T.Vector3(),v=new T.Vector3()
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const dir=sums.get(key(i))!.normalize(),next=i%3===2?i-2:i+1
   const curve=dir.dot(v.fromBufferAttribute(p,next).sub(normal.fromBufferAttribute(p,i)).normalize())
   const lip=max(0,-curve),pit=max(0,curve)
   const wash=sin(x*.9+y*1.14+sin(z*3))*.14+cos(z*2-y*.6)*.09
   const rust=smooth(.52,1.8,sin(3*x+z)+cos(.9*y+1.7*z))
   const moss=(1-smooth(.1,1.8,y))*(.4+.35*sin(x*3+z*4))
   const gain=(1.19+wash+.69*lip-.63*pit)*(1-.27*moss)
   paint.setXYZ(i,c.getX(i)*gain*(1+.27*rust-.18*moss)+.12*lip,c.getY(i)*gain*(1-.13*rust)+.09*lip,c.getZ(i)*gain*(1-.42*rust-.44*moss)+.06*lip)
  }
  return (on:boolean)=>g.setAttribute('color',on?paint:c)
 })
 return (on:boolean)=>cache.forEach(f=>f(on))
}

export function scenery(scene:T.Scene,stone:T.MeshStandardMaterial,height:(x:number,z:number)=>number){
 const stoneMat=stone.clone();stoneMat.vertexColors=true;stoneMat.color.setScalar(1)
 const far=collect(),relic=collect(),items:{mesh:T.Mesh,category:string,tier:number}[]=[]
 function place(g:T.BufferGeometry,m:T.Material,tier:number,category:string){
  const mesh=new T.Mesh(g,m);scene.add(mesh);items.push({mesh,tier,category});return mesh
 }
 for(const s of [-1,1]){
  for(let i=0;i<13;i++){
   const x=s*(3.2+4.6*(i%6)),z=-14-rnd()*13+(i>6?12:0),h=6+rnd()*16
   if(i>6&&abs(x)<12)continue
   const g=slab([[-1.4,-2],[-.71,2],[-.62,h-4],[-1.78,h-3.6],[-1.87,h-2.7],[-.61,h-2.91],[-.61,h],[.17,h-.66],[.86,h-.33],[.75,h-2.77],[1.87,h-2.8],[1.53,h-3.5],[.89,h-4],[.61,2],[1.32,-1]],.9,.01)
   far.add(g.rotateZ(s*(rnd()-.54)*.34),0x708590,x,-1,z,s*rnd())
  }
  for(let i=0;i<12;i++){
   const x=s*(1.8+i*2.5),z=-12-rnd()*5
   far.add(new T.IcosahedronGeometry(1,0).scale(3,1+rnd()*3,3),0x61737a,x,-1,z)
   if(i<6&&i!==2)far.add(slab([[-.95,-.42],[-.68,.31],[-.41,.35],[-.25,.91],[-.28,1.22],[.1,1.25+rnd()*1.24],[.26,.68],[.41,.45],[.79,.29],[1.1,-.31]],.76).rotateZ(s*(rnd()-.5)),0x47606c,s*(5+i*1.9),height(s*(5+i*1.9),10)-.12,10+rnd()*1.52)
  }
  for(let i=0;i<6;i++){
   const x=s*(5.8+i*.15),z=-10-i*.68
   relic.add(new T.BoxGeometry(4.2-rnd(),.39,.86).rotateZ(.032*s),0x89938c,x,.12+i*.25,z,s*.14)
  }
  for(let i=0;i<4;i++){
   const x=s*9.98,z=9-6*i
   relic.add(arc(1.1,.36,.03,2+rnd(),0).rotateX(-.94),0xa4a18e,x,height(x,z)-.12,z,s*1.36)
   for(let j=0;j<7;j++){
    const path=Array.from({length:8},(_,k)=>{
     const u=x+s*(.047*j-.21*k+.13*sin(k+j)),v=z+(j-3)*k*.16
     return new T.Vector3(u,height(u,v)+.033+(k===0?1.31:k===1?.49:0),v)
    })
    relic.add(new T.TubeGeometry(new T.CatmullRomCurve3(path),13,.03+.046*rnd(),5),0x66553c,0,0,0)
   }
  }
  // Restos dos guardiões do limiar, tombados junto às escadarias.
  const guardian=new T.Matrix4().makeRotationZ(s*.93).setPosition(5.25*s,height(5.25*s,-5.77)+.36,-5.77)
  const fragment=(g:T.BufferGeometry,c:number,x:number,y:number,z:number)=>relic.add(g.translate(x,y,z).applyMatrix4(guardian),c,0,0,0)
  fragment(slab([[-.48,-.35],[-.62,.35],[-.27,1.05],[0,1.23],[.27,1.05],[.6,.4],[.48,-.29],[.23,-.1],[.04,-.36]],.72),0x899893,0,0,-.38)
  fragment(new T.IcosahedronGeometry(.44,1).scale(.8,1.24,1),0xabb7ad,0,.48,.07)
  for(const d of [-1,1]){
   fragment(slab([[-.12,.02],[.12,-.01],[.07,.06]],.055,.012),0x28343b,d*.15,.55,.423)
   fragment(slab([[0,-.3],[.13,.25],[.03,.51],[-.07,.16]],.1,.018),0xb9ae8c,d*.36,.65,.27)
  }
  fragment(slab([[-.074,0],[.05,-.05],[.04,.32]],.13,.01),0xc5b59b,0,.31,.4)
  for(let i=0;i<76;i++){
   const x=s*(3.65+rnd()*5.7),z=rnd()*16-9
   if(abs(z+1)<1.7&&abs(x)<6)continue
   for(let j=0;j<8;j++){
    const h=.11+rnd()**2*.49,w=.026+rnd()*.044
    const leaf=new T.PlaneGeometry(2*w,h,1,2).translate(0,h/2,0)
    const a=leaf.attributes.position
    a.setXYZ(0,0,h,h*.68);a.setXYZ(1,0,h,h*.68);a.setZ(2,h*.23);a.setZ(3,h*.23)
    leaf.computeVertexNormals()
    relic.add(leaf.rotateX(.12+rnd()),j%3?0x667238:0xba974c,x+rnd()*.19,height(x,z)-.032,z+rnd()*.2,j*2.4)
   }
  }
 }
 // Três escalas de leitura. O vão central permanece livre.
 const skyline=collect(),foot=collect(),sample=mulberry32(8123)
 for(const side of [-1,1]){
  // Arcadas escalonadas, com uma ruptura antes da última ponte.
  for(let i=0;i<5;i++){
   const x=side*(4.6+4.9*i),z=-16.7-(side>0?3.8:0)-i*.54
   const top=(side>0?6.7:4.8)+i*.38
   const broken=i===(side>0?2:3)
   const h=broken?top*.46:top
   skyline.add(slab([[-1,-2],[-.86,.54],[-.55,1.18],[-.42,h-.65],[-.8,h-.34],[-.76,h],[.61,h-.08],[.84,h-.38],[.48,h-.74],[.63,.74],[1.22,-2]],1.05,.06),0x697d81,x,0,z)
   if(i===4||broken)continue
   const stop=i===(side>0?1:2)?1.93:0
   const pts:Point[]=[]
   for(let j=0;j<=14;j++){
    const a=PI-(PI-stop)*j/14
    pts.push([2.45+2.52*cos(a),2.44*sin(a)])
   }
   pts.push([pts[14][0]+.14,2.78],[-.2,2.96])
   skyline.add(slab(pts,1,.05).rotateZ(.07).rotateY(side<0?PI:0).translate(0,0,side<0?1:0),0x819097,x,top-.19,z,side*.11)
   skyline.add(new T.BoxGeometry(stop?2.03:5.07,.23,1.27).rotateZ(side*.07),0x9aa396,x+side*(stop?.78:2.42),top+2.91,z+.22)
  }
  for(let i=0;i<25;i++){
   const x=side*(7+sample()*25),z=-29+sample()*38
   const r=1.6+sample()*3.4,h=(2+sample()*5)*(Math.abs(x)>15?1:.49)
   if(Math.abs(x)<13&&z> -14)continue
   skyline.add(new T.IcosahedronGeometry(1,0).scale(r,h*.68,r*1.56).rotateZ(side*.4),0x536879,x,-1,z,sample())
  }
  for(const [u,z,h,w] of [[3.8,-29,16,.84],[12,-25,21,1.45],[18,-9,13,1.07],[23,2,9,.74],[15,6,6,.64]]){
   const H=h*(side>0?.8:1.07)
   const shape:Point[]=[[-1.6,-3],[-.58,3],[-.83,H*.52],[-.48,H*.58],[-.7,H-3],[-1.9,H-2.62],[-2,H-1.85],[-.63,H-2],[-.56,H],[.27,H-.82],[.77,H-.46],[.55,H-4],[.99,H-4.3],[.63,1],[1.6,-2]]
   for(let j=0;j<8;j++){
    const shift=sin(j*11+u),b=cos(j*4+z),size=.62+abs(shift)
    skyline.add(slab([[-1.22,-2],[-.61,.8],[-.39,1.08],[-.27,2.31],[.07,2.63],[.52,.79],[1.02,.16],[1.29,-2]],1.28,.05).scale(size,size*(.62+.39*b),1).rotateZ(-shift*.52),0x45596a,side*u+shift*2.05,-.28,z+1.6*b,j*2.3)
   }
   const shaft=new T.Shape(shape.map(([x,y])=>new T.Vector2(x,y)))
   for(let i=0;i<3;i++){
    const bore=new T.Path()
    bore.absellipse(.17*sin(i*5+u),H*(.26+i*.094),.13+.06*i,.19+.09*i,0,2*PI,true,.33)
    shaft.holes.push(bore)
   }
   const shaftMesh=new T.ExtrudeGeometry(shaft,{depth:1.5,bevelSize:.04,bevelThickness:.05,bevelSegments:1,curveSegments:5})
   // Altera a malha depois da triangulação para manter a topologia.
   const pos=shaftMesh.attributes.position
   for(let j=0;j<pos.count;j++){
    const x=pos.getX(j),y=pos.getY(j),d=pos.getZ(j),t=y/H
    let a=x,b=y
    for(let k=0;k<3;k++){
     const cx=.17*sin(k*5+u),cy=H*(.26+k*.094),p=u*2.4+side+k*4
     if(abs(x-cx)<.38&&abs(y-cy)<.49){
      a=cx+.19*sin(p)+(x-cx)*(.73+.24*sin(p*4))
      b=cy+.023*H*cos(p)+(y-cy)*(.74+.24*cos(p*.7))
     }
    }
    pos.setXYZ(j,a+.45*sin(t*5+u)*side+.11*sin(y*1.82+u),b+.27*x*cos(u+t*4),d+.19*cos(t*6+u))
   }
   shaftMesh.computeVertexNormals()
   skyline.add(shaftMesh.scale(w,1,1).rotateZ((sample()-.5)*.35),0x516471,side*u,0,z,side*sample())
  }
  // Estilhaços dispersos na direção da fratura, com gradação até o piso.
  for(const [u,z] of [[5.55,-8.4],[6.97,-1.1],[5.95,5.55],[2.03,-6.8],[9.6,3.7]]){
   for(let j=0;j<4;j++){
    const a=sample()*PI*2,reach=1.3+sample()*.87
    for(let k=0;k<17;k++){
     const d=reach*(.47+k/18),x=side*(u+cos(a)*d)+(sample()-.5)*.58,v=z+sin(a)*d+(sample()-.5)*.69
     if(abs(x)<1.9||abs(x-bankX(v))<streamWidth(v)+.08)continue
     const r=(.11+.36*sample())*(1-k/19),y=height(x,v)
     const g=new T.IcosahedronGeometry(1,0).scale(r*1.44,r*(.27+sample()*.56),r*.83)
     foot.add(g.rotateZ((sample()-.5)*.51),[0x53616a,0x7d8078,0x465460,0x686c68][k%4],x,y-.024,v,-side*a)
     if(k%5===2){
      for(let b=0;b<5;b++){
       const blade=slab([[-.024,0],[.02,0],[.1,.12],[.14,.18+sample()*.27],[.035,.12]],.008,.002)
       foot.add(blade,b%2?0x987841:0x706846,x+.13,y-.035,v,b*2.4)
      }
     }
    }
   }
  }
 }
 // Cristas sobrepostas interrompem a linha onde a malha do solo termina.
 for(let j=0;j<2;j++)for(let i=-7;i<=7;i++){
  const x=i*4.5+j*1.7,z=-27-j*5+sin(i*2.2)
  const h=1.5+.84*j+.7*cos(i*2.6+j)+.092*abs(x)
  skyline.add(new T.IcosahedronGeometry(1,1).scale(5,h*(1.43+.48*sin(i*3.4+j)),3).rotateZ(.17*sin(i*5)),0x637886,x,-.74,z,i*1.46)
 }
 const backdrop=place(skyline.build(),stoneMat,10,'abismo')
 const fragments=place(foot.build(),stoneMat,10,'vestígios')
 fragments.receiveShadow=true
 const distant=place(far.build(),stoneMat,7,'abismo')
 const ruins=place(relic.build(),stoneMat,8,'vestígios')
 ruins.receiveShadow=true;ruins.castShadow=true
 const halo=document.createElement('canvas');halo.width=halo.height=128
 const ctx=halo.getContext('2d')!,fade=ctx.createRadialGradient(64,64,1,64,64,64)
 fade.addColorStop(0,'#fff');fade.addColorStop(.29,'#ffffff86');fade.addColorStop(1,'#ffffff00')
 ctx.fillStyle=fade;ctx.fillRect(0,0,128,128)
 const glow=new T.MeshBasicMaterial({map:new T.CanvasTexture(halo),color:0x41e6fb,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const contact=place(new T.PlaneGeometry(1.65,1.05).rotateX(-PI/2),new T.MeshBasicMaterial({map:glow.map,color:0x050f18,transparent:true,opacity:.74,depthWrite:false}),10,'luz')
 const bloom=place(new T.PlaneGeometry(5.6,5.6).rotateX(-PI/2),glow,10,'luz')
 bloom.position.set(0,.19,-1)
 const tick={value:0},phase={value:0}
 const water=new T.ShaderMaterial({uniforms:{tick,phase:{value:0}},transparent:true,depthWrite:false,
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 p;uniform float tick,phase;
 void main(){
 float a=sin(p.x*7.+p.z*16.+sin(p.x*6.)+tick)+.5*sin(37.*p.z-tick);
 float f=pow(1.-abs(normalize(cameraPosition-p).y),2.);
 vec3 tint=mix(vec3(.08,.19,.21),vec3(.58,.74,.74),clamp(f+.09*a,0.,1.));
 gl_FragColor=vec4(tint*phase+smoothstep(1.38,1.51,a)*.15*phase,.43);
 #include <colorspace_fragment>
 }`})
 const pools=collect()
 for(const [x,z,w] of [[3.7,-3.2,1.18],[5.4,2.2,.7]]){
  const g=new T.CircleGeometry(w,36,0,PI*2).rotateX(-PI/2),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const u=x+p.getX(i)*(1+.15*sin(i*1.9)),v=z+p.getZ(i)*.58+.22*p.getX(i)
   p.setXYZ(i,u,height(u,v)+.021,v)
  }
  pools.add(g,0xffffff,0,0,0)
 }
 place(pools.build(),water,8,'água')
 const drifts=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),stone,42)
 const dummy=new T.Object3D()
 drifts.frustumCulled=false;scene.add(drifts)
 const flock=new T.BufferGeometry(),wing=new T.BufferAttribute(new Float32Array(24*6*3),3)
 flock.setAttribute('position',wing)
 const birds=place(flock,new T.MeshBasicMaterial({color:0x38454b,side:T.DoubleSide}),9,'aves')
 birds.frustumCulled=false
 const beamMat=new T.ShaderMaterial({uniforms:{tick,phase},side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 v;uniform float tick,phase;
 void main(){
 float u=v.x+.018*sin(v.y*3.+tick*.13);
 float light=pow(max(0.,sin(3.14159*v.y)),.65)*pow(max(0.,sin(3.14159*u)),3.);
 light*=.64+.2*sin(u*20.+tick*.16)+.13*sin(u*49.);
 gl_FragColor=vec4(mix(vec3(.36,.66,1.),vec3(1.,.84,.55),phase),light*.145);
 }`})
 const rays=[-7,-1.8,5].map((x,i)=>{
  const m=place(new T.PlaneGeometry(3.4+i,17),beamMat,6,'luz')
  m.position.set(x,5,-3-i);m.rotation.z=-.74;return m
 })
 let live=false
 return {items,stage(r:number,night:boolean,sunset:boolean,q:number,clay:boolean){
  for(const b of items)b.mesh.visible=r>=b.tier
  for(const m of rays)m.visible=r>=6&&!clay&&q<2
  distant.visible=r>=7&&r<10;backdrop.visible=r>=10
  contact.visible=r>=10&&!clay
  bloom.visible=r>=10&&!clay
  live=r>=9;drifts.visible=live;birds.visible=live&&!night
  phase.value=night?.21:sunset?1:.76
  water.uniforms.phase.value=phase.value*(r===11&&!clay?.72:1)
  drifts.count=[42,26,12][q]
  tick.value=0
 },update(t:number,strength:number,hero:T.Vector3){
  contact.position.copy(hero);contact.position.y+=.04
  glow.opacity=strength*(.32+.08*sin(t*1.76)+finishA.value*.105)
  bloom.scale.setScalar(1+finishA.value*.12)
  if(!live)return
  tick.value=t
  for(let i=0;i<drifts.count;i++){
   const a=i*2.4+t*(.07+.012*(i%5)),r=1.98+.46*sin(i)
   dummy.position.set(cos(a)*r,1.9+r*sin(a)+.17*sin(i+t),-6.33+.58*cos(i*7+t*.45))
   dummy.rotation.set(a,t*.35+i,a*3);dummy.scale.setScalar(.025+.076*(.5+.5*sin(i*47)))
   if(anchorB.value&&i<9){
    const phi=i*2.399+t*(.21+.019*(i%4)),radius=1.19+.125*sin(3*i)
    dummy.position.set(radius*cos(phi),1.58+radius*sin(phi)*.92,-6.19+.19*cos(phi+.32))
    const size=.044+.059*(.5+.5*sin(i*49))
    dummy.scale.set(size*.73,size*1.43,size*.84);dummy.rotation.z=phi+.29
   }
   dummy.updateMatrix();drifts.setMatrixAt(i,dummy.matrix)
  }
  drifts.instanceMatrix.needsUpdate=true
  for(let i=0;i<24;i++){
   const x=13*sin(t*.067+i*.045)+sin(i*31)*3,y=4.2+1.7*cos(i*23)+sin(t*.5+i),z=-14-i%5
   for(let j=0;j<6;j++)wing.setXYZ(i*6+j,x+(j%3===0?(j<3?-.16:.16):0),y+(j%3===0?.09*sin(7*t+i):j%3===1?.041:0),z)
  }
  wing.needsUpdate=true
 }}
}

