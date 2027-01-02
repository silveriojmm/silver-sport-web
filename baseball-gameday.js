'use strict';
(() => {
 const rd='America/Santo_Domingo', api='https://statsapi.mlb.com';
 const fmt=new Intl.DateTimeFormat('es-DO',{timeZone:rd,dateStyle:'medium',timeStyle:'short'});
 const clock=new Intl.DateTimeFormat('es-DO',{timeZone:rd,timeStyle:'medium'});
 const E=(tag,txt='',cls='')=>{const n=document.createElement(tag);n.textContent=txt;if(cls)n.className=cls;return n;};
 const i=v=>Number.isInteger(v)&&v>=0?String(v):'—';
 const dvalid=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'));
 const normalize=v=>String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
 const clubCode=v=>({WSH:'WSN',WAS:'WSN',CWS:'CHW',KCR:'KC',SDP:'SD',SFG:'SF',TBR:'TB',OAK:'ATH',LAA:'LAA',LAD:'LAD',AZ:'ARI'}[normalize(v)]||normalize(v));
 const personKey=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const lidNames={667:'Águilas Cibaeñas',668:'Toros del Este',669:'Estrellas Orientales',670:'Gigantes del Cibao',671:'Leones del Escogido',672:'Tigres del Licey'};
 const lidCodes={667:'ÁG',668:'TOR',669:'EST',670:'GIG',671:'ESC',672:'LIC'};
 const stateName=s=>{const text=s?.detailedState??'';const state=s?.abstractGameState;
  if(/postpon/i.test(text))return 'Pospuesto';
  if(/cancel/i.test(text))return 'Cancelado';
  if(/suspend/i.test(text))return 'Suspendido';
  if(/delay/i.test(text))return 'Demorado';
  return state==='Live'?'En vivo':state==='Final'?'Final':'Programado';};
 const fmtDay=v=>{const n=Date.parse(v||'');return Number.isFinite(n)?fmt.format(n)+' RD':''};
 const timerMs=20000;
 function pairsFromEspn(e){const t=e?.competitions?.[0]?.competitors??[];return ['away','home'].map(side=>t.find(x=>x.homeAway===side)?.team);}
 function matchMLB(data,e){
  const pair=pairsFromEspn(e);
  if(!pair.every(x=>clubCode(x?.abbreviation)))return null;
  const games=(data?.dates??[]).flatMap(d=>d.games??[]).filter(g=>['away','home'].every((side,j)=>{
   const t=g.teams?.[side]?.team;
   return clubCode(t?.abbreviation)===clubCode(pair[j].abbreviation)||
    (!!normalize(pair[j].displayName)&&normalize(t?.name)===normalize(pair[j].displayName));
  }));
  if(games.length===1)return games[0].gamePk;
  const start=Date.parse(e.date||'');
  const picks=games.map(g=>[Math.abs(start-Date.parse(g.gameDate)),g.gamePk]).filter(x=>Number.isFinite(x[0])).sort((a,b)=>a[0]-b[0]);
  return picks.length&&picks[0][0]<=35*60000&&(!picks[1]||picks[1][0]-picks[0][0]>=20*60000)?picks[0][1]:null;
 }
 function loadingAdapter(url,signal){
  return fetch(url,{credentials:'omit',cache:'no-store',signal:AbortSignal.any([signal,AbortSignal.timeout(13000)])})
   .then(res=>{if(!res.ok)throw Error('Fuente no disponible');return res.json();});
 }
 async function getMLBPortraits(s){
  if(s.league!=='mlb'||!/^\d{7,13}$/.test(String(s.event?.id)))return;
  const controller=new AbortController();s.portraitAbort=controller;
  try{
   const ans=await loadingAdapter('https://site.api.espn.com/apis/site/v2/sports/baseball/mlb/summary?event='+s.event.id,controller.signal);
   if(session!==s||controller.signal.aborted)return;
   const photos=new Map(),duplicates=new Set();
   for(const club of ans.boxscore?.players??[]){
    const team=clubCode(club.team?.abbreviation);
    if(!team||!pairsFromEspn(s.event).some(x=>clubCode(x?.abbreviation)===team))continue;
    for(const set of club.statistics??[])for(const entry of set.athletes??[]){
     const a=entry.athlete,key=team+':'+personKey(a?.displayName),url=a?.headshot?.href;
     if(!key.split(':')[1]||typeof url!=='string'||!/^https:\/\/a\.espncdn\.com\/i\/headshots\/mlb\/players\/full\/\d+\.png$/.test(url))continue;
     if(photos.has(key)&&photos.get(key)!==url)duplicates.add(key);
     photos.set(key,url);
    }
   }
   for(const key of duplicates)photos.delete(key);
   s.photos=photos;if(s.player)render(s);
  }catch{/* Portraits are optional; never block the live feed. */}
 }
 function tabTable(title,headers,rows){
  const shell=E('div','','bg-table-wrap');if(title==='Bateo'||title==='Pitcheo')shell.classList.add('bg-box-table');shell.tabIndex=0;shell.setAttribute('role','region');shell.setAttribute('aria-label',title);
  const table=E('table','','bg-table'),thead=E('thead'),tr=E('tr'),tbody=E('tbody');
  table.append(E('caption',title));for(const h of headers){const n=E('th',h);n.scope='col';tr.append(n)} thead.append(tr);table.append(thead);
  for(const row of rows){const r=E('tr');if(row.includes('Totales'))r.classList.add('bg-box-total');row.forEach((c,k)=>{const n=E(k?'td':'th',typeof c==='string'?c:'');if(typeof c!=='string'&&c)n.append(c);if(!k)n.scope='row';r.append(n)});tbody.append(r)}
  table.append(tbody);shell.append(table);return shell;
 }
 function teams(data,league){
  return ['away','home'].map(side=>{
   const t=data.gameData?.teams?.[side]??{};
   return {side,id:t.id,name:league==='lidom'?(lidNames[t.id]||t.name):t.name,code:league==='lidom'?(lidCodes[t.id]||t.abbreviation):t.abbreviation,
    logo:league==='lidom'&&lidNames[t.id]?'equipo-lidom-'+t.id+'.svg':league==='mlb'&&Number.isInteger(t.id)?'https://www.mlbstatic.com/team-logos/'+t.id+'.svg':''};
  });
 }
 function performance(p,key){
  const bat=p?.seasonStats?.batting, arm=p?.seasonStats?.pitching;
  if(key==='avg'){
   const avg=String(bat?.avg??'');
   return (bat?.atBats??0)>0&&/^(?:0?\.\d{3}|1\.000)$/.test(avg)?avg.replace(/^0(?=\.)/,''):'—';
  }
  const era=String(arm?.era??'');
  const outs=arm?.outs??(/^\d+\.[012]$/.test(String(arm?.inningsPitched))?Number(arm.inningsPitched)>0?1:0:0);
  return outs>0&&/^\d+(?:\.\d{1,2})?$/.test(era)?Number(era).toFixed(2):'—';
 }
 function statScope(d){
  const g=d?.gameData?.game;
  return (['F','D','L','W','P'].includes(g?.type)?'Postemporada':'Temporada')+
    (/^\d{4}$/.test(String(g?.season))?' '+g.season:'');
 }
 function metric(k,value){
  const n=E('strong',value,'bg-priority-cell');n.setAttribute('aria-label',(k==='avg'?'Promedio de bateo ':'Efectividad ')+(value==='—'?'sin dato':value));return n;
 }
 function priorityStats(p,d){
  const cards=E('section','','bg-priority'),scope=statScope(d);
  cards.setAttribute('aria-label','Estadísticas principales de '+scope.toLowerCase());
  const names=[['avg','Promedio de bateo','AVG'],['era','Efectividad','ERA']];
  const valid=names.filter(([k])=>performance(p,k)!=='—');
  const isPitcher=p.position?.abbreviation==='P'||(p.stats?.pitching?.inningsPitched!=null&&p.stats?.batting?.atBats==null);
  for(const [key,label,short] of valid.length?valid:names.filter(x=>x[0]===(isPitcher?'era':'avg'))){
   const card=E('div','','bg-priority-card');card.append(E('span',label+' ('+short+')'),metric(key,performance(p,key)),E('small',scope));cards.append(card);
  }
  return cards;
 }
 function pitchingRows(live,t,s){
  const box=live?.boxscore?.teams?.[t.side];
  const decisions=live?.decisions??{};
  return (box?.pitchers??[]).map(id=>box.players?.['ID'+id]).filter(x=>x?.person?.fullName&&x.stats?.pitching?.inningsPitched!=null)
   .map(x=>{
    const p=x.stats.pitching,id=x.person.id,link=playerLink(s,t,x);
    const decision=id===decisions.winner?.id?'G':id===decisions.loser?.id?'P':id===decisions.save?.id?'SV':'';
    const name=E('span','','bg-box-name');
    name.append(link);if(decision)name.append(E('small',' ('+decision+')','bg-box-decision'));
    return [name,String(p.inningsPitched),i(p.hits),i(p.runs),i(p.earnedRuns),i(p.baseOnBalls),i(p.strikeOuts),i(p.homeRuns),metric('era',performance(x,'era'))];
   });
 }
 function officialOps(stats){
  const value=String(stats?.ops??'');
  return stats?.plateAppearances>0&&/^\d*\.\d{3}$/.test(value)?value.replace(/^0(?=\.)/,''):'—';
 }
 function officialBattingLineup(box){
  const ids=[...new Set([...(box?.batters??[]),...(box?.battingOrder??[])])];
  const players=ids.map(id=>box?.players?.['ID'+id]).filter(x=>x?.person?.fullName);
  const exact=x=>/^[1-9]\d{2}$/.test(String(x.battingOrder??''))?Number(x.battingOrder):null;
  const ordered=players.some(x=>exact(x)!==null);
  const lineup=box?.battingOrder??[];
  const verifiedNine=!ordered&&lineup.length===9&&new Set(lineup).size===9&&lineup.every(id=>box.players?.['ID'+id]?.person?.id===id);
  return players.map(player=>{
   const index=verifiedNine?lineup.indexOf(player.person.id):-1;
   return {player,order:exact(player)??(index<0?null:(index+1)*100)};
  }).filter(({player,order})=>order!==null||player.stats?.batting?.plateAppearances>0)
    .sort((a,b)=>(a.order??Infinity)-(b.order??Infinity));
 }
 function battingOrderMark(order){
  if(order===null)return '—';
  const slot=Math.floor(order/100),replacement=order%100>0;
  const mark=E('span',String(slot)+(replacement?'*':''));mark.dataset.battingSlot=String(slot);
  mark.setAttribute('aria-label','Puesto '+slot+' del orden al bate'+(replacement?', sustituto':''));
  return mark;
 }
 function battingRows(live,t,s){
  const box=live?.boxscore?.teams?.[t.side];
  return officialBattingLineup(box).map(({player:x,order})=>{
   const v=x.stats?.batting??{};
   return [battingOrderMark(order),playerLink(s,t,x),metric('avg',performance(x,'avg')),i(v.atBats),i(v.runs),i(v.hits),i(v.rbi),i(v.baseOnBalls),i(v.strikeOuts),officialOps(x.seasonStats?.batting)];
  });
 }
 function badge(t,size=28){
  if(!t?.logo)return null;
  const img=E('img');img.src=t.logo;img.alt='';img.width=size;img.height=size;
  img.addEventListener('error',()=>img.remove(),{once:true});return img;
 }
 function teamMark(t){
  const a=E('span','','bg-team-mark'),img=badge(t,23);
  if(img)a.append(img);a.append(E('span',t.code||t.name));return a;
 }
 function pitchDecision(s,ts,person,label){
  const box=s.data.liveData?.boxscore?.teams;
  const t=ts.find(x=>box?.[x.side]?.players?.['ID'+person?.id]);
  const x=t&&box[t.side].players['ID'+person.id];if(!x)return null;
  const p=x.stats?.pitching??{}, card=E('article','','bg-decision');
  const portrait=playerPortrait(s,t,x,46),title=E('div','','bg-decision-title');
  title.append(playerLink(s,t,x,'summary'));title.append(E('span',label,'bg-muted'));
  card.append(portrait,title);
  const era=performance(x,'era');if(era!=='—')title.append(E('span','ERA '+era,'bg-decision-era'));
  const vals=E('div','','bg-decision-vals');
  for(const [k,v] of [['IP',p.inningsPitched],['H',p.hits],['C',p.runs],['CL',p.earnedRuns],['K',p.strikeOuts],['BB',p.baseOnBalls]]){
   const cell=E('span');cell.append(E('strong',v==null?'—':String(v)),E('small',k));vals.append(cell);
  }
  if(p.inningsPitched!=null)card.append(vals);
  return card;
 }
 const gameCount=v=>Number.isInteger(v)&&v>=0?v:null;
 const sumKeys=(v,keys)=>keys.reduce((n,k)=>n+(gameCount(v?.[k])??0),0);
 function baseballHighlight(d,ts,s){
  if(!['Final','Live'].includes(d.gameData?.status?.abstractGameState))return null;
  const section=E('section','','bg-highlight-panel');section.setAttribute('aria-label','Destacados del partido');
  const title=E('h3','Destacados del partido');title.title='Bateador: bases totales + carreras impulsadas + anotadas; lanzador: más ponches, luego outs y menos carreras limpias';section.append(title);
  function add(t,p,kind,keys){
   if(!p)return;const row=E('article','','bg-highlight-row'),identity=E('div','','bg-highlight-team'),logo=badge(t,30);
   if(logo)identity.append(logo);identity.append(E('small',t.code||t.name));
   const detail=E('div','','bg-highlight-detail'),name=E('div','','bg-highlight-name');name.append(playerLink(s,t,p,'summary'),E('small',kind==='batting'?'Bateo':'Pitcheo','bg-muted'));
   const vals=E('div','','bg-highlight-stats');for(const [label,key] of keys){const cell=E('div'),v=p.stats[kind][key];cell.append(E('strong',key==='inningsPitched'&&/^\d+\.[012]$/.test(String(v))?String(v):i(v)),E('small',label));vals.append(cell);}
   detail.append(name,vals);row.append(identity,playerPortrait(s,t,p,46),detail);section.append(row);
  }
  for(const t of ts){const box=d.liveData?.boxscore?.teams?.[t.side],players=Object.values(box?.players??{}).filter(p=>p.person?.fullName&&Number.isInteger(p.person.id));
   const bats=players.filter(p=>gameCount(p.stats?.batting?.plateAppearances)>0&&['hits','homeRuns','rbi','runs','totalBases'].every(k=>gameCount(p.stats.batting[k])!==null)&&sumKeys(p.stats.batting,['hits','rbi','runs','totalBases'])>0).sort((a,b)=>sumKeys(b.stats.batting,['totalBases','rbi','runs'])-sumKeys(a.stats.batting,['totalBases','rbi','runs'])||b.stats.batting.hits-a.stats.batting.hits||a.person.id-b.person.id);
   const arms=players.filter(p=>gameCount(p.stats?.pitching?.strikeOuts)>0&&/^\d+\.[012]$/.test(String(p.stats?.pitching?.inningsPitched))).sort((a,b)=>b.stats.pitching.strikeOuts-a.stats.pitching.strikeOuts||(gameCount(b.stats.pitching.outs)??0)-(gameCount(a.stats.pitching.outs)??0)||(gameCount(a.stats.pitching.earnedRuns)??Infinity)-(gameCount(b.stats.pitching.earnedRuns)??Infinity)||a.person.id-b.person.id);
   add(t,bats[0],'batting',[['H','hits'],['HR','homeRuns'],['CI','rbi'],['C','runs'],['TB','totalBases']]);add(t,arms[0],'pitching',[['IP','inningsPitched'],['K','strikeOuts'],['H','hits'],['CL','earnedRuns'],['BB','baseOnBalls']]);
  }return section.children.length>1?section:null;
 }
 function baseballComparison(d,ts){
  if(!['Final','Live'].includes(d.gameData?.status?.abstractGameState)||ts.length!==2)return null;
  const section=E('section','','bg-compare-panel');section.setAttribute('aria-label','Estadísticas de equipos');const top=E('div','','bg-compare-head');top.append(teamMark(ts[0]),E('h3','Estadísticas de equipos'),teamMark(ts[1]));section.append(top);
  const rows=[['Carreras','batting','runs'],['Hits','batting','hits'],['Dobles','batting','doubles'],['Triples','batting','triples'],['Jonrones','batting','homeRuns'],['Carreras impulsadas','batting','rbi'],['Boletos recibidos','batting','baseOnBalls'],['Bases robadas','batting','stolenBases'],['Ponches de lanzadores','pitching','strikeOuts'],['Boletos concedidos','pitching','baseOnBalls'],['Carreras limpias permitidas','pitching','earnedRuns'],['Errores','linescore','errors']];
  for(const [label,group,key] of rows){const values=ts.map(t=>gameCount(group==='linescore'?d.liveData?.linescore?.teams?.[t.side]?.[key]:d.liveData?.boxscore?.teams?.[t.side]?.teamStats?.[group]?.[key]));if(values.every(v=>v===null))continue;
   const row=E('div','','bg-compare-row'),line=E('div','','bg-compare-values');line.append(E('strong',values[0]===null?'—':String(values[0])),E('span',label),E('strong',values[1]===null?'—':String(values[1])));row.append(line);
   const bars=E('div','','bg-compare-bars');bars.setAttribute('aria-hidden','true');if(values.every(v=>v!==null)){const sum=values[0]+values[1],ratio=sum?100*values[0]/sum:50;const left=E('span','','bg-compare-left'),right=E('span','','bg-compare-right');left.style.flexBasis=ratio+'%';right.style.flexBasis=(100-ratio)+'%';bars.append(left,right);}else bars.classList.add('bg-compare-no-data');row.append(bars);section.append(row);
  }return section.children.length>1?section:null;
 }
 function broadcastPanel(s){
  const section=E('section','','bg-broadcast');section.setAttribute('aria-label','Dónde ver el partido');section.append(E('h3','Dónde ver el partido'));
  const parts=new Map(),seen=new Set();
  for(const b of s.broadcasts??[]){const name=String(b.name||'').trim().slice(0,100),type=String(b.type||'').toUpperCase();if(!name||b.postGameShow)continue;const label=name==='MLB.TV'||/^(STREAMING|WEB|INTERNET)$/.test(type)?'Streaming':type==='TV'?'Televisión':/^(AM|FM|RADIO)$/.test(type)?'Radio':null;if(!label)continue;
   const lang=b.language==='es'?' · Español':b.language==='en'?' · Inglés':'',side=b.isNational?'':b.homeAway==='home'?' · Local':b.homeAway==='away'?' · Visitante':'',key=label+'|'+name.toLowerCase()+'|'+lang+side;if(seen.has(key))continue;seen.add(key);
   if(!parts.has(label))parts.set(label,[]);parts.get(label).push(name+lang+side);
  }
  const lines=E('dl');for(const [label,names] of parts){const row=E('div');row.append(E('dt',label),E('dd',names.join(' · ')));lines.append(row);}if(parts.size)section.append(lines);else section.append(E('p',s.broadcastLoading?'Consultando transmisiones…':'Sin canales confirmados por el proveedor.','bg-muted'));
  if(s.league==='lidom'&&Number.isInteger(s.pk)&&s.pk>0){const link=E('a','Consultar previa oficial de LIDOM ↗','bg-broadcast-link');link.href='https://lidom.com/estadisticas/juego/'+s.pk+'?ins=previa&sec=boxscore';link.target='_blank';link.rel='noopener noreferrer';section.append(link);}
  if(parts.size)section.append(E('p',(s.broadcastSource||'Fuente: MLB Stats API')+' · Disponibilidad según región, operador y suscripción.','bg-muted'));return section;
 }
 async function loadBroadcasts(s){
  if(!Number.isInteger(s.pk)||s.pk<1||s.broadcastLoading||s.broadcastsFetched)return;
  s.broadcastLoading=true;s.broadcastsFetched=true;const controller=new AbortController();s.historyRequests.add(controller);
  try{const data=await loadingAdapter(api+'/api/v1/schedule?gamePk='+s.pk+'&hydrate=broadcasts(all)',controller.signal);if(session!==s||controller.signal.aborted)return;
   const game=(data.dates??[]).flatMap(d=>d.games??[]).find(g=>g.gamePk===s.pk);s.broadcasts=Array.isArray(game?.broadcasts)?game.broadcasts:[];s.broadcastSource='Fuente: MLB Stats API';
  }catch{if(session!==s||controller.signal.aborted)return;s.broadcasts=[];}
  finally{s.historyRequests.delete(controller);s.broadcastLoading=false;if(session===s&&!controller.signal.aborted){if(!s.broadcasts?.length&&s.league==='mlb'){const rows=s.event?.competitions?.[0]?.geoBroadcasts??[];s.broadcasts=rows.map(x=>({name:x.media?.shortName,type:x.type?.shortName,language:x.lang,isNational:x.market?.type==='National'}));s.broadcastSource='Fuente: ESPN';}if(s.tab==='summary'&&!s.player)render(s);}}
 }
 function renderSummary(d,ts,s){
  const f=document.createDocumentFragment(), l=d.liveData?.linescore,gd=d.gameData??{},live=gd.status?.abstractGameState==='Live';
  f.append(broadcastPanel(s));const highlights=baseballHighlight(d,ts,s),comparison=baseballComparison(d,ts);if(highlights)f.append(highlights);if(comparison)f.append(comparison);
  if(l?.innings?.length){
   const ins=l.innings.filter(x=>Number.isInteger(x?.num)&&x.num>0).slice(0,40);
   f.append(tabTable('Marcador por entrada',['Equipo',...ins.map(x=>String(x.num)),'C','H','E'],ts.map(t=>{
    const total=l.teams?.[t.side]??{};
    return [teamMark(t),...ins.map(x=>i(x[t.side]?.runs)),i(total.runs),i(total.hits),i(total.errors)];
   })),E('p','C: carreras · H: hits · E: errores · —: sin dato','bg-muted'));
  }else f.append(E('p','El marcador por entradas aparecerá cuando la fuente publique datos.','bg-muted'));
  if(live&&l){
   const bits=[['Bolas',l.balls],['Strikes',l.strikes],['Outs',l.outs]];
   const bases=['first','second','third'];const labels=['1.ª','2.ª','3.ª'];
   const occupied=bases.filter(key=>l.offense?.[key]?.id).map(key=>labels[bases.indexOf(key)]);
   const count=E('div','','bg-stats');
   for(const [k,v] of bits)count.append(E('span',k+': '+i(v)));
   if(l.offense)count.append(E('span',occupied.length?'Corredores: '+occupied.join(', '):'Bases vacías'));
   f.append(count);
   const cur=d.liveData?.plays?.currentPlay?.matchup;
   if(cur?.batter?.fullName&&cur?.pitcher?.fullName)f.append(E('p','Al bate: '+cur.batter.fullName+' · Lanza: '+cur.pitcher.fullName));
  }
  const records=gd.status?.abstractGameState==='Final'?
   [['Ganador',d.liveData?.decisions?.winner],['Perdedor',d.liveData?.decisions?.loser],['Salvamento',d.liveData?.decisions?.save]]:
   ts.map(t=>['Abridor probable · '+(t.code||t.name),gd.probablePitchers?.[t.side]]);
  if(records.some(row=>row[1]?.fullName)){
   const stats=E('section','','bg-decisions');stats.append(E('h3','Pitcheo'));
   for(const [k,p] of records)if(p?.fullName)stats.append(pitchDecision(s,ts,p,k)||E('p',k+': '+p.fullName));
   f.append(stats);
  }
  const scoring=(d.liveData?.plays?.allPlays??[]).filter(x=>x.about?.isScoringPlay&&x.about?.isComplete&&x.result?.description).slice(-8).reverse();
  if(scoring.length){
   f.append(E('h3','Jugadas de anotación'));
   const list=E('ol','','bg-plays');for(const x of scoring){
    const item=E('li','','bg-run');item.append(E('strong',half(x.about)+' '+i(x.about.inning)+' · '+i(x.result.awayScore)+'–'+i(x.result.homeScore)),E('p',x.result.description));list.append(item);
   }f.append(list);
  }
  return f;
 }
 function half(a){return a?.isTopInning===true?'Alta':a?.isTopInning===false?'Baja':'Entrada';}
 function renderPlays(d,s){
  const f=document.createDocumentFragment(),list=E('ol','','bg-plays');
  const all=(d.liveData?.plays?.allPlays??[]).filter(p=>p.about?.isComplete===true&&p.result?.description);
  const plays=all.slice(s.showAllPlays?-500:-30).reverse();
  if(all.length>30){const toggle=E('button',s.showAllPlays?'Mostrar últimas 30':'Ver todas las jugadas','bg-btn');toggle.type='button';
   toggle.onclick=()=>{s.showAllPlays=!s.showAllPlays;render(s);body.querySelector('.bg-btn')?.focus();};f.append(toggle);}

  if(!plays.length){f.append(E('p','Aún no hay jugadas confirmadas para este partido.','bg-muted'));return f;}
  f.append(E('p',(s.showAllPlays?'':'Últimas ')+plays.length+' jugadas confirmadas. Las descripciones se muestran tal como llegan de la fuente.','bg-muted'));
  for(const p of plays){
   const a=p.about,r=p.result,li=E('li');
   if(a.isScoringPlay)li.classList.add('bg-run');
   li.append(E('strong',half(a)+' '+i(a.inning)+' · '+i(r.awayScore)+'–'+i(r.homeScore)),E('p',String(r.description).slice(0,450)));
   list.append(li);
  }
  f.append(list);return f;
 }
 function playerLink(s,t,x,from='box'){
  const key=t.side+':'+x.person.id;
  const text=x.person.fullName+(x.position?.abbreviation?' ('+x.position.abbreviation+')':'');
  if(!s||!Number.isInteger(x.person.id))return text;
  const btn=E('button',text,'bg-player-link');btn.type='button';btn.dataset.bgPlayer=key;
  btn.setAttribute('aria-label','Ver estadísticas de '+x.person.fullName);
  const game=()=>{s.player={side:t.side,id:x.person.id,key,from,tab:'game'};render(s,true);body.querySelector('.bg-player-back')?.focus();};
  btn.onclick=()=>{if(!window.SilverAthleteProfile?.open(s.league,{id:x.person.id,name:x.person.fullName,pos:x.position?.abbreviation,jersey:x.jerseyNumber,club:t.id,clubName:t.name,clubCode:t.code,game}))game();};
  return btn;
 }
 function addStatGroup(parent,title,source,keys){
  if(!source||!keys.some(([_,k])=>Object.hasOwn(source,k)))return false;
  const section=E('section','','bg-player-stats');section.append(E('h4',title));
  const dl=E('dl');
  for(const [label,key] of keys){
   const v=source[key];
   if(typeof v!=='string'&&typeof v!=='number')continue;
   const card=E('div');card.append(E('dt',label),E('dd',String(v)));dl.append(card);
  }
  section.append(dl);parent.append(section);return true;
 }
 function playerPortrait(s,t,x,size){
  const portrait=E('div','','bg-player-portrait'),face=E('div','','bg-player-face');
  face.append(E('span',x.person.fullName.trim().split(/\s+/).slice(0,2).map(v=>v[0]).join(''),'bg-player-monogram'));
  const id=x.person.id,photo=E('img');photo.alt='';photo.width=size;photo.height=size;photo.decoding='async';photo.hidden=true;
  const fallback='https://img.mlbstatic.com/mlb-photos/image/upload/w_180,q_auto:best/v1/people/'+id+'/headshot/67/current';
  const preferred=s.photos?.get(clubCode(t?.code)+':'+personKey(x.person.fullName));
  if(Number.isInteger(id)){
   photo.addEventListener('load',()=>{photo.hidden=false;});
   photo.addEventListener('error',()=>{if(photo.src!==fallback)photo.src=fallback;else photo.remove();});
   photo.src=preferred||fallback;face.append(photo);
  }
  portrait.append(face);
  const crest=badge(t,size>60?29:18);if(crest){crest.className='bg-player-crest';portrait.append(crest);}
  if(size<60)portrait.classList.add('bg-portrait-small');
  return portrait;
 }
 function playerCard(s,ts){
  const f=document.createDocumentFragment(),selected=s.player;
  const t=ts.find(x=>x.side===selected.side),p=s.data.liveData?.boxscore?.teams?.[selected.side]?.players?.['ID'+selected.id];
  const back=E('button',selected.from==='summary'?'‹ Volver al resumen':selected.from==='lineup'?'‹ Volver a la alineación':'‹ Volver a estadísticas','bg-btn bg-player-back');back.type='button';
  back.onclick=()=>{s.player=null;render(s,true);[...body.querySelectorAll('[data-bg-player]')].find(x=>x.dataset.bgPlayer===selected.key)?.focus();};f.append(back);
  if(!p?.person?.fullName){f.append(E('p','Todavía no hay estadísticas de este jugador.','bg-muted'));return f;}
  const top=E('div','','bg-player-head');
  top.append(playerPortrait(s,t,p,92),E('h3',p.person.fullName));
  const info=s.data.gameData?.players?.['ID'+selected.id]??{};
  const jersey=p.jerseyNumber||info.primaryNumber;
  top.append(E('p',[jersey?'#'+jersey:'',p.position?.abbreviation,t?.code].filter(Boolean).join(' / '),'bg-muted'));
  const follow=window.SilverLeagueFavorites?.playerButton(s.league,{id:String(p.person.id),club:String(t.id),name:p.person.fullName});if(follow)top.append(follow);
  const playerTabs=E('nav','','bg-player-tabs');playerTabs.setAttribute('aria-label','Detalles del jugador');
  for(const [id,label] of Object.entries({game:'Este juego',season:'Temporada',history:'Historial',info:'Info'})){
   const btn=E('button',label,'bg-btn');btn.type='button';btn.dataset.bgPlayerTab=id;
   btn.setAttribute('aria-pressed',String(selected.tab===id));
   btn.onclick=()=>{selected.tab=id;render(s);body.querySelector('[data-bg-player-tab="'+id+'"]')?.focus();if(id==='history')loadHistory(s,selected);};
   playerTabs.append(btn);
  }
  const lineup=officialBattingLineup(s.data.liveData?.boxscore?.teams?.[selected.side]);
  const order=lineup.find(x=>x.player.person.id===selected.id)?.order;
  if(order!=null)top.append(E('p','Orden al bate: '+Math.floor(order/100)+(order%100?' · sustituto':''),'bg-muted'));
  f.append(top,priorityStats(p,s.data),playerTabs);
  if(selected.tab==='info'){
   addStatGroup(f,'Perfil',{place:[info.birthCity,info.birthCountry].filter(Boolean).join(', ')||null,height:info.height,bats:info.batSide?.description,throws:info.pitchHand?.description},
     [['Lugar de nacimiento','place'],['Estatura','height'],['Batea','bats'],['Lanza','throws']]);
   return f;
  }
  if(selected.tab==='history'){
   const h=s.histories?.get(selected.key);
   if(!h||h.loading)f.append(E('p','Consultando el historial…','bg-muted'));
   else if(h.failed)f.append(E('p','No se pudo consultar el historial. Vuelve a tocar Historial para reintentar.','bg-muted'));
   else if(!h.entries.length)f.append(E('p','No hay juegos anteriores publicados para este jugador y esta liga.','bg-muted'));
   else for(const group of ['hitting','pitching']){
    const lines=h.entries.filter(y=>y.group===group).slice(0,10);
    if(lines.length)f.append(tabTable(group==='hitting'?'Últimos juegos de serie regular · Bateo':'Últimos juegos de serie regular · Pitcheo',group==='hitting'?['Fecha','Rival','VB','H','HR','CI']:['Fecha','Rival','IP','H','CL','K'],lines.map(({row})=>[row.date,row.opponent?.name||'—',...(group==='hitting'?[i(row.stat?.atBats),i(row.stat?.hits),i(row.stat?.homeRuns),i(row.stat?.rbi)]:[String(row.stat?.inningsPitched??'—'),i(row.stat?.hits),i(row.stat?.earnedRuns),i(row.stat?.strikeOuts)])])));
   }
   return f;
  }
  const b=[['Veces al bate','atBats'],['Hits','hits'],['Carreras','runs'],['Impulsadas','rbi'],['Jonrones','homeRuns'],['Bases robadas','stolenBases'],['Boletos','baseOnBalls'],['Ponches','strikeOuts']];
  const m=[['Entradas','inningsPitched'],['Hits','hits'],['Carreras limpias','earnedRuns'],['Ponches','strikeOuts'],['Boletos','baseOnBalls'],['Pitcheos','numberOfPitches']];
  const batting=Object.hasOwn(p.stats?.batting??{},'plateAppearances'),pitching=Object.hasOwn(p.stats?.pitching??{},'inningsPitched');
  if(selected.tab==='game'){
   if(batting)addStatGroup(f,'En este juego · Bateo',p.stats.batting,b);
   if(pitching)addStatGroup(f,'En este juego · Pitcheo',p.stats.pitching,m);
   if(!batting&&!pitching)f.append(E('p','Sin actuación registrada en este juego.','bg-muted'));
   return f;
  }
  if((p.seasonStats?.batting?.plateAppearances??0)>0)
   addStatGroup(f,'Temporada · Bateo',{...p.seasonStats.batting,avg:performance(p,'avg'),ops:officialOps(p.seasonStats.batting)},[['AVG','avg'],['Turnos al bate (VB)','atBats'],['OBP','obp'],['SLG','slg'],['Jonrones','homeRuns'],['Impulsadas','rbi'],['OPS','ops']]);
  if((p.seasonStats?.pitching?.gamesPitched??0)>0)
   addStatGroup(f,'Temporada · Pitcheo',p.seasonStats.pitching,[['Efectividad','era'],['WHIP','whip'],['Entradas','inningsPitched'],['Juegos ganados','wins'],['Salvamentos','saves'],['Ponches','strikeOuts']]);
  return f;
 }
 async function loadHistory(s,selected){
  s.histories??=new Map();const prior=s.histories.get(selected.key);if(prior&&!prior.failed)return;
  const row=s.data.liveData?.boxscore?.teams?.[selected.side]?.players?.['ID'+selected.id];
  const groups=Object.hasOwn(row?.stats?.pitching??{},'inningsPitched')||row?.position?.abbreviation==='P'?'pitching':'hitting';
  const matchDate=s.data.gameData?.datetime?.officialDate??s.date;
  const season=String(s.data.gameData?.game?.season??s.data.gameData?.season??'');
  const seasonYear=/^\d{4}$/.test(season)?season:matchDate?.slice(0,4);
  if(!/^\d{4}$/.test(seasonYear||'')||!dvalid(matchDate)||!Number.isInteger(selected.id)){s.histories.set(selected.key,{failed:true});render(s);return;}
  const c=new AbortController();s.historyRequests.add(c);s.histories.set(selected.key,{loading:true});
  try{
   const q=new URLSearchParams({stats:'gameLog',group:groups,season:seasonYear,sportId:s.league==='lidom'?'17':'1',limit:'100',gameType:'R'});
   const d=await loadingAdapter(api+'/api/v1/people/'+selected.id+'/stats?'+q,c.signal);
   const lidIds=new Set(Object.keys(lidNames).map(Number));
   const entries=(d.stats??[]).flatMap(set=>{
    const group=set.group?.displayName;
    if(!['hitting','pitching'].includes(group)||set.type?.displayName!=='gameLog')return [];
    return (set.splits??[]).filter(row=>dvalid(row.date)&&row.date<matchDate&&(s.league==='mlb'?(row.sport?.id??1)===1:row.league?.id===131||(lidIds.has(row.team?.id)&&lidIds.has(row.opponent?.id)))).map(row=>({group,row}));
   }).sort((a,b)=>b.row.date.localeCompare(a.row.date)).slice(0,20);
   s.histories.set(selected.key,{entries});
  }catch{s.histories.set(selected.key,{failed:true});}
  finally{s.historyRequests.delete(c);if(session===s&&s.player===selected&&selected.tab==='history')render(s);}
 }
 function renderLineup(d,ts,s){
  const fragment=document.createDocumentFragment(),grid=E('div','','bg-lineup-grid');grid.classList.add('bg-lineup-single');
  const selector=E('nav','','bg-team-tabs');selector.setAttribute('aria-label','Equipo de la alineación');
  if(!ts.some(t=>t.side===s.boxSide))s.boxSide=ts[0]?.side;
  for(const t of ts){const b=E('button','','bg-btn');b.type='button';b.dataset.bgLineupSide=t.side;b.append(teamMark({...t,code:t.name||t.code}));b.setAttribute('aria-pressed',String(t.side===s.boxSide));b.onclick=()=>{s.boxSide=t.side;render(s);body.querySelector('[data-bg-lineup-side="'+t.side+'"]')?.focus();};selector.append(b);}
  fragment.append(selector,grid);
  for(const t of ts.filter(t=>t.side===s.boxSide)){
   const section=E('section','','bg-lineup-team');
   const heading=E('h3');heading.append(teamMark({...t,code:t.name||t.code}));
   section.append(heading,E('p',t.side==='away'?'Visitante':'Local','bg-muted'));
   const box=d.liveData?.boxscore?.teams?.[t.side];
   const actual=box?.pitchers?.[0],probable=d.gameData?.probablePitchers?.[t.side];
   const arm=Number.isInteger(actual)?box?.players?.['ID'+actual]:Number.isInteger(probable?.id)?box?.players?.['ID'+probable.id]:null;
   const pitcher=E('div','','bg-lineup-arm');pitcher.append(E('span',Number.isInteger(actual)?'Lanzador abridor':'Abridor probable','bg-muted'));
   if(arm?.person?.fullName){
    pitcher.append(playerLink(s,t,arm,'lineup'));
    const era=performance(arm,'era');if(era!=='—')pitcher.append(E('span','ERA '+era,'bg-decision-era'));
   }else if(probable?.fullName)pitcher.append(E('strong',probable.fullName));
   else pitcher.append(E('p','Por anunciar','bg-muted'));
   section.append(pitcher);
   const lineup=officialBattingLineup(box);
   const list=E('ol','','bg-lineup-list');
   const starter=lineup.filter(x=>x.order!==null&&x.order%100===0);
   const changes=lineup.filter(x=>x.order!==null&&x.order%100>0);
   for(const {player,order} of starter){
    const pos=Math.floor(order/100),li=E('li');li.value=pos;
    const mark=battingOrderMark(order),profile=d.gameData?.players?.['ID'+player.person.id];
    const hand={R:'Derecho',L:'Zurdo',S:'Ambidiestro'}[profile?.batSide?.code];
    const role=player.allPositions?.[0]?.abbreviation||player.position?.abbreviation;
    const startersRow={...player,position:{abbreviation:role}};
    li.append(mark,playerLink(s,t,startersRow,'lineup'),E('small',hand||'','bg-muted'));
    list.append(li);
   }
   section.append(E('h4',starter.length===9?'Orden inicial al bate':'Orden al bate'));
   if(starter.length)section.append(list);
   if(starter.length!==9)section.append(E('p','La fuente aún no muestra los nueve puestos de la alineación.','bg-muted'));
   if(changes.length){
    const sub=E('ul','','bg-lineup-list');for(const {player,order} of changes){
     const li=E('li');li.append(battingOrderMark(order),playerLink(s,t,player,'lineup'));sub.append(li);
    }section.append(E('h4','Sustituciones por puesto'),sub);
   }
   grid.append(section);
  }
  return fragment;
 }
 function addBoxNotes(sheet,box){
  const names={BATTING:'Notas de bateo',FIELDING:'Defensa',BASERUNNING:'Corridos de bases'};
  const labels={HR:'Jonrones',TB:'Bases totales',RBI:'Carreras impulsadas','2-out RBI':'Impulsadas con dos outs','Runners left in scoring position, 2 out':'Corredores en posición de anotar dejados con dos outs','Team RISP':'Con corredores en posición de anotar','Team LOB':'Corredores dejados en base',GIDP:'Rodados para doble matanza',E:'Errores',DP:'Dobles matanzas','Outfield assists':'Asistencias de los jardineros'};
  for(const group of box?.info??[]){
   const entries=(group.fieldList??[]).filter(x=>typeof x.value==='string'&&x.value.trim()&&typeof x.label==='string');
   if(!names[group.title]||!entries.length)continue;
   const section=E('section','','bg-box-detail');section.append(E('h4',names[group.title]));
   const list=E('dl');for(const x of entries.slice(0,16)){
    const item=E('div');item.append(E('dt',(labels[x.label]??x.label).slice(0,100)),E('dd',x.value.slice(0,450)));list.append(item);
   }section.append(list);sheet.append(section);
  }
 }
 function renderBox(d,ts,s){
  const f=document.createDocumentFragment(),live=d.liveData;
  const selector=E('nav','','bg-team-tabs');selector.setAttribute('aria-label','Equipo de las estadísticas');
  for(const t of ts){
   const b=E('button','','bg-btn');b.type='button';b.dataset.bgSide=t.side;b.append(teamMark({...t,code:t.name||t.code}));
   b.setAttribute('aria-pressed',String(t.side===s.boxSide));
   b.onclick=()=>{s.boxSide=t.side;render(s);body.querySelector('[data-bg-side="'+t.side+'"]')?.focus();};selector.append(b);
  }f.append(selector);
  for(const t of ts.filter(t=>t.side===s.boxSide)){
   const box=live?.boxscore?.teams?.[t.side],sheet=E('section','','bg-box-sheet');
   const bats=battingRows(live,t,s),pitch=pitchingRows(live,t,s);
   const totals=box?.teamStats?.batting,arms=box?.teamStats?.pitching;
   if(bats.length&&Number.isInteger(totals?.atBats))bats.push(['—','Totales','—',i(totals.atBats),i(totals.runs),i(totals.hits),i(totals.rbi),i(totals.baseOnBalls),i(totals.strikeOuts),'—']);
   if(bats.length)sheet.append(tabTable('Bateo',['Orden','Jugador','AVG','VB','C','H','CI','BB','K','OPS'],bats),E('p','AVG y OPS: '+statScope(d)+' · VB y demás conteos: este partido · * sustituto','bg-box-note'));
   addBoxNotes(sheet,box);
   if(pitch.length&&/^\d+\.[012]$/.test(String(arms?.inningsPitched)))pitch.push(['Totales',String(arms.inningsPitched),i(arms.hits),i(arms.runs),i(arms.earnedRuns),i(arms.baseOnBalls),i(arms.strikeOuts),i(arms.homeRuns),'—']);
   if(pitch.length)sheet.append(tabTable('Pitcheo',['Lanzador','IP','H','C','CL','BB','K','HR','ERA'],pitch),E('p','ERA: '+statScope(d)+' · CL: carreras limpias · G: ganador · P: perdedor · SV: salvamento','bg-box-note'));
   if(!bats.length&&!pitch.length)sheet.append(E('p','La alineación oficial aún no está disponible.','bg-box-note'));
   f.append(sheet);
  }
  return f;
 }
 let dlg,head,hero,body,tabs,note,refresh,score,media,close,session=null;
 const labels={summary:'Resumen',lineup:'Alineación',box:'Estadísticas',plays:'Jugadas'};
 function build(){
  if(dlg)return;
  dlg=E('dialog','','bg-modal');dlg.setAttribute('aria-labelledby','bg-title');
  const top=E('header','','bg-top');close=E('button','‹','bg-btn bg-close');close.type='button';close.autofocus=true;close.setAttribute('aria-label','Cerrar ficha');
  close.onclick=()=>{if(session?.player){session.player=null;render(session,true);}else dlg.close();};
  head=E('h2','Ficha del partido','bg-sr');head.id='bg-title';
  score=E('div','','bg-score-pill');top.append(close,head,score);
  hero=E('div','','bg-hero');note=E('p','','bg-muted bg-sync');note.setAttribute('role','status');
  refresh=E('button','Actualizar','bg-btn');refresh.type='button';refresh.onclick=()=>request(session,true);
  tabs=E('nav','','bg-tabs');tabs.setAttribute('aria-label','Vista del partido');
  for(const [id,label] of Object.entries(labels)){const b=E('button',label,'bg-btn');b.type='button';b.dataset.bgTab=id;
   b.onclick=()=>{if(!session)return;session.tab=id;session.player=null;render(session,true);};tabs.append(b);}
  body=E('div','','bg-body');media=E('section','','bg-media');media.hidden=true;
  const rail=E('div','','bg-rail');rail.append(top,tabs);const tools=E('div','','bg-tools');tools.append(note,refresh);
  dlg.append(rail,hero,tools,media,body);
  dlg.addEventListener('close',()=>{const x=session;session=null;if(x){clearTimeout(x.timer);x.controller?.abort();x.portraitAbort?.abort();x.mediaAbort?.abort();for(const c of x.historyRequests)c.abort();clearMedia();if(x.returnTo?.isConnected)x.returnTo.focus();}});
  document.addEventListener('visibilitychange',()=>{if(!session)return;clearTimeout(session.timer);if(!document.hidden)request(session);});
  window.addEventListener('silver-route',()=>{if(dlg.open)dlg.close();});
  document.body.append(dlg);
 }
 function clearMedia(){media.replaceChildren();media.hidden=true;}
 function render(s,reset=false){
  if(session!==s||!s.data)return;
  const d=s.data,gd=d.gameData??{},l=d.liveData?.linescore,ts=teams(d,s.league),state=stateName(gd.status);
  const phase=state==='En vivo'&&l?.currentInning?' · '+({Top:'Alta',Bottom:'Baja',Middle:'Mitad',End:'Fin'}[l.inningHalf]||'Entrada')+' '+l.currentInning:'';
  const teamsInScore=ts.map(t=>{
   const tile=E('span','','bg-score-side bg-score-'+t.side),img=badge(t,29);
   if(img)tile.append(img);
   tile.append(E('strong',['Live','Final'].includes(gd.status?.abstractGameState)?i(l?.teams?.[t.side]?.runs):'—'));
   tile.setAttribute('aria-label',t.name||t.code||'Equipo');return tile;
  });
  score.replaceChildren(teamsInScore[0],E('span',state+phase,'bg-state'),teamsInScore[1]);
  const metadata=E('p',[ts.map(t=>t.name).filter(Boolean).join(' vs. '),gd.venue?.name,fmtDay(gd.datetime?.dateTime)].filter(Boolean).join(' · '),'bg-muted');
  hero.replaceChildren(metadata);hero.hidden=!!s.player;
  if(!s.player&&window.SilverTeamProfile){const links=E('div','','bg-team-profile-links');for(const t of ts){if(!t.id)continue;const btn=E('button','','bg-btn');btn.type='button';btn.append(teamMark(t));btn.setAttribute('aria-label','Ver ficha de '+t.name);btn.onclick=()=>window.SilverTeamProfile.open(s.league,{id:t.id,code:t.code,name:t.name,logo:t.logo});links.append(btn);}if(links.children.length)hero.append(links);}
  if(!s.player&&window.SilverLeagueFavorites){const follows=E('div','','bg-follow-teams');for(const t of ts){const follow=window.SilverLeagueFavorites.teamButton(s.league,{id:t.id,abbreviation:t.code});if(follow){follow.setAttribute('aria-label','Seguir o dejar de seguir '+t.name);follows.append(follow);}}if(follows.children.length)hero.append(follows);}
  head.textContent=(ts[0].code&&ts[1].code)?ts[0].code+' vs. '+ts[1].code:'Ficha del partido';
  tabs.hidden=!!s.player;close.setAttribute('aria-label',s.player?'Volver al partido':'Cerrar ficha');
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.bgTab===s.tab));
  const displayMedia=!s.player&&s.tab==='summary'&&media.children.length>0;
  if(!displayMedia&&!media.hidden){
   for(const el of media.querySelectorAll('video'))el.pause();
   for(const el of media.querySelectorAll('details'))el.open=false;
  }
  media.hidden=!displayMedia;
  body.replaceChildren(s.player?playerCard(s,ts):s.tab==='plays'?renderPlays(d,s):s.tab==='box'?renderBox(d,ts,s):s.tab==='lineup'?renderLineup(d,ts,s):renderSummary(d,ts,s));
  if(reset)dlg.scrollTop=0;
 }
 async function loadMedia(s){
  if(s.startedMedia)return;
  const g=s.data?.gameData;if(!g||!s.pk)return;
  if(s.league==='lidom'){
   if(stateName(g.status)!=='Final')return;
   s.startedMedia=true;
   const recap=window.SilverGameRecap?.('lidom',g.datetime?.officialDate??s.date,g.teams?.home?.id,g.teams?.away?.id);
   if(recap){media.append(recap);media.hidden=!!s.player||s.tab!=='summary';}return;
  }
  s.startedMedia=true;
  const c=new AbortController();s.mediaAbort=c;
  try{
   const x=await loadingAdapter(api+'/api/v1/game/'+s.pk+'/content',c.signal);
   if(session!==s||c.signal.aborted)return;
   const list=E('div','','bg-clips'), ids=new Set();
   for(const clip of x.highlights?.highlights?.items??[]){
    if(ids.size>=3)break;
    const source=clip.playbacks?.find(v=>v.name==='mp4Avc'&&/^https:\/\/mlb-cuts-diamond\.mlb\.com\/FORGE\/[\w./-]+\.mp4$/.test(v.url));
    if(!source||ids.has(source.url))continue;ids.add(source.url);
    const details=E('details','','bg-clip'),caption=E('summary');
    const thumb=clip.image?.cuts?.find(v=>v.width===320&&/^https:\/\/img\.mlbstatic\.com\//.test(v.src))??clip.image?.cuts?.find(v=>/^https:\/\/img\.mlbstatic\.com\//.test(v.src));
    const still=E('span','','bg-clip-thumb');if(thumb){const img=E('img');img.alt='';img.src=thumb.src;img.loading='lazy';still.append(img);}
    still.append(E('span','▶','bg-play-icon'));caption.append(still,E('span',String(clip.title||clip.headline||'Jugadas destacadas').slice(0,110)));details.append(caption);
    details.addEventListener('toggle',()=>{
     const old=details.querySelector('video');if(!details.open){old?.pause();return;}
     if(old)return;
     const video=E('video');video.controls=true;video.playsInline=true;video.preload='metadata';video.src=source.url;
     video.addEventListener('error',()=>{video.remove();if(!details.querySelector('p'))details.append(E('p','Video no disponible.','bg-muted'));},{once:true});details.append(video);
    });
    list.append(details);
   }
   if(ids.size)media.append(E('h3','Clips · MLB'),list);
   const story=x.editorial?.recap?.mlb;
   if(typeof story?.headline==='string'){
    const card=E('article','','bg-story');card.append(E('span','Crónica · MLB','bg-muted'),E('h3',story.headline.slice(0,190)));
    if(typeof story.blurb==='string')card.append(E('p',story.blurb.slice(0,260)));
    media.append(card);
   }
   media.hidden=!!s.player||s.tab!=='summary'||!media.children.length;
  }catch{/* Official media is optional. */}
 }
 const final=s=>/^(Final|Cancelado|Pospuesto)$/.test(stateName(s.data?.gameData?.status));
 function schedule(s){
  clearTimeout(s.timer);
  if(session===s&&dlg.open&&!document.hidden&&!final(s))s.timer=setTimeout(()=>request(s),timerMs);
 }
 async function request(s,manual=false){
  if(!s||session!==s||s.busy||document.hidden||(!manual&&final(s)))return;
  s.busy=true;clearTimeout(s.timer);refresh.disabled=true;
  const controller=new AbortController();s.controller=controller;
  if(!s.data)note.textContent='Consultando el partido…';
  try{
   if(!s.pk){
    const date=s.date;if(!dvalid(date))throw Error('Fecha no válida.');
    const at=new Date(date+'T12:00:00Z');
    const next=new Date(+at+86400000).toISOString().slice(0,10);
    const q=new URLSearchParams({sportId:'1',startDate:date,endDate:next,hydrate:'team'});
    s.pk=matchMLB(await loadingAdapter(api+'/api/v1/schedule?'+q,controller.signal),s.event);
    if(!s.pk)throw Error('El partido no pudo vincularse de forma inequívoca.');
   }
   if(!Number.isInteger(s.pk)||s.pk<1)throw Error('Identificador no válido.');
   const data=await loadingAdapter(api+'/api/v1.1/game/'+s.pk+'/feed/live',controller.signal);
   if(session!==s||controller.signal.aborted)return;
   if(!data?.gameData?.status||!data?.gameData?.teams?.home||Number(data.gamePk)!==s.pk||(s.league==='lidom'&&![data.gameData?.teams?.home?.id,data.gameData?.teams?.away?.id].every(id=>id in lidNames)))throw Error('Datos incompletos.');
   s.data=data;loadBroadcasts(s);render(s);loadMedia(s);
   note.textContent='Consultado a las '+clock.format(Date.now())+' RD'+(final(s)?'.':' · Se actualiza cada 20 s mientras esté abierta.');
  }catch{
   if(session===s&&!controller.signal.aborted){
    note.textContent=s.data?'Sin conexión con la fuente. Se mantiene la última lectura.':'No se pudo consultar la ficha completa. Puedes reintentar o volver al marcador.';
   }
  }finally{if(session===s){s.busy=false;refresh.disabled=false;schedule(s);}}
 }
 function open(league,input,date,returnTo){
  if(!['lidom','mlb'].includes(league))return;
  build();
  if(session){clearTimeout(session.timer);session.controller?.abort();session.portraitAbort?.abort();session.mediaAbort?.abort();for(const c of session.historyRequests)c.abort();}
  const event=league==='mlb'?input:null, pk=league==='lidom'&&Number.isInteger(input?.gamePk)?input.gamePk:null;
  const ts=league==='lidom'?['away','home'].map(k=>input?.teams?.[k]?.team):pairsFromEspn(input);
  const titles=ts.map(t=>lidNames[t?.id]||t?.displayName||t?.name||t?.abbreviation).filter(Boolean);
  session={league,event,date,pk,returnTo,tab:'summary',busy:false,boxSide:'away',historyRequests:new Set()};
  head.textContent=titles.length===2?titles.join(' vs. '):'Ficha del partido';
  hero.replaceChildren();score.replaceChildren();body.replaceChildren();clearMedia();tabs.hidden=false;hero.hidden=false;note.textContent='';
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.bgTab==='summary'));
  if(!dlg.open)dlg.showModal();
  request(session,true);getMLBPortraits(session);
 }
 window.SilverBaseballGame={open};
})();
