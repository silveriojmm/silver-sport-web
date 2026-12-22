'use strict';
const BASE=new URL(self.registration.scope).pathname;
const at=name=>BASE+name;
const CACHE='silver-sport-github-webpush-v23-routing';
const shell=["/silver-sport-web/nba-resumenes.js?v=resumenes-20261220-rd1","/silver-sport-web/portafolio-enlace.css?v=2","/silver-sport-web/portafolio-miniatura.webp","/silver-sport-web/multimedia.css?v=portadas-20261218","/silver-sport-web/nba-resumenes.js?v=portadas-20261218","/silver-sport-web/multimedia.js?v=fichas-20261220-rd1","/silver-sport-web/season-leaders.css?v=61gh","/silver-sport-web/season-leaders.js?v=61gh","/silver-sport-web/", "/silver-sport-web/manifest.webmanifest", "/silver-sport-web/silver-sport-192.png", "/silver-sport-web/sportsboard.css?v=fotos-nba-rd1", "/silver-sport-web/silver.css?v=51gh", "/silver-sport-web/court.css?v=51gh", "/silver-sport-web/sports-extra.css?v=beisbol-gameday-rd7", "/silver-sport-web/silver-sport.svg", "/silver-sport-web/liga-nba.png", "/silver-sport-web/liga-mlb.png", "/silver-sport-web/liga-nhl.png", "/silver-sport-web/liga-lidom.png", "/silver-sport-web/ficha.js?v=fotos-nba-rd2", "/silver-sport-web/teams.js?v=51gh", "/silver-sport-web/feed.js?v=51gh", "/silver-sport-web/player-history.js?v=51gh", "/silver-sport-web/line-controls.js?v=51gh", "/silver-sport-web/analysis.js?v=51gh", "/silver-sport-web/ticket-alerts.js?v=51gh", "/silver-sport-web/browser-background.js?v=51gh", "/silver-sport-web/portraits.js?v=51gh", "/silver-sport-web/ticket.js?v=boleto-rd2", "/silver-sport-web/matchdesk-v20.js?v=beisbol-gameday-rd1", "/silver-sport-web/league-teams.js?v=51gh", "/silver-sport-web/leagues.js?v=51gh", "/silver-sport-web/install-v18.js?v=instalar-rd1", "/silver-sport-web/silver.js?v=51gh", "/silver-sport-web/standings.js?v=portadas-20261218", "/silver-sport-web/ranking.js?v=51gh", "/silver-sport-web/pages.js?v=portafolio-rd1", "/silver-sport-web/analysis-chat.js?v=51gh", "/silver-sport-web/baseball-gameday.js?v=beisbol-gameday-rd7", "/silver-sport-web/sports-extra.js?v=beisbol-gameday-rd1", "/silver-sport-web/equipo-lidom-670.svg", "/silver-sport-web/equipo-lidom-672.svg", "/silver-sport-web/equipo-lidom-669.svg", "/silver-sport-web/equipo-lidom-668.svg", "/silver-sport-web/equipo-lidom-671.svg", "/silver-sport-web/equipo-lidom-667.svg", "/silver-sport-web/silver-spotlight-ball.svg", "/silver-sport-web/silver-sport-512.png", "/silver-sport-web/silver-sport-maskable.png"].map(path=>at(path.replace(/^\/silver-sport-web\//,'')));
shell.push(at("routing.js?v=rutas-rd20261222"),at("sportsboard.css?v=rutas-rd20261222"),at("silver.css?v=rutas-rd20261222"),at("sports-extra.css?v=rutas-rd20261222"),at("multimedia.css?v=rutas-rd20261222"),at("multimedia.js?v=rutas-rd20261222"),at("adsterra-banners.css?v=rutas-rd20261222"),at("navigation-refinement.css?v=rutas-rd20261222"),at("analysis.js?v=rutas-rd20261222"),at("ticket.js?v=rutas-rd20261222"),at("baseball-gameday.js?v=rutas-rd20261222"),at("matchdesk-v20.js?v=rutas-rd20261222"),at("leagues.js?v=rutas-rd20261222"),at("silver.js?v=rutas-rd20261222"),at("standings.js?v=rutas-rd20261222"),at("ranking.js?v=rutas-rd20261222"),at("pages.js?v=rutas-rd20261222"),at("analysis-chat.js?v=rutas-rd20261222"),at("sports-extra.js?v=rutas-rd20261222"),at("adsterra-banners.js?v=rutas-rd20261222"));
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
 const hash=typeof incoming==='string'&&/^(?:\/|\/silver-sport-web\/)#(mi-boleto|mlb-boleto|nhl-boleto)$/.test(incoming)?incoming.slice(incoming.indexOf('#')):'#mi-boleto';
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
