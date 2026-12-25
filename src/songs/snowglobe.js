/* CAROL OF THE BELLS: THE SNOW GLOBE. A new, full-length telling of Mykola Leontovych's
   "Shchedryk" (1916, public domain), with Franz Gruber's "Silent Night" (1818, public domain)
   asleep in the middle of it. Only the tunes are borrowed: no lyrics, nobody's arrangement.
   (The 46 s carol-of-the-bells.js is the miniature; this is the whole piece.)

   THE STORY. A snow globe on a mantelpiece, Christmas Eve. Somebody winds the key: the music box
   inside starts the ostinato, slow, then up to speed. The village wakes machine by machine, the
   snow becomes a storm, the storm stops dead, and in the quiet a theremin sings Silent Night over
   the SAME four-note cell, which has turned major without changing its shape. Then the clock runs
   out, everything comes back at once in Leontovych's own key, the last chord is major, and the
   spring runs down. The very last note is late, as it always is.

   ONE CELL. ♩ ♪♪ ♩ (Bb A Bb G) under everything, as in the original. The three keys share the note G,
   and G is what the cell keeps coming home to or starting from:
       E MINOR   G F# G E      the original down a third
       G MAJOR   B A  B G      over Silent Night: the carol, heard smiling
       G MINOR   Bb A Bb G     the original's own key, for the finale
   The build into the finale is Leontovych's own dominant passage (bars 25–28 of his score: the
   scale runs D E F# G A Bb | C D C Bb over a D pedal).

   TIME. 3/4 at 168. Silent Night is augmented two to one: its quarter is two of ours (84 bpm), so one
   of its bars is exactly two cells. 160 bars, 480 beats, 2:51.

   FORM (bars from 0):
     WIND      0–7     the music box alone, winding up to speed; the belt breathes one low ball
     WAKING    8–39    the whole 32-bar carol, E minor, one machine at a time:
                         8 belt · 12 tubular bells (E D C B) · 16 HAND BELLS take the cell, kalimba ·
                        20 tongue drum's pulse, bow wheel · 24 the up-a-third verse, string bass ·
                        28 "G G G F Eb", horns far away · 32 the scale runs: THE STAIRCASE · 36 the kit wakes
     STORM    40–71    the same 32 bars with the riff forge: half-time, then driving; 68–71 it blows out
     SILENT   72–103   Silent Night (16 of its bars): theremin, grand, kalimba, choir, falling snow
     CLOCK   104–111   the D pedal: the runs return, first alone, then everybody. Bar 111: one hit, one
                       ball in the air, silence
     GLORIA  112–143   G minor, everyone, the theremin's descant on top; double kick from 136
     STAR    144–151   the held chord, Leontovych's own coda (D C D … G) and the last chord: G MAJOR
     DOWN    152–159   the spring runs out: B A B … G

   The score followed bar by bar for each 32-bar statement (S = Leontovych's bars 1–32): the soprano
   on the belt, the alto's falling dotted halves (G F Eb D) on the tubular bells and the horns, the
   tenor's rising inner line D E F G (bars 17–20, over a G pedal) on the bow wheel, the bass's cell in
   the bass at 21–24. */

// ---- helpers ---------------------------------------------------------------------------------
const PC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const num = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return PC.indexOf(m[1]) + 12 * (+m[2] + 1); };
const name = k => PC[((k % 12) + 12) % 12] + (Math.floor(k / 12) - 1);
const up = (n, s) => name(num(n) + s);
const r4 = x => +x.toFixed(4);
const v2 = x => +Math.max(.05, Math.min(1, x)).toFixed(2);
const N = n => 3 * n;                                                  // bar → its first beat
const sum = l => l.reduce((s, [, d]) => s + d, 0);
const tr = (line, s) => line.map(([n, d, v]) => v === undefined ? [up(n, s), d] : [up(n, s), d, v]);
const rep = (line, k) => Array.from({ length: k }, () => line).flat();
const dyn = (line, v0, v1 = v0) => { const T = sum(line); let b = 0; return line.map(([n, d]) => {   // a hairpin + the bar's lilt
  const v = v0 + (v1 - v0) * b / T, on = Math.abs(b % 3) < 1e-6 ? 1 : b % 1 ? .8 : .9; b += d; return [n, d, v2(v * on)]; }); };
/** a chained line → pinned events (hold: how much of each note is held) */
const pin = (line, at, v0 = .7, v1 = v0, hold = .95) => { const T = sum(line); let b = 0; return line.map(([n, d, v]) => {
  const on = Math.abs(b % 3) < 1e-6 ? 1 : b % 1 ? .82 : .9, e = [r4(at + b), n, v2(v ?? (v0 + (v1 - v0) * b / T) * on), r4(d * hold)]; b += d; return e; }); };
const soft = (line, k) => line.map(([n, d, v = 1]) => [n, d, v2(v * k)]);
const chord = (at, notes, v, d) => notes.map((n, i) => [r4(at), n, v2(v * (1 - .03 * i)), d]);

// ---- Leontovych, in G minor (his key, his octave) ----------------------------------------------
const cell = (a, b, c) => [[a, 1], [b, .5], [a, .5], [c, 1]];
const pulse = n => [[n, 1], [n, .5], [n, .5], [n, 1]];
const OST = cell('A#4', 'A4', 'G4'), OST3 = cell('D5', 'C5', 'A#4');
const FALL = [['G5', 1], ['G5', .5], ['G5', .5], ['F5', .5], ['D#5', .5], ['D5', 1], ['D5', .5], ['D5', .5], ['C5', .5], ['A#4', .5],
              ['C5', 1], ['C5', .5], ['C5', .5], ['D5', .5], ['C5', .5], ['G4', 1], ['G4', .5], ['G4', .5], ['G4', 1]];
const RUN = ['D4', 'E4', 'F#4', 'G4', 'A4', 'A#4'].map(n => [n, .5]).concat([['C5', .5], ['D5', .5], ['C5', 1], ['A#4', 1]]);
const RUNS = [...RUN, ...RUN];                                                        // 4 bars
const SOP = [...rep(OST, 16), ...rep(OST3, 4), ...FALL, ...RUNS, ...rep(OST, 4)];     // wait for it: 12 + 4 below
/* his 32 bars: 1–12 the cell · 13–16 the cell a third up · 17–20 the falling verse · 21–24 the runs … our
   statement keeps his proportions but not the four idle bars: 16 cell, 4 up a third, 4 fall, 4 runs, 4 cell */
// a statement's harmony, one [root, chord] per bar (G minor)
const HARM = ['g','g','g','g', 'g','F','Eb','D', 'g','F','Eb','D', 'Eb','g','c','g', 'g','g2','F6','g', 'c','g','c','g', 'D','D','D','D', 'g','F','Eb','D'];
const EM = -3;                                                                        // his key → ours

