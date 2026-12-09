// Anti-détection : mouvements de souris aléatoires simulés
(() => {
  if (window.__ariMouseHook) return;
  window.__ariMouseHook = true;
  const move = () => {
    const x = Math.random() * window.innerWidth;
    const y = Math.random() * window.innerHeight;
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: x, clientY: y, bubbles: true }));
  };
  setInterval(move, 10000);
})();
