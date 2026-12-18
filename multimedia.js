'use strict';
(() => {
 const panel=document.getElementById('multimedia');
 const featured=document.getElementById('media-featured');
 const featuredCards=[...featured.querySelectorAll('[data-featured-league]')];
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
  if(state.fallback)state.fallback.hidden=true;
  try{state.player?.destroy();}finally{slot.replaceChildren();}
 }
 function mountPlayer(slot){
  const id=slot.dataset.mediaVideo;
  if(!/^[-_A-Za-z0-9]{11}$/.test(id))return;
  const frame=document.createElement('iframe');
  const fallback=slot.closest('article').querySelector('[data-youtube-fallback]');
  const state={player:null,timer:null,fallback};
  players.set(slot,state);
  function setFallback(visible){if(players.get(slot)===state&&fallback)fallback.hidden=!visible;}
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
    onStateChange:({data})=>{
     clearTimeout(state.timer);
     if(data===1){
      setFallback(false);
      for(const other of players.values())if(other!==state&&other.player?.getPlayerState?.()===1)other.player.pauseVideo();
     }else if(data===3){
      state.timer=setTimeout(()=>setFallback(true),9000);
     }
    },
    onError:()=>{
     clearTimeout(state.timer);
     setFallback(true);
     if(players.get(slot)===state)slot.replaceChildren();
    }
   }});
  }).catch(()=>{/* El botón nativo no depende de la API de control. */});
 }
 function syncPlayers(){
  const visible=[panel,featured].filter(root=>!root.hidden);
  const slots=new Set(visible.flatMap(root=>[...root.querySelectorAll('[data-media-video]')].filter(slot=>!slot.closest('[hidden]'))));
  for(const [slot,state] of players)if(!slots.has(slot))removePlayer(slot,state);
  for(const slot of slots)if(!players.has(slot))mountPlayer(slot);
 }
 function syncFeatured(){
  const page=location.hash.slice(1);
  const home=page==='inicio';
  featured.hidden=!home&&!['nba','lidom'].includes(page);
  for(const card of featuredCards)card.hidden=!home&&card.dataset.featuredLeague!==page;
  syncPlayers();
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
 window.addEventListener('hashchange',syncFeatured);
 document.addEventListener('silver-view',syncFeatured);
 syncFeatured();
 document.addEventListener('DOMContentLoaded',syncPlayers,{once:true});
 new MutationObserver(syncPlayers).observe(panel,{attributes:true,attributeFilter:['hidden']});
})();
