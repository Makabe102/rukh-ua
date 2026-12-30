(function () {
  try {
    var saved = localStorage.getItem('rukh-color-scheme');
    var resolved =
      saved === 'light' || saved === 'dark'
        ? saved
        : saved === 'system' && window.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark';
    var meta = document.querySelector('meta[name="color-scheme"]');
    var sup = document.querySelector('meta[name="supported-color-schemes"]');
    var themeMeta = document.querySelector('meta[name="theme-color"]');
    /* Keep "light dark" so Chrome Auto-Dark, Samsung Internet & Android WebView
       recognize native dark-mode support and NEVER algorithmically invert Light Theme! */
    if (meta) meta.content = 'light dark';
    if (sup) sup.content = 'light dark';
    if (themeMeta) themeMeta.content = resolved === 'light' ? '#edf1f7' : '#07090d';
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved === 'dark' ? 'dark' : 'light dark';
  } catch (_) {}
})();
