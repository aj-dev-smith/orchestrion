/* ============================================================
   CHIMES — the pure math (no THREE scene, no DOM, no audio).

   THE MECHANISM. A row of tubes hangs in a timber frame, free to swing toward and away from the
   audience. Every tube has TWO clappers, one in front of its cap and one behind: a marble on a rod
   that pivots ABOVE the cap. A cord runs from the marble up to a winch drum on a turning line shaft.
     wind   the drum's clutch slips against the shaft, which always turns faster than any haul needs
            (SPIN, tested), so the drum only ever takes speed FROM it: the cord hauls the marble up and over, past the height
            of its own pivot; how high says how loud
     drop   the clutch lets go, the drum free-wheels, the marble falls: the EXACT large pendulum
            (elliptic functions), released early by its own fall time so it lands on the beat
     strike the two clappers take turns, so the tube is knocked away from one and toward the other
     catch  the marble bounces off (restitution E) and swings up freely; the drum takes in the slack and
            its ratchet stops the marble at the top of the bounce. In a hurry the drum pulls at once.
   A cord can only PULL: whenever the marble is on the cord its motion needs a tension ≥ 0 (tested).

   THE TUBE SWINGS, and is still swinging when it is struck again. It is a rigid rod on a pin with a
   felt washer: a damped LINEAR pendulum, φ'' + 2γφ' + (γ² + ωd²)φ = 0, whose rate ω follows from its
   length, and each strike adds a fixed kick (the impulse of the bounce). Because it is linear, the
   whole loop has a closed form: x(t) = steady(t) − Φ(t − first)·steady(first), where `steady` is the
   loop's periodic solution (one 2×2 solve) and the second term is loop 1 starting from rest.
   Every clapper is then aimed at WHERE THE TUBE WILL BE and HOW FAST IT IS MOVING: the contact angle
   solves "marble touches collar" exactly, and the drop height is chosen so that the bounce gives the
   tube the note's own kick, whatever the tube is doing (same velocity = same blow).
   Time is the only state: every function here is a pure fn of songTime.
   ============================================================ */
import { noteNum } from '../../engine.js';
import { laneClock, at, firstAt, smooth } from '../clock.js';
import { planLadder, bucketId, bucketIds, allBucketIds } from '../sustain.js';

export const g = 14.5;                       // |G| — engine.js gravity

// ---- the tube ----
export const LO = 55, HI = 79;               // G3 … G5
export const TUBE_R = .15;                   // the struck collar's radius
/** a free-free bar: f ∝ 1/L², so L ∝ 1/√f. A PURE FN OF THE NOTE (4.3 u at G3, half that at G5) */
export const tubeL = note => 4.3 * Math.pow(2, -(noteNum(note) - LO) / 24);
export const DROP = .16;                     // pin → the top of the tube
export const HIT = .42;                      // pin → the strike point (on the collar, .26 below the top)
const RHO = 1.5;                             // the tube's mass per length (a marble = 1)
export const GAMMA = .9;                     // the pin's felt washer: the swing's decay (1/s)
/** the tube as a compound pendulum about its pin: inertia, and the swing rate that follows from it */
export function tubeOf(note){
  const L = tubeL(note), cm = DROP + L / 2, I = RHO * L * (L * L / 12 + cm * cm);
  const w0 = Math.sqrt(g * RHO * L * cm / I);
  return { L, I, w0, wd: Math.sqrt(w0 * w0 - GAMMA * GAMMA) };
}

