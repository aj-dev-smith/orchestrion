/* LITTLE FUGUE IN G MINOR, BWV 578. Johann Sebastian Bach (c. 1703–07, public domain): all 68 bars, all
   four voices, every note where he put it. Nothing is added to the counterpoint except one guest (below),
   octave doublings (the pedal at 16', as an organ sounds it), his trill signs written out, and more of the
   G major of his own last chord.

   THE LOOM. Four voices are four threads, and a thread keeps its colour and its machines from its first
   entry to the last chord:
       SOPRANO  crimson   harp column + kalimba, hand over hand · staircase (the bright half) · bow wheel (what it holds)
       ALTO     green     marble grand (every note) · tongue drum · glass harp (what it holds)
       TENOR    amber     marimba (every note) · bellows horns (what it holds, and its subjects)
       PEDAL    blue      light organ (every note, held) · pogo bass (the same line at 16')
       THE MARBLE  gold   the belt. It is the shuttle: it carries THE SUBJECT, whichever thread has it,
                          and between entries the line you would hum. Its own tune, on bells, is the guest.
   So the eye has two rules: follow the colour to follow a voice; follow the marble to follow the subject.

   TIME. 4/4 at 116. A bar here is Bach's bar (1-based, as printed); at(bar) gives its beat. The last bar
   and the last chord are held back: bar 67 is five beats long, not four, and the chord rings for eleven.

   THE ENTRIES          bar      voice      key
       1  subject       1        soprano    G minor     alone
       2  answer        6        alto       D minor
       3  subject       12½      tenor      G minor
       4  answer        17½      pedal      D minor     all four now
          episode 1     22       falling fifths, hands only
       5  subject       25/26    a false start in the tenor, then the soprano, over a pedal D
          episode 2     31
       6  subject       33       alto, B flat major; the tenor steals it at bar 34, beat 4
          episode 3     38
       7  subject       41       pedal, B flat major: the sun
          (44, beat 4)           THE MARBLE'S TUNE, on bells, over his cadence into B flat: 5 1' 7 5 | 6 3. It fits
                                 without moving a note of either
          episode 4     46
       8  subject       50½      soprano, C minor: the quiet place
          episode 5     55       the thread thins to a whisper, then climbs (58) to the high B flat (61)
       9  subject       63½      pedal, G minor: everyone
          the chord     68       G major */

// ---- notation -----------------------------------------------------------------------------------
/* one line a bar: '4:G4 D5 6:Bb4 2:A4' = lengths in sixteenths, sticky; r a rest, ~ tied on, t his trill sign.
   Flats are written as flats, as he did */
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, NM = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const num = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
const name = k => NM[k % 12] + (Math.floor(k / 12) - 1);
const r4 = x => +x.toFixed(4), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), v2 = x => +clamp(x, .05, 1).toFixed(2);
/** a voice's text → [{ q: sixteenths from bar 1, n: midi, d: sixteenths, tr }] */
function voice(text){
  const out = []; let tie = false;
  for (const line of text.trim().split('\n')){
    const [bar, body] = line.split('|'); let q = (+bar - 1) * 16, d = 0; const end = q + 16;
    for (let tok of body.trim().split(/\s+/)){
      const m = /^([\d.]+):(.*)$/.exec(tok); if (m){ d = +m[1]; tok = m[2]; }
      if (tok !== 'r'){
        const e = { q, n: num(tok.replace(/[t~]/g, '')), d, tr: /t/.test(tok) }, last = out.at(-1);
        if (tie && last.n === e.n && Math.abs(last.q + last.d - q) < 1e-9) last.d += d; else out.push(e);
        tie = tok.endsWith('~');
      }
      q += d;
    }
    if (Math.abs(q - end) > 1e-9) throw new Error(`little-fugue: bar ${bar} is ${q - end + 16} sixteenths long`);
  }
  return out;
}

