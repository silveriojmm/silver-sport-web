'use strict';
(()=>{
 const batting={battingAverage:'Promedio de bateo (AVG)',homeRuns:'Jonrones',runsBattedIn:'Carreras impulsadas',hits:'Hits',stolenBases:'Bases robadas',runs:'Carreras anotadas',onBasePercentage:'Porcentaje de embasarse (OBP)',sluggingPercentage:'Slugging (SLG)',onBasePlusSlugging:'OPS'};
 const pitching={earnedRunAverage:'Efectividad (ERA)',strikeouts:'Ponches',wins:'Victorias',saves:'Salvamentos',walksAndHitsPerInningPitched:'WHIP',inningsPitched:'Entradas lanzadas',holds:'Ventajas preservadas (HLD)'};
 const nba={'offensive.avgPoints':'Puntos por juego','general.avgRebounds':'Rebotes por juego','offensive.avgAssists':'Asistencias por juego','offensive.avgThreePointFieldGoalsMade':'Triples por juego','defensive.avgSteals':'Robos por juego','defensive.avgBlocks':'Tapones por juego','offensive.fieldGoalPct':'% de tiros de campo','offensive.threePointFieldGoalPct':'% de triples','offensive.freeThrowPct':'% de tiros libres','general.doubleDouble':'Dobles-dobles','general.tripleDouble':'Triples-dobles','offensive.points':'Puntos totales','general.rebounds':'Rebotes totales','offensive.assists':'Asistencias totales'};
 const nhl={'offensive.points':'Puntos','offensive.goals':'Goles','offensive.assists':'Asistencias','general.plusMinus':'Más/menos (+/–)','offensive.powerPlayGoals':'Goles en superioridad','offensive.gameWinningGoals':'Goles decisivos','offensive.shotsTotal':'Tiros a puerta','general.wins':'Victorias de porteros','defensive.saves':'Atajadas','defensive.shutouts':'Porterías a cero'};
 const links={lidom:'https://lidom.com/estadisticas/',nba:'https://www.espn.com/nba/stats',nhl:'https://www.espn.com/nhl/stats',mlb:'https://www.mlb.com/stats'};
 const groups={hitting:batting,pitching};
 const zone='America/Santo_Domingo',cache=new Map(),busy=new Map();
 const safe=v=>String(v??'').slice(0,90);
 const number=v=>typeof v==='number'?Number.isFinite(v):/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)%?$/.test(String(v??'').trim());
 const node=(tag,s)=>{const n=document.createElement(tag);n.textContent=s;return n};
 function year(league){
  const d=new Intl.DateTimeFormat('sv-SE',{timeZone:zone}).format(new Date()),y=Number(d.slice(0,4)),m=Number(d.slice(5,7));
  return y-(m<(league==='lidom'?8:3)?1:0);
 }
 function options(league,group){return groups[group]&&(league==='mlb'||league==='lidom')?groups[group]:league==='nhl'?nhl:nba}
 const photoForBall=(id,minor=false)=>/^\d{1,10}$/.test(String(id??''))?'https://img.mlbstatic.com/'+(minor?'milb':'mlb')+'-photos/image/upload/w_120,q_auto:best/v1/people/'+id+'/headshot/67/current':'';
 function espnPhoto(a){
  const url=a.headshot?.href??a.headshot;
  return typeof url==='string'&&/^https:\/\/a\.espncdn\.com\/i\/headshots\//.test(url)?url:'';
 }
 function playerCell(name,photo,alternate){
  const cell=node('td',''),label=node('span',''),portrait=node('span',name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase());
  label.className='leader-player';portrait.className='leader-avatar';portrait.setAttribute('aria-hidden','true');
  const request=(url,second)=>{
   if(!url)return;
   const image=node('img','');image.alt='';image.width=35;image.height=35;image.className='leader-photo-loading';image.loading='lazy';image.decoding='async';image.referrerPolicy='no-referrer';
   image.addEventListener('load',()=>{if(image.naturalWidth>1){image.className='';portrait.replaceChildren(image)}else{image.remove();if(second)request(second,'')}},{once:true});
   image.addEventListener('error',()=>{image.remove();if(second)request(second,'')},{once:true});portrait.append(image);image.src=url;
  };
  request(photo,alternate);
  label.append(portrait,node('span',name));cell.append(label);return cell;
 }
 function baseball(data,stat,y,l){
  const category=data.leagueLeaders?.find(x=>x.season==String(y)&&x.leaderCategory===stat);
  const players=(category?.leaders||[]).filter(x=>x.person?.fullName&&number(x.value)&&(l!=='lidom'||String(x.league?.id)==='131'));
  return {season:l==='lidom'?y+'–'+String(y+1).slice(-2):String(y),rows:players.slice(0,30).map(x=>[safe(x.rank),safe(x.person.fullName),safe(x.team?.name||'–'),safe(x.value),photoForBall(x.person.id),photoForBall(x.person.id,true)])}
 }
 function espn(data,code){
  const [group,stat]=code.split('.'),index=data.categories?.find(c=>c.name===group)?.names?.indexOf(stat)??-1;
  if(index<0)return {season:'',rows:[]};
  const used=new Set(),rows=[];
  for(const x of data.athletes||[]){
   const a=x.athlete,g=x.categories?.find(c=>c.name===group),v=g?.values?.[index],rank=g?.ranks?.[index];
   if(!a?.displayName||!number(v)||used.has(a.id))continue;
   used.add(a.id);
   const value=g.totals?.[index];rows.push([safe(number(rank)&&+rank>0?rank:rows.length+1),safe(a.displayName),safe(a.teamShortName||a.teamName||'–'),safe(number(value)?value:v),+v,espnPhoto(a)]);
  }
  rows.sort((a,b)=>b[4]-a[4]);
  return {season:safe(data.requestedSeason?.displayName||data.currentSeason?.displayName||''),rows:rows.slice(0,5).map(([rank,name,team,value,,photo])=>[rank,name,team,value,photo,''])}
 }
 async function fetchBoard(league,group,stat,refresh){
  const y=year(league),baseballLeague=league==='lidom'||league==='mlb';
  const key=baseballLeague?[league,group,y].join(':'):[league,stat].join(':'),prior=cache.get(key);
  if(!refresh&&prior&&Date.now()-prior.t<300000)return prior.data;
  if(busy.has(key))return busy.get(key);
  const url=baseballLeague?new URL('https://statsapi.mlb.com/api/v1/stats/leaders'):new URL('https://site.web.api.espn.com/apis/common/v3/sports/'+(league==='nhl'?'hockey/nhl':'basketball/nba')+'/statistics/byathlete');
  if(baseballLeague)url.search=new URLSearchParams({sportId:league==='lidom'?'17':'1',...(league==='lidom'?{leagueId:'131'}:{}),season:String(y),gameType:'R',statGroup:group,leaderCategories:Object.keys(groups[group]).join(','),limit:'5'});
  else url.search=new URLSearchParams({limit:'5',seasontype:'2',sort:stat+':desc'});
  const task=(async()=>{
   const r=await fetch(url.href,{credentials:'omit',signal:AbortSignal.timeout(11500)});
   if(!r.ok)throw Error('Fuente no disponible');
   const data=await r.json();if(!Array.isArray(baseballLeague?data.leagueLeaders:data.athletes))throw Error('Datos incompletos');
   cache.set(key,{t:Date.now(),data});return data;
  })().finally(()=>busy.delete(key));busy.set(key,task);return task;
 }
 function install(panel){
  const get=k=>panel.querySelector('[data-leader-'+k+']'),group=get('group'),stat=get('stat'),tbody=get('table').tBodies[0];
  const refresh=get('refresh'),status=get('status'),table=get('table'),caption=get('caption'),source=get('source');
  const launch=document.querySelector('[data-leader-open="'+panel.dataset.leaders+'"]'),title=get('title');
  let league=panel.dataset.leaders==='lidom'?'lidom':'nba',seq=0;
  const current=()=>options(league,group.value);
  function fill(){
   get('group-wrap').hidden=league==='nba'||league==='nhl';
   const prev=stat.value;
   stat.replaceChildren(...Object.entries(current()).map(([key,text])=>{const o=node('option',text);o.value=key;return o}));
   if(Object.hasOwn(current(),prev))stat.value=prev;
   source.href=links[league];source.textContent='Fuente: '+(league==='lidom'?'MLB Stats API · estadísticas de LIDOM':league==='mlb'?'MLB Stats API':'ESPN');
  }
  async function load(force=false){
   if(panel.hidden)return;
   const n=++seq,l=league,g=group.value,k=stat.value;
   if(!Object.hasOwn(current(),k))return;
   status.textContent='Cargando líderes…';table.hidden=true;refresh.disabled=true;
   try{
    const raw=await fetchBoard(l,g,k,force);
    if(n!==seq)return;
    const data=l==='lidom'||l==='mlb'?baseball(raw,k,year(l),l):espn(raw,k);
    caption.textContent=current()[k]+' · '+l.toUpperCase()+(data.season?' '+data.season:'')+' · Serie regular';
    tbody.replaceChildren(...data.rows.map(([rank,name,team,value,photo,alt])=>{const tr=node('tr','');tr.append(node('td',rank),playerCell(name,photo,alt),node('td',team),node('td',value));return tr}));
    table.hidden=!data.rows.length;status.textContent=data.rows.length?'':'La fuente no publica líderes para esta categoría.';
   }catch{if(n===seq)status.textContent='No se pudieron cargar los líderes. Pulsa Actualizar para reintentar.'}
   finally{if(n===seq)refresh.disabled=false;}
  }
  function switchLeague(l){if(!l||!['nba','mlb','nhl'].includes(l)||l===league)return;league=l;seq++;table.hidden=true;refresh.disabled=false;title.textContent='Líderes de temporada · '+l.toUpperCase();fill();load()}
  if(panel.dataset.leaders==='score'){
   document.addEventListener('silver-league',e=>switchLeague(e.detail));
   const initial=document.getElementById('scoreTitle')?.textContent?.match(/\b(NBA|MLB|NHL)\b/i)?.[0]?.toLowerCase();
   if(initial)league=initial;
  }
  const jump=target=>{target?.focus({preventScroll:true});target?.scrollIntoView({block:'start',behavior:'instant'});};
  launch.onclick=()=>{
   title.textContent='Líderes de temporada · '+league.toUpperCase();
   panel.hidden=false;launch.setAttribute('aria-expanded','true');
   jump(title);load();
  };
  get('back').onclick=()=>{seq++;panel.hidden=true;launch.setAttribute('aria-expanded','false');jump(launch)};
  if(panel.dataset.leaders==='lidom')document.querySelector('[data-leader-positions]').onclick=()=>jump(document.getElementById('lidom-position-title'));
  group.onchange=()=>{fill();load()};stat.onchange=()=>load();refresh.onclick=()=>load(true);fill();
 }
 for(const panel of document.querySelectorAll('[data-leaders]'))install(panel);
})();
