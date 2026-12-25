/* THE FURNACE (track 7). Giuseppe Verdi, "Dies irae" from the Messa da Requiem (1874, public domain),
   the opening chorus, G minor, Allegro agitato, half note = 80. Followed bar by bar in the 1895 vocal score
   (public domain scan); the machines are orchestrated from the composition, nobody's arrangement.

   THE STORY. The core of the tower: a foundry round a molten sun. Four hammer blows. The chorus climbs by
   semitones (Eb E F F# G) and falls by semitones (G F# F E Eb D C): the whole piece is that one stair, up and
   down. The second time the great drum answers every blow on the wrong beat, as Verdi asked for. Then the
   chorus modulates like metal giving way, the hammers walk (B C Db C), G major flares for one bar, the wail
   comes back over a pedal, and it all goes out: the same tune four times lower and softer until only the drum
   is left. Over the last embers a bell remembers the marble's tune, its harmony already on the way to D flat,
   and the last note is an F over D flat major: the first note of the moon (track 8 opens there).

   BARS. m = our bar from 0. Verdi's bars 1–24 = m 0–23 · his 25–28 (an exact repeat of 21–24) cut · his 29–65
   = m 24–60 · his 66–71 (two more links of the same sequence) cut · his 72–75 = m 61–64 · our close = m 65–68.
   The "stentato" (m 39) is five beats and the bar after it three, so the grid never moves. */

// ---- helpers ---------------------------------------------------------------------------------
const PC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const num = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return PC.indexOf(m[1]) + 12 * (+m[2] + 1); };
const name = k => PC[((k % 12) + 12) % 12] + (Math.floor(k / 12) - 1);
const up = (n, s) => name(num(n) + s);
const r4 = x => +x.toFixed(4);
const v2 = x => +Math.max(.04, Math.min(1, x)).toFixed(2);
const M = (m, b = 0) => 4 * m + b;                                     // bar, beat → the song's beat
const T3 = 2 / 3;
const sum = l => l.reduce((s, [, d]) => s + d, 0);
const tr = (line, s) => line.map(([n, d, v]) => v === undefined ? [up(n, s), d] : [up(n, s), d, v]);
/** a hairpin over a chained line, leaning on the bar */
const dyn = (line, v0, v1 = v0) => { const T = sum(line); let b = 0; return line.map(([n, d]) => {
  const v = v0 + (v1 - v0) * b / T, on = Math.abs(b % 4) < 1e-6 ? 1 : Math.abs(b % 2) < 1e-6 ? .95 : b % 1 ? .82 : .9; b += d; return [n, d, v2(v * on)]; }); };
/** a chained line → pinned events (null = a rest) */
const pin = (line, at, v0 = .7, v1 = v0, hold = .95) => { const T = sum(line), out = []; let b = 0;
  for (const [n, d] of line){ const v = (v0 + (v1 - v0) * b / T) * (Math.abs(b % 4) < 1e-6 ? 1 : b % 1 ? .86 : .93); if (n) out.push([r4(at + b), n, v2(v), r4(d * hold)]); b += d; } return out; };
const chord = (at, notes, v, d) => notes.map((n, i) => [r4(at), n, v2(v * (1 - .03 * i)), d]);
const P = { riff: [], horns: [], organ: [], chimes: [], bowwheel: [], theremin: [], staircase: [], marimba: [], dulcimer: [], bass: [], pogo: [], bowls: [] };
const put = (k, ev) => P[k].push(...ev);

// the sections, in beats (the room and the film read these: _form)
const HAM1 = M(0), IRAE1 = M(2), WAIL1 = M(4), FALL1 = M(8), HAM2 = M(10), IRAE2 = M(12), WAIL2 = M(14), FALL2 = M(18),
      SOLVET = M(20), SWELL = M(24), BREAK = M(26), FLASH = M(32), HAMMERS = M(34), STENT = M(39), FLARE = M(39, 5), DIES = M(41),
      EBB = M(49), EMBERS = M(57), QUANTUS = M(63), TUNE = M(65), LAST = M(67), END = M(69);

// ---- THE CHORUS: Verdi's voices, on the belt ------------------------------------------------------
// up the stair: "Di-es i-rae, di-es" (tenors and basses in octaves)
const CLIMB = [['G5', 2], ['D#5', 1.75], ['D#5', .25], ['E5', 1.75], ['E5', .25], ['F5', 1], ['F#5', 1]];
// down it: "il-la": half the chorus holds the G, the other half falls away from it
const WAIL = [['G5', 2], ['F#5', 1], ['F5', 1], ['E5', 1], ['D#5', 1], ['D5', 1], ['C5', 1],
              ['D5', T3], ['C5', T3], ['A#4', T3], ['C5', T3], ['D5', T3], ['D#5', T3], ['D5', T3], ['C5', T3], ['A#4', T3], ['C5', 1.75], ['D5', .25]];
// the bones of the great unison fall (the strings' sixteenths are the staircase's and the marimba's)
const BONES = [['G5', 1], ['C#6', 1], ['A5', 1], ['F#5', 1], ['D5', 1], ['A#4', 1], ['G4', 1], ['C4', 1]];
const HAMMER = n => Array.from({ length: 4 }, () => [n, 2]);
const DIESTUNE = [['G#5', 2], ['G5', 1], ['F5', 1], ['G#5', 2], ['G5', 2], ['F5', 2], ['D#5', 1], ['D5', 1], ['F5', 2], ['D#5', 2],
                  ['D#5', 2], ['D5', 1], ['C5', 1], ['D#5', 2], ['D5', 2], ['C5', 2], ['A#4', 1], ['A4', 1], ['C5', 2], ['B4', 2]];
const lead = [
  ...dyn(HAMMER('G5'), .95, 1), ...dyn(CLIMB, .72, .84), ...dyn(WAIL, .86, .7), ...dyn(BONES, .74, .6),
  ...dyn(HAMMER('G5'), 1), ...dyn(CLIMB, .82, .95), ...dyn(WAIL, 1, .8), ...dyn(BONES, .84, .66),
  ...dyn([['D5', 1], ['F5', 2], ['E5', 1], ['D5', 1], ['F5', 2], ['E5', 1], ['F5', 1], ['E5', 1], ['D5', 1], ['E5', 1], ['E5', 3], ['A5', 1]], .7, .86),   // Solvet saeclum
  ...dyn([['D5', 4], ['F5', 2], ['D#5', 1], ['D5', 1]], .42, .6),                                                     // the tenors, alone in the dark
  ...dyn([['G#5', 2], ['G5', 1], ['F5', 1], ['G5', 2], ['C5', 2], ['F#5', 2], ['F5', 1], ['D#5', 1], ['F5', 2], ['A#4', 2],
          ['E5', 2], ['D#5', 1], ['C#5', 1], ['D#5', 2], ['G#4', 2]], .84, .92),                                      // a tone lower each time
  ...dyn([['E5', 2], ['E5', 3], ['E5', 2], ['E5', 1]], .84, .95),                                                     // F flat: a white wall
  ['D#5', 1, .9], ['G#4', 1, .84], ['C#5', 1, .84], ['C5', 1, .82], ...[.87, .93, .98].flatMap(v => [['G5', 1, v], ['G5', 1, v], ['C#5', 1, v], ['C5', 1, v]]),   // "Di-es!" on two quarters; where his sopranos rest, the hammers' own Db and C
  ['B4', 1, .95], ['A#4', 1, .95], ['G#4', 1, .96], ['G4', 1, .96], ['F#4', 1.25, .98], ['F4', 1.25, .98], ['D#4', 1.25, 1], ['D4', 1.25, 1],
  ['G4', 3, .9],
  ...dyn(DIESTUNE, 1, .8),
  ...dyn(tr(DIESTUNE.slice(0, 18), -12), .5, .28), ['C4', 2, .27], ['D4', 1.5, .3], ['D4', .5, .22],
  ['D4', 2, .28], ['D4', 6, .22], ['G4', 3, .3], ['G4', 1, .24], ['G4', 2, .28], ['G4', 2, .24], ['F4', 3, .28], ['F4', 1, .22], ['F4', 2, .26], ['F4', 2, .22],
  ['A#4', 3.5, .24], ['A#4', .5, .16], ['A#4', 1, .22], ['A#4', 3, .18], ['A#3', 3.5, .06], ['A#3', .5, .04], ['A#3', 1, .05], ['A#3', 3, .04],   // "Quan-tus tre-mor" (the second time an octave down: the bell needs the room)
  ['F5', 8, .3],                                                                                                      // the moon's first note
];
const alto = [
  ...dyn(HAMMER('D5'), .9), ...dyn([['D5', 2], ['G4', 1.75], ['G4', .25], ['G4', 1.75], ['G4', .25], ['A4', 1], ['A4', 1]], .66, .78), ...dyn([['G4', 4], ['G4', 4], ['G4', 4], ['G4', 4]], .75, .6), ['G4', 8, .6],
  ...dyn(HAMMER('D5'), .95), ...dyn([['D5', 2], ['G4', 1.75], ['G4', .25], ['G4', 1.75], ['G4', .25], ['A4', 1], ['A4', 1]], .74, .88), ...dyn([['G4', 4], ['G4', 4], ['G4', 4], ['G4', 4]], .85, .7), ['G4', 8, .7],
  ...dyn([['F4', 1], ['A4', 2], ['A4', 1], ['F4', 1], ['A4', 2], ['A4', 1], ['A4', 1], ['A4', 1], ['A#4', 1], ['A#4', 1], ['A4', 3], ['C#5', 1]], .64, .8),
  ['D4', 4, .42], ['C4', 4, .40],
  ...dyn([['B4', 3], ['B4', 1], ['C5', 1.75], ['G4', .25], ['D#4', 2], ['A4', 3], ['A4', 1], ['A#4', 1.75], ['F4', .25], ['C#4', 2], ['G4', 3], ['G4', 1], ['G#4', 1.75], ['D#4', .25], ['B3', 2]], .76, .86),
  ...dyn([['B4', 2], ['B4', 3], ['B4', 2], ['B4', 1]], .76, .88),
  ['C5', 1, .84], ['G#4', 1, .8], ['C#5', 1, .9], ['C5', 1, .88], ...[.9, .94, .98].flatMap(v => [['B4', 1, v], ['C5', 1, v], ['C#5', 1, v], ['C5', 1, v]]),
  ['G4', 1, .9], ['F4', 1, .9], ['D#4', 1, .9], ['D#4', 1, .9], ['C#4', 1.25, .92], ['C4', 1.25, .92], ['C4', 1.25, .92], ['C4', 1.25, .95], ['B3', 3, .8],
  ...dyn([['B4', 2], ['B4', 2], ['B4', 2], ['C5', 2], ['G4', 2], ['G4', 2], ['B4', 2], ['C5', 2], ['F#4', 2], ['F#4', 2], ['F#4', 2], ['G4', 2], ['D4', 2], ['D4', 2], ['F4', 2], ['F4', 2]], .84, .68),
  ...dyn([['B3', 2], ['B3', 2], ['B3', 2], ['C4', 2], ['G3', 2], ['G3', 2], ['B3', 2], ['C4', 2], ['F#3', 2], ['F#3', 2], ['F#3', 2], ['G3', 2], ['D3', 2], ['D3', 2], ['F3', 2], ['F3', 2]], .4, .2),
  ...dyn([['B3', 4], ['B3', 2], ['C4', 2], ['F4', 2], ['D#4', 1], ['D4', 1], ['F4', 2], ['E4', 2], ['D#4', 2], ['C#4', 1], ['C4', 1], ['D#4', 2], ['D4', 2]], .22, .18),
  ['C#4', 8, .16], ['C#4', 4, .16], ['A#3', 4, .15], ['G#4', 8, .2],
];
const bassline = [
  ...dyn(HAMMER('G3'), 1), ...dyn([['G3', 2], ['D#3', 1.75], ['D#3', .25], ['E3', 1.75], ['E3', .25], ['F3', 1], ['F#3', 1]], .78, .88), ...dyn([['G3', 4], ['G3', 4], ['G3', 4], ['G3', 4]], .85, .7), ['G3', 8, .75],
  ...dyn(HAMMER('G3'), 1), ...dyn([['G3', 2], ['D#3', 1.75], ['D#3', .25], ['E3', 1.75], ['E3', .25], ['F3', 1], ['F#3', 1]], .86, .95), ...dyn([['G3', 4], ['G3', 4], ['G3', 4], ['G3', 4]], .95, .8), ['G3', 8, .85],
  ...dyn([['D4', 3], ['A3', 1], ['D4', 3], ['A3', 1], ['D4', 1], ['A3', 1], ['A#3', 1], ['G3', 1], ['A3', 3], ['A2', 1]], .8, .9),
  ...dyn([['C4', 2], ['A#3', 1], ['A3', 1], ['G#3', 2], ['G3', 1], ['F#3', 1]], .55, .7),                             // the basses' own stair down
  ...dyn([['F3', 2], ['G3', 1], ['G#3', 1], ['C4', 2], ['C3', 2], ['D#3', 2], ['F3', 1], ['F#3', 1], ['A#3', 2], ['A#2', 2], ['C#3', 2], ['D#3', 1], ['E3', 1], ['G#3', 2], ['G#2', 2]], .85, .92),
  ...dyn([['E3', 2], ['E3', 3], ['E3', 2], ['E3', 1]], .85, .95),
  ['G#3', 1, .9], ['G#2', 1, .85], ['F3', 1, .95], ['F#3', 1, .95], ...Array.from({ length: 3 }, () => [['G3', 1, 1], ['D#3', 1, .95], ['F3', 1, .97], ['F#3', 1, .97]]).flat(),
  ['G3', 1, 1], ['A#2', 1, 1], ['C3', 1, 1], ['D#3', 1, 1], ['F#3', 1.25, 1], ['A2', 1.25, 1], ['C3', 1.25, 1], ['D3', 1.25, 1], ['G2', 3, 1],
  ...dyn(Array.from({ length: 8 }, () => ['G3', 2]), .56, .5), ...dyn([...Array.from({ length: 6 }, () => ['D3', 2]), ['G2', 2], ['G2', 2]], .86, .78),
  ...dyn([['F3', 2], ['D#3', 1], ['D3', 1], ['F3', 2], ['D#3', 2], ['D3', 2], ['C3', 1], ['B2', 1], ['D3', 2], ['C3', 2],
          ['C3', 2], ['A#2', 1], ['A2', 1], ['C3', 2], ['A#2', 2], ['A2', 2], ['G2', 1], ['F#2', 1], ['G2', 2], ['G2', 2]], .46, .24),
  ...dyn([['F3', 2], ['D#3', 1], ['D3', 1], ['F3', 2], ['D#3', 2], ['D3', 2], ['C3', 1], ['B2', 1], ['C3', 4], ['C3', 2], ['A#2', 1], ['A2', 1], ['A#2', 4]], .28, .24),
  ['G#2', 2, .34], ['F#2', 1, .3], ['F2', 1, .28], ['G#2', 2, .32], ['F#2', 2, .28], ['A#2', 4, .28], ['F#2', 4, .28], ['C#3', 8, .3],
];

