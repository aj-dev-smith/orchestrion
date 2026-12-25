/* WIND THE KEY. Track 1 of One Marble: an original overture in D, 4/4, for the top of the tower at first light.

   THE IDEA. A clock is wound and begins to tick, once a second, and it never changes its mind: ♩ = 120, so two
   beats are one real second from the first bar to the last. Everything that wakes has to fit round that tick.

   THE TUNE (docs/ALBUM.md): 5 1' 7 5 | 6 3 = A D C# A | B F#. It is told three times, at three speeds of the same
   clock: slow and alone (one ball), at walking pace (the wheels engage), and slow again with everything behind it.
   In the great statement the second voice plays its first four notes in nearly every bar, twice as fast, on the root
   of the bar's chord: a small wheel turning inside a big one.

   THE GEARS. Until the sun comes up the ostinatos have different numbers of teeth: the music box repeats every 3
   eighths, the harp every 4, the kalimba every 5 sixteenths, the marimba every 7. They only meet by accident. On the
   downbeat of SUNRISE they mesh: every wheel has 8 teeth from there on.

   THE HOUR. The first note of the piece is A. The clock strikes six on that A, one stroke a second; on the sixth
   everything stops and the bell is left alone with the world holding its breath. Then the sun.

   THE MISSING NOTE. The great statement drives through Bb and C at the D major chord with F# on top, and that chord
   never comes: one tick. The marble starts its tune again, alone, and stops on B. The F# that has followed it every
   time is withheld, over stacked fourths (B E A D): poised. (Track 10 owes us that note. B E A is also the
   dominant of E, where track 2 begins.)

   FORM (bars, beats): TICK 0–5 (0) · WHEELS 6–13 (24) · GEARS 14–21 (56) · KEYS 22–25 (88) · THE HOUR 26–29 (104,
   strokes 108…118) · SUNRISE 30–45 (120) · CUT 46 (184) · POISED 47–50 (188–204). 51 bars, 1:46. */

// ---- helpers ---------------------------------------------------------------------------------
const PC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const num = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return PC.indexOf(m[1]) + 12 * (+m[2] + 1); };
const name = k => PC[((k % 12) + 12) % 12] + (Math.floor(k / 12) - 1);
const r4 = x => +x.toFixed(4);
const v2 = x => +Math.max(.05, Math.min(1, x)).toFixed(2);
const lerp = (a, b, u) => a + (b - a) * Math.max(0, Math.min(1, u));
const L = s => s.trim().split(/\s+/).filter(x => x !== '|').map(x => { const [n, d] = x.split(':'); return [n, +d]; });   // 'A4:1.5 D5:.5 | …'
const sum = l => l.reduce((s, [, d]) => s + d, 0);
const lilt = b => Math.abs(b % 4) < 1e-6 ? 1 : Math.abs(b % 2) < 1e-6 ? .95 : b % 1 ? .84 : .9;
/** a chained line with a hairpin and the bar's own weight (at = the beat it starts on) */
const dyn = (line, at, v0, v1 = v0) => { const T = sum(line); let b = 0; return line.map(([n, d]) => { const v = lerp(v0, v1, b / T) * lilt(at + b); b += d; return [n, d, v2(v)]; }); };
/** …the same as pinned events */
const pin = (line, at, v0, v1 = v0, hold = .95) => { let b = at; return dyn(line, at, v0, v1).map(([n, d, v]) => { const e = [r4(b), n, v, r4(d * hold)]; b += d; return e; }); };
const up = (line, s) => line.map(([n, d]) => [name(num(n) + s), d]);

// ---- where everything is ------------------------------------------------------------------------
const TICK = 0, WHEELS = 24, GEARS = 56, KEYS = 88, HOUR = 104, STRIKE = 108, BREATH = 118, SUN = 120, SUN2 = 152, CUT = 184, POISED = 188, LAST = 196, END = 204;

// ---- THE HARMONY ---------------------------------------------------------------------------------
const CH = {                                                                          // [bass, tones]
  D: ['D', 'D F# A'], Cs: ['C#', 'A C# E'], Bm: ['B', 'B D F#'], BmA: ['A', 'B D F#'], G: ['G', 'G B D'], DF: ['F#', 'D F# A'], Em: ['E', 'E G B'],
  A: ['A', 'A C# E'], AE: ['E', 'A C# E'], D7: ['D', 'D F# C'], Bb: ['A#', 'A# D F'], Gm: ['G', 'G A# D'], C: ['C', 'C E G'], Am: ['A', 'A C E'],
  DA: ['A', 'D F# A'], GA: ['A', 'G B D'], A7: ['A', 'A C# G'], BbA: ['A', 'A# D F'], As: ['A', 'A D E'], Q: ['B', 'B E A'],
};
const THEME = [['D', 4], ['Bm', 4], ['G', 2], ['DF', 2], ['Em', 2], ['A', 2], ['DF', 4], ['G', 4], ['Bm', 2], ['Em', 1], ['A', 1]];
const HARM = []; { let b = 0; for (const [c, d] of [
  ['D', 16], ['Bm', 8],                                                               // TICK
  ...THEME, ['D', 4],                                                                 // WHEELS: home
  ...THEME, ['Bb', 4],                                                                // GEARS: the same road, and the floor gives way
  ['Bb', 4], ['Gm', 4], ['C', 4], ['Am', 4],                                          // KEYS
  ['DA', 4], ['GA', 4], ['A7', 2], ['BbA', 2], ['As', 2], ['A', 2],                   // THE HOUR: an A under everything
  ['D', 4], ['Cs', 4], ['Bm', 4], ['BmA', 4], ['G', 4], ['DF', 4], ['Em', 4], ['A', 4],   // SUNRISE: the bass walks down the scale, a bar a step
  ['DF', 4], ['AE', 2], ['D7', 2], ['G', 4], ['Gm', 2], ['A', 2], ['DA', 4], ['Em', 2], ['A', 2], ['Bb', 4], ['C', 4],
  ['Q', 20]]){ HARM.push([b, c, d]); b += d; } }
