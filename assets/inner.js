// Shared standalone-page interactions; no service or installer requests are made.
const tocButton=document.querySelector('.toc-trigger');
const tocDialog=document.querySelector('.toc-dialog');
if(tocButton&&tocDialog){tocButton.addEventListener('click',()=>tocDialog.showModal());tocDialog.querySelector('button').addEventListener('click',()=>tocDialog.close());tocDialog.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>tocDialog.close()));tocDialog.addEventListener('click',e=>{if(e.target===tocDialog){const r=tocDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)tocDialog.close()}})}
const otherPlatforms=document.querySelector('.other-platforms');
if(otherPlatforms)otherPlatforms.addEventListener('click',()=>{document.querySelector('#platform-options').hidden=false;otherPlatforms.setAttribute('aria-expanded','true');document.querySelector('.download-default').hidden=true;document.querySelector('#platform-options button').focus()});
document.querySelectorAll('[data-download]').forEach(button=>button.addEventListener('click',()=>{clearPreviewExtras();dialog.querySelector('h2').textContent=button.dataset.download+' 下載預覽';dialog.querySelector('p').textContent='此按鈕僅展示裝置下載介面，尚未提供應用程式安裝檔。';dialog.showModal()}));
const catalogueMotion=document.querySelector('.catalog-motion-toggle');
if(catalogueMotion)catalogueMotion.addEventListener('click',()=>{const paused=catalogueMotion.getAttribute('aria-pressed')!=='true';catalogueMotion.setAttribute('aria-pressed',String(paused));catalogueMotion.textContent=paused?'播放圖片動畫':'暫停圖片動畫';catalogueMotion.closest('.poker-ribbon-window').classList.toggle('is-paused',paused)});
