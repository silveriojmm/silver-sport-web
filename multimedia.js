'use strict';
(() => {
 const panel=document.getElementById('multimedia');
 const filters=[...panel.querySelectorAll('[data-media-filter]')];
 const cards=[...panel.querySelectorAll('[data-media-league]')];
 const empty=panel.querySelector('#media-empty');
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
  try{state.player?.destroy();}finally{slot.replaceChildren();}
 }
 function mountPlayer(slot){
  const id=slot.dataset.mediaVideo;
  if(!/^[-_A-Za-z0-9]{11}$/.test(id))return;
  const frame=document.createElement('iframe'),info=document.createElement('p');
  const state={player:null,timer:null};
  players.set(slot,state);
  const update=text=>{if(players.get(slot)===state){info.textContent=text;info.hidden=!text;}};
  info.className='media-player-tip';info.setAttribute('role','status');info.hidden=true;
  const url=new URL('/embed/'+id,youtube);
  url.search=new URLSearchParams({enablejsapi:'1',origin:location.origin,playsinline:'1',autoplay:'0',rel:'0'});
  frame.src=url.href;frame.width=720;frame.height=405;
  frame.title='YouTube: '+slot.closest('article').querySelector('h3').textContent;
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.allow='encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;
  slot.append(frame,info);
  youtubeApi().then(YT=>{
   if(players.get(slot)!==state)return;
   state.player=new YT.Player(frame,{events:{
    onStateChange:({data})=>{
     clearTimeout(state.timer);
     if(data===1){
      update('');
      for(const other of players.values())if(other!==state&&other.player?.getPlayerState?.()===1)other.player.pauseVideo();
     }else if(data===3){
      state.timer=setTimeout(()=>update('Si no arranca, abre esta misma vista en Chrome.'),9000);
     }
    },
    onError:({data})=>{clearTimeout(state.timer);update(data===101||data===150?'YouTube no permite insertar este resumen. Usa el enlace de la tarjeta.':'No se pudo reproducir el video. Usa el enlace o prueba en Chrome.');}
   }});
  }).catch(()=>{/* El botón nativo no depende de la API de control. */});
 }
 function syncPlayers(){
  const shown=location.hash==='#multimedia'&&!panel.hidden;
  for(const [slot,state] of players)if(!shown||!slot.isConnected||slot.closest('[hidden]'))removePlayer(slot,state);
  if(shown)for(const slot of panel.querySelectorAll('[data-media-video]'))if(!slot.closest('[hidden]')&&!players.has(slot))mountPlayer(slot);
 }
 function filter(league){
  let shown=0;
  for(const button of filters)button.setAttribute('aria-pressed',String(button.dataset.mediaFilter===league));
  for(const card of cards){card.hidden=league!=='all'&&card.dataset.mediaLeague!==league;if(!card.hidden)shown++;}
  empty.hidden=shown>0||league==='nba';
  document.dispatchEvent(new CustomEvent('silver-media-league',{detail:league}));
  syncPlayers();
 }
 document.addEventListener('silver-media-date',syncPlayers);
 document.addEventListener('silver-media-ready',syncPlayers);
 filters.forEach(button=>button.addEventListener('click',()=>filter(button.dataset.mediaFilter)));
 const requestedLeague=new URLSearchParams(location.search).get('liga');
 filter(filters.some(button=>button.dataset.mediaFilter===requestedLeague)?requestedLeague:'nba');
 window.addEventListener('hashchange',syncPlayers);
 document.addEventListener('DOMContentLoaded',syncPlayers,{once:true});
 new MutationObserver(syncPlayers).observe(panel,{attributes:true,attributeFilter:['hidden']});
})();
