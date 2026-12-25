/* ARABESQUE: ONE MARBLE, track 2. Claude Debussy, Première Arabesque (composed about 1890, published by
   Durand in 1891; public domain), arranged for the machines from the notes of the score, and abridged.

   THE STORY. A glasshouse hung in the clouds. One wave of triplets runs up through it and down again and
   everything green wakes. The famous tune falls down the belt in THREES while a hand under it walks in TWOS:
   that is the whole piece, two clocks that only agree on the beat. It hurries, it blooms, it folds; a slow
   middle in which the theremin sings; the door blown open in C major; and then the first wave comes back,
   the voices come down past one another like a stair, and the biggest wave of all goes from the cellar to the
   roof. The tune again, very high, then low. The marble climbs the last three octaves by itself, and leaves on E.

   THREE AGAINST TWO. Nothing here is quantised to the other: a triplet is a third of a beat, a duplet is a half,
   and every line keeps its own. Threes: the belt, the harp column, the kalimba. Twos: the marble grand, then
   the marimba (bars 6–12, 48–51). When you see one of each side by side, that is the piece.

   TIME. Every line below is written in SCORE beats (4/4, one short bar). Debussy asks for rit., stringendo,
   a tempo, "tempo rubato, un peu moins vite": RUBATO bends all the lines together through one map (`W`), so the
   3:2 survives every bend of it, and each bend is a whole number of beats: barlines fall on whole beats
   wherever the tempo is steady. `_form.bars` has every barline where it sounds.

   FORM (our bar, from 0 · Debussy's bar, from 1):
     WAVE       0–1    D1–2       one wave of first-inversion chords, A G#m F#m E
     RISE       2–4    D3–5       C# F# C# …, twice, the second time to A; rit.
     THEME      5–8    D6–9       the tune, twice: over the grand, then over the marimba with the kalimba above
     BUILD      9–15   D10–16     poco a poco cresc., stringendo
     BLOOM      16–17  D17–18     the wave again, the tune on top of it now
     FOLD       18–21  D19 21 24 25   down by step to E7
     SONG       22–27  D39–42 45 46   A major, un peu moins vite: theremin, bow wheel, glass
     RISOLUTO   28–31  D63–66     C major, forte, the horns; the run up
     ECHO       32–35  D67–70     the same, far away, turning back to E
     RETURN     36–43  D87–94     the wave; then two voices falling in sixths (bar 43 has two beats)
     GREAT WAVE 44–47  D95–98     F# to the top and down; G#m, B7
     CODA       48–51  D99–102    the tune at the top of the house, then at home. THE MARBLE'S TUNE is in 50–51,
                                  on hand bells and glass: B E D# B | C# G#, in twos, above Debussy's threes
     CLIMB      52–54  D103–105   E E E: three octaves
     LAST       55–56  D106–107   three chords, one E */

// ---- helpers ---------------------------------------------------------------------------------
const r4 = x => +x.toFixed(4);
const v2 = x => +Math.max(.05, Math.min(1, x)).toFixed(2);
const T = 1 / 3, H = .5;
const N = bar => 4 * bar - (bar > 43 ? 2 : 0);                          // our bar → its first score beat (bar 43 is a 2/4)
const sum = l => l.reduce((s, [, d]) => s + d, 0);
const near = (x, y) => Math.abs(x - y) < .01;
/** where a score beat falls in its beat: the metre's own weight */
const lilt = b => near(b % 4, 0) || near(b % 4, 4) ? 1 : near(b % 1, 0) || near(b % 1, 1) ? .93 : .84;

// ---- RUBATO: [from, to (score beats), beats gained, shape] -------------------------------------
const BPM = 116;
const ease = u => u * u;                                                // (leaves in tempo, bends more and more)
const flat = u => u;
const breath = u => u + .1 * Math.sin(2 * Math.PI * u);                 // (slow at both ends, moving in the middle)
const RUBATO = [
  [N(4), N(5), 1, ease],                                                // rit.
  [N(12), N(15) + 2, -1.5, ease], [N(15) + 2, N(16), .5, ease],         // stringendo … rit.
  [N(21), N(22), 1, ease],                                              // rit.
  [N(22), N(24), 1, breath], [N(24), N(26), 1, breath], [N(26), N(28), 1, breath],        // un peu moins vite, tempo rubato
  [N(35), N(36), 1, ease],                                              // più dim.
  [N(42) + 2, N(44), 1, ease],                                          // broadening into the great wave
  [N(46), N(48), 1, ease],
  [N(48), N(52), 2, flat],                                              // the coda: quieter, slower
  [N(52), N(55), 3, ease], [N(55), N(56), 2, flat],
];
/** score beat → song beat */
const W = b => RUBATO.reduce((x, [a, z, g, f]) => x + g * f(Math.max(0, Math.min(1, (b - a) / (z - a)))), b);
const END = N(57);

// ---- writing it down --------------------------------------------------------------------------
/** a line of equal notes: seq('E5 F#5 . C#5', T): a dot is a rest */
const seq = (s, d) => s.trim().split(/[\s|]+/).map(n => [n === '.' ? null : n, d]);
/** a hairpin over a line, with the metre's weight in it (for the belt: [note, dur, vel]) */
const dyn = (at, line, v0, v1 = v0) => { const L = sum(line); let b = 0; return line.map(([n, d]) => { const v = (v0 + (v1 - v0) * b / L) * lilt(at + b); b += d; return [n, d, v2(v)]; }); };
const P = { harpcolumn: [], kalimba: [], dulcimer: [], marimba: [], staircase: [], glassharp: [], handbells: [], chimes: [], theremin: [], bowwheel: [], organ: [], horns: [], bass: [] };
const put = (k, ...ev) => P[k].push(...ev);
/** a line onto a machine. ring: how long each note is held, × its length */
const play = (k, at, line, v0, v1 = v0, ring = .95) => { const L = sum(line); let b = 0; for (const [n, d] of line){
  if (n) put(k, [at + b, n, (v0 + (v1 - v0) * b / L) * lilt(at + b), d * ring]); b += d; } };
const chord = (k, at, notes, v, d) => notes.split(' ').forEach((n, i) => put(k, [at, n, v * (1 - .04 * i), d]));
/** a harpist's rolled chord, low to high, the last note ON the beat */
const roll = (k, at, notes, v, step = .14) => { const l = notes.split(' '); l.forEach((n, i) => put(k, [at - (l.length - 1 - i) * step, n, v * (.75 + .25 * (i + 1) / l.length)])); };
/** chords one after another: [[notes, beats], …] */
const chords = (k, at, list, v0, v1 = v0, ring = .96) => { const L = sum(list); let b = 0; for (const [c, d] of list){ if (c) chord(k, at + b, c, v0 + (v1 - v0) * b / L, d * ring); b += d; } };

