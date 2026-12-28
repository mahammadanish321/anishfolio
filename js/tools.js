// Sidebar bottom-left tools: theme toggle (persisted) + demo quick actions.
(function () {
  const root = document.documentElement;
  const saved = localStorage.getItem('portfolio_theme');
  if (saved === 'dark' || saved === 'light') {
    root.setAttribute('data-theme', saved);
  }

  const themeBtn = document.getElementById('themeToggle');
  function syncThemeIcon() {
    if (!themeBtn) return;
    const isDark = root.getAttribute('data-theme') === 'dark';
    themeBtn.setAttribute('aria-pressed', String(isDark));
    themeBtn.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    const sun = themeBtn.querySelector('.icon-sun');
    const moon = themeBtn.querySelector('.icon-moon');
    if (sun) sun.style.display = isDark ? 'block' : 'none';
    if (moon) moon.style.display = isDark ? 'none' : 'block';
  }

  if (themeBtn) {
    syncThemeIcon();
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem('portfolio_theme', next);
      syncThemeIcon();
    });
  }

  // Demo quick-action buttons (copy link / feedback).
  document.querySelectorAll('.sidebar-tools [data-demo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.demo;
      if (kind === 'share' && navigator.clipboard) {
        navigator.clipboard.writeText(location.href).catch(() => {});
      }
      btn.classList.add('is-done');
      setTimeout(() => btn.classList.remove('is-done'), 1200);
    });
  });

  // Which page this is (home, projects, project-merge…) for the stats.
  function pageName() {
    const m = location.pathname.match(/\/projects\/([a-z0-9-]+)\/?$/);
    const p = m ? 'projects' : (location.pathname.split('/').pop() || 'index').replace('.html', '') || 'index';
    const slug = m ? m[1] : new URLSearchParams(location.search).get('p');
    return (p === 'index' ? 'home' : p) + (slug ? '-' + slug : '');
  }
  // Count each page once per visit (for "most viewed" in the admin dashboard).
  if (window.API_BASE) {
    const key = 'pageSeen:' + pageName();
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1');
      fetch(window.API_BASE + '/api/analytics/page', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ page: pageName() }), keepalive: true }).catch(() => {});
    }
  }

  // Website view counter (increment once per session, otherwise read current total).
  const viewNum = document.getElementById('viewCountNum');
  if (viewNum && window.API_BASE) {
    const counted = sessionStorage.getItem('portfolio_view_counted') === '1';
    const endpoint = counted ? '/api/analytics/views' : '/api/analytics/view';
    const method = counted ? 'GET' : 'POST';

    fetch(window.API_BASE + endpoint, method === 'POST' ? { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ page: pageName() }) } : { method })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || typeof data.totalViews !== 'number') return;
        if (!counted) sessionStorage.setItem('portfolio_view_counted', '1');
        viewNum.textContent = data.totalViews.toLocaleString();
      })
      .catch(() => {
        // Backend unreachable: keep the demo count shown in the markup.
      });
  }
})();