// ---- THE BELT ------------------------------------------------------------------------------------
const S1 = 24, S2 = 120, SN = 216, BLD = 312, S3 = 336, CO = 432, LAST = 447, WD = 456, END = 480;
const lead = [
  ['E5', 6, .16], ['E5', 4.5, .16], ['E5', 7.125, .16], ['E5', 6.375, .16],   // (on the box's own stretching bars)
                                                        // WIND: one ball, breathing
  ...dyn(tr(SOP.slice(0, 64), EM + 12), .42, .6), ...dyn(tr(SOP.slice(64), EM + 12), .62, .85),     // WAKING
  ...dyn(tr(SOP.slice(0, 64), EM + 12), .7, .78), ...dyn(tr(SOP.slice(64, -16), EM + 12), .8, .86), ...dyn(tr(rep(OST, 4), EM + 12), .72, .3),   // STORM, blowing out
  // SILENT: a chord tone every six beats, the belt's tallest arcs
  ...['D6', 'B5', 'D6', 'G5', 'A5', 'C6', 'B5', 'D6', 'F#5', 'A5', 'B5', 'E6', 'D6', 'F#5', 'B5', 'G5'].map((n, i) => [n, 6, v2(.34 + (i % 4 ? 0 : .06))]),
  // CLOCK: two long D's under the first runs, then the runs, then the ball in the air
  ['D5', 6, .4], ['D5', 6, .5], ...dyn(tr(RUN, 12), .6, .8), ['D5', .5, .85], ['E5', .5, .87], ['F#5', .5, .9], ['G5', .5, .92], ['A5', .5, .95], ['A#5', .5, .97], ['D6', 3, 1],
  ...dyn(tr(SOP, 12), .88),                                                             // GLORIA
  ['G5', 9, 1], ['D6', 3, .7], ['C6', 1.5, .62], ['D6', 1.5, .7], ['G5', 33, .9],      // STAR (then it rests on its magnet)
];
const alto = {
  delay: S2,
  notes: [
    ...dyn(tr([...rep(OST, 4), ...rep([['G4', 3], ['F4', 3], ['D#4', 3], ['D4', 3]], 2)], EM), .8, .9),
    ...dyn(tr([...rep(pulse('G4'), 3), ['G4', 3], ...rep(OST, 4), ...rep(pulse('G4'), 4), ...rep(OST, 4)], EM), .85), ...dyn(tr(rep(OST, 4), EM), .7, .25),
    ...['G4', 'D5', 'G4', 'B4', 'F#4', 'A4', 'G4', 'B4', 'C5', 'F#4', 'G4', 'B4', 'B4', 'C5', 'D5', 'D4'].flatMap(n => [[n, 6, .28]]),
    ...dyn(rep(pulse('D4'), 7), .35, .9), ['D4', 3, .95],
    ...dyn([...rep(OST, 4), ...rep([['G4', 3], ['F4', 3], ['D#4', 3], ['D4', 3]], 2), ...rep(pulse('G4'), 4), ...rep(OST, 4), ...rep(pulse('G4'), 4), ...rep(OST, 8)], .92, 1),
    ['G4', 9, .9], ['D5', 3, .6], ['A4', 3, .6], ['B4', 33, .8],
  ],
};

// ---- SILENT NIGHT (Gruber), G major, its quarter = two of ours: bars 1–8 and 17–24 -----------------
const NIGHT = [
  ['D5', 3], ['E5', 1], ['D5', 2], ['B4', 6], ['D5', 3], ['E5', 1], ['D5', 2], ['B4', 6],
  ['A5', 4], ['A5', 2], ['F#5', 6], ['G5', 4], ['G5', 2], ['D5', 6],
  ['A5', 4], ['A5', 2], ['C6', 3], ['A5', 1], ['F#5', 2], ['G5', 6], ['B5', 6],
  ['G5', 2], ['D5', 2], ['B4', 2], ['D5', 3], ['C5', 1], ['A4', 2], ['G4', 12],
];
const NCH = ['G', 'G', 'G', 'G', 'D7', 'D7', 'G', 'G', 'D7', 'D7', 'G', 'Em', 'G', 'D7', 'G', 'G'];      // one per its bar
const MAJ = cell('B5', 'A5', 'B5').slice(0, 3).concat([['G5', 1]]);                                      // the cell, smiling: B A B G
const DOM = cell('A5', 'G5', 'F#5');
const smile = i => NCH[i] === 'D7' ? DOM : MAJ;

// ---- THE PARTS ------------------------------------------------------------------------------------
const P = { musicbox: [], handbells: [], bells: [], tonguedrum: [], kalimba: [], staircase: [], theremin: [], bowwheel: [], organ: [], horns: [], riff: [], bass: [], dulcimer: [] };
const put = (k, ev) => P[k].push(...ev);

// MUSIC BOX: it opens and closes the globe. Cells stretch as the spring is wound …
const stretch = (c, k) => c.map(([n, d]) => [n, d * k]);
{ let b = 0; const hi = tr(OST, EM + 24);
  for (const k of [2, 1.5, 1.25, 1.125, 1.0625, 1.0625]){ put('musicbox', pin(stretch(hi, k), b, .62)); b += 3 * k; } }  // 24 beats: up to speed
put('musicbox', pin(rep(tr(OST, EM + 24), 8), S1, .5, .4));
put('musicbox', pin(rep(tr(OST, EM + 24), 4), N(28), .5));
put('musicbox', pin(rep(tr(OST, EM + 24), 4), N(68), .45, .55));                       // what is left when the storm has blown out
for (let i = 0; i < 16; i++) put('musicbox', pin(rep(tr(smile(i), 12), 2), SN + 6 * i, .4));
put('musicbox', pin(rep(tr(OST, 24), 16), S3, .62));
put('musicbox', pin(rep(tr(OST, 24), 4), N(140), .7));
{ // … and stretch again as it runs down: B A B G, B A B G, B A B … G
  let b = WD; const hi = tr(MAJ, 12);
  for (const k of [1, 1.2, 1.6]){ put('musicbox', pin(stretch(hi, k), b, .56)); b += 3 * k; }
  put('musicbox', [[r4(b), 'B6', .5], [r4(b + 2.4), 'A6', .46], [r4(b + 4), 'B6', .44], [r4(b + 9.2), 'G6', .4]]); }

