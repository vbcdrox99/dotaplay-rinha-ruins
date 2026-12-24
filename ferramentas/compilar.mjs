import {build} from 'vite'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {Script} from 'node:vm'

const labs=[
 {slug:'mare-cinza',output:'Mare-Cinza.html'},
 {slug:'gruta-do-colosso',output:'Gruta.html'}
]
await mkdir('jogar',{recursive:true})
for(const {slug,output} of labs){
 const folder='cliente/mapas/'+slug
 const [{output:[entry]}]=await build({
  build:{write:false,lib:{entry:folder+'/src/main.ts',formats:['iife'],name:'Ancoragem'}}
 })
 new Script(entry.code)
 const html=await readFile(folder+'/index.html','utf8')
 await writeFile('jogar/'+output,html.replace(/<script.*script>/,()=>{
  const code=entry.code.replace(/<(?=\/script)/gi,'\\x3c')
  return '<script>'+code+'</script>'
 }))
}
