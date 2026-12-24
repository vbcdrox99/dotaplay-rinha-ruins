import fs from 'node:fs'
export function assemble(data){

 const {style,levels,places,render,combat}=JSON.parse(fs.readFileSync('editor/direcao.json','utf8').replace(/^\uFEFF/,''))
 const {universo,base,stepText,matText,tech,extra,climateIntro,climateText}=data
 const sections=['01-DIRECAO-ARTISTICA','02-UNIVERSO','03-CRIACAO-DE-MAPAS','04-MATERIAIS','05-AMBIENTES','06-RENDERIZACAO','07-ENGENHARIA','08-VALIDACAO','09-EXEMPLOS-APROVADOS']
 const write=(i,name,text)=>{
  const file=sections[i-1]+'/'+name+'.md'
  fs.mkdirSync(file.slice(0,file.lastIndexOf('/')),{recursive:true})
  fs.writeFileSync(file,text.trim()+'\n')
 }
 const influence='## Intensidade da Ancoragem · escala provisória de arte\n\nO nível descreve presença visual. Dificuldade, dano, raridade e progressão são independentes. A indicação do autor e o concept prevalecem. Na dúvida use 1 neste universo e 0 em locais estáveis. Reserve os níveis superiores para mapas dedicados.\n\n'+levels.map((s,i)=>i+' — '+s).join('\n\n')
 const lineage='## Linhagens e vestígios ambientais\n\nOrgânicos deixam crescimento, desgaste por passagem e respiração assíncrona. Use transições fibrosas, curvas de carga e poros. Sintéticos deixam marcas de encaixe e manutenção. Prefira seções repetíveis, folgas e pulsos mecânicos localizados. Simbióticos exigem uma interface convincente entre tecidos e placas. Mostre onde o tecido absorve o módulo e como a carga passa entre ambos. Repita uma pista na sala e outra no objeto. Para personagens futuros, transfira proporção, desgaste e tipo de movimento, mantendo silhueta e equipe legíveis.\n\n### Ficha por planeta\n\nOs cinco mundos estão conectados. Nomes, ecossistemas individuais e ordem de acesso permanecem abertos. Para cada destino registre gravidade local, ciclo de luz, atmosfera, substrato, uma adaptação biológica, recurso, risco e um sinal de contato com a Terra. Separe hipótese do artista de decisão do autor.'
 const anomaly='## Materiais anômalos · propostas opcionais\n\nEscolha um material de base e altere uma propriedade por vez. Teste em repouso, movimento e contraluz. Nenhuma receita cria mecânica por conta própria.\n\n| Base | Transformação | Limite |\n|---|---|---|\n| Pedra gravitacional | Cavidades e veios convergem para a força | Não repetir os mesmos furos |\n| Vidro de horizonte | Borda iridescente em ângulo rasante | Preserve leitura do fundo |\n| Metal ancorado | Deforme a malha ao longo do esforço | Mantenha rebites presos |\n| Cristal de acreção | Centro âmbar sob crosta opaca | Restrinja halo ao núcleo |\n| Madeira mutada | Oriente fibras e raízes pelo campo | Preserve apoios |\n| Concreto fossilizado | Mineral preenche fissuras sobre armadura | Revele só parte da tecnologia |\n| Tecido simbiótico | Nervuras junto às juntas | Peso de vento zero no encaixe |\n| Matéria instável | Desloque reflexos localmente | Não deformar a interface |\n| Água contaminada | Sedimentos seguem o fluxo | Respeite limites de travessia |'
 const budgets='## Planejamento de GPU · hipóteses iniciais\n\nMáximo em 1080p. Alvo de 100 FPS e piso de 90 FPS na RX 580. Registre variante, VRAM, resolução interna, limite de quadros, versão do navegador e perfil. Um contador travado em 100 não mede a capacidade excedente. Registre quedas abaixo de 90 e a duração, além de mediana, p99 de tempo de quadro e 1% baixo. Não use média como garantia de piso.\n\nDistribuição experimental dos 10 ms em grupos sem dupla contagem. Terreno e estruturas 2,1 ms, materiais adicionais e vegetação 1,1, luz e sombras 1,8, personagens 1,7, efeitos 1, interface e composição 0,3, água e atmosfera 0,6, acabamento 0,8 e reserva 0,6. Meça por variante quando efeitos compartilham um shader. Registre CPU separadamente. Para a câmera isométrica, selecione detalhe pela projeção em pixels, descarte setores ocultos e valide outra vez ao entrar em inspeção. Mantenha setores vizinhos prontos no sentido do movimento.\n\nCompare a mesma rota após aquecer a cena, três execuções por perfil. Use exploração individual, grupo e 37 atores. Figurantes repetidos não simulam rede, inventário, IA ou habilidades simultâneas. Registre custo incremental A−base, B−base e conjunto−base. Não some deltas que compartilham trabalho.'
 write(1,'Identidade-visual',style);write(1,'Contrato',base)
 write(2,'Historia-e-contexto',universo);write(2,'Influencia-da-Ancoragem',influence);write(2,'Linhagens-e-planetas',lineage)
 stepText.forEach((s,i)=>write(3,'P'+String(i+1).padStart(2,'0'),s))
 matText.forEach((s,i)=>write(4,['Arquitetonicos/Rocha','Naturais/Solo','Tecnologicos/Ferro','Tecnologicos/Cobre','Arquitetonicos/Vidro','Naturais/Madeira','Organicos/Vegetacao','Organicos/Tecido','Fluidos/Agua','Naturais/Gelo','Anomalos/Cristal','Fluidos/Fogo'][i],s))
 write(4,'Anomalos/Variacoes',anomaly)
 const env=places.map(([name,recipe],i)=>{
  const s='### '+name+'\n\n'+recipe
  write(5,['Florestas','Cidades','Ruinas','Cavernas','Dungeons','Desertos','Regioes-aquaticas','Mundos-alienigenas'][i],s)
  return s
 })

 write(6,'Acabamento-e-gravidade',render);write(6,'Atmosfera',[climateIntro,...climateText].join('\n\n'));write(6,'Luz-e-sombras',stepText[2])
 write(7,'Perfis-LOD-e-densidade',tech);write(7,'Orcamento-GPU',budgets);write(7,'Hierarquia-de-combate',combat)
 write(8,'Padrao-9.5',extra);write(8,'Ficha',fs.readFileSync('FICHA.md','utf8'))
 write(9,'LEIA-ME','## Referências do laboratório\n\nA base preserva a versão anterior aos experimentos. A e B juntos definem o laboratório aprovado. As alternativas isolam cada contribuição para comparação. Estes exemplos não definem a geografia dos próximos mapas.\n\n'+['base-ab','a','b','ab','iso-ab','noite-ab'].map((s,i)=>'### '+['Base','A · pintura','B · influência','A + B','Isométrica','Noite'][i]+'\n\n!['+s+']('+s+'.png)').join('\n\n'))
 return {style,levels,places,render,combat,budgets,annex:[style,universo,influence,lineage,anomaly,...env,render,budgets,combat].join('\n\n')}
}
