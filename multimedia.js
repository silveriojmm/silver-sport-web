'use strict';
(() => {
 const panel=document.getElementById('multimedia');
 const featured=document.getElementById('media-featured');
 const featuredCards=[...featured.querySelectorAll('[data-featured-league]')];
 const filters=[...panel.querySelectorAll('[data-media-filter]')];
 const cards=[...panel.querySelectorAll('[data-media-league]')];
 const empty=panel.querySelector('#media-empty');
 const dateInput=panel.querySelector('#media-nba-date');
 const timezone=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santo_Domingo',year:'numeric',month:'2-digit',day:'2-digit'});
 function today(){
  const v=Object.fromEntries(timezone.formatToParts(new Date()).map(x=>[x.type,x.value]));
  return [v.year,v.month,v.day].join('-');
 }
 function offset(date,days){
  const v=new Date(date+'T12:00:00Z');
  if(Number.isNaN(v.valueOf()))return today();
  v.setUTCDate(v.getUTCDate()+days);return v.toISOString().slice(0,10);
 }
 let league='nba';
 function syncArchive(){
  const date=dateInput?.value;
  let count=0;
  for(const card of cards){
   card.hidden=card.dataset.mediaLeague!==league||card.dataset.recapDate!==date;
   if(!card.hidden)count++;
  }
  empty.hidden=league==='nba'||count>0;
  syncPlayers();
 }
 function go(date){
  dateInput.value=date;
  dateInput.dispatchEvent(new Event('change'));
 }
 const gameDate=value=>{const iso=String(value||'');if(/^\d{4}-\d{2}-\d{2}$/.test(iso))return iso;
  const time=Date.parse(iso);if(!Number.isFinite(time))return '';
  const v=Object.fromEntries(timezone.formatToParts(time).map(x=>[x.type,x.value]));return [v.year,v.month,v.day].join('-');};
 window.SilverGameRecap=(league,when,home,away)=>{
  const date=gameDate(when);if(!date)return null;
  const found=league==='lidom'&&cards.find(x=>x.dataset.mediaLeague===league&&x.dataset.recapDate===date&&((x.dataset.home===String(home)&&x.dataset.away===String(away))||(x.dataset.home===String(away)&&x.dataset.away===String(home))));
  const code=found&&found.querySelector('[data-media-video]')?.dataset.mediaVideo;
  const clip=league==='nba'?window.SilverNBARecap?.(date,home,away):code?{id:code,embed:true}:null;
  if(!clip||!/^[-_A-Za-z0-9]{11}$/.test(clip.id))return null;
  const card=document.createElement('article');card.className='media-card score-recap';
  const heading=document.createElement('h3');heading.textContent='Resumen en video';card.append(heading);
  const href=SilverRoute.url('multimedia','?'+new URLSearchParams({liga:league,fecha:date}));
  const link=document.createElement('a');link.href=href;link.textContent='Ver el resumen en Multimedia';
  if(!clip.embed){card.append(link);return card;}
  const details=document.createElement('details'),button=document.createElement('summary'),slot=document.createElement('div');
  button.className='score-recap-play';
  const poster=document.createElement('img');poster.src='https://i.ytimg.com/vi/'+clip.id+'/hqdefault.jpg';poster.alt='';poster.loading='lazy';poster.referrerPolicy='no-referrer';
  poster.addEventListener('error',()=>poster.remove(),{once:true});
  const label=document.createElement('span');label.textContent='▶ Reproducir resumen';button.append(poster,label);
  slot.className='media-player';slot.dataset.mediaVideo=clip.id;
  link.className='score-recap-archive';
  details.append(button,slot);card.append(details,link);details.addEventListener('toggle',syncPlayers);
  return card;
 };
 const youtube='https://www.youtube.com';
 const players=new Map();
 let apiPromise=null;
 function youtubeApi(){
  if(window.YT?.Player)return Promise.resolve(window.YT);
  if(apiPromise)return apiPromise;
  apiPromise=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   const timeout=setTimeout(()=>{script.remove();reject(new Error());},12000);
   window.onYouTubeIframeAPIReady=()=>{clearTimeout(timeout);resolve(window.YT)};
   script.src=youtube+'/iframe_api';
   script.onerror=()=>{clearTimeout(timeout);script.remove();reject(new Error());};
   document.head.append(script);
  }).catch(error=>{apiPromise=null;throw error});
  return apiPromise;
 }
 function removePlayer(slot,state){
  players.delete(slot);
  clearTimeout(state.timer);
  clearTimeout(state.readyTimer);
  state.label?.remove();
  slot.hidden=false;
  if(state.fallback)state.fallback.hidden=true;
  try{state.player?.destroy();}finally{slot.replaceChildren();}
 }
 function mountPlayer(slot){
  const id=slot.dataset.mediaVideo;
  if(!/^[-_A-Za-z0-9]{11}$/.test(id))return;
  const frame=document.createElement('iframe');
  const card=slot.closest('article');
  const featuredCard=Boolean(card.dataset.featuredLeague);
  const fallback=featuredCard?null:card.querySelector('[data-youtube-fallback]');
  const label=document.createElement('p');
  label.className='media-preview-label';
  label.textContent='Vista previa';
  slot.before(label);
  slot.hidden=false;
  const state={player:null,timer:null,readyTimer:null,fallback,label};
  players.set(slot,state);
  function setFallback(visible){if(players.get(slot)===state&&fallback)fallback.hidden=!visible;}
  function useLink(){
   if(players.get(slot)!==state)return;
   clearTimeout(state.readyTimer);
   clearTimeout(state.timer);
   if(featuredCard){
    card.dataset.previewUnavailable='true';
    syncFeatured();
    return;
   }
   setFallback(true);
   card.style.order='1';
   label.hidden=true;
   slot.hidden=true;
   try{state.player?.destroy();}catch{}
   slot.replaceChildren();
  }
  state.readyTimer=setTimeout(useLink,15000);
  frame.addEventListener('error',useLink,{once:true});
  const url=new URL('/embed/'+id,youtube);
  url.search=new URLSearchParams({enablejsapi:'1',origin:location.origin,playsinline:'1',autoplay:'0',rel:'0'});
  frame.src=url.href;frame.width=720;frame.height=405;
  frame.title='YouTube: '+slot.closest('article').querySelector('h3').textContent;
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.allow='encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;
  slot.append(frame);
  youtubeApi().then(YT=>{
   if(players.get(slot)!==state)return;
   state.player=new YT.Player(frame,{events:{
    onReady:()=>clearTimeout(state.readyTimer),
    onStateChange:({data})=>{
     clearTimeout(state.timer);
     if(data===1){
      setFallback(false);
      for(const other of players.values())if(other!==state&&other.player?.getPlayerState?.()===1)other.player.pauseVideo();
     }else if(data===3){
      state.timer=setTimeout(useLink,12000);
     }
    },
    onError:useLink
   }});
  }).catch(()=>{/* El botón nativo no depende de la API de control. */});
 }
 function syncPlayers(){
  const visible=[panel,featured].filter(root=>!root.hidden);
  const slots=new Set(visible.flatMap(root=>[...root.querySelectorAll('[data-media-video]')].filter(slot=>!slot.parentElement.closest('[hidden]'))));
  for(const slot of document.querySelectorAll('.score-recap details[open] [data-media-video]')){
   if(!slot.closest('dialog:not([open]),[hidden]:not([data-media-video])'))slots.add(slot);
  }
  for(const [slot,state] of players)if(!slots.has(slot))removePlayer(slot,state);
  for(const slot of slots)if(!players.has(slot))mountPlayer(slot);
 }
 function syncFeatured(){
  const page=SilverRoute.hash.slice(1);
  const home=page==='inicio';
  for(const card of featuredCards)card.hidden=(!home&&card.dataset.featuredLeague!==page)||card.dataset.previewUnavailable==='true';
  featured.hidden=(!home&&!['nba','lidom','nhl'].includes(page))||featuredCards.every(card=>card.hidden);
  syncPlayers();
 }
 function filter(next){
  league=next;
  for(const button of filters)button.setAttribute('aria-pressed',String(button.dataset.mediaFilter===league));
  syncArchive();
  document.dispatchEvent(new CustomEvent('silver-media-league',{detail:league}));
 }
 document.addEventListener('silver-media-date',syncPlayers);
 document.addEventListener('silver-media-ready',syncPlayers);
 const params=new URLSearchParams(location.search);
 if(dateInput){
  const requested=params.get('fecha')||'';
  const recent=featuredCards.some(card=>card.dataset.featuredDate===today())?today():offset(today(),-1);
  dateInput.value=/^\d{4}-\d{2}-\d{2}$/.test(requested)&&Number.isFinite(new Date(requested+'T12:00:00Z').valueOf())?requested:recent;
  dateInput.addEventListener('change',syncArchive);
  panel.querySelector('#media-yesterday').onclick=()=>go(offset(today(),-1));
  panel.querySelector('#media-today').onclick=()=>go(today());
  panel.querySelector('#media-prev-day').onclick=()=>go(offset(dateInput.value||today(),-1));
  panel.querySelector('#media-next-day').onclick=()=>go(offset(dateInput.value||today(),1));
 }
 filters.forEach(button=>button.addEventListener('click',()=>filter(button.dataset.mediaFilter)));
 const requestedLeague=params.get('liga');
 filter(filters.some(button=>button.dataset.mediaFilter===requestedLeague)?requestedLeague:'nba');
 window.addEventListener('silver-route',()=>{if(SilverRoute.route()==='multimedia'){const params=new URLSearchParams(location.search);const d=params.get('fecha')||'';const l=params.get('liga');if(dateInput&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d)))dateInput.value=d;if(filters.some(b=>b.dataset.mediaFilter===l))filter(l);else syncArchive();}syncFeatured();});
 document.addEventListener('silver-view',syncFeatured);
 syncFeatured();
 document.addEventListener('DOMContentLoaded',syncPlayers,{once:true});
 new MutationObserver(syncPlayers).observe(panel,{attributes:true,attributeFilter:['hidden']});
})();
