// Appliqué avant l'affichage de la page pour éviter un flash du mauvais thème.
(function () {
  var pref = localStorage.getItem('theme');
  var dark = pref === 'dark' || (pref !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#020617' : '#0f172a');
})();

// Capture au plus tôt la proposition d'installation (Chrome / Edge / Android),
// qui peut arriver avant le démarrage de React.
window.addEventListener('beforeinstallprompt', function (e) {
  e.preventDefault();
  window.__installPrompt = e;
  window.dispatchEvent(new Event('installprompt:ready'));
});
