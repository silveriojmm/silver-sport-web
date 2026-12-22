'use strict';
const $=id=>document.getElementById(id);
const labels={rebotes:'Rebotes',puntos:'Puntos de jugador',asistencias:'Asistencias',triples:'Triples anotados',robos:'Robos',tapones:'Tapones',perdidas:'Pérdidas',pra:'Puntos + rebotes + asistencias',pr:'Puntos + rebotes',pa:'Puntos + asistencias',ra:'Rebotes + asistencias',total:'Total del partido',margen:'Margen del equipo'};
const dirs={atleast:'Al menos',over:'Más de',under:'Menos de'};
const key='silver-nba-history-v1', fields=['subject','rival','stat','direction','line','recent','h2h'];
const number=/^-?\d+(?:[.,]\d+)?$/;
const fmt=n=>new Intl.NumberFormat('es-DO',{maximumFractionDigits:2}).format(n);
const signed=n=>(n>0?'+':'')+fmt(n);
function parseList(str){
  if(!str.trim())return [];
  const tokens=str.trim().split(/[\s;]+/);
  if(tokens.length>10)throw Error('Usa hasta 10 resultados por grupo.');
  return tokens.map((token,i)=>{
    const sep=token.lastIndexOf(':');const raw=sep<0?token:token.slice(sep+1);
    if(!number.test(raw))throw Error('Revisa «'+token+'». Usa números separados por espacios o el formato TOR:17.');
    const value=Number(raw.replace(',','.'));
    if(!Number.isInteger(value)||Math.abs(value)>999)throw Error('Los resultados deben ser enteros entre −999 y 999.');
    return {value,label:sep>0?token.slice(0,sep).slice(0,12):'J'+(i+1)};
  });
}
function mark(v,d,ln){if(v===ln&&d!=='atleast')return 'push';return (d==='over'?v>ln:d==='under'?v<ln:v>=ln)?'hit':'miss';}
const margin=(v,d,ln)=>d==='under'?ln-v:v-ln;
function summarize(rows,d,ln){
  const n=rows.length;
  const hits=rows.filter(r=>mark(r.value,d,ln)==='hit').length;
  const pushes=rows.filter(r=>mark(r.value,d,ln)==='push').length;
  return {n,hits,pushes,rate:n>pushes?hits/(n-pushes)*100:null,avg:n?rows.reduce((a,x)=>a+x.value,0)/n:null};
}
function validate(r){
  if(!r.subject.trim())throw Error('Escribe el jugador o partido.');
  if(!number.test(String(r.line))||Math.abs(Number(String(r.line).replace(',','.')))>999)throw Error('Introduce una línea válida, como 10,5.');
  const recent=parseList(r.recent),head=parseList(r.h2h);
  if(!recent.length)throw Error('Añade al menos un resultado reciente.');
  if(r.stat!=='margen'&&[...recent,...head].some(x=>x.value<0))throw Error('Solo el margen del equipo admite resultados negativos.');
  return {...r,line:Number(String(r.line).replace(',','.')),recentRows:recent,headRows:head};
}
function read(){const r=Object.fromEntries(fields.map(id=>[id,$(id).value.trim()]));if(active?.source&&fields.every(f=>f==='line'||f==='direction'||String(r[f])===String(active[f])))for(const k of ['source','sourceUrl','lastDate','inferred','apiRecent','apiHead','playerId'])r[k]=active[k];return validate(r);}
function savedRead(){try{const v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?v.filter(x=>x&&typeof x.id==='string'&&fields.every(f=>typeof x[f]==='string'||(f==='line'&&typeof x[f]==='number'))).slice(0,40):[];}catch{return [];}}
function savedWrite(rows){try{localStorage.setItem(key,JSON.stringify(rows));return true;}catch{status('editStatus','Este navegador no pudo guardar el análisis.',true);return false;}}
function el(tag,c,t){const e=document.createElement(tag);if(c)e.className=c;if(t!==undefined)e.textContent=t;return e;}
function label(id,t){$(id).textContent=t;}
function status(id,t,err=false){label(id,t);$(id).classList.toggle('err',err);}
let active=null,count=10,loadedId=null,lastFilter=null;
function load(r){for(const f of fields)$(f).value=r[f];loadedId=r.id||null;active=validate(r);draw();}
function graph(id,rows,r,games=[]){
 const target=$(id), key=id==='recentGraph'?'recent':'head', focusBox=$(key+'Focus'), gameLink=$(key+'GameLink');
 target.replaceChildren();focusBox.hidden=!games.length;
 label(key+'Picked','');gameLink.hidden=true;$(key+'Hint').hidden=false;
 if(!rows.length)return;
 const vals=rows.map(x=>x.value), lo=Math.min(0,r.line,...vals), hi=Math.max(0,r.line,...vals);
 const scale=v=>3+91*(v-lo)/(hi-lo||1);
 const g=el('div','graph');g.style.setProperty('--n',rows.length);if(!games.length)g.setAttribute('aria-hidden','true');
 for(const [i,x] of rows.entries()){
   const entry=games[i], date=entry?dateFmt.format(new Date(entry.date)):'';
   const col=el('div','column '+mark(x.value,r.direction,r.line)),ba=el('div','bararea'),bar=el('div','bar'),value=el('div','barvalue',fmt(x.value));
   bar.style.setProperty('--lo',Math.min(scale(0),scale(x.value))+'%');bar.style.setProperty('--size',Math.abs(scale(x.value)-scale(0))+'%');value.style.setProperty('--hi',scale(x.value)+'%');
   ba.append(bar,value);col.append(ba,el('div','barlabel',x.label));
   if(entry){
      const btn=el('button','columnBtn');btn.type='button';btn.setAttribute('aria-pressed','false');
      const result={hit:'cumplió',miss:'no cumplió',push:'justo en la línea'}[mark(x.value,r.direction,r.line)];
      const description=date+' · '+entry.label+' · '+fmt(x.value)+' · '+result;
      btn.setAttribute('aria-label',description);btn.title=description;btn.append(col);
      btn.onclick=()=>{
        for(const other of g.querySelectorAll('button'))other.setAttribute('aria-pressed','false');
        btn.setAttribute('aria-pressed','true');
        $(key+'Hint').hidden=true;label(key+'Picked',description);
        gameLink.hidden=!/^\d+$/.test(String(entry.id));if(!gameLink.hidden)gameLink.href='#ficha-nba-'+entry.id;
      };
      g.append(btn);
   }else g.append(col);
 }
 function rule(v,c){const q=el('div','rule '+c);q.style.setProperty('--rule',(120*(1-scale(v)/100))+'px');g.append(q);}
 if(lo<0)rule(0,'zero');rule(r.line,'');target.append(g);
}
function drawPortrait(r){
 const id=String(r.playerId||''),box=$('portraitBox'),img=$('portraitImage'),initials=$('portraitInitials');
 const valid=r.source==='ESPN'&&/^\d+$/.test(id);
 box.hidden=!valid;
 if(!valid){img.hidden=true;img.onload=null;img.onerror=null;img.removeAttribute('src');delete img.dataset.playerId;return;}
 initials.textContent=r.subject.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('');
 if(img.dataset.playerId===id)return;
 img.hidden=true;img.alt='';img.dataset.playerId=id;
 img.onload=()=>{if(img.dataset.playerId===id&&img.naturalWidth>0)img.hidden=false;};
 img.onerror=()=>{img.hidden=true;};
 img.src='https://a.espncdn.com/combiner/i?img=/i/headshots/nba/players/full/'+id+'.png&w=128&h=94&scale=crop';
}
function resultText(rows,r){
  return rows.map(x=>x.label+' '+fmt(x.value)+' '+({hit:'✓',miss:'✗',push:'='}[mark(x.value,r.direction,r.line)])).join(' · ');
}
const dateFmt=new Intl.DateTimeFormat('es-DO',{day:'numeric',month:'short',year:'numeric',timeZone:'America/Santo_Domingo'});
function feedTable(r){
 const rows=Array.isArray(r.apiRecent)?r.apiRecent.slice(0,count):[];
 $('apiGames').hidden=!rows.length;
 const host=$('gameTable');host.replaceChildren();if(!rows.length)return;
 const tab=el('table','feedtable'),header=el('thead'),trow=el('tr'),body=el('tbody');
 const cols=['total','margen'].includes(r.stat)?{favor:'A favor',contra:'En contra',total:'Total',margen:'Margen'}:{puntos:'PTS',rebotes:'REB',asistencias:'AST',triples:'3P',robos:'ROB',tapones:'TAP',perdidas:'PÉR'};
 for(const [k,l] of [['','Partido'],...Object.entries(cols)]){const cell=el('th',k===r.stat?'highlight':'',l);cell.scope='col';trow.append(cell);}
 header.append(trow);
 for(const g of rows){
  const tr=el('tr'),first=el('td'),label=dateFmt.format(new Date(g.date))+' · '+g.label;
  if(/^\d+$/.test(String(g.id))){const link=el('a','',label);link.href='#ficha-nba-'+g.id;link.target='_blank';link.rel='noopener';first.append(link);}else first.textContent=label;
  tr.append(first);
  for(const k of Object.keys(cols)){const v=g.stats?.[k];tr.append(el('td',k===r.stat?'highlight':'',Number.isFinite(v)?fmt(v):'—'));}
  body.append(tr);
 }
 tab.append(header,body);host.append(tab);
}
function draw(){
  if(!active)return;
  $('analysis').hidden=false;$('intro').hidden=true;
  const r=active, data=r.recentRows.slice(-count), s=summarize(data,r.direction,r.line), h=summarize(r.headRows,r.direction,r.line);
  drawPortrait(r);label('player',r.subject); label('source',r.source==='ESPN'?'Estadísticas':r.demo?'Ejemplo guardado':'Entrada manual');
  $('sourceDetails').hidden=r.source!=='ESPN';if(r.source==='ESPN'&&/^https:\/\/www\.espn\.com\/nba\//.test(r.sourceUrl||'')){$('sourceLink').href=r.sourceUrl;label('sourceDate',' · Último registrado: '+new Intl.DateTimeFormat('es-DO',{day:'numeric',month:'short',year:'numeric',timeZone:'America/Santo_Domingo'}).format(new Date(r.lastDate)));}
  label('detail',labels[r.stat]+' · '+dirs[r.direction]+' '+fmt(r.line)+(r.rival?' · vs. '+r.rival:''));
  label('wins',s.n===s.pushes?'—':s.hits+'/'+(s.n-s.pushes));label('rate',s.rate===null?'—':fmt(s.rate)+' %');label('avg',fmt(s.avg));
  label('last',signed(margin(data.at(-1).value,r.direction,r.line)));
  label('summary','Rango: '+fmt(Math.min(...data.map(x=>x.value)))+' a '+fmt(Math.max(...data.map(x=>x.value)))+(s.pushes?' · '+s.pushes+' justo en la línea, no entra en el porcentaje':''));
  label('h2hTitle',r.rival?'Frente a '+r.rival:'Frente al rival');
  label('headStats',h.n?(h.n===h.pushes?'Todos nulos':h.hits+'/'+(h.n-h.pushes)+' cumplidos'):'Sin datos');
  graph('recentGraph',data,r,Array.isArray(r.apiRecent)?r.apiRecent.slice(0,count).reverse():[]);graph('headGraph',r.headRows,r,Array.isArray(r.apiHead)?r.apiHead.slice().reverse():[]);
  label('recentText',resultText(data,r));
  label('headText',h.n?resultText(r.headRows,r)+(h.pushes?' · '+h.pushes+' justo en la línea':''):'Añade resultados de enfrentamientos directos para compararlos.');
  feedTable(r);
  const explain=$('explainLine');
  explain.hidden=r.source!=='ESPN'||!Array.isArray(r.apiRecent);
  explain.onclick=()=>{
   const q=$('chatQuestion');
   if(q.disabled)return;
   q.value='Analiza esta línea de '+r.subject+' en '+labels[r.stat]+', '+dirs[r.direction].toLowerCase()+' '+fmt(r.line)+'. Los últimos '+data.length+' resultados, del más reciente al más antiguo, fueron '+data.slice().reverse().map(x=>x.value).join(' · ')+'. La línea tuvo '+$('wins').textContent+' aciertos. Explica la variación y los límites de esta muestra.';
   $('chatSchedule').checked=false;SilverRoute.go('analizador-chat');
  };
  for(const n of [5,10])$('f'+n).setAttribute('aria-pressed',String(n===count));
}
function drawSaved(){
  const dest=$('saved');dest.replaceChildren();const rows=savedRead();
  if(!rows.length){dest.append(el('p','notice','Todavía no hay análisis guardados.'));return;}
  for(const r of rows){
    const row=el('div','savedrow'),open=el('button','',r.subject+' · '+(labels[r.stat]||'Línea')+' '+fmt(Number(r.line))),remove=el('button','','Eliminar');
    remove.setAttribute('aria-label','Eliminar el análisis de '+r.subject);
    open.onclick=()=>{try{lastFilter=null;load(r);status('editStatus','Análisis cargado.');}catch(e){status('editStatus',e.message,true);}};
    remove.onclick=()=>{if(savedWrite(savedRead().filter(x=>x.id!==r.id))){if(loadedId===r.id)loadedId=null;drawSaved();status('editStatus','Eliminado de este navegador.');}};
    row.append(open,remove);dest.append(row);
  }
}
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const aliases={rebote:'rebotes',rebotes:'rebotes',punto:'puntos',puntos:'puntos',asistencia:'asistencias',asistencias:'asistencias',triple:'triples',triples:'triples',robo:'robos',robos:'robos',tapon:'tapones',tapones:'tapones',perdida:'perdidas',perdidas:'perdidas',total:'total',margen:'margen'};
function quick(q){
  const parts=q.trim().split(/\s+(?:vs\.?|contra)\s+/i);if(parts.length>2)return null;
  const m=parts[0].match(/^(.+?)\s+(?:(al menos|m[aá]s de|menos de|over|under)\s+)?(-?\d+(?:[.,]\d+)?)(\+)?\s+([\p{L}]+)$/iu);
  if(!m||!aliases[norm(m[5])]||Math.abs(Number(m[3].replace(',','.')))>999)return null;
  const condition=norm(m[2]||'');
  const teams=m[1].split(/\s*[–—@]\s*|\s+-\s+/);return {subject:teams[0].trim(),rival:parts[1]?.trim()||(teams.length===2?teams[1].trim():''),stat:aliases[norm(m[5])],line:Number(m[3].replace(',','.')),direction:['mas de','over'].includes(condition)?'over':['menos de','under'].includes(condition)?'under':'atleast'};
}
let request=0;
async function retrieve(q,id){
  const seq=++request;status(id,'Buscando partidos finalizados…');
  const btn=id==='filterStatus'?$('filterSubmit'):null;
  if(btn){btn.disabled=true;btn.textContent='Cargando…';}

  try{
    const result=await NBAFeed.fetchStats(q);if(seq!==request)return;
    if(q.filterKey&&q.filterKey!==filterKey()){status(id,'Los filtros cambiaron. Pulsa «Ver resultados» para aplicar la nueva selección.');return;}
    if(q.filterKey){
      const v=readFilterLine();
      if(v===null){status(id,'Escribe una cantidad válida.',true);return;}
      result.line=v;result.direction=$('filterDirection').value;count=Number($('filterCount').value);
    }
    if(!q.filterKey&&[5,10].includes(q.n)){count=q.n;$('filterCount').value=String(count)}
    load(result);lastFilter=q.filterKey&&active?{key:q.filterKey,result}:null;status(id,'Datos actualizados.'+(result.inferred?' Rival tomado del próximo partido: '+result.rival+'.':!result.rival?' Escribe «vs» y un equipo para ver enfrentamientos.':''));
    $('analysis').scrollIntoView({block:'start'});
  }catch(err){
   if(seq===request&&err.name==='AmbiguousPlayer'&&err.candidates?.length){
    status(id,'Elige el jugador para conservar la línea y la muestra.');
    const choices=el('div','chat-examples');
    for(const player of err.candidates){
     const b=el('button','',player.name);b.type='button';
     b.onclick=()=>retrieve({...q,subject:player.name,playerRef:{id:player.id,displayName:player.name}},id);
     choices.append(b);
    }
    $(id).append(choices);return;
   }
   if(seq===request)status(id,err.name==='TypeError'||err.name==='TimeoutError'?'No se pudo obtener los datos. Prueba otra vez o usa la entrada manual.':err.message,true);}finally{if(btn){btn.disabled=false;btn.textContent='Ver resultados';}}
}
let lastQuery;
$('queryForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const text=$('query').value,typed=SilverChatQuery.natural(text,lastQuery);
  if(typed?.unsupportedSample){status('queryStatus','Selecciona los últimos 5 o 10 partidos.',true);return}
  const q=typed?.stat||typed?.agenda?typed:quick(text);
  if(!q){status('queryStatus','Prueba «Towns 11 rebotes vs Miami» o «Favoritos de hoy más de 29,5 PRA últimos 5».',true);return;}
  lastQuery=q;
  if(q.agenda||q.favorite){
   const seq=++request;
   status('queryStatus','Consultando estadísticas…');
   try{
    const games=q.day?await NBAFeed.chatSlate(q.day):[];
    if(seq!==request)return;
    if(q.day&&!games.length){status('queryStatus','No hay más juegos NBA por empezar para esa fecha.');return}
    if(q.agenda){
     const hour=new Intl.DateTimeFormat('es-DO',{timeZone:'America/Santo_Domingo',hour:'numeric',minute:'2-digit'});
     status('queryStatus',games.map(g=>(g.shortName||g.name)+' · '+hour.format(new Date(g.date))+' RD').join('\n'));return;
    }
    const clubs=q.day?[...new Set(games.flatMap(g=>g.competitions[0].competitors.map(t=>String(t.team.id))))]:null;
    const result=await window.SilverRanking.favorites({...q,clubs},q.n);
    if(seq!==request)return;
    if(!result)throw Error();
    const rows=result.list.map(x=>x.name+' ('+(x.club||'NBA')+') · '+x.hits+'/'+x.graded+' · Prom. '+fmt(x.avg)+(x.pushes?' · '+x.pushes+' nulas':''));
    status('queryStatus',labels[q.stat]+' · '+dirs[q.direction]+' '+fmt(q.line)+' · últimos '+q.n+'\n'+(rows.join('\n')||'Sin jugadores que cumplan el criterio.')+(result.partial?'\nMuestra parcial.':'')+'\nEl historial no garantiza resultados ni confirma la alineación.');
   }catch{if(seq===request)status('queryStatus','No se pudieron obtener los resultados. Inténtalo más tarde.',true)}
   return;
  }
  const id=({'Stephen Curry':'3975','LeBron James':'1966','Luka Dončić':'3945274'})[q.subject];
  retrieve(id?{...q,playerRef:{displayName:q.subject,id}}:q,'queryStatus');
});
$('fetchStats').onclick=()=>{
 const subject=$('subject').value.trim(), raw=$('line').value.trim();
 if(!subject||!number.test(raw)){status('editStatus','Introduce el jugador o equipo y una línea válida.',true);return;}
 retrieve({subject,rival:$('rival').value.trim(),stat:$('stat').value,direction:$('direction').value,line:Number(raw.replace(',','.'))},'editStatus');
};
let rosterList=[], rosterSeq=0;
function setupFilters(){
 const teams=NBA_TEAMS.slice().sort((a,b)=>a.displayName.localeCompare(b.displayName,'es'));
 for(const t of teams){
   $('filterTeam').append(new Option(t.displayName,t.id));
   $('filterRival').append(new Option(t.displayName,t.id));
 }
 for(const [id,name] of Object.entries(labels))$('filterStat').append(new Option(name,id));
}
function filtersForTeam(){return ['total','margen'].includes($('filterStat').value);}
async function syncRoster(){
 const seq=++rosterSeq,t=NBA_TEAMS.find(x=>String(x.id)===$('filterTeam').value),sel=$('filterPlayer');
 const previous=sel.value;
 rosterList=[];sel.disabled=true;sel.replaceChildren(new Option(filtersForTeam()?'No aplica para equipos':t?'Cargando jugadores…':'Primero elige un equipo',''));
 for(const opt of $('filterRival').options)opt.disabled=Boolean(t&&opt.value===String(t.id));
 if(t&&$('filterRival').value===String(t.id))$('filterRival').value='';
 if(!t||filtersForTeam())return;
 try{
   const list=await NBAFeed.roster(t);if(seq!==rosterSeq)return;rosterList=list;
   sel.replaceChildren(new Option(list.length?'Elige un jugador':'No hay jugadores disponibles',''),...list.map(p=>new Option(p.displayName,p.id)));
   sel.disabled=!list.length;
   if(list.some(p=>p.id===previous))sel.value=previous;
   if(!list.length)status('filterStatus','El servicio no devolvió la plantilla. Prueba la consulta por nombre.');
 }catch{if(seq===rosterSeq){sel.replaceChildren(new Option('No se pudo cargar la plantilla',''));status('filterStatus','No se pudo cargar la plantilla. Prueba otro equipo o escribe el nombre.',true);}}
}
setupFilters();
function filterKey(){return [$('filterTeam').value,filtersForTeam()?'':$('filterPlayer').value,$('filterStat').value,$('filterRival').value].join('|');}
const minFilterLine=()=>$('filterStat').value==='margen'?-999:0;
const readFilterLine=()=>SilverLines.parse($('filterLine').value,minFilterLine());
SilverLines.bind($('filterLine'),$('filterLineDown'),$('filterLineUp'),{min:minFilterLine});
function recalcFilter(){
 if($('filterSubmit').disabled)return;
 const line=readFilterLine();
 if(!lastFilter||lastFilter.key!==filterKey()||line===null)return;
 count=Number($('filterCount').value);
 active=validate({...lastFilter.result,line,direction:$('filterDirection').value});
 for(const id of ['line','direction'])$(id).value=active[id];
 draw();status('filterStatus','Cálculo actualizado con los mismos partidos.');
}
for(const id of ['filterLine','filterDirection','filterCount'])$(id).addEventListener(id==='filterLine'?'input':'change',recalcFilter);
$('filterTeam').onchange=()=>{status('filterStatus','');syncRoster();};
$('filterStat').onchange=()=>{status('filterStatus','');const was=$('filterPlayer').disabled;if(was!==filtersForTeam()||!rosterList.length)syncRoster();};
$('filters').addEventListener('submit',e=>{
 e.preventDefault();const t=NBA_TEAMS.find(x=>String(x.id)===$('filterTeam').value),rival=NBA_TEAMS.find(x=>String(x.id)===$('filterRival').value),p=rosterList.find(x=>x.id===$('filterPlayer').value);
 const useTeam=filtersForTeam(),n=readFilterLine();
 if(!t||(!useTeam&&!p)){status('filterStatus','Elige '+(!t?'un equipo.':'un jugador.'),true);return;}
 if(n===null){status('filterStatus','Escribe una cantidad válida, como 11 o 10,5.',true);return;}
 retrieve({subject:useTeam?t.displayName:p.displayName,teamRef:t,playerRef:useTeam?null:p,rival:rival?.displayName||'',stat:$('filterStat').value,direction:$('filterDirection').value,line:n,count:Number($('filterCount').value),filterKey:filterKey()},'filterStatus');
});
$('editor').addEventListener('submit',e=>{e.preventDefault();try{lastFilter=null;active=read();draw();status('editStatus','Análisis actualizado.');}catch(err){status('editStatus',err.message,true);}});
$('save').onclick=()=>{try{active=read();draw();const rows=savedRead(),id=loadedId||String(Date.now())+'-'+Math.random().toString(36).slice(2,7), next={id,demo:active.demo};for(const f of [...fields,'source','sourceUrl','lastDate','inferred','apiRecent','apiHead','playerId'])next[f]=active[f];if(savedWrite([next,...rows.filter(x=>x.id!==id)].slice(0,40))){loadedId=id;drawSaved();status('editStatus','Guardado en este navegador.');}}catch(err){status('editStatus',err.message,true);}};
for(const n of [5,10])$('f'+n).onclick=()=>{count=n;$('filterCount').value=String(n);draw();};
drawSaved();
