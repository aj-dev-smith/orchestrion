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
// (the tune has one shape over its 32 beats: said, said again a little warmer, the crest on the F (19), and down. His sf is on the long As)
const arch = (line, pts) => { let b = 0; return line.map(([n, d]) => { let i = 1; while (i < pts.length - 1 && pts[i][0] < b) i++; const [x0, v0] = pts[i - 1], [x1, v1] = pts[i], u = Math.max(0, Math.min(1, (b - x0) / (x1 - x0)));
  const w = Math.abs(b % 4) < 1e-6 || d >= 3 ? 1 : Math.abs(b % 1) < 1e-6 ? .96 : .9; b += d; return [n, d, v2((v0 + (v1 - v0) * u) * w)]; }); };
const WATER = [[0, .85], [5, 1], [8, .9], [13, 1.08], [16, 1], [19, 1.15], [24, 1], [28, .9], [32, .84]];           // (and the two pianos under it have the same shape, a little of it)
const tide = b => { let i = 1; while (i < WATER.length - 1 && WATER[i][0] < b) i++; const [x0, v0] = WATER[i - 1], [x1, v1] = WATER[i]; return v0 + (v1 - v0) * Math.max(0, Math.min(1, (b - x0) / (x1 - x0))); };
const swellA2 = line => arch(line, [[0, .72], [5, .84], [8, .76], [13, .92], [16, .92], [19, 1], [24, .90], [28, .72]]);       // (an octave up, and the crest is really the top)
const sinking = l => l.map(([n, d, v], i) => [n, d, i % 4 ? v : v2(v * 1.15)]);                 // (the first of each four carries the half step)
const swellA = (line, k) => arch(line, [[0, .66], [5, .76], [8, .70], [13, .82], [16, .80], [19, .95], [24, .76], [28, .66]].map(([b, v]) => [b, v * k]));
const hold = (l, d) => [...l.slice(0, -1), [l.at(-1)[0], l.at(-1)[1] + d, l.at(-1)[2]]];     // the last note rings on into the rest
const lead = [
  ...hold(swellA(TUNE, 1), 1), ...sinking(voice(0, OUT1, .5, .36)),                               // A, first descent
  ...hold(swellA2(tr(TUNE, 12)), 1), ...voice(0, OUT2, .52, .4),                          // A2, second
  ...dyn(tr(RISE, 12), .84, .92), ...dyn(tr(RISE, 12), .92, 1),                             // B: the light
  ...[.86, 1.06].flatMap(k => [['E6', 3, v2(.72 * k)], ['E6', 1, v2(.6 * k)], ['E6', 3, v2(.68 * k)], ['E6', 1, v2(.6 * k)],   // C: the violins' high E,
    ['E6', 1, v2(.8 * k)], ['D6', 1, v2(.72 * k)], ['C6', 1, v2(.7 * k)], ['B5', 1, v2(.62 * k)]]),                          //    then the tops of the four chords
  ...dyn(run(GO_R), .62, .56), ...dyn(run(GO_R2), .55, .42),                                      // D: two octaves and a seventh, falling
  ...shake('C#5', 'D5', .44),
  ['C#5', 4, .36], ['A4', 4, .2], ['A5', 4, .34],                                           // Z: home, and out
];
const alto = [
  ...dyn(tr(SECOND, -12), .34, .34), ...hold(dyn(tr(TUNE.slice(12), -12), .38, .32), 1), ...voice(1, OUT1, .3, .22),
  ...dyn(SECOND, .46, .44), ...hold(dyn(TUNE.slice(12), .32, .26), 1), ...lean(voice(1, OUT2, .38, .3)),
  ...[.56, .64].flatMap(v => dyn([...q('F5 E5 F5 G#5 A5'), ['C6', 3]], v, v * 1.08)),
  ...[.88, 1.04].flatMap(k => [['G5', 3, v2(.5 * k)], ['G#5', 1, v2(.46 * k)], ['G5', 3, v2(.48 * k)], ['G#5', 1, v2(.46 * k)], ...[['C#6', .56], ['A5', .5], ['A5', .5], ['G#5', .46]].map(([n, v]) => [n, 1, v2(v * k)])]),
  ...dyn(run(GO_L), .3, .26), ...dyn(run(GO_L2), .26, .2), ['E4', 1, .2], ['G#4', 1, .26], ['E4', 1, .24], ['G#4', 1, .16], ['E4', 4, .36], ['F#4', 4, .18], ['E4', 4, .28],
];
const bass = [
  ...dyn(CELLO, .32).map(([n, d, v], i) => [n, d, i < 4 ? v : v2(v * .69)]).slice(0, -1), ['E3', 20, .3],                                  // (the first descent has two voices: this ball waits, a pedal's length)
  ...hold(dyn(CELLO, .28), 1), ...slow(voice(2, OUT2, .22, .17)),
  ['D4', 4, .24], ['A3', 4, .3], ['D4', 4, .28], ['A3', 4, .36],
  ...[.9, 1].flatMap(k => [['C4', 3, v2(.36 * k)], ['E4', 1, v2(.32 * k)], ['C4', 3, v2(.36 * k)], ['E4', 1, v2(.32 * k)], ['A3', 1, v2(.36 * k)], ['D3', 1, v2(.36 * k)], ['E3', 1, v2(.34 * k)], ['E4', 1, v2(.32 * k)]]),   // (viola and cello, plucked)
  ...dyn(half8([...GO_P, ...GO_P2]), .17, .11), ...sway('A3', 'A#3', .18), ['A3', 8, .3], ['A3', 4, .24],
];

