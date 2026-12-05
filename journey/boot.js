// Runs before first paint: mark JS on, and skip the 3D world for reduced
// motion (the chapters then read as a plain stacked page).
(function () {
  var root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.add('still');
  }
})();
