/* MAPLE LEAF RAG — Scott Joplin (John Stark & Son, 1899), public domain. The album's fifth world:
   midnight, a street after rain, and a band of machines that nobody told to go home.

   THE TEXT is Joplin's, read bar by bar from the Mutopia Project's public-domain engraving of the 1899
   print (Chris Sawer), written out below in Joplin's own spelling (flats; `sh()` turns them into the
   engine's sharps). Orchestration, introduction and ending dynamics are ours. Nobody's recording or
   arrangement was used. Straight sixteenths: the swing is in the left hand and in the ties.

   TIME. 2/4, a beat = a quarter, a bar = 2 beats, a sixteenth = .25. ♩ = 96: "not fast".
   FORM (A A B B A CC DD, abridged: every strain whole at least once, in Joplin's order and keys)
     INTRO    0–8     4 bars, ours: rain on the kalimba, a train far off, the clock, a vamp
     A        8–40    16 bars, A flat. 8 grand + belt alone; 20 the climb (Ab Cb Ab, up five octaves,
                      handed from the grand to the marimba to THE STAIRCASE); 24 the band comes in
     B       40–72    16 bars, "stacc.": the marimba has the figuration, the belt only the tune hidden
                      in its tops (Eb D Db C Bb | Ab F …); from 56 the belt takes all of it back
     A2      72–96    12 bars (1–8, 13–16: his 9–12 and 13–16 are the same four bars an octave apart).
                      THE QUIET PLACE: rain again, and in it the town clock rings the marble's tune
     C       96–128   the trio, D flat: rolled marimba, a trombone line, the belt's two voices
     D      128–160   A flat again, everybody; 158 the band stops for three octave E flats
     D2     160–176   its last 8 bars once more, the peak: staircase on top, claps in the street
     OUT    175–178   the last chord, rain, one stroke of the clock
   THE MARBLE'S TUNE (5 1' 7 5 | 6 3) is at 72–80, on the tubular bells, over Joplin's own first four
   bars: Eb Ab over Ab, G Eb over Eb7, F the sixth of Ab and then the ninth of Eb7, and C, which falls to
   the Cb of his next bar. Its one adjustment: the left hand leaves out the passing A natural at 73.5. */

import { velGain } from '../../dynamics.js';

