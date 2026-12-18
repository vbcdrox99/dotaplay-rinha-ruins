import * as T from './three.module.js';
import { livreArena } from './movimento.js';
import { criarEfeitos, nevoaGLSL } from './atmosfera.js';
import { vegetacao } from './vegetacao.js';
import { prepararJogador, sombraGLSL } from './jogador.js';


// Quadro auxiliar. A textura de profundidade da câmera ortográfica tem
// escala linear, então as distâncias nas amostras são expressas em metros.
const vertice=`
varying vec2 coord;
void main(){
  coord=uv;
  gl_Position=vec4(position.xy,0.,1.);
}
`;

const oclusao=`
varying vec2 coord;
uniform sampler2D profundidade, iluminada;
uniform vec2 dimensao, pixel, planosCam;
float z(vec2 uv){
  float d=texture2D(profundidade,uv).r;
  if(planosCam.x<=0.) return -d*planosCam.y;
  float n=planosCam.x, f=planosCam.y;
  return -(n*f)/max(.0001,f-d*(f-n));
}
void main(){
  float centro=z(coord);
  // Use o vizinho mais próximo em profundidade para evitar halos nas silhuetas.
  vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
  float a=z(coord+dx)-centro,b=centro-z(coord-dx);
  float c=z(coord+dy)-centro,d=centro-z(coord-dy);
  vec3 n=normalize(vec3(-(abs(a)<abs(b)?a:b)/(pixel.x*dimensao.x),
                        -(abs(c)<abs(d)?c:d)/(pixel.y*dimensao.y),1.));
  float angulo=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.283;
  vec2 raio=vec2(cos(angulo),sin(angulo));
  mat2 girar=mat2(-.737369,.67549,-.67549,-.737369);
  float soma=0.;
  for(int i=0;i<24;i++){
    float t=(float(i)+.5)/24.;
    vec2 passo=raio*(.045+.84*t*t);
    vec3 delta=vec3(passo,z(coord+passo/dimensao)-centro);
    float dist=length(delta);
    soma+=max(0.,(dot(n,delta)-.016)/dist-.055)*(1.-smoothstep(.12,1.18,dist));
    raio=girar*raio;
  }
  float sombra=clamp(1.-soma*.156,.32,1.);
  vec3 cor=texture2D(iluminada,coord).rgb;
  float brilho=max(cor.r,max(cor.g,cor.b));
  // Evita que um reflexo especular intenso ilumine toda a vizinhança.
  vec3 fonte=cor/(1.+brilho*.32);
  gl_FragColor=vec4(fonte*smoothstep(.52,1.55,brilho),sombra);
}
`;

