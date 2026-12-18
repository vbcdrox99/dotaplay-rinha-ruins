import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';

// O navegador usa a rota local do Three.js. No teste, use o mesmo pacote via Node.
const three=import.meta.resolve('three');
const codificar=src=>'data:text/javascript;base64,'+Buffer.from(src).toString('base64');
const atlas=codificar(readFileSync(new URL('./textura-ocaso.js',import.meta.url),'utf8')
  .replace('./three.module.js',three));
const atlasRosa=codificar(readFileSync(new URL('./textura-cerejeira.js',import.meta.url),'utf8')
  .replace('./three.module.js',three));
const src=readFileSync(new URL('./guerreiro.js',import.meta.url),'utf8')
  .replace('./three.module.js',three)
  .replace('./textura-ocaso.js',atlas)
  .replace('./textura-cerejeira.js',atlasRosa);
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

for(const nome of ['cerejeira','ocaso']) test(nome+' mantém pesos de pele válidos durante o golpe',()=>{
  const {raiz,pele,pose}=criarDuelista(nome);
  pose(1,2,1,1,.1,.4,false,1);
  raiz.updateMatrixWorld(true);
  const {position,skinIndex,skinWeight}=pele.geometry.attributes;
  const ponto=new Vector3();
  let flexiveis=0, bainha=0;
  for(let i=0;i<position.count;i++){
    assert.ok(skinIndex.getX(i)<pele.skeleton.bones.length);
    assert.ok(skinIndex.getY(i)<pele.skeleton.bones.length);
    assert.ok(skinIndex.getZ(i)<pele.skeleton.bones.length);
    assert.ok(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)+skinWeight.getZ(i)-1)<1e-6);
    if(skinWeight.getZ(i)>0) bainha++;
    if(skinWeight.getY(i)>0 && skinWeight.getY(i)<1) flexiveis++;
    pele.applyBoneTransform(i,ponto.fromBufferAttribute(position,i));
    assert.ok(Number.isFinite(ponto.lengthSq()));
  }
  assert.ok(flexiveis>0);
  if(nome==='ocaso') assert.ok(bainha>0);
});

test('Ninja do Ocaso usa a guarda e o combo dentro do orçamento de triângulos',()=>{
  const ocaso=criarDuelista('ocaso');
  const dianteira=new Vector3(), traseira=new Vector3();
  ocaso.pose(0,0,0,0,0);
  ocaso.raiz.updateMatrixWorld(true);
  for(const arma of ocaso.armas){
    const {base,ponta}=arma.userData.trajetoria;
    const punho=arma.localToWorld(base.clone());
    const fio=arma.localToWorld(ponta.clone());
    assert.ok(fio.y>0&&fio.y<punho.y-.30);
  }
  for(const corrida of [0,1]){
    ocaso.pose(1,1,1,corrida,.4);
    ocaso.raiz.updateMatrixWorld(true);
    dianteira.set(0,1,0).transformDirection(ocaso.armas[1].matrixWorld);
    traseira.set(0,1,0).transformDirection(ocaso.armas[0].matrixWorld);
    assert.ok(dianteira.z<-.85&&traseira.z>.85);
  }
  for(const combo of [0,1,2]){
    for(let i=0;i<=24;i++){
      ocaso.pose(1,1,0,0,0,i/24,false,combo);
      ocaso.raiz.updateMatrixWorld(true);
      ocaso.raiz.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
    }
  }
  ocaso.detalhar(true);
  const perto=ocaso.pele.geometry.drawRange;
  assert.ok(perto.count/3<=9500);
  const verticePerto=ocaso.pele.geometry.index.getX(perto.start);
  ocaso.detalhar(false);
  const longe=ocaso.pele.geometry.drawRange;
  assert.ok(longe.count/3<=6600);
  assert.notEqual(ocaso.pele.geometry.index.getX(longe.start),verticePerto);
  const {position,normal,skinWeight,uv,perfilUV}=ocaso.pele.geometry.attributes;
  assert.ok(position.array.every(Number.isFinite));
  assert.ok(normal.array.every(Number.isFinite));
  assert.ok(skinWeight.array.some(peso=>peso>0&&peso<1));
  assert.equal(uv.count,position.count);
  assert.ok(uv.array.every(valor=>valor>0&&valor<1));
  assert.equal(perfilUV.count,position.count);
  assert.ok(perfilUV.normalized);
  assert.ok(perfilUV.array.some((v,i)=>i%3===2 && v>0 && v<65535));
});

test('zoom distante simplifica os modelos e o zoom próximo restaura as faces',async()=>{
  const chefeSrc=readFileSync(new URL('./criaturas.js',import.meta.url),'utf8')
    .replace('./three.module.js',import.meta.resolve('three'));
  const {criarChefe}=await import('data:text/javascript;base64,'+Buffer.from(chefeSrc).toString('base64'));
  const chefe=criarChefe();
  chefe.posar({x:0,z:0,giro:0,passo:0,fase:0,curva:0},2.9);
  assert.equal(chefe.maos.length,2);
  for(const modelo of [criarDuelista(),criarDuelista('ocaso'),chefe]){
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
    if(modelo!==chefe) assert.ok(perto<=9500 && longe<=6600);
    assert.equal(triangulos(true),perto);
  }
});
