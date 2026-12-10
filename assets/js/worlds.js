/* Year pages: turns the "Choose your world" grid into a carousel steered by a pixel joystick.
   One world sits in the centre with its neighbours small and faded either side, and it wraps
   round (last world -> first). Click (or hold) either half of the joystick, press (or hold) the
   arrow keys, drag or swipe on a phone, tap a dot or click a side world to move; Enter (or
   clicking the centre world) starts it. Without JavaScript the plain grid of worlds is shown. */
(function () {
  'use strict';
  // The spinning planets either side of the heading only move while it is on screen.
  var title = document.getElementById('worlds-title');
  if (title && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      title.classList.toggle('off-screen', !entries[entries.length - 1].isIntersecting);
    }).observe(title);
  }
  // Stars on the cards of worlds with areas of games (stages.js saves them on this device).
  Array.prototype.forEach.call(document.querySelectorAll('[data-world-stars]'), function (box) {
    var sets, stars = 0, cleared = 0, count = 0, bar = box.querySelector('.ws-bar');
    try { sets = JSON.parse(box.getAttribute('data-world-stars')); } catch (e) { return; }
    sets.forEach(function (set) {
      var got = {}, row = document.createElement('span');
      row.className = 'ws-row';   // one row of pips for each area
      bar.appendChild(row);
      try { got = (JSON.parse(localStorage.getItem('sa-stages-' + set.key)) || {}).stars || {}; } catch (e) { /* no saving here */ }
      (set.ids || []).forEach(function (id) {
        var n = +got[id] || 0, pip = document.createElement('i');
        stars += n;
        if (n) { cleared++; pip.className = 'on'; }
        count++;
        row.appendChild(pip);
      });
    });
    if (!count) return;
    var txt = box.querySelector('[data-ws-text]'), b = document.createElement('b'), sub = document.createElement('span');
    b.textContent = stars ? stars + ' of ' + count * 3 + ' stars' : count * 3 + ' stars to win';
    sub.className = 'ws-sub';
    sub.textContent = stars ? ' · ' + cleared + ' of ' + count + ' stages' : ' · ' + count + ' stages';
    txt.appendChild(b);
    txt.appendChild(sub);
    box.hidden = false;
  });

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

  // ----- The joystick. Frames: neutral, half-tilted and fully tilted each way.
  var frames = { home: stick.getAttribute('src') };
  ['left', 'left-half', 'right', 'right-half'].forEach(function (k) {
    frames[k] = stick.getAttribute('data-' + k);
    new Image().src = frames[k]; // preload so the first push doesn't flicker
  });
  var seq = [];          // timers for the frame sequence that is playing
  var held = null;       // 'left' / 'right' while the stick is held over
  var hoverSide = null;  // the half the mouse is over (the stick leans that way)
  var pressedAt = 0;
  function setStick(k) { if (stick.getAttribute('src') !== frames[k]) stick.src = frames[k]; }
  function clearSeq() { seq.forEach(clearTimeout); seq = []; }
  function later(ms, fn) { seq.push(setTimeout(fn, ms)); }
  function play(steps) {
    clearSeq();
    steps.forEach(function (st) { later(st[0], function () { setStick(st[1]); }); });
  }
  function rest() { return hoverSide ? hoverSide + '-half' : 'home'; }
  function setHold(side) {
    joy.classList.toggle('hold-left', side === 'left');
    joy.classList.toggle('hold-right', side === 'right');
  }
  // Push the stick over and keep it there (until releaseStick).
  function holdStick(side) {
    held = side;
    pressedAt = Date.now();
    setHold(side);
    play([[0, side + '-half'], [60, side]]);
  }
  // Let go: it springs back through the half-way frame (after showing the full tilt briefly).
  function releaseStick() {
    if (!held) return;
    var side = held;
    held = null;
    later(Math.max(0, 200 - (Date.now() - pressedAt)), function () {
      if (held) return;
      setHold(null);
      setStick(side + '-half');
      later(70, function () { if (!held) setStick(rest()); });
    });
  }
  function pushStick(side) { holdStick(side); releaseStick(); }
  // The effects that go with every push (see .fx-left / .fx-right in the CSS): restart them.
  var fxTimer = null;
  function fx(side) {
    joy.classList.remove('fx-left', 'fx-right');
    void joy.offsetWidth;
    joy.classList.add('fx-' + side);
    // Clear them once played, so the hover effects (which they override) come back.
    clearTimeout(fxTimer);
    fxTimer = setTimeout(function () { joy.classList.remove('fx-left', 'fx-right'); }, 700);
  }

  // Attract mode: until someone uses the joystick it gives a little wiggle every few seconds,
  // like an arcade machine waiting for a player.
  var interacted = false, inView = false, attractTimer = null;
  function stopAttract() { interacted = true; clearTimeout(attractTimer); }
  function attract() {
    attractTimer = setTimeout(attract, 6500);
    if (interacted || held || document.hidden || !inView) return;
    fx('left');
    play([[0, 'left-half'], [70, 'left'], [230, 'left-half'], [300, 'home'],
          [420, 'right-half'], [490, 'right'], [650, 'right-half'], [720, 'home']]);
    later(420, function () { fx('right'); });
  }
  // It plays with "reduce motion" on too: it is small and stops for good once anyone uses it.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) { inView = entries[0].isIntersecting; }, { threshold: 0.6 }).observe(joy);
    attractTimer = setTimeout(attract, 2500);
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
      items[i].style.setProperty('transition', 'none', 'important'); // beats the reduced-motion glide too
      items[i].setAttribute('data-pos', from);
      snapped.push(items[i]);
    });
    if (snapped.length) {
      void list.offsetWidth; // apply the jump before the slide starts
      snapped.forEach(function (li) { li.style.removeProperty('transition'); });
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

  // holding: the stick is already being held over (mouse button or arrow key down).
  function go(i, holding) {
    i = ((i % n) + n) % n;
    if (i === cur) { endDrag(); return; }
    var dir = offset(i) < 0 ? -1 : 1;
    var side = dir < 0 ? 'left' : 'right';
    var focusCard = cards.indexOf(document.activeElement) !== -1;
    cur = i;
    lastMove = Date.now();
    stopAttract();
    if (!holding) pushStick(side);
    fx(side);
    place(targets(dir), dir);
    if (focusCard) cards[cur].focus({ preventScroll: true });
    status.textContent = 'World ' + (cur + 1) + ' of ' + n + ': ' + names[cur];
    try { history.replaceState(history.state, '', '#world-' + (cur + 1)); } catch (e) { /* ignore */ }
  }

  function step(dir, holding) { go(cur + dir, holding); }

  // Joystick halves. With a mouse: press and hold to keep going; hovering leans the stick.
  // Taps and the keyboard (Enter / Space on a focused half) give a single push.
  function joyButton(btn, dir) {
    var side = dir < 0 ? 'left' : 'right';
    var repeat = null, down = false, skipClick = false;
    function stop() {
      if (!down) return;
      down = false;
      clearTimeout(repeat); clearInterval(repeat);
      releaseStick();
    }
    btn.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      e.preventDefault();
      down = true;
      skipClick = true;
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      holdStick(side);
      step(dir, true);
      repeat = setTimeout(function () {
        repeat = setInterval(function () { step(dir, true); }, 260);
      }, 450);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) {
      btn.addEventListener(type, stop);
    });
    btn.addEventListener('click', function () {
      if (skipClick) { skipClick = false; return; }
      step(dir);
    });
    btn.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      hoverSide = side;
      joy.classList.add('hover-' + side);
      stopAttract();
      if (!held) setStick(side + '-half');
    });
    btn.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (hoverSide === side) hoverSide = null;
      joy.classList.remove('hover-' + side);
      if (!held) setStick(rest());
    });
  }
  joyButton(controls.querySelector('.joy-prev'), -1);
  joyButton(controls.querySelector('.joy-next'), 1);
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

  var keyHeld = null;
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var t = e.target;
    var tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      var dir = e.key === 'ArrowLeft' ? -1 : 1;
      if (!e.repeat) {
        keyHeld = e.key;
        holdStick(dir < 0 ? 'left' : 'right'); // the stick stays over while the key is down
        step(dir, true);
      } else if (Date.now() - lastMove >= 220) { // holding a key: steady, not a blur
        step(dir, true);
      }
    } else if (e.key === 'Enter' && (t === document.body || t === document.documentElement)) {
      e.preventDefault();
      cards[cur].click();
    }
  });
  document.addEventListener('keyup', function (e) {
    if (e.key === keyHeld) { keyHeld = null; releaseStick(); }
  });
  window.addEventListener('blur', function () {
    if (keyHeld) { keyHeld = null; releaseStick(); }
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
    clearSeq();
    setStick(a > 70 ? side : a > 20 ? side + '-half' : 'home');
  }
  list.addEventListener('touchstart', function (e) {
    stopAttract();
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
      setStick(rest());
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
