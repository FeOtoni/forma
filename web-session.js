export const hosted=globalThis.location?.hostname?.endsWith('.netlify.app')
const storageKey='forma.personal.v1'
export const readLocal=()=>JSON.parse(localStorage.getItem(storageKey)||'null')
export function writeLocal(data,rev){
 const current=readLocal()
 if((current?.rev??0)!==rev)return false
 localStorage.setItem(storageKey,JSON.stringify({data,rev:rev+1}))
 return true
}
export async function applyPreset(fragment){
 if(!/^[-_A-Za-z0-9]{43}$/.test(fragment))throw Error()
 // Only a device holding the personal link can open the initial settings.
 const bytes=Uint8Array.from(atob(fragment.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt'])
 const r=await fetch('/initial.bin',{cache:'no-store'})
 if(!r.ok)throw Error()
 const block=new Uint8Array(await r.arrayBuffer())
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:block.slice(0,12)},key,block.slice(12))
 const p=JSON.parse(new TextDecoder().decode(raw))
 const info=readLocal()
 if(info?.data?.setupDone)return
 const data=info?.data||{goal:3,logs:[]}
 data.height??=p.height
 data.factor??=data.target?null:p.factor
 data.distribution??=p.distribution
 data.objective??=p.objective
 const row=data.logs.find(r=>r.date===p.date)
 if(!row)data.logs.push({date:p.date,w:p.weight})
 else row.w??=p.weight
 data.logs.sort((a,b)=>a.date.localeCompare(b.date))
 data.setupDone=true
 if(!writeLocal(data,info?.rev||0))throw Error()
}
export async function startSession(load,toast){
 if(!hosted)return load()
 const hash=location.hash
 if(hash.startsWith('#perfil=')){
  history.replaceState(null,'','/')
  try{await applyPreset(hash.slice(8));localStorage.setItem('forma.mode','local')}
  catch{toast('Não foi possível importar. Abra Meu perfil para ajustar os dados.')}
 }
 if(hash.startsWith('#connect=')){
  history.replaceState(null,'','/')
  try{
   const result=await fetch('/api/connect',{method:'POST',headers:{'X-Forma':'1','Content-Type':'text/plain'},body:hash.slice(9)})
   if(!result.ok)throw Error()
   localStorage.setItem('forma.mode','cloud')
  }catch{toast('O acesso à nuvem expirou. Você pode continuar neste dispositivo.')}
 }
 return load()
}
export function unlock(local){
 if(!hosted)return
 const out=document.getElementById('logout')
 out.hidden=local
 out.onclick=async()=>{
  out.disabled=true
  try{
   const r=await fetch('/api/logout',{method:'POST',headers:{'X-Forma':'1'}})
   if(!r.ok)throw Error()
   localStorage.setItem('forma.mode','local')
   location.replace('/')
  }catch{out.disabled=false;out.textContent='Tentar sair'}
 }
}
