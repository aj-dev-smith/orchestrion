/* ============================================================
   STEEL PAN — the pure math (no THREE scene, no DOM, no audio).

   THE MECHANISM. One dished pan holds every note, C4 … E6, laid out as on a real tenor pan: twelve
   large fields round the rim in a circle of fifths, their octaves inside them, the top five at the
   centre. A ring rail stands over the rim. Two to five carriages run on it, and each reaches in over
   the bowl with a telescoping arm, a quill that slides up and down through the arm's end, and an
   electromagnet that holds one marble. For every note one carriage
     carries  the marble round the ring and winds it up to its height
     lets go  while the arm is still sliding outward, so the marble leaves with that sideways speed
     strikes  the marble falls out and down and meets the dished steel SQUARE, exactly on the beat
     catches  a square hit comes straight back the way it came. It keeps E of its speed, so it only
              reaches E² of its height, and the quill has to come down to fetch it at its apex
   The height it lost is the energy of the note, and the quill lifts it back: that is the work you see.

   WHY NO MARBLE EVER CROSSES ANOTHER ONE. The bowl is a surface of revolution, so its normal lies in
   the vertical plane through the pan's axis. A square hit therefore keeps the whole flight inside the
   carriage's own radial slice, under its own arm. Two slices only meet on the axis. So the whole
   machine's safety is one flat question, how far apart two radial arms are (clearance), and the plan
   answers it for every pair at every moment. Carriages share one rail, so they never pass each other.

   THE PLAN (makePlan) is solved once, at build: a beam search deals the notes to the carriages, and
   may send an idle neighbour out of the way. After the last note every carriage goes back to its own
   home, so the loop closes on itself. Time is the only state: headAt is a pure fn of songTime.
   ============================================================ */
import { G, noteNum } from '../../engine.js';
import { laneClock, at } from '../clock.js';

export const g = -G.y;                       // the ONE gravity (14.5 u/s²)
const TAU = 2 * Math.PI;

// ---- the pan (cylindrical coordinates: th = 0 toward the audience, r, y; the bowl's bottom is y 0) ----
export const PAN_R = 3.1, DEPTH = .85;       // the rim's radius and how deep the bowl is sunk
export const dish = r => DEPTH * (r / PAN_R) ** 2;
export const slope = r => 2 * DEPTH * r / (PAN_R * PAN_R);
export const FIELD_UP = .035;                // a field is hammered up this far, parallel to the bowl
export const BALL_R = .16;
export const LO = 60, HI = 88;               // C4 … E6
export const NOTE_RE = /^[A-G]#?\d$/;        // a pitch name (sharps only: 'C4', 'F#5')
const RING_R = [2.5, 1.46, .6];              // the three rings of fields
/** Where a pitch lives: a PURE FN OF THE NOTE. Fifths go round the pan, octaves go inward. */
export function fieldOf(note){
  const n = typeof note === 'number' ? note : noteNum(note), ring = Math.floor((n - LO) / 12);
  const fifths = ((n - LO) * 7) % 12;                       // C 0, G 1, D 2 …
  const size = .6 * Math.pow(2, -(n - LO) / 17.5);          // the field's radius along the bowl: low = large
  // the centre ring is turned half round, so an octave is reached from opposite sides of the pan
  return { n, ring, th: ((fifths + (ring === 2 ? 6 : 0)) % 12) * TAU / 12, r: RING_R[ring], a: size * [1.12, 1.08, 1][ring], b: size * .88 };
}
/** the bowl's unit normal at radius r, in the radial plane: [nr, ny] (nr < 0: it leans to the axis) */
export function normal(r){ const s = slope(r), k = 1 / Math.hypot(1, s); return [-s * k, k]; }
/** the marble's centre when it touches a field at radius r */
export function contact(r){ const [nr, ny] = normal(r), d = BALL_R + FIELD_UP; return { r: r + nr * d, y: dish(r) + ny * d }; }

// ---- the bounce ----
export const E = .62;                        // marble on steel: it keeps this much of its speed
export const H_MAX = 1.35;       // the drop, from release to contact
const H_MIN = .26, HURRY = [1, .78, .6, .45, .34, .25, .2];   // …and the shares of it a carriage in a hurry makes do with
/** A square hit from height h at radius r: fall time, rise time, and the marble at time x from the
    strike (x < 0 falling, x > 0 rising). It leaves the magnet with no vertical speed. */
