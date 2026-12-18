import * as T from './three.module.js';
import {eixoTrilha,larguraTrilha} from './movimento.js';

// Formas de estudo. Uma unidade do Three.js representa um metro.
const materiais = new Map();
const cubo = new T.BoxGeometry();
const esfera = new T.DodecahedronGeometry(1);
const eixo = new T.Vector3(0,1,0);
export function grupo(pai,x=0,y=0,z=0,giro=0){
  const g = new T.Group();
  g.position.set(x,y,z);
  g.rotation.y = giro;
  pai.add(g);
  return g;
}
function peca(pai,geo,cor,x,y,z){
  if (!materiais.has(cor)) materiais.set(cor, new T.MeshStandardMaterial({color:cor,flatShading:true}));
  const m = new T.Mesh(geo, materiais.get(cor));
  m.position.set(x,y,z);
  m.castShadow = m.receiveShadow = true;
  pai.add(m);
  return m;
}
export function bloco(p,c,x,y,z,w,h,d){
  const m = peca(p,cubo,c,x,y,z);
  m.scale.set(w,h,d);
  return m;
}
function volume(p,c,x,y,z,w,h,d){
  const m = peca(p,esfera,c,x,y,z);
  m.scale.set(w,h,d);
  return m;
}
function haste(p,c,a,b,r1,r2=r1){
  const v = new T.Vector3(...b).sub(new T.Vector3(...a));
  const centro = new T.Vector3(...a).addScaledVector(v,.5);
  const m = peca(p,new T.CylinderGeometry(r2,r1,v.length(),8),c,...centro);
  m.quaternion.setFromUnitVectors(eixo,v.normalize());
  return m;
}
export function arco(p,c,x,y,z,r,t,angulo=Math.PI,inicio=0){
  const m = peca(p,new T.TorusGeometry(r,t,6,32,angulo),c,x,y,z);
  m.rotation.z=inicio;
  return m;
}
const base=0x363e4d, bronze=0xac8051;
export function viajante(p){
  const g=grupo(p,-.43,0,6.18,-.26);
  const metal=0x667386, couro=0x272137;
  for(const s of [-1,1]){
    const x=s*.18;
    haste(g,couro,[x,.1,s*.12],[x*.69,.94,0],.088,.139);
    bloco(g,couro,x,.085,s*.12-.055,.2,.17,.32);
    haste(g,metal,[x,.16,s*.12],[x*.9,.54,s*.06],.1,.12);
    volume(g,metal,s*.295,1.38,0,.204,.17,.22);
    haste(g,metal,[s*.3,1.38,0],[s*.42,.89,-.08],.12,.078);
    volume(g,couro,s*.42,.88,-.08,.09,.12,.09);
  }
  haste(g,metal,[0,.83,0],[0,1.44,0],.22,.324).scale.z=.7;
  haste(g,bronze,[0,.91,0],[0,1.01,0],.25).scale.z=.8;
  volume(g,metal,0,1.665,0,.166,.214,.18);
  volume(g,0x952e23,0,1.46,.12,.33,.104,.181);
  const capa=haste(g,0x952e23,[-.23,.22,.49],[0,1.45,.19],.412,.28);
  capa.scale.z=.2;
  haste(g,0xa2adb7,[.41,.9,-.08],[1.07,.2,-.49],.06,.009);
  return g;
}
export function fera(p,x,z,giro){
  const g=grupo(p,x,0,z,giro);
  const pele=0x242835;
  volume(g,pele,0,.95,0,.38,.4,.86);
  volume(g,base,0,1,-.46,.45,.52,.48);
  volume(g,pele,0,.9,-.99,.293,.277,.44);
  for(const s of [-1,1]){
    for(const f of [-1,1]){
      const joelho=[s*.34,.46,f*.67+.15];
      haste(g,pele,[s*.23,.96,f*.51],joelho,.175,.09);
      haste(g,pele,joelho,[s*.4,.08,f*.69-.05],.093,.06);
    }
    haste(g,pele,[s*.19,1.07,-.9],[s*.27,1.39,-.65],.11,.01);
    volume(g,0xed7525,s*.156,.954,-1.27,.05,.04,.056).material.emissive.setRGB(3,.6,.05);
  }
  haste(g,pele,[0,1,.49],[0,.72,1.55],.11,.02);
}



