'use strict';
(()=>{
 const config={mlb:'baseball/mlb',nhl:'hockey/nhl',lidom:'lidom'}, leagues=Object.keys(config);
 const lidom={'667':'Águilas Cibaeñas','668':'Toros del Este','669':'Estrellas Orientales','670':'Gigantes del Cibao','671':'Leones del Escogido','672':'Tigres del Licey'};
 // Canonical MLB team IDs verified against StatsAPI /api/v1/teams?sportId=1.
 const baseball=[[133,"ATH","Athletics"],[134,"PIT","Pittsburgh Pirates"],[135,"SD","San Diego Padres"],[136,"SEA","Seattle Mariners"],[137,"SF","San Francisco Giants"],[138,"STL","St. Louis Cardinals"],[139,"TB","Tampa Bay Rays"],[140,"TEX","Texas Rangers"],[141,"TOR","Toronto Blue Jays"],[142,"MIN","Minnesota Twins"],[143,"PHI","Philadelphia Phillies"],[144,"ATL","Atlanta Braves"],[145,"CWS","Chicago White Sox"],[146,"MIA","Miami Marlins"],[147,"NYY","New York Yankees"],[158,"MIL","Milwaukee Brewers"],[108,"LAA","Los Angeles Angels"],[109,"AZ","Arizona Diamondbacks"],[110,"BAL","Baltimore Orioles"],[111,"BOS","Boston Red Sox"],[112,"CHC","Chicago Cubs"],[113,"CIN","Cincinnati Reds"],[114,"CLE","Cleveland Guardians"],[115,"COL","Colorado Rockies"],[116,"DET","Detroit Tigers"],[117,"HOU","Houston Astros"],[118,"KC","Kansas City Royals"],[119,"LAD","Los Angeles Dodgers"],[120,"WSH","Washington Nationals"],[121,"NYM","New York Mets"]].map(([id,abbreviation,displayName])=>({id:String(id),abbreviation,displayName}));
 const espn=l=>'https://site.api.espn.com/apis/site/v2/sports/'+config[l]+'/', mlb='https://statsapi.mlb.com/api/v1/';
 const idOK=v=>/^\d{1,15}$/.test(String(v??'')), clean=v=>String(v??'').trim().slice(0,120);
 const key=(l,k)=>'ss-'+l+'-fav-'+k+'-v1';
 const read=(l,k,d)=>{try{return JSON.parse(localStorage.getItem(key(l,k)))??d}catch{return d}};
 const save=(l,k,v)=>{try{localStorage.setItem(key(l,k),JSON.stringify(v));return true}catch{return false}};
 const list=(l,k)=>{const r=read(l,k,[]);return Array.isArray(r)?r:[]};
 const teams=l=>l==='lidom'?Object.entries(lidom).map(([id,displayName])=>({id,displayName})):l==='mlb'?baseball:typeof SILVER_TEAMS!=='undefined'?SILVER_TEAMS[l]||[]:[];
 const mlbCode=c=>({ARI:'AZ',CHW:'CWS',WSN:'WSH',WAS:'WSH',KCR:'KC',SDP:'SD',SFG:'SF',TBR:'TB',OAK:'ATH'}[String(c||'').toUpperCase()]||String(c||'').toUpperCase());
 function canonicalTeam(l,id,code){const raw=String(id??'');if(l!=='mlb')return raw;if(baseball.some(t=>t.id===raw))return raw;return baseball.find(t=>t.abbreviation===mlbCode(code))?.id||'';}
 const teamName=(l,id)=>teams(l).find(t=>String(t.id)===String(id))?.displayName||'Equipo';
 const followed=l=>new Set(list(l,'teams').filter(idOK).map(String));
 const players=l=>list(l,'players').filter(p=>p&&idOK(p.id)&&idOK(p.club)&&p.name);
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
 const btn=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b};
 const get=async url=>{const res=await fetch(url,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(11000)});if(!res.ok)throw Error('Fuente no disponible');return res.json()};
 const rd=(offset=0)=>new Date(Date.now()-14400000+offset*86400000).toISOString().slice(0,10);
 const year=()=>Number(rd().slice(0,4))-Number(Number(rd().slice(5,7))<7);
 const runtime=Object.fromEntries(leagues.map(l=>[l,{last:0,busy:false,ui:null}]));
 const active=l=>read(l,'enabled',false)===true;
 const changed=()=>document.dispatchEvent(new Event('favorites'));
 function toggleTeam(l,id){
  if(!leagues.includes(l)||!teams(l).some(t=>String(t.id)===String(id)))return false;
  id=String(id);const set=followed(l);if(set.has(id))set.delete(id);else set.add(id);
  if(!save(l,'teams',[...set]))return false;changed();return true;
 }
 function togglePlayer(l,p){
  if(!leagues.includes(l)||!idOK(p?.id)||!idOK(p?.club)||!clean(p.name)||!teams(l).some(t=>String(t.id)===String(p.club)))return false;
  const old=players(l),id=String(p.id);const exists=old.some(x=>x.id===id);
  if(!exists&&old.length>=40)return false;
  if(!save(l,'players',exists?old.filter(x=>x.id!==id):[...old,{id,club:String(p.club),name:clean(p.name),clubName:teamName(l,p.club)}]))return false;
  changed();return true;
 }
 const api=window.SilverLeagueFavorites={
  isTeam:(l,id,code)=>leagues.includes(l)&&followed(l).has(canonicalTeam(l,id,code)),
  canonicalTeam,
  isPlayer:(l,id)=>leagues.includes(l)&&players(l).some(x=>x.id===String(id)),
  toggleTeam,togglePlayer,
  open(l){const ui=runtime[l]?.ui;if(ui&&currentLeague()===l){ui.details.open=!ui.details.open;visiblePanels();}},
  teamButton(l,t){if(!leagues.includes(l)||!idOK(t?.id??t))return null;const id=canonicalTeam(l,t?.id??t,t?.abbreviation??t?.code);if(!teams(l).some(x=>String(x.id)===id))return null;
   const b=btn('',()=>{toggleTeam(l,id);update()});const update=()=>{const yes=api.isTeam(l,id);b.textContent=yes?'★ Equipo favorito':'☆ Seguir equipo';b.setAttribute('aria-pressed',String(yes))};b.className='nba-favorite-star';update();return b;},
  playerButton(l,p){if(!leagues.includes(l)||!idOK(p?.id)||!idOK(p?.club)||!teams(l).some(t=>String(t.id)===String(p.club)))return null;const b=btn('',()=>{togglePlayer(l,p);update()});const update=()=>{const yes=api.isPlayer(l,p.id);b.textContent=yes?'★ Jugador favorito':'☆ Seguir jugador';b.setAttribute('aria-pressed',String(yes))};b.className='nba-favorite-star';update();return b;}
 };
 async function roster(l,c){
  if(!teams(l).some(t=>String(t.id)===String(c)))return [];
  if(l==='lidom'||l==='mlb'){
   const r=await get(mlb+'teams/'+c+'/roster?rosterType=active'+(l==='lidom'?'&season='+year():''));
   if(String(r.teamId)!==String(c)||!Array.isArray(r.roster))throw Error('Plantilla no disponible');
   return r.roster.map(x=>({id:String(x.person?.id),name:clean(x.person?.fullName)})).filter(x=>idOK(x.id)&&x.name);
  }
  const d=await get(espn(l)+'teams/'+c+'/roster');
  if(!Array.isArray(d.athletes))throw Error('Plantilla no disponible');
  return d.athletes.flatMap(x=>Array.isArray(x.items)?x.items:[x]).map(x=>({id:String(x.id),name:clean(x.displayName||x.fullName)})).filter(x=>idOK(x.id)&&x.name);
 }
 function refresh(l){
  const u=runtime[l].ui;if(!u)return;
  const selected=followed(l),p=players(l);
  u.teamRows.replaceChildren();u.playerRows.replaceChildren();
  for(const t of teams(l).filter(t=>selected.has(String(t.id)))){const r=el('div',null,'nba-fav-row');const link=btn('★ '+t.displayName,()=>window.SilverTeamProfile?.open(l,{id:t.id,name:t.displayName,code:t.abbreviation}));link.className='sap-name-link';r.append(link,btn('Quitar',()=>toggleTeam(l,t.id)));u.teamRows.append(r)}
  if(!selected.size)u.teamRows.append(el('p','No sigues equipos todavía.','notice'));
  for(const x of p){const r=el('div',null,'nba-fav-row');const link=btn('★ '+x.name+' · '+x.clubName,()=>window.SilverAthleteProfile?.open(l,x));link.className='sap-name-link';r.append(link,btn('Quitar',()=>togglePlayer(l,x)));u.playerRows.append(r)}
  if(!p.length)u.playerRows.append(el('p','No sigues jugadores todavía.','notice'));
  u.toggle.textContent=active(l)?'Desactivar avisos':'Activar avisos';u.toggle.setAttribute('aria-pressed',String(active(l)));
  u.history.replaceChildren();
  const old=list(l,'history');if(!old.length)u.history.append(el('li','No hay avisos registrados.'));
  else for(const r of old.slice(0,12))u.history.append(el('li',r.text+' · '+new Date(r.when).toLocaleString('es-DO',{timeZone:'America/Santo_Domingo',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})+' RD'));
 }
 function panel(l,host){
  const details=el('details',null,'nba-fav-panel league-favorites');details.id=l+'-favorites';details.hidden=true;
  const summary=el('summary','Minimizar favoritos · '+l.toUpperCase()+' ▲');details.append(summary);
  const body=el('div',null,'league-fav-body'),selector=el('select'),rosterBox=el('div',null,'nba-fav-roster'),teamRows=el('div'),playerRows=el('div');
  selector.setAttribute('aria-label','Elegir equipo '+l.toUpperCase());selector.add(new Option('Elegir equipo',''));
  for(const t of teams(l).slice().sort((a,b)=>a.displayName.localeCompare(b.displayName)))selector.add(new Option(t.displayName,t.id));
  const status=el('p','','notice');status.setAttribute('role','status');
  let rev=0;
  const load=async()=>{const token=++rev,c=selector.value;rosterBox.replaceChildren();if(!idOK(c))return;
   rosterBox.append(el('p','Consultando plantilla…','notice'));
   try{
    const r=await roster(l,c);if(token!==rev)return;rosterBox.replaceChildren();
    if(!r.length){rosterBox.append(el('p','Sin plantilla disponible en esta fuente.','notice'));return}
    const pick=el('select');pick.setAttribute('aria-label','Jugador de '+teamName(l,c));pick.add(new Option('Elegir jugador',''));
    for(const p of r.sort((a,b)=>a.name.localeCompare(b.name)))pick.add(new Option(p.name,p.id));
    rosterBox.append(pick,btn('Añadir jugador',()=>{const p=r.find(x=>x.id===pick.value);if(!p)return;if(api.isPlayer(l,p.id)){status.textContent='Ya sigues a '+p.name;return}if(togglePlayer(l,{...p,club:c})){status.textContent='Añadido: '+p.name;pick.value=''}else status.textContent='No se pudo añadir. Máximo 40 jugadores por liga.'}));
   }catch{if(token===rev)rosterBox.replaceChildren(el('p','No pudimos consultar la plantilla.','notice'),btn('Reintentar',load))}
  };
  selector.onchange=load;
  const add=btn('Marcar equipo favorito',()=>{const id=selector.value;if(!idOK(id))return;if(api.isTeam(l,id)){status.textContent='Ya sigues a '+teamName(l,id);return}if(toggleTeam(l,id))status.textContent='Añadido: '+teamName(l,id)});
  const toggle=btn('Activar avisos',()=>{const enabled=!active(l);if(!save(l,'enabled',enabled)){status.textContent='No se pudo guardar.';return}if(enabled){save(l,'snapshot',{});runtime[l].last=0}refresh(l);status.textContent=enabled?'Avisos activos. Primer corte de referencia…':'Avisos desactivados.';if(enabled)poll(l)});
  const perm=btn('Permitir avisos del dispositivo',async()=>{if(!('Notification'in window)){status.textContent='Avisos del dispositivo no disponibles.';return}try{status.textContent=await Notification.requestPermission()==='granted'?'Permiso concedido. Los datos solo se consultan con la web visible.':'Sin permiso del dispositivo. Se conservan avisos en pantalla.'}catch{status.textContent='No se pudo solicitar permiso.'}});
  const log=el('details'),history=el('ul',null,'nba-fav-history');log.append(el('summary','Historial de avisos'),history);
  body.append(el('p','Selecciona tu equipo; también puedes elegir jugadores de su plantilla.','notice'),selector,add,rosterBox,el('h3','Mis equipos'),teamRows,el('h3','Mis jugadores'),playerRows,el('h3','Avisos de '+l.toUpperCase()),el('p','Inicio/final y estadísticas finales confirmadas mientras Silver Sport esté visible. Los avisos con la app cerrada no están activados. Para un jugador que cambie de club, actualiza el favorito.','notice'),toggle,perm,status,log);
  details.append(body);host.after(details);runtime[l].ui={details,teamRows,playerRows,toggle,status,history};details.addEventListener('toggle',visiblePanels);refresh(l);
 }
 const currentLeague=()=>/^#(mlb|nhl|lidom)(?:-|$)/.exec(window.SilverRoute?.hash||location.hash)?.[1];
 function visiblePanels(){
  const l=currentLeague();
  for(const x of leagues){
   const u=runtime[x].ui;if(!u)continue;
   if(l!==x&&u.details.open)u.details.open=false;
   u.details.hidden=l!==x||!u.details.open;
  }
  const local=document.querySelector('.lidom-fav-link');
  const main=document.querySelector('.nba-score-favorites');
  if(local){local.setAttribute('aria-controls','lidom-favorites');local.setAttribute('aria-expanded',String(l==='lidom'&&!!runtime.lidom.ui?.details.open));}
  if(main&&['mlb','nhl'].includes(l)){main.setAttribute('aria-controls',l+'-favorites');main.setAttribute('aria-expanded',String(!!runtime[l].ui?.details.open));}
  else if(main){main.removeAttribute('aria-controls');main.removeAttribute('aria-expanded');}
 }
 function notify(l,id,text){
  if(!active(l)||document.hidden)return;
  const old=list(l,'history');if(old.some(x=>x.id===id))return;
  if(!save(l,'history',[{id,text,when:Date.now()},...old].slice(0,80)))return;refresh(l);
  let toast=document.getElementById('leagueFavoriteLive');if(!toast){toast=el('aside',null,'nba-fav-toast');toast.id='leagueFavoriteLive';toast.setAttribute('role','status');document.body.append(toast)}
  toast.hidden=false;toast.textContent=l.toUpperCase()+' · '+text;clearTimeout(runtime.toast);runtime.toast=setTimeout(()=>toast.hidden=true,10000);
  if('Notification'in window&&Notification.permission==='granted'&&'serviceWorker'in navigator)navigator.serviceWorker.getRegistration().then(reg=>reg?.showNotification('Silver Sport · '+l.toUpperCase()+' favoritos',{body:text,tag:'ss-fav-'+l+'-'+id,icon:new URL('silver-sport-192.png',document.baseURI).pathname,data:{route:'/#'+l}})).catch(()=>{});
 }
 function espnGame(e){
  const c=e.competitions?.[0]?.competitors||[],t=(e.status??e.competitions?.[0]?.status)?.type||{};
  if(!idOK(e.id)||c.length!==2||c.some(x=>!idOK(x.team?.id))||/cancel|postpon|suspend|delay/i.test(t.name||''))return null;
  const state=t.completed||t.state==='post'?'final':t.state==='in'?'live':t.state==='pre'?'pre':null;if(!state)return null;
  return {id:String(e.id),state,teams:c.map(x=>({id:String(x.team.id),name:clean(x.team.shortDisplayName||x.team.displayName),score:x.score?.displayValue??x.score}))};
 }
 function baseballGame(l,g){
  const sides=['away','home'].map(k=>g.teams?.[k]),s=g.status;if(!idOK(g.gamePk)||sides.some(x=>!teams(l).some(t=>String(t.id)===String(x?.team?.id)))||/cancel|postpon|suspend|delay/i.test(s?.detailedState||''))return null;
  const state=s?.abstractGameState==='Final'?'final':s?.abstractGameState==='Live'?'live':s?.abstractGameState==='Preview'?'pre':null;if(!state)return null;
  return {id:String(g.gamePk),state,teams:sides.map(x=>({id:String(x.team.id),name:teamName(l,x.team.id),score:x.score}))};
 }
 async function schedule(l){
  // ESPN rejects some cross-year date ranges (HTTP 400); use separate RD calendar days.
  const data=await Promise.all([rd(-1),rd()].map(d=>get(l!=='nhl'?mlb+'schedule?sportId='+(l==='lidom'?'17&leagueId=131':'1')+'&date='+d:espn(l)+'scoreboard?dates='+d.replaceAll('-','')+'&limit=100')));
  if(data.some(d=>!Array.isArray(l!=='nhl'?d.dates:d.events)))throw Error('Jornada incompleta');
  const rows=data.flatMap(d=>l!=='nhl'?d.dates.flatMap(x=>(x.games||[]).map(g=>baseballGame(l,g))):d.events.map(espnGame)).filter(Boolean);
  return [...new Map(rows.map(x=>[x.id,x])).values()];
 }
 const val=v=>v!==null&&v!==undefined&&/^\d+(?:\.\d+)?$/.test(String(v));
 function finalEspn(l,data){
  const rows=new Map(),groups=data.boxscore?.players;
  if(!Array.isArray(groups)||!groups.length)throw Error('Sin boxscore');
  for(const t of groups)for(const g of t.statistics||[])for(const r of g.athletes||[]){
   const id=String(r.athlete?.id);if(!idOK(id)||r.didNotPlay||!Array.isArray(r.stats))continue;
   const labels=g.labels||g.names||[],kind=String(g.type||g.name||'').toLowerCase(),known=l==='nhl'?{G:'goles',A:'asist.',PTS:'puntos',SOG:'tiros a puerta',SV:'paradas',GA:'goles recibidos'}:kind.includes('pitch')?{H:'hits permitidos',HR:'HR permitidos',R:'carreras permitidas',K:'ponches lanzados',SO:'ponches lanzados',IP:'IP',ER:'carreras limpias'}:kind.includes('bat')?{H:'hits',HR:'HR',RBI:'impulsadas',R:'carreras'}:{};
   const old=rows.get(id)||new Map();
   for(let i=0;i<labels.length;i++){const k=known[String(labels[i]).toUpperCase()];if(k&&val(r.stats[i]))old.set(k,String(r.stats[i]))}
   if(old.size)rows.set(id,old);
  }
  return rows;
 }
 function finalBaseball(data){
  if(!data.teams?.away?.players||!data.teams?.home?.players)throw Error('Sin boxscore');
  const rows=new Map();
  for(const side of ['away','home'])for(const p of Object.values(data.teams[side].players)){
   const id=String(p.person?.id);if(!idOK(id))continue;
   const b=p.stats?.batting,pit=p.stats?.pitching,old=new Map();
   if(b&&[b.plateAppearances,b.atBats,b.baseOnBalls,b.runs,b.hits].some(v=>Number(v)>0)){for(const [k,title] of [['hits','hits'],['homeRuns','HR'],['rbi','impulsadas'],['runs','carreras']])if(val(b[k]))old.set(title,String(b[k]));}
   if(pit&&[pit.battersFaced,pit.numberOfPitches,pit.outs,pit.strikeOuts].some(v=>Number(v)>0)){for(const [k,title] of [['inningsPitched','IP'],['strikeOuts','ponches'],['earnedRuns','carreras limpias']])if(val(pit[k]))old.set(title,String(pit[k]));}
   if(old.size)rows.set(id,old);
  }return rows;
 }
 async function playerFinal(l,g,p){
  const data=await get(l!=='nhl'?mlb+'game/'+g.id+'/boxscore':espn(l)+'summary?event='+g.id),stats=l!=='nhl'?finalBaseball(data):finalEspn(l,data);
  for(const x of p){const row=stats.get(x.id);if(row?.size&&players(l).some(v=>v.id===x.id)&&active(l)&&!document.hidden)notify(l,g.id+':player:'+x.id,x.name+' · Final: '+[...row].map(([k,v])=>v+' '+k).join(', '))}
 }
 async function poll(l){
  const rt=runtime[l],now=Date.now();if(rt.busy||document.hidden||!active(l)||navigator.onLine===false||now-rt.last<20000)return;
  const t=followed(l),p=players(l);if(!t.size&&!p.length)return;rt.busy=true;rt.last=now;
  try{
   const games=await schedule(l),prior=read(l,'snapshot',{}),next={};
   if(!active(l)||document.hidden)return;
   for(const g of games){const ids=g.teams.map(t=>t.id),team=ids.some(id=>t.has(id)),matched=p.filter(x=>ids.includes(String(x.club)));if(!team&&!matched.length)continue;
    const b=prior[g.id];next[g.id]={state:g.state,pending:false};
    const title=g.teams.map(x=>x.name).join(' vs. ');
    if(b?.state==='pre'&&g.state==='live')notify(l,g.id+':start',(team?'Comenzó: ':'Comenzó el partido del equipo de '+matched.map(x=>x.name).join(', ')+': ')+title);
    if(b&&['pre','live'].includes(b.state)&&g.state==='final'&&team)notify(l,g.id+':final','Final: '+g.teams.map(x=>x.name+' '+(x.score??'–')).join(' · '));
    if(b&&matched.length&&g.state==='final'&&(b.state!=='final'||b.pending)){next[g.id].pending=true;try{if(!document.hidden&&active(l)){await playerFinal(l,g,matched);next[g.id].pending=false}}catch{}}
   }
   if(active(l))save(l,'snapshot',next);
   if(rt.ui)rt.ui.status.textContent='Último corte '+new Date().toLocaleTimeString('es-DO',{timeZone:'America/Santo_Domingo',hour:'2-digit',minute:'2-digit'})+' RD';
  }catch{if(rt.ui)rt.ui.status.textContent='No se actualizó la fuente. Reintentaremos automáticamente.'}
  finally{rt.busy=false}
 }
 function all(){for(const l of leagues)poll(l)}
 const main=document.getElementById('scoreStatus'),local=document.getElementById('lidom-status');
 if(main){panel('mlb',main);panel('nhl',main)}if(local)panel('lidom',local);
 visiblePanels();document.addEventListener('silver-view',visiblePanels);document.addEventListener('silver-league',visiblePanels);window.addEventListener('hashchange',visiblePanels);
 document.addEventListener('favorites',()=>{for(const l of leagues)refresh(l);all()});window.addEventListener('storage',e=>{if(leagues.some(l=>e.key?.startsWith('ss-'+l+'-fav-'))){for(const l of leagues)refresh(l);all()}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)all()});window.addEventListener('online',all);
 setInterval(all,60000);all();
})();