export function bounce(r, h){
  const c = contact(r), [nr, ny] = normal(r), sy = Math.sqrt(2 * g * h), s = sy / ny;
  const fall = sy / g, rise = E * sy / g, out = -s * nr;    // out = the sideways speed it is let go with
  return { c, h, s, fall, rise, out,
    at: x => x < 0 ? { r: c.r + out * x, y: c.y - sy * x - g * x * x / 2, vr: out, vy: -sy - g * x }
                   : { r: c.r - E * out * x, y: c.y + E * sy * x - g * x * x / 2, vr: -E * out, vy: E * sy - g * x } };
}

// ---- the carriages ----
export const RAIL_R = 3.62;                  // the ring rail
export const LIMITS = { vth: 5.6, ath: 46, vr: 11, ar: 110, vy: 11, ay: 110 };   // rad/s, rad/s² · u/s, u/s²
export const MAX_HEADS = 5;
export const BODY = .18;                     // half the width of a slice (magnet, marble, arm: all inside it)
export const CART = .34;                     // half a carriage's length along the rail
const AIR = .03;                             // the plan keeps this much more than touching
/** How far apart two slices are: arms from radius ra and rb out to the rail, dth apart → u (< 0 = touching) */
export function clearance(ra, rb, dth){
  const d = Math.abs(((dth % TAU) + TAU + Math.PI) % TAU - Math.PI), R = Math.max(ra, rb), o = Math.min(ra, rb), f = R * Math.cos(d);
  const arms = f >= o ? R * Math.sin(d) : Math.hypot(f - o, R * Math.sin(d));
  return Math.min(arms - 2 * BODY, RAIL_R * d - 2 * CART);
}

// ---- motion: every axis is a chain of quintics, no acceleration at either end ----
function quint(t0, t1, p0, v0, p1, v1){
  const T = t1 - t0, D = p1 - p0 - v0 * T, V = v1 - v0;
  return { t0, t1, p0, v0, p1, v1, a: (10 * D - 4 * V * T) / T ** 3, b: (-15 * D + 7 * V * T) / T ** 4, c: (6 * D - 3 * V * T) / T ** 5 };
}
const qAt = (q, t) => { const x = t - q.t0; return q.p0 + x * (q.v0 + x * x * (q.a + x * (q.b + x * q.c))); };
const qPeak = q => {                         // its peak speed and acceleration
  let v = 0, a = 0; const T = q.t1 - q.t0;
  for (let i = 0; i <= 16; i++){ const x = T * i / 16;
    v = Math.max(v, Math.abs(q.v0 + x * x * (3 * q.a + x * (4 * q.b + x * 5 * q.c)))); a = Math.max(a, Math.abs(x * (6 * q.a + x * (12 * q.b + x * 20 * q.c)))); }
  return [v, a];
};
const within = (q, v, a) => { if (!(q.t1 - q.t0 > .02)) return false; const p = qPeak(q); return p[0] <= v * .985 && p[1] <= a * .985; };
function axis(list, t){                       // a chain of quintics, still in between
  let p = list[0].p0;
  for (const q of list){ if (t < q.t0) break; p = t <= q.t1 ? qAt(q, t) : q.p1; }
  return p;
}
const ease = (d, v, a) => Math.max(1.875 * Math.abs(d) / v, Math.sqrt(5.7735 * Math.abs(d) / a)) * 1.02;   // the least time for a rest-to-rest move

const fold = n => { while (n < LO) n += 12; while (n > HI) n -= 12; return n; };
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const nameOf = n => NAMES[n % 12] + (Math.floor(n / 12) - 1);
const EVENT_MAX = 900;

/** Fit ANY part to the pan — never throws: drops malformed events, folds strays by octaves, and keeps
    the loudest EVENT_MAX. build() and voiceIds() both call it. */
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
  if (events.length > EVENT_MAX){
    warnings.push(`kept the ${EVENT_MAX} loudest of ${events.length} events`);
    events = events.map((e, i) => [e, i]).sort((a, b) => b[0][2] - a[0][2] || a[1] - b[1]).slice(0, EVENT_MAX).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  }
  return { events, warnings };
}

/* ---- the plan ------------------------------------------------------------------------------------
   A carriage's life is a chain of nodes: { t0, t1, th, r, y: quintic chains, hit? }. A hit node covers
   one flight (release → strike → catch, the arm still in angle); the others carry the marble. */
