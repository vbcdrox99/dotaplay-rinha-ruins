import * as T from './three.module.js';

// As três projeções compartilham a escala da prancha de 2720 × 1530.
// Descartamos as margens, os rótulos e as armas repetidas do perfil e das costas.
const vistas=[
  {x:112, largura:864, destino:0},
  {x:1104, largura:528, destino:872},
  {x:1936, largura:480, destino:1408}
];
const largura=1888, topo=88, altura=1344;

export function uvCerejeira(x,y){
  const vista=vistas[x<1050?0:x<1800?1:2];
  return [(vista.destino+x-vista.x)/largura,1-(y-topo)/altura];
}

let mapa;
export function atlasCerejeira(){
  if(mapa || typeof document==='undefined') return mapa;
  const tela=document.createElement('canvas');
  tela.width=largura;
  tela.height=altura;
  const pincel=tela.getContext('2d');
  pincel.fillStyle='#503354';
  pincel.fillRect(0,0,largura,altura);
  mapa=new T.CanvasTexture(tela);
  mapa.colorSpace=T.SRGBColorSpace;
  mapa.anisotropy=4;
  mapa.name='Cerejeira • frente, perfil e costas';
  const imagem=new Image();
  imagem.onload=()=>{
    for(const {x,largura,destino} of vistas){
      pincel.drawImage(imagem,x,topo,largura,altura,destino,0,largura,altura);
    }
    mapa.needsUpdate=true;
    window.dispatchEvent(new Event('resize'));
  };
  imagem.onerror=()=>console.error('Falha ao carregar cerejeira.jpg');
  imagem.src='cerejeira.jpg';
  return mapa;
}