const chAt = b => { let c = HARM[0]; for (const h of HARM) if (h[0] <= b + 1e-6) c = h; else break; return c[1]; };
const spans = (b0, b1) => HARM.filter(([b]) => b >= b0 - 1e-6 && b < b1 - 1e-6);
/** a chord's tones between two notes, low → high (a one-octave window is its own voice-leading) */
const tones = (c, lo, hi, only) => { const pcs = CH[c][1].split(' '), out = []; for (let k = num(lo); k <= num(hi); k++) if (pcs.includes(PC[k % 12]) && (!only || only.has(name(k)))) out.push(name(k)); return out; };
const root = (c, lo) => { let k = num(lo); while (PC[k % 12] !== CH[c][0]) k++; return name(k); };

// ---- THE TUNE ------------------------------------------------------------------------------------
const A1 = L('A4:1.5 D5:.5 C#5:1 A4:1 | B4:3 F#4:1'), B1 = L('G4:1.5 B4:.5 A4:1 F#4:1 | E4:3 A4:1');
const A2 = L('A4:1.5 D5:.5 E5:1 F#5:1 | G5:3 F#5:.5 E5:.5'), C1 = L('F#5:1.5 D5:.5 B4:1 C#5:1');
const slow = l => l.map(([n, d]) => [n, 2 * d]);
const TUNE = [...A1, ...B1, ...A2, ...C1];                                            // 28 beats; its last bar is the arrival
const GREAT = [...slow(A1), ...slow(B1), ...slow(A2), ...slow(C1)];                   // 56

// ---- THE BELT ------------------------------------------------------------------------------------
const lead = [
  ['A4', 8, .5],                                                                      // one tick, one note
  ...dyn(slow(A1), 8, .48, .54),                                                      // the tune, alone
  ...dyn(TUNE, WHEELS, .58, .74), ['D5', 4, .66],
  ...dyn(TUNE, GEARS, .88, .95), ['D5', 4, .95],                                      // (the same D, but the chord under it is Bb)
  ...dyn(L('F5:1.5 A#5:.5 A5:1 F5:1 | G5:3 D5:1 | G5:1.5 C6:.5 B5:1 G5:1 | A5:3 E5:1'), KEYS, .82, .9),       // the tune in Bb, in C …
  ...dyn(L('A5:1.5 D6:.5 C#6:1 A5:1 | B5:1.5 E6:.5 D6:1 B5:1 | C#6:2 D6:2 | E6:4'), HOUR, .8, 1),             // … and climbing over the A
  ...dyn(up(GREAT, 12).slice(0, 13), SUN, .95, 1), ...dyn(up(GREAT, 12).slice(13), SUN2, .74, 1),
  ['D6', 3, 1], ['F6', 1, .92], ['E6', 2, 1], ['G6', 6, 1],                           // Bb, C, and the G that ought to fall to F#
  ...dyn(slow(A1).slice(0, 4), POISED, .5, .46), ['B4', 8, .5],                       // A D C# A | B …
];
const cell = r => { const [a, b, c] = { D: ['A4', 'D5', 'C#5'], A: ['E4', 'A4', 'G4'], Bm: ['F#4', 'B4', 'A4'], G: ['D5', 'G5', 'F#5'], Em: ['B4', 'E5', 'D5'], Bb: ['F4', 'A#4', 'A4'], C: ['G4', 'C5', 'B4'] }[r]; return [[a, 1.5], [b, .5], [c, 1], [a, 1]]; };
const altoLine = [
  // a second voice for the tune: it moves when the tune is still
  ...dyn(L('F#4:3 E4:1 | D4:1 E4:1 F#4:1 D4:1 | B3:2 D4:2 | B3:1 D4:1 C#4:1 E4:1 | F#4:2 A4:2 | B4:1 A4:1 B4:1 D5:1 | A4:1.5 F#4:.5 G4:1 E4:1 | F4:4'), GEARS, .38, .5),
  ...dyn(L('D5:2 D5:2 | A#4:2 G4:2 | E5:2 D5:2 | C5:2 A4:2'), KEYS, .55, .62),
  ...dyn([...Array(8).fill(['A4', 1]), ...Array(11).fill(['A4', .5]), ['A4', 2.5]], HOUR, .25, .42),
  // the small wheel: the tune's four notes in every bar, on the root of the bar's chord
  ...dyn(['D', 'A', 'Bm', 'Bm', 'G', 'D', 'Em', 'A', 'D'].flatMap(cell), SUN, .62, .66), ...dyn(L('A4:1 C#5:1 D5:1 C5:1'), 156, .6), ...dyn(cell('G'), 160, .64),
  ...dyn(L('D5:1 A#4:1 A4:1 C#5:1'), 164, .66), ...dyn(cell('D'), 168, .7), ...dyn(L('G4:1 B4:1 A4:1 E4:1'), 172, .7), ...dyn(cell('Bb'), 176, .75), ...dyn(L('G4:1.5 C5:.5 B4:1'), 180, .8),
  ['G4', 13, .8], ['E4', 8, .3],
];

// ---- THE PARTS -------------------------------------------------------------------------------------
const P = { musicbox: [], kalimba: [], harpcolumn: [], tonguedrum: [], bowwheel: [], bells: [], handbells: [], marimba: [], staircase: [], dulcimer: [], horns: [], organ: [], bass: [] };
const put = (k, ev) => P[k].push(...ev);
const chord = (at, notes, v, d) => notes.map((n, i) => [r4(at), n, v2(v * (1 - .03 * i)), r4(d)]);
/** A GEAR. `order` is its teeth: which chord tone each one plucks. It turns at one speed from b0 to b1 whatever the
    bars do; its first tooth is marked, so you hear it come round. */
