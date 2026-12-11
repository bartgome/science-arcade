// Draws the pixel-art icons in assets/img/icons/ from the text grids below.
//   node tools/make-icons.mjs
// Each character is one pixel; "." is transparent. Edit a grid and re-run.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/img/icons');
const PALETTE = {
  k: '#1a1033', w: '#ffffff', l: '#d9d4ff', y: '#ffd23f', o: '#ff9a3c', d: '#c97a1c',
  g: '#5cff7a', G: '#22b04a', p: '#ff5fa8', P: '#c0306e', c: '#3de8ff', C: '#1597b0',
  v: '#b28cff', V: '#6f4bd1', b: '#4d8bff', B: '#2a4fb0', r: '#ff4d5e', s: '#9aa3b8',
};

const ICONS = {
  arcade: `
.kkkkkkkkkkkkkk.
.kyyyyyyyyyyyyk.
.kypyypyypyypyk.
.kyyyyyyyyyyyyk.
.kkkkkkkkkkkkkk.
..kVvvvvvvvvVk..
..kVkkkkkkkkVk..
..kVkwcccccKVk..
..kVkcgccgckVk..
..kVkcggggckVk..
..kVkkkkkkkkVk..
.kkkrrkkkkkkkkk.
.kvvvkvyvbvpvvk.
.kkkkkkkkkkkkkk.
..kVvvvkokvvVk..
..kkkkkkkkkkkk..`,
  coin: `
................
................
......kkkk......
....kkyyyykk....
...kyywwyyyyk...
...kwyyooyyyk...
..kwyyoooyyydk..
..kwyyyooyyydk..
..kyyyyooyyydk..
..kyyyyooyyydk..
...kyyooooydk...
...kyyyyyyddk...
....kkddddkk....
......kkkk......
................
................`,
  bee: `
................
....k......k....
.....k....k.....
......kkkk......
.lll.kyyyyk.lll.
lwwwlkykkykLwwwl
lwwwwkyyyyklwwwl
.lwwkkkkkkkkwwl.
..lkyyyyyyyykl..
...kkkkkkkkkk...
...kyyyyyyyyk...
...kkkkkkkkkk...
....kyyyyyyk....
.....kkkkkk.....
.......kk.......
................`,
  chemistry: `
................
................
.....kkkkkk.....
.....kllllk.....
......kllk......
......kllk......
......kllk......
.....kllllk.....
....kggggggk....
...kgggggggGk...
..kgggggggggGk..
..kgggggggggGk..
.kgggggggggggGk.
.kgggggggggggGk.
.kGggggggggggGk.
..kkkkkkkkkkkk..`,
  biology: `
................
...kk......kk...
...kpk....kck...
....kpk..kck....
.....kpkkck.....
......kpck......
.....kcwwpk.....
....kck..kpk....
...kck....kpk...
...kck....kpk...
....kck..kpk....
.....kcwwpk.....
......kcpk......
.....kpkkck.....
....kpk..kck....
................`,
  physics: `
................
....kkkkkkkk....
....kllllllk....
....kkkkkkkk....
........l.......
........l.......
.........l......
.........l......
..........kkkk..
.........kwccck.
c.......kwccccCk
c.......kcccccCk
........kccccCCk
.c......kcccCCCk
..c......kCCCCk.
....cc.c..kkkk..`,
  earth: `
................
................
.....kkkkkk.....
....kvvvvvvk....
...kvwwvvvvvk.k.
..kvwvvvvvvVkkdk
..kvvVVVVvvVkyyk
.kkvvvvvvvVkkyyk
kdkvvvvkkkkyyyk.
kdkkkkkyyyddkk..
kyyyyyyyydkkVk..
.kkyyykkkkVVk...
...kkkVVVVVk....
......kkkkk.....
................
................`,
  intro: `
................
....kkkk........
...kwwwwk.......
..kwcccwlk......
.kwcwwccclk.....
.kwcwcccclk.....
.kwccccccik.....
.kwccccccik.....
..klcccclk......
...kliilkk......
....kkkkokk.....
.........kook...
..........kook..
...........kook.
............kok.
.............k..`,
  // Beside the "Choose your world" heading on the year pages
  joystick: `
......kkkk......
.....kwpppk.....
.....kppppk.....
.....kppPPk.....
......kkkk......
......klsk......
......klsk......
......klsk......
..kkkkksskkkkk..
.kvwvvvvvvvvvvk.
.kvyyvvvvvvccvk.
.kvoovvvvvvCCvk.
.kvvvvvvvvvvvvk.
.kVVVVVVVVVVVVk.
..kkkkkkkkkkkk..
................`,
  // Tilted frames, shown for a moment when the joystick is pushed (same base as above)
  'joystick-left': `
................
...kkkk.........
..kwpppk........
..kppppk........
..kppPPk........
...kkkk.........
....klsk........
.....klsk.......
..kkkkksskkkkk..
.kvwvvvvvvvvvvk.
.kvyyvvvvvvccvk.
.kvoovvvvvvCCvk.
.kvvvvvvvvvvvvk.
.kVVVVVVVVVVVVk.
..kkkkkkkkkkkk..
................`,
  'joystick-right': `
................
.........kkkk...
........kwpppk..
........kppppk..
........kppPPk..
.........kkkk...
........klsk....
.......klsk.....
..kkkkksskkkkk..
.kvwvvvvvvvvvvk.
.kvyyvvvvvvccvk.
.kvoovvvvvvCCvk.
.kvvvvvvvvvvvvk.
.kVVVVVVVVVVVVk.
..kkkkkkkkkkkk..
................`,
  // Half-way frames, so the push reads as a movement rather than a jump
  'joystick-left-half': `
................
.....kkkk.......
....kwpppk......
....kppppk......
....kppPPk......
.....kkkk.......
.....klsk.......
......klsk......
..kkkkksskkkkk..
.kvwvvvvvvvvvvk.
.kvyyvvvvvvccvk.
.kvoovvvvvvCCvk.
.kvvvvvvvvvvvvk.
.kVVVVVVVVVVVVk.
..kkkkkkkkkkkk..
................`,
  'joystick-right-half': `
................
.......kkkk.....
......kwpppk....
......kppppk....
......kppPPk....
.......kkkk.....
.......klsk.....
......klsk......
..kkkkksskkkkk..
.kvwvvvvvvvvvvk.
.kvyyvvvvvvccvk.
.kvoovvvvvvCCvk.
.kvvvvvvvvvvvvk.
.kVVVVVVVVVVVVk.
..kkkkkkkkkkkk..
................`,
  // Arrow beside the joystick (6x11); CSS flips it to point left
  arrow: `
k.....
kk....
kwk...
kyyk..
kyyyk.
kyyyyk
kyydk.
kydk..
kdk...
kk....
k.....`,
  // Up arrow in the "Level up" badge under the year on the Year 8-10 pages (7x7)
  'level-up': `
...k...
..kwk..
.kwgGk.
kwggGGk
.kggGk.
.kggGk.
..kkk..`,
  // Marks a science word in the found-words list (9x9)
  sparkle: `
....g....
....g....
...ggg...
..ggwgg..
gggwwwggg
..ggwgg..
...ggg...
....g....
....g....`,
  // Player ranks, lowest to highest (see RANKS in assets/js/bee.js)
  'rank-atom': `
....k.....kk....
...kckk..kcyk...
..kckcckkckkck..
..kckkkcck.kck..
..kckkkcckkck...
.kkkcccccccckk..
kcccckcppkcccckk
ykkkccpwppckkkcc
kckkkcppPpcckkck
.kcccckppckccck.
..kkcccccccckk..
...kckkcckkkck..
..kck.kcckkkck..
..kckkckkcckck..
...kyck..kkck...
....kk.....k....`,
  'rank-molecule': `
................
................
..kkk......kkk..
.kwcck....kwcck.
kwcccck..kwcccCk
kccccCk..kcccCCk
.kccCCkkkkccCCk.
..kCkllwpllkCk..
...kklwppplkk...
...kwwpppppPk...
...kwpppppPPk...
...kpppppPPPk...
....kpppPPPk....
.....kpPPPk.....
......kkkk......
................`,
  'rank-cell': `
.....kkkkkk.....
....kGGGGGGk....
...kGGggggGGk...
..kGggggggggGk..
.kGgggggVVVggGk.
kGGggppVwvVVgGGk
kGgggggVvvvVggGk
kGggGggVvvVVggGk
kGgggggVVVVVggGk
kGggggggVVVgggGk
kGGgyygggggggGGk
.kGggygggggGgGk.
..kGgggGggGgGk..
...kGGggggGGk...
....kGGGGGGk....
.....kkkkkk.....`,
  'rank-organism': `
................
.....k....k.....
......k..k......
.....kkkkkk.....
....kkwkkwkk....
...kkrrkkrrkk...
..krwrrkkrrrrk..
.krwrrrkkrrkkrk.
.krrkkrkkrkkrPk.
.krrkkrkkrrrrPk.
.krrrrrkkrrrrPk.
.krrrrrkkrkkPPk.
..krkkrkkrkkPk..
...krrrkkrPPk...
....kkkkkkkk....
................`,
  'rank-ecosystem': `
.....kkkkkk.....
....kbbbbbbk....
...kbbbbbbbbk...
..kllgggbbyyyk..
.kblggggbbyyybk.
kbbggggGbbyyybbk
kbbgggGGbbbbbbbk
kbbggGGGbbbbbbbk
kbbbbdbbbbbbbbbk
kbbbbdbbbbbbbbbk
kggggdgggccccggk
.kgggdggcccwcck.
..kGGGGGGcccck..
...kGGGGGGGGk...
....kGGGGGGk....
.....kkkkkk.....`,
  'rank-planet': `
.......kk.......
....kkkbbkkk....
...kbbbbbbbbk...
..kbbbbbwwwbbk..
.kbbgggbbbbbbbk.
.kbgggggbbbbwwk.
.kbggggbbbbbbBk.
kbbbggbbbbggBBBk
kbbbbggbbggGGBBk
.kwwbbgbbbGGGBk.
.kbbbbbwwBGGBBk.
.kbbbbbbBBBBBBk.
..kbbbbBGGGBBk..
...kbbBBBBBBk...
....kkkBBkkk....
.......kk.......`,
  'rank-star': `
................
.......kk.......
......kyyk......
......kwyk......
.....kwyyyk.....
kkkkkkyyyyykkkkk
kyywyyyyyyyyyyok
.kyyyyyyyyyyyok.
..kyyyyyyyyyok..
...kyyyyyyyok...
...kyyyyyyyok...
..kyyyyoyyyyok..
..kyyyokkoyyok..
.kyyokk..kkoook.
.kkkk......kkkk.
................`,
  'rank-galaxy': `
................
.w..............
..............w.
......kkkkkkk...
.....kppvvvvvk..
.....kpppkkvvVk.
....kppyyk.kkkVk
k...kpywwyk...kV
Vk...kywwypk...k
kVkkk.kyyppk....
.kVvvkkpppk.....
..kvvvvvppk.....
...kkkkkkk......
.............y..
..w.............
................`,
  'rank-universe': `
.....kkkkkk.....
....kBBBBBBk....
...kBBBBcBBBk...
..kBBBBBBBwBBk..
.kBBvvvBBBBBBBk.
kVBvwywvBBByBBBk
kVVvBvvvBBBBBwBk
kVVVBBBBBwBBBBBk
kVcVVBBBBBBBBBBk
kVVVVVBBBBppyyBk
kVVwVVVByypPBBBk
.kVVVVVVBBBBBBk.
..kVVVVwVBBBwk..
...kVyVVVVBBk...
....kVVVVVVk....
.....kkkkkk.....`,
  'rank-multiverse': `
................
................
................
..kkkk....kkkk..
.kwccvk..kvwppk.
kccccvvkkvvppppk
kcckkkvvvvkkkppk
kcck.kkvvkk.kppk
kcck.kkvvkk.kppk
kCCkkkvvvvkkkPPk
kCCCCVvkkvVPPPPk
.kCCCVk..kVPPPk.
..kkkk....kkkk..
................
................
................`,
};