// HAND BELLS: the cell itself, a bell a note
put('handbells', pin(rep(tr(OST, EM + 12), 8), N(16), .55, .7, .9));
put('handbells', pin(rep(tr(OST3, EM + 12), 4), N(24), .75, .85, .9));
put('handbells', pin(rep(tr(OST, EM + 12), 4), N(36), .7, .85, .9));
put('handbells', pin(rep(tr(OST, EM + 12), 16), S2, .85, .95, .9));
put('handbells', pin(rep(tr(OST3, EM + 12), 4), N(56), .95, .95, .9));
for (const i of [12, 14, 15]) put('handbells', pin(rep(MAJ, 1), SN + 6 * i, .34, .34, 2));       // "sleep in heavenly peace": far off
put('handbells', [[N(110) + 3 + 1.5, 'D6', .5, 2]]);                                              // one bell in the silence
put('handbells', pin(rep(tr(OST, 12), 16), S3, .95, 1, .9));
put('handbells', pin(rep(tr(OST3, 12), 4), N(128), 1, 1, .9));
for (const b of [137, 139]) put('handbells', [[N(b), 'C6', 1, .5], [N(b) + .5, 'D6', 1, .5], [N(b) + 1, 'C6', 1, 1], [N(b) + 2, 'A#5', 1, 1]]);
put('handbells', pin(rep(tr(OST, 12), 4), N(140), 1, 1, .9));
put('handbells', [[CO + 9, 'D6', .8, 3], [CO + 12, 'C6', .72, 1.5], [CO + 13.5, 'D6', .78, 1.5], ...chord(LAST, ['G5', 'B5', 'D6'], .95, 8.4)]);

// TUBULAR BELLS: ding (one), dong (three): the alto's falling line. Chord tones that agree with the next bar
const DING = { Em: ['E5', 'B4'], D: ['D5', 'A4'], C: ['G4', 'E4'], B: ['B4', 'F#4'], g: ['G5', 'D5'], F: ['F5', 'C5'], Eb: ['D#5', 'A#4'], D_: ['D5', 'A4'] };
const ding = (bar, chs, v) => chs.forEach((c, i) => { const [a, b] = DING[c]; put('bells', [[N(bar + i), a, v2(v)], [N(bar + i) + 2, b, v2(v * .78)]]); });
ding(12, ['Em', 'D', 'C', 'B'], .5); ding(16, ['Em', 'D', 'C', 'B'], .56);
for (const [b, n] of [[24, 'E5'], [26, 'D5'], [28, 'E5'], [30, 'E5'], [32, 'B4'], [34, 'F#4']]) put('bells', [[N(b), n, .6]]);
ding(40, ['Em', 'Em', 'Em', 'Em'], .85); ding(44, ['Em', 'D', 'C', 'B'], .9); ding(48, ['Em', 'D', 'C', 'B'], .95);
for (const [b, n] of [[52, 'E5'], [54, 'E5'], [56, 'E5'], [58, 'D5'], [60, 'E5'], [62, 'E5'], [64, 'B4'], [66, 'F#4']]) put('bells', [[N(b), n, .85]]);
for (const [i, n, v] of [[0, 'G4', .34], [7, 'D5', .3], [11, 'B4', .36], [15, 'G4', .34]]) put('bells', [[SN + 6 * i, n, v]]);
for (let i = 0; i < 6; i++) put('bells', [[BLD + 3 * i, 'D5', v2(.42 + .09 * i)]]);                // the clock
put('bells', [[N(110), 'D5', 1]]);
ding(112, ['g', 'g', 'g', 'g'], .95); ding(116, ['g', 'F', 'Eb', 'D_'], 1); ding(120, ['g', 'F', 'Eb', 'D_'], 1);
for (let b = 124; b < 136; b += 2) put('bells', [[N(b), b < 128 || b >= 132 ? 'G5' : 'D5', .9]]);
for (let b = 136; b < 140; b++) put('bells', [[N(b), 'D5', .85]]);
ding(140, ['g', 'F', 'Eb', 'D_'], 1);
put('bells', [...chord(CO, ['G5', 'D5'], 1, 9), [CO + 9, 'D5', .8], [CO + 13.5, 'A4', .6], ...chord(LAST, ['G4', 'B4', 'G5'], 1, 8.4)]);

// TONGUE DRUM: the ♩♪♪♩ heartbeat on the roots
const hb = (bar, roots, v) => roots.forEach(([a, b], i) => put('tonguedrum', [[N(bar + i), a, v], [N(bar + i) + 1, b, v2(v * .7)], [N(bar + i) + 1.5, b, v2(v * .62)], [N(bar + i) + 2, a, v2(v * .78)]]));
const HB_E = { Em: ['E3', 'B3'], D: ['D3', 'A3'], C: ['C3', 'G3'], B: ['B3', 'D3'], Bp: ['B3', 'B3'], Am: ['A3', 'E3'] };
hb(8, Array(4).fill(['E3', 'B3']), .34);
hb(20, ['Em', 'D', 'C', 'B'].map(c => HB_E[c]), .5); hb(24, Array(4).fill(HB_E.Em), .58); hb(28, ['Am', 'Em', 'Am', 'Em'].map(c => HB_E[c]), .62); hb(32, Array(4).fill(HB_E.Bp), .66);
hb(36, ['Em', 'D', 'C', 'B'].map(c => HB_E[c]), .74);
for (let i = 0; i < 16; i++) put('tonguedrum', NCH[i] === 'D7' ? [[SN + 6 * i, 'D3', .36], [SN + 6 * i + 4, 'A3', .26]] : [[SN + 6 * i, NCH[i] === 'Em' ? 'E3' : 'G3', .36], [SN + 6 * i + 4, NCH[i] === 'Em' ? 'B3' : 'D3', .26]]);
[.3, .38, .46, .56, .66, .76].forEach((v, i) => hb(104 + i, [['D3', 'A3']], v));
hb(112, Array(4).fill(['G3', 'D3']), .85);
hb(128, Array(4).fill(['G3', 'D3']), .85);
hb(140, [['G3', 'D3'], ['F3', 'C3'], ['D#3', 'G3'], ['D3', 'A3']], .9);

// KALIMBA: answers in the cracks of the cell (offbeats), then the stars over Silent Night
const KAL = { Em: ['B4', 'E5', 'G4', 'B4'], D: ['A4', 'D5', 'F#4', 'A4'], C: ['G4', 'E5', 'C5', 'G4'], B: ['F#4', 'D5', 'B4', 'F#4'] };
const kal = (bar, chs, v) => chs.forEach((c, i) => [.5, 1, 2, 2.5].forEach((o, j) => put('kalimba', [[N(bar + i) + o, KAL[c][j], v2(v * (j % 2 ? .85 : 1))]])));
kal(16, ['Em', 'D', 'C', 'B', 'Em', 'D', 'C', 'B'], .5); kal(24, ['Em', 'Em', 'D', 'Em', 'C', 'Em', 'C', 'Em'], .55);
const KN = { G: ['G3', 'D4', 'B4', 'G4', 'D5', 'B4'], D7: ['A3', 'D4', 'C5', 'F#4', 'D5', 'C5'], Em: ['G3', 'E4', 'B4', 'G4', 'E5', 'B4'] };
for (let i = 4; i < 16; i++) KN[NCH[i]].forEach((n, j) => put('kalimba', [[SN + 6 * i + j, n, v2(.42 - .02 * j)]]));

