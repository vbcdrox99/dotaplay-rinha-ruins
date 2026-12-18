# Guia de arte 3D do Santuário do Eclipse

Usamos Three.js, câmera ARPG elevada e fixa, personagens articulados em tempo real e texturas pintadas. O critério de aprovação é a leitura durante o jogo. Verifique se dá para reconhecer a criatura, a direção do movimento e a preparação de um ataque no zoom habitual, sob chuva e em movimento.

## Fluxo para cada personagem

1. **Reunir as vistas.** Pedir frente, costas e perfil com a mesma escala, pose e iluminação difusa. Quando houver assimetria, incluir os dois perfis. Para a câmera alta, uma vista de cima ou três quartos elevada ajuda a resolver ombros, cabeça, costas e armas. Evitar sombras duras, fundo detalhado e efeitos sobre o corpo. Guardar a referência original.
2. **Modelar a silhueta.** Construir seções transversais, volumes e curvas com `BufferGeometry`. Conferir proporções sobre a referência e na câmera do jogo. Reservar vértices para rosto, mãos, contorno, placas salientes e articulações. Marcas, costuras e arranhões podem ficar na pintura.
3. **Projetar a pintura.** Marcar os limites de cada vista em pixels e convertê-los em UV. Duplicar os vértices onde muda a região da imagem para evitar que a interpolação atravesse o fundo. Cobrir juntas sob peças naturais do traje ou misturar as duas projeções na borda. Verificar se detalhes modelados, como fivelas, aparecem duplicados na pintura.
4. **Preparar os materiais.** Começar pela cor base (albedo), reduzindo sombras pintadas quando conflitarem com a luz dinâmica. Separar osso, pele, tecido e metal com parâmetros por vértice e máscaras por pixel. Usar cor sRGB para pintura e emissão colorida. Ler dados de normal, rugosidade, metalicidade e oclusão em espaço linear. Testar luz branca neutra e depois o ambiente da arena.
5. **Escolher o relevo.** Com uma imagem, estimar normais e cavidades com contraste local e conferir os relevos invertidos. Quando existir geometria de alta resolução, projetar os detalhes dela na versão leve por baking. Gerar normais tangentes, oclusão por raios e curvatura para desgaste. Conservar saliências importantes na silhueta. A malha detalhada pode ficar só na ferramenta de preparação.
6. **Articular.** Definir pivôs e pose de ligação, criar `SkinnedMesh` e distribuir pesos suaves nas juntas. A soma dos pesos de cada vértice deve ser 1. Manter as partes rígidas, como dentes, ligadas ao osso correspondente. Testar a flexão máxima.
7. **Otimizar por tamanho na tela.** Criar níveis de detalhe (LOD) compartilhando materiais. Usar a altura projetada no alvo de renderização e limiares diferentes na ida e na volta. Simplificar a sombra. Medir primeiro e reduzir até a última versão cuja perda seja imperceptível à distância de uso.
8. **Validar.** Comparar capturas com a mesma câmera, pose, luz e resolução. Repetir com movimento, curvas e luz lateral. Examinar emendas, apoio no piso, transparência, brilho, deformação, sombras e trocas de LOD. Salvar as medições e atualizar este guia quando uma escolha mudar.

### Orçamentos iniciais por modelo

| Categoria | Perto | Médio | Distante |
| --- | ---: | ---: | ---: |
| Herói | 15.000 | 8.000 | 4.000 |
| Boss grande | 22.000 | 12.000 | 6.000 |
| Mini boss | 12.000 | 6.000 | 3.000 |
| Monstro comum | 5.000 | 2.500 | 1.000 |
| Monstro pequeno | 2.500 | 1.200 | 500 |
| NPC | 6.000 | 3.000 | 1.500 |

São valores para começar os testes. Ajustar de acordo com a quantidade simultânea, a complexidade da silhueta e o desempenho medido. O Guardião usa dois níveis.

## Animação

- Criar esqueletos reutilizáveis por anatomia. Usar poses e rotações FK para gestos, ataques e arcos expressivos. Misturar repouso, marcha e corrida com transições suaves e fases de apoio compatíveis.
- Para pés ou punhos, guardar o ponto de apoio em coordenadas do mundo. Interpolar cada passada por um arco e usar cinemática inversa (IK) para posicionar joelho ou cotovelo. Coordenar deslocamento, comprimento da passada e tempo de contato. Conferir curvas e retomada após pausa.
- Adicionar respiração, direção do olhar e inclinação sobre o movimento base. Usar atraso de fase ou molas amortecidas em capa, cabelo e pingentes. Limitar amplitude e reiniciar o estado ao teletransportar.
- Nos ataques, marcar preparação, impacto e recuperação. Ajustar a trajetória ao alvo dentro do alcance da animação (motion warping). Sincronizar dano, rastro, som e luz com o mesmo instante de impacto.