// Year 7 "The nature of science" (assets/js/stages.js): measuring instruments, the padlock on
// PROVEN, stage stars, the cool-burning flame and the three myth bosses. The bosses are drawn as a
// left half and mirrored, then given one lopsided detail each.
const mirror = (half) => half.trim().split('\n').map((r) => { r = r.trim(); return r + [...r].reverse().join(''); }).join('\n');
const patch = (grid, x0, y0, bits) => {
  const rows = grid.trim().split('\n').map((r) => [...r.trim()]);
  bits.trim().split('\n').forEach((r, dy) => [...r.trim()].forEach((ch, dx) => { if (ch !== '.') rows[y0 + dy][x0 + dx] = ch; }));
  return rows.map((r) => r.join('')).join('\n');
};
Object.assign(ICONS, {
  thermometer: `
................
.......kk.......
......kwlk......
......kwlkk.....
......kwlk......
......kwlkk.....
......krrk......
......krrkk.....
......krrk......
......krrkk.....
......krrk......
.....krrrrk.....
....krwrrrrk....
....krrrrrrk....
.....krrrrk.....
......kkkk......`,
  ruler: `
................
................
................
................
................
kkkkkkkkkkkkkkkk
kyykyykyykyykyyk
kyykyyyyykyyyyyk
kyyyyyyyyyyyyyyk
kddddddddddddddk
kkkkkkkkkkkkkkkk
................
................
................
................
................`,
  stopwatch: `
................
......kkkk......
......kyyk......
.......kk.......
.....kkkkkk.....
....kwwwwwwk....
...kwwwkwwwwk...
..kwwwwkwwwwwk..
..kwwwwkwwwwwk..
..kwwwwkkkwwwk..
..kwwwwwwwwwwk..
..klwwwwwwwwwk..
...klwwwwwwwk...
....kllwwwwk....
.....kkkkkk.....
................`,
  scales: `
................
................
................
...kkkkkkkkkk...
...kllllllllk...
...kkkkkkkkkk...
.......kk.......
.kkkkkkkkkkkkkk.
.kssssssssssssk.
.kskkkkkkkssssk.
.kskgggggkskksk.
.kskgggggkskksk.
.kskkkkkkkssssk.
.kssssssssssssk.
.kkkkkkkkkkkkkk.
................`,
  lock: `
................
......kkkk......
.....kssssk.....
....ksk..ksk....
....ksk..ksk....
....ksk..ksk....
...kkkkkkkkkk...
...kyyyyyyyyk...
...kyyykkyyyk...
...kyyykkyyyk...
...kyyyykyyyk...
...kyyyyyyyyk...
...kddddddddk...
...kkkkkkkkkk...
................
................`,
  star: `
....k....
...kyk...
...kyk...
kkkkykkkk
kyyyyyyyk
.kyyyyyk.
..kyyyk..
.kyykyyk.
.kkk.kkk.`,
  'star-off': `
....k....
...kVk...
...kVk...
kkkkVkkkk
kVVVVVVVk
.kVVVVVk.
..kVVVk..
.kVVkVVk.
.kkk.kkk.`,
  // Read aloud (stage engine): a speaker with two sound waves
  speaker: `
.....w.......
....ww...y...
...www....y..
wwwwww..y..y.
wwwwww...y.y.
wwwwww...y.y.
wwwwww...y.y.
wwwwww..y..y.
...www....y..
....ww...y...
.....w.......`,
  flame: `
................
.......k........
......kok.......
......kook......
.....kooook.....
....koooyook....
....kooyyook.k..
...koooyyyookok.
...kooyyyyyookk.
..kooyywwyyook..
..kooyywwwyyok..
..koyywwwwyyok..
..koyywwwwyyok..
...koyywwyyok...
....kooyyook....
.....kkkkkk.....`,
  'boss-hoarder': mirror(`
............
............
...kkkkkkkkk
..kvvvvvvvvv
..kvVvvvvvvv
..kvvkkvvvvv
..kvvvkkvvvv
..kvvwwwwvvv
..kvvwkkwvvv
..kvvwkkwvvv
..kvvwwwwvvv
..kvvvvvvvvv
k.kvvkkkkkkk
kkkvvkwkwkrr
.kkvvkrrrrrr
..kvvkwkwkrr
..kvvvkkkkkk
..kvvvvvvvvv
..kVvvvvvvvv
..kwlwlwlwlw
..kkkkkkkkkk
....kk......
...kkkk.....
............`),
  'boss-goblin': mirror(`
............
............
............
............
.......kkkkk
.....kkggggg
k...kggggggg
kk.kgggggggg
kgkkgggggggg
kggkgkkggggg
.kgggggkkggg
..kggwwwwggg
..kggwkkwggg
...kgwwwwggg
...kgggggggg
...kggkkkkkk
...kggkwkwkw
...kGggkkkkk
....kGgggggg
.....kkkkkkk
......kGGGGG
.....kGGGGGG
.....kkkkkkk
............`),
  'boss-golem': mirror(`
............
............
....kkkkkkkk
...kssssssss
..ksslssssss
..ksssssssss
..ksskkkkkss
..kssskyyyks
..ksssskkkss
..ksssssssss
..ksssskkkkk
...kssssssss
.kkkkkkkkkkk
ksssksssssss
ksskksssssss
kssk.kssssss
kssk.kssslss
kssk.kssssss
kkkk.kssssss
.....kkkkkkk
.....kssk...
.....kssk...
....kkkkk...
............`),
});
ICONS['boss-goblin'] = patch(ICONS['boss-goblin'], 18, 0, `
.kkk.
kyyyk
k.kyk
..kyk
.kyk.
.kk..
.kyk.
.kk..`); // its "?" (a guess)
ICONS['boss-hoarder'] = patch(ICONS['boss-hoarder'], 17, 2, `
kkk
krk
krk
krk
k.k`); // a bookmark ribbon: it's a book

