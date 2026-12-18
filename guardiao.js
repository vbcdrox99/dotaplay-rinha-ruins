import * as T from './three.module.js';

// UV em pixels da prancha de 2720 × 1530. O corpo está em unidades locais,
// convertido para metros na raiz. +Z aponta para a frente do focinho.
const escala=268, pi=Math.PI, tau=pi*2;
const vetor=(...args)=>new T.Vector3(...args);
const baixo=vetor(0,-1,0);

// Panorama de iluminação do pátio. O Three.js filtra os reflexos de acordo
// com a rugosidade do metal, do tecido e do marfim.
function luzDoPatio(){
  const w=256,h=128, pixels=new Uint16Array(w*h*4);
  const direcao=new T.Vector3();
  const lua=vetor(-12,13,-7).normalize(), brasa=vetor(8,1,3).normalize();
  for(let y=0;y<h;y++){
    const latitude=pi*((y+.5)/h-.5);
    for(let x=0;x<w;x++){
      const ang=tau*((x+.5)/w-.5);
      direcao.set(Math.cos(ang)*Math.cos(latitude),Math.sin(latitude),Math.sin(ang)*Math.cos(latitude));
      const aberto=T.MathUtils.smoothstep(direcao.y,-.15,.75);
      const frio=6*Math.max(0,lua.dot(direcao))**64;
      const fogo=4*Math.max(0,brasa.dot(direcao))**94;
      const i=4*(y*w+x);
      pixels[i]=T.DataUtils.toHalfFloat(.12+.27*aberto+.64*frio+fogo);
      pixels[i+1]=T.DataUtils.toHalfFloat(.10+.41*aberto+.82*frio+.42*fogo);
      pixels[i+2]=T.DataUtils.toHalfFloat(.09+.65*aberto+frio+.13*fogo);
      pixels[i+3]=0x3c00;
    }
  }
  const panorama=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.HalfFloatType);
  panorama.mapping=T.EquirectangularReflectionMapping;
  panorama.needsUpdate=true;
  return panorama;
}

