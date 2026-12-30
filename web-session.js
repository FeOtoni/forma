export const hosted=globalThis.location?.hostname?.endsWith('.netlify.app')
let failed=false
export function askLogin(){
 const gate=document.getElementById('gate')
 document.body.classList.add('locked')
 gate.hidden=false
 gate.innerHTML='<div class="gate-card"><img src="/icon.png" width="70" height="70" alt=""><h1>Seu corpo em movimento</h1><p>'+(failed?'A conexão expirou. Tente novamente pelo mesmo navegador.':'Entre com a conta que você usa no Forma para ver suas medidas, treinos e evolução.')+'</p><a class="primary" href="/api/start">Entrar no Forma</a><small>Você vai confirmar o acesso na página privada do Forma e voltar para cá.</small></div>'
}
export async function startSession(load){
 if(!hosted)return load()
 const hash=location.hash
 if(hash.startsWith('#connect=')){
  history.replaceState(null,'','/')
  try{
   const result=await fetch('/api/connect',{method:'POST',headers:{'X-Forma':'1','Content-Type':'text/plain'},body:hash.slice(9)})
   if(!result.ok)throw Error()
  }catch{failed=true;return askLogin()}
 }
 return load()
}
export function unlock(){
 if(!hosted)return
 document.body.classList.remove('locked')
 document.getElementById('gate').hidden=true
 const out=document.getElementById('logout')
 out.hidden=false
 out.onclick=async()=>{
  out.disabled=true
  try{
   const r=await fetch('/api/logout',{method:'POST',headers:{'X-Forma':'1'}})
   if(!r.ok)throw Error()
   location.replace('/')
  }catch{out.disabled=false;out.textContent='Tentar sair'}
 }
}
