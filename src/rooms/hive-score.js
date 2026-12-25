/* ============================================================
   THE HIVE's own score. PURE (no THREE, no DOM): the song's cues → everything the hive does, each a
   closed-form (or tabulated) function of songTime, so scrubbing backwards shows the same bee in the same place.

   THE WALL IS A KEYBOARD. A honeycomb is a hexagonal lattice, so it can be an isomorphic keyboard: one cell to the
   right is a semitone up, up-right is +4, up-left is +3 (4 − 3 = 1: it closes). A chromatic run is a row of touching
   cells, a turn is a wiggle between neighbours, an octave a short climb. 96 cells go round the drum = 8 octaves, so
   the seam closes too. Every pitch stands once in every row, 3.5 cells further left each row up.

     solveHive(cues, anchors?) → {
       P, at(beat), form, notes: [{ t, m, w, who, r, c }],   the line, a cell a note (a DP: near the last cell, and a
                                                              row target that climbs the wall over the song)
       cells: [{ r, c, idx, t: [], w: [], cap }],            the cells it visits and when
       cellState(k, tau, out)    → glow, honey, popAge       (one cell, at loop time tau)
       turn(t)                   the drum's angle: it turns to keep the live cell over the stage
       mood(t, out)              [sun, uv, garnet, crown, sleep, night]   the light, by the form
       bee(t, out)               the bumblebee: x y z yaw pitch roll wing(0..1) squash
       swarm: Float32Array, SW   the swarm's own path as a texture (two rows: x y z fly · spread giant 0 0)
       swat(t, out)              [angle, height, shock]      the swatter on the spine; angle 0 = flat on the comb
       swats: [{ t, y }], tune: [{ t, m, r, c }], bass(t), drip(t) }
   A song that has no `world` gets its melody as the line, a sunny day, and no swatter work.
   ============================================================ */
