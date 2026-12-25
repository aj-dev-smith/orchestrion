/* ============================================================
   THEREMIN voice — pure DSP, deterministic, no AudioContext.
   Two heterodyned oscillators through a warm tube stage: nearly a sine, with a soft second and third
   harmonic (more of them low down, where a phone speaker loses the fundamental). The pitch is read
   from solve.js pitchOf(), the function that places the marble: the slide and the vibrato you hear
   are the ones you see. Each note is rendered at its own length, so it is the same on every path.
   ============================================================ */
import { voiceCache } from '../voicecache.js';
import { parseId, pitchOf, VIB_HZ } from './solve.js';

export const SR = 22050;
const ATT = .035, REL = .14, REL_LEGATO = .05;       // a legato note hands over to the next one's attack
const LEVEL = .5;                                    // a sustained tone: well under the struck voices' peaks
const STEP = 32;                                     // the pitch is read every STEP samples and ramped between

const cache = voiceCache();                          // bounded to the song in use (../voicecache.js)

export function thereminVoice(id){
  if (cache.has(id)) return cache.get(id);
  const r = parseId(id), rel = r.legato ? REL_LEGATO : REL, N = Math.round(SR * (r.hold + rel)), out = new Float32Array(N);
  const hz = x => 440 * Math.pow(2, (pitchOf(r, Math.min(x, r.hold)) - 69) / 12);
  const low = Math.max(0, Math.min(1, (64 - r.n) / 16)), a2 = .26 + .34 * low, a3 = .09 + .2 * low, a4 = .03 + .06 * low;
  const norm = LEVEL / (1 + .6 * (a2 + a3 + a4));
  let ph = 0, f0 = hz(0);
  for (let i = 0; i < N; i += STEP){
    const f1 = hz((i + STEP) / SR), n = Math.min(STEP, N - i);
    for (let k = 0; k < n; k++){
      ph += 2 * Math.PI * (f0 + (f1 - f0) * k / STEP) / SR;
      const s = Math.sin(ph), c = Math.cos(ph), s2 = 2 * s * c, c2 = 1 - 2 * s * s;
      const x = (i + k) / SR, a = Math.min(1, x / ATT), z = Math.min(1, (r.hold + rel - x) / rel);
      // the loudness leans a little with the vibrato, as a hand's does
      out[i + k] = norm * a * a * (3 - 2 * a) * z * z * (3 - 2 * z) * (1 + .05 * Math.sin(2 * Math.PI * VIB_HZ * x) * Math.min(1, x))
        * (s + a2 * s2 + a3 * (s2 * c + c2 * s) + a4 * 2 * s2 * c2);
    }
    f0 = f1;
    if (ph > 1e4) ph %= 2 * Math.PI;
  }
  out[N - 1] = 0;
  const v = { samples: out, sr: SR };
  cache.set(id, v);
  return v;
}
