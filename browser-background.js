'use strict';
const SilverBackground=(()=>{
 const endpoint='https://silver-sport-avisos.silveriojmsilverio.workers.dev';
 const key='silver-background-v1', enc=a=>[...a].map(x=>x.toString(16).padStart(2,'0')).join('');
 const rand=n=>enc(crypto.getRandomValues(new Uint8Array(n)));
 const get=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f;}catch{return f;}};
 const keep=x=>localStorage.setItem(key,JSON.stringify(x));
 let last='',timer,ongoing,dirty=false;
 const by=x=>document.getElementById(x);
 const decode=k=>Uint8Array.from(atob(k.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(k.length/4)*4,'=')),x=>x.charCodeAt(0));
 const readTickets=()=>{
  let out=[];
  const push=(league,list)=>{for(const t of list){
   if(out.length>=8||!t?.legs?.length||!(league==='nba'?t.tracking==='auto':t.active)) continue;
   const date=t.date,rd=n=>new Date(Date.now()-14400000+n*86400000).toISOString().slice(0,10);
   if(date<rd(-1)||date>rd(1)) continue;
   const legs=t.legs.slice(0,20).map(x=>({a:String(x.a),h:String(x.h),k:x.market==='spread'?'margin':x.market??x.k,side:x.side==='away'||x.side==='a'?'a':x.side==='home'||x.side==='h'?'h':'',dir:x.dir==='under'?'under':'over',line:x.line,player:String(x.person??x.player??'').slice(0,70)}));
   out.push({league,id:league+':'+t.id,date,legs});
  }};
  push('nba',get('silver-ticket-local-v2',{}).tickets??[]);
  for(const l of ['mlb','nhl'])push(l,get('silver-sport-tickets-'+l,{}).tickets??[]);
  return out;
 };
 function view(msg){
  const b=by('noticeBackground'),s=by('noticeBackgroundStatus');
  if(!b||!s)return;
  const x=get(key,null);
  b.textContent=x?.enabled?'Desactivar avisos en segundo plano':'Permitir avisos con la app cerrada';
  if(msg)s.textContent=msg;
  const setup=by('noticeInstallSetup'),allow=by('noticeInstallAllow'),note=by('noticeInstallStatus');
  if(setup&&allow&&note&&!setup.hidden){
   if(x?.enabled)setup.hidden=true;
   if(msg)note.textContent=msg;
  }
  if(by('noticeBackgroundDetails'))by('noticeBackgroundDetails').checked=x?.details===true;
 }
 async function remote(x,method,payload){
  const r=await fetch(endpoint+'/v1/install/'+x.id,{method,headers:{Authorization:'Bearer '+x.token,...(payload?{'Content-Type':'application/json'}:{})},body:payload?JSON.stringify(payload):undefined,signal:AbortSignal.timeout(8500),credentials:'omit'});
  if(!r.ok)throw Error('No pude guardar el cambio en el servicio de avisos ('+r.status+').');
 }
 async function ready(){
  const r=await fetch(endpoint+'/v1/config',{signal:AbortSignal.timeout(8500),credentials:'omit',cache:'no-store'});
  if(!r.ok)throw Error('Los avisos en segundo plano no están disponibles ahora.');
  const data=await r.json();if(!data.ready||typeof data.key!=='string')throw Error('Los avisos en segundo plano no están disponibles ahora.');
  return data;
 }
 async function registration(){
  const result=await Promise.race([navigator.serviceWorker.ready,new Promise(resolve=>setTimeout(()=>resolve(null),4500))]);
  if(!result?.pushManager)throw Error('No pude iniciar los avisos aquí. Abre Silver Sport en un navegador con avisos permitidos.');
  return result;
 }
 async function sync(){
  if(ongoing){dirty=true;return ongoing;}
  const x=get(key,null); if(!x?.enabled)return;
  ongoing=(async()=>{
   if(Notification.permission!=='granted'){await remote(x,'DELETE');keep({...x,enabled:false});view('Permiso de Android desactivado.');return;}
   const reg=await registration(); let sub=await reg.pushManager.getSubscription();
   const cfg=await ready();
   if(sub&&x.publicKey!==cfg.key){await sub.unsubscribe();sub=null;}
   if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decode(cfg.key)});
   if(x.publicKey!==cfg.key)keep({...x,publicKey:cfg.key});
   const data={subscription:sub.toJSON(),tickets:readTickets(),details:x.details===true};
   const stamp=JSON.stringify(data);
   if(stamp!==last){await remote(x,'PUT',data);last=stamp;}
   view(data.tickets.length?'Seguimiento en segundo plano activo en '+data.tickets.length+' boleto(s). Los cambios pueden tardar unos minutos.':'Activado. Cuando sigas un boleto, el sistema revisará sus selecciones.');
  })();
  try{await ongoing;}finally{ongoing=null;if(dirty){dirty=false;enqueue();}}
 }
 function enqueue(){
  if(!get(key,null)?.enabled)return;
  clearTimeout(timer);
  timer=setTimeout(()=>sync().catch(e=>view(e.message)),750);
 }
 function bind(){
  const b=by('noticeBackground'),d=by('noticeBackgroundDetails');
  if(!b)return;
  view();
  if(!get(key,null)?.enabled){
   b.disabled=true;
   if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
    view('Este navegador no admite avisos con la app cerrada. Los avisos con la app abierta siguen disponibles.');
   }else{
    const check=()=>ready().then(()=>{b.disabled=false;view('Android solo pide permiso una vez. Después, tus boletos en seguimiento se añaden automáticamente.');}).catch(()=>{b.disabled=true;view('El servicio en segundo plano no está disponible ahora. Los avisos con la app abierta siguen igual.');});
    check();window.addEventListener('online',check);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!get(key,null)?.enabled)check();});
   }
  }
  b.onclick=async()=>{
   b.disabled=true;
   const old=get(key,null);
   try{
    if(old?.enabled){
     await remote(old,'DELETE');last='';keep({...old,enabled:false});
     try{const sub=await (await registration()).pushManager.getSubscription();if(sub)await sub.unsubscribe();}catch{}
     view('Desactivado. Se borraron del servicio los boletos de este dispositivo.');return;
    }
    if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))throw Error('Este navegador no admite avisos con la app cerrada.');
    const p=Notification.permission==='default'?await Notification.requestPermission():Notification.permission;
    if(p!=='granted')throw Error('Android no dio permiso para mostrar los avisos.');
    await ready();
    const prefs={id:old?.id??rand(16),token:old?.token??rand(32),publicKey:old?.publicKey??'',details:d?.checked===true,enabled:true};
    keep(prefs);last='';
    try{await sync();}catch(e){keep({...prefs,enabled:false});throw e;}
   }catch(e){view(e.message);}finally{b.disabled=false;}
  };
  const setup=by('noticeInstallSetup'),allow=by('noticeInstallAllow'),later=by('noticeInstallLater');
  const dismissKey='silver-notice-install-dismissed-v1';
  const offer=()=>{if(setup&&allow&&later&&!get(key,null)?.enabled&&!get(dismissKey,false)&&'Notification' in window&&'PushManager' in window&&'serviceWorker' in navigator&&Notification.permission!=='denied')setup.hidden=false;};
  if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)offer();
  window.addEventListener('appinstalled',offer);
  window.addEventListener('silver:installed',offer);
  allow?.addEventListener('click',async()=>{
   if(b.disabled){const s=by('noticeInstallStatus');if(s)s.textContent='El servicio se está conectando o no está disponible. Puedes intentarlo desde Avisos de mis boletos.';return;}
   allow.disabled=true;
   try{await b.onclick();}finally{allow.disabled=false;}
  });
  later?.addEventListener('click',()=>{localStorage.setItem(dismissKey,'true');setup.hidden=true;});
  if(d)d.onchange=()=>{const old=get(key,null);if(old?.enabled){keep({...old,details:d.checked});enqueue();}};
  addEventListener('storage',e=>{if(e.key===key||e.key?.startsWith('silver-ticket')||e.key?.startsWith('silver-sport-tickets-'))enqueue();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){last='';enqueue();}});
  addEventListener('online',enqueue);
  enqueue();
 }
 return {bind,enqueue};
})();
SilverBackground.bind();
