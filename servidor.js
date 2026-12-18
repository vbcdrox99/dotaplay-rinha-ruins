import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

import { arquivos } from './arquivos.js';
const porta=Number(process.env.PORT??5182);
const tipos = {glb:'model/gltf-binary',html:'text/html', js:'text/javascript', css:'text/css', png:'image/png', jpg:'image/jpeg'};
createServer(async (req, res) => {
  const arquivo = arquivos.get(req.url.split('?')[0]);
  if (!arquivo) return res.writeHead(404).end();
  try {
    const dados = await readFile(new URL(arquivo, import.meta.url));
    res.writeHead(200, {'Content-Type': tipos[arquivo.split('.').pop()], 'Cache-Control':'no-cache'});
    res.end(dados);
  } catch {
    res.writeHead(500).end('Falha ao abrir ' + arquivo);
  }
}).listen(porta, '127.0.0.1', () => console.log(`Santuário do Eclipse em http://127.0.0.1:${porta}/`));
