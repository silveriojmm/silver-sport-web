'use strict';
(() => {
 const button=document.getElementById('pwaInstall'), dialog=document.getElementById('installWelcome');
 const close=document.getElementById('installWelcomeClose'),go=document.getElementById('installWelcomeGo');
 const guide=document.getElementById('installWelcomeGuide'),copy=document.getElementById('installCopyLink');
 if(!button||!dialog||!close||!go||!guide||!copy)return;
 const root=new URL('.',document.currentScript.src);
 const standalone=window.matchMedia('(display-mode: standalone)');
 const isStandalone=()=>standalone.matches||navigator.standalone===true;
 const seenKey='silver-install-offer-dismissed',installedKey='silver-installed-v2';
 const get=key=>{try{return localStorage.getItem(key)==='yes'}catch{return false}};
 const set=key=>{try{localStorage.setItem(key,'yes')}catch{}};
 let seen=get(seenKey),installed=get(installedKey),deferred=null;
 const ua=navigator.userAgent;
 const inApp=/(?:; wv\)|\bWebView\b|FBAN|FBAV|Instagram|WhatsApp)/i.test(ua);
 const ios=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 function guidance(){
  if(inApp)return 'Si abriste el enlace desde WhatsApp u otra app, usa su menú para abrirlo en Chrome, Safari o tu navegador habitual.';
  if(ios)return 'En Safari, toca Compartir → Añadir a la pantalla de inicio. Activa «Abrir como app web» si aparece.';
  if(/SamsungBrowser/i.test(ua))return 'En Samsung Internet, toca el icono de instalar en la barra o abre ☰ → Añadir página a → Pantalla de inicio.';
  if(/Android/i.test(ua))return 'En el menú del navegador, toca «Instalar aplicación» o «Añadir a la pantalla de inicio».';
  return 'En el menú del navegador o en la barra de direcciones, busca «Instalar Silver Sport».';
 }
 function status(){
  button.hidden=isStandalone();
  const label=button.querySelector('span');
  label.textContent=installed&&!deferred?'App instalada':'Instalar app';
  button.setAttribute('aria-label',installed&&!deferred?'Silver Sport instalada':'Instalar aplicación Silver Sport');
  if(dialog.open&&(installed||isStandalone()))dialog.close();
 }
 function remember(){installed=true;deferred=null;set(installedKey);status();}
 function openOffer(){
  if(isStandalone()||dialog.open)return;
  guide.textContent=installed&&!deferred?'Silver Sport ya está instalada. Puedes abrirla desde el icono de tu dispositivo.':(deferred?'Abre Silver Sport desde el icono de tu dispositivo.':guidance());
  go.hidden=installed&&!deferred;
  go.textContent=deferred?'Instalar aplicación':'Ver cómo instalar';
  copy.hidden=!!deferred||installed;
  dialog.showModal();
  seen=true;set(seenKey);
 }
 async function offerInstall(){
  if(!deferred){if(!dialog.open)openOffer();else guide.textContent=guidance();return;}
  const req=deferred;deferred=null;
  try{await req.prompt();const choice=await req.userChoice;if(choice?.outcome==='accepted'&&dialog.open)guide.textContent='Confirma la instalación en tu dispositivo.';else if(dialog.open)guide.textContent=guidance();}
  catch{if(dialog.open)guide.textContent=guidance();}
  finally{if(dialog.open){go.textContent='Ver cómo instalar';copy.hidden=false;}status();}
 }
 function rememberDismissal(){seen=true;set(seenKey);}
 dialog.addEventListener('close',rememberDismissal);
 dialog.addEventListener('cancel',rememberDismissal);
 for(const form of dialog.querySelectorAll('form[method=dialog]'))form.addEventListener('submit',event=>{
  event.preventDefault();rememberDismissal();
  if(dialog.open)dialog.close('dismiss');
  if(!button.hidden)button.focus({preventScroll:true});
 });
 button.addEventListener('click',()=>{if(deferred&&!installed)void offerInstall();else openOffer();});
 go.addEventListener('click',offerInstall);
 copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(root.href);copy.textContent='Enlace copiado';}catch{guide.textContent=root.href;}});
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();deferred=event;installed=false;status();
  if(dialog.open){go.hidden=false;go.textContent='Instalar aplicación';guide.textContent='Abre Silver Sport desde el icono de tu dispositivo.';copy.hidden=true;}
 });
 window.addEventListener('appinstalled',()=>{remember();window.dispatchEvent(new Event('silver:installed'));});
 standalone.addEventListener?.('change',()=>isStandalone()?remember():status());
 window.addEventListener('storage',e=>{if(e.key===seenKey&&e.newValue==='yes')seen=true;if(e.key===installedKey&&e.newValue==='yes')remember();});
 if(isStandalone())remember();
 navigator.getInstalledRelatedApps?.().then(apps=>{if(apps.some(a=>a.platform==='webapp'&&a.url&&new URL(a.url,root).href===new URL('manifest.webmanifest',root).href))remember();}).catch(()=>{});
 status();
 setTimeout(()=>{if(!seen&&!installed&&!isStandalone())openOffer();},700);
 if('serviceWorker' in navigator){
  button.dataset.worker='starting';
  navigator.serviceWorker.register(new URL('sw.js',root),{updateViaCache:'none'}).then(reg=>{
   const observe=()=>{button.dataset.worker=reg.active?'ready':reg.waiting?'waiting':reg.installing?.state??'starting';};
   observe();reg.installing?.addEventListener('statechange',observe);
   reg.addEventListener('updatefound',()=>{observe();reg.installing?.addEventListener('statechange',observe);});
   navigator.serviceWorker.ready.then(()=>{button.dataset.worker='ready';});
  }).catch(()=>{button.dataset.worker='unavailable';});
 }else button.dataset.worker='unsupported';
})();
