import {brokenFloor} from './fracture'
import * as T from 'three'
import {getTerrainHeight} from './terreno'
import {vid} from './timing'
import {radius as hitRadius} from './landing'

const ease=T.MathUtils.smoothstep, tau=Math.PI*2
type Surface=(g:T.BufferGeometry,s:string)=>T.Mesh<T.BufferGeometry,T.ShaderMaterial>
export function vidFX(root:T.Group,surface:Surface){
 const group=new T.Group()
 group.visible=false
 root.add(group)
 const seal=surface(new T.PlaneGeometry(3.6,3.6,32,32).rotateX(-Math.PI/2),`
 void main(){
  vec2 p=(st-.5)*3.6;
  float r=length(p), a=atan(p.y,p.x);
  float t=smoothstep(.04,.37,age), d=r-(.38+.87*t);
  float flow=sin(3.*a-10.*age+.19*sin(6.*a));
  vec3 purple=tint(vec3(.55,.08,1.));
  vec3 c=purple*(.48*line(d,.17)+.74*line(d+.13,.024)+.23*line(d-.05*flow,.09));
  c+=glint(vec3(.87,.54,1.))*(line(d,.018)+line(d+.11+.073*flow,.014)*(.67+.33*flow));
  c+=purple*line(d+.27,.009)*smoothstep(.14,.9,sin(9.*a+age*4.));
  gl_FragColor=vec4(c,smoothstep(.04,.17,age)*(1.-smoothstep(.79,1.14,age)));
 }`)
 const crescent=surface(new T.PlaneGeometry(5.6,5.6,42,42).rotateX(-Math.PI/2),`
 void main(){
  vec2 p=(st-.5)*5.6;
  float angle=atan(p.y,p.x)+age*4.2;
  float r=length(p);
  float orbit=1.58-1.12*pow(1.-smoothstep(0.,.27,age),2.);
  float phase=cos(2.*angle);
  float d=r-orbit+.15*sin(2.*angle);
  float sweep=smoothstep(-.86,.75,phase);
  vec3 c=(gold*line(d,.115)+white*line(d,.021))*sweep;
  c+=tint(vec3(.55,.08,1.))*line(d+.24,.046)*(1.-sweep);
  c+=gold*.36*line(d-.22,.028)*smoothstep(.0,.68,cos(2.*angle+.8));
  c+=gold*.69*exp(-r*2.-age*7.);
  gl_FragColor=vec4(c,1.-smoothstep(.29,.92,age));
 }`)
 const extent=hitRadius*2.2
 // Duas frentes giram até o limite real do golpe. O centro fica livre na descida.
 const orbit=surface(new T.PlaneGeometry(extent,extent,42,42).rotateX(-Math.PI/2),`
 void main(){
  vec2 p=(st-.5)*2.2;
  float r=length(p),a=atan(p.y,p.x);
  float open=smoothstep(-.58,-.22,age);
  float front=.16+.83*open;
  float head=.5+.5*cos(a*2.-age*16.+r*5.);
  float flow=sin(11.*a+age*22.)+.5*sin(19.*a-age*35.);
  float d=r-front+.009*flow+.14*(1.-open)*(1.-head);
  float w=max(.008,.65*fwidth(r));
  float wire=line(d,w)*(.58+1.6*head);
  float tail=line(d+.052+.035*sin(3.*a-age*13.),w)*head;
  float flame=line(d,.05+.06*head)*head;
  float hit=smoothstep(-.04,.025,age);
  vec3 c=glint(white)*(wire+tail)+accent*(flame+wire*.6+hit*line(d,.1));
  gl_FragColor=vec4(c,smoothstep(-.59,-.47,age)*(1.-smoothstep(.02,.31,age)));
 }`)
 const cracks=surface(new T.PlaneGeometry(extent,extent,42,42).rotateX(-Math.PI/2),`
 void main(){
  vec2 p=(st-.5)*2.2;
  float r=length(p), a=atan(p.y,p.x);
  float front=1.-exp(-8.*age), d=r-front;
  float grit=sin(41.*p.x+sin(27.*p.y))*sin(53.*p.y+2.*p.x);
  float path=5.*a+.31*sin(17.*r+3.*a)+.12*sin(39.*r)+.13*grit;
  float branch=max(0.,r-.38-.12*cos(6.*a));
  float seam=abs(sin(path))*r;
  float fork=abs(sin(path+branch*5.))*r;
  float fissure=line(seam,.032)+.56*line(fork,.019)*smoothstep(.01,.09,branch);
  float heat=exp(-3.4*max(0.,age-.25*r))*(1.-smoothstep(.63,1.,r+.07*grit));
  vec3 c=(accent*fissure+glint(white)*line(seam,.011))*heat;
  c+=gold*line(seam,.022)*exp(-abs(d+.13)*14.);
  c+=accent*(line(d,.017)+.32*line(d+.054+.016*grit,.009))
    *(.58+.34*sin(7.*a+age*9.))*(1.-smoothstep(.17,.61,age));
  c+=white*exp(-9.*r-8.*age);
  gl_FragColor=vec4(c,(1.-smoothstep(.01,.05,d))*(1.-smoothstep(.83,1.32,age)));
 }`)
 // Volutas finas sobre a marca de carga e onda de ar no impacto.
 const wind=surface(new T.CylinderGeometry(1,1,1,64,1,true).translate(0,.5,0),`
 void main(){
  float x=st.x*6.283185, y=st.y;
  float h=.51+.24*sin(2.*x+age*8.);
  float l=sin(3.*x-12.*age);
  float a=.5+.5*l;
  vec3 c=glint(vec3(.85,.72,.98))*(line(y-h,.026)+.34*line(y-h-.061,.012)+.23*line(y-h,.13))*a;
  if(age<0.)c=tint(vec3(.46,.048,.98))*pow(1.-y,2.)*(.17+pow(.5+.5*sin(13.*x+3.*y+age*12.),4.));
  gl_FragColor=vec4(c,age<0.?smoothstep(-1.3,-.91,age)*(1.-smoothstep(-.66,-.35,age)):1.-smoothstep(.36,.82,age));
 }`)
 // Painéis cruzados com contorno afilado. Cada foco abre para fora da cratera.
 const plumeGeometry=new T.BufferGeometry()
 const verts:number[]=[],uv:number[]=[],idx:number[]=[]
 for(let i=0;i<12;i++){
  const angle=i*tau/12+.09*Math.sin(23*i), radius=1.38+.23*Math.cos(i*13)
  for(let j=0;j<2;j++){
   const start=verts.length/3
   for(let y=0;y<=6;y++)for(const side of [-1,1]){
    const u=y/6, radial=radius+u*(.36+.26*Math.sin(i*3.7))
    const lateral=side*(.43-.18*u),a=angle+j*1.32
    verts.push(Math.sin(angle)*radial+Math.cos(a)*lateral,u*(1.05+.34*Math.sin(5.2*i)),
     Math.cos(angle)*radial-Math.sin(a)*lateral)
    uv.push(i*2+(side+1)*.5,u)
   }
   for(let k=start;k<start+12;k+=2)idx.push(k,k+1,k+2,k+2,k+1,k+3)
  }
 }
 plumeGeometry.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 plumeGeometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 plumeGeometry.setIndex(idx)
 const flames=surface(plumeGeometry,`
 void main(){
  float i=floor(st.x*.5), x=st.x-2.*i-.5, y=st.y;
  float phase=i*13.+y*7.-age*11.;
  float d=x+.082*sin(phase)+.041*sin(phase*2.18+4.*x);
  float h=.78+.13*sin(4.*phase*.24)+.07*cos(32.*x+age*5.);
  float w=max(0.,h-y);
  float f=line(d,.012+.24*w)+.59*line(d-.19,.005+.093*w);
  vec3 color=mod(i,3.)<.5?tint(vec3(.57,.055,1.)):vec3(1.,.35,.012);
  vec3 c=color*(f+.22*line(d,.32))+white*line(d,.048)*w;
  gl_FragColor=vec4(c,smoothstep(0.,.25,w)*(1.-smoothstep(.29,.5,abs(x)))*(1.-smoothstep(.89,1.53,age)));
 }`)
 // Fratura irregular com uma face de clivagem e lascas claras na borda.
 const rock=new T.DodecahedronGeometry(1)
 const vertices=rock.getAttribute('position'),tones=[]
 const tone=new T.Color()
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
  const s=1+.19*Math.sin(7*x+13*y-4*z)
  const plane=.44+.26*x-.18*z
  vertices.setXYZ(i,x*s,Math.min(plane,y*s),z*s+.19*y)
  tone.set(y*s>=plane?0xb1a996:y<-.35?0x353433:0x696764)
  tones.push(tone.r,tone.g,tone.b)
 }
 rock.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 rock.computeVertexNormals()
 const debris=new T.InstancedMesh(rock,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}),23)
 for(let i=0;i<debris.count;i++)debris.setColorAt(i,tone.setScalar(.48+.5*(i*.617%1)))
 const temp=new T.Object3D()
 debris.frustumCulled=false
 const floor=brokenFloor(group)
 group.add(seal,crescent,cracks,wind,flames,debris,orbit)
 const from=new T.Vector3(),center=new T.Vector3()
 function align(mesh:ReturnType<Surface>,base:T.Vector3){
  mesh.position.copy(base)
  const pos=mesh.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
   pos.setY(i,Math.max(.015,getTerrainHeight(base.x+pos.getX(i),base.z+pos.getZ(i)))+.05-base.y)
  }
  pos.needsUpdate=true
 }
 function anchor(start:T.Vector3,impact:T.Vector3,jump:boolean){
  from.copy(start)
  from.y=Math.max(.04,from.y+.05)
  center.copy(impact)
  align(seal,from)
  align(jump?cracks:crescent,center)
  if(jump){
   align(orbit,center)
   floor.anchor(center)
  }
  flames.position.copy(center)
 }
 function update(t:number,jump:boolean){
  group.visible=true
  const elapsed=(t-vid.impact)/1000
  const slam=elapsed>=0
  orbit.visible=jump&&elapsed>-.59&&elapsed<.31
  orbit.material.uniforms.age.value=elapsed
  floor.update(jump?elapsed:-1)
  seal.visible=!jump&&t<1140
  seal.material.uniforms.age.value=t/1000
  crescent.visible=slam&&!jump&&elapsed<.92
  crescent.material.uniforms.age.value=elapsed
  cracks.visible=slam&&jump
  cracks.material.uniforms.age.value=elapsed
  wind.visible=!jump&&(seal.visible||elapsed>.06&&elapsed<.82)
  wind.position.copy(slam?center:from)
  wind.material.uniforms.age.value=elapsed
  const radius=slam?.44+1.97*ease(elapsed,0,.58):1.23
  wind.scale.set(radius,slam?1.98*ease(elapsed,.05,.48):.69,radius)
  flames.visible=jump?elapsed>.015&&elapsed<.58:elapsed>.04
  flames.material.uniforms.age.value=jump?elapsed*2.65:elapsed
  flames.scale.y=jump?1.72*ease(elapsed,.015,.13)*(1-ease(elapsed,.14,.58)):
   ease(elapsed,.04,.19)*(.89+.56*Math.exp(-Math.abs(elapsed-.26)*6))*(1-ease(elapsed,1.1,1.54))
  debris.visible=jump&&slam&&elapsed<1.34
  if(!debris.visible)return
  for(let i=0;i<debris.count;i++){
   const a=i*2.4,seed=(i*.32193)%1,u=Math.max(0,elapsed-.025-.17*(i*.7367%1))
   const mass=i%4===0?.81+.19*seed:.12+.46*seed
   const flight=.28+.36*(1-mass)+.16*seed
   const bounce=Math.max(0,u-flight)
   const radius=.16+(.48+(i*.8137%1)*1.12)*(1-Math.exp(-5*Math.min(u,flight*1.3)))
   const h=6*(u*Math.max(0,flight-u)+bounce*Math.max(0,flight*.3-bounce))
   temp.position.copy(center)
   temp.position.x+=Math.cos(a)*radius
   temp.position.z+=Math.sin(a)*radius
   const size=(.033+.077*mass)*ease(u,0,.035)*(1-ease(elapsed,1.02,1.34))
   const thickness=.42+.41*(i*.4721%1)
   temp.position.y=Math.max(.015,getTerrainHeight(temp.position.x,temp.position.z))+h+thickness*size*.7
   const spin=Math.min(u,flight*1.3)
   const tumble=spin-flight*1.3
   temp.rotation.set(tumble*(6+seed*4),a+spin*6,tumble*(9-4*mass))
   temp.scale.set(size,thickness*size,(.89+.66*seed)*size)
   temp.updateMatrix()
   debris.setMatrixAt(i,temp.matrix)
  }
  debris.instanceMatrix.needsUpdate=true
 }
 return {anchor,update,show:(visible:boolean)=>{group.visible=visible}}
}