// ---- THE HARMONY: [beat, length, [bow wheel voicing], [organ voicing], [choir]] ------------------------
const H = [];
const har = (at, d, bow, org, choir = []) => H.push([at, d, bow, org, choir]);
for (const m of [2, 12]){                                                                  // Gm Eb | E° F+ D7: the bass goes up a stair
  har(M(m), 1.8, ['G3', 'A#3', 'D4'], ['G2', 'D3', 'G3', 'A#3']);
  har(M(m, 2), 1.9, ['G3', 'A#3', 'D#4'], ['D#3', 'G3', 'A#3'], ['D#4', 'G4']);
  har(M(m + 1), 1.9, ['G3', 'A#3', 'E4'], ['E3', 'G3', 'A#3'], ['E4', 'G4']);
  har(M(m + 1, 2), .9, ['A3', 'C#4', 'F4'], ['F3', 'A3', 'C#4'], ['F4', 'A4']);
  har(M(m + 1, 3), .9, ['A3', 'D4', 'F#4'], ['F#3', 'A3', 'D4'], ['F#4', 'A4']);
}
for (const m of [4, 14]) for (let i = 0; i < 4; i += 2) har(M(m + i), 7.7, i ? [] : ['G3'], ['G2', 'D3', 'G3'], ['G4', 'G5']);   // the held G under and over the fall: no chord, on purpose
for (const m of [20, 21]){ har(M(m), .9, ['A3', 'D4', 'F4'], ['D3', 'F3', 'A3']); har(M(m, 1), 1.9, ['A3', 'D4', 'F4'], ['D3', 'A3', 'D4'], ['F4', 'A4', 'D5']); har(M(m, 3), .9, ['A3', 'C4', 'E4'], ['C3', 'A3', 'E4'], ['A4', 'C5']); }
har(M(22), .9, ['A3', 'D4', 'F4'], ['D3', 'A3', 'F4']); har(M(22, 1), .9, ['A3', 'C4', 'E4'], ['C3', 'A3', 'E4']); har(M(22, 2), .9, ['A#3', 'D4', 'G3'], ['G2', 'A#3', 'D4']); har(M(22, 3), .9, ['G3', 'A#3', 'D4', 'E4'], ['E3', 'G3', 'D4']);
har(M(23), 3.7, ['A3', 'C#4', 'E4'], ['A2', 'E3', 'A3', 'C#4'], ['E4', 'A4', 'C#5']);
put('bowwheel', [[SWELL, 'C4', .24, 7.6], [SWELL, 'D4', .66, 7.6]]);                                                      // two notes a tone apart, and nothing else
har(M(26), 1.9, ['G#3', 'B3', 'D4'], ['F3', 'G#3', 'B3', 'D4'], ['G#4', 'B4']); har(M(26, 2), .9, ['G3', 'B3', 'D4'], ['G3', 'B3', 'D4'], ['G4', 'B4']); har(M(26, 3), .9, ['B3', 'D4', 'F4'], ['G#3', 'B3', 'D4'], ['F4', 'B4']);
har(M(27), 3.6, ['G3', 'C4', 'D#4'], ['C3', 'G3', 'C4'], ['D#4', 'G4', 'C5']);
har(M(28), 1.9, ['A3', 'C4', 'F#4'], ['D#3', 'F#3', 'A3', 'C4'], ['F#4', 'A4']); har(M(28, 2), .9, ['A3', 'C4', 'F4'], ['F3', 'A3', 'C4'], ['F4', 'A4']); har(M(28, 3), .9, ['A3', 'C4', 'D#4'], ['F#3', 'A3', 'C4'], ['D#4', 'A4']);
har(M(29), 3.6, ['A#3', 'C#4', 'F4'], ['A#2', 'F3', 'A#3'], ['C#4', 'F4', 'A#4']);
har(M(30), 1.9, ['G3', 'A#3', 'E4'], ['C#3', 'E3', 'G3', 'A#3'], ['E4', 'G4']); har(M(30, 2), .9, ['G3', 'A#3', 'D#4'], ['D#3', 'G3', 'A#3'], ['D#4', 'G4']); har(M(30, 3), .9, ['G3', 'A#3', 'C#4'], ['E3', 'G3', 'A#3'], ['C#4', 'G4']);
har(M(31), 3.6, ['G#3', 'B3', 'D#4'], ['G#2', 'D#3', 'G#3'], ['B3', 'D#4', 'G#4']);
har(M(32), 4.8, ['G#3', 'B3', 'E4'], ['E2', 'B2', 'G#3'], ['E4', 'G#4', 'B4', 'E5']); har(M(33, 1), 1.9, ['G#3', 'B3', 'E4'], ['E2', 'G#3'], ['G#4', 'B4', 'E5']); har(M(33, 3), .9, ['G#3', 'B3', 'E4'], ['E2', 'G#3'], ['G#4', 'B4', 'E5']);   // (white: no E3 here, everybody else has it)
har(M(34), 1.8, ['G#3', 'C4', 'D#4'], ['G#2', 'D#3', 'C4'], ['D#4', 'G#4']);
// the hammers: each quarter its own chord, bass in contrary motion
const WALK = { b: ['G2', ['D4', 'G4', 'B4']], c: ['D#2', ['D#4', 'G4', 'C5']], db: ['F2', ['F4', 'G#4', 'C#5']], c2: ['F#2', ['D#4', 'G#4', 'C5']] };
const walk = [[M(34, 2), 'db'], [M(34, 3), 'c2']]; for (let m = 35; m < 38; m++) ['b', 'c', 'db', 'c2'].forEach((k, i) => walk.push([M(m, i), k]));
const DOWN = [[M(38), 'G2', ['D4', 'G4', 'B4'], 1], [M(38, 1), 'A#1', ['D4', 'F4', 'A#4'], 1], [M(38, 2), 'C2', ['C4', 'D#4', 'G#4'], 1], [M(38, 3), 'D#2', ['A#3', 'D#4', 'G4'], 1],
              [STENT, 'F#2', ['A#3', 'C#4', 'F#4'], 1.25], [STENT + 1.25, 'A1', ['A3', 'C4', 'F4'], 1.25], [STENT + 2.5, 'C2', ['G3', 'C4', 'D#4'], 1.25], [STENT + 3.75, 'D2', ['F#3', 'C4', 'D4'], 1.25]];