const PC = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export const midiOf = n => { const m = /^([A-G]#?)(-?\d)/.exec(n || ''); return m ? PC[m[1]] + 12 * (+m[2] + 1) : 60; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const quint = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const mix = (a, b, k) => a + (b - a) * k;

/* ---- the place (world units; everything solid outside the stage's walls) ---- */
export const HIVE = {
  R: 100, X: 0, Z: -6, COLS: 96, CYL: 15, ROWS: 52, FLOOR: -5.5, Y0: -1.5,   // the drum: 15 straight rows, then a skep's dome
  SPINE: [-33, -60], FACE: 3.3, FLAG: { x0: -40.5, x1: -69, y0: 8, y1: 104 },               // the spine, and the comb built out from it like a flag
  ARM: 19.5, HEAD: 5.6,                                                            // the swatter: handle, half the head
};
export const PITCH = 2 * Math.PI * HIVE.R / HIVE.COLS, DA = 2 * Math.PI / HIVE.COLS;
export const TOP_ROW = 17;                                                     // the line climbs this far
/** a row's height, radius, scale and lean (0 = upright wall): straight, then a sphere drawn conformally, so cells stay hexagons */
export function rowOf(r){
  const h = PITCH * .8660254;
  if (r <= HIVE.CYL) return { y: HIVE.Y0 + r * h, rad: HIVE.R, s: 1, lean: 0 };
  const psi = (r - HIVE.CYL) * h / HIVE.R, lat = 2 * Math.atan(Math.exp(psi)) - Math.PI / 2;
  return { y: HIVE.Y0 + HIVE.CYL * h + HIVE.R * Math.sin(lat), rad: HIVE.R * Math.cos(lat), s: Math.cos(lat), lean: lat };
}
/** the column of pitch m in row r (mod COLS), and its unwrapped angle in cells */
export const colOf = (m, r) => (((m - 48 - 4 * r) % HIVE.COLS) + HIVE.COLS) % HIVE.COLS;
export const cellAngle = (r, c) => (c + r / 2) * DA;
export const idxOf = (r, c) => r * HIVE.COLS + c;

/* ---- the line → cells: least travel, a row target that climbs ---- */
export function solvePath(notes, rows = TOP_ROW){
  const n = notes.length; if (!n) return;
  const t0 = notes[0].t, T = Math.max(1e-6, notes[n - 1].t - t0), K = rows + 1;
  let cost = new Float64Array(K).fill(0); const from = [];
  const tgt = i => 4.6 + (rows - 6) * (notes[i].t - t0) / T, pen = (i, r) => .035 * (r - tgt(i)) ** 2;
  for (let r = 0; r < K; r++) cost[r] = pen(0, r) * 4;
  for (let i = 1; i < n; i++){
    const next = new Float64Array(K), f = new Int16Array(K), dm = notes[i].m - notes[i - 1].m;
    for (let r = 0; r < K; r++){ let best = Infinity, at = 0;
      for (let q = Math.max(0, r - 5); q <= Math.min(K - 1, r + 5); q++){ const dx = dm - 3.5 * (r - q), d = Math.hypot(dx, (r - q) * .866), v = cost[q] + .12 * d + 1.1 * Math.max(0, d - 1.01) + (r !== q ? .06 : 0); if (v < best){ best = v; at = q; } }
      next[r] = best + pen(i, r); f[r] = at; }
    cost = next; from.push(f);
  }
  let r = 0; for (let q = 1; q < K; q++) if (cost[q] < cost[r]) r = q;
  for (let i = n - 1; i >= 0; i--){ notes[i].r = r; notes[i].c = colOf(notes[i].m, r); if (i) r = from[i - 1][r]; }
}
/** two cells next to each other (or the same) */
export function touching(a, b){ const d = Math.hypot((b.m - a.m) - 3.5 * (b.r - a.r), (b.r - a.r) * .866); return d < 1.02; }

const table = (pts, ease = smooth) => {                                    // [[t, …values]] → a fn of t, eased between its points
  const n = pts[0].length - 1;
  return (t, out) => { let i = 0; while (i < pts.length - 1 && pts[i + 1][0] <= t) i++; const a = pts[i], b = pts[Math.min(i + 1, pts.length - 1)], k = b === a || t <= a[0] ? 0 : ease((t - a[0]) / (b[0] - a[0] || 1)); for (let j = 0; j < n; j++) out[j] = mix(a[j + 1], b[j + 1], k); return out; };
};
export const SW = 2048, SWH = 4;                                            // the swarm's texture: 2 × 2048 samples, two rows each
const HZ = 120;

export function solveHive(cues, anchors = []){
  const beat = cues?.beat > 0 ? cues.beat : .5, rollT = cues?.rollT ?? 2.6, W = cues?.world || {}, F = W.form || null;
  const mel = Array.isArray(cues?.melody) ? cues.melody : [];
  const loopBeats = cues?.loopBeats > 0 ? cues.loopBeats : mel.reduce((s, n) => s + n[1], 0) || 32;
  const P = cues?.P > 0 ? cues.P : rollT + loopBeats * beat + 1.2, at = b => rollT + b * beat;
  const tauOf = t => t < 0 ? t : t % P;

  // ---- the line
  let line = Array.isArray(W.line) ? W.line.filter(e => Array.isArray(e) && Number.isFinite(e[0]) && typeof e[1] === 'string') : null;
  if (!line?.length){ let b = 0; line = mel.map(([n, d, v]) => { const e = [b, n, 'belt', v ?? .8]; b += d; return e; }); }
  const notes = line.map(([b, n, who, w]) => ({ t: at(b), b, m: midiOf(n), who: who || 'belt', w: clamp(w ?? .8), r: 0, c: 0 })).sort((a, b) => a.t - b.t);
  solvePath(notes);
  const byIdx = new Map();
  for (const e of notes){ const idx = idxOf(e.r, e.c); let k = byIdx.get(idx); if (!k) byIdx.set(idx, k = { r: e.r, c: e.c, idx, t: [], w: [] }); k.t.push(e.t); k.w.push(e.w); }
  const cells = [...byIdx.values()], tEmpty = P - .75;                       // (the honey runs out in the breath: the next lap starts with a shut hive)
  function cellState(k, tau, out){
    let i = -1; const T = k.t; { let lo = 0, hi = T.length; while (lo < hi){ const m = (lo + hi) >> 1; if (T[m] <= tau) lo = m + 1; else hi = m; } i = lo - 1; }
    if (i < 0){ out[0] = 0; out[1] = 0; out[2] = -1; return out; }
    const dt = tau - T[i], w = k.w[i]; let g = w * Math.exp(-dt / .3); if (i > 0) g = Math.max(g, k.w[i - 1] * Math.exp(-(tau - T[i - 1]) / .3));
    const fill = n => 1 - .62 * .72 ** n, h = mix(i ? fill(i) : 0, fill(i + 1), 1 - Math.exp(-dt / .06) * Math.cos(dt * 24));
    const gone = 1 - smooth((tau - tEmpty) / .6);
    out[0] = g * gone; out[1] = clamp(h, 0, 1.08) * gone; out[2] = tau - T[0]; return out;
  }

  // ---- the drum turns: the path's own angle, smoothed; what is left over at the seam is turned off while nobody plays
  const N = Math.ceil(P * 20) + 1, ang = new Float64Array(N + 1);
  { const raw = new Float64Array(N + 1); let i = -1; for (let j = 0; j <= N; j++){ while (i + 1 < notes.length && notes[i + 1].t <= j / 20) i++; const e = notes[Math.max(0, i)]; raw[j] = e ? -(e.m - 48 - 3.5 * e.r) * DA : 0; }
    let v = raw; for (let pass = 0; pass < 3; pass++){ const o = new Float64Array(N + 1), H = 44; let s = 0; const g = k => v[clamp(k, 0, N)]; for (let k = -H; k <= H; k++) s += g(k); for (let j = 0; j <= N; j++){ o[j] = s / (2 * H + 1); s += g(j + H + 1) - g(j - H); } v = o; }
    const full = Math.PI * 2, d = v[N] - v[0], left = Math.round(d / full) * full - d, a = notes.length ? notes[notes.length - 1].t : 0, b = notes.length ? notes[0].t : 0, span = Math.max(1, P - a + b);
    for (let j = 0; j <= N; j++){ const t = j / 20; ang[j] = v[j] + (t > a ? left * smooth((t - a) / span) : t < b ? left * (smooth((P - a + t) / span) - 1) : 0); } }
  const turn = t => { const x = clamp(tauOf(t), 0, P) * 20, i = Math.min(N - 1, Math.floor(x)); return mix(ang[i], ang[i + 1], x - i); };

  // ---- the light, by the form: [sun, ultraviolet, garnet, crown, asleep]
  const f = F ? (k, d = 0) => at(F[k]) + d * beat : null;
  const moodT = table(F ? [[0, .13, .12, .25, .95, 1], [f('WAKE', -1), .15, .1, .25, .95, 1], [f('WAKE', 1), .5, 0, .1, 1, 0], [f('FLIGHT'), .82, 0, 0, .9, 0], [f('FLIGHT_D'), .9, 0, .05, .8, 0], [f('BUZZ'), .9, 0, .15, .7, 0], [f('BUZZ_D'), .85, 0, .6, .5, 0],
    [f('CLIMB', -.5), .8, 0, .85, .45, 0], [f('CLIMB', 1), 1, 0, .1, .9, 0], [f('LAND'), .85, 0, 0, .9, 0], [f('LAND', 9), .4, .9, 0, .8, 0], [f('HUM', -1), .34, 1, 0, .75, 0], [f('SWAT', -.05), .3, 1, 0, .7, 0], [f('SWAT', .02), 1.5, 0, .2, 1.3, 0], [f('SWAT', .8), .42, 0, .35, .6, 0],
    [f('FLEE'), .45, 0, .3, .7, 0], [f('RECAP'), .9, 0, 0, .9, 0], [f('RECAP_D'), .95, 0, .1, .9, 0], [f('HIGH'), 1.1, 0, .05, 1, 0], [f('HIGH', 16), 1.22, 0, .1, 1.1, 0], [f('FALL', -.05), 1.25, 0, .25, 1, 0], [f('FALL', .02), 1.6, 0, .6, 1.4, 0], [f('FALL', 2), .8, 0, .8, .7, 0],
    [f('TAUNT'), .5, .05, .8, .55, 0], [f('FLICK', -.4), .55, .05, .9, .5, 0], [f('FLICK'), .24, .22, .3, .6, 0], [f('TOP', -.1), .5, .1, .2, .8, 0], [f('TOP'), 1.45, 0, 0, 1.3, 0], [f('CHORD', -.1), .9, 0, 0, 1, 0], [f('CHORD'), 1.6, 0, 0, 1.4, 0], [f('LAST', 1), .95, 0, .15, 1, 0], [f('LAST', 5), .5, .1, .5, .9, 0], [at(loopBeats) + .7, .13, .12, .25, .95, 1], [P, .13, .12, .25, .95, 1]]
    : [[0, .85, 0, .1, .9, 0], [P, .85, 0, .1, .9, 0]]);
  const mood = (t, out) => moodT(clamp(tauOf(t), 0, P), out);

  // ---- the swatter: it hinges on the spine; 0 = flat on the comb. Creeps back, swings, lands exactly on the beat
  const beats = F?.swats?.length === 3 ? F.swats : [], SY = [19, 55, 40], swats = beats.map((b, i) => ({ t: at(b), y: SY[i] }));
  const REST = 1.75, BACK = 2.05, SWING = .26;                                // radians from flat, s
  function swat(t, out){
    const x = clamp(tauOf(t), 0, P); let a = REST, y = SY[0], shock = 0;
    for (let i = 0; i < swats.length; i++){ const s = swats[i], prev = swats[i - 1], nextT = swats[i + 1]?.t ?? Infinity;
      if (i && x > prev.t + 2.2){ const k = smooth((x - prev.t - 2.2) / Math.max(.5, Math.min(12, s.t - 1.2 - prev.t - 2.2))); y = mix(prev.y, s.y, k); }   // (the carriage climbs after her)
      const creep = Math.min(3.2, (s.t - (prev ? prev.t + 1.9 : 0)) * .4);
      if (x > s.t - creep && x <= s.t){ y = s.y; const u = (x - (s.t - creep)) / (creep - SWING); a = x < s.t - SWING ? mix(REST, BACK, smooth(u)) : BACK * (1 - ((x - s.t + SWING) / SWING) ** 2.2); }
      if (x > s.t){ const d = x - s.t, hold = i === 2 ? 99 : 1.35; y = i === swats.length - 1 || x < s.t + 2.2 ? s.y : y; a = d < hold ? .13 * Math.exp(-d * 9) * Math.abs(Math.sin(d * 21)) : REST * smooth((d - hold) / .8); shock = Math.exp(-d * 5); if (x < nextT) { if (d > 2.2 && nextT < Infinity){ const k = smooth((x - s.t - 2.2) / Math.max(.5, Math.min(12, nextT - 1.2 - s.t - 2.2))); y = mix(s.y, swats[i + 1].y, k); } } }
    }
    out[0] = Math.max(0, a); out[1] = y; out[2] = shock; return out;
  }

  // ---- the bumblebee: keyframes [t, x, y, z] she hovers at, dashes between, the tune's own wiggle on top
  const spot = new Map(anchors.filter(a => a?.box).map(a => [a.key, { x: a.x, z: a.z, y: a.box[3], w: a.w || 8, yaw: a.yaw || 0 }]));
  const home = { x: 0, y: 20, z: 6 }, S = HIVE.SPINE, headX = S[0] - HIVE.ARM, zF = S[1] + HIVE.FACE;
  const over = who => { const s = spot.get(who); return s ? { x: s.x, y: s.y + 3.4, z: s.z + 1.5, w: s.w, yaw: s.yaw } : { ...home, w: 14, yaw: 0 }; };
  const K = [];                                                              // { t (arrives), x y z, w (how far the pitch walks her), dash (s), wing, face }
  const put = (t, p, o = {}) => K.push({ t, x: p.x, y: p.y, z: p.z, w: p.w ?? 0, yaw: p.yaw || 0, dash: .4, wing: 1, face: 0, ...o });
  const perch = { x: headX + .5, y: SY[0] + HIVE.HEAD * .866 + 2.1, z: zF + 1 }, nest = { x: headX + 1, y: SY[0] - .5, z: zF };
  if (F){
    const bars = []; { let last = null; for (let b = 0; b < loopBeats; b += 2){ const n = {}; for (const e of notes) if (e.b >= b && e.b < b + 2) n[e.who] = (n[e.who] || 0) + 1; const o = Object.entries(n).sort((p, q) => q[1] - p[1] || (p[0] === last ? 1 : -1)); if (!o.length){ bars.push(null); continue; } let k = o[0][0]; if (k === last && o[1] && o[1][1] >= o[0][1] - 1) k = o[1][0]; bars.push(k); last = k; } }
    const inBars = (b0, b1, o) => { for (let b = b0; b < b1; b += 2){ const w = bars[b / 2]; if (w) put(at(b), over(w), { dash: Math.min(.42, 2 * beat), ...o }); } };
    put(-9, nest, { wing: 0, face: 2 }); put(at(F.WAKE - 1), nest, { wing: 0, face: 2 });
    { const n = K.length; inBars(F.WAKE, F.BUZZ); if (K[n]){ K[n].t += .35; K[n].dash = .7; } }   // (woken: she needs a moment)
    for (let b = F.BUZZ, i = 0; b < F.CLIMB; b += 4, i++) put(at(b), { x: [-7, 8, -3, 5][i % 4], y: 17 + (i % 3) * 2.5, z: 2, w: 3 }, { rage: b >= F.BUZZ_D ? 1 : .6, dash: .4 });
    inBars(F.CLIMB, F.CLIMB + 8); put(at(F.CLIMB + 10), { x: -12, y: 30, z: -14 }, { dash: .6 });
    put(at(F.LAND), { x: nest.x + 7, y: nest.y + 5, z: nest.z + 9, w: 3 }, { dash: 1 }); put(at(F.LAND + 6), { x: nest.x + 2, y: nest.y + 1.5, z: nest.z + 4, w: 1 }, { dash: 1 }); put(at(F.LAND + 8), nest, { wing: .35, face: 2, dash: .5 });
    put(at(F.LAND + 11), nest, { wing: 0, face: 2 });
    put(at(F.SWAT) - .15, nest, { wing: 0, face: 2 }); put(at(F.SWAT) - .01, { x: nest.x + 1, y: nest.y + 13, z: nest.z + 3 }, { dash: .13 }); put(at(F.SWAT) + .25, { x: nest.x - 14, y: nest.y + 34, z: nest.z + 1 }, { dash: .24 });
    put(at(F.SWAT) + .72, { x: nest.x + 1, y: nest.y + 26, z: nest.z + 5 }, { dash: .2 }); put(at(F.SWAT + 2.7), perch, { dash: .16, wing: .5, face: 1, sit: 1 });   // (she lands on the swatter's own frame: "bzz?")
    put(at(F.FLEE) - .1, perch, { wing: 1, face: 1, sit: 1 });
    put(at(F.FLEE + 6), { x: -18, y: 34, z: -22 }, { dash: 1.9 });
    inBars(F.RECAP, F.HIGH);
    for (let b = F.HIGH, i = 0; b < F.FALL - 2; b += 4, i++){ const q = i * 1.25; put(at(b), { x: 4 + 17 * Math.sin(q), y: 24 + 4 * i, z: -14 + 13 * Math.cos(q), w: 4 }, { dash: 4 * beat }); }
    put(at(F.FALL) - .12, { x: headX + 5, y: SY[1], z: zF + 3 }, { dash: .7 }); put(at(F.FALL) - .005, { x: headX + 4, y: SY[1] - 11, z: zF + 8 }, { dash: .12 });
    for (let i = 1; i <= 4; i++) put(at(F.FALL + 2 * i), { x: 22 * Math.cos(2.6 - i * 1.5), y: [44, 32, 20, 9, 11][i - 1], z: -2 + 20 * Math.sin(2.6 - i * 1.5), w: 2 }, { dash: 2 * beat });
    for (let i = 1; i < 5; i++) put(at(F.TAUNT + 2 * i - .5), { x: [5, -5, 4, 0][i - 1], y: [10, 12.5, 9.5, 11][i - 1], z: [22, 24, 26, 27][i - 1], w: 1.5 }, { dash: .3, face: 1 });
    put(at(F.FLICK + 1), { x: 2, y: 6, z: 22, w: 1 }, { dash: .4 }); put(at(F.FLICK + 6.4), { x: headX + 6, y: SY[2] + 9, z: zF + 7 }, { dash: 5 * beat }); put(at(F.TOP), { x: headX + 1, y: SY[2], z: zF }, { dash: .3, face: 2, wing: .6 });
    put(at(F.CHORD) - .13, { x: headX + 1, y: SY[2], z: zF }, { face: 2, wing: .6 }); put(at(F.CHORD) - .01, { x: headX - 2, y: SY[2] - 12, z: zF + 4 }, { dash: .12 }); put(at(F.CHORD) + .4, { x: -14, y: 21, z: -26 }, { dash: .38 });
    put(at(F.LAST + 2), { x: -7, y: 23, z: -7 }, { dash: 1.2, face: 1 }); put(at(F.away) - .3, { x: -6, y: 23.5, z: -6 }, { face: 1 });
    put(at(F.away + 6), { x: 0, y: 150, z: HIVE.Z }, { dash: 6 * beat + .2 }); put(P + 9, { x: 0, y: 190, z: HIVE.Z });
  } else { const T = Math.max(1, Math.floor(P / 2)); for (let i = 0; i <= T; i++) put(i * P / T, { x: 20 * Math.sin(i / T * Math.PI * 6), y: 23 + 4 * Math.sin(i / T * Math.PI * 4), z: -4 + 14 * Math.cos(i / T * Math.PI * 6), w: 3 }, { dash: P / T }); }
  // the tune's own shape (a smooth curve through its notes), for the wiggle
  const M = Math.ceil(P * HZ) + 1, wig = new Float32Array(M + 1), dens = new Float32Array(M + 1);
  { let i = 0; let mean = notes[0]?.m ?? 60; for (let j = 0; j <= M; j++){ const t = j / HZ; while (i < notes.length - 1 && notes[i + 1].t <= t) i++; const a = notes[i], b = notes[i + 1] || a; if (!a){ continue; } const gap = b.t - a.t, k = gap > 0 && t > a.t ? smooth((t - a.t) / gap) : 0, m = mix(a.m, b.m, gap < .3 ? k : 0); mean += (m - mean) * .012; wig[j] = m - mean; dens[j] = t >= a.t - .05 && t < a.t + .3 ? 1 : 0; } }
  const B = new Float32Array((M + 1) * 8);
  { let i = 0; const q = [0, 0, 0]; let head = 0, py = 0;
    for (let j = 0; j <= M; j++){ const t = j / HZ; while (i < K.length - 1 && K[i + 1].t <= t) i++;
      const a = K[i], b = K[i + 1] || a, d = Math.min(b.dash, Math.max(1e-3, b.t - a.t)), k = b === a ? 0 : quint((t - (b.t - d)) / d), hop = b === a ? 0 : Math.min(7, .16 * Math.hypot(b.x - a.x, b.z - a.z)) * 4 * k * (1 - k) * (b.dash > 1 ? .2 : 1);
      const w = mix(a.w, b.w, k), yaw = mix(a.yaw, b.yaw, k), awake = mix(a.wing, b.wing, k), sit = Math.max(a.wing < .2 ? 1 - k : 0, b.wing < .2 ? k : 0, a.sit ? 1 - k : 0, b.sit ? k : 0), wg = clamp(wig[j] * .11, -1, 1) * w * .5, rage = mix(a.rage || 0, b.rage || 0, k), z6 = Math.sin(t / beat * Math.PI * 4) * rage;
      const bob = (1 - sit) * awake;
      q[0] = mix(a.x, b.x, k) + (wg * Math.cos(yaw) + .25 * Math.sin(t * 7.1) + z6 * 1.1) * bob; q[1] = mix(a.y, b.y, k) + hop + (.10 * wig[j] * (w ? 1 : 0) + .3 * Math.sin(t * 5.3) + .35 * z6) * bob; q[2] = mix(a.z, b.z, k) + (-wg * Math.sin(yaw) + .3 * Math.sin(t * 6.1 + 1)) * bob;
      const o = j * 8, dx = b.x - a.x, dz = b.z - a.z, go = 4 * k * (1 - k), face = k < .5 ? a.face : b.face;
      const want = go > .12 && Math.hypot(dx, dz) > 2 ? Math.atan2(dx, dz) : face === 2 ? Math.PI : face === 1 ? .15 * Math.sin(t * 2.2) : .7 * Math.sin(t * 1.3 + i) + .3 * clamp(wig[j] * .3, -1, 1);   // (yaw 0 = nose to the audience)
      if (!j) head = want; let e = want - head; e -= Math.round(e / (2 * Math.PI)) * 2 * Math.PI; head += e * (go > .12 ? .16 : .07);
      B[o] = q[0]; B[o + 1] = q[1]; B[o + 2] = q[2]; B[o + 3] = head; B[o + 4] = (face === 2 ? -1.35 : a.sit && k < .5 ? .05 : .12) * (1 - go) + .45 * go; B[o + 5] = clamp(-e * 1.4, -.7, .7); B[o + 6] = awake * Math.max(.0, 1); B[o + 7] = 1 + (sit > .9 ? .05 * Math.sin(t * (F && t < at(F.WAKE) ? 2 * Math.PI / (4 * beat) : 9)) : 0) - .22 * go * (Math.hypot(dx, b.y - a.y, dz) / Math.max(.1, d) > 40 ? 1 : 0); py = q[1]; }
    void py;
    // pitch follows eased (no snaps: it is drawn)
    for (const c of [4, 5]) for (let pass = 0; pass < 2; pass++){ let v = B[c]; for (let j = 0; j <= M; j++){ v += (B[j * 8 + c] - v) * .12; B[j * 8 + c] = v; } } }
  const bee = (t, out) => { const x = clamp(tauOf(t), 0, P) * HZ, i = Math.min(M - 1, Math.floor(x)), k = x - i; for (let c = 0; c < 8; c++) out[c] = mix(B[i * 8 + c], B[i * 8 + 8 + c], k); return out; };

  // ---- the swarm: her path, late and lofted; how many are up, how wide, and when it plays at being a giant
  const swarm = new Float32Array(SW * SWH * 4), nS = SW * 2;
  const fly = table(F ? [[0, 0, 7, 0], [f('WAKE', 2), 0, 7, 0], [f('FLIGHT', 8), .25, 8, 0], [f('BUZZ'), .5, 9, 0], [f('BUZZ', 1), .55, 5, 0], [f('BUZZ', 8), .6, 8, 0], [f('BUZZ_D'), .7, 5, 0], [f('BUZZ_D', 14), .8, 12, 0], [f('CLIMB'), .8, 8, 0], [f('LAND'), .8, 9, 0], [f('LAND', 9), .0, 9, 0], [f('SWAT'), 0, 8, 0], [f('SWAT', .3), .0, 14, 0], [f('FLEE', 1), .5, 12, 0], [f('RECAP'), .9, 8, 0], [f('RECAP_D'), .95, 9, 0],
    [f('HIGH', 2), 1, 10, 0], [f('HIGH', 9), 1, 9, 1], [f('FALL', -.02), 1, 9, 1], [f('FALL', 1.4), 1, 26, 0], [f('TAUNT'), .9, 11, 0], [f('TAUNT', 7), .9, 6, 0], [f('FLICK', 2), .95, 5, 0], [f('TOP'), 1, 8, 0], [f('CHORD', 2), 1, 20, 0], [f('LAST', 3), .6, 14, 0], [f('LAST', 7), 0, 10, 0], [P, 0, 7, 0]] : [[0, .8, 9, 0], [P, .8, 9, 0]]);
  { const o = [0, 0, 0], q = new Float64Array(3), b = new Float32Array(8); let sx = 0, sy = 0, sz = 0;
    for (let i = 0; i < nS; i++){ const t = i / (nS - 1) * P; bee(t, b); fly(t, o);
      const tx = b[0] * .9, ty = Math.max(13, b[1] + 4), tz = Math.min(8, b[2] - 9); if (!i){ sx = tx; sy = ty; sz = tz; } const e = 1 - Math.exp(-(P / nS) / .16); sx += (tx - sx) * e; sy += (ty - sy) * e; sz += (tz - sz) * e; q[0] = sx; q[1] = sy; q[2] = sz;
      const row = Math.floor(i / SW), x = i % SW, u = (row * SW + x) * 4, v = ((row + 2) * SW + x) * 4; swarm[u] = q[0]; swarm[u + 1] = q[1]; swarm[u + 2] = q[2]; swarm[u + 3] = o[0]; swarm[v] = o[1]; swarm[v + 1] = o[2]; swarm[v + 2] = 0; swarm[v + 3] = 1; } }

  /** the giant the swarm plays at: [x, y, z, yaw, how much it is one] (it looms over the band, then the swatter finds it) */
  const gT = table(F ? [[0, 0, 46, -44, .2], [f('HIGH', 8), 0, 46, -44, .2], [f('HIGH', 15), 3, 49, -42, -.15], [f('FALL', -4.5), 1, 50, -42, .1], [f('FALL', -.4), -40, SY[1] + .5, -41, .75], [P, -40, SY[1] + .5, -41, .75]] : [[0, 0, 46, -44, 0], [P, 0, 46, -44, 0]]);
  const giant = (t, out) => gT(clamp(tauOf(t), 0, P), out);

  // ---- the marble's tune: six notes, six slow blooms on the wall
  const tune = []; if (F?.tune){ let b = 0; for (const [n, d] of mel){ if (b >= F.tune[0] - 1e-6 && b < F.tune[1] - 1e-6 && d >= .5) tune.push({ t: at(b), m: midiOf(n) }); b += d; } }
  // the honey falls on the bass: each note a bulge that slides down the rope
  const low = (Array.isArray(W.bass) ? W.bass : (cues?.drums?.kick || []).map(h => Array.isArray(h) ? [h[0], 0, h[1] ?? .8] : [h, 0, .8])).filter(e => Number.isFinite(e?.[0])).map(e => ({ t: at(e[0]), w: clamp(e[2] ?? .8) })).sort((a, b) => a.t - b.t);
  /** the last n bass notes at t → out[2k] = age, out[2k + 1] = weight (age 99: none) */
  const bass = (t, out, n = 6) => { const x = tauOf(t); let lo = 0, hi = low.length; while (lo < hi){ const m = (lo + hi) >> 1; if (low[m].t <= x) lo = m + 1; else hi = m; } for (let k = 0; k < n; k++){ const e = low[lo - 1 - k]; out[k * 2] = e ? x - e.t : 99; out[k * 2 + 1] = e ? e.w : 0; } return out; };
  return { P, beat, rollT, at, tauOf, form: F, notes, cells, cellState, turn, mood, bee, swarm, swat, swats, tune, bass, giant, SY, nest };
}
