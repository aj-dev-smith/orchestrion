/* WIND THE KEY. Track 1 of One Marble: an original overture in D, 4/4, for the top of the tower at first light.

   THE IDEA. A clock is wound and begins to tick, once a second, and it never changes its mind: ♩ = 120, so two
   beats are one real second from the first bar to the last. Everything that wakes has to fit round that tick.

   THE TUNE (docs/ALBUM.md): 5 1' 7 5 | 6 3 = A D C# A | B F#. It is told three times, at three speeds of the same
   clock: slow and alone (one ball), at walking pace (the wheels engage), and slow again with everything behind it.
   In the great statement the second voice says its first four notes twice as fast wherever the tune holds a long one: a
   small wheel turning inside a big one.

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
/** single notes by hand: { index: velocity } · a stretch of a line further back: beats b0..b1 at k times */
const lean = (l, o) => l.map(([n, d, v], i) => [n, d, o[i] ?? v]);
const under = (l, at, b0, b1, k) => { let b = at; return l.map(([n, d, v]) => { const q = b >= b0 && b < b1 ? v2(v * k) : v; b += d; return [n, d, q]; }); };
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
const turnOf = b => { for (const h of HARM) if (h[0] > b + 1e-6) return h[0]; return END; };       // the next change of harmony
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
  ...lean(dyn(slow(A1), 8, .48, .54), { 2: .60, 4: .70 }),                             // the tune, alone (it leans on the C sharp and on the B)
  ...dyn(TUNE, WHEELS, .58, .74), ['D5', 4, .66],
  ...under(dyn(TUNE, GEARS, .88, .95), GEARS, 64, 72, .82), ['D5', 4, .95],            // (it steps back for the second voice in the middle · the last D: the same note, but the chord under it is Bb)
  ...dyn(L('F5:1.5 A#5:.5 A5:1 F5:1 | G5:3 D5:1 | G5:1.5 C6:.5 B5:1 G5:1 | A5:3 E5:1'), KEYS, .82, .9),       // the tune in Bb, in C …
  ...dyn(L('A5:1.5 D6:.5 C#6:1 A5:1 | B5:1.5 E6:.5 D6:1 B5:1 | C#6:2 D6:2 | E6:4'), HOUR, .8, 1),             // … and climbing over the A
  ...dyn(up(GREAT, 12).slice(0, 13), SUN, .95, 1), ...dyn(up(GREAT, 12).slice(13), SUN2, .74, 1),
  ['D6', 3, 1], ['F6', 1, .92], ['E6', 2, 1], ['G6', 6, 1],                           // Bb, C, and the G that ought to fall to F#
  ...lean(dyn(slow(A1).slice(0, 4), POISED, .5, .46), { 2: .60 }), ['B4', 8, .74],     // A D C# A | B …
];
const cell = r => { const [a, b, c] = { D: ['A4', 'D5', 'C#5'], A: ['E4', 'A4', 'G4'], Bm: ['F#4', 'B4', 'A4'], G: ['D5', 'G5', 'F#5'], Em: ['B4', 'E5', 'D5'], Bb: ['F4', 'A#4', 'A4'], C: ['G4', 'C5', 'B4'] }[r]; return [[a, 1.5], [b, .5], [c, 1], [a, 1]]; };
const swell4 = (l, at) => { let b = at; return l.map(([n, d]) => { const v = lerp(.55, .8, ((b - SUN) % 16) / 15) * lilt(b); b += d; return [n, d, v2(v)]; }); };   // (it leans into every fourth bar)
const altoLine = [
  // a second voice for the tune: it moves when the tune is still
  ...under(dyn(L('F#4:3 E4:1 | D4:1 E4:1 F#4:1 D4:1 | B3:2 D4:2 | B3:1 D4:1 C#4:1 E4:1 | F#4:2 D4:2 | B4:1 A4:1 B4:1 D5:1 | A4:1.5 F#4:.5 E4:1 E4:1 | F4:4'), GEARS, .38, .5), GEARS, 64, 72, 1.7),
  ...dyn(L('D5:2 D5:2 | A#4:2 G4:2 | E5:2 D5:2 | C5:2 A4:2'), KEYS, .55, .62),
  ...dyn([...Array(8).fill(['A4', 1]), ...Array(11).fill(['A4', .5]), ['A4', 2.5]], HOUR, .25, .16),      // (it gets out of the climb's way)
  // the small wheel: the tune's four notes, twice as fast, inside the big ones. It says them outright where the tune holds a long note
  // (bars 30, 31, 38, 42) and in between it listens: the same gesture, turned toward the next bar's chord
  ...swell4([...cell('D'), ...cell('A'), ...L(`F#4:1.5 B4:.5 D5:1 B4:1 | F#4:1.5 D5:.5 B4:1 A4:1 | D5:1.5 G5:.5 E5:1 D5:1 | A4:1.5 D5:.5 F#5:1 D5:1 | B4:1.5 E5:.5 G4:1 B4:1 | E4:1.5 A4:.5 C#5:1 E5:1`),
    ...cell('D'), ...L('E4:1 C#5:1 D5:1 C5:1 | G4:1.5 D5:.5 E5:1 D5:1 | D5:1 A#4:1 E4:1 C#5:1 | F#4:1.5 D5:.5 C#5:1 F#4:1 | G4:1 B4:1 E4:1 C#5:1 | F4:1.5 A#4:.5 D5:1 A#4:1 | G4:1.5 C5:.5 E5:1')], SUN),
  ['G4', 13, .8], ['E4', 8, .22],
];

