/* Year pages: turns the "Choose your world" grid into a carousel steered by a pixel joystick.
   One world sits in the centre with its neighbours small and faded either side, and it wraps
   round (last world -> first). Click either half of the joystick, press the arrow keys, swipe,
   tap a dot or click a side world to move; Enter (or clicking the centre world) starts it.
   Without JavaScript the plain grid of worlds is shown instead. */
(function () {
  'use strict';
  var section = document.querySelector('.world-select');
  var list = section && section.querySelector('.world-grid');
  var controls = section && section.querySelector('.world-controls');
  if (!list || !controls) return;

  var items = Array.prototype.slice.call(list.children);
  var n = items.length;
  if (n < 2) return;

  var cards = items.map(function (li) { return li.querySelector('.world-card'); });
  var names = cards.map(function (a) {
    var el = a.querySelector('.world-name');
    return el ? el.textContent.trim() : '';
  });
  var pips = Array.prototype.slice.call(controls.querySelectorAll('.pip'));
  var joy = controls.querySelector('.joy');
  var stick = controls.querySelector('.joy-stick');
  var status = controls.querySelector('[data-world-status]');
  var stickHome = stick.getAttribute('src');
  var half = Math.floor(n / 2);
  var cur = 0;
  var tiltTimer = null;
  var swipedAt = 0;

  // Start on the world named in the address (#world-3), e.g. after pressing Back.
  var m = /^#world-(\d+)$/.exec(location.hash);
  if (m && +m[1] >= 1 && +m[1] <= n) cur = +m[1] - 1;

  // Preload the tilted joystick so the first push doesn't flicker.
  ['left', 'right'].forEach(function (side) { new Image().src = stick.getAttribute('data-' + side); });

  // Position of world i relative to the centre: 0 = centre, -1/1 = either side, further = hidden.
  function offset(i) { return ((i - cur + n + half) % n) - half; }

  function render() {
    items.forEach(function (li, i) {
      var d = offset(i);
      li.setAttribute('data-pos', d);
      if (d === 0) li.removeAttribute('aria-hidden'); else li.setAttribute('aria-hidden', 'true');
      cards[i].tabIndex = d === 0 ? 0 : -1;
    });
    pips.forEach(function (p, i) { p.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
  }

  function tilt(dir) {
    if (!dir) return;
    var side = dir < 0 ? 'left' : 'right';
    stick.src = stick.getAttribute('data-' + side);
    joy.classList.remove('tilt-left', 'tilt-right');
    joy.classList.add('tilt-' + side);
    clearTimeout(tiltTimer);
    tiltTimer = setTimeout(function () {
      stick.src = stickHome;
      joy.classList.remove('tilt-left', 'tilt-right');
    }, 200);
  }

  function go(i) {
    i = (i + n) % n;
    if (i === cur) return;
    var dir = offset(i) < 0 ? -1 : 1;
    var focusCard = cards.indexOf(document.activeElement) !== -1;
    cur = i;
    tilt(dir);
    render();
    if (focusCard) cards[cur].focus({ preventScroll: true });
    status.textContent = 'World ' + (cur + 1) + ' of ' + n + ': ' + names[cur];
    try { history.replaceState(history.state, '', '#world-' + (cur + 1)); } catch (e) { /* ignore */ }
  }

  function step(dir) { go(cur + dir); }

  controls.querySelector('.joy-prev').addEventListener('click', function () { step(-1); });
  controls.querySelector('.joy-next').addEventListener('click', function () { step(1); });
  pips.forEach(function (p, i) { p.addEventListener('click', function () { go(i); }); });

  // Clicking a faded side world brings it to the centre instead of opening it.
  cards.forEach(function (a, i) {
    a.addEventListener('click', function (e) {
      if (Date.now() - swipedAt < 400) { e.preventDefault(); return; }
      if (i === cur || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      go(i);
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var t = e.target;
    var tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'Enter' && (t === document.body || t === document.documentElement)) {
      e.preventDefault();
      cards[cur].click();
    }
  });

  // Swipe left or right on a phone.
  var sx = null, sy = 0;
  list.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { sx = null; return; }
    sx = e.touches[0].clientX;
    sy = e.touches[0].clientY;
  }, { passive: true });
  list.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var t = e.changedTouches[0];
    var dx = t.clientX - sx, dy = t.clientY - sy;
    sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swipedAt = Date.now();
      step(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  window.addEventListener('hashchange', function () {
    var h = /^#world-(\d+)$/.exec(location.hash);
    if (h && +h[1] >= 1 && +h[1] <= n) go(+h[1] - 1);
  });

  render();
  section.classList.add('is-carousel');
  controls.hidden = false;
})();