// Year 7 "Lab safety and risk" (assets/js/stages.js). The nine hazard pictograms are a red
// diamond (31x31) with a black symbol stamped in its middle (15x15, whose three corner pixels
// each side fall on the red border, so they stay empty). Then the safety gear, a siren for
// Emergency!, a bottle for Label Scanner (its pictogram is laid on the label by the CSS), and the
// three safety myth bosses.
const ghs = (symbol) => {
  const size = 31, mid = 15;
  const rows = Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) => {
    const d = Math.abs(x - mid) + Math.abs(y - mid);
    return d > mid ? '.' : d >= 13 ? 'r' : 'w';
  }));
  symbol.trim().split('\n').forEach((r, dy) => [...r.trim()].forEach((ch, dx) => { if (ch !== '.') rows[8 + dy][8 + dx] = ch; }));
  return rows.map((r) => r.join('')).join('\n');
};
Object.assign(ICONS, {
  'ghs-explosive': ghs(`
...k...k...k...
....k..k..k....
.k..k.....k..k.
..k...kkk...k..
.....k...k.....
.kk..........kk
......k.k......
...kk.kkk.kk...
..kkkkkkkkkkk..
..kkkkkkkkkkk..
.kkkkkkkkkkkkk.
.kkkkkkkkkkkkk.
..kkkkkkkkkkk..
...kkkkkkkkk...
...............`),
  'ghs-flammable': ghs(`
...............
.......k.......
......kk.......
......kkk......
.....kkkk..k...
....kkkkk.kk...
....kkkkkkkk...
...kkkk.kkkkk..
...kkk...kkkk..
..kkkk...kkkk..
..kkkkk.kkkkk..
...kkkkkkkkk...
....kkkkkkk....
..kkkkkkkkkkk..
...............`),
  'ghs-oxidising': ghs(`
.......k.......
......kk..k....
.....kkk.kk....
.....kkkkkk....
....kkk.kkkk...
....kk...kkk...
....kkkkkkk....
...kk.....kk...
..kk.......kk..
..kk.......kk..
..kk.......kk..
...kk.....kk...
....kkkkkkk....
..kkkkkkkkkkk..
...............`),
  'ghs-gas': ghs(`
...............
...............
...............
...............
...kkkkkkkk....
..kkwwwwwkkk...
.kkkkkkkkkkkk.k
.kkkkkkkkkkkkkk
.kkkkkkkkkkkk.k
..kkkkkkkkkk...
...kkkkkkkk....
...............
...............
...............
...............`),
  'ghs-corrosive': ghs(`
..kkk...kkk....
...kkk...kkk...
....kk....kk...
.....k.....k...
...............
.....k.....k...
...............
.....k.....k...
.kkkkkk..kkkkkk
kk.kkkk..kk.kk.
kkkkk.k..kkkkkk
.kkkkkk..kkkkkk
...............
.kkkkkkkkkkkkk.
...............`),
  'ghs-toxic': ghs(`
....kkkkkkk....
...kkkkkkkkk...
...kkkkkkkkk...
...kk..k..kk...
...kk..k..kk...
...kkkk.kkkk...
....kkkkkkk....
.....k.k.k.....
.kk.........kk.
...kkk...kkk...
......kkk......
...kkk...kkk...
.kk.........kk.
...............
...............`),
  'ghs-irritant': ghs(`
...............
......kkk......
......kkk......
......kkk......
......kkk......
......kkk......
......kkk......
.......k.......
.......k.......
...............
...............
......kkk......
......kkk......
...............
...............`),
  'ghs-health': ghs(`
......kkk......
.....kkkkk.....
.....kkkkk.....
.....kkkkk.....
......kkk......
....kkkkkkk....
..kkkkkkkkkkk..
.kkkk.k.k.kkkk.
.kkkkk...kkkkk.
.kkk.......kkk.
.kkkkk...kkkkk.
.kkkk.k.k.kkkk.
.kkkkkkkkkkkkk.
..kkkkkkkkkkk..
...............`),
  'ghs-environment': ghs(`
...............
..k.k.k........
...kkk..k......
.k..k.kk.......
..kkkk.........
....kk.........
....kk.........
....kk.........
....kk...kkkk.k
....kk..kk.kkkk
....kk..kkkkk.k
...kkkk........
.kkkkkkkkkkkkk.
...............
...............`),
  glasses: `
................
................
................
................
................
kkkkkkkkkkkkkkkk
kcwccckkkkcwccck
kcwccck..kcwccck
kccccck..kccccck
.kccck....kccck.
..kkk......kkk..
................
................
................
................
................`,
  eyewash: `
................
..c.c......c.c..
...c........c...
..c.c......c.c..
...kk......kk...
...kgk....kgk...
...kk......kk...
.kkkkkkkkkkkkkk.
.kssssssssssssk.
..kssssssssssk..
...kssssssssk...
....kkkkkkkk....
.......kk.......
.......kk.......
......kkkk......
................`,
  blanket: `
................
.kkkkkkkkkkkkkk.
.krrrrrrrrrrrrk.
.krwwwwwwwwwwrk.
.krrrrrrrrrrrrk.
.krrrrrrrrrrrrk.
.krrrrrrrrrrrrk.
.krrrrrrrrrrrrk.
.krrrrrrrrrrrrk.
.kkkkkkkkkkkkkk.
...kwk....kwk...
...kwk....kwk...
...kwk....kwk...
...kkk....kkk...
................
................`,
  extinguisher: `
......kkk.......
....kkkskkk.....
...kssskkk.kk...
.....kkkk...kk..
....krrrrk...k..
...krrrrrrk..k..
...krwrrrrk..k..
...krwrrrrk..k..
...krwwwwrk..k..
...krwwwwrk.kk..
...krrrrrrkkk...
...krrrrrrk.....
...krrrrrrk.....
...krrrrrrk.....
...kkkkkkkk.....
................`,
  gasoff: `
................
................
..kkkkkkkkkk....
..krrrrrrrrk....
..kkkkkkkkkk....
.......kk.......
......kssk......
kkkkkkkssskkkkkk
yyyyyykssskyyyyy
yyyyyykssskyyyyy
kkkkkkkssskkkkkk
......kssk......
.......kk.......
................
................
................`,
  spillkit: `
................
................
..kkkkkkkkkkkk..
.kkkkkkkkkkkkkk.
..kyyyyyyyyyyk..
..kyyyyyyyyyyk..
..kyyyyykyyyyk..
..kyyyykbkyyyk..
..kyyykbbbkyyk..
..kyyykbbbkyyk..
..kyyyykkkyyyk..
..kyyyyyyyyyyk..
..kddddddddddk..
..kkkkkkkkkkkk..
................
................`,
  firstaid: `
................
......kkkk......
......k..k......
.kkkkkkkkkkkkkk.
.kGGGGGGGGGGGGk.
.kGGGGGwwGGGGGk.
.kGGGGGwwGGGGGk.
.kGGGwwwwwwGGGk.
.kGGGwwwwwwGGGk.
.kGGGGGwwGGGGGk.
.kGGGGGwwGGGGGk.
.kGGGGGGGGGGGGk.
.kkkkkkkkkkkkkk.
................
................
................`,
  siren: `
................
..y....yy....y..
...y...yy...y...
................
......kkkk......
.....krrrrk.....
yy..krwrrrrk..yy
....krwrrrrk....
....krrrrrrk....
...kkkkkkkkkk...
...kssssssssk...
...kkkkkkkkkk...
................
................
................
................`,
  // a brown glass bottle with a blank label (rows 8-20); Label Scanner lays a pictogram on it
  bottle: `
.....kkkkkkkkkk.....
.....kVVVVVVVVk.....
.....kvVVVVVVVk.....
.....kkkkkkkkkk.....
......kddoodddk.....
......kddoodddk.....
....kkkddoodddkkk...
...kddddddddddddddk.
..kddoddddddddddddk.
..kdowwwwwwwwwwwwdk.
..kdowllllllllllwdk.
..kdowlwwwwwwwwlwdk.
..kdowlwwwwwwwwlwdk.
..kdowlwwwwwwwwlwdk.
..kdowlwwwwwwwwlwdk.
..kdowlwwwwwwwwlwdk.
..kdowlwwwwwwwwlwdk.
..kdowlwwwwwwwwlwdk.
..kdowllllllllllwdk.
..kdowwwwwwwwwwwwdk.
..kdodddddddddddddk.
..kdddddddddddddddk.
...kddddddddddddddk.
....kkkkkkkkkkkkkk..`,
  // The Mix-Up: a slime that can't tell hazard from risk, two colours down the middle
  'boss-mixup': mirror(`
............
............
............
..........kk
........kkvv
......kkvvvv
.....kvvvvvv
....kvvlvvvv
...kvvlvvvvv
...kvvkkkkvv
..kvvkwwwwkv
..kvvkwwkwkv
..kvvkwwkwkv
..kvvkwwwwkv
..kvvvkkkkvv
..kvvvvvvvvv
..kvvvkkkkkk
..kvvvkwkwkw
..kvvvvkkkkk
...kvvvvvvvv
...kVvvvvvvv
.k.kVVvvvvvv
.kkkkkkkkkkk
............`),
  // The Goggle Dodger: a gremlin with its safety glasses pushed up on its forehead
  'boss-dodger': mirror(`
............
............
.......kkkkk
.....kkooooo
k...kooooooo
kk.kkkkkkkkk
kokkcwcccckk
kookcwcccckk
.kokkcccckkk
..kokkkkkkoo
...koooooooo
...kookkkooo
...kookwkooo
...kookkkooo
...koooooooo
....kooookkk
....koooookw
.....koooook
......kkkkkk
.....kVVVVVV
....kVVVVVVV
....kVVVVVVV
....kkkkkkkk
............`),
  // The Glass Ghost: a beaker that looks cool, with a hot glow hiding inside
  'boss-ghost': mirror(`
............
............
...kkkkkkkkk
...kllllllll
...kkkkkkkkk
....kllcllll
....klclllll
....klclllll
....klclkkkl
....klclkwkl
....klclkkkl
....klclllll
....klclllll
....klcllllk
....klclllkk
....kllooooo
....kloooyyy
....kloooyyw
....klooooyy
....kllooooo
....klllllll
.....kkkkkkk
.......kk.kk
............`),
});
ICONS['boss-mixup'] = ICONS['boss-mixup'].split('\n').map((r) => [...r].map((ch, x) => (x < 12 ? ch : ({ v: 'o', V: 'd', l: 'y' }[ch] || ch))).join('')).join('\n');
ICONS['boss-mixup'] = patch(ICONS['boss-mixup'], 11, 3, `
kk
k.
.k
k.
.k
k.
.k
k.
.k
k.
.k
k.
.k
k.
.k
k.
.k
k.
.k`); // the jagged line where its two halves don't match
ICONS['boss-mixup'] = patch(ICONS['boss-mixup'], 14, 10, `
kkkk
kwwk
kwkk
kkkk`); // and one eye smaller than the other
ICONS['boss-ghost'] = patch(ICONS['boss-ghost'], 0, 2, `
kkk
kllk
.kkk`); // the beaker's spout