// ---- THE GLASSES: his harmonica part, half a beat behind the tune, an octave up ------------------------
const sing = (at, line, v, d = .9) => put('glassharp', line.map(([b, n, k = 1]) => [r4(at + b), n, v2(v * k), d]));
const off = s => L(s).map((n, i) => [i + .5, n, i % 2 ? .86 : 1]);
const GLASS = [...off('E6 D#6 E6 D#6 E6 A5'), ...off('E6 D#6 E6 D#6 E6 A5').map(([b, n, k]) => [b + 8, n, k]),
               ...off('E6 D#6 E6 F6 | D6 C#6 D6 E6 | C6 B5 C6 D6').map(([b, n, k]) => [b + 16, n, k])];
// (the second time the belt sings in their octave: they only touch the note and leave it, but for the long ones)
for (const [at, v] of [[A, .5], [A2, .46]]){ if (at === A) sing(at, GLASS, v); else GLASS.forEach(g => sing(at, [g], v, g[0] === 5.5 || g[0] === 13.5 ? 1.8 : .45)); sing(at + 28, [[1, 'B5'], [3, 'B5', .8]], v, 1.7); }
for (const [at, v] of [[B, .62], [B + 8, .74]]) sing(at, off('A5 G#5 A5 B5 C6 E6'), v);
for (const [at, v] of [[C, .48], [C + 4, .52], [C + 12, .58], [C + 16, .64]]) sing(at, [[0, 'E6']], v, 3.9);          // the violins' high E, tied over both bars: the roof of the whole thing
sing(E1 + 14, [[0, 'E6']], .4, 1.9);                                                                        // …and the first violin's leap out of the first descent
sing(D, [[1, 'E6'], [3, 'E6', .85], [5, 'E6', .8], [7, 'E6', .7]], .5, 1.5);                                // the last four drops
sing(Z, [[2, 'A5']], .36, 3); sing(LAST, [[0, 'A5'], [0, 'C#6', .85], [0, 'E6', .85]], .48, 3.4);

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
const SF = { 5: 1.3, 6: .9, 7: .72, 13: 1.3, 14: .9, 15: .72 };                               // (sf on the long notes, and a hairpin down: both pianos have it)
const ripple = (at, v) => HARM_R.forEach((h, i) => put('harpcolumn', L(RIP[h]).map((n, j) => [r4(at + i + j / 6), n, v2(v * tide(i) * (j ? .72 + .04 * j : at === A2 ? .66 : 1) * (SF[i] || (i % 4 ? .92 : 1))), 1])));
ripple(A, .42); ripple(A2, .5);

/** the falls: the music box has the top of each, `tail` the rest, and the box again whatever the tail has no string for:
    all ten are played. (A pin cannot come round again to the same tine for 2.6 s; a comb has twins for that, up to
    TWINS of a pitch.) Where the harmony moves to the fourth (sf in the score) the falls run down the STAIRCASE instead,
    five steps to the beat, each from one step lower and softer: his three equal falls, made into one long one */
const KAL = new Set(L('E4 F4 G4 A4 B4 C5 D5 E5 F5 G5 A5 B5 C6 D6 E6'));                       // a kalimba is tuned to a scale: this one, his glissando
const GRAND = new Set(L('A2 C4 E4 G4 G#4 A4 B4 C5 C#5 D5 E5 F5 G5 G#5 A5 B5 C6 C#6 D6 E6'));      // (twenty strings)
const STAIR = { Dm: 'A6 F6 D6 A5 F5 D5 A4 D4', D: 'A6 F#6 D6 A5 F#5 D5 A4 D4', a3: 'C7 A6 E6 C6 A5 E5 A4 D4' };
const HAIR = [1, .75, .55], GO_DOWN = [];                                                        // (GO_DOWN: [beat, how many, how long, how loud]: the room's kelp and caustics fall with each of them)
const BOX = [];                                                                             // what the music box is asked for: [beat, note, vel], sorted out below
const fall = (at, h, v, tail, stairs = -1) => { const [hi, lo] = FALL[h].split('|').map(s => L(s)), n = hi.length + lo.length;
  if (stairs >= 0){ GO_DOWN.push([at, 5, 1, v2(v * HAIR[stairs] * 1.6)]); return put('staircase', L(STAIR[h]).slice(stairs, stairs + 5).map((x, i) => [r4(at + i / 5), x, v2(v * 1.9 * HAIR[stairs] * (1.04 - .04 * i)), .5])); }
  GO_DOWN.push([at, n, 1, v]);
  [...hi, ...lo].forEach((x, i) => { const w = v * (i ? 1 - .035 * i : .8), own = i >= 5 && (tail === 'kalimba' ? KAL : GRAND).has(x);
    if (own) put(tail, [[r4(at + i / n), x, v2(w * .95), .5]]); else BOX.push([r4(at + i / n), x, v2(w)]); }); };
