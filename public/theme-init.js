(function () {
  try {
    var saved = localStorage.getItem('rukh-color-scheme');
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (saved === 'light' || saved === 'dark') {
      if (meta) meta.content = saved;
      document.documentElement.dataset.theme = saved;
    } else {
      if (meta) meta.content = 'light dark';
      document.documentElement.dataset.theme = window.matchMedia(
        '(prefers-color-scheme: light)'
      ).matches
        ? 'light'
        : 'dark';
    }
  } catch (_) {}
})();
