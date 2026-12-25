/* AQUARIUM: ONE MARBLE, track 6. Camille Saint-Saëns, "Aquarium" from Le Carnaval des animaux (written 1886,
   published 1922; public domain). Read bar by bar from the full score (Durand, 1922: flute, "harmonica", two
   pianos, muted string quartet) and set for this room by hand. Only one thing is added: see THE GUEST.

   THE STORY. The street has flooded and the marble goes under. Everything here falls slowly and rings: a tune
   that only ever steps down and back, over water made by two pianos. One of them falls TEN notes to the beat
   (the music box, handing down to the kalimba or the grand), the other rises six to the beat (the harp), so the
   water runs both ways at once. Saint-Saëns wrote a part for the glass harmonica: the glasses play exactly
   that part, half a beat behind the tune, an octave up. Then something very large goes by.

   TIME. 4/4, ♩ = 78.95 (the breath at the seam is five beats). 40 bars, 160 beats, 2:02. His 39 bars are all
   here, in his order; one bar is added at the end for the guest.

   FORM (bars from 0, beat = 4 × bar):
     A     0–7     the tune, on the belt (the flute's octave). Glasses, harp, music box; the strings steal in
     E1    8–11    the first descent: two voices of broken diminished sevenths, sinking by half steps over a pedal E
     A2    12–19   the tune again, an octave up (the violins'), the theremin under it (the flute's), the grand below
     E2    20–23   the second descent, all three voices of it, over a pedal A
     B     24–27   the light: A G# A B | C E, twice, over D. The warmest place in the piece
     C     28–33   THE WHALE: C major to E major, the flute's low C and E in the theremin, the glass-harmonica scale
                   (the kalimba) running up through it; then A, D, a minor, E, four great arpeggios. All said twice
     D     34–36   it goes: chromatic, sinking three octaves; then a tremble, A with its own neighbours (36)
     Z     37–39   A MAJOR, rising like the last air. THE GUEST. The last chord (39)

   THE GUEST. The marble's tune, 5 1' 7 5 | 6 3 (E A G# E | F# C#), once, on far-off hand bells over the last
   A-major arpeggio (beats 148–155). Its own harmony is I, vi, and an F# over his held A is only the sixth added.

   The pianos' figures are his, note for note, but shared out by register among machines with a fixed number of
   strings: where a string is missing its note goes to a neighbour that has it. */

// ---- helpers -------------------------------------------------------------------------------------
const PC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const num = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return PC.indexOf(m[1]) + 12 * (+m[2] + 1); };
const name = k => PC[((k % 12) + 12) % 12] + (Math.floor(k / 12) - 1);
const up = (n, s) => name(num(n) + s);
const r4 = x => +x.toFixed(4);
const v2 = x => +Math.max(.05, Math.min(1, x)).toFixed(2);
const N = bar => 4 * bar;
const sum = l => l.reduce((s, [, d]) => s + d, 0);
const L = s => s.trim().split(/\s+/).filter(x => x !== '|');                                // 'E5 D#5 | E5' → notes
const q = (s, d = 1) => L(s).map(n => [n, d]);                                              // … all of one length
const tr = (line, s) => line.map(([n, d, v]) => v === undefined ? [up(n, s), d] : [up(n, s), d, v]);
/** a hairpin over a line, with the bar's own weight in it */
const dyn = (line, v0, v1 = v0) => { const T = sum(line); let b = 0; return line.map(([n, d]) => {
  const v = v0 + (v1 - v0) * b / T, on = Math.abs(b % 4) < 1e-6 ? 1 : Math.abs(b % 1) < 1e-6 ? .92 : .8; b += d; return [n, d, v2(v * on)]; }); };
/** a chained line → pinned events (hold: how much of each note is held) */
const pin = (line, at, v0 = .6, v1 = v0, hold = .96) => { const T = sum(line); let b = 0; return line.map(([n, d, v]) => {
  const e = [r4(at + b), n, v2(v ?? v0 + (v1 - v0) * b / T), r4(d * hold)]; b += d; return e; }); };

const A = 0, E1 = N(8), A2 = N(12), E2 = N(20), B = N(24), C = N(28), D = N(34), TREM = N(36), Z = N(37), LAST = N(39), END = N(40);

const P = { glassharp: [], harpcolumn: [], kalimba: [], musicbox: [], staircase: [], theremin: [], bowwheel: [], organ: [], bass: [], tonguedrum: [], dulcimer: [], handbells: [] };
const put = (k, ev) => P[k].push(...ev);

// ---- HIS TUNE (the flute's octave; the first violin is an octave above) ----------------------------
const TUNE = [...q('E5 D#5 E5 D#5 E5'), ['A4', 3], ...q('E5 D#5 E5 D#5 E5'), ['A4', 3],
              ...q('E5 D#5 E5 F5 | D5 C#5 D5 E5 | C5 B4 C5 D5'), ['B4', 4]];                 // 32 beats
const RISE = [...q('A4 G#4 A4 B4 C5'), ['E5', 3]];                                          // B: 8 beats
// the second violin under it (at pitch: E5's sixth; then, as he writes it, the tune itself an octave down)
const SECOND = [...q('C6 B5 C6 B5 C6'), ['F5', 3], ...q('C6 B5 C6 B5 C6'), ['F#5', 3]];
// the cello
const CELLO = [['A3', 4], ['A3', 4], ['A3', 4], ['A3', 4], ['A3', 3], ['G#3', 1], ['G3', 3], ['E3', 1], ['A3', 3], ['D3', 1], ['E3', 4]];

// ---- THE DESCENTS: one voice of broken diminished sevenths in sixteenths. The other two are the same line a
// sixth (9 semitones) and an octave and a tritone (18) below it, exactly. Fifteen beats: it starts on the second
const SINK = L(`E7 C#7 A#6 C#7  A6 C7 D#7 C7  D7 B6 G#6 B6 | G6 A#6 C#7 A#6  C7 A6 F#6 A6  F6 G#6 B6 G#6  A#6 G6 E6 G6 |
                D#6 F#6 A6 F#6  G#6 F6 D6 F6  C#6 E6 G6 E6  F#6 D#6 C6 D#6 |`);