for (const [name, grid] of Object.entries(ICONS)) {
  const rows = grid.trim().split('\n').map((r) => r.trim());
  const h = rows.length, w = Math.max(...rows.map((r) => r.length)); // most icons are 16x16
  let rects = '';
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const col = PALETTE[ch] || (ch === 'L' ? PALETTE.l : ch === 'i' ? PALETTE.C : ch === 'K' ? PALETTE.c : null);
      if (col) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${col}"/>`;
    });
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}" shape-rendering="crispEdges">${rects}</svg>\n`;
  fs.writeFileSync(path.join(OUT, `${name}.svg`), svg);
}

// ---------------------------------------------------------------------------
// Spinning planets beside "Choose your world" (lava world left, gas giant right).
// Each is a strip of 16 frames, 16x16 each, in which the planet turns once on its axis.
// The surface is a map 32 columns of longitude wide, wrapped onto a sphere; the half
// facing us is 16 columns. Light comes from the top left: the lower-right crescent uses
// the darker shade of each colour, and the highlight stays put while the surface turns.
// Frame 0 is what shows when the planets are still.
const SPIN_PALETTE = { ...PALETTE, Y: '#d4a017', D: '#94560f', R: '#7a1f45' };
const SPIN = {
  'gas-giant': {
    shade: { y: 'Y', o: 'd', d: 'D', r: 'P' },
    highlight: { w: [[4, 3], [3, 4]] },
    map: `
................................
yyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyy
yyyyyyyyyyyyyyyyyyyyyyyyyyyyoooy
oooooooooooooyyyoooooooooooooooo
oooooooooooooooooooooooodddooooo
yyyyyyyyyyyyyyyyyyyyoooyyyyyyyyy
dddddddddddddddddddddddddddddddd
oooooooooyyyoooooooooooooooddddo
ooooooooooooooooyyyooooooooooooo
yyyyrrryyyyyyyyyyyyyyyyyyyyyyyyy
yyyyyrryyyyyyyyyyyyyyyyyyyyyyyyy
dddddddddddddddddddddddddddddddd
yyyoooooooooooooooddddoooooooooo
yyyyyyyyyyyyyyyyyyyyyyyyyoooyyyy
oooooooooooooooooooooooooooooooo
................................`,
  },
  'lava-world': {
    shade: { P: 'R', o: 'd', y: 'o' },
    highlight: { p: [[4, 3], [3, 4], [5, 3]] },
    map: `
................................
PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP
PPPPoPPPPPPPPPPPPPoPPPPPPPPPPPPP
PPPPPoPPPPPPPPPPPooPPPPPPyPPPoPP
PPPPPooPPPPPPPPPoPPPPPPPPPPPooPP
PPPPPPoyoPPPPPPoPPPPPPPPPPPoPPPP
PPPPPPPPPooPPPooPPPPPPPPPooPPPPP
PPPPPPPPPPPoyoPPPPPPPPPPoPPPPPPP
PPPPPPPPPPPPoPPPPPPPPPoyoPPPPPPP
PPPPPPPPPPPPoPPPPPPPooPPPooPPPPP
PPPPPPPPPPPoPPPPPPPoPPPPPPPoPPPP
PPPPyPPPPPooPPPPPPoPPPPPPPPPooPP
PPPPPPPPPoPPPPPPPPoPPPPPPPPPPPoP
PPPoPPPPPPPPPPPPPPPPPPPPPoPPPPPP
PPPPoPPPPPPPPPPPPPPoPPPPPPPPPPPP
................................`,
  },
};
const FRAMES = 16, R = 7, CX = 8, CY = 8;
const inDisc = (x, y) => (x + 0.5 - CX) ** 2 + (y + 0.5 - CY) ** 2 <= R * R;
for (const [name, planet] of Object.entries(SPIN)) {
  const map = planet.map.trim().split('\n').map((r) => r.trim());
  const W = map[0].length;
  const runs = {}; // colour -> path data, one run of same-coloured pixels per subpath
  for (let f = 0; f < FRAMES; f++) {
    const phase = (f * W) / FRAMES;
    const frame = [];
    for (let y = 0; y < 16; y++) {
      frame.push([]);
      for (let x = 0; x < 16; x++) {
        if (!inDisc(x, y)) { frame[y].push(null); continue; }
        const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !inDisc(x + a, y + b));
        if (edge) { frame[y].push('k'); continue; }
        const u = x + 0.5 - CX, v = y + 0.5 - CY;
        const lon = Math.asin(Math.max(-1, Math.min(1, u / Math.sqrt(R * R - v * v))));
        const col = (((Math.floor((lon / Math.PI + 0.5) * (W / 2) - phase)) % W) + W) % W;
        let ch = map[y][col];
        if ((u / R) * 0.7 + (v / R) * 0.7 > 0.45) ch = planet.shade[ch] || ch;
        frame[y].push(ch);
      }
    }
    for (const [ch, pts] of Object.entries(planet.highlight)) pts.forEach(([x, y]) => { frame[y][x] = ch; });
    frame.forEach((row, y) => {
      for (let x = 0; x < 16;) {
        const ch = row[x];
        let end = x + 1;
        while (end < 16 && row[end] === ch) end++;
        if (ch) runs[ch] = (runs[ch] || '') + `M${f * 16 + x} ${y}h${end - x}v1h-${end - x}z`;
        x = end;
      }
    });
  }
  const paths = Object.entries(runs).map(([ch, d]) => `<path fill="${SPIN_PALETTE[ch]}" d="${d}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${FRAMES * 16} 16" width="${FRAMES * 64}" height="64" shape-rendering="crispEdges">${paths}</svg>\n`;
  fs.writeFileSync(path.join(OUT, `${name}.svg`), svg);
}
// ---------------------------------------------------------------------------
// Looping animations for the five world icons (intro-loop.svg and so on): a strip of 16x16
// frames side by side, which the CSS steps through. Frame 0 is what shows while the icon is
// still, so it matches the plain icon. Each loop is drawn here from the icon above:
//   intro      light comes in from the top right, a glint passes through the lens on the same
//              line, and the light comes out focused to a twinkling point
//   chemistry  the green chemical boils up: a few calm bubbles, then faster and faster until the
//              flask shakes and hops, foam climbs the neck and a cloud of smoke bursts out of the
//              top and rolls away over its shoulders; then it settles back to calm. Bubbles and
//              foam stay inside the glass, and the smoke is only drawn on empty pixels.
//   biology    the double helix turns (redrawn from the curve each frame), with small sparkles
//   physics    the pendulum swings, fastest through the middle, with a streak behind it there
//   earth      the ringed planet turns (a pale storm crosses its band); its very slight bob is CSS
// If you change the number of frames, change --frames for that icon in arcade.css too.
const LOOP_PALETTE = { ...PALETTE, x: '#ffe9a8', h: '#b8ffc6', m: '#6b678f', i: PALETTE.C, L: PALETTE.l, K: PALETTE.c };
const grid16 = (name) => ICONS[name].trim().split('\n').map((r) => r.trim().padEnd(16, '.').split(''));
const blank16 = () => Array.from({ length: 16 }, () => Array(16).fill('.'));
const copy = (g) => g.map((r) => r.slice());
const inside = (x, y) => x >= 0 && x < 16 && y >= 0 && y < 16;
const put = (g, x, y, ch) => { if (inside(x, y)) g[y][x] = ch; };
const pick = (g, x, y) => (inside(x, y) ? g[y][x] : '.');
const NEXT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function outlineAround(g, isShape) {
  const add = [];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (g[y][x] === '.' && NEXT.some(([a, b]) => isShape(pick(g, x + a, y + b)))) add.push([x, y]);
  }
  add.forEach(([x, y]) => { g[y][x] = 'k'; });
  return g;
}

