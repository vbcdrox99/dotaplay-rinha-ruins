import {spawn} from 'node:child_process'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const profile=await mkdtemp(join(tmpdir(),'ancoragem-'))
const chrome=process.env.CHROME_PATH??'C:/Program Files/Google/Chrome/Application/chrome.exe'
const proc=spawn(chrome,['--headless=new','--no-first-run','--disable-background-networking',
 '--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true})
const stopped=new Promise(resolve=>proc.once('close',resolve))
let ws
try{
 let port
 for(let i=0;i<100&&!port;i++){
  await pause(100)
  try{port=parseInt(await readFile(join(profile,'DevToolsActivePort'),'utf8'))}catch{}
 }
 assert(port,'Chrome não abriu')
 const tabs=await (await fetch('http://127.0.0.1:'+port+'/json')).json()
 ws=new WebSocket(tabs.find(item=>item.type==='page').webSocketDebuggerUrl)
 await new Promise((resolve,reject)=>{
  ws.onopen=resolve
  ws.onerror=reject
 })
 let id=0
 const pending=new Map(),errors=[]
 ws.onmessage=event=>{
  const e=JSON.parse(event.data)
  if(e.id){pending.get(e.id)?.(e);pending.delete(e.id)}
  if(e.method==='Runtime.exceptionThrown')errors.push(e.params.exceptionDetails.text)
  if(e.method==='Runtime.consoleAPICalled'&&e.params.type==='error')errors.push(e.params.args.map(a=>a.value).join(' '))
 }
 async function call(method,params={}){
  const res=await new Promise(resolve=>{
   pending.set(++id,resolve)
   ws.send(JSON.stringify({id,method,params}))
  })
  assert(!res.error,res.error?.message)
  return res.result
 }
 async function evaluate(expression){
  const result=await call('Runtime.evaluate',{expression,returnByValue:true})
  assert(!result.exceptionDetails,result.exceptionDetails?.text)
  return result.result?.value
 }
 await call('Runtime.enable')
 await call('Emulation.setDeviceMetricsOverride',{width:1360,height:800,deviceScaleFactor:1,mobile:false})
 for(const file of ['Mare-Cinza.html','Gruta.html']){
  await call('Page.navigate',{url:pathToFileURL(resolve('jogar',file)).href+'?verify'})
  let ready=false
  for(let i=0;i<90&&!ready;i++){
   await pause(200)
   ready=await evaluate("!!document.body?.dataset.skills && !!document.querySelector('canvas')")
  }
  assert(ready,file+' não inicializou')
  assert.equal(await evaluate("document.querySelectorAll('#alchemy button').length"),6)
  assert.equal(await evaluate("document.querySelector('#crowd')===null"),true)
  for(const [key,condition] of [
   [1,'s.time>=0 && s.slot===2 && !s.comic'],
   [2,'s.aim===2'],
   [3,'s.pending===2'],
   [4,'s.time>=0 && s.comic'],
   [5,'s.zenith>=0'],
   [6,'s.rift>=0']
  ]){
   await call('Input.dispatchKeyEvent',{type:'keyDown',code:'Digit'+key,key:String(key),windowsVirtualKeyCode:48+key})
   await call('Input.dispatchKeyEvent',{type:'keyUp',code:'Digit'+key,key:String(key),windowsVirtualKeyCode:48+key})
   let matched=false
   for(let i=0;i<20&&!matched;i++){
    await pause(55)
    matched=await evaluate('(()=>{const s=JSON.parse(document.body.dataset.skills);return '+condition+'})()')
   }
   assert(matched,file+' tecla '+key+' '+await evaluate('document.body.dataset.skills'))
   await evaluate("window.dispatchEvent(new Event('blur'))")
   await pause(90)
  }
  console.log(file+' · carregou e respondeu aos seis comandos')
 }
 assert.deepEqual(errors,[])
}finally{
 ws?.close()
 proc.kill()
 await stopped
 try{await rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:150})}catch{}
}
