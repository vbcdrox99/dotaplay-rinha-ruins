# Mecânicas de combate

Este guia registra as regras do projeto. O Teste 17 está no arquivo de recuperação externo. Ele registra um estudo de velocidades e lançamento com personagens anteriores. As proteções e os efeitos abaixo são definições para desenvolvimento futuro. Para as habilidades vigentes, consulte o [guia da Sentinela](GUIA-DE-PRODUCAO/PERSONAGENS-E-HABILIDADES.md).

No Teste 17, P reinicia o duelo. O botão de troca alterna entre Cage e Nyra durante a luta. Olhar Fatal é a passiva de Nyra. Cada ataque básico e cada um dos três golpes do Salto Umbral têm 10% de chance independente de dobrar o dano físico antes da armadura.

## Atributos e ataque básico

Dota 2 é a referência principal para atributos e interações de combate. Força, agilidade e inteligência têm utilidade para todos. O atributo principal favorece o estilo natural do personagem. Itens de outros atributos devem continuar viáveis pelos recursos, defesas e efeitos que oferecem. A distribuição, o ganho por ponto e a relação com o dano de ataque serão ajustados ao ritmo de progressão do MMORPG.

Um clique de ataque em uma criatura válida inicia ataques básicos repetidos enquanto a ordem estiver ativa e o alvo estiver ao alcance. O personagem se orienta para o alvo a cada golpe.

### Modos de ataque básico propostos para teste

| Modo | Como começa | Após movimento ou habilidade | Quando o alvo morre |
| --- | --- | --- | --- |
| Manual | O jogador dá a ordem | Se a sequência foi interrompida, exige nova ordem | Para |
| Mesmo alvo (padrão sugerido) | O jogador dá a ordem | Retoma ao terminar a ação se o mesmo alvo continuar válido e ao alcance | Para |
| Automático | Pode iniciar sozinho contra um inimigo ao alcance | Retoma o alvo válido ao alcance ou busca outro | Pode atacar outro inimigo ao alcance |

No primeiro teste, a retomada não inicia perseguição. A ordem explícita de parar suspende o ataque em qualquer modo até nova ordem de ataque. Essas opções são independentes do modo AUTO das habilidades.

### Movimento e cancelamento

Uma nova ordem de movimento antes do disparo ou acerto corpo a corpo cancela a preparação do ataque básico. Depois desse ponto, o jogador pode encurtar a animação final (backswing) para se reposicionar. O projétil já lançado continua em voo. O movimento nunca antecipa o próximo ataque. Testar a retomada com clique e WASD, inclusive quando uma tecla já estava pressionada antes da ordem de ataque.

## Velocidades e lançamento

| Mecânica | Regra |
| --- | --- |
| Velocidade de projétil | Determina o tempo entre sair da arma e atingir o alvo. No teste, o tempo de voo é a distância no disparo dividida pela velocidade. A cadência dos ataques é independente. Heróis corpo a corpo não têm esse atributo. |
| Velocidade de movimento | A velocidade do herói determina quanto ele percorre por segundo. Quanto maior o valor, mais rápido corre. |
| Lançamento com preparação | O jogador pode cancelar antes da conclusão. Cancelar impede o efeito e o dano e preserva a recarga. No teste, a Nova de Vitríolo do Cage leva 1,6 s. |
| Lançamento instantâneo | A ação é executada na ativação, sem janela para cancelar a preparação. Se lançar um projétil, o impacto ainda depende do tempo de viagem. |

## Tipos de mira e ativação

| Tipo | Como o jogador usa | Exemplo |
| --- | --- | --- |
| Alvo direto (Target) | Seleciona uma unidade válida. | Salto Umbral da Nyra (E), até 12 m. |
| Ponto no chão | Escolhe uma posição. A habilidade pode usar esse ponto como destino, centro de área ou indicação de direção. | Poção do Cage (E). |
| Mira vetorial | Pressionar o botão esquerdo fixa o centro. Manter pressionado e arrastar define a orientação. Soltar lança a habilidade. O círculo inicial dá lugar à prévia da faixa durante o arraste. | Cortina Cáustica (R). Uma trajetória em zigue-zague é outra aplicação possível. |
| Sem alvo | A tecla ou o botão inicia a habilidade. Pode haver tempo de preparação. | Nova de Vitríolo (Q). |

Uma habilidade pode aceitar tanto unidade quanto ponto. Combine os componentes conforme a necessidade de cada habilidade. Defina as regras antes de produzir a animação.

- **Ativação.** A habilidade pode ser ativa, passiva, alternável, automática (autocast) ou permitir uma segunda ativação.
- **Execução.** Uma habilidade carregável pode variar conforme o tempo que o jogador segura o comando. Uma canalizada mantém a ação e pode produzir efeitos durante a canalização. Defina quais etapas o movimento interrompe e quando é possível cancelar a animação final sem desfazer a execução.
- **Efeito.** Um projétil pode viajar até o alvo e um efeito persistente pode continuar no mundo após o lançamento.
- **Limites.** Defina alcance, consumo de recursos, recarga individual e número de cargas quando aplicáveis.

### Seleção automática