// ---- BACH ----------------------------------------------------------------------------------------
const SOPRANO = voice(`
   1 | 4:G4 D5 6:Bb4 2:A4
   2 | 2:G4 Bb4 A4 G4 F#4 A4 4:D4
   3 | 2:G4 D4 A4 D4 Bb4 1:A4 G4 2:A4 D4
   4 | 2:G4 1:D4 G4 2:A4 1:D4 A4 2:Bb4 1:A4 G4 A4 D4 D5 C5
   5 | 1:Bb4 A4 G4 Bb4 A4 G4 F#4 A4 G4 D4 G4 A4 Bb4 C5 D5 E5
   6 | 1:F5 E5 D5 F5 E5 D5 C#5 E5 2:D5 A4 D5 E5
   7 | 1:F5 G5 F5 G5 3:G5t 0.5:F5 G5 1:A5 G5 A5 Bb5 A5 G5 F5 E5
   8 | 1:F5 A5 G5 A5 C#5 A5 G5 A5 D5 A5 G5 A5 C#5 A5 G5 A5
   9 | 1:F5 D5 C#5 D5 G5 D5 C#5 D5 A5 D5 C#5 D5 G5 D5 C#5 D5
  10 | 2:A4 F5 G4 E5 F4 A4 D5 F5
  11 | 2:Eb5 A5 r Eb5 D5 G5 r D5
  12 | 1:C5 Bb4 C5 D5 C5 A5 G5 A5 Bb4 G5 F#5 G5 A4 F#5 E5 F#5
  13 | 8:G5 r
  14 | 8:r 1:Bb4 D5 C5 D5 F#4 D5 C5 D5
  15 | 1:G4 D5 C5 D5 F#4 D5 C5 D5 4:Bb4 C5
  16 | 4:D5 C5 2:r Bb4 r A4
  17 | 2:r D4 1:G4 A4 Bb4 G4 2:A4 D5 C#5 E5
  18 | 1:A5 Bb5 A5 G5 F5 E5 D5 C#5 2:D5 r Bb5 r
  19 | 2:E5 4:r 2:A5 8:A5t~
  20 | 16:A5~
  21 | 9:A5 1:G5 A5 Bb5 A5 G5 F5 E5
  22 | 8:F5 2:r D5 G5 F5
  23 | 10:Eb5 2:C5 F5 Eb5
  24 | 5:D5 1:G5 F#5 G5 5:C5 1:Bb4 A4 C5
  25 | 1:Bb4 A4 G4 Bb4 A4 G4 F#4 A4 G4 D4 E4 F#4 G4 D4 G4 A4
  26 | 1:Bb4 G4 Bb4 C5 D5 A4 D5 C5 6:Bb4 2:A4
  27 | 2:G4 Bb4 A4 G4 F#4 A4 4:D4
  28 | 2:G4 D4 A4 D4 Bb4 1:A4 G4 2:A4 D4
  29 | 2:G4 1:D4 G4 2:A4 1:D4 A4 2:Bb4 1:A4 G4 A4 D4 D5 C5
  30 | 1:Bb4 A4 G4 Bb4 A4 G4 F#4 A4 G4 Bb4 C5 D5 Eb5 Bb4 A4 G4
  31 | 1:F#4 A4 Bb4 C5 D5 A4 G4 F4 Eb4 G4 A4 Bb4 C5 G4 F4 Eb4
  32 | 1:D4 F4 G4 A4 Bb4 D5 C5 Bb4 A4 C5 D5 Eb5 F5 G5 F5 Eb5
  33 | 1:D5 F5 Eb5 D5 C5 Bb4 A4 C5 Bb4 F4 G4 A4 Bb4 C5 Bb4 C5
  34 | 1:D5 E5 D5 E5 3:E5t 0.5:D5 E5 1:F5 Eb5 F5 G5 F5 Eb5 D5 C5
  35 | 1:D5 F5 Eb5 F5 A4 F5 Eb5 F5 Bb4 F5 Eb5 F5 A4 F5 Eb5 F5
  36 | 1:D5 Bb4 A4 Bb4 Eb5 Bb4 A4 Bb4 F5 Bb4 A4 Bb4 Eb5 Bb4 A4 Bb4
  37 | 1:Bb4 C5 D5 Bb4 Eb5 D5 C5 Eb5 D5 C5 D5 Eb5 D5 C5 Bb4 D5
  38 | 1:C5 Bb4 C5 D5 C5 Bb4 A4 C5 Bb4 A4 Bb4 C5 Bb4 A4 G4 Bb4
  39 | 2:A4 F5 r Ab4 G4 Eb5 r G4
  40 | 2:F4 D5 r F4 1:Eb4 G4 C5 Bb4 A4 G4 F4 Eb4
  41 | 1:D4 Eb4 F4 G4 A4 Bb4 C5 A4 Bb4 F4 G4 A4 Bb4 C5 Bb4 C5
  42 | 1:D5 E5 D5 E5 3:E5t 0.5:D5 E5 1:F5 E5 F5 G5 2:F5 F5
  43 | 16:F5t~
  44 | 16:F5~
  45 | 1:F5 Eb5 F5 G5 3:C5 1:A5 Bb5 A5 Bb5 C6 Bb5 A5 G5 F5
  46 | 1:Eb5 D5 Eb5 F5 Eb5 D5 C5 Bb4 A5 G5 A5 Bb5 A5 G5 F5 Eb5
  47 | 1:D5 C5 D5 Eb5 D5 C5 Bb4 A4 G5 F5 G5 Ab5 G5 F5 Eb5 D5
  48 | 1:C5 B4 C5 D5 C5 D5 Eb5 C5 5:F5 1:Ab5 G5 F5
  49 | 9:Eb5 1:C5 D5 Eb5 F5 G5 Ab5 F5
  50 | 1:B4 C5 D5 B4 2:G4 r 4:C5 G5
  51 | 6:Eb5 2:D5 C5 Eb5 D5 C5
  52 | 2:B4 D5 4:G4 2:C5 G4 D5 G4
  53 | 2:Eb5 1:D5 C5 2:D5 G4 C5 1:G4 C5 2:D5 1:G4 D5
  54 | 2:Eb5 1:D5 C5 D5 G4 G5 F5 Eb5 D5 C5 Eb5 D5 C5 B4 D5
  55 | 1:C5 G5 Eb5 G5 C5 Eb5 G4 Bb4 A4 C5 A4 C5 F4 A4 C4 Eb4
  56 | 1:D4 F5 D5 F5 Bb4 D5 F4 A4 G4 Bb4 G4 Bb4 Eb4 G4 Bb3 D4
  57 | 1:C4 Eb5 C5 Eb5 A4 C5 E4 G4 F#4 A4 F#4 A4 D4 F#4 A3 C4
  58 | 2:Bb3 G4 A3 F#4 4:G4 r
  59 | 1:G4 Bb4 A4 G4 D5 A4 D4 C5 Bb4 D5 C5 Bb4 F5 C5 F4 Eb5
  60 | 1:D5 F5 Eb5 D5 G5 D5 G4 F5 E5 G5 F5 E5 A5 E5 A4 G5
  61 | 4:F#5 2:G5 A5 8:Bb5~
  62 | 4:Bb5 8:A5 4:G5~
  63 | 4:G5 F#5 G5 r
  64 | 2:r D5 G5 A5 1:Bb5 A5 G5 A5 F#5 G5 F#5 G5
  65 | 1:A5 G5 F#5 E5 D5 C5 Bb4 A4 Bb4 D5 C5 D5 F#4 D5 C5 D5
  66 | 1:G4 D5 C5 D5 F#4 D5 C5 D5 Bb4 G4 F#4 G4 C5 G4 F#4 G4
  67 | 1:D5 G4 F#4 G4 C5 G4 F#4 G4 2:Bb4 G5 A4 F#5
  68 | 16:G5`);
const ALTO = voice(`
   6 | 4:D4 A4 6:F4 2:E4
   7 | 2:D4 F4 E4 D4 C#4 E4 4:A3
   8 | 2:D4 A3 E4 A3 F4 1:E4 D4 2:E4 A3
   9 | 2:D4 1:A3 D4 2:E4 1:A3 E4 2:F4 1:E4 D4 E4 A3 A4 G4
  10 | 1:F4 E4 D4 F4 E4 D4 C#4 E4 D4 A3 D4 E4 F4 G4 A4 B4
  11 | 1:C5 Bb4 C5 D5 C5 Bb4 A4 C5 Bb4 A4 Bb4 C5 Bb4 A4 G4 Bb4
  12 | 2:A4 G4 F#4 D4 4:G4 r
  13 | 2:r D4 G4 A4 1:Bb4 C5 Bb4 C5 3:C5t 0.5:Bb4 C5
  14 | 1:D5 C5 D5 Eb5 D5 C5 Bb4 A4 2:D4 r C4 r
  15 | 2:D4 r C4 3:r 1:G4 F#4 G4 r G4 F#4 G4
  16 | 1:r G4 F#4 G4 r G4 F#4 G4 4:D4 C4
  17 | 4:Bb3 12:r
  22 | 2:r A4 D5 C5 8:Bb4~
  23 | 2:Bb4 G4 C5 Bb4 8:A4~
  24 | 4:A4 8:G4 4:F#4
  25 | 2:G4 14:r
  33 | 4:Bb3 F4 6:D4 2:C4
  34 | 2:Bb3 D4 C4 Bb3 A3 C4 r F4
  35 | 16:F4~
  36 | 16:F4
  45 | 10:r 2:F4 Bb4 A4
  46 | 10:G4 2:C4 A4 G4
  47 | 10:F4 2:Bb3 G4 F4
  48 | 9:Eb4 1:Eb4 D4 C4 4:B3
  49 | 4:C4 6:r 2:C4 Ab4 F4~
  50 | 5:F4 1:F4 Eb4 D4 Eb4 D4 C4 Eb4 D4 C4 B3 D4
  51 | 1:C4 G3 C4 D4 Eb4 F4 Eb4 F4 G4 Eb4 C4 G4 Ab4 F4 G4 Ab4
  52 | 1:D4 Eb4 D4 C4 2:B3 D4 8:G3~
  53 | 16:G3~
  54 | 10:G3 2:G4 1:F4 Eb4 D4 F4
  55 | 4:Eb4 6:r 2:C4 A3 F3
  56 | 10:Bb3 2:Bb3 G3 Eb3
  57 | 10:A3 2:A3 F#3 D3
  58 | 4:G3 r 1:G3 Bb3 A3 G3 D4 A3 D3 C4
  59 | 2:Bb3 D4 A3 4:D4 2:G4 C4 F4~
  60 | 2:F4 F4 D4 4:G4 2:G4 E4 A4~
  61 | 1:A4 Eb5 D5 C5 Bb4 D5 A4 D5 G4 Ab5 G5 F5 G5 F5 Eb5 D5
  62 | 8:Eb5 D5
  63 | 8:C5 1:Bb4 D5 C5 Bb4 A4 Bb4 G4 A4
  64 | 1:Bb4 C5 Bb4 C5 D5 Eb5 D5 C5 2:Bb4 D5 C5 Bb4
  65 | 4:A4 2:r D4 8:D4t~
  66 | 16:D4~
  67 | 10:D4 4:Eb4 2:D4
  68 | 16:D4`);
