import * as T from './three.module.js';
import { criarDuelista } from './guerreiro.js';
import { criarCombate, ESCALA } from './combate.js';
import { criarChefe, criarRainha } from './criaturas.js';
import { criarMovimento } from './movimento.js';
import { texturasVFX } from './materiais.js';

// A mesma profundidade é usada na composição e no recorte da chuva.
// linearZ converte a profundidade de câmeras ortográficas ou em perspectiva para metros reais.
export const camadaGLSL=`
uniform bool jogador;
uniform sampler2D cavaleiro, zCavaleiro;
uniform vec2 planosCam;

vec2 uvJogador(vec2 tela){
  return tela;
}
float consultarZ(vec2 tela){
  float piso=texture2D(profundidade,tela).r;
  if(!jogador) return piso;
  vec2 uv=uvJogador(tela);
  if(any(greaterThan(abs(uv-.5),vec2(.5)))) return piso;
  return min(piso,texture2D(zCavaleiro,uv).r);
}
float linearZ(float d){
  if(planosCam.x<=0.) return d*planosCam.y;
  float n=planosCam.x, f=planosCam.y;
  return (n*f)/max(.0001,f-d*(f-n));
}
`;

export const sombraGLSL=`
uniform vec3 posHeroi;
uniform vec3 posChefe;
uniform float nivelCavaleiro;

uniform mat4 projetarSombra;
uniform sampler2D sombraHeroi;
vec3 comporHeroi(vec3 fundo,vec2 tela){
  if(!jogador) return fundo;
  float d=texture2D(profundidade,tela).r;
  vec4 pw=paraMundo*vec4(tela*2.-1.,2.*d-1.,1.);
  vec3 p=pw.xyz/pw.w;
  vec2 delta=p.xz-posHeroi.xz;
  if(p.y<.26){
    vec2 uv=(projetarSombra*vec4(p,1.)).xy*.5+.5;
    float contato=exp(-5.6*dot(delta,delta));
    vec2 distChefe=p.xz-posChefe.xz;
    float r2=dot(distChefe,distChefe);
    contato=max(contato,abs(posChefe.y)*exp(-.82*r2));
    float sombra=textureLod(sombraHeroi,uv,1.38).a;
    fundo*=1.-max(.76*contato,.66*sombra);
    // Reflexo do redemoinho sobre as pedras.
    fundo+=vec3(.01,.14,.12)*max(posChefe.y,0.)*exp(-.75*r2);
  }
  vec2 uv=uvJogador(tela);
  if(any(greaterThan(abs(uv-.5),vec2(.5)))) return fundo;
  float zAtor=texture2D(zCavaleiro,uv).r;
  // Nível explícito evita faixas nas bordas do recorte ao trocar de mipmap.
  vec4 cor=textureLod(cavaleiro,uv,nivelCavaleiro);
  float visivel=1.-smoothstep(d+.0003,d+.0018,zAtor);
  vec3 aura=textureLod(cavaleiro,uv,2.9).rgb*.48+textureLod(cavaleiro,uv,4.1).rgb*.32;
  vec3 halo=min(vec3(.72),max(vec3(0.),aura-vec3(min(aura.r,min(aura.g,aura.b))*1.34)));
  fundo+=halo*vec3(.68,.72,.66)*max(visivel,.35);
  float alfa=clamp(cor.a,0.,1.);
  if(zAtor>d+.0005) return fundo;
  return fundo*(1.-alfa)+cor.rgb;
}
`;

