# Ancoragem · do primeiro combate ao lançamento

**Etapa atual — 0, pré-produção.** A dupla decide quando avançar. As decisões estão na [direção](DIRECAO-DO-JOGO.md) e nas [regras de combate](MECANICAS-DE-COMBATE.md). Os laboratórios são estudos jogáveis. O roteiro abaixo descreve trabalho futuro.

## Onde retomar a conversa

**Próxima decisão — quem o jogador controla?** Conferir a [lore](GUIA-DE-PRODUCAO/IDENTIDADE-VISUAL.md) com a dupla. Há protagonistas jogáveis já escritos ou o jogador cria alguém de uma linhagem do mundo? Definir primeiro uma identidade, sua arma e o desafio de dominá-la. Os cinco perfis discutidos (mago, assassino, atirador, guerreiro e guardião) foram exemplos, sem compromisso com classes, nomes ou quantidade.

| Quando | O que falta decidir ou validar |
|---|---|
| Primeiro personagem | Quanto do dano vem de ataques básicos ou habilidades? Isso muda conforme a construção escolhida? Até onde equipamentos podem mudar a função do personagem? |
| Teste de combate | Comparar WASD e clique, [retomada do ataque](MECANICAS-DE-COMBATE.md#modos-de-ataque-básico-propostos-para-teste), perseguição, tecla de parada e exceções para atacar em movimento. Validar o cancelamento sem ganho de cadência. |
| Progressão | Definir ganho por nível, fórmulas dos atributos, espaços físicos e livres, restrições e peso do equipamento frente à execução em PvE e PvP. |
| Criaturas | Testar sinais na barra de vida, níveis visíveis e escalonamento. Medir a duração dos encontros conforme a [referência de dificuldade](DIRECAO-DO-JOGO.md#criaturas-e-dificuldade). |
| Mundo e rede | Validar plataforma, arquitetura do servidor, persistência, lotação, carregamento de regiões e limites de desempenho. Três mapas grandes foram uma hipótese. |

## 0 · Definir a experiência que vale repetir

Partam das [prioridades e da descoberta gradual](DIRECAO-DO-JOGO.md#experiência-do-jogador). Cada pessoa descreve a mesma situação em poucas linhas. Vocês encontram uma criatura preparando um golpe perigoso. O que cada um percebe, faz e ganha com a vitória? O que mudaria na segunda tentativa? Comparem as respostas e escolham uma versão.

No primeiro teste, observem alguém que nunca jogou, sem dar dicas. Comparem várias tentativas com o mesmo equipamento. Registrem onde hesitou, o que mudou espontaneamente e como isso afetou a luta. Perguntem o que percebeu só depois. Quando houver recompensas, observem se a pessoa passa a usá-las de outra forma ao longo dos encontros. Na primeira aventura, observem se identifica para onde quer ir e o que despertou seu interesse.

| Decisão da dupla | Hipótese para o primeiro teste | O que muda se a resposta for outra |
|---|---|---|
| Qual é a principal decisão durante a luta? | Escolher entre concluir um golpe preparado ou cancelar para sair do perigo | Se predominar a construção do personagem, testar cedo duas combinações contra o mesmo inimigo |
| O que o segundo jogador acrescenta? | PvE cooperativo. Um interrompe o inimigo para o outro concluir o golpe | Se disputa territorial for central, incluir adversários humanos no primeiro teste de rede e definir aliados, alvos e vitória |
| O que persiste entre sessões? | Uma escolha de melhoria que muda a próxima luta | Se a identidade vier de uma classe fixa, testar uma escolha dentro da classe antes de desenhar troca de equipamentos |
| Onde o jogo precisa rodar e quantos precisam lutar juntos? | Usar o cliente atual no PC para experimentar com dois jogadores | Se multidões forem essenciais, definir a lotação do encontro, máquina de referência e limites de latência e tempo de quadro antes de produzir mapas |

Para comparar WASD e clique, repitam o mesmo encontro com o mesmo alcance, câmera e velocidade. Testem entrar em alcance, atacar, sair de um golpe anunciado, contornar um obstáculo e voltar a atacar. Alternem a ordem dos controles entre jogadores. Observem ataques cancelados sem querer, perseguições involuntárias e dificuldade para mirar enquanto se movem. Preservem os [controles dos laboratórios](SANDBOX.md#comandos-dos-laboratórios).

Para MU e Aika, cada pessoa traga uma lembrança concreta do que a fazia voltar no dia seguinte. Para Aion 2, anotem o que observaram e o que ainda precisam experimentar. Escolham uma única hipótese de retorno. A referência visual continua no [guia](GUIA-DE-PRODUCAO/IDENTIDADE-VISUAL.md).

## Ordem proposta

| Etapa | Menor entrega | Quando avançar |
|---|---|---|
| 1 · Combate local | Arena simples, peças provisórias, ataque básico, golpe preparado, inimigo que avisa antes de atacar e reinício rápido | É possível vencer pelo básico. Adaptar a ação ao sinal da criatura traz vantagem observável sobre repetir ataques sem reagir. Testar cancelamento antes do impacto, acerto único e recarga conforme as regras. Repetir com taxas de quadros diferentes |
| 2 · Dois jogadores | Mesma luta em dois clientes e um servidor local. Acrescentar a interação escolhida na etapa 0 | Com atraso simulado e comandos simultâneos, os dois concordam sobre vida, interrupção e morte. Reconectar recupera o estado correto. Medir também em conexão real antes de ampliar |
| 3 · Motivo para voltar | Uma recompensa, duas escolhas de melhoria, nova luta e salvamento | A escolha muda uma decisão do jogador. Reiniciar o servidor e repetir a entrega mantém a escolha sem duplicar a recompensa |
| 4 · Primeira aventura | Um trecho da lore vira uma missão curta com saída, encontro em área compartilhada, pequena instância e retorno | Uma dupla externa completa o percurso sem orientação. Outro grupo não interfere na instância. Medir tempo de produção e desempenho no hardware escolhido |
| 5 · Viabilidade e escopo | Testar a lotação escolhida, preparar um segundo encontro usando as mesmas regras e estimar custo de operação | Separar carga simulada de sessões reais. Definir o que cabe no lançamento pelo custo medido de criar, testar e manter cada encontro. Reduzir o escopo se necessário |
| 6 · Alfa fechada | Conteúdo essencial, contas de teste, progressão, registros de falhas e recuperação de dados | Jogadores voltam por vontade própria e explicam por quê. A dupla consegue diagnosticar falhas e restaurar uma cópia de segurança em ambiente separado |
| 7 · Beta e lançamento gradual | Validar distribuição, atualização, privacidade, moderação, suporte e operação com grupos crescentes | Ensaiar reversão de versão e migração de dados. Abrir por lotes dentro da capacidade medida, acompanhar falhas e interromper a expansão se os limites forem excedidos |

## Desempenho desde o primeiro teste

Na etapa 1, registrem tempo de quadro e picos ao deslocar a câmera. Na etapa 2, registrem separadamente a latência de ida e volta, a variação do atraso e o tempo que o servidor leva para atualizar a luta. Na etapa 4, repitam uma travessia de região pela primeira vez e com recursos já carregados. Anotem máquina, conexão, quantidade de jogadores e criaturas e se a carga foi real ou simulada. Sigam o [protocolo de comparação](SANDBOX.md#comandos-dos-laboratórios).

## Primeira divisão de trabalho

Uma pessoa cuida da regra e dos testes. A outra cuida dos comandos, da câmera e dos sinais de perigo. Antes de trabalhar em paralelo, desenhem juntos a sequência de iniciar, cancelar e acertar. Troquem de papel na revisão pelo [fluxo da dupla](SANDBOX.md#trabalho-em-dupla).

Para a etapa 1, a sugestão é calcular a luta em passos de tempo fixos, sem depender de Three.js, do navegador ou da duração de uma animação. O cliente apresenta o resultado. Na etapa 2, o servidor recebe intenções, valida as ações e decide o resultado usando as mesmas regras. Comecem com um processo de servidor. Escolham infraestrutura e armazenamento conforme os testes exigirem.

Preservem os [laboratórios](DIRECAO-DO-JOGO.md). Usem a [estrutura existente](SANDBOX.md#estrutura-do-mmorpg) e criem arquivos só na etapa correspondente. Adiem o catálogo de classes, o mundo inteiro e a economia completa até validar o motivo para repetir a aventura.