const TENOR = voice(`
  12 | 8:r 4:G3 D4
  13 | 6:Bb3 2:A3 G3 Bb3 A3 G3
  14 | 2:F#3 A3 4:D3 2:G3 D3 A3 D3
  15 | 2:Bb3 1:A3 G3 2:A3 D3 G3 1:D3 G3 2:A3 1:D3 A3
  16 | 2:Bb3 1:A3 G3 A3 D3 D4 C4 Bb3 A3 G3 Bb3 A3 G3 F#3 A3
  17 | 1:G3 D3 G3 A3 Bb3 C4 D4 E4 F4 E4 D4 F4 E4 D4 C#4 E4
  18 | 2:D4 A3 D4 E4 1:F4 G4 F4 G4 3:G4t 0.5:F4 G4
  19 | 1:A4 G4 A4 Bb4 A4 G4 F4 E4 F4 A4 G4 A4 C#4 A4 G4 A4
  20 | 1:D4 A4 G4 A4 C#4 A4 G4 A4 F4 D4 C#4 D4 G4 D4 C#4 D4
  21 | 1:A4 D4 C#4 D4 G4 D4 C#4 D4 2:F4 1:E4 D4 3:C#4t 1:D4
  22 | 1:D4 C4 D4 E4 D4 C4 Bb3 A3 G3 F3 G3 A3 G3 F3 Eb3 D3
  23 | 1:C4 Bb3 C4 D4 C4 Bb3 A3 G3 F3 Eb3 F3 G3 F3 Eb3 D3 C3
  24 | 1:Bb2 Bb3 C4 D4 4:Eb4 1:r A3 Bb3 C4 4:D4
  25 | 4:G3 D4 6:Bb3 2:A3
  26 | 1:G3 Bb3 A3 G3 F#3 G3 E3 F#3 G3 D3 E3 F#3 G3 D3 G3 A3
  27 | 1:Bb3 C4 Bb3 C4 3:C4t 0.5:Bb3 C4 1:D4 C4 D4 Eb4 D4 C4 Bb3 A3
  28 | 1:Bb3 D4 C4 D4 F#3 D4 C4 D4 G3 D4 C4 D4 F#3 D4 C4 D4
  29 | 1:Bb3 G3 F#3 G3 C4 G3 F#3 G3 D4 G3 F#3 G3 C4 G3 F#3 G3
  30 | 2:G3 Bb3 1:C4 Bb3 A3 C4 5:Bb3 1:D4 C4 Bb3
  31 | 5:A3 1:C4 Bb3 A3 5:G3 1:Bb3 A3 G3
  32 | 6:F3 2:E3 F3 Eb3 D3 C3
  33 | 4:Bb2 6:r 2:C4 Bb3 A3
  34 | 8:G3 4:F3 F3
  35 | 2:Bb3 F3 C4 F3 D4 1:C4 Bb3 2:C4 F3
  36 | 2:Bb3 1:F3 Bb3 2:C4 1:F3 C4 2:D4 1:C4 Bb3 C4 F3 F4 Eb4
  37 | 1:D4 C4 Bb3 D4 C4 Bb3 A3 C4 2:Bb3 G4 r G3
  38 | 2:A3 F4 r F3 G3 F4 C4 E4
  39 | 1:F4 Eb4 F4 G4 F4 Eb4 D4 F4 Eb4 D4 Eb4 F4 Eb4 D4 C4 Eb4
  40 | 1:D4 C4 D4 Eb4 D4 C4 Bb3 D4 C4 Bb3 C4 D4 C4 Bb3 A3 C4
  41 | 1:Bb3 C4 D4 Bb3 C4 D4 Eb4 C4 D4 C4 Bb3 C4 D4 Eb4 D4 Eb4
  42 | 1:F4 G4 F4 G4 3:G4t 0.5:F4 G4 1:A4 G4 A4 Bb4 A4 G4 F4 Eb4
  43 | 1:D4 F4 Eb4 F4 A3 F4 Eb4 F4 Bb3 F4 Eb4 F4 A3 F4 Eb4 F4
  44 | 1:D4 Bb4 A4 Bb4 Eb4 Bb4 A4 Bb4 F4 Bb4 A4 Bb4 Eb4 Bb4 A4 Bb4
  45 | 1:Bb4 D5 C5 Bb4 A4 G4 F4 Eb4 8:D4~
  46 | 2:D4 G3 C4 Bb3 8:A3~
  47 | 2:A3 F3 Bb3 A3 8:G3~
  48 | 2:G3 Eb3 Ab3 G3 4:F3 G3~
  49 | 1:G3 G3 A3 B3 C4 D4 Eb4 C4 8:Ab3
  50 | 2:G3 A3 4:B3 2:C4 6:r
  55 | 2:r G3 Eb3 C3 4:F3 r
  56 | 2:r F3 D3 Bb2 4:Eb3 r
  57 | 2:r Eb3 C3 A2 4:D3 r
  58 | 1:G2 Bb2 A2 G2 D3 A2 D2 C3 2:Bb2 D3 F#2 D3
  59 | 4:G3 F#3 G3 A3
  60 | 4:Bb3 B3 C4 C#4
  61 | 4:D4 2:E4 F#4 4:G4 2:A4 Bb4
  62 | 1:C5 G4 F4 Eb4 C5 A4 F4 A4 Bb3 F4 Eb4 D4 Bb4 G4 Eb4 G4
  63 | 1:A3 Eb4 D4 C4 A4 F#4 D4 F#4 G3 Bb3 D4 G4 F#4 G4 E4 F#4
  64 | 6:G4 2:F#4 4:G4 2:A4 D4
  65 | 4:D4 2:r F#3 G3 r C4 r
  66 | 2:Bb3 r C4 r Bb3 r A3 r
  67 | 2:G3 r A3 r G3 Bb3 C4 A3
  68 | 16:B3`);
const PEDAL = voice(`
  17 | 8:r 4:D3 A3
  18 | 6:F3 2:E3 D3 F3 E3 D3
  19 | 2:C#3 E3 4:A2 2:D3 A2 E3 A2
  20 | 2:F3 1:E3 D3 2:E3 A2 D3 1:A2 D3 2:E3 1:A2 E3
  21 | 2:F3 1:E3 D3 2:E3 A2 D3 G2 4:A2
  22 | 4:D2 12:r
  26 | 10:r 2:G2 G3 F3
  27 | 2:Eb3 r Eb2 r D2 D3 4:D3t~
  28 | 16:D3~
  29 | 16:D3~
  30 | 12:D3 4:C3~
  31 | 4:C3 8:Bb2 4:A2
  32 | 2:Bb2 A2 4:G2 F2 r
  41 | 4:Bb2 F3 6:D3 2:C3
  42 | 2:Bb2 D3 C3 Bb2 A2 C3 4:F2
  43 | 2:Bb2 F2 C3 F2 D3 1:C3 Bb2 2:C3 F2
  44 | 2:Bb2 1:F2 Bb2 2:C3 1:F2 C3 2:D3 1:C3 Bb2 2:C3 F2
  45 | 2:D3 Eb3 F3 F2 4:Bb2 r
  46 | 4:C3 r F2 r
  47 | 4:Bb2 r Eb2 r
  48 | 4:Ab2 r D2 G2
  49 | 4:C2 r F2 r
  50 | 16:G2
  51 | 2:C2 G2 C3 D3 4:Eb3 F3
  52 | 5:G3 1:G3 F3 G3 Eb3 G3 F3 G3 B2 G3 F3 G3
  53 | 1:C3 G3 F3 G3 B2 G3 F3 G3 Eb3 C4 B3 C4 F3 C4 B3 C4
  54 | 1:G3 C4 B3 C4 G3 B3 A3 B3 2:C3 Eb3 F3 G3
  55 | 4:C3 12:r
  63 | 8:r 4:G3 D4
  64 | 6:Bb3 2:A3 G3 Bb3 A3 G3
  65 | 2:F#3 A3 4:D3 2:G3 D3 A3 D3
  66 | 2:Bb3 1:A3 G3 2:A3 D3 G3 1:D3 G3 2:A3 1:D3 A3
  67 | 2:Bb3 1:A3 G3 2:A3 D3 G3 Eb3 C3 D3
  68 | 16:G2`);
