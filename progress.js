import {review} from './measures.js'
export function progress(data,day,num){
 const rows=data.logs.filter(row=>row.date<=day())
 const now=rows.filter(r=>r.date>=day(6)&&r.train?.length).length
 const prev=rows.filter(r=>r.date>=day(13)&&r.date<day(6)&&r.train?.length).length
 const change=(title,values,unit)=>{
   const series=values.filter(v=>typeof v==='number'&&v>0)
   const diff=series.at(-1)-series[0]
   const note=series.length>1?(diff>0?'+':'')+num(diff)+' '+unit+' desde o início':series.length?'Medida inicial':'Registrar'
   return '<div><span>'+title+'</span><b>'+num(series.at(-1))+' '+unit+'</b><small>'+note+'</small></div>'
 }
 return '<section class="objective"><div class="flex"><h2>Emagrecimento e definição</h2><button class="accent" data-edit="2">Medir</button></div><div class="metrics">'+change('Peso',rows.map(r=>r.w),'kg')+change('Cintura',review(rows).history.map(r=>r.m?.[2]),'cm')+'<div><span>Treinos · 7 dias</span><b>'+now+' '+(now===1?'dia':'dias')+'</b><small>'+prev+' nos 7 dias anteriores</small></div></div><p>Compare a cintura, o peso e a regularidade no treino. Medidas isoladas não distinguem gordura de músculo.</p></section>'
}
