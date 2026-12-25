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
const smooth = u => u * u * (3 - 2 * u);
/** an agogic lean: time taken up to p of the way, all of it given back by the end (later barlines never hear of it) */
const lean = p => u => u <= 0 || u >= 1 ? 0 : u < p ? smooth(u / p) : smooth((1 - u) / (1 - p));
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
  // …and the hand's own breathing, each of them zero by its end. The tune leans into its second beat; the second time it is slower to start
  [N(5), N(6), .14, lean(.36)], [N(7), N(8), .22, lean(.42)], [N(8) + 2, N(9) + 3, .25, lean(.4)],
  [N(17), N(18) + 2, .3, lean(4 / 6)], [N(19), N(20) + 2, .2, lean(4 / 6)],
  [N(29), N(30) + 1, .15, lean(.4)], [N(30), N(31) + 3, .34, lean(4 / 7)],            // (broadening into the D of bar 31, and the run gives it back)
  [N(33) + 2, N(34) + 2, .2, lean(.5)],
  [N(39) + 1, N(40) + 2.5, .22, lean(3 / 4.5)], [N(41) + 1, N(42) + 2, .22, lean(3 / 5)],     // (the joints of the sixths)
];
/** score beat → song beat */
const W = b => RUBATO.reduce((x, [a, z, g, f]) => x + g * f(Math.max(0, Math.min(1, (b - a) / (z - a)))), b);
const END = N(57);

// ---- writing it down --------------------------------------------------------------------------
/** a line of equal notes: seq('E5 F#5 . C#5', T): a dot is a rest */
const seq = (s, d) => s.trim().split(/[\s|]+/).map(n => [n === '.' ? null : n, d]);
/** a hairpin over a line, with the metre's weight in it (for the belt: [note, dur, vel]), or with a hand's own: one weight a note */
const dyn = (at, line, v0, v1 = v0, hand = null) => { const L = sum(line); let b = 0; return line.map(([n, d], i) => { const v = (v0 + (v1 - v0) * b / L) * (hand?.[i] ?? lilt(at + b)); b += d; return [n, d, v2(v)]; }); };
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
/* how a hand plays the tune: it blooms on the F#, falls, leans on each upper note on the way, and rises into the D#. Said again, it is flatter */
const SING = [.88, 1, .86, .94, .82, .88, .78, .84, .74, .8, .8, .9, 1, .84, .72], SING2 = [.84, .92, .86, .92, .86, .88, .82, .86, .8, .8, .82, .88, .94, .82, .74];
// …and the two falling voices: the quavers after each long note do not fade, they lean into the next one
const SIXTHS = [.94, .92, 1, .92, .88, .92, .96, .94, .96, .9, .95, 1, .92, .88, .92, .95, .94, .96, .9, .94, .9, 1, .94, .94, .92, .96, .92];
// the walking hand, in twos: E, then its sixth
const WALK_E = seq('E2 B2 E3 G#3 B3 G#3 E3 B2', H), WALK_C = seq('E2 C#3 E3 G#3 C#4 G#3 E3 B2', H);
const WALK_E2 = seq('E2 B2 E3 G#3 B3 G#3 E3 B3', H), WALK_C2 = seq('E2 C#3 E3 G#3 C#4 G#3 E3 C#3', H);   // (the coda's)
const BUILD = [seq('F#2 C#3 E3 F#3 A3 F#3 E3 C#3', H), seq('G#2 C#3 E3 G#3 B3 G#3 E3 C#3', H), seq('A2 E3 F#3 A3 C#4 A3 F#3 E3', H),
               seq('A#2 E3 G#3 C#4 C#3 F#3 A#3 E4', H), seq('E3 A#3 C#4 G#4 F#3 C#4 E4 A#4', H), seq('A#3 E4 G#4 C#5 C#4 F#4 A#4 E5', H), seq('A#3 E4 G#4 C#5 C#4 F#4 A#4 E5', H)];

/** the last climb: a swell to the third beat of its third bar (i = beats from bar 52) */
const CLIMB = i => v2(.27 + .20 * smooth(Math.min(1, i / 10)) - .1 * smooth(Math.max(0, i - 10) / 1.5));

