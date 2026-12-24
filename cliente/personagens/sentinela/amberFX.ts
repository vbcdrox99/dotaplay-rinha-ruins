import {comicFX} from './comicFX'
import {appear,hits,echoLight} from './echo'
import {vidFX} from './vidFX'
import {vid,type Slot} from './timing'

import * as T from 'three'
import type {CageRig} from './cageTypes'

const ease=T.MathUtils.smoothstep
const vertexShader=`
 varying vec2 st;
 void main(){
  st=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const colors=`
 varying vec2 st;
 uniform float age;
 uniform vec3 accent;
 vec3 tint(vec3 original){return accent.r<0.?original:accent;}
 vec3 glint(vec3 original){return accent.r<0.?original:mix(accent,vec3(1.),.58);}
 vec3 gold=vec3(1.,.45,.003),white=vec3(1.,.92,.52);
 float line(float d,float w){return exp(-abs(d)/w);}
`
function surface(accent:T.Vector3,geo:T.BufferGeometry,fragment:string){
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
  blending:T.AdditiveBlending,vertexShader,fragmentShader:colors+fragment,uniforms:{accent:{value:accent},age:{value:0}}
 })
 const mesh=new T.Mesh(geo,material)
 mesh.frustumCulled=false
 return mesh
}

export function amberFX(scene:T.Scene,r:CageRig){
 const root=new T.Group()
 scene.add(root)
 const accent=new T.Vector3(-1,0,0)
 const make=surface.bind(null,accent)
 const movie=vidFX(root,make)
 // Espiral aberta na subida, filamentos e nucleo de luz na queda.
 const spiral=make(new T.CylinderGeometry(.55,1,1,56,10,true).translate(0,.5,0),`
 void main(){
  float u=st.x,v=st.y;
  float wave=fract(2.*u-2.25*v+age*2.7+.04*sin(v*11.+age*17.));
  float d=abs(wave-.5);
  float w=.021+.011*sin(6.283185*u+age*16.);
  float mask=smoothstep(0.,.15,v)*(1.-smoothstep(.69,1.,v));
  float pulse=pow(.5+.5*cos(v*19.-age*23.),4.);
  vec3 c=accent*(line(d,w)+.14*line(d,.11)+pulse*line(d-.09-.024*sin(v*31.),.012));
  c+=glint(white)*line(d,.008)*(.42+.58*pulse);
  gl_FragColor=vec4(c,mask*(1.-smoothstep(1.,1.24,age)));
 }`)
 const lance=make(new T.CylinderGeometry(.09,.024,1,12,1,true).translate(0,.5,0),`
 void main(){
  gl_FragColor=vec4(white+gold,.87*(1.-smoothstep(.32,1.,st.y))*(1.-smoothstep(1.,1.17,age)));
 }`)
 // O impulso nasce em cunhas ascendentes e volta como uma coluna de impacto.
 const jet=make(new T.CylinderGeometry(.98,.19,1,72,1,true).translate(0,.5,0),`
 void main(){
  float x=st.x*6.283185,y=st.y;
  float peak=pow(.5+.5*cos(9.*x+.38*sin(4.*y)),4.);
  float cut=.21+.58*peak+.15*sin(4.*x+age*8.);
  float edge=smoothstep(0.,.045,cut-y);
  float strands=pow(.5+.5*cos(23.*x+2.*sin(y*7.-age*14.)),5.);
  vec3 c=mix(glint(white),accent,smoothstep(.01,.5,y))*edge*(.24+.76*strands);
  c+=gold*line(y-cut,.014)*peak;
  gl_FragColor=vec4(c,(1.-y)*(.5+.5*peak));
 }`)
 const pillar=make(new T.CylinderGeometry(.39,.89,1,64,1,true).translate(0,.5,0),`
 void main(){
  float a=st.x*6.283185,y=st.y;
  float band=abs(sin(6.*a+.39*sin(3.*a+7.*y-age*8.)));
  float h=.62+.31*cos(a*5.+age*4.);
  float flow=y*22.-age*38.+3.*sin(7.*a);
  float fleck=pow(.5+.5*cos(flow),6.);
  vec3 c=accent*(line(band,.14)+fleck*line(band-.32,.06));
  c+=glint(white)*line(band,.044)+gold*fleck*line(band,.09);
  gl_FragColor=vec4(c,(1.-smoothstep(h-.27,h,y))*(1.-smoothstep(.15,.64,age)));
 }`)
 root.add(spiral,lance,jet,pillar)
 function plunge(t:number,origin:T.Vector3,impact:T.Vector3,jump:boolean){
  const f=(t-vid.takeoff)/(vid.impact-vid.takeoff)
  const lift=ease(t,95,vid.takeoff)
  jet.visible=jump&&t>90&&t<1080
  if(jet.visible){
   jet.position.copy(startPos)
   jet.position.y=Math.max(.04,startPos.y)
   const width=(.18+.48*lift)*(1-ease(t,vid.takeoff,1080))
   jet.scale.set(width,.095+lift*.49+ease(t,670,930)*1.04,width)
   jet.material.uniforms.age.value=t/1000
  }
  const elapsed=(t-vid.impact)/1000
  pillar.visible=jump&&elapsed>=0&&elapsed<.64
  if(pillar.visible){
   pillar.position.copy(impact)
   const width=.32+ease(elapsed,0,.43)*.62
   pillar.scale.set(width,.75+1.82*ease(elapsed,0,.115)-1.4*ease(elapsed,.16,.64),width)
   pillar.material.uniforms.age.value=elapsed
  }
  spiral.visible=jump&&f>-.09&&f<1.24
  lance.visible=jump&&f>.67&&f<1.17
  if(!spiral.visible)return
  const h=ease(f,-.09,.24)
  const width=.14+h*.41+.14*Math.sin(f*3.14)+.55*ease(f,1,1.24)
  spiral.position.copy(f>=1?impact:origin)
  spiral.scale.set(width,.3+h*2.84-2.13*ease(f,.86,1.24),width)
  spiral.material.uniforms.age.value=f
  lance.position.copy(impact)
  lance.scale.set(.54,3.2*ease(f,.67,.88),.54)
  lance.material.uniforms.age.value=f
 }
 const samples=64
 const strip=new T.PlaneGeometry(1,1,samples,1)
 const ribbon=make(strip,`
  void main(){
   float x=st.x,y=st.y;
   float d=y-.53+.024*sin(x*29.)+.014*sin(x*59.);
   float w=.03+.18*sin(3.14159*x);
   vec3 c=gold*(line(d,w)+.29*line(d,.31));
   c+=white*(line(d,.017)+.52*line(d+.13*x,.008));
   c+=(accent.r<0.?vec3(.31,.001,.66):accent*.67)*(.74*line(d-.24+.04*sin(x*12.),.018)+.2*line(d+.37,.04));
   c+=gold*.5*line(d+.22+.04*cos(x*19.),.009);
   gl_FragColor=vec4(c,age*smoothstep(0.,.43,x)*smoothstep(0.,.1,min(y,1.-y)));
  }`)
 const ink=comicFX(root,strip)
 const positions=strip.getAttribute('position')
 const points=Array.from({length:samples+1},()=>new T.Vector3())
 const axes=points.map(()=>new T.Vector3())
 const stamps=new Float32Array(samples+1)
 const p=new T.Vector3(),v=new T.Vector3()
 function trail(t:number,tip:T.Vector3,grip:T.Vector3,width=.92,lifetime=370){
  if(stamps[0]<0){
   for(const q of points)q.copy(tip)
  }
  for(let i=samples;i>0;i--){
   points[i].copy(points[i-1])
   axes[i].copy(axes[i-1])
   stamps[i]=stamps[i-1]
  }
  points[0].copy(tip)
  axes[0].subVectors(tip,grip).normalize()
  stamps[0]=t
  for(let i=0;i<=samples;i++){
   const a=stamps[i]<0?0:Math.max(0,1-(t-stamps[i])/lifetime)
   const j=samples-i
   for(let row=0;row<2;row++){
    const k=j+(samples+1)*row
    p.copy(points[i]).addScaledVector(axes[i],(row===0?1:-1)*width*Math.sqrt(a))
    positions.setXYZ(k,p.x,p.y,p.z)
    strip.attributes.uv.setX(k,a)
   }
  }
  positions.needsUpdate=true
  strip.attributes.uv.needsUpdate=true
  ribbon.material.uniforms.age.value=1.32*ease(t,355,535)*(1-ease(t,vid.impact,1680))
 }
 // O plano acompanha a direção do golpe e a altura do chão.
 // Evita recompilar os materiais da gruta na primeira ativação.
 const flash=new T.PointLight(0xffb300,0,5)
 scene.add(flash)
 const halo=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xff9a18}))
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d')!
 const grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#fff')
 grad.addColorStop(.13,'#ffffffad')
 grad.addColorStop(.47,'#ffffff30')
 grad.addColorStop(1,'#ffffff00')
 ctx.fillStyle=grad
 ctx.fillRect(0,0,128,128)
 halo.material.map=new T.CanvasTexture(canvas)
 const haze=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
  color:0x772a9c,transparent:true,map:halo.material.map,depthWrite:false,side:T.DoubleSide
 }),14)
 haze.frustumCulled=false
 root.add(haze)
 const count=108
 const shards=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.89,depthWrite:false}),count)
 shards.frustumCulled=false
 const shard=new T.Object3D(),up=new T.Vector3(0,1,0)
 const shardColor=new T.Color()
 for(let i=0;i<count;i++)shards.setColorAt(i,shardColor)
 const bolts=new T.BufferGeometry()
 const data=new T.BufferAttribute(new Float32Array(6*14*2*3),3)
 bolts.setAttribute('position',data)
 const arcs=new T.LineSegments(bolts,new T.LineBasicMaterial({color:0xd28aff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 arcs.frustumCulled=false
 root.add(ribbon,halo,shards,arcs)
 const blade=r.staff.children.find(o=>o instanceof T.Mesh) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
 const hot=blade.material.clone()
 hot.emissive.set(0xff7d05)
 const base=blade.material
 function reset(){
  stamps.fill(-1)
  movie.show(false)
  ink.show(false)
  root.visible=false
  blade.material=base
  flash.color.set(0xffb300)
  flash.intensity=0
 }
 reset()
 const startPos=new T.Vector3()
 function palette(slot:Slot,comic:boolean,jump:boolean){
  const jade=slot===2&&!jump, original=slot===1
  if(jump)accent.set(1,.32,.065)
  else if(original)accent.set(-1,0,0)
  else if(jade)accent.set(.01,.86,.56)
  else accent.set(1,.083,.017)
  arcs.material.color.set(original?0xd28aff:jade?0x8affdf:0xff9062)
  haze.count=comic?9:14
  haze.material.color.set(jump?0x73665a:comic?0xb49779:original?0x772a9c:jade?0x126c61:0x9e341b)
  const spark=new T.Color(comic?0xff5920:original?0xb33eff:jade?0x1be9af:0xff4b1e)
  for(let i=0;i<count;i++){
   const tone=jump?(i%3?0xd17b42:0xffdfb0):(i%3?0xffb300:i%2?0xff9020:0xffec91)
   shards.setColorAt(i,i%4===0?spark:shardColor.set(tone))
  }
  shards.instanceColor!.needsUpdate=true
 }
 function anchorGround(impact:T.Vector3,start:T.Vector3,jump:boolean){
  startPos.copy(start)
  movie.anchor(start,impact,jump)
 }
 function update(t:number,tip:T.Vector3,grip:T.Vector3,impact:T.Vector3,origin:T.Vector3,jump:boolean,comboTime=-1,comic=false){
  root.visible=true
  plunge(t,origin,impact,jump)
  if(comboTime>=0){
   // Não ligar por uma fita dois pontos separados por teleporte.
   movie.show(false)
   arcs.visible=haze.visible=shards.visible=halo.visible=false
   flash.color.set(echoLight)
   accent.set(1,.23,.041)
   const c=comboTime
   if(c<appear){
    stamps.fill(-1)
    ribbon.visible=false
    flash.intensity=0
    blade.material=base
    return
   }
   trail(c,tip,grip,.51,255)
   ribbon.visible=c<2260
   ribbon.material.uniforms.age.value=ease(c,appear,680)*(1-.58*ease(c,850,1040)+.52*ease(c,1780,1920))*(1-ease(c,2070,2260))
   const hit=Math.exp(-Math.abs(c-2070)*.01)
   const pulse=Math.max(hit,.48*Math.exp(-Math.min(Math.abs(c-hits[0]),Math.abs(c-hits[1]),Math.abs(c-hits[2]))*.024))
   blade.material=hot
   hot.emissiveIntensity=(.33+pulse)*(1-ease(c,2220,2870))
   flash.position.copy(impact)
   flash.position.y+=1
   flash.intensity=12*pulse
   return
  }
  ribbon.visible=true
  trail(t,tip,grip,jump?.43:undefined,jump?245:undefined)
  if(jump)ribbon.material.uniforms.age.value*=ease(t,vid.takeoff,1100)
  renderVideo(t,tip,impact,origin,jump,comic)
 }
 // Reusa as instâncias do Eclipse. A emissão segue a lâmina e depois o piso.
 function atmosphere(t:number,impact:T.Vector3,elapsed:number){
  const hit=elapsed>=0
  haze.visible=hit&&elapsed<1.15
  if(haze.visible){
   haze.material.opacity=.58*ease(elapsed,0,.16)*(1-ease(elapsed,.24,1.15))
   for(let i=0;i<haze.count;i++){
    const a=i*2.4,k=i*.379%1
    const d=.26+(1.17+.56*k)*(1-Math.exp(-elapsed*5))
    shard.position.copy(impact)
    shard.position.x+=Math.cos(a)*d
    shard.position.z+=Math.sin(a)*d
    shard.position.y+=.09+elapsed*(.14+.26*k)
    shard.rotation.set(-1.1,a,0)
    shard.scale.set(1.36+elapsed,.73+elapsed*1.12,1)
    shard.updateMatrix()
    haze.setMatrixAt(i,shard.matrix)
   }
   haze.instanceMatrix.needsUpdate=true
  }
  shards.visible=t>420&&elapsed<1.48
  if(!shards.visible)return
  shards.count=hit?32:18
  for(let i=0;i<shards.count;i++){
   const k=i*.618%1,a=i*2.4,s=i*.371%1
   let fade:number
   if(hit){
    const u=Math.max(0,elapsed-.5*k)
    const d=.28+s*.73+u*(.38+k*.6)
    shard.position.copy(impact)
    shard.position.x+=Math.cos(a)*d+.18*u*u
    shard.position.z+=Math.sin(a)*d
    shard.position.y+=.06+u*(.63+1.52*s-.42*u)
    v.set(Math.cos(a)*.4,.8+s,Math.sin(a)*.4)
    fade=ease(u,0,.075)*(1-ease(u,.37,.76+.21*s))
   }else{
    // Amostra o rastro pelo tempo, independentemente da taxa de quadros.
    const u=(t*.0027+k)%1
    let n=0
    while(n<samples&&stamps[n+1]>=t-u*340)n++
    v.subVectors(points[n],points[Math.min(samples,n+1)])
    if(v.lengthSq()<.0001)v.copy(up)
    shard.position.copy(points[n])
    shard.position.x+=Math.cos(a)*u*.46
    shard.position.z+=Math.sin(a)*u*.46
    shard.position.y+=u*(s-.42)
    fade=ease(t,420,590)*(1-u)*(1-ease(t,vid.impact-100,vid.impact))
   }
   shard.quaternion.setFromUnitVectors(up,v.normalize())
   const w=fade*(.024+.024*s)
   shard.scale.set(w,w*(hit?1.52:3.2),w)
   shard.updateMatrix()
   shards.setMatrixAt(i,shard.matrix)
  }
  shards.instanceMatrix.needsUpdate=true
 }
 function renderVideo(t:number,tip:T.Vector3,impact:T.Vector3,origin:T.Vector3,jump:boolean,comic:boolean){
  const elapsed=(t-vid.impact)/1000, slam=elapsed>=0
  const heat=ease(t,28,245)*(1-ease(t,vid.guard,vid.end))
  const swing=ease(t,340,535)*(1-ease(t,vid.impact,1620))
  const burst=slam?Math.exp(-elapsed*5):0
  const embers=1-ease(t,2330,vid.end)
  blade.material=hot
  hot.emissiveIntensity=heat*.39+swing*.52+.69*burst
  halo.visible=!jump
  halo.position.copy(slam&&t<vid.recover?impact:tip)
  halo.position.y+=.07
  halo.scale.setScalar(.79+.53*swing+3.6*burst)
  halo.material.opacity=.77*heat+burst
  flash.position.copy(halo.position)
  flash.position.y+=.52
  flash.intensity=1.6*heat+2.6*swing+19*burst
  if(jump){
   flash.color.set(0xff8039)
   flash.intensity*=.42
  }
  if(comic){
   ink.update(t,tip,impact,origin)
   ribbon.visible=halo.visible=arcs.visible=false
   flash.intensity*=.87
   flash.color.set(0xff6520)
   atmosphere(t,impact,elapsed)
   return
  }
  movie.update(t,jump)
  if(jump&&!slam){
   flash.position.copy(t<vid.takeoff?startPos:impact)
   flash.position.y+=.55
   flash.intensity=5*ease(t,90,vid.takeoff)*(1-ease(t,vid.takeoff,1120))+8*ease(t,1300,vid.impact)
  }
  arcs.visible=!jump&&t>595&&t<1810
  if(arcs.visible){
   arcs.material.opacity=ease(t,595,745)*(1-ease(t,1550,1810))
   let k=0
   for(let i=0;i<6;i++){
    const angle=i*2.4
    const tether=i<2&&!slam
    p.copy(slam?impact:tether?origin:tip)
    if(tether)p.y+=.81+ease(t,vid.takeoff,vid.apex)
    for(let j=1;j<=14;j++){
     data.setXYZ(k++,p.x,p.y,p.z)
     const f=j/14
     const noise=Math.sin(i*6.83+j*j*.41+Math.floor(t/53))*(tether||slam?.105:.042)
     if(tether){
      p.lerpVectors(origin,startPos,f)
      p.y+=(.81+ease(t,vid.takeoff,vid.apex))*(1-f)+noise+.28*Math.sin(f*4+i)
      p.x+=noise+.37*(i-.5)
      p.z+=noise
     }else{
      p.copy(slam?impact:tip)
      const span=f*(slam?1.76:.44)
      p.x+=Math.cos(angle)*span+noise
      p.z+=Math.sin(angle)*span-noise
      p.y+=noise+f*(slam?(i===0?3.14:.26+.15*i):.23*Math.sin(7*i))
     }
     data.setXYZ(k++,p.x,p.y,p.z)
    }
   }
   data.needsUpdate=true
  }
  haze.visible=slam&&jump
  if(slam){
   haze.material.opacity=.29*ease(elapsed,0,.18)*(1-ease(elapsed,.31,1.08))
   for(let i=0;i<haze.count;i++){
    const a=i*2.4,dist=.24+(.66+.51*(i*.618%1))*ease(elapsed,0,.58)
    shard.position.copy(impact)
    shard.position.x+=Math.sin(a)*dist
    shard.position.z+=Math.cos(a)*dist
    shard.position.y+=.07+elapsed*(.23+.17*(i%3))
    shard.rotation.set(-.6,a+.4,0)
    shard.scale.setScalar(.54+elapsed*.51)
    shard.updateMatrix()
    haze.setMatrixAt(i,shard.matrix)
   }
   haze.instanceMatrix.needsUpdate=true
  }
  shards.visible=!jump||slam
  shards.count=jump?32:slam?count:48
  for(let i=0;i<shards.count;i++){
   const seed=i*.34673%1,a=i*2.4+.22*Math.sin(i*8.27)
   const spike=slam&&jump&&i%8===1
   const u=slam?Math.max(0,elapsed-(i*.7291%1)*.19):(t*.0023+seed)%1
   const spread=spike?u*3.5:u*(.52+(i*.4271%1)*(jump?1.26:2.23))
   v.set(Math.sin(a),.52+seed,Math.cos(a))
   let fade=heat*(1-u)
   if(slam){
    shard.position.copy(impact).addScaledVector(v,spread)
    const speed=jump?2.6+seed*3.2:3.92+seed*4.34
    shard.position.y=u*(speed-5.7*u)+impact.y
    fade=ease(u,0,.036)*(1-ease(u,spike?.12:.45,spike?.36:1.34))*embers
    if(jump)fade*=1-ease(u,speed/5.7-.12,speed/5.7)
    v.y=jump?speed-11.4*u:2-4*u
   }else{
    // Centelhas nascem no caminho já percorrido pelo gume.
    let n=0
    while(n<samples&&stamps[n+1]>=t-u*260&&stamps[n+1]>=0)n++
    shard.position.copy(stamps[n]>=0?points[n]:tip).addScaledVector(v,u*.38)
    shard.position.y-=u*u*.64
   }
   shard.quaternion.setFromUnitVectors(up,v.normalize())
   const width=fade*(spike?.016:jump?.011:.022)
   shard.scale.set(width,fade*(spike?.09+seed*.11:jump?.055:.095),width)
   shard.updateMatrix()
   shards.setMatrixAt(i,shard.matrix)
  }
  shards.instanceMatrix.needsUpdate=true
 }
 // O primeiro quadro aquece os programas de GPU fora da área visível.
 // Isso inclui o material da fissura, usado somente ao atingir o solo.
 function prime(){
  root.visible=true
  ink.show(true)
  movie.show(true)
  root.position.y=-1000
  halo.frustumCulled=false
  return ()=>{
   root.position.y=0
   halo.frustumCulled=true
   reset()
  }
 }
 return {palette,reset,update,prime,anchorGround,flash}
}
