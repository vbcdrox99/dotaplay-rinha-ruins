import * as T from 'three'
import {mulberry32} from './utils/noise'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Um ramo pintado por cartão. As incisões ficam dentro da silhueta de cada folha.
function sprig(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const ctx=canvas.getContext('2d')!, random=mulberry32(190)
 for(let i=0;i<32;i++){
  const a=i*2.4, r=Math.sqrt(random()), x=125+86*r*Math.cos(a),y=129+80*r*Math.sin(a)
  ctx.save();ctx.translate(x,y);ctx.rotate(.55*Math.cos(a)+.42+random()*.6)
  ctx.scale(.53+random()*.59,.57+random()*.64)
  const k=Math.floor(145+90*random())
  ctx.fillStyle='rgb('+k+','+k+','+k+')'
  ctx.beginPath();ctx.moveTo(-7,40);ctx.quadraticCurveTo(-33,-4,6,-51)
  ctx.lineTo(11,-16);ctx.lineTo(15,-21);ctx.quadraticCurveTo(22,14,-7,40);ctx.fill()
  ctx.fillStyle='rgba(255,252,207,.55)'
  ctx.beginPath();ctx.moveTo(-7,32);ctx.quadraticCurveTo(-20,-9,5,-47);ctx.lineTo(-5,-8);ctx.fill()
  ctx.restore()
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex
}

export function grove(group:T.Group,height:(x:number,z:number)=>number,wind:{value:number},time:{value:number},light:{value:number}){
 const x=-5.55,z=-4.45,y=height(x,z),rand=mulberry32(4356),{sin,cos,PI}=Math
 const wood:T.BufferGeometry[]=[],cards:T.BufferGeometry[]=[]
 function limb(path:number[][],radius:number,tip:number){
  const curve=new T.CatmullRomCurve3(path.map(([a,b,c])=>new T.Vector3(x+a,y+b,z+c)))
  const sides=radius>.3?64:10,steps=radius>.3?60:10
  const g=new T.TubeGeometry(curve,steps,radius,sides),p=g.attributes.position,colors=[]
  for(let j=0;j<=steps;j++){
   const t=j/steps,center=curve.getPointAt(t)
   for(let k=0;k<=sides;k++){
    const i=j*(sides+1)+k,a=k*2*PI/sides,angle=a+.31*sin(t*4)+.074*sin(t*13+a)
    const ridge=.64*sin(5*angle)+.31*cos(9*angle+2*t)+.21*sin(13*angle)
    // Sulcos interrompidos com lábio assimétrico, seguindo a torção da fibra.
    const phase=angle*8+1.45*sin(3*a+9*t)+.46*sin(31*t+2*a)
    const cut=radius>.3?Math.pow(Math.max(0,cos(phase)),5)*(.56+.44*sin(21*t+3*a)):0
    const scale=(1+.24*ridge-.25*cut+.055*sin(t*25+3*a))*(1-(1-tip/radius)*t)
    const pos=new T.Vector3().fromBufferAttribute(p,i).sub(center).multiplyScalar(scale).add(center)
    p.setXYZ(i,pos.x,pos.y,pos.z)
    const c=new T.Color(0x302633).lerp(new T.Color(0x725143),.46+.41*ridge)
    if(ridge>.56)c.lerp(new T.Color(0xad875d),.47)
    if(pos.y<y+.55+.33*sin(a*3))c.lerp(new T.Color(0x455234),.63)
    c.multiplyScalar(1-.86*cut);colors.push(c.r,c.g,c.b)
   }
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();wood.push(g)
 }
 limb([[0,-.35,0],[.24,.68,.04],[-.12,1.69,.1],[-.57,2.5,0],[-.4,3.44,-.16],[.12,4.12,0],[-.08,5,0]],.61,.058)
 for(let i=0;i<9;i++){
  const a=i*2.4,u=cos(a),v=sin(a),r=1.15+rand()*.88
  limb([[.14,.66+rand()*.58,0],[.19+u*.4,.41,v*.4],[u*.87,.14,v*.9],[u*r,height(x+r*u,z+r*v)-y-.13,v*r]],.22+rand()*.09,.04)
 }
 // Nós com anéis irregulares e centro recuado na face visível.
 for(const [cx,cy,cz,r,lean] of [[.16,1.18,.52,.19,.28],[-.48,2.34,.33,.12,-.21]]){
  const g=new T.PlaneGeometry(1,1,24,5),p=g.attributes.position,colors=[]
  const palette=[0x191620,0x38252a,0x573834,0x865939,0x58392f,0x42302a]
  for(let j=0;j<=5;j++)for(let i=0;i<=24;i++){
   const a=i*PI/12,rad=[.01,.32,.47,.68,.95,1.44][j]*(1+.11*sin(3*a)+.05*cos(7*a))
   const b=sin(a)*rad*1.46
   p.setXYZ(j*25+i,x+cx+r*(cos(a)*rad+b*lean),y+cy+b*r,z+cz+r*([-.31,0,.23,.35,.08,-.98][j]-.26*cos(a)*rad))
   const c=new T.Color(palette[j]).multiplyScalar(.78+.35*sin(a));colors.push(c.r,c.g,c.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();wood.push(g)
 }
 const crowns=[
  [1.98,2.66,.16,.81,.43],[1.14,3.06,.49,.86,.46],[-1.67,2.88,.58,.94,.51],
  [-1.1,3.62,-.75,1.21,.68],[.82,3.82,-.57,1.26,.76],[1.6,4.18,-.52,.75,.41],
  [-.69,3.94,.95,.82,.51],[-1.47,4.55,.04,1.04,.58],[.51,4.72,.28,1.08,.63],
  [-.16,5.23,-.18,1.03,.62],[-.89,5.24,-.1,.65,.41]]
 for(const [u,h,v,w,b] of crowns){
  const base=h<3.5?[-.1,1.48,.08]:h<4.65?[-.48,2.62,0]:[-.32,3.65,-.1]
  const joint=[u*.58,h-.68,v*.6]
  limb([base,[base[0]*.73+u*.28,h-.93,v*.45],joint,[u*.91,h-.51,v*.95],[u,h,v]],h<3.5?.235:.16,.028)
  for(const s of [-1,1])limb([joint,[u*.74,h-.4,v+s*.28],[u+s*w*.53,h,v+s*.33]],.081,.017)
  for(let i=0;i<76;i++){
   const a=i*2.4,d=rand()*2-1,r=Math.sqrt(1-d*d)*(.68+.38*rand()),dx=r*cos(a),dz=r*sin(a)
   const l=.35+rand()*.57
   const g=new T.PlaneGeometry(l,l*.83).rotateZ(rand()*2.8-1.4).rotateX(-d*1.1).rotateY(PI/2-a+rand()-.5)
   g.translate(x+u+w*dx,y+h+b*d+dx*.12,z+v+dz*w*.81)
   const k=.4+.26*d+.16*dx+.25*rand()+.08*(h-4)
   const c=new T.Color(0x112534).lerp(new T.Color(0x357060),Math.min(1,Math.max(0,k*1.9)))
   if(k>.44)c.lerp(new T.Color(0xa9ae53),Math.min(1,(k-.44)*2))
   if(k>.84)c.lerp(new T.Color(0xffce68),.64)
   const colors=[]
   for(let j=0;j<4;j++){
    const f=.85+(g.attributes.position.getY(j)-y-h-b*d)*.85
    colors.push(c.r*f,c.g*f,c.b*f)
   }
   g.setAttribute('color',new T.Float32BufferAttribute(colors,3));cards.push(g)
  }
 }
 // Lascas compridas, com uma borda clara e interrupções transversais.
 const board=document.createElement('canvas')
 board.width=board.height=512
 const ctx=board.getContext('2d')!
 ctx.fillStyle='#ededed';ctx.fillRect(0,0,512,512)
 for(let i=0;i<610;i++){
  const u=rand()*580-68,v=rand()*512,L=i<190?35+rand()*136:5+rand()*45
  const w=1+rand()*(i<190?10:4),shift=rand()*18-9
  for(const offset of [-512,0,512]){
   ctx.save();ctx.translate(u,v+offset)
   ctx.fillStyle=i%4?'rgba(47,49,66,.46)':'rgba(255,239,185,.77)'
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(.33*L,w);ctx.lineTo(.43*L,w*.6)
   ctx.lineTo(L,shift);ctx.lineTo(L*.64,shift*.42-w*.5);ctx.fill()
   ctx.restore()
  }
 }
 const map=new T.CanvasTexture(board)
 map.colorSpace=T.SRGBColorSpace
 const bark=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.92,side:T.DoubleSide})
 bark.flatShading=true; bark.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 barkUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbarkUV=uv;')
  s.fragmentShader='varying vec2 barkUV;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float stripe=sin(barkUV.y*113.1+sin(barkUV.x*17.)+3.*sin(barkUV.x*5.));
   outgoingLight=(outgoingLight+diffuseColor.rgb*.50)*(.78+.16*stripe+.25*smoothstep(.8,1.,stripe));
   #include <opaque_fragment>`)
 }
 const trunk=new T.Mesh(mergeGeometries(wood),bark)
 trunk.receiveShadow=trunk.castShadow=true;group.add(trunk)
 const config={map:sprig(),side:T.DoubleSide,alphaTest:.39}
 const mat=new T.MeshBasicMaterial({...config,vertexColors:true})
 const depth=new T.MeshDepthMaterial({...config,depthPacking:T.RGBADepthPacking})
 for(const m of [mat,depth])m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{time,wind,daylight:light})
  s.vertexShader='uniform float time,wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   transformed.x+=wind*smoothstep(1.9,5.6,position.y)*(.17*sin(time*2.+position.z)+.04*cos(time*3.+position.x*4.));
  `)
  if(m===mat)s.fragmentShader='uniform float daylight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight*=mix(vec3(.44,.67,1.),vec3(1.28,1.13,1.),daylight)*daylight*1.22;
    #include <opaque_fragment>`)
 }
 const crown=new T.Mesh(mergeGeometries(cards),mat)
 crown.customDepthMaterial=depth;crown.castShadow=true;group.add(crown)
}
