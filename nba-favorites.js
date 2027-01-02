'use strict';
(()=> {
 const base='https://site.api.espn.com/apis/site/v2/sports/basketball/nba/';
 const PK='ss-nba-player-fav-v1',AK='ss-nba-fav-alerts-v1',SK='ss-nba-fav-snapshot-v1',HK='ss-nba-fav-history-v1',TK='ss-fav';
 const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
 const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
 const idOK=x=>/^\d{1,15}$/.test(String(x??''));
 const clean=x=>String(x??'').trim().slice(0,100);
 const playerList=()=>{const p=get(PK,[]);return Array.isArray(p)?p.filter(p=>p&&idOK(p.id)&&idOK(p.club)&&p.name):[]};
 const teamList=()=>{const t=get(TK,[]);return new Set(Array.isArray(t)?t.map(String).filter(idOK):[])};
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 const button=(text,fn)=>{const b=el('button',text);b.type='button';b.onclick=fn;return b};
 const day=(offset=0)=>new Date(Date.now()-14400000+offset*86400000).toISOString().slice(0,10).replaceAll('-','');
 const request=async s=>{const r=await fetch(base+s,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error();return r.json()};
 const teams=()=>typeof NBA_TEAMS!=='undefined'?NBA_TEAMS:[];
 const teamName=id=>teams().find(t=>String(t.id)===String(id))?.displayName||'Equipo NBA';
 let panel,playersBox,historyBox,roster,status,toggle,system,teamPicker,loading=0,toastTimer,busy=false,lastPoll=0;
 const publicApi={
  isPlayer:p=>playerList().some(x=>x.id===String(p.id)),
  togglePlayer(p){
   if(!idOK(p?.id)||!idOK(p?.club)||!clean(p.name))return false;
   const rows=playerList(),id=String(p.id),found=rows.some(x=>x.id===id);
   if(!found&&rows.length>=40){status&&(status.textContent='Máximo de 40 jugadores favoritos. Quita uno para añadir otro.');return false}
   if(!put(PK,found?rows.filter(x=>x.id!==id):[...rows,{id,club:String(p.club),name:clean(p.name),clubName:clean(p.clubName)||teamName(p.club)}]))return false;
   document.dispatchEvent(new Event('favorites'));return true;
  },
  teamButton(team){
   const id=String(team?.id??team);if(!idOK(id))return null;const b=button('',()=>{const v=teamList();if(v.has(id))v.delete(id);else v.add(id);if(put(TK,[...v]))document.dispatchEvent(new Event('favorites'));refresh()});
   const refresh=()=>{const yes=teamList().has(id);b.textContent=yes?'★ Equipo favorito':'☆ Seguir equipo';b.setAttribute('aria-pressed',String(yes));};b.className='nba-favorite-star';refresh();return b;
  },
  playerButton(p){
   const b=button('',()=>{publicApi.togglePlayer(p);refresh()});
   const refresh=()=>{const yes=publicApi.isPlayer(p);b.textContent=yes?'★ Jugador favorito':'☆ Añadir a favoritos';b.setAttribute('aria-pressed',String(yes));};
   b.className='nba-favorite-star';refresh();return b;
  }
 };
 window.SilverNBAFavorites=publicApi;
 function showHistory(){
  if(!historyBox)return;
  const rows=get(HK,[]);historyBox.replaceChildren();
  if(!Array.isArray(rows)||!rows.length){historyBox.append(el('li','No hay avisos registrados.'));return}
  for(const x of rows.slice(0,12))historyBox.append(el('li',x.text+' · '+new Date(x.when).toLocaleString('es-DO',{timeZone:'America/Santo_Domingo',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})+' RD'));
 }
 function refresh(){
  if(!panel)return;
  const p=playerList();
  playersBox.replaceChildren();
  if(!p.length)playersBox.append(el('p','Aún no sigues jugadores. Elige un equipo para ver su plantilla.','notice'));
  for(const x of p){const r=el('div',null,'nba-fav-row');const link=button('★ '+x.name+' · '+x.clubName,()=>window.SilverAthleteProfile?.open('nba',{...x,source:'espn'}));link.className='sap-name-link';r.append(link,button('Quitar',()=>publicApi.togglePlayer(x)));playersBox.append(r)}
  toggle.setAttribute('aria-pressed',String(get(AK,false)===true));toggle.textContent=get(AK,false)===true?'Desactivar avisos':'Activar avisos';
  showHistory();
 }
 async function loadRoster(){
  const seq=++loading,club=String(teamPicker.value);roster.replaceChildren();
  if(!idOK(club))return;
  roster.append(el('p','Consultando plantilla…','notice'));
  try{
   const data=await request('teams/'+club+'/roster?region=us&lang=en&contentorigin=espn');
   if(seq!==loading)return;
   const entries=(data.athletes||[]).flatMap(a=>Array.isArray(a.items)?a.items:[a]);
   const rows=entries.filter(x=>idOK(x.id)&&clean(x.displayName||x.fullName)).sort((a,b)=>String(a.displayName||a.fullName).localeCompare(String(b.displayName||b.fullName)));
   roster.replaceChildren();
   if(!rows.length){roster.append(el('p','No hay plantilla disponible ahora.','notice'));return}
   const picker=el('select');picker.setAttribute('aria-label','Jugador de '+teamName(club));picker.add(new Option('Selecciona un jugador',''));
   for(const x of rows)picker.add(new Option(x.displayName||x.fullName,String(x.id)));
   roster.append(picker,button('Añadir jugador',()=>{const x=rows.find(p=>String(p.id)===picker.value);if(!x)return;const p={id:String(x.id),name:x.displayName||x.fullName,club,clubName:teamName(club)};if(publicApi.isPlayer(p)){status.textContent='Ya sigues a '+p.name;return}if(publicApi.togglePlayer(p)){status.textContent='Añadido: '+p.name;picker.value='';}}));
  }catch{if(seq===loading){roster.replaceChildren(el('p','No se pudo cargar la plantilla.','notice'),button('Reintentar',loadRoster))}}
 }
 function mount(){
  const out=document.getElementById('extraBody');if(!out||panel)return;
  panel=el('section',null,'nba-fav-panel');panel.hidden=true;
  panel.append(el('h3','Mis jugadores favoritos'),el('p','Elige un equipo y añade los jugadores que quieras seguir.','notice'));
  teamPicker=el('select');teamPicker.setAttribute('aria-label','Equipo para elegir jugador');teamPicker.add(new Option('Elegir equipo NBA',''));
  for(const t of teams().slice().sort((a,b)=>a.displayName.localeCompare(b.displayName)))teamPicker.add(new Option(t.displayName,t.id));
  teamPicker.onchange=loadRoster;
  roster=el('div',null,'nba-fav-roster');playersBox=el('div');
  status=el('p','','notice');status.setAttribute('role','status');
  toggle=button('Activar avisos',()=>{const active=get(AK,false)===true;if(!put(AK,!active)){status.textContent='No se pudieron guardar tus preferencias.';return}if(!active){put(SK,{});lastPoll=0}refresh();status.textContent=active?'Avisos desactivados.':'Avisos activos mientras Silver Sport esté abierto. Primer corte de referencia…';if(!active)poll()});
  system=button('Permitir avisos del dispositivo',async()=>{if(!('Notification' in window)){status.textContent='El dispositivo no admite avisos del sistema.';return}try{const p=await Notification.requestPermission();status.textContent=p==='granted'?'Permiso concedido. Tus avisos solo se consultan con Silver Sport visible.':'Permiso no concedido. Los avisos de la página siguen disponibles.'}catch{status.textContent='No se pudo solicitar permiso; se mantienen los avisos en pantalla.'}});
  historyBox=el('ul',null,'nba-fav-history');
  const h=el('details');h.append(el('summary','Historial de avisos'),historyBox);
  panel.append(teamPicker,roster,playersBox,el('h3','Avisos de equipos y jugadores'),el('p','Inicio y final de los partidos de tus equipos; resumen final confirmado de tus jugadores. Solo con Silver Sport visible. No activa avisos con la app cerrada.','notice'),toggle,system,status,h);
  out.after(panel);
  const syncTab=()=>{panel.hidden=document.getElementById('extra')?.firstElementChild?.getAttribute('aria-pressed')!=='true'};
  new MutationObserver(syncTab).observe(document.getElementById('extra'),{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
  syncTab();refresh();
 }
 function notify(key,text){
  const rows=get(HK,[]),old=Array.isArray(rows)?rows:[];
  if(old.some(x=>x.key===key))return;
  if(!put(HK,[{key,text,when:Date.now()},...old].slice(0,80)))return;
  showHistory();let toast=document.getElementById('nbaFavoriteLive');
  if(!toast){toast=el('aside',null,'nba-fav-toast');toast.id='nbaFavoriteLive';toast.setAttribute('role','status');document.body.append(toast)}
  toast.textContent=text;toast.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,10000);
  if('Notification' in window&&Notification.permission==='granted'&&'serviceWorker' in navigator){
   navigator.serviceWorker.getRegistration().then(reg=>reg?.showNotification('Silver Sport · Favoritos',{body:text,icon:new URL('silver-sport-192.png',document.baseURI).pathname,tag:'ss-fav-'+key,data:{route:'/#explorar'}})).catch(()=>{});
  }
 }
 const phase=e=>{const c=e.competitions?.[0],t=(e.status??c?.status)?.type||{};return /cancel|suspend|postpon|delay/i.test(t.name||'')?'other':t.completed||t.state==='post'?'final':t.state==='in'?'live':t.state==='pre'?'pre':'other'};
 const names=cs=>cs.map(x=>x.team?.shortDisplayName||x.team?.displayName||'Equipo NBA').join(' vs. ');
 const scores=cs=>cs.map(x=>(x.team?.shortDisplayName||x.team?.displayName||'Equipo NBA')+' '+(x.score?.displayValue??x.score??'–')).join(' · ');
 async function playerFinal(e,matched){
  const data=await request('summary?event='+e.id),competition=data.header?.competitions?.[0],type=competition?.status?.type,box=data.boxscore?.players||[];
  if(String(competition?.id)!==String(e.id)||!(type?.completed||type?.state==='post')||!box.length)throw Error('Resumen final aún no disponible');
  for(const t of box)for(const g of t.statistics||[])for(const row of g.athletes||[]){
   const p=matched.find(x=>x.id===String(row.athlete?.id));if(!p||row.didNotPlay||!Array.isArray(row.stats)||!get(AK,false)||document.hidden||!playerList().some(x=>x.id===p.id))continue;
   const vals=['PTS','REB','AST'].map(k=>{const i=(g.labels||g.names||[]).indexOf(k);return i>=0&&/^\d+$/.test(String(row.stats[i]))?row.stats[i]:null});
   if(vals.every(x=>x!==null))notify(e.id+':p:'+p.id,p.name+' · Final: '+vals[0]+' pts, '+vals[1]+' reb, '+vals[2]+' ast');
  }
 }
 async function poll(){
  if(busy||document.hidden||!get(AK,false)||navigator.onLine===false||Date.now()-lastPoll<15000)return;
  const players=playerList(),teams=teamList();if(!teams.size&&!players.length)return;
  busy=true;lastPoll=Date.now();
  try{
   const days=await Promise.all([request('scoreboard?dates='+day(-1)+'&limit=100'),request('scoreboard?dates='+day()+'&limit=100')]);
   if(days.some(d=>!Array.isArray(d.events)))throw Error();
   const data={events:[...new Map(days.flatMap(d=>d.events).map(e=>[String(e.id),e])).values()]};
   if(!get(AK,false)||document.hidden)return;
   const prior=get(SK,{}),next={};
   for(const e of data.events){
    if(!idOK(e.id))continue;
    const c=e.competitions?.[0]?.competitors||[];if(c.length!==2)continue;
    const ids=c.map(x=>String(x.team?.id)),watchTeam=ids.some(id=>teams.has(id)),matched=players.filter(p=>ids.includes(String(p.club)));
    if(!watchTeam&&!matched.length)continue;
    const state=phase(e);if(state==='other')continue;
    const before=prior[e.id],watched=Boolean(before);
    next[e.id]={state,pending:false};
    if(watched&&before.state==='pre'&&state==='live')notify(e.id+':start',(watchTeam?'Comenzó: ':'Comenzó el partido del equipo de '+matched.map(x=>x.name).join(', ')+': ')+names(c));
    if(watched&&['pre','live'].includes(before.state)&&state==='final'&&watchTeam)notify(e.id+':final','Final: '+scores(c));
    if(matched.length&&state==='final'&&watched&&(before.state!=='final'||before.pending)){
     next[e.id].pending=true;
     try{if(get(AK,false)&&!document.hidden){await playerFinal(e,matched);next[e.id].pending=false}}catch{}
    }
   }
   if(get(AK,false))put(SK,next);
   status&&(status.textContent='Avisos activos · último corte '+new Date().toLocaleTimeString('es-DO',{timeZone:'America/Santo_Domingo',hour:'2-digit',minute:'2-digit'})+' RD');
  }catch{if(status)status.textContent='No se pudo actualizar. Reintentaremos automáticamente.'}
  finally{busy=false}
 }
 document.addEventListener('favorites',()=>{refresh();poll()});
 window.addEventListener('storage',e=>{if([PK,TK,AK,HK].includes(e.key)){refresh();poll()}});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
 window.addEventListener('online',poll);
 mount();setInterval(poll,60000);poll();
})();
