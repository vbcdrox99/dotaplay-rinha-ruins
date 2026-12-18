import {livre} from './movimento.js';

export const ESCALA=.85;
const vazio=new Set();
const distancia=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const direcao=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z);
const delta=a=>Math.atan2(Math.sin(a),Math.cos(a));

// A patrulha mantém livre a saída para a ponte. Os apoios permanecem no
// mundo mesmo quando o tronco gira.
const rota=[[1.55,1.76],[3.18,-.48],[.20,-2.34],[-3.14,-.54],[-2.65,2.45]];
function posicionar(c,a,avanco=0,virada=0){
  const ang=c.giro+Math.PI+virada;
  const x=a.lado*(a.mao?1.12:.56),z=(a.mao?1.03:-.59)+avanco;
  return {x:c.x+x*Math.cos(ang)+z*Math.sin(ang),z:c.z+z*Math.cos(ang)-x*Math.sin(ang),ang};
}

function criarEstadoChefe(){
  const c={nome:'Guardião de Marfim',x:-.86,z:.1,giro:-Math.PI+.31,
    vida:1,raio:1.82,velocidade:.78,passo:0,fase:0,curva:0,pausa:1.25,destino:0,
    apoios:[],relogio:0,proximo:0};
  for(const mao of [true,false]) for(const lado of [-1,1]){
    const a={lado,mao,y:0,tempo:0};
    Object.assign(a,posicionar(c,a));
    c.apoios.push(a);
  }
  return c;
}

// Os pés acompanham a mão oposta com um atraso de um quarto de ciclo.
// Cada passo é um arco entre dois pontos fixos no piso, inclusive em curvas.
function passada(c,dt,velocidade,giro){
  const movendo=velocidade>.01||Math.abs(giro)>.02;
  const intervalo=.395;
  const ordem=[0,3,1,2];
  c.passo+=((movendo?1:0)-c.passo)*(1-Math.exp(-dt*4));
  c.curva+=(giro-c.curva)*(1-Math.exp(-dt*4));
  c.relogio-=dt;
  if(c.relogio<=0){
    const a=c.apoios[ordem[c.proximo]];
    const previsao=movendo?.92:0;
    const alvo=posicionar(c,a,velocidade*previsao,giro*previsao);
    const tamanho=distancia(a,alvo);
    if(tamanho>.065||Math.abs(alvo.ang-a.ang)>.16){
      a.inicio={x:a.x,z:a.z,ang:a.ang};
      a.fim=alvo;
      a.duracao=a.mao?.62:.53;
      a.tempo=a.duracao;
      a.altura=Math.max(.22,Math.min(1,tamanho*2))*(a.mao?.34:.225);
    }
    c.proximo=(c.proximo+1)%4;
    c.relogio+=intervalo;
  }
  c.fase=((c.proximo+4-c.relogio/intervalo)%4)*Math.PI*.5;
  for(const a of c.apoios){
    if(a.tempo<=0) continue;
    a.tempo=Math.max(0,a.tempo-dt);
    const u=1-a.tempo/a.duracao, t=u*u*(3-2*u);
    a.x=a.inicio.x+(a.fim.x-a.inicio.x)*t;
    a.z=a.inicio.z+(a.fim.z-a.inicio.z)*t;
    a.ang=a.inicio.ang+(a.fim.ang-a.inicio.ang)*t;
    a.y=a.altura*16*u*u*(1-u)*(1-u);
  }
}

export function criarCombate(movimento){
  const heroi=movimento.estado;
  const estado={};
  function reiniciar(){
    const chefe=criarEstadoChefe();
    Object.assign(estado,{
      ativo:false,golpe:0,duracao:0,impacto:false,
      idImpacto:0,ultimoImpacto:null,
      combo:0,passoCombo:0,janelaCombo:0,
      alvo:null,tempo:0,
      chefe,obstaculos:[chefe]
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

  function patrulhar(c,dt){
    const [x,z]=rota[c.destino];
    const falta=Math.hypot(c.x-x,c.z-z);
    let velocidade=0, giro=0;
    if(c.pausa>0){
      c.pausa=Math.max(0,c.pausa-dt);
    }else if(falta<.24){
      c.destino=(c.destino+1)%rota.length;
      c.pausa=1.65;
    }else{
      const erro=delta(direcao(c,{x,z})-c.giro);
      giro=Math.max(-.78,Math.min(.78,erro*2.5));
      c.giro+=giro*dt;
      const freio=Math.min(1,falta*1.5);
      velocidade=c.velocidade*freio*(.32+.68*c.passo)*Math.max(0,Math.cos(erro*1.35));
      const nx=c.x-Math.sin(c.giro)*velocidade*dt,nz=c.z-Math.cos(c.giro)*velocidade*dt;
      if(!livre(nx,nz,[]) || Math.hypot(nx-heroi.x,nz-heroi.z)<c.raio+.46){
        c.destino=(c.destino+1)%rota.length;
        c.pausa=.8;
        velocidade=0;
      }else{
        c.x=nx;
        c.z=nz;
      }
    }
    passada(c,dt,velocidade,giro);
  }

  function atualizar(dt,teclas,azimute=Math.PI/4){
    const e=estado;
    e.tempo+=dt;
    const golpe=e.golpe>0;
    if(!golpe&&e.janelaCombo>0){
      e.janelaCombo=Math.max(0,e.janelaCombo-dt);
      if(!e.janelaCombo) e.passoCombo=0;
    }
    movimento.atualizar(dt,golpe?vazio:teclas,e.obstaculos,azimute);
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
    patrulhar(e.chefe,dt);
  }

  return {estado,reiniciar,atacar,atualizar,progresso};
}
