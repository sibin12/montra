// Applies the saved theme before first paint to avoid a light/dark flash.
// The preference lives in IndexedDB; this mirror in localStorage holds only "light", "dark" or "system".
(function () {
  try {
    var pref = localStorage.getItem('montra:theme') || 'system';
    var dark = pref === 'dark' || (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