// ---- THE PARTS -------------------------------------------------------------------------------------
const P = { musicbox: [], kalimba: [], harpcolumn: [], tonguedrum: [], bowwheel: [], bells: [], handbells: [], marimba: [], staircase: [], dulcimer: [], horns: [], organ: [], bass: [] };
const put = (k, ev) => P[k].push(...ev);
const chord = (at, notes, v, d) => notes.map((n, i) => [r4(at), n, v2(v * (1 - .03 * i)), r4(d)]);
/** A GEAR. `order` is its teeth: which chord tone each one plucks. It turns at one speed from b0 to b1 whatever the
    bars do; its first tooth is marked, and every tooth has its own weight, always the same, so you hear it come round.
    The hand on it breathes with the phrase (four bars), and a fast wheel (`duck`) gives way while the tune is moving. */
const TOOTH = [1, .74, .84, .68, .80, .72, .88, .70], breath4 = b => { const u = (b % 16) / 16; return u < .5 ? lerp(1.02, .86, u / .5) : lerp(.86, 1.06, (u - .5) / .5); };
const LEAD_AT = []; { let b = 0; for (const [, d] of lead){ LEAD_AT.push([b, d]); b += d; } }
const still = b => { let q = LEAD_AT[0]; for (const e of LEAD_AT) if (e[0] <= b + 1e-6) q = e; else break; return q[1] >= 2; };
const gear = (k, order, step, b0, b1, lo, hi, v0, v1 = v0, { dur = step, only, at0 = b0, duck = false, gap = [], thin = [] } = {}) => {
  for (let i = 0, b = b0; b < b1 - 1e-6; i++, b = b0 + i * step){
    const t = tones(chAt(b), lo, hi, only), j = ((Math.round((b - at0) / step)) % order.length + order.length) % order.length, o = order[j]; if (o === null || !t.length || gap.some(([p, q]) => b >= p && b < q) || (thin.some(([p, q]) => b >= p && b < q) && i % 2)) continue;
    const n = o < t.length ? t[o] : t[(o - 1) % t.length];
    put(k, [[r4(b), n, v2(lerp(v0, v1, (b - b0) / (b1 - b0)) * TOOTH[j] * breath4(b) * (duck ? still(b) ? 1.05 : .88 : 1)), r4(Math.min(dur, Math.max(.5, turnOf(b) - b)))]]);      // (a string is damped when the chord turns)
  } };

// THE MUSIC BOX, 3 teeth of an eighth. The spring takes up the slack first
{ const w = ['D6', 'F#6', 'B5', 'D6', 'F#6', 'B5', 'D6', 'F#6']; [16, 18, 19.5, 20.75, 21.75, 22.5, 23, 23.5].forEach((b, i) => put('musicbox', [[b, w[i], v2(.5 + .015 * i), 1]])); }
gear('musicbox', [0, 2, 1], .5, WHEELS, GEARS, 'G5', 'A6', .55, .55, { dur: 1 });
gear('musicbox', [0, 2, 1], .5, GEARS, BREATH, 'G5', 'A6', .5, .7, { dur: 1, thin: [[64, 72]] });               // (the middle of the second telling is thinned, so that the horns open it out at 72)
gear('musicbox', [0, null, 1, null, 3, null, 1, null], .5, SUN, 136, 'A5', 'D7', .72, .75, { dur: 1 });      // the sun: long steps; every four bars more of the teeth are in
gear('musicbox', [0, 2, 1, 2, 3, 2, 1, 2], .5, 136, CUT, 'A5', 'D7', .72, .85, { dur: 1 });
put('musicbox', [[197.5, 'E5', .38, 2], [198.5, 'A5', .4, 2], [199.75, 'D6', .42, 2], [201, 'A6', .38, 2]]);      // the spring, going up as the marble goes down (it is through the floor at beat 201.1)

// THE KALIMBA, 5 teeth of a sixteenth (it answers between the box's notes)
gear('kalimba', [0, null, 2, null, 1], .25, 32, GEARS - .5, 'G4', 'G5', .5, .58, { duck: true, gap: [[54, 56]] });
gear('kalimba', [0, null, 2, 1, null], .25, GEARS, BREATH, 'G4', 'G5', .52, .75, { duck: true, gap: [[86, 88]], thin: [[64, 72]] });
gear('kalimba', [0, null, 1, 2, null, 2, 1, null], .25, 136, 176, 'G4', 'G5', .6, .72, { duck: true });

// THE HARP: two notes under the tune when it is alone, then 4 teeth of an eighth, then the whole column
const HARP = new Set('B2 D3 E3 F#3 G3 A3 B3 C#4 D4 E4 F#4 G4 A4 B4 C#5 D5 E5 F#5 A5'.split(' '));
put('harpcolumn', [[8, 'D3', .85, 6], [12, 'A3', .6, 4], [16, 'B2', .85, 6], [18, 'F#3', .6, 4], [20, 'D4', .55, 4], [22, 'F#4', .5, 2]]);
// (when the wheels engage it puts the ground under them: the roots, and one soft tone above on the third beat)
put('harpcolumn', [[24, 'D3', .68, 4], [26, 'A3', .40, 2], [28, 'B2', .72, 4], [30, 'F#3', .42, 2], [32, 'G3', .70, 2], [34, 'F#3', .68, 2], [34, 'D4', .40, 2], [36, 'E3', .74, 2], [38, 'A3', .72, 2], [38, 'C#4', .42, 2]]);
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
put('bowwheel', chord(LAST + .75, ['A3', 'E4'], .24, 6.6));                                  // (the tune's last word first, alone)

