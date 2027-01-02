'use strict';
(() => {
 const button=document.getElementById('pwaInstall'), dialog=document.getElementById('pwaInstallOverlay');
 const close=document.getElementById('installWelcomeClose'),go=document.getElementById('installWelcomeGo');
 const guide=document.getElementById('installWelcomeGuide'),copy=document.getElementById('installCopyLink');
 if(!button||!dialog||!close||!go||!guide||!copy)return;
 const root=new URL('.',document.currentScript.src);
 const preview=document.currentScript.hasAttribute('data-install-preview');
 const installUrl=preview?'https://silveriojmm.github.io/silver-sport-web/':root.href;
 const help=document.createElement('ol');help.hidden=true;help.className='install-ios-steps';guide.after(help);
 const title=document.getElementById('installWelcomeTitle');
 const skip=new URL(location.href);
 const skipInstall=skip.searchParams.get('instalar')==='no';
 skip.searchParams.set('instalar','no');
 const later=document.getElementById('installLater');
 close.href=skip.href;if(later)later.href=skip.href;
 document.body.append(dialog);
 const standalone=window.matchMedia('(display-mode: standalone)');
 // An installed APK/PWA must not propose installing the web again.
 const androidAppRef=/^android-app:\/\/io\.github\.silveriojmm\.silversport(?:[.\/]|$)/i.test(document.referrer||'');
 const nativeAndroid=/Android/i.test(navigator.userAgent)&&/(?:; wv\)|\bWebView\b)/i.test(navigator.userAgent)&&!/FBAN|FBAV|Instagram|WhatsApp|Messenger|TikTok|Bytedance/i.test(navigator.userAgent);
 const isStandalone=()=>standalone.matches||navigator.standalone===true||androidAppRef||nativeAndroid||window.matchMedia('(display-mode: fullscreen)').matches;
 const hideInstallInApp=()=>{const app=isStandalone(),row=button.closest('.footer-install-row');if(row)row.hidden=app;if(app){button.hidden=true;dialog.hidden=true;}};
 hideInstallInApp();
 const seenKey='silver-install-offer-dismissed',installedKey='silver-installed-v2';
 const get=key=>{try{return localStorage.getItem(key)==='yes'}catch{return false}};
 const set=key=>{try{localStorage.setItem(key,'yes')}catch{}};
 let seen=skipInstall||get(seenKey),installed=isStandalone(),deferred=null;
 const ua=navigator.userAgent;
 const inApp=/(?:; wv\)|\bWebView\b|FBAN|FBAV|Instagram|WhatsApp|Messenger|TikTok|Bytedance)/i.test(ua);
 const ios=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 // Android/desktop download the verified APK; iOS retains Safari installation.
 const apkMode=!ios;
 const apkFilename='SILVER-SPORT-AVISOS-1.0.0.apk';
 const apkUrl=new URL(apkFilename,root).href;
 function downloadApk(){
  if(isStandalone()||!apkMode)return;
  const link=document.createElement('a');
  link.href=apkUrl;link.download=apkFilename;link.hidden=true;
  document.body.append(link);link.click();link.remove();
 }
 const iosNeedsSafari=ios&&(inApp||!/Safari\//i.test(ua)||/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua));
 function showIosSteps(){
  title.textContent='Instala Silver Sport en iPhone o iPad';
  guide.textContent=iosNeedsSafari?'Abre el enlace en Safari desde el menú de esta app o cópialo y pégalo en Safari. Luego:':'Estos pasos se completan en el menú de Safari, no en el botón de la página.';
  const steps=['Toca Compartir en Safari (el cuadrado con la flecha hacia arriba).','Pulsa «Agregar a Inicio» o «Añadir a la pantalla de inicio».','Activa «Abrir como app web» si aparece y toca «Añadir».'];
  help.replaceChildren(...steps.map(text=>{const li=document.createElement('li');li.textContent=text;return li;}));
  help.hidden=false;
 }
 function guidance(){
  if(inApp)return 'Si abriste el enlace desde WhatsApp u otra app, usa su menú para abrirlo en Chrome, Safari o tu navegador habitual.';
  if(ios)return 'En Safari, toca Compartir → Añadir a la pantalla de inicio. Activa «Abrir como app web» si aparece.';
  if(/SamsungBrowser/i.test(ua))return 'En Samsung Internet, toca el icono de instalar en la barra o abre ☰ → Añadir página a → Pantalla de inicio.';
  if(/Android/i.test(ua))return 'En el menú del navegador, toca «Instalar aplicación» o «Añadir a la pantalla de inicio».';
  return 'En el menú del navegador o en la barra de direcciones, busca «Instalar Silver Sport».';
 }
 let restoreFocus=null;
 const opened=()=>!dialog.hidden;
 function hideOffer(focus=true){dialog.hidden=true;if(focus)(restoreFocus?.isConnected?restoreFocus:button).focus({preventScroll:true});}
 function status(){
  button.hidden=isStandalone();
  hideInstallInApp();
  const label=button.querySelector('span');
  label.textContent=apkMode?'Descargar APK':installed&&!deferred?'App instalada':'Añadir a Inicio';
  button.setAttribute('aria-label',apkMode?'Descargar Silver Sport para Android':installed&&!deferred?'Silver Sport instalada':'Instalar aplicación Silver Sport');
  if(apkMode)button.removeAttribute('aria-haspopup');
  if(opened()&&(installed||isStandalone()))hideOffer(false);
 }
 function remember(){installed=true;deferred=null;set(installedKey);status();}
 function openOffer(){
  if(isStandalone()||opened()||apkMode)return;
  guide.textContent=installed&&!deferred?'Silver Sport ya está instalada. Puedes abrirla desde el icono de tu dispositivo.':(deferred?'Abre Silver Sport desde el icono de tu dispositivo.':guidance());
  help.hidden=true;title.textContent='Instala Silver Sport';
  const manualIOS=ios&&!deferred&&!installed;
  if(manualIOS)showIosSteps();
  go.hidden=(installed&&!deferred)||manualIOS;
  go.textContent=deferred?'Instalar aplicación':'Ver cómo instalar';
  copy.hidden=!!deferred||installed;
  copy.textContent=manualIOS&&iosNeedsSafari?'Copiar enlace para Safari':'Copiar enlace';
  if(!deferred&&!installed&&!manualIOS){go.hidden=true;}
  restoreFocus=document.activeElement;dialog.hidden=false;close.focus({preventScroll:true});
  seen=true;set(seenKey);
 }
 async function offerInstall(){
  if(!deferred){if(!opened())openOffer();else guide.textContent=guidance();return;}
  const req=deferred;deferred=null;
  try{await req.prompt();const choice=await req.userChoice;if(choice?.outcome==='accepted'&&opened())guide.textContent='Confirma la instalación en tu dispositivo.';else if(opened())guide.textContent=guidance();}
  catch{if(opened())guide.textContent=guidance();else openOffer();}
  finally{if(opened()){go.hidden=true;copy.hidden=false;}status();}
 }
 function rememberDismissal(){seen=true;set(seenKey);}
 if(skipInstall)rememberDismissal();
 function dismiss(event){
  if(!opened())return;
  rememberDismissal();
  hideOffer();
  event.preventDefault();
  event.stopPropagation();
 }
 for(const control of [close,later])control?.addEventListener('click',dismiss,true);
 dialog.addEventListener('click',e=>{if(e.target===dialog)dismiss(e);});
 document.addEventListener('keydown',e=>{
  if(!opened())return;
  if(e.key==='Escape'){dismiss(e);return;}
  if(e.key!=='Tab')return;
  const active=[...dialog.querySelectorAll('a[href],button:not([hidden])')];
  if(!active.length)return;
  const first=active[0],last=active.at(-1);
  if(e.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&(document.activeElement===last||!dialog.contains(document.activeElement))){e.preventDefault();first.focus();}
 },true);
 button.addEventListener('click',()=>{if(isStandalone())return;if(apkMode){downloadApk();return;}if(deferred&&!installed)void offerInstall();else openOffer();});
 go.addEventListener('click',offerInstall);
 copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(installUrl);copy.textContent='Enlace copiado';}catch{guide.textContent=installUrl;}});
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();if(apkMode||isStandalone())return;deferred=event;installed=false;status();
  if(opened()){go.hidden=false;go.textContent='Instalar aplicación';guide.textContent='Abre Silver Sport desde el icono de tu dispositivo.';copy.hidden=true;}
 });
 window.addEventListener('appinstalled',()=>{remember();window.dispatchEvent(new Event('silver:installed'));});
 standalone.addEventListener?.('change',()=>isStandalone()?remember():status());
 window.addEventListener('storage',e=>{if(e.key===seenKey&&e.newValue==='yes')seen=true;});
 if(isStandalone())remember();
 navigator.getInstalledRelatedApps?.().then(apps=>{if(apps.some(a=>a.platform==='webapp'&&a.url&&new URL(a.url,root).href===new URL('manifest.webmanifest',root).href))remember();}).catch(()=>{});
 status();
 setTimeout(()=>{if(!apkMode&&!seen&&!installed&&!isStandalone())openOffer();},700);
 if(!preview&&'serviceWorker' in navigator){
  button.dataset.worker='starting';
  navigator.serviceWorker.register(new URL('sw.js',root),{updateViaCache:'none'}).then(reg=>{
   const observe=()=>{button.dataset.worker=reg.active?'ready':reg.waiting?'waiting':reg.installing?.state??'starting';};
   observe();reg.installing?.addEventListener('statechange',observe);
   reg.addEventListener('updatefound',()=>{observe();reg.installing?.addEventListener('statechange',observe);});
   navigator.serviceWorker.ready.then(()=>{button.dataset.worker='ready';});
  }).catch(()=>{button.dataset.worker='unavailable';});
 }else button.dataset.worker='unsupported';
})();
