/* CLAIR DE LUNE: THE MOON POOL. Claude Debussy, Suite bergamasque, no. 3 (Fromont, 1905; public domain).
   Track 8 of the album: the marble has come through the fire and lies at the very bottom of the machine.

   THE SCORE is Debussy's, followed bar by bar (every number below is a bar of HIS score), abridged by
   whole bars only: nothing inside a bar is transposed, re-harmonised or made easier (docs/album/clair-de-lune.md
   lists the handful of doubled notes that no machine had a string for). 44 of his 72 bars, and one
   bar of ours (68): in the last page the pianist's right hand rests for a whole bar while the left goes
   Db, F minor, Db. That silence is where the marble hums its own tune (5 1' 7 5 | 6 3), and it needs
   one bar of B flat minor to finish, so his bar 68 (a repeat of 66) is that bar.

     MOONRISE   1–8                   the falling thirds, alone; eight bowls step down the bass, Db to Eb
     RUBATO     15 16 19 20 23–26     the chords climb; the bass climbs under them; two great slow chords
     WATER      28–30 34              un poco mosso: the arpeggios start to flow
     TIDE       37–42                 en animant, C sharp minor: the one loud place (41), and down
     CALM       43 47 49 50           calmato: the tune is in the middle, low, over a rocking Ab
     RETURN     51–54 59 60 63–65     the thirds again, an octave higher, ppp; then where they began, over a Cb that was not
                                      there before, opening on Gb; the last climb, the cadence
     LAST PAGE  66 68 69 70 71 72     "morendo jusqu'a la fin"; the marble's own tune; the last chord

   TIME. The beat is an EIGHTH (9/8: nine to the bar). Nothing here is on a grid: TEMPO is a rubato written as a curve
   (beats spent per written eighth), and every note of every machine goes through it, so they breathe
   together. `_form.at(bar, eighth)` gives the beat of any place in Debussy's score.

   WHO. The Marble Grand is the pianist. It has twenty strings; the Harp Column has the ones it lacks (all the
   treble from C5 up), so an arpeggio starts in one and ends in the other. The belt sings the top line, and the
   voice under it. The Glass Harp holds what a plucked note cannot. Bowls and String Bass are the depth; the
   Bow Wheel ("con sordina") only plays where the music swells. No drums. */