// Etapa 2. Uma semente fixa mantém as mesmas pedras ao atualizar a página.
const volta=Math.PI*2, escuro=0x242932, pedra=0x535867, friso=0x878686;
let semente;
function sorte(){
  semente=(Math.imul(1664525,semente)+1013904223)>>>0;
  return semente/4294967296;
}
function tom(cor,intensidade=1){
  return new T.Color(cor).multiplyScalar(intensidade*(.78+.42*sorte())).getHex();
}

// Prisma de base irregular com bisel no topo. Contorno em ordem horária em XZ.
function laje(p,cor,pontos,y,h,bisel=.025,fundo=true){
  const n=pontos.length, pos=[], indice=[];
  const cx=pontos.reduce((s,q)=>s+q[0],0)/n;
  const cz=pontos.reduce((s,q)=>s+q[1],0)/n;
  const dx=Math.max(...pontos.map(q=>Math.abs(q[0]-cx)));
  const dz=Math.max(...pontos.map(q=>Math.abs(q[1]-cz)));
  for(const [nivel,recuo] of [[y-h,0],[y-bisel,0],[y,bisel]]){
    for(const [x,z] of pontos) pos.push(x-(x-cx)*recuo/dx,nivel,z-(z-cz)*recuo/dz);
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    for(const k of [0,n]) indice.push(k+i,k+j,k+i+n,k+j,k+j+n,k+i+n);
    if(i>0 && i<n-1){
      indice.push(2*n,2*n+i,2*n+j);
      if(fundo) indice.push(0,j,i);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setIndex(indice);
  return peca(p,geo,cor,0,0,0);
}
function cantaria(p,cor,x,y,z,w,h,d,b=.026,fundo=true){
  const a=w/2, f=d/2;
  const [u,v,r,s]=Array.from({length:4},()=>Math.min(a,f)*(.04+.21*sorte()));
  return laje(p,cor,[[x-a,z-f+u],[x-a,z+f-v],[x-a+v,z+f],[x+a-r,z+f],
    [x+a,z+f-r],[x+a,z-f+s],[x+a-s,z-f],[x-a+u,z-f]],y,h,b,fundo);
}

function pavimento(p){
  bloco(p,0x191e26,0,-.33,0,25,.48,25);
  let z=-12.5;
  while(z<12.49){
    let d=.59+sorte()*.48;
    if(z+d>11.99) d=12.5-z;
    let x=-12.5;
    while(x<12.49){
      let w=.69+1.03*sorte();
      if(x+w>12.02) w=12.5-x;
      const a=x+w/2, b=z+d/2;
      const l=Math.hypot(a,b);
      const fora=a+b < -8.58 || b < .39*a-8.65 || b > .62*a+10.8;
      const intensidade=fora ? .06:T.MathUtils.clamp(1.16-.067*l,.38,1)*(.79+sorte()*.42);
      const cor=tom(sorte()<.32?0x565255:0x474f59,intensidade);
      const piso=cantaria(p,cor,a,-.016*sorte(),b,w-.019,.128,d-.019,.013+.021*sorte(),false);
      piso.userData.laje=[a,b,w,d];
      x+=w;
    }
    z+=d;
  }
}

// Aduelas radiais usadas no piso e no aro partido do altar.
function setor(p,cor,ri,re,a,b,y,h,bisel=.009){
  const ponto=(r,t)=>[Math.cos(t)*r,Math.sin(t)*r];
  return laje(p,cor,[ponto(ri,a),ponto(ri,b),ponto(re,b),ponto(re,a)],y,h,bisel);
}
function circulo(p,cor,r,y,t){
  const m=peca(p,new T.TorusGeometry(r,t,6,96),cor,0,y,0);
  m.rotation.x=-Math.PI/2;
}
function mosaico(p){
  peca(p,new T.CylinderGeometry(3.58,3.58,.091,96),0x262934,0,-.0345,0);
  for(const [ri,re,n,cor] of [[.02,.98,16,0x252e3c],[1,1.6,32,0x424954],[1.6,2.38,40,0x414550],
    [2.38,2.54,56,0x75604a],[2.54,3.08,48,0x343c49],[3.08,3.25,64,0x7d6449],[3.25,3.58,64,0x515563]]){
    for(let j=0;j<n;j++){
      const a=volta*j/n;
      setor(p,tom(cor),ri+.008,re-.008,a+.003,a+volta/n-.003,.025+sorte()*.005,.042);
    }
  }
  for(const r of [1,1.11,2.37,2.54,3.08,3.25]) circulo(p,bronze,r,.034,.018);
  for(let i=0;i<32;i++){
    const g=grupo(p,0,0,0,i*volta/32);
    const ponta=i%2?1.62:i%4?2.05:2.31;
    laje(g,tom(bronze),[[0,1.08],[-.08,1.24],[0,ponta],[.08,1.24]],.043,.02,.005);
    if(i%2===0){
      const medalha=grupo(g,0,.034,2.81);
      circulo(medalha,bronze,.18,0,.014);
      for(let j=0;j<16;j++){
        const a=volta*j/16;
        if(i%8!==0 || j<8) setor(medalha,bronze,.008,.14,a,a+volta/16,.012,.012,0);
      }
    }else bloco(g,bronze,0,.043,2.81,.1,.015,.1).rotation.y=.785;
  }
  // Lua crescente feita com faixas de bronze.
  for(let i=0;i<32;i++){
    const a=-1.56+i*3.12/32,b=a+3.12/32;
    const q=(t,k)=>[k*Math.cos(t)*.82,.82*Math.sin(t)];
    laje(p,bronze,[q(a,.38),q(b,.38),q(b,1),q(a,1)],.045,.024,0);
  }
  const estrela=grupo(p,-.37,.042,0);
  for(let i=0;i<4;i++){
    const g=grupo(estrela,0,0,0,i*volta/4);
    laje(g,friso,[[-.07,0],[0,.26],[.07,0]],.008,.01,0);
  }
}

function coluna(p,x,z,h,inteira=true){
  const g=grupo(p,x,0,z);
  cantaria(g,escuro,0,.19,0,1.18,.24,1.18);
  cantaria(g,pedra,0,.32,0,1.06,.14,1.06);
  for(let i=0;i<3;i++) cantaria(g,tom(pedra),0,.51+i*.19,0,.89,.194,.89);
  cantaria(g,friso,0,.97,0,1,.09,1);
  const n=Math.ceil((h-1)/.48);
  for(let i=0;i<n;i++){
    const t=(h-1)/n, y=1+i*t;
    haste(g,tom(pedra),[0,y,0],[0,y+t-.009,0],.36,.354);
    for(let j=0;j<8;j++){
      const a=j*volta/8;
      const x=.32*Math.sin(a),z=.32*Math.cos(a);
      haste(g,tom(pedra,1.17),[x,y, z],[x,y+t-.014,z],.081);
    }
  }
  if(!inteira){
    for(let j=0;j<6;j++) volume(g,tom(pedra),sorte()*.5-.25,h,sorte()*.5-.25,.18,.07+sorte()*.24,.2);
    return;
  }
  for(const [y,r,s] of [[.96,.5,.41],[1.06,.42,.38],[h-.24,.4,.45],[h-.15,.45,.56]]){
    haste(g,friso,[0,y,0],[0,y+.084,0],r,s);
  }
  cantaria(g,pedra,0,h+.06,0,1.05,.13,1.05);
  for(let i=0;i<4;i++){
    const f=grupo(g,0,0,0,i*volta/4);
    bloco(f,bronze,0,.63,.456,.17,.17,.032).rotation.z=.785;
  }
}

// Cada lado do arco ogival nasce de um centro diferente.
function ogiva(p,x,y,z,raio,quebrado=false){
  const g=grupo(p,x,y,z);
  const r=raio*1.55, limite=Math.acos(.55/1.55);
  for(const lado of [-1,1]){
    const v=grupo(g,-lado*raio*.55,0,0);
    v.rotation.x=-Math.PI/2;
    v.scale.x=lado;
    const fim=quebrado?(lado<0?2:4):9;
    for(let i=0;i<fim;i++){
      const a=i*limite/9, b=a+limite/9-.005;
      setor(v,tom(pedra),r-.21,r+.21,a,b,.29,.58,.018);
      setor(v,tom(friso),r-.24,r-.15,a,b,-.28,.064,.009);
      setor(v,tom(pedra),r+.085,r+.16,a,b,-.28,.065,.009);
    }
  }
  if(!quebrado) pedraChave(g,r*Math.sin(limite));
}
function pedraChave(g,y){
  bloco(g,pedra,0,y,0,.32,.59,.76).rotation.z=.785;
  bloco(g,bronze,0,y,.39,.15,.15,.048).rotation.z=.785;
}
function balaustrada(g,x){
  for(let i=0;i<4;i++){
    const a=x-1.275+.85*i;
    cantaria(g,tom(escuro),a,.24,0,.845,.28,.47);
    for(let j=0;j<4;j++){
      const t=j*volta/4;
      arco(g,pedra,a+.158*Math.cos(t),.62+.158*Math.sin(t),0,.145,.058,volta);
    }
    cantaria(g,tom(pedra),a,1,0,.846,.129,.48);
  }
}
function galeria(p,x,z,giro,n,quebras){
  const g=grupo(p,x,0,z,giro);
  for(let i=0;i<=n;i++){
    const a=i*3.4;
    const dano=quebras.includes(i)&&quebras.includes(i-1);
    coluna(g,a,0,dano?1.32:2.15,!dano);
    if(z===3.4 && giro>0 && (i===1||i===4)) pendao(g,a,2.16,.56);
    if(i===n) break;
    if(!quebras.includes(i)) rendilhado(g,a+1.7);
    balaustrada(g,a+1.7);
    if(!dano&&(!quebras.includes(i)||!quebras.includes(i+1))) ogiva(g,a+1.7,2.2,0,1.7,quebras.includes(i));

  }
}
function altar(p){
  const g=grupo(p,3.3,0,-6.26,.09);
  for(let i=0;i<4;i++){
    const w=5.7-i*.49,d=4.1-i*.68;
    for(let j=0;j<6;j++){
      const x=(j-2.5)*w/6;
      cantaria(g,tom(pedra),x,.162*(i+1),0,w/6-.012,.178,d,.017);
      bloco(g,escuro,x,.162*i+.065,d/2+.004,w/6-.022,.032,.014);
    }
  }
  for(const [w,y,h,d,cor] of [[2.66,.79,.15,1.26,pedra],[2.45,.86,.07,1.09,bronze],
    [2.28,1.46,.6,.95,escuro],[2.53,1.55,.11,1.1,bronze],[2.75,1.72,.18,1.25,friso]]){
    cantaria(g,cor,0,y,0,w,h,d,.018);
  }
  for(let i=-2;i<=2;i++){
    const x=i*.426;
    arco(g,pedra,x,1.21,.49,.18,.039);
    for(const j of [-1,1]) haste(g,pedra,[x+j*.18,.85,.49],[x+j*.18,1.22,.49],.043);
    bloco(g,bronze,x,1.16,.482,.11,.11,.03).rotation.z=Math.PI/4;
  }
  const aro=grupo(g,0,3.13,0);
  aro.rotation.x=Math.PI/2;
  for(let i=0;i<36;i++){
    if(i%12===0) continue;
    const a=i*volta/36+.49,b=a+volta/36-.009;
    setor(aro,tom(friso),1.01,1.29,a,b,.15,.3,.016);
    setor(aro,bronze,1.08,1.12,a,b,-.145,.019,.004);
    if(i%3===2) setor(aro,bronze,.97,1.33,a,a+.045,.16,.335,.006);
  }
  const fio=haste(g,0x35ffff,[0,1.73,0],[0,4.2,0],.018,.007);
  fio.material.emissive.setRGB(.05,2.1,3);
  peca(g,new T.OctahedronGeometry(.15),0x35ffff,0,2.1,0).scale.y=1.8;
  const luz=new T.PointLight(0x26efff,5,4);
  luz.name='altar';
  luz.position.set(0,2.22,.18);
  g.add(luz);
  for(const lado of [-1,1]){
    for(let i=0;i<6;i++){
      const x=lado*(1.42+sorte()*.37),z=sorte()*1.1-.36,h=.76+sorte()*.32;
      haste(g,0xe1c697,[x,.64,z],[x,h,z],.048);
      volume(g,0xffa520,x,h+.048,z,.031,.07,.031).material.emissive.setRGB(5,1.8,.16);
    }
  }
}

function braseiro(p,x,z){
  const g=grupo(p,x,0,z);
  for(const [y,w,h,c] of [[.18,.94,.21,escuro],[.27,.83,.1,pedra],[.92,.64,.66,base],
    [1,.71,.09,bronze],[1.13,.86,.14,pedra]]) cantaria(g,c,0,y,0,w,h,w,.018);
  for(let i=0;i<4;i++){
    const f=grupo(g,0,0,0,i*volta/4);
    bloco(f,bronze,0,.6,.328,.19,.19,.035).rotation.z=Math.PI/4;
    for(const lado of [-1,1]) haste(f,pedra,[lado*.27,.28,.3],[lado*.27,.92,.3],.049);
  }
  haste(g,0x473534,[0,1.13,0],[0,1.27,0],.29,.19);
  haste(g,0x694131,[0,1.27,0],[0,1.51,0],.19,.39);
  circulo(g,bronze,.403,1.54,.038);
  for(let j=0;j<12;j++){
    const v=grupo(g,0,0,0,j*volta/12);
    haste(v,escuro,[0,1.26,.21],[0,1.73,.47],.044,.014);
    const h=sorte()*.43;
    const fogo=peca(v,new T.OctahedronGeometry(.123),0xff9817,0,1.57+h/2,.19*sorte());
    fogo.scale.y=1.4+h*4;
    fogo.rotation.z=sorte()*.53;
    fogo.material.emissive.setRGB(5,1.4,.12);
    fogo.name='chama';
  }
  const luz=new T.PointLight(0xff8538,25,6);
  luz.name='braseiro';
  luz.position.set(0,1.88,0);
  g.add(luz);
}

function entulho(g,x,z,r){
  for(let i=0;i<48;i++){
    const a=sorte()*volta, d=sorte()**.65;
    const w=(.048+.37*sorte()**2)*(1.14-d*.83);
    const pedregulho=volume(g,tom(sorte()<.66?pedra:base),x+r*d*Math.sin(a),w*.25,z+r*d*Math.cos(a),w*1.4,w*.79,w);
    pedregulho.rotation.set(sorte(),sorte()*volta,sorte());
  }
}

// Junta posições e cores das geometrias imóveis. Luzes e peças
// emissivas ficam separadas para conservar o brilho próprio.
function agrupar(g,patio=false){
  g.updateMatrixWorld(true);
  const pontos=[],cores=[],indices=[],partes=[],lajes=[];
  const v=new T.Vector3();
  g.traverse(m=>{
    if(!m.isMesh || m.material.emissive.getHex()!==0) return;
    let geo=m.geometry;
    // O contorno dos anéis pequenos ocupa poucos pixels na câmera da arena.
    if(patio && geo.type==='TorusGeometry'){
      const {radius,tube,arc,tubularSegments}=geo.parameters;
      const lados=Math.min(tubularSegments,Math.max(10,Math.ceil(arc*Math.sqrt(radius)*7)));
      geo=new T.TorusGeometry(radius,tube,tube<.06?5:6,lados,arc);
    }
    const atributo=geo.attributes.position;
    const inicio=pontos.length/3, cor=m.material.color;
    const dimensoes=m.userData.laje??[0,0,0,0];
    for(let i=0;i<atributo.count;i++){
      v.fromBufferAttribute(atributo,i).applyMatrix4(m.matrixWorld);
      pontos.push(v.x,v.y,v.z);
      cores.push(cor.r,cor.g,cor.b);
      lajes.push(...dimensoes);
    }
    const inverso=m.matrixWorld.determinant()<0;
    const indice=i=>inicio+(geo.index?geo.index.getX(i):i);
    for(let i=0;i<(geo.index?.count??atributo.count);i+=3){
      indices.push(indice(i),indice(i+(inverso?2:1)),indice(i+(inverso?1:2)));
    }
    partes.push(m);
  });
  for(const m of partes) m.removeFromParent();
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pontos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(cores,3));
  geo.setAttribute('laje',new T.Float32BufferAttribute(lajes,4));
  geo.setIndex(indices);
  const modelo=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));
  modelo.receiveShadow=modelo.castShadow=true;
  g.add(modelo);
  return modelo;
}
export function construirRuinas(cena){
  semente=1247;
  const g=grupo(cena);
  pavimento(g);
  mosaico(g);
  galeria(g,-12,3.4,.79,5,[1,2,4]);
  galeria(g,0,-8.67,-.37,4,[0,3]);

  galeria(g,-12,3.4,-.55,3,[0,1]);
  altar(g);
  braseiro(g,-6.56,2.5);
  braseiro(g,8.08,1.71);
  for(const [x,z,h] of [[-1.36,10.7,1.95],[.9,10.96,1.27],[10.4,1.38,1.75],[10.14,-1.75,2.66]]){
    coluna(g,x,z,h,false);
    entulho(g,x,z,1.68);
  }
  for(const [x,z,r] of [[-6.6,-1,1.32],[-8,1.3,1.6],[-5.8,6.3,1.8],[-2.1,9.9,1.6],
    [-4.3,8.6,1.9],[-.65,-6.8,1.7],[6.7,-4.15,1.21],[9.2,2,1.52],[8,5.5,1.25],
    [-1.5,-5.8,.84],[3.9,7.2,.8]]) entulho(g,x,z,r);
  return agrupar(g,true);
}

