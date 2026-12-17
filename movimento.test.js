import test from 'node:test';
import assert from 'node:assert/strict';
import { criarMovimento, livre, livreArena, progressao, eixoTrilha, larguraTrilha } from './movimento.js';

test('D e A atravessam a ponte, a abadia e a mata nos dois sentidos',()=>{
  const m=criarMovimento();
  m.mapa(livreArena);
  const s=()=>progressao(m.estado.x,m.estado.z);
  const inicio=s();
  const correr=new Set(['KeyD','ShiftLeft']);
  for(let i=0;i<14*60;i++){
    m.atualizar(1/60,correr,[]);
    assert.ok(livreArena(m.estado.x,m.estado.z,[]));
  }
  assert.ok(s()>58 && s()<59);
  m.atualizar(14,new Set(['KeyA','ShiftLeft']),[]);
  assert.ok(Math.abs(s()-inicio)<.001);
  m.atualizar(17,correr,[]);
  assert.ok(s()>59.3 && s()<=59.4);
  m.reiniciar();
  assert.equal(s(),inicio);
});

test('os limites acompanham as curvas e impedem sair da ponte',()=>{
  for(const s of [14,18,21,26,33,38,46,56,59]){
    const livreNaTrilha=d=>livreArena((s+d)*Math.SQRT1_2,(d-s)*Math.SQRT1_2,[]);
    assert.ok(livreNaTrilha(eixoTrilha(s)));
    for(const lado of [-1,1]){
      assert.ok(!livreNaTrilha(eixoTrilha(s)+lado*(larguraTrilha(s)+.01)));
    }
  }
});

const noPlano=({x,z})=>[(x-z)*Math.SQRT1_2,(x+z)*Math.SQRT1_2];
function deslocamento(...teclas){
  const m=criarMovimento();
  const [x,y]=noPlano(m.estado);
  m.atualizar(.2,new Set(teclas));
  const [u,v]=noPlano(m.estado);
  return [u-x,v-y].map(n=>Number(n.toFixed(5)));
}
test('direções na tela, velocidade diagonal e corrida',()=>{
  assert.deepEqual(deslocamento('KeyW'),[0,-.41]);
  assert.deepEqual(deslocamento('KeyS'),[0,.41]);
  assert.deepEqual(deslocamento('KeyD'),[.41,0]);
  assert.deepEqual(deslocamento('KeyA'),[-.41,0]);
  assert.deepEqual(deslocamento('KeyW','ShiftRight'),[0,-.904]);
  assert.ok(Math.abs(Math.hypot(...deslocamento('KeyW','KeyD','ShiftLeft'))-.904)<.00001);
});
test('o caminho inicial até o mosaico é livre e R restaura a pose',()=>{
  const m=criarMovimento(), inicial={...m.estado};
  m.atualizar(1.37,new Set(['KeyW','KeyD','ShiftLeft']));
  assert.ok(Math.hypot(m.estado.x,m.estado.z)<.5);
  m.atualizar(1,new Set());
  assert.ok(m.estado.marcha<.001&&m.estado.corrida<.001);
  m.reiniciar();
  assert.deepEqual(m.estado,inicial);
});
test('limites, altar, criaturas e braseiros bloqueiam o avanço',()=>{
  for(const [x,z] of [[-5.05,-1.64],[5.48,1.45],[-6.56,2.5],[8.08,1.71],[3.3,-6.26],[11,11]]){
    assert.equal(livre(x,z),false);
  }
  for(const tecla of ['KeyW','KeyS','KeyA','KeyD']){
    const m=criarMovimento();
    m.atualizar(6,new Set([tecla,'ShiftLeft']));
    assert.ok(livre(m.estado.x,m.estado.z));
    assert.ok(Math.hypot(m.estado.x,m.estado.z)<11);
  }
});
