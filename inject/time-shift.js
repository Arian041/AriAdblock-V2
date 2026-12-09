// Anti-détection : décalage léger de l'horloge perçue (performance.now)
(() => {
  if (window.__ariTimeHook) return;
  window.__ariTimeHook = true;
  const shift = 2 * 3600 * 1000;
  const orig = performance.now.bind(performance);
  performance.now = () => orig() + shift;
})();
