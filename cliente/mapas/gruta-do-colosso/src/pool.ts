import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {getTerrainHeight} from './scene/buildTerrain'
import {grain} from './pigment'
export function pool(){
 const lake=new Reflector(new T.PlaneGeometry(48,48),{textureWidth:768,textureHeight:512,multisample:0,clipBias:.001})
 lake.rotation.x=-Math.PI/2
 const mat=lake.material as T.ShaderMaterial
 const shore=new Uint8Array(256*256)
 for(let i=0;i<shore.length;i++)shore[i]=Math.min(255,Math.max(0,128+getTerrainHeight((i%256-127.5)/8,(Math.floor(i/256)-127.5)/8)*950))
 const bed=new T.DataTexture(shore,256,256,T.RedFormat)
 bed.magFilter=bed.minFilter=T.LinearFilter;bed.needsUpdate=true
 mat.uniforms.bed={value:bed}
 mat.uniforms.wake={value:Array.from({length:6},()=>new T.Vector3(0,0,-20))};mat.uniforms.grain={value:grain};mat.uniforms.time={value:0};mat.uniforms.skyTint={value:new T.Color()}
 mat.vertexShader='varying vec3 wp;\n'+mat.vertexShader.replace('void main() {','void main() { wp=(modelMatrix*vec4(position,1.)).xyz;')
 mat.fragmentShader=`
 varying vec3 wp;
 varying vec4 vUv;
 uniform sampler2D tDiffuse,grain,bed;
 uniform vec3 skyTint;
 
 uniform float time;uniform vec3 wake[6];
 float rings(vec2 center,float offset){
 float dist=length(wp.xz-center);
 float d=dist*19.-time*4.3+offset;
 return (smoothstep(.74,.997,sin(d))*.48+.59*exp(-dist*4.2))*exp(-dist*1.23);
 }
 void main(){
 vec2 uv=wp.xz*vec2(.085,.29);
 float a=texture2D(grain,uv+vec2(.013,.05)*time).r-.5;
 float b=texture2D(grain,uv.yx*1.8-vec2(.05,.017)*time).r-.5;
 float d=length(wp.xz-vec2(0.,1.5));
 float ripple=sin(d*26.-3.*time+2.*a)*exp(-abs(d-1.56)*2.);
 float depth=.5-texture2D(bed,.5+wp.xz/32.).r;
 float streak=texture2D(grain,wp.xz*vec2(.23,1.61)+vec2(0.,time*.049)).r;
 float foam=(rings(vec2(-1.74,-4.9),0.)+rings(vec2(.98,-6.2),1.7)+rings(vec2(2.87,-7.8),2.9)+rings(vec2(-2.93,-5.76),3.1));
 float ring=sin(13.*d+2.4*a+1.13*b+sin(wp.x*4.)*.45-time*2.43);
 float halo=smoothstep(.79,.99,ring)*smoothstep(.39,.64,streak)*exp(-abs(d-1.82)*1.72);
 float crest=0.;
 for(int i=0;i<6;i++){
 float age=time-wake[i].z;
 float r=length(wp.xz-wake[i].xy)-age*1.23;
 crest+=exp(-abs(r)*16.)*max(0.,1.-age*.81);
 }
 ripple+=crest;
 vec2 off=vec2(b,a)*.023+vec2(.002,.004)*ripple;
 vec3 refl=texture2D(tDiffuse,vUv.xy/vUv.w+off).rgb;
 float f=1.-abs(normalize(cameraPosition-wp).y);
 float glow=1.-smoothstep(1.,11.,length(wp.xz-vec2(0.,-2.)));
 vec3 base=mix(vec3(.008,.022,.027),vec3(.091,.175,.177),glow)*(.88+a*.57+b*.22);
 base+=vec3(.46,.67,.69)*crest; base+=vec3(.5,.68,.69)*(smoothstep(.31,.52,a+b*.52)+smoothstep(.72,1.,ripple))*.6;
 vec3 water=mix(base*skyTint,min(refl,vec3(1.6)),.28+.56*f*f);
 float edge=(1.-smoothstep(.001,.12,depth))*(.22+.78*streak);
 water*=mix(.93,.41,edge);
 water*=1.-.41*smoothstep(2.8,7.2,wp.z);
 float shadow=min(length((wp.xz-vec2(-5.1,-.59))*vec2(1.,.77)),length((wp.xz-vec2(1.67,-2.16))*vec2(1.,.67)));
 shadow=min(shadow,length(wp.xz-vec2(7.58,-5.98)));
 water*=mix(.31,1.,smoothstep(.39,1.58,shadow+.13*a));
 float glint=smoothstep(.71,.83,streak+.21*b)*(.1+glow*.51);
 float broken=smoothstep(.32,.68,streak+.36*a-.21*b);
 float opening=exp(-.12*dot(wp.xz-vec2(-.6,-5.),wp.xz-vec2(-.6,-5.)));
 water*=vec3(.53,.51,.62)+.29*opening;
 water+=skyTint*vec3(.81,.87,.94)*(halo*.23+foam*.57+glint*.48+.13*edge)*broken;
 water+=vec3(.11,.083,.048)*opening*streak;
 gl_FragColor=vec4(water,1.);
 #include <colorspace_fragment>
 }`
 return lake
}
