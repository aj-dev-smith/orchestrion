/* FLIGHT OF THE BUMBLEBEE. ONE MARBLE, track 3: inside the hive.
   Nikolai Rimsky-Korsakov, the interlude that closes Act III, Tableau 1 of "The Tale of Tsar Saltan"
   (1899–1900, public domain). The notes and the harmony are his; the orchestration is ours, for machines.

   THE STORY. The bee is asleep, and snores (a theremin). The marble falls in and wakes it. It flies, it gets
   furious, it lands. While it sits and rubs its wings the marble hums its own tune, and somebody tiptoes up.
   SWAT. Missed. Everybody chases it to the top of the hive and down again. Swat. Missed. The last flick runs
   up two and a half octaves, one last swat, one long low note for the marble's way out, and during it, very
   far off: bzz.

   ONE LINE. The whole piece is one unbroken line of sixteenths. LINE below is the bee, bar by bar, and WHO says
   which machine has each note (k kalimba, d the marble grand, m marimba, s staircase, t tongue drum, b hand
   bells). The staircase falls and climbs by itself; everywhere else it is a true hocket: a tine or a string
   needs two or three sixteenths before it can sound again and a mallet two, so the line is dealt out until
   nobody is asked for more than it has. The belt plays the line's bones, every other note of it or fewer,
   which turn out to be a nursery tune (E C E, E C D).

   TIME. 2/4 at 168 (a sixteenth = .089 s). 110 bars, 220 beats, 78.6 s. "b" below is the bar in his score (from
   0, 101 of them); ours has 4 sleeping bars in front, two bars for the swat (after b53), 4 for the last note.

   FORM (our bars from 0; beat = 2 × bar):
     SLEEP   0     the hive asleep: a drone, a heartbeat, a snore
     WAKE    4     b0    the line falls from the top of the stairs, E6 to B3
     FLIGHT 10     b6    the theme, A minor, very light: the grand and the kalimba   · 18 b14 in D minor
     BUZZ   26     b22   the angry held notes, A against G#/Bb, the wedge that opens · 34 b30 a fourth higher
     CLIMB  42     b38   G minor, up to the top E, and the great fall
     LAND   48     b44   it hovers, it lands; pizzicato E C A F A C
     HUM    54     b50   it sits. The marble's tune (E A G E | F C), tiptoe
     SWAT   58           one hit, and nothing at all; then, from somewhere: bzz?
     FLEE   60     b54   two octaves straight up
     RECAP  64     b58   the theme an octave higher, the galop · 72 b66 in D minor
     HIGH   80     b74   at the top: everyone
     FALL   92     b86   from A6 down three octaves; the second swat
     TAUNT  96     b90   it hangs about, louder and louder
     FLICK 100.5   b94   the last flick, E4 to A6: kalimba, grand, staircase and marimba, bells
     TOP   104     b98 · CHORD 105 b99, the third swat · LAST 106 b100 (8 beats) · END 110 */

import { velGain } from '../../dynamics.js';

// ---- helpers ---------------------------------------------------------------------------------
const PC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const num = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return PC.indexOf(m[1]) + 12 * (+m[2] + 1); };
const name = k => PC[((k % 12) + 12) % 12] + (Math.floor(k / 12) - 1);
const up = (n, s) => name(num(n) + s);
const r4 = x => +x.toFixed(4);
const v2 = x => +Math.max(.04, Math.min(1, x)).toFixed(2);
const sum = l => l.reduce((s, [, d]) => s + d, 0);
const B = b => 2 * (b < 54 ? b + 4 : b + 6);                            // his bar → our beat
const chord = (at, notes, v, d) => notes.map((n, i) => [r4(at), n, v2(v * (1 - .04 * i)), d]);

const SLEEP = 0, WAKE = B(0), FLIGHT = B(6), FLIGHT_D = B(14), BUZZ = B(22), BUZZ_D = B(30), CLIMB = B(38), LAND = B(44), HUM = B(50),
      SWAT = 116, FLEE = B(54), RECAP = B(58), RECAP_D = B(66), HIGH = B(74), FALL = B(86), TAUNT = B(90), FLICK = B(94) + 1,
      TOP = B(98), CHORD = B(99), LAST = B(100), END = LAST + 8;

// ---- THE BEE ---------------------------------------------------------------------------------------
// his line is built of a few one-bar shapes, each a row of semitones from its first note
const SHAPE = {
  drop:  [0, -1, -2, -3, -2, -3, -4, -5],       // E D# D C# D C# C B
  slide: [0, -1, -2, -3, -4, -5, -6, -7],
  turn:  [0, -1, -2, -3, -4, 1, 0, -1],         // E D# D C# C F E D#     the theme
  back:  [0, -1, -2, -3, -4, -3, -2, -1],       // E D# D C# C C# D D#
  rise:  [-4, -3, -2, -1, 0, 1, 0, -1],         // C C# D D# E F E D#
  leap:  [-4, -3, -2, -1, 0, 2, 3, 4],          // C C# D D# E F# G G#    (into the new key)
  hover: [0, 1, 0, -1, 0, 1, 0, -1],            // E F E D# E F E D#
  hump:  [0, 1, 2, 3, 4, 3, 2, 1],              // A A# B C C# C B A#
  climb: [0, 1, 2, 3, 4, 5, 6, 7],
  whole: [0, 2, 0, 2, 0, 2, 0, 2],              // A B A B: the angry note
  half:  [1, -1, 1, -1, 1, -1, 1, -1],          // Bb G# round an A
};
const bar = (sh, n) => SHAPE[sh].map(s => up(n, s));
const say = s => s.split(' ').map(n => n === '.' ? null : n);
const LINE = new Map(), WHO = new Map();
/** from his bar b on: [shape, note | 0, 'the notes'], who]… one entry a bar; who = one letter a sixteenth */
const bee = (b, ...bars) => bars.forEach(([sh, n, who], i) => { LINE.set(b + i, sh ? bar(sh, n) : say(n)); WHO.set(b + i, who.replace(/ /g, '')); });
bee(0,  ['drop', 'E6', 'ssss ssss'], ['slide', 'C6', 'ssss ssss'], ['drop', 'E5', 'dddd mkmk'], ['slide', 'C5', 'dddd kkkk'], ['drop', 'E4', 'dddd kkkk'], ['drop', 'E4', 'dddd kkkk']);
bee(6,  ['turn', 'E4', 'dddd kkkk'], ['back', 'E4', 'dddd kkkk'], ['turn', 'E4', 'dddd kkkk'], ['back', 'E4', 'dddd kkkk'],
        ['drop', 'E4', 'dddd kkkk'], ['rise', 'E4', 'dddd ddkk'], ['drop', 'E4', 'dddd kkkk'], ['leap', 'E4', 'dddd kkkk']);
bee(14, ['turn', 'A4', 'mdmd mkmk'], ['back', 'A4', 'mdmd mkmk'], ['turn', 'A4', 'mdmd mkmk'], ['back', 'A4', 'mdmd mkmk'],
        ['drop', 'A4', 'mdmd mkmk'], ['rise', 'A4', 'mdmd mkmk'], ['drop', 'A4', 'mdmd mkmk'], ['rise', 'A4', 'mdmd mkmk']);
bee(22, ['whole', 'A4', 'kkdd kkdd'], ['half', 'A4', 'ddkk ddkk'], ['whole', 'A4', 'kkdd kkdd'], ['half', 'A4', 'ddkk ddkk'],
        ['hover', 'A4', 'dkkd ddkk'], ['hover', 'A4', 'dkkd ddkk'], ['hump', 'A4', 'dkkd kkdd'], ['hump', 'A4', 'dkkd kkdd']);
bee(30, ['whole', 'D5', 'msms mdms'], ['half', 'D5', 'mdmk mdmk'], ['whole', 'D5', 'msms mdms'], ['half', 'D5', 'mdmk mdmk'],
        ['hover', 'D5', 'mdmd mdmk'], ['hover', 'D5', 'mdmd mdmk'], ['hump', 'D5', 'dddd smsm'], ['hump', 'D5', 'dddd ssdd']);
