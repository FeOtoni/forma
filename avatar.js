import {review} from "./measures.js"
// Normalized Antonia Polygon mesh units. Estimates are relative, not diagnostic.
export const groups=['Ombros','Braços','Abdômen','Glúteos','Coxas','Panturrilhas','Peitoral','Costas']
export const palette=['#b691ff','#62ccff','#54e5c3','#ff86b7','#ffaf6a','#ece577','#96a9ff','#5ce7eb']
export const measurements=['Ombros','Braços','Cintura','Quadril','Coxas','Panturrilhas','Tórax']
const clip=(v,min,max)=>Math.max(min,Math.min(max,v))
export function snapshot(data,when){
 const rows=data.logs.filter(r=>r.date<=when)
 const ago=new Date(when+'T12:00:00Z')
 ago.setUTCDate(ago.getUTCDate()-6)
 const start=ago.toISOString().slice(0,10),week=rows.filter(r=>r.date>=start)
 const counts=groups.map((_,i)=>week.filter(r=>r.train?.includes(i)).length)
 const weight=rows.findLast(r=>r.w>0)?.w
 const height=data.height
 const {m,pending}=review(rows)
 return {distribution:data.distribution,weight,height,m,pending,counts,levels:counts.map(n=>Math.min(1,n/(data.goal||3))),when}
}
// Coordinates use one percent of standing height. The two full-body targets
// share the same topology as the posed adult base and preserve joint landmarks.
export function shape({weight,height,m,distribution}){
 const index=weight?weight/((height||168)/100)**2:22
 const mass=clip((index-20)/13,-.25,1.34)
 const bias=distribution==='upper'?1:distribution==='lower'?-.78:0
 return {mass,bias:Math.max(.13,mass)*bias,m,height}
}
export function decode(buf){
 const [n,count]=new Uint32Array(buf,0,2)
 let offset=8
 function block(type,size){const a=new type(buf,offset,size);offset+=a.byteLength;return a}
 const base=Float32Array.from(block(Int16Array,n*3),v=>v/250)
 const targets=block(Int16Array,n*6)
 const uv=Float32Array.from(block(Int16Array,n*2),v=>v/32000)
 const info=block(Uint8Array,n*2)
 const idx=block(Uint16Array,count)
 return {base,targets,uv,info,idx}
}
export function reshape(base,targets,out,{mass,bias}){
 for(let i=0;i<base.length;i++)out[i]=base[i]+(targets[i]*mass+targets[base.length+i]*bias)/2000
}
