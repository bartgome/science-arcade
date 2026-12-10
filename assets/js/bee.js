/* ============================================================
   Daily Science Bee
   - A new puzzle every day at the student's local midnight.
   - Progress is saved in this browser only (localStorage).
   - Puzzle data comes from assets/js/puzzles.js (see tools/).
   ============================================================ */
(function () {
  'use strict';

  var DATA = window.SCIENCE_BEE;
  if (!DATA || !DATA.puzzles || !DATA.puzzles.length) return;

  var $ = function (id) { return document.getElementById(id); };
  var rot13 = function (s) {
    return s.replace(/[a-z]/g, function (c) { return String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97); });
  };

  // Science words (word -> {d: definition, u: page url, t: topic label})
  var SCIENCE = {};
  Object.keys(DATA.science).forEach(function (k) { SCIENCE[rot13(k)] = DATA.science[k]; });
  var BONUS = DATA.bonus || 3;

  var RANKS = [
    ['Atom', 0], ['Molecule', 0.02], ['Cell', 0.05], ['Organism', 0.08], ['Ecosystem', 0.15],
    ['Planet', 0.25], ['Star', 0.40], ['Galaxy', 0.50], ['Universe', 0.70]
  ];
  var TOP_RANK = 'Multiverse';

  // ---------- storage (fails silently if blocked) ----------
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  };

  // ---------- dates ----------
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function localKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function dayNumber(d) {
    var s = DATA.start.split('-').map(Number);
    return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(s[0], s[1] - 1, s[2])) / 864e5);
  }

  function puzzleFor(d) {
    var n = dayNumber(d);
    var N = DATA.puzzles.length;
    var p = DATA.puzzles[((n % N) + N) % N];
    var answers = rot13(p[1]).split(' ');
    var letters = p[0];
    return {
      n: n,
      key: localKey(d),
      date: d,
      centre: letters.charAt(0),
      outer: letters.slice(1).split(''),
      letters: letters,
      answers: answers,
      answerSet: answers.reduce(function (o, w) { o[w] = true; return o; }, {}),
      featured: rot13(p[2])
    };
  }

  function isPangram(w) {
    var seen = {}, n = 0;
    for (var i = 0; i < w.length; i++) if (!seen[w[i]]) { seen[w[i]] = 1; n++; }
    return n === 7;
  }
  function isScience(w) { return Object.prototype.hasOwnProperty.call(SCIENCE, w); }
  function scoreOf(w) { return (w.length === 4 ? 1 : w.length) + (isPangram(w) ? 7 : 0) + (isScience(w) ? BONUS : 0); }

  // ---------- state ----------
  var P = null;       // today's puzzle
  var found = [];     // words found today
  var input = '';
  var maxScore = 0;
  var soundOn = store.get('sb-sound', false);

  // ---------- sound (8-bit beeps, off by default) ----------
  var ac = null;
  function beep(seq) {
    if (!soundOn) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var t = ac.currentTime;
      seq.forEach(function (s) {
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = 'square';
        o.frequency.value = s[0];
        g.gain.setValueAtTime(0.05, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + s[1]);
        o.connect(g); g.connect(ac.destination);
        o.start(t); o.stop(t + s[1]);
        t += s[1] * 0.9;
      });
    } catch (e) { /* no audio */ }
  }
  var SFX = {
    key: [[660, 0.035]],
    ok: [[523, 0.07], [659, 0.07], [784, 0.1]],
    sci: [[523, 0.06], [784, 0.06], [1047, 0.14]],
    pangram: [[523, 0.08], [659, 0.08], [784, 0.08], [1047, 0.08], [1319, 0.25]],
    err: [[160, 0.16]],
    shuffle: [[440, 0.03], [554, 0.03], [659, 0.03]],
    click: [[784, 0.03], [1175, 0.05]] // the toolbar buttons
  };

  // ---------- hive drawing ----------
  var SVGNS = 'http://www.w3.org/2000/svg';
  var PX = 5, R = 46, CX = 150, CY = 150, GAP = 6;
  var HEX_H = Math.sqrt(3) * R;

  function hexRows(r) {
    // Flat-topped hexagon made of chunky pixel rows.
    var h = Math.sqrt(3) * r, rows = Math.round(h / PX), out = [];
    for (var i = 0; i < rows; i++) {
      var y = -rows * PX / 2 + i * PX;
      var mid = y + PX / 2;
      var half = Math.round((r - Math.abs(mid) / Math.sqrt(3)) / PX) * PX;
      out.push([y, half]);
    }
    return out;
  }
  function rowsToPath(rows, dy) {
    return rows.map(function (r) { return 'M' + (-r[1]) + ',' + (r[0] + (dy || 0)) + 'h' + (2 * r[1]) + 'v' + PX + 'h' + (-2 * r[1]) + 'z'; }).join('');
  }
  function el(name, attrs) {
    var e = document.createElementNS(SVGNS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  var OUTER_POS = (function () {
    var dx = 1.5 * R + GAP * 0.866, dy = (HEX_H + GAP) / 2;
    return [[0, -2 * dy], [dx, -dy], [dx, dy], [0, 2 * dy], [-dx, dy], [-dx, -dy]];
  })();

  var edgeRows = hexRows(R), fillRows = hexRows(R - PX);
  var hexEls = [];

  function buildHive() {
    var hive = $('hive');
    hive.innerHTML = '';
    hexEls = [];
    var positions = [[0, 0]].concat(OUTER_POS);
    positions.forEach(function (pos, i) {
      var g = el('g', { 'class': 'hex' + (i === 0 ? ' centre' : ''), transform: 'translate(' + (CX + pos[0]) + ',' + (CY + pos[1]) + ')', role: 'button', tabindex: '0' });
      g.appendChild(el('path', { 'class': 'hex-shadow', d: rowsToPath(edgeRows, PX), 'shape-rendering': 'crispEdges' }));
      var body = el('g', { 'class': 'hex-body' });
      body.appendChild(el('path', { 'class': 'hex-edge', d: rowsToPath(edgeRows), 'shape-rendering': 'crispEdges' }));
      body.appendChild(el('path', { 'class': 'hex-fill', d: rowsToPath(fillRows), 'shape-rendering': 'crispEdges' }));
      body.appendChild(el('path', { 'class': 'hex-light', d: rowsToPath(fillRows.slice(0, 1)), 'shape-rendering': 'crispEdges' }));
      var t = el('text', { x: 0, y: 2 });
      body.appendChild(t);
      g.appendChild(body);
      hive.appendChild(g);

      var press = function () {
        g.classList.add('pressed');
        setTimeout(function () { g.classList.remove('pressed'); }, 90);
        addLetter(g.getAttribute('data-letter'));
      };
      g.addEventListener('pointerdown', function (e) { e.preventDefault(); press(); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); press(); }
      });
      hexEls.push(g);
    });
  }

  function paintLetters() {
    var letters = [P.centre].concat(P.outer);
    hexEls.forEach(function (g, i) {
      var L = letters[i];
      g.setAttribute('data-letter', L);
      g.setAttribute('aria-label', 'Letter ' + L.toUpperCase() + (i === 0 ? ' (centre letter, must be used)' : ''));
      g.querySelector('text').textContent = L.toUpperCase();
    });
  }

  function shuffle() {
    var a = P.outer.slice();
    for (var tries = 0; tries < 5; tries++) {
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
      if (a.join('') !== P.outer.join('')) break;
    }
    P.outer = a;
    var hive = $('hive');
    hive.classList.remove('shuffling'); void hive.getBoundingClientRect(); hive.classList.add('shuffling');
    paintLetters();
    beep(SFX.shuffle);
  }

  // ---------- input ----------
  function renderInput() {
    var box = $('bee-input');
    box.innerHTML = '';
    for (var i = 0; i < input.length; i++) {
      var s = document.createElement('span');
      var c = input[i];
      if (c === P.centre) s.className = 'c';
      else if (P.letters.indexOf(c) < 0) s.className = 'bad';
      s.textContent = c.toUpperCase();
      box.appendChild(s);
    }
    var cur = document.createElement('span');
    cur.className = 'cursor';
    cur.setAttribute('aria-hidden', 'true');
    box.appendChild(cur);
  }
  function addLetter(c) {
    if (!c) return;
    if (input.length >= 19) { message('Too long', 'err'); return; }
    input += c.toLowerCase();
    renderInput();
    beep(SFX.key);
  }
  function deleteLetter() { input = input.slice(0, -1); renderInput(); }

  var msgTimer = null;
  function message(text, kind, ms) {
    var box = $('bee-msg');
    box.innerHTML = '';
    var s = document.createElement('span');
    s.className = kind || '';
    s.textContent = text;
    box.appendChild(s);
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { box.innerHTML = ''; }, ms || 1800);
  }

  function reject(text) {
    var box = $('bee-input');
    box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
    message(text, 'err');
    beep(SFX.err);
    setTimeout(function () { input = ''; renderInput(); box.classList.remove('shake'); }, 450);
  }

  function submit() {
    var w = input.toLowerCase();
    if (!w) return;
    if (w.length < 4) return reject('Too short');
    for (var i = 0; i < w.length; i++) if (P.letters.indexOf(w[i]) < 0) return reject('Bad letters');
    if (w.indexOf(P.centre) < 0) return reject('Missing centre letter');
    if (found.indexOf(w) >= 0) return reject('Already found');
    if (!P.answerSet[w]) return reject('Not in word list');

    var before = rankIndex(score());
    found.push(w);
    store.set('sb-' + P.key, found);
    updateStreak();
    var pts = scoreOf(w);
    var pang = isPangram(w), sci = isScience(w);

    if (pang) { message('Pangram! +' + pts, 'pangram', 2600); beep(SFX.pangram); confetti(); }
    else if (sci) { message('Science word! +' + pts, 'sci', 2200); beep(SFX.sci); }
    else { message((pts >= 7 ? 'Awesome!' : pts >= 5 ? 'Nice!' : 'Good!') + ' +' + pts, 'good'); beep(SFX.ok); }

    if (sci) showScienceCard(w, true);
    input = '';
    renderInput();
    renderFound(w);
    renderRank();

    var after = rankIndex(score());
    if (found.length === P.answers.length) {
      setTimeout(function () { message('MULTIVERSE! You found every word!', 'pangram', 5000); confetti(); }, 1200);
    } else if (after > before && after > 0) {
      setTimeout(function () { message('Rank up: ' + RANKS[after][0] + '!', 'good', 2400); }, pang || sci ? 2300 : 1200);
    }
  }

  // ---------- score + rank ----------
  function score() { return found.reduce(function (s, w) { return s + scoreOf(w); }, 0); }
  function threshold(i) { return Math.round(RANKS[i][1] * maxScore); }
  function rankIndex(s) {
    var idx = 0;
    for (var i = 0; i < RANKS.length; i++) if (s >= threshold(i)) idx = i;
    return idx;
  }
  // Rank pictures live next to the one in the page: assets/img/icons/rank-<name>.svg
  function rankIcon(name) {
    var img = $('rank-icon'), base = img ? img.getAttribute('src').replace(/[^\/]*$/, '') : 'assets/img/icons/';
    return base + 'rank-' + name.toLowerCase().replace(/\s+/g, '-') + '.svg';
  }
  function renderRank() {
    var s = score();
    var idx = rankIndex(s);
    var complete = found.length === P.answers.length;
    var name = complete ? TOP_RANK : RANKS[idx][0];
    $('score').textContent = s;
    $('rank-name').textContent = name;
    var icon = $('rank-icon'), src = rankIcon(name);
    if (icon && icon.getAttribute('src') !== src) icon.setAttribute('src', src);
    // The boxes are evenly spaced, one per rank. The bar fills part of the way to the next
    // box according to the points scored since the last rank, so every point shows.
    var last = RANKS.length - 1, part = 1, next = '';
    if (idx < last) {
      var from = threshold(idx), to = threshold(idx + 1);
      part = to > from ? Math.min(1, (s - from) / (to - from)) : 1;
      next = ' ' + (to - s) + ' more to ' + RANKS[idx + 1][0] + '.';
    }
    var filled = idx < last ? (idx + part) / last : 1;
    $('rank-fill').style.width = 'calc((100% - 12px) * ' + filled.toFixed(4) + ')';
    var dots = $('rank-dots');
    if (!dots.children.length) for (var i = 0; i < RANKS.length; i++) dots.appendChild(document.createElement('i'));
    for (var j = 0; j < dots.children.length; j++) dots.children[j].className = j <= idx ? 'on' : '';
    $('rank-name').parentNode.setAttribute('aria-label', 'Rank: ' + (complete ? TOP_RANK : RANKS[idx][0]) + ', ' + s + ' points.' + next + ' Show rankings.');
  }

  // ---------- found list ----------
  function renderFound(newWord) {
    var list = $('found-list');
    list.innerHTML = '';
    var sorted = found.slice().sort();
    var sciCount = 0;
    sorted.forEach(function (w) {
      var li = document.createElement('li');
      var sci = isScience(w);
      if (sci) {
        sciCount++;
        li.className = 'sci';
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = w;
        b.title = 'Science word: show definition';
        b.addEventListener('click', function () { showScienceCard(w, false); });
        li.appendChild(b);
      } else {
        li.textContent = w;
      }
      if (isPangram(w)) li.className += ' pangram';
      if (w === newWord) li.className += ' new';
      list.appendChild(li);
    });
    var n = found.length;
    $('found-count').textContent = 'You have found ' + n + ' word' + (n === 1 ? '' : 's');
    $('found-sci').textContent = sciCount ? sciCount + ' science word' + (sciCount === 1 ? '' : 's') : '';
    $('found-empty').hidden = n > 0;
  }

  // ---------- science card ----------
  function showScienceCard(w, fresh) {
    var info = SCIENCE[w] || {};
    var card = $('sci-card');
    card.innerHTML = '';
    var close = document.createElement('button');
    close.type = 'button'; close.className = 'sci-close'; close.textContent = 'X'; close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', function () { card.hidden = true; });
    var h = document.createElement('h4');
    h.textContent = isPangram(w) ? '★ Pangram + science word ★' : 'Science word' + (fresh ? ' · +' + BONUS + ' bonus' : '');
    if (!isPangram(w)) h.className = 'is-sci';
    var word = document.createElement('p');
    word.className = 'sci-word'; word.textContent = w;
    card.appendChild(close); card.appendChild(h); card.appendChild(word);
    var p = document.createElement('p');
    p.textContent = info.d || 'Great science word! Look it up to learn more.';
    card.appendChild(p);
    if (info.u) {
      var a = document.createElement('a');
      a.href = info.u;
      a.textContent = 'Learn more: ' + info.t + ' ▶';
      card.appendChild(a);
    }
    card.hidden = false;
  }

  // ---------- streak ----------
  function updateStreak() {
    var st = store.get('sb-stats', { last: null, streak: 0, best: 0 });
    if (st.last === P.key) return;
    var y = localKey(addDays(P.date, -1));
    st.streak = st.last === y ? st.streak + 1 : 1;
    st.best = Math.max(st.best || 0, st.streak);
    st.last = P.key;
    store.set('sb-stats', st);
    renderMeta();
  }
  function renderMeta() {
    $('bee-date').textContent = P.date.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    var st = store.get('sb-stats', { last: null, streak: 0 });
    var y = localKey(addDays(P.date, -1));
    var streak = (st.last === P.key || st.last === y) ? st.streak : 0;
    $('bee-streak').textContent = streak > 1 ? ' · Streak: ' + streak + ' days' : '';
  }

  // ---------- dialogs ----------
  function openDialog(id) {
    var d = $(id);
    if (!d) return;
    if (id === 'dlg-hints') buildHints();
    if (id === 'dlg-yesterday') buildYesterday();
    if (id === 'dlg-ranks') buildRanks();
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  }

  function buildHints() {
    var left = P.answers.filter(function (w) { return found.indexOf(w) < 0; });
    var body = $('hints-body');
    body.innerHTML = '';
    var pts = left.reduce(function (s, w) { return s + scoreOf(w); }, 0);
    var sciLeft = left.filter(isScience).length;
    var pangLeft = left.filter(isPangram).length;
    var stats = document.createElement('p');
    stats.className = 'hint-stats';
    stats.innerHTML = 'Words left: <b class="num">' + left.length + '</b> · Points left: <b class="num">' + pts + '</b><br>' +
      'Science words left: <b class="num g">' + sciLeft + '</b> · Pangrams left: <b class="num y">' + pangLeft + '</b>';
    body.appendChild(stats);
    if (!left.length) { var done = document.createElement('p'); done.textContent = 'You found every word. Amazing!'; body.appendChild(done); return; }

    var lens = {}, starts = {}, two = {}, maxLen = 4;
    P.answers.forEach(function (w) { maxLen = Math.max(maxLen, w.length); });
    left.forEach(function (w) {
      var f = w[0];
      starts[f] = starts[f] || {};
      starts[f][w.length] = (starts[f][w.length] || 0) + 1;
      lens[w.length] = (lens[w.length] || 0) + 1;
      two[w.slice(0, 2)] = (two[w.slice(0, 2)] || 0) + 1;
    });
    var cols = [];
    for (var L = 4; L <= maxLen; L++) if (lens[L]) cols.push(L);

    var h4 = document.createElement('h4'); h4.textContent = 'Words left by first letter and length'; body.appendChild(h4);
    var wrap = document.createElement('div'); wrap.style.overflowX = 'auto';
    var t = document.createElement('table'); t.className = 'hint-grid';
    var head = '<tr><th></th>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '<th>Σ</th></tr>';
    var rows = Object.keys(starts).sort().map(function (f) {
      var sum = 0;
      var cells = cols.map(function (c) { var n = starts[f][c] || 0; sum += n; return '<td' + (n ? '' : ' class="zero"') + '>' + (n || '-') + '</td>'; }).join('');
      return '<tr><th>' + f + '</th>' + cells + '<td>' + sum + '</td></tr>';
    }).join('');
    var foot = '<tr><th>Σ</th>' + cols.map(function (c) { return '<td>' + lens[c] + '</td>'; }).join('') + '<td>' + left.length + '</td></tr>';
    t.innerHTML = head + rows + foot;
    wrap.appendChild(t); body.appendChild(wrap);

    var h4b = document.createElement('h4'); h4b.textContent = 'Two-letter starts (words left)'; body.appendChild(h4b);
    var tw = document.createElement('div'); tw.className = 'hint-two';
    Object.keys(two).sort().forEach(function (k) {
      var s = document.createElement('span'); s.textContent = k + '-' + two[k]; tw.appendChild(s);
    });
    body.appendChild(tw);
  }

  function buildYesterday() {
    var Y = puzzleFor(addDays(P.date, -1));
    var got = store.get('sb-' + Y.key, []);
    var body = $('yesterday-body');
    body.innerHTML = '';
    var letters = document.createElement('p');
    letters.className = 'y-letters';
    letters.innerHTML = '<span class="c">' + Y.centre + '</span>' + Y.outer.join('');
    body.appendChild(letters);

    var info = SCIENCE[Y.featured] || {};
    var feat = document.createElement('div');
    feat.className = 'sci-card';
    feat.innerHTML = '<h4>★ Yesterday\'s science word</h4><p class="sci-word"></p><p class="def"></p>';
    feat.querySelector('.sci-word').textContent = Y.featured;
    feat.querySelector('.def').textContent = info.d || '';
    if (info.u) { var a = document.createElement('a'); a.href = info.u; a.textContent = 'Learn more: ' + info.t + ' ▶'; feat.appendChild(a); }
    body.appendChild(feat);

    var gotCount = Y.answers.filter(function (w) { return got.indexOf(w) >= 0; }).length;
    var p = document.createElement('p');
    p.textContent = got.length ? 'You found ' + gotCount + ' of ' + Y.answers.length + ' words.' : 'There were ' + Y.answers.length + ' words.';
    body.appendChild(p);
    var ul = document.createElement('ul');
    ul.className = 'y-list';
    Y.answers.forEach(function (w) {
      var li = document.createElement('li');
      li.textContent = w;
      var cls = [];
      if (got.indexOf(w) >= 0) cls.push('got');
      if (isPangram(w)) cls.push('pangram'); else if (isScience(w)) cls.push('sci');
      li.className = cls.join(' ');
      ul.appendChild(li);
    });
    body.appendChild(ul);
  }

  function buildRanks() {
    var s = score(), idx = rankIndex(s), complete = found.length === P.answers.length;
    var rows = RANKS.map(function (r, i) {
      return '<tr' + (!complete && i === idx ? ' class="current"' : '') + '><td><img src="' + rankIcon(r[0]) + '" alt="">' + r[0] + '</td><td>' + threshold(i) + '</td></tr>';
    });
    rows.push('<tr' + (complete ? ' class="current"' : '') + '><td><img src="' + rankIcon(TOP_RANK) + '" alt="">' + TOP_RANK + ' (find every word!)</td><td>' + maxScore + '</td></tr>');
    $('ranks-table').innerHTML = rows.reverse().join('');
  }

  // ---------- confetti ----------
  // It plays with "reduce motion" on too (.motion-ok), like the rest of the Science Bee.
  function confetti() {
    var colours = ['#ffd23f', '#ff5fa8', '#3de8ff', '#5cff7a', '#b28cff', '#ff9a3c'];
    var box = document.createElement('div');
    box.className = 'confetti motion-ok';
    for (var i = 0; i < 70; i++) {
      var c = document.createElement('i');
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = colours[i % colours.length];
      c.style.animationDuration = (1.4 + Math.random() * 1.8) + 's';
      c.style.animationDelay = (Math.random() * 0.4) + 's';
      var size = Math.random() < 0.5 ? 8 : 12;
      c.style.width = c.style.height = size + 'px';
      box.appendChild(c);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 4000);
  }

  // ---------- load a day's puzzle ----------
  function load(d) {
    P = puzzleFor(d);
    maxScore = P.answers.reduce(function (s, w) { return s + scoreOf(w); }, 0);
    found = store.get('sb-' + P.key, []).filter(function (w) { return P.answerSet[w]; });
    input = '';
    paintLetters();
    renderInput();
    renderFound();
    renderRank();
    renderMeta();
    $('sci-card').hidden = true;
    document.querySelectorAll('.bonus-pts').forEach(function (e) { e.textContent = BONUS; });
  }

  // Check for midnight: if the date has changed, load the new puzzle.
  function checkNewDay() {
    var now = new Date();
    if (P && localKey(now) !== P.key) {
      document.querySelectorAll('dialog[open]').forEach(function (dl) { dl.close(); });
      load(now);
      message('New day, new puzzle!', 'pangram', 3500);
    }
  }

  // ---------- countdown to the next puzzle ----------
  var lastCountdown = '';
  function tickCountdown() {
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1); // local midnight
    var s = Math.max(0, Math.floor((next - now) / 1000));
    var text = pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60);
    if (text !== lastCountdown) {
      lastCountdown = text;
      $('bee-countdown').innerHTML = text.split('').map(function (c) {
        return c === ':' ? '<i class="sep">:</i>' : '<i>' + c + '</i>';
      }).join('');
    }
    checkNewDay();
    // Run again just after the next whole second.
    setTimeout(tickCountdown, 1000 - (Date.now() % 1000) + 20);
  }

  // ---------- wire up ----------
  function init() {
    buildHive();
    load(new Date());

    var blurAfter = function (btn, fn) {
      btn.addEventListener('click', function () { fn(); });
      btn.addEventListener('pointerup', function () { setTimeout(function () { btn.blur(); }, 0); });
    };
    blurAfter($('btn-delete'), deleteLetter);
    blurAfter($('btn-shuffle'), shuffle);
    blurAfter($('btn-enter'), submit);

    var snd = $('bee-sound');
    var paintSound = function () { snd.setAttribute('aria-pressed', soundOn ? 'true' : 'false'); };
    paintSound();
    snd.addEventListener('click', function () { soundOn = !soundOn; store.set('sb-sound', soundOn); paintSound(); beep(SFX.ok); });

    document.querySelectorAll('[data-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.classList.contains('tool-btn')) beep(SFX.click);
        openDialog(b.getAttribute('data-open'));
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('dialog[open]')) return;
      var t = e.target;
      var tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
      var onControl = tag === 'BUTTON' || tag === 'A';
      if (/^[a-zA-Z]$/.test(e.key)) { addLetter(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { deleteLetter(); e.preventDefault(); }
      else if (e.key === 'Enter' && !onControl) { submit(); e.preventDefault(); }
      else if (e.key === ' ' && !onControl) { shuffle(); e.preventDefault(); }
    });

    tickCountdown();
    document.addEventListener('visibilitychange', function () { if (!document.hidden) checkNewDay(); });
    window.addEventListener('focus', checkNewDay);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
