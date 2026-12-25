/* ============================================================
   THE MARBLE'S ROAD: the path toolkit. PURE (no THREE, no DOM): a leg is a list of PIECES in time order, each
   a pure function of t, and every piece is one of these:
     arc / fall    free flight under the engine's one G: a true parabola, nothing else ever acts on it
     rail          a curve it rolls along without slipping: speed from the height it has lost
                   (v dv = g dh / (1 + k)), less an EDDY BRAKE (drag c·v, copper shoes) whose strength is solved so
                   that it arrives exactly when the music needs it. A table of s(t), read by a smooth interpolation
     vortex        a coin funnel: closed form (see below)
     swing         the socket of an exact (elliptic, not small-angle) pendulum
     carried       held by something that moves in closed form (a cup, a chain, an arm)
   makePath joins them and REFUSES a gap in position. A change of velocity at a joint is a STRIKE and must be drawn
   as one (a bar, a cup, a latch); test/tower.test.js checks all of it. Vectors are plain [x, y, z].
   ============================================================ */
import { G as GV } from '../../engine.js';

export const G = -GV.y;                                   // 14.5 u/s²
export const RM = .45;                                    // the marble's radius, u
export const BEAT = .5;                                   // the tower's clock, s

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const smoother = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * u * (u * (6 * u - 15) + 10); };
/** a point on a circle round the tower's axis: bearing in degrees (0 = +z, the front; 90 = +x) */
export const polar = (deg, r, y) => { const a = deg * Math.PI / 180; return [Math.sin(a) * r, y, Math.cos(a) * r]; };

/* ---------- free flight ---------- */
export function fall(t0, A, v0, T){
  return { kind: 'arc', t0, t1: t0 + T, A, v0, at(t){ const u = t - t0; return { p: [A[0] + v0[0] * u, A[1] + v0[1] * u - G * u * u / 2, A[2] + v0[2] * u], v: [v0[0], v0[1] - G * u, v0[2]] }; } };
}
/** the one parabola from A to B in T seconds */
export const arc = (t0, A, B, T) => fall(t0, A, [(B[0] - A[0]) / T, (B[1] - A[1]) / T + G * T / 2, (B[2] - A[2]) / T], T);

/* ---------- in water ----------
   what is left of its weight against a drag that grows with its speed: v' = −k (v − w), w the slow speed it settles to */
export function sink(t0, A, v0, T, { k = 2, vt = 2.6 } = {}){ const W = [0, -vt, 0], D = sub(v0, W); return { kind: 'sink', t0, t1: t0 + T, A, v0, at(t){ const u = t - t0, e = Math.exp(-k * u); return { p: add(A, add(mul(W, u), mul(D, (1 - e) / k))), v: add(W, mul(D, e)) }; } }; }
/** the one way through water from A to B in T seconds */
export const sinkTo = (t0, A, B, T, o = {}) => { const { k = 2, vt = 2.6 } = o, W = [0, -vt, 0]; return sink(t0, A, add(W, mul(sub(sub(B, A), mul(W, T)), k / (1 - Math.exp(-k * T)))), T, o); };

/* ---------- carried ---------- */
/** fn(t) → [x, y, z], smooth */
export function carried(t0, t1, fn, kind = 'carried'){
  const e = 1e-4;
  return { kind, t0, t1, at(t){ const a = fn(Math.max(t0, t - e)), b = fn(Math.min(t1, t + e)), d = Math.min(t1, t + e) - Math.max(t0, t - e) || 1; return { p: fn(t), v: mul(sub(b, a), 1 / d) }; } };
}
export const hold = (t0, t1, p) => carried(t0, t1, () => p, 'hold');
/** a thing on a spring that is struck at speed v (a vector) gives way with it and comes back: how far it has gone u s after. Whatever
    catches the marble is drawn on this same function, so nothing ever stops dead. w: how stiff (rad/s), z: how damped */
export const dent = (v, { w = 13, z = .42 } = {}) => { const q = w * Math.sqrt(1 - z * z); return u => u <= 0 ? [0, 0, 0] : mul(v, Math.exp(-z * w * u) * Math.sin(q * u) / q); };