const V = { S: SOPRANO, A: ALTO, T: TENOR, B: PEDAL };

// ---- time -------------------------------------------------------------------------------------------
/* bar 67 holds back: its eight quavers are 1 1 1 1⅛ 1¼ 1⅜ 1½ 1¾ long (five beats in all) */
const RIT = [1, 1, 1, 1.125, 1.25, 1.375, 1.5, 1.75], R0 = 66 * 16;
const beatOf = q => { if (q <= R0) return q / 4; let b = R0 / 4, x = q - R0;
  for (const k of RIT){ if (x <= 2) return b + x * k / 4; b += k / 2; x -= 2; } return b + x / 4; };
/** a printed bar (44.75 = bar 44, beat 4) → its beat */
const at = bar => r4(beatOf((bar - 1) * 16));
const CHORD = at(68), END = CHORD + 11;

// ---- who has the subject ------------------------------------------------------------------------------
const ENTRIES = [
  { n: 1, voice: 'S', from: 1, to: 6, key: 'G minor' }, { n: 2, voice: 'A', from: 6, to: 11, key: 'D minor' },
  { n: 3, voice: 'T', from: 12.5, to: 17.5, key: 'G minor' }, { n: 4, voice: 'B', from: 17.5, to: 22.25, key: 'D minor' },
  { n: 5, voice: 'T', from: 25, to: 26, key: 'G minor', false: true }, { n: 5, voice: 'S', from: 26, to: 30.5, key: 'G minor' },
  { n: 6, voice: 'A', from: 33, to: 34.75, key: 'B flat major' }, { n: 6, voice: 'T', from: 34.75, to: 38, key: 'B flat major' },
  { n: 7, voice: 'B', from: 41, to: 45.75, key: 'B flat major' }, { n: 8, voice: 'S', from: 50.5, to: 55.0625, key: 'C minor' },
  { n: 9, voice: 'B', from: 63.5, to: 68, key: 'G minor' },
];
const subj = (v, q) => ENTRIES.some(e => e.voice === v && q >= (e.from - 1) * 16 - 1e-9 && q < (e.to - 1) * 16 - 1e-9);

// ---- how loud ------------------------------------------------------------------------------------------
/* the whole arc, by printed bar: it fills voice by voice, dips for the episodes, shines at 41, goes down to a
   whisper at 55, and from 58 climbs without a step back to the last entry */
const ARC = [[1, .52], [5, .6], [6, .56], [11, .62], [12.5, .6], [17, .68], [17.5, .78], [21.5, .82], [22, .62], [25, .58], [26, .66], [29, .74], [30.5, .66], [32.9, .44],
  [33, .5], [36, .58], [38, .56], [40.9, .7], [41, .8], [44.5, .9], [46, .8], [49, .52], [50.4, .4], [50.5, .46], [54, .48], [55, .36], [57.9, .32], [58, .4], [59, .54], [61, .82], [62, .9], [63.4, .84],
  [63.5, .92], [66, .96], [67.9, 1], [68, 1]];
const arc = q => { const b = q / 16 + 1; let i = 0; while (i < ARC.length - 1 && ARC[i + 1][0] <= b) i++; const [x0, y0] = ARC[i], n = ARC[i + 1]; return n ? y0 + (n[1] - y0) * (b - x0) / (n[0] - x0) : y0; };
const pulse = q => { const x = ((q % 16) + 16) % 16; return x === 0 ? 1 : x === 8 ? .98 : x % 4 === 0 ? .94 : x % 2 === 0 ? .88 : .8; };   // the bar's own weight
const loud = (v, q) => arc(q) * pulse(q) * (subj(v, q) ? 1 : .72);                                                    // the subject stands in front

// ---- the machines ----------------------------------------------------------------------------------------
/* his short trills written out, for the machines only (the cloth keeps his note): G5 of three sixteenths → G A G, the
   upper note the next one up in the key of the bar */
const UP = { 79: 81, 76: 77, 72: 74, 67: 69, 60: 62, 61: 62 };
const sung = Object.fromEntries(Object.entries(V).map(([v, L]) => [v, L.flatMap(e => e.tr && e.d === 3 ? [{ ...e, d: 1 }, { q: e.q + 1, n: UP[e.n], d: 1, soft: true }, { q: e.q + 2, n: e.n, d: 1, soft: true }] : [e])]));
const P = {};
/** machine k plays a voice from bar a up to bar b. set: its keys · min / max: only notes this long · pick: any test ·
    oct · g: level · hold: how much of a note is held · cap: the longest it holds (beats) */
function play(k, v, a, b, { set, min = 0, max = 1e9, pick, oct = 0, g = 1, hold = .94, cap = 1e9 } = {}){
  const L = sung[v], q0 = (a - 1) * 16, q1 = (b - 1) * 16;
  L.forEach((e, i) => {
    if (e.q < q0 - 1e-9 || e.q >= q1 - 1e-9 || e.d < min || e.d > max || (set && !set.has(e.n)) || (pick && !pick(e, i, L))) return;
    const t = beatOf(e.q), d = beatOf(e.q + e.d) - t;
    (P[k] ||= []).push([r4(t), name(e.n + 12 * oct), v2(loud(v, e.q) * g * (e.soft ? .8 : 1)), r4(Math.max(.1, Math.min(cap, d * hold)))]);
  });
}
const put = (k, ...ev) => (P[k] ||= []).push(...ev.map(([b, n, v, d]) => [r4(b), n, v2(v), d]));
const keys = s => new Set(s.split(' ').map(num));
/** in his two-voices-in-one figures (A g A c♯ A g A) one note keeps coming back and the others move: these are the others */
const moving = (e, i, L) => e.d === 1 && L[i - 2]?.n !== e.n && L[i + 2]?.n !== e.n;
/** a trill in sixteenths, main note first, from bar a to bar b */
const trill = (k, v, lo, hi, a, b, g0, g1) => { for (let q = (a - 1) * 16, i = 0; q < (b - 1) * 16 - 1e-9; q++, i++){ const u = (q / 16 + 1 - a) / (b - a), t = beatOf(q);
  put(k, [t, i % 2 ? hi : lo, arc(q) * (g0 + (g1 - g0) * u) * (i % 2 ? .84 : 1), .2]); } };