// XYLOPHONE STAIRCASE: the scale runs are why it exists. Thirds over the cell in the tutti
put('staircase', pin(tr(RUNS, EM + 12), N(32), .7, .9));
put('staircase', pin(tr(RUNS, EM + 12), N(64), .95, 1));
put('staircase', pin(tr(RUN, 12), BLD, .4, .55)); put('staircase', pin(tr(RUN, 12), BLD + 6, .55, .7)); put('staircase', pin(tr(RUN, 12), BLD + 12, .75, .9));
put('staircase', pin(tr(RUN.slice(0, 6), 12), BLD + 18, .95, 1));
put('staircase', pin(tr(RUNS, 12), N(136), 1));
put('staircase', pin(rep(tr(OST3, EM + 12).map(([n, d]) => [n, d]), 8), N(44), .6, .7));
put('staircase', pin(rep(tr(OST3, 12), 12), N(116), .62, .7));

// THEREMIN: Silent Night, then the descant over the finale
put('theremin', pin(NIGHT, SN, .72, .82, 1));
put('theremin', pin([['A#4', 3], ['D5', 3], ['G5', 3], ['A#5', 3], ['A#5', 3], ['C6', 3], ['G5', 3], ['D5', 3], ['G5', 3], ['C6', 3], ['A#5', 3], ['D5', 3],
                     ['G5', 3], ['A#5', 3], ['C6', 3], ['A#5', 3]], S3, .8, .95, 1));
put('theremin', pin([['D5', 3], ['F5', 3], ['A#5', 3], ['D5', 3], ['G5', 9]], N(140), .9, 1, 1));
put('theremin', pin([['D5', 3], ['C5', 1.5], ['D5', 1.5], ['G5', 8]], CO + 9, .75, .8, 1));

// BOW WHEEL: the inner lines
const BW = { Em: ['E4', 'G3', 'B3'], D: ['D4', 'F#4', 'A3'], C: ['C4', 'G3', 'E4'], B: ['B3', 'D4', 'F#4'], Bmaj: ['B3', 'D#4', 'F#4'],      // (the runs carry the raised third)
             g: ['G3', 'A#3', 'D4'], F: ['A3', 'C4', 'F4'], Eb: ['G3', 'A#3', 'D#4'], D_: ['A3', 'D4', 'F#4'], c: ['G3', 'C4', 'D#4'], Am: ['A3', 'C4', 'E4'],
             G: ['G3', 'B3', 'D4'], D7: ['A3', 'C4', 'F#4'] };
const bow = (bar, chs, v, len = 1) => chs.forEach((c, i) => put('bowwheel', chord(N(bar + i * len), BW[c], v, 3 * len - .5)));
bow(20, ['Em', 'D', 'C', 'B'], .42);
[['B3', 'E3'], ['C4', 'E3'], ['D4', 'E3'], ['E4', 'E3']].forEach(([n], i) => put('bowwheel', [[N(24 + i), n, v2(.56 + .05 * i), 2.6], [N(24 + i), 'G3', .42, 2.6]]));   // the tenor's rising line
bow(28, ['Am', 'Em', 'Am', 'Em'], .56); bow(32, ['Bmaj', 'Bmaj'], .62, 2); bow(36, ['Em', 'D', 'C', 'B'], .66);
bow(40, ['Em', 'Em'], .8, 2); bow(44, ['Em', 'D', 'C', 'B', 'Em', 'D', 'C', 'B', 'C', 'Em', 'Am', 'Em'], .85);
['B3', 'C4', 'D4', 'E4'].forEach((n, i) => put('bowwheel', [[N(56 + i), n, .9, 2.6], [N(56 + i), 'G3', .7, 2.6]]));
bow(60, ['Am', 'Em', 'Am', 'Em'], .88); bow(64, ['Bmaj', 'Bmaj'], .9, 2); bow(68, ['Em'], .4, 3);
for (let i = 0; i < 16; i++) put('bowwheel', chord(SN + 6 * i, BW[NCH[i]], i < 8 ? .32 : .42, 5.4));
[.28, .48, .75].forEach((v, i) => bow(104 + 2 * i, ['D_'], v, 2));
bow(112, ['g', 'g'], .9, 2); bow(116, ['g', 'F', 'Eb', 'D_', 'g', 'F', 'Eb', 'D_', 'Eb', 'g', 'c', 'g'], .92);
['D4', 'E4', 'F4', 'G4'].forEach((n, i) => put('bowwheel', [[N(128 + i), n, .95, 2.6], [N(128 + i), 'A#3', .75, 2.6]]));
bow(132, ['c', 'g', 'c', 'g'], .92); bow(136, ['D_', 'D_'], .95, 2); bow(140, ['g', 'F', 'Eb', 'D_'], 1);
put('bowwheel', [...chord(CO, BW.g, 1, 8.4), ...chord(CO + 9, BW.D_, .7, 5.5), ...chord(LAST, BW.G, .9, 7.5)]);

// LIGHT ORGAN + CHOIR
const oc = (at, ns, v, d, ch = []) => { put('organ', chord(at, ns, v, d)); put('organ', chord(at, ch.map(n => n + '|choir'), v * .9, d)); };
const OG = { Em: [['E2', 'B2', 'E3', 'G3', 'B3'], ['G4', 'B4']], D: [['D3', 'A3', 'D4'], ['F#4', 'A4']], C: [['C3', 'G3', 'C4'], ['G4', 'C5']], B: [['B2', 'F#3', 'B3'], ['F#4', 'B4']],
             g: [['G2', 'D3', 'G3', 'A#3'], ['A#4', 'D5']], F: [['F2', 'C3', 'F3', 'A3'], ['A4', 'C5']], Eb: [['D#3', 'G3', 'A#3'], ['G4', 'A#4']], D_: [['D3', 'A3', 'D4'], ['F#4', 'A4']],
             c: [['C3', 'G3', 'C4'], ['G4', 'C5']], Am: [['A2', 'E3', 'A3'], ['A4', 'C5']], G: [['G2', 'D3', 'G3', 'B3'], ['B4', 'D5']], D7: [['D3', 'A3', 'C4'], ['F#4', 'C5']] };
