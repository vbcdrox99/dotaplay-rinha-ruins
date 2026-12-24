# Oficina de cenários · V6

A imagem principal define o lugar. O guia define a qualidade, o modo de trabalhar e o que conferir. Use a pasta como biblioteca local. Para gastar menos contexto, abra [Montar-pedido.html](Montar-pedido.html) offline, selecione o formato, preencha as observações e baixe o texto. Envie o texto e as imagens na conversa com a IA. O gerador não transmite arquivos nem interpreta as imagens.

Para criar heróis, criaturas e efeitos, consulte [Personagens e habilidades](PERSONAGENS-E-HABILIDADES.md).

Com o herói pronto, abra o [Guia de criação de habilidades](Habilidades.html) para copiar os pedidos de lore, criação e implementação. Edite os textos na [fonte](REFERENCIA-DE-HABILIDADE.md) e execute `node ferramentas/guia-habilidades.mjs` na raiz para atualizar a página offline.

## 1. Pedir à IA que escreva o prompt de imagem

1. Escolha **Criar prompt para imagem** ou copie [as instruções para a IA de texto](00-PROMPTS/01-TRANSFORMAR-REFERENCIAS.md).
2. Envie essas instruções e de uma a três imagens à IA que fará a análise. A primeira imagem define a composição. As seguintes esclarecem detalhes compatíveis. Identifique resultados rejeitados para que sejam ignorados. Indique exceções nas observações.
3. A IA deve devolver apenas um prompt textual específico para a cena. No gerador de imagens, cole a resposta e anexe novamente a imagem original como referência de composição. Ajuste o formato da saída para o mesmo da referência. Se houver controle de transformação, comece com intensidade baixa. Só o texto dá mais liberdade para o gerador reinterpretar o desenho.

[Exemplo de resposta para a cidadela](00-PROMPTS/EXEMPLO-CIDADELA.txt) · Use a arte verde original em 9:16. Deixe a versão horizontal fora do gerador.

Exemplo de observação para a IA de texto
 
> Preserve os dois pilares, o ângulo da ponte, as árvores e a abertura à esquerda da imagem 1. Use a imagem 2 só para a pedra úmida e a 3 para a luz filtrada. Influência 0. Mantenha o enquadramento.

## 2. Construir um mapa ou uma dungeon a partir do concept escolhido

Use [o pedido de produção](00-PROMPTS/02-CRIAR-MAPA.md) e o [guia rápido](GUIA-RAPIDO.md) ou selecione **Cena editável no Maya** ou **Mapa jogável em Three.js** no gerador. Escolha as etapas, ambiente e anexos relevantes. Envie o concept aprovado e, se houver, o último estado editável. O guia funciona como documentação para o artista ou a IA. Leia [o fluxo Maya](10-MAYA/PRODUCAO.md) para unidades, câmeras, organização, materiais e entrega. A pasta não instala ferramentas no Maya.

> Dungeon de manutenção inundada. Preserve as escadas do concept e mantenha livre o retorno à entrada. Faça P1 a P3, salve três versões e pare em P3. A única influência anômala é poeira desviada na sala de máquinas.

O gerador pode sugerir materiais por ambiente. Desmarque a opção se for desnecessária. O nível 1 é uma sugestão para este universo. Escolha 0 em regiões estáveis. A meta artística 9,5 exige evidências por mapa. No executável, registre separadamente o desempenho no Máximo em 1080p na RX 580, alvo de 100 FPS e piso de 90. Não estime FPS a partir de triângulos.

## 3. Consultar a direção do jogo

Escolha **Consulta de identidade visual** ou anexe [IDENTIDADE-VISUAL.md](IDENTIDADE-VISUAL.md) com [o pedido de consulta](00-PROMPTS/03-CONSULTAR-IDENTIDADE.md). A identidade reúne a história, os fatos em aberto, formas, paleta, linhagens, sinais da Ancoragem e decisões aplicáveis a personagens, monstros e equipamentos.

> Proponha uma armadura para uma exploradora simbiótica que recupera tecnologia em galerias alagadas. Preserve o rosto livre. Explique o que sustenta cada decisão e indique o que ainda é hipótese.

## Biblioteca

- [Guia completo](GUIA-COMPLETO.md) para auditoria e [ficha](FICHA.md) para continuidade entre conversas.
- [Direção](01-DIRECAO-ARTISTICA/Identidade-visual.md), [história](02-UNIVERSO/Historia-e-contexto.md) e [influência de 0 a 5](02-UNIVERSO/Influencia-da-Ancoragem.md).
- [P1 a P10](03-CRIACAO-DE-MAPAS/), [materiais](04-MATERIAIS/), [ambientes](05-AMBIENTES/) e [dungeons](05-AMBIENTES/Dungeons.md).
- [Renderização](06-RENDERIZACAO/Acabamento-e-gravidade.md), [engenharia](07-ENGENHARIA/Orcamento-GPU.md) e [protocolo de qualidade](08-VALIDACAO/Padrao-9.5.md).
- [Imagens do laboratório](09-EXEMPLOS-APROVADOS/LEIA-ME.md). A imagem A+B registra o acabamento atual. As outras isolam técnicas ou horários da mesma cena. Não transplante esse cenário para outros pedidos.

Para atualizar o guia, edite os originais em editor, 00-PROMPTS e 10-MAYA. Na pasta do guia execute node editor/montar.mjs e depois node editor/testar.mjs no Windows com Chrome. As pastas passos e biblioteca mantêm os caminhos curtos para compatibilidade.