bee(38, ['turn', 'D6', 'ssss ssss'], ['back', 'D6', 'ssss ssss'], ['drop', 'D6', 'ssss ssss'], [0, 'A#5 B5 C6 C#6 C6 C#6 D6 D#6', 'ssss ssss'],
        ['drop', 'E6', 'ssss ssss'], ['slide', 'C6', 'ssss ssss']);
bee(44, ['hover', 'E5', 'mdmd msmd'], ['hover', 'E5', 'mdmd msmd'], ['hover', 'E5', 'mdmd msmd'], ['hover', 'E5', 'mdmd msmd'],
        ['drop', 'E4', 'dddd kkkk'], ['slide', 'C4', 'mtmt mtmt']);
bee(50, ['hover', 'E4', 'kkdd kkdd'], ['hover', 'E4', 'kkdd kkdd'], [0, 'E4 F4 . . E4 F4 . .', 'kk.. kk..'], [0, 'E4 F4 . . . . . .', 'kk.. ....']);
bee(54, ['climb', 'E3', 'mtmt mtmt'], ['climb', 'C4', 'dddd dddd'], ['climb', 'G#4', 'kkkk dddd'], ['hover', 'E5', 'mdmd smsm']);
bee(58, ['turn', 'E5', 'dddd mdmd'], ['back', 'E5', 'dmdm kmdm'], ['turn', 'E5', 'dddd mdmd'], ['back', 'E5', 'dmdm kmdm'],
        ['drop', 'E5', 'dddd mkmd'], ['rise', 'E5', 'dddd smsm'], ['drop', 'E5', 'dddd mkmd'], ['leap', 'E5', 'dddd ssss']);
bee(66, ['turn', 'A5', 'ssss msms'], ['back', 'A5', 'msms ssss'], ['turn', 'A5', 'ssss msms'], ['back', 'A5', 'ssss msms'],
        ['drop', 'A5', 'ssss dddd'], ['rise', 'A5', 'smsm msms'], ['back', 'A5', 'ssss msms'], [0, 'A5 B5 C6 D6 E6 F6 E6 D#6', 'msms mbms']);
bee(74, ['turn', 'E6', 'ssss msms'], ['back', 'E6', 'msms msms'], ['turn', 'E6', 'msms mbms'], ['back', 'E6', 'smsm msms'],
        [0, 'E6 . G#5 A5 A#5 B5 C6 C#6', 'm.ms msms'], ['drop', 'D6', 'msms ssss'], ['climb', 'G#5', 'ssss msms'], ['hover', 'E6', 'ssss msms'],
        [0, 'E6 . G#5 A5 A#5 B5 C6 C#6', 'm.ms msms'], ['drop', 'D6', 'msms mbms'], ['climb', 'G#5', 'msms msms'], [0, 'E6 F6 E6 D#6 E6 F#6 G6 G#6', 'msms mbmb']);
bee(86, ['drop', 'A6', 'mbmb mbsb'], ['slide', 'F6', 'ssss msms'], ['drop', 'A5', 'ssss msms'], ['slide', 'F5', 'mdmd mdmk'],
        [0, 'A4 A#4 A4 G#4 A#4 G#4 A#4 G#4', 'mdmk mdmk'], [0, 'A4 A4 B4 A4 C5 A4 D5 A4', 'mkmd mkmd'], [0, 'E5 F5 E5 D#5 F5 D#5 F5 D#5', 'mdmd smsm'], [0, 'E5 E4 F#5 E4 G5 E4 G#5 E4', 'mkmd mkmd'],
        [0, 'A5 . . . E4 F4 F#4 G4', 'm... kkkk'], ['climb', 'G#4', 'dddd kddd'], ['climb', 'E5', 'msms msms'], [0, 'C6 C#6 D6 D#6 E6 F#6 G6 G#6', 'msms mbmb']);

// how loud the bee is, bar by bar: [his bar, level]…, straight lines between
const LOUD = [[0, .9], [3, .7], [5, .42], [6, .4], [13, .5], [14, .55], [21, .6], [22, .5], [25, .55], [26, .5], [29.9, .82], [30, .6], [33, .64], [34, .6], [37.9, .92], [38, .8],
              [42, 1], [43, .85], [44, .55], [47, .35], [49, .3], [50, .24], [53, .16], [54, .5], [57, .85], [58, .66], [65, .75], [66, .74], [73, .92], [74, .9], [85.9, 1],
              [87, .9], [89.9, .6], [90, .45], [93.9, .85], [94, .5], [94.5, .36], [96, .55], [98, 1]];
const curve = (K, x) => { let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; const [a, va] = K[i], [b, vb] = K[i + 1]; return va + (vb - va) * Math.max(0, Math.min(1, (x - a) / (b - a))); };
const loud = b => curve(LOUD, b);

const P = { staircase: [], marimba: [], kalimba: [], dulcimer: [], harpcolumn: [], bass: [], tonguedrum: [], bowwheel: [], theremin: [], horns: [], handbells: [] };
const put = (k, ev) => P[k].push(...ev);
const HAND = { k: 'kalimba', d: 'dulcimer', m: 'marimba', s: 'staircase', t: 'tonguedrum', b: 'handbells' };
const LEAN = [1, .7, .8, .7, .92, .7, .8, .7];                          // the bar's lilt
for (const [b, l] of LINE) l.forEach((n, i) => { const w = HAND[WHO.get(b)[i]];
  if (n && w) put(w, [[r4(B(b) + i / 4), n, v2((loud(b + i / 8) * LEAN[i]) ** (w === 'dulcimer' || w === 'tonguedrum' ? .5 : 1)), w === 'dulcimer' ? .8 : .2]]); });   // (the grand's soft hammers and the tongue drum vanish in a crowd: they play up)
