import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('drizzle/0000_goofy_agent_zero.sql','utf8'))
const DB={prepare(q){return {bind(...a){let s=db.prepare(q);return {first:()=>s.get(...a),run:()=>({meta:s.run(...a)})}}}}}
http.createServer(async(req,res)=>{
 let chunks=[];for await(let v of req)chunks.push(v)
 let h=new Headers(req.headers);h.set('oai-authenticated-user-id','preview')
 const worker=(await import('./dist/server/index.js?'+fs.statSync('dist/server/index.js').mtimeMs)).default
 let r=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method,headers:h,body:chunks.length?Buffer.concat(chunks):undefined}),{DB})
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
}).listen(Number(process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:4173),'127.0.0.1')