// ---- DEBUSSY'S LINES ---------------------------------------------------------------------------
const WAVE = [...seq('C#4 E4 A4 C#5 E5 F#5 G#5 D#5 B4 G#4 D#4 B3', T), ...seq('A3 C#4 F#4 A4 C#5 D#5 E5 B4 G#4 E4 B3 G#3', T)];
const FALLING = [['A5', 2], ['G#5', 2], ['F#5', 2], ['E5', 2]];                       // the tune on top of the wave, from D17 on
const TUNE = seq('E5 F#5 C#5 E5 B4 C#5 G#4 B4 F#4', T), TAIL = [...seq('G#4 E4 G#4', T), ['D#4', 2], ['C#4', 1]];
const TUNE8 = seq('E6 F#6 C#6 E6 B5 C#6 G#5 B5 F#5', T), TAIL8 = [...seq('G#5 E5 G#5', T), ['D#5', 2], ['C#5', 1]];
// the walking hand, in twos: E, then its sixth
const WALK_E = seq('E2 B2 E3 G#3 B3 G#3 E3 B2', H), WALK_C = seq('E2 C#3 E3 G#3 C#4 G#3 E3 B2', H);
const WALK_E2 = seq('E2 B2 E3 G#3 B3 G#3 E3 B3', H), WALK_C2 = seq('E2 C#3 E3 G#3 C#4 G#3 E3 C#3', H);   // (the coda's)
const BUILD = [seq('F#2 C#3 E3 F#3 A3 F#3 E3 C#3', H), seq('G#2 C#3 E3 G#3 B3 G#3 E3 C#3', H), seq('A2 E3 F#3 A3 C#4 A3 F#3 E3', H),
               seq('A#2 E3 G#3 C#4 C#3 F#3 A#3 E4', H), seq('E3 A#3 C#4 G#4 F#3 C#4 E4 A#4', H), seq('A#3 E4 G#4 C#5 C#4 F#4 A#4 E5', H), seq('A#3 E4 G#4 C#5 C#4 F#4 A#4 E5', H)];

// ---- THE BELT ------------------------------------------------------------------------------------
const lead = [
  ...dyn(0, seq('C#4 C#5 G#5 G#4 A3 A4 E5', 1), .4, .5), ['E4', 2, .38],              // WAVE: its four beats, up and over
  ...dyn(N(2) + 1, [['C#5', 1], ['F#5', 1], ['C#5', 2], ['C#5', 1], ['F#5', 1], ['A5', 2], ['A5', 2 + T], ['G#5', T]], .5, .7), ['F#5', 1 + T, .5],
  ...dyn(N(5) + 1, [...TUNE, ...TAIL, ['B3', 1]], .62, .5), ...dyn(N(7) + 1, [...TUNE, ...TAIL], .6, .48),
  // BUILD: it climbs by thirds, then hurries
  ...dyn(N(9), [...seq('B3 A3 B3', T), ['C#4', 1.5], ['E4', H], ['D#4', H], ['E4', H], ['C#4', 1], ['G#4', 2], ['E4', 1],
                ...seq('D#4 C#4 D#4', T), ['E4', 1.5], ['G#4', H], ['F#4', H], ['G#4', H]], .5, .66),
  ...dyn(N(12), [['E4', 1], ['C#5', 2], ...seq('A#4 C#5 A#4', T), ['G#4', 1], ['E5', 2], ...seq('C#5 E5 C#5', T),
                 ['G#5', 1.5], ['F#5', H], ['G#5', 1.5], ['F#5', H], ['G#5', 1.5], ['F#5', H], ['G#5', H], ['F#5', 1], ['G#5', H]], .66, .86),
  ...dyn(N(16), FALLING, .84, .66),
  // FOLD
  ...dyn(N(18), [['D#5', 2], ['E5', 1], ['G#5', H], ['B5', H], ['B4', 2.5], ['A4', H], ['C#5', H], ['E5', H],
                 ['E4', 2 + T], ...seq('F#4 A4 C#5 E5 D5', T), ['G#4', 1], ['F#4', 2], ['D4', 1]], .6, .4),
  // SONG
  ...dyn(N(22), [...seq('E5 D5 E5', T), ['C#5', 1.5], ...seq('B4 B4 C#5', H), ['A4', 1], ['F#4', 2], ['G#4', 1]], .44, .4),
  ...dyn(N(24), [...seq('F#4 E4', H), ['F#5', 2], ['E5', 1], ...seq('F#4 E4', H), ['G#5', 1.5], ...seq('B5 A5 F#5', H)], .42, .56),
  ...dyn(N(26), [...seq('F#4 E4 B3', T), ['C#4', 2], ['E4', 1], ['E4', 4]], .44, .36),
  // RISOLUTO, and its echo an octave up
  ...dyn(N(28), [...seq('G4 F4 G4', T), ['E4', 2], ['D4', 1], ['C4', 1], ['G3', 2], ['C4', 1], ['D4', 1], ['F4', 1], ['G4', 1], ['A4', H], ['C5', H], ['D5', 2], ['G4', 2]], .84, 1),
  ...dyn(N(32), [...seq('G5 F5 G5', T), ['E5', 2], ['D5', 1], ['E5', 2], ['F5', 2], ...seq('G5 F5 G5', T), ['E5', 2], ['G5', 1], ...seq('G#5 F#5 G#5', T), ['E5', 2], ['G#5', 1]], .52, .42),
  // RETURN
  ...dyn(N(36), FALLING, .68, .72),
  ...dyn(N(38), [['A5', 1], ...seq('B5 C#6 A5 G#5 A5', H), ['G#5', 1.5], ['F#5', 2], ['E5', 1.5], ...seq('D5 E5 F#5 D5 C#5 D5', H), ['C#5', 1.5], ['B4', 2],
                 ['A4', 1.5], ...seq('G#4 A4 G#4 C#5 A4', H), ['F#4', 1.5], ...seq('E4 F#4 E4', H)], .76, .8),
  // GREAT WAVE: it holds its breath for a bar, then goes over the top with everybody
  ['A4', 4, .86], ...dyn(N(45), seq('A5 B5 C#6 E6 C#6 B5 A5 E5 C#5 B4 A4 E4', T), .98, .66), ['G#4', 4, .6], ['F#4', 4, .5],
  // CODA
  ['E4', 1, .44], ...dyn(N(48) + 1, [...TUNE8, ...TAIL8, ['B4', 1]], .5, .42), ...dyn(N(50) + 1, TUNE, .44, .4), ...seq('G#4 E4 G#4', T).map(([n, d]) => [n, d, .36]), ['D#4', 2, .36], ['C#4', 1 + T, .3],
  ...dyn(N(52), seq('B3 C#4 E4 F#4 B4 C#5 E5 F#5 B5 C#6 E6', 1), .34, .34), ['F#6', 1 - T, .32],
  ['E6', 1, .32], ['E6', 2, .28], ['E6', 1, .24], ['E4', 4, .42],
];
/* the second voice on the belt: Debussy's tenor and alto, in long slow arcs beside the quick ones */
const alto = { delay: N(2), notes: [
  ...dyn(0, [['F#3', 2], ['E3', 2], ['D#3', 2], ['C#3', 2], ['B2', 4]], .46, .54),
  ...dyn(0, [['E3', 2], ['B3', 2], ['E3', 2], ['C#4', 2], ['E3', 2], ['B3', 2], ['E3', 2], ['C#4', 2]], .4),
  ...dyn(0, [['F#3', 2], ['A3', 2], ['G#3', 2], ['B3', 2], ['A3', 2], ['C#4', 2], ['A#3', 2], ['F#3', 2], ['E3', 2], ['F#3', 2], ['A#3', 2], ['C#4', 2], ['A#3', 2], ['C#4', 2]], .42, .7),
  ...dyn(0, [['C#5', 2], ['B4', 2], ['A4', 2], ['G#4', 2]], .6, .5),
  ...dyn(0, [['A#4', 2], ['B4', 2], ['F#4', 2], ['E4', 2], ['D4', 2], ['D4', 2], ['D4', 2], ['B3', 2]], .46, .32),
  ...dyn(0, [['F#4', 3], ['D4', 1], ['F#4', 1], ['D#4', 3], ['D4', 1], ['B4', 3], ['C#4', 1], ['A4', 3], ['B3', 1], ['A3', 2], ['C#4', 1], ['A3', 1], ['G#3', 3]], .34),
  ...dyn(0, [['C4', 1], ['C4', 2], ['B3', 1], ['A3', 1], ['F3', 2], ['A3', 1], ['B3', 1], ['C4', 1], ['C4', 1], ['F4', 5]], .7, .8),
  ...dyn(0, [['C5', 4], ['C5', 4], ['C5', 4], ['C5', 2], ['C#5', 2]], .36, .3),
  ...dyn(0, [['C#5', 2], ['B4', 2], ['A4', 2], ['G#4', 3], ['E5', 2], ['D#5', 1], ['C#5', 2], ['B4', 3], ['A4', 2], ['G#4', 1], ['F#4', 2], ['E4', 2], ['D4', 2], ['C#4', 2], ['B3', 2]], .58, .66),
  ['F#3', 4, .7], ['C#4', 4, .66], ['D#4', 4, .5], ['D#4', 4, .42],
  ...dyn(0, [['E3', 2], ['B3', 2], ['E3', 2], ['C#4', 2], ['E3', 2], ['B3', 2], ['E3', 2], ['C#4', 2]], .32),
  ['E3', 4, .32], ...dyn(0, seq('E3 B3 E4 G#4 E4 B4 E5 G#5', 1), .32), ['E5', 1, .28], ['E5', 2, .24], ['E5', 1, .2], ['E3', 4, .34],
] };

