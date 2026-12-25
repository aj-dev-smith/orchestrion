/* HOME: the last track of ONE MARBLE. Original music (D major, 4/4 at 120), made from the marble's own tune
   and from one remembered bar of every world it has been through.

   THE CLOCK. A half note is one true second, as in track 1: the tower's clock ticks on beats 0 and 2 whenever
   the music is quiet enough to hear it. The hammers stop it; under the moon there is no time at all; a drum
   behind the hymn starts it again.

   THE TUNE is track 1's, all eight bars of it:
       5 1' 7 5 | 6 3 |  4 6 5 3 | 2 5 |  5 1' 2' 3' | 4' 3' 2' |  3' 1' 6 7 | 1'
     It MOVES in its odd bars and HOLDS in its even ones, so a guest can speak in every held bar and never be
     in the way. That is the whole counterpoint of the piece.

   THE NOTE THAT WAS OWED. The overture climbs D F | E G over B flat and C to a D major chord with F# on top, and
   the chord never comes: one tick, and later the tune stops on B, without its last note. HOME gives that F# back
   twice: in the seventh second, quietly, where it belongs; and at 252, where the same climb arrives.

   THE FALL AND THE WAY UP. The keys fall by thirds, world under world, D  Bm  G  Em, to the bottom of the
   sea; then climb by thirds, Gm  Bb  D, home. Two hinges make it one line:
     · the sea's last chord is B7 with a flat ninth (D# F# A C), which is also D7 with a flat ninth: the
       hammers fall in G minor, Verdi's own key, out of the chord that was asking for E minor
     · in minor the tune's "6 3" is Eb, Bb: the hammers' last bass note is already the moon's key

   THE GUESTS, in album order, each with the tune inside it:
     48  ARABESQUE  Debussy's own opening bars (his parallel sixths, G F#m Em D in our key) turn out to be a
                    harmony for the tune, note for note; then his first theme over the tune's bars 3 and 4
     64  THE BEE    Rimsky-Korsakov's main theme under the tune's second half
     80  THE FUGUE  Bach's subject in B minor; its second bar fits under the tune's first (B D C# B A# C# F#
                    against F# B A# F#). Subject, answer, subject in the pedals
    104  THE RAG    Joplin's first four bars are I V7 I V7, and so is the tune
    120  THE SEA    Saint-Saëns' melody on the glasses, the tune at half speed under it, going down
    144  THE FORGE  four of Verdi's blows at Verdi's own speed (against the clock: every beat and a half),
                    then the chorus falling by semitones, the tune in the bass, in minor
    160  THE MOON   Clair de lune's thirds in B flat, the tune four times as slow. No tick
    182  JUPITER    Holst's hymn, first half; the tune comes in at the end of it like someone arriving
    208  HOME       the tune, whole, by the whole orchestra. The hymn's second half goes on over it; the
                    bee, the fugue and the rag each take a held bar
    240  THE CLIMB  the tune's head once more, on the rag's two chords; then the overture's B flat and C
    252  EMPTYING   the last chord rings; Debussy's four chords once more under the tune; the belt alone;
                    a tick; one note. It is the note the album starts on. */

