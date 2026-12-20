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
  const shell=E('div','','bg-table-wrap');shell.tabIndex=0;shell.setAttribute('role','region');shell.setAttribute('aria-label',title);
  const table=E('table','','bg-table'),thead=E('thead'),tr=E('tr'),tbody=E('tbody');
  table.append(E('caption',title));for(const h of headers){const n=E('th',h);n.scope='col';tr.append(n)} thead.append(tr);table.append(thead);
  for(const row of rows){const r=E('tr');row.forEach((c,k)=>{const n=E(k?'td':'th',typeof c==='string'?c:'');if(typeof c!=='string'&&c)n.append(c);if(!k)n.scope='row';r.append(n)});tbody.append(r)}
  table.append(tbody);shell.append(table);return shell;
 }
 function teams(data,league){
  return ['away','home'].map(side=>{
   const t=data.gameData?.teams?.[side]??{};
   return {side,id:t.id,name:league==='lidom'?(lidNames[t.id]||t.name):t.name,code:league==='lidom'?(lidCodes[t.id]||t.abbreviation):t.abbreviation,
    logo:league==='lidom'&&lidNames[t.id]?'equipo-lidom-'+t.id+'.svg':league==='mlb'&&Number.isInteger(t.id)?'https://www.mlbstatic.com/team-logos/'+t.id+'.svg':''};
  });
 }
 function pitchingRows(live,t,s){
  const box=live?.boxscore?.teams?.[t.side];
  return (box?.pitchers??[]).map(id=>box.players?.['ID'+id]).filter(x=>x?.person?.fullName&&x.stats?.pitching?.inningsPitched!=null)
   .map(x=>{const p=x.stats.pitching;return [playerLink(s,t,x),String(p.inningsPitched),i(p.hits),i(p.runs),i(p.earnedRuns),i(p.baseOnBalls),i(p.strikeOuts),i(p.numberOfPitches)];});
 }
 function battingRows(live,t,s){
  const b=live?.boxscore?.teams?.[t.side];
  const ids=(b?.batters?.length?b.batters:b?.battingOrder)??[];
  return ids.map(id=>b.players?.['ID'+id]).filter(x=>x?.person?.fullName)
   .map(x=>{const v=x.stats?.batting??{};return [playerLink(s,t,x),i(v.atBats),i(v.runs),i(v.hits),i(v.rbi),i(v.baseOnBalls),i(v.strikeOuts)];});
 }
 function renderSummary(d,ts){
  const f=document.createDocumentFragment(), l=d.liveData?.linescore,gd=d.gameData??{},live=gd.status?.abstractGameState==='Live';
  if(l?.innings?.length){
   const ins=l.innings.filter(x=>Number.isInteger(x?.num)&&x.num>0).slice(0,40);
   f.append(tabTable('Marcador por entrada',['Equipo',...ins.map(x=>String(x.num)),'C','H','E'],ts.map(t=>{
    const total=l.teams?.[t.side]??{};
    return [t.code||t.name,...ins.map(x=>i(x[t.side]?.runs)),i(total.runs),i(total.hits),i(total.errors)];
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
   const stats=E('div','','bg-stats');
   for(const [k,p] of records)if(p?.fullName)stats.append(E('span',k+': '+p.fullName));
   f.append(stats);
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
 function playerLink(s,t,x){
  const key=t.side+':'+x.person.id;
  const text=x.person.fullName+(x.position?.abbreviation?' · '+x.position.abbreviation:'');
  if(!s||!Number.isInteger(x.person.id))return text;
  const btn=E('button',text,'bg-player-link');btn.type='button';btn.dataset.bgPlayer=key;
  btn.setAttribute('aria-label','Ver estadísticas de '+x.person.fullName);
  btn.onclick=()=>{s.player={side:t.side,id:x.person.id,key};render(s);body.querySelector('.bg-player-back')?.focus();};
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
 function playerCard(s,ts){
  const f=document.createDocumentFragment(),selected=s.player;
  const t=ts.find(x=>x.side===selected.side),p=s.data.liveData?.boxscore?.teams?.[selected.side]?.players?.['ID'+selected.id];
  const back=E('button','‹ Volver a alineaciones','bg-btn bg-player-back');back.type='button';
  back.onclick=()=>{s.player=null;render(s);[...body.querySelectorAll('[data-bg-player]')].find(x=>x.dataset.bgPlayer===selected.key)?.focus();};f.append(back);
  if(!p?.person?.fullName){f.append(E('p','Todavía no hay estadísticas de este jugador.','bg-muted'));return f;}
  const top=E('div','','bg-player-head'),portrait=E('div','','bg-player-portrait');
  portrait.append(E('span',p.person.fullName.trim().split(/\s+/).slice(0,2).map(v=>v[0]).join(''),'bg-player-monogram'));
  const photo=E('img');photo.alt='';photo.width=72;photo.height=72;photo.decoding='async';photo.hidden=true;
  const fallback='https://img.mlbstatic.com/mlb-photos/image/upload/w_180,q_auto:best/v1/people/'+selected.id+'/headshot/67/current';
  const preferred=s.photos?.get(clubCode(t?.code)+':'+personKey(p.person.fullName));
  photo.addEventListener('load',()=>{photo.hidden=false;});
  photo.addEventListener('error',()=>{if(photo.src!==fallback)photo.src=fallback;else photo.remove();});
  photo.src=preferred||fallback;
  portrait.append(photo);top.append(portrait);
  const names=E('div');names.append(E('h3',p.person.fullName));
  const byline=E('p','','bg-muted');
  if(t?.logo){const crest=E('img');crest.src=t.logo;crest.alt='';crest.width=22;crest.height=22;
   crest.addEventListener('error',()=>crest.remove(),{once:true});byline.append(crest);}
  byline.append(E('span',[t?.name,p.jerseyNumber?'#'+p.jerseyNumber:'',p.position?.abbreviation].filter(Boolean).join(' · ')));
  names.append(byline);top.append(names);f.append(top);
  const b=[['Veces al bate','atBats'],['Hits','hits'],['Carreras','runs'],['Impulsadas','rbi'],['Jonrones','homeRuns'],['Bases robadas','stolenBases'],['Boletos','baseOnBalls'],['Ponches','strikeOuts']];
  const m=[['Entradas','inningsPitched'],['Hits','hits'],['Carreras limpias','earnedRuns'],['Ponches','strikeOuts'],['Boletos','baseOnBalls'],['Pitcheos','numberOfPitches']];
  const batting=Object.hasOwn(p.stats?.batting??{},'plateAppearances'),pitching=Object.hasOwn(p.stats?.pitching??{},'inningsPitched');
  if(batting)addStatGroup(f,'En este juego · Bateo',p.stats.batting,b);
  if(pitching)addStatGroup(f,'En este juego · Pitcheo',p.stats.pitching,m);
  if(!batting&&!pitching)f.append(E('p','Sin actuación registrada en este juego.','bg-muted'));
  if((p.seasonStats?.batting?.plateAppearances??0)>0)
   addStatGroup(f,'Temporada · Bateo',p.seasonStats.batting,[['AVG','avg'],['OBP','obp'],['SLG','slg'],['OPS','ops'],['Jonrones','homeRuns'],['Impulsadas','rbi']]);
  if((p.seasonStats?.pitching?.gamesPitched??0)>0)
   addStatGroup(f,'Temporada · Pitcheo',p.seasonStats.pitching,[['Efectividad','era'],['WHIP','whip'],['Entradas','inningsPitched'],['Juegos ganados','wins'],['Salvamentos','saves'],['Ponches','strikeOuts']]);
  return f;
 }
 function renderBox(d,ts,s){
  const f=document.createDocumentFragment(),live=d.liveData;
  for(const t of ts){
   const bats=battingRows(live,t,s),pitch=pitchingRows(live,t,s);
   f.append(E('h3',t.name||t.code||'Equipo'));
   if(bats.length)f.append(tabTable('Bateo',['Jugador','VB','C','H','CI','BB','SO'],bats));
   if(pitch.length)f.append(tabTable('Pitcheo',['Lanzador','IP','H','C','CL','BB','SO','Pitcheos'],pitch));
   if(!bats.length&&!pitch.length)f.append(E('p','La alineación oficial aún no está disponible.','bg-muted'));
  }
  if(ts.some(t=>battingRows(live,t).length||pitchingRows(live,t).length))
   f.append(E('p','VB: veces al bate · CI: carreras impulsadas · IP: entradas lanzadas · CL: carreras limpias · BB: boletos · SO: ponches.','bg-muted'));
  return f;
 }
 let dlg,head,hero,body,tabs,note,refresh,session=null;
 const labels={summary:'Resumen',plays:'Jugada a jugada',box:'Alineaciones'};
 function build(){
  if(dlg)return;
  dlg=E('dialog','','bg-modal');dlg.setAttribute('aria-labelledby','bg-title');
  const top=E('header','','bg-top'),close=E('button','Cerrar ×','bg-btn');close.type='button';close.autofocus=true;close.onclick=()=>dlg.close();
  head=E('h2','Ficha del partido');head.id='bg-title';top.append(head,close);
  hero=E('div','','bg-hero');note=E('p','','bg-muted bg-sync');note.setAttribute('role','status');
  refresh=E('button','Actualizar','bg-btn');refresh.type='button';refresh.onclick=()=>request(session,true);
  tabs=E('nav','','bg-tabs');tabs.setAttribute('aria-label','Vista del partido');
  for(const [id,label] of Object.entries(labels)){const b=E('button',label,'bg-btn');b.type='button';b.dataset.bgTab=id;
   b.onclick=()=>{if(!session)return;session.tab=id;session.player=null;render(session);};tabs.append(b);}
  body=E('div','','bg-body');dlg.append(top,hero,tabs,refresh,note,body);
  dlg.addEventListener('close',()=>{const x=session;session=null;if(x){clearTimeout(x.timer);x.controller?.abort();x.portraitAbort?.abort();if(x.returnTo?.isConnected)x.returnTo.focus();}});
  document.addEventListener('visibilitychange',()=>{if(!session)return;clearTimeout(session.timer);if(!document.hidden)request(session);});
  window.addEventListener('hashchange',()=>{if(dlg.open)dlg.close();});
  document.body.append(dlg);
 }
 function render(s){
  if(session!==s||!s.data)return;
  const d=s.data,gd=d.gameData??{},l=d.liveData?.linescore,ts=teams(d,s.league);
  const row=E('div','','bg-score');
  for(const t of ts){
   const tile=E('div','','bg-team');
   if(t.logo){const image=E('img');image.src=t.logo;image.alt='';image.width=42;image.height=42;image.addEventListener('error',()=>image.remove(),{once:true});tile.append(image);}
   tile.append(E('span',t.name||t.code||'Equipo'),E('strong',['Live','Final'].includes(gd.status?.abstractGameState)?i(l?.teams?.[t.side]?.runs):'—'));row.append(tile);
  }
  const state=stateName(gd.status);
  const phase=state==='En vivo'&&l?.currentInning?' · '+({Top:'Alta',Bottom:'Baja',Middle:'Mitad',End:'Fin de la entrada'}[l.inningHalf]||'Entrada')+' '+l.currentInning:'';
  hero.replaceChildren(E('p',(s.league==='lidom'?'LIDOM':'MLB')+' · '+state+phase,'bg-state'),row,E('p',[gd.venue?.name,fmtDay(gd.datetime?.dateTime)].filter(Boolean).join(' · '),'bg-muted'));
  head.textContent=(ts[0].code&&ts[1].code)?ts[0].code+' vs. '+ts[1].code:'Ficha del partido';
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.bgTab===s.tab));
  body.replaceChildren(s.tab==='plays'?renderPlays(d,s):s.tab==='box'?(s.player?playerCard(s,ts):renderBox(d,ts,s)):renderSummary(d,ts));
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
   s.data=data;render(s);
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
  if(session){clearTimeout(session.timer);session.controller?.abort();session.portraitAbort?.abort();}
  const event=league==='mlb'?input:null, pk=league==='lidom'&&Number.isInteger(input?.gamePk)?input.gamePk:null;
  const ts=league==='lidom'?['away','home'].map(k=>input?.teams?.[k]?.team):pairsFromEspn(input);
  const titles=ts.map(t=>lidNames[t?.id]||t?.displayName||t?.name||t?.abbreviation).filter(Boolean);
  session={league,event,date,pk,returnTo,tab:'summary',busy:false};
  head.textContent=titles.length===2?titles.join(' vs. '):'Ficha del partido';
  hero.replaceChildren();body.replaceChildren();note.textContent='';
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.bgTab==='summary'));
  if(!dlg.open)dlg.showModal();
  request(session,true);getMLBPortraits(session);
 }
 window.SilverBaseballGame={open};
})();
