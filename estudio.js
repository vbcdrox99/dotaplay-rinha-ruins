import * as T from './three.module.js';
import {criarChefe,criarRainha} from './criaturas.js';

const el=id=>document.getElementById(id);
const canvas=document.querySelector('canvas');
const r=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
r.toneMapping=T.ACESFilmicToneMapping;
r.toneMappingExposure=1.04;
const rainha=new URLSearchParams(location.search).has('rainha');
if(rainha){
  document.title='Rainha do Véu • Bestiário';
  document.querySelector('h1').textContent='Rainha do Véu';
  canvas.setAttribute('aria-label','Modelo 3D da Rainha do Véu');
  el('alternar').textContent='Almirante Abissal';
  el('alternar').href='/estudio';
  el('poses').href='rainha-poses.png';
}
const sc=new T.Scene(),a=rainha?criarRainha():criarChefe(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,80);
sc.add(a.raiz);
function sombra(x,z,sx,sz){
 const o=new T.Mesh(new T.PlaneGeometry(2,2).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;void main(){gl_FragColor=vec4(0.005,0.012,0.021,.77*exp(-3.9*dot(q,q)));}'}));
 o.scale.set(sx,1,sz);o.position.set(x,.001,z);sc.add(o);return o;
}
sombra(0,0,3,1.38);sombra(0,0,.88,.67);
const sombras=rainha?[]:[sombra(0,0,.85,.68),sombra(0,0,.85,.68)];

let giro=.22,altura=.125,pausa=false,andar=true,t=0,z=0,ultimo=0,drag;
const zoom=el('zoom');
function ajustar(){
  const aspecto=innerWidth/innerHeight,H=Math.max(rainha?3.42:2.87,3.05/aspecto);
  r.setPixelRatio(Math.min(devicePixelRatio,1.8));
  r.setSize(innerWidth,innerHeight);
  cam.left=-H*aspecto;cam.right=H*aspecto;cam.top=H;cam.bottom=-H;
  cam.updateProjectionMatrix();
}
addEventListener('resize',ajustar);
ajustar();
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);
  drag=[e.clientX,e.clientY,giro,altura];
};
canvas.onlostpointercapture=()=>drag=null;
canvas.onpointermove=e=>{
  if(!drag)return;
  giro=drag[2]-(e.clientX-drag[0])*.008;
  altura=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.006,-.08,1.36);
};
canvas.onwheel=e=>{e.preventDefault();zoom.value=Number(zoom.value)-e.deltaY*.001};
function marcha(v){
  andar=v;
  el('repouso').setAttribute('aria-pressed',String(!andar));
  el('andar').setAttribute('aria-pressed',String(andar));
  pausa=false;el('pausa').textContent='Pausar';
  t=z=0;
}
el('andar').onclick=()=>marcha(true);
el('repouso').onclick=()=>marcha(false);
el('pausa').onclick=()=>{pausa=!pausa;el('pausa').textContent=pausa?'Retomar':'Pausar'};
el('reset').onclick=()=>{giro=0;altura=.065;zoom.value=1};
function desenhar(ms){
  const dt=Math.min(.07,(ms-ultimo)*.001);ultimo=ms;
  if(!pausa){
    if(t===0)a.posar({x:0,z:0,giro:-Math.PI,passo:0},0);
    t+=dt;
    const passo=andar?T.MathUtils.smoothstep(t,.55,1.05):0;
    z+=passo*(rainha?.55:.53)*dt;
    a.posar({x:0,z,giro:-Math.PI,passo},t);
    a.raiz.position.z=-z;
    for(let j=0;j<sombras.length;j++){
      const p=a.maos[j].mao.position;
      sombras[j].position.set(p.x,.002,p.z);sombras[j].visible=p.y<.13;
    }
  }
  cam.zoom=Number(zoom.value);cam.updateProjectionMatrix();
  const h=(rainha?2.29:1.85)+Math.min(1,Number(zoom.value)-1)*.28;
  cam.position.set(13*Math.sin(giro)*Math.cos(altura),h+13*Math.sin(altura),13*Math.cos(giro)*Math.cos(altura));
  cam.lookAt(0,h,0);
  r.render(sc,cam);
  requestAnimationFrame(desenhar);
}
requestAnimationFrame(desenhar);

