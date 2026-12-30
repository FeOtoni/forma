import assert from 'node:assert/strict'
import {loadJournal,saveJournal} from './storage.js'
const data={logs:[{date:'2026-02-08',w:64}]}
const env={FORMA_SYNC_URL:'https://example.supabase.co/functions/v1/forma-sync',FORMA_SYNC_TOKEN:'mock',
  DB:{prepare:()=>({bind:id=>({first:()=>id==='alice'?{rev:4,payload:JSON.stringify(data)}:null})})}}
let records=new Map()
globalThis.fetch=async (url,opts)=>{
 assert.equal(opts.headers['x-forma-token'],'mock')
 const {owner,op,rev,data}=JSON.parse(opts.body),current=records.get(owner)||{rev:0,data:null}
 if(op==='read')return Response.json(current)
 if(op==='seed'?current.rev!==0:current.rev!==rev)return Response.json({conflict:true})
 const next={rev:op==='seed'?rev:rev+1,data}
 records.set(owner,next)
 return Response.json({rev:next.rev})
}
assert.deepEqual(await saveJournal(env,'alice',0,data),{conflict:true})
assert.deepEqual(await Promise.all([loadJournal(env,'alice'),loadJournal(env,'alice')]),[{rev:4,data},{rev:4,data}])
assert.deepEqual(await loadJournal(env,'bob'),{rev:0,data:null})
assert.deepEqual(await saveJournal(env,'alice',4,{logs:[]}),{rev:5})
assert.deepEqual(await saveJournal(env,'alice',4,data),{conflict:true})
assert.deepEqual(await loadJournal(env,'alice'),{rev:5,data:{logs:[]}})
globalThis.fetch=async()=>new Response(null,{status:503})
await assert.rejects(loadJournal(env,'alice'))
await assert.rejects(saveJournal(env,'alice',5,data))
console.log('OK: import, isolation, revision control, outage')