// THE TOWER BELLS: the first of the bar; the hour (six, on A); then the bass's own scale, a bell a bar
for (const [b, n, v = .6] of [[56, 'D5'], [60, 'B4'], [64, 'D5'], [68, 'E4'], [72, 'F#4'], [76, 'G4', .45], [82, 'E4'], [84, 'D5'], [88, 'A#4'], [92, 'G4', .45], [96, 'G4', .45], [100, 'E4']]) put('bells', [[b, n, v, 4]]);
for (let i = 0; i < 6; i++) put('bells', [[STRIKE + 2 * i, 'A4', i === 5 ? 1 : v2(.7 + .05 * i), 4]]);
['D5', 'C#5', 'B4', 'A4', 'G4', 'F#4', 'E4', 'A4', 'F#4', 'E4', 'G4', 'G4', 'A4', 'E4', 'D5', 'G4'].forEach((n, i) => put('bells', [[SUN + 4 * i, n, i % 8 ? .85 : 1, 4]]));
put('bells', [[158, 'D5', .75, 2]]);                                                   // (166 and 174 are the tune's highest places: no bell on A there)

// THE HAND BELLS: the tune's four notes again, small and far off, wherever the tune holds its breath. Then the tune
const tiny = (at, ns, v) => { const [a, b, c] = ns.split(' '); put('handbells', [[at, a, v, .7], [at + .75, b, v2(v * .85), .4], [at + 1, c, v2(v * .92), .5], [at + 1.5, a, v2(v * .85), 1.4]]); };
tiny(29, 'F#5 B5 A5', .42); tiny(38, 'E5 A5 G5', .44); tiny(45, 'D6 G6 F#6', .48); tiny(53, 'A5 D6 C#6', .55);
put('handbells', pin(L('F#5:1.5 A5:.5 E5:1 F#5:1 | D5:3 D5:1 | D5:1.5 G5:.5 F#5:1 D5:1 | G5:3 E5:1'), GEARS, .48, .56, .9));                         // the second telling: they sing over it, in thirds and sixths …
put('handbells', pin(up(TUNE, 12).slice(12), 72, .62, .78, .9)); put('handbells', chord(84, ['D6'], .8, 3));                                     // … and take the tune's own octave when the horns come in
for (const [b, ns, v] of [[94, 'D6', .4], [102, 'E6', .45], [104, 'A5 D6', .6], [106, 'A5', .6], [108, 'B5 D6', .7], [110, 'D6', .7], [112, 'C#6', .9], [114, 'D6', .95], [116, 'E6', 1]]) put('handbells', chord(b, ns.split(' '), v, 1.8));   // (two far answers while the key turns; then they climb with the tune: C#, D, E)
put('handbells', pin(up(GREAT, 12), SUN, .92, 1, .9)); put('handbells', [[176, 'D6', 1, 3.6], [180, 'E6', 1, 1.9], [182, 'G6', 1, 1.9]]);

// THE MARIMBA: the fast wheel, 7 teeth of a sixteenth, then 8
gear('marimba', [0, 2, 1, 3, 2, 4, 3], .25, 64, KEYS, 'A3', 'D5', .52, .62, { duck: true });                      // (56 the grand and the kit, 64 this and the second voice, 72 the horns)
gear('marimba', [0, 2, 1, 3, 2, 4, 3], .25, KEYS, BREATH, 'A3', 'D5', .62, .9, { duck: true });
gear('marimba', [0, 2, 1, 3, 2, 4, 3, 1], .25, SUN + 16, CUT, 'D4', 'G5', .72, .88, { duck: true });               // (it waits for the second half of the stanza, and comes back an octave clear of the strings)

// THE STAIRCASE: only ever a gesture. It runs in the bars where the tune stands still
const SC = 'A4 B4 C#5 D5 E5 F#5 G5 A5 B5 C#6 D6 E6 F#6 G6'.split(' ');
const run = (at, from, to, v0, v1, step = .25) => { const a = SC.indexOf(from), b = SC.indexOf(to), s = Math.sign(b - a); for (let i = 0; i <= Math.abs(b - a); i++) put('staircase', [[r4(at + i * step), SC[a + s * i], v2(lerp(v0, v1, i / Math.abs(b - a))), .5]]); };
run(61, 'B5', 'D5', .45, .5, .5); run(77, 'D6', 'E5', .55, .65);
run(106, 'A4', 'G5', .6, .7); run(110, 'B4', 'A5', .7, .8); run(112, 'C#5', 'A5', .75, .85); run(116, 'E5', 'E6', .85, 1);
run(130, 'D5', 'D6', .75, .9); run(132.25, 'E6', 'G5', .85, .7); const skip = (at, ns, v0, v1, step = .5) => ns.split(' ').forEach((n, i, a) => put('staircase', [[r4(at + i * step), n, v2(lerp(v0, v1, i / (a.length - 1))), .5]]));
skip(146, 'E5 G5 B5 E6 C#6 A5 G5 E5', .8, .7);                                          // (a broken chord, E minor into A …
skip(164, 'D6 A#5 G5 D5', .85, .7); run(174, 'A4', 'A5', .8, .95);                       // … and G minor falling from under the tune's long G: the one dark bar of the stanza)
'A4 D5 E5 G5 A5 B5 D6 E6'.split(' ').forEach((n, i) => put('staircase', [[180 + i * .5, n, v2(.85 + .02 * i), .5]]));

