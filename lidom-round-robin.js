'use strict';
(()=>{
 const START='2026-12-27', END='2027-01-31', PHASE='2026-2027';
 const CLUBS={669:'Estrellas Orientales',671:'Leones del Escogido',672:'Tigres del Licey',667:'Águilas Cibaeñas'};
 const SEED=[
  {id:876321,date:'2026-12-27',away:667,home:669,as:1,hs:5},
  {id:876312,date:'2026-12-27',away:671,home:672,as:7,hs:4}
 ];
 const validRow=g=>g&&Number.isInteger(g.id)&&/^\d{4}-\d{2}-\d{2}$/.test(g.date)&&g.date>=START&&g.date<=END&&Object.hasOwn(CLUBS,g.away)&&Object.hasOwn(CLUBS,g.home)&&g.away!==g.home&&Number.isInteger(g.as)&&Number.isInteger(g.hs)&&g.as>=0&&g.hs>=0&&g.as!==g.hs;
 function extract(data){
  if(!Array.isArray(data?.dates)||!Number.isInteger(data.totalGames)||data.totalGames<1)throw Error('Calendario incompleto');
  const games=new Map(),seen=new Set();let phaseCount=0;
  for(const date of data.dates){
   for(const g of date.games||[]){
    if(g.gameType!=='L'||!/(?:round\s*robin)/i.test(g.seriesDescription||''))continue;
    const id=g.gamePk, a=g.teams?.away,h=g.teams?.home;
    if(!Number.isInteger(id)||!Object.hasOwn(CLUBS,a?.team?.id)||!Object.hasOwn(CLUBS,h?.team?.id)||a.team.id===h.team.id)continue;
    if(!seen.has(id)){phaseCount++;seen.add(id);}
    if(g.status?.abstractGameState!=='Final'||g.status?.detailedState==='Cancelled')continue;
    const row={id,date:g.officialDate||date.date,away:a.team.id,home:h.team.id,as:a.score,hs:h.score};
    if(!validRow(row))throw Error('Resultado final incompleto');
    games.set(id,row);
   }
  }
  if(phaseCount<36||!SEED.every(g=>games.has(g.id)))throw Error('Corte anterior o incompleto');
  return {games:[...games.values()],scheduled:phaseCount};
 }
 function build(games,cutoff){
  const table=Object.fromEntries(Object.keys(CLUBS).map(id=>[id,{id:+id,name:CLUBS[id],w:0,l:0,rs:0,ra:0,streak:0,last:''}]));
  const unique=new Map(games.filter(g=>validRow(g)&&g.date<=cutoff).map(g=>[g.id,g]));
  const finals=[...unique.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id);
  function record(t,rs,ra){const win=rs>ra,kind=win?'G':'P';if(win)t.w++;else t.l++;t.rs+=rs;t.ra+=ra;t.streak=t.last===kind?t.streak+1:1;t.last=kind}
  for(const g of finals){record(table[g.away],g.as,g.hs);record(table[g.home],g.hs,g.as)}
  const rows=Object.values(table).map(t=>({...t,j:t.w+t.l,pct:t.w+t.l?t.w/(t.w+t.l):null,rd:t.rs-t.ra}));
  rows.sort((a,b)=>(b.pct??-1)-(a.pct??-1)||b.rd-a.rd||b.w-a.w||a.name.localeCompare(b.name,'es'));
  let rank=0,lastPct;
  rows.forEach((r,i)=>{if(i===0||r.pct!==lastPct)rank=i+1;lastPct=r.pct;r.rank=rank;r.gb=((rows[0].w-r.w)+(r.l-rows[0].l))/2;});
  return {rows,played:finals.length,lastDate:finals.at(-1)?.date||null};
 }
 if(typeof module==='object'&&module.exports){module.exports={build,extract,SEED};return}
 const by=id=>document.getElementById(id), table=by('lidom-rr-standings'),status=by('lidom-rr-status');
 if(!table||!status)return;
 const todayRD=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santo_Domingo'}).format(new Date());
 const localToday=()=>{const d=todayRD();return d>END?END:d<START?START:d};
 const displayDate=d=>new Intl.DateTimeFormat('es-DO',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
 const checkedAt=()=>new Intl.DateTimeFormat('es-DO',{timeZone:'America/Santo_Domingo',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}).format(new Date());
 const CACHE='silver-lidom-round-robin-2026-27-v1';
 const onLidom=()=>location.hash==='#lidom'||/^\/lidom\/?$/.test(location.pathname)||(typeof SilverRoute!=='undefined'&&SilverRoute.hash==='#lidom');
 const syncVisibility=()=>{by('lidom-rr-panel').hidden=!onLidom()};
 let data={games:SEED,scheduled:36},verified=false,lastCheck='',flight=false,attempt=0;
 try{const saved=JSON.parse(localStorage.getItem(CACHE)||'null');if(saved&&Array.isArray(saved.games)&&saved.games.every(validRow)&&SEED.every(x=>saved.games.some(y=>y.id===x.id))){data=saved;lastCheck=saved.checkedAt||''}}catch{}
 
 const node=(tag,txt)=>{const el=document.createElement(tag);if(txt!=null)el.textContent=String(txt);return el};
 const pct=n=>n===null?'—':n===1?'1.000':n.toFixed(3).replace(/^0/,'');
 const gap=n=>n===0?'—':String(n).replace('.',',');
 function render(){
  const cutoff=localToday(),result=build(data.games,cutoff),rows=result.rows;
  table.tBodies[0].replaceChildren(...rows.map(r=>{
   const row=node('tr'),name=node('th'),club=node('span');name.scope='row';club.className='extra-club';
   const rank=node('span',r.rank+'.');rank.className='lidom-rr-rank';
   const img=node('img');img.src='equipo-lidom-'+r.id+'.svg';img.alt='';img.width=30;img.height=30;img.loading='lazy';
   club.append(rank,img,window.SilverAthleteProfile?.teamButton('lidom',{id:r.id,name:r.name},r.name)||node('span',r.name));name.append(club);
   if(r.rank<=2)row.classList.add('lidom-rr-top');
   row.append(name,...[r.j,r.w,r.l,pct(r.pct),gap(r.gb),r.rd>0?'+'+r.rd:String(r.rd),r.last?r.last+r.streak:'—'].map(v=>node('td',v)));
   return row;
  }));
  table.hidden=false;
  const base=result.lastDate?'Resultados finales hasta '+displayDate(result.lastDate)+' · '+result.played+' de '+data.scheduled+' juegos.':'Sin juegos finalizados para el corte seleccionado.';
  status.textContent=base+(verified?' · Consulta: '+lastCheck+' RD.':lastCheck?' · Último corte guardado: '+lastCheck+' RD.':' · Corte inicial verificado del 27 dic. Pendiente consulta en vivo.');
 }
 async function refresh(force=false){
  if((!force&&(document.hidden||!onLidom()))||flight||(!force&&Date.now()-attempt<60000))return;
  attempt=Date.now();flight=true;
  try{
   const url='https://statsapi.mlb.com/api/v1/schedule?sportId=17&leagueId=131&startDate='+START+'&endDate='+END+'&gameTypes=L';
   const res=await fetch(url,{credentials:'omit',cache:'no-cache',signal:AbortSignal.timeout(8500)});if(!res.ok)throw Error('HTTP '+res.status);
   const next=extract(await res.json());
   if(!data.games.every(g=>next.games.some(n=>n.id===g.id)))throw Error('Corte anterior');
   next.checkedAt=checkedAt();data=next;verified=true;lastCheck=next.checkedAt;
   try{localStorage.setItem(CACHE,JSON.stringify(next))}catch{}
  }catch{verified=false}
  finally{flight=false;render()}
 }
 window.addEventListener('silver-route',()=>{syncVisibility();refresh()});window.addEventListener('hashchange',()=>{syncVisibility();refresh()});document.addEventListener('visibilitychange',()=>refresh());
 setInterval(()=>refresh(),60000);syncVisibility();render();refresh();
 if(onLidom()&&new URLSearchParams(location.search).get('tabla')==='round-robin')requestAnimationFrame(()=>requestAnimationFrame(()=>by('lidom-rr-panel')?.scrollIntoView({block:'start'})));
})();

;(()=>{
 if(typeof window==='undefined'||!('IntersectionObserver' in window))return;
 const selectors='#page-heading,#news-cover-title,#media-featured-title,#media-featured h3,#scoreTitle,#lidom-heading,#lidom-position-title,#lidom-regular-position-title,#lidom-season-title,#home-forecast-heading';
 const observed=new WeakSet(),timers=new WeakMap(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const onCover=()=>{const h=location.hash.slice(1),p=location.pathname;return h==='inicio'||h==='lidom'||(!h&&(/^\/(?:inicio\/?|lidom\/?)?$/.test(p)))};
 function play(el){if(!onCover()||reduced.matches)return;clearTimeout(timers.get(el));el.classList.remove('ss-cover-playing');requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!onCover())return;el.classList.add('ss-cover-playing');timers.set(el,setTimeout(()=>el.classList.remove('ss-cover-playing'),2200))}));}
 const observer=new IntersectionObserver(items=>{for(const x of items)if(x.isIntersecting)play(x.target)},{threshold:.2});
 function prepare(el){
  const active=onCover();el.classList.toggle('ss-cover-wave',active);if(!active){el.classList.remove('ss-cover-playing');return;}
  if(!observed.has(el)){observed.add(el);observer.observe(el);el.addEventListener('pointerenter',()=>{if(matchMedia('(hover: hover)').matches&&!el.classList.contains('ss-cover-playing'))play(el)})}
  if(reduced.matches)return;
  const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;const nodes=[];while((n=walk.nextNode()))if(n.textContent.trim()&&!n.parentElement.closest('.ss-cover-word,svg,style,script'))nodes.push(n);
  if(!nodes.length)return;
  const label=el.textContent.trim();if(label)el.setAttribute('aria-label',label);
  let i=0;for(const node of nodes){const f=document.createDocumentFragment();for(const token of node.textContent.split(/(\s+)/)){if(!token||/^\s+$/.test(token)){f.append(document.createTextNode(token));continue;}const word=document.createElement('span');word.className='ss-cover-word';for(const glyph of [...token]){const span=document.createElement('span');span.className='ss-cover-letter';span.style.setProperty('--i',String(i++));span.textContent=glyph;word.append(span);}f.append(word);}node.replaceWith(f);}
  const r=el.getBoundingClientRect();if(r.height&&r.bottom>0&&r.top<innerHeight)play(el);
 }
 let queued=false;function scan(){queued=false;document.querySelectorAll(selectors).forEach(prepare)}
 function queue(){if(queued)return;queued=true;requestAnimationFrame(scan)}
 new MutationObserver(records=>{if(records.some(r=>{const e=r.target.nodeType===1?r.target:r.target.parentElement;return e?.closest(selectors)||e?.closest('#media-featured');}))queue()}).observe(document.body,{childList:true,subtree:true,characterData:true});
 window.addEventListener('hashchange',queue);window.addEventListener('silver-route',queue);document.addEventListener('silver-view',queue);scan();
})();
