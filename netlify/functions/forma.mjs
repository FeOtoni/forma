import {challenge,issuer,audience,verify} from '../../device.js'
import {randomBytes} from 'node:crypto'
export const config={path:'/api/*'}
const endpoint='https://wqerfsqkltpsqlirgwdx.supabase.co/functions/v1/forma-device'
const noStore={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}
const empty=status=>new Response(null,{status,headers:noStore})
const cookie=(name,value,seconds)=>'__Host-forma-'+name+'='+value+'; HttpOnly; Secure; Path=/; SameSite=Lax; Max-Age='+seconds
export default async function handler(req){
 const url=new URL(req.url)
 if(url.origin!==audience)return empty(403)
 const read=req.method==='GET'
 if(!read&&(req.headers.get('Origin')!==audience||req.headers.get('X-Forma')!=='1'))return empty(403)
 const cookies=Object.fromEntries((req.headers.get('Cookie')||'').split(';').map(p=>p.trim().split('=')))
 if(url.pathname==='/api/start'&&read){
  const proof=randomBytes(32).toString('base64url')
  return new Response(null,{status:303,headers:{...noStore,Location:issuer+'/connect/'+await challenge(proof),'Set-Cookie':cookie('pending',proof,600)}})
 }
 if(url.pathname==='/api/logout'&&req.method==='POST'){
  return new Response(null,{status:204,headers:{...noStore,'Set-Cookie':cookie('session','',0)}})
 }
 if(url.pathname==='/api/connect'&&req.method==='POST'){
  const token=await req.text(),proof=cookies['__Host-forma-pending']
  try{await verify(token,proof,true)}catch{return empty(401)}
  const h=new Headers(noStore)
  h.append('Set-Cookie',cookie('session',proof+'~'+token,2592000))
  h.append('Set-Cookie',cookie('pending','',0))
  return new Response(null,{status:204,headers:h})
 }
 if(url.pathname!=='/api/data'||(!read&&req.method!=='PUT'))return empty(404)
 const [proof,token]=(cookies['__Host-forma-session']||'').split('~')
 try{await verify(token,proof)}catch{return empty(401)}
 let body={op:'read'}
 if(!read){
  const raw=await req.text()
  if(raw.length>1800000)return empty(413)
  try{const {rev,data}=JSON.parse(raw);body={op:'save',rev,data}}catch{return empty(400)}
 }
 try{
  const res=await fetch(endpoint,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','x-device-session':token,'x-device-proof':proof},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)})
  if(![200,409].includes(res.status))return empty([400,401].includes(res.status)?res.status:503)
  return Response.json(await res.json(),{status:res.status,headers:noStore})
 }catch{return empty(503)}
}
