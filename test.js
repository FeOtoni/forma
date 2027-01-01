import {Window} from 'happy-dom'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import worker from './dist/server/index.js'
let w=new Window({url:'https://test.local/',settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true}})
for(let k of ['window','document','FormData','scrollTo'])globalThis[k]=w[k]
let sql=new DatabaseSync(':memory:')
sql.exec(fs.readFileSync('drizzle/0000_goofy_agent_zero.sql','utf8'))
const DB={prepare(q){return {bind(...a){let s=sql.prepare(q);return {first:()=>s.get(...a),run:()=>({meta:s.run(...a)})}}}}}
let get=(path,opts={},user='u')=>worker.fetch(new Request('https://test.local'+path,{...opts,headers:{...opts.headers,'oai-authenticated-user-id':user}}),{DB})
globalThis.fetch=async(path,opts)=>{if(path==='/studio.bin')throw Error('mock');return get(path,opts)}
const tick=()=>new Promise(r=>setTimeout(r,20))
document.write(await (await get('/')).text())
await import('./app.js')
await tick()
const el=q=>document.querySelector(q),click=q=>el(q).click(),fill=(key,v)=>el('[name="'+key+'"]').value=v
assert.match(el('#mode').textContent,/Demonstração/)
click('#add');click('#sheet [data-edit="0"]');fill('w','67.8');click('#submit');await tick()
assert.equal((await (await get('/api/data')).json()).data.logs.length,1)
assert.match(el('#summary').textContent,/67,8/)
click('#profile');fill('factor','1.5');click('#submit');await tick()
assert.match(el('#summary').textContent,/102 g/)
click('#add');click('#sheet [data-edit="3"]');click('[type="checkbox"]');click('#submit');await tick()
click('[data-part="0"]');assert.match(el('#sheet').textContent,/1 de 3/)
click('#close');click('#install');assert.match(el('#sheet').textContent,/Safari/)
assert.equal((await (await get('/api/data',{},'other')).json()).data,null)
assert.equal((await get('/api/data',{},'')).status,401)
assert.equal((await get('/api/data',{method:'PUT',headers:{'X-Forma':'1'},body:JSON.stringify({rev:0,data:{logs:[]}})})).status,409)
console.log('OK')
process.exit()