// ---- THE BELT: the bones of it -------------------------------------------------------------------------
/** every other sixteenth of his bars b…b+n−1, `o` semitones up */
const bones = (b, n, o, k) => Array.from({ length: 4 * n }, (_, i) => [up(LINE.get(b + (i >> 2))[(i % 4) * 2], o), .5, v2(loud(b + i / 4) * k * [1, .8, .9, .8][i % 4])]);
/** …every beat of them */
const beats = (b, n, o, k) => Array.from({ length: 2 * n }, (_, i) => [up(LINE.get(b + (i >> 1))[(i % 2) * 4], o), 1, v2(loud(b + i / 2) * k)]);
const lilt = (a, b, c, v) => [[a, 1, v], [b, .5, v2(v * .8)], [c, .5, v2(v * .85)]];
const lead = [
  ['E5', 4, .2], ['A5', 3, .22], ['E5', 1, .3],                                                         // SLEEP
  ...beats(0, 6, 0, .9).map(([n, d, v], i) => [i < 8 ? n : up(n, 12), d, v]),                            // WAKE
  ...[0, 1].flatMap(() => [...lilt('E5', 'C5', 'E5', .5), ...lilt('E5', 'C5', 'D5', .5)]), ...bones(10, 4, 12, 1.05),          // FLIGHT
  ...[0, 1].flatMap(() => [...lilt('A5', 'F5', 'A5', .6), ...lilt('A5', 'F5', 'G5', .6)]), ...bones(18, 4, 12, 1),
  ['A5', 1, .7], ['A5', 1, .5], ['A#5', 2, .75], ['A5', 1, .7], ['A5', 1, .5], ['A#5', 2, .8],           // BUZZ: the held notes
  ['A5', 1, .5], ['A5', 1, .52], ['A5', 1, .55], ['A5', 1, .58], ...bones(28, 2, 12, .95),
  ['D6', 1, .75], ['D6', 1, .55], ['D#6', 2, .8], ['D6', 1, .75], ['D6', 1, .55], ['D#6', 2, .85],
  ['D6', 1, .55], ['D6', 1, .58], ['D6', 1, .62], ['D6', 1, .66], ...bones(36, 2, 12, .95),
  ...lilt('D6', 'A#5', 'D6', .85), ...lilt('D6', 'A#5', 'C6', .85), ...bones(40, 2, 0, 1), ...beats(42, 2, 0, 1),                 // CLIMB
  ['E5', 1, .6], ['E5', .5, .55], ['C5', .5, .5], ['A4', .5, .5], ['F4', .5, .45], ['A4', .5, .48], ['C5', .5, .5],               // LAND: his pizzicato
  ['E5', 1, .55], ['E5', .5, .5], ['C5', .5, .45], ['A4', .5, .45], ['F4', .5, .4], ['A4', .5, .42], ['C5', .5, .44], ['E5', 4, .42],
  ['E5', 1.5, .42], ['A5', .5, .4], ['G5', 1, .46], ['E5', 1, .4], ['F5', 3, .46], ['C5', 1, .36],       // HUM: the marble's own tune, in his A minor
  ['E5', 4, .5],                                                                                         // SWAT: straight up in the air (its string may not ring into the empty bar)
  ...beats(54, 3, 12, .95), ['E6', 1, .8], ['E6', 1, .85],                                               // FLEE
  ...[0, 1].flatMap(() => [...lilt('E5', 'C5', 'E5', .72), ...lilt('E5', 'C5', 'D5', .72)]), ...bones(62, 4, 0, 1.02),
  ...[0, 1].flatMap(() => [...lilt('A5', 'F5', 'A5', .8), ...lilt('A5', 'F5', 'G5', .8)]), ...bones(70, 4, 0, 1.02),                                                    // RECAP
  ...[0, 1].flatMap(() => [...lilt('E6', 'C6', 'E6', .95), ...lilt('E6', 'C6', 'D6', .95)]),             // HIGH
  ...[['E6', 1, 1], ['E6', .5, .95]].flatMap(last => [['E6', .5, .95], ['G#5', .5, .85], ['A#5', .5, .88], ['C6', .5, .9], ['D6', 1, .95], ['C6', 1, .85], ['G#5', 1, .88], ['C6', 1, .92], ['E6', 1, 1], last]), ['G6', .5, 1],
  ...beats(86, 4, 0, 1),                                                                                 // FALL
  ['A4', 1, .5], ['A#4', 1, .55], ...bones(91, 1, 0, 1), ['E5', 1, .72], ['F5', 1, .76], ...bones(93, 1, 0, 1),                      // TAUNT
  ['A5', 1, .9], ...beats(94, 4, 0, .9).slice(1),                                                        // FLICK
  ['A6', 2, 1], ['A5', 2, 1], ['A4', 8, .85],                                                            // TOP, CHORD, and the way out
];

// ---- HIS HARMONY ----------------------------------------------------------------------------------------
// the pizzicato, one chord a beat (harp: the notes; bass: the root)
const CH = {
  Am: [['A2', 'E3', 'C4'], 'A1'], am: [['E3', 'A3', 'C4'], 'A1'], F: [['F3', 'A3', 'C4'], 'F2'], E7: [['D3', 'G#3', 'B3'], 'E2'], A7: [['G3', 'C#4', 'E4'], 'A1'],
  Dm: [['F3', 'A3', 'D4'], 'D2'], G: [['G3', 'B3', 'D4'], 'G2'], Gm: [['G3', 'A#3', 'D4'], 'G2'], Cm: [['G3', 'C4', 'D#4'], 'C2'], Co: [['F#3', 'C4', 'D#4'], 'C2'],
  D: [['F#3', 'A3', 'D4'], 'D2'], Bo: [['F3', 'B3', 'D4'], 'B1'], '.': null,
};
/** 'Am . | Am F | …' from his bar b, one word a beat */
const HARM = new Map();
const harm = (b, s) => s.split('|').forEach((x, i) => { const [p, q] = x.trim().split(/\s+/); HARM.set(b + i, [p, q]); });
harm(6,  'Am . | am . | Am . | am . | Am F | am E7 | am F | am E7');
harm(14, 'A7 Dm | Dm G | Dm . | Dm G | Dm Gm | Dm A7 | Dm Gm | Dm A7');
harm(38, 'Gm . | Gm Cm | Gm Co | Gm Dm | E7 . | . .');
harm(58, 'Am . | am . | Am . | am . | Am F | am E7 | am F | am E7');
harm(66, 'A7 Dm | Dm G | Dm . | Dm G | Dm Gm | Dm A7 | Dm Dm | am E7');
harm(74, 'Am am | am Am | Am am | am D | Am . | Bo . | Am . | E7 E7 | Am . | Bo . | Am . | E7 .');
harm(86, 'Am . | Dm . | Am A7 | Dm .');
for (const [b, two] of HARM) two.forEach((c, j) => { if (!CH[c]) return; const [ns, root] = CH[c], v = loud(b + j / 2), big = b >= 58;
  if (!(b % 2 && b < 10 && !j) && b !== 79 && b !== 83) put('harpcolumn', chord(B(b) + j, ns, v2(.35 + .6 * v), .5));
  if (b >= 10 || !(b % 2)) put('bass', [[B(b) + j, root, v2(.3 + .65 * v), .6]]);
  if (big) put('tonguedrum', [[B(b) + j + .5, { A: c === 'A7' ? 'A3' : 'C4', a: 'E4', F: 'A3', E: 'B3', D: 'D4', G: 'D4', C: 'D4', B: 'D4' }[c[0]], v2(.25 + .45 * v)]]); });      // the galop's after-beats
// the answers in the empty bars: C . A
for (const b of [7, 9]) put('tonguedrum', [[B(b), 'C4', .42], [B(b) + 1, 'A3', .4]]);
for (let b = 14; b < 22; b++) put('tonguedrum', [[B(b) + .5, 'D4', .3], [B(b) + 1.5, 'A3', .28]]);
// b78 and b82: pizzicato A F | D B D F over the hum of the line
for (const b of [78, 82]) put('tonguedrum', [[B(b) + 1.5, 'F4', 1, .4]]), put('harpcolumn', [['A4', 1], ['D4', 2.5], ['B3', 3], ['D4', 3.5]].map(([n, t]) => [B(b) + t, n, .85, .4]));

// SLEEP: the drone, the heartbeat, the snore (in through the nose, out through the teeth)
put('bowwheel', [[0, 'A2', .3, 3.8], [0, 'E3', .26, 3.8], [4, 'A2', .32, 3.6], [4, 'E3', .28, 3.6]]);
put('tonguedrum', [[0, 'A3', .4], [.5, 'A3', .28], [2, 'A3', .38], [2.5, 'A3', .26], [4, 'A3', .38], [4.5, 'A3', .26], [6, 'A3', .4], [6.5, 'A3', .3]]);
put('theremin', [[.5, 'A3', .5, .5], [1, 'D4', .55, .9], [2.25, 'A4', .34, .48], [2.75, 'G4', .3, .48], [3.25, 'E4', .26, .6],
                 [4.5, 'A3', .5, .5], [5, 'D4', .58, .9], [6.25, 'A4', .36, .48], [6.75, 'G4', .34, .2]]);          // (the second one is cut short)
put('marimba', [[0, 'A2', .2, 3.4], [4, 'A2', .22, 3]]);
// WAKE: E7, twice, his two big arpeggios
for (const [b, v] of [[0, 1], [2, .75]]){ put('harpcolumn', chord(B(b), ['E3', 'G#3', 'B3', 'E4'], v, 1)); put('bass', [[B(b), 'E2', v, 2]]);
  put('horns', chord(B(b), ['G#3', 'B3', 'D4'], v * .9, .4)); }