// ---- helpers ---------------------------------------------------------------------------------------
const PC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const num = n => { const m = /^([A-G]#?)(\d)$/.exec(n); return PC.indexOf(m[1]) + 12 * (+m[2] + 1); };
const name = k => PC[((k % 12) + 12) % 12] + (Math.floor(k / 12) - 1);
const r4 = x => +x.toFixed(4);
const v2 = x => +Math.max(.05, Math.min(1, x)).toFixed(2);
const B = bar => 4 * bar;                                               // bar → its first beat
/** 'A4:1.5 D5:.5 | r:1 D4+F#4:2' → [[['A4'], 1.5], …] ('r' rests, bar lines are for reading) */
const S = s => s.split(/\s+/).filter(x => x && x !== '|').map(x => { const [n, d] = x.split(':'); return [n === 'r' ? [] : n.split('+'), +d]; });
const len = l => l.reduce((a, [, d]) => a + d, 0);
const beatOf = b => Math.abs(b % 4) < 1e-6 ? 1 : Math.abs(b % 2) < 1e-6 ? .95 : Math.abs(b % 1) < 1e-6 ? .9 : .82;   // the bar's own weight
/** a chained belt line with a hairpin */
const line = (s, v0, v1 = v0, up = 0) => { const l = S(s), T = len(l); let b = 0; return l.map(([[n], d]) => { const e = [name(num(n) + up), d, v2((v0 + (v1 - v0) * b / T) * beatOf(b))]; b += d; return e; }); };
const P = {};
const put = (k, ...ev) => (P[k] ||= []).push(...ev);
/** a line pinned at a beat. up: semitones · hold: how much of each note is held · only: the notes this machine owns */
const play = (k, at, s, v0 = .7, v1 = v0, { up = 0, hold = .95, only, tag = '' } = {}) => { const l = typeof s === 'string' ? S(s) : s, T = len(l); let b = 0;
  for (const [ns, d] of l){ for (const n of ns){ const m = name(num(n) + up); if (!only || only.has(m)) put(k, [r4(at + b), m + tag, v2((v0 + (v1 - v0) * b / T) * beatOf(b)), r4(d * hold)]); } b += d; } };
const chord = (k, at, ns, v, d, tag = '') => ns.forEach((n, i) => put(k, [r4(at), n + tag, v2(v * (1 - .03 * i)), r4(d)]));
/** notes gone round and round at a fixed step */
const wheel = (k, at, beats, step, ns, v0, v1 = v0) => { const N = Math.round(beats / step); for (let i = 0; i < N; i++) put(k, [r4(at + i * step), ns[i % ns.length], v2((v0 + (v1 - v0) * i / N) * (i % ns.length ? .84 : 1)), r4(step * 1.5)]); };

// ---- THE TUNE, D major -------------------------------------------------------------------------------
const T1 = 'A4:1.5 D5:.5 C#5:1 A4:1 | B4:3 F#4:1', T2 = 'G4:1.5 B4:.5 A4:1 F#4:1 | E4:3 A4:1',
      T3 = 'A4:1.5 D5:.5 E5:1 F#5:1 | G5:3 F#5:.5 E5:.5', T4 = 'F#5:1.5 D5:.5 B4:1 C#5:1 | D5:4';
const TUNE = `${T1} | ${T2} | ${T3} | ${T4}`, TUNE2 = TUNE.replace(/D5:4$/, 'D5:2 E5:1 C#5:1');           // (the second ending turns back to its head)
// THE HYMN (Holst), its quarter = two of ours; each half begins with its two-beat pickup
const HYMN1 = 'F#4:1 A4:1 | B4:3 D5:1 C#5:1.5 A4:.5 | D5:1 E5:1 D5:2 C#5:2 | B4:1 C#5:1 B4:2 A4:2 | F#4:6',
      HYMN2 = 'F#4:1 A4:1 | B4:3 D5:1 C#5:1.5 A4:.5 | D5:1 E5:1 F#5:2 F#5:2 | F#5:1 E5:1 D5:2 E5:2 | D5:4';

// ---- WHERE THINGS ARE -----------------------------------------------------------------------------------
const ALONE = 0, CHORALE = 16, ARAB = 48, BEE = 64, FUGUE = 80, RAG = 104, SEA = 120, FORGE = 144, MOON = 160, HYMN = 184, HOME = 208, CODA = 240, CLIMB = 244, EMPTY = 252, LAST = 272, END = 276;

// THE CHORALE under it: alto, tenor, bass (the soprano is the tune)
const CH = { A: 'F#4:2 F#4:2 | F#4:3 D4:1 | D4:2 D4:2 | B3:2 C#4:2 | D4:2 A4:2 | B4:4 | F#4:2 G4:2 | G4:1 F#4:3',
             T: 'A3:2 A3:2 | D4:3 B3:1 | B3:2 A3:2 | G3:2 A3:2 | A3:2 E4:1 D4:1 | D4:4 | D4:2 E4:2 | B3:1 A3:3',
             B: 'D3:2 F#3:2 | B2:2 A2:2 | G2:2 F#2:1 D2:1 | E2:2 A2:1 G2:1 | F#2:2 C#3:1 D3:1 | B2:2 G2:2 | B2:2 E2:1 A2:1 | D3:4' };

// ---- THE BELT --------------------------------------------------------------------------------------------
const lead = [
  ...line(`${T1} | ${T2}`, .5, .56),                                                                   // alone
  ...line(TUNE, .55, .72),                                                                             // the chorale's soprano
  ...line(`${T1} | ${T2}`, .74, .78), ...line(`${T3} | ${T4}`, .8, .88),                               // with Debussy, with the bee
  ...line('B5:4 | F#5:1.5 B5:.5 A#5:1 F#5:1 | A5:4 | C#5:1.5 F#5:.5 F5:1 C#5:1 | D5:3 A4:1 | F#5:1.5 B5:.5 A#5:1 F#5:1', .74, .86),   // the tune in B minor, in F# minor, in B minor
  ...line('D5:1.5 G5:.5 F#5:1 D5:1 | E5:3 B4:1 | E5:1.5 G5:.5 B5:1 G5:1 | G5:1 B5:1 D5:.5 F#5:.5 G5:1', .86, .92),                     // …in G, on Joplin's chords
  ...line('G4:4 | E4:4 | B4:3 E5:1 | D#5:2 B4:2 | C5:3 G4:1 | B4:4', .46, .36),                        // …in E minor, half as fast
  ...line('G5:1.5 G5:1.5 G5:1.5 G5:1.5 G5:.5 F5:.5 D#5:.5 D5:.5 | G5:2 F#5:1 F5:1 | D#5:2 D5:2', 1, .74),                              // the blows; the chorus falling
  ...line('F5:4 A#5:2 A5:4 F5:2 | G5:4 D5:2 F5:4', .36, .34), ...line('F#5:1 A5:1', .4, .46),          // …in B flat, four times as slow; the F lifts to F#: day
  ...line('B5:3 D6:1 C#6:1.5 A5:.5 | D6:1 E6:1 D6:2 C#6:2 | B5:1 C#6:1 B5:2 A5:2 | F#5:6', .5, .8),    // the hymn, as tall arcs
  ...line(TUNE2, .95, 1, 12),                                                                           // HOME
  ...line('A5:1.5 D6:.5 C#6:1 A5:1', .95), ...line('D6:3 F6:1 | E6:2 G6:2', 1),                        // the coda; the overture's climb …
  ...line('F#6:4', 1), ...line(T1, .5, .4), ...line('A4:1.5 D5:.5 C#5:6', .36, .32), ['A4', 4, .36],   // … and its F#. Emptying; the leading note left hanging; the note it all starts from
];
const alto = { delay: CHORALE, notes: [
  ...line(CH.A, .42, .6),
  ...line('D4:2 C#4:2 | B3:2 A3:2 | D4:2 D4:2 | B3:2 C#4:2', .5, .56),
  ...line('D4:.5 F#4:.5 A4:.5 F#4:.5 D4:.5 F#4:.5 A4:.5 F#4:.5 | D4:.5 G4:.5 B4:.5 G4:.5 D4:.5 G4:.5 B4:.5 G4:.5 | D4:.5 F#4:.5 B4:.5 F#4:.5 E4:.5 G4:.5 E4:.5 G4:.5 | F#4:.5 A4:.5 D5:1 F#4:2', .36, .44),
  ...line('B4:1 F#5:1 D5:1.5 C#5:.5 | B4:.5 D5:.5 C#5:.5 B4:.5 A#4:.5 C#5:.5 F#4:1', .85, .82),                                        // Bach's subject
  ...line('C#5:.5 A4:.5 F#4:.5 A4:.5 C#5:.5 A4:.5 F#4:.5 B4:.5 | A4:.5 F#4:.5 B4:.5 A4:.5 G#4:1 F4:1', .5),                           // under its answer
  ...line('D5:.5 C#5:.5 B4:.5 C#5:.5 D5:.5 B4:.5 F#4:.5 A#4:.5 | D5:.5 F#5:.5 E5:.5 D5:.5 C#5:.5 E5:.5 A#4:1', .66, .78),              // over it, in tenths
  ...line('G4:1 B4:1 A4:1 F#4:1 | G4:1 B4:1 A4:1 F#4:1 | G4:1 E4:1 D4:1 G4:1 | A#4:1 G4:1 F#4:.5 A4:.5 G4:1', .42, .5),
  ...line('E4:4 | G4:4 | G4:4 | F#4:4 | E4:4 | D#4:4', .36, .3),
  ...line('D5:1.5 D5:1.5 D5:1.5 D5:3.5 | A#4:2 A4:1 A#4:1 | G4:2 F4:2', .95, .66),
  ...line('D4:6 | A4:6 | A#4:6 | A4:6', .3),
  ...line('G4:4 E4:2 F#4:2 G4:2 A4:2 G4:4 F#4:2 | A4:1.5 D5:.5 C#5:1 A4:1 B4:2', .42, .85),             // …and the tune arrives
  ...line(TUNE2, .95), ...line('A4:1.5 D5:.5 C#5:1 A4:1', .95), ...line('F4:1.5 A#4:.5 A4:1 F4:1 | G4:1.5 C5:.5 B4:1 G4:1', 1),   // (the tune's own four notes, on B flat, on C)
  ...line('D5:4', .95), ...line('D4:2 C#4:2 B3:2 A3:14', .34, .3),
] };

// ---- THE CHORALE (16): soprano = the tune ------------------------------------------------------------------
const BWS = new Set(['D3', 'G3', 'A3', 'A#3', 'B3', 'C#4', 'D4', 'D#4', 'E4', 'F#4', 'G4', 'A4']);        // the bow wheel's twelve strings
play('organ', CHORALE, CH.A, .4, .56, { tag: '|choir' }); play('organ', CHORALE, CH.T, .4, .56, { tag: '|choir' }); play('organ', CHORALE, CH.B, .36, .5);
play('organ', B(8), `${T3} | ${T4}`, .42, .5, { tag: '|choir' });
{ const from = (s, bars) => { const l = S(s); let b = 0, i = 0; while (b < 4 * bars) b += l[i++][1]; return l.slice(i); };   // (a chorale line from its nth bar)
  play('bowwheel', B(6), from(CH.A, 2), .4, .6, { only: BWS }); play('bowwheel', B(6), from(CH.T, 2), .4, .6, { only: BWS });
  play('horns', B(8), from(CH.T, 4), .34, .46); play('bass', B(8), 'F#2:2 C#2:1 D2:1 | B1:2 G2:2 | B1:2 E2:1 A2:1 | D2:4', .5, .62); }
play('handbells', B(8), `${T3} | ${T4}`, .46, .56, { up: 12, hold: 1 });
play('bells', CHORALE, 'D4:8 | G4:2 r:2 | r:4 | A4:4 | G4:4 | B4:4 | D4:4', .34, .5, { hold: 1 });
play('musicbox', B(8), T3, .34, .36, { up: 12 }); play('musicbox', B(10), T4, .36, .4, { up: 12 });

// ---- ARABESQUE (48): his opening two bars, then his theme (transposed E → D) ---------------------------------
const t3 = (at, s, v0, v1, k = 'harpcolumn') => { const n = s.split(/\s+/).filter(x => x !== '|'); n.forEach((x, i) => { if (x !== '.') put(k, [r4(at + i / 3), x, v2((v0 + (v1 - v0) * i / n.length) * (i % 3 ? .84 : 1)), .9]); }); };
const DEB1 = 'B3 D4 G4 B4 D5 E5 F#5 C#5 A4 F#4 C#4 A3 | G3 B3 E4 G4 B4 C#5 D5 A4 F#4 D4 A3 .',
      DEB2 = '. . . D6 E6 B5 D6 A5 B5 F#5 A5 E5 | F#5 D5 F#5 C#5 . . . . . B4 . .';
t3(ARAB, DEB1, .7, .66); t3(B(14), DEB2, .8, .76, 'kalimba'); t3(ARAB + 1, 'B4 D5 E5 F#5 C#5 .', .4, .4, 'kalimba'); t3(ARAB + 5, 'B4 C#5 D5 .', .4, .4, 'kalimba');
wheel('harpcolumn', B(14), 2, 1 / 3, ['G3', 'B3', 'D4', 'G4', 'D4', 'B3'], .5); wheel('harpcolumn', B(14) + 2, 2, 1 / 3, ['A3', 'D4', 'F#4', 'A4', 'F#4', 'D4'], .5); wheel('harpcolumn', B(15), 2, 1 / 3, ['G3', 'B3', 'E4', 'G4', 'E4', 'B3'], .5); wheel('harpcolumn', B(15) + 2, 2, 1 / 3, ['A3', 'C#4', 'E4', 'A4', 'E4', 'C#4'], .5);
const BW = { G: ['G3', 'B3', 'D4'], 'F#m': ['A3', 'C#4', 'F#4'], Em: ['G3', 'B3', 'E4'], D: ['A3', 'D4', 'F#4'], A: ['A3', 'C#4', 'E4'], Bm: ['B3', 'D4', 'F#4'], 'F#7': ['A#3', 'C#4', 'E4'],
             A7: ['A3', 'C#4', 'G4'], C: ['G3', 'E4'], B7: ['A3', 'D#4', 'F#4'], Gm: ['G3', 'A#3', 'D4'], Bb: ['D3', 'A#3', 'D4'], Eb: ['G3', 'A#3', 'D#4'], F7: ['A3', 'D#4'], sus: ['A3', 'D4', 'E4'] };
const bow = (at, s, v0, v1 = v0) => { let b = 0; const l = s.split(/\s+/).map(x => x.split(':')); l.forEach(([c, d], i) => { chord('bowwheel', at + b, BW[c], v0 + (v1 - v0) * i / l.length, +d - .2); b += +d; }); };
bow(ARAB, 'G:2 F#m:2 Em:2 D:2 G:2 D:2 Em:2 A:2', .4, .46);
bow(BEE, 'D:4 G:4 Bm:2 Em:1 A7:1 D:4', .5, .6);
const bass = (at, s, v0 = .7, v1 = v0) => play('bass', at, s, v0, v1);
bass(ARAB, 'G2:1.5 G2:.5 F#2:1.5 F#2:.5 | E2:1.5 E2:.5 D2:1.5 D2:.5 | G2:1.5 G2:.5 F#2:1 D2:1 | E2:1.5 E2:.5 A2:1 G2:1', .62, .7);
bass(BEE, 'F#2:1.5 F#2:.5 F#2:1.5 F#2:.5 | G2:1.5 G2:.5 G2:1.5 G2:.5 | B1:1.5 B1:.5 E2:1 A2:1 | D2:1.5 D2:.5 D2:1 C#2:1', .76, .84);
// the grand and the marimba: chords in the cracks
const off = (k, at, cs, v0, v1 = v0, beats = 2) => cs.forEach((c, i) => [.5, 1.5].forEach(o => chord(k, at + i * beats + o, c, v0 + (v1 - v0) * i / cs.length, .4)));
const MC = { G: ['G3', 'B3', 'D4'], 'F#m': ['F#3', 'A3', 'C#4'], Em: ['G3', 'B3', 'E4'], D: ['F#3', 'A3', 'D4'], A: ['G3', 'C#4', 'E4'], Bm: ['F#3', 'B3', 'D4'], D7: ['F#3', 'C4', 'D4'], 'C#o': ['E3', 'A#3', 'C#4'], Eb: ['G3', 'A#3', 'D#4'] };
off('marimba', ARAB, ['G', 'F#m', 'Em', 'D', 'G', 'D', 'Em', 'A'].map(c => MC[c]), .4, .48);

// ---- THE BEE (64): the main theme, on the fifth of each chord as it is in A minor on E ------------------------
const BUZZ = [0, -1, -2, -3, -4, 1, 0, -1], HUM = [0, -1, -2, -3, -4, -3, -2, -1];        // E D# D C# C F E D# | E D# D C# C C# D D#
const bee = (k, at, on, shape, v0, v1 = v0) => shape.forEach((s, i) => put(k, [r4(at + i * .25), name(num(on) + s), v2((v0 + (v1 - v0) * i / 8) * (i % 4 ? .84 : 1)), .25]));
const bees = (at, l, v0, v1 = v0, stairs = true) => l.forEach(([on, sh], i) => { const v = v0 + (v1 - v0) * i / l.length; bee('marimba', at + 2 * i, on, sh, v); if (stairs) bee('staircase', at + 2 * i, name(num(on) + 12), sh, v * .8); });
bees(BEE, [['A4', BUZZ], ['A4', HUM], ['D5', BUZZ], ['D5', HUM], ['F#5', BUZZ], ['E5', HUM]], .62, .8);
play('marimba', B(19), 'A4:.25 A#4:.25 B4:.25 C5:.25 C#5:.25 D5:.25 D#5:.25 E5:.25 F5:.25 F#5:.25 G5:.25 G#5:.25 A5:.5 A#5:.5', .7, .9);
play('staircase', B(19) + 2, 'F5:.25 F#5:.25 G5:.25 G#5:.25 A5:.5 A#5:.5', .55, .7);
const HN = { D: ['D3', 'A3', 'F#4'], G: ['G3', 'B3', 'D4'], Em: ['G3', 'E4'], A: ['A3', 'C#4', 'E4'], Bm: ['F#3', 'B3', 'D4'], 'F#m': ['F#3', 'A3', 'C#4'], Gm: ['G3', 'D4', 'G4'], A7: ['G3', 'C#4', 'E4'], C: ['G3', 'E4'] };
const stab = (at, c, v, d = .4) => chord('horns', at, HN[c], v, d);
for (const [o, c] of [[1.5, 'D'], [3.5, 'D'], [5.5, 'G'], [7.5, 'G'], [9.5, 'Bm'], [11.5, 'A'], [12, 'D']]) stab(BEE + o, c, .6 + .02 * o);
play('handbells', BEE, `${T3} | ${T4}`, .6, .72, { up: 12, hold: 1 });

// ---- THE FUGUE (80), B minor: four voices ---------------------------------------------------------------------
const SUBJ = 'B4:1 F#5:1 D5:1.5 C#5:.5 | B4:.5 D5:.5 C#5:.5 B4:.5 A#4:.5 C#5:.5 F#4:1';
play('dulcimer', FUGUE, SUBJ, .72);                                                              // I   with the alto belt
play('organ', B(22), 'F#4:1 C#5:1 A4:1.5 G#4:.5 | F#4:.5 A4:.5 G#4:.5 F#4:.5 F4:.5 G#4:.5 C#4:1', .7, .72, { hold: .88 });   // II  the answer, a fifth away
play('harpcolumn', B(22), 'F#5:1 C#5:1 A5:1.5 r:.5 | F#5:.5 A5:.5 r:.5 F#5:.5 r:1 C#5:1', .5);
play('organ', B(24), SUBJ, .95, 1, { up: -24, hold: .92 });                                       // III the pedals
bass(FUGUE, 'B1:4 | r:2 F#2:2 | F#2:4 | r:2 C#2:2 | B1:1 F#2:1 D2:1.5 C#2:.5 | B1:1 F#2:1 F#2:2', .55, .85);
play('horns', B(24), 'B3:4 | r:2 F#3+C#4+E4:1.5', .5, .6);
bow(B(22), 'F#m:4 F#m:2', .42); chord('bowwheel', B(23) + 2, ['G3', 'C#4'], .001, .1); P.bowwheel.splice(-2);
bow(B(24), 'Bm:4 Bm:2 F#7:2', .5, .62);

// ---- THE RAG (104), G major: Maple Leaf, bars 1–4 and 9–12 (sixteenths of his = sixteenths of ours) ------------
const LEAF = 'r:.25 G4:.25 D5+D4:.25 G4:.25 B4:.25 D5+D4:.5 F#4:.25 | D5+D4:.25 F#4:.25 A4:.25 D5+D4:1.25';
const LEAF2 = 'G5+G4:.5 G5+G4:.5 G5+G4:.5 G5+G4:.5 | D5:.25 E5:.25 B4:.25 D5:.25 E5+G4:.5 D#5+G4:.5 | A4:.25 A#4+D#4:.25 G4:.25 A4:.25 B4+D4:.5 G4:.25 B4+D4:.25 | G4:.25 A4+D4:.5 G4+D4:.75';
play('dulcimer', RAG, LEAF, .88); play('dulcimer', B(27), LEAF, .9); play('dulcimer', B(28), LEAF2, .92, .98);
bass(RAG, 'G2:1.5 G#2:.5 A2:1.5 D2:.5 | G2:1.5 G#2:.5 A2:1.5 D2:.5 | E2:1 A#2:1 D2:1 G2:1 | D#2:1 D2:1 D2:.5 D2:.5 G2:1', .84, .92);
for (const at of [B(26), B(27)]){ for (const o of [.5, 1]) chord('marimba', at + o, MC.G, .56, .4); for (const o of [2.5, 3]) chord('marimba', at + o, MC.D7, .56, .4); }
for (const o of [0, .5, 1, 1.5]) chord('marimba', B(28) + o, MC['C#o'], .56, .4);
for (const o of [2, 2.5, 3, 3.5]) chord('marimba', B(28) + o, MC.G, .56, .4);
for (const [o, c] of [[0, 'Eb'], [.5, 'Eb'], [1, 'G'], [1.5, 'G'], [2, 'G'], [2.5, 'D7'], [3, 'G']]) chord('marimba', B(29) + o, MC[c], .6, .4);
play('staircase', RAG, 'r:.5 | r:.25 G5:.25 B5:.25 r:.5 F#5:.25 | r:.25 F#5:.25 A5:.25 r:1.25', .5);
play('staircase', B(27), 'r:.75 G5:.25 B5:.25 r:.5 F#5:.25 | r:.25 F#5:.25 A5:.25 r:1.25', .52);
play('horns', B(28), 'G3+E4:1.5 r:.5 G3+D4+G4:1.5 r:.5 | G3+D#4:.9 r:.1 G3+D4+G4:.9 r:.1 G3+D4:.4 r:.1 F#3+C#4:.001 r:.399 G3+D4+G4:.8', .55, .7);
P.horns = P.horns.filter(e => e[3] > .01);

// ---- THE SEA (120), E minor: Aquarium, his bars 1–2 and 5–8 -------------------------------------------------------
play('glassharp', SEA, 'B5:1 A#5:1 B5:1 A#5:1 | B5:1 E5:3 | B5:1 A#5:1 B5:1 C6:1 | A5:1 G#5:1 A5:1 B5:1 | G5:1 F#5:1 G5:1 A5:1 | F#5:4', .7, .62, { hold: 1 });
play('musicbox', B(32), 'r:.5 B6:1 A#6:1 B6:1 C7:1 | A6:1 G#6:1 A6:1 B6:1 | G6:1 F#6:1 G6:1 A6:1 | F#6:1', .34, .26);   // the harmonica's echo, off the beat
const FALLS = { Em: ['E6 B5 G5 . . .', '. . . E5 B4 G4'], C: ['E6 B5 G5 . . .', '. . . E5 G4 E4'], B7: ['B5 A5 F#5 . . .', '. . . B4 A4 F#4'] };                 // (kalimba, then harp)
['Em', 'Em', 'Em', 'Em', 'Em', 'C', 'B7', 'B7', 'C', 'C', 'B7'].forEach((c, i) => { t3(SEA + 2 * i, FALLS[c][0], .44 - .012 * i, .4 - .012 * i, 'kalimba'); t3(SEA + 2 * i, FALLS[c][1], .42 - .012 * i, .38 - .012 * i); });
const DROPS = { Em: ['G4', 'E4', 'B3', 'G3'], C: ['G4', 'E4', 'C4', 'G3'], B7: ['F#4', 'D#4', 'B3', 'A3'] };
['Em', 'Em', 'Em', 'Em', 'Em', 'C', 'B7', 'B7', 'C', 'C', 'B7'].forEach((c, i) => wheel('marimba', SEA + 2 * i, 2, .25, DROPS[c], .3 - .008 * i));
bow(SEA, 'Em:8 Em:2 C:2 B7:4 C:4 B7:3.5', .4, .34);
play('bass', SEA, 'E2:8 | E2:4 | D#2:4 | C2:4 | B1:4', .5, .46);
play('organ', B(32), 'G3+B3:4 | F#3+B3:4 | E3+G3:4', .22, .2, { hold: 1 });
play('bells', B(35), 'B4:4', .34);

// ---- THE FORGE (144), G minor: Verdi's blows, then the chorus -------------------------------------------------------
const RF = { Gm: ['G2', 'D3', 'G3'], 'Gm/D': ['D3', 'G3'], D7: ['F#2', 'C3', 'D3'], 'Bb/D': ['D3', 'A#3'], Eb: ['D#3', 'A#3'], Bb: ['A#2', 'F3'], D: ['D3', 'A3', 'D4'], G: ['G2', 'D3', 'G3'], A: ['A2', 'E3', 'A3'], Bm: ['B2', 'F#3', 'B3'], Em: ['E2', 'B2', 'E3'], 'F#m': ['F#2', 'C#3', 'F#3'] };
for (const o of [0, 1.5, 3, 4.5]){
  chord('riff', FORGE + o, RF.Gm, 1, .9); chord('horns', FORGE + o, HN.Gm, 1, .45); chord('organ', FORGE + o, ['G2', 'D3', 'G3', 'A#3', 'D4', 'G4'], .95, .8);
  chord('dulcimer', FORGE + o, ['G4', 'A#4', 'D5', 'G5'], 1, .8); put('bass', [FORGE + o, 'G2', 1]); chord('bowwheel', FORGE + o, BW.Gm, .95, .8);
  chord('bells', FORGE + o, o === 0 || o === 3 ? ['G4', 'D5'] : ['D4', 'A#4'], .9, 1);
}
play('marimba', FORGE + 6, 'G5:.25 F5:.25 D#5:.25 D5:.25 C5:.25 A#4:.25 A4:.25 G4:.25', 1);
play('dulcimer', FORGE + 6, 'G5:.25 F5:.25 D#5:.25 D5:.25 C5:.25 A#4:.25 A4:.25 G4:.25', .95);
{ const at = FORGE + 8;                                                                       // the tune in the bass: D G F# D | Eb … Bb
  play('riff', at, 'D3:1.5 G3:.5 F#3:1 D3:1 | D#3:3 A#2:1', 1, .8); play('horns', at, 'D3:1.5 G3:.5 F#3:1 D3:1 | D#3:3 D3:1', .95, .7);
  play('organ', at, 'D2:1.5 G2:.5 F#2:1 D2:1 | D#2:3 A#2:1', .95, .7); play('bass', at, 'D2:1.5 G2:.5 F#2:1 D2:1 | D#2:3 A#2:1', 1, .8);
  play('organ', at, 'A#3+D4+G4:2 A3+D4+F#4:1 A#3+D4:1 | G3+A#3+D#4:2 G3+A#3+D4:1 F3+A#3+D4:1', .8, .5);
  play('organ', at, 'G4+D5:2 F#4+D5:1 F4+D5:1 | D#4+C5:2 D4+A#4:2', .9, .5, { tag: '|choir' });
  play('bowwheel', at, 'G3+A#3+D4:2 A3+D4+F#4:1 A#3+D4:1 | G3+A#3+D#4:2 G3+A#3+D4:2', .85, .5); }

// ---- THE MOON (160), B flat: Clair de lune, his bars 1–4 (an eighth of his = two thirds of our beat) ------------------
const MOONLIT = [['', 1], ['D4 F4', 1], ['D5 F5', 4], ['A#4 D5', 4], ['A4 C5', 1], ['A#4 D5', 1], ['A4 C5', 7], ['G4 A#4', 1], ['A4 C5', 1], ['A#4', 1.5], ['D5', 3], ['A#4', 2.5], ['F4 A4', 1], ['G4 A#4', 1], ['F4 A4', 3]];
{ let e = 0; MOONLIT.forEach(([ns, d], i) => { if (ns) chord('dulcimer', MOON + e * 2 / 3, ns.split(' ').reverse(), .64 - .01 * (i % 3), d * 2 / 3 * 1.05); e += d; }); }
bow(MOON, 'Bb:6 F7:6 Bb:6 F7:4 D:2', .3, .3);
play('bass', MOON, 'A#2:6 A2:6 | G2:4 A#2:2 | C2:2 F2:2 D2:2', .36, .36);
play('organ', MOON, 'D4+F4:6 | C4+D#4:6 | D4+F4:6 | C4+D#4:4 D4+F#4:2', .2, .24, { tag: '|choir', hold: 1 });
play('theremin', MOON, 'F5:4 A#5:2 A5:4 F5:2 | G5:4 D5:2 F5:4', .52, .5, { hold: 1 });            // the tune, floating
play('bells', MOON, 'A#4:6 | r:6 | D4:6', .28, .24);

// ---- JUPITER (182): the hymn's first half --------------------------------------------------------------------------------
play('theremin', HYMN - 2, HYMN1, .5, .8, { hold: 1 });
play('horns', HYMN - 2, HYMN1, .44, .8, { up: -12, hold: 1 }); play('bowwheel', HYMN - 2, 'F#4:1 A4:1', .4);
const JUP = [[0, 4, 'G'], [4, 2, 'A'], [6, 2, 'Bm'], [8, 2, 'G'], [10, 2, 'F#m'], [12, 2, 'G'], [14, 2, 'Em'], [16, 2, 'D'], [18, 2, 'sus'], [20, 4, 'A']];
const OG = { D: ['D3', 'A3', 'D4', 'F#4'], G: ['G2', 'D3', 'G3', 'B3', 'D4'], A: ['A2', 'E3', 'A3', 'C#4'], Bm: ['B2', 'F#3', 'B3', 'D4'], 'F#m': ['F#2', 'C#3', 'F#3', 'A3'], Em: ['E2', 'B2', 'E3', 'G3', 'B3'], sus: ['A2', 'D3', 'A3', 'D4'], A7: ['A2', 'E3', 'G3', 'C#4'], 'A7/G': ['G2', 'E3', 'A3', 'C#4'], 'D/F#': ['F#2', 'D3', 'A3', 'D4'], 'D/A': ['A2', 'D3', 'A3', 'F#4'] };
const CR = { D: ['F#4', 'A4', 'D5'], G: ['G4', 'B4', 'D5'], A: ['E4', 'A4', 'C#5'], Bm: ['F#4', 'B4', 'D5'], 'F#m': ['F#4', 'A4', 'C#5'], Em: ['G4', 'B4', 'E5'], sus: ['E4', 'A4', 'D5'], A7: ['G4', 'A4', 'C#5'], 'A7/G': ['E4', 'A4', 'C#5'], 'D/F#': ['F#4', 'A4', 'D5'], 'D/A': ['F#4', 'A4', 'D5'] };
const HP = { D: ['D4', 'F#4', 'A4', 'D5', 'A4', 'F#4'], G: ['B3', 'D4', 'G4', 'B4', 'G4', 'D4'], A: ['A3', 'C#4', 'E4', 'A4', 'E4', 'C#4'], Bm: ['B3', 'D4', 'F#4', 'B4', 'F#4', 'D4'], 'F#m': ['A3', 'C#4', 'F#4', 'A4', 'F#4', 'C#4'], Em: ['G3', 'B3', 'E4', 'G4', 'E4', 'B3'], sus: ['A3', 'D4', 'E4', 'A4', 'E4', 'D4'], A7: ['G4', 'A4', 'C#5', 'E5', 'C#5', 'A4'] };
JUP.forEach(([o, d, c], i) => { const v = .3 + .055 * i;
  chord('organ', HYMN + o, OG[c], v, d - .1); if (i > 2) chord('organ', HYMN + o, CR[c], v * .9, d - .1, '|choir');
  chord('bowwheel', HYMN + o, BW[c], v + .12, d - .15); wheel('harpcolumn', HYMN + o, d, 1 / 3, HP[c], .4 + .04 * i); });
play('glassharp', HYMN, 'B5:4 A5:2 F#5:2 G5:2 A5:2 G5:2 E5:2 F#5:2 | A5:6', .4, .7, { hold: 1 });
play('glassharp', EMPTY, 'F#5+A5:4 | B5:2 A5:2 G5:2 F#5:2', .6, .3, { hold: 1 });
bass(HYMN, 'G2:4 A2:2 B1:2 G2:2 F#2:2 G2:2 E2:2 F#2:2 A2:2 A2:1 A2:1 A2:1 A2:1', .46, .95);
play('bells', HYMN, 'G4:4 A4:2 B4:2 G4:2 A4:2 G4:2 B4:2 D5:2 A4:2 | A4:4', .4, .8);
play('dulcimer', HYMN + 6, 'D3+F#4+D5:2 D3+G4+D5:2 r:2 D3+G4+B4:2 r:2 D3+A4+F#5:2 A3+A4+D5:2 A3+C#5+E5:1 A3+C#5+E5:1 A3+C#5+E5:1 A3+C#5+E5:1', .5, .95);
play('handbells', HYMN + 18, 'A5:1.5 D6:.5 C#6:1 A5:1 | B5:2', .8, .95, { hold: 1 });
play('marimba', HYMN + 12, 'G3+B3:4 E3+B3:2', .4, .5); wheel('marimba', HYMN + 18, 2, .25, ['A3', 'D4', 'E4', 'A4'], .5, .6); wheel('marimba', HYMN + 20, 2, .25, ['A3', 'C#4', 'E4', 'G4'], .6, .75);
play('marimba', HYMN + 22, 'A4:.25 B4:.25 C#5:.25 D5:.25 E5:.25 F#5:.25 G5:.25 G#5:.25', .8, 1);
play('staircase', HYMN + 22, 'F#5:.25 G5:.25 A5:.25 B5:.25 C#6:.25 D6:.25 E6:.25 F#6:.25', .7, .95);
play('riff', HYMN + 20, 'A2:.5 A2:.5 A2:.5 A2:.5 A2:.5 A2:.5 A2:.5 A2:.5', .5, .9, { hold: .5 });

// ---- HOME (208): the tune, whole ---------------------------------------------------------------------------------------------
const HM = [[0, 2, 'D'], [2, 2, 'F#m'], [4, 2, 'Bm'], [6, 2, 'Bm'], [8, 2, 'A7/G'], [10, 2, 'D/F#'], [12, 2, 'Em9'], [14, 2, 'A'],
            [16, 2, 'D/F#'], [18, 2, 'D'], [20, 2, 'G'], [22, 2, 'G'], [24, 2, 'Bm'], [26, 1, 'Em'], [27, 1, 'A7'], [28, 2, 'D'], [30, 2, 'A7']];
OG.Em9 = OG.Em; CR.Em9 = ['E4', 'B4', 'D5'];                                                    // (the hymn's F# is its ninth)
const root = c => ({ Em9: 'Em', 'A7/G': 'A7', 'D/F#': 'D', 'D/A': 'D' })[c] || c;
HM.forEach(([o, d, c]) => { const at = HOME + o, r = root(c);
  chord('organ', at, OG[c], .92, d - .08); chord('organ', at, CR[c], .85, d - .08, '|choir'); chord('bowwheel', at, BW[r], .92, d - .1);
  if (d >= 2) wheel('harpcolumn', at, d, 1 / 3, HP[r], .8);
  chord('riff', at, RF[r === 'A7' || r === 'sus' ? 'A' : r], .95, d - .1); });
play('handbells', HOME, TUNE2, .95, 1, { up: 12, hold: 1 });
play('horns', HOME + 2, HYMN2, .95, 1, { up: -12, hold: 1 }); play('theremin', HOME + 2, HYMN2, .9, 1, { hold: 1 });
play('horns', HOME + 26, 'G3+E4:.9 r:.1 G3+C#4+E4:.9', .95);
play('horns', HOME, 'D3+A3+D4:1.9', .95); chord('horns', HOME + 28, HN.D, 1, 1.9);
bass(HOME, 'D2:1.5 D2:.5 F#2:1.5 F#2:.5 | B1:1.5 B1:.5 A2:1.5 A2:.5 | G2:1.5 G2:.5 F#2:1 D2:1 | E2:1.5 E2:.5 A2:1 G2:1 | F#2:1.5 F#2:.5 D2:1.5 D2:.5 | G2:1.5 G2:.5 G2:1.5 G2:.5 | B1:1.5 B1:.5 E2:1 A2:1 | D2:1.5 D2:.5 A2:1.5 A2:.5', 1);
// the guests, in the held bars
bees(B(53), [['F#5', BUZZ], ['F#5', HUM]], .92, .92, false); bees(B(55), [['B4', BUZZ], ['E5', HUM]], .92); bees(B(57), [['D5', BUZZ], ['D5', HUM]], .95);
play('dulcimer', B(53), 'B4:1 F#5:1 D5:1.5 C#5:.5', 1);                                                                                     // Bach
play('kalimba', B(55), 'r:.3333 D6:.3333 B5:.3333 E6:.3333 B5:.3333 D6:.3333 A5:.3333 B5:.3333 F#5:.3333 A5:.3333 E5:.3333 F#5:.3333', .95);   // Debussy
const block = (at, c, v) => chord('dulcimer', at, { D: ['D3', 'A3', 'F#4', 'D5'], 'F#m': ['A3', 'F#4', 'C#5'], G: ['D3', 'G4', 'B4', 'D5'], A: ['A3', 'G4', 'C#5'], Em: ['G4', 'B4', 'E5'], Bm: ['D3', 'F#4', 'B4', 'F#5'] }[c], v, .9);
for (const [o, c] of [[0, 'D'], [1, 'D'], [2, 'F#m'], [3, 'F#m'], [8, 'A'], [9, 'A'], [10, 'D'], [11, 'D'], [14, 'A'], [16, 'D'], [17, 'D'], [18, 'D'], [19, 'D'], [20, 'G'], [22, 'G'], [24, 'Bm'], [25, 'Bm'], [26, 'Em'], [27, 'A']]) block(HOME + o, c, .88);
for (const [o, ns] of [[0, ['F#4', 'A4', 'D5', 'F#5']], [2, ['F#4', 'A4', 'C#5', 'F#5']], [8, ['E4', 'A4', 'C#5', 'E5']], [10, ['F#4', 'A4', 'D5', 'F#5']], [16, ['F#4', 'A4', 'D5', 'F#5']], [18, ['A4', 'D5', 'E5', 'F#5']], [24, ['F#4', 'B4', 'D5', 'F#5']], [26, ['G4', 'B4', 'E5', 'G5', 'G4', 'A4', 'C#5', 'E5']]]) wheel('marimba', HOME + o, 2, .25, ns, .7);
const LEAFD = (at, v) => { play('dulcimer', at, 'r:.25 D4:.25 A4+A3:.25 D4:.25 F#4:.25 A4+A3:.5 r:.25 | A4+A3:.25 G4:.25 C#5:.25 A4+A3:1.25', v); play('marimba', at, 'r:.25 D5:.25 A5:.25 D5:.25 F#5:.25 A5:.5 C#5:.25 | A5:.25 C#5:.25 E5:.25 A5:1.25', v * .95); };
LEAFD(B(59), 1);                                                                                                                             // Joplin, at home
play('bells', HOME, 'D5:2 A4:2 | B4:4 | G4:2 D5:2 | B4:2 A4:2 | D5:4 | G4:4 | B4:4 | D5:2 A4:2', .9);
play('staircase', B(58) + 3, 'A5:.25 B5:.25 C#6:.25 E6:.25', .8, .95);

// ---- THE CODA (240): the tune's head on Joplin's two chords; THE CLIMB (244): the overture's B flat and C, and this time … ----------
LEAFD(CODA, 1);
const HEAD = 'A4:1.5 D5:.5 C#5:1 A4:1', RISE = 'D5:3 F5:1 | E5:2 G5:2';
play('handbells', CODA, HEAD, 1, 1, { up: 12, hold: 1 }); play('handbells', CLIMB, 'D6:4 | E6:2 G6:2', 1, 1, { hold: 1 }); play('theremin', CODA, `${HEAD} | ${RISE}`, 1, 1, { hold: 1 });
play('horns', CODA, 'A3:1.5 D4:.5 C#4:1 A3:1 | D3+D4:2.9 r:.1 D3+D4:.9 r:.1 | G3+E4+G4:2.9 r:.1 G3+E4:.9', 1);
Object.assign(OG, { Bb: ['A#2', 'F3', 'A#3', 'D4'], C: ['C3', 'G3', 'C4', 'E4'] }); Object.assign(CR, { Bb: ['F4', 'A#4', 'D5'], C: ['G4', 'C5', 'E5'] }); Object.assign(RF, { C: ['C3', 'G3', 'C4'] });
[[0, 2, 'D'], [2, 2, 'A7'], [4, 2, 'Bb'], [6, 2, 'Bb'], [8, 2, 'C'], [10, 2, 'C']].forEach(([o, d, c]) => { chord('organ', CODA + o, OG[c], 1, d - .06); chord('organ', CODA + o, CR[c], .92, d - .06, '|choir'); chord('bowwheel', CODA + o, BW[c], 1, d - .1); chord('riff', CODA + o, RF[c === 'A7' ? 'A' : c], 1, d - .1); if (HP[c]) wheel('harpcolumn', CODA + o, d, 1 / 3, HP[c], .88); });
bass(CODA, 'D2:1.5 D2:.5 A2:1.5 A2:.5 | A#2:1 A#2:1 A#2:1 A#2:1 | C2:1 C2:1 C2:1 C2:.5 C2:.5', 1);
play('bells', CODA, 'D5:2 A4:2 | A#4:2 D5:2 | G4:2 C5:2', .95);
play('dulcimer', CLIMB, 'A#4+D5+F5:1 A#4+D5+F5:1 A#4+D5+F5:1 A#4+D5+F5:1 | G4+C5+E5:1 G4+C5+E5:1 G4+C5+E5:1 G4+C5+E5:1', 1);
wheel('marimba', CLIMB, 4, .25, ['A#3', 'D4', 'F4', 'A#4', 'D5', 'F5', 'D5', 'A#4'], .85, .95); play('marimba', CLIMB + 4, 'C4:.25 E4:.25 G4:.25 C5:.25 E5:.25 G5:.25 E5:.25 C5:.25 | C5:.25 D5:.25 E5:.25 F5:.25 G5:.25 A5:.25 B5:.25 C6:.25', .95, 1);
play('kalimba', CLIMB + 4, 'E5:.5 G5:.5 B5:.5 G5:.5 | E5:.5 G5:.5 B5:.5 D6:.5', .9, 1);
play('staircase', CLIMB + 6, 'G5:.25 A5:.25 B5:.25 C6:.25 D6:.25 E6:.25 F6:.25', .8, 1);

// ---- EMPTYING (252): … the F# --------------------------------------------------------------------------------------------------------
chord('organ', EMPTY, ['D2', 'A2', 'D3', 'A3', 'D4', 'F#4'], 1, 4); chord('organ', EMPTY, ['F#4', 'A4', 'D5'], .95, 4.4, '|choir'); chord('horns', EMPTY, ['D3', 'A3', 'D4', 'F#4'], 1, 3.6);
chord('riff', EMPTY, RF.D, 1, 5); chord('dulcimer', EMPTY, ['D3', 'A3', 'F#4', 'A4', 'D5'], 1, 6); chord('bowwheel', EMPTY, ['D3', 'A3', 'D4', 'F#4'], .95, 3.7);
chord('handbells', EMPTY, ['F#6', 'D6', 'A5'], 1, 4); chord('bells', EMPTY, ['D5', 'A4', 'D4'], 1, 6); put('bass', [EMPTY, 'D2', 1]); chord('marimba', EMPTY, ['D3', 'A3', 'F#4', 'D5'], 1, .5); put('theremin', [EMPTY, 'F#5', .95, 3.8]);
t3(EMPTY + 4, DEB1, .5, .34); t3(EMPTY + 5, 'B4 D5 E5 F#5 C#5 .', .34, .3, 'kalimba'); t3(EMPTY + 9, 'B4 C#5 D5 .', .28, .26, 'kalimba');
play('organ', EMPTY + 4, 'G3+B3+D4:2 F#3+A3+C#4:2 | G3+B3+E4:2 F#3+A3+D4:2', .3, .2, { tag: '|choir', hold: 1 });
bow(EMPTY + 4, 'G:2 F#m:2 Em:2 D:2', .36, .24);
play('bass', EMPTY + 4, 'G2:2 F#2:2 E2:2 D2:2', .44, .34);
play('bells', EMPTY + 10, 'D5:4', .3);
play('musicbox', B(66), 'A5:1.5 D6:.5 C#6:2', .3, .26);

// ---- DRUMS: and the clock ---------------------------------------------------------------------------------------------------------------
const D = {};
const hit = (l, b, v, c) => (D[l] ||= []).push(c ? [r4(b), v2(v), c] : [r4(b), v2(v)]);
const tick = (from, to, v) => { for (let b = from; b < to; b += 2){ hit('hat', b, v * (b % 4 ? .8 : 1)); hit('kick', b, v * (b % 4 ? .2 : .3)); } };             // tick, tock: a second each (track 1's own)
tick(ALONE, CHORALE, .8); tick(CHORALE, B(10), .6); tick(SEA + 2, FORGE, .55); tick(EMPTY + 4, LAST + 1, .8);
const beat = (bar, n, v, { hats = .5, busy = false } = {}) => { for (let i = 0; i < n; i++){ const b = B(bar + i);
  hit('kick', b, v); hit('kick', b + 1.5, v * .6); hit('kick', b + 2, v * .85); if (busy) hit('kick', b + 3.5, v * .6); hit('snare', b + 1, v * .8); hit('snare', b + 3, v * .85);
  for (let x = 0; x < 4; x += hats) hit('hat', b + x, v * (x % 1 ? .34 : .5)); } };
const fill = (at, v = .85) => ['tomHigh', 'tomHigh', 'tomHiMid', 'tomMid', 'tomLow', 'floorHigh', 'floorHigh', 'floorHigh'].forEach((l, i) => hit(l, at + i * .25, v + .02 * i));
for (let j = 0; j < 8; j++) hit('snare', B(11) + 2 + j * .25, .1 + .05 * j);
hit('ride', ARAB, .4); beat(12, 4, .5); for (let j = 0; j < 4; j++) hit('snare', B(15) + 3 + j * .25, .3 + .06 * j);
hit('crash', BEE, .6); beat(16, 3, .68, { hats: .25, busy: true }); hit('kick', B(19), .7); hit('snare', B(19) + 1, .56); fill(B(19) + 2, .55);
// the fugue: a pulse, then the pedals bring the backbeat
for (let b = FUGUE; b < B(24); b++){ hit('hat', b, .3); hit('hat', b + .5, .2); if (b % 2 === 0) hit('kick', b, .44); }
beat(24, 2, .66); hit('ride', FUGUE, .3); for (let j = 0; j < 4; j++) hit('snare', B(25) + 3 + j * .25, .4 + .08 * j);
// the rag: a march for brushes
for (let bar = 26; bar < 30; bar++) for (let b = 0; b < 4; b++){ if (bar === 29 && b === 3) continue; hit('kick', B(bar) + b, .66); hit('snare', B(bar) + b + .5, .4); hit('hat', B(bar) + b, .34); hit('hat', B(bar) + b + .5, .26); hit('hat', B(bar) + b + .75, .18); }
hit('splash', RAG, .5); hit('splash', B(28), .5); hit('kick', B(29) + 3, .85); hit('snare', B(29) + 3, .7); hit('crash', B(29) + 3, .7, .5);
for (let j = 0; j < 8; j++) hit('ride', FORGE - 2 + j * .25, .08 + .03 * j);
// the forge
for (const o of [0, 1.5, 3, 4.5]){ hit('kick', FORGE + o, 1); hit('floorHigh', FORGE + o, 1); hit('snare', FORGE + o, .8); hit('crash', FORGE + o, o % 3 ? .7 : 1); }
fill(FORGE + 6, .85); for (const o of [8.5, 9.5, 10.5, 11.5]){ hit('kick', FORGE + o, 1 - .04 * (o - 8)); hit('floorHigh', FORGE + o, .95 - .04 * (o - 8)); }     // his bass drum, always off the beat
hit('china', FORGE + 8, .85); hit('crash', FORGE + 12, .6); hit('kick', FORGE + 12, .7); hit('kick', FORGE + 12.5, .5); hit('floorHigh', FORGE + 13.5, .4); hit('floorHigh', FORGE + 14.5, .28);
// Jupiter: a drum somewhere behind the hymn, nearer and nearer
for (let b = 0; b < 18; b += 2) hit('floorHigh', HYMN + b, .24 + .025 * b);
for (let b = 8; b < 18; b++) hit('ride', HYMN + b, .16 + .02 * (b - 8));
for (let j = 0; j < 24; j++){ hit('snare', HYMN + 18 + j * .25, .14 + .8 * (j / 24) ** 1.5); if (j % 2 === 0) hit('floorHigh', HYMN + 18 + j * .25, .4 + .02 * j); }
for (let b = 18; b < 24; b++) hit('kick', HYMN + b, .5 + .08 * (b - 18));
// home
for (const b of [52, 54, 56, 58, 59, 60]) hit('crash', B(b), b % 4 ? .85 : 1); beat(52, 3, .95, { busy: true }); fill(B(55) + 2, .8); beat(56, 3, 1, { busy: true }); beat(59, 1, 1); beat(60, 1, 1, { busy: true });
hit('kick', B(55), .95); hit('snare', B(55) + 1, .8); hit('kick', B(55) + 1.5, .6); hit('china', B(56), .5); hit('china', B(58), .6);
for (let b = 0; b < 6; b++){ hit('kick', CLIMB + b, 1); hit('snare', CLIMB + b, b % 2 ? .95 : .7); hit('ride', CLIMB + b + .5, .5); } hit('crash', CLIMB, 1); hit('crash', CLIMB + 4, 1);
fill(CLIMB + 6, .85); hit('kick', CLIMB + 6, 1); hit('kick', CLIMB + 7, 1);
for (const l of ['kick', 'crash', 'snare']) hit(l, EMPTY, 1); hit('splash', EMPTY, .7); hit('floorHigh', EMPTY, .9);
for (const l of Object.keys(D)){ const best = new Map(); for (const e of D[l]){ const o = best.get(e[0]); if (!o || o[1] < e[1]) best.set(e[0], e); } D[l] = [...best.values()].sort((a, b) => a[0] - b[0]); }

// (a pipe sounds once: where the choir has the note, the principal leaves it)
{ const sung = new Set(P.organ.filter(e => e[1].includes('|')).map(e => e[0] + e[1].split('|')[0])); P.organ = P.organ.filter(e => e[1].includes('|') || !sung.has(e[0] + e[1])); }
// (one strike per note per instant: where two lines meet on a pitch the louder one is played)
for (const k of Object.keys(P)){ const best = new Map(); for (const e of P[k]){ const id = e[0] + e[1], o = best.get(id); if (!o || o[2] < e[2]) best.set(id, e); }
  P[k] = [...best.values()].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1])); }