const falls = (at, v, tail) => HARM.forEach((h, i) => fall(at + i, h, v * tide(i) * (i >= 28 ? [.85, .65, .48, .34][i - 28] : i % 4 ? .92 : 1), tail, h === 'Dm' || h === 'D' ? i % 4 - 1 : -1));
falls(A, .4, 'kalimba'); falls(A2, .46, 'dulcimer');

// B: D minor and its shadows over D, then A minor. Two falls to each side of the bar, the stairs on the long note
for (const [at, v] of [[B, .5], [B + 8, .6]]){
  ['Dm', 'E7', 'Dm', 'Bo', 'a2'].forEach((h, i) => fall(at + i, h, v, 'kalimba'));
  [5, 6, 7].forEach((b, i) => fall(at + b, 'a3', v, 'kalimba', i));
  ['D4 A4 F5 A5', 'D4 G#4 E5 B4', 'D4 A4 F5 A5', 'D4 B4 F5 B5'].forEach((s, i) => put('harpcolumn', L(s).map((n, j) => [r4(at + i + j / 4), n, v2(v * (j ? .8 : 1)), 1.2])));
  ['A3 E4 A4 C5 E5 C6', 'A4 C5 E5 C6 A4 E5', 'A4 C5 E5 C6 A4 E5', 'A4 C5 E5 C6 A4 E5'].forEach((s, i) => put('harpcolumn', L(s).map((n, j) => [r4(at + 4 + i + j / 6), n, v2(v * (j ? .8 : i ? 1 : .6) * (1 - .06 * i)), 1.2])));
}

// ---- C: THE WHALE ---------------------------------------------------------------------------------
const GLISS = L('E4 F4 G4 A4 B4 C5 D5 E5 F5 G5 A5 B5 C6 D6');
/** eight notes to the beat, up: four on the harp, two on the kalimba, two on the music box */
const surge = (at, s, v) => { const [lo, hi] = s.split('|').map(x => L(x)); put('harpcolumn', lo.map((n, j) => [r4(at + j / 8), n, v2(v * (.8 + .04 * j)), 1.5])); hi.forEach((n, j) => { if (j > 1 || KAL.has(n)) put(j > 1 ? 'musicbox' : 'kalimba', [[r4(at + (j + 4) / 8), n, v2(v * (.96 - .05 * j)), 1]]); }); };
const roll = (at, s, v, d) => put('dulcimer', L(s).map((n, j) => [r4(at + .03 * j), n, v2(v * (1 - .04 * j)), d]));
// (it calls twice: the first time the second call is its own echo, farther off; the second time it grows into the chords)
const said = (c, o) => o ? (c === C ? .88 : 1.08) : 1;
for (const [c, k] of [[C, .84], [C + 12, 1.04]]){
  for (const o of [0, 4]){ const at = c + o, w = k * said(c, o);
    roll(at, 'C4 E4 G4 C5 E5 G5 C6 E6', .56 * w, 2.9);
    put('kalimba', GLISS.map((n, j) => [r4(at + .5 + 1.5 * j / 14), n, v2(w * (.34 + .02 * j)), .8])); put('kalimba', [[at + 2, 'E6', v2(.6 * w), 1]]);
    roll(at + 3, 'E4 G#4 B4 E5 G#5 B5 E6', .46 * w, .95); surge(at + 3, c === C ? 'E4 G#4 B4 E5 | B4 E5 G#5 B5' : 'E4 G#4 B4 E5 | B5 E6 G#6 B6', .5 * w); }     // (unbroken the first time; the second time its top half leaps an octave)
  const F = [['A4 C#5 E5 A5 | C#6 E6 A6 C#7', 'E6 A5 C#6', 'A4 C#5 E5', 'A5'], ['D4 F#4 A4 D5 | D6 F#6 A6 D7', 'D6 D5 A5', 'A4 D5', 'D5'],
             ['E4 A4 C5 E5 | C6 E6 A6 C7', 'C6 E5 A5', 'E4 A4 C5', 'E5'], ['E4 G#4 B4 E5 | B5 E6 G#6 B6', 'B5 E5 G#5', 'E4 G#4 B4', 'E5']];
  F.forEach(([s, hi, lo, bell], i) => { const at = c + 8 + i, w = k * (1 - .06 * i);
    surge(at, s, .62 * w); roll(at, hi, .58 * w, .9); roll(at + .5, lo, .46 * w, .6); put('handbells', [[at + .5, bell, v2(.5 * w), 1.4]]); });
}

// ---- THE THEREMIN: the flute. The tune in A2, the light the second time, and the whale's own call -----------
put('theremin', pin([...TUNE.slice(6, 11), ['A4', 2.5]], A + 8, .32, .36, 1)); put('theremin', pin([...TUNE.slice(12, 24), ['B4', 3.6]], A + 16, .38, .3, 1));      // (the flute, already there under the belt)
put('theremin', [[E1 + 13, 'E4', .45, 1], [E1 + 14, 'E5', .62, 1.95]]);                                    // (the violin's leap, which leads the tune back in)
put('theremin', [[D + 2, 'E5', .4, .95], [D + 6, 'E5', .32, .95]]);                                       // (his flute, between the glasses: seven Es running)
put('theremin', pin([...TUNE.slice(0, 5), ['A4', 2.5]], A2, .6, .55, 1)); put('theremin', pin([...TUNE.slice(6, 11), ['A4', 2.5]], A2 + 8, .62, .56, 1));
put('theremin', pin([...TUNE.slice(12, 24), ['B4', 3.6]], A2 + 16, .54, .44, 1));
put('theremin', pin([...RISE.slice(0, 5), ['E5', 2.5]], B + 8, .7, .84, 1));
for (const [c, k] of [[C, .88], [C + 12, 1.04]]){
  for (const o of [0, 4]) put('theremin', [[c + o, 'C4', v2(.95 * k * said(c, o)), 3], [c + o + 3, 'E4', v2(.86 * k * said(c, o)), 1]]);
  put('theremin', [[c + 8, 'A4', v2(.9 * k), 1], [c + 9, 'D4', v2(.84 * k), 1], [c + 10, 'E4', v2(.8 * k), 1.5]]); }

