import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {getTerrainHeight as height} from './scene/buildTerrain'
import {mulberry32} from './utils/noise'

const pi=Math.PI, V=T.Vector3
const chalk=0xc7c6af,shale=0x819fae,ink=0x455766,rust=0xac8b64
function outline(pts:number[][]){return new T.Shape(pts.map(p=>new T.Vector2(...p)))}
function block(s:T.Shape,b:number,d:number){
 return new T.ExtrudeGeometry(s,{depth:d,bevelSegments:2,curveSegments:9,bevelSize:b,bevelThickness:b})
}
function arc(x:number,y:number,r:number,a:number,b:number,n:number){
 return Array.from({length:n+1},(_,i)=>{
  const t=a+(b-a)*i/n
  return [x+r*Math.cos(t),y+r*Math.sin(t)]
 })
}
function band(x:number,y:number,r:number,w:number,a:number,b:number,n=5){
 return outline([...arc(x,y,r,a,b,n),...arc(x,y,r+w,b,a,n)])
}
export function sculpture(scene:T.Scene,towers:T.Group[],stone:T.MeshStandardMaterial){
 const rand=mulberry32(8267)
 const mat=stone.clone()
 mat.vertexColors=true;mat.color.setScalar(1)
 type Batch={tier:number,category:string,parts:T.BufferGeometry[]}
 const bins=new Map<string,Batch>()
 let matrix=new T.Matrix4(),tier=1,category='arquitetura'
 function place(x:number,y:number,z:number,yaw=0){
  matrix=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z)
 }
 function add(g:T.BufferGeometry,color:number,dx=0,dy=0,dz=0){
  g.translate(dx,dy,dz).applyMatrix4(matrix)
  const p=g.attributes.position,uv=g.attributes.uv
  const c=new T.Color(color),colors=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   uv.setXY(i,x+z*.44,y-z*.73)
   const tint=(g.userData.tones?.[i]??1)*(.92+.11*Math.sin(x*4+y*6+z*2))*(.71+.29*Math.min(1,Math.max(0,y*1.65)))
   colors.set([c.r*tint,c.g*tint,c.b*tint],3*i)
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  if(!g.index)g.setIndex(Array.from({length:p.count},(_,i)=>i))
  const cell=tier===1?12:6
  const id=[tier,category,Math.floor(p.getX(0)/cell),Math.floor(p.getZ(0)/cell)].join(':')
  if(!bins.has(id))bins.set(id,{tier,category,parts:[]})
  bins.get(id)!.parts.push(g)
 }
 // Clave mais larga no topo, aduelas de profundidade irregular.
 for(const side of [-1,1]){
  for(let j=-2;j<=1;j++){
   const z=j*6,base=height(10,z)
   place(side*9.57,base,z,-side*pi/2)
   for(let i=0;i<15;i++){
    const a=pi*i/15,b=a+pi/15
    const width=i===7?.37:.23+.045*rand()
    add(block(band(0,2.45,2.28,width,a+.014,b-.014,3),.013,.055+rand()*.05),i===7?chalk:shale)
   }
   for(const d of [-1,1]){
    const cap=outline([[0,0],[.7,0],[.8,.21],[.73,.33],[0,.31]])
    add(block(cap,.034,.19),chalk,d===1?2.28:-3,2.2,0)
   }
  }
 }
 // A abertura do monólito e o selo repetem o mesmo friso interrompido.
 category='portal'
 place(0,height(0,-7.45)+1.56,-6.68)
 for(let i=0;i<24;i++){
  const a=pi*2*i/24
  if(Math.sin(a)<-.81||Math.abs(Math.cos(a))<.135)continue
  add(block(band(0,0,1.63,.24,a+.013,a+.248),.015,.095),i%3?chalk:rust)
  add(block(band(0,0,1.69,.07,a+.047,a+.198),.008,.018),ink,0,0,.105)
 }
 for(const d of [-1,1]){
  place(0,height(0,-7.45),-6.685)
  const profile=[[.18,3.27],[.31,3.62],[.33,6.98],[.53,7.62],[.32,8.4],[.29,10.19],[.165,10.24]]
  add(block(outline(profile.map(([u,v])=>[d*u,v])),.023,.076),chalk)
  for(let i=0;i<6;i++){
   const a=i*1.0472
   add(block(band(d*2.73,9.15,.266,.133,a+.052,a+.99),.013,.07),chalk)
  }
 }
 category='arquitetura'
 // Molduras com seção facetada acompanhando o fuste deformado.
 for(const pillar of towers){
  const {x,y,z}=pillar.position,h=pillar.userData.h,side=Math.sign(x)
  matrix=pillar.matrixWorld.clone()
  const lean=z>0?side*.26:z< -5?0:side*.074
  function relief(path:number[][],w:number,col:number){
   const pts=path.map(([a,b])=>new V(a+lean*b+.13*Math.sin(b*1.59+side),
    b+.052*Math.sin(4*a+b),.645*(1+.46*Math.exp(-Math.max(0,b)*1.66)+.075*Math.sin(3*a+2*b))))
   add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),Math.max(12,pts.length*2),w,5,false),col)
  }
  if(z<0){
   const cy=h-.68
   for(const d of [-1,1]){
    relief([[.125*d,.33],[.125*d,1.4],[.13*d,2.4],[.13*d,3.3],[.13*d,cy-1.08],[.49*d,cy-.66],[.76*d,cy-.34],[1.37*d,cy-.3],[2.19*d,cy-.29]],.056,chalk)
    relief([[.13*d,cy+1.09],[.28*d,cy+.73],[.8*d,cy+.28],[1.51*d,cy+.26],[2.19*d,cy+.22]],.05,chalk)
    relief(arc(1.56*d,cy,.205,.12,pi*2-.12,15),.044,rust)
   }
   relief(arc(0,cy,.415,-pi*.49,pi*1.49,26),.06,chalk)
  }
  // Nervuras rochosas que transferem o peso para o chão.
  for(let j=0;j<6;j++){
   const a=j*pi/3+.27
   place(x+.61*Math.cos(a),y,z+.61*Math.sin(a),-a)
   const l=.92+rand()*.81,r=.55+rand()*1.32
   const fin=outline([[-.17,-.22],[-.17,r],[.08,r*.84],[.26,r*.42],[l*.55,.26],[l,.08],[l,-.18]])
   add(block(fin,.047,.21),j%2?shale:ink,0,0,-.1)
  }
 }
 category='piso'
 place(0,.125,-1)
 for(let i=0;i<24;i++){
  const a=i*pi/12
  const glyph=outline([[.94,-.027],[1.26,-.027],[1.32,-.116],[1.44,-.09],[1.34,.048],[1,.048]])
  add(block(glyph,.009,.017).rotateZ(a+.118).rotateX(-pi/2),i%3?ink:rust)
  add(block(band(0,0,1.73,.41,a+.017,a+.245),.014,.085).rotateX(-pi/2),i%4?shale:chalk,0,-.125)
 }
 // Fragmentos erodidos com vazios reais, agrupados junto às fundações.
 tier=2;category='arquitetura'
 for(const pillar of towers){
  const {x,z}=pillar.position
  for(let j=0;j<5;j++){
   const a=j*2.4+rand()*.57,r=1.35+rand()*.72
   const u=x+r*Math.cos(a),v=z+r*Math.sin(a)
   if(Math.abs(u)<4.35)continue
   place(u,height(u,v),v,rand()*pi)
   const h=.45+rand()**2*1.17
   const splinter=outline([[-.51,-.17],[-.47,.07],[-.26,h*.39],[-.31,h*.55],[-.13,h*.64],[.06,h],[.16,h*.91],[.16,h*.49],[.33,h*.3],[.47,-.17]])
   for(const [m,n,k] of [[-.12,.29,.09],[.064,.51,.049],[.14,.16,.063]]){
    const hole=new T.Path();hole.absellipse(m,n*h,k,k*h,0,2*pi,true,.2);splinter.holes.push(hole)
   }
   add(block(splinter,.018,.16+rand()*.16),j%2?shale:0x697f86)
  }
 }
 // Grama baixa em feixes de lâminas curvas e lascas inclinadas.
 category='capim'
 for(let j=0;j<155;j++){
  const side=j%2?1:-1
  const x=side*(3.4+rand()*7.8),z=rand()*18-10
  const base=height(x,z)
  place(x,base,z)
  const l=.095+.32*rand()
  for(let k=0;k<11;k++){
   const a=rand()*pi*2,h=l*(.57+rand()*.75)
   const g=new T.PlaneGeometry(.028,h,1,4),p=g.attributes.position
   for(let i=0;i<p.count;i++){
    const t=p.getY(i)/h+.5
    p.setXYZ(i,p.getX(i)*(1.3-t),h*t-.049,.04+h*.73*t*t)
   }
   g.setAttribute("blade",new T.Float32BufferAttribute(Array.from({length:p.count},(_,i)=>g.attributes.uv.getY(i)),1))
   g.rotateY(a);g.computeVertexNormals()
   add(g,k%3?0x969668:0x627962)
  }
 }
 // Bancadas de ardósia: o raio da borda varia por camada.
 // Cavidades cônicas recebem pigmento escuro no interior.
 function basin(width:number,depth:number,h:number,seed:number){
  const rows=[[.028,.14],[.195,.22],[.24,.48],[.285,.86],[.33,1],[.49,.94],[.73,.87],[.93,.69],[1,.15],[1.08,-.58]]
  const pts:number[]=[],indices:number[]=[],uv:number[]=[],tones:number[]=[]
  const steps=33
  for(let k=0;k<rows.length;k++){
   const [r,v]=rows[k]
   for(let i=0;i<steps;i++){
    const a=2*pi*i/steps,w=Math.cos(3*a+seed)*.091+Math.sin(7*a+seed)*.042
    const scale=r*(1+w+.019*Math.sin(k*2+i*6))
    const x=width*(Math.cos(a)*scale-.19*(1-r)),z=depth*Math.sin(a)*scale
    pts.push(x,h*(v+w*.73+.06*Math.cos(4*a+k)),z)
    uv.push(x,z)
    tones.push([.09,.15,.32,.58,1.43,1.09,1,.97,.72,.39][k])
    if(!k)continue
    const u=k*steps+i,b=k*steps+(i+1)%steps
    indices.push(u-steps,b-steps,b,u-steps,b,u)
   }
  }
  for(let i=1;i<steps-1;i++)indices.push(0,i+1,i)
  const g=new T.BufferGeometry()
  g.setIndex(indices)
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.userData.tones=tones
  g.computeVertexNormals()
  return g
 }
 category='margens'
 const fixtures:T.Matrix4[]=[]
 const veins=mulberry32(733)
 for(const tower of towers){
  const {x,z}=tower.position
  for(let j=0;j<9;j++){
   const angle=2*pi*j/9+.35*veins(),r=1.34+veins()*.68
   const u=x+Math.cos(angle)*r,v=z+Math.sin(angle)*r
   const size=.5+veins()*.61
   place(u,height(u,v),v,-angle)
   tier=1
   fixtures.push(matrix.clone().scale(new V(size,size*.71,size*.46)))
   add(basin(size,size*.71,size*.46,j),j%2?shale:0x889294)
   tier=3
   for(let k=0;k<3;k++){
    const w=.13+.14*veins()
    add(basin(w,w*.86,w*.71,j+k),j%2?0x979c92:0x7792a2,size*(.47+.14*k),size*(.33-.057*k),(.21-k*.21)*size)
   }
  }
 }
 // Faixas quebradas em volta do selo, com os quatro canais livres.
 place(0,.12,-1)
 category='piso';tier=1
 for(let i=0;i<4;i++){
  const a=i*pi/2+pi/12
  for(const [r,w] of [[.638,.069],[1.578,.075],[2.065,.055]]){
   add(block(band(0,0,r,w,a+.057,a+pi/2-.057,18),.009,.038).rotateX(-pi/2),r<1?rust:chalk,0,r>2?-.057:-.019)
  }
  for(const sign of [-1,1]){
   const rail=outline([[.38,.041],[1.6,.041],[1.87,.14],[1.79,.188],[1.59,.119],[.42,.119]].map(([u,v])=>[u,v*sign]))
   add(block(rail,.01,.032).rotateZ(a).rotateX(-pi/2),chalk,0,-.003)
  }
 }
 // Filetes e sulcos esculpidos sob os braços da passagem central.
 tier=2;category='portal'
 for(const d of [-1,1]){
  place(0,height(0,-7.45),-6.68)
  for(let k=0;k<2;k++){
   const paths=[
    [[.245,3.4],[.69,3.44],[1.04,3.21],[1.55,2.62],[1.87,1.87],[1.79,.85],[1.5,.22]],
    [[.84,3.97],[.73,4.53],[.85,5.48],[.89,6.26],[1.13,6.81],[1.75,7.36],[2.78,7.49]],
    [[.84,7.86],[1.16,8.26],[1.65,8.68],[2.38,8.81],[3.31,8.83]]
   ]
   for(const path of paths){
    const curve=new T.CatmullRomCurve3(path.map(([x,y])=>new V((x+k*.109)*d,y,.035-k*.022)))
    add(new T.TubeGeometry(curve,36,k?.032:.074,7,false),k?ink:chalk)
   }
  }
  for(let j=0;j<5;j++){
   const y=4.96+j*.32
   const facet=outline([[1.28,y],[1.48,y+.13],[1.57,y+.07],[1.48,y-.066]].map(([u,v])=>[d*u,v]))
   add(block(facet,.017,.063),j%2?chalk:rust)
  }
 }
 // Assimetria de borda e marcas de desgaste no piso junto ao caminho.
 tier=4;category='piso'
 const faults=mulberry32(112)
 for(let i=0;i<52;i++){
  const a=faults()*pi*2,d=2.27+faults()*2.24
  const x=Math.cos(a)*d,z=-1+Math.sin(a)*d
  if(Math.abs(x)<1.15)continue
  place(x,height(x,z),z,a+faults())
  for(let j=0;j<3;j++){
   const w=.083+faults()*.16
   add(basin(w*1.23,w*.87,w*.38,j),j%2?0x74848c:0x839597,j*.16,0,j*.12)
  }
 }
 category='margens'
 // As camadas adicionais refinam os depósitos junto às ruínas.
 // Semente separada mantém os mesmos depósitos entre os níveis.
 const rockRand=mulberry32(533)
 for(let j=0;j<175;j++){
  const a=rockRand()*pi*2
  const t=towers[j%6].position
  const d=1.2+rockRand()*1.75
  const x=t.x+Math.cos(a)*d,z=t.z+Math.sin(a)*d
  if(Math.abs(x)<3.55)continue
  for(let k=0;k<7;k++){
   const u=x+rockRand()*.9,v=z+rockRand()*.8
   place(u,height(u,v),v,rockRand()*pi)
   tier=k===0?2:k<4?3:4
   const w=(k===0?.21:k<4?.095:.06)*(.47+rockRand()*1.15)
   const g=new T.IcosahedronGeometry(w,tier===2?1:tier===3?1:3)
   const p=g.attributes.position
   for(let i=0;i<p.count;i++){
    const a=p.getX(i)/w,b=p.getY(i)/w,c=p.getZ(i)/w
    const wear=.9+.11*Math.sin(a*4+c*3)+.043*Math.cos(11*a-8*b+5*c)
    p.setXYZ(i,w*(a*wear+b*.17),w*b*.58*wear,w*c*wear*.73)
   }
   g.computeVertexNormals()
   add(g,[shale,0x616d6f,0x969688,ink][j%4])
  }
 }
 const leaves=mat.clone();leaves.userData.blade=true;leaves.side=T.DoubleSide
 const batches=Array.from(bins.values(),({tier,category,parts})=>{
  const mesh=new T.Mesh(mergeGeometries(parts),category==='capim'?leaves:mat)
  mesh.geometry.computeBoundingSphere()
  mesh.castShadow=tier<=2&&category!=='capim'
  mesh.receiveShadow=true
  scene.add(mesh)
  return {mesh,tier,category,near:false}
 })
 function update(level:number,focus:T.Vector3,eye:T.Vector3,quality:number,wind=false){
  for(const b of batches){
   const {mesh,tier}=b
   if(tier>level&&!(wind&&b.category==='capim')){mesh.visible=false;continue}
   const s=mesh.geometry.boundingSphere!
   const distance=Math.max(0,s.center.distanceTo(focus)-s.radius)
   const reach=[0,Infinity,13,8,5][tier]*[1,.7,.45][quality]
   const limit=reach+(b.near?.55:0)
   b.near=distance<limit||s.center.distanceTo(eye)-s.radius<5
   mesh.visible=b.near
  }
 }
 // Calibração somente no laboratório. Superfície erodida sobre as 54 bases.
 // Uma única malha indexada por nível evita crescer a memória com as cópias.
 let stress:T.InstancedMesh|undefined
 function pressure(factor:number){
  if(stress){scene.remove(stress);stress.geometry.dispose();stress.dispose();stress=undefined}
  if(!factor)return 0
  const cols=32*factor,rows=9*factor
  const g=new T.PlaneGeometry(1,1,cols,rows)
  const p=g.attributes.position
  const color=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
   const a=2*pi*(p.getX(i)+.5),r=.04+.96*(p.getY(i)+.5)
   const v=.99-.51*r**3-.8*Math.exp(-13*r*r)+.036*Math.sin(a*6+r*9)+.016*Math.cos(a*19+r*39)
   p.setXYZ(i,r*Math.cos(a),v,r*Math.sin(a))
   color.set([.28*v,.37*v,.45*v],i*3)
  }
  g.computeVertexNormals()
  g.setAttribute('color',new T.BufferAttribute(color,3))
  stress=new T.InstancedMesh(g,mat,fixtures.length)
  fixtures.forEach((m,i)=>stress!.setMatrixAt(i,m))
  stress.castShadow=stress.receiveShadow=true
  scene.add(stress)
  return cols*rows*2*fixtures.length
 }
 return {batches,update,pressure}
}
