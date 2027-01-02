'use strict';
(() => {
 const id=x=>document.getElementById(x);
 const grid=id('scoreStrip'),status=id('scoreStatus'),filters=[...id('scoreFilters').querySelectorAll('button')];
 const tz='America/Santo_Domingo', yf=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'});
 const label=new Intl.DateTimeFormat('es-DO',{timeZone:tz,weekday:'long',day:'numeric',month:'long'});
 const hour=new Intl.DateTimeFormat('es-DO',{timeZone:tz,hour:'numeric',minute:'2-digit'});
 const api={nba:'basketball/nba',mlb:'baseball/mlb',nhl:'hockey/nhl'};
 const captions={all:'Todos',live:'En vivo',final:'Finales',upcoming:'Próximos',fav:'Favoritos'};
 const order={live:0,upcoming:1,final:2,other:3};
 const nodes=new Map();
 const lineNumber=new Intl.NumberFormat('es-DO',{maximumFractionDigits:2});
 const requestedDate=new URLSearchParams(location.search).get('fecha');
 const isHome=()=>!SilverRoute.hash||SilverRoute.hash==='#inicio';
 const routeDate=()=>isHome()?plus(today(),-1):today();
 const explicitDate=/^\d{4}-\d{2}-\d{2}$/.test(requestedDate||'')&&Number.isFinite(Date.parse(requestedDate))?requestedDate:null;
 const startDay=explicitDate||routeDate();
 let followRoute=!explicitDate;
 let request=0,flight=false,league='',day=startDay,mode='all',events=[],auto=startDay===today(),failed=false;
 function today(){
  const p=Object.fromEntries(yf.formatToParts(new Date()).map(x=>[x.type,x.value]));
  return [p.year,p.month,p.day].join('-');
 }
 function plus(d,n){const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);}
 function el(t,s,c){const x=document.createElement(t);if(s!=null)x.textContent=s;if(c)x.className=c;return x;}
 const favLink=el('a','★ Mis favoritos','nba-score-favorites');favLink.href='#explorar';favLink.hidden=true;id('scoreRefresh').parentElement.append(favLink);
 const dateRail=el('div',null,'nba-date-rail');dateRail.setAttribute('role','group');dateRail.setAttribute('aria-label','Días de la jornada');
 const dateGroup=id('scoreInput').closest('.score-date-group');dateGroup.insertBefore(dateRail,dateGroup.firstChild);
 const weekDay=new Intl.DateTimeFormat('es-DO',{timeZone:tz,weekday:'short'});
 const monthDay=new Intl.DateTimeFormat('es-DO',{timeZone:tz,month:'short',day:'numeric'});
 const compactNBA=()=>['nba','mlb','nhl'].includes(league)&&!isHome();
 favLink.onclick=e=>{if(league!=='nba'){e.preventDefault();e.stopPropagation();window.SilverLeagueFavorites?.open(league);}};
 let railStamp='';
 function displayDateRail(){
  const show=compactNBA();
  dateRail.hidden=!show;favLink.hidden=!show;dateGroup.classList.toggle('nba-date-group',show);grid.classList.toggle('nba-results-list',show);
  const nextStamp=show?league+'|'+day+'|'+today():'';
  if(!show||railStamp===nextStamp)return;
  railStamp=nextStamp;
  dateRail.replaceChildren();
  for(let offset=-3;offset<=3;offset++){
   const target=plus(day,offset);if(target<'1900-01-01'||target>'2100-12-31')continue;
   const dt=new Date(target+'T12:00:00Z'),btn=el('button');
   btn.type='button';btn.setAttribute('aria-label',label.format(dt));btn.setAttribute('aria-pressed',String(target===day));
   btn.append(el('strong',target===today()?'Hoy':weekDay.format(dt).replace('.','')),el('small',monthDay.format(dt)));
   btn.onclick=()=>{followRoute=false;date(target,target===today());};dateRail.append(btn);
  }
  requestAnimationFrame(()=>{const selected=dateRail.querySelector('[aria-pressed="true"]');if(selected)dateRail.scrollLeft=Math.max(0,selected.offsetLeft-dateRail.offsetLeft-dateRail.clientWidth/2+selected.offsetWidth/2);});
 }
 const highlightCache=new Map(),highlightPending=new Set(),highlightQueue=[];
 let highlightWorkers=0;
 const highlightProvider=l=>({nba:window.SilverNBAHighlights,nhl:window.SilverNHLHighlights,mlb:window.SilverMLBHighlights})[l];
 function highlightRows(e){
  return compactNBA()&&phase(e)==='final'?highlightCache.get(league+':'+e.id)?.rows||[]:[];
 }
 function fillFinalHighlights(list){
  if(!compactNBA()||!highlightProvider(league))return;
  for(const e of list){
   if(phase(e)!=='final')continue;
   const eventId=String(e.id),key=league+':'+eventId,cached=highlightCache.get(key);
   if(highlightPending.has(key)||cached?.expires>Date.now())continue;
   highlightPending.add(key);highlightQueue.push({eventId,key,l:league});
  }
  drainHighlights();
 }
 function drainHighlights(){
  while(highlightWorkers<2&&highlightQueue.length){
   const {eventId,key,l}=highlightQueue.shift();highlightWorkers++;
   (async()=>{
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),7000);
    try{
     const response=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+api[l]+'/summary?event='+eventId,{credentials:'omit',signal:controller.signal});
     if(!response.ok)throw Error('Summary unavailable');
     const data=await response.json(),competition=data.header?.competitions?.[0],st=competition?.status?.type;
     if(String(competition?.id)!==eventId||!(st?.completed||st?.state==='post'))throw Error('Waiting for final summary');
     const rows=(highlightProvider(l)?.(data)||[]).map(h=>({team:h.team?.abbreviation||'',teamId:h.team?.id,id:h.athlete.id,fullName:h.athlete.displayName,name:h.athlete.shortName||h.athlete.displayName,values:h.values.slice(0,3),labels:(h.labels||['PTS','REB','AST']).slice(0,3)}));
     if(!rows.length)throw Error('No player stats');
     highlightCache.set(key,{rows,expires:Date.now()+6*60*60*1000});
     if(league===l&&compactNBA()&&events.some(e=>String(e.id)===eventId))render();
    }catch{highlightCache.set(key,{rows:[],expires:Date.now()+3*60*1000});}
    finally{clearTimeout(timeout);highlightPending.delete(key);highlightWorkers--;if(highlightCache.size>100)highlightCache.delete(highlightCache.keys().next().value);drainHighlights();}
   })();
  }
 }
 const compactStyle=el('style');compactStyle.textContent=`
#marcadores .nba-score-favorites{display:inline-flex;align-items:center;min-height:42px;padding:.35rem .5rem;border:1px solid var(--edge,#293848);border-radius:8px;color:var(--cyan,#72e7e2);font-size:.85rem;font-weight:700;text-decoration:none;white-space:nowrap}
#marcadores .nba-score-favorites[hidden]{display:none}
#marcadores .nba-date-group{display:flex;flex-wrap:nowrap;align-items:center;gap:.5rem;width:100%;min-width:0}
#marcadores .nba-date-group .score-date-shortcuts{display:none}
#marcadores .nba-date-group .score-date-label{flex:none}
#marcadores .nba-date-rail{display:flex;gap:.25rem;align-items:center;overflow-x:auto;scrollbar-width:thin;min-width:0;flex:1;position:relative}
#marcadores .nba-date-rail[hidden]{display:none}
#marcadores .nba-date-rail button{display:grid;align-content:center;gap:.15rem;justify-items:center;flex:1 0 47px;min-width:47px;min-height:48px;padding:.3rem .25rem;border:1px solid transparent;border-bottom:3px solid transparent;border-radius:8px;background:#132134;color:#a8bed2;font-size:.78rem;white-space:nowrap;text-transform:capitalize}
#marcadores .nba-date-rail button strong{font-size:.82rem}#marcadores .nba-date-rail button small{font-size:.66rem}
#marcadores .nba-date-rail button[aria-pressed=true]{border-color:#3b6776;border-bottom-color:var(--cyan,#64e6e8);background:#19313f;color:#f4f9ff}
#marcadores .nba-results-list{gap:.5rem}
#marcadores .desk-nba-compact{border-radius:11px;background:#101b28;overflow:hidden}
#marcadores .desk-nba-compact .gameButton{display:grid;grid-template-columns:minmax(0,1fr) minmax(72px,auto);column-gap:.25rem;padding:.6rem 2.95rem .6rem .7rem;align-items:center}
#marcadores .desk-nba-compact .desk-card-cap{grid-column:2;grid-row:1;display:grid;justify-content:end;align-content:center;gap:.18rem;padding:0;min-height:0;margin:0;text-align:right}
#marcadores .desk-nba-compact .desk-lines{grid-column:1;grid-row:1;gap:.26rem;padding:0}
#marcadores .desk-nba-compact .desk-team{grid-template-columns:1.55rem minmax(0,1fr) auto;gap:.38rem}
#marcadores .desk-nba-compact .scoreLogo{width:1.5rem;height:1.5rem}
#marcadores .desk-nba-compact .desk-team-name{font-size:.94rem;gap:.35rem;line-height:1.18}
#marcadores .desk-nba-compact .desk-team strong{font-size:1.13rem}
#marcadores .desk-nba-compact .desk-team-name.desk-nba-winner{color:#ffcf59}
#marcadores .desk-nba-compact .desk-status{font-size:.79rem}
#marcadores .desk-nba-compact .matchTotal{font-size:.65rem;white-space:normal}
#marcadores .desk-nba-compact .desk-final-highlights{grid-column:1/-1;color:#aabfd2;font-size:.76rem;line-height:1.35;display:grid;gap:.14rem;border-top:1px solid #263649;margin-top:.5rem;padding-top:.45rem}
#marcadores .desk-nba-compact .desk-final-highlights span{white-space:normal;overflow-wrap:anywhere;font-weight:500}
@media(max-width:760px){#marcadores .nba-results-list{grid-template-columns:minmax(0,1fr)}#marcadores .nba-date-group .score-date-label input{width:2.8rem;min-width:0;font-size:0;padding:.4rem}#marcadores .nba-date-group .score-date-label input::-webkit-calendar-picker-indicator{margin:0;padding:.25rem;cursor:pointer}#marcadores .desk-nba-compact .desk-team-name small{display:none}#marcadores .desk-nba-compact .gameButton{padding:.55rem 2.75rem .55rem .55rem;gap:.28rem}#marcadores .desk-nba-compact .desk-team-name{font-size:.86rem}#marcadores .desk-nba-compact .desk-team strong{font-size:1.02rem}}
`;document.head.append(compactStyle);
 function refreshLabel(){
  id('scoreInput').value=day;id('scoreToday').setAttribute('aria-pressed',String(day===today()));
  id('scoreYesterday').setAttribute('aria-pressed',String(day===plus(today(),-1)));
  const name=label.format(new Date(day+'T12:00:00Z'));
  id('scoreDay').textContent=name[0].toUpperCase()+name.slice(1);displayDateRail();
 }
 const comp=e=>e.competitions?.[0];
 const state=e=>(e.status??comp(e)?.status??{}).type??{};
 function phase(e){
  const s=state(e);if(s.name==='STATUS_POSTPONED'||/cancel|suspend|delay/i.test(s.name??''))return 'other';
  return s.completed||s.state==='post'?'final':s.state==='in'?'live':'upcoming';
 }
 function text(e){
  const s=state(e),v=e.status??comp(e)?.status??{},p=phase(e),n=Number(v.period||0),clock=v.displayClock||'';
  if(p==='final')return 'Final';
  if(p==='other'){
   if(/cancel/i.test(s.name))return 'Cancelado';
   if(/suspend/i.test(s.name))return 'Suspendido';
   return 'Aplazado o demorado';
  }
  if(p==='upcoming'){const d=new Date(e.date);return Number.isFinite(+d)?hour.format(d)+(new Date(+d-14400000).toISOString().slice(0,10)>day?' · día sig.':''):'Hora por confirmar';}
  if(/halftime/i.test(s.name))return 'Descanso';
  if(/end_period/i.test(s.name))return league==='mlb'?'Fin de entrada '+n:league==='nhl'?'Fin del período '+n:'Fin del '+n+'.º cuarto';
  if(league==='mlb'){const raw=s.shortDetail??s.detail??'',part=/top/i.test(raw)?'Alta':/bot/i.test(raw)?'Baja':'Entrada';return 'En vivo · '+part+' '+(n||'');}
  const period=league==='nhl'?(n>3?'Prórroga':'P'+n):(n>4?'Prórroga '+(n-4):'C'+n);
  return 'En vivo · '+period+(clock&&clock!=='0.0'?' '+clock:'');
 }
 function score(x){const v=x.score?.displayValue??x.score?.value??x.score;return /^[0-9]+$/.test(String(v??''))?String(v):'–';}
 function clubs(e){return [...(comp(e)?.competitors??[])].sort((a,b)=>Number(a.homeAway==='home')-Number(b.homeAway==='home'));}

 const search=id('findTeam'),board=id('marcadores'),showAll=id('showAll'),stamp=id('lastSync');
 let last=0,expanded=false,selected=new Set(),teamFav=new Set(),controller;
 const key=e=>league+':'+e.id,normalize=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 function readFav(){
  try{const data=JSON.parse(localStorage.getItem('ss-games')||'[]');selected=new Set(Array.isArray(data)?data:[])}catch{}
  try{const data=JSON.parse(localStorage.getItem('ss-fav')||'[]');teamFav=new Set(Array.isArray(data)?data.map(String):[])}catch{}
 }
 readFav();
 const followed=e=>clubs(e).some(x=>league==='nba'?teamFav.has(String(x.team?.id)):window.SilverLeagueFavorites?.isTeam(league,x.team?.id,x.team?.abbreviation)===true);
 const isFav=e=>selected.has(key(e))||followed(e);
 function toggle(e){
  const k=key(e);
  if(followed(e)){
   if(league==='nba'){SilverRoute.go('explorar');id('extra')?.firstElementChild?.click();}else window.SilverLeagueFavorites?.open(league);return;
  }else if(selected.has(k))selected.delete(k);else selected.add(k);
  try{localStorage.setItem('ss-games',JSON.stringify([...selected].slice(-150)))}catch{}
  render();
 }
 function showSync(){
  stamp.textContent=(failed?'Sin actualizar':last?'Actualizado '+new Date(last).toLocaleTimeString('es-DO',{timeZone:tz,hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'})+' RD':'');
 }
 function teamValue(phase,team,index,market){
  if(phase==='live'||phase==='final')return el('strong',score(team),phase==='final'&&team.winner?'desk-winner':'');
  const spreadRow=market?.favorite?team.homeAway===market.favorite:index===0;
  const value=spreadRow?market?.spread:market?.total;
  if(phase!=='upcoming'||value==null)return el('strong','–');
  const label=spreadRow?'Hándicap':'Total';
  const amount=el('strong',lineNumber.format(value).replace('-','−'),'desk-market');
  amount.prepend(el('small',label));
  return amount;
 }
 function card(e){
  let k=nodes.get(String(e.id));
  const p=phase(e),t=clubs(e),market=p==='upcoming'?window.SilverScoreMarket?.(e,league):null;
  const highlights=highlightRows(e),compact=compactNBA();
  const sig=JSON.stringify([compact,highlights,p,text(e),market,isFav(e),t.map(v=>[score(v),v.winner,v.team?.id,v.team?.logo,v.team?.displayName,v.records?.[0]?.summary])]);
  if(k?.sig===sig){k.data=e;return k.wrap}
  if(!k){
   const wrap=el('article',null,'desk-item'),body=el('div',null,'gameButton'),fav=el('button',null,'favGame');
   wrap.setAttribute('role','listitem');fav.type='button';
   fav.innerHTML='<svg class="ico" aria-hidden="true"><use href="#ic-star"/></svg>';
   wrap.append(body,fav);k={wrap,body,fav};nodes.set(String(e.id),k);
   body.onclick=()=>{if(league==='mlb'&&window.SilverBaseballGame)window.SilverBaseballGame.open('mlb',k.data,day,body);else window.ficha(league,k.data.id,k.data,day);};
   fav.onclick=()=>toggle(k.data);
  }
  k.data=e;k.sig=sig;k.wrap.classList.toggle('desk-nba-compact',compact);
  const teams=t.map(c=>c.team?.shortDisplayName||c.team?.displayName||c.team?.abbreviation||'Equipo');
  const title=teams.join(' vs. ');
  k.fav.setAttribute('aria-pressed',String(isFav(e)));
  k.fav.title=followed(e)?'Sigues a este equipo. Gestiona tus equipos en Explorar.':(isFav(e)?'Quitar de favoritos':'Añadir a favoritos');
  k.fav.setAttribute('aria-label',k.fav.title+' · '+title);
  const cap=el('button',null,'desk-card-cap sap-open-game'),lab=el('span',text(e),'desk-status desk-'+p);cap.type='button';cap.setAttribute('aria-haspopup','dialog');cap.setAttribute('aria-label','Abrir partido: '+title+' · '+text(e));
  cap.append(lab);
  if(p==='final'||p==='live'){
   const a=score(t[0]),h=score(t[1]);
   if([+a,+h].every(Number.isFinite))cap.append(el('span','Total '+(+a+ +h)+' · Dif. '+Math.abs(+a- +h),'matchTotal'));
  }else if(p==='upcoming')cap.append(el('span','Próximo','matchTotal'));
  const lines=el('div',null,'desk-lines');
  t.forEach((x,i)=>{
   const row=el('span',null,'desk-team'),abbr=x.team?.abbreviation||'–';
   const logo=el('b',abbr,'desk-monogram'),name=window.SilverAthleteProfile?.teamButton(league,{id:x.team?.id,name:x.team?.displayName,code:x.team?.abbreviation,logo:x.team?.logo},teams[i])||el('span',teams[i]);name.classList.add('desk-team-name');
   const record=(x.records||[]).find(v=>v.type==='total'||v.name==='overall')?.summary;
   if(record)name.append(el('small',record));if(p==='final'&&x.winner)name.classList.add('desk-nba-winner');
   row.append(logo,name,teamValue(p,x,i,market));
   if(/^https:\/\//.test(x.team?.logo)){
    const img=el('img');img.alt='';img.width=34;img.height=34;img.decoding='async';img.className='scoreLogo';
    img.onload=()=>logo.replaceWith(img);img.src=x.team.logo;
   }
   lines.append(row);
  });
  k.body.replaceChildren(cap,lines);
  if(highlights.length){
   const block=el('div',null,'desk-final-highlights');block.setAttribute('aria-label','Destacados del partido');
   for(const team of t){
    const h=highlights.find(x=>x.team===team.team?.abbreviation);if(!h)continue;
    const row=el('span');row.append(window.SilverAthleteProfile?.button(league,{id:h.id,name:h.fullName||h.name,club:h.teamId,clubCode:h.team,source:'espn'},h.name)||el('span',h.name),document.createTextNode(' ('+h.team+'): '+h.values.map((v,i)=>(v??'–')+' '+(h.labels||['PTS','REB','AST'])[i]).join(' · ')));block.append(row);
   }
   if(block.children.length)k.body.append(block);
  }
  return k.wrap;
 }
 function setStatus(){
  const got=events.length;
  status.hidden=got>0&&grid.childElementCount>0&&!failed;
  if(failed)status.textContent=got?'Se muestra la última lectura disponible. Pulsa Actualizar para reintentar.':'No pudimos cargar la jornada. Pulsa Actualizar para reintentar.';
  else if(!got)status.textContent='No hay partidos de '+league.toUpperCase()+' para esta fecha. Prueba con otro día o liga.';
  else if(!grid.childElementCount)status.textContent=mode==='fav'?'Sin favoritos para esta búsqueda. Marca un partido con la estrella.':'No hay partidos que coincidan con la búsqueda o el filtro.';
  showSync();
 }
 function render(){
  displayDateRail();
  const counts={all:events.length,live:0,final:0,upcoming:0,fav:0};
  for(const e of events){const p=phase(e);if(p!=='other')counts[p]++;if(isFav(e))counts.fav++}
  for(const b of filters){const k=b.dataset.status;b.replaceChildren(captions[k]+' ',el('span',counts[k]));b.setAttribute('aria-pressed',String(mode===k));}
  const query=normalize(search.value);
  const list=events.filter(e=>(mode==='all'||phase(e)===mode||mode==='fav'&&isFav(e))&&(!query||clubs(e).some(x=>normalize([x.team?.displayName,x.team?.abbreviation,x.team?.shortDisplayName].join(' ')).includes(query))))
    .sort((a,b)=>Number(isFav(b))-Number(isFav(a))||order[phase(a)]-order[phase(b)]||Date.parse(a.date)-Date.parse(b.date));
  const limit=(!SilverRoute.hash||SilverRoute.hash==='#inicio')&&!query&&mode==='all'?4:Infinity;
  showAll.hidden=list.length<=limit;
  showAll.textContent=expanded?'Ver menos':'Ver la jornada completa ('+list.length+')';
  showAll.setAttribute('aria-expanded',String(expanded));
  const desired=list.slice(0,expanded?Infinity:limit).map(card);
  for(const child of [...grid.children])if(!desired.includes(child))child.remove();
  for(let i=0;i<desired.length;i++)if(grid.children[i]!==desired[i])grid.insertBefore(desired[i],grid.children[i]??null);
  setStatus();fillFinalHighlights(list.slice(0,expanded?Infinity:limit));
 }
 showAll.onclick=()=>{expanded=!expanded;render();if(!expanded)board.scrollIntoView()};
 search.oninput=render;
 window.silverSlate=()=>({day,league:league.toUpperCase(),stale:failed||Date.now()-last>120000,text:!last||!events.length?'':league.toUpperCase()+' '+day+' · lectura '+new Date(last).toLocaleString('es-DO',{timeZone:tz})+' RD. '+events.slice(0,18).map(e=>clubs(e).map(c=>(c.team?.shortDisplayName||c.team?.abbreviation)+(phase(e)==='upcoming'?'':' '+score(c))).join(' vs ')+', '+text(e)).join('; ').slice(0,1100)});
 document.addEventListener('favorites',()=>{readFav();render()});
 async function load(force=false){
  if(flight||document.hidden||!league)return;if(navigator.onLine===false&&!force){failed=true;setStatus();return}
  if(!force&&(board.hidden&&id('analizador-chat').hidden||!document.body.dataset.page))return;
  controller=new AbortController();flight=true;const seq=++request,l=league,d=day;
  id('scoreRefresh').disabled=true;grid.setAttribute('aria-busy','true');
  try{
   const res=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+api[l]+'/scoreboard?dates='+d.replaceAll('-','')+'&limit=100',{credentials:'omit',cache:'no-store',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(10000)])});
   if(!res.ok)throw Error();
   const r=await res.json();if(seq!==request)return;
   if(!Array.isArray(r.events))throw Error();
   events=r.events.filter(e=>/^\d+$/.test(String(e.id))&&clubs(e).length===2);
   last=Date.now();failed=false;render();
  }catch{if(seq!==request)return;failed=true;setStatus()}
  finally{if(seq===request){flight=false;grid.setAttribute('aria-busy','false');id('scoreRefresh').disabled=false;document.dispatchEvent(new Event('slate'))}}
 }
 function reset(change){
  controller?.abort();change();request++;events=[];last=0;expanded=false;search.value='';nodes.clear();grid.replaceChildren();flight=false;failed=false;refreshLabel();render();status.hidden=false;status.textContent='Consultando la cartelera…';document.dispatchEvent(new Event('slate'));tick();
 }
 function choose(target){
  if(api[target]&&target!==league)reset(()=>{league=target;mode='all';id('scoreTitle').textContent='Marcadores '+league.toUpperCase();const badge=id('scoreLeagueLogo');if(badge)badge.src='liga-'+league+'.png';});
 }
 function date(next,follow){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(next)||isNaN(Date.parse(next))||next<'1900-01-01'||next>'2100-12-31'){refreshLabel();return}
  auto=follow;
  if(next===day){refreshLabel();return}
  reset(()=>{day=next;mode='all'});
 }
 id('scoreYesterday').onclick=()=>{followRoute=false;date(plus(today(),-1),false);};
 id('scoreToday').onclick=()=>{followRoute=false;date(today(),true);};
 id('scoreBack').onclick=()=>{followRoute=false;date(plus(day,-1),false);};
 id('scoreNext').onclick=()=>{followRoute=false;date(plus(day,1),false);};
 id('scoreInput').onchange=()=>{followRoute=false;date(id('scoreInput').value,false);};
 id('scoreRefresh').onclick=()=>load(true);
 for(const b of filters)b.onclick=()=>{mode=b.dataset.status;expanded=false;render()};
 document.addEventListener('silver-league',e=>choose(e.detail));
 function tick(){
  if(document.hidden)return;
  if(followRoute){const next=routeDate();if(day!==next){date(next,!isHome());return}}
  else if(auto&&day!==today()){date(today(),true);return}
  const live=events.some(e=>phase(e)==='live');
  if(!last||failed||Date.now()-last>=(live?14000:day===today()?59000:300000))load();
 }
 document.addEventListener('silver-view',()=>{if(last)render();else if(!flight){status.textContent='Consultando la cartelera…';status.hidden=false}tick()});
 setInterval(tick,15000);document.addEventListener('visibilitychange',tick);
 window.addEventListener('online',()=>load());window.addEventListener('offline',()=>{failed=true;setStatus()});
 choose(SilverRoute.hash.match(/^#(mlb|nhl)(?:-|$)/)?.[1]||'nba');
})();
