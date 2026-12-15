(()=>{
const demo=document.getElementById('demo');
demo.innerHTML='<div class="split"><span class="previewLabel">VISTA PREVIA · DATOS SIMULADOS</span><button id="showDemo">Probar boleto de ejemplo</button></div><div id="gameDemo" hidden></div>';
const game=document.getElementById('gameDemo'),button=document.getElementById('showDemo');
let step=0;
const clubs=['PHI','PHI','BOS','BOS','MIA','MIA','ORL','ORL'],photos=[4431678,3059318,4065648,3917376,4066261,4395725,4432573,4566434];
const entries=[['Tyrese Maxey','Puntos',22,18,21,25],['Joel Embiid','Rebotes',9,9,10,11],['Jayson Tatum','Asistencias',8,6,7,8],['Jaylen Brown','Triples',3,3,4,4],['Bam Adebayo','Puntos + rebotes + asistencias',31,26,30,34],['Tyler Herro','Puntos',19,11,14,16],['Paolo Banchero','Tapones',2,2,2,3],['Franz Wagner','Rebotes',7,5,7,8]];
function paint(){
 const hit=entries.filter(x=>x[step+3]>=x[2]).length;
 game.innerHTML='<p>2 partidos · 8 selecciones · '+hit+' cumplidas · '+(8-hit)+(step===2?' falladas':' pendientes')+'</p><div class="tools"><button id="advance">'+(step===2?'Reiniciar':'Avanzar partido')+'</button><button id="readSample">Probar lector</button></div><p role="status">'+(step===1?'Aviso de prueba · Franz Wagner llegó a 7 rebotes.':step===2?'Aviso de prueba · Partido finalizado.':'')+'</p>';
 const grids=[['PHI','BOS',[82,98,112],[78,96,107],['3.er cuarto · 02:00 · 14:00 por jugar','4.º cuarto · 06:00','Final']],['MIA','ORL',[55,84,105],[59,80,109],['Descanso · 24:00 por jugar','3.er cuarto · 01:00 · 13:00 por jugar','Final']]].map(([a,h,away,home,times],idx)=>{
 const box=document.createElement('article');box.className='ticketgame';
 const x=away[step],y=home[step],ok=entries.slice(idx*4,idx*4+4).filter(v=>v[step+3]>=v[2]).length;
 box.innerHTML='<div class="matchTitle"><h3>'+a+' '+x+' – '+y+' '+h+'</h3></div><p class="matchClock">'+times[step]+'</p><p class="notice">'+(x>y?a:h)+' +'+Math.abs(x-y)+' · '+(x+y)+' puntos · '+ok+'/4 cumplidas</p><div class="sampleGrid"></div>';const btn=document.createElement('button');btn.textContent='Ver ficha';btn.onclick=()=>window.sampleGame(idx,step);box.querySelector('.matchTitle').append(btn);Portraits.score(box.querySelector('h3'),'nba',a,h);game.append(box);return box.lastChild});
 entries.forEach(([name,market,goal,...values],i)=>{
 const v=values[step],state=v>=goal?'hit':step===2?'miss':'wait',d=document.createElement('details');
 d.innerHTML='<summary><small>'+market+' · Más de '+(goal-.5)+'</small><strong>'+name+' · '+v+'/'+goal+'</strong><progress class="meter '+state+'" max="'+goal+'" value="'+v+'"></progress>'+(state==='hit'?'✓ Cumplida':state==='miss'?'× Fallada':'Faltan '+(goal-v))+'</summary>'+(i===4?['16 pts + 6 reb + 4 ast','18 pts + 7 reb + 5 ast','22 pts + 7 reb + 5 ast'][step]+'<br>':'')+(step===2?'Resultado final':'Proyección por ritmo · '+(48*v/(i<4?[34,42]:[24,35])[step]).toFixed(1));Portraits.player(d.querySelector('summary'),'nba',name,null,null,clubs[i],null,photos[i]);grids[i<4?0:1].append(d)});
 document.getElementById('advance').onclick=()=>{step=(step+1)%3;paint()};
 document.getElementById('readSample').onclick=()=>{const raw='PHI 76ers @ BOS Celtics\n'+entries.map(([n,m,g],i)=>(i===4?'MIA Heat @ ORL Magic\n':'')+m+'\n'+n+' ('+clubs[i]+')'+' Más de '+(g-.5)).join('\n');game.querySelector('[role=status]').textContent=window.readExample(raw)+'/8 selecciones identificadas por el lector. No se guardan.'};
}
button.onclick=()=>{game.hidden=!game.hidden;button.textContent=game.hidden?'Probar boleto de ejemplo':'Cerrar ejemplo';paint()};
})();