// Bandeiras com o mesmo emblema do mosaico, recortadas na própria malha.
function pendao(p,x,y,z){
  const g=grupo(p,x,y,z);
  haste(g,bronze,[-.65,0,0],[.65,0,0],.043);
  for(const lado of [-1,1]) volume(g,bronze,lado*.65,0,0,.075,.075,.075);
  for(let j=0;j<19;j++){
    const a=(j-9)*.054;
    const h=1.69-.41*Math.abs(a)+.19*sorte()-(j%5===0 ? .17:0);
    const c=(j===1||j===17)?0x93603a:0x721f23;
    bloco(g,tom(c),a,-h/2,.024*Math.cos(j*1.54),.056,h,.038);
  }
  arco(g,bronze,0,-.69,.06,.209,.014,volta);
  for(let j=0;j<12;j++){
    const a=j*volta/12;
    bloco(g,bronze,.276*Math.sin(a),-.69+.276*Math.cos(a),.062,.017,j%3 ? .08:.15,.018).rotation.z=-a;
  }
}

// Rendilhado na parte superior dos vãos preservados.
function rendilhado(g,x){
  const m=grupo(g,x,1.06,0);
  for(const lado of [-1,1]){
    const f=grupo(m,lado*.72,0,0);
    arco(f,pedra,0,.95,0,.69,.068);
    for(const s of [-1,1]) haste(f,pedra,[s*.69,-.09,0],[s*.69,.95,0],.07);
    for(const s of [-1,1]) arco(f,pedra,s*.31,.99,0,.31,.035);
    arco(f,friso,0,1.36,0,.135,.026,volta);
  }
  arco(m,pedra,0,1.99,0,.54,.085,volta);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    arco(m,friso,.24*Math.cos(a),1.99+.24*Math.sin(a),0,.19,.04,volta);
  }
}

