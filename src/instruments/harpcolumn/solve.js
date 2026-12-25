/* ============================================================
   HARP COLUMN — the pure math (no THREE scene, no DOM, no audio).

   THE MECHANISM. Up to 18 vertical strings stand in an arc around a column, low on the left. They are cut
   into neighbouring GROUPS, and each group has one plectrum: a marble at the tip of a hinged finger, on a
   carriage that rides a curved rail INSIDE the strings. A pluck is a harpist's:
     reach   the finger uncurls through the gap beside the string (never through a string)
     draw    the carriage pulls the marble sideways; the string bends round it, further for a louder note
     roll    the finger curls back; the string slides round the marble's front and slips off it, still
             drawn aside by δ, exactly on the beat. From there it rings, released from rest
     carry   curled back, the marble is wholly behind the strings: only then may the carriage cross them
   So a string that is ringing is never touched: the marble enters only a gap, the gap is wider than the
   marble plus the widest swing of both its strings, and every sideways move over a string happens with the
   finger curled back (Q_CLEAR). The one string the marble may stop is the one it is about to play again.
   Energy: the carriage's motor bends the string; the finger only lets go.

   Coordinates: x = distance along the arc of radius RC (string k at xs[k]); n = depth, 0 on the strings,
   −q inside them; y = height. Time is the only state: every function here is a pure fn of songTime.
   ============================================================ */
import { noteNum } from '../../engine.js';
import { laneClock, at } from '../clock.js';

/* ---- the strings: length, thickness, height are PURE FNS OF THE NOTE ---- */
export const LO = 36, HI = 88;                    // C2 … E6
export const MAX_STRINGS = 18, MAX_GROUPS = 6;
export const RC = 3.1, SP = .5;                   // the arc's radius; string to string along it
const L_MAX = 6.2, F0 = 1.15;                     // the C2 string, and the height of its foot
export const lengthOf = note => L_MAX * Math.pow(2, -(noteNum(note) - LO) / 40);
export const radiusOf = note => .028 - .013 * (noteNum(note) - LO) / (HI - LO);
export const footOf = note => F0 + (L_MAX - lengthOf(note)) / 2;     // the soundboard climbs…
export const topOf = note => footOf(note) + lengthOf(note);          // …and the neck comes down

/* ---- the plectrum ---- */
export const R_BALL = .1;
export const R = .136;                            // marble centre ↔ string centre in contact (≥ (R_BALL + r) / cos of the steepest bend)
export const D_LO = .035, D_HI = .108;            // δ, how far aside the string is when it slips off: pp … ff
export const deltaOf = vel => D_LO + (D_HI - D_LO) * vel;
export const FINGER = .7;                         // hinge → marble centre
export const PHI_E = 40 * Math.PI / 180, PHI_P = 80 * Math.PI / 180;   // the finger's angle above level: reaching / curled back
export const HINGE_N = FINGER * Math.cos(PHI_E);  // the hinge is this far inside the strings
export const HINGE_Y = FINGER * Math.sin(PHI_E);  // …and this far below the pluck point
export const depthAt = phi => HINGE_N - FINGER * Math.cos(phi);
export const riseAt = phi => FINGER * Math.sin(phi) - HINGE_Y;
export const phiFor = q => Math.acos((HINGE_N - q) / FINGER);
export const Q_CLEAR = R + .02;                   // from this depth on, nothing the marble does can touch a string
export const Q_PARK = depthAt(PHI_P);

/* ---- the carriage on its rail (the rail is nearer the axis, so a width w there spans w · RC / RAIL_R of arc) ---- */
export const RAIL_R = 2.26, CAR_W = .2;           // the rail's radius; the saddle's width
export const STOP_W = .05;                        // the blocks at a rail's ends
export const railOf = (xs, G) => [xs[G.a] - SP / 2 - .2, xs[G.b] + SP / 2 + .2];   // their middles, as arc places

