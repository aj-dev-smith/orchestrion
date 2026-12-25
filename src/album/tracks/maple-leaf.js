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
const between = (b, ...r) => r.some(([x, y]) => b >= x && b < y);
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
const LEVEL = [[0, .3], [6, .42], [8, .56], [15, .62], [18, .58], [20, .38], [23.5, .62], [24, .72], [31.9, .8], [32, .74], [38, .8],
  [40, .68], [47, .73], [48, .64], [55.9, .76], [56, .66], [62, .8], [64, .56], [68, .86], [71, .78],
  [72, .5], [76, .43], [80, .47], [83.9, .36], [84, .36], [87.9, .66], [88, .9], [95.9, .68],
  [96, .56], [103.9, .56], [104, .46], [111.9, .5], [112, .52], [119, .72], [120, .8], [122, .7], [127, .7],
  [128, .92], [136, .84], [143.9, .84], [144, .84], [152, .8], [157.9, .94], [158, .95], [160, 1], [168, .92], [173.9, 1], [178, 1]];
const lv = b => { let i = LEVEL.findIndex(e => e[0] > b); if (i < 0) return LEVEL.at(-1)[1]; const [b0, v0] = LEVEL[i - 1], [b1, v1] = LEVEL[i]; return v0 + (v1 - v0) * (b - b0) / (b1 - b0); };
/* THE RAG: where a note falls in the bar says how hard it is struck. A tie over the beat is the accent */
const place = (b, d) => { const s = Math.round((b % 2) * 4) % 8, off = s % 2 === 1; return off && d >= .5 ? 1 : s % 4 === 0 ? .9 : s % 2 === 0 ? .84 : .7; };
/* … and where it falls in its phrase: the top of every two bars leans out, the note before a rest lets go, and two bars said
   twice are softer the second time */
const ECHO = [[76, 80], [104, 108], [48, 52]];
/** a stave as it is heard: each strain laid at its beats */
const lay = (src, forms = FORM) => forms.flatMap(([k, a, z, at]) => cut(src[k], a, z).map(e => ({ ...e, b: r4(e.b + at) })));

/* the belt's velocity law has a floor (dynamics.js); the machines' has none (gain = velocity). So that one hairpin
   means the same to both, the belt is given the velocity that SOUNDS at the wanted gain */
const forGain = g => { let a = .05, z = 1; for (let i = 0; i < 24; i++){ const m = (a + z) / 2; if (velGain(m) < g) a = m; else z = m; } return a; };
// ---- THE BELT ---------------------------------------------------------------------------------------
const top = [...lay(TOP), ...D_END.map(e => ({ ...e, b: e.b + 174 })), { b: BACK, ns: ['Ab5', 'Ab4'], d: .5 }, { b: 95.5, ns: ['Ab5', 'Ab4'], d: .5 }]    // (88: the note his tie would have held over the cut · 95.5: the pickup into the trio)
  .sort((x, y) => x.b - y.b);
const crest = new Map(); for (const e of top){ const u = Math.floor(e.b / 4), k = num(e.ns[0]); if (!(crest.get(u)?.[0] >= k)) crest.set(u, [k, e.b]); }
const phrase = (b, gap) => (crest.get(Math.floor(b / 4))?.[1] === b ? 1.08 : 1) * (gap ? .88 : 1) * (between(b, ...ECHO) ? .88 : 1);
/* the trio's top note is a pedal (A flat, B flat); the tune is the line inside it, and the belt's second voice has that */
const PEDAL = [[96, 100], [104, 108], [112, 116]];
/* the four stops go round the phrase as the last chord does: each hit is louder than the one before, into the peak */
const HITS = [[.45, .20], [.55, .26], [.68, .34], [.85, .45]], hitOf = b => between(b, [STOP, D2]) ? HITS[Math.floor((b - STOP) * 2)] : null;
const chain = (ev, end, k, voice) => ev.map((e, i) => [sh(e.n), r4((ev[i + 1]?.b ?? end) - e.b), v2(hitOf(e.b) ? hitOf(e.b)[voice] : e.b >= LAST ? k(e.b) : forGain(Math.min(1, lv(e.b) * place(e.b, e.d) * phrase(e.b, ev[i + 1] && ev[i + 1].b - e.b - e.d > .2) * k(e.b))))]);
const at_ = (l, b) => { let v = l[0][1]; for (const [x, y] of l) if (b >= x) v = y; return v; };
const LEAD = [[0, .8], [A, .92], [TUTTI, .76], [TUTTI + 8, .9], [B, .98], [B9, .78], [A2, .86], [BACK, .9], [C, .78], [C9, .74], [D, .8], [D9, .82], [D2, .96], [LAST, 1]], UNDER = [[0, .34], [C, .36], [C9, .38], [D, .36], [D2, .46], [LAST, .72]];
// the vamp: the lead climbs the chord a bar at a time, then its first syncopation
const VAMP = [[0, 'Ab4', 2], [2, 'C5', 2], [4, 'Eb5', 2], [6, 'G4', .75], [6.75, 'Bb4', .75], [7.5, 'Db5', .5]].map(([b, n, d]) => ({ b, n, d }));
const inB1 = b => b >= B && b < B9;                                                      // here the belt has only the octaves: the tune in the tops
const lead = chain([...VAMP, ...top.filter(e => !inB1(e.b) || e.ns.length > 1).map(e => ({ ...e, n: e.ns[0] }))], END, b => between(b, ...PEDAL) ? .46 : at_(LEAD, b), 0);
const low = top.filter(e => e.b >= TUTTI && !(e.b >= A2 && e.b < BACK) && e.ns.length > 1).map(e => ({ ...e, n: e.ns.at(-1) }));
const alto = { delay: low[0].b, notes: chain(low, END, b => between(b, ...PEDAL) ? 1 : at_(UNDER, b), 1) };                            // the lower octave; in the trio, the tune itself (Ab Bb C Bb)

