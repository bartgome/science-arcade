/* Year pages: turns the "Choose your world" grid into a carousel steered by a pixel joystick.
   One world sits in the centre with its neighbours small and faded either side, and it wraps
   round (last world -> first). Click either half of the joystick, press the arrow keys, drag or
   swipe on a phone, tap a dot or click a side world to move; Enter (or clicking the centre
   world) starts it. Without JavaScript the plain grid of worlds is shown instead. */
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
  var half = Math.floor(n / 2);
  var cur = 0;
  var pos = [];        // where each world is drawn now: 0 centre, -1/1 sides, -2/2 parked out of sight
  var lastMove = 0;
  var swipedAt = 0;

  // Start on the world named in the address (#world-3), e.g. after pressing Back.
  var m = /^#world-(\d+)$/.exec(location.hash);
  if (m && +m[1] >= 1 && +m[1] <= n) cur = +m[1] - 1;

  // ----- Joystick frames: neutral, half-tilted and fully tilted each way.
  var frames = { home: stick.getAttribute('src') };
  ['left', 'left-half', 'right', 'right-half'].forEach(function (k) {
    frames[k] = stick.getAttribute('data-' + k);
    new Image().src = frames[k]; // preload so the first push doesn't flicker
  });
  var tiltTimers = [];
  function setStick(k) { if (stick.getAttribute('src') !== frames[k]) stick.src = frames[k]; }
  function clearTilt() { tiltTimers.forEach(clearTimeout); tiltTimers = []; }
  function tilt(dir) {
    clearTilt();
    var side = dir < 0 ? 'left' : 'right';
    joy.classList.remove('tilt-left', 'tilt-right');
    joy.classList.add('tilt-' + side);
    setStick(side + '-half');
    [[60, side], [240, side + '-half'], [310, 'home']].forEach(function (f) {
      tiltTimers.push(setTimeout(function () {
        setStick(f[1]);
        if (f[1] === 'home') joy.classList.remove('tilt-left', 'tilt-right');
      }, f[0]));
    });
  }

  // Position of world i relative to the centre, wrapping round.
  function offset(i) { return ((i - cur + n + half) % n) - half; }

  // Where every world goes next. A world leaving the view parks on the side it left by and
  // waits there, so nothing ever streaks across behind the centre card.
  function targets(dir) {
    return items.map(function (li, i) {
      var d = offset(i), p = pos[i];
      if (d >= -1 && d <= 1) return d;
      if (p === undefined) return d < 0 ? -2 : 2;
      if (p === -1 || p === 1) return p * 2;
      if (p === 0) return dir > 0 ? -2 : 2;
      return p;
    });
  }

  function place(next, dir) {
    // A world coming into view first jumps (unseen) to the side it should slide in from.
    var snapped = [];
    next.forEach(function (d, i) {
      var p = pos[i];
      if (p === undefined || Math.abs(p) <= 1 || Math.abs(d) > 1) return;
      var from = d !== 0 ? (d < 0 ? -2 : 2) : (dir > 0 ? 2 : -2);
      if (from === p) return;
      items[i].style.transition = 'none';
      items[i].setAttribute('data-pos', from);
      snapped.push(items[i]);
    });
    if (snapped.length) {
      void list.offsetWidth; // apply the jump before the slide starts
      snapped.forEach(function (li) { li.style.transition = ''; });
    }
    endDrag();
    next.forEach(function (d, i) {
      pos[i] = d;
      items[i].setAttribute('data-pos', d);
      if (d === 0) items[i].removeAttribute('aria-hidden'); else items[i].setAttribute('aria-hidden', 'true');
      cards[i].tabIndex = d === 0 ? 0 : -1;
    });
    pips.forEach(function (p, i) { p.setAttribute('aria-current', i === cur ? 'true' : 'false'); });
  }

  function go(i) {
    i = ((i % n) + n) % n;
    if (i === cur) { endDrag(); return; }
    var dir = offset(i) < 0 ? -1 : 1;
    var focusCard = cards.indexOf(document.activeElement) !== -1;
    cur = i;
    lastMove = Date.now();
    tilt(dir);
    place(targets(dir), dir);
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
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      if (e.repeat && Date.now() - lastMove < 220) return; // holding a key: steady, not a blur
      step(e.key === 'ArrowLeft' ? -1 : 1);
    } else if (e.key === 'Enter' && (t === document.body || t === document.documentElement)) {
      e.preventDefault();
      cards[cur].click();
    }
  });

  // ----- Phones: the row follows your finger, then glides on to the next world (or back).
  var drag = null, dragging = false;
  function endDrag() {
    if (!dragging) return;
    dragging = false;
    list.classList.remove('no-slide', 'is-dragging');
    list.style.removeProperty('--drag');
  }
  function lean(dx) {
    var a = Math.abs(dx), side = dx < 0 ? 'right' : 'left'; // pulling left heads for the next world
    clearTilt();
    setStick(a > 70 ? side : a > 20 ? side + '-half' : 'home');
  }
  list.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { drag = null; return; }
    drag = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), dx: 0, horiz: null };
  }, { passive: true });
  list.addEventListener('touchmove', function (e) {
    if (!drag) return;
    var t = e.touches[0], dx = t.clientX - drag.x, dy = t.clientY - drag.y;
    if (drag.horiz === null) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      drag.horiz = Math.abs(dx) > Math.abs(dy);
      if (drag.horiz) { dragging = true; list.classList.add('no-slide', 'is-dragging'); }
    }
    if (!drag.horiz) return;
    drag.dx = dx;
    list.style.setProperty('--drag', dx + 'px');
    lean(dx);
  }, { passive: true });
  function release(cancelled) {
    var d = drag;
    drag = null;
    if (!d || !d.horiz) return;
    swipedAt = Date.now();
    var quick = Date.now() - d.t < 250;
    if (!cancelled && (Math.abs(d.dx) > 60 || (quick && Math.abs(d.dx) > 25))) {
      step(d.dx < 0 ? 1 : -1);
    } else {
      endDrag(); // not far enough: glide back
      setStick('home');
    }
  }
  list.addEventListener('touchend', function () { release(false); }, { passive: true });
  list.addEventListener('touchcancel', function () { release(true); }, { passive: true });

  window.addEventListener('hashchange', function () {
    var h = /^#world-(\d+)$/.exec(location.hash);
    if (h && +h[1] >= 1 && +h[1] <= n) go(+h[1] - 1);
  });

  // First draw: put every world in place without sliding.
  list.classList.add('no-slide');
  place(targets(0), 0);
  section.classList.add('is-carousel');
  controls.hidden = false;
  void list.offsetWidth;
  list.classList.remove('no-slide');
})();
