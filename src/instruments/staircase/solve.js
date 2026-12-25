/* ============================================================
   XYLOPHONE STAIRCASE — the pure math (no THREE scene, no DOM, no audio).

   THE MECHANISM. One bar per pitch, set out as a flight of steps, the highest note at the top. Up to
   LANES marbles share it, each in its own track across the depth of the steps, so they never meet.
     hop     bar → bar: the solved arc (solveLaunch) that lands exactly on the next note. Down the
             steps is mostly gravity; back up, or a repeat, is paid for by a solenoid under the bar
     trip    when the next note is out of a marble's reach it hops off the foot of the stairs into a
             sprung cup; a turning coil carries it up under the steps to a plunger at the top, which
             waits, then throws it so that it lands on its next bar on the beat
   WHO PLAYS WHAT is planned once: note by note, the marble that gets there most easily takes it (a
   hop if one can, else a marble that has had time for the trip). So a falling scale is one marble
   running downstairs, a chord is several landing together, and any melody at all can be played.
   A hop is only allowed if the ball clears every other step (clears()).
   Time is the only state: every function here is a pure fn of songTime.
   ============================================================ */
import { G, noteNum } from '../../engine.js';
import { laneClock, at, smooth } from '../clock.js';

export const g = -G.y;
export const LO = 60, HI = 103;                   // C4 … G7
export const MAX_LANES = 14;                      // steps
export const NOTE_RE = /^[A-G]#?\d$/;             // a pitch name (sharps only: 'C4', 'F#5')
export const LANES = 7, LANE_Z = .42;             // marbles, and the depth each one has to itself
export const BALL_R = .16;
export const DX = .74, DY = .31;                  // the tread and the rise
export const HALF_W = .22, BAR_T = .1;            // a bar's half-width (x) and thickness
export const Y0 = 2.25;                           // the lowest bar's top
export const E = .6;                              // restitution
// what a hop may ask for
const HOP_MIN = .1, HOP_MAX = 1.1, VX_MAX = 9, VY_MIN = .3;
// the trip
const EXIT_UP = [.3, .55, .85, 1.2, 1.7], LOB_UP = [1.55, 1.8, 2.1, 2.5];   // the rise of the hop off the stairs / of the plunger's throw: the first that clears every step
export const SETTLE = .25;                        // the cup gives, and comes to rest
const V_COIL = 7;                                 // the coil's best average carrying speed (u/s)
export const DRAW = .28, SNAP = .05;              // the plunger: drawing back, and the quarter-wave throw
export const PITCH = .5;                          // the coil's pitch (its real one divides its length exactly)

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

/** A bar's length (across the depth) — a PURE FN OF ITS NOTE: f ∝ 1/L² (always longer than the tracks are wide) */
export const barLen = note => 3.3 + 1.1 * (Math.pow(2, -(noteNum(note) - LO) / 24) - .29);
export const laneZ = l => (l - (LANES - 1) / 2) * LANE_Z;

/** The steps for n pitches. k = 0 is the TOP step (the highest note). bars[k] = where a marble's CENTRE is
    when it touches bar k; cup / nest = its centre at the foot and in the plunger; len, turns = the coil. */
export function stairs(n){
  const bars = Array.from({ length: n }, (_, k) => ({ x: (k - (n - 1) / 2) * DX, y: Y0 + (n - 1 - k) * DY + BALL_R }));
  const nest = { x: bars[0].x - 1.1, y: bars[0].y - BALL_R - .45 }, cup = { x: bars[n - 1].x + 1.15, y: Y0 - 1.02 };
  const len = Math.hypot(nest.x - cup.x, nest.y - cup.y);
  return { n, bars, nest, cup, len, turns: Math.max(1, Math.round(len / PITCH)), out: [], inn: [] };
}
const launch = (a, b, dt) => ({ vx: (b.x - a.x) / dt, vy: (b.y - a.y) / dt + g * dt / 2 });
const along = (a, v, x) => ({ x: a.x + v.vx * x, y: a.y + v.vy * x - g * x * x / 2 });
/** the distance from a marble's centre to a bar's cross-section */
export function barDist(S, k, p){
  const top = S.bars[k].y - BALL_R, dx = Math.max(0, Math.abs(p.x - S.bars[k].x) - HALF_W), dy = Math.max(0, p.y - top, top - BAR_T - p.y);
  return Math.hypot(dx, dy);
}
function clears(S, a, v, dt){
  for (let i = 1; i < 32; i++){
    const p = along(a, v, dt * i / 32);
    for (let k = 0; k < S.n; k++) if (barDist(S, k, p) < BALL_R - 2e-3) return false;
  }
  return true;
}
/** bar a → bar b in dt, or null if a marble can't (too fast, too flat, or a step is in the way) */
export function hop(S, a, b, dt){
  if (!(dt >= HOP_MIN && dt <= HOP_MAX)) return null;
  const v = launch(S.bars[a], S.bars[b], dt);
  return Math.abs(v.vx) <= VX_MAX && v.vy >= VY_MIN && clears(S, S.bars[a], v, dt) ? { ...v, dt } : null;
}
/** off bar a into the cup, and from the plunger's nest onto bar b: a fixed rise, then the fall it takes */
const lob = (a, b, up) => { const dt = Math.sqrt(2 * up / g) + Math.sqrt(2 * (a.y + up - b.y) / g); return { ...launch(a, b, dt), dt }; };
const best = (S, a, b, ups) => { const L = ups.map(up => lob(a, b, up)); return L.find(v => clears(S, a, v, v.dt)) || L.at(-1); };
export const exitOf = (S, a) => S.out[a] ||= best(S, S.bars[a], S.cup, EXIT_UP);
export const throwOf = (S, b) => S.inn[b] ||= best(S, S.nest, S.bars[b], LOB_UP);
const rideMin = S => S.len / V_COIL + .3;
export const tripMin = (S, a, b) => exitOf(S, a).dt + SETTLE + rideMin(S) + DRAW + SNAP + throwOf(S, b).dt;