// ---- HARP COLUMN: the threes ----------------------------------------------------------------------
// (six fingers, neighbouring strings share one: where the wave turns too fast over the top the kalimba has the note)
const HWAVE = WAVE.map(([n, d], i) => [i === 5 || i === 7 || i === 18 ? null : n, d]);
const HP = 'harpcolumn';
play(HP, 0, HWAVE.slice(0, 12), .5, .62); play(HP, 4, HWAVE.slice(12), .56, .44);
play(HP, N(2), seq('. A3 C#4 C#5 F#4 A4 . A3 C#4 C#5 F#4 A4 | . A3 C#4 C#5 F#4 A4 . A3 E4 . A4 C#5', T), .46, .56);
play(HP, N(4), seq('. . . C#4 D#4 . A4 C#5 D#5 C#5 B4 A4', T), .56, .6);
play(HP, N(16), HWAVE, .84, .68);
roll(HP, N(23) + 1, 'A3 D#4 A4', .4); roll(HP, N(25) + 1, 'E3 C#4 E4 A4', .46); roll(HP, N(27) + 1, 'E3 B3 E4 G#4', .4);
play(HP, N(36), HWAVE, .72, .74);
play(HP, N(38), seq('C#4 E4 A4 C#5 A4 E4 B3 D#4 G#4 B4 G#4 D#4 | A3 C#4 F#4 A4 F#4 C#4 G#3 B3 E4 G#4 E4 B3 | . A3 D4 F#4 D4 A3 . G#3 C#4 E4 C#4 G#3', T), .74, .72);
play(HP, N(44), seq('. . . . A3 . C#4 E4 A4 B4 . E5', T), .78, 1); play(HP, N(45) + 7 * T, seq('E5 C#5 . A4 E4', T), .8, .62);
play(HP, N(46), seq('. . . G#3 B3 D#4 G#4 B4 D#5 . . B4', T), .62, .6); play(HP, N(47), seq('. . . A3 B3 D#4 A4 B4 D#5 . . B4', T), .52, .48);
play(HP, N(52), seq('. B3 E3 . C#4 G#3 . E4 B3 . F#4 C#4', T), .4); play(HP, N(53), seq('. B4 E4 . C#5 G#4 . E5 B4 . F#5 C#5', T), .4, .38);

// ---- KALIMBA: the light on the top of the wave -----------------------------------------------------
const KL = 'kalimba', CREST = seq('. . . C#5 E5 F#5 G#5 D#5 B4 . . . | . . . A4 C#5 D#5 E5 B4 . . . .', T);
play(KL, 0, CREST, .34, .3);
play(KL, N(4), seq('. . . . . . A4 C#5 D#5 C#5 B4 A4', T), .5);
play(KL, N(7) + 1, [...TUNE8, ...TAIL8], .42, .34);
play(KL, N(16), CREST, .74, .6); play(KL, N(36), CREST, .64);
play(KL, N(44), seq('. . . . . . . . A4 B4 C#5 E5 A5 B5 C#6 E6 C#6 B5 A5 E5 C#5 B4 A4 .', T), .7, .8);
play(KL, N(46), seq('. . . . . . . B4 D#5 G#5 B5 B4', T), .56); play(KL, N(47), seq('. . . . . . A4 B4 D#5 A5 B5 B4', T), .46);
play(KL, N(53), seq('. B4 . . C#5 . . E5 B4 . F#5 C#5', T), .3); play(KL, N(54), seq('. B5 E5 . C#6 G#5 . E6 B5 . F#6 C#6', T), .4, .36);
for (const [b, v] of [[0, .36], [1, .3], [3, .26]]) chord(KL, N(55) + b, 'E6 B5', v, 1);

// ---- MARBLE GRAND: the twos ------------------------------------------------------------------------
const GR = 'dulcimer';
play(GR, N(5), [...WALK_E, ...WALK_C], .5, .46, 1.6);
for (const b of [7, 8]) play(GR, N(b), [['E2', 4]], .42);
play(GR, N(4), seq('. F#3 A3 C#4', T), .5, .52, 6);
BUILD.forEach((l, i) => play(GR, N(9 + i), l, .42 + .07 * i, .46 + .07 * i, 1.5));
chords(GR, N(23), [['F#3 C#4', 1], ['B2 A3', 3], ['E2 B2', 1], ['G#3 E4', 3], ['A2 E3', 1], ['E3 A3 C#4 E4', 3], ['G#2 E3', 1], ['F#2 E3', 2], ['B2', 1], ['E2 B2', 4]], .4, .38);
chords(GR, N(38), [['C#3 C#4', 2], ['B2 B3', 2], ['A2 A3', 2], ['G#2 G#3', 2], ['F#2 F#3', 2], ['E2 E3', 2], [null, 2], ['C#3 C#4', 2], ['B2 B3', 2], ['A2 A3', 2], ['G#2 G#3', 2]], .72, .8);
play(GR, N(44), seq('F#2 C#3 E3 F#3 . B3', T), .9, .9, 6); play(GR, N(46), [['B2', 4], ['B2', 4]], .6, .5);
play(GR, N(48), [...WALK_E2, ...WALK_C2, ...WALK_E2, ...WALK_C2], .42, .36, 1.6);
play(GR, N(52), seq('E2 B2 E3 G#3 E3 B3 E4 G#4', 1), .38, .36, 2.5); chord(GR, N(56), 'E2 E3', .46, 4);

