(()=>{
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=String(text).replace(/\bESPN\b/gi,'').trim();if(cls)e.className=cls;return e};
const sport={nba:'basketball/nba',mlb:'baseball/mlb',nhl:'hockey/nhl'};
const sheet=el('dialog',null,'gameSheet');sheet.setAttribute('aria-label','Ficha técnica del partido');document.body.append(sheet);
sheet.innerHTML='<div class="gameInner"><div class="gameTop"><button id="backGame">Volver</button><strong>SILVER <b>SPORT</b></strong><button id="reloadGame">Actualizar</button></div><div id="gameHead"></div><nav id="gameTabs"></nav><section id="gameContent"></section></div>';
const $=id=>document.getElementById(id),head=$('gameHead'),tabs=$('gameTabs'),body=$('gameContent');
let token=0,timer,active=0,load,game,prior,cancelLoad,selectedNBAClub="";
const canPoll=()=>document.visibilityState==='visible'&&navigator.onLine!==false;
function close(){if(history.state?.ssGame)history.back();else sheet.close()}
$('backGame').onclick=close;sheet.oncancel=e=>{e.preventDefault();close()};sheet.onclose=()=>{document.dispatchEvent(new Event('silver-media-ready'));token++;clearTimeout(timer);cancelLoad?.();load=null;document.body.classList.remove('showGame')};
window.addEventListener('popstate',()=>{if(sheet.open&&!history.state?.ssGame)sheet.close()});
function show(){if(!sheet.open){history.pushState({...history.state,ssGame:true},'',location.href);sheet.showModal();document.body.classList.add('showGame')}sheet.scrollTop=0;active=0;selectedNBAClub="";clearTimeout(timer);token++;cancelLoad?.();load=null;prior=null}
const translate=t=>({Points:'Puntos',Rebounds:'Rebotes',Assists:'Asistencias',Blocks:'Tapones',Steals:'Robos',Turnovers:'Pérdidas',Hits:'Hits',Goals:'Goles',Runs:'Carreras',Strikeouts:'Ponches',Saves:'Salvadas'})[t]||t;const value=x=>x?.displayValue??x?.value??x??'–',name=x=>x?.team?.shortDisplayName||x?.team?.displayName||x?.team?.abbreviation||'Equipo';
function nbaHeadshot(id,label){
 const face=el('span',String(label||'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(word=>Array.from(word)[0]).join('').toUpperCase(),'ficha-nba-face');
 face.setAttribute('aria-hidden','true');
 if(!/^\d{1,12}$/.test(String(id??'')))return face;
 const photo=el('img');photo.alt='';photo.width=32;photo.height=32;photo.loading='eager';photo.decoding='async';photo.referrerPolicy='no-referrer';photo.hidden=true;
 photo.addEventListener('load',()=>{photo.hidden=false;},{once:true});
 photo.addEventListener('error',()=>photo.remove(),{once:true});
 photo.src='https://a.espncdn.com/i/headshots/nba/players/full/'+id+'.png';
 face.append(photo);return face;
}
function nbaNamedRow(node,id,name){
 node.classList.add('ficha-nba-player');
 node.replaceChildren(nbaHeadshot(id,name),el('span',name,'ficha-nba-name'));
}
const nbaPositions={PG:'Base',SG:'Escolta',SF:'Alero',PF:'Ala-pívot',C:'Pívot',G:'Base / escolta',F:'Alero / ala-pívot','G-F':'Exterior / alero','F-G':'Alero / exterior','F-C':'Ala-pívot / pívot','C-F':'Pívot / ala-pívot'};
function nbaPosition(a){
 const pos=a?.athlete?.position;
 const code=String(pos?.abbreviation||'').trim().toUpperCase();
 return code&&/^[A-Z-]{1,5}$/.test(code)?code:'–';
}
const nbaStartingOrder=['PG','SG','SF','PF','C'];
const nbaDepthCache=new Map();
async function nbaDepthChart(teamId){
 const id=String(teamId||'');if(!/^\d+$/.test(id))return null;
 const existing=nbaDepthCache.get(id);
 if(existing&&existing.expires>Date.now())return existing.promise;
 const entry={expires:Date.now()+15*60*1000};
 entry.promise=(async()=>{
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),3500);
  try{
   const response=await fetch('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/'+id+'/depthcharts?region=us&lang=en&contentorigin=espn',{signal:controller.signal});
   if(!response.ok)throw Error('Depth chart unavailable');
   const data=await response.json();
   if(String(data.team?.id||'')!==id)throw Error('Depth chart team mismatch');
   const chart=data.depthchart?.find(x=>x.positions)?.positions;
   if(!chart)throw Error('Depth chart unavailable');
   const byPlayer=new Map();
   for(const position of nbaStartingOrder){
    const athletes=chart[position.toLowerCase()]?.athletes;
    if(!Array.isArray(athletes))continue;
    athletes.forEach((a,index)=>{const playerId=String(a?.id||'');if(!playerId)return;if(!byPlayer.has(playerId))byPlayer.set(playerId,new Map());byPlayer.get(playerId).set(position,index);});
   }
   if(!byPlayer.size)throw Error('Empty depth chart');
   return byPlayer;
  }catch{entry.expires=Date.now()+2*60*1000;return null;}
  finally{clearTimeout(timeout);}
 })();
 nbaDepthCache.set(id,entry);
 return entry.promise;
}
function nbaDepthEligible(data){
 const competition=data.header?.competitions?.[0],st=competition?.status?.type;
 if(!competition||!st)return false;
 if(st.state==='in')return true;
 const date=new Date(competition.date);
 if(!Number.isFinite(date.getTime()))return false;
 const rd=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santo_Domingo',year:'numeric',month:'2-digit',day:'2-digit'});
 return rd.format(date)===rd.format(new Date());
}
function nbaStartingPositions(starters,depth){
 // Keep exact game-source positions. When only broad G/F positions are supplied,
 // use the club's current published depth chart to suggest a complete five-slot
 // lineup; never force a position not listed for the player.
 const direct=new Map(starters.map(a=>[personKey(a),nbaPosition(a)]));
 if(!depth||starters.length!==5)return direct;
 const possible=starters.map(a=>{
  const id=personKey(a),pos=direct.get(id);
  if(nbaStartingOrder.includes(pos))return [[pos,0]];
  return [...(depth.get(id)||[])].filter(([code])=>nbaStartingOrder.includes(code));
 });
 if(possible.some(options=>!options.length))return direct;
 let best=Infinity,solutions=[];
 function assign(index,used,slots,cost){
  if(cost>best)return;
  if(index===starters.length){
   if(cost<best){best=cost;solutions=[];}
   solutions.push([...slots]);return;
  }
  for(const [code,rank] of possible[index]){
   if(used.has(code))continue;
   used.add(code);slots.push(code);assign(index+1,used,slots,cost+rank);slots.pop();used.delete(code);
  }
 }
 assign(0,new Set(),[],0);
 if(!solutions.length)return direct;
 starters.forEach((a,i)=>{
  const id=personKey(a),current=direct.get(id),slot=solutions[0][i];
  if(!nbaStartingOrder.includes(current)&&solutions.every(solution=>solution[i]===slot))direct.set(id,slot+'*');
 });
 return direct;
}
function nbaPositionOrder(code){
 const normalized=String(code||'').replace(/\*$/,'');
 const exact=nbaStartingOrder.indexOf(normalized);
 return exact>=0?exact:normalized==='G'?0.5:normalized==='F'?2.5:normalized==='GF'||normalized==='G-F'||normalized==='F-G'?1.5:normalized==='FC'||normalized==='F-C'||normalized==='C-F'?3.5:6;
}
function nbaShotPercent(raw){
 // The NBA feed reports made-attempted. No attempts do not equal 0%.
 const m=String(raw??'').trim().match(/^(\d+)\s*[-–/]\s*(\d+)$/);
 if(!m)return '–';
 const made=Number(m[1]),attempts=Number(m[2]);
 return attempts>0&&made<=attempts?(100*made/attempts).toFixed(1)+'%':'–';
}
function nbaPlayerColumns(group){
 const raw=group?.labels?.length?group.labels:group?.names?.length?group.names:group?.keys||[];
 const labels=raw.map(String),keys=group?.keys||[];
 const norm=v=>String(v??'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const find=(...aliases)=>labels.findIndex((label,i)=>[norm(label),norm(keys[i])].some(v=>aliases.includes(v)));
 const pts=find('pts','points'),reb=find('reb','rebounds','totalrebounds'),ast=find('ast','assists');
 const fg=find('fg','fieldgoalsmadefieldgoalsattempted'),three=find('3pt','3p','threepointfieldgoalsmadethreepointfieldgoalsattempted');
 const order=[['PTS',pts],['REB',reb],['AST',ast]];
 const used=new Set([pts,reb,ast,fg,three].filter(i=>i>=0));
 const min=find('min','minutes');
 if(min>=0)used.add(min);
 // Makes/attempts appear immediately after the primary stats; rates follow minutes.
 const rest=labels.map((label,i)=>[label,i]).filter(([,i])=>!used.has(i));
 const get=(stats,i)=>i>=0&&stats?.[i]!=null&&String(stats[i]).trim()!==''?stats[i]:'–';
 return {labels:['Jugador','Pos.','PTS','REB','AST','TC','3P','MIN','TC%','3P%',...rest.map(([label])=>label),'Participación'],
  values:(stats,pos='–')=>[pos,...order.map(([,i])=>get(stats,i)),get(stats,fg),get(stats,three),get(stats,min),nbaShotPercent(get(stats,fg)),nbaShotPercent(get(stats,three)),...rest.map(([,i])=>get(stats,i))]};
}
function table(labels,rows,onCourt,players,photoRows){
 if(!rows.length)return;
 const nbaStats=labels[1]==='Pos.'&&labels[2]==='PTS';
 const wrap=el('div',null,'statsWrap'+(active===1?' statsWrap-players':'')+(nbaStats?' ficha-nba-stats':'')),t=el('table');
 for(const [i,r] of [labels,...rows].entries()){const tr=el('tr');r.forEach((v,j)=>{const cell=el(i&&j?'td':'th',v??'–');if(nbaStats){if(j===1&&i){const code=String(v).replace(/\*$/,'');if(nbaPositions[code]){cell.title=nbaPositions[code]+(String(v).endsWith('*')?' · posición orientativa según rotación publicada':'');cell.setAttribute('aria-label',cell.title);}}if(!i){const descriptions={'Pos.':'Posición del jugador','PTS':'Puntos','REB':'Rebotes','AST':'Asistencias','TC%':'Porcentaje de tiros de campo','3P%':'Porcentaje de triples','TC':'Tiros de campo anotados / intentados','3P':'Triples anotados / intentados'};if(descriptions[v])cell.title=descriptions[v];}if(j>=2&&j<=4)cell.classList.add('ficha-primary-stat');}if(i&&j===0&&players?.get(r)){
 const p=players.get(r), button=el('button',v,'ficha-player-link');
 button.type='button';button.dataset.fichaPlayer=p.id;button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-label','Abrir perfil de '+v);
 button.onclick=()=>{if(!window.SilverAthleteProfile?.open('nba',{...p,source:'espn',game:()=>SilverPlayerHistory.open(p,sheet)}))SilverPlayerHistory.open(p,sheet);};if(photoRows?.column===0)nbaNamedRow(button,p.id,v);cell.replaceChildren(button);
 }else if(i&&photoRows?.column===j&&v){const badge=el('span');const a=photoRows.athletes?.get(r);
 if(photoRows.league&&a){badge.classList.add('ficha-nba-player');badge.append(leaderFace(photoRows.league,a,v),window.SilverAthleteProfile?.button(photoRows.league,{...a,name:a.displayName,source:'espn'},v)||el('span',v,'ficha-nba-name'));cell.replaceChildren(badge);
  const favorite=photoRows.favorite?.(a);if(favorite){favorite.classList.add('ficha-follow-highlight');cell.append(favorite);}
 }else{nbaNamedRow(badge,photoRows.ids?.get(r),v);cell.replaceChildren(badge);}
 }if(i&&j===0&&onCourt?.has(r)){const dot=el('span','En cancha','ticket-on-court');dot.title='En cancha según el último corte';const status=el('div',null,'ficha-court-status');status.append(dot);cell.append(status)}tr.append(cell)});t.append(tr)}
 wrap.append(t);body.append(wrap)
}
function teamRecord(l,t,seed){
 const id=t.team?.id??t.id;
 const original=seed.competitions?.[0]?.competitors?.find(x=>id!=null&&String(x.team?.id??x.id)===String(id));
 for(const source of [t,original,t.team,original?.team]){
  const list=[source?.record,source?.records].flat().filter(Boolean);
  const overall=r=>/^(total|overall|regular season|general)$/i.test(r.type||r.name||'')||['total','overall'].includes(r.name);
  for(const r of list.filter(overall).concat(list.filter(x=>!x.name&&!x.type))){
   const text=typeof r==='string'?r:r.summary??r.displayValue??'';
   const match=String(text).trim().match(/^(\d+)\s*[-–]\s*(\d+)(?:\s*[-–]\s*(\d+))?$/);
   if(match)return match[1]+' G · '+match[2]+' P'+(l==='nhl'&&match[3]?' · '+match[3]+' PE':'');
  }
 }
 return 'Récord pendiente';
}
const absenceWords={"COACH'S DECISION":'Decisión del entrenador',REST:'Descanso',ILLNESS:'Enfermedad',INJURY:'Lesión',SUSPENSION:'Suspensión',ANKLE:'Tobillo',KNEE:'Rodilla',HAMSTRING:'Isquiotibiales',ACHILLES:'Tendón de Aquiles',BACK:'Espalda',HIP:'Cadera',CALF:'Pantorrilla',FOOT:'Pie',SHOULDER:'Hombro',WRIST:'Muñeca',HAND:'Mano',CONCUSSION:'Conmoción cerebral',PERSONAL:'Motivos personales'};
const reasonOf=raw=>absenceWords[String(raw||'').trim().toUpperCase()]||String(raw||'').trim()||'Motivo no indicado';
const personKey=x=>String(x.athlete?.id||x.athlete?.displayName||'');
const personName=x=>x.athlete?.displayName||'Jugador';
const teamKey=x=>String(x.team?.id||x.team?.abbreviation||'');
function nbaCourtReady(st,box){
 const clock=String(st?.displayClock||'');
 if(st?.type?.state!=='in'||st.type.name!=='STATUS_IN_PROGRESS'||!clock||/^0+:0+(?:[.,]0+)?$|^0+[.,]0+$/.test(clock))return false;
 const teams=box?.players;
 return teams?.length===2&&teams.every(t=>{
  const roster=t.statistics?.find(g=>g.athletes?.length)?.athletes;
  return !!roster&&roster.every(a=>typeof a.active==='boolean')&&roster.filter(a=>a.active===true&&!a.didNotPlay).length===5;
 });
}

function nbaAvailability(d,g,final){
 const out=new Map(), flags=new Map();
 for(const x of g?.injuries||[]){
  const key=personKey(x);if(!key)continue;
  if(String(x.status||'').trim().toLowerCase()!=='out')continue;
  flags.set(key,x);
  out.set(key,[personName(x),final?'No jugó · reportado fuera':'Fuera confirmado',reasonOf(x.details?.type)]);
 }
 const played=x=>x.didNotPlay===false&&(x.stats||[]).some(v=>v!==''&&v!=null);
 for(const x of d||[]){
  const key=personKey(x);if(!key)continue;
  if(played(x)){out.delete(key);continue;}
  if(!final||!(x.didNotPlay===true||String(x.stats?.[0]||'').toUpperCase()==='DNP'))continue;
  const report=flags.get(key);
  out.set(key,[personName(x),'No jugó',reasonOf(report?.details?.type||x.reason)]);
 }
 return out;
}
function teamMark(league,t,seed){
 const id=teamKey(t),club=t.team||{};
 const original=seed.competitions?.[0]?.competitors?.find(x=>id&&teamKey(x)===id)?.team||{};
 const code=String(club.abbreviation||original.abbreviation||'').toLowerCase();
 const fallback=/^[a-z0-9]{2,5}$/.test(code)&&sport[league]?'https://a.espncdn.com/i/teamlogos/'+league+'/500/'+code+'.png':'';
 const logos=[club.logo,club.logos?.[0]?.href,original.logo,original.logos?.[0]?.href];
 const given=logos.find(url=>typeof url==='string'&&url.startsWith('https://'));
 if(!given&&!fallback)return;
 const img=el('img',null,'ficha-team-logo');img.width=56;img.height=56;img.alt='';img.decoding='async';img.referrerPolicy='no-referrer';
 img.onerror=()=>{if(given&&fallback&&img.src!==fallback){img.src=fallback;}else img.remove();};
 img.src=given||fallback;
 return img;
}
// Game leaders: align the same statistical categories for visitor and home.
const leaderCatalog={
 nba:[['points','Puntos','pts','point'],['rebounds','Rebotes','reb','totalrebounds'],['assists','Asistencias','ast'],['threepointfieldgoalsmade','Triples anotados','3pm','3pt','threepointers','threepointfieldgoals'],['steals','Robos','stl'],['blocks','Tapones','blk'],['turnovers','Pérdidas','to']],
 nhl:[['goals','Goles','g'],['assists','Asistencias','a'],['points','Puntos','pts'],['shots','Tiros a portería','sog','shotsongoal','shotsonnet'],['saves','Paradas','sv'],['savepercentage','% de paradas','sv%'],['hits','Golpes','hit'],['blockedshots','Tiros bloqueados','blk','blocks']],
 mlb:[['hits','Hits','h'],['homeruns','Jonrones','hr'],['runsbattedin','Carreras impulsadas','rbi','runsbattedin'],['runs','Carreras','r'],['strikeouts','Ponches','so','k'],['pitcherstrikeouts','Ponches del lanzador','pitchingstrikeouts'],['inningspitched','Entradas lanzadas','ip'],['saves','Salvadas','sv'],['stolenbases','Bases robadas','sb']]
};
const leaderKey=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9%]/g,'');
function leaderCategory(league,item){
 const raw=[item.name,item.displayName,item.shortDisplayName].map(leaderKey).filter(Boolean);
 const choices=leaderCatalog[league]||[];
 const rank=choices.findIndex(entry=>[entry[0],entry[1],...entry.slice(2)].map(leaderKey).some(key=>raw.includes(key)));
 return rank>=0?{key:choices[rank][0],label:choices[rank][1],rank}:{key:raw[0]||'',label:translate(item.displayName||item.shortDisplayName||item.name||''),rank:choices.length};
}
function leaderValue(leader){
 const v=leader?.displayValue??leader?.mainStat?.value??leader?.value;
 return v==null||String(v).trim()===''?'':String(v).trim();
}
function leaderEntries(item){
 const list=(Array.isArray(item.leaders)?item.leaders:[]).filter(x=>leaderValue(x)!==''&&(x.athlete?.displayName||x.athlete?.fullName));
 if(!list.length)return [];
 const first=list[0],numeric=typeof first.value==='number'&&Number.isFinite(first.value);
 // Include providers' explicitly supplied ties, but never the lower-ranked records.
 const tied=list.filter((x,i)=>i===0||(numeric?x.value===first.value:leaderValue(x)===leaderValue(first)));
 const seen=new Set();return tied.filter(x=>{const key=String(x.athlete?.id||x.athlete?.displayName||x.athlete?.fullName);if(seen.has(key))return false;seen.add(key);return true});
}
function leaderFace(league,athlete,label){
 const src=athlete?.headshot?.href;
 const face=league==='nba'&&!src?nbaHeadshot(athlete?.id,label):el('span',label.trim().split(/\s+/).filter(Boolean).slice(0,2).map(word=>Array.from(word)[0]).join('').toUpperCase(),'ficha-leader-portrait');
 face.classList.add('ficha-leader-portrait');face.setAttribute('aria-hidden','true');
 if(typeof src==='string'&&/^https:\/\//i.test(src)){
  const photo=el('img');photo.alt='';photo.width=44;photo.height=44;photo.loading='eager';photo.decoding='async';photo.referrerPolicy='no-referrer';photo.hidden=true;
  photo.addEventListener('load',()=>{photo.hidden=false;},{once:true});photo.addEventListener('error',()=>photo.remove(),{once:true});photo.src=src;face.append(photo);
 }
 return face;
}
function gameLeaders(league,data,teams,seed,pre){
 const groups=(Array.isArray(data)?data:[]).filter(g=>Array.isArray(g.leaders)&&g.leaders.some(x=>leaderEntries(x).length));
 if(!groups.length)return null;
 const sameTeam=(a,b)=>{const ai=a?.team?.id,bi=b?.team?.id,ac=a?.team?.abbreviation,bc=b?.team?.abbreviation;return (ai!=null&&bi!=null&&String(ai)===String(bi))||(ac&&bc&&String(ac).toUpperCase()===String(bc).toUpperCase());};
 // Header team order is authoritative; fall back only to actual leader groups if absent.
 const clubs=teams.length===2?teams.map(t=>({team:t,group:groups.find(g=>sameTeam(t,g))})):groups.map(g=>({team:g,group:g}));
 const categories=new Map();
 clubs.forEach((club,index)=>{for(const item of club.group?.leaders||[]){const entries=leaderEntries(item);const spec=leaderCategory(league,item);if(!spec.key||!spec.label||!entries.length)continue;
  if(!categories.has(spec.key))categories.set(spec.key,{...spec,byClub:new Map()});
  const category=categories.get(spec.key);if(!category.byClub.has(index))category.byClub.set(index,entries);
 }});
 if(!categories.size)return null;
 const section=el('section',null,'ficha-game-leaders'+(clubs.length===1?' ficha-game-leaders-single':''));
 section.setAttribute('aria-label',pre?'Líderes antes del partido':'Líderes del partido');
 section.append(el('h3',pre?'Líderes previos al partido':'Líderes del partido','ficha-leader-title'));
 if(pre)section.append(el('p','Datos disponibles antes del inicio.','ficha-leader-note'));
 const header=el('div',null,'ficha-leader-pair ficha-leader-header');
 clubs.forEach(({team,group})=>{const cell=el('div',null,'ficha-leader-team');const logo=teamMark(league,team,seed)||group&&teamMark(league,group,seed);if(logo)cell.append(logo);const names=el('div',null,'ficha-leader-team-name');names.append(el('strong',name(team)),el('small',team.homeAway==='away'?'Visitante':team.homeAway==='home'?'Local':team.team?.abbreviation||'Equipo'));cell.append(names);header.append(cell)});section.append(header);
 for(const category of [...categories.values()].sort((a,b)=>a.rank-b.rank||a.label.localeCompare(b.label,'es'))){
  const block=el('section',null,'ficha-leader-category');block.setAttribute('aria-label',category.label);block.append(el('h4',category.label,'ficha-leader-label'));
  const pair=el('div',null,'ficha-leader-pair');
  clubs.forEach((club,i)=>{const cell=el('div',null,'ficha-leader-cell');cell.setAttribute('aria-label',name(club.team));const entries=category.byClub.get(i)||[];
   if(!entries.length)cell.append(el('span','Sin registro disponible','ficha-leader-missing'));
   for(const entry of entries){const athlete=entry.athlete,label=athlete.displayName||athlete.fullName,player=el('div',null,'ficha-leader-player');const playerName=window.SilverAthleteProfile?.button(league,{...athlete,name:label,club:teamKey(club.team),clubName:name(club.team),source:'espn'},label)||el('span',label);playerName.classList.add('ficha-leader-name');player.append(leaderFace(league,athlete,label),playerName,el('strong',leaderValue(entry),'ficha-leader-value'));cell.append(player)}
   pair.append(cell)});block.append(pair);section.append(block);
 }
 return section;
}
const leaderStyle=el('style');leaderStyle.textContent=`
#gameContent .ficha-team-switch{position:sticky;top:3.6rem;z-index:3;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem;padding:.55rem 0;background:var(--bg,#0c1624)}
#gameContent .ficha-team-switch button{display:flex;align-items:center;justify-content:center;gap:.35rem;min-width:0;min-height:44px;padding:.45rem .35rem;border:1px solid var(--edge,#30445a);border-radius:9px;background:#111e31;color:var(--text,#eef6ff);font-size:.88rem;font-weight:700;line-height:1.15}
#gameContent .ficha-team-switch button img{width:28px;height:28px;object-fit:contain;flex:none}
#gameContent .ficha-team-switch button[aria-pressed="true"]{border-color:var(--cyan,#64e6e8);background:#1c3c4d;color:var(--cyan,#64e6e8)}
#gameContent .ficha-team-switch button:focus-visible{outline:2px solid var(--cyan,#64e6e8);outline-offset:2px}
#gameContent .ficha-nba-stats tr>:first-child{position:sticky;left:0;z-index:1;min-width:9rem;width:9rem;max-width:10rem;background:#111e31}
#gameContent .ficha-nba-stats tr:first-child>:first-child{z-index:2}
#gameContent .ficha-nba-stats th,#gameContent .ficha-nba-stats td{white-space:nowrap;padding:.45rem .48rem;text-align:center;font-variant-numeric:tabular-nums}
#gameContent .ficha-nba-stats tr>:first-child{text-align:left;white-space:normal}
#gameContent .ficha-nba-stats .ficha-nba-name{overflow-wrap:normal}
#gameContent .ficha-nba-stats td.ficha-primary-stat{font-weight:750;color:var(--text,#f2f7ff)}
#gameContent .ficha-nba-stats tr>:nth-child(5){border-right:1px solid var(--edge,#27394b)}
@media(max-width:600px){
 #gameContent .ficha-nba-stats tr>:first-child{min-width:7rem;width:7rem;max-width:8rem}
 #gameContent .ficha-nba-stats th,#gameContent .ficha-nba-stats td{font-size:.78rem;padding:.38rem .36rem}
 #gameContent .ficha-nba-stats .ficha-nba-player{gap:.3rem}
}
#gameContent .ficha-game-leaders{margin:1.25rem 0;padding:.85rem;border:1px solid var(--edge,#27394b);border-radius:16px;background:var(--card,#101a25);color:var(--text,#f2f7ff)}
#gameContent .ficha-leader-title{margin:0 0 .8rem;font-size:1.13rem;letter-spacing:-.015em}
#gameContent .ficha-leader-note{margin:-.45rem 0 .7rem;font-size:.8rem;color:var(--muted,#a9bfd1)}
#gameContent .ficha-leader-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem}
#gameContent .ficha-game-leaders-single .ficha-leader-pair{grid-template-columns:minmax(0,1fr)}
#gameContent .ficha-leader-header{padding:.6rem .1rem .8rem;border-bottom:1px solid var(--edge,#27394b)}
#gameContent .ficha-leader-team{display:flex;align-items:center;justify-content:center;gap:.45rem;min-width:0;text-align:left}
#gameContent .ficha-leader-team .ficha-team-logo{width:38px;height:38px;object-fit:contain;flex:none}
#gameContent .ficha-leader-team-name{min-width:0;display:grid;gap:0;line-height:1.2}
#gameContent .ficha-leader-team-name strong{font-size:.9rem;overflow-wrap:anywhere}
#gameContent .ficha-leader-team-name small{color:var(--muted,#a9bfd1);font-size:.72rem}
#gameContent .ficha-leader-category+.ficha-leader-category{margin-top:.6rem}
#gameContent .ficha-leader-label{margin:.75rem 0 .38rem;text-align:center;font-size:.8rem;line-height:1.2;font-weight:800;letter-spacing:.045em;color:var(--muted,#a9bfd1);text-transform:uppercase}
#gameContent .ficha-leader-cell{min-width:0;padding:.65rem;border:1px solid var(--edge,#27394b);border-radius:12px;background:var(--dark,#09131c);display:grid;align-content:center;gap:.4rem}
#gameContent .ficha-leader-player{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;gap:.5rem;min-width:0;line-height:1.16}
#gameContent .ficha-leader-portrait{position:relative;display:grid;place-items:center;overflow:hidden;background:#20344a;color:#cddce9;width:44px;height:44px;border-radius:50%;font-size:.75rem;font-weight:800;flex:none}
#gameContent .ficha-leader-portrait img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#20344a}
#gameContent .ficha-leader-portrait img[hidden]{display:none}
#gameContent .ficha-leader-name{grid-column:2;grid-row:1;min-width:0;font-size:.86rem;font-weight:700;overflow-wrap:break-word;word-break:normal;white-space:normal;line-height:1.25}#gameContent .ficha-leader-name.sap-name-link{font-size:.86rem!important;overflow-wrap:break-word!important;word-break:normal!important;text-decoration:none!important}
#gameContent .ficha-leader-value{font-size:clamp(1.05rem,2.3vw,1.5rem);font-variant-numeric:tabular-nums;font-weight:850;color:var(--cyan,#66f1ee);overflow-wrap:anywhere;text-align:end}
#gameContent .ficha-leader-missing{font-size:.76rem;color:var(--muted,#a9bfd1);text-align:center;padding:.45rem 0}
@media(max-width:560px){#gameContent .ficha-game-leaders{padding:.55rem}#gameContent .ficha-leader-team .ficha-team-logo{width:30px;height:30px}#gameContent .ficha-leader-team-name strong{font-size:.76rem}#gameContent .ficha-leader-cell{padding:.48rem}#gameContent .ficha-leader-player{grid-template-columns:38px minmax(0,1fr);gap:.35rem;text-align:center}#gameContent .ficha-leader-portrait{width:38px;height:38px}#gameContent .ficha-leader-value{text-align:center;grid-row:1;grid-column:2}#gameContent .ficha-leader-name{grid-row:2;grid-column:1/-1;width:100%;font-size:.81rem;min-height:1.4em;display:grid;align-content:center;justify-items:center;text-align:center}#gameContent .ficha-leader-name.sap-name-link{font-size:.81rem!important;text-align:center!important}}
`;document.head.append(leaderStyle);
// A reproducible per-team highlight: sum of the five visible box-score
// categories. The source values are never filled in with invented zeroes.
function nbaHighlights(data){
 const groups=data?.boxscore?.players||[];
 const results=[];
 for(const team of groups){
  const group=team.statistics?.find(g=>g.athletes?.length);
  if(!group)continue;
  const labels=group.labels||group.names||group.keys||[];
  const aliases=[['PTS','points'],['REB','rebounds','totalRebounds'],['AST','assists'],['STL','steals'],['BLK','blocks']];
  const col=aliases.map(a=>labels.findIndex((v,i)=>a.some(k=>String(v).toLowerCase()===k.toLowerCase()||String(group.keys?.[i]).toLowerCase()===k.toLowerCase())));
  if(col.slice(0,3).some(i=>i<0))continue;
  const options=group.athletes.filter(a=>!a.didNotPlay&&a.athlete?.displayName).map(a=>{
   const values=col.map(i=>{const raw=a.stats?.[i];return raw!=null&&/^\d+$/.test(String(raw).trim())?Number(raw):null;});
   return {athlete:a.athlete,values,tripleDouble:values.filter(v=>v!==null&&v>=10).length>=3,impact:values.reduce((total,v)=>total+(v??0),0)};
  }).filter(a=>a.values.slice(0,3).every(v=>v!==null)&&a.values.some(v=>v>0));
  options.sort((a,b)=>Number(b.tripleDouble)-Number(a.tripleDouble)||b.impact-a.impact||b.values[0]-a.values[0]);
  if(options.length)results.push({team:team.team,...options[0]});
 }
 return results;
}
window.SilverNBAHighlights=nbaHighlights;
const numericGameStat=(v)=>v!=null&&/^\d+$/.test(String(v).trim())?Number(v):null;
const gameStatColumn=(g,...aliases)=>{
 const norm=x=>String(x??'').toLowerCase();
 return (g.labels||g.names||g.keys||[]).findIndex((x,i)=>aliases.some(a=>[norm(x),norm(g.keys?.[i])].includes(norm(a))));
};
function nhlHighlights(data){
 const results=[];
 for(const team of data?.boxscore?.players||[]){
  const seen=new Set(),options=[];
  for(const g of team.statistics||[]){
   const G=gameStatColumn(g,'G','goals'),A=gameStatColumn(g,'A','assists'),S=gameStatColumn(g,'S','shotsTotal'),B=gameStatColumn(g,'BS','blockedShots');
   if(G<0||A<0)continue;
   for(const a of g.athletes||[]){
    const id=String(a.athlete?.id||'');if(!id||seen.has(id)||a.didNotPlay||a.athlete?.scratched||!a.athlete?.displayName)continue;
    const goals=numericGameStat(a.stats?.[G]),assists=numericGameStat(a.stats?.[A]),shots=numericGameStat(a.stats?.[S]),blocks=numericGameStat(a.stats?.[B]);
    if(goals===null||assists===null)continue;seen.add(id);
    if(!(goals||assists||shots||blocks))continue;
    options.push({athlete:a.athlete,labels:['G','A','PTS','TIR','BLOQ'],values:[goals,assists,goals+assists,shots,blocks]});
   }
  }
  options.sort((a,b)=>b.values[2]-a.values[2]||b.values[0]-a.values[0]||(b.values[3]??0)-(a.values[3]??0)||(b.values[4]??0)-(a.values[4]??0));
  if(options.length)results.push({team:team.team,...options[0]});
 }
 return results;
}
function mlbHighlights(data){
 const results=[];
 for(const team of data?.boxscore?.players||[]){
  const options=[];
  for(const g of team.statistics||[]){
   const h=gameStatColumn(g,'H','hits'),hr=gameStatColumn(g,'HR','homeRuns'),rbi=gameStatColumn(g,'RBI','RBIs'),r=gameStatColumn(g,'R','runs');
   if(h<0||hr<0||rbi<0||gameStatColumn(g,'AB','atBats')<0)continue;
   for(const a of g.athletes||[]){
    if(!a.athlete?.displayName||a.didNotPlay)continue;
    const values=[h,hr,rbi,r].map(i=>numericGameStat(a.stats?.[i]));
    if(!values.slice(0,3).every(v=>v!==null)||!values.some(v=>v>0))continue;
    options.push({athlete:a.athlete,labels:['H','HR','CI','CA'],values,impact:values[0]+values[1]*2+values[2]+(values[3]||0)});
   }
  }
  options.sort((a,b)=>b.impact-a.impact||b.values[2]-a.values[2]||b.values[1]-a.values[1]);
  if(options.length)results.push({team:team.team,...options[0]});
 }
 return results;
}
window.SilverNHLHighlights=nhlHighlights;window.SilverMLBHighlights=mlbHighlights;
function leagueHighlightPanel(l,data,teams,seed){
 const highlights=l==='nhl'?nhlHighlights(data):mlbHighlights(data);if(!highlights.length)return null;
 const section=el('section',null,'ficha-nba-highlights');section.setAttribute('aria-label','Destacados del partido');
 const title=el('h3','Destacados del partido');title.title=l==='nhl'?'Por puntos (goles + asistencias), goles y tiros':'Por aportes ofensivos del partido';section.append(title);
 for(const club of teams){
  const item=highlights.find(h=>String(h.team?.id||h.team?.abbreviation)===teamKey(club));if(!item)continue;
  const row=el('article',null,'ficha-highlight-row'),identity=el('div',null,'ficha-highlight-identity'),logo=teamMark(l,club,seed);
  if(logo)identity.append(logo);if(item.athlete.jersey)identity.append(el('small','#'+item.athlete.jersey));
  const photo=leaderFace(l,item.athlete,item.athlete.displayName),detail=el('div',null,'ficha-highlight-detail'),label=el('div',null,'ficha-highlight-name');
  label.append(window.SilverAthleteProfile?.button(l,{...item.athlete,name:item.athlete.displayName,club:teamKey(club),clubName:name(club),source:'espn'})||el('strong',item.athlete.displayName));const pos=item.athlete.position?.abbreviation;if(pos)label.append(el('small',pos));
  const stats=el('div',null,'ficha-highlight-stats');item.labels.forEach((stat,i)=>{const block=el('div');block.append(el('strong',item.values[i]??'–'),el('small',stat));stats.append(block);});
  const follow=l==='nhl'?window.SilverLeagueFavorites?.playerButton(l,{id:String(item.athlete.id||''),name:item.athlete.displayName,club:teamKey(club),clubName:name(club)}):null;
  if(follow){follow.classList.add('ficha-follow-highlight');label.append(follow);}
  detail.append(label,stats);row.append(identity,photo,detail);section.append(row);
 }
 return section.children.length>1?section:null;
}
function nbaHighlightPanel(data,teams,seed){
 const highlights=nbaHighlights(data);if(!highlights.length)return null;
 const section=el('section',null,'ficha-nba-highlights');section.setAttribute('aria-label','Destacados del partido');
 const title=el('h3','Destacados del partido');title.title='Triple-doble primero; luego suma de puntos, rebotes, asistencias, robos y tapones';section.append(title);
 for(const club of teams){
  const item=highlights.find(h=>String(h.team?.id||h.team?.abbreviation)===teamKey(club));
  if(!item)continue;
  const row=el('article',null,'ficha-highlight-row'),identity=el('div',null,'ficha-highlight-identity'),logo=teamMark('nba',club,seed);
  if(logo)identity.append(logo);
  if(item.athlete.jersey)identity.append(el('small','#'+item.athlete.jersey));
  const photo=leaderFace('nba',item.athlete,item.athlete.displayName);
  const detail=el('div',null,'ficha-highlight-detail'),label=el('div',null,'ficha-highlight-name');
  label.append(window.SilverAthleteProfile?.button('nba',{...item.athlete,name:item.athlete.displayName,club:teamKey(club),clubName:name(club),source:'espn'})||el('strong',item.athlete.displayName));
  const pos=nbaPosition({athlete:item.athlete});if(pos!=='–')label.append(el('small',pos));
  const stats=el('div',null,'ficha-highlight-stats');
  ['PTS','REB','AST','ROB','TAP'].forEach((stat,i)=>{const block=el('div');block.append(el('strong',item.values[i]??'–'),el('small',stat));stats.append(block);});
  const follow=window.SilverNBAFavorites?.playerButton({id:String(item.athlete.id||''),name:item.athlete.displayName,club:teamKey(club),clubName:name(club)});
  if(follow&&/^\d+$/.test(String(item.athlete.id||''))&&/^\d+$/.test(teamKey(club))){follow.classList.add('ficha-follow-highlight');label.append(follow);}
  detail.append(label,stats);row.append(identity,photo,detail);section.append(row);
 }
 return section.children.length>1?section:null;
}
const nbaCompareRows=[
 ['Tiros de campo','fieldGoalsMade-fieldGoalsAttempted','fieldGoalPct'],
 ['Triples','threePointFieldGoalsMade-threePointFieldGoalsAttempted','threePointFieldGoalPct'],
 ['Tiros libres','freeThrowsMade-freeThrowsAttempted','freeThrowPct'],
 ['Rebotes','totalRebounds'],['Rebotes ofensivos','offensiveRebounds'],['Rebotes defensivos','defensiveRebounds'],
 ['Asistencias','assists'],['Robos','steals'],['Tapones','blocks'],['Pérdidas','totalTurnovers','turnovers'],
 ['Puntos en la pintura','pointsInPaint'],['Puntos de contraataque','fastBreakPoints'],
 ['Puntos tras pérdidas del rival','turnoverPoints'],['Faltas','fouls'],['Faltas técnicas','totalTechnicalFouls'],['Mayor ventaja','largestLead']
];
const nhlCompareRows=[
 ['Tiros a portería','shotsTotal'],['Superioridad numérica','powerPlayGoals','powerPlayOpportunities','powerPlayPct'],
 ['Goles en inferioridad','shortHandedGoals'],['Goles en tanda','shootoutGoals'],
 ['Bloqueos','blockedShots'],['Golpes','hits'],['Recuperaciones','takeaways'],
 ['Saques ganados','faceoffsWon'],['Saques ganados %','faceoffPercent'],
 ['Pérdidas','giveaways'],['Penalizaciones','penalties'],['Min. penalización','penaltyMinutes']
];
function nhlCompareValue(stats,[label,key,attemptKey,pctKey]){
 const get=k=>stats.find(s=>s.name===k)?.displayValue;
 const raw=get(key);if(raw==null||String(raw).trim()==='')return {text:'–',n:null};
 if(attemptKey){
  const made=numericGameStat(raw),attempts=numericGameStat(get(attemptKey));
  if(made===null||attempts===null||made>attempts)return {text:'–',n:null};
  const pctRaw=get(pctKey);const pct=attempts>0?(pctRaw!=null&&Number.isFinite(Number(pctRaw))?Number(pctRaw):Math.round(made/attempts*100)):null;
  return {text:made+'/'+attempts+(pct!==null?' ('+pct+'%)':''),n:pct};
 }
 const n=Number(raw);
 return {text:String(raw)+(key==='faceoffPercent'?'%':''),n:Number.isFinite(n)&&n>=0?n:null};
}
function nbaCompareValue(stats,[label,key,extra]){
 const byName=name=>stats.find(s=>s.name===name)?.displayValue;
 const raw=byName(key)??(key==='totalTurnovers'?byName(extra):null);
 if(raw==null||String(raw).trim()==='')return {text:'–',n:null};
 if(key.includes('Attempted')){
  const match=String(raw).trim().match(/^(\d+)\s*[-–/]\s*(\d+)$/);
  if(!match)return {text:String(raw),n:null};
  const made=Number(match[1]),attempted=Number(match[2]);
  if(made>attempted)return {text:'–',n:null};
  const published=byName(extra),reported=published!=null&&String(published).trim()!==''?Number(published):NaN;
  const percent=attempted>0?(Number.isFinite(reported)&&reported>=0&&reported<=100?reported:Math.round(made/attempted*100)):null;
  return {text:made+'/'+attempted+(percent!==null?' ('+percent+'%)':''),n:percent};
 }
 const n=Number(raw);
 return {text:String(raw),n:Number.isFinite(n)&&n>=0?n:null};
}
function nbaComparison(box,teams,seed,l='nba'){
 if(teams.length!==2)return null;
 const group=teams.map(t=>box.teams?.find(x=>teamKey(x)===teamKey(t))?.statistics||[]);
 if(!group.some(g=>g.length))return null;
 const section=el('section',null,'ficha-nba-compare');section.setAttribute('aria-label','Estadísticas del equipo');
 const title=el('div',null,'ficha-compare-head');
 const marks=teams.map((t,i)=>{const club=el('div',null,'ficha-compare-team');const mark=teamMark(l,t,seed);if(mark)club.append(mark);club.append(el('span',t.team?.abbreviation||name(t)));club.classList.add(i?'ficha-compare-away-right':'ficha-compare-away-left');return club;});
 title.append(marks[0],el('h3','Estadísticas de equipos'),marks[1]);section.append(title);
 for(const spec of (l==='nhl'?nhlCompareRows:nbaCompareRows)){
  const [a,b]=group.map(g=>l==='nhl'?nhlCompareValue(g,spec):nbaCompareValue(g,spec));
  if(a.n===null&&b.n===null&&a.text==='–'&&b.text==='–')continue;
  const row=el('div',null,'ficha-compare-row'),values=el('div',null,'ficha-compare-values');
  values.append(el('strong',a.text),el('span',spec[0]),el('strong',b.text));row.append(values);
  const bars=el('div',null,'ficha-compare-bars');bars.setAttribute('aria-hidden','true');
  if(a.n!==null&&b.n!==null){
   const sum=a.n+b.n,first=sum>0?a.n/sum*100:50;
   const left=el('span',null,'ficha-compare-left'),right=el('span',null,'ficha-compare-right');
   left.style.flexBasis=first+'%';right.style.flexBasis=(100-first)+'%';bars.append(left,right);
  }else bars.classList.add('ficha-compare-no-data');
  row.append(bars);section.append(row);
 }
 return section.children.length>1?section:null;
}
const nbaVisualStyle=el('style');nbaVisualStyle.textContent=`
#gameContent .ficha-nba-highlights,#gameContent .ficha-nba-compare{border:1px solid var(--edge,#293848);border-radius:14px;padding:.8rem;background:var(--card,#111b27);margin:1rem 0;color:var(--text,#f4f7fb)}
#gameContent .ficha-nba-highlights h3,#gameContent .ficha-nba-compare h3{margin:0;font-size:1.12rem;color:var(--text,#f4f7fb)}
#gameContent .ficha-highlight-row{display:grid;grid-template-columns:32px 54px minmax(0,1fr);align-items:center;gap:.65rem;padding:.8rem .15rem}
#gameContent .ficha-highlight-row+.ficha-highlight-row{border-top:1px solid var(--edge,#293848)}
#gameContent .ficha-highlight-identity{display:grid;justify-items:center;gap:.26rem;color:var(--muted,#aec0d1);font-size:.73rem;font-weight:700}
#gameContent .ficha-highlight-identity img{width:30px;height:30px;object-fit:contain}
#gameContent .ficha-highlight-row .ficha-leader-portrait{width:54px;height:54px}
#gameContent .statsWrap-players .ficha-leader-portrait{width:32px;height:32px;flex:none}
#gameContent .ficha-highlight-name{display:flex;align-items:baseline;gap:.4rem;min-width:0;flex-wrap:wrap;margin-bottom:.52rem}
#gameContent .ficha-highlight-name strong{font-size:1.05rem;color:var(--text,#f1f5f9)}
#gameContent .ficha-highlight-name small{color:#abbfd0;font-size:.79rem}
#gameContent .ficha-follow-highlight{font-size:.7rem;min-height:30px;padding:.22rem .4rem;margin:0 0 0 auto;white-space:nowrap}
#gameHead .ficha-follow-teams{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem;margin:.15rem 0 .5rem}
#gameHead .ficha-follow-teams button{font-size:.78rem;min-height:38px;padding:.28rem .35rem;white-space:normal}
#gameHead .ficha-team-profile-link{display:grid;justify-items:center;gap:.1rem;background:transparent;border:0;padding:0;width:100%;color:inherit;min-width:0}
#gameHead .ficha-team-profile-link small{text-align:center}
#gameHead .ficha-broadcast{margin:.65rem 0;padding:.62rem .7rem;border-radius:10px;background:var(--card,#101b2b);border:1px solid var(--edge,#33465b);text-align:left}
#gameHead .ficha-broadcast h3{font-size:.9rem;margin:0 0 .35rem}
#gameHead .ficha-broadcast-list>div{display:grid;grid-template-columns:65px minmax(0,1fr) auto;gap:.35rem;font-size:.77rem;line-height:1.25;align-items:center;padding:.25rem 0}
#gameHead .ficha-broadcast-list small,#gameHead .ficha-broadcast>small{font-size:.65rem;color:var(--muted,#b1c0d0)}
#gameHead .ficha-broadcast .notice{margin:.15rem 0}
#gameContent .ficha-highlight-stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.25rem;text-align:center}
#gameContent .ficha-highlight-stats div{display:grid;gap:.16rem;font-variant-numeric:tabular-nums}
#gameContent .ficha-highlight-stats strong{font-size:1.12rem;line-height:1.1}
#gameContent .ficha-highlight-stats small{font-size:.69rem;color:#adc0d0}
#gameContent .ficha-compare-head{display:grid;grid-template-columns:60px minmax(0,1fr) 60px;align-items:center;gap:.4rem;text-align:center;margin:0 0 .65rem}
#gameContent .ficha-compare-team{display:grid;justify-items:center;gap:.1rem;font-size:.75rem;font-weight:750}
#gameContent .ficha-compare-team img{width:38px;height:38px;object-fit:contain}
#gameContent .ficha-compare-away-left{color:#67d7ff}#gameContent .ficha-compare-away-right{color:#ffd366}
#gameContent .ficha-compare-row{padding:.58rem 0;border-top:1px solid #27384966}
#gameContent .ficha-compare-values{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) minmax(0,1fr);align-items:center;gap:.3rem;margin:0 0 .4rem;text-align:center;font-size:.88rem;line-height:1.2}
#gameContent .ficha-compare-values strong{text-align:left;font-size:.88rem;font-weight:720;font-variant-numeric:tabular-nums;white-space:nowrap}
#gameContent .ficha-compare-values strong:last-child{text-align:right}
#gameContent .ficha-compare-bars{display:flex;gap:3px;height:4px;border-radius:99px;overflow:hidden}
#gameContent .ficha-compare-bars span{border-radius:99px;flex-shrink:1;min-width:0}
#gameContent .ficha-compare-left{background:#56caff}#gameContent .ficha-compare-right{background:#ffcc4b}
#gameContent .ficha-compare-no-data{background:#263747}
@media(max-width:420px){#gameContent .ficha-nba-highlights,#gameContent .ficha-nba-compare{padding:.58rem}#gameContent .ficha-highlight-row{grid-template-columns:25px 42px minmax(0,1fr);gap:.35rem}#gameContent .ficha-highlight-identity img{width:24px;height:24px}#gameContent .ficha-highlight-row .ficha-leader-portrait{width:42px;height:42px}#gameContent .ficha-highlight-name strong{font-size:.94rem}#gameContent .ficha-highlight-stats strong{font-size:.98rem}#gameContent .ficha-highlight-stats small{font-size:.62rem}#gameContent .ficha-compare-values,#gameContent .ficha-compare-values strong{font-size:.76rem}#gameContent .ficha-compare-head h3{font-size:.95rem}}
`;document.head.append(nbaVisualStyle);
function nhlRoster(box,teams,seed,section,render){
 const clubs=new Map();
 for(const t of [...teams,...(box.players||[])])if(teamKey(t))clubs.set(teamKey(t),t);
 if(!clubs.size)return;
 if(!clubs.has(selectedNBAClub))selectedNBAClub=clubs.keys().next().value;
 const switcher=el('nav',null,'ficha-team-switch');switcher.setAttribute('aria-label','Seleccionar equipo');
 for(const [key,t] of clubs){
  const button=el('button');button.type='button';button.dataset.fichaClub=key;button.setAttribute('aria-pressed',String(key===selectedNBAClub));button.setAttribute('aria-label','Ver jugadores de '+name(t));
  const logo=teamMark('nhl',t,seed);if(logo)button.append(logo);button.append(el('span',t.team?.abbreviation||name(t)));
  button.onclick=()=>{if(selectedNBAClub===key)return;selectedNBAClub=key;render();body.querySelector('.ficha-team-switch button[aria-pressed="true"]')?.focus({preventScroll:true});};switcher.append(button);
 }
 body.append(switcher);
 const team=clubs.get(selectedNBAClub),source=box.players?.find(t=>teamKey(t)===selectedNBAClub);
 section(name(team),team);
 for(const [key,title] of [['forwards','Delanteros'],['defenses','Defensas'],['goalies','Porteros'],['skaters','Jugadores de campo']]){
  const g=source?.statistics?.find(x=>x.name===key&&x.athletes?.length);
  if(!g||key==='skaters'&&source.statistics.some(x=>['forwards','defenses'].includes(x.name)&&x.athletes?.length))continue;
  const labels=g.labels||g.names||g.keys||[],preferred=key==='goalies'?['SV','GA','SA','SV%','TOI']:['G','A','S','TOI','+/-','HT','BS','PIM'];
  const order=[...preferred.filter(x=>labels.includes(x)),...labels.filter(x=>!preferred.includes(x))];
  const columns=['Jugador','Pos.',...order];if(key!=='goalies')columns.splice(4,0,'PTS');
  const refs=new Map(),rows=g.athletes.filter(a=>!a.didNotPlay&&!a.athlete?.scratched).map(a=>{
   const get=k=>a.stats?.[labels.indexOf(k)]??'–',pos=a.athlete?.position?.abbreviation||'–',row=[a.athlete?.displayName||'Jugador',pos,...order.map(get)];
   if(key!=='goalies'){const goals=numericGameStat(get('G')),assists=numericGameStat(get('A'));row.splice(4,0,goals!==null&&assists!==null?goals+assists:'–');}
   refs.set(row,a.athlete);return row;
  });
  if(!rows.length)continue;
  body.append(el('h4',title+' · '+rows.length,'lineup-band'));
  table(columns,rows,null,null,{column:0,league:'nhl',athletes:refs,favorite:a=>window.SilverLeagueFavorites?.playerButton('nhl',{id:String(a.id||''),name:a.displayName,club:selectedNBAClub,clubName:name(team)})});
 }
}
function headlineResult(l,teams,final,live){
 if(teams.length!==2||(!final&&!live))return '';
 const scores=teams.map(t=>{const raw=String(value(t.score)).trim();return /^\d+$/.test(raw)?Number(raw):NaN;});
 if(!scores.every(Number.isFinite))return '';
 const diff=Math.abs(scores[0]-scores[1]);
 const unit=n=>l==='mlb'?(n===1?'carrera':'carreras'):l==='nhl'?(n===1?'gol':'goles'):(n===1?'punto':'puntos');
 const status=diff?name(teams[scores[0]>scores[1]?0:1])+(final?' ganó por ':' va ganando por ')+diff+' '+unit(diff):final?'Terminó empatado':'Partido empatado';
 const total=scores[0]+scores[1];
 return status+' · Total: '+total+' '+unit(total);
}
function marketNumber(raw,min,max){
 const txt=String(raw??'').trim().replace('−','-');
 if(!/^[+-]?\d+(?:\.\d+)?$/.test(txt))return null;
 const n=Number(txt);return Number.isFinite(n)&&n>=min&&n<=max?n:null;
}
function pregameLines(pickcenter,competitionOdds,l){
 const bounds=l==='nba'?100:25;
 for(const data of [pickcenter,competitionOdds]){
  if(!Array.isArray(data))continue;
  let best=null,quality=0;
  for(const item of data){
   if(!item||typeof item!=='object')continue;
   const leg=(m,side,key)=>m?.[side]?.close?.[key]??m?.[side]?.open?.[key];
   const half=raw=>marketNumber(raw,-bounds,bounds);
   let home=half(leg(item.pointSpread,'home','line')),away=half(leg(item.pointSpread,'away','line'));
   if(home===null&&away===null)home=half(item.spread);
   if(home===null&&away!==null)home=-away;
   if(away===null&&home!==null)away=-home;
   if(home!==null&&away!==-home){home=null;away=null;}
   const total=marketNumber(item.overUnder??leg(item.total,'over','line')??leg(item.total,'under','line'),.5,l==='nba'?500:50);
   const ml=(side,raw)=>{const n=marketNumber(leg(item.moneyline,side,'odds')??raw,-100000,100000);return Number.isInteger(n)&&Math.abs(n)>=100?n:null;};
   const homeML=ml('home',item.homeTeamOdds?.moneyLine),awayML=ml('away',item.awayTeamOdds?.moneyLine);
   const score=Number(home!==null)+Number(total!==null)+Number(homeML!==null&&awayML!==null)*.5;
   if(score>quality){best={home,away,total,homeML,awayML};quality=score;}
  }
  if(best)return best;
 }
 return null;
}
function scoreboardMarket(event,league){
 const competition=event.competitions?.[0],state=(event.status??competition?.status)?.type;
 if(state?.state!=='pre'||state.completed||/postpon|cancel|suspend|delay/i.test(state.name||''))return null;
 const offers=Array.isArray(competition?.odds)?competition.odds:[];
 const fromSuperBets=offers.filter(item=>/^super\s*bets$/i.test(String(item?.provider?.displayName||item?.provider?.name||'').trim()));
 const primary=pregameLines(null,fromSuperBets,league);
 const backup=pregameLines(null,offers.filter(item=>!fromSuperBets.includes(item)),league);
 const line=primary?.home!=null&&primary?.total!=null?primary:backup?.home!=null&&backup?.total!=null?backup:primary||backup;
 if(!line||line.home===null&&line.total===null)return null;
 const favorite=line.home===null||line.home===0?null:line.home<0?'home':'away';
 return {favorite,spread:line.home===null?null:-Math.abs(line.home),total:line.total};
}
function drawPregame(l,teams,lines,loading){
 const panel=el('section',null,'ficha-lines'),title=el('h3','Línea previa');panel.append(title);
 if(!lines||teams.length!==2){panel.append(el('p',loading?'Consultando línea previa…':'Línea no disponible en este momento.','notice'));return panel;}
 const fmt=new Intl.NumberFormat('es-DO',{maximumFractionDigits:2});
 const signed=n=>n===null?'–':(n>0?'+':n<0?'−':'')+fmt.format(Math.abs(n));
 const code=t=>t.team?.abbreviation||name(t);
 const pairs=(values)=>teams.map(t=>code(t)+' '+signed(t.homeAway==='home'?values.home:values.away)).join(' / ');
 const grid=el('dl',null,'ficha-lines-grid');
 const cell=(label,value)=>{const block=el('div');block.append(el('dt',label),el('dd',value));grid.append(block);};
 if(lines.home!==null)cell('Hándicap',pairs(lines));
 if(lines.total!==null)cell('Total (Más / Menos)',fmt.format(lines.total)+' '+(l==='nba'?'puntos':l==='mlb'?'carreras':'goles'));
 if(lines.homeML!==null&&lines.awayML!==null)cell('Ganador (cuota)',pairs({home:lines.homeML,away:lines.awayML}));
 panel.append(grid,el('p','Líneas orientativas. Pueden cambiar antes del inicio.','notice'));
 return panel;
}
function broadcastInfo(d,c,seed){
 const rows=[],seen=new Set(),regions=new Set();
 const add=(name,type,region,market)=>{
  const n=String(name||'').trim().slice(0,100);if(!n)return;
  const t=String(type||'').toLowerCase(),category=/radio|^(fm|am)$/.test(t)?'Radio':/stream|subscription|package|web/.test(t)?'Streaming':/tv|television/.test(t)?'Televisión':'Transmisión';
  const r=String(region||'').toUpperCase(),tag=r==='US'?'EE. UU.':r==='DO'?'RD':r||'Región no indicada';
  const key=n.toLowerCase()+'|'+category+'|'+tag;if(seen.has(key))return;seen.add(key);regions.add(tag);
  rows.push({name:n,category,region:tag,market:/^home$/i.test(String(market))?'Local':/^away$/i.test(String(market))?'Visitante':''});
 };
 for(const list of [d.broadcasts,c.broadcasts,c.geoBroadcasts,seed.competitions?.[0]?.geoBroadcasts]){
  if(!Array.isArray(list))continue;
  for(const b of list){
   if(Array.isArray(b.names)){for(const n of b.names)add(n,b.type?.shortName||b.type,b.region,b.market?.type||b.market);continue;}
   if(b.media?.shortName||b.media?.name||b.station)add(b.media?.shortName||b.media?.name||b.station,b.type?.shortName||b.type?.longName,b.region,b.market?.type);
  }
 }
 if(!rows.length)for(const b of seed.competitions?.[0]?.broadcasts||[])for(const n of b.names||[])add(n,b.type?.shortName||b.type,b.region,b.market?.type||b.market);
 const section=el('section',null,'ficha-broadcast');section.setAttribute('aria-label','Dónde ver el partido');section.append(el('h3','Dónde ver'));
 if(!rows.length){section.append(el('p','Sin transmisión confirmada.','notice'));return section;}
 const list=el('div',null,'ficha-broadcast-list');
 for(const row of rows){const line=el('div'),station=el('span');station.textContent=row.name;line.append(el('strong',row.category),station,el('small',[row.region,row.market].filter(Boolean).join(' · ')));list.append(line);}section.append(list);
 if(!regions.has('RD'))section.append(el('small','Disponibilidad en RD no confirmada.'));
 return section;
}
function draw(l,d,seed={},note='',eventId='',selectedDate=''){
 const c=d.header?.competitions?.[0]||seed.competitions?.[0]||{},teams=[...(c.competitors||[])].sort((a,b)=>Number(a.homeAway==='home')-Number(b.homeAway==='home')),st=c.status||seed.status||{},type=st.type||{},final=type.completed||type.state==='post',pre=type.state==='pre',live=type.state==='in',info=d.gameInfo||{},venue=info.venue||c.venue,box=d.boxscore||{},p=Number(st.period),clock=st.displayClock||'';
 const phase=final?'Final':pre?'Por iniciar':live&&l!=='mlb'&&p?(type.name==='STATUS_HALFTIME'?'Descanso':p>(l==='nba'?4:3)?'Prórroga '+clock:p+(l==='nba'?'.º cuarto ':'.º período ')+clock):type.shortDetail||type.detail||'';
 head.replaceChildren(el('div',l.toUpperCase()+' · FICHA TÉCNICA'+(d.sim?' · SIMULACIÓN':''),'eyebrow'));
 const duel=el('div',null,'duel');for(const t of teams){const unit=el('div'),canProfile=!d.sim&&window.SilverTeamProfile&&t.team?.id;
 const contents=canProfile?el('button',null,'ficha-team-profile-link'):unit;const logo=teamMark(l,t,seed);if(logo)contents.append(logo);contents.append(el('strong',t.team?.abbreviation||name(t)),el('small',name(t)));
 if(canProfile){contents.type='button';contents.setAttribute('aria-label','Ver ficha de '+name(t));contents.onclick=()=>window.SilverTeamProfile.open(l,{id:t.team.id,code:t.team.abbreviation,name:t.team.displayName||name(t),logo:t.team.logo||t.team.logos?.[0]?.href});unit.append(contents);}
 if(!d.sim){const record=el('span',teamRecord(l,t,seed),'teamRecord');record.title='Ganados · Perdidos'+(l==='nhl'?' · Derrotas en tiempo extra':'');unit.append(record)}duel.append(unit)}
 if(teams.length===2){const mark=el('div');mark.append(el('strong',pre?'VS':teams.map(t=>value(t.score)).join(' – ')),el('small',phase));duel.insertBefore(mark,duel.lastChild);head.append(duel);
  if(!d.sim&&(l==='nba'?window.SilverNBAFavorites:window.SilverLeagueFavorites)){const follows=el('div',null,'ficha-follow-teams');for(const t of teams){const button=l==='nba'?window.SilverNBAFavorites.teamButton(t.team):window.SilverLeagueFavorites?.teamButton(l,t.team);if(button){button.setAttribute('aria-label','Seguir o dejar de seguir '+name(t));follows.append(button);}}if(follows.children.length)head.append(follows);}
 }
 const when=c.date||seed.date;
 head.append(el('p',[when&&!isNaN(Date.parse(when))?new Date(when).toLocaleString('es-DO',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Santo_Domingo'})+' RD':'',venue?.fullName,venue?.address?.city].filter(Boolean).join(' · '),'notice'));
 if(!d.sim&&teams.length===2&&!note.startsWith('Consultando'))head.append(broadcastInfo(d,c,seed));
 const result=headlineResult(l,teams,final,live);
 if(result)head.append(el('p',result,'ficha-result'+(final?' ficha-result-final':'')));
 if(pre&&!d.sim&&!/postpon|cancel|suspend/i.test(type.name||'')&&teams.length===2){
  const seedOdds=seed.competitions?.[0]?.odds;
  head.append(drawPregame(l,teams,pregameLines(d.pickcenter,c.odds??seedOdds,l),note.startsWith('Consultando')));
 }
 if(final&&!d.sim&&!/postpon|cancel|suspend/i.test(type.name||'')&&teams.length===2){
  const originals=seed.competitions?.[0]?.competitors||[];
  const code=t=>t.team?.abbreviation||originals.find(o=>teamKey(o)===teamKey(t)||o.homeAway===t.homeAway)?.team?.abbreviation;
  const home=code(teams[1]),away=code(teams[0]);
  const recap=window.SilverGameRecap?.(l,when,home,away)||window.SilverGameRecap?.(l,selectedDate,home,away);
  if(recap)head.append(recap);
  else if(l==='nba')head.append(el('p','No hay un resumen en video confirmado para este partido.','notice'));
 }
 document.dispatchEvent(new Event('silver-media-ready'));
 if(note)head.append(el('p',note,'notice'));
 function render(){
 body.replaceChildren();[...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
 const section=(txt,club)=>{const h=el('h3',null,club?'ficha-team-heading':undefined);
 const logo=club&&teamMark(l,club,seed);if(logo)h.append(logo);h.append(el('span',txt));body.append(h);};
 if(active===0){
 const n=Math.max(0,...teams.map(t=>t.linescores?.length||0));
 if(n){section(l==='mlb'?'Por entrada':l==='nba'?'Por cuarto':'Por período');table(['Equipo',...Array.from({length:n},(_,i)=>i+1),'Total'],teams.map(t=>[t.team?.abbreviation||name(t),...Array.from({length:n},(_,i)=>value(t.linescores?.[i])),value(t.score)]))}
 const totals=teams.map(t=>Number(value(t.score)));if(!pre&&totals.length===2&&totals.every(Number.isFinite))body.append(el('p','Total '+(totals[0]+totals[1])+' · Diferencia '+Math.abs(totals[0]-totals[1]),'matchClock'));
 if(!pre&&!d.sim&&['nba','nhl','mlb'].includes(l)){const highlights=l==='nba'?nbaHighlightPanel(d,teams,seed):leagueHighlightPanel(l,d,teams,seed);if(highlights)body.append(highlights);}
 const leaders=gameLeaders(l,d.leaders,teams,seed,pre);if(leaders)body.append(leaders);
 if(!pre&&!d.sim&&['nba','nhl'].includes(l)){const comparison=nbaComparison(box,teams,seed,l);if(comparison)body.append(comparison);}
 if(info.attendance)body.append(el('p','Asistencia · '+Number(info.attendance).toLocaleString('es-DO')));
 if(info.officials?.length)body.append(el('p','Oficiales · '+info.officials.map(o=>o.displayName||o.fullName).filter(Boolean).join(', ')));
 if(l!=='nba')for(const g of d.injuries||[])if(g.injuries?.length){section('Lesiones · '+name(g));g.injuries.forEach(x=>body.append(el('p',[x.athlete?.displayName,x.status,x.details?.type].filter(Boolean).join(' · '))))}
 }else if(active===1){
 if(l==='nhl'){nhlRoster(box,teams,seed,section,render);}
 else if(l!=='nba'){
 for(const t of box.players||[])for(const g of t.statistics||[]){const rows=(g.athletes||[]).map(a=>[(a.starter?'★ ':'')+(a.athlete?.displayName||'Jugador'),...(a.didNotPlay?['No jugó']:a.stats||[])]);if(!rows.length)continue;section([name(t),g.displayName].filter(Boolean).join(' · '),t);if(g.athletes.some(a=>a.starter))body.append(el('small','★ Titular'));if(g.totals?.length)rows.push(['Total',...g.totals]);table(['Jugador',...(g.labels||g.names||g.keys||[])],rows)}
 }else{
 const clubs=new Map(), courtReady=nbaCourtReady(st,box)&&!note.startsWith('Sin actualización');
 for(const t of [...teams,...(d.injuries||[]),...(box.players||[])]){const key=teamKey(t);if(key)clubs.set(key,t)}
 if(clubs.size){
  if(!clubs.has(selectedNBAClub))selectedNBAClub=clubs.keys().next().value;
  const switcher=el('nav',null,'ficha-team-switch');switcher.setAttribute('aria-label','Seleccionar equipo');
  for(const [key,t] of clubs){
   const button=el('button');button.type='button';button.dataset.fichaClub=key;
   button.setAttribute('aria-pressed',String(key===selectedNBAClub));
   button.setAttribute('aria-label','Ver jugadores de '+name(t));
   const logo=teamMark('nba',t,seed);if(logo)button.append(logo);
   button.append(el('span',t.team?.abbreviation||name(t)));
   button.onclick=()=>{if(selectedNBAClub===key)return;selectedNBAClub=key;render();const replacement=body.querySelector('.ficha-team-switch button[aria-pressed="true"]');replacement?.focus({preventScroll:true});};
   switcher.append(button);
  }
  body.append(switcher);
 }
 for(const [key,t] of clubs){
  if(key!==selectedNBAClub)continue;
  const g=box.players?.find(x=>teamKey(x)===key)?.statistics?.find(x=>x.athletes?.length),entries=g?.athletes||[];
  const injuryGroup=d.injuries?.find(x=>teamKey(x)===key);
  const absences=nbaAvailability(entries,injuryGroup,final);
  const metadata=player=>{const id=String(player?.athlete?.id||'');return !d.sim&&/^\d+$/.test(id)?{id,name:personName(player),club:key,clubName:name(t),clubCode:t.team?.abbreviation,clubLogo:t.team?.logo||t.team?.logos?.[0]?.href,jersey:String(player.athlete?.jersey??''),position:player.athlete?.position?.abbreviation||'',exclude:final?'':String(eventId||c.id||d.header?.id||'')}:null;};
  section(name(t),t);
  const columns=nbaPlayerColumns(g),labels=columns.labels;
  const band=txt=>body.append(el('h4',txt,'lineup-band'));
  const activePlayers=entries.filter(x=>!absences.has(personKey(x)));
  const starters=activePlayers.filter(x=>x.starter===true);
  const startingPositions=nbaStartingPositions(starters,d.nbaDepth?.get(key));
  const effectivePosition=x=>startingPositions.get(personKey(x))||nbaPosition(x);
  const row=x=>[personName(x),...columns.values(x.didNotPlay?[]:x.stats,effectivePosition(x)),(!final&&(x.didNotPlay||!x.stats?.length))?(live?'Aún no entra':'Por iniciar'):'–'];
  for(const [title,filter] of [['Titulares',x=>x.starter===true],['Suplentes',x=>x.starter===false],['Rol no confirmado',x=>typeof x.starter!=='boolean']]){
   const group=activePlayers.filter(filter);
   if(title==='Titulares')group.sort((a,b)=>nbaPositionOrder(effectivePosition(a))-nbaPositionOrder(effectivePosition(b)));
   if(title==='Rol no confirmado'&&!group.length)continue;
   band(title+(group.length?' · '+group.length:''));
   if(group.length){
    const rows=group.map(row);
    table(labels,rows,new Set(rows.filter((_,i)=>courtReady&&group[i].active===true&&!group[i].didNotPlay)),new Map(rows.map((r,i)=>[r,metadata(group[i])])),{column:0});
   }else body.append(el('p','Sin datos confirmados.','notice'));
  }
  if(g?.totals?.length)table(labels,[['Total del equipo',...columns.values(g.totals),'–']]);
  band('Ausencias');
  if(absences.size){
   const refs=new Map([...(injuryGroup?.injuries||[]),...entries].map(x=>[personKey(x),x]));
   const missing=[...absences].map(([id,r])=>[id,[r[0],nbaPosition(refs.get(id)),...r.slice(1)]]);
   table(['Jugador','Pos.','Estado','Motivo reportado'],missing.map(([,r])=>r),null,new Map(missing.map(([id,r])=>[r,metadata(refs.get(id))])),{column:0});
  }
  else body.append(el('p','Sin ausencias confirmadas en este corte.','notice'));
 }
 if(!d.sim&&clubs.size){
  const ref=el('a','Parte oficial de lesiones de la NBA');
  ref.href='https://www.nba.com/players/injury-report';ref.target='_blank';ref.rel='noopener noreferrer';
  body.append(el('p','La alineación y las ausencias reflejan el último corte disponible.','notice'),ref);
 }
 }

 }else if(active===2){
 if(l==='nba'||l==='nhl'){const comparison=nbaComparison(box,teams,seed,l);if(comparison)body.append(comparison);}
 else{
 const list=box.teams||[],stats=new Map();list.forEach((team,i)=>{for(const item of team.statistics||[]){const key=translate(item.label||item.displayName||item.name);if(!key)continue;if(!stats.has(key))stats.set(key,[key,...list.map(()=> '–')]);stats.get(key)[i+1]=value(item)}});table(['Estadística',...list.map(name)],[...stats.values()]);
 }
 }else{
 const plays=d.plays?.length?d.plays:d.scoringPlays||[];
 if(plays.length){section(d.plays?.length?'Jugadas recientes':'Anotaciones');for(const j of [...plays].reverse()){const item=el('article',null,'playRow');item.append(el('strong',[j.period?.displayValue||j.period?.number,j.clock?.displayValue,j.awayScore!=null?j.awayScore+' – '+j.homeScore:''].filter(Boolean).join(' · ')),el('div',j.text||j.type?.text));body.append(item)}}
 }
 if(!body.childNodes.length)body.append(el('p','Aún no hay datos disponibles para esta sección.','notice'))
 }
 tabs.replaceChildren();['Resumen','Jugadores','Equipos','Jugadas'].forEach((t,i)=>{const b=el('button',t);b.onclick=()=>{active=i;render();sheet.scrollTop=0};tabs.append(b)});render()
}
window.SilverScoreMarket=scoreboardMarket;
window.ficha=(l,id,seed={},selectedDate='')=>{
 if(!sport[l]||!/^\d+$/.test(String(id)))return;show();$('reloadGame').hidden=false;
 draw(l,{},seed,'Consultando el partido…',id,selectedDate);
 let busy=false;
 function schedule(failed){
  if(!sheet.open||!canPoll())return;
  const st=prior?.header?.competitions?.[0]?.status||seed.status;
  if(st?.type?.state==='post'||st?.type?.completed)return;
  if(l!=='nba'&&(failed||!['pre','in'].includes(st?.type?.state)))return;
  const live=!failed&&st?.type?.state==='in'&&st?.type?.name!=='STATUS_HALFTIME';
  timer=setTimeout(()=>{if(canPoll()&&sheet.open)load?.();},l==='nba'&&live?5000:30000);
 }
 load=async()=>{
  if(busy||!sheet.open||!canPoll())return;
  busy=true;clearTimeout(timer);const seq=++token;$('reloadGame').disabled=true;
  const controller=new AbortController();cancelLoad=()=>controller.abort();
  const deadline=setTimeout(cancelLoad,10000);let failed=false;
  try{
   const r=await fetch('https://site.api.espn.com/apis/site/v2/sports/'+sport[l]+'/summary?event='+id,{cache:'no-store',signal:controller.signal});if(!r.ok)throw Error();
   const d=await r.json();if(seq!==token)return;
   if(l==='nba'&&nbaDepthEligible(d)){
    const keys=[...new Set((d.boxscore?.players||[]).map(t=>teamKey(t)).filter(Boolean))];
    const chartEntries=await Promise.all(keys.map(async key=>[key,await nbaDepthChart(key)]));
    if(seq!==token)return;
    d.nbaDepth=new Map(chartEntries.filter(([,depth])=>depth));
   }
   prior=d;draw(l,d,seed,'Actualizado a las '+new Date().toLocaleTimeString('es-DO',{timeZone:'America/Santo_Domingo'})+' RD',id,selectedDate);
  }catch{failed=true;if(seq===token)draw(l,prior||{},seed,'Sin actualización. Pulsa Actualizar para reintentar.',id,selectedDate);}
  finally{clearTimeout(deadline);busy=false;if(seq===token){cancelLoad=null;$('reloadGame').disabled=false;schedule(failed);}}
 };
 $('reloadGame').onclick=()=>load?.();load();
};
function gameVisibility(){
 clearTimeout(timer);
 const type=prior?.header?.competitions?.[0]?.status?.type;
 if(canPoll()&&sheet.open&&!type?.completed&&type?.state!=='post')load?.();
}
document.addEventListener('visibilitychange',gameVisibility);
window.addEventListener('offline',gameVisibility);
window.addEventListener('online',gameVisibility);
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#ficha-"]');if(!a)return;const [,l,id]=a.hash.split('-');e.preventDefault();e.stopPropagation();window.ficha(l,id)},true);
window.sampleGame=(idx,k)=>{
 show();$('reloadGame').hidden=true;
 const ids=idx?['MIA','ORL']:['PHI','BOS'],scores=idx?[[55,59],[84,80],[105,109]]:[[82,78],[98,96],[112,107]],pts=scores[k],q=idx?[2,3,4][k]:[3,4,4][k],base=idx?[[27,28,29],[30,29,21]]:[[29,25,28],[25,26,27]];
 const competitors=ids.map((a,i)=>{const first=base[i].slice(0,q-1);return {team:{abbreviation:a},homeAway:i?'home':'away',score:pts[i],linescores:[...first,pts[i]-first.reduce((x,y)=>x+y,0)]}});
 const status={period:q,displayClock:(idx?['00:00','01:00','00:00']:['02:00','06:00','00:00'])[k],type:{state:k===2?'post':'in',name:idx&&!k?'STATUS_HALFTIME':''}};
 const players=competitors.map((t,i)=>({team:t.team,statistics:[{labels:['PTS','REB','AST','3PT','BLK'],athletes:(idx?[['Bam Adebayo',16,6,4,2,0],['Tyler Herro',11,2,2,1,0],['Paolo Banchero',7,3,1,0,2],['Franz Wagner',8,5,2,0,0]]:[['Tyrese Maxey',18,5,4,2,0],['Joel Embiid',13,9,3,1,0],['Jayson Tatum',11,3,6,1,0],['Jaylen Brown',12,2,2,3,0]]).map(([n,...v],j)=>{if(idx){if(!j)v.splice(0,3,...[[16,6,4],[18,7,5],[22,7,5]][k]);else v[[0,0,4,1][j]]=[[0,0,0],[11,14,16],[2,2,3],[5,7,8]][j][k]}else v[j]=[[18,21,25],[9,10,11],[6,7,8],[3,4,4]][j][k];return {athlete:{displayName:n},starter:true,stats:v}}).slice(i*2,i*2+2)}]}));
 draw('nba',{sim:true,header:{competitions:[{competitors,status}]},boxscore:{players,teams:competitors.map((t,i)=>({team:t.team,statistics:['Puntos','Rebotes','Asistencias'].map((label,j)=>({label,displayValue:[pts[i],25+6*k+i,15+4*k+i][j]}))}))},plays:[{period:{number:q},text:'Canasta de dos puntos de '+ids[0],awayScore:pts[0],homeScore:pts[1]}]}, {},'Ejemplo parcial con los jugadores del boleto.')
};
})();
