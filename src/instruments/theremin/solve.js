/* ============================================================
   THEREMIN — the pure math (no THREE scene, no DOM, no audio).

   THE MECHANISM. One marble, a rail between two antennas, one voice. WHERE the marble is along the
   rail is the pitch (a semitone is always SPX wide); HOW HIGH it floats is the loudness (on the rail
   = silent). A coil sits under every semitone: the row is a linear motor that pushes the marble off,
   brakes it, and holds it floating.
   · Portamento is TRAVEL. To be at the next note exactly on its beat the marble must leave T early,
     where T is what the interval costs at the motor's acceleration limit A: a rest-to-rest quintic
     over a distance d peaks at 5.77·d/T², so T = √(5.77·d/A). A wide leap slides longer than a step
     because it is further, not because someone chose a glide time. A leap in a hurry gets at most HURRY
     of its note, with the motor overdriven (the coils burn brighter): the note itself must be heard.
   · Vibrato is the marble rocking on the spot. The voice is rendered from pitchOf() below, the same
     function that places the marble, so what you hear is where it is.
   It plays one note at a time: of a chord it takes the top note.

   Voice ids are written by the machine, never by a song (a part holds plain notes, 'A4'):
     'A4@560'          A4 for 560 ms
     'A4>C5@560+180'   …the last 180 ms of them sliding to C5
   Time is the only state: every function here is a pure fn of songTime.
   ============================================================ */
import { noteNum } from '../../engine.js';
import { laneClock, at, smooth } from '../clock.js';

export const LO = 48, HI = 84;                    // the rail: C3 … C6
export const SPX = .25;                           // one semitone along the rail (u)
export const A_MAX = 95;                          // the motor's acceleration limit (u/s²)
export const PEAK_Q = 10 / Math.sqrt(3);          // a unit quintic's peak acceleration
export const HURRY = .7;                          // the most of a note a slide may use
export const T_MIN = .05;                         // the shortest slide
export const MIN_GAP = .1;                        // notes closer than this are thinned
export const HOLD_MAX = 4.6;                      // the longest tone one voice carries (s)
export const HOVER = .95;                         // how high a full-velocity note floats
export const BALL_R = .21;
export const VIB_HZ = 5.6, VIB = .24;             // vibrato: rate, depth (semitones)
export const NOTE_RE = /^[A-G]#?\d$/;             // a pitch name (sharps only: 'C4', 'F#5')
export const ID_CAP = 80;                         // most distinct voices a part may bake

const fold = n => { while (n < LO) n += 12; while (n > HI) n -= 12; return n; };
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const nameOf = n => NAMES[n % 12] + (Math.floor(n / 12) - 1);
export const xOf = n => (n - (LO + HI) / 2) * SPX;       // pitch (semitones, fractional) → the rail

/** Fit ANY part (never throws): drops malformed events, folds strays by octaves, keeps the top note
    of a chord. → { events: [[beat, note, vel, dur]], warnings } */
export function fitPart(part){
  const warnings = [], top = new Map();
  let bad = 0, folded = 0, under = 0;
  for (const e of Array.isArray(part) ? part : []){
    if (!Array.isArray(e)) { bad++; continue; }
    const [beat, note, vel = 1, dur = 0] = e;
    if (!Number.isFinite(beat) || typeof note !== 'string' || !NOTE_RE.test(note) || !(vel > 0)) { bad++; continue; }
    const n = noteNum(note), f = fold(n);
    if (f !== n) folded++;
    const ev = [beat, nameOf(f), Math.min(1, vel), Number.isFinite(dur) ? Math.max(0, dur) : 0], had = top.get(beat);
    if (had) under++;
    if (!had || noteNum(had[1]) < f) top.set(beat, ev);
  }
  if (bad) warnings.push(`dropped ${bad} malformed event${bad > 1 ? 's' : ''}`);
  if (folded) warnings.push(`folded ${folded} note${folded > 1 ? 's' : ''} into ${nameOf(LO)}–${nameOf(HI)}`);
  if (under) warnings.push(`one voice: ${under} note${under > 1 ? 's' : ''} under a chord's top note left out`);
  return { events: [...top.values()].sort((a, b) => a[0] - b[0]), warnings };
}

/** how long the motor needs for a distance d (u) */
export const slideT = d => d > 0 ? Math.max(T_MIN, Math.sqrt(PEAK_Q * d / A_MAX)) : 0;

/** The whole line, solved once. evs: [{ t, note, vel, tDur }] → { L, notes: [{ n, to, v, gap, hold, slide,
    legato }], thinned }. hold = how long the note sounds; slide = the last seconds of the gap, spent
    travelling to the next note (heard when legato, silent otherwise). No duration = legato. */