const down = s => SINK.map(n => up(n, s));
const run = (notes, last = .25) => notes.map((n, i) => [n, i === notes.length - 1 ? last : .25]);
// its fourth bar: E7 the first time (into A minor), A7 the second (into D minor)
const OUT1 = [L('B5 D6 F6 D6 E6 C#6 A#5 C#6 A#5 C#6 E6 C#6 B5 D6 E6'), L('D5 F5 G#5 F5 G5 E5 C#5 E5 C#5 E5 G5 E5 D5 E5 G#5'), L('F4 G#4 B4 G#4 A#4 G4 E4 G4 E4 G4 A#4 G4 E4 G#4 B4')];
const OUT2 = [L('B5 D6 F6 D6 E6 D6 A#5 D6 A#5 D6 E6 D6 A5 C#6 E6'), L('D5 F5 G#5 F5 G5 E5 D5 E5 D5 E5 G5 E5 C#5 E5 G5'), L('F4 G#4 B4 G#4 A#4 G4 E4 G4 E4 G4 A#4 G4 E4 G4 A4')];
// (all of it an octave down here: a belt sings lower than a piano sparkles)
const voice = (i, out, v0, v1) => dyn(run([...down([0, -9, -18][i]), ...out[i]].map(n => up(n, -12)), .5), v0, v1);          // 15 beats

// ---- THE LAST DESCENT: chromatic, sixteenths, two bars (his right hand C#7 to D5; left hand; second piano)
const half = (a, b) => Array.from({ length: num(a) - num(b) + 1 }, (_, i) => name(num(a) - i));
const GO_R = ['C#7', ...half('E7', 'D6')], GO_R2 = GO_R.map(n => up(n, -12));                // 16 + 16
const GO_L = ['E6', ...half('G6', 'F5')], GO_L2 = GO_L.map(n => up(n, -12));
const GO_P = [...L('A5 A#5 A5 G#5 G5 F#5 F5 E5 D#5 D5 C#5 C5 B4 A#4 B4 G#4')], GO_P2 = GO_P.map(n => up(n, -12));
const shake = (a, b, v) => Array.from({ length: 16 }, (_, i) => [i % 2 ? b : a, .25, v2(v * (.55 + .45 * Math.sin(Math.PI * (i + .5) / 16)) * (i % 2 ? .86 : 1))]);   // < >

const sway = (a, b, v) => Array.from({ length: 8 }, (_, i) => [i % 2 ? b : a, .5, v2(v * (.55 + .45 * Math.sin(Math.PI * (i + .5) / 8)) * (i % 2 ? .86 : 1))]);
const half8 = notes => notes.filter((_, i) => i % 2 === 0).map(n => [n, .5]);                 // (the second piano's line, every other note: a heavy ball is slower)

// (a sixteenth line on the low voice: every other note, held twice as long; its last note is already long)
const slow = line => line.slice(0, -1).filter((_, i) => i % 2 === 0).map(([n, , v]) => [n, .5, v]).concat([line.at(-1)]);
const lean = line => [[line[0][0], .5, line[0][2]], [line[2][0], .5, line[2][2]], ...line.slice(4)];                          // (the middle voice eases into the second descent: its first beat in eighths)

// ---- THE BELT ------------------------------------------------------------------------------------
const swellA = (line, v) => [...dyn(line.slice(0, 6), v, v * .9), ...dyn(line.slice(6, 12), v * 1.02, v * .92), ...dyn(line.slice(12, 24), v * 1.12, v * .9), ...dyn(line.slice(24), v * .85)];
const hold = (l, d) => [...l.slice(0, -1), [l.at(-1)[0], l.at(-1)[1] + d, l.at(-1)[2]]];     // the last note rings on into the rest
const lead = [
  ...hold(swellA(TUNE, .74), 1), ...voice(0, OUT1, .4, .28),                               // A, first descent
  ...hold(swellA(tr(TUNE, 12), .8), 1), ...voice(0, OUT2, .38, .3),                          // A2, second
  ...dyn(tr(RISE, 12), .84, .92), ...dyn(tr(RISE, 12), .92, 1),                             // B: the light
  ...[1, .92].flatMap(k => [['E6', 3, v2(.72 * k)], ['E6', 1, v2(.6 * k)], ['E6', 3, v2(.68 * k)], ['E6', 1, v2(.6 * k)],   // C: the violins' high E,
    ['E6', 1, v2(.8 * k)], ['D6', 1, v2(.72 * k)], ['C6', 1, v2(.7 * k)], ['B5', 1, v2(.62 * k)]]),                          //    then the tops of the four chords
  ...dyn(run(GO_R), .42, .33), ...dyn(run(GO_R2), .32, .24),                                      // D: two octaves and a seventh, falling
  ...shake('C#5', 'D5', .32),
  ['C#5', 4, .36], ['A4', 4, .32], ['A5', 4, .52],                                           // Z: home, and out
];
const alto = [
  ...dyn(tr(SECOND, -12), .42, .4), ...hold(dyn(tr(TUNE.slice(12), -12), .42, .34), 1), ...voice(1, OUT1, .3, .22),
  ...dyn(SECOND, .46, .44), ...hold(dyn(TUNE.slice(12), .5, .4), 1), ...lean(voice(1, OUT2, .3, .24)),
  ...[.56, .64].flatMap(v => dyn([...q('F5 E5 F5 G#5 A5'), ['C6', 3]], v, v * 1.08)),
  ...[1, .9].flatMap(k => [['G5', 3, v2(.5 * k)], ['G#5', 1, v2(.46 * k)], ['G5', 3, v2(.48 * k)], ['G#5', 1, v2(.46 * k)], ...[['C#6', .56], ['A5', .5], ['A5', .5], ['G#5', .46]].map(([n, v]) => [n, 1, v2(v * k)])]),
  ...dyn(run(GO_L), .3, .26), ...dyn(run(GO_L2), .26, .2), ['E4', 1, .2], ['G#4', 1, .26], ['E4', 1, .24], ['G#4', 1, .16], ['E4', 4, .36], ['F#4', 4, .34], ['E4', 4, .4],
];
const bass = [
  ...hold(dyn(CELLO, .42), 16).slice(0, -1), ['E3', 20, .4],                                  // (the first descent has two voices: this ball waits, a pedal's length)
  ...hold(dyn(CELLO, .5), 1), ...slow(voice(2, OUT2, .4, .3)),
  ['D4', 4, .5], ['A3', 4, .5], ['D4', 4, .56], ['A3', 4, .58],
  ...[1, .9].flatMap(k => [['C4', 3, v2(.5 * k)], ['E4', 1, v2(.44 * k)], ['C4', 3, v2(.5 * k)], ['E4', 1, v2(.44 * k)], ['A3', 1, v2(.5 * k)], ['D3', 1, v2(.5 * k)], ['E3', 1, v2(.46 * k)], ['E4', 1, v2(.42 * k)]]),   // (viola and cello, plucked)
  ...dyn(half8([...GO_P, ...GO_P2]), .32, .24), ...sway('A3', 'A#3', .28), ['A3', 8, .36], ['A3', 4, .4],
];

