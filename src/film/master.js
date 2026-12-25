/* ============================================================
   A FILM'S MASTERING: the last hand on the rendered sound. PURE (typed arrays in place, no Web Audio),
   driven by data on the song, applied once to the whole loop by main's shootFilm:

     song.master = {
       near: 0..1, trim: gain,       how much a camera's distance may turn a voice down, and a level into the
                                     bus (both read live too — main placeAt)
       gain:  [[beat, dB], …]        a gain curve AFTER the bus, straight lines between its points: the limiter
                                     evens a long tutti out, so the shape of a whole piece is drawn here
       width: [[beat, dB], …]        the sides, above ~200 Hz, up or down
       wind:  [t0, every, turns]     a key being wound (s): a ratchet for each turn, before the first note
       fade:  secs                   the picture goes to black over the last of it (main: the exposure)
     }
   ============================================================ */
const db = x => Math.pow(10, x / 20);
const pts = l => (Array.isArray(l) ? l : []).filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).sort((a, b) => a[0] - b[0]);

/** the curve at beat x (0 dB when there is none) */
export function curveAt(points, x){
  const E = pts(points); if (!E.length) return 0;
  if (x <= E[0][0]) return E[0][1];
  for (let i = 1; i < E.length; i++) if (x < E[i][0]) return E[i - 1][1] + (E[i][1] - E[i - 1][1]) * (x - E[i - 1][0]) / (E[i][0] - E[i - 1][0]);
  return E[E.length - 1][1];
}

/** how much of the picture is left with `left` seconds to go: 1, then down to 0 at the end */
export const fadeAt = (left, secs) => secs > 0 ? Math.max(0, Math.min(1, left / secs)) ** 1.5 : 1;

/* the ratchet: five clicks a turn, louder as the spring tightens, then the pawl drops */
export function addWinding([L, R], sr, [t0, every, turns]){
  let seed = 1818; const rnd = () => ((seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 4294967296 * 2 - 1;
  const put = (t, secs, amp, f) => { const n0 = Math.round(t * sr), n = Math.round(secs * sr); for (let i = 0; i < n && n0 + i < L.length; i++){ const v = amp * f(i / sr, i / n); L[n0 + i] += v * .84; R[n0 + i] += v * 1.12; } };
  for (let k = 0; k < turns; k++) for (let c = 0; c < 5; c++){
    const a = .10 * (1 + .6 * k / Math.max(1, turns - 1)) * (.8 + .2 * Math.abs(rnd())), f0 = 2650 + 180 * k + 120 * rnd(); let lo = 0, hi = 0;   // (a click: noise through a resonance + a knock in the wood)
    const g = Math.min(1, 2 * Math.sin(Math.PI * f0 / sr));
    put(t0 + every * k + c * .045, .030, a, t => { hi += g * (rnd() * Math.exp(-t * 700) - lo - .22 * hi); lo += g * hi; return 1.1 * hi + .55 * Math.sin(2 * Math.PI * 860 * t) * Math.exp(-t * 260); });
  }
  put(t0 + every * turns - .02, .12, .10, t => (Math.sin(2 * Math.PI * 180 * t) + .4 * Math.sin(2 * Math.PI * 417 * t)) * Math.exp(-t * 42) * Math.min(1, t * 900));
}

/** ch = [L, R] of the whole loop · secsAt(beat) → its second. ceiling: nothing leaves above it. */
export function masterFilm(ch, sr, m, secsAt, ceiling = .77){
  const [L, R] = ch, n = L.length, b0 = secsAt(0), per = secsAt(1) - b0, H = 256;
  const a = 1 - Math.exp(-2 * Math.PI * 200 / sr); let low = 0;
  const G = x => db(curveAt(m.gain, x)), W = x => db(curveAt(m.width, x));
  for (let i = 0; i < n; i += H){
    const x0 = (i / sr - b0) / per, x1 = ((i + H) / sr - b0) / per, g0 = G(x0), g1 = G(x1), w0 = W(x0), w1 = W(x1);
    for (let j = 0; j < H && i + j < n; j++){
      const u = j / H, g = g0 + (g1 - g0) * u, w = w0 + (w1 - w0) * u, k = i + j, mid = (L[k] + R[k]) / 2, side = (L[k] - R[k]) / 2;
      low += a * (side - low); const s = low + (side - low) * w;
      L[k] = (mid + s) * g; R[k] = (mid - s) * g;
    }
  }
  if (Array.isArray(m.wind) && m.wind.every(Number.isFinite)) addWinding(ch, sr, m.wind);
  // the ceiling: a look-ahead gain (5 ms down, 80 ms back), so what the sides added never clips
  const B = Math.round(sr * .005), N = Math.ceil(n / B) + 2, need = new Float32Array(N).fill(1);
  for (let k = 0; k < n; k++){ const p = Math.max(Math.abs(L[k]), Math.abs(R[k])); if (p > ceiling){ const q = Math.floor(k / B); need[q] = Math.min(need[q], ceiling / p); } }
  const env = new Float32Array(N); for (let q = 0; q < N; q++) env[q] = Math.min(need[Math.max(0, q - 1)], need[q], need[Math.min(N - 1, q + 1)]);
  const back = 1 - Math.exp(-.005 / .08); for (let q = 1; q < N; q++) env[q] = Math.min(env[q], env[q - 1] + (1 - env[q - 1]) * back);
  for (let k = 0; k < n; k++){ const q = Math.floor(k / B), u = k / B - q, g = Math.min(need[q], env[q] + (env[Math.min(N - 1, q + 1)] - env[q]) * u); L[k] *= g; R[k] *= g; }
  return ch;
}
