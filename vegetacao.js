import * as T from './three.module.js';

// Vegetação permanente da etapa 5. Folhas curvadas em três dimensões,
// com uma malha única para que todas recebam a luz e projetem sombras.
import { eixoTrilha, larguraTrilha } from './movimento.js';

export function vegetacao(bosque=false){
  const pos=[],cores=[];
  let semente=816;
  function sorte(){
    semente=(Math.imul(semente,1664525)+1013904223)>>>0;
    return semente/4294967296;
  }
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  function face(a,b,c,cor){
    for(const p of [a,b,c]){
      pos.push(p.x,p.y,p.z);
      cores.push(cor.r,cor.g,cor.b);
    }
  }
  function folha(a,b,lateral,cor){
    const m=a.clone().lerp(b,.4);
    const meio=m.clone();
    meio.y+=lateral.length()*.54;
    const esq=m.clone().add(lateral),dir=m.clone().sub(lateral);
    face(a,esq,meio,cor);
    face(meio,esq,b,cor);
    const claro=cor.clone().multiplyScalar(1.28);
    face(a,meio,dir,claro);
    face(meio,b,dir,claro);
  }
  function touceira(x,z,r,samambaia){
    const raiz=v(x,-.03,z);
    const tom=new T.Color(samambaia?0x648048:0x8b8a47).multiplyScalar(.56+sorte()*.65);
    for(let j=0;j<(samambaia?10:18);j++){
      const a=j*2.4+sorte()*.48;
      const t=v(Math.cos(a),0,Math.sin(a));
      const lado=v(-t.z,0,t.x);
      const largura=r*(.24+sorte()*.86);
      const altura=r*(.34+sorte()*.48);
      const cor=tom.clone().multiplyScalar(.54+sorte()*.85);
      const ponto=u=>raiz.clone().addScaledVector(t,largura*u)
        .addScaledVector(v(0,1,0),altura*(1.85*u-1.37*u*u));
      if(!samambaia){
        const ponta=ponto(.68);
        ponta.y+=r*(.18+sorte()*.56);
        folha(raiz,ponta,lado.clone().multiplyScalar(.028*r),cor);
        continue;
      }
      for(let i=0;i<10;i++){
        const u=i/10, a=ponto(u), b=ponto(u+.1);
        const w=lado.clone().multiplyScalar(.009*r);
        face(a,a.clone().add(w),b,cor);
        face(a.clone().add(w),b.clone().add(w),b,cor);
        if(!i) continue;
        for(const sinal of [-1,1]){
          const ponta=b.clone().addScaledVector(lado,sinal*(1-u*.83)*r*.19);
          ponta.y+=.022*r;
          folha(a,ponta,t.clone().multiplyScalar(.033*r),cor);
        }
      }
    }
  }
  if(bosque){
    for(let i=0;i<235;i++){
      const x=21+sorte()*42,lado=i%2?1:-1;
      const z=eixoTrilha(x)+lado*(larguraTrilha(x)+.15+sorte()*2.2);
      touceira(x,z,.28+sorte()*.97,i%5===0);
    }
    for(const x of [21,24.4,27.8,31.2,34.6]) hera(x,2.1,-1.3,1.96);
    for(const x of [53.7,58.3]) hera(x,2.55,-.4,2.4);
  }
  // Concentrar o verde junto da alvenaria mantém a arena livre.
  if(!bosque) for(const [x,z,r] of [[-6.5,-1.35,1],[-7.7,1.1,1.1],[-8.2,3.5,1.2],[-6.3,5.85,1.5],
    [-4.4,7.38,1.2],[-2.34,9.65,1.4],[.58,10.72,1.6],[2.75,9.4,1.4],
    [-3.5,-4.3,.9],[-1.24,-6,1.2],[.5,-6.8,.69],[6.7,-4.4,.97],[7.7,-3.75,1.3],
    [9.14,-1.37,1.37],[9.5,1.98,1.14],[9.23,4.2,1.24],[7.75,5.84,1.42],
    [4.23,8.15,.86],[-6.14,3.16,.45],[2.25,-4.11,.48]]){
    for(let i=0;i<13;i++){
      const a=sorte()*6.283, d=sorte()*r;
      touceira(x+d*Math.cos(a),z+d*Math.sin(a),r*(i<3 ? .78+sorte()*.48 : .19+sorte()*.44),i<3);
    }
  }
  // Ramos de hera sobre a galeria e as colunas quebradas.
  function hera(x,y,z,l){
    for(let j=0;j<7;j++){
      let a=v(x+sorte()*.52,y+sorte()*.1,z+sorte()*.46);
      const n=Math.floor(l*(.34+sorte()*.8)/.086);
      for(let i=0;i<n;i++){
        const b=a.clone().add(v(sorte()*.08-.04,-.086,sorte()*.08-.04));
        face(a,b,b.clone().add(v(.012,0,-.01)),new T.Color(0x384229));
        const s=i%2?1:-1;
        const ponta=b.clone().add(v(.08+s*.105,-.064,.08-s*.105));
        const cor=new T.Color(0x587337).multiplyScalar(.46+sorte()*.94);
        folha(a,ponta,v(.05,-.035*s,-.05),cor);
        a=b;
      }
    }
  }
  if(!bosque) for(const p of [[-7.17,1.32,-1.32,1.27],[-4.56,2.3,-3.73,1.84],
    [-2.2,2.25,-6.29,1.45],[-1.4,1.88,10.79,1.35],[.81,1.28,10.99,1.29],
    [10.3,1.75,1.48,1.48],[10,2.64,-1.66,2.25],[-6.1,2.18,7.2,1.69]]) hera(...p);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(cores,3));
  geo.computeVertexNormals();
  const plantas=new T.Mesh(geo,new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.73,emissive:0x0e1706
  }));
  plantas.receiveShadow=plantas.castShadow=true;
  plantas.name='Vegetação';
  return plantas;
}

