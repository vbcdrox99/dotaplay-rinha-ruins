import { copyFile, mkdir } from 'node:fs/promises';
import { arquivos } from './arquivos.js';

// A Vercel serve index.html em / e estudio.html em /estudio (cleanUrls).
const destino = new URL('./dist/', import.meta.url);
await mkdir(destino, { recursive: true });
for (const [rota, fonte] of arquivos) {
  const nome = fonte.endsWith('.html') ? fonte : rota.slice(1);
  await copyFile(new URL(fonte, import.meta.url), new URL(nome, destino));
}
await copyFile(new URL('./node_modules/three/LICENSE', import.meta.url),
  new URL('three-LICENSE.txt', destino));
console.log(`Arena e estúdio prontos em dist/ (${arquivos.size} arquivos e licença do Three.js).`);
