(()=>{
 'use strict';
 if(location.origin!=='https://silversportrd.com'||/; wv\)/i.test(navigator.userAgent))return;
 const key='silver-adsterra-consent-v1';
 const adverticaKey='silver-advertica-consent-v1';
 let adverticaConsent='';try{adverticaConsent=localStorage.getItem(adverticaKey)||'';}catch{}
 const slots={inicio:'home-forecast',marcadores:'marcadores',nba:'marcadores',mlb:'marcadores',nhl:'marcadores',lidom:'lidom',noticias:'noticias',multimedia:'multimedia',pronostico:'pronostico',analizador:'pronostico','analizador-chat':'analizador-chat',ranking:'nbaPanel',individual:'analysisNav',boleto:'primaryTicket'};
 const advertica=document.createElement('aside');
 advertica.className='ss-adsterra ss-advertica';advertica.hidden=true;
 advertica.setAttribute('aria-label','Publicidad de Advertica');
 const adLabel=document.createElement('small');adLabel.textContent='Publicidad';advertica.append(adLabel);
 let adRoute=null,adObserver,adFrame,adTimer,adLast=0;
 const adSeen=new Set();
 function adAllowed(){return permitted()&&adverticaConsent==='yes';}
 function stopAdvertica(){
  adObserver?.disconnect();adObserver=null;clearTimeout(adTimer);adFrame?.remove();adFrame=null;
  advertica.hidden=true;advertica.remove();adRoute=null;
 }
 function loadAdvertica(){
  if(!adAllowed()||!adRoute||!advertica.isConnected||adSeen.has(adRoute)||document.hidden||target()?.route!==adRoute)return;
  const r=advertica.getBoundingClientRect();if(r.top>=innerHeight||r.bottom<=0||advertica.clientWidth<320)return;
  if(Date.now()-adLast<60000){clearTimeout(adTimer);adTimer=setTimeout(loadAdvertica,60000-(Date.now()-adLast));return;}
  const frame=document.createElement('iframe');frame.title='Anuncio de Advertica';
  frame.width='320';frame.height='50';frame.referrerPolicy='strict-origin';
  frame.setAttribute('sandbox','allow-scripts');frame.setAttribute('loading','lazy');
  // The opaque sandbox removes access to publisher storage and blocks popups and top navigation.
  frame.src='/advertica-frame.html';
  frame.addEventListener('load',()=>{if(adAllowed()&&frame===adFrame&&frame.isConnected)frame.contentWindow?.postMessage('silver-enable-advertica-v1','*');},{once:true});
  adFrame=frame;adSeen.add(adRoute);adLast=Date.now();adObserver?.disconnect();advertica.append(frame);
 }
 function syncAdvertica(next){
  if(!next||!adAllowed()){stopAdvertica();return;}
  if(adRoute===next.route&&advertica.isConnected){loadAdvertica();return;}
  stopAdvertica();if(adSeen.has(next.route))return;
  let slot=document.getElementById(slots[next.route]);if(!slot?.getClientRects().length)slot=next.at;
  if(next.route==='boleto'||next.route==='individual')slot.before(advertica);
  else if(next.route==='inicio'&&slot!==next.at)slot.after(advertica);
  else slot.prepend(advertica);
  advertica.hidden=false;
  if(advertica.clientWidth<320){stopAdvertica();return;}
  adRoute=next.route;
  adObserver=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting))loadAdvertica();},{threshold:0.1});
  adObserver.observe(advertica);
 }
 const policy={inicio:['lidom-games','after'],marcadores:['marcadores','append'],nba:['marcadores','append'],mlb:['marcadores','append'],nhl:['marcadores','append'],lidom:['lidom-games','after'],noticias:['news-items','after'],multimedia:['multimedia','append'],pronostico:['pronostico','append'],analizador:['pronostico','append'],'analizador-chat':['analizador-chat','append'],ranking:['nbaPanel','append'],individual:['analysisNav','after'],boleto:['primaryTicket','after']};
 function target(){
  let route=SilverRoute.hash.slice(1)||'inicio';
  if(/^noticias-(nba|mlb|nhl|lidom)$/.test(route))route='noticias';
  if(/^((mi|mlb|nhl)-boleto|historial|avisos)$/.test(route))route='boleto';
  if(/^(mlb|nhl)-analisis$/.test(route))route='analizador-chat';
  if(/^(filterPanel|individual|edit|analysis|filters|(mlb|nhl)-individual)$/.test(route))route='individual';
  const p=policy[route];if(!p)return null;
  const at=document.getElementById(p[0]);
  if(!at||!at.getClientRects().length)return null;
  return {route,at,placement:p[1]};
 }
 const box=document.createElement('aside');
 box.className='ss-adsterra';box.hidden=true;box.setAttribute('aria-label','Publicidad');
 const badge=document.createElement('small');badge.textContent='Publicidad';box.append(badge);
 let active=null,obs,timer,lastLoad=0;
 const loads=new Set();
 const notice=document.getElementById('ss-ad-notice');
 const options=document.querySelector('#ss-ad-preferences');
 const state=document.querySelector('#ss-ad-status');
 if(options)options.hidden=false;
 let urlNotice=new URLSearchParams(location.search).get('verAviso')==='1';
 let preference='';try{preference=localStorage.getItem(key)||'';}catch{}
 function permitted(){return preference==='yes'&&navigator.globalPrivacyControl!==true;}
 function describe(){ if(state)state.textContent=navigator.globalPrivacyControl===true?'Publicidad bloqueada por tu preferencia de privacidad.':preference==='yes'?'Publicidad permitida.':preference==='no'?'Publicidad desactivada.':'La publicidad está desactivada hasta que la permitas.'; }
 function clean(){
  if(obs)obs.disconnect();obs=null;clearTimeout(timer);box.querySelector('iframe')?.remove();box.hidden=true;box.remove();active=null;
 }
 function load(){
  if(!active||!permitted()||loads.has(active.route)||document.hidden||!box.isConnected)return;
  const route=target();if(!route||route.route!==active.route)return;
  const rect=box.getBoundingClientRect();if(rect.bottom<0||rect.top>=innerHeight)return;
  if(Date.now()-lastLoad<60000){timer=setTimeout(load,60000-(Date.now()-lastLoad));return;}
  const wide=box.clientWidth>=728;
  if(!wide&&box.clientWidth<320){clean();return;}
  const frame=document.createElement('iframe');
  frame.title='Anuncio de Adsterra';frame.width=wide?'728':'320';frame.height=wide?'90':'50';frame.referrerPolicy='strict-origin';
  frame.setAttribute('sandbox','allow-scripts allow-same-origin');frame.setAttribute('loading','lazy');
  // No allowance for top navigation, pop-ups, forms or modals. Separate Worker origin isolates the publisher site.
  frame.src='https://silver-sport-banner-frame.silveriojmsilverio.workers.dev/'+(wide?'728':'320');
  lastLoad=Date.now();loads.add(active.route);obs?.disconnect();box.append(frame);
 }
 function sync(){
  const next=target();syncAdvertica(next);if(!next||!permitted()){clean();return;}
  if(active?.route===next.route&&box.isConnected)return;
  clean();if(loads.has(next.route))return;
  active=next;
  if(next.placement==='after')next.at.after(box);else next.at.append(box);
  box.hidden=false;
  if(box.clientWidth<320){clean();return;}
  obs=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))load();},{threshold:0.05});
  obs.observe(box);
 }
 function choose(value){
  preference=value;try{localStorage.setItem(key,value);}catch{}
  adverticaConsent=value;try{localStorage.setItem(adverticaKey,value);}catch{}
  if(value==='yes')loads.clear();
  if(notice?.open)notice.close();
  describe();sync();
 }
 for(const control of [options,notice]){
  control?.querySelector('[data-ad-yes]')?.addEventListener('click',()=>choose('yes'));
  control?.querySelector('[data-ad-no]')?.addEventListener('click',()=>choose('no'));
 }
 notice?.addEventListener('cancel',event=>{event.preventDefault();choose('no');});
 function showNotice(){
  if(navigator.globalPrivacyControl===true||document.hidden||!notice||notice.open||typeof notice.showModal!=='function')return;
  try{notice.showModal();return true;}catch{return false;}
 }
 const reopen=options?.querySelector('[data-ad-open]');
 if(reopen&&navigator.globalPrivacyControl===true)reopen.hidden=true;
 reopen?.addEventListener('click',showNotice);
 function presentNotice(){if((!preference||(preference==='yes'&&!adverticaConsent)||urlNotice)&&showNotice())urlNotice=false;}
 document.addEventListener('visibilitychange',presentNotice);
 presentNotice();
 window.addEventListener('silver-route',()=>requestAnimationFrame(sync));
 document.addEventListener('silver-view',()=>requestAnimationFrame(sync));
 document.addEventListener('visibilitychange',()=>{load();loadAdvertica();});
 window.addEventListener('resize',()=>requestAnimationFrame(sync),{passive:true});
 describe();requestAnimationFrame(sync);
})();