// SOPRANO · crimson
const HARP = keys('D4 Eb4 F4 F#4 G4 A4 Bb4 B4 C5 C#5 D5 Eb5 E5 F5 F#5 G5 A5 Bb5');                  // eighteen strings; the rest of the voice
const STAIR = keys('E4 Ab4 A4 Bb4 C5 D5 Eb5 F5 F#5 G5 Ab5 A5 Bb5 C6'), ONLY = keys('E4 Ab4 Ab5 C6');         // climbs the stairs
const BOW = keys('G4 Bb4 B4 C5 D5 Eb5 F5 F#5 G5 Ab5 A5 Bb5');
const KAL = keys('D4 F4 F#4 G4 A4 Bb4 B4 C5 C#5 D5 Eb5 E5 F5 G5 A5');                                // fifteen tines
const LENT = e => e.n === 63 && [495, 639, 641].includes(e.q);                                        // (three low E flats no free finger could reach)
const offbeat = e => e.q % 2 === 1;
play('harpcolumn', 'S', 1, 69, { set: HARP, pick: e => !LENT(e) && e.q !== 880 && ((!offbeat(e) && !e.soft) || e.n === 63) });                              // the harp takes the quavers and every other semiquaver …
play('kalimba', 'S', 1, 69, { set: KAL, pick: (e, i, L) => offbeat(e) || e.soft || (e.d < 2 && e.q % 1 === 0 && L[i - 1].n !== e.n), g: .95 });                // … the kalimba the ones between, and both the crowded ones
play('staircase', 'S', 1, 69, { set: STAIR, pick: e => offbeat(e) && !KAL.has(e.n), g: .8 }); play('staircase', 'S', 1, 69, { set: ONLY });
for (const [a, b] of [[8, 10], [14.5, 15.5], [35, 37]]) play('staircase', 'S', a, b, { set: STAIR, pick: moving, g: .9 });
play('staircase', 'S', 6, 8, { set: STAIR, g: .7 }); play('staircase', 'S', 22, 25, { set: STAIR, max: 2, g: .8 });
play('staircase', 'S', 41, 43, { set: STAIR, g: .85 }); play('staircase', 'S', 45, 49, { set: STAIR, max: 1, pick: offbeat, g: .85 });
play('staircase', 'S', 59, 68, { set: STAIR, max: 2, g: .95 });
/** a held note kept alive on the stairs: the marbles take turns on one step */
const roll = (n, a, b, g0, g1 = g0) => { for (let q = (a - 1) * 16; q < (b - 1) * 16 - 1e-9; q++){ const u = (q / 16 + 1 - a) / (b - a); put('staircase', [beatOf(q), n, arc(q) * (g0 + (g1 - g0) * u) * (q % 2 ? .82 : 1), .2]); } };
trill('staircase', 'S', 'A5', 'A#5', 19.5, 21.5, .3, .6); trill('staircase', 'S', 'F5', 'G5', 43, 45, .42, .75);         // his two long trills
roll('A#5', 61.5, 62.25, .7, .8); roll('A5', 62.25, 62.75, .8); roll('G5', 62.75, 63.25, .8, .7);     // the top of the piece
play('bowwheel', 'S', 10, 50.5, { set: BOW, min: 4, g: 1.05 }); play('bowwheel', 'S', 50.5, 55.1, { set: BOW, min: 2, g: 1.05 }); play('bowwheel', 'S', 58, 68, { set: BOW, min: 2, g: 1.05 });
play('dulcimer', 'S', 55, 59, { set: keys('A3 Bb3 C4') }); play('dulcimer', 'S', 31, 42, { pick: LENT });       // (five notes under the harp's lowest string, and those three: the grand lends them)

// ALTO · green
const GRAND = keys('D3 Eb3 F3 F#3 G3 A3 Bb3 B3 C4 C#4 D4 Eb4 E4 F4 F#4 G4 A4 Bb4 C5 D5');             // twenty strings
const TONGUE = keys('D4 C5 F4 A4 Ab4 B4 Eb5 F5 G5 Ab5'), RARE = keys('Ab4 B4 Eb5 F5 G5 Ab5');              // ten tongues: his rarest notes, and a drumskin under the answer
const GLASS = keys('G3 A3 Bb3 C4 D4 Eb4 F4 F#4 G4 A4 Bb4 D5');
play('dulcimer', 'A', 1, 69, { set: GRAND, pick: e => !(e.tr && e.d > 8) && !(e.n === 72 && (e.tr || e.soft || e.d < 1)) });
play('tonguedrum', 'A', 1, 69, { set: RARE });
for (const [a, b, g] of [[6, 11, .8], [33, 34.75, .8], [45.6, 51, .75], [59, 65.5, .85]]) play('tonguedrum', 'A', a, b, { set: TONGUE, min: 2, g });
play('tonguedrum', 'A', 13.5, 14.2, { set: keys('C5') });                                             // (the quick Cs of his trill the grand's action cannot repeat)
play('glassharp', 'A', 6, 69, { set: GLASS, min: 4, g: 1.15 });
trill('dulcimer', 'A', 'D4', 'D#4', 65.5, 67, .5, .66);                                               // his trill on D, under the last entry

// TENOR · amber
const HORN = keys('D3 F3 F#3 G3 A3 Bb3 B3 C4 C#4 D4 F4 G4');                                          // twelve horns
const LEAP = e => e.q === 25 * 16 + 9, CROSS = e => e.soft && e.q === 17 * 16 + 14;                   // (one low D no mallet reaches in time: a horn has it. And one turn of a trill left out: the hands would touch)
play('marimba', 'T', 1, 69, { cap: .95, pick: e => !LEAP(e) && !CROSS(e) }); play('horns', 'T', 26, 27, { pick: LEAP, g: .8 });
for (const [a, b] of [[12.5, 17.5], [25, 26], [34.75, 37]]) play('horns', 'T', a, b, { set: HORN, min: 2, hold: .86 });          // its subjects
play('horns', 'T', 23, 25, { set: HORN, min: 4 }); play('horns', 'T', 30.5, 34.7, { set: HORN, min: 4 }); play('horns', 'T', 45, 69, { set: HORN, min: 4 });

// PEDAL · blue
play('organ', 'B', 17, 69, { hold: .9 });
for (const [a, b] of [[17.5, 22.25], [41, 50.5], [63.5, 69]]) play('organ', 'B', a, b, { oct: -1, hold: .9, g: .8, pick: e => e.n >= 48 });    // the 16' stop
for (const deep of [true, false]) play('pogo', 'B', 17, 69, { oct: deep ? -1 : 0, pick: e => (e.n >= 40) === deep && !(e.d > 16 && e.q > 26 * 16 && e.q < 30 * 16) });
trill('pogo', 'B', 'D2', 'D#2', 27.75, 28.5, .7, .45); for (let b = 28.5; b < 30.7; b += .25) put('pogo', [at(b), 'D2', arc((b - 1) * 16) * (b % .5 ? .5 : .62), .8]);       // his pedal trill, then the pedal point walks

// GOLD · the guest: 5 1' 7 5 | 6 3 in B flat, over the end of the pedal's subject, a bell above everybody
const TUNE = [['F5', 1.5], ['A#5', .5], ['A5', 1], ['F5', 1], ['G5', 3], ['D5', 2]];
{ let b = at(44.75); for (const [n, d] of TUNE){ put('bells', [b, n, n === 'D5' ? .8 : .9, d]); put('handbells', [b, n.replace('5', '6'), .8, d]); b += d; } }

// THE CHORD: G major, his notes (G B D G) and their octaves; then the gold ones ring what is left
const together = (k, notes, v, d) => put(k, ...notes.split(' ').map((n, i) => [CHORD, n, v * (1 - .03 * i), d]));
together('horns', 'G3 B3 D4 G4', .95, 5); together('organ', 'D3 G3 B3 D4', .85, 10); together('bowwheel', 'G4 B4 D5 G5', .9, 7); together('glassharp', 'D4 G4', .8, 9);
together('dulcimer', 'G3 B3 D4 G4 D5', .9, 9); together('kalimba', 'G4 B4 D5 G5', .8, 2); together('tonguedrum', 'D4 G5', .8, 2); together('staircase', 'D5 G5', .9, 1); together('bells', 'G4 D5 G5', .9, 9); together('handbells', 'D6 G6', .8, 9);
put('harpcolumn', ...['G4', 'B4', 'D5'].map((n, i) => [CHORD + .5 + i * .5, n, .8 - .06 * i, 6]));