// BUZZ: the angry notes. Bows and horns hold them, the theremin leans on them, everything jumps on the Bb
const buzz = (b, o, v) => {
  const t = n => up(n, o);
  for (const k of [0, 2]){
    put('bowwheel', [...chord(B(b + k), o ? ['A3', 'D4'] : ['A3', 'E4'], v * .75, 1.7), ...chord(B(b + k + 1), o ? ['C#4', 'D#4'] : ['G#3', 'A#3', 'D4'], v, 1.7)]);
    put('horns', chord(B(b + k + 1), o ? ['G3', 'A#3', 'C#4', 'D#4'] : ['F3', 'G#3', 'A#3', 'D4'], v, .9));
    put('harpcolumn', chord(B(b + k), o ? ['D3', 'A3', 'D4'] : ['A2', 'E3', 'A3'], v * .8, .5)); put('bass', [[B(b + k), o ? 'D2' : 'A1', v, .8], [B(b + k + 1), o ? 'C#2' : 'F2', v, 1.4]]);
    put('theremin', [[B(b + k), t('A4'), v * 1.05, .9], [B(b + k) + 1, t('A4'), v * 1.05, .45], [B(b + k) + 1.5, t('B4'), v * 1.1, .45],
                     ...[0, 1, 2, 3].map(i => [B(b + k + 1) + i / 2, t(i % 2 ? 'G#4' : 'A#4'), v * 1.25, .48])]); }
  // his wedge: A · Ab Bb · G B · F# C · F C#, two horns walking apart, and holding (an augmented chord: they are stuck)
  const W = o ? [['D4'], ['C#4', 'D#4'], ['C4', 'E4'], ['B3', 'F3'], ['A#3', 'F#3', 'D4']] : [['A3'], ['G#3', 'A#3'], ['G3', 'B3'], ['F#3', 'C4'], ['F3', 'A3', 'C#4']];
  [[4, 0, 0], [5, 1, 1], [6, 0, 0], [6.5, 1, 1], [7, 2, 2], [7.5, 3, 3]].forEach(([t, w], i) => put('horns', chord(B(b + 2) + t, W[w], v * (.6 + .05 * i), .4)));
  put('horns', chord(B(b + 6), W[4], v * .95, 3.6));
  put('bowwheel', chord(B(b + 6), o ? ['A#3', 'D4'] : ['A3', 'C#4'], v * .9, 3.6));
  put('bass', [[B(b + 4), o ? 'D2' : 'A1', v * .7, .6], [B(b + 5), o ? 'D2' : 'A1', v * .75, .6], [B(b + 6), o ? 'A#1' : 'F2', v, 1.5], [B(b + 7), o ? 'A#1' : 'F2', v, 1.5]]);
};
buzz(22, 0, .62); buzz(30, 5, .74);
// CLIMB: long bows under the galop; the theremin rides the top line down
put('bowwheel', [...chord(B(38), ['G3', 'A#3', 'D4'], .8, 2.8), ...chord(B(39) + 1, ['G3', 'C4', 'D#4'], .8, .9), ...chord(B(40), ['G3', 'A#3', 'D4'], .82, .9), ...chord(B(40) + 1, ['C4', 'D#4'], .84, .9),
                 ...chord(B(41), ['G3', 'A#3', 'D4'], .86, .9), ...chord(B(41) + 1, ['A3', 'D4'], .88, .9), ...chord(B(42), ['E3', 'G#3', 'B3', 'D4'], 1, 3.4)]);
put('horns', [...chord(B(38), ['G3', 'A#3', 'D4'], .8, .4), ...chord(B(39) + 1, ['G3', 'C4', 'D#4'], .8, .4), ...chord(B(40) + 1, ['F#3', 'C4', 'D#4'], .85, .4), ...chord(B(41) + 1, ['F3', 'A3', 'D4'], .9, .4), ...chord(B(42), ['G#3', 'B3', 'D4', 'E4'], 1, 1.8)]);
put('theremin', [[B(42), 'E5', .8, .95], [B(42) + 1, 'D5', .76, .95], [B(43), 'C5', .7, .95], [B(43) + 1, 'G#4', .62, .9]]);
// LAND: his pizzicato, E C A F A C, twice; the wings slow down
for (const b of [44, 46]) put('harpcolumn', [[B(b), 'E4', .6, .5], [B(b) + 1, 'E4', .55, .5], [B(b) + 1.5, 'C4', .5, .5], [B(b) + 2, 'A3', .5, .5], [B(b) + 2.5, 'F3', .5, .5], [B(b) + 3, 'A3', .5, .5], [B(b) + 3.5, 'C4', .5, .5]]);
put('harpcolumn', [[B(48), 'E4', .5, 1]]); put('bass', [[B(44), 'A1', .6, 1], [B(46), 'A1', .5, 1], [B(48), 'E2', .4, 1]]);
put('theremin', [[B(48), 'E4', .64, .45], [B(48) + .5, 'D4', .6, .45], [B(48) + 1, 'D4', .57, .45], [B(48) + 1.5, 'C4', .54, .45], [B(49), 'C4', .51, .45], [B(49) + .5, 'A#3', .48, .45], [B(49) + 1, 'G#3', .45, .45], [B(49) + 1.5, 'F3', .42, .9]]);
// HUM: the marble's tune on the belt, and an octave up a choir of small bells; tiptoe, closer, closer
put('handbells', [['E6', 0, 1.5], ['A6', 1.5, .5], ['G6', 2, 1], ['E6', 3, 1], ['F6', 4, 3], ['C6', 7, 1]].map(([n, t, d]) => [HUM + t, n, t % 4 ? .4 : .46, d]));
put('tonguedrum', [['A3', 0], ['C4', 1], ['E4', 2], ['C4', 3], ['F3', 4], ['A3', 5], ['C4', 6], ['A3', 7], ['C4', 7.5]].map(([n, t]) => [HUM + t, n, v2(.26 + .025 * t)]));
put('bass', [[HUM, 'A1', .32, .5], [HUM + 2, 'A1', .32, .5], [HUM + 4, 'F2', .36, .5], [HUM + 6, 'F2', .4, .5]]);
put('bowwheel', chord(HUM + 4, ['A3', 'C4'], .24, 2.8)); put('handbells', [[HUM + 6, 'F6', .26, 1]]);          // (the long F must not sink)
// SWAT. Then, from somewhere else in the room:
put('horns', chord(SWAT, ['F3', 'G#3', 'B3', 'D4'], 1, .45)); put('bass', [[SWAT, 'E2', 1, .4]]); put('harpcolumn', chord(SWAT, ['E3', 'G#3', 'D4'], .9, .2));      // (what rings on is taken out by master.gain: the next bar is EMPTY)
put('theremin', [[SWAT + 2.75, 'E5', .85, .48], [SWAT + 3.25, 'F5', .8, .4]]);
// FLEE
put('bowwheel', [[FLEE, 'E3', .45, 3.6], [FLEE + 4, 'E3', .7, 3.6], [FLEE + 4, 'B3', .66, 3.6]]); put('bass', [[FLEE, 'E2', .6, 1], [FLEE + 2, 'E2', .65, 1], [FLEE + 4, 'E2', .72, 1], [FLEE + 6, 'E2', .8, 1]]);
put('tonguedrum', Array.from({ length: 8 }, (_, i) => [FLEE + 4 + i / 2, 'E3', v2(.34 + .07 * i)]));          // (a pedal, knocking faster and louder at the door of the theme)
// RECAP: horns on the after-beats, bows from the D minor on
for (let b = 62; b < 74; b++) HARM.get(b).forEach((c, j) => CH[c] && put('horns', chord(B(b) + j + .5, { A: c === 'A7' ? ['G3', 'C#4'] : ['A3', 'C4'], a: ['A3', 'C4'], F: ['A3', 'C4'], E: ['G#3', 'D4'], D: ['A3', 'D4'], G: c === 'G' ? ['B3', 'D4'] : ['A#3', 'D4'] }[c[0]], .5 + .02 * (b - 62), .25)));
put('bowwheel', [...chord(B(66), ['A3', 'D4'], .6, 3.6), ...chord(B(68), ['A3', 'D4'], .64, 3.6), ...chord(B(70), ['A3', 'D4'], .68, 3.6), ...chord(B(72), ['A3', 'D4'], .74, 1.8), ...chord(B(73), ['A3', 'C4', 'E4'], .8, .9), ...chord(B(73) + 1, ['G#3', 'B3', 'D4'], .84, .9)]);
// HIGH: everyone
const FULL = { Am: ['E3', 'A3', 'C4', 'E4'], D: ['A3', 'D4'], Bo: ['G#3', 'B3', 'D4'], E7: ['E3', 'G#3', 'B3', 'D4'] };
// three steps up. b74: the galop, no more than that; b78: the bows and horns hold, the theremin sings; b82: everyone, and bells
for (let b = 74; b < 78; b++) HARM.get(b).forEach((c, j) => CH[c] && put('horns', chord(B(b) + j + .5, c === 'D' ? ['F#3', 'D4'] : ['A3', 'C4'], .78, .25)));
[[78, 'Am', 1.8, .78], [79, 'Bo', 1.8, .78], [80, 'Am', 1.8, .82], [81, 'E7', 1.8, .86], [82, 'Am', 1.8, .95], [83, 'Bo', 1.8, .95], [84, 'Am', 1.8, 1], [85, 'E7', .9, 1]].forEach(([b, c, d, v]) => {
  put('bowwheel', chord(B(b), FULL[c], v, d)); put('horns', chord(B(b), FULL[c].slice(-3), v, d)); });