// ---- THE BELT ------------------------------------------------------------------------------------
const lead = [
  ...dyn(0, seq('C#4 C#5 G#5 G#4 A3 A4 E5', 1), .27, .34), ['E4', 2, .28],            // WAVE: only a glint on its four beats: the harp is the line
  ...dyn(N(2) + 1, [['C#5', 1], ['F#5', 1], ['C#5', 2], ['C#5', 1], ['F#5', 1], ['A5', 2], ['A5', 2 + T], ['G#5', T]], .44, .74), ['F#5', 1 + T, .56],
  ...dyn(N(5) + 1, [...TUNE, ...TAIL, ['B3', 1]], .68, .56, SING), ...dyn(N(7) + 1, [...TUNE, ...TAIL], .56, .5, SING2),
  // BUILD: it climbs by thirds, then hurries
  ...dyn(N(9), [...seq('B3 A3 B3', T), ['C#4', 1.5], ['E4', H], ['D#4', H], ['E4', H], ['C#4', 1], ['G#4', 2], ['E4', 1],
                ...seq('D#4 C#4 D#4', T), ['E4', 1.5], ['G#4', H], ['F#4', H], ['G#4', H]], .5, .66),
  ...dyn(N(12), [['E4', 1], ['C#5', 2], ...seq('A#4 C#5 A#4', T), ['G#4', 1], ['E5', 2], ...seq('C#5 E5 C#5', T),
                 ['G#5', 1.5], ['F#5', H], ['G#5', 1.5], ['F#5', H], ['G#5', 1.5], ['F#5', H], ['G#5', H], ['F#5', 1], ['G#5', H]], .66, .97),
  ...dyn(N(16), FALLING, .84, .8),                                                    // (he writes p here, after all that: the tune stays, the room round it drops)
  // FOLD
  ...dyn(N(18), [['D#5', 2], ['E5', 1], ['G#5', H], ['B5', H], ['B4', 2.5], ['A4', H], ['C#5', H], ['E5', H],
                 ['E4', 2 + T], ...seq('F#4 A4 C#5 E5 D5', T), ['G#4', 1], ['F#4', 2], ['D4', 1]], .6, .4),
  // SONG
  ...dyn(N(22), [...seq('E5 D5 E5', T), ['C#5', 1.5], ...seq('B4 B4 C#5', H), ['A4', 1], ['F#4', 2], ['G#4', 1]], .28, .26),
  ...dyn(N(24), [...seq('F#4 E4', H), ['F#5', 2], ['E5', 1]], .27, .3), ...dyn(N(25), [...seq('F#4 E4', H), ['G#5', 1.5], ...seq('B5 A5 F#5', H)], .46, .58),
  ...dyn(N(26), [...seq('F#4 E4 B3', T), ['C#4', 2], ['E4', 1], ['E4', 4]], .36, .28),
  // RISOLUTO, and its echo an octave up
  ...dyn(N(28), [...seq('G4 F4 G4', T), ['E4', 2], ['D4', 1], ['C4', 1], ['G3', 2], ['C4', 1], ['D4', 1], ['F4', 1], ['G4', 1], ['A4', H], ['C5', H]], .84, 1.02), ['D5', 2, 1], ['G4', 2, .92],
  ...dyn(N(32), [...seq('G5 F5 G5', T), ['E5', 2], ['D5', 1], ['E5', 2], ['F5', 2], ...seq('G5 F5 G5', T), ['E5', 2], ['G5', 1], ...seq('G#5 F#5 G#5', T), ['E5', 2], ['G#5', 1]], .52, .42),
  // RETURN
  ...dyn(N(36), FALLING, .92, .9),
  ...dyn(N(38), [['A5', 1], ...seq('B5 C#6 A5 G#5 A5', H), ['G#5', 1.5], ['F#5', 2], ['E5', 1.5], ...seq('D5 E5 F#5 D5 C#5 D5', H), ['C#5', 1.5], ['B4', 2],
                 ['A4', 1.5], ...seq('G#4 A4 G#4 C#5 A4', H), ['F#4', 1.5], ...seq('E4 F#4 E4', H)], .84, .94, SIXTHS),
  // GREAT WAVE: it holds its breath for a bar, then goes over the top with everybody
  ['A4', 4, .86], ...dyn(N(45), seq('A5 B5 C#6 E6 C#6 B5 A5 E5 C#5 B4 A4 E4', T), .92, .7), ['G#4', 4, .74], ['F#4', 4, .6],
  // CODA
  ['E4', 1, .44], ...dyn(N(48) + 1, [...TUNE8, ...TAIL8, ['B4', 1]], .55, .5, SING), ...dyn(N(50) + 1, [...TUNE, ...TAIL.slice(0, 4), ['C#4', 1 + T]], .56, .5, SING2),
  ...seq('B3 C#4 E4 F#4 B4 C#5 E5 F#5 B5 C#6 E6', 1).map(([n, d], i) => [n, d, CLIMB(i)]), ['F#6', 1 - T, .36],
  ['E6', 1, .26], ['E6', 2, .22], ['E6', 1, .18], ['E4', 4, .32],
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
  ['F#3', 4, .7], ['C#4', 4, .66], ['D#4', 4, .62], ['D#4', 4, .5],
  ...dyn(0, [['E3', 2], ['B3', 2], ['E3', 2], ['C#4', 2], ['E3', 2], ['B3', 2], ['E3', 2], ['C#4', 2]], .32),
  ['E3', 4, .32], ...dyn(0, seq('E3 B3 E4 G#4 E4 B4 E5 G#5', 1), .27, .38), ['E5', 1, .22], ['E5', 2, .19], ['E5', 1, .16], ['E3', 4, .18],
] };

// ---- HARP COLUMN: the threes ----------------------------------------------------------------------
// (six fingers, neighbouring strings share one: where the wave turns too fast over the top the kalimba has the note)
const HWAVE = WAVE.map(([n, d], i) => [i === 5 || i === 7 || i === 18 ? null : n, d]);
const HP = 'harpcolumn';
play(HP, 0, HWAVE.slice(0, 12), .58, .74); play(HP, 4, HWAVE.slice(12), .66, .5);
play(HP, N(2), seq('. A3 C#4 C#5 F#4 A4 . A3 C#4 C#5 F#4 A4 | . A3 C#4 C#5 F#4 A4 . A3 E4 . A4 C#5', T), .46, .56);
play(HP, N(4), seq('. . . C#4 D#4 . A4 C#5 D#5 C#5 B4 A4', T), .6, .8);
play(HP, N(16), HWAVE, .52, .5);
roll(HP, N(23) + 1, 'A3 D#4 A4', .4); roll(HP, N(25) + 1, 'E3 C#4 E4 A4', .46); roll(HP, N(27) + 1, 'E3 B3 E4 G#4', .4);
play(HP, N(36), HWAVE, .7, .74);
play(HP, N(38), seq('C#4 E4 A4 C#5 A4 E4 B3 D#4 G#4 B4 G#4 D#4 | A3 C#4 F#4 A4 F#4 C#4 G#3 B3 E4 G#4 E4 B3 | . A3 D4 F#4 D4 A3 . G#3 C#4 E4 C#4 G#3', T), .6, .58);
play(HP, N(44), seq('. . . . A3 . C#4 E4 A4 B4 . E5', T), .78, 1); play(HP, N(45) + 7 * T, seq('E5 C#5 . A4 E4', T), .8, .62);
play(HP, N(46), seq('. . . G#3 B3 D#4 G#4 B4 D#5 . . B4', T), .84, .78); play(HP, N(47), seq('. . . A3 B3 D#4 A4 B4 D#5 . . B4', T), .7, .62);
play(HP, N(52), seq('. B3 E3 . C#4 G#3 . E4 B3 . F#4 C#4', T), .32, .4); play(HP, N(53), seq('. B4 E4 . C#5 G#4 . E5 B4 . F#5 C#5', T), .42, .5);