// ---- THE STRINGS, muted (viola and cello; twelve strings on the wheel) -----------------------------------
const bow = (at, line, v0, v1 = v0) => put('bowwheel', pin(line, at, v0, v1, .97));
const VIOLA = [...q('E4 F4 E4 F4 E4'), ['F4', 3], ...q('E4 F4 E4 F4 E4'), ['F#4', 3], ...q('E4 D#4 E4 F4 | D4 C#4 D4 E4 | C4 B3 C4 D4'), ['B3', 4]];
const VC = [['A3', 3.8], ['A3', 3.8], ['A3', 3.8], ['A3', 3.8], ['A3', 3], ['G#3', 1], ['G3', 3], ['E3', 1], ['A3', 3], ['F#4', 1], ['E3', 4]];
const vc = (at, v, i0 = 0) => { let b = 0; VC.forEach(([n, d], i) => { if (i >= i0) put('bowwheel', [[r4(at + b), n, v, d * .97]]); b += i < 4 ? 4 : d; }); };
vc(A, .34, 1); bow(A + 8, VIOLA.slice(6), .3, .4);
vc(A2, .34); bow(A2, VIOLA, .44, .5);
// the pedals: E in long bows, then A
put('bowwheel', [0, 4, 8].map((b, i) => [E1 + b, 'E3', v2(.34 - .02 * i), 3.8])); put('bowwheel', [[E1 + 12, 'E3', .32, 2]]);
put('bowwheel', [0, 4, 8, 12].flatMap((b, i) => [[E2 + b, 'A3', v2(.56 - .03 * i), 3.8]]));
for (const [at, v] of [[B, .5], [B + 8, .62]]){ bow(at, [['D4', 4], ['A3', 4]], v * .72); bow(at, [...q('F4 E4 F4 F4'), ['E4', 4]], v * .9, v); bow(at + 4, [['C4', 4]], v * .85); }
for (const [c, k] of [[C, .86], [C + 12, 1.06]]) for (const o of [0, 4]) put('bowwheel', [[c + o, 'G3', v2(.42 * k * said(c, o)), 2.8], [c + o, 'E4', v2(.36 * k * said(c, o)), 3.9], [c + o + 3, 'B3', v2(.4 * k * said(c, o)), .95]]);
put('bowwheel', [[D, 'A3', .46, 3.8], [D, 'E4', .42, 3.8], [D + 4, 'A3', .38, 3.8], [D + 4, 'E4', .34, 3.8], [D + 4, 'E3', .3, 3.8]]);    // (all four muted strings rock on A and E here, and stop for the tremble)
put('bowwheel', [[TREM, 'A3', .28, 3.8], [Z, 'A3', .36, 3.8], [Z + 4, 'A3', .32, 3.8], [Z + 4, 'C#4', .28, 3.8], [LAST, 'A3', .26, 3.6], [LAST, 'E4', .22, 3.6], [LAST, 'C#4', .22, 3.6]]);

// ---- THE LIGHT ORGAN: far voices, only where the water opens ----------------------------------------------
const oc = (at, s, v, d, t = '|choir') => put('organ', L(s).map((n, i) => [r4(at), n + t, v2(v * (1 - .04 * i)), d]));
[['A3 E4 C5', 4], ['A3 F4 D5', 4], ['A3 E4 C5', 4], ['A3 F#4 D5', 4], ['A3 E4 A4', 3], ['G#3 C4 G#4', 1], ['G3 B3 G4', 3], ['G#3 B3 G#4', 1], ['A3 E4 A4', 3], ['F#4 A4', 1], ['E4 G#4', 4]]
  .reduce((b, [s, d], i) => { oc(A2 + b, s, .3 + .012 * i, d - .1); return b + d; }, 0);
for (const [at, v] of [[B, .4], [B + 8, .5]]){ oc(at, 'D3 A3 F4 A4', v, 3.9); oc(at + 4, 'A3 E4 A4 C5', v * 1.04, 3.8); }
for (const [c, k] of [[C, .84], [C + 12, 1.06]]){
  for (const o of [0, 4]){ oc(c + o, 'C3 G3 E4 G4 C5', .56 * k * said(c, o), 2.9); oc(c + o + 3, 'E3 B3 E4 G#4 B4', .5 * k * said(c, o), .95); }
  ['A3 E4 A4 C#5', 'D3 A3 F#4 A4', 'E3 A3 E4 C5', 'E3 B3 E4 G#4'].forEach((s, i) => oc(c + 8 + i, s, .5 * k * (1 - .04 * i), .95)); }
