'use strict';
window.SilverLines=(()=>{
 const format=value=>String(value).replace('.',',');
 function parse(text,min=0){
   const raw=String(text).trim(), value=Number(raw.replace(',','.'));
   return /^-?\d+(?:[.,]\d+)?$/.test(raw)&&Number.isFinite(value)&&value>=min&&value<=999?value:null;
 }
 function bind(input,minus,plus,{min=()=>0,fallback=()=>0,ready=()=>{},invalid=()=>{}}={}){
   function update(){
     const raw=parse(input.value,min());
     input.setAttribute('aria-invalid',String(raw===null&&input.value.trim()!==''));
     if(raw!==null)ready(raw);else invalid();
   }
   function step(sign){
     const current=parse(input.value,min())??fallback();
     const digits=(String(current).split('.')[1]||'').length;
     const next=Math.min(999,Math.max(min(),Number((current+sign*.5).toFixed(Math.max(1,digits)))));
     input.value=format(next);input.dispatchEvent(new Event('input',{bubbles:true}));
   }
   input.addEventListener('input',update);
   input.addEventListener('keydown',e=>{
     if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();step(e.key==='ArrowUp'?1:-1);}
   });
   minus.addEventListener('click',()=>step(-1));
   plus.addEventListener('click',()=>step(1));
   return {update};
 }
 function outcome(value,dir,line){
   if(!Number.isFinite(value))return 'missing';
   if(value===line&&dir!=='atleast')return 'push';
   return (dir==='over'?value>line:dir==='under'?value<line:value>=line)?'hit':'miss';
 }
 function tally(values,dir,line){
   let hits=0,pushes=0,played=0,total=0;
   for(const v of values){
     const r=outcome(v,dir,line);if(r==='missing')continue;
     played++;total+=v;
     if(r==='hit')hits++;if(r==='push')pushes++;
   }
   const graded=played-pushes;
   return {hits,pushes,graded,rate:graded?hits/graded:null,avg:played?total/played:null};
 }
 return {format,parse,bind,outcome,tally};
})();