// ---- MARIMBA: the twos again, then the six-note rocking of the folds --------------------------------
const MR = 'marimba';
play(MR, N(7), [...WALK_E.map(([n, d]) => [n === 'E2' ? null : n, d]), ...WALK_C.map(([n, d]) => [n === 'E2' ? null : n, d])], .46);
BUILD.slice(0, 5).forEach((l, i) => play(MR, N(9 + i), l.map(([n, d]) => [n, d]), .38 + .07 * i, .42 + .07 * i));
play(MR, N(18), seq('G3 C#4 D#4 A#4 D#4 C#4 G#3 C#4 E4 B4 E4 C#4 | D#3 A3 B3 F#4 B3 A3 C#3 F#3 A3 E4 A3 F#3', T), .54, .46);
play(MR, N(20), seq('B2 E3 G#3 D4 G#3 E3 B2 F#3 A3 D4 A3 F#3 | B2 E3 G#3 D4 G#3 E3 E2 B2 E3 F#3 G#3 B3', T), .44, .34);
play(MR, N(31), seq('. G2 D3 F3 G3 B3 D4 F4', H), .7, .95);
play(MR, N(41), seq('D3 F#3 B3 D4 B3 F#3 C#3 E3 A3 C#4 A3 E3 | B2 F3 G#3 B3 G#3 F3 A2 C#3 F#3 A3 F#3 C#3 | G#2 B2 E3 G#3 E3 B2', T), .7, .84);

// ---- XYLOPHONE STAIRCASE: the hurry, and the great wave ----------------------------------------------
const ST = 'staircase';
for (const b of [14, 15]) play(ST, N(b), seq('A#4 E5 G#5 C#6 C#5 F#5 A#5 E6', H), b === 14 ? .5 : .62, b === 14 ? .6 : .74);
play(ST, N(38), [['A5', 1], ...seq('B5 C#6 A5 G#5 A5', H), ['G#5', 1.5], ['F#5', 2], ['E5', 1.5], ...seq('D5 E5 F#5 D5 C#5 D5', H), ['C#5', 1.5]], .56);
play(ST, N(44), seq('. . . . . . . . A4 B4 C#5 E5 A5 B5 C#6 E6 C#6 B5 A5 E5 C#5 B4 A4 .', T), .8, .86);
play(ST, N(54), seq('. B5 E5 . C#6 G#5 . E6 B5 . F#6 C#6', T), .32, .3);

// ---- GLASS HARP ------------------------------------------------------------------------------------
const GL = 'glassharp';
chords(GL, 0, [['A4 C#5', 2], ['G#4 B4', 2], ['F#4 A4', 2], ['E4 G#4', 2], ['F#4 A4', 4], ['F#4 A4', 2], ['A4 C#5', 2], ['F#4 A4', 4]], .4, .46);
chords(GL, N(7), [['G#4 B4', 4], ['G#4 C#5', 4]], .36);
chords(GL, N(16), [['A4 C#5', 2], ['G#4 B4', 2], ['F#4 A4', 2], ['E4 G#4', 2]], .66, .52);
chords(GL, N(22), [['F#4', 3], [null, 1], ['C#5', 1], ['F#4 A4', 3], ['E4', 1], ['G#4 B4', 3], ['E4', 1], ['A4 C#5', 3], ['E4', 1], ['F#4 A4', 2], [null, 2], ['E4 G#4', 3]], .42, .38);
chords(GL, N(35), [['G#4', 2], ['G#4 C#5', 2]], .4);                      // (C has become B sharp)
chords(GL, N(36), [['A4 C#5', 2], ['G#4 B4', 2], ['F#4 A4', 2], ['E4 G#4', 2]], .56);
chords(GL, N(44), [['A4 C#5', 4], ['A4 E4', 4], ['G#4 B4', 4], ['F#4 B4', 4], ['E4 G#4', 4]], .7, .4);
play(GL, N(54), seq('E4 B4 E5 G#5', 1), .36);
chords(GL, N(55), [['G#5 B5', 1], ['G#5 B5', 2], ['G#5 B5', 1], ['E4', 4]], .36, .3);

// THE MARBLE'S TUNE (5 1' 7 5 | 6 3), hidden here: the coda's I and vi are its own two chords
const GUEST = [['B5', 1.5], ['E6', .5], ['D#6', 1], ['B5', 1], ['C#6', 3], ['G#5', 1]];
play('handbells', N(50), GUEST, .58, .5, 1.5);
play(GL, N(50), GUEST, .4, .36, .96);

// ---- HAND BELLS: the tune's long notes --------------------------------------------------------------
const HB = 'handbells';
play(HB, N(14), [['G#5', 2], ['G#5', 2], ['G#5', 2], [null, 2]], .5, .6);
play(HB, N(16), FALLING, .7, .56, 1.4);
play(HB, N(32), [['G5', 1], ['E5', 2], ['D5', 1], ['E5', 2], ['F5', 2], ['G5', 1], ['E5', 2], ['G5', 1]], .36, .32, 1.2);
play(HB, N(36), FALLING, .62, .66, 1.4);
play(HB, N(38), [['A5', 1.5], ['C#6', 2], ['G#5', 1.5], ['F#5', 2], ['E5', 1.5]], .62);
play(HB, N(45), [['A5', 1], ['E6', 1], ['A5', 2]], .85, .7, 2); play(HB, N(46) + 3, [['G#5', 1], [null, 3], ['A5', 1]], .4, .32, 2);
for (const [b, v] of [[0, .36], [1, .3], [3, .24]]) chord(HB, N(55) + b, 'G#6 E6', v, 2);

// ---- CHIMES: the timber frame on the great bars ------------------------------------------------------
const CH = 'chimes', ring = (b, n, v, d = 4) => chord(CH, b, n, v, d);
ring(0, 'C#4', .3); ring(N(2), 'A3', .28); ring(N(5), 'E4', .34); ring(N(7), 'B3', .3);
ring(N(16), 'A3 E4', .66); ring(N(17), 'C#4', .5); ring(N(22), 'B3', .28); ring(N(25), 'A3', .3); ring(N(27), 'B3', .3);
play(CH, N(28) + 1, [['E4', 2], ['D4', 1], ['C4', 1], ['G3', 2], ['C4', 1], ['D4', 1], ['F4', 1], ['G4', 1], ['C5', 1], ['D5', 2], ['G4', 2]], .74, .9, 1.6);
ring(N(36), 'A3 E4', .6); ring(N(38), 'C#4 E4', .64); ring(N(40), 'A3 D4', .6); ring(N(44), 'C#4 A3', .8, 8); ring(N(45), 'E4 C#5', .85, 6);
ring(N(46), 'B3 G#4', .5); ring(N(47), 'B3', .4); ring(N(48), 'E4 B3', .34, 6); ring(N(56), 'E4', .34);