oc(Z, 'A3 E4 A4 C#5', .3, 3.9); oc(Z + 4, 'A3 F#4 A4 C#5', .38, 3.9); oc(LAST, 'A3 E4 A4 C#5', .26, 3.5);

// ---- THE STRING BASS: the floor of the sea ---------------------------------------------------------------
const deepb = (at, l, v) => put('bass', l.map(([b, n, k = 1]) => [r4(at + b), n, v2(v * k)]));
deepb(A, [[16, 'A2'], [19, 'G#2', .8], [20, 'G2'], [23, 'E2', .85], [24, 'A2'], [27, 'D2', .85], [28, 'E2']], .4);
deepb(E1, [[0, 'E2'], [4, 'E2', .9], [8, 'E2', .85], [12, 'E2', .8]], .44);
deepb(A2, [[0, 'A2'], [4, 'A2', .7], [5, 'D2'], [8, 'A2'], [12, 'A2', .7], [13, 'D2'], [16, 'A2'], [19, 'G#2', .85], [20, 'G2'], [23, 'E2', .9], [24, 'A2'], [27, 'D2', .9], [28, 'E2']], .46);
deepb(E2, [[0, 'A2'], [4, 'A2', .95], [8, 'A2', .9], [12, 'A2', .9]], .56);
for (const [at, v] of [[B, .46], [B + 8, .54]]) deepb(at, [[0, 'D2'], [2, 'D2', .6], [4, 'A2'], [6, 'A2', .6]], v);
for (const [c, v] of [[C, .68], [C + 12, .86]]) deepb(c, [[0, 'C2'], [3, 'E2', .7], [4, 'C2', .95], [7, 'E2', .7], [8, 'A2', .8], [9, 'D2', .85], [10, 'E2', .75], [11, 'E2', .6]], v);
deepb(D, [[0, 'A2'], [4, 'A2', .9], [8, 'A2', .8]], .5); deepb(Z, [[0, 'A2'], [4, 'F#2', .78]], .42); deepb(LAST, [[0, 'A2']], .28);

// ---- THE TONGUE DRUM: the heartbeat: the pedals' syncopations (second violin and viola), then the last tremolo
const beat4 = (at, bars, lo, hi, v, w = v) => { for (let b = 0; b < bars; b++){ const u = v + (w - v) * b / bars;
  for (const o of [.5, 1.5, 2.5, 3.5]) put('tonguedrum', [[r4(at + 4 * b + o), lo, v2(u * .8)]]); for (const o of [1, 3]) put('tonguedrum', [[at + 4 * b + o, hi, v2(u)]]); } };
beat4(E1, 4, 'E3', 'E4', .3, .22); beat4(E2, 4, 'A2', 'A3', .5, .42);
for (const [at, v] of [[B, .3], [B + 8, .38]]) for (const [o, n] of [[0, 'D3'], [1.5, 'A3'], [2, 'D3'], [3, 'A3'], [4, 'A2'], [5.5, 'E3'], [6, 'A2'], [7, 'E3']]) put('tonguedrum', [[at + o, n, v2(v * (o % 2 ? .78 : 1))]]);
for (let i = 0; i < 32; i++) put('tonguedrum', [[r4(D + i * .25), i % 2 ? 'E3' : 'A2', v2(.34 * (i % 4 ? .8 : 1) * (1 - .012 * i))]]);
for (let i = 0; i < 16; i++) put('tonguedrum', [[r4(TREM + i * .25), i % 2 ? 'E3' : 'A2', v2(.3 * (.6 + .4 * Math.sin(Math.PI * i / 16)))]]);

// ---- Z: A MAJOR, up from the bottom ------------------------------------------------------------------------
const rise = (at, k, s, v) => { let i = 0; const l = s.split(/\s+/); for (const x of l){ if (x !== '.') put(k, [[r4(at + i * .25), x, v2(v), 2.5]]); i++; } };
rise(Z + .25, 'harpcolumn', 'E4 A4 C#5 E4 A4 C#5 E5 C#5 . . . . A4 E4', .34); rise(Z + .25, 'dulcimer', '. E4 A4 C#5 E5 A5 C#6 E6 E5 A5 C#6', .34);
rise(Z + 4.5, 'harpcolumn', 'A3 . A4 C#5 A4 C#5 A5 C#5 F#4 A4', .26);                                                 // (the added bar: the same air, with the guest's sixth in it)
put('musicbox', [[Z + 7, 'E6', .22, 1], [Z + 7.25, 'A6', .26, 1], [Z + 7.5, 'C#7', .3, 1], [Z + 7.75, 'E7', .34, 1], [LAST + .5, 'A7', .28, 1]]);     // (piano one's climb, and the top A it lands on)
// the last chord is let go of, not struck: rolled up from the bottom, the glass on top of it last
put('dulcimer', [['A2', .28], ['E4', .24], ['A4', .26], ['C#5', .24], ['E5', .24]].map(([n, v], i) => [r4(LAST + .08 * i), n, v, 3.6]));
put('harpcolumn', L('A3 E4 A4 C#5 A5').map((n, i) => [r4(LAST + .1 + .12 * i), n, .27, 3])); put('musicbox', [[LAST + 1.5, 'A6', .22, 1]]);