// the marble grand gallops under the staircase and the mallets, all the way from the D minor on
for (let b = 66; b < 86; b++) HARM.get(b).forEach((c, j) => { const w = (CH[c] ? c : HARM.get(b)[0]); if ((b === 70 && j) || b === 73 || (b === 85 && j)) return;
  put('dulcimer', chord(B(b) + j + .5, { A7: ['C#4', 'E4', 'G4'], Am: ['C4', 'E4', 'A4'], am: ['C4', 'E4', 'A4'], D: ['D4', 'F#4', 'A4'], Dm: ['D4', 'F4', 'A4'], Gm: ['D4', 'G4', 'A#4'], G: ['D4', 'G4', 'B4'], Bo: ['D4', 'F4', 'G#4'], E7: ['D4', 'E4', 'G#4'] }[w], b < 74 ? .34 + .02 * (b - 66) : b < 78 ? .5 : b < 82 ? .62 : .78, .3)); });
{ let t = B(78); for (const [n, d] of [['E5', 2], ['D5', 2], ['C5', 2], ['E5', 2], ['A5', 2], ['B5', 2], ['C6', 2], ['B5', 1]]){ put('theremin', [[t, n, t < B(82) ? .78 : .92, d * .97]]); t += d; } }   // a descant: the peaks of his line, held; then up over the top
for (let b = 66; b < 73; b++) put('handbells', [[B(b), 'A5', .3 + .02 * (b - 66), .4]]);                  // (a little bell on each of the bee's corners)
put('handbells', [[B(77), 'E6', .5, .5], [B(81), 'E6', .55, .5], [B(82), 'A6', .8, 1.2], [B(82), 'E6', .7, 1.2], [B(83), 'D6', .75, 1.2], [B(84), 'A6', .85, 1.2], [B(84), 'C6', .7, 1.2], [B(85), 'E6', .85, .8]]);
// FALL: the second swat, on the top A; then the floor goes from under everybody
put('horns', chord(FALL, ['A3', 'C4', 'E4'], 1, .25)); put('horns', [...chord(FALL + 2, ['F3', 'A3', 'D4'], .9, 1.8), ...chord(FALL + 4, ['A3', 'C4', 'E4'], .8, .4), ...chord(FALL + 5, ['G3', 'C#4'], .76, .4), ...chord(FALL + 6, ['F3', 'D4'], .7, 1.8)]);
put('bowwheel', [...chord(FALL + 2, ['A3', 'D4'], .9, 1.8), ...chord(FALL + 4, ['A3', 'E4'], .75, 1.8), ...chord(FALL + 6, ['A3', 'D4'], .6, 1.8)]);
put('theremin', [[FALL + 2, 'F5', .8, .95], [FALL + 3, 'C#5', .75, .9]]);
// TAUNT: his inner line A G# G F, and the dominant
put('harpcolumn', [[TAUNT, 'A3', .5, .5], ...chord(TAUNT + 1, ['G#3', 'A#3'], .55, .5), [TAUNT + 2, 'A3', .55, .4], [TAUNT + 2.5, 'G#3', .58, .4], [TAUNT + 3.5, 'F3', .64, .4],
                   ...chord(TAUNT + 4, ['E3', 'C4'], .7, .5), ...chord(TAUNT + 5, ['D3', 'A3'], .72, .5), ...chord(TAUNT + 6, ['D3', 'B3'], .8, .5), ...chord(TAUNT + 7, ['D3', 'G#3', 'B3'], .88, .5)]);
put('bass', [[TAUNT, 'A1', .55, 1], [TAUNT + 2, 'A1', .6, 1], [TAUNT + 3, 'G2', .62, .4], [TAUNT + 4, 'E2', .75, 1], [TAUNT + 6, 'E2', .85, 1], [TAUNT + 8, 'A1', 1, .5]]);
put('bowwheel', [[TAUNT, 'A2', .4, 3.6], [TAUNT + 4, 'E3', .65, 3.6]]);
put('horns', [...chord(TAUNT + 6, ['G#3', 'B3', 'D4'], .75, 1.7), ...chord(TAUNT + 8, ['A3', 'C4', 'E4'], .9, .35)]); put('harpcolumn', chord(TAUNT + 8, ['A2', 'E3', 'C4'], .9, .5));
// FLICK: his three soft chords under the last run, then the two bangs, and the floor
for (const [b, v] of [[96, .5], [97, .62]]){ put('harpcolumn', chord(B(b), CH.Am[0], v, 1)); put('bass', [[B(b), 'A1', v, 1]]); }
for (const [t, v] of [[TOP, .95], [CHORD, 1]]){ put('horns', chord(t, ['A3', 'C4', 'E4'], v, .35)); put('harpcolumn', chord(t, ['A2', 'E3', 'C4', 'A4'], v, .6)); put('bass', [[t, 'A1', v, .8]]);
  put('handbells', chord(t, t === TOP ? ['A6'] : ['E6', 'C6', 'A5'], v, 1.4)); }
put('dulcimer', chord(CHORD, ['C4', 'E4', 'A4', 'C5', 'E5'], .95, .8)); put('marimba', chord(CHORD, ['A4', 'E5', 'A5'], .95, .3)); put('kalimba', chord(CHORD, ['C4', 'E4', 'A4'], .9, .3));
put('bass', [[LAST, 'A1', .95, 4]]); put('marimba', [[LAST, 'A2', .5, 3]]); put('bowwheel', [[LAST, 'A2', .4, 4]]); put('tonguedrum', [[LAST, 'A3', .6]]); put('harpcolumn', [[LAST, 'A2', .8, 4]]);
// …and a long way off, on its way out by the window
put('theremin', [['A4', 3.25], ['A#4', 3.75], ['A4', 4.25], ['G#4', 4.75], ['A4', 5.25], ['D5', 5.75]].map(([n, t], i) => [LAST + t, n, v2(.6 - .045 * i), i === 5 ? .28 : .48]));

// ---- DRUMS ------------------------------------------------------------------------------------------------
const D = {};
const hit = (l, b, v, c) => (D[l] ||= []).push(c ? [r4(b), v2(v), c] : [r4(b), v2(v)]);
const over = (b0, b1, f) => { for (let b = b0; b < b1; b++) f(B(b), b); };
hit('crash', WAKE, .55); hit('kick', WAKE, .8); hit('kick', B(2), .6);
over(10, 14, t => { hit('hat', t + .5, .2); hit('hat', t + 1.5, .24); });
over(14, 22, t => { hit('kick', t, .4); hit('hat', t + .5, .3); hit('hat', t + 1, .2); hit('hat', t + 1.5, .34); });
for (const [b, v] of [[22, .62], [30, .8]]){
  for (const k of [0, 2]){ hit('kick', B(b + k), v); hit('kick', B(b + k + 1), v); hit('floorHigh', B(b + k + 1), v); hit('tomLow', B(b + k + 1) + 1, v * .6); hit('tomLow', B(b + k + 1) + 1.5, v * .7); hit('splash', B(b + k + 1), v * .6); }
  for (let i = 0; i < 16; i++) hit('hat', B(b + 4) + i / 4, v * (.24 + .02 * i) * (i % 2 ? .7 : 1));
  for (let i = 0; i < 16; i++) hit('snare', B(b + 6) + i / 4, v * (.2 + .05 * i)); }