// ---- THEREMIN: the song in the middle, and the under-voice of the falling sixths -----------------------
const TH = 'theremin';
play(TH, N(22), [...seq('E5 D5 E5', T), ['C#5', 1.5], ...seq('B4 B4 C#5', H), ['A4', 1], ['F#4', 2], ['G#4', 1]], .62, .56, 1);
play(TH, N(24), [...seq('F#4 E4', H), ['F#5', 2], ['E5', 1], ...seq('F#4 E4', H), ['G#5', 1.5], ...seq('B5 A5 F#5', H)], .6, .74, 1);
play(TH, N(26), [...seq('F#4 E4 B3', T), ['C#4', 2], ['E4', 1], ['E4', 3]], .6, .46, 1);
play(TH, N(38) + 1, [['E5', 2], ['D#5', 1], ['C#5', 2], ['B4', 3], ['A4', 2], ['G#4', 1], ['F#4', 2], ['E4', 2], ['D4', 2], ['C#4', 2], ['B3', 2]], .66, .72, 1);
play(TH, N(44), [['A4', 8], ['G#4', 4], ['F#4', 4], ['E4', 4]], .9, .4, 1);

// ---- BOW WHEEL ---------------------------------------------------------------------------------------
const BW = 'bowwheel';
play(BW, N(2), [['F#3', 2], ['E3', 2], ['D#3', 2], ['C#3', 2], ['B2', 4]], .46, .54);
chords(BW, N(9), [['F#3 A3', 4], ['G#3 B3', 4], ['A3 C#4', 4], ['G#3 C#4', 2], ['F#3 C#3', 2], ['E3 C#4', 2], ['F#3 C#4', 2], ['G#3 C#4', 2], ['F#3 C#4', 2], ['G#3 C#4', 2], ['F#3 C#4', 2]], .42, .78);
chords(BW, N(16), [['C#3 A3', 2], ['B2 G#3', 2], ['A3 C#4', 2], ['G#3 B3', 2], ['D#3 C#4', 2], ['G#3 C#4', 2], ['D#3 B3', 2], ['C#3 A3', 2], ['B2 G#3', 2], ['B2 D4', 2], ['B2 D4', 2], ['E3 B3', 2]], .64, .34);
play(BW, N(22), [['B3', H], ['C#4', H], ['D4', 2], ['E3', 1]], .5);
chords(BW, N(23), [['F#3 C#4', 1], ['B2 A3', 3], ['E3 B2', 1], ['G#3 D4', 3], ['A3 E3', 1], ['A3 C#4', 3], ['E3 G#3', 1], ['F#3 E3', 2], ['B3 B2', 1], ['E3 B3', 4]], .5, .42);
chords(BW, N(28), [['C4', 3], ['B3', 1], ['A3', 1], ['B3', 2], ['A3', 1], ['B3', 1], ['C4', 2], ['F4', 1], ['B3 F4', 4]], .7, .86);
chords(BW, N(32), [['C4', 4], ['C4', 4], ['C4', 4], ['G#3', 2], ['C#4', 2]], .36, .3);
chords(BW, N(36), [['C#3 A3', 2], ['B2 G#3', 2], ['A3 C#4', 2], ['G#3 B3', 2], ['C#3 C#4', 2], ['B2 B3', 2], ['A3 C#4', 2], ['G#3 B3', 2], ['F#3 A3', 2], ['E3 G#3', 2], ['F#3 D4', 2], ['C#3 A3', 2], ['B2 G#3', 2], ['F#3 A3', 2], ['E3 G#3', 2]], .62, .82);
chords(BW, N(44), [['F#3 C#4', 4], ['F#3 A3 C#4', 4], ['B2 G#3 D#3', 4], ['B2 A3 D#3', 4], ['E3 B3', 4], ['E3 C#4', 4], ['E3 B3', 4], ['E3 C#4', 4]], .84, .3);
chord(BW, N(56), 'E3', .4, 3.6);

// ---- LIGHT ORGAN: pad for the hurry, choir for the blooms, pipes for the open door ----------------------
const OG = 'organ', as = (list, suf) => list.map(([c, d]) => [c && c.split(' ').map(n => n + suf).join(' '), d]);
chords(OG, N(9), as([['F#3 A3 C#4 E4', 4], ['G#3 B3 C#4 E4', 4], ['A3 C#4 E4 F#4', 4], ['A#3 C#4 E4 G#4', 2], ['F#3 A#3 C#4 E4', 2], ['A#3 C#4 E4 G#4', 2], ['F#3 C#4 E4 A#4', 2],
  ['A#3 E4 G#4 C#5', 2], ['C#4 F#4 A#4 E5', 2], ['A#3 E4 G#4 C#5', 2], ['C#4 F#4 A#4 E5', 2]], '|pad'), .3, .7);
const TRIADS = as([['C#4 E4 A4', 2], ['B3 D#4 G#4', 2], ['A3 C#4 F#4', 2], ['G#3 B3 E4', 2]], '|choir');
chords(OG, N(16), TRIADS, .62, .46); chords(OG, N(26), as([[null, 5], ['G#3 B3 E4', 3]], '|choir'), .34);
chords(OG, N(28), [['E2 C3 G3 C4', 1], ['F2 C3 A3 C4 E4', 2], ['G2 F3 B3 D4', 1], ['A2 E3 A3 C4', 1], ['B2 D3 F3 G3', 2], ['A2 E3 A3 C4', 1], ['G2 F3 B3 D4', 1], ['F2 A3 C4 F4', 1], ['E2 G3 C4 G4', 1], ['D2 D3 F3 A4', 1], ['G2 D3 F3 B3 D4 F4', 4]], .66, .84);
chords(OG, N(32), as([['E4 G4', 2], ['F4 A4', 2], ['G4 A#4', 2], ['F4 A4', 2], ['E4 G4', 4], ['E4 G#4', 4]], '|choir'), .42, .3);
chords(OG, N(36), TRIADS, .56, .6);
chords(OG, N(38), as([['C#4 E4 A4', 2], ['B3 D#4 G#4', 2], ['A3 C#4 F#4', 2], ['G#3 B3 E4', 2], ['F#3 A3 D4', 2], ['E3 G#3 C#4', 2], ['F#3 B3 D4', 2], ['E3 A3 C#4', 2], ['F3 G#3 B3', 2], ['F#3 A3 C#4', 2], ['E3 G#3 B3', 2]], '|choir'), .56, .74);
chords(OG, N(44), [['F#2 C#3 F#3 A3', 8], ['B2 G#3', 4], ['B2 A3', 4]], .74, .4);
chords(OG, N(44), as([['A3 C#4 E4 A4', 8], ['B3 D#4 G#4', 4], ['B3 D#4 F#4', 4], ['B3 E4 G#4', 4]], '|choir'), .84, .34);

// ---- BELLOWS HORNS ------------------------------------------------------------------------------------
const HN = 'horns';
chords(HN, N(14), [['C#4 E4', 2], ['F#3 E4', 2], ['C#4 E4', 2], ['F#3 E4', 2]], .4, .6);
chords(HN, N(28), [['G4', T], ['F4', T], ['G4', T], ['E4 C4 A3', 2], ['D4 B3 F3', 1], ['C4 A3 E3', 1], ['G3 F3', 2], ['C4 A3 E3', 1], ['D4 B3 F3', 1], ['F4 C4 A3', 1], ['G4 C4 G3', 1], ['F4 C4', 1], ['F4 D4 B3 G3', 2]], .84, 1);
chords(HN, N(44), [['F#3 C#4 E4', 4], ['F#3 C#4 E4', 4]], .74, .6);

