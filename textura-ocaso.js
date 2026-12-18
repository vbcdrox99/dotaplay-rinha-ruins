import * as T from './three.module.js';

// Coordenadas da prancha de 2720 × 1530. Só as três vistas do traje
// entram no mapa da GPU. Um texel de margem interna evita vazamento de fundo.
const recortes=[
  {inicio:48,largura:1000,destino:0},
  {inicio:1200,largura:320,destino:1008},
  {inicio:1880,largura:600,destino:1336}
];
export function uvOcaso(x,y){
  const faixa=recortes[x<1100?0:x<1800?1:2];
  return [(faixa.destino+x-faixa.inicio)/1944,1-(y-100)/1360];
}

let mapa;
export function atlasOcaso(){
  if(mapa || typeof document==='undefined') return mapa;
  const tela=document.createElement('canvas');
  tela.width=1458;
  tela.height=1020;
  const pincel=tela.getContext('2d');
  pincel.fillStyle='#534960';
  pincel.fillRect(0,0,tela.width,tela.height);
  mapa=new T.CanvasTexture(tela);
  mapa.colorSpace=T.SRGBColorSpace;
  mapa.anisotropy=4;
  mapa.name='Ocaso • tecido, armadura e lâminas';
  const imagem=new Image();
  imagem.onload=()=>{
    for(const {inicio,largura,destino} of recortes){
      pincel.drawImage(imagem,inicio,100,largura,1360,destino*.75,0,largura*.75,tela.height);
    }
    mapa.needsUpdate=true;
    window.dispatchEvent(new Event('resize'));
  };
  imagem.onerror=()=>console.error('Falha ao carregar ocaso.jpg');
  imagem.src='ocaso.jpg';
  return mapa;
}
