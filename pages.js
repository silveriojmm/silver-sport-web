(()=>{
 
 const $=id=>document.getElementById(id),main=$('inicio'),nav=document.querySelector('.dock'),hero=document.querySelector('.sports-hero');
 const icon=id=>'<svg class="ico" aria-hidden="true"><use href="#ic-'+id+'"/></svg>';
 nav.setAttribute('aria-label','Navegación móvil');
 nav.innerHTML='<a href="#inicio">'+icon('house')+'Inicio</a><a class="special" href="#mi-boleto">'+icon('ticket')+'MI BOLETO</a><a href="#analizador">'+icon('chart')+'Análisis</a><a href="#marcadores">'+icon('board')+'Resultados</a>';
 const [homeLink,ticketLink,analysisLink,scoreLink]=nav.children;nav.replaceChildren(homeLink,scoreLink,ticketLink,analysisLink);
 const pick=document.createElement('nav');pick.setAttribute('aria-label','Liga de mi boleto');pick.className='pickLeague';pick.innerHTML='<a href="#mi-boleto">NBA</a><a href="#mlb-boleto">MLB</a><a href="#nhl-boleto">NHL</a>';main.prepend(pick);
 const leagues=document.querySelector('.league-rail');
 const follow=document.querySelector('#mi-boleto>.hint');

 $('ticketHeading').parentNode.append(follow);
 const clock=new Intl.DateTimeFormat('es-DO',{timeZone:'America/Santo_Domingo',hour:'numeric',minute:'2-digit',hour12:true});
 function tick(){if(!document.hidden)$('rdClock').lastElementChild.textContent=clock.format(Date.now())+' · RD'}
 tick();setInterval(tick,30000);document.addEventListener('visibilitychange',tick);
 const navAi=document.querySelector('.nav-silver-ai');
 const homeForecast=$('home-forecast'),homeFavorites=$('home-forecast-favorites');
 function showHomeFavorites(){
  if(homeFavorites.hasChildNodes())return;
  const headings=[...$('pronostico').querySelectorAll('article.forecast-market > h3, article.forecast-market > .sf9-title > h3')];
  const heading=headings.find(node=>/favorit[oa]s generales|^mis favoritos$/i.test(node.textContent.trim()));
  if(!heading){homeFavorites.textContent='No hay favoritos publicados para este pronóstico.';return;}
  const copy=heading.closest('article.forecast-market').cloneNode(true);
  (copy.querySelector('.sf9-title')||copy.querySelector('h3'))?.remove();
  copy.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
  const reportDate=$('pronostico').querySelector('.sf17-head time')?.cloneNode(true);
  if(reportDate){reportDate.removeAttribute('id');reportDate.className='notice';homeFavorites.append(reportDate);}
  homeFavorites.append(copy);
 }

 function view(){
  const h=SilverRoute.hash.slice(1)||'inicio',l=SilverRoute.anchor($('navTicket')).match(/mlb|nhl/)?.[0]||'nba',nba=l==='nba';
  const ticket=h.endsWith('-boleto')||['historial','avisos'].includes(h);
  const news=h==='noticias'||/^noticias-(nba|mlb|nhl|lidom)$/.test(h);
  const media=h==='multimedia',extra=h==='lidom'||news||media;
  $('multimedia').hidden=!media;
  const home=h==='inicio',score=home||['marcadores','nba','mlb','nhl'].includes(h);
  $('lidom').hidden=!home&&h!=='lidom';$('noticias').hidden=!news;
  $('lidom-heading').textContent=home?'Marcadores LIDOM':'Pelota invernal · LIDOM';
  $('lidom-full-link').hidden=!home;$('lidom-league-details').hidden=home;
  homeForecast.hidden=!home;if(home)showHomeFavorites();
  if(!home&&!['nba','mlb','nhl','lidom'].includes(h))$('news-cover').hidden=true;
  const forecast=['pronostico','analizador','explorar'].includes(h);
  const ai=h==='analizador-chat'||h.endsWith('-analisis');
  const rank=h==='ranking',individual=['filterPanel','edit','analysis','filters','individual'].includes(h)||h.endsWith('-individual');
  const analysis=forecast||ai||rank||individual;
  $('pronostico').hidden=!forecast;
  document.body.dataset.page=home?'home':ticket?'ticket':analysis?'analysis':extra?'extra':'scores';
  $('primaryTicket').hidden=!ticket;pick.hidden=!ticket;const ticketOpen=document.querySelector('.ticketOpen');if(ticketOpen)ticketOpen.hidden=ticket;
  $('marcadores').hidden=!score;
  $('explorar').hidden=!nba||!forecast;
  hero.hidden=!(forecast||h==='mlb-analisis'||h==='nhl-analisis');$('heroTicket').hidden=hero.hidden;if(!hero.hidden){$('heroAnalyze').href=nba?'#filterPanel':'#'+l+'-individual';$('heroAnalyze').textContent='Análisis individual';}$('analysisNav').hidden=!analysis;
  $('individualLink').href=nba?'#filterPanel':'#'+l+'-individual';
  $('individualLink').textContent=nba?'Análisis individual':'Estadísticas '+l.toUpperCase();
  $('rankLink').hidden=!nba;
  $('analysisAiLink').href=nba?'#analizador-chat':'#'+l+'-analisis';
  $('analizador-chat').hidden=!ai;
  if(!extra&&!analysis&&!ticket&&!score&&h!=='explorar'){$('marcadores').hidden=false}
  $('nbaPanel').hidden=!nba||!(rank||individual);
  $('otherLeague').hidden=nba||!individual;
  const rankPanel=document.querySelector('.rankArea');
  if(rankPanel)rankPanel.hidden=!rank;
  for(const c of $('nbaPanel').children)if(c!==rankPanel)c.hidden=!individual;
  $('historial').hidden=!(ticket&&nba);$('avisos').hidden=!ticket;$('quick').hidden=!ticket;
  for(const a of $('quick').querySelectorAll('a'))a.hidden=SilverRoute.anchor(a)==='#explorar'?ticket:home||(SilverRoute.anchor(a)==='#historial'&&!nba);
  for(const a of pick.children)if(!ticket)a.removeAttribute('aria-current');else a.setAttribute('aria-current',SilverRoute.anchor(a)===SilverRoute.anchor($('navTicket'))?'page':'false');
  for(const a of document.querySelectorAll('[data-league]')){if(score&&a.dataset.league===l)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');a.href='#'+a.dataset.league}
  leagues.hidden=ticket;
  for(const a of leagues.querySelectorAll('.extra-nav')){if(SilverRoute.anchor(a)==='#'+h)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
  const dockLinks=[...nav.children];dockLinks[2].href=$('navTicket').href;dockLinks[3].href=$('navAnalyze').href;
  navAi.href=$('analysisAiLink').href;

  for(const a of document.querySelectorAll('.sports-nav a,.dock a,#analysisNav a')){
   if(a.id==='navPortfolio'){a.removeAttribute('aria-current');continue;}
   const target=SilverRoute.anchor(a);
   let isCurrent;
   if(a.classList.contains('nav-silver-ai')||a.id==='analysisAiLink')isCurrent=ai;
   else if(a.id==='navAnalyze')isCurrent=analysis&&!ai;
   else if(target==='#inicio')isCurrent=home;
   else if(target==='#marcadores')isCurrent=score&&!home;
   else if(target.endsWith('-boleto'))isCurrent=ticket;
   else if(a.id==='forecastLink')isCurrent=forecast;
   else if(a.id==='rankLink')isCurrent=rank;
   else if(a.id==='individualLink')isCurrent=individual;
   else isCurrent=analysis;
   if(isCurrent)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
  document.title='Silver Sport · '+(home?'Inicio':ticket?'Mi boleto · '+l.toUpperCase():ai?'Silver IA':forecast?'Pronóstico NBA':analysis?'Análisis · '+l.toUpperCase():extra?(media?'Multimedia':h==='lidom'?'LIDOM':'Noticias'):l.toUpperCase());
  // Match the pre-rendered search metadata when changing sections client-side.
  const seoNode=$('ss-route-seo');
  if(seoNode){
   try{
    const entries=JSON.parse(seoNode.textContent),entry=entries[h],fallback=entries.inicio;
    const title=entry?.[0]||document.title,description=entry?.[1]||fallback[1];
    document.title=title;
    for(const [selector,value] of [['meta[name="description"]',description],['meta[property="og:title"]',title],['meta[property="og:description"]',description]]){
     const meta=document.querySelector(selector);if(meta)meta.content=value;
    }
   }catch{}
  }
  const canon=document.querySelector('link[rel=canonical]');if(canon)canon.href=new URL(h==='inicio'?'':SilverRoute.paths[h]+'/', 'https://silversportrd.com/').href;
  const og=document.querySelector('meta[property="og:url"]');if(og&&canon)og.content=canon.href;
  const heading=$('page-heading');if(heading)heading.textContent=home?'La jornada deportiva':ticket?'Mi boleto · '+l.toUpperCase():h==='analizador'?'Análisis NBA':forecast?'Pronóstico NBA':ai?'Silver IA':rank?'Ranking de jugadores':individual?'Análisis individual':media?'Multimedia deportiva':news?'Noticias deportivas':h==='lidom'?'Pelota invernal dominicana':score?'Marcadores · '+l.toUpperCase():'Explorar deportes';
  if(['avisos','historial'].includes(h))$(h).open=true;
  document.dispatchEvent(new Event('silver-view'));
  requestAnimationFrame(()=>{if(['avisos','historial','edit','explorar','analysis'].includes(h))$(h)?.scrollIntoView({block:'start'});else window.scrollTo({top:0,behavior:'instant'})});
 }
 document.addEventListener('click',e=>{const title=e.target.closest('.matchTitle h3,.ticketgame .matchClock');if(title)title.closest('.ticketgame')?.querySelector('.matchTitle a,.matchTitle button')?.click()});
 window.addEventListener('silver-route',view);view();
})();
