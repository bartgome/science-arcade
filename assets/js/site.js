/* Site-wide helpers: moving heading icons, and the coin intro on the home page. */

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

/* The coin intro on the home page.
   Every visit opens on the arcade machine and the mouse pointer is a coin: move it into the slot
   to start. On a phone or tablet, drag the coin into the slot (or tap the coin or the slot); with
   a keyboard, press Enter. The page head adds .coin-lock to show the machine; the CSS draws it. */
(function () {
  'use strict';
  var root = document.documentElement;
  var intro = document.getElementById('coin-intro');
  if (!intro) return;
  window.saCoinReady = true;
  if (!root.classList.contains('coin-lock')) { intro.parentNode.removeChild(intro); return; }

  var cab = intro.querySelector('.cab');
  var coin = intro.querySelector('.coin-token');
  var spot = intro.querySelector('.coin-spot');
  var shut = [document.querySelector('.skip-link'), document.querySelector('.site-header'), document.getElementById('main')];
  var STATES = ['is-ready', 'is-carrying', 'is-mouse', 'is-touch', 'is-inserting', 'is-paid', 'is-skip', 'is-nudge'];
  var state = 'off'; // rest, carry, inserting, paid, off
  var x = 0, y = 0, size = 0, grab = null, dragEnded = 0, anim = null, doneTimer = null, nudgeTimer = null;

  // Spots on the machine, from its 64 x 104 pixel drawing: the coin door and the top of the slot.
  function grid() { var r = cab.getBoundingClientRect(); return { x: r.left, y: r.top, u: r.width / 64, v: r.height / 104 }; }
  function door() { var g = grid(); return { l: g.x + 22 * g.u, t: g.y + 76 * g.v, r: g.x + 42 * g.u, b: g.y + 96 * g.v }; }
  function slot() { var g = grid(); return { x: g.x + 32 * g.u, y: g.y + 81 * g.v }; }
  function onDoor(px, py) { var d = door(); return px > d.l && px < d.r && py > d.t && py < d.b; }
  function move(px, py) { return 'translate(' + (px - size / 2) + 'px,' + (py - size / 2) + 'px) scaleX(1)'; }

  function put(px, py) { x = px; y = py; coin.style.transform = move(px, py); }
  function setHands(kind) {
    intro.classList.toggle('is-carrying', !!kind);
    intro.classList.toggle('is-mouse', kind === 'mouse');
    intro.classList.toggle('is-touch', kind === 'touch');
  }

  // Back to its place under the machine (gliding there if asked).
  function rest(glide) {
    state = 'rest';
    setHands(null);
    var r = spot.getBoundingClientRect(), from = coin.style.transform;
    put(r.left + r.width / 2, r.top + r.height / 2);
    if (glide && coin.animate) coin.animate([{ transform: from }, { transform: coin.style.transform }], { duration: 300, easing: 'cubic-bezier(.3, 1.3, .5, 1)' });
  }

  // The coin is in someone's hand: follow it, and drop it in once it reaches the coin door.
  function carry(px, py, kind) {
    if (state !== 'rest' && state !== 'carry') return;
    state = 'carry';
    setHands(kind);
    put(px, py);
    if (onDoor(px, py)) insert();
  }

  // Into the slot: line up above it, turn edge-on, slide in (clipped at the slot's top).
  function insert() {
    if (state !== 'rest' && state !== 'carry') return;
    state = 'inserting';
    grab = null;
    setHands(null);
    intro.classList.add('is-inserting');
    var s = slot(), left = s.x - size / 2, top = s.y - size;
    var travel = Math.min(420, 140 + Math.sqrt(Math.pow(s.x - x, 2) + Math.pow(top + size / 2 - y, 2)) * 0.5);
    var total = travel + 120 + 260;
    var at = 'translate(' + left + 'px,' + top + 'px) ';
    if (!coin.animate) { paid(); return; }
    anim = coin.animate([
      { transform: move(x, y), clipPath: 'inset(0 0 0 0)', easing: 'cubic-bezier(.25, .8, .35, 1)' },
      { transform: at + 'scaleX(1)', clipPath: 'inset(0 0 0 0)', offset: travel / total, easing: 'steps(2)' },
      { transform: at + 'scaleX(.2)', clipPath: 'inset(0 0 0 0)', offset: (travel + 120) / total, easing: 'ease-in' },
      { transform: 'translate(' + left + 'px,' + (top + size) + 'px) scaleX(.2)', clipPath: 'inset(0 0 100% 0)' }
    ], { duration: total, fill: 'forwards' });
    anim.onfinish = paid;
    setTimeout(paid, total + 250); // in case the animation never reports back
  }

  // Credit! The screen flashes, then CREDIT 01, PLAYER 1, and the machine zooms away (CSS).
  function paid() {
    if (state !== 'inserting') return;
    state = 'paid';
    intro.classList.remove('is-inserting');
    intro.classList.add('is-paid');
    root.classList.add('coin-paid');
    doneTimer = setTimeout(finish, 2400);
  }
  function skip() {
    if (state !== 'paid') return;
    intro.classList.add('is-skip');
    root.classList.add('coin-skip');
    clearTimeout(doneTimer);
    doneTimer = setTimeout(finish, 260);
  }
  function finish() {
    if (state === 'off') return;
    state = 'off';
    clearTimeout(doneTimer);
    if (anim) { anim.cancel(); anim = null; }
    root.classList.remove('coin-lock', 'coin-paid', 'coin-skip');
    STATES.forEach(function (c) { intro.classList.remove(c); });
    shut.forEach(function (el) { if (el) el.removeAttribute('inert'); });
    window.removeEventListener('keydown', onKey, true);
    if (document.activeElement === coin) coin.blur();
  }

  // Clicking somewhere other than the slot makes the arrow point harder.
  function nudge() {
    intro.classList.remove('is-nudge');
    void intro.offsetWidth;
    intro.classList.add('is-nudge');
    clearTimeout(nudgeTimer);
    nudgeTimer = setTimeout(function () { intro.classList.remove('is-nudge'); }, 700);
  }

  // Keys go to the machine, not the page behind it: Enter, Space or Escape drops the coin in.
  function onKey(e) {
    if (state === 'off' || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Tab') { coin.focus(); return; }
    if (e.repeat) return;
    if (state === 'paid') skip();
    else if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') insert();
  }

  function lock() {
    if (anim) { anim.cancel(); anim = null; }
    STATES.forEach(function (c) { intro.classList.remove(c); });
    root.classList.add('coin-lock');
    shut.forEach(function (el) { if (el) el.setAttribute('inert', ''); });
    window.addEventListener('keydown', onKey, true);
    size = coin.offsetWidth;
    rest(false);
    intro.classList.add('is-ready');
    try { coin.focus({ preventScroll: true }); } catch (e) { coin.focus(); }
  }

  // A mouse: the coin follows the pointer (the pointer itself is hidden while it does).
  intro.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    // Browsers send a still "move" after page changes; only a real move picks the coin up.
    if (state === 'rest' && e.movementX === 0 && e.movementY === 0) return;
    carry(e.clientX, e.clientY, 'mouse');
  });
  document.addEventListener('mouseout', function (e) {
    if (!e.relatedTarget && state === 'carry' && intro.classList.contains('is-mouse')) rest(true);
  });

  // A finger (or pen): drag the coin; let go short of the slot and it slides back. A tap drops it in.
  coin.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' || state !== 'rest') return;
    e.preventDefault();
    grab = { id: e.pointerId, dx: x - e.clientX, dy: y - e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
    try { coin.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  coin.addEventListener('pointermove', function (e) {
    if (!grab || e.pointerId !== grab.id) return;
    if (!grab.moved && Math.abs(e.clientX - grab.sx) + Math.abs(e.clientY - grab.sy) < 8) return;
    grab.moved = true;
    carry(e.clientX + grab.dx, e.clientY + grab.dy, 'touch');
  });
  coin.addEventListener('pointerup', function (e) {
    if (!grab || e.pointerId !== grab.id) return;
    var g = grab;
    grab = null;
    if (!g.moved) insert();
    else { dragEnded = Date.now(); if (state === 'carry') rest(true); }
  });
  coin.addEventListener('pointercancel', function (e) {
    if (!grab || e.pointerId !== grab.id) return;
    grab = null;
    if (state === 'carry') rest(true);
  });
  // Pressing the coin button (keyboard, screen readers, taps) drops it in, but not straight after a drag.
  coin.addEventListener('click', function () {
    if (Date.now() - dragEnded > 400) insert();
  });
  intro.addEventListener('click', function (e) {
    if (state === 'paid') { skip(); return; }
    if (state === 'inserting' || coin.contains(e.target)) return;
    if (onDoor(e.clientX, e.clientY)) insert(); else nudge();
  });

  window.addEventListener('resize', function () {
    if (state === 'off') return;
    size = coin.offsetWidth;
    if (state === 'rest') rest(false);
  });
  // Coming back with the browser's Back button shows the machine again too.
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) lock();
  });

  lock();
})();
