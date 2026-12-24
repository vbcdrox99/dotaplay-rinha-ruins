import {brokenFloor} from './fracture'
import * as T from 'three'
import type {CageRig} from './cageTypes'
import {clampToWalkable,getTerrainHeight as ground} from './terreno'
import {comicSound} from './comicSound'
import mix from './rift.wav?url&inline'
import type {eclipse} from './axe'

const ease=T.MathUtils.smoothstep,pi=Math.PI
// Fração, pelve, flexão, giro do peito, punho direito XYZ, inclinação da lâmina, apoio esquerdo.
const keys=[
 [0,.78,.14,-.27,-.39,1.01,.28,.87,.1],
 [.065,.76,-.17,-.79,-.49,1.63,.12,2.03,.68],
 [.12,.54,.74,.35,-.13,1.13,.68,3.12,1],
 [.155,.48,.85,.43,-.13,1.09,.69,3.13,1],
 [.21,.76,.71,.09,-.43,1.09,.42,2.26,.24],
 [.26,.57,1.32,-.25,-.39,.56,.44,1.97,0],
 [.315,.48,1.83,-.42,-.32,.29,.36,2.19,0],
 [.35,.52,.96,-.78,-.36,.63,.43,2.38,.2],
 [.40,.58,.53,-.61,-.53,.76,.56,2.06,.61],
 [.44,.78,.12,.38,-.13,1.05,.55,1.57,.94],
 [.49,.81,-.31,.71,.11,1.61,.37,.49,1],
 [.535,.75,-.42,.31,-.18,1.81,.17,-.59,1],
 [.577,.64,-.04,-.47,-.44,1.64,.33,-2.21,1],
 [.62,.47,.87,.16,-.11,1.12,.68,-3.14,1],
 [.66,.53,.63,.19,-.11,1.15,.66,-3.13,1],
 [.70,.45,.79,.23,-.11,1.11,.67,-3.14,1],
 [.77,.59,.45,.09,-.11,1.14,.68,-3.14,1],
 [.855,.35,1.01,.29,-.14,1.06,.69,-3.14,1],
 [.91,.38,.91,.19,-.16,1.1,.67,-3.12,1],
 [.957,.72,.13,-.43,-.34,1.42,.49,-4.32,.7],
 [1,.77,.17,-.28,-.38,.99,.35,-5.14,.34]
]
const poses=new T.CubicInterpolant(new Float32Array(keys.map(k=>k[0])),new Float32Array(keys.flatMap(k=>k.slice(1))),8)
const vertexShader=`varying vec2 p;uniform float time;
 void main(){
  p=uv*2.-1.;
  vec3 v=position;
  float rim=exp(-abs(length(p)-.79)*10.);
  float intake=smoothstep(.18,.26,time)*(1.-smoothstep(.28,.35,time));
  v.y+=rim*intake*(.11+.08*sin(6.*atan(p.y,p.x)-time*43.));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
 }`
function portal(){
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader,
  uniforms:{time:{value:0},scar:{value:0},fade:{value:1}},
  fragmentShader:`varying vec2 p;uniform float time,scar,fade;
   void main(){
    float r=length(p),a=atan(p.y,p.x);
    float spin=a-time*13.+r*4.;
    float n=.6*sin(7.*spin+sin(a*11.))+.4*cos(13.*a+r*68.-time*29.);
    float edge=r-.79+.015*n;
    float curl=pow(.5+.5*sin(3.*spin-9.*log(r+.05)+.6*n),5.);
    float rim=exp(-abs(edge)*64.)+.31*exp(-abs(edge)*13.);
    vec3 hot=vec3(1.,.49,.105);
    vec3 disk=vec3(.016,.013,.027)+hot*(rim*(1.12+.42*n)+.58*curl*r*r)+vec3(1.,.84,.52)*exp(-abs(edge)*139.);
    float cut=abs(sin(6.*a+.33*sin(r*19.+a*5.)+.13*sin(53.*r)));
    float crack=1.-smoothstep(.015,.09+fwidth(cut),cut);
    vec3 pit=vec3(.042,.033,.041)+vec3(.19,.15,.13)*r*r+hot*(crack*.85+rim*.44);
    gl_FragColor=vec4(mix(disk,pit,scar),fade*(1.-smoothstep(.8,.99,r)));}
  `
 })
 const disc=new T.Mesh(new T.PlaneGeometry(2,2,32,32).rotateX(-pi/2),material)
 disc.renderOrder=2
 return disc
}

