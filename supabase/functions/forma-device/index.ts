import {verify} from './device.js'
const headers={'Cache-Control':'private, no-store'}
Deno.serve(async req=>{
 if(req.method!=='POST')return new Response(null,{status:405})
 let owner
 try{
  owner=await verify(req.headers.get('x-device-session'),req.headers.get('x-device-proof'))
 }catch{return new Response(null,{status:401})}
 let body
 try{body=await req.json()}catch{return new Response(null,{status:400})}
 const read=body?.op==='read'
 if(!read&&(body?.op!=='save'||!Number.isSafeInteger(body.rev)||body.rev<0||
   !Array.isArray(body.data?.logs)||'demo' in body.data||JSON.stringify(body.data).length>1800000))
   return new Response(null,{status:400})
 const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
 const res=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/'+(read?'forma_read':'forma_save'),{
  method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
  body:JSON.stringify(read?{p_owner:owner}:{p_owner:owner,p_rev:body.rev,p_data:body.data})
 })
 if(!res.ok)return new Response(null,{status:502})
 const result=await res.json()
 return Response.json(result,{headers,status:result.conflict?409:200})
})
