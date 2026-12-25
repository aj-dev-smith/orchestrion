/* ============================================================
   GLASS HARP voice — pure DSP, deterministic, no AudioContext.
   A rubbed wine glass is close to a pure sine: friction locks to the rim's lowest mode and swells it
   slowly. What makes it glass and not a test tone:
   · the shimmer: the mode's four nodes travel round with the marble, so a listener hears the tone
     swell four times a turn. The rate is solve.js's own ω: the orbit you see
   · the wet rub: a thread of narrow noise at the pitch and its octave, grabbing with the shimmer
   · a small touch of water on glass at the start, a soft ring when the marble leaves
   Held notes fire duration buckets ('E5~1', ../sustain.js) for the iOS sample path.
   ============================================================ */
import { noteHz } from '../../engine.js';
import { splitBucket, cutHold, relFor } from '../sustain.js';
import { voiceCache } from '../voicecache.js';
import { glassOf, HOLD_MAX } from './solve.js';

export const SR = 22050, REL = .6;
const LEVEL = .46, ATT = .07;
const cache = voiceCache();                          // bounded to the song in use (../voicecache.js)

export function glassVoice(id){
  if (cache.has(id)) return cache.get(id);
  const { base, hold } = splitBucket(id);
  let v;
  if (hold) v = { samples: cutHold(glassVoice(base).samples, SR, hold, relFor(hold, REL)), sr: SR };
  else {
    const f = noteHz(base), Q = glassOf(base), N = Math.round(SR * (HOLD_MAX + REL)), out = new Float32Array(N);
    const low = Math.max(0, Math.min(1, (72 - Q.n) / 17));       // small speakers lose the low fundamentals
    const a2 = .05 + .2 * low, a3 = .018 + .07 * low;
    const w = 2 * Math.PI * f / SR, wm = 4 * Q.omega / SR, wd = 2 * Math.PI * .31 / SR;
    let seed = (Q.n * 7919) >>> 0;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1; };
    // the rub: noise through two narrow resonators (f and 2f)
    const res = (fr, bw) => { const R = Math.exp(-Math.PI * bw / SR); return { b: 2 * R * Math.cos(2 * Math.PI * fr / SR), c: -R * R, k: Math.sin(2 * Math.PI * fr / SR) * Math.sqrt(2 * (1 - R * R)), y1: 0, y2: 0 }; };
    const r1 = res(f, 38), r2 = res(2.02 * f, 160), step = (r, x) => { const y = r.k * x + r.b * r.y1 + r.c * r.y2; r.y2 = r.y1; r.y1 = y; return y; };
    let hp = 0;
    for (let i = 0; i < N; i++){
      const x = i / SR, env = 1 - Math.exp(-x / ATT), sw = env * env * (.86 + .14 * (1 - Math.exp(-x / 1.1)));
      const mod = .5 - .5 * Math.cos(wm * i), am = 1 - .2 * mod;
      const ph = w * i + .12 * Math.sin(wd * i), n = rnd(), tick = n * Math.exp(-x / .004); hp += .45 * (tick - hp);
      const rub = .09 * step(r1, n) + .045 * step(r2, n), si = Math.sin(ph), co = Math.cos(ph), s2 = 2 * si * co;
      out[i] = LEVEL * (sw * (am * (si + a2 * s2 + a3 * (s2 * co + (1 - 2 * si * si) * si)) + (.4 + .6 * mod) * rub) + .16 * (tick - hp) * Math.min(1, x / .0008));
    }
    const h = Math.round(SR * HOLD_MAX);
    for (let i = h; i < N; i++){ const u = (i - h) / (N - 1 - h); out[i] *= Math.exp(-3 * u) * (1 - u * u); }
    v = { samples: out, sr: SR };
  }
  cache.set(id, v);
  return v;
}