const org = (bar, chs, v, len = 1, choirOnly = false) => chs.forEach((c, i) => oc(N(bar + i * len), choirOnly ? [] : OG[c][0], v, 3 * len - .15, OG[c][1]));
org(24, ['Em', 'Em'], .4, 2, true); org(28, ['Am', 'Em', 'Am', 'Em'], .46, 1, true); org(32, ['B', 'B'], .52, 2, true); org(36, ['Em', 'D', 'C', 'B'], .58);
org(40, ['Em', 'Em'], .85, 2); org(44, ['Em', 'D', 'C', 'B', 'Em', 'D', 'C', 'B', 'C', 'Em', 'Am', 'Em'], .85); org(56, ['Em', 'Em'], .85, 2);
org(60, ['Am', 'Em', 'Am', 'Em'], .85); org(64, ['B', 'B'], .9, 2);
for (let i = 0; i < 16; i++) oc(SN + 6 * i, i < 8 ? [] : OG[NCH[i]][0].slice(-2), i < 8 ? .3 : .4, 5.8, i < 4 ? [] : OG[NCH[i]][1]);
org(104, ['D_'], .28, 2, true); org(106, ['D_'], .45, 2); org(108, ['D_'], .7, 2);
org(112, ['g', 'g'], .95, 2); org(116, ['g', 'F', 'Eb', 'D_', 'g', 'F', 'Eb', 'D_', 'Eb', 'g', 'c', 'g'], .95); org(128, ['g', 'g'], .95, 2);
org(132, ['c', 'g', 'c', 'g'], .95); org(136, ['D_', 'D_'], 1, 2); org(140, ['g', 'F', 'Eb', 'D_'], 1);
oc(CO, OG.g[0], 1, 8.6, ['G4', 'A#4', 'D5']); oc(CO + 9, OG.D_[0], .7, 5.7, OG.D_[1]);
oc(LAST, ['G2', 'D3', 'G3', 'B3', 'D4'], 1, 7.5, ['G4', 'B4', 'D5', 'G5']);

// BELLOWS HORNS: the falling line, in octaves (12 horns: E3 D3 G3 F3 | B3 C4 D4 D#4 E4 F4 G4 · B4)
const HN = { Em: ['E3', 'B3', 'E4'], D: ['D3', 'D4'], C: ['G3', 'C4'], B: ['D3', 'B3'], g: ['G3', 'D4', 'G4'], F: ['F3', 'F4'], Eb: ['G3', 'D#4'], D_: ['D3', 'D4'], c: ['G3', 'C4', 'D#4'], G: ['G3', 'B3', 'D4', 'G4'], Am: ['E3', 'C4'] };
const hn = (bar, chs, v, d = 2.7) => chs.forEach((c, i) => put('horns', chord(N(bar + i), HN[c], v, d)));
hn(28, ['Am', 'Em', 'Am', 'Em'], .4); hn(36, ['Em', 'D', 'C', 'B'], .6);
hn(40, ['Em'], .95, 5.6); hn(44, ['Em', 'D', 'C', 'B', 'Em', 'D', 'C', 'B'], .95); hn(60, ['Am', 'Em', 'Am', 'Em'], .9);
const stab = (at, c, v) => put('horns', chord(at, HN[c], v, .4));
for (let b = 52; b < 56; b++) for (const o of [0, 1, 1.5, 2]) stab(N(b) + o, b % 2 ? 'Em' : 'C', o ? .74 : .92);
hn(108, ['D_', 'D_'], .7);
hn(112, ['g'], 1, 5.6); hn(116, ['g', 'F', 'Eb', 'D_', 'g', 'F', 'Eb', 'D_'], 1); hn(132, ['c', 'g', 'c', 'g'], .95);
for (let b = 124; b < 128; b++) for (const o of [0, 1, 1.5, 2]) stab(N(b) + o, b === 124 ? 'Eb' : b === 126 ? 'c' : 'g', o ? .78 : .96);
for (let b = 136; b < 140; b++) for (const o of [0, 1, 1.5, 2]) stab(N(b) + o, 'D_', o ? .8 : 1);
hn(140, ['g', 'F', 'Eb', 'D_'], 1);
put('horns', [...chord(CO, HN.g, 1, 7), ...chord(CO + 9, HN.D_, .6, 5.5), ...chord(LAST, HN.G, 1, 7.2)]);

// RIFF FORGE: the cell's rhythm as a chug
const RF = { Em: ['E2', 'B2', 'E3'], D: ['D3', 'A3', 'D4'], C: ['C3', 'G3', 'C4'], B: ['B2', 'F#3', 'B3'], Am: ['A2', 'E3', 'A3'],
             g: ['G2', 'D3', 'G3'], F: ['F2', 'C3', 'F3'], Eb: ['D#3', 'A#3'], D_: ['D3', 'A3', 'D4'], c: ['C3', 'G3', 'C4'] };
const chug = (bar, chs, v, busy = false) => chs.forEach((c, i) => { const b = N(bar + i), R = RF[c][0];
  put('riff', chord(b, RF[c], v, .9));
  for (const o of busy ? [.5, 1, 1.5, 2.5] : [1, 1.5]) put('riff', [[b + o, R, v2(v * .72), .25]]);
  put('riff', chord(b + 2, RF[c].slice(0, 2), v * .86, busy ? .4 : .8)); });
const ringout = (bar, c, v, bars) => put('riff', chord(N(bar), RF[c], v, 3 * bars));
ringout(40, 'Em', 1, 2); ringout(42, 'Em', .95, 2);
chug(44, ['Em', 'D', 'C', 'B', 'Em', 'D', 'C', 'B', 'C', 'Em', 'Am', 'Em'], .95); chug(56, ['Em', 'Em', 'Em', 'Em'], .95, true); chug(60, ['Am', 'Em', 'Am', 'Em'], .95, true); chug(64, ['B', 'B', 'B', 'B'], 1, true);
ringout(68, 'Em', .8, 3);
for (let i = 0; i < 12; i++) put('riff', [[N(106) + i * .5 + 6, 'D3', v2(.5 + .035 * i), .25]]);
put('riff', chord(N(110) + 3, RF.D_, 1, .4));
ringout(112, 'g', 1, 2); ringout(114, 'g', 1, 2);
chug(116, ['g', 'F', 'Eb', 'D_', 'g', 'F', 'Eb', 'D_', 'Eb', 'g', 'c', 'g', 'g', 'g', 'g', 'g', 'c', 'g', 'c', 'g', 'D_', 'D_', 'D_', 'D_', 'g', 'F', 'Eb', 'D_'], 1, true);
put('riff', [...chord(CO, RF.g, 1, 8), ...chord(LAST, ['G2', 'D3', 'G3'], .95, 8.4)]);

