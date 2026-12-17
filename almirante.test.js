import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {criarMovimento} from './movimento.js';
import {criarCombate} from './combate.js';

const src=readFileSync(new URL('./criaturas.js',import.meta.url),'utf8')
  .replace('./three.module.js',import.meta.resolve('three'));
const {criarChefe,criarRainha}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const chefe=criarChefe();

test('o Almirante alterna as mãos sem arrastar o apoio',()=>{
  const combate=criarCombate(criarMovimento()),parado=new Set();
  const c=combate.estado.chefe,altas=new Set();
  chefe.posar(c,0);
  const anteriores=chefe.maos.map(l=>l.contato.clone());
  let rastro=0;
  for(let i=0;i<1800;i++){
    combate.atualizar(1/30,parado);
    chefe.posar(c,combate.estado.tempo);
    let apoios=0;
    chefe.maos.forEach(({contato,ante},j)=>{
      if(contato.y>.1)altas.add(j);
      if(contato.y===0&&contato.distanceTo(anteriores[j])<1e-6)apoios++;
      assert.ok(ante.scale.y>0&&Number.isFinite(ante.scale.y));
      anteriores[j].copy(contato);
    });
    assert.ok(apoios>=1);
    rastro=Math.max(rastro,chefe.espuma.malha.count);
  }
  assert.equal(altas.size,2);
  assert.ok(rastro>10&&rastro<=48);
  combate.reiniciar();chefe.posar(combate.estado.chefe,0);
  assert.equal(chefe.espuma.malha.count,0);
});
test('o rastro seca em quatro segundos e o impacto da mão antes dele',()=>{
  const e=chefe.espuma;
  e.limpar();e.seguir(1,1,0);e.emitir(1,2,0,.7,1);
  for(const [t,n] of [[0,2],[1,2],[2,1],[3.9,1],[4,0]]){
    e.atualizar(t,()=>0);
    assert.equal(e.malha.count,n);
  }
});
test('geometria finita nos dois níveis de detalhe',()=>{
  for(const alto of [false,true]){
    chefe.detalhar(alto);
    let total=0;
    chefe.corpo.traverseVisible(o=>{
      if(!o.isMesh)return;
      for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite));
      const {count}=o.geometry.drawRange;
      assert.ok(count<=o.geometry.index.count&&count%3===0);
      total+=count/3;
    });
    assert.ok(total>0&&total<(alto?75000:50000));
  }
});

test('a Rainha inclina o corpo, alterna os braços e impulsiona a fumaça',()=>{
  const a=criarRainha(),c={x:0,z:0,giro:0,passo:0};
  a.posar(c,.8);
  const repouso=a.tronco.rotation.x;
  assert.equal(a.fumo.material.uniforms.marcha.value,0);
  c.passo=1;
  const ombros=()=>a.bracos.map(b=>b.ombro.rotation.x);
  a.posar(c,.8);
  assert.ok(a.tronco.rotation.x>repouso+.15);
  assert.equal(a.fumo.material.uniforms.marcha.value,1);
  const antes=ombros();
  assert.ok(antes[0]*antes[1]<0);
  a.posar(c,2.3);
  assert.ok(ombros().every((x,i)=>x*antes[i]<0));
  a.raiz.updateMatrixWorld(true);
  a.raiz.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  a.detalhar(true);
  const total=a.fumo.count;
  a.detalhar(false);
  assert.ok(a.fumo.count>0&&a.fumo.count<total);
});
