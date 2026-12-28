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
  const direct=document.createElement('a');direct.href='https://www.youtube.com/watch?v='+clip.id;direct.target='_blank';direct.rel='noopener noreferrer';direct.className='score-recap-archive media-direct-link';direct.dataset.youtubeFallback='';direct.textContent='Ver en YouTube';
  if(!clip.embed){card.append(direct,link);return card;}
  const details=document.createElement('details'),button=document.createElement('summary'),slot=document.createElement('div');
  button.className='score-recap-play';
  const poster=document.createElement('img');poster.src='https://i.ytimg.com/vi/'+clip.id+'/hqdefault.jpg';poster.alt='';poster.loading='lazy';poster.referrerPolicy='no-referrer';
  poster.addEventListener('error',()=>poster.remove(),{once:true});
  const label=document.createElement('span');label.textContent='▶ Reproducir resumen';button.append(poster,label);
  slot.className='media-player';slot.dataset.mediaVideo=clip.id;
  link.className='score-recap-archive';
  details.append(button,slot);card.append(details,direct,link);details.addEventListener('toggle',syncPlayers);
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
  clearTimeout(state.timer);clearTimeout(state.readyTimer);state.label?.remove();
  slot.hidden=false;
  try{state.player?.destroy();}catch{}finally{slot.replaceChildren();}
 }
 function mountPlayer(slot){
  const id=slot.dataset.mediaVideo;
  if(!/^[-_A-Za-z0-9]{11}$/.test(id))return;
  const card=slot.closest('article');if(!card)return;
  const scoreRecap=Boolean(card.classList.contains('score-recap'));
  const title=card.querySelector('h3')?.textContent?.trim()||'Resumen deportivo';
  let fallback=card.querySelector('[data-youtube-fallback]');
  if(!fallback){
   fallback=document.createElement('a');fallback.dataset.youtubeFallback='';
   fallback.href='https://www.youtube.com/watch?v='+id;fallback.target='_blank';fallback.rel='noopener noreferrer';
   fallback.className='media-direct-link';fallback.textContent='Ver en YouTube';
   const copy=card.querySelector('.media-copy:last-child');(copy||card).append(fallback);
  }
  fallback.hidden=false;
  const label=document.createElement('p');label.className='media-preview-label';label.hidden=true;slot.before(label);
  slot.hidden=false;
  const state={player:null,timer:null,readyTimer:null,fallback,label,started:false};players.set(slot,state);
  const showNote=text=>{if(players.get(slot)!==state)return;label.textContent=text;label.hidden=false;fallback.hidden=false;};
  function onError(){
   if(players.get(slot)!==state)return;
   clearTimeout(state.readyTimer);clearTimeout(state.timer);
   showNote('Este video no se puede reproducir aquí. Ábrelo en YouTube.');
   slot.hidden=true;
   try{state.player?.destroy();}catch{}slot.replaceChildren();
  }
  function startPlayer(){
   if(players.get(slot)!==state||state.started)return;state.started=true;
   // The user explicitly activated the summary or clicked the visible play button.
   // Request playback without silently starting any other video.
   const frame=document.createElement('iframe');
   const url=new URL('/embed/'+id,youtube);
   url.search=new URLSearchParams({enablejsapi:'1',origin:location.origin,playsinline:'1',autoplay:'1',rel:'0'});
   frame.src=url.href;frame.width=720;frame.height=405;frame.title='YouTube: '+title;
   frame.referrerPolicy='strict-origin-when-cross-origin';
   frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;
   frame.addEventListener('error',onError,{once:true});
   slot.replaceChildren(frame);
   // A failed or slow IFrame API must not destroy a usable native player.
   state.readyTimer=setTimeout(()=>showNote('Si no inicia, pulsa el botón del video o ábrelo en YouTube.'),15000);
   youtubeApi().then(YT=>{
    if(players.get(slot)!==state||!slot.contains(frame))return;
    state.player=new YT.Player(frame,{events:{
     onReady:()=>{clearTimeout(state.readyTimer);},
     onAutoplayBlocked:()=>showNote('Pulsa el botón del video para iniciar la reproducción.'),
     onStateChange:({data})=>{
      clearTimeout(state.timer);
      if(data===1){label.hidden=true;for(const other of players.values())if(other!==state&&other.player?.getPlayerState?.()===1)try{other.player.pauseVideo()}catch{}}
      else if(data===3)state.timer=setTimeout(()=>showNote('Si el video tarda, también puedes abrirlo en YouTube.'),12000);
     },
     onError
    }});
   }).catch(()=>{/* Preserve native playback and the direct link. */});
  }
  if(scoreRecap){startPlayer();return;}
  const play=document.createElement('button');play.type='button';play.className='media-poster-play';play.setAttribute('aria-label','Reproducir video: '+title);
  const poster=document.createElement('img');poster.src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';poster.alt='';poster.loading='lazy';poster.referrerPolicy='no-referrer';poster.addEventListener('error',()=>poster.remove(),{once:true});
  const caption=document.createElement('span');caption.textContent='▶ Reproducir video';
  play.append(poster,caption);slot.append(play);play.addEventListener('click',startPlayer,{once:true});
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
  for(const card of featuredCards)card.hidden=(!home&&card.dataset.featuredLeague!==page);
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
