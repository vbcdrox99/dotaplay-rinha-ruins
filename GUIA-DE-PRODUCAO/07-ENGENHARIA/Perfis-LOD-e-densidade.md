## Parâmetros reutilizáveis e orçamento inicial

Valores de partida para uma amostra em Three.js. Ajuste pela escala do novo lugar. Máximo, Médio e Baixo mantêm layout, tempo de jogo, colisões, câmera e hierarquia de cor idênticos. A meta obrigatória de 90 FPS mínimos vale para o Máximo. Não disfarce redução de resolução, zoom ou público no teste.

| Parâmetro | Máximo | Médio | Baixo |
|---|---:|---:|---:|
| Escala linear interna de referência | 100% | 85% | 70% |
| Em uma saída 1920 × 1080 | 1920 × 1080 | 1632 × 918 | 1344 × 756 |
| Sombra principal, lado em pixels | 2048 | 1536 | 1024 |
| Amostras de névoa quando integrada por raio | 8 | 5 | 3 |
| Alcance relativo do detalhe opcional | 1 | 0,70 | 0,45 |
| Tratamento de superfície | Pintura, normal e máscaras | Pintura e normal seletiva | Pintura e relevo essencial |
| Luz e efeitos | Feixes motivados, contato, reflexo seletivo | Menor cobertura e resolução auxiliar | Contato simples, céu refletido, sem feixes caros |

### Câmera, movimento e ferramentas

- Perspectiva elevada com inclinação de 37°, yaw −5°, alvo 1,1 m acima do chão. FOV vertical de 40° como ponto de partida e 33° na composição de combate. Para manter a escala ao mudar o FOV, multiplique a distância por tan(FOV antigo/2) / tan(FOV novo/2). Comece em 39 m antes do ajuste, limite o zoom de jogo a 18–52 m e a inspeção a 1,4–80 m. Use teste de oclusão se o local for estreito.
- Deslocamentos iniciais do olho em relação ao herói, em eixos locais do enquadramento, 3/4 (+3,7, +3,1, +7,25) m e Panorama (−1,35, +10, +21) m. Oriente o panorama para o eixo principal da nova imagem. Grave alvo, olho, ângulo, distância e modo para restaurar a câmera. Evite cortar o foco pelo painel.
- Caminhada 4,4 m/s e corrida 8,8 m/s, vetor diagonal normalizado. Compartilhe função de altura e piso com a navegação. Use posições determinísticas para a multidão. O contador de personagens inclui o herói. Meça também a silhueta com equipamentos.
- **Detalhe geométrico** é o antigo controle Pedra. Camadas opcionais cumulativas, independentes do perfil. Base mostra massas essenciais. Entalhes adiciona contornos e relevos principais. Ruínas acrescenta fragmentos secundários até cerca de 13 m. Relevo adiciona feições menores até 8 m. Extremo acrescenta microformas até 5 m. Meça da borda do grupo ao foco, aplique fator do perfil e margem de saída de 0,55 m. Em inspeção, preserve detalhe elegível a menos de 5 m do olho. Na referência técnica o padrão é Entalhes, os tetos são Extremo, Ruínas e Entalhes. Adapte rótulos ao bioma. Uma curva essencial ao reconhecimento já existe na Base.
- O brilho emissivo multiplica a emissão e o halo associado, sem clarear o céu inteiro. A grade métrica é auxiliar de escala. O modo imersivo recolhe a interface e permite voltar sem perder estado. Essas duas opções são especificações para as próximas implementações.

### Custos para planejar, sem benchmark obrigatório

- Separe inventário estático de triângulos submetidos à câmera, repetições em sombras, reflexos, personagens e efeitos. Conte instâncias multiplicadas pela geometria desenhada. Em malha indexada conte índices/3, em lista não indexada vértices/3, respeitando faixa de desenho, grupos e LOD ativo. Conte chamadas por passagem. Não use a área em pixels como tamanho do mapa.
- Calcule densidade por área horizontal de uso em m². Use o centroide de cada triângulo transformado e uma única zona por triângulo. Em prédios com andares, ofereça também densidade por andar. Média do mapa = soma dos triângulos / soma das áreas. Um terreno plano com n subdivisões por metro em cada eixo tem 2n² triângulos/m², sem adereços. Concentre a densidade em curvatura, acessibilidade e projeção.
- **Envelope inicial proposto para uma vista de complexidade comparável.** Comece com 250–300 mil triângulos estáticos ativos de cenário, 8–9 mil por personagem e cerca de 150–170 chamadas de câmera com 37 atores agrupados. Use esses números como alertas de revisão. Uma sala vazia pode exigir muito menos e uma vista vertical precisa de outra distribuição. Se a forma já funciona, não preencha uma cota.
- Exemplo de planejamento por zona com arquitetura incluída, 600 △/m² em 256 m² de núcleo + 130 em 768 m² de entorno + 4 em 4.160 m² de horizonte = 270.080 △ em 5.184 m². Com 37 × 8.500 △, a soma antes de descarte e efeitos é 584.580 △. Recalcule para a região carregada. Evite extrapolar a densidade do núcleo para o mundo inteiro.
- Hipótese inicial de tempo serial em ms para organizar investigação, cenário 3,0, personagens 2,0, sombras 1,5, atmosfera e luz 1,3, acabamento 0,8, habilidades 1,0 e folga 1,51. CPU e GPU podem se sobrepor. Nenhuma parcela foi medida isoladamente. Não some tempos de passes sobrepostos para alegar FPS.
- Se o custo acompanha pixels, examine transparências, sombras filtradas, transmissão, névoa, reflexos, resolução e pós. Se cresce com população, examine animação, chamadas por articulação, descarte, IA e rede. Se há picos isolados, examine carregamento, compilação de shaders, alocações e coleta de lixo. Sem instrumentação a causa é hipótese. Use setores iniciais de 7 m para objetos pequenos, ajuste com a câmera, agrupe material compatível e não funda o mapa inteiro.
- Benchmark somente quando solicitado, ao otimizar ou ao declarar desempenho. Registre GPU, navegador, resolução interna, qualidade, detalhe, número de atores, luz e percurso. Compare mesma câmera antes/depois, aqueça 2,5 s e faça três voltas de 5 s com habilidade. Registre FPS de cada volta, mediana, 1% baixo pelo tempo médio do 1% mais lento, pior intervalo e atrasos acima de 1000/90 ms. Guarde JSON. Para aprovação estrita, valide sessões prolongadas, grupos e horários. Qualquer atraso deixa a meta estrita pendente para a condição. Uma simulação com personagens repetidos não valida rede ou servidor.