/** The whole plan. evs: [{ t, note, vel }] → { S, notes (top step first), lanes: [{ L, hits: [{ k, v }], legs }],
    bars: [{ L, amp }] (each bar's own strikes + its solenoid's stroke), dropped } */
export function makePlan(evs, P){
  const notes = [...new Set(evs.map(e => e.note))].sort((a, b) => noteNum(b) - noteNum(a)), S = stairs(notes.length || 1);
  const seen = new Map();
  for (const e of evs){
    const s = +(((e.t % P) + P) % P).toFixed(9), k = notes.indexOf(e.note), id = `${s}|${k}`, had = seen.get(id);
    if (had) had.v = Math.max(had.v, e.vel); else seen.set(id, { s, k, v: e.vel });
  }
  const todo = [...seen.values()].sort((a, b) => a.s - b.s || a.k - b.k), track = Array.from({ length: LANES }, () => []);
  let dropped = 0;
  for (const e of todo){
    let best = -1, cost = Infinity;
    for (let l = 0; l < LANES; l++){
      const T = track[l], last = T.at(-1);
      let c = 3 + .01 * l;                              // a marble that hasn't played yet
      if (last){
        const dt = e.s - last.s, h = hop(S, last.k, e.k, dt);
        if (h) c = .12 * Math.abs(h.vx) + .1 * Math.max(0, h.vy - 4) + (e.k < last.k ? .25 * (last.k - e.k) : 0);
        else if (dt >= tripMin(S, last.k, e.k)) c = 2;
        else continue;
        if (T[0].s + P - e.s < tripMin(S, e.k, T[0].k)) continue;      // it has to be home before the loop comes round
      }
      if (c < cost){ cost = c; best = l; }
    }
    if (best < 0) dropped++; else track[best].push(e);
  }
  // the tracks nearest the middle work hardest
  const order = Array.from({ length: LANES }, (_, l) => l).sort((a, b) => Math.abs(laneZ(a)) - Math.abs(laneZ(b)) || a - b);
  const lanes = [];
  track.filter(T => T.length).sort((a, b) => b.length - a.length).forEach((T, i) => {
    const L = laneClock(T.map(e => e.s), P);
    const legs = T.map((e, j) => {
      const nx = T[(j + 1) % T.length], h = j + 1 < T.length ? hop(S, e.k, nx.k, L.gaps[j]) : null;
      if (h) return { hop: h };
      const out = exitOf(S, e.k), inn = throwOf(S, nx.k), t0 = out.dt + SETTLE, room = L.gaps[j] - t0 - DRAW - SNAP - inn.dt;
      return { out, inn, t0, ride: Math.max(Math.min(room, rideMin(S)), Math.min(room, room * .75, 3.2)) };
    });
    lanes.push({ lane: order[i], L, hits: T.map(e => ({ k: e.k, v: e.v })), legs });
  });
  const bars = notes.map((_, k) => {
    const st = [];
    for (const ln of lanes) ln.hits.forEach((h, j) => {
      if (h.k !== k) return;
      const inLeg = ln.legs[(j - 1 + ln.legs.length) % ln.legs.length], a = inLeg.hop || inLeg.inn, b = ln.legs[j].hop || ln.legs[j].out;
      const vIn = g * a.dt - a.vy;
      st.push({ s: ln.L.s[j], v: h.v, amp: Math.max(0, Math.min(.22, .06 * (b.vy - E * vIn), .14 * b.vy)) });
    });
    st.sort((x, y) => x.s - y.s);
    const L = laneClock(st.map(x => x.s), P);
    return { L, amp: L.s.map(s => Math.max(...st.filter(x => x.s === s).map(x => x.amp))), vel: L.s.map(s => Math.max(...st.filter(x => x.s === s).map(x => x.v))) };
  });
  return { S, notes, lanes, bars, dropped };
}

