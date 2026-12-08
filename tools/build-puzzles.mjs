// Builds assets/js/puzzles.js for the daily Science Bee.
//
//   cd tools && npm install && npm run build-puzzles
//
// How it works:
//  1. Loads an Australian English word list (SCOWL, common words only) and
//     removes anything on the blocklists (blocklist-core.rot13.txt, blocklist.txt
//     and the naughty-words package).
//  2. Collects science words: every one-word vocabulary term in the topic
//     pages (year*/*.md) plus tools/science-words.txt.
//  3. A puzzle = 7 letters + a centre letter. Each puzzle is built around a
//     science word that uses all 7 letters (a "pangram"). A puzzle is only
//     kept if its longest answer(s) are science words, so the longest word
//     each day is always a science word.
//  4. Puzzles are put in a fixed order. The website shows puzzle number
//     (days since START_DATE) and loops when it runs out.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import yaml from 'js-yaml';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

// ---- Settings -------------------------------------------------------------
const START_DATE = '2026-12-01';   // puzzle #1 (local date)
const SCOWL_LEVELS = [10, 20, 35, 40]; // higher = more obscure words
const MIN_WORDS = 14;              // fewest answers allowed in a puzzle
const MAX_WORDS = 60;              // most answers allowed in a puzzle
const MAX_SCORE = 260;             // skip puzzles with huge totals
const EXCLUDE_LETTERS = process.env.EXCL ?? 's'; // like the NYT game: no S (stops plurals)
const MAX_TRIMMED = Number(process.env.TRIM ?? 4); // max longer non-science words dropped from a puzzle
const MIN_GAP_DAYS = 40;           // same science word can't repeat within this many days
const TARGET_DAYS = 730;           // length of the schedule before it loops
const SCIENCE_BONUS = 3;           // extra points for science words
const SEED = 20261201;
// ---------------------------------------------------------------------------

const wl = path.join(path.dirname(require.resolve('wordlist-english')));
const loadList = (name) => JSON.parse(fs.readFileSync(path.join(wl, `${name}.json`), 'utf8'));

// 1. Dictionary --------------------------------------------------------------
const dict = new Set();
for (const level of SCOWL_LEVELS) {
  for (const w of loadList(`english-words-${level}`)) dict.add(w);
  for (const w of loadList(`australian-words-${level}`)) dict.add(w);
}

const blockExact = new Set(require('naughty-words').en.map((w) => w.toLowerCase()));
const blockContains = [];
const unrot = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
const blockLines = [
  ...fs.readFileSync(path.join(HERE, 'blocklist-core.rot13.txt'), 'utf8').split('\n').map((l) => (l.startsWith('#') ? l : unrot(l.toLowerCase()))),
  ...fs.readFileSync(path.join(HERE, 'blocklist.txt'), 'utf8').split('\n'),
];
for (const raw of blockLines) {
  const line = raw.trim().toLowerCase();
  if (!line || line.startsWith('#')) continue;
  if (line.startsWith('*')) blockContains.push(line.slice(1));
  else blockExact.add(line);
}
const isBlocked = (w) => blockExact.has(w) || blockContains.some((b) => w.includes(b));

// 2. Science words + definitions ----------------------------------------------
const science = new Map(); // word -> { d: definition, u: url, t: topic label }
const SUBJECT_NAMES = { intro: 'Intro to Science', chemistry: 'Chemistry', biology: 'Biology', physics: 'Physics', earth: 'Earth & Space' };

for (const dir of fs.readdirSync(ROOT).filter((d) => /^year\d+$/.test(d)).sort((a, b) => parseInt(a.slice(4)) - parseInt(b.slice(4)))) {
  for (const file of fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.md') && f !== 'index.md')) {
    const text = fs.readFileSync(path.join(ROOT, dir, file), 'utf8');
    const m = text.match(/^---\n([\s\S]*?)\n---/);
    if (!m) continue;
    const fm = yaml.load(m[1]);
    for (const v of fm.vocab || []) {
      const term = String(v.term).trim().toLowerCase();
      if (!/^[a-z]+$/.test(term)) continue;
      const entry = { d: v.def, u: `${dir}/${file.replace(/\.md$/, '.html')}`, t: `Year ${fm.year} ${SUBJECT_NAMES[fm.subject] || fm.title}` };
      // Keep the earliest year level a word appears in.
      if (!science.has(term) || !science.get(term).d) science.set(term, entry);
    }
  }
}
for (const raw of fs.readFileSync(path.join(HERE, 'science-words.txt'), 'utf8').split('\n')) {
  const line = raw.trim();
  if (!line || line.startsWith('#')) continue;
  const [w, def, url] = line.split('|').map((s) => s && s.trim());
  const word = w.toLowerCase();
  if (!/^[a-z]+$/.test(word)) continue;
  const entry = {};
  if (def) entry.d = def;
  if (url) {
    const m = url.match(/^year(\d+)\/(.+)\.html$/);
    if (!m || !fs.existsSync(path.join(ROOT, `year${m[1]}`, `${m[2]}.md`))) throw new Error(`science-words.txt: bad page link "${url}" for ${word}`);
    const subject = { 'intro-to-science': 'intro', 'earth-and-space': 'earth' }[m[2]] || m[2];
    entry.u = url;
    entry.t = `Year ${m[1]} ${SUBJECT_NAMES[subject]}`;
  }
  const prev = science.get(word);
  if (!prev) science.set(word, entry);
  else if (!prev.d && entry.d) Object.assign(prev, entry);
}
for (const w of science.keys()) if (w.length >= 4) dict.add(w); // science words always count

