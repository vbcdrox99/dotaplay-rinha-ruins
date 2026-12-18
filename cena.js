import * as T from './three.module.js';
import { construirRuinas, viajante, muralhaExterna, estrada } from './formas.js';
import { prepararMateriais } from './materiais.js';

import { mata } from './vegetacao.js';
import { progressao } from './movimento.js';
import { prepararLuz } from './luz.js';

const el = id => document.getElementById(id);
const opcoes=new URLSearchParams(location.search);
const canvas = document.querySelector('canvas');
let render;
try {
  render = new T.WebGLRenderer({canvas, antialias:true});
} catch (erro) {
  el('erro').hidden=false;
  throw erro;
}
render.shadowMap.enabled=true;
render.shadowMap.type=T.PCFShadowMap;
render.toneMapping=T.ACESFilmicToneMapping;
render.toneMappingExposure=1.16;

const cena = new T.Scene();
cena.background = new T.Color(0x283e52);
cena.fog = new T.Fog(0x345676,23,42);
// Direção (1, 1, 1) dá a mesma escala projetada aos três eixos (modo isométrico fixo).
const camera = new T.OrthographicCamera(-1,1,1,-1,.1,80);
const alvo = new T.Vector3(0,.8,0);
camera.position.copy(alvo).addScalar(14);
camera.lookAt(alvo);

// O alvo acompanha o tronco sem interpolação. A direção de visão permanece fixa.
const cameraARPG = new T.PerspectiveCamera(24,innerWidth/innerHeight,6,110);
const dirARPG = new T.Vector3(1,1.02,1).normalize();
const focoARPG = new T.Vector3(0,.75,0);
cameraARPG.userData.estrada=true;
const zoomInicial=1;
let zoomFatorAlvo=zoomInicial,zoomFator=zoomInicial;
let tremor = 0, fovPulso = 0, ultimoImpactoCam = 0;
const dirTremor = new T.Vector3();
const camTmp = new T.Vector3();

// Iluminação provisória para ler os volumes.
const ambiente=new T.HemisphereLight(0xc5dbff,0x827369,1.35);
cena.add(ambiente);
const lua = new T.DirectionalLight(0xcceaff,2.4);
lua.position.set(-7,15,-4);
lua.castShadow=true;
Object.assign(lua.shadow.camera,{left:-15,right:15,bottom:-15,top:15,near:.1,far:45});
lua.shadow.mapSize.set(2048,2048);
lua.shadow.normalBias=.008;
lua.shadow.bias=-.00005;
cena.add(lua);

const ruinas=construirRuinas(cena);
const provisorio=new T.Group();
cena.add(provisorio);
viajante(provisorio);
const materiais=prepararMateriais(render,cena,camera,ruinas,provisorio);
const grade = new T.GridHelper(24,24,0xffde9a,0xc1dded);
grade.position.y=.075;
grade.material.transparent=true;
grade.material.opacity=.34;
grade.visible=false;
cena.add(grade);

