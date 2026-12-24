(()=>{
'use strict';
const key=decodeURIComponent(location.hash.slice(1)),one=s=>document.querySelector(s);
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('button,a')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const t=document.createElement('span');t.className='touch8';t.style.left=e.clientX-6+'px';t.style.top=e.clientY-6+'px';
 const el=e.target.closest('dialog')||document.body;el.appendChild(t);setTimeout(()=>t.remove(),380)
},true);
if(one('[data-part="main"]')){
 if(key.startsWith('q-')){
  const id=key.slice(2),q=one('#query');
  if(id.startsWith('CNX')){
   const r=list.find(t=>t.id===id);
   if(r)Array.from(document.querySelectorAll('[data-part]')).find(b=>r.category.startsWith(b.dataset.part))?.click()
  }
  q.value=id;q.dispatchEvent(new Event('input'));
  Array.from(document.querySelectorAll('[data-key]')).find(t=>t.dataset.key===id)?.click()
 }else if(/^[234]BR[12]WC$/.test(key)){
  one('#type').value=key;one('#type').dispatchEvent(new Event('input'))
 }else if(['高层住宅','乡村','传统院落','别墅'].includes(key))one('[data-part="'+key+'"]')?.click()
}
if(one('#controls #angle')){
 if(['mark','angle'].includes(key))one('#'+key).click();
 if(key.startsWith('q-')){
  const id=key.slice(2),q=one('#search');q.value=id;q.dispatchEvent(new Event('input'));
  Array.from(document.querySelectorAll('[data-id]')).find(t=>t.dataset.id===id)?.click()
 }
}
if(key==='terms8'&&typeof glossary==='function')glossary();
if(key==='list8'&&typeof catalog==='function')catalog();
if(typeof review8==='function'){
 let last=false;
 const notify=()=>{if(parent!==window&&last!==dirty){last=dirty;parent.postMessage({type:'dirty8',dirty:last},'*')}};
 setInterval(notify,280);
 addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
}
})();
