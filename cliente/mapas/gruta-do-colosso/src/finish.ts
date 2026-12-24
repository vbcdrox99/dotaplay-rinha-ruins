import * as T from 'three'
// Escurecimento de contato em espaço de tela. Os dois lados de um mesmo
// eixo se compensam nos planos inclinados, evitando uma borda na água.
export function finish(renderer:T.WebGLRenderer){
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:2,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const uniforms={strength:{value:1},ink:{value:target.texture},depthMap:{value:target.depthTexture},pixel:{value:new T.Vector2()},clip:{value:new T.Vector2()},pan:{value:0}}
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 st;
 uniform vec2 pixel,clip;
 uniform float pan,strength;
 
 uniform sampler2D ink,depthMap;
 float depth(vec2 uv){
 float z=texture2D(depthMap,uv).x;
 return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
 }
 float occlusion(float x,float r){
 return clamp(x/r,-1.,1.)*(1.-smoothstep(.47,2.8,abs(x)));
 }
 void main(){
 float d=depth(st),ao=0.,outline=0.;
 vec2 dir=vec2(1.,0.);
 for(int i=0;i<10;i++){
 float radius=1.08+float(i*i)*.18;
 vec2 p=dir*pixel*radius;
 float l=d-depth(st-p),h=d-depth(st+p);
 float scale=.84*d*pixel.y*radius+.003;
 ao+=max(0.,occlusion(l,scale)+occlusion(h,scale)-.16);
 if(i<3)outline+=smoothstep(scale*2.1,scale*6.,max(-l,-h));
 dir=mat2(.362,.932,-.932,.362)*dir;
 }
 vec3 color=texture2D(ink,st).rgb;
 if(pan>.5){
 // Projeção da abertura zenital na câmera fixa do panorama.
 vec2 a=(st-vec2(.498,1.081))*vec2(1.778,1.);
 float angle=a.x/max(.05,-a.y);
 float ray=pow(.5+.5*cos(angle*20.+.6*sin(angle*42.)),5.);
 float veil=exp(-1.45*abs(angle+.46))*(.6+.28*ray+.14*cos(angle*6.));
 float amount=smoothstep(12.,31.,d)*smoothstep(.22,1.,st.y)*veil;
 color+=vec3(1.,.948,.801)*amount*strength*.36;
 }
 vec3 shoulder=max(color-.61,0.);
 color=min(color,vec3(.61))+shoulder/(1.+2.31*shoulder);
 color*=exp(-.088*ao-.098*outline);
 vec2 p=st-.5;
 float vignette=smoothstep(.075,.52,dot(p,p));
 color*=1.-(.44+pan*.29)*vignette;
 float light=dot(color,vec3(.24,.68,.08));
 color=mix(vec3(light),color,1.06);
 color=pow(max(color,vec3(0.)),vec3(1.045,1.029,1.025))*1.12;
 float leaf=smoothstep(.0,.095,color.g-max(color.b,color.r*.83));
 float lum=dot(color,vec3(.24,.68,.08));
 color=mix(color,vec3(lum),.09+.47*leaf);
 color*=1.-.29*leaf;
 color*=mix(vec3(.88,.97,1.06),vec3(1.1,1.025,.93),smoothstep(.06,.58,lum)*strength);
 color+=vec3(.002,.003,.005)*(1.-smoothstep(.0,.08,lum));
 color*=1.+.21*(1.-strength)*(1.-smoothstep(.03,.22,lum));
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
 }`}))
 quad.frustumCulled=false
 return (world:T.Scene,view:T.PerspectiveCamera,w:number,h:number,pan:boolean,light:number)=>{
 const ratio=renderer.getPixelRatio(),x=Math.round(w*ratio),y=Math.round(h*ratio)
 target.setSize(x,y)
 uniforms.strength.value=[1,.56,.065][light];uniforms.pixel.value.set(1/x,1/y);uniforms.clip.value.set(view.near,view.far);uniforms.pan.value=Number(pan)
 renderer.setRenderTarget(target);renderer.render(world,view)
 renderer.setRenderTarget(null);renderer.render(quad,camera)
 }
}
