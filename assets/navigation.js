/* Shared navigation controller. Native dialog supplies focus containment. */
(()=>{
 const mobile=document.querySelector('.mobile-nav'),toggle=document.querySelector('.mobile-toggle');
 const root=mobile.querySelector('.mobile-menu-root'),scroll=mobile.querySelector('.mobile-menu-scroll');
 const rootFooter=mobile.querySelector('.mobile-menu-root-footer'),back=mobile.querySelector('.mobile-menu-back');
 const mobileSearchForm=mobile.querySelector('.mobile-query-form'),mobileInput=document.getElementById('mobile-site-search');
 const views=[...mobile.querySelectorAll('.mobile-submenu')],categories=[...mobile.querySelectorAll('[data-mobile-view]')];
 const searchPanel=document.querySelector('.search-panel'),input=document.getElementById('site-search');
 const status=document.querySelector('.search-result'),results=document.querySelector('.search-results');
 let activeView=null,searchOpener=document.querySelector('.search-button');
 function rootView(focus=false){const previous=activeView;activeView=null;root.hidden=false;rootFooter.hidden=false;back.hidden=true;views.forEach(v=>v.hidden=true);categories.forEach(b=>b.setAttribute('aria-expanded','false'));scroll.scrollTop=0;if(focus)(categories.find(b=>b.dataset.mobileView===previous)||categories[0])?.focus()}
 function closeMobile(restore=false){if(mobile.open)mobile.close();mobile.hidden=true;document.body.classList.remove('mobile-menu-open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','開啟選單');if(restore)toggle.focus()}
 function closeSearch(restore=false){searchPanel.hidden=true;document.querySelector('.search-button').setAttribute('aria-expanded','false');if(restore)searchOpener?.focus()}
 function openMobile(){closeMega();closeSearch();document.querySelector('.language-panel').hidden=true;rootView();mobile.hidden=false;mobile.showModal();document.body.classList.add('mobile-menu-open');toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label','關閉選單');mobile.querySelector('.mobile-menu-close').focus()}
 function openSearch(opener,query){if(typeof query==='string')input.value=query;searchOpener=opener||document.querySelector('.search-button');closeMobile();closeMega();document.querySelector('.language-panel').hidden=true;searchPanel.hidden=false;document.querySelector('.search-button').setAttribute('aria-expanded','true');input.focus();renderResults()}
 function toggleSearch(){if(searchPanel.hidden)openSearch();else closeSearch(true)}
 function renderResults(){
  const query=input.value.trim();results.replaceChildren();
  if(!query){status.textContent='可搜尋目前已建置的 '+window.N8SearchIndex.pageCount+' 個頁面。';return}
  const matches=window.N8Search.search(window.N8SearchIndex.records,query,12);
  status.textContent=matches.length?'找到 '+matches.length+' 項結果，點選可前往頁面或段落。':'找不到符合的已建置內容，請換個關鍵字。';
  matches.forEach(item=>{
   const li=document.createElement('li'),a=document.createElement('a'),title=document.createElement('strong'),page=document.createElement('span');
   a.href=item.href;title.textContent=item.title;page.className='search-page-title';page.textContent=item.page;a.append(title,page);
   if(item.excerpt){const p=document.createElement('p');p.textContent=item.excerpt;a.append(p)}li.append(a);results.append(li);
  });
 }
 categories.forEach(button=>button.addEventListener('click',()=>{
  activeView=button.dataset.mobileView;root.hidden=true;rootFooter.hidden=true;back.hidden=false;views.forEach(v=>v.hidden=v.id!==activeView);categories.forEach(b=>b.setAttribute('aria-expanded',String(b===button)));scroll.scrollTop=0;
  const heading=document.getElementById(activeView).querySelector('.mobile-submenu-title');heading.setAttribute('tabindex','-1');heading.focus();
 }));
 mobile.querySelector('.mobile-menu-close').addEventListener('click',()=>closeMobile(true));
 mobile.querySelector('.mobile-menu-back').addEventListener('click',()=>{if(activeView)rootView(true);else closeMobile(true)});
 mobileSearchForm.addEventListener('submit',event=>{event.preventDefault();openSearch(toggle,mobileInput.value.trim())});
 mobile.addEventListener('cancel',e=>{e.preventDefault();closeMobile(true)});
 mobile.addEventListener('close',()=>{if(!mobile.open)closeMobile(false)});
 mobile.addEventListener('click',e=>{if(e.target===mobile){const r=mobile.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeMobile(true)}if(e.target.closest('a[href],[data-modal]'))closeMobile(false)});
 searchPanel.onsubmit=e=>{e.preventDefault();renderResults()};input.addEventListener('input',renderResults);
 searchPanel.querySelector('.search-close').addEventListener('click',()=>closeSearch(true));
 searchPanel.addEventListener('click',e=>{if(e.target.closest('.search-results a'))closeSearch(false)});
 searchPanel.addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&e.target===input){const first=results.querySelector('a');if(first){e.preventDefault();first.focus()}}});
 document.addEventListener('click',e=>{if(!searchPanel.hidden&&!searchPanel.contains(e.target)&&!e.target.closest('.search-button,[data-mobile-search]'))closeSearch()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(document.querySelector('.preview-dialog').open)return;if(mobile.open){e.preventDefault();closeMobile(true)}else if(!searchPanel.hidden){e.preventDefault();closeSearch(true)}else{closeMega(!document.querySelector('.mega').hidden);document.querySelector('.language-panel').hidden=true}}});
 const desktop=window.matchMedia('(min-width:1101px)');desktop.addEventListener('change',e=>{if(e.matches&&mobile.open)closeMobile()});
 function markCurrent(){
  const current=new URL(location.href),name=current.pathname.split('/').pop()||'index.html';
  document.querySelectorAll('.desktop-nav a,.mobile-submenu a,.mobile-menu-root a').forEach(a=>{
   const url=new URL(a.getAttribute('href'),location.href),filename=url.pathname.split('/').pop()||'index.html';
   a.removeAttribute('aria-current');if(url.origin===current.origin&&filename===name&&(!url.hash||url.hash===current.hash))a.setAttribute('aria-current',url.hash?'location':'page');
  });
  const section={'getting-started.html':'入門','download.html':'入門','promotions.html':'促銷活動','honeymoon-for-newcomers.html':'促銷活動','first-deposit-bonus.html':'促銷活動','tournaments.html':'錦標賽','poker.html':'撲克','ambassadors.html':'大使','friends-of-natural8.html':'大使','ambassador-charlie-chiu.html':'大使','ambassador-lee-wai-kiat.html':'大使','ambassador-fan-chih-wei.html':'大使','ambassador-sparrow-cheung.html':'大使','ambassador-kannapong-thanarattrakul.html':'大使','ambassador-thaiha.html':'大使','ambassador-win-poker-couple.html':'大使','ambassador-eric-tsai.html':'大使','ambassador-kitty-kuo.html':'大使','casino.html':'娛樂場','live-dealer.html':'娛樂場','slots.html':'娛樂場','baccarat.html':'娛樂場','blackjack.html':'娛樂場','roulette.html':'娛樂場'}[name];
  document.querySelectorAll('.desktop-nav [data-menu]').forEach(b=>b.classList.toggle('is-active',b.dataset.menu===section));
  categories.forEach(b=>b.classList.toggle('is-active',b.querySelector('span').textContent===section));
 }
 markCurrent();window.addEventListener('hashchange',markCurrent);
 window.N8Navigation={openMobile,closeMobile,toggleSearch,openSearch,closeSearch};
 const searchButton=document.querySelector('.search-button');searchButton.setAttribute('aria-expanded','false');searchButton.setAttribute('aria-controls','site-search');
})();
