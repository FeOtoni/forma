import { timingSafeEqual } from 'node:crypto'

// Replace the placeholder with a SHA-256 fingerprint at deploy time only.
const expected = '__BRIDGE_FINGERPRINT__'
const headers = {'Cache-Control':'no-store'}
Deno.serve(async req => {
  if (req.method !== 'POST') return new Response(null,{status:405})
  const token=req.headers.get('x-forma-token') || ''
  const enc=new TextEncoder()
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(token)))
  const hash=Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('')
  if (!token || expected.length!==64 || !timingSafeEqual(enc.encode(hash),enc.encode(expected))) {
    return new Response(null,{status:401})
  }
  const {owner,op,rev,data}=await req.json()
  if(typeof owner!=='string'||!owner||!['read','save','seed'].includes(op))return new Response(null,{status:400})
  const read=op==='read'
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const result=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/'+(read?'forma_read':'forma_save'),{
    method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify(read?{p_owner:owner}:{p_owner:owner,p_rev:rev,p_data:data,p_seed:op==='seed'})
  })
  if(!result.ok)return new Response(null,{status:502})
  return Response.json(await result.json(),{headers})
})