// Parapeito e base da plataforma visíveis ao afastar a câmera ARPG.
export function muralhaExterna(){
  const g=new T.Group();
  for(let lado=0;lado<4;lado++){
    const ala=grupo(g,0,0,0,lado*Math.PI/2);
    bloco(ala,escuro,0,-16.1,12.22,25,32,.56);
    for(let i=-4;i<=4;i++){
      const x=i*2.75;
      // Vão na face leste, com acesso à ponte.
      if(lado===1 && (i===2||i===3)) continue;
      cantaria(ala,base,x,.25,12.24,2.74,.42,.52);
      cantaria(ala,friso,x,.34,12.24,2.74,.1,.6);
      cantaria(ala,escuro,x,-.45,12.42,2.74,.27,.51);
      for(let j=0;j<4;j++){
        const a=x+(j-1.5)*.6875;
        haste(ala,pedra,[a-.34,.28,12.21],[a-.34,.71,12.21],.055);
        arco(ala,pedra,a,.69,12.21,.34,.054);
      }
      cantaria(ala,pedra,x,1.11,12.21,2.74,.13,.33);
      const p=x-1.375;
      bloco(ala,base,p,-14.6,12.5,.62,31.9,.76);
      cantaria(ala,friso,p,1.41,12.5,.72,.17,.84);
      haste(ala,escuro,[p,1.4,12.5],[p,2.18,12.5],.35,.025);
    }
  }
  agrupar(g);
  g.visible=false;
  return g;
}

