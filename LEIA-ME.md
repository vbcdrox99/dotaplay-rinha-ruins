# Ancoragem · pasta oficial

Para continuar o projeto, consulte as [decisões](DIRECAO-DO-JOGO.md) e [onde retomar a conversa](PLANO.md#onde-retomar-a-conversa).

Para jogar no navegador, rode `npm ci` na primeira cópia e `npm run dev` na raiz. Abra o endereço local exibido no terminal. Para jogar offline, rode `npm run build` e abra a [entrada dos laboratórios](index.html) em um navegador com WebGL 2. Os dois mapas usam a Sentinela, a ninja robótica.

| O que você quer mudar | Onde começar |
|---|---|
| Primeira decisão, ordem dos testes e critérios para avançar | [Plano do jogo](PLANO.md) |
| Regras de combate e estudos anteriores | [Mecânicas de combate](MECANICAS-DE-COMBATE.md) |
| Preparar uma cópia e dividir alterações entre duas pessoas e suas IAs | [Trabalho em dupla](SANDBOX.md#trabalho-em-dupla) |
| Gruta, água e colosso | [cliente/mapas/gruta-do-colosso](cliente/mapas/gruta-do-colosso/src/main.ts) |
| Maré Cinza, materiais e atmosfera | [cliente/mapas/mare-cinza](cliente/mapas/mare-cinza/src/main.ts) |
| Modelo, rig e locomoção da Sentinela | [synthetic.ts](cliente/personagens/sentinela/synthetic.ts) e [cageAnimator.ts](cliente/personagens/sentinela/cageAnimator.ts) |
| Teclas, mira e seleção de alvo | [skills.ts](cliente/personagens/sentinela/skills.ts) |
| Poses, duração e acertos | [axe.ts](cliente/personagens/sentinela/axe.ts), [vidMotion.ts](cliente/personagens/sentinela/vidMotion.ts) e [echo.ts](cliente/personagens/sentinela/echo.ts) |
| Efeitos, estilo Comic e áudio | [amberFX.ts](cliente/personagens/sentinela/amberFX.ts), [comicFX.ts](cliente/personagens/sentinela/comicFX.ts) e [comicSound.ts](cliente/personagens/sentinela/comicSound.ts) |
| Direção artística e criação de conteúdo | [Guia de produção](GUIA-DE-PRODUCAO/LEIA-ME.md) |
| Da ideia ao golpe jogável | [Guia de criação de habilidades com botões de copiar](GUIA-DE-PRODUCAO/Habilidades.html) |
| Compilação, comandos e estrutura futura | [SANDBOX.md](SANDBOX.md) |

O código da Sentinela fica em um único lugar. Os mapas integram o personagem pelo adaptador de terreno. O arquivo HTML em `jogar/` é gerado pela compilação.

As versões de recuperação ficam na pasta `Arquivo-Ancoragem-antes-da-organizacao` na Área de Trabalho.
