/* ============================================================
   HAND-BELL voice — pure DSP, deterministic (seeded noise), no AudioContext.
   An English handbell is tuned so that its second mode is a TWELFTH above the first (3:1), and little
   else speaks: a clear fundamental, that sweet twelfth, a few faint high modes at the strike. Each of
   the two main modes is a doublet (a bell is never perfectly round), so the tone shimmers slowly.
   'C5~1' = the same bell damped by its felt cup after 1 s (../sustain.js).
   ============================================================ */
import { noteHz } from '../../engine.js';
import { splitBucket, cutHold, relFor } from '../sustain.js';
import { voiceCache } from '../voicecache.js';

export const SR = 24000;                             // 22050–44100
export const DUR = 4;                              // seconds
const FADE = 1;                                     // raised-cosine tail (no click at the cut)
const PEAK = .72;                                    // the render's peak (the iOS WAV keeps this level)

/* [ratio to f, amplitude, decay τ (s), doublet beat (Hz)] */
const MODES = [[1, 1, 2.1, .7], [3.0, .34, 1.1, 1.3], [2.0, .05, 1.2, 0], [4.2, .07, .35, 0], [6.3, .06, .2, 0], [9.6, .035, .08, 0]];

function rng(seed){ let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1; }

// a BOUNDED cache (never a plain Map): main frees what the next song doesn't use (../voicecache.js)
const cache = voiceCache();

/** id = the note an event plays ('C5'). → { samples: Float32Array, sr } */
export function bellVoice(id){
  if (cache.has(id)) return cache.get(id);
  const bk = splitBucket(id);
  if (bk.hold){
    const v = { samples: cutHold(bellVoice(bk.base).samples, SR, bk.hold, relFor(bk.hold, .35)), sr: SR };
    cache.set(id, v);
    return v;
  }
  const f = noteHz(id), N = Math.round(SR * DUR), out = new Float32Array(N), nyq = SR / 2 - 400;
  const lift = Math.pow(523 / Math.max(f, 100), .3);  // high bars ring a little shorter
  for (const [ratio, amp, tau, beat] of MODES) for (const side of beat ? [-1, 1] : [0]){
    const fm = f * ratio + side * beat / 2;
    if (fm > nyq) continue;
    const w = 2 * Math.PI * fm / SR, c = 2 * Math.cos(w), dec = Math.exp(-1 / (tau * lift * SR));
    let a = -Math.sin(w), b = -Math.sin(2 * w), env = amp * (beat ? (side < 0 ? .72 : .28) : 1);   // sin(n·w) by recurrence
    for (let i = 0; i < N && env > 1e-5; i++){
      const y = c * a - b; b = a; a = y;
      out[i] += env * y;
      env *= dec;
    }
  }
  const R = rng(Math.round(f * 1000));
  let lp = 0;                                            // the leather-faced clapper: a soft tap
  for (let i = 0, n = Math.round(SR * .03); i < n; i++){ lp += (R() - lp) * .4; out[i] += .22 * lp * Math.exp(-i / (SR * .004)); }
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