// ---- THE PARTS ----------------------------------------------------------------------------------------
const P = { dulcimer: [], bass: [], strum: [], horns: [], marimba: [], staircase: [], kalimba: [], bells: [] };
const put = (k, b, n, v, d) => P[k].push([r4(b), typeof n === 'number' ? name(n) : sh(n), v2(v), r4(d)]);
const chord = (k, b, ns, v, d) => ns.forEach((n, i) => put(k, b, n, v * (1 - .04 * i), d));

// THE LEFT HAND: bass + grand. The grand sits out B (the band's strain) and thins to a skeleton in D
const low8 = lay(LOW), isOom = e => e.ns.length === 2 && num(e.ns[0]) - num(e.ns[1]) === 12, short = (b, d, s) => between(b, [STOP, D2]) ? s : d;      // (at the stops everybody lets go)
for (const e of low8){ const L = lv(e.b), oom = isOom(e), down = e.b % 2 === 0;
  if (e.b === 73.5) continue;                                                            // (room for the marble's tune)
  if (oom){
    if (!between(e.b, [72, 80])) put('bass', e.b, fold(num(e.ns[1]), 36, 47), L * (e.b === STOP ? .66 : down ? 1 : .86), short(e.b, e.d * .9, .25));
    else if (e.b % 2 === 0) put('bass', e.b, fold(num(e.ns[1]), 36, 47), L * .8, e.d);
    if (!inB1(e.b) && !between(e.b, [B9, A2])) put('dulcimer', e.b, fold(num(e.ns[0]), 48, 59), L * (down ? .95 : .82), short(e.b, e.d * .9, .2));
  } else if (between(e.b, [B, A2])) continue;
  else { const ns = [...new Set(e.ns.map(n => fold(num(n) - (e.b >= TUTTI && e.b < TUTTI + 8 ? 12 : 0), 50, 66)))].sort((x, y) => y - x);
    chord('dulcimer', e.b, between(e.b, [A, CL1], [A2, CL2]) ? ns : e.b >= D ? ns.slice(0, 1) : ns.slice(0, 2), L * .72, short(e.b, .36, .2)); } }
// under the reiterated chords (A, bars 9–16) the bass walks where Joplin's left hand has no octave
const WALK = [[0, 'D2'], [1, 'F2'], [2, 'Eb2'], [3, 'C2'], [4, 'Fb2'], [5, 'Eb2'], [6, 'Ab2'], [6.5, 'Eb2'], [7, 'Ab2']];
for (const at of [TUTTI, TUTTI + 8, BACK]) for (const [o, n] of WALK) put('bass', at + o, n, lv(at + o) * (o % 2 ? .82 : .95), .6);
// the climb: grand → marimba → staircase, one hand after another, and every rung louder than the last (the marimba is much the strongest of the three: it is held back)
for (const at of [CL1, CL2]) for (const [s, n] of CLIMB){ const b = at + s * .25, v = lv(b);
  if (!s || s === 4) put('bass', b, 'Ab2', v, 1); if (s && s < 5) put('dulcimer', b, n, v * 1.4, .8); else if (s > 4 && s < 9) put('marimba', b, n, v * (.45 + .07 * (s - 5)), .25); else if (s) put('staircase', b, n, v * 1.1, .25); }
// the trio's bar 13, the turning diminished figure; the last chord
[['G3', 1], ['Bb3', 2], ['Db4', 1], ['Fb4', 1], ['Db4', 1], ['Bb3', 1], ['G3', 1]].reduce((s, [n, l]) => { put('dulcimer', 120 + s * .25, n === 'Fb4' ? 'E3' : n, lv(120) * .85, l * .24); return s + l; }, 0);
put('bass', 120, 'G2', lv(120), .9); put('bass', 121, 'G2', lv(121) * .85, .9);
put('bass', 124, 'Eb2', lv(124), .5); put('bass', 125, 'Ab2', lv(125), .5);
put('bass', 174, 'Ab2', 1, .4); put('bass', 174.5, 'Eb2', .95, .4); put('bass', LAST, 'Ab2', 1, 2.8);
chord('dulcimer', 174, ['C4', 'Ab3'], .9, .4); chord('dulcimer', 174.5, ['Db4', 'G3'], .85, .4); chord('dulcimer', LAST, ['Eb4', 'C4', 'Ab3', 'Eb3', 'Ab2'], .95, 2.8);

