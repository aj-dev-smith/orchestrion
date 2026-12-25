/* ============================================================
   TONGUE DRUM voice — pure DSP, deterministic (seeded noise), no AudioContext.
   Steel tongues are tuned so that their second and third modes sit on the octave and the twelfth:
   that harmonic stack is the warmth, and it is what a phone speaker hears when the fundamental is
   under its ~200 Hz roll-off (low notes get more of it). Each mode is a slightly split pair, so the
   tone breathes. The marble adds a soft, round knock, not a click.
   ============================================================ */
import { noteHz } from '../../engine.js';
import { voiceCache } from '../voicecache.js';

export const SR = 32000;                             // 22050–44100
export const DUR = 2.9;                              // seconds
const FADE = .8;                                     // raised-cosine tail (no click at the cut)
const PEAK = .82;                                    // the render's peak (the iOS WAV keeps this level)

/* [ratio to f, amplitude, decay τ (s), split (Hz)] */
const MODES = [[1, 1, 1.25, .5], [2.001, .42, .85, .9], [3.004, .2, .5, 1.3], [4.02, .06, .25, 0], [6.7, .035, .09, 0]];

function rng(seed){ let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1; }

// a BOUNDED cache (never a plain Map): main frees what the next song doesn't use (../voicecache.js)
const cache = voiceCache();

/** id = the note an event plays ('C5'). → { samples: Float32Array, sr } */
export function tongueVoice(id){
  if (cache.has(id)) return cache.get(id);
  const f = noteHz(id), N = Math.round(SR * DUR), out = new Float32Array(N), nyq = SR / 2 - 400;
  const lift = Math.pow(220 / f, .25);               // low tongues ring longer
  const low = Math.max(0, Math.min(1, (220 - f) / 110));   // 0 above A3 … 1 at A2: lean on the octave + twelfth
  for (const [ratio, amp, tau, split] of MODES) for (const side of split ? [-1, 1] : [0]){
    const fm = f * ratio + side * split / 2;
    if (fm > nyq) continue;
    const w = 2 * Math.PI * fm / SR, c = 2 * Math.cos(w), dec = Math.exp(-1 / (tau * lift * SR));
    let a = -Math.sin(w), b = -Math.sin(2 * w);        // sin(n·w) by recurrence, from sin(0)
    let env = amp * (split ? (side < 0 ? .7 : .3) : 1) * (ratio > 1.5 && ratio < 3.5 ? 1 + 1.1 * low : 1);
    for (let i = 0; i < N && env > 1e-5; i++){
      const y = c * a - b; b = a; a = y;
      out[i] += env * y;
      env *= dec;
    }
  }
  // the knock: low-passed noise, ~15 ms
  const R = rng(Math.round(f * 1000));
  let lp = 0;
  for (let i = 0, n = Math.round(SR * .05); i < n; i++){ lp += (R() - lp) * .12; out[i] += .55 * lp * Math.exp(-i / (SR * .009)); }
  const a = Math.round(SR * .003), z = Math.round(SR * FADE);
  for (let i = 0; i < a; i++) out[i] *= i / a;
  for (let i = 0; i < z; i++) out[N - 1 - i] *= .5 - .5 * Math.cos(Math.PI * i / z);
  out[N - 1] = 0;
  let peak = 0;
  for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(out[i]));
  for (let i = 0, k = PEAK / (peak || 1); i < N; i++) out[i] *= k;
  const r = { samples: out, sr: SR };
  cache.set(id, r);
  return r;
}
