/* ============================================================
   Science Arcade: stages (mini games) in an area of a world's page.
   Markup: _includes/stages.html. Words: a file in _data, such as
   _data/year7/nature_of_science.yml. Each stage's "game" picks its
   builder in GAMES below; the sorting game, multiple choice and
   "tick every one" pieces are shared, so new areas can reuse them.
   A page with more than one area shows tabs to switch between them
   (_includes/area-tabs.html); see the end of this file.

   Stars: every stage starts on 3 stars and its mistakes bring that
   down (none: 3, one or two: 2, more: 1). The best result for each
   stage is saved on this device only (localStorage), with the
   student's writing and ticks. Nothing is sent anywhere.

   It all plays with "reduce motion" on too: the area is
   .motion-ok, like the site's other arcade touches.

   Help for every stage, built into the shared pieces: "Read aloud"
   (speaker buttons and spoken feedback, in the browser's own voice),
   number keys 1-9 for options and bins, a Continue button on the
   map, and a clear card to unlock once every stage has stars.
   ============================================================ */
(function () {
  'use strict';

  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: no saving */ } }
  };

  // ---------- sound: 8-bit beeps, off by default; one switch shared with the Science Bee ----------
  var soundOn = store.get('sb-sound', false), ac = null;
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
    tap: [[660, 0.035]],
    ok: [[523, 0.07], [659, 0.07], [784, 0.1]],
    err: [[220, 0.12], [165, 0.18]],
    reveal: [[392, 0.06], [523, 0.06], [659, 0.08]],
    hit: [[200, 0.05], [130, 0.12]],
    ko: [[784, 0.08], [523, 0.08], [392, 0.08], [262, 0.28]],
    clear: [[523, 0.08], [659, 0.08], [784, 0.08], [1047, 0.24]],
    alarm: [[880, 0.11], [660, 0.11], [880, 0.11], [660, 0.16]],
    click: [[784, 0.03], [1175, 0.05]] // the buttons under the stage map
  };

  // ---------- read aloud: the browser's own voice (nothing is sent anywhere); off by default ----------
  // While it's on, speaker buttons show by intros, questions and cards, and feedback is read out
  // as it appears. Remembered on this device, like Sound.
  var canSpeak = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
  var reading = canSpeak && store.get('sa-read', false) === true;
  // A page can have several areas, each with its own Sound and Read aloud switches: flipping one
  // repaints them all, since the settings are shared.
  var repaints = [];
  function repaintAll() { repaints.forEach(function (fn) { fn(); }); }
  var voice = null, talker = null;
  var firstRoot = document.querySelector('.stages[data-icons]');
  var ICON_BASE = firstRoot ? firstRoot.getAttribute('data-icons') : '';
  function pickVoice() {
    var all = canSpeak ? window.speechSynthesis.getVoices() : [];
    function by(re) { return all.filter(function (v) { return re.test(String(v.lang).replace('_', '-')); })[0]; }
    voice = by(/^en-AU/i) || by(/^en-GB/i) || by(/^en/i) || null;
  }
  if (canSpeak) {
    pickVoice();
    if (window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener('voiceschanged', pickVoice);
  }
  // Ticks and crosses become words; arrows aren't read.
  function spoken(s) {
    return String(s).replace(/✓/g, 'Yes!').replace(/✗/g, 'Oops.').replace(/[▶▼▲◀]/g, ' ')
      .replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  }
  function hush() {
    if (canSpeak) window.speechSynthesis.cancel();
    if (talker) { talker.classList.remove('is-talking'); talker = null; }
  }
  // Said in short pieces: some browsers stop a long one part-way through.
  // queue: wait for what's being said now, instead of cutting it off.
  function speak(text, from, queue) {
    if (!canSpeak) return;
    if (!queue) hush();
    var bits = spoken(text).match(/[^.!?]+(?:[.!?]+["”’)]*|$)\s*/g) || [], chunks = [], cur = '';
    bits.forEach(function (b) { if (cur && (cur + b).length > 180) { chunks.push(cur); cur = ''; } cur += b; });
    if (cur.trim()) chunks.push(cur);
    if (!chunks.length) return;
    if (from) { talker = from; from.classList.add('is-talking'); }
    chunks.forEach(function (t, i) {
      var u = new window.SpeechSynthesisUtterance(t.trim());
      if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-AU';
      u.rate = 0.95;
      if (from && i === chunks.length - 1) {
        u.onend = u.onerror = function () { if (talker === from) { from.classList.remove('is-talking'); talker = null; } };
      }
      window.speechSynthesis.speak(u);
    });
  }
  // Read out something that just appeared, if Read aloud is on.
  function voiceOver(text, queue) { if (reading) speak(text, null, queue); }
  // A speaker button (shown only while Read aloud is on). Press it again to stop.
  function speaker(getText) {
    var b = el('button', 'spk');
    b.type = 'button';
    b.setAttribute('aria-label', 'Read aloud');
    b.title = 'Read aloud';
    b.appendChild(icon(ICON_BASE, 'speaker', 'spk-icon'));
    b.addEventListener('click', function () {
      if (talker === b) { hush(); return; }
      speak(getText(), b);
    });
    return b;
  }
  // The words in a box, a paragraph (or list item) at a time
  function textOf(node) {
    var parts = node.querySelectorAll('p, li');
    return parts.length ? Array.prototype.map.call(parts, function (n) { return n.textContent.trim(); }).join(' ') : node.textContent.trim();
  }
  // A paragraph with a speaker button before it
  function lead(box, s, cls) {
    var row = box.appendChild(el('div', 'lead'));
    var p = para(cls || null, s);
    row.appendChild(speaker(function () { return p.textContent; }));
    row.appendChild(p);
    return p;
  }
  // A group's options, numbered as their keys are ("1: ... 2: ..."); crossed-out ones are skipped.
  function optionsText(group) {
    return Array.prototype.map.call(group.querySelectorAll('.opt, .bin-btn'), function (b, i) {
      if (b.classList.contains('is-wrong')) return '';
      var t = b.querySelector('.opt-text, .bin-label');
      return (i + 1) + ': ' + (t || b).textContent.trim().replace(/([^.!?])$/, '$1.');
    }).join(' ');
  }

  // ---------- number keys: 1-9 answer the question (or pick the bin) you're looking at ----------
  // The keycaps only show where there's a mouse (see the CSS); the keys work anywhere.
  function keycap(n) {
    var k = el('span', 'key', String(n));
    k.setAttribute('aria-hidden', 'true');
    return k;
  }
  document.addEventListener('keydown', function (e) {
    var n = /^[1-9]$/.test(e.key) ? +e.key : 0, t = e.target;
    if (!n || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var groups = Array.prototype.filter.call(document.querySelectorAll('.stages .choice-opts, .stages .sort-bins'), function (g) {
      if (!g.querySelector('.opt:not(:disabled), .bin-btn:not(:disabled)')) return false;
      var r = g.getBoundingClientRect();
      return r.height > 0 && r.bottom > 0 && r.top < vh;
    });
    if (!groups.length) return;
    // The stage you're working in (it has keyboard focus), or else the group nearest the middle.
    var f = document.activeElement, stage = f && f.closest ? f.closest('.stage') : null;
    var g = stage ? groups.filter(function (x) { return stage.contains(x); }).pop() : null;
    if (!g) {
      g = groups.map(function (x) { var r = x.getBoundingClientRect(); return { g: x, d: Math.abs((r.top + r.bottom) / 2 - vh / 2) }; })
        .sort(function (a, b) { return a.d - b.d; })[0].g;
    }
    var b = g.querySelectorAll('.opt, .bin-btn')[n - 1];
    if (!b || b.disabled) return;
    e.preventDefault();
    b.focus({ preventScroll: true });
    b.click();
  });

  // ---------- little helpers ----------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = smart(text);
    return n;
  }
  // Curly quotes and apostrophes, to match the text Jekyll prints.
  function smart(s) {
    return String(s)
      .replace(/(^|[\s(\[—–-])'/g, '$1‘').replace(/'/g, '’')
      .replace(/(^|[\s(\[—–-])"/g, '$1“').replace(/"/g, '”');
  }
  // Text with **bold** in it, added safely (no HTML from the data file is run).
  function rich(node, s) {
    smart(s).split('**').forEach(function (part, i) {
      if (part) node.appendChild(i % 2 ? el('strong', null, part) : document.createTextNode(part));
    });
    return node;
  }
  function para(cls, s) { return rich(el('p', cls), s); }
  function button(label, cls) {
    var b = el('button', 'btn ' + (cls || ''), label);
    b.type = 'button';
    return b;
  }
  function actions(box) { return box.appendChild(el('div', 'step-actions')); }
  // If the control you just used went away (or was switched off), put keyboard focus here.
  function rescue(node) {
    setTimeout(function () {
      var f = document.activeElement;
      if (!f || f === document.body || f.disabled || !document.contains(f)) node.focus({ preventScroll: true });
    }, 0);
  }
  // The big yellow "go on" button at the end of a step.
  function cta(box, label, fn) {
    var a = actions(box), b = a.appendChild(button(label, 'btn-yellow'));
    b.addEventListener('click', function () { b.disabled = true; fn(a); });
    rescue(b);
    return b;
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function say(node, text, kind) {
    node.className = 'say' + (kind ? ' is-' + kind : '');
    node.textContent = '';
    rich(node, text);
    voiceOver(text, !kind); // right/wrong cuts in; a plain message waits its turn
  }
  function sayBox(box) {
    var p = box.appendChild(el('p', 'say'));
    p.setAttribute('aria-live', 'polite');
    return p;
  }
  // Restart a one-off CSS animation (shake, hit) on an element.
  function replay(node, cls) {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }
  function icon(base, name, cls) {
    var im = el('img', cls || 'px-icon');
    im.src = base + name + '.svg';
    im.alt = '';
    return im;
  }

  var lastConfetti = 0;
  function confetti() {
    if (Date.now() - lastConfetti < 3000) return;
    lastConfetti = Date.now();
    var colours = ['#ffd23f', '#ff5fa8', '#3de8ff', '#5cff7a', '#b28cff', '#ff9a3c'];
    var box = el('div', 'confetti motion-ok');
    for (var i = 0; i < 70; i++) {
      var c = document.createElement('i');
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = colours[i % colours.length];
      c.style.animationDuration = (1.4 + Math.random() * 1.8) + 's';
      c.style.animationDelay = (Math.random() * 0.4) + 's';
      c.style.width = c.style.height = (Math.random() < 0.5 ? 8 : 12) + 'px';
      box.appendChild(c);
    }
    document.body.appendChild(box);
    setTimeout(function () { box.remove(); }, 4000);
  }

  // ============================================================
  //  Shared pieces
  // ============================================================

  // Sorting game: one card at a time, and a button for each bin. A right answer drops the
  // card in that bin's pile; a wrong one shakes the card and costs a mistake (try again).
  //   o.bins   [{ id, label, sub, icon, world }]   o.cards [{ text, bin, fb, tag }]
  //   o.miss() o.done()   optional: o.belt, o.log(card, bin) -> <li>, o.pile(card) -> text,
  //   o.render(node, card), o.right(card, bin) -> message, o.noun ('Card'), o.keep (no shuffle),
  //   o.nopile (no pile of cards under the bins), o.placed(card, binButton) when a card lands
  function sorter(box, o, base) {
    var cards = o.keep ? o.cards.slice() : shuffle(o.cards);
    var wrap = box.appendChild(el('div', 'sorter' + (o.belt ? ' is-belt' : '') + (o.cls ? ' ' + o.cls : '')));
    var top = wrap.appendChild(el('div', 'sort-top'));
    var count = top.appendChild(el('p', 'sort-count'));
    var slotRow = top.appendChild(el('div', 'sort-slot-row'));
    var slot = slotRow.appendChild(el('div', 'sort-slot'));
    var bins = wrap.appendChild(el('div', 'sort-bins'));
    slotRow.appendChild(speaker(function () {
      var words = card ? Array.prototype.map.call(card.children, function (n) { return n.textContent.trim(); }) : [];
      return words.join('. ') + '. ' + optionsText(bins);
    }));
    bins.style.setProperty('--n', o.bins.length);
    var said = sayBox(wrap);
    var log = o.log ? wrap.appendChild(el('ol', 'sort-log')) : null;
    var byId = {};
    o.bins.forEach(function (b, k) {
      var col = bins.appendChild(el('div', 'bin' + (b.world ? ' world-' + b.world : '')));
      var bt = col.appendChild(el('button', 'bin-btn'));
      bt.type = 'button';
      bt.appendChild(keycap(k + 1));
      if (b.icon) bt.appendChild(icon(base, b.icon, 'bin-icon'));
      if (b.world) bt.appendChild(el('span', 'world-icon icon-' + b.world));
      bt.appendChild(el('span', 'bin-label', b.label));
      if (b.sub) bt.appendChild(el('span', 'bin-sub', b.sub));
      var pile = o.log || o.nopile ? null : col.appendChild(el('ul', 'bin-pile'));
      if (pile) pile.setAttribute('aria-label', b.label);
      byId[b.id] = { b: b, btn: bt, pile: pile };
      bt.addEventListener('click', function () { choose(b.id); });
    });
    var i = 0, card = null, busy = false;
    function show() {
      count.textContent = (o.noun || 'Card') + ' ' + (i + 1) + ' of ' + cards.length;
      card = el('div', 'sort-card card-in');
      if (o.render) o.render(card, cards[i]);
      else {
        if (cards[i].tag) card.appendChild(el('span', 'card-tag', cards[i].tag));
        card.appendChild(el('span', 'card-text', cards[i].text));
      }
      slot.textContent = '';
      slot.appendChild(card);
    }
    function choose(id) {
      if (busy || i >= cards.length) return;
      var c = cards[i], bin = byId[id].b;
      if (id === c.bin) {
        busy = true;
        beep(SFX.ok);
        say(said, o.right ? o.right(c, bin) : '✓ ' + bin.label + '.' + (c.fb ? ' ' + c.fb : ''), 'good');
        if (log) log.appendChild(o.log(c, bin, o.bins.indexOf(bin)));
        else {
          if (byId[id].pile) {
            var li = byId[id].pile.appendChild(el('li', 'chip chip-in', o.pile ? o.pile(c) : c.text));
            if (c.tag && !o.pile) li.insertBefore(el('b', null, c.tag + ': '), li.firstChild);
          }
          replay(byId[id].btn, 'bin-gulp');
        }
        if (o.placed) o.placed(c, byId[id].btn);
        card.classList.add('card-out');
        i++;
        setTimeout(function () { busy = false; if (i < cards.length) show(); else end(); }, 280);
      } else {
        o.miss();
        beep(SFX.err);
        replay(card, 'shake');
        say(said, '✗ Not ' + bin.label + '. ' + (c.fb || 'Look again, then try another bin.'), 'bad');
      }
    }
    function end() {
      slot.textContent = '';
      count.textContent = 'All sorted!';
      wrap.classList.add('is-done');
      Object.keys(byId).forEach(function (k) { byId[k].btn.disabled = true; });
      o.done();
    }
    show();
  }

  // Multiple choice. A wrong answer greys out (and costs a mistake); the right one ends it.
  //   o.q, o.options [{ text, ok, fb }], o.miss(), o.done(option)
  //   o.open: any answer is fine (a prediction), and o.reply is shown after it. o.keep: no shuffle.
  // A question, with a speaker that reads it and its numbered options
  function question(box, q, group) {
    var row = box.appendChild(el('div', 'lead q-row'));
    var p = para('choice-q', q);
    row.appendChild(speaker(function () { return p.textContent + ' ' + optionsText(group()); }));
    row.appendChild(p);
  }
  function choice(box, o) {
    var wrap = box.appendChild(el('div', 'choice'));
    var opts;
    if (o.q) question(wrap, o.q, function () { return opts; });
    opts = wrap.appendChild(el('div', 'choice-opts'));
    var said = sayBox(wrap);
    var all = [];
    (o.keep || o.open ? o.options.slice() : shuffle(o.options)).forEach(function (op, k) {
      var b = opts.appendChild(el('button', 'opt'));
      b.appendChild(keycap(k + 1));
      rich(b.appendChild(el('span', 'opt-text')), op.text);
      b.type = 'button';
      all.push(b);
      b.addEventListener('click', function () {
        if (o.open) {
          all.forEach(function (x) { x.disabled = true; });
          b.classList.add('is-picked');
          beep(SFX.tap);
          say(said, o.reply || 'Locked in!', 'good');
          o.done(op);
        } else if (op.ok) {
          all.forEach(function (x) { x.disabled = true; });
          b.classList.add('is-right');
          beep(SFX.ok);
          say(said, '✓ ' + (op.fb || 'Correct!'), 'good');
          o.done(op);
        } else {
          b.classList.add('is-wrong');
          b.disabled = true;
          o.miss();
          beep(SFX.err);
          replay(b, 'shake');
          say(said, '✗ ' + (op.fb || 'Not quite. Try again.'), 'bad');
        }
      });
    });
    if (o.rescue) rescue(all[0]);
  }

  // "Tick every one": toggle any number of options, then check them all at once.
  // Each missed right answer and each wrong tick is a mistake.
  //   optional: o.keep (no shuffle), op.icon (a picture on the option), o.cls,
  //   o.prefix [ticked and right, missed, ticked but wrong], o.result(found, need, wrong) -> message
  function ticks(box, o) {
    var wrap = box.appendChild(el('div', 'choice ticks' + (o.cls ? ' ' + o.cls : '')));
    var pre = o.prefix || ['Spotted! ', 'Missed: ', 'Not a problem: '];
    var opts;
    if (o.q) question(wrap, o.q, function () { return opts; });
    opts = wrap.appendChild(el('div', 'choice-opts'));
    var items = (o.keep ? o.options.slice() : shuffle(o.options)).map(function (op, k) {
      var b = opts.appendChild(el('button', 'opt opt-tick'));
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.appendChild(keycap(k + 1));
      b.appendChild(el('span', 'tick-box'));
      if (op.icon) b.appendChild(icon(ICON_BASE, op.icon, 'opt-icon'));
      rich(b.appendChild(el('span', 'opt-text')), op.text);
      b.addEventListener('click', function () {
        b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
        beep(SFX.tap);
        send.disabled = !opts.querySelector('[aria-pressed="true"]');
      });
      return { op: op, b: b };
    });
    var send = actions(wrap).appendChild(button(o.send || 'Check', 'btn-yellow'));
    send.disabled = true;
    var said = sayBox(wrap);
    send.addEventListener('click', function () {
      var found = 0, need = 0, wrong = 0;
      items.forEach(function (it) {
        var on = it.b.getAttribute('aria-pressed') === 'true';
        it.b.disabled = true;
        if (it.op.ok) need++;
        if (on && it.op.ok) { found++; it.b.classList.add('is-right'); }
        else if (!on && it.op.ok) { o.miss(); it.b.classList.add('is-missed'); }
        else if (on) { wrong++; o.miss(); it.b.classList.add('is-wrong'); }
        else it.b.classList.add('is-fine');
        if (it.op.fb && (on || it.op.ok)) rich(it.b.appendChild(el('span', 'opt-fb')), (it.op.ok ? (on ? pre[0] : pre[1]) : pre[2]) + it.op.fb);
      });
      send.disabled = true;
      beep(found === need && !wrong ? SFX.ok : SFX.err);
      say(said, o.result ? o.result(found, need, wrong) :
        'You spotted ' + found + ' of ' + need + ' problems' + (wrong ? ', and ticked ' + wrong + ' that ' + (wrong === 1 ? "wasn't one." : "weren't problems.") : '.'), found === need && !wrong ? 'good' : 'bad');
      o.done();
    });
  }

  // ============================================================
  //  The games (one per stage)
  // ============================================================
  var GAMES = {

    // ---- 1. Fossil Dig: brush a fossil out of the rock, one square at a time ----
    fossil: function (c) {
      var s = c.s, site = fossil(), part = 0;
      // Each square: brush the soil off, then sort what it shows (the first waits for a tap)
      function run(now) {
        var r = s.reveals[part], st = c.step(r.title);
        st.appendChild(site.node);
        if (now) { dig(st, r); return; }
        // (not cta(): that takes keyboard focus, and this one is on the page from the start)
        var row = actions(st), go = row.appendChild(button('Brush square 1 ▶', 'btn-yellow'));
        go.addEventListener('click', function () { go.disabled = true; dig(st, r, row); });
      }
      function dig(st, r, row) {
        beep(SFX.reveal);
        site.dig(part, function () {
          if (c.dead) return;
          if (row) row.remove();
          sort(st, r);
          var bin = st.querySelector('.bin-btn');
          if (bin) rescue(bin);
        });
      }
      function sort(st, r) {
        sorter(st, { bins: s.bins, cards: r.cards, miss: c.miss, noun: 'Statement', done: function () {
          if (r.predict) {
            var sp = c.step();
            choice(sp, { q: r.predict.q, options: r.predict.options, open: true, reply: r.predict.reply, done: function (op) {
              c.prediction = op.text;
              more(sp);
            } });
          } else if (r.final) {
            var sf = c.step();
            choice(sf, { q: r.final.q, options: r.final.options, miss: c.miss, done: function () {
              if (c.prediction) sf.appendChild(para('say-note', 'You predicted: “' + c.prediction + '” Did the new evidence support your prediction, or change your mind?'));
              c.finish();
            } });
          } else more(st);
        } }, c.icons);
      }
      function more(st) {
        if (part >= s.reveals.length - 1) { c.finish(); return; }
        cta(st, 'Brush square ' + (part + 2) + ' ▶', function () { part++; run(true); });
      }
      run(false);
    },

    // ---- 2. Data Sorter: a conveyor belt, then the instrument bonus ----
    data: function (c) {
      var s = c.s, u = s.upgrade;
      sorter(c.step(), { bins: s.bins, cards: s.cards, belt: true, miss: c.miss, noun: 'Observation', done: function () {
        var st = c.step(u.title);
        lead(st, u.intro);
        sorter(st, {
          bins: u.tools.map(function (t) { return { id: t.id, label: t.label, icon: t.id }; }),
          cards: u.items.map(function (it) { return { text: it.text, bin: it.tool, result: it.result }; }),
          cls: 'is-tools', noun: 'Observation', miss: c.miss, done: c.finish,
          pile: function (card) { return card.result; },
          right: function (card, bin) { return '✓ ' + bin.label + ' ▶ “' + card.result + '”'; }
        }, c.icons);
      } }, c.icons);
    },

    // ---- 3. Evidence Meter: test a hypothesis; PROVEN stays locked ----
    meter: function (c) {
      var s = c.s, level = 0, t = 0, hyp, m, log;
      choice(c.step(), { q: s.pick.q, options: s.pick.options, miss: c.miss, done: function (op) {
        var st = c.step('Testing the hypothesis');
        hyp = st.appendChild(el('div', 'hyp'));
        setHyp('Hypothesis', op.text);
        m = meter(st, s.levels, c.icons);
        log = st.appendChild(el('ol', 'test-log'));
        next(st);
      } });
      function setHyp(label, text) {
        hyp.textContent = '';
        hyp.appendChild(el('span', 'hyp-label', label));
        hyp.appendChild(el('span', 'hyp-text', text));
        replay(hyp, 'pop-in');
      }
      function test(tst) {
        var li = log.appendChild(el('li', 'test chip-in ' + (tst.change < 0 ? 'is-bad' : 'is-good'), tst.text));
        li.insertBefore(el('b', 'test-mark', tst.change < 0 ? '▼' : '▲'), li.firstChild);
        level = Math.max(0, Math.min(s.levels.length - 1, level + tst.change));
        m.set(level);
        beep(tst.change < 0 ? SFX.err : SFX.ok);
        voiceOver(tst.text);
      }
      function next(st) {
        var a = actions(st);
        if (t < s.tests.length) {
          a.remove();
          cta(st, 'Run test ' + (t + 1) + ' ▶', function (row) { row.remove(); test(s.tests[t]); t++; next(st); });
        } else {
          a.appendChild(para('say', 'The meter is high. Can you push it all the way to **PROVEN**?'));
          voiceOver('The meter is high. Can you push it all the way to PROVEN?', true);
          m.arm(function () {
            a.textContent = '';
            a.appendChild(para('say is-bad', s.locked));
            voiceOver(s.locked);
            cta(a, 'Run test ' + (t + 1) + ' ▶', function () { test(s.twist); twist(); });
          });
        }
      }
      function twist() {
        var st = c.step();
        choice(st, { q: s.twist.q, options: s.twist.options, miss: c.miss, done: function () {
          var st2 = c.step('Improve the idea, then test again');
          st2.appendChild(hyp);
          setHyp('Improved hypothesis', s.improved);
          st2.appendChild(m.node);
          st2.appendChild(log);
          cta(st2, 'Run test ' + (s.tests.length + 2) + ' ▶', function (row) {
            row.remove();
            test(s.retest);
            st2.appendChild(para('say', 'Strong support again, and **PROVEN** is still locked. It always will be.'));
            voiceOver('Strong support again, and PROVEN is still locked. It always will be.', true);
            theory();
          });
        } });
      }
      function theory() {
        var th = s.theory, st = c.step('Hypothesis or theory?');
        lead(st, th.intro);
        sorter(st, { bins: th.bins, cards: th.cards, miss: c.miss, done: c.finish }, c.icons);
      }
    },

    // ---- 4. Science Patch Notes: Pluto's updates, then write your own ----
    patch: function (c) {
      var s = c.s, st = c.step();
      sorter(st, {
        bins: s.bins, cards: s.notes, keep: true, noun: 'Update', miss: c.miss, cls: 'is-patch',
        render: function (card, n) {
          card.classList.add('patch-card');
          card.appendChild(el('span', 'patch-v', 'v' + n.v));
          card.appendChild(el('span', 'patch-title', n.title));
          card.appendChild(el('span', 'card-text', n.text));
        },
        log: function (n, bin, k) {
          var li = el('li', 'patch-row chip-in');
          li.appendChild(el('span', 'patch-v', 'v' + n.v));
          li.appendChild(el('span', 'patch-title', n.title));
          li.appendChild(el('span', 'patch-tag tag-' + k, bin.label));
          return li;
        },
        done: function () {
          choice(c.step(), { q: s.check.q, options: s.check.options, miss: c.miss, done: write });
        }
      }, c.icons);
      function write() {
        var w = s.write, sw = c.step(w.title), prev = c.saved.text[s.id] || [];
        lead(sw, w.intro);
        var form = sw.appendChild(el('div', 'write'));
        var boxes = w.fields.map(function (f, k) {
          var id = c.uid + '-w' + k;
          var lab = form.appendChild(el('label', 'field-label', f.label));
          lab.htmlFor = id;
          var ta = form.appendChild(el('textarea', 'field'));
          ta.id = id; ta.rows = 2; ta.placeholder = smart(f.hint || ''); ta.value = prev[k] || '';
          ta.addEventListener('input', check);
          return ta;
        });
        var list = form.appendChild(el('ul', 'self-check'));
        list.setAttribute('aria-label', 'Check your patch note');
        var tickBoxes = w.checks.map(function (txt, k) {
          var li = list.appendChild(el('li'));
          var lab = li.appendChild(el('label'));
          var cb = lab.appendChild(el('input'));
          cb.type = 'checkbox';
          cb.addEventListener('change', check);
          lab.appendChild(el('span', null, txt));
          return cb;
        });
        var a = actions(sw), go = a.appendChild(button('Publish patch note ▶', 'btn-yellow'));
        var said = sayBox(sw);
        function filled() { return boxes.every(function (b) { return b.value.trim().length > 2; }); }
        function check() {
          go.disabled = !(filled() && tickBoxes.every(function (cb) { return cb.checked; }));
          c.saved.text[s.id] = boxes.map(function (b) { return b.value; });
          c.save();
        }
        check();
        say(said, 'Fill in all three parts and tick the checklist to publish.');
        go.addEventListener('click', function () {
          var text = w.fields.map(function (f, k) {
            var v = boxes[k].value.trim();
            return f.label.replace(/[….]+$/, '') + ' ' + v + (/[.!?]$/.test(v) ? '' : '.');
          }).join(' ');
          boxes.concat(tickBoxes).forEach(function (b) { b.disabled = true; });
          go.disabled = true;
          var out = el('div', 'patch-out pop-in');
          out.appendChild(el('p', 'patch-out-head', w.head || 'Patch note'));
          out.appendChild(el('p', 'patch-out-text', text));
          sw.insertBefore(out, a);
          var copy = a.appendChild(button('Copy', 'btn-small'));
          var edit = a.appendChild(button('Edit', 'btn-small btn-ghost'));
          go.remove();
          rescue(copy);
          copy.addEventListener('click', function () {
            var done = function () { say(said, '✓ Copied. Paste it into your book or document.', 'good'); };
            if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { selectText(out); });
            else selectText(out);
          });
          edit.addEventListener('click', function () {
            boxes.concat(tickBoxes).forEach(function (b) { b.disabled = false; });
            tickBoxes.forEach(function (cb) { cb.checked = false; });
            out.remove(); copy.remove(); edit.remove();
            a.appendChild(go);
            check();
            boxes[0].focus();
          });
          say(said, '✓ Published!', 'good');
          if (!c.done) c.finish();
        });
        function selectText(node) {
          var r = document.createRange(); r.selectNodeContents(node.querySelector('.patch-out-text'));
          var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
          say(said, 'Selected. Press Ctrl+C (or Cmd+C) to copy it.', 'good');
        }
      }
    },

    // ---- 5. Model Lab: why we need models, then strengths and limitations ----
    models: function (c) {
      var s = c.s;
      sorter(c.step(), { bins: s.bins, cards: s.cards, miss: c.miss, cls: 'is-four', done: function () {
        var st = c.step('Strengths and limitations');
        lead(st, s.judge.intro);
        sorter(st, { bins: s.judge.bins, cards: s.judge.cards, miss: c.miss, noun: 'Statement', done: c.finish }, c.icons);
      } }, c.icons);
    },

    // ---- 6. Co-op Mode: review a claim, other labs repeat it, decide ----
    coop: function (c) {
      var s = c.s, k = 0;
      function claim() {
        var cl = s.claims[k], st = c.step('Incoming result ' + (k + 1) + ' of ' + s.claims.length);
        var post = st.appendChild(el('div', 'post pop-in'));
        var who = post.appendChild(el('p', 'post-who'));
        who.appendChild(el('span', 'post-badge', cl.who.replace(/^Dr\s*/, '').charAt(0)));
        who.appendChild(el('span', null, cl.who));
        post.appendChild(el('p', 'post-text', cl.post));
        who.appendChild(speaker(function () { return cl.who + ' posted: ' + post.querySelector('.post-text').textContent; }));
        if (cl.review) ticks(st, { q: cl.review.q, options: cl.review.options, send: 'Send review', miss: c.miss, done: function () { repeat(cl, c.step()); } });
        else repeat(cl, st);
      }
      function repeat(cl, st) {
        cta(st, 'Send to other labs ▶', function (a) {
          a.remove();
          beep(SFX.reveal);
          lead(st, cl.repeat);
          voiceOver(cl.repeat);
          var labs = st.appendChild(el('ol', 'labs'));
          cl.labs.forEach(function (r, j) {
            setTimeout(function () {
              var li = labs.appendChild(el('li', 'lab chip-in'));
              li.appendChild(el('span', 'lab-p', 'P' + (j + 2) + ' joined'));
              li.appendChild(el('span', 'lab-r', r));
              beep(SFX.tap);
              voiceOver(r, true);
              if (j === cl.labs.length - 1) setTimeout(function () { decide(cl); }, 500);
            }, 650 * (j + 1));
          });
        });
      }
      function decide(cl) {
        choice(c.step(), { q: cl.decide.q, options: cl.decide.options, miss: c.miss, done: function () {
          k++;
          if (k < s.claims.length) {
            cta(c.play.lastChild, 'Next result ▶', claim);
          } else loop();
        } });
      }
      function loop() {
        var st = c.step('How a result earns trust');
        var ol = st.appendChild(el('ol', 'trust-loop'));
        s.loop.forEach(function (w, j) {
          var li = ol.appendChild(el('li', 'chip-in', w));
          li.style.animationDelay = (j * 0.15) + 's';
        });
        c.finish();
      }
      claim();
    },

    // ---- 7. 65,000+ Years of Science: seasons wheel, then knowledge cards ----
    country: function (c) {
      var s = c.s, cal = s.calendar, st = c.step(cal.name + ': ' + cal.country);
      lead(st, cal.intro);
      var asked = false;
      wheel(st, cal, function () {
        if (asked) return;
        asked = true;
        quiz(0, c.step(cal.quiz.q));
      });
      function quiz(q, box) {
        var it = cal.quiz.items[q];
        choice(box, {
          q: it.text, keep: true, miss: c.miss, rescue: q > 0,
          options: cal.seasons.map(function (se) {
            return { text: se.name, ok: se.name === it.season, fb: se.name === it.season ? se.name + ' (' + se.months + '). You read the signs like a scientist.' : 'Not ' + se.name + '. Check its signs on the wheel.' };
          }),
          done: function () {
            if (q + 1 < cal.quiz.items.length) quiz(q + 1, box);
            else {
              box.appendChild(para('source', cal.source));
              card(0);
            }
          }
        });
      }
      function card(n) {
        var kc = s.cards[n], st2 = c.step(kc.title), k = 0;
        var box = st2.appendChild(el('div', 'know'));
        box.appendChild(kc.icon === 'sky' ? emuSky() : icon(c.icons, kc.icon, 'know-icon'));
        var steps = box.appendChild(el('ol', 'know-steps'));
        box.appendChild(speaker(function () {
          return Array.prototype.map.call(steps.children, function (li) { return li.firstChild.textContent + '. ' + li.lastChild.textContent; }).join(' ');
        }));
        var a = actions(st2), b = a.appendChild(button('Next ▶', 'btn-yellow'));
        function reveal() {
          var stp = kc.steps[k], li = steps.appendChild(el('li', 'chip-in'));
          li.appendChild(el('b', 'know-label', stp.label));
          li.appendChild(el('span', null, stp.text));
          voiceOver(stp.label + '. ' + stp.text, true);
          k++;
          if (k === kc.steps.length) {
            a.remove();
            if (kc.source) st2.appendChild(para('source', kc.source));
            choice(st2, { q: kc.q, options: kc.options, miss: c.miss, rescue: true, done: function () {
              if (n + 1 < s.cards.length) cta(st2, 'Next card ▶', function () { card(n + 1); });
              else c.finish();
            } });
          }
        }
        b.addEventListener('click', function () { beep(SFX.tap); reveal(); });
        reveal();
      }
    },

    // ---- 8. Branch Portals: questions into the four branches, then the worlds open ----
    branches: function (c) {
      var s = c.s;
      sorter(c.step(), {
        bins: s.bins.map(function (b) { return { id: b.id, label: b.label, sub: b.sub, world: b.id }; }),
        cards: s.cards, miss: c.miss, noun: 'Question', cls: 'is-four is-portals',
        done: function () {
          var st = c.step('Portals open!'), grid = st.appendChild(el('div', 'portals'));
          // in world order (World 2, 3, ...), whatever order the bins are in
          s.bins.filter(function (b) { return c.worlds[b.id]; }).sort(function (x, y) { return c.worlds[x.id].n - c.worlds[y.id].n; }).forEach(function (b, j) {
            var wd = c.worlds[b.id];
            var p = grid.appendChild(el('a', 'portal world-' + b.id + ' pop-in'));
            p.href = wd.url;
            p.style.animationDelay = (j * 0.12) + 's';
            p.appendChild(el('span', 'world-icon icon-' + b.id));
            p.appendChild(el('span', 'portal-n', 'World ' + wd.n));
            p.appendChild(el('span', 'portal-name', wd.title));
          });
          c.finish();
        }
      }, c.icons);
    },

    // ---- 9. Myth Boss Rush: three bosses, three hits each ----
    bosses: function (c) {
      var s = c.s, b = 0;
      function fight() {
        var boss = s.bosses[b], st = c.step('Boss ' + (b + 1) + ' of ' + s.bosses.length + ': ' + boss.name);
        var arena = st.appendChild(el('div', 'arena'));
        var bodyBox = arena.appendChild(el('div', 'boss'));
        var sprite = bodyBox.appendChild(icon(c.icons, boss.sprite, 'boss-sprite'));
        sprite.alt = boss.name;
        // A hit or a laugh plays once, then the boss goes back to bobbing.
        sprite.addEventListener('animationend', function () { sprite.classList.remove('is-hit', 'is-laugh'); });
        var fx = bodyBox.appendChild(el('span', 'boss-fx'));
        fx.setAttribute('aria-hidden', 'true');
        var side = arena.appendChild(el('div', 'boss-side'));
        var hp = side.appendChild(el('p', 'boss-hp'));
        hp.appendChild(el('span', 'hp-label', 'HP'));
        var pips = boss.rounds.map(function () { return hp.appendChild(el('i', 'on')); });
        var bubRow = side.appendChild(el('div', 'bubble-row'));
        var bubble = bubRow.appendChild(el('p', 'bubble'));
        bubble.setAttribute('aria-live', 'polite');
        bubRow.appendChild(speaker(function () { return bubble.textContent + ' ' + (opts.isConnected ? optionsText(opts) : ''); }));
        var opts = st.appendChild(el('div', 'choice-opts boss-opts'));
        var said = sayBox(st);
        var r = 0;
        function round() {
          var rd = boss.rounds[r];
          bubble.textContent = smart('"' + rd.taunt + '"');
          replay(bubble, 'pop-in');
          if (r > 0 || b > 0) voiceOver(rd.taunt, true);
          opts.textContent = '';
          shuffle(rd.options).forEach(function (op, k) {
            var o = opts.appendChild(el('button', 'opt'));
            o.appendChild(keycap(k + 1));
            rich(o.appendChild(el('span', 'opt-text')), op.text);
            o.type = 'button';
            o.addEventListener('click', function () {
              if (op.ok) {
                Array.prototype.forEach.call(opts.children, function (x) { x.disabled = true; });
                o.classList.add('is-right');
                pips[r].className = 'off';
                r++;
                fx.textContent = r < boss.rounds.length ? 'POW!' : 'K.O.!';
                replay(fx, 'fx-pop');
                replay(sprite, 'is-hit');
                beep(r < boss.rounds.length ? SFX.hit : SFX.ko);
                say(said, '✓ Direct hit!' + (r < boss.rounds.length ? ' ' + (boss.rounds.length - r) + ' to go.' : ''), 'good');
                setTimeout(r < boss.rounds.length ? round : ko, 900);
              } else {
                o.classList.add('is-wrong');
                o.disabled = true;
                c.miss();
                beep(SFX.err);
                replay(sprite, 'is-laugh');
                bubble.textContent = 'HA HA HA! Is that all you’ve got?';
                say(said, '✗ The boss shrugs it off. Hint: ' + rd.hint, 'bad');
              }
            });
          });
          if (r > 0) rescue(opts.firstChild);
        }
        function ko() {
          sprite.classList.remove('is-hit');
          sprite.classList.add('is-ko');
          bubble.textContent = 'Nooo! Myth busted!';
          voiceOver('Nooo! Myth busted!', true);
          opts.remove();
          b++;
          if (b < s.bosses.length) {
            cta(st, 'Next boss ▶', fight);
          } else {
            var sw = c.step();
            sw.appendChild(el('p', 'win-title', s.win));
            confetti();
            c.finish();
          }
        }
        round();
      }
      fight();
    },

    // ============ Area 2: Lab safety and risk ============

    // ---- 1. Danger Decoder: hazard, risk or control? Then the same hazard in two situations ----
    decoder: function (c) {
      var s = c.s, t = 0;
      sorter(c.step(), { bins: s.bins, cards: s.cards, miss: c.miss, done: twist }, c.icons);
      function twist() {
        var tw = s.twists[t], st = c.step('Twist ' + (t + 1) + ' of ' + s.twists.length + ': same hazard, two situations');
        var vs = st.appendChild(el('div', 'vs pop-in'));
        var hz = vs.appendChild(el('p', 'vs-hazard'));
        hz.appendChild(el('span', 'vs-tag', 'Hazard'));
        hz.appendChild(el('span', null, tw.hazard));
        var pair = vs.appendChild(el('div', 'vs-pair'));
        ['a', 'b'].forEach(function (k, i) {
          var card = pair.appendChild(el('div', 'vs-card'));
          card.appendChild(el('span', 'vs-label', 'Situation ' + k.toUpperCase()));
          card.appendChild(el('span', 'vs-text', tw[k]));
          if (!i) pair.appendChild(el('span', 'vs-vs', 'VS'));
        });
        vs.appendChild(speaker(function () { return 'Hazard: ' + tw.hazard + '. Situation A: ' + smart(tw.a) + ' Situation B: ' + smart(tw.b); }));
        choice(st, { q: tw.q, options: tw.options, keep: true, miss: c.miss, rescue: t > 0, done: function () {
          t++;
          if (t < s.twists.length) cta(st, 'Next twist ▶', twist);
          else c.finish();
        } });
      }
    },

    // ---- 2. Label Scanner: bottles roll in on a belt; name each one's hazard pictogram ----
    labels: function (c) {
      var s = c.s;
      sorter(c.step(), {
        bins: s.symbols.map(function (sy) { return { id: sy.id, label: sy.label }; }),
        cards: s.symbols.map(function (sy) { return { bin: sy.id, sy: sy, fb: 'Look closely: the symbol shows ' + sy.looks + '.' }; }),
        belt: true, nopile: true, noun: 'Bottle', cls: 'is-nine', miss: c.miss,
        render: function (card, cd) {
          card.classList.add('bottle-card');
          card.appendChild(bottle(c.icons, cd.sy.id));
          card.appendChild(el('span', 'sr-only', 'A bottle. The symbol on its label shows ' + cd.sy.looks + '.'));
        },
        right: function (cd, bin) { return '✓ ' + bin.label + '. ' + cd.sy.means; },
        placed: function (cd, btn) { btn.insertBefore(icon(c.icons, 'ghs-' + cd.bin, 'bin-ghs'), btn.querySelector('.bin-label')); },
        done: real
      }, c.icons);
      // Bonus: real products, with a tick for every symbol you'd expect on the label
      function real() {
        var r = s.real, k = 0;
        product(c.step(r.title), true);
        function product(st, first) {
          var it = r.items[k];
          if (first) lead(st, r.intro);
          var card = st.appendChild(el('div', 'product pop-in'));
          card.appendChild(el('p', 'product-name', it.name));
          card.appendChild(para('product-text', it.text));
          card.appendChild(speaker(function () { return it.name + '. ' + smart(it.text); }));
          ticks(st, {
            q: 'Tick every symbol you’d expect on its label.', keep: true, cls: 'is-symbols', send: 'Check the label', miss: c.miss,
            prefix: ['', 'Missed: ', ''],
            options: s.symbols.map(function (sy) { return { text: sy.label, icon: 'ghs-' + sy.id, ok: it.ok.indexOf(sy.id) > -1, fb: (it.fb || {})[sy.id] }; }),
            result: function (found, need, wrong) {
              return 'You found ' + found + ' of ' + need + (need === 1 ? ' symbol' : ' symbols') + (wrong ? ', and ticked ' + wrong + ' that ' + (wrong === 1 ? 'isn’t' : 'aren’t') + ' on this label.' : '.');
            },
            done: function () {
              k++;
              if (k < r.items.length) cta(st, 'Next product ▶', function () { product(c.step(), false); });
              else c.finish();
            }
          });
        }
      }
    },

    // ---- 3. Safety Gear Locker: match situations to gear, then find it all in your own lab ----
    gear: function (c) {
      var s = c.s, before = !!c.saved.stars[s.id];
      // Once the stage has been cleared, the checklist comes first, so you can tick
      // things off in your lab without sorting the situations again.
      if (before) { find(); c.live = false; }
      sorter(c.step(before ? 'Match the gear again' : null), {
        bins: s.gear.map(function (g) { return { id: g.id, label: g.label, icon: g.id }; }),
        cards: s.cards, nopile: true, cls: 'is-gear', noun: 'Situation', miss: c.miss,
        done: function () { if (!before) find(); c.finish(); }
      }, c.icons);
      // A checklist for the real lab: saved on this device, and no effect on stars
      function find() {
        var f = s.find, st = c.step(f.title, 'step-find'), key = s.id + '-found';
        var got = c.saved.text[key] || {};
        lead(st, f.intro);
        var list = st.appendChild(el('ul', 'find-list'));
        var count = st.appendChild(el('p', 'find-count'));
        count.setAttribute('aria-live', 'polite');
        s.gear.forEach(function (g) {
          var lab = list.appendChild(el('li')).appendChild(el('label', 'find-item'));
          var cb = lab.appendChild(el('input'));
          cb.type = 'checkbox';
          cb.checked = !!got[g.id];
          lab.appendChild(icon(c.icons, g.id, 'find-icon'));
          var words = lab.appendChild(el('span', 'find-words'));
          words.appendChild(el('b', null, g.label));
          words.appendChild(el('span', null, g['for']));
          cb.addEventListener('change', function () {
            if (cb.checked) got[g.id] = true; else delete got[g.id];
            c.saved.text[key] = got;
            c.save();
            beep(SFX.tap);
            paint(true);
          });
        });
        function paint(live) {
          var n = Object.keys(got).filter(function (id) { return s.gear.some(function (g) { return g.id === id; }); }).length;
          var all = n === s.gear.length;
          count.className = 'find-count' + (all ? ' is-all' : '');
          count.textContent = all ? smart(f.done) : 'Found in your lab: ' + n + ' of ' + s.gear.length;
          if (all && live) { beep(SFX.ok); voiceOver(f.done); }
        }
        paint(false);
      }
    },

    // ---- 4. Emergency!: a siren for each emergency; the burn runs a 20-minute timer ----
    emergency: function (c) {
      var s = c.s, k = 0;
      function call() {
        var e = s.calls[k], first = !c.live, st = c.step('Emergency ' + (k + 1) + ' of ' + s.calls.length);
        var card = st.appendChild(el('div', 'siren pop-in'));
        var top = card.appendChild(el('p', 'siren-top'));
        top.appendChild(icon(c.icons, 'siren', 'siren-icon'));
        top.appendChild(el('span', 'siren-word', e.alarm));
        top.appendChild(icon(c.icons, 'siren', 'siren-icon'));
        card.appendChild(para('siren-text', e.text));
        card.appendChild(speaker(function () { return e.alarm + ' ' + smart(e.text); }));
        if (!first) { beep(SFX.alarm); voiceOver(e.alarm + ' ' + e.text); }
        choice(st, { q: e.q, options: e.options, miss: c.miss, rescue: !first, done: function () {
          if (e.timer) timer(e.timer); else next(st);
        } });
      }
      function next(st) {
        k++;
        if (k < s.calls.length) cta(st, 'Next emergency ▶', call);
        else c.finish();
      }
      // 20 minutes of cool running water, fast-forwarded into ten seconds
      function timer(t) {
        var st = c.step(t.title);
        lead(st, t.intro);
        var box = st.appendChild(el('div', 'cool'));
        box.appendChild(tapArt());
        var side = box.appendChild(el('div', 'cool-side'));
        var clock = side.appendChild(el('p', 'cool-clock', '00:00'));
        clock.setAttribute('aria-hidden', 'true');
        var fill = side.appendChild(el('span', 'cool-bar')).appendChild(el('i'));
        var log = side.appendChild(el('ol', 'cool-log'));
        log.setAttribute('aria-live', 'polite');
        function pad(n) { return (n < 10 ? '0' : '') + n; }
        cta(st, t.start, function (row) {
          row.remove();
          box.classList.add('is-on');
          beep(SFX.tap);
          var t0 = Date.now(), shown = 0;
          var iv = setInterval(function () {
            if (c.dead) { clearInterval(iv); return; }
            var f = Math.min(1, (Date.now() - t0) / 10000), mins = f * 20, whole = Math.floor(mins);
            clock.textContent = pad(whole) + ':' + pad(Math.floor((mins - whole) * 60));
            fill.style.width = (f * 100) + '%';
            while (shown < t.marks.length && t.marks[shown].at <= mins) {
              var m = t.marks[shown++], li = log.appendChild(el('li', 'chip-in'));
              li.appendChild(el('b', null, pad(m.at) + ':00'));
              li.appendChild(el('span', null, m.text));
              beep(SFX.tap);
              voiceOver(m.text, true);
            }
            if (f >= 1) {
              clearInterval(iv);
              box.classList.remove('is-on');
              box.classList.add('is-done');
              beep(SFX.ok);
              next(st);
            }
          }, 50);
        });
      }
      call();
    },

    // ---- 5. Spot the Hazard: tap the hazards in a pencil-drawn lab (or check spots from a list) ----
    spot: function (c) {
      var s = c.s, st = c.step(), byId = {}, found = {}, tried = {}, total = 0, got = 0, btns = {};
      s.spots.forEach(function (sp) { byId[sp.id] = sp; if (sp.hazard) total++; });
      var head = st.appendChild(el('div', 'spot-head'));
      var count = head.appendChild(el('p', 'spot-count'));
      var scene = labScene(s.picture, s.spots, function (id) { check(id); }, function () {
        say(said, 'Nothing there. Look for something that could cause harm.');
      });
      // Phones: Zoom in doubles the picture, and you swipe sideways to look round it
      var zoom = head.appendChild(button('Zoom in', 'btn-small spot-zoom'));
      zoom.addEventListener('click', function () {
        var on = !scene.node.classList.contains('is-zoomed');
        scene.node.classList.toggle('is-zoomed', on);
        zoom.textContent = on ? 'Zoom out' : 'Zoom in';
        scene.node.scrollLeft = on ? (scene.node.scrollWidth - scene.node.clientWidth) / 2 : 0;
      });
      st.appendChild(scene.node);
      var said = sayBox(st);
      var log = st.appendChild(el('ol', 'spot-log'));
      var alt = st.appendChild(el('details', 'spot-alt'));
      alt.appendChild(el('summary', null, 'Can’t tap the picture? Check each spot from a list'));
      var list = alt.appendChild(el('div', 'spot-opts'));
      shuffle(s.spots).forEach(function (sp) {
        var b = list.appendChild(button(sp.name, 'btn-small spot-btn'));
        b.addEventListener('click', function () { check(sp.id); });
        btns[sp.id] = b;
      });
      function paint() { count.textContent = 'Hazards found: ' + got + ' of ' + total; }
      paint();
      function check(id) {
        var sp = byId[id];
        if (!sp || c.done) return;
        if (sp.hazard) {
          if (found[id]) { say(said, 'You’ve already found that one.'); return; }
          found[id] = true;
          got++;
          scene.mark(id, 'found', got);
          if (btns[id]) { btns[id].disabled = true; btns[id].classList.add('is-found'); }
          beep(SFX.ok);
          say(said, '✓ Hazard! ' + sp.fb, 'good');
          var li = log.appendChild(el('li', 'chip chip-in'));
          li.appendChild(el('b', null, got + '. ' + sp.name + ': '));
          li.appendChild(document.createTextNode(smart(sp.fb)));
          paint();
          if (got === total) c.finish();
        } else {
          scene.mark(id, 'safe');
          if (btns[id]) { btns[id].disabled = true; btns[id].classList.add('is-safe'); }
          if (!tried[id]) { tried[id] = true; c.miss(); }
          beep(SFX.err);
          say(said, '✗ That’s safe. ' + sp.fb, 'bad');
        }
      }
    },

    // ---- 6. Hot or Not?: sort habits, then two beakers that look exactly the same ----
    hot: function (c) {
      var s = c.s, bk = s.beakers;
      sorter(c.step(), { bins: s.bins, cards: s.cards, miss: c.miss, noun: 'Habit', done: function () {
        var st = c.step(bk.title), art = beakers();
        lead(st, bk.intro);
        st.appendChild(art.node);
        choice(st, { q: bk.q, options: bk.options, keep: true, miss: c.miss, done: function () {
          cta(st, bk.camera, function (row) {
            row.remove();
            art.thermal();
            beep(SFX.reveal);
            st.appendChild(para('say thermal-say pop-in', bk.reveal));
            voiceOver(bk.reveal);
            c.finish();
          });
        } });
      } }, c.icons);
    },

    // ---- 7. Method Inspector: tick every step with a hazard, then find the missing control ----
    method: function (c) {
      var s = c.s, m = s.method, st = c.step();
      var doc = st.appendChild(el('div', 'method-doc'));
      var head = doc.appendChild(el('p', 'method-head'));
      head.appendChild(el('span', 'method-kicker', 'Method'));
      head.appendChild(el('span', 'method-title', m.title));
      ticks(doc, {
        q: m.q, options: m.steps, keep: true, cls: 'is-method', send: 'Check the method', miss: c.miss,
        prefix: ['Hazard! ', 'Missed hazard: ', 'No hazard: '],
        result: function (found, need, wrong) {
          return 'You found ' + found + ' of ' + need + ' hazards' + (wrong ? ', and ticked ' + wrong + ' safe ' + (wrong === 1 ? 'step.' : 'steps.') : '.');
        },
        done: function () {
          choice(c.step(), { q: s.missing.q, options: s.missing.options, miss: c.miss, done: c.finish });
        }
      });
    },

    // ---- 8. Risk Assessment Builder: fill each cell, then write your own row ----
    risk: function (c) {
      var s = c.s, tb = s.table, first = c.step();
      var sheet = first.appendChild(el('div', 'risk-sheet'));
      sheet.appendChild(el('p', 'risk-title', tb.title));
      var table = sheet.appendChild(el('table', 'risk-table'));
      var hr = table.appendChild(el('thead')).appendChild(el('tr'));
      ['Hazard', 'Risk', 'Control'].forEach(function (h) { hr.appendChild(el('th', null, h)).scope = 'col'; });
      var body = table.appendChild(el('tbody'));
      function cell(tr, tag, label, text) {
        var td = tr.appendChild(el(tag, text == null ? 'is-empty' : null, text));
        td.setAttribute('data-label', label);
        if (tag === 'th') td.scope = 'row';
        if (text == null) td.appendChild(el('span', 'cell-q', '?'));
        return td;
      }
      var cells = tb.rows.map(function (r) {
        var tr = body.appendChild(el('tr'));
        cell(tr, 'th', 'Hazard', r.hazard);
        return { risk: cell(tr, 'td', 'Risk'), control: cell(tr, 'td', 'Control') };
      });
      var ask = first.appendChild(el('div', 'risk-ask'));
      var r = 0, part = 'risk';
      function next() {
        var row = tb.rows[r], td = cells[r][part];
        td.classList.add('is-now');
        ask.textContent = '';
        choice(ask, {
          q: row.hazard + ': what’s the ' + part + '?', options: row[part], miss: c.miss, rescue: r > 0 || part !== 'risk',
          done: function (op) {
            td.classList.remove('is-now', 'is-empty');
            td.textContent = '';
            td.appendChild(el('span', 'pop-in', op.text));
            setTimeout(function () {
              if (c.dead) return;
              if (part === 'risk') part = 'control';
              else { part = 'risk'; r++; }
              if (r < tb.rows.length) next();
              else { ask.remove(); write(); }
            }, 1200);
          }
        });
      }
      next();
      function write() {
        var w = s.write, sw = c.step(w.title), prev = c.saved.text[s.id] || [];
        lead(sw, w.intro);
        var form = sw.appendChild(el('div', 'write'));
        var boxes = w.fields.map(function (f, k) {
          var id = c.uid + '-w' + k;
          var lab = form.appendChild(el('label', 'field-label', f.label));
          lab.htmlFor = id;
          var ta = form.appendChild(el('textarea', 'field'));
          ta.id = id; ta.rows = 2; ta.placeholder = smart(f.hint || ''); ta.value = prev[k] || '';
          ta.addEventListener('input', check);
          return ta;
        });
        var list = form.appendChild(el('ul', 'self-check'));
        list.setAttribute('aria-label', 'Check your row');
        var tickBoxes = w.checks.map(function (txt) {
          var lab = list.appendChild(el('li')).appendChild(el('label'));
          var cb = lab.appendChild(el('input'));
          cb.type = 'checkbox';
          cb.addEventListener('change', check);
          lab.appendChild(el('span', null, txt));
          return cb;
        });
        var a = actions(sw), go = a.appendChild(button('Add it to the table ▶', 'btn-yellow'));
        var said = sayBox(sw), mine = null;
        function filled() { return boxes.every(function (b) { return b.value.trim().length > 2; }); }
        function check() {
          go.disabled = !(filled() && tickBoxes.every(function (cb) { return cb.checked; }));
          c.saved.text[s.id] = boxes.map(function (b) { return b.value; });
          c.save();
        }
        check();
        say(said, 'Fill in all three cells and tick the checklist to add your row.');
        go.addEventListener('click', function () {
          var vals = boxes.map(function (b) { return b.value.trim(); });
          boxes.concat(tickBoxes).forEach(function (b) { b.disabled = true; });
          go.disabled = true;
          // The finished table moves down here, with your row at the bottom
          mine = body.appendChild(el('tr', 'is-mine pop-in'));
          cell(mine, 'th', 'Hazard', vals[0]);
          cell(mine, 'td', 'Risk', vals[1]);
          cell(mine, 'td', 'Control', vals[2]);
          sw.insertBefore(sheet, a);
          if (first.parentNode) first.remove();
          var copy = a.appendChild(button('Copy table', 'btn-small'));
          var print = a.appendChild(button('Print table', 'btn-small'));
          var edit = a.appendChild(button('Edit my row', 'btn-small btn-ghost'));
          go.remove();
          rescue(copy);
          copy.addEventListener('click', function () {
            var lines = [smart(tb.title), 'Hazard\tRisk\tControl'];
            Array.prototype.forEach.call(body.rows, function (tr) {
              lines.push(Array.prototype.map.call(tr.cells, function (td) { return td.textContent.trim(); }).join('\t'));
            });
            var text = lines.join('\n');
            var done = function () { say(said, '✓ Copied. Paste it into your book or a document.', 'good'); };
            if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () { selectNode(sheet); });
            else selectNode(sheet);
          });
          print.addEventListener('click', function () { printOnly(sheet); });
          edit.addEventListener('click', function () {
            boxes.concat(tickBoxes).forEach(function (b) { b.disabled = false; });
            tickBoxes.forEach(function (cb) { cb.checked = false; });
            mine.remove(); copy.remove(); print.remove(); edit.remove();
            a.appendChild(go);
            check();
            boxes[0].focus();
          });
          say(said, '✓ Added to your risk assessment!', 'good');
          if (!c.done) c.finish();
        });
        function selectNode(node) {
          var rg = document.createRange(); rg.selectNodeContents(node);
          var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(rg);
          say(said, 'Selected. Press Ctrl+C (or Cmd+C) to copy it.', 'good');
        }
      }
    },

    // ============ Area 3: Equipment and the Bunsen burner ============

    // ---- 1. Item Inventory: sort every piece of equipment by its job, in waves ----
    inventory: function (c) {
      var s = c.s, kit = shuffle(c.data.kit), waves = s.waves || 1, per = Math.ceil(kit.length / waves), w = 0;
      function wave() {
        var st = c.step(waves > 1 ? 'Wave ' + (w + 1) + ' of ' + waves : null);
        sorter(st, {
          bins: c.data.jobs, keep: true, nopile: true, noun: 'Item', cls: 'is-inventory', miss: c.miss,
          cards: kit.slice(w * per, (w + 1) * per).map(function (it) { return { bin: it.job, it: it, fb: it['for'] }; }),
          render: function (card, cd) { kitCard(card, c.icons, cd.it); },
          right: function (cd, bin) { return '✓ ' + bin.label + '. ' + cd.it.name + ': ' + cd.it['for']; },
          // Each item you sort lands in its job's inventory slots
          placed: function (cd, btn) {
            var slots = btn.querySelector('.inv-slots') || btn.appendChild(el('span', 'inv-slots'));
            slots.appendChild(icon(c.icons, 'eq-' + cd.it.id, 'inv-icon chip-in')).title = cd.it.name;
          },
          done: function () {
            w++;
            if (w < waves) cta(st, 'Wave ' + (w + 1) + ' ▶', wave);
            else c.finish();
          }
        }, c.icons);
      }
      wave();
    },

    // ---- 2. Quest Loadout: pick everything a quest needs from the whole inventory ----
    // A quest's "need" is a list of ids; a list inside it means any one of those will do.
    // "also" are extras that are fine to bring. Anything else is a wrong pick.
    loadout: function (c) {
      var s = c.s, kit = c.data.kit, byId = kitMap(c), q = 0, busy = false, tiles = {};
      var st = c.step();
      var card = st.appendChild(el('div', 'quest pop-in'));
      var head = card.appendChild(el('p', 'quest-head'));
      var text = card.appendChild(el('p', 'quest-text'));
      card.appendChild(speaker(function () { return head.textContent + '. ' + text.textContent; }));
      var grid = st.appendChild(el('div', 'kit-grid'));
      grid.setAttribute('role', 'group');
      grid.setAttribute('aria-label', 'Your inventory: pick every item the quest needs');
      kit.forEach(function (it) {
        var b = grid.appendChild(el('button', 'kit-btn'));
        b.type = 'button';
        b.setAttribute('aria-pressed', 'false');
        b.appendChild(icon(c.icons, 'eq-' + it.id, 'kit-icon'));
        b.appendChild(el('span', 'kit-name', it.name));
        b.addEventListener('click', function () {
          b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
          b.classList.remove('is-wrong');
          beep(SFX.tap);
          paint();
        });
        tiles[it.id] = b;
      });
      var row = actions(st);
      var go = row.appendChild(button('Equip ▶', 'btn-yellow'));
      var count = row.appendChild(el('span', 'kit-count'));
      count.setAttribute('aria-live', 'polite');
      var said = sayBox(st);
      var log = st.appendChild(el('ol', 'quest-log'));
      function picked() { return kit.filter(function (it) { return tiles[it.id].getAttribute('aria-pressed') === 'true'; }).map(function (it) { return it.id; }); }
      function paint() {
        var n = picked().length;
        count.textContent = n + (n === 1 ? ' item' : ' items') + ' packed';
        go.disabled = !n || busy;
      }
      function show() {
        var qs = s.quests[q];
        head.textContent = 'Quest ' + (q + 1) + ' of ' + s.quests.length;
        text.textContent = smart(qs.quest);
        replay(card, 'pop-in');
        kit.forEach(function (it) {
          var b = tiles[it.id];
          b.setAttribute('aria-pressed', 'false');
          b.disabled = false;
          b.classList.remove('is-wrong', 'is-right');
        });
        busy = false;
        paint();
        if (q > 0) voiceOver(head.textContent + '. ' + qs.quest, true);
      }
      go.addEventListener('click', function () {
        var qs = s.quests[q], got = picked(), fine = {}, wrong = [], missing = [];
        qs.need.forEach(function (n) { [].concat(n).forEach(function (id) { fine[id] = 1; }); });
        (qs.also || []).forEach(function (id) { fine[id] = 1; });
        got.forEach(function (id) { if (!fine[id]) wrong.push(id); });
        qs.need.forEach(function (n) {
          var any = [].concat(n);
          if (!any.some(function (id) { return got.indexOf(id) > -1; })) missing.push(any[0]);
        });
        if (!wrong.length && !missing.length) {
          busy = true;
          kit.forEach(function (it) { tiles[it.id].disabled = true; });
          got.forEach(function (id) { tiles[id].classList.add('is-right'); });
          beep(SFX.ok);
          say(said, '✓ Quest complete! ' + qs.done, 'good');
          var li = log.appendChild(el('li', 'chip chip-in'));
          li.appendChild(el('b', null, qs.quest + ' '));
          li.appendChild(document.createTextNode(got.map(function (id) { return byId[id].name; }).join(', ')));
          paint();
          q++;
          if (q < s.quests.length) {
            cta(st, 'Next quest ▶', function (r) {
              r.remove();
              show();
              say(said, '');
              tiles[kit[0].id].focus({ preventScroll: true });
              card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            });
          } else c.finish();
          return;
        }
        c.miss();
        beep(SFX.err);
        var msg = [];
        wrong.forEach(function (id) {
          var b = tiles[id];
          b.setAttribute('aria-pressed', 'false');
          b.classList.add('is-wrong');
          replay(b, 'shake');
          msg.push((qs.nope && qs.nope[id]) || byId[id].name + ' isn’t needed for this quest, so it’s back in your inventory.');
        });
        if (missing.length) msg.push((qs.hints && qs.hints[missing[0]]) || 'You’re still missing something.');
        if (missing.length > 1) msg.push('And there’s ' + (missing.length - 1) + ' more ' + (missing.length === 2 ? 'thing' : 'things') + ' to find.');
        say(said, '✗ ' + msg.join(' '), 'bad');
        paint();
      });
      show();
    },

    // ---- 3. Measure Up: fill a beaker to its line, pour it into a cylinder, then pick containers ----
    measure: function (c) {
      var s = c.s, d = s.demo, st = c.step(), art = measureArt(c);
      st.appendChild(art.node);
      var said = sayBox(st);
      cta(st, d.fill, function (row) {
        row.remove();
        art.fill(function () {
          say(said, d.filled);
          cta(st, d.pour, function (row2) {
            row2.remove();
            art.pour(function () {
              say(said, '');
              choice(st, { q: d.read.q, options: d.read.options, miss: c.miss, rescue: true, done: function () {
                choice(st, { q: d.why.q, options: d.why.options, miss: c.miss, rescue: true, done: sort });
              } });
            });
          });
        });
      });
      function sort() {
        var so = s.sort, st2 = c.step(so.title);
        lead(st2, so.intro);
        sorter(st2, { bins: so.bins, cards: so.cards, miss: c.miss, noun: 'Job', done: c.finish }, c.icons);
      }
    },

    // ---- 4. Sprite to Symbol: match each diagram symbol to its equipment, then read whole diagrams ----
    symbols: function (c) {
      var s = c.s, byId = kitMap(c);
      sorter(c.step(), {
        bins: s.pairs.map(function (p) { return { id: p.item, label: byId[p.item].name, icon: 'eq-' + p.item }; }),
        cards: s.pairs.map(function (p) { return { bin: p.item, p: p, fb: 'Look closely: this symbol is ' + p.looks + '.' }; }),
        nopile: true, cls: 'is-nine is-match', noun: 'Symbol', miss: c.miss,
        render: function (card, cd) {
          card.classList.add('symbol-card');
          card.appendChild(symbolArt(cd.p.symbol));
          card.appendChild(el('span', 'sr-only', 'A diagram symbol: ' + cd.p.looks + '.'));
        },
        right: function (cd, bin) { return '✓ ' + bin.label + '. Its symbol is ' + cd.p.looks + '.'; },
        done: read
      }, c.icons);
      function read() {
        var r = s.read, k = 0;
        (function next() {
          var dg = r.diagrams[k], st = c.step(k ? null : r.title);
          if (!k) lead(st, r.intro);
          st.appendChild(diagram(dg.draw, { alt: dg.alt, tag: 'Diagram ' + (k + 1) + ' of ' + r.diagrams.length }));
          choice(st, { q: dg.q, options: dg.options, miss: c.miss, rescue: k > 0, done: function () {
            k++;
            if (k < r.diagrams.length) cta(st, 'Next diagram ▶', next);
            else c.finish();
          } });
        })();
      }
    },

    // ---- 5. Diagram Doctor: tick every rule a diagram breaks, then pick the one that's right ----
    doctor: function (c) {
      var s = c.s, k = 0;
      function patient() {
        var p = s.patients[k], st = c.step(p.who);
        st.appendChild(diagram(p.draw, { alt: p.alt }));
        ticks(st, {
          q: p.q, options: p.options, miss: c.miss, send: 'Check the diagram',
          prefix: ['Spotted! ', 'Missed: ', 'Not broken: '],
          result: function (found, need, wrong) {
            return 'You spotted ' + found + ' of ' + need + ' broken rules' + (wrong ? ', and ticked ' + wrong + ' that ' + (wrong === 1 ? 'wasn’t broken.' : 'weren’t broken.') : '.');
          },
          done: function () {
            k++;
            if (k < s.patients.length) cta(st, 'Next patient ▶', patient);
            else cta(st, 'Final check ▶', last);
          }
        });
      }
      function last() {
        var f = s.final, st = c.step(f.title), row = st.appendChild(el('div', 'diagram-row'));
        ['a', 'b', 'c'].forEach(function (x, i) {
          row.appendChild(diagram('final-' + x, { alt: (f.alts || [])[i] || '', tag: 'Diagram ' + x.toUpperCase(), small: true }));
        });
        choice(st, { q: f.q, options: f.options, keep: true, miss: c.miss, rescue: true, done: c.finish });
      }
      patient();
    },

    // ---- 6. Rig Builder: build the real set-up from a diagram, then untangle a diagram's labels ----
    rig: function (c) {
      var s = c.s, b = s.build, byId = kitMap(c), st = c.step();
      var pair = st.appendChild(el('div', 'rig'));
      pair.appendChild(diagram(b.diagram, { alt: b.alt, labels: true, tag: 'The diagram' }));
      var bench = labArt({ mode: 'build', alt: 'Your bench. It is empty, apart from the gas tap.' });
      var benchBox = pair.appendChild(el('figure', 'rig-bench'));
      benchBox.appendChild(el('figcaption', 'diagram-tag', 'Your bench'));
      benchBox.appendChild(bench.node);
      var built = [];
      seq(st, {
        groups: b.order, extra: b.extra, base: c.icons, miss: c.miss,
        q: 'Pick the next piece to put on your bench, from the bottom up.',
        label: function (id) { return byId[id].name; },
        icon: function (id) { return 'eq-' + id; },
        hint: function (id) { return (b.hints && b.hints[id]) || 'Look at the diagram again, working up from the bench.'; },
        wrong: b.wrong,
        place: function (id) {
          bench.show(id);
          built.push(byId[id].name.toLowerCase());
          bench.describe('Your bench: ' + built.join(', then ') + '.');
        },
        done: function (said) {
          say(said, '✓ ' + b.done, 'good');
          cta(st, 'Next: fix the labels ▶', labels);
        }
      });
      function labels() {
        var L = s.labels, st2 = c.step(L.title);
        lead(st2, L.intro);
        labelPuzzle(st2, L, c.finish);
      }
    },

    // ---- 7. Bunsen Blueprint: name the lettered parts, then put the lighting steps in order ----
    blueprint: function (c) {
      var s = c.s, st = c.step(), LET = 'ABCDEFGH';
      var art = labArt({ mode: 'parts', parts: s.parts, alt: 'A Bunsen burner with its parts lettered: ' +
        s.parts.map(function (p, i) { return LET[i] + ' is ' + p.where; }).join('; ') + '.' });
      st.appendChild(art.node);
      sorter(st, {
        bins: s.parts.map(function (p) { return { id: p.id, label: p.name }; }),
        cards: s.parts.map(function (p, i) { return { bin: p.id, p: p, letter: LET[i], fb: 'Look where letter ' + LET[i] + ' points: ' + p.where + '.' }; }),
        nopile: true, noun: 'Part', cls: 'is-parts', miss: c.miss,
        render: function (card, cd) {
          card.appendChild(el('span', 'card-tag', 'Part ' + cd.letter));
          card.appendChild(el('span', 'card-text', 'What is this part called?'));
          art.point(cd.p.id);
        },
        right: function (cd, bin) { return '✓ ' + bin.label + '. ' + cd.p.does; },
        placed: function (cd) { art.name(cd.p.id); },
        done: function () { art.point(null); light(); }
      }, c.icons);
      // What the picture shows after each lighting step, for screen readers
      var SEEN = {
        goggles: 'Safety glasses are on. The bench is clear, apart from the gas tap, which is off.',
        mat: 'A Bunsen burner stands on a heatproof mat. Its gas hose isn’t connected yet.',
        hose: 'The gas hose runs from the burner to the gas tap. The tap is still off.',
        collar: 'The collar is turned, so the air hole is closed.',
        match: 'A lit match is held beside the burner.',
        hold: 'The lit match is held just above the top of the barrel.',
        gas: 'The gas tap is on. Whoomp! The burner is lit, with a yellow safety flame.'
      };
      function light() {
        var L = s.light, st2 = c.step(L.title), art2 = labArt({ mode: 'light', alt: 'An empty bench, with a gas tap at the back. The tap is off.' });
        lead(st2, L.intro);
        st2.appendChild(art2.node);
        seq(st2, {
          groups: L.steps.map(function (x, i) { return [i]; }), miss: c.miss, list: true, cls: 'is-steps',
          q: 'Which step comes next?',
          label: function (i) { return L.steps[i].text; },
          hint: function (i) { return L.steps[i].hint; },
          // The picture acts out each step as it's picked
          place: function (i) {
            var act = L.steps[i].act;
            art2.act(act);
            if (SEEN[act]) art2.describe(SEEN[act]);
          },
          done: function (said) {
            beep(SFX.reveal);
            say(said, '✓ ' + L.done, 'good');
            c.finish();
          }
        });
      }
    },

    // ---- 8. Flame Control: a Bunsen burner to play with, and five missions ----
    flame: function (c) {
      var s = c.s, st = c.step(), art = labArt({ mode: 'flame', alt: '' }), onSet = null, air = null;
      var stage = st.appendChild(el('div', 'flame-lab'));
      stage.appendChild(art.node);
      var side = stage.appendChild(el('div', 'flame-side'));
      var ctl = side.appendChild(el('div', 'collar-ctl'));
      ctl.setAttribute('role', 'group');
      ctl.setAttribute('aria-label', 'Turn the collar');
      ctl.appendChild(el('p', 'collar-label', 'Air hole'));
      var AIR = [['closed', 'Closed'], ['half', 'Half open'], ['open', 'Open']], btns = {};
      AIR.forEach(function (a) {
        var b = ctl.appendChild(button(a[1], 'btn-small collar-btn'));
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () { if (air !== a[0]) set(a[0]); });
        btns[a[0]] = b;
      });
      var now = side.appendChild(el('p', 'flame-now'));
      var temp = side.appendChild(el('p', 'flame-temp'));
      temp.hidden = true;
      var mis = st.appendChild(el('div', 'mission'));
      var said = sayBox(st);
      var FL = {
        closed: 'Yellow safety flame: wavy, bright and easy to see.',
        half: 'Half and half: a purple-blue flame with a yellow tip.',
        open: 'Blue heating flame: roaring and hard to see, with a darker blue cone inside.'
      };
      function set(a, quiet) {
        air = a;
        art.air(a);
        AIR.forEach(function (x) { btns[x[0]].setAttribute('aria-pressed', x[0] === a ? 'true' : 'false'); });
        now.textContent = '';
        now.appendChild(el('b', null, 'Flame: '));
        now.appendChild(document.createTextNode(FL[a]));
        art.describe('A lit Bunsen burner. ' + FL[a]);
        if (!quiet) { beep(SFX.tap); voiceOver(FL[a]); }
        if (onSet) onSet(a);
      }
      function lock(on) { AIR.forEach(function (x) { btns[x[0]].disabled = on; }); }
      function mission(t, quiet) {
        mis.textContent = '';
        lead(mis, t, 'mission-text');
        replay(mis, 'pop-in');
        if (!quiet) voiceOver(t, true);
      }
      set('half', true);
      // Missions 1 and 2: make each flame
      function make(k) {
        var m = s.missions[k];
        mission(m.text, !k);
        onSet = function (a) {
          if (a !== (k ? 'open' : 'closed')) {
            say(said, a === 'half' ? 'Not quite: go all the way.' : 'That’s the other flame. Look at the mission again.');
            return;
          }
          onSet = null;
          say(said, '✓ ' + m.good, 'good');
          beep(SFX.ok);
          cta(st, 'Next mission ▶', function (r) { r.remove(); say(said, ''); if (k + 1 < s.missions.length) make(k + 1); else hottest(); });
        };
      }
      // Mission 3: where's the hottest point? (numbered markers on the flame match the options)
      function hottest() {
        var h = s.hottest, opts = shuffle(h.options);
        if (air !== 'open') set('open', true);
        lock(true);
        mission(h.q);
        art.spots(opts.map(function (o) { return o.id; }));
        var box = mis.appendChild(el('div', 'mission-q'));
        choice(box, { options: opts, keep: true, miss: c.miss, rescue: true, done: function () {
          art.spots(null);
          cta(st, 'Next mission ▶', function (r) { r.remove(); box.remove(); say(said, ''); heat(); });
        } });
      }
      // Mission 4: heat the water. The yellow flame is slow and sooty.
      function heat() {
        var h = s.heat, t = 20, soot = 0, warned = false;
        art.rig(true);
        set('closed', true);
        lock(false);
        mission(h.text);
        lead(mis, h.setup, 'mission-setup');
        temp.hidden = false;
        temp.textContent = 'Water: 20 °C';
        cta(st, h.start, function (r) {
          r.remove();
          beep(SFX.tap);
          var iv = setInterval(function () {
            if (c.dead) { clearInterval(iv); return; }
            t = Math.min(60, t + { closed: 0.12, half: 0.45, open: 1.3 }[air]);
            if (air === 'closed') soot++;
            art.soot(Math.min(1, soot / 25));
            if (soot > 18 && !warned) { warned = true; c.miss(); beep(SFX.err); say(said, '✗ ' + h.soot, 'bad'); }
            temp.textContent = 'Water: ' + Math.floor(t) + ' °C';
            art.warm((t - 20) / 40);
            if (t >= 60) {
              clearInterval(iv);
              beep(SFX.ok);
              say(said, '✓ ' + h.done, 'good');
              cta(st, 'Next mission ▶', function (r2) { r2.remove(); say(said, ''); away(); });
            }
          }, 100);
        });
      }
      // Mission 5: back to the safety flame while you're not heating
      function away() {
        var w = s.away;
        if (air === 'closed') set('open', true);
        mission(w.text);
        onSet = function (a) {
          if (a !== 'closed') { say(said, a === 'half' ? 'Not quite: close it all the way.' : 'That’s the heating flame. Which flame is easy to see?'); return; }
          onSet = null;
          lock(true);
          beep(SFX.ok);
          say(said, '✓ ' + w.good, 'good');
          var st2 = c.step();
          choice(st2, { q: s.why.q, options: s.why.options, miss: c.miss, done: c.finish });
        };
      }
      make(0);
    }
  };

  // ---------- the dig site for Fossil Dig (an SVG drawn one "pixel" at a time) ----------
  // 144 x 64 pixels: three squares of string, x 3-47, 49-94 and 96-140, each covered in soil
  // until it's dug. One skeleton lies across all three: the tail in square 1, the hips and legs
  // in square 2, and the arms (with feather marks), neck and skull in square 3.
  function fossil() {
    var NS = 'http://www.w3.org/2000/svg', W = 144, H = 64;
    var SQ = [[3, 47], [49, 94], [96, 140]], TOP = 6, BOT = 59;
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('class', 'dig');
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('role', 'img');
    function g(parent, cls) { var n = document.createElementNS(NS, 'g'); if (cls) n.setAttribute('class', cls); parent.appendChild(n); return n; }
    function px(parent, x, y, w, h, fill) {
      var r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', w); r.setAttribute('height', h); r.setAttribute('fill', fill);
      parent.appendChild(r);
      return r;
    }
    function text(parent, x, y, t, cls) {
      var n = document.createElementNS(NS, 'text');
      n.setAttribute('x', x); n.setAttribute('y', y); n.setAttribute('text-anchor', 'middle'); n.setAttribute('class', cls);
      n.textContent = t;
      parent.appendChild(n);
    }
    function sq(x) { return x <= 48 ? 0 : x <= 95 ? 1 : 2; }

    // ----- the ground: undug rock around the squares, freshly brushed rock inside them -----
    px(svg, 0, 0, W, H, '#d9ad70');
    for (var x = 0; x < W; x++) { px(svg, x, 2 + Math.round(Math.sin(x / 8)), 1, 1, '#c9995c'); px(svg, x, 62 - Math.round(Math.sin(x / 11 + 1)), 1, 1, '#c9995c'); }
    SQ.forEach(function (s) { px(svg, s[0], TOP, s[1] - s[0] + 1, BOT - TOP + 1, '#ecd09c'); });
    var seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 70; i++) px(svg, 3 + Math.floor(rnd() * 138), TOP + Math.floor(rnd() * 53), 1, 1, i % 2 ? '#e2c28a' : '#f4dcaa');

    // ----- the fossil, painted into maps first so the bones can cast one shadow -----
    var BONE = {}, PRINT = {};
    var C = { b: '#f8f0da', f: '#e2d4b2', n: '#c9b68c', t: '#ffffff', h: '#c99d62', s: '#a8936a', i: '#c39a5f', l: '#f6e4bd' };
    function put(map, x, y, c) { x = Math.round(x); y = Math.round(y); map[x + ',' + y] = C[c] || c; }
    function curve(p, t) { // a cubic Bezier through four points
      var u = 1 - t;
      return [u * u * u * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t * t * t * p[3][0],
        u * u * u * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t * t * t * p[3][1]];
    }
    // A bone along a curve (or a straight line, from two points), w0 thick at the start, w1 at the end
    function bone(pts, w0, w1, c, notch) {
      if (pts.length === 2) pts = [pts[0], pts[0], pts[1], pts[1]];
      var steps = 80, last = -9;
      for (var k = 0; k <= steps; k++) {
        var t = k / steps, q = curve(pts, t), w = w0 + (w1 - w0) * t, r = (w - 1) / 2;
        for (var yy = Math.floor(q[1] - r); yy <= q[1] + r + 0.01; yy++) for (var xx = Math.floor(q[0] - r); xx <= q[0] + r + 0.01; xx++) put(BONE, xx, yy, c || 'b');
      }
      // the joins between vertebrae
      if (notch) for (var k2 = 0; k2 <= steps; k2++) {
        var t2 = k2 / steps, q2 = curve(pts, t2), along = t2 * notch.len;
        if (along - last < notch.every) continue;
        last = along;
        var q3 = curve(pts, Math.min(1, t2 + 0.01)), dx = q3[0] - q2[0], dy = q3[1] - q2[1], d = Math.sqrt(dx * dx + dy * dy) || 1, w2 = w0 + (w1 - w0) * t2;
        for (var m = -w2 / 2 + 0.5; m <= w2 / 2 - 0.4; m += 0.5) put(BONE, q2[0] - dy / d * m, q2[1] + dx / d * m, 'n');
        if (notch.spike) for (var m2 = 1; m2 <= notch.spike; m2++) put(BONE, q2[0] + dy / d * (w2 / 2 + m2) * notch.side - dx / d * m2 * 0.5, q2[1] - dx / d * (w2 / 2 + m2) * notch.side - dy / d * m2 * 0.5, 'b');
      }
    }
    function disc(cx, cy, r, c) { for (var yy = Math.floor(cy - r); yy <= cy + r; yy++) for (var xx = Math.floor(cx - r); xx <= cx + r; xx++) if ((xx - cx) * (xx - cx) + (yy - cy) * (yy - cy) <= r * r + 0.3) put(BONE, xx, yy, c || 'b'); }
    function toes(x0, y0, tips, c) {
      tips.forEach(function (t) {
        bone([[x0, y0], [t[0], t[1]]], 1.6, 1, c);
        put(BONE, t[0] + 1, t[1] + 1, c || 'b'); put(BONE, t[0] + 1, t[1] + 2, 'n'); // a curved claw
      });
    }

    // Square 3 first (the feather marks lie under the bones): the arm's feathers, pressed into the rock
    // Each is a long, pointed vane with a pale shaft down the middle, fanning out from the arm.
    [[106, 40, 0.68, 13], [109, 40.5, 0.64, 15], [112, 41, 0.6, 16], [115, 41.5, 0.56, 16], [118, 42, 0.52, 15], [121, 42.5, 0.48, 13]].forEach(function (f) {
      var a = Math.PI * f[2], c = Math.cos(a), s2 = Math.sin(a);
      for (var ft = 0; ft <= f[3]; ft += 0.4) {
        var w = 3.2 * Math.pow(Math.sin(Math.PI * Math.min(1, (ft + 1) / (f[3] + 1))), 0.6);
        for (var m = -w / 2; m <= w / 2; m += 0.4) put(PRINT, f[0] + c * ft - s2 * m, f[1] + s2 * ft + c * m, 'i');
      }
      for (var ft2 = 1; ft2 <= f[3] - 1; ft2 += 0.4) put(PRINT, f[0] + c * ft2, f[1] + s2 * ft2, 'l');
    });
    // the tail: vertebrae getting smaller toward the tip, with little spikes underneath
    bone([[5, 34], [18, 21], [40, 31], [61, 27]], 1, 4.2, 'b', { every: 3, len: 62, spike: 1, side: -1 });
    // the far leg (a little greyer, behind) then the hips, the back, the near leg and the ribs
    bone([[59, 30], [64, 41]], 3, 2.6, 'f'); disc(64, 41.5, 1.6, 'f');
    bone([[64, 42], [58, 50]], 2.4, 2, 'f'); bone([[58, 50], [61, 55]], 2, 1.6, 'f');
    toes(61, 55.5, [[67, 53], [68, 56], [65, 58.5]], 'f');
    bone([[60, 27], [72, 22.5], [86, 23], [97, 25]], 3.4, 3, 'b', { every: 3, len: 38, spike: 2, side: 1 });
    for (var yy = 21; yy <= 28; yy++) for (var xx = 53; xx <= 69; xx++) if (((xx - 61) / 8) * ((xx - 61) / 8) + ((yy - 25) / 3.6) * ((yy - 25) / 3.6) <= 1) put(BONE, xx, yy, 'b');
    bone([[63, 29], [71, 40]], 2.6, 2, 'b'); disc(71.5, 41, 1.6);           // the pubis, with its boot
    bone([[59, 29], [54, 37]], 2.2, 1.2, 'b');                             // the ischium
    bone([[64, 31], [70, 42]], 3.8, 3.2, 'b'); disc(70.5, 42.5, 2);       // the near thigh and knee
    bone([[70, 43], [66, 51]], 2.8, 2.2, 'b'); bone([[66, 51], [70, 55]], 2.2, 1.8, 'b');
    toes(70, 55.5, [[77, 53.5], [79, 56.5], [75, 58.5]]);
    [9, 11, 12, 12, 11, 9].forEach(function (len, r) {
      var rx = 73 + r * 4;
      bone([[rx, 26], [rx + 2, 29], [rx + 1, 26 + len * 0.75], [rx - 2, 26 + len]], 1.2, 1, 'b');
    });
    // square 3: the shoulder, the arm and its clawed fingers, the neck and the skull
    bone([[97, 22], [103, 31]], 2.8, 2, 'b');
    bone([[103, 30], [107, 39]], 2.6, 2.2, 'b'); disc(107, 39.5, 1.4);
    bone([[107, 40], [116, 41.5]], 2.2, 1.8, 'b');
    toes(116, 41.5, [[121, 40], [122, 43], [120, 46]]);
    bone([[97, 25], [106, 25], [107, 16], [116, 13]], 3, 2.4, 'b', { every: 3, len: 30, spike: 1, side: 1 });
    var SKULL = [
      '.....bbbbbbbbbb..........',
      '...bbbbbbbbbbbbbbbbb.....',
      '..bbbhhhbbbhhhhbbbbbbb...',
      '.bbbhhhhhbbhhhhhbbbbbbbb.',
      '.bbbbhhhbbbbhhhbbbbbbbbbb',
      '.bbbbbbbbbbbbbbbbbbbbbbbb',
      '..bb.tt.tt.tt.tt.tt.tt.b.',
      '..bb..t..t..t..t..t..t...',
      '..bb.....................',
      '..bb...t..t..t..t..t.....',
      '..bbbtt.tt.tt.tt.tt.t....',
      '...bbbbbbbbbbbbbbbbbbb...',
      '....bbbbbbbbbbbbbbbbb....'
    ];
    SKULL.forEach(function (row, dy) { for (var dx = 0; dx < row.length; dx++) if (row[dx] !== '.') put(BONE, 114 + dx, 6 + dy, row[dx]); });

    // Paint each square's part: the feather marks, the bones' shadow, then the bones.
    // Runs of one colour along a row become one rectangle.
    var parts = [g(svg, 'dig-part'), g(svg, 'dig-part'), g(svg, 'dig-part')];
    var SHADOW = {};
    Object.keys(BONE).forEach(function (k) {
      var p = k.split(','), x2 = +p[0] + 1, y2 = +p[1] + 1;
      if (!BONE[x2 + ',' + y2]) SHADOW[x2 + ',' + y2] = C.s;
    });
    function paint(map) {
      var rows = {};
      Object.keys(map).forEach(function (k) { var p = k.split(','); (rows[p[1]] = rows[p[1]] || []).push([+p[0], map[k]]); });
      Object.keys(rows).forEach(function (y) {
        var r = rows[y].sort(function (a, b) { return a[0] - b[0]; });
        for (var j = 0; j < r.length;) {
          var e = j;
          while (e + 1 < r.length && r[e + 1][0] === r[e][0] + 1 && r[e + 1][1] === r[j][1] && sq(r[e + 1][0]) === sq(r[j][0])) e++;
          if (+y >= TOP && +y <= BOT) px(parts[sq(r[j][0])], r[j][0], +y, r[e][0] - r[j][0] + 1, 1, r[j][1]);
          j = e + 1;
        }
      });
    }
    paint(PRINT); paint(SHADOW); paint(BONE);

    // ----- the strings and pegs over the squares, and each square's number -----
    var STR = '#f4f0e0';
    [2, 48, 95, 141].forEach(function (sx) { px(svg, sx, 5, 1, 56, STR); });
    [5, 60].forEach(function (sy) { px(svg, 2, sy, 140, 1, STR); });
    [2, 48, 95, 141].forEach(function (sx) { [5, 60].forEach(function (sy) { px(svg, sx - 1, sy - 1, 3, 3, '#7a4f24'); }); });

    // ----- soil over each square, until it's brushed away (in bands, from the top) -----
    var BANDS = 6, bandH = Math.ceil((BOT - TOP + 1) / BANDS);
    var covers = SQ.map(function (s, n) {
      var cv = g(svg, 'dig-soil'), bands = [];
      for (var b = 0; b < BANDS; b++) {
        var band = g(cv), y0 = TOP + b * bandH, h = Math.min(bandH, BOT + 1 - y0);
        px(band, s[0], y0, s[1] - s[0] + 1, h, '#8a6136');
        for (var c = 0; c < 9; c++) px(band, s[0] + 2 + Math.floor(rnd() * (s[1] - s[0] - 4)), y0 + Math.floor(rnd() * h), 2, 1, c % 3 ? '#a0743f' : '#73502b');
        bands.push(band);
      }
      text(cv, (s[0] + s[1]) / 2 + 0.5, 41, '?', 'dig-q');
      return { node: cv, bands: bands };
    });
    SQ.forEach(function (s, n) {
      var cx = Math.round((s[0] + s[1]) / 2);
      px(svg, cx - 3, 1, 7, 8, '#ffffff'); px(svg, cx - 3, 8, 7, 1, '#c9c2b0');
      text(svg, cx + 0.5, 7.6, String(n + 1), 'dig-num');
    });
    // the brush: a wooden handle and yellow bristles
    var brush = g(svg, 'dig-brush');
    px(brush, 0, 0, 7, 3, '#f2d27a'); px(brush, 0, 3, 7, 1, '#d8b04a'); px(brush, 7, 0, 2, 4, '#9aa3b8');
    px(brush, 9, 1, 9, 2, '#a0522d'); px(brush, 9, 1, 9, 1, '#c0703d');
    brush.style.display = 'none';

    var desc = [
      'Square 1: a long row of bones joined end to end, curving and getting smaller toward one end, with little spikes underneath.',
      'Square 2: the bones carry on into hips. Two long leg bones go straight down under the hips. Each foot has three long toes with curved claws. Curved ribs hang from the backbone.',
      'Square 3: an arm with three clawed fingers, and feather shapes pressed into the rock along it. A long, curved neck leads up to a skull with rows of sharp, pointed teeth.'
    ];
    var dug = -1;
    function label() {
      svg.setAttribute('aria-label', 'A fossil dig with three squares. ' + (dug < 0 ? 'All three are still covered in soil.' :
        desc.slice(0, dug + 1).join(' ') + (dug < 2 ? ' ' + (dug === 0 ? 'Squares 2 and 3 are' : 'Square 3 is') + ' still covered in soil.' : '')));
    }
    label();
    return {
      node: svg,
      // Brush the soil off square n, a band at a time, then call done
      dig: function (n, done) {
        var cv = covers[n], s = SQ[n], b = 0;
        brush.style.display = '';
        (function sweep() {
          if (b < BANDS) {
            var y = TOP + b * bandH + 1, x2 = b % 2 ? s[0] + 2 : s[1] - 19;
            brush.setAttribute('transform', 'translate(' + x2 + ' ' + y + ')');
            setTimeout(function () { cv.bands[b].style.display = 'none'; b++; sweep(); }, 150);
          } else {
            cv.node.style.display = 'none';
            brush.style.display = 'none';
            dug = n;
            label();
            if (done) done();
          }
        })();
      },
      // Show a square already dug (no brushing)
      open: function (n) { covers[n].node.style.display = 'none'; dug = Math.max(dug, n); label(); }
    };
  }

  // ---------- the Emu in the Sky: the dark emu in the Milky Way, beside the Southern Cross ----------
  function emuSky() {
    var rows = [
      'BBBBBBBBBBBBBBBBBBBBBBBB',
      'BBwBBBBBBBBBBBBBVVVlVVBB',
      'BBBBBBBBBBBBBBVVVkkVVVBB',
      'BBBBBBwBBBBBBVVVkkkVVBwB',
      'BwBBBBBBBBBBVVlVkkVVVBBB',
      'BBBBBBBBBBBVVVVVkVVVBBBB',
      'BBBwBBBBBBVVVVVkkVVBBBBB',
      'BBBBBBBBBVVlVVkkVVVBBwBB',
      'BBBBBBBBVVVVkkkVVVBBBBBB',
      'BBBBBBBVVVkkkkkkVBBBBBBB',
      'BBBBBBVVkkkkkkkVVBBBBBBB',
      'BBBBBVVkkkkkkkVVlBBBBwBB',
      'BBBBVVlVkkVkkVVVBBBBBBBB',
      'BBBVVVVVkVVVkVVBBBBBBBBB',
      'BBVVVVVVkVVVVkVBBBwBBBBB',
      'BBVlVVVVVVVVVVBBBBBBBBBB'
    ];
    var col = { B: '#15123a', V: '#4a3c9e', l: '#d9d4ff', w: '#ffffff', k: '#05040f' };
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 16');
    svg.setAttribute('class', 'know-icon is-sky');
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('aria-hidden', 'true');
    rows.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) {
        var r = document.createElementNS(NS, 'rect');
        r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', 1); r.setAttribute('height', 1); r.setAttribute('fill', col[row[x]]);
        svg.appendChild(r);
      }
    });
    // The Southern Cross, just beside the Emu's head
    [[22, 0], [20, 3], [23, 4], [21, 6]].forEach(function (p) {
      var r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', p[0]); r.setAttribute('y', p[1]); r.setAttribute('width', 1); r.setAttribute('height', 1); r.setAttribute('fill', '#ffd23f');
      svg.appendChild(r);
    });
    return svg;
  }

  // ============================================================
  //  Area 2 pictures: drawn one "pixel" at a time, like the fossil dig
  // ============================================================
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, parent) {
    var n = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function box(parent, x, y, w, h, fill, cls) {
    var r = svgEl('rect', { x: x, y: y, width: w, height: h, fill: fill }, parent);
    if (cls) r.setAttribute('class', cls);
    return r;
  }
  // Label Scanner: a brown bottle with a hazard pictogram on its label
  function bottle(base, id) {
    var b = el('span', 'bottle');
    b.appendChild(icon(base, 'bottle', 'bottle-glass'));
    b.appendChild(icon(base, 'ghs-' + id, 'bottle-ghs'));
    return b;
  }

  // Emergency!: a tap running onto a burnt hand (the water runs while .cool has .is-on)
  function tapArt() {
    var svg = svgEl('svg', { viewBox: '0 0 26 28', 'class': 'tap-art', 'shape-rendering': 'crispEdges', 'aria-hidden': 'true' });
    box(svg, 0, 0, 26, 28, '#cfd3f0');
    for (var t = 0; t < 26; t += 6) box(svg, t, 0, 1, 24, '#b9bde6');
    box(svg, 10, 0, 6, 2, '#4d8bff');
    box(svg, 12, 2, 2, 2, '#9aa3b8');
    box(svg, 0, 4, 18, 3, '#9aa3b8');
    box(svg, 0, 4, 18, 1, '#d9d4ff');
    box(svg, 15, 7, 3, 3, '#9aa3b8');
    box(svg, 15, 10, 3, 1, '#5d6680');
    var water = svgEl('g', { 'class': 'tap-water' }, svg);
    box(water, 16, 11, 2, 9, '#3de8ff');
    [11, 14, 17].forEach(function (y) { box(water, 16, y, 1, 1, '#ffffff', 'drip'); });
    box(water, 13, 19, 1, 1, '#3de8ff', 'splash');
    box(water, 20, 18, 1, 1, '#3de8ff', 'splash');
    box(svg, 8, 20, 14, 3, '#f1c27d');
    box(svg, 22, 21, 2, 2, '#f1c27d');
    box(svg, 8, 23, 13, 1, '#d9a066');
    box(svg, 15, 20, 3, 1, '#ff5fa8', 'burn');
    box(svg, 2, 24, 22, 1, '#ffffff');
    box(svg, 2, 25, 22, 3, '#9aa3b8');
    return svg;
  }

  // Hot or Not?: two beakers that look exactly the same, until the thermal camera goes on
  function beakers() {
    var wrap = el('div', 'beakers');
    var svg = wrap.appendChild(svgEl('svg', {
      viewBox: '0 0 64 28', 'shape-rendering': 'crispEdges', role: 'img',
      'aria-label': 'Two glass beakers of water that look exactly the same. Beaker A, on the left, is next to a Bunsen burner that is turned off. Beaker B is on the right.'
    }));
    var paint = [];
    function px(x, y, w, h, normal, thermal) { paint.push([box(svg, x, y, w, h, normal), thermal]); }
    px(0, 0, 64, 28, '#cfd3f0', '#120a4a');
    px(0, 23, 64, 5, '#2b2a3a', '#1e1580');
    px(0, 23, 64, 1, '#45445a', '#2c3fd1');
    function beaker(x, hot) {
      var glass = hot ? '#ff7a1a' : '#2c3fd1', water = hot ? '#ffd23f' : '#3a2db0';
      px(x, 9, 2, 1, '#8fb8d9', glass); px(x + 10, 9, 2, 1, '#8fb8d9', glass);
      px(x + 1, 10, 1, 13, '#8fb8d9', glass); px(x + 10, 10, 1, 13, '#8fb8d9', glass);
      px(x + 1, 22, 10, 1, '#8fb8d9', glass);
      px(x + 2, 14, 8, 1, '#e8f6ff', hot ? '#fff3a0' : '#4a3cc0');
      px(x + 2, 15, 8, 7, '#9fd8ff', water);
      px(x + 2, 11, 1, 3, '#ffffff', hot ? '#ffb347' : '#2c3fd1');
      [16, 18, 20].forEach(function (y) { px(x + 9, y, 1, 1, '#8fb8d9', glass); });
    }
    beaker(8, false);
    px(23, 21, 7, 2, '#5d6680', '#2c3fd1');
    px(25, 11, 3, 10, '#9aa3b8', '#2c3fd1');
    px(24, 14, 1, 2, '#5d6680', '#2c3fd1');
    beaker(44, true);
    [['A', 14], ['B', 50]].forEach(function (l) {
      svgEl('text', { x: l[1], y: 7, 'text-anchor': 'middle', 'class': 'beaker-label' }, svg).textContent = l[0];
    });
    var cam = svgEl('g', { 'class': 'cam' }, svg);
    svgEl('text', { x: 2, y: 4.5, 'class': 'cam-text' }, cam).textContent = 'THERMAL CAMERA';
    box(cam, 58, 2, 3, 3, '#ff4d5e', 'cam-rec');
    svgEl('text', { x: 14, y: 27, 'text-anchor': 'middle', 'class': 'cam-temp' }, cam).textContent = '22 °C';
    svgEl('text', { x: 50, y: 27, 'text-anchor': 'middle', 'class': 'cam-temp is-hot' }, cam).textContent = '80 °C';
    return {
      node: wrap,
      thermal: function () {
        paint.forEach(function (p) { p[0].setAttribute('fill', p[1]); });
        svg.setAttribute('aria-label', 'Through the thermal camera: beaker A shows cold blue, about 22 °C. Beaker B glows orange and yellow: about 80 °C.');
        wrap.classList.add('is-thermal');
        replay(wrap, 'pop-in');
        var key = wrap.appendChild(el('p', 'cam-key'));
        key.appendChild(el('span', null, 'Cold'));
        key.appendChild(el('i'));
        key.appendChild(el('span', null, 'Hot'));
      }
    };
  }

  // Spot the Hazard: a coloured-pencil picture of a busy lab (assets/img/, made by tools/make-pencil.py)
  // with tap areas from the data file. Each spot's at: is a list of [x, y, width, height] boxes in
  // the picture's pixels. The ring goes round all of them, or round ring: if the spot has one (so
  // the ring can take in the whole situation while the tap areas stay small enough not to steal
  // taps from the spot next door). onPick(id) when a spot is tapped; onMiss() when the tap misses
  // every spot.
  var IMG_BASE = ICON_BASE.replace(/icons\/$/, '');
  function labScene(pic, spots, onPick, onMiss) {
    var W = pic.width, H = pic.height, areas = {}, rings = {};
    spots.forEach(function (sp) {
      if (!sp.at || !sp.at.length) return;
      areas[sp.id] = sp.at;
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      sp.at.forEach(function (r) { x0 = Math.min(x0, r[0]); y0 = Math.min(y0, r[1]); x1 = Math.max(x1, r[0] + r[2]); y1 = Math.max(y1, r[1] + r[3]); });
      var r = sp.ring || [x0, y0, x1 - x0, y1 - y0], e = 6;
      // keep the ring's line inside the picture, so none of it is cut off at the edges
      x0 = Math.max(r[0], e); y0 = Math.max(r[1], e);
      rings[sp.id] = [x0, y0, Math.min(r[0] + r[2], W - e) - x0, Math.min(r[1] + r[3], H - e) - y0];
    });
    var wrap = el('div', 'lab-wrap');
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, 'class': 'lab-scene', role: 'img', 'aria-label': pic.alt }, wrap);
    svgEl('image', { href: IMG_BASE + pic.src, width: W, height: H, preserveAspectRatio: 'none' }, svg);
    var marks = svgEl('g', { 'class': 'spot-marks' }, svg);
    svg.addEventListener('click', function (e) {
      var ctm = svg.getScreenCTM();
      if (!ctm) return;
      var pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      var p = pt.matrixTransform(ctm.inverse()), pad = W / 100, best = null, bestD = 1e9;
      Object.keys(areas).forEach(function (id) {
        areas[id].forEach(function (r) {
          if (p.x < r[0] - pad || p.x > r[0] + r[2] + pad || p.y < r[1] - pad || p.y > r[1] + r[3] + pad) return;
          // where boxes overlap, the one whose middle is nearest wins
          var d = Math.abs(p.x - (r[0] + r[2] / 2)) + Math.abs(p.y - (r[1] + r[3] / 2));
          if (d < bestD) { bestD = d; best = id; }
        });
      });
      if (best) onPick(best); else onMiss();
    });
    return {
      node: wrap,
      mark: function (id, kind, n) {
        var r = rings[id];
        if (!r) return;
        var ring = svgEl('g', { 'class': 'spot-ring is-' + kind }, marks);
        svgEl('rect', { x: r[0], y: r[1], width: r[2], height: r[3], 'class': 'spot-ring-out' }, ring);
        svgEl('rect', { x: r[0], y: r[1], width: r[2], height: r[3], 'class': 'spot-ring-in' }, ring);
        replay(ring, 'pop-in');
        if (kind === 'found') {
          // the number badge sits on the ring's top-left corner, kept inside the picture
          var bx = Math.max(r[0] - 12, 2), by = Math.max(r[1] - 12, 2);
          box(ring, bx, by, 46, 46, '#1a1033', 'spot-badge');
          box(ring, bx + 4, by + 4, 38, 38, '#ffd23f', 'spot-badge');
          svgEl('text', { x: bx + 23, y: by + 34, 'text-anchor': 'middle', 'class': 'spot-num' }, ring).textContent = n;
        }
      }
    };
  }
  // Print just one thing on the page (the clear card, or a risk assessment); see .print-card in the CSS
  function printOnly(node) {
    var html = document.documentElement, path = [];
    node.classList.add('print-me');
    for (var n = node.parentNode; n && n !== document.body; n = n.parentNode) { n.classList.add('print-path'); path.push(n); }
    html.classList.add('print-card');
    function done() {
      html.classList.remove('print-card');
      node.classList.remove('print-me');
      path.forEach(function (p) { p.classList.remove('print-path'); });
      window.removeEventListener('afterprint', done);
    }
    window.addEventListener('afterprint', done);
    window.print();
  }

  // ---------- the evidence meter: support levels, and PROVEN locked at the top ----------
  function meter(box, levels, base) {
    var node = box.appendChild(el('div', 'meter'));
    var bar = node.appendChild(el('div', 'meter-bar'));
    bar.setAttribute('role', 'meter');
    bar.setAttribute('aria-label', 'Support for the hypothesis');
    bar.setAttribute('aria-valuemin', 0);
    bar.setAttribute('aria-valuemax', levels.length - 1);
    var segs = levels.slice(1).map(function (lv, i) { var sg = bar.appendChild(el('span', 'seg')); sg.style.setProperty('--i', i); return sg; });
    var lock = bar.appendChild(el('button', 'seg-lock'));
    lock.type = 'button';
    lock.disabled = true;
    lock.appendChild(icon(base, 'lock', 'lock-icon'));
    lock.appendChild(el('span', null, 'Proven'));
    var label = node.appendChild(el('p', 'meter-label'));
    var onArm = null;
    lock.addEventListener('click', function () {
      if (!onArm) return;
      lock.classList.remove('is-armed');
      lock.disabled = true;
      replay(lock, 'shake');
      beep(SFX.err);
      var f = onArm; onArm = null; f();
    });
    function set(n) {
      segs.forEach(function (sg, i) { sg.classList.toggle('on', i < n); });
      bar.setAttribute('aria-valuenow', n);
      bar.setAttribute('aria-valuetext', levels[n]);
      label.textContent = '';
      label.appendChild(document.createTextNode('Support: '));
      label.appendChild(el('b', null, levels[n]));
      replay(label, 'pop-in');
    }
    set(0);
    return {
      node: node, set: set,
      arm: function (f) { onArm = f; lock.disabled = false; lock.classList.add('is-armed'); lock.focus({ preventScroll: true }); }
    };
  }

  // ---------- the seasons wheel ----------
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function wheel(box, cal, onAllSeen) {
    var n = cal.seasons.length, seen = {}, seenCount = 0, cur = -1, deg = 0;
    var wrap = box.appendChild(el('div', 'wheel-wrap'));
    var w = wrap.appendChild(el('div', 'wheel'));
    w.setAttribute('role', 'group');
    w.setAttribute('aria-label', cal.name + ': choose a season');
    var dial = w.appendChild(el('div', 'wheel-dial'));
    var needle = dial.appendChild(el('span', 'wheel-needle'));
    var now = MONTHS[new Date().getMonth()];
    var tiles = cal.seasons.map(function (se, i) {
      var b = w.appendChild(el('button', 'wheel-tile'));
      b.type = 'button';
      b.style.setProperty('--a', (i * 360 / n) + 'deg');
      b.style.setProperty('--h', i);
      b.setAttribute('aria-pressed', 'false');
      b.appendChild(el('span', 'tile-name', se.name));
      b.appendChild(el('span', 'tile-months', se.months.replace(/(\w{3})\w*/g, '$1')));
      if (se.months.indexOf(now) > -1) { b.classList.add('is-now'); b.appendChild(el('span', 'tile-now', 'Now')); }
      b.addEventListener('click', function () { pick(i); });
      b.addEventListener('keydown', function (e) {
        var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        pick((i + d + n) % n);
        tiles[cur].focus();
      });
      return b;
    });
    // The compass needle swings past the season, wobbles back and settles, like a real one. A new
    // pick mid-wobble starts from wherever the needle is.
    var swinging = null;
    function shownAngle() {
      var m = getComputedStyle(needle).transform, v = m && m !== 'none' ? m.match(/-?[\d.]+(?:e-?\d+)?/g) : null;
      if (!v) return deg;
      var a = Math.atan2(+v[1], +v[0]) * 180 / Math.PI;
      return deg + ((a - deg) % 360 + 540) % 360 - 180;
    }
    function swing(from, to, still) {
      if (swinging) swinging.cancel();
      swinging = null;
      needle.style.transform = 'rotate(' + to + 'deg)';
      if (still || !needle.animate || Math.abs(to - from) < 1) return;
      var d = to > from ? 1 : -1, at = function (a) { return { transform: 'rotate(' + a + 'deg)' }; };
      var k = [at(from), at(to + 16 * d), at(to - 8 * d), at(to + 3 * d), at(to)];
      k[1].offset = .42; k[2].offset = .64; k[3].offset = .82;
      swinging = needle.animate(k, { duration: 1000, easing: 'ease-out' });
    }
    var side = wrap.appendChild(el('div', 'wheel-side'));
    var info = side.appendChild(el('div', 'wheel-info'));
    info.setAttribute('aria-live', 'polite');
    var turn = side.appendChild(el('p', 'wheel-turn'));
    var back = turn.appendChild(button('◀', 'btn-small'));
    back.setAttribute('aria-label', 'Previous season');
    var fwd = turn.appendChild(button('▶', 'btn-small'));
    fwd.setAttribute('aria-label', 'Next season');
    var count = turn.appendChild(el('span', 'wheel-count'));
    turn.insertBefore(speaker(function () { return textOf(info); }), count);
    back.addEventListener('click', function () { pick((cur - 1 + n) % n); });
    fwd.addEventListener('click', function () { pick((cur + 1) % n); });
    function pick(i, quiet) {
      if (cur > -1) tiles[cur].setAttribute('aria-pressed', 'false');
      cur = i;
      tiles[i].setAttribute('aria-pressed', 'true');
      var from = shownAngle(), target = i * 360 / n, diff = ((target - deg) % 360 + 540) % 360 - 180;
      deg += diff;
      swing(from, deg, quiet);
      var se = cal.seasons[i];
      info.textContent = '';
      info.appendChild(el('p', 'season-name', se.name));
      info.appendChild(el('p', 'season-months', se.months));
      info.appendChild(para('season-signs', se.signs));
      replay(info, 'pop-in');
      if (!quiet) voiceOver(se.name + '. ' + se.months + '. ' + se.signs);
      if (!seen[i]) { seen[i] = 1; seenCount++; tiles[i].classList.add('is-seen'); }
      count.textContent = 'Explored ' + seenCount + ' of ' + n;
      beep(SFX.tap);
      if (seenCount === n) { count.textContent = 'All ' + n + ' explored!'; onAllSeen(); }
    }
    var start = 0;
    tiles.forEach(function (t, i) { if (t.classList.contains('is-now')) start = i; });
    var quiet = soundOn; soundOn = false; pick(start, true); soundOn = quiet;
  }

  // ============================================================
  //  Area 3 pieces: the equipment list, "what comes next?" and
  //  the pictures (pixel lab art and pencil diagrams)
  // ============================================================
  function kitMap(c) {
    var m = {};
    c.data.kit.forEach(function (it) { m[it.id] = it; });
    return m;
  }
  // A sorting card with an item's picture and name
  function kitCard(card, base, it) {
    card.classList.add('kit-card');
    card.appendChild(icon(base, 'eq-' + it.id, 'kit-card-icon'));
    card.appendChild(el('span', 'card-text', it.name));
  }

  // "What comes next?": pick the right items in order. Items in one group can come in any order.
  //   o.groups [[id, ...], ...]  o.extra [id] (never right)  o.label(id)  o.hint(id) (for the item
  //   that should come next)  o.place(id)  o.miss()  o.done(sayBox)
  //   optional: o.icon(id) and o.base (a picture on each option), o.q, o.wrong (for an extra),
  //   o.list (the steps so far, in order, under the options), o.cls
  function seq(box, o) {
    var wrap = box.appendChild(el('div', 'choice seq' + (o.cls ? ' ' + o.cls : '')));
    var opts, all = [], g = 0, left = o.groups[0].slice();
    if (o.q) question(wrap, o.q, function () { return opts; });
    opts = wrap.appendChild(el('div', 'choice-opts'));
    var said = sayBox(wrap);
    var list = o.list ? wrap.appendChild(el('ol', 'seq-list')) : null;
    if (list) list.setAttribute('aria-label', 'Your steps so far');
    o.groups.forEach(function (gr) { all = all.concat(gr); });
    var btns = shuffle(all.concat(o.extra || [])).map(function (id, k) {
      var b = opts.appendChild(el('button', 'opt' + (o.icon ? ' opt-kit' : '')));
      b.type = 'button';
      b.appendChild(keycap(k + 1));
      if (o.icon) b.appendChild(icon(o.base, o.icon(id), 'opt-icon'));
      rich(b.appendChild(el('span', 'opt-text')), o.label(id));
      b.addEventListener('click', function () {
        if (!left) return;
        var at = left.indexOf(id);
        if (at > -1) {
          left.splice(at, 1);
          b.disabled = true;
          b.classList.add('is-right');
          beep(SFX.ok);
          o.place(id);
          if (list) list.appendChild(el('li', 'chip-in', o.label(id)));
          if (!left.length) { g++; left = g < o.groups.length ? o.groups[g].slice() : null; }
          if (!left) {
            btns.forEach(function (x) { x.disabled = true; });
            o.done(said);
          } else {
            say(said, '✓ ' + o.label(id) + (list ? '' : ' is on.'), 'good');
            rescue(btns.filter(function (x) { return !x.disabled; })[0]);
          }
        } else {
          var extra = all.indexOf(id) < 0;
          o.miss();
          beep(SFX.err);
          replay(b, 'shake');
          if (extra) { b.disabled = true; b.classList.add('is-wrong'); rescue(btns.filter(function (x) { return !x.disabled; })[0]); }
          say(said, '✗ ' + (extra && o.wrong ? o.wrong : o.hint(left[0])), 'bad');
        }
      });
      return b;
    });
  }

  // ---------- Measure Up: a beaker and a measuring cylinder (1 pixel = 1 mL in the cylinder) ----------
  function measureArt(c) {
    var wrap = el('div', 'measure-art');
    var svg = wrap.appendChild(svgEl('svg', {
      viewBox: '0 0 80 76', 'shape-rendering': 'crispEdges', role: 'img',
      'aria-label': 'An empty beaker with lines marked 50 and 100 millilitres, next to an empty measuring cylinder marked every 2 millilitres, from 0 to 60.'
    }));
    var GL = '#8fb8d9', WAT = '#9fd8ff', MK = '#3b3a55';
    box(svg, 0, 0, 80, 76, '#cfd3f0');
    box(svg, 0, 70, 80, 6, '#2b2a3a');
    box(svg, 0, 70, 80, 1, '#45445a');
    // the beaker: inside from x 9 to 30, bottom at y 68; its "50" line is at y 56
    var bw = box(svg, 9, 69, 22, 0, WAT);
    box(svg, 7, 40, 2, 1, GL); box(svg, 8, 41, 1, 29, GL); box(svg, 31, 40, 1, 30, GL); box(svg, 8, 69, 24, 1, GL);
    [[56, '50'], [44, '100']].forEach(function (m) {
      box(svg, 25, m[0], 5, 1, MK);
      svgEl('text', { x: 24, y: m[0] + 1.6, 'text-anchor': 'end', 'class': 'm-num' }, svg).textContent = m[1];
    });
    svgEl('text', { x: 20, y: 36, 'text-anchor': 'middle', 'class': 'm-name' }, svg).textContent = 'BEAKER';
    // the measuring cylinder: inside from x 53 to 57; v mL of water fills from y 67 - v down to y 66
    var cw = box(svg, 53, 67, 5, 0, WAT);
    box(svg, 51, 6, 1, 1, GL); box(svg, 52, 7, 1, 61, GL); box(svg, 58, 6, 1, 62, GL); box(svg, 52, 67, 7, 1, GL);
    box(svg, 48, 68, 15, 2, '#9aa3b8');
    for (var v = 2; v <= 60; v += 2) {
      var big = v % 10 === 0;
      box(svg, big ? 54 : 56, 67 - v, big ? 4 : 2, 1, MK);
      if (big) svgEl('text', { x: 60, y: 67 - v + 1.6, 'class': 'm-num' }, svg).textContent = String(v);
    }
    svgEl('text', { x: 56, y: 4, 'text-anchor': 'middle', 'class': 'm-name' }, svg).textContent = 'mL';
    svgEl('text', { x: 64, y: 74.5, 'text-anchor': 'middle', 'class': 'm-name is-light' }, svg).textContent = 'MEASURING CYLINDER';
    function level(r, top, h) { r.setAttribute('y', top - h); r.setAttribute('height', h); }
    // Water moves a pixel at a time: the beaker fills to its line, then pours into the cylinder.
    function run(n, each, then) {
      var i = 0, iv = setInterval(function () {
        if (c.dead) { clearInterval(iv); return; }
        i++;
        each(i);
        if (i >= n) { clearInterval(iv); then(); }
      }, 45);
    }
    return {
      node: wrap,
      fill: function (then) {
        beep(SFX.tap);
        run(13, function (i) { level(bw, 69, i); }, function () {
          svg.setAttribute('aria-label', 'The beaker is filled with water exactly to its 50 millilitre line. The measuring cylinder is still empty.');
          then();
        });
      },
      pour: function (then) {
        beep(SFX.tap);
        run(48, function (i) { level(bw, 69, Math.round(13 * (1 - i / 48))); level(cw, 67, i); }, function () {
          svg.setAttribute('aria-label', 'The beaker is empty now. In the measuring cylinder, the top of the water is level with the first small mark below the 50 line. Each small mark is 2 millilitres.');
          then();
        });
      }
    };
  }

  // ---------- the lab bench: a Bunsen burner on its heatproof mat, the gas tap, and a tripod,
  // gauze mat and beaker for heating ----------
  // It's drawn once, a pixel at a time, into layers (benchLayers), and each picture (labArt)
  // copies the layers it needs. The scene is 120 x 150 pixels: the bench top is at y 140, the
  // barrel is x 52-59 (its middle is x 56) and the top of the barrel is at y 76. Each picture
  // shows part of the scene (VIEW).
  var VIEW = {
    burner: [16, 22, 104, 120], // the burner, its flame and the gas tap
    heat: [0, 2, 120, 148],     // pulled back, to take in the tripod, gauze mat and beaker
    bench: [4, 14, 112, 132],   // Rig Builder's bench
    parts: [4, 72, 114, 70]     // Bunsen Blueprint: the burner close up, with room for the letters
  };
  // Bunsen Blueprint's letters: where each line points, and where its letter sits (left or right)
  var PART_AT = {
    barrel: { x: 52, y: 86, bx: 34, by: 79 },
    collar: { x: 62, y: 106, bx: 70, by: 94 },
    airhole: { x: 54, y: 109, bx: 34, by: 96 },
    hose: { x: 86, y: 127, bx: 70, by: 111 },
    base: { x: 40, y: 129, bx: 34, by: 113 }
  };
  // Flame Control's hottest-point choices, on the blue flame (the inner cone's tip is at y 62)
  var SPOT_Y = { inside: 70, tip: 60, top: 47, barrel: 76 };
  var labArts = 0, benchCache = null;
  function benchLayers() {
    if (benchCache) return benchCache;
    var C = {
      // chrome, brass, the base's dark enamel, rubber, the mat, the bench, the tap's lever
      m0: '#f4f6fb', m1: '#d5dae6', m2: '#aab2c6', m3: '#7d87a0', m4: '#555e78', m5: '#363d52',
      a0: '#fff1b8', a1: '#f2cf6a', a2: '#d6a73c', a3: '#a87a22', a4: '#6e4c12',
      e0: '#8c9ccc', e1: '#5b6b9e', e2: '#3e4c7a', e3: '#2a3456', e4: '#1b2240',
      h0: '#ffc488', h1: '#ff9a3c', h2: '#dc6f1c', h3: '#a94e0e',
      t0: '#fff6d8', t1: '#f1dca0', t2: '#dcc07a', t3: '#b8955a',
      b0: '#5a5873', b1: '#2b2a3a', b2: '#201f2d',
      r0: '#ff8a8a', r1: '#ff4d5e', r2: '#b8202f',
      k: '#1a1033', hole: '#0d0820',
      // flames: yellow, purple and blue
      o: '#ff9a3c', y: '#ffd23f', x: '#fff3c4', w: '#ffffff',
      v1: '#6f4bd1', v2: '#b28cff', bl: '#4d8bff', bd: '#2a4fb0', bc: '#bfe9ff', bcc: '#e6f6ff',
      // glass and water
      gl: '#8fb8d9', gh: '#e8f4ff', wa: '#9fd8ff', wt: '#e1f4ff', wd: '#79bde8'
    };
    var L = {};
    function layer(name) {
      var px = L[name] = {};
      var api = {
        p: function (x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < 120 && y >= 0 && y < 150) px[x + ',' + y] = C[c] || c; },
        h: function (x0, x1, y, c) { for (var x = x0; x <= x1; x++) api.p(x, y, c); },
        v: function (x, y0, y1, c) { for (var y = y0; y <= y1; y++) api.p(x, y, c); },
        r: function (x0, y0, x1, y1, c) { for (var y = y0; y <= y1; y++) api.h(x0, x1, y, c); },
        row: function (x0, y, cols) { cols.forEach(function (c, i) { if (c) api.p(x0 + i, y, c); }); },
        disc: function (cx, cy, r, c) { for (var y = -r; y <= r; y++) for (var x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) api.p(cx + x, cy + y, c); }
      };
      return api;
    }
    // A round thing's shading, across its width: dark edges, a highlight left of the middle
    function shade(w, c) { // c: [edge, dark, mid, light, highlight]
      var out = [];
      for (var i = 0; i < w; i++) {
        var t = i / (w - 1);
        out.push(i === 0 || i === w - 1 ? c[0] : t < 0.18 ? c[2] : t < 0.42 ? c[4] : t < 0.6 ? c[3] : t < 0.82 ? c[2] : c[1]);
      }
      return out;
    }
    var CHROME = ['m5', 'm4', 'm2', 'm1', 'm0'], BRASS = ['a4', 'a3', 'a2', 'a1', 'a0'], ENAMEL = ['e4', 'e3', 'e2', 'e1', 'e0'];
    var g;

    // the bench, and the tripod's back leg (it stands behind the burner)
    g = layer('bench');
    g.h(0, 119, 140, 'b0'); g.r(0, 141, 119, 149, 'b1'); g.h(0, 119, 141, 'b2');
    for (var bx = 6; bx < 120; bx += 30) g.h(bx, bx + 9, 145, 'b2');
    g = layer('tripodBack');
    g.v(56, 61, 139, 'm4'); g.v(57, 61, 139, 'm3');

    // the heatproof mat, speckled
    g = layer('heatmat');
    g.h(20, 99, 135, 't0'); g.r(20, 136, 99, 138, 't1'); g.h(20, 99, 139, 't3');
    g.p(20, 136, 't2'); g.p(99, 136, 't2');
    for (var sx = 23; sx < 98; sx += 5) { g.p(sx, 137, 't2'); g.p(sx + 2, 136 + ((sx / 5) % 2 ? 2 : 0), 't2'); }

    // the gas tap, on the bench at the right, with its nozzle low down; its lever is up (off)
    // or along the pipe (on)
    g = layer('tap');
    g.r(104, 138, 117, 139, 'b0'); g.h(104, 117, 138, 'm2');
    for (var ty = 112; ty <= 137; ty++) g.row(108, ty, shade(6, BRASS));
    for (var ty2 = 120; ty2 <= 126; ty2++) g.row(106, ty2, shade(10, BRASS));
    g.h(106, 115, 127, 'a4');
    g.r(104, 128, 108, 134, 'a3'); g.v(104, 128, 134, 'a4'); g.h(104, 108, 128, 'a1');
    for (var nx = 96; nx <= 104; nx++) { g.p(nx, 130, 'm1'); g.p(nx, 131, 'm0'); g.p(nx, 132, 'm2'); g.p(nx, 133, 'm4'); }
    g.v(97, 129, 134, 'm3'); g.v(100, 129, 134, 'm3');
    g.r(108, 108, 113, 111, 'a3'); g.h(108, 113, 108, 'a1');
    // The lever turns on a round red hub. Off, it lies sideways, at a right angle to the gas flow;
    // on, it points out of the screen at you, so all you see is its round end.
    function hub(lyr) {
      [[108, 105, '. r2 r2 r2 r2 .'],
        [107, 106, 'r2 r0 r0 r1 r1 r1 r2 .'],
        [107, 107, 'r2 r0 r1 r1 r1 r1 r2 r3'],
        [107, 108, 'r2 r1 r1 r2 r2 r1 r2 r3'],
        [107, 109, 'r2 r1 r1 r2 r2 r1 r2 r3'],
        [107, 110, 'r2 r1 r1 r1 r1 r1 r2 r3'],
        [107, 111, '. r2 r1 r1 r1 r2 r3 .'],
        [108, 112, '. r3 r3 r3 r3 .'],
        [109, 113, 'a4 a4 a4 a4']].forEach(function (r) { lyr.row(r[0], r[1], r[2].split(' ').map(function (c) { return c === '.' ? null : c; })); });
    }
    g = layer('leverOff');
    g.h(99, 106, 106, 'r2');
    g.v(98, 107, 110, 'r2'); g.h(99, 106, 107, 'r0'); g.r(99, 108, 106, 110, 'r1'); g.p(99, 108, 'r0');
    g.h(99, 106, 111, 'r3');
    hub(g);
    g = layer('leverOn');
    hub(g);

    // the gas hose: from the burner's inlet, drooping onto the mat, to the tap's nozzle
    g = layer('hose');
    var path = [];
    for (var i = 0; i <= 40; i++) {
      var t = i / 40, u = 1 - t;
      path.push([u * u * u * 77 + 3 * u * u * t * 87 + 3 * u * t * t * 86 + t * t * t * 94, u * u * u * 122.5 + 3 * u * u * t * 122.5 + 3 * u * t * t * 131.5 + t * t * t * 131.5]);
    }
    path.push([95, 131.5], [96, 131.5], [97, 131.5], [98, 131.5]);
    path.forEach(function (q) { g.disc(q[0], q[1], 2.6, 'h3'); });
    path.forEach(function (q) { g.disc(q[0], q[1], 1.7, 'h2'); });
    path.forEach(function (q) { g.disc(q[0] - 0.4, q[1] - 0.6, 1, 'h1'); });
    path.forEach(function (q) { g.p(q[0], q[1] - 2, 'h0'); });

    // the burner: a heavy round base (a raised middle and a wide skirt)...
    g = layer('base');
    [[48, 122, 17], [46, 123, 21], [45, 124, 23], [43, 125, 27], [40, 126, 33]].forEach(function (r) { g.row(r[0], r[1], shade(r[2], ENAMEL)); });
    g.h(38, 74, 127, 'e0');
    for (var by = 128; by <= 132; by++) g.row(36, by, shade(41, ['e4', 'e3', 'e2', 'e1', 'e1']));
    g.h(37, 75, 133, 'e3'); g.h(38, 74, 134, 'e4');
    // ...the gas inlet, a ribbed nozzle the hose pushes onto...
    g = layer('inlet');
    for (var ix = 62; ix <= 79; ix++) { g.p(ix, 121, 'm2'); g.p(ix, 122, 'm0'); g.p(ix, 123, 'm1'); g.p(ix, 124, 'm4'); }
    [72, 75, 78].forEach(function (x) { g.v(x, 120, 125, 'm3'); g.p(x, 120, 'm2'); });
    // ...the barrel, a chrome tube, screwed into the base with a nut...
    g = layer('barrel');
    for (var y2 = 77; y2 <= 121; y2++) g.row(52, y2, shade(8, CHROME));
    g.row(52, 76, ['m5', 'm3', 'm3', 'm3', 'm3', 'm3', 'm3', 'm5']); g.h(53, 58, 77, 'm4');
    for (var ny = 117; ny <= 121; ny++) g.row(50, ny, shade(12, CHROME));
    g.h(50, 61, 117, 'm1'); g.h(50, 61, 121, 'm4'); g.v(53, 118, 120, 'm3'); g.v(58, 118, 120, 'm3');
    // ...and the collar, a brass sleeve with grip ridges. Turning it opens or closes the air hole.
    g = layer('collar');
    for (var cy = 104; cy <= 115; cy++) g.row(50, cy, shade(12, BRASS));
    g.row(50, 104, ['a4', 'a3', 'a2', 'a2', 'a1', 'a1', 'a2', 'a2', 'a2', 'a3', 'a3', 'a4']);
    g.h(51, 60, 105, 'a3'); g.h(51, 60, 114, 'a3'); g.h(50, 61, 115, 'a4');
    for (var rx = 51; rx <= 60; rx += 2) { g.p(rx, 106, 'a4'); g.p(rx, 113, 'a4'); }
    // The air hole: the collar's hole lines up with the barrel's (open), half does, or is
    // turned round to the side (closed)
    g = layer('holeOpen');
    g.r(54, 108, 57, 111, 'hole'); g.h(54, 57, 112, 'a0'); g.v(58, 108, 111, 'a1'); g.h(54, 57, 107, 'a4'); g.p(55, 109, 'e4');
    g = layer('holeHalf');
    g.r(54, 108, 55, 111, 'hole'); g.h(54, 55, 112, 'a0'); g.h(54, 57, 107, 'a4'); g.r(56, 108, 57, 111, 'a3'); g.v(58, 108, 111, 'a1');
    g = layer('holeClosed');
    g.v(50, 108, 111, 'hole'); g.v(51, 108, 111, 'a4'); g.p(52, 108, 'a3'); g.p(52, 111, 'a3');
    // Air being drawn in through the hole: three arrows when it's open, one when it's half open
    function arrow(lyr, ax, ay) {
      lyr.r(ax, ay, ax + 6, ay + 1, 'bd');
      lyr.r(ax + 5, ay - 2, ax + 6, ay - 1, 'bd'); lyr.r(ax + 5, ay + 2, ax + 6, ay + 3, 'bd'); lyr.r(ax + 7, ay, ax + 8, ay + 1, 'bd');
    }
    g = layer('airOpen'); arrow(g, 34, 106); arrow(g, 40, 110); arrow(g, 34, 114);
    g = layer('airHalf'); arrow(g, 40, 110);

    // the flames, three frames each so they flicker. A flame is rows from the top of the barrel
    // (y 75) up: each row's half-width and how far it sways.
    function flame(name, rows, paint) {
      for (var f = 0; f < 3; f++) {
        var fl = layer(name + f), rs = rows(f);
        rs.forEach(function (r, i) {
          var hw = r[0], cx = 56 + r[1];
          if (hw <= 0) return;
          var x0 = Math.round(cx - hw), x1 = Math.round(cx + hw) - 1;
          for (var x = x0; x <= x1; x++) fl.p(x, 75 - i, paint(x - x0, x1 - x0, i, rs.length));
        });
      }
    }
    function shapeRows(n, widest, maxHw, baseHw, tip, sway, f, wave) {
      var out = [];
      for (var i = 0; i < n; i++) {
        var t = i / (n - 1);
        var hw = t < widest ? baseHw + (maxHw - baseHw) * Math.sin(t / widest * Math.PI / 2) : maxHw * Math.pow(Math.cos((t - widest) / (1 - widest) * Math.PI / 2), tip);
        out.push([Math.max(0, hw), sway * Math.sin(f * 2.1 + t * wave) * t * t]);
      }
      return out;
    }
    // the safety flame: big, floppy and bright, with a little blue at its base
    flame('flClosed', function (f) { return shapeRows([44, 41, 46][f], 0.3, 8.5, 4, 0.9, 4.5, f, 5); }, function (i, w, row, n) {
      var t = row / n;
      if (row < 3 && i > 1 && i < w - 1) return 'bl';
      if (i === 0 || i === w) return 'o';
      if (i === 1 || i === w - 1) return t > 0.6 ? 'o' : 'y';
      if (t < 0.5 && i > 2 && i < w - 2) return t > 0.08 && t < 0.3 && i > 4 && i < w - 4 ? 'w' : 'x';
      return 'y';
    });
    // half open: purple-blue, with a blue cone and a yellow tip
    flame('flHalf', function (f) { return shapeRows([33, 31, 34][f], 0.28, 6.5, 4, 1, 2.2, f, 4); }, function (i, w, row, n) {
      var t = row / n, edge = i === 0 || i === w;
      if (t > 0.82) return edge ? 'o' : 'y';
      if (edge) return 'v1';
      var cone = Math.max(0, 3 * (1 - row / (n * 0.45)));
      return row < n * 0.45 && Math.abs(i - w / 2) <= cone ? 'bl' : 'v2';
    });
    // open: the roaring blue flame, pale and hard to see, with a dark inner cone (its tip at y 62)
    flame('flOpen', function (f) { return shapeRows([29, 28, 30][f], 0.22, 6, 4, 1.1, 0.8, f, 3); }, function (i, w, row, n) {
      var d = Math.abs(i - w / 2), cone = row <= 13 ? 3.5 * (1 - row / 14) + 0.2 : -1;
      if (d <= cone) return d > cone - 1 ? 'bl' : 'bd';
      if (i === 0 || i === w) return 'bl';
      return row > n - 6 ? 'bcc' : 'bc';
    });

    // a lit match: held beside the burner, then just above the top of the barrel
    function match(lyr, x0, y0, x1, y1) { // from the hand end to the head
      var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (var i = 0; i <= n; i++) { var mx = x0 + (x1 - x0) * i / n, my = y0 + (y1 - y0) * i / n; lyr.p(mx, my, '#e8c48a'); lyr.p(mx, my + 1, '#b8915a'); }
      lyr.r(x1 - 1, y1 - 1, x1 + 1, y1 + 1, 'r2'); lyr.p(x1, y1 - 1, 'r1');
      lyr.r(x1 - 2, y1 - 7, x1 + 1, y1 - 2, 'o'); lyr.r(x1 - 1, y1 - 8, x1, y1 - 3, 'y'); lyr.p(x1 - 1, y1 - 9, 'o'); lyr.r(x1 - 1, y1 - 5, x1, y1 - 3, 'x');
    }
    match(layer('matchSide'), 94, 99, 77, 90);
    match(layer('matchUp'), 78, 84, 59, 72);
    // safety glasses, for the first lighting step
    g = layer('goggles');
    g.h(19, 41, 29, 'e2');
    [[21, 'bc'], [31, 'bc']].forEach(function (l) {
      g.r(l[0], 26, l[0] + 8, 32, 'k'); g.r(l[0] + 1, 27, l[0] + 7, 31, l[1]); g.p(l[0] + 2, 28, 'w'); g.p(l[0] + 3, 28, 'w'); g.p(l[0] + 2, 29, 'w');
    });

    // the tripod, the gauze mat (wire, with a white middle) and a beaker of water
    g = layer('tripod');
    for (var y3 = 61; y3 <= 139; y3++) {
      var k = (y3 - 61) / 78, lx = Math.round(30 - 8 * k), rx2 = Math.round(82 + 8 * k);
      g.p(lx, y3, 'm4'); g.p(lx + 1, y3, 'm2'); g.p(rx2, y3, 'm2'); g.p(rx2 + 1, y3, 'm4');
    }
    g.r(26, 58, 86, 60, 'm3'); g.h(26, 86, 58, 'm1'); g.h(26, 86, 60, 'm5');
    g = layer('gauze');
    for (var gx = 23; gx <= 89; gx++) { g.p(gx, 55, gx % 2 ? 'm1' : 'm3'); g.p(gx, 56, gx % 2 ? 'm4' : 'm1'); g.p(gx, 57, 'm4'); }
    g.r(40, 55, 72, 56, '#f4f2ec'); g.h(40, 72, 57, '#c9c4b8');
    [44, 49, 55, 61, 67].forEach(function (x) { g.p(x, 55, '#d8d3c6'); g.p(x + 2, 56, '#d8d3c6'); });
    g = layer('water');
    g.r(42, 31, 70, 53, 'wa'); g.h(42, 70, 31, 'wt'); g.h(42, 70, 53, 'wd'); g.v(42, 32, 52, 'wt');
    g = layer('glass');
    g.p(39, 17, 'gl'); g.p(40, 18, 'gl'); g.v(41, 19, 53, 'gl'); g.v(71, 18, 53, 'gl'); g.h(40, 72, 54, 'gl');
    g.v(42, 20, 52, 'gh'); g.v(43, 22, 40, 'gh');
    [24, 30, 36, 42, 48].forEach(function (y, n) { g.h(n % 2 ? 66 : 64, 69, y, 'gl'); });
    g = layer('bubbles0'); [[47, 49], [53, 41], [61, 46], [66, 37], [50, 35]].forEach(function (b) { g.p(b[0], b[1], 'w'); });
    g = layer('bubbles1'); [[48, 45], [53, 37], [60, 50], [65, 33], [57, 42]].forEach(function (b) { g.p(b[0], b[1], 'w'); });
    g = layer('steam');
    [[47, 10], [55, 6], [63, 11]].forEach(function (s) { g.v(s[0], s[1], s[1] + 3, 'w'); g.v(s[0] + 1, s[1] - 2, s[1], 'w'); g.v(s[0] - 1, s[1] + 4, s[1] + 5, 'w'); });
    g = layer('soot'); // on the bottom of the beaker and the gauze mat
    g.h(40, 72, 54, 'k'); g.h(43, 50, 55, '#3a3550'); g.h(56, 68, 55, '#3a3550'); g.h(47, 64, 56, '#5a5560');

    // Runs of one colour become one rectangle, and runs that match the row above join it
    benchCache = {};
    Object.keys(L).forEach(function (name) {
      var px = L[name], rows = {}, runs = [];
      Object.keys(px).forEach(function (key) { var p = key.split(','); (rows[p[1]] = rows[p[1]] || []).push([+p[0], px[key]]); });
      Object.keys(rows).map(Number).sort(function (a, b) { return a - b; }).forEach(function (y) {
        var r = rows[y].sort(function (a, b) { return a[0] - b[0]; });
        for (var i = 0; i < r.length;) {
          var j = i;
          while (j + 1 < r.length && r[j + 1][0] === r[j][0] + 1 && r[j + 1][1] === r[i][1]) j++;
          runs.push([r[i][0], y, r[j][0] - r[i][0] + 1, 1, r[i][1]]);
          i = j + 1;
        }
      });
      var open = {}, out = [];
      runs.forEach(function (rn) {
        var key = rn[0] + '|' + rn[2] + '|' + rn[4], up = open[key];
        if (up && up[1] + up[3] === rn[1]) up[3]++;
        else { open[key] = rn; out.push(rn); }
      });
      benchCache[name] = out;
    });
    return benchCache;
  }

  //   o.mode  'build'  Rig Builder: an empty bench; show(id) puts each piece on it
  //           'parts'  Bunsen Blueprint: the burner close up, with its parts lettered (o.parts)
  //           'light'  lighting it: act(id) acts out each step
  //           'flame'  Flame Control: a lit burner; air(state) turns the collar, rig(true)
  //                    pulls back to show the tripod, gauze mat and beaker
  function labArt(o) {
    var L = benchLayers(), mode = o.mode, n = ++labArts, view = VIEW[{ build: 'bench', parts: 'parts' }[mode] || 'burner'];
    var wrap = el('div', 'lab-art is-' + mode);
    var svg = wrap.appendChild(svgEl('svg', { viewBox: view.join(' '), 'shape-rendering': 'crispEdges', role: 'img', 'aria-label': o.alt || '' }));
    // the wall: pale tiles
    box(svg, 0, 0, 120, 140, '#cfd3f0');
    for (var gy = 7; gy < 140; gy += 16) box(svg, 0, gy, 120, 1, '#c2c7e9');
    for (var row = 0; row < 9; row++) for (var gx = (row % 2) * 12; gx < 120; gx += 24) box(svg, gx, row * 16 + 8, 1, 15, '#c2c7e9');
    var clip = 'la-clip-' + n;
    box(svgEl('clipPath', { id: clip }, svg), 0, 58, 120, 92);
    function paint(parent, name) { L[name].forEach(function (r) { box(parent, r[0], r[1], r[2], r[3], r[4]); }); }
    function grp(cls, names, parent) {
      var g = svgEl('g', cls ? { 'class': cls } : {}, parent || svg);
      names.forEach(function (nm) { paint(g, nm); });
      return g;
    }
    var G = {};
    G.tripodBack = grp('', ['tripodBack']);
    grp('', ['bench']);
    G.goggles = grp('la-goggles', ['goggles']);
    svgEl('text', { x: 43, y: 31.5, 'class': 'la-name is-on' }, G.goggles).textContent = 'GOGGLES ON';
    G.heatmat = grp('', ['heatmat']);
    grp('', ['tap']); grp('la-lever-off', ['leverOff']); grp('la-lever-on', ['leverOn']);
    var bun = G.bunsen = svgEl('g', {}, svg);
    grp('', ['base', 'inlet'], bun);
    G.hose = grp('', ['hose'], bun);
    grp('', ['barrel'], bun);
    G.collar = grp('la-collar', ['collar'], bun);
    ['open', 'half', 'closed'].forEach(function (s) { grp('la-hole la-hole-' + s, ['hole' + s[0].toUpperCase() + s.slice(1)], G.collar); });
    grp('la-air la-air-open', ['airOpen'], bun); grp('la-air la-air-half', ['airHalf'], bun);
    var fl = svgEl('g', { 'class': 'la-flames' }, svg);
    ['closed', 'half', 'open'].forEach(function (s) {
      var f = svgEl('g', { 'class': 'fl fl-' + s }, fl);
      [0, 1, 2].forEach(function (k) { grp('fr fr' + k, ['fl' + s[0].toUpperCase() + s.slice(1) + k], f); });
    });
    G.matchSide = grp('', ['matchSide']); G.matchUp = grp('', ['matchUp']);
    G.tripod = grp('', ['tripod']); G.gauze = grp('', ['gauze']);
    var bk = G.beaker = svgEl('g', {}, svg);
    var steam = grp('la-steam', ['steam'], bk);
    grp('', ['water'], bk);
    var bubbles = grp('la-bubbles', [], bk);
    grp('fr fr0', ['bubbles0'], bubbles); grp('fr fr1', ['bubbles1'], bubbles);
    grp('', ['glass'], bk);
    var soot = grp('', ['soot'], bk);
    var spotLayer = svgEl('g', { 'class': 'la-spots' }, svg);
    function hide(id) { G[id].style.display = 'none'; }
    function show(id) { G[id].style.display = ''; replay(G[id], 'la-drop'); }
    // Bunsen Blueprint: a letter on each part, with a line to it
    var marks = {};
    (o.parts || []).forEach(function (p, i) {
      var at = PART_AT[p.id], m = svgEl('g', { 'class': 'la-mark' }, svg), right = at.bx > 60;
      svgEl('line', { x1: at.bx + (right && at.x < at.bx ? 0 : 7), y1: at.by + 3.5, x2: at.x, y2: at.y, 'shape-rendering': 'auto' }, m);
      box(m, at.bx, at.by, 7, 7, '#ffffff', 'la-tag');
      svgEl('text', { x: at.bx + 3.5, y: at.by + 5.8, 'text-anchor': 'middle', 'class': 'la-letter' }, m).textContent = 'ABCDEFGH'[i];
      svgEl('text', { x: right ? at.bx + 9 : at.bx - 2, y: at.by + 5.6, 'text-anchor': right ? 'start' : 'end', 'class': 'la-name' }, m).textContent = p.name;
      marks[p.id] = m;
    });
    // What's on the bench to start with
    soot.setAttribute('opacity', 0);
    steam.setAttribute('opacity', 0);
    bubbles.style.display = 'none';
    ['goggles', 'matchSide', 'matchUp'].forEach(hide);
    if (mode !== 'flame' || !o.rig) ['tripodBack', 'tripod', 'gauze', 'beaker'].forEach(hide);
    if (mode === 'build') ['heatmat', 'bunsen'].forEach(hide);
    if (mode === 'light') ['heatmat', 'bunsen', 'hose'].forEach(hide);
    wrap.setAttribute('data-hole', mode === 'build' ? 'closed' : 'open');
    wrap.setAttribute('data-gas', 'off');
    // Pull back (or zoom in) a pixel at a time
    var cam = view.slice(), camTimer = null;
    function camera(to) {
      clearInterval(camTimer);
      var from = cam.slice(), k = 0;
      camTimer = setInterval(function () {
        k++;
        cam = from.map(function (v, i) { return Math.round(v + (to[i] - v) * k / 8); });
        svg.setAttribute('viewBox', cam.join(' '));
        if (k >= 8) clearInterval(camTimer);
      }, 45);
    }
    var api = {
      node: wrap,
      describe: function (t) { svg.setAttribute('aria-label', t); },
      show: function (id) {
        if (id === 'tripod') G.tripodBack.style.display = '';
        if (G[id]) show(id);
      },
      // Flame Control: the collar, and the flame it makes
      air: function (a) {
        wrap.setAttribute('data-air', a);
        wrap.setAttribute('data-hole', a);
        wrap.setAttribute('data-gas', 'on');
      },
      // Lighting it, a step at a time
      act: function (id) {
        if (id === 'goggles') show('goggles');
        else if (id === 'mat') { show('heatmat'); show('bunsen'); }
        else if (id === 'hose') show('hose');
        else if (id === 'collar') { wrap.setAttribute('data-hole', 'closed'); replay(G.collar, 'la-turn'); }
        else if (id === 'match') show('matchSide');
        else if (id === 'hold') { hide('matchSide'); show('matchUp'); }
        else if (id === 'gas') {
          wrap.setAttribute('data-gas', 'on');
          wrap.setAttribute('data-air', 'closed');
          replay(fl, 'la-whoomp');
          setTimeout(function () { hide('matchUp'); }, 900);
        }
      },
      rig: function (on) {
        ['tripodBack', 'tripod', 'gauze', 'beaker'].forEach(on ? show : hide);
        if (on) fl.setAttribute('clip-path', 'url(#' + clip + ')'); else fl.removeAttribute('clip-path');
        camera(VIEW[on ? 'heat' : 'burner']);
      },
      soot: function (f) { soot.setAttribute('opacity', f.toFixed(2)); },
      warm: function (f) {
        steam.setAttribute('opacity', Math.max(0, Math.min(1, (f - 0.4) / 0.6)).toFixed(2));
        bubbles.style.display = f > 0.6 ? '' : 'none';
      },
      point: function (id) { Object.keys(marks).forEach(function (k) { marks[k].classList.toggle('is-now', k === id); }); },
      name: function (id) { if (marks[id]) marks[id].classList.add('is-named'); },
      // Numbered markers by the flame, one for each choice (ids in order), or none
      spots: function (ids) {
        spotLayer.textContent = '';
        if (!ids) return;
        var order = ids.slice().sort(function (a, b) { return SPOT_Y[a] - SPOT_Y[b]; });
        ids.forEach(function (id, i) {
          var by = 42 + order.indexOf(id) * 10, m = svgEl('g', { 'class': 'la-mark is-spot' }, spotLayer);
          svgEl('line', { x1: 74, y1: by + 3.5, x2: 57, y2: SPOT_Y[id] + 0.5, 'shape-rendering': 'auto' }, m);
          box(m, 56, SPOT_Y[id], 2, 1, '#ff5fa8');
          box(m, 74, by, 7, 7, '#ffffff', 'la-tag');
          svgEl('text', { x: 77.5, y: by + 5.8, 'text-anchor': 'middle', 'class': 'la-letter' }, m).textContent = String(i + 1);
        });
      }
    };
    if (mode === 'flame' && o.air) api.air(o.air);
    return api;
  }

  // ---------- scientific diagrams: pencil lines on paper ----------
  // Each piece of equipment is a 2D symbol made of lines ([x, y] points). A diagram is a list of
  // lines, shaded areas (only in the "wrong" diagrams) and labels, drawn on a 220 x 150 sheet.
  function ellPts(cx, cy, rx, ry, a0, a1, n) {
    var p = [];
    for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
    return p;
  }
  function quadPts(a, b, c, n) {
    var p = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n, u = 1 - t;
      p.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]);
    }
    return p;
  }
  var SYM = {
    beaker: function (L, cx, by, w, h, o) {
      var x0 = cx - w / 2, x1 = cx + w / 2, y0 = by - h, wy = by - (o.water || 0);
      if (o.three) {
        L.lines.push(ellPts(cx, y0, w / 2, 3.5, 0, 2 * Math.PI, 32), [[x0, y0], [x0, by]], [[x1, y0], [x1, by]], ellPts(cx, by, w / 2, 3.5, 0, Math.PI, 16));
        if (o.water) L.lines.push(ellPts(cx, wy, w / 2, 3.5, 0, Math.PI, 16));
      } else {
        L.lines.push([[x0 - 3, y0 - 2], [x0, y0 + 1], [x0, by], [x1, by], [x1, y0]]);
        if (o.water) L.lines.push([[x0, wy], [x1, wy]]);
      }
      if (o.shade && o.water) L.shade.push([[x0, wy], [x1, wy], [x1, by], [x0, by]]);
    },
    flask: function (L, cx, by, w, h, o) {
      var nw = o.neck / 2, y0 = by - h, sy = y0 + o.neckH;
      L.lines.push([[cx - nw - 2, y0 - 1], [cx - nw, y0 + 1], [cx - nw, sy], [cx - w / 2, by], [cx + w / 2, by], [cx + nw, sy], [cx + nw, y0 + 1], [cx + nw + 2, y0 - 1]]);
      if (o.water) {
        var wy = by - o.water, hx = nw + (w / 2 - nw) * (wy - sy) / (by - sy);
        L.lines.push([[cx - hx, wy], [cx + hx, wy]]);
      }
    },
    testtube: function (L, cx, top, by, w) {
      var r = w / 2;
      L.lines.push([[cx - r - 2, top - 1], [cx - r, top + 1]].concat(ellPts(cx, by - r, r, r, Math.PI, 0, 12)).concat([[cx + r, top + 1], [cx + r + 2, top - 1]]));
    },
    basin: function (L, cx, rimY, by, w, o) {
      var x0 = cx - w / 2, x1 = cx + w / 2, cy = 2 * by - rimY;
      L.lines.push([[x0 - 4, rimY - 2]].concat(quadPts([x0, rimY], [cx, cy], [x1, rimY], 20)));
      if (o.water) { // the curve is rimY + 2t(1-t)(cy - rimY), so find t where it reaches the water line
        var k = (o.water - rimY) / (2 * (cy - rimY)), t = (1 - Math.sqrt(1 - 4 * k)) / 2;
        L.lines.push([[x0 + w * t, o.water], [x1 - w * t, o.water]]);
      }
    },
    tripod: function (L, cx, top, by, w) {
      L.lines.push([[cx - w / 2, top], [cx + w / 2, top]], [[cx - w / 2 + 4, top], [cx - w / 2 - 4, by]], [[cx + w / 2 - 4, top], [cx + w / 2 + 4, by]]);
    },
    gauze: function (L, cx, y, w) {
      L.lines.push([[cx - w / 2, y], [cx + w / 2, y], [cx + w / 2, y - 2.5], [cx - w / 2, y - 2.5], [cx - w / 2, y]]);
    },
    bunsen: function (L, cx, by, h, o) {
      var t = by - h;
      L.lines.push([[cx - 14, by], [cx - 14, by - 4], [cx + 14, by - 4], [cx + 14, by], [cx - 14, by]]);
      L.lines.push([[cx - 4, by - 4], [cx - 4, by - 9]], [[cx - 4, by - 14], [cx - 4, t]], [[cx + 4, by - 4], [cx + 4, t]]);
      if (o.flame) {
        L.lines.push(quadPts([cx - 4, t], [cx - 6, t - 10], [cx, t - 16], 10).concat(quadPts([cx, t - 16], [cx + 6, t - 10], [cx + 4, t], 10).slice(1)));
        L.lines.push([[cx - 2.5, t], [cx, t - 7], [cx + 2.5, t]]);
      }
      if (o.shade) L.shade.push([[cx - 4, t], [cx + 4, t], [cx + 4, by - 4], [cx - 4, by - 4]]);
    },
    mat: function (L, cx, by, w) {
      L.lines.push([[cx - w / 2, by], [cx - w / 2, by - 4], [cx + w / 2, by - 4], [cx + w / 2, by], [cx - w / 2, by]]);
    },
    funnel: function (L, cx, rimY, w, coneH, stemTo, o) {
      L.lines.push([[cx - w / 2, rimY], [cx - 3, rimY + coneH], [cx - 3, stemTo]], [[cx + w / 2, rimY], [cx + 3, rimY + coneH], [cx + 3, stemTo]]);
      if (o.paper) L.lines.push([[cx - w / 2 + 5, rimY + 1], [cx, rimY + coneH - 5], [cx + w / 2 - 5, rimY + 1]]); // just inside the cone
    },
    thermometer: function (L, cx, top, by) {
      L.lines.push(ellPts(cx, top + 2, 2, 2, Math.PI, 2 * Math.PI, 6), [[cx - 2, top + 2], [cx - 2, by - 7.5]], [[cx + 2, top + 2], [cx + 2, by - 7.5]],
        ellPts(cx, by - 4, 4, 4, -Math.PI / 3, 4 * Math.PI / 3, 24), [[cx, by - 7], [cx, top + 20]]);
    },
    cylinder: function (L, cx, top, by, w) {
      var x0 = cx - w / 2, x1 = cx + w / 2;
      L.lines.push([[x0 - 2, top - 1], [x0, top + 1], [x0, by - 3], [x1, by - 3], [x1, top]]);
      L.lines.push([[x0 - 5, by], [x0 - 5, by - 3], [x1 + 5, by - 3], [x1 + 5, by], [x0 - 5, by]]);
      for (var y = top + 6, k = 0; y < by - 6; y += 4, k++) L.lines.push([[x1 - (k % 2 ? 2.5 : 5), y], [x1, y]]);
    }
  };
  // Sand in the filter paper: little circles
  function sand(L, pts) { pts.forEach(function (p) { L.lines.push(ellPts(p[0], p[1], 1.3, 1.3, 0, 2 * Math.PI, 8)); }); }

  // Where label lines start: the left and right edges of the drawing
  var LAB_L = 56, LAB_R = 164;
  var HEAT_LABELS = [
    { t: 'beaker', side: 'r', ax: 132, ay: 44, ly: 40 },
    { t: 'water', side: 'r', ax: 122, ay: 68, ly: 62 },
    { t: 'gauze mat', side: 'r', ax: 142, ay: 82.7, ly: 84 },
    { t: 'tripod', side: 'r', ax: 138, ay: 110, ly: 106 },
    { t: 'Bunsen burner', side: 'l', ax: 106, ay: 120, ly: 120 },
    { t: 'heatproof mat', side: 'l', ax: 64, ay: 138, ly: 140 }
  ];
  // The filtering set-up's label slots (down the right) and the point each label's line goes to
  var FILTER_SLOTS = [30, 54, 78, 104, 130];
  var FILTER_AT = { funnel: [135.2, 48], filter: [126.4, 52], sand: [113, 62], flask: [127.6, 110], water: [122, 132] };
  var FILTER_LABELS = [['Funnel', 'funnel'], ['Filter paper', 'filter'], ['Sand', 'sand'], ['Conical flask', 'flask'], ['Water', 'water']];

  function heatSetup(o, vessel) {
    var L = { lines: [], shade: [], labels: [] };
    SYM.mat(L, 110, 140, 100);
    SYM.bunsen(L, 110, 136, 32, { flame: true, shade: o.shadeBunsen });
    SYM.tripod(L, 110, 84, 136, 56);
    SYM.gauze(L, 110, 84, 64);
    if (vessel === 'basin') SYM.basin(L, 110, 66, 81.5, 60, { water: 71 });
    else SYM.beaker(L, 110, 81.5, 44, 46, { water: 26, three: o.three, shade: o.shadeWater });
    if (o.labels) L.labels = HEAT_LABELS.map(function (lb) {
      var c = {}; Object.keys(lb).forEach(function (k) { c[k] = lb[k]; });
      if (o.cross && lb.t === 'beaker') c.ly = 62; // the beaker's and the water's lines swap, so they cross
      if (o.cross && lb.t === 'water') c.ly = 40;
      return c;
    });
    return L;
  }
  function filterSetup(o) {
    var L = { lines: [], shade: [], labels: [], pen: o.pen, wobble: o.pen };
    SYM.flask(L, 110, 140, 64, 62, { neck: 16, neckH: 12, water: 14 });
    SYM.funnel(L, 110, 40, 64, 34, 104, { paper: true });
    sand(L, [[106, 62], [110, 64], [114, 62], [108, 66.5], [112, 66.5], [104, 59], [116, 59], [110, 59.5]]);
    if (o.labels) L.labels = FILTER_LABELS.map(function (f, i) { return { t: f[0].toLowerCase(), side: 'r', ax: FILTER_AT[f[1]][0], ay: FILTER_AT[f[1]][1], ly: FILTER_SLOTS[i] }; });
    return L;
  }
  var DG = {
    heating: function (o) { return heatSetup(o, 'beaker'); },
    evaporating: function (o) { return heatSetup(o, 'basin'); },
    filtering: filterSetup,
    'heating-3d': function () { return heatSetup({ labels: true, three: true, shadeWater: true, shadeBunsen: true, cross: true }, 'beaker'); },
    'filtering-pen': function () { return filterSetup({ labels: true, pen: true }); },
    'final-a': function () { return heatSetup({ labels: true, shadeWater: true }, 'beaker'); },
    'final-b': function () { return heatSetup({ labels: true }, 'beaker'); },
    'final-c': function () { return heatSetup({ labels: true, cross: true }, 'beaker'); }
  };
  // Wobbly lines, as if drawn without a ruler (the same wobble every time)
  function wobble(p) {
    var out = [], seed = Math.round(p[0][0] * 7 + p[0][1] * 13);
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 - 0.5; }
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i], b = p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1, n = Math.max(1, Math.ceil(len / 5));
      for (var j = 0; j < n; j++) {
        var t = j / n, k = (i === 0 && j === 0) ? 0.3 : 1.7;
        out.push([a[0] + dx * t - dy / len * rnd() * k, a[1] + dy * t + dx / len * rnd() * k]);
      }
    }
    out.push(p[p.length - 1]);
    return out;
  }
  function ptsAttr(p) { return p.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '); }
  function drawLines(svg, L) {
    var ink = L.pen ? '#2a4fb0' : '#4a4760';
    svgEl('rect', { x: 0, y: 0, width: 220, height: 150, fill: '#fbfaf3' }, svg);
    var g = svgEl('g', { stroke: ink, fill: 'none', 'stroke-width': L.pen ? 1.25 : 1.05, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    L.shade.forEach(function (p) { svgEl('polygon', { points: ptsAttr(p), fill: ink, 'fill-opacity': 0.35, stroke: 'none' }, g); });
    L.lines.forEach(function (p) { svgEl('polyline', { points: ptsAttr(L.wobble ? wobble(p) : p) }, g); });
    L.labels.forEach(function (lb) {
      var lx = lb.side === 'l' ? LAB_L : LAB_R, line = [[lx, lb.ly], [lb.ax, lb.ay]];
      svgEl('polyline', { points: ptsAttr(L.wobble ? wobble(line) : line) }, g);
      svgEl('text', { x: lb.side === 'l' ? lx - 2 : lx + 2, y: lb.ly + 2.6, 'text-anchor': lb.side === 'l' ? 'end' : 'start', 'class': 'dg-label', fill: ink, stroke: 'none' }, g).textContent = lb.t;
    });
    return g;
  }
  function diagram(kind, o) {
    var fig = el('figure', 'diagram' + (o.small ? ' is-small' : ''));
    if (o.tag) fig.appendChild(el('figcaption', 'diagram-tag', o.tag));
    var svg = fig.appendChild(svgEl('svg', { viewBox: '0 0 220 150', role: 'img', 'aria-label': o.alt || '' }));
    drawLines(svg, DG[kind]({ labels: o.labels }));
    return fig;
  }
  // One symbol on its own little sheet, for Sprite to Symbol's cards
  function symbolArt(id) {
    var L = { lines: [], shade: [], labels: [] };
    ({
      beaker: function () { SYM.beaker(L, 32, 54, 32, 38, { water: 16 }); },
      flask: function () { SYM.flask(L, 32, 56, 40, 46, { neck: 12, neckH: 12, water: 12 }); },
      testtube: function () { SYM.testtube(L, 32, 8, 56, 12); },
      basin: function () { SYM.basin(L, 32, 26, 40, 50, { water: 30 }); },
      tripod: function () { SYM.tripod(L, 32, 26, 58, 46); SYM.gauze(L, 32, 26, 54); },
      bunsen: function () { SYM.bunsen(L, 32, 58, 40, {}); },
      funnel: function () { SYM.funnel(L, 32, 10, 46, 26, 58, {}); },
      thermometer: function () { SYM.thermometer(L, 32, 4, 60); },
      cylinder: function () { SYM.cylinder(L, 32, 6, 60, 14); }
    })[id]();
    var svg = svgEl('svg', { viewBox: '0 0 64 64', 'class': 'symbol-art', 'aria-hidden': 'true' });
    svgEl('rect', { x: 0, y: 0, width: 64, height: 64, fill: '#fbfaf3' }, svg);
    var g = svgEl('g', { stroke: '#4a4760', fill: 'none', 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    L.lines.forEach(function (p) { svgEl('polyline', { points: ptsAttr(p) }, g); });
    return svg;
  }

  // ---------- Rig Builder: untangle the labels (tap two to swap them) until no lines cross ----------
  function crosses(a, b, c, d) {
    function side(p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); }
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  }
  function labelPuzzle(box, L, done) {
    var fig = box.appendChild(el('figure', 'diagram label-puzzle'));
    // Zoomed in on the drawing and its labels, so the labels are big enough to tap on a phone
    var svg = fig.appendChild(svgEl('svg', { viewBox: '62 16 158 128', role: 'group', 'aria-label': 'Your diagram of the filtering set-up, with its labels down the right-hand side' }));
    drawLines(svg, DG[L.diagram]({}));
    var order = L.parts.slice(), sel = null, solved = false, lines = [], tags = [];
    function seg(i) { return [[LAB_R, FILTER_SLOTS[i]], FILTER_AT[order[i].part]]; }
    function tangles() {
      var out = [];
      for (var i = 0; i < order.length; i++) for (var j = i + 1; j < order.length; j++) {
        var a = seg(i), b = seg(j);
        if (crosses(a[0], a[1], b[0], b[1])) out.push([i, j]);
      }
      return out;
    }
    var tries = 0;
    do { order = shuffle(L.parts); tries++; } while (tangles().length < 2 && tries < 50);
    var lg = svgEl('g', { 'class': 'lp-lines' }, svg);
    FILTER_SLOTS.forEach(function (y, i) {
      lines.push(svgEl('line', { x1: LAB_R, y1: y }, lg));
      var t = svgEl('g', { 'class': 'lp-tag', tabindex: '0', role: 'button', 'aria-pressed': 'false' }, svg);
      svgEl('rect', { x: LAB_R + 1, y: y - 7.5, width: 53, height: 15 }, t);
      svgEl('text', { x: LAB_R + 4, y: y + 3 }, t);
      t.addEventListener('click', function () { pick(i); });
      t.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); } });
      tags.push(t);
    });
    var status = box.appendChild(el('p', 'lp-status'));
    status.setAttribute('aria-live', 'polite');
    var said = sayBox(box);
    function paint() {
      var bad = tangles(), hit = {};
      bad.forEach(function (p) { hit[p[0]] = hit[p[1]] = 1; });
      order.forEach(function (p, i) {
        var at = FILTER_AT[p.part];
        lines[i].setAttribute('x2', at[0]);
        lines[i].setAttribute('y2', at[1]);
        lines[i].setAttribute('class', hit[i] ? 'is-cross' : solved ? 'is-done' : '');
        tags[i].querySelector('text').textContent = p.label;
        tags[i].setAttribute('aria-pressed', sel === i ? 'true' : 'false');
        tags[i].setAttribute('aria-label', p.label + (hit[i] ? ': its line crosses another' : ''));
      });
      status.textContent = bad.length ? 'Lines that cross: ' + bad.length + (sel === null ? '. Tap a label to pick it up.' : '. Now tap the label to swap it with.') : 'No lines cross!';
      return bad.length;
    }
    function pick(i) {
      if (solved) return;
      beep(SFX.tap);
      if (sel === null) sel = i;
      else if (sel === i) sel = null;
      else {
        var t = order[sel];
        order[sel] = order[i];
        order[i] = t;
        sel = null;
      }
      if (!paint()) {
        solved = true;
        paint();
        tags.forEach(function (t) { t.setAttribute('tabindex', '-1'); t.setAttribute('aria-disabled', 'true'); });
        fig.classList.add('is-solved');
        beep(SFX.ok);
        say(said, '✓ ' + L.done, 'good');
        done();
      }
    }
    paint();
  }

  // ============================================================
  //  Sections: stage map, stars and saving
  // ============================================================
  Array.prototype.forEach.call(document.querySelectorAll('.stages'), function (root) {
    var DATA = JSON.parse(root.querySelector('[data-stages]').textContent);
    var WORLDS = JSON.parse(root.querySelector('[data-worlds]').textContent);
    var ICONS = root.getAttribute('data-icons');
    var KEY = 'sa-stages-' + root.getAttribute('data-key');
    var saved = store.get(KEY, null) || {};
    saved.stars = saved.stars || {};
    saved.text = saved.text || {};
    // The nature of science's stage 1 was Mystery Tracks: its stars carry over to Fossil Dig
    if (saved.stars.tracks && !saved.stars.fossil) { saved.stars.fossil = saved.stars.tracks; delete saved.stars.tracks; store.set(KEY, saved); }
    function save() { store.set(KEY, saved); }
    var stages = DATA.stages, secs = {}, nodes = {};
    Array.prototype.forEach.call(root.querySelectorAll('.stage[data-stage]'), function (s) { secs[s.getAttribute('data-stage')] = s; });
    var cardSec = root.querySelector('[data-card]');

    // Speaker buttons on the area's intro and each stage's intro
    function addLead(box) {
      if (!box) return;
      var words = el('div', 'lead-text');
      while (box.firstChild) words.appendChild(box.firstChild);
      box.classList.add('lead');
      box.appendChild(speaker(function () { return textOf(words); }));
      box.appendChild(words);
    }
    addLead(root.querySelector('.stages-intro'));
    Array.prototype.forEach.call(root.querySelectorAll('.stage-intro'), addLead);
    Array.prototype.forEach.call(root.querySelectorAll('.map-node'), function (a) { nodes[a.getAttribute('data-stage')] = a; });

    function starRow(n, cls) {
      var row = el('span', cls || 'star-row');
      for (var i = 0; i < 3; i++) row.appendChild(icon(ICONS, i < n ? 'star' : 'star-off', 'star-icon'));
      return row;
    }
    function cleared() { return stages.filter(function (s) { return saved.stars[s.id]; }).length; }
    function paintMap() {
      var total = 0;
      stages.forEach(function (s) {
        var n = saved.stars[s.id] || 0, node = nodes[s.id], best = secs[s.id] && secs[s.id].querySelector('[data-best]');
        total += n;
        if (node) {
          node.classList.toggle('is-cleared', n > 0);
          Array.prototype.forEach.call(node.querySelectorAll('.map-stars i'), function (st, j) { st.classList.toggle('on', j < n); });
          node.querySelector('[data-sr]').textContent = s.name + ': ' + (n ? n + ' of 3 stars' : 'not cleared yet');
        }
        if (best) {
          best.hidden = !n;
          best.textContent = '';
          if (n) { best.appendChild(document.createTextNode('Best: ')); best.appendChild(starRow(n)); best.setAttribute('aria-label', 'Best: ' + n + ' of 3 stars'); }
        }
      });
      root.querySelector('[data-total]').textContent = total;
      root.querySelector('[data-clear]').hidden = cleared() < stages.length;
      var tab = document.querySelector('[data-area-tab="' + root.id + '"]');
      if (tab) {
        tab.querySelector('[data-at-stars]').textContent = total;
        tab.classList.toggle('is-clear', cleared() === stages.length);
      }
      paintContinue();
      paintCard();
    }

    // Continue: the first stage without stars (or the clear card, once there are none left)
    var cont = root.querySelector('[data-continue]');
    function paintContinue() {
      if (!cont) return;
      var next = stages.filter(function (s) { return !saved.stars[s.id]; })[0];
      if (next) {
        var i = stages.indexOf(next);
        cont.textContent = '▶ ' + (cleared() ? 'Continue' : 'Start') + ': Stage ' + (i + 1) + ' · ' + (next.short || next.name);
        cont.href = '#' + root.id + '-' + next.id;
      } else {
        cont.textContent = 'Your clear card ▼';
        cont.href = '#' + root.id + '-card';
      }
    }

    // ---------- the clear card: locked until every stage has stars ----------
    var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var here = Object.keys(WORLDS).map(function (k) { return WORLDS[k]; }).filter(function (w) { return w.here; })[0];
    var where = 'Level ' + root.getAttribute('data-year') + (here ? ' · World ' + here.n : '') + ' · Area ' + root.getAttribute('data-area');
    var cardOpen = null, bits = {};
    function today() {
      var d = new Date();
      return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    }
    function niceDate(ymd) {
      var p = String(ymd).split('-');
      return p.length === 3 ? +p[2] + ' ' + MON[+p[1] - 1] + ' ' + p[0] : '';
    }
    function cardName() { return saved.name || 'Player 1'; }
    function paintCard() {
      if (!cardSec) return;
      var body = cardSec.querySelector('[data-card-body]'), sub = cardSec.querySelector('[data-card-sub]');
      var open = cleared() === stages.length, done = cleared(), total = 0;
      if (open && !saved.clearedOn) { saved.clearedOn = today(); save(); }
      if (open !== cardOpen) {
        cardOpen = open;
        body.textContent = '';
        bits = {};
        if (open) buildCard(body); else buildLock(body);
        sub.textContent = open ? 'Show your teacher, or save it as a picture.' : 'Clear every stage to unlock it, then show your teacher.';
      }
      if (!open) {
        bits.lockSub.textContent = 'Clear all ' + stages.length + ' stages to unlock your card. ' + done + ' of ' + stages.length + ' done.';
        Array.prototype.forEach.call(bits.pips.children, function (pip, i) { pip.classList.toggle('on', i < done); });
        return;
      }
      bits.name.textContent = cardName();
      bits.grid.textContent = '';
      stages.forEach(function (s, i) {
        var n = saved.stars[s.id] || 0, li = bits.grid.appendChild(el('li'));
        total += n;
        li.appendChild(el('span', 'cc-n', String(i + 1)));
        li.appendChild(el('span', 'cc-stage', s.short || s.name));
        li.appendChild(starRow(n, 'cc-stars'));
        li.appendChild(el('span', 'sr-only', n + ' of 3 stars'));
      });
      bits.total.textContent = total + ' of ' + stages.length * 3 + ' stars';
      bits.date.textContent = niceDate(saved.clearedOn);
    }
    function buildLock(body) {
      var lk = body.appendChild(el('div', 'card-locked'));
      lk.appendChild(icon(ICONS, 'lock', 'card-lock'));
      lk.appendChild(el('p', 'card-locked-title', 'Locked'));
      bits.lockSub = lk.appendChild(el('p', 'card-locked-sub'));
      bits.pips = lk.appendChild(el('span', 'card-pips'));
      bits.pips.setAttribute('aria-hidden', 'true');
      stages.forEach(function () { bits.pips.appendChild(el('i')); });
    }
    function buildCard(body) {
      var entry = body.appendChild(el('div', 'name-entry'));
      var lab = entry.appendChild(el('label', 'name-label', 'Enter your name'));
      var inp = entry.appendChild(el('input', 'name-input'));
      inp.id = root.id + '-name';
      lab.htmlFor = inp.id;
      inp.type = 'text';
      inp.maxLength = 20;
      inp.autocomplete = 'off';
      inp.spellcheck = false;
      inp.placeholder = 'First name';
      inp.value = saved.name || '';
      entry.appendChild(el('p', 'name-note', 'Your name stays on this device.'));
      inp.addEventListener('input', function () {
        saved.name = inp.value.trim();
        save();
        bits.name.textContent = cardName();
      });
      var card = body.appendChild(el('div', 'clear-card'));
      var top = card.appendChild(el('p', 'cc-top'));
      top.appendChild(el('span', null, 'Science Arcade'));
      top.appendChild(el('span', null, where));
      var head = card.appendChild(el('p', 'cc-clear'));
      head.appendChild(icon(ICONS, 'star', 'cc-big-star'));
      head.appendChild(el('span', null, 'Area clear'));
      head.appendChild(icon(ICONS, 'star', 'cc-big-star'));
      bits.name = card.appendChild(el('p', 'cc-name'));
      var what = card.appendChild(el('p', 'cc-what', 'cleared '));
      what.appendChild(el('b', null, DATA.title));
      bits.grid = card.appendChild(el('ol', 'cc-grid'));
      var foot = card.appendChild(el('p', 'cc-foot'));
      var tot = foot.appendChild(el('span', 'cc-total'));
      tot.appendChild(icon(ICONS, 'star', 'cc-foot-star'));
      bits.total = tot.appendChild(el('span'));
      bits.date = foot.appendChild(el('span', 'cc-date'));
      var a = actions(body);
      var pic = a.appendChild(button('Save picture', 'btn-small btn-yellow'));
      var prt = a.appendChild(button('Print', 'btn-small'));
      var all = Array.prototype.slice.call(document.querySelectorAll('.stages')), after = all[all.indexOf(root) + 1];
      if (after) {
        var on = a.appendChild(el('a', 'btn btn-small', 'Next: Area ' + after.getAttribute('data-area') + ' ▶'));
        on.href = '#' + after.id;
      }
      var said = sayBox(body);
      pic.addEventListener('click', function () { savePicture(pic, said); });
      prt.addEventListener('click', printCard);
    }

    // "Save picture": the card drawn again on a canvas, then downloaded as a PNG.
    function savePicture(btn, said) {
      btn.disabled = true;
      var fonts = document.fonts && document.fonts.load ?
        Promise.all([document.fonts.load('40px "Jersey 10"'), document.fonts.load('20px "Jersey 15"')]) : Promise.resolve();
      Promise.all([pixelArt(ICONS + 'star.svg'), pixelArt(ICONS + 'star-off.svg'), fonts]).then(function (art) {
        var cv = drawCard(art[0], art[1]);
        cv.toBlob(function (blob) {
          if (!blob) throw new Error('no picture');
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = ((saved.name ? saved.name + ' - ' : '') + DATA.title + ' clear card').replace(/[\\/:*?"<>|]+/g, '') + '.png';
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
          btn.disabled = false;
          say(said, '✓ Saved. Look in your Downloads.', 'good');
        }, 'image/png');
      }).catch(function () {
        btn.disabled = false;
        say(said, 'Couldn’t make the picture here. Take a screenshot instead.', 'bad');
      });
    }
    // An icon's pixels, read from its SVG file
    function pixelArt(url) {
      return fetch(url).then(function (r) { return r.text(); }).then(function (txt) {
        var doc = new DOMParser().parseFromString(txt, 'image/svg+xml'), vb = doc.documentElement.getAttribute('viewBox').split(/\s+/).map(Number);
        return { w: vb[2], px: Array.prototype.map.call(doc.querySelectorAll('rect'), function (r) {
          return [+r.getAttribute('x'), +r.getAttribute('y'), +r.getAttribute('width'), +r.getAttribute('height'), r.getAttribute('fill')];
        }) };
      });
    }
    function drawCard(star, starOff) {
      var W = 720, H = 470, S = 2, cv = document.createElement('canvas');
      cv.width = W * S; cv.height = H * S;
      var x = cv.getContext('2d');
      x.scale(S, S);
      var X = 40, Y = 40, CW = 640, CH = 390, mid = X + CW / 2;
      var C = { bg: '#0d0b26', shadow: '#05040f', pink: '#ff5fa8', yellow: '#ffd23f', ink: '#f5f2ff', muted: '#b3acdf', orange: '#ff9a3c' };
      var D = '"Jersey 10", "Arial Narrow", sans-serif', B = '"Jersey 15", "Trebuchet MS", sans-serif';
      function rect(c, a, b, w, h) { x.fillStyle = c; x.fillRect(a, b, w, h); }
      function art(a, px, py, size) { var k = size / a.w; a.px.forEach(function (p) { x.fillStyle = p[4]; x.fillRect(px + p[0] * k, py + p[1] * k, p[2] * k, p[3] * k); }); }
      function text(t, px, py, font, colour, align, spacing) {
        x.font = font; x.fillStyle = colour; x.textAlign = align || 'left'; x.textBaseline = 'alphabetic';
        if ('letterSpacing' in x) x.letterSpacing = (spacing || 0) + 'px';
        x.fillText(t, px, py);
      }
      function width(t, font, spacing) { x.font = font; if ('letterSpacing' in x) x.letterSpacing = (spacing || 0) + 'px'; return x.measureText(t).width; }
      rect(C.bg, 0, 0, W, H);
      // frame: pink, dark, yellow, then the card
      rect(C.shadow, X - 2, Y - 2, CW + 24, CH + 24);
      rect(C.pink, X - 12, Y - 12, CW + 24, CH + 24);
      rect(C.shadow, X - 8, Y - 8, CW + 16, CH + 16);
      rect(C.yellow, X - 4, Y - 4, CW + 8, CH + 8);
      var g = x.createLinearGradient(0, Y, 0, Y + CH);
      g.addColorStop(0, '#2a1f6e'); g.addColorStop(1, '#17123f');
      rect(g, X, Y, CW, CH);
      text('SCIENCE ARCADE', X + 24, Y + 34, '16px ' + D, C.muted, 'left', 1.6);
      text(where.toUpperCase(), X + CW - 24, Y + 34, '16px ' + D, C.muted, 'right', 1.6);
      var hw = width('AREA CLEAR', '26px ' + D, 3.5);
      text('AREA CLEAR', mid, Y + 78, '26px ' + D, C.yellow, 'center', 3.5);
      art(star, mid - hw / 2 - 34, Y + 56, 24);
      art(star, mid + hw / 2 + 10, Y + 56, 24);
      var name = cardName(), size = 62;
      while (size > 26 && width(name, size + 'px ' + D, 0) > CW - 60) size -= 2;
      text(name, mid + 3, Y + 140 + 3, size + 'px ' + D, C.pink, 'center');
      text(name, mid, Y + 140, size + 'px ' + D, C.ink, 'center');
      var w1 = width('cleared ', '21px ' + B), w2 = width(DATA.title, '28px ' + D);
      text('cleared ', mid - (w1 + w2) / 2, Y + 180, '21px ' + B, C.muted, 'left');
      text(DATA.title, mid - (w1 + w2) / 2 + w1, Y + 180, '28px ' + D, C.orange, 'left');
      var gx = X + 24, gy = Y + 200, gw = CW - 48, rows = Math.ceil(stages.length / 3);
      rect('rgba(5, 4, 15, 0.45)', gx, gy, gw, rows * 32 + 16);
      stages.forEach(function (s, i) {
        var colW = (gw - 28) / 3, col = i % 3, row = Math.floor(i / 3), cx = gx + 14 + col * colW, cy = gy + 32 + row * 32, n = saved.stars[s.id] || 0;
        var label = s.short || s.name, fs = 19;
        while (fs > 13 && width(label, fs + 'px ' + D, 0.4) > colW - 18 - 66 - 8) fs--;
        text(String(i + 1), cx, cy, '18px ' + D, C.muted, 'left');
        text(label, cx + 18, cy, fs + 'px ' + D, C.ink, 'left', 0.4);
        for (var k = 0; k < 3; k++) art(k < n ? star : starOff, cx + colW - 66 + k * 18, cy - 14, 15);
      });
      var fy = gy + rows * 32 + 16 + 44, total = 0;
      stages.forEach(function (s) { total += saved.stars[s.id] || 0; });
      art(star, X + 24, fy - 20, 22);
      text(total + ' of ' + stages.length * 3 + ' stars', X + 54, fy, '24px ' + D, C.ink, 'left', 0.6);
      text(niceDate(saved.clearedOn), X + CW - 24, fy, '21px ' + D, C.muted, 'right', 0.6);
      return cv;
    }
    // "Print": only the card goes on the page
    function printCard() { printOnly(cardSec.querySelector('.clear-card')); }

    // Sound switch (shared with the Science Bee)
    var snd = root.querySelector('[data-sound]');
    function paintSound() { snd.setAttribute('aria-pressed', soundOn ? 'true' : 'false'); }
    snd.addEventListener('click', function () { soundOn = !soundOn; store.set('sb-sound', soundOn); repaintAll(); beep(SFX.ok); });

    // Read aloud switch (only where the browser has a voice)
    var rd = root.querySelector('[data-read]');
    function paintRead() {
      root.classList.toggle('is-reading', reading);
      if (rd) rd.setAttribute('aria-pressed', reading ? 'true' : 'false');
    }
    if (rd && canSpeak) {
      rd.hidden = false;
      rd.addEventListener('click', function () {
        beep(SFX.click);
        reading = !reading;
        store.set('sa-read', reading);
        repaintAll();
        if (reading) speak('Read aloud is on. Press a speaker button to hear the words.');
        else hush();
      });
    }
    repaints.push(function () { paintSound(); paintRead(); });
    paintSound();
    paintRead();

    // Reset: stars, patch note, name and card, for this area on this device
    root.querySelector('[data-reset]').addEventListener('click', function () {
      beep(SFX.click);
      if (!window.confirm('Reset this area? This clears its stars, anything you wrote or ticked, and the name saved on this device.')) return;
      hush();
      saved = { stars: {}, text: {} };
      save();
      stages.forEach(function (s, i) { if (secs[s.id] && GAMES[s.game]) start(s, i); });
      paintMap();
    });

    // Map links glide to their stage and move keyboard focus there.
    Array.prototype.forEach.call(root.querySelectorAll('.map-node, .stage-top a, [data-continue]'), function (a) {
      a.addEventListener('click', function (e) {
        var target = document.getElementById(a.getAttribute('href').slice(1));
        if (!target) return;
        e.preventDefault();
        go(target);
      });
    });
    function go(target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      var h = target.querySelector('h2, h3');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
      if (history.replaceState) history.replaceState(null, '', '#' + target.id);
    }

    // The map lights up the stage you're looking at.
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var node = nodes[en.target.getAttribute('data-stage')];
          if (node) node.classList.toggle('is-here', en.isIntersecting);
        });
      }, { rootMargin: '-45% 0px -45% 0px' });
      Object.keys(secs).forEach(function (k) { io.observe(secs[k]); });
    }

    var playing = {};
    function start(s, idx) {
      var sec = secs[s.id], play = sec.querySelector('[data-play]');
      // A game still running from before (a timer, say) is switched off, so it can't
      // add steps to the new one or finish it.
      if (playing[s.id]) playing[s.id].dead = true;
      play.textContent = '';
      var c = {
        s: s, sec: sec, play: play, mistakes: 0, done: false, live: false,
        icons: ICONS, worlds: WORLDS, data: DATA, saved: saved, save: save, uid: root.id + '-' + s.id
      };
      playing[s.id] = c;
      c.miss = function () { c.mistakes++; };
      // A new step (a box in the stage). Steps after the first come into view, with focus
      // on their first control, so the game reads top to bottom with a keyboard too.
      c.step = function (title, cls) {
        var st = el('div', 'step' + (cls ? ' ' + cls : ''));
        if (c.dead) return st;
        play.appendChild(st);
        if (title) st.appendChild(el('h4', 'step-title', title));
        if (c.live) {
          st.classList.add('step-in');
          setTimeout(function () {
            var f = Array.prototype.filter.call(st.querySelectorAll('button:not([disabled]), textarea, input:not([disabled]), a[href], summary'), function (n) {
              return n.getClientRects().length > 0;
            })[0];
            if (f && st.contains(f)) f.focus({ preventScroll: true });
            st.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }, 40);
        }
        c.live = true;
        return st;
      };
      c.finish = function () { finish(c, idx); };
      GAMES[s.game](c);
    }

    function finish(c, idx) {
      if (c.done || c.dead) return;
      c.done = true;
      var s = c.s, n = c.mistakes === 0 ? 3 : c.mistakes <= 2 ? 2 : 1;
      var before = cleared(), prev = saved.stars[s.id] || 0;
      var st = c.step(null, 'step-end');
      if (s.note) lead(st, s.note, 'stage-note');
      if (s.myth) {
        var m = st.appendChild(el('div', 'myth pop-in'));
        m.appendChild(speaker(function () { return 'Myth alert! ' + s.myth + ' ' + m.querySelector('.myth-bust').textContent; }));
        m.appendChild(el('p', 'myth-head', 'Myth alert!'));
        m.appendChild(el('p', 'myth-says', s.myth));
        m.appendChild(para('myth-bust', s.bust));
        m.appendChild(el('p', 'myth-foot', 'Myth spotted. You’ll battle it in the Boss Rush.'));
      }
      var box = st.appendChild(el('div', 'clear'));
      box.appendChild(el('p', 'clear-title', 'Stage clear!'));
      var stars = box.appendChild(starRow(n, 'star-row clear-stars'));
      stars.setAttribute('role', 'img');
      stars.setAttribute('aria-label', n + ' of 3 stars');
      box.appendChild(el('p', 'clear-sub', c.mistakes ? c.mistakes + (c.mistakes === 1 ? ' mistake' : ' mistakes') + '. Play again with fewer for more stars.' : 'No mistakes. Perfect!'));
      if (n > prev) { saved.stars[s.id] = n; save(); }
      if (prev && n > prev) box.appendChild(el('p', 'clear-best', 'New best!'));
      voiceOver('Stage clear! ' + n + (n === 1 ? ' star.' : ' stars.') + (prev && n > prev ? ' New best!' : ''), true);
      var a = actions(box);
      var again = a.appendChild(button('Play again', 'btn-small'));
      again.addEventListener('click', function () { start(s, idx); go(c.sec); });
      var nxt = stages[idx + 1];
      var link = a.appendChild(el('a', 'btn btn-small btn-yellow', nxt ? 'Next: ' + nxt.name + ' ▼' : 'Stage map ▲'));
      link.href = '#' + (nxt ? root.id + '-' + nxt.id : root.id);
      link.addEventListener('click', function (e) { e.preventDefault(); go(nxt ? secs[nxt.id] : root); });
      paintMap();
      beep(SFX.clear);
      if (before < stages.length && cleared() === stages.length) {
        box.appendChild(el('p', 'clear-all', 'AREA CLEAR! All ' + stages.length + ' stages done.'));
        voiceOver('Area clear! Your clear card is unlocked.', true);
        if (cardSec) {
          link.classList.remove('btn-yellow');
          var toCard = a.appendChild(el('a', 'btn btn-small btn-yellow', 'Your clear card ▼'));
          toCard.href = '#' + cardSec.id;
          toCard.addEventListener('click', function (e) { e.preventDefault(); go(cardSec); });
        }
        confetti();
      } else if (n === 3) confetti();
    }

    stages.forEach(function (s, i) { if (secs[s.id] && GAMES[s.game]) start(s, i); });
    paintMap();
  });

  // ============================================================
  //  Area tabs: a page with more than one area shows one at a time
  //  (_includes/area-tabs.html). A link to anything inside an area
  //  (#y7-lab-safety-spot, say) opens that area; otherwise the page
  //  opens the area last played on this device.
  // ============================================================
  var tabBar = document.querySelector('[data-area-tabs]');
  if (tabBar) {
    var tabs = Array.prototype.slice.call(tabBar.querySelectorAll('[data-area-tab]'));
    var areas = tabs.map(function (t) { return document.getElementById(t.getAttribute('data-area-tab')); });
    var TAB_KEY = 'sa-area:' + location.pathname;
    var showArea = function (id) {
      areas.forEach(function (a) { if (a) a.hidden = a.id !== id; });
      tabs.forEach(function (t) { t.setAttribute('aria-current', t.getAttribute('data-area-tab') === id ? 'true' : 'false'); });
      store.set(TAB_KEY, id);
    };
    // The area holding the element a #link points at, if it's one of these
    var fromHash = function () {
      var id = decodeURIComponent(location.hash.slice(1)), target = id && document.getElementById(id);
      var area = target && target.closest ? target.closest('.stages') : null;
      if (!area || areas.indexOf(area) < 0) return false;
      showArea(area.id);
      // The area's own link shows its tab too; a stage's link goes straight to the stage.
      (target === area ? tabBar : target).scrollIntoView({ block: 'start' });
      return true;
    };
    if (!fromHash()) {
      var last = store.get(TAB_KEY, null), known = tabs.some(function (t) { return t.getAttribute('data-area-tab') === last; });
      showArea(known ? last : tabs[0].getAttribute('data-area-tab'));
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function (e) {
        e.preventDefault();
        hush();
        showArea(t.getAttribute('data-area-tab'));
        if (history.replaceState) history.replaceState(null, '', '#' + t.getAttribute('data-area-tab'));
      });
    });
    window.addEventListener('hashchange', function () { if (fromHash()) hush(); });
  }
})();
