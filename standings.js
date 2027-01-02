(()=>{
const $=id=>document.getElementById(id),paths={nba:'basketball/nba',mlb:'baseball/mlb',nhl:'hockey/nhl'};
function make(t,s,c){const x=document.createElement(t);if(s!=null)x.textContent=s;if(c)x.className=c;return x}
const panel=make('section',null,'panel leagueStand'),launch=make('button','Posiciones'),title=make('h2'),refresh=make('button','Actualizar tabla'),line=make('div',null,'split'),time=make('p',null,'notice'),nav=make('div',null,'tools'),out=make('div'),back=make('button','Ver marcadores');
line.append(title,refresh);panel.append(line,time,nav,out,back);$('marcadores').after(panel);document.querySelector('.score-source').prepend(launch);panel.hidden=true;
let league,seq=0,group=0,cache={};
const stat=(r,...keys)=>{const s=r.stats?.find(a=>keys.includes(a.name)||keys.includes(a.abbreviation));return s?.displayValue??s?.value??'–'};
const translate=s=>String(s||'General').replace('Eastern Conference','Conferencia Este').replace('Western Conference','Conferencia Oeste').replace('American League','Liga Americana').replace('National League','Liga Nacional').replace('Atlantic Division','División Atlántica').replace('Metropolitan Division','División Metropolitana').replace('Central Division','División Central').replace('Pacific Division','División Pacífico');
function draw(data){
 const groups=[];function collect(c){if(c.standings?.entries?.length)groups.push(c);else (c.children||[]).forEach(collect)}collect(data);
 if(!groups.length)throw Error();
 group=Math.min(group,groups.length-1);nav.replaceChildren();out.replaceChildren();
 const g=groups[group],hockey=league==='nhl',rows=g.standings.entries;
 groups.forEach((x,i)=>{const b=make('button',translate(x.name));b.setAttribute('aria-pressed',i===group?'true':'false');b.onclick=()=>{group=i;draw(data)};nav.append(b)});
 const fields=hockey?[['PJ','gamesPlayed','GP'],['G','wins'],['P','losses'],['PE','otLosses','OTL','OT'],['PTS','points','PTS'],['Racha','streak']]:[['G','wins'],['P','losses'],['PCT','winPercent','winPercentage','PCT'],['Dif.','gamesBehind','GB'],['Racha','streak'],['Últ. 10','Last Ten Games','lastTen','L10']];
 const shown=fields.filter(([, ...keys])=>rows.some(r=>stat(r,...keys)!=='–'));
 const wrap=make('div',null,'statsWrap'),table=make('table'),header=make('tr');header.append(make('th','Pos. · Equipo'),...shown.map(f=>make('th',f[0])));table.append(header);
 const sorted=[...rows].sort((a,b)=>{const rank=r=>Number(stat(r,'playoffSeed'));if(rank(a)>0&&rank(b)>0)return rank(a)-rank(b);const metric=r=>Number(hockey?stat(r,'points','PTS'):stat(r,'winPercent','winPercentage','PCT'));return metric(b)-metric(a)});
 sorted.forEach((r,i)=>{const tr=make('tr'),th=make('th'),t=r.team||{},cell=make('span',null,'standingClub');cell.append(make('span',i+1));const img=new Image();img.alt='';img.onerror=()=>img.remove();img.src=t.logos?.[0]?.href||'https://a.espncdn.com/i/teamlogos/'+league+'/500/'+String(t.abbreviation).toLowerCase()+'.png';cell.append(img,window.SilverAthleteProfile?.teamButton(league,{id:t.id,name:t.displayName,code:t.abbreviation,logo:t.logos?.[0]?.href},t.shortDisplayName||t.displayName||t.abbreviation)||make('span',t.shortDisplayName||t.displayName||t.abbreviation));th.append(cell);tr.append(th,...shown.map(([, ...keys])=>make('td',stat(r,...keys))));table.append(tr)});
 wrap.append(table);out.append(wrap,make('p',hockey?'PJ · Partidos jugados / G · Ganados / P · Perdidos / PE · Derrotas en tiempo extra / PTS · Puntos':'G · Ganados / P · Perdidos / PCT · Porcentaje de victorias / Dif. · Juegos de diferencia','notice'));
}
async function open(l,force=false,scroll=true){
 league=l;const n=++seq;panel.hidden=false;launch.setAttribute('aria-expanded','true');title.textContent='Posiciones '+l.toUpperCase();nav.replaceChildren();out.replaceChildren();time.textContent='Cargando posiciones…';if(scroll)panel.scrollIntoView({block:'start'});
 try{if(force||!cache[l]||Date.now()-cache[l].date>180000){const res=await fetch('https://site.api.espn.com/apis/v2/sports/'+paths[l]+'/standings'+(l==='mlb'?'?season='+(new Date().getFullYear()-(new Date().getMonth()<2?1:0)):'' ),{cache:'no-store',signal:AbortSignal.timeout(11000)});if(!res.ok)throw Error();cache[l]={data:await res.json(),date:Date.now()}}
 if(n!==seq)return;const {data,date}=cache[l];draw(data);time.textContent=[data.season?.displayName||data.season?.year||data.children?.[0]?.standings?.season?.displayName,'Consultado '+new Date(date).toLocaleTimeString('es-DO',{timeZone:'America/Santo_Domingo'})+' RD'].filter(Boolean).join(' · ')
 }catch{if(n!==seq)return;time.textContent='No se pudieron cargar las posiciones. Pulsa Actualizar tabla para reintentar.';if(cache[l])try{draw(cache[l].data);time.textContent='Última tabla disponible. No se pudo actualizar.'}catch{}}
}
function hide(){seq++;panel.hidden=true;group=0;launch.setAttribute('aria-expanded','false')}
const current=()=>SilverRoute.anchor($('navTicket')).match(/mlb|nhl/)?.[0]||'nba';
launch.onclick=()=>open(current());refresh.onclick=()=>open(league,true);back.onclick=()=>{if(SilverRoute.hash!=='#nba')hide();$('marcadores').scrollIntoView()};function updatePage(){hide();if(SilverRoute.hash==='#nba')open('nba',false,false)}window.addEventListener('silver-route',updatePage);updatePage();
for(const section of document.querySelectorAll('.homeScores')){const a=section.querySelector('a'),b=make('button','Posiciones');b.onclick=()=>{group=0;open(SilverRoute.anchor(a).slice(1))};a.before(b)}
const existing=[...$('extra').children].find(x=>x.textContent==='Clasificación');if(existing){existing.textContent='Posiciones';existing.onclick=()=>open('nba')}
})();