/* ---------- curves ---------- */
/** a smooth curve through points (centripetal Catmull-Rom), optional end tangents (directions) → u in 0..1 */
export function through(pts, { t0 = null, t1 = null, soft = .5 } = {}){
  const n = pts.length, k = [0]; for (let i = 1; i < n; i++) k.push(k[i - 1] + Math.pow(Math.max(1e-6, len(sub(pts[i], pts[i - 1]))), soft));
  const m = pts.map((p, i) => {
    if (i === 0 || i === n - 1){ const j = i ? n - 2 : 0, d = mul(sub(pts[j + 1], pts[j]), 1 / (k[j + 1] - k[j])), T = i ? t1 : t0; return T ? mul(norm(T), len(d)) : d; }
    const a = mul(sub(p, pts[i - 1]), 1 / (k[i] - k[i - 1])), b = mul(sub(pts[i + 1], p), 1 / (k[i + 1] - k[i])), w = (k[i] - k[i - 1]) / (k[i + 1] - k[i - 1]);
    return mix(a, b, w);
  });
  return u => { const x = clamp(u) * k[n - 1]; let i = 0; while (i < n - 2 && x > k[i + 1]) i++;
    const h = k[i + 1] - k[i], s = (x - k[i]) / h, s2 = s * s, s3 = s2 * s, a = 2 * s3 - 3 * s2 + 1, b = s3 - 2 * s2 + s, c = -2 * s3 + 3 * s2, d = s3 - s2;
    return [0, 1, 2].map(q => a * pts[i][q] + b * h * m[i][q] + c * pts[i + 1][q] + d * h * m[i + 1][q]); };
}
/** the same, but a CLAMPED CUBIC SPLINE: its curvature has no steps, so what it asks of the marble has none either. For a rail
    taken fast: few points, far apart, on the round. t0, t1: the end directions (needed) */
export function spline(pts, { t0, t1 }){
  const n = pts.length, h = []; for (let i = 0; i + 1 < n; i++) h.push(Math.max(1e-6, len(sub(pts[i + 1], pts[i]))));
  const m = [0, 1, 2].map(q => { const a = new Float64Array(n), b = new Float64Array(n).fill(1), c = new Float64Array(n), d = new Float64Array(n); d[0] = norm(t0)[q]; d[n - 1] = norm(t1)[q];
    for (let i = 1; i < n - 1; i++){ a[i] = h[i]; b[i] = 2 * (h[i - 1] + h[i]); c[i] = h[i - 1]; d[i] = 3 * (h[i] / h[i - 1] * (pts[i][q] - pts[i - 1][q]) + h[i - 1] / h[i] * (pts[i + 1][q] - pts[i][q])); }
    for (let i = 1; i < n; i++){ const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; } const x = new Float64Array(n); x[n - 1] = d[n - 1] / b[n - 1]; for (let i = n - 2; i >= 0; i--) x[i] = (d[i] - c[i] * x[i + 1]) / b[i]; return x; });
  const k = [0]; for (const x of h) k.push(k[k.length - 1] + x);
  return u => { const x = clamp(u) * k[n - 1]; let i = 0; while (i < n - 2 && x > k[i + 1]) i++; const H = h[i], s = (x - k[i]) / H, s2 = s * s, s3 = s2 * s;
    return [0, 1, 2].map(q => (2 * s3 - 3 * s2 + 1) * pts[i][q] + (s3 - 2 * s2 + s) * H * m[q][i] + (3 * s2 - 2 * s3) * pts[i + 1][q] + (s3 - s2) * H * m[q][i + 1]); };
}
/** measured by its own length: { L, p(s), T(s) } */
export function measure(curve, N = 3000){
  const P = [], S = [0]; for (let i = 0; i <= N; i++){ P.push(curve(i / N)); if (i) S.push(S[i - 1] + len(sub(P[i], P[i - 1]))); }
  const L = S[N], M = Math.max(400, Math.ceil(L * 20)), Q = []; let j = 0;               // even steps along the length
  for (let i = 0; i <= M; i++){ const s = i / M * L; while (j < N - 1 && S[j + 1] < s) j++; Q.push(mix(P[j], P[j + 1], (s - S[j]) / (S[j + 1] - S[j] || 1))); }
  const tan = Q.map((_, i) => norm(sub(Q[Math.min(M, i + 1)], Q[Math.max(0, i - 1)])));
  const pick = (A, s) => { const x = clamp(s / L) * M, i = Math.min(M - 1, Math.floor(x)); return mix(A[i], A[i + 1], x - i); };
  return { L, M, dy: Float64Array.from(tan, q => q[1]), p: s => pick(Q, s), T: s => norm(pick(tan, s)) };
}