// ---- THE GLASSES: his harmonica part, half a beat behind the tune, an octave up ------------------------
const sing = (at, line, v, d = .9) => put('glassharp', line.map(([b, n, k = 1]) => [r4(at + b), n, v2(v * k), d]));
const off = s => L(s).map((n, i) => [i + .5, n, i % 2 ? .86 : 1]);
const GLASS = [...off('E6 D#6 E6 D#6 E6 A5'), ...off('E6 D#6 E6 D#6 E6 A5').map(([b, n, k]) => [b + 8, n, k]),
               ...off('E6 D#6 E6 F6 | D6 C#6 D6 E6 | C6 B5 C6 D6').map(([b, n, k]) => [b + 16, n, k])];
for (const [at, v] of [[A, .5], [A2, .6]]){ sing(at, GLASS, v); sing(at + 28, [[1, 'B5'], [3, 'B5', .8]], v, 1.7); }
for (const [at, v] of [[B, .62], [B + 8, .74]]) sing(at, off('A5 G#5 A5 B5 C6 E6'), v);
for (const [at, v] of [[C, .6], [C + 4, .55], [C + 12, .56], [C + 16, .5]]) sing(at, [[2, 'E6']], v, 1.6);   // where the scale arrives
sing(D, [[1, 'E6'], [3, 'E6', .85], [5, 'E6', .8], [7, 'E6', .7]], .5, 1.5);                                // the last four drops
sing(Z, [[2, 'A5']], .36, 3); sing(LAST, [[0, 'A5'], [0, 'C#6', .85], [0, 'E6', .85]], .42, 3.4);

// ---- PIANO TWO: the water going up, six to the beat ---------------------------------------------------
// [what he wrote, what the harp's eighteen strings can hold of it]
const RIP = {
  Am: 'A3 E4 A4 C5 E5 C6', F7: 'A3 F4 A4 B4 D#5 B5', Dm: 'D4 A4 D5 F5 A5', D: 'D4 F#4 A4 D5 A5', Fm: 'F4 G#4 C5 F5 C6',
  G: 'D4 G4 B4 G4 B5', Eb: 'G4 A4 C#5 D#5 A5', E: 'E4 G#4 B4 E5 B5', B7: 'A3 A4 B4 D#5 B5', D_: 'D4 F#4 A4 D5 A5',
};
// PIANO ONE: the water coming down, ten to the beat (his last beamed notes for F7, D, Eb and a are eight or nine)
const FALL = {
  Am: 'C7 E7 C7 B6 A6 E6 | C6 A5 E5 A4', F7: 'B6 D#7 B6 A6 D#6 | B5 F5 A4', Dm: 'F6 A6 F6 E6 D6 A5 | F5 D5 A4 D4', D: 'F#6 A6 F#6 E6 D6 A5 | F#5 A4 D4',
  Fm: 'C7 F7 C7 A#6 G#6 F6 | G#5 F5 C5 G#4', G: 'B6 D7 B6 A6 G6 D6 | B5 G5 D5 G4', Eb: 'A6 C#7 A6 G6 C#6 | A5 G5 D#5 G4', E: 'B6 E7 B6 A6 G#6 E6 | G#5 E5 B4 E4',
  a: 'A6 C7 A6 E6 C6 | A5 E5 C5 A4', B7: 'A6 B6 A6 D#6 B5 | A5 D#5 B4 A4', D_: 'A6 D7 A6 F#6 D6 | F#5 D5 A4 D4', E_: 'G#6 B6 G#6 F#6 E6 B5 | G#5 E5 B4 E4',
  E7: 'F6 G#6 F6 E6 D6 A5 | F5 D5 A4 D4', Bo: 'G#6 B6 G#6 F6 D6 B5 | F5 D5 A4 D4', a2: 'A6 C7 A6 F6 E6 C6 | A5 E5 A4', a3: 'C7 E7 C7 B6 A6 E6 | C6 E5 A4',
};
const HARM = ['Am', 'F7', 'Am', 'F7', 'Am', 'Dm', 'Dm', 'Dm', 'Am', 'F7', 'Am', 'F7', 'Am', 'D', 'D', 'D',        // one per beat
              'Am', 'F7', 'Am', 'Fm', 'G', 'Eb', 'G', 'E', 'a', 'B7', 'a', 'D_', 'E_', 'E_', 'E_', 'E_'];
const HARM_R = HARM.map(h => ({ a: 'Am', E_: 'E' })[h] || h);
const ripple = (at, v) => HARM_R.forEach((h, i) => put('harpcolumn', L(RIP[h]).map((n, j) => [r4(at + i + j / 6), n, v2(v * (j ? .72 + .04 * j : 1) * (i % 4 ? .92 : 1)), 1])));
ripple(A, .42); ripple(A2, .5);