const muralha=muralhaExterna();
const trilha=estrada(materiais);
mata(trilha.rota,materiais.mapa);
cena.add(muralha,trilha.rota);
const regiao=document.querySelector('header small');
const luz=prepararLuz(render,cena,camera,lua,ambiente,materiais);
const jogador=luz.jogador,luta=jogador.combate.estado;
const botaoNinja=el('trocar-ninja');
if(opcoes.get('ninja')==='ocaso'){
  jogador.selecionarModelo('ocaso');
  botaoNinja.setAttribute('aria-pressed','true');
}
// Acesso direto para inspecionar os trechos da rota. R sempre volta ao pátio.
const trecho=new Map([['ponte',16],['ruinas',27],['bosque',42],['clareira',56]]).get(opcoes.get('trecho'));
if(trecho){
  jogador.estado.x=(trecho+3.8)*Math.SQRT1_2;
  jogador.estado.z=(3.8-trecho)*Math.SQRT1_2;
}
const nomePatio='PÁTIO DO SANTUÁRIO';
const modos=['heroi','atmosfera','luz','modelo','antes','conceito'];
const teclas=new Set();
const comandos=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight']);
function andando(){return teclas.has('KeyW')||teclas.has('KeyA')||teclas.has('KeyS')||teclas.has('KeyD');}
let modo, tempo=0, anterior=0, animacao=0;
let pausado=opcoes.has('pausa');
function jogando(){return modo==='heroi';}
function atmosfera(){return jogando()||modo==='atmosfera';}
function iluminado(){return modo==='luz'||atmosfera();}
function cameraAtiva(){return jogando()?cameraARPG:camera;}
function acao(){return andando()||luta.golpe>0||tremor>.004||Math.abs(zoomFator-zoomFatorAlvo)>.0008;}
function atualizarTremor(dt){
  if(luta.idImpacto!==ultimoImpactoCam&&luta.ultimoImpacto){
    ultimoImpactoCam=luta.idImpacto;
    const forte=luta.ultimoImpacto.combo===2;
    tremor=Math.max(tremor,forte?.24:.075);
    fovPulso=forte?-.42:-.12;
    dirTremor.set(-Math.sin(luta.ultimoImpacto.giro),0,-Math.cos(luta.ultimoImpacto.giro));
  }
  tremor*=Math.exp(-dt*13.5);
  fovPulso*=Math.exp(-dt*14);
  if(tremor<.002) tremor=0;
  if(Math.abs(fovPulso)<.005) fovPulso=0;
}
function aplicarZoomSuave(dt){
  if(dt===0){ zoomFator=zoomFatorAlvo; return; }
  zoomFator+=(zoomFatorAlvo-zoomFator)*(1-Math.exp(-dt*10));
}
function atualizarCameraARPG(dt){
  aplicarZoomSuave(dt);
  atualizarTremor(dt);
  const {x,z}=jogador.estado;
  const s=progressao(x,z);
  if(grade.visible) grade.position.set(Math.round(x),.075,Math.round(z));
  const nome=s<11?nomePatio:s<21?'PONTE   /   DO VALE':s<35?'RUÍNAS   /   DA ABADIA':s<52?'BOSQUE   /   DOS PINHEIROS':'CLAREIRA   /   DA LUA';
  if(regiao.textContent!==nome) regiao.textContent=nome;
  trilha.atualizar(s,tempo);
  focoARPG.set(x,.85,z);
  const dist=32.5/zoomFator;
  cameraARPG.userData.distanciaFoco=dist;
  const osc=tremor>0?Math.sin(luta.tempo*58)*tremor:0;
  const lat=tremor>0?Math.cos(luta.tempo*47)*tremor*.45:0;
  camTmp.set(dirTremor.x*osc-dirTremor.z*lat, Math.abs(osc)*.24, dirTremor.z*osc+dirTremor.x*lat);
  cameraARPG.fov=24+fovPulso;
  cameraARPG.updateProjectionMatrix();
  cameraARPG.position.copy(focoARPG).addScaledVector(dirARPG,dist).add(camTmp);
  cameraARPG.lookAt(focoARPG.x+camTmp.x*.3, focoARPG.y+camTmp.y*.2, focoARPG.z+camTmp.z*.3);
  cameraARPG.updateMatrixWorld();
}
function atualizarClima(){
  el('clima').hidden=!atmosfera();
  luz.ajustarClima(el('chuva').getAttribute('aria-pressed')==='true',
    el('nevoa').getAttribute('aria-pressed')==='true');
}
for(const id of ['chuva','nevoa']){
  const botao=el(id);
  if(opcoes.get(id)==='0') botao.setAttribute('aria-pressed','false');
  botao.onclick=()=>{
    botao.setAttribute('aria-pressed',String(botao.getAttribute('aria-pressed')!=='true'));
    atualizarClima();
    luz.exibir(tempo,cameraAtiva());
  };
}
const fps=el('fps'), leituraFPS=fps.querySelector('b');
let inicioFPS=0, quadrosFPS=0;
function medirFPS(agora){
  // Contar só os quadros renderizados, usando o intervalo real sem o limite do dt.
  quadrosFPS++;
  const intervalo=agora-inicioFPS;
  if(intervalo<500) return;
  leituraFPS.textContent=Math.round(quadrosFPS*1000/intervalo);
  inicioFPS=agora;
  quadrosFPS=0;
}
function animar(agora){
  if(jogando() || agora-anterior>=1000/30-.7){
    const dt=Math.max(0,Math.min(.08,(agora-anterior)/1000));
    if(!pausado) tempo+=dt;
    if(jogando()){
      jogador.atualizar(dt,teclas);
      atualizarCameraARPG(dt);
    }
    anterior=agora;
    luz.exibir(tempo,cameraAtiva());
    if(jogando()) medirFPS(agora);
    if(pausado&&!acao()&&!jogador.rastroAtivo&&jogador.estado.marcha<.002){
      leituraFPS.textContent='—';
      animacao=0;
      return;
    }
  }
  animacao=requestAnimationFrame(animar);
}
function controlar(){
  cancelAnimationFrame(animacao);
  animacao=0;
  fps.hidden=!jogando();
  leituraFPS.textContent='—';
  quadrosFPS=0;
  el('pausa').hidden=!iluminado();
  el('pausa').setAttribute('aria-label',pausado?'Retomar efeitos':'Pausar efeitos');
  el('pausa').querySelector('path').setAttribute('d',pausado?'M6 5L14 10L6 15Z':'M6 3V17 M14 3V17');
  if(iluminado()&&(!pausado||(jogando()&&acao()))&&!document.hidden){
    anterior=performance.now();
    inicioFPS=anterior;
    animacao=requestAnimationFrame(animar);
  }
}
function desenhar(){
  if(modo==='conceito') return;
  const cam=cameraAtiva();
  trilha.rota.visible=muralha.visible=cam===cameraARPG;
  if(!jogando()) grade.position.set(0,.075,0);
  if(cam===cameraARPG) atualizarCameraARPG(0);
  if(iluminado()){
    luz.preparar(cam);
    luz.exibir(tempo,cam);
  }else render.render(cena,cam);
}
function ajustar(){
  const aspecto=innerWidth/innerHeight;
  const altura=Math.max(11.6,20.6/aspecto);
  const largura=altura*aspecto;
  camera.left=-largura/2;
  camera.right=largura/2;
  camera.top=altura/2;
  camera.bottom=-altura/2;
  camera.zoom=1;
  camera.updateProjectionMatrix();
  cameraARPG.aspect=aspecto;
  cameraARPG.updateProjectionMatrix();
  render.setPixelRatio(Math.min(devicePixelRatio,1.75));
  render.setSize(innerWidth,innerHeight,false);
  if(modo) desenhar();
}
function comparar(id){
  teclas.clear();
  modo=id;
  document.querySelector('header small').textContent=nomePatio;
  el('comandos').hidden=!jogando();
  const arte=modo==='conceito';
  el('arte').hidden=!arte;
  canvas.hidden=arte;
  document.querySelector('footer').hidden=arte;
  for(const botao of modos) el(botao).setAttribute('aria-pressed',String(botao===modo));
  materiais.ativar(modo!=='antes');
  materiais.iluminar(iluminado());
  luz.ativar(iluminado(),atmosfera(),jogando());
  atualizarClima();
  el('umidade').disabled=modo==='antes'||arte;
  desenhar();
  controlar();
}
for(const id of modos) el(id).onclick=()=>comparar(id);
el('pausa').onclick=()=>{
  pausado=!pausado;
  controlar();
};
let quadro;
function atualizarUmidade(){
  const valor=el('umidade').valueAsNumber;
  document.querySelector('output').textContent=valor+'%';
  materiais.molhar(valor/100);
}
el('umidade').oninput=()=>{
  atualizarUmidade();
  cancelAnimationFrame(quadro);
  quadro=requestAnimationFrame(desenhar);
};
el('grade').onclick=()=>{
  grade.visible=!grade.visible;
  el('grade').setAttribute('aria-pressed',String(grade.visible));
  desenhar();
};
canvas.addEventListener('wheel',e=>{
  if(!jogando()) return;
  e.preventDefault();
  zoomFatorAlvo=T.MathUtils.clamp(zoomFatorAlvo-e.deltaY*.00065,.78,1.08);
  if(!animacao) controlar();
},{passive:false});
function reiniciar(){
  teclas.clear();
  jogador.reiniciar();
  luz.limparPetalas();
  tremor=fovPulso=0;
  zoomFatorAlvo=zoomInicial;
  ultimoImpactoCam=luta.idImpacto;
  atualizarCameraARPG(0);
  luz.exibir(tempo,cameraAtiva());
  controlar();
}
function atacar(alvo){
  if(!jogando()||!jogador.combate.atacar(alvo)) return;
  if(!animacao) controlar();
}
function trocarNinja(){
  if(!jogando()) return;
  jogador.selecionarModelo(jogador.modelo==='ocaso'?'cerejeira':'ocaso');
  botaoNinja.setAttribute('aria-pressed',String(jogador.modelo==='ocaso'));
  luz.limparPetalas();
  desenhar();
}
botaoNinja.onclick=trocarNinja;
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||!jogando()) return;
  const ret=canvas.getBoundingClientRect();
  const raio=new T.Raycaster();
  raio.setFromCamera({x:2*(e.clientX-ret.left)/ret.width-1,y:1-2*(e.clientY-ret.top)/ret.height},cameraAtiva());
  const alvo=raio.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
  atacar(alvo);
});
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey) return;
  if(e.key==='Escape') comparar('heroi');
  if(!jogando()) return;
  if(e.code==='Space'){
    if(e.target===botaoNinja) return;
    e.preventDefault();
    if(!e.repeat) atacar();
  }
  if(e.code==='KeyR'&&!e.repeat) reiniciar();
  if(e.code==='KeyB'&&!e.repeat) trocarNinja();
  if(comandos.has(e.code)){
    teclas.add(e.code);
    if(!animacao) controlar();
  }
});
window.addEventListener('keyup',e=>teclas.delete(e.code));
window.addEventListener('blur',()=>teclas.clear());
window.addEventListener('resize',ajustar);
document.addEventListener('visibilitychange',controlar);
canvas.addEventListener('webglcontextrestored',()=>{
  grade.visible=false;
  luz.ativar(false);
  materiais.restaurar();
  grade.visible=el('grade').getAttribute('aria-pressed')==='true';
  luz.ativar(iluminado(),atmosfera(),jogando());
  atualizarClima();
  ajustar();
});
if(opcoes.has('umidade')) el('umidade').value=opcoes.get('umidade');
atualizarUmidade();
ajustar();
const vistas=new Map([['heroi','heroi'],['atmosfera','atmosfera'],['iluminacao','luz'],['geometria','antes'],['materiais','modelo'],['referencia','conceito']]);
comparar(vistas.get(opcoes.get('modo'))??'heroi');