const gear = (k, order, step, b0, b1, lo, hi, v0, v1 = v0, { dur = step, only, at0 = b0 } = {}) => {
  for (let i = 0, b = b0; b < b1 - 1e-6; i++, b = b0 + i * step){
    const t = tones(chAt(b), lo, hi, only), j = ((Math.round((b - at0) / step)) % order.length + order.length) % order.length, o = order[j]; if (o === null || !t.length) continue;
    const n = o < t.length ? t[o] : t[(o - 1) % t.length];
    put(k, [[r4(b), n, v2(lerp(v0, v1, (b - b0) / (b1 - b0)) * (j ? .78 : 1)), dur]]);
  } };

// THE MUSIC BOX, 3 teeth of an eighth. The spring takes up the slack first
{ const w = ['D6', 'F#6', 'B5', 'D6', 'F#6', 'B5', 'D6', 'F#6']; [16, 18, 19.5, 20.75, 21.75, 22.5, 23, 23.5].forEach((b, i) => put('musicbox', [[b, w[i], v2(.5 + .015 * i), 1]])); }
gear('musicbox', [0, 2, 1], .5, WHEELS, GEARS, 'G5', 'A6', .55, .55, { dur: 1 });
gear('musicbox', [0, 2, 1], .5, GEARS, BREATH, 'G5', 'A6', .5, .7, { dur: 1 });
gear('musicbox', [0, 2, 1, 2, 3, 2, 1, 2], .5, SUN, CUT, 'A5', 'D7', .7, .85, { dur: 1 });
put('musicbox', [[197, 'E5', .5, 2], [198.25, 'A5', .46, 2], [199.75, 'D6', .42, 2], [201, 'A6', .38, 2]]);      // the spring, going up as the marble goes down (it is through the floor at beat 201.1)

// THE KALIMBA, 5 teeth of a sixteenth (it answers between the box's notes)
gear('kalimba', [0, null, 2, null, 1], .25, 32, GEARS - .5, 'G4', 'G5', .5, .56);
gear('kalimba', [0, null, 2, 1, null], .25, GEARS, BREATH, 'G4', 'G5', .5, .75);
gear('kalimba', [0, null, 1, 2, null, 2, 1, null], .25, SUN, CUT, 'G4', 'G5', .6, .7);

// THE HARP: two notes under the tune when it is alone, then 4 teeth of an eighth, then the whole column
const HARP = new Set('B2 D3 F#3 G3 A3 B3 C#4 D4 E4 F#4 G4 A4 B4 C#5 D5 E5 F#5 A5'.split(' '));
put('harpcolumn', [[8, 'D3', .85, 6], [12, 'A3', .6, 4], [16, 'B2', .85, 6], [18, 'F#3', .6, 4], [20, 'D4', .55, 4], [22, 'F#4', .5, 2]]);
gear('harpcolumn', [0, 1, 2, 3], .5, 40, 54, 'D3', 'A4', .5, .58, { dur: 2, only: HARP });
const gliss = (at, ns, v0, v1, step = .25) => ns.split(' ').forEach((n, i, a) => put('harpcolumn', [[r4(at + i * step), n, v2(lerp(v0, v1, i / (a.length - 1))), 2]]));
gliss(54, 'A3 D4 F#4 A4', .5, .75, .5);
gear('harpcolumn', [0, 1, 2, 3], .5, GEARS, 84, 'D3', 'A4', .5, .6, { dur: 2, only: HARP });
gliss(114, 'A3 D4 A4 D5 A4 D5 E5 A5', .6, .9, .5);
gear('harpcolumn', [0, 1, 2, 3, 4, 3, 2, 1], .5, SUN, 176, 'D3', 'E5', .8, .85, { dur: 2, only: HARP });
put('harpcolumn', [...chord(176, ['D4', 'D5'], .85, 4), ...chord(180, ['E4', 'G4', 'E5'], .9, 4), [196, 'B2', .42, 8], [196.5, 'E4', .34, 6], [197.5, 'A4', .3, 6]]);

// THE TONGUE DRUM: the roots, long long short
const TD = [[0, 1], [1.5, .72], [3, .82]];
for (let bar = 10; bar < 29; bar++) for (const [o, w] of TD){ const b = 4 * bar + o; put('tonguedrum', [[b, root(chAt(b), 'A2'), v2(lerp(.5, .85, (bar - 10) / 19) * w), 1]]); }
for (let b = SUN; b < CUT; b += 2) put('tonguedrum', [[b, root(chAt(b), 'A2'), b % 4 ? .7 : .85, 1]]);                        // (after sunrise: square)

// THE BOW WHEEL: the chord in one octave, so that it moves by step
const bow = (b0, b1, v0, v1 = v0) => { for (const [b, c, d] of spans(b0, b1)) put('bowwheel', chord(b, tones(c, 'A3', 'G4'), lerp(v0, v1, (b - b0) / (b1 - b0)), d - .2)); };
bow(44, 56, .3, .5); bow(GEARS, KEYS, .55, .72); bow(KEYS, HOUR, .78, .85);
bow(HOUR, 116, .5, .9); put('bowwheel', chord(116, ['A3', 'C#4', 'E4'], 1, 1.9));
bow(SUN, CUT, .92, 1);
for (const b of [HOUR, 108, 112]) put('bowwheel', [[b, 'A2', v2(.6 + .08 * (b - HOUR) / 4), 3.8]]); put('bowwheel', [[116, 'A2', .95, 1.9]]);
put('bowwheel', chord(LAST, ['A3', 'B3', 'E4'], .34, 7.4));

