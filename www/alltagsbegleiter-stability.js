(function(){
'use strict';
const VERSION='1.5';
function deviceHome(){ return 'index.html';
}
function isHome(){
  const n=(location.pathname.split('/').pop()||'').toLowerCase();
  return !n || n==='index.html' || n==='tablet.html' || n==='handy.html';
}
function addChrome(){
  document.documentElement.setAttribute('data-ab-version',VERSION);
  if(isHome()) return;
  const nav=document.createElement('nav');
  nav.className='ab-fixed-nav';
  nav.setAttribute('aria-label','Seitennavigation');
  nav.innerHTML='<button type="button" class="ab-nav-btn" data-ab-back aria-label="Zurück">← <span>Zurück</span></button><button type="button" class="ab-nav-btn ab-home" data-ab-home aria-label="Zur zentralen Übersicht">⌂ <span>Zentrale Übersicht</span></button>';
  document.body.appendChild(nav);
  nav.querySelector('[data-ab-back]').addEventListener('click',function(){
    location.href='heute.html';
  });
  nav.querySelector('[data-ab-home]').addEventListener('click',function(){ location.href=deviceHome(); });
}
function improveFileInputs(){
  document.addEventListener('click',function(ev){
    let input=null;
    const target=ev.target;
    if(target && target.matches && target.matches('input[type="file"]')) input=target;
    if(!input && target && target.closest){
      const label=target.closest('label');
      if(label){
        if(label.htmlFor) input=document.getElementById(label.htmlFor);
        if(!input) input=label.querySelector('input[type="file"]');
      }
    }
    if(input && input.dataset && input.dataset.browserFile === 'true'){
      // Diese Datei muss durch den normalen Browser-Dateidialog gewählt werden.
      // Nicht an die Android-Dateibrücke weiterreichen, da diese den lokalen
      // 127.0.0.1-Server verlassen bzw. beenden kann.
      return;
    }
    if(input && window.AlltagsbegleiterFiles && window.AlltagsbegleiterFiles.isNative){
      ev.preventDefault(); ev.stopPropagation();
      window.AlltagsbegleiterFiles.openForInput(input);
    }
  },true);
  document.querySelectorAll('input[type="file"]').forEach(function(input){
    input.setAttribute('aria-label',input.getAttribute('aria-label')||'Datei auswählen');
  });
}
function markWideElements(){
  document.querySelectorAll('table').forEach(function(table){
    if(table.parentElement && !table.parentElement.classList.contains('ab-table-scroll')){
      const wrap=document.createElement('div'); wrap.className='ab-table-scroll';
      table.parentNode.insertBefore(wrap,table); wrap.appendChild(table);
    }
  });
}
document.addEventListener('DOMContentLoaded',function(){addChrome();improveFileInputs();markWideElements();});
})();
