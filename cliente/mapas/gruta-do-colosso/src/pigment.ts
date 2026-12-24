import * as T from 'three'
import {mulberry32} from './utils/noise'
import {giant,core,rim} from './form'
const rng=mulberry32(3407)
const c=document.createElement('canvas');c.width=c.height=512
const ctx=c.getContext('2d')!
ctx.fillStyle='#808080';ctx.fillRect(0,0,512,512)
for(let i=0;i<9600;i++){
 const x=rng()*512,y=rng()*512,w=(i<400?110:i<2300?44:12)*(.1+rng()),h=w*(.06+rng()*.41)
 ctx.fillStyle=rng()<.51?'white':'black';ctx.globalAlpha=.05+rng()*.36
 for(const xx of [x,x>256?x-512:x+512])for(const yy of [y,y>256?y-512:y+512]){
 ctx.save();ctx.translate(xx,yy);ctx.rotate(-.42+.26*Math.sin(y*.056)+.15*Math.sin(x*.028))
 ctx.beginPath();ctx.moveTo(-w*.56,0);ctx.lineTo(-w*.32,-h*.37);ctx.lineTo(.48*w,-h*.45);ctx.lineTo(.24*w,h*.2);ctx.lineTo(-w*.33,h*.38);ctx.fill();ctx.restore()
 }}
export const grain=new T.CanvasTexture(c);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=4
// Campos periódicos para fraturas, manchas de óxido e granulação.
function strata(){
 const N=512,data=new Uint8Array(N*N*4),random=mulberry32(198)
 const cells=Float32Array.from({length:256*256},()=>random())
 function value(x:number,y:number,s:number){
 const fx=x*s,fy=y*s,i=Math.floor(fx),j=Math.floor(fy)
 const at=(u:number,v:number)=>cells[(u&(s-1))+256*(v&(s-1))]
 const a=fx-i,b=fy-j,t=a*a*(3-2*a),u=b*b*(3-2*b)
 return (at(i,j)*(1-t)+at(i+1,j)*t)*(1-u)+(at(i,j+1)*(1-t)+at(i+1,j+1)*t)*u
 }
 for(let i=0;i<N*N;i++){
 const x=i%N/N,y=Math.floor(i/N)/N,k=i*4
 const u=x+.062*value(x,y,4)+.012*value(x,y,16),v=y+.061*value(x,y,8)+.017*value(x,y,16)
 const coarse=value(u,v,4),medium=value(u,v,16),fine=value(u,v,64)
 data[k]=255*(.45*coarse+.32*value(u,v,8)+.15*medium+.08*fine)
 data[k+1]=255*(.44*medium+.24*value(u,v,32)+.18*fine+.14*value(x,y,128))
 data[k+2]=255*(.46*value(u,v,8)+.22*value(u,v,16)+.18*fine+.14*value(u,v,128))
 data[k+3]=255*(.45*value(x,y,128)+.38*value(x,y,256)+.17*random())
 }
 const m=new T.DataTexture(data,N,N);m.wrapS=m.wrapT=T.RepeatWrapping;m.generateMipmaps=true
 m.minFilter=T.LinearMipMapLinearFilter;m.magFilter=T.LinearFilter;m.needsUpdate=true
 return m
}
export const rockMap=strata()
export function surface(m:T.Mesh){
 const mat=m.material as T.MeshStandardMaterial,code=mat.color.getHex()
 let root:T.Object3D=m
 while(root.parent&&root!==giant)root=root.parent
 const metal=root===giant
 const type=metal?1:0
 if([0x6e833a,0x475921,0x603f27].includes(code))return 3
 mat.color.set(metal?(code===core?0x30292a:code===rim?0xad9576:0x79604b):code===0x838383?0x554d42:0x50616a)
 mat.metalness=metal?.26:.025;mat.roughness=metal?.52:.87
 mat.customProgramCacheKey=()=>String(type)
 return type
}
export const brush=`
 vec3 wN=abs(inverseTransformDirection(normal,viewMatrix));
 vec3 weights=pow(wN,vec3(4.)); weights/=dot(weights,vec3(1.));
 vec3 pos=wp*.226;
 vec2 coord=wp.xz*.125+vec2(.052,-.17)*wp.y;
 float stain=texture2D(grain,coord).r;
 float brush=dot(weights,vec3(texture2D(grain,pos.zy).r,texture2D(grain,pos.xz).r,texture2D(grain,pos.xy).r));
 float grit=texture2D(grain,coord*5.7).r;
 float marks=brush*.54+stain*.32+grit*.14;
 vec3 field=wp*vec3(.181,.214,.171);
 field.y+=.19*field.x-.17*field.z;
 vec4 layer=texture2D(rockMap,field.zy)*weights.x+texture2D(rockMap,field.xz)*weights.y+texture2D(rockMap,field.xy)*weights.z;
 float seam=abs(layer.r*.72+layer.g*.28-.471);
 float micro=layer.w-.5;
 float wet=1.-smoothstep(.01,.66+stain,wp.y);
 float up=max(0.,inverseTransformDirection(normal,viewMatrix).y);
 diffuseColor.rgb*=clamp(.98+1.54*(marks-.48)+.42*(grit-.5),.32,1.63);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.7,.75),wet);
 roughnessFactor=clamp(roughnessFactor+.37*(grit-.5)-wet*.24,.23,1.);
 if(kind==1){
 float patina=layer.b*.42+marks*.38+layer.r*.20;
 float verdigris=smoothstep(.513,.605,patina+.042*up);
 float rust=smoothstep(.049,.105,.54-patina);
 diffuseColor.rgb*=.65+.7*layer.g+micro*.42;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.139,.049,.019),rust*.56);
 float chips=smoothstep(.632,.699,layer.g*.55+marks*.45+.21*micro);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.392,.28),chips*.84);
 roughnessFactor+=.21*rust-.13*chips;
 
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.072,.142,.115),verdigris*.78);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.067,.028),.42*(1.-smoothstep(.3,.43,marks)));
 metalnessFactor*=.42+brush;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.26,.63,.11))),.22);
 }else if(kind==0){
 vec3 geometric=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
 normal=normalize(mix(normal,geometric,.32));
 float contour=1.-smoothstep(.002,.019+fwidth(seam),seam);
 float edge=(1.-smoothstep(.002,.017,abs(seam-.026)))*smoothstep(.42,.59,brush);
 diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.66,.78,.87),diffuseColor.rgb*vec3(1.18,1.06,.87),smoothstep(.34,.6,layer.r));
 diffuseColor.rgb*=max(.25,.48+.94*layer.g+.23*micro-.57*contour+.36*edge);
 float lichen=smoothstep(.43,.60,marks*.48+.52*layer.r+.073*up)*up;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.165,.187,.073)*(.4+brush),lichen*.8);
 diffuseColor.rgb*=.72+.28*smoothstep(.0,.08,abs(stain-.29));
 float tide=wp.y+.36*(stain-.5)+.09*micro;
 float damp=1.-smoothstep(.08,.63,tide);
 float salt=1.-smoothstep(.01,.09,abs(tide-.28));
 diffuseColor.rgb*=mix(vec3(.91,.95,1.04),vec3(.65,.73,.82),damp);
 diffuseColor.rgb+=vec3(.036,.031,.023)*salt*brush;
 roughnessFactor=mix(roughnessFactor,.24+.18*grit,damp);
 }
 normal=normalize(normal+.33*vec3((brush-.5)+(layer.g-.5),(grit-.5)+micro*.51,0.));
`
