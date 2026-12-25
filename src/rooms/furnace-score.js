/* ============================================================
   THE FURNACE's own score. PURE (no THREE, no DOM): the song's cues → everything the foundry does,
   each a closed-form function of songTime.

   The foundry has one workpiece, a molten ball, and what is beaten out of it is THE MOON. The song's
   percussion is the smith: every blow lands one hammer on the beat and leaves one crater for good. It is
   solved backward, like the marble: the finished face is given (SEAS and CRATERS, where they really are),
   each blow is given (which hammer, when), and the unknown is how the ball must be TURNED between blows so
   that the right spot lies under the right hammer, still, at the moment of contact.

     solveFurnace(cues) → {
       P, at(beat)
       hits  [{ t, f, h, dir:[x,y,z], site, p:[x,y,z] body, r (rad), sea, rays, q:[x,y,z,w] }]   sorted by t
       q(t, out)            the ball's orientation (at rest at every contact)
       turned(t)            how far it has turned in all (rad): what its rollers show
       gap(h, t)            hammer h's face over the ball's surface (u): 0 on its beats, never under before one
       heat(t) 0..1         temper(t) 0..1 the cold light coming      tune [t × 6]
       notes  [{ t, end, row, v, voice }]   the choir, for the wall     wails [[{ t, end, step }], [...]]
     }
       pulse(t)             the great drum once the hammers are done: a heartbeat in what is left of the glow
       beats [{ t, f }]     its strokes, as the eye takes them (f = how strong a ring runs over the ball)
       rise  [{ t, step }]  the chromatic flights: the basins that spit as the line climbs through them
       flash(t, late)       the wall thrown open; `late` = how long the light takes to get there (s)
       drop, land           the marble: when it goes through the floor (s), when it lands on its pad (s, before 0)
       tilt(t) pourAt(w, s) the pour: how far the crucibles are over; when the metal reaches basin s
   Data (song.world, all in beats): blows [beat, force], crown [beat, force, 'all'?] (the other strokes of the rams),
   answers, walk, pulse [beat, v], falls, pour, heat, cold, choir [[beat, midi, beats,
   vel, voice]…], rise [[beat, midi]…], exit, land, falls1 / falls2 [[beat, midi, beats]…], tune [beat × 6]. A song that says nothing is
   beaten by its own drums.
   ============================================================ */
const D2R = Math.PI / 180;
export const SUN = { x: 0, y: 60, z: -112, R: 33 };
/** the crown: four steam rams and the great drop hammer, as angles round the top of the ball; TILT leans them to us */
export const TILT = 17 * D2R, CROWN = [128, 52, 170, 10, 90].map(a => a * D2R);   // 0..3 the rams (upper left, upper right, left, right) · 4 the Maul
export const MAUL = 4, HAMMERS = 5;
export const ROWS = 48, ROW0 = 36, STEPS = 14, STEP_TOP = 80;       // the wall: a terrace a semitone from C2 · the stairs: G#5 down to G4
export const MAX_HITS = 112, RISERS = 13;                             // blows the ball remembers · basins that may be spitting at once
/** the ball is still for a moment after a blow and just before the next; in between it turns, and never faster than MAX_SPIN (rad/s) */
export const HOLD = .1, STILL = .09, MAX_SPIN = 3.5;
const turnT = g => Math.max(.02, Math.min(g - Math.min(HOLD, g * .25) - Math.min(STILL, g * .22), 1.7));
export const PARK = 25, REST = 13;                                    // a hammer withdrawn · at rest over the work

export const hammerDir = h => { const a = CROWN[h], c = Math.cos(TILT), s = Math.sin(TILT); return [Math.cos(a), Math.sin(a) * c, Math.sin(a) * s]; };
const geo = (lat, lon) => [Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R), Math.cos(lat * D2R) * Math.cos(lon * D2R)];
/* the face (selenographic latitude, longitude, radius in degrees): the seas are for the great blows */
const SEAS = [[34, -17, 18.5], [27, 18, 11.5], [9, 30, 14], [17, 59, 8], [-6, 51, 11], [-20, -15, 11], [-24, -39, 7.5], [22, -56, 17],
              [1, -49, 15], [-15, 34, 6.5], [57, -14, 8.5], [1, -26, 11], [13, 4, 6.5], [57, 17, 8]];
