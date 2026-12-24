# Produção de ambientes no Maya

Use estas instruções com o concept, as observações e os passos solicitados. A entrega neste formato é uma cena editável e verificável. A pasta é documentação para o artista ou uma IA com acesso ao Maya. A presença do guia não instala plug-ins nem executa scripts.

## Montagem e continuidade

1. Crie um projeto com scenes, sourceimages, exports e previews. Trave a escala. Se o projeto usar centímetros, uma pessoa de 1,80 m mede 180 unidades. Y é a altura. Confirme os eixos e o fator de escala com uma peça de 1 m na ida e na volta. Se já houver cena, preserve sua convenção.
2. Crie CAM_concept com a proporção da imagem principal e uma referência de enquadramento oculta no render. Trave a câmera depois de alinhar marcos, horizonte e fuga. Acrescente CAM_jogo elevada para leitura isométrica e uma câmera móvel de inspeção. Use uma figura simples para escala. Para concept 2D, registre as medidas inferidas fora da vista.
3. Organize grupos TERRENO, ESTRUTURAS, VEGETACAO, OBJETOS, EFEITOS, LUZ, CAMERAS e COLISAO conforme existirem. Para dungeons divida por salas e módulos ocultáveis. Estabeleça pivôs nos apoios e encaixes. Use instâncias para repetições idênticas e variantes próprias onde a silhueta muda.
4. Salve scenes/Nome_P01_v001.ma, Nome_P02_v001.ma e assim por diante. Não sobrescreva estados aprovados. Cada passo conserva as duas vistas, caminhos relativos e uma linha na ficha. Ao corrigir, incremente a revisão. Reabra a cópia antes de entregar.

## Tradução dos passos para a ferramenta

| Etapa | Entrega em cena | Teste de aceitação |
|---|---|---|
| P1 | Volumes, escala, rota e câmeras | Sobreponha a vista ao concept. Conte estruturas e compare vazios. |
| P2 | Perfis, apoios, recortes, chanfros e módulos | Em material cinza, confira espessura, orientação das faces e junções. |
| P3 | Grupos de luz de dia e noite | Confira o foco em miniatura e a luz rasante sobre os apoios. |
| P4 | UVs, materiais, mapas e variação tonal | Escala de pincelada coerente, sem costura gritante nem repetição óbvia. |
| P5 | Referência de percurso, animação de câmera e colisores simples | Valide largura da passagem e leitura do personagem nas curvas. |
| P6 | LODs por família, contagem de triângulos e perfis propostos | Conte uma cópia triangulada de exportação e registre o que é instanciado. |
| P7 | Contatos, detritos e narrativa ambiental | Identifique causa, apoio e área livre de cada agrupamento. |
| P8 | Planos de profundidade e atmosfera | A silhueta do destino permanece visível no clima mais denso. |
| P9 | Prévia de vento, água, poeira ou anomalia quando aplicável | Verifique fixação de raízes, direção e repouso. |
| P10 | Revisão, prévias e pacote de transferência | Reabra, procure texturas ausentes e valide cada vista contra a referência. |

## Superfícies e exportação

Trabalhe formas grandes em geometria. Pinte variação média e desgaste. Use normais para sulcos finos sem gastar a silhueta. Confira UVs com grade, margens entre ilhas para mipmaps e densidade por distância visível. Separe mapas de cor e dados. Respeite o gerenciamento de cor do projeto. Normal, metal, oclusão e rugosidade são dados. Valide o sentido do canal verde das normais no destino. Não grave iluminação dinâmica no albedo.

Na cópia de exportação revise normais, tangentes, faces degeneradas, interseções críticas, escalas negativas e pivôs. Preserve o original editável. Use o formato acordado com a ferramenta de destino. Faça um teste de ida e volta antes de exportar o conjunto. Confira posições, nomes, instâncias, materiais, colisão e limites de visibilidade. Registre efeitos que precisarão ser recriados no motor.

WASD, Shift, roda, Tab, perfis, contador de FPS, medições e lógica de combate pertencem à entrega jogável. Um playblast serve para confirmar movimento e enquadramento. O desempenho na RX 580 é medido no executável final. Se a IA não puder operar o Maya, informe essa limitação e entregue as instruções ou o script solicitado sem declarar a cena testada.
