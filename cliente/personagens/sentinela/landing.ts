import * as T from 'three'
import {floor,clampToWalkable,getTerrainHeight} from './terreno'
import type {Slot} from './timing'

export const radius=1.87
export const reach=6
export const accents=[0xce85ff,0xff9b60,0xff582b]

export function landing(scene:T.Scene,camera:T.Camera,hero:T.Group){
 const canvas=document.querySelector('canvas')!
 const ray=new T.Raycaster(),mouse=new T.Vector2()
 const target=new T.Vector3(),point=new T.Vector3()
 const geometry=new T.PlaneGeometry(radius*2.3,radius*2.3,34,34).rotateX(-Math.PI/2)
 const uniforms={ink:{value:new T.Color()},clock:{value:0},valid:{value:1}}
 const ring=new T.Mesh(geometry,new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms,
  vertexShader:`varying vec2 p;
  void main(){p=(uv-.5)*2.3;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform vec3 ink;uniform float clock,valid;
  void main(){
   float r=length(p),a=atan(p.y,p.x),w=max(.004,fwidth(r));
   float edge=1.-smoothstep(.009,.009+w,abs(r-.986));
   float ticks=step(.84,cos(a*12.+clock))*(1.-smoothstep(.02,.02+w,abs(r-.917)));
   float crosshair=1.-smoothstep(.009,.009+w,min(abs(p.x),abs(p.y))+.7*max(0.,r-.126));
   float pulse=exp(-42.*abs(r-.82-.065*sin(clock*3.)));
   float mark=max(edge,max(ticks,crosshair));
   vec3 color=mix(vec3(1.,.042,.022),ink,valid);
   gl_FragColor=vec4(mix(color,vec3(1.),.46*mark),max(mark,.14*step(r,1.)+.5*pulse+.46*exp(-28.*abs(r-.98))));
  }`
 }))
 ring.frustumCulled=false
 ring.renderOrder=8
 ring.visible=false
 scene.add(ring)
 let slot:Slot|null=null,valid=false
 let message=''
 function track(e:PointerEvent){
  const box=canvas.getBoundingClientRect()
  mouse.set(2*(e.clientX-box.left)/box.width-1,1-2*(e.clientY-box.top)/box.height)
 }
 canvas.addEventListener('pointermove',track)
 function update(){
  if(!slot)return
  camera.updateMatrixWorld()
  floor.updateWorldMatrix(true,false)
  ray.setFromCamera(mouse,camera)
  const hit=ray.intersectObject(floor,false)[0]
  valid=false
  message='Aponte para o piso'
  ring.visible=!!hit
  if(!hit)return
  target.copy(hit.point)
  const d=Math.hypot(target.x-hero.position.x,target.z-hero.position.z)
  if(d>reach)message='Fora do alcance de 6 m'
  else{
   valid=true
   for(let i=1;i<=48;i++){
    point.lerpVectors(hero.position,target,i/48)
    const safe=clampToWalkable(point,hero.position)
    if(Math.hypot(safe.x-point.x,safe.z-point.z)>.001){
     valid=false
     break
    }
   }
   message=valid?'Clique para saltar · '+d.toFixed(1).replace('.',',')+' m':'Trajeto bloqueado'
  }
  uniforms.valid.value=valid?1:0
  uniforms.clock.value=performance.now()*.001
  ring.position.copy(target)
  const pos=geometry.attributes.position
  for(let i=0;i<pos.count;i++){
   const x=target.x+pos.getX(i),z=target.z+pos.getZ(i)
   pos.setY(i,Math.max(0,getTerrainHeight(x,z))+.065-target.y)
  }
  pos.needsUpdate=true
 }
 function cancel(){
  if(slot)canvas.style.cursor=''
  slot=null
  ring.visible=false
 }
 function aim(which:Slot){
  if(which===slot){cancel();return}
  slot=which
  uniforms.ink.value.set(accents[slot-1])
  canvas.style.cursor='crosshair'
  update()
 }
 return {aim,update,track,cancel,canvas,target,get message(){return message},get slot(){return slot},get valid(){return valid}}
}
