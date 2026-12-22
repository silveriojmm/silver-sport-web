'use strict';
(() => {
 const byId=id=>document.getElementById(id);
 const strip=byId('scoreStrip'),status=byId('scoreStatus'),day=byId('scoreDay');
 const zone='America/Santo_Domingo';
 const keys=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
 const label=new Intl.DateTimeFormat('es-DO',{timeZone:zone,weekday:'short',day:'numeric',month:'short'});
 const hour=new Intl.DateTimeFormat('es-DO',{timeZone:zone,hour:'numeric',minute:'2-digit'});
 const node=(tag,value,cls)=>{const e=document.createElement(tag);if(value!=null)e.textContent=value;if(cls)e.className=cls;return e;};
 let request=0, league='', inFlight=false,shownDate='';
 const api={nba:'basketball/nba',mlb:'baseball/mlb',nhl:'hockey/nhl'};
 function game(e){
  const c=e.competitions?.[0],typ=e.status?.type??c?.status?.type??{},ev=e.status??c?.status??{};
  if(!/^\d+$/.test(String(e.id))||!c?.competitors?.length)return null;
  const live=typ.state==='in',finished=typ.completed===true;
  const d=new Date(e.date);
  const text=finished?'Final':live?String(typ.name).includes('HALFTIME')?'En vivo · Descanso':'En vivo · '+(league==='mlb'?(typ.shortDetail||'Entrada '+ev.period):(league==='nhl'?'P'+ev.period:ev.period>4?'TE '+(ev.period-4):'C'+ev.period)+' '+(ev.displayClock||'')):typ.name==='STATUS_POSTPONED'?'Aplazado':Number.isFinite(+d)?hour.format(d)+' RD':'Por programar';
  const wrapper=node('div');wrapper.setAttribute('role','listitem');
  const a=node('a',null,'score-game');a.href='#ficha-'+league+'-'+e.id;a.target='_blank';a.rel='noopener';
  a.append(node('span',text,'score-time'+(live?' live':'')));
  const teams=[...c.competitors].sort((x,y)=>Number(x.homeAway==='home')-Number(y.homeAway==='home'));
  for(const x of teams){
   const line=node('span',null,'score-team'),name=node('span',x.team?.abbreviation??'NBA');name.title=x.team?.displayName??'';
   line.append(name,node('strong',(live||finished)&&x.score!=null?String(x.score):'·'));a.append(line);
  }
  wrapper.append(a);return wrapper;
 }
 async function load(){
  if(inFlight)return;inFlight=true;const seq=++request,current=league;
  const now=new Date(),parts=Object.fromEntries(keys.formatToParts(now).map(p=>[p.type,p.value]));
  const date=parts.year+parts.month+parts.day;
  day.textContent=label.format(now)+' · Hora RD';
  if(shownDate&&shownDate!==date){strip.replaceChildren();status.hidden=false;}
  try{
   const response=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+api[current]+'/scoreboard?dates='+date,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(8000)});
   if(!response.ok)throw Error('Datos no disponibles');
   const data=await response.json();if(seq!==request)return;
   const games=(data.events||[]).map(game).filter(Boolean);
   strip.replaceChildren(...games);shownDate=date;
   status.hidden=Boolean(games.length);if(!games.length)status.textContent='No hay partidos en la cartelera de hoy para esta liga.';
  }catch{
   if(seq!==request)return;status.hidden=false;status.textContent=strip.childElementCount?'El servicio no actualizó. Se muestra el último corte.':'No se pudo cargar la cartelera.';
  }finally{if(seq===request)inFlight=false;}
 }
 function choose(target){
  if(!api[target]||target===league)return;
  league=target;request++;inFlight=false;shownDate='';strip.replaceChildren();
  byId('scoreTitle').textContent='Marcadores '+target.toUpperCase();status.textContent='Consultando la cartelera…';status.hidden=false;load();
 }
 document.addEventListener('silver-league',e=>choose(e.detail));choose(SilverRoute.hash.match(/^#(mlb|nhl)(?:-|$)/)?.[1]||'nba');
 setInterval(()=>{if(document.visibilityState==='visible'&&!strip.contains(document.activeElement))load();},30000);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')load();});
})();
