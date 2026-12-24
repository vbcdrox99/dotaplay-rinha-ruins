import * as T from 'three'
export const echoLight=0xff6520
import type {Slot} from './timing'

export const hits=[730,1100,1430,2070]
export const damageSteps=[20,25,25,40]
export const maxReach=16
export const vanish=300,appear=585
const ease=T.MathUtils.smoothstep
// Tempo do estudo em ms e tempo equivalente da base corporal compartilhada.
const clock=new T.LinearInterpolant(new Float32Array([0,430,...hits.slice(0,3),1740,2070,3000]),
 new Float32Array([0,458,667,760,875,1167,1458,3000]),1)
export function echoClock(t:number){return clock.evaluate(t)[0]}

// Torsão, punho e orientação da haste. As duas diagonais trocam a mão de apoio.
const track=[
 [0,.22,-.32,-.38,.82,-.24,-3,-.64,0],
 [275,.47,-.52,-.51,.88,.07,-1.85,-.35,.1],
 [430,.67,-.72,-.59,.95,-.18,-2.25,-.24,0],
 [606,.65,-.43,-.71,.91,.19,-1.49,-.1,0],
 [730,.48,.71,.01,1.03,.88,.04,0,0],
 [822,.34,.99,.46,1.24,.53,1.27,.12,.23],
 [960,.12,.63,.33,1.62,.45,.97,.77,.87],
 [1100,.49,.07,-.09,1.1,.8,-.11,-.07,1],
 [1220,.68,-.85,-.61,.69,.21,-1.05,-.55,.23],
 [1315,.36,-.66,-.49,1.56,.32,-1.06,.72,.6],
 [1430,.49,.47,.05,1.09,.87,.04,-.1,1],
 [1510,.5,.93,.46,.78,.52,.93,-.56,.51],
 [1610,.12,.51,.29,1.59,.49,.72,.64,1],
 [1740,-.22,.12,-.12,1.91,.04,.21,2.46,1],
 [1850,-.28,-.24,-.18,1.89,-.15,.18,2.88,1],
 [1950,.13,.03,-.07,1.77,.45,.08,1.57,1],
 [2020,.69,.4,-.07,1.09,.86,.07,.16,1],
 [2070,.98,.18,-.14,.64,.72,-.15,-.66,.8],
 [2180,1.18,-.21,-.59,.45,.28,-1.13,-.39,0],
 [2440,.88,-.33,-.67,.52,.01,-1.84,-.43,0],
 [2700,.4,-.36,-.46,.71,-.17,-2.53,-.58,0],
 [3000,.22,-.32,-.38,.82,-.24,-3,-.64,0]
]
export const echoPose=new T.CubicInterpolant(new Float32Array(track.map(k=>k[0])),
 new Float32Array(track.flatMap(k=>k.slice(1))),8)

