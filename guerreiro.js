import * as T from './three.module.js';
import { atlasOcaso, uvOcaso } from './textura-ocaso.js';
import { atlasCerejeira, uvCerejeira } from './textura-cerejeira.js';

const pi=Math.PI, V=(...p)=>new T.Vector3(...p), baixo=V(0,-1,0);
function junta(p,x=0,y=0,z=0){
  const g=new T.Bone();
  g.position.set(x,y,z);
  p.add(g);
  return g;
}
function peca(p,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat);
  m.position.set(x,y,z);
  p.add(m);
  return m;
}
function material(cor,metalness,roughness){
  return new T.MeshStandardMaterial({color:cor,metalness,roughness});
}
const clamp01=x=>Math.max(0,Math.min(1,x));
const faixa=(a,b,x)=>clamp01((x-a)/(b-a));
const sairCubico=x=>1-(1-x)**3;
const sairQuinto=x=>1-(1-x)**5;
const suaveCubico=x=>x<.5?4*x*x*x:1-(-2*x+2)**3/2;

// Envelope dinâmico de ataque: antecipação tensa, golpe explosivo, desaceleração e retorno suave.
function dinamicaGolpe(t,atraso=0){
  if(t<=0) return {peso:0,u:0,armar:0,avanco:0,agachar:0,passoAr:0,vel:0};
  const inicio=.26+atraso, fim=.49+atraso, pausa=.67+atraso*.35;
  const entrada=sairCubico(faixa(0,.16,t));
  const saida=1-suaveCubico(faixa(pausa,1,t));
  const peso=entrada*saida;
  const armar=sairCubico(faixa(0,inicio,t))*(1-sairCubico(faixa(inicio,inicio+.11,t)));
  const corteRapido=sairQuinto(faixa(inicio,fim,t));
  const embalo=.065*sairCubico(faixa(fim-.04,pausa,t));
  const u=corteRapido+embalo;
  const vel=t>inicio&&t<fim?Math.sin(faixa(inicio,fim,t)*pi):0;
  const impulso=sairCubico(faixa(inicio-.03,fim+.04,t));
  const avanco=(-.16*armar+.38*impulso)*saida;
  const agachar=(.12*armar+.22*impulso)*saida;
  const passoAr=Math.sin(faixa(inicio-.08,fim-.04,t)*pi);
  return {peso,u,armar,avanco,agachar,passoAr,vel};
}

function apontar(osso,a,b,tamanho){
  osso.position.copy(a);
  const direcao=b.clone().sub(a);
  osso.scale.y=direcao.length()/tamanho;
  osso.quaternion.setFromUnitVectors(baixo,direcao.normalize());
}

export function corte(t,s,combo=0){
  const c=combo%3;
  const atraso=c===2&&s<0?.035:0;
  const g=dinamicaGolpe(t,atraso);
  const ativa=(c===0?s>0:c===1?s<0:true);
  let angulo, altura;
  if(c===0){
    angulo=1.88-3.36*g.u;
    altura=.54-.96*g.u;
  }else if(c===1){
    angulo=-1.86+3.34*g.u;
    altura=-.36+.86*g.u;
  }else{
    angulo=s*(1.92-3.08*g.u);
    altura=.46-.84*g.u;
  }
  return {...g,ativa,angulo,altura,dir:V(Math.sin(angulo),altura,-Math.cos(angulo)).normalize()};
}
function guarda(braco,torso,marcha,corrida,ritmo,t,ataque,combo,ocaso){
  const {superior,inferior,mao,arma,s}=braco;
  const ombro=(ocaso?V(.27*s,.56,0):V(.205*s,.475,0)).applyQuaternion(torso.quaternion).add(torso.position);
  const pulso=ocaso?V(.438*s,-.001+.010*Math.sin(t*2.1+s),-.051)
    :V(.343*s,-.122+.012*Math.sin(t*2.1+s),-.039);
  // A direita avança em estocada e a esquerda abre a guarda para trás.
  const postura=V(s*(.475+.062*corrida),s>0?.282:.205,-s*(.524+.066*corrida));
  postura.y+=ritmo*.059*s;
  pulso.lerp(postura,marcha);
  const golpe=corte(ataque,s,combo);
  const c=combo%3;
  const polo=ocaso?V(.32*s,-.82,.88):V(.48*s,-.82,.56);
  let pontaAlvo=null, normalAlvo=null;
  if(golpe.peso>0){
    if(golpe.ativa){
      // Arco externo amplo com extensão do braço no auge do corte.
      const raio=.62+.12*golpe.vel;
      const centroX=c===2?s*.08:0;
      const alvoPulso=V(
        centroX+Math.sin(golpe.angulo)*raio,
        .34+golpe.altura*.42,
        -.12-Math.cos(golpe.angulo)*raio
      );
      pulso.lerp(alvoPulso,golpe.peso);
      polo.lerp(V(.78*s,-.24,.45),golpe.peso);
      const avancoPonta=c===1?.24:c===2?-s*.22:-.24;
      pontaAlvo=V(Math.sin(golpe.angulo+avancoPonta),golpe.altura*.88,-Math.cos(golpe.angulo+avancoPonta)).normalize();
      normalAlvo=V(c===2?s*.36:(c===1?-.28:.28),1,.14).normalize();
    }else{
      // Mão de apoio recolhe em guarda equilibrada e contra-balança o giro.
      const apoio=V(
        s*(.42+.18*golpe.u),
        .24+.14*(1-golpe.u),
        -.26+.62*golpe.u
      );
      pulso.lerp(apoio,golpe.peso);
      polo.lerp(V(.68*s,-.62,.42),golpe.peso);
      pontaAlvo=V(s*.45,.18,.88).normalize();
      normalAlvo=V(0,1,.2).normalize();
    }
  }
  const dir=pulso.clone().sub(ombro);
  const d=Math.max(.08,Math.min(.628,dir.length()));
  dir.normalize();
  pulso.copy(ombro).addScaledVector(dir,d);
  polo.addScaledVector(dir,-polo.dot(dir));
  if(polo.lengthSq()<1e-5) polo.set(0,0,1);
  polo.normalize();
  const cotovelo=ombro.clone().lerp(pulso,.5).addScaledVector(polo,Math.sqrt(Math.max(0,.315**2-d*d*.25)));
  apontar(superior,ombro,cotovelo,.315);
  apontar(inferior,cotovelo,pulso,.315);
  mao.position.copy(pulso);
  const ponta=(ocaso?V(s*.28,-.86,-.51):V(s*.02,1,-.10))
    .lerp(V(.24*s,s>0?.04+.11*ritmo:.28,-s),marcha).normalize();
  if(pontaAlvo) ponta.lerp(pontaAlvo,golpe.peso).normalize();
  // A seção larga das adagas acompanha o plano de cada golpe.
  const normal=V(s*.22,0,ocaso?-1:1).lerp(V(0,1,.19),marcha);
  if(normalAlvo) normal.lerp(normalAlvo,golpe.peso);
  const x=ponta.clone().cross(normal).normalize();
  const z=x.clone().cross(ponta).normalize();
  mao.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,ponta,z));
}
export function criarDuelista(modelo='cerejeira'){
  const ocaso=modelo==='ocaso';
  const raiz=new T.Group();
  raiz.name=ocaso?'Ninja do Ocaso':'Duelista da Cerejeira';
  raiz.scale.setScalar(1.105);
  const quadril=junta(raiz);
  const tronco=junta(quadril);
  const abas=(ocaso?armaduraOcaso:trajeCerejeira)(tronco);
  const fitas=ocaso?capaOcaso(tronco):[];
  const {cabeca,rabo,mechas}=(ocaso?capuzOcaso:cabecaCerejeira)(tronco);
  const pernas=[-1,1].map(s=>(ocaso?pernaOcaso:pernaCerejeira)(quadril,s));
  const bracos=[-1,1].map(s=>(ocaso?bracoOcaso:bracoCerejeira)(quadril,s));
  function pose(t,fase,marcha,corrida,curva,ataque=0,soArmas=false,combo=0){
    const ar=Math.sin(t*2.65), ritmo=Math.sin(fase);
    const g=dinamicaGolpe(ataque,0);
    const c=combo%3;
    quadril.position.y=.956-.126*marcha-.062*corrida+.024*Math.cos(2*fase)*marcha-g.agachar*.84;
    quadril.position.x=.025*ritmo*marcha;
    quadril.position.z=-g.avanco*1.12;
    tronco.position.y=.012*ar;
    const inclinacao=.052+.32*marcha+.18*corrida;
    let giroY=0, inclX=0, inclZ=0;
    if(g.peso>0){
      if(c===0){
        giroY=-.88+1.74*g.u;
        inclX=.12-.42*g.u;
        inclZ=.12-.28*g.u;
      }else if(c===1){
        giroY=.92-1.78*g.u;
        inclX=.06-.34*g.u;
        inclZ=-.14+.28*g.u;
      }else{
        giroY=0;
        inclX=.24-.64*g.u;
        inclZ=0;
      }
    }
    tronco.rotation.set(
      -inclinacao+.013*ar+inclX*g.peso,
      (.072+.42*marcha+.085*marcha*ritmo)*(1-g.peso)+giroY*g.peso,
      -.14*curva+inclZ*g.peso,
      'YXZ'
    );
    for(const b of bracos) guarda(b,tronco,marcha,corrida,ritmo,t,ataque,combo,ocaso);
    if(soArmas) return;
    cabeca.rotation.set(
      inclinacao+.035-inclX*g.peso*.55,
      -tronco.rotation.y+.054*Math.sin(1.6*t),
      .09*curva-inclZ*g.peso*.45
    );
    const chicote=(c===0?1:c===1?-1:0)*g.vel;
    rabo.rotation.set(
      -.02-.20*marcha-.13*corrida+.045*Math.sin(t*3+ritmo)-.22*g.vel-.15*g.armar,
      .12*Math.sin(t*2.5)+.45*curva-.82*chicote,
      .075*Math.sin(t*3.1)+.36*chicote
    );
    mechas.forEach(({raizMecha:m,ponta},i)=>{
      ponta.rotation.x=.12*Math.sin(t*3.1+ritmo*.7+i*.14)-.14*marcha-.13*g.vel;
      ponta.rotation.z=.18*Math.sin(t*2.48+i*.17)+.31*curva+.28*chicote;
      m.rotation.z=.052*Math.sin(t*3.53+ritmo)+.16*chicote;
    });
    abas[0].rotation.x=inclinacao+(ocaso?.015:-.075)+.19*marcha+.34*g.vel;
    abas[1].rotation.x=(ocaso?-.11:.045)-.34*marcha-.44*g.vel;
    for(const a of abas){
      a.rotation.z=.08*Math.sin(t*2.4)+.16*ritmo*marcha+.32*chicote;
      const ponta=a.userData.ponta;
      if(ponta) ponta.rotation.set(.13*Math.sin(t*3+ritmo)+.24*marcha,0,.15*curva);
    }
    for(const {base,meio,ponta} of fitas){
      base.rotation.set(-.02-.24*marcha-.13*corrida-.18*g.vel,.11*curva+.22*chicote,.10*curva);
      meio.rotation.set(.055*Math.sin(t*3.3+ritmo)-.15*marcha-.13*corrida,
        .09*Math.sin(fase)*marcha+.19*chicote,.073*Math.sin(t*2.4)+.19*curva);
      // A bainha acompanha a passada com atraso em relação aos ombros.
      ponta.rotation.set(.07*Math.sin(t*3.3+ritmo-.9)-.12*corrida,
        .13*Math.sin(fase-.8)*marcha+.22*chicote,.09*Math.sin(t*2.4-.8)+.17*curva);
    }
    const frente=c===1?-1:1;
    for(const {coxa,joelho,pe,s} of pernas){
      const ang=fase+(s>0?0:pi);
      let avanco=Math.sin(ang)*(.322+.126*corrida)*marcha+.045*s*(1-marcha);
      let altura=Math.max(0,Math.cos(ang))*(.17+.105*corrida)*marcha;
      let abertura=s*((ocaso?.13:.133)*(1-marcha)+.021*marcha);
      if(g.peso>0){
        const passoFrente=s===frente?(.38*g.u-.08*g.armar):(-.36*g.u-.12*g.armar);
        const erguer=s===frente?.14*g.passoAr:0;
        avanco=T.MathUtils.lerp(avanco,passoFrente,g.peso);
        altura=T.MathUtils.lerp(altura,erguer,g.peso);
        abertura=T.MathUtils.lerp(abertura,s*.11,g.peso);
      }
      const queda=Math.max(.22,quadril.position.y-.108-altura);
      const flexao=Math.acos(Math.min(1,Math.hypot(queda,avanco)/.9));
      coxa.rotation.set(Math.atan2(avanco,queda)+flexao,0,abertura);
      joelho.rotation.x=-2*flexao;
      pe.rotation.x=2*flexao-coxa.rotation.x-.74*altura;
      pe.rotation.y=-s*(.092+.14*g.peso);
    }
  }
  pose(0,0,0,0,0);
  // O repouso já flexiona o joelho. A malha contínua foi desenhada com a
  // perna estendida, por isso os dois ossos precisam estar alinhados no bind.
  for(const {joelho} of pernas) joelho.rotation.x=0;
  const rig=vestir(raiz,[quadril,tronco,cabeca,rabo,...abas,
    ...abas.flatMap(a=>a.userData.ponta?[a.userData.ponta]:[]),
    ...mechas.flatMap(m=>[m.raizMecha,m.ponta]),...fitas.flatMap(f=>[f.base,f.meio,f.ponta]),
    ...pernas.flatMap(p=>[p.coxa,p.joelho,p.pe]),
    ...bracos.flatMap(b=>[b.superior,b.inferior,b.mao,b.arma])],ocaso);
  pose(0,0,0,0,0);
  return {raiz,pose,armas:bracos.map(b=>b.arma),...rig};
}