// STRING BASS (8 strings: B1 C2 D2 D#2 E2 F2 G2 A2)
const BS = { Em: 'E2', D: 'D2', C: 'C2', B: 'B1', Am: 'A2', g: 'G2', F: 'F2', Eb: 'D#2', D_: 'D2', c: 'C2' };
const bs = (bar, chs, v, second = 0) => chs.forEach((c, i) => put('bass', [[N(bar + i), BS[c], v], ...(second ? [[N(bar + i) + 1.5, BS[c], v2(v * second)]] : [])]));
bs(20, ['Em', 'D', 'C', 'B'], .6); bs(24, ['Em', 'Em', 'Em', 'Em', 'Am', 'Em', 'Am', 'Em', 'B', 'B', 'B', 'B'], .7); bs(36, ['Em', 'D', 'C', 'B'], .82, .6);
bs(40, ['Em', 'Em', 'Em', 'Em'], 1); bs(44, ['Em', 'D', 'C', 'B', 'Em', 'D', 'C', 'B', 'C', 'Em', 'Am', 'Em', 'Em', 'Em', 'Em', 'Em', 'Am', 'Em', 'Am', 'Em', 'B', 'B', 'B', 'B'], 1, .75);
bs(68, ['Em'], .8);
for (let i = 4; i < 16; i++) put('bass', [[SN + 6 * i, NCH[i] === 'D7' ? 'D2' : NCH[i] === 'Em' ? 'E2' : 'G2', .42]]);
bs(106, ['D_', 'D_'], .5, .5); bs(108, ['D_', 'D_'], .85, .6);
bs(112, ['g', 'g', 'g', 'g'], 1); bs(116, ['g', 'F', 'Eb', 'D_', 'g', 'F', 'Eb', 'D_', 'Eb', 'g', 'c', 'g', 'g', 'g', 'g', 'g', 'c', 'g', 'c', 'g', 'D_', 'D_', 'D_', 'D_', 'g', 'F', 'Eb', 'D_'], 1, .8);
put('bass', [[CO, 'G2', 1], [CO + 9, 'D2', .7], [LAST, 'G2', 1]]);

// MARBLE GRAND: Silent Night's lullaby left hand; hammered octaves in the finale (≤ 20 strings)
const GR = { G: ['G2', 'D3', 'G3', 'B3', 'D4', 'B3'], D7: ['D3', 'A3', 'C4', 'F#4', 'A4', 'F#4'], Em: ['E3', 'B3', 'D4', 'G4', 'B4', 'G4'] };
for (let i = 0; i < 16; i++) GR[NCH[i]].forEach((n, j) => put('dulcimer', [[SN + 6 * i + j, n, v2((j ? .34 : .46) + (i >= 8 ? .06 : 0)), j ? 1.6 : 5.5]]));
put('dulcimer', pin(tr(RUN, 0), BLD + 6, .5, .6)); put('dulcimer', pin(tr(RUN, 0), BLD + 12, .7, .85)); put('dulcimer', pin(RUN.slice(0, 6), BLD + 18, .9, 1));
put('dulcimer', pin(rep([['G4', 1], ['D4', .5], ['G4', .5], ['D4', 1]], 4), S3, .8, .85));
put('dulcimer', pin([...FALL], N(132), .95)); put('dulcimer', pin(RUNS, N(136), .95, 1));
put('dulcimer', [...chord(CO, ['G2', 'D3', 'G3', 'D4', 'G4'], .95, 8), ...chord(LAST, ['G2', 'D3', 'G3', 'B3', 'D4', 'G4'], .95, 8.4)]);

// ---- DRUMS ------------------------------------------------------------------------------------------
const D = {};
const hit = (l, b, v) => (D[l] ||= []).push([r4(b), v2(v)]);
const half = (bar, n, v) => { for (let i = 0; i < n; i += 2){ const b = N(bar + i);                     // half time over two bars
  hit('kick', b, v); hit('kick', b + 1.5, v * .7); hit('snare', b + 3, v); hit('kick', b + 4.5, v * .75); for (let j = 0; j < 6; j++) hit('hatOpen', b + j, v * (j % 3 ? .3 : .42)); } };
const drive = (bar, n, v, dbl = false) => { for (let i = 0; i < n; i++){ const b = N(bar + i);
  hit('kick', b, v); hit('kick', b + 1, v * .7); hit('kick', b + 1.5, v * .8); hit('snare', b + 2, v);
  if (dbl){ hit('kick', b + .5, v * .66); hit('kick', b + 2.5, v * .7); }
  for (let j = 0; j < 6; j++) hit(dbl && j % 2 === 0 ? 'ride' : 'hat', b + j * .5, v * (j % 2 ? .3 : .46)); } };
const fill = (bar, v = .85) => ['tomHigh', 'tomHigh', 'tomHiMid', 'tomMid', 'tomLow', 'floorHigh'].forEach((l, i) => hit(l, N(bar) + i * .5, v + .02 * i));
// the kit wakes: sleigh-bell hats from the fall, a tick, then the fill
for (let b = 28; b < 40; b++) for (let j = 0; j < 6; j++) hit('hat', N(b) + j * .5, (b < 32 ? .16 : b < 36 ? .24 : .32) * (j % 2 ? .7 : 1));
for (let b = 32; b < 39; b++){ hit('kick', N(b), .45 + .05 * (b - 32)); if (b >= 36) hit('kick', N(b) + 1.5, .5); }
for (let j = 0; j < 8; j++) hit('snare', N(38) + 1 + j * .25, .22 + .05 * j);
fill(39);
hit('crash', S2, 1); half(40, 8, 1); fill(47, .8); hit('crash', N(44), .8); hit('crash', N(48), .95); drive(48, 7, .95); fill(55);
hit('crash', N(56), 1); drive(56, 7, 1); fill(63); hit('crash', N(60), .85); hit('china', N(64), .9); drive(64, 4, 1); hit('crash', N(66), .8); hit('crash', N(68), 1); hit('kick', N(68), 1);
hit('ride', N(69), .3); hit('ride', N(70), .22);
// CLOCK: a snare roll out of nothing, one hit, silence
for (let b = 106; b < 110; b++) hit('kick', N(b), .4 + .08 * (b - 104));
for (let j = 0; j < 36; j++) hit('snare', N(107) + j * .25, .12 + .72 * (j / 36) ** 1.6);
hit('kick', N(110) + 0, .95); for (let j = 0; j < 6; j++) hit(['tomHigh', 'tomHiMid', 'tomMid', 'tomLow', 'floorHigh', 'floorHigh'][j], N(110) + j * .5, .8 + .03 * j);
hit('kick', N(111), 1); hit('snare', N(111), 1); (D.china ||= []).push([N(111), 1, .5]);                 // choked
hit('crash', S3, 1); half(112, 4, 1); hit('crash', N(114), .9);
for (const b of [116, 120, 124, 128, 132, 136, 138, 140, 142]) hit('crash', N(b), b % 8 ? .85 : 1);
drive(116, 7, 1); fill(123); drive(124, 7, 1); fill(131); drive(132, 4, 1); drive(136, 7, 1, true); fill(143, .9); for (const b of [126, 134]) hit('china', N(b), .8);
hit('kick', CO, 1); hit('crash', CO, 1); hit('snare', CO, 1); hit('china', CO, .8);
for (let j = 0; j < 16; j++) hit('ride', CO + 5 + j * .25, .12 + .02 * j);
for (let j = 0; j < 6; j++) hit('floorHigh', LAST - 1.5 + j * .25, .4 + .09 * j);
hit('kick', LAST, 1); hit('crash', LAST, 1); hit('splash', LAST, .7);
for (const l of Object.keys(D)){ const best = new Map(); for (const e of D[l]){ const o = best.get(e[0]); if (!o || o[1] < e[1]) best.set(e[0], e); } D[l] = [...best.values()].sort((a, b) => a[0] - b[0]); }