const TYCHO = [-43, -11, 3.6, 1];
const CRATERS = [[10, -20, 3.1, .8], [8, -38, 1.9, .6], [24, -47, 1.8, .7], [51, -9, 2.2], [-58, -14, 5.4], [-9, -2, 3.7], [-11, 26, 2.5], [-9, 61, 3], [-25, 60, 3.8], [30, -4, 2],
  [-50, -22, 3.3], [-50, -5, 4.2], [-44, -55, 4.8], [-17, -40, 2.4], [16, 47, 1.4, .5], [-32, 54, 1.7, .4], [28, 56, 2.9], [-5, 5, 3.2], [-18, -2, 2.5], [-33, 1, 3.1], [-41, 7, 3], [-31, -6, 5.2],
  [-42, 15, 2.8], [-30, 32, 2.3], [-36, 60, 2.9], [-66, -40, 5.5], [-5, -68, 4.6], [47, 42, 2.4], [50, 17, 2.1], [54, 57, 2.9], [-45, 41, 4.3], [-21, 33, 2.8], [-70, 5, 4], [-57, 22, 3.4], [-26, 13, 3], [-54, 50, 3.6]];
const rng = s => () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- small maths ---------------------------------------------------------------------------------
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const qrot = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
const qinv = q => [-q[0], -q[1], -q[2], q[3]];
/** the smallest turn that takes unit a to unit b */
const between = (a, b) => { const c = dot(a, b); if (c < -.9999) return [0, 0, 1, 0]; const q = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0], 1 + c], l = Math.hypot(...q); return q.map(x => x / l); };
const axis = (u, a) => { const s = Math.sin(a / 2); return [u[0] * s, u[1] * s, u[2] * s, Math.cos(a / 2)]; };
const angleOf = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3])));
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export function envelope(points){
  const E = (Array.isArray(points) ? points : []).filter(p => Array.isArray(p) && p.every(Number.isFinite)).sort((a, b) => a[0] - b[0]);
  return x => { if (!E.length) return 0; if (x <= E[0][0]) return E[0][1];
    for (let i = 1; i < E.length; i++) if (x < E[i][0]){ const [a, u] = E[i - 1], [b, v] = E[i]; return u + (v - u) * (x - a) / (b - a || 1); }
    return E[E.length - 1][1]; };
}