/* ---------- rolling ---------- */
export const GAUGE = .5;                                  // between the two rods' lines of contact
/** rolling on two rods: it turns about a smaller radius than its own, so more of the fall goes into spin */
export const R_ROLL = Math.sqrt(RM * RM - GAUGE * GAUGE / 4), K_ROLL = .4 * (RM / R_ROLL) ** 2;
const H = 1 / 600;
function rollOn(M, v0, brakes, tMax, wet = null){           // brakes: [[c, from, to, shape?], …] along its length · wet: { k, vt, flow } (see rail)
  const s = [0], v = [v0], q = M.L / M.M, K = -(wet ? wet.k * wet.vt : G) / (1 + K_ROLL), kw = wet ? wet.k / (1 + K_ROLL) : 0, fw = wet ? wet.flow : 0, acc = (s, v) => { const x = s < 0 ? 0 : s > M.L ? M.L : s, j = Math.min(M.M - 1, x / q | 0), u = x / q - j; let a = K * (M.dy[j] * (1 - u) + M.dy[j + 1] * u) - kw * (v - fw); for (const b of brakes) if (x >= b[1] && x <= b[2]) a -= b[0] * (b[3] ? b[3](x / M.L) : 1) * v; return a; };
  while (s[s.length - 1] < M.L && s.length * H < tMax){
    const a = s[s.length - 1], b = v[v.length - 1], k1 = acc(a, b), k2 = acc(a + b * H / 2, b + k1 * H / 2);
    const nv = b + k2 * H; if (nv <= .02) return { s, v, stuck: a, T: Infinity, v1: 0 };
    s.push(a + (b + k1 * H / 2) * H); v.push(nv);
  }
  const n = s.length, u = (M.L - s[n - 2]) / (s[n - 1] - s[n - 2] || 1); return { s, v, T: s[n - 1] < M.L ? Infinity : (n - 2 + u) * H, v1: v[n - 2] + (v[n - 1] - v[n - 2]) * u };
}
const bisect = (lo, hi, n, over) => { for (let i = 0; i < n; i++){ const m = (lo + hi) / 2; over(m) ? hi = m : lo = m; } return (lo + hi) / 2; };
/** a rail from t0 along curve(u), entered at speed v0. T: the time it must take (the eddy brake is solved for it);
    v1: the speed it must leave at too (then the last `tail` of its length has a brake of its own);
    brake: [from, to] the part of its length that is shod in copper (0..1); shape(u): how strong the shoes are along it.
    water: { k, vt } the same rail under water (as in `sink`): only what is left of its weight, k·vt, and the water's drag. Rolling
    alone is slow there; if T asks for more, a CURRENT along the rail brings it: `.flow` is how fast the water must run (draw it). */
