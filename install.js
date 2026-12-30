export function setupInstall(button, show){
 const mac=/Macintosh/.test(navigator.userAgent)&&!(navigator.maxTouchPoints>1)
 const ios=/iPad|iPhone/.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)
 let prompt
 if(mac)button.append(' no Mac')
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e})
 window.addEventListener('appinstalled',()=>{prompt=null;button.hidden=true})
 button.onclick=async()=>{
  if(prompt){
   let event=prompt;prompt=null
   try{await event.prompt();if((await event.userChoice).outcome==='accepted')return}catch{}
  }
  const chrome='<h3>Chrome no Mac</h3><p>Abra o menu ⋮ no canto superior direito. Em <b>Transmitir, salvar e compartilhar</b>, escolha <b>Instalar página como app…</b> e confirme em <b>Instalar</b>.</p><p>Se aparecer o ícone de instalação na barra de endereço, você também pode clicar nele. Para fixar o Forma no Dock, clique com o botão direito no ícone e escolha <b>Opções → Manter no Dock</b>.</p>'
  const iphone='<h3>iPhone</h3><p>No Chrome ou Safari, toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>. Se aparecer a opção <b>Abrir como App da Web</b>, ative-a. Confirme em <b>Adicionar</b>.</p>'
  show('Instalar o Forma',(ios?iphone+chrome:chrome+iphone)+'<button type="button" class="primary" id="copy">Copiar link</button><p>O histórico precisa de internet.</p>')
 }
}
