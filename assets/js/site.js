/* Site-wide helpers: the "easy-read text" toggle (saved on this device). */
(function () {
  'use strict';
  var btn = document.getElementById('easy-read-toggle');
  if (!btn) return;
  var root = document.documentElement;
  function paint() {
    var on = root.classList.contains('easy-read');
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.querySelector('span').textContent = on ? 'ON' : 'OFF';
  }
  btn.addEventListener('click', function () {
    root.classList.toggle('easy-read');
    try { localStorage.setItem('sa-easyread', root.classList.contains('easy-read') ? '1' : '0'); } catch (e) { /* ignore */ }
    paint();
  });
  paint();
})();
