# Desenvolvimento local

## Trabalho em dupla

O [repositório oficial](https://github.com/vbcdrox99/dotaplay-rinha-ruins) usa `master`. Edite os fontes na raiz do clone. A Vercel serve a versão publicada em `public/index.html`, separada da entrada local em `index.html`. Os HTMLs de `jogar/` são gerados localmente.

Se a IA não ler instruções automaticamente, comece com “Leia AGENTS.md na raiz e siga os links relevantes antes de alterar arquivos”.

1. Cada pessoa trabalha no próprio clone. Atualizar a página publicada é uma tarefa separada do desenvolvimento dos fontes.
2. Combinem o objetivo, quem edita quais arquivos e como reproduzir o resultado. Partam da principal atualizada, uma branch por mudança. Se ambos precisam mudar a mesma regra ou mensagem de rede, acertem o formato e integrem essa parte primeiro.
3. Antes de editar, confira `git status --short`. Preserve alterações alheias. Ao mudar código, rode `npm run build` na raiz. Se afetar os laboratórios, rode também `npm run test:browser`. Para regras novas, inclua um teste reproduzível da regra. O build atual verifica só o cliente. Inclua o código compartilhado e o servidor na verificação quando surgirem.
4. Revise o diff e selecione os arquivos pelo nome. No pedido de revisão, informe objetivo, passos para testar, resultado esperado, testes executados e pendências. A outra pessoa testa e revisa antes de integrar. Se mudar uma decisão, atualize a fonte indicada no índice no mesmo patch.

## Comandos dos laboratórios

Use Node.js 22.14 ou compatível. Execute os comandos a partir da raiz.

- `npm ci` instala as dependências do arquivo de versões.
- `npm run dev` inicia o Vite. Para editar com recarga, abra `/cliente/mapas/gruta-do-colosso/` ou `/cliente/mapas/mare-cinza/`.
- `npm run build` verifica TypeScript e regenera os dois HTMLs autônomos em `jogar/`.
- `npm run test:browser` verifica a abertura dos mapas e as seis teclas no Chrome. Configure `CHROME_PATH` quando necessário.

WASD ou botão direito movem, Shift corre, roda muda o zoom, Tab inspeciona e N muda a luz. Na Gruta, R volta ao início e P alterna o panorama. Na Maré Cinza, use os controles de laboratório para navegar entre as etapas do mesmo mapa. As habilidades ficam disponíveis na etapa final.

| Tecla | Ação |
|---|---|
| 1 ou F | Eclipse Âmbar |
| 2 | Queda Astral, depois clique no chão |
| 3 | Eco Fantasma, depois clique no alvo ou na placa de vida |
| 4 | Eclipse Âmbar Comic, com som |
| 5 | Zênite Invertido |
| 6 | Colapso de Dupla Fenda |
| Esc | Cancela a mira, a seleção ou a preparação |

Para medir desempenho, use a mesma câmera, resolução e qualidade em cada comparação. A contagem de triângulos é informação separada do tempo de quadro. A meta na RX 580 exige ensaio na placa.

## Estrutura do MMORPG

| Pasta | Responsabilidade |
|---|---|
| `cliente/mapas/` | Fontes dos dois laboratórios, câmera, navegação e renderização |
| `cliente/personagens/` | Modelo, rig, animações, áudio e habilidades da Sentinela |
| `conteudo/mundo/`, `conteudo/instancias/` | Zonas futuras, conexões e masmorras |
| `conteudo/criaturas/`, `conteudo/missoes/` | Inimigos, NPCs e dados de missões |
| `conteudo/itens/`, `conteudo/progressao/`, `conteudo/economia/` | Equipamentos, níveis, recompensas e comércio |
| `conteudo/social/` | Grupos, guildas e outros dados sociais |
| `servidor/` | Área reservada para sessões, persistência e regras de jogo |
| `compartilhado/` | Área reservada para tipos, protocolos e regras comuns ao cliente e ao servidor |
| `ferramentas/` e `jogar/` | Compilação, validação e HTMLs para jogar |

As áreas reservadas estão vazias. Adicione arquivos nelas quando o sistema entrar no projeto.
