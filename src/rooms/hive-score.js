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
       cellState(k, tau, out)    → glow, honey, popAge, fresh   (one cell, at loop time tau; the first two swats empty the wall)
       turn(t)                   the drum's angle: it turns to keep the live cell over the stage
       mood(t, out)              [sun, uv, garnet, crown, sleep, night]   the light, by the form
       bee(t, out)               the bumblebee: x y z yaw pitch roll wing(0..1) squash
       swarm: Float32Array, SW   the swarm's own path as a texture (two rows: x y z fly · spread giant 0 0)
       tint(t, out)              [r g b, sun patch, dusk]    the colour of the hour, section by section
       spill: [{ idx, t, h }]    honey that a loud note spills into the empty cells below it
       guest(t, out)             a small bee, at the drain when the marble has gone through it
       giant(t, out)             x y z yaw size rear wings   the one bee they all play at
       rings: [{ t, p, k }]      light that runs round the wall: the blows, the three steps of HIGH, the first of the last bangs
       lead(t, key), hero(t, out), flash(t)                  who has the line; the gold marble's own light; the floor on a bang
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
export const OUT = 184;                                                       // above this nobody is in the hive any more
export const TUNE_AT = [.20, 12];                                               // where the marble's tune blooms: the angle of its first note round the wall, its row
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

/* ---- the line → cells: least travel, a row target that climbs, and rises and falls inside every phrase; solved four bars
   at a time, because a cell that is already full costs a little more than a fresh one (so the song FILLS the wall) ---- */
