/* Search only the generated local index; usable without a server. */
(function(root){
 'use strict';
 const normalize=value=>String(value||'').normalize('NFKC').toLocaleLowerCase('zh-Hant').replace(/[^\p{L}\p{N}]/gu,'');
 function search(records,query,limit=12){
  const raw=String(query||'').trim().slice(0,120),compact=normalize(raw);
  if(!compact)return [];
  const tokens=raw.split(/\s+/).map(normalize).filter(Boolean);
  return records.map((item,order)=>{
   const title=normalize(item.title),page=normalize(item.page),aliases=normalize(item.aliases),excerpt=normalize(item.excerpt);
   const fields=[title,page,aliases,excerpt],match=tokens.every(token=>fields.some(field=>field.includes(token)));
   if(!match)return null;
   const score=(title===compact?100:0)+(title.includes(compact)?40:0)+(page===compact?20:0)+(aliases.includes(compact)?10:0)+tokens.reduce((n,t)=>n+(title.includes(t)?8:0),0);
   return {item,score,order};
  }).filter(Boolean).sort((a,b)=>b.score-a.score||a.order-b.order).slice(0,limit).map(r=>r.item);
 }
 const api={normalize,search};if(typeof module==='object'&&module.exports)module.exports=api;else root.N8Search=api;
})(typeof window==='object'?window:globalThis);