// (one strike per note per instant: where two lines meet on a pitch the louder one is played)
for (const k of Object.keys(P)){ const best = new Map(); for (const e of P[k]){ const id = e[0] + e[1], o = best.get(id); if (!o || o[2] < e[2]) best.set(id, e); }
  P[k] = [...best.values()].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1])); }

// ---- THE FILM -------------------------------------------------------------------------------------
const FILM = [
  // the key is wound; the camera finds the globe and goes in through the glass, over the rooftops
  [-7.28, 'c', 150, -20, 132, 88, -30, 58, 34], [0, 'g', 156, -14, 142, 86, -28, 54, 36], [9, 'g', 26, 8, 300, 0, 28, -8, 48], [24, 'g', 5, 4, 43, 0, -1, 27, 46],
  [27, 'g', 4.5, 4.6, 42.5, 0, -.5, 25, 46], [35.99, 'g', 1.5, 10, 37, 0, 1, 0, 50],
  // WAKING: each machine as it enters
  [36, 'c', 12, .5, -4, 20.3, 3.6, -17, 54], [48, 'g', 13, 1.8, -4.8, 20.3, 3.6, -17, 56],
  [48.01, 'c', 7.5, -.8, 37.5, 13.4, -2.3, 26, 44], [60, 'g', 9.3, -.6, 35.3, 13, -2, 26, 44],
  [60.01, 'c', 21, 3, 23, 15, -3.6, 16, 46], [66, 'g', 19, 2, 24, 15, -3.6, 16, 44],
  [66.01, 'c', -11.5, .5, -1.5, -20, 2.2, -17, 52], [72, 'g', -12.5, 1.5, -2.5, -20, 2.2, -17, 52],
  [72.01, 'c', 25, 4.5, 25, 34, -1.5, 15, 46], [84, 'g', 27.5, 3.5, 22, 34, -1.8, 15, 42],
  [84.01, 'c', 33, 1, 6, 35, 3, -9, 46], [96, 'g', 30, 3.1, 3.75, 35.4, 3.75, -9, 46],
  [96.01, 'c', -30, 8, -1, -35.3, 2.6, -9, 44], [108, 'g', -26.8, 7, -1, -35, 2.4, -9, 40],
  [108.01, 'c', 20, 2.5, 19, 20, 1, 3, 56], [120, 'g', 22.5, 3.5, 13, 22.5, -.3, 3, 50],
  // STORM
  [120.01, 'c', -26, 14, 40, 0, 11, -20, 58], [132, 'g', 18, 19, 38, 0, 12, -20, 58],
  [132.01, 'c', -15, 0, 14, -21, -2, 3, 52], [144, 'g', -24, 1, 14, -21, -2, 3, 50],
  [144.01, 'c', -8, 4, 1, 0, 6, -14, 52], [156, 'g', -3, 7, 0, 0, 6.5, -14, 48],
  [156.01, 'c', 40, 4, 6, 33, 3, -9, 50], [168, 'g', 33, 4, 6.7, 34.4, 3, -9, 47],
  [168.01, 'c', 28, 7.5, 14, 19.5, 1.5, 3, 56], [180, 'g', 14, 7, 14.5, 19.5, 1.5, 3, 56],
  [180.01, 'c', -9, 6, 9, 0, 10.5, -14, 54], [192, 'g', 5, 8, 10, 0, 11, -14, 54],
  [192.01, 'c', -32, 5.5, 7, -35, 1.6, -9, 46], [204, 'g', -25, 8.5, 1, -35, 1.2, -9, 46],
  // it blows out: from the table, the globe is only a storm in a glass
  [204.01, 'c', -80, 4, 236, 0, 44, -8, 52], [216, 'g', -36, 12, 262, 0, 42, -8, 50],
  // SILENT NIGHT
  [216.01, 'c', 9, -2, 18, -1, -1, 4, 44], [240, 'g', 7, -1, 15, 0, .2, 4, 44],
  [240.01, 'c', -21, 2, 28, -14, -2, 16, 46], [252, 'g', -16, 1, 28, -13, -2, 16, 44],
  [252.01, 'c', -22.5, 1, 22.5, -30, -3, 15, 46], [264, 'g', -24.5, .5, 24, -30, -3, 15, 44],
  [264.01, 'c', 16, 10, 46, 0, 16, -30, 60], [288, 'g', -6, 24, 58, 0, 17, -40, 60],
  [288.01, 'c', 10, 1, 1, 0, 6.5, -14, 60], [300, 'g', 8, 3, 0, 0, 7, -14, 60],
  [300.01, 'c', 0, 13, 8, 0, 26, -30, 54], [312, 'g', 0, 20, 14, 0, 44, -60, 54],
  // THE CLOCK runs out
  [312.01, 'c', -40, 15, -18, -53, 17, -37, 44], [318, 'g', -42, 16, -21, -53, 17, -37, 40],
  [318.01, 'c', -27, 2.5, 5, -35, 6.2, -9, 50], [324, 'g', -31, 2.5, 4, -35, 6.2, -9, 50],
  [324.01, 'c', -46, 16, -26, -53, 17, -37, 40], [330, 'g', -48, 16.6, -30, -53, 17, -37, 38],
  [330.01, 'c', 2.5, 2, 2.5, 0, 8, -14, 52], [333, 'g', 3.5, 4.5, 1, 0, 8.5, -14, 48],
  [333.01, 'c', 2.5, 8, 2, 1.5, 9, -14, 28], [336, 'g', 2.5, 8.5, 1.5, 1.5, 10, -14, 26],
  // GLORIA: midnight
  [336.01, 'c', 0, .5, 17, 0, 26, -40, 68], [340, 'g', 0, 9, 19.5, 0, 25, -40, 67], [348, 'g', 0, 26, 62, 0, 20, -40, 64],
  [348.01, 'c', -30, 1, 13, -23, -2, 3, 50], [354, 'g', -26, 1, 14, -23, -2, 3, 48],
  [354.01, 'c', 20, 0, 16, 20, 1, 3, 58], [360, 'g', 21, 1, 14, 20, 1, 3, 58],
  [360.01, 'c', 38, .5, 4, 35, 4, -9, 50], [366, 'g', 33, 1.5, 3, 35, 4.5, -9, 50],
  [366.01, 'c', 12, 3, -3, 20, 5, -17, 52], [372, 'g', 15, 3, -3, 20, 5, -17, 52],
  [372.01, 'c', 34, 16, 36, 0, 14, -14, 64], [378, 'g', 12, 18, 46, 0, 15, -15, 64],
  [378.01, 'c', 9, -2, 18, -1, -1, 4, 44], [384, 'g', 5, -1, 18, 0, 0, 4, 44],
  [384.01, 'c', -11.5, .5, -1.5, -20, 2.2, -17, 52], [390, 'g', -12.5, 1.5, -2.5, -20, 2.2, -17, 52],
  [390.01, 'c', 19, -1, 34, 13, -2, 26, 48], [396, 'g', 15, -1, 35, 13, -2, 26, 46],
  [396.01, 'c', 9, 15, 2, 0, 21, -28, 40], [402, 'g', 5, 17, 2, 0, 21, -28, 38],
  [402.01, 'c', -21, 2, 28, -14, -2, 16, 46], [408, 'g', -16, 1, 28, -13, -2, 16, 44],
  [408.01, 'c', 20, 14, 14, 20, -1, 2, 54], [414, 'g', 20, 9, 16, 20, 0, 2, 54],
  [414.01, 'c', -30, 8, -1, -36, 4, -9, 46], [420, 'g', -28, 9.5, 1, -35.5, 3.5, -9, 46],
  [420.01, 'c', -30, 8, 44, 0, 12, -24, 60], [432, 'g', 0, 24, 60, 0, 26.6, -34, 62],
  // THE STAR: up the garland, and the last chord
  [432.01, 'c', 12, 14, -6, 4, 24, -62, 56], [447, 'g', -4, 58, -16, 0, 69, -62, 58], [456, 'g', -14, 26, 56, 0, 32, -48, 62],
  // the spring runs down
  [456.01, 'c', 5, 0, 38, 0, -1.5, 27, 46], [462, 'g', 4, 1, 41, 0, -1, 27, 46], [474, 'g', 11, 12, 345, 0, 28, -8, 40], [481, 'g', 16, 8, 380, 0, 32, -8, 38],
];