const STEPS = [...walk.map(([b, k]) => [b, ...WALK[k], 1]), ...DOWN];
har(FLARE, 2.8, ['G3', 'B3', 'D4'], ['G2', 'D3', 'G3', 'B3'], ['D4', 'G4', 'B4', 'D5']);
// "Dies irae" over the pedal, then the same bars an octave down: [alto, tenor (against the lead)]
const TEN = [['F4', 2], ['D#4', 1], ['D4', 1], ['F4', 2], ['D#4', 2], ['D4', 2], ['C4', 1], ['B3', 1], ['D4', 2], ['C4', 2],
             ['C4', 2], ['A#3', 1], ['A3', 1], ['C4', 2], ['A#3', 2], ['A3', 2], ['G3', 1], ['F#4', 1], ['D4', 2], ['D4', 2]];
const ALT = [['B3', 4], ['B3', 2], ['C4', 2], ['G3', 4], ['B3', 2], ['C4', 2], ['F#4', 4], ['F#4', 2], ['G3', 2], ['D4', 4], ['F4', 2], ['F4', 2]];
put('bowwheel', pin(TEN, DIES, .85, .72, .92)); put('bowwheel', pin(ALT, DIES, .7, .6, .92));
put('bowwheel', pin(TEN, EBB, .42, .2, .92)); put('bowwheel', pin(ALT.slice(0, -2), EBB, .34, .18, .92));
for (const [at, v] of [[DIES, 1], [EBB, .32]]){
  for (const [m, d, org] of [[0, 7.7, ['G2', 'D3']], [2, 7.7, ['G2', 'D3']], [4, 7.7, ['D2', 'A2', 'D3']], [6, 3.7, ['D2', 'A2', 'D3']], [7, 3.6, ['G2', 'D3', 'F3']]]) put('organ', chord(at + 4 * m, v < 1 ? org.slice(0, 2) : org, .92 * v * (1 - .03 * m), d));
  // the choir: a chord that leans for six beats and gives way for two (his bars 47, 49, 51)
  for (const [b, d, ch] of [[0, 5.9, ['B4', 'D5']], [6, 1.8, ['C5', 'D#5']], [8, 5.9, ['G4', 'B4']], [14, 1.8, ['G4', 'C5']], [16, 5.9, ['F#4', 'C5']], [22, 1.8, ['G4', 'A#4']], [24, 3.7, ['D4', 'F#4']], [28, 1.9, ['F4', 'C5']], [30, 1.7, ['F4', 'B4']]])
    put('organ', chord(at + b, (v < 1 ? ch.map(n => up(n, -12)) : ch).map(n => n + '|choir'), .9 * v * (1 - .0075 * b), d)); }
// the embers: Verdi's own circle, G C F B flat, everybody whispering
har(EMBERS, 3.6, ['B3', 'F4', 'G#3'], ['G2', 'D3'], []); har(M(58), 3.6, ['C4', 'D#4', 'G3'], ['G2', 'D3'], []);
har(M(59), 1.9, ['B3', 'D4', 'F4'], ['G2', 'D3'], ['G4']); har(M(59, 2), .95, ['C4', 'D#4'], [], []); har(M(59, 3), .95, ['B3', 'D4'], [], []);
har(M(60), 1.9, ['A#3', 'F4'], ['C2', 'G2'], ['G4']); har(M(60, 2), 1.9, ['A#3', 'E4'], [], []);
har(M(61), 1.9, ['A3', 'D#4'], ['F2', 'C3'], ['F4']); har(M(61, 2), .95, ['A#3', 'C#4'], [], []); har(M(61, 3), .95, ['A3', 'C4'], [], []);
har(M(62), 1.9, ['G#3', 'D#4'], ['A#2', 'F3'], ['F4']); har(M(62, 2), 1.9, ['G#3', 'D4'], [], []);
// how loud the harmony is, by section
const loud = b => b < WAIL1 ? .72 : b < HAM2 ? .7 : b < WAIL2 ? .88 : b < SOLVET ? .9 : b < SWELL ? .72 + .2 * (b - SOLVET) / 16 : b < BREAK ? .4 : b < FLASH ? .82 + .1 * (b - BREAK) / 24 : b < EMBERS ? .95 : .24;
for (const [at, d, bow, org, ch] of H){ const v = loud(at);
  put('bowwheel', chord(at, bow, v, d)); put('organ', chord(at, org, v, d)); put('organ', chord(at, ch.map(n => n + '|choir'), v * .95, d)); }
for (const e of P.organ) if ((['D#3', 'E3', 'F3', 'F#3'].includes(e[1]) && (e[0] >= IRAE1 && e[0] < WAIL1 || e[0] >= IRAE2 && e[0] < WAIL2)) || (e[1] === 'D#3' && e[0] >= M(28) && e[0] < M(29))) e[2] = v2(e[2] * .64);   // (the third octave belongs to the basses: the tune's step is over it)

// ---- THE FOUR BLOWS -----------------------------------------------------------------------------------
const D = {};
const hit = (l, b, v, ...c) => (D[l] ||= []).push([r4(b), v2(v), ...c]);
for (const [at, v] of [[HAM1, .95], [HAM2, 1]]) for (let i = 0; i < 4; i++){ const b = at + 2 * i;
  const big = at === HAM2, low = big ? .6 : 1;                                                       // (the second time the chords are short and lean below: the depth belongs to the drum)
  put('riff', chord(b, ['G2', 'D3', 'G3', 'A#3'], v, big ? .5 : .85)); put('horns', chord(b, ['G3', 'A#3', 'D4', 'G4'], v, .7));
  put('organ', chord(b, ['G2', 'D3', 'A#3', 'D4', 'G4', 'D5'], v, big ? .5 : .7)); put('dulcimer', chord(b, ['G2', 'D3', 'A#3', 'D4', 'G4', 'D5', 'G5'], v, .9));
  put('bowwheel', chord(b, ['A#3', 'D4'], v, .8)); put('bass', [[b, 'G2', v * low, big ? .5 : 1]]); put('pogo', [[b, 'G1', v * low, big ? .45 : .9]]);
  put('chimes', [[b, i % 2 ? 'D4' : 'G4', v2(v * .9), 2]]); put('marimba', chord(b, ['A#3', 'D4', 'G4', 'D5'], v, .3)); put('staircase', chord(b, ['D6', 'G6'], v * .85, .5));
  hit('kick', b, v * (big ? .55 : 1)); hit('snare', b, v * .9); hit('crash', b, v, .9); hit('floorHigh', b, v * (big ? .6 : 1));
  if (big){ hit('kick', b + 1, 1); hit('floorHigh', b + 1, 1); put('pogo', [[b + 1, 'G1', 1, .7]]); put('bass', [[b + 1, 'G2', 1, .9]]); }   // the great drum, on the wrong beat
}

// ---- UP THE STAIR (m 2–3, 12–13): the violins rain down while the voices climb ------------------------------
const RAIN = ['G6', 'F6', 'D#6', 'D6', 'C6', 'A#5', 'A5', 'G5'];
const LOWLINE = [['G2', .5], ['G2', .5], ['A#2', .5], ['D3', .5], ['D#3', .5], ['G2', .5], ['A#2', .5], ['D#3', .5], ['E3', .5], ['G2', .5], ['A#2', .5], ['E3', .5], ['F3', .5], ['G2', .5], ['F#3', .5], ['G2', .5]];
/** a figure for every machine that has the notes: the marimba plays it, the grand and the staircase join where they can */
const GRAND = new Set(['G2', 'D3', 'G3', 'A#3', 'D4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5', 'A5', 'B5', 'C6', 'D6', 'E6', 'F#6', 'G6']);
const STAIRS = new Set(['G6', 'F6', 'E6', 'D#6', 'D6', 'C#6', 'C6', 'A#5', 'A5', 'G5', 'F#5', 'F5', 'D#5', 'D5']);
const run = (ev, { mar = 1, gr = .85, st = 1, drop = 0, every = 1, last = 99 } = {}) => { for (const [i, [b, n, v]] of ev.entries()){
  if (mar && i % every === 0 && i < last) put('marimba', [[r4(b), up(n, drop), v2(v * mar), .2]]);
  if (gr && GRAND.has(n)) put('dulcimer', [[r4(b), n, v2(v * gr), .5]]);
  if (st && STAIRS.has(n)) put('staircase', [[r4(b), n, v2(v * st), .3]]); } };
const seq = (at, step, notes, v0, v1 = v0) => notes.map((n, i) => [at + i * step, n, v0 + (v1 - v0) * i / notes.length]);
for (const [at, v] of [[IRAE1, .72], [IRAE2, .88]]){
  for (const o of [0, 2]) run(seq(at + o, .25, RAIN.slice(0, 7), v), { mar: .9, every: 2 });                            // (in a hurry the marimba takes every other note)
  run(seq(at + 4, .25, ['G6', 'E6', 'C#6', 'A#5', 'G5'], v), { mar: .9 });
  run([[at + 5.6667, 'G5', v * .8], [at + 5.8333, 'G#5', v * .85], [at + 6, 'A5', v], [at + 6.5, 'A5', v * .8], [at + 6.6667, 'B5', v * .85], [at + 6.8333, 'C#6', v * .9], [at + 7, 'D6', v],
       [at + 7.5, 'D6', v * .85], [at + 7.6667, 'E6', v * .9], [at + 7.8333, 'F#6', v * .95]], { mar: 0 });
  put('marimba', [[at + 5.8333, 'G#5', v2(v * .85), .2], [at + 6, 'A5', v, .2], [at + 6.6667, 'B5', v2(v * .85), .2], [at + 7, 'D6', v, .2], [at + 7.8333, 'F#6', v2(v * .95), .2]]);
  put('pogo', pin(LOWLINE, at, v, v * 1.1, .8)); put('riff', pin(LOWLINE, at, v * .95, v * 1.1, .5));                 // Verdi's bass line is already a riff
  put('theremin', pin([['D#5', 1.95], ['E5', 1.95], ['F5', 1.05], ['F#5', 1]], at + 1.95, at === IRAE1 ? .8 : .95, at === IRAE1 ? .86 : 1, 1)); put('dulcimer', [[at + 4, 'E5', 1, .95], [at + 5, 'E5', 1, .95], [at + 7, 'F#5', 1, .9]]); put('organ', [[at + 2, 'D#5|choir', 1, 1.9], [at + 4, 'E5|choir', 1, 1.9]]);   // the stair itself, up where the rain is
  put('bass', [[at, 'G2', v, 1.5], [at + 2, 'D#2', v, 1.5], [at + 4, 'E2', v, 1.5], [at + 6, 'F2', v, 1], [at + 7, 'F#2', v, 1]]);
  for (const [b, ns, d] of [[2, ['G3', 'D#4'], 1.7], [3.75, ['G3', 'D#4'], .25], [4, ['G3', 'E4'], 1.7], [5.75, ['G3', 'E4'], .25], [6, ['C#4', 'F4'], .9], [7, ['D4', 'F#4'], .9]]) ns.forEach((n, i) => put('horns', [[at + b, n, v2(v * (d < 1 && b % 1 ? .8 : 1) * (i ? 1.12 : .88)), d]]));
  for (let i = 0; i < 4; i++) hit('kick', at + 2 * i, v); hit('snare', at + 2, v * .8); hit('snare', at + 4, v * .8); hit('snare', at + 6, v * .85); hit('snare', at + 7, v * .95);
  for (let i = 0; i < 16; i++) hit('floorHigh', at + i * .5, v * (.34 + .02 * i));
  if (at === IRAE2) for (let i = 0; i < 4; i++) hit('china', at + 2 * i, .7, .8);
}

