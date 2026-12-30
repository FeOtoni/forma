import assert from 'node:assert/strict'
import {createInterface} from 'node:readline'
import handler from './netlify/functions/forma.mjs'
import {authorize} from './connect.js'
import {audience} from './device.js'
const request=(path,cookie='',method='GET',body,origin=audience)=>new Request(audience+'/api/'+path,{method,body,headers:{Origin:origin,'X-Forma':'1',Cookie:cookie,'oai-authenticated-user-id':'forged'}})
assert.equal((await handler(request('data'))).status,401)
assert.equal((await handler(request('connect','','POST','invalid'))).status,401)
assert.equal((await handler(request('data','','PUT','{}','https://other.test'))).status,403)
const start=await handler(request('start'))
assert.equal(start.status,303)
const link=start.headers.get('location'),pending=start.headers.get('set-cookie').split(';')[0]
assert.equal((await authorize(new Request(link),{})).status,403)
assert.equal((await handler(request('logout','','POST'))).status,204)
if(process.argv.includes('--live')){
 const key=(await createInterface({input:process.stdin})[Symbol.asyncIterator]().next()).value
 const login=await authorize(new Request(link,{headers:{'oai-authenticated-user-id':'smoke-chrome-230211'}}),{FORMA_DEVICE_KEY:key,DB:{prepare:()=>({bind:()=>({first:()=>null})})}})
 assert.equal(login.status,303)
 const jwt=new URL(login.headers.get('location')).hash.slice(9)
 assert.equal((await handler(request('connect','__Host-forma-pending=other','POST',jwt))).status,401)
 const response=await handler(request('connect',pending,'POST',jwt))
 assert.equal(response.status,204)
 const session=response.headers.getSetCookie()[0].split(';')[0]
 const result=await handler(request('data',session))
 console.log('Read',result.status)
 assert.equal(result.status,200)
 assert.deepEqual(await result.json(),{rev:0,data:null})
 console.log('Session OK')
}
console.log('Access tests OK')
process.exit()
