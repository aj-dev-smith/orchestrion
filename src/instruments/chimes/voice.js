/* ============================================================
   CHIME voice — pure DSP, deterministic (seeded noise), no AudioContext.
   A hung tube is a free-free bar: its modes sit near (2n+1)², a touch flat at the top because the
   tube is thick (Timoshenko: r / (1 + β·r)). Nothing vibrates at the note itself. The ear hears a
   STRIKE NOTE because modes 4, 5, 6 fall at 2 : 2.93 : 4 of a fundamental that is not there.
   Voiced as a church chime under a rawhide mallet: slow dark hum modes that outlast everything, long
   strike-note modes that warble (each a doublet, a tube is never quite round), a short clang, a thud.
   'C4~1' = the same tube stopped by its felt jaws after 1 s (../sustain.js).
   ============================================================ */
import { noteHz } from '../../engine.js';
import { splitBucket, cutHold, relFor } from '../sustain.js';
import { voiceCache } from '../voicecache.js';

export const SR = 24000;                             // 22050–44100
export const DUR = 5.4;                              // seconds
const FADE = 1.8;                                    // raised-cosine tail
const PEAK = .6;                                     // the render's peak (the iOS WAV keeps this level)
const BETA = .000511;                                // the thickness correction that puts mode 6 on 2 × mode 4

const bar = n => { const r = (2 * n + 1) ** 2; return r / (1 + BETA * r); };
/* mode n, amplitude, decay τ (s), doublet beat (Hz) → its ratio to the strike note */
export const MODES = [[1, .05, 5, 0], [2, .2, 5, .35], [3, .22, 4.2, .5], [4, .62, 3.2, .8], [5, .5, 2.3, 1.1], [6, .3, 1.5, 1.5],
  [7, .12, .7, 0], [8, .09, .35, 0], [9, .08, .16, 0], [10, .07, .09, 0], [11, .05, .06, 0]].map(([n, ...r]) => [2 * bar(n) / bar(4), ...r]);

function rng(seed){ let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1; }

// a BOUNDED cache (never a plain Map): main frees what the next song doesn't use (../voicecache.js)
const cache = voiceCache();

/** id = the note an event plays ('C4'), or its damped form ('C4~1'). → { samples: Float32Array, sr } */
export function chimeVoice(id){
  if (cache.has(id)) return cache.get(id);
  const bk = splitBucket(id);
  if (bk.hold){
    const v = { samples: cutHold(chimeVoice(bk.base).samples, SR, bk.hold, relFor(bk.hold, .4)), sr: SR };
    cache.set(id, v);
    return v;
  }
  const f = noteHz(id), N = Math.round(SR * DUR), out = new Float32Array(N), nyq = SR / 2 - 400;
  const lift = Math.pow(330 / Math.max(f, 100), .3);   // short tubes ring a little shorter
  MODES.forEach(([ratio, amp, tau, beat], m) => {
    for (const side of beat ? [-1, 1] : [0]){
      const fm = f * ratio + side * beat / 2;
      if (fm > nyq) continue;
      const w = 2 * Math.PI * fm / SR, c = 2 * Math.cos(w), dec = Math.exp(-1 / (tau * lift * SR)), ph = m * 2.1;
      let a = Math.sin(ph - w), b = Math.sin(ph - 2 * w), env = amp * (beat ? (side < 0 ? .68 : .32) : 1);   // a sine by recurrence
      for (let i = 0; i < N && env > 1e-5; i++){ const y = c * a - b; b = a; a = y; out[i] += env * y; env *= dec; }
    }
  });
  const R = rng(Math.round(f * 1000));
  let lp = 0;                                            // the rawhide face: a dull knock
  for (let i = 0, n = Math.round(SR * .06); i < n; i++){ lp += (R() - lp) * .16; out[i] += .9 * lp * Math.exp(-i / (SR * .009)); }
  const a = Math.round(SR * .0025), z = Math.round(SR * FADE);
  for (let i = 0; i < a; i++) out[i] *= i / a;                                        // the attack ramp
  for (let i = 0; i < z; i++) out[N - 1 - i] *= .5 - .5 * Math.cos(Math.PI * i / z);   // tail fade
  out[N - 1] = 0;
  let peak = 0;
  for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(out[i]));
  for (let i = 0, k = PEAK / (peak || 1); i < N; i++) out[i] *= k;
  const r = { samples: out, sr: SR };
  cache.set(id, r);
  return r;
}
