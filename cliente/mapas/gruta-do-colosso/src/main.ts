import * as T from 'three'
import './model'
import {scene,roof,put} from './form'
import * as terrain from './scene/buildTerrain'
import {alchemist} from '../../../personagens/sentinela/alchemist'
import {configureTerrain} from '../../../personagens/sentinela/terreno'
import {createCameraSystem} from './engine/camera'
import {installSkills} from '../../../personagens/sentinela/skills'
const render=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:false})
document.body.append(render.domElement)
import {finish} from './finish'
const draw=finish(render)
render.shadowMap.enabled=true
render.shadowMap.type=T.PCFShadowMap
const floor=put(terrain.basin,[0,0,0],0x838383,scene)
const water=put(new T.PlaneGeometry(60,60).rotateX(-Math.PI/2),[0,0,0],0x929292,scene)
water.castShadow=false
const key=new T.DirectionalLight(0xffffff,2.5),sky=new T.HemisphereLight(0xffffff,0x999999,1.35)
key.castShadow=true
key.shadow.mapSize.set(2048,2048)
Object.assign(key.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:.5,far:85})
key.shadow.normalBias=.027;key.shadow.bias=-.00015
scene.add(key,sky);key.shadow.camera.updateProjectionMatrix()
roof.traverse(o=>o.castShadow=false)
const bounce={value:new T.Color()}
const shaft=new T.PointLight(0xfffada,160,17,2)
shaft.position.set(.4,12.8,-6.1);scene.add(shaft)
import {shade} from './shade'
import {banks} from './banks'
import {horizon,air} from './air'
import {understory} from './understory'
horizon();banks();understory();roof.traverse(o=>o.castShadow=false);shade(bounce)
import {sets} from './sets'
sets()
import {pool} from './pool'
scene.remove(water);const lake=pool();scene.add(lake)
import {flow} from './flow'
const animate=flow()
const haze=air()
const cam=createCameraSystem(render.domElement,floor,undefined,{terrain}),ref=new T.PerspectiveCamera(40,16/9,.1,150)
ref.position.set(.31,3.43,17.65);ref.rotation.x=.062
async function start(){
 configureTerrain(terrain,floor)
 const team=await alchemist(scene),hero=team.actor
 const q=new URLSearchParams(location.search)
 let view=q.has('vista'),light=q.has('night')?2:q.has('sunset')?1:0
 const spells=installSkills(scene,cam.camera,hero,team.rig,()=>!view,cam.setPoseDirect)
 const el=(id:string)=>document.getElementById(id)!
 const quality=el('quality') as HTMLSelectElement
 function lighting(i:number){
  light=i%3
  el('light').textContent=['Dia','Entardecer','Noite'][light]
  key.position.set(...([[-5,29,2],[-21,12,-8],[8,16,-17]][light] as [number,number,number]))
  key.intensity=[3.65*.84,2.8*.89,1.9*.98][light]
  sky.intensity=[.81*.68,.68*1.08,.56*1.26][light]
  key.color.set([0xfff4dc,0xffb475,0x99d7ff][light])
  sky.color.set([0xbaccdf,0xb6bfe0,0x9cb1d0][light])
  sky.groundColor.set(0x64717b)
  bounce.value.set([0x8fa8b9,0xbea899,0x8197b2][light])
  shaft.color.set([0xffdfa9,0xffc28e,0xbad1f1][light])
  shaft.intensity=[210*1.22,116*1.13,61*1.04][light]
  const waterMaterial=lake.material as T.ShaderMaterial
  waterMaterial.uniforms.skyTint.value.set([0xffffff,0xffceae,0x6383ae][light])
  const bg=[0x596d80,0x796569,0x28374d][light]
  scene.background=new T.Color(bg);scene.fog=new T.Fog(bg,20,55)
 }
 function resize(){
  render.setPixelRatio(Math.min(devicePixelRatio,1.5)*[1,.8,.6][quality.selectedIndex])
  const size=[768,512,288][quality.selectedIndex]
  lake.getRenderTarget().setSize(size,Math.round(size*2/3))
  render.setSize(innerWidth,innerHeight);cam.resize(innerWidth,innerHeight)
 }
 quality.onchange=resize;window.onresize=resize;resize()
 function mode(pan:boolean,inspect=false){
  spells.cancel(true);cam.stopMovement();cam.setInspectMode(inspect);view=pan
 }
 el('portrait').onclick=()=>{
  mode(false,true)
  const eye=cam.camera.position
  const angle=cam.facingAngle-.79
  const distance=3.5/Math.min(1,cam.camera.aspect)
  eye.copy(cam.targetPosition)
  eye.x+=Math.sin(angle)*distance
  eye.z+=Math.cos(angle)*distance
  eye.y+=1.42
 }
 el('portrait').title=team.triangles+' triângulos'
 el('vista').onclick=()=>mode(true)
 el('iso').onclick=()=>mode(false)
 el('tab').onclick=()=>mode(false,!cam.isInspectMode)
 el('light').onclick=()=>lighting(light+1)
 document.body.classList.toggle('clean',q.has('foto'))
 addEventListener('keydown',e=>{
  if(e.repeat)return
  if(e.code==='Tab'){e.preventDefault();mode(false,!cam.isInspectMode)}
  if(e.code==='KeyN')lighting(light+1)
  if(e.code==='KeyP')mode(!view)
  if(e.code==='KeyH')document.body.classList.toggle('clean')

  if(e.code==='KeyR'){mode(false);cam.resetTarget()}
  if(view&&/^(Key[WASD]|Arrow)/.test(e.code))mode(false)
 },true)
 render.domElement.addEventListener('pointerdown',e=>{if(view&&e.button===2)mode(false)},true)
 let last=performance.now(),start=last+1800,count=0,measure=0
 const outerColor=new T.Color(0x101b20)
 const samples:number[]=[]
 lighting(light)
 const fmt=new Intl.NumberFormat('pt-BR')
 let nextStats=0
 let warmup=true
 el('measure').onclick=()=>{measure=performance.now()+1000;samples.length=0;el('measure').textContent='Aquecendo'}
 const uniforms=(lake.material as T.ShaderMaterial).uniforms
 let time=0,stepTime=-1,foot=0
 function frame(now:number){
  const ms=now-last,dt=Math.min(.1,ms/1000);last=now
  time+=dt
  if(!view){
  const steps=Math.ceil(dt/.016)||1
  for(let j=0;j<steps;j++)cam.update(spells.active()?0:dt/steps)
  }
  uniforms.time.value=time;animate(time,light,quality.selectedIndex)
  hero.position.copy(cam.targetPosition)
  team.lift.value=(view?.12:cam.isInspectMode?.19:.51)*[1,.88,.6][light]
  el('iso').classList.toggle('active',!view&&!cam.isInspectMode)
  el('vista').classList.toggle('active',view)
  el('tab').classList.toggle('active',cam.isInspectMode);hero.rotation.y=cam.facingAngle
  if(cam.currentSpeed>.25&&hero.position.y<0&&time-stepTime>(cam.sprinting?.19:.32)){
  uniforms.wake.value[foot%6].set(hero.position.x+(foot%2?.12:-.12),hero.position.z,time)
  foot++;stepTime=time
  }
  team.animator.update(dt,time,cam.currentSpeed,false,cam.turnRate);spells.update(dt)
  haze(light,view||cam.camera.position.y<6,cam.isInspectMode?T.MathUtils.smoothstep(cam.camera.position.distanceTo(hero.position),4,10):1)
  roof.visible=view||(cam.isInspectMode&&cam.camera.position.y<8)
  const w=Math.min(innerWidth,innerHeight*16/9),h=w*9/16
  render.setViewport(...(view?[(innerWidth-w)/2,(innerHeight-h)/2,w,h]:[0,0,innerWidth,innerHeight]) as [number,number,number,number])
  const fog=scene.fog as T.Fog
  ;(scene.background as T.Color).copy(fog.color).lerp(outerColor,view?0:T.MathUtils.smoothstep(cam.camera.position.y,12,25))
  fog.near=view?21:cam.camera.position.distanceTo(hero.position)+4
  fog.far=fog.near+24
  const finishWarmup=warmup&&!spells.active()?spells.prime():undefined
  warmup=false
  render.info.autoReset=false;render.info.reset();draw(scene,view?ref:cam.camera,view?w:innerWidth,view?h:innerHeight,view,light)
  finishWarmup?.()
  if(q.has('verify'))document.body.dataset.test=JSON.stringify({x:hero.position.x,z:hero.position.z,view,light,inspect:cam.isInspectMode,profile:quality.selectedIndex,calls:render.info.render.calls})
  if(now>=nextStats){
  el('calls').textContent=fmt.format(render.info.render.calls)+' chamadas'
  el('tris').textContent=fmt.format(render.info.render.triangles)+' triângulos'
  nextStats=now+250
  }
  if(now>=start)count++
  if(now-start>500){el('fps').textContent=Math.round(1000*count/(now-start))+' FPS · '+render.domElement.width+'×'+render.domElement.height;start=now;count=0}
  if(measure&&now>=measure){
  samples.push(ms);el('measure').textContent='Medindo…'
  if(now-measure>=5000){
  samples.sort((a,b)=>a-b)
  const fps=(p:number)=>Math.round(1000/samples[Math.floor(samples.length*p)])
  el('comparison').textContent='FPS · mediana / 1%\n'+fps(.5)+' / '+fps(.99)
  el('measure').textContent='Medir';measure=0
  }}
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
void start().catch(error=>{console.error(error);document.body.textContent=String(error)})