// ---- THE LOOM'S OWN NOISE: the batten that beats up the cloth, the shuttle's tick -------------------------
const D = {};
const hit = (l, bar, v) => { const b = at(bar); if (b < END - .01) (D[l] ||= []).push([b, v2(v)]); };
/** over bars a to b the batten falls every step (of a bar) and the shuttle ticks n times a bar */
const loom = (a, b, step, n, kick, tick) => { for (let x = a; x < b - 1e-6; x += step) hit('kick', x, kick * arc((x - 1) * 16) * (x % 1 ? .82 : 1));
  if (n) for (let i = Math.ceil(a * n - 1e-6); i < b * n - 1e-6; i++) if (n < 8 || i % n) hit('hat', i / n, tick * arc((i / n - 1) * 16) * (i % 2 ? .62 : 1)); };
loom(6, 12.5, 1, 4, .3, .34); loom(12.5, 17.5, .5, 8, .42, .42); loom(17.5, 22, .5, 8, .66, .5);
loom(26, 30.5, .5, 8, .55, .45); loom(37, 41, .5, 4, .45, .5); loom(41, 45.75, .5, 8, .75, .55); loom(46, 49, .5, 4, .5, .4);
loom(58, 60, .5, 4, .6, .5); loom(60, 63, .25, 8, .7, .55); loom(63.5, 67, .25, 8, .85, .62); loom(67, 67.99, .25, 4, .9, .6);
for (const b of [33, 34, 35, 36]) for (const o of [0, .5]) hit('ride', b + o, o ? .16 : .22);
for (let b = 41; b < 45.7; b += .25) hit('rideBell', b, b % 1 ? .2 : .32);
for (let b = 63.5; b < 67; b += .25) hit('ride', b, b % .5 ? .34 : .46);
// rolls into the last entry and the chord, the toms as kettledrums
for (let i = 0; i < 16; i++) hit('snare', 62.5 + i / 16, .1 + .5 * (i / 16) ** 1.5);
[['tomHigh', 40.5], ['tomHiMid', 40.625], ['tomMid', 40.75], ['tomLow', 40.875], ['tomHigh', 63.25], ['tomMid', 63.3125], ['tomLow', 63.375], ['floorHigh', 63.4375]].forEach(([l, b], i) => hit(l, b, i < 4 ? .4 + .05 * i : .6 + .08 * (i - 4)));
for (let i = 0; i < 8; i++) hit('floorHigh', 67.5 + i / 16, .4 + .07 * i);
hit('crash', 17.5, .34); hit('crash', 41, .55); hit('crash', 61, .5); hit('crash', 63.5, .9); hit('crash', 68, 1); hit('kick', 68, 1); hit('floorHigh', 68, .9);
// the loom runs down by itself while the marble leaves
[4, 5.1, 6.5, 8.4].forEach((o, i) => (D.hat ||= []).push([r4(CHORD + o), v2(.3 - .05 * i)]));

// (one strike a note a moment: where two lines meet, the louder one is played, held as long as the longer)
const once = (l, key, vi) => { const best = new Map(); for (const e of l){ const id = key(e), o = best.get(id); if (!o) best.set(id, [...e]); else { if (vi === 2) o[3] = Math.max(o[3], e[3]); o[vi] = Math.max(o[vi], e[vi]); } } return [...best.values()].sort((a, b) => a[0] - b[0] || String(a[1]).localeCompare(String(b[1]))); };
for (const k of Object.keys(P)) P[k] = once(P[k], e => e[0] + e[1], 2);
for (const l of Object.keys(D)) D[l] = once(D[l], e => e[0], 1);

// ---- THE BELT: the shuttle ----------------------------------------------------------------------------------
/* [from, to, voice]: the subject wherever it is, and between entries the bones of the line the ear
   follows (its quavers: a marble needs .22 s in the air, and four of them share the work) */
const SHUTTLE = [
  [1, 6, 'S'], [6, 11, 'A'], [11, 12, 'S'], [12, 12.5, 'A'], [12.5, 17.5, 'T'], [17.5, 22, 'B'],
  [22, 25, 'S'], [25, 26, 'T'], [26, 30.5, 'S'], [30.5, 33, 'T'],
  [33, 34.75, 'A'], [34.75, 39, 'T'], [39, 41, 'S'], [41, 45.625, 'B'],
  [45.625, 49, 'A'], [49, 55.0625, 'S'], [55.0625, 58.5, 'A'], [58.5, 59, 'A'], [59, 61, 'T'], [61, 63.5, 'S'],
  [63.5, 67.5, 'B'], [67.5, 69, 'S'],
];
/** in a subject the marble plays every note until its last bar and a quarter, which it takes in quavers */
const FULL = 60, carried = (v, q) => { const e = ENTRIES.find(e => e.voice === v && q >= (e.from - 1) * 16 && q < (e.to - 1) * 16);
  return q % 2 === 0 || (!!e && q - ((e.n === 6 ? 33 : e.n === 5 ? 26 : e.from) - 1) * 16 < FULL); };
/** … and it sits out a few passing notes: one each in bars 12, 22, 29 and 58, and three in the cadence, which it takes in long steps */
const REST = new Set(['A' + (11 * 16 + 6), 'S' + (21 * 16 + 10), 'S' + (28 * 16 + 3), 'A' + (57 * 16 + 14), 'B' + (66 * 16 + 6), 'S' + (66 * 16 + 10), 'S' + (66 * 16 + 12)]);
const lead = SHUTTLE.flatMap(([a, b, v]) => V[v].filter(e => e.q >= (a - 1) * 16 - 1e-9 && e.q < (b - 1) * 16 - 1e-9 && carried(v, e.q) && !REST.has(v + e.q))
  .map(e => ({ t: r4(beatOf(e.q)), n: e.n, v: arc(e.q) * pulse(e.q) * (subj(v, e.q) ? 1 : .8) })));
const melody = lead.map((e, i) => [name(e.n), r4((lead[i + 1]?.t ?? END) - e.t), v2(e.v)]);

// ---- the form, in beats --------------------------------------------------------------------------------------
/** section starts, every entry of the subject, every printed bar line: the room and the film read this */
export const _form = {
  subject: at(1), answer: at(6), third: at(12.5), pedal: at(17.5), episode1: at(22), tenorFalse: at(25), subject5: at(26), episode2: at(30.5),
  flat: at(33), steal: at(34.75), episode3: at(38), sun: at(41), tune: at(44.75), episode4: at(46), quiet: at(50.5), whisper: at(55), climb: at(58),
  peak: at(61), last: at(63.5), rit: at(67), chord: CHORD, end: END,
  bars: Array.from({ length: 68 }, (_, i) => at(i + 1)),
  entries: ENTRIES.map(e => ({ ...e, beat: at(e.from), until: at(e.to) })),
};
/** the cloth: every note of the four voices, [beat, midi, beats held, 1 = it is the subject], thread by thread */
const thread = v => V[v].map(e => [r4(beatOf(e.q)), e.n, r4((e.q === 67 * 16 ? END : beatOf(e.q + e.d)) - beatOf(e.q)), subj(v, e.q) ? 1 : 0]);