// ---- the clapper ----
export const BALL_R = .19;                   // the marble
export const ROD = .8;                       // pivot → marble centre
export const HUB = .05;                      // the rod's hub on its axle: the cord must pass it
export const REACH = TUBE_R + BALL_R;        // the pivot stands this far in front of (behind) the pin
export const PIVOT_UP = ROD - HIT;           // …and this far above it
export const W0 = Math.sqrt(g / ROD);        // the pendulum's small-swing rate
export const E = .4;                         // restitution: marble ↔ collar
export const V_MIN = 3.5, V_MAX = 5.6;       // closing speed at the collar of a tube at rest, pp … ff (u/s)
export const speedOf = vel => V_MIN + (V_MAX - V_MIN) * Math.max(0, Math.min(1, vel));
export const PULL = 45;                      // the winch's hardest haul (rad/s²)
export const T_WIND = 1.15;                  // an unhurried wind-up (s)
export const T_TOP = .22;                    // …and the wait at the top
export const T_LATCH = .03;                  // the shortest wait at the top
export const PARK = .55;                     // where a clapper waits through the count-in (rad)
export const DRUM = { z: .45, y: 1.3, r: .1 };   // the winch drum, from the pivot (z outward)
export const SPIN = 42;                      // both line shafts' rate (rad/s, the same way round): no drum may wind faster
/** the change of swing rate one strike gives the tube (rad/s) */
export const kickOf = (note, vel) => { const { I } = tubeOf(note); return HIT / I * (1 + E) * speedOf(vel) / (1 + HIT * HIT / I); };

/* ---- the exact pendulum: θ = 2·asin(k·sn), k = sin(amplitude / 2) ---- */
/** K(k), and F(ψ, k) for |ψ| ≤ π/2 (the AGM / Landen forms) */
export function ellipF(psi, k){
  if (Math.abs(psi) > Math.PI / 2 - 1e-12) return Math.sign(psi) * ellipK(k);
  let a = 1, b = Math.sqrt(1 - k * k), n = 0, p = psi;
  while (Math.abs(a - b) > 1e-14 && n < 12){
    p += Math.atan(b / a * Math.tan(p)) + Math.PI * Math.floor(p / Math.PI + .5);
    const m = (a + b) / 2; b = Math.sqrt(a * b); a = m; n++;
  }
  return p / (2 ** n * a);
}
export function ellipK(k){ let a = 1, b = Math.sqrt(1 - k * k); for (let n = 0; n < 12 && Math.abs(a - b) > 1e-15; n++){ const m = (a + b) / 2; b = Math.sqrt(a * b); a = m; } return Math.PI / (2 * a); }
function snCn(u, k){
  const A = [1], C = [k];
  let b = Math.sqrt(1 - k * k), n = 0;
  while (Math.abs(C[n]) > 1e-15 && n < 12){ const a = A[n]; A.push((a + b) / 2); C.push((a - b) / 2); b = Math.sqrt(a * b); n++; }
  let p = 2 ** n * A[n] * u;
  for (let j = n; j > 0; j--) p = (Math.asin(Math.max(-1, Math.min(1, C[j] * Math.sin(p) / A[j]))) + p) / 2;
  return [Math.sin(p), Math.cos(p)];
}
/** the swing that passes θ at rate w: { k, A (its top), T (the time between θ and the top) } */
export function orbit(th, w){
  const s = Math.sin(th / 2), k = Math.min(.9995, Math.hypot(s, w / (2 * W0))), K = ellipK(k);
  return { k, K, A: 2 * Math.asin(k), T: (K - ellipF(Math.asin(Math.max(-1, Math.min(1, s / k))), k)) / W0 };
}
/** s seconds from the top of a swing: [θ, |θ'|] */
function fromTop(o, s){ const [sn, cn] = snCn(o.K - W0 * s, o.k); return [2 * Math.asin(o.k * sn), 2 * o.k * W0 * Math.abs(cn)]; }

/** WHERE THEY MEET. ph, dph = the tube's angle and rate (+ = toward this clapper).
    th: the marble (REACH + ROD·sinθ out, HIT − ROD·(1 − cosθ) down) is exactly BALL_R + TUBE_R from
    the tube's axis. arm: the lever of the blow about the tube's pin. */
