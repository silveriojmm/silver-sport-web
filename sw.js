'use strict';
const CACHE='silver-sport-github-45';
const shell=['/silver-sport-web/ficha.js?v=39','/silver-sport-web/pages.js?v=39','/silver-sport-web/portraits.js','/silver-sport-web/standings.js','/silver-sport-web/ranking.js?v=41','/silver-sport-web/analysis-chat.js?v=45','/silver-sport-web/silver.css?v=41','/silver-sport-web/silver.js','/silver-sport-web/','/silver-sport-web/teams.js','/silver-sport-web/feed.js?v=44','/silver-sport-web/player-history.js?v=36','/silver-sport-web/line-controls.js?v=34','/silver-sport-web/analysis.js?v=34','/silver-sport-web/ticket.js?v=33','/silver-sport-web/ticket-alerts.js?v=22','/silver-sport-web/browser-background.js?v=22','/silver-sport-web/sportsboard.css','/silver-sport-web/sportsboard.js','/silver-sport-web/matchdesk-v20.js?v=39','/silver-sport-web/league-teams.js','/silver-sport-web/leagues.js','/silver-sport-web/install-v18.js?v=23','/silver-sport-web/manifest.webmanifest','/silver-sport-web/silver-sport.svg','/silver-sport-web/silver-sport-192.png','/silver-sport-web/silver-sport-512.png','/silver-sport-web/silver-sport-maskable.png'];
const paths=new Set(shell.map(x=>new URL(x,self.location.origin).pathname));
self.addEventListener('install',event=>{
 // A failed optional asset must not prevent the app from installing.
 event.waitUntil((async()=>{
  try {
   const cache=await caches.open(CACHE);
   await cache.add(new Request('/silver-sport-web/',{cache:'reload'})).catch(()=>{});
   await Promise.allSettled(shell.filter(path=>path!=='/silver-sport-web/').map(path=>cache.add(new Request(path,{cache:'reload'}))));
  }catch{}
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('silver-sport-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||!paths.has(url.pathname))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),key=req.mode==='navigate'?'/silver-sport-web/':req;
  try{
   const response=await fetch(req);
   if(response.ok&&response.type==='basic'&&(req.mode!=='navigate'||/text\/html/i.test(response.headers.get('content-type')||''))){
    try{await cache.put(key,response.clone());}catch{}
   }
   return response;
  }catch{
   return await cache.match(key)||Response.error();
  }
 })());
});

self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const path=event.notification.data?.route;
 const safe=['/silver-sport-web/#mi-boleto','/silver-sport-web/#mlb-boleto','/silver-sport-web/#nhl-boleto'].includes(path)?path:'/silver-sport-web/';
 const target=new URL(safe,self.location.origin).href;
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const top=windows.find(c=>new URL(c.url).origin===self.location.origin&&new URL(c.url).pathname.startsWith('/silver-sport-web/'));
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
   body,icon:'/silver-sport-web/silver-sport-192.png',badge:'/silver-sport-web/silver-sport-192.png',tag:'silver-ticket-update',renotify:true,data:{route}
  });
 })());
});
