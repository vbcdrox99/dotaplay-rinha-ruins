import {comicSound} from './comicSound'
import {followThrough} from './vidMotion'
import {echoClock,echoes,echoPose,hits,damageSteps,maxReach,vanish,appear} from './echo'
import * as T from 'three'
import type {CageRig} from './cageTypes'
import {clampToWalkable,getTerrainHeight} from './terreno'
import {amberFX} from './amberFX'
import {radius} from './landing'
import {leapPose,vidPose,vidBody} from './vidMotion'
import {vid,duration,type Slot} from './timing'

const ease=T.MathUtils.smoothstep
const down=new T.Vector3(0,-1,0)
const up=new T.Vector3(0,1,0)

export function eclipse(scene:T.Scene,hero:T.Group,r:CageRig,post:T.Group,
 move:(x:number,z:number,angle:number)=>void,damage:(amount:number)=>void){
 const sound=comicSound()
 const fx=amberFX(scene,r)
 const echo=echoes(scene,hero)
 let combo=false,comic=false
 const body=vidBody(r)
 let slot:Slot=1
 let jump=false, length=duration as number, vidRate=vid.end/duration
 const release=()=>combo?length*105/3000:jump?length*.19*vid.release/vid.takeoff:vid.release/vidRate
 const start=new T.Vector3(),end=new T.Vector3(),forward=new T.Vector3()
 const grip=new T.Vector3(),axis=new T.Vector3(),tip=new T.Vector3(),impact=new T.Vector3()
 const shoulder=new T.Vector3(),delta=new T.Vector3(),pole=new T.Vector3(),elbow=new T.Vector3()
 const rotation=new T.Quaternion(),pose=new T.Quaternion(),roll=new T.Quaternion()
 const push=new T.Vector3()
 let arrivalYaw=0
 const origin=new T.Vector3(),second=new T.Vector3()
 let sweepDistance=0,travel=0
 let time=-1,yaw=0,beat=0,recoil=0,started=0
 const active=()=>time>=0

 function begin(which:Slot,destination?:T.Vector3,ms=1500,chain=false,illustrated=false){
  if(active())return
  comic=illustrated
  combo=chain
  jump=!!destination
  length=jump||combo?ms:duration
  vidRate=vid.end/length
  slot=which
  fx.palette(slot,comic,jump)
  start.copy(hero.position)
  yaw=hero.rotation.y
  const distance=start.distanceTo(post.position)
  if(destination)yaw=Math.atan2(destination.x-start.x,destination.z-start.z)
  else if(post.visible&&distance>.05)yaw=Math.atan2(post.position.x-start.x,post.position.z-start.z)
  forward.set(Math.sin(yaw),0,Math.cos(yaw))
  const gap=Math.hypot(post.position.x-start.x,post.position.z-start.z)
  if(combo&&(!post.visible||gap>maxReach))return 'Alvo fora do alcance de 16 m'
  const range=post.visible?T.MathUtils.clamp(distance-1.37,0,3.75):3.75
  end.copy(start)
  if(combo){
   // Um passo real na partida. Só o trecho invisível pode cruzar obstáculos.
   push.copy(start)
   for(let i=1;i<=12;i++){
    origin.copy(start).addScaledVector(forward,Math.min(.79,gap*.28)*i/12)
    const safe=clampToWalkable(origin,start)
    if(Math.hypot(safe.x-origin.x,safe.z-origin.z)>.001)break
    push.copy(safe)
   }
   let found=false
   for(const offset of [.93,-.93,1.32,-1.32,.58,-.58,0,1.86,-1.86,2.65,-2.65,Math.PI]){
    const angle=yaw+offset
    origin.copy(post.position)
    origin.x-=1.23*Math.sin(angle)
    origin.z-=1.23*Math.cos(angle)
    const safe=clampToWalkable(origin,start)
    if(Math.hypot(safe.x-origin.x,safe.z-origin.z)>.001||safe.z>7.35)continue
    end.copy(safe)
    arrivalYaw=angle
    found=true
    break
   }
   if(!found)return 'Sem espaco ao lado do alvo'
  }else if(destination)end.copy(destination)
  else for(let step=1;step<=48;step++){
   origin.copy(start).addScaledVector(forward,range*step/48)
   const safe=clampToWalkable(origin,end)
   if(Math.hypot(safe.x-origin.x,safe.z-origin.z)>.001)break
   end.copy(safe)
  }
  travel=Math.hypot(end.x-start.x,end.z-start.z)
  sweepDistance=jump?Math.min(.38,travel*.18):Math.min(.86,travel*.66)
  impact.copy(end).addScaledVector(forward,jump?0:.56)
  if(combo)impact.copy(post.position)
  impact.y=Math.max(.04,getTerrainHeight(impact.x,impact.z)+.045)
  move(start.x,start.z,yaw)
  if(comic)sound.begin(length)
  started=performance.now()
  time=0
  beat=jump?1:0
  fx.reset()
  if(combo)echo.start(slot,post.position,forward.set(Math.sin(arrivalYaw),0,Math.cos(arrivalYaw)),push,end)
  else fx.anchorGround(impact,start,jump)
 }
 function cancel(force=false){
  if(!active()||(!force&&performance.now()-started>=release()))return
  if(!combo||time<release())hero.rotation.y=yaw
  if(combo&&!hero.visible){
   const dest=time*vidRate<(vanish+appear)/2?push:end
   hero.position.copy(dest)
   hero.rotation.y=dest===push?yaw:arrivalYaw
   move(dest.x,dest.z,hero.rotation.y)
  }
  hero.visible=true
  if(comic)sound.stop()
  time=-1
  echo.reset()
  fx.reset()
 }

 // Resolve o cotovelo no plano entre o ombro, o punho e o vetor de abertura.
 function arm(upper:T.Group,fore:T.Group,goal:T.Vector3,side:number,weight:number){
  upper.getWorldPosition(shoulder)
  delta.subVectors(goal,shoulder)
  const reach=T.MathUtils.clamp(delta.length(),.07,.627)
  delta.normalize()
  const along=(.307**2-.321**2+reach**2)/(2*reach)
  pole.set(side,-.77,-.43).applyQuaternion(hero.quaternion)
  pole.addScaledVector(delta,-pole.dot(delta)).normalize()
  elbow.copy(delta).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,.307**2-along**2)))
  goal.copy(delta).multiplyScalar(reach).sub(elbow).normalize()
  upper.parent!.getWorldQuaternion(rotation).invert()
  pose.setFromUnitVectors(down,elbow.normalize().applyQuaternion(rotation))
  upper.quaternion.slerp(pose,weight)
  upper.getWorldQuaternion(rotation).invert()
  pose.setFromUnitVectors(gripDirection,goal.applyQuaternion(rotation))
  fore.quaternion.slerp(pose,weight)
 }
 const gripDirection=r.staff.position.clone().normalize()
 const localGrip=new T.Vector3()
 function animate(t:number,raw:number){
  let [lean,twist,x,y,z,azimuth,pitch,offHand]=combo?echoPose.evaluate(raw):(jump?leapPose:vidPose).evaluate(t)
  const mix=ease(t,0,184)*(1-ease(t,vid.guard,vid.end))
  const step=travel>0?sweepDistance/travel:0
  const dash=step*ease(t,vid.release,vid.sweep)+(1-step)*ease(t,vid.takeoff,vid.impact)
  if(combo){
   hero.visible=raw<vanish||raw>=appear
   if(raw<vanish)origin.lerpVectors(start,push,ease(raw,105,vanish))
   else origin.lerpVectors(push,end,ease(raw,vanish,appear))
  }else origin.lerpVectors(start,end,dash)
  origin.y=getTerrainHeight(origin.x,origin.z)
  const facing=combo&&raw>=appear?arrivalYaw:yaw
  move(origin.x,origin.z,facing)
  hero.position.copy(origin)
  hero.rotation.y=facing
  const height=body(t,mix,lean,twist,sweepDistance,jump)
  if(comic){
   followThrough(r,t/1000,.58,1.46,2.14)
   const guard=ease(t,vid.recover,2380)-ease(t,2460,vid.guard)
   r.chest.rotation.y-=.18*guard
   r.head.rotation.y+=.21*guard
   r.head.rotation.x-=.12*guard
   x-=.12*guard
   pitch+=.24*guard
  }
  grip.set(x,y+height,z).applyQuaternion(hero.quaternion).add(origin)
  axis.set(Math.sin(azimuth)*Math.cos(pitch),Math.sin(pitch),Math.cos(azimuth)*Math.cos(pitch)).applyQuaternion(hero.quaternion)
  localGrip.copy(grip)
  arm(r.upperArmR,r.forearmR,localGrip,-1,mix)
  r.staff.getWorldPosition(grip)
  r.forearmR.getWorldQuaternion(rotation).invert()
  pose.setFromUnitVectors(up,axis).multiply(roll.setFromAxisAngle(up,.68)).premultiply(rotation)
  r.staff.quaternion.slerp(pose,mix)
  second.copy(grip).addScaledVector(axis,-.29)
  arm(r.upperArmL,r.forearmL,second,1,mix*T.MathUtils.clamp(offHand,0,1))
  {
   const plant=ease(t,vid.impact,1538)-ease(t,vid.recover,2480)
   second.set(.32,.067,.49).applyQuaternion(hero.quaternion).add(origin)
   arm(r.upperArmL,r.forearmL,second,1,plant)
  }
  r.staffTip.getWorldPosition(tip)
 }
 function update(dt:number){
  recoil=Math.max(0,recoil-dt*vidRate)
  post.rotation.x=-.42*Math.sin(recoil*21)*recoil/.29
  if(!active())return
  // O relógio da ação é independente do passo limitado da física.
  time=Math.min(length,performance.now()-started)
  // No salto, decolagem a 19% e impacto a 55% da duracao da acao.
  const f=time/length
  const clipTime=!jump?time*vidRate:f<.19?vid.takeoff*f/.19:
   f<.55?vid.takeoff+(vid.impact-vid.takeoff)*(f-.19)/.36:
   vid.impact+(vid.end-vid.impact)*(f-.55)/.45
  if(combo){
   const raw=time*vidRate
   const phase=echoClock(raw)
   animate(phase,raw)
   while(beat<hits.length&&raw>=hits[beat]){
    if(post.visible&&post.position.distanceTo(hero.position)<1.87){
     damage(damageSteps[beat])
     recoil=beat===3?.39:.16
    }
    beat++
   }
   echo.update(raw)
   fx.update(phase,tip,grip,impact,origin,false,raw)
   if(time>=length)cancel(true)
   return
  }
  animate(clipTime,clipTime)
  if(beat===0&&clipTime>=vid.sweep){
   delta.subVectors(post.position,start)
   const along=delta.dot(forward)
   const across=Math.abs(delta.x*forward.z-delta.z*forward.x)
   if(post.visible&&along>=0&&along<=sweepDistance+1.95&&across<1.72){
    damage(30)
    recoil=.18
   }
   beat=1
  }
  if(beat===1&&clipTime>=vid.impact){
   if(post.visible&&Math.hypot(post.position.x-impact.x,post.position.z-impact.z)<=radius){
    damage(jump?110:80)
    recoil=.42
   }
   beat=2
  }
  fx.update(clipTime,tip,grip,impact,origin,jump,-1,comic)
  if(time>=length)cancel(true)
 }
 return {arm,flash:fx.flash,active,begin,cancel,update,prime:fx.prime,get comic(){return comic},get combo(){return combo},get beat(){return beat},get jump(){return jump},get slot(){return slot},get release(){return release()},get time(){return time}}
}
