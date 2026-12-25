/* ============================================================
   GLASS HARP — the pure math (no THREE scene, no DOM, no audio).

   THE GLASS. Five blanks (sizes), seven semitones each; water tunes the rest. A wine glass filled to
   the fraction x of its bowl sounds at f with (f0/f)² = 1 + C·x⁴ (A. P. French, 1983), f0 = empty.
   waterOf() inverts that, so the level you see is the level the pitch needs.

   THE MARBLE. One wet steel marble per glass. It lives in the barrel of a coil gun on an arm that
   turns round the glass. To sound a note:
     kick     the coils throw it up the barrel (constant acceleration A over the stroke)
     rise     a free arc under G, solved so that its APEX is the touch-down: at the top of a throw the
              vertical speed is zero, and what is left is exactly the orbit's own speed along the
              rim's tangent. Position AND velocity are continuous: nothing to pop
     orbit    round the rim at constant ω for exactly the note's length. The magnet turning under the
              glass (its stir bar shows in the water) pulls it inward and drives it against the rub
     fall     the magnet lets go: the same arc backwards, a horizontal throw along the tangent
     brake    it drops into the barrel, which has come round to meet it, and the coils stop it
   The marble leans OUTWARD on the lip by BETA. A free tangent flight curves away from the rim circle
   by v²/r and drops by g, so it clears the lip at once iff tan(BETA) > g·r/v² = 1/KAPPA.

   A repeat too soon for that round trip is a HOP: the magnet lifts the marble off the rim when the
   note ends, carries it round just above, and sets it down (zero vertical speed) on the next beat.

   Everything scales with the rim: flight time, speeds and distances are pure fns of the pitch, and
   the accelerations are the same for every glass. Time is the only state.
   ============================================================ */
import { G, noteNum } from '../../engine.js';
import { wrapP, lastIndex } from '../clock.js';

export const g = -G.y;
export const LO = 55, HI = 89;                       // G3 … F6
export const MAX_LANES = 12, MAX_EVENTS = 480;
export const NOTE_RE = /^[A-G]#?\d$/;                // a pitch name, sharps only

// ---- the glass ----
export const BLANKS = [.5, .45, .4, .36, .32];       // rim radius of each blank (u)
const PER = 7;                                       // semitones per blank
export const C_WATER = 2;                            // French's loading constant for these glasses
export const WALL = .03;                             // wall thickness, × R
// ---- the ride ----
export const KAPPA = 1.2;                            // v² = KAPPA·g·r
export const BETA = 44 * Math.PI / 180;              // the marble's outward lean on the lip
export const DROP = .5;                              // the barrel's mouth is this far below the ride, × r
export const STROKE = .35;                           // the barrel's stroke, × r
// ---- the arm ----
export const A_ARM = 42, A_CARRY = 50;               // limits: the empty barrel along its arc; the marble carried in it, all told (u/s²)
export const SETTLE = .03;                           // the arm is at rest this long before a catch (s)
export const V_MAX = 7.5, A_MAX = 55;               // what the marble ever sees, everywhere (u/s, u/s²): tested
const COOL = .06;                                    // the coils' glow dies away over this after a push (s)
const SWING = .95, AIM = .4;                         // an unhurried swing; how long the barrel takes to aim (s)
export const PHI_HOME = -2.62;                       // where the arm waits (rad; −π/2 = toward the audience)
// ---- the notes ----
export const HOP = .2, HOP_H = .13, A_HOP = 50;      // a hop: shortest (s), height (u), acceleration limit (u/s²)
export const MIN_GAP = .3;                           // same-pitch repeats closer than this are thinned
export const D_MIN = .3, D_DEF = .6, HOLD_MAX = 5;   // shortest / default / longest rub (s)
export const SPIN = .5;                              // the magnet's shortest spin-up (s)

