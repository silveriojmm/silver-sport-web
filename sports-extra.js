'use strict';
(()=>{
 const by=id=>document.getElementById(id), day=by('lidom-day'), games=by('lidom-games'), league=by('news-league'), kind=by('news-kind');
 const zone='America/Santo_Domingo';
 const dayFmt=new Intl.DateTimeFormat('sv-SE',{timeZone:zone});
 const hourFmt=new Intl.DateTimeFormat('es-DO',{timeZone:zone,hour:'numeric',minute:'2-digit'});
 const newsFmt=new Intl.DateTimeFormat('es-DO',{timeZone:zone,day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
 const trails={nba:'basketball/nba',mlb:'baseball/mlb',nhl:'hockey/nhl'};
 const active=id=>location.hash==='#'+id;
 const home=()=>!location.hash||active('inicio');
 const today=()=>dayFmt.format(new Date());
 const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00Z'));
 const element=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
 const makeLink=(text,href)=>{const a=element('a',text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a};
 const season=d=>+d.slice(0,4)-(Number(d.slice(5,7))<8?1:0);
 const json=async url=>{
  const r=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(8500)});
  if(!r.ok)throw Error('HTTP '+r.status);return r.json()
 };
 function shift(d,n){const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)}
 let lidomSeq=0,tableSeq=0,tableYear=null,lastDay=null,live=false,newsSeq=0;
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
 function gameCard(g){
  const box=element('article','','extra-card'),state=g.status?.abstractGameState,detail=g.status?.detailedState??'',date=new Date(g.gameDate);
  const cancelled=/postpon|cancel|suspend|delay/i.test(detail);
  const inning=g.linescore?.currentInning,half=g.linescore?.inningHalf;
  const labels={top:'Alta',bottom:'Baja',middle:'Mitad',end:'Fin'};
  const stamp=cancelled?(/postpon/i.test(detail)?'Pospuesto':/cancel/i.test(detail)?'Cancelado':/suspend/i.test(detail)?'Suspendido':'Demorado'):state==='Final'?'Final':state==='Live'?(inning?'En vivo · '+(labels[String(half).toLowerCase()]||'Entrada')+' '+inning:'En vivo'):Number.isFinite(+date)?hourFmt.format(date)+' · RD':'Horario pendiente';
  box.append(element('p',stamp,'extra-meta'));
  for(const side of ['away','home']){
   const t=g.teams?.[side],row=element('div','','extra-team');
   row.append(clubBadge(t?.team,'Equipo pendiente'),element('strong',!cancelled&&['Final','Live'].includes(state)&&Number.isFinite(t?.score)?String(t.score):'–'));box.append(row);
  }
  if(g.venue?.name)box.append(element('p',g.venue.name,'extra-meta'));
  return box
 }
 async function standings(year){
  if(tableYear===year)return;tableYear=year;
  const seq=++tableSeq,table=by('lidom-standings'),status=by('lidom-table-status'),body=table.tBodies[0];
  table.hidden=true;status.textContent='Cargando posiciones…';
  try{
   let entry=positionCache.get(year);
   if(!entry||Date.now()-entry.at>600000){
    const data=await json('https://statsapi.mlb.com/api/v1/standings?leagueId=131&standingsTypes=regularSeason&season='+year);
    if(!Array.isArray(data.records))throw Error('No records');
    const teams=data.records.flatMap(x=>x.teamRecords||[]);
    const keys=new Set();entry={at:Date.now(),teams:teams.filter(x=>x.team?.id&&!keys.has(x.team.id)&&keys.add(x.team.id)).sort((a,b)=>(+a.leagueRank||99)-(+b.leagueRank||99))};positionCache.set(year,entry);
   }
   if(seq!==tableSeq)return;
   body.replaceChildren(...entry.teams.map(t=>{
    const tr=element('tr'),name=element('th');
    name.append(clubBadge(t.team));name.scope='row';tr.append(name,...[t.wins,t.losses,t.winningPercentage].map(v=>element('td',String(v??'–'))));return tr;
   }));
   table.hidden=entry.teams.length===0;status.textContent=table.hidden?'No hay posiciones disponibles para esta temporada.':'';
  }catch{if(seq===tableSeq){tableYear=null;status.textContent='No se pudieron cargar las posiciones.'}}
 }
 async function loadLidom(poll=false){
  const d=day.value;if(!validDate(d))return;
  const seq=++lidomSeq,status=by('lidom-status');
  if(!poll||d!==lastDay){games.replaceChildren();status.textContent='Cargando juegos…';live=false;}
  lastDay=d;standings(season(d));
  try{
   const data=await json('https://statsapi.mlb.com/api/v1/schedule?sportId=17&leagueId=131&date='+d+'&hydrate=linescore');
   if(seq!==lidomSeq)return;
   if(!Array.isArray(data.dates))throw Error('No schedule');
   const list=data.dates.filter(x=>x.date===d).flatMap(x=>x.games||[]);
   live=list.some(g=>g.status?.abstractGameState==='Live');
   games.replaceChildren(...list.map(gameCard));status.textContent=list.length?'':'No hay juegos programados para esta fecha.';
  }catch{if(seq===lidomSeq)status.textContent=games.childElementCount?'No se actualizó. Se muestran los últimos marcadores disponibles.':'No se pudieron cargar los juegos. Cambia la fecha o toca Hoy para reintentar.'}
 }
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const rumor=a=>/\b(sources?|rumou?rs?|reportedly|could trade|trade talks|(?:trade|nba) (buzz|rumors|intel|market)|fuentes|rumores|negociaciones)\b/i.test(norm(a.headline));
 function photo(a){
  for(const item of a.images||[]){
   try{const u=new URL(item.url);if(u.protocol==='https:'&&u.hostname==='a.espncdn.com'&&u.pathname.startsWith('/photo/'))return u.href}catch{}
  }
  return ''
 }
 const brief=(raw,max=22)=>{
  const words=String(raw??'').replace(/<[^>]*>/g,' ').trim().split(/\s+/).filter(Boolean);
  return words.length>max?words.slice(0,max).join(' ')+'…':words.join(' ');
 };
 function articles(data,l){
  const seen=new Set(),out=[];
  for(const a of data.articles||[]){
   if(!a?.headline||a.type==='Media')continue;
   let url;try{url=new URL(a.links?.web?.href)}catch{continue}
   if(url.protocol!=='https:'||!(url.hostname==='espn.com'||url.hostname.endsWith('.espn.com')))continue;
   url.search='';url.hash='';if(seen.has(url.href))continue;seen.add(url.href);
   const time=Date.parse(a.published??a.lastModified);
   out.push({title:String(a.headline).slice(0,230),url:url.href,time,rumor:rumor(a),photo:photo(a),league:l,summary:brief(a.description),credit:a.images?.find(x=>x.url===photo(a))?.credit?.slice(0,140)||'',premium:a.premium===true});
  }
  return out
 }
 let currentNews=[],currentWarning='',shownNews=10;
 const newsMore=by('news-more'),search=by('news-search');
 function storyCard(x,featured){
  const card=element('article','','extra-card news-story'+(featured?' news-story-featured':'')+(!x.photo?' news-story-no-photo':''));
  if(x.photo){
   const media=element('figure','','news-story-photo'),img=element('img');
   img.alt='';img.loading=featured?'eager':'lazy';img.decoding='async';img.referrerPolicy='no-referrer';
   img.addEventListener('error',()=>{media.remove();card.classList.add('news-story-no-photo')},{once:true});
   media.append(img);img.src=x.photo;
   if(x.credit)media.append(element('figcaption',x.credit));
   card.append(media);
  }
  const copy=element('div','','news-story-copy'),tags=element('div','','news-story-tags');
  tags.append(element('span',x.league.toUpperCase(),'news-league-tag'),element('span',x.rumor?'Rumor o reporte':'Noticia',x.rumor?'extra-rumor':''));
  const h=element('h3');h.append(makeLink(x.title,x.url));copy.append(tags,h);
  if(x.summary&&norm(x.summary)!==norm(x.title))copy.append(element('p',x.summary,'news-story-summary'));
  copy.append(element('p','ESPN'+(Number.isFinite(x.time)?' · '+newsFmt.format(x.time)+' RD':''),'extra-meta'));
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
 function fetchNews(l){
  if(newsFlight.has(l))return newsFlight.get(l);
  const task=json('https://site.api.espn.com/apis/site/v2/sports/'+trails[l]+'/news?limit=28').then(data=>{
   if(!Array.isArray(data.articles))throw Error('No articles');
   const entries=articles(data,l);newsCache.set(l,{entries,at:Date.now()});return entries;
  }).finally(()=>newsFlight.delete(l));
  newsFlight.set(l,task);return task
 }
 let coverStory=null;
 async function cover(){
  if(!home())return;
  try{
   const prior=newsCache.get('nba'),entries=prior&&Date.now()-prior.at<180000?prior.entries:await fetchNews('nba');
   if(!home())return;
   const windowMs=3*24*3600*1000;
   const fresh=entries.find(x=>Number.isFinite(x.time)&&Date.now()-x.time<windowMs&&x.time<=Date.now()+300000);
   if(!fresh){by('news-cover').hidden=true;by('news-cover-title').replaceChildren();coverStory=null;return}
   const box=by('news-cover'),photoBox=by('news-cover-photo');
   if(coverStory!==fresh.url){
    coverStory=fresh.url;
    by('news-cover-title').replaceChildren(makeLink(fresh.title,fresh.url));
    by('news-cover-label').textContent=fresh.rumor?'EN PORTADA · REPORTE':'NOTICIA DESTACADA';
    by('news-cover-source').textContent='ESPN · '+newsFmt.format(fresh.time)+' RD';
    photoBox.replaceChildren();photoBox.hidden=true;
    if(fresh.photo){
     const image=element('img');
     image.alt='';image.decoding='async';image.referrerPolicy='no-referrer';
     image.addEventListener('load',()=>{if(photoBox.firstChild===image)photoBox.hidden=false},{once:true});
     image.addEventListener('error',()=>{if(photoBox.firstChild===image){photoBox.hidden=true;image.remove()}},{once:true});
     photoBox.append(image);image.src=fresh.photo;
    }
   }
   box.hidden=false;
  }catch{/* Los marcadores siguen disponibles si falla la fuente de noticias. */}
 }
 async function loadNews(force=false){
  const selection=league.value,keys=selection==='all'?Object.keys(trails):trails[selection]?[selection]:[];
  if(!keys.length)return;
  const seq=++newsSeq,cached=keys.flatMap(l=>newsCache.get(l)?.entries||[]);
  renderNews(cached,'Actualizando titulares…');
  const rows=await Promise.all(keys.map(async l=>{
   const prior=newsCache.get(l);
   if(!force&&prior&&Date.now()-prior.at<180000)return {entries:prior.entries,failed:false};
   try{return {entries:await fetchNews(l),failed:false}}catch{return {entries:prior?.entries||[],failed:true}}
  }));
  if(seq!==newsSeq)return;
  const entries=rows.flatMap(x=>x.entries),failed=rows.filter(x=>x.failed).length;
  renderNews(entries,failed?(entries.length?'No se actualizaron todas las fuentes. Se muestran los titulares disponibles.':'No se pudieron cargar los titulares. Intenta con Actualizar.'):'');
 }
 day.value=today();
 day.addEventListener('change',()=>loadLidom());
 by('lidom-date').addEventListener('submit',e=>{e.preventDefault();loadLidom()});
 by('lidom-today').onclick=()=>{day.value=today();loadLidom()};
 for(const [id,n] of [['lidom-back',-1],['lidom-next',1]])by(id).onclick=()=>{day.value=shift(validDate(day.value)?day.value:today(),n);loadLidom()};
 league.onchange=()=>{shownNews=10;loadNews()};
 kind.onchange=()=>{shownNews=10;renderNews()};
 search.oninput=()=>{shownNews=10;renderNews()};
 newsMore.onclick=()=>{shownNews+=10;renderNews()};
 by('news-refresh').onclick=()=>loadNews(true);
 const route=()=>{if(active('lidom'))loadLidom();if(active('noticias'))loadNews();if(home())cover()};
 window.addEventListener('hashchange',route);route();
 setInterval(()=>{if(!document.hidden&&home())cover()},180000);
 setInterval(()=>{if(!document.hidden&&active('lidom')&&(live||day.value===today()))loadLidom(true)},30000);
})();
