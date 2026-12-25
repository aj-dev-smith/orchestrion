/* ============================================================
   KALIMBA — the pure math (no THREE scene, no DOM, no audio).

   THE MECHANISM: the note is the THROW, not the landing. Each pitch owns one spring-steel tine and
   one marble that lives in the spoon at the tine's tip.
     cocked   the tine is bent down by D and a felt-lined latch holds it; the marble sits in the spoon
     release  the latch lets go S seconds before the beat. Tine + marble are a mass on a spring, so
              the tip rises as −D·cos(ωt), a quarter period S = π/2ω, and crosses its rest line at
              its top speed D·ω. There the tine starts to slow and the marble does not: it leaves
              the spoon and the free tine SINGS. That instant is the beat.
     flight   the solved vertical arc (v0 = g·F/2) back to the rest line
     catch    the marble's own fall bends the tine down again, the same quarter wave backwards
              (−D·sin ωt), and at the bottom, where everything is at rest, the latch snaps shut
     wind     while it is latched a small winch sets the depth the NEXT throw needs
   So D = v0/ω: a longer flight needs a deeper bend, and you can read the coming note's height from
   how far its tine is pulled. A long gap waits COCKED, parked on the latch.
   A quarter wave is tens of times faster than gravity's own effect over S, which is ignored in it.
   Time is the only state: every function here is a pure fn of songTime.
   ============================================================ */
import { G, noteNum } from '../../engine.js';
import { laneClock, at, smooth } from '../clock.js';

export const g = -G.y;
export const F_MAX = .86;                    // the longest flight (s): apex g·F²/8
export const APEX = g * F_MAX * F_MAX / 8;
export const S = .06;                        // the quarter period (s): how long a throw or a catch takes
export const OMEGA = Math.PI / (2 * S);
export const D_MAX = g * F_MAX / 2 / OMEGA;  // the deepest bend
export const WIND = .16;                     // the share of every gap kept for the latched winch to re-set the depth
export const MIN_GAP = .205;                 // a tine cannot be played again sooner than this (a flight ≥ .05 s)
export const V_WINCH = 4;                    // the winch's top speed (u/s)
export const BALL_R = .17;
export const RING_HZ = 11, RING_A = .055;    // the tine's visible quiver after the throw
export const LO = 55, HI = 91;               // G3 … G6
export const MAX_LANES = 15;                 // a 17-key kalimba, less the two that fall off the box
export const NOTE_RE = /^[A-G]#?\d$/;        // a pitch name (sharps only: 'C4', 'F#5')

const fold = n => { while (n < LO) n += 12; while (n > HI) n -= 12; return n; };
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nameOf = n => NAMES[n % 12] + (Math.floor(n / 12) - 1);

/** Fit ANY part to the machine — never throws (a MIDI import or a hand-written song may send
    garbage): drops malformed events, folds out-of-range pitches by octaves, keeps the
    MAX_LANES most-used pitches. → { events: [[beat, note, vel, dur]], warnings: [...] }.
    build() and voiceIds() BOTH call this, so the bake and the strikes can never disagree. */
export function fitPart(part){
  const warnings = [], events = [];
  let bad = 0, folded = 0;
  for (const e of Array.isArray(part) ? part : []){
    if (!Array.isArray(e)) { bad++; continue; }
    const [beat, note, vel = 1, dur = 0] = e;
    if (!Number.isFinite(beat) || typeof note !== 'string' || !NOTE_RE.test(note) || !(vel > 0)) { bad++; continue; }
    const n = noteNum(note), f = fold(n);
    if (f !== n) folded++;
    events.push([beat, nameOf(f), Math.min(1, vel), Number.isFinite(dur) ? Math.max(0, dur) : 0]);
  }
  if (bad) warnings.push(`dropped ${bad} malformed event${bad > 1 ? 's' : ''}`);
  if (folded) warnings.push(`folded ${folded} note${folded > 1 ? 's' : ''} into ${nameOf(LO)}–${nameOf(HI)}`);
  const count = new Map();
  for (const e of events) count.set(e[1], (count.get(e[1]) || 0) + 1);
  if (count.size > MAX_LANES){
    const keep = new Set([...count].sort((a, b) => b[1] - a[1] || noteNum(a[0]) - noteNum(b[0])).slice(0, MAX_LANES).map(c => c[0]));
    warnings.push(`kept the ${MAX_LANES} most-used pitches (dropped ${count.size - MAX_LANES})`);
    return { events: events.filter(e => keep.has(e[1])), warnings };
  }
  return { events, warnings };
}

/** A tine's free length — a PURE FN OF ITS NOTE (a cantilever: pitch ∝ 1/L², an octave up = 1/√2). */
export const tineLen = note => 3.3 * Math.pow(2, -(noteNum(note) - LO) / 30);