/* travel 0..1 at a constant speed with eased ends (the coil spins up and down) */
function cruise(u){
  if (u <= 0) return 0; if (u >= 1) return 1;
  const r = .18, v = 1 / (1 - r);
  return u < r ? v * u * u / (2 * r) : u > 1 - r ? 1 - v * (1 - u) * (1 - u) / (2 * r) : v * (u - r / 2);
}
/* a sprung catch: the holder takes the ball's velocity v, gives, and is back at rest after SETTLE */
const give = (v, x) => { if (x <= 0 || x >= SETTLE) return 0; const u = 1 - x / SETTLE; return v * x * Math.exp(-22 * x) * u * u; };

/** One marble at songTime t: x, y (its centre; its depth is laneZ(lane)), mode 'nest' | 'fly' | 'cup' | 'coil',
    turn (0..1, how far the coil has carried it), cup {x, y} and pull {x, y} (how far the cup / the plunger is
    from rest), aim {vx, vy} (the coming throw, while in the nest), armed, i, since, until, abs. */
export function marbleAt(plan, ln, t, start = -Infinity){
  const { S } = plan, tc = Math.max(t, start), c = at(ln.L, tc, start);
  const o = { armed: c.armed, i: c.i, since: c.since, until: c.until, abs: c.abs, x: 0, y: 0, mode: 'fly', turn: 0, cup: { x: 0, y: 0 }, pull: { x: 0, y: 0 }, aim: null };
  const put = (p, mode) => { o.x = p.x; o.y = p.y; o.mode = mode; return o; };
  const leg = c.armed ? { inn: throwOf(S, ln.hits[c.next].k), t0: -Infinity, ride: 0 } : ln.legs[c.i];
  if (leg.hop) return put(along(S.bars[ln.hits[c.i].k], leg.hop, c.since), 'fly');
  if (c.until <= leg.inn.dt) return put(along(S.nest, leg.inn, leg.inn.dt - c.until), 'fly');
  if (!c.armed){
    if (c.since < leg.out.dt) return put(along(S.bars[ln.hits[c.i].k], leg.out, c.since), 'fly');
    const x = c.since - leg.out.dt;
    if (x < SETTLE){
      o.cup = { x: give(leg.out.vx, x), y: give(leg.out.vy - g * leg.out.dt, x) };
      return put({ x: S.cup.x + o.cup.x, y: S.cup.y + o.cup.y }, 'cup');
    }
    const u = (c.since - leg.t0) / leg.ride;
    if (u < 1){ o.turn = cruise(u); return put({ x: S.cup.x + (S.nest.x - S.cup.x) * o.turn, y: S.cup.y + (S.nest.y - S.cup.y) * o.turn }, 'coil'); }
    o.turn = 1;
  }
  // in the nest: the plunger draws back along the coming throw, then snaps (a quarter wave that is at full speed as it lets go)
  const left = c.until - leg.inn.dt, sp = Math.hypot(leg.inn.vx, leg.inn.vy), D = 2 * sp * SNAP / Math.PI;
  const d = left <= SNAP ? D * Math.cos(Math.PI / 2 * (1 - left / SNAP)) : D * smooth(DRAW + SNAP, SNAP, left);
  o.aim = leg.inn; o.pull = { x: -d * leg.inn.vx / sp, y: -d * leg.inn.vy / sp };
  return put({ x: S.nest.x + o.pull.x, y: S.nest.y + o.pull.y }, 'nest');
}

/** A bar at songTime t: y = its offset from rest (exactly 0 at every strike): the solenoid draws it down and
    snaps it up through the contact; then a small shiver. + its strike clock (since, i, armed). */
export function barAt(bar, t, start = -Infinity){
  const c = at(bar.L, Math.max(t, start), start), out = { y: 0, i: c.i, since: c.since, armed: c.armed };
  const j = c.armed ? c.next : (c.i + 1) % bar.L.s.length, A = bar.amp[j], room = Math.min(c.gap, 1), W = Math.min(.26, room * .55), Sn = Math.min(.08, W * .4);
  if (c.until < W) out.y -= c.until > Sn ? A * smooth(W, Sn, c.until) : A * (1 - (1 - c.until / Sn) ** 2);
  if (!c.armed && c.since < room){ const u = 1 - c.since / room; out.y += bar.amp[c.i] * .3 * Math.sin(16 * c.since) * Math.exp(-9 * c.since) * u * u; }
  return out;
}
