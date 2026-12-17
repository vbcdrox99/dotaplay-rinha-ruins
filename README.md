# Santuário do Eclipse

[Jogar no navegador](https://dotaplayrinha.vercel.app/) · [Examinar os chefes](https://dotaplayrinha.vercel.app/estudio?rainha)

Arena 3D experimental em Three.js. Use um navegador com WebGL 2, teclado e mouse.

| Controle | Ação |
| --- | --- |
| WASD | Andar |
| Shift | Correr |
| Espaço ou clique | Atacar |
| Roda do mouse | Zoom |
| R | Reiniciar |

Segure Shift + D para sair do pátio e atravessar o bosque. No estúdio, arraste para girar o modelo.

## Desenvolvimento

Com Node.js 22, execute `npm ci` e `npm start`. Abra http://127.0.0.1:5182/ para jogar. Execute `npm test` para conferir a movimentação e as animações.

## Publicação

`npm run build` gera os arquivos estáticos em `dist/`. A Vercel serve apenas essa pasta e resolve `/estudio` como `estudio.html`. Para incluir novos recursos, adicione-os ao mapa de rotas em `arquivos.js`.
