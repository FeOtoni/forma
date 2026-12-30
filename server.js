import files from './assets.json'
const headers={'cache-control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
const json=(a,status=200)=>Response.json(a,{headers,status})
export default {async fetch(req,env){
 let url=new URL(req.url),path=url.pathname
 if(path==='/api/data'){
  let owner=req.headers.get('oai-authenticated-user-id')
  if(!owner)return json({},401)
  if(req.method==='GET'){
   let row=await env.DB.prepare('SELECT rev,payload FROM records WHERE owner=?').bind(owner).first()
   return json(row?{rev:row.rev,data:JSON.parse(row.payload)}:{rev:0,data:null})
  }
  if(req.method!=='PUT'||req.headers.get('X-Forma')!=='1'||req.headers.get('sec-fetch-site')==='cross-site')return json({},403)
  let raw=await req.text()
  if(raw.length>1800000)return json({},413)
  let {rev,data}=JSON.parse(raw)
  if(!Number.isSafeInteger(rev)||!Array.isArray(data?.logs)||data.demo)return json({},400)
  let result=rev===0?await env.DB.prepare('INSERT OR IGNORE INTO records(owner,rev,payload) VALUES(?,1,?)').bind(owner,JSON.stringify(data)).run():
   await env.DB.prepare('UPDATE records SET rev=rev+1,payload=? WHERE owner=? AND rev=?').bind(JSON.stringify(data),owner,rev).run()
  return result.meta.changes===1?json({rev:rev+1}):json({},409)
 }
 const file=files[path==='/'?'/index.html':path]
 if(!file)return new Response('Não encontrado',{status:404})
 return new Response(Uint8Array.from(atob(file[1]),c=>c.charCodeAt(0)),{headers:{...headers,'content-type':file[0]}})
}}
