(()=>{
 const $=id=>document.getElementById(id),main=$('inicio'),nav=document.querySelector('.dock'),hero=document.querySelector('.sports-hero');
 nav.firstChild.href='#inicio';nav.firstChild.textContent='Inicio';
 const pick=document.createElement('nav');pick.className='pickLeague';pick.innerHTML='<a href="#mi-boleto">NBA</a><a href="#mlb-boleto">MLB</a><a href="#nhl-boleto">NHL</a>';main.prepend(pick);
 const rest=document.createElement('div');$('marcadores').after(rest);
 for(const [id,path] of [['mlb','baseball/mlb'],['nhl','hockey/nhl']]){
 const section=document.createElement('section');rest.append(section);section.className='panel homeScores';section.innerHTML='<div class="split"><h2>Marcadores '+id.toUpperCase()+'</h2><a href="#'+id+'">Ver liga</a></div><div class="homeGrid">Consultando partidos…</div>';
 const grid=section.lastChild;
 async function refresh(){if(rest.hidden||document.hidden)return;
 try{const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santo_Domingo'}).format(new Date());const r=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+path+'/scoreboard?dates='+today.replaceAll('-',''),{cache:'no-store',signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error();const d=await r.json();grid.replaceChildren();
 for(const e of d.events||[]){if(e.date&&new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santo_Domingo'}).format(new Date(e.date))!==today)continue;const c=e.competitions?.[0];if(!c)continue;const b=document.createElement('button');b.onclick=()=>window.ficha(id,e.id,e);const st=c.status?.type||e.status?.type||{};const small=document.createElement('small');small.textContent=st.completed?'Final':st.state==='pre'?new Date(e.date).toLocaleTimeString('es-DO',{hour:'2-digit',minute:'2-digit',timeZone:'America/Santo_Domingo'})+' RD':st.shortDetail||'En juego';b.append(small);
 for(const t of [...c.competitors].sort((a,b)=>Number(a.homeAway==='home')-Number(b.homeAway==='home'))){const line=document.createElement('div');line.className='split';line.textContent=t.team?.shortDisplayName||t.team?.abbreviation;const val=document.createElement('strong');val.textContent=st.state==='pre'?'–':t.score?.displayValue??t.score??'–';line.append(val);b.append(line)}const market=window.SilverScoreLine?.(e,id);if(market){const sub=makeMarket(market);b.append(sub)}grid.append(b)}
 if(!grid.childNodes.length)grid.textContent='Sin partidos programados hoy.'
 }catch{grid.textContent='Cartelera no disponible. Entra a la liga para consultar otra fecha.'}}
 refresh();setInterval(refresh,60000);
 }
 function makeMarket(text){const node=document.createElement('small');node.className='desk-market';node.textContent=text;return node;}
 function view(){
 const h=location.hash.slice(1)||'inicio',l=/^(mlb|nhl)/.test(h)?h.split('-')[0]:h==='marcadores'?$ ('navTicket').hash.match(/mlb|nhl/)?.[0]||'nba':'nba',nba=l==='nba';
 const ticket=h.endsWith('-boleto')||['historial','avisos'].includes(h),home=!ticket&&!/^(nba|mlb|nhl|marcadores|analizador|explorar|edit)/.test(h);
 $('primaryTicket').hidden=!ticket&&!home;pick.hidden=!ticket;
 $('marcadores').hidden=ticket;rest.hidden=!home;
 $('explorar').hidden=ticket||!nba;hero.hidden=ticket;
 $('nbaPanel').hidden=ticket||!nba;$('otherLeague').hidden=ticket||nba;
 $('historial').hidden=!(home||ticket&&nba);$('avisos').hidden=!(home||ticket);$('quick').hidden=!(home||ticket);
 for(const a of $('quick').querySelectorAll('a'))a.hidden=a.hash==='#explorar'?ticket:a.hash==='#historial'&&!nba;
 for(const a of pick.children)a.setAttribute('aria-current',a.hash===$('navTicket').hash?'page':'false');
 for(const a of document.querySelectorAll('[data-league]'))a.setAttribute('aria-current',!ticket&&!home&&a.dataset.league===l?'page':'false');
 document.querySelector('.league-rail').hidden=ticket;document.querySelector('.league-layout').classList.toggle('onlyTicket',ticket);
 document.title='Silver Sport · '+(home?'Inicio':ticket?'Mi boleto · '+l.toUpperCase():l.toUpperCase());
 if(['avisos','historial'].includes(h))$(h).open=true;
 requestAnimationFrame(()=>{if(['inicio','nba','mlb','nhl'].includes(h)||h.endsWith('-boleto'))window.scrollTo({top:0,behavior:'instant'});else $(h)?.scrollIntoView()})
 }
 document.addEventListener('click',e=>{const title=e.target.closest('.matchTitle h3,.ticketgame .matchClock');if(title)title.closest('.ticketgame')?.querySelector('.matchTitle a,.matchTitle button')?.click()});
 window.addEventListener('hashchange',view);view();
})();
