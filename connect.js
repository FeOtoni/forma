import {SignJWT,importJWK} from 'jose'
import {issuer,audience} from './device.js'
import {openProfile} from './profile-start.js'
export async function authorize(req,env){
 const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}
 const owner=req.headers.get('oai-authenticated-user-id')
 const challenge=new URL(req.url).pathname.split('/')[2]
 if(!owner||!env.FORMA_DEVICE_KEY||req.method!=='GET'||!/^[-_A-Za-z0-9]{43}$/.test(challenge))
  return new Response('Acesso indisponível.',{status:403,headers})
 try{
  await openProfile(req,env,owner)
  const key=await importJWK(JSON.parse(env.FORMA_DEVICE_KEY),'ES256')
  const token=await new SignJWT({challenge}).setProtectedHeader({alg:'ES256'}).setSubject(owner)
   .setIssuer(issuer).setAudience(audience).setIssuedAt().setExpirationTime('30d').sign(key)
  return new Response(null,{status:303,headers:{...headers,Location:audience+'/#connect='+token}})
 }catch{return new Response('Não foi possível abrir seu histórico. Volte ao Forma e tente novamente.',{status:503,headers})}
}
