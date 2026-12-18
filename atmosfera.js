import * as T from './three.module.js';
import { camadaGLSL } from './jogador.js';
import { texturasVFX } from './materiais.js';

// Reconstruir a posição do primeiro obstáculo visível permite cortar a
// névoa nos degraus e nas silhuetas. Os dois estratos correm com o vento.
export const nevoaGLSL=`
uniform sampler2D profundidade, ruido;
${camadaGLSL}
uniform mat4 paraMundo;
uniform vec3 posCam;
uniform float tempo;
uniform bool nevoa;
vec3 enevoar(vec3 cor,vec2 uv){
  float d=consultarZ(uv);
  if(!nevoa || (planosCam.x>0. && d>.9999)) return cor;
  vec4 pw=paraMundo*vec4(uv*2.-1.,2.*d-1.,1.);
  vec3 p=pw.xyz/pw.w;
  // Prolonga o banco de névoa além do limite do tabuleiro isométrico.
  if(d>=.9995){
    if(planosCam.x<=0.) p-=vec3(p.y);
    else{
      vec3 dir=normalize(p-posCam);
      p=posCam-dir*(posCam.y/min(-.05,dir.y));
    }
  }
  float t=tempo*.012;
  float periferia=smoothstep(2.4,9.4,length(p.xz));
  float fundo=smoothstep(7.6,11.,-p.x-p.z);
  float densidade=0.;
  for(int i=0;i<3;i++){
    float h=.24+float(i)*.39;
    vec2 q=p.xz+h-p.y;
    vec2 a=q*vec2(.064,.112)+vec2(-t,t*.36)+float(i)*.028;
    float onda=texture2D(ruido,a).a;
    float nuvem=texture2D(ruido,a*1.83+vec2(t,-t*.62)+onda*.045).a;
    float fiapo=texture2D(ruido,a*3.52-vec2(0.,t)).b;
    float vapor=smoothstep(.29,.81,.52*onda+.32*nuvem+.16*fiapo);
    densidade+=vapor*(1.-smoothstep(h-.21,h+.21,p.y))*.33;
  }
  vec3 luz=vec3(.125,.228,.325);
  luz+=vec3(.40,.119,.022)*(1.-smoothstep(.4,3.4,min(distance(p.xz,vec2(-6.56,2.5)),distance(p.xz,vec2(8.08,1.71)))));
  luz+=vec3(.01,.28,.29)*(1.-smoothstep(.6,3.9,distance(p.xz,vec2(3.3,-6.26))));
  float mistura=densidade*(.046+.38*periferia)+fundo*(.14+densidade*.31);
  if(planosCam.x>0.){
    float patio=1.-smoothstep(9.,12.45,max(abs(p.x),abs(p.z)));
    vec3 bruma=mix(cor,luz,densidade*(.05+.25*periferia));
    if(patio<=0.) return bruma;
    // Cortinas de luar fixas no mundo. A névoa rasante quebra a luz entre as pedras.
    float faixa=.48*p.x-.94*p.z+.52*p.y+.16*sin(t*3.);
    float raios=exp(-abs(faixa+4.3)*1.48)+.58*exp(-abs(faixa+5.42)*4.)
               +.53*exp(-abs(faixa-2.8)*1.86);
    float baixo=1.-smoothstep(.03,1.3,p.y);
    vec3 ar=mix(cor,luz,densidade*(.021+.32*periferia*baixo));
    ar+=vec3(.058,.108,.16)*raios*(.42+densidade)*(.55+.45*baixo);
    return mix(bruma,ar,patio);
  }
  float horizonte=smoothstep(8.73,11.8,-p.x-p.z)*(1.-smoothstep(.05,.65,p.y));
  vec3 distante=mix(vec3(.012,.026,.052),vec3(.058,.139,.196),densidade);
  return mix(mix(cor,luz,min(.67,mistura)),distante,horizonte);
}
`;

