import test from 'node:test';
import assert from 'node:assert/strict';
import { criarCombate } from './combate.js';
import { criarMovimento, livre, livreArena, progressao } from './movimento.js';

const parado=new Set();
test('Shift+D atravessa a ponte e o bosque em diferentes fases das patrulhas',()=>{
  const correr=new Set(['ShiftLeft','KeyD']);
  for(const espera of [0,3,6,9,12,15,18,21]){
    const movimento=criarMovimento();
    movimento.mapa(livreArena);
    const combate=criarCombate(movimento);
    for(let i=0;i<60*espera;i++)combate.atualizar(1/60,parado);
    for(let i=0;i<60*16;i++)combate.atualizar(1/60,correr);
    const {x,z}=movimento.estado;
    assert.ok(progressao(x,z)>55);
  }
});
function arena(){
  const movimento=criarMovimento();
  const combate=criarCombate(movimento);
  combate.reiniciar();
  const passar=quadros=>{
    for(let i=0;i<quadros;i++) combate.atualizar(1/60,parado);
  };
  return {heroi:movimento.estado,combate,e:combate.estado,passar};
}

test('golpes concluem, miram no alvo clicado e alternam o combo de 3 movimentos',()=>{
  const {combate,heroi,e,passar}=arena();
  const sequencia=[];
  for(let i=0;i<4;i++){
    assert.ok(combate.atacar());
    assert.equal(combate.atacar(),false);
    sequencia.push(e.combo);
    passar(45);
    assert.equal(e.golpe,0);
  }
  assert.deepEqual(sequencia,[0,1,2,0]);
  passar(80);
  assert.ok(combate.atacar({x:heroi.x+2,z:heroi.z}));
  assert.equal(e.combo,0);
  passar(60);
  assert.ok(Math.abs(heroi.giro+Math.PI/2)<.001);
});

test('o Guardião é o único obstáculo móvel e reinicia no pátio',()=>{
  const {combate,heroi,e,passar}=arena();
  assert.deepEqual(e.obstaculos,[e.chefe]);
  const inicio=structuredClone(e.chefe);
  const visitados=new Set();
  for(let i=0;i<60*90;i++){
    const c=e.chefe,{x,z}=c;
    passar(1);
    visitados.add(c.destino);
    assert.ok(livre(c.x,c.z,[]));
    assert.ok(!livre(c.x,c.z,e.obstaculos));
    assert.ok(Math.hypot(c.x-heroi.x,c.z-heroi.z)>=c.raio);
    assert.ok(Math.hypot(c.x-x,c.z-z)<=c.velocidade/60+1e-8);
  }
  assert.equal(visitados.size,5);
  combate.reiniciar();
  assert.deepEqual(e.chefe,inicio);
  assert.deepEqual(e.obstaculos,[e.chefe]);
});

test('o Guardião transfere o peso entre os punhos sem arrastar o apoio',()=>{
  for(const dt of [1/60,.08]){
    const {combate,e}=arena();
    const levantou=new Set();
    for(let i=0;i<42/dt;i++){
      const antes=e.chefe.apoios.map(p=>[p.x,p.z]);
      combate.atualizar(dt,parado);
      const firmes=[0,0];
      e.chefe.apoios.forEach((p,j)=>{
        assert.ok(p.y>=0 && p.y<=.35);
        if(p.y>.1) levantou.add(j);
        if(p.y===0 && p.x===antes[j][0] && p.z===antes[j][1]) firmes[p.mao?0:1]++;
      });
      assert.ok(firmes.every(n=>n>=1));
    }
    assert.equal(levantou.size,4);
  }
});
