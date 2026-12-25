/* JUPITER, THE BRINGER OF JOLLITY — Gustav Holst (The Planets, op. 32, written 1914, printed 1921), abridged
   for one marble and an orrery. Album track 9. The notes were read bar by bar from the first full score
   (Curwen / Goodwin & Tabb, London 1921, public domain); docs/album/jupiter.md says which page gave what.

   TIME. One tempo, 144, and Holst's own gear change: at the Andante maestoso he writes "crotchet = the old
   minim", so the hymn's quarter is exactly two of ours (72 bpm) and one of its bars is six beats. Every
   section here is a whole number of sixes: three bars of the 2/4, two of the dance, one of the hymn.

   FORM (beats)
     WHEELS    0–12     the ostinato: E G A | A C D | E G A | A C D, four wheels, one beat apart
     HORNS    12–24     the horn tune (1st tune), molto pesante · 25 one C chord · 26–30 the wheels climb again
     BLAZE    30–54     the tune in the basses under all the wheels · 43 the E major shout · 48 the fanfare down
     DANCE    54–102    the 3/4: eight bars of horns over dry downbeats, eight bars of everybody
     FALL    102–110    F sharp over B flat, fff; it breaks up into the drum's rhythm and dies away
     GUEST   110–124    THE MARBLE'S TUNE in E flat, very quietly: its last note IS the hymn's first
     HYMN    124–270    A A' (hushed) · B (opening out) · A A' (immense), left hanging on F over B flat as Holst leaves it
     RETURN  270–288    C major, the wheels, the tune in the basses, the run up four octaves
     CODA    288–324    the Presto: fourths, the hammered rhythm, C–F–B flat, a bar of silence, one chord */

// ---- helpers ---------------------------------------------------------------------------------
const PC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const num = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
const name = k => PC[((k % 12) + 12) % 12] + (Math.floor(k / 12) - 1);
const up = (n, s) => name(num(n) + s);
const r4 = x => +x.toFixed(4);
const v2 = x => +Math.max(.05, Math.min(1, x)).toFixed(2);
const sum = l => l.reduce((s, [, d]) => s + d, 0);
/** a phrase as text: 'Eb4 1  F4 .5' → [[note, beats], …]; '-' is a rest; flats are written as flats (the format wants sharps); 't' = a third */
const P_ = s => { const w = s.replace(/\|/g, ' ').trim().split(/\s+/), out = []; for (let i = 0; i < w.length; i += 2) out.push([w[i] === '-' ? '-' : name(num(w[i])), w[i + 1] === 't' ? 1 / 3 : +w[i + 1]]); return out; };
const tr = (line, s) => line.map(([n, d, v]) => v === undefined ? [n === '-' ? n : up(n, s), d] : [n === '-' ? n : up(n, s), d, v]);
const rep = (line, k) => Array.from({ length: k }, () => line).flat();
/** a hairpin over a chained line, with the bar's lilt (bar = beats in a bar) */
const dyn = (line, v0, v1 = v0, bar = 3) => { const T = sum(line); let b = 0; return line.map(([n, d]) => {
  const v = v0 + (v1 - v0) * b / T, on = Math.abs(r4(b) % bar) < 1e-3 ? 1 : r4(b) % 1 ? .84 : .92; b += d; return [n, d, v2(v * on)]; }); };
/** a chained line → pinned events (rests drop out; hold = how much of each note is held, max = its longest, in beats) */
const pin = (line, at, v0 = .7, v1 = v0, { hold = .95, bar = 3, max = 99, sfx = '' } = {}) => { let b = 0; const out = [], T = sum(line); for (const [n, d] of line){
  if (n !== '-'){ const on = Math.abs(r4(b) % bar) < 1e-3 ? 1 : r4(b) % 1 ? .84 : .92; out.push([r4(at + b), n + sfx, v2((v0 + (v1 - v0) * b / T) * on), r4(Math.min(max, d * hold))]); } b += d; } return out; };
const chord = (at, notes, v, d, { roll = 0, sfx = '' } = {}) => notes.split(' ').map((n, i) => [r4(at + i * roll), name(num(n)) + sfx, v2(v * (1 - .02 * i)), r4(d - i * roll)]);