const LOOPS = {
  intro() {
    const base = grid16('intro');
    const lens = (x, y) => 'cwK'.includes(base[y][x]) && y >= 3 && y <= 8 && x >= 3 && x <= 8;
    // three parallel rays (x + y = 9, 11, 13) across the empty top-right corner, up to the rim
    const rays = [9, 11, 13].map((s) => {
      const pts = [];
      for (let x = 15; x >= 0; x--) { const y = s - x; if (y < 0) continue; if (base[y][x] !== '.') break; pts.push([x, y]); }
      return pts;
    });
    const frames = [];
    for (let f = 0; f < 14; f++) {
      const g = copy(base);
      rays.forEach((pts) => { // grow in (frames 1-3), stay, then drain away from the far end (8-10)
        const n = pts.length;
        let from = 0, to = 0;
        if (f >= 1 && f <= 3) to = Math.ceil((n * f) / 3);
        else if (f >= 4 && f <= 7) to = n;
        else if (f >= 8 && f <= 10) { from = Math.floor((n * (f - 7)) / 3); to = n; }
        for (let i = from; i < to; i++) { const [x, y] = pts[i]; g[y][x] = (i + f) % 3 === 0 ? 'w' : 'x'; }
      });
      const s = { 4: 13, 5: 11, 6: 9, 7: 7 }[f]; // the glint's line, top right to bottom left
      if (s) {
        for (let y = 3; y <= 8; y++) for (let x = 3; x <= 8; x++) {
          if (!lens(x, y)) continue;
          g[y][x] = x + y === s ? 'w' : x + y === s - 1 ? 'l' : (f === 5 || f === 6) && (x + y) % 2 === 0 ? 'l' : 'c';
        }
      }
      const cone = [[1, 9], [2, 10], [1, 10], [2, 11], [2, 12]]; // the light, narrowing to a point
      if (f >= 6 && f <= 10) cone.slice(0, f === 6 ? 2 : 5).forEach(([x, y]) => { g[y][x] = f >= 9 ? 'x' : 'y'; });
      const star = { 7: 1, 8: 2, 9: 2, 10: 1, 11: 0 }[f];
      if (star !== undefined) {
        put(g, 2, 13, 'w');
        if (star >= 1) [[1, 13], [3, 13], [2, 14], [2, 12]].forEach(([x, y]) => put(g, x, y, 'y'));
        if (star >= 2) [[0, 13], [4, 13], [2, 15]].forEach(([x, y]) => put(g, x, y, 'x'));
      }
      frames.push(g);
    }
    return frames;
  },

  chemistry() {
    const base = grid16('chemistry');
    const N = 40, frames = [];
    // Inside the glass: the air above the liquid ('l') and the liquid itself ('g', 'G').
    const inGlass = (x, y) => 'lgG'.includes(pick(base, x, y));
    const SURFACE = 8; // top row of liquid
    // How hard it boils, frame by frame: calm (0), building up, flat out (1), settling, calm again.
    const heat = (f) => (f < 8 ? 0 : f < 18 ? (f - 8) / 10 : f < 28 ? 1 : f < 36 ? 1 - (f - 28) / 8 : 0);
    // Bubbles: when calm, a new one every 8 frames; then every other frame; then every frame.
    const COLS = [7, 4, 9, 6, 10, 5, 8, 3, 9, 6, 11, 4, 7, 10, 5, 8];
    const spawns = [];
    for (let s = 0; s < N; s++) {
      const h = heat(s), every = h > 0.7 ? 1 : h > 0.35 ? 2 : 8;
      if (s % every === 0) spawns.push([COLS[spawns.length % COLS.length], s]);
    }
    // A bubble rises a row a frame and grows (a dot, a bright dot, a 2x2 blob), pops at the
    // surface (a dent and a drop thrown up), then the drop falls back.
    const bubble = (g, col, age) => {
      const dot = (x, y, ch) => { if (inGlass(x, y)) g[y][x] = ch; };
      if (age < 6) {
        const row = 14 - age;
        if (age < 2) dot(col, row, 'h');
        else if (age < 4) dot(col, row, 'w');
        else { dot(col, row, 'w'); dot(col + 1, row, 'h'); dot(col, row + 1, 'h'); dot(col + 1, row + 1, 'h'); }
      } else if (age === 6) { dot(col, SURFACE, 'l'); dot(col + 1, SURFACE, 'h'); dot(col, SURFACE - 1, 'w'); }
      else if (age === 7) dot(col + 1, SURFACE - 1, 'h');
    };
    // Foam: the liquid froths up into the empty glass as far as row `top` (8 = no foam).
    const foam = (g, top, f) => {
      if (top >= SURFACE) return;
      for (let y = top; y < SURFACE; y++) for (let x = 0; x < 16; x++) {
        if (base[y][x] !== 'l') continue;
        const n = (x * 7 + y * 13 + f * 5) % 6; // a froth pattern that shifts every frame
        g[y][x] = y === top ? (n < 2 ? 'w' : 'h') : (n < 1 ? 'w' : n < 4 ? 'h' : 'g');
      }
      for (let x = 5; x <= 10; x++) if ((x + f) % 3 === 0) g[SURFACE][x] = 'h'; // the surface churns
    };
    // The shake: the whole flask moves a pixel sideways (and hops up a pixel when it's flat out).
    const shake = (g, dx, dy) => {
      const out = blank16();
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (g[y][x] !== '.') put(out, x + dx, y + dy, g[y][x]);
      return out;
    };
    // Smoke: a puff leaves the mouth, swells and rolls out over one shoulder of the flask, turns
    // grey and breaks up. It's drawn only on empty pixels, so it never covers the glass.
    const puff = (g, age, dir) => {
      const LIFE = 9;
      if (age >= LIFE) return;
      const t = age / (LIFE - 1);
      const cx = 8 + dir * (0.2 + 4.6 * Math.min(1, t * 1.25)), cy = 1.1 + 1.3 * t;
      const r = (0.8 + 1.6 * Math.sqrt(t)) * 1.15;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        if (g[y][x] !== '.') continue;
        const d = Math.hypot(x + 0.5 - cx, (y + 0.5 - cy) * 1.15);
        if (d > r) continue;
        const edge = d > r * 0.6, hash = (x * 5 + y * 3 + age * 7) % 7;
        if (t > 0.6 && edge && hash < 3) continue; // the edge breaks up
        if (t > 0.85 && hash < 5) continue;        // the last wisps
        g[y][x] = t < 0.35 ? (edge ? 'l' : 'w') : t < 0.7 ? (edge ? 's' : 'l') : (edge ? 'm' : 's');
      }
    };
    const PUFFS = [19, 21, 23, 25, 27, 29]; // while it's flat out, alternately to the left and right
    for (let f = 0; f < N; f++) {
      const h = heat(f);
      let g = copy(base);
      foam(g, h < 0.45 ? SURFACE : SURFACE - Math.round(5 * Math.min(1, (h - 0.45) / 0.55)), f);
      spawns.forEach(([col, s]) => bubble(g, col, (f - s + N) % N));
      const dx = h > 0.4 ? [1, 0, -1, 0][f % 4] * (h > 0.85 || f % 8 < 4 ? 1 : 0) : 0;
      g = shake(g, dx, h > 0.95 && f % 4 === 1 ? -1 : 0);
      PUFFS.forEach((s, i) => puff(g, (f - s + N) % N, i % 2 ? 1 : -1));
      frames.push(g);
    }
    return frames;
  },

  biology() {
    const N = 16, frames = [];
    const P = 15, A = 3.6, CX = 7.5; // one full twist every 15 rows
    for (let f = 0; f < N; f++) {
      const g = blank16();
      const turn = (2 * Math.PI * f) / N;
      const xAt = (s, y) => CX + A * Math.cos((2 * Math.PI * (y - 1)) / P - turn + s * Math.PI);
      const zAt = (s, y) => Math.sin((2 * Math.PI * (y - 1)) / P - turn + s * Math.PI);
      for (let y = 1; y <= 14; y++) { // rungs, behind both strands, where the strands are apart
        if ((y + f) % 2) continue;
        const l = Math.round(Math.min(xAt(0, y), xAt(1, y))), r = Math.round(Math.max(xAt(0, y), xAt(1, y)));
        if (r - l < 3) continue;
        for (let x = l + 1; x < r; x++) g[y][x] = x - l <= (r - l) / 2 ? 'l' : 'w';
      }
      const strand = (s, front) => { // pink and cyan, darker where the strand is round the back
        const ch = s ? (front ? 'c' : 'C') : front ? 'p' : 'P';
        for (let y = 1; y <= 14; y++) {
          if (zAt(s, y) > 0 !== front) continue;
          const x0 = Math.round(xAt(s, y) - 0.5), x1 = Math.round(xAt(s, y + 0.5) - 0.5);
          for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) g[y][x] = ch;
        }
      };
      strand(0, false); strand(1, false); strand(0, true); strand(1, true);
      outlineAround(g, (c) => 'pPcClw'.includes(c));
      [[1, 3, 0], [14, 11, 8], [13, 2, 4], [2, 12, 12]].forEach(([x, y, at]) => { // sparkles
        const t = (f - at + N) % N;
        if ((t === 0 || t === 2) && g[y][x] === '.') g[y][x] = 'y';
        if (t === 1) {
          if (g[y][x] === '.') g[y][x] = 'w';
          NEXT.forEach(([a, b]) => { if (pick(g, x + a, y + b) === '.') put(g, x + a, y + b, 'y'); });
        }
      });
      frames.push(g);
    }
    return frames;
  },

  physics() {
    const N = 14, frames = [];
    const BOB = ['..kkkk..', '.kwccck.', 'kwccccCk', 'kcccccCk', 'kccccCCk', 'kcccCCCk', '.kCCCCk.', '..kkkk..'];
    const PX = 8, PY = 4, L = 7.4, MAX = (27 * Math.PI) / 180;
    for (let f = 0; f < N; f++) {
      const g = blank16();
      for (let x = 4; x <= 12; x++) { g[1][x] = 'k'; g[3][x] = 'k'; g[2][x] = x === 4 || x === 12 ? 'k' : 'l'; }
      const th = MAX * Math.cos((2 * Math.PI * f) / N);
      const ox = Math.round(PX + L * Math.sin(th) - 3.5), oy = Math.round(PY + L * Math.cos(th) - 3.5);
      for (let y = PY; y <= oy; y++) put(g, Math.round(PX + (y - PY) * Math.tan(th)), y, 'l'); // string
      BOB.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') put(g, ox + i, oy + j, ch); }));
      const v = -Math.sin((2 * Math.PI * f) / N); // > 0: moving right
      if (Math.abs(v) > 0.55) { // a streak behind the bob while it's going fast
        const back = v > 0 ? -1 : 1, tx = back < 0 ? ox - 1 : ox + 8;
        [[tx, oy + 5, 'c'], [tx + back, oy + 4, 'C'], [tx, oy + 3, 'C']].forEach(([x, y, ch]) => { if (pick(g, x, y) === '.') put(g, x, y, ch); });
      }
      frames.push(g);
    }
    return frames;
  },

  earth() {
    const base = grid16('earth');
    const N = 16, frames = [];
    const CX = 7.2, CY = 7.6, R = 5.4;
    const body = (x, y) => 'vV'.includes(base[y][x]) && y <= 12 && !(x >= 12 && y <= 9);
    const MAP = { // 32 columns of longitude for each row: a dark band with a pale storm
      5: 'vvvvvvvvvvvvvvvvvvvvllvvvvvvvvvv',
      6: 'VVVVVVVVVvvvvVVVVVVlllVVVVVvvvVV',
      7: 'vvvvvvvvvvvvvvvvvvvvllvvvvvvvvvv',
      8: 'vvvvVVVvvvvvvvvvvvvvvvvvvvvVVvvv',
      10: 'V'.repeat(32), 11: 'V'.repeat(32), 12: 'V'.repeat(32),
    };
    for (let f = 0; f < N; f++) {
      const g = copy(base);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        if (!body(x, y)) continue;
        const u = (x + 0.5 - CX) / R, v = (y + 0.5 - CY) / R;
        const lon = Math.asin(Math.max(-1, Math.min(1, u / Math.sqrt(Math.max(0.05, 1 - v * v)))));
        const col = (((Math.floor((lon / Math.PI + 0.5) * 16 + f * 2)) % 32) + 32) % 32;
        let ch = (MAP[y] || 'v'.repeat(32))[31 - col];
        if (base[y][x] === 'V' && u * 0.7 + v * 0.7 > 0.35) ch = 'V'; // keep the shaded edge
        g[y][x] = ch;
      }
      frames.push(g);
    }
    return frames;
  },
};

