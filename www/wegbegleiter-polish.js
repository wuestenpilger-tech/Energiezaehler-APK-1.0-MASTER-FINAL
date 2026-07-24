(() => {
  'use strict';
  const tree='lebensbaum.svg';
  function addTrees(){
    document.querySelectorAll('h1,.wg-brand-heading,.brand h1').forEach(h=>{
      if((h.textContent||'').trim().toLowerCase()!=='wegbegleiter') return;
      if(h.parentElement?.classList.contains('wg-tree-title')) return;
      const wrap=document.createElement('div'); wrap.className='wg-tree-title';
      const a=document.createElement('img'), b=document.createElement('img');
      a.src=b.src=tree; a.alt=b.alt='';
      h.parentNode.insertBefore(wrap,h); wrap.append(a,h,b);
    });
  }
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',addTrees):addTrees();
})();