/* ---- the drives, and the times they need. Every move is a rest-to-rest quintic ---- */
export const PEAK_Q = 10 / Math.sqrt(3);          // a unit quintic's peak acceleration
export const A_CAR = 420;                         // the carriage (u/s²)
export const A_FINGER = 800;                      // the finger's tip (u/s²)
export const quint = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 - 15 * u + 6 * u * u);
const inv = y => { let a = 0, b = 1; for (let i = 0; i < 60; i++){ const m = (a + b) / 2; if (quint(m) < y) a = m; else b = m; } return (a + b) / 2; };
export const T_CURL = .07;                        // the curl
const U_SLIP = inv((phiFor(R) - PHI_E) / (PHI_P - PHI_E));          // …the string slips off this far into it
const U_CLEAR = inv((phiFor(Q_CLEAR) - PHI_E) / (PHI_P - PHI_E));   // …and here the marble is clear of all strings
export const T_LEAD = U_SLIP * T_CURL;            // the curl begins this long before the beat
const T_AFTER = T_CURL - T_LEAD, T_FREE = (U_CLEAR - U_SLIP) * T_CURL;
const MIN = { reach: .06, draw: .071, hold: 0 }, EASY = { reach: .15, draw: .3, hold: .06 };
const travelT = d => d > 1e-9 ? Math.max(.04, Math.sqrt(PEAK_Q * d / A_CAR)) : 0;
/** the least time between two plucks of one marble that lie a carry of d apart (release point → next gap) */
export const minGap = d => MIN.draw + T_LEAD + Math.max(T_AFTER + MIN.reach, T_FREE + travelT(d) + U_CLEAR * MIN.reach);

/** What it can honestly play. `gap` = the least time between plucks of one group's marble for neighbouring
    strings; a chord sounds one string per group. */
export const PART_LIMITS = Object.freeze({ lo: LO, hi: HI, center: 64, pitches: MAX_STRINGS, poly: MAX_GROUPS, gap: .22, ioi: .06,
  voices: 2, maxEvents: 900, sustain: false, minDur: 0, maxDur: 4 });

