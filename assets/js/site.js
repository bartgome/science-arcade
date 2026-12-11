/* Site-wide helpers: pressed buttons on iPhones, moving heading icons, and the warp stars. */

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

/* Warp stars on the world pages. A starfield sits behind the page and moves as you scroll: big
   near stars faster than small far ones, so it has depth. Scroll fast and they stretch into
   streaks, trailing behind whichever way you're going. At rest they're round dots of different
   sizes, and some of them twinkle. Like the site's other arcade touches, it plays with reduce
   motion on too. Without JavaScript the page keeps its still pixel stars (body::before). */
(function () {
  'use strict';
  var body = document.body;
  if (!body.classList.contains('page-topic') || !window.requestAnimationFrame) return;
  var cv = document.createElement('canvas'), ctx = cv.getContext && cv.getContext('2d');
  if (!ctx) return;
  cv.className = 'warp-stars';
  cv.setAttribute('aria-hidden', 'true');
  body.insertBefore(cv, body.firstChild);
  body.classList.add('warp-on');

  var COLS = ['#ffffff', '#ffffff', '#3de8ff', '#ffd23f', '#ff5fa8', '#b28cff'];
  var W = 0, H = 0, made = 0, stars = [], lastY = window.pageYOffset, v = 0, drawn = 0;

  function makeStars() {
    made = W * H;
    stars = [];
    var n = Math.max(40, Math.min(260, Math.round(made / 7500))); // about the same density on any screen
    for (var i = 0; i < n; i++) {
      var k = Math.pow(Math.random(), 1.8); // 0 to 1, mostly small: lots of little stars, a few big ones
      stars.push({
        x: Math.random(), y: Math.random(),       // where it is, as a fraction of the screen
        r: 1 + 3 * k,                             // radius in pixels
        sp: 0.25 + 0.85 * k + Math.random() * 0.1, // how far it moves per pixel scrolled
        a: 0.6 + 0.4 * k,                         // brightness
        c: COLS[Math.floor(Math.random() * COLS.length)],
        tw: Math.random() < 0.35 ? 0.3 + Math.random() * 0.4 : 0, // how deep it twinkles (0: it doesn't)
        per: 1800 + Math.random() * 2700, ph: Math.random() * 6.3  // twinkle speed (ms) and starting point
      });
    }
  }

  function size() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Small changes (a phone's address bar hiding) just stretch the stars; a big change makes new ones.
    if (!made || W * H > made * 1.5 || W * H < made / 1.5) makeStars();
    drawn = 0;
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], x = s.x * W, y = s.y * H, a = s.a;
      var len = Math.min(170, Math.abs(v) * s.sp * 3);
      if (s.tw) a *= 1 - s.tw * (0.5 + 0.5 * Math.sin(t / s.per * 6.283 + s.ph));
      ctx.globalAlpha = a;
      ctx.fillStyle = ctx.strokeStyle = s.c;
      if (len > 1) {
        ctx.lineWidth = s.r * 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, v > 0 ? y + len : y - len); ctx.stroke();
      } else {
        if (s.r > 2.6) { // the biggest stars get a soft glow
          var glow = ctx.createRadialGradient(x, y, s.r * 0.5, x, y, s.r * 3);
          glow.addColorStop(0, s.c); glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = a * 0.35; ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(x, y, s.r * 3, 0, 6.283); ctx.fill();
          ctx.globalAlpha = a; ctx.fillStyle = s.c;
        }
        ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.283); ctx.fill();
      }
    }
    drawn = t;
  }

  function frame(t) {
    var y = window.pageYOffset, d = y - lastY;
    lastY = y;
    if (d) for (var i = 0; i < stars.length; i++) { var s = stars[i]; s.y = ((s.y - d * s.sp / H) % 1 + 1) % 1; }
    // A jump of more than a screen (a link to a stage, a new tab) moves the stars without a streak.
    v = Math.abs(d) > H ? 0 : v * 0.6 + d * 0.4;
    if (Math.abs(v) < 0.05) v = 0;
    // Draw every frame while the stars move; at rest, just often enough for the twinkle.
    if (d || v || t - drawn > 50) draw(t);
    requestAnimationFrame(frame);
  }

  size();
  window.addEventListener('resize', size);
  requestAnimationFrame(frame);
})();
