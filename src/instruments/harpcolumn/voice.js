/* ============================================================
   HARP COLUMN voice — a concert harp. Pure DSP, deterministic (seeded noise), no AudioContext.
   Not the autoharp's wire: gut strings, let go by something soft and round near the middle. So the
   partials are the string's own at that pluck point (sin(kπβ)), rolled off early by the width of the
   marble's grip, each dying at its own rate (the basses ring for seconds, the trebles are dry), every one
   in two stages: the string empties into the soundboard fast, then its other plane rings on. Under it the
   soundboard's own knock, two low wooden modes, and a breath of skin on string.
   ============================================================ */
import { noteHz, noteNum } from '../../engine.js';
import { voiceCache } from '../voicecache.js';
import { LO, HI, NOTE_RE } from './solve.js';

export const SR = 24000;                             // 22050–44100
const PEAK = .62;                                    // the render's peak (the iOS WAV keeps this level)
const BETA = .4;                                     // the pluck point, as a share of the string
export const durOf = note => 4.6 - 2.4 * (noteNum(note) - LO) / (HI - LO);   // seconds

function rng(seed){ let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1; }

// a BOUNDED cache (never a plain Map): main frees what the next song doesn't use (../voicecache.js)
const cache = voiceCache();

/** id = the note an event plays ('C5'). → { samples: Float32Array, sr } */
export function harpVoice(id){
  if (cache.has(id)) return cache.get(id);
  const note = NOTE_RE.test(String(id)) ? id : 'C4', f = noteHz(note), hi = (noteNum(note) - LO) / (HI - LO);
  const N = Math.round(SR * durOf(note)), out = new Float32Array(N), R = rng(Math.round(f * 1000));
  const soft = 2900 + 5 * f * hi, t60 = 7.5 * Math.pow(2, -2.3 * hi), B = 6e-5 * (1 + 6 * hi);   // grip roll-off (Hz), ring of the fundamental (s), stiffness
  // the soundboard speaks best from 150 Hz to 1 kHz: a gentle, fixed shape over frequency
  const board = fk => 1 / (1 + (95 / fk) ** 2) * (1 + .5 * Math.exp(-(((Math.log2(fk / 330)) / .8) ** 2)));
  for (let k = 1; k <= 28; k++){
    const fk = k * f * Math.sqrt(1 + B * k * k);
    if (fk > 9000) break;
    const amp = Math.abs(Math.sin(Math.PI * k * BETA)) / k ** 1.05 * Math.exp(-((fk / soft) ** 1.1)) * board(fk);
    if (amp < 2e-4) continue;
    const slow = t60 / (1 + (fk / 1500) ** 1.1 * .45 + .1 * (k - 1)) / 6.91, fast = slow * .22, det = .16 + .05 * k;
    for (const [a0, tau, df] of [[.55, fast, 0], [.45, slow, det]]){
      const w = 2 * Math.PI * (fk + df) / SR, c = 2 * Math.cos(w), dec = Math.exp(-1 / (tau * SR));
      let a = -Math.sin(w), b = -Math.sin(2 * w), env = amp * a0;      // sin(n·w) by recurrence
      for (let i = 0; i < N && env > 1e-5; i++){ const y = c * a - b; b = a; a = y; out[i] += env * y; env *= dec; }
    }
  }
  // the knock of the soundboard and the marble leaving the string
  const kn = .1 + .1 * hi;
  for (const [fb, tau, g] of [[118, .05, .8], [236, .035, .6]]) for (let i = 0, n = Math.round(SR * .3); i < n; i++) out[i] += kn * g * Math.sin(2 * Math.PI * fb * i / SR) * Math.exp(-i / (SR * tau));
  let l1 = 0, l2 = 0;
  for (let i = 0, n = Math.round(SR * .04); i < n; i++){ const x = R(); l1 += (x - l1) * .35; l2 += (x - l2) * .06; out[i] += .2 * (l1 - l2) * Math.exp(-i / (SR * .006)); }
  const a = Math.round(SR * .003), z = Math.round(N * .3);
  for (let i = 0; i < a; i++) out[i] *= .5 - .5 * Math.cos(Math.PI * i / a);           // a finger's soft edge, not a pick's
  for (let i = 0; i < z; i++) out[N - 1 - i] *= .5 - .5 * Math.cos(Math.PI * i / z);   // tail fade
  out[N - 1] = 0;
  let peak = 0;
  for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(out[i]));
  for (let i = 0, g = PEAK / (peak || 1); i < N; i++) out[i] *= g;
  const r = { samples: out, sr: SR };
  cache.set(id, r);
  return r;
}