export function prepararJogador(render,camera,tipo){
  const vfx=texturasVFX();
  const atual=criarDuelista();
  const movimento=criarMovimento();
  const combate=criarCombate(movimento);
  const chefe=criarChefe(),rainha=criarRainha();
  const compacto=matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('leve');
  const mundo=new T.Scene();
  const rastros=[criarRastro(mundo,vfx.corte),criarRastro(mundo,vfx.corte)];
  mundo.add(chefe.raiz,rainha.raiz);
  atual.raiz.scale.multiplyScalar(ESCALA);

  mundo.add(atual.raiz);
  const lua=new T.DirectionalLight(0xc8e5ff,2.54);
  lua.position.set(-12,13,-7);
  const frente=new T.DirectionalLight(0xffe3ca,1.26);
  frente.position.set(4,5,6);
  mundo.add(lua,frente,new T.HemisphereLight(0xe2ecff,0x91817b,1.2));
  for(const [x,y,z,cor,potencia] of [[-6.56,1.88,2.5,0xff7d32,24],[8.08,1.88,1.71,0xff7d32,24],[3.3,2.22,-6.08,0x36ffe6,14]]){
    const ponto=new T.PointLight(cor,potencia,6.5);
    ponto.position.set(x,y,z);
    mundo.add(ponto);
  }
  // Luz dinâmica de golpe que ilumina a armadura e o chefe próximo na cor da habilidade!
  const luzGolpe=new T.PointLight(0xff42b8,0,6.5);
  mundo.add(luzGolpe);

  // Todos os atores móveis compartilham o mesmo mapa de cor e profundidade.
  const sol=new T.OrthographicCamera(-14,14,14,-14,.1,50);
  sol.position.copy(lua.position).multiplyScalar(1.45);
  sol.lookAt(0,0,0);
  sol.updateMatrixWorld();
  const tamanho=new T.Vector2(),preto=new T.Color();
  const alvo=new T.WebGLRenderTarget(1,1,{
    type:tipo,depthTexture:new T.DepthTexture(1,1),samples:Math.min(2,render.capabilities.maxSamples),
    minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true
  });
  const silhueta=new T.WebGLRenderTarget(1024,1024,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  const opaco=new T.MeshBasicMaterial({side:T.DoubleSide});
  const uniformes={
    jogador:{value:false},cavaleiro:{value:alvo.texture},zCavaleiro:{value:alvo.depthTexture},
    nivelCavaleiro:{value:0},

    sombraHeroi:{value:silhueta.texture},posHeroi:{value:atual.raiz.position},
    posChefe:{value:new T.Vector3()},projetarSombra:{value:new T.Matrix4()},
    posGolpe:{value:new T.Vector3()},corGolpe:{value:new T.Vector3()},
    planosCam:{value:new T.Vector2(0,camera.far-camera.near)}
  };
  function reiniciar(){
    combate.reiniciar();
    movimento.reiniciar();
    movimento.estado.giro=-2.66;
  }
  reiniciar();
  function desenhar(cam=camera){
    const {raiz,pose}=atual;
    const e=movimento.estado;
    const piso=T.MathUtils.smoothstep(Math.hypot(e.x,e.z),3.43,3.63);
    raiz.position.set(e.x,.048*(1-piso),e.z);
    raiz.rotation.y=e.giro;
    raiz.rotation.z=0;
    const luta=combate.estado;
    const t=combate.progresso();
    const perto=(cam.userData.distanciaFoco??32.5)<38;
    {
      atual.detalhar(perto);
      chefe.detalhar(!compacto&&perto);
      chefe.posar(luta.chefe,luta.tempo,e);
      rainha.detalhar(!compacto&&perto);
      rainha.posar(luta.rainha,luta.tempo,e);
      uniformes.posChefe.value.set(luta.chefe.x,1,luta.chefe.z);
      const atuar=(tempo,soArmas=false)=>pose(e.tempo,e.fase,e.marcha,e.corrida,e.curva,tempo,soArmas,luta.combo);
      const c=luta.combo%3;

      for(const r of rastros) r.fita.visible=false;
      if(t>.24 && t<.78){
        atual.armas.forEach((arma,i)=>{
          const ativa=(c===0?i===1:c===1?i===0:true);
          if(!ativa) return;
          const atraso=c===2&&i===0?.035:0;
          const t0=.25+atraso, t1=.74+atraso;
          if(t<=t0||t>=t1) return;
          const r=rastros[i];
          for(let j=0;j<r.n;j++){
            atuar(Math.max(t0,t-j*.0088),true);
            r.amostrar(arma,j);
          }
          r.concluir(t,t0,t1,c===2);
          r.fita.visible=true;
        });
      }
      atuar(t);
      // Flash luminoso dinâmico acompanhando o arco do golpe.
      const flash=t>.25&&t<.65?Math.sin(T.MathUtils.clamp((t-.25)/.40,0,1)*Math.PI):0;
      const forcaFlash=flash*(c===2?1.45:.85);
      luzGolpe.intensity=flash*(c===2?26:15);
      luzGolpe.color.setHex(0xff3cb6);
      luzGolpe.position.set(e.x-Math.sin(e.giro)*.95,1.25,e.z-Math.cos(e.giro)*.95);
      uniformes.posGolpe.value.copy(luzGolpe.position);
      uniformes.corGolpe.value.set(1.15*forcaFlash,.16*forcaFlash,.78*forcaFlash);

    }
    const seguir=cam.userData.estrada;
    const cx=seguir?e.x:0,cz=seguir?e.z:0;
    sol.position.copy(lua.position).multiplyScalar(1.45);
    sol.position.x+=cx; sol.position.z+=cz;
    sol.lookAt(cx,0,cz);
    sol.updateMatrixWorld();
    uniformes.projetarSombra.value.multiplyMatrices(sol.projectionMatrix,sol.matrixWorldInverse);
    render.getDrawingBufferSize(tamanho);
    const fator=Math.min(1,Math.sqrt(2100000/(tamanho.x*tamanho.y)));
    alvo.setSize(Math.round(tamanho.x*fator),Math.round(tamanho.y*fator));
    render.getClearColor(preto);
    const alfa=render.getClearAlpha();
    try{
      render.setClearColor(0,0);
      render.setRenderTarget(alvo);
      render.render(mundo,cam);
      for(const r of rastros) r.fita.visible=false;
      chefe.visibilidadeEfeitos(false);rainha.visibilidadeEfeitos(false);
      mundo.overrideMaterial=opaco;
      render.setRenderTarget(silhueta);
      render.render(mundo,sol);
    }finally{
      chefe.visibilidadeEfeitos(true);rainha.visibilidadeEfeitos(true);
      mundo.overrideMaterial=null;
      render.setRenderTarget(null);
      render.setClearColor(preto,alfa);
    }
  }
  return {...movimento,uniformes,desenhar,reiniciar,combate,chefe,rainha,atualizar:combate.atualizar,
    armas:atual.armas,rastroAtivo:false};
}

// Fita de golpe energizada usando a textura 2D pintada com Nano Banana (vfx-corte.jpg)
// com erosão orgânica nas bordas para dissolver em faíscas como em Lost Ark / PoE 2.
function criarRastro(mundo,mapaCorte){
  const n=28, pos=new T.BufferAttribute(new Float32Array(n*6),3);
  const geo=new T.PlaneGeometry(1,1,1,n-1);
  geo.setAttribute('position',pos);
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    uniforms:{cor:{value:new T.Vector3()},forca:{value:1},erosao:{value:0},mapa:{value:mapaCorte}},
    vertexShader:`
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform vec3 cor;
      uniform float forca, erosao;
      uniform sampler2D mapa;
      void main(){
        // st.x = largura da lâmina (0 punho -> 1 ponta), st.y = comprimento do arco (1 frente -> 0 cauda)
        vec2 uvCorte=vec2(1.-st.y, clamp(.14+st.x*.86, 0., 1.));
        float tex=texture2D(mapa,uvCorte).r;
        float fio=smoothstep(.82,1.,st.x)*smoothstep(.08,.92,st.y);
        float mascara=smoothstep(erosao, erosao+.32, tex+.24*fio);
        float cauda=pow(st.y,.85)*smoothstep(1.,.94,st.y);
        float energia=(tex*1.25+fio*.85)*mascara*cauda*forca;
        vec3 quente=cor+vec3(1.15,1.08,1.20);
        vec3 tinta=mix(cor*.78, quente, smoothstep(.52,.94,tex+fio*.38));
        gl_FragColor=vec4(tinta,clamp(energia,0.,1.));
      }`
  });
  const fita=new T.Mesh(geo,mat);
  fita.frustumCulled=false;
  fita.visible=false;
  mundo.add(fita);
  const ponto=new T.Vector3();
  function amostrar(arma,i){
    for(let j=0;j<2;j++){
      arma.localToWorld(ponto.set(0,j?1.44:.16,0));
      pos.setXYZ(2*i+j,ponto.x,ponto.y,ponto.z);
    }
  }
  function concluir(t,t0,t1,final){
    const ganho=final?1.32:1.05;
    mat.uniforms.cor.value.set(2.6*ganho,.14,1.38*ganho);
    const prog=(t-t0)/(t1-t0);
    mat.uniforms.forca.value=T.MathUtils.smoothstep(t,t0,t0+.07)*(1-T.MathUtils.smoothstep(t,t1-.22,t1));
    mat.uniforms.erosao.value=T.MathUtils.smoothstep(prog,.42,1.)*.65;
    pos.needsUpdate=true;
  }
  return {fita,amostrar,concluir,n};
}
