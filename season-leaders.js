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
 const lidomLogo=id=>/^(667|668|669|670|671|672)$/.test(String(id??''))?'equipo-lidom-'+id+'.svg':'';
 function playerCell(name,photo,alternate,teamLogo,teamName){
  const cell=node('td',''),label=node('span',''),portrait=node('span',name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase());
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
  label.append(portrait,node('span',name));cell.append(label);return cell;
 }
 function baseball(data,stat,y,l){
  const category=data.leagueLeaders?.find(x=>x.season==String(y)&&x.leaderCategory===stat);
  const players=(category?.leaders||[]).filter(x=>x.person?.fullName&&number(x.value)&&(l!=='lidom'||String(x.league?.id)==='131'));
  return {season:l==='lidom'?y+'–'+String(y+1).slice(-2):String(y),rows:players.slice(0,40).map(x=>[safe(x.rank),safe(x.person.fullName),safe(x.team?.name||'–'),safe(x.value),photoForBall(x.person.id),photoForBall(x.person.id,true),l==='lidom'?lidomLogo(x.team?.id):''])}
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
  if(baseballLeague)url.search=new URLSearchParams({sportId:league==='lidom'?'17':'1',...(league==='lidom'?{leagueId:'131'}:{}),season:String(y),gameType:'R',statGroup:group,leaderCategories:Object.keys(groups[group]).join(','),limit:league==='lidom'?'30':'5'});
  else url.search=new URLSearchParams({limit:'5',seasontype:'2',sort:stat+':desc'});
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
  get('table').closest('.extra-scroll').replaceWith(list);
  jumpSelect.closest('label').firstChild.textContent='Ir a categoría ';
  const track=id=>id&&document.getElementById(id);
  const jump=target=>{target?.focus({preventScroll:true});target?.scrollIntoView({block:'start',behavior:'instant'});};
  let league=panel.dataset.leaders==='lidom'?'lidom':'nba',seq=0,shownLeague='';
  function definitions(l){return l==='lidom'||l==='mlb'?[['hitting','Bateo',batting],['pitching','Pitcheo',pitching]]:[['','',l==='nba'?nba:nhl]]}
  function render(force=false){
   if(panel.hidden||(!force&&shownLeague===league&&list.childElementCount))return;
   const run=++seq,l=league;shownLeague=l;
   title.textContent='Líderes de temporada · '+l.toUpperCase();
   if(l==='lidom'){source.removeAttribute('href');source.textContent='Datos de la liga';}
   else{source.href=links[l];source.textContent='Consultar estadísticas originales';}
   status.textContent='Cargando categorías…';refresh.disabled=true;
   const todo=[],opts=[new Option('Todas las categorías','')];
   list.replaceChildren();
   for(const [group,label,categories] of definitions(l)){
    const band=node('div','');band.className='leader-band';
    if(label){const h=node('h3',label);h.className='leader-band-title';band.append(h);}
    for(const [key,name] of Object.entries(categories)){
     const card=node('section',''),heading=node(label?'h4':'h3',name),msg=node('p','Cargando…');
     card.className='leader-category';card.dataset.leaderCategory=key;
     heading.id=panel.id+'-'+group+'-'+key;heading.tabIndex=-1;
     card.setAttribute('aria-labelledby',heading.id);msg.className='extra-note';
     card.append(heading,msg);band.append(card);
     opts.push(new Option(label?label+' · '+name:name,heading.id));
     todo.push({group,key,name,card,msg});
    }
    list.append(band);
   }
   jumpSelect.replaceChildren(...opts);
   function paint(cat,data){
    if(!data.rows.length){cat.msg.textContent='La fuente no publica datos para esta categoría.';return;}
    cat.msg.remove();
    const wrapper=node('div',''),table=node('table',''),caption=node('caption',l.toUpperCase()+(data.season?' '+data.season:'')+' · Serie regular');
    wrapper.className='leader-table-wrap';table.className='leader-category-table';
    caption.className='leader-caption';table.append(caption);
    const head=table.createTHead().insertRow();
    for(const text of ['#','Jugador','Equipo','Marca']){const th=node('th',text);th.scope='col';head.append(th);}
    const body=table.createTBody();wrapper.append(table);cat.card.append(wrapper);
    const renderRows=(start,end)=>{
     const rows=data.rows.slice(start,end).map(([rank,name,team,value,photo,alt,logo])=>{
      const tr=node('tr','');tr.append(node('td',rank),playerCell(name,photo,alt,logo,team),node('td',team),node('td',value));return tr;
     });
     body.append(...rows);
    };
    const first=l==='lidom'?10:5;
    renderRows(0,first);
    if(data.rows.length>first){
     let count=first;
     const more=node('button','Ver más ('+(data.rows.length-count)+')');more.type='button';more.className='leader-more';
     more.onclick=()=>{const next=Math.min(count+10,data.rows.length);renderRows(count,next);count=next;if(count>=data.rows.length){more.remove();}else more.textContent='Ver más ('+(data.rows.length-count)+')';};
     cat.card.append(more);
    }
   }
   let i=0,success=0,failed=0;
   async function worker(){
    while(run===seq&&i<todo.length){
     const cat=todo[i++];
     try{const raw=await fetchBoard(l,cat.group,cat.key,force);if(run!==seq)return;
      const out=l==='lidom'||l==='mlb'?baseball(raw,cat.key,year(l),l):espn(raw,cat.key);
      if(out.rows.length)success++;paint(cat,out);
     }catch{if(run===seq){failed++;cat.msg.textContent='No disponible en este momento.';}}
    }
   }
   void Promise.all(Array.from({length:Math.min(4,todo.length)},worker)).then(()=>{
    if(run!==seq)return;refresh.disabled=false;
    status.textContent=failed?(success?'Algunas categorías no cargaron. Pulsa Actualizar para reintentar.':'No se pudieron cargar los líderes. Pulsa Actualizar para reintentar.'):'Desliza hacia abajo para ver todas las categorías.';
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
