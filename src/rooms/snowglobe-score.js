/* ============================================================
   THE SNOW GLOBE's own score. PURE (no THREE, no DOM): the song's cues → everything the globe does,
   each a closed-form function of songTime (so scrubbing backwards shows the same flake in the same
   place).

     solveGlobe(cues) → {
       P, bulbs: [{ t, on, midi, v }],   the garland: ONE BULB PER MELODY NOTE, bottom of the tree to top
       storm(t) 0..1      how hard it is snowing            fall(t), swirl(t)   its INTEGRALS (u, rad):
                          a flake's position is a function of the integral, never of a running sum
       glow(t) 0..1       the tree's lights, turned down by hand (song.globe.glow; 1 = as they are)
       aurora(t) 0..1     star(t) 0..1   (the star on the tree; it lights on one chord)
       hour(t)            the church clock, in hours before midnight: it reaches 0 on cues.globe.midnight
       key(t)             the winding key's angle: wound up in the roll-in, unwinding while it plays
       shakes: [{ t, w }] somebody shook the globe: the big ensemble crashes }

   A song may direct it (data): song.globe = { snow: [[beat, 0..1], …], aurora: [[beat, 0..1], …],
   star: beat, midnight: beat, shake: [[beat, w], …] } — envelopes are straight lines between their
   points. A song that says nothing gets steady snow, thicker while its drums play, a star on its
   last note, and midnight there too.
   ============================================================ */