export default {
  label: 'Carol of the Bells: The Snow Globe', sub: 'Leontovych, with Silent Night asleep inside it · wind the key',
  bpm: 168, barBeats: 3,
  scale: ['G', 'A', 'A#', 'B', 'C', 'D', 'E', 'F#'],
  room: 'snowglobe',
  // the stage, by hand: tall things at the back, a clear aisle to the belt, the music box front and centre
  stage: {
    belt: [0, -14, 0], bells: [20, -17, -.35], horns: [35, -9, -.8, 4], bowwheel: [-20, -17, .35], staircase: [-35, -9, .8, 4],
    drums: [20, 3, 0, 1.5], riff: [-21, 3, .4, 1.5], theremin: [0, 4, 0, 1], dulcimer: [-14, 16, .35], tonguedrum: [15, 16, -.35],
    bass: [34, 15, -.8], kalimba: [-30, 15, .7], handbells: [13.5, 26, -.35], musicbox: [0, 27, 0],
  },
  // the balance (audio only): measured machine by machine, section by section. The tutti has to have somewhere
  // to go, so everything but the tune of the moment steps back as the room fills
  mix: {
    musicbox: [[0, .95], [S1, .6], [N(68), .85], [SN, .5], [S3, .45], [WD, 1]],
    handbells: [[N(16), .5], [S2, .42], [SN, 1], [S3, .36], [N(128), .45], [CO, .5]],
    bells: [[S1, .8], [S2, .45], [SN, 1], [BLD, .85], [S3, .48], [CO, .75]],
    tonguedrum: [[S1, .8], [N(24), .42], [S2, .5], [SN, .9], [BLD, .55], [S3, .35]],
    kalimba: [[S1, .7], [SN, .5]],
    staircase: [[S1, .6], [N(44), .5], [N(64), .6], [BLD, .8], [S3, .5]],
    theremin: [[SN, .9], [N(88), .85], [N(96), 1]],
    horns: [[S1, .6], [S2, .38], [BLD, .7], [S3, .45], [N(136), .55], [CO, .62]],
    organ: [[S1, .8], [N(36), .4], [S2, .25], [SN, .9], [N(88), .45], [BLD, .45], [S3, .3], [CO, .48]],
    bowwheel: [[S1, 1], [S2, .55], [SN, .95], [S3, .58], [CO, .65]],
    bass: [[S1, .85], [S2, .6], [SN, 1], [S3, .75]],
    dulcimer: .9, riff: .9,
  },
  // the last hand on the sound. near: how much a camera's distance may turn a voice down (every cut would ride
  // the faders); the rest is the film's own mastering (src/film/master.js): a gain curve in dB, how wide the
  // sides are, the key's ratchet before the first note, the picture's fade
  master: {
    near: .25, trim: .85, wind: [.1, .3833, 6], fade: 1.2,
    gain: [[0, 0], [24, 0], [72, -1.5], [108, -2], [120, -1.5], [204, -1.5], [216, -2], [264, -2], [264.1, -3], [312, -3], [329, -2], [333, -1],
           [333.55, -1], [333.8, -14], [334.45, -14], [334.5, -2], [335.4, -3], [335.9, -8], [335.98, -8], [336, 0], [END, 0]],
    width: [[0, 0], [119.9, 0], [120, 4], [132, 4], [132.2, 0], [335.9, 0], [336, 3], [455, 3], [457, 0]],
  },
  filmCarry: true,                                       // (a move is already under way at its cut)
  // the cameras (src/film): [beat, cut | glide, eye, aim, lens]. A glide leaves on the entry before it
  film: FILM,
  // the globe's own weather (rooms/snowglobe-score.js)
  globe: {
    snow: [[0, .12], [N(30), .22], [N(39), .4], [S2, .95], [N(48), .85], [N(64), 1], [N(68), .9], [N(72), .1], [N(104), .1], [N(110), .45], [N(111), .06], [S3 - .1, .06], [S3, .8], [N(136), 1], [CO, .9], [LAST, .35], [END, .12]],
    aurora: [[SN - 6, 0], [SN + 24, .55], [N(100), .7], [N(110), .15], [S3, .5], [N(132), 1], [LAST, 1], [END, .15]],
    star: LAST, midnight: S3, rest: 476.6,                                              // (the key stops turning on the last note)
    // the tree's lights step back while a small thing in front of them has to be followed
    glow: [[0, 1], [143.9, 1], [144, .5], [155.9, .5], [156.1, 1], [214, 1], [217, .6], [239.9, .6], [240, 1], [287.9, 1], [288, .4], [299.9, .4], [300.1, 1], [332.9, 1], [333.1, .28], [335.9, .28], [336, 1]],
    shake: [[S2, 1], [N(56), .7], [N(64), .6], [N(68), .8], [S3, 1], [N(124), .5], [N(136), .7], [CO, .9], [LAST, .7]],
  },
  melody: soft(lead, .74), alto: { delay: alto.delay, notes: soft(alto.notes, .7) },
  parts: P,
  drums: Object.fromEntries(Object.entries(D).map(([l, h]) => [l, h.map(([b, v, ...c]) => [b, v2(v * (b >= S3 ? .92 : b >= S2 && b < SN ? .7 : .8)), ...c])])),   // (the kit: a band in a room, not on top of it)
};
export const _globe = { S1, S2, SN, BLD, S3, CO, LAST, WD, END, HARM };
