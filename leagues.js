'use strict';
(() => {
const base='https://site.api.espn.com/apis/site/v2/sports/';
const cfg={
  mlb:{path:'baseball/mlb',name:'MLB',sport:'Béisbol',units:'carreras',metrics:{
    hits:['Hits','hits','AB',/\b(hits?|imparables?)\b/],hr:['Jonrones','homeRuns','AB',/jonron|home run|cuadrangular/],
    rbi:['Carreras impulsadas','RBIs','AB',/impulsad|\brbi\b/],runs:['Carreras anotadas','runs','AB',/carreras anotad/],
    k:['Ponches del lanzador','strikeouts','IP',/ponches?|strikeouts?/]
  }},
  nhl:{path:'hockey/nhl',name:'NHL',sport:'Hockey',units:'goles',metrics:{
    goals:['Goles','goals','G',/\b(goles?|goals?)\b/],ast:['Asistencias','assists','G',/asisten|assists/],
    shots:['Tiros a puerta','shotsTotal','G',/tiros? a (puerta|porter)|shots? on goal|disparos?/],
    pts:['Puntos (goles + asistencias)','P','G',/\b(puntos|points)\b/],saves:['Atajadas del portero','saves','SV',/atajadas?|paradas?|saves?/]
  }}
};
const by=id=>document.getElementById(id), root=by('otherLeague'),court=document.querySelector('.hero-court');
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const number=x=>typeof x==='number'&&Number.isFinite(x)?x:/^[+−-]?\d+(?:[.,]\d+)?$/.test(String(x??'').trim())?Number(String(x).replace(',','.').replace('−','-')):null;
const el=(t,s,c)=>{let e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e;};
const set=(id,s)=>{const e=by(id);if(e)e.textContent=s;};
const zone='America/Santo_Domingo',cal=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
const hh=new Intl.DateTimeFormat('es-DO',{timeZone:zone,hour:'numeric',minute:'2-digit'});
const dd=new Intl.DateTimeFormat('es-DO',{timeZone:zone,day:'2-digit',month:'short'});
const today=()=>{const p=Object.fromEntries(cal.formatToParts(new Date()).map(x=>[x.type,x.value]));return [p.year,p.month,p.day].join('-');};
const asId=s=>String(s??'');
const stay=new Map(),pending=new Map(),models={},runs=new Map();
let current='', teams=[], roster=[], revision=0, ocr, refreshBusy=false;
function get(l,part,ttl=0){
  const url=base+cfg[l].path+'/'+part,c=stay.get(url);
  if(ttl&&c&&Date.now()-c.ms<ttl)return Promise.resolve(c.v);
  if(pending.has(url))return pending.get(url);
  const request=(async()=>{
    const res=await fetch(url,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(8500)});
    if(!res.ok)throw Error('El servicio no respondió');
    const v=await res.json();if(ttl){if(stay.size>180)stay.delete(stay.keys().next().value);stay.set(url,{v,ms:Date.now()});}return v;
  })().finally(()=>pending.delete(url));
  pending.set(url,request);return request;
}
function group(list){return list.flatMap(p=>p.items?group(p.items):p.athlete?[p.athlete]:[p]);}
async function leagueTeams(l){return [...(SILVER_TEAMS[l]??[])].sort((a,b)=>a.displayName.localeCompare(b.displayName));}
async function teamRoster(l,t){const d=await get(l,'teams/'+encodeURIComponent(t)+'/roster',300000);return group(d.athletes||[]).filter(x=>x.id&&(x.displayName||x.fullName));}
const comp=e=>e?.competitions?.[0];
const stateOf=e=>e?.status?.type??comp(e)?.status?.type??{};
const sides=e=>{const c=comp(e)?.competitors||[];return {a:c.find(x=>x.homeAway==='away'),h:c.find(x=>x.homeAway==='home')};};
const tid=o=>asId(o?.team?.id??o?.id);
const score=o=>number(o?.score?.value??o?.score?.displayValue??o?.score);
const pair=e=>{const {a,h}=sides(e);return [tid(a),tid(h)];};
const eventLink=(l,id)=>'#ficha-'+l+'-'+encodeURIComponent(id);
function measure(l,box,k,player,team){
  const metric=cfg[l].metrics[k];if(!metric)return null;
  const [,key,groupLabel]=metric;
  const names=norm(player.name).replace(/\b(jr|iii|ii)\b/g,'').trim();
  const output=[];
  for(const club of box?.boxscore?.players??[]){
    if(team&&tid(club)!==asId(team))continue;
    for(const g of club.statistics??[]){
      if(!g.labels?.includes(groupLabel))continue;
      const ix=(g.keys??[]).indexOf(key),gi=(g.keys??[]).indexOf('goals'),ai=(g.keys??[]).indexOf('assists');
      if(ix<0&&!(key==='P'&&gi>=0&&ai>=0))continue;
      for(const j of g.athletes??[]){
        if(j.didNotPlay||!j.stats?.length)continue;
        const same=player.id?asId(j.athlete?.id)===asId(player.id):names&&norm(j.athlete?.displayName).replace(/\b(jr|iii|ii)\b/g,'').trim()===names;
        if(!same)continue;
        const a=number(j.stats[gi]),b=number(j.stats[ai]),v=ix>=0?number(j.stats[ix]):a!=null&&b!=null?a+b:null;
        if(v!=null)output.push(v);
      }
    }
  }
  return output.length&&output.every(x=>x===output[0])?output[0]:null;
}
function info(l,k){return k==='total'?'Total de '+cfg[l].units:k==='margin'?'Margen del equipo':k==='win'?'Ganador':cfg[l].metrics[k]?.[0]??'Estadística';}
function option(elm,text,value){elm.append(new Option(text,value));}
function feedOptions(id,options){const e=by(id);e.replaceChildren();for(const [text,value] of options)option(e,text,value);}
function displayTeam(id){return teams.find(x=>asId(x.id)===asId(id))?.displayName??id;}
function winner(l,e,k,t){
  const {a,h}=sides(e),x=score(a),y=score(h);
  if(x==null||y==null)return null;
  if(k==='total')return x+y;
  if(t!==tid(a)&&t!==tid(h))return null;
  return t===tid(a)?x-y:y-x;
}
const isTeam=k=>['total','margin','win'].includes(k);
const markets=l=>[['Total de '+cfg[l].units,'total'],['Margen del equipo','margin'],...Object.entries(cfg[l].metrics).map(([k,v])=>[v[0],k])];
function loadModel(l){
  if(models[l])return models[l];
  try{const x=JSON.parse(localStorage.getItem('silver-sport-tickets-'+l)||'null');if(x?.tickets?.length&&Array.isArray(x.tickets)&&x.tickets.every(t=>t?.id&&Array.isArray(t.legs)))return models[l]=x;}catch{}
  const t=newTicket(1);return models[l]={current:t.id,tickets:[t]};
}
function save(l){try{localStorage.setItem('silver-sport-tickets-'+l,JSON.stringify(models[l])); if(typeof SilverBackground!=='undefined')SilverBackground.enqueue();}catch{if(current===l)set('slTicketStatus','Este navegador no pudo guardar los cambios.');}}
function newTicket(n){return {id:crypto.randomUUID(),date:today(),name:'Boleto '+n,legs:[],active:false};}
function selected(l){const m=loadModel(l);return m.tickets.find(x=>x.id===m.current)??m.tickets[0];}
function onLeague(l){
  by('primaryTicket').querySelector('.multi-section')?.remove();
  const sports=l!=='nba',tag=sports?cfg[l].name:'NBA';
  by('mi-boleto').hidden=sports;by('nbaPanel').hidden=sports;root.hidden=!sports;
  for(const a of document.querySelectorAll('[data-league]')){
    if(a.dataset.league===l)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
  set('leagueKicker',sports?cfg[l].sport.toUpperCase()+' · '+tag:'BALONCESTO · NBA');if(court)court.hidden=sports;
  for(const id of ['navAnalyze','heroAnalyze'])if(by(id))by(id).href=sports?'#'+l+'-analisis':'#analizador';
  for(const id of ['navTicket','heroTicket'])if(by(id))by(id).href=sports?'#'+l+'-boleto':'#mi-boleto';
  document.dispatchEvent(new CustomEvent('silver-league',{detail:l}));
}
function route(){
  const token=location.hash.slice(1),l=/^(mlb|nhl)(?:-.*)?$/.test(token)?token.split('-')[0]:token==='marcadores'&&current?current:'nba';
  if(current!==l){
    const rev=++revision;current=l;teams=[];roster=[];onLeague(l);
    if(l!=='nba'){build(l);by('primaryTicket').append(by(l+'-boleto'));init(l,rev);}
  }
  if(/^(mlb|nhl)(?:-|$)/.test(token))requestAnimationFrame(()=>by(token===l?'marcadores':token)?.scrollIntoView({block:'start'}));
}
function build(l){
  const c=cfg[l];root.innerHTML=`
  <section id="${l}-analisis" class="panel multi-section" aria-labelledby="slAnalyze">
    <div class="eyebrow">${c.name} · ESTADÍSTICAS</div><h2 id="slAnalyze">Análisis de ${c.sport.toLowerCase()}</h2>
    <p class="sub">Compara una línea con los últimos juegos del equipo o jugador. Elige un rival si quieres ver sus duelos.</p>
    <form id="slForm"><div class="filters">
      <label>Equipo<select id="slTeam" required disabled><option>Cargando equipos…</option></select></label>
      <label>Estadística<select id="slStat" required></select></label>
      <label id="slPlayerWrap" hidden>Jugador<select id="slPlayer"></select></label>
      <label>Condición<select id="slDir"><option value="over">Más de</option><option value="under">Menos de</option><option value="atleast">Al menos</option></select></label>
      <label>Línea<input id="slLine" inputmode="decimal" placeholder="Ej.: 1.5" required></label>
      <label>Rival (opcional)<select id="slRival"></select></label>
      <label>Partidos recientes<select id="slCount"><option>5</option><option>10</option></select></label>
    </div><p><button class="primary" id="slSubmit">Ver resultados</button></p></form>
    <p id="slAnalysisStatus" class="report" role="status"></p><div id="slResults" class="multi-stats"></div>
  </section>
  <section id="${l}-boleto" class="panel ticket-panel multi-section" aria-labelledby="slTicketTitle">
    <div class="eyebrow">${c.name} · SEGUIMIENTO EN VIVO</div><h2 id="slTicketTitle">Mi boleto</h2>
    <p class="notice">Sube una o varias capturas del mismo boleto. La lectura se hace en tu navegador y empieza a seguir las líneas reconocidas. No se conecta con SuperBets.</p>
    <div id="slTickets" class="ticket-tabs" role="group" aria-label="Boletos de ${c.name}"></div>
    <div class="multi-ticket-control"><button type="button" id="slNew">Añadir otro boleto</button><input id="slName" maxlength="45" aria-label="Nombre del boleto"></div>
    <div class="ticketcontrols"><label>Fecha del boleto (hora RD)<input id="slDate" type="date"></label><label>Capturas<input id="slImage" type="file" accept="image/*" multiple></label></div>
    <p id="slTicketStatus" class="report" role="status"></p>
    <details><summary>Agregar una selección a mano</summary><form id="slManual" class="form">
      <div class="filters"><label>Visitante<select id="slAway" required></select></label><label>Local<select id="slHome" required></select></label>
      <label>Estadística<select id="slTicketStat"></select></label><label id="slSideWrap">Equipo de la selección<select id="slSide"><option value="a">Visitante</option><option value="h">Local</option></select></label>
      <label id="slNameWrap">Jugador<input id="slPerson" placeholder="Nombre del jugador"></label>
      <label id="slDirWrap">Condición<select id="slTicketDir"><option value="over">Más de</option><option value="under">Menos de</option></select></label>
      <label id="slLineWrap">Línea<input id="slTicketLine" inputmode="decimal"></label></div><button class="primary">Agregar y seguir</button>
    </form></details>
    <p class="notice">Los boletos se guardan por liga, solo en este navegador. Marcadores finales, no liquidación de SuperBets.</p>
    <div id="slBalances" class="multi-results"></div>
  </section>
  <footer class="foot">Silver Sport · Las estadísticas históricas no garantizan resultados futuros.</footer>`;
  feedOptions('slStat',markets(l));feedOptions('slTicketStat',[...markets(l),['Ganador','win']]);
  const m=loadModel(l),t=selected(l);
  if(!t.legs.length)t.date=today();
  if(t.legs.length&&t.date!==today()){
    let q=m.tickets.find(x=>x.date===today());if(!q&&m.tickets.length<12){q=newTicket(m.tickets.length+1);m.tickets.push(q);}if(q)m.current=q.id;
  }
  by('slForm').onsubmit=e=>{e.preventDefault();analyze(l);};
  by('slTeam').onchange=()=>loadRoster(l);
  by('slStat').onchange=()=>loadRoster(l);
  by('slTicketStat').onchange=()=>fields(l);
  by('slName').onchange=()=>{selected(l).name=by('slName').value.trim().slice(0,45)||'Boleto';save(l);render(l);};
  by('slDate').onchange=()=>{const v=by('slDate').value;if(!v)return;const t=selected(l);t.date=v;runs.delete(t.id);save(l);render(l);updateTickets();};
  by('slNew').onclick=()=>{if(m.tickets.length>=12)return;const q=newTicket(m.tickets.length+1);m.tickets.push(q);m.current=q.id;save(l);render(l,true);};
  by('slManual').onsubmit=e=>{e.preventDefault();manual(l);};
  by('slImage').onchange=()=>readImage(l);
  fields(l);render(l,true);updateTickets();
}
async function init(l,rev){
  try{
    const all=await leagueTeams(l);if(current!==l||revision!==rev)return;
    teams=all;if(!teams.length)throw Error('Sin equipos');
    const opts=teams.map(x=>[x.displayName,asId(x.id)]);
    for(const id of ['slTeam','slAway','slHome'])feedOptions(id,[['Elige un equipo',''],...opts]);
    feedOptions('slRival',[['Cualquier rival',''],...opts]);by('slTeam').disabled=false;set('slAnalysisStatus','');render(l);
  }catch{if(current===l&&revision===rev)set('slAnalysisStatus','No se pudieron cargar los equipos. Vuelve a abrir esta liga para reintentar.');}
}
function fields(){
  const k=by('slTicketStat').value;
  by('slSideWrap').hidden=!['win','margin'].includes(k);by('slNameWrap').hidden=isTeam(k);by('slDirWrap').hidden=['win','margin'].includes(k);by('slLineWrap').hidden=k==='win';
}
async function loadRoster(l){
  const k=by('slStat').value,t=by('slTeam').value;
  by('slPlayerWrap').hidden=isTeam(k);by('slPlayer').required=!isTeam(k);
  if(isTeam(k)||!t){set('slAnalysisStatus','');return;}
  if(by('slPlayer').dataset.team===t&&roster.length)return;
  const rev=revision;by('slPlayer').disabled=true;by('slSubmit').disabled=true;feedOptions('slPlayer',[['Cargando jugadores…','']]);
  try{
    const rows=await teamRoster(l,t);
    if(current!==l||rev!==revision||by('slTeam').value!==t)return;
    roster=rows.sort((a,b)=>(a.displayName??a.fullName).localeCompare(b.displayName??b.fullName));
    feedOptions('slPlayer',[['Elige un jugador',''],...roster.map(p=>[p.displayName??p.fullName,asId(p.id)])]);by('slPlayer').dataset.team=t;by('slPlayer').disabled=false;set('slAnalysisStatus',rows.length?'':'El servicio no tiene lista de jugadores para este equipo.');
  }catch{if(current===l&&rev===revision&&by('slTeam').value===t)set('slAnalysisStatus','No se pudieron cargar los jugadores.');}
  finally{if(current===l&&rev===revision&&by('slTeam').value===t)by('slSubmit').disabled=false;}
}
function lineHit(v,d,n){return d==='under'?v<n:d==='atleast'?v>=n:v>n;}
function graph(l,host,label,rows,dir,line){
  const h=el('h3',label);host.append(h);
  if(!rows.length){host.append(el('p','No hay partidos con datos para este filtro.','notice'));return;}
  const hit=rows.filter(x=>lineHit(x.v,dir,line)).length,avg=rows.reduce((a,x)=>a+x.v,0)/rows.length;
  host.append(el('p',hit+'/'+rows.length+' cumplieron · '+Math.round(hit/rows.length*100)+' % · Promedio: '+avg.toLocaleString('es-DO',{maximumFractionDigits:1}),'notice'));
  const max=Math.max(1,Math.abs(line),...rows.map(x=>Math.abs(x.v)));
  for(const row of rows){
    const a=el('a',dd.format(new Date(row.e.date))+' · '+(row.opp?.team?.abbreviation??'Partido'));a.href=eventLink(l,row.e.id);a.target='_blank';a.rel='noopener';
    const bar=el('span',null,'multi-bar'),fill=el('i',null,lineHit(row.v,dir,line)?'hit':'');fill.style.width=Math.max(2,Math.abs(row.v)/max*100)+'%';bar.append(fill);
    const item=el('div',null,'multi-row');item.append(a,bar,el('strong',String(row.v)));host.append(item);
  }
}
async function analyze(l){
  const rev=revision,t=by('slTeam').value,k=by('slStat').value,n=Number(by('slCount').value),line=number(by('slLine').value),d=by('slDir').value;
  const player=roster.find(x=>asId(x.id)===by('slPlayer').value), rival=by('slRival').value;
  if(!t||line===null||(!isTeam(k)&&!player)){set('slAnalysisStatus','Selecciona equipo, jugador cuando corresponda y una línea válida.');return;}
  set('slAnalysisStatus','Consultando últimos partidos…');const btn=by('slSubmit');btn.disabled=true;by('slResults').replaceChildren();
  try{
    const now=new Date(),season=now.getUTCFullYear()+Number(l==='nhl'&&now.getUTCMonth()>=8);
    const one=s=>get(l,'teams/'+t+'/schedule?season='+s,120000);
    let ev=(await one(season)).events??[];
    const final=z=>stateOf(z).completed===true&&new Date(z.date)<=now&&pair(z).includes(t);
    if(ev.filter(final).length<10){try{ev=ev.concat((await one(season-1)).events??[]);}catch{}}
    const all=[...new Map(ev.filter(final).map(e=>[e.id,e])).values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
    const process=async(list,limit)=>{
      const out=[];
      for(let i=0;i<list.length&&out.length<n;i+=5){
        const batch=await Promise.all(list.slice(i,Math.min(i+5,limit)).map(async e=>{
          let v;
          if(isTeam(k))v=winner(l,e,k,t);
          else{try{v=measure(l,await get(l,'summary?event='+e.id,300000),k,player,t);}catch{v=null;}}
          const {a,h}=sides(e);return v==null?null:{e,v,opp:tid(a)===t?h:a};
        }));
        out.push(...batch.filter(Boolean));if(i+5>=limit)break;
      }
      return out.slice(0,n);
    };
    const filtered=rival?all.filter(e=>pair(e).includes(rival)):null;
    const [rows,versus]=await Promise.all([process(all,isTeam(k)?n:Math.min(24,n+12)),filtered?process(filtered,Math.min(16,n+8)):[]]);
    if(current!==l||rev!==revision)return;
    const dst=by('slResults');dst.replaceChildren();
    graph(l,dst,(player&&!isTeam(k)?player.displayName??player.fullName:displayTeam(t))+' · '+info(l,k)+' · Últimos partidos',rows,d,line);
    if(rival)graph(l,dst,'Frente a '+displayTeam(rival),versus,d,line);
    set('slAnalysisStatus',rows.length?'Fuente: estadísticas y resultados.':'No se encontraron partidos finalizados con esa estadística.');
  }catch{if(current===l&&rev===revision)set('slAnalysisStatus','No se pudo obtener los datos. Intenta de nuevo.');}
  finally{btn.disabled=false;}
}
function rowRun(t){
  if(!runs.has(t.id))runs.set(t.id,{games:new Map(),status:'',done:false});
  return runs.get(t.id);
}
function markTicket(l,t,arr){
  const all=new Map(t.legs.map(x=>[finger(x),x]));for(const z of arr)all.set(finger(z),z);
  const prior=t.legs.length;t.legs=[...all.values()].slice(0,30);t.active=true;
  runs.delete(t.id);save(l);render(l);
  set('slTicketStatus',(t.legs.length-prior)+' selecciones nuevas · seguimiento automático. Revisa si falta alguna línea.');
  updateTickets();
}
const finger=x=>[x.a,x.h,x.k,x.dir,x.line,norm(x.player),x.side].join('|');
function manual(l){
  const a=by('slAway').value,h=by('slHome').value,k=by('slTicketStat').value;
  const line=k==='win'?0:number(by('slTicketLine').value);
  const side=by('slSide').value,dir=['margin','win'].includes(k)?'over':by('slTicketDir').value,player=isTeam(k)?'':by('slPerson').value.trim();
  if(!a||!h||a===h||line===null||(!isTeam(k)&&!player)){set('slTicketStatus','Completa los equipos, la línea y el jugador si corresponde.');return;}
  markTicket(l,selected(l),[{a,h,k,side,dir,line,player}]);
}
function teamMatch(raw,source){
  const q=norm(raw),list=source.filter(t=>[t.displayName,t.shortDisplayName,t.name,t.abbreviation,t.abbreviation+' '+t.name].some(n=>n&&norm(n)===q));
  return list.length===1?asId(list[0].id):'';
}
function parse(l,raw,events,source){
  const unique=(a,h)=>{const hits=events.filter(e=>{const p=pair(e);return p[0]===a&&p[1]===h;});return hits.length===1?{a,h}:null;};
  const forTeam=id=>{const hits=events.filter(e=>pair(e).includes(id));if(hits.length!==1)return null;const [a,h]=pair(hits[0]);return {a,h};};
  const out=[];
  for(const chunk of raw.split(/\f/)){
    const rows=chunk.split(/\r?\n/).map(s=>s.replace(/^[|•●✓✔_\s]+/,'').trim()).filter(Boolean);
    const heads=rows.map(s=>{
      const p=s.split(/\s*(?:[@©®]|\bvs\.?\s+|\bcontra\s+)\s*/i);if(p.length!==2)return null;
      const a=teamMatch(p[0],source),h=teamMatch(p[1],source);
      return a&&h&&a!==h?unique(a,h):null;
    });
    const market=(s,total=false)=>{
      const q=norm(s);
      if(total||/^totales?\b|total (?:del partido|de goles|de carreras)/.test(q))return 'total';
      for(const [k,v] of Object.entries(cfg[l].metrics))if(v[3].test(q))return k;
      return '';
    };
    const boundary=s=>/^\d{1,2}[/.\-]\d{1,2}\b.*\d{1,2}:\d{2}/.test(s)||/^ca(?:\s|$)|^cuota total/.test(norm(s));
    const bet=/^(.*?)\s*(m[aá]s\s+de|menos\s+de|over|under)\s*([+−-]?\d+(?:[.,]\d+)?)\b/i;
    let game=null,k='',begin=out.length;
    function nextGame(i){
      for(let j=i+1;j<=i+4&&j<rows.length;j++){if(heads[j])return heads[j];if(boundary(rows[j])||bet.test(rows[j]))return null;}return null;
    }
    for(let i=0;i<rows.length;i++){
      const s=rows[i],n=norm(s);
      if(out.length>begin&&/^(cuota total|multiple \d+ abierto)\b/.test(n))break;
      if(boundary(s)){game=null;k='';continue;}
      if(heads[i]){game=heads[i];k='';continue;}
      const spread=s.match(/^(.+?)\s*\(([+−-]\s*\d+(?:[.,]\d+)?)\)\s*(?:[+−-]\s*\d{2,4})?$/);
      if(spread){
        const id=teamMatch(spread[1],source),g=id&&(game&&[game.a,game.h].includes(id)?game:forTeam(id)),line=number(spread[2].replace(/\s/g,''));
        if(g&&line!==null&&Math.abs(line)<=30){out.push({...g,k:'margin',side:g.a===id?'a':'h',dir:'over',line,player:''});game=g;}k='';continue;
      }
      const m=s.match(bet);
      if(!m){
        const label=market(s);if(label)k=label;
        if(/^(ganador|a juego|moneyline)\b/.test(norm(rows[i-1]))||/^(ganador|a juego|moneyline)\b/.test(norm(rows[i+1]))){
          const id=teamMatch(s.replace(/\s[+−-]\d{2,4}$/,''),source),g=id&&(game&&[game.a,game.h].includes(id)?game:forTeam(id));
          if(g){out.push({...g,k:'win',side:g.a===id?'a':'h',dir:'over',line:0,player:''});game=g;}
        }
        continue;
      }
      const who=m[1].trim(),dir=/menos|under/i.test(m[2])?'under':'over',line=number(m[3]);
      if(line===null||line<0||line>99)continue;
      const prev=market(rows[i-1]||''),next=market(rows[i+1]||''),explicit=market(who);
      if(!who||explicit==='total'){
        const g=prev==='total'?game:next==='total'?nextGame(i):explicit==='total'?game:null;
        if(g)out.push({...g,k:'total',side:'a',dir,line,player:''});
        k='';continue;
      }
      const code=who.match(/\(([A-Z]{2,4})\)\s*$/i),id=code?teamMatch(code[1],source):'';
      const chosen=prev&&!isTeam(prev)?prev:k&&!isTeam(k)?k:next&&!isTeam(next)?next:'';
      const g=id?(game&&[game.a,game.h].includes(id)?game:forTeam(id)):game;
      const player=who.replace(/\s*\([A-Z]{2,4}\)\s*$/i,'').trim();
      if(chosen&&g&&player.length>2&&!explicit)out.push({...g,k:chosen,side:id===g.h?'h':id===g.a?'a':'',dir,line,player});
      k='';
    }
  }
  return [...new Map(out.map(x=>[finger(x),x])).values()].slice(0,30);
}
async function readImage(l){
  const control=by('slImage'),files=[...control.files].slice(0,4);
  const t=selected(l),date=t.date,rev=revision;if(!files.length)return;
  if(files.some(f=>!f.type.startsWith('image/')||f.size>12*1024*1024)){set('slTicketStatus','Usa imágenes de hasta 12 MB cada una.');return;}
  control.disabled=true;let worker;
  const still=()=>current===l&&revision===rev&&selected(l)?.id===t.id&&t.date===date;
  set('slTicketStatus','Leyendo las capturas en este navegador…');
  try{
    if(!window.Tesseract){
      ocr??=new Promise((ok,no)=>{const sc=el('script');sc.src='/silver-sport-web/tesseract.min.js';sc.onload=ok;sc.onerror=no;document.head.append(sc);}).catch(e=>{ocr=null;throw e;});
      await ocr;
    }
    const baseUrl=new URL('/silver-sport-web/',location.href).href;
    const board=get(l,'scoreboard?dates='+date.replaceAll('-','')).catch(()=>null);
    worker=await window.Tesseract.createWorker('eng',1,{workerPath:baseUrl+'worker.min.js',corePath:baseUrl,langPath:baseUrl,workerBlobURL:false,logger:m=>{if(still()&&m.status==='recognizing text')set('slTicketStatus','Leyendo captura… '+Math.round((m.progress??0)*100)+' %');}});
    const texts=[];for(const f of files)texts.push((await worker.recognize(f)).data?.text||'');
    const events=(await board)?.events??[];
    if(!still())return;
    const out=parse(l,texts.join('\f'),events,teams.length?teams:await leagueTeams(l));
    if(!still())return;
    if(!out.length){set('slTicketStatus','No encontré selecciones inequívocas. Revisa la fecha y los equipos, o agrega una selección a mano.');return;}
    markTicket(l,t,out);
  }catch{if(still())set('slTicketStatus','No pude leer la captura. Prueba con una imagen más nítida o agrega la selección a mano.');}
  finally{control.disabled=false;control.value='';if(worker)await worker.terminate().catch(()=>{});}
}
function render(l,reset=false){
  if(current!==l||!by('slTickets'))return;
  const m=loadModel(l),cur=selected(l),host=by('slTickets'),results=by('slBalances');
  if(reset){by('slName').value=cur.name;by('slDate').value=cur.date;set('slTicketStatus','');}
  by('slNew').disabled=m.tickets.length>=12;host.replaceChildren();results.replaceChildren();
  function btn(text,act,title){const b=el('button',text);b.type='button';if(title)b.setAttribute('aria-label',title);b.onclick=act;return b;}
  for(const t of m.tickets){
    const r=rowRun(t),tab=btn(t.name+(t.active&&!r.done?' · Activo':''),()=>{m.current=t.id;save(l);render(l,true);});
    tab.setAttribute('aria-pressed',String(t.id===cur.id));host.append(tab);
    const card=el('section',null,'ticket-stack-card'),top=el('div',null,'split'),left=el('div'),right=el('div',null,'actions');
    left.append(el('h3',t.name),el('p',t.date.split('-').reverse().join('/'),'notice'));
    if(t.legs.length){
      right.append(btn('Actualizar',()=>updateTickets(t.id),'Actualizar '+t.name));
      if(!r.done)right.append(btn(t.active?'Pausar':'Seguir',()=>{t.active=!t.active;save(l);render(l);if(t.active)updateTickets();}));
    }
    right.append(btn(t.deleting?'Sí, eliminar':'Eliminar boleto',()=>{
      if(!t.deleting){t.deleting=true;render(l);return;}
      m.tickets=m.tickets.filter(q=>q!==t);runs.delete(t.id);if(typeof SilverAlerts!=='undefined')SilverAlerts.forget(l,t.id);
      if(!m.tickets.length)m.tickets.push(newTicket(1));
      if(m.current===t.id)m.current=m.tickets[0].id;
      save(l);render(l,true);
    },(t.deleting?'Sí, eliminar ':'Eliminar ')+t.name));
    if(t.deleting)right.append(btn('Cancelar',()=>{delete t.deleting;render(l);}));
    top.append(left,right);card.append(top);
    if(!t.legs.length)card.append(el('p','Todavía no tiene selecciones.','notice'));
    else {
      if(r.status)card.append(el('p',r.status,'notice'));
      let hit=0,miss=0,pending=0,even=0;const list=new Map();
      for(const x of t.legs){
        const data=r.games.get(x.a+'-'+x.h), e=data?.event, typ=stateOf(e),final=typ.completed===true;
        let v=null;
        if(e&&(typ.state==='in'||final)){
          if(isTeam(x.k))v=winner(l,e,x.k,x.side==='h'?x.h:x.a);
          else v=measure(l,data?.box,x.k,{name:x.player},x.side==='h'?x.h:x.side==='a'?x.a:null);
        }
        const lead=x.k==='margin'&&v!==null?v+x.line:x.k==='win'?v:v!==null?(x.dir==='under'?x.line-v:v-x.line):null;
        let s='wait';
        if(lead!==null&&final)s=lead>0?'hit':lead===0?'push':'miss';
        else if(lead>0&&x.dir==='over'&&!['margin','win'].includes(x.k))s='hit';
        if(s==='hit')hit++;else if(s==='miss')miss++;else if(s==='push')even++;else pending++;
        const title=x.k==='win'?displayTeam(x.side==='h'?x.h:x.a)+' gana':x.k==='margin'?displayTeam(x.side==='h'?x.h:x.a)+' '+(x.line>=0?'+':'')+x.line:(x.player?x.player+' · ':'')+info(l,x.k)+' · '+(x.dir==='under'?'Menos de ':'Más de ')+x.line;
        const row=el('div',null,'ticketleg'),mark=el('span',{hit:'✓',miss:'×',wait:'…',push:'='}[s],'ticket-mark ticket-mark-'+s),copy=el('div');
        mark.setAttribute('aria-label',{hit:'Cumplió',miss:'No cubrió',wait:'Pendiente',push:'Justo en la línea'}[s]);copy.append(el('strong',title));
        const groupId=x.a+'-'+x.h;
        if(!list.has(groupId)){
          const box=el('article',null,'ticketgame');list.set(groupId,box);
          const top=el('div',null,'split matchTitle');
          box.append(top);
          if(e){
           const {a,h}=sides(e),sa=score(a),sh=score(h),live=typ.state==='in',status=e.status||e.competitions?.[0]?.status||{};
           const valid=(live||final)&&sa!=null&&sh!=null;
           const link=el('a','Ficha del partido');link.href=eventLink(l,e.id);link.target='_blank';link.rel='noopener';
           top.append(el('h3',(a.team?.abbreviation??displayTeam(x.a))+(valid?' '+sa:'')+' – '+(valid?sh+' ':'')+(h.team?.abbreviation??displayTeam(x.h))),link);
           const detail=final?'Final':!live?(e.date?hh.format(new Date(e.date))+' RD':'Por iniciar'):l==='nhl'&&status.displayClock&&status.period?(status.period<=3?status.period+'.º período':'Tiempo extra')+' · '+status.displayClock:typ.shortDetail||typ.detail||'En juego';
           box.append(el('p',detail,'matchClock'));
           if(valid)box.append(el('p','Diferencia '+Math.abs(sa-sh)+' · Total '+(Number(sa)+Number(sh)),'notice'));
          }else{top.append(el('h3',displayTeam(x.a)+' – '+displayTeam(x.h)));box.append(el('p','Marcador pendiente','notice'))}
          Portraits.score(top.querySelector('h3'),l,x.a,x.h);
        }
        if(!isTeam(x.k))Portraits.player(copy,l,x.player,x.a,x.h,x.side==='a'?x.a:x.side==='h'?x.h:null,data?.box);
        if(v!==null)copy.append(el('p',isTeam(x.k)&&['margin','win'].includes(x.k)?'Margen: '+v+(!final?(lead>0?' · Cubre ahora':' · No cubre ahora'):''):String(v)+(s==='wait'&&x.dir==='over'?' · Faltan '+Math.max(0,Math.floor(x.line)+1-v):''),'notice'));
        else if(final&&!isTeam(x.k))copy.append(el('p','Sin estadística confirmada para ese jugador.','notice'));
        row.append(mark,copy,btn('Quitar',()=>{t.legs=t.legs.filter(q=>finger(q)!==finger(x));if(!t.legs.length)t.active=false;save(l);render(l);},'Quitar '+title));list.get(groupId).append(row);
      }
      card.append(el('p',hit+' cumplidas · '+pending+' pendientes · '+miss+' falladas'+(even?' · '+even+' justo en la línea':''),'notice'),...list.values());
    }
    results.append(card);
  }
}
function sendLeagueChanges(l,t,match){
  if(typeof SilverAlerts==='undefined')return;
  const rows=[];
  for(const j of match.values()){
    const e=j.event,{a,h}=sides(e),st=stateOf(e),x=score(a),y=score(h);
    rows.push({type:'game',id:'g:'+e.id,name:(a?.team?.abbreviation??tid(a))+'–'+(h?.team?.abbreviation??tid(h)),phase:st.completed?'post':st.state==='in'?'in':'pre',score:(st.completed||st.state==='in')&&x!=null&&y!=null?x+'–'+y:null});
  }
  for(const x of t.legs){
    const j=match.get(x.a+'-'+x.h);if(!j)continue;
    const st=stateOf(j.event);let v=null;
    if(st.completed||st.state==='in')v=isTeam(x.k)?winner(l,j.event,x.k,x.side==='h'?x.h:x.a):measure(l,j.box,x.k,{name:x.player},x.side==='h'?x.h:x.side==='a'?x.a:null);
    const spread=['win','margin'].includes(x.k),m=v===null?null:x.k==='win'?v:x.k==='margin'?v+x.line:x.dir==='under'?x.line-v:v-x.line;
    const status=m===null?'wait':st.completed?m>0?'hit':m===0?'push':'miss':!spread&&x.dir==='over'&&m>0?'hit':'wait';
    const title=spread?(teams.find(z=>asId(z.id)===(x.side==='h'?x.h:x.a))?.displayName??sides(j.event)[x.side]?.team?.displayName??'Equipo')+' · '+info(l,x.k)+(x.k==='margin'?' '+x.line:''):(x.player||pair(j.event).map((_,i)=>(i?sides(j.event).h:sides(j.event).a)?.team?.abbreviation??'').join('–'))+' · '+info(l,x.k)+' · '+(x.dir==='under'?'Menos de ':'Más de ')+x.line;
    const progress=v===null||st.completed?'':spread?(m>0?'cubre ahora':'no cubre ahora'):x.dir==='over'&&m<=0?'faltan '+Math.max(0,Math.floor(x.line)+1-v):'';
    rows.push({type:'leg',id:'l:'+j.event.id+':'+finger(x),name:title,value:v,status,progress});
  }
  SilverAlerts.storeCut(l,t,rows);
}
async function updateTickets(force=''){
  if(refreshBusy){if(force)queuedTicket=force;return;}refreshBusy=true;
  try {
    await Promise.all(Object.entries(models).flatMap(([l,m])=>m.tickets.filter(t=>t.legs.length&&(t.id===force||(t.active&&!rowRun(t).done))).map(async t=>{
      const r=rowRun(t),date=t.date,match=new Map();const board='scoreboard?dates='+date.replaceAll('-','');
      try{
        const events=(await get(l,board)).events??[];
        for(const x of t.legs){
          const key=x.a+'-'+x.h,choices=events.filter(e=>pair(e).join('-')===key);
          if(choices.length!==1)continue;
          const old=match.get(key);match.set(key,{event:choices[0],need:Boolean(old?.need||!isTeam(x.k))});
        }
        await Promise.all([...match.values()].map(async j=>{
          if(!j.need||!['in','post'].includes(stateOf(j.event).state))return;
          try{j.box=await get(l,'summary?event='+j.event.id,stateOf(j.event).completed?300000:0);}catch{}
        }));
        if(!m.tickets.includes(t)||date!==t.date||runs.get(t.id)!==r||(!t.active&&t.id!==force))return;
        if(t.active)sendLeagueChanges(l,t,match);
        r.games=match;r.done=match.size===new Set(t.legs.map(x=>x.a+'-'+x.h)).size&&[...match.values()].every(j=>stateOf(j.event).completed===true&&(!j.need||j.box));
        r.status=r.done?'Partidos finalizados · Resultados':match.size?'Actualizado a las '+hh.format(new Date())+' RD':'No encontré esos partidos en la fecha indicada, o hay más de un juego entre los mismos equipos.';
      }catch{if(runs.get(t.id)===r)r.status='El servicio no respondió. Conservé el último corte disponible.';}
    })));
  }finally{refreshBusy=false;if(current!=='nba')render(current);if(queuedTicket){const q=queuedTicket;queuedTicket='';queueMicrotask(()=>updateTickets(q));}}
}
let queuedTicket='';
window.addEventListener('hashchange',route);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')updateTickets();});
setInterval(()=>{if(document.visibilityState==='visible')updateTickets();},15000);
route();
})();
