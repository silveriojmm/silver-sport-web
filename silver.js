(()=>{
const $=id=>document.getElementById(id),make=(tag,str,cls)=>{const e=document.createElement(tag);if(str)e.textContent=str;if(cls)e.className=cls;return e};
function fold(p,label){const d=make('details',null,'hint');p.before(d);d.append(make('summary',label),p)}
const tips=[...document.querySelectorAll('#mi-boleto>p:not([id]),#ticketSetup>p.notice')];fold(tips[0],'Cómo usar Mi boleto');tips[0].parentElement.append(...tips.slice(1));
document.querySelectorAll('.filterheader .sub,.hero-copy>.sub,#intro .sub,#apiGames .notice').forEach(p=>fold(p,'Cómo funciona'));
const quick=make('nav');quick.id='quick';quick.innerHTML='<a href="#explorar">Explorar</a><a href="#historial">Historial NBA</a><a href="#avisos">Avisos</a>'; $('primaryTicket').after(quick);
const dock=make('nav',null,'dock');dock.innerHTML='<a href="#marcadores">Marcadores</a><a class="special" href="#mi-boleto">Mi boleto</a><a href="#analizador">Análisis</a>';document.body.append(dock);
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||a.hash!==location.hash)return;
 if(['#avisos','#historial','#explorar'].includes(a.hash)){const t=$(a.hash.slice(1));if(t?.tagName==='DETAILS')t.open=true;t?.scrollIntoView()}else window.scrollTo({top:0})});
const panel=make('section',null,'panel');panel.id='explorar';panel.innerHTML='<div class="eyebrow">SILVER SPORT · NBA</div><h2>Explorar la NBA</h2><div id="extra"></div><div id="extraBody" aria-live="polite"></div>'; $('quick').after(panel);
const out=$('extraBody'),base='https://site.api.espn.com/apis/site/v2/sports/basketball/nba/';
let fav=[];function read(){try{const v=JSON.parse(localStorage.getItem('ss-fav')||'[]');fav=Array.isArray(v)?v.map(String):[]}catch{fav=[]}}read();
const favRank=t=>Number(fav.includes(String(t.id)));
const row=(a,b)=>{const r=make('div',null,'extraRow');r.append(make('strong',a),typeof b==='string'?make('span',b):b);out.append(r)};
const link=(url,str)=>{const a=make('a',str);a.href=url;a.target='_blank';a.rel='noopener';return a};
const pages=['Favoritos','Lesiones','Alineaciones','Noticias','Clasificación'];
let seq=0;
const get=async url=>{const r=await fetch(url,{signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error();return r.json()};
async function show(i){
 const n=++seq;out.replaceChildren();[...$('extra').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 if(i===0){
 const teams=[...NBA_TEAMS].sort((a,b)=>favRank(b)-favRank(a)||a.displayName.localeCompare(b.displayName));
 const picker=make('select');picker.setAttribute('aria-label','Equipo favorito');picker.add(new Option('Añadir equipo favorito',''));teams.filter(t=>!favRank(t)).forEach(t=>picker.add(new Option(t.displayName,t.id)));
 function toggle(id){fav=fav.includes(id)?fav.filter(v=>v!==id):[...fav,id];try{localStorage.setItem('ss-fav',JSON.stringify(fav))}catch{}document.dispatchEvent(new Event('favorites'));show(0)}
 picker.onchange=()=>{if(picker.value)toggle(picker.value)};out.append(picker);
 for(const t of teams.filter(favRank)){const b=make('button','Quitar');b.onclick=()=>toggle(String(t.id));row('★ '+t.displayName,b)}return}
 const paths=['','injuries','scoreboard','news','https://site.api.espn.com/apis/v2/sports/basketball/nba/standings'];
 out.textContent='Consultando datos…';
 try{const data=await get(i===4?paths[i]:base+paths[i]);if(n!==seq)return;out.replaceChildren();
 if(i===1)for(const t of data.injuries||[])for(const x of t.injuries||[])row(x.athlete?.displayName||'Jugador', [t.displayName,x.status,x.details?.type].filter(Boolean).join(' · '));
 if(i===2)for(const e of data.events||[]){if(!/^\d+$/.test(e.id))continue;const d=make('details'),body=make('div');d.append(make('summary',e.name),body);out.append(d);d.ontoggle=async()=>{if(!d.open||body.childNodes.length)return;body.textContent='Consultando…';try{const x=await get(base+'summary?event='+e.id);body.replaceChildren();for(const t of x.boxscore?.players||[]){const names=t.statistics?.[0]?.athletes?.filter(a=>a.starter).map(a=>a.athlete.displayName)||[];body.append(make('p',t.team.displayName+' · '+(names.join(', ')||'Sin quinteto confirmado')))}}catch{body.replaceChildren()}if(!body.childNodes.length)body.textContent='Sin alineación confirmada.';body.append(link('#ficha-nba-'+e.id,'Ficha del partido'))}}
 if(i===3)for(const x of data.articles||[]){const url=x.links?.web?.href;if(/^https:\/\//.test(url))row(x.headline,link(url,'Leer noticia'))}
 if(i===4)for(const c of data.children||[]){out.append(make('h3',c.name));for(const e of c.standings?.entries||[]){const stat=k=>e.stats.find(v=>v.name===k)?.displayValue||'–';row(e.team.displayName,stat('wins')+' G · '+stat('losses')+' P')}}
 if(!out.childNodes.length)out.textContent='Sin datos confirmados por ahora. ';
 }catch{if(n!==seq)return;out.textContent='No se pudieron obtener los datos. '}
 out.append(link('https://www.espn.com/nba/'+['','injuries','scoreboard','','standings'][i],'Más información'))
}
pages.forEach((p,i)=>{const b=make('button',p);b.onclick=()=>show(i);$('extra').append(b)});show(0);
document.addEventListener('favorites',()=>{read();if($('extra').firstElementChild.getAttribute('aria-pressed')==='true')show(0)});
const hist=make('details',null,'panel');hist.id='historial';hist.append(make('summary','Historial de boletos NBA'));quick.after(hist);
hist.ontoggle=()=>{if(!hist.open)return;hist.replaceChildren(hist.firstChild);const cards=[...$('ticketResults').children];for(const c of cards){const b=make('button',c.querySelector('h3').textContent+' · '+c.querySelector('.notice').textContent);b.onclick=()=>c.scrollIntoView();hist.append(b,make('p',c.querySelector('.ticket-tally')?.textContent||'Sin selecciones'))}};
})();