// THE BANJO
const BJ = { Ab: 'C4 Eb4 Ab4 C5', Eb7: 'Db4 Eb4 G4 Bb4', Fb: 'B3 E4 Ab4 B4', Do: 'D4 F4 Ab4 B4', Ao: 'C4 Eb4 A4 C5', F7: 'C4 Eb4 A4 C5', Bbm: 'Db4 F4 Bb4 Db5', Bb9: 'D4 F4 Ab4 C5', Fm6: 'D4 F4 Ab4 C5', Bbo: 'D4 E4 Ab4 Bb4',
             Bb7: 'D4 F4 Ab4 Bb4', Ab7: 'C4 Eb4 Gb4', Db: 'Db4 F4 Ab4 Db5', Ebm: 'Eb4 Gb4 Bb4 Eb5', Go: 'Db4 E4 G4 Bb4' };
const harm = {}; for (const [k, a, z, at] of FORM) CHART[k].slice(a, z).forEach((bar, i) => bar.split(' ').forEach((c, j) => { if (c !== '.') harm[at + 2 * i + j / 2] = c; }));
for (const [bs, c] of Object.entries(harm)){ const b = +bs, pah = b % 1 !== 0;
  if (b < TUTTI || between(b, [A2, BACK], [C, C9], [STOP, D2])) continue;                  // (it rests through the trio's first half: its return at 112 is an entrance)
  const thin = between(b, [TUTTI, B], [BACK, D9]);                                         // the off-beats only; in full where it is the news: B, and D from its second half
  if ((thin && !pah) || between(b, [TUTTI, TUTTI + 2])) continue;                          // (and out of the way of the first four chords)
  chord('strum', b, BJ[c].split(' '), lv(b) * (thin ? 1 : pah ? .78 : .62), pah ? .3 : .22); }
chord('strum', 174, BJ.Ab.split(' '), .8, .3); chord('strum', 174.5, BJ.Eb7.split(' '), .8, .3); chord('strum', LAST, BJ.Ab.split(' '), .9, 2);

// THE BRASS (12 horns, Ab3 … Ab4, every semitone the strains need)
const BR = { Ab: 'Ab4 Eb4 C4', Eb7: 'G4 Db4 Bb3', Fb: 'Ab4 E4 B3', Do: 'Ab4 F4 D4', Bbm: 'F4 Db4 Bb3', Bb9: 'Ab4 F4 D4 C4', Bb7: 'Ab4 F4 D4', Bbo: 'Ab4 E4 D4', Ab7: 'Gb4 Eb4 C4', Db: 'F4 Db4 Ab3', Fm: 'F4 C4 Ab3', Ebm: 'Gb4 Eb4 Bb3', Go: 'G4 E4 Db4' };
const brass = (b, c, v, d = .3, drop = 0) => chord('horns', b, BR[c].split(' ').slice(drop), lv(b) * v, d);
const song = (at, line, v) => { let b = at; for (const [n, d] of line){ if (n !== '-') put('horns', b, n, lv(b) * v * (d >= 1 ? 1 : .85), d * .92); b += d; } };
for (const o of [16, 18]){ brass(o + .75, 'Fb', .7); put('horns', o + 1.25, 'Eb4', lv(o) * .6, .25); } put('horns', 17.75, 'Eb4', .36, .25);   // A, bars 5–6: his Fb and Eb
for (const at of [TUTTI, TUTTI + 8, BACK]){                                                 // A, bars 9–16: the four repeated chords, louder each time
  const o = at > TUTTI ? 1 : 0;                                                            // (the second time the tune is down in the brass's own octave: they leave it its A flat)
  for (let i = 0; i < 4; i++) brass(at + i * .5, 'Do', .62 + .09 * i, .28, o);
  if (o) brass(at + 2, 'Ab', .85, .28, o); brass(at + 3.25, 'Ab', .95, .6, o);
  if (o) brass(at + 4, 'Fb', .7, .85, o); brass(at + 5.25, 'Ab', .9, .6, o);
  if (o){ brass(at + 6.5, 'Eb7', .75, .3, o); brass(at + 7, 'Ab', .8, .3, o); } }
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
shout(D, .85); brass(132.75, 'Ab', .85, 1.1); brass(135.25, 'Ab', .8, .22); brass(136.75, 'Eb7', .85, .7); brass(139.25, 'Eb7', .8, .5); brass(141.25, 'Ab', .85, .5);
shout(D9, .9); brass(149.25, 'Ab', .85, .5); brass(151.25, 'Ab', .85, .5);
const turn = (at, v) => { if (at > D2){ brass(at, 'Db', v * .85); brass(at + .5, 'Db', v * .85); } brass(at + 1, 'Bbo', v * .9, .5); brass(at + 1.75, 'Ab', v, .7); brass(at + 3.25, 'Ab', v * .9, .4); brass(at + 4, 'Do', v * .9); if (at > D2) brass(at + 4.5, 'Do', v * .9); brass(at + 5.25, 'Eb7', v, .5); };
turn(152, .85); for (let i = 1; i < 4; i++) put('horns', STOP + i * .5, 'Eb4', lv(STOP) * (.7 + .1 * i), .18); brass(STOP, 'Ab', .7, .18);
shout(D2, 1); for (const o of [4, 4.5, 5.25, 6.5, 7.25]) brass(D2 + o, 'Ab', .92, .3); turn(168, 1);
brass(174, 'Ab', .95); brass(174.5, 'Eb7', .95); brass(LAST, 'Ab', 1, .9);

