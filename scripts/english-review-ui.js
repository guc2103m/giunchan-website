(() => {
  if (document.documentElement.lang !== 'en') return;
  const menu = document.querySelector('.menu-toggle');
  const refreshMenu = () => { if (menu) menu.setAttribute('aria-label', menu.getAttribute('aria-expanded') === 'true' ? 'Close Menu' : 'Open Menu'); };
  if (menu) { new MutationObserver(refreshMenu).observe(menu, {attributes: true, attributeFilter: ['aria-expanded']}); refreshMenu(); }
  const galleryToggle = document.querySelector('#gmk-case-toggle');
  if (galleryToggle) galleryToggle.addEventListener('click', () => { galleryToggle.textContent = galleryToggle.getAttribute('aria-expanded') === 'true' ? 'Show Fewer Product Examples' : 'View More Product Examples'; });
  const dialog = document.querySelector('#certificate-dialog');
  if (dialog) {
    document.querySelectorAll('.certificate-open').forEach(button => button.addEventListener('click', () => {
      const title = button.querySelector('.certificate-title');
      if (title) dialog.querySelector('#certificate-dialog-title').textContent = title.textContent;
      dialog.querySelector('.certificate-zoom').textContent = 'Enlarge to Original Size';
    }));
    const zoom = dialog.querySelector('.certificate-zoom');
    zoom.addEventListener('click', () => { zoom.textContent = zoom.getAttribute('aria-pressed') === 'true' ? 'Fit to Screen' : 'Enlarge to Original Size'; });
    dialog.querySelector('.certificate-close').setAttribute('aria-label', 'Close');
    dialog.addEventListener('close',()=>{zoom.textContent='Enlarge to Original Size';});
  }
  const patentStatus=document.querySelector('.certificate-status');
  if(patentStatus)document.querySelectorAll('[data-patent-filter]').forEach(button=>button.addEventListener('click',()=>{const count=[...document.querySelectorAll('.certificate-card')].filter(card=>!card.hidden).length;patentStatus.textContent=(button.dataset.patentFilter==='all'?'All Patent Certificates':button.getAttribute('aria-label'))+': '+count;}));
  const searchCount=document.querySelector('#result-count');
  if(searchCount){const refresh=()=>{const match=searchCount.textContent.match(/^(\d+)개의 글$/);if(match)searchCount.textContent=match[1]+' articles';};new MutationObserver(refresh).observe(searchCount,{childList:true,characterData:true,subtree:true});refresh();}
})();