// ---- THE GUEST: the marble's own tune ------------------------------------------------------------------------
const GUEST = [['E5', 1.5, .74], ['A5', .5, .68], ['G#5', 1, .72], ['E5', 1, .68], ['F#5', 3, .94], ['C#5', 1, .78]];
put('handbells', pin(GUEST, Z, .7, .7, 1.05));                                                // (its long F# is the loudest: that note is the tune)

// THE COMB: loudest first, a note is pinned if TWINS tines of its pitch can still take turns (2.6 s for a pin to clear)
{ const TWINS = 3, CLEAR = 2.62 / (60 / 78.95), by = new Map(); for (const e of P.musicbox) (by.get(e[1]) || by.set(e[1], []).get(e[1])).push(e[0]); const kept = P.musicbox;
  for (const e of BOX.sort((a, b) => b[2] - a[2])){ const l = by.get(e[1]) || by.set(e[1], []).get(e[1]), t = [...l, e[0]].sort((a, b) => a - b); if (l.some(x => Math.abs(x - e[0]) < .09)) continue;
    if (t.some((x, i) => i + TWINS < t.length && t[i + TWINS] - x < CLEAR)) continue; l.push(e[0]); kept.push([...e, .5]); } }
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
  // (the glasses against the dark houses behind us: the street has two ends)
  [8, 'c', 5.6, -2.4, 12.2, .2, -2.1, 17.9, 44], [11.99, 'g', 4.7, -2.5, 12, .4, -2.1, 17.7, 38],
  [12, 'c', -1.5, 1.2, 25.5, .4, -2.6, 17.3, 40], [15.99, 'g', -5.5, .2, 24, 0, -2.6, 17.3, 40],
  [16, 'c', -19, 1.5, 25, -12.5, -.8, 14.5, 44], [19.99, 'g', -12.5, .4, 25, -12.6, -.7, 14.5, 42],
  [20, 'c', 18, 1.2, 27.5, 26.8, -3, 19.6, 46], [23.99, 'g', 22, -.2, 28.8, 26.6, -3, 19.6, 42],
  [24, 'c', 27, 4.5, -8, 20.5, 5.4, -18, 44], [27.99, 'g', 26, 6.2, -9.5, 20.2, 6, -18, 40],
  [28, 'c', 31, 2, -1, 34, 1.6, -6, 38], [30.99, 'g', 33.4, 2.2, -.8, 35.9, 1.8, -5.6, 40],
  // E1: the marble lets go of its magnet, and sinks
  [31, 'c', 9, 9, .5, 3, 10.5, -9, 46], [33, 'g', 8, 7, .5, 2.6, 7, -9, 46], [36.99, 'g', -1, 6.9, 1.2, 1.2, 6.4, -8.8, 43],
  [37, 'c', 25, 1.6, 13.4, 18.8, 2.2, 2, 58], [39.49, 'g', 23.6, 1.3, 13.8, 18.5, 2.9, 2, 58],
  // …the houses go dark, a floor for each half step; then the violin's leap (the theremin), and ON 48 they are lit again
  [39.5, 'c', 19, 3.2, 13, -6, 10, -14, 58], [44.49, 'g', 11, 3, 6.5, -9, 13, -14, 60],
  [44.5, 'c', 4.8, -.8, 12.6, -7, 6.5, -10, 60], [49.2, 'g', 2, 0, 11.4, -10, 11, -12, 62],
  // A2: the tune an octave up; the light comes back over the sand
  [49.21, 'c', 5, 30, 33, 0, -3, -4, 52], [52.99, 'g', -5, 19, 39, 0, 0, -6, 54],
  [53, 'c', -19, 5.8, -4.5, -32, 1.4, -8, 48], [56.49, 'g', -22, 3, -10, -30.6, 0, -7.2, 52],
  [56.5, 'c', -4, 6, -1, 2.6, 8, -9, 48], [63.99, 'g', 6, 8.5, 1, 1.5, 9.4, -9, 46],
  [64, 'c', -7, -1.5, 13.5, 0, -1.2, 5, 48], [71.99, 'g', 4.5, -1, 14, 0, -.6, 5, 46],
  [72, 'c', 5.2, 1.4, 18.4, 13, -1.4, 14, 46], [75.99, 'g', 7, 2, 21.5, 13.4, -1.4, 14, 46],
  [76, 'c', 19, -2.4, 23.5, 11.5, 3.5, 6, 56], [79.99, 'g', 16, -2.2, 24.5, 11, 4.5, 6, 56],
  // E2: down again, darker
  [80, 'c', 1.5, 13.5, 1, 1.5, 9, -9, 50], [88, 'g', -3, 5, 0, .5, 6, -8.6, 44],
  [88.01, 'c', -10, 6.5, -1, 4, 9.6, -12, 58], [91.19, 'g', -7.5, 4.8, .5, 4.6, 9, -12, 58],
  [91.2, 'c', -13.5, 1.5, 9, -24.5, .6, 3, 50], [93.99, 'g', -15.4, 1.2, 8.4, -24.5, .3, 3, 50],
  // every window is out; and at 96 they all come back
  [94, 'c', 3, 3, 58, 0, 14, -20, 60], [95.9, 'g', 2.6, 2.6, 55, 0, 14.6, -20, 61], [97.99, 'g', .6, 1, 43, 0, 18, -20, 70],
  // B: the light
  // (one note seen all the way: the plate, its bubble, and overhead the rings of sixteen beats ago)
  [98, 'c', 3.4, 7, 3, 1.2, 8.2, -9, 50], [99.3, 'g', 2.6, 7.5, 8, 1, 18, -8, 60], [100.99, 'g', 0, 8, 20, 0, 34, -14, 74],
  [101, 'c', -38, 1, -14, -31, 3, -6, 50], [103.99, 'g', -37.6, 2.4, -16.6, -31, 2.6, -6.6, 50],
  [104, 'c', -10, 22, -16, -38, 25, -45, 50], [111.99, 'g', -18, 18, -24, -40, 26.6, -47, 58],
  // C: THE WHALE
  [112, 'c', -4.5, -1.6, 11.5, .5, 0, 5, 52], [115.99, 'g', -3, -2.4, 13, 4, 6, -4, 56],
  [116, 'c', -18, 18, -16, 15, 31, -70, 50], [118.5, 'g', -19, 20, -23, 12, 30, -63, 42], [119.99, 'g', -18, 22, -28, 5, 29, -54, 52],
  [120, 'c', 28, 31, -40, 14, 30, -58, 48], [121.4, 'g', 19, 30, -33, 9, 29, -47, 42], [122.4, 'g', 14, 29.2, -28, 4.4, 29.4, -39.4, 32], [123.2, 'g', 11.6, 30, -20.5, 1.6, 30.1, -32.8, 33], [123.99, 'g', 9, 31, -11.5, -1, 31, -25.8, 44],
  [124, 'c', 33, 12, 46, -4, 22, -22, 62], [127.99, 'g', 21, 5, 44, -4, 27, -12, 68],
  [128, 'c', 10, 2, 20, -4, 40, -10, 76], [130.69, 'g', 5, 3.6, 15.8, -4, 40, 0, 77],
  // (the loudest five beats, from beside it: each chord is a stroke of the arm)
  [130.7, 'c', 41, 27, 60, -2, 36, 32, 64], [133, 'g', 41.5, 26, 58, -2, 36.5, 45, 64], [135, 'g', 42, 24, 46, -1, 38, 50, 64], [135.99, 'g', 41, 23, 34, 0, 38, 33, 64],
  // D: it is gone; everything it stirred up comes down
  [136, 'c', 10, 13, 2, 2, 11, -9, 50], [138, 'g', 8, 10, 1, 2.6, 7.4, -9, 46], [143.99, 'g', -4, 4, 1, .8, 6.4, -8.8, 44],
  [144, 'c', 26, 5, 12, 20.5, -.6, 5.5, 44], [147.99, 'g', 24, 3, 14, 20.5, -.4, 5.5, 42],
  // Z: the guest, on the bells: each lights a letter on the dead station's roof
  [148, 'c', -17, -3.2, 34, -24, 5, 14, 46], [151.99, 'g', -19, -3.6, 32, -23.6, 6.6, 10, 45],
  [152, 'c', 3, 24, -57, -12, 37.5, -106, 60], [155.89, 'g', -2, 25, -62, -12, 38, -106, 58],
  // OUT: its last note, its magnet, and the drain
  [155.9, 'c', 7.6, 9, 2, 1.5, 7, -8.6, 46], [157.35, 'g', 7, 9.4, 1, 1.5, 9.8, -8.4, 46], [158, 'g', 6.6, 8.6, .6, 1.5, 8.2, -7.8, 46], [158.5, 'g', 6, 6.4, .2, 1.5, 4.4, -7, 46],
  [159, 'g', 4.2, 2.4, -1.8, 1.5, -3, -6.1, 46], [159.3, 'g', 3.3, 1, -3.1, 1.5, -5.4, -5.9, 46], [159.6, 'g', 2.5, -.1, -4.2, 1.5, -5.7, -5.86, 45], [160.4, 'g', 2.1, -.6, -4.7, 1.5, -5.7, -5.86, 44], [162, 'g', 1.75, -2.6, -5.3, 1.5, -6.2, -5.86, 42],
];