const galop = (b0, b1, v, l = 'hat') => over(b0, b1, t => { for (const j of [0, 1]){ hit('kick', t + j, v * (j ? .75 : 1)); hit('snare', t + j + .5, v * (j ? .7 : .58)); }
  for (let i = 0; i < 4; i++) hit(l, t + i / 2, v * (i % 2 ? .5 : .34)); });
hit('crash', CLIMB, .75); galop(38, 42, .74); hit('crash', B(42), .95); hit('kick', B(42), 1); hit('snare', B(42), .8);
const tumble = (t, v) => ['tomHigh', 'tomHigh', 'tomHiMid', 'tomHiMid', 'tomMid', 'tomLow', 'floorHigh', 'floorHigh'].forEach((l, i) => hit(l, t + i / 4, v * (1 - .04 * i)));
tumble(B(43), .8);
hit('hat', HUM + 6, .1); hit('hat', HUM + 7, .14);
for (const l of ['kick', 'snare', 'clap']) hit(l, SWAT, 1); hit('china', SWAT, 1, .4); hit('crash', SWAT, 1, .3); hit('floorHigh', SWAT, 1);                      // SWAT
for (let i = 0; i < 16; i++) hit('hat', FLEE + i / 2, .2 + .02 * i); for (let i = 0; i < 8; i++) hit('snare', B(57) + i / 4, .3 + .07 * i);
hit('crash', RECAP, .7); galop(58, 66, .6); hit('crash', RECAP_D, .75); galop(66, 73, .7); for (let i = 0; i < 8; i++) hit('snare', B(73) + i / 4, .4 + .07 * i); hit('kick', B(73), .8); hit('kick', B(73) + 1, .8);
galop(74, 85, .9, 'ride'); for (const b of [74, 78, 82]) hit('crash', B(b), b === 74 ? 1 : .85); hit('splash', B(76), .7); hit('splash', B(81), .7);
tumble(B(85), .6); for (const l of ['kick', 'snare', 'clap', 'crash']) hit(l, FALL, 1);
hit('kick', B(87), .9); tumble(B(87), .85); hit('kick', B(88), .7); hit('crash', B(88), .5); tumble(B(89), .6);
for (let i = 0; i < 32; i++) hit('snare', TAUNT + i / 4, (.12 + .5 * (i / 32) ** 1.4) * (i % 4 ? .75 : 1)); for (let i = 0; i < 4; i++) hit('kick', TAUNT + 2 * i, .4 + .12 * i);
hit('kick', TAUNT + 8, .9); hit('snare', TAUNT + 8, .8); hit('splash', TAUNT + 8, .7);
for (let i = 0; i < 8; i++) hit('snare', B(97) + i / 4, .2 + .09 * i);
for (const t of [TOP, CHORD]){ hit('kick', t, 1); hit('snare', t, .9); hit('crash', t, 1, t === TOP ? .9 : 1.2); } hit('clap', CHORD, 1); hit('china', CHORD, .8, .6);
hit('kick', LAST, .8); hit('floorHigh', LAST, .85);

// one strike per thing per instant: where two lines meet the louder is played
const dedupe = (l, id) => { const m = new Map(); for (const e of l){ const o = m.get(id(e)); if (!o || (o.at(id === beatOf ? 1 : 2) < e.at(id === beatOf ? 1 : 2))) m.set(id(e), e); } return [...m.values()].sort((a, b) => a[0] - b[0]); };
const beatOf = e => e[0];
for (const l of Object.keys(D)) D[l] = dedupe(D[l], beatOf);
for (const k of Object.keys(P)) P[k] = dedupe(P[k], e => e[0] + e[1]).map(([b, n, v, d]) => [r4(b), n, v2(v), d ?? .5]);

// ---- THE BALANCE (audio only) ------------------------------------------------------------------------------
// dB per machine per section, measured (every machine alone, section by section) so that the bee is one voice
// whoever has it, the belt sits just under it, and the room fills up only where it should
const SECTIONS = { SLEEP, WAKE, FLIGHT, FLIGHT_D, BUZZ, BUZZ_D, CLIMB, LAND, SETTLE: B(48), HUM, SWAT, FLEE, RECAP, RECAP_D, HIGH, FALL, TAUNT, FLICK, TOP, CHORD, LAST };
const LEVEL = {
  //               SLEEP  WAKE FLIGH FLIGH  BUZZ BUZZ_ CLIMB  LAND SETTL   HUM  SWAT  FLEE RECAP RECAP  HIGH  FALL TAUNT FLICK   TOP CHORD  LAST
  belt:       [    1, -2.5, -6.5,   -8,   -4, -3.5, -4.5, -2.5, -2.5,    0,    0,   -5, -4.5,   -5, -2.5,   -3,   -4,   -4,   -2,   -1, -6.5],
  staircase:  [    0,   -3,    0,    0,    0,    0, -1.5, -0.5, -0.5,    0,    0, -4.5,    0,    0,    0,    0, -4.5,   -3,    0,    0,    0],
  marimba:    [   -2, -5.5,    0,   -7,    0,   -1,    0, -3.5,   -9,    0,    0, -5.5, -4.5,   -4, -3.5, -3.5, -4.5, -7.5,    0,   -5,    0],
  kalimba:    [    0, -4.5,   -7, -9.5,   -4,   -4,    0,   -3, -9.5,  -16,    0,   -5,   -6,   -1,    0,    0,   -7, -9.5,    0, -6.5,    0],
  dulcimer:   [    0, -1.5, -3.5,   -4,    0,    0,    0, -2.5, -9.5,  -14,    0, -4.5,   -2,   -1,   -3,    0,   -2, -3.5,    0,   -2,    0],
  harpcolumn: [    0, -1.5, -5.5,   -8,   -2,   -2,   -5,    0,    0,    0,   -2,    0, -5.5, -6.5, -5.5,   -5,   -4,   -3, -2.5,   -2,    0],
  bass:       [    0, -1.5, -8.5,  -10,   -4, -3.5,   -4,   -2,   -2,   -7,   -3, -7.5, -6.5,   -6, -3.5,   -4, -6.5, -4.5, -1.5,   -2,   -3],
  horns:      [    0,    0,    0,    0,  -10,-10.5,   -8,    0,    0,    0,   -2,    0,   -3,   -7,   -7, -7.5, -9.5,    0,   -2, -0.5,    0],
  bowwheel:   [ -1.5,    0,    0,    0, -5.5,   -4, -3.5,    0,    0,   -3,    0, -4.5,    0,   -4, -3.5,   -2, -2.5,    0,    0,    0, -2.5],
  theremin:   [ -1.5,    0,    0,    0,   -3, -3.5,    0,    0,    0,    0,    0,    0,    0,    0,   -5,   -2,    0,    0,    0,    0,    0],
  tonguedrum: [ -8.5,    0, -4.5, -6.5,    0,    0,    0,   -1,   -8,  -24,    0, -7.5,  -10,  -12,  -11, -8.5,    0,    0,    0,    0, -1.5],
  handbells:  [    0,    0,    0,    0,    0,    0,    0,    0,    0, -2.5,    0,    0,    0,    0,   -6,    0,    0,    0, -5.5, -5.5,    0],
  drums:      [    0, -0.5,    6,   -7,   -4,   -3, -2.5,    0,    0,    6,    0,   -8,   -6, -4.5, -2.5, -2.5, -8.5, -9.5, -0.5,    0,   -8],
};
const at = Object.values(SECTIONS), level = (k, b) => { let g = 0; at.forEach((t, i) => { if (b >= t - 1e-6) g = LEVEL[k]?.[i] ?? 0; }); return g; };
const mix = Object.fromEntries(Object.keys(P).map(k => [k, at.map((t, i) => [t, +Math.min(1, 10 ** ((LEVEL[k]?.[i] ?? 0) / 20)).toFixed(3)])]));
/** the belt and the kit have no fader, only their hands: the velocity that sounds `dB` away from v */
const played = (v, dB) => { const want = velGain(v) * 10 ** (dB / 20); let lo = 0, hi = 1; for (let i = 0; i < 24; i++){ const m = (lo + hi) / 2; if (velGain(m) < want) lo = m; else hi = m; } return v2((lo + hi) / 2); };
{ let b = 0; for (const e of lead){ e[2] = played(e[2], level('belt', b)); b += e[1]; } }
for (const l of Object.values(D)) for (const e of l) e[1] = played(e[1], level('drums', e[0]));