/* ---- any part → playable events ---- */
export const NOTE_RE = /^(?:[ACDFG]#?|[BE])\d$/;  // a pitch name (sharps only: 'C4', 'F#5'; there is no E# or B#: noteNum would play them as a wrong note)
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const nameOf = n => NAMES[n % 12] + (Math.floor(n / 12) - 1);
const fold = n => { while (n < LO) n += 12; while (n > HI) n -= 12; return n; };

/** Never throws: drops malformed events, folds strays by octaves, keeps the MAX_STRINGS most-used pitches (a
    rarer one moves to the nearest octave that has a string, or is dropped) and the loudest maxEvents.
    → { events: [[beat, note, vel, dur]], warnings }. build() and voiceIds() both call this. */
export function fitPart(part){
  const warnings = [], many = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
  let events = [], bad = 0, folded = 0;
  for (const e of Array.isArray(part) ? part : []){
    if (!Array.isArray(e)) { bad++; continue; }
    const [beat, note, vel = 1, dur = 0] = e;
    if (!Number.isFinite(beat) || typeof note !== 'string' || !NOTE_RE.test(note) || !(vel > 0)) { bad++; continue; }
    const n = noteNum(note), f = fold(n);
    if (f !== n) folded++;
    events.push([beat, nameOf(f), Math.min(1, vel), Number.isFinite(dur) ? Math.max(0, dur) : 0]);
  }
  if (bad) warnings.push(`dropped ${many(bad, 'malformed event')}`);
  if (folded) warnings.push(`folded ${many(folded, 'note')} into ${nameOf(LO)}–${nameOf(HI)}`);
  const count = new Map();
  for (const e of events) count.set(e[1], (count.get(e[1]) || 0) + 1);
  if (count.size > MAX_STRINGS){
    const keep = [...count].sort((a, b) => b[1] - a[1] || noteNum(a[0]) - noteNum(b[0])).slice(0, MAX_STRINGS).map(c => noteNum(c[0]));
    let moved = 0, lost = 0;
    events = events.flatMap(e => {
      const n = noteNum(e[1]);
      if (keep.includes(n)) return [e];
      const to = keep.filter(k => (k - n) % 12 === 0).sort((a, b) => Math.abs(a - n) - Math.abs(b - n) || a - b)[0];
      if (to === undefined){ lost++; return []; }
      moved++; return [[e[0], nameOf(to), e[2], e[3]]];
    });
    warnings.push(`${MAX_STRINGS} strings: moved ${many(moved, 'note')} by octaves, dropped ${lost}`);
  }
  if (events.length > PART_LIMITS.maxEvents){
    warnings.push(`kept the loudest ${PART_LIMITS.maxEvents} of ${events.length} notes`);
    events = events.map((e, i) => [e, i]).sort((a, b) => b[0][2] - a[0][2] || a[1] - b[1]).slice(0, PART_LIMITS.maxEvents).map(x => x[0]);
  }
  return { events, warnings };
}

/* ---- one marble's plan ---- */
const gapX = (h, d) => h.x - d * SP / 2, offX = (h, d) => h.x + d * h.del;     // where it reaches in; where the string slips off it
const need = (a, da, b, db) => minGap(Math.abs(gapX(b, db) - offX(a, da)));

/** hits [{ s, x, del, v, k }] sorted by s: thin what one marble cannot reach (the later note goes, unless it is
    clearly louder), then choose every pluck's direction (±1) for the gentlest carries, round the loop's seam too.
    must(k) = the one direction string k may be drawn in, or 0. → { hits (with .d), cost, lost } */
export function choose(all, P, must = () => 0){
  const both = [1, -1], hits = [], reach = [];
  let lost = 0;
  const may = (h, d) => !must(h.k) || must(h.k) === d;
  const from = h => both.map(d => may(h, d) && (!hits.length || both.some((e, i) => reach.at(-1)[i] && h.s - hits.at(-1).s >= need(hits.at(-1), e, h, d))));
  for (const h of all){
    let r = from(h);
    if (!r.some(Boolean)){
      lost++;
      if (!(h.v > hits.at(-1).v + .15)) continue;
      const was = hits.pop(), wr = reach.pop();
      r = from(h);
      if (!r.some(Boolean)){ hits.push(was); reach.push(wr); continue; }
    }
    hits.push(h); reach.push(r);
  }
  for (; hits.length; hits.pop(), lost++){
    const n = hits.length;
    let best = null;
    for (let f = 0; f < 2; f++) if (may(hits[0], both[f])){            // Viterbi from each first direction, closed on itself
      let c = [Infinity, Infinity]; c[f] = 0;
      const back = [];
      for (let i = 1; i <= n; i++){
        const a = hits[i - 1], b = hits[i % n], g = b.s - a.s + (i === n ? P : 0), nc = [Infinity, Infinity], bk = [0, 0];
        both.forEach((db, j) => both.forEach((da, k) => {
          const m = need(a, da, b, db);
          if (g < m - 1e-9 || !(c[k] < Infinity) || !may(b, db)) return;
          const w = c[k] + (m / g) ** 3 + .02 * Math.abs(gapX(b, db) - offX(a, da));
          if (w < nc[j]){ nc[j] = w; bk[j] = k; }
        }));
        c = nc; back.push(bk);
      }
      if (c[f] < (best?.cost ?? Infinity)){
        const ds = [];
        for (let i = n, j = f; i >= 1; i--){ j = back[i - 1][j]; ds[i - 1] = both[j]; }
        best = { cost: c[f], ds };
      }
    }
    if (best) return { hits: hits.map((h, i) => ({ ...h, d: best.ds[i] })), cost: best.cost, lost };
  }
  return { hits, cost: 0, lost };
}

/** The way from pluck a to pluck b, g seconds later: every phase as long as the gap allows, never under its MIN.
    Times count from a's release: carry [c0, c1], reach [r0, r1], draw [r1, w1], curl [g − T_LEAD, …] */
function leg(a, b, g){
  const x0 = offX(a, a.d), x1 = gapX(b, b.d), D = Math.abs(x1 - x0), need0 = travelT(D);
  const len = k => ({ reach: MIN.reach + (EASY.reach - MIN.reach) * k, draw: MIN.draw + (EASY.draw - MIN.draw) * k, hold: EASY.hold * k });
  const lim = f => { const lo = f(len(0)), hi = f(len(1)); return (g - lo) / (hi - lo); };
  const k = Math.max(0, Math.min(1, lim(m => T_LEAD + m.hold + m.draw + m.reach + T_AFTER), lim(m => T_LEAD + m.hold + m.draw + U_CLEAR * m.reach + need0 + T_FREE)));
  const m = len(k), w1 = g - T_LEAD - m.hold, r1 = w1 - m.draw, r0 = r1 - m.reach, last = r1 - U_CLEAR * m.reach;
  const room = last - T_FREE, T = D < 1e-9 ? 0 : Math.min(room, need0 * 2.4), c0 = T_FREE + Math.min(.3, .4 * (room - T));
  return { g, x0, x1, x2: offX(b, b.d), c0, c1: c0 + T, r0, r1, w1 };
}

/* ---- the whole harp ---- */
/** evs: [{ t, note, vel }] → { notes (low → high), xs, groups, strings, thinned, P }
      groups[g]  = { a, b (string range), y (pluck height), L (clock), hits, legs (legs[i] = pluck i → i+1) }
      strings[k] = { note, x, foot, top, g, L (its own clock), hits } */
export function makeHarp(evs, P){
  const notes = [...new Set(evs.map(e => e.note))].sort((a, b) => noteNum(a) - noteNum(b)), N = notes.length;
  const xs = notes.map((_, k) => (k - (N - 1) / 2) * SP), by = new Map();
  for (const e of evs){
    const s = +(((e.t % P) + P) % P).toFixed(9), k = notes.indexOf(e.note), id = s + '|' + k, had = by.get(id);
    if (!had || had.v < e.vel) by.set(id, { s, k, x: xs[k], v: e.vel, del: deltaOf(e.vel) });
  }
  const all = [...by.values()].sort((a, b) => a.s - b.s || b.v - a.v);
  // where to cut the row: every run of neighbours is planned as one group, then the cheapest cover wins (lost
  // notes first, then hard-worked marbles, then more marbles than it needs).
  // Two marbles share the gap at a cut, at different heights. So that neither reaches into it while the other's
  // string is drawn across it, the two strings beside a cut are always drawn in OPPOSITE directions: both into the
  // gap (their marbles reach from outside it) or both out of it. A group is planned for each pair of end directions.
  const ends = (a, b) => a === b ? [[1, 1], [-1, -1]] : [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const best = Array.from({ length: MAX_GROUPS + 1 }, () => Array.from({ length: N + 1 }, () => new Map()));    // [groups][strings covered] → last string's direction → cheapest
  best[0][0].set(0, { c: 0, sets: [] });
  for (let b = 1; b <= N; b++) for (let a = 0; a < b; a++){
    const own = all.filter(h => h.k >= a && h.k < b);
    for (const [da, db] of ends(a, b - 1)){
      const q = choose(own, P, k => k === a ? da : k === b - 1 ? db : 0), cost = 1000 * q.lost + q.cost + .5 + .02 * (b - a) ** 2;
      for (let g = 1; g <= MAX_GROUPS; g++) for (const [d, p] of best[g - 1][a]){
        if (d === da) continue;
        const c = p.c + cost, had = best[g][b].get(db);
        if (!had || c < had.c) best[g][b].set(db, { c, sets: [...p.sets, { a, b: b - 1, ...q }] });
      }
    }
  }
  const win = best.flatMap(r => [...r[N].values()]).sort((x, y) => x.c - y.c)[0]?.sets || [];
  const ys = heights(win.map(({ a, b }) => notes.slice(a, b + 1)));
  let thinned = 0;
  const groups = win.map(({ a, b, hits, lost }, g) => {
    const L = laneClock(hits.map(h => h.s), P);
    thinned += lost;
    return { a, b, y: ys[g], L, hits, legs: hits.map((h, i) => leg(h, hits[(i + 1) % hits.length], L.gaps[i])) };
  });
  const strings = notes.map((note, k) => {
    const g = groups.findIndex(G => k >= G.a && k <= G.b), hits = groups[g].hits.filter(h => h.k === k);
    return { note, k, x: xs[k], foot: footOf(note), top: topOf(note), g, L: laneClock(hits.map(h => h.s), P), hits };
  });
  return { notes, xs, groups, strings, thinned, P };
}

export const SEP = .95;                           // neighbouring groups pluck this far apart in height: their carriages can share a gap
const END_LO = .65, END_HI = .9, END_BY = .4;      // a pluck keeps this far from its string's ends (and the ends of the string next door)
/** each group's pluck height: near 2/5 up its strings, SEP from its neighbours', and clear of the soundbox lid
    and the neck out in the shared gaps, where those are on their way to the next group's first string */
function heights(sets){
  const M = 48, rows = sets.map((ns, g) => {
    const by = [sets[g - 1]?.at(-1), sets[g + 1]?.[0]].filter(Boolean);
    const lo = Math.max(...ns.map(n => footOf(n) + END_LO), ...by.map(n => footOf(n) + END_BY)), hi = Math.min(...ns.map(n => topOf(n) - END_HI), ...by.map(n => topOf(n) - END_BY));
    const want = ns.reduce((s, n) => s + footOf(n) + .4 * lengthOf(n), 0) / ns.length;
    return Array.from({ length: M + 1 }, (_, i) => { const y = lo + (hi - lo) * i / M; return { y, e: (y - want) ** 2 }; });
  });
  rows.forEach((row, g) => row.forEach(c => {
    c.c = c.e; c.from = null;
    if (!g) return;
    c.c = Infinity;
    for (const p of rows[g - 1]) if (Math.abs(p.y - c.y) >= SEP - 1e-6 && p.c + c.e < c.c){ c.c = p.c + c.e; c.from = p; }
  }));
  const out = [];
  for (let c = rows.length ? rows.at(-1).reduce((a, b) => b.c < a.c ? b : a) : null; c; c = c.from) out.unshift(c.y);
  return out;
}

/** One group's marble at songTime t:
      x, phi, q, y   where it is (q = its depth behind the strings, y = its height)
      k, d           the string it is going for (or has just let go), and which way it draws
      phase          'curl' | 'wait' | 'carry' | 'reach' | 'draw' | 'hold'
      pull           0..1 how hard the motor works        armed, i, since, until, abs   the strike clock */
export function fingerAt(G, t, start = -Infinity){
  const tc = Math.max(t, start), c = at(G.L, tc, start), nx = G.hits[c.next ?? 0];
  const o = { armed: c.armed, i: c.i, since: c.since, until: c.until, abs: c.abs, x: 0, phi: PHI_P, q: 0, y: 0, k: nx.k, d: nx.d, phase: 'wait', pull: 0 };
  // (armed: it waits by its first string, as if the plucks of the loop before had never been)
  const l = c.armed ? G.legs[((c.next ?? 0) + G.hits.length - 1) % G.hits.length] : G.legs[c.i];
  const u = c.armed ? l.g - c.until : c.since, span = PHI_P - PHI_E;
  o.x = l.x1;
  if (!c.armed && u < T_AFTER){ o.phi = PHI_E + span * quint((u + T_LEAD) / T_CURL); o.phase = 'curl'; }
  if (!c.armed && u < l.c1){
    o.x = l.x0 + (l.x1 - l.x0) * quint((u - l.c0) / (l.c1 - l.c0));
    if (u > l.c0){ if (o.phase !== 'curl') o.phase = 'carry'; o.pull = .5; } else { o.k = G.hits[c.i].k; o.d = G.hits[c.i].d; }
  }
  if (u >= l.r0){
    o.phase = 'reach';
    o.phi = PHI_P - span * quint((u - l.r0) / (l.r1 - l.r0));
    if (u > l.r1){ o.phase = u < l.w1 ? 'draw' : 'hold'; const w = quint((u - l.r1) / (l.w1 - l.r1)); o.x = l.x1 + (l.x2 - l.x1) * w; o.pull = .35 + .65 * w; }
    if (c.until < T_LEAD){ o.phase = 'curl'; o.phi = PHI_E + span * quint((T_LEAD - c.until) / T_CURL); }
  }
  o.q = depthAt(o.phi); o.y = G.y + riseAt(o.phi);
  return o;
}

/* ---- the strings ---- */
export const T_BLEND = .05;                       // the released V rounds into the string's slowest swing
export const swingHz = note => 7 + 9 * (noteNum(note) - LO) / (HI - LO);       // slow enough to see
export const dieRate = note => .9 + 1.7 * (noteNum(note) - LO) / (HI - LO);    // 1/s
/** String S at songTime t (f = its group's fingerAt(t)):
      held   the marble has it: bent by `off` at height y
      amp    else the size of its swing (≤ the δ it was let go with), cyc its phase, w the V's share, y its apex
      since, vel   since its last pluck (Infinity while armed)
    A string about to be played again is stopped by the marble closing on it: its swing never exceeds the gap. */
export function stringAt(S, G, f, t, start = -Infinity){
  const o = { held: false, off: 0, amp: 0, cyc: 0, w: 0, y: G.y + riseAt(phiFor(R)), since: Infinity, vel: 0 };
  if (!S.hits.length) return o;
  const c = at(S.L, Math.max(t, start), start), mine = f.k === S.k && f.q < R && f.until < Infinity && (f.phase === 'draw' || f.phase === 'hold' || (f.phase === 'curl' && f.until < T_LEAD));
  let room = Infinity;
  if (mine){
    const e = f.d * (f.x - S.x) + Math.sqrt(R * R - f.q * f.q);      // the marble's face, past the string's rest line
    if (e > 0) return { ...o, held: true, off: f.d * e, y: f.y, since: c.since, vel: c.armed ? 0 : S.hits[c.i].v };
    room = -e;
  }
  if (c.armed) return o;
  const h = S.hits[c.i];
  o.since = c.since; o.vel = h.v;
  o.amp = Math.min(h.del * Math.exp(-c.since * dieRate(S.note)), room);
  o.cyc = h.d * Math.cos(2 * Math.PI * swingHz(S.note) * c.since);
  o.w = Math.exp(-c.since / T_BLEND);
  return o;
}
/** a string's sideways displacement at height y, given its state s */
export function bendAt(S, s, y){
  const u = (y - S.foot) / (S.top - S.foot);
  if (u <= 0 || u >= 1) return 0;
  const v = y < s.y ? (y - S.foot) / (s.y - S.foot) : (S.top - y) / (S.top - s.y);
  return s.held ? s.off * v : s.amp * s.cyc * (s.w * v + (1 - s.w) * .82 * Math.sin(Math.PI * u));
}
/** (x along the arc, depth n, height y) → the machine's frame, the column's axis at the origin */
export const place = (x, n, y) => [(RC + n) * Math.sin(x / RC), y, (RC + n) * Math.cos(x / RC)];
