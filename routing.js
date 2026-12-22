/* Clean section URLs. The old fragment identifiers remain accepted on arrival. */
(() => {
 'use strict';
 const root=new URL('.',document.currentScript.src);
 const paths={inicio:'inicio',marcadores:'marcadores',nba:'nba',mlb:'mlb',nhl:'nhl',lidom:'lidom',noticias:'noticias','noticias-nba':'noticias-nba','noticias-mlb':'noticias-mlb','noticias-nhl':'noticias-nhl','noticias-lidom':'noticias-lidom',multimedia:'multimedia',analizador:'analisis',pronostico:'pronostico','analizador-chat':'silver-ia',filterPanel:'analisis-individual',ranking:'ranking','mi-boleto':'mi-boleto','mlb-boleto':'mlb-boleto','nhl-boleto':'nhl-boleto','mlb-analisis':'mlb-analisis','nhl-analisis':'nhl-analisis','mlb-individual':'mlb-individual','nhl-individual':'nhl-individual',explorar:'explorar',historial:'historial',avisos:'avisos',edit:'editar-analisis',analysis:'detalle-analisis',filters:'filtros',individual:'individual'};
 const reverse=Object.fromEntries(Object.entries(paths).map(([key,value])=>[value,key]));
 const base=document.querySelector('base');if(base)base.href=root.href;
 const fromPath=u=>{if(u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return null;const local=u.pathname.slice(root.pathname.length).replace(/\/$/,'').replace(/\/index\.html$/,'');return !local||local==='index.html'?'inicio':reverse[local]||null};
 const fromHash=h=>{const token=(h||'').replace(/^#/,'');return Object.hasOwn(paths,token)?token:null};
 const route=()=>fromHash(location.hash)||fromPath(new URL(location.href))||'inicio';
 const url=(token,search='')=>{const key=fromHash(token)||'inicio';return new URL(paths[key]+'/'+search,root).href;};
 const tokenForAnchor=a=>{try{let u=new URL(a.getAttribute('href')||'',document.baseURI);if(u.origin!==root.origin||!u.pathname.startsWith(root.pathname))return null;return fromHash(u.hash)||(!u.hash&&!u.searchParams.has('instalar')&&u.pathname!==root.pathname?fromPath(u):null);}catch{return null}};
 const hashFor=a=>{const token=tokenForAnchor(a);return token?'#'+token:a?.hash||''};
 let last='';
 function emit(force=false){const now=route()+location.search;if(force||now!==last){last=now;window.dispatchEvent(new Event('silver-route'));document.querySelectorAll('use[href]').forEach(icon);}}
 function normalize(){const old=fromHash(location.hash);if(old){history.replaceState(history.state,'',url(old,location.search));}else if(!location.hash&&fromPath(new URL(location.href))&&location.pathname!==new URL(url(route())).pathname&&location.pathname!==root.pathname){history.replaceState(history.state,'',url(route(),location.search));}}
 function go(token,search=''){if(!fromHash(token))return;const target=url(token,search);if(location.href!==target)history.pushState({...history.state,ssGame:false,ssPlayer:false},'',target);emit(true);}
 function fix(a){const token=tokenForAnchor(a);if(!token)return;const raw=a.getAttribute('href');if(!raw)return;let search='';try{search=new URL(raw,document.baseURI).search}catch{}const target=url(token,search);if(a.href!==target)a.href=target;}
 function icon(use){const value=use.getAttribute('href')||'';const id=value.match(/#(ic-[a-z0-9-]+)$/i)?.[1];if(id){const path=location.pathname+location.search+'#'+id;if(value!==path)use.setAttribute('href',path)}}
 function scan(node){if(node?.nodeType!==1)return;if(node.matches('a[href]'))fix(node);if(node.matches('use[href]'))icon(node);node.querySelectorAll('a[href]').forEach(fix);node.querySelectorAll('use[href]').forEach(icon);}
 window.SilverRoute={get hash(){return '#'+route()},route,url,anchor:hashFor,go,paths,root};
 // Normalize explicit legacy URLs, but preserve real in-document anchors (such as match links).
 normalize();last=route()+location.search;
 window.addEventListener('popstate',()=>{normalize();emit()});
 window.addEventListener('hashchange',()=>{if(fromHash(location.hash)){normalize();emit();}});
 document.addEventListener('click',event=>{const a=event.target.closest('a[href]');if(!a||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||a.download||a.target&&a.target!=='_self')return;if(a.classList.contains('skiplink')){event.preventDefault();const heading=document.getElementById('page-heading');heading?.focus();heading?.scrollIntoView();return;}const token=tokenForAnchor(a);if(!token)return;let u=new URL(a.href,document.baseURI);event.preventDefault();go(token,u.search);document.getElementById('page-heading')?.focus({preventScroll:true});});
 // Normalize dynamically generated navigation links without disturbing non-route anchors.
 document.addEventListener('DOMContentLoaded',()=>{scan(document.body);new MutationObserver(records=>{for(const m of records){if(m.type==='attributes'){if(m.target.matches('a[href]'))fix(m.target);else if(m.target.matches('use[href]'))icon(m.target);}else for(const n of m.addedNodes)scan(n)}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});});
})();