export function rail(t0, curve, { v0 = 0, T = null, v1 = null, brake = [0, 1], tail = .3, shape = null, water = null, ...tag } = {}){
  let wet = water ? { k: 2, vt: 2.6, flow: 0, ...water } : null; const roll = (M, v0, b, tMax) => rollOn(M, v0, b, tMax, wet);
  const M = measure(curve), va = Math.max(v0, .05), tMax = (T || 20) + 4, cut = v1 === null ? brake[1] : Math.max(brake[0], 1 - tail), B = (a, b = a) => [[a, brake[0] * M.L, cut * M.L, shape], ...(v1 === null ? [] : [[b, cut * M.L, M.L + 1]])];
  const exit = a => v1 === null ? a : bisect(0, 60, 30, b => roll(M, va, B(a, b), tMax).v1 < v1), slow = f => { wet = { ...wet, flow: f }; return roll(M, va, B(0, exit(0)), tMax).T > T; };
  if (wet && T && slow(0)) slow(bisect(0, 60, 36, f => !slow(f)) + .02);
  const F = roll(M, va, [], tMax), at_ = `rail at ${t0.toFixed(2)} s (L ${M.L.toFixed(1)}, drop ${(M.p(0)[1] - M.p(M.L)[1]).toFixed(1)})`; let c = 0, c1 = 0, R = F;
  if (F.stuck !== undefined) throw new Error(`${at_}: the marble stops ${F.stuck.toFixed(1)} u along`);
  if (T && F.T > T + 1e-3) throw new Error(`${at_}: even free it takes ${F.T.toFixed(2)} s, the music gives ${T.toFixed(2)} (more drop, or less length)`);
  if (v1 !== null && F.v1 < v1) throw new Error(`${at_}: it can leave at ${F.v1.toFixed(1)} u/s at most, asked ${v1.toFixed(1)}`);
  if (T){ c = bisect(0, 60, 34, a => roll(M, va, B(a, exit(a)), tMax).T > T); c1 = exit(c); R = roll(M, va, B(c, c1), tMax); if (R.stuck !== undefined || Math.abs(R.T - T) > .004) throw new Error(`${at_}: no brake makes it in ${T.toFixed(2)} s (got ${R.T.toFixed(2)})`); if (v1 !== null && Math.abs(R.v1 - v1) > .08) throw new Error(`${at_}: it leaves at ${R.v1.toFixed(2)}, asked ${v1.toFixed(2)}: a longer tail or another slope`); }
  else if (v1 !== null){ c1 = exit(0); R = roll(M, va, B(0, c1), tMax); }
  const end = T || R.T, n = R.s.length, warp = R.T / end;                                // (warp: 1 to a part in a thousand)
  const sAt = t => { const x = clamp((t - t0) * warp / H, 0, n - 1 - 1e-9), i = Math.floor(x), u = x - i, a = R.s[i], b = R.s[i + 1], p = R.v[i] * H, q = R.v[i + 1] * H, u2 = u * u, u3 = u2 * u;
    return Math.min(M.L, (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * p + (3 * u2 - 2 * u3) * b + (u3 - u2) * q); };
  const vAt = t => { const x = clamp((t - t0) * warp / H, 0, n - 1 - 1e-9), i = Math.floor(x); return lerp(R.v[i], R.v[i + 1], x - i); };
  return { kind: 'rail', t0, t1: t0 + end, L: M.L, M, c, c1, free: F.T, flow: wet ? wet.flow : 0, wet, brake: [brake[0], v1 === null ? brake[1] : 1], ...tag, s: sAt, speed: vAt, v1: vAt(t0 + end), at(t){ const s = sAt(t); return { p: M.p(s), v: mul(M.T(s), vAt(t)) }; } };
}
/** what a rail's bends ask of the marble: [{ t, s, v, R: the radius, g: v² / R in the engine's own G }], every `dt` s */
export function loads(q, dt = .02, e = .35){ const out = []; for (let t = q.t0 + dt; t < q.t1 - dt / 2; t += dt){ const s = clamp(q.s(t), e, q.L - e), v = q.speed(t), k = len(sub(q.M.T(s + e), q.M.T(s - e))) / (2 * e); out.push({ t, s, v, R: 1 / Math.max(k, 1e-6), g: v * v * k / G }); } return out; }
/** which way is up for the marble at s: gravity plus the turn it is making → the rail leans into its bends */
export function railFrames(R, step = .25, lean = null){   // lean = [s, U]: up to s along it the rail leans the way U does (a drop, where nothing presses, has no lean of its own)
  const n = Math.max(8, Math.ceil(R.L / step)), out = [], T0 = R.t1 - R.t0, S = []; for (let i = 0; i <= 600; i++) S.push(R.s(R.t0 + T0 * i / 600));
  let j = 0; const vs = s => { while (j < 599 && S[j + 1] < s) j++; return R.speed(R.t0 + T0 * (j + clamp((s - S[j]) / (S[j + 1] - S[j] || 1))) / 600); };
  for (let i = 0; i <= n; i++){ const s = i / n * R.L, w = Math.min(1.2, R.L / 6), a = R.M.T(Math.max(0, s - w)), b = R.M.T(Math.min(R.L, s + w)), T = R.M.T(s), v = vs(s);
    const k = mul(sub(b, a), v * v / (Math.min(R.L, s + w) - Math.max(0, s - w))); let U = add([0, G, 0], k); if (lean) U = mix(mul(lean[1], 3 * G), U, smooth(lean[0], lean[0] * 1.35, s)); U = sub(U, mul(T, dot(U, T))); const q = len(U); U = mul(U, Math.min(1, (6 * G) / Math.max(q, 1e-9))); out.push({ s, p: R.M.p(s), T, U }); }
  // (smoothed BEFORE it is made a unit: where the marble hardly presses, the rail leans the way it does where it does press)
  for (let pass = 0; pass < 60; pass++){ const old = out.map(f => f.U); for (let i = 0; i <= n; i++){ const a = old[Math.max(0, i - 1)], b = old[Math.min(n, i + 1)]; out[i].U = add(mul(old[i], .5), mul(add(a, b), .25)); } }
  for (const f of out){ f.U = norm(sub(f.U, mul(f.T, dot(f.U, f.T)))); f.S = cross(f.T, f.U); }
  return out;
}

/* ---------- the coin vortex ----------
   The wall is a logarithm: height = K·ln(r / r0), so its slope K / r is steepest in the throat. On a level lap the
   wall carries the turn when v² = g·r·slope = g·K: the SAME speed at every radius, so a lap takes 2πr / v and the
   accelerando is only the laps getting shorter. What it loses is rolling friction, μ × the push of the wall
   N = g·√(1 + K² / r²), and that gives the whole ride in closed form:
        r(t) = K·sinh(β − ωt),   φ(t) = [ln tanh(β/2) − ln tanh((β − ωt)/2)] / μ,   β = asinh(r0 / K), ω = μv / K */
export function vortex(t0, { c, r0, r1, v, T, phi0, dir = 1 }){
  const K = v * v / G, b0 = Math.asinh(r0 / K), b1 = Math.asinh(r1 / K), w = (b0 - b1) / T, mu = w * K / v, lt = x => Math.log(Math.tanh(x / 2));
  const r = t => K * Math.sinh(b0 - w * (t - t0)), phi = t => phi0 + dir * (lt(b0) - lt(b0 - w * (t - t0))) / mu, y = q => c[1] + K * Math.log(q / r0);
  return { kind: 'vortex', t0, t1: t0 + T, c, r0, r1, K, mu, v, dir, r, phi, y, laps: (lt(b0) - lt(b1)) / mu / 2 / Math.PI,
    /** when it crosses bearing a (rad) for the n-th time */
    crossings(a, max = 400){ const out = [], P1 = Math.abs(phi(t0 + T) - phi0); let d = ((a - phi0) * dir) % (2 * Math.PI); if (d < 0) d += 2 * Math.PI;
      for (; d < P1 && out.length < max; d += 2 * Math.PI){ let lo = t0, hi = t0 + T; for (let i = 0; i < 40; i++){ const m = (lo + hi) / 2; Math.abs(phi(m) - phi0) < d ? lo = m : hi = m; } out.push((lo + hi) / 2); } return out; },
    at(t){ const q = r(t), f = phi(t), rd = -w * K * Math.cosh(b0 - w * (t - t0)), fd = dir * v / q; return { p: [c[0] + Math.cos(f) * q, y(q), c[2] - Math.sin(f) * q], v: [rd * Math.cos(f) - q * fd * Math.sin(f), K * rd / q, -rd * Math.sin(f) - q * fd * Math.cos(f)] }; } };
}

/* ---------- the pendulum, exactly ---------- */
export function ellipK(k){ let a = 1, b = Math.sqrt(1 - k * k); for (let i = 0; i < 12; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)]; return Math.PI / 2 / a; }
export function sn(u, k){ const A = [1], C = [k]; let b = Math.sqrt(1 - k * k); for (let i = 0; i < 12; i++){ const a = A[i]; A.push((a + b) / 2); C.push((a - b) / 2); b = Math.sqrt(a * b); }
  let f = 2 ** 12 * A[12] * u; for (let i = 12; i > 0; i--) f = (f + Math.asin(C[i] / A[i] * Math.sin(f))) / 2; return Math.sin(f); }
