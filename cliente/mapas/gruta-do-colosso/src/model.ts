import * as T from 'three'
import {type P,V,hip,chest,limbs,skull,rod,lump,core,steel,rim,giant,put,scene,stone} from './form'
import {mulberry32} from './utils/noise'
import {karst} from './karst'
karst()
const pi=Math.PI
function frame(p:P,parent:T.Object3D=giant){
 const g=new T.Group();parent.add(g);g.position.set(...p);return g
}
// Seção fechada. Os dois lábios chanfrados acompanham a curvatura e as fraturas.
function plate(g:T.Object3D,y:number,h:number,r:number,t:number,start:number,end:number,c:number,bow=0,chip=0,depth=1){
 const pos:number[]=[],idx:number[]=[],n=Math.ceil((end-start)*5)+3
 for(let i=0;i<=n;i++){
 const u=i/n,a=start+u*(end-start),cut=chip*Math.max(0,1-Math.abs(u-.68)*7)
 const base=y-bow*Math.sin(a)**4
 const section=[[0,.76],[.07,1],[.89-cut,1],[1-cut,.7],[1-cut,0],[0,0]]
 for(const [v,w] of section){
 const radius=T.MathUtils.lerp(r,t,v)+h*.23*(w-1)
 pos.push(Math.cos(a)*radius,base+h*v,Math.sin(a)*radius*depth)
 }
 for(let j=0;j<6&&i<n;j++){
 const a=i*6+j,b=i*6+(j+1)%6
 idx.push(a,b,b+6,a,b+6,a+6)
 }}
 for(let j=1;j<5;j++)idx.push(0,j+1,j,n*6,n*6+j,n*6+j+1)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere()
 return put(geo,[0,0,0],c,g)
}
function panel(g:T.Object3D,points:number[][],z:number,d:number,c:number,hole?:number[][],b=.045){
 const line=(p:number[][])=>p.map(([x,y])=>new T.Vector2(x,y))
 const s=new T.Shape(line(points))
 if(hole)s.holes.push(new T.Path(line(hole)))
 return put(new T.ExtrudeGeometry(s,{depth:d,bevelThickness:b,bevelSize:b,bevelSegments:2}),[0,0,z],c,g)
}
function cable(g:T.Object3D,path:P[],r:number,c=core){
 put(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(V)),14,r,7),[0,0,0],c,g)
}
function hub(g:T.Object3D,p:P,r:number){
 const a=frame(p,g)
 rod([0,0,-.25*r],[0,0,.06*r],r,r*.94,core,a,24)
 plate(a,0,.24*r,r*.91,r*.83,.25,6.18,rim,0,.23).rotation.x=pi/2
 rod([0,0,0],[0,0,.27*r],r*.62,r*.61,steel,a,20)
 rod([0,0,.27*r],[0,0,.35*r],r*.36,r*.28,core,a,8)
 for(let i=0;i<6;i++){
 const x=.73*r*Math.cos(i*pi/3+.59),y=.73*r*Math.sin(i*pi/3+.59)
 rod([x,y,.2*r],[x,y,.27*r],r*.064,r*.056,core,a,6)
 }}
