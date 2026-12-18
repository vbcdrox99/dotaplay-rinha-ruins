import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {criarMovimento} from './movimento.js';
import {criarCombate} from './combate.js';

const src=readFileSync(new URL('./guardiao.js',import.meta.url),'utf8')
  .replace('./three.module.js',import.meta.resolve('three'));
const {criarGuardiao}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));

test('os dois níveis do Guardião compartilham a textura e respeitam o orçamento de triângulos',()=>{
  const modelo=criarGuardiao(), g=modelo.pele.geometry;
  for(const atributo of Object.values(g.attributes)) assert.ok(atributo.array.every(Number.isFinite));
  assert.ok(g.attributes.uv.array.every(n=>n>=0 && n<=1));
  assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
  let inicio=0;
  for(const [alto,limite] of [[false,12000],[true,22000]]){
    modelo.detalhar(alto);
    const {start,count}=g.drawRange;
    assert.equal(start,inicio);
    assert.equal(count%3,0);
    assert.ok(count>0 && count/3<=limite);
    const pesos=g.attributes.skinWeight;
    const juntas=new Set();
    for(let i=start;i<start+count;i++){
      const v=g.index.getX(i);
      assert.ok(Math.abs(pesos.getX(v)+pesos.getY(v)-1)<1e-6);
      if(pesos.getY(v)>0 && pesos.getY(v)<1) juntas.add(g.attributes.skinIndex.getY(v));
    }
    assert.ok(juntas.size>=5,'os cotovelos, os joelhos e a faixa precisam de pesos graduais');
    inicio+=count;
  }
  assert.equal(inicio,g.index.count);
});

test('as articulações do Guardião permanecem estáveis na patrulha completa',()=>{
  const modelo=criarGuardiao(), combate=criarCombate(criarMovimento()), parado=new Set();
  for(let i=0;i<40*30;i++){
    combate.atualizar(1/30,parado);
    modelo.posar(combate.estado.chefe,combate.estado.tempo);
    modelo.raiz.updateMatrixWorld(true);
    for(const osso of modelo.pele.skeleton.bones){
      assert.ok(osso.matrixWorld.elements.every(Number.isFinite));
      assert.ok(osso.scale.y>.8 && osso.scale.y<1.1);
    }
  }
});
