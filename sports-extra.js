'use strict';
(()=>{
 const by=id=>document.getElementById(id), day=by('lidom-day'), games=by('lidom-games'), league=by('news-league'), kind=by('news-kind');
 const language=by('news-language');
 let edition='es';
 try{if(localStorage.getItem('silver-news-language')==='en')edition='en'}catch{}
 language.value=edition;
 const cacheKey=(l,e=edition)=>l==='lidom'?l:l+'-'+e;
 const zone='America/Santo_Domingo';
 const dayFmt=new Intl.DateTimeFormat('sv-SE',{timeZone:zone});
 const hourFmt=new Intl.DateTimeFormat('es-DO',{timeZone:zone,hour:'numeric',minute:'2-digit'});
 const newsFmt=new Intl.DateTimeFormat('es-DO',{timeZone:zone,day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
 const trails={nba:'basketball/nba',mlb:'baseball/mlb',nhl:'hockey/nhl'};
 const active=id=>SilverRoute.hash==='#'+id;
 const home=()=>!SilverRoute.hash||active('inicio');
 const today=()=>dayFmt.format(new Date());
 const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00Z'));
 const element=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
 const makeLink=(text,href)=>{const a=element('a',text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a};
 async function boundedBody(response, format=/^text\/html(?:;|$)/i, max=2*1024*1024){
  const type=response.headers.get('content-type')||'', size=Number(response.headers.get('content-length'));
  if(!format.test(type)||size>max||!response.body)throw Error('Formato de noticias no admitido');
  const reader=response.body.getReader(), decoder=new TextDecoder();
  let total=0, result='';
  try{
   while(true){
    const {done,value}=await reader.read();
    if(done)return result+decoder.decode();
    total+=value.byteLength;
    if(total>max){await reader.cancel();throw Error('Respuesta de noticias demasiado grande');}
    result+=decoder.decode(value,{stream:true});
   }
  }finally{reader.releaseLock();}
 }
 const season=d=>+d.slice(0,4)-(Number(d.slice(5,7))<8?1:0);
 const json=async url=>{
  const r=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(8500)});
  if(!r.ok)throw Error('HTTP '+r.status);return r.json()
 };
 function shift(d,n){const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)}
 const lidomRail=element('div','','lidom-date-rail');lidomRail.setAttribute('role','group');lidomRail.setAttribute('aria-label','Días de la jornada LIDOM');lidomRail.hidden=true;
 const lidomDateForm=by('lidom-date');lidomDateForm.prepend(lidomRail);
 const lidomFav=element('button','★ Mis favoritos','lidom-fav-link');lidomFav.type='button';lidomFav.hidden=true;lidomFav.onclick=()=>window.SilverLeagueFavorites?.open('lidom');lidomDateForm.after(lidomFav);
 const lidomWeek=new Intl.DateTimeFormat('es-DO',{timeZone:zone,weekday:'short'}),lidomMonth=new Intl.DateTimeFormat('es-DO',{timeZone:zone,day:'numeric',month:'short'});let railStamp='';
 function syncLidomRail(){
  const show=active('lidom'),stamp=day.value+'|'+today();lidomRail.hidden=!show;lidomFav.hidden=!show;lidomDateForm.classList.toggle('lidom-rail-active',show);games.classList.toggle('lidom-results-list',show);
  if(!show||railStamp===stamp||!validDate(day.value))return;railStamp=stamp;lidomRail.replaceChildren();
  for(let offset=-3;offset<=3;offset++){const d=shift(day.value,offset),dt=new Date(d+'T12:00:00Z'),b=element('button');b.type='button';b.setAttribute('aria-pressed',String(d===day.value));b.setAttribute('aria-label',d);b.append(element('strong',d===today()?'Hoy':lidomWeek.format(dt).replace('.','')),element('small',lidomMonth.format(dt)));b.onclick=()=>{day.value=d;selectLidomDate()};lidomRail.append(b);}
  requestAnimationFrame(()=>{const b=lidomRail.querySelector('[aria-pressed="true"]');if(b)lidomRail.scrollLeft=Math.max(0,b.offsetLeft-lidomRail.offsetLeft-lidomRail.clientWidth/2+b.offsetWidth/2);});
 }
 let lidomSeq=0,lastDay=null,live=false,newsSeq=0;
 const positionCache=new Map(),newsCache=new Map(),newsFlight=new Map();
 const lidomTeams={667:'Águilas Cibaeñas',668:'Toros del Este',669:'Estrellas Orientales',670:'Gigantes del Cibao',671:'Leones del Escogido',672:'Tigres del Licey'};
 function clubBadge(team,fallback='Equipo'){
  const group=element('span','','extra-club'),id=String(team?.id??'');
  if(Object.hasOwn(lidomTeams,id)){
   const logo=element('img');
   logo.src='equipo-lidom-'+id+'.svg';logo.alt='';logo.width=30;logo.height=30;logo.decoding='async';
   logo.addEventListener('error',()=>logo.remove(),{once:true});
   group.append(logo);
  }
  group.append(element('span',Object.hasOwn(lidomTeams,id)?lidomTeams[id]:(team?.name||fallback)));
  return group;
 }
 const lidBrief={667:'ÁG',668:'TOR',669:'EST',670:'GIG',671:'ESC',672:'LIC'};
 const safeInt=value=>Number.isInteger(value)&&value>=0?String(value):'—';
 function lidomGameDetails(g,expanded){
  const state=g.status?.abstractGameState,ls=g.linescore;
  const cols=Array.isArray(ls?.innings)?ls.innings.filter(x=>Number.isInteger(x?.num)&&x.num>0&&x.num<=40):[];
  const sides=['away','home'];
  const hasLines=['Final','Live'].includes(state)&&
   (cols.length>0||sides.some(side=>['hits','errors'].some(key=>Number.isInteger(ls?.teams?.[side]?.[key]))));
  const pitchers=[];
  for(const side of sides){
   const t=g.teams?.[side],name=t?.probablePitcher?.fullName;
   if(typeof name==='string'&&name.trim()&&!['Final','Live'].includes(state)){
    pitchers.push([(lidomTeams[t.team?.id]||t.team?.name||'Equipo')+' · Abridor probable',name.trim()]);
   }
  }
  if(state==='Final')for(const [key,label] of [['winner','Ganador'],['loser','Perdedor'],['save','Salvamento']]){
   const name=g.decisions?.[key]?.fullName;
   if(typeof name==='string'&&name.trim())pitchers.push([label,name.trim()]);
  }
  const info=element('details','','lidom-game-details');
  if(expanded)info.open=true;
  info.append(element('summary','Ficha del partido'));
  if(hasLines){
   const scroller=element('div','','lidom-box-scroll');
   scroller.setAttribute('role','region');scroller.setAttribute('aria-label','Marcador por entrada, carreras, hits y errores');
   scroller.tabIndex=0;
   const table=element('table','','lidom-box-table');
   table.append(element('caption',cols.length?'Anotación por entrada':'Totales del partido'));
   const header=element('tr');
   for(const [title,short] of [['Equipo','Equipo'],...cols.map(i=>['Entrada '+i.num,String(i.num)]),['Carreras','C'],['Hits','H'],['Errores','E']]){
    const th=element('th',short);th.scope='col';th.setAttribute('aria-label',title);header.append(th);
   }
   const thead=element('thead');thead.append(header);table.append(thead);
   const tbody=element('tbody');
   for(const side of sides){
    const team=g.teams?.[side]?.team,id=team?.id,trow=element('tr'),totals=ls?.teams?.[side];
    const th=element('th',lidBrief[id]||team?.name||'Equipo');
    th.scope='row';th.setAttribute('aria-label',lidomTeams[id]||team?.name||'Equipo');trow.append(th);
    for(const inning of cols)trow.append(element('td',safeInt(inning[side]?.runs)));
    for(const [key,value] of [['runs',totals?.runs??g.teams?.[side]?.score],['hits',totals?.hits],['errors',totals?.errors]])
     trow.append(element('td',safeInt(value),'lidom-box-total'+(key==='runs'?' lidom-box-runs':'')));
    tbody.append(trow);
   }
   table.append(tbody);scroller.append(table);info.append(scroller);
   info.append(element('p','C: carreras · H: hits · E: errores · —: sin dato','lidom-box-note'));
  }else info.append(element('p',state==='Final'?'El desglose estadístico aún no está disponible.':'Las entradas se mostrarán cuando haya datos del juego.','lidom-box-note'));
  if(state==='Live'&&Number.isInteger(ls?.outs)&&ls.outs>=0&&ls.outs<=3)
   info.append(element('p','Outs: '+ls.outs,'lidom-box-note'));
  if(pitchers.length){
   const dl=element('dl','','lidom-box-pitchers');
   for(const [label,name] of pitchers)dl.append(element('dt',label),element('dd',name));
   info.append(dl);
  }
  return info;
 }
 const lidomHighlightCache=new Map();
 function cardHighlights(g,main){
  if(g.status?.abstractGameState!=='Final'||!Number.isInteger(g.gamePk))return;
  const key=g.gamePk;let task=lidomHighlightCache.get(key);if(!task){task=json('https://statsapi.mlb.com/api/v1/game/'+key+'/boxscore').catch(()=>{lidomHighlightCache.delete(key);return null;});lidomHighlightCache.set(key,task);if(lidomHighlightCache.size>50)lidomHighlightCache.delete(lidomHighlightCache.keys().next().value);}
  task.then(data=>{if(!data||!main.isConnected||main.querySelector('.lidom-card-highlights'))return;
   const holder=element('span','','lidom-card-highlights');const count=v=>Number.isInteger(v)&&v>=0;
   for(const side of ['away','home']){const team=data.teams?.[side];if(team?.team?.id!==g.teams?.[side]?.team?.id)continue;
    const bats=Object.values(team.players??{}).filter(p=>p.person?.fullName&&p.stats?.batting?.plateAppearances>0&&['hits','homeRuns','rbi','runs','totalBases'].every(k=>count(p.stats.batting[k]))&&(p.stats.batting.totalBases+p.stats.batting.rbi+p.stats.batting.runs)>0).sort((a,b)=>{const x=a.stats.batting,y=b.stats.batting;return (y.totalBases+y.rbi+y.runs)-(x.totalBases+x.rbi+x.runs)||y.hits-x.hits||a.person.id-b.person.id;});
    const p=bats[0];if(!p)continue;const v=p.stats.batting,row=element('span','','lidom-card-highlight-row');row.append(window.SilverAthleteProfile?.button('lidom',{id:p.person.id,name:p.person.fullName,club:team.team.id,clubName:lidomTeams[team.team.id]})||element('strong',p.person.fullName),element('small',v.hits+' H · '+v.homeRuns+' HR · '+v.rbi+' CI'));holder.append(row);
   }if(holder.children.length)main.insertBefore(holder,main.querySelector('.lidom-game-open-label'));
  });
 }
 function gameCard(g,expanded=false){
  const box=element('article','','extra-card'),state=g.status?.abstractGameState,detail=g.status?.detailedState??'',date=new Date(g.gameDate);
  const cancelled=/postpon|cancel|suspend|delay/i.test(detail);
  if(Number.isInteger(g.gamePk))box.dataset.lidomGame=String(g.gamePk);
  const inning=g.linescore?.currentInning,half=g.linescore?.inningHalf;
  const labels={top:'Alta',bottom:'Baja',middle:'Mitad',end:'Fin'};
  const stamp=cancelled?(/postpon/i.test(detail)?'Pospuesto':/cancel/i.test(detail)?'Cancelado':/suspend/i.test(detail)?'Suspendido':'Demorado'):state==='Final'?'Final':state==='Live'?(inning?'En vivo · '+(labels[String(half).toLowerCase()]||'Entrada')+' '+inning:'En vivo'):Number.isFinite(+date)?hourFmt.format(date)+' · RD':'Horario pendiente';
  const main=element('div','','lidom-game-open');
  const names=['away','home'].map(side=>{const t=g.teams?.[side]?.team;return lidomTeams[t?.id]||t?.name||'Equipo';});
  const action=element('button','Ver ficha completa ›','lidom-game-open-label sap-open-game');action.type='button';action.setAttribute('aria-haspopup','dialog');action.setAttribute('aria-label','Abrir ficha completa: '+names.join(' vs. '));
  main.onclick=()=>window.SilverBaseballGame?.open('lidom',g,day.value,action);
  main.append(element('span',stamp,'extra-meta'));
  for(const side of ['away','home']){
   const t=g.teams?.[side],row=element('span','','extra-team');
   const badge=clubBadge(t?.team,'Equipo pendiente');const z=t?.team;if(z?.id&&window.SilverAthleteProfile)badge.lastElementChild?.replaceWith(window.SilverAthleteProfile.teamButton('lidom',{id:z.id,name:lidomTeams[z.id]||z.name},lidomTeams[z.id]||z.name));row.append(badge,element('strong',!cancelled&&['Final','Live'].includes(state)&&Number.isFinite(t?.score)?String(t.score):'–'));main.append(row);
  }
  if(g.venue?.name)main.append(element('span',g.venue.name,'extra-meta'));
  main.append(action);
  box.append(main);
  if(!cancelled&&state==='Final'&&active('lidom'))cardHighlights(g,main);
  if(!cancelled)box.append(lidomGameDetails(g,expanded));
  if(!cancelled&&state==='Final'){
   const recap=window.SilverGameRecap?.('lidom',g.officialDate||g.gameDate,g.teams?.home?.team?.id,g.teams?.away?.team?.id);
   if(recap)box.append(recap);
  }
  return box
 }
 const posTime=new Intl.DateTimeFormat('es-DO',{timeZone:zone,day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
 let posFlight=null,posAttempt=0,posDate='';
 const posDelay=60000;
 function positionDate(){return today()}
 async function standings(force=false){
  if(!active('lidom')||document.hidden||posFlight)return;
  const date=positionDate(),year=season(date),table=by('lidom-standings'),status=by('lidom-table-status'),body=table.tBodies[0],button=by('lidom-position-refresh');
  if(!force&&posDate===date&&Date.now()-posAttempt<posDelay)return;
  posDate=date;posAttempt=Date.now();button.disabled=true;
  if(table.hidden)status.textContent='Cargando posiciones…';
  posFlight=(async()=>{
   try{
    const url='https://statsapi.mlb.com/api/v1/standings?leagueId=131&standingsTypes=regularSeason&season='+year+'&date='+date;
    const res=await fetch(url,{credentials:'omit',cache:'no-cache',signal:AbortSignal.timeout(8500)});
    if(!res.ok)throw Error('Sin datos');
    const data=await res.json(),keys=new Set();
    const teams=(data.records||[]).flatMap(x=>x.teamRecords||[]).filter(t=>{
     const id=String(t?.team?.id);if(!Object.hasOwn(lidomTeams,id)||keys.has(id)||!Number.isInteger(t.wins)||!Number.isInteger(t.losses))return false;
     keys.add(id);return true;
    }).sort((a,b)=>Number(a.leagueRank)-Number(b.leagueRank));
    if(teams.length!==Object.keys(lidomTeams).length||!teams.every(t=>/^\d+$/.test(String(t.leagueRank))))throw Error('Tabla incompleta');
    const previous=positionCache.get(year),known=teams.reduce((n,t)=>Math.max(n,Date.parse(t.lastUpdated)||0),0);
    const totals=teams.reduce((n,t)=>n+t.wins+t.losses,0);
    if(previous&&(totals<previous.totals||(known&&previous.known&&known<previous.known)))throw Error('La fuente devolvió una tabla anterior');
    positionCache.set(year,{known,totals});
    body.replaceChildren(...teams.map(t=>{
     const row=element('tr'),name=element('th'),streak=t.streak;
     name.scope='row';const badge=clubBadge(t.team);const open=window.SilverAthleteProfile?.teamButton('lidom',{id:t.team.id,name:lidomTeams[t.team.id]},lidomTeams[t.team.id]);if(open)badge.lastElementChild?.replaceWith(open);name.append(badge);
     const behind=t.leagueGamesBack;
     const gap=behind==='-'?'–':behind==null?'–':String(behind).replace(/\.0$/,'').replace('.',',');
     const run=streak?.streakNumber&&['wins','losses'].includes(streak.streakType)?(streak.streakType==='wins'?'G':'P')+streak.streakNumber:'–';
     row.append(name,...[t.wins+t.losses,t.wins,t.losses,t.winningPercentage??'–',gap,run].map(v=>element('td',String(v))));
     return row;
    }));
    table.hidden=false;
    status.textContent=known?'Corte de la fuente: '+posTime.format(known)+' RD · Se actualiza automáticamente.':'Se actualiza automáticamente al abrir esta sección.';
   }catch{
    status.textContent=table.hidden?'No se pudo consultar la tabla. Puedes actualizar aquí.':'No se pudo comprobar un corte nuevo. Se conserva la última tabla cargada.';
   }finally{button.disabled=false;}
  })();
  try{await posFlight;}finally{posFlight=null;}
 }
 by('lidom-position-refresh').addEventListener('click',()=>standings(true));
 setInterval(()=>standings(),60000);
 document.addEventListener('visibilitychange',()=>standings());
 async function loadLidom(poll=false){
  const d=day.value;syncLidomRail();if(!validDate(d))return;
  const seq=++lidomSeq,status=by('lidom-status');
  if(!poll||d!==lastDay){games.replaceChildren();status.textContent='Cargando juegos…';live=false;}
  lastDay=d;if(active('lidom'))standings();
  try{
   const data=await json('https://statsapi.mlb.com/api/v1/schedule?sportId=17&leagueId=131&date='+d+'&hydrate=linescore,probablePitcher,decisions');
   if(seq!==lidomSeq)return;
   if(!Array.isArray(data.dates))throw Error('No schedule');
   const list=data.dates.filter(x=>x.date===d).flatMap(x=>x.games||[]);
   live=list.some(g=>g.status?.abstractGameState==='Live');
   const openRecap=games.querySelector('.score-recap details[open] [data-media-video]');
   const expanded=new Set([...games.querySelectorAll('[data-lidom-game] > .lidom-game-details[open]')].map(x=>x.parentElement.dataset.lidomGame));
   // No desmontes el video en reproducción; las fichas conservan su estado al refrescar.
   if(!poll||!openRecap){games.replaceChildren(...list.map(g=>gameCard(g,expanded.has(String(g.gamePk)))));document.dispatchEvent(new Event('silver-media-ready'));}
   status.textContent=list.length?'':'No hay juegos programados para esta fecha.';
  }catch{if(seq===lidomSeq)status.textContent=games.childElementCount?'No se actualizó. Se muestran los últimos marcadores disponibles.':'No se pudieron cargar los juegos. Cambia la fecha o toca Hoy para reintentar.'}
 }
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const rumor=a=>/\b(sources?|rumou?rs?|reportedly|could trade|trade talks|(?:trade|nba) (buzz|rumors|intel|market)|fuentes|rumores|negociaciones)\b/i.test(norm(a.headline));
 const leagueIllustration=l=>({nba:'liga-nba.png',mlb:'liga-mlb.png',nhl:'liga-nhl.png',lidom:'liga-lidom.png'})[l]||'silver-spotlight-ball.svg';
 function photo(a){
  const images=Array.isArray(a.images)?a.images:[];
  const clips=Array.isArray(a.video)?a.video:[];
  for(const candidate of [...images,...clips.map(v=>({url:v?.thumbnail}))]){
   try{
    const u=new URL(candidate?.url);
    if(u.protocol!=='https:'||u.username||u.password||u.port)continue;
    const photo=u.hostname==='a.espncdn.com'&&u.pathname.startsWith('/photo/');
    const thumbnail=u.hostname==='espnmedia-cdn.akamaized.net'&&u.pathname.startsWith('/espn/media/')&&/\.(?:jpe?g|png|webp)$/i.test(u.pathname);
    if(photo||thumbnail)return {url:u.href,credit:typeof candidate.credit==='string'?candidate.credit.slice(0,140):''};
   }catch{}
  }
  return {url:'',credit:''};
 }
 const brief=(raw,max=22)=>{
  const words=String(raw??'').replace(/<[^>]*>/g,' ').trim().split(/\s+/).filter(Boolean);
  return words.length>max?words.slice(0,max).join(' ')+'…':words.join(' ');
 };
 function articles(data,l,e){
  const seen=new Set(),out=[];
  for(const a of data.articles||[]){
   if(typeof a?.headline!=='string'||!a.headline.trim())continue;
   let url;try{url=new URL(a.links?.web?.href)}catch{continue}
   const host=url.hostname;
   if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.port||!(host==='espn.com'||host.endsWith('.espn.com')))continue;
   if(e==='es'&&host!=='espndeportes.espn.com'||e==='en'&&host==='espndeportes.espn.com')continue;
   if(/^\/(nfl|soccer|futbol|tennis|tenis|mma|ncaaf|ncaab|wnba)\//i.test(url.pathname))continue;
   const isVideo=a.type==='Media'&&url.pathname.startsWith('/video/clip/');
   if(a.type==='Media'&&!isVideo)continue;
   const game=url.searchParams.get('gameId');
   url.protocol='https:';url.search='';url.hash='';
   if(/^\d{6,14}$/.test(game||'')&&/\/(preview|recap)$/.test(url.pathname))url.searchParams.set('gameId',game);
   if(seen.has(url.href))continue;seen.add(url.href);
   const time=Date.parse(a.published??a.lastModified);
   const image=photo(a);
   out.push({title:String(a.headline).slice(0,230),url:url.href,time,rumor:rumor(a),photo:image.url,league:l,summary:brief(a.description),credit:image.credit,premium:a.premium===true,lang:e,video:isVideo});
  }
  return out
 }
 let currentNews=[],currentWarning='',shownNews=10;
 const newsMore=by('news-more'),search=by('news-search');
 function storyCard(x,featured){
  const card=element('article','','extra-card news-story'+(x.league==='lidom'?' news-story-lidom':'')+(featured?' news-story-featured':'')+(!x.photo?' news-story-no-photo':''));
  {
   const media=element('figure','','news-story-photo'),img=element('img'),fallback=leagueIllustration(x.league);
   const artwork=!x.photo||x.photo===fallback;
   img.alt='';img.loading=featured?'eager':'lazy';img.decoding='async';img.referrerPolicy='no-referrer';
   if(artwork)img.classList.add('news-image-fallback');
   img.addEventListener('error',()=>{
    if(img.classList.contains('news-image-fallback')){media.remove();card.classList.add('news-story-no-photo');return}
    media.querySelector('figcaption')?.remove();img.classList.add('news-image-fallback');
    img.addEventListener('error',()=>{media.remove();card.classList.add('news-story-no-photo')},{once:true});img.src=fallback;
   },{once:true});
   media.append(img);img.src=x.photo||fallback;
   if(x.credit&&!artwork)media.append(element('figcaption',x.credit));
   card.classList.remove('news-story-no-photo');card.append(media);
  }
  const copy=element('div','','news-story-copy'),tags=element('div','','news-story-tags');
  tags.append(element('span',x.league.toUpperCase(),'news-league-tag'),element('span',x.video?'Video':x.rumor?'Rumor o reporte':'Noticia',x.rumor?'extra-rumor':''));
  if(x.sample)tags.append(element('span','Archivo LIDOM'));
  if(x.lang!==edition)tags.append(element('span',x.lang==='en'?'En inglés':'En español'));
  const h=element('h3'),link=makeLink(x.title,x.url);link.lang=x.lang;h.append(link);copy.append(tags,h);
  if(x.summary&&norm(x.summary)!==norm(x.title)){const p=element('p',x.summary,'news-story-summary');p.lang=x.lang;copy.append(p)}
  copy.append(element('p',Number.isFinite(x.time)?newsFmt.format(x.time)+' RD':'','extra-meta'));
  if(x.premium)copy.append(element('p','Puede requerir suscripción en la fuente','extra-meta'));
  card.append(copy);return card
 }
 function renderNews(entries=currentNews,warning=currentWarning){
  currentNews=entries;currentWarning=warning;
  const status=by('news-status'),container=by('news-items'),show=kind.value,term=norm(search.value).trim().split(/\s+/).filter(Boolean);
  const unique=[...new Map([...entries].reverse().map(x=>[x.url,x])).values()];
  const items=unique.sort((a,b)=>(b.time||0)-(a.time||0)).filter(x=>(show==='all'||(show==='rumor')===x.rumor)&&term.every(w=>norm(x.title+' '+x.summary).includes(w)));
  if(items.length<=shownNews&&document.activeElement===newsMore)search.focus();
  container.replaceChildren(...items.slice(0,shownNews).map((x,i)=>storyCard(x,i===0)));
  newsMore.hidden=items.length<=shownNews;
  const info=items.length?'Mostrando '+Math.min(shownNews,items.length)+' de '+items.length+' titulares.':term.length?'No hay titulares que coincidan con tu búsqueda.':show==='rumor'?'No hay rumores identificados en los titulares disponibles.':'No hay titulares disponibles en este filtro.';
  status.textContent=warning?warning+(items.length?' '+info:''):info;
 }
 function fetchNews(l,e=edition){
  const key=cacheKey(l,e);if(newsFlight.has(key))return newsFlight.get(key);
  const task=json('https://site.api.espn.com/apis/site/v2/sports/'+trails[l]+'/news?limit=50&region=us&lang='+e).then(data=>{
   if(!Array.isArray(data.articles))throw Error('No articles');
   const entries=articles(data,l,e);
   if(!entries.length)throw Error('Sin titulares en el idioma seleccionado');
   newsCache.set(key,{entries,at:Date.now()});return entries;
  }).finally(()=>newsFlight.delete(key));
  newsFlight.set(key,task);return task
 }
 let coverSeq=0,coverStory='',coverDate='';
 const coverLeague=()=>{const key=SilverRoute.hash.slice(1);return ['nba','mlb','nhl','lidom'].includes(key)?key:(!key||key==='inicio'?'nba':'');};
 const lidArticle='https://lidom.com/estrellas-orientales/estrellas-vencen-4-1-a-aguilas-y-reducen-a-tres-su-numero-magico-para-ganar-la-serie-regular-103699.html';
 const lidImage='https://lidom.com/media/uploads/2026/12/Oscar-de-la-Cruz_-vs-Aguilas.-vencieron-4-1_2026-12-15-at-9.50.44-PM_Cedida-por-Aguilas-Cibaenas-OG.jpg';
 const lidSeed={title:'Estrellas vencen 4-1 a las Águilas y se acercan al primer lugar',url:lidArticle,time:Date.parse('2026-12-15T22:47:32-03:00'),photo:lidImage,league:'lidom',rumor:false,credit:'Cedida por Águilas Cibaeñas · LIDOM',lang:'es',sample:true};
 function lidUrl(value,media=false){
  try{const u=new URL(value,'https://lidom.com/');if(u.protocol!=='https:'||!['lidom.com','www.lidom.com'].includes(u.hostname)||u.username||u.password||u.port)return '';
   if(media?!u.pathname.startsWith('/media/uploads/'):!/^\/[a-z0-9-]+\/[a-z0-9-]+-\d+\.html$/i.test(u.pathname))return '';
   u.search='';u.hash='';return u.href;
  }catch{return ''}
 }
 const lidomRss='https://www.diariolibre.com/rss/deportes.xml';
 function diarioUrl(raw,media=false){
  try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.port)return '';
   if(media?(u.hostname!=='resources.diariolibre.com'||!u.pathname.startsWith('/images/')):(u.hostname!=='www.diariolibre.com'||!u.pathname.startsWith('/deportes/beisbol/')))return '';
   u.hash='';u.search='';return u.href;
  }catch{return ''}
 }
 function lidomRssEntries(xml){
  const feed=new DOMParser().parseFromString(xml,'application/xml');
  if(feed.querySelector('parsererror'))throw Error('RSS inválido');
  const used=new Set(),found=[];
  const teamTags=new Set(['tigres del licey','aguilas cibaenas','leones del escogido','gigantes del cibao','toros del este','estrellas orientales']);
  for(const item of feed.querySelectorAll('channel > item')){
   const field=k=>item.querySelector(k)?.textContent?.trim()||'';
   const title=field('title'),url=diarioUrl(field('link')),time=Date.parse(field('pubDate'));
   const tags=[...item.querySelectorAll('category')].map(x=>norm(x.textContent).trim().replace(/\s+/g,' '));
   const local=tags.some(t=>/^(lidom|pelota (?:otono )?invernal|beisbol invernal)$/.test(t)||teamTags.has(t))||/\blidom\b/.test(norm(title));
   if(!local||!title||!url||!Number.isFinite(time)||used.has(url))continue;
   used.add(url);
   const media=[...item.getElementsByTagNameNS('http://search.yahoo.com/mrss/','content')].filter(x=>x.getAttribute('medium')==='image');
   const matched=media.find(x=>diarioUrl(x.getAttribute('url'),true));
   const photo=matched?diarioUrl(matched.getAttribute('url'),true):'';
   found.push({title,url,time,photo,league:'lidom',rumor:false,credit:photo?'Foto publicada por Diario Libre':'',publisher:'Diario Libre',lang:'es'});
   if(found.length>=25)break;
  }
  return found;
 }
 async function lidNews(){
  const l='lidom';if(newsFlight.has(l))return newsFlight.get(l);
  const task=(async()=>{
   try{
    const response=await fetch(lidomRss,{credentials:'omit',signal:AbortSignal.timeout(5000)});
    if(!response.ok)throw Error('RSS no disponible');
    const items=lidomRssEntries(await boundedBody(response,/^(?:text\/xml|application\/(?:rss\+xml|xml))(?:;|$)/i));
    if(items.some(x=>Date.now()-x.time<36*3600000&&x.time<=Date.now()+300000)){
     newsCache.set(l,{entries:items,at:Date.now()});return items;
    }
   }catch{}
   const found=[],used=new Set();
   const sources=['https://lidom.com/seccion/lidom.html','https://lidom.com/ultimas-noticias.html','https://lidom.com/seccion/equipos.html'];
   const pages=await Promise.allSettled(sources.map(async url=>{
    const r=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(5500)});
    if(!r.ok)throw Error('No hay portada');
    return boundedBody(r);
   }));
   for(const result of pages){
    if(result.status!=='fulfilled')continue;
    const page=document.createElement('template');page.innerHTML=result.value;
    for(const a of page.content.querySelectorAll('article a.cover-link[href],article h2 a[href],article h3 a[href],article h4 a[href]')){
     const url=lidUrl(a.getAttribute('href')),article=a.closest('article'),image=article?.querySelector('amp-img,figure img,img[src]'),src=image?.getAttribute('data-src')||image?.getAttribute('src'),pic=src&&lidUrl(src,true);
     const title=(a.getAttribute('title')||article?.querySelector('h2,h3,h4')?.textContent||a.textContent||'').trim().slice(0,190);
     if(!url||!title||used.has(url))continue;used.add(url);
     const sameImage=pic&&!/gemini|generat(?:ed|ion)|chatgpt/i.test(pic)&&norm(image.getAttribute('alt')).trim()===norm(title).trim();
     found.push({title,url,photo:sameImage?pic:'',time:Date.parse(article?.querySelector('time[datetime]')?.getAttribute('datetime')||''),league:l,rumor:false,credit:sameImage?'LIDOM':'',publisher:'LIDOM',lang:'es'});
     if(found.length>=45)break;
    }
    if(found.length>=45)break;
   }
   if(!found.length)found.push(lidSeed);
   found.sort((a,b)=>(b.time||0)-(a.time||0));
   newsCache.set(l,{entries:found,at:Date.now()});return found;
  })().finally(()=>newsFlight.delete(l));newsFlight.set(l,task);return task;
 }
 async function cover(){
  const l=coverLeague(),seq=++coverSeq,box=by('news-cover'),photoBox=by('news-cover-photo'),title=by('news-cover-title'),source=by('news-cover-source');
  const key=cacheKey(l);
  if(key!==box.dataset.coverLeague){box.hidden=true;title.replaceChildren();photoBox.replaceChildren();photoBox.hidden=true;box.dataset.coverLeague=key;coverStory='';}
  if(!l){box.hidden=true;return;}
  const prior=newsCache.get(key);
  let entries=prior?.entries||[];
  if(!prior||Date.now()-prior.at>=180000){
   try{entries=await (l==='lidom'?lidNews():fetchNews(l));}catch{}
  }
  if(seq!==coverSeq||coverLeague()!==l)return;
  const day=today(), now=Date.now();
  const candidates=entries.filter(x=>Number.isFinite(x.time)&&now-x.time<7*86400000&&x.time<=now+300000)
   .sort((a,b)=>Number(dayFmt.format(b.time)===day)-Number(dayFmt.format(a.time)===day)||b.time-a.time);
  const fresh=candidates[0];
  if(!fresh){box.hidden=true;title.replaceChildren();coverStory='';coverDate='';return;}
  if(coverStory===fresh.url&&coverDate===day&&!box.hidden)return;
  function display(index){
   if(seq!==coverSeq||coverLeague()!==l)return;
   const item=candidates[index];if(!item){box.hidden=true;title.replaceChildren();coverStory='';return;}
   const image=element('img');image.alt='';image.decoding='async';image.referrerPolicy='no-referrer';if(item.photo===leagueIllustration(l))image.classList.add('news-image-fallback');
   image.addEventListener('load',()=>{
    if(seq!==coverSeq||coverLeague()!==l)return;
    coverStory=item.url;coverDate=day;photoBox.replaceChildren(image);
    if(item.credit&&!image.classList.contains('news-image-fallback'))photoBox.append(element('span',item.credit,'league-cover-credit'));
    const link=makeLink(item.title,item.url);link.lang=item.lang;title.replaceChildren(link);
    by('news-cover-label').textContent=l.toUpperCase()+(item.video?' · VIDEO':item.rumor?' · REPORTE':' · NOTICIA DESTACADA');
    source.textContent=(dayFmt.format(item.time)===day?'Hoy · ':'Última disponible · ')+newsFmt.format(item.time)+' RD'+(item.publisher?' · '+item.publisher:'');
    const more=by('news-cover-more');
    more.href='#noticias-'+l;
    more.textContent=l==='lidom'?'Ver noticias de LIDOM':'Ver noticias de '+l.toUpperCase();
    more.removeAttribute('target');more.removeAttribute('rel');
    photoBox.hidden=false;box.hidden=false;
   },{once:true});
   const fallback=leagueIllustration(l);
   if(!item.photo)image.classList.add('news-image-fallback');
   image.addEventListener('error',()=>{
    if(item.photo&&item.photo!==fallback){image.classList.add('news-image-fallback');image.addEventListener('error',()=>display(index+1),{once:true});image.src=fallback;}
    else display(index+1);
   },{once:true});image.src=item.photo||fallback;
  }
  display(0);
 }
 async function loadNews(force=false){
  const selection=league.value,keys=selection==='all'?[...Object.keys(trails),'lidom']:(selection==='lidom'||trails[selection])?[selection]:[];
  by('news-heading').textContent=selection==='lidom'?'Noticias de LIDOM':'Noticias';
  if(!keys.length)return;
  const e=edition,seq=++newsSeq,cached=keys.flatMap(l=>newsCache.get(cacheKey(l,e))?.entries||[]);
  renderNews(cached,'Actualizando titulares…');
  const rows=await Promise.all(keys.map(async l=>{
   const prior=newsCache.get(cacheKey(l,e));
   if(!force&&prior&&Date.now()-prior.at<180000)return {entries:prior.entries,failed:false};
   try{return {entries:await (l==='lidom'?lidNews():fetchNews(l,e)),failed:false}}catch{return {entries:prior?.entries||(l==='lidom'&&Date.now()-lidSeed.time<7*86400000?[lidSeed]:[]),failed:true}}
  }));
  if(seq!==newsSeq)return;
  const entries=rows.flatMap(x=>x.entries),failed=rows.filter(x=>x.failed).length;
  const note=failed?(entries.length?'No se actualizaron todas las ligas. Se muestran los titulares disponibles.':'No se pudieron cargar los titulares. Intenta con Actualizar.'):(e==='en'&&selection==='lidom'?'LIDOM se publica en español.':'');
  renderNews(entries,note);
 }
 const lidomView=()=>home()?'home':active('lidom')?'league':'';
 const yesterday=()=>shift(today(),-1);
 let previousLidomView=lidomView(),followLidomYesterday=true;
 const defaultLidomDate=()=>{followLidomYesterday=true;day.value=yesterday();};
 defaultLidomDate();
 const selectLidomDate=()=>{followLidomYesterday=false;loadLidom()};
 day.addEventListener('change',selectLidomDate);
 by('lidom-date').addEventListener('submit',e=>{e.preventDefault();selectLidomDate()});
 by('lidom-today').onclick=()=>{day.value=today();selectLidomDate()};
 by('lidom-yesterday').onclick=()=>{defaultLidomDate();loadLidom()};
 for(const [control,offset] of [['lidom-back',-1],['lidom-next',1]])by(control).onclick=()=>{day.value=shift(validDate(day.value)?day.value:today(),offset);selectLidomDate()};
 language.onchange=()=>{
  edition=language.value==='en'?'en':'es';
  language.value=edition;
  try{localStorage.setItem('silver-news-language',edition)}catch{}
  shownNews=10;
  if(active('noticias')||/^#noticias-(nba|mlb|nhl|lidom)$/.test(SilverRoute.hash))loadNews();
  cover();
 };
 league.onchange=()=>{shownNews=10;loadNews()};
 kind.onchange=()=>{shownNews=10;renderNews()};
 search.oninput=()=>{shownNews=10;renderNews()};
 newsMore.onclick=()=>{shownNews+=10;renderNews()};
 by('news-refresh').onclick=()=>loadNews(true);
 const route=()=>{
  const view=lidomView();
  if(view&&view!==previousLidomView)defaultLidomDate();
  previousLidomView=view;
  syncLidomRail();if(view)loadLidom();
  const selected=SilverRoute.hash.match(/^#noticias-(nba|mlb|nhl|lidom)$/)?.[1];
  if(selected)league.value=selected;
  if(active('noticias')||selected)loadNews();
  cover();
 };
 window.addEventListener('silver-route',route);route();
 setInterval(()=>{if(!document.hidden&&coverLeague())cover()},180000);
 const refreshLidom=()=>{
  if(document.hidden||!(active('lidom')||home()))return;
  if(followLidomYesterday&&day.value!==yesterday()){defaultLidomDate();loadLidom();return;}
  if(live||day.value===today())loadLidom(true);
 };
 setInterval(refreshLidom,30000);
 document.addEventListener('visibilitychange',refreshLidom);
})();