/** a hand-drawn swell over a chained line or a list of pinned events: pts = [[beat, gain], …], straight between them */
const swell = (l, at, pts) => { let b = at; return l.map(e => { const pin_ = typeof e[0] === 'number', x = pin_ ? e[0] : b, o = e.slice(); if (!pin_) b += e[1]; let g = pts[0][1]; for (let i = 1; i < pts.length; i++) if (x >= pts[i - 1][0]) g = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * Math.min(1, (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); o[2] = v2(o[2] * g); return o; }); };
/** the hushed tune leans on the first note of its odd bars (they are its lowest and barest) */
const lean = l => { let b = 0; return l.map(e => { const pinned = typeof e[0] === 'number', at = pinned ? e[0] - 126 : b, o = e.slice(); if (!pinned) b += e[1]; if (Math.abs(at / 12 - Math.round(at / 12)) < 1e-3) o[2] = v2(o[2] * 1.18); return o; }); };

// ---- the form ------------------------------------------------------------------------------------
const S = { wheels: 0, horns: 12, climb: 26, blaze: 30, shout: 43, fanfare: 48, dance: 54, danceAll: 78, fall: 102, guest: 110,
  pickup: 124, hymn: 126, hymnA2: 150, hymnB: 174, great: 222, greatA2: 246, hang: 262, back: 270, backTune: 276, rush: 284,
  coda: 288, hammer: 296, call: 304, last: 312, hush: 316, end: 318, T: 324 };
const Y = n => S.hymn + 6 * n;                                                     // hymn bar 0..23 → its first beat
const DB = n => S.dance + 3 * n;                                                   // dance bar 0..15

// ---- HOLST, first section (pp. 73–76). Written at the horns' pitch --------------------------------
const TUNE = P_(`A3 .5 B3 1 G3 1 B3 .5 A3 1 | B3 .25 C4 .25 A3 .25 B3 .25 C4 .75 G3 1.25 B3 .5 A3 .5
                 | G3 .25 A3 .25 C4 .25 E4 .25 G4 .75 G4 .25 | A3 .5 B3 1 G3 .5`);     // 12 beats (the last bar as at the tutti: short)
const FAN = P_('G5 .5 F5 1 C5 1 E5 .5 D5 1 | C5 .5 B4 .5 A4 .5 G4 .5');               // 6: rehearsal I, top line
const FANB = P_('D3 .5 E3 1 F3 1 A3 .5 C4 1 | E4 .5 F4 .5 G4 .5 A4 .5');              //    … and the bass climbing to meet it
const BACK = P_('A3 .5 B3 1 G3 1 B3 .5 A3 1 | B3 t C4 t A3 t B3 .5 C4 1 A3 .5 B3 .75 A3 .25');   // the tune as it returns (p. 97)
// the four wheels of the ostinato: three notes against four, each a beat after the one below
const WHEEL = [['E4', 'G4', 'A4'], ['A4', 'C5', 'D5'], ['E5', 'G5', 'A5'], ['A5', 'C6', 'D6']];
/** wheel w turning over beats a..b (its phase is always counted from `from`), v0 → v1, the first of each three leaning */
const spin = (w, a, b, v0, v1 = v0, from = a, tpl = WHEEL[w]) => { const out = []; for (let i = Math.round((a - from) * 4); from + i / 4 < b - 1e-6; i++){ const t = from + i / 4;
  out.push([r4(t), tpl[((i % 3) + 3) % 3], v2((v0 + (v1 - v0) * (t - a) / (b - a)) * (i % 3 ? .78 : 1)), .22]); } return out; };

// ---- the dance (p. 83) and its counter-tune (pp. 87–88). 24 beats each --------------------------------
const DANCE = P_(`G4 1 D4 1 E4 1 | F4 1 E4 1 D4 1 | G4 1 D4 1 E4 1 | A3 1 B3 1 C4 1
                | G4 1 D4 1 E4 1 | F4 .5 G4 .5 A4 1 G4 t A4 t G4 t | F4 1 E4 t F4 t E4 t D4 1 | A3 t G3 t A3 t B3 1 C4 1`);
const COUNTER = P_(`- 1 A4 .5 B4 .5 G4 1.5 B4 .5 A4 2 | - 1 A4 t B4 t G4 t A4 .75 B4 .25 | C5 1 B4 1 A4 1
                  | - 1 A4 .5 B4 .5 G4 1.5 B4 .5 A4 2 | A4 .5 B4 .5 G4 .5 A4 .5 B4 .75 G4 .25 | C5 1 B4 1 A4 1`);
const DCH = ['G', 'F', 'G', 'D', 'G', 'F', 'G', 'D'], DROOT = { G: 'G3', F: 'F3', D: 'D3' };
const FOURTHS = ['A5', 'D6', 'D5', 'G5', 'C6', 'E5'];                               // the running quavers over it, one bar

// ---- THE HYMN (pp. 91–94), at the octave Holst starts it. In OUR beats: his crotchet is 2 -----------------
const HA  = P_('C4 2 C4 1 Eb4 1 D4 1.5 Bb3 .5 | Eb4 1 F4 1 Eb4 2 D4 2 | C4 1 D4 1 C4 2 Bb3 2 | G3 4 G3 1 Bb3 1');
const HA2 = P_('C4 2 C4 1 Eb4 1 D4 1.5 Bb3 .5 | Eb4 1 F4 1 G4 2 G4 2 | G4 1 F4 1 Eb4 2 F4 2');
const HB  = P_(`F4 2 F4 2 Eb4 1 G4 1 | F4 2 Bb3 2 Bb4 1 G4 1 | F4 2 F4 2 G4 1 Bb4 1 | C5 4 C5 1 D5 1
              | Eb5 2 D5 2 C5 2 | Bb4 2 Eb5 2 G4 2 | F4 1 Eb4 1 F4 2 G4 2 | Bb4 4`);
const HYMN_A = [...HA, ...HA2, ...P_('Eb4 4 Bb4 1 G4 1')];                          // 48 beats, with B's upbeat
const HYMN_G = [...HA, ...HA2.slice(0, -1), ['F4', 8]];                             // 46+: the great statement, ending on the held F
/* the bass and the harmony, a crotchet at a time: [his beat 1–3, bass, chord (low to high, in the tenor)] per bar.
   A: Ab | Bb   Eb/G | g   Ab | Bb   c | g/Bb   … the bass walks A flat, B flat, G; the only E flat in it is a passing quaver (bar 6, printed p. 91).
   A null chord = the bass moves on under the chord that is already sounding (chordsOf leaves it out). */
const HARM_A = [
  [[0, 'Ab2', 'Eb3 Ab3 C4'], [2, 'Bb2', 'F3 Bb3 D4']], [[0, 'G2', 'Eb3 Bb3 Eb4'], [2, 'G2', 'G3 Bb3 D4']],
  [[0, 'Ab2', 'Eb3 Ab3 C4'], [2, 'Bb2', 'F3 Bb3 D4']], [[0, 'C3', 'Eb3 G3 C4'], [2, 'Bb2', 'D3 G3 Bb3']],
  [[0, 'Ab2', 'Eb3 Ab3 C4'], [2, 'Bb2', 'F3 Bb3 D4']], [[0, 'G2', 'Eb3 Bb3 Eb4'], [2, 'Eb2', 'Eb3 Bb3 G4'], [2.5, 'G2', null]],
  [[0, 'Ab2', 'Ab3 C4 G4'], [2, 'C3', 'Ab3 C4 F4']], [[1, 'Eb3', 'G3 Bb3 Eb4'], [2, 'G3', 'Bb3 Eb4 G4']]];
const HARM_B = [
  [[0, 'Bb3', 'D4 F4 Bb4'], [2, 'C4', 'Eb4 G4 C5']], [[0, 'D4', 'D4 F4 Bb4'], [2, 'G2', 'Eb4 G4 Bb4']],
  [[0, 'Bb2', 'D4 F4 Bb4'], [2, 'Eb3', 'Eb4 G4 Bb4']], [[0, 'Ab3', 'Eb4 Ab4 C5'], [1, 'G3', 'Eb4 G4 C5'], [2, 'F3', 'F4 Ab4 C5']],
  [[0, 'C4', 'Eb4 G4 C5'], [1, 'Bb3', 'D4 F4 Bb4'], [2, 'Ab3', 'C4 Eb4 Ab4']], [[0, 'G3', 'Bb3 Eb4 G4'], [1, 'F3', 'C4 Eb4 Ab4'], [2, 'Eb3', 'Bb3 Eb4 G4']],
  [[0, 'Ab3', 'C4 F4 Ab4'], [1, 'F3', 'C4 F4 Ab4'], [2, 'Eb3', 'C4 Eb4 G4']], [[0, 'D3', 'D4 F4 Bb4'], [1, 'C3', 'Eb4 G4 C5'], [2, 'Bb2', 'Eb4 G4 Bb4']]];
const HARM_G = [...HARM_A.slice(0, 6), [[0, 'Ab2', 'Ab3 C4 G4'], [1, 'C3', 'Ab3 C4 Eb4'], [2, 'Bb2', 'F3 Bb3 F4']], [[0, 'Bb2', 'F3 Bb3 F4']]];
const HARM = [...HARM_A, ...HARM_B, ...HARM_G];                                     // 24 bars
const chordsOf = bar => { const l = bar.filter(e => e[2]); return l.map(([q, b, c], i) => [q, b, c, (l[i + 1]?.[0] ?? 3) - q]); };   // [his beat, bass, chord, his beats]

// ---- the coda (pp. 111–112) --------------------------------------------------------------------------
const PRESTO = ['C5', 'F5', 'Bb5', 'D5', 'G5', 'C6'].map(n => name(num(n)));          // fourths, six quavers across the 2/4
const HAMMER = [[.5, .9], [1.5, .8], [2.5, .7], [3, .9], [4, .8], [4.25, .7], [4.5, .75], [4.75, .8], [5, 1], [5.75, .7], [6, .9], [6.5, .85], [7.5, 1]];   // the horn tune's rhythm, on one note

// ---- THE BELT ------------------------------------------------------------------------------------
const thirds = 'E5 .75 A5 .75 E5 .75 A5 .75 C6 .75 A5 .75 E5 .75 G5 .75';           // the wheel's own three-against-four, one ball per turn
const CREST = [[126, 1], [156, 1], [163, 1.22], [167, 1.18], [168, .92], [174, 1]];                // the hushed statement's second strain has a top (G F Eb F), and eases off it
const lead = [
  ['E5', 3, .34], ['A5', 3, .4], ...dyn(P_(thirds), .42, .62, 3),                     // WHEELS: it lands among them and joins in
  ...dyn(P_(`A4 .5 B4 1 G4 1 B4 .5 A4 1 | B4 .25 C5 .25 A4 .25 B4 .25 C5 .75 G4 1.25 B4 .5 A4 .5
              | G4 .5 C5 .5 G5 .75 G5 .25 | A4 .5 B4 1`), .84, .92, 2), ['G4', 1.5, .84], ['C6', 1, .95],    // HORNS … and the chord (the belt leaves the quickest turns, here and in the dance, to the horns)
  ...dyn(P_('A4 .5 C5 .5 D5 .5 E5 .5 G5 .5 A5 .5 C6 .5 D6 .5'), .5, .9, 4),
  ...dyn(tr(TUNE.slice(0, -1), 24), .96, 1, 2), ['G5', 1.5, .9], ['E6', 5, 1],         // BLAZE, the shout
  ...dyn(FAN, 1, .9, 2),
  ...dyn([...DANCE.slice(0, 15), ...P_('F4 .5 G4 .5 A4 1 G4 1 | F4 1 E4 1 D4 1 | A3 1 B3 1 C4 1')], .66, .88), ...dyn(tr(DANCE, 12), .82, 1),
  ['F#5', 2, 1], ['E5', 6, .5],                                        // FALL: the F sharp chord, and what it breaks up into
  ...dyn(P_('Bb3 3 Eb4 1 D4 2 Bb3 2 | C4 6'), .36, .34, 8),                            // GUEST: the marble's tune …
  ['G3', 1, .36], ['A#3', 1, .38],                                                    // … whose last note is the hymn's first
  ...swell(lean(dyn(HYMN_A, .42, .5, 6)), S.hymn, CREST), ...dyn(HB, .52, .76, 6), ['G4', 1, .7], ['A#4', 1, .76],
  ...dyn(tr(HYMN_G, 12), .96, 1, 6),
  ['E6', 6, 1],                                                                       // RETURN
  ...dyn(P_('A5 .5 B5 1 G5 1 B5 .5 A5 1 | B5 t C6 t A5 t B5 .5 C6 1 A5 .5 B5 .75 A5 .25'), 1, 1, 2),
  ...dyn(P_('G4 .5 A4 .5 C5 .5 E5 .5 G5 .5 A5 .5 C6 1'), .84, 1, 2),
  ...dyn(Array.from({ length: 32 }, (_, i) => [PRESTO[i % 6], .5]), .9, .96, 3),        // CODA
  ...dyn(P_('C5 2 F5 2 Bb5 3 D5 1'), 1, 1, 2), ['G5', 6, 1], ['C6', 6, 1],
];
/* the second voice: the dance's counter-tune, a tenor under the hymn, the hymn itself an octave down when it is immense */
const TENOR_A = P_('Eb4 4 F4 2 | G4 4 G4 2 | Ab4 4 F4 2 | Eb4 4 D4 2 | Eb4 4 F4 2 | Eb4 4 Bb4 2 | C5 4 Ab4 2 | Eb4 2 G4 4');          // (the first crotchet of the eighth bar is the tune's alone, p. 92)
const TENOR_B = P_('D4 4 Eb4 2 | D4 4 Eb4 2 | D4 4 Eb4 2 | Eb4 4 Ab4 2 | G4 2 F4 2 Eb4 2 | G4 2 Ab4 2 Eb4 2 | C4 4 Eb4 2 | F4 2 Eb4 4');
const chainRests = (line, first) => { const out = []; let pre = 0; for (const [n, d, v] of line){ if (n === '-'){ if (out.length) out.at(-1)[1] += d; else pre += d; } else out.push([n, d, v]); } if (pre) out.unshift([first, pre, .5]); return out; };
const alto = { delay: S.danceAll, notes: [
  ...dyn(chainRests(COUNTER, 'D5'), .72, .94),
  ['C#5', 2, .9], ['C5', 6, .4], ['G4', 8, .24], ['D#4', 8, .24],
  ...dyn(tr(TENOR_A.slice(0, 8), -12), .2, .2, 6), ...swell(dyn(tr(TENOR_A.slice(8), -12), .30, .40, 6), S.hymnA2, CREST), ...dyn(TENOR_B, .32, .62, 6),
  ...dyn(HYMN_G, .8, .9, 6),
  ['G5', 6, .9], ...dyn(tr(BACK, 12), .9, .9, 2), ['G4', 4, .8],
  ['C5', 8, .9], ['G4', 8, .9], ...dyn(P_('C4 2 F4 2 Bb4 3 D4 1'), .9, .95, 2), ['E5', 6, .95], ['E5', 6, 1],
] };
const HBASS = HARM.slice(0, 23).flatMap(bar => { const o = []; bar.forEach(([q, b], i) => { const nx = bar[i + 1]?.[0] ?? 3; if (!i && q) o.push(['-', 2 * q]); o.push([b === 'Eb2' ? 'D#3' : name(num(b)), 2 * (nx - q)]); }); return o; });       // (the belt takes the passing low E flat an octave up: down there no ball is home in time)
const bass = { delay: S.blaze, notes: [
  ...dyn(TUNE.slice(0, -1), .95, 1, 2), ['G3', 1.5, .9], ['G#3', 5, 1], ...dyn(FANB, .9, .95, 2),
  ...dyn(DCH.map(c => [DROOT[c], 3]), .62, .82), ...dyn(DCH.map(c => [DROOT[c], 3]), .78, .98),
  ['A#3', 8, .9], ['D#3', 8, .34], ['C3', 8, .32],
  ...dyn(chainRests(HBASS), .4, .9, 6).map((e, i, l) => i === l.length - 1 ? [e[0], e[1] + 6, .9] : e).map((e, i, l) => { const at = S.hymn + sum(l.slice(0, i)); return at === 166 ? [e[0], e[1], .28] : at === S.great || at === S.greatA2 ? [e[0], e[1], 1] : e; }),
  ['C4', 6, 1], ...dyn(BACK, 1, 1, 2), ['G3', 4, .9],
  ['C3', 8, .95], ['C3', 8, .95], ['C3', 2, .9], ['F3', 2, .92], ['A#3', 3, .95], ['D3', 1, .9], ['C3', 6, 1], ['C3', 6, 1],
] };

// ---- THE MACHINES ----------------------------------------------------------------------------------
const P = {}, put = (k, ...ev) => { (P[k] ||= []).push(...ev.flat()); };

/* THE WHEELS: marimba, kalimba, grand, staircase, each its own three notes, entering a beat apart, exactly as the
   first two bars of the score; at 26 they stop and climb in again one by one */
const WM = ['marimba', 'kalimba', 'dulcimer', 'staircase'];
WM.forEach((m, w) => {
  put(m, spin(w, w, 12, .34 + .03 * w, .7));                                         // alone, growing
  put(m, spin(w, 12, 25, .46, .54, w));                                              // under the horns
  put(m, spin(w, S.climb + w, S.blaze, .42 + .08 * w, .84, S.climb + w), spin(w, S.blaze, 42, .84, .92, S.climb + w));
  put(m, spin(w, S.back, S.rush, .9, 1, S.back + w % 2 * .25));                       // the return
});

for (let i = 0; i < 12; i++) put('marimba', [[S.guest + 8 + i / 2, i % 2 ? 'G3' : 'C4', v2(.5 - .006 * i), .5]]);      // under the marble's last long note: his violas' and cellos' tremor, which never stops before the hymn (p. 91)

/* HORNS: the tune, the calls, the dance, its counter-tune, the hymn */
put('horns', pin(TUNE, S.horns, .96, 1, { bar: 2, hold: .85 }), chord(25, 'C4 E4 G4', .95, .6), chord(S.climb, 'C4 E4', .4, 3.9));
put('horns', pin(TUNE, S.blaze, .95, 1, { bar: 2, hold: .85 }), chord(S.shout, 'B3 E4', 1, 4.8), pin(tr(FAN, -12), S.fanfare, 1, .92, { bar: 2, hold: .85 }));
put('horns', swell(pin(DANCE, S.dance, .68, .92, { hold: .84 }), 0, [[S.dance, 1], [69, 1], [70, 1.14], [72, 1.02], [78, 1.06]]), pin(tr(COUNTER, -12), S.danceAll, .74, 1, { hold: .88 }));
put('horns', chord(S.fall, 'Bb3', 1, 1.8));                                         // (their twelfth pitch is kept for the B flat at the top of the coda's call)
for (const [b, v] of HAMMER) if (b < 7 && ![4.25, 4.75, 5.75].includes(b)) put('horns', chord(S.fall + 2 + b * .75, 'Bb3 E4', v * (.8 - b * .075), .45));
/* the hushed statement, twice: first the strings alone (the horns only sound the low G, under the bow wheel's lowest string); then the horns come in with them */
put('horns', pin(P_('G3 1'), S.pickup, .42, .42, { bar: 6 }), pin(P_('G3 4 G3 1'), S.hymn + 18, .56, .5, { bar: 6, max: 6 }));
put('horns', swell(pin([...HA2, ['D#4', 4]], S.hymnA2, .5, .64, { bar: 6, max: 6 }), 0, CREST));
for (const [n, notes] of [[8, 'D4 F4'], [9, 'D4 F4'], [10, 'D4 F4'], [11, 'C4 Eb4'], [12, 'Eb4 G4'], [13, 'Eb4 G4'], [14, 'C4 F4'], [15, 'D4 F4']]) put('horns', chord(Y(n), notes, .4 + .04 * (n - 8), n > 11 && n !== 14 ? 1.8 : 3.7));
put('horns', pin(P_('G3 1 Bb3 1'), S.great - 2, .62, .68, { bar: 6 }), pin(HYMN_G, S.great, .95, 1, { bar: 6, max: 4 }), chord(S.hang + 4, 'F4', 1, 3.8));
put('horns', chord(S.back, 'C4 E4 G4', 1, 5.6), pin(BACK, S.backTune, 1, 1, { bar: 2, hold: .85 }));
put('horns', chord(S.coda, 'C4 G4', .95, 6), HAMMER.filter(([b]) => ![4.25, 4.75].includes(b)).flatMap(([b, v]) => chord(S.hammer + b, 'C4 G4', v, .4)));
put('horns', pin(P_('C4 2 F4 2 Bb4 3 D4 1'), S.call, 1, 1, { bar: 2, hold: .92 }), chord(S.last, 'C4 E4 G4', 1, 3.2), chord(S.end, 'C4 E4 G4', 1, 1.5));        // (Holst's last chord is a crotchet, and the hall)

/* BASSES. The pogo's four strings have the bustle; the great string bass has the hymn (Holst: pizzicato) */
const low = l => tr(l, -12);
put('pogo', chord(25, 'C2', .9, .8), pin(low(TUNE), S.blaze, .9, 1, { bar: 2, hold: .85 }), chord(S.shout, 'G#2', 1, 4.8), pin(low(FANB), S.fanfare, .95, .95, { bar: 2, hold: .85 }));
DCH.forEach((c, n) => { put('pogo', chord(DB(n), up(DROOT[c], -12), .6 + .03 * n, .8)); const r = up(DROOT[c], -12);
  const g = .8 + .03 * n; put('pogo', chord(DB(n + 8), r, .95 * g, .9), c === 'G' ? [...chord(DB(n + 8) + 1, 'G3', .6 * g, .8), ...chord(DB(n + 8) + 2, 'G2', .7 * g, .8)] : chord(DB(n + 8) + 2, c === 'F' ? 'F3' : 'D3', .6 * g, .8)); });
put('pogo', chord(S.fall, 'Bb1', 1, 6));
put('pogo', chord(S.back, 'C2', 1, 5), pin(low(BACK), S.backTune, 1, 1, { bar: 2, hold: .85 }));
put('pogo', [0, 1, 2, 3].flatMap(i => chord(S.rush + i, 'G2', .8 + .05 * i, .6)));
put('pogo', chord(S.coda, 'C2', 1, 7), HAMMER.map(([b, v]) => [r4(S.hammer + b), b === 4.25 || b === 4.75 ? 'C3' : 'C2', v2(v), .22]), chord(S.call, 'C2', .95, 1.8), chord(S.call + 2, 'F2', .95, 1.8), chord(S.call + 4, 'Bb1', 1, 2.8), chord(S.call + 7, 'D2', .9, .9), chord(S.last, 'C2', 1, 3.2), chord(S.end, 'C2 G2', 1, 2.4));
put('bass', chord(S.end, 'C3 G2', 1, 5));                                                    // (the hymn's bass, once more, under the last chord)
HARM.forEach((bar, n) => bar.forEach(([q, b], i) => { let k = num(b); while (k > (n === 13 ? 50 : 51)) k -= 12; const v = n < 8 ? .5 + .012 * n : n < 16 ? .56 + .035 * (n - 8) : .84;
  put('bass', [[Y(n) + 2 * q, name(k), v2((n === 16 || n === 20 ? (i ? .75 : 1) : v * (i ? .86 : 1)) * (n === 19 || n === 22 ? .72 : 1)), 2 * ((bar[i + 1]?.[0] ?? 3) - q) * .9]]); }));

/* THE DANCE: the autoharp's dry downbeats; then the running fourths in relay, high notes up the staircase, low ones on the kalimba,
   the marimba an octave under them both */
const STR = { G: 'G3 B3 D4 G4 B4 D5', F: 'F3 A3 C4 F4 A4 C5', D: 'D3 A3 D4 F4 A4 D5' };
DCH.forEach((c, n) => { put('strum', chord(DB(n), STR[c], .48 + .045 * n, 1.2), chord(DB(n + 8), STR[c], .7 + .035 * n, 1.4)); if (n > 3) put('strum', chord(DB(n) + 2, STR[c], .28 + .035 * n, .8)); put('strum', chord(DB(n + 8) + 2, STR[c], .42 + .025 * n, .8)); });
for (let i = 0; i < 48; i++){ const t = S.danceAll + i / 2, n = FOURTHS[i % 6], v = (.54 + .38 * i / 48) * (i % 2 ? .85 : 1); if (!i || i === 1) continue;
  put(['A5', 'D6', 'C6'].includes(n) ? 'staircase' : 'kalimba', [[t, n, v2(v), .45]]); put('marimba', [[t, up(n, -12), v2(v), .45]]); }
for (let n = 4; n < 8; n++) put('kalimba', [[DB(n) + 1, 'D5', .42, .8], [DB(n) + 1.5, 'G5', .4, .8], [DB(n) + 2.5, 'E5', .38, .5]]);
put('dulcimer', pin(tr(DANCE, 12), S.danceAll, .8, 1, { hold: .95 }));                      // the grand has the tune with the belt: everything else runs round it

/* THE HARP: his crotchet chords under the first statement, wave after wave of quavers under the great one */
HARM_A.forEach((bar, n) => chordsOf(bar).forEach(([q, , c], i) => put('harpcolumn', chord(Y(n) + 2 * q, c, .44 + .012 * n - .05 * i, 1.9, { roll: .09 }))));
const HS = ['G2', 'Ab2', 'Bb2', 'C3', 'D3', 'Eb3', 'F3', 'G3', 'Ab3', 'Bb3', 'C4', 'D4', 'Eb4', 'F4', 'G4', 'Bb4', 'C5', 'Eb5'].map(num);
/** a chord's notes on the harp's own strings, from its bass up */
const climb = (b, c, k) => { const pc = new Set(c.split(' ').map(n => num(n) % 12)); let lo = num(b); while (lo > 50) lo -= 12; const s = HS.filter(x => x >= lo && (pc.has(x % 12) || x === lo)); return Array.from({ length: k }, (_, i) => s[Math.min([0, 3, 1, 4, 2, 5, 6, 7][i] ?? i, s.length - 1)]); };
HARM.forEach((bar, n) => { if (n < 8) return; const big = n >= 16; chordsOf(bar).forEach(([q, b, c, w]) => { const len = 2 * w, m = len * 2, up8 = climb(b, c, m), at = Y(n) + 2 * q, seen = new Set();
  up8.forEach((k, j) => { if (seen.has(k)) return; seen.add(k); put('harpcolumn', [[r4(at + j / 2), name(k), v2((big ? .74 : .42 + .035 * (n - 8)) * (j ? .86 : 1)), r4(Math.min(1.6, len - j / 2 + .1))]]); }); }); });
put('harpcolumn', HS.slice(2, -1).map((k, i) => [r4(S.back - 4 + i / 4), name(k), v2(.36 + .045 * i), 1.2]));                       // the wave that carries the hanging chord into C

/* STRINGS: the bow wheel is his violins, violas and cellos, the tune all the way through */
put('bowwheel', pin(P_('Bb3 1'), S.pickup + 1, .4, .4, { bar: 6 }), swell(lean(pin(HYMN_A, S.hymn, .92, .86, { bar: 6, hold: 1, max: 8 })), 0, CREST).filter(e => e[1] !== 'G3'));
put('bowwheel', pin(HB, S.hymnB, .74, .92, { bar: 6, hold: 1, max: 8 }), pin(P_('G4 1 Bb4 1'), S.great - 2, .72, .78, { bar: 6 }), pin(tr(HYMN_G, 12), S.great, 1, 1, { bar: 6, hold: 1, max: 8 }), chord(S.hang + 4, 'F4 Bb4', 1, 4));
DCH.forEach((c, n) => put('bowwheel', chord(DB(n + 8), { G: 'D4 G4', F: 'C4 F4', D: 'D4 F4' }[c], .5 + .04 * n, 2.7)));
put('bowwheel', chord(S.back, 'C4 G4 C5 G5', 1, 6), chord(S.coda, 'C4 G4 C5', .8, 8), chord(S.hammer, 'C4 G4 C5', .85, 7.8), chord(S.last, 'C4 G4 C5 G5', 1, 3.2), chord(S.end, 'C4 G4 C5 G5', 1, 1.5));

/* THE CHOIR and the organ. Nothing until the hymn opens out; then everything */
HARM.forEach((bar, n) => { if (n < 11) return; const big = n >= 16; chordsOf(bar).forEach(([q, b, c, w]) => { const len = 2 * w * .97, v = big ? .8 : .3 + .07 * (n - 11);
  if (n === 23) return; put('organ', chord(Y(n) + 2 * q, c, v, len, { sfx: '|choir' })); if (big) put('organ', chord(Y(n) + 2 * q, up(b, -12 * (num(b) > 47)), .5, len)); }); });
put('organ', chord(S.hang, 'F3 Bb3 F4', .8, 3.9, { sfx: '|choir' }), chord(S.hang, 'Bb2', .6, 3.9), chord(S.hang + 4, 'F3 Bb3 F4 Bb4 F5', 1, 4, { sfx: '|choir' }), chord(S.hang + 4, 'Bb2 F3', .95, 4));          // the hanging chord is taken up again, louder: it has to get to C
put('organ', chord(S.fall, 'Bb2 F#3 C#4 F#4', .8, 1.8), chord(S.back, 'C3 G3 C4 E4 G4', .95, 6), chord(S.coda, 'C3 G3 C4', .7, 15.5), chord(S.last, 'C3 G3 C4 E4 G4', .95, 3.2), chord(S.end, 'C2 C3 G3 C4 E4 G4 C5', 1, 1.6));
put('organ', chord(S.shout, 'E3 B3 E4 G#4', .8, 4.8));

/* THE GRAND waits for the second phrase of the great statement: his full chords, an octave up, a hand on every crotchet. That is what makes it grow */
HARM_G.forEach((bar, n) => { if (n < 4) return; chordsOf(bar).forEach(([q, , c, w]) => { for (let k = 0; k < w; k++) if (n < 7 || !k) put('dulcimer', chord(Y(16 + n) + 2 * (q + k), c.split(' ').map(x => up(x, 12)).filter(x => x !== 'D#5').join(' '), k ? .7 : .86, n === 7 ? 4 : 1.8)); }); });

/* THE STAIRCASE has the tune's third octave in the last strain: that is what makes it immense */
put('staircase', pin(tr([...HA2.slice(0, -1), ['F4', 4]], 24), S.greatA2, .82, .92, { bar: 6, hold: .95 }));

/* THE THEREMIN: joins the strings as the hymn opens (their flute), then a descant over the great statement, ours */
put('theremin', pin(HB, S.hymnB, .42, .7, { bar: 6, hold: .98 }));
put('theremin', pin(P_(`G5 1 Bb5 1 | Ab5 4 F5 2 | Bb5 4 G5 2 | Ab5 4 Bb5 2 | G5 2 Eb5 2 G5 2 | C6 4 Bb5 2 | Bb5 2 C6 2 Bb5 2 | C6 4 Bb5 2 | Bb5 6`), S.great - 2, .7, .8, { bar: 6, hold: .97 }));

/* BELLS. The hand bells ring the shout, sing THE MARBLE'S TUNE once, peal through the great statement, and own the fourths at the end */
put('handbells', chord(25, 'C5 G5 C6', .8, 2), pin(P_('Bb4 3 Eb5 1 D5 2 Bb4 2 | C5 6 G4 2'), S.guest, .62, .58, { bar: 8, hold: 1 }));
const PEAL = [['C6', 'Eb5', 'Bb5'], ['Bb5', 'G5', 'D5'], ['C6', 'Eb5', 'F5'], ['Eb5', 'C5', 'D5'], ['C6', 'Eb5', 'F5'], ['Bb5', 'Eb5', 'G5'], ['C6', 'Eb5', 'F5']];
PEAL.forEach((b, n) => b.forEach((x, q) => (n > 3 || !q) && put('handbells', chord(Y(16 + n) + 2 * q, x, q ? .62 : .8, 2))));
put('handbells', chord(S.back, 'C5 G5 C6', 1, 3), Array.from({ length: 48 }, (_, i) => [r4(S.coda + i / 2), PRESTO[i % 6], v2((.72 + .2 * i / 48) * (i % 3 ? .85 : 1)), 1]), chord(S.last, 'C5 G5 C6', .95, 2), chord(S.end, 'C5 G5 C6', 1, 5));
/* the great tubes: one stroke on each strong beat of the great statement, then the return's */
[['C5'], ['Eb5'], ['C5'], ['G4'], ['C5'], ['Eb5'], ['G5']].forEach(([x], n) => put('chimes', chord(Y(16 + n), x, .85, 4), n < 4 ? [] : chord(Y(16 + n) + 4, ['D5', 'D5', 'Bb4', '', 'D5', 'G5', 'F5'][n], .66, 2)));
put('chimes', chord(S.dance, 'G4', .7, 3), chord(S.danceAll, 'G4 D5', .8, 3), chord(S.back, 'C5 G5', 1, 4), chord(S.coda, 'C5', .8, 4), chord(S.hammer, 'C5', .8, 4), chord(S.last, 'C5 G5', .9, 2.5), chord(S.end, 'C5 G5', 1, 4));

/* THE RUSH (p. 97): pentatonic, up four octaves in semiquavers, handed from marimba to grand to staircase; then the fourths */
const RUSH = 'G3 A3 C4 E4 G4 A4 C5 E5 G5 A5 C6 E6 G6 E6 C6 G5'.split(' ');
RUSH.forEach((n, i) => put(i < 6 ? 'marimba' : i < 9 ? 'dulcimer' : 'staircase', [[S.rush + i / 4, n, v2(.84 + .01 * i), .4]]));
for (let i = 0; i < 48; i++){ const t = S.coda + i / 2, n = PRESTO[i % 6]; put('marimba', [[t, up(n, -12), v2(i % 3 ? .74 : .92), .45]]); put('dulcimer', [[t, n, v2(i % 3 ? .74 : .9), .45]]); }
put('dulcimer', chord(S.fall, 'F#4 C#5 F#5', .9, 1.8), chord(S.shout, 'E4 B4 E5', .95, 4.5), chord(25, 'C4 G4 C5', .9, .8), chord(S.last, 'C4 G4 C5', 1, 3.1), chord(S.end, 'C4 G4 C5', 1, 5));
put('strum', chord(S.shout, 'E3 B3 E4 G#4 B4', .9, 4), chord(S.back, 'C4 E4 G4 C5', .9, 4), chord(S.last, 'C4 E4 G4 C5', .9, 3), chord(S.end, 'C4 E4 G4 C5', 1, 1.5));
put('marimba', chord(S.shout, 'E4 B4', .9, 4.5), chord(S.end, 'C4 C5', 1, 4));

// ---- THE KIT: his timpani are the toms; cymbals and bass drum only where he writes them ------------------
const D = {}, hit = (l, b, v) => (D[l] ||= []).push([r4(b), v2(v)]);
const timp = (rhythm, at, k) => rhythm.forEach(([b, v], i) => hit(b === 4.25 || b === 4.75 ? 'tomLow' : 'floorHigh', at + b, v * k));
{ let b = 0; for (const [n, d] of TUNE){ hit(num(n) >= num('C4') ? 'tomLow' : 'floorHigh', S.blaze + b, .7 + (d >= .75 ? .2 : 0)); b += d; } }
hit('kick', 25, .8); hit('splash', 25, .7);
for (let i = 0; i < 8; i++) hit('hat', S.blaze - 4 + i / 2, .2 + .04 * i);
hit('crash', S.shout, 1); hit('kick', S.shout, 1); for (let i = 0; i < 18; i++) hit(i % 2 ? 'floorHigh' : 'tomMid', S.shout + .5 + i / 4, .4 + .02 * i);
for (let n = 0; n < 16; n++){ const k = n < 8 ? .55 : .85; hit('floorHigh', DB(n), k); if (n >= 8){ hit('kick', DB(n), .7); hit('tomLow', DB(n) + 2, .55); } if (n > 3) for (const [q, v] of [[1, .4], [1.5, .26], [2, .4], [2.5, .26]]) hit('hat', DB(n) + q, v * (n < 8 ? .8 : 1.2)); }
for (let i = 0; i < 12; i++) hit(i % 2 ? 'floorHigh' : 'tomMid', S.danceAll - 3 + i / 4, .16 + .045 * i);
hit('crash', S.danceAll, .7); hit('crash', S.fall, 1); hit('kick', S.fall, 1);
timp(HAMMER, S.fall + 1, .9); for (const [b, v] of [[8, .3], [8.5, .28], [9.5, .26], [11, .2], [12.5, .15]]) hit('floorHigh', S.fall + b + 1, v); for (const [b, v] of [[118, .16], [120, .15], [121.5, .13], [123, .12]]) hit('floorHigh', b, v);      // it goes on beating, further and further off
for (let n = 13; n < 16; n++) hit('tomMid', Y(n), .2 + .1 * (n - 13));
for (let i = 0; i < 12; i++) hit(i % 2 ? 'tomMid' : 'tomLow', S.great - 3 + i / 4, .12 + .042 * i);
for (let n = 16; n < 23; n++){ hit('kick', Y(n), .7); hit('tomMid', Y(n), .6); hit('tomLow', Y(n) + 4, .4); } hit('crash', S.great, .95); hit('crash', S.greatA2, .8); hit('ride', Y(22) + 4, .5);
for (let i = 0; i < 32; i++) hit(i % 2 ? 'floorHigh' : 'tomLow', S.hang + i / 4, i < 20 ? .12 + .008 * i : .3 + .064 * (i - 20));                                                      // under the hanging F: the roll that turns the sky round
hit('crash', S.back, 1); hit('kick', S.back, 1); hit('floorHigh', S.back, 1);
{ let b = 0; for (const [n, d] of BACK){ hit(num(n) >= num('C4') ? 'tomLow' : 'floorHigh', S.backTune + b, .85); b += d; } }
for (let i = 0; i < 16; i++) hit(['floorHigh', 'tomLow', 'tomMid', 'tomHiMid'][i >> 2], S.rush + i / 4, .3 + .03 * i);
hit('crash', S.coda, .9); hit('kick', S.coda, 1); timp(HAMMER, S.hammer, 1); for (const [b] of [[0], [2], [4], [7]]) hit('kick', S.call + b, .9); hit('crash', S.call + 4, .85); hit('crash', S.last, .9); hit('kick', S.last, 1);
for (let i = 0; i < 12; i++) hit(i % 2 ? 'floorHigh' : 'tomLow', S.last + .5 + i / 4, .75 - .02 * i);
hit('crash', S.end, 1); hit('kick', S.end, 1); hit('floorHigh', S.end, 1); hit('tomLow', S.end, 1); hit('china', S.end, .5);

// ---- clean: one event per beat and pitch (the louder), in order ------------------------------------------
for (const k in P){ const m = new Map(); for (const e of P[k]){ const id = e[0] + e[1], o = m.get(id); if (!o || e[2] > o[2]) m.set(id, e); } P[k] = [...m.values()].sort((a, b) => a[0] - b[0] || num(a[1].replace(/\|.*/, '')) - num(b[1].replace(/\|.*/, ''))); }
for (const k in D){ const m = new Map(); for (const h of D[k]){ const o = m.get(h[0]); if (!o || h[1] > o[1]) m.set(h[0], h); } D[k] = [...m.values()].sort((a, b) => a[0] - b[0]); }

/** the sections in beats, for the room, the film and the notes */
export const _form = { ...S, hymnBar: 6, danceBar: 3, hymnBars: Array.from({ length: 24 }, (_, n) => Y(n)), danceBars: Array.from({ length: 16 }, (_, n) => DB(n)),
  chords: [25, S.shout, S.fall, S.back, S.last, S.end], guestNotes: [[110, 'A#4'], [113, 'D#5'], [114, 'D5'], [116, 'A#4'], [118, 'C5'], [124, 'G4']] };

// ---- what the room is told (src/rooms/orrery-score.js): the hymn note by note, the horn tune, the four wheels, the runs --------
const lineAt = (line, at, tag) => { let b = at; const o = []; for (const [n, d] of line){ if (n !== '-') o.push([r4(b), num(n), r4(d), ...(tag ? [tag] : [])]); b += d; } return o; };
const onsets = l => l.filter((e, i) => !i || e[0] - l[i - 1][0] > .13);                      // (a rolled chord is one tooth)
const onsetsOf = (line, at) => lineAt(line, at).map(e => e[0]);
const WORLD = { form: _form,
  hymn: [...lineAt(P_('G3 1 Bb3 1'), S.pickup, 1), ...lineAt(HYMN_A, S.hymn, 1), ...lineAt(HB, S.hymnB, 2), ...lineAt(HYMN_G, S.great, 3)],
  horn: [...lineAt(TUNE, S.horns), ...lineAt(TUNE, S.blaze), ...lineAt(FAN, S.fanfare), ...lineAt(BACK, S.backTune), ...HAMMER.map(([b]) => [r4(S.hammer + b), 60, .5]), ...lineAt(P_('C4 2 F4 2 Bb4 3 D4 1'), S.call)],
  // the four toothed rings: the ostinato's four wheels; in the hymn they are the harp, the plucked bass, the choir, and (from the great statement on) the hand bells
  wheels: WM.map((m, w) => { const hy = ['harpcolumn', 'bass', 'organ', 'handbells'][w], from = w === 3 ? S.great : S.hymn;
    return [...P[m].filter(e => e[0] < S.shout || (e[0] >= S.back && e[0] < S.call)), ...onsets(P[hy].filter(e => e[0] >= from && e[0] < S.back))].map(e => [e[0], num(e[1].replace(/\|.*/, ''))]).sort((a, b) => a[0] - b[0]); }),
  port: [.82, 13.45, -7.45], drain: [4.5, -5.5, -7.85, 324.01],                                                    // where the marble comes from and goes (album-shoot info): the room plumbs both
  comets: [[S.climb, S.blaze, 1], [S.fanfare, S.fanfare + 3, -1, onsetsOf(FAN.slice(0, 5), S.fanfare)], [S.fanfare + 3, S.dance, -1, onsetsOf(FANB.slice(4), S.fanfare + 4)], [S.back - 4, S.back, 1, HS.slice(2, -1).map((k, i) => S.back - 4 + i / 4)], [S.rush, S.coda, 1, RUSH.map((n, i) => S.rush + i / 4)], [S.coda, S.coda + 3, 1], [S.coda + 3, S.coda + 6, -1], [S.last, S.last + 3, 1]],
  guest: _form.guestNotes.map(([b, n]) => [b, num(n)]) };

// ---- the hand on the faders (belt and kit; the machines' own faders are `mix`) -----------------------------
const level = (env, x) => { let v = env[0][1]; for (const [b, g] of env) if (x >= b - 1e-6) v = g; return v; };
const ride = (line, at, env) => { let b = at; return line.map(([n, d, v]) => { const e = [n, d, v2(v * level(env, b))]; b += d; return e; }); };

// ---- THE FILM: 49 shots, cut on the phrases (beat, cut or glide, eye, aim, fov) ----------------------------------
const FILM = [
  // IN: it falls out of the pipe past the great dark hole that will be Jupiter, into a sky still streaming past. (Before songTime 0 =
  // beat -6.24 the player holds the picture of beat -6.24, whatever stands before it: so the way in is one still frame. The cut right
  // after it also covers the gold ball's change of place on the rail, where the belt's clock comes round.)
  [-12.6, 'c', -6.6, 5.6, -7.3, 3.2, 8.2, -4.2, 66], [-6.24, 'g', -6.6, 5.6, -7.32, 3.2, 8.2, -4.2, 66],
  // what it fell into: its under side lights from the hub out; then over the rail, close, as the four wheels start, one a beat
  [-6.238, 'c', -36, -38, 156, 0, -12, -38, 46], [-3.3, 'g', -40, -6, 122, -4, -8, -20, 50], [-.8, 'g', -46, 11, 80, -13, -4, 22, 57], [4.99, 'g', -37, 7.6, 62, -11, -4, 20, 57],
  // WHEELS
  [5, 'c', -15, 4, 13, -20, -1, 0, 46], [11.99, 'g', -21.5, 3, 9.5, -20.5, -.8, -1, 42],
  // HORNS; and the pen that writes their tune in the sky, followed
  [12, 'c', 14, 4, -5, 21, 1.5, -17, 52], [17.99, 'g', 19, 5, -6, 21, 1.5, -17, 50],
  [18, 'c', 4, 1, 30, -65, 42, -28, 42], [24.99, 'g', 3, 1.4, 30, -46, 45, -44, 48],
  // the wheels run past the lens, and the first run is the first comet
  [25, 'c', 41, 5.5, 61, -60, -3, 38, 58], [29.99, 'g', 28, 2.2, 63.5, -72, 1, 34, 58],
  // BLAZE
  [30, 'c', -5, 2, 36, -13, -2.6, 28, 44], [35.99, 'g', -10, 1, 37, -13.5, -2.6, 28, 40],
  [36, 'c', 15, 6, 13, 23, 1, 0, 54], [42.99, 'g', 24, 7, 14, 23, 1, 0, 52],
  [43, 'c', -30, 0, 46, 4, 10, -20, 60], [47.99, 'g', -40, 6, 54, 5, 16, -24, 62], [53.99, 'g', -44, 15, 68, 4, 27, -40, 62],
  // THE DANCE: the planets waltz past a round hole in the stars
  [54, 'c', 12, 1.6, 26, 15.5, -2, 15, 48], [59.99, 'g', 16, .9, 24, 15.5, -2, 15, 47],
  [60, 'c', -30, 22, -4, 240, 92, -100, 56], [68.99, 'g', -20, 29, -14, 240, 100, -120, 56],
  [69, 'c', -7.6, -2.7, 14.4, -3.4, -2, 4, 56], [73.49, 'g', -5.8, -2.9, 14, -3.4, -1.8, 4, 54],
  [73.5, 'c', 14, -1, 20, 16, -1.5, 14.5, 55], [77.99, 'g', 18, -1.2, 20, 15.5, -1.2, 14, 52],
  [78, 'c', 1, 68, 14, 0, -5, 2, 58], [83.99, 'g', -5, 56, 21, 1, -5, 4, 58],
  [84, 'c', 46, 49, -68, 125, 73, -132, 56], [89.99, 'g', 53, 52, -58, 131, 79, -127, 56],
  [90, 'c', -11, 5, 24, -14.5, -2.4, 16, 46], [95.99, 'g', -16, 4, 27, -14.5, -2.4, 16, 44],
  [96, 'c', -70, 60, 60, 20, 40, -60, 60], [101.99, 'g', -48, 52, 74, 24, 38, -60, 58],
  // THE FALL: the lamps go out
  [102, 'c', -20, 9, 40, 8, 24, -60, 55], [109.99, 'g', -14, 7, 34, 10, 26, -60, 54],
  // THE MARBLE'S TUNE; its last long note over the marimba's quavers, and back, until the hole is all there is
  [110, 'c', 6, -1, 35, 13, -2, 26.6, 46], [117.99, 'g', 12, -1, 36, 13.5, -2, 26.6, 44],
  [118, 'c', -27, 0, 12, 2, 8, -60, 56], [125.99, 'g', -10, 8.5, 40, 18, 24, -100, 50],
  // THE HYMN: the hole was never a hole
  [126, 'c', -66, 46, 450, 45, 85, -200, 36], [137.99, 'g', -58, 52, 400, 45, 88, -200, 36],
  // … the strings, each marble in its cup on the rim; the harp, from its foot
  [138, 'c', -22.6, 3.0, -11.6, -18.2, 4.8, -17.5, 42], [143.99, 'g', -20.2, 3.7, -11.0, -18.2, 4.7, -17.5, 40],
  [144, 'c', 29.6, -1.9, -5.0, 32.6, 1.4, -11, 44], [149.99, 'g', 31.6, -1.1, -4.4, 33.1, 1.7, -11, 42],
  // the horns join; the plucked bass; and the tune goes over the dark side of the globe, stone by stone
  [150, 'c', -35.4, 1.1, 21.6, -28, 2.6, 10.2, 46], [155.99, 'g', -33.6, .3, 20.6, -27.4, 3, 9.6, 46],
  [156, 'c', -58, 50, 30, 62, 168, -1030, 27], [161.99, 'g', -74, 55, 30, 72, 158, -1030, 23],
  [162, 'c', -9.4, 3.2, -1.6, 1.6, 6.6, -16, 47], [173.99, 'g', -7.2, 1.7, -5, -.2, 6.2, -14.4, 48],
  // THE SUN clears the limb
  [174, 'c', -150, 60, 430, 60, 95, -300, 34], [185.99, 'g', -138, 64, 390, 60, 95, -300, 34],
  [186, 'c', 6.4, -.4, 12.4, 9.7, -.1, 5, 46], [191.99, 'g', 5.2, -.8, 11.1, 9.7, -.2, 4.6, 48],
  [192, 'c', -5.2, 17.5, -16, 1, 21.5, -27, 54], [203.99, 'g', -11, 21.5, -4, 4, 24, -32, 54],
  [204, 'c', -12, 4, 46, 14, 26, -60, 56], [215.99, 'g', -60, 60, 120, 60, 95, -300, 50],
  [216, 'c', -90, 60, 20, 130, 150, -1030, 40], [221.99, 'g', -98, 68, 40, 130, 170, -1030, 46],
  // GREAT: all of it at once, ring and stage; then one long flight over the stage to where the tune is being played
  [222, 'c', -190, 190, 400, 70, 106, -500, 47], [225, 'g', -178, 184, 330, 76, 102, -520, 45], [233.99, 'g', -112, 140, 20, 112, 46, -1027, 37],
  // its voices, each with the day behind it: horns, the great tubes, and for the last strain the staircase, two octaves over them all
  [234, 'c', 26, .6, -8.2, 18.6, 4.4, -20, 50], [239.99, 'g', 23, 1.8, -8.6, 18.2, 5, -20, 52],
  [240, 'c', -36.4, -1.2, -4.4, -30.6, 1.4, -16, 52], [245.99, 'g', -33, -2.8, -4.6, -30, 2.4, -20, 54],
  [246, 'c', -54, 17, 36, 20, 24, -80, 44], [251.99, 'g', -47, 29, 14, 33, 36, -180, 51],
  [252, 'c', 36.6, -2.4, 20.6, 31.6, .9, 9, 52], [257.99, 'g', 33.4, -2.6, 21.4, 32.2, 1.5, 9.4, 50],
  // the Great Red Spot comes round, and stops on the hanging chord
  [258, 'c', -88, 59, 14, 62, -30, -1030, 29], [262, 'g', -90, 60, 20, 82, -30, -1030, 27], [269.99, 'g', -104, 74, 56, 124, 90, -1030, 47],
  // THE RETURN: the stage; the bass, from the end of its neck and up
  [270, 'c', -34, 2, 60, 0, 12, -30, 60], [275.99, 'g', -20, 14, 58, 0, 12, -30, 60],
  [276, 'c', -18.9, -.9, 32.2, -11.6, -2.7, 27.6, 52], [279.5, 'g', -19.2, -.1, 32.6, -11.4, -2.1, 26, 54], [283.99, 'g', -18.4, 3, 36.6, -9.8, .4, 18, 58],
  // the run: the marimba has the bottom of it, the staircase the top, and it goes up the sky as a comet
  [284, 'c', -14, 3, 8, -22, -.5, -1, 56], [285.49, 'g', -12.8, 2.5, 6.8, -20.6, -.6, -1, 54],
  [285.5, 'c', 38.4, -3, 23.4, 25, 7.4, -6, 62], [287.99, 'g', 36.4, -2.8, 20.8, 25, 12, -9, 66],
  // THE CODA: down the row of bells, the kit
  [288, 'c', 20.9, -1.6, 30.8, 11.6, 1.6, 16, 52], [295.99, 'g', 18.6, -2.5, 31.6, 11, 2.2, 16, 54],
  [296, 'c', 23, 9, 9, 23, 0, 0, 56], [299.99, 'g', 20, 5, 11, 23, 0, 0, 52],
  [300, 'c', -19.5, -2.4, 10.2, -19, 3, -8, 58], [303.99, 'g', -14, -1.4, 10, -18.5, 2, -6, 56],
  [304, 'c', 12, 2.5, -14, 24, 3, -19, 46], [307.99, 'g', 13.2, 3.4, -12.6, 23, 3.4, -19, 46],
  // round the axle and out on to the line itself, as the last four planets close it
  [308, 'c', -24, 25, 0, 70, 110, -700, 56], [312, 'g', -10, 30, -34, 110, 128, -900, 54], [315.99, 'g', 1.2, 34, -46, 148, 150, -1027, 52],
  // silence: the marble, at rest, and nothing else but the sky; then its fall is the last upbeat
  [316, 'c', 1.8, 8.5, -7.4, 4.75, 10.0, -10.6, 25], [317, 'g', 1.85, 8.4, -7.35, 4.75, 9.7, -10.6, 25], [317.99, 'g', 2, 7.6, -7.1, 4.7, 6.6, -10.5, 32],
  // … and from the line: stage, axle, planets, meridian, one behind the other
  [318, 'c', -77, 190, 476, 20, 100, -300, 43], [320.3, 'g', -84, 204, 522, 20, 100, -300, 43],
  // OUT: down with it, out of the sky and into the mouth of the drain
  [320.31, 'c', 1.4, 8.2, -7.2, 4.8, 9.9, -10.5, 32], [321.7, 'g', 1.7, 7.4, -6.6, 4.7, 8.2, -10, 38], [322.8, 'g', 2.8, 5.6, -5.0, 4.6, 2.8, -8.9, 46], [323.5, 'g', 3.6, 3.8, -5.5, 4.5, -2.4, -8.2, 46], [324.05, 'g', 4.2, 2.2, -6.5, 4.5, -5.4, -7.86, 44], [325, 'g', 4.45, -.7, -7.35, 4.5, -5.5, -7.85, 41], [326.95, 'g', 4.5, -2.2, -7.68, 4.5, -5.5, -7.85, 38],
];

export default {
  label: 'Jupiter', sub: 'Gustav Holst, 1918 · abridged', bpm: 144, barBeats: 6,
  scale: ['C', 'D', 'D#', 'E', 'F', 'G', 'G#', 'A', 'A#', 'B'],
  room: 'orrery', album: { n: 9, note: 'C5' }, world: WORLD,
  melody: ride(lead, 0, [[0, 1], [S.guest, 1.15], [S.pickup, .62], [S.hymnA2, .68], [S.hymnB, .66], [S.great, 1]]),
  alto: { delay: alto.delay, notes: ride(alto.notes, alto.delay, [[0, .8], [S.hymn, .6], [S.great, .8], [S.back, .75]]) },
  bass: { delay: bass.delay, notes: ride(bass.notes, bass.delay, [[0, .62], [S.shout, .74], [S.fanfare, .58], [S.dance, .74], [S.fall, .7], [S.hymn, .34], [S.great, .42], [S.back, .66], [S.coda, .8]]) },
  // the stage, by hand: a half circle that opens on the belt; tall things at the back, the hymn's voices nearest the middle
  stage: {
    belt: [0, -14, 0], bowwheel: [-19.5, -16.5, .3], horns: [21, -17, -.3, 2], chimes: [-32, -11.5, .75], harpcolumn: [33, -10.5, -.75],
    marimba: [-20, 0, .42], drums: [23, .5, 0, 1.5], theremin: [9.5, 8, -.3], bass: [-31.5, 13, .85], staircase: [32, 13.5, -.75],
    dulcimer: [-14.5, 15.5, .32], strum: [15.5, 15, -.32], kalimba: [-4.5, 9, .25], pogo: [-13, 28, .22], handbells: [13.5, 27, -.22],
  },
  parts: P, drums: D,
  // each machine's fader, by section: the wheels turn UNDER the tune; the hymn's voices are let through one after another
  mix: {
    marimba:    [[0, .22], [S.horns, .09], [S.climb, .24], [S.blaze, .17], [S.shout, .6], [S.danceAll, .2], [S.guest, .75], [S.back, .2], [S.rush, .6], [S.coda, .34], [S.end, .7]],
    kalimba:    [[0, .24], [S.horns, .12], [S.climb, .24], [S.blaze, .19], [S.dance, .8], [S.danceAll, .3], [S.back, .2]],
    dulcimer:   [[0, .9], [S.horns, .4], [S.climb, .9], [S.blaze, .6], [S.shout, 1], [S.danceAll, 1], [S.greatA2, .8], [S.back, .55], [S.rush, 1], [S.coda, .9]],
    staircase:  [[0, .42], [S.horns, .28], [S.climb, .5], [S.blaze, .28], [S.danceAll, .5], [S.greatA2, .6], [S.back, .3], [S.rush, .9]],
    horns:      [[0, 1], [S.shout, .75], [S.dance, 1], [S.danceAll, .6], [S.fall, .9], [S.pickup, .85], [S.hymnB, .8], [S.great, 1], [S.back, .9]],
    pogo:       [[0, .9], [S.back, 1]],
    bass:       [[0, .42], [S.hymnB, .48], [S.great, .42], [S.last, 1]],
    strum:      [[0, 1]],
    harpcolumn: [[0, .42], [S.hymnA2, .56], [S.great, .7]],
    bowwheel:   [[0, .8], [S.pickup, 1], [S.great, 1], [S.back, .5], [S.coda, .42], [S.last, .6]],
    theremin:   [[0, .85], [S.great, .7]],
    organ:      [[0, .55], [S.fall, .7], [S.hymnB, .95], [S.great, .62], [S.hang + 4, .8], [S.back, .55], [S.coda, .4], [S.last, .7], [S.end, 1]],
    handbells:  [[0, .9], [S.guest, 1], [S.great, .6], [S.back, .7], [S.coda, .6], [S.call, .42], [S.last, .8]],
    chimes:     1,
  },
  // the last hand: the bustle is held back so that the hymn's second statement is the loudest thing before the end
  master: { near: .25, trim: .5, fade: 1.2,
    gain: [[0, .5], [S.horns - 1, -2.5], [S.horns, -1], [S.climb - 1, -1.5], [S.climb, -2.5], [S.blaze, -5.5], [S.shout - .5, -5.5], [S.shout, -3.5], [S.fanfare, -4.5], [S.dance, -5.5],
      [S.danceAll - .1, -3.5], [S.danceAll, -4.2], [S.fall - 1, -2], [S.fall, -2.5], [S.guest, -3], [S.guest + 8, -2], [S.pickup, -1.8], [S.hymn, -.4], [S.hymnA2 - 1, -.4], [S.hymnA2, -1.8], [S.hymnB, -2.2], [S.hymnB + 24, -2.4], [S.great - 12, -2.4], [S.great - 6, -3.6], [S.great - .1, -3.6],
      [S.great, -1.4], [S.greatA2 - .1, -1.4], [S.greatA2, 0], [S.hang, -.5], [S.hang + 4, 0], [S.back - .1, .5], [S.back, 0], [S.back + 2, -1.5], [S.backTune, -3], [S.rush, -3], [S.coda, -3.5], [S.call, -2.5], [S.last, -2],
      [S.hush - .1, -2], [S.hush + .3, -14], [S.end - .2, -14], [S.end, -.5]],
    width: [[0, 0], [S.great - 1, 0], [S.great, 2], [S.back - .1, 2], [S.back, 0]] },
  film: FILM,
  filmCarry: true,
};