// ---- KALIMBA: the light on the top of the wave -----------------------------------------------------
const KL = 'kalimba', CREST = seq('. . . C#5 E5 F#5 G#5 D#5 B4 . . . | . . . A4 C#5 D#5 E5 B4 . . . .', T);
play(KL, 0, CREST, .34, .3);
play(KL, N(4), seq('. . . . . . A4 C#5 D#5 C#5 B4 A4', T), .5, .66);
play(KL, N(7) + 1, [...TUNE8, ...TAIL8], .42, .34);
play(KL, N(10), [['C#5', 1], ['G#5', 2], ['E5', 1], ...seq('D#5 C#5 D#5', T), ['E5', 1.5], ['G#5', H], ['F#5', H], ['G#5', H], ['E5', 1], ['C#6', 2]], .5, .72);       // (the tune an octave up, as the hands thicken under it)
play(KL, N(16), CREST, .45, .42); play(KL, N(36), CREST, .64);
play(KL, N(44), seq('. . . . . . . . A4 B4 C#5 E5 A5 B5 C#6 E6 C#6 B5 A5 E5 C#5 B4 A4 .', T), .7, .8);
play(KL, N(46), seq('. . . . . . . B4 D#5 G#5 B5 B4', T), .76); play(KL, N(47), seq('. . . . . . A4 B4 D#5 A5 B5 B4', T), .62);
play(KL, N(53), seq('. B4 . . C#5 . . E5 B4 . F#5 C#5', T), .3, .4); play(KL, N(54), seq('. B5 E5 . C#6 G#5 . E6 B5 . F#6 C#6', T), .38, .44);
for (const [b, v] of [[0, .28], [1, .23], [3, .18]]) chord(KL, N(55) + b, 'E6 B5', v, 1);

// ---- MARBLE GRAND: the twos ------------------------------------------------------------------------
const GR = 'dulcimer';
/** the walking hand: the thumb's side of it (E3 and up) carries the twos, the low notes only stand under them */
const walk = (k, at, line, v, ring) => { let b = 0; for (const [n, d] of line){ if (n){ const o = +n.at(-1), up = o >= 4 || (o === 3 && n !== 'E3') ? .09 : o === 3 ? .03 : -.04; put(k, [at + b, n, (v + up) * (near(b % 1, 0) ? .96 : 1), d * ring]); } b += d; } };
walk(GR, N(5), [...WALK_E, ...WALK_C], .52, 1.6);
for (const b of [7, 8]) play(GR, N(b), [['E2', 4]], .4);
play(GR, N(4), seq('. F#3 A3 C#4', T), .5, .52, 6);
BUILD.forEach((l, i) => play(GR, N(9 + i), l, .42 + .07 * i, .46 + .07 * i, 1.5));
chords(GR, N(23), [['F#3 C#4', 1], ['B2 A3', 3], ['E2 B2', 1], ['G#3 E4', 3], ['A2 E3', 1], ['E3 A3 C#4 E4', 3], ['G#2 E3', 1], ['F#2 E3', 2], ['B2', 1], ['E2 B2', 4]], .4, .38);
chords(GR, N(38), [['C#3 C#4', 2], ['B2 B3', 2], ['A2 A3', 2], ['G#2 G#3', 2], ['F#2 F#3', 2], ['E2 E3', 2], [null, 2], ['C#3 C#4', 2], ['B2 B3', 2], ['A2 A3', 2], ['G#2 G#3', 2]], .72, .8);
play(GR, N(44), seq('F#2 C#3 E3 F#3 . B3', T), .9, .9, 6); play(GR, N(46), [['B2', 4], ['B2', 4]], .74, .6);
walk(GR, N(48), [...WALK_E2, ...WALK_C2], .46, 1.6); walk(GR, N(50), [...WALK_E2, ...WALK_C2], .42, 1.6);
play(GR, N(52), seq('E2 B2 E3 G#3 E3 B3 E4 G#4', 1), .32, .44, 2.5); chord(GR, N(56), 'E2 E3', .2, 4);

// ---- MARIMBA: the twos again, then the six-note rocking of the folds --------------------------------
const MR = 'marimba', HIGH = new Set(['F#3', 'G#3', 'A3', 'B3', 'C#4']);
walk(MR, N(7), [...WALK_E.map(([n, d]) => [n === 'E2' ? null : n, d]), ...WALK_C.map(([n, d]) => [n === 'E2' ? null : n, d])], .5, .95);
BUILD.slice(0, 5).forEach((l, i) => play(MR, N(9 + i), l.map(([n, d]) => [i > 2 || HIGH.has(n) ? n : null, d]), .38 + .07 * i, .42 + .07 * i));   // (at first only the top of each figure: under it is the grand's)
play(MR, N(18), seq('G3 C#4 D#4 A#4 D#4 C#4 G#3 C#4 E4 B4 E4 C#4 | D#3 A3 B3 F#4 B3 A3 C#3 F#3 A3 E4 A3 F#3', T), .54, .46);
play(MR, N(20), seq('B2 E3 G#3 D4 G#3 E3 B2 F#3 A3 D4 A3 F#3 | B2 E3 G#3 D4 G#3 E3 E2 B2 E3 F#3 G#3 B3', T), .44, .34);
play(MR, N(31), seq('. G2 D3 F3 G3 B3 D4 F4', H), .7, .95);
play(MR, N(41), seq('D3 F#3 B3 D4 B3 F#3 C#3 E3 A3 C#4 A3 E3 | B2 F3 G#3 B3 G#3 F3 A2 C#3 F#3 A3 F#3 C#3 | G#2 B2 E3 G#3 E3 B2', T), .7, .84);

// ---- XYLOPHONE STAIRCASE: the hurry, and the great wave ----------------------------------------------
const ST = 'staircase';
for (const b of [14, 15]) play(ST, N(b), seq('A#4 E5 G#5 C#6 C#5 F#5 A#5 E6', H), b === 14 ? .6 : .74, b === 14 ? .74 : .9);
play(ST, N(38), [['A5', 1], ...seq('B5 C#6 A5 G#5 A5', H), ['G#5', 1.5], ['F#5', 2], ['E5', 1.5], ...seq('D5 E5 F#5 D5 C#5 D5', H), ['C#5', 1.5]], .56);
play(ST, N(44), seq('. . . . . . . . A4 B4 C#5 E5 A5 B5 C#6 E6 C#6 B5 A5 E5 C#5 B4 A4 .', T), .8, .86);
play(ST, N(54), seq('. B5 E5 . C#6 G#5 . E6 B5 . F#6 C#6', T), .32, .4);