// Uma instância por gota, impacto, brasa ou língua de fogo. O atributo
// origem guarda o ponto de chegada da gota e a fase de seu ciclo.
const vertice=`
attribute vec4 origem;
attribute vec3 dados;
uniform float tempo, umidade;
uniform sampler2D ruido;
varying vec2 local;
varying float vida, intensidade, semente;
varying vec3 tinta;
varying float classe;
void main(){
  local=position.xy*2.;
  classe=dados.x;
  semente=dados.y;
  vec3 p=origem.xyz;
  // Reposicionar só gotas que cruzaram a borda, mantendo os respingos fixos no piso.
  if(classe<2.5){
    vec2 centro=modelMatrix[3].xz;
    p.xz+=24.*floor((centro-p.xz+12.)/24.);
  }
  vec3 lado=vec3(.707107,0.,-.707107);
  vec3 cima=vec3(0.,1.,0.);
  vec3 frente=vec3(.707107,0.,.707107);
  float t=tempo;
  intensidade=1.;
  vida=0.;
  tinta=vec3(.61,.8,1.);
  if(classe<2.5){
    float avanco=(p.x-p.z)*.707107;
    float lateral=(p.x+p.z)*.707107;
    bool piso=max(abs(p.x),abs(p.z))<12.48 ||
      (avanco>11.8 && abs(lateral-3.8)<1.9) || (avanco>=21. && p.x>12.73);
    if(classe>.5 && !piso){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    if(avanco>12.) p.y=.045;
    // Queda e impacto compartilham a fase e a direção do vento.
    float ciclo=1.32+.44*semente;
    float idade=fract(t/ciclo+origem.w)*ciclo;
    vida=idade;
    if(classe<.5){
      float altura=(ciclo-idade)*(8.+semente*3.8);
      vec3 chuva=cima-lado*(.18+.076*semente)-frente*.06;
      p+=chuva*(altura+local.y*(.125+.16*semente))+lado*local.x*.015;
      intensidade=(.12+.32*semente)*(1.-smoothstep(5.,9.,altura));
    }else if(classe<1.5){
      vec4 manchas=texture2D(ruido,p.xz*.071+vec2(.34,.27));
      float grao=texture2D(ruido,p.xz*.182).b;
      float detalhe=texture2D(ruido,p.xz*.42).b;
      float nivel=manchas.a*.47+manchas.b*.27+grao*.18+.08*detalhe;
      float agua=smoothstep(.819-.39*umidade,.861-.39*umidade,nivel)*smoothstep(0.,.3,umidade);
      float patio=smoothstep(-9.,-8.35,p.x+p.z)*smoothstep(-9.1,-8.45,p.z-.39*p.x)
        *(1.-smoothstep(10.5,11.4,p.z-.62*p.x));
      intensidade=agua*(avanco>12.?1.:patio)*(1.-smoothstep(.02,.65,idade))*(.19+.24*semente);
      // No plano XZ, inverter a segunda coordenada deixa a face voltada para cima.
      p.xz+=vec2(local.x,-local.y)*.34;
    }else{
      float sinal=semente>.5?1.:-1.;
      p+=lado*(sinal*idade*.53+local.x*.017);
      p.y+=idade*(1.86-9.*idade)+local.y*.03;
      intensidade=.59*(1.-smoothstep(.01,.198,idade));
    }
  }else if(classe<3.5){
    vida=fract(t*(.44+semente*.46)+origem.w);
    p+=lado*(sin(vida*5.+dados.z)*.13+vida*.49)+cima*vida*(.84+semente*1.32);
    p+=lado*local.x*.036+cima*local.y*.057;
    intensidade=sin(vida*3.14159)*(1.-vida*.64);
    tinta=vec3(1.,.55,.095);
  }else if(classe<4.5){
    vida=fract(t*(.19+.23*semente)+origem.w);
    float a=dados.z+vida*5.4;
    float r=.18+.9*semente;
    p+=lado*r*cos(a)+frente*.5*r*sin(a)+cima*vida*2.76;
    p+=lado*local.x*.061+cima*local.y*.083;
    intensidade=sin(vida*3.14159)*(.65+.35*sin(a*4.+t*5.));
    tinta=vec3(.25,1.,.95);
  }else{
    // O vento desloca cada plano de chama independentemente do atlas.
    float h=local.y*.5+.5;
    float fase=t*(5.+semente*3.)+dados.z;
    float altura=(.87+.43*semente)*(.97+.056*sin(fase));
    float vento=.17*h*h+.035*sin(5.*h-fase)*h;
    p+=lado*(local.x*.49+vento)+cima*h*altura;
    vida=mod(floor(t*24.+origem.w*32.),32.);
    intensidade=1.;
  }
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  if(intensidade<.002) gl_Position=vec4(2.,2.,2.,1.);
}
`;