// ---- THE WAIL (m 4–7, 14–17) ------------------------------------------------------------------------------
for (const [at, v, two] of [[WAIL1, .85, false], [WAIL2, 1, true]]){
  put('theremin', pin([...WAIL.slice(0, -1), ['D5', 1.05]], at, v * .95, v * .8, 1));                              // (its last D is tied over into the fall)
  for (let i = 0; i < 62; i++) put('marimba', [[at + i * .25, i % 2 ? 'F#4' : 'G4', v2(v * (i % 4 ? .5 : .72) * (1 - .15 * i / 64)), .2]]);          // Verdi's tremolo: G and F# rubbing for four bars
  put('horns', [[at, 'G3', v, 5.5], [at, 'G4', v, 5.5], [at + 8, 'G3', v2(v * .9), 5.5], [at + 8, 'G4', v2(v * .85), 5.5]]);
  put('bowwheel', pin(tr(WAIL.slice(1, 7), -12), at + 2, v * .85, v * .8, .9));                                   // the fall again, an octave under
  for (let m = 0; m < 4; m++){ const b = at + 4 * m, w = v * (1 - .05 * m);
    put('chimes', [[b, m % 2 ? 'D4' : 'G4', v2(w * .8), 4]]); put('bass', two ? [[b + 1, 'G2', w, .9], [b + 3, 'G2', w, .9]] : [[b, 'G2', w, 2], [b + 2, 'G2', v2(w * .8), 1.6]]);
    put('riff', chord(b, ['G2', 'D3', 'G3'], w, two ? .45 : 3.4));
    if (two){ for (const o of [.5, 1.5, 2, 2.5, 3.5]) put('riff', [[b + o, 'G2', v2(w * .72), .25]]); for (const o of [1, 3]) put('riff', chord(b + o, ['G2', 'D3'], w * .95, .45)); }
    for (let i = 0; i < 8; i++) put('pogo', [[b + i * .5, 'G1', v2(w * (two ? (i % 4 === 2 ? 1 : .42) : i % 2 ? .62 : .85)), two && i % 4 === 2 ? .48 : .36]]);
    // the contrattempo: orchestra on one and three, the great drum on two and four. Only the second time: the first wail is still square
    for (const o of [0, 2]){ hit('snare', b + o, w * (two ? .8 : .5)); hit(two ? 'china' : 'crash', b + o, w * (o ? .5 : .8), 1.5); }
    if (two) for (const o of [1, 3]){ hit('kick', b + o, 1); hit('floorHigh', b + o, w); } else for (const o of [0, 2]) hit('kick', b + o, w * (o ? .7 : .9));
    for (let i = 0; i < 8; i++) if (!two || i % 4 !== 2) hit('tomLow', b + i * .5, w * (i % 2 ? .3 : .42)); }
}

// ---- THE FALL (m 8–9, 18–19): one voice for the whole machine, five octaves of stairs ------------------------
const FALL = ['G6', 'F6', 'D#6', 'D6', 'C#6', 'D6', 'C6', 'A#5', 'A5', 'A#5', 'A5', 'G5', 'F#5', 'G5', 'F5', 'D#5',
              'D5', 'D#5', 'D5', 'C5', 'A#4', 'C5', 'A#4', 'A4', 'G4', 'F4', 'D#4', 'D4', 'C4', 'A#3', 'A3', 'G3'];
for (const [at, v] of [[FALL1, .82], [FALL2, .95]]){
  run(seq(at, .25, FALL.slice(0, 18), v, v * .95), { mar: .95, every: 2 }); run(seq(at + 4.5, .25, FALL.slice(18, -1), v * .95, v * .92), { mar: .95 });
  put('pogo', pin(['D3', 'D#3', 'D3', 'C3', 'A#2', 'C3', 'A#2', 'A2', 'G2', 'F2', 'D#2', 'D2', 'C2', 'A#1', 'A1', 'G1'].map(n => [n, .25]), at + 4, v * .8, v, .8));   // …and the basses take it down to the floor
  put('riff', pin(['D3', 'D#3', 'D3', 'C3', 'A#2', 'C3', 'A#2', 'A2', 'G2'].map(n => [n, .25]), at + 4, v * .55, v * .75, .9));
  put('bass', [[at, 'G2', v, 1]]); put('horns', chord(at, ['G3', 'G4'], v, .4)); hit('kick', at, v); hit('crash', at, v * .9, .8); hit('snare', at, v * .8);
}
['tomHigh', 'tomHigh', 'tomHiMid', 'tomHiMid', 'tomMid', 'tomMid', 'tomLow', 'floorHigh'].forEach((l, i) => { hit(l, FALL1 + 6 + i * .25, .5 + .05 * i); hit(l, FALL2 + 6 + i * .25, .5 + .04 * i); });

// ---- SOLVET SAECLUM (m 20–23): D minor, brass and arpeggios -----------------------------------------------
for (const [m, v] of [[20, .78], [21, .84]]){
  run([[M(m, .5), 'D4', v * .8], [M(m, .75), 'F4', v * .8], ...seq(M(m, 1), .25, ['A4', 'D5', 'F5', 'A5'], v * .85, v), [M(m, 2), 'D6', v]], { st: 0, every: 2 });
  put('horns', [...chord(M(m), ['D4', 'F4'], v, .8), ...chord(M(m, 1), ['D4', 'F4'], v * 1.05, 1.8), ...chord(M(m, 3), ['C4', 'E4'], v, .9)]);
  put('riff', [...chord(M(m), ['D3', 'D4'], v, .8), ...chord(M(m, 1), ['D3', 'D4'], v * 1.05, 1.8), ...chord(M(m, 3), ['A2', 'E3'], v, .9)]);
  put('pogo', [[M(m), 'D2', v, .9], [M(m, 1), 'D2', v, 1.8], [M(m, 3), 'C2', v, .9]]); put('bass', [[M(m), 'D2', v, 1], [M(m, 3), 'C2', v, 1]]);
  hit('kick', M(m), v); hit('snare', M(m, 1), v); hit('kick', M(m, 1), v); hit('kick', M(m, 3), v * .9); hit('snare', M(m, 3), v * .8); hit('crash', M(m, 1), v * .75); hit('floorHigh', M(m, 2), v * .5); hit('floorHigh', M(m, 2.5), v * .55);
}
[['D3', 'D4'], ['A2', 'E3'], ['G2', 'D3'], ['E2', 'A#2', 'E3']].forEach((c, i) => { put('riff', chord(M(22, i), c, .86, .85)); hit('kick', M(22, i), .86); hit('snare', M(22, i), .62 + .06 * i); hit('floorHigh', M(22, i), .8); });
put('horns', [...chord(M(22), ['D4', 'F4'], .84, .85), ...chord(M(22, 1), ['C4', 'E4'], .84, .85), ...chord(M(22, 2), ['A#3', 'D4'], .84, .85), ...chord(M(22, 3), ['A#3', 'D4', 'E4'], .88, .85), ...chord(M(23), ['C#4', 'E4'], .9, 3.4)]);
put('pogo', [[M(22), 'D2', .86, .9], [M(22, 1), 'C2', .86, .9], [M(22, 2), 'G1', .86, .9], [M(22, 3), 'E2', .86, .9], ...[0, .5, 1, 1.5, 2, 2.5, 3].map(o => [M(23, o), 'A1', v2(.7 + .06 * o), .4])]);
put('bass', [[M(22), 'D2', .86, 1], [M(22, 2), 'G2', .86, 1], [M(22, 3), 'E2', .86, 1]]); put('riff', chord(M(23), ['A2', 'E3', 'C#4'], .92, 3.2)); put('chimes', [[M(20), 'D4', .7, 4], [M(22), 'D4', .7, 3]]);
run([['A4', .5], ['B4', .6667], ['C#5', .8333], ['E5', 1], ['E5', 1.5], ['F#5', 1.6667], ['G#5', 1.8333], ['A5', 2], ['A5', 2.5], ['B5', 2.6667], ['C#6', 2.8333], ['E6', 3]].map(([n, o]) => [M(23, o), n, .74 + .07 * o]), { every: 2 });
hit('kick', M(23), .9); hit('crash', M(23), .8); for (let i = 0; i < 12; i++) hit('snare', M(23) + .25 * i, .16 + .05 * i); hit('kick', M(23, 3), .95); hit('snare', M(23, 3), .95); hit('china', M(23, 3), .8, .7);

// ---- THE SWELL (m 24–25): the floor drops out: basses, bow wheel, a drum far down ------------------------------
put('horns', [[SWELL, 'C4', .2, 3.8], [SWELL, 'D4', .6, 3.8], [SWELL + 4, 'C4', .4, 3.6], [SWELL + 4, 'F4', .74, 1.9], [SWELL + 6, 'D#4', .78, .95], [SWELL + 7, 'D4', .8, .95]]); put('bass', [[SWELL, 'C2', .5, 3]]);   // (the tenors' note, held)
for (let i = 0; i < 32; i++) hit('floorHigh', SWELL + .25 * i, (.10 + .5 * (i / 32) ** 1.7) * (i % 4 ? .8 : 1));
for (const o of [1, 3, 5, 7]) hit('kick', SWELL + o, .34 + .05 * o); put('pogo', pin([['C2', 2], ['A#1', 1], ['A1', 1], ['G#1', 2], ['G1', 1], ['F#1', 1]], SWELL, .42, .66, .95)); put('chimes', [[SWELL, 'D4', .4, 6]]);