const PC = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const midiOf = n => { const m = /^([A-G]#?)(-?\d)/.exec(n || ''); return m ? PC[m[1]] + 12 * (+m[2] + 1) : 60; };
export const MAX_BULBS = 1100;
const DT = .1;

export function envelope(points){
  const E = (Array.isArray(points) ? points : []).filter(p => Array.isArray(p) && p.every(Number.isFinite)).sort((a, b) => a[0] - b[0]);
  return x => {
    if (!E.length) return 0;
    if (x <= E[0][0]) return E[0][1];
    for (let i = 1; i < E.length; i++) if (x < E[i][0]){ const [a, u] = E[i - 1], [b, v] = E[i]; return u + (v - u) * (x - a) / (b - a || 1); }
    return E[E.length - 1][1];
  };
}
/** how fast it falls (u/s) and turns (rad/s) at storm s: fall(t) and swirl(t) are their integrals */
export const fallRate = s => 1.5 + 7.5 * s * s, swirlRate = s => .012 + .62 * s ** 2.2;
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

export function solveGlobe(cues){
  const beat = cues?.beat > 0 ? cues.beat : .5, rollT = cues?.rollT ?? 2.6, G = cues?.globe || {};
  const mel = Array.isArray(cues?.melody) ? cues.melody : [];
  const loopBeats = cues?.loopBeats > 0 ? cues.loopBeats : mel.reduce((s, n) => s + n[1], 0) || 32;
  const P = cues?.P > 0 ? cues.P : rollT + loopBeats * beat + 1.2;
  const at = b => rollT + b * beat, start = cues?.start ?? -Infinity;

  // the garland
  let b = 0; const all = [];
  for (const [n, d, v] of mel){ all.push({ t: at(b), midi: midiOf(n), v: v ?? 1, d: d * beat }); b += d; }
  const nb = Math.min(all.length, MAX_BULBS), bulbs = Array.from({ length: nb }, (_, i) => all[Math.floor(i * all.length / nb)]);

  // the weather
  const drums = cues?.drums || {};
  let snowPts = Array.isArray(G.snow) ? G.snow : null;
  if (!snowPts){                                            // (nothing said: thicker where the drums are busy)
    const bars = Math.max(1, Math.ceil(loopBeats / 8)), n = new Array(bars).fill(0);
    for (const l of Object.values(drums)) for (const h of l){ const x = Array.isArray(h) ? h[0] : h, k = Math.floor(x / 8); if (k >= 0 && k < bars) n[k]++; }
    const top = Math.max(1, ...n);
    snowPts = n.map((c, i) => [i * 8 + 4, .22 + .4 * c / top]);
  }
  const list = l => Array.isArray(l) ? l.filter(p => Array.isArray(p) && p.every(Number.isFinite)) : null;   // (a share link's data is untrusted)
  const toT = pts => (list(pts) || []).map(([x, v]) => [at(x), v]);
  const sEnv = envelope(toT(snowPts)), aEnv = envelope(toT(G.aurora)), gEnv = list(G.glow)?.length ? envelope(toT(G.glow)) : () => 1;
  const a0 = rollT - .2, rest = Number.isFinite(G.rest) ? at(G.rest) : at(loopBeats), slow = Math.max(a0, rest - 17);   // (the key: unwinding, then easing to a stop)
  const N = Math.ceil(P / DT) + 1, F = new Float64Array(N + 1), S = new Float64Array(N + 1);
  for (let i = 0; i < N; i++){ const s = sEnv(i * DT + DT / 2); F[i + 1] = F[i] + DT * fallRate(s); S[i + 1] = S[i] + DT * swirlRate(s); }
  const integral = A => t => {
    const l = Math.floor(t / P), x = (t - l * P) / DT, i = Math.min(N - 1, Math.floor(x)), end = P / DT, e = Math.min(N - 1, Math.floor(end));
    const whole = A[e] + (A[e + 1] - A[e]) * (end - e);
    return l * whole + A[i] + (A[i + 1] - A[i]) * (x - i);
  };
  const tau = t => t < 0 ? t : t % P;                        // (the count-in is before everything)
  const starT = at(Number.isFinite(G.star) ? G.star : loopBeats - (mel.at(-1)?.[1] ?? 1));
  const midT = Number.isFinite(G.midnight) ? at(G.midnight) : starT;

  const shakes = (Array.isArray(G.shake) ? G.shake.filter(p => Array.isArray(p) && p.every(Number.isFinite)) : (drums.crash || []).filter(h => (Array.isArray(h) ? h[1] ?? 1 : 1) >= .95).map(h => [Array.isArray(h) ? h[0] : h, .7]))
    .map(([x, w]) => ({ t: at(x), w })).sort((p, q) => p.t - q.t);

  return {
    P, start, bulbs, shakes, starT, midT, beat, rollT,
    storm: t => sEnv(Math.max(0, tau(t))),
    fall: integral(F), swirl: integral(S),
    aurora: t => aEnv(Math.max(0, tau(t))),
    glow: t => gEnv(Math.max(0, tau(t))),
    star: t => { const x = tau(t) - starT; return x < 0 ? 0 : smooth(x / .12) * (1 - smooth((x - (P - starT) + .45) / .4)); },
    hour: t => { const x = tau(t); const d = midT - Math.max(0, x), W = Math.min(9, midT / 2);
      return d <= 0 ? 0 : d < W ? .1 * d / W : .1 + .22 * (d - W) / (midT - W); },   // (nineteen minutes to midnight; the last six go in nine seconds)
    key: t => { const x = tau(t);
      if (x < rollT - .2){ const n = 6, u = Math.max(0, Math.min(1, (x - .1) / (rollT - .3))) * n, k = Math.floor(u); return (k + smooth((u - k) * 1.7)) / n * Math.PI * 4; }   // wound: 6 wrist turns
      const D = Math.max(.01, rest - slow), y = Math.max(0, Math.min(1, (x - slow) / D));
      return Math.PI * 4 - .42 * (Math.min(x, slow) - a0 + D * (y - y * y / 2)); },
  };
}

/** the last shakes at songTime t, newest first → out[k*2] = age (s), out[k*2+1] = weight (K slots; age 99 = none) */
export function lastShakes(g, t, out, K = 3){
  const tau = t < 0 ? t : t % g.P; let k = 0;
  for (let i = g.shakes.length - 1; i >= 0 && k < K; i--){ const s = g.shakes[i]; if (s.t <= tau && tau - s.t < 12){ out[k * 2] = tau - s.t; out[k * 2 + 1] = s.w; k++; } }
  for (; k < K; k++){ out[k * 2] = 99; out[k * 2 + 1] = 0; }
  return out;
}