O botão direito sobre o ícone ativa ou desativa o modo AUTO. Cada personagem tem uma única escolha, que pode ser substituída por outra. A automação é independente do tipo de mira.

No Teste 17, selecionar uma habilidade já pronta ou concluir sua recarga gera uma única ativação. Uma habilidade com mira aguarda a confirmação do jogador. Uma habilidade sem alvo começa a ser lançada. Esc cancela a tentativa sem repetir a seleção a cada quadro. O ícone continua marcado para a próxima recarga. A escolha é mantida ao trocar de herói durante a sessão.

## Efeitos positivos definidos

| Efeito | Regra |
| --- | --- |
| Poderosa | Impede efeitos poderosos, como atordoamento, veneno e enraizamento. O dano do golpe ainda é recebido. |
| Ultra poderosa | Pode ser ativada mesmo sob silêncio ou atordoamento e remove os efeitos poderosos já aplicados. |
| Barreira | Absorve dano até esgotar a capacidade do escudo. |
| Reflexão | Devolve ao lançador apenas habilidades que selecionam diretamente a unidade protegida como alvo. Ataques básicos, habilidades apontadas para o chão e acertos indiretos em área não são refletidos. |
| Roubo de vida | Recupera uma parte do dano causado como vida. |
| Aceleração | Aumenta a velocidade de movimento. |

Ainda falta decidir se a Ultra poderosa também previne novos efeitos após a remoção e se bloquear um veneno preserva algum dano periódico além do impacto inicial.

## Efeitos negativos definidos

| Efeito | Regra |
| --- | --- |
| Sono (Sleep) | O alvo dorme até o efeito terminar ou até sofrer um ataque. |
| Enraizamento (Root) | O alvo fica preso no lugar. Pode usar habilidades e atacar quem estiver ao alcance. |
| Corrente (Leash) | O alvo pode se mover dentro de um raio máximo em torno da âncora e usar habilidades. |
| Atordoamento (Stun) | Impede movimento, ataques e uso de habilidades. |
| Medo (Fear) | O alvo corre em uma direção aleatória que o afasta de quem aplicou o efeito. Não pode atacar nem usar habilidades. |
| Silêncio (Silence) | Impede apenas o uso de habilidades ativas. |
| Quebra (Break) | Desativa habilidades passivas. |
| Desarme (Disarm) | Impede apenas os ataques. |
| Lentidão de movimento (Slow) | Reduz a velocidade de movimento sem prender o alvo. |
| Lentidão de ataque (Attack Slow) | Aumenta o intervalo entre ataques sem alterar a velocidade dos projéteis. |
| Cegueira (Blind) | Faz os ataques básicos do alvo terem chance de errar. |
| Banimento (Banish) | Retira temporariamente o alvo do combate. |
| Forma etérea (Ethereal) | Torna o alvo imune a dano físico e impede que ele ataque. |

**Dano ao longo do tempo (DoT)** é o efeito periódico. **Dano por segundo (DPS)** é uma medida. Um veneno que causa 20 de dano a cada segundo durante 5 s tem 20 DPS e causa 100 de dano bruto no total.

## Outras mecânicas definidas

| Mecânica | Regra |
| --- | --- |
| Empurrão | Desloca o alvo para longe da origem do efeito. |
| Puxão | Atrai o alvo até um ponto determinado. |
| Redução de cura | Diminui a cura recebida. |
| Bloqueio de cura | Impede a recuperação de vida. |
| Vulnerabilidade | Aumenta o dano recebido. |
| Corrosão | Reduz a armadura. |
| Queima de mana | Remove mana do alvo. |
| Revelação | Permite enxergar inimigos invisíveis. |

## Dissipação (Dispel)

A dissipação remove efeitos já ativos. Cada efeito terá uma das três classificações abaixo.

| Classificação | Regra |
| --- | --- |
| Básica | A dissipação básica ou poderosa pode remover o efeito. |
| Poderosa | Somente a dissipação poderosa pode remover o efeito. |
| Indissipável | O efeito resiste aos dois níveis de dissipação. |

A classificação individual de cada efeito ainda será definida.

## Sugestões de Dota 2 para avaliar

Estas opções aguardam decisão. Os nomes das duas proteções e suas regras pertencem ao nosso projeto.

| Efeito ou ação | Possível uso |
| --- | --- |
| Provocação (Taunt) | Forçar o alvo a atacar uma unidade determinada. |
| Bloqueio de itens (Mute) | Impedir a ativação de itens, separadamente do silêncio. |
| Transformação (Hex) | Transformar o alvo em criatura lenta que não pode atacar, usar habilidades ou ativar itens. |

Referências de consulta na Liquipedia — [mecânicas](https://liquipedia.net/dota2/Mechanics), [controles](https://liquipedia.net/dota2/Disabling), [transformação](https://liquipedia.net/dota2/Hex), [provocação](https://liquipedia.net/dota2/Taunt), [forma etérea](https://liquipedia.net/dota2/Ethereal), [barreiras](https://liquipedia.net/dota2/Damage_Barrier) e [dissipação](https://liquipedia.net/dota2/Dispel).