// THE GRAND: long long short, the chord over its root
const grand = (b0, b1, v0, v1 = v0) => { for (let b = b0; b < b1; b += 4) for (const [o, w] of TD){ const x = b + o, c = chAt(x), v = lerp(v0, v1, (b - b0) / (b1 - b0)) * w; if (o !== 1.5) put('dulcimer', [[x, root(c, 'A1'), v2(v), 1.4]]); if (b0 !== KEYS) put('dulcimer', chord(x, tones(c, 'C5', 'B5'), v * .66, o === 3 ? .9 : 1.4)); } };       // (roots, and the chord high and open: the octave between belongs to the strings)
grand(GEARS, KEYS, .5, .62); grand(KEYS, HOUR, .75, .82);
for (let b = HOUR; b < BREATH; b += b < 112 ? 1 : .5) put('dulcimer', chord(b, b < 116 ? ['A2'] : ['A1', 'A2'], lerp(.5, 1, (b - HOUR) / 14) * (b % 2 ? .8 : 1), .5));
put('dulcimer', pin(L('F5:1.5 A#5:.5 A5:1 F5:1 | G5:3 D5:1 | G5:1.5 C6:.5 B5:1 G5:1 | A5:3 E5:1'), KEYS, .9, .95));      // the tune, when it changes key: hammered out with the belt
const HITS = [176, 177.5, 179, 180, 181.5, 183];                                       // the last climb: long long short, everybody at once
for (const b of HITS){ const c = chAt(b), R = root(c, 'A1'), v = b % 4 ? .86 : 1; put('dulcimer', [[b, R, v, 1.2], ...chord(b, tones(c, 'C5', 'B5'), .8 * v, 1.1)]); }
for (let b = SUN; b < 136; b += 2){ const c = chAt(b), R = root(c, 'A1'); put('dulcimer', b % 4 ? chord(b, tones(c, 'C5', 'B5'), .62, 1.8) : [[b, R, .98, 3.4]]); }      // sunrise: first in halves …
for (let b = 136; b < 176; b++) if (b < SUN2 || b >= 160 || !(b % 2)){ const c = chAt(b), R = root(c, 'A1'); put('dulcimer', b % 2 ? chord(b, tones(c, 'C5', 'B5'), b % 4 === 1 ? .60 : .66, .9) : [[b, R, b % 4 ? .84 : .98, 1.8]]); }   // … then it stops leaning and strides, a low root and an open chord

P.dulcimer = P.dulcimer.filter(e => e[1] !== 'C5');                                     // (twenty strings: the tune's C6 at 97 is worth more than this one, which the horns have)

// THE HORNS: a floor under the second half of the tune, the turns of the key, and at last the tune itself
const hn = (b, ns, v, d) => put('horns', chord(b, ns.split(' '), v, d));
hn(72, 'D4 F#4', .42, 3.8); hn(76, 'D4 B4', .5, 3.8); hn(80, 'D4 F#4', .5, 1.8); hn(82, 'E4 B4', .55, .9); hn(83, 'E4 A4', .55, .9);
hn(84, 'D4 D5', .85, 3.6); hn(88, 'D4 A#4', .74, 3.4); hn(92, 'D4 G4', .6, 3.4); hn(96, 'E4 G4', .64, 3.4); hn(100, 'A3 E4', .74, 3.4);      // (under the tune, never on it)
hn(104, 'A3 F#4', .5, 3.6); hn(108, 'A3 D4', .6, 3.6);
for (const b of [112, 112.75, 113.25, 114, 114.75, 115.25, 116, 116.5, 117, 117.5]) hn(b, b < 114 ? 'C#5 E4' : b < 116 ? 'D5' : 'E5 C#5', lerp(.7, 1, (b - 112) / 5.5), .4);
put('horns', pin([...slow(A1), ...slow(B1)], SUN, .95, 1, .93));
put('horns', pin(L('D5:4 | C#5:2 C5:2 | B4:4 | A#4:2 G4:2'), SUN2, .62, .9, .94));                                         // the second stanza: a line of their own under it, a step at a time, down
put('horns', pin(L('D5:3 F#4:1 | G4:2 E4:2'), 168, .95, 1, .93)); for (const [i, b] of HITS.entries()) hn(b, b < 179 ? 'D5 A#4' : b < 180 ? 'A#4' : 'E5 C5', 1, i % 3 === 2 ? .85 : 1.35);          // … and back to the tune, a third below it
for (const [b, n, d] of [[120, 'D4', 3.8], [124, 'A3', 3.8], [128, 'D4', 3.8], [132, 'D4', 3.8], [136, 'D4', 3.8], [140, 'D4', 3.8], [148, 'A3', 3.8], [168, 'D4', 3.8], [174, 'A3', 1.8], [176, 'D4', 1.3], [177.5, 'D4', 1.3], [179, 'D4', .8]]) put('horns', [[b, n, .8, d]]);

// THE LIGHT ORGAN AND ITS CHOIR
/** the pipes: the bass and one open interval over it (a fifth where the chord has one, else the octave), below everybody else */
const pedal = c => { const r = root(c, 'C2'), t = tones(c, name(num(r) + 7), name(num(r) + 7)); return [r, t[0] || name(num(r) + 12)]; };
const org = (b0, b1, v0, v1, pipes = true, choir = true) => { for (const [b, c, d] of spans(b0, b1)){ const v = lerp(v0, v1, (b - b0) / (b1 - b0));
  if (pipes) put('organ', chord(b, pedal(c), v, d - .12)); if (choir) put('organ', chord(b, tones(c, 'G4', 'F#5').filter(n => !(n === 'D5' && (b === 152 || b === 168)) && !(n === 'A4' && b >= 156 && b < 176) && !(n === 'G4' && b >= STRIKE && b < BREATH)).map(n => n + '|choir'), v * .9, d - .12)); } };
