(function () {
  try {
    var saved = localStorage.getItem('rukh-color-scheme');
    var resolved =
      saved === 'light' || saved === 'dark'
        ? saved
        : window.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark';
    var meta = document.querySelector('meta[name="color-scheme"]');
    var sup = document.querySelector('meta[name="supported-color-schemes"]');
    var themeMeta = document.querySelector('meta[name="theme-color"]');
    var onlyScheme = 'only ' + resolved;
    if (meta) meta.content = onlyScheme;
    if (sup) sup.content = onlyScheme;
    if (themeMeta) themeMeta.content = resolved === 'light' ? '#eef3f9' : '#090b10';
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = onlyScheme;
  } catch (_) {}
})();