for (const [name, draw] of Object.entries(LOOPS)) {
  const frames = draw();
  const runs = {};
  frames.forEach((g, f) => g.forEach((row, y) => {
    for (let x = 0; x < 16;) {
      const ch = row[x];
      let end = x + 1;
      while (end < 16 && row[end] === ch) end++;
      if (ch !== '.') {
        if (!LOOP_PALETTE[ch]) throw new Error(`${name}: no colour for "${ch}"`);
        runs[ch] = (runs[ch] || '') + `M${f * 16 + x} ${y}h${end - x}v1h-${end - x}z`;
      }
      x = end;
    }
  }));
  const paths = Object.entries(runs).map(([ch, d]) => `<path fill="${LOOP_PALETTE[ch]}" d="${d}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${frames.length * 16} 16" width="${frames.length * 64}" height="64" shape-rendering="crispEdges">${paths}</svg>\n`;
  fs.writeFileSync(path.join(OUT, `${name}-loop.svg`), svg);
  console.log(`${name}-loop.svg: ${frames.length} frames`);
}

// ---------------------------------------------------------------------------
// The mouse pointer (assets/img/cursor/): a yellow arrow, and a pointing hand over anything you
// can click, each with a pink shadow like the logo. Pointers must be PNG (Safari won't use SVG),
// so each is written twice: 2px a grid pixel (arrow.png) and 4px (arrow@2x.png, for sharp screens).
// The CSS (html and the "can click" rule near the top of arcade.css) gives each one's hot spot,
// the tip, in 1x pixels: the arrow's at 2 2 and the hand's at 8 2.
const CURSOR_OUT = path.resolve(OUT, '../cursor');
const CURSOR_PALETTE = { ...PALETTE, x: '#ffe9a8' };
const CURSORS = {
  arrow: `
kk...........
kxk..........
kxokk........
kyyyok.......
kyyyyokk.....
kyyyyyyok....
kyyyyyyyokk..
kyyyyyyyyook.
kyyyyyyokkkpp
kyyyokyokppp.
kyyokkyokp...
kyokppkyok...
kokpp.kyokp..
.kpp...kyok..
..p.....kkpp.
.........pp..`,
  hand: `
...kk..........
..kxok.........
..kyokp........
..kyokkk.......
..kyokxokkk....
..kyokyokxokk..
kkkyokyokyokxk.
kxkyyyyyyyyyokp
kyyyyyyyyyyyokp
.kyyyyyyyyyyokp
..kyyyyyyyyyokp
..kyyyyyyyyokpp
...kyyyyyyyokp.
...kyoooooookp.
...kkkkkkkkkkp.
....pppppppppp.`,
};
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = (buf) => { let c = ~0; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
function png(grid, scale) {
  const rows = grid.trim().split('\n').map((r) => r.trim());
  const w = Math.max(...rows.map((r) => r.length)), h = rows.length, W = w * scale, H = h * scale;
  const raw = Buffer.alloc((W * 4 + 1) * H); // each row: filter byte 0, then RGBA pixels
  for (let Y = 0; Y < H; Y++) {
    for (let X = 0; X < W; X++) {
      const hex = CURSOR_PALETTE[rows[Math.floor(Y / scale)][Math.floor(X / scale)]];
      if (!hex) continue;
      const o = Y * (W * 4 + 1) + 1 + X * 4;
      raw[o] = parseInt(hex.slice(1, 3), 16); raw[o + 1] = parseInt(hex.slice(3, 5), 16); raw[o + 2] = parseInt(hex.slice(5, 7), 16); raw[o + 3] = 255;
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 6; // 8-bit RGBA
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
fs.mkdirSync(CURSOR_OUT, { recursive: true });
for (const [name, grid] of Object.entries(CURSORS)) {
  fs.writeFileSync(path.join(CURSOR_OUT, `${name}.png`), png(grid, 2));
  fs.writeFileSync(path.join(CURSOR_OUT, `${name}@2x.png`), png(grid, 4));
}
console.log('icons written to', OUT, 'and pointers to', CURSOR_OUT);
