/* ============================================================
   HAND-BELL CHOIR — the pure math (no THREE scene, no DOM, no audio).

   THE MECHANISM. Each bell hangs mouth-down from a motor-driven arm over a felt damper cup. Inside,
   a marble on a hinged shaft is the clapper, held against the bell's back wall by a small magnet.
   To ring on the beat the arm swings the bell up and STOPS it there, and the clapper flies on:
     wind    the arm draws back
     swing   constant acceleration up to the peak speed W; the clapper is pinned to the back wall
     brake   the magnet lets go as the arm brakes at a constant rate, from W to rest, in T_B. The
             clapper's shaft is counterweighted, so it simply coasts at W. In T_B the bell turns
             W·T_B/2 and the clapper W·T_B: it gains W·T_B/2 on the bell, and it has to cross from
             the back wall to the front one, 2α. So   T_B = 4α / W,   exactly.
     strike  the bell has just come to rest, mouth to the audience, and the clapper meets it at W
     ring    the clapper bounces back to its magnet; the bell is held out while it sounds
     damp    the arm lowers the bell, and at the note's end the felt cup rises to kiss its lip
   Quick repeats skip the cup and take a shorter swing at the same W; faster still, a second bell of
   the same pitch takes every other note (as a ringer's two hands do).
   Time is the only state: every function here is a pure fn of songTime.
   ============================================================ */
import { noteNum } from '../../engine.js';
import { laneClock, at, smooth } from '../clock.js';
import { planLadder, bucketId, bucketIds, allBucketIds } from '../sustain.js';

// ---- the swing ----
export const ALPHA = .26;                    // the clapper's half-travel inside the bell (rad)
export const W = 7;                          // the arm's peak speed = the clapper's flight speed (rad/s)
export const T_B = 4 * ALPHA / W;            // the brake (s): the closed form above
export const PHI_S = 1.36;                   // the arm's angle at the strike (0 = hanging, π/2 = level)
const PHI_B = PHI_S - 2 * ALPHA;             // …where the brake begins
export const SWING = PHI_B + .36;            // the full acceleration run (it winds back to −.36 rad)
const T_A = 2 * SWING / W;                   // …and how long that takes
const T_R0 = .14, T_R1 = .32;                // a direct return from the strike to the wind-up takes T_R0 + k·T_R1 (time ∝ distance)
const T_HOLD = .08;                          // the least time held out
const K_MIN = .22;                           // the shortest swing, as a share of SWING
export const MIN_GAP = T_HOLD + T_R0 + K_MIN * (T_R1 + T_A) + T_B;   // one bell cannot ring twice sooner than this
export const E = .5;                         // clapper ↔ bell restitution
export const T_BACK = 2 * ALPHA / (E * W);   // the clapper's trip back to its magnet
const T_HOME = .55, T_WIND = .38, T_CUP = .14, CUP_DOWN = .16;
const LONG = .45 + T_HOME + T_CUP + CUP_DOWN + T_WIND + T_A + T_B;   // a gap this long has time to be damped
export const RING_MAX = 3.4;                 // an undamped bell is lowered after this long

// ---- the bells ----
export const LO = 55, HI = 96;               // G3 … C7
export const MAX_LANES = 12;                 // bells on the beam (a doubled pitch counts twice)
export const NOTE_RE = /^[A-G]#?\d$/;        // a pitch name (sharps only: 'C4', 'F#5')
export const CROWN = 1.05;                   // axle → the bell's crown (the handle)
/** A bell's mouth radius: a PURE FN OF ITS NOTE. */
export const bellR = note => .6 * Math.pow(2, -(noteNum(note) - LO) / 40);
export const bellH = note => 2.15 * bellR(note);
/** the bell's OUTER profile: [depth below the crown, radius] in units of (height, mouth radius) */
export const PROFILE = [[0, .2], [.03, .36], [.12, .5], [.32, .57], [.55, .64], [.75, .755], [.9, .9], [1, 1]];
export const WALL = .05;                     // wall thickness (of the mouth radius)
export function innerR(f){                   // the inner wall's radius at depth f (0..1), in mouth radii
  let k = 1; while (k < PROFILE.length - 1 && PROFILE[k][0] < f) k++;
  const [a, ra] = PROFILE[k - 1], [b, rb] = PROFILE[k];
  return ra + (rb - ra) * (f - a) / (b - a) - WALL;
}
/** the clapper: shaft length from the crown, and the marble's radius, sized so that at ±ALPHA the
    marble exactly touches the wall */
