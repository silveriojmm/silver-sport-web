'use strict';
(() => {
 const button=document.getElementById('pwaInstall'),help=document.getElementById('pwaHelp');
 const standalone=window.matchMedia('(display-mode: standalone)');
 const isStandalone=()=>standalone.matches||navigator.standalone===true;
 const ua=navigator.userAgent;
 const welcome=document.getElementById('installWelcome'),close=document.getElementById('installWelcomeClose'),go=document.getElementById('installWelcomeGo'),guide=document.getElementById('installWelcomeGuide');
 const key='silver-install-offer-dismissed';
 let dismissed=false;
 try{dismissed=localStorage.getItem(key)==='yes';}catch{}
 function dismiss(){dismissed=true;try{localStorage.setItem(key,'yes');}catch{}update();}
 close?.addEventListener('click',dismiss);
 welcome?.addEventListener('keydown',e=>{if(e.key==='Escape'){dismiss();button.focus();}});

 let deferred=null,installed=false;
 const publicUrl=location.protocol==='file:'?location.href:new URL('/silver-sport-web/',location.origin).href;
 const installedKey='silver-installed-v2';
 try{installed=localStorage.getItem(installedKey)==='yes'}catch{}
 function remember(){installed=true;deferred=null;try{localStorage.setItem(installedKey,'yes')}catch{}update()}
 if(isStandalone())remember();
 window.addEventListener('storage',e=>{if(e.key===installedKey&&e.newValue==='yes'){installed=true;update()}if(e.key===key&&e.newValue==='yes'){dismissed=true;update()}});
 navigator.getInstalledRelatedApps?.().then(apps=>{if(apps.some(a=>a.platform==='webapp'&&a.url&&new URL(a.url,location.href).origin===location.origin))remember()}).catch(()=>{});
 function update(){button.hidden=installed||isStandalone();if(welcome)welcome.hidden=button.hidden||dismissed;}
 function say(message){
  if(welcome&&!welcome.hidden&&guide){guide.textContent=message;}
  help.replaceChildren(document.createTextNode(message));help.hidden=false;
  const copy=document.createElement('button');copy.type='button';copy.textContent='Copiar enlace';
  copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(publicUrl);copy.textContent='Enlace copiado';}
   catch{const link=document.createElement('a');link.href=publicUrl;link.textContent=publicUrl;help.append(' ',link);copy.remove();}});
  if(!installed){help.append(' ',copy);}
 }
 function how(){
  if(/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))
   return 'En Safari: Compartir → Añadir a la pantalla de inicio. Activa «Abrir como app web» si aparece.';
  if(/Android/i.test(ua)){
   if(/(?:; wv\)|\bWebView\b|FBAN|FBAV|Instagram)/i.test(ua))
    return 'Esta vista puede no instalar apps. En su menú, elige «Abrir en navegador», o copia el enlace en tu navegador habitual.';
   if(/SamsungBrowser/i.test(ua))return 'En Samsung Internet, toca el icono de instalar en la barra si aparece. Si no, abre ☰ → Añadir página a → Pantalla de inicio.';
   if(/Firefox/i.test(ua))return 'En Firefox, abre ⋮ → Instalar. Si ves solo «Añadir a pantalla de inicio», el navegador puede crear un acceso directo.';
   if(/EdgA/i.test(ua))return 'En Edge, abre el menú y busca «Instalar aplicación» o «Añadir a la pantalla de inicio».';
   return 'En tu navegador de Android, abre su menú y busca «Instalar aplicación» o «Añadir a pantalla de inicio». Si solo ofrece un acceso directo, ese navegador no está ofreciendo instalarla como app.';
  }
  return 'En el menú del navegador, busca «Instalar Silver Sport» o «Añadir a pantalla de inicio».';
 }
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferred=event;button.dataset.prompt='ready';update();});
 window.addEventListener('appinstalled',()=>{remember();say('Silver Sport se instaló. Ábrela desde su icono.');});
 standalone.addEventListener?.('change',()=>isStandalone()?remember():update());
 async function offerInstall(){
  if(!deferred){say(how());return;}
  const request=deferred;deferred=null;button.dataset.prompt='used';
  try{
   await request.prompt();
   if((await request.userChoice).outcome==='accepted'){
    say('Confirma la instalación en tu dispositivo.');
    window.dispatchEvent(new Event('silver:installed'));
   }else update();
  }catch{say(how());}
 }
 button.addEventListener('click',offerInstall);
 go?.addEventListener('click',offerInstall);
 if('serviceWorker' in navigator){
  button.dataset.worker='starting';
  navigator.serviceWorker.register('/silver-sport-web/sw.js',{updateViaCache:'none'}).then(reg=>{
   const observe=()=>{button.dataset.worker=reg.active?'ready':reg.waiting?'waiting':reg.installing?.state??'starting';};
   observe();reg.installing?.addEventListener('statechange',observe);
   reg.addEventListener('updatefound',()=>{observe();reg.installing?.addEventListener('statechange',observe);});
   navigator.serviceWorker.ready.then(()=>{button.dataset.worker='ready';});
  }).catch(()=>{button.dataset.worker='unavailable';});
 }else{button.dataset.worker='unsupported';}
 update();
})();
