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

    // ---- 1. Mystery Tracks: a beach uncovered in three parts ----
    tracks: function (c) {
      var s = c.s, scene = beach(), part = 0;
      function run() {
        var r = s.reveals[part], st = c.step(r.title);
        st.appendChild(scene.node);
        scene.show(part);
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
        cta(st, 'Uncover part ' + (part + 2) + ' ▶', function () { beep(SFX.reveal); part++; run(); });
      }
      run();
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

    // ---- 5. Spot the Hazard: tap the hazards in a pixel lab (or check spots from a list) ----
    spot: function (c) {
      var s = c.s, st = c.step(), byId = {}, found = {}, tried = {}, total = 0, got = 0, btns = {};
      s.spots.forEach(function (sp) { byId[sp.id] = sp; if (sp.hazard) total++; });
      var count = st.appendChild(el('p', 'spot-count'));
      var scene = labScene(function (id) { check(id); }, function () {
        say(said, 'Nothing there. Look for something that could cause harm.');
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
    }
  };

  // ---------- the beach for Mystery Tracks (an SVG drawn one "pixel" at a time) ----------
  // 160 x 56 pixels in three parts: x 0-55, 56-107 and 108-159. The later parts start covered.
  function beach() {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 160 56');
    svg.setAttribute('class', 'beach');
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('role', 'img');
    function g(parent, cls) { var n = document.createElementNS(NS, 'g'); if (cls) n.setAttribute('class', cls); parent.appendChild(n); return n; }
    function px(parent, x, y, w, h, fill) {
      var r = document.createElementNS(NS, 'rect');
      r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', w); r.setAttribute('height', h); r.setAttribute('fill', fill);
      parent.appendChild(r);
    }
    function stamp(parent, x, y, rows, fill) {
      rows.forEach(function (row, dy) { for (var dx = 0; dx < row.length; dx++) if (row[dx] === 'x') px(parent, x - 2 + dx, y - 2 + dy, 1, 1, fill); });
    }
    var BIRD = ['....x', '...x.', 'xxxxx', '...x.', '....x'];
    var PAW = ['.x.x.', 'x...x', '..x..', '.xxx.', '.xxx.'];
    var land = g(svg);
    px(land, 0, 0, 160, 56, '#e8c48a');
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 140; i++) px(land, Math.floor(rnd() * 160), 8 + Math.floor(rnd() * 38), 1, 1, i % 3 ? '#d9b475' : '#f3d9a6');
    for (var x = 0; x < 160; x++) {
      var dh = 6 + Math.round(2 * Math.sin(x / 9) + Math.sin(x / 4));
      px(land, x, 0, 1, dh, '#d4a35c');
      var wy = 48 + Math.round(Math.sin(x / 6) * 1.2);
      px(land, x, wy, 1, 56 - wy, '#3d9be8');
      px(land, x, wy, 1, 1, '#ffffff');
      if (x % 7 === 3) px(land, x, wy + 3, 2, 1, '#7cc4ff');
    }
    [5, 23, 41, 66, 88, 117, 139, 151].forEach(function (gx, k) {
      px(land, gx, 1, 1, 4, '#22b04a'); px(land, gx + 2, 0, 1, 5, '#5cff7a'); px(land, gx + 4, 2, 1, 3, '#22b04a');
      if (k % 2) px(land, gx + 1, 3, 1, 2, '#5cff7a');
    });
    var BIRDC = '#8a5a26', PAWC = '#6b4220', WING = '#a8773c';
    var parts = [g(svg, 'part'), g(svg, 'part'), g(svg, 'part')];
    // Part 1: walking, then the steps start to stretch
    [[4, 31], [11, 27], [18, 31], [25, 27], [33, 31], [42, 27], [52, 31]].forEach(function (p) { stamp(parts[0], p[0], p[1], BIRD, BIRDC); });
    // Part 2: longer and longer strides; paw prints come down from the dunes towards them
    [[63, 27], [75, 31], [88, 27], [102, 31]].forEach(function (p) { stamp(parts[1], p[0], p[1], BIRD, BIRDC); });
    [[61, 10], [67, 14], [73, 13], [79, 17], [85, 16], [91, 20], [97, 19], [103, 23]].forEach(function (p) { stamp(parts[1], p[0], p[1], PAW, PAWC); });
    // Part 3: two last bird prints, wing brush marks either side, and the paws circle and leave
    [[118, 27], [134, 31]].forEach(function (p) { stamp(parts[2], p[0], p[1], BIRD, BIRDC); });
    for (var k = 0; k < 6; k++) {
      for (var j = 0; j < 5; j++) {
        px(parts[2], 124 + k * 3 + j, 25 - j - (k % 2), 1, 1, WING);
        px(parts[2], 124 + k * 3 + j, 37 + j + (k % 2), 1, 1, WING);
      }
    }
    [[110, 22], [116, 20], [122, 21], [128, 43], [136, 46], [144, 44], [150, 38], [154, 30], [153, 21], [151, 13], [155, 7]].forEach(function (p) { stamp(parts[2], p[0], p[1], PAW, PAWC); });
    // Covers over the parts not uncovered yet
    var covers = [null, [56, 52], [108, 52]].map(function (cv) {
      if (!cv) return null;
      var c = g(svg, 'cover');
      px(c, cv[0], 0, cv[1], 56, '#262066');
      for (var y = 2; y < 56; y += 6) for (var x2 = cv[0] + ((y / 6) % 2 ? 4 : 1); x2 < cv[0] + cv[1]; x2 += 7) px(c, x2, y, 2, 1, '#3a3290');
      var q = document.createElementNS(NS, 'text');
      q.setAttribute('x', cv[0] + cv[1] / 2); q.setAttribute('y', 36); q.setAttribute('text-anchor', 'middle');
      q.setAttribute('class', 'cover-q');
      q.textContent = '?';
      c.appendChild(q);
      return c;
    });
    var desc = [
      'A sandy beach between grassy dunes and the sea. A trail of small three-toed prints crosses the sand from the left. The prints get further apart near the end.',
      'The three-toed prints keep going with longer gaps. Paw prints with four toes and a pad come down from the dunes and head toward them.',
      'The three-toed prints stop, with long brush marks in the sand on both sides of the last prints. The paw prints circle the spot, then head back up to the dunes.'
    ];
    return {
      node: svg,
      show: function (n) {
        covers.forEach(function (cv, i) { if (cv && i <= n) cv.classList.add('is-off'); });
        svg.setAttribute('aria-label', 'The beach so far. ' + desc.slice(0, n + 1).join(' '));
      }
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
  //  Area 2 pictures: drawn one "pixel" at a time, like the beach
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
  // A text grid: each letter is a colour from pal ('.' and unknown letters are empty).
  // Runs of one colour in a row become one rectangle.
  function sprite(parent, x, y, rows, pal) {
    rows.forEach(function (row, dy) {
      for (var dx = 0; dx < row.length;) {
        var ch = row[dx], n = 1;
        while (dx + n < row.length && row[dx + n] === ch) n++;
        if (pal[ch]) box(parent, x + dx, y + dy, n, 1, pal[ch]);
        dx += n;
      }
    });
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

  // Spot the Hazard: a lab with eight hazards and five safe things.
  // onPick(id) when a spot is tapped; onMiss() when the tap misses every spot.
  // Each spot is [x, y, width, height] in the picture's pixels; its id matches the data file.
  var SPOTS = {
    hair: [5, 32, 22, 26], forehead: [39, 31, 13, 12], lunch: [27, 48, 17, 11], tube: [70, 34, 22, 25],
    sniff: [100, 39, 18, 20], bag: [16, 79, 22, 17], spill: [57, 84, 31, 11], glass: [101, 82, 22, 13],
    shelf: [56, 10, 47, 20], blanket: [142, 20, 15, 20], eyewash: [122, 28, 15, 13], sink: [122, 45, 20, 16], bin: [141, 78, 16, 20]
  };
  function labScene(onPick, onMiss) {
    var svg = svgEl('svg', {
      viewBox: '0 0 160 100', 'class': 'lab-scene', 'shape-rendering': 'crispEdges', role: 'img',
      'aria-label': 'A school science lab. Five students stand at a long bench with Bunsen burners, beakers, a lunchbox and a sink. ' +
        'On the wall are a window, a shelf of bottles, a green sign and a red pouch. On the floor in front of the bench are a school bag, a puddle, ' +
        'some sharp pieces and a yellow bin. If you can’t tap the picture, use the list of spots below it.'
    });
    var g = svgEl('g', {}, svg);
    // the room
    box(g, 0, 0, 160, 76, '#b9bde6');
    box(g, 0, 76, 160, 24, '#6d6fa3');
    for (var fx = 8; fx < 160; fx += 16) box(g, fx, 76, 1, 24, '#5f6196');
    box(g, 0, 88, 160, 1, '#5f6196');
    // window
    box(g, 6, 6, 30, 22, '#ffffff');
    [[8, 8], [22, 8], [8, 18], [22, 18]].forEach(function (p) { box(g, p[0], p[1], 12, 8, '#8fd3ff'); });
    box(g, 10, 10, 6, 2, '#ffffff'); box(g, 12, 9, 3, 1, '#ffffff'); box(g, 25, 20, 5, 1, '#c8ecff');
    // shelf of bottles, lids on
    box(g, 56, 24, 46, 2, '#8a5a26'); box(g, 56, 26, 46, 1, '#5e3c18');
    box(g, 60, 27, 2, 3, '#5e3c18'); box(g, 96, 27, 2, 3, '#5e3c18');
    ['#c97a1c', '#4d8bff', '#22b04a', '#c97a1c', '#b28cff', '#4d8bff'].forEach(function (col, i) {
      var x = 59 + i * 7;
      box(g, x, 16, 5, 8, col); box(g, x + 1, 14, 3, 2, col); box(g, x + 1, 12, 3, 2, '#1a1033'); box(g, x + 1, 19, 3, 2, '#ffffff');
    });
    // eye wash sign and fire blanket
    box(g, 124, 30, 11, 10, '#22b04a');
    box(g, 127, 33, 5, 1, '#ffffff'); box(g, 126, 34, 7, 2, '#ffffff'); box(g, 127, 36, 5, 1, '#ffffff'); box(g, 129, 34, 1, 2, '#1a1033');
    box(g, 128, 31, 1, 1, '#3de8ff'); box(g, 131, 31, 1, 1, '#3de8ff');
    box(g, 144, 22, 11, 14, '#ff4d5e'); box(g, 144, 35, 11, 1, '#c0306e'); box(g, 145, 24, 9, 2, '#ffffff');
    box(g, 146, 36, 2, 3, '#ffffff'); box(g, 151, 36, 2, 3, '#ffffff');
    // the students, behind the bench
    person(g, 6, 33, { skin: '#f1c27d', hair: '#5a3a1a', style: 'long', glasses: 'on' });
    person(g, 40, 33, { skin: '#8d5524', hair: '#1a1033', style: 'short', glasses: 'up' });
    person(g, 60, 33, { skin: '#ffdbac', hair: '#e8c15a', style: 'tied', glasses: 'on' });
    person(g, 88, 33, { skin: '#c68642', hair: '#2b1a0e', style: 'tied', glasses: 'on' });
    person(g, 103, 44, { skin: '#e0ac69', hair: '#a0522d', style: 'short', glasses: 'on' });
    // long loose hair, hanging right beside the flame
    box(g, 16, 39, 2, 9, '#5a3a1a'); box(g, 18, 43, 1, 4, '#5a3a1a');
    // C's arm, holding the test tube in a holder
    box(g, 69, 42, 3, 2, '#f5f2ff'); box(g, 71, 44, 2, 3, '#f5f2ff'); box(g, 72, 46, 2, 2, '#ffdbac'); box(g, 73, 46, 3, 1, '#8a5a26');
    // the bench
    box(g, 0, 58, 160, 3, '#2b2a3a'); box(g, 0, 58, 160, 1, '#45445a');
    box(g, 0, 61, 160, 15, '#e0dcf5');
    for (var dx = 0; dx < 160; dx += 20) { box(g, dx, 61, 1, 13, '#b8b2dd'); box(g, dx + 16, 66, 2, 4, '#5a567a'); }
    box(g, 0, 74, 160, 2, '#5a567a');
    // sink and tap
    box(g, 124, 58, 16, 2, '#5d6680');
    box(g, 136, 49, 2, 9, '#d9d4ff'); box(g, 131, 49, 6, 2, '#d9d4ff'); box(g, 131, 51, 2, 1, '#9aa3b8'); box(g, 136, 47, 3, 2, '#4d8bff');
    // A's Bunsen burner on a mat
    box(g, 17, 57, 10, 1, '#5a567a');
    bunsen(g, 19, 57);
    // lunchbox and a sandwich
    box(g, 28, 53, 9, 5, '#ff5fa8'); box(g, 28, 52, 9, 1, '#c0306e');
    box(g, 31, 50, 3, 1, '#c0306e'); box(g, 31, 51, 1, 1, '#c0306e'); box(g, 33, 51, 1, 1, '#c0306e');
    box(g, 38, 54, 5, 4, '#f3d9a6'); box(g, 38, 54, 5, 1, '#c97a1c');
    // B's beaker
    beakerAt(g, 51, 58, 6, 7, '#5cff7a');
    // C's Bunsen and the test tube, pointing at D, spitting
    bunsen(g, 74, 57);
    for (var i = 0; i < 8; i++) box(g, 76 + i, 46 - i, 2, 2, i < 3 ? '#4d8bff' : '#d9f2ff');
    box(g, 86, 38, 1, 1, '#4d8bff'); box(g, 88, 36, 1, 1, '#3de8ff'); box(g, 87, 40, 1, 1, '#4d8bff');
    // E's beaker, nose right over it, with fumes rising round E's face
    beakerAt(g, 102, 58, 12, 7, '#b28cff');
    [[101, 50], [100, 48], [101, 46], [100, 44], [114, 50], [115, 48], [114, 46], [115, 44]].forEach(function (p) { box(g, p[0], p[1], 1, 2, '#5cff7a'); });
    // on the floor: bag, spill, broken glass, the broken glass bin
    box(g, 19, 84, 13, 11, '#2a4fb0'); box(g, 19, 84, 13, 4, '#4d8bff'); box(g, 24, 87, 3, 2, '#ffd23f');
    box(g, 23, 81, 5, 1, '#2a4fb0'); box(g, 23, 82, 1, 2, '#2a4fb0'); box(g, 27, 82, 1, 2, '#2a4fb0'); box(g, 32, 93, 5, 1, '#2a4fb0');
    box(g, 60, 88, 22, 4, '#3de8ff'); box(g, 63, 86, 12, 2, '#3de8ff'); box(g, 66, 92, 14, 2, '#3de8ff'); box(g, 82, 89, 4, 2, '#3de8ff');
    box(g, 64, 88, 4, 1, '#a8f4ff'); box(g, 74, 90, 3, 1, '#a8f4ff');
    [[105, 89, 4, 2], [106, 88, 2, 1], [111, 86, 3, 3], [112, 85, 1, 1], [116, 90, 4, 2], [117, 89, 2, 1], [109, 91, 2, 1], [120, 87, 2, 1]].forEach(function (s) {
      box(g, s[0], s[1], s[2], s[3], '#d9f2ff');
    });
    [[106, 89], [112, 86], [117, 90]].forEach(function (p) { box(g, p[0], p[1], 1, 1, '#ffffff'); });
    box(g, 143, 80, 13, 2, '#1a1033'); box(g, 144, 82, 11, 15, '#ffd23f'); box(g, 146, 86, 7, 5, '#1a1033');
    box(g, 148, 88, 1, 1, '#ffffff'); box(g, 150, 87, 1, 1, '#ffffff'); box(g, 149, 89, 2, 1, '#ffffff');
    var marks = svgEl('g', { 'class': 'spot-marks' }, svg);

    svg.addEventListener('click', function (e) {
      var ctm = svg.getScreenCTM();
      if (!ctm) return;
      var pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      var p = pt.matrixTransform(ctm.inverse()), best = null, bestD = 1e9;
      Object.keys(SPOTS).forEach(function (id) {
        var r = SPOTS[id], pad = 2;
        if (p.x < r[0] - pad || p.x > r[0] + r[2] + pad || p.y < r[1] - pad || p.y > r[1] + r[3] + pad) return;
        var d = Math.abs(p.x - (r[0] + r[2] / 2)) + Math.abs(p.y - (r[1] + r[3] / 2));
        if (d < bestD) { bestD = d; best = id; }
      });
      if (best) onPick(best); else onMiss();
    });
    return {
      node: svg,
      mark: function (id, kind, n) {
        var r = SPOTS[id];
        if (!r) return;
        var ring = svgEl('rect', { x: r[0], y: r[1], width: r[2], height: r[3], 'class': 'spot-ring is-' + kind }, marks);
        replay(ring, 'pop-in');
        if (kind === 'found') {
          box(marks, r[0] - 1, r[1] - 1, 7, 7, '#ffd23f', 'spot-badge');
          svgEl('text', { x: r[0] + 2.5, y: r[1] + 4.6, 'text-anchor': 'middle', 'class': 'spot-num' }, marks).textContent = n;
        }
      }
    };
  }
  // A student from the waist up (the bench hides the rest): 10 pixels wide.
  // o.style: short, long or tied; o.glasses: on, up (on the forehead) or none
  function person(g, x, y, o) {
    var rows = [
      '..hhhhhh..', '.hhhhhhhh.', '.hssssssh.', '.ssssssss.', '.ssssssss.', '..ssssss..', '...ssss...',
      '.wwwwwwww.', 'wwwwbbwwww', 'wwwwbbwwww'
    ];
    for (var k = 0; k < 15; k++) rows.push('Wwwwwwwwww');
    rows = rows.map(function (r) { return r.split(''); });
    if (o.style === 'long') for (var j = 2; j < 15; j++) { rows[j][0] = 'h'; rows[j][9] = 'h'; }
    rows[3][3] = rows[3][6] = 'k';
    if (o.glasses === 'on') { for (var a = 1; a < 9; a++) if (rows[3][a] !== 'k') rows[3][a] = 'g'; }
    if (o.glasses === 'up') for (var b = 1; b < 9; b++) rows[1][b] = 'g';
    sprite(g, x, y, rows.map(function (r) { return r.join(''); }), {
      h: o.hair, s: o.skin, k: '#1a1033', g: '#7fe8ff', w: '#f5f2ff', W: '#cfcbe8', b: '#4d8bff'
    });
    if (o.style === 'tied') { box(g, x + 4, y - 2, 3, 2, o.hair); box(g, x + 4, y - 1, 3, 1, '#ff5fa8'); }
  }
  function bunsen(g, x, base) {
    box(g, x, base - 1, 6, 2, '#5d6680');
    box(g, x + 2, base - 10, 2, 9, '#9aa3b8');
    box(g, x + 1, base - 7, 1, 2, '#5d6680');
    box(g, x + 1, base - 17, 4, 7, '#4d8bff'); box(g, x + 2, base - 19, 2, 2, '#4d8bff');
    box(g, x + 2, base - 15, 2, 5, '#3de8ff');
  }
  function beakerAt(g, x, base, w, h, liquid) {
    box(g, x, base - h, 1, h, '#8fb8d9'); box(g, x + w - 1, base - h, 1, h, '#8fb8d9'); box(g, x, base - 1, w, 1, '#8fb8d9');
    box(g, x + 1, base - Math.ceil(h / 2) - 1, w - 2, Math.ceil(h / 2), liquid);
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
      var target = i * 360 / n, diff = ((target - deg) % 360 + 540) % 360 - 180;
      deg += diff;
      needle.style.transform = 'rotate(' + deg + 'deg)';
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
    var where = 'Year ' + root.getAttribute('data-year') + (here ? ' · World ' + here.n : '') + ' · Area ' + root.getAttribute('data-area');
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
        icons: ICONS, worlds: WORLDS, saved: saved, save: save, uid: root.id + '-' + s.id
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
