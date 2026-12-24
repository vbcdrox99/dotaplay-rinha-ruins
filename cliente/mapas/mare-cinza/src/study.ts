import {grove} from './grove'
import {bankX,streamWidth,waterHeight} from './geology'
import * as T from 'three'
import {mulberry32} from './utils/noise'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export function study(scene:T.Scene,height:(x:number,z:number)=>number){
 const rand=mulberry32(953),group=new T.Group()
 group.visible=false;scene.add(group)
 const {sin,cos,PI}=Math
 const solid:T.BufferGeometry[]=[],leaf:T.BufferGeometry[]=[],metal:T.BufferGeometry[]=[],glass:T.BufferGeometry[]=[]
 function paint(arr:T.BufferGeometry[],geo:T.BufferGeometry,col:number,shade=.24){
  const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,n=g.attributes.normal,c=new T.Color(col)
  const a=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
   const k=.91+n.getY(i)*shade+.075*sin(p.getX(i)*13+p.getY(i)*5+cos(p.getZ(i)*12))
   a.set([k*c.r,k*c.g,k*c.b],3*i)
  }
  g.setAttribute('color',new T.BufferAttribute(a,3));arr.push(g)
 }
 const iron=0x7c8c92
 // Aro de ferro preso ao selo. Pedra de vidro lascada sobre o núcleo e nos encaixes.
 for(const r of [.59,1.55])paint(metal,new T.TorusGeometry(r,.036,6,64).rotateX(-PI/2).translate(0,.16,-1),iron)
 paint(glass,new T.SphereGeometry(.53,24,8,0,PI*2,0,PI*.5).scale(1,.24,1).translate(0,.133,-1),0x55d3d4)
 for(let i=0;i<12;i++){
  const a=i*PI/6,u=cos(a),v=sin(a)
  paint(metal,new T.BoxGeometry(.28,.105,.138).rotateY(-a).translate(u*1.53,.147,v*1.53-1),i%3?iron:0xa98f62)
  paint(metal,new T.CylinderGeometry(.053,.06,.028,6).translate(u*1.54,.21,v*1.54-1),0xc4ae88)
  if(i===4||i===8)continue
  const g=new T.Shape()
  g.absarc(0,0,1.42,.063,.453,false);g.absarc(0,0,1.21,.453,.063,true)
  paint(glass,new T.ExtrudeGeometry(g,{depth:.038,bevelSegments:1,bevelSize:.014,bevelThickness:.013,curveSegments:12}).rotateX(-PI/2).rotateY(a).translate(0,.116,-1),i%3?0x66c6c8:0xa8dfcb)
 }
 for(let i=0;i<15;i++){
  const a=(i%2?2.4:4.47)+rand()*.31,r=1.81+rand()*.61,u=r*cos(a),v=r*sin(a)-1
  const g=new T.Shape();g.moveTo(0,0);g.lineTo(.04+rand()*.115,.012);g.lineTo(.03,.028+rand()*.07)
  paint(glass,new T.ExtrudeGeometry(g,{depth:.015,bevelEnabled:false}).rotateX(-PI/2).rotateY(rand()*6).translate(u,height(u,v)+.023,v),0x9acac1)
 }
 for(const s of [-1,1]){
  for(const h of [.49,.66,1.37,2.18]){
   const a=s*(1.82-.13*Math.abs(h-1.57))
   paint(metal,new T.BoxGeometry(.53,.115,.24).rotateZ(s*.16).translate(a,h,-6.65),iron)
   for(const k of [-1,1])paint(metal,new T.CylinderGeometry(.047,.06,.078,6).rotateX(PI/2).translate(a+k*.21,h+s*k*.03,-6.5),0xac875d)
  }
 }
 // Os vértices das duas margens acompanham a depressão esculpida no terreno.
 const channel=new T.PlaneGeometry(2,16,14,176),p=channel.attributes.position
 for(let i=0;i<p.count;i++){
  const u=p.getX(i),v=p.getY(i)+1
  p.setXYZ(i,bankX(v)+u*streamWidth(v),waterHeight(v)+.01,v)
 }
 channel.computeVertexNormals()
 const obstacles:T.Vector4[]=[], wet:T.BufferGeometry[]=[]
 // O mesmo conjunto de coordenadas alimenta a pedra visível e a esteira.
 for(const [z,side,r] of [[-4.1,-1,.23],[-2.7,1,.19],[-.55,-1,.22],[1.35,1,.25],[3.42,-1,.31],[4.35,1,.22],[6,-1,.2]]){
  const x=bankX(z)+side*streamWidth(z)*.77
  obstacles.push(new T.Vector4(x,z,r,(bankX(z+.15)-bankX(z-.15))/.3))
  for(let i=0;i<14;i++){
   const a=i?z+(rand()-.5)*1.54:z
   const b=i?bankX(a)+side*(streamWidth(a)+rand()*.41):x
   const radius=i?r*(.18+rand()*.59):r
   const h=i?height(b,a):waterHeight(a)+.022
   const stone=new T.IcosahedronGeometry(radius,1).scale(.92,.59,1.22).rotateY(rand()*2).translate(b,h,a)
   paint(wet,stone,0x405354)
   if(i%3===0){
    for(let k=0;k<6;k++){
     const u=cos(k*2.4)*radius*.51,v=sin(k*2.4)*radius*.49
     paint(solid,new T.IcosahedronGeometry(radius*(.29+rand()*.29),0).scale(1,.44,1.3).translate(b+u,h+radius*.46,a+v),k%3?0x586733:0x78844a)
    }
   }
   if(i%4===1)for(let j=0;j<10;j++){
    const blade=new T.PlaneGeometry(.052,.23+rand()*.31,1,3),q=blade.attributes.position
    for(let k=0;k<8;k++){
     const f=1-Math.floor(k/2)/3
     q.setXYZ(k,q.getX(k)*(1.06-f),q.getY(k)+blade.parameters.height/2,.24*f*f)
    }
    blade.rotateY(j*2.4).translate(b,height(b,a)-.04,a);blade.computeVertexNormals()
    paint(leaf,blade,j%3?0x687440:0xb19551)
   }
  }
 }
 batch(wet,new T.MeshStandardMaterial({vertexColors:true,roughness:.31}))
 const rings=Array.from({length:4},()=>new T.Vector3(0,0,-100))
 let lastX=NaN,lastZ=NaN,index=0
 function contact(t:number,pos:T.Vector3){
  const {x,z}=pos
  if(z< -6.7||z>8.75||Math.abs(x-bankX(z))>streamWidth(z)*.99){lastX=NaN;return}
  if(!Number.isFinite(lastX)||Math.hypot(x-lastX,z-lastZ)>.62){
   rings[index++%4].set(x,z,t);lastX=x;lastZ=z
  }
 }

 const wind={value:0},time={value:0}
 const stream=new T.Mesh(channel,new T.ShaderMaterial({
  uniforms:{time,rings:{value:rings},rocks:{value:obstacles},light:{value:1}},transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:'varying vec2 v,worldXZ; void main(){v=uv;worldXZ=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 v,worldXZ; uniform vec4 rocks[7]; uniform vec3 rings[4]; uniform float time,light;
  float grain2(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float wash(vec2 p){
   vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
   return mix(mix(grain2(a),grain2(a+vec2(1,0)),b.x),mix(grain2(a+vec2(0,1)),grain2(a+1.),b.x),b.y);
  }
  void main(){
   float t=time*.41,y=v.y*16.;
   float x=v.x+.023*sin(4.*y-t)+.016*sin(9.*y-2.*t);
   float d=abs(x*2.-1.);
   float current=wash(vec2(x*6.,y*1.3-t));
   float eddy=wash(vec2(x*14.+current*2.,y*3.-t*2.));
   float ripple=wash(vec2(x*7.+eddy*.93,y*10.-t*3.+current*2.3+eddy*.87));
   float depth=1.-smoothstep(.37,.97,d+.11*eddy);
   float poolTone=wash(vec2(x*3.,y*1.22)+current*.37);
   vec3 c=mix(vec3(.098,.144,.095),vec3(.007,.042,.059),depth);
   c+=vec3(.015,.124,.126)*(.19+.5*current+.45*smoothstep(.48,.55,eddy));
   float sky=smoothstep(.42,.71,poolTone+.23*ripple-.09*eddy);
   vec3 tint=mix(vec3(.25,.49,.63),vec3(.64,.38,.21),1.-smoothstep(.0,.29,abs(light-.67)));
   c+=tint*sky*(.08+.26*smoothstep(.49,.63,ripple));
   float fleck=smoothstep(.72,.85,ripple)*smoothstep(.39,.65,poolTone);
   float seam=1.-smoothstep(.008,.036,abs(d+.073*eddy-.88));
   c+=vec3(.77,.87,.78)*(fleck*.52+.39*seam*smoothstep(.37,.68,current));
   c*=.52+.48*smoothstep(.0,3.1,abs(y-2.65)+x);
   float foam=0.,wake=0.;
   for(int i=0;i<7;i++){
    vec4 rock=rocks[i];
    vec2 q=(worldXZ-rock.xy)/rock.z;
    q.x-=rock.w*max(q.y,0.)*.72;
    float edge=length(q*vec2(1.,.84))+.15*(eddy-.5);
    foam+=1.-smoothstep(.045,.27,abs(edge-1.04));
    float tail=smoothstep(.0,.8,q.y)*(1.-smoothstep(1.,4.4,q.y));
    wake+=tail*(1.-smoothstep(.08,.46,abs(abs(q.x)-.75-.13*q.y+.35*(current-.5))));
   }
   c=mix(c,vec3(.035,.095,.097),.42*smoothstep(.68,.99,d));
   c+=vec3(.42,.57,.51)*(foam*(.29+.71*ripple)+wake*smoothstep(.32,.79,eddy));
   for(int i=0;i<4;i++){
    float age=time-rings[i].z;
    vec2 delta=worldXZ-rings[i].xy-vec2(0.,age*.14);
    float radius=length(delta)+.023*(eddy-.5)-.78*age;
    float wave=1.-smoothstep(.012,.065,abs(radius));
    wave+=.4*(1.-smoothstep(.01,.046,abs(radius+.16)));
    c+=vec3(.41,.68,.69)*wave*step(0.,age)*(1.-smoothstep(.09,1.15,age));
   }
   gl_FragColor=vec4(c*light,.83*(1.-smoothstep(.9,1.05,d))*smoothstep(0.,.08,v.y)*(1.-smoothstep(.9,1.,v.y)));
   #include <colorspace_fragment>
  }`
 }))
 group.add(stream);grove(group,height,wind,time,stream.material.uniforms.light)
 const leaves=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.66})
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 for(const m of [leaves,depth])m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{wind,time})
  if(m===leaves)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight+=sqrt(diffuseColor.rgb)*vec3(.08,.13,.09)*(.82+.18*sin(vViewPosition.x*17.));
    #include <opaque_fragment>`)
  s.vertexShader='uniform float wind,time;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   transformed.x+=wind*smoothstep(1.8,5.2,position.y)*(.16*sin(time*2.+position.z)+.058*cos(time*3.+position.x*4.));
  `)
 }
 function batch(geos:T.BufferGeometry[],mat:T.Material,shadow=true){
  const mesh=new T.Mesh(mergeGeometries(geos),mat)
  mesh.receiveShadow=true;mesh.castShadow=shadow;group.add(mesh);return mesh
 }
 const bark=new T.MeshStandardMaterial({vertexColors:true,roughness:.84})
 bark.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 localPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPoint=position;')
  s.fragmentShader='varying vec3 localPoint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float fibre=.67+.22*sin(23.*localPoint.x+19.*localPoint.z+2.*sin(3.*localPoint.y))+.1*cos(54.*localPoint.z);
    outgoingLight=(outgoingLight+sqrt(diffuseColor.rgb)*vec3(.26,.22,.16))*fibre;
    #include <opaque_fragment>`)
 }
 batch(solid,bark)
 batch(leaf,leaves).customDepthMaterial=depth
 const steel=new T.MeshStandardMaterial({vertexColors:true,roughness:.33,metalness:.85})
 steel.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 r=reflect(-normalize(vViewPosition),normal);
   outgoingLight+=vec3(.17,.24,.31)*(.12+.38*smoothstep(-.32,.8,r.y)+.43*pow(abs(r.x),8.));
   #include <opaque_fragment>`)
 }
 batch(metal,steel)
 const paneMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.15,transparent:true,opacity:.51,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
 const panes=batch(glass,paneMat,false)
 const rim=new T.LineSegments(new T.EdgesGeometry(panes.geometry,26),new T.LineBasicMaterial({color:0xc5f8e8,transparent:true,opacity:.31}))
 group.add(rim)
 return {group,update:(t:number,speed:number,night:boolean,sunset:boolean,pos:T.Vector3)=>{contact(t,pos);stream.material.uniforms.light.value=night?.24:sunset?.67:1;time.value=t;wind.value=speed}}
}
