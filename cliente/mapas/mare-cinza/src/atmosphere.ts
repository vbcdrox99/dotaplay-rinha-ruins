import {anchorB} from './direction'
import * as T from 'three'
export const envShaderTime={value:0}
export const advanced={value:0},wind={value:0},tip={value:new T.Color()},strength={value:1}
export function atmosphere(scene:T.Scene){
 const layers=new T.Group()
 scene.add(layers)
 const glow={value:new T.Color()},haze={value:new T.Color()}
 function veil(x:number,y:number,z:number,width:number,h:number,angle:number,back:boolean){
  const m=new T.ShaderMaterial({
   depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
   uniforms:{envShaderTime,wind,paint:back?glow:haze},
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
    varying vec2 v;uniform float envShaderTime,wind;uniform vec3 paint;
    void main(){
     vec2 p=2.*v-1.;
     float w=envShaderTime*wind*.16;
     float rim=1.-smoothstep(.03,1.,dot(p,p));
     float plume=.65+.24*sin(p.x*7.+w+1.8*cos(p.y*3.))+.11*sin(13.*p.y-w);
     gl_FragColor=vec4(paint,${back?'rim*rim*.58':'rim*plume*.47'});
     #include <colorspace_fragment>
    }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(width,h),m)
  mesh.position.set(x,y,z);mesh.rotation.y=angle;mesh.renderOrder=back?1:2
  layers.add(mesh)
 }
 veil(0,4,-16,24,19,0,true)
 veil(0,1.5,-10.6,16,6,0,false)
 for(const sign of [-1,1])for(let i=-1;i<=1;i++)veil(10.65*sign,1.94,6*i,8.8,5.5,-sign*1.12,false)
 return (n:number,climate:number,salt:boolean)=>{
  layers.visible=n>=8
  advanced.value=+layers.visible;wind.value=+(n>=9)
  glow.value.setHex((salt?[0xffda95,0xff9951,0xb1bcdf]:[0xffebba,0xffae6c,0x759ec7])[climate])
  haze.value.setHex((salt?[0x928993,0xa47871,0x554d6d]:[0xc8d7d5,0xc3a699,0x6084aa])[climate])
  tip.value.setHex([0xc8cb81,0xe9a54c,0x467e95][climate])
 }
}
export function dustShader(seed:number[]){
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(seed,3))
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{envShaderTime, strength,anchorB},
  vertexShader:`
   uniform float envShaderTime,anchorB;varying float fade;
   void main(){
    float t=envShaderTime;
    vec3 p=position;
    float f=fract(p.y+.049*t);
    fade=sin(3.14159*f);
    vec3 pos=vec3(p.x*19.-9.5+.56*sin(.46*t+p.y*12.),.14+5.*f,p.z*18.-11.+.39*cos(.42*t+p.x*7.));
    if(anchorB>.5&&p.x<.18){
     float theta=6.283*p.z+t*(.34+.18*p.y);
     float radius=1.05+.45*p.y;
     pos=vec3(radius*cos(theta),1.56+.93*radius*sin(theta),-6.10+.12*cos(theta));
     fade*=.93;
    }
    vec4 mv=modelViewMatrix*vec4(pos,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp((38.+48.*p.z)/max(.01,-mv.z),1.,6.);
   }`,
  fragmentShader:`
   varying float fade;uniform float strength;
   void main(){
    float radius=length(gl_PointCoord-.5);
    gl_FragColor=vec4(1.,.82,.55,(1.-smoothstep(.07,.5,radius))*fade*.75*strength);
   }`
 })
 const motes=new T.Points(geometry,material)
 motes.frustumCulled=false
 return motes
}
export function sealShader(cyan:T.MeshBasicMaterial,halo:T.MeshBasicMaterial){
 cyan.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{envShaderTime,wind,strength})
  s.fragmentShader='uniform float envShaderTime,wind,strength;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float pulse=.5+.5*sin(envShaderTime*1.76);
   outgoingLight=mix(outgoingLight,vec3(.19+.23*pulse,.61+.36*pulse,.69+.31*pulse),wind)*strength;
   #include <opaque_fragment>
  `)
 }
 halo.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{envShaderTime,wind,strength})
  s.vertexShader='uniform float envShaderTime,wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   vec3 transformed=position*mix(1.,.38+fract(envShaderTime*.37)*1.36,wind);
  `)
  s.fragmentShader='uniform float envShaderTime,wind,strength;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   diffuseColor.a*=mix(1.,.64*sin(fract(envShaderTime*.37)*3.14159),wind)*strength;
   #include <opaque_fragment>
  `)
 }
}