/* ---- the smith: which spot under which blow, turning the ball as little as may be (a beam search) ---- */
/** the moon, face to us: its north a little to the left, as it stands in a northern sky */
export const FACE = (() => { const down = axis([1, 0, 0], -10 * D2R), roll = axis([0, 0, 1], 9 * D2R); return qmul(down, roll); })();
function forge(blows){
  const R = rng(1874), pool = [...SEAS.map(s => ({ p: geo(s[0], s[1]), r: s[2] * D2R, sea: 1, rays: 0 })), ...CRATERS.map(s => ({ p: geo(s[0], s[1]), r: s[2] * D2R, sea: 0, rays: s[3] || 0, named: 1 }))];
  const last = { p: geo(TYCHO[0], TYCHO[1]), r: TYCHO[2] * D2R, sea: 0, rays: 1.5 };
  for (let k = 0; k < 3000 && pool.length < 230; k++){                                                    // the rest of the highlands, mostly south and east
    const lat = -78 + 140 * R(), lon = -78 + 156 * R(), r = (1.1 + 2.3 * R() * R()) * D2R, p = geo(lat, lon); if (R() > (lat < -12 ? 1 : lon > 5 ? .35 : .15)) continue;
    if ([...pool, last].every(o => Math.acos(clamp(dot(o.p, p), -1, 1)) > (o.r + r) * (o.sea ? .85 : 1.05))) pool.push({ p, r, sea: 0, rays: 0 });
  }
  // (the seas go to the great blows, or to any heavy blow with the time to bring one round)
  const n = blows.length, NS = SEAS.length, broad = b => b.great || b.f >= .8;
  const SEA_WORTH = 1.6, pick = (c, P) => { const near = c.slice(0, 5); for (let i = 5, k = 0; i < c.length && k < 3; i++) if (c[i][1] >= 0 && P[c[i][1]].sea){ near.push(c[i]); k++; } return near; };
  // whole beams: { q, used, cost, path }
  let beam = []; const d0 = blows[0] ? hammerDir(blows[0].h) : [0, 1, 0];
  pool.forEach((s, i) => { if (!!s.sea !== !!(blows[0] && broad(blows[0]))) return; for (let k = 0; k < 24; k++){ const q = qmul(axis(d0, k / 24 * Math.PI * 2), between(s.p, d0)), N = qrot(q, [0, 0, 1]); beam.push({ q, used: [i], cost: 2.2 * Math.max(0, N[2] - .72) + 1.2 * Math.max(0, .25 - N[1]), path: [q] }); } });
  beam.sort((a, b) => a.cost - b.cost); beam = beam.slice(0, 260);
  for (let j = 1; j < n; j++){
    const b = blows[j], d = hammerDir(b.h), gap = Math.max(.12, b.t - blows[j - 1].t), T = turnT(gap), next = [], end = j === n - 1;
    for (const s of beam){ const pd = qrot(qinv(s.q), d), used = new Set(s.used);
      const cand = []; if (end) cand.push([Math.acos(clamp(dot(last.p, pd), -1, 1)), -1]);
      else pool.forEach((o, i) => { if (used.has(i) || (o.sea && !broad(b))) return; const a = Math.acos(clamp(dot(o.p, pd), -1, 1)); if (a < 1.3) cand.push([a, i]); });
      cand.sort((x, y) => x[0] - y[0]);
      for (const [a, i] of pick(cand, pool)){ const o = i < 0 ? last : pool[i], q = qmul(between(qrot(s.q, o.p), d), s.q), N = qrot(q, [0, 0, 1]);
        next.push({ q, used: [...s.used, i], path: [...s.path, q], cost: s.cost + (a / Math.min(1, gap)) ** 2 + 60 * Math.max(0, 1.5 * a / T - .9 * MAX_SPIN) ** 2 - (o.sea ? SEA_WORTH * (b.great ? 1 : .8) : 0) - (o.rays ? .3 : o.named ? .1 : 0) + 1.6 * Math.max(0, N[2] - .8) + .8 * Math.max(0, .15 - N[1]) }); }
    }
    if (!next.length){ for (const s of beam) next.push({ q: s.q, used: [...s.used, -2], path: [...s.path, s.q], cost: s.cost }); }
    next.sort((a, b) => a.cost - b.cost); beam = next.slice(0, 48);
  }
  const best = beam[0]; if (!best) return [];
  return blows.map((b, j) => { const i = best.used[j], o = i === -1 ? last : i === -2 ? { p: qrot(qinv(best.path[j]), hammerDir(b.h)), r: 1.4 * D2R, sea: 0, rays: 0 } : pool[i]; return { ...b, dir: hammerDir(b.h), p: o.p, r: o.r, sea: o.sea, rays: o.rays, q: best.path[j] }; });
}

