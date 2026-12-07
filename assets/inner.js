// Shared standalone-page interactions.
const tocButton=document.querySelector('.toc-trigger');
const tocDialog=document.querySelector('.toc-dialog');
if(tocButton&&tocDialog){tocButton.addEventListener('click',()=>tocDialog.showModal());tocDialog.querySelector('button').addEventListener('click',()=>tocDialog.close());tocDialog.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>tocDialog.close()));tocDialog.addEventListener('click',e=>{if(e.target===tocDialog){const r=tocDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)tocDialog.close()}})}
const otherPlatforms=document.querySelector('.other-platforms');
if(otherPlatforms)otherPlatforms.addEventListener('click',()=>{document.querySelector('#platform-options').hidden=false;otherPlatforms.setAttribute('aria-expanded','true');document.querySelector('.download-default').hidden=true;document.querySelector('#platform-options button, #platform-options a')?.focus()});
document.querySelectorAll('[data-download]').forEach(button=>button.addEventListener('click',()=>{location.href='https://n8.tz6868.com/login?id=register'}));
const catalogueMotion=document.querySelector('.catalog-motion-toggle');
if(catalogueMotion)catalogueMotion.addEventListener('click',()=>{const paused=catalogueMotion.getAttribute('aria-pressed')!=='true';catalogueMotion.setAttribute('aria-pressed',String(paused));catalogueMotion.textContent=paused?'播放圖片動畫':'暫停圖片動畫';catalogueMotion.closest('.poker-ribbon-window').classList.toggle('is-paused',paused)});
