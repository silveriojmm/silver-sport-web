'use strict';
if (window.parent !== window) {
 const receive = event => {
  if (event.source !== window.parent || event.origin !== 'https://silversportrd.com' || event.data !== 'silver-enable-advertica-v1') return;
  window.removeEventListener('message', receive);
  const target = document.createElement('ins');
  target.style.cssText='width: 320px;height:50px';
  target.className='bfa34c1cc3b';
  Object.assign(target.dataset,{width:'320',height:'50',domain:'//data527.click',affquery:'/5bcf32ee6802899e3706/fa34c1cc3b/?placementName=SilverSportRD_320x50'});
  const tag=document.createElement('script');tag.src='https://data527.click/js/responsive.js';tag.async=true;
  target.append(tag);document.body.append(target);
 };
 window.addEventListener('message',receive);
}