function align(a:P,b:P){
 const g=frame(a),dir=V(b).sub(V(a))
 g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
 return g
}
// Caixa torácica e pescoço
rod(hip,chest,1.39,1.97,core)
lump(hip,[2.25,1.58,1.7],core)
lump(chest,[3.05,1.92,1.89],core)
const torso=align(hip,chest)
for(let i=0;i<6;i++){
 const r=[1.86,1.73,1.97,2.21,2.52,2.78][i],y=.19+i*.87
 plate(torso,y,.74,r,r+.23,-1.48,1.49,steel,.38,i===2?.64:.17,.82)
 plate(torso,y+.03,.73,r,r+.24,1.54+(i===3?.34:0),4.69,i%2?0x949494:steel,.38,i===4?.58:.21,.82)
 for(const k of [-1,1])rod([k*r*.74,y+.3,r*.48],[k*r*.71,y+.93,r*.55],.1,.086,rim,torso)
}
panel(torso,[[-.6,4.98],[-1.25,4.49],[-.82,3.87],[0,3.56],[.95,3.97],[1.23,4.54],[.62,4.93],[0,4.41]],1.91,.35,steel)
for(const k of [-1,1]){
 const side=frame([0,0,0],torso);side.scale.x=k
 panel(side,[[.06,4.11],[.92,4.81],[1.54,4.67],[2.26,5.17],[2.62,4.62],[1.94,3.96],[1.26,3.82],[.28,3.56]],1.48,.45,steel)
 panel(side,[[.36,4.1],[.96,4.64],[1.66,4.42],[2.21,4.88],[2.3,4.63],[1.77,4.12],[.86,4.07],[.57,3.86]],1.95,.09,core)
 for(let j=0;j<4;j++){
 const a=frame([.18, .1+j*.87,1.47+j*.15],side)
 a.rotation.y=.21
 panel(a,[[0,-.24],[.42,-.11],[.69,.29],[1.26,.39],[1.07,.11],[.81,-.23],[.27,-.41]],-.12,.21,j%2?steel:0x999999,undefined,.024)
 rod([.31,-.14,.16],[.31,-.14,.27],.074,.061,core,a,6)
 }
}