// ---- GLASS HARP ------------------------------------------------------------------------------------
const GL = 'glassharp';
chords(GL, 0, [['A4 C#5', 2], ['G#4 B4', 2], ['F#4 A4', 2], ['E4 G#4', 2], ['F#4 A4', 4], ['F#4 A4', 2], ['A4 C#5', 2], ['F#4 A4', 4]], .4, .46);
chords(GL, N(7), [['G#4 B4', 4], ['G#4 C#5', 4]], .36);
chords(GL, N(16), [['A4 C#5', 2], ['G#4 B4', 2], ['F#4 A4', 2], ['E4 G#4', 2]], .42, .38);
chords(GL, N(22), [['F#4 A4', 3], ['E4 G#4', 1], ['C#5', 1], ['F#4 A4', 3], ['E4', 1], ['G#4 B4', 3], ['E4', 1], ['A4 C#5', 3], ['E4', 1], ['F#4 A4', 2], [null, 2], ['E4 G#4', 3]], .42, .38);
chords(GL, N(35), [['G#4', 2], ['G#4 C#5', 2]], .4);                      // (C has become B sharp)
chords(GL, N(36), [['A4 C#5', 2], ['G#4 B4', 2], ['F#4 A4', 2], ['E4 G#4', 2]], .56);
chords(GL, N(44), [['A4 C#5', 4], ['A4 E4', 4], ['G#4 B4', 4], ['F#4 B4', 4], ['E4 G#4', 2]], .7, .4);
play(GL, N(54), seq('E4 B4 E5 G#5', 1), .36);
chords(GL, N(55), [['G#5 B5', 1], ['G#5 B5', 2], ['G#5 B5', 1], ['E4', 4]], .28, .2);

// THE MARBLE'S TUNE (5 1' 7 5 | 6 3), hidden here: the coda's I and vi are its own two chords
const GUEST = [['B5', 1.5], ['E6', .5], ['D#6', 1], ['B5', 1], ['C#6', 3], ['G#5', 1]];
play('handbells', N(50), GUEST, .42, .36, 1.5);
put(GL, [N(50), 'B5', .25, 1.5], [N(51), 'C#6', .25, 3]);                  // (only its two long notes)

// ---- HAND BELLS: the tune's long notes --------------------------------------------------------------
const HB = 'handbells';
play(HB, N(14), [['G#5', 1.5], ['F#5', H], ['G#5', 1.5], ['F#5', H], ['G#5', 1.5], ['F#5', H], ['G#5', H], [null, 1], ['G#5', H]], .74, .95);
play(HB, N(16), FALLING, .72, .66, 1.4);
play(HB, N(32), [['G5', 1], ['E5', 2], ['D5', 1], ['E5', 2], ['F5', 2], ['G5', 1], ['E5', 2], ['G5', 1]], .36, .32, 1.2);
play(HB, N(36), FALLING, .84, .82, 1.4);
play(HB, N(38), [['A5', 1.5], ['C#6', 2], ['G#5', 1.5], ['F#5', 2], ['E5', 1.5]], .62);
play(HB, N(45), [['A5', 1], ['E6', 1], ['A5', 2]], .85, .7, 2); play(HB, N(46) + 3, [['G#5', 1], [null, 3], ['A5', 1]], .52, .42, 2);
for (const [b, v] of [[0, .28], [1, .23], [3, .18]]) chord(HB, N(55) + b, 'G#6 E6', v, 2);

// ---- CHIMES: the timber frame on the great bars ------------------------------------------------------
const CH = 'chimes', ring = (b, n, v, d = 4) => chord(CH, b, n, v, d);
ring(0, 'C#4', .3); ring(N(2), 'A3', .28); ring(N(5), 'E4', .2); ring(N(7), 'B3', .3);
ring(N(16), 'A3 E4', .42); ring(N(17), 'C#4', .34); ring(N(22), 'B3', .28); ring(N(25), 'A3', .3); ring(N(27), 'B3', .3);
play(CH, N(28) + 1, [['E4', 2], ['D4', 1], ['C4', 1], ['G3', 2], ['C4', 1], ['D4', 1], ['F4', 1], ['G4', 1], ['C5', 1], ['D5', 2], ['G4', 2]], .74, .9, 1.6);
ring(N(36), 'A3 E4', .6); ring(N(38), 'C#4 E4', .64); ring(N(40), 'A3 D4', .6); ring(N(44), 'C#4 A3', .8, 8); ring(N(45), 'E4 C#5', .85, 6);
ring(N(46), 'B3 G#4', .62); ring(N(47), 'B3', .5); ring(N(48), 'E4 B3', .34, 6);

// ---- THEREMIN: the song in the middle, and the under-voice of the falling sixths -----------------------
const TH = 'theremin';
play(TH, N(22), [...seq('E5 D5 E5', T), ['C#5', 1.5], ...seq('B4 B4 C#5', H), ['A4', 1], ['F#4', 2], ['G#4', 1]], .62, .56, 1);
play(TH, N(24), [...seq('F#4 E4', H), ['F#5', 2], ['E5', 1], ...seq('F#4 E4', H), ['G#5', 1.5], ...seq('B5 A5 F#5', H)], .6, .74, 1);
play(TH, N(26), [...seq('F#4 E4 B3', T), ['C#4', 2], ['E4', 1], ['E4', 3]], .6, .46, 1);
play(TH, N(38) + 1, [['E5', 2], ['D#5', 1], ['C#5', 2], ['B4', 3], ['A4', 2], ['G#4', 1], ['F#4', 2], ['E4', 2], ['D4', 2], ['C#4', 2], ['B3', 2]], .66, .72, 1);
play(TH, N(44), [['A4', 8], ['G#4', 4], ['F#4', 4], ['E4', 2.5]], .9, .46, 1);

