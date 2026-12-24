import * as T from 'three'
import {scene} from './form'
import {mulberry32} from './utils/noise'
import {grain} from './pigment'
export function flow(){
 const rand=mulberry32(916),clock={value:0},sun={value:1}
 const mats=new T.ShaderMaterial({uniforms:{clock,sun,grain:{value:grain}},side:T.DoubleSide,depthWrite:false,transparent:true,
 vertexShader:`
 varying vec2 st;varying float seed;uniform float clock;
 void main(){
 st=uv;seed=modelMatrix[3].x*9.;
 vec3 p=position;
 p.x+=.046*sin(seed+clock*1.3+p.y*2.)*(1.-uv.y);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
 fragmentShader:`
 varying vec2 st;varying float seed;uniform float clock,sun;uniform sampler2D grain;
 void main(){
 vec2 u=vec2(st.x*.29+seed,st.y*.62+clock*.44);
 float a=texture2D(grain,u).r,b=texture2D(grain,u*vec2(2.,.7)).r;
 float edge=smoothstep(0.,.26,min(st.x,1.-st.x));
 float alpha=edge*(.015+.78*smoothstep(.35,.72,a*.62+b*.38));
 gl_FragColor=vec4(vec3(.77,.93,1.)*sun*(.74+b*.62),alpha);
 #include <colorspace_fragment>
 }`})
 const streams=[[-2.04,-6.08,5.43,17,1.03],[1.89,-7.16,9.61,17,2.32],[-1.67,-5.01,0,5.11,.46],[-2.83,-5.89,0,4.79,.22],[.98,-6.27,0,7.04,.23],[2.94,-7.83,0,8.54,.29],[4.89,-8.15,0,7.49,.17]]
 for(const [x,z,b,t,w] of streams){
 for(let i=0;i<9;i++){
 const m=new T.Mesh(new T.PlaneGeometry(w*(.056+rand()*.33),t-b,1,10),mats)
 m.position.set(x+w*(rand()-.5),(t+b)/2,z+rand()*.33)
 m.rotation.y=rand()*2-1;scene.add(m)
 }}
 const data=new Float32Array(1300*3),g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(data,3))
 const spray=new T.Points(g,new T.ShaderMaterial({uniforms:{sun},transparent:true,depthWrite:false,
 vertexShader:`varying float life;
 void main(){
 vec4 eye=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*eye;
 float size=fract(float(gl_VertexID)*.61803);
 life=.52+.43*size;
 gl_PointSize=clamp((22.+130.*pow(size,6.))/max(2.,-eye.z),1.,7.);
 }`,
 fragmentShader:`uniform float sun; varying float life;
 void main(){
 float a=1.-smoothstep(.24,.51,length(gl_PointCoord-.5));
 gl_FragColor=vec4(vec3(1.84,2.1,2.25)*sun*sun,a*life);
 #include <colorspace_fragment>
 }`}))
 scene.add(spray);spray.frustumCulled=false;spray.renderOrder=4
 const drops=Array.from({length:1300},(_,i)=>{
 const [x,z,y,,,]=streams[i%10<7?i%2:2+i%5]
 const theta=rand()*6.28,speed=rand()*2.64
 return {x:x+(rand()-.5)*(y?1:.32),z:z+rand()*.68,y:y+(y?.09:0),dx:Math.cos(theta)*speed,dz:Math.sin(theta)*speed,lifetime:.07+rand()*.74,phase:rand()}
 })
 const leaves=scene.getObjectByName('folhas') as T.Mesh
 const position=leaves.geometry.attributes.position,rest=position.array.slice()
 return (t:number,light:number,profile:number)=>{
 clock.value=t;sun.value=[.65,.47,.24][light]
 
 const count=[1300,770,370][profile];g.setDrawRange(0,count)
 for(let i=0;i<count;i++){
 const a=drops[i],p=(t+a.phase)%a.lifetime
 data[3*i]=a.x+a.dx*p;data[3*i+1]=a.y+4.9*p*(a.lifetime-p);data[3*i+2]=a.z+a.dz*p
 }
 g.attributes.position.needsUpdate=true
 for(let i=2;i<position.count;i+=3){
 const x=rest[3*i];position.setX(i,x+.046*Math.sin(2.3*t+x*2+rest[3*i+2])+.019*Math.cos(5*t+i))
 }
 position.needsUpdate=true
 }
}
