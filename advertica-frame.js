'use strict';
if (window.parent !== window) {
 // The parent authorizes this frame only after its load event. Advertica's
 // script registers a window-load listener, which would otherwise be missed.
 let pageLoaded = document.readyState === 'complete';
 window.addEventListener('load', () => { pageLoaded = true; }, {once:true});
 const receive = event => {
  if (event.source !== window.parent || event.origin !== 'https://silversportrd.com' || event.data !== 'silver-enable-advertica-v1') return;
  window.removeEventListener('message', receive);
  const target = document.createElement('ins');
  target.style.cssText='width: 320px;height:50px';
  target.className='bfa34c1cc3b';
  Object.assign(target.dataset,{width:'320',height:'50',domain:'//data527.click',affquery:'/5bcf32ee6802899e3706/fa34c1cc3b/?placementName=SilverSportRD_320x50'});
  const tag=document.createElement('script');tag.src='https://data527.click/js/responsive.js';tag.async=true;
  // Use the provider's normal bootstrap, once, after the delayed script loads.
  // If its own window-load listener can still run, leave it alone.
  tag.addEventListener('load', () => {
   if (pageLoaded && target.isConnected && typeof window.affilistStart === 'function') {
    window.affilistStart();
   }
  }, {once:true});
  target.append(tag);document.body.append(target);
 };
 window.addEventListener('message',receive);
}