export function meet(ph){
  const c = Math.cos(ph), s = Math.sin(ph);
  let th = 0;
  for (let n = 0; n < 8; n++) th -= ((REACH + ROD * Math.sin(th)) * c - (HIT - ROD * (1 - Math.cos(th))) * s - REACH) / (ROD * Math.cos(th - ph));
  return { th, arm: (REACH + ROD * Math.sin(th)) * s + (HIT - ROD * (1 - Math.cos(th))) * c };
}
/** THE BLOW that changes the tube's rate by `kick`: J the impulse, V the closing speed it takes at
    restitution E, w the clapper's rate in (that closes at V on a tube moving at dph), wOut its rate back out */
export function strike({ I }, kick, ph, dph){
  const { th, arm } = meet(ph), c = Math.cos(th - ph), J = kick * I / arm, V = J * (c * c + arm * arm / I) / (1 + E);
  const w = (V - arm * dph) / (ROD * c);
  return { th, arm, J, V, w, wOut: J * c / ROD - w };
}
/** marble centre ↔ tube axis, minus the two radii (≥ 0 = clear), for a clapper at θ */
export const clearance = (th, ph) => (REACH + ROD * Math.sin(th)) * Math.cos(ph) - (HIT - ROD * (1 - Math.cos(th))) * Math.sin(ph) - REACH;

/** the hurried reload: haul at PULL from (θ, w) until the marble has just the speed to coast to the top A */
function haul(th, w, A){
  const E1 = th1 => (w * w) / 2 + PULL * (th1 - th) - W0 * W0 * (Math.cos(th1) - Math.cos(A));
  let lo = th, hi = A;
  for (let n = 0; n < 46; n++){ const m = (lo + hi) / 2; if (E1(m) < 0) lo = m; else hi = m; }
  const w1 = Math.sqrt(Math.max(0, w * w + 2 * PULL * (hi - th))), o = orbit(hi, w1);
  return { th, w, tp: (w1 - w) / PULL, o, T: (w1 - w) / PULL + o.T };
}
/** the least time one clapper needs before a strike of velocity vel, wherever the tube may be in its
    swing: LOOSE is the pile-up of kicks allowed for. Even repeats stay under it; a contrived rhythm swings
    a tube to 1.32, but not at the worst moment too, so the reload still makes it (the test hunts for one that doesn't) */
export const LOOSE = 1.2;
export function needOf(vel, note){
  const { w0 } = tubeOf(note), ph = LOOSE * kickOf(note, 1) / w0, V = speedOf(vel);
  const fast = V + Math.hypot(V * ph * REACH / HIT, ph * w0 * HIT), th = -ph * HIT / ROD, o = orbit(th, fast / ROD);
  return haul(th, .8, o.A).T + T_LATCH + o.T;
}
export const TUBE_GAP = .25;                 // …and one tube between its two clappers
export const MIN_GAP = Math.ceil(needOf(1, 'G5') / 2 * 1000) / 1000;   // s: the steady repeat of one tube, ff, its clappers taking turns

// ---- fitting a part ----
export const MAX_LANES = 13;                 // tubes in the frame (a doubled pitch counts twice)
export const MAX_EVENTS = 800;
export const NOTE_RE = /^[A-G]#?\d$/;        // a pitch name (sharps only: 'C4', 'F#5')
const fold = n => { while (n < LO) n += 12; while (n > HI) n -= 12; return n; };
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nameOf = n => NAMES[n % 12] + (Math.floor(n / 12) - 1);

/** Fit ANY part to the machine — never throws. → { events: [[beat, note, vel, dur]], warnings }.
    build() and voiceIds() BOTH call this, so the bake and the strikes can never disagree. */
export function fitPart(part){
  const warnings = [];
  let events = [], bad = 0, folded = 0;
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
    events = events.filter(e => keep.has(e[1]));
  }
  if (events.length > MAX_EVENTS){
    warnings.push(`dropped the ${events.length - MAX_EVENTS} softest notes`);
    events = events.map((e, i) => [e, i]).sort((a, b) => b[0][2] - a[0][2] || a[1] - b[1]).slice(0, MAX_EVENTS).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  }
  return { events, warnings };
}

