import test from 'node:test';
import assert from 'node:assert/strict';
import { criarCombate } from './combate.js';
import { criarMovimento, livre } from './movimento.js';

const parado=new Set();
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

test('os dois chefes patrulham lentamente, respeitam o espaço de cada um e voltam ao início',()=>{
  const {combate,heroi,e,passar}=arena();
  assert.deepEqual(e.feras,[e.chefe,e.rainha]);
  const posicoes=()=>e.feras.map(c=>[c.x,c.z]);
  const inicio=posicoes(),alcance=[0,0];
  for(let i=0;i<90*60;i++){
    const antes=posicoes();
    passar(1);
    assert.ok(Math.hypot(e.chefe.x-e.rainha.x,e.chefe.z-e.rainha.z)>=3.94);
    e.feras.forEach((c,j)=>{
      assert.ok(livre(c.x,c.z,[]));
      assert.ok(Math.hypot(c.x-heroi.x,c.z-heroi.z)>=c.raio+.59);
      assert.ok(Math.hypot(c.x-antes[j][0],c.z-antes[j][1])<=.55/60+1e-8);
      alcance[j]=Math.max(alcance[j],Math.hypot(c.x-inicio[j][0],c.z-inicio[j][1]));
    });
  }
  assert.ok(alcance.every(d=>d>1.5));
  combate.reiniciar();
  assert.deepEqual(posicoes(),inicio);
});
