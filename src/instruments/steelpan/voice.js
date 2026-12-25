/* ============================================================
   STEEL PAN voice — pure DSP, deterministic (seeded noise), no AudioContext.
   A field is hammered until its second and third modes are the octave and the twelfth, and in a pan
   those two are not colour, they are most of the note. The marble only sets the first mode going:
   the steel is thin and bends far, so it pushes the octave and then the twelfth up out of the first
   mode over the next tenth of a second. That is the bloom, and here the octave ends up louder than
   the fundamental. While it still bends far the field is also a little stiffer, so the pitch starts
   high and settles, and because it follows the SQUARE of the swing it settles fast and then holds.
   Last, the pan is one sheet: the field a fifth away answers, quietly and late.
   ============================================================ */
import { noteHz, noteNum } from '../../engine.js';
import { voiceCache } from '../voicecache.js';

export const SR = 32000;
export const DUR = 2.3;
const FADE = .5, PEAK = .74;
export const SETTLE = .011;                          // how far sharp the hardest-bent moment is (about 19 cents)

function rng(seed){ let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1; }
const cache = voiceCache();                          // bounded to the song in use (../voicecache.js)

/** id = the note an event plays ('C5'). → { samples: Float32Array, sr } */
export function panVoice(id){
  if (cache.has(id)) return cache.get(id);
  const f = noteHz(id), hi = Math.max(0, Math.min(1, (noteNum(id) - 60) / 28)), N = Math.round(SR * DUR), out = new Float32Array(N), nyq = SR / 2 - 800;
  const tau = .78 - .4 * hi;                         // small, stiff fields ring shorter
  // [ratio, level, decay (s), bloom (s), beat (Hz): a field is never quite round, so a mode is a close pair]
  const modes = [
    [1, .62, tau, 0, .5], [2, .95, tau * .74, .055, 1.7], [3, .46, tau * .5, .032, 2.6], [4.01, .2, tau * .32, .02, 0],
    [5.03, .09, tau * .2, .008, 0], [6.6, .06, .06, 0, 0], [9.2, .045, .03, 0, 0],
    [1.4983, .05, tau * 1.1, .22, 0], [2.9966, .035, tau * .9, .26, 0],                // the neighbour a fifth round the pan
  ].filter(m => m[0] * f < nyq);
  // the phase of the settling pitch: f·(1 + SETTLE·e^(−2t/T)), integrated in closed form
  const T = .14, w = 2 * Math.PI * f / SR;
  const st = modes.map(([, level, d, bloom]) => ({ e: level, k: Math.exp(-1 / (d * SR)), b: 1, kb: bloom ? Math.exp(-1 / (bloom * SR)) : 0 }));
  const drift = SETTLE * (T / 2) * SR;
  let g = 1; const kg = Math.exp(-2 / (T * SR));
  for (let i = 0; i < N; i++){
    const ph = w * (i + drift * (1 - g)); g *= kg;
    let x = 0;
    for (let m = 0; m < modes.length; m++){
      const s = st[m]; if (s.e < 2e-5) continue;
      const beat = modes[m][4], wob = beat ? 1 - .22 * (1 - Math.cos(2 * Math.PI * beat * i / SR)) / 2 : 1;
      x += s.e * (s.kb ? 1 - s.b : 1) * wob * Math.sin(ph * modes[m][0]);
      s.e *= s.k; s.b *= s.kb;
    }
    out[i] = x;
  }
  // the marble on steel: a short bright tick
  const R = rng(Math.round(f * 1000)); let lp = 0, p1 = 0;
  for (let i = 0, n = Math.round(SR * .025); i < n; i++){ const z = R(); lp += (z - lp) * .55; const b = lp - p1; p1 = lp; out[i] += .3 * b * Math.exp(-i / (SR * .0035)); }
  const a = Math.round(SR * .0012), z = Math.round(SR * FADE);
  for (let i = 0; i < a; i++) out[i] *= i / a;
  for (let i = 0; i < z; i++) out[N - 1 - i] *= .5 - .5 * Math.cos(Math.PI * i / z);
  out[N - 1] = 0;
  let peak = 0;
  for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(out[i]));
  for (let i = 0, k = PEAK / (peak || 1); i < N; i++) out[i] *= k;
  const v = { samples: out, sr: SR };
  cache.set(id, v);
  return v;
}