const composicao=`
${nevoaGLSL}
${sombraGLSL}
varying vec2 coord;
uniform sampler2D suave, forte, efeitos;
uniform sampler2D vale, cordilheira;
uniform vec4 janelaVale;
uniform vec2 fontes, pulso;
uniform float energia, umidade;
uniform bool dinamico;

uniform vec3 posGolpe, corGolpe;
vec3 halo(float nivel){
  return textureLod(efeitos,coord,nivel).rgb;
}
void main(){
  vec3 cor;
    // Cada braseiro oscila em seu próprio ritmo.
    float lado=smoothstep(fontes.x,fontes.y,coord.x);
    float fogo=mix(pulso.x,pulso.y,lado);
    cor=dinamico?texture2D(forte,coord).rgb:mix(texture2D(suave,coord).rgb,texture2D(forte,coord).rgb,fogo);
    float ao=mix(texture2D(efeitos,coord).a,textureLod(efeitos,coord,1.).a,.62);
    cor*=ao;
    vec3 brilho=halo(2.)*.13+halo(3.5)*.23+halo(5.)*.39+halo(6.6)*.48;
    float calor=smoothstep(.0,.18,brilho.r-brilho.b);
    cor+=brilho*mix(energia,.62+.64*fogo,calor);
    // O panorama só ocupa pixels sem geometria, além do pátio.
    if(dinamico && texture2D(profundidade,coord).r>.9999){
      vec2 uvVale=coord*janelaVale.xy+janelaVale.zw;
      vec3 distante=texture2D(vale,uvVale).rgb;
      // A serra desloca-se menos que os pinheiros do vale.
      vec2 uvSerra=vec2(.5+(coord.x-.5)*min(.89,janelaVale.x*1.58)+
        (janelaVale.z-.5*(1.-janelaVale.x))*.19,.85-(1.-coord.y)*2.04);
      vec3 serra=texture2D(cordilheira,uvSerra).rgb;
      distante=mix(distante,serra,smoothstep(.675,.864,coord.y));
      cor=distante*vec3(.29,.34,.43)+vec3(.008,.017,.026);
    }
    // A luz da lâmina acompanha o impacto no relevo do piso e nas paredes.
    if(jogador && corGolpe.r>.001){
      float zCena=texture2D(profundidade,coord).r;
      vec4 ponto=paraMundo*vec4(2.*coord-1.,2.*zCena-1.,1.);
      vec3 dist=ponto.xyz/ponto.w-posGolpe;
      cor+=corGolpe*exp(-.56*dot(dist,dist))*(.18+.45*umidade)*ao;
    }
    cor=enevoar(comporHeroi(cor,coord),coord);
    float vinheta=smoothstep(.20,.78,length((coord-.5)*vec2(1.06,1.)));
    cor*=1.-.53*vinheta;
    // Preserva o azul nas sombras e os tons de cobre nas altas luzes.
    cor*=mix(vec3(.87,.99,1.06),vec3(1.07,1.,.96),smoothstep(.05,.56,cor.r));
  // Comprime apenas os picos antes do ACES, mantendo a proporção entre os canais.
  float pico=max(cor.r,max(cor.g,cor.b));
  float excesso=max(0.,pico-.42);
  float faixa=.62+1.32*(1.-min(cor.r,min(cor.g,cor.b))/max(pico,.001));
  cor*=1.-(excesso/max(.001,pico))*(excesso/(faixa+excesso));
  gl_FragColor=vec4(cor,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function prepararLuz(render,cena,camera,lua,ambiente,materiais){
  const fogos=[], chamas=[];
  cena.traverse(obj=>{
    if(obj.name==='braseiro') fogos.push(obj);
    if(obj.name==='chama') chamas.push(obj);
  });
  const altar=cena.getObjectByName('altar');
  const apoio=new T.Group();
  const recorte=new T.DirectionalLight(0x96cfff,.37);
  recorte.position.set(-2,3,-8);
  apoio.add(recorte);
  for(const lado of [-1,1]){
    const vela=new T.PointLight(0xff923c,4.7,2.8);
    vela.position.set(1.65*lado,1.37,.36);
    apoio.add(vela);
  }
  altar.parent.add(apoio);
  // Um preenchimento suave mantém a capa e a espada legíveis contra o piso.
  const heroi=new T.PointLight(0xffd4ad,10,4.6);
  heroi.position.set(-1.14,2.82,7.34);
  cena.add(heroi);
  const nevoa=cena.fog;
  const noite=new T.Fog(0x29516d,25,43);
  const fundo=cena.background;
  const azul=new T.Color(0x112337);
  const tipo=render.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType;
  const amostras=Math.min(2,render.capabilities.maxSamples);
  const suave=new T.WebGLRenderTarget(1,1,{type:tipo,samples:amostras});
  const forte=new T.WebGLRenderTarget(1,1,{type:tipo,samples:amostras,depthTexture:new T.DepthTexture(1,1)});
  const plantas=vegetacao();
  cena.add(plantas);
  const jogador=prepararJogador(render,camera,tipo);
  const clima=criarEfeitos(render,camera,cena,forte.depthTexture,materiais,jogador);
  let comAtmosfera=false;
  const efeitos=new T.WebGLRenderTarget(1,1,{
    type:tipo,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  });
  const uniformes={
    profundidade:{value:forte.depthTexture}, iluminada:{value:forte.texture},
    dimensao:{value:new T.Vector2()},pixel:{value:new T.Vector2()},
    planosCam:jogador.uniformes.planosCam
  };
  const final={
    ...clima.u,
    vale:{value:null},cordilheira:{value:null},janelaVale:{value:new T.Vector4()},
    suave:{value:suave.texture},forte:{value:forte.texture},efeitos:{value:efeitos.texture},
    fontes:{value:new T.Vector2()},pulso:materiais.pulso,energia:{value:1},
    dinamico:{value:false}
  };
  const tela=new T.Scene(),plana=new T.OrthographicCamera(-1,1,1,-1,0,1);
  function passe(fragmentShader,uniforms){
    return new T.ShaderMaterial({vertexShader:vertice,fragmentShader,uniforms,depthTest:false,depthWrite:false});
  }
  const calcular=passe(oclusao,uniformes),combinar=passe(composicao,final);
  const quadro=new T.Mesh(new T.PlaneGeometry(2,2),combinar);
  quadro.frustumCulled=false;
  tela.add(quadro);
  const tamanho=new T.Vector2();

  function ativar(ativo,atmosfera=false,jogando=false){
    jogador.uniformes.jogador.value=jogando;
    jogador.mapa(jogando?livreArena:undefined);
    materiais.jogar(jogando);
    comAtmosfera=atmosfera;
    plantas.visible=atmosfera;
    for(const chama of chamas) chama.visible=!atmosfera;
    cena.fog=ativo?noite:nevoa;
    cena.background=ativo?azul:fundo;
    apoio.visible=ativo;
    heroi.visible=ativo&&!jogando;
    ambiente.intensity=ativo ? .84 : 1.35;
    ambiente.color.setHex(ativo?0x9fbcde:0xc5dbff);
    lua.position.set(...(ativo?[-12,13,-7]:[-7,15,-4]));
    lua.color.setHex(ativo?0xb4d6ff:0xcceaff);
    lua.intensity=ativo?2.35:2.4;
    lua.shadow.radius=ativo?3.3:1;
    altar.intensity=ativo?11:5;
    altar.color.setHex(ativo?0x26ffe3:0x26efff);
    for(const fogo of fogos){
      fogo.intensity=ativo?53:25;
      fogo.color.setHex(ativo?0xff7628:0xff8538);
      fogo.distance=ativo?7.5:6;
    }
    for(const chama of chamas) chama.castShadow=!ativo;
    render.toneMappingExposure=ativo?1.08:1.16;
    lua.userData.setor=undefined;
    lua.target.position.set(0,0,0);
    lua.target.updateMatrixWorld();
    render.shadowMap.autoUpdate=!ativo;
    render.shadowMap.needsUpdate=true;
  }

  const posTmp=new T.Vector3();
  let ultW=0, ultH=0;
  function configurarAlvos(cam,limitePx){
    render.getDrawingBufferSize(tamanho);
    const fator=Math.min(1,Math.sqrt(limitePx/Math.max(1,tamanho.x*tamanho.y)));
    const w=Math.max(1,Math.round(tamanho.x*fator)), h=Math.max(1,Math.round(tamanho.y*fator));
    if(w!==ultW||h!==ultH){
      for(const alvo of [suave,forte,efeitos]) alvo.setSize(w,h);
      ultW=w; ultH=h;
    }
    const estrada=cam.userData.estrada;
    const setor=estrada?Math.max(0,Math.round((jogador.estado.x-jogador.estado.z)*Math.SQRT1_2/8)):0;
    if(lua.userData.setor!==setor){
      lua.userData.setor=setor;
      const delta=setor*8*Math.SQRT1_2;
      lua.target.position.set(delta,0,-delta);
      lua.target.updateMatrixWorld();
      lua.position.set(delta-12,13,-delta-7);
      render.shadowMap.needsUpdate=true;
    }
    if(cam.userData.distanciaFoco){
      const d=cam.userData.distanciaFoco;
      // A névoa deve começar atrás da personagem mesmo ao afastar a câmera.
      noite.near=d-3;
      noite.far=d+17;
      if(!final.vale.value){
        const vale=new T.TextureLoader().load('vale.png',()=>window.dispatchEvent(new Event('resize')));
        vale.colorSpace=T.SRGBColorSpace;
        final.vale.value=vale;
        final.cordilheira.value=new T.TextureLoader().load('cordilheira.png',()=>window.dispatchEvent(new Event('resize')));
        final.cordilheira.value.colorSpace=T.SRGBColorSpace;
      }
      const {x,z}=jogador.estado;
      const h=Math.min(.82,.69+(d-32.5)*.009),w=Math.min(.85,h*cam.aspect/2.5);
      final.janelaVale.value.set(w,h,(1-w)*(.5+.46*Math.tanh((x-z)*.023)),(1-h)*.5-(x+z)*.004);
    }else{
      noite.near=25;
      noite.far=43;
    }
    if(cam.isPerspectiveCamera){
      const dist=cam.userData.distanciaFoco??cam.position.length();
      const hMundo=2*Math.max(14,dist)*Math.tan(cam.fov*Math.PI/360);
      uniformes.dimensao.value.set(hMundo*cam.aspect,hMundo);
      jogador.uniformes.planosCam.value.set(cam.near,cam.far);
    }else{
      uniformes.dimensao.value.set(cam.right-cam.left,cam.top-cam.bottom);
      jogador.uniformes.planosCam.value.set(0,cam.far-cam.near);
    }
    uniformes.pixel.value.set(1/w,1/h);
    cam.updateMatrixWorld();
    clima.ajustar(cam);
    const pos=fogos.map(f=>f.getWorldPosition(posTmp).project(cam).x*.5+.5);
    final.fontes.value.set(...pos);
  }

  function preparar(cam=camera){
    final.dinamico.value=Boolean(cam.isPerspectiveCamera);
    configurarAlvos(cam,cam.isPerspectiveCamera?1800000:2400000);
    // A geometria é idêntica nos dois passes, inclusive as sombras da lua.
    try{
      if(!cam.isPerspectiveCamera){
        for(const fogo of fogos) fogo.intensity=35;
        render.setRenderTarget(suave);
        render.render(cena,cam);
      }
      for(const fogo of fogos) fogo.intensity=68;
      render.setRenderTarget(forte);
      render.render(cena,cam);
      quadro.material=calcular;
      render.setRenderTarget(efeitos);
      render.render(tela,plana);
    }finally{
      render.setRenderTarget(null);
      quadro.material=combinar;
    }
  }

  function exibir(t,cam=camera){
    const chama=s=>.53+.16*Math.sin(5.9*s)+.115*Math.sin(10.6*s)+.08*Math.sin(18.7*s)+.068*Math.sin(24.3*s);
    const p1=chama(t), p2=chama(1.063*t+4.5);
    final.pulso.value.set(p1,p2);
    final.energia.value=1.05+.09*Math.sin(2.14*t);
    clima.u.tempo.value=t;
    if(cam.isPerspectiveCamera){
      final.dinamico.value=true;
      configurarAlvos(cam,1800000);
      try{
        if(fogos[0]) fogos[0].intensity=25+21*p1;
        if(fogos[1]) fogos[1].intensity=25+21*p2;
        render.setRenderTarget(forte);
        render.render(cena,cam);
        quadro.material=calcular;
        render.setRenderTarget(efeitos);
        render.render(tela,plana);
      }finally{
        render.setRenderTarget(null);
        quadro.material=combinar;
      }
    }else{
      final.dinamico.value=false;
    }
    if(jogador.uniformes.jogador.value) jogador.desenhar(cam);
    render.render(tela,plana);
    if(comAtmosfera) clima.exibir(cam);
  }
  function ajustarClima(chuva,nevoa){
    clima.chuva.visible=chuva;
    clima.u.nevoa.value=comAtmosfera&&nevoa;
  }
  return {ativar,preparar,exibir,ajustarClima,jogador,limparPetalas:clima.limparPetalas};
}