// THE TOWER BELLS: the first of the bar; the hour (six, on A); then the bass's own scale, a bell a bar
for (const [b, n] of [[56, 'D5'], [60, 'B4'], [64, 'G4'], [68, 'E4'], [72, 'F#4'], [76, 'G4'], [80, 'B4'], [84, 'D5'], [88, 'D5'], [92, 'G4'], [96, 'G4'], [100, 'E4']]) put('bells', [[b, n, .6, 4]]);
for (let i = 0; i < 6; i++) put('bells', [[STRIKE + 2 * i, 'A4', i === 5 ? 1 : v2(.7 + .05 * i), 4]]);
['D5', 'C#5', 'B4', 'A4', 'G4', 'F#4', 'E4', 'A4', 'F#4', 'E4', 'G4', 'D5', 'A4', 'E4', 'D5', 'G4'].forEach((n, i) => put('bells', [[SUN + 4 * i, n, i % 8 ? .85 : 1, 4]]));
put('bells', [[158, 'D5', .75, 2], [166, 'A4', .75, 2], [174, 'A4', .8, 2]]);

// THE HAND BELLS: the tune's four notes again, small and far off, wherever the tune holds its breath. Then the tune
const tiny = (at, ns, v) => { const [a, b, c] = ns.split(' '); put('handbells', [[at, a, v, .7], [at + .75, b, v2(v * .85), .4], [at + 1, c, v2(v * .92), .5], [at + 1.5, a, v2(v * .85), 1.4]]); };
tiny(29, 'F#5 B5 A5', .42); tiny(38, 'E5 A5 G5', .44); tiny(45, 'D6 G6 F#6', .48); tiny(53, 'A5 D6 C#6', .55);
put('handbells', pin(up(TUNE, 12), GEARS, .55, .75, .9)); put('handbells', chord(84, ['D6'], .8, 3));
for (const [b, ns] of [[88, 'D6'], [90, 'D6'], [92, 'G5 D6'], [94, 'D6'], [96, 'G5 E6'], [98, 'E6'], [100, 'A5 E6'], [102, 'E6'], [104, 'A5 D6'], [106, 'A5'], [108, 'B5 D6'], [110, 'D6'], [112, 'C#6 G5'], [114, 'D6'], [116, 'A5 E6']]) put('handbells', chord(b, ns.split(' '), .72, 1.8));
put('handbells', pin(up(GREAT, 12), SUN, .92, 1, .9)); put('handbells', [[176, 'D6', 1, 3.6], [180, 'E6', 1, 1.9], [182, 'G6', 1, 1.9]]);

// THE MARIMBA: the fast wheel, 7 teeth of a sixteenth, then 8
gear('marimba', [0, 2, 1, 3, 2, 4, 3], .25, GEARS, KEYS, 'A3', 'D5', .45, .6);
gear('marimba', [0, 2, 1, 3, 2, 4, 3], .25, KEYS, BREATH, 'A3', 'D5', .6, .9);
gear('marimba', [0, 2, 1, 3, 2, 4, 3, 1], .25, SUN, CUT, 'A3', 'D5', .75, .85);

// THE STAIRCASE: only ever a gesture. It runs in the bars where the tune stands still
const SC = 'A4 B4 C#5 D5 E5 F#5 G5 A5 B5 C#6 D6 E6 F#6 G6'.split(' ');
const run = (at, from, to, v0, v1, step = .25) => { const a = SC.indexOf(from), b = SC.indexOf(to), s = Math.sign(b - a); for (let i = 0; i <= Math.abs(b - a); i++) put('staircase', [[r4(at + i * step), SC[a + s * i], v2(lerp(v0, v1, i / Math.abs(b - a))), .5]]); };
run(61, 'B5', 'D5', .45, .5, .5); run(77, 'D6', 'E5', .55, .65);
run(106, 'A4', 'G5', .6, .7); run(110, 'B4', 'A5', .7, .8); run(112, 'C#5', 'B5', .75, .85); run(116, 'E5', 'E6', .85, 1);
run(130, 'F#5', 'F#6', .75, .9); run(132.25, 'E6', 'G5', .85, .7); run(146, 'E5', 'E6', .75, .9); run(148.25, 'D6', 'F#5', .85, .7);
run(162, 'G5', 'F#6', .8, .95); run(174, 'A4', 'A5', .8, .95);
'A4 D5 E5 G5 A5 B5 D6 E6'.split(' ').forEach((n, i) => put('staircase', [[180 + i * .5, n, v2(.85 + .02 * i), .5]]));

// THE GRAND: long long short, the chord over its root
const grand = (b0, b1, v0, v1 = v0) => { for (let b = b0; b < b1; b += 4) for (const [o, w] of TD){ const x = b + o, c = chAt(x), v = lerp(v0, v1, (b - b0) / (b1 - b0)) * w; if (o !== 1.5) put('dulcimer', [[x, root(c, 'A1'), v2(v), 1.4]]); put('dulcimer', chord(x, tones(c, 'A3', 'G4'), v * .82, o === 3 ? .9 : 1.4)); } };
grand(GEARS, KEYS, .5, .62); grand(KEYS, HOUR, .75, .82);
for (let b = HOUR; b < BREATH; b += b < 112 ? 1 : .5) put('dulcimer', chord(b, ['A1', 'A2'], lerp(.5, 1, (b - HOUR) / 14) * (b % 2 ? .8 : 1), .5));
for (let b = SUN; b < CUT; b++){ const c = chAt(b), R = root(c, 'A1'); if (b % 2 === 0) put('dulcimer', [[b, R, .92, 1.8]]); put('dulcimer', chord(b, tones(c, 'A3', 'G4').slice(b % 2 ? 1 : 0), b % 4 ? b % 2 ? .62 : .74 : .85, .9)); }   // sunrise: it stops leaning and strides