function materialGuardiao(){
  const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true});
  if(typeof document==='undefined') return mat;
  const loader=new T.TextureLoader();
  const atualizar=()=>window.dispatchEvent(new Event('resize'));
  mat.map=loader.load('guardiao.jpg',atualizar);
  mat.map.colorSpace=T.SRGBColorSpace;
  mat.map.anisotropy=4;
  mat.envMap=luzDoPatio();
  mat.envMapIntensity=.69;
  // Habilitar o relevo quando os dados estiverem disponíveis. A pintura
  // pode ser exibida sozinha enquanto o navegador carrega o mapa.
  loader.load('guardiao-material.png',mapa=>{
    mat.normalMap=mapa;
    mat.needsUpdate=true;
    atualizar();
  });
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 superficie; attribute vec3 emenda; varying vec3 uniao; varying vec3 acabamento;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n acabamento=superficie; uniao=emenda;');
    shader.fragmentShader='varying vec3 uniao; varying vec3 acabamento;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        // Combina frente e verso somente na estreita faixa lateral.
        vec2 dx=dFdx(uniao.xy), dy=dFdy(uniao.xy);
        if(uniao.z>0.) {
          vec3 lateral=textureGrad(map,uniao.xy,dx,dy).rgb;
          diffuseColor.rgb=mix(diffuseColor.rgb,lateral,uniao.z);
        }
      `)
      .replace('#include <roughnessmap_fragment>',`
        vec4 detalhe=vec4(.5,.5,1.,.5);
        #ifdef USE_NORMALMAP
          detalhe=texture2D(normalMap,vNormalMapUv);
        #endif
        float relevoMetal=1.-smoothstep(.16,.37,detalhe.a);
        float roughnessFactor=clamp(acabamento.x+.43*(detalhe.a-.5),.30,.94);
      `)
      .replace('#include <metalnessmap_fragment>',`
        float metalnessFactor=max(acabamento.y,.43*relevoMetal);
        diffuseColor.rgb*=detalhe.b;
      `)
      .replace('#include <normal_fragment_maps>',`
        #ifdef USE_NORMALMAP
          vec2 slope=(detalhe.rg-.5)*1.15*(1.-uniao.z);
          normal=normalize(tbn*vec3(slope,1.));
        #endif
      `)
      .replace('#include <opaque_fragment>',`
        vec3 vista=normalize(vViewPosition);
        float borda=pow(clamp(1.-abs(dot(normal,vista)),0.,1.),3.);
        vec3 base=diffuseColor.rgb;
        outgoingLight=.67*outgoingLight+base*(.16+.19*metalnessFactor+acabamento.z);
        outgoingLight+=borda*vec3(.064,.078,.11)*(.30+metalnessFactor)*detalhe.b;
        #include <opaque_fragment>
      `);
  };
  return mat;
}
const osso=[.59,.025,0], tecido=[.88,.01,.075], ferro=[.39,.74,.04];
const pele=[.81,.04,.04], olho=[.25,.1,1.65];

// Cada parte tem coordenadas locais no seu osso. No bind todos os ossos
// estão na origem. A malha e a textura são compartilhadas por toda a criatura.
function modelar(ossos){
  const pos=[],uv=[],emenda=[],cor=[],pbr=[],indices=[],pesos=[],faces=[];
  // Cada segmento distal começa na extremidade do proximal na pose de ligação.
  // Os acessórios rígidos também passam para esse espaço antes do skinning.
  const deslocamentos=new Map();
  let alto=true;
  function grade(p,mat,linhas,n,ponto,tampas=false,junta=null){
    const base=pos.length/3,indice=ossos.indexOf(p);
    for(let i=0;i<linhas.length;i++){
      for(let j=0;j<=n;j++){
        const [x,y,z,u,v,luz=1,u2=u,v2=v,mistura=0]=ponto(linhas[i],j/n,i);
        pos.push(x,-y-(deslocamentos.get(p) ?? 0),z);
        uv.push(u/2720,1-v/1530);
        emenda.push(u2/2720,1-v2/1530,mistura);
        cor.push(luz,luz,luz);
        pbr.push(...mat);
        const peso=junta ? T.MathUtils.smoothstep(y,junta.y-junta.raio,junta.y+junta.raio) : 0;
        indices.push(indice,junta?.indice ?? 0,0,0);
        pesos.push(1-peso,peso,0,0);
        const k=base+i*(n+1)+j;
        if(i&&j) faces.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
      }
    }
    if(tampas){
      const fim=base+(linhas.length-1)*(n+1);
      for(let i=1;i<n-1;i++) faces.push(base,base+i+1,base+i,fim,fim+i,fim+i+1);
    }
  }
  // Anéis em torno do eixo longitudinal, com a projeção pintada na frente
  // e uma versão escurecida do mesmo padrão no lado oculto.
  function volume(p,mat,linhas,n=16){
    grade(p,mat,linhas,alto?n:Math.max(6,Math.floor(n*.62)),([y,x,z,w,d,tx,ty,r],t)=>{
      const a=t*tau,u=Math.sin(a),v=Math.cos(a);
      return [x+w*u,y,z+d*v,tx+r*u,ty,.83+.17*v];
    },true);
  }
  // Chifres e dentes seguem uma curva no espaço, com raio por seção.
  function curva(p,mat,linhas,n=9,tampas=true){
    const trilha=linhas.map(([x,y,z])=>vetor(x,y,z));
    const tangentes=trilha.map((_,i)=>trilha[Math.min(i+1,trilha.length-1)].clone()
      .sub(trilha[Math.max(i-1,0)]).normalize());
    let normal=vetor(0,0,1);
    if(Math.abs(normal.dot(tangentes[0]))>.88) normal.set(1,0,0);
    const secoes=tangentes.map(dir=>{
      const lado=vetor().crossVectors(dir,normal).normalize();
      normal=vetor().crossVectors(lado,dir).normalize();
      return {lado,normal};
    });
    grade(p,mat,linhas,alto?n:Math.max(5,Math.floor(n*.67)),([x,y,z,r,tx,ty,w],t,i)=>{
      const u=Math.sin(t*tau),v=Math.cos(t*tau);
      const q=trilha[i].clone().addScaledVector(secoes[i].lado,r*u).addScaledVector(secoes[i].normal,r*v);
      return [q.x,q.y,q.z,tx+w*u,ty,.89+.11*v];
    },tampas);
  }
  function espinho(p,base,dir,r){
    const secoes=[[0,1,343,304,13],[.12,1.07,341,299,14],[.2,.78,337,293,12],
      [.78,.21,324,259,3],[1,.016,320,251,1]];
    curva(p,ferro,secoes.map(([t,k,x,y,w])=>[...base.map((b,j)=>b+t*dir[j]),r*k,x,y,w]),7);
  }

  // Cada seção descreve altura, centro, raios e a faixa horizontal da
  // pintura. Frente e costas têm vértices separados na emenda das duas UVs.
  function projetar(p,mat,perfil,n,s=1,junta=null){
    for(const tras of [false,true]){
      grade(p,mat,perfil,alto?n:Math.max(5,Math.round(n*.59)),(linha,t)=>{
        const [y,x,z,w,d,tx,ty,r,bx=tx,by=ty,br=r]=linha;
        const a=(tras ? .5-t : t-.5)*pi,u=Math.sin(a),v=Math.cos(a);
        const frente=typeof tx==='function'?tx(u):tx+r*u;
        return [s*(x+w*u),y,z+(tras?-1:1)*d*v,
          tras?bx+br*u:frente,tras?by:ty,.84+.16*v,
          frente,ty,tras ? 1-T.MathUtils.smoothstep(v,0,.52) : 0];
      },false,junta);
    }
  }
  function tronco({corpo,faixa,ponta,pingentes}){
    // O alinhamento das duas vistas mantém o X das correntes do dorso
    // e o drapeado dos ombros contínuos mesmo com o peito inclinado.
    const tronco=[
      [-229,-83,16,31,220,14],[-212,-86,98,109,235,76],
      [-181,-85,153,166,260,114],[-149,-80,193,205,287,151],
      [-113,-64,232,229,324,187],[-69,-48,258,245,375,215],
      [-13,-32,266,252,441,217],[44,-24,252,234,506,203],
      [93,-24,222,209,557,180],[137,-36,200,182,601,165],
      [187,-55,170,161,654,151],[229,-76,156,140,695,139],
      [266,-99,154,136,733,137],[313,-114,167,139,775,148],
      [381,-125,180,127,831,148],[438,-125,133,112,869,118]
    ];
    // A vista lateral dá continuidade ao capuz sem repetir a coroa na nuca.
    // Duplicar a borda entre as vistas evita que as UVs atravessem o
    // fundo da prancha na transição para o peitoral visto de perfil.
    for(const [inicio,fim,peito] of [[0,6,false],[6,11,true],[11,15,false]]){
      projetar(corpo,pele,tronco.slice(inicio,fim+1).map(([y,z,w,d,v,r])=>{
        let frente=538;
        if(inicio===0) frente=u=>1510-128*Math.abs(u);
        if(peito) frente=u=>1481-62*Math.abs(u);
        return [y,0,z,w,d,frente,inicio===0?Math.max(v,266):v,r,2192,v,r];
      }),24);
    }
    // Placas da coluna, em arco do topo da cernelha à lombar.
    const crista=[[-5,-196,90,30],[-83,-207,114,39],[-160,-190,113,39],
      [-222,-159,94,36],[-271,-116,79,34],[-307,-57,64,32],[-321,10,53,28]];
    for(const [i,[z,y,h,r]] of crista.entries()){
      const ang=i*.24,dy=-Math.cos(ang)*h,dz=-Math.sin(ang)*h;
      curva(corpo,osso,[[0,y,z,r*1.38,1395,223,26],[0,y+dy*.32,z+dz*.32,r*.78,1393,209,16],
        [0,y+dy*.73,z+dz*.73-8,r*.60,1388,179,13],[0,y+dy*.92,z+dz*.92-15,r*.72,1381,155,18],
        [0,y+dy,z+dz-17,r*.49,1380,144,13]],12);
    }
    // Relevo da parte baixa da coluna. As correntes estão pintadas nas costas.
    const lombar=[[48,-257,510,24],[69,-248,534,18],[104,-235,574,27],[134,-224,601,32],
      [170,-220,642,29],[199,-217,667,31],[233,-215,699,20],[259,-224,726,18]];
    grade(corpo,osso,lombar,alto?10:6,([y,z,v,w],t)=>{
      const u=t*2-1;
      return [u*w,y,z-10+19*u*u,2192+u*w,v];
    });
    for(const s of [-1,1]){
      // A faixa desce da cernelha ao peitoral e cobre a junção do ombro.
      const ombreira=[[-132,209,-86,43,350,373],[-98,222,-128,48,346,357],
        [-36,226,-151,52,343,345],[36,223,-153,51,345,335],
        [99,209,-127,48,351,362],[149,197,-79,46,359,404],
        [177,183,-21,42,368,446],[178,166,36,37,375,482],
        [151,148,91,31,389,520],[129,140,123,24,395,541]];
      grade(corpo,tecido,ombreira,alto?11:6,([z,x,y,w,u,v],t,i)=>{
        const a=2*t-1;
        const dobra=6*Math.cos(3*pi*t)+7*(1-a*a);
        const rasgo=i===9?21*Math.cos(6*pi*t):0;
        return [s*(x+w*a),y-dobra*(1-i/9)+rasgo,z+dobra*i/9,u-21*a,v+rasgo*.42,.88+.12*Math.sin(t*pi)];
      });
      // Capuz de cada lado da máscara, terminando nas duas pontas de pano.
      const capuz=[[-192,59,54,99,44,243,26],[-163,88,78,126,66,278,43],
        [-121,103,89,143,83,326,43],[-75,109,90,156,76,374,41],
        [-21,111,87,162,67,433,36],[38,99,72,170,49,491,25],
        [83,88,39,173,29,537,14],[131,80,3,165,4,586,2]];
      grade(corpo,tecido,capuz,alto?12:8,([y,x,w,z,d,v,r],t)=>{
        const u=2*t-1;
        return [s*(x+u*w),y,z+d*(1-u*u)-62*u,538+s*(x+u*r),v];
      });
      // Elos verticais que emolduram o rosto.
      const elos=[[306,2,94],[333,7,98],[362,5,102],[383,13,104],
        [405,15,103],[429,19,111],[456,17,114],[482,11,116],[497,6,116]];
      grade(corpo,ferro,elos,alto?10:6,([v,w,x],t)=>{
        const u=2*t-1;
        return [s*(x+w*u),v-445,265-12*u*u-24*Math.abs(v-400)/100,538-s*(x+w*u),v];
      });
      const pingente=pingentes[s<0?0:1];
      curva(pingente,ferro,[[s*116,30,232,6,437,505,3],[s*105,99,220,5,433,526,3],
        [s*100,176,198,6,437,588,3],[s*100,224,182,6,436,652,3],[s*100,288,167,1,436,717,2]],7);
      for(const [i,x] of [107,100].entries()){
        const y=82+i*76,z=222-i*16,k=i?1:.77;
        const cranio=[[-31,8,11,599,9],[-25,22,20,603,16],[-11,28,25,612,23],
          [1,28,26,624,25],[13,24,22,634,21],[22,16,18,646,14],[29,14,16,654,12]];
        volume(pingente,ferro,cranio.map(([a,w,d,v,r])=>[y+a*k,s*x,z,w*k,d*k,435,v,r]),12);
      }
    }
    const cinta=[[250,-91,154,138,717],[268,-96,174,149,737],[302,-99,182,154,770],
      [338,-114,188,158,803],[367,-117,188,151,831]];
    projetar(corpo,ferro,cinta.map(([y,z,w,d,v])=>[y,0,z,w,d,u=>491-106*Math.abs(u),v,0,2192,v-15,w*.87]),24);
    // Saia e tiras de couro sobre a bacia.
    const manto=[[321,177,-93,757],[363,198,-109,799],[424,215,-120,869],
      [504,227,-135,949],[566,220,-137,991],[600,198,-138,1016]];
    grade(corpo,tecido,manto,alto?28:18,([y,w,z,v],t,i)=>{
      const a=(t-.5)*pi,u=Math.sin(a),h=i===5?22*Math.cos(13*a):0;
      return [w*u,y+h,z-155*Math.cos(a)+6*Math.sin(7*a),2192+u*w*.93,v+h*.6];
    });
    const abas=[[752,100],[811,105],[895,101],[961,99],[1021,91],[1077,75],[1137,69],[1172,54],[1207,27],[1245,4]];
    for(const tras of [false,true]){
      grade(corpo,tecido,abas,alto?14:8,([v,w],t,i)=>{
        const u=t*2-1,h=i>5?17*Math.cos(9*u):0;
        return [w*u,293+(v-752)*.89+h,(tras?-282:65)+(tras?1:-1)*18*u*u+7*Math.sin(9*u),
          2191+w*u*(tras?.90:.56),v+h*.7,tras?1:.73];
      });
    }
    const pano=[[0,38,509],[29,40,541],[82,40,597],[152,43,670],[219,44,743],
      [286,48,814],[347,50,876],[406,54,943],[470,56,1014],[534,55,1069]];
    grade(faixa,tecido,pano,alto?14:8,([y,w,v],t,i)=>{
      const u=t*2-1,rasgo=i===9?39*Math.cos(t*4*pi):0;
      return [u*w,y+rasgo,12*Math.cos(u*3)+11*Math.sin(y*.014),538+u*w*.94,v+rasgo*.84];
    },false,{indice:ossos.indexOf(ponta),y:275,raio:235});
  }

  function cabeca({cranio,queixo}){
    const touca=[[-132,-56,39,61,1503,259,22],[-107,-42,99,107,1515,282,61],
      [-60,-47,116,119,1516,320,75],[13,-52,125,123,1515,374,79],
      [82,-44,107,100,1518,447,71],[123,-51,74,70,1525,481,51]];
    grade(cranio,tecido,touca,alto?24:16,([y,z,w,d,x,v,r],t)=>{
      const a=t*tau;
      return [w*Math.sin(a),y,z+d*Math.cos(a),x+r*Math.cos(a),v];
    },true);
    // A curvatura segue a testa, as órbitas, as maçãs do rosto e a arcada.
    const mascara=[[277,47,85],[303,62,100],[319,65,109],[331,69,111],[342,70,106],
      [354,76,114],[369,81,119],[380,72,124],[389,54,126],[400,47,127],[406,42,125]];
    grade(cranio,osso,mascara,alto?32:18,([y,w,d],t)=>{
      const u=t*2-1,x=u*w;
      const nariz=14*Math.exp(-((x/17)**2)-((y-366)/19)**2);
      const orbita=18*Math.exp(-(((Math.abs(x)-39)/18)**2)-((y-344)/12)**2);
      return [x,y-374,d-62*u*u+nariz-orbita,538+x*.97,y];
    });
    const coroa=[[245,8,85],[251,29,94],[262,58,97],[276,73,104],[298,81,109],
      [304,80,110],[318,49,113]];
    grade(cranio,ferro,coroa,alto?24:14,([y,w,d],t)=>{
      const x=(2*t-1)*w;
      const h=y===318?y-15*Math.abs(2*t-1):y;
      return [x,h-374,d-48*(2*t-1)**2+6*Math.cos(t*4*pi),538+x*.97,h];
    });
    for(const s of [-1,1]){
      curva(cranio,ferro,[[s*53,-85,83,24,480,293,17],[s*68,-93,98,19,472,284,14],
        [s*82,-107,117,10,460,272,6],[s*93,-117,131,1,451,264,2]],11);
      const lateral=[[311,65,49],[331,70,58],[352,76,56],[370,81,56],
        [385,70,63],[409,61,63],[441,57,56],[456,55,53]];
      grade(cranio,osso,lateral,alto?10:6,([y,w,z],t)=>{
        const a=t*pi*.64;
        return [s*(w+12*Math.sin(a)-19*t*t),y-374,z-83*t,
          1621+(y-348)*.04-29*t,Math.min(449,y)];
      });
      // Pontos de luz no fundo das órbitas, visíveis na câmera alta.
      volume(cranio,olho,[[-35,s*39,73,2,3,538,330,1],[-31,s*39,74,4,4,540,330,2],
        [-28,s*39,73,1,2,538,329,1]],8);
      curva(cranio,osso,[[s*71,-2,56,13,470,369,7],[s*64,18,65,11,478,384,6],
        [s*53,52,58,10,484,411,4],[s*50,80,66,9,490,443,4]],9);
    }
    volume(cranio,pele,[[10,0,57,47,21,541,422,11],[27,0,58,58,32,537,426,20],
      [73,0,56,60,32,537,430,19],[85,0,55,52,26,538,434,15]],18);
    for(const s of [-1,1]) for(let i=0;i<4;i++){
      const x=s*(6+i*12),z=125-x*x*.018,h=[20,23,20,36][i];
      curva(cranio,osso,[[x,24,z-5,6.8,540,380,4],[x,33,z,5.9,541,387,4],
        [x*.94,25+h,z-1,.45,545,391,2]],8);
      curva(queixo,osso,[[x,0,z-11,6.8,534,455,3],[x,-9,z-9,5.3,534,450,3],
        [x*.92,-h*.84,z-9,.5,534,446,1]],8);
    }
    const queixada=[[455,40,111],[464,52,112],[475,54,111],[486,33,116],[497,30,119],[505,22,123]];
    grade(queixo,osso,queixada,alto?20:14,([y,w,d],t)=>{
      const u=t*2-1,h=y-(y===505?13*(1-Math.abs(u)):0);
      return [w*u,h-455,d-38*u*u,538+w*u*.94,h];
    });
    volume(queixo,osso,[[-5,0,43,62,48,521,469,10],[16,0,48,57,50,521,477,11],
      [36,0,61,31,39,515,486,6]],16);
    for(const s of [-1,1]){
      curva(queixo,ferro,[[s*35,22,82,11,488,475,7],[s*61,15,61,14,473,476,9],
        [s*83,11,40,1,458,471,2]],9);
    }
  }

  function braco({s,braco,ante,mao}){
    // Cada braço usa a vista frontal para o interior e o perfil para o
    // deltoide. O eixo do osso acompanha o cotovelo por cinemática inversa.
    deslocamentos.set(ante,337);
    const cotovelo={indice:ossos.indexOf(ante),y:337,raio:98};
    const biceps=[[-125,8,1277,350,5],[-109,67,1286,363,43],
      [-72,99,1299,391,79],[-25,118,1305,436,108],[36,121,1306,485,115],
      [98,109,1306,530,103],[158,88,1312,555,85],[199,82,1329,585,62]];
    const ombro=biceps.map(([y,w,x,v,r])=>[y,0,0,w,w,x,v,r]);
    projetar(braco,osso,ombro,12,s);
    // Écharpe rasgada por cima do ombro.
    const capa=[[-151,48,290],[-124,84,310],[-94,108,338],[-47,121,380],
      [19,123,451],[89,113,518],[143,100,553]];
    grade(braco,tecido,capa,alto?24:14,([y,r,v],t,i)=>{
      const u=Math.sin(t*tau),z=Math.cos(t*tau),k=i/(capa.length-1);
      const altura=y-(u+1)*k*k*120;
      const largura=r+5-(u+1)*k*k*40;
      const x=333+u*12+39*k;
      return [s*(u*largura-20),altura,z*largura-4,x,Math.max(330,v-65*(u+1)*k),.84+.16*z];
    },true);
    espinho(braco,[s*42,-103,0],[s*49,-102,-17],24);
    espinho(braco,[s*88,-41,-29],[s*68,-59,-14],19);
    const munhequeira=[[151,94,545],[171,100,557],[212,95,578],[243,94,594],[270,95,610]];
    grade(braco,tecido,munhequeira,alto?26:16,([y,r,v],t,i)=>{
      const a=t*tau,u=Math.sin(a),z=Math.cos(a);
      const rasgo=i===4?20+18*Math.cos(a*7)+12*Math.sin(a*5):0;
      return [s*u*r,y-25*u+rasgo,z*r,1272-66*u,v+9*u+rasgo*.20,.86+.14*z];
    },false,cotovelo);
    espinho(braco,[s*71,172,8],[s*78,-42,17],25);

    // As duas projeções se encontram sob o tecido da braçadeira.
    const antebraco=[[199,82,255,581,65,1910,583,61],[256,86,245,622,61,1910,620,62],
      [302,88,230,651,65,1903,650,44],[337,96,222,676,68,1895,676,44],
      [375,99,213,698,70,1886,697,48],[416,94,207,713,69,1871,711,67],
      [450,89,198,733,67,1861,735,67],[495,88,189,761,64,1850,768,64],
      [529,82,181,798,63,1846,795,59],[582,74,168,840,55,1843,839,50],
      [640,65,161,880,45,1838,877,41],[688,60,156,917,42,1837,921,37],
      [742,61,155,956,40,1845,955,34],[768,45,158,968,35,1849,965,30]];
    projetar(braco,osso,antebraco.map(([y,w,x,v,r,b,h,l])=>[y,0,0,w,w,x,v,-r,b,h,-l]),12,s,cotovelo);
    espinho(ante,[s*80,46,-8],[s*57,-54,-27],20);
    // As voltas principais têm relevo de perto e ficam na textura à distância.
    if(alto) for(const [j,y] of [126,219,345].entries()){
      const raio=[94,84,65][j],n=[16,14,12][j];
      for(let k=0;k<n;k++){
        const a=tau*k/n,arco=raio*tau/n*.6;
        const pontos=Array.from({length:7},(_,i)=>{
          const b=i*tau/6,ang=a+arco*Math.cos(b)/raio;
          const r=raio+(k%2?10:3)*Math.sin(b);
          return [s*r*Math.sin(ang),y+(k%2?4:11)*Math.sin(b)+[24,-29,8][j]*Math.sin(ang),
            r*Math.cos(ang),5.6,440+5*Math.cos(b),809+6*Math.sin(b),7];
        });
        curva(ante,ferro,pontos,4,false);
      }
    }

    // Mão apoiada sobre as falanges dobradas. A projeção de perfil traz
    // o desenho vermelho até os espigões sobre os dedos.
    volume(mao,osso,[[-242,0,-53,45,48,1386,901,43],[-196,0,-40,66,61,1396,943,54],
      [-154,0,-7,88,73,1404,982,63],[-113,0,5,99,80,1406,1028,70],
      [-80,0,4,94,71,1406,1067,69],[-56,0,2,63,45,1416,1088,45]],18);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*47,z=44-5*Math.abs(i-1.5);
      const h=i===0||i===3?7:0;
      const dedos=[[-108,0,20,26,1090],[-84,7,26,32,1109],[-48,11,25,33,1128],
        [-18,-2,23,32,1145],[-h,-24,20,24,1159],[-10-h,-45,15,19,1169]];
      volume(mao,osso,dedos.map(([y,d,w,r,v])=>[y,x,z+d,w,r,174,1084+(v-1090)*.59,w*.43]),10);
      espinho(mao,[x,-94,z+28],[x*.16,-10,43],16);
      curva(mao,ferro,[[x,-14-h,z-48,13,1393,1186,8],[x,-31-h,z-63,10,1394,1194,6],
        [x,-45-h,z-72,1,1389,1204,2]],7);
    }
    curva(mao,osso,[[-s*68,-158,2,34,215,968,17],[-s*108,-134,13,30,240,1002,17],
      [-s*121,-97,11,21,258,1040,12],[-s*115,-69,-5,13,265,1058,10]],10);
    curva(mao,ferro,[[-s*115,-74,-4,14,266,1064,10],[-s*107,-55,-18,11,270,1084,7],
      [-s*90,-39,-30,1,280,1110,2]],9);
  }

  function perna({s,coxa,canela,pe}){
    deslocamentos.set(canela,252);
    const joelho={indice:ossos.indexOf(canela),y:252,raio:90};
    const perna=[[-78,57,735,410],[-42,94,777,418],[5,104,821,413],[64,109,893,402],
      [122,105,958,394],[184,94,1016,386],[217,88,1041,379],[252,91,1069,375],
      [287,82,1104,372],[345,72,1144,371],[406,62,1184,371],[460,56,1223,371],
      [513,59,1260,371],[542,52,1274,371],[566,32,1281,371],[570,1,1285,371]];
    projetar(coxa,osso,perna.map(([y,w,v,x])=>[y,0,0,w,w,x,v,-w*.56,v<900?2070:2031,v,-w*.48]),11,s,joelho);
    // Três lâminas sobrepostas da proteção de quadril.
    // As bordas arqueadas das três placas usam o metal da vista lateral.
    for(let i=0;i<3;i++){
      const base=i*43-18;
      grade(coxa,ferro,[[0,97,775],[19,110,797],[48,116,834],[64,129,848]],alto?13:7,([h,r,v],t)=>{
        const ang=(t-.5)*2.68;
        const altura=base+h+24*Math.cos(ang);
        return [s*(r*Math.cos(ang)+4*i),altura,r*Math.sin(ang),1222+54*Math.sin(ang),v+7*Math.cos(ang),1-i*.10];
      });
    }
    const tornozelo=[[-144,-3,14,15,367,1208,8],[-123,-7,53,56,367,1233,30],
      [-96,-4,66,76,366,1252,38],[-63,26,82,116,352,1302,47],
      [-29,39,97,136,325,1326,62],[-2,39,91,126,325,1341,61]];
    grade(pe,osso,tornozelo,alto?18:12,([y,z,w,d,x,v,r],t)=>{
      const a=t*tau;
      const u=Math.sin(a),frente=Math.cos(a);
      return [w*u,y,z+d*frente,x-s*r*u,v,.94,2025-s*r*u,v,
        T.MathUtils.smoothstep(-frente,-.24,.48)];
    },true);
    for(let i=0;i<4;i++){
      const x=s*(i-1.5)*46;
      curva(pe,osso,[[x,-58,84,32,319,1319,17],[x,-50,136,34,318,1332,17],
        [x,-34,167,30,318,1347,15]],10);
      curva(pe,ferro,[[x,-36,168,24,314,1352,12],[x,-29,193,19,310,1368,10],
        [x*1.1,-3,221-Math.abs(x)*.25,1,295,1389,1]],10);
    }
  }
  function montar(rig,detalhado){
    alto=detalhado;
    tronco(rig);
    cabeca(rig);
    for(const lado of rig.lados){
      braco(lado);
      perna(lado);
    }
  }
  function finalizar(rig){
    montar(rig,false);
    const longe=faces.length;
    montar(rig,true);
    const perto=faces.length-longe;
    const g=new T.BufferGeometry();
    for(const [nome,dados,n] of [['position',pos,3],['uv',uv,2],['emenda',emenda,3],['color',cor,3],
      ['superficie',pbr,3],['skinWeight',pesos,4]]){
      g.setAttribute(nome,new T.Float32BufferAttribute(dados,n));
    }
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
    g.setIndex(faces);
    g.computeVertexNormals();
    const pele=new T.SkinnedMesh(g,materialGuardiao());
    pele.name='Guardião de Marfim';
    pele.frustumCulled=false;
    const inversas=ossos.map(osso=>new T.Matrix4().makeTranslation(0,deslocamentos.get(osso) ?? 0,0));
    pele.bind(new T.Skeleton(ossos,inversas),new T.Matrix4());
    const detalhar=alto=>g.setDrawRange(alto?longe:0,alto?perto:longe);
    detalhar(true);
    return {pele,detalhar};
  }
  return finalizar;
}

// Cinemática inversa de dois segmentos. O polo indica para onde a junta
// se dobra. Quando o alcance excede o comprimento, a extensão é repartida.
function dobrar(a,b,inicio,fim,polo,comprimentoA,comprimentoB){
  const eixo=fim.clone().sub(inicio);
  const d=Math.max(1,eixo.length());
  eixo.divideScalar(d);
  const alongar=Math.max(1,d/(comprimentoA+comprimentoB-.5));
  const l=alongar*comprimentoA,r=alongar*comprimentoB;
  const avanco=(l*l-r*r+d*d)/(2*d);
  polo.addScaledVector(eixo,-polo.dot(eixo)).normalize();
  const junta=inicio.clone().addScaledVector(eixo,avanco)
    .addScaledVector(polo,Math.sqrt(Math.max(0,l*l-avanco*avanco)));
  a.position.copy(inicio);
  b.position.copy(junta);
  a.scale.y=b.scale.y=alongar;
  a.quaternion.setFromUnitVectors(baixo,junta.clone().sub(inicio).normalize());
  b.quaternion.setFromUnitVectors(baixo,fim.clone().sub(junta).normalize());
}

export function criarGuardiao(){
  const raiz=new T.Group();
  const esqueleto=new T.Group();
  const ossos=[];
  function ossoMovel(){
    const o=new T.Bone();
    esqueleto.add(o);
    ossos.push(o);
    return o;
  }
  const corpo=ossoMovel(),cranio=ossoMovel(),queixo=ossoMovel(),faixa=ossoMovel();
  const ponta=ossoMovel(),pingentes=[ossoMovel(),ossoMovel()];
  const lados=[-1,1].map(s=>({s,braco:ossoMovel(),ante:ossoMovel(),mao:ossoMovel(),
    coxa:ossoMovel(),canela:ossoMovel(),pe:ossoMovel()}));
  const {pele,detalhar}=modelar(ossos)({corpo,cranio,queixo,faixa,ponta,pingentes,lados});
  esqueleto.add(pele);
  esqueleto.scale.setScalar(1/escala);
  raiz.add(esqueleto);
  // A matriz de cada osso já inclui a transformação da raiz. O modo
  // AttachedBindMode remove essa transformação antes do desenho da pele.
  function posar(c,t){
    const ang=c.giro+Math.PI,cos=Math.cos(ang),sin=Math.sin(ang);
    raiz.position.set(c.x,0,c.z);
    raiz.rotation.y=ang;
    const [a,b]=c.apoios;
    const carga=(a.y-b.y)/.34;
    const ar=Math.sin(t*1.9),passo=c.passo;
    const altura=788+7*ar+passo*(13*Math.cos(2*c.fase+.3)-11);
    corpo.position.set(43*carga,altura,1+passo*15);
    corpo.rotation.set(-.025+.018*ar+.085*passo,.095*Math.sin(c.fase)*passo,.084*carga);
    function noTronco(x,y,z){
      return vetor(x,y,z).applyQuaternion(corpo.quaternion).add(corpo.position);
    }
    cranio.position.copy(noTronco(0,72,223));
    cranio.rotation.set(-.26+.022*ar+.055*passo*Math.sin(2*c.fase),.09*Math.sin(t*.95)-c.curva*.20,-.042*carga);
    queixo.position.copy(vetor(0,-81,0).applyQuaternion(cranio.quaternion)).add(cranio.position);
    queixo.quaternion.copy(cranio.quaternion);
    queixo.rotateX(.018+.047*(1+ar)+passo*.052);
    faixa.position.copy(noTronco(0,-43,251));
    faixa.rotation.set(-.04+.075*Math.sin(t*2.2)+.16*passo,.09*Math.cos(t*2),-.11*carga+.08*Math.sin(t*1.85));
    ponta.position.copy(faixa.position);
    ponta.quaternion.copy(faixa.quaternion);
    ponta.rotateX(-.038*ar-.075*passo*Math.cos(c.fase*2-.8));
    ponta.rotateZ(.046*passo*Math.sin(c.fase-.65));
    pingentes.forEach((osso,i)=>{
      const pivo=vetor(i?116:-116,-30,232);
      osso.quaternion.copy(corpo.quaternion);
      osso.rotateX(.035*ar+.09*passo*Math.sin(2*c.fase+i*.4-.7));
      osso.rotateZ(.07*passo*Math.cos(c.fase-.3+i*.3));
      osso.position.copy(noTronco(pivo.x,pivo.y,pivo.z)).sub(pivo.applyQuaternion(osso.quaternion));
    });
    function contato(ponto){
      const dx=ponto.x-c.x,dz=ponto.z-c.z;
      const piso=.046*(1-T.MathUtils.smoothstep(Math.hypot(ponto.x,ponto.z),3.43,3.63));
      return vetor(dx*cos-dz*sin,ponto.y+piso,dx*sin+dz*cos).multiplyScalar(escala);
    }
    lados.forEach(({s,braco,ante,mao,coxa,canela,pe},i)=>{
      const punho=c.apoios[i],calcanhar=c.apoios[i+2];
      mao.position.copy(contato(punho));
      mao.rotation.set(-punho.y*.56,s*.13+punho.ang-ang,-s*punho.y*.27);
      const pulso=vetor(0,171,-34).applyQuaternion(mao.quaternion).add(mao.position);
      dobrar(braco,ante,noTronco(s*254,2,9),pulso,vetor(s*.81,0,-.64),337,414);
      pe.position.copy(contato(calcanhar));
      pe.rotation.set(calcanhar.y*.6,s*.18+calcanhar.ang-ang,0);
      const tornozelo=pe.position.clone().add(vetor(0,78,0));
      dobrar(coxa,canela,noTronco(s*123,-292,-120),tornozelo,vetor(s*.38,0,1),234,259);
      coxa.scale.y*=234/252;
      canela.scale.y*=259/278;
    });
  }
  return {raiz,pele,detalhar,posar};
}