/* one tube's strikes so far (in time order): the clapper that can take e, or 0 */
function sideFor(note, hits, e, P){
  const ok = (a, b, need) => (b.s - a.s) >= need - 1e-9 && (a.s + P - b.s) >= TUBE_GAP;
  if (hits.length && !(ok(hits.at(-1), e, TUBE_GAP) && hits[0].s + P - e.s >= TUBE_GAP)) return 0;
  const free = sd => {
    const own = hits.filter(h => h.side === sd);
    return !own.length ? P >= needOf(e.v, note) : e.s - own.at(-1).s >= needOf(e.v, note) && own[0].s + P - e.s >= needOf(own[0].v, note);
  };
  const turn = hits.length ? -hits.at(-1).side : 1;      // the clappers take turns (the front one starts)
  return free(turn) ? turn : free(-turn) ? -turn : 0;
}

/** The frame: which tube, and which of its clappers, plays what. A pitch that repeats faster than one
    tube's two clappers can reload gets a second tube while there is room; the rest is thinned.
    evs: [{ note, t, vel, tDur }] → { lanes: [{ note, twin, lane }] low → high, thinned } */
export function makeFrame(evs, P){
  const by = new Map(), wrap = t => +(((t % P) + P) % P).toFixed(9);
  for (const e of evs){
    const s = wrap(e.t), L = by.get(e.note) || by.set(e.note, []).get(e.note), same = L.find(x => x.s === s);
    if (same){ same.v = Math.max(same.v, e.vel); same.d = Math.max(same.d, e.tDur || 0); }
    else L.push({ s, v: e.vel, d: e.tDur || 0 });
  }
  let spare = MAX_LANES - by.size, thinned = 0;
  const lanes = [];
  const deal = (note, L, n) => {
    const tubes = Array.from({ length: n }, () => []);
    let lost = 0;
    for (const e of L){
      let put = false;
      for (const T of [...tubes].sort((a, b) => (a.at(-1)?.s ?? -1) - (b.at(-1)?.s ?? -1))){
        const side = sideFor(note, T, e, P);
        if (side){ T.push({ ...e, side }); put = true; break; }
      }
      if (!put) lost++;
    }
    return { tubes, lost };
  };
  for (const [note, L] of [...by].sort((a, b) => noteNum(a[0]) - noteNum(b[0]))){
    L.sort((a, b) => a.s - b.s);
    let r = deal(note, L, 1);
    if (r.lost && spare > 0){ const two = deal(note, L, 2); if (two.lost < r.lost){ r = two; spare--; } }
    thinned += r.lost;
    r.tubes.forEach((h, k) => { if (h.length) lanes.push({ note, twin: k, lane: makeLane(note, h, P) }); });
  }
  return { lanes, thinned };
}

// ---- the damper: two felt jaws that ride on the tube's own yoke ----
export const T_JAW = .14, JAW_LEAD = .12;    // closing (or opening) time; open again this long before a strike
const MIN_RING = .25;

