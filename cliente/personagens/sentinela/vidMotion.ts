import * as T from 'three'
import {vid} from './timing'
import type {CageRig} from './cageTypes'

// +Z = ataque. Ângulos contínuos para que a lâmina faça a volta pelo alto.
// ms, coluna, torção, punho XYZ em relação ao solo, rumo, elevação, apoio esquerdo
const frames=[
 [0, .22,-.32,-.38,.82,-.24,-3,-.64,0],
 [225,.39,-.5,-.49,.81,-.32,-2.86,-.52,0],
 [vid.release,.56,-.82,-.59,1.08,-.48,-2.78,-.31,0],
 [513,.58,-.65,-.75,1.02,-.29,-2.25,-.27,0],
 [578,.5,-.1,-.68,.99,.43,-1.13,-.16,0],
 [vid.sweep,.42,.84,.05,1.18,.94,-.06,.015,0],
 [764,.43,1.02,.46,1.27,.66,1.21,.14,0],
 [831,.52,.78,.38,1.15,.69,1.58,.02,.09],
 [vid.takeoff,.38,.58,.21,1.01,.76,.95,-.14,.54],
 [937,.07,.27,.03,1.55,.65,.32,.32,.91],
 [1000,-.08,.19,-.04,1.78,.41,.11,1.17,1],
 [1090,-.21,.12,-.12,1.92,.08,.09,2.21,1],
 [vid.apex,-.28,-.14,-.15,1.95,-.12,.15,2.69,1],
 [1250,-.31,-.34,-.15,1.94,-.21,.15,2.94,1],
 [1320,-.19,-.23,-.11,1.98,.025,.13,2.65,1],
 [1375,.2,.02,-.08,1.8,.49,.05,1.62,1],
 [1417,.68,.35,-.11,1.16,.86,-.08,.28,.97],
 [vid.impact,.99,.19,-.19,.58,.72,-.19,-.6,.64],
 [1510,1.21,-.12,-.48,.45,.43,-.74,-.44,0],
 [1610,1.16,-.26,-.71,.46,.11,-1.38,-.38,0],
 [1810,1.1,-.25,-.69,.45,.02,-1.77,-.38,0],
 [vid.recover,1.02,-.21,-.64,.48,-.03,-1.93,-.41,0],
 [2360,.51,-.39,-.49,.64,-.18,-2.22,-.56,0],
 [vid.guard,.21,-.36,-.42,.82,-.25,-2.68,-.63,0],
 [vid.end,.22,-.32,-.38,.82,-.24,-3,-.64,0]
]
// Carga curta, empunhadura alta e queda vertical. O machado fica cravado no pouso.
const leap=[
 frames[0],
 [360,.48,-.49,-.48,.84,-.29,-3,-.38,0],
 [vid.sweep,.76,-.62,-.4,.71,-.26,-3.05,-.21,.42],
 [vid.takeoff,.41,-.51,-.44,.98,-.17,-3.09,-.38,.56],
 [980,.11,-.23,-.46,1.48,.12,-2.24,.22,.8],
 [1080,-.17,-.14,-.22,1.84,.14,-1.12,1.16,1],
 [vid.apex,-.19,-.08,-.09,1.93,.05,-.12,2.39,1],
 [1240,-.2,.06,-.08,1.91,.07,.03,2.62,1],
 [1310,.13,.3,-.08,1.81,.32,.06,1.65,1],
 [1395,.62,.24,-.09,1.16,.67,.04,-.26,1],
 [vid.impact,1.12,.18,-.09,.73,.59,.01,-.84,1],
 [1550,1.27,.06,-.12,.53,.51,0,-.57,.24],
 [1810,1.14,.08,-.11,.57,.49,0,-.61,0],
 [vid.recover,1.03,.11,-.13,.59,.48,.01,-.64,0],
 [2300,.71,-.04,-.36,.76,.37,-.86,-.54,0],
 [2490,.45,-.29,-.57,.84,.02,-1.89,-.63,0],
 ...frames.slice(-2)
]
export const leapPose=new T.CubicInterpolant(new Float32Array(leap.map(k=>k[0])),
 new Float32Array(leap.flatMap(k=>k.slice(1))),8)
export const vidPose=new T.CubicInterpolant(new Float32Array(frames.map(k=>k[0])),
 new Float32Array(frames.flatMap(k=>k.slice(1))),8)