// THE MARIMBA: B's figuration as written; rolls under the trio; sixteenths in D
for (const e of top.filter(e => between(e.b, [B, B9 + 8], [70, 71]))) put('marimba', e.b, e.ns.at(-1), lv(e.b) * (e.ns.length > 1 ? .95 : inB1(e.b) ? .55 : .82), .22);
for (const [b, n, m] of [[96, 'Gb4', 'C4'], [98, 'Gb4', 'C4'], [104, 'Gb4', 'C4'], [106, 'Gb4', 'C4'], [112, 'Ab4', 'D4'], [114, 'Ab4', 'D4'], [116, 'Gb4', 'Eb4'], [118, 'Gb4', 'Eb4']]) chord('marimba', b, [n, m], lv(b) * .5, 1.75);
for (const e of top.filter(e => between(e.b, [100, 104], [108, 112]))) put('marimba', e.b, e.ns.at(-1), lv(e.b) * .5, .22);
const FIG = { Db: 'Ab4 Db5 F5 Db5', DbC: 'Ab4 Db5 F5 Ab4', Bbm: 'Bb4 Db5 F5 D5', Bbo: 'Bb4 D5 E5 D5', Fm6: 'Ab4 C5 F5 C5', Ab: 'Ab4 C5 Eb5 C5', Eb7: 'G4 Bb4 Db5 Bb4' };
const figure = (b, c, v) => FIG[c].split(' ').forEach((n, i) => put('marimba', b + i * .25, n, lv(b) * v * (i ? .78 : .95), .22));
// D: the brass and the tune have it to themselves for four bars; then sixteenths. D9: all of it. D2: only off-beat pairs while the staircase answers
for (let i = 0; i < 4; i++) figure(D + 8 + i, 'Eb7', .7); for (let i = 0; i < 4; i++) figure(D + 12 + i, 'Ab', .78);
for (const [i, c] of ['Db', 'DbC', 'Db', 'Bbm', 'Ab', 'Ab', 'Ab', 'Ab', 'Db', 'Bbo', 'Ab', 'Ab', 'Fm6', 'Eb7'].entries()) figure(D9 + i, c, .78);
for (const [i, c] of ['Db', 'Db', 'Db', 'DbC', 'Ab', 'Ab', 'Ab', 'Ab', 'Db', 'Bbo', 'Ab', 'Ab', 'Fm6', 'Eb7'].entries()) chord('marimba', D2 + i + .5, [FIG[c].split(' ')[2], FIG[c].split(' ')[0]], lv(D2 + i) * .72, .22);
chord('marimba', LAST, ['Eb5', 'C5', 'Ab4', 'Eb4'], .42, 1.2);

// THE STAIRCASE: after the climb it waits for the end, and then it is the ANSWER: his tune an octave up in the bars he states
// it, silence where he ties (167.75, 169.75, 171.75: they are the rag), and a run down the steps in the gaps he leaves (a marble falls downstairs)
const OBB = ['Ab6:2 F6:2 Ab6:2 F6:2', '-:5 Ab6 F6 D6', 'Ab6:2 F6:2 Eb6 C6 Ab5 -', '- Ab6 F6 Eb6 C6 Bb5 Ab5 -',
             '-:4 E6 D6 Bb5 -', '-:3 Eb6 C6 Bb5 Ab5 -', '- F6 D6 C6 Db6 Eb6 Db6 Bb5', 'Ab6:2 Eb6:2 Ab6:4'];
for (const e of RH(OBB)) put('staircase', D2 + e.b, e.ns[0], (e.d >= .5 ? .95 : .8), .25);

// RAIN: the kalimba, drops off the fire escapes (chord tones, never on the beat); the band has to stop for it to be heard
const drip = (at, s, v) => s.split(' ').forEach((t, i) => { if (t !== '-') put('kalimba', at + i * .25, t, v * (i % 3 ? .8 : 1), 1); });
drip(0, '- - - Eb6 - - C6 - - Ab5 - - - Eb6 - - - C6 - - Eb5 - - C6 - G5 - - Db6 - Bb5 -', .5);
drip(A2, '- - - - - - - C6 - - - Bb5 - - - - - - - - - Ab5 - - - - - - - - Db6 - - - - - - - - Ab5 - - - - - - - -', .42);
drip(C + 14, '- - - - F5 - - -', .4);
drip(D2 + 16, '- - - Eb6 - - C6 - -', .42);