export const PART_LIMITS = Object.freeze({ lo: LO, hi: HI, center: 72, pitches: MAX_LANES, poly: MAX_LANES, voices: 3, gap: MIN_GAP, ioi: 0,
  sustain: true, minDur: D_MIN, maxDur: HOLD_MAX, maxEvents: MAX_EVENTS });

const TAU = 2 * Math.PI, Q_ACC = 10 / Math.sqrt(3);  // a unit quintic's peak acceleration
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const quint = x => { const u = clamp(x, 0, 1); return u * u * u * (10 - 15 * u + 6 * u * u); };
const wrapPi = a => a - TAU * Math.round(a / TAU);
const mod = (a, m) => ((a % m) + m) % m;
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const nameOf = n => NAMES[n % 12] + (Math.floor(n / 12) - 1);
const fold = n => { while (n < LO) n += 12; while (n > HI) n -= 12; return n; };

/* ---- the glass, a pure fn of the note. Frame: y = 0 the glass's foot, its axis at x = z = 0 ---- */
/** outer radius of the bowl at height fraction q (0 = its bottom, 1 = the lip), × R */
export const bowlR = q => q < .55 ? 1.1 * Math.sqrt(Math.max(0, 1 - (1 - q / .55) ** 2)) : 1.1 - .1 * ((q - .55) / .45) ** 2;
/** water level (fraction of the bowl's height) that lowers a blank by s semitones, and back */
export const levelFor = s => Math.pow((Math.pow(2, s / 6) - 1) / C_WATER, .25);
export const dropOf = x => 6 * Math.log2(1 + C_WATER * x ** 4);

export function glassOf(note){
  const n = typeof note === 'number' ? note : noteNum(note);
  const blank = clamp(Math.floor((n - LO) / PER), 0, BLANKS.length - 1), R = BLANKS[blank];
  const semis = LO + PER * (blank + 1) - .5 - n;      // below the blank's empty pitch (½ … 6½)
  const rb = .22 * R, lip = .03 * R;                  // marble; the lip's round edge
  const yBowl = 1.4 * R, H = 1.8 * R, yLip = yBowl + H;
  const reach = rb + lip, r = R + reach * Math.sin(BETA), yRide = yLip + reach * Math.cos(BETA);
  const v = Math.sqrt(KAPPA * g * r), omega = v / r;
  const drop = DROP * r, Tf = Math.sqrt(2 * drop / g), vy = g * Tf;
  const d = v * Tf, psi = Math.atan2(d, r), rho = Math.hypot(r, d), yM = yRide - drop;
  const V = Math.hypot(v, vy), Ls = STROKE * r, A = V * V / (2 * Ls), Tk = V / A;
  // the barrel's axis, pointing down from the mouth: a constant outward part, the rest turning by ±chi
  const out = v * Math.sin(psi) / V, chi = Math.atan2(v * Math.cos(psi), vy);
  return { note: nameOf(n), n, blank, R, rb, lip, yBowl, H, yLip, r, yRide, v, omega, drop, Tf, vy, psi, rho, yM, V, Ls, A, Tk, out, chi,
    level: levelFor(semis), semis, phiOn: PHI_HOME + psi };
}
/** the shortest the EMPTY arm may take over an angle (its barrel's acceleration along the arc ≤ A_ARM) */
export const swingT = (Q, delta) => Math.sqrt(Q_ACC * Math.abs(delta) * (Q.rho + Q.Ls * Q.out) / A_ARM);
/** a marble `depth` down the barrel, in the glass's frame: the arm at `a`, the barrel turned by `tilt` */
export function barrelAt(Q, a, tilt, depth){
  const dn = Math.sqrt(1 - Q.out * Q.out), rad = Q.rho + depth * Q.out, az = depth * dn * Math.sin(tilt);
  return [rad * Math.cos(a) - az * Math.sin(a), Q.yM - depth * dn * Math.cos(tilt), -rad * Math.sin(a) - az * Math.cos(a)];
}
/** the shortest the LOADED arm may take home over an angle: the marble feels the turn, the pull round
    the curve (the larger part of a long swing) and the barrel turning over from catch to launch, which
    costs time even when the arm has nowhere to go. The three together stay ≤ A_CARRY */
