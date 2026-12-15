'use strict';
const SilverAlerts=(()=>{
 const snapshotKey='silver-sport-alert-baselines-v1', historyKey='silver-sport-alert-history-v1';
 const dateFmt=new Intl.DateTimeFormat('es-DO',{timeZone:'America/Santo_Domingo',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
 const fmt=new Intl.NumberFormat('es-DO',{maximumFractionDigits:2});
 const by=id=>document.getElementById(id);
 const get=(key,base)=>{try{return JSON.parse(localStorage.getItem(key)??'null')??base;}catch{return base;}};
 let memory={},history=[],hideToast;
 const put=(key,data)=>{try{localStorage.setItem(key,JSON.stringify(data));}catch{}};
 const phrase={hit:'cumplió',miss:'no cubrió',push:'quedó justo en la línea',wait:'volvió a pendiente'};
 function delta(prev,next){
  const lines=[];
  for(const [id,v] of Object.entries(next)){
   const before=prev[id];if(!before)continue;
   if(v.type==='leg'){
    const parts=[];
    if(Number.isFinite(v.value)&&before.value!==v.value)parts.push(Number.isFinite(before.value)?fmt.format(before.value)+' → '+fmt.format(v.value):'ahora '+fmt.format(v.value));
    if(before.status!==v.status&&phrase[v.status])parts.push(phrase[v.status]);
    if(parts.length&&v.progress)parts.push(v.progress);
    if(parts.length)lines.push(v.name+': '+parts.join(' · '));
   }
  }
  return [...new Set(lines)];
 }
 function display(rows=get(historyKey,history)){
  const dst=by('noticeHistory');if(!dst)return;
  dst.replaceChildren();
  for(const x of rows.slice(0,12)){
   const item=document.createElement('li'), heading=document.createElement('strong'),time=document.createElement('span'),list=document.createElement('ul');
   heading.textContent=x.name+' · '+x.league.toUpperCase();time.className='notice';time.textContent=' '+dateFmt.format(x.when)+' RD';
   for(const line of x.lines){const li=document.createElement('li');li.textContent=line;list.append(li);}
   item.append(heading,time,list);dst.append(item);
  }
  if(!rows.length){const li=document.createElement('li');li.textContent='Todavía no hay cambios registrados. Vamos a empezar a comparar desde el próximo corte.';dst.append(li);}
 }
 function toast(entry){
  if(document.hidden)return;
  const live=by('noticeLive');if(!live)return;
  clearTimeout(hideToast);
  live.hidden=false;
  live.textContent=entry.name+': '+entry.lines.slice(0,3).join('. ')+(entry.lines.length>3?' · Más en Historial.':'');
  hideToast=setTimeout(()=>{live.hidden=true;live.textContent='';},8500);
 }
 function storeCut(league,ticket,rows){
  const id=[league,ticket.id,ticket.date].join(':'),now=Date.now(),all=get(snapshotKey,memory),prior=all[id];
  const compact=Object.fromEntries(rows.filter(x=>x.id).map(x=>[x.id,x]).slice(0,70));
  const next={...prior?.rows};
  for(const [k,row] of Object.entries(compact)){
   const prev=next[k];
   if(prev&&row.type==='leg'&&row.value===null&&row.status==='wait'&&Number.isFinite(prev.value))continue;
   if(prev&&row.type==='game'&&!row.score&&prev.score){row.score=prev.score;}
   next[k]=row;
  }
  all[id]={rows:next,time:now};
  memory=Object.fromEntries(Object.entries(all).filter(([,v])=>now-v.time<7*86400000).sort((a,b)=>b[1].time-a[1].time).slice(0,38));
  put(snapshotKey,memory);
  const lines=prior?delta(prior.rows,next):[];
  if(!lines.length)return lines;
  const entry={key:id,league,name:ticket.name||'Boleto',when:now,lines};
  const priorAlerts=get(historyKey,history);
  if(priorAlerts.some(e=>e.key===id&&now-e.when<7000&&JSON.stringify(e.lines)===JSON.stringify(lines)))return [];
  history=[entry,...priorAlerts].filter(x=>now-x.when<7*86400000).slice(0,30);
  put(historyKey,history);display(history);
  toast(entry);return lines;
 }
 function forget(league,ticketId){
  const lead=league+':'+ticketId+':';const all=get(snapshotKey,memory);
  for(const k of Object.keys(all))if(k.startsWith(lead))delete all[k];
  memory=all;put(snapshotKey,memory);
  history=get(historyKey,history).filter(x=>!x.key.startsWith(lead));put(historyKey,history);display(history);
  const live=by('noticeLive');if(live){live.hidden=true;live.textContent='';}
 }
 function bind(){
  window.addEventListener('storage',e=>{if(e.key===historyKey)display();});
  display();
 }
 return {storeCut,forget,bind,delta};
})();
SilverAlerts.bind();
