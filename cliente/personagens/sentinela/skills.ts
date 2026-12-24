import {echoLight} from './echo'
import {landing} from './landing'
import type {Slot} from './timing'
import * as T from 'three'
import type {CageRig} from './cageTypes'
import {eclipse} from './axe'
import {doubleRift} from './rift'
import {zenith} from './zenith'
import {getTerrainHeight as ground} from './terreno'

export function installSkills(scene:T.Scene,camera:T.Camera,hero:T.Group,rig:CageRig,
 enabled:()=>boolean,move:(x:number,z:number,angle:number)=>void){
 const hud=document.querySelector<HTMLElement>('#alchemy')!
 const hint=document.querySelector<HTMLElement>('#castInfo')!
 const target=document.querySelector<HTMLInputElement>('#dummy')!
 const info=document.querySelector<HTMLElement>('#dummyInfo')!
 const buttons=hud.querySelectorAll('button')
 const post=new T.Group()
 const wood=new T.MeshStandardMaterial({color:0x724931}),brass=new T.MeshStandardMaterial({color:0xba8851})
 const stem=new T.Mesh(new T.CylinderGeometry(.085,.14,1.36,8),wood);stem.position.y=.68;post.add(stem)
 const disk=new T.Mesh(new T.CylinderGeometry(.48,.49,.18,20),brass);disk.rotation.x=Math.PI/2;disk.position.y=1.17;post.add(disk)
 for(let i=0;i<4;i++){
  const face=new T.Mesh(new T.CircleGeometry(.41-.103*i,24),new T.MeshStandardMaterial({color:i%2?0x873929:0xe8cca4}))
  face.position.set(0,1.17,.094+i*.005);post.add(face)
 }
 post.position.set(2.55,ground(2.55,.67),.67);post.visible=false;scene.add(post)

 let hp=300,revive=0,hit='',visibleTime=0
 function damage(amount:number){
  hp=Math.max(0,hp-amount)
  hit='−'+amount
  visibleTime=.65
  if(!hp){post.visible=false;revive=3}
 }
 const attack=eclipse(scene,hero,rig,post,move,damage)
 const zen=zenith(scene,hero,rig,post,attack.arm,attack.flash,move,damage)
 const rift=doubleRift(scene,hero,rig,post,attack,move,damage)
 const active=()=>attack.active()||zen.active()||rift.active()
 const riftTime=document.querySelector<HTMLSelectElement>('#riftTime')!
 const rhythm=document.querySelector<HTMLSelectElement>('#zenTime')!
 const far=document.querySelector<HTMLInputElement>('#far')!
 const ray=new T.Raycaster(),mouse=new T.Vector2()
 let pending:Slot|null=null
 let notice='',until=0
 const mark=new T.Mesh(new T.RingGeometry(.63,.68,48).rotateX(-Math.PI/2),
  new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}))
 mark.visible=false
 scene.add(mark)
 function clear(){
  pending=null
  if(!aim.slot)aim.canvas.style.cursor=''
  notice=''
 }
 function choose(){
  if(!pending||!post.visible||attack.active()||!enabled())return
  const error=attack.begin(pending,undefined,1900,true)
  if(error){notice=error;until=performance.now()+1600}
  else clear()
 }
 function resetTarget(){
  const x=far.checked?6.65:2.55,z=far.checked?4.35:.67
  post.position.set(x,ground(x,z),z)
  target.checked=true
  hp=300;revive=0;hit='';post.visible=true
 }
 far.onchange=resetTarget
 target.onchange=()=>{
  clear()
  if(target.checked)resetTarget()
  else{hp=300;revive=0;hit='';post.visible=false}
 }
 const aim=landing(scene,camera,hero)
 const jade:Slot=2
 function cancel(force=false){aim.cancel();clear();attack.cancel(force);zen.cancel(force);rift.cancel(force)}
 function trigger(i:number){
  if(!enabled()||active())return
  if(i===4||i===5){
   clear()
   aim.cancel()
   if(!target.checked){
    const angle=Math.atan2(post.position.x-hero.position.x,post.position.z-hero.position.z)
    const gap=i===5?3:5
    post.position.set(hero.position.x+gap*Math.sin(angle),0,hero.position.z+gap*Math.cos(angle))
    post.position.y=ground(post.position.x,post.position.z)
    target.checked=true
    post.visible=true
   }
   notice=hp?(i===5?rift.begin(Number(riftTime.value)):zen.begin(Number(rhythm.value)))||'':'Aguardando o alvo'
   until=performance.now()+1800
   return
  }
  if(i===2){
   aim.cancel()
   if(pending===jade){clear();return}
   notice=''
   pending=jade
   target.checked=true
   post.visible=hp>0
   aim.canvas.style.cursor='crosshair'
   return
  }
  clear()
  if(i===1)aim.aim(jade)
  else{aim.cancel();attack.begin(jade,undefined,2000,false,i===3)}
 }
 buttons.forEach((button,i)=>button.onclick=()=>{button.blur();trigger(i)})
 addEventListener('keydown',event=>{
  if(event.repeat||event.ctrlKey||event.altKey||event.metaKey)return
  if(event.code==='Escape')cancel()
  if(event.code==='KeyF')trigger(0)
  const key=/^(Digit|Numpad)([1-6])$/.exec(event.code)
  if(key)trigger(Number(key[2])-1)
 })
 addEventListener('pointerdown',e=>{
  if(pending&&enabled()&&(e.target===aim.canvas||e.target===info)){
   e.preventDefault()
   e.stopImmediatePropagation()
   if(e.button===2){clear();return}
   if(e.button!==0)return
   const rect=aim.canvas.getBoundingClientRect()
   mouse.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2)
   ray.setFromCamera(mouse,camera)
   if(e.target===info||ray.intersectObject(post,true).length)choose()
   return
  }
  if(!aim.slot||e.target!==aim.canvas||!enabled())return
  e.preventDefault()
  e.stopImmediatePropagation()
  if(e.button===2){aim.cancel();return}
  if(e.button!==0)return
  aim.track(e)
  aim.update()
  if(aim.valid){
   attack.begin(aim.slot,aim.target,1500)
   aim.cancel()
  }
 },true)
 addEventListener('blur',()=>cancel(true))
 const label=new T.Vector3()
 function update(dt:number){
  hud.hidden=!enabled()
  visibleTime-=dt
  if(revive>0&&(revive-=dt)<=0)hp=300
  post.visible=enabled()&&target.checked&&hp>0
  aim.update()
  if(rift.active())rift.update()
  else if(zen.active())zen.update()
  else attack.update(dt)
  mark.visible=!!pending&&post.visible
  info.classList.toggle('focus',!!pending)
  if(pending){
   mark.material.color.set(echoLight)
   mark.position.copy(post.position)
   mark.position.y=Math.max(.05,post.position.y+.05)
   mark.scale.setScalar(1+.09*Math.sin(performance.now()*.008))
  }
  info.hidden=!post.visible||zen.active()||rift.active()
  if(!info.hidden){
   post.rotation.y=Math.atan2(camera.position.x-post.position.x,camera.position.z-post.position.z)
   label.copy(post.position)
   label.y+=1.97
   label.project(camera)
   info.hidden=Math.abs(label.z)>1
   info.style.left=T.MathUtils.clamp((label.x+1)*innerWidth/2,90,innerWidth-90)+'px'
   info.style.top=T.MathUtils.clamp((1-label.y)*innerHeight/2-(attack.active()&&attack.combo?75:38),86,innerHeight-155)+'px'
   info.textContent='Alvo · '+hp+'/300 '+(visibleTime>0?hit:'')
  }
  buttons.forEach((button,i)=>{
   button.disabled=active()
   const selected=rift.active()?5:zen.active()?4:pending?2:aim.slot?1:attack.active()?attack.combo?2:attack.jump?1:attack.comic?3:0:-1
   button.classList.toggle('lit',i===selected)
  })
  riftTime.disabled=rhythm.disabled=far.disabled=target.disabled=active()
  hint.textContent=pending?(performance.now()<until?notice:hp?'Clique no alvo ou na vida \u00b7 16 m \u00b7 Esc cancela':'Aguardando o alvo'):aim.slot?aim.message+' \u00b7 Esc cancela':attack.active()&&attack.time<attack.release?'Esc cancela':''
  if(!pending&&notice&&performance.now()<until)hint.textContent=notice
  if(location.search.includes('verify'))document.body.dataset.skills=JSON.stringify({time:attack.time,rift:rift.time,zenith:zen.time,height:post.position.y,hp,pending,comic:attack.comic,visible:hero.visible,combo:attack.combo,beat:attack.beat,slot:attack.slot,jump:attack.jump,aim:aim.slot,valid:aim.valid,point:aim.target.toArray()})
 }
 return {active,cancel,prime:attack.prime,update}
}
