// Rounded examples from TACO (NEPA/Unicamp, 4th edition) and USDA FoodData Central.
// The user can replace estimates with the label for the particular food.
export const foods=[
 ['Frango • peito grelhado',32],['Ovo cozido',13.3],['Carne moída • acém cozido',26.7],['Patinho grelhado',35.9],
 ['Tilápia grelhada',26],['Salmão grelhado',23.9],['Atum em conserva drenado',26],['Sardinha em conserva',24.6],
 ['Arroz branco cozido',2.5],['Feijão carioca cozido',4.8],['Feijão preto cozido',4.5],['Lentilha cozida',6.3],
 ['Grão-de-bico cozido',8.9],['Tofu',6.6],['Leite integral',3],['Iogurte natural',4.1],['Queijo minas frescal',17.4],
 ['Muçarela',22.6],['Aveia em flocos',13.9],['Pão integral',9.4],['Banana prata',1.3],['Amendoim torrado',22.5]
]
export const round=x=>Math.round(x*10)/10
export const protein=(g,rate)=>round(g*rate/100)
export const sum=items=>round(items.reduce((n,i)=>n+i.grams,0))
export const goalFor=(profile,weight)=>profile.target||(profile.factor&&weight?Math.round(profile.factor*weight):null)
export const status=(value,target)=>!target?'Definir meta':value>=target?'Meta atingida':'Faltam '+round(target-value).toLocaleString('pt-BR')+' g'
const esc=str=>String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function foodEditor({base,date,show,save,day,num,profile,editor}){
 const row=base.logs.find(x=>x.date===date)||{date}
 const items=row.foods?.slice()??(row.p!=null?[{name:'Registro manual',grams:row.p}]:[])
 const weight=base.logs.findLast(x=>x.date<=date&&x.w)?.w
 const target=goalFor(base,weight)
 const $=id=>document.getElementById(id)
 function persist(){
   const next={...row,foods:items,p:sum(items)}
   save({...base,logs:base.logs.filter(r=>r.date!==date).concat(next).sort((a,b)=>a.date.localeCompare(b.date))})
 }
 show('Proteína do dia','<div id="proteinStats" class="proteinStats"><strong>'+num(sum(items))+' g <span>de '+num(target)+' g</span></strong><p>'+status(sum(items),target)+'</p></div>'+
 '<label>Data<input id="foodDate" type="date" max="'+day()+'" value="'+date+'" required></label>'+
 '<label>Alimento<select id="food">'+foods.map(([label],i)=>'<option value="'+i+'">'+label+'</option>').join('')+'<option value="-1">Outro alimento / rótulo</option></select></label>'+
 '<label id="customName" hidden>Nome do alimento<input id="nameFood" maxlength="60" placeholder="Ex. whey de chocolate"></label>'+
 '<div class="cols"><label id="amountLabel"><span>Quantidade (g)</span><input id="amount" type="number" inputmode="decimal" min="0.1" max="5000" step="any" required value="100"></label><label id="rateLabel"><span>Proteína / 100 g</span><input id="rate" type="number" inputmode="decimal" min="0" max="100" step="any" required value="32"></label></div>'+
 '<p id="foodHint"></p><b id="addition"></b><div id="logFoods"></div>',()=>{
  const isCustom=$('food').value==='-1'
  const label=isCustom?$('nameFood').value.trim():foods[+$('food').value][0]
  if(!label){$('error').textContent='Dê um nome ao alimento.';return}
  const amount=+$('amount').value
  const grams=isCustom?round(+$('rate').value):protein(amount,+$('rate').value)
  if(grams>amount){$('error').textContent='A quantidade de proteína não pode ultrapassar o peso da porção.';return}
  items.push({name:label,amount,grams})
  persist()
 },'Adicionar ao dia')
 function update(change){
   const food=foods[+$('food').value],custom=!food
   $('customName').hidden=!custom;$('nameFood').required=custom
   $('rateLabel').firstChild.textContent=custom?'Proteína na porção (g)':'Proteína / 100 g'
   $('rate').max=custom?500:100
   if(change){$('amount').value=custom?'':food[0]==='Ovo cozido'?50:100;$('rate').value=custom?'':food[1]}
   $('foodHint').textContent=custom?'Informe o peso e a proteína da porção que você consumiu.':'Estimativa para o alimento preparado. Ajuste pelo rótulo se precisar.'+(food[0]==='Ovo cozido'?' Um ovo médio sem casca pesa cerca de 50 g.':'')
   const add=custom?round(+$('rate').value):protein(+$('amount').value,+$('rate').value)
   $('addition').textContent='+ '+num(add)+' g de proteína'
 }
 $('food').onchange=()=>update(true)
 $('amount').oninput=$('rate').oninput=()=>update(false)
 $('foodDate').onchange=e=>{if(e.target.validity.valid)editor(1,e.target.value)}
 $('logFoods').innerHTML='<h3>Alimentos registrados</h3>'+(items.length?items.map((i,k)=>'<div class="item"><div>'+esc(i.name)+'<small>'+(i.amount?num(i.amount)+' g de alimento · ':'')+num(i.grams)+' g de proteína</small></div><button type="button" data-remove="'+k+'" aria-label="Excluir alimento">Excluir</button></div>').join(''):'<p>Nenhum alimento registrado neste dia.</p>')+'<button type="button" class="accent" id="foodGoal">Ajustar meta no perfil</button>'
 $('logFoods').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{items.splice(+b.dataset.remove,1);persist()})
 $('foodGoal').onclick=profile
 update(false)
}