const throat=align([4.07,7.47,-10.77],[1.48,8.5,-7.44])
rod([0,0,0],[0,4.2,0],1.08,.74,core,throat)
for(let i=0;i<7;i++){
 const r=1.43-i*.065
 plate(throat,i*.57,.43,r,r-.065,-1.38,4.61,steel,.16,i===4?.6:.15)
}
for(const k of [-1,1]){
 cable(giant,[[1.8+k*.8,8,-7.5],[2.7+k*1.4,6.55,-7.7],[4.6+k*1.62,7.74,-9],[5+k*1.42,8,-10]],.105,rim)
 cable(giant,[[4+k*2,6.78,-9],[4+k*2.33,5.18,-9],[4+k*2.18,4.84,-10]],.13)
}
// Casco craniano. As placas laterais vazadas ficam separadas do núcleo.
lump([0,.4,-.16],[1.07,.85,1.23],core,skull)
lump([0,.79,.34],[.98,.49,1.06],steel,skull)
for(let i=-2;i<=2;i++)rod([i*.34,1.08,.55],[i*.38,1.53-.06*Math.abs(i),.1],.162,.031,steel,skull,6)
lump([0,.36,1.12],[.81,.39,.88],steel,skull)
panel(skull,[[-.81,.1],[-.66,.64],[-.24,.95],[.31,.93],[.69,.53],[.83,.11],[.35,.19],[0,-.05],[-.29,.18]],1.45,.28,steel,[[-.24,.41],[0,.72],[.21,.4],[.05,.24],[-.14,.26]])
for(const k of [-1,1]){
 const side=frame([k*.89,0,0],skull);side.rotation.y=k*pi/2;side.scale.x=k
 panel(side,[[-1.68,.06],[-1.38,.57],[-.72,1.08],[-.22,1.22],[.26,1.1],[.83,.66],[1,.12],[.58,-.28],[.23,-.21],[.06,-.49],[-.39,-.34],[-.62,-.05],[-1.19,-.18]],-.16,.27,steel,[[-1.19,.29],[-.8,.8],[-.45,.83],[-.24,.6],[-.25,.33],[-.72,.23]])
 panel(side,[[-1.45,.6],[-.86,1.14],[-.18,1.31],[.36,1.19],[.73,.84],[-.13,1.02],[-.85,.96]],.09,.14,rim)
 panel(side,[[.36,.09],[.54,-.39],[-.39,-1.47],[-1.29,-1.63],[-1.61,-1.43],[-.69,-1.29],[-.26,-.79],[-.13,-.29]],-.25,.18,steel)
 hub(side,[.18,-.19,.19],.44)
 // Aro da órbita e reforço da mandíbula
 const brow=frame([-.79,.57,.135],side);brow.scale.set(1.25,.88,1);brow.rotation.z=.27
 rod([0,0,-.18],[0,0,.068],.36,.29,core,brow,9)
 put(new T.TorusGeometry(.314,.052,5,10),[0,0,.068],rim,brow)
 rod([0,0,.065],[0,0,.094],.219,.203,0x191712,brow,10)
 panel(side,[[-.31,.18],[.02,.78],[.63,.82],[.94,.58],[.75,.26],[.41,.33],[.31,.19]],.13,.09,steel,undefined,.023)
 rod([-.38,-1.25,.08],[-.16,-.55,.17],.122,.074,rim,side,7)
 rod([-.41,-1.23,.08],[-.56,-1.8,.15],.133,.012,steel,side,6)
 
 rod([k*.58,.23,1.64],[k*.51,k===1?-.82:-.61,1.79],.155,.027,rim,skull,8)
 for(let i=0;i<5;i++){
 const z=1.48-i*.24
 rod([k*.76,.13,z],[k*.73,-.31-.11*Math.cos(i*4),z+.07],.108,.019,rim,skull,6)
 rod([k*.68,-1.4,z],[k*.73,-1.12+.1*Math.sin(i),z+.08],.09,.02,rim,skull,6)
 }
 cable(skull,[[k*.65,-.01,.52],[k*.62,-.89,.29],[k*.68,-1.32,.78]],.06)
}
lump([0,-1.44,1.04],[.88,.19,.72],core,skull)
panel(skull,[[-.85,-1.29],[-.48,-1.48],[.45,-1.48],[.79,-1.29],[.57,-1.67],[0,-1.78],[-.56,-1.65]],1.31,.34,steel)
for(let i=-2;i<=2;i++)rod([i*.18,.24,1.79],[i*.16,-.24-.06*Math.cos(i*4),1.9],.1,.018,rim,skull,6)
// Chassi, mancais, pistões e carenagens
for(const [i,[a,b,c,d]] of limbs.entries()){
 const leg=i<2,r=leg?1:.72
 lump(a,[1.39,1.45,1.38],steel)
 hub(giant,[a[0],a[1],a[2]+1.23],leg?.79:.92)
 lump(b,[r,r,r],core)
 hub(giant,[b[0],b[1],b[2]+r*.87],r*.83)
 if(!leg){
 const pad=frame(a)
 pad.rotation.z=i===3?-.38:.24
 plate(pad,-.2,1.27,1.68,1.18,-1.53,4.68,steel,.23,i===2?.59:.18)
 plate(pad,1.06,.39,1.21,.53,-1.42,4.73,rim)
 if(i===3){
 const shield=frame([-.21,-.09,1.22],pad)
 shield.rotation.y=-.2
 panel(shield,[[-1.25,.29],[-.98,.93],[-.38,1.28],[.48,1.05],[1.17,.54],[1.32,-.26],[1.09,-.86],[.61,-.84],[.36,-1.19],[-.48,-1.23],[-1.05,-.88]],-.53,.81,steel,undefined,.086)
 for(let n=0;n<2;n++)put(new T.TorusGeometry(.69-n*.23,.038,5,25,4.79),[0,0,.375],core,shield).rotation.z=.79
 panel(shield,[[.14,.02],[.7,.82],[1.08,.44],[1.18,-.24],[.79,-.58]],.35,.07,0x949494,undefined,.026)
 for(let j=0;j<7;j++){
 const a=j*.82+.53,x=.94*Math.cos(a),y=.94*Math.sin(a)
 rod([x,y,.34],[x,y,.43],.067,.055,core,shield,7)
 }
 cable(shield,[[-.62,1,.34],[-.4,.64,.38],[-.71,.38,.37],[-.64,.1,.37]],.024)
 }
 }
 for(const [j,[p,q]] of [[a,b],[b,c]].entries()){
 const g=align(p,q),l=V(p).distanceTo(V(q))
 rod([0,0,0],[0,l,0],.68*r,.53*r,core,g)
 for(let n=0;n<9;n++){
 const x=Math.cos(n*.698)*.7*r,z=Math.sin(n*.698)*.7*r
 rod([x,0,z],[x,l*.62,z],r*.153,r*.14,n%2?steel:core,g,8)
 rod([x,l*.62,z],[x*.8,l,z*.8],r*.092,r*.091,rim,g,8)
 }
 for(const f of [.19,.26,.74,.83]){
 rod([0,f*l,0],[0,f*l+.108*r,0],r*(1.06-.24*f),r*(1.034-.24*f),core,g,18)
 plate(g,f*l,.14*r,r*(1.09-.24*f),r*(1.06-.24*f),0,pi*2,rim)}
 if(!leg&&!j)continue
 // Encaixes salientes com uma canaleta entre os dois frisos.
 for(let sector=0;sector<3;sector++){
 const mount=frame([0,0,0],g)
 mount.rotation.y=sector*2*pi/3+i*.39
 const band=frame([0,.19*l,1.04*r],mount)
 band.rotation.x=-.23*r/l;band.scale.set(r,l*.19,r)
 panel(band,[[-.38,.34],[-.21,-.16],[.19,-.16],[.42,.44],[.29,1.08],[.18,1.21],[.22,2.33],[.07,2.76],[-.19,2.46],[-.23,1.31],[-.41,1.08]],-.14,.24,steel,undefined,.033)
 panel(band,[[-.15,.07],[.14,.07],[.2,.41],[.13,.93],[-.05,1.19],[-.17,.83]],.109,.034,core,undefined,.012)
 for(const y of [.34,.64,1.6,2.13])rod([0,y,.09],[0,y,.18],.069,.058,rim,band,6)
 }
 for(const f of [.34,.62]){
 const radius=(1.25-.31*f)*r
 plate(g,f*l,.085*r,radius,radius-.022,-.37,5.78,core)
 plate(g,f*l+.087*r,.057*r,radius+.01,radius,-.32,5.84,0x999999)
 }
 for(let n=0;n<4;n++){
 const angle=n*pi/2+i*.39
 const y=(.14+.035*((i+n)%3))*l,h=l*(.56+.09*Math.sin(i+n+j))
 plate(g,y,h,1.14*r,.93*r,angle,angle+1.49,steel,.06,(n+i)%3?.12:.54)
 plate(g,y+.08,h*.73,1.17*r,1.02*r,angle+.31,angle+.54,0x999999)
 }
 }
 rod(c,d,.71*r,.59*r,core)
 if(leg){
 const boot=frame(d);boot.rotation.y=i===0?-.5:-.38
 // Escarpes articulados com biqueira larga e sobreposição dos gomos.
 for(let j=0;j<4;j++){
 const part=frame([0,.04-j*.016,-.62+j*.37],boot)
 part.rotation.x=-.13
 const w=.63+.07*j,y=.68-.113*j
 panel(part,[[-w,.02],[-w*.89,y*.68],[-w*.55,y],[w*.42,y+.043],[w*.91,y*.64],[w,.04],[w*.81,-.22],[-w*.78,-.22]],-.13,.44,steel,undefined,.055)
 panel(part,[[-w*.8,y*.78],[-w*.48,y+.05],[w*.43,y+.076],[w*.8,y*.76],[w*.46,y-.013],[-w*.47,y-.057]],.29,.052,core,undefined,.017)
 for(const sign of [-1,1])rod([sign*w*.66,y*.52,.29],[sign*w*.66,y*.52,.356],.066,.054,rim,part,7)
 }
 rod([0,.26,-.71],[0,.64,-.71],.81,.71,steel,boot,10)
 const cuff=frame([0,0,-.71],boot)
 plate(cuff,.5,.23,.81,.72,-1.45,4.62,rim,.035,.4)
 rod([0,.41,-.69],[0,.89,-.92],.73,.57,core,boot,12)
 for(let j=0;j<3;j++){
 const t=frame([0,.7-j*.129,-.59+j*.34],boot)
 t.rotation.x=.32
 panel(t,[[-.49,-.12],[-.29,.11],[.3,.11],[.51,-.12],[.25,-.18],[-.25,-.18]],-.13,.33,steel,undefined,.025)
 }
 }
 hub(giant,[c[0],c[1],c[2]+.42*r],.52*r)
 if(!leg)for(let n=-2;n<=2;n++){
 const p:P=[d[0]+n*.25*r,d[1],d[2]],q:P=[p[0]-.18,.21,p[2]+.44*r],s:P=[q[0]-.13,.04,q[2]+(.53-.074*Math.abs(n))*r]
 rod(p,q,.18*r,.138*r,steel);rod(q,s,.13*r,.11*r,rim);lump(q,[.155*r,.16*r,.16*r],core)
 }
}
for(const [i,[a,b]] of limbs.entries()){
 if(i>1)continue
 const guard=frame([b[0],b[1]+.33,b[2]+.81])
 guard.rotation.z=i===0?-.31:.58
 guard.rotation.x=-.42
 panel(guard,[[-.9,.39],[0,.58],[.84,.19],[1.06,-.59],[.28,-.4],[.06,-.78],[-.29,-.5],[-1.02,-.26]],-.26,.36,core)
 panel(guard,[[-.85,.06],[-.4,.37],[.44,.27],[.81,-.25],[.28,-.24],[.02,-.56],[-.47,-.26]],.09,.21,steel)
 panel(guard,[[-1,.21],[-.68,.68],[.05,.93],[.84,.48],[1,-.18],[.44,.04],[.05,-.35],[-.32,.05]],.04,.24,steel)
 panel(guard,[[-.72,.24],[-.36,.63],[.09,.74],[.61,.46],[.31,.32],[.1,.41],[-.17,.08]],.296,.04,core,undefined,.018)
 put(new T.TorusGeometry(.208,.038,5,10),[0,.36,.365],rim,guard)
 for(let n=-2;n<=2;n++)rod([n*.31,.67-.13*Math.abs(n),.18],[n*.4,1.31-.22*Math.abs(n)-.09*i,.13],.14,.025,rim,guard,6)
 cable(giant,[[a[0],a[1]+.69,a[2]],[b[0]+.8,b[1]+.54,b[2]+.67],[b[0],b[1]+.6,b[2]+.8]],.073)
}
const rng=mulberry32(521)
for(let i=0;i<80;i++){
 const x=(rng()-.5)*21,z=i<36?7.8+rng()*3:-10-rng()*4
 lump([x,.05,z],[.28+rng()*1.44,.15+rng()*.74,.4+rng()],stone,scene,0).rotation.z=rng()*.62-.4
}
for(const [x,z,s] of [[-2.1,2,.87],[1.3,2.6,.56],[-6.4,-3,1.14],[5.4,-3,.82],[-1.6,-4,.69]]){
 const g=frame([x,-.18,z],scene);g.scale.setScalar(s);g.rotation.y=rng()*2;g.rotation.z=rng()*.9-.42
 for(const k of [-1,1]){
 if(k===1&&x<0){rod([0,0,0],[.42,.69,0],.11,.042,core,g,6);continue}
 rod([0,0,0],[k*.77,1.11,.14],.1,.04,core,g,6)
 rod([k*.77,1.11,.14],[k*(.77+rng()*.4),1.4+rng()*.53,.28],.053,.012,core,g,6)
 rod([k*.72,1.06,.14],[k*1.37,1.39,0],.038,.009,core,g,6)
 rod([k*.83,1.16,.16],[k*.66,1.51,.28],.031,.012,core,g,5)
 rod([k*.38,.55,.07],[k*.93,.83,-.34],.06,.017,core,g,5)
 }}









