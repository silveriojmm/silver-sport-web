'use strict';
(() => {
 const section=document.getElementById('media-nba');
 const input=document.getElementById('media-nba-date');
 const list=document.getElementById('media-nba-games');
 const status=document.getElementById('media-nba-status');
 const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santo_Domingo',year:'numeric',month:'2-digit',day:'2-digit'});
 const nice=new Intl.DateTimeFormat('es-DO',{timeZone:'America/Santo_Domingo',weekday:'long',day:'numeric',month:'long'});
 const sources={
  "2026-12-25":{"NYK:SAS":{"id":"71V-iwNKNsQ","source":"NBA","embed":true},"BOS:MIA":{"id":"NNoLVwN4LG4","source":"NBA","embed":true},"LAL:PHI":{"id":"QKiTnGirLyQ","source":"NBA","embed":true},"MIN:OKC":{"id":"z2m7bPGC6eE","source":"NBA","embed":true},"GSW:DEN":{"id":"IScVljQGVzg","source":"NBA","embed":true}},
  "2026-12-23":{"ATL:DET":{"id":"J_ypL3QvjsI","source":"NBA","embed":true},"ORL:CHA":{"id":"vbkRV_l15YQ","source":"NBA","embed":true},"WAS:CLE":{"id":"a0H09IPIdjo","source":"NBA","embed":true},"BOS:POR":{"id":"IFmEDMx3QWI","source":"NBA","embed":true},"BKN:SAS":{"id":"y-nL813Sagg","source":"NBA","embed":true},"MIA:CHI":{"id":"ck2QURNPudw","source":"NBA","embed":true},"NYK:UTA":{"id":"sAylXMVRHuw","source":"NBA","embed":true},"PHI:HOU":{"id":"G4hlUVIUKrg","source":"NBA","embed":true},"MEM:TOR":{"id":"5RhM6OxzI10","source":"NBA","embed":true},"MIL:MIN":{"id":"LwBkFMtVqrY","source":"NBA","embed":true},"NOP:OKC":{"id":"R8FOn4j7ntE","source":"NBA","embed":true},"PHX:IND":{"id":"XtQ-JUkXO7U","source":"NBA","embed":true},"LAL:DEN":{"id":"VMRihtoiFz8","source":"NBA","embed":true},"SAC:DAL":{"id":"Ey_qw1NoLEo","source":"NBA","embed":true},"LAC:GSW":{"id":"5nzFeW3CKwE","source":"NBA","embed":true}},
  "2026-12-22":{"WAS:TOR":{"id":"GSw2fMCh63I","source":"NBA","embed":true},"OKC:DET":{"id":"L7aSNJB5-ro","source":"NBA","embed":true},"GSW:DAL":{"id":"73exliMSYmA","source":"NBA","embed":true}},
  "2026-12-21":{"CHA:PHI":{"id":"6iyYo27-ZUQ","source":"NBA","embed":true},"CLE:NYK":{"id":"pvXN4D21Nb8","source":"NBA","embed":true},"ORL:SAC":{"id":"s0Y8qn3FwAI","source":"NBA","embed":true},"BKN:POR":{"id":"p6weU2YmjWk","source":"NBA","embed":true},"MIA:CHI":{"id":"03rIT3C4NYs","source":"NBA","embed":true},"MIN:PHX":{"id":"4viL6BiV6U8","source":"NBA","embed":true},"NOP:MEM":{"id":"EMZZFmwnOYk","source":"NBA","embed":true},"SAS:MIL":{"id":"SnJzZXpCSDE","source":"NBA","embed":true},"LAC:DEN":{"id":"fAbyf-pmx6U","source":"NBA","embed":true},"LAL:IND":{"id":"TWp6Wkz9DtE","source":"NBA","embed":true}},
  "2026-12-20":{"BKN:WAS":{"id":"jPYbnx_U1cU","source":"NBA","embed":true},"TOR:HOU":{"id":"BdfxUHGos1U","source":"NBA","embed":true},"MEM:PHX":{"id":"Cc_jWzZAnJk","source":"NBA","embed":true},"CLE:UTA":{"id":"dWfqDNTc2hQ","source":"NBA","embed":true},"MIA:SAC":{"id":"ec771omkfUM","source":"NBA","embed":true},"ATL:OKC":{"id":"uHfA4r4G8O8","source":"NBA","embed":true},"NOP:SAS":{"id":"DEgEd0Gkr5w","source":"NBA","embed":true},"BOS:DET":{"id":"QIu0yeVk9Kg","source":"NBA","embed":true},"MIL:GSW":{"id":"dZDXqty6mD8","source":"NBA","embed":true},"LAC:IND":{"id":"blIAM2hLU1o","source":"NBA","embed":true}},
  "2026-12-19":{"CHA:POR":{"id":"MA2sCf1lPzA","source":"NBA","embed":true},"ATL:ORL":{"id":"zHFiKpiyyaQ","source":"NBA","embed":true},"DAL:CHI":{"id":"om1nelgtTUU","source":"NBA","embed":true},"DEN:LAL":{"id":"8t2Hv-fwpyo","source":"NBA","embed":true}},
  "2026-12-18":{"WAS:NYK": {"id": "IjUpicKKg2U", "source": "NBA", "embed": true}, "MIN:LAL": {"id": "Rw7leM81txk", "source": "NBA", "embed": true}, "SAS:CHI": {"id": "fDm9HPvflnI", "source": "NBA", "embed": true}, "CHA:OKC": {"id": "QXR35hKqJG0", "source": "NBA", "embed": true}, "MIA:LAC": {"id": "tHjn2MHZifU", "source": "NBA", "embed": true}, "BOS:UTA": {"id": "WOGOX8_ptj4", "source": "NBA", "embed": true}, "BKN:ORL": {"id": "58Fg6Oc-0W0", "source": "NBA", "embed": true}, "DET:CLE": {"id": "qX1Sp_OWk5c", "source": "NBA", "embed": true}, "TOR:GSW": {"id": "swuqokC3rlc", "source": "NBA", "embed": true}, "MEM:HOU": {"id": "Jk4svU6SwFE", "source": "NBA", "embed": true}, "MIL:PHX": {"id": "zdv4bOtKs5w", "source": "NBA", "embed": true}, "NOP:SAC": {"id": "XzUtZmJJd64", "source": "NBA", "embed": true}},
  '2026-12-17':{
   'IND:POR':{id:'bdazrhVXeus',source:'Portland Trail Blazers',embed:true},
   'PHI:DAL':{id:'jljFgbMvaeo',source:'ESPN Deportes',embed:true},
   'DEN:ATL':{id:'Afk2edhAvBk',source:'NBA',embed:false}
  }
 };
 const code=value=>({GS:'GSW',NY:'NYK',NO:'NOP',SA:'SAS',UTAH:'UTA',WSH:'WAS',PHO:'PHX'}[String(value).toUpperCase()]||String(value).toUpperCase());
 window.SilverNBARecap=(date,home,away)=>{const clips=sources[date];if(!clips)return null;const h=code(home),a=code(away);return clips[h+':'+a]||clips[a+':'+h]||null;};
 const recorded={
  "2026-12-25":[{"away":"Spurs","home":"Knicks","awayId":"SAS","homeId":"NYK","awayScore":"93","homeScore":"91","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/sa.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/ny.png"]},{"away":"Heat","home":"Celtics","awayId":"MIA","homeId":"BOS","awayScore":"85","homeScore":"131","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/mia.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/bos.png"]},{"away":"76ers","home":"Lakers","awayId":"PHI","homeId":"LAL","awayScore":"126","homeScore":"104","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/phi.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/lal.png"]},{"away":"Thunder","home":"Timberwolves","awayId":"OKC","homeId":"MIN","awayScore":"114","homeScore":"107","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/okc.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/min.png"]},{"away":"Nuggets","home":"Warriors","awayId":"DEN","homeId":"GSW","awayScore":"116","homeScore":"108","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/den.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/gs.png"],"recapUrl":"https://www.nba.com/game/den-vs-gsw-0022600014?watch="}],
  "2026-12-23":[{"away":"Pistons","home":"Hawks","awayId":"DET","homeId":"ATL","awayScore":"102","homeScore":"129","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/det.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/atl.png"]},{"away":"Hornets","home":"Magic","awayId":"CHA","homeId":"ORL","awayScore":"129","homeScore":"114","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/cha.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/orl.png"]},{"away":"Cavaliers","home":"Wizards","awayId":"CLE","homeId":"WAS","awayScore":"125","homeScore":"112","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/cle.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/wsh.png"]},{"away":"Trail Blazers","home":"Celtics","awayId":"POR","homeId":"BOS","awayScore":"104","homeScore":"107","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/por.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/bos.png"]},{"away":"Spurs","home":"Nets","awayId":"SAS","homeId":"BKN","awayScore":"94","homeScore":"90","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/sa.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/bkn.png"]},{"away":"Bulls","home":"Heat","awayId":"CHI","homeId":"MIA","awayScore":"143","homeScore":"110","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/chi.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/mia.png"]},{"away":"Jazz","home":"Knicks","awayId":"UTA","homeId":"NYK","awayScore":"127","homeScore":"114","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/utah.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/ny.png"]},{"away":"Rockets","home":"76ers","awayId":"HOU","homeId":"PHI","awayScore":"124","homeScore":"97","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/hou.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/phi.png"]},{"away":"Raptors","home":"Grizzlies","awayId":"TOR","homeId":"MEM","awayScore":"104","homeScore":"141","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/tor.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/mem.png"]},{"away":"Timberwolves","home":"Bucks","awayId":"MIN","homeId":"MIL","awayScore":"104","homeScore":"96","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/min.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/mil.png"]},{"away":"Thunder","home":"Pelicans","awayId":"OKC","homeId":"NOP","awayScore":"108","homeScore":"98","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/okc.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/no.png"]},{"away":"Pacers","home":"Suns","awayId":"IND","homeId":"PHX","awayScore":"111","homeScore":"82","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/ind.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/phx.png"]},{"away":"Nuggets","home":"Lakers","awayId":"DEN","homeId":"LAL","awayScore":"132","homeScore":"110","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/den.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/lal.png"]},{"away":"Mavericks","home":"Kings","awayId":"DAL","homeId":"SAC","awayScore":"117","homeScore":"111","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/dal.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/sac.png"]},{"away":"Warriors","home":"Clippers","awayId":"GSW","homeId":"LAC","awayScore":"109","homeScore":"114","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/gs.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/lac.png"]}],
  "2026-12-22":[{"away":"Raptors","home":"Wizards","awayId":"TOR","homeId":"WAS","awayScore":"102","homeScore":"109","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/tor.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/wsh.png"]},{"away":"Pistons","home":"Thunder","awayId":"DET","homeId":"OKC","awayScore":"127","homeScore":"117","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/det.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/okc.png"]},{"away":"Mavericks","home":"Warriors","awayId":"DAL","homeId":"GSW","awayScore":"128","homeScore":"118","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/dal.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/gs.png"]}],
  "2026-12-21":[{"away":"76ers","home":"Hornets","awayId":"PHI","homeId":"CHA","awayScore":"96","homeScore":"107","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/phi.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/cha.png"]},{"away":"Knicks","home":"Cavaliers","awayId":"NYK","homeId":"CLE","awayScore":"100","homeScore":"107","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/ny.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/cle.png"]},{"away":"Kings","home":"Magic","awayId":"SAC","homeId":"ORL","awayScore":"103","homeScore":"136","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/sac.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/orl.png"]},{"away":"Trail Blazers","home":"Nets","awayId":"POR","homeId":"BKN","awayScore":"95","homeScore":"112","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/por.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/bkn.png"]},{"away":"Bulls","home":"Heat","awayId":"CHI","homeId":"MIA","awayScore":"122","homeScore":"128","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/chi.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/mia.png"]},{"away":"Suns","home":"Timberwolves","awayId":"PHX","homeId":"MIN","awayScore":"119","homeScore":"113","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/phx.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/min.png"]},{"away":"Grizzlies","home":"Pelicans","awayId":"MEM","homeId":"NOP","awayScore":"102","homeScore":"90","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/mem.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/no.png"]},{"away":"Bucks","home":"Spurs","awayId":"MIL","homeId":"SAS","awayScore":"103","homeScore":"118","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/mil.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/sa.png"]},{"away":"Pacers","home":"Lakers","awayId":"IND","homeId":"LAL","awayScore":"108","homeScore":"109","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/ind.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/lal.png"]},{"away":"Nuggets","home":"Clippers","awayId":"DEN","homeId":"LAC","awayScore":"126","homeScore":"88","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/den.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/lac.png"]}],
  "2026-12-20":[{"away":"Wizards","home":"Nets","awayId":"WAS","homeId":"BKN","awayScore":"102","homeScore":"105","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/wsh.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/bkn.png"]},{"away":"Rockets","home":"Raptors","awayId":"HOU","homeId":"TOR","awayScore":"106","homeScore":"108","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/hou.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/tor.png"]},{"away":"Suns","home":"Grizzlies","awayId":"PHX","homeId":"MEM","awayScore":"105","homeScore":"96","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/phx.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/mem.png"]},{"away":"Jazz","home":"Cavaliers","awayId":"UTA","homeId":"CLE","awayScore":"115","homeScore":"119","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/utah.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/cle.png"]},{"away":"Kings","home":"Heat","awayId":"SAC","homeId":"MIA","awayScore":"107","homeScore":"119","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/sac.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/mia.png"]},{"away":"Thunder","home":"Hawks","awayId":"OKC","homeId":"ATL","awayScore":"120","homeScore":"110","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/okc.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/atl.png"]},{"away":"Spurs","home":"Pelicans","awayId":"SAS","homeId":"NOP","awayScore":"109","homeScore":"96","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/sa.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/no.png"]},{"away":"Pistons","home":"Celtics","awayId":"DET","homeId":"BOS","awayScore":"115","homeScore":"118","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/det.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/bos.png"]},{"away":"Warriors","home":"Bucks","awayId":"GSW","homeId":"MIL","awayScore":"116","homeScore":"101","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/gs.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/mil.png"]},{"away":"Pacers","home":"Clippers","awayId":"IND","homeId":"LAC","awayScore":"132","homeScore":"124","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/ind.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/lac.png"]}],
  "2026-12-19":[{"away":"Trail Blazers","home":"Hornets","awayId":"POR","homeId":"CHA","awayScore":"119","homeScore":"108","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/por.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/cha.png"]},{"away":"Magic","home":"Hawks","awayId":"ORL","homeId":"ATL","awayScore":"91","homeScore":"99","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/orl.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/atl.png"]},{"away":"Bulls","home":"Mavericks","awayId":"CHI","homeId":"DAL","awayScore":"107","homeScore":"128","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/chi.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/dal.png"]},{"away":"Lakers","home":"Nuggets","awayId":"LAL","homeId":"DEN","awayScore":"114","homeScore":"106","final":true,"logos":["https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/lal.png","https://a.espncdn.com/i/teamlogos/nba/500/scoreboard/den.png"]}],
  "2026-12-18":[{"away": "Thunder", "home": "Hornets", "awayId": "OKC", "homeId": "CHA", "awayScore": "109", "homeScore": "121", "final": true, "logos": ["https://a.espncdn.com/i/teamlogos/nba/500/okc.png", "https://a.espncdn.com/i/teamlogos/nba/500/cha.png"]}, {"away": "Clippers", "home": "Heat", "awayId": "LAC", "homeId": "MIA", "awayScore": "106", "homeScore": "117", "final": true, "logos": ["https://a.espncdn.com/i/teamlogos/nba/500/lac.png", "https://a.espncdn.com/i/teamlogos/nba/500/mia.png"]}, {"away": "Knicks", "home": "Wizards", "awayId": "NYK", "homeId": "WAS", "awayScore": "105", "homeScore": "108", "final": true, "logos": ["https://a.espncdn.com/i/teamlogos/nba/500/ny.png", "https://a.espncdn.com/i/teamlogos/nba/500/was.png"]}, {"away": "Jazz", "home": "Celtics", "awayId": "UTA", "homeId": "BOS", "awayScore": "129", "homeScore": "144", "final": true, "logos": ["https://a.espncdn.com/i/teamlogos/nba/500/utah.png", "https://a.espncdn.com/i/teamlogos/nba/500/bos.png"]}, {"away": "Magic", "home": "Nets", "awayId": "ORL", "homeId": "BKN", "awayScore": "101", "homeScore": "97", "final": true, "logos": ["https://a.espncdn.com/i/teamlogos/nba/500/orl.png", "https://a.espncdn.com/i/teamlogos/nba/500/bkn.png"]}, {"away": "Cavaliers", "home": "Pistons", "awayId": "CLE", "homeId": "DET", "awayScore": "109", "homeScore": "118", "final": true, "logos": ["https://a.espncdn.com/i/teamlogos/nba/500/cle.png", "https://a.espncdn.com/i/teamlogos/nba/500/det.png"]}, {"away": "Warriors", "home": "Raptors", "awayId": "GSW", "homeId": "TOR", "awayScore": "112", "homeScore": "115", "final": true, "logos": ["https://a.espncdn.com/i/teamlogos/nba/500/gs.png", "https://a.espncdn.com/i/teamlogos/nba/500/tor.png"]}, {"away": "Rockets", "home": "Grizzlies", "awayId": "HOU", "homeId": "MEM", "awayScore": "131", "homeScore": "104", "final": true, "logos": ["https://a.espncdn.com/i/teamlogos/nba/500/hou.png", "https://a.espncdn.com/i/teamlogos/nba/500/mem.png"]}, {"away": "Suns", "home": "Bucks", "awayId": "PHX", "homeId": "MIL", "awayScore": "119", "homeScore": "113", "final": true, "logos": ["https://a.espncdn.com/i/teamlogos/nba/500/phx.png", "https://a.espncdn.com/i/teamlogos/nba/500/mil.png"]}, {"away": "Lakers", "home": "Timberwolves", "awayId": "LAL", "homeId": "MIN", "awayScore": "131", "homeScore": "116", "final": true, "logos": ["https://a.espncdn.com/i/teamlogos/nba/500/lal.png", "https://a.espncdn.com/i/teamlogos/nba/500/min.png"]}, {"away": "Kings", "home": "Pelicans", "awayId": "SAC", "homeId": "NOP", "awayScore": "123", "homeScore": "112", "final": true, "logos": ["https://a.espncdn.com/i/teamlogos/nba/500/sac.png", "https://a.espncdn.com/i/teamlogos/nba/500/no.png"]}, {"away": "Bulls", "home": "Spurs", "awayId": "CHI", "homeId": "SAS", "awayScore": "111", "homeScore": "107", "final": true, "logos": ["https://a.espncdn.com/i/teamlogos/nba/500/chi.png", "https://a.espncdn.com/i/teamlogos/nba/500/sa.png"]}],
  '2026-12-17':[
   {away:'Trail Blazers',home:'Pacers',awayId:'POR',homeId:'IND',awayScore:'108',homeScore:'100',final:true},
   {away:'Mavericks',home:'76ers',awayId:'DAL',homeId:'PHI',awayScore:'108',homeScore:'111',final:true},
   {away:'Hawks',home:'Nuggets',awayId:'ATL',homeId:'DEN',awayScore:'122',homeScore:'115',final:true}
  ]
 };
 const cache=new Map();
 let generation=0;
 function today(){
  const date=Object.fromEntries(calendar.formatToParts(new Date()).map(part=>[part.type,part.value]));
  return [date.year,date.month,date.day].join('-');
 }
 function yesterday(){const date=new Date(today()+'T12:00:00Z');date.setUTCDate(date.getUTCDate()-1);return date.toISOString().slice(0,10);}
 function el(tag,value,cls){
  const node=document.createElement(tag);
  if(value)node.textContent=value;
  if(cls)node.className=cls;
  return node;
 }
 function gameFromFeed(event){
  const c=event.competitions?.[0],teams=c?.competitors;
  const a=teams?.find(t=>t.homeAway==='away'),h=teams?.find(t=>t.homeAway==='home');
  if(!a?.team?.abbreviation||!h?.team?.abbreviation)return null;
  return {away:a.team.shortDisplayName||a.team.displayName,home:h.team.shortDisplayName||h.team.displayName,
   awayId:a.team.abbreviation,homeId:h.team.abbreviation,awayScore:a.score,homeScore:h.score,
   final:(event.status?.type||c.status?.type)?.state==='post'};
 }
 async function gamesOn(date){
  if(cache.has(date))return cache.get(date);
  // La cartelera fija permite ver el ejemplo verificado incluso sin conexión.
  if(recorded[date])return recorded[date];
  const u=new URL('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard');
  u.search=new URLSearchParams({dates:date.replaceAll('-',''),limit:'100'});
  const response=await fetch(u,{credentials:'omit',signal:AbortSignal.timeout(9500)});
  if(!response.ok)throw new Error('Marcadores no disponibles');
  const data=await response.json();
  if(!Array.isArray(data.events))throw new Error('Cartelera no disponible');
  const games=data.events.filter(e=>e.date&&calendar.format(new Date(e.date))===date).map(gameFromFeed).filter(Boolean);
  if(date<today())cache.set(date,games);
  return games;
 }
 function makeCard(game,source){
  const card=el('article',null,'media-card');
  const content=el('div',null,'media-copy');
  const title=game.final&&/^\d+$/.test(game.awayScore)&&/^\d+$/.test(game.homeScore)
   ?game.away+' '+game.awayScore+'–'+game.homeScore+' '+game.home :game.away+' vs. '+game.home;
  content.append(el('p',game.final?'NBA · Final':'NBA · Pendiente','media-kicker'),el('h3',title));
  if(game.logos){const logos=el('div',null,'media-recap-logos');for(const logo of game.logos){const img=el('img');img.src=logo;img.alt='';img.width=31;img.height=31;logos.append(img);}content.append(logos);}
  if(source){
   content.append(el('p',source.source,'media-date'));
   if(source.embed){
    const player=el('div',null,'media-player');
    player.dataset.mediaVideo=source.id;card.append(player);
   }
   const link=el('a','Ver en YouTube ↗');
   link.href='https://www.youtube.com/watch?v='+source.id;link.target='_blank';link.rel='noopener noreferrer';
   if(source.embed){link.dataset.youtubeFallback='';link.hidden=true;}
   else card.style.order='1';
   content.append(link);
  }else{card.style.order='2';content.append(el('p',game.final?'Sin resumen de YouTube confirmado para este juego.':'El resumen se publica después del partido.','extra-note'));if(game.recapUrl){const link=el('a','Ver cobertura oficial NBA ↗');link.href=game.recapUrl;link.target='_blank';link.rel='noopener noreferrer';content.append(link);}}
  card.append(content);
  return card;
 }
 async function load(){
  const date=input.value;
  if(section.hidden||!/^\d{4}-\d{2}-\d{2}$/.test(date))return;
  const seq=++generation;
  document.dispatchEvent(new Event('silver-media-date'));
  list.replaceChildren();document.dispatchEvent(new Event('silver-media-ready'));status.textContent='Buscando partidos…';
  try{
   const games=await gamesOn(date);if(seq!==generation)return;
   let count=0;
   const prioritized=[...games].sort((a,b)=>rank(b)-rank(a));
   function rank(g){const clip=window.SilverNBARecap(date,g.homeId,g.awayId);return clip?.embed?2:clip?.id?1:0;}
   for(const game of prioritized){
    const source=window.SilverNBARecap(date,game.homeId,game.awayId);
    if(source?.embed)count++;
    list.append(makeCard(game,source));
   }
   document.dispatchEvent(new Event('silver-media-ready'));
   const name=nice.format(new Date(date+'T12:00:00Z'));
   status.textContent=games.length
    ?name+' · '+games.length+(games.length===1?' partido':' partidos')+' · '+count+(count===1?' resumen con reproductor':' resúmenes con reproductor')
    :name+' · No hay partidos registrados.';
  }catch{if(seq===generation)status.textContent='No se pudo consultar esa fecha. Prueba otra vez.';}
 }
 document.addEventListener('silver-media-league',event=>{
  section.hidden=event.detail!=='nba';if(section.hidden){generation++;return;}
  load();
 });
 input.addEventListener('change',load);
})();