const words = [...dict].filter((w) => /^[a-z]{4,}$/.test(w) && !isBlocked(w) && new Set(w).size <= 7
  && ![...EXCLUDE_LETTERS].some((c) => w.includes(c)));

// 3. Build every possible puzzle ----------------------------------------------
const mask = (w) => { let m = 0; for (const c of w) m |= 1 << (c.charCodeAt(0) - 97); return m; };
const wordMasks = words.map((w) => [w, mask(w)]);
const score = (w, letterCount) => (w.length === 4 ? 1 : w.length) + (new Set(w).size === letterCount ? 7 : 0) + (science.has(w) ? SCIENCE_BONUS : 0);

const pangramWords = [...science.keys()].filter((w) => new Set(w).size === 7 && words.includes(w));
const candidates = [];
const report = [];
for (const pw of pangramWords) {
  const letters = [...new Set(pw)];
  const m = mask(pw);
  const pool = wordMasks.filter(([, wm]) => (wm & ~m) === 0).map(([w]) => w);
  const viable = [];
  for (const centre of letters) {
    let answers = pool.filter((w) => w.includes(centre)).sort();
    // Everyday words LONGER than the science word are left out of this
    // puzzle, so the longest word is always a science word. Only keep
    // puzzles where that affects a few words.
    const trimmed = answers.filter((w) => w.length > pw.length && !science.has(w));
    if (trimmed.length > MAX_TRIMMED) continue;
    answers = answers.filter((w) => !trimmed.includes(w));
    if (answers.length < MIN_WORDS || answers.length > MAX_WORDS) continue;
    const total = answers.reduce((s, w) => s + score(w, 7), 0);
    if (total > MAX_SCORE) continue;
    viable.push({ word: pw, centre, others: letters.filter((c) => c !== centre), answers, total, trimmed });
  }
  report.push(`${pw.padEnd(14)} ${viable.length ? viable.map((v) => `${v.centre}:${v.answers.length}`).join(' ') : '-'}`);
  candidates.push(...viable);
}

const missingDefs = [...new Set(candidates.map((c) => c.word))].filter((w) => !science.get(w).d).sort();

// 4. Schedule ---------------------------------------------------------------
let seed = SEED;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const byWord = new Map();
for (const c of candidates) {
  if (!science.get(c.word).d) continue; // featured words need a definition
  if (!byWord.has(c.word)) byWord.set(c.word, []);
  byWord.get(c.word).push(c);
}
for (const list of byWord.values()) list.sort(() => rand() - 0.5);

const schedule = [];
const lastUsed = new Map();
const useCount = new Map();
const totalAvailable = [...byWord.values()].reduce((s, l) => s + l.length, 0);
const days = Math.min(TARGET_DAYS, totalAvailable);
for (let day = 0; day < days; day++) {
  // Prefer the least-used words that haven't appeared recently.
  const left = [...byWord.entries()].filter(([, l]) => l.length);
  if (!left.length) break;
  let choices = left.filter(([w]) => (day - (lastUsed.get(w) ?? -1e9)) >= MIN_GAP_DAYS);
  if (!choices.length) { // nothing fresh: use the word seen longest ago
    const oldest = Math.min(...left.map(([w]) => lastUsed.get(w) ?? -1e9));
    choices = left.filter(([w]) => (lastUsed.get(w) ?? -1e9) === oldest);
  }
  const minUse = Math.min(...choices.map(([w]) => useCount.get(w) || 0));
  const fresh = choices.filter(([w]) => (useCount.get(w) || 0) === minUse);
  const [w, list] = fresh[Math.floor(rand() * fresh.length)];
  schedule.push(list.shift());
  lastUsed.set(w, day);
  useCount.set(w, (useCount.get(w) || 0) + 1);
}

// 5. Write output -------------------------------------------------------------
const rot13 = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
const usedScience = {};
for (const p of schedule) for (const w of p.answers) if (science.has(w)) usedScience[rot13(w)] = science.get(w);

const data = {
  start: START_DATE,
  bonus: SCIENCE_BONUS,
  // Each puzzle: centre letter + other six letters, then answers (ROT13 so they aren't readable at a glance).
  puzzles: schedule.map((p) => [p.centre + p.others.join(''), rot13(p.answers.join(' ')), rot13(p.word)]),
  science: usedScience,
};
const out = `/* Generated by tools/build-puzzles.mjs. Do not edit by hand. */\nwindow.SCIENCE_BEE = ${JSON.stringify(data)};\n`;
fs.writeFileSync(path.join(ROOT, 'assets/js/puzzles.js'), out);

const counts = schedule.map((p) => p.answers.length);
console.log(`dictionary words (playable): ${words.length}`);
console.log(`science words: ${science.size}; 7-letter science pangrams: ${pangramWords.length}`);
console.log(`viable puzzles: ${candidates.length} from ${new Set(candidates.map((c) => c.word)).size} science words`);
console.log(`scheduled: ${schedule.length} days, ${byWord.size} different featured words`);
console.log(`answers per puzzle: min ${Math.min(...counts)}, avg ${(counts.reduce((a, b) => a + b, 0) / counts.length).toFixed(1)}, max ${Math.max(...counts)}`);
console.log(`output: assets/js/puzzles.js (${(out.length / 1024).toFixed(0)} KB)`);
if (missingDefs.length) console.log(`\nViable featured words with NO definition (skipped): ${missingDefs.join(', ')}`);
if (process.argv.includes('--report')) console.log('\n' + report.join('\n'));