export function carryT(Q, delta){
  const h = 1e-3, at = u => { const e = quint(u); return barrelAt(Q, delta * (1 - e), Q.chi * (1 - 2 * e), Q.Ls); };
  let m = 0;
  for (let u = .02; u < 1; u += .02){ const a = at(u - h), b = at(u), c = at(u + h); m = Math.max(m, Math.hypot(...b.map((x, i) => a[i] - 2 * x + c[i]))); }
  return Math.max(swingT(Q, delta), Math.sqrt(m) / h / Math.sqrt(A_CARRY));
}
/** the lift-off → next touch-down time a round trip through the barrel costs */
export const tripT = (Q, delta) => 2 * (Q.Tf + Q.Tk) + carryT(Q, delta) + .02;

/** Fit ANY part (never throws): drops malformed events, folds strays by octaves, keeps the
    MAX_LANES most used pitches and the MAX_EVENTS loudest notes. */
export function fitPart(part){
  const warnings = [];
  let ev = [], bad = 0, folded = 0;
  for (const e of Array.isArray(part) ? part : []){
    if (!Array.isArray(e)){ bad++; continue; }
    const [beat, note, vel = 1, dur = 0] = e;
    if (!Number.isFinite(beat) || typeof note !== 'string' || !NOTE_RE.test(note) || !(vel > 0)){ bad++; continue; }
    const n = noteNum(note), f = fold(n);
    if (f !== n) folded++;
    ev.push([beat, nameOf(f), Math.min(1, vel), Number.isFinite(dur) ? Math.max(0, dur) : 0]);
  }
  if (bad) warnings.push(`dropped ${bad} malformed event${bad > 1 ? 's' : ''}`);
  if (folded) warnings.push(`folded ${folded} note${folded > 1 ? 's' : ''} into ${nameOf(LO)}–${nameOf(HI)}`);
  const count = new Map(); for (const e of ev) count.set(e[1], (count.get(e[1]) || 0) + 1);
  if (count.size > MAX_LANES){
    const keep = new Set([...count].sort((a, b) => b[1] - a[1] || noteNum(a[0]) - noteNum(b[0])).slice(0, MAX_LANES).map(x => x[0]));
    warnings.push(`${count.size} pitches, ${MAX_LANES} glasses: left out the ${count.size - MAX_LANES} least used`);
    ev = ev.filter(e => keep.has(e[1]));
  }
  if (ev.length > MAX_EVENTS){
    warnings.push(`kept the ${MAX_EVENTS} loudest of ${ev.length} notes`);
    ev = ev.sort((a, b) => b[2] - a[2]).slice(0, MAX_EVENTS);
  }
  return { events: ev.sort((a, b) => a[0] - b[0]), warnings };
}

/* ---- one glass's loop: its notes → SESSIONS (one trip onto the rim and back; the notes inside it
   are joined by hops). notes: [{ t, tDur, vel }], loop-local seconds. ---- */
