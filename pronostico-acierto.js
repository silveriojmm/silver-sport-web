'use strict';
(function(){
 const forecast=document.getElementById('pronostico');if(!forecast)return;
 const symbol=/[🔴🟡🟢⚪🔵🟠⚫🟤●○]\uFE0F?/gu;
 const states={'🟡':'En observación','⚪':'Comparación','🟢':'Recomendada','🔴':'No recomendada'};
 function nodes(el){
  const list=[], walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let node;
  while((node=walker.nextNode()))list.push(node);
  return list;
 }
 function addRate(cell,historicOnly=false){
  const pattern=historicOnly?/\b((?:100(?:[.,]0+)?|\d{1,2}(?:[.,]\d+)?)\s*%)(?=\s+hist[oó]rico\b)/iu:
   /(?:[🔴🟡🟢⚪🔵🟠⚫🟤●○]\uFE0F?\s*)?\b((?:100(?:[.,]0+)?|\d{1,2}(?:[.,]\d+)?)\s*%)/u;
  for(const node of nodes(cell)){
   if(node.parentElement?.closest('.forecast-hit-rate'))continue;
   const match=node.data.match(pattern);if(!match)continue;
   const value=Number.parseFloat(match[1].replace(',','.'));
   const marker=document.createElement('span');marker.className='forecast-hit-dot';marker.dataset.hitBand=value>=90?'green':value>=80?'yellow':'red';
   marker.setAttribute('aria-hidden','true');
   const wrap=document.createElement('span');wrap.className='forecast-hit-rate';wrap.append(marker,document.createTextNode(match[1]));
   const part=node.splitText(match.index);part.splitText(match[0].length);part.replaceWith(wrap);break;
  }
 }
 const isRate=text=>/^%\s*(?:de\s+)?(?:acierto(?:\s+hist[oó]rico)?|victorias)$/i.test(text.trim());
 for(const table of forecast.querySelectorAll('table')){
  const cols=[...(table.tHead?.rows[0]?.cells||[])].flatMap((th,i)=>isRate(th.textContent)?[i]:[]);
  for(const group of table.tBodies)for(const row of group.rows)for(const i of cols)if(row.cells[i])addRate(row.cells[i]);
 }
 for(const entry of forecast.querySelectorAll('.sf17-detail'))addRate(entry,true);
 for(const node of nodes(forecast)){
  if(!node.data.match(symbol))continue;
  const parent=node.parentElement;
  const rank=parent?.closest('tr[data-ranking-state]')&&/^[🔴🟡🟢⚪🔵🟠⚫🟤●○]\uFE0F?\s*\d+\s*$/u.test(node.data.trim());
  node.data=node.data.replace(symbol,raw=>{
   const label=states[raw.replace('\uFE0F','')];return rank||!label?'':label+' ·';
  }).replace(/^[ \t]+/,'');
 }
})();
