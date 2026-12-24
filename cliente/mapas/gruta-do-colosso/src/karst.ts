import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {SimplexNoise} from 'three/addons/math/SimplexNoise.js'
import {mulberry32} from './utils/noise'
import {put,scene,roof,stone,type P} from './form'
import {getTerrainHeight as height} from './scene/buildTerrain'
const r=mulberry32(726),simplex=new SimplexNoise({random:mulberry32(193)})
const n=(x:number,y:number,z:number)=>simplex.noise3d(x,y,z)
const signPow=(v:number,k:number)=>Math.sign(v)*Math.pow(Math.abs(v),k)
function block(p:P,s:P,angle:number,parent:T.Object3D=scene,detail=2,tilt=0){
 const raw=new T.IcosahedronGeometry(1,detail+1)
 raw.deleteAttribute('uv');raw.deleteAttribute('normal')
 const g=mergeVertices(raw,.0001),v=g.attributes.position
 const seed=r()*81
 for(let i=0;i<v.count;i++){
 const u=v.getX(i),w=v.getY(i),t=v.getZ(i)
 const rough=.14*n(u*1.4,seed+w*2,t*1.4)+.069*n(seed+u*3,w*7,t*4)
 const groove=Math.sin(w*11+u*1.8+t+seed)
 const a=1+rough-.08*(1-Math.abs(groove))
 v.setXYZ(i,(signPow(u,.76)*a+.24*w)*s[0],(signPow(w,.68)*(1+rough*.58)+.07*t)*s[1],signPow(t,.76)*a*s[2])
 }
 g.computeVertexNormals()
 const m=put(g,p,stone,parent)
 m.material.flatShading=false
 m.rotation.set(tilt,.2*r()-.1,angle)
 m.castShadow=parent!==roof
 return m
}
// A superfície interna acompanha a direção das fraturas ao longo da galeria.
export function karst(){
 const rows=86,cols=78,geo=new T.BufferGeometry(),points:number[]=[],idx:number[]=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
 const a=Math.PI*i/cols,z=12-j*40/rows
 const wave=n(1.7*a,.17*z,4)+.35*n(a*6,z*.34,2)
 const fissure=Math.abs(Math.sin(2.31*z+a*4+1.82*wave))
 const radius=12.4+wave+1.25*Math.sin(z*.37+a*3)+.43*fissure
 const x=radius*Math.cos(a)-Math.max(0,-z-10)*.21
 const y=-1.5+(15.3+wave*1.5+fissure-3.7*T.MathUtils.smoothstep(-z,11,23))*Math.sin(a)**.73
 points.push(x,y,z+.3*wave)
 const k=j*(cols+1)+i
 if(j<rows&&i<cols&&!(Math.abs(x)<2.7&&Math.abs(z+7)<2.1))idx.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setIndex(idx);geo.computeVertexNormals()
 const shell=put(geo,[0,0,0],stone,roof)
 shell.material.flatShading=false;shell.material.side=T.DoubleSide;shell.castShadow=false
 for(const side of [-1,1]){
 for(let j=0;j<13;j++){
 const z=11-j*2.93
 block([side*(13.9+r()),3.5,z],[3.33+r(),6+r()*3.5,3.4],-side*(.08+r()*.19),scene,4)
 for(let k=0;k<3;k++){
 const s=1.1+r()*2.25
 block([side*(10.72+r()*1.68),.08+k*.47,z+r()*2],[s,.47+r()*.68,1+r()*1.65],side*(.1+r()*.23),scene,2,r()*.24)
 }}
 // Canais de erosão paralelos, com afloramentos separados na linha de água.
 for(let i=0;i<32;i++){
 const z=-14+r()*19,y=5+r()*6.8,x=(side>0?14.7:12.74)-.47*(y-5)
 block([side*(x+r()),y,z],[.51+r()*1.28,3.2+r()*2.2,.89+r()*1.22],-side*(.23+(y-5)*.097),roof,3,.18)
 }
 for(let i=0;i<23;i++){
 const x=side*(6.8+r()*4.4),z=r()*11-5
 const y=height(x,z)
 block([x,y-.03,z],[.42+r()*.72,.12+r()*.24,.4+r()*.69],side*(.11+r()*.29),scene,1)
 }
 }
 for(let i=0;i<11;i++){
 const x=i*3-14
 block([x,4,-24+r()*3],[3+r()*2,6+r()*4,3],.24+r()*.34,scene,4)
 }
 for(let i=0;i<18;i++){
 const x=r()*20-10,z=-14-r()*6
 block([x,11.9+r()*2.1,z],[4+r()*3,2.1+r()*1.9,2.4],-.42+r()*.74,roof,3)
 }
 for(let i=0;i<35;i++){
 const x=(i%2?1:-1)*(3.35+r()*7),z=-3-r()*11
 const y=14.2-.024*x*x+Math.max(0,x)*.133
 block([x,y,z],[.35+r()*.59,1.14+r()*1.44,.7+r()*.62],-x*.034,roof,2)
 }
 for(const side of [-1,1])for(let i=0;i<17;i++){
 const x=side*(1.63+r()*6),z=7+r()*2.35+Math.max(0,4-Math.abs(x))*.53
 block([x,height(x,z)-.05,z],[.8+r()*.75,.24+r()*.45,.55+r()*.86],side*r()*.33,scene,2)
 }
 for(const side of [-1,1]){
 for(let i=0;i<24;i++){
 const x=side*(1.55+4*r()),z=9.25+r()*2.2
 const size=.26+r()*.72
 block([x,height(x,z)+.03+.11*Math.abs(x),z],[size*1.6,size*.65,size],side*(r()*.47-.1),scene,1)
 }
 }
 for(const [x,y,z,w,h,l,rot] of [[-.7,.26,1.89,.66,.23,.39,-.32],[.84,.135,1.7,.52,.119,.65,.37],[-1.39,.13,1.49,.47,.2,.35,-.21],[1.23,.12,1.37,.32,.14,.28,.46]]){
 block([x,y,z],[w,h,l],rot,scene,1)
 }
 // O maciço continua além do recorte do teto na câmera isométrica.
 const far=mulberry32(6282)
 for(let row=0;row<9;row++)for(let col=0;col<13;col++){
 const x=(col-6)*5.8+far()*1.9,z=-34+row*6+far()*1.6
 if(Math.abs(x)<16.9&&z>-23)continue
 const mass=block([x,2+far()*3,z],[5+far()*2,5+far()*6,4+far()*3],far()-.5,scene,2)
 mass.castShadow=false
 }
 for(let k=0;k<25;k++){
 const x=far()*34-17,z=19+far()*4
 const mass=block([x,1,z],[3+far()*2,.67+far()*1.8,2.6],far()*.3-.15,scene,2)
 mass.castShadow=false
 }
 // Arco da galeria atrás do passadiço.
 for(let i=0;i<11;i++){
 const a=i*Math.PI/10
 block([-8.42+6.3*Math.cos(a),1.7+6.1*Math.sin(a),-17.8-r()],[2.9,1.21+r()*.9,2.3],a+Math.PI/2,scene,3)
 }
}