export function makeLane(notes, P, Q){
  const at = new Map();                               // one marble: same-time notes are one note
  for (const e of notes){
    const s = +wrapP(e.t, P).toFixed(9), d = clamp(e.tDur || D_DEF, D_MIN, HOLD_MAX), was = at.get(s);
    at.set(s, { s, v: Math.max(was?.v || 0, e.vel ?? 1), d: Math.max(was?.d || 0, d) });
  }
  let k = [], thinned = 0;
  for (const e of [...at.values()].sort((a, b) => a.s - b.s)){ if (k.length && e.s - k.at(-1).s < MIN_GAP - 1e-6){ thinned++; continue; } k.push(e); }
  while (k.length > 1 && k[0].s + P - k.at(-1).s < MIN_GAP - 1e-6){ k.pop(); thinned++; }
  const iv = i => k.length === 1 ? P : wrapP(k[(i + 1) % k.length].s - k[i].s, P);
  // the loop needs one real landing: the roomiest gap, its note shortened if it must be
  const need = tripT(Q, Math.PI);
  let cut = 0;
  for (;;){
    cut = 0; let best = -Infinity;
    k.forEach((e, i) => { const free = iv(i) - e.d; if (free > best){ best = free; cut = i; } });
    if (best >= need) break;
    k.forEach((e, i) => { if (iv(i) > iv(cut)) cut = i; });
    if (iv(cut) - need >= D_MIN || k.length === 1){ k[cut].d = Math.max(.1, iv(cut) - need); break; }
    k.splice((cut + 1) % k.length, 1); thinned++;
  }
  // walk the loop from there; a gap too short for the round trip is a hop
  const ses = [];
  let S = null;
  for (let q = 1; q <= k.length; q++){
    const i = (cut + q) % k.length, e = k[i], D = iv(i);
    if (!S) S = { on: e.s, notes: [] };
    const rel = wrapP(e.s - S.on, P), d = Math.min(e.d, D - (k.length > 1 ? HOP : 0));
    S.notes.push({ rel, d, v: e.v });
    S.orb = rel + d;
    const swing = wrapPi(2 * Q.psi + Q.omega * S.orb);  // home → where the marble will come down
    if (q === k.length || D - d >= tripT(Q, swing)){ S.swing = swing; ses.push(S); S = null; }
  }
  const lead = Q.Tf + Q.Tk;
  for (const s of ses) s.c0 = wrapP(s.on - lead, P);
  ses.sort((a, b) => a.c0 - b.c0);
  ses.forEach((s, i) => {
    s.W = ses.length === 1 ? P : wrapP(ses[(i + 1) % ses.length].c0 - s.c0, P);
    // the arm: launched, it turns to the landing place (as late as it comfortably can), then home
    const free = Q.Tk + .02, land = lead + s.orb + Q.Tf - SETTLE;
    s.go0 = Math.max(free, land - Math.max(SWING, swingT(Q, s.swing))); s.go1 = land;
    s.back0 = lead + s.orb + Q.Tf + Q.Tk; s.back1 = s.back0 + Math.min(s.W - s.back0, Math.max(SWING, carryT(Q, s.swing)));
    s.hangs = s.W - s.back1 >= AIM + .05;             // room to let the barrel hang before the next aim
    // the magnet, from lift-off to the next touch-down: spin down, wait, spin up, the bar's angle
    // meeting the next touch-down's (a bar looks the same half a turn on). No time to stop: slow down
    const gap = s.W - s.orb, base = mod(-Q.omega * s.orb, Math.PI);
    let turn = base; while (turn < Q.omega * SPIN) turn += Math.PI;
    if (2 * turn / Q.omega <= gap) s.mag = { gap, S: turn / Q.omega };
    else { turn = base; while (2 * turn / gap - Q.omega < 0) turn += Math.PI; s.mag = { gap, S: 0, w: 2 * turn / gap - Q.omega }; }
  });
  return { Q, P, lead, ses, c0s: ses.map(s => s.c0), thinned };
}

/** the hop at x s into a gap of L s: height over the ride (0, at rest, at both ends) */
export function hopAt(x, L){
  if (x <= 0 || x >= L) return 0;
  const up = Math.min(.15, L / 2), h = Math.min(HOP_H, A_HOP * up * up / Q_ACC);
  return h * Math.min(quint(x / up), quint((L - x) / up));
}
/* angle travelled x s into a smooth change of speed w0 → w1 over D s */
const ramp = (x, D, w0, w1) => { const u = clamp(x / D, 0, 1); return D * (w0 * u + (w1 - w0) * (u ** 3 - u ** 4 / 2)); };
const ease = x => { const u = clamp(x, 0, 1); return u * u * (3 - 2 * u); };

