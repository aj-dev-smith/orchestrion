/* ============================================================
   XYLOPHONE voice — pure DSP, deterministic (seeded noise), no AudioContext.
   A rosewood bar undercut so that its second mode is tuned to the TWELFTH (3:1, "quint tuning"; a
   marimba's is 4:1), which is what makes a xylophone bark. Short, dry and bright: wood soaks up its
   high modes within a few hundredths of a second, and the hard marble adds a click.
   ============================================================ */
import { noteHz } from '../../engine.js';
import { voiceCache } from '../voicecache.js';

export const SR = 32000;                             // 22050–44100
export const DUR = 1.3;                              // seconds
const FADE = .4;                                     // raised-cosine tail (no click at the cut)
const PEAK = .82;                                    // the render's peak (the iOS WAV keeps this level)

/* [ratio to f, amplitude, decay τ (s)] */
const MODES = [[1, 1, .3], [3, .5, .12], [6.1, .2, .045], [9.9, .1, .02]];

function rng(seed){ let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1; }

// a BOUNDED cache (never a plain Map): main frees what the next song doesn't use (../voicecache.js)
const cache = voiceCache();

/** id = the note an event plays ('C5'). → { samples: Float32Array, sr } */
export function barVoice(id){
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
  const R = rng(Math.round(f * 1000));
  let prev = 0;
  for (let i = 0, n = Math.round(SR * .02); i < n; i++){ const x = R(), hp = x - .6 * prev; prev = x; out[i] += .3 * hp * Math.exp(-i / (SR * .0022)); }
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