put('organ', chord(LAST - 180, ['B3|choir', 'F#4|choir'], .26, 7.6));                 // (beat 16: the first breath)
org(40, GEARS, .28, .36, false); org(GEARS, 72, .36, .4, false); org(72, KEYS, .42, .6); org(KEYS, HOUR, .66, .72); org(HOUR, 116, .5, .9);
put('organ', chord(116, ['A2', 'E3', 'C#5|choir', 'E5|choir'], 1, 1.9));
org(SUN, 136, .95, 1, true, false); org(136, 176, .95, 1); for (const b of HITS) put('organ', [...chord(b, pedal(chAt(b)), 1, b % 4 === 3 ? .8 : 1.3), ...(b % 4 ? [] : chord(b, tones(chAt(b), 'G4', 'F#5').map(n => n + '|choir'), 1, 3.88))]);                              // (the choir waits for the second half of the stanza)
put('organ', chord(LAST + .75, ['E4|choir', 'A4|choir'], .2, 6.6));                     // (E and A under it; the D is the music box's, very high, last)

// THE GREAT STRINGS: roots
const bs = (b0, b1, v, extra) => { for (const [b, c, d] of spans(b0, b1)){ put('bass', [[b, root(c, 'A1'), v2(v), d]]); if (extra && d >= 4) put('bass', [[b + 3, root(c, 'A1'), v2(v * .7), 1]]); } };
bs(48, GEARS, .5); bs(GEARS, KEYS, .68, true); bs(KEYS, HOUR, .85, true);
for (let b = HOUR; b < BREATH; b += 2) put('bass', [[b, 'A2', v2(.62 + .022 * (b - HOUR)), 2]]);
bs(SUN, 176, 1, true); for (const b of HITS) put('bass', [[b, root(chAt(b), 'A1'), 1, b % 4 === 3 ? .9 : 1.4]]);                                                                 // (the hour stood on A2: the D under the sun is the lowest thing heard for sixteen beats)