// ---- THE FILM ----------------------------------------------------------------------------------------------
// [beat, c(ut) | g(lide), eye, aim, lens]. She is in nearly every shot; the swatter is seen before it falls; after a
// swat the picture waits. The player's film clock stands at beat -7.28 (songTime 0) all through the count-in, so the pose
// there IS the opening: port, pad and magnet in one frame. The cut right after it is not free either: the gold marble
// changes its place in the belt's plan at songTime 0.
const FILM = [
  // it falls in, lands, is caught: port, pad and magnet; the sleeper and the thing behind her on the left
  [-15, 'c', -14.5, 8.2, 7, -17.09, 8.7, -12.83, 51.81], [-7.28, 'g', -13.6, 8.4, 6, -16.67, 8.83, -13.76, 52.79],
  // the hive asleep: down along the wall of it to the one who snores
  [-7.27, 'c', 34, 60, 46, -40, 30, -52, 58], [-3.5, 'g', -2, 38, 8, -48, 24, -55, 54], [1, 'g', -38, 24, -36, -51, 18.6, -56.6, 46], [7, 'g', -45.5, 21, -46, -51.5, 18.5, -57, 40], [7.99, 'g', -45, 21.5, -45.4, -48, 19.3, -57, 44],
  // WAKE
  [8, 'c', 8, 3.5, 4, 18.22, 6.19, -17.05, 47.67], [9.4, 'g', 9.2, 3.2, 3.7, 20.09, 4.92, -16.22, 42.44], [12, 'g', 11.5, 2.5, 3, 20.24, 5.08, -16.04, 45.62],
  [12.01, 'c', 14, 2.4, 39, 6.99, -0.42, 18.48, 50.46], [16, 'g', 4, 2.6, 38, 4.92, -1.08, 18.61, 54.77], [20, 'g', -7, 3, 37, 5.21, -2.61, 18.04, 52.01],
  // FLIGHT: the sun is up
  [20.01, 'c', 2, 3, 40, 5.3, -1.03, 18.52, 46.67], [28, 'g', -14, 26, 58, 3, 13, -30, 60],
  [28.01, 'c', 5, 4.5, 32, 14.17, -0.86, 15.35, 55.21], [31.6, 'g', 9.5, 4, 33, 14.25, -0.24, 15.12, 56], [33.4, 'g', -3, 4.8, 35, 1.3, 0.04, 21.46, 68.6], [36, 'g', -12, 5, 33, 1, -1.53, 21.34, 54.99],
  [36.01, 'c', -5, 2.5, 29, -14.51, 0.4, 13.31, 66.93], [40.4, 'g', -10, 3, 30, -14.53, 0.9, 13.17, 68.08],
  // the wall itself: a cap, a cell, a sixteenth
  [40.41, 'c', 6, 28, -72, 3.83, 26.42, -105.18, 53.38], [44, 'g', -14, 33, -76, -21.56, 32.51, -103.65, 39.3],
  [44.01, 'c', -5, 4, -1, 1, 9, -14, 54], [48, 'g', 4, 5.5, -2, 2, 8.6, -14, 46],
  [48.01, 'c', -29, 5.5, 34, -14.26, 0.5, 13.15, 46.36], [50.8, 'g', -22, 5.5, 34, -13.48, 0.77, 13.28, 53.37], [52, 'g', -18, 6, 32, 3.41, 15.93, 9.3, 52],
  // BUZZ: she goes for the horns
  [52.01, 'c', 6, 21, 17, 32.7, 4.41, -8.1, 34.68], [54.2, 'g', 13, 17, 11, 32.87, 1.13, -8.13, 34.99], [56, 'g', 17.5, 13.5, 7, 32.98, 1.24, -8.22, 46.74],
  [56.01, 'c', 41, 1.2, -17, 26.19, 7.16, -2.47, 37.33], [60, 'g', 40, 2, -16, 30.24, 5.42, -6.54, 41.97],
  [60.01, 'c', 5, 15, 16, -2.38, 20.77, 0.74, 35.18], [64, 'g', 1.4, 17.5, 15, -0.65, 19.92, 1.29, 40.05], [68, 'g', 1, 19.4, 11.6, -0.03, 20.79, 1.81, 46.68],
  [68.01, 'c', 8.8, -3, 27, 9.76, 12.48, 3.03, 44.53], [72, 'g', 9, -2.8, 25.5, 11.49, 11.7, 2.41, 41.58], [76, 'g', 9, -2.4, 24, 7.11, 13.53, -0.66, 42.3],
  [76.01, 'c', 13, 2, 23, 23.96, 5.6, 4.48, 66.45], [80, 'g', 18, 3, 24, 24.66, 5.03, 4.35, 64.45],
  [80.01, 'c', -22, 2.5, 33, -13.46, 1.35, 13.23, 57.96], [82.6, 'g', -14, 3.2, 33, -14.27, 1.54, 13, 55.53], [84, 'g', -9, 4, 33, 3.31, 15.2, -0.04, 50],
  // CLIMB
  [84.01, 'c', 9, 3, 3, 20.07, 4.85, -16.31, 43.02], [88, 'g', 12, 5, 2, 20.39, 4.63, -16.34, 50],
  [88.01, 'c', 30, 2, -1, 15.21, 6.1, -24.77, 51.87], [92, 'g', 25, 3, -2, 17.27, 5.95, -25.3, 66.1],
  [92.01, 'c', 4, 12, 22, 21, 10, -14, 54], [94, 'g', -2, 13, 20, -11.81, 29.9, -13.73, 50], [96, 'g', -10, 15, 14, -45.59, 23.18, -47.76, 32],
  // LAND
  [96.01, 'c', -9, 1.5, -3, -31.27, 9.27, -34.17, 29.14], [100, 'g', -7.5, 2, -4.6, -33.43, 9.03, -32.55, 30.65],
  [100.01, 'c', -7, 7, -2.5, -1.2, 7.4, -13, 46], [104, 'g', -3.5, 5.5, -2, -2, 8, -13, 44],
  [104.01, 'c', -42, 22, -40, -51, 18.5, -57, 42], [108, 'g', -45, 20, -43, -51.4, 18.5, -57, 38],
  // HUM: the marble’s own tune
  [108.01, 'c', 6, 2, 15, 0, 7, -13, 50], [114, 'g', -2, 3, 11, -1.5, 8.5, -13, 46],
  // SWAT
  [114.01, 'c', -26, 25, -9, -44.5, 20.8, -58, 46], [116, 'g', -31, 24, -17, -48.6, 22, -58, 44], [118.7, 'g', -31.3, 24, -17.5, -48.7, 22, -58, 44], [120, 'g', -40, 25, -34, -51.4, 24.4, -57, 42],
  // FLEE
  [120.01, 'c', -14, 22, -10, -51.7, 22.39, -56.63, 26], [124, 'g', -6, 28, -3, -34.41, 31.66, -38.11, 44],
  [124.01, 'c', 14, 9, 32, -19.51, 33.64, -23.61, 42], [127, 'g', 18, 5, 33, -17.71, 34.53, -22.17, 44], [128, 'g', 17, 3, 31, 13.28, -0.4, 15.15, 62.55],
  // RECAP: over their heads, at her height, wherever she goes
  [128.01, 'c', 19, 8, 31, 13.21, 3.74, 16.73, 56], [129.4, 'g', 10, 8.5, 32.5, 2.08, 10.02, 15.56, 54], [130.4, 'g', -4, 9.5, 33, -14.65, 0.23, 13.21, 51.58], [132.4, 'g', 6, 9, 33, 14.3, -1.07, 15.27, 50.32], [134.4, 'g', -10, 9, 31, -14.81, 0.4, 13.09, 57.9], [136, 'g', -3, 8.5, 32, 7.55, 7.61, 15.91, 52],
  [136.01, 'c', 14, 9, -2.5, 13.57, -0.34, 16, 49.3], [140, 'g', 7, 9.5, -1, 14.53, -1.03, 15.39, 56.3],
  [140.01, 'c', -20, 60, -70, -19.7, 66.78, -103.88, 42], [143.5, 'g', 6, 68, -74, -9.33, 66.37, -105.7, 38],
  [143.51, 'c', 24, 1.6, -0.8, 20.3, 5.01, -15.92, 58.35], [150.5, 'g', 10, 5.5, -1, 20.06, 4.39, -16.62, 57.24],
  [150.51, 'c', 6, 3, 34, 14.41, -0.35, 15.37, 50.91], [153, 'g', 0, 4, 36, 12.62, 4.7, 16.22, 48], [154, 'g', -3, 4, 35, -15, 6.01, 15.01, 50], [155, 'g', -5, 4, 33, -14.75, 0.62, 13.38, 54.03],
  // the honey: a bulge for every note of the bass, and the vat is nearly full
  [155.01, 'c', 36, 9, -19, 50, 13, -43, 42], [157.4, 'g', 37, 7, -21, 50, 8, -43, 40], [160, 'g', 39.5, 5, -24, 50, 1.6, -43, 42],
  // HIGH: it gathers
  [160.01, 'c', 0, 5, 34, 0, 20, -20, 62], [168, 'g', 6, 15, 64, 0, 32, -40, 62],
  [168.01, 'c', 36.5, 1, -1, 1.13, 23.49, -36.78, 58.29], [172, 'g', 31, 2, 1, 3.45, 22.81, -39.16, 62.56],
  [172.01, 'c', 14, 2, 18, 1, 42, -44, 66], [176, 'g', 6, 6, 10, 2, 46, -44, 60],
  // from behind its shoulder: how small they are
  [176.01, 'c', 36, 72, -66, -4, 22, -10, 64], [180, 'g', 8, 79, -70, 0, 18, -8, 62],
  [180.01, 'c', 20, 34, 26, 2, 48, -42, 52], [182.4, 'g', 20, 48, 2, -8, 48, -38, 50], [183.98, 'g', 16, 50.5, -3, -14, 49, -39, 48],
  // the second one
  [183.99, 'c', -42, 61, 8, -31.94, 50.71, -45.94, 50], [186, 'g', -38, 58, 13, -33.54, 46.94, -41.99, 50],
  // FALL
  [186.01, 'c', 0, 26, 46, 8.26, 44.7, 14.2, 50], [188.4, 'g', 0, 22, 44, 19.28, 31.33, -10, 50], [190, 'g', -2, 15, 40, -7.49, 19.97, -20.82, 50], [192, 'g', -6, 8, 36, -20.85, 9.87, 1.92, 48],
  // TAUNT
  [192.01, 'c', 0, 6, 45, -9.26, 12.8, 9.73, 48], [194, 'g', 4, 7, 43, 5.07, 9.52, 22.03, 44], [196.4, 'g', -2, 8.5, 40, -4.41, 13.15, 23.71, 34.14], [198.6, 'g', -8, 9, 40, 22.25, 7.1, 5.33, 33.86], [201, 'g', -9, 9.5, 39, 20.16, 11.12, 3.87, 45.06],
  // FLICK
  [201.01, 'c', 8, 1.5, 38, -0.03, 2.72, 22.61, 70], [203.5, 'g', 6, 4, 38, 0.45, 7.85, 19.95, 44], [205.4, 'g', -16, 24, 14, -27.79, 34.2, -22.1, 44], [207.99, 'g', -41, 37, -26, -50.09, 44.38, -54.13, 34.88],
  // two bangs
  [208, 'c', 0, 12, 52, 0, 12, -14, 58], [209.2, 'g', 0, 14, 57, 0, 14, -14, 58],
  [209.21, 'c', -64, 43, -24, -49.5, 39.8, -58, 48], [212, 'g', -61.5, 42.5, -28, -50.5, 39.4, -58, 48],
  // the way out
  [212.01, 'c', 2.5, 8, 5, -6.5, 14, -13, 62], [214.8, 'g', 1, 7.5, 6, -5.8, 16.5, -11, 66], [216.6, 'g', 0.4, 7.3, 6, -5, 34, -9, 70],
  [216.61, 'c', 2.4, 3, -3, -4.5, 7, -11.5, 58], [218.5, 'g', 0.6, -2.9, -6.2, -5.4, -3.7, -11, 50], [223.4, 'g', -0.7, -2.9, -6.7, -4.9, -4.75, -11, 40],
];