export function makeLine(evs, P){
  const ev = evs.map(e => ({ s: +(((e.t % P) + P) % P).toFixed(9), n: noteNum(e.note), v: e.vel, d: e.tDur || 0 })).sort((a, b) => a.s - b.s);
  const k = [];
  let thinned = 0;
  for (const e of ev){ if (k.length && e.s - k.at(-1).s < MIN_GAP){ thinned++; continue; } k.push(e); }
  while (k.length > 1 && k[0].s + P - k.at(-1).s < MIN_GAP){ k.pop(); thinned++; }
  const L = laneClock(k.map(e => e.s), P);
  const notes = k.map((e, i) => {
    const gap = L.gaps[i], to = k[(i + 1) % k.length].n, slide = Math.min(slideT(Math.abs(xOf(to) - xOf(e.n))), gap * HURRY);
    const legato = gap <= HOLD_MAX && (e.d ? e.d >= gap - .06 : gap <= 2.5);
    const hold = legato ? gap : Math.max(.05, Math.min(e.d || 2.5, HOLD_MAX, gap - Math.max(slide, .08)));
    return { n: e.n, to, v: e.v, gap, hold, slide, legato };
  });
  return { L, notes, thinned };
}

const quint = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 - 15 * u + 6 * u * u);
/** THE PITCH (semitones) x seconds into a note r = { n, to, slide, end, hold }: end = when the slide is over.
    Both the marble (lineAt) and the sound (voice.js) read it. */
export function pitchOf(r, x){
  const t0 = r.end - r.slide, still = Math.min(t0, r.hold);
  const vib = VIB * smooth(.22, .65, x) * (1 - smooth(still - .18, still, x));     // (rested before it leaves)
  return r.n + (r.to - r.n) * (r.slide ? quint((x - t0) / r.slide) : 0) + (vib > 0 ? vib * Math.sin(2 * Math.PI * VIB_HZ * x) : 0);
}

const tall = v => HOVER * (.42 + .58 * v);
/** The marble at songTime t: pitch (semitones), x (on the rail), h (its height over the rail), loud (0..1:
    is it sounding), acc (the motor's push along x, −1..1 of A_MAX), sliding, target (the next note's x),
    armed, i, since, until, abs. */
export function lineAt(line, t, start = -Infinity){
  const { L, notes } = line, tc = Math.max(t, start), c = at(L, tc, start);
  const o = { armed: c.armed, i: c.i, since: c.since, until: c.until, abs: c.abs, pitch: 0, x: 0, h: 0, loud: 0, acc: 0, sliding: false, target: 0 };
  const nx = notes[c.next ?? 0], riseOf = room => Math.min(.17, room * .5);
  if (c.armed){                                       // waiting on the rail under its first note
    o.pitch = nx.n; o.x = o.target = xOf(nx.n);
    o.h = tall(nx.v) * smooth(.17, 0, c.until);
    return o;
  }
  const r = notes[c.i], x = c.since;
  o.pitch = pitchOf({ ...r, end: r.gap }, x); o.x = xOf(o.pitch); o.target = xOf(r.to);
  const u = r.slide ? (x - (r.gap - r.slide)) / r.slide : -1;
  if (u > 0 && u < 1){
    o.sliding = true;
    o.acc = 60 * u * (1 - 3 * u + 2 * u * u) * (xOf(r.to) - xOf(r.n)) / (r.slide * r.slide) / A_MAX;
  }
  if (r.legato){ o.loud = 1; o.h = tall(r.v) + (tall(nx.v) - tall(r.v)) * (r.slide ? quint(u) : smooth(r.gap - .1, r.gap, x)); return o; }
  const w = riseOf(r.gap - r.hold);
  o.loud = x < r.hold ? 1 : 0;
  o.h = Math.max(tall(r.v) * smooth(r.hold + w, r.hold, x), tall(nx.v) * smooth(w, 0, c.until));
  return o;
}

/* ---- the voices ---- */
const ms = s => Math.round(s * 200) * 5;              // 5 ms steps: the same phrase twice = one voice
const RUNGS = [150, 300, 600, 1200, 2400, 4600];      // the coarse ids, if a part would bake more than ID_CAP
export const exactId = r => r.legato && r.slide ? `${nameOf(r.n)}>${nameOf(r.to)}@${ms(r.hold)}+${ms(r.slide)}` : `${nameOf(r.n)}@${ms(r.hold)}`;
const coarseId = r => `${nameOf(r.n)}@${RUNGS.reduce((b, g) => Math.abs(Math.log(g / 1000 / r.hold)) < Math.abs(Math.log(b / 1000 / r.hold)) ? g : b)}`;
/** each note's voice id, in the order of line.notes */
export function idsOf(line){
  const exact = line.notes.map(exactId);
  return new Set(exact).size <= ID_CAP ? exact : line.notes.map(coarseId);
}
/** 'A4>C5@560+180' → { n, to, hold, end, slide } (s); a bare 'A4' is a 2 s note */
export function parseId(id){
  const m = /^([A-G]#?\d)(?:>([A-G]#?\d))?(?:@(\d+)(?:\+(\d+))?)?$/.exec(String(id)) || [0, 'A4'];
  const n = noteNum(m[1]), hold = Math.min(HOLD_MAX, (+m[3] || 2000) / 1000), slide = m[2] ? Math.min(hold, (+m[4] || 0) / 1000) : 0;
  return { n, to: m[2] ? noteNum(m[2]) : n, hold, end: hold, slide, legato: !!m[2] };
}
