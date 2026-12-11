/* Site-wide helpers: pressed buttons on iPhones, and moving heading icons. */

/* iPhones and iPads only show a button's pressed look (:active) on a page that listens for touches. */
document.addEventListener('touchstart', function () {}, { passive: true });

/* Headings with moving icons beside them (the coins by "Select your level") rest while they're
   off screen. (The planets on the year pages are handled by worlds.js.) */
(function () {
  'use strict';
  if (!('IntersectionObserver' in window)) return;
  var heads = document.querySelectorAll('.section-title.coins');
  if (!heads.length) return;
  var watch = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { e.target.classList.toggle('off-screen', !e.isIntersecting); });
  });
  for (var i = 0; i < heads.length; i++) watch.observe(heads[i]);
})();