const evalNode = (n, t) => ({ th: axis(n.th, t), r: axis(n.r, t), y: axis(n.y, t) });
/** where a carriage is at time t, looking back down its chain; after its last node it stays put */
function poseBack(tail, t){
  let n = tail.node;
  // …drawing its arm in (what it does next is not dealt yet: whatever that is gets checked in its turn)
  if (!n || t >= tail.t) return { th: tail.th, r: tail.r === IDLE_R ? IDLE_R : axis([tail.tuck ||= tuck(tail)], t) };
  while (n.prev && t < n.t0) n = n.prev;
  return { th: axis(n.th, t), r: axis(n.r, t) };
}
const still = (t, p) => ({ t0: t, t1: t, p0: p, v0: 0, p1: p, v1: 0, a: 0, b: 0, c: 0 });

/** out of the way: the arm draws in to IDLE_R while the quill lifts */
const IDLE_R = 2, IDLE_Y = 1.9, TUCK = .5;
const tuck = q => quint(q.t, q.t + TUCK, q.r, q.vr, IDLE_R, 0);
/** the ways a carriage can get from its tail to a release: [{ th, r, y, m0, m1 }], best first */
function carries(tail, b, th, t1){
  const t0 = tail.t, D = t1 - t0, rel = b.at(-b.fall), out = [];
  if (!(D > .1)) return out;
  const L = LIMITS;
  const direct = (a, z) => {
    const q = { th: [quint(a, z, tail.th, 0, th, 0)], r: [quint(t0, t1, tail.r, tail.vr, rel.r, b.out)], y: [quint(t0, t1, tail.y, 0, rel.y, 0)], m0: a, m1: z };
    if (within(q.th[0], L.vth, L.ath) && within(q.r[0], L.vr, L.ar) && within(q.y[0], L.vy, L.ay)) out.push(q);
  };
  const d = th - tail.th, least = Math.max(.3, ease(d, L.vth, L.ath));
  const W = .26, backR = Math.max(.3, rel.r - b.out * W * .5), room = D - TUCK - W - least;
  if (room < 0 || D < .95){
    direct(t0, t1);
    if (D > least + .05){ direct(t0, t0 + least); direct(t1 - least, t1); }
    return out;
  }
  // time to spare: lift the marble and draw the arm in, travel, wait, and wind up into the release
  const move = Math.min(Math.max(least * 1.35, .5), least + room), k1 = t1 - W - move, k0 = t0 + TUCK * .5;
  for (const a of k1 - k0 > .05 ? [k1, Math.min(k1, t0 + TUCK), k0] : [k1]){
    const z = a + move, reach = Math.max(a, t0 + TUCK);
    out.push({ th: [quint(a, z, tail.th, 0, th, 0)], r: [tuck(tail), quint(reach, t1 - W, IDLE_R, 0, backR, 0), quint(t1 - W, t1, backR, 0, rel.r, b.out)],
      y: [quint(t0, t0 + TUCK, tail.y, 0, rel.y, 0)], m0: a, m1: z });
  }
  return out.filter(q => within(q.r[0], L.vr, L.ar) && within(q.r[1], L.vr, L.ar) && within(q.r[2], L.vr, L.ar) && within(q.y[0], L.vy, L.ay));
}

const wrapNear = (th, ref) => th + TAU * Math.round((ref - th) / TAU);
const STEP = .03;

