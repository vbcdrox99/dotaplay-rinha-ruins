import {brokenFloor} from './fracture'
import * as T from 'three'
import {comicSound} from './comicSound'
import {followThrough} from './vidMotion'
import audio from './zenith-mix.wav?url&inline'
import type {CageRig} from './cageTypes'
import {clampToWalkable,getTerrainHeight as ground} from './terreno'

const ease=T.MathUtils.smoothstep,pi=Math.PI
// Tempo, avanço, altura da pelve, flexão, torção, punho direito XYZ e inclinação do cabo.
const keys=[
 [0,0,.74,.2,-.24,-.34,1.14,.37,0],
 [.05,0,.64,.43,-.27,-.34,.88,.37,0],
 [.24,0,.72,.18,-.84,-.64,1.42,.05,-1],
 [.43,.02,.78,-.12,-.69,-.43,1.89,-.07,-1.65],
 [.69,.28,.73,.09,.48,.14,1.67,.58,.89],
 [.94,.5,.51,.94,.39,-.18,.75,.87,1.44],
 [1.22,0,.69,.21,-.35,-.39,1.12,.48,1.17],
 [1.38,0,.56,.48,-.51,-.34,.98,.76,1.18],
 [1.58,-.38,.61,.21,-.62,-.31,1.06,.68,1.27],
 [1.72,-.86,.53,-.17,-.65,-.32,1.09,.48,1.35],
 [1.84,-1.31,.48,-.52,-.57,-.28,1.03,.31,1.37],
 [1.91,-1.45,.45,-.59,-.53,-.27,1.01,.25,1.34],
 [1.98,-1.5,.61,-.87,-.21,-.39,1.12,-.24,1.17],
 [2.12,-1.39,.71,-.62,.45,-.47,1.59,-.43,-.67],
 [2.32,-.94,.62,-.27,.37,-.36,1.75,-.19,-.43],
 [2.45,-.8,.76,-.29,.14,-.24,1.97,-.12,.03],
 [2.54,-.76,.78,-.34,-.08,-.21,2.01,-.15,.19],
 [2.63,-.67,.61,-.11,-.22,-.17,1.84,.24,.56],
 [2.73,-.55,.47,.65,.08,-.12,1.18,.86,1.02],
 [2.81,-.5,.36,1.19,.3,-.17,.52,.81,1.56],
 [2.87,-.5,.33,1.29,.38,-.23,.41,.69,1.64],
 [3.01,-.5,.53,.81,.34,-.32,.79,.65,1.15],
 [3.1,-.5,.54,.58,.26,-.45,.77,.57,.92],
 [3.28,-.5,.36,.71,-.24,-.39,.6,.4,1.28],
 [3.6,-.5,.8,.12,-.13,-.39,1.02,.26,.46]
]
const poses=new T.CubicInterpolant(new Float32Array(keys.map(k=>k[0])),new Float32Array(keys.flatMap(k=>k.slice(1))),8)
// A carga fica suspensa enquanto o quadril desce. Alvo, lajes e prumo caem juntos.
const descent=(t:number)=>T.MathUtils.clamp((t-2.54)/.27,0,1)**2.25
// Posição longitudinal de cada pé no mundo, entre um apoio e o próximo.
const steps=[
 [[1.34,1.62,.04,-1.12],[2.26,2.51,-1.12,-.94]],
 [[1.59,1.88,-.04,-1.79],[2.06,2.34,-1.79,-.49],[2.49,2.68,-.49,-.12]]
]
type Arm=(upper:T.Group,fore:T.Group,goal:T.Vector3,side:number,weight:number)=>void
export function zenith(scene:T.Scene,hero:T.Group,r:CageRig,post:T.Group,arm:Arm,flash:T.PointLight,
 move:(x:number,z:number,angle:number)=>void,damage:(n:number)=>void){
 const sound=comicSound(audio)
 const root=new T.Group()
 scene.add(root)
 root.visible=false
 const brass=new T.MeshStandardMaterial({color:0xdd9d47,metalness:.56,roughness:.33,emissive:0x492907})
 const rock=new T.MeshStandardMaterial({color:0x484564,flatShading:true,roughness:.78})
 const steel=new T.MeshStandardMaterial({color:0x33364b,metalness:.54,roughness:.4})
 const glow=(color:number)=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
 const blue=glow(0x524bff),gold=glow(0xffb945)
 function mesh<G extends T.BufferGeometry,M extends T.Material>(g:G,m:M,parent:T.Object3D=root){
  const o=new T.Mesh(g,m)
  parent.add(o)
  return o
 }
 const ring=(m:T.Material,w=.014,parent:T.Object3D=root)=>mesh(new T.TorusGeometry(1,w,6,80),m,parent)
 const head=mesh(new T.OctahedronGeometry(.355),rock)
 head.scale.y=1.28
 const bearings=[0,1].map(()=>ring(brass,.063,head))
 const petals=[0,1,2].map(i=>{
  const pivot=new T.Group()
  head.add(pivot)
  pivot.rotation.y=i*pi*2/3
  const wing=mesh(new T.ConeGeometry(.115,.56,4),brass,pivot)
  return wing
 })
 const handle=mesh(new T.CylinderGeometry(.04,.048,1.23,8).translate(0,-.265,0),steel)
 mesh(new T.CylinderGeometry(.062,.064,.12,8),brass,handle).position.y=-.83
 mesh(new T.CylinderGeometry(.067,.067,.1,8),brass,handle).position.y=.32
 const links=new T.InstancedMesh(new T.TorusGeometry(.059,.018,5,8),brass,24)
 links.frustumCulled=false
 root.add(links)
 const wire=mesh(new T.CylinderGeometry(.021,.021,1,6),blue)
 const probe=ring(glow(0xffc861),.006)
 const zone=ring(gold,.012)
 const shock=ring(glow(0xffba57),.034)
 const compression=ring(glow(0x8477ff),.078)
 const crater=mesh(new T.CircleGeometry(1,64),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{fade:{value:0}},
  vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform float fade;
   void main(){
    float a=atan(p.y,p.x),r=length(p);
    float n=sin(a*9.+r*9.)*.13+sin(21.*a-r*34.)*.053;
    float crack=exp(-abs(sin(6.*a+n*3.))*24.);
    float rim=exp(-abs(r-.76+n*.34)*37.);
    vec3 c=vec3(.055,.042,.09)+vec3(.41,.29,1.)*rim+vec3(1.,.59,.18)*crack;
    gl_FragColor=vec4(c,fade*(1.-smoothstep(.69,1.,r+n*.3)));
   }`
 }))
 for(const o of [probe,zone,shock,crater])o.rotation.x=-pi/2
 const core=mesh(new T.CylinderGeometry(1.65,.34,1,64,1,true).translate(0,.5,0),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
  uniforms:{pulse:{value:0},time:{value:0}},
  vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st;uniform float pulse,time;
   void main(){
    float y=st.y,angle=st.x*6.283185;
    float streak=abs(sin(7.*angle+3.*y+time*9.+.36*sin(angle*13.-y*6.)));
    float body=exp(-streak*6.)+.18;
    float heat=exp(-y*5.)*pulse;
    vec3 col=mix(vec3(.26,.17,1.),vec3(1.,.77,.39),heat);
    gl_FragColor=vec4(col,(body+heat)*(1.-smoothstep(.15,1.,y)));
   }`
 }))
 // A mesma fita passa da órbita das pedras à cabeça da arma e depois ao solo.
 const fluxMaterial=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
  uniforms:{power:{value:0},heat:{value:0}},
  vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st;uniform float power,heat;
   void main(){
    float x=st.x,y=st.y-.5;
    float edge=exp(-abs(y)*25.);
    float fine=exp(-abs(y-.23+.08*sin(10.*x))*48.);
    vec3 hue=mix(vec3(.31,.19,1.),vec3(1.,.42,.07),heat);
    float mask=smoothstep(.0,.5,x)*(1.-smoothstep(.94,1.,x));
    gl_FragColor=vec4(hue*(.75*exp(-abs(y)*5.)+.89*fine)+vec3(1.,.91,.83)*edge*1.55,mask*power);
   }`
 })
 const streams=[0,1,2].map(()=>{
  const o=mesh(new T.PlaneGeometry(1,1,72,1),fluxMaterial)
  o.frustumCulled=false
  return o
 })
 function gravity(t:number,floor:number,rising:number,fall:number){
  const gather=ease(t,2.19,2.55),release=1-Math.exp(-Math.max(0,t-2.81)*11)
  const power=ease(t,1.22,1.65)*(.65+.46*gather+.62*fall)*(1-ease(t,2.85,3.23))
  fluxMaterial.uniforms.power.value=power
  fluxMaterial.uniforms.heat.value=ease(t,2.58,2.83)
  streams.forEach((o,i)=>{
   o.visible=power>0
   if(!o.visible)return
   const pos=o.geometry.attributes.position
   const base=i*2*pi/3
   for(let j=0;j<=72;j++){
    const x=j/72
    const pull=gather*(.33+.67*ease(x,0,1))
    const a=base+5.8*x+t*2.9+gather*2.4+fall*1.45
    const height=floor+.12+rising*(.3+2.6*x)
    const y=height+(head.position.y-height)*pull
    const r=(1.82-.43*x)*(1-pull)+.32*pull
    for(let k=0;k<2;k++){
     const side=(.5-k)*(.24+.19*x)
     const d=r+side+(1.93-r)*release
     const h=(y+.24*Math.sin(a+base)*rising)*(1-release)+(floor+.11)*release
     const drift=pull*(1-release)
     pos.setXYZ(j+k*73,center.x+Math.cos(a)*d+(head.position.x-center.x)*drift,
      h+side*.83,center.z+Math.sin(a)*d+(head.position.z-center.z)*drift)
    }
   }
   pos.needsUpdate=true
  })
 }
 const shards=Array.from({length:6},(_,i)=>{
  const slab=mesh(new T.DodecahedronGeometry(1),rock)
  slab.scale.set(.52+i%3*.09,.17+.04*(i%2),.43)
  const filament=mesh(new T.CylinderGeometry(.014,.014,1,5),blue)
  return {slab,filament}
 })
 const dust=new T.InstancedMesh(new T.OctahedronGeometry(1),rock,38)
 dust.frustumCulled=false
 root.add(dust)
 const vent=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial({color:0xc0e6ff,transparent:true,opacity:.23,depthWrite:false}),12)
 vent.frustumCulled=false
 root.add(vent)
 const ribbon=mesh(new T.PlaneGeometry(1,1,32,1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;void main(){float y=abs(p.y-.5);
   gl_FragColor=vec4(vec3(.27,.24,1.)+vec3(1.,.68,.12)*exp(-abs(y-.29)*31.),p.x*(1.-smoothstep(.31,.5,y)));}`
 }))
 ribbon.frustumCulled=false
 const obj=new T.Object3D(),up=new T.Vector3(0,1,0),delta=new T.Vector3()
 function connect(o:T.Object3D,a:T.Vector3,b:T.Vector3){
  delta.subVectors(b,a)
  o.position.lerpVectors(a,b,.5)
  o.scale.y=delta.length()
  o.quaternion.setFromUnitVectors(up,delta.normalize())
 }
 const start=new T.Vector3(),center=new T.Vector3(),dir=new T.Vector3(),pin=new T.Vector3(),dest=new T.Vector3()
 const hand=new T.Vector3(),left=new T.Vector3(),hook=new T.Vector3(),p=new T.Vector3(),q=new T.Vector3()
 const feet=[r.shinR,r.shinL].map(shin=>shin.getObjectByName(shin.name+'_Foot')!)
 let time=-1,started=0,yaw=0,gap=5,hit=false,ms=3200
 function begin(duration:number){
  start.copy(hero.position)
  center.copy(post.position)
  dir.subVectors(center,start).setY(0)
  gap=dir.length()
  if(gap<1.6||gap>8)return 'Posicione o alvo entre 1,6 e 8 m'
  dir.normalize()
  yaw=Math.atan2(dir.x,dir.z)
  pin.copy(start).addScaledVector(dir,gap*.5)
  pin.y=Math.max(.035,ground(pin.x,pin.z)+.035)
  impact.anchor(center,1.07,undefined,-.028)
  hit=false
  root.visible=true
  ms=duration
  move(start.x,start.z,yaw)
  dest.copy(start)
  sound.begin(ms)
  started=performance.now()
  time=0
 }
 function cancel(force=false){
  if(time<0||(!force&&performance.now()-started>=ms*.26))return
  root.visible=false
  flash.intensity=0
  flash.color.set(0xffb300)
  r.staff.visible=true
  post.rotation.z=0
  post.scale.setScalar(1)
  post.position.copy(center)
  if(hit){
   post.position.addScaledVector(dir,.5)
   post.position.y=ground(post.position.x,post.position.z)
  }
  move(dest.x,dest.z,yaw)
  sound.stop()
  time=-1
 }
 function world(out:T.Vector3,x:number,y:number,z:number){
  return out.set(x,y,z).applyQuaternion(hero.quaternion).add(hero.position)
 }
 function body(t:number){
  let [advance,h,lean,twist,x,y,z,pitch]=poses.evaluate(t)
  p.copy(start).addScaledVector(dir,advance)
  dest.copy(clampToWalkable(p,dest))
  dest.y=ground(dest.x,dest.z)
  hero.position.copy(dest)
  hero.rotation.y=yaw
  r.hips.position.set(0,h,0)
  r.hips.quaternion.identity()
  r.chest.rotation.set(lean,twist,0,'YXZ')
  r.head.rotation.set(-.63*lean,-.75*twist,0)
  const recoil=ease(t,3.06,3.27)-ease(t,3.31,3.59)
  followThrough(r,t,1.95,2.81,3.16)
  r.chest.rotation.z-=.14*recoil
  r.head.rotation.x-=.16*recoil
  r.head.rotation.y+=.19*recoil
  pitch-=.27*recoil
  for(let i=0;i<2;i++){
   const s=i?1:-1,thigh=i?r.thighL:r.thighR,shin=i?r.shinL:r.shinR
   const step=ease(t,.42,.94)-ease(t,.94,1.22)
   const phase=step*pi+i*pi
   let lift=.125*Math.max(0,Math.sin(phase))
   let dz=s*(.21-.38*ease(t,.42,.94))-.13*Math.cos(phase)
   if(t>=1.22){
    for(const [a,b,from,to] of steps[i]){
     const f=ease(t,a,b)
     dz=from+(to-from)*f-advance
     lift=.14*Math.sin(pi*f)
     if(t<b)break
    }
    dz-=s*(.53*recoil+.08*ease(t,3.32,3.6))
   }
   const dy=h-.11-lift
   const d=T.MathUtils.clamp(Math.hypot(dy,dz,.11),.102,.819)
   thigh.rotation.set(-Math.atan2(dz,dy)-Math.acos((.082+d*d)/(.92*d)),0,s*.16,'ZXY')
   shin.rotation.x=pi-Math.acos((.3412-d*d)/.3312)
   feet[i].quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
  }
  arm(r.upperArmR,r.forearmR,world(hand,x,y,z),-1,1)
  r.staff.getWorldPosition(hand)
  handle.position.copy(hand)
  handle.rotation.set(pitch,yaw,.16*Math.sin(t*7),'YXZ')
  hook.set(0,.35,0).applyQuaternion(handle.quaternion).add(hand)
  const brace=ease(t,1,1.24)-ease(t,1.94,2.23)
  left.copy(hand).lerp(hook,.71)
  left.lerp(world(q,.18,h+.48,.46+.39*lean),brace)
  left.lerp(world(q,.85,.87,.19),recoil)
  arm(r.upperArmL,r.forearmL,left,1,1)
  r.forearmL.localToWorld(left.copy(r.staff.position))
  r.staff.visible=false
 }
 // A trajetória é contínua também nas amostras anteriores usadas pela fita.
 function path(t:number,out:T.Vector3){
  const lift=ease(t,.06,.43),turn=ease(t,.13,.81)*pi*2.31
  const drop=ease(t,.68,.94),whip=ease(t,1.94,2.45)
  const fall=descent(t)
  const back=ease(t,3.06,3.56)
  out.set(.42*(1-lift)+Math.cos(turn)*lift*1.82,.86+lift*1.41,.17+Math.sin(turn)*lift*1.86)
  out.applyQuaternion(hero.quaternion).add(start).lerp(pin,drop)
  out.y+=.24*drop
  if(t>1.94){
   const arc=Math.sin(pi*whip)
   out.copy(pin).lerp(center,whip).addScaledVector(dir,-arc*(gap*.55+1.18))
   out.y+=.24+4.56*whip+1.38*arc-4.56*fall
   out.y+=.28*Math.sin(pi*ease(t,2.81,3.04))
   if(back>0){
    out.lerp(world(q,-.55,.74,.31),back)
    out.y+=Math.sin(pi*back)*.64
   }
  }
  return out
 }
 function weapon(t:number){
  path(t,head.position)
  const open=ease(t,.94,1.04)-ease(t,2.18,2.45)
  bearings.forEach((b,i)=>{b.scale.setScalar(.37+i*.04);b.rotation.set(t*4+i*1.4,t*3+i,0)})
  petals.forEach(wing=>{
   wing.position.set(0,-.18*open,.27+.17*open)
   wing.rotation.x=.33+open*1.69
  })
  const wrap=ease(t,1.55,1.91)-ease(t,2.02,2.32)
  const count=Math.min(24,Math.ceil(hook.distanceTo(head.position)/.103))
  const end=p.copy(head.position).sub(hook).clampLength(0,2.4).add(hook)
  connect(wire,end,head.position)
  wire.visible=wire.scale.y>.03
  links.count=count
  for(let i=0;i<count;i++){
   obj.position.lerpVectors(hook,end,(i+.5)/count)
   obj.lookAt(end)
   obj.rotateX(pi*.5)
   obj.rotateY(i*pi*.5)
   obj.scale.set(.83,1.23,.83)
   obj.updateMatrix()
   links.setMatrixAt(i,obj.matrix)
  }
  links.instanceMatrix.needsUpdate=true
  coils.visible=wrap>0
  coils.position.copy(left)
  r.forearmL.getWorldQuaternion(coils.quaternion)
  coils.scale.setScalar(wrap)
  ribbon.visible=t>.12&&t<1.08||t>1.94&&t<2.95||t>3.1&&t<3.55
  if(ribbon.visible){
   const pos=ribbon.geometry.getAttribute('position')
   for(let i=0;i<=32;i++){
    path(t-.18*(1-i/32),p)
    const w=.145*i/32
    for(let j=0;j<2;j++){
     const a=j?w:-w
     pos.setXYZ(i+33*j,p.x+dir.z*a,p.y+a*.65,p.z-dir.x*a)
    }
   }
   pos.needsUpdate=true
  }
 }
 const coils=new T.Group()
 root.add(coils)
 for(let i=0;i<2;i++){
  const coil=ring(brass,.18,coils)
  coil.rotation.x=pi/2
  coil.position.y=.055+i*.065
  coil.scale.setScalar(.104)
 }
 const seal=crater.clone()
 seal.material=crater.material.clone()
 root.add(seal)
 const impact=brokenFloor(root)
 function field(t:number){
  const lift=ease(t,1.22,1.91),squeeze=ease(t,2.15,2.8)
  const fall=descent(t)
  const rising=lift*(1-fall),u=Math.max(0,t-2.81)
  const floor=Math.max(.04,center.y+.05)
  const fade=1-ease(t,3.08,3.58)
  probe.visible=t>=.05&&t<.65
  probe.position.copy(start).addScaledVector(dir,.37)
  probe.position.y=Math.max(.05,start.y+.06)
  probe.scale.setScalar(.05+gap*ease(t,.05,.59))
  probe.material.opacity=1-ease(t,.5,.65)
  seal.visible=t>=.94&&t<2.27
  seal.position.copy(pin)
  seal.scale.setScalar(.99)
  seal.material.uniforms.fade.value=1-ease(t,1.94,2.27)
  zone.visible=t>=.94&&t<2.82
  zone.position.copy(center).y=floor
  zone.scale.setScalar(2)
  impact.update((t-2.81)*1.9,1.7)
  crater.visible=t>=2.81
  crater.position.copy(zone.position)
  crater.scale.setScalar(2)
  crater.material.uniforms.fade.value=fade
  post.position.copy(center).addScaledVector(dir,.5*ease(t,2.92,3.5))
  post.position.y+=2.8*rising+.22*Math.sin(pi*ease(t,2.81,3.07))
  post.rotation.z=rising*(.36+.18*Math.sin(t*11))+.46*Math.sin(u*12)*fade
  post.scale.y=1-.61*(ease(t,2.74,2.81)-ease(t,2.81,3.05))
  if(t>=2.81&&!hit){hit=true;damage(100)}
  gravity(t,floor,rising,fall)
  shards.forEach(({slab,filament},i)=>{
   const a=i*pi/3+lift*.74+1.31*ease(t,1.8,2.81)
   const d=1.49-.89*squeeze+.92*ease(u,0,.34)
   slab.visible=t>=1.22&&t<2.94
   slab.position.copy(center)
   slab.position.x+=Math.cos(a)*d
   slab.position.z+=Math.sin(a)*d
   slab.position.y=floor-.08+(2.78+.46*Math.sin(a*3+t*4))*rising+.44*Math.sin(pi*ease(u,0,.39))
   slab.rotation.set(rising*.72,a,rising*Math.sin(i+t*5))
   slab.scale.y=(.19+.05*(i%2))*fade
   slab.position.y-=.26*(1-fade)
   slab.position.y-=.87*ease(u,0,.13)
   filament.visible=t>1.94&&t<2.48
   connect(filament,slab.position,head.position)
  })
  const pulse=Math.exp(-Math.abs(t-2.81)*13)
  flash.position.copy(t<1.22?pin:center).y=t<1.22?pin.y+.51:floor+.76+1.4*rising
  flash.color.set(t<1.22||t>=2.76?0xffc879:0x695aff)
  flash.intensity=29*pulse+5*rising+6*Math.exp(-Math.abs(t-.94)*17)
  core.visible=t>2.46&&t<3.19
  core.position.copy(center).y=floor
  core.material.uniforms.time.value=t
  core.material.uniforms.pulse.value=pulse
  const width=ease(t,2.46,2.65)*(1-ease(u,.08,.38))
  core.scale.set(width,(4.8-2.48*fall)*width,width)
  const focus=.38+.62*ease(t,2.72,2.82)
  core.scale.x=core.scale.z=width*focus
  flash.intensity*=.73+.51*ease(t,2.62,2.81)
  compression.visible=t>=2.74&&t<3.12
  compression.position.copy(core.position).y+=.46
  compression.rotation.y=yaw+pi*.33
  compression.scale.setScalar(.72+1.28*ease(u,0,.31))
  compression.material.opacity=1-ease(u,0,.31)
  shock.visible=t>=2.81&&u<.54
  shock.position.copy(zone.position).y+=.04
  shock.scale.setScalar(.25+1.75*(1-(1-ease(u,0,.54))**3))
  shock.material.opacity=1-ease(u,.11,.54)
  dust.visible=t>=1.22
  for(let i=0;i<dust.count;i++){
   const a=i*2.4,k=i*.381%1,d=.42+1.38*k+u*1.64
   obj.position.copy(center)
   obj.position.x+=Math.cos(a)*d
   obj.position.z+=Math.sin(a)*d
   obj.position.y=floor+rising*((i*.7+t*.73)%1)*2.9+Math.max(0,u*(2.3+2*k-7*u))
   obj.rotation.set(a,t*6,a+t)
   obj.scale.setScalar((.025+.053*k)*fade)
   obj.updateMatrix()
   dust.setMatrixAt(i,obj.matrix)
  }
  dust.instanceMatrix.needsUpdate=true
  vent.visible=t>3.2&&t<3.57
  if(vent.visible){
   for(let i=0;i<vent.count;i++){
    const v=ease(t,3.2+i*.012,3.43+i*.012)
    obj.position.copy(left)
    obj.position.x+=dir.z*v*.84
    obj.position.z-=dir.x*v*.84
    obj.position.y+=v*(.32+.16*Math.sin(i))
    obj.scale.setScalar(.113*Math.sin(pi*v))
    obj.updateMatrix()
    vent.setMatrixAt(i,obj.matrix)
   }
   vent.instanceMatrix.needsUpdate=true
  }
 }
 function update(){
  if(time<0)return
  time=performance.now()-started
  const t=Math.min(3.6,time/ms*3.6)
  body(t)
  weapon(t)
  field(t)
  if(time>=ms)cancel(true)
 }
 return {begin,update,cancel,active:()=>time>=0,get time(){return time}}
}