const fragmento=`
uniform sampler2D profundidade, ruido;
${camadaGLSL}
uniform vec2 resolucao;
uniform float tempo, intervalo;
uniform sampler2D fogoAtlas;
varying vec2 local;
varying float vida, intensidade, semente, classe;
varying vec3 tinta;
void main(){
  vec2 uv=gl_FragCoord.xy/resolucao;
  float distancia=linearZ(consultarZ(uv))-linearZ(gl_FragCoord.z);
  if(distancia<-.018) discard;
  float r=length(local);
  float alfa=intensidade;
  vec3 cor=tinta;
  if(classe<.5){
    alfa*=max(0.,1.-abs(local.x))*smoothstep(-1.,-.33,local.y)*(1.-smoothstep(-.34,1.,local.y));
  }else if(classe<1.5){
    float anel=abs(r-.08-vida*1.23);
    float borda=max(.042,fwidth(r)*.78);
    float brilho=1.-smoothstep(0.,borda,anel);
    brilho+=.43*(1.-smoothstep(0.,borda,abs(r+.17-.08-vida*1.23)));
    float luz=abs(dot(local/max(.02,r),vec2(.46,.888)));
    alfa*=brilho*(.21+.79*luz*luz);
  }else if(classe<4.5){
    alfa*=exp(-r*r*3.4)+.7*exp(-r*r*26.);
  }else{
    float frame=floor(vida+.5);
    vec2 celula=vec2(mod(frame,8.),3.-floor(frame/8.));
    vec4 chama=texture2D(fogoAtlas,(celula+.5+local*.485)/vec2(8.,4.));
    alfa=chama.a*.88;
    cor=chama.rgb;
  }
  alfa=clamp(alfa,0.,1.);
  gl_FragColor=vec4(classe>2.5?cor*alfa:cor,alfa);
}
`;