// ---- BOW WHEEL ---------------------------------------------------------------------------------------
const BW = 'bowwheel';
play(BW, N(2), [['F#3', 2], ['E3', 2], ['D#3', 2], ['C#3', 2]], .42, .5); play(BW, N(4), [['B2', 2], ['B2', 2]], .6, .8, 1);
chords(BW, N(9), [['F#3', 4], ['G#3', 4], ['A3', 4], ['G#3 C#4', 2], ['F#3 C#3', 2], ['E3 C#4', 2], ['F#3 C#4', 2], ['G#3 C#4', 2], ['F#3 C#4', 2], ['G#3 C#4', 2], ['F#3 C#4', 2]], .42, .78);
chords(BW, N(16), [['C#3 A3', 2], ['B2 G#3', 2], ['A3 C#4', 2], ['G#3 B3', 2], ['D#3 C#4', 2], ['G#3 C#4', 2], ['D#3 B3', 2], ['C#3 A3', 2], ['B2 G#3', 2], ['B2 D4', 2], ['B2 D4', 2], ['E3 B3', 2]], .5, .34);
play(BW, N(22), [['B3', H], ['C#4', H], ['D4', 2], ['E3', 1]], .5);
chords(BW, N(23), [['F#3 C#4', 1], ['B2 A3', 3], ['E3 B2', 1], ['G#3 D4', 3], ['A3 E3', 1], ['A3 C#4', 3], ['E3 G#3', 1], ['F#3 E3', 2], ['B3 B2', 1], ['E3 B3', 4]], .5, .42);
chords(BW, N(28), [['C4', 3], ['B3', 1], ['A3', 1], ['B3', 2], ['A3', 1], ['B3', 1], ['C4', 2], ['F4', 1], ['B3 F4', 4]], .7, .86);
chords(BW, N(32), [['C4', 4], ['C4', 4], ['C4', 4], ['G#3', 2], ['C#4', 2]], .36, .3);
chords(BW, N(36), [['C#3 A3', 2], ['B2 G#3', 2], ['A3 C#4', 2], ['G#3 B3', 2], ['C#3 C#4', 2], ['B2 B3', 2], ['A3 C#4', 2], ['G#3 B3', 2], ['F#3 A3', 2], ['E3 G#3', 2], ['F#3 D4', 2], ['C#3 A3', 2], ['B2 G#3', 2], ['F#3 A3', 2], ['E3 G#3', 2]], .62, .82);
chords(BW, N(44), [['F#3 C#4', 4], ['F#3 A3 C#4', 4], ['B2 G#3 D#3', 4], ['B2 A3 D#3', 4], ['E3 B3', 4], ['E3 C#4', 4], ['E3 B3', 4], ['E3 C#4', 4]], .84, .3);
chord(BW, N(56), 'E3', .2, 3.6);

// ---- LIGHT ORGAN: pad for the hurry, choir for the blooms, pipes for the open door ----------------------
const OG = 'organ', as = (list, suf) => list.map(([c, d]) => [c && c.split(' ').map(n => n + suf).join(' '), d]);
chords(OG, N(9), as([['C#4 E4', 4], ['C#4 E4', 4], ['C#4 E4 F#4', 4]], '|pad'), .25, .32);
chords(OG, N(12), as([['A#3 C#4 E4 G#4', 2], ['F#3 A#3 C#4 E4', 2], ['A#3 C#4 E4 G#4', 2], ['F#3 C#4 E4 A#4', 2],
  ['A#3 E4 G#4', 2], ['C#4 F#4 A#4 E5', 2], ['A#3 E4 G#4', 2], ['C#4 F#4 A#4 E5', 2]], '|pad'), .42, .7);
const TRIADS = as([['C#4 E4 A4', 2], ['B3 D#4 G#4', 2], ['A3 C#4 F#4', 2], ['G#3 B3 E4', 2]], '|choir');
chords(OG, N(16), TRIADS, .4, .36); chords(OG, N(26), as([[null, 5], ['G#3 B3 E4', 3]], '|choir'), .34);
chords(OG, N(28), [['E2 C3 G3', 1], ['F2 C3 A3 C4', 2], ['G2 F3 B3 D4', 1], ['A2 E3 A3 C4', 1], ['B2 D3 F3 G3', 2], ['A2 E3 A3 C4', 1], ['G2 F3 B3 D4', 1], ['F2 A3 C4 F4', 1], ['E2 G3 C4 G4', 1], ['D2 D3 F3 A4', 1], ['D3 F3 B3 D4 F4', 4]], .66, .84);
chords(OG, N(32), as([['E4 G4', 2], ['F4 A4', 2], ['G4 A#4', 2], ['F4 A4', 2], ['E4 G4', 4], ['E4 G#4', 4]], '|choir'), .42, .3);
chords(OG, N(36), TRIADS, .56, .6);
chords(OG, N(38), as([['C#4 E4', 2], ['B3 D#4', 2], ['A3 C#4', 2], ['G#3 B3', 2], ['F#3 A3', 2], ['E3 G#3 C#4', 2], ['F#3 B3', 2], ['E3 A3 C#4', 2], ['F3 G#3 B3', 2], ['F#3 A3 C#4', 2], ['E3 G#3 B3', 2]], '|choir'), .5, .66);
chords(OG, N(44), [['F#2 C#3 F#3 A3', 8], ['B2 G#3', 4], ['B2 A3', 4]], .74, .4);
chords(OG, N(44), as([['A3 C#4 E4 A4', 8], ['B3 D#4 G#4', 4], ['B3 D#4 F#4', 4], ['B3 E4 G#4', 2]], '|choir'), .84, .28);

// ---- BELLOWS HORNS ------------------------------------------------------------------------------------
const HN = 'horns';
chords(HN, N(14), [['C#4 E4', 2], ['E4', 2], ['C#4 E4', 2], ['E4', 2]], .56, .86);
chords(HN, N(28), [['G4', T], ['F4', T], ['G4', T], ['E4 C4 A3', 2], ['D4 B3', 1], ['C4 A3', 1], ['G3', 2], ['C4 A3', 1], ['D4 B3', 1], ['F4 C4 A3', 1], ['G4 C4 G3', 1], ['A4', H], ['C5', H], ['D5 F4 B3', 2], ['G4 F4 B3', 2]], .84, 1);
chord(HN, N(30) + 3, 'F4', .8, .95);                                       // (under the A and the C)
chords(HN, N(44), [['A3 C#4 E4', 4], ['A3 C#4 E4', 4]], .74, .6);

