import {measurements,snapshot} from './avatar.js'
const $=id=>document.getElementById(id)
const notes=['Passe a fita pela parte mais larga dos dois ombros.','Meça um braço relaxado, entre o ombro e o cotovelo.','Meça entre a última costela e o topo do quadril.','Passe a fita pela parte mais larga dos glúteos.','Meça uma coxa na parte mais larga.','Meça uma panturrilha na parte mais larga.','Meça ao redor do tórax na linha do busto.']
export function measureEditor({base,date,model,show,save,day,editor,field,num,preset}){
 const row=base.logs.find(r=>r.date===date)||{date}
 const prior=snapshot({...base,logs:base.logs.filter(r=>r.date!==date)},date)
 const state=snapshot(base,date)
 let picked=preset??2
 const canvas=document.querySelector('canvas')
 // Keep the WebGL context and return it to the dashboard when the sheet closes.
 const fields=measurements.map((name,i)=>field('m'+i,name+' (cm)',row.m?.[i],1,400,0.1)).join('')
 show('Molde seu avatar','<div id="fitting"><div id="mirror"><div id="fitCanvas"></div><div><b id="guideTitle"></b><p id="guide"></p><small id="fitInfo"></small><button type="button" id="fitTurn" class="accent">Girar 90°</button></div></div><div id="tapeFields"><label>Data<input type="date" id="measureDay" required value="'+date+'" max="'+day()+'"></label>'+field('height','Altura (cm)',base.height,80,250,0.1)+fields+'</div></div><p>O avatar é uma estimativa. Campos em branco usam a última medida disponível. Use sempre o mesmo lado do corpo.</p>',f=>{
  const next={...row,m:measurements.map((_,j)=>+f.get('m'+j)||null)}
  if(!next.m.some(Boolean)&&!row.m?.some(Boolean)){$('error').textContent='Informe pelo menos uma medida.';return}
  const logs=base.logs.filter(r=>r.date!==date).concat(next).sort((a,b)=>a.date.localeCompare(b.date))
  save({...base,height:+f.get('height')||base.height,logs})
 },'Salvar medidas')
 const form=$('sheet').querySelector('form')
 $('sheet').classList.add('fitting')
 $('fitCanvas').append(canvas)
 let angle=0
 $('fitTurn').onclick=()=>model?.rotate((++angle)*Math.PI/2)
 function preview(){
  const height=+form.elements.height.value||state.height
  const m=measurements.map((_,i)=>+form.elements['m'+i].value||prior.m[i])
  const rings=model?.update({...state,height,m},false)
  model?.measure(picked)
  $('guideTitle').textContent=measurements[picked]
  $('guide').textContent=notes[picked]
  const warning=rings&&m[picked]&&Math.abs(m[picked]-rings[picked].cm)>1
  $('fitInfo').textContent=!model?'Prévia 3D indisponível':!height?'Informe a altura para calibrar.':warning?'Limite visual. A medida será salva como digitada.':m[picked]?num(m[picked])+' cm · Prévia':'Sem medida · Estimativa'
  $('fitInfo').classList.toggle('warn',!!warning)
 }
 measurements.forEach((_,i)=>{
  const el=form.elements['m'+i]
  if(prior.m[i])el.placeholder=num(prior.m[i])
  el.onfocus=()=>{picked=i;preview()}
 })
 form.oninput=preview
 $('measureDay').onchange=e=>{if(e.target.validity.valid&&e.target.value!==date)editor(2,e.target.value,picked)}
 preview()
}
