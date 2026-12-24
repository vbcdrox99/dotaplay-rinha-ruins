import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'guia-mmo-'))
const f=path.join(dir,'guia.html')
const checks=`
const tests=[]
function ok(b){tests.push(!!b)}
function change(k,v){let x=id(k);x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))}
ok(id('out').value.includes('## P1 ·')&&!id('out').value.includes('## P2 ·'))
change('from','4');change('to','7');change('notes','meu teste')
id('mats').querySelectorAll('input')[4].click()
id('weather').querySelectorAll('input')[2].click()
ok(id('out').value.includes('### Vidro,')&&id('out').value.includes('### Rajadas')&&!id('out').value.includes('### Gelo,'))
ok(id('out').value.endsWith('meu teste'))
ok(build()==='Pedido-P4-P7.md')
ok((id('out').value.match(/^## P[0-9]+ ·/gm)||[]).length===4)
id('direct').click();change('to','10')
ok(build()==='Pedido-P1-P10.md')
ok(data.stepText.every(s=>id('out').value.includes(s)))
id('reset').click();ok(build()==='Pedido-P1-P1.md'&&!id('out').value.includes('meu teste'))
ok(!id('out').value.includes('Ano 847'));id('universo').click();ok(id('out').value.includes('Exploradores da Fronteira'))
ok(id('out').value.includes('nível 1'))
change('place','4');change('level','0')
ok(id('out').value.includes('### Dungeon')&&id('out').value.includes('### Ferro')&&id('out').value.includes('nível 0'))
id('autoMat').click();ok(!id('out').value.includes('### Ferro'))
id('render').click();id('combat').click();id('look').click();id('tech').click()
ok(['Receita de acabamento','Prioridade visual','Fantasia cósmica','Planejamento de GPU'].every(t=>id('out').value.includes(t)))
id('reset').click();ok(!id('out').value.includes('### Dungeon')&&id('autoMat').checked)
change('type','Criar prompt para imagem')
ok(id('out').value.includes('imagem 1')&&!id('out').value.includes('WASD'))
ok(id('out').value.includes('Não gere imagens')&&id('out').value.includes('somente o prompt final em português'))
ok(build()==='Pedir-prompt-de-imagem.md'&&!id('out').value.includes('Entregue somente a imagem final'))
ok(id('out').value.includes('proporção largura:altura')&&id('out').value.includes('A paleta da referência prevalece'))
ok(id('tip').textContent.includes('anexe novamente')&&!id('out').value.includes('âmbar de acreção'))
change('type','Consulta de identidade visual')
ok(id('out').value.includes('Exploradores da Fronteira')&&id('out').value.includes('Armadura'))
change('type','Cena editável no Maya')
ok(id('out').value.includes('CAM_concept')&&build()==='Pedido-P1-P1.md')
id('reset').click();ok(!id('stepsPanel').hidden&&!id('mapPanel').hidden)
document.body.textContent=JSON.stringify(tests)
`
fs.writeFileSync(f,fs.readFileSync('Montar-pedido.html','utf8').replace('</script>',()=>checks+'</script>'))
const cmd=spawnSync('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-first-run','--disable-background-networking','--user-data-dir='+path.join(dir,'session'),'--dump-dom',pathToFileURL(f).href],{encoding:'utf8',windowsHide:true,timeout:35000})
console.log(cmd.stdout.slice(-150));const result=cmd.stdout.match(/(\[(?:true|false)[a-z,]+\])/g)?.at(-1)
console.log(result)
assert.equal(result,JSON.stringify(Array(23).fill(true)))
