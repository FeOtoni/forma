import {jwtVerify,importJWK,base64url} from 'npm:jose@6.3.1'
export const audience='https://forma-3d-3iyy.netlify.app'
export const issuer='https://forma-movimento-3d.speedyhelix8.chatgpt.site'
const pub={"kty":"EC","x":"qfv4vVt1Sid66kl6_BabKkXg7ELZHPfWZ1G1jDb2Jt4","y":"pBuWn45K2E0ng3CNCLnmjmnfiPH2aVbXkqnWxLb9qB4","crv":"P-256"}
export async function challenge(secret){
 return base64url.encode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret))))
}
export async function verify(token,proof,fresh=false){
 if(!proof||!token)throw Error('No session')
 const {payload}=await jwtVerify(token,await importJWK(pub,'ES256'),{
  issuer,audience,algorithms:['ES256'],requiredClaims:['sub','exp','iat'],maxTokenAge:fresh?'3m':'30d'
 })
 if(payload.challenge!==await challenge(proof))throw Error('Invalid device')
 return payload.sub
}
