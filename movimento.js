// Coordenadas do chão em metros. Os eixos de entrada acompanham a tela.
const diagonal=Math.SQRT1_2;
const obstaculos=[
  [-6.56,2.5,1.02],[8.08,1.71,1.02],[-5.05,-1.64,1.16],[5.48,1.45,1.17],
  [-4.3,8.6,1.22],[-2.1,9.9,1.2],[9.2,2,1.25],[6.7,-4.15,1.12],[-6.6,-1,1.16]
];
export function livre(x,z,feras){
  const tela=(x-z)*diagonal, fundo=(x+z)*diagonal;
  if(Math.abs(tela)>8.38||fundo< -5.05||fundo>5.32) return false;
  if(z>.62*x+9.5||z<.39*x-7.45) return false;
  const dx=x-3.3,dz=z+6.26;
  if(Math.abs(.996*dx-.09*dz)<3.29&&Math.abs(.09*dx+.996*dz)<2.51) return false;
  return obstaculos.every(([a,b,r],i)=>(feras&&(i===2||i===3))||(x-a)**2+(z-b)**2>r*r)
    &&(!feras||feras.every(f=>!f.vida||(x-f.x)**2+(z-f.z)**2>(f.raio??1.18)**2));
}
export function criarMovimento(){
  const estado={};
  function reiniciar(){
    Object.assign(estado,{x:-.43,z:6.18,giro:.13,fase:0,marcha:0,corrida:0,curva:0,tempo:0});
  }
  reiniciar();
  let transitar=livre;
  function mapa(teste=livre){transitar=teste;}
  function avancar(dt,teclas,feras,azimute=Math.PI/4){
    const e=estado;
    const horizontal=Number(teclas.has('KeyD'))-Number(teclas.has('KeyA'));
    const vertical=Number(teclas.has('KeyS'))-Number(teclas.has('KeyW'));
    const rapido=teclas.has('ShiftLeft')||teclas.has('ShiftRight');
    const velocidade=rapido?4.52:2.05;
    const passo=velocidade*dt/Math.max(1,Math.hypot(horizontal,vertical));
    const c=Math.cos(azimute), s=Math.sin(azimute);
    const dx=(vertical*s+horizontal*c)*passo, dz=(vertical*c-horizontal*s)*passo;
    const x=e.x,z=e.z;
    if(transitar(x+dx,z+dz,feras)){
      e.x+=dx;e.z+=dz;
    }else if(dx&&transitar(x+dx,z,feras)) e.x+=dx;
    else if(dz&&transitar(x,z+dz,feras)) e.z+=dz;
    const distancia=Math.hypot(e.x-x,e.z-z);
    const girar=dx||dz?Math.atan2(-dx,-dz)-e.giro:0;
    const erro=Math.atan2(Math.sin(girar),Math.cos(girar));
    e.giro+=Math.sign(erro)*Math.min(Math.abs(erro),dt*12);
    const suavizar=1-Math.exp(-dt*16);
    e.curva+=(Math.max(-1,Math.min(1,erro))-e.curva)*suavizar;
    e.marcha+=((distancia>0?1:0)-e.marcha)*suavizar;
    e.corrida+=((distancia>0&&rapido?1:0)-e.corrida)*suavizar;
    e.fase=(e.fase+distancia*2*Math.PI/(rapido?2.38:1.52))%(2*Math.PI);
    e.tempo+=dt;
  }
  function atualizar(dt,teclas,feras,azimute=Math.PI/4){
    // Subpassos preservam colisões mesmo em uma máquina mais lenta.
    for(let restante=dt;restante>0;restante-=1/90) avancar(Math.min(restante,1/90),teclas,feras,azimute);
  }
  return {estado,reiniciar,atualizar,mapa};
}

// Coordenadas locais da estrada. O avanço acompanha a direita da tela.
export const progressao=(x,z)=>(x-z)*diagonal;
export function eixoTrilha(s){
  return 3.8+1.15*Math.sin(Math.max(0,s-21)*.214);
}
export function larguraTrilha(s){
  const abrir=Math.min(1,Math.max(0,(s-19)/4));
  return 1.46+1.02*abrir+1.24*Math.max(0,1-Math.abs(s-28)/5)+
    1.54*Math.max(0,1-Math.abs(s-56)/5);
}
export function livreArena(x,z,feras){
  if(livre(x,z,feras)) return true;
  const s=progressao(x,z), d=(x+z)*diagonal;
  if(s<7.3||s>59.4||Math.abs(d-eixoTrilha(s))>larguraTrilha(s)) return false;
  if(Math.hypot(s-58.9,d-1.8)<.65 || Math.hypot(s-21.6,d-1)<.65) return false;
  if(s<13 && (Math.hypot(x-10.14,z+1.75)<1.12 || Math.hypot(x-6.7,z+4.15)<1.12)) return false;
  return !feras||feras.every(f=>!f.vida||Math.hypot(x-f.x,z-f.z)>(f.raio??1.18));
}
