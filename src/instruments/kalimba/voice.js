/* ============================================================
   KALIMBA voice — pure DSP, deterministic (seeded noise), no AudioContext.
   A plucked tine is a clamped bar: almost a pure tone (the fundamental) with stray high modes near
   5.4× and 13× that die in a few hundredths of a second. The box answers with a short wooden thump,
   and the bottle-cap rattle that a real kalimba wears buzzes faintly while the tine is loudest.
   ============================================================ */
import { noteHz } from '../../engine.js';
import { voiceCache } from '../voicecache.js';

export const SR = 32000;                             // 22050–44100
export const DUR = 2.2;                              // seconds
const FADE = .4;                                     // raised-cosine tail (no click at the cut)
const PEAK = .82;                                    // the render's peak (the iOS WAV keeps this level)

/* [ratio to f, amplitude, decay τ (s)] */
const MODES = [[1, 1, .95], [2.002, .13, .45], [5.42, .16, .09], [6.31, .07, .06], [13.1, .04, .025]];

function rng(seed){ let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1; }

// a BOUNDED cache (never a plain Map): main frees what the next song doesn't use (../voicecache.js)
const cache = voiceCache();

/** id = the note an event plays ('C5'). → { samples: Float32Array, sr } */
export function tineVoice(id){
  if (cache.has(id)) return cache.get(id);
  const f = noteHz(id), N = Math.round(SR * DUR), out = new Float32Array(N), nyq = SR / 2 - 400;
  const lift = Math.pow(523 / Math.max(f, 100), .3);  // high bars ring a little shorter
  for (const [ratio, amp, tau] of MODES){
    const fm = f * ratio;
    if (fm > nyq) continue;
    const w = 2 * Math.PI * fm / SR, c = 2 * Math.cos(w), dec = Math.exp(-1 / (tau * lift * SR));
    let a = -Math.sin(w), b = -Math.sin(2 * w), env = amp;   // sin(n·w) by recurrence, from sin(0)
    for (let i = 0; i < N && env > 1e-5; i++){
      const y = c * a - b; b = a; a = y;
      out[i] += env * y;
      env *= dec;
    }
  }
  // the box: a thump at its air resonance, and the rattle (the tone itself, clipped and high-passed)
  const wb = 2 * Math.PI * 148 / SR, R = rng(Math.round(f * 1000));
  let lp = 0, prev = 0;
  for (let i = 0, n = Math.round(SR * .5); i < n; i++){
    const t = i / SR, x = out[i], buzz = Math.max(0, x - .42) + Math.min(0, x + .42), hp = buzz - prev;
    prev = buzz; lp += (R() - lp) * .3;
    out[i] += .2 * Math.sin(wb * i) * Math.exp(-t / .045) + .16 * lp * Math.exp(-t / .006) + .5 * hp * Math.exp(-t / .16);
  }
  const a = Math.round(SR * .002), z = Math.round(SR * FADE);
  for (let i = 0; i < a; i++) out[i] *= i / a;                                        // 2 ms attack ramp
  for (let i = 0; i < z; i++) out[N - 1 - i] *= .5 - .5 * Math.cos(Math.PI * i / z);   // tail fade
  out[N - 1] = 0;
  let peak = 0;
  for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(out[i]));
  for (let i = 0, k = PEAK / (peak || 1); i < N; i++) out[i] *= k;
  const r = { samples: out, sr: SR };
  cache.set(id, r);
  return r;
}
