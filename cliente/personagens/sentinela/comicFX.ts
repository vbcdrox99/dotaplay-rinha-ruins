import * as T from 'three'
import {vid} from './timing'

const ease=T.MathUtils.smoothstep
const ink=`
 varying vec2 st;
 uniform float age;
 // Luzes laranja da armadura, latão aquecido e fio de marfim.
 const vec3 fire=vec3(1.,.32,.065), ivory=vec3(1.,.91,.74);
 float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float noise2(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 vec3 metal(float heat){
  return mix(vec3(.39,.068,.024),fire,smoothstep(.02,.58,heat))
       + vec3(.04,.58,.69)*smoothstep(.61,1.,heat);
 }
`
function paint(geo:T.BufferGeometry,fragment:string,billboard=false){
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{age:{value:0}},
  vertexShader:`varying vec2 st;
   void main(){
    st=uv;
    vec4 p=modelViewMatrix*vec4(position,1.);
    ${billboard?'p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));':''}
    gl_Position=projectionMatrix*p;
   }`,fragmentShader:ink+fragment
 })
 const mesh=new T.Mesh(geo,m)
 mesh.frustumCulled=false
 return mesh
}

export function comicFX(root:T.Group,strip:T.BufferGeometry){
 const group=new T.Group()
 root.add(group)
 // A fita real da arma continua visível por dentro dos arcos.
 const brush=paint(strip,`
 void main(){
  float x=st.x,y=st.y-.48;
  float grain=noise2(vec2(x*4.,y*26.));
  float d=abs(y+.062*(grain-.5)+.024*sin(x*11.));
  float hot=exp(-d*26.);
  float body=1.-smoothstep(.01,.16,d+.09*(grain-.5));
  float thread=exp(-95.*abs(d-.12-.032*sin(x*9.)));
  float heat=hot+thread*smoothstep(.32,.78,grain)+.19*body;
  gl_FragColor=vec4(metal(heat),age*smoothstep(.02,.37,x)*min(1.,body*.81+heat));
 }`)
 // Um crescente horizontal e duas fitas helicoidais convergem no alto.
 function arc(){
  const ribbon=paint(new T.PlaneGeometry(1,1,64,1),`
  uniform float phase;
  void main(){
   float x=st.x,y=st.y;
   float flow=x-phase*.74;
   float n=noise2(vec2(flow*11.,y*5.));
   float d=abs(y-.68+.09*(n-.5));
   float core=exp(-d*16.);
   float vein=exp(-abs(y-.31-.09*sin(flow*12.)-.07*n)*39.);
   float flecks=smoothstep(.57,.81,noise2(vec2(flow*26.,y*19.)));
   float pulse=exp(-abs(x-.14-.8*phase)*9.);
   float heat=core*(.65+.55*pulse)+vein*n+.4*flecks+.17*n*exp(-d*4.);
   float mask=smoothstep(.0,.23,x)*smoothstep(.0,.12,1.-x)*smoothstep(.0,.18,min(y,1.-y));
   gl_FragColor=vec4(metal(heat),mask*age*min(1.,heat*1.55));
  }`)
  ribbon.material.uniforms.phase={value:0}
  ribbon.material.blending=T.AdditiveBlending
  group.add(ribbon)
  return ribbon
 }
 const sweep=arc()
 // Aresta de marfim, fio secundário e uma cauda de luz quente.
 function filament(){
  const mesh=paint(new T.PlaneGeometry(1,1,80,1),`
   void main(){
    float x=st.x,y=st.y-.5;
    float d=abs(y+.035*sin(13.*x));
    float edge=exp(-d*24.);
    float hair=exp(-abs(y-.21+.078*sin(8.*x))*52.);
    float hot=smoothstep(.24,.97,x);
    vec3 c=ivory*(edge*(1.+hot)+.72*hair)+fire*(.56*exp(-d*5.)+edge);
    gl_FragColor=vec4(c,age*smoothstep(.0,.52,x)*(1.-smoothstep(.95,1.,x)));
   }`)
  mesh.material.blending=T.AdditiveBlending
  group.add(mesh)
  return mesh
 }
 const threads=[filament(),filament(),filament()]
 const localTip=new T.Vector3(),inverse=new T.Quaternion()
 function orbit(t:number,yaw:number,origin:T.Vector3,impact:T.Vector3,tip:T.Vector3){
  const rise=ease(t,vid.sweep,vid.apex),fall=ease(t,vid.apex,vid.impact)
  const gather=ease(t,1030,1330)*(1-ease(t,1380,vid.impact))
  const release=ease(t,vid.impact,1770)
  for(let i=0;i<threads.length;i++){
   const mesh=threads[i],low=i===0
   const burst=low&&t>=vid.impact
   const spread=1-Math.exp(-Math.max(0,t-vid.impact)*.013)
   const alpha=burst?1-ease(t,vid.impact+85,vid.impact+410):low?ease(t,445,615)*(1-ease(t,720,1040)):
    ease(t,765+i*55,1090)*(1-ease(t,vid.impact-12,1620))
   const carry=!low?ease(t,1220,1400)*(1-ease(t,1490,1780)):0
   mesh.visible=alpha+carry>0
   if(!mesh.visible)continue
   mesh.material.uniforms.age.value=low?alpha*(burst?1.32:.63):Math.max(alpha*(.94+.46*gather),carry*1.22)
   mesh.position.copy(origin).lerp(impact,burst?1:low?0:fall)
   mesh.rotation.y=yaw
   if(!low)localTip.subVectors(tip,mesh.position).applyQuaternion(inverse.copy(mesh.quaternion).invert())
   const pos=mesh.geometry.attributes.position
   for(let j=0;j<=80;j++){
    const x=j/80,k=1-x
    const a=burst?spread*2.8-6.28*k:low?-2.55+5.8*ease(t,428,910)-4.9*k:
     i*Math.PI+rise*5.1+fall*2.6-4.8*k
    const r=burst?.12+1.69*spread:low?1.63+.16*x:(1.47-.38*rise)*(1-.94*fall*x)
    const h=burst?.16+.11*Math.sin(a+.6)+.035*Math.cos(5*a):low?1.02+.34*Math.sin(a)+.1*Math.cos(2*a):
     .21+(2.52-.26*i)*rise*(.18+.82*x)*(1-fall*x)+.24*Math.sin(a)
    for(let row=0;row<2;row++){
     const side=(.5-row)*(burst?.5:.14+.33*x)
     const radius=r+side*(low?1:.72)
     let px=Math.sin(a)*radius,py=h+side*(low?.52:1),pz=Math.cos(a)*radius
     if(!low){
      // Os dois fios recolhem na lâmina e se separam em sentidos opostos no piso.
      const pull=gather*ease(x,.37,.98),angle=a+fall*1.3
      px+=(localTip.x+Math.sin(angle)*(.12+side)-px)*pull
      py+=(localTip.y+side-py)*pull
      pz+=(localTip.z+Math.cos(angle)*(.12+side)-pz)*pull
      const out=(i===1?1:-1)*(x*2.6+release*1.8)
      const reach=.09+release*(1.1+.69*x)+side
      px+=(Math.sin(out)*reach-px)*release
      pz+=(Math.cos(out)*reach-pz)*release
      py+=(.12+side*.5+.29*Math.sin(x*Math.PI)-py)*release
     }
     pos.setXYZ(j+81*row,px,py,pz)
    }
   }
   pos.needsUpdate=true
  }
 }
 // Pequenos cortes radiais se desprendem da lâmina no contato.
 const streaks=new T.InstancedMesh(new T.OctahedronGeometry(1),
  new T.MeshBasicMaterial({color:0xffdfac,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),28)
 streaks.frustumCulled=false
 group.add(streaks)
 const direction=new T.Vector3(),axis=new T.Vector3(0,1,0)
 function wind(phase:number,alpha:number){
  sweep.visible=alpha>0
  if(!sweep.visible)return
  sweep.material.uniforms.age.value=alpha
  sweep.material.uniforms.phase.value=phase
  const pos=sweep.geometry.getAttribute('position')
  for(let i=0;i<=64;i++){
   const x=i/64
   const a=-2.78+4.56*phase-2.95*(1-x)
   const h=1.08+.38*Math.sin(a)
   const width=Math.sin(Math.PI*x)**.6
   for(let j=0;j<2;j++){
    const side=(.5-j)*width*.46
    const r=1.49+1.34*side
    pos.setXYZ(i+j*65,Math.sin(a)*r,h+side*.62,Math.cos(a)*r)
   }
  }
  pos.needsUpdate=true
 }
 // Onda de pressão e fraturas no piso. A borda desacelera e perde calor.
 const wave=paint(new T.PlaneGeometry(3.6,3.6).rotateX(-Math.PI/2),`
 void main(){
  vec2 p=st*2.-1.;
  float r=length(p),a=atan(p.y,p.x);
  float n=noise2(p*9.)+.42*noise2(p*32.);
  float front=.09+.75*(1.-exp(-age*7.));
  float d=r-front+.055*(n-.72);
  float rim=exp(-abs(d)*86.)*smoothstep(.48,.96,n);
  float path=a*5.+.83*n+.37*sin(13.*r+a*3.);
  float fork=max(0.,r-.28)*4.6;
  float spoke=min(abs(sin(path)),abs(sin(path-fork))+.036);
  float aa=max(.02,fwidth(spoke));
  float cracks=1.-smoothstep(.012,.075+aa,spoke);
  cracks*=smoothstep(.23,.61,n)*(1.-smoothstep(.38,.84,r));
  float pool=exp(-r*9.)*(.38+n);
  float wake=1.-smoothstep(-.04,.04,d);
  float heat=.68*rim*(1.-smoothstep(.06,.38,age))
            +wake*(1.18*cracks+pool)*exp(-max(0.,age-.25*r)*4.);
  gl_FragColor=vec4(metal(heat),min(1.,heat)* (1.-smoothstep(.86,1.,r)));
 }`)
 wave.material.blending=T.AdditiveBlending
 // Cortina de fogo oca, inclinada para fora, com o centro aberto para a lâmina.
 const crown=paint(new T.CylinderGeometry(1.44,.42,1,72,1,true).translate(0,.5,0),`
 void main(){
  float h=st.y,a=st.x*6.283185+.38*h-age*.81;
  vec2 p=vec2(cos(a),sin(a));
  float flow=h*2.6-age*5.;
  float n=noise2(p*4.+flow)+.44*noise2(p*11.+flow*1.6);
  float body=1.-smoothstep(.12,.96,h+.72*(.74-n));
  float heat=body*(1.25-h)*(.51+n);
  gl_FragColor=vec4(metal(heat*.79)*vec3(1.,.73,.48),min(.72,heat)*smoothstep(0.,.1,h)
     *(1.-smoothstep(.58,1.,h))*(1.-smoothstep(.12,1.,age)));
 }`)
 crown.material.blending=T.AdditiveBlending
 const scar=paint(new T.PlaneGeometry(3.4,4.2).rotateX(-Math.PI/2),`
 void main(){
  vec2 p=vec2(st.x-.5,.5-st.y)*2.;
  float grit=noise2(p*34.);
  float bend=(noise2(vec2(p.y*9.,4.))-.5)*.09;
  float d=abs(p.x+bend+.019*(grit-.5));
  float ends=1.-smoothstep(.14,.63,abs(p.y-.13)+.09*grit);
  float cut=(1.-smoothstep(.014,.068,d))*ends;
  float soot=exp(-d*9.-9.*pow(abs(p.y-.11),2.))*(.52+.48*grit);
  float heat=exp(-age*7.)*ends*(1.-smoothstep(.0,.035,d));
  vec3 c=mix(vec3(.095,.078,.065),ivory,heat*heat);
  c+=vec3(.86,.36,.085)*heat*(1.-heat)*2.;
  vec2 q=vec2(abs(p.x),p.y-.12)/(.18+.62*(1.-exp(-age*5.)));
  float dust=noise2(q*4.)*.65+noise2(q*11.)*.35;
  float cloud=(1.-smoothstep(.18,.94,length(q)+.34*(.5-dust)))*dust;
  float veil=cloud*(1.-smoothstep(.04,.58,age))*smoothstep(.02,.27,abs(q.x));
  c=mix(c,vec3(.51,.44,.36),veil);
  float alpha=max(max(cut,soot)*.93,veil*.74);
  gl_FragColor=vec4(c,alpha*(1.-smoothstep(.49,1.,age)));
 }`)
 const spark=paint(new T.PlaneGeometry(2.35,2.35),`
 void main(){
  vec2 p=st*2.-1.;
  float r=length(p);
  float glow=exp(-r*5.)+.65*exp(-length(p*vec2(3.,16.)));
  gl_FragColor=vec4(metal(glow),glow*age);
 }`,true)
 spark.material.blending=T.AdditiveBlending
 const stones=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),
  new T.MeshStandardMaterial({color:0x514941,roughness:1,flatShading:true}),13)
 stones.frustumCulled=false
 group.add(brush,wave,crown,scar,stones,spark)
 const obj=new T.Object3D()
 function update(t:number,tip:T.Vector3,impact:T.Vector3,origin:T.Vector3){
  group.visible=true
  const u=(t-vid.impact)/1000
  const yaw=Math.atan2(impact.x-origin.x,impact.z-origin.z)
  orbit(t,yaw,origin,impact,tip)
  const first=u<0,age=first?(t-vid.sweep)/1000:u
  streaks.visible=age>=0&&age<.36
  if(streaks.visible){
   streaks.position.copy(first?origin:impact)
   if(first)streaks.position.y+=1
   streaks.count=first?7:28
   for(let i=0;i<streaks.count;i++){
    const seed=i*.618%1,a=yaw+(first?2.4*(seed-.5):i*2.4)
    const v=Math.max(0,age-.045*(i%4)/3),decay=1-ease(v,.04,.31)
    const reach=(.54+1.14*seed)*(1-Math.exp(-v*10))
    direction.set(Math.sin(a),first?.32*Math.sin(i*5):.14+1.3*(i*.37%1),Math.cos(a)).normalize()
    obj.position.copy(direction).multiplyScalar(reach+(first?.62:.14))
    obj.position.y-=1.6*v*v
    obj.quaternion.setFromUnitVectors(axis,direction)
    obj.scale.set(.019*decay,(.09+.41*seed)*decay,.019*decay)
    obj.updateMatrix()
    streaks.setMatrixAt(i,obj.matrix)
   }
   streaks.instanceMatrix.needsUpdate=true
  }
  brush.visible=t>370&&u<.16
  brush.material.uniforms.age.value=ease(t,370,532)*(1-ease(u,.0,.16))
  spark.visible=t>0&&u<.3
  spark.position.copy(tip)
  spark.material.uniforms.age.value=ease(t,0,355)*(1-ease(u,0,.3))
  spark.scale.setScalar(.32+.29*ease(t,vid.takeoff,vid.apex))
  sweep.position.copy(origin)
  sweep.rotation.y=yaw
  wind(ease(t,445,865),.56*ease(t,445,632)*(1-ease(t,765,997)))
  spark.scale.multiplyScalar(1+.9*Math.exp(-Math.abs(t-vid.sweep)/65))
  spark.scale.multiplyScalar(.74+1.22*ease(t,960,1310)*(1-ease(t,vid.impact,1620)))
  wave.visible=scar.visible=stones.visible=u>=0&&u<1.38
  crown.visible=u>=0&&u<.72
  if(!scar.visible)return
  wave.position.copy(impact)
  wave.position.y+=.012
  wave.material.uniforms.age.value=u/1.38
  wave.renderOrder=1
  crown.position.copy(impact)
  crown.material.uniforms.age.value=u/.72*1.85
  const spread=.35+.46*ease(u,0,.29)
  crown.scale.set(spread,.21+1.14*ease(u,0,.12)-.97*ease(u,.12,.72),spread)
  scar.position.copy(impact)
  scar.rotation.y=yaw
  scar.material.uniforms.age.value=u/1.38
  for(let i=0;i<stones.count;i++){
   const side=i%2?1:-1,k=(i*.71)%1
   const a=yaw+side*(.38+2.39*((i*.618)%1))
   const v=Math.max(0,u-.045*k)
   const flight=.23+.32*k
   const bounce=Math.max(0,v-flight)
   const h=6*(v*Math.max(0,flight-v)+bounce*Math.max(0,.28*flight-bounce))
   const d=.1+(.54+.65*k)*(1-Math.exp(-Math.min(v,flight*1.28)*5))
   obj.position.copy(impact)
   obj.position.x+=Math.sin(a)*d
   obj.position.z+=Math.cos(a)*d
   const w=(.032+.084*(1-k))*ease(v,0,.035)*(1-ease(u,.82,1.38))
   obj.position.y+=h+w*.36
   obj.rotation.set(h*5,a+Math.min(v,flight)*3,side*h*4)
   obj.scale.set(w*.68,w*.39,w*1.22)
   obj.updateMatrix()
   stones.setMatrixAt(i,obj.matrix)
  }
  stones.instanceMatrix.needsUpdate=true
 }
 return {update,show:(on:boolean)=>{group.visible=on}}
}