// THE TOWN CLOCK: strokes in the introduction, then the marble's tune, then one stroke to end on
put('bells', 0, 'Ab4', .42, 2); put('bells', 2, 'Ab4', .38, 2);
// (a bell has no damper: the last note, C, is only touched, and a drop off the fire escape says it with it, so that it is gone before Joplin's C flat)
[['Eb5', 1.5, .55], ['Ab5', .5, .62], ['G5', 1, .55], ['Eb5', 1, .5], ['F5', 3, .5], ['C5', 1, .25]].reduce((b, [n, d, v]) => { put('bells', b, n, v, d); return b + d; }, A2);
put('kalimba', A2 + 7, 'C6', .7, 1);
put('bells', D, 'Ab4', 1, 4); put('bells', D2, 'Ab4', 1, 4); put('bells', 177, 'Ab4', .92, 3);

// THE VAMP (bars 1–4): bass, then the grand's off-beats, then the pickup E flat
for (const [b, n] of [[2, 'Ab2'], [3, 'Eb2'], [4, 'Ab2'], [5, 'A2'], [6, 'Bb2'], [7, 'Eb2'], [7.5, 'Eb2']]) put('bass', b, n, lv(b) * 1.1, .7);
for (const [b, ...ns] of [[4.5, 'C4', 'Ab3', 'Eb3'], [5.5, 'C4', 'A3', 'Eb3'], [6.5, 'Db4', 'G3', 'Eb3'], [7.5, 'Eb3']]) chord('dulcimer', b, ns, lv(b), .36);

// ---- DRUMS: brushes ----------------------------------------------------------------------------------
const K = {}; const hit = (l, b, v, ...c) => (K[l] ||= []).push([r4(b), v2(v), ...c]);
// a train, far off, crossing the top of the street: wheels over a joint, twice a bar
for (let b = 0; b < 8; b++){ const v = .1 + .2 * Math.sin(Math.PI * (b + 1) / 9); hit('floorHigh', b, v); hit('floorHigh', b + .25, v * .7); }
for (let i = 0; i < 32; i++) hit('hat', i * .25, [.16, .08, .12, .1][i % 4] * (1 + i / 64));
/* FOUR BARS of brushes, not one bar over and over: 1 plain · 2 the snare catches the tie and the next beat has no hat · 3 without the
   ghost, the kick off its second beat · 4 thins out to a three-stroke pickup. The hat is a stir (a sixteenth sweep on the snare's own
   head lies under it: a brush never quite leaves the skin) */
const brush = (a, z, v, o = {}) => { for (let b = a; b < z; b++){ const L = lv(b) * v, bar = Math.floor((b - a) / 2) % 4, two = (b - a) % 2 === 1, ride = o.lane === 'ride';
  if (!(two && (bar === 2 || bar === 3))) hit('kick', b, L * (two ? .5 : .66)); hit('snare', b + .5, L * (o.back ?? .4) * (bar === 3 && two ? .7 : 1));
  if (o.ghost && bar !== 2) hit('snare', b + (two ? .25 : .75), L * (bar === 1 && !two ? .42 : .2));
  if (bar === 3 && two && b < z - 1) for (const [s, w] of [[.25, .16], [.5, .24], [.75, .34]]) hit('snare', b + s, L * w * (o.back ? 1.2 : 1));
  for (const s of [0, .25, .5, .75]){ if (bar === 1 && two && s < .5) continue; if (bar === 3 && two && s > .5) continue;
    if (ride){ if (s !== .25) hit('ride', b + s, L * (s === .5 ? .66 : s ? .40 : .56)); hit('hat', b + s, L * (s === .5 ? .8 : .5)); }
    else hit('hat', b + s, Math.min(1, L * (s === .5 ? 2 : s ? 1.35 : 1.6)));
    if (s % .5) hit('snare', b + s, .07 + .09 * L); } } };
for (let b = A; b < CL1; b++){ hit('kick', b, lv(b) * (b % 2 ? .3 : .42)); hit('snare', b + .5, lv(b) * .2); hit('hat', b + .75, lv(b) * .2); }
brush(TUTTI, 38, .85, { ghost: true }); brush(B, B9, .9, { ghost: true }); brush(B9, B9 + 6, 1, { ghost: true, back: .5 });
brush(66, 70, .8); brush(BACK, C - 1, .9, { ghost: true }); brush(C, C9, .7, { lane: 'ride', back: .28 }); brush(C9, 120, .85, { lane: 'ride', back: .34 }); brush(122, 126, .8, { lane: 'ride', back: .34 });
brush(D, D9, .95, { ghost: true, back: .55 }); brush(D9, STOP, 1, { ghost: true, back: .6 }); brush(D2, 174, 1, { ghost: true, back: .74 });
// the ties, the breaks, the stops
for (const [b, v] of [[42.75, .5], [46.75, .5], [50.75, .5], [54.75, .5], [130.75, .6], [146.75, .62], [162.75, .75], [169.75, .7], [173.25, .75]]) hit('snare', b, v);
for (const [b, v] of [[62, .8], [62.5, .7], [63, .75], [63.5, .85], [120, .62], [120.5, .56], [121, .5], [121.5, .5], [STOP, .6], [STOP + .5, .72], [STOP + 1, .86], [STOP + 1.5, 1], [174, .9], [174.5, .9]]){ hit('snare', b, v * .8); hit('kick', b, v); }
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

