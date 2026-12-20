'use strict';
(() => {
const $=id=>document.getElementById(id),api='https://site.api.espn.com/apis/site/v2/sports/basketball/nba',key='silver-ticket-local-v1';
const AUTO_REFRESH_MS=15000,LIVE_REFRESH_MS=5000,pendingManual=new Set();
const markets={total:'Total del partido',spread:'Hándicap',win:'Ganador',PTS:'Puntos',REB:'Rebotes',AST:'Asistencias','3PT':'Triples anotados',STL:'Robos',BLK:'Tapones',TO:'Pérdidas'};
const comboParts=Object.freeze({PRA:['PTS','REB','AST'],PR:['PTS','REB'],PA:['PTS','AST'],RA:['REB','AST']});
Object.assign(markets,{PRA:'Puntos + rebotes + asistencias',PR:'Puntos + rebotes',PA:'Puntos + asistencias',RA:'Rebotes + asistencias'});
const componentLabel={PTS:'pts',REB:'reb',AST:'ast'};
const teamMarkets=['total','spread','win'], aliases={NYK:'NY',GSW:'GS',NOP:'NO',SAS:'SA',WAS:'WSH',UTA:'UTAH',BRK:'BKN',CHO:'CHA',PHO:'PHX'};
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const stripPlayerNoise=s=>String(s??'').trim()
 .replace(/^(?:[a-z0-9]{0,4}\s*[|¦│｜]\s*)+(?=[A-Za-zÀ-ž])/i,'')
 .replace(/^gd\s+(?:[Il1]\s+)?(?=steph(?:en)?\s+curry\b)/i,'').trim();
const playerKey=s=>{
 const name=norm(stripPlayerNoise(s));
 if(/^(?:steph(?:en)?|wardell stephen) curry(?: jr| ii)?$/.test(name))return 'stephen curry';
 if(/^(?:josh|joshua) giddey$/.test(name))return 'josh giddey';
 return name;
};
const cleanPlayer=s=>playerKey(s)==='stephen curry'?'Stephen Curry':stripPlayerNoise(s);
const esc=s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
const dates=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santo_Domingo',year:'numeric',month:'2-digit',day:'2-digit'});
const nowDate=()=>{const p=Object.fromEntries(dates.formatToParts().map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;};
const localHour=d=>new Intl.DateTimeFormat('es-DO',{timeZone:'America/Santo_Domingo',hour:'numeric',minute:'2-digit'}).format(d);
const cutHour=d=>new Intl.DateTimeFormat('es-DO',{timeZone:'America/Santo_Domingo',hour:'numeric',minute:'2-digit',second:'2-digit'}).format(d);
const fmt=n=>new Intl.NumberFormat('es-DO',{maximumFractionDigits:2}).format(n);
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
const set=(id,value)=>{$(id).textContent=value;};
const abbr=id=>NBA_TEAMS.find(x=>String(x.id)===String(id))?.abbreviation||'?';
const titleTeam=id=>NBA_TEAMS.find(x=>String(x.id)===String(id))?.displayName||'';
const getTeam=s=>{
 const q=norm(s),ref=q==='la lakers'?'LAL':aliases[q.toUpperCase()];
 const [first,...rest]=q.split(' '),canonical=aliases[first?.toUpperCase()]||first?.toUpperCase();
 if(rest.length&&canonical){const byCode=NBA_TEAMS.find(t=>t.abbreviation===canonical&&norm(t.shortDisplayName)===rest.join(' '));if(byCode)return byCode;}
 if(ref)return NBA_TEAMS.find(t=>t.abbreviation===ref)||null;
 return NBA_TEAMS.find(t=>[t.abbreviation,t.displayName,t.shortDisplayName,t.abbreviation+' '+t.shortDisplayName].some(x=>norm(x)===q))||null;
};
const shelfKey='silver-ticket-local-v2',runtimes=new Map();
const isDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d);
function normalized(t,id,name){
 const legs=(Array.isArray(t?.legs)?t.legs:[]).filter(x=>x&&Object.hasOwn(markets,x.market)&&titleTeam(x.a)&&titleTeam(x.h)&&x.a!==x.h&&['over','under'].includes(x.dir)&&Number.isFinite(x.line)&&typeof x.person==='string').slice(0,30);
 const date=isDate(t?.date)?t.date:nowDate();
 for(const x of legs)x.person=cleanPlayer(x.person);
 return {id,name,date,legs,tracking:!legs.length?'idle':['auto','paused','idle'].includes(t?.tracking)?t.tracking:date===nowDate()?'auto':'idle'};
}
function readShelf(){
 try{
  const s=JSON.parse(localStorage.getItem(shelfKey)||'null');
  if(Array.isArray(s?.tickets)){
   const seen=new Set(),tickets=[];
   for(const t of s.tickets){
    if(!t||typeof t.id!=='string'||seen.has(t.id))continue;
    seen.add(t.id);tickets.push(normalized(t,t.id,String(t.name||'Boleto '+(tickets.length+1)).slice(0,45)));
    if(tickets.length===12)break;
   }
   if(tickets.length)return {selected:tickets.some(t=>t.id===s.selected)?s.selected:tickets[0].id,tickets};
  }
  const legacy=JSON.parse(localStorage.getItem(key)||'null');
  return {selected:'ticket-1',tickets:[normalized(legacy,'ticket-1','Boleto 1')]};
 }catch{return {selected:'ticket-1',tickets:[normalized(null,'ticket-1','Boleto 1')]};}
}
// Keep screenshots on this origin, separate from the ticket and alert payloads.
let photoDB;
function openPhotos(){
 if(!photoDB)photoDB=new Promise((resolve,reject)=>{
  const request=indexedDB.open('silver-ticket-capturas',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('photos');
  request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();photoDB=null;};resolve(db);};
  request.onerror=()=>reject(request.error);
 }).catch(error=>{photoDB=null;throw error;});
 return photoDB;
}
async function photos(mode,action){
 const db=await openPhotos();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('photos',mode), op=action(tx.objectStore('photos'));
  tx.oncomplete=()=>resolve(op.result);
  tx.onabort=()=>reject(tx.error);
 });
}
const photoState=new Map();
function photoRecord(id){
 if(!photoState.has(id)){
  const view={files:[],urls:[]};photoState.set(id,view);
  view.ready=photos('readonly',store=>store.get(id)).then(files=>{
   view.files=Array.isArray(files)?files.filter(file=>['image/png','image/jpeg','image/webp'].includes(file?.type)).slice(0,4):[];
   view.urls=view.files.map(file=>URL.createObjectURL(file));
  }).catch(()=>{view.unavailable=true;});
 }
 return photoState.get(id);
}
async function keepPhotos(id,files){
 const view=photoRecord(id);await view.ready;
 if(!shelf.tickets.some(ticket=>ticket.id===id))return null;
 const same=(a,b)=>a.name===b.name&&a.size===b.size&&a.lastModified===b.lastModified;
 const all=[...files,...view.files.filter(old=>!files.some(file=>same(old,file)))].slice(0,4);
 await photos('readwrite',store=>store.put(all,id));
 for(const url of view.urls)URL.revokeObjectURL(url);
 view.files=all;view.urls=all.map(file=>URL.createObjectURL(file));view.unavailable=false;
 return view;
}
function showPhotos(ticket,host){
 const view=photoRecord(ticket.id),gallery=el('div',undefined,'ticket-photo-strip');
 gallery.hidden=true;gallery.setAttribute('aria-label','Capturas guardadas');host.append(gallery);
 function paint(){
  if(!gallery.isConnected||!view.urls.length)return;
  gallery.hidden=false;
  for(const [n,src] of view.urls.entries()){
   const a=el('a');a.href=src;a.target='_blank';a.rel='noopener noreferrer';
   const img=el('img');img.src=src;img.alt='Captura '+(n+1)+' de '+ticket.name;
   img.width=76;img.height=84;img.loading='lazy';
   img.style.objectFit='contain';img.style.marginRight='6px';a.append(img);gallery.append(a);
  }
 }
 void view.ready.then(paint);
}
let shelf=readShelf();
function todayOnOpen(book){
 const today=nowDate(),current=book.tickets.find(x=>x.id===book.selected);
 if(!current.legs.length){current.date=today;return current;}
 if(current.date===today)return current;
 let target=book.tickets.find(x=>x.date===today);
 if(!target){target=book.tickets.find(x=>!x.legs.length);if(target)target.date=today;}
 if(!target&&book.tickets.length<12){
  const id=typeof crypto.randomUUID==='function'?crypto.randomUUID():'ticket-'+Date.now();
  target=normalized(null,id,'Boleto '+(book.tickets.length+1));book.tickets.push(target);
 }
 if(!target)return current;
 book.selected=target.id;return target;
}
let state=todayOnOpen(shelf);
let deleteArmed=null,active=false,poll=null,inflight=false,queued=false,liveRows=new Map(),ocrJob=0,ocrApp=null;
const rt=id=>{
 if(!runtimes.has(id))runtimes.set(id,{active:false,done:false,rows:new Map(),checkedAt:null,message:'',generation:0});
 return runtimes.get(id);
};
const persist=()=>{try{localStorage.setItem(shelfKey,JSON.stringify(shelf)); if(typeof SilverBackground!=='undefined')SilverBackground.enqueue();}catch{set('ticketFormStatus','El navegador no pudo guardar los boletos.');}};
function drawTabs(){
 const host=$('ticketTabs');host.replaceChildren();
 for(const ticket of shelf.tickets){
  const a=rt(ticket.id).active,b=el('button',ticket.name+(a?' · Activo':''));b.type='button';
  b.setAttribute('aria-pressed',String(ticket.id===shelf.selected));
  b.onclick=()=>switchTicket(ticket.id);host.append(b);
 }
 $('ticketNew').disabled=shelf.tickets.length>=12;
}
function syncView(){
 const r=rt(state.id);active=r.active;liveRows=r.rows;
 $('ticketStart').textContent=active?'Pausar seguimiento':r.done?'Partidos finalizados':'Iniciar seguimiento';
 $('ticketStart').disabled=r.done||!state.legs.length;
 $('ticketRefresh').hidden=!state.legs.length;set('ticketLiveStatus',r.message);
}
function switchTicket(id){
 const next=shelf.tickets.find(x=>x.id===id);if(!next||id===state.id)return;
 ocrJob++;state=next;shelf.selected=id;$('ticketDate').value=state.date;$('ticketName').value=state.name;
 $('expected').value='';$('ticketOCR').value='';$('ticketReview').open=false;
 set('ticketImportStatus','');set('ticketFormStatus','');persist();syncView();drawTabs();render();
}
$('ticketNew').onclick=()=>{
 if(shelf.tickets.length>=12)return;
 const id=typeof crypto.randomUUID==='function'?crypto.randomUUID():'ticket-'+Date.now();
 shelf.tickets.push(normalized(null,id,'Boleto '+(shelf.tickets.length+1)));switchTicket(id);$('ticketName').select();
};
$('ticketName').onchange=()=>{
 state.name=$('ticketName').value.trim().slice(0,45)||'Boleto '+(shelf.tickets.indexOf(state)+1);
 $('ticketName').value=state.name;persist();drawTabs();render();
};
const get=async path=>{const r=await fetch(api+'/'+path,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8500)});if(!r.ok)throw Error('El servicio no respondió.');return r.json();};
const scoreboard=d=>get('scoreboard?dates='+d.replaceAll('-',''));
const header=e=>e?.competitions?.[0]||{};
const pair=e=>{const c=header(e).competitors||[];return {a:String(c.find(x=>x.homeAway==='away')?.team?.id||c.find(x=>x.homeAway==='away')?.id||''),h:String(c.find(x=>x.homeAway==='home')?.team?.id||c.find(x=>x.homeAway==='home')?.id||'')};};
const isMatch=(x,p)=>x.a===p.a&&x.h===p.h;
const amount=s=>/^[+−-]?\d+(?:[.,]\d+)?$/.test(s)?Number(s.replace('−','-').replace(',','.')):NaN;
const teamSide=x=>x.side==='home'?x.h:x.a;
const pickedName=x=>titleTeam(teamSide(x))||abbr(teamSide(x));
const signed=n=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(n));
const spreadNeed=n=>n<=0?'gana por '+(Math.floor(-n)+1)+'+':n>=1?'gana o pierde por hasta '+(Math.ceil(n)-1):'gana';
const selectionName=x=>x.market==='win'?pickedName(x)+' gana':x.market==='spread'?pickedName(x)+' '+signed(x.line)+' · '+spreadNeed(x.line):(x.market==='total'?'Total del partido':x.person+' · '+markets[x.market])+' · '+(x.dir==='under'?'Menos de ':'Más de ')+fmt(x.line);
const fingerprint=x=>[x.a,x.h,x.market,x.market==='spread'||x.market==='win'?x.side:'',playerKey(x.person),x.dir,x.line].join('|');
function add(entries,refreshActive=true){
 const map=new Map(state.legs.map(x=>[fingerprint(x),x]));for(const x of entries)map.set(fingerprint(x),x);
 state.legs=[...map.values()].slice(0,30);persist();render();if(active&&refreshActive)refresh();
}
function matchupFromText(str){
 const matchup=str.replace(/\s+(?:en\s+vivo|live)(?:\b.*)?$/i,'');
 const m=matchup.split(/\s*(?:[@©®]|\bvs\.?\s+|\bcontra\s+)\s*/i);
 if(m.length!==2)return null;
 const a=getTeam(m[0].replace(/^[^a-z]+/i,'').trim()),h=getTeam(m[1].trim());
 return a&&h&&String(a.id)!==String(h.id)?[String(a.id),String(h.id)]:null;
}
function statIn(s){
 const n=norm(s);
 if(/tiros.*(?:de tres|de 3)|3pm|3\s*pts|triples|3\s*pt\b|tres puntos|three point/.test(n))return '3PT';
 const p=/\b(?:pts?|puntos?|points?)\b/.test(n),r=/\b(?:rebs?|rebotes?|rebounds?)\b/.test(n),a=/\b(?:ast|asts|asist|asists|asistencias?|assists?)\b/.test(n);
 if((p&&r&&a)||/^pra\b/.test(n))return 'PRA';
 if(p&&r)return 'PR';
 if(p&&a)return 'PA';
 if(r&&a)return 'RA';
 if(/rebote|rebounds?/.test(n))return 'REB';
 if(/asistencia|assists?/.test(n))return 'AST';
 if(/tapon|bloqueo|blocks?/.test(n))return 'BLK';
 if(/robo|steals?/.test(n))return 'STL';
 if(/perdida|turnovers?/.test(n))return 'TO';
 if(/totales?|total|puntos totales/.test(n))return 'total';
 if(/puntos|points/.test(n))return 'PTS';
 return '';
}
function parseTicket(raw,events){
 const out=[],pairs=events.map(pair);
 raw=raw.replace(/(\([A-Z]{2,4}\))[ \t]*\r?\n[ \t]*(?=(?:m[aá]s|menos)\s+de)/gi,'$1 ').replace(/((?:m[aá]s|menos)\s+de)[ \t]*\r?\n[ \t]*(?=\d)/gi,'$1 ').replace(/(\d)[ \t]*([.,])[ \t]*(\d)/g,'$1$2$3');
 const chunks=raw.split(/\f/);
 for(const chunk of chunks){
  const rows=chunk.split(/\r?\n/).map(s=>s.replace(/^[|•●✓✔_>›\s]+/,'').trim()).filter(Boolean);
  const heads=rows.map(matchupFromText), chunkStart=out.length;
  const overPattern=/^(.*?)\s*(m[aá]s\s+de|menos\s+de|over|under)\s*([+−-]?\d+(?:[.,]\d+)?)\b/i;
  const handicap=/^(.+?)\s*\(([+−-]\s*\d+(?:[.,]\d+)?)\)\s*(?:[+−-]\s*\d{2,4})?$/;
  const lineLike=s=>overPattern.test(s)||handicap.test(s);
  const totalsLabel=s=>/^(?:[il1] )?totales?(?:\s|\(|$)|^total del partido\b/i.test(norm(s));
  const blockEnd=s=>/^\d{1,2}[/.\-]\d{1,2}\b.*\d{1,2}:\d{2}/.test(s)||/^ca(?:\s|$)|^cuota total/.test(norm(s));
  const winLabel=s=>/^(ganador|moneyline|a juego)(?:\s|$)/i.test(norm(s));
  function scan(i,step,limit){
   for(let j=i+step; Math.abs(j-i)<=limit&&j>=0&&j<rows.length;j+=step){
    if(blockEnd(rows[j]))return null;
    if(heads[j])return {a:heads[j][0],h:heads[j][1]};
    if(step>0&&lineLike(rows[j]))return null;
   }
   return null;
  }
  function gameForTeam(i,t){
   if(!t)return null;const id=String(t.id);
   const hits=pairs.filter(p=>p.a===id||p.h===id);
   if(hits.length===1)return hits[0];
   for(const step of [-1,1]){
    const g=scan(i,step,step<0?120:8);
    if(g&&(g.a===id||g.h===id))return g;
   }
   return null;
  }
  let market='',lastHeader=-1,lastGroup=null;
  for(let i=0;i<rows.length;i++){
   const x=rows[i];if(out.length>chunkStart&&/^(cuota total|multiple\s+\d+\s+abierto)\b/i.test(norm(x)))break;
   if(blockEnd(x)){market='';lastHeader=-1;lastGroup=null;continue;}
   if(heads[i]){market='';lastHeader=i;lastGroup={a:heads[i][0],h:heads[i][1]};continue;}
   const h=x.match(handicap);
   if(h){
    const t=getTeam(h[1]),g=gameForTeam(i,t),line=amount(h[2].replace(/\s+/g,''));
    if(g&&Number.isFinite(line)){out.push({...g,market:'spread',person:'',line,dir:'over',side:g.a===String(t.id)?'away':'home'});lastGroup=g;}
    market='';continue;
   }
   const m=x.match(overPattern);
   if(!m){
    const isWin=winLabel(rows[i-1]||'')||winLabel(rows[i+1]||'');
    if(isWin){
     const t=getTeam(x.replace(/\s[+−-]\s*\d{2,4}\s*$/,'')),g=gameForTeam(i,t);
     if(g)out.push({...g,market:'win',person:'',line:0,dir:'over',side:g.a===String(t.id)?'away':'home'});
    }
    const s=statIn(x);if(s)market=s;
    continue;
   }
   const [,rawWho,rawDir,num]=m,who=rawWho.trim(),dir=/menos|under/i.test(rawDir)?'under':'over',line=amount(num);
   if(!Number.isFinite(line))continue;
   if(!who){
    if(line<90||line>400)continue;
    const preceded=totalsLabel(rows[i-1]||'');
    const standalone=!preceded&&(totalsLabel(rows[i+1]||'')||/\s[+−-]\s*\d{2,4}\s*$/.test(x));
    const game=standalone?scan(i,1,5):preceded?lastGroup:null;
    if(game)out.push({...game,market:'total',person:'',line,dir,side:'away'});
    market='';continue;
   }
   if(/^(puntos|rebotes|asistencias|triples|totales?)$/i.test(who)){market=statIn(x)||market;continue;}
   const tcode=who.match(/\(([A-Z]{2,4})\)\s*$/i)?.[1],t=tcode?getTeam(tcode):null;
   const ownOdds=/\s[+−-]\s*\d{2,4}\s*$/.test(x),nextRow=rows[i+1]||'';
   const nextStat=!lineLike(nextRow)&&!heads[i+1]&&!blockEnd(nextRow)?statIn(nextRow):'';
   // Singles print their market below the player, then the matchup. CA groups put each market above its player.
   const marketBelow=nextStat&&(ownOdds||heads[i+2]||(!market&&lastHeader<0));
   const stat=marketBelow?nextStat:market;market='';
   if(marketBelow)i++;
   const playerRow=marketBelow?i-1:i;
   if(!stat||teamMarkets.includes(stat))continue;
   const game=t?gameForTeam(playerRow,t):marketBelow?scan(playerRow,1,4):lastHeader>=0&&playerRow-lastHeader<=12?{a:heads[lastHeader][0],h:heads[lastHeader][1]}:null;
   let person=who.replace(/\s*\([A-Z]{2,4}\)\s*$/i,'').trim();
   person=cleanPlayer(person);
   if(game&&person&&person.length<=80)out.push({...game,market:stat,person,line,dir,side:'away',clubId:t?String(t.id):''});
  }
 }
 return [...new Map(out.filter(x=>Number.isFinite(x.line)&&x.line>=-100&&x.line<=400).map(x=>[fingerprint(x),x])).values()].slice(0,30);
}
globalThis.readExample=raw=>parseTicket(raw,[]).length;
async function propose(){
 const raw=$('ticketOCR').value;
 if(!raw.trim()){set('ticketImportStatus','No hay texto para leer.');return;}
 const owner=state.id,seq=ocrJob,date=state.date;
 let events=[];try{events=(await scoreboard(date)).events||[];}catch{}
 if(state.id!==owner||seq!==ocrJob||state.date!==date)return;
 const parsed=parseTicket(raw,events);
  if(!parsed.length){set('ticketImportStatus','0 selecciones detectadas en esta lectura. Abre «Pegar texto o revisar captura» o agrega la selección a mano.');return;}
  const before=state.legs.length;
  const found=new Set(state.legs.map(fingerprint));
  const total=new Set([...found,...parsed.map(fingerprint)]).size;
  add(parsed,false);
  const added=state.legs.length-before;
  const n=new Set(parsed.map(fingerprint)).size,expected=Number($('expected').value);
  if(expected&&expected!==n){$('ticketReview').hidden=false;$('ticketReview').open=true;}
  set('ticketImportStatus',(expected?n+'/'+expected+' detectadas. '+(expected===n?'Cantidad verificada. ':'Revisa las líneas. '):n+' detectadas. ')+(added?added+(added===1?' selección agregada. ':' selecciones agregadas. '):'No hay selecciones nuevas. ')+(total>30?'El límite es de 30 por boleto. ':'')+'Seguimiento iniciado automáticamente. Si ves que falta alguna línea, puedes agregarla a mano.');
  ensureTracking(state);
  return;
}

function ocrLibrary(){
 if(ocrApp)return ocrApp;
 ocrApp=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='./tesseract.min.js';
  s.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(Error('Lector no disponible.'));
  s.onerror=()=>reject(Error('Lector no disponible.'));document.head.append(s);
 }).catch(e=>{ocrApp=null;throw e;});return ocrApp;
}
$('ticketImage').onchange=async()=>{
 const files=[...$('ticketImage').files].slice(0,4),seq=++ocrJob,owner=state.id;
 if(!files.length)return;
 if(files.some(f=>f.size>12*1024*1024||!['image/png','image/jpeg','image/webp'].includes(f.type))){set('ticketImportStatus','Usa capturas JPG, PNG o WebP de hasta 12 MB.');return;}
 $('ticketReview').open=false;
 set('ticketImportStatus','Preparando lectura local de la captura…');$('ticketImage').disabled=true;
 let worker,saved=true;
 try{
  const view=await keepPhotos(owner,files).catch(()=>{saved=false;return null;});
  if(seq!==ocrJob)return;
  if(view)render();
  const lib=await ocrLibrary(),base=new URL('./',location.href).href;
  worker=await lib.createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base,langPath:base,workerBlobURL:false,logger:m=>{
   if(seq===ocrJob&&m.status==='recognizing text')set('ticketImportStatus','Leyendo captura… '+Math.round((m.progress||0)*100)+' %');
  }});
  const texts=[];
  for(const file of files){const result=await worker.recognize(file);texts.push(result.data?.text||'');}
  if(seq!==ocrJob)return;
  $('ticketOCR').value=texts.join('\n\f\n');$('ticketReview').hidden=false;
  await propose();
  if(seq===ocrJob&&!saved)$('ticketImportStatus').textContent+=' El navegador no pudo guardar las fotos.';

 }catch{if(seq===ocrJob){$('ticketReview').hidden=false;set('ticketImportStatus',(saved?'La captura quedó guardada, pero no se pudo leer. ':'No se pudo guardar ni leer la captura. ')+'Prueba con una imagen nítida o agrega las selecciones a mano.');}}
 finally{if(worker)await worker.terminate().catch(()=>{});$('ticketImage').disabled=false;$('ticketImage').value='';}
};
$('ticketParse').onclick=()=>propose();
const statPoints=(box,name,k)=>{
 const q=playerKey(name),parts=comboParts[k]||[k],matches=[];
 for(const team of box?.boxscore?.players||[])for(const g of team.statistics||[]){
  const ords=parts.map(key=>g.labels?.indexOf(key)??-1);
  if(ords.some(i=>i<0))continue;
  for(const p of g.athletes||[]){
   if(q==='stephen curry'&&p.athlete?.id?String(p.athlete.id)!=='3975':playerKey(p.athlete?.displayName)!==q)continue;
   if(p.didNotPlay||p.stats?.[0]==='DNP')return {dnp:true};
   const vals=ords.map(i=>String(p.stats?.[i]??'').trim());
   if(vals.some((raw,i)=>!(parts[i]==='3PT'?/^\d+(?:-\d+)?$/:/^\d+$/).test(raw)))continue;
   const nums=vals.map(raw=>Number(raw.split('-')[0]));
   matches.push({v:nums.reduce((sum,n)=>sum+n,0),parts:comboParts[k]?nums.map((n,i)=>n+' '+componentLabel[parts[i]]).join(' + '):''});
  }
 }
 return matches.length===1?matches[0]:{};
};
const courtPlayerKey=name=>playerKey(name).replace(/ (?:jr|sr|ii|iii|iv)$/,'');
const playerOnCourt=(data,leg)=>{
 const box=data?.box, bs=box?.header?.competitions?.[0]?.status, gs=statusOf(data?.game);
 const live=s=>s?.type?.state==='in'&&s.type.completed!==true
  &&!/(?:HALF.?TIME|END.?PERIOD|END.?QUARTER|TIMEOUT|DELAY|SUSPEND)/i.test(s.type.name||'')
  &&! /^(?:0+:)?0+(?:\.0+)?$/.test(String(s.displayClock??'').trim());
 if(!live(gs)||!live(bs)||(gs.period&&bs.period&&Number(gs.period)!==Number(bs.period))||!leg?.person)return false;
 const teams=box?.boxscore?.players;
 if(teams?.length!==2)return false;
 const q=courtPlayerKey(leg.person),lookup=[];
 if(!q)return false;
 for(const team of teams){
  const players=team.statistics?.find(x=>Array.isArray(x.athletes))?.athletes??[];
  const verified=players.filter(p=>p.active===true&&!p.didNotPlay).length===5;
  for(const p of players){
   const id=String(p.athlete?.id??'');
   if(q==='stephen curry'&&id?id==='3975':courtPlayerKey(p.athlete?.displayName)===q)
    lookup.push({p,verified,team:String(team.team?.id??'')});
  }
 }
 const club=String(leg.clubId??'');
 const candidates=lookup.length>1&&[String(leg.a),String(leg.h)].includes(club)?lookup.filter(p=>p.team===club):lookup;
 return candidates.length===1&&candidates[0].verified&&candidates[0].p.active===true&&!candidates[0].p.didNotPlay;
};
const statusOf=e=>e?.status||header(e)?.status||{};
const finished=s=>s.type?.completed===true;
const running=s=>s.type?.state==='in';
function margin(x,v){return x.market==='spread'?v+x.line:x.market==='win'?v:x.dir==='under'?x.line-v:v-x.line;}
const cmp=(x,m)=>m>0?'hit':m===0?'push':'miss';
function scores(e){
 const items=header(e).competitors||[];
 const a=Number(items.find(x=>x.homeAway==='away')?.score?.displayValue??items.find(x=>x.homeAway==='away')?.score??NaN);
 const h=Number(items.find(x=>x.homeAway==='home')?.score?.displayValue??items.find(x=>x.homeAway==='home')?.score??NaN);
 return {a,h};
}
function sessionLine(s){
 const q=Number(s.period||0), t=String(s.displayClock||'');
 if(finished(s))return 'Final'+(q>4?' · '+(q-4)+' PR':'');
 if(!running(s))return 'Sin iniciar';
 if(s.type?.name==='STATUS_HALFTIME'||/halftime/i.test(s.type?.detail||''))return 'Descanso · 24:00 por jugar';
 if(!q)return 'En juego'+(t?' · '+t:'');
 const label=q>4?'Prórroga '+(q-4):q+'.º cuarto';
 const m=/^(\d+):(\d{2})(?:\.\d+)?$/.exec(t);
 if(!m||q>=4)return label+(t?' · '+t:' · Reloj pendiente');
 const remaining=(4-q)*12+Number(m[1]);
 return label+' · '+t+' · '+remaining+':'+m[2]+' por jugar';
}
function grade(x,data,isActive){
 if(!data?.game)return {key:'wait',text:isActive?'Sin datos del partido todavía':'Pendiente'};
 const {game,box}=data,s=statusOf(game),final=finished(s);
 if(!final&&!running(s))return {key:'wait',text:'Sin iniciar'};
 const sc=scores(game), own=x.side==='away'?sc.a:sc.h,other=x.side==='away'?sc.h:sc.a;
 let v, dnp=false,parts='';
 if(x.market==='total')v=sc.a+sc.h;
 else if(x.market==='win'||x.market==='spread')v=own-other;
 else {const found=statPoints(box,x.person,x.market);v=found.v;dnp=found.dnp;parts=found.parts||'';}
 if(dnp)return {key:'wait',text:final?'No jugó · liquidación por verificar':'Aún no entra'};
 if(!Number.isFinite(v))return {key:'wait',text:'Dato no confirmado'};
 const m=margin(x,v), k=cmp(x,m);
 if(x.market==='win'||x.market==='spread'){
  const delta=(v>0?'+':'')+fmt(v), detail=final?(k==='hit'?'Cumplida':k==='push'?'Igual a la línea':'Fallada'):(k==='hit'?'Cubre ahora':'No cubre ahora');
  return {key:final?k:'wait',text:'Margen '+delta+' · '+detail};
 }
 const meta=x.dir==='over'?Math.floor(x.line)+1:Math.ceil(x.line)-1;
 const unit=x.market==='total'?' puntos':'';
 // Totals and these box-score counts accumulate. A live tie on an integer line is still pending.
 const early=x.dir==='over'&&k==='hit'?'hit':x.dir==='under'&&k==='miss'?'miss':'wait';
 const result=final?(k==='hit'?'Cumplida':k==='push'?'Igual a la línea':'Fallada'):early==='hit'?'Cumplida en vivo':early==='miss'?'Fallada en vivo':x.dir==='over'?'Faltan '+fmt(Math.max(0,meta-v)):k==='push'?'Justo en la línea · sigue pendiente':'Por debajo · sigue pendiente';
 return {value:v,meta,key:final?k:early,text:fmt(v)+(x.dir==='over'?'/'+fmt(meta):' / máx. '+fmt(meta))+unit+(parts?' ('+parts+')':'')+' · '+result};
}
function sendTicketChanges(ticket,jobs){
 if(typeof SilverAlerts==='undefined')return;
 const rows=[];
 for(const [id,d] of jobs){
  const s=statusOf(d.game),sc=scores(d.game),[a,h]=id.split('-');
  rows.push({type:'game',id:'g:'+d.game.id,name:abbr(a)+'–'+abbr(h),phase:finished(s)?'post':running(s)?'in':'pre',score:Number.isFinite(sc.a)&&Number.isFinite(sc.h)&&(finished(s)||running(s))?sc.a+'–'+sc.h:null});
 }
 for(const l of ticket.legs){
  const d=jobs.get(l.a+'-'+l.h);if(!d?.game)continue;
  const s=statusOf(d.game),sc=scores(d.game);let value=null;
  if(finished(s)||running(s)){
   if(l.market==='total')value=sc.a+sc.h;
   else if(l.market==='win'||l.market==='spread')value=l.side==='away'?sc.a-sc.h:sc.h-sc.a;
   else value=statPoints(d.box,l.person,l.market).v;
  }
  const result=grade(l,d,true),progress=result.text.split(' · ').at(-1);
  rows.push({type:'leg',id:'l:'+d.game.id+':'+fingerprint(l),name:(l.market==='total'?abbr(l.a)+'–'+abbr(l.h)+' · ':'')+selectionName(l),value:Number.isFinite(value)?value:null,status:result.key,progress:/^Faltan|^Cubre ahora|^No cubre ahora|^No jugó/.test(progress)?progress:''});
 }
 SilverAlerts.storeCut('nba',ticket,rows);
}
function removeTicket(ticket){
 deleteArmed=null;
 const view=photoState.get(ticket.id);
 void (view?.ready||Promise.resolve()).then(()=>{
  for(const url of view?.urls||[])URL.revokeObjectURL(url);
  photoState.delete(ticket.id);
  return photos('readwrite',store=>store.delete(ticket.id));
 }).catch(()=>{});
 if(typeof SilverAlerts!=='undefined')SilverAlerts.forget('nba',ticket.id);
 stop(ticket);pendingManual.delete(ticket.id);
 shelf.tickets=shelf.tickets.filter(x=>x.id!==ticket.id);runtimes.delete(ticket.id);
 if(ticket===state){
  if(!shelf.tickets.length){
   const id=typeof crypto.randomUUID==='function'?crypto.randomUUID():'ticket-'+Date.now();
   shelf.tickets.push(normalized(null,id,'Boleto 1'));
  }
  const today=nowDate(),next=shelf.tickets.find(x=>x.date===today)||shelf.tickets[0];
  switchTicket(next.id);
 }else{persist();syncView();drawTabs();render();}
}
function render(){
 $('ticketRefresh').hidden=!state.legs.length;
 const host=$('ticketResults');$('mi-boleto').classList.toggle('empty-ticket',shelf.tickets.length===1&&!shelf.tickets[0].legs.length);host.replaceChildren();
 for(const ticket of [...shelf.tickets].sort((a,b)=>Number(b===state)-Number(a===state))){
  const run=rt(ticket.id),dataRows=run.rows,isActive=run.active,dest=el('section',undefined,'ticket-stack-card');
  dest.dataset.ticketId=ticket.id;
  const heading=el('div',undefined,'split'),nameWrap=el('div',undefined,'ticket-title');
  nameWrap.append(el('h3',ticket.name),el('span',ticket.date.split('-').reverse().join('/'),'notice'));if(isActive)nameWrap.append(el('span','Activo','badge'));heading.append(nameWrap);
  const toggle=el('button',isActive?'Pausar':run.done?'Finalizado':'Seguir');toggle.type='button';toggle.disabled=!ticket.legs.length||run.done;
  toggle.setAttribute('aria-label',(isActive?'Pausar ':run.done?'Finalizado ':'Seguir ')+ticket.name);
  toggle.onclick=()=>toggleTracking(ticket);
  const manual=el('button','Actualizar');manual.type='button';manual.disabled=!ticket.legs.length;
  manual.setAttribute('aria-label','Actualizar '+ticket.name);manual.onclick=()=>refresh(ticket);
  const buttons=el('div',undefined,'actions');buttons.append(manual,toggle);
 const discard=el('button',deleteArmed===ticket.id?'Sí, eliminar':'Eliminar boleto');discard.type='button';
 discard.setAttribute('aria-label',deleteArmed===ticket.id?'Sí, eliminar '+ticket.name:'Eliminar '+ticket.name);
 discard.onclick=()=>{if(deleteArmed===ticket.id)removeTicket(ticket);else{deleteArmed=ticket.id;render();}};
 buttons.append(discard);
 if(deleteArmed===ticket.id){
  const cancel=el('button','Cancelar');cancel.type='button';cancel.onclick=()=>{deleteArmed=null;render();};buttons.append(cancel);
 }
 heading.append(buttons);
  dest.append(heading);showPhotos(ticket,dest);if(run.message)dest.append(el('p',run.message,'notice'));host.append(dest);
  if(!ticket.legs.length){dest.append(el('p','Aún no tiene selecciones. Elígelo arriba para agregarle capturas.','muted'));continue;}
 const sum={hit:0,miss:0,push:0,wait:0}, groups=new Map();
 for(const x of ticket.legs){
  const id=x.a+'-'+x.h;if(!groups.has(id))groups.set(id,[]);groups.get(id).push(x);
  sum[grade(x,dataRows.get(id),isActive).key]++;
 }
 const meter=el('progress',undefined,'meter hit');meter.max=ticket.legs.length;meter.value=sum.hit;meter.setAttribute('aria-label','Selecciones cumplidas');dest.append(meter);
 dest.append(el('p',ticket.legs.length+(ticket.legs.length===1?' selección · ':' selecciones · ')+sum.hit+' cumplidas · '+sum.wait+' pendientes · '+sum.miss+' falladas'+(sum.push?' · '+sum.push+' justo en la línea':''),'ticket-tally'));
 for(const [id,legs] of groups){
  const data=dataRows.get(id),game=data?.game,sc=game?scores(game):null,s=game?statusOf(game):{},hasScore=sc&&Number.isFinite(sc.a)&&Number.isFinite(sc.h)&&(running(s)||finished(s)),x=legs[0];
  const box=el('article',undefined,'ticketgame'), h=el('h3',abbr(x.a)+' @ '+abbr(x.h));
  const headerRow=el('div',undefined,'split matchTitle');headerRow.append(h);
  if(hasScore)h.textContent=abbr(x.a)+' '+sc.a+' – '+sc.h+' '+abbr(x.h);
  if(game?.id&&/^\d+$/.test(String(game.id))){
   const a=el('a','Ficha del partido');a.href='#ficha-nba-'+game.id;a.rel='noopener';a.target='_blank';headerRow.append(a);
  }
  Portraits.score(h,'nba',x.a,x.h);box.append(headerRow);
  if(hasScore){const lead=sc.a===sc.h?'Empatado':abbr(sc.a>sc.h?x.a:x.h)+' +'+Math.abs(sc.a-sc.h);box.append(el('p',sessionLine(s),'matchClock'),el('p',lead+' · '+(sc.a+sc.h)+' puntos · '+legs.filter(l=>grade(l,data,isActive).key==='hit').length+'/'+legs.length+' cumplidas','notice'));}
  else if(game)box.append(el('p',sessionLine(s)+(game.date&&!running(s)?' · '+localHour(new Date(game.date))+' RD':''),'notice'));
  else box.append(el('p',isActive?'Esperando datos para la fecha elegida.':'Sin seguimiento activo.','notice'));
  if(data?.box&&running(s)){
    const bs=data.box.header?.competitions?.[0]?.status;
    if(bs?.displayClock&&bs.displayClock!==s.displayClock)box.append(el('p','Corte de jugadores: '+sessionLine(bs)+'.','notice'));
  }
  for(const l of legs){
   const v=grade(l,data,isActive),row=el('div',undefined,'ticketleg'),d=el('div',undefined,'ticket-leg-copy');
   const symbol={hit:'✓',miss:'×',wait:'…',push:'='}[v.key], stateName={hit:'Cumplió',miss:'No cubrió',wait:'Pendiente',push:'Justo en la línea'}[v.key];
   const icon=el('span',symbol,'ticket-mark ticket-mark-'+v.key);icon.setAttribute('role','img');icon.setAttribute('aria-label',stateName);
   const caption=el('strong',selectionName(l)), detail=el('p',v.text,'notice ticket-'+v.key);
   if(isActive&&!teamMarkets.includes(l.market)&&playerOnCourt(data,l)){
    const indicator=el('span','En cancha','ticket-on-court');
    indicator.title='En cancha según la última actualización';
    if(Object.hasOwn(comboParts,l.market))detail.prepend(indicator,' · ');
    else caption.append(' ',indicator);
   }
   d.append(caption,detail);row.append(icon,d);if(!teamMarkets.includes(l.market))Portraits.player(d,'nba',l.person,l.a,l.h,l.clubId,data?.box);
   if(Number.isFinite(v.value)){
    const bar=el('progress',undefined,'meter '+v.key);bar.max=Math.max(1,v.meta+(l.dir==='under'?1:0));bar.value=v.value;bar.setAttribute('aria-label',selectionName(l));d.append(bar);
    const clock=/^(\d+):(\d{2})/.exec(s.displayClock||''),mins=clock?12*s.period-Number(clock[1])-Number(clock[2])/60:0;
    if(running(s)&&mins>=6&&mins<48&&s.period<=4&&v.key==='wait'){
     const tip=el('details',undefined,'pace');tip.append(el('summary','Proyección · '+fmt(Math.round(v.value*480/mins)/10)),el('p','Estimación a 48 minutos según el ritmo del partido. No considera descansos ni prórrogas.'));d.append(tip)
    }
   }
   const rm=el('button','Quitar');rm.type='button';rm.setAttribute('aria-label','Quitar '+selectionName(l));
   rm.onclick=()=>{ticket.legs=ticket.legs.filter(x=>fingerprint(x)!==fingerprint(l));if(!ticket.legs.length){ticket.tracking='idle';stop(ticket);}persist();render();};row.append(rm);box.append(row);
  }
  dest.append(box);
 }
 }
}
const canPoll=()=>document.visibilityState==='visible'&&navigator.onLine!==false;
const hasTracking=()=>shelf.tickets.some(x=>rt(x.id).active);
function scheduleTracking(){
 clearTimeout(poll);poll=null;
 if(!canPoll()||!hasTracking())return;
 const live=shelf.tickets.some(x=>{const r=rt(x.id);return r.active&&!r.feedFailed&&[...r.rows.values()].some(y=>running(statusOf(y.game))&&statusOf(y.game).type?.name!=='STATUS_HALFTIME')});
 poll=setTimeout(()=>{poll=null;if(canPoll()&&hasTracking())refresh();},live?LIVE_REFRESH_MS:AUTO_REFRESH_MS);
}
async function refresh(manual=null){
 if(!canPoll())return;
 clearTimeout(poll);poll=null;
 if(manual?.legs?.length)pendingManual.add(manual.id);
 if(inflight){queued=true;return;}
 const requested=new Set(pendingManual);pendingManual.clear();
 const work=shelf.tickets.filter(x=>x.legs.length&&(rt(x.id).active||requested.has(x.id)));if(!work.length)return;
 inflight=true;const boards=new Map(), boxes=new Map();
 const memo=(cache,k,load)=>{if(!cache.has(k))cache.set(k,load());return cache.get(k);};
 try{
  await Promise.all(work.map(async ticket=>{
   const r=rt(ticket.id),date=ticket.date,generation=r.generation;
   const valid=()=>(r.active||requested.has(ticket.id))&&r.generation===generation&&date===ticket.date;
   if(!r.checkedAt||requested.has(ticket.id))r.message='Consultando marcadores y estadísticas…';
   if(state.id===ticket.id)syncView();
   try{
    const board=await memo(boards,date,()=>scoreboard(date)),jobs=new Map();
    for(const leg of ticket.legs){
     const id=leg.a+'-'+leg.h,g=(board.events||[]).find(e=>isMatch(leg,pair(e)));if(!g)continue;
     const prev=jobs.get(id);jobs.set(id,{game:g,needsBox:Boolean(prev?.needsBox||(!teamMarkets.includes(leg.market)&&(running(statusOf(g))||finished(statusOf(g)))))});
    }
    await Promise.all([...jobs.values()].map(async x=>{
     if(!x.needsBox)return;
     const cached=[...r.rows.values()].find(y=>String(y.game?.id)===String(x.game.id)&&finished(statusOf(y.game))&&y.box);
     if(finished(statusOf(x.game))&&cached&&!requested.has(ticket.id)){x.box=cached.box;return;}
     try{x.box=await memo(boxes,String(x.game.id),()=>get('summary?event='+encodeURIComponent(x.game.id)));}catch{x.box=null;}
    }));
    if(!valid())return;
    r.feedFailed=[...jobs.values()].some(x=>x.needsBox&&!x.box);
    if(r.active)sendTicketChanges(ticket,jobs);
    r.rows=jobs;r.checkedAt=new Date();r.message='Corte: '+cutHour(r.checkedAt)+' RD'+(jobs.size?'':' · No encontré esos partidos en esta fecha.');
    const total=new Set(ticket.legs.map(x=>x.a+'-'+x.h)).size;
    if(jobs.size===total&&[...jobs.values()].every(x=>finished(statusOf(x.game))&&(!x.needsBox||x.box))){
     r.active=false;r.done=true;r.message='Partidos finalizados · corte '+cutHour(r.checkedAt)+' RD. No es la liquidación de SuperBets.';
    }
   }catch{
    if(valid())r.feedFailed=true;
    if(valid())r.message=r.checkedAt?'No se pudo actualizar. Se muestra el corte anterior de '+cutHour(r.checkedAt)+' RD.':(r.active?'No se pudo obtener los datos. Volveré a intentar en el siguiente corte.':'No se pudo obtener los datos. Pulsa «Actualizar» para intentarlo de nuevo.');
   }
  }));
 }finally{
  inflight=false;
  syncView();drawTabs();render();
  if(queued){queued=false;if(canPoll())queueMicrotask(refresh);}
  else scheduleTracking();
 }
}
function stop(ticket=state){
 const r=rt(ticket.id);r.active=false;r.done=false;r.generation++;
 if(!hasTracking()){clearTimeout(poll);poll=null;}
 syncView();drawTabs();
}
function toggleTracking(ticket){
 const r=rt(ticket.id);
 if(r.active){ticket.tracking='paused';stop(ticket);persist();r.message='Seguimiento pausado.';syncView();render();return;}
 ensureTracking(ticket);
}
function armTracking(ticket){
 if(!ticket.legs.length||!ticket.date)return false;
 const r=rt(ticket.id);ticket.tracking='auto';
 if(!r.active){r.active=true;r.done=false;r.generation++;r.message='Seguimiento activo. Consultando datos…';}
 return true;
}
function watchTracking(){
 if(canPoll())refresh();
}
function ensureTracking(ticket){
 if(!armTracking(ticket)){if(ticket===state)set('ticketLiveStatus','Agrega una selección y elige la fecha del boleto.');return;}
 persist();syncView();drawTabs();render();watchTracking();
}
$('ticketStart').onclick=()=>toggleTracking(state);
$('ticketRefresh').onclick=()=>refresh(state);
function trackingVisibility(){clearTimeout(poll);poll=null;if(canPoll()&&hasTracking()&&!inflight)refresh();}
document.addEventListener('visibilitychange',trackingVisibility);
window.addEventListener('offline',trackingVisibility);
window.addEventListener('online',trackingVisibility);
$('ticketDate').value=state.date;$('ticketName').value=state.name;$('ticketDate').onchange=()=>{
 const val=$('ticketDate').value;if(!isDate(val))return;
 ocrJob++;set('ticketImportStatus','');
 const resume=state.tracking==='auto';stop();const r=rt(state.id);state.date=val;r.checkedAt=null;r.rows=new Map();r.message='Fecha actualizada.';
 if(resume&&state.legs.length)ensureTracking(state);else{persist();syncView();drawTabs();render();}
};
const teams=NBA_TEAMS.slice().sort((a,b)=>a.displayName.localeCompare(b.displayName,'es'));
for(const id of ['ticketAway','ticketHome'])$(id).append(new Option('Elige un equipo',''),...teams.map(t=>new Option(t.displayName,String(t.id))));
for(const [id,name] of Object.entries(markets))$('ticketMarket').append(new Option(name,id));
function formMarket(){const v=$('ticketMarket').value;$('ticketPersonWrap').hidden=teamMarkets.includes(v);$('ticketSideWrap').hidden=!['spread','win'].includes(v);$('ticketDirWrap').hidden=['spread','win'].includes(v);$('ticketLineWrap').hidden=v==='win';$('ticketLine').required=v!=='win';$('ticketPerson').required=!teamMarkets.includes(v);}
$('ticketMarket').onchange=formMarket;formMarket();
$('ticketForm').addEventListener('submit',e=>{
 e.preventDefault();const a=$('ticketAway').value,h=$('ticketHome').value,market=$('ticketMarket').value,person=teamMarkets.includes(market)?'':cleanPlayer($('ticketPerson').value);
 const line=market==='win'?0:amount($('ticketLine').value.trim()),dir=['spread','win'].includes(market)?'over':$('ticketDir').value,side=$('ticketSide').value;
 if(!a||!h||a===h||(!person&&!teamMarkets.includes(market))||!Number.isFinite(line)||line<(market==='spread'?-100:0)||line>400){set('ticketFormStatus','Revisa los equipos, el nombre y la línea.');return;}
 add([{a,h,market,person,line,dir,side}],false);if(state.tracking!=='paused')ensureTracking(state);set('ticketFormStatus','Selección agregada.');$('ticketLine').value='';
});
let restored=false;
for(const ticket of shelf.tickets){if(ticket.tracking==='auto'&&armTracking(ticket))restored=true;}
persist();syncView();drawTabs();render();if(restored)watchTracking();
})();