## Habilidades e efeitos

| Necessidade | Técnica a testar |
| --- | --- |
| Corte de lâmina | Fita com histórico da ponta e da base da arma, largura e opacidade por idade |
| Runa ou energia | Máscara emissiva, UV animado, Fresnel e brilho seletivo |
| Explosão, fogo ou fumaça | Sequência pré-renderizada em atlas (flipbook), partículas e luz curta |
| Onda, escudo ou portal | Malha simples com shader, ruído e distorção localizada |
| Impacto no chão | Decal temporário, partículas reutilizadas e sombra de contato |
| Desintegração | Dissolução por ruído com borda emissiva |

Limitar a área de transparências sobrepostas (overdraw). Reutilizar partículas e materiais. Para grandes quantidades, avaliar instâncias animadas na GPU. Desenhar a área de perigo com contraste suficiente sobre qualquer piso.

## Cenário e vegetação

- Organizar o mapa por setores (chunks). Agrupar peças estáticas por setor e material. Descartar objetos fora da câmera e carregar regiões vizinhas antes de chegar à borda.
- Construir módulos com encaixes e escala comuns. Usar faixas de textura reutilizáveis (trim sheets) para frisos e bordas, atlas para pequenos objetos e instâncias para peças repetidas.
- Misturar pedra, terra, água e musgo com máscaras ou cores por vértice. Variar desgaste, tom e rotação com sementes reproduzíveis. Usar decals em rachaduras e marcas específicas.
- Manter troncos e galhos principais em 3D. Agrupar folhas em planos recortados, animar o vento pelo peso de cada vértice e testar imagens pré-renderizadas (impostores) na distância. Usar camadas com paralaxe para céu e montanhas inacessíveis.

## Luz, sombra, reflexos e atmosfera

| Área | Método |
| --- | --- |
| Luz ambiente | Panorama de iluminação (IBL) filtrado por rugosidade com PMREM. Ajustar por região e testar reflexos em metais |
| Cenário fixo | Pré-calcular oclusão e iluminação indireta em textura ou vértices. Testar sondas de luz para os atores móveis |
| Sombras | Reaproveitar mapas estáticos por setor, atualizar a sombra móvel e reforçar contatos com o piso. Avaliar SSAO ou GTAO em resolução reduzida |
| Chuva e poças | Mascarar umidade e rugosidade por superfície. Usar reflexão planar reduzida nas poças, ondulações animadas e gotas próximas à câmera |
| Rios | Mapas de direção da corrente (flow maps) e suavização do encontro com as margens pela profundidade |
| Atmosfera | Névoa por altura e distância, fachos de luz localizados, poeira, cinzas e nuvens em camadas |
| Cor final | Definir exposição e mapeamento de tons antes do bloom. Ajustar a paleta com LUT por região e verificar pontos estourados no piso e nas magias |

Paletas iniciais para testar — azul e âmbar no Santuário, verde e violeta na floresta, cinza azulado e ouro nas ruínas, oliva e luz espectral no pântano, vermelho e laranja no inferno, azul glacial e dourado na neve.

## Desempenho e decisão

Usar um percurso repetível e aquecer o jogo antes de medir. Trocar uma variável de cada vez. Registrar dispositivo, resolução interna, zoom, número de atores, chuva, FPS, tempo de quadro mediano e percentil 95. Para 60 FPS o orçamento é 16,7 ms por quadro e para 30 FPS é 33,3 ms.

Somar as chamadas de desenho e os triângulos de todas as passagens, incluindo sombras e reflexos. Medir memória de textura com mipmaps, tempo de carregamento e custo dos shaders. Um JPEG pequeno pode ocupar muita memória na GPU. Para conteúdos grandes, testar KTX2/Basis com o transcodificador local e verificar a qualidade dos mapas de dados. Comparar no PC e em celular físico.

## Registro do Guardião de Marfim

| Medida | Versão anterior | Versão atual |
| --- | ---: | ---: |
| Triângulos no nível alto | 28.620 | 21.876 |
| Triângulos no nível leve e na passagem de sombra | 11.898 | 10.706 |