/** One tube. hits [{ s, v, d, side: ±1 }] sorted. d > 0 = the jaws stop it d s after the strike. */
export function makeLane(note, hits, P){
  const T = laneClock(hits.map(h => h.s), P), tube = tubeOf(note), n = hits.length;
  const kick = hits.map(h => -h.side * kickOf(note, h.v));
  // the periodic swing: one pass from rest, then the 2×2 solve (1 − Φ(P))·x = that pass
  const step = (x, i) => glide(tube, [x[0], x[1] + kick[i]], T.gaps[i]);
  let b = [0, 0];
  for (let i = 0; i < n; i++) b = step(b, i);
  const c0 = glide(tube, [1, 0], P), c1 = glide(tube, [0, 1], P), a = 1 - c0[0], d = 1 - c1[1], q = -c1[0], r = -c0[1], det = a * d - q * r;
  const pre = [[(d * b[0] - q * b[1]) / det, (a * b[1] - r * b[0]) / det]];     // just before strike i
  for (let i = 0; i + 1 < n; i++) pre.push(step(pre[i], i));
  const off = hits.map((h, i) => {
    const latest = T.gaps[i] - 2 * T_JAW - JAW_LEAD;
    return h.d > 0 && latest >= MIN_RING && h.d <= latest ? Math.max(MIN_RING, h.d) : Infinity;
  });
  const sides = [1, -1].map(side => {
    const idx = hits.map((h, i) => h.side === side ? i : -1).filter(i => i >= 0);
    return { side, idx, L: laneClock(idx.map(i => hits[i].s), P) };
  });
  return { note, P, T, tube, kick, pre, off, sides, vel: hits.map(h => h.v), side: hits.map(h => h.side) };
}
/** the free swing: state x = [φ, φ'] after t seconds */
export function glide({ wd }, [p, v], t){
  const e = Math.exp(-GAMMA * t), c = Math.cos(wd * t), s = Math.sin(wd * t), q = (v + GAMMA * p) / wd;
  return [e * (p * c + q * s), e * (v * c - (GAMMA * q + wd * p) * s)];
}
/** the tube just BEFORE its strike i at absolute time abs (loop 1 starts from rest) */
function before(ln, i, abs, start){
  const f = firstAt(ln.T, start), x = ln.pre[i];
  if (!Number.isFinite(f)) return x;
  const j = ln.T.s.indexOf(+(((f % ln.P) + ln.P) % ln.P).toFixed(9)), y = glide(ln.tube, ln.pre[Math.max(0, j)], abs - f);
  return [x[0] - y[0], x[1] - y[1]];
}
/** The tube at songTime t: ph, dph (+ = toward the audience); since / i / abs of its last strike;
    jaws 0 open … 1 clamped; sounding = seconds since the strike while it rings, else Infinity */
export function tubeAt(ln, t, start = -Infinity){
  const c = at(ln.T, Math.max(t, start), start);
  if (c.armed) return { ph: 0, dph: 0, i: -1, since: Infinity, abs: -Infinity, sounding: Infinity, jaws: smooth(JAW_LEAD, JAW_LEAD + T_JAW, c.until) };
  const x = before(ln, c.i, c.abs, start), [ph, dph] = glide(ln.tube, [x[0], x[1] + ln.kick[c.i]], c.since), off = ln.off[c.i];
  return { ph, dph, i: c.i, since: c.since, abs: c.abs, sounding: c.since < off ? c.since : Infinity,
    jaws: off === Infinity ? 0 : Math.min(smooth(off - T_JAW, off, c.since), smooth(JAW_LEAD, JAW_LEAD + T_JAW, c.until)) };
}

/** One blow in full: strike i of the tube at absolute time abs, seen from its own clapper's side.
    { th, w (inward), wOut (outward), drop: the orbit it falls along, up: the one it bounces along } */
export function blow(ln, i, abs, start = -Infinity){
  const sd = ln.side[i], [p, v] = before(ln, i, abs, start), m = strike(ln.tube, Math.abs(ln.kick[i]), sd * p, sd * v);
  return { ...m, ph: sd * p, dph: sd * v, drop: orbit(m.th, m.w), up: orbit(m.th, m.wOut) };
}
const quint = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 - 15 * u + 6 * u * u);

/** The clapper on side k (0 front, 1 back) at songTime t:
      th, w   its angle (0 = hanging at the collar, + = swung out and up) and rate (+ = outward)
      grip    how hard the drum is hauling, 0 (free-wheeling) … 1       phase  what it is doing */