/** Kalimba order: the lowest tine in the middle, then left, right, left … → each lane's place across
    the box (−(n−1)/2 … (n−1)/2, distinct), in pitch order. */
export function places(n){
  const mid = Math.floor((n - 1) / 2);
  return Array.from({ length: n }, (_, k) => mid + (k % 2 ? 1 : -1) * Math.ceil(k / 2) - (n - 1) / 2);
}

/** One lane: strike times (s, loop-local), velocities, the loop period. Repeats closer than MIN_GAP
    are thinned (the earlier one stays). → { L, vel, F[], D[] } — F/D belong to the throw at strike i. */
export function makeLane(times, vels, P){
  const wrap = t => ((t % P) + P) % P;
  const ev = times.map((t, k) => ({ s: +wrap(t).toFixed(9), v: vels[k] ?? 1 })).sort((a, b) => a.s - b.s);
  const kept = [];
  let thinned = 0;
  for (const e of ev){
    const last = kept.at(-1);
    if (last && e.s - last.s < MIN_GAP - 1e-9){ if (e.s > last.s) thinned++; last.v = Math.max(last.v, e.v); continue; }
    kept.push({ ...e });
  }
  while (kept.length > 1 && kept[0].s + P - kept.at(-1).s < MIN_GAP - 1e-9){ kept.pop(); thinned++; }
  const L = laneClock(kept.map(e => e.s), P);
  const F = L.gaps.map(gap => Math.min(F_MAX, gap * (1 - WIND) - 2 * S));
  // the winch has a top speed: after a short hold the next bend can only be so much deeper than this one,
  // so that throw is lower and its tine simply waits cocked for longer (round the loop until it settles)
  const n = F.length, k = 2 * OMEGA / g;                       // F = k·D
  for (let pass = 0; pass < 3 && n > 1; pass++) for (let i = 0; i < n; i++){
    const j = (i + 1) % n, hold = L.gaps[i] - F[i] - 2 * S;
    F[j] = Math.min(F[j], F[i] + k * V_WINCH * Math.min(hold, .5) / 1.5);
  }
  return { L, vel: kept.map(e => e.v), F, D: F.map(f => g * f / 2 / OMEGA), thinned };
}

/* the free tine's quiver: 0 at the throw and tapered to exactly 0 by the time the marble is back.
   Its first upward move is slower than the marble's (A·2πf < v0), so it never chases it. */
function quiver(x, F){
  const A = Math.min(RING_A, .45 * (g * F / 2) / (2 * Math.PI * RING_HZ)), u = 1 - x / F;
  return A * Math.sin(2 * Math.PI * RING_HZ * x) * Math.exp(-3 * x) * u * u;
}

/** The lane at songTime t. Heights are relative to the tine's REST line at the spoon.
      tine    the spoon's height          ball   the marble's underside
      vy      the marble's speed          latch  0 open … 1 shut
      mode    'cocked' | 'throw' | 'air' | 'catch'      load  how far it is bent, 0..1 of D_MAX
      armed, i, since, until, abs         the strike clock (clock.js at) */
export function laneAt(lane, t, start = -Infinity){
  const { L, F, D } = lane, tc = Math.max(t, start), c = at(L, tc, start), n = L.s.length;
  const j = c.armed ? c.next : (c.i + 1) % n;
  const out = { armed: c.armed, i: c.i, since: c.since, until: c.until, abs: c.abs, tine: 0, ball: 0, vy: 0, latch: 0, mode: 'cocked', load: 0 };
  const set = (mode, tine, ball, vy, latch) => { out.mode = mode; out.tine = tine; out.ball = ball; out.vy = vy; out.latch = latch;
    out.load = Math.max(0, -tine) / D_MAX; return out; };
  if (c.until <= S){                                     // the throw: −D·cos(ωx), x from the release
    const x = S - c.until, y = -D[j] * Math.cos(OMEGA * x);
    return set('throw', y, y, D[j] * OMEGA * Math.sin(OMEGA * x), 1 - smooth(0, S * .5, x));
  }
  if (c.armed) return set('cocked', -D[j], -D[j], 0, 1);
  const f = F[c.i], d = D[c.i], x = c.since;
  if (x < f) return set('air', quiver(x, f), g * f / 2 * x - g * x * x / 2, g * f / 2 - g * x, 0);
  if (x < f + S){                                        // the catch: the fall bends the tine
    const u = x - f, y = -d * Math.sin(OMEGA * u);
    return set('catch', y, y, -d * OMEGA * Math.cos(OMEGA * u), smooth(S * .5, S, u));
  }
  // latched: the winch moves the tine from the depth it was caught at to the depth the next throw needs
  const hold = L.gaps[c.i] - f - 2 * S, w = Math.min(hold, .5), y = -d + (d - D[j]) * smooth(0, w, x - f - S);
  return set('cocked', y, y, 0, 1);
}
