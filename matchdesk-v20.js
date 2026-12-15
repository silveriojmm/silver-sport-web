'use strict';
(() => {
 const id=x=>document.getElementById(x);
 const grid=id('scoreStrip'),status=id('scoreStatus'),filters=[...id('scoreFilters').querySelectorAll('button')];
 const tz='America/Santo_Domingo', yf=new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'});
 const label=new Intl.DateTimeFormat('es-DO',{timeZone:tz,weekday:'long',day:'numeric',month:'long'});
 const hour=new Intl.DateTimeFormat('es-DO',{timeZone:tz,hour:'numeric',minute:'2-digit'});
 const api={nba:'basketball/nba',mlb:'baseball/mlb',nhl:'hockey/nhl'};
 const captions={all:'Todos',live:'En vivo',final:'Finales',upcoming:'Próximos'};
 const order={live:0,upcoming:1,final:2,other:3};
 const nodes=new Map();
 let request=0,flight=false,league='',day=today(),mode='all',events=[],auto=true,failed=false;
 function today(){
  const p=Object.fromEntries(yf.formatToParts(new Date()).map(x=>[x.type,x.value]));
  return [p.year,p.month,p.day].join('-');
 }
 function plus(d,n){const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);}
 function el(t,s,c){const x=document.createElement(t);if(s!=null)x.textContent=s;if(c)x.className=c;return x;}
 function refreshLabel(){
  id('scoreInput').value=day;id('scoreToday').setAttribute('aria-pressed',String(day===today()));
  const name=label.format(new Date(day+'T12:00:00Z'));
  id('scoreDay').textContent=name[0].toUpperCase()+name.slice(1)+' · Hora dominicana';
 }
 const comp=e=>e.competitions?.[0];
 const state=e=>(e.status??comp(e)?.status??{}).type??{};
 function phase(e){
  const s=state(e);if(s.name==='STATUS_POSTPONED'||/cancel|suspend|delay/i.test(s.name??''))return 'other';
  return s.completed?'final':s.state==='in'?'live':'upcoming';
 }
 function text(e){
  const s=state(e),v=e.status??comp(e)?.status??{},p=phase(e),n=Number(v.period||0),clock=v.displayClock||'';
  if(p==='final')return 'Final';
  if(p==='other'){
   if(/cancel/i.test(s.name))return 'Cancelado';
   if(/suspend/i.test(s.name))return 'Suspendido';
   return 'Aplazado o demorado';
  }
  if(p==='upcoming'){const d=new Date(e.date);return Number.isFinite(+d)?hour.format(d)+' RD':'Hora por confirmar';}
  if(/halftime/i.test(s.name))return 'Descanso';
  if(/end_period/i.test(s.name))return league==='mlb'?'Fin de entrada '+n:league==='nhl'?'Fin del período '+n:'Fin del '+n+'.º cuarto';
  if(league==='mlb'){const raw=s.shortDetail??s.detail??'',part=/top/i.test(raw)?'Alta':/bot/i.test(raw)?'Baja':'Entrada';return 'En vivo · '+part+' '+(n||'');}
  const period=league==='nhl'?(n>3?'Prórroga':'P'+n):(n>4?'Prórroga '+(n-4):'C'+n);
  return 'En vivo · '+period+(clock&&clock!=='0.0'?' '+clock:'');
 }
 function score(x){const v=x.score?.displayValue??x.score?.value??x.score;return /^[0-9]+$/.test(String(v??''))?String(v):'–';}
 function clubs(e){return [...(comp(e)?.competitors??[])].sort((a,b)=>Number(a.homeAway==='home')-Number(b.homeAway==='home'));}
 function stageLabels(len){
  return Array.from({length:len},(_,i)=>league==='nba'?(i<4?'C'+(i+1):'PR'+(i-3)):league==='nhl'?(i<3?'P'+(i+1):'EX'+(i-2)):String(i+1));
 }
 function mini(e,t){
  const dst=el('div',null,'desk-detail');
  const venue=comp(e)?.venue?.fullName;if(venue)dst.append(el('p',venue,'notice'));
  const len=Math.max(0,...t.map(x=>x.linescores?.length??0));
  if(len){
   const box=el('div',null,'desk-table-wrap'),table=el('table',null,'desk-table'),caption=el('caption',league==='mlb'?'Carreras por entrada':league==='nhl'?'Goles por período':'Puntos por cuarto');table.append(caption);
   const head=el('tr');for(const x of ['Equipo',...stageLabels(len),'Total']){const th=el('th',x);th.scope='col';head.append(th);}const thead=el('thead');thead.append(head);table.append(thead);
   const tbody=el('tbody');for(const a of t){const tr=el('tr'),team=el('th',a.team?.abbreviation??'Equipo');team.scope='row';tr.append(team);
    for(let i=0;i<len;i++){const v=a.linescores?.[i];tr.append(el('td',v?.displayValue??v?.value??'–'));}tr.append(el('td',score(a)));tbody.append(tr);}
   table.append(tbody);box.append(table);dst.append(box);
  }
  const a=el('a','Ver ficha');a.href='#ficha-'+league+'-'+e.id;a.target='_blank';a.rel='noopener';dst.append(a);return dst;
 }
 function card(e,focused=false){
  let k=nodes.get(String(e.id));const p=phase(e),t=clubs(e),market=window.SilverScoreLine?.(e,league)||'',sig=JSON.stringify([p,text(e),market,t.map(v=>[score(v),v.winner,v.linescores])]);
  if(k?.sig===sig)return k.wrap;
  if(!k){const wrap=el('div',null,'desk-item'),body=el('details',null,'desk-card'),summary=el('summary');wrap.setAttribute('role','listitem');body.append(summary);wrap.append(body);k={wrap,body,summary};nodes.set(String(e.id),k);}
  const cap=el('div',null,'desk-card-cap'),lab=el('span',text(e),'desk-status desk-'+p);
  const toggle=el('span','+', 'desk-more');toggle.setAttribute('aria-hidden','true');cap.append(lab,toggle);
  const lines=el('div',null,'desk-lines');
  for(const x of t){
   const row=el('span',null,'desk-team'),abbr=x.team?.abbreviation??'–';
   row.append(el('b',abbr,'desk-monogram'),el('span',x.team?.shortDisplayName??x.team?.displayName??abbr,'desk-team-name'),el('strong',p==='upcoming'?'–':score(x),(p==='final'&&x.winner?'desk-winner':'')));
   if(x.team?.logo?.startsWith('https://')){const img=el('img');img.src=x.team.logo;img.alt='';img.width=28;img.height=28;img.onload=()=>row.firstChild.replaceWith(img)}
   lines.append(row);
  }
  k.summary.onclick=ev=>{ev.preventDefault();window.ficha(league,e.id,e)};
  k.summary.setAttribute('aria-haspopup','dialog');toggle.textContent='Ficha';toggle.style.width='auto';toggle.style.fontSize='14px';
  k.summary.replaceChildren(cap,lines);if(market)k.summary.append(el('small',market,'desk-market'));k.body.querySelector('.desk-detail')?.remove();
  k.body.append(mini(e,t));k.sig=sig;return k.wrap;
 }
 function setStatus(){
  const got=events.length;
  status.hidden=got>0&&grid.childElementCount>0&&!failed;
  if(failed)status.textContent=got?'El servicio no actualizó. Se muestra el último corte disponible.':'No se pudo cargar esta cartelera. Toca Actualizar para reintentar.';
  else if(!got)status.textContent='No hay partidos para esta liga en la fecha elegida.';
  else if(!grid.childElementCount)status.textContent='No hay partidos que coincidan con el filtro.';
 }
 function render(){
  const counts={all:events.length,live:0,final:0,upcoming:0};
  for(const e of events){const p=phase(e);if(p!=='other')counts[p]++;}
  for(const b of filters){const k=b.dataset.status;b.textContent=captions[k]+' '+counts[k];b.setAttribute('aria-pressed',String(mode===k));}
  const list=events.filter(e=>mode==='all'||phase(e)===mode).sort((a,b)=>order[phase(a)]-order[phase(b)]||Date.parse(a.date)-Date.parse(b.date));
  if(league==='nba'){try{const fav=JSON.parse(localStorage.getItem('ss-fav')||'[]'),rank=e=>Number(clubs(e).some(x=>fav.includes(String(x.team.id))));list.sort((a,b)=>rank(b)-rank(a))}catch{}}const desired=list.map(e=>card(e));
  for(const child of [...grid.children])if(!desired.includes(child))child.remove();
  for(let i=0;i<desired.length;i++)if(grid.children[i]!==desired[i])grid.insertBefore(desired[i],grid.children[i]??null);
  setStatus();
 }
 document.addEventListener('favorites',render); async function load(){
  if(flight)return;flight=true;const seq=++request,l=league,d=day;
  id('scoreRefresh').disabled=true;
  try{
   const res=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+api[l]+'/scoreboard?dates='+d.replaceAll('-','')+'&limit=100',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(8000)});
   if(!res.ok)throw Error('Datos no disponibles');
   const r=await res.json();if(seq!==request)return;
   events=(r.events??[]).filter(e=>/^\d+$/.test(String(e.id))&&clubs(e).length>=2);
   failed=false;render();
  }catch{
   if(seq!==request)return;failed=true;setStatus();
  }finally{if(seq===request){flight=false;id('scoreRefresh').disabled=false;}}
 }
 function reset(change){
  change();request++;events=[];nodes.clear();grid.replaceChildren();flight=false;failed=false;refreshLabel();status.hidden=false;status.textContent='Consultando la cartelera…';load();
 }
 function choose(target){
  if(api[target]&&target!==league)reset(()=>{league=target;mode='all';id('scoreTitle').textContent='Marcadores '+league.toUpperCase();});
 }
 function date(next,follow){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(next)||isNaN(Date.parse(next)))return;
  auto=follow;
  if(next===day){refreshLabel();return;}
  reset(()=>{day=next;mode='all';});
 }
 id('scoreBack').onclick=()=>date(plus(day,-1),false);
 id('scoreNext').onclick=()=>date(plus(day,1),false);
 id('scoreToday').onclick=()=>date(today(),true);
 id('scoreInput').onchange=()=>date(id('scoreInput').value,false);
 id('scoreRefresh').onclick=()=>load();
 for(const b of filters)b.onclick=()=>{mode=b.dataset.status;render();};
 document.addEventListener('silver-league',e=>choose(e.detail));
 choose(location.hash.match(/^#(mlb|nhl)(?:-|$)/)?.[1]||'nba');
 function tick(){if(document.visibilityState!=='visible')return;if(auto&&day!==today())date(today(),true);else if(day===today())load();}
 setInterval(tick,30000);document.addEventListener('visibilitychange',tick);
})();