// ---- DRUMS -------------------------------------------------------------------------------------------
const D = {}, hit = (l, b, v, ...c) => (D[l] ||= []).push([r4(b), v2(v), ...c]);
// the tick: once a second. It is heard bare at both ends, and it is somewhere in every bar between
const tock = (b, v, k = 1) => { hit('hat', b, v); if (b % 4) hit('tomHigh', b, .15 * k); else hit('kick', b, .24 * k); };        // tick, tock: a bright click each, a low knock and a high one (the high one is what a small speaker still says)
for (let b = 0; b < BREATH; b += 2) if (b !== 2){ const v = b < 8 ? .94 : 1; if (b < 48) tock(b, b < WHEELS || b % 4 === 0 ? v : .92, b < WHEELS ? 1 : .7); else hit('hat', b, b % 4 ? .92 : 1); }
for (let b = CUT; b <= 200; b += 2) tock(b, b === 200 ? .74 : b % 4 ? .88 : .94, b > LAST ? .8 : 1);
for (let b = GEARS; b < KEYS; b += .5) if (b % 2) hit('hat', b, b % 1 ? .24 : .34);
for (let b = GEARS; b < KEYS; b += 4) for (const [o, w] of TD) hit('kick', b + o, lerp(.42, .62, (b - GEARS) / 32) * w);
for (let b = 72; b < 84; b += 4) hit('snare', b + 2, .26 + .02 * (b - 72));
hit('ride', 83, .3); hit('crash', 84, .55);
const TOMS = ['floorHigh', 'floorHigh', 'tomLow', 'floorHigh', 'tomMid', 'tomLow', 'tomHiMid', 'tomMid'];
for (let b = KEYS; b < HOUR; b += 4){ for (let i = 0; i < 8; i++) hit(TOMS[i], b + i * .5, (i === 0 || i === 3 || i === 6 ? .6 : .32)); for (const [o, w] of TD) hit('kick', b + o, .8 * w); hit('snare', b + 2, .4); }
hit('crash', KEYS, .6); hit('crash', 96, .7);
for (let b = HOUR; b < BREATH; b += 2) hit('kick', b, .42 + .03 * (b - HOUR));
for (let i = 0; i < 40; i++) hit('snare', 108 + i * .25, (.1 + .75 * (i / 40) ** 1.7) * (i % 4 ? .85 : 1));
for (let i = 0; i < 16; i++) hit('ride', 110 + i * .5, .12 + .03 * i);
hit('kick', BREATH, 1); hit('snare', BREATH, .9); hit('china', BREATH, .8, .5);
const broad = (b, v) => { hit('kick', b, v); hit('kick', b + 1, v * .5); hit('snare', b + 2, v * .92); hit('kick', b + 3, v * .7); hit('kick', b + 3.5, v * .5); for (let i = 0; i < 8; i++) hit(i % 4 ? 'hat' : 'ride', b + i * .5, v * (i % 2 ? .32 : .5)); };
const half = (b, v) => { hit('kick', b, v); hit('floorHigh', b, v * .5); hit('snare', b + 2, v * .9); for (let i = 0; i < 4; i++) hit('ride', b + i, v * (i % 2 ? .34 : .55)); };      // three grooves: the sun in half time …
for (let bar = 30; bar < 34; bar++) half(4 * bar, .95);
for (let bar = 34; bar < 44; bar++) if (bar === 38 || bar === 39){ for (let i = 0; i < 8; i++) hit('ride', 4 * bar + i * .5, (i % 4 ? .3 : .5) + .02 * i); hit('kick', 4 * bar, .7); } else broad(4 * bar, bar < 36 ? .84 : .92);      // … at a walk …
for (const b of HITS){ hit('kick', b, 1); hit('snare', b, b % 4 ? .82 : .95); hit('floorHigh', b, 1); hit('tomLow', b, .7); }      // … and at the end no groove at all: blows
for (let b = SUN; b < CUT; b += 2) hit('hat', b, b % 4 ? .62 : .72);                       // (the tick, still)
for (let i = 0; i < 16; i++) hit('snare', 180 + i * .25, (.22 + .045 * i) * (i % 2 ? .85 : 1));                    // (a roll under the last three, up to the cut)
for (let i = 0; i < 8; i++) hit('snare', 158 + i * .25, .2 + .06 * i);
const fill = (b, v) => ['tomHigh', 'tomHigh', 'tomHiMid', 'tomHiMid', 'tomMid', 'tomLow', 'floorHigh', 'floorHigh'].forEach((l, i) => hit(l, b + i * .25, v + .02 * i));
for (const b of [144, 148, 168, 172]) for (const [o, l, v] of [[0, 'floorHigh', .8], [1.5, 'tomLow', .55], [3, 'floorHigh', .7]]) hit(l, b + o, v);              // (the stanza's last two bars: the toms put their weight in)
for (const [b, v] of [[SUN, 1], [128, .5], [136, .85], [144, 1], [160, .9], [168, .95], [176, 1], [180, 1]]) hit('crash', b, v);
fill(142, .65); fill(150, .75); fill(166, .75); fill(182, .85); hit('china', 164, .7);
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
  // the marble comes in, and the key is wound: first across the square, where it goes into the spine, then face on
  shot(-10.5, -4.9, [-9, .6, 2, -7.4, 7.1, -6.5, 70], [-9, .8, 1.7, -7.4, 7.3, -6.5, 70]),
  shot(-4.9, 0, [8, 49, -36, 38, 45, -47, 46], [-2.6, 15, 48, -20, 39, 45, -46, 48], [26, 47, -8, 40, 45, -45, 48]),
  // TICK: one note (its hour lights behind it), one tick, and then where we are
  shot(0, 4, [.4, -.9, 3, -6, 10.5, -20, 60], [-1, 0, 1, -6.4, 11, -20, 60]),
  shot(4, 8, [14, 86, -46, 38, 86.5, -66, 50], [19, 90, -45, 38, 87.5, -66, 46]),
  shot(8, 11.5, [0, 17, 64, 0, 28, -96, 58], [0, 13.5, 56, 0, 27.5, -96, 58]),
  shot(11.5, 16.5, [1, 5, 1.2, -2, 8.5, -14, 55], [.1, 5.7, -.2, -2.3, 8, -14, 51]),
  shot(16.5, 22.5, on('musicbox', .55, 13, 2.5, -1, 50), on('musicbox', -.3, 8, 1.2, -1.4, 42)),
  // WHEELS: they engage, one after another. A wheel drops in; then its machine plays
  shot(22.5, 28, [-29, 75, -65, -46, 73, -77.5, 46], [-31, 71, -63, -47.5, 71, -77.5, 50]),
  shot(28, 32, on('handbells', .5, 7.5, .4, -2.6, 38, 2), on('handbells', .3, 7, 0, -2.6, 38, -2)),
  shot(32, 36, [-9.5, -2.2, 28.5, -40, 38, -50, 56], [33.4, -10, -2, 28, -15.5, 0, 14, 54], on('kalimba', .25, 7, .2, -3.6, 48)),
  shot(36, 40, [-15, 8.6, -3.6, -1, 8.2, -9, 44], [-12, 7.4, -1.6, 0, 7.8, -9, 44]),
  shot(40, 44, [13.5, 8.5, 21.5, 13.5, -4, 20, 46], [13.4, 4.4, 22, 13.5, -4, 19.8, 46]),
  shot(44, 47.4, [-11, -2.5, 6, -38, 24, -56, 58], [45.2, -11, -2, 5, -24, 5, -20, 56], [-12, -1, 3.4, -20, .8, -9, 54]),
  shot(47.4, 52, [-3.4, 5, 1, -.2, 7.8, -9, 48], [-1.6, 5.8, -.4, -.4, 7.6, -9, 45]),
  shot(52, 56, on('harpcolumn', -.6, 12, 3, 1, 50), on('harpcolumn', -.8, 9.5, 2, 1.4, 50)),
  // GEARS: the biggest wheel of all, then two dials with everything turning
  shot(56, 58, [-22, 16, -56, -52, 14, -77, 60], [-22, 20, -52, -52, 14, -77, 62]),
  shot(58, 61, [-54, 16, 36, 10, 14, -60, 60], [-46, 12, 39, 10, 15, -60, 58]),
  shot(61, 64, on('staircase', .5, 14, 4, 1.5, 48), on('staircase', .2, 11.5, 3, 1, 48)),
  shot(64, 72, on('marimba', -.5, 10, 2.2, -1.6, 50), [67.2, ...on('marimba', .1, 9, 1.4, -1.6, 50)], [69.4, ...on('dulcimer', .55, 10.5, 2, -2.4, 48)], on('dulcimer', .25, 9.5, 1.4, -2.4, 48)),
  shot(72, 78, [-15, 6, 38, -31.5, .8, -1, 18], [-5, 5.5, 38, -31.5, .8, -1, 18]),
  shot(78, 84, [1.8, 5.4, 1.2, .3, 7.9, -9, 46], [-.6, 5.9, -.2, -.6, 8, -9, 44]),
  shot(84, 91.5, [0, 72, 26, 0, -5, -2, 56], [87.6, 0, 44, 21, 0, -5, -4, 60], [12, 50, 30, 0, -5, -2, 58]),
  // KEYS: the tune changes ground twice
  shot(91.5, 96, on('dulcimer', -.5, 9.5, 2.4, -2.6, 48), on('dulcimer', -.1, 8, 1.6, -2.6, 46)),
  shot(96, 98, on('bass', .25, 9, 1.6, 0, 50), on('bass', .05, 8, .8, 0, 50)),
  shot(98, 100, on('drums', -.45, 10.5, 1.8, .6, 54), on('drums', -.25, 9.2, 2.2, .8, 54)),
  shot(100, 104, [-8, -3, 40, 4, 18, -60, 62], [-4, 0, 26, 2, 25, -60, 64]),
  // THE HOUR: six strokes, and an hour lights on each (there is a dial in every one of these)
  shot(104, 108, [3, 9, -44, 0, 19, -96, 44], [4, 9, -53, 0, 18, -96, 39]),
  shot(108, 110, [13.6, -1.6, -15.5, 23, 21, -48, 74], [13.2, -1, -17, 23, 23, -48, 74]),
  shot(110, 112, [12, 32, -26, -2, 47, -96, 74], [9, 34, -32, -1, 48, -96, 74]),
  shot(112, 116, on('horns', .3, 11.4, .2, 4.6, 62), on('horns', .1, 10, .8, 4.8, 64)),
  shot(116, 118, [190, 120, 190, 0, -6, -10, 50], [186, 116, 186, 0, -4, -10, 50]),
  shot(118, 120, [0, 48, -34, 0, 48, -96, 74], [0, 47, -44, 0, 47, -96, 74]),
  // THE SUN
  shot(120, 130, [7, 9.4, 80, 5, 2, 0, 44], [123.4, 7, 9, 77, 5, 3, 0, 44], [126.6, 2, 18, 60, 1, 17, -80, 58], [0, 31, 62, 0, 17, -80, 62]),
  shot(130, 134, [-27.6, 1.2, -9.4, -35.4, 3.2, -16.6, 54], [-28.4, 0, -9.6, -33.6, 1.4, -14.6, 54]),
  shot(134, 140, [4, 17, 60, 6, -5.5, 22, 46], [8, 8, 57, 5, -4.4, 10, 48]),
  shot(140, 144, [-22, 4.4, -1.6, -32, 1.6, -1, 54], [-19.6, 3, 1.4, -32, 2, -1, 48]),
  shot(144, 148, [18, 34, -16, 44, 43, -60, 58], [24, 40, -10, 43, 44, -60, 56]),
  shot(148, 152, on('drums', .3, 13, 3, 2.7, 56), on('drums', -.2, 11, 3.4, 2.5, 56)),
  // the sun goes behind one small cloud: stand outside
  shot(152, 159.3, [12, 48, 150, 0, 46, 0, 48], [155.4, 96, 98, 236, 0, 32, 0, 46], [157.8, 166, 119, 326, 0, 23, 0, 40], [170, 120, 330, 0, 23, 0, 40]),
  shot(159.3, 164.3, [-77, 2, -48, -86, 15, -76, 52], [-75, 4, -50, -86, 11, -76, 50]),
  shot(164.3, 168, [-23, 0, -11, -22, 4.5, -26, 56], [-15, 1, -13, -22, 5, -26, 56]),
  shot(168, 172, [-34, 14, -40, -56, 16, -79, 60], [-27, 34, -44, -53, 36, -79, 60]),
  shot(172, 176, [4.4, 5.4, 1.4, 3.2, 7.7, -8, 40], [5.4, 5.6, .8, 4, 7.5, -8, 38]),
  // everything, in one rise: out of the long shadows, up over the whole clock on the floor, and back to its face
  shot(176, 184, [0, -2.6, 40, 0, 8, -40, 60], [179, 0, 24, 50, 0, 2, -10, 60], [181.4, 0, 46, 42, 0, 2, -14, 60], [0, 44, 26, 0, 42, -96, 66]),
  // CUT: the chord does not come. The wheels are let go one by one, and one tick
  shot(184, 186, [-24, 46, -56, -52, 43, -78, 66], [-22, 44.6, -60, -52, 41, -78, 66]),
  shot(186, 188, [19, 90, -45, 38, 87.5, -66, 46], [21, 90.6, -46, 38, 87.5, -66, 45]),
  shot(188, 196, [-4, 6.4, 3.6, -2.4, 7.4, -11, 56], [-1.6, 7, .6, -1.8, 7.8, -11, 54]),
  shot(196, 206.5, [2.6, 8, 4.4, -1.6, 8, -9, 52], [198, 2.1, 8.2, 3.8, -1.5, 9.4, -8, 50], [199, 1.7, 7.4, 3.6, -1.5, 8.2, -7.2, 50], [200, .4, 6.4, 2.6, -1.5, 2.4, -5.6, 50], [201, -.6, 5.0, 1.4, -1.5, -4.6, -4.4, 48], [203.5, -1.4, 2.4, -.6, -1.5, -5.5, -3.7, 46], [-1.5, .6, -1.7, -1.5, -5.5, -3.7, 44]),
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
    harpcolumn: [[0, 1], [40, .85], [GEARS, .58], [SUN, .48], [CUT, 1]],
    tonguedrum: [[0, .55], [GEARS, .42], [SUN, .32]],
    bowwheel: [[0, .85], [GEARS, .50], [KEYS, .46], [SUN, .44], [CUT, .7]],
    bells: [[0, .5], [HOUR, 1], [SUN, .65]],
    handbells: [[0, .6], [GEARS, .62], [72, .72], [KEYS, .5], [112, .7], [SUN, .68]],
    marimba: [[0, .26], [SUN, .23]],
    staircase: [[0, .7], [HOUR, .6]],
    dulcimer: [[0, .55], [KEYS, .43], [SUN, .45]],
    horns: [[0, .4], [KEYS, .34], [HOUR, .44], [SUN, .66], [SUN2, .56], [176, .66]],
    organ: [[0, .7], [GEARS, .32], [KEYS, .24], [HOUR, .29], [SUN, .17], [CUT, .5]],
    bass: [[0, 1], [GEARS, .6], [KEYS, .75], [HOUR, .62], [SUN, 1]],
  },
  master: { near: .25, trim: .6, wind: [2.5, .36, 6], fade: .8, 
    gain: [[0, .4], [WHEELS, -1], [40, -1.7], [48, -1.8], [GEARS - .1, -1.4], [GEARS, -3.2], [84, -3.3], [KEYS, -3.2], [HOUR - .1, -3.2], [HOUR, -7], [STRIKE, -6.4], [112, -4.9], [116, -4.6], [BREATH, -3.4], [SUN - .1, -3.6], [SUN, -1.4], [124, -2.2], [128, -3.5], [136, -3.4], [144, -2.7], [SUN2 - .1, -2.6], [SUN2, -4.4], [168, -2.6], [176, -1.6], [CUT - .1, -1.2], [CUT + 3, 0], [202, 0], [203.35, -45], [END + 4, -45]],
    width: [[0, -1], [GEARS, 0], [BREATH, 0], [BREATH + .5, -3], [SUN - .1, -3], [SUN, 3], [CUT, 3], [CUT + 3, 0], [END, 0]] },
  // the world's own score (rooms/clocktower): plain data, every list is [[beat, value], …]
  world: {
    day: [[0, 0], [WHEELS, .05], [GEARS, .16], [KEYS, .26], [STRIKE, .36], [BREATH, .42], [SUN - .06, .455], [SUN, .50], [SUN + 2, .515], [140, .57], [SUN2, .69], [160, .74], [CUT, .82], [END, .82]],   // 0 before dawn, .5 the sun is over the bar of cloud … 1 full sun (track 10's)
    reset: .45,                                                                        // (the last picture keeps its sun until the film has faded)
    grain: [[TICK, 2], [WHEELS, 1], [GEARS, .5], [HOUR, 2], [SUN, .125], [CUT, 2]], stop: 202,      // the train lets through so many beats a step: the tick, then finer and finer, the six strokes, and running
    rate: [[0, 1], [GEARS, 2], [KEYS, 3], [HOUR, 1], [SUN, 4], [SUN2, 2], [160, 4], [176, 5], [CUT, 1]],      // teeth a beat: the tick never hurries, the wheels do
    bass: [...Array(17).keys()].map(i => SUN + 4 * i),                                  // the bass comes down the scale, a step a bar: so do the weights
    sink: [84, 3, 88, 3],                                                               // B flat takes the floor away, ring by ring, and KEYS gives it back
    clock: { six: BREATH, beats: 4 },                                                  // the hands: a minute a bar, and six o'clock on the sixth stroke
    pendulum: { release: 0, catch: 192, period: 32 }, wind: [.3, .36, 6],               // (it crosses the middle on the downbeat of every fourth bar)
    waves: [...[0, 1, 2, 3, 4, 5].map(i => [STRIKE + 2 * i, .6 + .08 * i]), [SUN, 1.3], [SUN2 + .5, 1], [156, .5], [158, .55], [176, 1]],
    drain: [-1.5, -5.38], drop: 201,                                                    // where and when the marble leaves: the hour hand's shadow points there
    tick: [...Array(101).keys()].map(i => 2 * i).filter(b => b !== 2 && b !== BREATH),   // the escapement's own beats (it is held from BREATH to SUN, and after 200)
    strokes: [0, 1, 2, 3, 4, 5].map(i => STRIKE + 2 * i),                             // the hour: six
    wheels: [[0, 'belt'], [8, 'harpcolumn'], [16, 'musicbox'], [WHEELS, 'kalimba', 'handbells'], [40, 'tonguedrum', 'organ'], [44, 'bowwheel', 'bass'], [GEARS, 'dulcimer', 'bells', 'drums'], [61, 'staircase', 'marimba'], [72, 'horns']],   // whose wheel drops in when
    teeth: { musicbox: [3, .5], harpcolumn: [4, .5], kalimba: [5, .25], marimba: [7, .25] }, mesh: SUN,                 // [teeth, beats a tooth]; from `mesh` every wheel has 8
    cut: CUT, hold: [[BREATH, SUN], [CUT, END]],
  },
  melody: lead, alto: { delay: GEARS, notes: altoLine },
  parts: P, drums: D,
};