export const _form = { SLEEP, WAKE, FLIGHT, FLIGHT_D, BUZZ, BUZZ_D, CLIMB, LAND, HUM, SWAT, FLEE, RECAP, RECAP_D, HIGH, FALL, TAUNT, FLICK, TOP, CHORD, LAST, END,
  swats: [SWAT, FALL, CHORD], tune: [HUM, HUM + 8], away: LAST + 3 };

export default {
  label: 'Flight of the Bumblebee', sub: 'Rimsky-Korsakov · three swats, three misses',
  bpm: 168, barBeats: 2,
  scale: ['A', 'B', 'C', 'D', 'E', 'F', 'G#'],
  room: 'hive',
  album: { n: 3, note: 'A4' },
  mix,
  // the stage, by hand: the four that carry the line in front, the tall ones behind, a clear aisle to the belt
  stage: {
    belt: [0, -14, 0], harpcolumn: [-19, -17, .3, 3], staircase: [20, -16.5, -.3, 4], theremin: [-31, -12, .6, 5], horns: [34, -9, -.75, 2],
    bowwheel: [-26, 3, .5, 1.5], drums: [26, 4, -.35, 1.5], handbells: [0, 3, 0], marimba: [-14, 13, .28], dulcimer: [14, 14, -.28],
    kalimba: [0, 23, 0], tonguedrum: [17.5, 26, -.45], bass: [-25.5, 24.5, .6],
  },
  master: { near: .25, trim: .5, fade: .8,             // (the bus evens things out: the arc is drawn again here)
    gain: [[0, 1.6], [WAKE - .1, 1.6], [WAKE, -1.9], [FLIGHT, -0.9], [BUZZ - .1, -.9], [BUZZ, 0], [CLIMB - .1, .2], [CLIMB, -1.9], [LAND, -0.9], [HUM, 1.6], [SWAT - .1, 1.6], [SWAT - .02, 3.8],
      [SWAT + .5, 3.8], [SWAT + .85, -17], [SWAT + 2.6, -17], [SWAT + 2.72, 1.8], [FLEE - .1, 1.8],                          // the empty bar is EMPTY
      [FLEE, -4], [RECAP - .1, 1.5], [RECAP, -2.4], [RECAP_D, -2.6], [HIGH - .1, -2.6],
      [HIGH, -4.4], [B(78) - .1, -3.8], [B(78), -2.4], [B(82) - .1, -1.6], [B(82), .4], [182.9, .4], [183, -5], [183.96, -5], [FALL - .01, 3.4], [FALL + .6, 2.4], [FALL + 1.5, -1], [FALL + 6, -1.4],   // three steps, a hole, the blow
      [TAUNT, -5], [TAUNT + 8.3, 1], [FLICK, -.9], [TOP, -0.4], [CHORD, -0.4], [LAST, -0.4], [LAST + 3, 1.5], [END, 0]] },
  filmCarry: true,
  film: FILM,
  // the bee, for the room: every sixteenth [beat, note, who, loudness], and the beats of the form
  world: { form: _form, drain: [-4.5, -10.5], bass: P.bass.filter(e => e[2] > .2).map(([b, n, v]) => [b, n, v]), line: [...LINE].flatMap(([b, l]) => l.map((n, i) => n && [B(b) + i / 4, n, HAND[WHO.get(b)[i]] || 'marimba', v2(loud(b + i / 8))]).filter(Boolean)) },
  melody: lead,
  parts: P,
  drums: D,
};
