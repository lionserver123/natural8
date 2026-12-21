(()=>{
 const people=JSON.parse(document.getElementById('ambassadors-data').textContent),choices=[...document.querySelectorAll('[data-ambassador]')];
 const find=s=>document.querySelector(s),rp=document.documentElement.dataset.rootPrefix||'',asset=s=>rp+'assets/ambassadors/'+s.split('/').pop();
 const slugs=people.map(p=>p.url.split('/').pop());let selected=1;
 const flags={'taiwan':'台灣旗幟','vietnam':'越南國旗','thailand':'泰國國旗','hong-kong':'香港區旗'};
 function select(index,updateHash=false){
  if(index<0||index>=people.length)return;selected=index;const p=people[index];
  const fullPage=find('.profile-detail-link'),slug=p.url.split('/').pop();if(fullPage){fullPage.hidden=!window.N8ProfileRoutes[slug];fullPage.href=rp+(window.N8ProfileRoutes[slug]||'ambassadors/ambassadors.html#'+slug)}
  for(const [selector,value] of [['.ambassador-name',p.title],['.ambassador-subtitle',p.subtitle],['.ambassador-earnings',p.total_live_earning],['.ambassador-best',p.best_live_cash],['.ambassador-description',p.description],['.profile-detail-name',p.title],['.profile-detail-description',p.description]])find(selector).textContent=value;
  const flag=find('.ambassador-country');flag.src=asset(p.country);flag.alt=Object.entries(flags).find(([key])=>p.country.includes(key))?.[1]||'地區旗幟';
  const portrait=find('.ambassador-portrait');portrait.src=asset(p.img);portrait.alt=p.title;
  choices.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));find('.ambassador-status').textContent='目前顯示 '+p.title;
  if(updateHash){history.replaceState(null,'','#'+slugs[index]);window.dispatchEvent(new Event('hashchange'))}
 }
 function fromHash(){const index=slugs.indexOf(location.hash.slice(1));if(index>=0&&index!==selected)select(index)}
 choices.forEach((b,i)=>{b.addEventListener('click',()=>select(i,true));b.addEventListener('keydown',e=>{let next;if(e.key==='ArrowRight'||e.key==='ArrowDown')next=(i+1)%people.length;else if(e.key==='ArrowLeft'||e.key==='ArrowUp')next=(i-1+people.length)%people.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=people.length-1;if(next!==undefined){e.preventDefault();select(next,true);choices[next].focus()}})});
 fromHash();window.addEventListener('hashchange',fromHash);
})();