// ---- STRING BASS ----------------------------------------------------------------------------------------
const BS = 'bass';
play(BS, N(2), [['F#2', 2], ['E2', 2], [null, 2], ['C#2', 2], ['B1', 4], ['E2', 4], ['E2', 4], ['E2', 4], ['E2', 4], ['F#2', 4], ['G#2', 4], ['A2', 4]], .46, .56);
play(BS, N(12), [[null, 2], ['C#2', 2], ['E2', 2], ['F#2', 2]], .64, .7);
play(BS, N(16), [['C#2', 2], ['B1', 2], ['A2', 2], ['G#2', 2], [null, 2], ['G#2', 2], [null, 2], ['C#2', 2], ['B1', 4], ['B1', 2], ['E2', 2]], .7, .42);
play(BS, N(22), [['B1', 3], ['E2', 1], ['F#2', 1], ['B1', 3], ['E2', 4], ['A2', 4], ['G#2', 1], ['F#2', 2], ['B1', 1], ['E2', 4]], .42);
play(BS, N(28), [['E2', 1], ['F2', 2], ['G2', 1], ['A2', 1], ['B2', 2], ['A2', 1], ['G2', 1], ['F2', 1], ['E2', 1], ['D2', 1], ['G2', 4]], .8, .95);
play(BS, N(36), [['C#2', 2], ['B1', 2], ['A2', 2], ['G#2', 2], ['C#2', 2], ['B1', 2], ['A2', 2], ['G#2', 2], ['F#2', 2], ['E2', 2], ['D2', 2], ['C#2', 2], ['B1', 2], ['A2', 2], ['G#2', 2], ['F#2', 8], ['B1', 4], ['B1', 4]], .64, .84);
play(BS, N(48), [['E2', 4], ['E2', 4], ['E2', 4], ['E2', 4], ['E2', 4]], .4, .34); play(BS, N(56), [['E2', 4]], .42);

// ---- THE WORLD'S SCORE (rooms/skygarden-score.js): which notes are threes and which are twos, sorted BEFORE time bends -------
/* every machine's strikes, beat by beat: a beat with a third in it is a three, a beat with a half in it is a two (never guessed:
   a hand that rests drops nothing). [score beat, midi, vel] */
const MIDI = n => { const m = /^([A-G]#?)(\d)/.exec(n); return { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }[m[1]] + 12 * (+m[2] + 1); };
const voices = { ...P, belt: (() => { let b = 0; return lead.map(([n, d, v]) => { const e = [b, n, v ?? 1]; b += d; return e; }); })() };
const [THREES, TWOS] = [[1 / 3, 2 / 3], [.5]].map((sub, w) => { const at = new Map(), on = (x, l) => l.some(y => Math.abs(x - y) < .012);
  for (const [k, l] of Object.entries(voices)){ if (k === 'organ' || k === 'horns') continue;
    const busy = new Set(l.filter(([b]) => on(b % 1, sub)).map(([b]) => Math.floor(b)));
    for (const [b, n, v] of l){ const f = b % 1, x = f > .988 ? 0 : f; if (!busy.has(Math.floor(b + .012)) || !on(x, w ? [0, .5] : [0, 1 / 3, 2 / 3])) continue;
      const id = Math.round(b * 12), o = at.get(id); if (!o || o[2] < v) at.set(id, [b, MIDI(n), v]); } }
  return [...at.values()].sort((a, b) => a[0] - b[0]); });

// ---- every line through the same bend of time -------------------------------------------------------------
/** a chained line: the strikes are bent, the lengths follow */
const bent = (line, delay = 0) => { let b = delay; return line.map(([n, d, v]) => { const a = r4(W(b)); b += d; return [n, r4(r4(W(b)) - a), v]; }); };
for (const k of Object.keys(P)){                                         // (one strike per note per instant: the louder is played)
  const best = new Map();
  for (const [b, n, v, d = 1] of P[k]){ const at = r4(W(b)), id = at.toFixed(2) + n, o = best.get(id); if (!o || o[2] < v2(v)) best.set(id, [at, n, v2(v), r4(W(b + d) - W(b))]); }
  P[k] = [...best.values()].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));
}
/** our bar → its song beat */
const at = bar => r4(W(N(bar)));
const steps = o => Object.entries(o).map(([bar, g]) => [r4(at(+bar) - .02), g]).sort((a, b) => a[0] - b[0]);   // (a mix by our bars)

// ---- THE WORLD, in song beats ------------------------------------------------------------------------------
const bend = l => l.map(([b, m, v]) => [r4(W(b)), m, v]), part = (k, a, z) => P[k].filter(([b]) => b >= at(a) - .01 && b < at(z) - .01).map(([b, n, v]) => [b, MIDI(n), v]);
const leadAt = (a, z) => { let b = 0; const out = []; for (const [n, d, v] of lead){ if (b >= N(a) - .01 && b < N(z) - .01) out.push([r4(W(b)), MIDI(n), v ?? 1]); b += d; } return out; };
const WORLD = {
  three: bend(THREES), two: bend(TWOS),
  bass: P.bass.map(([b, n, v]) => [b, MIDI(n), v]),
  notes: ['harpcolumn', 'kalimba', 'dulcimer', 'marimba', 'staircase', 'glassharp', 'handbells', 'theremin', 'bowwheel', 'horns'].flatMap(k => P[k].map(([b, n, v]) => [b, MIDI(n), v * (k === 'horns' || k === 'theremin' ? 1 : .6)])).concat(leadAt(0, 57)),
  /* how open the house is: [beat it starts, beats it takes, how far]. The great door blows open in C major and is drawn shut
     again; the wave comes back and it opens (fastest ON the downbeat); the great wave throws it wide; it folds with the climb,
     a step for each of the last three chords, and is shut on the last E */
  open: [[at(28) - 1.4, 5, .22], [at(32) + 1, 13, 0], [at(36) - 3, 7, .40], [at(38), 22, .52], [at(44), 9.5, 1],
         [at(52), 13, .58], [at(55), 1.5, .42], [at(55) + 1.5, 2.6, .24], [at(55) + 4.5, 5, 0]],
  breath: [[0, 8, .5], [8, 13, .35], [at(5), 8, .45], [at(7), 8, .45], [at(9), 12, .6], [at(12), 15, -.8], [at(16), 8, 1], [at(18), 17, -.5], [at(22), 9, .4], [at(24), 9, .5], [at(26), 9, -.3]],
  mist: [[0, .25], [at(2), 0], [at(18), 0], [at(22), 1], [at(26), .9], [at(28) - 1, .7], [at(28) + .5, 0], [at(32), .1], [at(34), .6], [at(36) - 1, .35], [at(36) + 1, 0], [at(55), 0], [at(57), .25]],
  /* the cloud before the sun: early and blue when the marble arrives; the first wave brings the morning; the middle section is
     sung under a passing cloud, so the C major is also the sun coming out; blue again on the last page */
  dusk: [[0, .85], [at(2), .8], [at(5) - 1, .3], [at(9), .12], [at(12), 0], [at(18), .1], [at(21), .55], [at(23), .95], [at(28) - 1.2, .95], [at(28) + 1.4, 0], [at(31), .05], [at(33), .7], [at(36) - 1.5, .75], [at(37), .1], [at(44), 0], [at(52), .1], [at(54), .55], [at(57), .85]],
  guest: P.handbells.filter(([b]) => b >= at(50) - .01 && b < at(52) - .01).map(([b]) => b),
  fold: part('theremin', 22, 28).concat(leadAt(32, 36)), fly: leadAt(36, 40),       // (sheets of paper folded by the song, and by its far echo; flown by the wave)
};