// Uma máscara de agulhas compartilhada pelas copas. A faixa à esquerda
// contém uma amostra opaca para as raízes e os troncos do mesmo material.
function ramagem(){
  const tela=document.createElement('canvas');
  tela.width=256;tela.height=192;
  const c=tela.getContext('2d');
  c.fillStyle='white';c.fillRect(0,0,16,192);
  let seed=478;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function risco(x,y,u,v,l,b){
    c.strokeStyle='rgb('+b+','+b+','+b+')';c.lineWidth=l;
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  }
  risco(20,96,249,96,8,184);
  for(let j=0;j<48;j++){
    const t=j/48,s=j%2?1:-1;
    const x=20+186*t,dx=(30+50*rnd())*(1-.5*t);
    const dy=s*(40+44*rnd())*(1-t*t*.68);
    risco(x,96,x+dx,96+dy,5,170);
    for(let k=0;k<60;k++){
      const f=k/60,u=x+f*dx,v=96+f*dy;
      const lum=135+Math.floor(118*rnd());
      risco(u,v,u+5+17*rnd(),v+s*(k%2?14:-11)*rnd(),1.5+2*rnd(),lum);
    }
  }
  const textura=new T.CanvasTexture(tela);
  textura.anisotropy=2;
  return textura;
}

// Pinheiros com tronco cônico, raízes e ramos de comprimentos irregulares.
// Cada setor compartilha a geometria de quatro exemplares da mata.
export function mata(rota,ruido){
  let seed=729;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const V=(...a)=>new T.Vector3(...a);
  function pinheiro(){
    const pontos=[],cores=[],uv=[];
    function face(a,b,c,cor,k,st=[.03,.5,.03,.5,.03,.5]){
      uv.push(...st);
      for(const p of [a,b,c]){
        pontos.push(p.x,p.y,p.z);
        cores.push(k*cor.r,k*cor.g,k*cor.b);
      }
    }
    const tronco=new T.Color(0x584233);
    const verde=new T.Color([0x235041,0x285443,0x1d4947,0x3c5335][Math.floor(rnd()*4)]);
    const ang=(a,r,y)=>V(Math.cos(a)*r,y,Math.sin(a)*r);
    for(let i=0;i<10;i++){
      const a=i*Math.PI*.2,b=a+Math.PI*.2;
      const p=ang(a,.27,0),q=ang(b,.27,0),r=ang(a,.065,6),s=ang(b,.065,6);
      face(p,r,q,tronco,.8+rnd()*.6);
      face(q,r,s,tronco,.94);
      const raiz=ang(a,.95+rnd()*.52,-.16);
      face(p,raiz,ang(b,.24,1.2),tronco,.84);
      face(raiz,q,ang(b,.24,1.2),tronco,1);
    }
    for(let j=0;j<82;j++){
      const t=j/82,y=1.6+5.42*t,a=j*2.4+rnd()*.41;
      const r=(.51+1.7*(1-t))*(.65+.46*rnd());
      const cor=verde.clone().multiplyScalar((.58+.82*t)*(.69+rnd()*.54));
      const p=V(0,y+.38,0),q=ang(a,r,y-.38+rnd()*.5);
      const lateral=ang(a+Math.PI/2,.46*r,0);
      for(const d of [-1,1]){
        const b=p.clone().addScaledVector(lateral,d);
        const c=q.clone().addScaledVector(lateral,d*.73);
        b.y-=.37;c.y-=.19;
        const v=d<0?0:1;
        face(p,q,b,cor,1.22,[.08,.5,1,.5,.08,v]);
        face(b,q,c,cor,1.38,[.08,v,1,.5,1,v]);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pontos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(cores,3));
    geo.computeVertexNormals();
    return geo;
  }
  const modelos=Array.from({length:4},pinheiro);
  const folhas=new T.MeshStandardMaterial({map:ramagem(),alphaTest:.36,vertexColors:true,
    side:T.DoubleSide,roughness:.9,emissive:0x091513});
  const pedra=new T.DodecahedronGeometry(1,0);
  const musgo=new T.MeshStandardMaterial({flatShading:true,roughness:.94});
  const matriz=new T.Object3D();
  function lote(geo,mat,objetos){
    if(!objetos.length) return;
    const m=new T.InstancedMesh(geo,mat,objetos.length);
    objetos.forEach(([x,y,z,w,h,d,cor],i)=>{
      matriz.position.set(x,y,z);
      matriz.rotation.set(0,rnd()*6.28,0);
      matriz.scale.set(w,h,d);
      matriz.updateMatrix();
      m.setMatrixAt(i,matriz.matrix);
      if(cor) m.setColorAt(i,new T.Color(cor));
    });
    m.receiveShadow=m.castShadow=true;
    rota.add(m);
  }
  for(let setor=0;setor<6;setor++){
    const arvores=[[],[],[],[]],rochas=[];
    for(let i=0;i<42;i++){
      const x=21+setor*9+rnd()*9;
      const lado=i%3===0?1:-1;
      const z=eixoTrilha(x)+lado*(larguraTrilha(x)+1.15+13*rnd());
      if(x+z<19 || (x<35 && z> -6) || (z>0&&z<10&&x<61)) continue;
      if(Math.abs(x-56)<4.8 && z>-6 && z<9) continue;
      const margem=z-eixoTrilha(x)-larguraTrilha(x);
      const k=lado>0?Math.min(.42+.36*rnd(),margem*.079):.61+1.03*rnd();
      arvores[i%4].push([x,-.37,z,k,k,k]);
    }
    for(let i=0;i<98;i++){
      const x=21+setor*9+rnd()*9;
      const lado=i%2?1:-1;
      const z=eixoTrilha(x)+lado*(larguraTrilha(x)+.47+4*rnd());
      const r=.12+rnd()**2*1.07;
      if(x+z<18.5||Math.hypot(x-56,z+.85)<2.8) continue;
      rochas.push([x,-.19,z,r,r*(.48+rnd()),r*.77,i%3?0x424854:0x425037]);
    }
    if(setor===4){
      // Fechamento natural da clareira.
      for(let j=0;j<16;j++){
        const z=j*.83-2;
        rochas.push([61+1.4*rnd(),-.32,z,1.15,1.3+1.9*rnd(),1.55,0x38424b]);
        arvores[j%4].push([63+2*rnd(),-.35,z,1,1.1+rnd()*.42,1]);
      }
    }
    arvores.forEach((m,i)=>lote(modelos[i],folhas,m));
    lote(pedra,musgo,rochas);
  }
  // Terreno contínuo junto à saída da ponte, com margens irregulares.
  const geo=new T.PlaneGeometry(1,1,154,112);
  const pos=geo.attributes.position,cores=[];
  for(let i=0;i<pos.count;i++){
    const z=4-pos.getY(i)*42;
    const min=Math.max(21,18-z);
    const x=min+(pos.getX(i)+.5)*(79-min);
    const margem=Math.abs(z-eixoTrilha(x))-larguraTrilha(x);
    const altura=T.MathUtils.smoothstep(margem,.15,4);
    pos.setXYZ(i,x,-.052+altura*(.54*Math.sin(x*.75+z*.34)+.37*Math.cos(z*1.73)+rnd()*.31),z);
    const cor=new T.Color(x<34?0x36383c:0x634b37).lerp(new T.Color(0x314622),
      T.MathUtils.smoothstep(margem+rnd()*.72,-1.8,.68)).multiplyScalar(.69+rnd()*.64);
    cores.push(cor.r,cor.g,cor.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(cores,3));
  geo.computeVertexNormals();
  const solo=new T.MeshStandardMaterial({vertexColors:true,roughness:.86});
  solo.onBeforeCompile=shader=>{
    shader.uniforms.graoSolo={value:ruido};
    shader.vertexShader='varying vec2 soloXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n soloXZ=position.xz;');
    shader.fragmentShader='varying vec2 soloXZ; uniform sampler2D graoSolo;\n'+shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.rgb*=.19+texture2D(graoSolo,soloXZ*.17).b+texture2D(graoSolo,soloXZ*.05).a*.68;');
  };
  const terra=new T.Mesh(geo,solo);
  terra.receiveShadow=true;
  rota.add(terra,vegetacao(true));
  // A câmera tem azimute fixo. As árvores pintadas ficam além das margens
  // transitáveis, entre pinheiros volumétricos e o panorama distante.
  const copa=new T.TextureLoader().load('arvore.png',()=>window.dispatchEvent(new Event('resize')));
  copa.colorSpace=T.SRGBColorSpace;
  const folha=new T.MeshLambertMaterial({map:copa,alphaTest:.42,side:T.DoubleSide,
    emissiveMap:copa,emissive:0x686983});
  const arvore=new T.PlaneGeometry(1,1).translate(0,.5,0);
  const ancestrais=[[24.6,-4.3,8.1],[36.3,-1.43,7.8],[48.6,-1.38,8.6],[59.8,-2.9,9.2]];
  const copas=new T.InstancedMesh(arvore,folha,ancestrais.length);
  ancestrais.forEach(([x,z,t],i)=>{
    matriz.position.set(x,-.28,z);
    matriz.rotation.set(0,i%2?Math.PI:0,0);
    matriz.scale.set(t,t,1);
    matriz.updateMatrix();
    copas.setMatrixAt(i,matriz.matrix);
    copas.setColorAt(i,new T.Color([0x9caaba,0xcca881,0x94acca,0xba9b98][i]));
  });
  copas.castShadow=copas.receiveShadow=true;
  rota.add(copas);
}