/** H carriages play the events ([{ s, n, v }], sorted) in [t0, …]. → { hits, tails, cost, skipped } */
function search(evs, H, T0, width, coarse = .09){
  const homes = Array.from({ length: H }, (_, k) => (k + .5) * TAU / H - Math.PI);
  const rest = (th, t) => ({ th, r: IDLE_R, vr: 0, y: IDLE_Y, t, node: null });
  let beam = [{ tails: homes.map(th => rest(th, T0)), cost: 0, skipped: 0, hurry: 0 }];
  // carriage h's chain up to `tail` against every other one, over [a, z]; → null, or who is in the way
  // (the looks fall on a grid from T0, so a standing carriage's pose is worked out once and shared by every candidate)
  const poseOn = (tail, i) => { const m = tail.seen ||= new Map(); let p = m.get(i); if (!p) m.set(i, p = poseBack(tail, T0 + i * STEP)); return p; };
  const clash = (tails, h, tail, a, z) => {
    for (let t = a, i = -1; ; ){
      const p = poseBack(tail, t);
      let room = 9;
      for (let k = 0; k < H; k++){
        if (k === h) continue;
        const q = i < 0 ? poseBack(tails[k], t) : poseOn(tails[k], i);
        // the rail's order: k > h stays ahead of h, by less than a turn
        const d = k > h ? q.th - p.th : p.th - q.th;
        if (d <= 0 || d >= TAU) return { k, t };
        const o = Math.min(p.r, q.r), c = d > 1 && d < TAU - 1 && o > .75 ? .84 * o - 2 * BODY : clearance(p.r, q.r, d);   // (a lower bound will do)
        if (c < AIR) return { k, t };
        room = Math.min(room, c);
      }
      if (t >= z) return null;
      i = Math.max(Math.floor((t - T0) / STEP + 1e-6) + 1, Math.floor((t + coarse * room - T0) / STEP));   // far apart: look again later
      t = T0 + i * STEP; if (t >= z){ t = z; i = -1; }
    }
  };
  for (const ev of evs){
    const f = fieldOf(ev.n), next = [];
    // the three spots of a field: its middle, or either side, just far enough apart for two marbles to share it
    const need = Math.max((2 * CART + AIR) / RAIL_R, Math.asin(Math.min(1, (2 * BODY + AIR) / (f.r - 2 * H_MIN * slope(f.r) - .04)))) + .012, half = need / 2, spots = [0, 1, -1, 2, -2].filter(k => Math.abs(k) * half * f.r < .92 * f.a);
    // a louder note falls from higher; before a quick repeat it stays low, so the marble is back in time
    const back = ev.again - Math.sqrt(2 * H_MIN / g) - .16, hMax = Math.min(Math.min(1, .55 + .55 * ev.v) * H_MAX, Math.max(H_MIN, back > 0 ? g / 2 * (back / E) ** 2 : 0));
    for (const st of beam){
      const order = st.tails.map((t, h) => h).sort((a, b) => Math.abs(wrapNear(f.th, st.tails[a].th) - st.tails[a].th) - Math.abs(wrapNear(f.th, st.tails[b].th) - st.tails[b].th));
      let found = 0;
      for (const h of order){
        const tail = st.tails[h];
        if (found >= 3) break;
        let any = 0;
        for (const spot of spots){
          let blocked = 0, done = false;
          const th = wrapNear(f.th, tail.th) + spot * half;
          for (const share of HURRY){
            const H0 = Math.max(H_MIN, hMax * share);
            const b = bounce(f.r, H0), rel = ev.s - b.fall, end = ev.s + b.rise;
            if (rel - tail.t < .1 || ev.s + .02 < tail.t) continue;
            const ways = carries(tail, b, th, rel);
            for (const w of ways){
              const p0 = b.at(-b.fall), p1 = b.at(b.rise);
              const carry = { t0: tail.t, t1: rel, th: w.th, r: w.r, y: w.y, prev: tail.node };
              const hit = { t0: rel, t1: end, th: [still(rel, th)], r: [quint(rel, end, p0.r, p0.vr, p1.r, p1.vr)], y: [quint(rel, end, p0.y, 0, p1.y, 0)], prev: carry, hit: { s: ev.s, v: ev.v, n: ev.n, b, th } };
              const nt = { th, r: p1.r, vr: p1.vr, y: p1.y, t: end, node: hit };
              if (!clearOfPan(carry)) continue;
              let tails = st.tails, bad = clash(tails, h, nt, tail.t, end), push = 0;
              if (bad){                                                    // an idle neighbour can step aside
                const o = tails[bad.k];
                if (o.t <= bad.t){
                  const dir = bad.k > h ? 1 : -1, need = Math.max(2 * CART / RAIL_R, 2 * Math.asin(Math.min(1, (BODY + AIR) / Math.max(.45, Math.min(p1.r, f.r, IDLE_R))))) + .12;
                  const to = dir > 0 ? Math.max(o.th, th + need) : Math.min(o.th, th - need), a = Math.max(o.t, w.m0 - .15), z = Math.max(a + Math.max(.2, ease(to - o.th, LIMITS.vth, LIMITS.ath)), Math.min(w.m1, rel));
                  if (z < end){
                    const step = { t0: o.t, t1: Math.max(z, o.t + TUCK), th: [quint(a, z, o.th, 0, to, 0)], r: [tuck(o)], y: [quint(o.t, o.t + TUCK, o.y, 0, IDLE_Y, 0)], prev: o.node };
                    const no = { th: to, r: IDLE_R, vr: 0, y: IDLE_Y, t: step.t1, node: step };
                    const T = tails.slice(); T[bad.k] = no;
                    if (within(step.r[0], LIMITS.vr, LIMITS.ar) && within(step.y[0], LIMITS.vy, LIMITS.ay) && (to === o.th || within(step.th[0], LIMITS.vth, LIMITS.ath))
                      && clearOfPan(step) && !clash(T, bad.k, no, o.t, Math.max(step.t1, end)) && !clash(T, h, nt, tail.t, Math.max(end, step.t1))){ tails = T; bad = null; push = 1; }
                  }
                }
              }
              if (bad){ blocked++; continue; }
              tails = tails === st.tails ? tails.slice() : tails; tails[h] = nt;
              const travel = Math.abs(th - tail.th), short = 1 - Math.min(1, H0 / hMax);
              const wound = th - homes[h];
              next.push({ tails, skipped: st.skipped, hurry: st.hurry + short,
                cost: st.cost + 1.6 * short + .12 * travel * travel + .05 * wound * wound + (ev.again < .48 ? (spot ? 0 : .8) : (spot ? .15 : 0)) + .25 * push });
              done = true; any = 1;
              break;
            }
            if (done || blocked >= 14) break;
          }
        }
        found += any;
      }
      next.push({ ...st, cost: st.cost + 30, skipped: st.skipped + 1 });
    }
    next.sort((a, b) => a.cost - b.cost);
    const kept = new Set();                                              // the best of each formation: a beam of twins sees nothing
    beam = [];
    for (const st of next){
      const key = st.tails.map(t => Math.round(t.th * 5) + ':' + Math.round(t.t * 8)).join();
      if (!kept.has(key)){ kept.add(key); beam.push(st); if (beam.length >= width) break; }
    }
  }
  return { ...beam[0], homes };
}

