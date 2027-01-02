'use strict';
const BASE=new URL(self.registration.scope).pathname;
const at=name=>BASE+name;
const CACHE='silver-sport-github-webpush-v38-apk-download';
const shell=[
  "portafolio-miniatura.webp",
  "",
  "manifest.webmanifest",
  "silver-sport-192.png",
  "silver-sport.svg",
  "liga-nba.png",
  "liga-mlb.png",
  "liga-nhl.png",
  "liga-lidom.png",
  "equipo-lidom-670.svg",
  "equipo-lidom-672.svg",
  "equipo-lidom-669.svg",
  "equipo-lidom-668.svg",
  "equipo-lidom-671.svg",
  "equipo-lidom-667.svg",
  "silver-spotlight-ball.svg",
  "silver-sport-512.png",
  "silver-sport-maskable.png",
  "routing.js?v=rutas-rd20261222",
  "sportsboard.css?v=rutas-rd20261222",
  "silver.css?v=rutas-rd20261222",
  "court.css?v=51gh",
  "sports-extra.css?v=ligas-20270101",
  "season-leaders.css?v=escudos-20270102",
  "multimedia.css?v=rutas-rd20261222",
  "nba-resumenes.js?v=resumenes-20261221-rd2",
  "multimedia.js?v=rutas-rd20261222",
  "pronostico-jugadores.css?v=ficha2",
  "pronostico-jugadores.js?v=perfiles-20270102",
  "adsterra-banners.css?v=rutas-rd20261222",
  "portafolio-enlace.css?v=2",
  "navigation-refinement.css?v=deportes-20261222-1",
  "ficha.js?v=lideres-20270102",
  "teams.js?v=51gh",
  "feed.js?v=51gh",
  "player-history.js?v=favoritos-20270101",
  "line-controls.js?v=51gh",
  "analysis.js?v=rutas-rd20261222",
  "ticket-alerts.js?v=51gh",
  "browser-background.js?v=51gh",
  "portraits.js?v=51gh",
  "ticket.js?v=rutas-rd20261222",
  "baseball-gameday.js?v=perfiles-20270102",
  "matchdesk-v20.js?v=perfiles-20270102",
  "league-teams.js?v=51gh",
  "leagues.js?v=rutas-rd20261222",
  "install-v18.js?v=descarga-apk-20270102",
  "silver.js?v=rutas-rd20261222",
  "nba-favorites.js?v=perfiles-20270102",
  "nba-favorites.css?v=20270101",
  "league-favorites.js?v=perfiles-20270102",
  "league-favorites.css?v=20270101",
  "jugador.html",
  "athlete-profile.js?v=pagina-20270102",
  "athlete-profile.css?v=lideres-20270102",
  "team-profile.js?v=pagina-20270102",
  "team-profile.css?v=20270101",
  "standings.js?v=perfiles-20270102",
  "ranking.js?v=perfiles-20270102",
  "pronostico-acierto.js?v=20261219",
  "pages.js?v=seo-20261226",
  "analysis-chat.js?v=rutas-rd20261222",
  "sports-extra.js?v=perfiles-20270102",
  "season-leaders.js?v=escudos-20270102",
  "adsterra-banners.js?v=rutas-rd20261222"
].map(at);
const paths=new Set(shell.map(x=>new URL(x,self.location.origin).pathname));
self.addEventListener('install',event=>{
 // A failed optional asset must not prevent the app from installing.
 event.waitUntil((async()=>{
  try {
   const cache=await caches.open(CACHE);
   await cache.add(new Request(BASE,{cache:'reload'})).catch(()=>{});
   await Promise.allSettled(shell.filter(path=>path!==BASE).map(path=>cache.add(new Request(path,{cache:'reload'}))));
  }catch{}
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('silver-sport-shell-')||k.startsWith('silver-sport-github-'))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||(!paths.has(url.pathname)&&!(req.mode==='navigate'&&url.pathname.startsWith(BASE)&&/^[-a-z]+\/?$/.test(url.pathname.slice(BASE.length)))))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),key=req.mode==='navigate'?url.pathname:req;
  try{
   // Revalidate navigation even if Android still has the old page in HTTP cache.
   const response=await fetch(req.mode==='navigate'?new Request(req,{cache:'reload'}):req);
   if(response.ok&&response.type==='basic'&&!response.redirected&&(req.mode!=='navigate'||/text\/html/i.test(response.headers.get('content-type')||''))){
    try{await cache.put(key,response.clone());}catch{}
   }
   return response;
  }catch{
   const cached=await cache.match(key)||await cache.match(key,{ignoreSearch:true});if(cached)return cached;
   if(req.mode==='navigate'){const slug=url.pathname.slice(BASE.length).replace(/\/$/,'');const aliases={'analisis':'analizador','silver-ia':'analizador-chat','analisis-individual':'filterPanel','editar-analisis':'edit','detalle-analisis':'analysis','filtros':'filters'};if(slug)return Response.redirect(new URL(at('#'+(aliases[slug]||slug)),self.location.origin).href,302);return await cache.match(BASE)||Response.error();}return Response.error();
  }
 })());
});

self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const incoming=event.notification.data?.route;
 const hash=typeof incoming==='string'&&/^(?:\/|\/silver-sport-web\/)#(mi-boleto|mlb-boleto|nhl-boleto|explorar|mlb|nhl|lidom)$/.test(incoming)?incoming.slice(incoming.indexOf('#')):'#mi-boleto';
 const target=new URL(at(hash),self.location.origin).href;
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const top=windows.find(c=>new URL(c.url).origin===self.location.origin&&new URL(c.url).pathname.startsWith(BASE));
  if(top){const dest=top.url===target?top:await top.navigate(target);if(dest)return dest.focus();}
  return self.clients.openWindow(target);
 })());
});

self.addEventListener('push',event=>{
 event.waitUntil((async()=>{
  let payload={};
  try{payload=event.data?.json()??{};}catch{}
  if(!payload||typeof payload!=='object')payload={};
  const routes={'/#mi-boleto':'/silver-sport-web/#mi-boleto','/#mlb-boleto':'/silver-sport-web/#mlb-boleto','/#nhl-boleto':'/silver-sport-web/#nhl-boleto'};
  const route=Object.hasOwn(routes,payload.route)?routes[payload.route]:'/silver-sport-web/#mi-boleto';
  const body=typeof payload.body==='string'?payload.body.slice(0,650):'Abre Silver Sport para revisar tus selecciones.';
  await self.registration.showNotification('SILVER SPORT · Cambios en tu boleto',{
   body,icon:at('silver-sport-192.png'),badge:at('silver-sport-192.png'),tag:'silver-ticket-update',renotify:true,data:{route}
  });
 })());
});
