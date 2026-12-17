import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';

// O navegador usa a rota local do Three.js. No teste, use o mesmo pacote via Node.
const src=readFileSync(new URL('./guerreiro.js',import.meta.url),'utf8')
  .replace('./three.module.js',import.meta.resolve('three'));
const {criarDuelista}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const {raiz,pose,armas}=criarDuelista();
function direcoes(){
  raiz.updateMatrixWorld(true);
  return armas.map(arma=>new Vector3(0,1,0).transformDirection(arma.matrixWorld));
}
test('repouso com duas lâminas erguidas',()=>{
  pose(0,0,0,0,0);
  const pontas=direcoes();
  assert.equal(pontas.length,2);
  assert.ok(pontas.every(v=>v.y>.94));
});
test('guarda baixa com adagas opostas em toda a passada',()=>{
  for(const corrida of [0,1]){
    for(let i=0;i<=48;i++){
      pose(i/24,i*Math.PI/24,1,corrida,Math.sin(i/24));
      const [tras,frente]=direcoes();
      assert.ok(tras.z>.85&&frente.z<-.85);
      assert.ok(armas[0].getWorldPosition(new Vector3()).z>.4);
      assert.ok(armas[1].getWorldPosition(new Vector3()).z<-.4);
    }
  }
});
test('transformações válidas durante transição da guarda',()=>{
  for(let i=0;i<=24;i++){
    pose(i/60,.7,i/24,0,.64);
    raiz.updateMatrixWorld(true);
    raiz.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  }
});
test('transformações válidas e alcance frontal nos três golpes do combo',()=>{
  for(const combo of [0,1,2]){
    let minZ=Infinity;
    for(let i=0;i<=30;i++){
      const t=i/30;
      pose(t,.3,0,0,0,t,false,combo);
      raiz.updateMatrixWorld(true);
      raiz.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
      for(const arma of armas){
        const ponta=arma.localToWorld(new Vector3(0,1.2,0));
        if(ponta.z<minZ) minZ=ponta.z;
      }
    }
    assert.ok(minZ<-1.2,'lâmina deve avançar bem à frente no golpe '+combo);
  }
});

test('pele unificada com pesos válidos durante o golpe',()=>{
  const {raiz,pele,pose}=criarDuelista();
  pose(1,2,1,1,.1,.4,false,1);
  raiz.updateMatrixWorld(true);
  const {position,skinIndex,skinWeight}=pele.geometry.attributes;
  const ponto=new Vector3();
  let flexiveis=0;
  for(let i=0;i<position.count;i++){
    assert.ok(skinIndex.getX(i)<pele.skeleton.bones.length);
    assert.ok(skinIndex.getY(i)<pele.skeleton.bones.length);
    assert.ok(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)-1)<1e-6);
    if(skinWeight.getY(i)>0 && skinWeight.getY(i)<1) flexiveis++;
    pele.applyBoneTransform(i,ponto.fromBufferAttribute(position,i));
    assert.ok(Number.isFinite(ponto.lengthSq()));
  }
  assert.ok(flexiveis>0);
});

test('zoom distante simplifica os dois modelos e o zoom próximo restaura as faces',async()=>{
  const chefeSrc=readFileSync(new URL('./criaturas.js',import.meta.url),'utf8')
    .replace('./three.module.js',import.meta.resolve('three'));
  const {criarChefe}=await import('data:text/javascript;base64,'+Buffer.from(chefeSrc).toString('base64'));
  const chefe=criarChefe();
  chefe.posar({x:0,z:0,giro:0,passo:0,fase:0,curva:0},2.9);
  assert.equal(chefe.maos.length,2);
  for(const modelo of [criarDuelista(),chefe]){
    function triangulos(alto){
      modelo.detalhar(alto);
      let n=0;
      modelo.raiz.traverseVisible(o=>{
        if(!o.isMesh) return;
        const g=o.geometry;
        n+=Math.min(g.drawRange.count,g.index?.count??g.attributes.position.count)/3;
      });
      return n;
    }
    const perto=triangulos(true), longe=triangulos(false);
    assert.ok(longe>0 && longe<perto);
    assert.equal(triangulos(true),perto);
  }
});
