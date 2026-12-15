'use strict';
const NBAFeed=(()=>{
const web='https://site.web.api.espn.com',site='https://site.api.espn.com/apis/site/v2/sports/basketball/nba',names={rebotes:'REB',puntos:'PTS',asistencias:'AST',triples:'3PT',robos:'STL',tapones:'BLK',perdidas:'TO'};
const clean=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const season=()=>{const d=new Date();return d.getUTCFullYear()+(d.getUTCMonth()>=8?1:0);};
const aliases={nyk:'NY',bkn:'BKN',bro:'BKN',gsw:'GS',nop:'NO',sas:'SA',uta:'UTAH',was:'WSH',oklahoma:'OKC','76ers':'PHI',sixers:'PHI',filadelfia:'PHI',filadelphia:'PHI','nueva york':'NY','nueva orleans':'NO','san antonio':'SA','los angeles lakers':'LAL'};
const team=s=>{const q=clean(s),ref=aliases[q]||q;return NBA_TEAMS.find(t=>[t.abbreviation,t.displayName,t.shortDisplayName,t.location].some(n=>clean(n)===clean(ref)));};
const cache=new Map(),pending=new Map();
async function get(url,ttl=300000){
 const old=cache.get(url);if(old&&Date.now()-old.t<ttl)return old.data;
 if(pending.has(url))return pending.get(url);
 const task=(async()=>{
  const response=await fetch(url,{signal:AbortSignal.timeout(8000),credentials:'omit'});
  if(!response.ok)throw Error('El servicio no respondió a la consulta. Prueba otra vez.');
  const data=await response.json();
  if(cache.size>70)cache.delete(cache.keys().next().value);
  cache.set(url,{t:Date.now(),data});return data;
 })();pending.set(url,task);
 try{return await task;}finally{pending.delete(url);}
}
function identifyPlayer(data,q){
 const key=clean(q);
 const people=(data.results||[]).filter(g=>g.type==='player').flatMap(g=>g.contents||[]).filter(x=>x.defaultLeagueSlug==='nba'&&/a:\d+$/.test(x.uid||''));
 const unique=[...new Map(people.map(p=>[p.uid,p])).values()];
 const exact=unique.find(p=>clean(p.displayName)===key);
 const close=unique.filter(p=>clean(p.displayName).split(' ').join(' ').includes(key));
 if(!exact&&close.length>1){
  const candidates=close.slice(0,4).map(p=>({name:p.displayName,id:p.uid.match(/a:(\d+)$/)?.[1]})).filter(p=>p.id&&typeof p.name==='string');
  throw Object.assign(Error('Hay varios jugadores con ese nombre: '+candidates.map(p=>p.name).join(', ')+'. Escribe el nombre completo.'),{name:'AmbiguousPlayer',candidates});
 }
 if(!exact&&close.length===0)throw Error('No encontré a ese jugador. Prueba con su nombre completo.');
 return exact||close[0];
}
const combos={pra:['puntos','rebotes','asistencias'],pr:['puntos','rebotes'],pa:['puntos','asistencias'],ra:['rebotes','asistencias']};
function playerRows(d,stat,{regularOnly=false,finished=false}={}){
 if(!d.labels?.length||(!Object.hasOwn(names,stat)&&!Object.hasOwn(combos,stat)))return [];
 const rows=[];
 for(const group of d.seasonTypes||[]){
   const name=clean(group.displayName);
   if(/preseason|all star/.test(name)||(regularOnly&&!name.includes('regular season')))continue;
   for(const cat of group.categories||[])for(const row of cat.events||[]){
    const e=d.events?.[row.eventId],date=Date.parse(e?.gameDate);
    if(!e||!Number.isFinite(date)||date>Date.now()||!e.opponent?.abbreviation||(finished&&!['W','L'].includes(e.gameResult)))continue;
    const stats={};
    for(const [k,l] of Object.entries(names)){
      const v=row.stats?.[d.labels.indexOf(l)], str=String(v??'').trim();
      if(/^\d+(?:-\d+)?$/.test(str))stats[k]=Number(str.split('-')[0]);
    }
    const pieces=combos[stat];
    const value=pieces&&pieces.every(k=>Number.isInteger(stats[k]))?pieces.reduce((sum,k)=>sum+stats[k],0):stats[stat];
    if(Number.isInteger(value)){
      const col=key=>String(row.stats?.[d.labels.indexOf(key)]??'').trim();
      const mins=col('MIN'), fg=col('FG'), ft=col('FT'), threes=col('3PT');
      rows.push({id:String(row.eventId),date,opp:String(e.opponent.id),label:(e.atVs==='@'?'@':'')+e.opponent.abbreviation,away:e.atVs==='@',value,stats,
        score:typeof e.score==='string'&&/^\d+\s*-\s*\d+$/.test(e.score)?e.score:null,result:e.gameResult==='W'?'G':e.gameResult==='L'?'P':null,
        mins:/^\d+(?::\d{2}|\.\d+)?$/.test(mins)?mins:null,fg:/^\d+-\d+$/.test(fg)?fg:null,ft:/^\d+-\d+$/.test(ft)?ft:null,threes:/^\d+-\d+$/.test(threes)?threes:null});
    }
   }
 }
 return uniq(rows);
}
function teamRows(d,t,stat){
 const rows=[];
 for(const e of d.events||[]){
  const c=e.competitions?.[0], date=Date.parse(e.date), typ=e.seasonType?.type;
  if(!c||c.status?.type?.completed!==true||typ===1||!Number.isFinite(date)||date>Date.now())continue;
  const a=c.competitors?.find(a=>String(a.id)===String(t.id));
  const b=c.competitors?.find(a=>String(a.id)!==String(t.id));if(!a||!b)continue;
  const sc=x=>Number(x?.score?.value??x?.score?.displayValue??x?.score??NaN),x=sc(a),y=sc(b);
  if(Number.isInteger(x)&&Number.isInteger(y)&&x+y>0)rows.push({id:e.id,date,opp:String(b.id),label:(a.homeAway==='away'?'@':'')+(b.team?.abbreviation||'RIV'),value:stat==='total'?x+y:x-y,stats:{favor:x,contra:y,total:x+y,margen:x-y}});
 }
 return uniq(rows);
}
const uniq=rows=>[...new Map(rows.map(r=>[r.id,r])).values()].sort((a,b)=>b.date-a.date);
const flat=rows=>rows.slice().reverse().map(r=>r.label+':'+r.value).join(' ');
const schedule=(t,y)=>get(site+'/teams/'+t.id+'/schedule?season='+y);
function nextOpponent(d,t){
 const e=(d?.events||[]).filter(x=>Date.parse(x.date)>Date.now()&&x.competitions?.[0]?.status?.type?.completed!==true).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date))[0];
 const x=e?.competitions?.[0]?.competitors?.find(a=>String(a.id)!==String(t.id));
 return x?NBA_TEAMS.find(a=>String(a.id)===String(x.id)):null;
}
async function fetchStats(q){
 const y=season(), isTeam=['total','margen'].includes(q.stat);
 let t,rival=q.rival?team(q.rival):null;
 if(q.rival&&!rival)throw Error('No reconocí el rival «'+q.rival+'». Usa su nombre o código, por ejemplo MIA.');
 let subject,link,rows,getRows, playerId=null,scheduleNow=null,rivalRequest=null;
 if(isTeam){
  t=team(q.subject);if(!t)throw Error('Usa un equipo, por ejemplo «Filadelfia más de 214,5 total vs Orlando».');
  subject=t.displayName;link='https://www.espn.com/nba/team/schedule/_/name/'+t.abbreviation.toLowerCase();
  getRows=async yr=>teamRows(await schedule(t,yr),t,q.stat);
  scheduleNow=await schedule(t,y); rows=teamRows(scheduleNow,t,q.stat);
 }else{
  let p=q.playerRef;
  if(!p){const results=await get(web+'/apis/search/v2?query='+encodeURIComponent(q.subject)+'&limit=15');p=identifyPlayer(results,q.subject);}
  const direct=String(p.id??'');const id=/^\d+$/.test(direct)?direct:String(p.uid?.match(/a:(\d+)$/)?.[1]||'');if(!/^\d+$/.test(id))throw Error('No pude identificar al jugador.');
  playerId=id;subject=p.displayName;link='https://www.espn.com/nba/player/gamelog/_/id/'+id;
  t=q.teamRef||team(p.subtitle);getRows=async yr=>playerRows(await get(web+'/apis/common/v3/sports/basketball/nba/athletes/'+id+'/gamelog?season='+yr),q.stat,{finished:true});
  if(!rival&&t)rivalRequest=schedule(t,y).then(d=>nextOpponent(d,t)).catch(()=>null);
  rows=await getRows(y);
 }
 let inferred=false;
 if(!rival&&t){
   try{rival=rivalRequest?await rivalRequest:nextOpponent(scheduleNow||await schedule(t,y),t);inferred=Boolean(rival);}catch{}
 }
 if(rival&&t&&rival.id===t.id)throw Error('Elige un rival distinto al equipo del jugador.');
 const head=rs=>rival?rs.filter(x=>x.opp===String(rival.id)):[];
 if(rows.length<10||(rival&&head(rows).length<5)){
  try{rows=uniq(rows.concat(await getRows(y-1)));}catch{}
 }
 if(!rows.length)throw Error('El servicio no devolvió partidos finalizados para esa consulta.');
 const headRows=head(rows).slice(0,5), recent=rows.slice(0,10);
 return {subject,rival:rival?.displayName||'',stat:q.stat,direction:q.direction,line:q.line,recent:flat(recent),h2h:flat(headRows),source:'ESPN',sourceUrl:link,playerId,apiRecent:recent,apiHead:headRows,lastDate:new Date(recent[0].date).toISOString(),inferred};
}
function seasonHistory(d,y,excluded){
 const regular=d.seasonTypes?.find(g=>clean(g.displayName).includes('regular season'));
 const source=regular?.summary?.stats?.find(item=>item.type==='avg')?.stats;
 const avg=key=>{
   const raw=String(source?.[d.labels?.indexOf(key)]??'').trim();
   return /^\d+(?:\.\d+)?$/.test(raw)?Number(raw):null;
 };
 const rows=playerRows(d,'puntos',{finished:true}).filter(r=>r.id!==String(excluded));
 return {season:(y-1)+'–'+String(y).slice(-2),stats:{puntos:avg('PTS'),rebotes:avg('REB'),asistencias:avg('AST'),fg:avg('FG%')},rows};
}
async function playerHistory(id,excluded=''){
 id=String(id);
 if(!/^\d+$/.test(id))throw Error('No encontré el identificador del jugador.');
 const y=season(),url=web+'/apis/common/v3/sports/basketball/nba/athletes/'+id+'/gamelog?season='+y;
 return seasonHistory(await get(url),y,excluded);
}
async function chatSlate(day='hoy'){
 const date=new Date(Date.now()+(day==='mañana'?86400000:0));
 const key=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santo_Domingo',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
 const data=await get(site+'/scoreboard?dates='+key.replaceAll('-','')+'&limit=100',60000);
 if(!Array.isArray(data?.events))throw Error('El calendario NBA no está disponible ahora. Inténtalo de nuevo.');
 return (data.events||[]).filter(e=>{
  const d=Date.parse(e.date),st=(e.status??e.competitions?.[0]?.status)?.type;
  return Number.isFinite(d)&&d>Date.now()&&st?.state==='pre'&&!st.completed&&!/postpon|cancel|suspend|delay/i.test(st.name||'')&&
   new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santo_Domingo',year:'numeric',month:'2-digit',day:'2-digit'}).format(d)===key;
 }).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
}
async function roster(t){
 const raw=await get(site+'/teams/'+t.id+'/roster');
 const out=(raw.athletes||[]).flatMap(x=>Array.isArray(x.items)?x.items:[x]).filter(x=>/^\d+$/.test(String(x.id))&&typeof (x.displayName||x.fullName)==='string');
 return [...new Map(out.map(x=>[String(x.id),{id:String(x.id),displayName:x.displayName||x.fullName}])).values()].sort((a,b)=>a.displayName.localeCompare(b.displayName,'es'));
}
return {fetchStats,team,roster,playerHistory,chatSlate};
})();
