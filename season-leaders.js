'use strict';
(()=>{
 const batting={battingAverage:'Promedio de bateo (AVG)',homeRuns:'Jonrones',runsBattedIn:'Carreras impulsadas',hits:'Hits',stolenBases:'Bases robadas',runs:'Carreras anotadas',onBasePercentage:'Porcentaje de embasarse (OBP)',sluggingPercentage:'Slugging (SLG)',onBasePlusSlugging:'OPS'};
 const pitching={earnedRunAverage:'Efectividad (ERA)',strikeouts:'Ponches',wins:'Victorias',saves:'Salvamentos',walksAndHitsPerInningPitched:'WHIP',inningsPitched:'Entradas lanzadas',holds:'Ventajas preservadas (HLD)'};
 const nba={'offensive.avgPoints':'Puntos por juego','general.avgRebounds':'Rebotes por juego','offensive.avgAssists':'Asistencias por juego','offensive.avgThreePointFieldGoalsMade':'Triples por juego','defensive.avgSteals':'Robos por juego','defensive.avgBlocks':'Tapones por juego','offensive.fieldGoalPct':'% de tiros de campo','offensive.threePointFieldGoalPct':'% de triples','offensive.freeThrowPct':'% de tiros libres','general.doubleDouble':'Dobles-dobles','general.tripleDouble':'Triples-dobles','offensive.points':'Puntos totales','general.rebounds':'Rebotes totales','offensive.assists':'Asistencias totales'};
 const nhl={'offensive.points':'Puntos','offensive.goals':'Goles','offensive.assists':'Asistencias','general.plusMinus':'Más/menos (+/–)','offensive.powerPlayGoals':'Goles en superioridad','offensive.gameWinningGoals':'Goles decisivos','offensive.shotsTotal':'Tiros a puerta','general.wins':'Victorias de porteros','defensive.saves':'Atajadas','defensive.shutouts':'Porterías a cero'};
 const groups={hitting:batting,pitching};
 // Categories are presentation groups only; the source fields and rankings remain unchanged.
 const ordered=(all,keys)=>Object.fromEntries(keys.map(key=>[key,all[key]]).filter(([,label])=>label));
 const leagues={
  nba:[
   ['puntos','Producción por juego',ordered(nba,['offensive.avgPoints','offensive.avgAssists','general.avgRebounds','offensive.avgThreePointFieldGoalsMade'])],
   ['defensa','Defensa',ordered(nba,['defensive.avgSteals','defensive.avgBlocks'])],
   ['eficiencia','Eficiencia de tiro',ordered(nba,['offensive.fieldGoalPct','offensive.threePointFieldGoalPct','offensive.freeThrowPct'])],
   ['totales','Totales y actuaciones',ordered(nba,['offensive.points','general.rebounds','offensive.assists','general.doubleDouble','general.tripleDouble'])]
  ],
  nhl:[
   ['ataque','Producción ofensiva',ordered(nhl,['offensive.points','offensive.goals','offensive.assists','offensive.shotsTotal'])],
   ['impacto','Impacto y situaciones especiales',ordered(nhl,['general.plusMinus','offensive.powerPlayGoals','offensive.gameWinningGoals'])],
   ['porteria','Porteros',ordered(nhl,['general.wins','defensive.saves','defensive.shutouts'])]
  ]
 };
 const zone='America/Santo_Domingo',cache=new Map(),busy=new Map();
 const safe=v=>String(v??'').slice(0,90);
 const number=v=>typeof v==='number'?Number.isFinite(v):/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)%?$/.test(String(v??'').trim());
 const node=(tag,s='')=>{const n=document.createElement(tag);n.textContent=s;return n};
 function year(league){
  const d=new Intl.DateTimeFormat('sv-SE',{timeZone:zone}).format(new Date()),y=Number(d.slice(0,4)),m=Number(d.slice(5,7));
  return y-(m<(league==='lidom'?8:3)?1:0);
 }
 function options(league,group){return groups[group]&&(league==='mlb'||league==='lidom')?groups[group]:league==='nhl'?nhl:nba}
 // Player IDs are the MLB StatsAPI person IDs, including winter league players.
 // Only confirmed portraits are mapped; the MLB CDN may return generic art with HTTP 200.
 const mlbPortraitIDs={"683083":"4728688","802415":"4679983","677951":"42403","691718":"4717833","665487":"35983","608070":"32801","682928":"42402","672640":"41917","665923":"39680","664983":"41197","665833":"39712","682829":"4917694","666152":"42987","647304":"35066","701538":"4872691","681082":"42417","805999":"5208019","656941":"33712","624413":"37498","670541":"36018","691406":"4905921","696100":"4416591","621566":"32767","700250":"5016968","646240":"33859","808959":"4872595","672960":"5134636","678246":"42453","701398":"5080771","695657":"4872685","571448":"31261","671277":"40459","592518":"31097","575929":"32532","660271":"39832","695578":"4918256","695506":"4926296","671739":"42470","571970":"33303","694192":"4917869","672515":"42464","693304":"4311634","681198":"5014349","650490":"33481","518692":"30193","800050":"4619649","678882":"4987382","686948":"4810190","689414":"4725251","701807":"4925604","545361":"30836","680757":"41996","547180":"30951","805808":"5149072","807712":"4977664","803011":"5207167","682985":"42179","672695":"41355","676475":"4345070","691023":"4684778","668930":"41179","666176":"40854","661388":"39895","670623":"39706","608324":"34886","687263":"4666100","668804":"38980","607208":"33710","671056":"41889","666182":"38904","663538":"41219","694819":"5080761","668909":"4345076","656302":"34943","693645":"5134581","650911":"42359","666200":"39667","672282":"4326697","669302":"41221","594798":"32796","676917":"4308037","519242":"30948","694973":"4719507","690997":"4433874","800048":"4619898","554430":"31267","680732":"4867679","695505":"4927516","808967":"4872587","656876":"42584","677952":"41282","693433":"4629089","608379":"32640","645261":"35241","593958":"32675","676440":"4345278","650633":"40429","669358":"39639","702070":"4417208","667755":"40973","687330":"5001153","643511":"34026","683769":"4187661","669276":"41455","687396":"5116839","681870":"5194333","660825":"41939","676477":"39674","656848":"41824","702193":"5007765","596133":"33770","664076":"36429","682842":"4917865","656546":"33841","666277":"4917836","641329":"40884","671922":"4987924","695243":"4730225","676617":"41509","670280":"38303","547973":"30442","686973":"4917888","661395":"41109","656641":"3210625","656730":"40080","662253":"40939","623352":"32760","656945":"35135","672782":"42898","682254":"4424112","656492":"33773","676879":"41325","665862":"41433","668227":"36488","664040":"39961","650333":"39572","641343":"35013","673548":"4142424","605137":"32517","671737":"42480","592332":"32667","607259":"33372","684007":"5134630","543243":"32082","592662":"32175","676609":"42135","669373":"42409","670970":"40917","668941":"40456","595345":"33716","641941":"33403","445276":"29630","664126":"42180","592773":"33301","656271":"39945","628452":"33618","623149":"35009"};
 const lidomPortraits={"606132":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/606132/headshot/67/current","660644":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/660644/headshot/67/current","593523":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/593523/headshot/67/current","570481":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/570481/headshot/67/current","542436":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/542436/headshot/67/current","672642":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/672642/headshot/67/current","516631":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/516631/headshot/67/current","623912":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/623912/headshot/67/current","516809":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/516809/headshot/67/current","466988":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/466988/headshot/67/current","664314":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/664314/headshot/67/current","665482":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/665482/headshot/67/current","645302":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/645302/headshot/67/current","666801":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/666801/headshot/67/current","593647":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/593647/headshot/67/current","623507":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/623507/headshot/67/current","592530":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/592530/headshot/67/current","665750":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/665750/headshot/67/current","660821":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/660821/headshot/67/current","570256":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/570256/headshot/67/current","545333":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/545333/headshot/67/current","573669":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/573669/headshot/67/current","642451":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/642451/headshot/67/current","656061":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/656061/headshot/67/current","622569":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/622569/headshot/67/current","665734":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/665734/headshot/67/current","570488":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/570488/headshot/67/current","675195":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/675195/headshot/67/current","605795":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/605795/headshot/67/current","658431":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/658431/headshot/67/current","592361":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/592361/headshot/67/current","672851":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/672851/headshot/67/current","665733":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/665733/headshot/67/current","503449":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/503449/headshot/67/current","666818":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/666818/headshot/67/current","593576":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/593576/headshot/67/current","661269":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/661269/headshot/67/current","666659":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/666659/headshot/67/current","642601":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/642601/headshot/67/current","669993":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/669993/headshot/67/current","660822":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/660822/headshot/67/current","608167":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/608167/headshot/67/current","593833":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/593833/headshot/67/current","544836":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/544836/headshot/67/current","517008":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/517008/headshot/67/current","684871":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/684871/headshot/67/current","622256":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/622256/headshot/67/current","683522":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/683522/headshot/67/current","642770":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/642770/headshot/67/current","682489":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/682489/headshot/67/current","656008":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/656008/headshot/67/current","501697":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/501697/headshot/67/current","570663":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/570663/headshot/67/current","650496":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/650496/headshot/67/current","665625":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/665625/headshot/67/current","666619":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/666619/headshot/67/current","683014":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/683014/headshot/67/current","625510":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/625510/headshot/67/current","666768":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/666768/headshot/67/current","622772":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/622772/headshot/67/current","641703":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/641703/headshot/67/current","672710":"https://img.mlbstatic.com/mlb-photos/image/upload/w_120,q_auto:best/v1/people/672710/headshot/67/current","691277":"https://a.espncdn.com/i/headshots/mlb/players/full/4989046.png","641555":"https://a.espncdn.com/i/headshots/mlb/players/full/41644.png","699073":"https://a.espncdn.com/i/headshots/mlb/players/full/5124162.png","669384":"https://a.espncdn.com/i/headshots/mlb/players/full/41291.png","699024":"https://a.espncdn.com/i/headshots/mlb/players/full/5124076.png","672442":"https://a.espncdn.com/i/headshots/mlb/players/full/5196250.png","682274":"https://a.espncdn.com/i/headshots/mlb/players/full/4916585.png","682927":"https://a.espncdn.com/i/headshots/mlb/players/full/4912412.png","642376":"https://a.espncdn.com/i/headshots/mlb/players/full/5125168.png","682617":"https://a.espncdn.com/i/headshots/mlb/players/full/41198.png","684516":"https://a.espncdn.com/i/headshots/mlb/players/full/5137263.png","682622":"https://a.espncdn.com/i/headshots/mlb/players/full/41307.png","671277":"https://a.espncdn.com/i/headshots/mlb/players/full/40459.png","677595":"https://a.espncdn.com/i/headshots/mlb/players/full/40978.png","679885":"https://a.espncdn.com/i/headshots/mlb/players/full/5116851.png","682663":"https://a.espncdn.com/i/headshots/mlb/players/full/5132014.png","691182":"https://a.espncdn.com/i/headshots/mlb/players/full/4917787.png","699214":"https://a.espncdn.com/i/headshots/mlb/players/full/5332995.png","542303":"https://a.espncdn.com/i/headshots/mlb/players/full/31668.png","691176":"https://a.espncdn.com/i/headshots/mlb/players/full/42401.png","622761":"https://a.espncdn.com/i/headshots/mlb/players/full/33832.png","682634":"https://a.espncdn.com/i/headshots/mlb/players/full/42500.png","694025":"https://a.espncdn.com/i/headshots/mlb/players/full/5015567.png","669200":"https://a.espncdn.com/i/headshots/mlb/players/full/39947.png","679922":"https://a.espncdn.com/i/headshots/mlb/players/full/4722955.png","702352":"https://a.espncdn.com/i/headshots/mlb/players/full/5136077.png"};
 function ballPhoto(id,league){
  const key=String(id??'');
  if(!/^\d{1,10}$/.test(key))return '';
  if(league==='lidom')return lidomPortraits[key]||'';
  const espnID=mlbPortraitIDs[key];
  return espnID?'https://a.espncdn.com/i/headshots/mlb/players/full/'+espnID+'.png':'';
 }

 function espnPhoto(a){
  const url=a.headshot?.href??a.headshot;
  return typeof url==='string'&&/^https:\/\/a\.espncdn\.com\/i\/headshots\//.test(url)?url:'';
 }
 const lidomLogo=id=>/^(667|668|669|670|671|672)$/.test(String(id??''))?'equipo-lidom-'+id+'.svg':'';
 function playerCell(name,photo,alternate,teamLogo,teamName,meta,l){
  const cell=node('td',''),label=node('span',''),identity=node('span',''),portrait=node('span',name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase());
  label.className='leader-player';portrait.className='leader-avatar';portrait.setAttribute('aria-hidden','true');
  const request=(url,second)=>{
   if(!url){if(second)request(second,'');return;}
   const image=node('img','');image.alt='';image.width=35;image.height=35;image.className='leader-photo-loading';image.loading='lazy';image.decoding='async';image.referrerPolicy='no-referrer';
   const fail=()=>{image.remove();if(second)request(second,'')};
   image.addEventListener('load',()=>{if(image.naturalWidth>1){image.className='';portrait.title='Foto de '+name;portrait.replaceChildren(image)}else fail()},{once:true});
   image.addEventListener('error',fail,{once:true});portrait.append(image);image.src=url;
  };
  request(photo,alternate);
  const playerName=window.SilverAthleteProfile?.button(l,meta||{},name)||node('span',name),team=meta?.club?window.SilverAthleteProfile?.teamButton(l,{id:meta.club,name:meta.clubName||teamName,code:meta.clubCode,logo:teamLogo},teamName)||node('span',teamName):node('span',teamName||'–');
  identity.className='leader-identity';playerName.classList.add('leader-name');team.classList.add('leader-team-name');
  if(teamLogo){const badge=node('img','');badge.alt='';badge.width=19;badge.height=19;badge.className='leader-club-badge';badge.loading='lazy';badge.decoding='async';badge.addEventListener('error',()=>badge.remove(),{once:true});badge.src=teamLogo;team.prepend(badge);}

  identity.append(playerName,team);label.append(portrait,identity);cell.append(label);return cell;
 }
 function baseball(data,stat,y,l){
  const category=data.leagueLeaders?.find(x=>x.season==String(y)&&x.leaderCategory===stat);
  const players=(category?.leaders||[]).filter(x=>x.person?.fullName&&number(x.value)&&(l!=='lidom'||String(x.league?.id)==='131'));
  return {season:l==='lidom'?y+'–'+String(y+1).slice(-2):String(y),rows:players.slice(0,20).map(x=>[safe(x.rank),safe(x.person.fullName),safe(x.team?.name||'–'),safe(x.value),ballPhoto(x.person.id,l),'',l==='lidom'?lidomLogo(x.team?.id):/^\d{2,4}$/.test(String(x.team?.id||''))?'https://www.mlbstatic.com/team-logos/'+x.team.id+'.svg':'',{id:x.person.id,name:x.person.fullName,club:x.team?.id,clubName:x.team?.name}])}
 }
 function espn(data,code){
  const [group,stat]=code.split('.'),index=data.categories?.find(c=>c.name===group)?.names?.indexOf(stat)??-1;
  if(index<0)return {season:'',rows:[]};
  const used=new Set(),rows=[];
  for(const x of data.athletes||[]){
   const a=x.athlete,g=x.categories?.find(c=>c.name===group),v=g?.values?.[index],rank=g?.ranks?.[index];
   if(!a?.displayName||!number(v)||used.has(a.id))continue;
   used.add(a.id);
   const value=g.totals?.[index],current=a.teams?.find(t=>String(t.id)===String(a.teamId))||a.team,logos=a.teamLogos||current?.logos||[],logo=logos.find(x=>x.rel?.includes('default')&&/^https:\/\/a\.espncdn\.com\/i\/teamlogos\//.test(x.href))?.href||logos.find(x=>/^https:\/\/a\.espncdn\.com\/i\/teamlogos\//.test(x.href))?.href||'';
   rows.push([safe(number(rank)&&+rank>0?rank:rows.length+1),safe(a.displayName),safe(a.teamShortName||a.teamName||'–'),safe(number(value)?value:v),+v,espnPhoto(a),{id:a.id,name:a.displayName,club:a.teamId||current?.id,clubName:current?.displayName||a.teamName,clubCode:current?.abbreviation||a.teamShortName||a.teamAbbreviation,source:'espn'},logo]);
  }
  rows.sort((a,b)=>b[4]-a[4]);
  return {season:safe(data.requestedSeason?.displayName||data.currentSeason?.displayName||''),rows:rows.slice(0,20).map(([rank,name,team,value,,photo,meta,logo])=>[rank,name,team,value,photo,'',logo,meta])}
 }
 async function fetchBoard(league,group,stat,refresh){
  const y=year(league),baseballLeague=league==='lidom'||league==='mlb';
  const key=baseballLeague?[league,group,y].join(':'):[league,stat].join(':'),prior=cache.get(key);
  if(!refresh&&prior&&Date.now()-prior.t<300000)return prior.data;
  if(busy.has(key))return busy.get(key);
  const url=baseballLeague?new URL('https://statsapi.mlb.com/api/v1/stats/leaders'):new URL('https://site.web.api.espn.com/apis/common/v3/sports/'+(league==='nhl'?'hockey/nhl':'basketball/nba')+'/statistics/byathlete');
  if(baseballLeague)url.search=new URLSearchParams({sportId:league==='lidom'?'17':'1',...(league==='lidom'?{leagueId:'131'}:{}),season:String(y),gameType:'R',statGroup:group,leaderCategories:Object.keys(groups[group]).join(','),limit:'30'});
  else url.search=new URLSearchParams({limit:'20',seasontype:'2',sort:stat+':desc'});
  const task=(async()=>{
   const r=await fetch(url.href,{credentials:'omit',signal:AbortSignal.timeout(11500)});
   if(!r.ok)throw Error('Fuente no disponible');
   const data=await r.json();if(!Array.isArray(baseballLeague?data.leagueLeaders:data.athletes))throw Error('Datos incompletos');
   cache.set(key,{t:Date.now(),data});return data;
  })().finally(()=>busy.delete(key));busy.set(key,task);return task;
 }
 function install(panel){
  const get=k=>panel.querySelector('[data-leader-'+k+']'),jumpSelect=get('stat');
  const refresh=get('refresh'),status=get('status'),source=get('source'),title=get('title');
  const launch=document.querySelector('[data-leader-open="'+panel.dataset.leaders+'"]');
  const list=node('div','');list.className='leader-all';list.setAttribute('data-leader-all','');
  const quick=node('nav');quick.className='leader-group-nav';quick.setAttribute('aria-label','Grupos de estadísticas');
  get('table').closest('.extra-scroll').replaceWith(quick,list);
  jumpSelect.closest('label').firstChild.textContent='Ir a categoría ';
  const track=id=>id&&document.getElementById(id);
  const jump=target=>{target?.focus({preventScroll:true});target?.scrollIntoView({block:'start',behavior:'instant'});};
  let league=panel.dataset.leaders==='lidom'?'lidom':'nba',seq=0,shownLeague='';
  function definitions(l){return l==='lidom'||l==='mlb'?[['hitting','Bateo',batting],['pitching','Pitcheo',pitching]]:leagues[l]}
  function render(force=false){
   if(panel.hidden||(!force&&shownLeague===league&&list.childElementCount))return;
   const run=++seq,l=league;shownLeague=l;
   title.textContent='Líderes de temporada · '+l.toUpperCase();
   if(source){source.removeAttribute('href');source.removeAttribute('target');source.removeAttribute('rel');source.textContent='Estadísticas de la temporada';}
   status.textContent='Cargando categorías…';refresh.disabled=true;
   const todo=[],opts=[new Option('Todas las categorías','')];
   list.replaceChildren();quick.replaceChildren();
   for(const [group,label,categories] of definitions(l)){
    const band=node('section'),head=node('div'),h=node('h3',label),count=node('span',Object.keys(categories).length+' categorías'),grid=node('div');
    band.className='leader-band';head.className='leader-band-head';h.className='leader-band-title';count.className='leader-band-count';grid.className='leader-band-grid';
    h.id=panel.id+'-group-'+group;h.tabIndex=-1;band.setAttribute('aria-labelledby',h.id);
    head.append(h,count);band.append(head,grid);
    const shortcut=node('button',label);shortcut.type='button';shortcut.className='leader-group-link';shortcut.onclick=()=>jump(h);
    quick.append(shortcut);
    const optgroup=document.createElement('optgroup');optgroup.label=label;
    for(const [key,name] of Object.entries(categories)){
     const card=node('section'),heading=node('h4',name),msg=node('p','Cargando…');
     card.className='leader-category';card.dataset.leaderCategory=key;
     heading.id=panel.id+'-'+group+'-'+key;heading.tabIndex=-1;
     card.setAttribute('aria-labelledby',heading.id);msg.className='extra-note leader-card-state';
     card.setAttribute('aria-busy','true');card.append(heading,msg);grid.append(card);
     optgroup.append(new Option(name,heading.id));
     todo.push({group,key,name,card,msg});
    }
    opts.push(optgroup);list.append(band);
   }
   jumpSelect.replaceChildren(...opts);
   function paint(cat,data){
    cat.card.setAttribute('aria-busy','false');
    if(!data.rows.length){cat.msg.textContent='La fuente no publica datos para esta categoría.';return;}
    cat.msg.remove();
    const wrapper=node('div'),table=node('table'),caption=node('caption',(data.season?data.season+' · ':'')+'Serie regular');
    wrapper.className='leader-table-wrap';table.className='leader-category-table';
    caption.className='leader-caption';table.append(caption);
    const head=table.createTHead().insertRow();
    for(const text of ['#','Jugador y equipo','Marca']){const th=node('th',text);th.scope='col';head.append(th);}
    const body=table.createTBody();wrapper.append(table);cat.card.append(wrapper);
    const renderRows=(start,end)=>{
     const rows=data.rows.slice(start,end).map(([rank,name,team,value,photo,alt,logo,meta])=>{
      const tr=node('tr'),place=node('td'),rankBadge=node('span',rank),mark=node('td',value);
      place.className='leader-position';rankBadge.className='leader-rank';mark.className='leader-mark';
      if(String(rank)==='1')tr.classList.add('leader-first');
      place.append(rankBadge);tr.append(place,playerCell(name,photo,alt,logo,team,meta,l),mark);return tr;
     });
     body.append(...rows);
    };
    const first=l==='lidom'?10:5;
    renderRows(0,first);
    if(data.rows.length>first){
     const maximum=Math.min(20,data.rows.length);
     const more=node('button','Ver Top '+maximum);more.type='button';more.className='leader-more';more.setAttribute('aria-expanded','false');
     let expanded=false;
     more.onclick=()=>{
      expanded=!expanded;
      body.replaceChildren();renderRows(0,expanded?maximum:first);
      more.textContent=expanded?'Ver menos':'Ver Top '+maximum;
      more.setAttribute('aria-expanded',String(expanded));
     };
     cat.card.append(more);
    }
   }
   let i=0,success=0,failed=0,empty=0;
   async function worker(){
    while(run===seq&&i<todo.length){
     const cat=todo[i++];
     try{const raw=await fetchBoard(l,cat.group,cat.key,force);if(run!==seq)return;
      const out=l==='lidom'||l==='mlb'?baseball(raw,cat.key,year(l),l):espn(raw,cat.key);
      if(out.rows.length)success++;else empty++;paint(cat,out);
     }catch{if(run===seq){failed++;cat.card.setAttribute('aria-busy','false');cat.msg.textContent='No disponible en este momento.';}}
    }
   }
   void Promise.all(Array.from({length:Math.min(4,todo.length)},worker)).then(()=>{
    if(run!==seq)return;refresh.disabled=false;
    status.textContent=success
     ?success+' de '+todo.length+' categorías con datos.'+(failed?' '+failed+' no disponibles; puedes reintentar.':'')+(empty?' '+empty+' sin datos publicados.':'')
     :failed?'No se pudieron cargar los líderes. Pulsa Actualizar para reintentar.':'No hay datos publicados para la temporada.';
   });
  }
  function switchLeague(l){if(!['nba','mlb','nhl'].includes(l)||l===league)return;league=l;seq++;shownLeague='';if(!panel.hidden)render();}
  if(panel.dataset.leaders==='score'){
   document.addEventListener('silver-league',e=>switchLeague(e.detail));
   const initial=document.getElementById('scoreTitle')?.textContent?.match(/\b(NBA|MLB|NHL)\b/i)?.[0]?.toLowerCase();
   if(initial)league=initial;
  }
  launch.onclick=()=>{panel.hidden=false;launch.setAttribute('aria-expanded','true');render();jump(title);};
  get('back').onclick=()=>{if(refresh.disabled){seq++;shownLeague='';refresh.disabled=false;}panel.hidden=true;launch.setAttribute('aria-expanded','false');jump(launch);};
  if(panel.dataset.leaders==='lidom')document.querySelector('[data-leader-positions]').onclick=()=>jump(track('lidom-position-title'));
  jumpSelect.onchange=()=>jump(track(jumpSelect.value)||title);
  refresh.onclick=()=>render(true);
 }
 for(const panel of document.querySelectorAll('[data-leaders]'))install(panel);
})();
