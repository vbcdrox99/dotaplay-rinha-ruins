import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)),'..'))
const read=f=>fs.readFileSync('editor/'+f,'utf8').replace(/^\uFEFF/,'')
const universo=JSON.parse(read('universo.json'))
const save=(f,s)=>fs.writeFileSync(f,s.trim()+'\n')
const {base,steps,mats,climates,tech,extra}=Object.fromEntries(['base','steps','mats','climates','tech','extra'].map(k=>[k,JSON.parse(read(k+'.json'))]))
const climateIntro='## Biblioteca de atmosfera\n\nControle luz, umidade, densidade do ar e vento separadamente. Um lugar escuro pode ter ar limpo. Um temporal pode ser diurno. Defina vetor, força média, rajada, abrigo e resposta por material. Para deformação, use deslocamento proporcional a comprimento livre × peso de fixação × exposição × vento local, com peso zero na raiz. Para névoa exponencial uniforme, estime transmitância por exp(−densidade × distância). Para alcançar transmitância T na distância d, use −ln(T)/d. Em FogExp2 a relação usa √(−ln T)/d. Ajuste pela silhueta no limite de combate.'
const matIntro='## Biblioteca de materiais\n\nValores de rugosidade e metalicidade M entre 0 e 1 são pontos de partida artísticos. Observe amostras com luz frontal e rasante, contra fundos claro e escuro. Compare tamanho real, desgaste e resposta em movimento. Para material ausente do catálogo, identifique estrutura física, processo de fabricação ou crescimento, uso, deposição, parte exposta, tipo de reflexão e reação à luz. Escolha uma amostra e valide antes de repetir. Use máscaras para mistura de metal exposto e dielétrico. Textura reutilizável não deve conter reflexo, sombra de objeto vizinho ou letra legível acidental.'
const stepText=steps.map(([name,aim,body,test],i)=>'## P'+(i+1)+' · '+name+'\n\n**'+aim+'**\n\n'+body+'\n\n**Antes de salvar** — '+test)
const compact=steps.map(([name,aim,,test],i)=>'**P'+(i+1)+' · '+name+'** — '+aim+' '+test).join('\n\n')
const matText=mats.map(([n,...rest])=>'### '+n+'\n\n'+rest.join('\n\n'))
const climateText=climates.map(([n,...rest])=>'### '+n+'\n\n'+rest.join('\n\n'))
const part=(a,b)=>[a,...b].join('\n\n')
import {assemble} from './pacote.mjs'
const pack=assemble({universo,base,stepText,matText,tech,extra,climateIntro,climateText})
const maya=read('../10-MAYA/PRODUCAO.md')
const transform=read('../00-PROMPTS/01-TRANSFORMAR-REFERENCIAS.md')
const consult=read('../00-PROMPTS/03-CONSULTAR-IDENTIDADE.md')
const applications=read('aplicacoes.md')
const identity=part('# Identidade visual do MMORPG · Ancoragem',[universo,pack.style,read('../02-UNIVERSO/Influencia-da-Ancoragem.md'),read('../02-UNIVERSO/Linhagens-e-planetas.md'),applications,pack.combat])
save('IDENTIDADE-VISUAL.md',identity)
const quick=part(base,['## P1 a P10',compact])
const full=part(base,[...stepText,part(matIntro,matText),part(climateIntro,climateText),tech,extra,pack.annex,applications,maya])
save('GUIA-RAPIDO.md',quick);save('GUIA-COMPLETO.md',full)
save('biblioteca/01-identidade-e-contrato.md',base)
save('biblioteca/02-materiais.md',part(matIntro,matText))
save('biblioteca/03-atmosfera.md',part(climateIntro,climateText))
save('biblioteca/04-camera-e-orcamento.md',tech)
save('biblioteca/05-qualidade-e-revisao.md',extra)
stepText.forEach((s,i)=>save('passos/P'+String(i+1).padStart(2,'0')+'.md',s))
save('biblioteca/06-universo-opcional.md',universo)
const data={identity,maya,transform,consult,...pack,annex:undefined,universo,base,stepText,matIntro,matText,climateIntro,climateText,tech,extra,compact}
const html=read('pagina.html').replace('/*CONTEUDO*/',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
save('Montar-pedido.html',html)
assert.equal(stepText.length,10)
assert.equal(matText.length,12)
assert.equal(climateText.length,8)
assert(!/Maré Cinza|anti.mage|veneno/i.test(full))
new Function(html.split('<script>')[1].split('</script>')[0])
console.log('Rápido',quick.length,'Completo',full.length,'Etapas',stepText.length)
