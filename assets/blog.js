(()=>{
 const data=JSON.parse(document.getElementById('blog-data').textContent);
 const modal=document.querySelector('.preview-dialog');
 function clearBlogExtras(){
  clearPreviewExtras();
  modal.querySelector('.blog-school-list')?.remove();
 }
 function showEntry(key){
  const item=data[key];if(!item)return;
  clearBlogExtras();
  modal.querySelector('h2').textContent=item.title;
  modal.querySelector('p').textContent=item.excerpt||'錄影中的影片封面與標題已還原。';
  const note=document.createElement('p');note.className='promotion-note blog-dialog-note';
  note.textContent=key.endsWith('-video')?'尚未取得原始影片連結，此預覽不會播放影片。':'請點擊文章連結閱讀完整文章內容。';
  modal.querySelector('p').after(note);modal.showModal();
 }
 document.querySelectorAll('[data-blog-entry]').forEach(button=>button.addEventListener('click',()=>showEntry(button.dataset.blogEntry)));
 const menu=document.querySelector('.blog-category-menu');
 menu.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>menu.open=false));
 document.addEventListener('click',event=>{if(!menu.contains(event.target))menu.open=false});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});
 const schoolBtn=document.querySelector('[data-blog-school]');
 if(schoolBtn){
  schoolBtn.addEventListener('click',()=>{
   clearBlogExtras();
   modal.querySelector('h2').textContent='撲克學校';
   modal.querySelector('p').textContent='以下為已完成遷移的撲克學校完整教學指南，點選即可直接閱讀全文：';
   const list=document.createElement('ul');list.className='blog-school-list';
   ['holdem','shortdeck','omaha','mystery-bounty','river-block'].forEach(k=>{
    const item=data[k];if(!item||!item.href)return;
    const li=document.createElement('li');
    const a=document.createElement('a');a.href=item.href;a.textContent=item.title+' →';
    li.appendChild(a);list.appendChild(li);
   });
   modal.querySelector('p').after(list);modal.showModal();
  });
 }
 document.querySelectorAll('a[href="blog.html"]').forEach(a=>a.setAttribute('aria-current','page'));
})();