// THE HORNS: a floor under the second half of the tune, the turns of the key, and at last the tune itself
const hn = (b, ns, v, d) => put('horns', chord(b, ns.split(' '), v, d));
hn(72, 'D4 A4', .42, 3.8); hn(76, 'D4 B4', .5, 3.8); hn(80, 'D4 F#4', .5, 1.8); hn(82, 'E4 G4', .5, .9); hn(83, 'E4 A4', .55, .9);
hn(84, 'D4 D5', .85, 3.6); hn(88, 'D4 D5', .8, 3.4); hn(92, 'G4 D5', .8, 3.4); hn(96, 'G4 E5', .84, 3.4); hn(100, 'A4 E5', .84, 3.4);
hn(104, 'A3 F#4', .6, 3.6); hn(108, 'A3 G4', .7, 3.6);
for (const b of [112, 112.75, 113.25, 114, 114.75, 115.25, 116, 116.5, 117, 117.5]) hn(b, b < 114 ? 'C#5 G4' : b < 116 ? 'D5' : 'E5 A4', lerp(.7, 1, (b - 112) / 5.5), .4);
put('horns', pin(GREAT, SUN, .95, 1, .93)); put('horns', [[176, 'D5', 1, 3.7], [180, 'E5', 1, 1.8], [182, 'G5', 1, 1.8]]);
for (const [b, n, d] of [[120, 'D4', 3.8], [124, 'A3', 3.8], [128, 'D4', 3.8], [132, 'D4', 3.8], [136, 'D4', 3.8], [140, 'D4', 3.8], [148, 'A3', 3.8], [152, 'D4', 3.8], [156, 'A3', 1.8], [158, 'D4', 1.8], [160, 'D4', 3.8], [164, 'D4', 1.8], [166, 'A3', 1.8], [168, 'A3', 3.8], [174, 'A3', 1.8], [176, 'D4', 3.6]]) put('horns', [[b, n, .8, d]]);

// THE LIGHT ORGAN AND ITS CHOIR
const org = (b0, b1, v0, v1, pipes = true, choir = true) => { for (const [b, c, d] of spans(b0, b1)){ const v = lerp(v0, v1, (b - b0) / (b1 - b0));
  if (pipes) put('organ', chord(b, [root(c, 'C2'), ...tones(c, 'G3', 'F#4')], v, d - .12)); if (choir) put('organ', chord(b, tones(c, 'G4', 'F#5').map(n => n + '|choir'), v * .9, d - .12)); } };
put('organ', chord(LAST - 180, ['B3|choir', 'F#4|choir'], .26, 7.6));                 // (beat 16: the first breath)
org(40, GEARS, .28, .36, false); org(GEARS, 72, .36, .4, false); org(72, KEYS, .42, .6); org(KEYS, HOUR, .66, .72); org(HOUR, 116, .5, .9);
put('organ', chord(116, ['A2', 'A3', 'C#4', 'E4', 'A4|choir', 'C#5|choir', 'E5|choir'], 1, 1.9));
org(SUN, CUT, .95, 1);
put('organ', chord(LAST, ['E4|choir', 'A4|choir', 'B4|choir', 'D5|choir'], .3, 7.4));

// THE GREAT STRINGS: roots
const bs = (b0, b1, v, extra) => { for (const [b, c, d] of spans(b0, b1)){ put('bass', [[b, root(c, 'A1'), v2(v), d]]); if (extra && d >= 4) put('bass', [[b + 3, root(c, 'A1'), v2(v * .7), 1]]); } };
bs(48, GEARS, .5); bs(GEARS, KEYS, .68, true); bs(KEYS, HOUR, .85, true);
for (let b = HOUR; b < BREATH; b += 2) put('bass', [[b, 'A1', v2(.7 + .02 * (b - HOUR)), 2]]);
bs(SUN, CUT, 1, true);