// ---- THE FILM, in song beats: [beat, cut | glide, eye, aim, lens] (src/film/cameras.js) --------------------------------
const FILM = [
  // the marble falls out of its port, lands on the pad, goes up to its magnet; then the room, still blue
  // (before song time 0 the film's clock stands at beat -5.03, main.js filmBeat: so that camera has to hold port, pad and magnet in one frame)
  [-9.5, 'c', -1.6, 3.6, 8.6, -6.4, 7.8, -10, 47], [-5.03, 'g', -2.4, 3, 8, -6.4, 8, -10, 46], [0, 'g', 0, 7, 31, 0, 8.5, -20, 60],
  // THE WAVE: harp column, water glasses
  [.01, 'c', 9, -1, 5, 18.5, -.5, -6, 42], [4, 'g', 11.5, 3.5, 3, 19, .3, -6, 42],
  [4.01, 'c', 9, 2, 25, 0, -3, 16.5, 42], [8, 'g', 2, .4, 25.5, -1, -3, 16.5, 42],
  // the crown, shut. This frame comes back three times (112, 188, 230): the house is told by it
  [8.01, 'c', -7, -3, 10, 0, 60, -40, 70], [16, 'g', -4, 2, 2, 0, 80, -38, 64],
  [16.01, 'c', 5, 2, -2, 0, 7, -14, 50], [21, 'g', 2, 6.5, -1, 0, 6.5, -14, 46],
  // THREE AGAINST TWO: the grand walks under the belt; the rain says it plainly; then kalimba and marimba
  [21.01, 'c', -23, 5, 21, -11, 0, 0, 54], [25, 'g', -19.5, 4, 19, -8, 1.5, -5, 52],
  [25.01, 'c', -13.4, -3.6, -15, -16.9, 2.5, -24, 60], [29, 'g', -12.8, -2, -16, -16.6, -.5, -24, 54],
  [29.01, 'c', 15.5, .5, 33, 12, -3.6, 24, 42], [33, 'g', 10, .5, 32.5, 12, -3.4, 24, 40],
  [33.01, 'c', 26.5, 5, 21, 12, -.5, 0, 54], [37, 'g', 22, 4, 18, 8, 1.5, -4, 52],
  // poco a poco cresc.
  [37.01, 'c', -15.5, 3, -12, -30, 2, -25, 50], [41, 'g', -19, 6.5, -14.5, -30, 2.5, -25, 50],
  [41.01, 'c', 19, 0, -10, 29, 1, -24, 52], [45, 'g', 22.5, 1.5, -11, 29, 1, -24, 52],
  [45.01, 'c', -6, 8, -1, 0, 5.5, -14, 50], [49, 'g', 4, 5.5, -2, 0, 6, -14, 46],
  // stringendo
  [49.01, 'c', -10.5, 1.6, 16, -18, -1.8, 8, 42], [52.88, 'g', -13.5, 2.2, 17.5, -19, -1.8, 8, 40],
  [52.89, 'c', 0, -1.6, 12.5, 0, 6, -14, 64], [56.51, 'g', 0, 1.5, 2, 0, 8, -14, 70],
  [56.52, 'c', -24.5, 3.5, 0, -31, 2.5, -9, 56], [59.9, 'g', -25.5, 5.5, 2.4, -31, 2.6, -9, 52],
  [59.91, 'c', 22, 0, 5, 31, .5, -8, 50], [64, 'g', 27, 3, 6, 31, .5, -8, 50],
  // BLOOM: and the room is a bud, above the weather
  [64.01, 'c', -190, 60, 150, 10, 40, -34, 55], [72, 'g', -150, 95, 165, 5, 42, -34, 50],
  // the fold: sixes on the marimba, then the whole plan from above
  [72.01, 'c', 12, 5, 20, 19, -1, 8, 46], [80, 'g', 16, 6.5, 18, 19.5, -1.5, 8.5, 40],
  [80.01, 'c', -3, 34, 18, 0, 0, 0, 58], [89, 'g', 3, 44, 12, 0, -3, -4, 58],
  // THE SONG, under a cloud
  [89.01, 'c', 29, -.8, 20, 32, -.2, 9, 48], [98, 'g', 26.5, .8, 19.5, 32, -.1, 9, 44],
  [98.01, 'c', -3.8, -.9, 22.6, 1, -2.8, 16.5, 38], [102.5, 'g', .5, -.5, 23, 2, -2.8, 16.5, 36],
  [102.51, 'c', -16, 30, -12, -3, 31, -32, 52], [107, 'g', -11, 40, -13, -1, 43, -34, 54],
  [107.01, 'c', 23.5, -2, -13.5, 29, 1, -24, 58], [112, 'g', 26.5, -.5, -14, 29, 1.5, -24, 54],
  // RISOLUTO: held through the change, the sun comes out and the crown cracks
  [112.01, 'c', -7, -3, 12, 0, 70, -40, 70], [120, 'g', -5, 1, 6, 0, 74, -38, 72],
  [120.01, 'c', -25, 2, 1.5, -31, 3, -10, 54], [124, 'g', -27.5, 4, 2.5, -31, 3, -10, 50],
  [124.01, 'c', -150, 150, 90, 0, 75, -34, 52], [128, 'g', -105, 165, 75, 0, 78, -34, 52],
  [128.01, 'c', 26, 4, 18, 18, -1.5, 8, 48], [132, 'g', 22, 3, 19.5, 18, -1.5, 8, 46],
  // the echo
  [132.01, 'c', -8, .5, 33.5, -12, -2, 25, 44], [140, 'g', -14, .5, 33.5, -12, -2, 25, 42],
  [140.01, 'c', -6, 7, -1, 0, 6, -14, 50], [145, 'g', 0, 5.5, -1, 0, 6.5, -14, 46],
  // THE RETURN: it opens
  [145.01, 'c', 0, 18, 10, 0, 36, -34, 68], [153, 'g', 0, 27, 19, 0, 60, -34, 72],
  [153.01, 'c', -190, 50, 150, 10, 45, -34, 55], [157, 'g', -165, 80, 165, 8, 45, -34, 54],
  // the voices coming down; the birds going up
  [157.01, 'c', 5, 9.5, -1, 0, 7, -14, 48], [161, 'g', -2, 3.5, -.5, 0, 5, -14, 46],
  [161.01, 'c', -7, -3, 8, 0, 75, -40, 66], [165, 'g', -6, 0, 3, 2, 85, -40, 62],
  [165.01, 'c', 24, 5.5, 0, 28, 2, -9, 50], [169, 'g', 30, 3.5, 1.5, 33.5, -1, -7, 50],
  [169.01, 'c', 26.5, 1, 19.5, 32, -.2, 9, 46], [173, 'g', 29.5, 0, 19.5, 32, -.2, 9, 44],
  [173.01, 'c', -20, -2.7, -13, -30, 3, -25, 56], [180, 'g', -21, -1.8, -14.2, -30, 4.5, -25, 60],
  // THE GREAT WAVE
  [180.01, 'c', -20, 2, 17.5, -16, -1, 8, 50], [184, 'g', -14, 7, 19, -8, 3, -4, 56],
  [184.01, 'c', 0, 3, 14, 0, 11, -24, 68], [188, 'g', 0, 13, 30, 0, 15, -24, 70],
  [188.01, 'c', -7, -3, 12, 0, 70, -40, 70], [192.25, 'g', -4, 2, 4, 0, 78, -38, 76],
  [192.26, 'c', -190, 80, 150, 10, 45, -34, 55], [197, 'g', -160, 105, 150, 8, 46, -34, 52],
  // the tune again, high
  [197.01, 'c', 3, 11, -2, 0, 8.5, -14, 46], [201.5, 'g', -3, 8, -1, 0, 7, -14, 46],
  [201.51, 'c', 14, 66, -14, 0, 68, -34, 55], [206, 'g', 32, 88, 6, 0, 66, -34, 55],
  // the marble's own tune: six lotuses
  [206.01, 'c', -9, -2.5, 11.5, 0, -4.6, 0, 48], [215, 'g', -4, -1.2, 13, 1, -4.6, 0, 46],
  // the climb: harp, kalimba, staircase
  [215.01, 'c', 12.5, -3.6, 1.5, 18.8, .5, -6, 54], [219.33, 'g', 14.6, -4, .2, 19, 1.5, -6, 56],
  [219.34, 'c', 9, 3, 31.5, 12, -3.5, 24, 42], [224.33, 'g', 12.5, 7, 29, 12, -3.6, 24.2, 42],
  [224.34, 'c', 30.5, 3, 1.5, 33.5, -1, -7, 50], [230, 'g', 24, 6.5, .5, 27, 2.5, -9.5, 52],
  // three chords, three steps shut
  [230.01, 'c', -4, 2, 4, 0, 78, -38, 74], [236, 'g', -7, -3, 12, 0, 68, -40, 70],
  // the last E: down past the plates, into the drain
  [236.01, 'c', 3.4, 7, 3, -1, 7.6, -12, 50], [237.97, 'g', 2.6, 6.5, .5, -1.5, 9.4, -11.9, 50], [239.2, 'g', 1.7, 4.6, -1.4, -1.5, 6.9, -11.2, 50], [240, 'g', 1.2, 1.4, -3, -1.5, 1.8, -10, 50], [240.84, 'g', .6, -1.4, -4.2, -1.5, -4.9, -9.4, 46], [242.6, 'g', -.3, -2.2, -6.8, -1.5, -5.5, -9.4, 38],
];