// ---- STRING BASS ----------------------------------------------------------------------------------------
const BS = 'bass';
play(BS, N(2), [['F#2', 2], ['E2', 2], [null, 2], ['C#2', 2]], .42, .5); play(BS, N(4), [['B1', 2], ['B1', 2]], .62, .8, 1);
play(BS, N(5), [['E2', 4], ['E2', 4], ['E2', 4], ['E2', 4], ['F#2', 4], ['G#2', 4], ['A2', 4]], .4, .5);
play(BS, N(12), [[null, 2], ['C#2', 2], ['E2', 2], ['F#2', 2]], .64, .7);
play(BS, N(16), [['C#2', 2], ['B1', 2], ['A2', 2], ['G#2', 2], [null, 2], ['G#2', 2], [null, 2], ['C#2', 2], ['B1', 4], ['B1', 2], ['E2', 2]], .52, .42);
play(BS, N(22), [['B1', 3], ['E2', 1], ['F#2', 1], ['B1', 3], ['E2', 4], ['A2', 4], ['G#2', 1], ['F#2', 2], ['B1', 1], ['E2', 4]], .42);
play(BS, N(28), [['E2', 1], ['F2', 2], ['G2', 1], ['A2', 1], ['B2', 2], ['A2', 1], ['G2', 1], ['F2', 1], ['E2', 1], ['D2', 1], ['B1', 4]], .8, .95);         // (…and B, not G: the dominant stands on its third, a step under the C it is going to)
play(BS, N(36), [['C#2', 2], ['B1', 2], ['A2', 2], ['G#2', 2], ['C#2', 2], ['B1', 2], ['A2', 2], ['G#2', 2], ['F#2', 2], ['E2', 2], ['D2', 2], ['C#2', 2], ['B1', 2], ['A2', 2], ['G#2', 2], ['F#2', 8], ['B1', 4], ['B1', 4]], .64, .84);
play(BS, N(48), [['E2', 4], ['E2', 4], ['E2', 4], ['E2', 4], ['E2', 4]], .4, .34); play(BS, N(56), [['E2', 4]], .2);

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
/* the threes of the wave as it comes back and of the voices falling: 28 of them, one for each bird */
const TAKEOFF = (() => { const l = [...part('harpcolumn', 36, 40), ...part('kalimba', 36, 40)].sort((a, b) => a[0] - b[0]).filter((e, i, a) => !i || e[0] - a[i - 1][0] > .05); return Array.from({ length: 28 }, (_, i) => l[Math.floor(i * l.length / 28)]); })();
const WORLD = {
  three: bend(THREES), two: bend(TWOS),
  bass: P.bass.map(([b, n, v]) => [b, MIDI(n), v]),
  notes: ['harpcolumn', 'kalimba', 'dulcimer', 'marimba', 'staircase', 'glassharp', 'handbells', 'theremin', 'bowwheel', 'horns'].flatMap(k => P[k].map(([b, n, v]) => [b, MIDI(n), v * (k === 'horns' || k === 'theremin' ? 1 : .6)])).concat(leadAt(0, 57)),
  /* how open the house is: [beat it starts, beats it takes, how far]. The great door blows open in C major and is drawn shut
     again; the wave comes back and it opens (fastest ON the downbeat); the great wave throws it wide; it folds with the climb,
     a step for each of the last three chords, and is shut on the last E */
  /* …and the great wave, petal by petal, on the run's own notes: A B C# E A B C# E, the outer whorl on the odd ones and the inner a
     third of a beat behind it, from behind the belt round both ways to the front, the last of them on the E at the top */
  unfurl: { to: 1, beats: 2.9, outer: [8, 10, 12, 14].map(i => r4(W(N(44) + i * T))), inner: [9, 10, 11, 12, 13, 14, 15].map(i => r4(W(N(44) + i * T))) },
  /* what the notes do to a house that stands open: the horns' chords knock on it, a wave of triplets goes round it (up = back to
     front, and back again), and the great wave runs off it the way it came */
  sway: [...P.horns.filter(([b], i, l) => b > at(28) + .5 && b < at(32) && (!i || l[i - 1][0] < b - .01)).map(([b, , v]) => [b, -1, r4(.095 * v)]),
         ...[[36, .030], [37, .030]].flatMap(([bar, a]) => Array.from({ length: 12 }, (_, i) => [r4(W(N(bar) + i * T)), r4(1 - Math.abs(i - 6) / 6), a])),
         ...Array.from({ length: 8 }, (_, i) => [r4(W(N(45) + (4 + i) * T)), r4(1 - i / 7), -.055]),
         ...[[46, .045], [47, .035]].flatMap(([bar, a]) => Array.from({ length: 9 }, (_, i) => [r4(W(N(bar) + (3 + i) * T)), r4(1 - Math.abs(i - 4.5) / 4.5), -a]))].sort((a, b) => a[0] - b[0]),
  land: [-7.77, -7.26, -10.38],                                         // (the welcome pad: album-shoot info)
  push: [at(28), at(36), r4(W(N(45) + 1))],                             // (a ring goes out over the cloud from each of the three openings)
  open: [[at(28) - 1.45, 1.9, .22], [at(32) + 1, 13, 0], [at(36) - 3, 7, .34],
         // the voices come down a step a bar, and the house lies back a step a bar; then it gathers itself before the wave
         ...[39, 40, 41, 42, 43].map((b, i) => [r4(at(b) - .5), 1.05, r4(.382 + .042 * i)]), [r4(at(43) + .9), 1.85, .44],
         [at(52), 13, .58], [at(55), 1.5, .42], [at(55) + 1.5, 2.6, .24], [at(55) + 4.5, 5, 0]],
  breath: [[0, 8, .5], [8, 13, .35], [at(5), 8, .45], [at(7), 8, .45], [at(9), 12, .6], [at(12), 15, -.8], [at(16), 8, 1.5], [at(18), 17, -.5], [at(22), 9, .4], [at(24), 9, .5], [at(26), 9, -.3]],
  mist: [[0, .25], [at(2), 0], [at(18), 0], [at(22), 1], [at(26), .9], [at(28) - 1, .7], [at(28) + .5, 0], [at(32), .1], [at(34), .6], [at(36) - 1, .35], [at(36) + 1, 0], [at(55), 0], [at(57), .25]],
  /* the cloud before the sun: early and blue when the marble arrives; the first wave brings the morning; the middle section is
     sung under a passing cloud, so the C major is also the sun coming out; blue again on the last page */
  dusk: [[0, .85], [at(2), .8], [at(4), .55], [at(5), .82], [at(6) + .6, .82], [at(7) + .5, .12], [at(9), .08], [at(12), 0], [at(18), .1], [at(21), .55], [at(23), .95], [at(28) - 1.5, .95], [at(28) + .5, 0], [at(31), .05], [at(33), .7], [at(36) - 1.5, .75], [at(37), .1], [at(44), 0], [at(52), .1], [at(54), .55], [at(57), .85]],
  guest: P.handbells.filter(([b]) => b >= at(50) - .01 && b < at(52) - .01).map(([b]) => b),
  fold: part('theremin', 22, 28).concat(leadAt(32, 36)), fly: TAKEOFF,       // (sheets of paper folded by the song, and by its far echo; flown by the wave, one a note of its triplets)
};