export function clapper(note){
  const r = bellR(note), len = .77 * bellH(note);
  return { len, rad: innerR(.77 * Math.cos(ALPHA)) * r - len * Math.sin(ALPHA) };
}
/** how far below its hanging mouth a bell's lip dips as it swings (what the cup must clear) */
export const lipDip = note => Math.hypot(CROWN + bellH(note), bellR(note)) - (CROWN + bellH(note));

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

/** The choir: which bell rings what. A pitch whose repeats come faster than MIN_GAP gets a second bell
    (while there is room on the beam); what even two cannot reach is thinned.
    evs: [{ note, t, vel, tDur }] → { lanes: [{ note, twin, lane }] in pitch order, thinned } */
export function makeChoir(evs, P){
  const by = new Map(), wrap = t => +(((t % P) + P) % P).toFixed(9);
  for (const e of evs){
    const s = wrap(e.t), L = by.get(e.note) || by.set(e.note, []).get(e.note), same = L.find(x => x.s === s);
    if (same){ same.v = Math.max(same.v, e.vel); same.d = Math.max(same.d, e.tDur || 0); }
    else L.push({ s, v: e.vel, d: e.tDur || 0 });
  }
  let spare = MAX_LANES - by.size, thinned = 0;
  const lanes = [];
  for (const [note, L] of [...by].sort((a, b) => noteNum(a[0]) - noteNum(b[0]))){
    L.sort((a, b) => a.s - b.s);
    const tight = L.some((e, i) => L.length > 1 && (i + 1 < L.length ? L[i + 1].s : L[0].s + P) - e.s < MIN_GAP);
    const hands = tight && spare > 0 ? (spare--, [[], []]) : [[]];
    for (const e of L){
      const free = hands.filter(h => !h.length || (e.s - h.at(-1).s >= MIN_GAP && h[0].s + P - e.s >= MIN_GAP));
      if (!free.length){ thinned++; continue; }
      free.sort((a, b) => (a.at(-1)?.s ?? -1) - (b.at(-1)?.s ?? -1))[0].push(e);
    }
    hands.forEach((h, k) => { if (h.length) lanes.push({ note, twin: k, lane: makeLane(h, P) }); });
  }
  return { lanes, thinned };
}

/** One bell: hits [{ s, v, d }] sorted → its lane. plan[i] = the way from strike i to strike i+1:
      kn    the next swing's length (share of SWING)        damp  it goes home to the cup in between
      off   when the note ends (s after the strike)         home  when the arm is back at rest */
export function makeLane(hits, P){
  const L = laneClock(hits.map(h => h.s), P);
  const plan = L.gaps.map((gap, i) => {
    if (gap >= LONG){
      const latest = gap - T_A - T_B - T_WIND - CUP_DOWN, d = hits[i].d || RING_MAX;
      const off = Math.min(latest, Math.max(T_HOLD + T_HOME + T_CUP, d));
      return { gap, kn: 1, damp: true, off, home: off - T_CUP, back: off - T_CUP - T_HOME };
    }
    const kn = Math.min(1, (gap - T_B - T_HOLD - T_R0) / (T_R1 + T_A));
    return { gap, kn, damp: false, off: gap, home: 0, back: gap - T_B - T_R0 - kn * (T_A + T_R1) };
  });
  return { L, vel: hits.map(h => h.v), plan };
}