// (the light goes down the same stairs as the harmony: held, then a step)
const STEPS = Array.from({ length: 11 }, (_, i) => i);
const stairsDown = (at, from, to) => STEPS.flatMap(i => { const v = i => +(from + (to - from) * i / STEPS.length).toFixed(3); return [[at + i, v(i)], [at + i + .35, v(i + 1)]]; });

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
    dulcimer: [[A2, 1], [C, .95], [Z, .85]],
    musicbox: [[0, .6], [A2, .72], [B, .56], [C, .8], [Z, .9]],
    kalimba: [[0, .46], [B, .46], [C, .62]],
    staircase: [[0, .98], [A2, .88], [B, .7]],
    theremin: [[0, .5], [E1, .95], [A2, .7], [B, .7], [C, 1], [D, .7]],
    organ: [[A2, .6], [B, .6], [C, .9], [D, .7], [Z, .5]],
    bowwheel: [[0, .85], [E1, 1], [A2, .75], [E2, 1], [B, .9], [D, .8], [Z, .7]],
    tonguedrum: [[E1, .8], [E2, .8], [B, .7], [D, .55], [TREM, .5]],
    glassharp: [[0, .75], [E1, 1], [A2, .8], [B, .85], [C, .85], [D, .9], [LAST, .7]],
    handbells: 1,
  },
  master: { near: .25, trim: .55, gain: [[0, .6], [A2, .8], [E2, 0], [B, 1], [C, -.6], [C + 12, .6], [D, .2], [TREM, -.5], [Z, .3], [LAST, -1], [END, -2]] },
  film: FILM, filmCarry: true,
  // the stage, by hand: tall things at the back, the glasses front and centre, a clear aisle from the lens to the
  // belt and nothing over the marble's pad and drain (they are on the belt's near side, x −8 … 2, z −7 … −5)
  stage: {
    belt: [0, -12, 0], organ: [-20, -19, .3], bowwheel: [20.5, -18, -.35], staircase: [-32, -8, .85, 3], musicbox: [33.5, -5, -.9, 3],
    bass: [-24, 3.5, .45], tonguedrum: [20.5, 5.5, -.3, 1], theremin: [0, 5, 0], harpcolumn: [-12.5, 14.5, .3], dulcimer: [13.5, 14, -.35],
    kalimba: [27, 20, -.5], handbells: [-25, 20, .25, 3], glassharp: [0, 17.5, 0],
  },
  // what the room reads (cues.world: rooms/aquarium-score.js): [from, to], [at, …] or [[beat, value], …] in beats
  world: {
    light: [[-3, .62], [0, .72], [8, .74], [16, .82], [30, .76], ...stairsDown(33, .74, .36), [47.85, .36], [48.15, .84], [49.5, .90], [64, .92], [78, .80], ...stairsDown(81, .78, .26), [95.85, .25], [96.15, .92], [97.5, 1.02], [110, 1.02], [116, .92], [136, .92], [140, .74], [144, .50], [148, .60], [156, 1.05], [160, .95], [161.6, .62]],
    glass: P.glassharp.map(([b, n, v, d]) => [b, n, v, d]),
    // the shoal: [beat, how long, +1 up | −1 down, how bright]
    runs: [[5, 3.2, -1, .8], [13, 3.2, -1, .8], [33, 14.5, -1, .55], [53, 3.2, -1, .95], [61, 3.2, -1, .95], [81, 14.5, -1, .6], [101, 3.2, -1, .6], [109, 3.2, -1, .5],
           [112.5, 1.6, 1, .8], [116.5, 1.6, 1, .8], [120, 4, 1, .7], [124.5, 1.6, 1, .8], [128.5, 1.6, 1, .8], [132, 4, 1, .7], [136, 8, -1, .8], [148, 7, 1, .5]],
    // the whale's nose is over the belt at whale[0] + whalePass; its lids
    whalePass: 12, eye: [[108, .55], [117, .7], [119, 1], [122.4, 1], [122.8, .0], [123.1, .0], [123.8, 1], [130, .85], [136, .6]],
    guestNotes: [[148, 'E5'], [149.5, 'A5'], [150, 'G#5'], [151, 'E5'], [152, 'F#5'], [155, 'C#5']],
    drain: [1.5, -5.9], exit: 159.3,                                                         // (where, and when, the marble leaves: album-shoot info)
    sections: [[A, 'tune'], [E1, 'sink'], [A2, 'tune2'], [E2, 'sink2'], [B, 'light'], [C, 'whale'], [D, 'leaving'], [TREM, 'tremble'], [Z, 'air'], [LAST, 'last']],
    whale: [C, C + 24], call: [C, C + 4, C + 12, C + 16], gliss: [C + .5, C + 4.5, C + 12.5, C + 16.5], surge: [[C + 3, .6], [C + 7, .5], [C + 8, .8], [C + 9, .75], [C + 10, .7], [C + 11, .65], [C + 15, .6], [C + 19, .95], [C + 20, 1], [C + 21, .95], [C + 22, .9], [C + 23, .85]],
    // the two pianos, figure by figure: [beat, how many notes, how long, how loud]
    falls: [...GO_DOWN, [D, 32, 4, .4], [D + 4, 32, 4, .34]].sort((a, b) => a[0] - b[0]),
    rises: [...HARM_R.flatMap((h, i) => [[A + i, 6, 1, .42], [A2 + i, 6, 1, .5]]), ...[B, B + 8].flatMap(b => Array.from({ length: 8 }, (_, i) => [b + i, i < 4 ? 4 : 6, 1, .55])),
            ...[C, C + 12].flatMap(c => [3, 7, 8, 9, 10, 11].map(b => [c + b, 8, 1, .85])), [Z + .25, 14, 3.5, .4], [Z + 4.5, 10, 2.5, .3], [Z + 7, 4, 1, .5]].sort((a, b) => a[0] - b[0]),
    low: P.bass.map(([b, , v]) => [b, v]),
    // the descents, a half step to the beat
    sink: [{ steps: STEPS.map(i => 33 + i), back: 48 }, { steps: STEPS.map(i => 81 + i), back: 96 }],
    arrive: [[A2, .55], [B, .9]],                                                             // (the tune is back: a front of light from the belt)
    stairs: [A + 5, A + 13, A2 + 5, A2 + 13, B + 5, B + 13], guest: [Z, LAST],
  },
  melody: lead, alto, bass,
  parts: P,
};
export const _form = { A, E1, A2, E2, B, C, C2: C + 12, D, TREM, Z, GUEST: Z, LAST, END, HARM };