export function criarEfeitos(render,camera,cena,profundidade,materiais,jogador){
  const vfx=texturasVFX();
  const camada=new T.Scene();
  const u={
    ...jogador.uniformes,
    fogoAtlas:{value:new T.TextureLoader().load('chamas.png',()=>window.dispatchEvent(new Event('resize')))},
    profundidade:{value:profundidade},tempo:{value:0},ruido:{value:materiais.mapa},
    nevoa:{value:true},umidade:materiais.umidade,intervalo:{value:camera.far-camera.near},
    resolucao:{value:new T.Vector2()},paraMundo:{value:new T.Matrix4()},
    posCam:{value:camera.position.clone()}
  };
  const mat=new T.ShaderMaterial({
    uniforms:u,vertexShader:vertice,fragmentShader:fragmento,transparent:true,
    depthTest:false,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false
  });
  let estado=17894;
  function sorte(){
    estado=(Math.imul(estado,1664525)+1013904223)>>>0;
    return estado/4294967296;
  }
  function lote(preencher){
    const pontos=[],dados=[];
    preencher((tipo,p,fase=sorte(),s= sorte())=>{
      pontos.push(p.x,p.y,p.z,fase);
      dados.push(tipo,s,sorte()*6.283);
    });
    const geo=new T.InstancedBufferGeometry();
    const plano=new T.PlaneGeometry(1,1);
    geo.setIndex(plano.index);
    geo.setAttribute('position',plano.attributes.position);
    geo.setAttribute('origem',new T.InstancedBufferAttribute(new Float32Array(pontos),4));
    geo.setAttribute('dados',new T.InstancedBufferAttribute(new Float32Array(dados),3));
    geo.instanceCount=pontos.length/4;
    const malha=new T.Mesh(geo,mat);
    malha.frustumCulled=false;
    camada.add(malha);
    return malha;
  }
  const chuva=lote(incluir=>{
    for(let i=0;i<1850;i++){
      const x=sorte()*24-12,z=sorte()*24-12;
      const p=new T.Vector3(x,Math.hypot(x,z)<3.58 ? .052 : .009,z);
      const fase=sorte(),s=sorte();
      for(let j=0;j<3;j++) incluir(j,p,fase,s);
    }
  });
  const chamasCenario=lote(incluir=>{
    for(const f of cena.getObjectsByProperty('name','braseiro')){
      const base=f.getWorldPosition(new T.Vector3());
      base.y=1.48;
      for(let j=0;j<2;j++){
        const p=base.clone();
        p.x+=sorte()*.37-.185;
        p.z+=sorte()*.37-.185;
        incluir(5,p);
      }
      for(let j=0;j<56;j++){
        const p=base.clone();
        p.x+=sorte()*.46-.23;
        p.z+=sorte()*.46-.23;
        p.y+=.23;
        incluir(3,p);
      }
    }
    const altar=cena.getObjectByName('altar').getWorldPosition(new T.Vector3());
    altar.y=1.73;
    for(let j=0;j<82;j++) incluir(4,altar);
  });
  // A mistura de tela limita a soma das chamas sobrepostas ao espaço de cor restante.
  chamasCenario.material=new T.ShaderMaterial({
    uniforms:u,vertexShader:vertice,fragmentShader:fragmento,transparent:true,
    depthTest:false,depthWrite:false,toneMapped:false,blending:T.CustomBlending,
    blendSrc:T.OneMinusDstColorFactor,blendDst:T.OneFactor
  });
  const petalas=criarPetalas(u,jogador);
  const impactosFx=criarImpactosARPG(u,jogador,vfx);
  camada.add(petalas.malha,impactosFx.grupo);
  function ajustar(cam=camera){
    render.getDrawingBufferSize(u.resolucao.value);
    u.paraMundo.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);
    u.posCam.value.copy(cam.position);
  }

  function exibir(cam=camera){
    const seguir=cam.userData.estrada;
    chuva.position.set(seguir?jogador.estado.x:0,0,seguir?jogador.estado.z:0);
    if(jogador.uniformes.jogador.value){
      petalas.atualizar();
      impactosFx.atualizar();
    }else{
      petalas.malha.visible=false;
      impactosFx.grupo.visible=false;
    }
    const limpar=render.autoClear;
    try{
      render.autoClear=false;
      render.render(camada,cam);
    }finally{render.autoClear=limpar;}
  }
  return {u,ajustar,exibir,chuva,chamasCenario,limparPetalas(){petalas.limpar();impactosFx.limpar();}};
}

