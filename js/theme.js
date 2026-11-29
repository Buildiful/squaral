/* Local appearance preference; applied before the first paint. */
(() => {
  'use strict';
  const key = 'squaral.theme';
  const root = document.documentElement;
  let theme = 'light';
  try { if (localStorage.getItem(key) === 'dark') theme = 'dark'; } catch {}
  root.dataset.theme = theme;
  function init() {
    const toggle = document.getElementById('theme-toggle');
    if (!toggle) return;
    function render() {
      const dark = theme === 'dark';
      root.dataset.theme = theme;
      toggle.setAttribute('aria-pressed', String(dark));
      toggle.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    }
    toggle.addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, theme); } catch {}
      render();
    });
    window.addEventListener('storage', event => {
      if (event.key !== key && event.key !== null) return;
      theme = event.newValue === 'dark' ? 'dark' : 'light';
      render();
    });
    render();
    toggle.hidden = false;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
