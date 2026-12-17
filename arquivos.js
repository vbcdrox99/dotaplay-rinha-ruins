export const arquivos = new Map([
  ['/rainha-poses.png','rainha-poses.png'],
  ['/estudio','estudio.html'],['/estudio.js','estudio.js'],
  ['/almirante-poses.png','almirante-poses.png'],
  ['/vale.png','vale.png'],
  ['/', 'index.html'], ['/cena.js', 'cena.js'], ['/estilo.css', 'estilo.css'],
  ['/referencia.png', 'referencia.png'], ['/formas.js', 'formas.js'],
  ['/materiais.js', 'materiais.js'],
  ['/luz.js', 'luz.js'],
  ['/atmosfera.js', 'atmosfera.js'], ['/vegetacao.js', 'vegetacao.js'],
  ['/jogador.js', 'jogador.js'], ['/guerreiro.js', 'guerreiro.js'], ['/movimento.js', 'movimento.js'],
  ['/criaturas.js','criaturas.js'], ['/combate.js','combate.js'],
  ['/vfx-runa.jpg','vfx-runa.jpg'], ['/vfx-impacto.jpg','vfx-impacto.jpg'], ['/vfx-corte.jpg','vfx-corte.jpg'],

  ...['three.module.js', 'three.core.js'].map(nome => ['/' + nome, 'node_modules/three/build/' + nome])
]);