// A geometria é desenhada nos eixos da estrada e girada uma vez ao final.
export function estrada(materiaisArena){
  const rota=new T.Group();
  const ponte=new T.Group();
  const inicio=d=>12.5*Math.SQRT2-d;
  const borda=1.94, centro=3.8;
  function unir(g){
    const malha=agrupar(g);
    rota.add(malha);
    // Reaproveitar o grão e o relevo da pedra do pátio, inclusive onde chove.
    const geo=malha.geometry;
    const coords=[],pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){
      coords.push(.19*(pos.getX(i)+pos.getY(i)*.53),.19*(pos.getZ(i)+pos.getY(i)*.79));
    }
    geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
    malha.material.bumpMap=materiaisArena.mapa;
    malha.material.bumpScale=.018;
    malha.material.onBeforeCompile=shader=>{
      shader.uniforms.molhado=materiaisArena.umidade;
      shader.uniforms.cantaria={value:materiaisArena.cantaria};
      shader.vertexShader='attribute vec4 laje; varying vec3 pedraUV;\n'+shader.vertexShader
        .replace('#include <begin_vertex>',`
          #include <begin_vertex>
          vec2 selecao=fract(laje.xy*vec2(7.351,3.792));
          float fileira=floor(selecao.y*6.);
          vec2 centro=vec2(.107+.198*floor(selecao.x*4.)+.099*mod(fileira,2.),(fileira+.5)/6.);
          pedraUV=vec3(centro+vec2(.186,.155)*(position.xz-laje.xy)/max(vec2(.1),laje.zw),step(.01,laje.z));
        `);
      shader.fragmentShader='uniform float molhado; uniform sampler2D cantaria; varying vec3 pedraUV;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          vec4 pedraMolhada=texture2D(bumpMap,vBumpMapUv);
          vec3 pintura=clamp(texture2D(cantaria,pedraUV.xy).rgb*12.+.18,.36,1.94);
          diffuseColor.rgb*=mix(vec3(1.),pintura,.73*pedraUV.z);
          diffuseColor.rgb*=mix(.46,1.38,pedraMolhada.b)*(1.-molhado*.31);
        `).replace('#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          roughnessFactor=.81-.50*molhado*smoothstep(.25,.78,pedraMolhada.a);
        `);
    };
  }
  // O encontro oblíquo com o muro não deixa degraus na entrada.
  for(let i=0;i<7;i++){
    const a=centro-borda+i*2*borda/7,b=a+2*borda/7-.012;
    const trecho=(u,d)=>(1-u)*inicio(d)+u*21;
    const n=Math.round((21-inicio(a))/.9);
    for(let j=0;j<n;j++){
      const ponta=(u,d)=>trecho(u/n,d);
      const piso=laje(ponte,tom(pedra),[[ponta(j,a),a],[ponta(j,b),b],
        [ponta(j+1,b)-.014,b],[ponta(j+1,a)-.014,a]],-.005,.35,.022);
      const z=(a+b)*.5;
      piso.userData.laje=[ponta(j+.5,z),z,ponta(j+1,a)-ponta(j,b),b-a];
    }
  }
  laje(ponte,escuro,[[inicio(1.86),1.86],[inicio(5.74),5.74],[21,5.74],[21,1.86]],-.12,.76);
  for(const lado of [-1,1]){
    const z=centro+lado*borda;
    const s=inicio(z),n=Math.round((21-s)/1.45);
    for(let i=0;i<=n;i++){
      const x=s+(21-s)*i/n;
      cantaria(ponte,base,x,.74,z,.48,1.5,.49);
      cantaria(ponte,friso,x,.83,z,.55,.13,.56);
      if(i<n){
        const l=(21-s)/n;
        cantaria(ponte,pedra,x+l/2,.28,z,l,.9,.32);
        cantaria(ponte,friso,x+l/2,.42,z,l-.01,.14,.37);
      }
    }
    coluna(ponte,s,z,1.4,false);
    bloco(ponte,escuro,20,-14,z,1.34,27.5,.95);
  }
  // O paredão fecha o corte lateral do terreno sob a cabeceira.
  bloco(ponte,base,21.59,-10,3.95,1.12,19.73,13.85);
  for(let j=0;j<8;j++){
    const z=-2.5+j*1.8;
    bloco(ponte,escuro,21.18,-10,z,.97,19.76,.71);
    cantaria(ponte,friso,21.48,-.13,z,1.28,.34,1.78);
  }
  unir(ponte);
  const ruinas=new T.Group();
  galeria(ruinas,21,-1.65,0,4,[1,2]);
  pendao(ruinas,24.4,2.13,-1.07);
  pendao(ruinas,31.2,2.13,-1.07);
  for(const [x,z,h] of [[21.6,7.3,1.35],[25,9.6,1.7],[29,10,1.2],[33.2,8.8,1.55],
                         [37,1,2.1],[41,7.7,1.3],[46,-2,1.9],[53,9.7,1.35],[59,-1.2,1.75]]){
    coluna(ruinas,x,z,h,false);
    entulho(ruinas,x,z,1.12);
  }
  // Lajes pouco a pouco tomadas pela mata.
  for(let i=0;i<49;i++){
    const x=21.42+i*.82;
    const eixo=eixoTrilha(x),r=larguraTrilha(x);
    for(let j=-5;j<=5;j++){
      const z=eixo+.71*j;
      if(Math.abs(z-eixo)>r+.42||sorte()<(x<33?.045:.48)) continue;
      const a=x+.08*(sorte()-.5);
      const piso=cantaria(ruinas,tom(x<34?pedra:0x58544b),a,.012+sorte()*.013,z,.76,.14,.66,.034);
      piso.userData.laje=[a,z,.76,.66];
    }
  }
  for(const x of [27,56]){
    const altar=grupo(ruinas,x,.035,eixoTrilha(x));
    for(let j=0;j<12;j++){
      const a=j*volta/12;
      const ornamento=grupo(altar,0,0,0,a);
      bloco(ornamento,bronze,0,.022,1.12,.042,.018,.87);
      bloco(ornamento,friso,0,.025,1.18,.135,.021,.135).rotation.y=.785;
    }
    for(const r of [.63,1.56,1.72,2.33]) circulo(altar,bronze,r,.02,.038);
    for(let i=0;i<24;i++){
      const a=i*volta/24;
      setor(altar,tom(escuro),1.76,2.3,a,a+volta/24-.009,.011,.12);
      const ponta=grupo(altar,0,0,0,a);
      bloco(ponta,bronze,0,.019,2.03,.06,.024,i%3?.17:.42);
    }
  }
  const santuario=grupo(ruinas,56,0,-.85);
  for(const l of [-1,1]) coluna(santuario,l*2.3,0,2.6);
  ogiva(santuario,0,2.6,0,2.3);
  for(let i=0;i<3;i++) cantaria(santuario,pedra,0,.19*(i+1),0,3.5-.39*i,.2,1.63-.27*i);
  circulo(santuario,bronze,.75,.6,.066);
  unir(ruinas);
  const cristal=new T.Mesh(new T.OctahedronGeometry(.61),new T.MeshBasicMaterial({color:new T.Color(.05,4.5,3.6)}));
  cristal.scale.y=2.12;
  cristal.position.set(56,2.25,-.85);
  rota.add(cristal);
  const farol=new T.PointLight(0x37ffdd,44,8);
  farol.position.set(56,2.2,.1);
  rota.add(farol);
  const lamparinas=new T.Group(),lanternas=[];
  for(const [x,z] of [[12.1,5.75],[21.6,1],[29.1,.05],[35.7,8],[43,-.9],[50,6.85],[58.9,1.8]]){
    const pedestal=grupo(lamparinas,x,0,z);
    cantaria(pedestal,pedra,0,.76,0,.53,.85,.53);
    cantaria(pedestal,bronze,0,.85,0,.68,.12,.68);
    haste(pedestal,escuro,[0,.84,0],[0,1.05,0],.1,.29);
    haste(pedestal,bronze,[0,1.59,0],[0,1.98,0],.36,.02);
    for(const a of [-.18,.18]) for(const b of [-.18,.18])
      haste(pedestal,bronze,[a,1,b],[a,1.63,b],.032);
    const vidro=new T.Mesh(cubo,new T.MeshBasicMaterial({color:new T.Color(7,2,.31)}));
    vidro.position.set(x,1.33,z);
    vidro.scale.set(.34,.55,.34);
    rota.add(vidro);
    lanternas.push(vidro);
  }
  unir(lamparinas);
  // Duas luzes seguem as lanternas mais próximas da câmera.
  const luzes=[new T.PointLight(0xff8e3a,22,6),new T.PointLight(0xff8e3a,22,6)];

  rota.add(...luzes);
  rota.rotation.y=Math.PI/4;
  function atualizar(s,t){
    lanternas.sort((a,b)=>Math.abs(a.position.x-s)-Math.abs(b.position.x-s));
    luzes.forEach((l,i)=>{
      const p=lanternas[i].position;
      l.position.copy(p);
      l.position.y+=.28;
      l.intensity=(26+3*Math.sin(6*t+p.x))*(1-T.MathUtils.smoothstep(Math.abs(p.x-s),6,10));
    });
    cristal.rotation.y=t*.68;
    cristal.position.y=2.27+.15*Math.sin(t*2);
    farol.intensity=44+6*Math.sin(t*2);
  }
  return {rota,atualizar};
}