/** the falls: the music box has the top of each (its first note is the tune's own beat; a pin cannot come round again
    to the same tine for 2.6 s, so the comb keeps three notes of the turn), `tail` the rest. Where the harmony moves to
    the fourth (sf in the score) the falls run down the STAIRCASE instead, five steps to the beat, each from one step
    lower: his three equal falls, made into one long one */
const KAL = new Set(L('E4 F4 G4 A4 B4 C5 D5 E5 F5 G5 A5 B5 C6 D6 E6'));                       // a kalimba is tuned to a scale: this one, his glissando
const GRAND = new Set(L('A2 C4 E4 G4 G#4 A4 B4 C5 C#5 D5 E5 F5 G5 G#5 A5 B5 C6 C#6 D6 E6'));      // (twenty strings)
const COMB = { Am: 'E7 . B6 A6', F7: 'D#7 . A6 .', Fm: 'F7 . A#6 G#6', G: 'D7 . . G6', Eb: 'C#7 . G6 .', E: 'E7 . A6 G#6', a: 'C7 . E6 .', B7: 'B6 . D#6 .', D_: 'D7 . F#6 .', E_: 'B6 . F#6 .',
               E7: 'G#6 . E6 .', Bo: 'B6 . F6 .', a2: 'C7 . . E6', Dm: 'A6 . E6 .' };
const STAIR = { Dm: 'A6 F6 D6 A5 F5 D5 A4 D4', D: 'A6 F#6 D6 A5 F#5 D5 A4 D4', a3: 'C7 A6 E6 C6 A5 E5 A4 D4' };
const fall = (at, h, v, tail, stairs = -1) => { const [hi, lo] = FALL[h].split('|').map(s => L(s)), n = hi.length + lo.length;
  if (stairs >= 0) return put('staircase', L(STAIR[h]).slice(stairs, stairs + 5).map((x, i) => [r4(at + i / 5), x, v2(v * (1.15 - .05 * i)), .5]));
  put('musicbox', L(COMB[h]).map((x, i) => [r4(at + (i + 1) / n), x, v2(v * (1 - .04 * i)), .5]).filter(e => e[1] !== '.'));
  put(tail, [...hi.slice(5), ...lo].map((x, i) => [r4(at + (i + 5) / n), x, v2(v * (.82 - .035 * i)), .5]).filter(e => (tail === 'kalimba' ? KAL : GRAND).has(e[1]))); };
const falls = (at, v, tail) => HARM.forEach((h, i) => fall(at + i, h, v * (i >= 28 ? [1, .85, .7, .55][i - 28] : i % 4 ? .92 : 1), tail, h === 'Dm' || h === 'D' ? i % 4 - 1 : -1));
falls(A, .4, 'kalimba'); falls(A2, .46, 'dulcimer');

// B: D minor and its shadows over D, then A minor. Two falls to each side of the bar, the stairs on the long note
for (const [at, v] of [[B, .5], [B + 8, .6]]){
  ['Dm', 'E7', 'Dm', 'Bo', 'a2'].forEach((h, i) => fall(at + i, h, v, 'kalimba'));
  [5, 6, 7].forEach((b, i) => fall(at + b, 'a3', v * (1 - .1 * i), 'kalimba', i));
  ['D4 A4 F5 A5', 'D4 G#4 E5 B4', 'D4 A4 F5 A5', 'D4 B4 F5 B5'].forEach((s, i) => put('harpcolumn', L(s).map((n, j) => [r4(at + i + j / 4), n, v2(v * (j ? .8 : 1)), 1.2])));
  ['A3 E4 A4 C5 E5 C6', 'A4 C5 E5 C6 A4 E5', 'A4 C5 E5 C6 A4 E5', 'A4 C5 E5 C6 A4 E5'].forEach((s, i) => put('harpcolumn', L(s).map((n, j) => [r4(at + 4 + i + j / 6), n, v2(v * (j ? .8 : 1) * (1 - .06 * i)), 1.2])));
}

// ---- C: THE WHALE ---------------------------------------------------------------------------------
const GLISS = L('E4 F4 G4 A4 B4 C5 D5 E5 F5 G5 A5 B5 C6 D6');
/** eight notes to the beat, up: four on the harp, two on the kalimba, two on the music box */
const surge = (at, s, v) => { const [lo, hi] = s.split('|').map(x => L(x)); put('harpcolumn', lo.map((n, j) => [r4(at + j / 8), n, v2(v * (.8 + .04 * j)), 1.5])); hi.forEach((n, j) => { if (j > 1 || KAL.has(n)) put(j > 1 ? 'musicbox' : 'kalimba', [[r4(at + (j + 4) / 8), n, v2(v * (.96 - .05 * j)), 1]]); }); };
const roll = (at, s, v, d) => put('dulcimer', L(s).map((n, j) => [r4(at + .03 * j), n, v2(v * (1 - .04 * j)), d]));
for (const [c, k] of [[C, 1], [C + 12, .88]]){
  for (const o of [0, 4]){ const at = c + o, w = k * (o ? .94 : 1);
    roll(at, 'C4 E4 G4 C5 E5 G5 C6 E6', .56 * w, 2.9);
    put('kalimba', GLISS.map((n, j) => [r4(at + .5 + 1.5 * j / 14), n, v2(w * (.34 + .02 * j)), .8])); put('kalimba', [[at + 2, 'E6', v2(.6 * w), 1]]);
    roll(at + 3, 'E4 G#4 B4 E5 G#5 B5 E6', .46 * w, .95); surge(at + 3, 'E4 G#4 B4 E5 | B5 E6 G#6 B6', .5 * w); }
  const F = [['A4 C#5 E5 A5 | C#6 E6 A6 C#7', 'E6 A5 C#6', 'A4 C#5 E5', 'A5'], ['D4 F#4 A4 D5 | D6 F#6 A6 D7', 'D6 D5 A5', 'A4 D5', 'D5'],
             ['E4 A4 C5 E5 | C6 E6 A6 C7', 'C6 E5 A5', 'E4 A4 C5', 'E5'], ['E4 G#4 B4 E5 | B5 E6 G#6 B6', 'B5 E5 G#5', 'E4 G#4 B4', 'E5']];
  F.forEach(([s, hi, lo, bell], i) => { const at = c + 8 + i, w = k * (1 - .06 * i);
    surge(at, s, .62 * w); roll(at, hi, .58 * w, .9); roll(at + .5, lo, .46 * w, .6); put('handbells', [[at + .5, bell, v2(.5 * w), 1.4]]); });
}

