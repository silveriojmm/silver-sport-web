(()=>{
 if(!location.hash)history.replaceState(history.state,'','#inicio');
 const $=id=>document.getElementById(id),main=$('inicio'),nav=document.querySelector('.dock'),hero=document.querySelector('.sports-hero');
 const icon=id=>'<svg class="ico" aria-hidden="true"><use href="#ic-'+id+'"/></svg>';
 nav.setAttribute('aria-label','Navegación móvil');
 nav.innerHTML='<a href="#inicio">'+icon('house')+'Inicio</a><a class="special" href="#mi-boleto">'+icon('ticket')+'MI BOLETO</a><a href="#analizador">'+icon('chart')+'Análisis</a><a href="#marcadores">'+icon('board')+'Resultados</a>';
 const [homeLink,ticketLink,analysisLink,scoreLink]=nav.children;nav.replaceChildren(homeLink,scoreLink,ticketLink,analysisLink);
 const pick=document.createElement('nav');pick.setAttribute('aria-label','Liga de mi boleto');pick.className='pickLeague';pick.innerHTML='<a href="#mi-boleto">NBA</a><a href="#mlb-boleto">MLB</a><a href="#nhl-boleto">NHL</a>';main.prepend(pick);
 const leagues=document.querySelector('.league-rail');
 const follow=document.querySelector('#mi-boleto>.hint');
 $('ticketHeading').innerHTML='<a href="#mi-boleto">Mi boleto</a>';
 $('ticketHeading').parentNode.append(follow);
 const clock=new Intl.DateTimeFormat('es-DO',{timeZone:'America/Santo_Domingo',hour:'numeric',minute:'2-digit',hour12:true});
 function tick(){if(!document.hidden)$('rdClock').lastElementChild.textContent=clock.format(Date.now())+' · RD'}
 tick();setInterval(tick,30000);document.addEventListener('visibilitychange',tick);
 const navAi=document.querySelector('.nav-silver-ai');
 const homeForecast=$('home-forecast'),homeFavorites=$('home-forecast-favorites');
 function showHomeFavorites(){
  if(homeFavorites.hasChildNodes())return;
  const headings=[...$('pronostico').querySelectorAll('article.forecast-market > h3')];
  const heading=headings.find(node=>/favorit[oa]s generales|^mis favoritos$/i.test(node.textContent.trim()));
  if(!heading){homeFavorites.textContent='No hay favoritos publicados para este pronóstico.';return;}
  const copy=heading.parentElement.cloneNode(true);
  copy.querySelector('h3')?.remove();
  copy.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
  const reportDate=$('pronostico').querySelector('.sf17-head time')?.cloneNode(true);
  if(reportDate){reportDate.removeAttribute('id');reportDate.className='notice';homeFavorites.append(reportDate);}
  homeFavorites.append(copy);
 }

 function view(){
  const h=location.hash.slice(1)||'inicio',l=$('navTicket').hash.match(/mlb|nhl/)?.[0]||'nba',nba=l==='nba';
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
  const forecast=['pronostico','analizador'].includes(h);
  const ai=h==='analizador-chat'||h.endsWith('-analisis');
  const rank=h==='ranking',individual=['filterPanel','edit','analysis','filters','individual'].includes(h)||h.endsWith('-individual');
  const analysis=forecast||ai||rank||individual;
  $('pronostico').hidden=!forecast;
  document.body.dataset.page=home?'home':ticket?'ticket':analysis?'analysis':extra?'extra':'scores';
  $('primaryTicket').hidden=!ticket&&!home;pick.hidden=!ticket;
  $('marcadores').hidden=!score;
  $('explorar').hidden=!nba||!(score||h==='explorar');
  hero.hidden=!(score||home);$('analysisNav').hidden=!analysis;
  $('individualLink').href=nba?'#filterPanel':'#'+l+'-individual';
  $('individualLink').textContent=nba?'Análisis individual':'Estadísticas '+l.toUpperCase();
  $('rankLink').hidden=!nba;
  $('analysisAiLink').href=nba?'#analizador-chat':'#'+l+'-analisis';
  $('analizador-chat').hidden=!ai;
  if(!extra&&!analysis&&!ticket&&!score&&h!=='explorar'){$('marcadores').hidden=false;$('primaryTicket').hidden=false}
  $('nbaPanel').hidden=!nba||!(rank||individual);
  $('otherLeague').hidden=nba||!individual;
  const rankPanel=document.querySelector('.rankArea');
  if(rankPanel)rankPanel.hidden=!rank;
  for(const c of $('nbaPanel').children)if(c!==rankPanel)c.hidden=!individual;
  $('historial').hidden=!(ticket&&nba);$('avisos').hidden=!(home||ticket);$('quick').hidden=!(home||ticket);
  for(const a of $('quick').querySelectorAll('a'))a.hidden=a.hash==='#explorar'?ticket:a.hash==='#historial'&&!nba;
  for(const a of pick.children)a.setAttribute('aria-current',a.hash===$('navTicket').hash?'page':'false');
  for(const a of document.querySelectorAll('[data-league]')){a.setAttribute('aria-current',a.dataset.league===l?'page':'false');a.href='#'+a.dataset.league}
  leagues.hidden=ticket;
  for(const a of leagues.querySelectorAll('.extra-nav')){if(a.hash==='#'+h)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
  const dockLinks=[...nav.children];dockLinks[2].href=$('navTicket').href;dockLinks[3].href=$('navAnalyze').href;
  navAi.href=$('analysisAiLink').href;
  document.querySelector('.toChat').href=navAi.href;
  for(const a of document.querySelectorAll('.sports-nav a,.dock a,#analysisNav a')){
   if(a.id==='navPortfolio'){a.removeAttribute('aria-current');continue;}
   const isCurrent=a.classList.contains('nav-silver-ai')?false:a.hash==='#inicio'?home:a.hash==='#marcadores'?score&&!home:a.hash.endsWith('-boleto')?ticket:a.id==='forecastLink'?forecast:a.id==='rankLink'?rank:a.id==='individualLink'?individual:a.closest('#analysisNav')?ai:analysis;
   if(isCurrent)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
  document.title='Silver Sport · '+(home?'Inicio':ticket?'Mi boleto · '+l.toUpperCase():forecast?'Pronóstico NBA':analysis?'Análisis · '+l.toUpperCase():extra?(media?'Multimedia':h==='lidom'?'LIDOM':'Noticias'):l.toUpperCase());
  if(['avisos','historial'].includes(h))$(h).open=true;
  document.dispatchEvent(new Event('silver-view'));
  requestAnimationFrame(()=>{if(['avisos','historial','edit','explorar','analysis'].includes(h))$(h)?.scrollIntoView({block:'start'});else window.scrollTo({top:0,behavior:'instant'})});
 }
 document.addEventListener('click',e=>{const title=e.target.closest('.matchTitle h3,.ticketgame .matchClock');if(title)title.closest('.ticketgame')?.querySelector('.matchTitle a,.matchTitle button')?.click()});
 window.addEventListener('hashchange',view);view();
})();