/** the magnet's angle and speed x s after a lift-off at phiOff (x ≤ mag.gap) */
function magAt(m, w, phiOff, x){
  if (!m.S){ const h = m.gap / 2; return x < h ? [phiOff + ramp(x, h, w, m.w), w + (m.w - w) * ease(x / h)]
    : [phiOff + ramp(h, h, w, m.w) + ramp(x - h, h, m.w, w), m.w + (w - m.w) * ease(x / h - 1)]; }
  if (x < m.S) return [phiOff + ramp(x, m.S, w, 0), w * (1 - ease(x / m.S))];
  const y = x - (m.gap - m.S), rest = phiOff + w * m.S / 2;
  return y > 0 ? [rest + ramp(y, m.S, 0, w), w * ease(y / m.S)] : [rest, 0];
}

/** Everything on one glass at songTime t. A session whose kick would come before `start` never
    happened: the marble waits in its barrel. Returns
      phase  'rest' | 'kick' | 'rise' | 'orbit' | 'hop' | 'fall' | 'brake'
      x y z  the marble (glass frame);  phi = its angle on the rim;  depth = how far down the barrel
      arm, tilt        the arm's angle; the barrel's turn about the arm (−chi launches, +chi catches)
      bar, spin        the magnet's angle; its speed, 0..1 of ω
      coil             the barrel's current, 0..1
      note, since, abs the note last struck this session (null before the first)
      turned           radians rubbed since this note's touch-down */
