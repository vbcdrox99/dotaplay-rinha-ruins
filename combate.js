import {livre} from './movimento.js';

export const ESCALA=.85;
const vazio=new Set();
const distancia=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const direcao=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Dois circuitos do mesmo pátio. A distância entre atores é conferida
// também nos desvios e quando a duelista bloqueia uma das rotas.
const oeste=[[-3.48,3.12],[-3.55,-1.32],[-1.25,.38],[.2,3.45],[-2.55,3.06]];
const leste=[[2.9,3.64],[3.21,-1.88],[1.47,-2.86],[1.72,-.76],[3.67,.32]];
function criarEstadoChefe(espectral){
  const rota=(espectral?leste:oeste).map(([x,z])=>({x,z}));
  return {
    nome:espectral?'Rainha do Véu':'Almirante Abissal',
    espectral,rota,x:espectral?3.45:-.84,z:espectral?.74:2.65,giro:-Math.PI*.75,
    vida:1,raio:espectral?1.15:1.95,velocidade:espectral?.55:.53,
    fase:0,passo:0,curva:0,pausa:espectral?1.05:1.7,destino:-1,semente:espectral?328:173
  };
}

export function criarCombate(movimento){
  const heroi=movimento.estado;
  const estado={};
  function reiniciar(){
    const chefe=criarEstadoChefe(false),rainha=criarEstadoChefe(true);
    Object.assign(estado,{
      ativo:false,golpe:0,duracao:0,impacto:false,
      idImpacto:0,ultimoImpacto:null,
      combo:0,passoCombo:0,janelaCombo:0,
      alvo:null,tempo:0,
      chefe,rainha,feras:[chefe,rainha]
    });
  }
  reiniciar();

  function atacar(alvo=null){
    const e=estado;
    if(e.golpe>0) return false;
    e.alvo=alvo&&distancia(heroi,alvo)>.1?direcao(heroi,alvo):heroi.giro;
    e.combo=e.janelaCombo>0?e.passoCombo:0;
    e.passoCombo=(e.combo+1)%3;
    e.janelaCombo=1.15;

    e.duracao=e.combo===2 ? .68 : .63;
    e.golpe=e.duracao;
    e.impacto=false;
    return true;
  }

  function progresso(){
    return estado.golpe>0?1-estado.golpe/estado.duracao:0;
  }

  function patrulhar(c,outro,dt){
    const suavizar=1-Math.exp(-dt*2.35);
    if(c.pausa>0){
      c.pausa=Math.max(0,c.pausa-dt);
      c.passo+=(0-c.passo)*suavizar;
      c.curva+=(0-c.curva)*suavizar;
      // Durante a pausa, gira suavemente na direção do herói se ele estiver próximo.
      if(distancia(c,heroi)<7.5&&c.destino>=0){
        const olhar=delta(direcao(c,heroi)-c.giro);
        c.giro+=Math.sign(olhar)*Math.min(Math.abs(olhar),dt*.34);
      }
      if(!c.pausa){
        c.destino=(c.destino+1)%c.rota.length;
      }
      return;
    }
    const alvo=c.rota[c.destino];
    const distAlvo=distancia(c,alvo);
    if(distAlvo<.55){
      c.semente=(Math.imul(c.semente,1664525)+1013904223)>>>0;
      c.pausa=2.1+(c.semente/4294967296)*2.1;
      return;
    }
    const angBase=direcao(c,alvo);
    // Gire sobre os apoios antes de avançar, sem deslizar de lado.
    const virar=delta(angBase-c.giro);
    if(Math.abs(virar)>.22){
      c.giro+=Math.sign(virar)*dt*(c.espectral?.65:.52);
      c.passo*=1-suavizar;
      return;
    }
    const partida=.22+.78*c.passo;
    const freio=Math.min(1,.28+Math.max(0,distAlvo-.55)*1.3);
    const passoMax=Math.min(distAlvo,dt*c.velocidade*partida*freio);
    let moveu=false, angEscolhido=angBase;
    for(const desvio of [0,.28,-.28]){
      const ang=angBase+desvio;
      const x=c.x-Math.sin(ang)*passoMax, z=c.z-Math.cos(ang)*passoMax;
      if(!livre(x,z,[])) continue;
      if(Math.hypot(x-outro.x,z-outro.z)<3.94) continue;
      if(Math.hypot(x-heroi.x,z-heroi.z)<c.raio+.59) continue;
      c.x=x; c.z=z;
      angEscolhido=ang;
      moveu=true;
      break;
    }
    if(moveu){
      const erro=delta(angEscolhido-c.giro);
      c.giro+=erro*Math.min(1,dt*3.1);
      c.curva+=(Math.max(-1,Math.min(1,erro))-c.curva)*suavizar;
      c.passo+=(1-c.passo)*suavizar;
      c.fase=(c.fase+passoMax*2.35)%(Math.PI*2);
    }else{
      c.passo+=(0-c.passo)*suavizar;
      c.curva+=(0-c.curva)*suavizar;
      c.pausa=.9;
    }
  }

  function atualizar(dt,teclas,azimute=Math.PI/4){
    const e=estado;
    e.tempo+=dt;
    const golpe=e.golpe>0;
    if(!golpe&&e.janelaCombo>0){
      e.janelaCombo=Math.max(0,e.janelaCombo-dt);
      if(!e.janelaCombo) e.passoCombo=0;
    }
    movimento.atualizar(dt,golpe?vazio:teclas,e.feras,azimute);
    if(golpe){
      e.golpe=Math.max(0,e.golpe-dt);
      heroi.giro+=delta(e.alvo-heroi.giro)*Math.min(1,dt*26);
      if(!e.impacto&&progresso()>=.38){
        e.impacto=true;
        e.idImpacto++;
        const dist=e.combo===2?1.25:1.12;
        e.ultimoImpacto={
          x:heroi.x-Math.sin(heroi.giro)*dist,
          z:heroi.z-Math.cos(heroi.giro)*dist,
          giro:heroi.giro,
          combo:e.combo,
          tempo:e.tempo
        };
      }
    }
    patrulhar(e.chefe,e.rainha,dt);
    patrulhar(e.rainha,e.chefe,dt);
  }

  return {estado,reiniciar,atacar,atualizar,progresso};
}