export function clapperAt(ln, k, t, start = -Infinity){
  const { L, idx } = ln.sides[k], tc = Math.max(t, start);
  if (!idx.length) return { th: PARK, w: 0, grip: .12, phase: 'park' };
  const c = at(L, tc, start), nx = blow(ln, idx[c.next], tc + c.until, start), A = nx.drop.A;
  if (c.until <= nx.drop.T){ const [th, w] = fromTop(nx.drop, nx.drop.T - c.until); return { th, w: -w, grip: 0, phase: 'drop' }; }
  const wind = nx.drop.T + T_TOP + T_WIND;                       // the unhurried wind-up starts this long before
  const rise = (from) => {
    if (c.until >= wind) return { th: from, w: 0, grip: .12, phase: 'wait' };
    const u = (wind - c.until) / T_WIND;
    return u >= 1 ? { th: A, w: 0, grip: .25, phase: 'top' }
      : { th: from + (A - from) * quint(u), w: (A - from) / T_WIND * 30 * u * u * (1 - u) * (1 - u), grip: .35 + .65 * Math.sin(Math.PI * u), phase: 'wind' };
  };
  if (c.armed) return c.first - start >= wind ? rise(PARK) : { th: A, w: 0, grip: .25, phase: 'top' };
  const pv = blow(ln, idx[c.i], c.abs, start);
  if (c.gap >= pv.up.T + .06 + wind){                            // time to spare: a free bounce, the ratchet, then wind
    if (c.since < pv.up.T){ const [th, w] = fromTop(pv.up, pv.up.T - c.since); return { th, w, grip: .12, phase: 'bounce' }; }
    return rise(pv.up.A);
  }
  const h = haul(pv.th, pv.wOut, A), s = c.since;                // in a hurry: haul straight off the bounce, coast to the top
  if (s < h.tp) return { th: h.th + h.w * s + PULL * s * s / 2, w: h.w + PULL * s, grip: 1, phase: 'haul' };
  if (s < h.T){ const [th, w] = fromTop(h.o, h.T - s); return { th, w, grip: .3, phase: 'coast' }; }
  return { th: A, w: 0, grip: .25, phase: 'top' };
}
/** The cord, seen from its own clapper's side (z outward, from the pivot): from the marble (z, y) it runs
    TANGENT to the drum at (ez, ey). Both shafts turn the same way, so both cords climb the drum's rear
    face: the inner one in front (side 1), the outer one behind (side -1).
    turn = the drum's angle in the shaft's own sense: what is left off the drum, plus how far round the
    cord touches it, so the cord never slips on the drum. */
export function cordAt(th, side = 1){
  const z = ROD * Math.sin(th), y = -ROD * Math.cos(th), r = DRUM.r;
  const dz = DRUM.z - z, dy = DRUM.y - y, D = Math.hypot(dz, dy), len = Math.sqrt(D * D - r * r);
  const c = len / D, s = side * r / D, uz = (dz * c - dy * s) / D, uy = (dy * c + dz * s) / D;
  const ez = z + uz * len, ey = y + uy * len;
  return { z, y, ez, ey, uz, uy, len, turn: Math.atan2(side * (ez - DRUM.z), ey - DRUM.y) - len / r };
}

/* ---- the voices: free-ringing unless the jaws stop it (../sustain.js buckets for iOS) ---- */
export const NATIVE = 4;                                 // the base render's own hold (s)
const holdOf = off => Number.isFinite(off) ? off : NATIVE;
const pairsOf = f => f.lanes.flatMap(l => l.lane.off.map(o => [l.note, holdOf(o)]));
export const ladderOf = f => planLadder(pairsOf(f), () => NATIVE);
export const idOf = (note, off, ladder) => bucketId(note, holdOf(off), NATIVE, ladder);
export const idsOf = f => bucketIds(pairsOf(f), () => NATIVE, ladderOf(f));
export const allIds = notes => allBucketIds(notes, () => NATIVE);

export const PART_LIMITS = Object.freeze({
  lo: LO, hi: HI, center: 67, pitches: MAX_LANES, poly: MAX_LANES,
  gap: MIN_GAP,                              // s, same-pitch repeat on one tube (a second tube halves it when there is room)
  ioi: 0,                                    // tubes are independent
  voices: 1, maxEvents: MAX_EVENTS, sustain: true, minDur: 0, maxDur: NATIVE,
});
