'use strict';
(()=>{
 const batting={battingAverage:'Promedio de bateo (AVG)',homeRuns:'Jonrones',runsBattedIn:'Carreras impulsadas',hits:'Hits',stolenBases:'Bases robadas',runs:'Carreras anotadas',onBasePercentage:'Porcentaje de embasarse (OBP)',sluggingPercentage:'Slugging (SLG)',onBasePlusSlugging:'OPS'};
 const pitching={earnedRunAverage:'Efectividad (ERA)',strikeouts:'Ponches',wins:'Victorias',saves:'Salvamentos',walksAndHitsPerInningPitched:'WHIP',inningsPitched:'Entradas lanzadas',holds:'Ventajas preservadas (HLD)'};
 const nba={'offensive.avgPoints':'Puntos por juego','general.avgRebounds':'Rebotes por juego','offensive.avgAssists':'Asistencias por juego','offensive.avgThreePointFieldGoalsMade':'Triples por juego','defensive.avgSteals':'Robos por juego','defensive.avgBlocks':'Tapones por juego','offensive.fieldGoalPct':'% de tiros de campo','offensive.threePointFieldGoalPct':'% de triples','offensive.freeThrowPct':'% de tiros libres','general.doubleDouble':'Dobles-dobles','general.tripleDouble':'Triples-dobles','offensive.points':'Puntos totales','general.rebounds':'Rebotes totales','offensive.assists':'Asistencias totales'};
 const nhl={'offensive.points':'Puntos','offensive.goals':'Goles','offensive.assists':'Asistencias','general.plusMinus':'Más/menos (+/–)','offensive.powerPlayGoals':'Goles en superioridad','offensive.gameWinningGoals':'Goles decisivos','offensive.shotsTotal':'Tiros a puerta','general.wins':'Victorias de porteros','defensive.saves':'Atajadas','defensive.shutouts':'Porterías a cero'};
 const groups={hitting:batting,pitching};
 // Categories are presentation groups only; the source fields and rankings remain unchanged.
 const ordered=(all,keys)=>Object.fromEntries(keys.map(key=>[key,all[key]]).filter(([,label])=>label));
 const leagues={
  nba:[
   ['puntos','Anotación y creación',ordered(nba,['offensive.avgPoints','offensive.avgAssists','offensive.avgThreePointFieldGoalsMade'])],
   ['defensa','Rebotes y defensa',ordered(nba,['general.avgRebounds','defensive.avgSteals','defensive.avgBlocks'])],
   ['eficiencia','Eficiencia de tiro',ordered(nba,['offensive.fieldGoalPct','offensive.threePointFieldGoalPct','offensive.freeThrowPct'])],
   ['totales','Totales y actuaciones',ordered(nba,['offensive.points','general.rebounds','offensive.assists','general.doubleDouble','general.tripleDouble'])]
  ],
  nhl:[
   ['ataque','Producción ofensiva',ordered(nhl,['offensive.points','offensive.goals','offensive.assists','offensive.shotsTotal'])],
   ['impacto','Impacto y situaciones especiales',ordered(nhl,['general.plusMinus','offensive.powerPlayGoals','offensive.gameWinningGoals'])],
   ['porteria','Porteros',ordered(nhl,['general.wins','defensive.saves','defensive.shutouts'])]
  ]
 };
 const zone='America/Santo_Domingo',cache=new Map(),busy=new Map();
 const safe=v=>String(v??'').slice(0,90);
 const number=v=>typeof v==='number'?Number.isFinite(v):/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)%?$/.test(String(v??'').trim());
 const node=(tag,s='')=>{const n=document.createElement(tag);n.textContent=s;return n};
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
 const lidomLogo=id=>/^(667|668|669|670|671|672)$/.test(String(id??''))?'equipo-lidom-'+id+'.svg':'';
 function playerCell(name,photo,alternate,teamLogo,teamName){
  const cell=node('td',''),label=node('span',''),identity=node('span',''),portrait=node('span',name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase());
  label.className='leader-player';portrait.className='leader-avatar';portrait.setAttribute('aria-hidden','true');
  if(teamLogo){
   const logo=node('img','');logo.alt='';logo.width=35;logo.height=35;logo.className='leader-team-logo';logo.loading='lazy';logo.decoding='async';
   logo.addEventListener('error',()=>logo.remove(),{once:true});
   portrait.title='Logo de '+teamName;portrait.append(logo);logo.src=teamLogo;
  }
  const request=(url,second)=>{
   if(!url){if(second)request(second,'');return;}
   const image=node('img','');image.alt='';image.width=35;image.height=35;image.className='leader-photo-loading';image.loading='lazy';image.decoding='async';image.referrerPolicy='no-referrer';
   const fail=()=>{image.remove();if(second)request(second,'')};
   image.addEventListener('load',()=>{if(image.naturalWidth>1){image.className='';portrait.title='Foto de '+name;portrait.replaceChildren(image)}else fail()},{once:true});
   image.addEventListener('error',fail,{once:true});portrait.append(image);image.src=url;
  };
  request(photo,alternate);
  const playerName=node('span',name),team=node('span',teamName||'–');
  identity.className='leader-identity';playerName.className='leader-name';team.className='leader-team-name';
  identity.append(playerName,team);label.append(portrait,identity);cell.append(label);return cell;
 }
 function baseball(data,stat,y,l){
  const category=data.leagueLeaders?.find(x=>x.season==String(y)&&x.leaderCategory===stat);
  const players=(category?.leaders||[]).filter(x=>x.person?.fullName&&number(x.value)&&(l!=='lidom'||String(x.league?.id)==='131'));
  return {season:l==='lidom'?y+'–'+String(y+1).slice(-2):String(y),rows:players.slice(0,20).map(x=>[safe(x.rank),safe(x.person.fullName),safe(x.team?.name||'–'),safe(x.value),photoForBall(x.person.id),photoForBall(x.person.id,true),l==='lidom'?lidomLogo(x.team?.id):''])}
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
  return {season:safe(data.requestedSeason?.displayName||data.currentSeason?.displayName||''),rows:rows.slice(0,20).map(([rank,name,team,value,,photo])=>[rank,name,team,value,photo,''])}
 }
 async function fetchBoard(league,group,stat,refresh){
  const y=year(league),baseballLeague=league==='lidom'||league==='mlb';
  const key=baseballLeague?[league,group,y].join(':'):[league,stat].join(':'),prior=cache.get(key);
  if(!refresh&&prior&&Date.now()-prior.t<300000)return prior.data;
  if(busy.has(key))return busy.get(key);
  const url=baseballLeague?new URL('https://statsapi.mlb.com/api/v1/stats/leaders'):new URL('https://site.web.api.espn.com/apis/common/v3/sports/'+(league==='nhl'?'hockey/nhl':'basketball/nba')+'/statistics/byathlete');
  if(baseballLeague)url.search=new URLSearchParams({sportId:league==='lidom'?'17':'1',...(league==='lidom'?{leagueId:'131'}:{}),season:String(y),gameType:'R',statGroup:group,leaderCategories:Object.keys(groups[group]).join(','),limit:'30'});
  else url.search=new URLSearchParams({limit:'20',seasontype:'2',sort:stat+':desc'});
  const task=(async()=>{
   const r=await fetch(url.href,{credentials:'omit',signal:AbortSignal.timeout(11500)});
   if(!r.ok)throw Error('Fuente no disponible');
   const data=await r.json();if(!Array.isArray(baseballLeague?data.leagueLeaders:data.athletes))throw Error('Datos incompletos');
   cache.set(key,{t:Date.now(),data});return data;
  })().finally(()=>busy.delete(key));busy.set(key,task);return task;
 }
 function install(panel){
  const get=k=>panel.querySelector('[data-leader-'+k+']'),jumpSelect=get('stat');
  const refresh=get('refresh'),status=get('status'),source=get('source'),title=get('title');
  const launch=document.querySelector('[data-leader-open="'+panel.dataset.leaders+'"]');
  const list=node('div','');list.className='leader-all';list.setAttribute('data-leader-all','');
  const quick=node('nav');quick.className='leader-group-nav';quick.setAttribute('aria-label','Grupos de estadísticas');
  get('table').closest('.extra-scroll').replaceWith(quick,list);
  jumpSelect.closest('label').firstChild.textContent='Ir a categoría ';
  const track=id=>id&&document.getElementById(id);
  const jump=target=>{target?.focus({preventScroll:true});target?.scrollIntoView({block:'start',behavior:'instant'});};
  let league=panel.dataset.leaders==='lidom'?'lidom':'nba',seq=0,shownLeague='';
  function definitions(l){return l==='lidom'||l==='mlb'?[['hitting','Bateo',batting],['pitching','Pitcheo',pitching]]:leagues[l]}
  function render(force=false){
   if(panel.hidden||(!force&&shownLeague===league&&list.childElementCount))return;
   const run=++seq,l=league;shownLeague=l;
   title.textContent='Líderes de temporada · '+l.toUpperCase();
   if(source){source.removeAttribute('href');source.removeAttribute('target');source.removeAttribute('rel');source.textContent='Estadísticas de la temporada';}
   status.textContent='Cargando categorías…';refresh.disabled=true;
   const todo=[],opts=[new Option('Todas las categorías','')];
   list.replaceChildren();quick.replaceChildren();
   for(const [group,label,categories] of definitions(l)){
    const band=node('section'),head=node('div'),h=node('h3',label),count=node('span',Object.keys(categories).length+' categorías'),grid=node('div');
    band.className='leader-band';head.className='leader-band-head';h.className='leader-band-title';count.className='leader-band-count';grid.className='leader-band-grid';
    h.id=panel.id+'-group-'+group;h.tabIndex=-1;band.setAttribute('aria-labelledby',h.id);
    head.append(h,count);band.append(head,grid);
    const shortcut=node('button',label);shortcut.type='button';shortcut.className='leader-group-link';shortcut.onclick=()=>jump(h);
    quick.append(shortcut);
    const optgroup=document.createElement('optgroup');optgroup.label=label;
    for(const [key,name] of Object.entries(categories)){
     const card=node('section'),heading=node('h4',name),msg=node('p','Cargando…');
     card.className='leader-category';card.dataset.leaderCategory=key;
     heading.id=panel.id+'-'+group+'-'+key;heading.tabIndex=-1;
     card.setAttribute('aria-labelledby',heading.id);msg.className='extra-note leader-card-state';
     card.setAttribute('aria-busy','true');card.append(heading,msg);grid.append(card);
     optgroup.append(new Option(name,heading.id));
     todo.push({group,key,name,card,msg});
    }
    opts.push(optgroup);list.append(band);
   }
   jumpSelect.replaceChildren(...opts);
   function paint(cat,data){
    cat.card.setAttribute('aria-busy','false');
    if(!data.rows.length){cat.msg.textContent='La fuente no publica datos para esta categoría.';return;}
    cat.msg.remove();
    const wrapper=node('div'),table=node('table'),caption=node('caption',(data.season?data.season+' · ':'')+'Serie regular');
    wrapper.className='leader-table-wrap';table.className='leader-category-table';
    caption.className='leader-caption';table.append(caption);
    const head=table.createTHead().insertRow();
    for(const text of ['#','Jugador y equipo','Marca']){const th=node('th',text);th.scope='col';head.append(th);}
    const body=table.createTBody();wrapper.append(table);cat.card.append(wrapper);
    const renderRows=(start,end)=>{
     const rows=data.rows.slice(start,end).map(([rank,name,team,value,photo,alt,logo])=>{
      const tr=node('tr'),place=node('td'),rankBadge=node('span',rank),mark=node('td',value);
      place.className='leader-position';rankBadge.className='leader-rank';mark.className='leader-mark';
      if(String(rank)==='1')tr.classList.add('leader-first');
      place.append(rankBadge);tr.append(place,playerCell(name,photo,alt,logo,team),mark);return tr;
     });
     body.append(...rows);
    };
    const first=l==='lidom'?10:5;
    renderRows(0,first);
    if(data.rows.length>first){
     const maximum=Math.min(20,data.rows.length);
     const more=node('button','Ver Top '+maximum);more.type='button';more.className='leader-more';more.setAttribute('aria-expanded','false');
     let expanded=false;
     more.onclick=()=>{
      expanded=!expanded;
      body.replaceChildren();renderRows(0,expanded?maximum:first);
      more.textContent=expanded?'Ver menos':'Ver Top '+maximum;
      more.setAttribute('aria-expanded',String(expanded));
     };
     cat.card.append(more);
    }
   }
   let i=0,success=0,failed=0,empty=0;
   async function worker(){
    while(run===seq&&i<todo.length){
     const cat=todo[i++];
     try{const raw=await fetchBoard(l,cat.group,cat.key,force);if(run!==seq)return;
      const out=l==='lidom'||l==='mlb'?baseball(raw,cat.key,year(l),l):espn(raw,cat.key);
      if(out.rows.length)success++;else empty++;paint(cat,out);
     }catch{if(run===seq){failed++;cat.card.setAttribute('aria-busy','false');cat.msg.textContent='No disponible en este momento.';}}
    }
   }
   void Promise.all(Array.from({length:Math.min(4,todo.length)},worker)).then(()=>{
    if(run!==seq)return;refresh.disabled=false;
    status.textContent=success
     ?success+' de '+todo.length+' categorías con datos.'+(failed?' '+failed+' no disponibles; puedes reintentar.':'')+(empty?' '+empty+' sin datos publicados.':'')
     :failed?'No se pudieron cargar los líderes. Pulsa Actualizar para reintentar.':'No hay datos publicados para la temporada.';
   });
  }
  function switchLeague(l){if(!['nba','mlb','nhl'].includes(l)||l===league)return;league=l;seq++;shownLeague='';if(!panel.hidden)render();}
  if(panel.dataset.leaders==='score'){
   document.addEventListener('silver-league',e=>switchLeague(e.detail));
   const initial=document.getElementById('scoreTitle')?.textContent?.match(/\b(NBA|MLB|NHL)\b/i)?.[0]?.toLowerCase();
   if(initial)league=initial;
  }
  launch.onclick=()=>{panel.hidden=false;launch.setAttribute('aria-expanded','true');render();jump(title);};
  get('back').onclick=()=>{if(refresh.disabled){seq++;shownLeague='';refresh.disabled=false;}panel.hidden=true;launch.setAttribute('aria-expanded','false');jump(launch);};
  if(panel.dataset.leaders==='lidom')document.querySelector('[data-leader-positions]').onclick=()=>jump(track('lidom-position-title'));
  jumpSelect.onchange=()=>jump(track(jumpSelect.value)||title);
  refresh.onclick=()=>render(true);
 }
 for(const panel of document.querySelectorAll('[data-leaders]'))install(panel);
})();
