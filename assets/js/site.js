/* Site-wide helper: the coin-insert intro on the home page. */
(function () {
  'use strict';
  var root = document.documentElement;

  // ----- Coin-insert intro (home page). CSS runs the animation; this lets people skip it
  // and tidies up afterwards. The page head decides whether it plays at all.
  var intro = document.getElementById('coin-intro');
  if (intro) {
    if (!root.classList.contains('play-intro')) {
      intro.parentNode.removeChild(intro);
    } else {
      try { sessionStorage.setItem('sa-intro', '1'); } catch (e) { /* ignore */ }
      var done = false;
      var finish = function () {
        if (done) return;
        done = true;
        root.classList.remove('play-intro', 'skip-intro');
        window.removeEventListener('keydown', onKey, true);
        if (intro.parentNode) intro.parentNode.removeChild(intro);
      };
      var skip = function () {
        if (done || root.classList.contains('skip-intro')) return;
        root.classList.add('skip-intro');
        setTimeout(finish, 250);
      };
      // Capture keys first so a key pressed to skip isn't also typed into the puzzle.
      var onKey = function (e) {
        if (e.key !== 'Tab') { e.preventDefault(); e.stopPropagation(); }
        skip();
      };
      intro.addEventListener('click', skip);
      window.addEventListener('keydown', onKey, true);
      intro.addEventListener('animationend', function (e) {
        if (e.target === intro) finish();
      });
      setTimeout(finish, 3400); // safety net
    }
  }
})();