/** a held marble rides over the steel, never through it */
function clearOfPan(node){
  const T = node.t1 - node.t0, n = Math.max(6, Math.min(24, Math.ceil(T / .05)));
  for (let i = 0; i <= n; i++){
    const p = evalNode(node, node.t0 + T * i / n);
    if (p.r < .2 || p.r > RAIL_R - .55 || heightOver(p.r, p.y) < BALL_R + FIELD_UP + .02) return false;
  }
  return true;
}
/** the distance from a point to the bowl (first order: exact enough on so shallow a dish) */
export const heightOver = (r, y) => (y - dish(r)) * normal(r)[1];

export const POLY = 4, GAP = .22;            // the most notes at one moment, the fastest repeat of one pitch (s)
/** Solve the whole loop. evs: [{ note, t, vel }] (loop-local seconds), P the loop period.
    → { heads: [{ nodes, L, hits }], P, T0, dropped } */
export function makePlan(evs, P, coarse = .09){
  const by = new Map();
  for (const e of evs){
    const s = +(((e.t % P) + P) % P).toFixed(9), key = s + '|' + e.note, was = by.get(key);
    if (was) was.v = Math.max(was.v, e.vel); else by.set(key, { s, n: noteNum(e.note), v: e.vel });
  }
  let list = [...by.values()].sort((a, b) => a.s - b.s || a.n - b.n);
  if (!list.length) return { heads: [], P, T0: 0, dropped: 0 };
  const total = list.length;
  // what five carriages could never do is thinned first: more than POLY notes at once, one pitch faster than GAP
  const seen = new Map();
  list = list.filter(e => {
    if (e.s - (seen.get(e.n) ?? -9) < GAP - 1e-6 || list.filter(o => Math.abs(o.s - e.s) < .03 && (o.v > e.v || (o.v === e.v && o.n > e.n))).length >= POLY) return false;
    seen.set(e.n, e.s); return true;
  });
  // the way home needs CLOSE seconds between the last catch and the first windup
  const lead = 1.15, s0 = list[0].s;
  list = list.filter(e => e.s <= s0 + P - lead - 1.1);
  const T0 = s0 - lead, width = list.length > 300 ? 4 : list.length > 120 ? 5 : 6;
  list.forEach((e, i) => { e.again = (list.slice(i + 1, i + 24).find(o => o.n === e.n)?.s ?? Infinity) - e.s; });
  let best = null;
  const rate = list.length / Math.max(1, list.at(-1).s - s0);
  for (let H = rate > 4.5 ? 5 : rate > 3 ? 4 : rate > 2 ? 3 : 2; H <= MAX_HEADS; H++){
    const r = search(list, H, T0, width, coarse), score = r.skipped * 6 + r.hurry + H * .035 * list.length;
    if (!best || score < best.score) best = { ...r, score, H };
    if (!r.skipped && r.hurry < .12 * list.length) break;
  }
  // everyone goes home together: the same eased move, so their order on the rail holds all the way
  const end = T0 + P, last = Math.max(...best.tails.map(t => t.t)), from = Math.max(last + .02, Math.min(P - .55, end - 1.1)), to = Math.min(end, from + 1.6);
  const heads = best.tails.map((t, h) => {
    const nodes = [], home = { t0: t.t, t1: end, th: [quint(from, to, t.th, 0, best.homes[h], 0)], r: [tuck(t)], y: [quint(t.t, t.t + TUCK, t.y, 0, IDLE_Y, 0)] };
    for (let n = t.node; n; n = n.prev) nodes.unshift(n);
    nodes.push(home);
    const hits = nodes.filter(n => n.hit).map(n => n.hit);
    return { nodes, hits: hits.sort((a, b) => a.s - b.s), L: laneClock(hits.map(x => x.s), P) };
  });
  const plan = { heads, P, T0, H: best.H, dropped: total - heads.reduce((n, h) => n + h.hits.length, 0), hurry: best.hurry / list.length };
  // the search looks less often where the arms are far apart; prove the whole loop, and look harder if it missed one
  return coarse && closest(plan) < 0 ? makePlan(evs, P, 0) : plan;
}
/** the least room between any two slices over the loop (u): never below 0 */
export function closest(plan, dt = .02){
  let least = Infinity;
  for (let t = 0; t < plan.P; t += dt){
    const p = plan.heads.map((_, h) => armAt(plan, h, t));
    for (let a = 0; a < p.length; a++) for (let b = a + 1; b < p.length; b++) least = Math.min(least, clearance(p[a].r, p[b].r, p[b].th - p[a].th));
  }
  return least;
}
/** the node a carriage is in at songTime t, the plan's own clock, and the arm there */
function armAt(plan, h, t){
  const u = plan.T0 + ((((t - plan.T0) % plan.P) + plan.P) % plan.P), N = plan.heads[h].nodes;
  let lo = 0, hi = N.length - 1;
  while (lo < hi){ const m = (lo + hi + 1) >> 1; if (N[m].t0 <= u) lo = m; else hi = m - 1; }
  return { n: N[lo], u, ...evalNode(N[lo], u) };
}

