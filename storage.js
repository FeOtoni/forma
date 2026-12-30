// Identity is provided only by the private Sites gateway, never from request JSON.
async function remote(env,owner,op,record={}){
  const result=await fetch(env.FORMA_SYNC_URL,{
    method:'POST',
    headers:{'Content-Type':'application/json','x-forma-token':env.FORMA_SYNC_TOKEN},
    body:JSON.stringify({owner,op,...record}),
    redirect:'error',signal:AbortSignal.timeout(12000)
  })
  if(!result.ok) throw Error('Sync unavailable')
  const value=await result.json()
  if(!Number.isSafeInteger(value?.rev)&&value?.conflict!==true)throw Error('Invalid response')
  return value
}
async function legacy(env,owner){
  const row=await env.DB.prepare('SELECT rev,payload FROM records WHERE owner=?').bind(owner).first()
  return row?{rev:row.rev,data:JSON.parse(row.payload)}:{rev:0,data:null}
}
function enabled(env){
  if(!env.FORMA_SYNC_URL&&!env.FORMA_SYNC_TOKEN)return false
  if(!env.FORMA_SYNC_TOKEN||!/^https:\/\/[a-z0-9]+\.supabase\.co\/functions\/v1\/forma-sync$/.test(env.FORMA_SYNC_URL))throw Error('Missing configuration')
  return true
}
export async function loadJournal(env,owner){
  if(!enabled(env))return legacy(env,owner)
  const current=await remote(env,owner,'read')
  if(current.rev!==0)return current
  const old=await legacy(env,owner)
  if(!old.rev)return current
  const seed=await remote(env,owner,'seed',old)
  if(seed.conflict)return remote(env,owner,'read')
  return old
}
export async function saveJournal(env,owner,rev,data){
  if(enabled(env)){
    if(rev===0 && (await legacy(env,owner)).rev)return {conflict:true}
    return remote(env,owner,'save',{rev,data})
  }
  const result=rev===0?await env.DB.prepare('INSERT OR IGNORE INTO records(owner,rev,payload) VALUES(?,1,?)').bind(owner,JSON.stringify(data)).run():
    await env.DB.prepare('UPDATE records SET rev=rev+1,payload=? WHERE owner=? AND rev=?').bind(JSON.stringify(data),owner,rev).run()
  return result.meta.changes===1?{rev:rev+1}:{conflict:true}
}