// ---- THE FILM, in song beats: [beat, cut | glide, eye, aim, lens] (src/film/cameras.js) --------------------------------
/** a shot: [first beat, eye + aim + lens, the same at its end, the marks between]. It lasts until the next one starts, so a barline can move and take its cut with it */
const SHOTS = [
  // the marble falls out of its port, lands on the pad, goes up to its magnet; then the room, still blue
  // (before song time 0 the film's clock stands at beat -5.03, main.js filmBeat: so that camera has to hold port, pad and magnet in one frame)
  [-9.5, [-19.5, 6.5, -8.2, -7.2, 8.2, -10.6, 59], [0, 7, 31, 0, 8.5, -20, 60], [[-5.03, -19.5, 6.5, -8.2, -7.2, 8.2, -10.6, 59], [-2.7, -14.5, 6.4, 10, -3, 8, -14, 59]]],
  // THE WAVE: harp column, water glasses
  [0, [9, -1, 5, 18.5, -.5, -6, 42], [11.5, 3.5, 3, 19, .3, -6, 42]],
  [at(1), [9, 2, 25, 0, -3, 16.5, 42], [2, .4, 25.5, -1, -3, 16.5, 42]],
  // the crown, shut. This frame comes back three times (112, 182, 230): the house is told by it. Then the bass, coming down by step
  [at(2), [-7, -3, 10, 0, 60, -40, 70], [-4, 0, 5, 0, 74, -38, 65]],
  [at(3), [-24, -3.8, 17, -31.5, 1.5, 10, 56], [-26, -4.2, 14.5, -31.5, 2, 9.5, 54]],
  /* THREE AGAINST TWO: the rain says it plainly. The first drop of the walking hand leaves the gutter at 16.46 and lands on
     the theme's downbeat, 2.35 s later: the camera goes down with it (its marks are the drop's own parabola, a little behind),
     and stays at the lily for the tune */
  [at(4), [11.6, 33.5, -12.5, 16.5, 34.6, -24, 50], [13.6, .4, -10.5, 16.6, 3, -24, 56], [[17.1, 11.6, 33, -12, 16.5, 32.5, -24, 54], [18.2, 11.4, 27, -10.5, 16.5, 25.5, -24, 60], [19.2, 11.6, 18, -9.8, 16.5, 15.4, -24, 62], [19.95, 12.2, 9.2, -10, 16.5, 6, -24, 62], [20.7, 13, 2, -10.6, 16.6, -.6, -24, 58], [22, 13.2, -.9, -11, 16.6, -.4, -24, 56]]],
  // the grand walks it under the belt; then kalimba and marimba
  [at(6), [-23, 5, 21, -11, 0, 0, 54], [-19.5, 4, 19, -8, 1.5, -5, 52]],
  [at(7), [15.5, .5, 33, 12, -3.6, 24, 42], [10, .5, 32.5, 12, -3.4, 24, 40]],
  [at(8), [26.5, 5, 21, 12, -.5, 0, 54], [22, 4, 18, 8, 1.5, -4, 52]],
  // poco a poco cresc.
  [at(9), [-21.5, -4.6, -17.5, -30, 2.6, -26, 52], [-24.5, -4.3, -15.5, -31, 3, -26, 54]],
  [at(10), [20, -4.3, -17.5, 29.5, 2.5, -25, 54], [23.5, -4.4, -16.6, 29.3, 3.2, -25, 56]],
  [at(11), [-6, 8, -1, 0, 5.5, -14, 50], [4, 5.5, -2, 0, 6, -14, 46]],
  // stringendo
  [at(12), [-10.5, 1.6, 16, -18, -1.8, 8, 42], [-13.5, 2.2, 17.5, -19, -1.8, 8, 40]],
  [at(13), [1, -4.5, -6.5, .5, 10, -13.5, 66], [2.5, -3.5, -5, .5, 9.5, -13.5, 60]],
  [at(14), [-26.5, -1.4, -2.2, -33, 3.6, -12, 52], [-29.5, -.6, -.6, -31.5, 3.8, -11, 52]],
  [at(15), [25, -4.2, -1.5, 33, 2, -8.6, 58], [27, -4.2, -.5, 32.4, 2.3, -9, 52]],
  // BLOOM: and the room is a bud, above the weather
  [at(16), [135, 4, 108, 20, 44, -34, 50], [205, -14, 160, 40, 46, -34, 48]],
  // the fold: sixes on the marimba, then the whole plan from above
  [at(18), [12, 1.2, 15.5, 19, -1.2, 9, 46], [15.5, .6, 16.5, 19.5, -1.2, 8.5, 44]],
  [at(20), [-3, 34, 18, 0, 0, 0, 58], [3, 44, 12, 0, -3, -4, 58]],
  // THE SONG, under a cloud
  [at(22), [28.5, .2, 17, 33.5, .6, 8, 46], [30.5, 1.2, 16, 33.5, .8, 8, 40]],
  [at(24) + 1, [-16, 30, -12, -3, 31, -32, 52], [-11, 40, -13, -1, 43, -34, 54]],
  [at(26), [25, 2.6, -17, 29.3, 4.4, -24, 48], [27.4, 4, -16, 29.3, 4.6, -24, 44]],
  // RISOLUTO: held through the change, the sun comes out and the crown cracks
  [112, [-7, -3, 12, 0, 70, -40, 70], [-5, 1, 6, 0, 74, -38, 72]],
  // …the horns under it: every chord of theirs knocks on the petals
  [at(29), [-33, -2, 2, -14, 45, -30, 64], [-31, -1.6, 3.4, -13, 47, -30, 62]],
  [at(30), [-150, 55, 120, 0, 92, -34, 55], [-70, 40, 175, 0, 92, -34, 55]],
  // the echo
  [at(32), [-8, .5, 33.5, -12, -2, 25, 44], [-14, .5, 33.5, -12, -2, 25, 42]],
  [at(34), [-12.8, 5, -8, 3, 7, -13.5, 56], [-11.5, 8, -5.5, 3, 7, -13.5, 52]],
  // THE RETURN: it opens
  [at(35), [0, 18, 10, 0, 36, -34, 68], [0, 27, 19, 0, 60, -34, 72]],
  [at(37), [-190, 50, 150, 10, 45, -34, 55], [-165, 80, 165, 8, 45, -34, 54]],
  // the voices coming down, and the rain with them; the birds going up
  [at(38), [-6, 31, -6, -9, 31, -26, 60], [-11.5, 18, -8.6, -15, 17.5, -25, 58]],
  [at(39), [14, 16, 2, 2, 30, -22, 60], [11, 20, 0, 0, 38, -24, 62]],                  // (held over the next barline, 165.2: the house lies back a step on each)
  [r4(W(N(40) + 2)), [38, 1, -4.6, 29.5, .2, -8.2, 52], [36.5, 4.6, -3.2, 28.5, 1.6, -9, 52]],
  [at(41), [38, 2.5, 15.5, 29.5, .6, 6, 50], [39.2, 4, 13.6, 29.5, .6, 5, 48]],
  [at(42), [-22.6, -3.4, -16.6, -31.5, .6, -25.5, 54], [-26, -3.9, -19, -30.5, 5.4, -26, 62]],
  // THE GREAT WAVE: from the pool, low; then straight up, wide, as the petals behind the belt go down a pair a note; then from the sky,
  // where the last of them, the ones that were behind us, fall on the crest
  [at(44), [0, -2.6, 13, 0, 9, -24, 66], [0, 1, 20, 0, 14, -24, 72]],
  [r4(W(N(44) + 7 * T)), [-7, -3, 12, 0, 70, -40, 95], [-5, -2, 9, 0, 74, -40, 97]],
  [at(45), [-110, 150, 110, 0, 30, -30, 60], [-98, 140, 104, 0, 22, -29, 55]],
  [at(46), [-14, 2, 30, 0, 16, -24, 74], [0, 9, 34, 0, 18, -24, 72]],
  [at(47), [70, 150, 95, 0, 8, -22, 50], [30, 120, 95, 0, 8, -22, 46]],
  // the tune again, high: the gold marble's own turn, against the sky
  [at(48), [2.8, .4, -6.2, -.4, 9.6, -12.6, 52], [3.6, 3.2, -5, .6, 8, -12.4, 46]],
  // its six lotuses
  [at(50), [-9, -1.2, 13, .4, -4.6, 2.2, 46], [-5, .4, 15, .6, -4.6, 2.2, 42]],
  // the climb: harp, kalimba, staircase
  [at(52), [12.5, -3.6, 1.5, 18.8, .5, -6, 54], [14.6, -4, .2, 19, 1.5, -6, 56]],
  [at(53), [16.8, -1.7, 28.9, 9, -2, 20.5, 44], [17.6, -1.5, 27.4, 9.5, -2, 20, 42]],
  [at(54), [24, -4, -3.8, 33, 1, -9, 54], [26.5, -4.3, -2.6, 33, 1.8, -8.6, 52]],
  // three chords, three steps shut
  [at(55), [-4, 2, 4, 0, 78, -38, 74], [-7, -3, 12, 0, 68, -40, 70]],
  // the last E: down past the plates, into the drain
  [236, [4.6, 7.6, 1.6, .6, 7.8, -12, 50], [-.3, -2.2, -6.8, -1.5, -5.5, -9.4, 38], [[237.97, 2.6, 6.5, .5, -1.5, 9.4, -11.9, 50], [239.2, 1.7, 4.6, -1.4, -1.5, 6.9, -11.2, 50], [240, 1.2, 1.4, -3, -1.5, 1.8, -10, 50], [240.84, .6, -1.4, -4.2, -1.5, -4.9, -9.4, 46]]],
];
/** the film as src/film/cameras.js wants it: [beat, cut | glide, eye, aim, lens] */
const FILM = SHOTS.flatMap(([b, from, to, between = []], i) => [[i ? b + .01 : b, 'c', ...from], ...between.map(([x, ...v]) => [x, 'g', ...v]), [SHOTS[i + 1]?.[0] ?? 242.6, 'g', ...to]]);