// ---- THE BREAK (m 26–33): blow and answer, then a chromatic flight; a tone lower each time -------------------------
const LINKS = [ // [bar, bass quarters, off-beat chords, the arrival's power chord, flight from, falling accents]
  [26, ['F2', 'F2', 'G2', 'G#2'], [['F3', 'B3', 'G#4'], ['F3', 'B3', 'G#4'], ['G3', 'B3', 'G4'], ['G#3', 'B3', 'F4']], ['C3', 'G3', 'C4'], 'B4', 'C2', ['D#4', 'G3', 'C4', 'D#3', 'G3', 'C3'], ['D#4', 'G4', 'C4', 'G3']],
  [28, ['D#2', 'D#2', 'F2', 'F#2'], [['D#3', 'A3', 'F#4'], ['D#3', 'A3', 'F#4'], ['F3', 'A3', 'F4'], ['F#3', 'A3', 'D#4']], ['A#2', 'F3', 'A#3'], 'A4', 'A#1', ['C#4', 'F3', 'A#3', 'C#3', 'F3', 'A#2'], ['C#4', 'F4', 'A#3']],
  [30, ['C#2', 'C#2', 'D#2', 'E2'], [['C#3', 'G3', 'E4'], ['C#3', 'G3', 'E4'], ['D#3', 'G3', 'D#4'], ['E3', 'G3', 'C#4']], ['G#2', 'D#3', 'G#3'], 'G4', 'G#1', ['B3', 'D#3', 'G#3', 'B2', 'D#3', 'G#2'], ['B3', 'D#4', 'G#3']],
];
LINKS.forEach(([m, lows, offs, pow, from, root, cascade, hc], k) => { const v = .86 + .05 * k;
  lows.forEach((n, i) => { put('pogo', [[M(m, i), n, v, .45]]); hit('kick', M(m, i), v); hit('floorHigh', M(m, i), v * .7);
    put('riff', chord(M(m, i + .5), offs[i], v * .95, .45)); hit('snare', M(m, i + .5), v * .82); put('horns', chord(M(m, i + .5), offs[i].slice(1).map(n => n === 'G#4' ? 'G#3' : n).filter(n => n !== 'A3'), v * .9, .4)); });
  hit('china', M(m), v * .8, .9);
  const arr = m + 1; put('riff', chord(M(arr), pow, v, 3)); put('pogo', [[M(arr), root, v, .9]]); hit('kick', M(arr), v); hit('crash', M(arr), v * .9); hit('snare', M(arr), v * .8);
  put('horns', chord(M(arr), hc, v, 2.4)); put('bass', [[M(m), k ? (k === 1 ? 'D#2' : 'E2') : 'F2', v, 1], ...(k ? [] : [[M(arr), 'C2', v, 1]])]);
  if (k === 0) put('chimes', [[M(arr), 'C5', .7, 4]]);
  cascade.forEach((n, i) => { put('pogo', [[M(arr, 1 + i * .5), num(n) > 55 ? up(n, -12) : n, v2(v * (i % 2 ? .75 : .95)), .4]]); hit(['tomHigh', 'tomHiMid', 'tomMid', 'tomLow', 'floorHigh', 'floorHigh'][i], M(arr, 1 + i * .5), v * (i % 2 ? .65 : .88)); });
  run(Array.from({ length: 14 }, (_, i) => [M(arr, .5 + i * .25), up(from, i), v * (.62 + .025 * i)]), { mar: 1.05, gr: .8, st: .9, every: 2, last: 13 });   // (the marimba takes every other step: a carriage has a top speed)
});
const beatOf = i => sum(lead.slice(0, i)), L0 = lead.findIndex((_, i) => beatOf(i) > BREAK - .01), L1 = lead.findIndex((_, i) => beatOf(i) > HAMMERS - .01);
put('chimes', [FLASH, M(33, 1)].flatMap(b => [[b, 'E4', .9, 3], [b, 'B4', .82, 3]])); put('staircase', [0, 1, 2, 3, 4, 5, 7].map(o => [FLASH + o, 'E6', .9, .5]));
put('theremin', [...pin([[null, 1], ['F5', 2], ['E5', 1], [null, 1], ['F5', 2], ['E5', 1], ['F5', 1], ['E5', 1], ['D5', 1], ['E5', 1], ['E5', 3], ['A5', 1]], SOLVET, .82, .95, 1),      // the sopranos, where they sing alone over it all
  ...pin(lead.slice(L0, L1), BREAK, .84, .95, 1)]);
put('dulcimer', [[FLASH, 'E5', .95, .5], [M(33, 1), 'E5', .95, 1.8], [M(33, 3), 'E5', .95, .9], [M(28), 'F#5', .95, .9], [M(28, 1), 'F#5', .95, .9]]); run(seq(FLASH + 1, .5, ['G#4', 'B4', 'E5', 'G#5', 'B5', 'E6', 'G#6'], .87, 1)); put('marimba', [[FLASH, 'E5', .85, .2]]);
put('riff', [...[0, .5, 1, 1.5, 2, 2.5, 3, 3.5].flatMap(o => chord(FLASH + o, ['E2', 'B2', 'E3', 'G#3'], o ? .8 + .05 * o : 1, .42)), ...chord(M(33), ['E2', 'B2', 'E3'], .95, .8), ...chord(M(33, 1), ['E2', 'B2', 'E3', 'G#3'], 1, 1.8), ...chord(M(33, 3), ['E2', 'B2', 'E3', 'G#3'], 1, .9)]);
put('horns', [...chord(FLASH, ['B3', 'E4'], .92, 3.4), ...chord(M(33, 1), ['G#3', 'B3', 'E4'], .98, 1.8), ...chord(M(33, 3), ['G#3', 'B3', 'E4'], .98, .9)]);
for (let i = 0; i < 9; i++) put('pogo', [[FLASH + i * .5, 'E1', v2(.7 + .03 * i), .4]]); put('pogo', [[M(33, 1), 'E1', 1, 1.6], [M(33, 3), 'E1', 1, .9]]); put('bass', [[FLASH, 'E2', .95, 2], [M(33, 1), 'E2', 1, 1.6], [M(33, 3), 'E2', .95, 1]]);
for (let i = 0; i < 9; i++) hit('snare', FLASH + .5 * i, .3 + .06 * i); hit('kick', FLASH, .95); hit('crash', FLASH, .9); for (const o of [0, 1, 3]){ hit('kick', M(33, o), .96); hit('floorHigh', M(33, o), .9); } hit('crash', M(33, 1), 1, 3); hit('china', M(33, 3), .9, .8); hit('snare', M(33, 1), .9); hit('snare', M(33, 3), .9);

// ---- THE HAMMERS WALK (m 34–39): every quarter a blow --------------------------------------------------------------
put('riff', chord(HAMMERS, ['G#2', 'D#3', 'G#3'], .95, 1.6)); put('horns', chord(HAMMERS, ['G#3', 'C4', 'D#4'], .95, 1.4)); put('pogo', [[HAMMERS, 'G#1', .95, 1.6]]); hit('kick', HAMMERS, .95); hit('crash', HAMMERS, .9, 1.4); hit('snare', HAMMERS, .85);
for (const [o, v] of [[.5, .5], [.75, .55], [1, .65], [1.5, .7]]) hit('snare', HAMMERS + o, v);
// (blows with air between them: half a beat of sound, half of ring; one more machine a bar; and in the stentato each is let ring)
STEPS.forEach(([b, lo, tri, d], i) => { const v = v2(.68 + .32 * Math.min(1, i / 18)), g = b < STENT ? .36 : 1.2, low = up(lo, num(lo) < 40 ? 12 : 0), fifth = up(low, 7);
  const POW = { 'D#2': ['D#3', 'G3', 'C4'], 'F2': ['F2', 'C#3', 'F3'], 'F#2': ['F#2', 'C3', 'F#3'], 'A#1': ['A#2', 'F3', 'A#3'], 'C2': b >= STENT ? ['C3', 'G3', 'C4'] : ['C3', 'G#3', 'C4'], 'A1': ['A2', 'F3', 'A3'], 'D2': ['D3', 'F#3', 'C4'], 'G2': ['G2', 'D3', 'G3'] };
  if (lo === 'F#2' && b === STENT) POW['F#2'] = ['F#2', 'C#3', 'F#3']; if (lo === 'D#2' && b >= M(38)) POW['D#2'] = ['D#3', 'A#3', 'D#4'];
  put('riff', chord(b, (POW[lo] || [low, fifth]).slice(0, i < 8 ? 2 : 3), v, g));                                       // it starts with a guitar, horns and a drum; the snare from the 6th blow, the china and the organ for the last six
  put('horns', chord(b, tri.map(n => num(n) > 67 ? up(n, -12) : n).filter(n => n !== 'A3' && n !== 'F#3'), v, g));
  if (i >= 16) put('organ', chord(b, [up(lo, num(lo) < 36 ? 12 : 0), ...tri], v * .95, g)); if (i >= 10) put('bowwheel', chord(b, tri.map(n => num(n) > 66 ? up(n, -12) : num(n) < 55 ? up(n, 12) : n), v, g));
  put('pogo', [[b, up(lo, num(lo) > 40 ? -12 : 0), v, g]]); if (['G2', 'D#2', 'F2', 'F#2', 'C2', 'D2'].includes(lo)) put('bass', [[b, lo, v, g]]);
  if (i >= 10) put('marimba', chord(b, b < STENT ? [tri[0], tri[2], up(tri[2], 12)] : [tri[2], up(tri[2], 12)], v * .9, .3)); if (GRAND.has(tri[2]) || tri[2] === 'C#5') put('dulcimer', [[b, tri[2], v2(v * 1.1), g]]); if (i % 4 === 2 && b < STENT) put('chimes', [[b, 'G4', v2(.8 + .01 * i), 3]]);
  hit('kick', b, v); hit('floorHigh', b, v * (b < STENT ? .55 : 1)); if (i >= 6) hit('snare', b, v * (i % 2 ? .6 : .8)); if (i >= 16) hit('china', b, v * .85, g); });
