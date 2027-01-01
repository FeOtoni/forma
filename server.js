import {authorize} from './connect.js'
import {openProfile} from './profile-start.js'
import {saveJournal} from './storage.js'
import files from './assets.json'
const headers={'cache-control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}
const json=(a,status=200)=>Response.json(a,{headers,status})
export default {async fetch(req,env){
 let url=new URL(req.url),path=url.pathname
 if(path.startsWith('/connect/'))return authorize(req,env)
 if(path==='/api/data'){
  let owner=req.headers.get('oai-authenticated-user-id')
  if(!owner)return json({},401)
  if(req.method==='GET'){
   try{return json(await openProfile(req,env,owner))}catch{return json({},503)}
  }
  if(req.method!=='PUT'||req.headers.get('X-Forma')!=='1'||req.headers.get('sec-fetch-site')==='cross-site')return json({},403)
  let raw=await req.text()
  if(raw.length>1800000)return json({},413)
  let record
  try{record=JSON.parse(raw)}catch{return json({},400)}
  const {rev,data}=record||{}
  if(!Number.isSafeInteger(rev)||rev<0||!Array.isArray(data?.logs)||'demo' in data)return json({},400)
  try{
   const result=await saveJournal(env,owner,rev,data)
   return result.conflict?json({},409):json(result)
  }catch{return json({},503)}
 }
 const file=files[path==='/'?'/index.html':path]
 if(!file)return new Response('Não encontrado',{status:404})
 return new Response(Uint8Array.from(atob(file[1]),c=>c.charCodeAt(0)),{headers:{...headers,'content-type':file[0]}})
}}