/* THE FILM (docs/album/maple-leaf.md): 47 shots, cut on the strains' phrases. [beat, cut | glide, eye, aim, lens] */
const FILM = [
  // IN: the marble falls out of its port, and the street opens behind it; the first train
  [-9, 'c', 4, 3.2, 9.5, .6, 7, -5, 62], [-4.16, 'g', 4, 3.2, 9.5, .6, 7, -5, 62], [0, 'g', 3, 5, 46, 0, 13, -20, 56], [3.99, 'g', 0, 9, 60, 0, 16, -30, 57],
  // the grand wakes
  [4, 'c', -15.4, -.1, 14.6, -25, -3.2, 7, 47], [7.99, 'g', -12.7, -1.3, 11, -24.4, -2.9, 9.8, 45],
  // A: two cities. Green gas is the left hand, warm windows the right
  [8, 'c', -1.7, -4.7, 46, -1, -5.4, -20, 66], [15.99, 'g', 0, -4.8, 35, -1, -6.4, -20, 70],
  // his F flat, E flat
  [16, 'c', -9, 2, 6, 1, 6, -8, 50], [19.99, 'g', -5, 5, 3, 1.5, 6.5, -8, 44],
  // the climb: marimba, windows, staircase
  [20, 'c', -13, -3.4, 37, -34, 8, 13, 60], [22.24, 'g', -10, -2.6, 38, -36, 15, 8, 62],
  [22.25, 'c', -11.5, 2.6, -17, -24, 6.4, -25, 54], [23.99, 'g', -13.2, 1.6, -16, -26, 10, -25, 56],
  // the band, one by one
  [24, 'c', 27, 3.2, 33, -6, 4, -16, 60], [27.99, 'g', 18, 8.5, 41, -6, 4, -18, 57],
  [28, 'c', 14.98, 5.4, -3.28, 27, 2.9, -7.47, 50], [31.99, 'g', 18.8, 7.9, -1.99, 27, 2.9, -7.47, 48],
  [32, 'c', -31.75, -1.2, .17, -25.24, 1, -10.27, 56], [35.99, 'g', -24.54, -1.2, .44, -26.95, 1.4, -9.22, 58],
  [36, 'c', 17, -3.6, 15.2, 24, -.8, 8.5, 42], [39.99, 'g', 21.6, -2.8, 16.6, 24.3, -.6, 8, 44],
  // B: the train, head on; marimba, banjo, belt
  [40, 'c', 28, 26, -44, -20, 25, -60, 56], [42, 'g', 26, 25.6, -44.4, -14, 25, -61, 58], [43.99, 'g', 20, 27, -40, -20, 28, -58, 60],
  [44, 'c', -34.4, 1.3, 28.2, -26, -1.8, 20.4, 50], [47.99, 'g', -32.4, .5, 26.4, -24, -1.7, 18.6, 48],
  [48, 'c', 18.58, -2.5, 24.19, 27.85, -3.8, 23.42, 46], [51.99, 'g', 23.93, -1.1, 29.82, 27, -3.9, 22.9, 46],
  [52, 'c', 0, 1, 8, 0, 5, -8, 50], [55.99, 'g', 3, 8, 6, 0, 5.5, -8, 46],
  // brass under the tune; the four octaves; the toms; the crossing
  [56, 'c', -34, 3.4, 3.4, -21, 4.6, -18, 54], [61.99, 'g', -31.4, 2.6, .6, -16, 8, -24, 58],
  [62, 'c', -6, 6, 14, 46, 38, 1, 50], [62.4, 'g', -6, 6, 14, 46, 37, 1, 50], [62.55, 'g', -6, 6, 14, 46, 29, .7, 50], [62.9, 'g', -6, 6, 14, 46, 28, .7, 50], [63.05, 'g', -6, 6, 14, 46, 19, .4, 50], [63.4, 'g', -6, 6, 14, 46, 18, .4, 50], [63.55, 'g', -6, 6, 14, 46, 9, 0, 50], [63.99, 'g', -6, 6, 14, 46, 8, 0, 50],
  [64, 'c', 30.94, 5.4, 2.77, 19.33, 3.4, -12.28, 52], [67.99, 'g', 25.79, 6.9, 1.94, 21.57, 3.4, -12.31, 50],
  [68, 'c', 24, 1, 64, 4, -5, 48, 48], [71.99, 'g', 20, 1.6, 66, 2, -5, 48.5, 54],
  // the quiet place: the marble's tune on the bells, then in the tower
  [72, 'c', 21.12, 3.9, -13.1, 19.02, 10.4, -29.12, 56], [73.44, 'g', 19.9, 4.9, -13.4, 19.02, 10.9, -29.12, 54],
  [73.45, 'c', 21, 27, -56, 40, 51.5, -150, 25], [79.99, 'g', 24, 32, -60, 39, 54, -150, 21],
  [80, 'c', 10.93, -1.5, 22.86, 16.85, -4.1, 18.94, 44], [83.99, 'g', 14.12, -.1, 24.38, 15.9, -4.2, 18.64, 44],
  // the climb again, up the whole wall; his last four bars
  [84, 'c', 12, -2, 30, -46, 4, -3, 58], [85, 'g', 12, 0, 31, -46, 11, -4, 58], [86, 'g', 11.4, 3, 32, -46, 21, -5, 58], [87, 'g', 10.8, 7, 33, -46, 31, -6, 58], [87.99, 'g', 10, 12, 34, -46, 40, -8, 58],
  [88, 'c', -18.2, 2.9, -9.31, -31.21, .8, -6.61, 50], [91.99, 'g', -16.28, -.2, -5.21, -29.08, 1, -7.92, 54],
  [92, 'c', 21.2, -2.2, 12, 24.5, -2, 9, 42], [95.99, 'g', 20.6, -1, 12.6, 24.5, -2.1, 8.8, 38],
  // the trio: leaf and train from the air, the theatre, a dance upstairs
  [96, 'c', 3, 30, -28, 0, 27, -60, 58], [99, 'g', 2, 40, -22, 0, 37, -60, 56], [102.99, 'g', 0, 62, -14, 0, 36, -90, 54],
  [103, 'c', -31, 4.5, -15, -46, 2.6, -32, 56], [106.99, 'g', -31, -1.5, -14, -46, 3, -34, 58],
  [107, 'c', -22.4, 1, 29.8, -28.2, -1.4, 23, 36], [111.99, 'g', -24.2, .5, 27.8, -28.6, -1.3, 22.8, 34],
  [112, 'c', 17.96, 4.3, -7.83, 23.08, 2.4, -9.92, 44], [115.99, 'g', 17.82, 6, -5.01, 23.89, 2.4, -9.3, 44],
  [116, 'c', 34.5, 14, .6, 46.6, 15.2, 8.4, 36], [119.99, 'g', 37.6, 14.7, 5.2, 46.6, 15.1, 7.6, 32],
  [120, 'c', -6, 3, 30, -30, 2, -10, 58], [121.99, 'g', -6.8, 2.8, 28.8, -30, 2.4, -10, 58],
  [122, 'c', 12, 12, 4, 0, 5, -8, 46], [127.99, 'g', 9, 3, 6, 0, 6, -8, 48],
  // D: from the roofs
  [128, 'c', -25, 15, 41, 8, 6, -26, 58], [131.99, 'g', -17, 11, 38, 5, 7.4, -28, 57],
  [132, 'c', 18, -3.2, 31, 26.5, -2.2, 12, 50], [135.99, 'g', 20.4, -2.6, 29.2, 27, -2, 13, 48],
  [136, 'c', -31.84, 4.6, -.94, -26.09, -.1, -9.75, 52], [139.99, 'g', -26.7, 5.9, -1.16, -26.95, -.3, -9.22, 50],
  [140, 'c', 10, -3.8, 8, 0, 7, -9, 50], [143.99, 'g', 7.4, -3.4, 4.4, 0, 7.6, -9, 50],
  [144, 'c', 23.06, 11.4, -1.6, 26.1, 2.4, -7.9, 52], [147.99, 'g', 24.45, 8.4, 2.41, 25.2, 2.9, -8.33, 50],
  [148, 'c', -26, 1.4, 63, -4, -5, 49, 50], [151.99, 'g', -21, .8, 63, 2, -5, 49, 52],
  [152, 'c', -12.4, -4, 9, 4, 13, -34, 64], [154.99, 'g', -9.4, -4.3, 11.5, 2.4, 13.4, -35, 64],
  [155, 'c', 20.4, -4, 14.4, 24.4, -1.6, 8.6, 42], [157.99, 'g', 20, -3.6, 13.2, 24.4, -.4, 8.6, 40],
  // the four stops: a step back on each, till the water shows the other city, and from 160 the two are one
  [158, 'c', 0, -4.7, 25, 0, .6, -20, 62], [158.49, 'g', 0, -4.7, 25.6, 0, .6, -20, 62],
  [158.5, 'c', 0, -4.7, 31, 0, .6, -28, 63], [158.99, 'g', 0, -4.7, 31.6, 0, .6, -28, 63],
  [159, 'c', 0, -4.7, 37, 0, 1.4, -40, 64], [159.49, 'g', 0, -4.7, 37.6, 0, 1.4, -40, 64],
  [159.5, 'c', 0, -4.7, 43, 0, 3, -60, 65], [159.99, 'g', 0, -4.7, 43.6, 0, 3, -60, 65],
  // and on the downbeat, over the belt's head, the last tube: the stem and the last word
  [160, 'c', 0, 12, 50, 0, 18, -60, 56], [164.99, 'g', 0, 15, 63, 0, 15.4, -60, 56],
  // the last strain, faster
  [165, 'c', -13, 5.6, -27.8, -23, 4.6, -23.6, 47], [167.99, 'g', -14.2, 5.2, -26.6, -23.4, 5.4, -23.7, 45],
  [168, 'c', -31, 19, 3, -46.6, 20.2, -5, 36], [169.99, 'g', -37.2, 19.6, -.8, -46.6, 20.2, -4.4, 30],
  [170, 'c', 38, 11, 5, 20, 4, -10, 56], [171.99, 'g', 33, 14, 12, 14, 5, -9, 56],
  [172, 'c', 0, 27, 56, 0, 5, -14, 54], [174.99, 'g', 0, 9.4, 43, 0, -1.6, -13, 60],
  // OUT: the street floods; down after the marble, to the drain
  [175, 'c', 0, 9, 42, 0, -3, -12, 60], [176.5, 'g', -.6, 6, 30, .4, -.6, -9, 59], [177.4, 'g', -3.8, 2.4, 11, 1.2, 3.4, -5.8, 60], [178.2, 'g', -3.4, .4, 5.6, 1.4, .4, -5, 58], [178.7, 'g', -2.2, -1.4, 1.6, 1.5, -3, -4.3, 52], [179.1, 'g', -1.1, -2.7, -.8, 1.5, -5.2, -4.03, 45], [180.4, 'g', -.5, -3.1, -1.5, 1.5, -5.5, -4.03, 40],
];