export function doubleRift(scene:T.Scene,hero:T.Group,r:CageRig,post:T.Group,
 rig:ReturnType<typeof eclipse>,move:(x:number,z:number,angle:number)=>void,damage:(amount:number)=>void){
 const sound=comicSound(mix)
 const fx=new T.Group()
 scene.add(fx)
 fx.visible=false
 const entry=portal(),exit=portal()
 fx.add(entry,exit)
 const glow=(color:number)=>new T.MeshBasicMaterial({color,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 const ring=(w:number,color:number)=>{
  const o=new T.Mesh(new T.TorusGeometry(1,w,6,96),glow(color))
  o.renderOrder=3
  fx.add(o)
  return o
 }
 const ripples=[ring(.017,0xff9f37),ring(.009,0xffcc74)]
 const eclipses=[ring(.037,0xff8226),ring(.021,0xffcb67)]
 // A lâmina só desenha o arco depois da travessia.
 const cut=new T.Mesh(new T.RingGeometry(.69,1.15,58,1,-1.36,2.97),new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{phase:{value:0}},
  vertexShader:`varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform float phase;
   void main(){
    float a=(atan(v.y,v.x)+1.36)/2.97;
    float d=abs(length(v)-1.+.018*sin(a*21.));
    float trail=phase*1.67-a;
    float fade=smoothstep(0.,.08,trail)*(1.-smoothstep(.1,.7,trail));
    vec3 light=vec3(1.,.44,.07)*exp(-d*9.)+vec3(1.,.93,.69)*exp(-d*68.);
    gl_FragColor=vec4(light,fade*sin(a*3.14159));
   }`
 }))
 fx.add(cut)
 const sphere=new T.Mesh(new T.SphereGeometry(1,44,28),new T.ShaderMaterial({
  vertexShader:`varying float rim;varying vec3 v;
   void main(){vec4 view=modelViewMatrix*vec4(position,1.);
    rim=1.-max(0.,dot(normalize(normalMatrix*normal),normalize(-view.xyz)));
    v=position;gl_Position=projectionMatrix*view;}`,
  fragmentShader:`varying float rim;varying vec3 v;
   void main(){float band=pow(.5+.5*sin(23.*v.y+3.*sin(5.*v.x)),6.);
   gl_FragColor=vec4(vec3(.018,.014,.027)+vec3(1.,.51,.13)*(pow(rim,2.)*1.7+.085*band),1.);}`
 }))
 fx.add(sphere)
 const path=brokenFloor(fx,true),impact=brokenFloor(fx)
 const embers=new T.InstancedMesh(new T.OctahedronGeometry(1),glow(0xffaf46),22)
 embers.frustumCulled=false
 fx.add(embers)
 const thread=new T.Mesh(new T.CylinderGeometry(.034,.034,1,8),new T.MeshBasicMaterial({color:0x110f18}))
 const filament=new T.Mesh(new T.CylinderGeometry(.022,.022,1,6),glow(0xffc451))
 filament.renderOrder=4
 fx.add(thread,filament)
 const cuff=ring(.085,0xff9e36)
 const heel=new T.Mesh(new T.TorusGeometry(.097,.018,6,28),new T.MeshStandardMaterial({color:0xd99956,metalness:.58}))
 fx.add(heel)
 const start=new T.Vector3(),end=new T.Vector3(),source=new T.Vector3(),sink=new T.Vector3(),center=new T.Vector3()
 const dir=new T.Vector3(),aim=new T.Vector3(),goal=new T.Vector3(),hand=new T.Vector3(),hook=new T.Vector3()
 const up=new T.Vector3(0,1,0),axis=new T.Vector3(),rot=new T.Quaternion(),obj=new T.Object3D()
 const feet=[r.shinR,r.shinL].map(shin=>shin.getObjectByName(shin.name+'_Foot')!)
 const scale=r.staff.scale.clone()
 let started=0,ms=3600,time=-1,beat=0,yaw=0,heading=0
 function floor(v:T.Vector3){return Math.max(.04,ground(v.x,v.z)+.035)}
 function begin(duration:number){
  start.copy(hero.position)
  center.copy(post.position)
  dir.subVectors(center,start).setY(0)
  if(dir.length()>8||dir.length()<.1)return 'Aproxime-se do alvo · até 8 m'
  dir.normalize()
  yaw=Math.atan2(dir.x,dir.z)
  source.copy(start).addScaledVector(dir,.69)
  source.y=floor(source)
  // A curta distância, sair pelo flanco preserva os dois círculos.
  const close=start.distanceTo(center)<2.35
  let found=false
  for(const turn of close?[1.81,-1.81,pi]:[0,.8,-.8,1.57,-1.57,pi]){
   heading=yaw+turn
   aim.set(Math.sin(heading),0,Math.cos(heading))
   end.copy(center).addScaledVector(aim,-1.2)
   const safe=clampToWalkable(end,start)
   if(Math.hypot(safe.x-end.x,safe.z-end.z)>.02)continue
   end.y=ground(end.x,end.z)
   found=true
   break
  }
  if(!found)return 'Sem espaço para a saída da fenda'
  sink.copy(center).addScaledVector(aim,-.78)
  sink.y=floor(sink)
  path.anchor(source,1,center,0)
  impact.anchor(center,.81,undefined,-.028)
  beat=0
  ms=duration
  time=0
  move(start.x,start.z,yaw)
  fx.visible=true
  sound.begin(ms)
  started=performance.now()
 }
 function cancel(force=false){
  if(time<0||(!force&&performance.now()-started>=ms*.19))return
  const arrived=time>=ms*.34
  const pos=arrived?end:start
  hero.position.copy(pos)
  hero.visible=true
  hero.rotation.y=arrived?heading:yaw
  move(pos.x,pos.z,hero.rotation.y)
  r.staff.scale.copy(scale)
  post.position.copy(center)
  post.rotation.x=post.rotation.z=0
  post.scale.y=1
  rig.flash.intensity=0
  rig.flash.color.set(0xffb300)
  fx.visible=false
  sound.stop()
  time=-1
 }
 function body(f:number){
  const [hip,lean,twist,x,y,z,pitch,brace]=poses.evaluate(f)
  const dive=ease(f,.17,.308),rise=ease(f,.34,.44)
  const airborne=Math.sin(pi*ease(f,.427,.62))
  const emerge=f>=.34
  hero.visible=f<.308||emerge
  if(!hero.visible)return
  if(!emerge){
   hero.rotation.y=yaw+.36*Math.sin(pi*dive)
   hero.position.lerpVectors(start,source,dive)
   hero.position.y+=.43*Math.sin(pi*dive)-1.76*ease(f,.237,.308)
  }else{
   hero.rotation.y=heading-2*pi*(1-rise)
   hero.position.copy(end).addScaledVector(aim,.25*(1-ease(f,.91,.99)))
   hero.position.y+=1.04*airborne-1.72*(1-rise)
  }
  r.hips.position.set(0,hip,0)
  r.hips.quaternion.identity()
  r.chest.rotation.set(lean,twist,-.12*airborne,'YXZ')
  r.head.rotation.set(-lean*.66,-twist*.78,0)
  const tuck=emerge?1-rise:Math.sin(pi*dive)
  const kneel=ease(f,.77,.85)-ease(f,.91,.98)
  r.backCoat.rotation.x+=.91*tuck+.58*airborne
  for(let i=0;i<2;i++){
   const side=i?1:-1
   const thigh=i?r.thighL:r.thighR,shin=i?r.shinL:r.shinR
   const zFoot=side*(.25+.12*ease(f,.535,.63)-.61*kneel)
   const dy=hip-.11
   const d=T.MathUtils.clamp(Math.hypot(zFoot,dy,.1),.105,.818)
   const fold=Math.max(tuck,airborne*(i?.94:.53))
   const angle=-Math.atan2(zFoot,dy)-Math.acos((.082+d*d)/(.92*d))
   thigh.rotation.set(T.MathUtils.lerp(angle,i?-1.85:-.78,fold),0,.19*side,'ZXY')
   shin.rotation.x=T.MathUtils.lerp(pi-Math.acos((.3412-d*d)/.3312),2.05,fold)
   feet[i].quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert()
  }
  goal.set(x,y,z).applyQuaternion(hero.quaternion).add(hero.position)
  rig.arm(r.upperArmR,r.forearmR,goal,-1,1)
  r.staff.getWorldPosition(hand)
  axis.set(0,Math.cos(pitch),Math.sin(pitch)).applyQuaternion(hero.quaternion)
  const plant=ease(f,.585,.62)-ease(f,.91,.955)
  if(plant>0){
   goal.copy(sink).sub(hand).normalize()
   axis.lerp(goal,plant).normalize()
  }
  r.forearmR.getWorldQuaternion(rot).invert()
  r.staff.quaternion.setFromUnitVectors(up,axis).premultiply(rot)
  r.staff.scale.setScalar(1.235)
  goal.copy(hand).addScaledVector(axis,-.29)
  rig.arm(r.upperArmL,r.forearmL,goal,1,brace)
  hook.copy(hand).addScaledVector(axis,.92)
  heel.position.copy(hand).addScaledVector(axis,-.75)
  heel.quaternion.setFromUnitVectors(up,axis)
  cuff.position.copy(r.staff.position)
  r.forearmL.localToWorld(cuff.position)
  r.forearmL.getWorldQuaternion(cuff.quaternion)
  cuff.rotateX(pi/2)
  cuff.scale.setScalar(.098)
  cuff.material.opacity=ease(f,.61,.7)*(1-ease(f,.82,.99))
 }
 function effects(f:number){
  const rush=ease(f,.62,.70)
  const collapse=ease(f,.635,.7)-ease(f,.702,.815)
  const fade=1-ease(f,.88,1)
  const open=ease(f,.088,.126)
  const emerge=ease(f,.296,.375)
  entry.position.lerpVectors(source,center,rush)
  entry.position.y=floor(entry.position)+.006
  entry.visible=f>.096&&f<.7
  entry.scale.setScalar(.88*open*(1-.28*Math.sin(pi*ease(f,.25,.36))))
  exit.position.lerpVectors(sink,center,rush)
  exit.position.y=floor(exit.position)
  exit.visible=f>.296
  exit.scale.setScalar(emerge*(.94+.92*ease(f,.62,.71)))
  entry.material.uniforms.time.value=f
  exit.material.uniforms.time.value=-f
  exit.material.uniforms.scar.value=ease(f,.72,.84)
  exit.material.uniforms.fade.value=fade
  cut.visible=f>.391&&f<.543
  cut.material.uniforms.phase.value=(f-.391)/.152
  cut.rotation.y=heading-pi/2+.27
  cut.position.copy(end).addScaledVector(aim,.37)
  cut.position.y+=1.17
  const tether=f>=.44&&f<.7
  thread.visible=filament.visible=tether
  if(tether){
   goal.copy(hook).lerp(exit.position,ease(f,.51,.62))
   axis.subVectors(goal,entry.position)
   thread.scale.y=filament.scale.y=axis.length()
   thread.position.lerpVectors(entry.position,goal,.5)
   thread.position.y+=.045
   filament.position.copy(thread.position).y+=.045
   filament.position.x+=.028*aim.z
   filament.position.z-=.028*aim.x
   thread.quaternion.setFromUnitVectors(up,axis.normalize())
   filament.quaternion.copy(thread.quaternion)
  }
  sphere.visible=collapse>0
  sphere.position.copy(center).y=floor(center)+.09+collapse*.43
  sphere.scale.setScalar(.57*collapse)
  for(let i=0;i<2;i++){
   const ring=eclipses[i],wave=ripples[i]
   ring.visible=collapse>0
   ring.position.copy(sphere.position)
   ring.rotation.set(.64+i*1.67,heading+f*5,.6*i)
   ring.scale.setScalar(collapse*(.93+i*.16))
   const u=ease(f,.616+.044*i,.76+.06*i)
   wave.visible=u>0&&u<1
   wave.position.copy(exit.position).y+=.053
   wave.rotation.x=-pi/2
   wave.scale.setScalar(.23+1.26*u)
   wave.material.opacity=1-u*u
  }
  path.update((f-.62)*8.125,1.12)
  impact.update((f-.70)*5.9,1.65)
  embers.visible=f>.12&&f<.74
  for(let i=0;i<embers.count&&embers.visible;i++){
   const a=i*2.4+f*5,k=i*.738%1
   const hit=i>=12,u=ease(f,.44,.54)
   const d=hit?u*(.48+k*.65):.68+.2*k
   obj.position.copy(hit?center:entry.position)
   obj.position.x+=Math.sin(a)*d
   obj.position.z+=Math.cos(a)*d
   obj.position.y+=hit?1.1+u*(1.36+k-2.53*u):.06+k*.27
   const w=hit?.026*Math.sin(pi*u):.023*open*(1-ease(f,.64,.7))
   obj.scale.set(w,w*(hit?3:1),w)
   obj.rotation.set(a,0,a*.8)
   obj.updateMatrix()
   embers.setMatrixAt(i,obj.matrix)
  }
  embers.instanceMatrix.needsUpdate=embers.visible
  const flash=rig.flash
  flash.position.copy(f<.3?source:exit.position).y+=.73
  flash.color.set(0xff9237)
  flash.intensity=4*open*fade+11*Math.exp(-Math.abs(f-.44)*56)+31*Math.exp(-Math.abs(f-.70)*42)
 }
 function update(){
  time=performance.now()-started
  const f=Math.min(1,time/ms)
  body(f)
  effects(f)
  const kick=ease(f,.44,.473)-ease(f,.48,.615)
  const crush=ease(f,.70,.747)-ease(f,.91,1)
  post.position.y=center.y+kick*.23
  post.rotation.x=-kick*.39+crush*.47
  post.scale.y=1-.54*crush
  if(!beat&&f>=.44){
   if(post.visible)damage(30)
   beat=1
  }
  if(beat===1&&f>=.70){
   if(post.visible&&Math.hypot(center.x-post.position.x,center.z-post.position.z)<=1.5)damage(80)
   beat=2
  }
  if(f>=1)cancel(true)
 }
 return {begin,update,cancel,active:()=>time>=0,get time(){return time}}
}