// Uma única pele indexada. Osso e acabamento são atributos por vértice,
// inclusive nas peças espelhadas e nas três faces de cada adaga.
function vestir(raiz,articulacoes,ocaso){
  const ossos=[...new Set(articulacoes)];
  const pos=[],normais=[],cores=[],pbr=[],pintura=[],lateral=[],indices=[],pesos=[],distantes=[],faces=[],detalhes=[];
  const vert=V(),normal=V(),matriz=new T.Matrix4(),rot=new T.Matrix3();
  raiz.updateMatrixWorld(true);
  const inversa=raiz.matrixWorld.clone().invert();
  const partes=[];
  raiz.traverse(o=>{if(o.isMesh) partes.push(o);});
  for(const m of partes){
    let pai=m.parent;
    while(!ossos.includes(pai)) pai=pai.parent;
    const osso=ossos.indexOf(pai);
    matriz.multiplyMatrices(inversa,m.matrixWorld);
    rot.getNormalMatrix(matriz);
    const espelho=matriz.determinant()<0;
    const geo=m.geometry,attr=geo.attributes;
    if(!attr.normal) geo.computeVertexNormals();
    const grupos=Array.isArray(m.material)?geo.groups:[{start:0,count:geo.index?.count??attr.position.count}];
    for(const g of grupos){
      const mat=Array.isArray(m.material)?m.material[g.materialIndex]:m.material;
      const remap=new Map();
      const destino=m.userData.distante?distantes:m.userData.miniatura?detalhes:faces;
      function inserir(i){
        const k=geo.index?geo.index.getX(i):i;
        if(remap.has(k)) return remap.get(k);
        const id=pos.length/3;
        remap.set(k,id);
        vert.fromBufferAttribute(attr.position,k).applyMatrix4(matriz);
        normal.fromBufferAttribute(attr.normal,k).applyNormalMatrix(rot);
        pos.push(vert.x,vert.y,vert.z);
        normais.push(normal.x,normal.y,normal.z);
        const cor=mat.color;
        const tom=attr.tom?.getX(k)??1;
        cores.push(cor.r*tom,cor.g*tom,cor.b*tom);
        pbr.push(mat.metalness??0,mat.roughness??1,mat.userData.emissao??(mat.isMeshBasicMaterial?1:0));
        const uv=attr.pinturaUV;
        pintura.push(uv.getX(k),uv.getY(k));
        if(attr.perfilUV) lateral.push(attr.perfilUV.getX(k),attr.perfilUV.getY(k),attr.perfilUV.getZ(k));
        else lateral.push(0,0,0);
        const elo=m.userData.flexao;
        const peso=elo?attr.peso.getX(k):0;
        const ponta=m.userData.bainha;
        const fim=ponta ? peso*T.MathUtils.smoothstep(-attr.position.getY(k),.77,1.22) : 0;
        indices.push(osso,elo?ossos.indexOf(elo):osso,ponta?ossos.indexOf(ponta):0,0);
        pesos.push(1-peso,peso-fim,fim,0);
        return id;
      }
      for(let i=g.start;i<g.start+g.count;i+=3)
        destino.push(inserir(i),inserir(i+(espelho?2:1)),inserir(i+(espelho?1:2)));
    }
    m.removeFromParent();
  }
  const geo=new T.BufferGeometry();
  for(const [nome,dados] of Object.entries({position:pos,normal:normais,color:cores,acabamento:pbr}))
    geo.setAttribute(nome,new T.Float32BufferAttribute(dados,3));
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(pesos,4));
  geo.setAttribute('uv',new T.Float32BufferAttribute(pintura,2));
  geo.setAttribute('perfilUV',new T.Uint16BufferAttribute(lateral.map(x=>Math.round(x*65535)),3,true));
  geo.setIndex(distantes.concat(faces,detalhes));
  const tecido=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
  tecido.customProgramCacheKey=()=>ocaso?'tecido-ocaso':'tecido-cerejeira';
  tecido.map=(ocaso?atlasOcaso:atlasCerejeira)()??null;
  if(typeof document!=='undefined'){
    const nome=ocaso?'ocaso':'cerejeira';
    new T.TextureLoader().load(nome+'-material.png',mapa=>{
      tecido.normalMap=mapa;
      tecido.needsUpdate=true;
      window.dispatchEvent(new Event('resize'));
    });
  }
  tecido.envMapIntensity=.68;
  tecido.onBeforeCompile=shader=>{
    if(ocaso) shader.defines.OCASO=1;
    shader.vertexShader='attribute vec3 acabamento, perfilUV; varying vec3 vPbr, vPerfil;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vPbr=acabamento; vPerfil=perfilUV;');
    shader.fragmentShader='varying vec3 vPbr, vPerfil;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        vec4 detalhe=vec4(.5,.5,1.,.5);
        #ifdef USE_NORMALMAP
          detalhe=texture2D(normalMap,vNormalMapUv);
        #endif
        vec2 dx=dFdx(vPerfil.xy), dy=dFdy(vPerfil.xy);
        if(vPerfil.z>0.){
          vec3 lado=textureGrad(map,vPerfil.xy,dx,dy).rgb;
          diffuseColor.rgb=mix(diffuseColor.rgb,lado,vPerfil.z);
          #ifdef USE_NORMALMAP
            vec4 lateral=textureGrad(normalMap,vPerfil.xy,dx,dy);
            detalhe.ba=mix(detalhe.ba,lateral.ba,vPerfil.z);
            detalhe.rg=mix(detalhe.rg,vec2(.5),vPerfil.z);
          #endif
        }
      `)
      .replace('#include <roughnessmap_fragment>',`
        vec3 tinta=diffuseColor.rgb;
        float metal=vPbr.x;
        float aspereza=vPbr.y;
        vec3 emissao=tinta*vPbr.z;
        #ifdef OCASO
          float ouro=smoothstep(.022,.17,tinta.r-tinta.b);
          float runa=smoothstep(.28,.79,tinta.r)*ouro;
          metal=mix(metal,.65,ouro);
          aspereza=mix(aspereza,.46,ouro);
          tinta*=mix(vec3(.96,1.,1.14),vec3(1.12,1.04,.91),ouro);
          emissao=tinta*(.62*runa+vPbr.z*(.39+1.19*runa));
        #else
          float prata=smoothstep(.19,.54,tinta.g)*step(.28,metal);
          float gema=smoothstep(.09,.52,min(tinta.r,tinta.b)-tinta.g);
          metal=mix(metal,.68,prata);
          tinta*=vec3(1.03,.99,1.04);
          emissao+=gema*tinta*.31;
        #endif
        diffuseColor.rgb=tinta*detalhe.b;
        float roughnessFactor=clamp(aspereza+.48*(detalhe.a-.5),.26,.95);
      `)
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=metal;')
      .replace('#include <normal_fragment_maps>',`
        #ifdef USE_NORMALMAP
          vec2 inclinacao=(detalhe.rg-.5)*(1.03-.62*vPbr.z);
          normal=normalize(tbn*vec3(inclinacao,1.));
        #endif
      `)
      .replace('#include <opaque_fragment>',`
        float borda=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
        outgoingLight=.72*outgoingLight+diffuseColor.rgb*(.21+.32*metal)+emissao;
        outgoingLight+=vec3(.052,.061,.103)*borda*detalhe.b*(.49+metal);
        #include <opaque_fragment>
      `);
  };

  const pele=new T.SkinnedMesh(geo,tecido);
  pele.name=raiz.name+' • pele e equipamento';
  pele.frustumCulled=false;
  raiz.add(pele);
  pele.bind(new T.Skeleton(ossos));
  const detalhar=alto=>geo.setDrawRange(
    alto?distantes.length:0,
    faces.length+(alto?detalhes.length:distantes.length)
  );
  detalhar(true);
  return {pele,detalhar};
}

// Ocaso. Cada ponto da malha guarda posição em unidades da prancha,
// coordenadas da pintura em pixels e um fator de luz nas áreas sobrepostas.
const escalaOcaso=660;
const tecidoVioleta=material(0xffffff,.025,.84);
const couro=material(0xffffff,.08,.68);
const armadura=material(0xffffff,.31,.47);
const gume=material(0xffffff,.21,.36);
gume.userData.emissao=.72;
const visor=material(0xffffff,.15,.48);
visor.userData.emissao=.38;

function niveisDaMalha(p,montar){
  for(const alto of [false,true]){
    const grupo=new T.Group();
    p.add(grupo);
    montar(grupo,alto);
    grupo.traverse(o=>{
      if(!o.isMesh) return;
      o.userData.distante=!alto;
      o.userData.miniatura=alto;
    });
  }
}

function superficie(p,mat,linhas,flexao,fechar=false,mapear=uvOcaso){
  const pos=[],uv=[],tons=[],idx=[],pesos=[];
  const n=linhas[0].length;
  // Pétalas radiais têm um único centro. Um leque elimina os triângulos
  // de área zero e compartilha a normal da base de todas as pétalas.
  const leque=linhas.length===2 && linhas[0].every(p=>
    p[0]===linhas[0][0][0] && p[1]===linhas[0][0][1] && p[2]===linhas[0][0][2]);
  for(const [i,linha] of linhas.entries()){
    for(const [j,[x,y,z,u,v,tom=1]] of linha.entries()){
      if(leque && i===0 && j>0) continue;
      pos.push(x/escalaOcaso,-y/escalaOcaso,z/escalaOcaso);
      uv.push(...mapear(u,v));
      tons.push(tom);
      if(flexao) pesos.push(T.MathUtils.smoothstep(y,110,695));
      const k=i*n+j;
      if(leque && i && j) idx.push(0,j+1,j);
      else if(i&&j) idx.push(k-n-1,k-n,k,k-n-1,k,k-1);
    }
  }
  if(fechar){
    const fim=n*(linhas.length-1);
    for(let i=1;i<n-2;i++){
      idx.push(0,i+1,i,fim,fim+i,fim+i+1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('pinturaUV',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('tom',new T.Float32BufferAttribute(tons,1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // O primeiro e o último vértice de uma volta compartilham a normal.
  // As UVs continuam independentes na costura.
  if(!leque){
    const {position,normal}=geo.attributes;
    const a=V(),b=V();
    for(let i=0;i<position.count;i+=n){
      const fim=i+n-1;
      if(a.fromBufferAttribute(position,i).distanceToSquared(b.fromBufferAttribute(position,fim))>1e-12) continue;
      a.fromBufferAttribute(normal,i).add(b.fromBufferAttribute(normal,fim)).normalize();
      normal.setXYZ(i,a.x,a.y,a.z);
      normal.setXYZ(fim,a.x,a.y,a.z);
    }
  }
  const m=peca(p,geo,mat);
  if(flexao){
    geo.setAttribute('peso',new T.Float32BufferAttribute(pesos,1));
    m.userData.flexao=flexao;
  }
  return m;
}

// Faixa de transição em unidades da prancha, ao redor da articulação.
function articular(malha,osso,centro,raio){
  const pos=malha.geometry.attributes.position;
  const pesos=new Float32Array(pos.count);
  for(let i=0;i<pos.count;i++){
    const y=-pos.getY(i)*escalaOcaso;
    pesos[i]=T.MathUtils.smoothstep(y,centro-raio,centro+raio);
  }
  malha.userData.flexao=osso;
  malha.geometry.setAttribute('peso',new T.BufferAttribute(pesos,1));
}

function amostras(n,fn){
  return Array.from({length:n+1},(_,j)=>fn(j/n));
}

// Perfis fechados de mangas e grevas. Cada anel define a largura,
// a profundidade, o centro e o intervalo correspondente na vista frontal.
function volume(p,mat,perfil,n,s=1,mapear=uvOcaso){
  const linhas=perfil.map(([y,w,d,z,tx,ty,raio,x=0])=>amostras(n,t=>{
    const a=2*pi*t, u=Math.sin(a), frente=Math.cos(a);
    return [s*(x+w*u),y,z-d*frente,tx+u*raio,ty,.91+.09*frente];
  }));
  return superficie(p,mat,linhas,null,true,mapear);
}

// A lateral recebe a terceira vista do capuz, com transição gradual
// para o contorno dourado da frente e a dobra central da nuca.
function lateralCapuz(mesh,linhas,tras){
  const perfil=[];
  for(const linha of linhas){
    for(const [j,[,h,z]] of linha.entries()){
      const y=h+308;
      const peso=T.MathUtils.smoothstep(tras?1-j/(linha.length-1):j/(linha.length-1),.32,.90);
      const x=1352+.76*z;
      const altura=T.MathUtils.clamp(y,153,294);
      perfil.push(...uvOcaso(x,altura),peso);
    }
  }
  mesh.geometry.setAttribute('perfilUV',new T.Float32BufferAttribute(perfil,3));
}

function capuzOcaso(p){
  const cabeca=junta(p,0,.77,-.032);
  const rabo=junta(cabeca,0,-.11,.085);
  // A abertura da frente é recuada sob a borda. O topo inclina para a nuca.
  const aneis=[
    [129,3,5,45,0],[137,28,49,35,0],[151,46,74,21,0],
    [168,56,87,9,0],[190,65,99,1,0],[207,69,105,-2,0],
    [219,72,107,-3,25],[234,75,108,-2,44],[252,80,109,0,51],
    [273,86,111,3,60],[295,96,115,5,70],[314,99,113,7,80],
    [329,92,106,6,81],[349,78,97,-2,61],[370,55,80,-12,36],[390,19,48,-27,5]
  ];
  niveisDaMalha(cabeca,(grupo,alto)=>{
    const recorte=alto?aneis:aneis.filter((_,i)=>i%2===0||i===5||i===15);
    const n=alto?11:7;
    for(const s of [-1,1]){
      const frente=recorte.map(([y,w,d,z,b])=>amostras(n,t=>{
        const a=Math.asin(b/w), ang=a+(pi/2-a)*t;
        const x=w*Math.sin(ang);
        const aba=y>=219?Math.max(0,1-t*3):0;
        const prega=Math.sin(ang*7+y*.036)*Math.sin(ang*2);
        const altura=y===219?y-9*(1-t):y===207?y+18*(1-t)**6:y;
        const lateral=T.MathUtils.smoothstep(t,.45,1);
        return [s*x,altura-308,z-d*Math.cos(ang)-4*prega-6*aba,
          544+s*(x*(.955-.065*lateral)),altura,.99+.04*prega];
      }));
      lateralCapuz(superficie(grupo,tecidoVioleta,frente),frente,false);
      const borda=frente.slice(recorte.findIndex(l=>l[0]===207)).map(l=>{
        const [x,y,z,u,v]=l[0];
        return [l[0],[x*.971,y+1,z+6,u,v+3,.56],[x*.94,y+5,z+18,u,v+5,.26]];
      });
      superficie(grupo,couro,borda);
      const costas=recorte.map(([y,w,d,z])=>amostras(n,t=>{
        const a=t*pi/2, x=w*Math.cos(a);
        return [s*x,y-308,z+d*Math.sin(a),2177+s*x*.90,Math.min(y,330),.95];
      }));
      lateralCapuz(superficie(grupo,tecidoVioleta,costas),costas,true);
    }
  });
  const mascara=[[197,12,55],[209,43,68],[223,51,75],[241,58,78],[255,60,84],
    [271,63,87],[295,58,87],[317,45,83],[333,26,78],[339,7,67]];
  superficie(cabeca,visor,mascara.map(([y,w,d])=>amostras(14,t=>{
    const u=2*t-1;
    return [w*u,y-308,-d+32*Math.abs(u)**1.6,544+w*u*.95,y];
  })));
  volume(cabeca,tecidoVioleta,[[-106,32,48,1,543,230,12],[-66,61,64,1,544,277,48],
    [9,58,56,0,543,315,33],[66,54,53,3,543,354,34]],12);
  return {cabeca,rabo,mechas:[]};
}

function armaduraOcaso(p){
  const corpo=[[306,65,63,0],[327,109,78,0],[357,159,97,0],[394,171,107,-2],
    [441,164,118,-6],[485,147,119,-5],[529,125,102,-4],[585,114,90,0],
    [642,120,91,0],[685,125,94,0],[741,133,97,1],[795,147,99,1],[834,148,94,2]];
  niveisDaMalha(p,(grupo,alto)=>{
    const lados=alto?16:10;
    for(const costas of [false,true]){
      const tronco=corpo.map(([y,w,d,z])=>amostras(lados,t=>{
        const a=pi*(t-.5),x=w*Math.sin(a),v=Math.cos(a);
        return [x,y-813,z+(costas?1:-1)*d*v,(costas?2177:544)+x*.965,y,.81+.19*v];
      }));
      superficie(grupo,armadura,tronco);
    }
    // Gola drapeada com o V da pintura alinhado ao centro do peito.
    for(const costas of [false,true]){
      const gola=[[308,87,67,0],[320,135,84,24],[335,153,108,61],
        [359,158,116,72],[385,143,124,88],[406,116,130,86],[437,82,133,79]];
      const linhas=gola.map(([y,w,d,queda],i)=>amostras(lados,t=>{
        const u=2*t-1, v=1-Math.abs(u);
        const h=y+queda*v**1.45;
        return [u*w,h-813,(costas?1:-1)*(d*(1-.24*u*u)+Math.sin(i*2+u*4)*4),
          (costas?2177:544)+u*w,h];
      }));
      superficie(grupo,tecidoVioleta,linhas);
    }
    for(const s of [-1,1]) ombreiraOcaso(grupo,s,alto);
  });
  const frente=junta(p,0,.18,-.153);
  const aba=[[690,83,1],[727,80,10],[789,73,25],[872,60,39],
    [951,59,53],[1045,60,59],[1080,44,63],[1120,7,65]];
  superficie(frente,armadura,aba.map(([y,w,z])=>amostras(12,t=>{
    const u=2*t-1;
    return [w*u,y-694,-z-17*(1-u*u),544+u*w*.975,y];
  })));
  const costas=junta(p,0,.12,.136);
  for(const s of [-1,1]){
    const flanco=[[709,73,123],[746,68,134],[794,70,150],[825,108,157],[852,147,164]];
    superficie(p,couro,flanco.map(([y,ini,fim])=>amostras(8,t=>{
      // A borda envolve o quadril até alcançar a capa nas laterais.
      const arco=t*pi*.66;
      const x=ini+(fim-ini)*Math.sin(arco);
      return [s*x,y-813,-Math.cos(arco)*(103+16*(y-709)/143),544+s*x,y];
    })));
  }
  return [frente,costas];
}

function ombreiraOcaso(p,s,alto){
  // Seções da ponta sobre o peito até a aba exterior, atravessando o ombro.
  const fileiras=[
    [67,480,492,125,131],[80,426,466,122,148],
    [101,394,447,97,152],[128,378,439,66,155],
    [151,354,429,35,157],[166,329,420,0,156],
    [186,332,406,0,149],[208,333,389,0,132],[231,329,343,0,71]
  ];
  const divisao=alto?7:5;
  // Calota contínua sob a faixa rúnica, inclusive quando o braço se eleva.
  const casco=[[352,35,57,178],[369,57,100,178],[382,69,121,178],
    [395,62,116,174],[422,66,100,173],[451,70,93,177],
    [470,72,90,179],[482,74,86,180],[487,60,79,181],[474,48,67,181]];
  superficie(p,armadura,casco.map(([y,w,d,x])=>amostras(alto?14:9,t=>{
    const a=t*2*pi,v=Math.sin(a),u=Math.cos(a);
    const h=y-22*v*v;
    return [s*(x+u*w),h-813,v*d,1416+v*d*.78,Math.min(479,Math.max(402,h)),.83+.15*u];
  })),null,true);
  for(const tras of [false,true]){
    const centro=tras?2177:544;
    const linhas=fileiras.map(([x,topo,baixo,z0,z1])=>amostras(divisao,t=>{
      const ang=t*1.48, y=topo+(baixo-topo)*(1-Math.cos(ang))/.91;
      const z=z0+(z1-z0)*Math.sin(ang);
      return [s*x,y-813,(tras?1:-1)*z,centro+s*x,y,1.03];
    }));
    superficie(p,armadura,linhas);
    const borda=linhas.map(l=>{
      const [x,y,z,u,v]=l.at(-1);
      return [l.at(-1),[x,y+4,z*.975,u,v-1,.75],[x,y+8,z*.90,u,v-6,.42]];
    });
    superficie(p,couro,borda);
    const asa=[[145,372,439,138],[179,357,425,135],[209,359,411,115],
      [237,365,396,91],[264,361,365,23]];
    superficie(p,armadura,asa.map(([x,topo,baixo,d])=>amostras(6,t=>{
      const y=topo+(baixo-topo)*t;
      return [s*x,y-813,(tras?1:-1)*d*Math.sin(t*pi*.5),centro+s*x,y];
    })));
  }
}

function capaOcaso(p){
  const base=junta(p,0,.56,.125),meio=junta(base,0,-.48,.115);
  const ponta=junta(meio,0,-.36,.048);
  const perfil=[[339,129,15],[371,154,30],[398,172,43],[451,185,50],[503,178,53],
    [560,175,63],[629,174,70],[715,180,78],[808,195,91],[897,211,108],
    [985,224,115],[1067,237,126],[1147,249,139],[1206,260,152],[1253,263,158]];
  niveisDaMalha(base,(grupo,alto)=>{
    const aneis=alto?perfil:perfil.filter((_,i)=>i%2===0);
    const linhas=aneis.map(([y,w,z])=>amostras(alto?22:14,t=>{
      const u=t*2-1,v=Math.abs(u), h=(y-339)/914;
      const bainha=(50*v+91*Math.sin(pi*v)**.88)*h**5;
      const prega=14*Math.cos(8.3*u+1.37*h)+7*Math.sin(15*u-2*h);
      const altura=y-bainha;
      return [w*u,altura-444,z+12-54*v*v+prega,2177+u*w*.987,altura,.97+.06*Math.cos(9*u)];
    }));
    superficie(grupo,tecidoVioleta,linhas,meio).userData.bainha=ponta;
    const barra=linhas.at(-1).map(l=>{
      const [x,y,z,a,b]=l;
      return [l,[x,y+5,z-2,a,b-3,.76],[x,y+4,z-7,a,b-6,.53]];
    });
    superficie(grupo,couro,barra,meio).userData.bainha=ponta;
  });
  return [{base,meio,ponta}];
}

function pernaOcaso(p,s){
  const coxa=junta(p,.122*s),joelho=junta(coxa,0,-.45),pe=junta(joelho,0,-.45);
  niveisDaMalha(coxa,(grupo,alto)=>{
    const coxaPerfil=[[-67,41,45,0,658,877,23],[-48,74,75,1,661,882,24],[-8,79,88,2,661,902,28],
      [46,82,90,0,661,921,29],[100,85,89,1,661,940,30],[152,79,89,1,661,960,31],
      [198,76,81,0,662,988,32],[229,71,74,0,664,1014,34],[249,72,78,3,666,1032,36],
      [269,67,72,2,665,1040,40],[301,56,63,0,666,1055,37],[330,34,43,0,666,1074,28]];
    // A calça passa por baixo da joelheira, sem repetir a borda dourada.
    for(const linha of coxaPerfil) linha[5]=Math.min(linha[5],1024);
    const perfil=alto?coxaPerfil:coxaPerfil.filter((_,i)=>![2,4,7,9].includes(i));
    const calca=volume(grupo,tecidoVioleta,perfil,alto?13:9,s);
    articular(calca,joelho,297,65);
  });
  niveisDaMalha(joelho,(grupo,alto)=>{
    volume(grupo,couro,[[-47,42,57,0,1389,1080,25],[-12,61,67,2,1382,1107,45],
      [33,59,62,4,1394,1147,35],[75,55,59,7,1397,1191,25],[119,48,55,7,1398,1233,24],
      [166,42,49,6,1396,1276,24],[213,40,43,3,1394,1321,21],
      [270,39,43,0,1388,1387,25],[293,35,41,0,1389,1399,22]],alto?12:8,s);
    const canela=[[1094,42,65],[1156,55,63],[1181,50,60],[1222,44,52],
      [1295,35,47],[1336,42,48],[1356,43,46]];
    superficie(grupo,armadura,canela.map(([y,w,d])=>amostras(alto?8:5,t=>{
      const u=t*2-1;
      return [s*w*u,y-1110,-d-9+u*u*d*.63,664+(y-1094)*.024+w*u*.70,y];
    })));
    const rotula=[[1043,4],[1066,28],[1093,58],[1122,51],[1147,43],[1173,9]];
    superficie(grupo,armadura,rotula.map(([y,w])=>amostras(8,t=>{
      const u=t*2-1;
      return [s*w*u,y-1110,-87+Math.abs(u)*w*.43+Math.abs(y-1101)*.20,668+w*u*.94,y];
    })));
  });
  const bota=[[-148,11,40,1435],[-137,43,24,1420],[-103,55,15,1410],
    [-58,51,-14,1388],[-19,44,-36,1362],[16,45,-35,1363],
    [40,38,-5,1388],[48,5,20,1412]];
  superficie(pe,couro,bota.map(([z,w,y,ty])=>amostras(10,t=>{
    const a=t*2*pi, u=Math.sin(a), v=Math.max(0,(Math.cos(a)+.45)/1.45);
    const altura=57-(57-y)*v**.78;
    return [s*u*w,altura,z,680+u*w*.49,Math.min(1423,ty+11*(1-v)),.63+.37*v];
  })),null,true);
  return {coxa,joelho,pe,s};
}

function bracoOcaso(p,s){
  const superior=junta(p),inferior=junta(p),mao=junta(p);
  niveisDaMalha(superior,(grupo,alto)=>{
    const manga=volume(grupo,couro,[[-45,17,18,2,1408,453,14],[-29,42,45,2,1412,466,36],
      [-1,49,55,0,1412,480,48],[47,53,56,0,1418,507,43],[93,54,55,0,1421,534,44],
      [136,52,55,0,1425,552,41],[172,45,53,0,1421,575,38],[209,43,43,0,1416,589,35],
      [224,22,30,1,1412,593,21]],alto?11:8,s);
    articular(manga,inferior,208,56);
  });
  niveisDaMalha(inferior,(grupo,alto)=>{
    volume(grupo,couro,[[-35,16,25,0,752,583,13],[-11,43,43,0,759,609,26],
      [26,51,55,0,769,632,26],[62,47,51,0,783,666,22],[101,40,45,0,793,693,17],
      [145,37,41,0,809,724,14],[178,34,36,0,817,754,16],[211,32,32,0,827,784,21]],alto?10:8,s);
    const bracal=[[561,2,46],[595,27,58],[623,40,60],[652,37,61],[681,32,54],
      [714,29,48],[738,38,51],[748,36,47]];
    superficie(grupo,armadura,bracal.map(([y,w,d])=>amostras(alto?8:5,t=>{
      const a=(t-.5)*2.65+.48, x=Math.sin(a);
      return [s*(10+x*w*1.16),y-594,-d*Math.cos(a)-3,1414+(2*t-1)*w*.93,y];
    })));
  });
  volume(mao,couro,[[-47,13,18,0,829,759,12],[-35,34,35,0,832,772,20],
    [-3,40,41,0,827,794,24],[21,39,38,0,828,809,23],[39,29,32,0,827,823,17],
    [47,5,7,0,830,826,3]],12,s);
  for(let i=0;i<4;i++){
    const dedo=junta(mao,0,.033-i*.021,.031);
    dedo.rotation.z=pi/2;
    volume(dedo,couro,[[-23,2,2,0,817,803,1],[-17,7,8,0,811,800,6],
      [12,7,8,0,800,805,5],[21,2,3,0,799,800,2]],5);
  }
  const arma=laminaOcaso(mao,s);
  return {superior,inferior,mao,arma,s};
}

function laminaOcaso(p,s){
  const arma=junta(p);
  // Plano da lâmina segue a empunhadura, e o fio tem duas faces com bisel.
  const perfil=[
    [854,837,872,14],[877,828,875,20],[900,841,878,19],[921,854,889,15],
    [938,860,910,16],[955,854,933,21],[971,875,934,19],[994,895,949,16],
    [1017,907,965,16],[1044,938,983,12],[1066,966,1000,9],[1086,1011,1015,1]
  ];
  // Local da haste inclinado no desenho, medido a partir do centro da mão.
  function lamina(x,y,z){
    const dx=x-831,dy=y-803;
    return [s*(dx*.962-dy*.273),dx*.273+dy*.962,z];
  }
  const ponta=lamina(1013,1086,0);
  arma.userData.trajetoria={base:V(0,.084,0),ponta:V(...ponta).multiplyScalar(1/escalaOcaso)};
  // O eixo da arma é +Y. A conversão do atlas usa +Y para baixo.
  function ponto(x,y,z,tx,ty,tom=1){
    const [a,b,c]=lamina(x,y,z);
    return [a,-b,c,tx,ty,tom];
  }
  volume(arma,couro,[[-70,14,14,0,834,832,10],[-38,16,16,0,827,828,8],
    [21,15,15,0,822,770,9],[85,16,16,0,795,734,10],[114,1,1,0,773,718,1]],9);
  for(const lado of [-1,1]){
    const guarda=[[815,783,797,4],[832,789,857,17],[847,800,874,23],
      [860,823,887,17],[869,830,846,5]];
    superficie(arma,armadura,guarda.map(([y,ini,fim,d])=>amostras(6,t=>{
      const x=ini+(fim-ini)*t;
      return ponto(x,y,lado*d*Math.sin(pi*t),x,y);
    })));
    niveisDaMalha(arma,(grupo,alto)=>{
      const secoes=alto?perfil:perfil.filter((_,i)=>i%2===0||i===11);
      const face=secoes.map(([y,ini,fim,d])=>amostras(alto?4:2,t=>{
        const x=ini+(fim-ini)*t;
        return ponto(x,y,lado*d*(1-Math.abs(2*t-1)),x+(1-2*t)*1.4,y,.84+.27*t);
      }));
      superficie(grupo,gume,face);
    });
  }
  return arma;
}

// Duelista da Cerejeira. A origem vertical da prancha fica no quadril.
// Os lados da frente são espelhados porque a personagem olha para -Z.
const quadrilRosa=788;
const fioRosa=material(0xffffff,.18,.32);
fioRosa.userData.emissao=.76;
const sedaClara=material(0xffffff,.055,.68);
const peleRosa=material(0xffffff,.015,.79);
const sRosa=(p,mat,linhas,flexao=null,fechar=false)=>superficie(p,mat,linhas,flexao,fechar,uvCerejeira);
const vRosa=(p,mat,linhas,n,s=1)=>volume(p,mat,linhas,n,s,uvCerejeira);

// Metades de uma seção elíptica com projeções independentes dos dois lados.
function vestirRosa(p,mat,aneis,n,origem,uvFrente,uvCostas){
  for(const tras of [false,true]){
    const linhas=aneis.map(([y,w,d,z=0])=>amostras(n,t=>{
      const a=(t-.5)*pi,x=w*Math.sin(a),v=Math.cos(a);
      const [u,h]=(tras?uvCostas:uvFrente)(x,y,w);
      return [x,y-origem,z+(tras?d:-d)*v,u,h,.87+.13*v];
    }));
    sRosa(p,mat,linhas);
  }
}

function cabecaCerejeira(p){
  const cabeca=junta(p,0,(quadrilRosa-340)/660,-.045);
  const rabo=junta(cabeca,0,118/660,23/660);
  const rosto=[[289,37,44,7],[321,61,70,2],[348,62,74,0],[364,56,75,-2],
    [375,52,76,-3],[391,45,70,-4],[404,36,63,-6],[416,22,50,-13],[421,8,33,-25]];
  // Queixo, maçãs do rosto e nariz. A aba projeta a sombra já pintada sobre os olhos.
  const face=rosto.map(([y,w,d,z])=>amostras(16,t=>{
    const a=(t-.5)*pi,x=w*Math.sin(a);
    const nariz=13*Math.exp(-((x/10)**2)-((y-374)/12)**2);
    return [x,y-340,z-d*Math.cos(a)**.76-nariz,542-x*Math.min(.99,39/w),Math.max(353,y)];
  }));
  sRosa(cabeca,peleRosa,face);
  vRosa(cabeca,sedaClara,[[-39,54,54,12,2158,180,30],[3,61,64,14,2174,229,37],
    [39,52,50,16,2181,265,34],[65,34,34,14,2184,299,26]],14);
  vRosa(cabeca,peleRosa,[[45,37,47,-8,542,405,16],[78,35,45,-5,542,414,14],
    [122,44,49,3,542,427,10]],12);
  for(const s of [-1,1]){
    const mecha=[[0,10,12,-44,494,353,7,49],[28,10,11,-55,494,368,7,48],
      [71,8,9,-57,497,407,6,47],[110,6,7,-53,504,446,4,42],[142,1,2,-60,501,469,2,34]];
    vRosa(cabeca,sedaClara,mecha,8,s);
  }
  niveisDaMalha(cabeca,(grupo,alto)=>{
    // A projeção radial preserva os engastes da coroa vistos de cima.
    const aneis=[[259,28],[265,57],[274,83],[290,118],[311,157],
      [331,190],[343,209],[349,188],[346,84],[338,43]];
    const chapeu=aneis.map(([y,r],i)=>amostras(alto?40:24,t=>{
      const a=2*pi*t;
      const setor=Math.asin(Math.sin(2*a));
      const u=Math.sin(setor*.88);
      const ty=i>6?326:Math.max(267,y);
      return [r*Math.sin(a),y-340+1.8*Math.cos(a*6),-r*Math.cos(a)*.96,
        i>6?495+u*17:542-u*r*.96,ty,(i>6?.48:1)];
    }));
    sRosa(grupo,armadura,chapeu,null,true);
    for(let i=0;i<8;i++){
      const a=i*pi/4+.22;
      const frisos=[[249,45,3,594],[267,61,9,599],[285,96,11,608],[306,140,11,618],
        [332,187,7,629],[355,218,1,633]];
      sRosa(grupo,armadura,frisos.map(([y,r,w,tx],j)=>amostras(alto?3:2,t=>{
        const u=t*2-1,ang=a+.21*Math.sin(j*.81)+u*w/r;
        return [r*Math.sin(ang),y-348+3*u*u,-r*.96*Math.cos(ang),tx+u*w*.82,Math.min(y,349)];
      })));
    }
    const crista=[[155,1,28],[185,13,29],[218,23,31],[251,30,35],[264,23,39]];
    for(const s of [-1,1]) sRosa(grupo,armadura,crista.map(([y,w,z])=>amostras(6,t=>{
      const u=t*2-1;
      return [w*u,y-340,-z+s*12*(1-Math.abs(u)),543-u*w*.93,y];
    })));
    const galho=[[467,224,2],[487,223,10],[512,222,5],[577,223,7],[606,212,4],
      [637,208,3],[660,196,2],[680,201,1]];
    sRosa(grupo,couro,galho.map(([x,y,r])=>amostras(6,t=>{
      const h=y+r*Math.sin(2*pi*t);
      return [542-x,h-340,-7+r*Math.cos(2*pi*t),x,h];
    })),null,true);
    for(const [cx,cy,r] of [[582,206,10],[621,195,15],[647,188,7]]){
      sRosa(grupo,sedaClara,[0,1].map(k=>amostras(15,t=>{
        const ang=2*pi*t,raio=r*k*(.83+.17*Math.cos(5*ang));
        const x=cx+raio*Math.cos(ang),y=cy+raio*Math.sin(ang);
        return [542-x,y-340,-14-4*k,x,y];
      })));
    }
  });
  vRosa(cabeca,tecidoVioleta,[[-144,28,31,17,1373,206,18],[-131,39,47,17,1373,216,21],
    [-111,40,43,16,1374,236,20],[-79,33,35,13,1370,254,19]],14);
  const raizMecha=junta(rabo),ponta=junta(raizMecha,0,-.17,.34);
  niveisDaMalha(raizMecha,(grupo,alto)=>{
    // Centro, largura e normal da mecha ao longo da curva do perfil.
    const caminho=[[1361,214,31,20],[1350,181,49,37],[1316,164,65,45],[1277,163,76,45],
      [1234,181,82,48],[1199,217,81,47],[1178,263,79,48],[1170,321,75,48],
      [1178,383,65,51],[1190,441,58,47],[1192,503,49,36],[1189,556,36,26],
      [1180,615,18,13],[1165,659,1,1]];
    const linhas=caminho.map(([x,y,w,d],i)=>{
      const ant=caminho[Math.max(0,i-1)],prox=caminho[Math.min(i+1,caminho.length-1)];
      const ang=Math.atan2(prox[1]-ant[1],prox[0]-ant[0]);
      return amostras(alto?20:12,t=>{
        const a=2*pi*t,u=Math.sin(a),v=Math.cos(a),l=i/(caminho.length-1);
        const ondula=1+.072*Math.cos(7*a+i*.5);
        const px=x-Math.sin(ang)*d*v*ondula,py=y+Math.cos(ang)*d*v*ondula;
        const desvio=26*l+30*Math.sin(6*l)*l;
        const tx=2175+desvio+u*w*.77;
        const ty=126+(py-118)*.91;
        return [desvio+u*w*ondula,py-222,1361-px,tx,ty,.88+.1*v+.07*Math.cos(7*a+i*.5)];
      });
    });
    const cabelo=sRosa(grupo,sedaClara,linhas,null,true);
    articular(cabelo,ponta,218,170);
    const perfil=[];
    for(const [i,linha] of linhas.entries()){
      for(const [j,[,y,z]] of linha.entries()){
        const peso=Math.abs(Math.sin(2*pi*j/(linha.length-1)));
        const u=1361-z;
        const v=y+222;
        perfil.push(...uvCerejeira(u,Math.max(120,v)),T.MathUtils.smoothstep(peso,.27,.85)*(1-T.MathUtils.smoothstep(i,9,12)));
      }
    }
    cabelo.geometry.setAttribute('perfilUV',new T.Float32BufferAttribute(perfil,3));
  });
  // Mechas soltas saem da massa principal e terminam em alturas diferentes.
  const mechas=[{raizMecha,ponta}];
  for(const lado of [-1,1]){
    const base=junta(rabo),fim=junta(base,0,-.16,.30);
    mechas.push({raizMecha:base,ponta:fim});
    const perfil=[[167,50,12,103],[210,66,18,159],[272,71,19,192],[345,65,16,198],
      [408,59,14,175],[462,62,9,161],[514+lado*32,81,1,154]];
    const mecha=vRosa(base,sedaClara,perfil.map(([y,x,w,z])=>
      [y-222,w,w*.68,z,2177+lado*(x-14),y,w*.69,x]),6,lado);
    articular(mecha,fim,162,125);
  }
  return {cabeca,rabo,mechas};
}

function trajeCerejeira(p){
  const frente=(x,y)=>[542-x*.968,y];
  const costas=(x,y)=>[2177+x*.96,y];
  niveisDaMalha(p,(grupo,alto)=>{
    const n=alto?12:8;
    const corpo=[[410,40,49],[432,92,66],[459,135,82],[491,141,96,-5],
      [525,124,108,-11],[555,110,111,-9],[589,101,94,-5],[618,94,83],
      [659,84,76],[708,96,82],[753,120,95],[787,133,98],[824,123,82]];
    const busto=alto?corpo:corpo.filter((_,i)=>![1,4,8,9,10].includes(i));
    vestirRosa(grupo,sedaClara,busto,n,quadrilRosa,frente,costas);
    // Gola alta aberta, com a ponta sobre o peito.
    const gola=[[381,82,53,72],[395,83,61,70],[424,79,74,63],[452,70,88,49],[478,41,108,30]];
    for(const s of [-1,1]){
      sRosa(grupo,armadura,gola.map(([y,w,d,queda])=>amostras(8,t=>{
        const h=y+queda*(1-t)**1.7;
        return [s*(t*w+2),h-quadrilRosa,-d*(1-t*t*.86)-36*(1-t),542-s*(t*w*.97+2),h];
      })));
    }
    // Ombreira em concha de um lado e três placas escalonadas do outro.
    for(const s of [-1,1]){
      const escudo=[[433,22,39,132],[449,43,70,141],[473,55,85,139],
        [501,53,81,134],[520,36,63,130],[533,24,38,129]];
      for(const tras of [true,false]){
        sRosa(grupo,armadura,escudo.map(([y,w,d,x])=>amostras(alto?6:4,t=>{
          const a=pi*(t-.5),local=x+w*Math.sin(a);
          return [s*local,y-quadrilRosa,(tras?d:-d)*Math.cos(a),
            tras?2177+s*local*.95:542-s*local*.95,y];
        })));
      }
    }
    const pequena=[[86,509,515,96],[106,446,521,94],[125,422,516,88],
      [143,438,504,78],[166,446,479,62],[185,452,454,12]];
    const grande=[[39,544,553,122],[71,506,546,124],[92,461,541,121],[119,411,535,109],
      [155,413,520,96],[168,414,509,86],[176,439,503,81],[197,439,484,60],
      [200,464,482,52],[216,465,467,6]];
    for(const tras of [false,true]){
      for(const s of [-1,1]){
        const linhas=(s>0?pequena:grande).map(([x,a,b,d])=>amostras(alto?6:4,t=>{
          const ang=1.56*t,h=a+(b-a)*(1-Math.cos(ang));
          const z=d*(.14+.89*Math.sin(ang));
          return [s*x,h-quadrilRosa,(tras?1:-1)*z,(tras?2177:542)+(tras?s:-s)*x,h];
        }));
        sRosa(grupo,armadura,linhas);
        const borda=linhas.map(l=>{
          const [x,y,z,u,v]=l.at(-1);
          return [l.at(-1),[x,y+5,z*.94,u,v-4,.65],[x,y+7,z*.78,u,v-7,.44]];
        });
        sRosa(grupo,couro,borda);
      }
    }
    const faixa=[[615,103,89],[625,103,94],[638,93,88],[662,90,85],[686,94,89],
      [709,103,93],[737,120,103],[753,123,107],[761,113,100]];
    vestirRosa(grupo,sedaClara,faixa,n,quadrilRosa,frente,costas);
    vestirRosa(grupo,tecidoVioleta,[[651,89,86],[662,103,96],[676,107,104],[691,103,98],[699,95,91]],
      n,quadrilRosa,frente,costas);
    const no=[[650,20],[665,52],[686,65],[706,58],[720,42],[726,6]];
    sRosa(grupo,sedaClara,no.map(([y,w])=>amostras(12,t=>{
      const u=2*t-1;
      return [-26+w*u,y-quadrilRosa,-135+42*u*u+Math.abs(688-y)*.34,568-w*u,y];
    })));
  });
  // As abas acompanham o quadril e têm flexão independente nas pontas.
  const abas=[];
  for(const s of [-1,1]){
    const frente=s<0,topo=frente?722:732;
    const a=junta(p,0,(quadrilRosa-topo)/660,frente?-.141:.142);
    const ponta=junta(a,0,-.33,0);
    a.userData.ponta=ponta;
    const pano=frente?[[727,448,632],[775,450,602],[836,460,594],[884,472,596],
      [946,477,592],[1035,481,592],[1114,488,590],[1184,497,555],[1231,500,530],[1286,502,504]]:
      [[738,2102,2247],[789,2104,2247],[901,2107,2243],[998,2113,2238],
        [1048,2115,2234],[1097,2170,2231],[1164,2190,2244],[1226,2205,2230],[1280,2217,2219]];
    const linhas=pano.map(([y,x0,x1])=>amostras(8,t=>{
      const x=x0+(x1-x0)*t;
      const z=12+Math.min(1,(y-topo)/250)*45-22*(2*t-1)**2;
      return [(x-(frente?542:2177))*s,y-topo,s*z,x,y];
    }));
    sRosa(a,armadura,linhas,ponta);
    if(frente){
      for(const [cx,fim] of [[519,857],[574,959]]){
        const fio=[[704,13],[753,15],[fim-46,14],[fim-34,21],[fim-11,22],[fim,10]];
        const cordao=fio.map(([y,w])=>amostras(6,t=>{
          const ang=2*pi*t,x=cx+(cx===519?12:-10)*Math.cos((y-704)*.017)+Math.sin(ang)*w;
          return [542-x,y-topo,-29-(y-topo)*.19-16*Math.cos(ang),x,y];
        }));
        sRosa(a,sedaClara,cordao,ponta,true);
      }
    }else{
      for(const lado of [-1,1]){
        const saia=[[735,65,110],[779,70,124],[866,68,142],[940,62,154],[995,62,163],
          [1030,84,170],[1072,126,179],[1125,188,193]];
        sRosa(a,tecidoVioleta,saia.map(([y,ini,fim])=>amostras(4,t=>{
          const x=ini+(fim-ini)*t;
          return [lado*x,y-topo,15+(y-topo)*.09-78*(x/fim)**3,2177+lado*x,y];
        })),ponta);
      }
    }
    abas.push(a);
  }
  return abas;
}

function pernaCerejeira(p,s){
  const coxa=junta(p,.118*s),joelho=junta(coxa,0,-.45),pe=junta(joelho,0,-.45);
  const pele=s<0;
  niveisDaMalha(coxa,(grupo,alto)=>{
    const perfil=[[-52,43,52,0,636,776,24],[-25,63,68,0,636,785,26],[10,72,76,0,636,805,29],
      [54,73,80,0,641,840,33],[104,69,77,2,644,886,35],[163,62,70,1,645,938,37],
      [218,53,59,0,643,1001,35],[253,46,53,0,648,1039,29],
      [278,46,52,-2,651,1062,26],[297,47,54,-3,654,1082,27],
      [320,45,51,1,658,1108,27],[346,44,52,4,661,1133,28]];
    if(!pele) for(const linha of perfil){
      linha[4]=432-(linha[0]+30)*.06;
      linha[6]*=.56;
    }
    const greva=[[366,47,55,5,664,1157,32],[377,49,55,6,665,1166,34],
      [406,45,52,8,667,1194,33],[455,39,45,6,674,1238,29],[509,31,38,1,682,1280,21],
      [562,31,35,0,693,1322,21],[593,33,36,0,698,1352,23]];
    for(const linha of greva){
      if(!pele) linha[4]=1082-linha[4];
      linha[6]*=.87;
    }
    perfil.push(...greva);
    // A dobra fecha primeiro atrás da perna. A frente mantém o volume da patela.
    const linhas=alto?perfil:perfil.filter((_,i)=>![1,4,6,8,10,12,15].includes(i));
    const malha=vRosa(grupo,pele?peleRosa:tecidoVioleta,linhas,alto?12:8,s);
    const pos=malha.geometry.attributes.position;
    const pesos=[];
    for(let i=0;i<pos.count;i++){
      const y=-pos.getY(i)*660;
      const largura=49+pos.getZ(i)*250;
      pesos.push(T.MathUtils.smoothstep(y,297-largura,297+largura));
    }
    malha.userData.flexao=joelho;
    malha.geometry.setAttribute('peso',new T.Float32BufferAttribute(pesos,1));
  });
  const bota=[[-144,8,40,1401],[-133,39,25,1393],[-92,45,13,1379],
    [-45,40,-5,1369],[-10,37,-31,1344],[25,36,-22,1348],[46,29,16,1362],[52,4,36,1372]];
  sRosa(pe,couro,bota.map(([z,w,y,ty])=>amostras(10,t=>{
    const a=t*2*pi,u=Math.sin(a),v=Math.max(0,(Math.cos(a)+.42)/1.42);
    return [s*u*w,57-(57-y)*v,z,704-(z+25)*.11+u*w*.59,ty+9*(1-v),.62+.38*v];
  })),null,true);
  return {coxa,joelho,pe,s};
}

function bracoCerejeira(p,s){
  const superior=junta(p),inferior=junta(p),mao=junta(p);
  niveisDaMalha(superior,(grupo,alto)=>{
    const manga=vRosa(grupo,tecidoVioleta,[[-45,24,28,0,1353,482,17],[-24,43,47,0,1351,495,31],
      [15,49,51,0,1354,516,36],[55,46,51,0,1355,540,38],[97,43,46,0,1354,570,37],
      [145,39,43,0,1354,588,35],[185,36,40,0,1351,601,31],[219,33,33,0,1356,603,24]],
      alto?10:7,s);
    articular(manga,inferior,208,56);
    const placas=[[508,5],[535,40],[563,43],[592,43],[616,38],[628,33]];
    sRosa(grupo,armadura,placas.map(([y,w])=>amostras(alto?8:5,t=>{
      const a=(t-.5)*2.96+.81;
      return [s*(6+w*Math.sin(a)*1.18),y-473+13*Math.abs(2*t-1),-52*Math.cos(a),
        1355+w*(2*t-1)*.92,y];
    })));
  });
  niveisDaMalha(inferior,(grupo,alto)=>{
    vRosa(grupo,tecidoVioleta,[[-33,30,31,0,389,611,11],[0,36,40,0,387,638,11],
      [34,42,47,0,379,667,11],[71,39,44,0,375,692,12],[122,33,36,0,360,733,9],
      [173,28,32,0,344,775,8],[211,27,26,0,333,802,7]],alto?10:7,s);
    const bracal=[[610,2,51],[642,29,52],[682,41,54],[730,36,51],[780,30,37],
      [815,37,42],[829,43,40],[848,34,36],[863,7,40]];
    sRosa(grupo,armadura,bracal.map(([y,w,d])=>amostras(alto?8:5,t=>{
      const a=(t-.5)*2.86+.68;
      return [s*(7+w*Math.sin(a)*1.20),y-659,-d*Math.cos(a)-5,
        1347+(y-610)*.105+w*(2*t-1)*.73,Math.max(640,y)];
    })));
  });
  vRosa(mao,peleRosa,[[-33,15,19,0,1389,864,8],[-22,30,26,0,1391,872,17],
    [1,31,32,0,1390,885,21],[21,28,29,0,1388,895,19],[29,10,10,0,1390,898,8]],10,s);
  const arma=laminaCerejeira(mao,s);
  return {superior,inferior,mao,arma,s};
}

// As coordenadas da arma vêm da adaga à esquerda na vista frontal.
// O fio, o ramo e as flores seguem a mesma empunhadura durante o combo.
function laminaCerejeira(mao,s){
  const arma=junta(mao);
  const local=(x,y,z)=>[s*(321-x),y-871,z];
  const ponta=local(295,171,0);
  arma.userData.trajetoria={base:V(s*.105,.165,0),ponta:V(ponta[0],-ponta[1],0).divideScalar(660)};
  const cortes=[[784,235,253],[735,234,265],[700,233,269],[642,229,261],
    [632,229,280],[578,226,260],[554,225,274],[492,224,252],[474,224,268],
    [410,226,252],[398,226,268],[356,229,262],[309,235,263],[263,245,269],
    [220,262,280],[189,280,288],[171,295,296]];
  niveisDaMalha(arma,(grupo,alto)=>{
    const forma=alto?cortes:cortes.filter((_,i)=>![1,11,13,15].includes(i));
    for(const lado of [-1,1]){
      sRosa(grupo,fioRosa,forma.map(([y,ini,fim])=>amostras(alto?4:2,t=>{
        const x=ini+(fim-ini)*t;
        return [...local(x,y,lado*Math.min(11,(fim-ini)*.36)*Math.sin(pi*t)),
          x+1.3*(1-2*t),y,1.04-.15*t];
      })));
      const guarda=[[695,233,248],[729,234,264],[758,233,277],[785,232,274],[798,238,253]];
      sRosa(grupo,armadura,guarda.map(([y,ini,fim])=>amostras(4,t=>{
        const x=ini+(fim-ini)*t;
        return [...local(x,y,lado*14*Math.sin(pi*t)),x,y];
      })));
    }
    const ramo=[[1083,263,3],[1052,278,15],[1001,291,19],[945,295,21],[887,286,23],
      [838,260,20],[798,237,16],[761,216,13],[721,199,10],[678,199,3]];
    function madeira(linhas){
      sRosa(grupo,couro,linhas.map(([y,cx,r])=>amostras(alto?6:4,t=>{
        const x=cx+r*Math.sin(t*2*pi);
        return [...local(x,y,r*Math.cos(t*2*pi)),x,y];
      })),null,true);
    }
    madeira(ramo);
    madeira([[858,274,11],[838,242,15],[821,211,13],[821,176,9],[827,137,2]]);
    madeira([[810,223,9],[776,196,10],[739,175,8],[701,147,1]]);
    madeira([[661,236,7],[630,212,10],[595,200,8],[534,199,1]]);
    // Flores em relevo, projetadas nas duas faces do ramo.
    const flores=[[183,811,30],[210,800,20],[185,748,17],[228,852,20],[266,820,25],[261,785,20]];
    for(const [i,[x,y,r]] of flores.entries()){
      if(!alto && i%2) continue;
      const petalas=[0,1].map(k=>amostras(alto?20:10,t=>{
        const a=2*pi*t,raio=r*k*(.83+.17*Math.cos(5*a));
        const u=Math.sin(a)*raio,v=Math.cos(a)*raio;
        return [...local(x+u,y+v,-20-5*k),183+u*.83,811+v*.83,.87];
      }));
      sRosa(grupo,sedaClara,petalas);
    }
  });
  sRosa(arma,couro,[-46,-29,0,30,54].map(x=>amostras(8,t=>{
    const a=2*pi*t;
    return [s*x,13*Math.sin(a),14*Math.cos(a),1335+x*.26,869+10*Math.sin(a)];
  })),null,true);
  const pingente=[[889,350,4],[922,349,7],[935,347,14],[955,345,16],[1008,340,21],
    [1066,337,24],[1102,335,19],[1121,330,3]];
  sRosa(arma,sedaClara,pingente.map(([y,cx,w])=>amostras(6,t=>{
    const x=cx+w*Math.sin(t*2*pi);
    return [...local(x,y,w*Math.cos(t*2*pi)),cx+.86*(x-cx),y];
  })),null,true);
  return arma;
}
