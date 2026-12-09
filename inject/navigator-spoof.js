// Anti-détection : platform cohérente
(() => {
  try {
    Object.defineProperty(navigator, 'platform', { get: () => 'Win32' });
  } catch (e) {}
})();
