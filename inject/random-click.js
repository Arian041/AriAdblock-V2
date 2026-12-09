// Anti-détection : clics aléatoires occasionnels sur des éléments neutres
(() => {
  if (window.__ariClickHook) return;
  window.__ariClickHook = true;
  setInterval(() => {
    if (Math.random() > 0.1) return;
    const els = document.querySelectorAll('a, button, div');
    if (els.length) els[Math.floor(Math.random() * els.length)].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }, 30000);
})();