- [Modelo e material](guardiao.js) usam o [sheet de 2720 × 1530](guardiao.jpg), projeções frontal, lateral e traseira, mistura nas laterais, iluminação ambiental sintética do pátio e parâmetros PBR por superfície. Os elos dos antebraços têm seção simplificada de perto e ficam na pintura de longe.
- [Gerador local](ferramentas/marfim.mjs) produz [um mapa de 1360 × 765](guardiao-material.png). RG guardam a inclinação da normal, B a oclusão estimada e A a variação de rugosidade. A resposta metálica combina o tipo da peça com uma estimativa de bronze. Os dados vêm da pintura. O baking a partir de uma escultura de alta resolução continua como experimento futuro.
- [Marcha](combate.js) com quatro apoios, IK no modelo, pesos graduais nos cotovelos, joelhos e faixa, e movimento secundário dos pingentes. [Seleção de detalhe](jogador.js) pelo diâmetro projetado, com troca acima de 195 e abaixo de 174 pixels. O modo leve e dispositivos com ponteiro impreciso usam o nível reduzido.
- Para outro sheet, ajustar primeiro as coordenadas UV e as dimensões. Na pasta do projeto, executar `node ferramentas/marfim.mjs` com FFmpeg disponível, depois `node --test` e `node build.js`. O navegador usa os arquivos prontos. Para conferir a versão leve, acrescentar `?leve&animar` ao endereço local.
- Pendente de medição em hardware real — tempo de quadro e memória antes/depois. O novo mapa acrescenta custo de carregamento e de processamento por pixel. A economia medida acima se refere à geometria.

## Registro dos ninjas

| Personagem | Perto antes | Perto atual | Leve antes | Leve atual |
| --- | ---: | ---: | ---: | ---: |
| Duelista da Cerejeira | 11.526 | 9.429 | 7.706 | 6.521 |
| Ninja do Ocaso | 11.596 | 9.128 | 7.316 | 6.004 |

Os [dois modelos](guerreiro.js) usam uma malha articulada por personagem. Os cotovelos e joelhos recebem pesos graduais. A Cerejeira tem mechas com movimento secundário e flores em leque. A capa do Ocaso usa um terceiro osso para atrasar o movimento da bainha. Na arena, os dois usam o mesmo panorama do Guardião. O nível detalhado entra acima de 96 pixels de altura estimada e sai abaixo de 86. As sombras usam o modelo leve.

Para atualizar os mapas a partir das pinturas, executar `node ferramentas/marfim.mjs ocaso cerejeira`. Os arquivos [ocaso-material.png](ocaso-material.png) e [cerejeira-material.png](cerejeira-material.png) usam os mesmos canais que o Guardião. O gerador ajusta a rugosidade para o ouro do Ocaso e para a prata e os cristais da Cerejeira. Ao mudar os recortes dos atlas, atualizar as faixas do gerador para coincidir com [Ocaso](textura-ocaso.js) e [Cerejeira](textura-cerejeira.js).

Executar `node --test` e `node build.js`. Na arena, alternar com **B**, variar o zoom, correr com **Shift** e testar os três golpes com **Espaço**. Conferir o brilho das armas, a leitura das runas, a aba do chapéu, o cabelo e a barra da capa em curvas.

## Pátio do Santuário

- [Geometria](formas.js) — simplificar anéis pela extensão do arco e pelo raio apenas ao agrupar o pátio. Omitir o fundo das lajes embutidas na fundação.
- [Materiais](materiais.js) — gerar um atlas de 1024 × 1024 para os 25 m do pátio na inicialização. Vermelho reserva o latão, verde o esmalte e azul a sombra de contato aproximada pela projeção das bases. Manter os personagens fora dessa projeção. O atlas RGBA8 com mipmaps ocupa cerca de 5,3 MiB na GPU.
- O reflexo planar reutiliza a captura estática. Os reflexos dos braseiros acompanham o pulso das luzes e a posição da câmera. Ao mover as fontes, revisar também as coordenadas em [atmosfera.js](atmosfera.js) e no material do piso. A névoa com faixas de luar se dissipa no limite do pátio.
- Testar com umidade de 0%, 72% e 100%, com e sem névoa. Observar o brilho atravessando o mosaico e a transição na saída.

Medição local no Chrome, RX 580 2048SP, 1440 × 820, com leitura síncrona de um pixel por quadro. Na posição inicial, o total enviado à GPU passou de 440.790 para 361.712 triângulos em 28 chamadas. Mediana de 70 quadros parados de 18,1 para 11,5 ms. Em 48 quadros em movimento no pátio, de 18,5 para 14,8 ms, com p95 de 100,7 para 82,6 ms. Os tempos incluem sincronização e variam entre execuções. Conferir em celular antes de fixar orçamentos.
