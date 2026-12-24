## Planejamento de GPU · hipóteses iniciais

Máximo em 1080p. Alvo de 100 FPS e piso de 90 FPS na RX 580. Registre variante, VRAM, resolução interna, limite de quadros, versão do navegador e perfil. Um contador travado em 100 não mede a capacidade excedente. Registre quedas abaixo de 90 e a duração, além de mediana, p99 de tempo de quadro e 1% baixo. Não use média como garantia de piso.

Distribuição experimental dos 10 ms em grupos sem dupla contagem. Terreno e estruturas 2,1 ms, materiais adicionais e vegetação 1,1, luz e sombras 1,8, personagens 1,7, efeitos 1, interface e composição 0,3, água e atmosfera 0,6, acabamento 0,8 e reserva 0,6. Meça por variante quando efeitos compartilham um shader. Registre CPU separadamente. Para a câmera isométrica, selecione detalhe pela projeção em pixels, descarte setores ocultos e valide outra vez ao entrar em inspeção. Mantenha setores vizinhos prontos no sentido do movimento.

Compare a mesma rota após aquecer a cena, três execuções por perfil. Use exploração individual, grupo e 37 atores. Figurantes repetidos não simulam rede, inventário, IA ou habilidades simultâneas. Registre custo incremental A−base, B−base e conjunto−base. Não some deltas que compartilham trabalho.
