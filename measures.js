// Broad review thresholds, not medical limits. Confirmation is value-specific.
const ranges=[[70,185],[15,70],[48,195],[60,205],[27,105],[18,75],[55,190]]
export function reasons(row,prior=[]){
 const values=row.m||[]
 const repeated=values.filter(v=>v===50).length>=3
 return ranges.map(([lo,hi],i)=>{
  const n=values[i]
  if(!n||row.verified?.[i]===n)return ''
  if(n===50&&(repeated||row.flagged?.[i]===n))return '50 cm em várias regiões'
  if(n<lo||n>hi)return 'Valor incomum para esta região'
  if(prior[i]&&Math.abs(n/prior[i]-1)>.32)return 'Mudança maior que 32%'
  return ''
 })
}
export function repeatedFifties(rows){
 const latest=Array(7).fill(null)
 for(const row of rows)row.m?.forEach((n,i)=>{if(n)latest[i]=row})
 const equal=latest.filter((r,i)=>r?.m[i]===50)
 return new Set(equal.length>=3?equal.map(r=>r.date):[])
}
export function review(rows){
 const repeated=repeatedFifties(rows)
 const m=Array(7).fill(null),pending=Array(7).fill(null),history=[]
 for(const row of rows){
  if(!row.m)continue
  const issues=reasons(repeated.has(row.date)?{...row,flagged:row.m}:row,m)
  issues.forEach((why,i)=>{
   if(!row.m[i])return
   pending[i]=why?{date:row.date,value:row.m[i],why}:null
   if(!why)m[i]=row.m[i]
  })
  history.push({date:row.date,issues,m:row.m.map((v,i)=>issues[i]?null:v)})
 }
 return {m,pending,history}
}
