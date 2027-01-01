import {review} from './measures.js'
import {progress} from './progress.js'
import {foodEditor,goalFor,status} from './nutrition.js'
import {measureEditor} from './measure-editor.js'
import {groups,measurements,palette,snapshot} from './avatar.js'
import {setupInstall} from './install.js'
import {applyPreset,hosted,startSession,unlock,readLocal,writeLocal} from './web-session.js'
import {init} from './model.js'
import {LayoutGrid,ChartNoAxesCombined,History,Plus,Download,UserRound,CalendarDays,Maximize2,Minimize2,Rotate3d,ScanLine,Weight,Footprints,Beef,Watch,ChevronDown,TrendingDown,TrendingUp,X,Ruler,Dumbbell,Smartphone,CloudCheck,Share,NotebookPen,Settings2} from 'lucide'
const $=id=>document.getElementById(id), modal=$('sheet'), map=document.querySelector('.map')
const I=(icon,s=20)=>'<svg aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icon.map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
const num=x=>!Number.isFinite(x)?'—':x.toLocaleString('pt-BR',{maximumFractionDigits:2})
function day(offset=0){let d=new Date();d.setDate(d.getDate()-offset);return d.toLocaleDateString('sv-SE')}
const dateStr=x=>x.split('-').reverse().slice(0,2).join('/'),names=groups
const demo={demo:true,steps:10000,target:120,goal:3,logs:[78,77.8,77.9,77.4,77.1,77.3,76.9,76.6,76.5,76.7,76.1,75.9,75.8,75.4,75.6,75.2,74.8,74.6,74.8,74.2,74,73.7,73.9,73.5,73.2,73.1,72.7,72.9,72.6,72.4].map((w,i)=>({date:day(29-i),w,p:88,steps:7842,sleep:7.5,hr:64,kcal:486,train:[[0,1,4],[2,3,4],[1,3,5],[],[2,3,4],[],[]][i%7],m:[102,30,76,100,58,36].map(x=>x+(29-i)*.1)}))}
const empty=()=>({logs:[],goal:3,objective:'definition'})
let local=false,cloudOK=false
let data=demo,rev=0,page=0,period=30,model,back=false,ready=false,timer,saving=false
const pages=['Visão geral','Evolução','Histórico']
function toast(msg){clearTimeout(timer);$('toast').textContent=msg;timer=setTimeout(()=>$('toast').textContent='',4000)}
function unmount(){
 if(!modal.classList.contains('fitting'))return
 $('figure').insertBefore(modal.querySelector('canvas'),$('pins'))
 modal.classList.remove('fitting')
 model?.measure(-1);model?.focus(-1)
 model?.rotate(back?Math.PI:0)
 updateMap()
}
function show(title,body,fn,label='Salvar'){
 unmount()
 modal.innerHTML='<div class="flex"><h2>'+title+'</h2><button class="icon" id="close" aria-label="Fechar">'+I(X)+'</button></div><form>'+body+'<p id="error" role="alert"></p>'+(fn?'<button id="submit" class="primary">'+label+'</button>':'')+'</form>'
 $('close').onclick=()=>modal.close()
 modal.querySelector('form').onsubmit=e=>{e.preventDefault();fn?.(new FormData(e.target))}
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
modal.onclose=()=>{if(!modal.open){unmount();model?.focus(-1)}}
modal.onclick=e=>{if(e.target===modal&&e.clientY<modal.getBoundingClientRect().top)modal.close()}
function useLocal(){
 if(saving||modal.open)return
 const current=readLocal()
 local=true;ready=true;rev=current?.rev||0;data=current?.data||empty()
 selectedDay=null;comparing=false;render();unlock(true)
}
async function load(){
 if(saving||(ready&&modal.open))return
 try{
  if(hosted&&localStorage.getItem('forma.mode')!=='cloud')return useLocal()
  let res=await fetch('/api/data',{cache:'no-store'})
  if(hosted&&res.status===401){localStorage.setItem('forma.mode','local');useLocal();toast('Sessão da nuvem encerrada. Modo local ativo.');return}
  if(!res.ok)throw Error()
  let r=await res.json();if(saving||(ready&&modal.open)||r.rev<rev)return
  local=false;cloudOK=true;rev=r.rev;data=r.data||demo;ready=true;render();unlock(false);return true
 }catch{if(!local){cloudOK=false;$('mode').textContent='Sem conexão'}if(hosted&&!ready){try{useLocal()}catch{} }if(!ready)$('mode').textContent='Reconectar';toast(local?'Nuvem indisponível. Histórico local ativo.':'Sem conexão. Confira o acesso à sua conta.')}
}
async function save(next){
 if(!ready||saving){$('error').textContent='Aguarde para salvar.';return}
 saving=true
 let btn=$('submit');if(btn)btn.disabled=true
 try{
  if(local){
   if(!writeLocal(next,rev)){$('error').textContent='Há alterações em outra aba. Atualize antes de salvar.';return}
   data=next;rev++;selectedDay=null;comparing=false;modal.close();render();toast('Salvo neste dispositivo');return
  }
  let r=await fetch('/api/data',{method:'PUT',headers:{'X-Forma':'1','Content-Type':'application/json'},body:JSON.stringify({rev,data:next})})
  if(!r.ok){cloudOK=false;$('mode').textContent='Nuvem pendente'}
  if(hosted&&r.status===401){$('error').textContent='Sessão encerrada. Reabra a nuvem pelo perfil antes de salvar.';return}
  if(r.status===409){$('error').innerHTML='Há novos dados em outro dispositivo. <button type="button" id="reload">Atualizar e refazer</button>';$('reload').onclick=()=>location.reload();return}
  if(!r.ok)throw Error()
  cloudOK=true;rev=(await r.json()).rev;data=next;selectedDay=null;comparing=false;modal.close();render();toast('Salvo na sua conta')
 }catch{if(!local){cloudOK=false;$('mode').textContent='Nuvem pendente'}$('error').textContent=local?'Verifique o espaço e a permissão para armazenamento neste navegador.':'Não foi possível salvar. Verifique a internet e tente novamente.'}
 finally{saving=false;if(btn)btn.disabled=false}
}
const wList=()=>data.logs.filter(l=>l.w!=null)
function graph(rows,key='w',unit='kg'){
 let vals=rows.map(key instanceof Function?key:r=>r[key]),lo=Math.min(...vals),hi=Math.max(...vals),change=vals.at(-1)-vals[0]
 if(vals.length===1)return '<div class="numbers flex"><strong>'+num(vals[0])+' <span>'+unit+'</span></strong></div><div class="single"><span>Primeiro registro · '+dateStr(rows[0].date)+'</span><p>O gráfico aparece na segunda medição.</p></div>'
 let points=vals.map((v,i)=>[vals.length===1?250:5+i*490/(vals.length-1),hi===lo?58:9+99*(hi-v)/(hi-lo)])
 let d=points.map(([x,y],i)=>{if(!i)return 'M'+x+','+y;let [a,b]=points[i-1];let c=(a+x)/2;return 'C'+c+','+b+' '+c+','+y+' '+x+','+y}).join(' ')
 return '<div class="numbers flex"><strong>'+num(vals.at(-1))+' <span>'+unit+'</span></strong>'+(vals.length>1?'<div class="delta">'+I(change>0?TrendingUp:TrendingDown,18)+(change>0?'+':'')+num(change)+' '+unit+'</div>':'')+'</div>'+
 (vals.length?'<svg class="graph" viewBox="0 0 500 125" preserveAspectRatio="none"><defs><linearGradient id="purple" x2="0" y2="1"><stop stop-color="#a376ff" stop-opacity=".42"/><stop offset="1" stop-color="#8654f8" stop-opacity="0"/></linearGradient></defs>'+[10,43,76,109].map(y=>'<path d="M0 '+y+' H500" stroke="#383640" stroke-dasharray="4 5"/>').join('')+'<path d="'+d+' V125 H5Z" fill="url(#purple)"/><path d="'+d+'" fill="none" stroke="#ba98ff" stroke-width="3" stroke-linejoin="round"/><circle cx="'+points.at(-1)[0]+'" cy="'+points.at(-1)[1]+'" r="5" stroke="#ba98ff" stroke-width="3" fill="white"/></svg><div class="axis">'+rows.filter((r,i)=>i%Math.ceil(rows.length/5)===0&&i<rows.length-1||i===rows.length-1).map(r=>'<span>'+dateStr(r.date)+'</span>').join('')+'</div>':'<p class="block">Sem registros neste período.</p>')
}
function ring(title,icon,color,val,target,unit,k){
 let pct=target?Math.min(1,(val||0)/target):0
 return '<section class="ringcard" style="--color:'+color+'"><div class="flex"><h2>'+I(icon)+title+'</h2><button class="inline" aria-label="Registrar '+title+'" data-edit="'+k+'">'+I(Plus)+'</button></div><button class="round" data-edit="'+k+'"><svg width="132" height="132" viewBox="0 0 132 132"><circle cx="66" cy="66" r="59" stroke="#292933" stroke-width="10" fill="none"/><circle cx="66" cy="66" r="59" stroke="'+color+'" stroke-width="10" stroke-linecap="round" stroke-dasharray="'+(pct*371)+' 372" fill="none"/></svg><div><strong>'+num(val)+unit+'</strong><small>'+(target?'de '+num(target)+unit:'Sem meta')+'</small></div></button></section>'
}
function render(){
 $('nav').innerHTML=pages.map((n,i)=>'<button data-nav="'+i+'" class="'+(page===i?'on':'')+'">'+I([LayoutGrid,ChartNoAxesCombined,History][i],19)+n+'</button>').join('')
 $('title').textContent=pages[page]
 $('date').innerHTML=I(CalendarDays,16)+new Date().toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'})
 $('mode').innerHTML=!ready?'Abrindo…':local?'Neste aparelho':data.demo?'Demonstração':cloudOK?I(CloudCheck,16)+' Na nuvem':'Nuvem pendente'
 $('dashboard').hidden=page!==0
 $('quick').hidden=page!==0
 $('quick').innerHTML=[[3,Dumbbell,'Treino'],[1,Beef,'Alimento'],[0,Weight,'Peso']].map(([id,icon,name])=>'<button data-edit="'+id+'">'+I(icon,17)+name+'</button>').join('')
 const history=review(data.logs).history
 const flagged=new Set(history.filter(r=>r.issues.some(Boolean)).map(r=>r.date))
 const a=data.logs,t=a.find(r=>r.date===day())||{},ws=wList(),w=ws.at(-1)?.w
 const target=goalFor(data,w)
 updateMap()
 $('summary').innerHTML='<section><div class="flex"><h2>'+I(Weight,22)+'Peso corporal</h2><div class="dropdown"><select id="period" aria-label="Período do gráfico">'+[7,30,90,0].map(v=>'<option value="'+v+'" '+(period===v?'selected':'')+'>'+(v?v+' dias':'Tudo')+'</option>').join('')+'</select>'+I(ChevronDown,17)+'</div></div>'+graph(ws.filter(r=>!period||r.date>=day(period-1)))+'</section><div class="pair">'+ring('Proteína',Beef,'#ff997e',t.p??0,target,' g',1)+ring('Passos',Footprints,'#62dfc0',t.steps,data.steps,'',4)+'</div><section class="zepp"><button class="watch" data-edit="4">'+I(Watch,32)+'<div>Amazfit<small>Zepp · Manual</small></div></button>'+[['Sono',t.sleep==null?'—':Math.floor(t.sleep)+'h '+String(Math.round(t.sleep*60)%60).padStart(2,'0'),''],['Repouso',num(t.hr),'bpm'],['Atividade',num(t.kcal),'kcal']].map(([l,v,u])=>'<div><small>'+l+'</small><strong>'+v+' <span>'+u+'</span></strong></div>').join('')+'</section>'
 const card=$('summary').querySelector('.ringcard')
 card.insertAdjacentHTML('beforeend','<button class="proteinCTA" id="addFood"><b>'+status(t.p??0,target)+'</b><span>＋ Alimento</span></button>')
 $('addFood').onclick=()=>target?editor(1):profile()
 if(!data.demo&&!w)$('summary').querySelector('section').insertAdjacentHTML('beforeend','<button class="accent" id="startProfile">Preencher meu perfil</button>')
 if($('startProfile'))$('startProfile').onclick=profile
 $('period').onchange=e=>{period=+e.target.value;render()}
 let info=page&&data.demo?'<p class="notice">Demonstração com dados fictícios. Abra o perfil para começar.</p>':''
 $('details').innerHTML=info+(page===1?'<div class="pair block"><section><h2>Peso desde o início</h2>'+graph(ws)+'<p class="block">Meta de peso · '+num(data.weightGoal)+' kg</p><button class="accent" id="settings">Ajustar metas</button></section><section><h2>Treinos por região</h2><p>Últimos 7 dias · Dias de treino por grupo</p>'+names.map((n,i)=>{let count=snapshot(data,day()).counts[i];return '<button class="item muscle" style="--accent:'+palette[i]+'" data-part="'+i+'"><div style="flex:1">'+n+'<div class="bar"><div style="width:'+Math.min(100,count*100/data.goal)+'%"></div></div></div><small>'+count+' de '+data.goal+' dias</small></button>'}).join('')+'</section></div>':page===2?'<section class="block">'+(a.length?[...a].reverse().map(r=>'<button class="item" data-entry="'+r.date+'"><div>'+r.date.split('-').reverse().join('/')+'<small>'+[r.w&&num(r.w)+' kg',r.p!=null&&num(r.p)+' g de proteína',r.steps!=null&&num(r.steps)+' passos',r.m?.some(Boolean)&&(flagged.has(r.date)?'Medidas a revisar':'Medidas'),r.train?.map(i=>names[i]).join(', '),r.sleep!=null&&'Sono',r.hr&&'FC',r.kcal!=null&&'Atividade'].filter(Boolean).join(' · ')+'</small></div>'+I(NotebookPen)+'</button>').join(''):'<p>Quando você registrar seu dia, ele aparecerá aqui.</p>')+'</section>':'')
 if(data.objective==='definition'){
   if(page===1)$('details').insertAdjacentHTML('afterbegin',progress(data,day,num))
   if(!page)$('summary').insertAdjacentHTML('beforeend',progress(data,day,num))
 }
 if($('settings'))$('settings').onclick=profile
}
let heat=true,comparing=false,selectedDay=null,dates=[]
function updateMap(){
 const now=day()
 dates=[...new Set([...data.logs.map(r=>r.date).filter(d=>d<=now),now])].sort()
 if(!dates.includes(selectedDay))selectedDay=null
 const date=selectedDay||now, state=snapshot(data,date)
 const current=snapshot(data,now)
 const pending=current.pending.filter(Boolean)
 $('warning').hidden=!pending.length
 if(pending.length){
  const same=pending.every(p=>p.value===pending[0].value)
  $('warning').textContent=(same?num(pending[0].value)+' cm · ':'')+(pending.length===1?'1 medida suspeita':pending.length+' medidas suspeitas')+' fora do modelo · Revisar'
  $('warning').onclick=()=>editor(2,pending[0].date,current.pending.findIndex(Boolean))
 }
 $('pairInfo').hidden=!comparing
 $('labels').disabled=comparing
 $('figure').classList.toggle('comparing',comparing)
 $('compare').classList.toggle('selected',comparing)
 if(comparing){
  const side=(label,r)=>'<div><b>'+label+'</b><span>'+num(r.weight)+' kg</span><small>Cintura '+(r.m[2]?num(r.m[2])+' cm':'—')+'</small></div>'
  $('pairInfo').innerHTML=side('Antes · '+dateStr(date),state)+side('Agora',current)
 }
 const active=state.counts.filter(Boolean).length
 $('moment').max=dates.length-1
 $('moment').value=dates.indexOf(date)
 $('moment').hidden=dates.length===1
 $('moment').setAttribute('aria-valuetext',date.split('-').reverse().join('/'))
 $('when').textContent=date===now?'Hoje':date.split('-').reverse().join('/')
 $('when').title='Voltar para hoje'
 $('stats').textContent=num(state.weight)+' kg  ·  '+(state.height?num(state.height/100)+' m':'Altura pendente')
 $('estimate').textContent=dates.length>1?'Silhueta estimada · Arraste a linha para comparar':'Silhueta estimada · Registre medidas para ajustar'
 $('caption').textContent=comparing?(date===now?'Selecione uma data anterior na linha do tempo':'Arraste para girar os dois corpos juntos'):heat?active+' de 8 grupos treinados · Últimos 7 dias':'Últimas medidas registradas até a data escolhida'
 $('heat').classList.toggle('selected',!comparing&&heat)
 $('size').classList.toggle('selected',!comparing&&!heat)
 const ids=heat?[0,1,6,2,3,4,5,7]:[0,1,6,2,3,4,5]
 $('pins').innerHTML=ids.map((i,k)=>{
  const n=heat?names[i]:measurements[i]
  let count=state.counts[i],pct=100*state.levels[i]
  return '<button class="pin '+(k%2?'right':'')+'" data-part="'+i+'" style="--accent:'+palette[i]+';--y:'+[22,29,34,42,55,64,80,34][k]+'%"><small>'+n+'</small><b>'+(heat?count+' de '+data.goal+' dias':state.pending[i]?'Revisar':state.m[i]?num(state.m[i])+' cm':'+ Medir')+'</b>'+(heat?'<i style="--pc:'+pct+'%"></i>':'')+'</button>'
 }).join('')
 model?.update(comparing?current:state,heat&&!comparing,comparing?state:null)
 if(model) $('pins').classList.add('tracked')
}
$('compare').onclick=()=>{clearTimeout(timer);$('toast').textContent=''
 if(!model){toast('Aguarde o carregamento do modelo 3D.');return}
 if(!comparing){
  const first=data.logs.find(r=>r.date<day()&&(r.w||r.m?.some(Boolean)))
  if(!first){toast('Registre peso ou medidas em duas datas para comparar.');return}
  if(!selectedDay||selectedDay===day())selectedDay=first.date
 }else selectedDay=null
 comparing=!comparing;updateMap()
}
$('heat').onclick=()=>{if(comparing)selectedDay=null;comparing=false;heat=true;updateMap()}
$('size').onclick=()=>{if(comparing)selectedDay=null;comparing=false;heat=false;updateMap()}
$('when').onclick=()=>{comparing=false;selectedDay=null;updateMap()}
$('moment').oninput=e=>{selectedDay=dates[Number(e.target.value)];updateMap()}
function region(i,when){
 if(!ready){load();return}
 model?.focus(i)
 const end=when||day(),rows=data.logs.filter(r=>r.date<=end),measures=review(rows).history.filter(r=>r.m?.[i]),train=rows.filter(r=>r.train?.includes(i))
 const count=snapshot(data,end).counts[i],weekEnd=new Date(end+'T12:00:00Z')
 const dots=Array.from({length:7},(_,idx)=>{
  const d=new Date(weekEnd);d.setUTCDate(d.getUTCDate()-6+idx)
  const date=d.toISOString().slice(0,10)
  return '<span class="'+(train.some(r=>r.date===date)?'hit':'')+'">'+date.slice(-2)+'</span>'
 }).join('')
 const measure=measurements[i]?'<h3>'+measurements[i]+' · Circunferência</h3>'+graph(measures,r=>r.m[i],'cm'):''
 show('<i class="swatch" style="background:'+palette[i]+'"></i>'+names[i],(data.demo?'<p class="notice">Exemplo fictício</p>':'')+'<p>7 dias até '+dateStr(end)+' · Meta de frequência</p><strong>'+count+' <span>de '+data.goal+' dias</span></strong><div class="week" style="--accent:'+palette[i]+'">'+dots+'</div><p>As cores indicam dias treinados. Força e massa muscular precisam de outras avaliações.</p>'+measure+'<button type="button" class="primary" id="workout">'+I(Dumbbell)+'Registrar treino</button>'+(measure?'<button type="button" id="measure" class="option">'+I(Ruler)+'Registrar medidas</button>':''))
 if($('measure'))$('measure').onclick=()=>editor(2,end,i)
 $('workout').onclick=()=>editor(3,end,i)
}
const topics=[['Peso',Weight,'Peso corporal em kg'],['Adicionar alimento',Beef,'Proteína e saldo do dia'],['Medidas',Ruler,'Circunferências em cm'],['Treino',Dumbbell,'Regiões trabalhadas'],['Amazfit',Watch,'Copiar valores do Zepp']]
function menu(date=day()){
 if(!ready){load();toast('Abrindo seu perfil…');return}
 show('Registrar · '+dateStr(date),(data.demo?'<p class="notice">Ao salvar, você sai da demonstração e começa seu próprio histórico.</p>':'')+topics.map(([t,i,sub],k)=>'<button type="button" class="option" data-edit="'+k+'" data-day="'+date+'">'+I(i,24)+'<div>'+t+'<small>'+sub+'</small></div></button>').join('')+(!data.demo&&data.logs.some(x=>x.date===date)?'<button type="button" class="danger" id="delete">Excluir este dia</button>':''))
 if($('delete'))$('delete').onclick=()=>show('Excluir o dia?','<p>Todos os registros de '+dateStr(date)+' serão removidos da sua conta.</p>',()=>save({...data,logs:data.logs.filter(r=>r.date!==date)}),'Confirmar exclusão')
}
const field=(k,l,v,min=0,max=999999,step='any')=>'<label>'+l+'<input inputmode="'+(step===1?'numeric':'decimal')+'" type="number" step="'+step+'" name="'+k+'" min="'+min+'" max="'+max+'" value="'+(v??'')+'"></label>'
const val=(f,k)=>f.get(k)?Number(f.get(k)):null
function editor(k,date=day(),preset){
 if(!ready){load();toast('Abrindo seu perfil…');return}
 let base=data.demo?empty():data
 if(k===1)return foodEditor({base,date,show,save,day,num,profile,editor})
 if(k===2)return measureEditor({base,date,model,show,save,day,editor,field,num,preset})
 let r=base.logs.find(x=>x.date===date)||{date}
 let body=[field('w','Peso (kg)',r.w,1,1000),null,null,names.map((n,i)=>'<label class="check" style="--accent:'+palette[i]+'"><input type="checkbox" name="train" value="'+i+'" '+(preset===i||r.train?.includes(i)?'checked':'')+'>'+n+'</label>').join(''),'<p>Abra o Zepp e copie os dados do dia. Não há conexão automática com o relógio.</p>'+field('steps','Passos',r.steps,0,999999,1)+'<div class="cols">'+field('hours','Sono (horas)',r.sleep==null?null:Math.floor(r.sleep),0,24,1)+field('mins','Minutos',r.sleep==null?null:Math.round(r.sleep*60)%60,0,59,1)+'</div>'+field('hr','Frequência em repouso (bpm)',r.hr,1,300,1)+field('kcal','Calorias ativas (kcal)',r.kcal,0,50000)][k]
 show(topics[k][0],(data.demo?'<p class="notice">Seu primeiro registro substituirá os exemplos.</p>':'')+'<label>Data<input type="date" required id="day" max="'+day()+'" value="'+date+'"></label>'+body,f=>{
 let next={...r}
 if(k===0)next.w=val(f,'w')
 if(k===3)next.train=f.getAll('train').map(Number)
 if(k===4){for(let key of ['steps','hr','kcal'])next[key]=val(f,key)
 next.sleep=f.get('hours')||f.get('mins')?Number(f.get('hours'))+Number(f.get('mins'))/60:null
 if(next.sleep>24){$('error').textContent='Revise a duração do sono.';return}}
 let logs=base.logs.filter(x=>x.date!==date)
 if(Object.keys(next).some(key=>key!=='date'&&(Array.isArray(next[key])?next[key].some(v=>v!=null):next[key]!=null)))logs.push(next)
 else if(!base.logs.includes(r)){$('error').textContent='Preencha ao menos um campo.';return}
 save({...base,logs:logs.sort((a,b)=>a.date.localeCompare(b.date))})
 })
 $('day').onchange=e=>{if(e.target.validity.valid&&e.target.value!==date)editor(k,e.target.value,preset)}
}
function profile(){
 if(!ready){load();toast('Abrindo seu perfil…');return}
 let a=data.demo?empty():data
 const shapeField='<label>Distribuição visual do volume<select name="distribution">'+[['even','Equilibrada'],['upper','Mais no tronco, braços e ombros'],['lower','Mais no quadril e nas pernas']].map(([key,label])=>'<option value="'+key+'" '+(a.distribution===key?'selected':'')+'>'+label+'</option>').join('')+'</select></label><p>Esse ajuste muda apenas o desenho. Circunferências registradas ajudam a personalizar a silhueta.</p>'
 const current=a.logs.findLast(r=>r.w)?.w
 const goalField='<label>Meu objetivo<select name="objective"><option value="general">Saúde e atividade</option><option value="definition" '+(a.objective==='definition'?'selected':'')+'>Emagrecimento e definição</option></select></label>'
 const info=local?'<p class="notice">Sem login. Os dados ficam neste navegador e podem ser apagados se você limpar os dados do site.</p>':'<p>Os registros ficam na sua conta privada.</p>'
 const optional=local?'<details><summary>Sincronização opcional</summary><p>Abrir a nuvem exige login. O histórico local fica separado e não é enviado automaticamente. Salve as alterações antes de trocar de modo.</p><a href="/api/start">Abrir histórico da conta</a></details>':''
 const paste=local&&!a.setupDone?'<details><summary>Tenho um link de perfil</summary><p>Use no app instalado para carregar os dados iniciais. O link não transfere o histórico.</p><label>Link pessoal<input type="password" autocomplete="off" id="personalLink"></label><button class="accent" type="button" id="applyLink">Carregar perfil inicial</button><p id="linkError" role="alert"></p></details>':''
 show('Meu perfil',info+paste+goalField+'<div class="cols">'+field('height','Altura (cm)',a.height,80,250)+field('weight','Peso atual (kg)',current,1,1000)+field('weightGoal','Meta de peso (kg)',a.weightGoal,1,1000)+field('steps','Passos por dia',a.steps,1,999999,1)+field('goal','Dias por grupo / semana',a.goal,1,7,1)+'</div>'+shapeField+'<h3 class="block">Proteína diária</h3><p>Para adultos saudáveis com treino de força regular, 1,4 g/kg é uma referência inicial, no limite inferior da faixa da ISSN para praticantes de exercícios. Use a meta do nutricionista se tiver uma.</p><button class="accent" id="training" type="button">Usar 1,4 g/kg por dia</button><div class="cols">'+field('target','Meta fixa (g)',a.target,1,2000)+field('factor','Fator (g/kg)',a.factor,.01,10)+'</div><p id="calc"></p>'+optional,f=>{
  let next={...a,distribution:f.get('distribution'),objective:f.get('objective')}
  for(let k of ['steps','weightGoal','height','target','factor','goal'])next[k]=val(f,k)
  if(next.target&&next.factor){$('error').textContent='Escolha a meta fixa ou o fator.';return}
  next.goal??=3
  const weight=val(f,'weight')
  if(weight&&weight!==current){
    const date=day()
    next.logs=a.logs.filter(r=>r.date!==date).concat({...a.logs.find(r=>r.date===date),date,w:weight}).sort((a,b)=>a.date.localeCompare(b.date))
  }
  save(next)
 },'Salvar perfil')
 const form=modal.querySelector('form')
 if($('applyLink'))$('applyLink').onclick=async()=>{
   const error=$('linkError')
   try{
    const url=new URL($('personalLink').value.trim())
    if(url.origin!==location.origin||!url.hash.startsWith('#perfil='))throw Error()
    await applyPreset(url.hash.slice(8))
    if(!error.isConnected)return
    modal.close();useLocal();toast('Perfil inicial carregado')
   }catch{error.textContent='Confira se o link pessoal está completo e tente novamente.'}
 }
 const calc=()=>{
  const f=new FormData(form),g=goalFor({target:val(f,'target'),factor:val(f,'factor')},val(f,'weight'))
  $('calc').textContent=g?'Meta diária · '+num(g)+' g':'Escolha uma meta ou informe o peso e o fator.'
 }
 $('training').onclick=()=>{form.elements.factor.value='1.4';form.elements.target.value='';calc()}
 form.oninput=calc;calc()
}
$('install').innerHTML=I(Download,18)+'Instalar'
setupInstall($('install'),show)
modal.addEventListener('click',async e=>{if(e.target.id==='copy'){try{await navigator.clipboard.writeText(location.origin+'/');e.target.textContent='Link copiado'}catch{e.target.textContent=location.host}}})
$('profile').innerHTML=I(UserRound);$('profile').onclick=profile
$('add').innerHTML=I(Plus)+'Registrar';$('add').onclick=()=>menu()
$('mode').onclick=()=>!ready?load():data.demo||local?profile():load().then(ok=>{if(ok)toast('Dados da conta atualizados')})
$('expand').innerHTML=I(Maximize2,18);$('expand').onclick=()=>{$('expand').innerHTML=I(map.classList.toggle('bigmap')?Minimize2:Maximize2,18)}
$('angle0').onclick=()=>{back=false;model?.rotate(0)}
$('angle90').onclick=()=>{back=false;model?.rotate(Math.PI/2)}
$('turn').onclick=()=>{back=true;model?.rotate(Math.PI)}
$('labels').innerHTML=I(ScanLine);$('labels').onclick=()=>{$('pins').hidden=!$('pins').hidden;updateMap()}
document.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return
 let {nav,part,edit,entry,day:date}=b.dataset
 if(nav!=null){page=+nav;render();scrollTo(0,0)}
 if(part!=null){if(page===0&&!heat)editor(2,selectedDay||day(),+part);else region(+part,page===0?selectedDay:null)}
 if(edit!=null)editor(+edit,date)
 if(entry)menu(entry)
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open&&map.classList.contains('bigmap'))$('expand').click()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()})
window.addEventListener('offline',()=>{if(ready&&!local&&!data.demo){cloudOK=false;$('mode').textContent='Sem conexão'}})
window.addEventListener('online',load)
window.addEventListener('storage',e=>{if(local&&e.key==='forma.personal.v1'&&!modal.open)useLocal()})
render();startSession(load,toast)
init(document.querySelector('canvas'),i=>heat||i===7?region(i,selectedDay):editor(2,selectedDay||day(),i),side=>{if(side!==back){back=side;updateMap()}}).then(m=>{model=m;updateMap()}).catch(()=>{$('turn').textContent='3D indisponível';$('turn').disabled=true})