// ---- THE THEREMIN: the flute. The tune in A2, the light the second time, and the whale's own call -----------
put('theremin', pin([...TUNE.slice(0, 5), ['A4', 2.5]], A2, .6, .55, 1)); put('theremin', pin([...TUNE.slice(6, 11), ['A4', 2.5]], A2 + 8, .62, .56, 1));
put('theremin', pin([...TUNE.slice(12, 24), ['B4', 3.6]], A2 + 16, .72, .54, 1));
put('theremin', pin([...RISE.slice(0, 5), ['E5', 2.5]], B + 8, .7, .84, 1));
for (const [c, k] of [[C, 1], [C + 12, .86]]){
  for (const o of [0, 4]) put('theremin', [[c + o, 'C4', v2(.95 * k), 3], [c + o + 3, 'E4', v2(.86 * k), 1]]);
  put('theremin', [[c + 8, 'A4', v2(.9 * k), 1], [c + 9, 'D4', v2(.84 * k), 1], [c + 10, 'E4', v2(.8 * k), 1.5]]); }

// ---- THE STRINGS, muted (viola and cello; twelve strings on the wheel) -----------------------------------
const bow = (at, line, v0, v1 = v0) => put('bowwheel', pin(line, at, v0, v1, .97));
const VIOLA = [...q('E4 F4 E4 F4 E4'), ['F4', 3], ...q('E4 F4 E4 F4 E4'), ['F#4', 3], ...q('E4 D#4 E4 F4 | D4 C#4 D4 E4 | C4 B3 C4 D4'), ['B3', 4]];
const VC = [['A3', 3.8], ['A3', 3.8], ['A3', 3.8], ['A3', 3.8], ['A3', 3], ['G#3', 1], ['G3', 3], ['E3', 1], ['A3', 3], ['F#4', 1], ['E3', 4]];
const vc = (at, v, i0 = 0) => { let b = 0; VC.forEach(([n, d], i) => { if (i >= i0) put('bowwheel', [[r4(at + b), n, v, d * .97]]); b += i < 4 ? 4 : d; }); };
vc(A, .34, 1); bow(A + 8, VIOLA.slice(6), .3, .4);
vc(A2, .46); bow(A2, VIOLA, .44, .5);
// the pedals: E in long bows, then A
put('bowwheel', [0, 4, 8].map((b, i) => [E1 + b, 'E3', v2(.44 - .03 * i), 3.8])); put('bowwheel', [[E1 + 12, 'E3', .4, 2]]);
put('bowwheel', [0, 4, 8, 12].flatMap((b, i) => [[E2 + b, 'A3', v2(.56 - .03 * i), 3.8]]));
for (const [at, v] of [[B, .5], [B + 8, .62]]){ bow(at, [['D4', 4], ['A3', 4]], v); bow(at, [...q('F4 E4 F4 F4'), ['E4', 4]], v * .9, v); bow(at + 4, [['C4', 4]], v * .85); }
for (const [c, k] of [[C, 1], [C + 12, .88]]) for (const o of [0, 4]) put('bowwheel', [[c + o, 'G3', v2(.42 * k), 2.8], [c + o, 'E4', v2(.36 * k), 3.9], [c + o + 3, 'B3', v2(.4 * k), .95]]);
put('bowwheel', [[TREM, 'A3', .4, 3.8], [TREM, 'E3', .36, 3.8], [Z, 'A3', .36, 4.6], [Z + 5, 'A3', .3, 2.8], [LAST, 'A3', .34, 3.6], [LAST, 'E4', .3, 3.6], [LAST, 'C#4', .3, 3.6]]);

// ---- THE LIGHT ORGAN: far voices, only where the water opens ----------------------------------------------
const oc = (at, s, v, d, t = '|choir') => put('organ', L(s).map((n, i) => [r4(at), n + t, v2(v * (1 - .04 * i)), d]));
[['A3 E4 C5', 4], ['A3 F4 D5', 4], ['A3 E4 C5', 4], ['A3 F#4 D5', 4], ['A3 C5 E5', 3], ['G#3 C5 F5', 1], ['G3 B4 D5', 3], ['G#3 B4 E5', 1], ['A3 E4 C5', 3], ['F#4 A4 D5', 1], ['E4 G#4 B4', 4]]
  .reduce((b, [s, d], i) => { oc(A2 + b, s, .3 + .012 * i, d - .1); return b + d; }, 0);
for (const [at, v] of [[B, .4], [B + 8, .5]]){ oc(at, 'D3 A3 F4 A4', v, 3.9); oc(at + 4, 'A3 E4 A4 C5', v * 1.04, 3.8); }
for (const [c, k] of [[C, 1], [C + 12, .86]]){
  for (const o of [0, 4]){ oc(c + o, 'C3 G3 E4 G4 C5', .56 * k, 2.9); oc(c + o + 3, 'E3 B3 E4 G#4 B4', .5 * k, .95); }
  ['A3 E4 A4 C#5', 'D3 A3 F#4 A4', 'E3 A3 E4 C5', 'E3 B3 E4 G#4'].forEach((s, i) => oc(c + 8 + i, s, .5 * k * (1 - .04 * i), .95)); }