// ---- DRUMS -------------------------------------------------------------------------------------------
const D = {}, hit = (l, b, v, ...c) => (D[l] ||= []).push([r4(b), v2(v), ...c]);
// the tick: once a second. It is heard bare at both ends, and it is somewhere in every bar between
for (let b = 0; b < BREATH; b += 2) if (b !== 2) { hit('hat', b, b % 4 ? .8 : 1); if (b < 48) hit('kick', b, (b % 4 ? .16 : .24) * (b < WHEELS ? 1 : .7)); }        // (a hammer on a great wheel: bright click, soft knock)
for (let b = CUT; b <= 200; b += 2) { hit('hat', b, b % 4 ? .8 : 1); hit('kick', b, (b % 4 ? .16 : .24) * (b > LAST ? .8 : 1)); }
for (let b = GEARS; b < KEYS; b += .5) if (b % 2) hit('hat', b, b % 1 ? .24 : .34);
for (let b = GEARS; b < KEYS; b += 4) for (const [o, w] of TD) hit('kick', b + o, lerp(.42, .62, (b - GEARS) / 32) * w);
for (let b = 72; b < 84; b += 4) hit('snare', b + 2, .26 + .02 * (b - 72));
hit('ride', 83, .3); hit('crash', 84, .55);
const TOMS = ['floorHigh', 'floorHigh', 'tomLow', 'floorHigh', 'tomMid', 'tomLow', 'tomHiMid', 'tomMid'];
for (let b = KEYS; b < HOUR; b += 4){ for (let i = 0; i < 8; i++) hit(TOMS[i], b + i * .5, (i === 0 || i === 3 || i === 6 ? .6 : .32)); for (const [o, w] of TD) hit('kick', b + o, .8 * w); hit('snare', b + 2, .4); }
hit('crash', KEYS, .6); hit('crash', 96, .7);
for (let b = HOUR; b < BREATH; b += 2) hit('kick', b, .6 + .025 * (b - HOUR));
for (let i = 0; i < 40; i++) hit('snare', 108 + i * .25, (.1 + .75 * (i / 40) ** 1.7) * (i % 4 ? .85 : 1));
for (let i = 0; i < 16; i++) hit('ride', 110 + i * .5, .12 + .03 * i);
hit('kick', BREATH, 1); hit('snare', BREATH, .9); hit('china', BREATH, .8, .5);
const broad = (b, v) => { hit('kick', b, v); hit('kick', b + 1, v * .5); hit('snare', b + 2, v * .92); hit('kick', b + 3, v * .7); hit('kick', b + 3.5, v * .5); for (let i = 0; i < 8; i++) hit(i % 4 ? 'hat' : 'ride', b + i * .5, v * (i % 2 ? .32 : .5)); };
for (let bar = 30; bar < 46; bar++) if (bar === 38 || bar === 39){ for (let i = 0; i < 8; i++) hit('ride', 4 * bar + i * .5, (i % 4 ? .3 : .5) + .02 * i); hit('kick', 4 * bar, .7); } else broad(4 * bar, bar < 42 ? .9 : 1);
for (let b = SUN; b < CUT; b += 2) hit('hat', b, b % 4 ? .62 : .72);                       // (the tick, still)
for (let i = 0; i < 8; i++) hit(['floorHigh', 'tomLow'][i % 2], 176 + i * .5, .6 + .03 * i);
for (let i = 0; i < 8; i++) hit('snare', 158 + i * .25, .2 + .06 * i);
const fill = (b, v) => ['tomHigh', 'tomHigh', 'tomHiMid', 'tomHiMid', 'tomMid', 'tomLow', 'floorHigh', 'floorHigh'].forEach((l, i) => hit(l, b + i * .25, v + .02 * i));
for (const [b, v] of [[SUN, 1], [128, .7], [136, .85], [144, .7], [160, 1], [168, .95], [176, 1], [180, 1]]) hit('crash', b, v);
fill(150, .7); fill(166, .75); fill(182, .85); hit('china', 164, .7);
for (const l of Object.keys(D)){ const best = new Map(); for (const e of D[l]){ const o = best.get(e[0]); if (!o || o[1] < e[1]) best.set(e[0], e); } D[l] = [...best.values()].sort((a, b) => a[0] - b[0]); }
// THE SECOND STANZA starts by stepping back (the sun behind one small cloud), and has eight seconds to come up again
const swell = b => b < SUN2 || b >= CUT ? 1 : lerp(.5, 1, (b - SUN2) / 14);
for (const k of Object.keys(P)) if (k !== 'horns') P[k] = P[k].map(e => [e[0], e[1], v2(e[2] * swell(e[0])), ...e.slice(3)]);
// (one strike per note per instant: where two lines meet on a pitch the louder one is played)
for (const k of Object.keys(P)){ const best = new Map(); for (const e of P[k]){ const id = r4(e[0]) + e[1], o = best.get(id); if (!o || o[2] < e[2]) best.set(id, e); }
  P[k] = [...best.values()].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1])); }

// ---- THE STAGE: by hand, a horseshoe round an open aisle, so the dial can throw itself on the floor in front of the belt; tall things at the back
const STAGE = {
  belt: [0, -10, 0], organ: [-22, -26, .35], bells: [22, -27, -.35], staircase: [-35, -16, .9, 3], harpcolumn: [34, -19, -.8, 2],
  bowwheel: [-20, -9, .45], drums: [24, -9, -.3], horns: [-32.5, -1, .95], marimba: [-20.5, 7, .6], bass: [31.5, 5, -1], musicbox: [18.5, 8, -.55],
  dulcimer: [-30, 20, .8], kalimba: [-14, 19, .4], tonguedrum: [13.5, 20, -.4], handbells: [28, 20, -.8],
};

// ---- THE FILM ----------------------------------------------------------------------------------------
/** a pose [eye, aim, lens] on a machine, in its own terms: `off` rad round from its front, `d` u away, eye height, aim height, lens, aim slid
    `side` u along it. (They follow the stage if it moves.) */
const on = (k, off, d, y, ay, fov, side = 0) => { const [x, z, yaw] = STAGE[k], a = yaw + off, X = x + side * Math.cos(yaw), Z = z - side * Math.sin(yaw), r = v => +v.toFixed(2);
  return [r(X + d * Math.sin(a)), y, r(Z + d * Math.cos(a)), r(X), ay, r(Z), fov]; };