// B C D flat C: the summit of the march, sung over it, and then down
put('theremin', pin([['C#5', 1], ['C5', 1], ...[0, 1, 2].flatMap(() => [['B4', 1], ['C5', 1], ['C#5', 1], ['C5', 1]]), ['B4', 1], ['A#4', 1], ['G#4', 1], ['G4', 1], ['F#4', 1.25], ['F4', 1.25], ['D#4', 1.25], ['D4', 1.2]], M(34, 2), .78, 1, 1));
// G major for one bar: the crucible tips
run(['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F#5', 'G5', 'A5', 'B5', 'C6', 'D6', 'E6', 'F#6'].map((n, i) => [FLARE + .1875 * (i + 1), n, .66 + .024 * i]), { mar: .95, gr: 1, last: 12 }); put('dulcimer', [[FLARE + 2.8125, 'G6', 1, .5]]);
put('riff', chord(FLARE, ['G2', 'D3', 'G3', 'B3'], 1, 2.7)); put('horns', chord(FLARE, ['G3', 'B3', 'D4', 'G4'], 1, 1.4)); put('pogo', [[FLARE, 'G1', 1, 1.5]]); put('bass', [[FLARE, 'G2', 1, 2]]); put('chimes', [[FLARE, 'B4', .9, 3], [FLARE, 'G4', .9, 3]]);
hit('kick', FLARE, 1); hit('crash', FLARE, 1); hit('snare', FLARE, .95); for (let i = 0; i < 10; i++) hit('snare', FLARE + .5 + .25 * i, .2 + .06 * i);

// ---- DIES IRAE OVER THE PEDAL (m 41–48), and its ghost (m 49–56) -------------------------------------------------
// the violins' broken octaves: [high, low] for each beat, then the little chromatic ladder into the next phrase
const SAW = [[0, 2, 'G#5', 'G#4'], [2, 1, 'G5', 'G4'], [3, 1, 'F5', 'F4'], [4, 2, 'G#5', 'G#4'], [8, 2, 'F5', 'G4'], [10, 1, 'D#5', 'G4'], [11, 1, 'D5', 'G4'], [12, 2, 'F5', 'G4'],
             [16, 2, 'D#5', 'F#4'], [18, 1, 'D5', 'F#4'], [19, 1, 'C5', 'C4'], [20, 2, 'D#5', 'D#4'], [24, 2, 'C5', 'D4'], [26, 1, 'A#4', 'D4'], [27, 1, 'A4', 'D4'], [28, 2, 'C5', 'D4']];
const LADDER = [[6, 'G5', ['A#4', 'C5', 'C#5', 'D5', 'D#5', 'E5']], [14, 'D#5', ['G4', 'A4', 'A#4', 'C5', 'C#5', 'D5']], [22, 'D5', ['F4', 'G4', 'G#4', 'A4', 'A#4', 'B4']], [30, 'B4', ['D4', 'D#4', 'E4', 'F4', 'F#4', 'G4']]];
for (const [at, v, s] of [[DIES, .82, 12], [EBB, .32, 0]]) { const w = b => v * (1 - (s ? .16 : .35) * b / 32);
  for (const [b, d, hi, lo] of SAW) for (let i = 0; i < d * 4; i++) put('marimba', [[at + b + i * .25, up(i % 2 ? lo : hi, s), v2(w(b) * (i % 2 ? .62 : .85)), .2]]);
  for (const [b, , l] of LADDER){ l.forEach((n, i) => { const e = [at + b + .5 + .25 * i, up(n, s), v2(w(b) * (.7 + .05 * i))]; if (i > 1 && s && i % 2 && !(b === 30 && i > 3)) put('marimba', [[...e, .2]]); if (s && b === 14 && STAIRS.has(e[1])) put('staircase', [[...e, .3]]); if (s && GRAND.has(e[1])) put('dulcimer', [[...e, .4]]); }); }
}
put('theremin', pin(DIESTUNE, DIES, .95, .75, 1));
put('horns', pin(TEN.map(([n, d]) => [n === 'A3' ? null : n, d]), DIES, .92, .74, .92)); for (const [b, n] of [[7, 'G4'], [15, 'G4'], [23, 'D4']]) put('horns', [[DIES + b - .12, up(n, -1), .7, .1], [DIES + b, n, .95, .9]]);   // (his grace note and accent)
for (let m = 0; m < 8; m++){ const b = DIES + 4 * m, w = 1 - .035 * m, lo = m < 4 || m === 7 ? 'G' : 'D', R = lo === 'G' ? 'G2' : 'D3', c = lo === 'G' ? ['G2', 'D3', 'G3'] : ['D3', 'A3', 'D4'];
  put('riff', chord(b, m < 4 ? c.slice(0, 2) : c, w, 1.8)); put('riff', chord(b + 2, c.slice(0, 2), w * .9, .9)); for (const o of [2.5, 3, 3.5]) if (m < 6) put('riff', [[b + o, R, v2(w * .68), .25]]);
  for (let i = 0; i < 8; i++) put('pogo', [[b + i * .5, lo === 'G' ? 'G1' : 'D2', v2(w * (i % 4 === 2 ? 1 : .42)), i % 4 === 2 ? .48 : .36]]); put('bass', [[b + 1, lo + '2', w, .9], [b + 3, lo + '2', w, .9]]);
  if (m % 2 === 0) put('chimes', [[b, lo + '4', v2(w * .85), 4]]);
  for (const o of [0, 2]){ hit('snare', b + o, w * .82); hit(m % 2 || o ? 'china' : 'crash', b + o, w * (o ? .5 : .85), 1.7); } for (const o of [1, 3]){ hit('kick', b + o, v2(.5 + .5 * w)); hit('floorHigh', b + o, w); }
  for (const o of [.5, 1.5, 2.5, 3.5]) hit('tomLow', b + o, w * .4); }
for (let m = 0; m < 8; m++){ const b = EBB + 4 * m, w = .42 - .03 * m, lo = m < 4 || m === 7 ? 'G' : 'D';                       // the drum goes on alone, further and further off
  for (const o of [1, 3]) hit('kick', b + o, .33 - .0055 * (b + o - EBB)); put('bass', [[b, lo + '2', v2(w), 3]]); if (m < 6) put('pogo', [[b + 1, lo === 'G' ? 'G1' : 'D2', v2(w * .8), .8], [b + 3, lo === 'G' ? 'G1' : 'D2', v2(w * .7), .8]]); }
// the sopranos' murmur over it: "Di-es i-rae" on one note
for (const [m, n, v] of [[50, 'G4', .34], [52, 'G4', .3], [54, 'D4', .28], [56, 'D4', .24]]){ const o = M(m, 2), k = m === 52 ? 'F#4' : n;
  put('horns', [[o, n, v, 1.3], [o + 1.5, n, v2(v * .8), .45], [o + 2, k, v2(v * .9), 1.8], [o + 4, k, v2(v * .75), .9]]); put('theremin', [[o, n, v2(v * .9), 1.5], [o + 1.5, n, v2(v * .7), .5], [o + 2, k, v2(v * .85), 2], [o + 4, k, v2(v * .7), 1]]); }

// ---- THE EMBERS (m 57–62): Verdi's circle G C F B flat, and the drum ------------------------------------------------
put('theremin', pin([['G4', 3], ['G4', 1], ['G4', 2], ['G4', 1.8]], M(59), .26, .2, 1)); put('theremin', pin([['F4', 3], ['F4', 1], ['F4', 2], ['F4', 1.8]], M(61), .24, .18, 1));
const crawl = (at, hi, lo, d, v) => { for (let i = 0; i < d * 4; i++) put('marimba', [[at + i * .25, i % 2 ? lo : hi, v2(v * (i % 2 ? .7 : 1)), .2]]); };
crawl(M(57), 'G#3', 'B3', 2, .24); crawl(M(57, 2), 'G3', 'B3', 1, .23); crawl(M(57, 3), 'F3', 'B3', 1, .22); crawl(M(58), 'G#3', 'B3', 2, .22); put('pogo', pin(['G2', 'A2', 'A#2', 'B2', 'C3', 'C#3'].map(n => [n, .25]), M(58, 2.5), .18, .24, .8));
crawl(M(59), 'F4', 'G3', 2, .24); crawl(M(59, 2), 'D#4', 'G3', 1, .22); crawl(M(59, 3), 'D4', 'G3', 1, .21); crawl(M(60), 'F4', 'G3', 2, .22); 
crawl(M(61), 'D#4', 'F3', 2, .21); crawl(M(61, 2), 'C#4', 'F3', 1, .2); crawl(M(61, 3), 'C4', 'F3', 1, .19); crawl(M(62), 'D#4', 'F3', 2, .18); put('pogo', pin(['D2', 'D#2', 'F2', 'G2', 'G#2', 'A#2'].map(n => [n, .25]), M(62, 2.5), .18, .14, .8));
[[57, 'G2', .26], [58, 'G2', .22], [59, 'G2', .26], [60, 'C2', .28], [61, 'F2', .28]].forEach(([m, n, v]) => put('bass', [[M(m), n, v, 3.5]]));
for (let m = 57; m < 63; m++){ hit('kick', M(m, 1), .19); hit('kick', M(m, 3), .14); }

// ---- QUANTUS TREMOR and THE MARBLE'S TUNE (m 63–68) ------------------------------------------------------------------
for (let m = 63; m < 67; m++){ const w = 1 - .12 * (m - 63);                                                              // B flat, B flat: a pulse, and the bass going down in the gaps
  if (m < 65) for (const o of [0, 2]) put('dulcimer', [[M(m, o), 'A#3', v2(.26 * w), .5]]); for (const o of [1, 3]) hit('kick', M(m, o), (o === 1 ? .2 : .15) * w); hit('floorHigh', M(m), .1 * w); }
put('pogo', [[M(63), 'G#1', .2, .3], [M(63, 2), 'F#1', .19, .3], [M(63, 3), 'F1', .18, .3], [M(64), 'G#1', .18, .3], [M(64, 2), 'F#1', .16, .3]]);
for (const m of [63, 64]) for (const o of [1, 3]) put('marimba', [[M(m, o) - .12, 'A4', .16, .1], [M(m, o), 'A#4', m === 63 ? .27 : .23, .3]]);   // his high B flat with its grace note, off the beat: the great drum's idea, shrunk to a heartbeat
// 5 1' 7 5 | 6 3 in B flat minor: i, VI. The one bell in the album that is not a warning
put('chimes', [[TUNE, 'F4', .85, 1.5], [TUNE + 1.5, 'A#4', .75, .5], [TUNE + 2, 'A4', .85, 1], [TUNE + 3, 'F4', .75, 1], [TUNE + 4, 'F#4', .9, 3], [TUNE + 7, 'C#4', .75, 1]]);
put('theremin', pin([['F4', 1.5], ['A#4', .5], ['A4', 1], ['F4', 1], ['F#4', 3], ['C#4', 1]], TUNE, .24, .2, 1));   // (a tube has no partial at its written pitch: a breath of voice gives it one)
put('bowls', [[TUNE, 'F3', .26, 3.8], [TUNE + 4, 'F#3', .3, 3.8], [LAST, 'C#3', .2, 4.5]]);
put('organ', [...chord(TUNE, ['A#2|choir', 'F3|choir', 'C#4|choir'], .24, 3.9), ...chord(TUNE + 4, ['F#2|choir', 'C#3|choir'], .24, 3.9), ...chord(LAST, ['C#3|choir', 'G#3|choir', 'F4|choir'], .24, 5.6)]);
put('theremin', [[LAST, 'F4', .24, 4], [LAST + 4, 'F4', .13, 3]]); put('chimes', [[LAST, 'F4', .42, 6]]);   // VI, then D flat: next door is the moon
hit('kick', LAST, .16);