/** the length whose HALF swing from amplitude a (rad) takes exactly T */
export const penLength = (T, a) => G * (T / (2 * ellipK(Math.sin(a / 2)))) ** 2;
/** its angle t seconds after hanging still at +a (it is at −a, still, at the half swing) */
export function penAngle(t, L, a){ const k = Math.sin(a / 2), w = Math.sqrt(G / L); return 2 * Math.asin(k * sn(ellipK(k) - w * t, k)); }
/** a marble in the socket of a pendulum: pivot, the level direction it starts out along (unit), L to the socket */
export const swing = (t0, { pivot, dir, L, a, T }) => Object.assign(carried(t0, t0 + T, t => { const q = penAngle(t - t0, L, a), x = Math.sin(q) * L; return [pivot[0] + dir[0] * x, pivot[1] - Math.cos(q) * L, pivot[2] + dir[2] * x]; }, 'swing'), { pivot, dir, L, a });

/* ---------- the whole road ---------- */
export const TUNE = [[0, 7], [1.5, 12], [2, 11], [3, 7], [4, 9], [7, 4]], TUNE_MINOR = [[0, 7], [1.5, 12], [2, 11], [3, 7], [4, 8], [7, 3]];   // beat, semitones over the tonic BELOW its 5
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const nameOf = m => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
export const midiOf = n => { const m = /^([A-G]#?)(-?\d)/.exec(n); return NAMES.indexOf(m[1]) + 12 * (+m[2] + 1); };
/** the marble's tune: tonic below its first note ('D4' → A4 D5 C#5 A4 B4 F#4), from second t0, a beat of `beat` s → [{ t, note }] */
export const tune = (tonic, t0, { minor = false, beat = BEAT } = {}) => (minor ? TUNE_MINOR : TUNE).map(([b, s]) => ({ t: t0 + b * beat, note: nameOf(midiOf(tonic) + s) }));

/* quaternions, enough of them for a ball */
const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];

/** pieces (in order, touching) · P the leg's length. up(piece, t): the surface's normal where it is not a rail. */
export function makePath(pieces, P){
  pieces.forEach((q, i) => { const n = pieces[i + 1]; if (!n) return; if (Math.abs(q.t1 - n.t0) > 1e-6) throw new Error(`piece ${i} (${q.kind}) ends at ${q.t1}, the next begins at ${n.t0}`);
    const d = len(sub(q.at(q.t1).p, n.at(n.t0).p)); if (d > .02) throw new Error(`a jump of ${d.toFixed(3)} u at ${q.t1.toFixed(3)} s (${q.kind} → ${n.kind})`); });
  const first = pieces[0], last = pieces[pieces.length - 1];
  const pieceAt = t => { for (const q of pieces) if (t < q.t1) return q; return last; };
  const at = t => { const x = clamp(t, first.t0, last.t1), q = pieceAt(x), r = q.at(x); return { p: r.p, v: x === t ? r.v : [0, 0, 0], kind: q.kind, piece: q }; };
  // its spin. On rods it rolls at v / R_ROLL, on a wall at v / RM, in a pendulum's socket it turns with the pendulum; what it
  // brings to a new surface slips away within a fifth of a second. In the air it keeps what it has, and a bar it strikes
  // grips it (GRIP of the way to rolling on that face): so an oblique blow sets it tumbling. Out of a door it comes rolling.
  // In water it keeps its spin too, and loses it slowly (WET). A piece may say its own: spin(t) → rad/s, or, for a flight, `kick`:
  // what the last thing that held it added as it let go.
  const HZ = 240, n = Math.ceil(P * HZ) + 2, Q = [[0, 0, 0, 1]], W = [], GRIP = .6, SLIP = .07, WET = .8, loose = k => k === 'arc' || k === 'sink'; let w = loose(first.kind) ? mul(cross([0, 1, 0], first.at(Math.min(first.t1, first.t0 + (first.back || 0))).v), 1 / RM) : [0, 0, 0], was = first, slip = [0, 0, 0], since = 0;
  const rolls = (piece, t, v) => {
    if (piece.spin) return piece.spin(t);
    if (piece.kind === 'rail'){ const s = piece.s(t), e = .6, k = sub(piece.M.T(Math.min(piece.L, s + e)), piece.M.T(Math.max(0, s - e))), T = piece.M.T(s), up = add([0, G, 0], mul(k, dot(v, v) / 1.2)), U = norm(sub(up, mul(T, dot(up, T)))); return mul(cross(U, v), 1 / R_ROLL); }
    if (piece.kind === 'vortex'){ const c = piece.c, p = piece.at(t).p, r = piece.r(t), k = piece.K / r, U = norm([-(p[0] - c[0]) / r * k, 1, -(p[2] - c[2]) / r * k]); return mul(cross(U, v), 1 / RM); }
    if (piece.pivot){ const r = sub(piece.at(t).p, piece.pivot); return mul(cross(r, v), 1 / dot(r, r)); } return [0, 0, 0]; };
  for (let i = 0; i < n; i++){ const t = i / HZ, { v, kind, piece } = at(t), last_ = piece === last && t > last.t1;
    if (piece !== was){ const t0 = piece.t0, a = was.at(was.t1).v, b = piece.at(t0).v, dv = sub(b, a);
      if (loose(kind)){ if (piece.kick) w = add(w, piece.kick); if (kind === 'arc' && was.kind === 'arc' && len(dv) > .6){ const N = norm(dv), u = sub(sub(a, mul(N, dot(a, N))), mul(cross(w, N), RM)); w = add(w, mul(cross(N, u), GRIP * 5 / 7 / RM)); } }
      else { slip = sub(w, rolls(piece, t0, b)); since = t0; } was = piece; }
    if (kind === 'sink') w = mul(w, Math.exp(-1 / HZ / WET)); else if (kind !== 'arc' && !last_) w = add(rolls(piece, t, v), mul(slip, Math.exp(-(t - since) / SLIP)));
    W.push(w); const a = len(w) / HZ, x = norm(w), s = Math.sin(a / 2), q = qmul([x[0] * s, x[1] * s, x[2] * s, Math.cos(a / 2)], Q[i]), l = Math.hypot(...q); Q.push(q.map(z => z / l)); }
  const spin = t => { const x = clamp(t * HZ, 0, n - 1), i = Math.floor(x), u = x - i, w = W[Math.min(n - 1, i)], a = len(w) / HZ * u, d = norm(w), s = Math.sin(a / 2); return qmul([d[0] * s, d[1] * s, d[2] * s, Math.cos(a / 2)], Q[i]); };
  /** where it is on average within ± w s: what a camera follows */
  const soft = (t, w = .35, N = 12) => { let s = [0, 0, 0], k = 0; for (let i = -N; i <= N; i++){ const h = 1 + Math.cos(Math.PI * i / (N + 1)); s = add(s, mul(at(clamp(t + w * i / N, 0, P)).p, h)); k += h; } return mul(s, 1 / k); };
  return { pieces, P, at, pieceAt, spin, spinRate: t => W[clamp(Math.floor(t * HZ), 0, n - 1)], soft };
}

/* ---------- things it strikes ----------
   strike = { t, note, voice, vel, p: the point of contact, n: which way it was pushed (unit), … } */
/** how hard a bar must swing to send back `vOut` of a marble that came at `vIn` (both along its face's normal, of a lossy blow, E of it
    returned): its speed w at the contact and the wind-up `amp` of kit.js swat() that has it. The energy is seen going in. */
const E_BAR = .2; export const stroke = (vIn, vOut) => { const w = (vOut - E_BAR * vIn) / (1 + E_BAR); return { w, amp: clamp(w * .11 / 1.7, .05, .75) }; };
/** a chain of true arcs over bars: hits = [{ t, p }] (the marble's CENTRE at each contact). Every bar is turned to the
    blow it gives: its face looks along the change of velocity. → { pieces, bars: [{ t, c, n, dv }] } between them. */
export function hops(hits, { vIn = null, vOut = null } = {}){
  const pieces = []; for (let i = 0; i + 1 < hits.length; i++) pieces.push(arc(hits[i].t, hits[i].p, hits[i + 1].p, hits[i + 1].t - hits[i].t));
  const bars = hits.map((h, i) => { const a = i ? pieces[i - 1].at(h.t).v : vIn, b = i < pieces.length ? pieces[i].at(h.t).v : vOut; if (!a || !b) return null; const d = sub(b, a), n = norm(d); if (dot(b, n) <= 0){ const T = i < pieces.length ? pieces[i].t1 - h.t : 0; throw new Error(`hops: after the bar at ${h.t.toFixed(2)} s the marble still moves INTO it (${dot(b, n).toFixed(2)} u/s along its face's normal)${T ? `: a hop of ${T.toFixed(2)} s that leaves level drops ${(G * T * T / 2).toFixed(2)} u at most, this one drops ${(h.p[1] - hits[i + 1].p[1]).toFixed(2)}` : ''}`); }
    return { ...h, n, dv: len(d), c: sub(h.p, mul(n, RM)), ...stroke(-dot(a, n), dot(b, n)) }; });
  return { pieces, bars };
}

/* ---------- cameras ----------
   keys = [{ t, eye, aim, fov, roll? }], eye / aim a point or a function of t (a point that moves with the marble).
   A smooth curve through the keys (each key keeps moving on its own while it is blended out): a pure function of t. */
export function camera(keys){
  const n = keys.length, f = (v, t) => typeof v === 'function' ? v(t) : v;
  const weights = t => { if (t <= keys[0].t) return [[0, 1]]; if (t >= keys[n - 1].t) return [[n - 1, 1]];
    let i = 0; while (t > keys[i + 1].t) i++; const h = keys[i + 1].t - keys[i].t, u = (t - keys[i].t) / h, u2 = u * u, u3 = u2 * u, w = {}, put = (k, x) => { w[k] = (w[k] || 0) + x; };
    put(i, 2 * u3 - 3 * u2 + 1); put(i + 1, 3 * u2 - 2 * u3);
    const m = (j, x) => { if (j <= 0 || j >= n - 1 || keys[j].stop) return; const d = keys[j + 1].t - keys[j - 1].t, k = x * h / d * (keys[j].flow ?? 1); put(j + 1, k); put(j - 1, -k); };
    m(i, u3 - 2 * u2 + u); m(i + 1, u3 - u2); return Object.entries(w).map(([k, x]) => [+k, x]); };
  return t => { let eye = [0, 0, 0], aim = [0, 0, 0], fov = 0, roll = 0; for (const [k, x] of weights(t)){ const q = keys[k]; eye = add(eye, mul(f(q.eye, t), x)); aim = add(aim, mul(f(q.aim, t), x)); fov += f(q.fov ?? 40, t) * x; roll += f(q.roll ?? 0, t) * x; } return { eye, aim, fov, roll }; };
}

const deg = p => Math.atan2(p[0], p[2]) * 180 / Math.PI;
/** an eye that goes round the tower with the marble: `ddeg` ahead of its bearing, dr further out, dy above (soft: ± w s) */
export const round = (path, { dr = 14, dy = 3, ddeg = 0, w = .6 } = {}) => t => { const p = path.soft(t, w); return polar(deg(p) + ddeg, Math.hypot(p[0], p[2]) + dr, p[1] + dy); };
/** a point that goes with the marble, softly: + d */
export const beside = (path, d = [0, 0, 0], w = .35) => t => add(path.soft(t, w), d);
/** in front of a door: dist out along its axis, x to its right, y up */
export const facing = (h, dist, x = 0, y = 0) => { const r = norm(cross([0, 1, 0], h.n)), f = v => typeof v === 'function' ? v : () => v, D = f(dist), X = f(x), Y = f(y); return t => add(add(h.c, mul(h.n, D(t))), add(mul(r, X(t)), [0, Y(t), 0])); };

/* ---------- the round doors ----------
   hatch = { c: its middle, n: the way it faces (unit, out of the tower), y0: … }. R is the clear opening. */
export const HATCH = { R: 3.4 };
const right = h => norm(cross([0, 1, 0], h.n));
/** the leap in: a true arc from a rail's lip (side / up / out from the door's middle) through that middle at tIn, and on inside.
    Give its .v0 to the rail (through(…, { t1: v0 }), rail(…, { v1: len(v0) })) and the join is smooth. */
export function into(h, tIn, { side = 0, up = 1.5, out = 4, T = .45, on = .9 } = {}){ const A = add(h.c, add(add(mul(h.n, out), mul(right(h), side)), [0, up, 0])), q = arc(tIn - T, A, h.c, T); return fall(tIn - T, A, q.v0, T + on); }
/** a door's middle moved within its opening: where the marble crosses it */
export const rim = (h, x, y) => ({ ...h, c: add(add(h.c, mul(right(h), x)), [0, y, 0]) });
/** is a point behind a door seen from the eye through its opening? (what the marble's own shader asks of every pixel of it) */
export const inOpening = (eye, p, h, R = HATCH.R) => { const a = dot(sub(eye, h.c), h.n), b = dot(sub(p, h.c), h.n); if (b >= 0 || a <= 0) return b >= 0; return len(sub(mix(eye, p, a / (a - b)), h.c)) < R; };
/** the leap out: at rest behind the door until t0 − back (it must be out of the eye's sight there: the test asks), through its middle at t0 with velocity v = [along n, to its right, up] and on for T */
export function outOfDoor(h, t0, v, T, back = Math.min(t0, .62)){ const V = add(add(mul(h.n, v[0]), mul(right(h), v[1])), [0, v[2], 0]), A = sub(h.c, sub(mul(V, back), [0, -G * back * back / 2, 0])); return Object.assign(fall(t0 - back, [A[0], h.c[1] - V[1] * back - G * back * back / 2, A[2]], [V[0], V[1] + G * back, V[2]], back + T), { back }); }
/** do all four corners of a camera's frame look through the opening, and is the marble not in the way? (the mattes' ends) */
export function frameInHatch(cam, hatch, aspect = 16 / 9){
  const f = norm(sub(cam.aim, cam.eye)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), k = Math.tan(cam.fov * Math.PI / 360); let worst = 0;
  for (const a of [-1, 1]) for (const b of [-1, 1]){ const d = add(f, add(mul(r, a * k * aspect), mul(u, b * k))), q = dot(sub(hatch.c, cam.eye), hatch.n) / dot(d, hatch.n); if (!(q > 0)) return Infinity; worst = Math.max(worst, len(sub(add(cam.eye, mul(d, q)), hatch.c))); }
  return worst / HATCH.R;                                 // < 1: nothing but the door
}