export default {
  label: 'Arabesque: The Sky Garden', sub: 'Debussy, Première Arabesque (1891) · three against two',
  bpm: BPM, barBeats: 4,
  scale: ['E', 'F#', 'G#', 'A', 'B', 'C#', 'D#'],
  room: 'skygarden',
  album: { n: 2, note: 'E5' },
  // the balance (audio only), measured machine by machine, section by section
  mix: {
    harpcolumn: steps({ 0: 1, 2: .85, 16: .9, 22: 1, 36: .75, 38: .6, 44: .8, 46: .9, 52: 1 }),
    kalimba:    steps({ 0: .8, 7: .5, 16: .58, 36: .45, 44: .65, 46: .62, 53: .85 }),
    dulcimer:   steps({ 0: 1, 9: .85, 12: .85, 14: .85, 23: .68, 25: 1, 26: .8, 38: .7, 44: .9, 48: 1 }),       // (1 is the ceiling)
    marimba:    steps({ 0: .7, 7: 1, 9: .7, 12: .5, 13: .42, 18: .65, 31: 1, 41: .36 }),
    staircase:  steps({ 0: .65, 38: .75, 44: 1, 54: 1 }),
    glassharp:  steps({ 0: .7, 7: .6, 16: .5, 22: .62, 25: .8, 36: .5, 44: .65, 46: .55, 50: .8 }),
    handbells:  steps({ 0: 1, 32: .7, 36: .85, 38: .75, 44: .85, 50: 1 }),
    chimes:     steps({ 0: 1, 28: .8, 36: .8, 48: 1 }),
    theremin:   steps({ 0: .8, 25: .86, 28: 1, 38: .6, 44: .8 }),
    bowwheel:   steps({ 0: .9, 9: .7, 14: .8, 16: .6, 18: .75, 22: .55, 25: .75, 26: .55, 28: .7, 36: .55, 44: .7, 46: .66, 48: .7 }),
    organ:      steps({ 0: .65, 14: .85, 16: .5, 26: .7, 28: .4, 32: .7, 36: .45, 44: .42, 46: .56, 48: .42 }),
    horns:      steps({ 0: .55, 28: .7, 44: .5 }),
    bass:       steps({ 0: 1, 13: .84, 16: 1, 28: .85, 32: 1 }),
  },
  master: { near: .25, trim: .6, fade: .5, gain: [[0, -.6], [at(3), -.6], [at(4) + 3, .3], [at(5) - .3, .3], [at(5), -3.2], [at(7), -2.4], [at(9), -1.8], [at(12), -.6], [at(15), .5], [at(16) - .2, .5], [at(16), -3], [at(17), -2.2], [at(18), -.4], [at(22), -.8], [at(24) + 2, -.8], [at(25) + 1, -.3], [at(28), -1.1], [at(30), -1.1], [at(31), -2.4], [at(32), -.6], [at(44), -.9], [at(48), -1.1], [at(52), -.5], [at(56) - .2, -.5], [at(56), -3], [at(57) - .65, -3], [at(57) - .5, -40], [at(57) + 5, -40]] },       // (and silence round the drain: the next pad strike is the next film's)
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