const ease=T.MathUtils.smoothstep
const lerp=T.MathUtils.lerp
const neutral=new T.Quaternion()
export function vidBody(r:CageRig){
 const feet=[r.shinR,r.shinL].map(shin=>shin.getObjectByName(shin.name+'_Foot')!)
 const footPose=new T.Quaternion()
 const toe=new T.Quaternion()
 const center=new T.Vector3()
 const X=new T.Vector3(1,0,0)
 return (t:number,mix:number,lean:number,twist:number,step:number,jump:boolean)=>{
  const wind=ease(t,0,vid.release)-ease(t,vid.takeoff,980)
  const u=T.MathUtils.clamp((t-vid.takeoff)/(vid.impact-vid.takeoff),0,1)
  const height=4*u*(1-u)*(jump?1.83:1.04)
  const tuck=ease(u,0,.29)-ease(u,.71,.99)
  const brace=ease(t,1390,1520)-ease(t,vid.recover,vid.guard)
  const turn=jump?0:ease(t,480,702)-ease(t,838,1000)
  const hip=.82-.119*wind+.059*tuck-.369*brace
  r.hips.position.lerp(center.set(0,hip+height,.071*turn-.047*wind),mix)
  r.hips.quaternion.slerp(neutral,mix)
  r.chest.rotation.set(lerp(r.chest.rotation.x,lean,mix),lerp(r.chest.rotation.y,twist,mix),
    (.09*wind-.19*turn+.095*brace)*mix,'YXZ')
  r.head.rotation.x=lerp(r.head.rotation.x,-.72*lean-.12*tuck,mix)
  r.head.rotation.y=lerp(r.head.rotation.y,-.77*twist,mix)
  // Tornozelos assimétricos. Compensar a canela para plantar a sola no pouso.
  const advance=ease(t,vid.release,vid.sweep)
  for(let i=0;i<2;i++){
   const s=i?1:-1,thigh=i?r.thighL:r.thighR,shin=i?r.shinL:r.shinR
   const dx=s*(.13+.075*wind+.091*brace-.055*tuck)
   const plant=i?ease(t,391,594):ease(t,564,829)
   const shift=step*(plant-advance)
   const footLift=.125*Math.sin(plant*Math.PI)*Math.min(1,step*3)
   const dz=shift+s*(.205+.097*wind+.13*brace)+.047*wind-.071*turn
   const dy=hip-.04-.08-footLift
   const vertical=Math.hypot(dx,dy)
   const d=Math.min(.819,Math.hypot(vertical,dz))
   const a=-Math.atan2(dz,vertical)-Math.acos((.46**2+d*d-.36**2)/(.92*d))
   const knee=Math.PI-Math.acos((.46**2+.36**2-d*d)/(.92*.36))
   thigh.rotation.set(lerp(thigh.rotation.x,lerp(a,i?-1.61:.44,tuck),mix),0,
    lerp(thigh.rotation.z,Math.atan2(dx,dy),mix),'ZXY')
   shin.rotation.x=lerp(shin.rotation.x,lerp(knee,i?1.82:.91,tuck),mix)
   footPose.copy(r.hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert()
   toe.setFromAxisAngle(X,tuck*(i?.54:1.1))
   feet[i].quaternion.slerp(footPose.multiply(toe),mix)
  }
  r.upperArmL.rotation.x-=.5*wind-.7*turn
  r.upperArmL.rotation.z+=.45*wind
  r.forearmL.rotation.x+=.65*wind
  for(const lock of [r.backCoat,r.coatL,r.coatR]){
   lock.rotation.x+=.61*turn+.56*tuck-.81*(ease(t,1370,1520)-ease(t,1550,1910))
   lock.rotation.z+=.65*(ease(t,535,805)-ease(t,845,1110))-.32*brace
  }
  return height
 }
}

// Impulso amortecido em tempo de animação, independente da frequência de quadros.
export function followThrough(r:CageRig,t:number,turn:number,hit:number,returning:number){
 function impulse(dt:number){
  return dt>0?Math.sin(dt*14)*Math.exp(-dt*5.6):0
 }
 for(const [i,lock] of [r.backCoat,r.coatL,r.coatR].entries()){
  const phase=t-i*.027
  lock.rotation.x+=.46*impulse(phase-hit)-.29*impulse(phase-returning)
  lock.rotation.z+=.51*impulse(phase-turn)-.34*impulse(phase-hit)+.25*impulse(phase-returning)
 }
}
