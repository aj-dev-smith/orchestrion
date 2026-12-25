/* ============================================================
   MAPLE LEAF STREET's own score. PURE (no THREE, no DOM): the song's cues → everything the street does,
   each a closed-form function of songTime.

   A RAG is a steady left hand under a right hand that will not land with it. The street shows the two:
     THE CITY ABOVE (what you see over the asphalt) is the RIGHT hand: a note lights its own windows, and pitch is height
     THE CITY BELOW (what the wet street reflects) is the LEFT hand: a bass note lights the left side of the street, a
                    chord the right side: oom, pah
   until the last strain, when the two agree and every window finds its twin (agree(t) → 1).

     solveStreet(cues) → {
       P, beat, rollT, at(beat), beatOf(t)
       right(i, t), left(i, t)       the light of right-hand slot i (NR of them, low to high) / left-hand slot i
                                     (0 … NB−1 a bass note, NB … NL−1 a chord)
       wash(t, out)                  the last four right-hand notes: height 0..1, level (the walls glow round them)
       stride(t) → [oom, pah]        (one shared array)
       key(t, out)                   the crossing: out[k·2] = how far key k (0..87) is down, out[k·2+1] = its light
                                     (> 0 the right hand played it, < 0 the left)
       train(t, out) → [s, s]        how far each train's first axle is past the joint (u); no train: OFF
       axle(t) 0..1                  a wheel on the joint: one bogie a beat, its neighbour a sixteenth later
       seg(i, t) 0..~1.6             the sign's six tubes, one struck per strain
       agree(t), awake(t), wet(t), flood(t), rain(t), fall(t) (the rain's integral, u)
       climb(t, out) → [h, level]    a run up the walls: every window under h (0..1) burns, and stays lit until the run is over
       band(t, out) → [h, level]     one whole storey struck alone (world.bands)
       word(i, t)                    the club's name, three words, each struck on its own beat (world.words)
       pane(t) 0..1                  how much of the windows' light the picture wants here (world.pane): the band goes first
       front(t, out) → [r, k]        the flood after the last chord: its edge is r u from the drain, k = the edge's own light
       mark(i, t) 0..1               the age of the marble's ring on the water: 0 where it came in, 1 where it goes out (world.marble)
       dim(t) 0..1                   the band stops and the town with it: 1 on a hit, almost nothing between two (world.blink)
       level(t) 0..1                 how loud the song is (world.windows)
       clock(t), hour(t)             the town clock's strokes; hours before midnight
       drip(i, t)                    the age 0..1 of the last six left-hand notes (a drop off the viaduct each)
       tune(i, t), TUNE              the marble's six notes: six windows under the clock }

   A song directs it with `world` (docs/album/maple-leaf.md): hands { right: [[beat, midi, vel, dur, h?]], left: [[beat,
   midi, vel, dur, chord?]] }, strains, train, clock, rain, agree [from, to], tune. A song that says nothing gets its
   melody on the right, its kick and snare on the left.
   ============================================================ */
import { makePulse } from './pulse.js';
export const NR = 24, NB = 8, NL = 12, KEYS = 88, SEGS = 6, OFF = -1e6, FAR = -760, MAXR = 1400;
/* the train: as long as eight beats, one car a beat. A car's back wheels and the next car's front wheels cross a rail joint
   a sixteenth apart: that is the da-dum of the floor tom */