export function laneAt(lane, t, start = -Infinity){
  const { Q, P, ses, c0s, lead } = lane, tc = Math.max(t, start);
  const o = { phase: 'rest', x: 0, y: 0, z: 0, phi: Q.phiOn, depth: Q.Ls, arm: PHI_HOME, tilt: 0, bar: 0, spin: 0, coil: 0,
    note: null, since: Infinity, abs: -Infinity, turned: 0, armed: false };
  const tau = wrapP(tc, P), k = lastIndex(c0s, tau), u = wrapP(tau - c0s[k], P);
  const inBarrel = () => { [o.x, o.y, o.z] = barrelAt(Q, o.arm, o.tilt, o.depth); };
  if (tc - u < start - 1e-9){                          // the count-in: loaded, waiting, then aiming
    let wait = Infinity;
    for (const c of c0s){ const a = c + Math.ceil((start - c - 1e-9) / P) * P; wait = Math.min(wait, a - tc); }
    const x = wait + lead;
    o.armed = true; o.tilt = -Q.chi * quint(1 - wait / AIM); o.coil = .7 * ease(1 - wait / AIM);
    o.bar = Q.phiOn - Q.omega * .4 + ramp(.8 - x, .8, 0, Q.omega); o.spin = ease(1 - x / .8);
    inBarrel(); return o;
  }
  const s = ses[k], y = u - lead, off = s.orb;         // y = time since the session's touch-down
  o.phi = Q.phiOn + Q.omega * clamp(y, 0, off);
  // the arm and its barrel
  if (u < s.go0) o.tilt = -Q.chi;
  else if (u < s.back0){ const e = quint((u - s.go0) / (s.go1 - s.go0)); o.arm += s.swing * e; o.tilt = Q.chi * (2 * e - 1); }
  else {
    const e = quint((u - s.back0) / (s.back1 - s.back0));
    o.arm += s.swing * (1 - e);
    o.tilt = s.hangs ? Q.chi * (1 - e) - Q.chi * quint((u - s.W + AIM) / AIM) : Q.chi * (1 - 2 * e);
    o.coil = Math.max(.7 * ease(1 - (s.W - u) / AIM), Math.exp((s.back0 - u) / COOL));
  }
  if (u >= Q.Tk && u < s.back0) o.coil = Math.exp((Q.Tk - u) / COOL);
  // the magnet (before the first live session of the song it has just spun up as in the count-in)
  if (y < 0){ const p = ses[(k - 1 + ses.length) % ses.length].mag, soft = tc - u <= firstKick(lane, start) + 1e-6;
    if (soft){ o.bar = Q.phiOn - Q.omega * .4 + ramp(.8 + y, .8, 0, Q.omega); o.spin = ease(1 + y / .8); }
    else { const [b, w] = magAt(p, Q.omega, 0, p.gap + y), [b1] = magAt(p, Q.omega, 0, p.gap); o.bar = Q.phiOn + b - b1; o.spin = w / Q.omega; } }
  else if (y <= off){ o.bar = o.phi; o.spin = 1; }
  else { const [b, w] = magAt(s.mag, Q.omega, o.phi, y - off); o.bar = b; o.spin = w / Q.omega; }
  // the notes
  if (y >= -1e-9){
    let i = 0; while (i + 1 < s.notes.length && s.notes[i + 1].rel <= y + 1e-9) i++;
    const n = s.notes[i]; o.note = n; o.since = Math.max(0, y - n.rel); o.abs = tc - u + lead + n.rel; o.turned = Q.omega * Math.min(o.since, n.d);
  }
  // the marble
  if (u < Q.Tk){ o.phase = 'kick'; o.depth = Q.Ls - Q.A * u * u / 2; o.coil = 1; inBarrel(); return o; }
  if (y < 0 || (y > off && y < off + Q.Tf)){
    const b = y < 0 ? y : y - off, c = Math.cos(o.phi), n = Math.sin(o.phi), m = Q.v * b;
    o.phase = y < 0 ? 'rise' : 'fall';
    o.x = Q.r * c - m * n; o.z = -Q.r * n - m * c; o.y = Q.yRide - g * b * b / 2; o.depth = 0; return o;
  }
  if (y <= off){
    const n = o.note, i = s.notes.indexOf(n), nx = s.notes[i + 1], x = o.since - n.d;
    const h = nx ? hopAt(x, nx.rel - n.rel - n.d) : 0;
    o.phase = nx && x > 0 ? 'hop' : 'orbit'; o.depth = 0;
    o.x = Q.r * Math.cos(o.phi); o.z = -Q.r * Math.sin(o.phi); o.y = Q.yRide + h; return o;
  }
  const b = y - off - Q.Tf;
  if (b < Q.Tk){ o.phase = 'brake'; o.depth = Q.V * b - Q.A * b * b / 2; o.coil = 1; }
  inBarrel(); return o;
}
/** songTime of the first kick at or after `start` */
function firstKick(lane, start){
  if (!isFinite(start)) return -Infinity;
  if (lane._s === start) return lane._f;
  lane._s = start; lane._f = Math.min(...lane.c0s.map(c => c + Math.ceil((start - c - 1e-9) / lane.P) * lane.P));
  return lane._f;
}

/** how loud the glass is singing (0..1), s seconds into a note rubbed for d */
export function singEnv(s, d){
  if (!(s >= 0) || !isFinite(s)) return 0;
  const a = 1 - Math.exp(-s / .13);
  return s <= d ? a : (1 - Math.exp(-d / .13)) * Math.exp(-(s - d) * 4.5);
}

/** the whole part: [{ note, Q, lane }] low → high, + how many repeats were too fast to play */
export function makeHarp(evs, P){
  const by = new Map(); let thinned = 0;
  for (const e of evs){ if (!by.has(e.note)) by.set(e.note, []); by.get(e.note).push(e); }
  const lanes = [...by.keys()].sort((a, b) => noteNum(a) - noteNum(b)).map(note => {
    const Q = glassOf(note), lane = makeLane(by.get(note), P, Q); thinned += lane.thinned; return { note, Q, lane };
  });
  return { lanes, thinned };
}
/** every [note, rubbed s] the machine will sound (the duration buckets are planned from these) */
export const pairsOf = harp => harp.lanes.flatMap(l => l.lane.ses.flatMap(s => s.notes.map(n => [l.note, n.d])));