/** a shot: cut in on b0 and be moving until b1 (more poses, each with its beat, may stand between) */
const shot = (b0, b1, from, ...to) => { const last = to.pop(); return [[b0, 'c', ...from], ...to.map(([b, ...q]) => [b, 'g', ...q]), [b1 - .01, 'g', ...last]]; };
const FILM = [
  // the marble comes in, and the key is wound
  shot(-10.5, -4.9, [-14.2, 6.4, 8.6, -7.2, 8.2, -6.5, 58], [-12.4, 5, 5.2, -7.6, 8.3, -6.5, 61]),
  shot(-4.9, 0, [17, 38, -10, 40, 45, -45, 40], [28, 47, -14, 40, 45, -45, 50]),
  // TICK: one note (its hour lights behind it), one tick, and then where we are
  shot(0, 4, [.4, -.9, 3, -6, 10.5, -20, 60], [-1, 0, 1, -6.4, 11, -20, 60]),
  shot(4, 8, [14, 86, -46, 38, 86.5, -66, 50], [19, 90, -45, 38, 87.5, -66, 46]),
  shot(8, 16, [0, 17, 64, 0, 28, -96, 58], [0, 11, 52, 0, 27, -96, 58]),
  shot(16, 24, on('musicbox', .55, 13, 2.5, -1, 50), on('musicbox', -.3, 9.5, 1.5, -1.2, 46)),
  // WHEELS: they engage, one after another
  shot(24, 29, [-14, 22, -50, -46, 24, -79, 62], [-24, 30, -54, -50, 30, -79, 62]),
  shot(29, 32, on('handbells', .6, 11, 0, -3, 48), on('handbells', .35, 9.5, -.5, -2.8, 46)),
  shot(32, 36, on('kalimba', -.6, 9, 1.4, -4, 46), on('kalimba', -.2, 7.5, .6, -4, 46)),
  shot(36, 40, [-6, 3, 6, 0, 6.6, -11, 56], [3, 5, 5, 0, 7, -11, 56]),
  shot(40, 44, on('tonguedrum', .6, 9.5, 2, -4, 46), on('tonguedrum', .2, 8, 0, -3.6, 46)),
  shot(44, 48, on('bowwheel', .6, 13, -2, 1.5, 54), on('bowwheel', .35, 11, 0, 1.5, 54)),
  shot(48, 52, on('bass', .5, 13, 1, 0, 54), on('bass', .3, 11, -1, 0, 52)),
  shot(52, 56, on('harpcolumn', -.6, 12, 3, 1, 50), on('harpcolumn', -.8, 9.5, 2, 1.4, 50)),
  // GEARS: two dials, everything turning
  shot(56, 61, [-54, 16, 36, 10, 14, -60, 60], [-44, 11, 40, 10, 15, -60, 58]),
  shot(61, 64, on('staircase', .5, 14, 4, 1.5, 48), on('staircase', .2, 11.5, 3, 1, 48)),
  shot(64, 68, on('marimba', -.6, 11, 2.5, -2, 52), on('marimba', -.2, 9, 1, -1.8, 50)),
  shot(68, 72, on('dulcimer', .75, 12.5, 2.5, -3, 50), on('dulcimer', .4, 10, 1.5, -3, 48)),
  shot(72, 77, on('horns', .5, 13, .5, 0, 52), on('horns', .15, 10, .5, 1, 54)),
  shot(77, 79.5, on('staircase', -.4, 12, 6, 1.5, 50), on('staircase', -.55, 10, 5.4, 1.5, 48)),
  shot(79.5, 84, on('drums', .2, 14.6, 4.6, 2, 56), on('drums', -.1, 12, 3, 1.5, 56)),
  shot(84, 88, [0, 72, 26, 0, -5, -2, 56], [0, 36, 18, 0, -5, -4, 60]),
  // KEYS: the tune changes ground twice
  shot(88, 92, on('drums', -.5, 11, 1.4, 0, 56), on('drums', -.1, 9, 2.2, 0, 56)),
  shot(92, 96, on('organ', .5, 17, 0, 3, 56), on('organ', .2, 13.5, -2, 4, 60)),
  shot(96, 100, [5, 2, 1, -1, 7.6, -11, 60], [-3, 3, 1, 0, 8, -11, 60]),
  shot(100, 104, [-8, -3, 40, 4, 18, -60, 62], [-4, 0, 26, 2, 25, -60, 64]),
  // THE HOUR: six strokes, a cut on each
  shot(104, 108, [0, 26, -57, 0, 16, 104, 66], [0, 12, -46, 0, 18, 104, 66]),
  shot(108, 110, on('bells', -.3, 12, 1, 4, 56), on('bells', -.2, 10, 1.5, 4.4, 54)),
  shot(110, 112, [12, 32, -26, -2, 47, -96, 74], [9, 34, -32, -1, 48, -96, 74]),
  shot(112, 114, on('horns', -.2, 10, .4, 1, 56), on('horns', -.1, 8.4, .6, 1.2, 56)),
  shot(114, 116, on('harpcolumn', -.7, 11, 2.4, 1, 50), on('harpcolumn', -.5, 9, 2, 1.4, 50)),
  shot(116, 118, on('staircase', .3, 13, 2, 1.5, 50), on('staircase', .15, 10, 2.6, 2, 50)),
  shot(118, 120, [0, 48, -34, 0, 48, -96, 74], [0, 47, -44, 0, 47, -96, 74]),
  // THE SUN
  shot(120, 130, [0, -3.4, 33, 0, 22, -96, 66], [124, 0, 6, 46, 0, 24, -96, 62], [0, 33, 66, 0, 12, -70, 62]),
  shot(130, 134, [-26.2, 3, -23.4, -36, 2.4, -14, 54], [-27.5, 6, -22.5, -36, 1.4, -14, 54]),
  shot(134, 140, [-18, 22, 32, 6, -5, 2, 56], [0, 66, 36, 0, -5, 4, 56]),
  shot(140, 144, on('horns', 2.6, 11, 4.5, 1, 56), on('horns', 2.9, 9, 4, 1, 56)),
  shot(144, 148, [-12.5, 3.6, 8, -1, 6.6, -11, 46], [-7, 6, 5.5, -.6, 7.4, -11, 46]),
  shot(148, 152, on('drums', .3, 13, 1.4, 1.2, 56), on('drums', -.2, 11, 2.4, 1, 56)),
  // the sun goes behind one small cloud: stand outside
  shot(152, 160, [12, 48, 150, 0, 46, 0, 48], [66, 84, 320, 0, 44, 0, 38]),
  shot(160, 164, on('handbells', 1.3, 12.5, 1.6, -2.2, 50), on('handbells', .95, 10.5, .4, -2.2, 48)),
  shot(164, 168, on('organ', 2.45, 12, 3.6, 3, 56), on('organ', 3.15, 13, 7, 3, 58)),
  shot(168, 172, [24, 28, -22, 44, 42, -70, 60], [28, 33, -20, 43, 42, -70, 56]),
  shot(172, 176, [-34, 16, -40, -56, 20, -79, 60], [-20, 60, -48, -50, 58, -79, 58]),
  shot(176, 180, on('marimba', 0, 10, 0, -1, 56), on('dulcimer', .6, 13, 3, -2, 56)),
  shot(180, 184, [0, 6, 40, 0, 30, -96, 62], [0, 30, 4, 0, 46, -96, 66]),
  // CUT: the chord does not come
  shot(184, 188, [19, 90, -45, 38, 87.5, -66, 46], [22, 91, -47, 38, 87.5, -66, 44]),
  shot(188, 196, [-4, 6.4, 3.6, -2.4, 7.4, -11, 56], [-1.6, 7, .6, -1.8, 7.8, -11, 54]),
  shot(196, 206.5, [2.6, 8, 4.4, -1.6, 8, -9, 52], [198, 2.1, 8.2, 3.8, -1.5, 9.4, -8, 50], [199, 1.7, 7.4, 3.6, -1.5, 8.2, -7.2, 50], [200, 1, 5.8, 3.4, -1.5, 3.2, -6.3, 50], [201, .3, 4.4, 2.8, -1.5, -4.2, -5.4, 50], [-1.5, -.4, -2.9, -1.5, -5.5, -5.38, 46]),
].flat();

