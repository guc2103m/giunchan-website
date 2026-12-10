(() => {
  const grid = document.getElementById('home-insight-cards');
  const status = document.getElementById('home-insight-status');
  if (!grid || !status) return;
  fetch('/en/home-insights.json', {headers: {Accept: 'application/json'}})
    .then(response => { if (!response.ok) throw new Error('Local review cards unavailable'); return response.json(); })
    .then(({html, count}) => { grid.innerHTML = html || ''; grid.setAttribute('aria-busy', 'false'); status.hidden = count > 0; if (!count) status.textContent = 'No new research content is available.'; })
    .catch(() => { grid.replaceChildren(); grid.setAttribute('aria-busy', 'false'); status.hidden = false; status.textContent = 'Research content could not be loaded. Please try again later.'; });
})();
