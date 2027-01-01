// Normalized MakeHuman mesh units. Estimates are relative, not diagnostic.
export const groups=['Ombros','Braços','Abdômen','Glúteos','Coxas','Panturrilhas','Peitoral','Costas']
export const palette=['#b691ff','#62ccff','#54e5c3','#ff86b7','#ffaf6a','#ece577','#96a9ff','#5ce7eb']
export const measurements=['Ombros','Braços','Cintura','Quadril','Coxas','Panturrilhas','Tórax']
const clip=(v,min,max)=>Math.max(min,Math.min(max,v))
const mix=(a,b,t)=>a+(b-a)*t
const sm=(a,b,x)=>{const t=clip((x-a)/(b-a),0,1);return t*t*(3-2*t)}
export function snapshot(data,when){
 const rows=data.logs.filter(r=>r.date<=when)
 const ago=new Date(when+'T12:00:00Z')
 ago.setUTCDate(ago.getUTCDate()-6)
 const start=ago.toISOString().slice(0,10),week=rows.filter(r=>r.date>=start)
 const counts=groups.map((_,i)=>week.filter(r=>r.train?.includes(i)).length)
 const weight=rows.findLast(r=>r.w>0)?.w
 const height=data.height
 const m=measurements.map((_,i)=>rows.findLast(r=>r.m?.[i]>0)?.m[i])
 return {distribution:data.distribution,weight,height,m,counts,levels:counts.map(n=>Math.min(1,n/(data.goal||3))),when}
}
export function shape({weight,height,m,distribution}){
 const h=height||168
 const ratio=weight?weight/(.000011985*h**3):1
 const morph=clip((ratio-1)*3.5,-1,1)
 const full=clip(Math.sqrt(ratio/(1+.14*morph))-1,-.16,.37)
 const bias=distribution==='upper'?1:distribution==='lower'?-.7:0
 return {morph,full,m,height,bias}
}
export function reshape(base,delta,out,{morph,full,bias}){

 const offset=morph<0?base.length:0
 for(let i=0;i<base.length;i+=3){
  const s=Math.sign(base[i]),u=Math.abs(base[i]),v=base[i+1]
  const definition=Math.max(bias,0)*(1-sm(39,51,v))
  const pos=k=>base[i+k]+(delta[offset+i+k]*Math.abs(morph)*(1-definition*.68)+delta[base.length*2+i+k]*definition*.65)/2000
  let x=Math.abs(pos(0)),y=pos(1),z=pos(2)
  const armMask=v>50?sm(9.4,13.4,u+Math.min(0,v-73)*.57):0
  const neck=1-sm(78,87,v)
  const leg=1-sm(38,54,v)
  const bottom=sm(4,16,v)
  const top=sm(62,71,v),back=1-sm(49,61,v)
  const biasSize=bias*Math.max(.03,full)
  const torso=full*(1.08-.40*top-.45*back)+biasSize*(.67+.04*top-.91*back)
  const legSize=bottom*mix(full*.48,full*.94,sm(24,35,v))*(1-bias*.62)
  let tx=x*(1+torso*neck)
  let tz=z+(z-2.5)*neck*(torso*1.19+full*.32)+sm(3,8,z)*sm(49,59,v)*(1-sm(61,69,v))*full*5
  // Keep the inner thighs near the midline and allow the stance to widen.
  let lx=x+(x-6.1)*legSize+sm(3,8,u)*full*3.6*(1-bias*.55)-.085*(47-v)
  lx=Math.max(.065,lx)
  const lz=z+(z-2.8)*legSize
  tx=mix(tx,lx,leg);tz=mix(tz,lz,leg)
  if(armMask){
   const angle=-.39+full*.38+biasSize*.06
   const r=sm(57,70,v)*(full*1.1+biasSize*.82)
   const cx=12+(79-v)*.65
   const ax=x+(x-cx)*r+full*8+biasSize*6
   const az=z+(z-(3+Math.max(0,68-v)*.74))*r
   x=mix(tx,11+Math.cos(angle)*(ax-11)-Math.sin(angle)*(v-80),armMask)
   y+=armMask*(Math.sin(angle)*(ax-11)+(Math.cos(angle)-1)*(v-80))
   z=mix(tz,az,armMask)
  }else{x=tx;z=tz}
  out[i]=s*x;out[i+1]=y-50;out[i+2]=z
 }
}
