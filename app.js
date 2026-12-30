import {init} from './model.js'
import {LayoutGrid,ChartNoAxesCombined,History,Plus,Download,UserRound,CalendarDays,Maximize2,Minimize2,Rotate3d,ScanLine,Weight,Footprints,Beef,Watch,ChevronDown,TrendingDown,TrendingUp,X,Ruler,Dumbbell,Smartphone,CloudCheck,Share,NotebookPen,Settings2} from 'lucide'
const $=id=>document.getElementById(id), modal=$('sheet'), map=document.querySelector('.map')
const I=(icon,s=20)=>'<svg aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icon.map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
const num=x=>x==null?'—':x.toLocaleString('pt-BR',{maximumFractionDigits:2})
function day(offset=0){let d=new Date();d.setDate(d.getDate()-offset);return d.toLocaleDateString('sv-SE')}
const dateStr=x=>x.split('-').reverse().slice(0,2).join('/'),names=['Ombros','Braços','Cintura','Quadril','Coxas','Panturrilhas']
const demo={demo:true,steps:10000,target:120,goal:3,logs:[78,77.8,77.9,77.4,77.1,77.3,76.9,76.6,76.5,76.7,76.1,75.9,75.8,75.4,75.6,75.2,74.8,74.6,74.8,74.2,74,73.7,73.9,73.5,73.2,73.1,72.7,72.9,72.6,72.4].map((w,i)=>({date:day(29-i),w,p:88,steps:7842,sleep:7.5,hr:64,kcal:486,train:[[0,1,4],[2,3,4],[1,3,5],[],[2,3,4],[],[]][i%7],m:[102,30,76,100,58,36].map(x=>x+(29-i)*.1)}))}
const empty=()=>({logs:[],goal:3})
let data=demo,rev=0,page=0,period=30,model,back=false,ready=false,timer,saving=false
const pages=['Visão geral','Evolução','Histórico']
function toast(msg){clearTimeout(timer);$('toast').textContent=msg;timer=setTimeout(()=>$('toast').textContent='',4000)}
function show(title,body,fn,label='Salvar'){
 modal.innerHTML='<div class="flex"><h2>'+title+'</h2><button class="icon" id="close" aria-label="Fechar">'+I(X)+'</button></div><form>'+body+'<p id="error" role="alert"></p>'+(fn?'<button id="submit" class="primary">'+label+'</button>':'')+'</form>'
 $('close').onclick=()=>modal.close()
 modal.querySelector('form').onsubmit=e=>{e.preventDefault();fn?.(new FormData(e.target))}
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
modal.onclose=()=>model?.focus(-1)
modal.onclick=e=>{if(e.target===modal&&e.clientY<modal.getBoundingClientRect().top)modal.close()}
async function load(){
 if(saving||(ready&&modal.open))return
 try{
  let res=await fetch('/api/data',{cache:'no-store'});if(!res.ok)throw Error()
  let r=await res.json();if(saving||(ready&&modal.open)||r.rev<rev)return
  rev=r.rev;data=r.data||demo;ready=true;render();return true
 }catch{if(!ready)$('mode').textContent='Reconectar';toast('Sem conexão. Confira o acesso à sua conta.')}
}
async function save(next){
 if(!ready||saving){$('error').textContent='Reconecte o app antes de salvar.';return}
 saving=true
 let btn=$('submit');if(btn)btn.disabled=true
 try{
  let r=await fetch('/api/data',{method:'PUT',headers:{'X-Forma':'1','Content-Type':'application/json'},body:JSON.stringify({rev,data:next})})
  if(r.status===409){$('error').innerHTML='Há novos dados em outro dispositivo. <button type="button" id="reload">Atualizar e refazer</button>';$('reload').onclick=()=>location.reload();return}
  if(!r.ok)throw Error()
  rev=(await r.json()).rev;data=next;modal.close();render();toast('Salvo na sua conta')
 }catch{$('error').textContent='Não foi possível salvar. Verifique a internet e tente novamente.'}
 finally{saving=false;if(btn)btn.disabled=false}
}
const wList=()=>data.logs.filter(l=>l.w!=null)
function graph(rows,key='w',unit='kg'){
 let vals=rows.map(key instanceof Function?key:r=>r[key]),lo=Math.min(...vals),hi=Math.max(...vals),change=vals.at(-1)-vals[0]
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
 $('mode').innerHTML=!ready?'Conectar':data.demo?'Demonstração':I(CloudCheck,16)+' Sincronizado'
 $('dashboard').hidden=page!==0
 const a=data.logs,t=a.find(r=>r.date===day())||{},ws=wList(),w=ws.at(-1)?.w
 const target=data.target||(data.factor&&w?Math.round(data.factor*w):null)
 $('pins').innerHTML=names.map((n,i)=>{
 let v=a.filter(r=>r.m?.[i]).at(-1)?.m[i]
 return '<button class="pin '+(i%2?'right':'')+'" data-part="'+i+'" style="--x:'+ [10,14,6,8,6,7][i]+'cqh;--y:'+[21,32,42,51,63,81][i]+'%"><small>'+n+'</small><b>'+num(v)+' cm</b></button>'
 }).join('')
 $('summary').innerHTML='<section><div class="flex"><h2>'+I(Weight,22)+'Peso corporal</h2><div class="dropdown"><select id="period" aria-label="Período do gráfico">'+[7,30,90,0].map(v=>'<option value="'+v+'" '+(period===v?'selected':'')+'>'+(v?v+' dias':'Tudo')+'</option>').join('')+'</select>'+I(ChevronDown,17)+'</div></div>'+graph(ws.filter(r=>!period||r.date>=day(period-1)))+'</section><div class="pair">'+ring('Proteína',Beef,'#ff997e',t.p,target,' g',1)+ring('Passos',Footprints,'#62dfc0',t.steps,data.steps,'',4)+'</div><section class="zepp"><button class="watch" data-edit="4">'+I(Watch,32)+'<div>Amazfit<small>Zepp · Manual</small></div></button>'+[['Sono',t.sleep==null?'—':Math.floor(t.sleep)+'h '+String(Math.round(t.sleep*60)%60).padStart(2,'0'),''],['Repouso',num(t.hr),'bpm'],['Atividade',num(t.kcal),'kcal']].map(([l,v,u])=>'<div><small>'+l+'</small><strong>'+v+' <span>'+u+'</span></strong></div>').join('')+'</section>'
 $('period').onchange=e=>{period=+e.target.value;render()}
 let info=page&&data.demo?'<p class="notice">Demonstração com dados fictícios. Abra o perfil para começar.</p>':''
 $('details').innerHTML=info+(page===1?'<div class="pair block"><section><h2>Peso desde o início</h2>'+graph(ws)+'<p class="block">Meta de peso · '+num(data.weightGoal)+' kg</p><button class="accent" id="settings">Ajustar metas</button></section><section><h2>Treinos por região</h2><p>Últimos 7 dias · Toque para ver medidas</p>'+names.map((n,i)=>{let count=a.filter(x=>x.date>=day(6)&&x.train?.includes(i)).length;return '<button class="item" data-part="'+i+'"><div style="flex:1">'+n+'<div class="bar"><div style="width:'+Math.min(100,count*100/data.goal)+'%"></div></div></div><small>'+count+' de '+data.goal+' dias</small></button>'}).join('')+'</section></div>':page===2?'<section class="block">'+(a.length?[...a].reverse().map(r=>'<button class="item" data-entry="'+r.date+'"><div>'+r.date.split('-').reverse().join('/')+'<small>'+[r.w&&num(r.w)+' kg',r.p!=null&&num(r.p)+' g de proteína',r.steps!=null&&num(r.steps)+' passos',r.m?.some(Boolean)&&'Medidas',r.train?.map(i=>names[i]).join(', '),r.sleep!=null&&'Sono',r.hr&&'FC',r.kcal!=null&&'Atividade'].filter(Boolean).join(' · ')+'</small></div>'+I(NotebookPen)+'</button>').join(''):'<p>Quando você registrar seu dia, ele aparecerá aqui.</p>')+'</section>':'')
 if($('settings'))$('settings').onclick=profile
}
function region(i){
 if(!ready){load();return}
 model?.focus(i)
 let rows=data.logs.filter(r=>r.m?.[i]),train=data.logs.filter(r=>r.train?.includes(i))
 show(names[i],(data.demo?'<p class="notice">Exemplo fictício</p>':'')+'<p>Variação da medida desde o início</p>'+graph(rows,r=>r.m[i],'cm')+'<h3 class="block">Treinos nos últimos 7 dias</h3><strong>'+train.filter(r=>r.date>=day(6)).length+' <span>de '+data.goal+' dias</span></strong><p>Último treino · '+(train.length?dateStr(train.at(-1).date):'Sem registro')+'</p><p>O modelo é ilustrativo. As medidas vêm dos registros.</p><button type="button" id="measure" class="primary">Registrar medidas</button><button type="button" class="option" id="workout">'+I(Dumbbell)+'Registrar treino</button>')
 $('measure').onclick=()=>editor(2);$('workout').onclick=()=>editor(3,day(),i)
}
const topics=[['Peso',Weight,'Peso corporal em kg'],['Proteína',Beef,'Total consumido no dia'],['Medidas',Ruler,'Circunferências em cm'],['Treino',Dumbbell,'Regiões trabalhadas'],['Amazfit',Watch,'Copiar valores do Zepp']]
function menu(date=day()){
 if(!ready){load();toast('Aguarde a conexão com sua conta.');return}
 show('Registrar · '+dateStr(date),(data.demo?'<p class="notice">Ao salvar, você sai da demonstração e começa seu próprio histórico.</p>':'')+topics.map(([t,i,sub],k)=>'<button type="button" class="option" data-edit="'+k+'" data-day="'+date+'">'+I(i,24)+'<div>'+t+'<small>'+sub+'</small></div></button>').join('')+(!data.demo&&data.logs.some(x=>x.date===date)?'<button type="button" class="danger" id="delete">Excluir este dia</button>':''))
 if($('delete'))$('delete').onclick=()=>show('Excluir o dia?','<p>Todos os registros de '+dateStr(date)+' serão removidos da sua conta.</p>',()=>save({...data,logs:data.logs.filter(r=>r.date!==date)}),'Confirmar exclusão')
}
const field=(k,l,v,min=0,max=999999,step='any')=>'<label>'+l+'<input inputmode="'+(step===1?'numeric':'decimal')+'" type="number" step="'+step+'" name="'+k+'" min="'+min+'" max="'+max+'" value="'+(v??'')+'"></label>'
const val=(f,k)=>f.get(k)?Number(f.get(k)):null
function editor(k,date=day(),preset){
 if(!ready){load();toast('Aguarde a conexão com sua conta.');return}
 let base=data.demo?empty():data
 let r=base.logs.find(x=>x.date===date)||{date}
 let body=[field('w','Peso (kg)',r.w,1,1000),field('p','Proteína total do dia (g)',r.p,0,2000)+'<p>Atualize o total acumulado, incluindo todas as refeições.</p>','<div class="cols">'+names.map((n,i)=>field('m'+i,n+' (cm)',r.m?.[i],.1,500)).join('')+'</div>',names.map((n,i)=>'<label class="check"><input type="checkbox" name="train" value="'+i+'" '+(preset===i||r.train?.includes(i)?'checked':'')+'>'+n+'</label>').join(''),'<p>Abra o Zepp e copie os dados do dia. Não há conexão automática com o relógio.</p>'+field('steps','Passos',r.steps,0,999999,1)+'<div class="cols">'+field('hours','Sono (horas)',r.sleep==null?null:Math.floor(r.sleep),0,24,1)+field('mins','Minutos',r.sleep==null?null:Math.round(r.sleep*60)%60,0,59,1)+'</div>'+field('hr','Frequência em repouso (bpm)',r.hr,1,300,1)+field('kcal','Calorias ativas (kcal)',r.kcal,0,50000)][k]
 show(topics[k][0],(data.demo?'<p class="notice">Seu primeiro registro substituirá os exemplos.</p>':'')+'<label>Data<input type="date" required id="day" max="'+day()+'" value="'+date+'"></label>'+body,f=>{
 let next={...r}
 if(k<2){let key=k?'p':'w';next[key]=val(f,key)}
 if(k===2)next.m=names.map((n,i)=>val(f,'m'+i))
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
 if(!ready){load();toast('Aguarde a conexão com sua conta.');return}
 let a=data.demo?empty():data
 show('Meu perfil',(data.demo?'<p class="notice">Preencha suas metas para sair da demonstração. Os exemplos serão descartados.</p>':'')+'<p>Os registros ficam na sua conta privada. Use a mesma conta no celular e no computador.</p><div class="cols">'+field('height','Altura (cm)',a.height,1,300)+field('weightGoal','Meta de peso (kg)',a.weightGoal,1,1000)+field('steps','Passos por dia',a.steps,1,999999,1)+field('goal','Dias por região / sem.',a.goal,1,7,1)+'</div><h3 class="block">Proteína diária</h3><p>Use a indicação do seu nutricionista. Informe uma meta fixa ou um fator para multiplicar pelo peso mais recente.</p><div class="cols">'+field('target','Meta fixa (g)',a.target,1,2000)+field('factor','Fator (g/kg)',a.factor,.01,10)+'</div>',f=>{
 let next={...a};for(let k of ['steps','weightGoal','height','target','factor','goal'])next[k]=val(f,k)
 if(next.target&&next.factor){$('error').textContent='Escolha a meta fixa ou o fator.';return}
 next.goal??=3;save(next)
 },data.demo?'Começar com meus dados':'Salvar metas')
}
$('install').innerHTML=I(Download,18)+'Instalar'
$('install').onclick=()=>show('Instalar o Forma','<h3>'+I(Smartphone)+' No iPhone</h3><p>1. Abra este link no Safari e entre com a sua conta do ChatGPT.</p><p>2. Toque em '+I(Share,17)+' Compartilhar. Se necessário, abra o menu de três pontos.</p><p>3. Escolha <b>Adicionar à Tela de Início</b>. Ative <b>Abrir como App da Web</b> se aparecer e toque em <b>Adicionar</b>.</p><button type="button" class="primary" id="copy">Copiar link</button><h3 class="block">No computador ou Android</h3><p>Abra o mesmo link no Chrome ou Edge e procure a opção de instalar no menu do navegador. Você também pode salvar como favorito.</p><p>É necessário estar online para acessar os registros.</p>')
modal.addEventListener('click',async e=>{if(e.target.id==='copy'){try{await navigator.clipboard.writeText(location.origin+'/');e.target.textContent='Link copiado'}catch{e.target.textContent=location.host}}})
$('profile').innerHTML=I(UserRound);$('profile').onclick=profile
$('add').innerHTML=I(Plus)+'Registrar';$('add').onclick=()=>menu()
$('mode').onclick=()=>!ready?load():data.demo?profile():load().then(ok=>{if(ok)toast('Dados da conta atualizados')})
$('expand').innerHTML=I(Maximize2,18);$('expand').onclick=()=>{$('expand').innerHTML=I(map.classList.toggle('bigmap')?Minimize2:Maximize2,18)}
$('turn').innerHTML=I(Rotate3d)+' 180°';$('turn').onclick=()=>model?.rotate((back=!back)?Math.PI:0)
$('labels').innerHTML=I(ScanLine);$('labels').onclick=()=>{$('pins').hidden=!$('pins').hidden}
document.addEventListener('click',e=>{
 let b=e.target.closest('button');if(!b)return
 let {nav,part,edit,entry,day:date}=b.dataset
 if(nav!=null){page=+nav;render();scrollTo(0,0)}
 if(part!=null)region(+part)
 if(edit!=null)editor(+edit,date)
 if(entry)menu(entry)
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open&&map.classList.contains('bigmap'))$('expand').click()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()})
window.addEventListener('online',load)
render();load()
init(document.querySelector('canvas'),region).then(m=>model=m).catch(()=>{$('turn').textContent='3D indisponível';$('turn').disabled=true})