export function echoes(scene:T.Scene,hero:T.Group){
 const group=new T.Group()
 scene.add(group)
 const ink=new T.Color(echoLight)
 const sources:T.Mesh[]=[]
 hero.traverse(o=>{if(o instanceof T.Mesh)sources.push(o)})
 // Cada eco guarda as matrizes da pose real e compartilha as malhas do herói.
 const copies=[125,238,605,957,1260,1430,1660].map((at,i)=>{
  const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{ink:{value:ink},fade:{value:0}},
   vertexShader:`varying float edge;varying vec3 world;
    void main(){
     vec4 v=modelViewMatrix*vec4(position,1.);
     world=(modelMatrix*vec4(position,1.)).xyz;
     edge=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(v.xyz))),2.);
     gl_Position=projectionMatrix*v;
    }`,
   fragmentShader:`uniform vec3 ink;uniform float fade;varying float edge;varying vec3 world;
    void main(){
     float grain=sin(world.y*47.+sin(world.x*9.+world.z*7.)*2.+fade*6.);
     float mask=smoothstep(-.8,.18,grain*.34+fade*1.8-.49);
     vec3 body=mix(vec3(.085,.105,.145),ink,.14+.31*edge);
     vec3 rim=mix(vec3(1.,.39,.09),vec3(1.,.92,.75),edge);
     gl_FragColor=vec4(mix(body,rim,smoothstep(.11,.72,edge)),mask*fade*(.54+.45*edge));
    }`
  })
  const clone=new T.Group()
  for(const src of sources){
   const mesh=new T.Mesh(src.geometry,material)
   mesh.matrixAutoUpdate=false
   clone.add(mesh)
  }
  group.add(clone)
  return {at,clone,material,captured:false,life:i<2?435:445}
 })
 // Crescentes curvos em torno do alvo, alinhados ao eixo de chegada.
 const cuts=new T.Group()
 group.add(cuts)
 const arcs=[0,.79,-.79,1.57].map((tilt,i)=>{
  const geo=new T.PlaneGeometry(1,1,64,1)
  const pos=geo.getAttribute('position')
  for(let k=0;k<=64;k++){
   const x=k/64,angle=(x-.5)*(i===0?4.7:3.62)
   const taper=.69*Math.pow(Math.sin(Math.PI*x),.65)
   for(let j=0;j<2;j++){
    const r=(i===3?1.75:1.39)+(.5-j)*taper*(i===3?1.16:.82)
    pos.setXYZ(k+65*j,Math.sin(angle)*r,(.5-j)*.47*taper,-Math.cos(angle)*r*.69)
   }
  }
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
   uniforms:{phase:{value:0}},
   vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 st;uniform float phase;
    void main(){
     float x=st.x,y=st.y;
     float f=phase*1.92-x;
     float gate=smoothstep(-.04,.06,f)*(1.-smoothstep(.12,.92,f));
     float grain=sin(21.*y+6.*x)+.5*sin(47.*y-13.*x)+.23*sin(76.*y+27.*x);
     float d=abs(y-.69+.048*grain);
     float head=exp(-abs(f-.09)*13.);
     float core=exp(-d*14.)*(.74+.63*head);
     float vein=exp(-abs(y-.28+.044*sin(x*12.))*43.);
     float glint=.5+.5*sin(32.*x-18.*phase+grain);
     vec3 c=vec3(1.,.28,.045)*(.68+.22*grain)*exp(-d*4.8)+vec3(1.,.86,.65)*(core+.64*glint*vein);
     float taper=smoothstep(.0,.15,min(x,1.-x))*smoothstep(.0,.16,min(y,1.-y));
     gl_FragColor=vec4(c,gate*taper);
    }`
  }))
  mesh.rotation.z=tilt
  if(i===1||i===3)mesh.scale.x=-1
  cuts.add(mesh)
  return mesh
 })
 const cross=new T.Mesh(new T.PlaneGeometry(3.78,3.38),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{ink:{value:ink},time:{value:0}},
  vertexShader:`varying vec2 p;
   void main(){
    p=uv*2.-1.;
    vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
    center.xy+=position.xy;
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`varying vec2 p;uniform float time;uniform vec3 ink;
   vec3 slash(vec2 v,float t,float dir){
    float x=v.x*dir, s=smoothstep(-.15,.14,t);
    float d=abs(v.y-.78*v.x+.06*sin(3.*v.x));
    float taper=max(.0,1.-x*x);
    float gate=(1.-smoothstep(s*2.-1.,s*2.-.84,x))*taper;
    float glow=exp(-d/.092);
    float core=exp(-d/(.009+.026*taper));
    float pulse=exp(-abs(x-2.*s+1.11)*12.)*(1.-smoothstep(.14,.24,t));
    float thread=exp(-abs(d-.072-.016*sin(x*23.))/.012);
    return gate*(vec3(1.,.27,.045)*(glow+.67*core)+vec3(1.,.91,.76)*core*(1.+pulse)
       +ink*thread*(.46+.34*sin(34.*x-t*17.)));
   }
   void main(){
    float f=exp(-abs(time-2.07)*10.);
    vec3 c=slash(p,time-1.1,-1.)+slash(vec2(p.x,-p.y),time-1.43,1.);
    c*=1.08-.69*smoothstep(1.55,1.81,time)+1.28*f;
    float fracture=smoothstep(2.08,2.37,time);
    float chips=.09*sin(57.*p.x+11.*p.y)+.047*sin(94.*p.y);
    c*=1.-smoothstep(.0,.12,fracture-abs(p.x)*.89+chips*smoothstep(0.,.18,fracture));
    float r=length(p);
    float front=.08+.83*(1.-exp(-max(0.,time-2.07)*8.));
    float shock=exp(-abs(r-front)*42.)*smoothstep(2.06,2.12,time);
    c+=vec3(1.,.44,.16)*shock*(.24+abs(p.x*p.y)*2.);
    c+=ink*f*(exp(-abs(p.x)*68.)+exp(-r*5.))*(1.-smoothstep(.54,1.,r));
    c+=vec3(1.,.68,.24)*f*(exp(-length(p)*5.)+exp(-abs(p.y)*75.)*(1.-abs(p.x)));
    gl_FragColor=vec4(c,1.-smoothstep(2.18,2.44,time));
   }`
 }))
 group.add(cross)
 const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending
 }),16)
 shards.frustumCulled=false
 group.add(shards)
 const obj=new T.Object3D()
 const side=new T.Vector3(),ray=new T.Vector3()
 const split=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending
 }),24)
 split.frustumCulled=false
 group.add(split)
 const departure=new T.Vector3(),arrival=new T.Vector3()
 const direction=new T.Vector3(),axis=new T.Vector3(0,1,0)
 function blink(t:number){
  const entering=t>440
  const f=entering?(t-455)/335:(t-100)/350
  split.visible=f>0&&f<1
  if(!split.visible)return
  const anchor=entering?arrival:departure
  for(let i=0;i<split.count;i++){
   const seed=(i*.3171)%1,a=i*2.4
   const phase=ease(f,seed*.33,.72+seed*.28)
   const dist=entering?1-phase:phase
   const w=Math.sin(Math.PI*phase)
   obj.position.copy(anchor).addScaledVector(direction,(entering?-1:1)*dist*(.42+1.3*seed))
   obj.position.addScaledVector(side,Math.cos(a)*(.17+.52*dist))
   obj.position.y+=.15+1.42*(i*.7381%1)+Math.sin(a)*dist*.4
   obj.quaternion.setFromUnitVectors(axis,direction)
   obj.scale.set(.021*w,(.18+seed*.57)*w,.018*w)
   obj.updateMatrix()
   split.setMatrixAt(i,obj.matrix)
  }
  split.instanceMatrix.needsUpdate=true
 }
 function reset(){
  group.visible=false
  for(const c of copies){c.captured=false;c.clone.visible=false}
 }
 reset()
 function start(_slot:Slot,pos:T.Vector3,forward:T.Vector3,from:T.Vector3,to:T.Vector3){
  reset()
  group.visible=true

  departure.copy(from)
  arrival.copy(to)
  direction.subVectors(to,from).setY(0).normalize()
  if(direction.lengthSq()<.01)direction.copy(forward)
  for(let i=0;i<split.count;i++)split.setColorAt(i,i%6?ink:new T.Color(0xffe9ad))
  split.instanceColor!.needsUpdate=true
  side.set(forward.z,0,-forward.x)
  cuts.position.copy(pos).y+=1.12
  cuts.rotation.y=Math.atan2(forward.x,forward.z)
  cross.position.copy(pos).y+=1.07
  cross.position.addScaledVector(forward,-.53)
  for(let i=0;i<shards.count;i++)shards.setColorAt(i,i%5?new T.Color(i%2?0xff6520:0xffddb0):ink)
  shards.instanceColor!.needsUpdate=true
 }
 function update(t:number){
  blink(t)
  hero.updateWorldMatrix(true,true)
  for(const c of copies){
   const u=(t-c.at)/c.life
   c.clone.visible=u>=0&&u<1&&(c.captured||hero.visible)
   if(!c.clone.visible)continue
   if(!c.captured){
    c.clone.children.forEach((mesh,i)=>{mesh.matrix.copy(sources[i].matrixWorld);mesh.matrixWorldNeedsUpdate=true})
    c.captured=true
   }
   c.clone.position.copy(c.at<vanish?direction:side).multiplyScalar((c.at<1100?-1:1)*u*.66)
   c.material.uniforms.fade.value=.86*(1-ease(u,.08,1))
  }
  arcs.forEach((arc,i)=>{
   const phase=(t-hits[i]+(i===3?226:170))/(i===3?562:441)
   arc.visible=phase>0&&phase<1
   arc.material.uniforms.phase.value=phase
  })
  cross.visible=t>=950&&t<2440
  cross.material.uniforms.time.value=t/1000
  const u=(t-2070)/930
  shards.visible=u>=0
  if(u<0)return
  // O X se rompe ao longo das duas diagonais, desacelerando no ar.
  for(let i=0;i<shards.count;i++){
   const seed=i*.373%1, arm=i%4
   const x=arm%2?1:-1,y=arm<2?1:-1
   const travel=Math.max(0,u-.16*seed)
   const d=.1+.66*seed+(.73+.36*seed)*(1-Math.exp(-travel*6))
   obj.position.copy(cross.position).addScaledVector(side,x*d)
   obj.position.addScaledVector(direction,(seed-.5)*d*.78)
   obj.position.y+=y*d*.74-.87*travel*travel
   const w=(.013+.02*seed)*ease(travel,0,.034)*(1-ease(travel,.16,.78))
   obj.scale.set(w,w*(5+seed*6),w*.55)
   obj.quaternion.setFromUnitVectors(axis,ray.copy(side).multiplyScalar(x).setY(y*.74-u).normalize())
   obj.updateMatrix()
   shards.setMatrixAt(i,obj.matrix)
  }
  shards.instanceMatrix.needsUpdate=true
 }
 return {start,reset,update}
}