// ---- the film (src/film): [beat, cut | glide, eye, aim, lens]. 47 shots, one a line; each cut lies a hair before its beat ----------
const FILM = [
  [-9.4, 'c', 13, 3.5, 6.5, 9.1, 11, -6.2, 48], [-6.6, 'g', 12.6, 3.6, 6, 9.1, 10, -6.3, 48], [-4.4, 'g', 12, 4.2, 5, 9.1, 6, -7.4, 50], [-2.4, 'g', 14, 12, 1, 9.4, 14, -12, 52], [-.06, 'g', 17, 28, -17, 9, 25.4, -37, 46],   // the marble falls from its port, lands, is thrown to its magnet; the camera goes on up to the loom, as the first shuttle slides to its note
  [-.05, 'c', -2, 30, -25, 9, 27, -38, 42], [7.94, 'g', 5, 27.5, -28, 13, 26.5, -38, 42],   // 1st entry, crimson: one thread
  [7.95, 'c', 8.6, 1.6, 2.8, 16.1, 1, -4, 45], [13.94, 'g', 11.5, 3, 3, 16.1, 1, -4, 45],   // the harp column
  [13.95, 'c', 6, 3.5, 2, 1.5, 6.5, -9.5, 46], [19.94, 'g', 3, 8, 1, 1.2, 7, -9.5, 46],   // the marbles take the semiquavers
  [19.95, 'c', 3, 2, 28, 0, 18, -38, 62], [27.94, 'g', 0, 9, 52, 0, 26, -38, 62],   // 2nd entry, green: the whole mill
  [27.95, 'c', 5, 2.5, 15, 15, -2, 10, 48], [35.94, 'g', 10, 4.5, 18.5, 15.5, -2, 10, 48],   // the marble grand
  [35.95, 'c', -20, 30, -6, 4, 38, -38, 55], [41.94, 'g', -6, 42, -4, 6, 42, -38, 55],   // two threads in the cloth
  [41.95, 'c', 12.2, 3.4, -10, 16, -.6, 2, 52], [45.94, 'g', 11.6, 2.2, -8.4, 15.6, -.8, 3, 50],   // through the harp to the grand: the two voices talking
  [45.95, 'c', -10, -1.5, 21.5, -18.4, 0, 13.4, 46], [52.94, 'g', -15, .5, 24, -18.6, 0, 13.4, 46],   // 3rd entry, amber: the horns have the subject
  [52.95, 'c', -11, 4.5, 6, -18.5, .6, -1, 42], [59.94, 'g', -15, 3.5, 7.5, -18.5, .6, -1, 42],   // … and the marimba every note of it
  [59.95, 'c', 12, 29.5, -25, 6, 25.5, -38, 50], [65.94, 'g', -8, 29.5, -26.5, -13, 25, -37, 50],   // three shuttles, and at the end of the rail the blue one starts
  [65.95, 'c', -23, -3.8, -4.5, -26, 3.4, -21, 60], [72.94, 'g', -23.5, -1, -7.5, -26.5, 4, -21, 58],   // 4th entry, blue: the pedal
  [72.95, 'c', -31, -2.5, 2.5, -28.5, -2.6, -7, 46], [78.94, 'g', -27, -.5, 2, -28.5, -2.6, -7, 44],   // the same line, plucked
  [78.95, 'c', 31.5, 5.4, -10.5, 27.2, 1.8, -5.6, 54], [83.94, 'g', 32.6, 4.2, -9.4, 27.4, 1.8, -5.4, 52],   // his trill runs up the stairs
  [83.95, 'c', 7, -3, 34, 1, 60, -12, 72], [91.44, 'g', 3, -2, 26, 0, 60, 0, 74],   // episode: from the floor, the rod goes over; the building begins to have a roof
  [91.45, 'c', 9, 5.5, 1.5, 2.6, 8, -9.5, 44], [95.94, 'g', 6.5, 7, 0, 2.4, 8, -9.5, 44],   // the gold marble plays
  [95.95, 'c', -12, 1, 20, -19, 1.4, 13.4, 36], [99.94, 'g', -13.5, 1.6, 20.5, -19, 1.4, 13.4, 34],   // the tenor starts the subject …
  [99.95, 'c', -8, 34, 2, 1, 40, -38, 62], [106.94, 'g', 4, 42, 4, 1, 44, -38, 62],   // … and the soprano takes it: 5th entry, every earlier one lights again
  [106.95, 'c', -8.5, 0, 2.5, -18, .2, -1, 46], [112.44, 'g', -10.5, 2, 4.5, -18, .2, -1, 46],   // the mallets
  [112.45, 'c', 23.6, .6, 12.6, 29.5, -1.7, 4.8, 44], [117.94, 'g', 26.4, 1.8, 12.2, 29.6, -1.7, 4.7, 42],   // the kalimba
  [117.95, 'c', 20, 70, 90, 0, 14, -24, 54], [127.94, 'g', -12, 58, 76, 0, 16, -24, 54],   // episode: the clouds close, from under the new roof
  [127.95, 'c', 28, -3.2, 32, 8, 9, -24, 62], [134.94, 'g', 21, -1.6, 30.5, 4, 11, -26, 62],   // 6th entry, B flat: the sun comes out through the glasses
  [134.95, 'c', -10, 29, -26, -2, 26.5, -38, 44], [141.94, 'g', -3, 27.5, -28, 1, 26, -38, 44],   // the amber shuttle takes the subject from the green one
  [141.95, 'c', -7, 6, 1, 0, 8, -9.5, 46], [147.94, 'g', -2, 8, 2, .5, 8, -9.5, 46],   // the belt juggles it
  [147.95, 'c', -34, 30, 34, 8, -4, 6, 50], [154.94, 'g', -22, 37, 32, 8, -4, 4, 50],   // episode: the score lies in light on the floor
  [154.95, 'c', 21, 3, -11.5, 30, 1.4, -20.5, 50], [159.94, 'g', 24, 4.2, -11, 30, 1.2, -20.5, 50],   // the fill
  [159.95, 'c', 3.2, -3.4, 13, 0, 26, -38, 72], [166.94, 'g', 1.6, 3, 44, 0, 32, -38, 66],   // 7th entry, the sun: back out from the belt to the whole vault
  [166.95, 'c', -21, 3, -9, -27, 5, -21, 50], [171.44, 'g', -23.5, 6.5, -9.5, -27, 5.4, -21, 50],   // the light in the pipes
  [171.45, 'c', 23.4, 3.6, -.6, 27.6, 2.6, -7, 50], [174.94, 'g', 25, 4.4, -.8, 27.8, 2.4, -7, 48],   // the long trill, two marbles on two steps
  [174.95, 'c', -19, 3.8, -9.5, -13.5, 5.5, -24, 48], [178.94, 'g', -16.5, 5.2, -12, -13.5, 6, -24, 48],   // the marble's own tune: tubular bells
  [178.95, 'c', -.5, -1.4, 22, -4.5, -1.4, 15.2, 42], [183.94, 'g', -2.5, -.8, 21.4, -4.5, -1.4, 15.2, 42],   // … handbells
  [183.95, 'c', -22, 18, 56, 0, 90, 150, 60], [191.44, 'g', -8, 30, 76, 0, 92, 160, 60],   // episode: the rod goes down the nave under the sky
  [191.45, 'c', 21.5, -.6, 15, 14.6, -1.9, 9.8, 48], [197.94, 'g', 20.4, .5, 14.8, 14.6, -2, 9.8, 48],   // hammers
  [197.95, 'c', 9, 6.5, -10, 15.6, 6.4, -23, 48], [205.94, 'g', 12, 7.5, -12, 15.6, 7, -23, 48],   // 8th entry, C minor: the bow wheel
  [205.95, 'c', -24.5, -.4, -1.5, -28, -2.8, -7, 40], [210.94, 'g', -26.5, -1, -.5, -28.5, -2.8, -7, 40],   // the bass walks
  [210.95, 'c', 20.5, 3.5, 4, 16, .6, -4, 42], [215.94, 'g', 17.5, 4.6, 3.4, 16, .6, -4, 42],   // the harp
  [215.95, 'c', -30, 128, 84, 2, 90, 140, 58], [221.94, 'g', -24, 122, 98, 2, 90, 150, 58],   // the whisper: outside, over the roof, in cloud
  [221.95, 'c', 24.5, .6, 10, 29.5, -1.5, 4.7, 32], [227.94, 'g', 27, .4, 10.5, 29.5, -1.5, 4.7, 30],   // six marbles, very near
  [227.95, 'c', -25, -3.4, 7, -18, .6, -1, 52], [233.94, 'g', -20, -1.4, 8, -18, .8, -1, 50],   // the tenor climbs by semitones
  [233.95, 'c', 4, 20, -12, 1, 28, -38, 56], [240, 'g', 0, 48, 16, 0, 46, -38, 62], [245.94, 'g', 0, 66, 64, 0, 48, -30, 66],   // up the cloth and back: the peak
  [245.95, 'c', 21, 5, -10, 29, 1.2, -20.5, 46], [249.94, 'g', 25.5, 3.4, -13, 29.5, 1, -20.5, 44],   // the roll
  [249.95, 'c', -24, -4.3, -5, -23, 12, -36, 70], [255.94, 'g', -19, -3, -7, -21, 13, -36, 70],   // 9th entry: the pedal, everyone
  [255.95, 'c', -18, 28.5, -24, -13, 25.5, -37, 50], [259.94, 'g', 3, 28.5, -23.5, 10, 25.5, -37, 50],   // four threads, one loom
  [259.95, 'c', 3, 3, 0, .5, 7, -9.5, 52], [263.94, 'g', -3, 7, 0, 1, 7.5, -9.5, 52],   // the marbles, for the last time
  [263.95, 'c', 12, 56, 262, 0, 76, 150, 60], [268.94, 'g', 6, 64, 254, 0, 82, 150, 60],   // the ritardando: the rod reaches the last rib
  [268.95, 'c', -6, -1, 150, 0, 56, 20, 62], [271.64, 'g', -4, 2, 140, 0, 58, 20, 62],   // G major: the building has a roof
  [271.65, 'c', 5.8, -2.4, 6.4, 4.5, 3.4, -12, 68], [274, 'g', 6, -2.8, 5, 4.5, 1.8, -11, 66], [278.6, 'g', 7.8, -3.3, -2.2, 4.5, -4.6, -7, 56], [282.4, 'g', 6.9, -3, -4, 4.5, -5.3, -6.6, 50],   // the magnet lets go; it drops through the floor. The cloth is let go, and the day
];
// ---- end of the film ----

