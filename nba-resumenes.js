'use strict';
(() => {
 const section=document.getElementById('media-nba');
 const input=document.getElementById('media-nba-date');
 const list=document.getElementById('media-nba-games');
 const status=document.getElementById('media-nba-status');
 const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santo_Domingo',year:'numeric',month:'2-digit',day:'2-digit'});
 const nice=new Intl.DateTimeFormat('es-DO',{timeZone:'America/Santo_Domingo',weekday:'long',day:'numeric',month:'long'});
 const sources={
  '2026-12-17':{
   'IND:POR':{id:'bdazrhVXeus',source:'Portland Trail Blazers',embed:true},
   'PHI:DAL':{id:'jljFgbMvaeo',source:'ESPN Deportes',embed:true},
   'DEN:ATL':{id:'Afk2edhAvBk',source:'NBA',embed:false}
  }
 };
 const recorded={
  '2026-12-17':[
   {away:'Trail Blazers',home:'Pacers',awayId:'POR',homeId:'IND',awayScore:'108',homeScore:'100',final:true},
   {away:'Mavericks',home:'76ers',awayId:'DAL',homeId:'PHI',awayScore:'108',homeScore:'111',final:true},
   {away:'Hawks',home:'Nuggets',awayId:'ATL',homeId:'DEN',awayScore:'122',homeScore:'115',final:true}
  ]
 };
 const cache=new Map();
 let generation=0;
 function today(){
  const date=Object.fromEntries(calendar.formatToParts(new Date()).map(part=>[part.type,part.value]));
  return [date.year,date.month,date.day].join('-');
 }
 function yesterday(){const date=new Date(today()+'T12:00:00Z');date.setUTCDate(date.getUTCDate()-1);return date.toISOString().slice(0,10);}
 function el(tag,value,cls){
  const node=document.createElement(tag);
  if(value)node.textContent=value;
  if(cls)node.className=cls;
  return node;
 }
 function gameFromFeed(event){
  const c=event.competitions?.[0],teams=c?.competitors;
  const a=teams?.find(t=>t.homeAway==='away'),h=teams?.find(t=>t.homeAway==='home');
  if(!a?.team?.abbreviation||!h?.team?.abbreviation)return null;
  return {away:a.team.shortDisplayName||a.team.displayName,home:h.team.shortDisplayName||h.team.displayName,
   awayId:a.team.abbreviation,homeId:h.team.abbreviation,awayScore:a.score,homeScore:h.score,
   final:(event.status?.type||c.status?.type)?.state==='post'};
 }
 async function gamesOn(date){
  if(cache.has(date))return cache.get(date);
  // La cartelera fija permite ver el ejemplo verificado incluso sin conexión.
  if(recorded[date])return recorded[date];
  const u=new URL('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard');
  u.search=new URLSearchParams({dates:date.replaceAll('-',''),limit:'100'});
  const response=await fetch(u,{credentials:'omit',signal:AbortSignal.timeout(9500)});
  if(!response.ok)throw new Error('Marcadores no disponibles');
  const data=await response.json();
  if(!Array.isArray(data.events))throw new Error('Cartelera no disponible');
  const games=data.events.filter(e=>e.date&&calendar.format(new Date(e.date))===date).map(gameFromFeed).filter(Boolean);
  if(date<today())cache.set(date,games);
  return games;
 }
 function makeCard(game,source){
  const card=el('article',null,'media-card');
  const content=el('div',null,'media-copy');
  const title=game.final&&/^\d+$/.test(game.awayScore)&&/^\d+$/.test(game.homeScore)
   ?game.away+' '+game.awayScore+'–'+game.homeScore+' '+game.home :game.away+' vs. '+game.home;
  content.append(el('p',game.final?'NBA · Final':'NBA · Pendiente','media-kicker'),el('h3',title));
  if(source){
   content.append(el('p',source.source,'media-date'));
   if(source.embed){
    const player=el('div',null,'media-player');
    player.dataset.mediaVideo=source.id;card.append(player);
   }else content.append(el('p','YouTube no permitió insertar este resumen en la prueba.','extra-note'));
   const link=el('a','Ver en YouTube ↗');
   link.href='https://www.youtube.com/watch?v='+source.id;link.target='_blank';link.rel='noopener noreferrer';
   content.append(link);
  }else content.append(el('p',game.final?'Sin resumen de YouTube confirmado para este juego.':'El resumen se publica después del partido.','extra-note'));
  card.append(content);
  return card;
 }
 async function load(){
  const date=input.value;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>today())return;
  const seq=++generation;
  document.dispatchEvent(new Event('silver-media-date'));
  list.replaceChildren();document.dispatchEvent(new Event('silver-media-ready'));status.textContent='Buscando partidos…';
  try{
   const games=await gamesOn(date);if(seq!==generation)return;
   const clips=sources[date]||{};
   let count=0;
   for(const game of games){
    const source=clips[game.homeId+':'+game.awayId];
    if(source?.embed)count++;
    list.append(makeCard(game,source));
   }
   document.dispatchEvent(new Event('silver-media-ready'));
   const name=nice.format(new Date(date+'T12:00:00Z'));
   status.textContent=games.length
    ?name+' · '+games.length+(games.length===1?' partido':' partidos')+' · '+count+(count===1?' resumen con reproductor':' resúmenes con reproductor')
    :name+' · No hay partidos registrados.';
  }catch{if(seq===generation)status.textContent='No se pudo consultar esa fecha. Prueba otra vez.';}
 }
 function go(date){input.max=today();input.value=date;load();}
 document.addEventListener('silver-media-league',event=>{
  section.hidden=event.detail!=='nba';if(section.hidden){generation++;return;}
  go(input.value||yesterday());
 });
 input.addEventListener('change',load);
 document.getElementById('media-yesterday').onclick=()=>go(yesterday());
 document.getElementById('media-today').onclick=()=>go(today());
})();