export const _form = { TICK, WHEELS, GEARS, KEYS, HOUR, STRIKE, BREATH, SUN, SUN2, CUT, POISED, LAST, END, HARM };

export default {
  label: 'Wind the Key', sub: 'One Marble, 1 · an overture for a clock at first light',
  bpm: 120, barBeats: 4,
  scale: ['D', 'E', 'F#', 'G', 'A', 'B', 'C#', 'F', 'A#', 'C'],
  room: 'clocktower',
  album: { n: 1, note: 'A4' },
  stage: STAGE,
  film: FILM, filmCarry: true,                        // [beat, cut | glide, eye, aim, lens]; a move is already under way at its cut
  mix: {                                                                              // (measured, machine by machine, section by section: docs/album/wind-the-key.md)
    musicbox: [[0, .9], [WHEELS, .42], [GEARS, .36], [SUN, .35], [CUT, 1]],
    kalimba: [[0, .18], [GEARS, .19], [SUN, .2]],
    harpcolumn: [[0, 1], [40, .85], [GEARS, .65], [SUN, .6], [CUT, 1]],
    tonguedrum: [[0, .55], [GEARS, .42], [SUN, .32]],
    bowwheel: [[0, .85], [GEARS, .55], [KEYS, .53], [SUN, .53], [CUT, .7]],
    bells: [[0, .5], [HOUR, 1], [SUN, .65]],
    handbells: [[0, .6], [GEARS, .72], [KEYS, .5], [SUN, .6]],
    marimba: [[0, .26], [SUN, .23]],
    staircase: [[0, .7], [HOUR, .6]],
    dulcimer: [[0, .55], [KEYS, .43], [SUN, .48]],
    horns: [[0, .4], [KEYS, .34], [HOUR, .44], [SUN, .66]],
    organ: [[0, .7], [GEARS, .32], [KEYS, .24], [HOUR, .29], [SUN, .2], [CUT, .5]],
    bass: [[0, 1], [GEARS, .6], [KEYS, .75], [SUN, .85]],
  },
  master: { near: .25, trim: .6, wind: [2.5, .36, 6], fade: .8, 
    gain: [[0, .4], [WHEELS, -1], [40, -1.6], [GEARS, -3.6], [84, -3.4], [KEYS, -3.2], [HOUR - .1, -3.2], [HOUR, -6], [116, -3.6], [BREATH, -1.6], [SUN - .1, -1.6], [SUN, -2.6], [SUN2 - .1, -2.8], [SUN2, -4.4], [168, -2.6], [176, -1.8], [CUT - .1, -1.5], [CUT + 3, 0], [END, 0]],
    width: [[0, -1], [GEARS, 0], [BREATH, 0], [BREATH + .5, -3], [SUN - .1, -3], [SUN, 3], [CUT, 3], [CUT + 3, 0], [END, 0]] },
  // the world's own score (rooms/clocktower): plain data, every list is [[beat, value], …]
  world: {
    day: [[0, 0], [WHEELS, .05], [GEARS, .16], [KEYS, .26], [STRIKE, .36], [BREATH, .42], [SUN - .1, .44], [SUN, .49], [SUN + 2, .60], [SUN + 12, .67], [SUN2, .74], [CUT, .82], [END, .82]],   // 0 before dawn, .5 the sun's edge clears the cloud … 1 full sun (track 10's)
    reset: .45,                                                                        // (the last picture keeps its sun until the film has faded)
    grain: [[TICK, 2], [WHEELS, 1], [GEARS, .5], [HOUR, 2], [SUN, .125], [CUT, 2]], stop: 202,      // the train lets through so many beats a step: the tick, then finer and finer, the six strokes, and running
    clock: { six: BREATH, beats: 4 },                                                  // the hands: a minute a bar, and six o'clock on the sixth stroke
    pendulum: { release: 0, catch: 192, period: 32 }, wind: [.3, .36, 6],               // (it crosses the middle on the downbeat of every fourth bar)
    waves: [...[0, 1, 2, 3, 4, 5].map(i => [STRIKE + 2 * i, .35 + .1 * i]), [SUN, 1.3], [SUN2, .8], [168, .8], [176, 1], [180, 1]],
    drain: [-1.5, -5.38], drop: 201,                                                    // where and when the marble leaves: the hour hand's shadow points there
    tick: [...Array(101).keys()].map(i => 2 * i).filter(b => b !== 2 && b !== BREATH),   // the escapement's own beats (it is held from BREATH to SUN, and after 200)
    strokes: [0, 1, 2, 3, 4, 5].map(i => STRIKE + 2 * i),                             // the hour: six
    wake: [['harpcolumn', 8], ['musicbox', 16], ['kalimba', 32], ['handbells', 29], ['tonguedrum', 40], ['organ', 40], ['bowwheel', 44], ['bass', 48], ['marimba', GEARS], ['dulcimer', GEARS], ['bells', GEARS], ['drums', GEARS], ['staircase', 61], ['horns', 72]],
    teeth: { musicbox: [3, .5], harpcolumn: [4, .5], kalimba: [5, .25], marimba: [7, .25] }, mesh: SUN,                 // [teeth, beats a tooth]; from `mesh` every wheel has 8
    cut: CUT, hold: [[BREATH, SUN], [CUT, END]],
  },
  melody: lead, alto: { delay: GEARS, notes: altoLine },
  parts: P, drums: D,
};
