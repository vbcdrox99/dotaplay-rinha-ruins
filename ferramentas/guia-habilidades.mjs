// A página offline é gerada a partir dos próprios blocos do guia.
import {readFile,writeFile} from 'node:fs/promises'
const dir='GUIA-DE-PRODUCAO/'
const md=(await readFile(dir+'REFERENCIA-DE-HABILIDADE.md','utf8')).replaceAll('\r','')
const steps=[...md.matchAll(/<a id="(\w+)"><\/a>\n## (.+)\n\n(.+)\n\n\*\*Copie o bloco abaixo\*\*\n\n```text\n([\s\S]+?)\n```/g)]
if(steps.length!==4)throw Error('Confira os quatro blocos do guia de habilidades.')
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function checklist(body){
 const rows=[...body.matchAll(/^(\d+\. .+?) — (.+)$/gm)]
 if(rows.length!==8)throw Error('Confira as oito etapas de revisão.')
 return '<fieldset><legend>Revisão jogável · marque durante o teste</legend>'+rows.map(([,title,detail])=>
  '<label><input type="checkbox"><span><b>'+escape(title)+'</b> '+escape(detail)+'</span></label>').join('')+
  '</fieldset>'
}
const html=`<!doctype html>
<html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Criação de habilidades · Ancoragem</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#10191d;color:#f3f0e9;font:16px/1.55 system-ui,sans-serif}
main{width:min(960px,94%);margin:4vh auto}
header,small{color:#f6b773;letter-spacing:.13em;text-transform:uppercase;font-weight:700;font-size:12px}
h1{font-size:clamp(28px,5vw,43px);line-height:1.13;margin:10px 0 24px}
nav,.bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
nav a{color:#d4dfe0;text-decoration:none;padding:10px 13px;border-radius:7px}
nav a[aria-current]{background:#30454b;color:#fff}
section{background:#19282e;padding:clamp(14px,3vw,30px);border:1px solid #34484e;border-radius:14px;margin:14px 0}
p{margin:0 0 20px;color:#d6e2e2;max-width:78ch}
fieldset{border:0;padding:0;margin:0 0 24px}
legend,b{color:#ffce91}
label{display:flex;gap:10px;align-items:baseline;padding:10px 0;border-bottom:1px solid #34484e;cursor:pointer}
input{accent-color:#a2e4d4}
input:checked+span b{color:#a2e4d4}
button{cursor:pointer;background:#ffc17e;color:#201708;font:bold 16px system-ui;padding:12px 20px;border:0;border-radius:7px}
button:hover{background:#ffdbaf}
.bar{justify-content:space-between}
output{color:#a2e4d4;font-size:14px}
textarea{width:100%;height:clamp(285px,46vh,620px);padding:18px;margin:12px 0 0;border:1px solid #51676d;background:#0d161a;color:#f2ede4;border-radius:8px;font:16px/1.6 system-ui;resize:vertical}
:focus-visible{outline:3px solid #6ce1ce;outline-offset:2px}
footer{color:#a5babb;font-size:14px}
</style>
<main>
<header>Ancoragem &nbsp; / &nbsp; Oficina de combate</header>
<h1>Criação de habilidades</h1>
<nav aria-label="Etapas">${steps.map(([,id,title])=>'<a href="#'+id+'">'+escape(title)+'</a>').join('')}</nav>
${steps.map(([,id,title,desc,body])=>`<section data-step="${id}" aria-label="${escape(title)}" hidden>
<p>${escape(desc)}</p>
${id==='jogo'?checklist(body):''}
<div class="bar"><small>Texto para enviar</small><output role="status"></output><button type="button">Copiar prompt</button></div>
<textarea aria-label="Prompt de ${escape(title)}" spellcheck="false">${escape(body)}</textarea>
</section>`).join('')}
<footer>O botão copia todo o texto da caixa. Você pode editar antes de copiar. As edições duram até recarregar a página.</footer>
</main>
<script>
const sections=[...document.querySelectorAll('section')]
function show(){
 const current=sections.find(s=>s.dataset.step===location.hash.slice(1))||sections[0]
 for(const s of sections){
  s.hidden=s!==current
  s.querySelector('output').textContent=''
 }
 for(const a of document.links){
  if(a.hash==='#'+current.dataset.step)a.setAttribute('aria-current','step')
  else a.removeAttribute('aria-current')
 }
}
for(const section of sections){
 const box=section.querySelector('textarea'),status=section.querySelector('output')
 box.oninput=()=>status.textContent=''
 section.querySelector('button').onclick=async()=>{
  try{
   await navigator.clipboard.writeText(box.value)
   status.textContent='Prompt copiado'
  }catch{
   box.focus()
   box.select()
   let copied=false
   try{copied=document.execCommand('copy')}catch{}
   status.textContent=copied?'Prompt copiado':'Texto selecionado. Pressione Ctrl+C.'
  }
 }
}
window.onhashchange=show
show()
</script></html>`
await writeFile(dir+'Habilidades.html',html)