/** One carriage at songTime t (before `start` it waits in its pose at start: the marble is on its magnet).
      th, r, y   the arm's angle, the magnet's seat (= the centre of a held marble)
      ball       { r, y } the marble's centre        held  it is on the magnet
      hit        the note being struck or carried away from (null before the first)
      since, until, armed, abs   its strike clock */
export function headAt(plan, h, t, start = -Infinity){
  const H = plan.heads[h], tc = Math.max(t, start), c = at(H.L, tc, start);
  const { n, u, th, r, y } = armAt(plan, h, tc), fly = n.hit && u > n.t0 && u < n.t1;
  return { th, r, y, held: !fly, ball: fly ? n.hit.b.at(u - n.hit.s) : { r, y }, hit: c.armed ? null : H.hits[c.i],
    next: H.hits.length ? H.hits[c.next] : null, armed: c.armed, since: c.since, until: c.until, abs: c.abs, i: c.i };
}

/** For the MIDI importer. One pitch can come back every `gap` s (two marbles take turns on its field; the
    five small centre fields only hold one, so they need `gapTop`), notes in general every `ioi` s: a tune
    at that pace keeps every note up to B5, and about 1 in 25 is thinned once it lives on the centre ring. */
export const PART_LIMITS = { lo: LO, hi: HI, center: 72, pitches: HI - LO + 1, poly: 3, gap: .3, gapTop: .45, ioi: .4, voices: 29, maxEvents: EVENT_MAX, sustain: false };