const wound = k => PHI_B - k * SWING;                   // the angle a swing of length k starts from
/** the arm + clapper `until` seconds before a strike, for a swing of length k (until ≤ T_B + k·T_A) */
function swingAt(until, k){
  if (until <= T_B){                                    // braking; the clapper coasts across
    const x = T_B - until;
    return { phi: PHI_B + W * x - W / T_B * x * x / 2, w: W * (1 - x / T_B), psi: -ALPHA + W / T_B * x * x / 2, free: true };
  }
  const Ta = k * T_A, x = Ta + T_B - until;
  return { phi: wound(k) + W / Ta * x * x / 2, w: W * x / Ta, psi: -ALPHA, free: false };
}
const quint = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 - 15 * u + 6 * u * u);   // rest to rest, no jerk

/** The bell at songTime t:
      phi, w   the arm's angle (0 hanging, + toward the audience) and speed
      psi      the clapper's angle inside the bell (−ALPHA on its magnet … +ALPHA on the front wall)
      cup      the damper: 0 lowered … 1 kissing the lip
      drive    the motor's effort, 0..1        held  the clapper is on its magnet
      sounding seconds since the strike while undamped, else Infinity
      armed, i, since, until, abs   the strike clock (clock.js at) */
export function bellAt(lane, t, start = -Infinity){
  const { L, plan } = lane, tc = Math.max(t, start), c = at(L, tc, start);
  const o = { armed: c.armed, i: c.i, since: c.since, until: c.until, abs: c.abs, phi: 0, w: 0, psi: -ALPHA, cup: 0, drive: 0, held: true, sounding: Infinity };
  const p = c.armed ? { damp: true, kn: 1, off: -Infinity, home: -Infinity, back: -Infinity, gap: Infinity } : plan[c.i];
  if (!c.armed){
    if (c.since < p.off) o.sounding = c.since;
    if (c.since < T_BACK){ o.psi = ALPHA - E * W * c.since; o.held = false; }
  }
  const tSwing = T_B + p.kn * T_A;
  if (c.until <= tSwing){
    const s = swingAt(c.until, p.kn);
    o.phi = s.phi; o.w = s.w; o.psi = s.psi; o.held = !s.free; o.drive = 1;
    return o;
  }
  if (!p.damp){                                          // straight back to the next wind-up
    const u = (c.since - p.back) / (T_R0 + p.kn * T_R1);
    o.phi = PHI_S + (wound(p.kn) - PHI_S) * quint(u); o.drive = u > 0 ? .5 : .15;
    return o;
  }
  const w0 = tSwing + T_WIND;                            // the wind-up begins this long before the strike
  if (c.until <= w0){ o.phi = wound(1) * quint((w0 - c.until) / T_WIND); o.drive = .5; return o; }
  o.cup = Math.min(c.armed ? 1 : smooth(p.home, p.off, c.since), smooth(w0, w0 + CUP_DOWN, c.until));
  if (!c.armed && c.since < p.home){ const u = (c.since - p.back) / T_HOME; o.phi = PHI_S * (1 - quint(u)); o.drive = u > 0 ? .35 : .15; }
  return o;
}

/* ---- the voices: a bell rings until its cup (or the next strike) stops it (../sustain.js buckets) ---- */
export const NATIVE = 3;                                 // the base render's own hold (s)
const pairsOf = choir => choir.lanes.flatMap(l => l.lane.plan.map(p => [l.note, p.off]));
export const ladderOf = choir => planLadder(pairsOf(choir), () => NATIVE);
export const idOf = (note, off, ladder) => bucketId(note, off, NATIVE, ladder);
export const idsOf = choir => bucketIds(pairsOf(choir), () => NATIVE, ladderOf(choir));
export const allIds = notes => allBucketIds(notes, () => NATIVE);