export default {
  label: 'Maple Leaf Rag', sub: 'Scott Joplin, 1899 · midnight, after rain',
  bpm: 96, barBeats: 2,
  scale: ['G#', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'A'],
  room: 'nightstreet',
  album: { n: 5, note: 'G#4' },
  mix: {                                                 // the grand and the belt lead; the brass is behind the tune except where it has one
    dulcimer: [[0, .8], [TUTTI, .8], [A2, .8], [BACK, .74], [C, .7], [C9, .7], [D, .72], [LAST, .8]],
    bass: [[0, .6], [TUTTI, .75], [B, .62], [B9, .6], [A2, .62], [BACK, .72], [C, .62], [C9, .64], [D, .56], [LAST, .75]],
    strum: [[0, .7], [B, .75], [B9, .78], [BACK, .7], [C9, .78]],
    horns: [[0, .9], [TUTTI, .66], [TUTTI + 8, .48], [B, .84], [B9, .68], [BACK, .48], [C, .92], [C9, .58], [D, .6], [D9, .5], [D2, .46], [LAST, .3]],
    marimba: [[0, .85], [B, .42], [B9, .4], [A2, .85], [C, .75], [D, .5], [D2, .42], [LAST, .5]],
    staircase: [[0, .75], [D2, .42]],
    kalimba: [[0, .5], [A2, .8]],
    bells: [[0, .75], [A2, .62], [D, 1]],
  },
  master: { near: .25, trim: .6, fade: .35, gain: [[0, 1], [A, 0], [TUTTI - .1, 0], [TUTTI, -.6], [A2 - .1, -.6], [A2, -.4], [D - .1, -.4], [D2 - .1, -.6], [END, -.3]] },
  film: FILM, filmCarry: true,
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
    bands: [[62, .92], [62.5, .64], [63, .36], [63.5, .05]],                                    // B's four falling octaves: one storey each, down to the shops
    blink: [[62, 64, .30], [120, 122, .16], [STOP, D2, .07]],                                  // where the band stops, the town goes dark between the hits: [from, to, how dark]
    words: [TUTTI, C, D2],                                                                     // the club's name: MAPLE as the band comes in, LEAF with the train, CLUB with the stem on the downbeat of the peak
    pane: [[TUTTI - .01, 1], [TUTTI, .7], [27.99, .7], [28, 1], [D - .01, 1], [D, .7], [131.99, .7], [132, 1], [171.99, 1], [172, .74], [174.99, .74], [LAST, 1]],      // how much of the windows' light the picture wants: in the three high views the band goes first
    marble: { port: [.79, 13.45, -3.63], pad: [.79, 3.01, -5.03, -6.43], drain: [1.5, -5.5, -4.03, 179.01] },      // where the gold marble comes in and goes out with this stage (`album-shoot info`), and on which beats
    windows: LEVEL, stops: [62, 62.5, 63, 63.5, 120, 120.5, 121, 121.5, STOP, STOP + .5, STOP + 1, STOP + 1.5, 174, 174.5, LAST],
    harmony: Object.entries(harm).map(([b, c]) => [+b, c]).sort((a, b) => a[0] - b[0]),
  },
  melody: lead, alto, parts: P, drums: K,
};
export const _form = { INTRO, A, CL1, TUTTI, B, B9, A2, TUNE: A2, CL2, BACK, C, C9, D, D9, STOP, D2, LAST, END, LEVEL, FORM };