export function solvePath(notes, rows = TOP_ROW, PH = 32){
  const n = notes.length; if (!n) return;
  const t0 = notes[0].t, T = Math.max(1e-6, notes[n - 1].t - t0), K = rows + 1, full = new Map(), id = (i, r) => (notes[i].m - 48) * 64 + r;
  const tgt = i => Math.max(1, Math.min(rows - .5, 3.6 + (rows - 6.5) * (notes[i].t - t0) / T + 2.0 * Math.sin((i % (2 * PH)) / (2 * PH) * 2 * Math.PI) + 2.2 * ((notes[i].w ?? .8) - .6)));
  const pen = (i, r) => .035 * (r - tgt(i)) ** 2 + .16 * Math.min(4, full.get(id(i, r)) || 0);
  let last = -1;                                                             // the row the phrase before left off in
  for (let a = 0; a < n; a += PH){
    const b = Math.min(n, a + PH), from = []; let cost = new Float64Array(K);
    const step = (i, r, q) => { const dm = notes[i].m - notes[i - 1].m, dx = dm - 3.5 * (r - q), d = Math.hypot(dx, (r - q) * .866); return .12 * d + 1.1 * Math.max(0, d - 1.01) + (r !== q ? .06 : 0); };
    for (let r = 0; r < K; r++) cost[r] = pen(a, r) + (last < 0 ? 3 * pen(a, r) : Math.abs(r - last) > 5 ? 1e6 : step(a, r, last));
    for (let i = a + 1; i < b; i++){ const next = new Float64Array(K), f = new Int16Array(K);
      for (let r = 0; r < K; r++){ let best = Infinity, at = 0; for (let q = Math.max(0, r - 5); q <= Math.min(K - 1, r + 5); q++){ const v = cost[q] + step(i, r, q); if (v < best){ best = v; at = q; } } next[r] = best + pen(i, r); f[r] = at; }
      cost = next; from.push(f); }
    let r = 0; for (let q = 1; q < K; q++) if (cost[q] < cost[r]) r = q; last = r;
    for (let i = b - 1; i >= a; i--){ notes[i].r = r; notes[i].c = colOf(notes[i].m, r); if (i > a) r = from[i - a - 1][r]; }
    for (let i = a; i < b; i++){ const k = id(i, notes[i].r); full.set(k, (full.get(k) || 0) + .5); }
  }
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
  const f = F ? (k, d = 0) => at(F[k]) + d * beat : null, tFlick = F ? [f('FLICK') - 1e-6, f('TOP') - 1e-6] : [1e9, 1e9];
  const blows = (F?.swats?.length === 3 ? F.swats.slice(0, 2) : []).map(at);   // (the third comes when there is no time to fill it again)
  const ring = d => .75 * Math.exp(-d / .07) + .25 * Math.exp(-d / .35);     // (a sixteenth is .089 s: each has to be seen alone)
  /** the last flick does not fade: its cells stay lit behind the run, a comet, until the bang */
  const tail = (t, tau) => t >= tFlick[0] && t < tFlick[1] ? .34 * (tau < tFlick[1] ? 1 : Math.exp(-(tau - tFlick[1]) / .3)) : 0;
  const lastOf = (T, tau) => { let lo = 0, hi = T.length; while (lo < hi){ const m = (lo + hi) >> 1; if (T[m] <= tau) lo = m + 1; else hi = m; } return lo - 1; };
  /** a blow empties the wall: the ring of it runs out from the swatter, and as it passes a cell its honey falls to a seventh; what comes
      after fills it again. k.drain: when it passes this cell · up(i, dt): how far strike i, the n-th since then, has filled it */
  function level(k, tau, up){
    const D = k.drain || []; let e = 0; while (e < D.length && D[e] <= tau) e++;
    const first = e ? lastOf(k.t, D[e - 1]) + 1 : 0, i = lastOf(k.t, tau), h = i >= first ? up(i, i - first, tau - k.t[i]) : 0;
    if (!e) return h; return Math.max(h, level({ ...k, drain: D.slice(0, e - 1) }, D[e - 1], up) * (1 - .86 * smooth((tau - D[e - 1]) / .4)));
  }
  const fill = n => 1 - .58 * .66 ** n, upCell = (i, n, dt) => mix(n ? fill(n - 1) : 0, fill(n), 1 - Math.exp(-dt / .06) * Math.cos(dt * 24));
  function cellState(k, tau, out){
    const i = lastOf(k.t, tau);
    if (i < 0){ out[0] = 0; out[1] = 0; out[2] = -1; out[3] = 0; return out; }
    const dt = tau - k.t[i], w = k.w[i]; let g = Math.max(w * ring(dt), tail(k.t[i], tau)); if (i > 0) g = Math.max(g, k.w[i - 1] * ring(tau - k.t[i - 1]));
    const gone = 1 - smooth((tau - tEmpty) / .6), fr = tail(k.t[i], tau) > .3 ? 1 : Math.exp(-dt / 1.7);
    out[0] = g * gone; out[1] = clamp(level(k, tau, upCell), 0, 1.08) * gone; out[2] = tau - k.t[0]; out[3] = fr; return out;
  }

  // ---- and what a note spills: honey runs down the comb from the cell that was struck into the next shut cell under it, so every
  // time a note comes back its drip is a cell longer (each its own closed form of the time). After a blow they are empty again
  const spill = [], bySpill = new Map(); { let era = 0, spilt = new Set(); for (const e of notes){ while (era < blows.length && e.t >= blows[era]){ era++; spilt = new Set(); }
    for (let n = e.w > .8 ? 3 : e.w > .55 ? 2 : e.w > .3 ? 1 : 0; n > 0; n--)
      for (let d = 1, r = e.r - 1, c = e.c; d < 12 && r >= 0; d++, c += d % 2 ? 0 : 1, r--){ const cc = (c + (n > 2 ? HIVE.COLS - 1 : n - 1)) % HIVE.COLS, idx = idxOf(r, cc); if (byIdx.has(idx) || spilt.has(idx)) continue; spilt.add(idx);
        let k = bySpill.get(idx); if (!k){ bySpill.set(idx, k = { r, c: cc, idx, t: [], h: [] }); spill.push(k); }
        k.t.push(Math.max(e.t + .10 + .16 * d, (k.t[k.t.length - 1] ?? -1) + 1e-3)); k.h.push(Math.max(.3, .95 - .055 * d) * (.6 + .4 * e.w)); break; } } }
  function spillState(k, tau, out){ const i = lastOf(k.t, tau); if (i < 0){ out[0] = out[1] = 0; out[2] = -1; out[3] = 0; return out; } const d = tau - k.t[i], gone = 1 - smooth((tau - tEmpty) / .6);
    out[0] = .20 * Math.exp(-d / .3) * gone; out[1] = level(k, tau, (j, n, dt) => k.h[j] * (1 - Math.exp(-dt / .45))) * gone; out[2] = tau - k.t[0]; out[3] = .7 * Math.exp(-d / 2.2); return out; }

  // ---- the drum turns: the path's own angle, smoothed; what is left over at the seam is turned off while nobody plays
  const N = Math.ceil(P * 20) + 1, ang = new Float64Array(N + 1);
  { const raw = new Float64Array(N + 1); let i = -1; for (let j = 0; j <= N; j++){ while (i + 1 < notes.length && notes[i + 1].t <= j / 20) i++; const e = notes[Math.max(0, i)]; raw[j] = e ? -(e.m - 48 - 3.5 * e.r) * DA : 0; }
    let v = raw; for (let pass = 0; pass < 3; pass++){ const o = new Float64Array(N + 1), H = 44; let s = 0; const g = k => v[clamp(k, 0, N)]; for (let k = -H; k <= H; k++) s += g(k); for (let j = 0; j <= N; j++){ o[j] = s / (2 * H + 1); s += g(j + H + 1) - g(j - H); } v = o; }
    const full = Math.PI * 2, d = v[N] - v[0], left = Math.round(d / full) * full - d, a = notes.length ? notes[notes.length - 1].t : 0, b = notes.length ? notes[0].t : 0, span = Math.max(1, P - a + b);
    for (let j = 0; j <= N; j++){ const t = j / 20; ang[j] = v[j] + (t > a ? left * smooth((t - a) / span) : t < b ? left * (smooth((P - a + t) / span) - 1) : 0); } }
  const turn = t => { const x = clamp(tauOf(t), 0, P) * 20, i = Math.min(N - 1, Math.floor(x)); return mix(ang[i], ang[i + 1], x - i); };

  /** a cell's place in the world at time t */
  const cellPos = (r, c, t) => { const o = rowOf(r), a = cellAngle(r, c) + turn(t); return [HIVE.X + Math.sin(a) * o.rad, o.y, HIVE.Z - Math.cos(a) * o.rad]; };
  const WAVE = 190;                                                          // u/s: how fast a blow runs round the wall
  { const Y = [19, 55]; for (const k of [...cells, ...spill]) k.drain = blows.map((t, i) => { const [x, y, z] = cellPos(k.r, k.c, t); return t + .02 + Math.hypot(x - (HIVE.SPINE[0] - HIVE.ARM), y - Y[i], z - HIVE.SPINE[1]) / WAVE; }); }

  // ---- the light, by the form: [sun, ultraviolet, garnet, crown, asleep]
  const moodT = table(F ? [[0, .13, .12, .25, .95, 1], [f('WAKE', -1), .15, .1, .25, .95, 1], [f('WAKE', 1), .5, 0, .1, 1, 0], [f('FLIGHT'), .82, 0, 0, .9, 0], [f('FLIGHT_D'), .9, 0, .05, .8, 0], [f('BUZZ'), .9, 0, .15, .7, 0], [f('BUZZ_D'), .85, 0, .3, .5, 0],
    [f('CLIMB', -.5), .8, 0, .4, .45, 0], [f('CLIMB', 1), 1, 0, .1, .9, 0], [f('LAND'), .85, 0, 0, .9, 0], [f('LAND', 9), .4, .9, 0, .8, 0], [f('HUM', -1), .34, 1, 0, .75, 0], [f('SWAT', -.05), .3, 1, 0, .7, 0], [f('SWAT', .02), 1.5, 0, .2, 1.3, 0], [f('SWAT', .8), .42, 0, .35, .6, 0],
    [f('FLEE'), .45, 0, .3, .7, 0], [f('RECAP'), .9, 0, 0, .9, 0], [f('RECAP_D'), .95, 0, .1, .9, 0], [f('RECAP_D', 7.9), .92, 0, .12, .85, 0], [f('RECAP_D', 8.4), .62, 0, .25, .7, 0], [f('HIGH', -.3), .86, 0, .15, .8, 0], [f('HIGH'), 1.04, 0, .05, 1, 0], [f('HIGH', 7.8), .98, 0, .08, .95, 0], [f('HIGH', 8), 1.16, 0, .05, 1.15, 0], [f('HIGH', 15.8), 1.05, 0, .1, 1, 0], [f('HIGH', 16), 1.3, 0, .05, 1.3, 0], [f('HIGH', 22.8), 1.18, 0, .15, 1.1, 0], [f('HIGH', 23.2), .72, 0, .3, .8, 0], [f('FALL', -.05), .78, 0, .35, .85, 0], [f('FALL', .02), 1.6, 0, .2, 1.4, 0], [f('FALL', 2), .8, 0, .35, .7, 0],
    [f('TAUNT'), .62, .05, .3, .55, 0], [f('FLICK', -.4), .66, .05, .3, .5, 0], [f('FLICK'), .30, .20, .2, .6, 0], [f('TOP', -.1), .5, .1, .2, .8, 0], [f('TOP'), 1.45, 0, 0, 1.3, 0], [f('CHORD', -.1), .9, 0, 0, 1, 0], [f('CHORD'), 1.6, 0, 0, 1.4, 0], [f('LAST', 1), .95, 0, .15, 1, 0], [f('LAST', 5), .72, .0, .2, .9, 0], [f('LAST', 8.8), .62, .0, .2, .85, 0], [at(loopBeats) + 2.4, .24, .06, .22, .9, .4], [P, .13, .12, .25, .95, 1]]
    : [[0, .85, 0, .1, .9, 0], [P, .85, 0, .1, .9, 0]]);
  const mood = (t, out) => moodT(clamp(tauOf(t), 0, P), out);
  // the hour, section by section: [r g b of the sun in the wax, how much of the hot patch, how much violet in the shade]
  const tintT = table(F ? [[0, .80, .86, 1.10, .5, 1], [f('WAKE', -1), .80, .86, 1.10, .5, 1], [f('WAKE', 1), .95, .96, 1.12, .8, .8], [f('FLIGHT'), 1.0, 1.04, 1.20, .9, .7], [f('FLIGHT_D'), 1.0, 1.0, 1.08, .8, .7], [f('BUZZ', -.5), 1.0, .95, .95, .7, .7],
    [f('BUZZ', 1), 1.14, .74, .52, .5, .9], [f('BUZZ_D', 1), 1.20, .62, .42, .45, 1], [f('CLIMB', -.5), 1.22, .58, .40, .45, 1], [f('CLIMB', 1), 1.05, .94, .78, .8, .7], [f('LAND'), .98, .92, 1.0, .7, .9], [f('HUM'), .9, .9, 1.1, .5, 1], [f('SWAT', -.05), .9, .9, 1.1, .5, 1], [f('SWAT', .02), 1.1, 1.0, .9, .9, .4], [f('SWAT', .9), .82, .78, 1.10, .4, 1],
    [f('FLEE'), .85, .80, 1.12, .4, 1], [f('RECAP', -.2), .95, .86, 1.0, .5, .8], [f('RECAP'), 1.0, 1.0, 1.02, .55, .7], [f('RECAP_D'), 1.08, .84, .68, .45, .85], [f('HIGH', -.2), 1.10, .84, .66, .45, .85], [f('HIGH'), 1.12, 1.0, .74, .55, .6], [f('HIGH', 16), 1.18, 1.06, .74, .7, .4], [f('FALL', -.05), 1.18, 1.0, .7, .6, .5], [f('FALL', .02), 1.2, .95, .7, .9, .2], [f('FALL', 2), 1.10, .74, .62, .45, .9],
    [f('TAUNT'), .92, .62, .92, .40, 1.2], [f('TAUNT', 8), .95, .52, .86, .40, 1.3], [f('FLICK'), .72, .62, 1.16, .4, 1.2], [f('TOP', -.1), .9, .8, 1.0, .5, .9], [f('TOP'), 1.12, 1.02, .85, .8, .3], [f('CHORD'), 1.15, 1.05, .85, .9, .3], [f('LAST', 1), 1.0, .95, .92, .7, .6], [f('LAST', 5), 1.10, .92, .70, .6, .7], [f('LAST', 9), 1.10, .84, .58, .5, .8], [P, .80, .86, 1.10, .5, 1]]
    : [[0, 1, 1, 1, .8, .7], [P, 1, 1, 1, .8, .7]]);
  const tint = (t, out) => tintT(clamp(tauOf(t), 0, P), out);

  // ---- the swatter: it hinges on the spine; 0 = flat on the comb. Creeps back, swings, lands exactly on the beat
  const beats = F?.swats?.length === 3 ? F.swats : [], SY = [19, 55, 40], swats = beats.map((b, i) => ({ t: at(b), y: SY[i] }));
  const REST = 1.75, BACK = 2.05, SWING = .26;                                // radians from flat, s
  const HOLD = i => i === swats.length - 1 ? 1.95 : 1.35, creep = i => Math.min(3.2, (swats[i].t - (i ? swats[i - 1].t + HOLD(i - 1) + .55 : 0)) * .4);   // s flat on the comb after a blow; s drawing back before one
  function swat(t, out){
    const x = clamp(tauOf(t), 0, P), n = swats.length; if (!n){ out[0] = REST; out[1] = SY[0]; out[2] = 0; return out; }
    let i = -1; while (i + 1 < n && swats[i + 1].t <= x) i++; const a0 = swats[i], b0 = swats[i + 1]; let a = REST, y = SY[0], shock = 0;
    if (a0){ const leave = a0.t + HOLD(i) + .85, to = b0 ? Math.min(b0.t - creep(i + 1), leave + 12) : P - .05; y = mix(a0.y, b0 ? b0.y : SY[0], smooth((x - leave) / Math.max(.05, to - leave)));   // (the carriage climbs after her; after the last one it goes home)
      const d = x - a0.t; a = d < HOLD(i) ? .13 * Math.exp(-d * 9) * Math.abs(Math.sin(d * 21)) : REST * smooth((d - HOLD(i)) / .8); shock = Math.exp(-d * 5); }
    if (b0){ const c = creep(i + 1), u = x - (b0.t - c); if (u > 0) a = x < b0.t - SWING ? mix(REST, BACK, smooth(u / (c - SWING))) : BACK * (1 - ((x - b0.t + SWING) / SWING) ** 2.2); }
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
    put(-9, nest, { wing: 0, face: 2 }); put(at(F.WAKE - .75), nest, { wing: 0, face: 2 });
    put(at(F.WAKE - .45), { x: nest.x, y: nest.y + 1.1, z: nest.z + 1.2 }, { wing: .8, face: 2, dash: .09 }); put(at(F.WAKE - .1), { x: nest.x + .4, y: nest.y + .5, z: nest.z + 1.6 }, { wing: 1, face: 2, dash: .12 });   // (a start; and on the beat she is off)
    { const n = K.length; inBars(F.WAKE, F.BUZZ); if (K[n]){ K[n].t += .55; K[n].dash = .58; } }
    // angry: she goes for the horns, twice, each time they lean on the wrong note; then she comes and tells US; then the drums get it
    { const Hn = spot.get('horns') || { x: 34, y: 4.8, z: -9 }, Dr = spot.get('drums') || { x: 25, y: 7.8, z: 4 }, Mb = spot.get('marimba') || { x: -14, y: 2.9, z: 13 }, far = { x: Hn.x - 15, y: Hn.y + 9.5, z: Hn.z + 13, w: 1.5 }, near = { x: Hn.x - 5, y: Hn.y + 3.2, z: Hn.z + 4.5, w: 1 };
      for (const k of [0, 4]){ put(at(F.BUZZ + k + (k ? .2 : 0)), far, { rage: .5, dash: .5 }); put(at(F.BUZZ + k + 2), near, { rage: 1, dash: .3 }); put(at(F.BUZZ + k + 3.4), near, { rage: 1, dash: .2 }); }
      put(at(F.BUZZ + 8), { x: -2, y: 21, z: 1, w: 2 }, { rage: .7, dash: .4, face: 1 }); put(at(F.BUZZ + 12), { x: 0, y: 20, z: 1.5, w: 1.5 }, { rage: 1, dash: .4, face: 1 }); put(at(F.BUZZ + 15.4), { x: 0, y: 20, z: 1.5, w: 1.5 }, { rage: 1, face: 1 });
      [[4, 24, 2], [8, 22, 0], [-6, 25, -2]].forEach(([x, y, z], i) => put(at(F.BUZZ_D + 3 * i), { x, y, z, w: 3 }, { rage: 1, dash: .4 }));
      put(at(F.BUZZ_D + 8.4), { x: Dr.x - 5, y: Dr.y + 2.6, z: Dr.z + 5, w: 3 }, { rage: 1, dash: .45 }); put(at(F.BUZZ_D + 10.4), { x: Dr.x + 3, y: Dr.y + 3.6, z: Dr.z + 4, w: 2 }, { rage: 1, dash: .3 });
      put(at(F.BUZZ_D + 12.6), { x: Mb.x + 1, y: Mb.y + 4, z: Mb.z + 1, w: 4 }, { rage: 1, dash: .5 }); }
    inBars(F.CLIMB, F.CLIMB + 8); put(at(F.CLIMB + 10), { x: -12, y: 30, z: -14 }, { dash: .6 });
    put(at(F.LAND), { x: nest.x + 7, y: nest.y + 5, z: nest.z + 9, w: 3 }, { dash: 1 }); put(at(F.LAND + 6), { x: nest.x + 2, y: nest.y + 1.5, z: nest.z + 4, w: 1 }, { dash: 1 }); put(at(F.LAND + 8), nest, { wing: .35, face: 2, dash: .5 });
    put(at(F.LAND + 11), nest, { wing: 0, face: 2 });
    put(at(F.SWAT) - .15, nest, { wing: 0, face: 2 }); put(at(F.SWAT) - .01, { x: nest.x + 1, y: nest.y + 13, z: nest.z + 3 }, { dash: .13 }); put(at(F.SWAT) + .25, { x: nest.x - 14, y: nest.y + 34, z: nest.z + 1 }, { dash: .24 });
    put(at(F.SWAT) + .72, { x: nest.x + 1, y: nest.y + 26, z: nest.z + 5 }, { dash: .2 }); put(at(F.SWAT + 2.7), perch, { dash: .16, wing: .5, face: 1, sit: 1 });   // (she lands on the swatter's own frame: "bzz?")
    put(at(F.FLEE) - .1, perch, { wing: 1, face: 1, sit: 1 });
    put(at(F.FLEE + 6), { x: -18, y: 34, z: -22 }, { dash: 1.9 });
    inBars(F.RECAP, F.HIGH - 4); { const V = HIVE.POUR || { x: 50, z: -43 }; put(at(F.HIGH - 2.1), { x: V.x - 9, y: 6, z: V.z + 6, w: 1 }, { dash: .46 }); put(at(F.HIGH - 1.35), { x: V.x - 7, y: 11, z: V.z + 9, w: 1 }, { dash: .2, face: 1 }); }   // (she goes to look at the honey)
    // the top: they snap to her, and she tows them round over the band; they stand up as one bee, and she goes and looks it in the face; it rears; she slips
    // round behind it and sits down on its tail. (That is where the swatter lands.)
    [[0, 4, 26, -4, 1.4], [2, 17, 28, -12, 2], [4, 6, 33, -24, 2], [6, -13, 31, -12, 2], [8, -8, 37, 0, 1], [10.5, 8, 42, -3, 1.2], [13, -5, 44, -4, 1.2], [15.4, 5, 45, -7, 1.2], [16.1, 0, 41, 6, .25], [18.5, -13, 47, 4, 1.4], [20.4, 12, 53, 4, 1.2], [21.7, -20, 66, -14, .9]].forEach(([b, x, y, z, d]) => put(at(F.HIGH + b), { x, y, z, w: b < 8 ? 3 : 1.5 }, { dash: d * beat, face: b === 16.1 ? 1 : 0 }));
    const rump = { x: -50, y: SY[1] + 7.5, z: -48.5 }; put(at(F.FALL - 1.2), rump, { dash: .8 * beat, wing: .5, face: 1, sit: 1 }); put(at(F.FALL) - .13, rump, { wing: .5, face: 1, sit: 1 });
    put(at(F.FALL) - .005, { x: rump.x + 7, y: rump.y + 6, z: rump.z + 15 }, { dash: .12 }); put(at(F.FALL + 1.2), { x: -36, y: SY[1] - 12, z: -14 }, { dash: .4 });
    for (let i = 1; i <= 4; i++) put(at(F.FALL + 2 * i + (i === 1 ? .8 : 0)), { x: 22 * Math.cos(2.6 - i * 1.5), y: [44, 32, 20, 9, 11][i - 1], z: -2 + 20 * Math.sin(2.6 - i * 1.5), w: 2 }, { dash: 2 * beat });
    for (let i = 1; i < 5; i++) put(at(F.TAUNT + 2 * i - .5), { x: [5, -5, 4, 0][i - 1], y: [10, 12.5, 9.5, 11][i - 1], z: [22, 24, 26, 27][i - 1], w: 1.5 }, { dash: .3, face: 1 });
    put(at(F.FLICK + 1), { x: 2, y: 6, z: 22, w: 1 }, { dash: .4 }); put(at(F.FLICK + 6.4), { x: headX + 6, y: SY[2] + 9, z: zF + 7 }, { dash: 5 * beat }); put(at(F.TOP), { x: headX + 1, y: SY[2], z: zF }, { dash: .3, face: 2, wing: .6 });
    put(at(F.CHORD) - .13, { x: headX + 1, y: SY[2], z: zF }, { face: 2, wing: .6 }); put(at(F.CHORD) - .01, { x: headX - 2, y: SY[2] - 12, z: zF + 4 }, { dash: .12 }); put(at(F.CHORD) + .4, { x: -14, y: 21, z: -26 }, { dash: .38 });
    put(at(F.LAST + 2), { x: -7, y: 23, z: -7 }, { dash: 1.2, face: 1 }); put(at(F.away) - .3, { x: -6, y: 23.5, z: -6 }, { face: 1 });
    put(at(F.away + 5.6), { x: 0, y: OUT + 14, z: HIVE.Z }, { dash: 5.6 * beat + .2 }); put(P + 9, { x: 0, y: OUT + 15, z: HIVE.Z });   // (out by the crown before the lap ends: she is not drawn above OUT)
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
  const GIANT = [-26, 37.5, -40, 1.12, 1.25, -1.6, 1];                        // (where it is when it is hit: head down, tail up against the comb, right where the swatter lands)
  const bee = (t, out) => { const x = clamp(tauOf(t), 0, P) * HZ, i = Math.min(M - 1, Math.floor(x)), k = x - i; for (let c = 0; c < 8; c++) out[c] = mix(B[i * 8 + c], B[i * 8 + 8 + c], k); return out; };

  // ---- the swarm: her path, late and lofted; how many are up, how wide, and when it plays at being a giant
  const swarm = new Float32Array(SW * SWH * 4), nS = SW * 2;
  const backT = table(F ? [[0, 0], [f('TAUNT', -3), 0], [f('TAUNT'), 15], [f('FLICK', 3), 15], [f('TOP', -.4), 12], [f('TOP'), 3], [f('CHORD'), 3], [f('CHORD', 1), 6], [P, 0]] : [[0, 0], [P, 0]]), bk = [0];
  const fly = table(F ? [[0, 0, 7, 0], [f('WAKE', 2), 0, 7, 0], [f('FLIGHT', 8), .25, 8, 0], [f('BUZZ'), .5, 9, 0], [f('BUZZ', 1), .55, 5, 0], [f('BUZZ', 8), .6, 8, 0], [f('BUZZ_D'), .7, 5, 0], [f('BUZZ_D', 14), .8, 12, 0], [f('CLIMB'), .8, 8, 0], [f('LAND'), .8, 9, 0], [f('LAND', 5.5), .0, 9, 0], [f('SWAT'), 0, 8, 0], [f('SWAT', .3), .0, 14, 0], [f('FLEE', 1), .5, 12, 0], [f('RECAP'), .9, 8, 0], [f('RECAP_D'), .95, 9, 0],
    [f('RECAP_D', 15.3), .98, 12, 0], [f('HIGH'), 1, 4.6, 0], [f('HIGH', 7), 1, 5.2, 0], [f('HIGH', 8), 1, 7, 1], [f('FALL', -.02), 1, 9, 1], [f('FALL', .06), 1, 24, 0], [f('FALL', 3), 1, 24, 0], [f('TAUNT'), .9, 11, 0], [f('TAUNT', 7), .9, 6, 0], [f('FLICK', 2), .95, 6, 0], [f('TOP', -.35), 1, 7, 0], [f('TOP'), 1, 3.4, 0], [f('CHORD', -.05), 1, 4.4, 0], [f('CHORD', .5), 1, 22, 0], [f('CHORD', 2), 1, 20, 0], [f('LAST', 3), .6, 14, 0], [f('LAST', 7), 0, 10, 0], [P, 0, 7, 0]] : [[0, .8, 9, 0], [P, .8, 9, 0]]);
  // how much of her path they are strung out along: 1 = right on top of her (they snap to on the downbeat)
  // …and where they hang: over her and behind her; but when she sits down in front of the third swat they edge away from her, just in time
  const asideT = table(F ? [[0, 0, 0, 0], [f('TOP', .7), 0, 0, 0], [f('CHORD', -.45), 27, 8, 14], [f('CHORD', 1.2), 24, 6, 12], [f('CHORD', 5), 0, 0, 0], [P, 0, 0, 0]] : [[0, 0, 0, 0], [P, 0, 0, 0]]), as = [0, 0, 0];
  const tightT = table(F ? [[0, 0], [f('HIGH', -.7), 0], [f('HIGH'), 1], [f('HIGH', 7), .8], [f('HIGH', 8), 0], [f('TOP', -.5), 0], [f('TOP'), 1], [f('CHORD'), 1], [f('CHORD', .5), 0], [P, 0]] : [[0, 0], [P, 0]]), tg = [0];
  { const o = [0, 0, 0], q = new Float64Array(3), b = new Float32Array(8); let sx = 0, sy = 0, sz = 0, ip = -1;
    for (let i = 0; i < nS; i++){ const t = i / (nS - 1) * P; bee(t, b); fly(t, o);
      asideT(t, as); const tx = b[0] * .9 + as[0], ty = Math.max(15, b[1] + 5) + as[1], tz = Math.max(-52, Math.min(8, b[2] - 9 - backT(t, bk)[0])) + as[2]; while (ip + 1 < notes.length && notes[ip + 1].t <= t) ip++; const pn = notes[ip], glow = pn && t >= pn.t ? pn.w * Math.exp(-(t - pn.t) / .05) : 0; if (!i){ sx = tx; sy = ty; sz = tz; } const e = 1 - Math.exp(-(P / nS) / .16); sx += (tx - sx) * e; sy += (ty - sy) * e; sz += (tz - sz) * e; q[0] = sx; q[1] = sy; q[2] = sz;
      const row = Math.floor(i / SW), x = i % SW, u = (row * SW + x) * 4, v = ((row + 2) * SW + x) * 4; swarm[u] = q[0]; swarm[u + 1] = q[1]; swarm[u + 2] = q[2]; swarm[u + 3] = o[0]; swarm[v] = o[1]; swarm[v + 1] = o[2]; swarm[v + 2] = glow; swarm[v + 3] = tightT(t, tg)[0]; } }

  /** the giant the swarm plays at: [x, y, z, yaw, size, how far it has reared up, how wide its wings are] (it stands over the band, one
      step up the music after another; then it turns its tail to the comb, after her, and the swatter finds that) */
  const gT = table(F ? [[0, 0, 44, -42, .15, .9, 0, .15], [f('HIGH', 8), 0, 44, -42, .15, 1, 0, .15], [f('HIGH', 15.3), 2, 46, -42, -.1, 1.04, .1, .25], [f('HIGH', 16), 2, 50, -40, 0, 1.25, 1, 1], [f('FALL', -4.5), 0, 51, -38, .15, 1.25, .8, 1], [f('FALL', -1), ...GIANT], [P, ...GIANT]] : [[0, 0, 46, -44, 0, 1, 0, 1], [P, 0, 46, -44, 0, 1, 0, 1]]);
  const giant = (t, out) => gT(clamp(tauOf(t), 0, P), out);

  // ---- light that runs round the wall like a ring in water: a blow; the three steps up to the top; the first of the last two bangs
  // (that one from the cell the last flick ended in)
  const rings = [...swats.map(w => ({ t: w.t, p: [HIVE.SPINE[0] - HIVE.ARM, w.y, HIVE.SPINE[1]], k: 1 }))];
  if (F){ for (const [b, k] of [[0, .45], [8, .55], [16, .6]]) rings.push({ t: f('HIGH', b), p: [0, 40, HIVE.Z - HIVE.R], k }); const e = notes.filter(n => n.t < f('TOP') - 1e-6).pop(); if (e) rings.push({ t: f('TOP'), p: cellPos(e.r, e.c, f('TOP')), k: 1.9 }); rings.sort((a, b) => a.t - b.t); }
  /** every seam of the floor at once, on the bangs */
  const flash = t => { if (!F) return 0; const x = tauOf(t); let v = 0; for (const [q, k] of [[f('TOP'), 1], [f('CHORD'), .7], [f('FALL'), .8], [f('HIGH', 16), .45], [f('HIGH', 8), .3], [f('HIGH'), .3]]) if (x >= q) v = Math.max(v, k * Math.exp(-(x - q) / .38)); return v; };

  // ---- who has the line, half a bar at a time: the light goes with it from machine to machine
  const WHOS = [...new Set(notes.map(e => e.who))], who = new Float32Array((M + 1) * WHOS.length);
  { const HB = beat, cnt = new Map(); for (const e of notes){ const q = Math.floor((e.t - rollT) / HB + 1e-4); let c = cnt.get(q); if (!c) cnt.set(q, c = {}); c[e.who] = (c[e.who] || 0) + 1; }
    const v = new Float32Array(WHOS.length); for (let j = 0; j <= M; j++){ const c = cnt.get(Math.floor((j / HZ - rollT + .03) / HB)), n = c ? Object.values(c).reduce((a, b) => a + b, 0) : 1; WHOS.forEach((w, i) => { const want = c?.[w] ? Math.sqrt(c[w] / n) : 0; v[i] += (want - v[i]) * (want > v[i] ? .30 : .045); who[j * WHOS.length + i] = v[i]; }); } }
  /** how much of the line machine `key` has at t, 0..1 (−1: it never has any) */
  const lead = (t, key) => { const i = WHOS.indexOf(key); if (i < 0) return -1; const x = clamp(tauOf(t), 0, P) * HZ, j = Math.min(M - 1, Math.floor(x)); return tauOf(t) < 0 ? 0 : who[j * WHOS.length + i]; };

  // ---- the gold marble on its way in and on its way out: where its light is [x, y, z, how much] (docs/ALBUM.md: the arcs are its own)
  const HR = W.hero?.port && W.hero?.beats ? W.hero : null, g2 = 7.25;
  const hero = (t, out) => { out[0] = out[1] = out[2] = out[3] = 0; if (!HR) return out; const x = tauOf(t), b = HR.beats, T = k => at(b[k]), put = (p, q, u, dy) => { for (let k = 0; k < 3; k++) out[k] = mix(p[k], q[k], u); out[1] = dy; };
    if (x < T('fall')) return out;
    if (x < T('pad')){ const d = x - T('fall'); put(HR.port, HR.pad, d / (T('pad') - T('fall')), HR.port[1] - g2 * d * d); out[3] = 1; }
    else if (x < T('dock')){ const d = T('dock') - x; put(HR.pad, HR.dock, (x - T('pad')) / (T('dock') - T('pad')), HR.dock[1] - g2 * d * d); out[3] = 1; }
    else if (x < 0){ put(HR.dock, HR.dock, 0, HR.dock[1]); out[3] = 1 - smooth((x - T('dock')) / (0 - T('dock'))); }
    else if (x > T('last')){ const d = Math.max(0, x - T('release')); if (x > T('gone')) return out; put(HR.home, HR.drain, d / (T('gone') - T('release')), HR.home[1] - g2 * d * d); out[3] = smooth((x - T('last')) / 1); }
    return out; };

  // ---- when she has gone, a small one comes to the drain, looks in after the marble, and stays looking
  const DR = Array.isArray(W.drain) ? W.drain : null, gN = F ? at(F.LAST + 7.02) : 0;       // (gN: the marble goes through the floor)
  const guestT = DR ? table([[0, 0, 0, 0, 0, 0, 0], [gN - 1.15, 1.29, 7, 8.505, 1.4, 0, 1], [gN - .55, 0.317, 1.15, 2.48, 2.95, 0.05, 1], [gN - .12, 0.329, 0.3, 1.66, 3.15, 0.1, 0.9], [gN + .06, 0.33, 0.3, 1.631, 3.2, 0.16, 0.08], [gN + .30, 0.29, 0.34, 1.447, 3.2, 0.46, 0.02], [gN + .75, 0.283, 0.34, 1.426, 3.22, 0.52, 0.02], [gN + 1.0, 0.29, 0.34, 1.447, 3.1, 0.38, 0.12], [P, 0.283, 0.34, 1.426, 3.22, 0.52, 0.05]]) : null, gq = [0, 0, 0, 0, 0, 0];
  /** → x y z yaw pitch roll wing squash, or null: nobody there */
  const guest = (t, out) => { const x = tauOf(t); if (!guestT || x < gN - 1.15) return null; guestT(x, gq); out[0] = DR[0] + gq[0]; out[1] = HIVE.FLOOR + gq[1]; out[2] = DR[1] + gq[2]; out[3] = gq[3]; out[4] = gq[4]; out[5] = 0; out[6] = gq[5]; out[7] = 1; return out; };

  // ---- the marble's tune: six notes, six slow blooms on the wall
  const tune = []; if (F?.tune){ let b = 0; for (const [n, d] of mel){ if (b >= F.tune[0] - 1e-6 && b < F.tune[1] - 1e-6 && d >= .5) tune.push({ t: at(b), m: midiOf(n) }); b += d; }
    // where they bloom: each on a cell of its own pitch, four in one row and the last two in a row under it, up on the wall to the right of the belt, so that
    // the tune is a shape you can see all at once (the octave that puts its first note nearest the place)
    const A0 = TUNE_AT[0], pick = (m, r, a0, t) => { let c = ((m - 48 - 4 * r) % 12 + 12) % 12, best = 1e9, bc = c; for (let q = c; q < HIVE.COLS; q += 12){ let a = cellAngle(r, q) + turn(t) - a0; a = Math.abs(a - Math.round(a / 6.2832) * 6.2832); if (a < best){ best = a; bc = q; } } return bc; };
    if (tune.length){ const r0 = TUNE_AT[1], c0 = pick(tune[0].m, r0, A0, tune[0].t); tune.forEach((e, i) => { e.r = i < 4 ? r0 : r0 - 2; const c = c0 + (e.m - tune[0].m) + 4 * (r0 - e.r); e.c = ((c % HIVE.COLS) + HIVE.COLS) % HIVE.COLS; }); } }
  // the honey falls on the bass: each note a bulge that slides down the rope
  const low = (Array.isArray(W.bass) ? W.bass : (cues?.drums?.kick || []).map(h => Array.isArray(h) ? [h[0], 0, h[1] ?? .8] : [h, 0, .8])).filter(e => Number.isFinite(e?.[0])).map(e => ({ t: at(e[0]), w: clamp(e[2] ?? .8) })).sort((a, b) => a.t - b.t);
  /** the last n bass notes at t → out[2k] = age, out[2k + 1] = weight (age 99: none) */
  const bass = (t, out, n = 6) => { const x = tauOf(t); let lo = 0, hi = low.length; while (lo < hi){ const m = (lo + hi) >> 1; if (low[m].t <= x) lo = m + 1; else hi = m; } for (let k = 0; k < n; k++){ const e = low[lo - 1 - k]; out[k * 2] = e ? x - e.t : 99; out[k * 2 + 1] = e ? e.w : 0; } return out; };
  return { P, beat, rollT, at, tauOf, form: F, notes, cells, cellState, spill, spillState, blows, cellPos, rings, flash, lead, hero, turn, mood, tint, guest, drainAt: DR ? gN : -1, bee, swarm, swat, swats, tune, bass, giant, SY, nest };
}