oc(Z, 'A3 E4 A4 C#5', .3, 3.9); oc(Z + 4, 'A3 F#4 A4 C#5', .3, 3.9); oc(LAST, 'A3 E4 A4 C#5', .32, 3.5);

// ---- THE STRING BASS: the floor of the sea ---------------------------------------------------------------
const deepb = (at, l, v) => put('bass', l.map(([b, n, k = 1]) => [r4(at + b), n, v2(v * k)]));
deepb(A, [[16, 'A2'], [19, 'G#2', .8], [20, 'G2'], [23, 'E2', .85], [24, 'A2'], [27, 'D2', .85], [28, 'E2']], .4);
deepb(E1, [[0, 'E2'], [4, 'E2', .9], [8, 'E2', .85], [12, 'E2', .8]], .44);
deepb(A2, [[0, 'A2'], [4, 'A2', .7], [5, 'D2'], [8, 'A2'], [12, 'A2', .7], [13, 'D2'], [16, 'A2'], [19, 'G#2', .85], [20, 'G2'], [23, 'E2', .9], [24, 'A2'], [27, 'D2', .9], [28, 'E2']], .54);
deepb(E2, [[0, 'A2'], [4, 'A2', .95], [8, 'A2', .9], [12, 'A2', .9]], .56);
for (const [at, v] of [[B, .58], [B + 8, .68]]) deepb(at, [[0, 'D2'], [2, 'D2', .6], [4, 'A2'], [6, 'A2', .6]], v);
for (const [c, v] of [[C, .8], [C + 12, .7]]) deepb(c, [[0, 'C2'], [3, 'E2', .7], [4, 'C2', .95], [7, 'E2', .7], [8, 'A2', .8], [9, 'D2', .85], [10, 'E2', .75], [11, 'E2', .6]], v);
deepb(D, [[0, 'A2'], [4, 'A2', .9], [8, 'A2', .8]], .5); deepb(Z, [[0, 'A2']], .42); deepb(LAST, [[0, 'A2']], .46);

// ---- THE TONGUE DRUM: the heartbeat: the pedals' syncopations (second violin and viola), then the last tremolo
const beat4 = (at, bars, lo, hi, v, w = v) => { for (let b = 0; b < bars; b++){ const u = v + (w - v) * b / bars;
  for (const o of [.5, 1.5, 2.5, 3.5]) put('tonguedrum', [[r4(at + 4 * b + o), lo, v2(u * .8)]]); for (const o of [1, 3]) put('tonguedrum', [[at + 4 * b + o, hi, v2(u)]]); } };
beat4(E1, 4, 'E3', 'E4', .4, .32); beat4(E2, 4, 'A2', 'A3', .5, .42);
for (const [at, v] of [[B, .4], [B + 8, .5]]) for (const [o, n] of [[0, 'D3'], [1.5, 'A3'], [2, 'D3'], [3, 'A3'], [4, 'A2'], [5.5, 'E3'], [6, 'A2'], [7, 'E3']]) put('tonguedrum', [[at + o, n, v2(v * (o % 2 ? .78 : 1))]]);
for (let i = 0; i < 32; i++) put('tonguedrum', [[r4(D + i * .25), i % 2 ? 'E3' : 'A2', v2(.34 * (i % 4 ? .8 : 1) * (1 - .012 * i))]]);
for (let i = 0; i < 16; i++) put('tonguedrum', [[r4(TREM + i * .25), i % 2 ? 'E3' : 'A2', v2(.3 * (.6 + .4 * Math.sin(Math.PI * i / 16)))]]);

// ---- Z: A MAJOR, up from the bottom ------------------------------------------------------------------------
const rise = (at, k, s, v) => { let i = 0; const l = s.split(/\s+/); for (const x of l){ if (x !== '.') put(k, [[r4(at + i * .25), x, v2(v), 2.5]]); i++; } };
rise(Z + .25, 'harpcolumn', 'E4 A4 C#5 E4 A4 C#5 E5 C#5 . . . . A4 E4', .34); rise(Z + .25, 'dulcimer', '. E4 A4 C#5 E5 A5 C#6 E6 E5 A5 C#6', .34);
put('musicbox', [[Z + 3, 'E6', .4, 1], [Z + 3.25, 'A6', .38, 1], [Z + 3.5, 'C#7', .36, 1], [Z + 3.75, 'E7', .36, 1]]);
rise(Z + 4.5, 'harpcolumn', 'A3 F#4 A4 C#5 A4 C#5 A5 C#5', .26);                                                 // (the added bar: the same air, with the guest's sixth in it)
put('dulcimer', [[LAST, 'A2', .4, 3.8], [LAST, 'E4', .34, 3.8], [LAST, 'A4', .36, 3.8], [LAST, 'C#5', .34, 3.8], [LAST, 'E5', .34, 3.8]]);
put('harpcolumn', L('A3 E4 A4 C#5 A5').map((n, i) => [r4(LAST + .06 * i), n, .36, 3])); put('musicbox', [[LAST + .5, 'C#7', .3, 1], [LAST + 1, 'E7', .3, 1], [LAST + 1.5, 'A6', .26, 1]]);

// ---- THE GUEST: the marble's own tune ------------------------------------------------------------------------
const GUEST = [['E5', 1.5], ['A5', .5], ['G#5', 1], ['E5', 1], ['F#5', 3], ['C#5', 1]];
put('handbells', pin(GUEST, Z, .84, .78, 1.05));

// (one strike per note per instant: where two lines meet on a pitch the louder one is played)
for (const k of Object.keys(P)){ const best = new Map(); for (const e of P[k]){ const id = e[0].toFixed(3) + e[1], o = best.get(id); if (!o || o[2] < e[2]) best.set(id, e); }
  P[k] = [...best.values()].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1])); }