export default {
  label: 'Little Fugue in G minor', sub: 'J. S. Bach, BWV 578 · four threads on one loom, and the marble is the shuttle',
  bpm: 116, barBeats: 4,
  scale: ['G', 'A', 'A#', 'C', 'D', 'D#', 'F', 'F#'],
  room: 'loom',
  album: { n: 4, note: 'G4' },
  world: {
    // what is on the cloth's clock and in the sky (rooms/loom-score.js). sun: how strong · cloud: 0 clear … 1 overcast ·
    // dusk: the day going out after the last chord. form.release: the finished cloth is let go
    form: { ..._form, release: at(68) + 3.4 },
    light: {
      sun: [[0, .92], [at(22), .92], [at(33), .95], [at(34), 1.12], [at(41), 1.15], [at(45), 1.1], [at(50.5), .95], [at(63.5), 1.08], [at(68) - .3, 1.05], [at(68) + .4, 1.45], [at(68) + 4, 1.3], [END, 1]],
      cloud: [[0, .22], [at(17.5), .3], [at(30), .42], [at(32.8), .5], [at(33.6), .06], [at(45), .1], [at(49), .45], [at(51), .72], [at(55), .86], [at(58), .8], [at(61), .45], [at(63.4), .34], [at(64), .16], [at(67.9), .3], [at(68) + .3, 0], [END, .2]],
      dusk: [[at(68) + 3, 0], [at(68) + 8, .8], [END + 1, .96]],
    },
    threads: [
      { key: 'S', name: 'soprano', color: '#ff3355', machines: ['harpcolumn', 'kalimba', 'staircase', 'bowwheel'], notes: thread('S') },
      { key: 'A', name: 'alto', color: '#38e0a0', machines: ['dulcimer', 'tonguedrum', 'glassharp'], notes: thread('A') },
      { key: 'T', name: 'tenor', color: '#ff9a2e', machines: ['marimba', 'horns'], notes: thread('T') },
      { key: 'B', name: 'pedal', color: '#3f7bff', machines: ['organ', 'pogo'], notes: thread('B') },
      { key: 'G', name: 'the marble', color: '#ffe2a0', machines: ['bells', 'handbells'], notes: P.bells.filter(e => e[0] < CHORD).map(([b, n, , d]) => [b, num(n), d, 1]) },
    ],
  },
  // the stage, by hand, left to right as the cloth reads, low to high: the pedal, the tenor, the belt, the alto, the
  // soprano; the marble's bells in the middle, the kit (the loom's own noise) at the loom's foot
  stage: {
    belt: [0, -10, 0], organ: [-27, -21, .3], pogo: [-29, -7, .5], marimba: [-18, -1, .4], horns: [-18.5, 13, .42],
    bells: [-13.5, -24, .1], handbells: [-4.5, 15, .12], bowwheel: [15.5, -23, -.12, 4], drums: [29, -20.5, -.42, 1.5], staircase: [28, -6.5, -.4, 3], harpcolumn: [16, -4, -.3, 1.5],
    kalimba: [29.5, 5, -.6, 1.5], tonguedrum: [30.5, 15.5, -.7], dulcimer: [15.5, 9, -.35], glassharp: [18.5, 21, -.3],
  },
  melody,
  parts: P,
  drums: D,
  // (audio only, 0..1: a level against the belt, which has none. Every family sits a little under the marble)
  mix: { harpcolumn: 1, kalimba: [[0, .52], [at(41), .44], [at(45.75), .52], [at(63.5), .4]], staircase: [[0, .62], [at(41), .52], [at(45.75), .62], [at(63.5), .48]],
         bowwheel: [[0, .85], [at(58), 1], [CHORD, .62]],
         dulcimer: 1, tonguedrum: .9, glassharp: [[0, 1], [CHORD, .6]],
         marimba: .52, horns: [[0, .8], [at(58), .95], [CHORD, .5]],
         organ: [[0, .7], [at(41), .8], [at(46), .7], [at(63.5), .95], [CHORD, .75]], pogo: [[0, .55], [at(41), .62], [at(46), .55], [at(63.5), .72]],
         bells: .85, handbells: .6 },
  // the shape of the whole, drawn after the bus (dB): it opens as one thread in a quiet room and closes as the full cloth
  master: { near: .25, trim: .62, fade: 1.2,
    gain: [[0, -5], [at(6), -4], [at(12.4), -3.4], [at(17.4), -2.8], [at(17.5), -1.4], [at(22), -1.4], [at(24.9), -2.2], [at(26), -3.4], [at(30.4), -3.2],
      [at(31), -2], [at(32.9), -3], [at(33), -4], [at(37), -3.6], [at(38), -1.6], [at(40.9), -1.4], [at(41), -2], [at(45.7), -2], [at(47), -1.6], [at(50.4), -3.2], [at(51), -3.8], [at(55), -3.4],
      [at(56), -2.4], [at(58), -3.8], [at(60), -3], [at(61), -1.2], [at(63.4), -1.2], [at(63.5), -1.6], [CHORD - .1, -.9], [CHORD, -2], [END - 3, -2.6], [END, -4]],
    width: [[0, -2], [at(12), -1], [at(17.5), 0], [at(50), 0], [at(51), -1.5], [at(58), -1], [at(61), 1], [END, 1]] },
  filmCarry: true, film: FILM,                            // (a move is already under way at its cut)
};
