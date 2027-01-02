(()=>{
const $=id=>document.getElementById(id),make=(t,s,c)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e};
const area=make('section',null,'panel rankArea');$('analizador').id='filterPanel';area.id='ranking';$('filterPanel').before(area);
area.innerHTML='<div class="eyebrow">NBA · ANÁLISIS</div><div class="split"><h2>Líderes por estadística</h2><div class="analysis-links"><a href="#analizador-chat" id="chatJump">Silver IA</a><a href="#filterPanel" id="onePlayer">Análisis individual</a></div></div><div class="rankTools"><label>Partidos<select id="rankGames"><option value="5">Últimos 5</option><option value="10">Últimos 10</option></select></label><button id="rankGo" class="primary">Ver ranking</button></div><p class="notice" id="rankMsg" role="status"></p><div id="rankList"></div><details class="hint"><summary>Cómo se calcula</summary><p>Se cuentan los últimos partidos en los que cada jugador participó, dentro de los 35 días recientes. Solo entran jugadores con la muestra completa. Se ordenan por porcentaje de acierto y luego por aciertos y promedio. Cada estadística tiene su propia línea. «Al menos» incluye el empate; en «Más de» o «Menos de», un valor igual queda nulo y no entra en el porcentaje. Los resultados van del más reciente al más antiguo. Toca al jugador para ver su ficha.</p></details>';

const base='https://site.api.espn.com/apis/site/v2/sports/basketball/nba/',day=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santo_Domingo'}).format(t).replaceAll('-','');
const msg=$('rankMsg'),list=$('rankList'),memo=new Map();let running=false,count=0,failed=0,sample=[],loaded=0;
async function get(url){const r=await fetch(base+url,{signal:AbortSignal.timeout(12000),credentials:'omit'});if(!r.ok)throw Error();return r.json()}
async function box(e){
 if(memo.has(e.id))return memo.get(e.id);
 const d=await get('summary?event='+e.id),result=[];
 for(const t of d.boxscore?.players||[])for(const g of t.statistics||[]){
 const opp=d.boxscore.players.find(o=>o.team.id!==t.team.id)?.team?.abbreviation||'Ver partido';
 for(const row of g.athletes||[]){if(!row.athlete?.id||row.didNotPlay)continue;
 const read=key=>{const i=g.labels?.indexOf(key),raw=String(row.stats?.[i]??'').trim();return /^\d+(?:-\d+)?$/.test(raw)?Number(raw.split('-')[0]):null};
 const [p,r,a,three,st,bl,to,fg,ft]=['PTS','REB','AST','3PT','STL','BLK','TO','FG','FT'].map(read);if([p,r,a].includes(null))continue;
 result.push({id:row.athlete.id,name:row.athlete.displayName,club:t.team.id,p,r,a,three,st,bl,to,fg,ft,pra:p+r+a,pr:p+r,pa:p+a,ra:r+a,opp,event:e.id,date:e.date})}}
 if(!result.length)throw Error();if(memo.size>295)memo.delete(memo.keys().next().value);memo.set(e.id,result);return result
}
const categories=[['p',20,'Puntos'],['p',15,'Puntos'],['r',10,'Rebotes'],['a',10,'Asistencias'],['three',3,'Triples anotados'],['st',1,'Robos'],['bl',1,'Tapones'],['to',2,'Pérdidas'],['fg',7,'Tiros de campo anotados'],['ft',3,'Tiros libres anotados'],['pra',30,'Puntos + rebotes + asistencias'],['pr',25,'Puntos + rebotes'],['pa',25,'Puntos + asistencias'],['ra',10,'Rebotes + asistencias']];
const {format,parse,bind,outcome,tally}=SilverLines;
const conditions={atleast:'Al menos',over:'Más de',under:'Menos de'};
const titleLine=(dir,line)=>conditions[dir]+' '+format(line);
const pct=r=>r.rate===null?'Sin decisión':Math.round(r.rate*100)+'%';
const countLine=r=>r.hits+'/'+r.graded+' · '+pct(r)+(r.pushes?' · '+r.pushes+(r.pushes===1?' nulo':' nulos'):'');
const statStyle={hit:'passStat',miss:'missStat',push:'rankPush',missing:''};
const statIcon={hit:'✓ ',miss:'× ',push:'= ',missing:''};
const configKey='silver-sport-rank-lines-v1';
let saved={};
try{saved=JSON.parse(localStorage.getItem(configKey)||'{}')||{}}catch{}
const configs=categories.map(([k,defaultLine],i)=>{
 const id=k+'-'+defaultLine, cached=saved[id], line=parse(cached?.line);
 return {id,i,k,defaultLine,line:line??defaultLine,dir:Object.hasOwn(conditions,cached?.dir)?cached.dir:'atleast'};
});
function saveConfig(){
 try{localStorage.setItem(configKey,JSON.stringify(Object.fromEntries(configs.map(({id,line,dir})=>[id,{line,dir}]))));}catch{}
}
const sheet=make('dialog',null,'gameSheet rankSheet');document.body.append(sheet);
sheet.setAttribute('aria-label','Ficha del jugador');
function detail(a,k,line,label,dir,initial){
 const inner=make('div',null,'gameInner'),close=make('button','Volver'),header=make('div',null,'gameTop'),r=a[0];
 header.append(close,make('strong','SILVER SPORT · NBA'));inner.append(header);close.onclick=()=>sheet.close();
 Portraits.player(inner,'nba',r.name,null,null,r.club,null,r.id);
 inner.append(make('h2',r.name));const full=window.SilverAthleteProfile?.button('nba',{id:r.id,name:r.name,club:r.club,source:'espn'},'Perfil completo y Game Log');if(full)inner.append(full);const area=make('div');inner.append(area);
 function view(n){
 const games=a.slice(0,n),r=tally(games.map(x=>x[k]),dir,line);
 area.replaceChildren(make('h3',label+' · '+titleLine(dir,line)),make('p',countLine(r)+' · Promedio '+(r.avg?.toFixed(1)??'–'),'matchClock'));
 if(a.length>=10&&a.slice(0,10).every(x=>Number.isFinite(x[k]))){const b=make('button',n===5?'Ver últimos 10':'Ver últimos 5');b.onclick=()=>view(n===5?10:5);area.append(b)}
 const wrap=make('div',null,'statsWrap'),table=make('table'),tr=make('tr');
 for(const s of ['Partido','Meta','PTS','REB','AST','3PM','ROB','TAP','PÉR','TC','TL','PRA','PR','PA','RA'])tr.append(make('th',s));table.append(tr);
 for(const x of games){const row=make('tr'),th=make('th'),link=make('a',new Date(x.date).toLocaleDateString('es-DO',{day:'numeric',month:'short',timeZone:'America/Santo_Domingo'})+' · '+x.opp);
 link.href='#ficha-nba-'+x.event;link.onclick=()=>sheet.close();th.append(link);const state=outcome(x[k],dir,line);row.append(th,make('td',statIcon[state]+(x[k]??'–'),statStyle[state]));
 for(const f of ['p','r','a','three','st','bl','to','fg','ft','pra','pr','pa','ra'])row.append(make('td',x[f]??'–'));table.append(row)}
 wrap.append(table);area.append(wrap,make('p','Desliza la tabla para ver todas las estadísticas. Toca la fecha para abrir el partido.','notice'));
 }
 view(initial);sheet.replaceChildren(inner);sheet.showModal();sheet.scrollTop=0
}
let groupSize=5, groups=[];
const cards=configs.map((c,i)=>{
 const label=categories[i][2], root=make('section',null,'leadersBlock'), head=make('h3',label), controls=make('div',null,'rankLineControls');
 const condition=make('select'), field=make('div',null,'lineField'), caption=make('label','Línea'), stepper=make('div',null,'lineStepper');
 const down=make('button','−'), input=make('input'), up=make('button','+'), conditionLabel=make('label','Condición');
 const status=make('p',null,'notice rankLineStatus'), result=make('div');
 const hint=label+(c.k==='p'?' (meta inicial '+c.defaultLine+')':'');
 condition.setAttribute('aria-label','Condición de '+hint);
 for(const [value,name] of Object.entries(conditions))condition.append(new Option(name,value));
 condition.value=c.dir;conditionLabel.append(condition);
 input.id='rank-line-'+c.id;input.type='text';input.inputMode='decimal';input.maxLength=12;input.autocomplete='off';
 input.value=format(c.line);input.setAttribute('aria-label','Línea de '+hint);caption.htmlFor=input.id;
 for(const [button,verb] of [[down,'Bajar'],[up,'Subir']]){
  button.type='button';button.setAttribute('aria-label',verb+' la línea de '+hint+' en medio punto');
 }
 status.setAttribute('role','status');
 stepper.append(down,input,up);field.append(caption,stepper);controls.append(conditionLabel,field);root.append(head,controls,status,result);list.append(root);
 const update=()=>{saveConfig();paintCategory(c,{head,status,result},label)};
 bind(input,down,up,{fallback:()=>c.line,ready:line=>{c.line=line;update()},invalid:()=>{status.textContent='Escribe un número entre 0 y 999, por ejemplo 10,5.';}});
 condition.addEventListener('change',()=>{c.dir=condition.value;const line=parse(input.value);if(line!==null){c.line=line;update()}else{saveConfig()}});
 return {head,status,result,label};
});
function paintCategory(c,{head,status,result},label){
 const {k,line,dir}=c,n=groupSize;
 head.textContent=label+' · '+titleLine(dir,line);
 status.textContent='';
 const ranks=groups.map(a=>({a,used:a.slice(0,n)})).filter(x=>x.used.every(g=>Number.isFinite(g[k])))
 .map(({a,used})=>({a,used,...tally(used.map(x=>x[k]),dir,line)}))
 .filter(r=>!minHits.value||r.hits>=n-(minHits.value==='almost'?1:0))
 .sort((a,b)=>(b.rate??-1)-(a.rate??-1)||b.hits-a.hits||(dir==='under'?a.avg-b.avg:b.avg-a.avg)||a.a[0].name.localeCompare(b.a[0].name));
 const wasOpen=result.querySelector('details')?.open||false;
 result.replaceChildren();
 if(!ranks.length){if(loaded)result.append(make('p',minHits.value?'Nadie alcanzó esta meta en la muestra.':'Sin jugadores con la muestra completa.','notice'));return;}
 const strip=make('div',null,'leadersStrip'),more=make('details'),all=make('div',null,'allRanks');
 function card(item,i){
  const {a,used,avg}=item,r=a[0],b=make('button',null,'leaderTile');b.type='button';b.onclick=()=>detail(a,k,line,label,dir,n);
  Portraits.player(b,'nba',r.name,null,null,r.club,null,r.id);b.append(make('strong',(i+1)+'. '+r.name),make('span',countLine(item),'matchClock'),make('small','Prom. '+avg.toFixed(1)));
  const values=make('span',null,'recentNums');
  used.forEach(x=>values.append(make('span',x[k],statStyle[outcome(x[k],dir,line)])));b.append(values);return b;
 }
 ranks.slice(0,3).forEach((item,i)=>strip.append(card(item,i)));
 more.append(make('summary','Ver todos los jugadores ('+ranks.length+')'),all);
 const expand=()=>{if(more.open&&!all.childNodes.length)ranks.forEach((item,i)=>all.append(card(item,i)))};
 more.ontoggle=expand;more.open=wasOpen;result.append(strip,more);expand();
}
function paint(){
 groupSize=+$('rankGames').value;
 const map=new Map();
 for(const row of sample){if(!map.has(row.id))map.set(row.id,[]);const a=map.get(row.id);if(a.length<10&&!a.some(v=>v.event===row.event))a.push(row)}
 groups=[...map.values()].filter(a=>a.length>=groupSize);
 msg.textContent=(running?'Calculando · ':failed?'Parcial · '+failed+' consultas sin datos · ':'')+count+' partidos revisados · '+groups.length+' jugadores con '+groupSize+' partidos';
 for(const [i,c] of configs.entries())paintCategory(c,cards[i],cards[i].label);
}
const minHits=make('select');minHits.setAttribute('aria-label','Aciertos mínimos');
const totalOrMore=make('label','Aciertos');totalOrMore.append(minHits);$('rankGo').before(totalOrMore);
function hitOptions(){
 const n=Number($('rankGames').value),prior=minHits.value;
 minHits.replaceChildren(new Option('Todos',''),new Option((n-1)+'/'+n+' o más','almost'),new Option(n+'/'+n,'perfect'));
 minHits.value=prior||'';
}
hitOptions();minHits.onchange=()=>{if(!running)paint()};
const statFilter=make('select');statFilter.setAttribute('aria-label','Filtrar estadística del ranking');
statFilter.add(new Option('Todas',''));
for(const [key,label] of new Map(categories.map(([key,,label])=>[key,label])))statFilter.add(new Option(label,key));
const rankFilter=make('label','Estadística');rankFilter.append(statFilter);$('rankGo').before(rankFilter);
statFilter.onchange=()=>{for(const [i,c] of configs.entries())cards[i].head.parentNode.hidden=!!statFilter.value&&statFilter.value!==c.k};
for(const [i,c] of configs.entries())cards[i].head.textContent=cards[i].label+' · '+titleLine(c.dir,c.line);
async function runRank(n){
 if(running)return;running=true;loaded=0;const needsPage=SilverRoute.hash==='#ranking';failed=0;count=0;sample=[];groups=[];for(const card of cards)card.result.replaceChildren();msg.textContent='Buscando partidos finalizados…';$('rankGames').disabled=true;$('rankGo').disabled=true;
 try{
 const now=Date.now(),start=now-35*86400000;
 const found=new Map();
 for(let i=0;i<35;i+=5){
 if(needsPage&&SilverRoute.hash!=='#ranking'){running=false;msg.textContent='Cálculo pausado.';return}
 if(document.hidden)await new Promise(resolve=>document.addEventListener('visibilitychange',resolve,{once:true}));
 const days=await Promise.all(Array.from({length:5},(_,j)=>get('scoreboard?dates='+day(now-(i+j)*86400000)+'&limit=100').catch(()=>{failed++;return {}})));
 for(const data of days)for(const e of data.events||[])if(/^\d+$/.test(e.id)&&(e.status?.type?.completed||e.status?.type?.state==='post')&&e.season?.type!==1&&Date.parse(e.date)<=now&&Date.parse(e.date)>=start)found.set(e.id,e);
 msg.textContent=found.size+' partidos finalizados encontrados…';
 if(found.size>=(n+5)*15)break;
 }
 const events=[...found.values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
 if(!events.length)throw Error('No hay partidos finalizados en la muestra.');
 const played=new Map();
 for(let i=0;i<events.length;i+=5){
 if(needsPage&&SilverRoute.hash!=='#ranking'){running=false;msg.textContent='Cálculo pausado.';return}
 if(document.hidden)await new Promise(resolve=>document.addEventListener('visibilitychange',resolve,{once:true}));
 const group=events.slice(i,i+5);
 const rows=await Promise.all(group.map(e=>box(e).catch(()=>{failed++;return []})));
 rows.forEach((r,j)=>{if(r.length){count++;sample.push(...r);for(const t of group[j].competitions[0].competitors){const id=String(t.team.id);played.set(id,1+(played.get(id)||0))}}});
 if(failed>=10&&count===0)throw Error('Las fichas no devolvieron estadísticas completas.');
 if(i%20===0)msg.textContent='Calculando · '+count+' partidos revisados…';
 if(NBA_TEAMS.every(t=>(played.get(String(t.id))||0)>=n+3))break;
 }
 running=false;loaded=n;loadedAt=Date.now();paint();
 }catch(e){running=false;msg.textContent=e.message+' Pulsa Ver ranking para reintentar.'}finally{$('rankGames').disabled=false;$('rankGo').disabled=false}
}
let rankTask=null,loadedAt=0;
function rank(n){
 if(rankTask)return rankTask;
 rankTask=runRank(Number.isInteger(n)?n:Number($('rankGames').value)).finally(()=>{rankTask=null;});
 return rankTask;
}
const chatMarket={puntos:'p',rebotes:'r',asistencias:'a',triples:'three',robos:'st',tapones:'bl',perdidas:'to',pra:'pra',pr:'pr',pa:'pa',ra:'ra'};
async function favorites(q,n){
 const k=chatMarket[q.stat];if(!k)return null;
 if(rankTask)await rankTask;
 if(loaded<n||!sample.length||Date.now()-loadedAt>600000)await rank(n);
 if(!sample.length)return null;
 const map=new Map();
 for(const row of sample){
   if(!map.has(row.id))map.set(row.id,[]);
   const games=map.get(row.id);
   if(games.length<n&&!games.some(g=>g.event===row.event))games.push(row);
 }
 const eligible=q.clubs?new Set(q.clubs.map(String)):null;
 const list=[...map.values()].filter(g=>g.length===n&&g.every(x=>Number.isFinite(x[k]))&&(!eligible||eligible.has(String(g[0].club))))
 .map(g=>({name:g[0].name,club:NBA_TEAMS.find(t=>String(t.id)===String(g[0].club))?.abbreviation,
    ...tally(g.map(x=>x[k]),q.direction,q.line)}))
 .filter(r=>r.graded>=Math.ceil(n*.8)&&r.rate>.5)
 .sort((a,b)=>b.rate-a.rate||b.hits-a.hits||(q.direction==='under'?a.avg-b.avg:b.avg-a.avg));
 return {list:list.slice(0,3),partial:failed>0};
}
window.SilverRanking={favorites};
$('rankGo').onclick=rank;
for(const id of ['rankGames'])$(id).onchange=()=>{hitOptions();if(!running&&loaded<Number($('rankGames').value))rank();else paint()};
function init(){if(!running&&(!loaded||Date.now()-loadedAt>600000)&&SilverRoute.hash==='#ranking')rank()}
window.addEventListener('silver-route',init);init();if(SilverRoute.hash==='#ranking')area.hidden=false;
})();
