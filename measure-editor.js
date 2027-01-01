import {measurements,snapshot} from './avatar.js'
import {reasons,repeatedFifties} from './measures.js'
const $=id=>document.getElementById(id)
const notes=[
 'Passe a fita ao redor dos dois ombros, pela parte mais larga, com os braços soltos.',
 'Com o braço relaxado, meça a volta no meio entre o ombro e o cotovelo.',
 'Após expirar normalmente, meça entre a última costela e o topo do quadril.',
 'Com os pés juntos, contorne a parte mais larga dos glúteos.',
 'Em pé, meça uma coxa na parte mais larga, logo abaixo da dobra do glúteo.',
 'Com o peso nos dois pés, meça a parte mais larga de uma panturrilha.',
 'Passe a fita na altura mais larga do busto e mantenha-a horizontal nas costas.'
]
export function measureEditor({base,date,model,show,save,day,editor,field,num,preset}){
 const row=base.logs.find(r=>r.date===date)||{date}
 const prior=snapshot({...base,logs:base.logs.filter(r=>r.date!==date)},date)
 const state=snapshot(base,date)
 const original=reasons(repeatedFifties(base.logs).has(date)?{...row,flagged:row.m}:row,prior.m)
 let picked=preset??2,angle=0
 const canvas=document.querySelector('canvas')
 const fields=measurements.map((name,i)=>field('m'+i,name+' (cm)',row.m?.[i],1,400,0.1)).join('')
 const versions=(row.previousMeasures||[]).map(m=>'<p>'+m.map((n,i)=>n?measurements[i]+' '+num(n)+' cm':'').filter(Boolean).join(' · ')+'</p>').join('')
 show('Molde seu avatar','<div id="fitting"><div id="mirror"><div id="fitCanvas"></div><div><b id="guideTitle"></b><p id="guide"></p><small id="fitInfo"></small><button type="button" id="fitTurn" class="accent">Girar 90°</button></div></div><div id="tapeFields"><label>Data<input type="date" id="measureDay" required value="'+date+'" max="'+day()+'"></label>'+field('height','Altura (cm)',base.height,80,250,0.1)+fields+'</div></div><div id="verify"></div><p>Use a fita nivelada, sem apertar e sempre do mesmo lado. Campos vazios conservam os dados anteriores. O avatar é uma estimativa.</p>'+(versions?'<details><summary>Valores anteriores desta data</summary>'+versions+'</details>':''),()=>{
  const {next,issues}=read()
  if(!next.m.some(Boolean)){$('error').textContent='Informe pelo menos uma medida.';return}
  if(issues.some(Boolean)){
   const changed=next.m.some((n,i)=>n&&n!==row.m?.[i])
   const newIssue=issues.some((why,i)=>why&&(!original[i]||next.m[i]!==row.m?.[i]))
   if(!$('verified')?.checked&&(!changed||newIssue)){
    $('error').textContent='Revise as medidas sinalizadas ou confirme os valores para salvar.'
    $('verify').scrollIntoView({block:'center'});return
   }
   if($('verified')?.checked)issues.forEach((why,j)=>{if(why)next.verified[j]=next.m[j]})
  }
  if(row.m?.some((n,i)=>n&&n!==next.m[i]))next.previousMeasures=[...(row.previousMeasures||[]),row.m]
  const logs=base.logs.filter(r=>r.date!==date).concat(next).sort((a,b)=>a.date.localeCompare(b.date))
  save({...base,height:+form.elements.height.value||base.height,logs})
 },'Salvar medidas')
 const form=$('sheet').querySelector('form')
 $('sheet').classList.add('fitting')
 $('fitCanvas').append(canvas)
 $('fitTurn').onclick=()=>model?.rotate((++angle)*Math.PI/2)
 function read(){
  const m=measurements.map((_,j)=>+form.elements['m'+j].value||row.m?.[j]||null)
  const verified=m.map((n,i)=>row.verified?.[i]===n?n:null)
  const flagged=m.map((n,i)=>original[i]&&row.m?.[i]===n?n:null)
  const next={...row,m,verified,flagged}
  if(repeatedFifties([...base.logs.filter(r=>r.date<date),next]).has(date))
   next.flagged=m.map(n=>n===50?n:null)
  return {next,issues:reasons(next,prior.m)}
 }
 function preview(){
  const height=+form.elements.height.value||state.height
  const {next,issues}=read()
  const m=next.m.map((v,i)=>!issues[i]&&v?v:prior.m[i])
  const rings=model?.update({...state,height,m},false)
  model?.measure(picked)
  $('guideTitle').textContent=measurements[picked]
  $('guide').textContent=notes[picked]
  const warning=rings&&m[picked]&&Math.abs(m[picked]-rings[picked].cm)>1
  $('fitInfo').textContent=issues[picked]?'Revisar · Fora do modelo':!model?'Prévia 3D indisponível':!height?'Informe a altura para calibrar.':warning?'Limite visual. A medida será salva como digitada.':m[picked]?num(m[picked])+' cm · Prévia':'Sem medida · Estimativa'
  $('fitInfo').classList.toggle('warn',!!warning||!!issues[picked])
  issues.forEach((why,i)=>form.elements['m'+i].classList.toggle('suspect',!!why))
  const list=issues.map((why,i)=>why?measurements[i]+' '+num(next.m[i])+' cm':'').filter(Boolean).join(', ')
  if($('verify').dataset.list!==list){
   $('verify').dataset.list=list
   $('verify').innerHTML=list?'<strong>Confira antes de salvar</strong><p>'+list+'. '+[...new Set(issues.filter(Boolean))].join(' · ')+'. Essas medidas não alteram a prévia. Você pode corrigir uma por vez e manter as demais pendentes.</p><label class="check"><input type="checkbox" id="verified">Medi novamente e confirmo os valores sinalizados</label>':''
  }
 }
 measurements.forEach((_,i)=>{
  const el=form.elements['m'+i]
  if(row.m?.[i]||prior.m[i])el.placeholder=num(row.m?.[i]||prior.m[i])
  el.onfocus=()=>{picked=i;preview()}
 })
 form.oninput=e=>{$('error').textContent='';if(e.target.id!=='verified')preview()}
 $('measureDay').onchange=e=>{if(e.target.validity.valid&&e.target.value!==date)editor(2,e.target.value,picked)}
 preview()
}
