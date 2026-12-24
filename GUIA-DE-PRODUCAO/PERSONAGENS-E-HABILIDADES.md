# Personagens e habilidades · Ancoragem

[Identidade visual](IDENTIDADE-VISUAL.md) · [Regras de combate](../MECANICAS-DE-COMBATE.md) · [Gruta do Colosso](../jogar/Gruta.html)

## Como adaptar uma referência

Preserve a intenção do autor, os pontos de apoio, o peso, a silhueta e os gestos característicos. Traduza a referência para o realismo estilizado do universo. Compare primeiro na câmera isométrica e em miniatura, depois na inspeção. Registre as escolhas específicas de cada personagem. A paleta e os tempos abaixo são um estudo da Sentinela.

## P1 · Escultura

Cruze frente, perfil e costas. Defina escala, volumes, juntas, alcance e centro de massa. Confirme em Clay se as mãos alcançam os pontos de empunhadura e se as peças móveis têm espaço. Reserve geometria para recortes visíveis durante o jogo. Para heróis desta família, trabalhe com 12–15 mil triângulos completos por modelo próximo, incluindo arma. A Sentinela soma 13.984. Teste a população prevista com materiais e animações representativos antes de fechar o orçamento da cena.

## P2 · Materiais e pintura

Trave a forma do P1. Agrupe valores grandes, depois pinte segundo as facetas, fibras, juntas e direção de desgaste. Diferencie metal, revestimento, tecido e borracha sob a mesma luz. Inspecione dia, entardecer, noite e costas sobre o terreno. Na Sentinela a máscara e os cabos marfim recortam o conjunto grafite. O cobre liga arma e torso. Esta versão usa cor por vértice, rugosidade, metalicidade, emissão seletiva e variação procedural local.

## P3 · Rig e acabamento

- Fixe os pivôs em metros e guarde pontos de conexão para mãos, arma e efeitos. Agrupe partes rígidas por articulação. Use pesos de deformação nas superfícies flexíveis que precisarem deles.
- Construa a guarda com pés escalonados, tornozelos compensados, joelhos flexionados, respiração e transferência de peso. Observe a sola durante um ciclo completo.
- Em armas pesadas, ensaie o perfil com gravidade e inércia. Na Sentinela a mão direita fecha no cabo, o cotovelo acompanha o tronco e o gume fica baixo atrás do quadril. Teste a inércia secundária em giros e paradas. Cabelo, cabos, tecidos e acessórios acompanham com atraso, ultrapassam o repouso e assentam conforme o peso e a rigidez, sem atravessar o corpo.
- Confira partida, freada, giro, corrida, ataque, interrupção e retorno. Registre cada versão, contagem, perfil, custo medido e pendências.

[Geometria](../cliente/personagens/sentinela/synthetic.ts) · [Animação](../cliente/personagens/sentinela/cageAnimator.ts)

## Habilidades · estudo de coreografia e VFX

[Da ideia ao jogo, com pedidos prontos para poses, vídeo e implementação](Habilidades.html)

Comece por poses de preparação, ação, contato e recuperação. Fixe quando é possível cancelar, quando começa a recarga, onde o golpe pode acertar e quando a arma volta à mão. O alvo reage apenas quando recebe dano. Preserve a prioridade do aviso de perigo, do avatar e da ação própria.

Use trajetória, arma, colisão e oclusão em 3D. Desenhe a energia como pinceladas afiladas em fitas 3D com uma borda clara, corpo colorido, falhas e um eco fino. Verifique a projeção de perfil. Ajuste a inclinação visual sem mudar o alcance lógico. Separe golpes por ritmo, direção e silhueta. Reserve o brilho máximo para o instante de compromisso ou contato. Evite uma camada de brilho global que apague o piso.

### Teste de ritmo para toda habilidade nova

Prepare sempre três versões jogáveis do mesmo golpe. Escolha o tempo médio pelo peso da arma, pela função da habilidade e pela leitura da preparação, do contato e da recuperação. A partir dele, experimente uma versão um pouco mais rápida e outra um pouco mais lenta. Escolha o intervalo para cada caso, sem fixação de segundos ou percentuais universais.

Compare na mesma câmera e no mesmo alvo. Mantenha coreografia, cores, alcance e dano. Sincronize poses, efeitos, janela de cancelamento, acertos e reação do alvo em cada ritmo. Registre a duração escolhida e use apenas ela ao testar cores.

### Identidade dos efeitos

Compare as habilidades com a mesma cor e câmera. Reconheça cada uma pelo gesto de preparação, pela trajetória e pela resposta no contato. Use os [estudos de laboratório](../DIRECAO-DO-JOGO.md) para avaliar a qualidade. Escolha formas, materiais e ritmo próprios do novo personagem.

- Eclipse Âmbar inicia com um selo circular e eletricidade. Arcos luminosos giram entre as chamas no fim.
- Queda Astral concentra o impulso nos pés. Durante o salto, o círculo de energia se abre até o limite do golpe. No pouso, chamas breves acompanham a elevação de placas irregulares do piso e pequenas lascas.
- Eco Fantasma deixa silhuetas na partida e na chegada. O X se quebra em estilhaços no alvo. Interrompa o rastro do machado durante o teleporte.

### P10.14 · Assinatura da Sentinela

O Eclipse Âmbar original mantém o jade. A tecla 4 é a referência de âmbar e marfim para a Queda Astral e o Eco Fantasma. Diferencie os golpes pelo movimento e pelo contato. Na Queda, a luz percorre as fissuras e se apaga antes de as pedras assentarem. No Eco, acompanha os cortes e se parte com o X. Preserve o vermelho de mira inválida.

| Tecla | Habilidade | Duração aprovada | Uso |
|---|---|---|---|
| 1 ou F | Eclipse Âmbar | 2 s | Avanço e corte |
| 2 | Queda Astral | 1,5 s | Clique no piso |
| 3 | Eco Fantasma | 1,9 s | Clique no boneco ou na placa de vida |
| 4 | Eclipse Âmbar Comic | 2 s | Estudo visual e sonoro da tecla 1 |
| 5 | Zênite Invertido | 3,2 s por padrão | As pedras sobem e o piso se rompe na queda |
| 6 | Colapso de Dupla Fenda | 3,6 s por padrão | A ruptura percorre a fenda e converge no alvo |

Compare as teclas 1 e 4 com R entre ensaios. Ambas usam as mesmas poses, o mesmo alcance e os contatos de 30 e 80 pontos. Na Comic, observe a lâmina durante o giro e a silhueta no impacto.

Na tecla 4, um fio de marfim acompanha o crescente do primeiro corte. Duas espirais convergem na descida. Cada contato solta faíscas direcionais e a pancada final abre um arco rente ao piso, com chamas breves e fissuras quentes.

Na tecla 3, clique no alvo ou na placa de vida. Silhuetas com contorno quente marcam o teleporte. Um arco horizontal abre o combo, dois cortes diagonais formam o X e o golpe vertical rompe a marca em quatro direções. Os quatro acertos causam 20, 25, 25 e 40 pontos de dano. O alcance de seleção é de 16 m.

Somente a tecla 4 testa o som do MP4 277cb5e7. Os recortes da carga, varredura, subida e pancada têm entradas independentes. Os sons de corte e impacto começam antes do contato para que o pico coincida com a batida. Esc durante a preparação interrompe o som. [Sincronização](../cliente/personagens/sentinela/comicSound.ts)