// ---- helpers ---------------------------------------------------------------------------------
const PC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], ST = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** Joplin's spelling → a MIDI number ('Cb5' = B4) */
const num = n => { const m = /^([A-G])([b#]?)(\d)$/.exec(n); if (!m) throw new Error(`maple-leaf: bad note "${n}"`); return ST[m[1]] + (m[2] === 'b' ? -1 : m[2] ? 1 : 0) + 12 * (+m[3] + 1); };
const name = k => PC[k % 12] + (Math.floor(k / 12) - 1);
const sh = n => name(num(n));
const r4 = x => +x.toFixed(4), v2 = x => +Math.max(.05, Math.min(1, x)).toFixed(2);
const fold = (k, lo, hi) => { while (k > hi) k -= 12; while (k < lo) k += 12; return k; };

/* A STAVE is written a bar at a time. A token is a note, a chord (top first, 'Eb5.Eb4'), or '-' (rest); ':n'
   is its length (sixteenths in the right hand, eighths in the left), '~' ties it to the next. */
const stave = (bars, unit, per) => { const ev = []; let tied = false;
  bars.forEach((bar, k) => { let p = 0;
    for (const tok of bar.trim().split(/\s+/)){ const tie = tok.endsWith('~'), [ns, n = 1] = tok.replace('~', '').split(':');
      if (ns !== '-'){ const e = { b: k * 2 + p * unit, ns: ns.split('.'), d: +n * unit };
        if (tied){ const q = ev.at(-1); if (q.ns.join() !== e.ns.join()) throw new Error(`maple-leaf: tie into bar ${k + 1} (${bar})`); q.d += e.d; } else ev.push(e); }
      tied = tie; p += +n; }
    if (Math.abs(p - per) > 1e-9) throw new Error(`maple-leaf: ${p} of ${per} in bar ${k + 1}: ${bar}`); });
  return ev; };
const RH = bars => stave(bars, .25, 8), LH = bars => stave(bars, .5, 4);
const cut = (ev, a, b) => ev.filter(e => e.b >= a * 2 && e.b < b * 2).map(e => ({ ...e, b: e.b - a * 2 }));     // bars a … b−1 (from 0)

// ---- JOPLIN -------------------------------------------------------------------------------------
const TOP = {
  A: RH(['- Ab4 Eb5.Eb4 Ab4 C5 Eb5.Eb4:2 G4', 'Eb5.Eb4 G4 Bb4 Eb5.Eb4~ Eb5.Eb4:4',
         '- Ab4 Eb5.Eb4 Ab4 C5 Eb5.Eb4:2 G4', 'Eb5.Eb4 G4 Bb4 Eb5.Eb4~ Eb5.Eb4:2 - Eb5.Eb4',
         '- Ab4 Cb5 Fb5.Fb4 - Eb5.Eb4 - Eb5.Eb4', '- Ab4 Cb5 Fb5.Fb4 - Eb5.Eb4 -:2',
         '-:8', '-:8',                                                                   // (the climb: CLIMB below)
         'Ab6.Ab5:2 Ab6.Ab5:2 Ab6.Ab5:2 Ab6.Ab5 Ab6.Ab5~', 'Ab6.Ab5 Eb6 F6 C6 Eb6 F6.Ab5:2 Ab5.Fb5~',
         'Ab5.Fb5 Bb5 Cb6.Fb5 Ab5 Bb5 C6.Eb5:2 Ab5', 'C6.Eb5 Ab5 Bb5.Eb5:2 Ab5.Eb5:2 - Ab5.Ab4~',
         'Ab5.Ab4:2 Ab5.Ab4:2 Ab5.Ab4:2 Ab5.Ab4 Ab5.Ab4~', 'Ab5.Ab4 Eb5 F5.Ab4 C5 Eb5 F5.Ab4:2 Ab4.Fb4~',
         'Ab4.Fb4 Bb4 Cb5.Fb4 Ab4 Bb4 C5.Eb4:2 Ab4', 'C5.Eb4 Ab4 Bb4.Eb4:2 Ab4.Eb4:2 -:2']),
  B: RH(['- G5 Eb6.Eb5 G5 Bb5 D6.D5:2 G5', 'Db6.Db5 G5 Bb5 C6.C5~ C6.C5 Eb5 Bb5.Bb4 Eb5',
         '- C5 Ab5.Ab4 C5 Eb5 F5.F4:2 C5', 'Ab5.Ab4 C5 Eb5 F5.F4~ F5.F4 C5 F5.F4:2',
         '- Eb5 G5.G4 Bb4 Db5 F5.F4:2 Eb5', 'G5.G4 Bb4 Db5 F5.F4~ F5.F4 Db5 F5.F4:2',
         '- C5 Ab5.Ab4 C5 Eb5 F5.F4:2 C5', 'Ab5.Ab4 C5 Eb5 F5.F4~ F5.F4 C5 F5.F4:2',
         '- G5 Eb6.Eb5 G5 Bb5 D6.D5:2 G5', 'Db6.Db5 G5 Bb5 C6.C5~ C6.C5 Eb5 Bb5.Bb4 Eb5',
         '- C5 Ab5.Ab4 C5 Eb5 F5.F4:2 C5', 'Ab5.Ab4:2 Ab5.Ab4:2 G5.G4:2 Gb5.Gb4:2',
         '- F4 A4 C5 F5 C5 A4 F4', '- F4 Bb4 Db5 F5.F4:2 Db5.Bb4.F4:2',
         'C5.Ab4.F4.D4:2 - C5.Ab4.F4.D4 - Bb4.Db4:2 Eb4', '- Ab4 C5 Eb5 Ab5.Ab4:2 -:2']),
  C: RH(['Ab5.Eb5.C5.Ab4:3 Ab5.Eb5.C5.Bb4~ Ab5.Eb5.C5.Bb4 Eb5.C5 Bb4:2', 'Ab5.Eb5.C5.Ab4:3 Ab5.Eb5.C5.Bb4~ Ab5.Eb5.C5.Bb4 Eb5.C5 Bb4 Eb5.C5',
         'Ab4 Db5 Bb4 Db5 F5 Ab4 Db5 F5', 'Bb4 Db5 F5 Ab4~ Ab4 F5 Bb4 F5',
         'Ab5.Eb5.C5.Ab4:3 Ab5.Eb5.C5.Bb4~ Ab5.Eb5.C5.Bb4 Eb5.C5 Bb4:2', 'Ab5.Eb5.C5.Ab4:3 Ab5.Eb5.C5.Bb4~ Ab5.Eb5.C5.Bb4 Eb5.C5 Bb4 Eb5.C5',
         'Ab4 Db5 Bb4 Db5 F5 Ab4 Db5 F5', 'Bb4 Db5 F5 Ab4~ Ab4 F5 A4 F5.Eb5',
         'Bb5.F5.D5.Bb4:3 Bb5.F5.D5.C5~ Bb5.F5.D5.C5 F5.D5 C5:2', 'Bb5.F5.D5.Bb4:3 Bb5.F5.D5.C5~ Bb5.F5.D5.C5 F5.D5 C5 F5.D5',
         '- Eb5 Bb5.Bb4 Eb5 Gb5 C6.C5:2 Eb5', 'Bb5.Bb4 Eb5 Gb5 C6.C5~ C6.C5 Eb5 Bb5.Bb4:2',
         'Db6.Fb5.Db5:2 Db6.Fb5.Db5:2 C6.Fb5.C5:2 Bb5.Fb5.Bb4:2', 'F5.Ab4 Db5 Eb5 Gb5.Bb4~ Gb5.Bb4 Bb4 F5.Ab4:2',
         'F5.G4 Db5 Eb5 F5.Gb4~ F5.Gb4 C5 Eb5.Gb4 Db5.F4~', 'Db5.F4 Db5 F5 Ab5 Db6.Db5:2 -:2']),
  D: RH(['Ab5.Ab4:2 F5.Ab4:2 Ab5.Ab4:2 F5.Ab4:2', 'Ab5.F5:2 Bb5.F5 C6.F5~ C6.F5 Bb5 Ab5 F5',
         'Eb5 F5:2 C5.Ab4~ C5.Ab4:4', '- Eb5 F5.Ab4 C5 Eb5 F5.Ab4:2 C5',
         'Eb5.G4:2 F5 Bb4.G4~ Bb4.G4:4', '- Db5 F5.G4 Bb4 Db5 F5.G4:2 C5.Ab4~',
         'C5.Ab4 Eb5 F5.Ab4 C5 Eb5 F5.Ab4:2 C5.Ab4~', 'C5.Ab4 Eb5 F5.Ab4 C5 Eb5 F5.Ab4:2 Eb5',
         'Ab5.Ab4:2 F5.Ab4:2 Ab5.Ab4:2 F5.Ab4:2', 'Ab5.F5:2 Bb5.F5 C6.F5~ C6.F5 Bb5 Ab5 F5',
         'Ab5:2 F5:2 Eb5 Ab5:2 C5.Ab4~', 'C5.Ab4 Eb5 F5.Ab4 C5 Eb5 F5.Ab4:2 Ab4.F4~',
         'Ab4.F4 Bb4 Ab4.F4:2 Ab4.Fb4:2 Bb4.Fb4 Ab4.Eb4~', 'Ab4.Eb4 Bb4 C5.Eb4 Ab4 Bb4 C5.Eb4:2 Ab4.D4~',
         'Ab4.D4 Bb4 C5.D4 Ab4 - Bb4.Db4:2 Eb4', 'Ab4.C4:2 Eb5.Eb4:2 Eb5.Eb4:2 Eb5.Eb4:2']),
};
const D_END = RH(['Ab4.C4:2 Eb5.Db5.G4:2 Ab5.Eb5.C5.Ab4:4']);                              // the second ending
// his bars 7–8, the climb: [sixteenth, note] (the left hand's four A flats and the right hand's three-note rungs)
const CLIMB = [[0, 'Ab2'], [1, 'Ab2'], [2, 'Cb3'], [3, 'Ab3'], [4, 'Ab2'], [5, 'Ab3'], [6, 'Cb4'], [7, 'Ab4'],
               [8, 'Ab3'], [9, 'Ab4'], [10, 'Cb5'], [11, 'Ab5'], [12, 'Ab4'], [13, 'Ab5'], [14, 'Cb6'], [15, 'Ab6']];
/* the left hand. An octave is an "oom" (its lower note goes to the string bass, its upper to the grand), the rest are "pah" */
const LOW = {
  A: LH(['Ab3.Ab2 C4.Ab3.Eb3 C4.Ab3.Eb3 A3.A2', 'Bb3.Bb2 Db4.G3.Eb3 Db4.G3.Eb3 Eb3.Eb2', 'Ab3.Ab2 C4.Ab3.Eb3 C4.Ab3.Eb3 A3.A2', 'Bb3.Bb2 Db4.G3.Eb3 Db4.G3.Eb3 Eb3.Eb2',
         'Fb3.Fb2:2 Eb3.Eb2 Eb3.Eb2', 'Fb3.Fb2:2 Eb3.Eb2 -', '-:4', '-:4',
         'B4.Ab4.F4.D4 B4.Ab4.F4.D4 B4.Ab4.F4.D4 B4.Ab4.F4.D4', 'C5.Ab4.Eb4 C5.Ab4.Eb4 C5.Ab4.Eb4 C5.Ab4.Eb4', 'Cb5.Ab4.Fb4 Cb5.Ab4.Fb4 C5.Ab4.Eb4 C5.Ab4.Eb4', 'C5.Ab4.Eb4 Db5.G4.Eb4 C5.Ab4 -',
         'B3.Ab3.F3.D3 B3.Ab3.F3.D3 B3.Ab3.F3.D3 B3.Ab3.F3.D3', 'C4.Ab3.Eb3 C4.Ab3.Eb3 C4.Ab3.Eb3 C4.Ab3.Eb3', 'Cb4.Ab3.Fb3 Cb4.Ab3.Fb3 C4.Ab3.Eb3 C4.Ab3.Eb3', 'C4.Ab3.Eb3 Db4.G3.Eb3 C4.Ab3 A3.A2']),
  B: LH(['Bb3.Bb2 Db4.G3.Eb3 Eb3.Eb2 Db4.G3.Eb3', 'Bb3.Bb2 Db4.G3.Eb3 Eb3.Eb2 G3.G2', 'Ab3.Ab2 C4.Ab3.Eb3 Eb3.Eb2 C4.Ab3.Eb3', 'Ab3.Ab2 C4.Ab3.Eb3 Ab3.Ab2 A3.A2',
         'Bb3.Bb2 Db4.G3.Eb3 Eb3.Eb2 Db4.G3.Eb3', 'Bb3.Bb2 Db4.G3.Eb3 Bb3.Bb2 B3.B2', 'C4.C3 C4.Ab3.Eb3 Eb3.Eb2 C4.Ab3.Eb3', 'Ab3.Ab2 C4.Ab3.Eb3 Ab3.Ab2 A3.A2',
         'Bb3.Bb2 Db4.G3.Eb3 Eb3.Eb2 Db4.G3.Eb3', 'Bb3.Bb2 Db4.G3.Eb3 Eb3.Eb2 G3.G2', 'Ab3.Ab2 C4.Ab3.Eb3 Eb3.Eb2 C4.Ab3.Eb3', 'Ab3.Ab2 Ab3.Ab2 G3.G2 Gb3.Gb2',
         'F3.F2 F3.F2 A3.A2 A3.A2', 'Bb3.Bb2 Db4.Bb3.F3 Db4.Bb3.F3 Db4.Bb3.F3', 'Bb3.Bb2 Bb3.Bb2 Eb3.Eb2 G3.G2', 'Ab3.Ab2 Eb4.C4.Ab3 Eb4.C4.Ab3 Eb3.Eb2']),
  C: LH(['Eb3.Eb2 Gb4.C4.Ab3 Gb3.Gb2 Gb4.C4.Ab3', 'F3.F2 Gb4.C4.Ab3 Eb3.Eb2 C3.C2', 'Db3.Db2 F4.Db4.Ab3 Ab3.Ab2 F4.Db4.Ab3', 'F3.F2 F4.Db4.Ab3 Db3.Db2 D3.D2',
         'Eb3.Eb2 Gb4.C4.Ab3 Gb3.Gb2 Gb4.C4.Ab3', 'F3.F2 Gb4.C4.Ab3 Eb3.Eb2 C3.C2', 'Db3.Db2 F4.Db4.Ab3 Ab3.Ab2 F4.Db4.Ab3', 'F3.F2 F4.Db4.Ab3 Db3.Db2 C3.C2',
         'Bb2.Bb1 Ab4.D4.Bb3 D3.D2 Ab4.D4.Bb3', 'F3.F2 Ab4.D4.Bb3 Bb3.Bb2 Ab4.D4.Bb3', 'Eb3.Eb2 Gb4.Eb4.Bb3 Gb3.Gb2 Gb4.Eb4.Bb3', 'Eb3.Eb2 Gb4.Eb4.Bb3 Gb3.Gb2 Gb4.Eb4.Bb3',
         '-:4', 'Ab3.Ab2 F4.Db4.Ab3 Bb3.Bb2 D4.Bb3.Ab3', 'Db4.Bb3.Eb3 Db4.Bb3.Eb3 C4.Ab3 C4.Ab3', 'Db4.Db3 Ab3.Ab2 Db3.Db2 C4.C3']),
  D: LH(['Db4.Db3 F4.Db4.Ab3 F4.Db4.Ab3 C4.C3', 'Db4.Db3 F4.Db4.Ab3 Bb3.Bb2 B3.B2', 'C4.C3 Eb4.C4.Ab3 Eb4.C4.Ab3 Eb3.Eb2', 'Ab3.Ab2 C4.Ab3.Eb3 Eb3.Eb2 A3.A2',
         'Bb3.Bb2 Db4.G3.Eb3 Eb3.Eb2 A3.A2', 'Bb3.Bb2 Db4.G3.Eb3 Eb3.Eb2 G3.G2', 'Ab3.Ab2 C4.Ab3.Eb3 Eb3.Eb2 C4.Ab3.Eb3', 'Ab3.Ab2 C4.Ab3.Eb3 Bb3.Bb2 C4.C3',
         'Db4.Db3 F4.Db4.Ab3 F4.Db4.Ab3 C4.C3', 'Db4.Db3 F4.Db4.Ab3 Bb3.Bb2 B3.B2', 'C4.C3 Eb4.C4.Ab3 Eb4.C4.Ab3 Eb3.Eb2', 'Ab3.Ab2 C4.Ab3.Eb3 Eb3.Eb2 C4.Ab3.Eb3',
         'Db3.Db2 Db3.Db2 Bb3.Bb2 D3.D2', 'Eb3.Eb2 C4.Ab3.Eb3 Eb3.Eb2 E3.E2', 'F3.F2 F3.F2 G3.G2 G3.G2', 'Ab3.Ab2 C4.Ab3.Eb3 Bb3.Bb2 C4.C3']),
};
/* the harmony, an eighth at a time ('.' = no chord there): what the banjo and the brass read */
const CHART = {
  A: ['Ab Ab Ab .', 'Eb7 Eb7 Eb7 Eb7', 'Ab Ab Ab .', 'Eb7 Eb7 Eb7 Eb7', 'Fb Fb . .', 'Fb Fb . .', '. . . .', '. . . .',
      'Do Do Do Do', 'Ab Ab Ab Ab', 'Fb Fb Ab Ab', 'Ab Eb7 Ab .', 'Do Do Do Do', 'Ab Ab Ab Ab', 'Fb Fb Ab Ab', 'Ab Eb7 Ab .'],
  B: ['Eb7 Eb7 Eb7 Eb7', 'Eb7 Eb7 Eb7 Eb7', 'Ab Ab Ab Ab', 'Ab Ab Ab Ao', 'Eb7 Eb7 Eb7 Eb7', 'Eb7 Eb7 Eb7 Do', 'Ab Ab Ab Ab', 'Ab Ab Ab Ao',
      'Eb7 Eb7 Eb7 Eb7', 'Eb7 Eb7 Eb7 Eb7', 'Ab Ab Ab Ab', '. . . .', '. . . .', 'Bbm Bbm Bbm Bbm', 'Bb9 Bb9 Eb7 Eb7', 'Ab Ab Ab .'],
  C: ['Ab7 Ab7 Ab7 Ab7', 'Ab7 Ab7 Ab7 Ab7', 'Db Db Db Db', 'Db Db Db .', 'Ab7 Ab7 Ab7 Ab7', 'Ab7 Ab7 Ab7 Ab7', 'Db Db Db Db', 'Db Db Db F7',
      'Bb7 Bb7 Bb7 Bb7', 'Bb7 Bb7 Bb7 Bb7', 'Ebm Ebm Ebm Ebm', 'Ebm Ebm Ebm Ebm', 'Go Go Go Go', 'Db Db Bb7 Bb7', 'Eb7 Eb7 Ab7 Ab7', 'Db Db Db .'],
  D: ['Db Db Db .', 'Db Db Bbm Do', 'Ab Ab Ab Ab', 'Ab Ab Ab .', 'Eb7 Eb7 Eb7 .', 'Eb7 Eb7 Eb7 Eb7', 'Ab Ab Ab Ab', 'Ab Ab . .',
      'Db Db Db .', 'Db Db Bbm Do', 'Ab Ab Ab Ab', 'Ab Ab Ab Ab', 'Db Db Bbo Bbo', 'Ab Ab Ab .', 'Fm6 Fm6 Eb7 Eb7', 'Ab . . .'],
};

// ---- THE FORM --------------------------------------------------------------------------------------
const INTRO = 0, A = 8, CL1 = 20, TUTTI = 24, B = 40, B9 = 56, A2 = 72, CL2 = 84, BACK = 88, C = 96, C9 = 112, D = 128, D9 = 144, STOP = 158, D2 = 160, LAST = 175, END = 178;
/* every appearance: [strain, its first bar (from 0), one past its last, the beat it starts on] */
const FORM = [['A', 0, 16, A], ['B', 0, 16, B], ['A', 0, 8, A2], ['A', 12, 16, BACK], ['C', 0, 16, C], ['D', 0, 16, D], ['D', 8, 15, D2]];
/* one hairpin for the whole band: beat → level. The parts scale it; the phrases breathe inside it */
const LEVEL = [[0, .3], [6, .42], [8, .56], [15, .62], [18, .58], [20, .4], [23.5, .72], [24, .64], [31.9, .78], [32, .72], [38, .8],
  [40, .74], [47, .78], [48, .7], [55.9, .8], [56, .8], [62, .92], [64, .6], [68, .86], [71, .8],
  [72, .46], [80, .48], [83.9, .38], [84, .38], [87.9, .8], [88, .82], [95.9, .74],
  [96, .6], [103.9, .66], [104, .62], [111.9, .7], [112, .68], [119, .78], [120, .84], [122, .74], [127, .72],
  [128, .84], [136, .8], [143.9, .86], [144, .86], [152, .82], [157.9, .92], [158, .95], [160, 1], [168, .92], [173.9, 1], [178, 1]];
const lv = b => { let i = LEVEL.findIndex(e => e[0] > b); if (i < 0) return LEVEL.at(-1)[1]; const [b0, v0] = LEVEL[i - 1], [b1, v1] = LEVEL[i]; return v0 + (v1 - v0) * (b - b0) / (b1 - b0); };
/* THE RAG: where a note falls in the bar says how hard it is struck. A tie over the beat is the accent */
const lilt = (b, d) => { const s = Math.round((b % 2) * 4) % 8, off = s % 2 === 1; return off && d >= .5 ? 1 : s % 4 === 0 ? .9 : s % 2 === 0 ? .84 : .7; };
/** a stave as it is heard: each strain laid at its beats */
const lay = (src, forms = FORM) => forms.flatMap(([k, a, z, at]) => cut(src[k], a, z).map(e => ({ ...e, b: r4(e.b + at) })));

/* the belt's velocity law has a floor (dynamics.js); the machines' has none (gain = velocity). So that one hairpin
   means the same to both, the belt is given the velocity that SOUNDS at the wanted gain */
const forGain = g => { let a = .05, z = 1; for (let i = 0; i < 24; i++){ const m = (a + z) / 2; if (velGain(m) < g) a = m; else z = m; } return a; };
// ---- THE BELT ---------------------------------------------------------------------------------------
const top = [...lay(TOP), ...D_END.map(e => ({ ...e, b: e.b + 174 })), { b: BACK, ns: ['Ab5', 'Ab4'], d: .5 }, { b: 95.5, ns: ['Ab5', 'Ab4'], d: .5 }]    // (88: the note his tie would have held over the cut · 95.5: the pickup into the trio)
  .sort((x, y) => x.b - y.b);
const chain = (ev, end, k) => ev.map((e, i) => [sh(e.n), r4((ev[i + 1]?.b ?? end) - e.b), v2(forGain(lv(e.b) * lilt(e.b, e.d) * k))]);
// the vamp: the lead climbs the chord a bar at a time, then its first syncopation
const VAMP = [[0, 'Ab4', 2], [2, 'C5', 2], [4, 'Eb5', 2], [6, 'G4', .75], [6.75, 'Bb4', .75], [7.5, 'Db5', .5]].map(([b, n, d]) => ({ b, n, d }));
const inB1 = b => b >= B && b < B9;                                                      // here the belt has only the octaves: the tune in the tops
const lead = chain([...VAMP, ...top.filter(e => !inB1(e.b) || e.ns.length > 1).map(e => ({ ...e, n: e.ns[0] }))], END, .64);
const low = top.filter(e => e.b >= TUTTI && !(e.b >= A2 && e.b < BACK) && e.ns.length > 1).map(e => ({ ...e, n: e.ns.at(-1) }));
const alto = { delay: low[0].b, notes: chain(low, END, .32) };                            // the lower octave; in the trio, the tune itself (Ab Bb C Bb)

// ---- THE PARTS ----------------------------------------------------------------------------------------
const P = { dulcimer: [], bass: [], strum: [], horns: [], marimba: [], staircase: [], kalimba: [], bells: [] };
const put = (k, b, n, v, d) => P[k].push([r4(b), typeof n === 'number' ? name(n) : sh(n), v2(v), r4(d)]);
const chord = (k, b, ns, v, d) => ns.forEach((n, i) => put(k, b, n, v * (1 - .04 * i), d));
const between = (b, ...r) => r.some(([x, y]) => b >= x && b < y);

// THE LEFT HAND: bass + grand. The grand sits out B (the band's strain) and thins to a skeleton in D
const low8 = lay(LOW), isOom = e => e.ns.length === 2 && num(e.ns[0]) - num(e.ns[1]) === 12;
for (const e of low8){ const L = lv(e.b), oom = isOom(e), down = e.b % 2 === 0;
  if (e.b === 73.5) continue;                                                            // (room for the marble's tune)
  if (oom){
    if (!between(e.b, [72, 80])) put('bass', e.b, fold(num(e.ns[1]), 36, 47), L * (down ? 1 : .86), e.d * .9);
    else if (e.b % 2 === 0) put('bass', e.b, fold(num(e.ns[1]), 36, 47), L * .8, e.d);
    if (!inB1(e.b) && !between(e.b, [B9, A2])) put('dulcimer', e.b, fold(num(e.ns[0]), 48, 59), L * (down ? .95 : .82), e.d * .9);
  } else if (between(e.b, [B, A2])) continue;
  else { const ns = [...new Set(e.ns.map(n => fold(num(n) - (e.b >= TUTTI && e.b < TUTTI + 8 ? 12 : 0), 50, 66)))].sort((x, y) => y - x);
    chord('dulcimer', e.b, between(e.b, [A, CL1], [A2, CL2]) ? ns : e.b >= D ? ns.slice(0, 1) : ns.slice(0, 2), L * .72, .36); } }
// under the reiterated chords (A, bars 9–16) the bass walks where Joplin's left hand has no octave
const WALK = [[0, 'D2'], [1, 'F2'], [2, 'Eb2'], [3, 'C2'], [4, 'Fb2'], [5, 'Eb2'], [6, 'Ab2'], [6.5, 'Eb2'], [7, 'Ab2']];
for (const at of [TUTTI, TUTTI + 8, BACK]) for (const [o, n] of WALK) put('bass', at + o, n, lv(at + o) * (o % 2 ? .82 : .95), .6);
// the climb: grand → marimba → staircase, one hand after another
for (const at of [CL1, CL2]) for (const [s, n] of CLIMB){ const b = at + s * .25, v = lv(b);
  if (!s || s === 4) put('bass', b, 'Ab2', v, 1); if (s && s < 5) put('dulcimer', b, n, v * .95, .8); else if (s > 4 && s < 9) put('marimba', b, n, v, .25); else if (s) put('staircase', b, n, v * 1.1, .25); }
// the trio's bar 13, the turning diminished figure; the last chord
[['G3', 1], ['Bb3', 2], ['Db4', 1], ['Fb4', 1], ['Db4', 1], ['Bb3', 1], ['G3', 1]].reduce((s, [n, l]) => { put('dulcimer', 120 + s * .25, n === 'Fb4' ? 'E3' : n, lv(120) * .85, l * .24); return s + l; }, 0);
put('bass', 120, 'G2', lv(120), .9); put('bass', 121, 'G2', lv(121) * .85, .9);
put('bass', 124, 'Eb2', lv(124), .5); put('bass', 125, 'Ab2', lv(125), .5);
put('bass', 174, 'Ab2', 1, .4); put('bass', 174.5, 'Eb2', .95, .4); put('bass', LAST, 'Ab2', 1, 2.8);
chord('dulcimer', 174, ['C4', 'Ab3'], .9, .4); chord('dulcimer', 174.5, ['Db4', 'G3'], .85, .4); chord('dulcimer', LAST, ['Eb4', 'C4', 'Ab3', 'Eb3', 'Ab2'], .95, 2.8);

// THE BANJO
const BJ = { Ab: 'C4 Eb4 Ab4 C5', Eb7: 'Db4 Eb4 G4 Bb4', Fb: 'B3 E4 Ab4 B4', Do: 'D4 F4 Ab4 B4', Ao: 'C4 Eb4 A4 C5', F7: 'C4 Eb4 A4 C5', Bbm: 'Db4 F4 Bb4 Db5', Bb9: 'D4 F4 Ab4 C5', Fm6: 'D4 F4 Ab4 C5', Bbo: 'D4 E4 Ab4 Bb4',
             Bb7: 'D4 F4 Ab4 Bb4', Ab7: 'C4 Eb4 Gb4 Ab4', Db: 'Db4 F4 Ab4 Db5', Ebm: 'Eb4 Gb4 Bb4 Eb5', Go: 'Db4 E4 G4 Bb4' };
const harm = {}; for (const [k, a, z, at] of FORM) CHART[k].slice(a, z).forEach((bar, i) => bar.split(' ').forEach((c, j) => { if (c !== '.') harm[at + 2 * i + j / 2] = c; }));
for (const [bs, c] of Object.entries(harm)){ const b = +bs, pah = b % 1 !== 0;
  if (b < TUTTI || between(b, [A2, BACK], [STOP, D2])) continue;
  const thin = between(b, [C, D]);                                                         // the trio: only the off-beats
  if (thin && !pah) continue;
  chord('strum', b, BJ[c].split(' '), lv(b) * (pah ? .78 : .62) * (thin ? .8 : 1), pah ? .3 : .22); }
chord('strum', 174, BJ.Ab.split(' '), .8, .3); chord('strum', 174.5, BJ.Eb7.split(' '), .8, .3); chord('strum', LAST, BJ.Ab.split(' '), .9, 2);

// THE BRASS (12 horns, Ab3 … Ab4, every semitone the strains need)
const BR = { Ab: 'Ab4 Eb4 C4', Eb7: 'G4 Db4 Bb3', Fb: 'Ab4 E4 B3', Do: 'Ab4 F4 D4', Bbm: 'F4 Db4 Bb3', Bb9: 'Ab4 F4 D4 C4', Bb7: 'Ab4 F4 D4', Bbo: 'Ab4 E4 D4', Ab7: 'Gb4 Eb4 C4', Db: 'F4 Db4 Ab3', Fm: 'F4 C4 Ab3', Ebm: 'Gb4 Eb4 Bb3', Go: 'G4 E4 Db4' };
const brass = (b, c, v, d = .3) => chord('horns', b, BR[c].split(' '), lv(b) * v, d);
const song = (at, line, v) => { let b = at; for (const [n, d] of line){ if (n !== '-') put('horns', b, n, lv(b) * v * (d >= 1 ? 1 : .85), d * .92); b += d; } };
for (const o of [16, 18]){ brass(o + .75, 'Fb', .7); put('horns', o + 1.25, 'Eb4', lv(o) * .6, .25); } put('horns', 17.75, 'Eb4', .36, .25);   // A, bars 5–6: his Fb and Eb
for (const at of [TUTTI, TUTTI + 8, BACK]){                                                 // A, bars 9–16: the four repeated chords, louder each time
  for (let i = 0; i < 4; i++) brass(at + i * .5, 'Do', .62 + .09 * i, .28);
  if (at > TUTTI) brass(at + 2, 'Ab', .85, .28); brass(at + 3.25, 'Ab', .95, .6);
  if (at > TUTTI) brass(at + 4, 'Fb', .7, .85); brass(at + 5.25, 'Ab', .9, .6);
  if (at > TUTTI){ brass(at + 6.5, 'Eb7', .75); brass(at + 7, 'Ab', .8); } }
for (const [o, c] of [[2.75, 'Eb7'], [6.75, 'Ab'], [10.75, 'Eb7'], [14.75, 'Ab']]) brass(B + o, c, .8);            // B: only the ties
song(B9, [['Db4', 1.5], ['Eb4', .5], ['G4', 1], ['Eb4', 1], ['C4', 1.5], ['D4', .25], ['Eb4', .25]], .8);             // … then a trombone under it
for (const [o, n] of [[6, 'Ab4'], [6.5, 'Ab4'], [7, 'G4'], [7.5, 'Gb4']]) put('horns', B9 + o, n, lv(B9 + o) * .95, .3);      // … into the four octaves
brass(66, 'Bbm', .55, 1.2); brass(68, 'Bb9', .85); brass(68.75, 'Bb9', .95); brass(69.25, 'Eb7', .95, .5); brass(71, 'Ab', .85);
song(C, [['C4', 1.5], ['Bb3', .5], ['C4', 1], ['Eb4', 1], ['F4', 1.5], ['Eb4', .5], ['Db4', 1], ['Ab3', .5], ['-', .5],                          // C: the trombone's own tune
         ['C4', 1.5], ['Bb3', .5], ['Eb4', 1], ['Gb4', 1], ['F4', 1.5], ['Eb4', .5], ['Db4', 1.5], ['Eb4', .5]], .82);
for (const [o, c] of [[0, 'Bb7'], [2, 'Bb7'], [4, 'Ebm'], [6, 'Ebm']]){ brass(C9 + o, c, .6, .62); brass(C9 + o + .75, c, .82, .7); }
for (const o of [0, 1]) brass(120 + o, 'Go', .8, .4);
brass(122, 'Db', .7, .6); brass(123, 'Bb7', .65, .8); brass(124, 'Eb7', .7, .6); brass(125, 'Ab7', .7, .8); brass(126, 'Db', .75, .4); brass(127, 'Db', .9, .4);
const shout = (at, v) => {                                                                // D, two bars at a time: the tune's own rhythm
  for (let i = 0; i < 4; i++) if (at === D2 || i % 2 === 0) brass(at + i * .5, i === 3 ? 'Fm' : 'Db', v * (i % 2 ? .78 : .95), .28); if (at === D2) brass(at + 2, 'Db', v * .85); brass(at + 2.75, 'Fm', v, .6); };                                                          // (his C over the bar's middle belongs to the B flat minor after it)
shout(D, .85); brass(132.75, 'Ab', .85, 1.1); brass(135.25, 'Ab', .8, .5); brass(136.75, 'Eb7', .85, 1.1); brass(139.25, 'Eb7', .8, .5); brass(141.25, 'Ab', .85, .5);
shout(D9, .9); brass(149.25, 'Ab', .85, .5); brass(151.25, 'Ab', .85, .5);
const turn = (at, v) => { if (at > D2){ brass(at, 'Db', v * .85); brass(at + .5, 'Db', v * .85); } brass(at + 1, 'Bbo', v * .9, .5); brass(at + 1.75, 'Ab', v, .7); brass(at + 3.25, 'Ab', v * .9, .4); brass(at + 4, 'Do', v * .9); if (at > D2) brass(at + 4.5, 'Do', v * .9); brass(at + 5.25, 'Eb7', v, .5); };
turn(152, .85); for (let i = 1; i < 4; i++) put('horns', STOP + i * .5, 'Eb4', .95, .3); brass(STOP, 'Ab', .85);
shout(D2, 1); for (const o of [4, 4.5, 5.25, 6.5, 7.25]) brass(D2 + o, 'Ab', .92, .3); turn(168, 1);
brass(174, 'Ab', .95); brass(174.5, 'Eb7', .95); brass(LAST, 'Ab', 1, 2.2);

// THE MARIMBA: B's figuration as written; rolls under the trio; sixteenths in D
for (const e of top.filter(e => between(e.b, [B, B9 + 8], [70, 71]))) put('marimba', e.b, e.ns.at(-1), lv(e.b) * (e.ns.length > 1 ? .95 : .82), .22);
for (const [b, n, m] of [[96, 'Gb4', 'C4'], [98, 'Gb4', 'C4'], [104, 'Gb4', 'C4'], [106, 'Gb4', 'C4'], [112, 'Ab4', 'D4'], [114, 'Ab4', 'D4'], [116, 'Gb4', 'Eb4'], [118, 'Gb4', 'Eb4']]) chord('marimba', b, [n, m], lv(b) * .5, 1.75);
for (const e of top.filter(e => between(e.b, [100, 104], [108, 112]))) put('marimba', e.b, e.ns.at(-1), lv(e.b) * .72, .22);
const FIG = { Db: 'Ab4 Db5 F5 Db5', DbC: 'Ab4 Db5 F5 Ab4', Bbm: 'Bb4 Db5 F5 D5', Bbo: 'Bb4 D5 E5 D5', Fm6: 'Ab4 C5 F5 C5', Ab: 'Ab4 C5 Eb5 C5', Eb7: 'G4 Bb4 Db5 Bb4' };
const figure = (b, c, v) => FIG[c].split(' ').forEach((n, i) => put('marimba', b + i * .25, n, lv(b) * v * (i ? .78 : .95), .22));
for (const at of [D, D9, D2]){ figure(at, 'Db', .75); figure(at + 1, 'DbC', .75); figure(at + 2, 'Db', .75); figure(at + 3, 'Bbm', .75);
  for (let i = 4; i < 8; i++) figure(at + i, 'Ab', .75); }
for (let i = 0; i < 4; i++) figure(D + 8 + i, 'Eb7', .75); for (let i = 0; i < 4; i++) figure(D + 12 + i, 'Ab', .8);
for (const at of [D9 + 8, D2 + 8]) ['Db', 'Bbo', 'Ab', 'Ab', 'Fm6', 'Eb7'].forEach((c, i) => figure(at + i, c, .75));
chord('marimba', LAST, ['Eb5', 'C5', 'Ab4', 'Eb4'], .8, 2);

// THE STAIRCASE: after the climb it waits for the end, then runs up and down over everybody
const OBB = ['Db6 F6 Ab6 F6 Db6 F6 Ab6 F6', 'Ab6 F6 Db6 F6 Bb5 Db6 F6 Ab6', 'Ab6 Eb6 C6 Eb6 Ab6 Eb6 C6 Eb6', 'C6 Eb6 F6 Eb6 C6 Eb6 Ab6:2',
             'Ab6 F6 Db6 F6 Ab6 E6 Bb5 E6', 'Eb6 C6 Ab5 C6 Eb6 Ab6 C6 Ab5', 'Ab6 F6 C6 Ab5 Bb5 Db6 Eb6 G6', 'Ab6:2 G6:2 Ab6:4'];
for (const e of RH(OBB)) put('staircase', D2 + e.b, e.ns[0], (e.b % 1 === 0 ? .9 : .72), .25);

// RAIN: the kalimba, drops off the fire escapes (chord tones, never on the beat); the band has to stop for it to be heard
const drip = (at, s, v) => s.split(' ').forEach((t, i) => { if (t !== '-') put('kalimba', at + i * .25, t, v * (i % 3 ? .8 : 1), 1); });
drip(0, '- - - Eb6 - - C6 - - Ab5 - - - Eb6 - - - C6 - - Eb5 - - C6 - G5 - - Db6 - Bb5 -', .5);
drip(A2, '- - - - - - - C6 - - - Bb5 - - - - - - - - - Ab5 - - - - - - - - Db6 - - - - - - - - Ab5 - - - - - - - -', .42);
drip(C + 14, '- - - - F5 - - -', .4);
drip(D2 + 16, '- - - Eb6 - - C6 - -', .42);

// THE TOWN CLOCK: strokes in the introduction, then the marble's tune, then one stroke to end on
put('bells', 0, 'Ab4', .42, 2); put('bells', 2, 'Ab4', .38, 2);
[['Eb5', 1.5], ['Ab5', .5], ['G5', 1], ['Eb5', 1], ['F5', 3], ['C5', 1]].reduce((b, [n, d]) => { put('bells', b, n, .62, d); return b + d; }, A2);
put('bells', D, 'Ab4', .55, 4); put('bells', D2, 'Ab4', .7, 4); put('bells', 177, 'Ab4', .42, 3);

// THE VAMP (bars 1–4): bass, then the grand's off-beats, then the pickup E flat
for (const [b, n] of [[2, 'Ab2'], [3, 'Eb2'], [4, 'Ab2'], [5, 'A2'], [6, 'Bb2'], [7, 'Eb2'], [7.5, 'Eb2']]) put('bass', b, n, lv(b) * 1.1, .7);
for (const [b, ...ns] of [[4.5, 'C4', 'Ab3', 'Eb3'], [5.5, 'C4', 'A3', 'Eb3'], [6.5, 'Db4', 'G3', 'Eb3'], [7.5, 'Eb3']]) chord('dulcimer', b, ns, lv(b), .36);

// ---- DRUMS: brushes ----------------------------------------------------------------------------------
const K = {}; const hit = (l, b, v, ...c) => (K[l] ||= []).push([r4(b), v2(v), ...c]);
// a train, far off, crossing the top of the street: wheels over a joint, twice a bar
for (let b = 0; b < 8; b++){ const v = .1 + .2 * Math.sin(Math.PI * (b + 1) / 9); hit('floorHigh', b, v); hit('floorHigh', b + .25, v * .7); }
for (let i = 0; i < 32; i++) hit('hat', i * .25, [.16, .08, .12, .1][i % 4] * (1 + i / 64));
const brush = (a, z, v, o = {}) => { for (let b = a; b < z; b++){ const L = lv(b) * v;
  hit('kick', b, L * (b % 2 ? .5 : .66)); hit('snare', b + .5, L * (o.back ?? .4));
  if (o.ghost) hit('snare', b + (b % 2 ? .25 : .75), L * .2);
  for (const s of [0, .25, .5, .75]) hit(o.lane || 'hat', b + s, L * (s === .5 ? .9 : s ? .6 : .75)); } };
for (let b = A; b < CL1; b++){ hit('kick', b, lv(b) * (b % 2 ? .3 : .42)); hit('snare', b + .5, lv(b) * .2); hit('hat', b + .75, lv(b) * .2); }
brush(TUTTI, 38, .85, { ghost: true }); brush(B, B9, .9, { ghost: true }); brush(B9, B9 + 6, 1, { ghost: true, back: .5 });
brush(66, 70, .8); brush(BACK, C - 1, .9, { ghost: true }); brush(C, C9, .7, { lane: 'ride', back: .28 }); brush(C9, 120, .85, { lane: 'ride', back: .34 }); brush(122, 126, .8, { lane: 'ride', back: .34 });
brush(D, D9, .95, { ghost: true, back: .55 }); brush(D9, STOP, 1, { ghost: true, back: .6 }); brush(D2, 174, 1, { ghost: true, back: .74 });
// the ties, the breaks, the stops
for (const [b, v] of [[42.75, .5], [46.75, .5], [50.75, .5], [54.75, .5], [130.75, .6], [146.75, .62], [162.75, .75], [169.75, .7], [173.25, .75]]) hit('snare', b, v);
for (const [b, v] of [[62, .8], [62.5, .7], [63, .75], [63.5, .85], [120, .62], [120.5, .56], [121, .5], [121.5, .5], [STOP, .8], [STOP + .5, .85], [STOP + 1, .9], [STOP + 1.5, 1], [174, .9], [174.5, .9]]){ hit('snare', b, v * .8); hit('kick', b, v); }
['tomHigh', 'tomHigh', 'tomHiMid', 'tomMid', 'tomLow', 'tomLow', 'floorHigh'].forEach((l, i) => hit(l, 64.25 + i * .25, .34 + .03 * i));   // under his lone F major run
for (let i = 0; i < 8; i++) hit('snare', CL1 + 2 + i * .25, .06 + .035 * i);
for (let i = 0; i < 8; i++) hit('snare', CL2 + 2 + i * .25, .06 + .045 * i);
for (let i = 0; i < 4; i++) hit('snare', 39 + i * .25, .2 + .06 * i); for (let i = 0; i < 4; i++) hit('snare', 127 + i * .25, .24 + .09 * i);
for (const [l, b, v, ...c] of [['splash', TUTTI, .5], ['crash', B, .5], ['splash', B9, .5], ['splash', BACK, .6], ['ride', C, .4], ['splash', C9, .4], ['crash', D, .72], ['splash', 136, .4], ['crash', D9, .66], ['crash', D2, .95], ['splash', 164, .6], ['crash', 168, .7], ['crash', LAST, .95], ['splash', LAST, .6]]) hit(l, b, v, ...c);
hit('kick', LAST, 1); hit('snare', LAST, .8);
for (let b = D2; b < 174; b++) hit('clap', b + .5, .5);                                     // somebody at a window

// one strike per note per instant (the louder), in order
const tidy = (l, id) => { const m = new Map(); for (const e of l){ const k = id(e), o = m.get(k); if (!o || (o[2] ?? o[1]) < (e[2] ?? e[1])) m.set(k, e); } return [...m.values()].sort((a, b) => a[0] - b[0]); };
for (const k in P) P[k] = tidy(P[k], e => e[0] + e[1]);
for (const k in K){ const m = new Map(); for (const e of K[k]) if (!m.has(e[0]) || m.get(e[0])[1] < e[1]) m.set(e[0], e); K[k] = [...m.values()].sort((a, b) => a[0] - b[0]); }

/* THE TWO HANDS, for the street (src/rooms/nightstreet.js): the right hand's top line and its climb (which carries its own
   height, 0..1), the left hand's octaves (oom) and chords (pah). [beat, midi, velocity, length, height | chord?] */
const HANDS = { right: [], left: [] };
{ let b = 0; for (const [n, d, v] of lead){ if (!between(b, [CL1 - .1, TUTTI - .1], [CL2 - .1, BACK - .1])) HANDS.right.push([r4(b), num(n), v2(v), Math.min(d, 2)]); b += d; }
  for (const at of [CL1, CL2]) CLIMB.forEach(([s, n], i) => HANDS.right.push([at + s * .25, num(n), v2(lv(at + s * .25)), .5, r4(i / 15)]));
  for (const e of low8) if (e.b < 174) HANDS.left.push([e.b, isOom(e) ? num(e.ns[1]) : num(e.ns.at(-1)), v2(lv(e.b)), e.d, isOom(e) ? 0 : 1]);
  for (const [b, n, v, d] of P.bass) if (b < A || b >= 174) HANDS.left.push([b, num(n), v, d, 0]);
  for (const b of [4.5, 5.5, 6.5]) HANDS.left.push([b, 55, .5, .4, 1]);
  HANDS.left.push([175.5, 56, .8, 2, 1]); }

export default {
  label: 'Maple Leaf Rag', sub: 'Scott Joplin, 1899 · midnight, after rain',
  bpm: 96, barBeats: 2,
  scale: ['G#', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'A'],
  room: 'nightstreet',
  album: { n: 5, note: 'G#4' },
  mix: {                                                 // the grand and the belt lead; the brass is behind the tune except where it has one
    dulcimer: [[0, 1], [TUTTI, .8], [A2, 1], [BACK, .74], [C, .85], [C9, .75], [D, .74]],
    bass: [[0, .85], [TUTTI, .75], [A2, .8], [BACK, .72], [D, .56], [LAST, .75]],
    strum: [[0, .7], [B, .78], [C, .85], [D, .72]],
    horns: [[0, .9], [TUTTI, .68], [B, .88], [B9, .7], [BACK, .58], [C, .78], [C9, .64], [D, .64], [D2, .64], [LAST, .5]],
    marimba: [[0, .85], [B, .46], [B9, .5], [A2, .85], [C, .75], [D, .55]],
    staircase: [[0, .75], [D2, .45]],
    kalimba: [[0, .5], [A2, .8]],
    bells: [[0, .75], [A2, .62], [D, .9], [LAST, .8]],
  },
  master: { near: .25, trim: .6, fade: 1.4, gain: [[0, 1], [A, 0], [TUTTI - .1, 0], [TUTTI, -1.2], [B, -1.8], [A2 - .1, -1.8], [A2, -.6], [BACK - .1, -.6], [BACK, -1.2], [D - .1, -1.2], [D, -.7], [STOP, -.7], [D2, -.7], [END, -.4]] },
  film: [],
  // the stage, by hand: a clear lane of wet asphalt down the middle for the belt and the marble; the band on both pavements
  stage: {
    belt: [0, -8, 0], bells: [19, -25, -.25, 6], staircase: [-22, -24, .3, 6], horns: [-28, -9, .55, 1.5], drums: [26, -8, -.45, 5.5],
    bass: [24, 9, -.6], dulcimer: [-22, 8, .5], marimba: [-28, 23, .75], strum: [27, 23, -.55], kalimba: [15.5, 20, -.3],
  },
  /* for the room: what the street can be played by (beats) */
  world: {
    hands: HANDS, agree: [STOP, D2], agreeOn: [STOP, STOP + .5, STOP + 1, STOP + 1.5], last: LAST, end: END,          // the two hands; where the two cities agree
    tune: P.bells.filter(e => e[0] >= A2 && e[0] < A2 + 8).map(e => [e[0], num(e[1].replace('stab:', '')), e[3]]),
    awake: [[0, .1], [A, .14], [TUTTI, .3], [B, .38], [A2 - .1, .45], [A2, .2], [BACK, .4], [C, .34], [D, .55], [D2 - .1, .65], [D2, .95], [END, .95]],     // how much of the town is up
    strains: [[INTRO, 'intro'], [A, 'A'], [B, 'B'], [A2, 'A2'], [C, 'C'], [D, 'D'], [D2, 'D2'], [LAST, 'out']],
    train: [[INTRO, 8], [B, 8], [C, 8], [D2, 8]],                                              // [beat, how long it takes to pass]; the first is heard (floor tom)
    climb: [[CL1, 4], [CL2, 4]],                                                               // low to high, five octaves in sixteenths
    clock: P.bells.map(e => [e[0], e[1]]),                                                     // the town clock's strokes
    rain: [[0, .8], [A, .6], [TUTTI, .3], [B, .25], [A2, .9], [CL2, .8], [BACK, .3], [C, .35], [D, .15], [D2, .1], [LAST, .3], [END, .8]],
    windows: LEVEL, stops: [62, 62.5, 63, 63.5, 120, 120.5, 121, 121.5, STOP, STOP + .5, STOP + 1, STOP + 1.5, 174, 174.5, LAST],
    harmony: Object.entries(harm).map(([b, c]) => [+b, c]).sort((a, b) => a[0] - b[0]),
  },
  melody: lead, alto, parts: P, drums: K,
};
export const _form = { INTRO, A, CL1, TUTTI, B, B9, A2, TUNE: A2, CL2, BACK, C, C9, D, D9, STOP, D2, LAST, END, LEVEL, FORM };
