'use strict';
(()=>{
 const root=document.getElementById('pronostico');if(!root)return;
 const mk=(tag,t='',cls='')=>{const e=document.createElement(tag);if(t)e.textContent=t;if(cls)e.className=cls;return e};
 const tidy=s=>String(s??'').replace(/\s+/g,' ').trim();
 const key=s=>tidy(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const text=e=>e?tidy([...e.childNodes].map(n=>n.nodeName==='BR'?' · ':n.textContent||'').join(' ')):'';
 const hitPattern=/\b(\d{1,3}(?:[.,]\d+)?)\s*%/u;
 function hitBadge(value){
   const m=String(value??'').match(hitPattern);if(!m)return null;
   const n=Number(m[1].replace(',','.'));if(!Number.isFinite(n)||n<0||n>100)return null;
   const badge=mk('span','','ss-fp-hit');
   badge.dataset.level=n>=90?'high':n>=80?'mid':'low';
   badge.setAttribute('aria-label',m[1]+' por ciento de acierto histórico');
   badge.append(mk('span','','ss-fp-hit-dot'),mk('span',m[1]+'%'));return badge;
 }
 function addCardBadge(heading,badge){
   for(const child of [heading,...heading.querySelectorAll('strong')]){
     for(const node of child.childNodes)if(node.nodeType===3)node.textContent=node.textContent.replace(/(?:[🟢🟡🟠🔴⚪]\s*|\s*·\s*\d{1,3}(?:[.,]\d+)?\s*% histórico\b)/gu,'');
   }
   heading.append(badge);
 }
 const group=new Map(),links=[],ids=new Map(),teamCache=new Map();
 const aliases={SAS:'sa',GSW:'gs',NYK:'ny',NOP:'no',UTA:'utah',WSH:'was'};
 const away=code=>aliases[code]||code.toLowerCase();
 const photoRx=/^https:\/\/(?:a\.espncdn\.com\/i\/headshots\/nba\/players\/full\/|cdn\.nba\.com\/headshots\/nba\/latest\/\d+x\d+\/)(\d+)\.png$/;
 for(const table of root.querySelectorAll('table')){
   const head=[...table.querySelectorAll(':scope > thead > tr:first-child > th')].map(c=>tidy(c.textContent));
   const nameCol=head.findIndex(h=>h.includes('Jugador'));
   const j1=head.indexOf('J1'),plus=head.indexOf('A favor'),minus=head.indexOf('En contra');
   if(nameCol<0||j1<0||plus<0||minus<0)continue;
   const market=tidy(table.closest('.forecast-market')?.querySelector('h3')?.textContent);
   for(const row of table.querySelectorAll(':scope > tbody > tr')){
     const cells=[...row.children],cell=cells[nameCol],label=cell?.querySelector('.forecast-label');if(!label)continue;
     const tag=[...label.children].find(e=>e.tagName==='SPAN'&&!e.classList.contains('forecast-face')&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.includes(' · ')));
     const parts=tag&&[...tag.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').split(' · ').map(tidy);
     if(!parts||parts.length<2||!/^[A-Z]{2,4}$/.test(parts[1]))continue;
     const name=parts[0],code=parts[1],id=key(name);
     const photo=[...cell.querySelectorAll('img')].map(i=>i.getAttribute('src')).find(s=>photoRx.test(s||''));
     const profile=group.get(id)||{name,code,photo,markets:[]};
     const embedded=cell.querySelector('img.forecast-pro-photo')?.getAttribute('srcset')?.split(' ')[0];
     if(embedded?.startsWith('data:image/'))profile.localPhoto=embedded;
     if(!profile.photo)profile.photo=photo;
     const data={market,line:text(cells[nameCol+1]),odds:text(cells[head.indexOf('Cuota')]),l5:text(cells[head.indexOf('Últ. 5')]),l10:text(cells[head.indexOf('Últ. 10')]),margin:text(cells[head.findIndex(x=>x.startsWith('Margen'))]),hit:text(cells[head.findIndex(x=>x.includes('acierto histórico'))]),pro:text(cells[plus]),con:text(cells[minus]),proExtra:'',conExtra:'',games:Array.from({length:10},(_,i)=>text(cells[j1+i])).filter(Boolean)};
     profile.markets.push(data);group.set(id,profile);if(photo)ids.set(photo.match(photoRx)[1],profile);
     links.push({target:label,profile,data});
   }
 }
 // A milestone card may have a different provider ID or no betting-market row.
 // Resolve by verified displayed name + team, and retain its five real values.
 const milestoneLinks=new Map();
 for(const h of root.querySelectorAll('.sf9-milestone-card h4')){
   const name=tidy(h.querySelector('.sf9-player-name')?.textContent).replace(/^\d+\.\s*/, '');
   const code=tidy(h.querySelector('.sf9-team-name')?.textContent);
   const parent=h.closest('.forecast-market');
   const title=tidy(parent?.querySelector('h3')?.textContent);
   const match=title.match(/(\d+)\s+(puntos|rebotes|asistencias)/i);
   if(!name||!code||!match)continue;
   const id=key(name);let profile=group.get(id);
   if(profile&&profile.code!==code)continue;
   const image=h.querySelector('img.sf9-portrait'),photo=image?.getAttribute('src'),local=image?.getAttribute('srcset')?.split(' ')[0];
   if(!profile){profile={name,code,photo,markets:[]};group.set(id,profile);}
   if(!profile.photo&&photo)profile.photo=photo;
   if(local?.startsWith('data:image/'))profile.localPhoto=local;
   if(photo&&photoRx.test(photo))ids.set(photo.match(photoRx)[1],profile);
   const threshold=Number(match[1]), metric=match[2].toLowerCase();
   const games=[...h.querySelectorAll('.sf9-chip')].map(chip=>({value:tidy(chip.textContent),hit:chip.classList.contains('hit')}));
   if(!games.length)continue;
   const count=games.filter(g=>g.hit).length;
   const avg=tidy(h.querySelector('.sf9-mean')?.textContent).replace(/^Prom\.\s*/, '');
   const data={market:title,kind:'milestone',threshold,metric,line:threshold+' '+metric+' o más',l5:count+'/'+games.length,hit:Math.round(count/games.length*100)+'%',avg,games:games.map(g=>g.value+' '+(g.hit?'✅':'❌'))};
   profile.markets.push(data);milestoneLinks.set(h,{profile,data});
 }
 if(!group.size)return;
 const dialog=mk('dialog','','ss-forecast-player');dialog.setAttribute('aria-labelledby','ss-forecast-player-name');document.body.append(dialog);
 let last=null,revision=0;
 dialog.addEventListener('close',()=>{revision++;last?.focus({preventScroll:true});});
 const deck=mk('div','','ss-fp-body');
 const teamInfo=code=>{try{return NBAFeed.team(code)||NBAFeed.team(away(code));}catch{return null}};
 const espnId=profile=>{const t=teamInfo(profile.code);if(!t?.id)return Promise.resolve(null);
   if(!teamCache.has(t.id))teamCache.set(t.id,fetch('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/teams/'+t.id+'/roster',{credentials:'omit',signal:AbortSignal.timeout(7000)}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(r=>(r.athletes||[]).flatMap(x=>x.items||[x])).catch(e=>{teamCache.delete(t.id);throw e}));
   return teamCache.get(t.id).then(roster=>{const matches=roster.filter(a=>[a.displayName,a.fullName].some(s=>key(s)===key(profile.name)));return matches.length===1&&/^\d+$/.test(String(matches[0].id))?matches[0]:null});
 };
 const statsBox=(caption,value)=>{const b=mk('div');b.append(mk('dt',caption),mk('dd',value||'No disponible'));return b};
 const fallbackPhoto=(profile)=>{const initials=mk('span',profile.name.split(/\s+/).slice(0,2).map(s=>s[0]).join(''),'ss-fp-initials');
   const cell=mk('div','','ss-fp-photo');cell.append(initials);
   function put(src){if(!src)return;const img=mk('img');img.alt='';img.decoding='async';img.referrerPolicy='no-referrer';img.onload=()=>{initials.hidden=true;img.hidden=false};img.onerror=()=>img.remove();img.hidden=true;img.src=src;cell.append(img);}
   put(profile.localPhoto||profile.photo);return {cell,put};
 };
 function details(data){
   const sec=mk('section','','ss-fp-section'),h=mk('h3',data.market||'Línea del pronóstico');sec.append(h,mk('p',data.line,'ss-fp-line'));
   if(data.kind==='milestone'){
     const dl=mk('dl','','ss-fp-stats');
     dl.append(statsBox('Meta alcanzada',data.l5),statsBox('Promedio últimos 5',data.avg));
     const badge=hitBadge(data.hit);
     if(badge){const stat=statsBox('Cumplimiento histórico','');stat.lastElementChild.replaceChildren(badge);dl.append(stat);}
     const list=mk('ol','','ss-fp-games');list.append(...data.games.map((value,i)=>mk('li','J'+(i+1)+' · '+value)));
     sec.append(dl,mk('h4','Últimos cinco partidos disputados'),list);
     return sec;
   }
   const dl=mk('dl','','ss-fp-stats');
   [[ 'Cuota al corte',data.odds],['Últimos 5',data.l5],['Últimos 10',data.l10],['Margen',data.margin]].forEach(([k,v])=>{if(v)dl.append(statsBox(k,v));});
   const badge=hitBadge(data.hit);
   if(badge){const stat=statsBox('Acierto histórico','');stat.lastElementChild.replaceChildren(badge);dl.append(stat);}sec.append(dl);
   const reasons=mk('div','','ss-fp-reasons');
   for(const [label,value,cls] of [['A favor',data.pro,'sf18-pro'],['En contra',data.con,'sf18-con']]){
     const b=mk('section','',cls);b.append(mk('h4',label),mk('p',value||'Sin nota en el pronóstico.'));const extra=label==='A favor'?data.proExtra:data.conExtra;const detail=extra?.startsWith(value)?extra.slice(value.length).trim():extra;if(detail)b.append(mk('p',detail));reasons.append(b);
   }sec.append(reasons);
   const bar=mk('div','','ss-fp-range');bar.setAttribute('aria-label','Partidos del corte');bar.setAttribute('role','group');
   const list=mk('ol','','ss-fp-games'),range=[5,10].map(n=>{const b=mk('button','Últimos '+n);b.type='button';b.onclick=()=>draw(n);bar.append(b);return {n,b};});
   function draw(n){for(const o of range)o.b.setAttribute('aria-pressed',String(o.n===n));list.replaceChildren(...data.games.slice(0,n).map(s=>mk('li',s)));}draw(10);
   sec.append(mk('h4','Partidos analizados al corte'),bar,list);return sec;
 }
 const fmt=new Intl.NumberFormat('es-DO',{maximumFractionDigits:1});
 const num=v=>Number.isFinite(v)?fmt.format(v):'No disponible';
 function open(profile,active,btn){
   last=btn;const seq=++revision;
   const top=mk('div','','ss-fp-top');top.append(mk('span','SILVER SPORT · PRONÓSTICO'));
   const close=mk('button','Cerrar ficha');close.type='button';close.onclick=()=>{if(typeof dialog.close==='function')dialog.close();else{dialog.removeAttribute('open');revision++;last?.focus({preventScroll:true});}};top.append(close);
   const hero=mk('header','','ss-fp-hero'),p=fallbackPhoto(profile),who=mk('div'),name=mk('h2',profile.name);name.id='ss-forecast-player-name';
   const t=teamInfo(profile.code),team=mk('p',t?.displayName||profile.code),jersey=mk('p','Dorsal: consultando…');
   const logo=mk('img');logo.alt='';logo.className='ss-fp-club';logo.src='https://a.espncdn.com/i/teamlogos/nba/500/'+away(profile.code)+'.png';logo.onerror=()=>logo.remove();
   who.append(name,team,jersey);hero.append(p.cell,who,logo);
   const season=mk('section','','ss-fp-section');season.append(mk('h3','Promedios de temporada'),mk('p','Consultando estadísticas de temporada…'));
   const record=mk('div');record.append(mk('h3','Historial y análisis del pronóstico','ss-fp-caption'));
   const ordered=active?[active,...profile.markets.filter(m=>m!==active)]:profile.markets;
   for(const m of ordered)record.append(details(m));
   deck.replaceChildren(top,hero,season,record);dialog.replaceChildren(deck);if(typeof dialog.showModal==='function'){if(!dialog.open)dialog.showModal();}else dialog.setAttribute('open','');dialog.scrollTop=0;close.focus({preventScroll:true});
   function showMissing(){if(seq!==revision||!dialog.open)return;jersey.textContent='Dorsal no verificado';season.lastElementChild.textContent='No pude verificar los promedios de temporada. Los partidos del pronóstico siguen disponibles abajo.';}
   espnId(profile).then(a=>{
     if(seq!==revision||!dialog.open)return;
     if(!a){showMissing();return;}
     const full=window.SilverAthleteProfile?.button('nba',{id:a.id,name:profile.name,club:t?.id,clubName:t?.displayName,clubCode:profile.code,source:'espn'},'Perfil completo · ESPN y Game Log');if(full)who.append(full);
     const j=String(a.jersey??'');jersey.textContent=[/^\d{1,2}$/.test(j)?'#'+j:'Dorsal no verificado',a.position?.displayName||''].filter(Boolean).join(' · ');
     if(!profile.photo)p.put('https://a.espncdn.com/i/headshots/nba/players/full/'+a.id+'.png');
     return NBAFeed.playerHistory(a.id).then(v=>{
       if(seq!==revision||!dialog.open)return;
       const stats=mk('dl','','ss-fp-stats');for(const [caption,x,pct] of [['Puntos',v.stats.puntos],['Rebotes',v.stats.rebotes],['Asistencias',v.stats.asistencias],['Tiros de campo',v.stats.fg,true]])stats.append(statsBox(caption,num(x)+(pct&&Number.isFinite(x)?'%':'')));
       season.replaceChildren(mk('h3','Promedios de temporada · '+v.season),stats);
     });
   }).catch(()=>{
     if(seq!==revision||!dialog.open)return;
     if(jersey.textContent.endsWith('consultando…'))jersey.textContent='Dorsal no verificado';
     season.lastElementChild.textContent='Los promedios de temporada no están disponibles ahora. El análisis del pronóstico sigue abajo.';
   });
 }
 const matchup=(e)=>e?.querySelector('[data-match-order]')?.dataset.matchOrder;
 function teamHistorical(h){
   const article=h.closest('.forecast-market'),market=text(article?.querySelector('h3')),match=matchup(h);
   if(!article||!match)return '';
   const line=text(h).replace(/[🟢🟡🟠🔴⚪]/gu,'').trim();
   for(const row of article.querySelectorAll('table > tbody > tr')){
     const cells=[...row.children];if(matchup(cells[0])!==match)continue;
     if(market==='Totales de juego completo'&&line.includes(text(cells[1]))&&['Más','Menos'].some(v=>line.includes(v)&&text(cells[2]).includes(v)))return text(cells[5]);
     if(market==='Hándicap'){
       const side=text(cells[1]).match(/\b[A-Z]{2,4} [+-]\d+(?:\.\d+)?/u)?.[0];
       if(side&&line.includes(side))return text(cells[7]);
     }
   }
   return '';
 }
 for(const h of root.querySelectorAll('.sf17-detail > h4.forecast-label,.sf17-detail > p.forecast-label')){
   const historic=text(h).match(/\b\d{1,3}(?:[.,]\d+)?\s*% histórico\b/u)?.[0];
   const badge=hitBadge(historic);if(badge)addCardBadge(h,badge);
 }
 for(const h of root.querySelectorAll('.sf18-review-card h4, .sf17-detail h4, p.forecast-label, tr[data-ranking-state] td > .forecast-label, .sf9-milestone-card h4, .sf9-favorite-card h4.forecast-label')){
   if(h.closest('.sf18-review-card')){
     const badge=hitBadge(teamHistorical(h));if(badge)addCardBadge(h,badge);
   }
   const direct=milestoneLinks.get(h);
   if(direct){links.push({target:h,...direct});continue;}
   const cardName=tidy(h.querySelector('.sf9-player-name')?.textContent).replace(/^\d+\.\s*/,'');
   const cardTeam=h.querySelector('img.sf9-club')?.getAttribute('alt');
   const nameProfile=cardName?group.get(key(cardName)):null;
   const photoId=[...h.querySelectorAll('img')].map(i=>i.getAttribute('src')?.match(photoRx)?.[1]).find(id=>ids.has(id));
   const profile=nameProfile&&(!cardTeam||cardTeam===nameProfile.code)?nameProfile:photoId?ids.get(photoId):null;
   if(!profile)continue;
   const local=h.querySelector('img.sf9-portrait,img.forecast-pro-photo')?.getAttribute('srcset')?.split(' ')[0];
   if(local?.startsWith('data:image/'))profile.localPhoto=local;
   const market=tidy(h.closest('.sf9-pair')?.querySelector('h4')?.textContent||h.closest('.forecast-market')?.querySelector('h3')?.textContent);
   const meta=h.closest('.sf9-pair')?.querySelector('h4')?.textContent.match(/(\d+)\+\s*(PTS|REB|AST)/);
   const metric=meta?{PTS:'puntos',REB:'rebotes',AST:'asistencias'}[meta[2]]:null;
   const selection=(meta&&profile.markets.find(m=>m.kind==='milestone'&&m.threshold===Number(meta[1])&&m.metric===metric))||profile.markets.find(m=>m.market===market)||profile.markets.find(m=>{const line=m.line.match(/(?:Más|Menos) [0-9.]+ [A-Z0-9]+/u)?.[0];return line&&text(h).includes(line);});
   if(selection&&h.closest('.sf18-review-card')){const card=h.closest('.sf18-review-card');selection.proExtra=text(card.querySelector('.sf18-pro p'));selection.conExtra=text(card.querySelector('.sf18-con p'));}
   if(h.closest('.sf18-review-card')&&!h.querySelector('.ss-fp-hit')){
     const badge=hitBadge(selection?.hit);if(badge)addCardBadge(h,badge);
   }
   links.push({target:h,profile,data:selection});
 }
 for(const {target,profile,data} of links){
   const b=mk('button','','ss-fp-open');b.type='button';b.setAttribute('aria-label','Ver ficha de '+profile.name+(data?.market?' · '+data.market:''));
   b.setAttribute('aria-haspopup','dialog');
   if(/^(?:H[34]|P)$/.test(target.tagName)){b.append(...target.childNodes);target.append(b);}else{target.replaceWith(b);b.append(target);}
   b.onclick=()=>open(profile,data,b);
 }
})();
;(()=>{
 const root=document.getElementById('pronostico');
 if(!root||!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const headings=[...root.querySelectorAll('.sf17-head h2,.sf9-title h3,.sf9-pair>h4')];
 const timers=new WeakMap();
 for(const title of headings){
  const label=title.textContent.trim();if(!label)continue;
  title.setAttribute('aria-label',label);
  const f=document.createDocumentFragment();let i=0;
  for(const [idx,word] of label.split(/\s+/).entries()){
   if(idx)f.append(document.createTextNode(' '));
   const w=document.createElement('span');w.className='sf10-word';w.setAttribute('aria-hidden','true');
   for(const glyph of [...word]){
    const c=document.createElement('span');c.className='sf10-letter';c.style.setProperty('--i',String(i++));c.textContent=glyph;w.append(c);
   }
   f.append(w);
  }title.replaceChildren(f);
 }
 function play(title){
  clearTimeout(timers.get(title));title.classList.remove('sf10-wave-playing');
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   title.classList.add('sf10-wave-playing');
   timers.set(title,setTimeout(()=>title.classList.remove('sf10-wave-playing'),1800));
  }));
 }
 const observer=new IntersectionObserver(entries=>{
  for(const {isIntersecting,target} of entries)if(isIntersecting)play(target);
 },{threshold:.2});
 headings.forEach(title=>{observer.observe(title);title.addEventListener('pointerenter',()=>{if(matchMedia('(hover: hover)').matches&&!title.classList.contains('sf10-wave-playing'))play(title);});});
})();

;(()=>{const r=document.getElementById('pronostico');if(!r)return;function fallback(im){if(!(im instanceof HTMLImageElement)||!im.matches('.forecast-pro-photo,.sf9-portrait'))return;const box=im.closest('h4,th,.sf18-review-card')||im.parentElement;const name=box?.querySelector('.sf9-player-name')?.textContent||box?.querySelector('.forecast-label span:not(.forecast-face)')?.textContent||'';const initials=name.replace(/^\d+\.\s*/, '').split(' · ')[0].trim().split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join('').toUpperCase();const b=document.createElement('span');b.className=im.classList.contains('sf9-portrait')?'sf9-portrait sf9-photo-fallback':'forecast-pro-photo sf9-photo-fallback';b.textContent=initials||'—';b.setAttribute('aria-label','Foto no disponible');im.replaceWith(b)}r.addEventListener('error',e=>fallback(e.target),true);for(const im of r.querySelectorAll('img.forecast-pro-photo,img.sf9-portrait'))if(im.complete&&!im.naturalWidth)fallback(im)})();