// ---- THE FILM -------------------------------------------------------------------------------------
// the marble (the belt's gold ball) plays at 33-48, 49-61, 81-95 and 137-156; the rest of the time it hangs on its magnet
const FILM = [
  // IN: from the sea floor, straight up at the drowned window and the city round its rim: it falls through that.
  // (the app's film clock stands still at -3.421 until songTime 0, so the LAST pose here is the whole opening: it has to
  // hold the port, the pad and the magnet at once. The cut comes one frame after songTime 0)
  [-9, 'c', -4, .4, 2.6, -10.5, 8.2, -6.4, 60], [-3.43, 'g', -3.6, .8, 3, -10.5, 8.2, -6.4, 58],
  // A: the window, and down the light to the whole street; the shoal's first silver run
  [-3.42, 'c', 4, -2, 16, 0, 26, 2, 80], [2, 'g', 7, 3, 32, 0, 22, -8, 70], [7.99, 'g', 11, 9, 47, 0, 9, -20, 56],
  [8, 'c', 5.5, -1, 23.5, .5, -2.8, 17.5, 40], [15.99, 'g', -4.5, -.6, 23.5, 0, -2.7, 17.3, 40],
  [16, 'c', -19, 1.5, 25, -12.5, -.8, 14.5, 44], [19.99, 'g', -12.5, .4, 25, -12.6, -.7, 14.5, 42],
  [20, 'c', 18, 1.2, 27.5, 26.8, -3, 19.6, 46], [23.99, 'g', 22, -.2, 28.8, 26.6, -3, 19.6, 42],
  [24, 'c', 12.5, 3.5, -7.5, 20.5, 4.2, -18, 48], [27.99, 'g', 15.5, 5.5, -9.5, 20.5, 5, -18, 40],
  [28, 'c', 22, 6, 5, 33, 2, -5, 44], [30.99, 'g', 26, 4.5, 4, 33, 2.4, -5, 40],
  // E1: the marble lets go of its magnet, and sinks
  [31, 'c', 9, 9, .5, 3, 10.5, -9, 46], [33, 'g', 8, 7, .5, 2.6, 7, -9, 46], [39.99, 'g', -4, 6.8, 1.5, .6, 6.2, -8.8, 42],
  [40, 'c', 26.2, 2.2, 12.2, 17, -.4, 0, 50], [47.99, 'g', 22.8, 3.2, 14, 15.6, -.4, -1, 48],
  // A2: the tune an octave up; the light comes back over the sand
  [48, 'c', 5, 31, 32, 0, -3, -4, 52], [52.99, 'g', -5, 19, 39, 0, 0, -6, 54],
  [53, 'c', -19, 5.8, -4.5, -32, 1.4, -8, 48], [56.49, 'g', -22, 3, -10, -30.6, 0, -7.2, 52],
  [56.5, 'c', -4, 6, -1, 2.6, 8, -9, 48], [63.99, 'g', 6, 8.5, 1, 1.5, 9.4, -9, 46],
  [64, 'c', -7, -1.5, 13.5, 0, -1.2, 5, 48], [71.99, 'g', 4.5, -1, 14, 0, -.6, 5, 46],
  [72, 'c', 6, 3.5, 25, 13.5, -2, 14, 46], [79.99, 'g', 13, 3, 27, 13, -2.2, 14, 44],
  // E2: down again, darker
  [80, 'c', 1.5, 13.5, 1, 1.5, 9, -9, 50], [88, 'g', -3, 5, 0, .5, 6, -8.6, 44],
  [88.01, 'c', 12, 14, -29, 0, 5.4, -6, 50], [91.99, 'g', 6, 9.5, -28, 0, 5.8, -7, 50],
  [92, 'c', -20.6, 2.6, 14, -24.6, -.2, 3, 58], [95.99, 'g', -18.6, .6, 13.4, -24.2, -.2, 3, 54],
  // B: the light
  [96, 'c', 0, -3, 30, 0, 24, -14, 72], [100.99, 'g', 0, 8, 22, 0, 30, -16, 74],
  [101, 'c', -28, 1, -3.2, -33.6, 2.4, -10, 64], [103.99, 'g', -24.4, 2, -3.6, -31, .5, -7.8, 60],
  [104, 'c', -6, 23, -20, -28, 26.6, -45, 48], [111.99, 'g', -15, 19.4, -27, -30, 27.6, -46, 56],
  // C: THE WHALE
  [112, 'c', -4.5, -1.6, 11.5, .5, 0, 5, 52], [115.99, 'g', -3, -2.4, 13, 4, 6, -4, 56],
  [116, 'c', -16, 17, -18, 14, 31, -70, 52], [119.99, 'g', -13, 23, -26, 1, 30, -50, 56],
  [120, 'c', 28, 31, -40, 14, 30, -58, 50], [122.4, 'g', 13, 29, -26, 3, 28.4, -34, 50], [123.99, 'g', 9, 31, -11, -1, 31, -25, 52],
  [124, 'c', 33, 12, 46, -4, 22, -22, 62], [127.99, 'g', 21, 5, 44, -4, 22, -14, 66],
  [128, 'c', 10, 2, 20, -4, 40, -10, 76], [131.99, 'g', 4, 4, 14, -4, 40, 4, 78],
  [132, 'c', 12, 3, -1, 0, 30, 40, 74], [135.99, 'g', 9, 8, 1, 2, 38, 60, 70],
  // D: it is gone; everything it stirred up comes down
  [136, 'c', 10, 13, 2, 2, 11, -9, 50], [138, 'g', 8, 10, 1, 2.6, 7.4, -9, 46], [143.99, 'g', -4, 4, 1, .8, 6.4, -8.8, 44],
  [144, 'c', 26, 5, 12, 20.5, -.6, 5.5, 44], [147.99, 'g', 24, 3, 14, 20.5, -.4, 5.5, 42],
  // Z: the guest, on the bells: each lights a letter on the dead station's roof
  [148, 'c', -28.5, -1.6, 28.5, -22.4, 1.2, 0, 46], [151.99, 'g', -26.4, -.8, 31, -21, 3.4, 0, 44],
  [152, 'c', 3, 20, -24, -12, 37.5, -106, 50], [155.89, 'g', 0, 23, -37, -12, 38, -106, 44],
  // OUT: its last note, its magnet, and the drain
  [155.9, 'c', 7.6, 9, 2, 1.5, 7, -8.6, 46], [157.35, 'g', 7, 9.4, 1, 1.5, 9.8, -8.4, 46], [158, 'g', 6.6, 8.6, .6, 1.5, 8.2, -7.8, 46], [158.5, 'g', 6, 6.4, .2, 1.5, 4.4, -7, 46],
  [159, 'g', 5.2, 3.2, -.6, 1.5, -1.4, -6.3, 46], [159.5, 'g', 4.5, .8, -1.4, 1.5, -5, -5.9, 46], [162, 'g', 2.7, -2.7, -3.4, 1.5, -5.5, -5.85, 40],
];

