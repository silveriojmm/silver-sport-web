'use strict';
const SilverPlayerHistory=(()=>{
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 const day=new Intl.DateTimeFormat('es-DO',{year:'numeric',month:'short',day:'numeric',timeZone:'America/Santo_Domingo'});
 const number=new Intl.NumberFormat('es-DO',{maximumFractionDigits:1});
 const sheet=el('dialog',null,'gameSheet playerHistory');sheet.setAttribute('aria-labelledby','playerHistoryName');
 document.body.append(sheet);
 let revision=0, parent=null, player=null, scroll=0;
 const back=()=>{if(history.state?.ssPlayer)history.back();else sheet.close();};
 sheet.addEventListener('cancel',e=>{e.preventDefault();back()});
 sheet.addEventListener('close',()=>{
   revision++;
   if(parent?.open){
    const target=parent.querySelector('[data-ficha-player="'+player?.id+'"]')||parent.querySelector('#backGame');
    target?.focus({preventScroll:true});
    parent.scrollTop=scroll;
   }
 });
 window.addEventListener('popstate',()=>{if(sheet.open&&!history.state?.ssPlayer)sheet.close();});
 function open(p,game){
  if(sheet.open||!/^\d+$/.test(p.id)||!game.open)return;
  parent=game;player=p;scroll=game.scrollTop;
  history.pushState({...history.state,ssPlayer:true},'',location.href);
  const inner=el('div',null,'gameInner'),top=el('div',null,'gameTop');
  const close=el('button','Volver al partido');close.type='button';close.addEventListener('click',back);
  top.append(close,el('strong','SILVER SPORT · NBA'));inner.append(top);
  const header=el('header',null,'playerHero'),poster=el('div',null,'playerHeroPoster');
  const aliases={gsw:'gs',nyk:'ny',nop:'no',sas:'sa',uta:'utah',wsh:'was'};
  const abbr=String(p.clubCode||'').toLowerCase(),safeCode=aliases[abbr]||abbr;
  const logoFallback=/^[a-z0-9]{2,5}$/.test(safeCode)?'https://a.espncdn.com/i/teamlogos/nba/500/'+safeCode+'.png':'';
  let logoUrl=logoFallback;
  try{const u=new URL(p.clubLogo);if(u.protocol==='https:'&&!u.username&&!u.password&&u.hostname==='a.espncdn.com')logoUrl=u.href;}catch{}
  let teamLogo;
  if(logoUrl){const logo=el('img',null,'playerHeroClubMark');logo.alt='';logo.decoding='async';logo.referrerPolicy='no-referrer';
   logo.onerror=()=>{if(logoFallback&&logo.src!==logoFallback)logo.src=logoFallback;else logo.remove();};logo.src=logoUrl;teamLogo=logo;}
  const fallback=el('span',p.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join(''),'playerHeroInitials');
  fallback.setAttribute('aria-hidden','true');poster.append(fallback);
  const photo=el('img');photo.alt='';photo.width=350;photo.height=254;photo.decoding='async';photo.referrerPolicy='no-referrer';photo.hidden=true;
  photo.onload=()=>{fallback.hidden=true;photo.hidden=false;};
  photo.src='https://a.espncdn.com/i/headshots/nba/players/full/'+p.id+'.png';poster.append(photo);
  const profile=el('div',null,'playerHeroInfo'),name=el('h2',p.name);
  name.id='playerHistoryName';
  const titleRow=el('div',null,'playerHeroTitle');titleRow.append(name);if(teamLogo)profile.append(teamLogo);
  profile.append(el('span','PERFIL DEL JUGADOR','eyebrow'),titleRow,el('p',[p.clubName,/^\d{1,2}$/.test(p.jersey)?'#'+p.jersey:null,p.position].filter(Boolean).join(' · ')));
  const follow=window.SilverNBAFavorites?.playerButton(p);if(follow)profile.append(follow);
  header.append(poster,profile);inner.append(header);
  const content=el('section');inner.append(content);sheet.replaceChildren(inner);sheet.showModal();sheet.scrollTop=0;
  close.focus({preventScroll:true});
  function retrieve(){
   const seq=++revision, status=el('p','Cargando últimos partidos…','notice');
   status.setAttribute('role','status');content.replaceChildren(status);
   NBAFeed.playerHistory(p.id,p.exclude).then(({season,stats,rows})=>{
    if(seq!==revision||!sheet.open)return;
    const overview=el('section',null,'seasonCard'),bar=el('h3','Temporada regular '+season),grid=el('dl',null,'seasonGrid');
    for(const [caption,value,percent] of [['Puntos',stats.puntos],['Rebotes',stats.rebotes],['Asistencias',stats.asistencias],['Tiros de campo',stats.fg,true]]){
      const box=el('div');box.append(el('dt',caption),el('dd',Number.isFinite(value)?number.format(value)+(percent?'%':''):'–'));grid.append(box);
    }
    overview.append(bar,grid);
    if(!rows.length){status.textContent='No hay partidos jugados con datos disponibles en esta temporada.';content.replaceChildren(overview,status);return;}
    let count=5;
    const controls=el('div',null,'split historyControls'),heading=el('h3'),range=el('div',null,'range');
    range.setAttribute('aria-label','Cantidad de partidos');const rangeButtons=[];
    for(const [n,label] of [[5,'Últimos 5'],[10,'Últimos 10'],[Infinity,'Todos']]){
      const button=el('button',label);button.type='button';button.dataset.count=String(n);button.disabled=n===10&&rows.length<=5;
      button.addEventListener('click',()=>{count=n;draw()});rangeButtons.push(button);range.append(button);
    }
    controls.append(heading,range);
    const detail=el('div');content.replaceChildren(overview,controls,detail);
    const fields=[['Resultado',r=>[r.result,r.score].filter(Boolean).join(' ')||null],['MIN',r=>r.mins],['PTS',r=>r.stats.puntos],['REB',r=>r.stats.rebotes],['AST',r=>r.stats.asistencias],['PRA',r=>['puntos','rebotes','asistencias'].every(k=>Number.isFinite(r.stats[k]))?r.stats.puntos+r.stats.rebotes+r.stats.asistencias:null],['3PM',r=>r.stats.triples],['ROB',r=>r.stats.robos],['TAP',r=>r.stats.tapones],['PÉR',r=>r.stats.perdidas],['TC',r=>r.fg],['TL',r=>r.ft]];
    function draw(){
      const games=rows.slice(0,count);
      heading.textContent=count===Infinity?'Partidos de la temporada · '+games.length:'Últimos '+games.length+(games.length===1?' partido':' partidos')+' de la temporada';
      rangeButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.count===String(count))));
      const avg=key=>{const values=games.map(r=>r.stats[key]).filter(Number.isFinite);return values.length?number.format(values.reduce((a,b)=>a+b,0)/values.length):'–';};
      const summary=el('p','Por partido: '+avg('puntos')+' pts · '+avg('rebotes')+' reb · '+avg('asistencias')+' ast','matchClock');
      const wrap=el('div',null,'statsWrap'),table=el('table'),head=el('thead'),body=el('tbody'),tr=el('tr');
      wrap.tabIndex=0;wrap.setAttribute('aria-label','Estadísticas por partido; desliza para ver más');
      for(const title of ['Fecha / rival',...fields.map(([k])=>k)]){const th=el('th',title);th.scope='col';tr.append(th);}
      head.append(tr);
      for(const game of games){
        const row=el('tr'),cell=el('th',day.format(game.date)+' · '+(game.away?game.label.replace('@','@ '):'vs '+game.label));
        cell.scope='row';row.append(cell);
        for(const [,read] of fields)row.append(el('td',read(game)??'–'));
        body.append(row);
      }
      table.append(head,body);wrap.append(table);
      const note=el('p','PRA = puntos + rebotes + asistencias. Desliza para ver triples, robos, tapones y tiros.','notice');
      detail.replaceChildren(summary,wrap,note);
    }
    draw();
   }).catch(()=>{
    if(seq!==revision||!sheet.open)return;
    status.textContent='No pude cargar el historial. Puedes reintentarlo.';
    const retry=el('button','Reintentar');retry.type='button';retry.addEventListener('click',retrieve);content.append(retry);
   });
  }
  retrieve();
 }
 return {open};
})();