// ---- tidy: one strike per note per instant (the louder one is played) ----------------------------------------------------
for (const l of Object.keys(D)){ const best = new Map(); for (const e of D[l]){ const o = best.get(e[0]); if (!o || o[1] < e[1]) best.set(e[0], e); } D[l] = [...best.values()].sort((a, b) => a[0] - b[0]); }
for (const k of Object.keys(P)){ const best = new Map(); for (const e of P[k]){ const id = r4(e[0]) + e[1], o = best.get(id); if (!o || o[2] < e[2]) best.set(id, [r4(e[0]), ...e.slice(1)]); }
  P[k] = [...best.values()].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1])); }
/** a belt line's place in the mix: velocity v → a + k·v (a whisper, v < .22, sinks under the floor a: the bell is over it) */
const seat = (line, a, k) => line.map(([n, d, v = 1]) => [n, d, v2(a * Math.min(1, v / .22) + v * k)]);

// ---- for the room: who sings what, when ---------------------------------------------------------------
const sung = (line, who) => { let b = 0; return line.map(([n, d, v = 1]) => { const e = [r4(b), num(n), r4(d), v, who]; b += d; return e; }); };
const inSec = (b, a, z) => b >= a - 1e-6 && b < z - 1e-6, inRun = b => inSec(b, FALL1, HAM2) || inSec(b, FALL2, SOLVET);
const tops = ev => { const m = new Map(); for (const e of ev){ const o = m.get(e[0]); if (!o || num(o[1]) < num(e[1])) m.set(e[0], e); } return [...m.values()]; };

// the three chromatic flights: a light runs up both stairs, a step a note
const FLIGHTS = [27, 29, 31].flatMap(m => Array.from({ length: 14 }, (_, i) => [M(m, .5 + i * .25), 67 + i, .3]));
export const _form = { HAM1, IRAE1, WAIL1, FALL1, HAM2, IRAE2, WAIL2, FALL2, SOLVET, SWELL, BREAK, FLASH, HAMMERS, STENT, FLARE, DIES, EBB, EMBERS, QUANTUS, TUNE, LAST, END };

// ---- THE CAMERAS ----------------------------------------------------------------------------------
// one shot: from, to (beats), then its poses [eye, aim, lens], evenly spaced in time, or [beat, …pose] for a timed one
const shot = (a, b, ...ps) => ps.map((p, i) => [p.length === 8 ? p[0] : r4(i === ps.length - 1 ? b - .01 : a + (b - a) * i / (ps.length - 1)), i ? 'g' : 'c', ...p.slice(-7)]);
// the air between the hammers: from the third blow to the stentato the whole mix breathes out 2.4 dB on each half-beat, and climbs 4.4 dB
const AIR = STEPS.map(e => e[0]).filter(b => b < STENT).flatMap(b => { const g = -6.2 + 4.4 * (b - M(34, 2)) / (STENT - M(34, 2)); return [[b + .4, g], [b + .52, g - 2.4], [b + .92, g - 2.4], [b + .985, g]]; });
const FILM = [
  // the shaft: the marble falls out of its port, onto the pad, up to its magnet; the work, black, waiting
  // (main holds the picture of songTime 0, beat -6.93, through the count-in: that pose has the port, the pad and the magnet in it)
  shot(-14, -5.4, [-14, 5,-3,9.6, 7.3,8.3,.3, 51], [-6.9, 5,-3,9.6, 7.3,8.3,.3, 51], [-5.41, 5.4,-2.7,9.2, 7.6,9.6,0, 50]),
  shot(-5.4, 0, [21,40,-60, 1,63,-112, 47], [13,47,-55, 0,66,-112, 50]),
  // HAM1: four blows open the shell, a quarter each, and light the hall we are in
  shot(0, 8, [0,30,6, 0,60,-112, 48], [0,24,40, 0,54,-90, 48], [0,13,84, 0,47,-60, 47]),
  shot(8, 12, [15,5,13, -2,8,-5, 48], [13.4,4,14.4, -1,8,-5, 46]),
  shot(12, 16, [-13,3.5,9, 2,7.5,-6, 52], [-11,2.6,11.4, 2,8.5,-6, 50]),
  // the wail falls: the voice, then the basins it runs down; the unison run
  shot(16, 24, [-22.5,-.9,44, -9,24,-60, 57], [-14,-1.5,44.5, -8,27,-60, 54]),
  shot(24, 32, [-94,64,10, -45,36,-82, 53], [-78,57,20, -43,36,-84, 51]),
  shot(32, 36, [27.5,5.5,17, 35,0,9, 58], [29.5,2.2,20, 35,-.5,9.5, 52]),
  shot(36, 39.5, [-52,48,-64, -60,16,-36, 60], [-50,24,-36, -56,-2,-6, 62]),
  // HAM2: a cut a chord, each just before it, so the blow and its answer are both seen
  shot(39.5, 41.5, [-42,58,-46, -8,96,-112, 50], [-37,62,-54, -8,99,-112, 48]),
  shot(41.5, 43.5, [24,.8,15.5, 17,20,-60, 60], [21.5,.4,12.5, 18,17,-60, 60]),
  shot(43.5, 45.5, [-28,-1.5,3, -12,24,-60, 66], [-26.4,-1.6,2, -11,26,-60, 64]),
  shot(45.5, 48, [0,20,30, 0,74,-112, 52], [0,21,8, 0,74,-112, 56]),
  shot(48, 56, [13.5,5,-14, 25,2.5,-22, 46], [18.5,6.4,-11, 25,2,-22, 42]),
  shot(56, 63.5, [24,72,-34, 2,87,-108, 50], [20,79,-41, 2,88,-108, 48], [12,85,-50, 1,90,-108, 45]),
  shot(63.5, 72, [-6.2,.6,40.5, -13,-.8,34, 44], [-8.4,-.6,42, -14,1,26, 42]),
  shot(72, 76, [-19,9.5,36, -27,-1,25, 46], [-23,7.5,37.5, -26.5,-1.4,25, 42]),
  shot(76, 80, [38,16,-16, 60,28,-62, 56], [42,8,-8, 58,26,-58, 58]),
  // SOLVET: wheel, brass. Then the floor drops out
  shot(80, 87.5, [-10.5,.4,21, -14,1,11, 50], [-4.5,-2.6,17, -15,5,6, 56]),
  shot(87.5, 96, [35,2,-8.5, 16,10,-60, 57], [30.5,2.4,-9.2, 16,11,-60, 52]),
  shot(96, 104, [0,-3,82, 0,42,-90, 41], [0,-2,70, 0,44,-90, 41]),
  // BREAK: blow, answer, and up
  shot(104, 107.6, [-17,3.6,5.4, -21.5,-1,-8, 50], [-19.5,2,4, -21.5,-.6,-8, 46]),
  shot(107.6, 116, [107.6, -54,86,-64, -22,70,-110, 50], [109.6, -52,82,-65, -21,71,-110, 50], [112, -40,66,-60, -14,76,-110, 50], [115.99, -30,60,-60, -8,75,-112, 52]),
  shot(116, 122, [-36,-3,-7, -11,24,-70, 62], [-32,-2,-6, -11,24,-70, 58]),
  shot(122, 131.5, [122, 0,12,46, 0,34,-90, 62], [128, 0,40,32, 0,56,-108, 62], [131.49, 0,48,26, 0,62,-112, 64]),
  shot(131.5, 135.5, [-34,16,-188, 60,70,-70, 66], [-24,24,-192, 60,68,-70, 64]),
  // HAMMERS: every quarter a blow
  shot(135.5, 137.7, [21.5,3,6.5, 19.5,.4,-3, 46], [19.8,2.4,5.8, 19.5,.5,-3, 42]),
  shot(137.7, 143.5, [0,24,18, 0,70,-112, 54], [0,31,-6, 0,72,-112, 54]),
  shot(143.5, 145.5, [40.5,109,-83, 18,82,-106, 52], [38.5,106,-85, 17,82,-106, 52]),
  shot(145.5, 147.5, [-41,61,-38, -32,66,-110, 29], [-39,63,-42, -31,67,-110, 28]),
  shot(147.5, 149.5, [10,62,-38, 17,83,-108, 34], [12,60,-42, 18,82,-108, 34]),
  shot(149.5, 151.5, [-54,86,-64, -22,70,-110, 50], [-49,82,-68, -21,70,-110, 50]),
  shot(151.5, 155.5, [32,3.4,-12, 22,3,-22, 50], [28,3,-12.5, 22,3.4,-22, 44]),
  shot(155.5, 161.5, [155.5, 2,20,-52, 0,75,-112, 70], [160.9, 0,24,24, 0,62,-112, 58], [161.49, 0,24.5,26, 0,61,-112, 58]),
  // the pour, and the metal running out to every machine
  shot(161.5, 163.4, [-46,36,-46, -64,56,-86, 52], [-43,43,-55, -65,53,-88, 53]),
  shot(163.4, 165.9, [25,31,66, -10,33,-70, 58], [20,26,58, -9,32,-70, 58]),
  shot(165.9, 172, [-72,50,-78, -6,8,-20, 52], [-42,37,-32, 1,-2,5, 54]),
  shot(172, 178, [58,97,-58, 0,92,-104, 32], [44,88,-68, 0,92,-104, 30]),
  shot(178, 184, [19,2.8,35.6, 26.8,-.5,27.2, 42], [22,3.8,33.4, 27,-.9,27, 42]),
  shot(184, 190, [-8,2,8, 2,8,-5, 60], [-5.4,3,8.6, 3,8.6,-5, 56]),
  // it goes out, in one take; and turns, and is a moon
  shot(190, 204, [0,28,24, 0,54,-90, 56], [0,20,58, 0,48,-70, 50], [0,13,82, 0,45,-60, 46]),
  shot(204, 210, [-30,2.2,41, 4,28,-60, 54], [-26,3.2,38, 2,31,-60, 52]),
  shot(210, 222, [-3,30,50, 0,59,-112, 30], [1.5,33,31, 0,59.3,-112, 27]),
  shot(222, 232, [34,70,-78, -29,69,-101, 32], [48,73,-81, -21,70,-104, 30]),
  shot(232, 240, [-34.6,.9,32.3, -21,-1.2,20, 40], [-33,-.2,34, -20,3.6,5, 44]),
  shot(240, 246, [-34,87,-82, 18,80,-101, 34], [-24,93,-83, 24,82,-100, 34]),
  shot(246, 252, [58,31,-8, 2,59,-112, 36], [47,35,-18, 0,60,-112, 36]),
  shot(252, 260, [26,1.6,17.5, 16,21,-60, 60], [22.5,.6,13.5, 17.5,18,-60, 58]),
  // the marble's tune: six bells, six colours; silver
  shot(260, 262, [6.6,-1.5,35.4, -5,19.6,-60, 50], [4.6,-.4,37.4, -4,21.4,-60, 48.5]),
  shot(262, 264, [-14.4,-1.8,30.4, -4,15,-20, 58], [-15.4,-1.4,31.4, -4,16.4,-20, 57]),
  shot(264, 268, [0,39,2, 0,61,-112, 35], [0,30,46, 0,56,-112, 36]),
  shot(268, 279.3, [268, 7.6,3.2,12.5, 4.6,7.6,0, 50], [271.2, 7,4.6,11.6, 4.5,9.2,0, 47], [273.4, 6.6,2.2,10.4, 4.5,4.4,.6, 46], [274.5, 5.4,2.4,7.4, 4.5,-3.6,2, 48], [275.3, 4.7,1.6,3.6, 4.5,-5.6,2.15, 46], [276.6, 4.55,-.4,2.5, 4.5,-9,2.15, 44], [279.3, 4.52,-2.4,2.3, 4.5,-9,2.15, 40]),
].flat();

