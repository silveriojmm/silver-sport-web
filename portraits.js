const Portraits=(()=>{
 const base='https://a.espncdn.com/i/',routes={nba:'basketball/nba',mlb:'baseball/mlb',nhl:'hockey/nhl'},cache=new Map();
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const teams=l=>l==='nba'?NBA_TEAMS:SILVER_TEAMS[l];
 const team=(l,id)=>teams(l).find(t=>String(t.id)===String(id)||t.abbreviation===id);
 function logo(l,t){
 const img=new Image();img.alt='';img.className='clubMark';img.onerror=()=>img.remove();
 if(t?.abbreviation)img.src=base+'teamlogos/'+l+'/500/'+t.abbreviation.toLowerCase()+'.png';
 else img.hidden=true;return img
 }
 function score(h,l,a,b){if(!h)return;h.prepend(logo(l,team(l,a)));h.append(logo(l,team(l,b)))}
 function roster(l,id){
 const k=l+id,old=cache.get(k);if(old&&Date.now()<old.until)return old.promise;
 const row={until:Date.now()+600000};cache.set(k,row);
 row.promise=fetch('https://site.api.espn.com/apis/site/v2/sports/'+routes[l]+'/teams/'+id+'/roster',{credentials:'omit',signal:AbortSignal.timeout(8000)}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>(data.athletes||[]).flatMap(a=>a.items||[a]).map(a=>({a,id}))).catch(()=>{row.until=Date.now()+60000;return []});return row.promise
 }
 function player(host,l,name,away,home,hint,box,example){
 if(!name)return;
 const chip=document.createElement('span'),face=document.createElement('span'),caption=document.createElement('span'),initials=name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
 chip.className='playerChip';face.className='playerPhoto';caption.className='clubName';face.textContent=initials;chip.append(face,caption);host.prepend(chip);
 function club(id){const t=team(l,id);if(t){caption.replaceChildren(logo(l,t),document.createTextNode(t.displayName))}else caption.textContent='Equipo por confirmar'}
 club(hint);
 function paint({a,id}){club(id);if(!/^\d+$/.test(a.id))return;
 const img=new Image();img.alt=name;img.decoding='async';img.onload=()=>face.replaceChildren(img);
 img.src=a.headshot?.href?.startsWith('https://')?a.headshot.href:base+'headshots/'+l+'/players/full/'+a.id+'.png'}
 if(l==='nba'&&['stephcurry','stephencurry','wardellstephencurry'].includes(norm(name))){
 const curry=box?.boxscore?.players?.find(t=>t.statistics?.some(g=>g.athletes?.some(r=>String(r.athlete?.id)==='3975')));
 return paint({a:{id:3975},id:curry?.team?.id||hint||[away,home].find(id=>team(l,id)?.abbreviation==='GS')})}
 if(example)return paint({a:{id:example},id:hint});
 const rows=(box?.boxscore?.players||[]).flatMap(t=>(t.statistics||[]).flatMap(g=>(g.athletes||[]).map(p=>({a:p.athlete,id:t.team?.id}))));
 const find=list=>[...new Map(list.filter(r=>r.a?.id&&[r.a.displayName,r.a.fullName,r.a.shortName].some(n=>n&&norm(n)===norm(name))).map(r=>[r.a.id,r])).values()];
 const match=find(rows);if(match.length===1)return paint(match[0]);
 if(rows.length&&box.header?.competitions?.[0]?.status?.type?.completed)return;
 Promise.all([away,home].map(id=>roster(l,id))).then(values=>{const result=find(values.flat());if(result.length===1)paint(result[0])})
 }
 return {score,player}
})();