const list = l => Array.isArray(l) ? l.filter(p => Array.isArray(p) && p.slice(0, 3).every(Number.isFinite)) : [];
const cache = new WeakMap();
export function solveFurnace(cues){
  const key = cues && typeof cues === 'object' ? cues : null; if (key && cache.has(key)) return cache.get(key);
  const beat = cues?.beat > 0 ? cues.beat : .5, rollT = cues?.rollT ?? 2.6, W = cues?.world || {};
  const loopBeats = cues?.loopBeats > 0 ? cues.loopBeats : 32, P = cues?.P > 0 ? cues.P : rollT + loopBeats * beat + 1.2, at = b => rollT + b * beat;
  const drums = cues?.drums || {}, lane = l => (drums[l] || []).map(h => Array.isArray(h) ? [h[0], h[1] ?? 1] : [h, 1]);

  // the blows, and whose they are: the great chords go round the crown, the answers are the Maul's
  const raw = [], directed = list(W.blows).length || list(W.answers).length;
  const blowL = directed ? list(W.blows) : lane('crash'), ansL = directed ? list(W.answers) : lane('kick').filter(h => h[0] % 2 === 0), walkL = list(W.walk);
  blowL.forEach(([b, f], i) => raw.push({ t: at(b), f, h: i % 4, great: 1, all: i % 4 === 3 }));
  (Array.isArray(W.crown) ? W.crown.filter(e => Array.isArray(e) && Number.isFinite(e[0]) && Number.isFinite(e[1])) : []).forEach(([b, f, k], i) => raw.push({ t: at(b), f, h: [1, 2, 0, 3][i % 4], great: 0, all: k === 'all' }));
  ansL.forEach(([b, f], i) => raw.push({ t: at(b), f: f * .9, h: MAUL, great: i < 4 ? 1 : 0 }));
  walkL.forEach(([b, d], i) => raw.push({ t: at(b), f: .8 + .2 * i / walkL.length, h: [2, 0, 1, 3][i % 4], great: d > 1 && i < walkL.length - 1 ? 1 : 0, all: d > 1 }));
  raw.sort((a, b) => a.t - b.t); const blows = raw.filter((b, i) => b.t > 0 && b.t < P && (!i || b.t - raw[i - 1].t > .02)).slice(0, MAX_HITS - 24);
  const hits = forge(blows);
  // a chord for the whole crown: the other three rams land with it, wherever the ball lies
  const extra = []; for (const b of hits) if (b.all) for (let h = 0; h < 4; h++) if (h !== b.h && hits.length + extra.length < MAX_HITS) extra.push({ ...b, h, dir: hammerDir(h), p: qrot(qinv(b.q), hammerDir(h)), r: (2.2 + .9 * h) * D2R * .8, sea: 0, rays: 0, great: 0, extra: 1 });
  const all = [...hits, ...extra].sort((a, b) => a.t - b.t || a.h - b.h), n = hits.length;
  const lastT = n ? hits[n - 1].t : at(0), cold = envelope(list(W.cold).map(([b, v]) => [at(b), v])), faceT = list(W.face)[0] ? [at(W.face[0][0]), at(W.face[0][1])] : [lastT + 1, Math.min(P - 2, lastT + 12)];

  /* the ball's turning: from each contact to the next, eased, still at both ends */
  const turnTo = [], cum = [0]; for (let j = 0; j < n; j++){ const a = j ? angleOf(hits[j - 1].q, hits[j].q) : 0; cum[j] = (cum[j - 1] || 0) + a; turnTo.push(a); }
  const slerp = (a, b, s, out) => { let c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], g = 1; if (c < 0){ c = -c; g = -1; } let k0 = 1 - s, k1 = s; if (c < .99995){ const th = Math.acos(c), si = Math.sin(th); k0 = Math.sin((1 - s) * th) / si; k1 = Math.sin(s * th) / si; }
    let l = 0; for (let i = 0; i < 4; i++){ out[i] = a[i] * k0 + b[i] * k1 * g; l += out[i] * out[i]; } l = Math.sqrt(l); for (let i = 0; i < 4; i++) out[i] /= l; return out; };
  const prevHit = t => { let lo = 0, hi = n; while (lo < hi){ const m = (lo + hi) >> 1; if (hits[m].t <= t) lo = m + 1; else hi = m; } return lo - 1; };
  const wrap = t => t < 0 ? t : t % P;
  function q(t, out = [0, 0, 0, 1]){ const u = wrap(t), i = prevHit(u); if (!n){ for (let k = 0; k < 4; k++) out[k] = FACE[k]; return out; }
    if (i < 0) return t >= P ? slerp(FACE, hits[0].q, smooth(u / Math.max(.1, Math.min(2.2, hits[0].t - .1))), out) : slerp(hits[0].q, hits[0].q, 0, out);   // (a new lap: from the face, back to work)
    if (i === n - 1) return slerp(hits[i].q, FACE, smooth((u - faceT[0]) / (faceT[1] - faceT[0])), out);
    const a = hits[i], b = hits[i + 1], g = b.t - a.t, T = turnT(g), t0 = b.t - Math.min(STILL, g * .22) - T;
    return slerp(a.q, b.q, smooth((u - t0) / T), out); }
  function turned(t){ const u = wrap(t), i = prevHit(u); if (i < 0 || !n) return 0; if (i === n - 1) return cum[i] + angleOf(hits[i].q, FACE) * smooth((u - faceT[0]) / (faceT[1] - faceT[0]));
    const a = hits[i], b = hits[i + 1], g = b.t - a.t, T = turnT(g), t0 = b.t - Math.min(STILL, g * .22) - T; return cum[i] + turnTo[i + 1] * smooth((u - t0) / T); }

  /* the hammers. A stroke is as long as its wait (rhythm as height); steam drives it down, so it is faster than a
     fall; it stays a moment in the dent, then is drawn back. After its last blow it withdraws, one a bar. */
  const of = Array.from({ length: HAMMERS }, (_, h) => all.filter(b => b.h === h).map(b => b.t)), order = [2, 3, 0, 1, 4];
  const strokeFor = g => clamp(3.2 + 8.4 * g, 4.5, 19), DWELL = .055;
  const down = g => Math.min(.24, g * .42);
  function gap(h, t){
    const T = of[h], u = wrap(t); if (!T.length) return PARK; let i = -1; { let lo = 0, hi = T.length; while (lo < hi){ const m = (lo + hi) >> 1; if (T[m] <= u) lo = m + 1; else hi = m; } i = lo - 1; }
    const nx = T[i + 1], pv = i >= 0 ? T[i] : null;
    if (nx === undefined){ const w = lastT + 1.2 + order.indexOf(h) * 1.5, y = up(u - pv, 1.4, REST); return y + (PARK - REST) * smooth((u - Math.max(w, pv + 1.4)) / 2.2); }
    const g = pv === null ? 9 : nx - pv, S = strokeFor(g), f = down(g), x = (u - (nx - f)) / f;
    if (x > 0) return S * (1 - x * x * (.55 + .45 * x));                                                    // the stroke down: from rest, always faster
    if (pv === null) return t < P ? S : PARK + (S - PARK) * smooth(u / Math.max(.1, Math.min(2, nx - f)));                                                                             // (drawn back before the first note)
    if (g <= 1.6) return up(u - pv, g - f - DWELL, S);
    const wind = Math.min(1.2, g * .4); return up(u - pv, .8, REST) + (S - REST) * smooth((u - (nx - f - wind)) / wind);   // a long wait: rest, then the threat
  }
  const up = (x, T, S) => { const y = clamp((x - DWELL) / Math.max(.05, T)); return S * (1 - (1 - y) ** 2.6); };

  // the choir: every sung or blown note is a terrace of the wall
  const voiceN = { s: 0, a: 1, b: 2, h: 3, o: 4 };
  let choir = list(W.choir).map(([b, m, d, v, w]) => ({ t: at(b), end: at(b + d), row: clamp(Math.round(m) - ROW0, 0, ROWS - 1), v: v ?? .7, voice: voiceN[w] ?? 0 }));
  if (!choir.length){ let b = 0; const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }; for (const [nm, d, v] of Array.isArray(cues?.melody) ? cues.melody : []){ const m = /^([A-G])(#?)(\d)/.exec(nm || ''); if (m) choir.push({ t: at(b), end: at(b + d), row: clamp(PC[m[1]] + (m[2] ? 1 : 0) + 12 * (+m[3] + 1) - ROW0, 0, ROWS - 1), v: v ?? .8, voice: 0 }); b += d; } }
  choir.sort((a, b) => a.t - b.t);

  // the two stairs: a line of notes, folded onto the fourteen basins
  const fold = m => { let k = Math.round(m); while (k < STEP_TOP - STEPS + 1) k += 12; while (k > STEP_TOP) k -= 12; return STEP_TOP - k; };
  const wails = [W.falls1, W.falls2].map(l => list(l).map(([b, m, d]) => ({ t: at(b), end: at(b + d), step: Math.min(STEPS - 1, fold(m)) })));
  for (const [b, d] of list(W.falls)) for (const w of wails) for (let k = 0; k < STEPS; k++) w.push({ t: at(b + d * k / STEPS), end: at(b + d * (k + 1) / STEPS), step: k, run: 1 });
  for (const w of wails) w.sort((a, b) => a.t - b.t);
  if (!wails[0].length) for (const c of choir) wails[0].push({ t: c.t, end: c.end, step: fold(c.row + ROW0) });
  const rise = list(W.rise).map(([b, m]) => ({ t: at(b), step: Math.min(STEPS - 1, fold(m)) })).sort((a, b) => a.t - b.t);
  const pourB = Array.isArray(W.pour) && W.pour.every(Number.isFinite) ? W.pour : null;

  /* the heat: what the song says, plus what each blow puts in */
  const heatE = envelope(list(W.heat).length ? list(W.heat).map(([b, v]) => [at(b), v]) : [[0, .55], [P * .4, .9], [P * .8, .8], [P * .94, .1], [P, .05]]);
  const kick = t => { const u = wrap(t); let s = 0; for (let i = prevHit(u), k = 0; i >= 0 && k < 6; i--, k++) s = Math.max(s, hits[i].f * Math.exp(-(u - hits[i].t) / .42)); return s; };
  const tune = (Array.isArray(W.tune) ? W.tune.filter(Number.isFinite) : []).slice(0, 6).map(at); while (tune.length < 6) tune.push(P - 3 + tune.length * .3);

  const pT0 = pourB ? at(pourB[0]) : 0, pT1 = pourB ? at(pourB[0] + pourB[1]) : 0, flashes = list(W.flash).map(([b, d, f]) => [at(b), at(b + d), f]), beats = list(W.pulse).map(([b, v]) => [at(b), v]).sort((a, b) => a[0] - b[0]);
  const loudest = beats.reduce((m, b) => Math.max(m, b[1]), .01), eye = v => Math.sqrt(v / loudest), hasCold = list(W.cold).length > 0;     // (a drum far off is still a drum: its picture fades with the root of its loudness)
  // the stairs' own running-out: every time a line comes to one of the last basins, metal leaves the foot for the sow
  const spill = wails.map(w => { const o = []; for (const n of w) if (n.step >= STEPS - 5) o.push({ a: n.t + (STEPS - 1 - n.step) * .06, z: n.end + (STEPS - 1 - n.step) * .06, f: .45 + .55 * (n.step - STEPS + 6) / 5 }); return o; });
  const G = { P, at, beat, rollT, hits, all, wails, rise, spill, beats: beats.map(([t, v]) => ({ t, f: eye(v) })), drop: Number.isFinite(W.exit) ? at(W.exit) : P - 1.7, land: Number.isFinite(W.land) ? at(W.land) : -99, notes: choir, tune, lastT, q, turned, gap, kick, prevHit, wrap,
    first: hits[0]?.t ?? at(0),
    heat: t => heatE(Math.max(0, wrap(t))) * (t < P ? 1 : smooth(((t % P) - .15) / 1.9)),
    cold: t => hasCold ? cold(Math.max(0, wrap(t))) : smooth((wrap(t) - P * .82) / (P * .1)),
    /** last lap's moon, going out while the next lap's black shell comes up under it (0 on a first lap) */
    carry: t => t < P ? 0 : 1 - smooth(((t % P) - .1) / 1.5),
    pulse: t => { const u = wrap(t); let v = 0; for (let i = beats.length - 1, k = 0; i >= 0 && k < 4; i--){ const s = u - beats[i][0]; if (s < 0) continue; k++; v = Math.max(v, eye(beats[i][1]) * Math.min(1, s / .03) * Math.exp(-s / .4)); } return v; },
    /** THE POUR. The crucibles go over in the bar before it: the first metal passes the lip ON the beat, and runs down
        the stairs a basin at a time, to reach the foot as the bar ends */
    tilt: t => { if (!pourB) return 0; const u = wrap(t); return smooth((u - pT0 + 1.5 * beat) / (1.9 * beat)) * (1 - smooth((u - pT1 - .3) / 2.4)); },
    pourAt: s => pourB ? pT0 + (pT1 - pT0) * (.12 + .80 * s / (STEPS - 1)) : 1e9,
    /** the flash: every furnace on the wall thrown open on a great chord (song.world.flash), 0..1 */
    flash: (t, late = 0) => { const u = wrap(t) - late; let v = 0; for (const [a, z, f] of flashes){ if (u < a - .03 || u > z + 1.2) continue; v = Math.max(v, f * clamp((u - a + .03) / .05) * (.62 + .38 * Math.exp(-Math.max(0, u - a) / .35)) * (u > z ? Math.exp(-(u - z) / .28) : 1)); } return v; },
    /** before the first blow the furnaces are banked: a few embers behind their shutters */
    bank: t => clamp(1 - (t - (hits[0]?.t ?? at(0))) / .5) * (t < P ? 1 : 0),
    /** each crucible's stream: [head, tail] 0..1 down its fall */
    potHead: t => pourB ? clamp((wrap(t) - pT0) / Math.max(.05, G.pourAt(0) - pT0)) : 0, potTail: t => pourB ? clamp((wrap(t) - pT1 - .55) / .3) : 0,
    pour: t => { if (!pourB) return 0; const u = wrap(t); return u < pT0 ? 0 : 1 - smooth((u - pT1 - .4) / 1.6); } };
  if (key) cache.set(key, G);
  return G;
}

/** the choir at time t → table (ROWS × 24 bays × RGBA bytes): R how far its mouths stand open, G the glow they leave.
    A voice sings from its own bays: the leads right of the ball, the altos left, basses and horns outside them, the
    organ here and there, and the same again behind us (the wall is a ring). The tune has the most mouths and the
    hottest, from one side of the ball to the other: you can point at it as it climbs */
export const BAYS = 24;
const SECTOR = [[0, 1, 2, 3, 20, 21, 22, 23, 12, 13, 14], [18, 19, 5, 9, 10], [4, 19, 11, 12], [6, 17, 7, 16], [1, 5, 8, 11, 13, 16, 19, 23]], LOUD = [1, .56, .56, .50, .32];
/** how far each bay of each terrace is from the ball, 0 (right behind it) to 1 (behind us, at the top) */
const REACH = (() => { const o = new Float32Array(ROWS * BAYS), D = (r, b) => { const a = (b + .5) / BAYS * Math.PI * 2; return Math.hypot(Math.sin(a) * 160 - SUN.x, -2 + 3.2 * r - SUN.y, -62 - Math.cos(a) * 160 - SUN.z); }; let lo = 1e9, hi = 0; for (let r = 0; r < ROWS; r++) for (let b = 0; b < BAYS; b++){ const d = o[r * BAYS + b] = D(r, b); lo = Math.min(lo, d); hi = Math.max(hi, d); } for (let i = 0; i < o.length; i++) o[i] = (o[i] - lo) / (hi - lo); return o; })();
export function choirTable(G, t, out){
  out.fill(0); const u = G.wrap(t), N = G.notes, bank = G.bank(t), fl = G.flash(t) + G.flash(t, .45) + G.flash(t, .22);
  if (bank > 0) for (let i = 0; i < ROWS * BAYS; i++) out[i * 4] = 46 * bank;
  if (fl > 0) for (let r = 0; r < ROWS; r++){ const pc = (r + ROW0) % 12, k = pc === 4 || pc === 8 || pc === 11 ? 1 : .66; for (let b = 0; b < BAYS; b++){ const d = REACH[r * BAYS + b], v = G.flash(t, .42 * d) * (1 - .62 * d), j = (r * BAYS + b) * 4; if (v <= 0) continue; out[j] = 255 * Math.min(1, v * 1.5); out[j + 1] = 200 * v * v * k; out[j + 2] = 255 * v * k; } }   // (it leaves the ball and goes round the wall, weaker as it goes; E G# B, the chord's own terraces, hottest)
  for (let i = 0; i < N.length; i++){ const n = N[i]; if (n.t > u + .06) break; const since = u - n.end; if (since > 3) continue;
    const on = clamp((u - n.t + .06) / .06), off = since > -.04 ? Math.exp(-(since + .04) / .12) : 1, k = LOUD[n.voice], o = (n.voice ? k * (.45 + .55 * n.v) : 1) * on * off, g = (n.voice ? k * n.v : .75 + .25 * n.v) * on * (since > 0 ? Math.exp(-since / .8) : 1);
    for (const b of SECTOR[n.voice]){ const j = (n.row * BAYS + b) * 4; out[j] = Math.max(out[j], o * 255); out[j + 1] = Math.max(out[j + 1], g * 255); } }
  return out;
}
/** a stair at time t → per basin: [level 0..1, stream head 0..1, stream tail 0..1, glow] × STEPS. A line that steps
    down lets the metal over the lips between the two notes: it leaves early enough to land ON the note */
export function stairAt(G, w, t, out){
  out.fill(0); const u = G.wrap(t), L = G.wails[w] || [], pour = G.pour(t);
  for (let i = 0; i < L.length; i++){ const n = L[i]; if (n.t > u + .5) break; if (u - n.end > 4) continue;
    if (u >= n.t){ const s = n.step * 4, on = clamp((u - n.t) / .05), l = on * (u < n.end ? 1 : Math.exp(-(u - n.end) / .7)), g = on * (u < n.end ? 1 : Math.exp(-(u - n.end) / 2.1)); out[s] = Math.max(out[s], l); out[s + 3] = Math.max(out[s + 3], g); }
    const p = L[i - 1]; if (!p || p.step >= n.step || n.t - p.end > .3) continue;
    const m = n.step - p.step, T = Math.min(.42, Math.max(.1, (n.t - p.t) * .7)) , x = (u - (n.t - T)) / T * m, y = (u - n.t - .12) / T * m; if (x <= 0) continue;
    for (let k = 1; k < m; k++) if (x > k){ const s = (p.step + k) * 4 + 3; out[s] = Math.max(out[s], .9 * clamp((x - k) * 2) * Math.exp(-Math.max(0, u - n.t) / 1.8)); }        // (what ran through a basin stays in it a while)
    if (y >= m) continue;
    for (let k = 0; k < m; k++){ const s = (p.step + k) * 4, h = clamp(x - k), tl = clamp(y - k); if (h > tl){ out[s + 1] = Math.max(out[s + 1], h); out[s + 2] = tl; if (k) out[s + 3] = Math.max(out[s + 3], h * .8); } }
  }
  if (pour > 0) for (let s = 0; s < STEPS; s++){ const f = u - G.pourAt(s), nx = s < STEPS - 1 ? G.pourAt(s + 1) - G.pourAt(s) : .2; if (f < 0) continue;      // (the front: a basin fills, then runs over)
    const l = clamp(f / .07) * pour; out[s * 4] = Math.max(out[s * 4], l); out[s * 4 + 3] = Math.max(out[s * 4 + 3], l);
    const h = clamp(f / nx); if (pour > .5 && h >= out[s * 4 + 1]){ out[s * 4 + 1] = h; out[s * 4 + 2] = 0; } }
  return out;
}
/* ---- WHAT RUNS IN THE SAND ----------------------------------------------------------------------------------------
   One row of FLOW_N bins (a unit each) per runner, written fresh from the time every frame:
     slugsAt   a machine's own runner, by the way still to go to its pad: a slug for EVERY strike that is on its way, so
               one never changes places with the next; it is born at the foot of the stair (len) and arrives at 0 on the note
     sowAt     a side's trunk and gutters, by the way come from the foot of the stair: the pour's front, and a pulse for
               every line that comes down to the last basins
     tapAt     the moonlight's channel to the tap hole, by the way still to go: a front that comes in on the last chord, one
               packet that is there when the marble is, and then it runs dry from the far end in */
export const FLOW_N = 256, SLUG = 46, SOW_V = 33, TAP_V = 22;
const bump = (out, x, s, a) => { for (let i = Math.max(0, Math.floor(x - 3 * s)); i <= Math.min(FLOW_N - 1, Math.ceil(x + 3 * s)); i++){ const e = (i - x) / s; out[i] = Math.min(2, out[i] + a * Math.exp(-e * e)); } };
export function slugsAt(T, u, len, out, from = -1e9){ out.fill(0); let lo = 0, hi = T.length; while (lo < hi){ const q = (lo + hi) >> 1; if (T[q] > u - .12) hi = q; else lo = q + 1; }
  for (let i = lo; i < T.length; i++){ const d = (T[i] - u) * SLUG; if (d > len + 6) break; if (T[i] < from) continue; bump(out, Math.max(0, d), 1.7, (d < 0 ? 1 + (T[i] - u) / .12 : 1) * smooth((len - d) / 9)); } return out; }
export function sowAt(G, w, t, out){ out.fill(0); const u = G.wrap(t), h0 = u - G.pourAt(STEPS - 1);
  for (const s of G.spill[w] || []){ if (s.a > u) break; const h = (u - s.a) * SOW_V, b = Math.max(0, u - s.z) * SOW_V; if (b > FLOW_N) continue; for (let i = Math.max(0, Math.floor(b - 12)); i < Math.min(FLOW_N, h); i++) out[i] = Math.max(out[i], s.f * smooth((h - i) / 3.5) * (i < b ? Math.exp(-(b - i) / 5) : 1) * Math.exp(-i / 75)); }
  if (h0 > 0 && h0 < 14) for (let i = 0; i < Math.min(FLOW_N, h0 * SOW_V); i++){ const e = h0 * SOW_V - i; out[i] = Math.max(out[i], smooth(e / 2.5) * (.92 + .5 * Math.exp(-e / 5)) * (1 - smooth((e / SOW_V - 1.6) / 3.4))); }
  return out; }
export function tapAt(G, t, len, out){ out.fill(0); const u = G.wrap(t), in_ = u - (G.tune[5] + .2), dry = (u - G.drop) / Math.max(.2, G.P - G.drop - .35); if (in_ <= 0) return out;
  for (let i = 0; i < Math.min(FLOW_N, len + 1); i++){ const come = in_ * TAP_V - (len - i); out[i] = .55 * smooth(come / 5) * (1 - smooth((i - len * (1 - smooth(dry)) + 6 * smooth(dry)) / 6)); }
  const d = (G.drop - u) * TAP_V; if (d < len + 5 && d > -8) bump(out, Math.max(0, d), 2.6, d < 0 ? 1 + d / 8 : smooth((len - d) / 8)); return out; }
/** heat (0 cold iron … 1.2 white) → [r, g, b], the same ramp as the shaders' */
const ss = (a, b, x) => smooth((x - a) / (b - a));
export function heatRGB(T, out = [0, 0, 0]){ const k = .25 + 1.05 * T * T; out[0] = ss(.05, .5, T) * k; out[1] = (.05 * ss(.05, .5, T) + .79 * ss(.2, 1.12, T) ** 1.45) * k; out[2] = .62 * ss(.55, 1.32, T) ** 1.7 * k; return out; }