// Pétalas em coordenadas do mundo. A velocidade da personagem não arrasta
// as pétalas que já se soltaram, inclusive durante uma mudança brusca de direção.
export function criarPetalas(uniformes,jogador){
  const limite=96, vida=1.36;
  const origens=new T.InstancedBufferAttribute(new Float32Array(limite*4),4).setUsage(T.DynamicDrawUsage);
  const plano=new T.PlaneGeometry(1,1);
  const geometria=new T.InstancedBufferGeometry();
  geometria.setIndex(plano.index);
  geometria.setAttribute('position',plano.attributes.position);
  geometria.setAttribute('origem',origens);
  geometria.instanceCount=limite;
  const relogio={value:0};
  const petalasDouradas={value:false};
  const material=new T.ShaderMaterial({
    uniforms:{...uniformes,relogio,petalasDouradas},transparent:true,depthWrite:false,depthTest:false,
    side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      attribute vec4 origem;
      uniform float relogio;
      varying vec2 q;
      varying float opacidade, tom;
      void main(){
        float id=float(gl_InstanceID);
        float t=relogio-origem.w;
        float f=clamp(t/1.36,0.,1.);
        float ang=id*2.39996;
        tom=fract(id*.618);
        vec3 p=origem.xyz;
        p.xz+=vec2(cos(ang),sin(ang))*(.13+.46*tom)*sin(1.65*f)
          +vec2(.16,.08)*t+vec2(sin(ang+6.*t),cos(ang-5.*t))*.078;
        p.y=max(.058,p.y+.12*sin(f*5.)-f*(p.y+.13));
        opacidade=smoothstep(0.,.07,f)*(1.-smoothstep(.67,1.,f));
        float giro=ang+t*(3.+tom*3.);
        q=position.xy*2.;
        vec2 v=q*vec2(.55+.32*sin(ang+t*8.),1.);
        v=mat2(cos(giro),sin(giro),-sin(giro),cos(giro))*v;
        vec4 vista=modelViewMatrix*vec4(p,1.);
        vista.xy+=v*(.052+.044*tom);
        gl_Position=projectionMatrix*vista;
        if(t<0.||f>=1.) gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D profundidade;
      uniform vec2 resolucao;
      uniform bool petalasDouradas;
      ${camadaGLSL}
      varying vec2 q;
      varying float opacidade, tom;
      void main(){
        if(linearZ(consultarZ(gl_FragCoord.xy/resolucao))<linearZ(gl_FragCoord.z)-.025) discard;
        float r=length(vec2(q.x*(1.13-.34*q.y),q.y+.24*exp(-24.*q.x*q.x)*max(q.y,0.)));
        float a=1.-smoothstep(.64,1.,r);
        float luz=clamp(tom*.64+.22+.33*q.y,0.,1.);
        vec3 cor=mix(vec3(1.,.24,.65),vec3(1.,.89,.98),luz);
        if(petalasDouradas){
          a=1.-smoothstep(.2,1.,abs(q.x)+abs(q.y)*.6);
          cor=mix(vec3(1.,.37,.09),vec3(1.,.87,.55),luz);
        }
        gl_FragColor=vec4(cor,a*opacidade);
      }`
  });
  const malha=new T.Mesh(geometria,material);
  malha.frustumCulled=false;
  malha.renderOrder=2;
  const anterior=new T.Vector2(), p=new T.Vector3();
  let contador=0,resto=0,ultimo=-vida;
  function limpar(){
    const e=jogador.estado;
    for(let i=0;i<limite;i++) origens.setW(i,-10);
    origens.needsUpdate=true;
    anterior.set(e.x,e.z);
    contador=resto=0;
    ultimo=-vida;
  }
  function atualizar(){
    const e=jogador.estado;
    petalasDouradas.value=jogador.modelo==='ocaso';
    const distancia=Math.hypot(e.x-anterior.x,e.z-anterior.y);
    if(e.tempo<relogio.value||distancia>.65) limpar();
    relogio.value=e.tempo;
    malha.visible=true;
    const emitir=arma=>{
      const fração=(contador*.38197)%1, trajetoria=arma.userData.trajetoria;
      if(trajetoria) p.lerpVectors(trajetoria.base,trajetoria.ponta,fração*.82+.08);
      else p.set(0,.24+.95*fração,0);
      arma.localToWorld(p);
      origens.setXYZW(contador%limite,p.x,p.y,p.z,e.tempo);
      contador++;
      ultimo=e.tempo;
      origens.needsUpdate=true;
    };
    if(malha.visible&&distancia<=.65){
      resto+=distancia;
      while(resto>=.075){
        resto-=.075;
        emitir(jogador.armas[contador%2]);
      }
      const prog=jogador.combate.progresso();
      if(prog>.26&&prog<.56){
        const c=jogador.combate.estado.combo%3;
        if(c!==1) emitir(jogador.armas[1]);
        if(c!==0) emitir(jogador.armas[0]);
      }
    }
    anterior.set(e.x,e.z);
    jogador.rastroAtivo=malha.visible&&e.tempo-ultimo<vida;
  }
  limpar();
  return {malha,atualizar,limpar};
}

// Decals de rachadura no chão (vfx-impacto.jpg), ondas de choque rúnicas (vfx-runa.jpg)
// e faíscas de impacto disparadas pelos golpes do combo (estilo Lost Ark / PoE 2).
function criarImpactosARPG(uniformes,jogador,vfx){
  const grupo=new T.Group();
  const relogio={value:0};
  const planoChao=new T.PlaneGeometry(1,1);
  planoChao.rotateX(-Math.PI/2);

  // Pool de 6 decals persistentes de rachadura incandescente no chão
  const maxDecals=6, decals=[];
  for(let i=0;i<maxDecals;i++){
    const mat=new T.ShaderMaterial({
      uniforms:{...uniformes,mapa:{value:vfx.impacto},cor:{value:new T.Vector3()},idade:{value:1}},
      transparent:true,depthWrite:false,depthTest:false,
      blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,
      vertexShader:`
        varying vec2 st;
        void main(){ st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`
        uniform sampler2D profundidade, mapa;
        uniform vec2 resolucao;
        uniform vec3 cor;
        uniform float idade;
        ${camadaGLSL}
        varying vec2 st;
        void main(){
          vec2 uvTela=gl_FragCoord.xy/resolucao;
          float dz=linearZ(consultarZ(uvTela))-linearZ(gl_FragCoord.z);
          if(dz<-.045) discard;
          vec3 t=texture2D(mapa,st).rgb;
          float lum=max(t.r,max(t.g,t.b));
          float borda=1.-smoothstep(.78,.98,length(st*2.-1.));
          // Esfria da brasa branca central para fissuras escuras que dissolvem nas pontas
          float erosao=smoothstep(.25,1.,idade)*.72;
          float masc=smoothstep(erosao,erosao+.28,lum)*borda;
          float flash=1.-smoothstep(0.,.14,idade);
          float env=smoothstep(0.,.03,idade)*(1.-smoothstep(.45,1.,idade));
          float suav=smoothstep(-.045,.018,dz);
          vec3 quente=mix(cor, vec3(1.4,1.25,1.3), smoothstep(.42,.92,lum+flash*.45));
          float alfa=clamp(masc*(.95+flash*.4)*env*suav,0.,1.);
          gl_FragColor=vec4(quente,alfa);
        }`
    });
    const m=new T.Mesh(planoChao,mat);
    m.visible=false;
    m.frustumCulled=false;
    m.renderOrder=2;
    grupo.add(m);
    decals.push({m,mat,inicio:-10,dur:3.4});
  }

  // Pool de 6 ondas de choque rúnicas expansivas no chão
  const ondas=[];
  for(let i=0;i<maxDecals;i++){
    const mat=new T.ShaderMaterial({
      uniforms:{...uniformes,mapa:{value:vfx.runa},cor:{value:new T.Vector3()},idade:{value:1}},
      transparent:true,depthWrite:false,depthTest:false,
      blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,
      vertexShader:`
        varying vec2 st;
        void main(){ st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader:`
        uniform sampler2D profundidade, mapa;
        uniform vec2 resolucao;
        uniform vec3 cor;
        uniform float idade;
        ${camadaGLSL}
        varying vec2 st;
        void main(){
          vec2 uvTela=gl_FragCoord.xy/resolucao;
          float dz=linearZ(consultarZ(uvTela))-linearZ(gl_FragCoord.z);
          if(dz<-.045) discard;
          float tex=texture2D(mapa,st).g;
          float r=length(st*2.-1.);
          float anel=exp(-pow((r-(.22+.72*idade))*9.5,2.));
          float env=(1.-smoothstep(.15,1.,idade))*smoothstep(0.,.06,idade);
          float suav=smoothstep(-.045,.018,dz);
          float luz=(tex*.75+anel*1.15)*(1.-smoothstep(.88,1.,r));
          vec3 tinta=mix(cor,cor+vec3(.7,.65,.7),anel*.7);
          gl_FragColor=vec4(tinta,clamp(luz*env*suav,0.,.95));
        }`
    });
    const m=new T.Mesh(planoChao,mat);
    m.visible=false;
    m.frustumCulled=false;
    m.renderOrder=2;
    grupo.add(m);
    ondas.push({m,mat,inicio:-10,dur:.44,raioIni:.6,raioFim:3.3});
  }

  // Pool de faíscas incandescentes disparando para cima no ponto do impacto
  const limFaiscas=72;
  const origF=new T.InstancedBufferAttribute(new Float32Array(limFaiscas*4),4).setUsage(T.DynamicDrawUsage);
  const velF=new T.InstancedBufferAttribute(new Float32Array(limFaiscas*4),4).setUsage(T.DynamicDrawUsage);
  const corF=new T.InstancedBufferAttribute(new Float32Array(limFaiscas*3),3).setUsage(T.DynamicDrawUsage);
  const planoF=new T.PlaneGeometry(1,1);
  const geoF=new T.InstancedBufferGeometry();
  geoF.setIndex(planoF.index);
  geoF.setAttribute('position',planoF.attributes.position);
  geoF.setAttribute('origem',origF);
  geoF.setAttribute('vel',velF);
  geoF.setAttribute('cor',corF);
  geoF.instanceCount=limFaiscas;
  const matF=new T.ShaderMaterial({
    uniforms:{...uniformes,relogio},
    transparent:true,depthWrite:false,depthTest:false,
    blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false,
    vertexShader:`
      attribute vec4 origem, vel;
      attribute vec3 cor;
      uniform float relogio;
      varying vec2 q;
      varying vec3 vCor;
      varying float alfa;
      void main(){
        float t=relogio-origem.w;
        float dur=max(.15,vel.w);
        float f=clamp(t/dur,0.,1.);
        q=position.xy*2.;
        vCor=cor;
        vec3 p=origem.xyz+vel.xyz*t;
        p.y-=4.2*t*t;
        p.y=max(.04,p.y);
        alfa=(1.-f*f)*smoothstep(0.,.06,f);
        vec4 vista=modelViewMatrix*vec4(p,1.);
        vista.xy+=q*vec2(.032,.075)*(1.-.5*f);
        gl_Position=projectionMatrix*vista;
        if(t<0.||f>=1.) gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D profundidade;
      uniform vec2 resolucao;
      ${camadaGLSL}
      varying vec2 q;
      varying vec3 vCor;
      varying float alfa;
      void main(){
        float dz=linearZ(consultarZ(gl_FragCoord.xy/resolucao))-linearZ(gl_FragCoord.z);
        if(dz<-.04) discard;
        float r=length(q);
        float glow=exp(-r*r*4.5);
        gl_FragColor=vec4(vCor+vec3(.6)*glow,clamp(glow*alfa,0.,1.));
      }`
  });
  const faiscas=new T.Mesh(geoF,matF);
  faiscas.frustumCulled=false;
  faiscas.renderOrder=3;
  grupo.add(faiscas);

  let ultimoId=0, iDecal=0, iOnda=0, iFaisca=0, sem=4321;
  const sorte=()=>{sem=(Math.imul(sem,1664525)+1013904223)>>>0; return sem/4294967296;};

  function limpar(){
    ultimoId=jogador.combate.estado.idImpacto;
    for(const d of decals){ d.inicio=-10; d.m.visible=false; }
    for(const o of ondas){ o.inicio=-10; o.m.visible=false; }
    for(let i=0;i<limFaiscas;i++) origF.setW(i,-10);
    origF.needsUpdate=true;
  }

  function disparar(imp){
    const piso=Math.hypot(imp.x,imp.z)<3.58?.058:.018;
    const corRgb=jogador.modelo==='ocaso'?[1.65,.69,.15]:[1.65,.18,1.02];
    const forte=imp.combo===2;
    // Onda de choque rúnica em todos os golpes (bem mais ampla no 3º golpe do combo!)
    const o=ondas[iOnda++%maxDecals];
    o.inicio=imp.tempo;
    o.dur=forte?.48:.30;
    o.raioIni=forte?.65:.45;
    o.raioFim=forte?3.45:1.75;
    o.m.position.set(imp.x,piso+.015,imp.z);
    o.m.rotation.y=imp.giro+sorte()*Math.PI;
    o.mat.uniforms.cor.value.set(...corRgb);
    // Rachadura incandescente no chão no 3º golpe finalizador!
    if(forte){
      const d=decals[iDecal++%maxDecals];
      d.inicio=imp.tempo;
      d.dur=3.8;
      d.m.position.set(imp.x,piso+.01,imp.z);
      d.m.rotation.y=imp.giro+(sorte()-.5)*.5;
      const esc=3.1;
      d.m.scale.setScalar(esc);
      d.mat.uniforms.cor.value.set(...corRgb);
    }
    // Explosão de faíscas subindo do ponto de impacto
    const qtd=forte?20:8;
    for(let k=0;k<qtd;k++){
      const idx=iFaisca++%limFaiscas;
      const a=sorte()*Math.PI*2;
      const spd=(forte?2.4:1.4)*(.45+.85*sorte());
      origF.setXYZW(idx,imp.x+(sorte()-.5)*.25,piso+.18,imp.z+(sorte()-.5)*.25,imp.tempo);
      velF.setXYZW(idx,Math.cos(a)*spd,(forte?2.6:1.7)+sorte()*1.9,Math.sin(a)*spd,.38+.35*sorte());
      corF.setXYZ(idx,...corRgb);
    }
    origF.needsUpdate=velF.needsUpdate=corF.needsUpdate=true;
  }

  function atualizar(){
    const luta=jogador.combate.estado;
    const t=luta.tempo;
    relogio.value=t;
    grupo.visible=true;
    if(luta.idImpacto!==ultimoId&&luta.ultimoImpacto){
      ultimoId=luta.idImpacto;
      disparar(luta.ultimoImpacto);
    }
    let ativo=false;
    for(const d of decals){
      const f=(t-d.inicio)/d.dur;
      if(f>=0&&f<1){
        d.m.visible=true;
        d.mat.uniforms.idade.value=f;
        ativo=true;
      }else d.m.visible=false;
    }
    for(const o of ondas){
      const f=(t-o.inicio)/o.dur;
      if(f>=0&&f<1){
        o.m.visible=true;
        o.mat.uniforms.idade.value=f;
        const r=o.raioIni+(o.raioFim-o.raioIni)*(1-(1-f)**3);
        o.m.scale.setScalar(r);
        o.m.rotation.y+=.025;
        ativo=true;
      }else o.m.visible=false;
    }
    if(ativo) jogador.rastroAtivo=true;
  }
  limpar();
  return {grupo,atualizar,limpar};
}