export default {
  label: 'Arabesque: The Sky Garden', sub: 'Debussy, Première Arabesque (1891) · three against two',
  bpm: BPM, barBeats: 4,
  scale: ['E', 'F#', 'G#', 'A', 'B', 'C#', 'D#'],
  room: 'skygarden',
  album: { n: 2, note: 'E5' },
  // the balance (audio only), measured machine by machine, section by section
  mix: {
    harpcolumn: steps({ 0: 1, 2: .85, 16: .75, 22: 1, 36: .75, 38: .6, 44: .8, 52: 1 }),
    kalimba:    steps({ 0: .8, 7: .5, 16: .45, 44: .65, 46: .5, 53: .85 }),
    dulcimer:   steps({ 0: 1, 9: .8, 12: .6, 23: 1, 38: .7, 44: .9, 48: 1 }),
    marimba:    steps({ 0: .7, 9: .6, 12: .5, 18: .65, 31: 1, 41: .36 }),
    staircase:  steps({ 0: .8, 38: .55, 44: 1, 54: 1 }),
    glassharp:  steps({ 0: .7, 7: .6, 16: .5, 22: .85, 36: .5, 44: .65, 46: .55, 50: .8 }),
    handbells:  steps({ 0: .85, 32: .7, 36: .75, 44: .85, 50: 1 }),
    chimes:     steps({ 0: 1, 28: .8, 36: .8, 48: 1 }),
    theremin:   steps({ 0: 1, 38: .7, 44: .8, 46: .7 }),
    bowwheel:   steps({ 0: .9, 9: .7, 16: .6, 18: .75, 28: .7, 36: .55, 44: .7, 46: .5, 48: .7 }),
    organ:      steps({ 0: .65, 16: .5, 26: .8, 28: .5, 32: .7, 36: .45, 44: .42, 46: .4, 48: .6 }),
    horns:      steps({ 0: .5, 28: .7, 44: .5 }),
    bass:       steps({ 0: 1, 28: .85, 32: 1 }),
  },
  master: { near: .25, trim: .6, fade: .5, gain: [[0, -.6], [at(12), -.6], [at(16) - .1, .4], [at(16), -.4], [at(18), -.6], [at(28), -1.1], [at(32), -.3], [at(44), -.9], [at(48), -1.1], [at(52), -.5], [at(57), -.5]] },
  filmCarry: true,
  /* the stage, by hand: tall at the back, the threes on the right hand and the twos on the left, a clear aisle to the belt
     with the pool in it, the rain either side of the belt (x ±18, z −23) */
  stage: {
    belt: [0, -14, 0], organ: [-30.2, -25, .7], bowwheel: [29, -24, -.5], horns: [-31, -9, .75, 2.4], staircase: [31, -8, -.75, 2.4],
    harpcolumn: [19, -6, -.45, .8], chimes: [-19, -6, .45, .8], dulcimer: [-18, 9, .5], marimba: [19, 9, -.5], bass: [-31, 11, .9], theremin: [32, 9, -1.0, 1.4],
    glassharp: [0, 17, 0], handbells: [-12, 25, .35], kalimba: [12, 25, -.35],
  },
  world: WORLD,
  film: FILM,
  melody: bent(lead),
  alto: { delay: r4(W(alto.delay)), notes: bent(alto.notes, alto.delay) },
  parts: P,
};

/** where everything is, in SONG beats (for the room and the film). `bars[i]` = our bar i's first beat; at(scoreBeat) bends any other */
export const _form = {
  bars: Array.from({ length: 58 }, (_, i) => at(i)), at: W, bar: N,
  WAVE: at(0), RISE: at(2), THEME: at(5), THEME2: at(7), BUILD: at(9), HURRY: at(12), BLOOM: at(16), FOLD: at(18), SONG: at(22), RISOLUTO: at(28), RUNUP: at(31),
  ECHO: at(32), RETURN: at(36), SIXTHS: at(38), GREATWAVE: at(44), CREST: r4(W(N(45) + 1)), CODA: at(48), GUEST: at(50), CLIMB: at(52), CHORDS: at(55), LAST: at(56), END: r4(W(END)),
};