export default {
  label: 'Aquarium', sub: 'Saint-Saëns, 1886 · the street has flooded',
  album: { n: 6, note: 'A4' },
  bpm: 78.95, barBeats: 4,
  scale: ['A', 'B', 'C', 'D', 'E', 'F', 'G#'],
  room: 'aquarium',
  // the balance (audio only), measured machine by machine and section by section: the tune, then its glass echo,
  // then the water; the water steps back whenever somebody sings
  mix: {
    harpcolumn: [[0, .85], [B, .75], [C, .9], [Z, 1]],
    dulcimer: [[A2, .8], [C, .95], [Z, .85]],
    musicbox: [[0, .68], [A2, .6], [B, .55], [C, .8], [D, .8]],
    kalimba: [[0, .36], [B, .3], [C, .6]],
    staircase: [[0, .55], [A2, .55], [B, .45]],
    theremin: [[A2, .7], [B, .7], [C, 1]],
    organ: [[A2, .6], [B, .6], [C, .9], [D, .7], [Z, .5]],
    bowwheel: [[0, .85], [E1, 1], [A2, .75], [E2, 1], [B, .9], [Z, .7]],
    tonguedrum: [[E1, .8], [E2, .8], [B, .7], [D, .55], [TREM, .5]],
    glassharp: [[0, .95], [E1, 1], [B, .85], [C, .85], [D, .9], [LAST, .7]],
  },
  master: { near: .25, trim: .55, gain: [[0, .6], [A2, .8], [E2, 0], [B, 1], [C, 0], [C + 12, -.6], [D, 0], [TREM, -.5], [Z, .3], [LAST, -1], [END, -2]] },
  film: FILM, filmCarry: true,
  // the stage, by hand: tall things at the back, the glasses front and centre, a clear aisle from the lens to the
  // belt and nothing over the marble's pad and drain (they are on the belt's near side, x −8 … 2, z −7 … −5)
  stage: {
    belt: [0, -12, 0], organ: [-20, -19, .3], bowwheel: [20.5, -18, -.35], staircase: [-32, -8, .85, 3], musicbox: [33.5, -5, -.9, 3],
    bass: [-24, 3.5, .45], tonguedrum: [20.5, 5.5, -.3, 1], theremin: [0, 5, 0], harpcolumn: [-12.5, 14.5, .3], dulcimer: [13.5, 14, -.35],
    kalimba: [27, 20, -.5], handbells: [-25, 20, .25], glassharp: [0, 17.5, 0],
  },
  // what the room reads (cues.world: rooms/aquarium-score.js): [from, to], [at, …] or [[beat, value], …] in beats
  world: {
    light: [[-3, .62], [0, .72], [8, .74], [16, .82], [32, .66], [40, .50], [47, .52], [49, .86], [64, .92], [80, .66], [88, .50], [95, .56], [98, 1], [110, 1.02], [116, .92], [136, .92], [140, .74], [144, .50], [148, .60], [156, 1.05], [160, .95], [161.6, .62]],
    glass: P.glassharp.map(([b, n, v, d]) => [b, n, v, d]),
    // the shoal: [beat, how long, +1 up | −1 down, how bright]
    runs: [[5, 3.2, -1, .8], [13, 3.2, -1, .8], [33, 14.5, -1, .55], [53, 3.2, -1, .95], [61, 3.2, -1, .95], [81, 14.5, -1, .6], [101, 3.2, -1, .6], [109, 3.2, -1, .5],
           [112.5, 1.6, 1, .8], [116.5, 1.6, 1, .8], [120, 4, 1, .7], [124.5, 1.6, 1, .8], [128.5, 1.6, 1, .8], [132, 4, 1, .7], [136, 8, -1, .8], [148, 7, 1, .5]],
    // the whale's nose is over the belt at whale[0] + whalePass; its lids
    whalePass: 12, eye: [[108, .55], [117, .7], [119, 1], [122.4, 1], [122.8, .0], [123.1, .0], [123.8, 1], [130, .85], [136, .6]],
    guestNotes: [[148, 'E5'], [149.5, 'A5'], [150, 'G#5'], [151, 'E5'], [152, 'F#5'], [155, 'C#5']],
    drain: [1.5, -5.9],
    sections: [[A, 'tune'], [E1, 'sink'], [A2, 'tune2'], [E2, 'sink2'], [B, 'light'], [C, 'whale'], [D, 'leaving'], [TREM, 'tremble'], [Z, 'air'], [LAST, 'last']],
    whale: [C, C + 24], call: [C, C + 4, C + 12, C + 16], gliss: [C + .5, C + 4.5, C + 12.5, C + 16.5], surge: [C + 3, C + 7, C + 8, C + 9, C + 10, C + 11, C + 15, C + 19, C + 20, C + 21, C + 22, C + 23],
    stairs: [A + 5, A + 13, A2 + 5, A2 + 13, B + 5, B + 13], guest: [Z, LAST],
  },
  melody: lead, alto, bass,
  parts: P,
};
export const _form = { A, E1, A2, E2, B, C, C2: C + 12, D, TREM, Z, GUEST: Z, LAST, END, HARM };