// ---- THE STAGE: track 1's own places (it is the same clock), and the three newcomers in the gaps ------------------------------------
const STAGE = {
  belt: [0, -10, 0], organ: [-22, -26, .35], bells: [22, -27, -.35], staircase: [-35, -16, .9, 3], harpcolumn: [34, -19, -.8, 2],
  bowwheel: [-20, -9, .45], drums: [24, -9, -.3], horns: [-32.5, -1, .95], marimba: [-20.5, 7, .6], bass: [31.5, 5, -1], musicbox: [18.5, 8, -.55],
  dulcimer: [-30, 20, .8], kalimba: [-14, 19, .4], handbells: [28, 20, -.8], theremin: [13.5, 21, -.4], riff: [-20.5, 32.5, .55], glassharp: [20, 33, -.55],
};

// ---- THE WORLD (src/rooms/clocktower.js, and clocktower-home*.js for what only this song has) ------------------------------------------
/** the notes that quote a world: [beat, midi, velocity, voice] from [machine, from, to, gain, voice]…; the belt is 'lead' / 'alto' */
const quote = (...src) => src.flatMap(([k, a, b, g = 1, v = 0]) => {
  const l = k === 'lead' || k === 'alto' ? (() => { let x = k === 'lead' ? 0 : alto.delay; return (k === 'lead' ? lead : alto.notes).map(([n, d, u = 1]) => { const e = [x, n, u]; x += d; return e; }); })() : k === 'drum' ? D.floorHigh.map(([x, u]) => [x, 'C2', u]) : P[k];
  return l.filter(e => e[0] >= a - 1e-6 && e[0] < b - 1e-6).map(e => [r4(e[0]), num(/^[A-G]#?\d/.exec(e[1])[0]), v2((e[2] ?? 1) * g), v]); }).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
const WORLD = {
  day: [[0, .82], [ARAB, 1], [EMPTY + 4, 1], [LAST - 1, 0], [END, 0]], reset: .1,            // the clock's own hour of light; at the end back to before dawn: track 1's first
  grain: [[ALONE, 2], [CHORALE, 1], [ARAB, .5], [SEA, 2], [FORGE, .5], [MOON, 4], [HYMN, 1], [HOME, .125], [EMPTY, 2]], stop: LAST + 2,
  rate: [[0, 1], [ARAB, 2], [SEA, 1], [FORGE, 3], [MOON, 1], [HYMN, 2], [HOME, 5], [EMPTY, 1]], clock: { six: ALONE, beats: 4 },
  pendulum: { release: 0, catch: 256, period: 32 },
  bass: [...Array(12).keys()].map(i => HOME + 4 * i), waves: [[BEE, .6], [FORGE, 1], [FORGE + 3, .8], [HOME, 1.4], [B(56), .9], [CODA, .8], [EMPTY, 1.4]],
  wheels: [[0, 'belt'], [CHORALE, 'organ', 'bells'], [24, 'bowwheel'], [32, 'horns', 'bass', 'handbells', 'musicbox'], [ARAB, 'harpcolumn', 'kalimba', 'drums'], [BEE, 'marimba', 'staircase'], [FUGUE, 'dulcimer'], [SEA, 'glassharp'], [FORGE, 'riff', 'theremin']],
  drain: [-1.5, -5.38], drop: 276,
  tick: [...new Set(D.hat.map(h => h[0]).filter(b => b % 2 === 0 && !(b >= FORGE && b < HYMN)))],
  home: { full: HOME, noon: EMPTY, eclipse: [MOON - 8, MOON + 2, HYMN - 3, HYMN + 4], back: [EMPTY + 4, 2], hours: [6.275, 5.508],
    worlds: [
      { key: 'arabesque', at: ARAB, notes: quote(['harpcolumn', ARAB, BEE], ['kalimba', ARAB, BEE], ['kalimba', B(55), B(56)], ['harpcolumn', EMPTY, LAST], ['kalimba', EMPTY, LAST]) },
      { key: 'bumblebee', at: BEE, notes: quote(['marimba', BEE, FUGUE], ['marimba', B(53), B(54)], ['marimba', B(55), B(56)], ['marimba', B(57), B(58)]) },
      { key: 'little-fugue', at: FUGUE, notes: quote(['dulcimer', FUGUE, B(22)], ['organ', B(22), B(24), 1, 1], ['organ', B(24), RAG, 1, 2], ['lead', FUGUE, RAG, 1, 3], ['dulcimer', B(53), B(54)], ['bass', B(54), CODA, .7, 2], ['horns', B(56), CODA, .8, 1]) },
      { key: 'maple-leaf', at: RAG, notes: quote(['dulcimer', RAG, SEA], ['dulcimer', B(54), B(59), .6], ['dulcimer', B(59), CLIMB]) },
      { key: 'aquarium', at: SEA, notes: quote(['glassharp', SEA, FORGE], ['kalimba', SEA, FORGE, .9, 1], ['musicbox', SEA, FORGE, .8, 1], ['harpcolumn', HOME, CLIMB, .5, 1], ['glassharp', EMPTY, LAST]) },
      { key: 'furnace', at: FORGE, notes: quote(['riff', FORGE, MOON], ['drum', FORGE, MOON, 1, 1], ['riff', HOME, EMPTY + 1, .9]) },
      { key: 'clair-de-lune', at: MOON, notes: quote(['dulcimer', MOON, HYMN], ['theremin', MOON, HYMN, 1, 1], ['bells', HOME, EMPTY + 1, .8]) },
      { key: 'jupiter', at: HYMN, notes: quote(['theremin', HYMN - 2, HOME], ['horns', HYMN - 2, HOME, .8, 1], ['theremin', HOME, EMPTY + 1], ['horns', HOME, CODA, .8, 1]) },
    ] },
};

// ---- THE FILM ----------------------------------------------------------------------------------------
/** a pose [eye, aim, lens] on a machine, in its own terms (as in track 1): `off` rad round from its front, `d` u away, eye height, aim height,
    lens, aim slid `side` u along it */
const on = (k, off, d, y, ay, fov, side = 0) => { const [x, z, yaw] = STAGE[k], a = yaw + off, X = x + side * Math.cos(yaw), Z = z - side * Math.sin(yaw), r = v => +v.toFixed(2);
  return [r(X + d * Math.sin(a)), y, r(Z + d * Math.cos(a)), r(X), ay, r(Z), fov]; };
/** a shot: cut in on b0 and be moving until b1 (more poses, each with its beat, may stand between) */
const shot = (b0, b1, from, ...to) => { const last = to.pop(); return [[b0, 'c', ...from], ...to.map(([b, ...q]) => [b, 'g', ...q]), [b1 - .01, 'g', ...last]]; };
const FILM = [
  // IN: the album's first picture again, in the morning. (Before songTime 0 the player holds beat -5.2: one still frame, port over pad.) Then up: eight pearls
  shot(-10.5, 0, [-10.8, 5.4, 2.6, -8.2, 8, -6, 72], [-5.2, -10.8, 5.4, 2.6, -8.2, 8, -6, 72], [-7, 3.4, 11, 0, 62, -22, 62]),
  // ALONE
  shot(0, 8, [-6, 8.6, 0, -1, 8, -8.6, 42], [-3.2, 7.4, .6, -.8, 7.6, -8.6, 36]),
  shot(8, 16, [0, 17, 64, 0, 28, -96, 58], [0, 12, 50, 0, 30, -96, 60]),
  // CHORALE: the organ breathes in, then the others, one by one
  shot(16, 24, on('organ', .5, 17, 1, 3.5, 54), on('organ', .15, 14, 4, 4, 54)),
  shot(24, 28, on('bowwheel', .5, 12, 2.6, 1, 48), on('bowwheel', .1, 11, 1.4, 1.4, 48)),
  shot(28, 32, [8, 6, 3, -1, 8, -9, 46], [5, 7, 4, -.6, 8, -9, 46]),
  shot(32, 36, on('handbells', .5, 8, .4, -2.6, 42, 2), on('handbells', .2, 7.4, 0, -2.6, 42, -2)),
  shot(36, 40, on('bass', .2, 10, 1.4, 0, 52), on('bass', .4, 10, -1, 0, 52)),
  shot(40, 43, on('musicbox', .5, 11, 2.2, -1, 48), on('musicbox', .1, 9, 1.4, -1.2, 46)),
  shot(43, 48, [-10, 10, 18, 0, 84, -30, 62], [-6, 14, 16, 0, 46, -35, 58]),
  // ARABESQUE
  shot(48, 54, [-9, 35, -7, 0, 41, -35, 48], [2, 38, -10, 0, 41, -35, 44]),
  shot(54, 57, on('harpcolumn', -.6, 10, 3, 1.4, 48), on('harpcolumn', -.9, 7.6, 1.6, 1.6, 48)),
  shot(57, 61, on('kalimba', -.3, 8, 1, -3.6, 48), on('kalimba', .25, 7, .2, -3.6, 48)),
  shot(61, 64, [-3, 1, 12, 0, 22, -20, 62], [0, 1.6, 13, 0, 22, -20, 62]),
  // THE BEE
  shot(64, 69, [-4, 38.5, -16, -2, 39.5, -35, 44], [7, 43, -7, 0, 41, -35, 42]),
  shot(69, 72, on('marimba', -.5, 10, 2.2, -1.6, 50), on('marimba', .1, 9, 1.4, -1.6, 50)),
  shot(72, 75, on('staircase', .3, 10, 5, 1.6, 46, -1), on('staircase', .1, 7, 4, 2, 46, 2)),
  shot(75, 78, on('horns', .4, 9.6, 1.4, 1.6, 58), on('horns', .1, 8.4, 1.8, 2, 58)),
  shot(78, 80, on('drums', .3, 13, 3, 2.7, 56), on('drums', .05, 11.6, 3, 2, 56)),
  // THE FUGUE
  shot(80, 84, [-4, 40, -8, 0, 41, -35, 46], [0, 40, -13, 0, 42, -35, 46]),
  shot(84, 88, on('dulcimer', -.95, 9, 4, -2.6, 46), on('dulcimer', -.6, 7.6, 3, -2.4, 46)),
  shot(88, 92, on('organ', -.3, 15, 1, 4, 54), on('organ', .1, 13, 3, 5, 54)),
  shot(92, 96, [2.5, 45, -17, 1, 44, -35, 44], [-7, 38, -9, 0, 41, -35, 44]),
  shot(96, 100, on('bass', .5, 9, -.6, -.4, 54), on('bass', .2, 8.4, -2.2, .2, 54)),
  shot(100, 104, [-26, 10, 34, 8, 34, -40, 62], [-18, 9, 30, 8, 36, -40, 62]),
  // THE RAG
  shot(104, 107, [-2, 36, -13, -1, 36.5, -35, 46], [1, 42, -9.6, 0, 42.4, -35, 46]),
  shot(107, 112, on('dulcimer', -.4, 10, 2.4, -2.6, 46), on('dulcimer', 0, 8.6, 1.4, -2.6, 46)),
  shot(112, 116, [-9, 10, -1.6, 1.4, 7.6, -8.8, 42], [-6, 7.4, .4, 1.6, 7.4, -8.6, 40]),
  shot(116, 120, [30, 9, 46, -8, 22, -30, 62], [22, 10, 44, -6, 24, -30, 62]),
  // THE SEA
  shot(120, 126, [-9, 41, -9, 0, 41, -35, 46], [5, 39, -8, 0, 41, -35, 44]),
  shot(126, 132, on('glassharp', .4, 7.5, -.6, -3.4, 46), on('glassharp', .1, 6.6, -1.4, -3.2, 46)),
  shot(132, 138, [0, 60, 34, 0, -5, -2, 56], [0, 46, 30, 0, -5, -4, 60]),
  shot(138, 144, [14, 86, -46, 38, 86.5, -66, 50], [19, 90, -45, 38, 87.5, -66, 46]),
  // THE FORGE
  shot(144, 145.5, [5, 34, -8, 0, 41, -35, 44], [4, 34.6, -10, 0, 41, -35, 42]),
  shot(145.5, 147, on('riff', .3, 9, .6, -2.4, 50), on('riff', .15, 8, 0, -2.4, 50)),
  shot(147, 148.5, on('drums', .2, 13, 4, 2, 54), on('drums', .1, 11.6, 3.4, 2, 54)),
  shot(148.5, 150, [-2, 42, -17.6, -1, 41, -35, 44], [0, 42, -18.6, 0, 41.4, -35, 44]),
  shot(150, 152, on('marimba', .5, 9, 1.6, -1.6, 50), on('marimba', .1, 8.4, 1, -1.6, 50)),
  shot(152, 156, on('riff', -.4, 10, -2, -1.4, 56), on('riff', -.1, 9, -2.6, -1, 56)),
  // THE MOON: it goes over the sun
  shot(156, 168, [-5, 13, 47, -1, 38, -60, 58], [160, -7, 14.6, 44, -3, 39, -57, 54], [-13, 19, 36, -11, 42.4, -45, 40]),
  shot(168, 174, on('dulcimer', .8, 11, 2.4, -2, 48), on('dulcimer', .4, 10, 1.6, -2, 48)),
  shot(174, 180, [-10.5, 33, -6, -6.5, 38, -35, 54], [-3, 31.6, -11, -.6, 34.6, -35, 46]),
  shot(180, 184, on('theremin', .6, 8.6, -1.6, -1.4, 50), on('theremin', .2, 7.8, -1, -1.2, 50)),
  // THE HYMN
  shot(184, 190, [-12, 33, -8, 0, 41, -35, 48], [2, 36, -9, 0, 41, -35, 44]),
  shot(190, 196, on('horns', 2.6, 11, 4.5, 1, 56), on('horns', 2.9, 9, 4, 1, 56)),
  shot(196, 201, [10.5, 8.4, -.4, 0, 7.8, -9.4, 46], [7, 7, 1.6, 0, 7.6, -9.4, 46]),
  shot(201, 208, [-12, 3, -1, 30, 40, 50, 74], [-12, 5, 1, 30, 37, 50, 78]),
  // HOME
  shot(208, 216, [30, 34, 100, 0, 30, -8, 54], [78, 76, 206, 0, 25, -4, 44]),
  shot(216, 220, [-8, 5, 4, 0, 9, -9, 52], [-4, 4, 6, 1, 10, -9, 54]),
  shot(220, 224, on('marimba', -.4, 11, -1.6, 2, 62), on('marimba', 0, 10, -2, 3, 62)),
  shot(224, 230, [-30, 16, 70, 2, 34, -20, 60], [-14, 14, 66, 2, 35, -20, 60]),
  shot(230, 234, on('handbells', .35, 9.5, 3.4, -2.8, 44), on('handbells', -.1, 8.5, 2.2, -2.8, 44)),
  shot(234, 240, [0, 72, 26, 0, -5, -2, 56], [0, 50, 24, 0, -5, -4, 60]),
  shot(240, 244, on('drums', .3, 13, 3, 2.7, 56), on('drums', -.2, 11, 3.4, 2.5, 56)),
  shot(244, 252, [-40, 30, 96, 4, 34, -16, 52], [30, 40, 104, -2, 33, -12, 54]),
  // EMPTY: XII, and its shadow comes down the aisle. Then a tick, a world, an hour
  shot(252, 258, [0, 1.6, 62, 0, 34, -96, 62], [0, 2.4, 65, 0, 35, -96, 62]),
  shot(258, 264, [46, 46, 118, 0, 34, -8, 52], [43, 44, 113, 0, 37, -8, 52]),
  shot(264, 268, [0, 20, 58, 0, 40, -96, 56], [0, 18, 52, 0, 40, -96, 56]),
  // LAST: one tick, one note; and down after it
  shot(268, 278.4, [-4.8, 7.8, 3.6, -.4, 9.2, -8.6, 52], [272, -4.4, 7.6, 1.8, -1, 8, -8, 46], [274, -4.4, 8.4, 1.6, -1, 9, -7.8, 46], [275, -4.4, 8.5, 1.4, -.9, 7.4, -7, 45], [276, -3.4, 7.4, .6, -.9, 1.4, -6.2, 45], [277, -2.2, 4.6, -1.4, -1.4, -5.2, -5.2, 46], [-1.6, 1.6, -2.4, -1.5, -5.5, -5, 44]),
].flat();

export default {
  label: 'Home', sub: 'the marble\'s tune, with every world it came through',
  bpm: 120, barBeats: 4,
  scale: ['D', 'E', 'F#', 'G', 'A', 'B', 'C#', 'A#'],
  room: 'clocktower',
  album: { n: 10, note: 'D4' },
  stage: STAGE,
  world: WORLD,
  mix: {                                                                              // (measured machine by machine, section by section: docs/album/home.md)
    organ: [[0, .7], [BEE, .45], [FUGUE, .75], [SEA, .75], [FORGE, .32], [MOON, .75], [HYMN, .38], [HOME, .22], [EMPTY, .4], [EMPTY + 3, .8]],
    bowwheel: [[0, 1], [ARAB, .75], [SEA, .85], [FORGE, .55], [MOON, .9], [HYMN, .7], [HOME, .5], [EMPTY, .6], [EMPTY + 3, 1]],
    horns: [[0, .55], [FORGE, .55], [HYMN - 2, .6], [HOME, .46], [CLIMB, .3], [EMPTY, .4]],
    bass: [[0, 1], [ARAB, .72], [FORGE, .8], [MOON, 1], [HYMN, .7], [HOME, .62], [EMPTY + 3, 1]],
    handbells: [[0, .7], [HYMN, .6], [HOME, .6]],
    bells: [[0, .7], [FORGE, .6], [MOON, .8], [HOME, .5], [EMPTY + 3, .8]],
    musicbox: .8, kalimba: [[0, .5], [SEA, .3], [B(55), .5], [CLIMB, .32], [EMPTY + 3, .4]], theremin: [[0, .55], [HYMN - 2, .8], [HOME, .7]], glassharp: [[0, .95], [HYMN, .5]],
    harpcolumn: [[0, .9], [HYMN, .55], [HOME, .5], [EMPTY, .9]],
    marimba: [[0, .4], [BEE, .42], [RAG, .3], [SEA, .33], [FORGE, .6], [HYMN, .35], [HOME, .3], [CLIMB, .28]],
    staircase: .5, dulcimer: [[0, .85], [RAG, .62], [FORGE, .8], [MOON, 1], [HYMN, .6], [HOME, .46]], riff: [[0, 1], [HOME, .55]],
  },
  master: { near: .25, trim: .6, fade: .8,
    gain: [[0, -0.1], [CHORALE, -0.6], [B(8), -1.6], [ARAB, -2.6], [BEE, -2.6], [RAG, -2.1], [SEA - .2, -2.1], [SEA, -1.1], [FORGE - .2, -2.1], [FORGE, -1.1], [MOON - 2, -1.6], [MOON, -1.6], [HYMN, -1.6], [HYMN + 14, -3.1], [HOME - .2, -3.6], [HOME, -1.7], [EMPTY, -1.5], [EMPTY + 4, -1.1], [274, -.2], [275.3, -45], [END + 4, -45]],     // (shut before 275.56: the next lap's marble lands on its pad there, a D nobody has written)
    width: [[0, 0], [HOME - .1, 0], [HOME, 2], [EMPTY + 3, 2], [EMPTY + 8, 0], [END, 0]] },
  film: FILM, filmCarry: true,                        // [beat, cut | glide, eye, aim, lens]; a move is already under way at its cut
  melody: lead, alto, parts: P, drums: D,
};
export const _form = { ALONE, CHORALE, ARAB, BEE, FUGUE, RAG, SEA, FORGE, MOON, HYMN, HOME, CODA, CLIMB, EMPTY, LAST, END };