export const TRAIN = { CARS: 8, CAR: 16.25, GAP: 4.0625 };
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midiOf = n => { const m = /([A-G])(#?)(-?\d)/.exec(n || ''); return m ? PC[m[1]] + (m[2] ? 1 : 0) + 12 * (+m[3] + 1) : 60; };
const num = (x, d = 0) => Number.isFinite(x) ? x : d, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const rows = (l, n = 2) => Array.isArray(l) ? l.filter(p => Array.isArray(p) && p.length >= n && p.slice(0, n).every(Number.isFinite)) : [];
export function envelope(points){
  const E = rows(points).slice().sort((a, b) => a[0] - b[0]);
  return x => { if (!E.length) return 0; if (x <= E[0][0]) return E[0][1];
    for (let i = 1; i < E.length; i++) if (x < E[i][0]){ const [a, u] = E[i - 1], [b, v] = E[i]; return u + (v - u) * (x - a) / (b - a || 1); }
    return E[E.length - 1][1]; };
}
/** how fast the rain falls at r (u/s): fall(t) is its integral */
export const rainRate = r => 10 + 38 * r;
const LO = 60, HI = 90, DT = .1;                                              // the right hand's range on the walls (its climb brings its own heights)

export function solveStreet(cues){
  const beat = cues?.beat > 0 ? cues.beat : .5, rollT = cues?.rollT ?? 2.6, W = cues?.world || {}, start = cues?.start ?? -Infinity;
  const mel = Array.isArray(cues?.melody) ? cues.melody : [], drums = cues?.drums || {};
  const loopBeats = cues?.loopBeats > 0 ? cues.loopBeats : mel.reduce((s, n) => s + n[1], 0) || 32, P = cues?.P > 0 ? cues.P : rollT + loopBeats * beat + 1.2;
  const at = b => rollT + b * beat, tau = t => t < 0 ? t : t % P;
  // the two hands
  let R = rows(W.hands?.right, 3), L = rows(W.hands?.left, 3);
  if (!R.length){ let b = 0; for (const [n, d, v] of mel){ R.push([b, midiOf(n), v ?? .8, d]); b += d; } }
  if (!L.length) for (const [k, c] of [['kick', 0], ['snare', 1]]) for (const h of drums[k] || []){ const [b, v] = Array.isArray(h) ? h : [h, 1]; L.push([b, c ? 55 : 40 + Math.round(b * 2) % 8, v ?? 1, .5, c]); }
  R = R.slice(0, MAXR).sort((a, b) => a[0] - b[0]); L = L.slice(0, MAXR).sort((a, b) => a[0] - b[0]);
  const hOf = e => clamp(e[4] !== undefined && Number.isFinite(e[4]) ? e[4] : (e[1] - LO) / (HI - LO)), slotR = e => Math.round(hOf(e) * (NR - 1)), chordy = e => !!e[4], slotL = e => chordy(e) ? NB + (Math.round(e[0] * 2) >> 1) % (NL - NB) : ((e[1] % NB) + NB) % NB;
  const pulses = (n, l, of, decay, w) => Array.from({ length: n }, (_, i) => makePulse(l.filter(e => of(e) === i).map(e => ({ t: at(e[0]), w: w(e) })), { P, start, decay, lead: .2 }));
  const loud = e => .35 + .65 * clamp(e[2]);
  const pr = pulses(NR, R, slotR, .17, e => .6 + .4 * clamp(e[2])), pl = pulses(NL, L, slotL, .3, loud);
  const oom = makePulse(L.filter(e => !chordy(e)).map(e => ({ t: at(e[0]), w: loud(e) })), { P, start, decay: .26 }), pah = makePulse(L.filter(chordy).map(e => ({ t: at(e[0]), w: loud(e) })), { P, start, decay: .22 });
  const Rt = Float64Array.from(R, e => at(e[0])), Rh = R.map(hOf), Rw = R.map(loud), ST = [0, 0];
  const upto = (A, x) => { let lo = 0, hi = A.length; while (lo < hi){ const m = (lo + hi) >> 1; if (A[m] <= x) lo = m + 1; else hi = m; } return lo - 1; };
  // the crossing: every note of both hands presses its real key: down on the beat, up when the note ends
  const K = Array.from({ length: KEYS }, () => []);
  for (const [l, s] of [[R, 1], [L, -1]]) for (const e of l){ const k = e[1] - 21; if (k >= 0 && k < KEYS) K[k].push({ t: at(e[0]), e: at(e[0]) + clamp(num(e[3], .25) * beat * .9, .09, 2.2), w: loud(e), s }); }
  for (const l of K) l.sort((a, b) => a.t - b.t);
  const Kt = K.map(l => Float64Array.from(l, e => e.t));
  // the trains
  const TR = (rows(W.train, 1).length ? rows(W.train, 1) : [[Math.min(16, loopBeats / 2)]]).map(e => at(e[0])).sort((a, b) => a - b), v = TRAIN.CAR / beat, span = TRAIN.CARS * TRAIN.CAR;
  const axles = TR.flatMap(t0 => Array.from({ length: TRAIN.CARS + 1 }, (_, i) => [{ t: t0 + i * beat, w: 1 }, ...(i < TRAIN.CARS ? [{ t: t0 + (i + .25) * beat, w: .8 }] : [])]).flat()), ax = makePulse(axles, { P, decay: .07 });
  // the sign
  const strains = Array.isArray(W.strains) ? W.strains.filter(s => Array.isArray(s) && Number.isFinite(s[0])).map(s => s[0]) : [];
  const lit = strains.length >= SEGS + 1 ? strains.slice(1, SEGS + 1) : Array.from({ length: SEGS }, (_, i) => loopBeats * i / (SEGS + 1)), endT = at(num(W.end, loopBeats)), lastT = at(num(W.last, loopBeats - (mel.at(-1)?.[1] ?? 1)));
  /* a tube being struck: two dips, then it holds (a little hot at first) */
  const strike = x => x < 0 ? 0 : x < .07 ? .7 : x < .13 ? .08 : x < .24 ? 1 : x < .29 ? .25 : 1 + .7 * Math.exp(-(x - .29) / .5);
  const ag = rows([W.agree])[0] || [loopBeats * .8, loopBeats * .8 + 2], a0 = at(ag[0]), a1 = at(ag[1]), steps = Array.isArray(W.agreeOn) ? W.agreeOn.filter(Number.isFinite).map(at) : null;
  const words = Array.isArray(W.words) ? W.words.filter(Number.isFinite).map(at) : [], wt = i => words[i] ?? at(lit[SEGS - 1]), paneE = rows(W.pane).length ? envelope(rows(W.pane)) : () => 1, mk = W.marble && typeof W.marble === 'object' ? W.marble : {}, marks = [mk.pad, mk.drain].map(q => Array.isArray(q) && q.length > 3 && q.every(Number.isFinite) ? q : null), EDGE = [0, 0];
  const rEnv = envelope(rows(W.rain).length ? rows(W.rain) : [[0, .5], [loopBeats, .3]]), RE = x => clamp(rEnv((x - rollT) / beat));
  const N = Math.ceil(P / DT) + 1, F = new Float64Array(N + 1); for (let i = 0; i < N; i++) F[i + 1] = F[i] + DT * rainRate(RE(i * DT + DT / 2));
  const clk = (Array.isArray(W.clock) ? W.clock : []).filter(e => Array.isArray(e) && Number.isFinite(e[0])), cp = makePulse(clk.map(e => ({ t: at(e[0]), w: 1 })), { P, start, decay: 1.1 });
  const TUNE = (Array.isArray(W.tune) ? W.tune : []).filter(e => Array.isArray(e) && Number.isFinite(e[0]) && Number.isFinite(e[1])).slice(0, 6).map(([b, m, d]) => ({ t: at(b), midi: m, d: num(d, 1) * beat }));
  const wake = envelope(rows(W.awake).length ? rows(W.awake) : [[0, .1], [loopBeats, .5]]);
  const climbs = rows(W.climb).map(([b, n]) => ({ a: at(b), z: at(b + n), n: R.filter(e => e[0] >= b - 1e-6 && e[0] < b + n - 1e-6).map(e => [at(e[0]), hOf(e)]) })).filter(c => c.n.length);
  const bands = rows(W.bands).map(([b, h]) => [at(b), clamp(h)]), hits = Array.isArray(W.stops) ? W.stops.filter(Number.isFinite) : [];
  const blinks = rows(W.blink).map(([a, z, f = .1]) => ({ a: at(a), z: at(z), f, h: hits.filter(b => b >= a - 1e-6 && b < z).map(at) })).filter(b => b.h.length);
  const lvl = rows(W.windows).length ? envelope(rows(W.windows)) : () => .8, Lt = Float64Array.from(L, e => at(e[0])), PAIR = [0, 0];
  const TWO = [OFF, OFF];
  const G = { P, beat, rollT, start, at, TUNE, lit, trains: TR, v, rightNotes: R, leftNotes: L, slotR, slotL, lastT,
    beatOf: t => (tau(t) - rollT) / beat,
    right: (i, t) => pr[i].at(t), left: (i, t) => pl[i].at(t),
    wash(t, out){ const x = tau(t); let i = x < Math.max(0, start) ? -1 : upto(Rt, x); for (let k = 0; k < 4; k++, i--){ const d = i < 0 ? 99 : x - Rt[i]; out[k * 2] = i < 0 ? 0 : Rh[i]; out[k * 2 + 1] = d > 3 ? 0 : Rw[i] * Math.exp(-d / .24); } return out; },
    stride(t){ ST[0] = oom.at(t); ST[1] = pah.at(t); return ST; },
    key(t, out){ const x = tau(t);
      for (let k = 0; k < KEYS; k++){ const l = K[k]; let d = 0, g = 0;
        if (l.length){ let i = upto(Kt[k], x); const nx = l[i + 1];
          if (i >= 0){ const e = l[i], up = x < e.e ? 1 : 1 - smooth((x - e.e) / .14); d = up; g = e.s * e.w * Math.exp(-(x - e.t) / .5) * (.25 + .75 * up); }
          if (nx && nx.t - x < .055) d = Math.max(d, 1 - (nx.t - x) / .055); }                      // (it lands ON the note)
        out[k * 2] = d; out[k * 2 + 1] = g; }
      return out; },
    /* the trains in sight, at most two: one leaving, one far down the avenue already coming (the next lap's too) */
    train(t, out = TWO){ const x = tau(t); let n = 0; out[0] = out[1] = OFF;
      for (let lap = t < P ? 0 : -1; lap < 2; lap++) for (const t0 of TR){ const q = (x - t0 - lap * P) * v; if (q > FAR && q < 200 + span && n < 2) out[n++] = q; }
      return out; },
    axle: t => ax.at(t),
    seg(i, t){ const x = tau(t), out = 1 - smooth((x - (P - .75)) / .6); const s = strike(x - at(lit[i])); return (s + (i === SEGS - 1 || x < lastT ? 0 : .5 * Math.exp(-(x - lastT) / .7)) + (i === SEGS - 1 && x >= lastT ? .9 * Math.exp(-(x - lastT) / 1.1) : 0)) * out; },
    word(i, t){ const x = tau(t); return strike(x - wt(i)) * (1 - smooth((x - (P - .75)) / .6)) * (x < lastT ? 1 : 1 + .5 * Math.exp(-(x - lastT) / 1.1)); },
    pane: t => clamp(paneE((tau(t) - rollT) / beat)),
    front(t, out = EDGE){ const x = tau(t) - lastT; out[0] = x <= 0 ? 0 : 4 * x + 28 * x * x; out[1] = x <= 0 ? 0 : (1 - smooth((x - 1.3) / .9)) * smooth(x / .12); return out; },
    marks, mark(i, t){ const m = marks[i]; if (!m) return 1; const x = tau(t) - at(m[3]); return x < 0 ? 1 : Math.min(1, x / 2.2); },
    climb(t, out = PAIR){ const x = tau(t); out[0] = out[1] = 0; for (const c of climbs) if (x >= c.a && x < c.z + 2 * beat){ let h = 0; for (const [q, v] of c.n) if (q <= x && v > h) h = v; out[0] = x >= c.z ? 1.2 : h; out[1] = 1 - smooth((x - c.z) / (1.2 * beat)); } return out; },
    band(t, out = PAIR){ const x = tau(t); out[0] = out[1] = 0; for (const [q, h] of bands) if (x >= q && x - q < 4 * beat){ out[0] = h; out[1] = Math.exp(-Math.max(0, x - q - .12) / .2); } return out; },
    dim(t){ const x = tau(t); for (const b of blinks) if (x >= b.a && x < b.z){ let q = b.a; for (const h of b.h) if (h <= x) q = h; return 1 - (1 - b.f) * smooth(((x - q) / beat - .10) / .24); } return 1; },
    level: t => clamp(lvl((tau(t) - rollT) / beat)),
    drip(i, t){ const x = tau(t); if (x < Math.max(0, start)) return 1; const k = upto(Lt, x), j = k - (((k - i) % 6) + 6) % 6; return j < 0 ? 1 : Math.min(1, (x - Lt[j]) / 1.4); },
    agree(t){ const x = tau(t), e = 1 - smooth((x - (P - .6)) / .5); if (steps?.length){ let s = 0; for (const q of steps) s += smooth((x - q) / .12); return e * s / steps.length; } return e * smooth((x - a0) / Math.max(.01, a1 - a0)); },
    awake: t => { const x = tau(t); return clamp(wake((x - rollT) / beat)) * (1 - .9 * smooth((x - lastT) / Math.max(.5, P - lastT - .5))); },
    rain: t => RE(Math.max(0, tau(t))),
    fall(t){ if (t < 0) return t * rainRate(RE(0)); const l = Math.floor(t / P), x = (t - l * P) / DT, i = Math.min(N - 1, Math.floor(x)), end = P / DT, e = Math.min(N - 1, Math.floor(end)); return l * (F[e] + (F[e + 1] - F[e]) * (end - e)) + F[i] + (F[i + 1] - F[i]) * (x - i); },
    /* the puddles join: from the last chord the street is one sheet of water (and it drains in the next lap's roll-in) */
    flood: t => { const x = tau(t), up = smooth((x - lastT) / (P - lastT - .25)); return t >= P ? Math.max(up, 1 - smooth(x / 2.2)) : up; },
    clock: t => cp.at(t), hour: t => { const x = tau(t), m = at(clk.length ? clk.at(-1)[0] : loopBeats); return .2 * clamp((m - Math.max(0, x)) / m); },
    tune(i, t){ const e = TUNE[i]; if (!e) return 0; const d = tau(t) - e.t; return d < 0 ? 0 : (d < .05 ? d / .05 : 1) * (.3 + .7 * Math.exp(-d / .8)) * (1 - smooth((d - e.d - 6) / 3)); },
  };
  void endT; return G;
}