// ---- helpers -------------------------------------------------------------------------------------
const SHARP = { Db: 'C#', Eb: 'D#', Gb: 'F#', Ab: 'G#', Bb: 'A#', 'E#': 'F' };
const say1 = n => n.replace(/^([A-G][b#]?)(\d)$/, (m, p, o) => (SHARP[p] || p) + o);            // his flats, the machines' sharps
const PC = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const num = n => PC[n.slice(0, -1)] + 12 * (+n.slice(-1) + 1);
const r4 = x => +x.toFixed(4), v2 = x => +Math.max(.04, Math.min(1, x)).toFixed(2);

// ---- the form: which of his bars, in what order ----------------------------------------------------
const BARS = [1, 2, 3, 4, 5, 6, 7, 8, 15, 16, 19, 20, 23, 24, 25, 26, 28, 29, 30, 34, 37, 38, 39, 40, 41, 42,
              43, 47, 49, 50, 51, 52, 53, 54, 59, 60, 63, 64, 65, 66, 68, 69, 70, 71, 72];
const S = (bar, e = 0) => 9 * BARS.indexOf(bar) + e - 1;                 // a place in the score, in eighths (bar 1 opens with a rest: we start after it)
const SEND = 9 * BARS.length - 1;
const curve = pts => { const P = pts.map(([b, e, v]) => [S(b, e), v]); return s => {     // straight lines between [bar, eighth, value]
  let i = 0; while (i < P.length - 2 && P[i + 1][0] <= s) i++; const [a, x] = P[i], [b, y] = P[i + 1]; return x + (y - x) * Math.max(0, Math.min(1, (s - a) / (b - a))); }; };

/* RUBATO: beats spent on each written eighth. 1 = 150 to the minute (a bar in 3.6 s) */
const TEMPO = curve([
  [1, 1, 1.15], [1, 6, 1.05], [2, 0, 1], [3, 3, .98], [4, 3, 1.06], [5, 0, 1.02], [5, 4, .95], [6, 3, 1.02], [7, 0, .96], [7, 5, .96], [8, 3, 1.1], [8, 8, 1.3],
  [15, 0, 1.12], [15, 4, .9], [16, 2, .92], [16, 8, 1.08], [19, 1, .9], [20, 3, .84], [23, 0, .82], [24, 5, .82], [24, 8, 1.05], [25, 0, 1.12], [25, 6, 1.12], [26, 0, 1.1], [26, 8, 1.4],
  [28, 0, .88], [28, 3, .81], [28, 8, .79], [29, 3, .75], [30, 0, .78], [30, 8, .84], [34, 0, .8], [34, 6, .84],
  [37, 0, .78], [37, 6, .74], [38, 3, .76], [39, 0, .74], [40, 0, .8], [40, 8, .86], [41, 0, .92], [41, 3, .8], [42, 0, .88], [42, 8, 1.3],
  [43, 0, 1], [43, 5, .95], [47, 0, .94], [47, 5, .9], [49, 0, .92], [50, 0, .98], [50, 8, 1.35],
  [51, 0, 1.08], [51, 6, 1.06], [52, 3, 1.02], [53, 3, 1], [54, 0, 1.04], [54, 8, 1.2], [59, 0, 1.12], [59, 3, 1], [60, 3, 1], [60, 8, 1.14], [63, 0, 1.05], [63, 3, .98], [64, 0, .98], [64, 3, 1], [65, 0, 1.05], [65, 8, 1.4],
  [66, 0, 1.02], [66, 3, 1], [68, 0, 1], [68, 8, 1.08], [69, 0, 1.02], [69, 8, 1.1], [70, 0, 1.12], [70, 8, 1.35], [71, 0, 1.05], [71, 3, 1.1], [71, 6, 1.5], [71, 8, 2.4], [72, 0, 2.2], [72, 8, 2.2]]);
const WARP = (() => { const N = 40, w = [0]; for (let i = 0; i < SEND * N; i++) w.push(w[i] + TEMPO((i + .5) / N) / N); return s => { const x = Math.max(0, s) * N, i = Math.min(w.length - 2, Math.floor(x)); return w[i] + (w[i + 1] - w[i]) * (x - i); }; })();
const at = (bar, e = 0) => r4(WARP(S(bar, e)));                          // … and in beats
const T = r4(WARP(SEND));

/* DYNAMICS: how loud the music is, for everybody (a part scales it) */
const LOUD = curve([                                                     // (one climax: 41. All before it leans back, so that it can come)
  [1, 1, .36], [1, 6, .44], [2, 3, .4], [3, 4, .52], [4, 3, .4], [5, 4, .45], [6, 3, .4], [7, 4, .47], [8, 3, .34], [8, 8, .3],
  [15, 1, .35], [15, 6, .43], [16, 2, .39], [16, 8, .32], [19, 0, .4], [19, 4, .48], [20, 3, .46], [23, 4, .56], [24, 0, .46], [24, 5, .5], [24, 8, .62], [25, 0, .84], [25, 6, .68], [26, 0, .58], [26, 8, .36],
  [28, 0, .4], [28, 7, .5], [29, 0, .48], [30, 0, .6], [30, 5, .46], [34, 0, .5], [34, 6, .42],
  [37, 0, .4], [37, 8, .5], [38, 0, .56], [38, 6, .58], [39, 0, .62], [39, 8, .72], [40, 0, .72], [40, 8, .9], [41, 0, 1], [41, 8, .8], [42, 0, .66], [42, 8, .36],
  [43, 0, .36], [43, 4, .44], [47, 0, .38], [47, 5, .5], [49, 0, .46], [50, 0, .38], [50, 8, .28],
  [51, 0, .28], [51, 3, .34], [53, 4, .4], [54, 3, .3], [59, 0, .32], [59, 3, .42], [60, 1, .4], [60, 8, .3], [63, 0, .32], [63, 3, .4], [64, 3, .43], [65, 3, .47], [65, 8, .34],
  [66, 0, .34], [68, 0, .34], [69, 0, .28], [70, 6, .28], [71, 0, .24], [71, 8, .2], [72, 0, .24], [72, 8, .24]]);
const pulse = s => { const e = ((s + 1) % 9 + 9) % 9; return e < 1e-6 || e > 8.999 ? 1.05 : Math.abs(e % 3) < 1e-6 ? 1 : e % 1 ? .86 : .93; };      // the lilt of 9/8

/* A PHRASE: 'Ab5:4 F5:4 Eb5 F5 Eb5:7' (a length in eighths, 1 if not said; + a chord, - a rest). */
const phrase = (bar, e, text) => { let s = S(bar, e); return text.trim().split(/\s+/).map(w => { const [n, d = '1'] = w.split(':'), x = { s, n: n === '-' ? [] : n.split('+').map(say1), d: +d }; s += x.d; return x; }); };
const sing = (k, ...a) => phrase(...a).map(x => ({ ...x, k }));                                                                       // …a little out of the texture
/** sixteenths, shaped as a hand shapes them: the first of each six is the bass; then the wave swells as it climbs and eases as it falls, and each bar leans on another of its sixes */
const run = (bar, e, text) => { const l = phrase(bar, e, text.trim().split(/\s+/).map(n => n + ':.5').join(' ')), top = l.map(x => num(x.n[x.n.length - 1])), lo = Math.min(...top), hi = Math.max(...top), up = i => (top[Math.max(0, Math.min(l.length - 1, i))] - lo) / Math.max(1, hi - lo);
  return l.map((x, i) => { const p = ((x.s + 1) % 3 + 3) % 3, six = Math.floor((((x.s + 1) % 9 + 9) % 9) / 3 + 1e-6), h = Math.sin(x.s * 91.7 + bar * 13.3) * 43758.5; return { ...x, w: (p < 1e-6 ? 1 : .78 + .17 * (up(i - 1) + 2 * up(i) + up(i + 1)) / 4) * (1 + .06 * ((six + bar) % 3 === 1)) * (1 + .08 * (h - Math.floor(h) - .5)) }; }); };

// ---- THE BELT: the top line, exactly as written ------------------------------------------------------
const LEAD = [
  // moonrise
  ...phrase(1, 1, 'Ab4 Ab5:4 F5:4 Eb5 F5 Eb5:7 Db5 Eb5 Db5:1.5 F5:3 Db5:2.5 C5 Db5 C5:7'),
  ...phrase(5, 1, 'Bb4 C5 Bb4 Eb5 Bb4 Ab4 Bb4 Ab4:2 Gb4 Ab4 Gb4:3 F4:4 F4 Gb4 F4 Bb4 F4 Eb4 F4 Eb4:2 Db4 Eb4 Db4:3 C4:4.5'),
  // tempo rubato
  ...phrase(15, 1.5, 'F6:2.5 Eb6 Eb6 Eb6 Db6 Db6 Db6 C6 C6 C6:1.5 Db6:1.5 Bb5:3'),
  ...phrase(19, 0, 'Bb5:1.5 Gb5:1.5 Ab5:1.5 C6:1.5 Bb5:1.5 Gb5:2.5 Gb5 Gb5 Gb5 Gb5 Ab5 Gb5:4.5'),
  ...phrase(23, 1.5, 'Gb5:1.5 Ab5:1.5 Eb6:1.5 Db6:1.5 Bb5:2.5 Bb5 Bb5 Bb5 Bb5 C6 Bb5 Db6 Eb6'), ...sing(1.25, 25, 0, 'Ab6:6 Ab6:3 Ab6:6 Ab5:3'),
  // un poco mosso
  ...sing(1.25, 28, 0, 'Ab4:6 B4:2 Ab4 Db5:2 Eb5 F5:3 Db5:2 F5 G5 F5 Db5 Db5:6 Bb5:6 Ab5:3'),
  // en animant
  ...sing(1.32, 37, 0, 'C#6:2 G#5 E6:2 C#6 G#6:2 E6 G#6:3 F#6:6 F#6:6 A6:2 C#7 F#5:6 A5:2 C#6 E6 D#6 C#6 B5:1.5 A5:2.5 G#5 F#5 E5 D#5 C#5 B4 A4 G#4:2 F#4 E4'),
  // calmato: the tune is the middle voice, and the grand's (the belt only shadows it), then the held notes over it
  ...sing(.6, 43, 0, 'Gb3:2 Ab3 Bb3:2 Db4 C4:3'), ...phrase(47, 0, 'Eb5:6 Gb5:2 Bb5 Eb6:12 Db6:3 Eb6:6'),
  // a tempo primo, an octave up
  ...sing(1.7, 51, 3, 'Ab6:3 F6:4 Eb6 F6 Eb6:7 Db6 Eb6 Db6:1.5 F6:3 Db6:2.5 C6 Db6 C6:7'),
  ...phrase(59, 1, 'Ab3 Ab4 Ab5:3 F5:4 Eb5 F5 Eb5:7'),                      // … and down to where it was at the start: three octaves of one note, then the thirds
  ...phrase(63, 1, 'Db4 Eb4 Bb4:3 F4:4 Gb4 Ab4 Db5:3 Bb4:4 Bb4 C5 F5:3 Ab4:3'),
  // the last page: THE MARBLE'S TUNE (5 1' 7 5 | 6 3) where the right hand rests, then his last three notes
  ...sing(1.3, 66, 0, 'Ab5:2 Db6 C6:3 Ab5:3 Bb5:6 F5:6'),
  ...sing(2.6, 69, 3, 'B5:3'), ...sing(1.8, 69, 6, 'Db6:3'), ...sing(3, 70, 0, 'B5:3'), ...sing(1.8, 70, 3, 'Db6:3'), ...sing(2.1, 70, 6, 'E6:3'), ...sing(1.15, 71, 0, 'Ab6:9 Ab6:9'),   // (Cb Db Cb Db Fb: the last thing it says, so it says it)
];
const UNDER = [                                                          // the second voice
  ...phrase(1, 2, 'F5:4 Db5:4 C5 Db5 C5:7 Bb4 C5 Bb4:7 Ab4 Bb4 Ab4:6 Gb4:6 Gb4:3 Eb4:6 Eb4:3 Db4:9 Bb3:6 Ab3:4.5'),
  ...phrase(15, 1.5, 'F5:2.5 Eb5 Eb5 Eb5 Db5 Db5 Db5 C5 C5 C5:1.5 Db5:1.5 Bb4:3'),
  ...phrase(19, 0, 'Bb4:1.5 Gb4:1.5 Ab4:1.5 C5:1.5 Bb4:1.5 Gb4:2.5 Gb4 Gb4 Gb4 Gb4 Ab4 Gb4:4.5'),
  ...phrase(23, 1.5, 'Gb4:1.5 Ab4:1.5 Eb5:1.5 Db5:1.5 Bb4:2.5 Bb4 Bb4 Bb4 Bb4 C5 Bb4 Db5 Eb5 Db6:6 Db6:3 Db6:6 Eb5:3'),
  ...phrase(28, 0, 'F4:6 Ab4:3 F4:2 Ab4 Db5:3 F4:2 Db5 Eb5 Db5 Bb4 G4 F4 Db4 Db4:1.5 Bb3:1.5 D4:3 Eb4:3 Ab3:3'),
  ...phrase(37, 0, 'B3:3 C#4:3 E4:3 G#4:3 F#4:3 E#4:3 E4:3 D#4:3 C#4:3 B3:3 A3:3 G#3:3'),                      // the bass that walks down nine steps under the tide …
  ...phrase(41, 0, 'C#6 B5 A5 G#5:1.5 F#5:2.5 E5 D#5 C#5 B4 A4 G#4 F#4 E4:2 D#4 C#4'),                             // … and at the top of it, his thirds
  ...phrase(43, 0, 'Eb4:6 Gb4:2 Bb4'), ...sing(.8, 47, 0, 'Gb3:2 Ab3 Bb3:2 Db4 C4:3'), ...phrase(49, 0, 'Gb4:9 Gb4:9'),
  ...phrase(51, 0, 'F4:3 F6:7 C6 Db6 C6:7 Bb5 C6 Bb5:1.5 Db6:3 Bb5:2.5 Ab5 Bb5 Ab5:8'), ...phrase(59, 2, 'F4 F5:3 Db5:4 Bb4:9'), ...phrase(63, 1, 'Ab3:2 Db4:3 Db4:4 Db4:2 Gb4:3 Gb4:4 Gb4:2 Ab4:3 Gb4:3'),
  ...phrase(66, 0, 'F4:9 Db4:12 Ab5:6 Ab5:9 F6:9 F6:9'),
];
/** a chain of phrases → the belt's [note, beats, vel] (each note begins where the last one ends, or this throws) */
const chain = (line, k) => line.map((x, i) => { const next = i + 1 < line.length ? line[i + 1].s : SEND;
  if (Math.abs(x.s + x.d - next) > 1e-6) throw new Error(`clair-de-lune: the line breaks after ${x.n} at eighth ${x.s} (${x.s + x.d} → ${next})`);
  return [x.n[0], r4(r4(WARP(next)) - r4(WARP(x.s))), v2(LOUD(x.s) * pulse(x.s) * k * (x.k || 1))]; });

// ---- THE PARTS -----------------------------------------------------------------------------------------
const P = { dulcimer: [], harpcolumn: [], glassharp: [], bowls: [], bowwheel: [], bass: [] };
const TOUCH = { dulcimer: 1.4, harpcolumn: 1.8 };                          // the pianist leads: these two are played, the rest are light
/** pin phrases to a machine. k: its share of the loudness · hold: the eighth it lets go (a pedal), or how much of each note is held · roll: a rolled chord, its top note on the beat.
    A chord is voiced as a pianist voices it: the top sings, the bottom carries, the inside is quiet */
const put = (key, line, k = 1, { hold = 1, until = null, roll = 0 } = {}) => { for (const x of line) x.n.forEach((n, i) => {
  const b = r4(Math.max(0, WARP(x.s) + roll * (i + 1 - x.n.length))), top = x.n.length - 1, voice = i === top ? 1 : i ? .8 : .88, end = WARP(until ? until(x.s) : x.s + x.d * hold), m = typeof key === 'function' ? key(n) : key;
  P[m].push([b, n, v2(LOUD(x.s) * (x.w || pulse(x.s)) * k * (x.k || 1) * (TOUCH[m] || 1) * voice), r4(Math.max(.2, end - b))]); }); };
/* THE PIANIST: one pair of hands on two machines */
const GRAND = new Set(['C#2', 'F2', 'G#2', 'C3', 'C#3', 'D#3', 'F3', 'F#3', 'G#3', 'A3', 'A#3', 'C4', 'C#4', 'D#4', 'E4', 'F4', 'F#4', 'G#4', 'A4', 'A#4']);
const HARP = new Set(['A#2', 'E3', 'G3', 'B3', 'G4', 'B4', 'C5', 'C#5', 'D#5', 'E5', 'F5', 'F#5', 'G#5', 'A5', 'A#5', 'B5', 'C6', 'C#6']);
const hands = n => { if (GRAND.has(n)) return 'dulcimer'; if (HARP.has(n)) return 'harpcolumn'; throw new Error(`clair-de-lune: neither the grand nor the harp has ${n}`); };
const by3 = s => 3 * Math.floor((s + 1) / 3 + 1e-6) + 3 - 1;               // the pedal: to the end of the dotted quarter …
const by9 = s => 9 * Math.floor((s + 1) / 9 + 1e-6) + 9 - 1;               // … or of the bar

// MOONRISE (1–8): the left hand's thirds, then four voices walking down
put(hands, phrase(1, 1, 'F4+Ab4:8 Gb4+A4:9 F4+Ab4:9 Eb4+Gb4:9'), .64, { roll: .05 });
put(hands, phrase(5, 0, 'Db4+Eb4+Gb4:6 C4+Eb4+Gb4:3 Bb3+Db4+Eb4:6 A3+C4+Eb4:3 Ab3+Bb3+Db4:6 Gb3+Bb3+Db4:3 F3+Ab3+Bb3:6 Eb3+Gb3+Ab3:1.5 Ab2:3'), .6, { roll: .04 });
// RUBATO: the chords under the climbing octaves
put(hands, phrase(15, 1.5, 'F4+Gb4+Bb4:2.5 Eb4+Gb4+Bb4 Eb4+Gb4+Bb4 Eb4+Gb4+Bb4 Db4+Gb4+Bb4 Db4+Gb4+Bb4 Db4+Gb4+Bb4 C4+Gb4+Bb4 C4+Gb4+Bb4 C4+Gb4+Bb4:1.5 Db4+Gb4+Bb4:1.5 Bb3+Db4+Gb4:3'), .55, { roll: .04 });
put(hands, phrase(19, 1.5, 'Gb3:1.5 Ab3:1.5 C4:1.5 Bb3:1.5 Gb3:2.5 Gb3+C4+Eb4 Gb3+C4+Eb4 Gb3+C4+Eb4 Gb3+C4+Eb4 Ab3+C4+Eb4 Gb3+C4+Eb4:3'), .78, { roll: .04 });
put(hands, phrase(23, 1.5, 'Gb3:1.5 Ab3:1.5 Eb4:1.5 Db4:1.5 Bb3:2.5 Bb3+Db4+Gb4 Bb3+Db4+Gb4 Bb3+Db4+Gb4 Bb3+Db4+Gb4 C4+Eb4+Ab4 Bb3+Db4+Gb4 Db4+Gb4+Bb4 Eb4+Gb4+Bb4'), .8, { roll: .04 });
// … and the notes inside the right hand's octaves: a harp's
put(hands, phrase(15, 1.5, 'Bb5:2.5 Bb5 Bb5 Bb5 Bb5 Bb5 Bb5 Gb5+Bb5 Gb5+Bb5 Gb5+Bb5:1.5 Bb5:1.5 Gb5:3'), .5);
put(hands, phrase(19, 0, 'Gb5:3 Eb5:3 Gb5:4 C5+Eb5 C5+Eb5 C5+Eb5 C5+Eb5 C5+Eb5 C5+Eb5:3'), .5);
put(hands, phrase(23, 1.5, 'Db5:4.5 Gb5+Bb5:3'), .46);
put(hands, phrase(24, 1, 'Gb5 Gb5 Gb5 Gb5 Ab5 Gb5 Bb5 Bb5'), .5);
put(hands, phrase(25, 0, 'F4+Ab4+Db5+F5+Ab5:6 E4+Ab4+Bb4+Db5+E5+Ab5:3 Eb4+Gb4+Ab4+Db5+Eb5+Ab5:6 Eb4+Gb4+C5:3'), .65, { roll: .12 });
// WATER: the arpeggios, a pedal to each dotted quarter
const flow2 = (bar, e, text, k = .58, until = by3) => put(hands, run(bar, e, text), k, { until }), flow = (bar, ...a) => flow2(bar, 0, ...a);
const rest = (bar, e, text, k) => put(hands, run(bar, e, text), k, { until: by3 });     // (a six whose first note is the string bass's: Db2, F2, Ab2)
rest(28, .5, 'Ab2 Db3 F3 Ab3 Db4', .62); rest(28, 3.5, 'C3 F3 Ab3 C4 F4', .62); rest(28, 6.5, 'E3 Ab3 B3 Ab4 E4', .62);
rest(29, .5, 'Ab2 Db3 F3 Ab3 Db4  F4 Ab4 F4 Db4 Ab3 F3  Ab3 F3 Db3 Ab2 Db3 Ab2', .62);
put(hands, run(30, .5, 'Bb2 Eb3 G3 Bb3 Eb4  G4 Eb4 Bb3 G3 Eb3 Bb2'), .7, { until: by9 }); put(hands, run(30, 6.5, 'Bb2 Eb3 G3 Eb3 Bb2'), .7, { until: by9 });     // (its Eb2s are the bass's)
put(hands, [...run(34, .5, 'Gb4 Bb4'), ...run(34, 2, 'Gb5 Bb5'), ...run(34, 3.5, 'Gb4 Bb4'), ...run(34, 5, 'Gb5 Bb5'), ...run(34, 6, 'C4 E4 Ab4 C5 E5 Ab5')], .72, { until: by3 });
// TIDE: C sharp minor, the echo an octave under the tune, the figures under that
put(hands, [...run(37, 1.5, 'C#5 G#5 E5'), ...run(37, 4.5, 'E5'), ...run(37, 5.5, 'G#5'), ...run(37, 7.5, 'E5+G#5'), ...run(37, 8.5, 'B5')], .56);
put(hands, [...run(37, 0, 'C#4 E4 G#4 B4'), ...run(37, 3, 'E4 G#4 B4 C#5'), ...run(37, 6, 'G#4 B4 C#5')], .56, { until: by3 });
flow(38, 'G#4 A4 C#5 G#5 C#6 A5  F#4 A4 C#5 F#5 C#6 A5  F#4 A4 C#5 F#5 C#6 A5', .44);
flow(39, 'F#4 A4 C#5 F#5 C#6 A5  F#4 A4 C#5 F#5 C#6 A5  E4 A4 C#5 E5 C#6 C#5', .48);
put(hands, [...run(40, 0, 'B3 D#4 F#4'), ...run(40, 2, 'C#5 A4')], .42, { until: by3 });      // (its F#4 is written twice, a sixteenth apart: one hammer, once)
flow2(40, 3, 'A3 C#4 E4 F#4 C#5 A4  G#3 C#4 E4 A4 E5 A5', .4);
flow(41, 'F#3 C#4 E4 F#4 A4 C#5 E5 F#5 E5 C#5 A4 F#4 E4 F#4 E4 C#4 A3 F#3', .5, by9);
put(hands, run(42, .5, 'C#3 E3 F#3 A3 C#4 E4 C#4 A3 F#3 E3 C#3'), .74, { until: by9 }); put(hands, [6.5, 7.5, 8.5].flatMap(e => run(42, e, 'C#3')), .7);
put(hands, phrase(42, 6, 'A3:3'), .7);
// CALM: the Ab rocks; the tune lies in the middle of it, and it is the grand's own (the belt and the bowls are its shadow)
put(hands, phrase(43, 0, 'Gb3:2 Ab3 Bb3:2 Db4 C4:3'), 1.15); put(hands, phrase(47, 0, 'Gb3:2 Ab3 Bb3:2 Db4 C4:3'), 1.1);
put(hands, run(43, 0, 'Ab2 Eb3 Ab2 Eb3 Ab2 Eb3 Ab2 Eb3 Ab2 Eb3 Ab2 Eb3 Ab2 Eb3 Ab2 Eb3 Ab2 Eb3'), .36, { until: s => s + 1 });
put(hands, [...run(47, .5, 'Eb4 Gb4 Bb4 Gb4 Eb4'), ...run(47, 3.5, 'Eb4 Gb4 Bb4 Gb4 Eb4')], .6, { until: by3 });
put(hands, run(47, 6, 'C4 Eb4 Gb4 Bb4 C5 Eb5'), .62, { until: by3 });
flow(49, 'Gb4 Bb4 Db5 Eb5 Gb5 Bb5  Gb4 Bb4 Db5 Eb5 Gb5 C6  Gb4 Bb4 Db5 Eb5 Gb5 Bb5', .66);
flow(50, 'Gb4 A4 Db5 Eb5 Gb5 A5  Gb4 A4 Db5 Eb5 Gb5 B5  Gb4 A4 Db5 Eb5 Gb5 A5', .64);
// RETURN: one arpeggio opens each bar, and is left to ring
put(hands, [...run(51, 0, 'F4 Ab4 C5 F5 Ab5 C6'), ...run(52, 0, 'F4 A4 C5 Eb5 F5 A5'), ...run(53, 0, 'F4 Ab4 Bb4 Db5 F5 Ab5'), ...run(54, 0, 'Eb4 Gb4 Ab4 C5 Eb5 Gb5')], .5, { until: by9 });
put(hands, phrase(59, 0, 'Ab2 F3+Ab3:2'), .62, { until: by9 }); put(hands, phrase(59, 2, 'F4+Ab4:7'), .66); put(hands, phrase(59, 3, 'B3:6'), .62);                 // (Cb: the one new note)
put(hands, phrase(60, 0, 'Db3 Db3+Gb3+Bb3+Db4:8'), .62, { until: by9, roll: .05 }); put(hands, phrase(60, 1, 'Gb4+Bb4:8'), .62);
put(hands, phrase(63, 1, 'Ab3:2 Db4+F4:3 Ab3+Db4+F4:3'), .66, { roll: .04 });
put(hands, phrase(64, 1, 'Bb3+Db4:2 Eb3+Gb4+Bb4:3 Eb4+Db4+Gb4:3'), .68, { roll: .04 });
put(hands, phrase(65, 0, 'Ab2:1.5 Eb3:1.5'), .7, { until: by3 }); put(hands, phrase(65, 1, 'C4+Gb4:2 C5+Ab4:3 C4+Gb4+Ab3:3'), .68, { roll: .04 }); put(hands, phrase(65, 3, 'Ab5:3'), .7);
// THE LAST PAGE
flow(66, 'Db2 Ab2 Db3 F3 Ab3 Db4  F2 C3 F3 Ab3 C4 F4  Db2 Ab2 Db3 F3 Ab3 Db4', .56);
flow(68, 'Bb2 F3 Bb3 Db4 F4 Bb4  Db3 F3 Bb3 Db4 F4 Bb4  Bb2 F3 Bb3 Db4 F4 Bb4', .56);                                            // (ours: B flat minor, for the tune's 6 and 3)
flow(69, 'F3 C4 F4 Ab4 C5 F5  Ab3 B3 E4 Ab4 B4', .54); put(hands, phrase(69, 5.5, 'E5:3.5'), .6);
put(hands, run(70, 0, 'Ab3 B3 E4 Ab4 B4'), .5, { until: s => by9(s) - 3 }); put(hands, phrase(70, 2.5, 'E5:3.5 Ab2:3'), .6);
put(hands, [...run(71, 0, 'Db2 Ab2 Db3 F3 Ab3 Db4'), ...phrase(71, 3, 'F4 Ab4 Db5 F5 Ab5 Db6')], .9, { until: by9 });
put(hands, phrase(72, 0, 'Db4+Ab4+Db5+F5+Ab5+Db6:9'), .88, { roll: .22 });                   // (after the arpeggio has finished: its Db6 stands alone for more than a beat)

// GLASS HARP (twelve glasses): the light on the long notes
const glass = (bar, e, text, k = .8) => put('glassharp', phrase(bar, e, text), k, { hold: .97 });
glass(1, 2, 'Ab5:4 F5:4 -:2 Eb5:7 -:3.5 F5:3 Db5:2.5 -:2 C5:6', .7);                                                         // (under the moving eighths, nothing: they are the belt's alone)
glass(25, 0, 'F5+Ab5:6 Db5+Ab5:3 Db5+Ab5:6 C5+Eb5:3', .5);
glass(47, 0, 'Eb5:6 Gb5:3 Eb6:12 - - - Eb6:3', .8);
glass(51, 3, 'Ab5:3 F6:4 -:2 Eb6:7 -:3.5 F6:3 -:4.5 C5:6', .55);
glass(59, 3, 'Ab5:3 F5:4 -:2 Eb5:6', .7);
glass(66, 0, 'Ab4:2 Db5 C5:3 Ab4:3 Bb4:6 F4:4', 1.05);                                                                 // the marble's tune
glass(71, 0, 'F5+Ab5:9', .85); glass(72, 0, 'Db5+F5+Ab5:6', .55);                                                          // (and let go: what is left is struck strings)

// BOWLS (eight, Db4 down to Eb3): Debussy's bass line, one bowl a step; at the end, home
const bowl = (bar, e, text, k = .8) => put('bowls', phrase(bar, e, text), k, { hold: .92 });
bowl(5, 0, 'Db4:6 C4:3 Bb3:6 A3:3 Ab3:6 Gb3:3 F3:6 Eb3:3', .8);
bowl(15, 0, 'Eb3:9 Eb3:9 Ab3:9 A3:9', .55);
bowl(47, 0, 'Eb3:9', .32); bowl(49, 0, 'Gb3:9 Gb3:9', .8);                                    // (not his Ab: it would lie inside the tune)
bowl(51, 0, 'F3:9 F3:9 F3:9 Eb3:9 Db4:9 Gb3:9 F3:9 Eb3:9 Ab3:9', .55);
bowl(66, 0, 'Db4:9 Bb3:9 F3:3 Ab3:6 Ab3:9 Db4+Ab3:9', .7); bowl(72, 0, 'Ab3+Db4:7', .4);

// BOW WHEEL, con sordina: it is only there when the water rises
const bow = (bar, e, text, k = .6) => put('bowwheel', phrase(bar, e, text), k, { hold: .96 });
bow(19, 0, 'C4+Eb4+Gb4:9 C4+Eb4+Gb4:9 Bb3+Db4+Gb4:9 Bb3+Db4+Gb4:9', .6); bow(25, 0, 'Ab3+Db4:6 Ab3+Db4+E4:3 Eb3+Ab3+Db4:6 Eb3+Ab3+C4:3', .32);      // (the great chords are struck, and ring: it only holds them up)
bow(37, 0, 'G#3+C#4+E4:9 A3+C#4:3 A3+C#4+F#4:6 A3+C#4+F#4:9 A3+D#4+F#4:3 A3+C#4+E4:3 G#3+C#4+E4:3 A3+C#4+E4+F#4:9 A3+C#4+F#4:6', .62);

// STRING BASS: the depth under the swells
const low = (bar, e, text, k = .8) => put('bass', phrase(bar, e, text), k);
low(15, 0, 'Eb2:18 Ab2:9 A2:9 Db2:9 Eb2:9 F2:9 Eb2:6 Ab2:3', .85);
low(28, 0, 'Db2:3 F2:3 Ab2:3 Db2:9 Eb2:6 Eb2:3', .72);
low(38, 3, 'F#2:12 - - - B2:3 A2:3 G#2:3', .62); low(41, 0, 'F#2:3 F#2:6', .85); low(42, 0, 'F#2:6 F#2 F#2 F#2', .62);      // (tied through 41 in the score; a string dies, so it is struck again under the cascade)
low(49, 0, 'Gb2:18', .7); low(59, 0, 'Db2:9 Gb2:9', .75); low(63, 0, 'F2:9 Eb2:9 Ab2:9 Db2:3 F2:3 Db2:3', .75); low(71, 0, 'Db2:9 Db2:9', .9);

// (one strike per note per instant: where two lines meet on a pitch the louder one is played, held as long as the longer)
for (const k of Object.keys(P)){ const best = new Map(); for (const e of P[k]){ const id = e[0].toFixed(3) + e[1], o = best.get(id); best.set(id, o ? [e[0], e[1], Math.max(o[2], e[2]), Math.max(o[3], e[3])] : e); }
  P[k] = [...best.values()].sort((a, b) => a[0] - b[0] || num(a[1]) - num(b[1])); }

const alto = chain(UNDER, .56);
const SECTIONS = [['moonrise', at(1, 1)], ['descent', at(5)], ['rubato', at(15)], ['climb', at(19)], ['crest', at(25)], ['water', at(28)], ['tide', at(37)], ['peak', at(41)],
                  ['calm', at(43)], ['return', at(51)], ['cadence', at(63)], ['tune', at(66)], ['farewell', at(69)], ['last', at(72)], ['end', T]];


// ---- THE FILM (src/film/cameras.js): [beat, cut | glide, eye, aim, lens]. 39 slow shots, one move each; cuts on his bars.
//      The whole moon is spent sparingly: after the peak it is there for the boat, the harp, the return and the farewell; between them only its light, or its image --------
const FILM = [
  [-6.5, 'c', -4.5, 5, 6, -9.3, 4.5, -17, 54], [5, 'g', .5, 8.4, 28, -4.8, 2.4, -17.6, 51], [18.49, 'g', 14, 16, 64, -4, 2, -20, 48],   // it falls out of its port in the dark; its first ring uncovers the moon in the lake; back and up until the whole pool is there
  [18.5, 'c', -9.6, -3.6, 5.6, 2.3, -3, -3.5, 36], [27.49, 'g', -8, -3.9, 4, 2.4, -3.4, -3, 34],   // the thirds: each note a drop that meets its reflection
  [27.5, 'c', 15.21, -2.6, 12.34, 23, -3.2, 10, 40], [35.89, 'g', 19.04, -2.9, 14.75, 24.35, -3.2, 10.65, 38],   // the glass harp holds what they leave
  [35.9, 'c', 26.6, -1.4, -7.86, 32.81, -3, -13.06, 46], [40.99, 'g', 30.2, -.7, -6.7, 33.05, -3.05, -13, 44],   // DESCENT: a bowl a step
  [41, 'c', 44, 7.7, 12.6, 28, -6, -16, 46], [62.39, 'g', 44.4, 7.2, 14, 28, -6, -16, 46],   // … and the moon under them sinks a step with each
  [62.4, 'c', -50.5, 2.6, 54, -46, -6, 31, 46], [68.5, 'g', -49.8, 3.1, 55.4, -45.8, -5.8, 31, 45], [72.89, 'g', -49.8, 3.1, 55.4, -45.8, -5.8, 31, 45],   // bar 8: the boat, lying on the moon
  [72.9, 'c', -26.5, -2, 14, -22.5, 1.5, 8.5, 40], [81.39, 'g', -27.6, -1.6, 13, -22.7, 1.4, 8.7, 39],   // RUBATO: the notes inside the octaves
  [81.4, 'c', 16, 22, 12, 13, -5.5, -2, 46], [90.29, 'g', 17, 26, 12, 11, -5.5, -2, 46],   // one drop, struck ten times: from above
  [90.3, 'c', 18.5, 2.2, -25.2, 21.8, 4.2, -31, 34], [98.29, 'g', 20, 2.7, -24.6, 21.9, 4.4, -31, 32],   // CLIMB: the bow comes down on the wheel
  [98.3, 'c', -39, 9.5, 15, -35.4, -4, -14, 36], [105.99, 'g', -38, 9.8, 16, -35.2, -4.2, -14, 35],   // the great A, cut out of the drowned moon
  [106, 'c', -33, -4, 38, -7, -.5, 0, 50], [121.19, 'g', -24, 8, 45, -2, 2, -8, 48],   // up from the water with the crescendo
  [121.2, 'c', 14, 15, 62, -4, 3, -20, 48], [131.19, 'g', 4, 20, 70, -4, 4, -20, 50],   // CREST: the great chords, all of it
  [131.2, 'c', 6.5, 1.9, 22.4, -2.6, 2.4, -4, 45], [142.39, 'g', 4.6, 1.4, 21.6, -3.2, 2.8, -4, 43],   // … and the last two of them over the strings that sing them
  [142.4, 'c', -10, -3, -4, -88, 72, -92, 40], [149.69, 'g', -11, -2.9, -5, -78, 80, -104, 40],   // WATER: the first stones of the roof light, one a note
  [149.7, 'c', -.31, .1, 21.6, .81, -1.3, 13.24, 36], [156.59, 'g', 1.81, .3, 20.9, 1.17, -1.3, 13.05, 36],   // the arpeggio is marbles
  [156.6, 'c', -6.2, 3, -7, -.4, 6.5, -18, 42], [163.89, 'g', -2, 3.4, -6.6, .2, 6.9, -18, 42],   // the tune among its plates
  [163.9, 'c', -20.95, 1.5, 16.01, -23, .7, 9, 43], [171.19, 'g', -18.61, 2.1, 14.87, -23, .6, 9, 42],   // the harp over the moon, still drowned
  [171.2, 'c', -21, -3.8, -8, -25, 4.5, -60, 47], [184.79, 'g', -23, -3.6, -11, -26, 9, -60, 46],   // TIDE: it breaks the surface, a step for each step of the bass
  [184.8, 'c', 16, -2.5, -15.5, 17.5, 3.5, -31.3, 48], [189.29, 'g', 17, -2, -16.2, 17.7, 3.9, -31.3, 48],   // the wheel beside it
  [189.3, 'c', -34, -4.2, -24, -28, 13.5, -80, 52], [197.89, 'g', -34, -4.1, -25, -28, 14.5, -80, 52],   // … and up past the stones: nothing moves now but the moon
  [197.9, 'c', -22.5, 9, 68, -18, 14, -30, 44], [206.79, 'g', -25, 10.5, 72, -18.5, 14, -30, 44],   // PEAK: before, the blow, after, in one take: it tears free, and its light runs out over the hall
  [206.8, 'c', -17, -3.6, -38, -23, 15, -110, 52], [216.69, 'g', -17.5, -3.2, -35, -23, 15, -110, 52],   // … and the wave it made comes in, and goes by
  [216.7, 'c', -3, -1.35, 19.5, 1.6, -2.25, 14, 33], [225.39, 'g', -2.28, -1.75, 18, 2.23, -2.3, 13.95, 34],   // CALM: the tune is the grand's own, a marble for each note of it
  [225.4, 'c', -42, -2.6, 45, -35, 10, -40, 54], [233.59, 'g', -39, -1.8, 47, -34, 11, -40, 54],   // the boat
  [233.6, 'c', 16.5, -2.9, 14.5, 24, -1.8, 9, 38], [240.39, 'g', 17.8, -2.7, 15.6, 24, -1.8, 9, 37],   // long glass notes, lit from where the moon is
  [240.4, 'c', -22, -1, 17.4, -22.8, 2.6, 9, 42], [246.49, 'g', -23.4, -.8, 17.8, -23.4, 2.9, 9, 42],   // the moon through the strings
  [246.5, 'c', -52, -4, 14, -12, 9, -70, 52], [255.19, 'g', -50, -3.8, 17, -12, 11, -70, 52],   // the light goes back into the moon, and the roof is a sky
  [255.2, 'c', 20, 8.4, -8.6, 9.8, 10.2, -24, 50], [273.19, 'g', 21, 8.8, -8.2, 10.2, 10.4, -24, 49],   // RETURN: the marble sings, in the dark beside it
  [273.2, 'c', -21, 5.4, 25, 4, -3, 10, 40], [280.59, 'g', -18, 4.6, 24.4, 3.6, -3, 10.4, 39],   // an arpeggio, left to ring
  [280.6, 'c', 13.4, -4.6, -36.4, 90, 8, -118, 38], [288.79, 'g', 13.9, -4.5, -38.4, 90, 8.5, -118, 38],   // the next one climbs the far shore, and nothing else moves
  [288.8, 'c', -16, -3.8, 3, -7, 7.5, -55, 52], [309.29, 'g', -17.8, -3.2, 3.4, -7.6, 8.4, -55, 52],   // three octaves of one note, then the thirds, where they began: the one new note under them
  [309.3, 'c', 34, -3.4, 8, -2, -21, -50, 48], [320.19, 'g', 31, -3, 9, -2, -20, -50, 48],   // CADENCE: three steps up, and all of it upside down
  [320.2, 'c', 7.4, 1.9, 24.4, -2, 2.7, -4, 46], [338.39, 'g', 5, 1.4, 22, -2.6, 3.3, -4, 45],   // … over the strings, to the marble
  [338.4, 'c', -15, 3, -4, -6, 6.8, -20, 50], [346.89, 'g', -14, 2.8, -3.2, -6, 6.8, -20, 50],   // THE MARBLE'S TUNE
  [346.9, 'c', -20, -4, -8, -23, 45, -90, 52], [356.79, 'g', -20, -3.6, -5, -23, 48, -90, 52],   // … and its six stones, gold in the roof over the moon
  [356.8, 'c', -23, -3.6, -11, -26, 10, -60, 47], [366.39, 'g', -21, -4, -8, -25, 5, -60, 48],   // FAREWELL: the moonrise, backwards
  [366.4, 'c', -50, -3.2, 41, -38, 2.4, 0, 50], [377.39, 'g', -51, -2.8, 43, -37, 3, 0, 50],   // the boat again; the fireflies go out
  [377.4, 'c', 0, 8, 60, 0, 8, -60, 52], [389.29, 'g', 0, 9, 63, 0, 8, -60, 52],   // the last arpeggio, four octaves, all along the shore
  [389.3, 'c', 11.5, 3, 0, 4.4, 4.6, -18, 50], [394.1, 'g', 10, 2.2, -1, 4.5, 2.9, -17, 59], [397.15, 'g', 7.6, .3, -6.4, 4.6, -3.4, -15.8, 54], [401.2, 'g', 6.4, -.35, -8.4, 4.9, -4.2, -15.6, 50], [411, 'g', 6, -.5, -9, 4.9, -4.3, -15.6, 49],   // the last chord: it lets go, meets its reflection, and puts the light out. One firefly comes to look
];

export default {
  label: 'Clair de lune', sub: 'Debussy · the moon pool',
  bpm: 150, barBeats: 9,
  scale: ['C#', 'D#', 'F', 'F#', 'G#', 'A#', 'C'],
  room: 'moonpool',
  album: { n: 8, note: 'G#4' },
  mix: {},
  master: { near: .2, trim: 1.1, fade: 1,                                                        // (the shape of the whole, over the limiter)
    gain: [[0, -5.5], [at(5), -5], [at(8), -6], [at(15), -6], [at(19), -5], [at(24), -4], [at(25, -1), -3.4], [at(25), -3], [at(26), -4], [at(28), -6], [at(30), -3.5], [at(34), -5], [at(37), -4.5], [at(39), -2.5], [at(40), -1.5], [at(41, -.5), -.8], [at(41), .7], [at(41, 8), 0], [at(42), -1],
           [at(43), -5], [at(49), -6.5], [at(51), -7.5], [at(59), -6.5], [at(63), -6], [at(65), -4.5], [at(66), -5.5], [at(69), -5], [at(71), -4.5], [at(72), -4.5], [T - 9, -5], [T - 6, -9], [T - 3.5, -20], [T - 2.6, -40]],
    width: [[at(40), 0], [at(41), 1.8], [at(41, 8), 1.8], [at(42, 4), 0]] },          // (the blow is the widest place, not the narrowest)
  // the stage, by hand: rafts far apart on black water. The grand is alone in front; the belt far behind it, across the
  // open lane where the tune's drops land (rooms/moonpool-score.js LANE); the two tall ones at the back
  stage: { belt: [0, -20, 0], dulcimer: [0, 13, .5], harpcolumn: [-23, 9, .45], glassharp: [23, 10, -.45],
           bass: [-35, -14, .6], bowls: [33, -13, -.3], bowwheel: [22, -31, -.3] },
  film: FILM, filmCarry: true,
  melody: chain(LEAD, .78),
  alto: { delay: r4(WARP(UNDER[0].s)), notes: alto },
  parts: P,
  // for the room (cues.world): all in beats
  world: {
    bars: BARS.map(b => [at(b), b]),                                     // [beat, the bar of his score]
    sections: SECTIONS,
    loud: Array.from({ length: 4 * BARS.length }, (_, i) => { const s = Math.max(0, i * 2.25 - 1); return [r4(WARP(s)), +LOUD(s).toFixed(3)]; }),      // the tide itself, 0..1
    tune: phrase(66, 0, 'Ab4:2 Db5 C5:3 Ab4:3 Bb4:6 F4:3').map(x => [r4(WARP(x.s)), x.n[0]]),                                                  // the marble's own
    descent: P.bowls.filter(e => e[0] >= at(5) && e[0] < at(15)).map(e => [e[0], e[1]]),                                                       // eight steps down
    ascent: UNDER.filter(x => x.s >= S(37) - 1e-6 && x.s < S(41) - 1e-6).map(x => r4(WARP(x.s))),                                              // the bass that walks under the tide: a step of the moon each
    farewell: [[69, 0], [69, 3], [69, 6], [70, 0], [70, 3], [70, 6], [71, 0], [71, 3], [71, 6]].map(q => at(...q)),                             // … and back down, a dotted quarter at a time
    crest: at(25), peak: at(41), last: at(72), end: T,
    marble: { up: 9.03, pad: [-8.72, -16.38, -10.05], drain: [4.5, -15.38, 397.09] },   // [x, z, beat] where it lands and where it leaves (album-shoot info; they follow the belt's place and the lead)
    notes: Object.fromEntries(Object.entries(P).map(([k, l]) => [k, l.map(e => [e[0], num(e[1]), e[2]])])),                                    // every strike of every machine: [beat, midi, vel] (the lake's rings)
  },
};
/** at(bar, eighth) → beat, in Debussy's own bar numbers (only the bars in BARS) · every bar's beat · the sections */
export const _form = { at, T, BARS, bars: BARS.map(b => [b, at(b)]), sections: Object.fromEntries(SECTIONS), tempo: s => TEMPO(s), loud: s => LOUD(s) };
