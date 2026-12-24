## Biblioteca de atmosfera

Controle luz, umidade, densidade do ar e vento separadamente. Um lugar escuro pode ter ar limpo. Um temporal pode ser diurno. Defina vetor, força média, rajada, abrigo e resposta por material. Para deformação, use deslocamento proporcional a comprimento livre × peso de fixação × exposição × vento local, com peso zero na raiz. Para névoa exponencial uniforme, estime transmitância por exp(−densidade × distância). Para alcançar transmitância T na distância d, use −ln(T)/d. Em FogExp2 a relação usa √(−ln T)/d. Ajuste pela silhueta no limite de combate.

### Ar parado e luz difusa

Mantenha a direção do céu ou abertura. Modele volume por oclusão local e rebatimento. Sem corrente externa, tecido pesado repousa e só o movimento justificado por calor ou água permanece.

Teste sem partículas. Se perder profundidade, separe bordas e os valores médios dos planos.

### Vento leve e ar limpo

Escolha um vetor principal. Anime primeiro os extremos da vegetação, depois folhas menores. Comece com deslocamento lateral de 1–3% do comprimento livre e ciclos de 3–7 s. Suprima vento em áreas cobertas.

Em uma pausa de cinco segundos o olho deve continuar no foco. Verifique que tronco e ancoragens não deslizam.

### Rajadas e temporal

Use envelope de rajada que percorre o mapa, força de abrigo e atraso por massa. Para folhagem flexível experimente 5–12% da extensão e rajadas não periódicas. Incline chuva, espuma e fumaça de acordo com a exposição. Alterne períodos de recuperação.

Compare folha, cabo, tecido e nuvem. Não sincronize tudo. Reduza camadas sobrepostas até recuperar leitura de ataques.

### Ar úmido e luz filtrada

Use cobertura descontínua, céu frio difuso, manchas de luz e névoa em baixadas. Mude a rugosidade nos materiais expostos. A água deixa trilha por gravidade. Pequenos feixes só em ar com partículas.

A rota continua separada da folhagem. Sob teto seco, interrompa chuva direta, reflexos de água e brilho de superfícies molhadas.

### Bruma densa e pouca luz

Pode haver bruma sem vento. Faça uma camada distante e bancos de volume irregular próximos do chão. Comece a queda de contraste além do espaço tático, com focos de navegação justificados. Em recinto fechado limite a névoa por sala.

Teste um alvo no limite da maior habilidade. Restaure valor local por trás da sua silhueta se desaparecer. Evite contorno branco em tudo.

### Sol duro, poeira ou cinza

Preserve a hora e a dureza pedidas. Controle os extremos com sombra colorida e rebatimento do piso. Concentre poeira junto a impacto e solo seco. Forme acúmulos atrás de barreiras e interrompa depósitos onde passa o tráfego.

Verifique detalhe em superfícies claras e no lado sombreado. Poeira em primeiro plano deve ocupar pouco tempo e pouca tela.

### Interior escuro e luz localizada

Defina fontes em planta e áreas alcançadas por cada abertura. Trabalhe com grupos de luz pintados ou pré-calculados quando imóveis. Reserve sombras móveis para quem muda a leitura do espaço. Use adaptação de exposição lenta se houver mudança entre salas.

Teste entrada, meio e saída. Luzes não atravessam alvenaria opaca. O herói continua distinguível antes da adaptação e a tela não pulsa ao atacar.

### Noite aberta

Construa uma fonte dominante indireta ou recortada. Baixe o fundo, preserve meios-tons na área ativa e diferenças entre materiais. Use pequenas referências luminosas só quando pertencerem ao local.

Compare noite e dia com a mesma câmera. Se o resultado for apenas uma camada azul, altere direção, distribuição de valores e reflexos.
