'use strict';
(() => {
 const button=document.getElementById('pwaInstall'),help=document.getElementById('pwaHelp');
 const standalone=window.matchMedia('(display-mode: standalone)');
 const isStandalone=()=>standalone.matches||navigator.standalone===true;
 const ua=navigator.userAgent;
 let deferred=null,installed=false;
 const publicUrl=new URL('/silver-sport-web/',location.origin).href;
 function update(){button.hidden=installed||isStandalone();}
 function say(message){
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
 window.addEventListener('appinstalled',()=>{deferred=null;installed=true;update();say('Silver Sport se instaló. Ábrela desde su icono.');});
 standalone.addEventListener?.('change',update);
 button.addEventListener('click',async()=>{
  if(!deferred){say(how());return;}
  const request=deferred;deferred=null;button.dataset.prompt='used';
  try{
   await request.prompt();
   if((await request.userChoice).outcome==='accepted'){installed=true;update();say('Abre Silver Sport desde su icono.');}
  }catch{say(how());}
 });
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