export default {
  label: 'The Furnace', sub: 'Verdi, Dies irae from the Requiem (1874)',
  bpm: 160, barBeats: 4,
  scale: ['G', 'A', 'A#', 'C', 'D', 'D#', 'F', 'F#'],
  room: 'furnace',
  album: { n: 7, note: 'G4' },
  // the balance (audio only), measured machine by machine, section by section. The guitar and the kit cannot go up,
  // so everything else steps back to let them be the weight
  mix: {
    horns: [[HAM1, .41], [IRAE1, .38], [HAM2, .41], [SWELL, .64], [BREAK, .38], [HAMMERS, .38], [EBB, .75]],
    organ: [[HAM1, .32], [WAIL1, .27], [HAM2, .34], [WAIL2, .27], [SOLVET, .32], [BREAK, .3], [HAMMERS, .34], [DIES, .32], [EBB, .52], [EMBERS, .6], [TUNE, .75]],
    chimes: 1, bowwheel: [[HAM1, .6], [EBB, .75]], theremin: [[HAM1, .51], [IRAE1, 1.5], [WAIL1, .51], [IRAE2, 1.7], [WAIL2, .51], [SOLVET, .6], [BREAK, .6], [M(28) - .1, 1.1], [M(28, 2) - .1, .6], [HAMMERS, .62], [DIES, .6], [EBB, .68], [LAST, .5]],
    staircase: [[HAM1, .41], [IRAE1, .38], [FALL1, .46], [HAM2, .41], [IRAE2, .38], [FALL2, .46], [SOLVET, .6]],
    marimba: [[HAM1, .24], [IRAE1, .34], [WAIL1, .17], [FALL1, .38], [HAM2, .24], [IRAE2, .34], [WAIL2, .17], [FALL2, .39], [SOLVET, .41], [HAMMERS, .29], [FLARE, .45], [DIES, .26], [EBB, .3], [EMBERS, .27], [QUANTUS, .8]],
    dulcimer: [[HAM1, .41], [IRAE1, .6], [FALL1, .75], [HAM2, .41], [IRAE2, .6], [FALL2, .75]],
    bass: [[HAM1, .75], [EBB, .75]], pogo: [[HAM1, .85], [EBB, .72]], riff: [[HAM1, 1], [SOLVET, .8], [BREAK, 1]], bowls: .85,
  },
  master: { near: .25, trim: .55,
    gain: [[0, -3], [WAIL1 - .1, -3.3], [WAIL1, -3.6], [FALL1, -4], [HAM2 - .3, -4.5], [HAM2, -2], [WAIL2, -2.3], [FALL2, -3.6], [SOLVET, -4], [SWELL - .1, -2.6], [SWELL, -5], [BREAK - .1, -3.6], [BREAK, -3.8], [FLASH - .1, -3.4], [FLASH, -2],
           [HAMMERS, -2.6], [M(34, 1), -3], [M(34, 1.9), -6.2], ...AIR, [STENT, -1.7], [FLARE, -1.4], [DIES, 0], [EBB - 4, -1.2], [EBB, 0], [EMBERS, -1.5], [QUANTUS, 0], [TUNE, 1.2], [274.3, 1.2], [275.3, -60], [END, -60]] },
  filmCarry: true,
  film: FILM,
  // where the machines stand (x, z, yaw, lift): tall ones at the back on either side, a window in the middle for the
  // ball, a clear way in to the belt
  stage: {
    belt: [0, -4, 0], organ: [-24, -22, .3], horns: [24, -21, -.3, 3], riff: [-21.5, -5, .42, 1.6], drums: [22, -3, 0, 1.6],
    staircase: [35, 11, -1.0, 2.4], pogo: [-35, 9, 1.0, 2.2], marimba: [-26, 25, .7], bass: [27, 27, -.8],
    bowwheel: [-14, 12, .4], dulcimer: [15, 13, -.4], theremin: [-12.5, 34.5, .3], chimes: [-6.5, 23.5, .15], bowls: [13.5, 32, -.3],
  },
  // what the room is played by (all in beats): rooms/furnace-score.js
  world: {
    form: _form,
    blows: [HAM1, HAM2].flatMap(b => [0, 2, 4, 6].map(o => [b + o, 1])),                       // the four hammer chords, twice
    answers: [...[0, 2, 4, 6].map(o => [HAM2 + 1 + o, 1]), ...[WAIL2, DIES].flatMap((b, i) => Array.from({ length: i ? 16 : 8 }, (_, k) => [b + 1 + 2 * k, .95]))],   // the great drum, off the beat
    crown: [[WAIL1, .6], [WAIL1 + 4, .55], [WAIL1 + 8, .52], [WAIL1 + 12, .5], [FALL1, .75], [IRAE2, .8], [IRAE2 + 4, .8], [FALL2, .85], [M(20, 1), .8], [M(21, 1), .8], [M(23), .85], [M(23, 3), .88],
      [BREAK, .85], [M(27), .9], [M(28), .86], [M(29), .92], [M(30), .9], [M(31), .95], [FLASH, 1, 'all'], [M(33, 1), 1], [M(33, 3), .95], [HAMMERS, 1], [FLARE, 1, 'all'], [DIES, 1]],   // the rams' other strokes: every crash and the wail's square downbeats
    pulse: D.kick.filter(([b]) => b >= EBB && b < TUNE).map(([b, v]) => [b, v]),               // the drum, once there is nothing left to hit
    exit: 274.68, land: -10.72, rise: FLIGHTS.map(([b, m]) => [b, m]),                          // the marble goes through the floor, and lands on its pad (album-shoot info: hero.beats) · the flights, step by step
    walk: STEPS.map(([b, , , d]) => [r4(b), d]),                                               // the hammers' march, every quarter
    falls: [[FALL1, 8], [FALL2, 8]], pour: [FLARE, 3], flash: [[FLASH, 4.6, 1], [M(33, 1), 1.7, 1], [M(33, 3), .8, 1]],                          // E major: every furnace on the wall thrown open
    heat: [[0, .8], [WAIL1, .85], [FALL1, .7], [HAM2 - .1, .66], [HAM2, .9], [WAIL2, .95], [SOLVET, .76], [SWELL - .1, .7], [SWELL + 1, .42], [BREAK - .1, .46], [BREAK, .85], [FLASH, 1], [HAMMERS, .96], [FLARE, 1.12], [DIES, 1], [EBB - .1, .95],
           [EBB + 1, .7], [M(53), .46], [EMBERS, .26], [QUANTUS, .10], [TUNE, .05], [LAST, 0], [END, 0]],
    cold: [[M(51), 0], [M(54), .25], [M(59), .8], [QUANTUS, 1], [END, 1]], face: [[M(50), M(62)]],     // the cold light, and when the ball turns its face to us
    tune: [0, 1.5, 2, 3, 4, 7].map(o => TUNE + o),                                               // six bells, six temper colours: straw, bronze, purple, peacock, pale blue, silver
    choir: [...sung(lead, 's'), ...sung(alto, 'a'), ...sung(bassline, 'b'), ...P.horns.map(([b, n, v, d]) => [b, num(n), d, v, 'h']), ...P.organ.map(([b, n, v, d]) => [b, num(n.split('|')[0]), d, v, 'o'])],
    // the two stairs: the tune's own line, and whoever goes down under it (the wail an octave lower, the horns in the Dies)
    falls1: FLIGHTS.concat(sung(lead, 's').filter(([b]) => b >= IRAE1 && b < QUANTUS && !inRun(b) && !inSec(b, FLARE, DIES) && ![27, 29, 31].some(m => inSec(b, M(m), M(m + 1)))).map(e => e.slice(0, 3))),
    falls2: [...P.bowwheel.filter(([b, , , d]) => (inSec(b, WAIL1, FALL1) || inSec(b, WAIL2, FALL2)) && d < 4), ...tops(P.horns.filter(([b]) => inSec(b, DIES, EMBERS) || inSec(b, IRAE1, WAIL1) || inSec(b, IRAE2, WAIL2) || inSec(b, SOLVET, SWELL) || inSec(b, BREAK, HAMMERS)))].filter(([b]) => !inSec(b, FLARE, DIES)).map(([b, n, , d]) => [b, num(n), d]).concat(sung(bassline, 'b').filter(([b]) => inSec(b, SWELL, BREAK)).map(e => e.slice(0, 3)), FLIGHTS),
  },
  melody: seat(lead, .16, .32), alto: { delay: 0, notes: seat(alto, .11, .18) }, bass: { delay: 0, notes: seat(bassline, .13, .22) },   // (the lead over its own choir)
  parts: P, drums: D,
};
