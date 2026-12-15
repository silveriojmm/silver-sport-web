'use strict';
const SilverChatQuery=(()=>{
 const words={
   puntos:'puntos',punto:'puntos',pts:'puntos',rebotes:'rebotes',rebote:'rebotes',reb:'rebotes',
   asistencias:'asistencias',asistencia:'asistencias',ast:'asistencias',triples:'triples',triple:'triples','3pm':'triples',
   robos:'robos',robo:'robos',tapones:'tapones',tapon:'tapones',perdidas:'perdidas',perdida:'perdidas',
   pra:'pra',combinados:'pra',pr:'pr',pa:'pa',ra:'ra'
 };
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 function parse(value){
  let s=String(value).slice(0,160).replace(/[¿?¡!]/g,'').trim();
  if(!s)return null;
  s=s.replace(/puntos\s*(?:\+|,|y)\s*rebotes\s*(?:\+|,?\s*y)\s*asistencias/ig,'PRA')
    .replace(/puntos\s*(?:\+|y)\s*rebotes/ig,'PR').replace(/puntos\s*(?:\+|y)\s*asistencias/ig,'PA')
    .replace(/rebotes\s*(?:\+|y)\s*asistencias/ig,'RA');
  const n=Number(s.match(/(?:ú|u)ltimos?\s+(5|10)\b/i)?.[1]||10);
  s=s.replace(/(?:\s+(?:en\s+)?(?:sus\s+|los\s+)?(?:ú|u)ltimos?\s+(?:5|10)(?:\s+(?:partidos|juegos))?)(?=\s+(?:vs\.?|contra)\b|$)/i,'').trim();
  const parts=s.split(/\s+(?:vs\.?|contra)\s+/iu);
  if(parts.length>2)return null;
  s=parts[0].replace(/^(?:(?:dame|mu[eé]strame)\s+(?:tus?\s+|los\s+)?|¿|oye\s+)*/i,'');
  const favorite=/^(?:favoritos?|top|mejores)(?:\s+(?:para|al?))?\s+/i.test(s);
  if(favorite)s=s.replace(/^(?:favoritos?|top|mejores)(?:\s+(?:para|al?))?\s+/i,'');
  else {
   s=s.replace(/^cu[aá]ntas\s+veces\s+/i,'');
   s=s.replace(/^(?:pas[oó]|super[oó])\s+(.+?)\s+(?:de|los?)\s+(?=\d)/i,'$1 más de ');
  }
  const direction='m[aá]s(?:\\s+de)?|menos(?:\\s+de)?|al\\s+menos|over|under|super[oó]|pas[oó](?:\\s+de)?|baj[oó](?:\\s+de)?|no\\s+lleg[oó]\\s+a';
  const metric=Object.keys(words).sort((a,b)=>b.length-a.length).join('|').replace('perdidas','p[eé]rdidas').replace('tapon','tap[oó]n');
  const tail=new RegExp('^(.*?)\\s*(?:('+direction+')\\s+)?(\\d+(?:[.,]\\d+)?)\\s*(\\+)?\\s+('+metric+')$','iu');
  const reversed=new RegExp('^(?:('+direction+')\\s+)(.+?)\\s+(\\d+(?:[.,]\\d+)?)\\s+('+metric+')$','iu');
  const other=new RegExp('^(.*?)\\s+(?:en\\s+)?('+metric+')\\s+(?:('+direction+')\\s+)?(\\d+(?:[.,]\\d+)?)$','iu');
  let match=tail.exec(s), subject,mode,num,key,plus;
  if(match){
   [,subject,mode,num,plus,key]=match;
   if(!mode)([ ,mode,subject,num,key]=reversed.exec(s)||[null,mode,subject,num,key]);
  }else if((match=other.exec(s))) [,subject,key,mode,num]=match;
  else return null;
  subject=subject.trim();
  const stat=words[clean(key)],line=Number(num.replace(',','.'));
  if(!stat||line>999||(favorite?(subject!==''||parts.length!==1):(!subject||!/[\p{L}]/u.test(subject))))return null;
  const dir=clean(mode||'');
  const condition=/^(menos|under|bajo|no llego)/.test(dir)?'under':plus||!dir||dir==='al menos'?'atleast':'over';
  const nickname={curry:'Stephen Curry',lebron:'LeBron James',luka:'Luka Dončić'};
  return {favorite,n,subject:nickname[clean(subject)]||subject,stat,line,direction:condition,rival:parts[1]?.trim()||''};
 }
 const counts={uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,veinte:20,treinta:30,cuarenta:40,cincuenta:50};
 const label='(?:(?:en|de|con)\\s+)?(?:sus\\s+|los\\s+)?ultimos?\\s+';
 const count='(\\d+|'+Object.keys(counts).join('|')+')';
 const windowPattern=new RegExp('\\b(?:'+label+count+'(?:\\s+(?:partidos|juegos))?|(?:(?:en|de)\\s+)?(?:sus\\s+|los\\s+)?'+count+'\\s+(?:juegos|partidos)\\s+mas\\s+recientes)\\b','giu');
 function sample(value){
  const found=[...clean(value).matchAll(windowPattern)].map(m=>Number(m[1]||m[2])||counts[m[1]||m[2]]);
  if(!found.length)return null;
  return found.every(n=>n===found[0])&&[5,10].includes(found[0])?found[0]:false;
 }
 function natural(value,previous=null){
  const raw=String(value).slice(0,160).replace(/[¿?¡!]/g,'');
  const key=clean(raw).replace(/\s+/g,' ').trim();
  if(!key)return null;
  const day=/\bmanana\b/.test(key)?'mañana':/\bhoy\b/.test(key)?'hoy':null;
  const n=sample(key);
  if(n===false)return {unsupportedSample:true};
  const dayOnly=/^(?:y\s+)?(?:(?:de|para)\s+)?(?:hoy|manana)[.!]?$/.test(key);
  if((dayOnly&&day&&previous?.agenda)||
    /^(?:(?:y\s+)?(?:dame|dime|ver|muestrame|que|cuales son|hay|que hay)\s+)*(?:(?:el|los|la)\s+)?(?:pronosticos?|cartelera|partidos|juegos)(?:\s+(?:hay|nba|de|para|la|hoy|manana|del))*[.!]?$/.test(key))
    return {agenda:true,day:day||'hoy'};
  const expanded=key.replace(/\b(?:llego\s+a|alcanzo|hizo)\s+/g,'al menos ');
  let query=expanded.replace(windowPattern,' ').replace(/\s*(?:para|de)?\s*\b(?:hoy|manana)\b/g,' ').replace(/\s+/g,' ').replace(/^[ ,;:.]+|[ ,;:.]+$/g,'');
  const metrics=Object.keys(words).sort((a,b)=>b.length-a.length).join('|');
  const combo=String.raw`(?:puntos\s*(?:[+,]|y)\s*rebotes\s*(?:[+,]|y)\s*asistencias|puntos\s*(?:\+|y)\s*(?:rebotes|asistencias)|rebotes\s*(?:\+|y)\s*asistencias)`;
  query=query.replace(new RegExp('\\b'+combo+'\\b','gi'),v=>/puntos/.test(v)?/rebotes/.test(v)?/asistencias/.test(v)?'PRA':'PR':'PA':'RA');
  query=query.replace(new RegExp('\\b('+Object.keys(counts).join('|')+')(?=\\s+(?:'+metrics+')\\b)','g'),v=>String(counts[v]));
  query=query.replace(/^(?:para|de)\s+la\s+nba\s+/,'').replace(/^(?:dame|muestrame)\s+(?:mis|tus|los)\s+/,'')
   .replace(/^pronosticos?\s+(?=(?:mas|menos|al menos)\b)/,'Favoritos ');
  query=query.replace(new RegExp('^((?:al menos|mas(?: de)?|menos(?: de)?)\\s+\\d+(?:[.,]\\d+)?)\\s+(?:entre\\s+)?('+metrics+')\\s+de\\s+(.+)$','i'),'$3 $1 $2');
  const follow=query.replace(/^y(?:\s+|$)/i,'').replace(/^con\s+/i,'').replace(/[.,;:]$/,'').trim();
  const delta=follow.match(new RegExp('^(?:(al menos|mas(?: de)?|menos(?: de)?)\\s*)?(?:(\\d+(?:[.,]\\d+)?)\\s*(?:('+metrics+'))?)?$','iu'));
  const contextual=/^(?:y\s+|con\s+)/i.test(query)||!query;
  if(delta&&(delta[1]||delta[2]||n||day)){
   if(!previous||previous.agenda)return {missingContext:true};
   const line=delta[2]?Number(delta[2].replace(',','.')):previous.line;
   if(line>999)return null;
   const dir=delta[1]?.startsWith('menos')?'under':delta[1]?.startsWith('mas')?'over':delta[1]?'atleast':previous.direction;
   return {...previous,line,stat:delta[3]?words[clean(delta[3])]:previous.stat,n:n||previous.n,direction:dir,day:previous.favorite?(day||previous.day):null};
  }
  const opp=(!previous||previous.agenda||previous.favorite?null:query.match(/^(?:y\s+)?(?:vs\.?|contra)\s+([\p{L} .'-]{2,50})$/iu));
  if(opp)return {...previous,n:n||previous.n,rival:(raw.trim().match(/^(?:y\s+)?(?:vs\.?|contra)\s+([\p{L} .'-]{2,50})$/iu)?.[1]||opp[1]).trim()};
  const direct=parse(contextual?follow:query);
  if(direct)return {...direct,n:n||direct.n,day:direct.favorite?day:null};
  return null;
 }
 const privateText=/@|https?:|\d{6,}|(?:\d[ .-]?){9,}|contrase[nñ]a|tarjeta|c[eé]dula|token|cuenta bancaria|correo electr[oó]nico|mi boleto/iu;
 function valid(intent){
  if(!intent||typeof intent.favorite!=='boolean'||!Number.isFinite(intent.line)||intent.line<0||intent.line>999||![5,10].includes(intent.n)||
   !['over','under','atleast'].includes(intent.direction)||!Object.values(words).includes(intent.stat))return null;
  const validName=value=>typeof value==='string'&&/^[\p{L}\p{M}\d .’'\-]{0,64}$/u.test(value);
  if(!validName(intent.subject)||!validName(intent.rival)||(!intent.favorite&&!intent.subject.trim()))return null;
  const nickname={curry:'Stephen Curry',lebron:'LeBron James',luka:'Luka Dončić'};
  return {...intent,subject:nickname[clean(intent.subject)]||intent.subject,rival:intent.rival};
 }
 function reconcile(local,remote,text){
  const day=/\bmanana\b/.test(clean(text))?'mañana':/\bhoy\b/.test(clean(text))?'hoy':null;
  if(remote?.agenda&&['hoy','mañana'].includes(remote.day)){
   if(local&&!local.agenda)return null;
   return {agenda:true,day:local?.day||day||remote.day};
  }
  const ai=valid(remote);if(!ai||local?.agenda)return null;
  if(local) {
   if(local.stat!==ai.stat||local.line!==ai.line||local.direction!==ai.direction||local.favorite!==ai.favorite||
    (!local.favorite&&clean(local.subject)!==clean(ai.subject))||clean(local.rival)!==clean(ai.rival))return null;
   return local;
  }
  return {...ai,n:sample(text)||ai.n,day:ai.favorite?day:null};
 }
 return {parse,natural,valid,sample,privateText,reconcile};
})();
(()=>{
 const panel=document.getElementById('analizador-chat'),form=document.getElementById('chatAsk'),log=document.getElementById('chatHistory'),input=document.getElementById('chatQuestion');
 if(!panel||!form||!log||!input)return;
 const labels={puntos:'puntos',rebotes:'rebotes',asistencias:'asistencias',triples:'triples',robos:'robos',tapones:'tapones',perdidas:'pérdidas',pra:'PRA (puntos + rebotes + asistencias)',pr:'puntos + rebotes',pa:'puntos + asistencias',ra:'rebotes + asistencias'};
 const dir={atleast:'al menos',over:'más de',under:'menos de'},fmt=new Intl.NumberFormat('es-DO',{maximumFractionDigits:2});
 let busy=false,previous=null;
 function message(role,body){
  const node=document.createElement('p');node.className='chat-message chat-'+role;node.textContent=body;log.append(node);
  while(log.childElementCount>16)log.firstElementChild.remove();
  log.scrollTop=log.scrollHeight;return node;
 }
 const hitRate=t=>t.rate===null?'Sin decisiones':t.hits+' de '+t.graded+' ('+Math.round(t.rate*100)+'%)';
 const pushes=t=>t.pushes?' · '+t.pushes+' justo en la línea':'';
 async function ask(text,useAi=true,selected=null){
  if(!text.trim()||busy)return;
  if(useAi&&SilverChatQuery.privateText.test(text)){message('silver','Quita los datos personales o del boleto y pregunta solo por un jugador, una estadística y una línea.');return;}
  message('you',text);input.value='';
  let q=selected?.query||SilverChatQuery.natural(text,previous);
  if(q?.unsupportedSample){message('silver','Por ahora puedo comparar los últimos 5 o 10 partidos. ¿Cuál prefieres?');return;}
  if(q?.missingContext){message('silver','Dime primero el jugador y la estadística. Ej.: «Curry al menos 4 triples en los últimos 5».');return;}
  const hints='Prueba «Pronósticos de hoy», «Curry más de 4,5 triples últimos 10» o «Favoritos de hoy menos de 7,5 asistencias». Para preguntas más libres, usa «Preguntar con IA».';
  if(!q&&!useAi){message('silver',hints);return;}
  busy=true;const buttons=[...form.querySelectorAll('button[type="submit"]')];buttons.forEach(b=>b.disabled=true);
  const pending=message('silver',useAi?'Interpretando la pregunta…':'Consultando los partidos…');
  let fallback=selected?.note||'';
  try{
   if(useAi){
    try{
     const response=await fetch('https://silver-sport-chat.silveriojmsilverio.workers.dev/v2/interpret',{method:'POST',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(17000),headers:{'Content-Type':'application/json'},body:JSON.stringify({question:text,context:previous})});
     if(!response.ok){fallback=response.status===429?'Llegaste al límite de IA por ahora. ': 'La IA no está disponible ahora. ';throw Error();}
     const result=await response.json();
     const intent=result.model==='gpt-oss-20b'?SilverChatQuery.reconcile(q,result.intent,text):null;
     if(intent){q=intent;fallback='Interpretado por GPT‑OSS · Datos NBA.\n';}
     else fallback='La IA no pudo confirmar esta pregunta. ';
    }catch{fallback=fallback||'La IA no está disponible ahora. ';}
    if(!q){pending.textContent=fallback+hints;return;}
    if(fallback&&!fallback.endsWith('\n'))fallback+='Usé el chat de estadísticas.\n';
    pending.textContent='Consultando los partidos…';
   }
   if(q.agenda){
    previous=q;
    const games=await NBAFeed.chatSlate(q.day);
    const hm=new Intl.DateTimeFormat('es-DO',{timeZone:'America/Santo_Domingo',hour:'numeric',minute:'2-digit'});
    pending.textContent=fallback+(games.length?'NBA · Próximos partidos de '+q.day+' (hora RD)\n'+games.slice(0,12).map(e=>{
      const line=window.SilverScoreLine?.(e,'nba')||'Línea no disponible';
      return (e.shortName||e.name)+' · '+hm.format(new Date(e.date))+' · '+line;
    }).join('\n')+'\nPara comparar jugadores, indica una línea. Ej.: «Favoritos de '+q.day+' más de 29,5 PRA últimos 5».':'No quedan partidos NBA por empezar '+q.day+'. Prueba «Pronósticos de mañana» o consulta un jugador por su historial.');
    return;
   }
   const headline=dir[q.direction]+' '+fmt.format(q.line)+' '+labels[q.stat];
   if(q.favorite){
    let eligible=null;
    if(q.day){
      const games=await NBAFeed.chatSlate(q.day);
      if(!games.length){pending.textContent='No quedan partidos NBA por empezar '+q.day+'. Puedes comparar el historial sin filtro de fecha.';return;}
      eligible=new Set(games.flatMap(e=>(e.competitions?.[0]?.competitors||[]).map(c=>String(c.team?.id||c.id))));
    }
    const result=await window.SilverRanking.favorites(eligible?{...q,clubs:[...eligible]}:q,q.n);
    if(!result){pending.textContent='No pude cargar suficientes partidos. Prueba otra vez o consulta un jugador.';return;}
    const {list,partial}=result;
    if(!list.length){pending.textContent='No encontré favoritos claros para '+headline+' en esta muestra.'+(partial?' Algunas fichas no estaban disponibles.':'');return;}
    previous=q;
    pending.textContent=fallback+'Favoritos históricos · '+headline+' · últimos '+q.n+(q.day?' · equipos que aún no han jugado '+q.day:'')+
     '\n'+list.map((r,i)=>(i+1)+'. '+r.name+(r.club?' ('+r.club+')':'')+' · '+hitRate(r)+pushes(r)+' · prom. '+fmt.format(r.avg)).join('\n')+
     '\n'+(partial?'Muestra parcial. ':'')+'No confirma alineación ni que la casa ofrezca esa línea. El historial no garantiza el resultado.';
   }else{
    const directPlayers={'Stephen Curry':'3975','LeBron James':'1966','Luka Dončić':'3945274'};
    const playerId=selected?.id||directPlayers[q.subject];
    const r=await NBAFeed.fetchStats(playerId?{...q,playerRef:{displayName:q.subject,id:playerId}}:q),games=(q.rival?r.apiHead:r.apiRecent).slice(0,q.n);
    if(!games.length){pending.textContent=r.subject+': no encontré partidos'+(q.rival?' frente a '+r.rival:' recientes')+' con datos.';return;}
    const t=SilverLines.tally(games.map(g=>g.value),q.direction,q.line);
    previous={...q,subject:r.subject};
    pending.textContent=fallback+r.subject+' · '+headline+(q.rival?' vs. '+r.rival:'')+
     '\n'+hitRate(t)+pushes(t)+' · promedio '+fmt.format(t.avg)+
     '\n'+(games.length<q.n?'Solo hay '+games.length+' de '+q.n+' partidos con datos.\n':'')+'Últimos '+games.length+' (más reciente primero): '+games.map(g=>g.label+' '+g.value).join(' · ');
   }
  }catch(e){
   if(e?.name==='AmbiguousPlayer'&&q&&!q.agenda&&!q.favorite&&e.candidates?.length){
    pending.textContent='¿A cuál jugador te refieres? Mantendré la línea y los últimos '+q.n+' partidos.';
    const choices=document.createElement('span');choices.className='chat-examples';choices.style.marginTop='.45rem';
    for(const candidate of e.candidates){
     const button=document.createElement('button');button.type='button';button.textContent=candidate.name;
     button.addEventListener('click',()=>{if(busy)return;choices.remove();ask(candidate.name,false,{query:{...q,subject:candidate.name},id:candidate.id,note:fallback});});
     choices.append(button);
    }
    pending.append(choices);
   }else pending.textContent=e?.name==='TypeError'||e?.name==='TimeoutError'?'No pude consultar los datos ahora. Inténtalo de nuevo.':String(e?.message||'No pude completar esa consulta.');
  }
  finally{busy=false;buttons.forEach(b=>b.disabled=false);log.scrollTop=log.scrollHeight;}
 }
 for(const b of panel.querySelectorAll('[data-chat-prompt]'))b.addEventListener('click',()=>ask(b.dataset.chatPrompt));
 form.addEventListener('submit',e=>{e.preventDefault();ask(input.value,e.submitter?.id!=='chatAskLocal');});
 document.getElementById('chatJump')?.addEventListener('click',()=>{panel.open=true;});
 const openChat=()=>{if(location.hash==='#analizador-chat')panel.open=true;};
 window.addEventListener('hashchange',openChat);openChat();
})();
