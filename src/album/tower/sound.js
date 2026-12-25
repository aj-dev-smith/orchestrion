/* ============================================================
   THE SOUND OF A RIDE, made offline from the solved list of strikes: the engine's own pure voices, placed where they
   are struck, in open air (a long soft echo off the cloud); under them a bed that is only physics: the marble rolling
   (its rumble rises with its speed, its ticks are the sleepers it really crosses), the wind of its own motion (v² × the
   air's density) and the weather it stands in. Pure up to the last mix (OfflineAudioContext, for the echo).
   strike = { t, voice, note, vel, p, gain? }   voice: a key below, or 'x' with samples: { samples, sr }
   ============================================================ */
import { bellVoice as handbells } from '../../instruments/handbells/voice.js';
import { bellVoice as bells } from '../../instruments/bells/voice.js';
import { chimeVoice } from '../../instruments/chimes/voice.js';
import { barVoice } from '../../instruments/staircase/voice.js';
import { tineVoice } from '../../instruments/kalimba/voice.js';
import { tongueVoice } from '../../instruments/tonguedrum/voice.js';
import { bowlVoice } from '../../instruments/bowls/voice.js';
import { glassVoice } from '../../instruments/glassharp/voice.js';
import { grandVoice } from '../../instruments/dulcimer/voice.js';
import { marimbaVoice } from '../../instruments/marimba/voice.js';
import { renderTine } from '../../instruments/musicbox/voice.js';
import { vibesVoice } from '../../instruments/turntable/voice.js';
import { organVoice } from '../../instruments/organ/voice.js';
import { harpVoice } from '../../instruments/harpcolumn/voice.js';
import { bassVoice } from '../../instruments/bass/voice.js';
import { hornVoice } from '../../instruments/horns/voice.js';
import { masterFilm } from '../../film/master.js';
import { RM, clamp, sub, dot, len, norm, cross, nameOf, midiOf, smooth } from './path.js';

// The engine's bells and chimes sound an octave over the note they are given. Here a name is what is HEARD: `bells` and `chimes` are given
// the note an octave down; `bells8`, `chimes8` are the engine's own, an octave over the name on purpose (a colour on top of a tune).
const down = f => n => f(nameOf(midiOf(n) - 12));
export const VOICES = { handbells, bells: down(bells), chimes: down(chimeVoice), bells8: bells, chimes8: chimeVoice, bars: barVoice, kalimba: tineVoice, tongue: tongueVoice, bowls: bowlVoice, glass: glassVoice, grand: grandVoice, marimba: marimbaVoice, musicbox: renderTine, vibes: vibesVoice, organ: organVoice, harp: harpVoice, bass: bassVoice, horns: hornVoice };
export const SR = 48000;
const noise = s => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

/** a click of metal: a latch, a cup, a wheel letting go one tooth */
const clicks = new Map();
export function click(f = 1900, d = .05, hard = .5){ const k = `${f}|${d}|${hard}`; if (clicks.has(k)) return clicks.get(k); const n = Math.round(SR * Math.max(.08, d * 5)), o = new Float32Array(n), r = noise(f | 0); let lp = 0; for (let i = 0; i < n; i++){ const t = i / SR; lp += (r() - lp) * hard; o[i] = .5 * lp * Math.exp(-t * 420) + (.5 * Math.sin(6.2832 * f * t) + .3 * Math.sin(6.2832 * f * 2.63 * t) * Math.exp(-t * 60) + .25 * Math.sin(6.2832 * f * .37 * t)) * Math.exp(-t / d) * Math.min(1, t * 4000); } const v = { samples: o, sr: SR }; clicks.set(k, v); return v; }

export function layStrikes(strikes, P, cam){
  const n = Math.ceil(P * SR), dry = [new Float32Array(n), new Float32Array(n)], wet = [new Float32Array(n), new Float32Array(n)];
  for (const s of strikes){ const v = s.samples ? s : (s.voice === 'click' ? click(s.f, s.d, s.hard) : VOICES[s.voice](s.note)); let pan = s.pan ?? 0, far = 0;
    if (s.p && cam){ const c = cam(s.t), f = norm(sub(c.aim, c.eye)), r = norm(cross(f, [0, 1, 0])), d = sub(s.p, c.eye), z = Math.max(.5, dot(d, f)); pan = s.pan ?? .6 * Math.tanh(dot(d, r) / (z * Math.tan(c.fov * Math.PI / 360) * 1.78) * .8); far = clamp((len(d) - 14) / 160); }
    const g = (s.gain ?? 1) * (s.vel ?? .8) * (1 - .45 * far), a = (pan + 1) * Math.PI / 4, L = Math.cos(a) * g, R = Math.sin(a) * g, w = (s.echo ?? .32) + .3 * far, i0 = Math.round(s.t * SR), q = v.sr / SR, m = Math.min(n - i0, Math.floor((v.samples.length - 2) / q)), stop = s.dur ? s.dur * SR : Infinity;
    for (let i = Math.max(0, -i0); i < m; i++){ const x = i * q, j = x | 0, u = x - j; let y = v.samples[j] * (1 - u) + v.samples[j + 1] * u; if (i > stop) y *= Math.exp(-(i - stop) / (SR * .12)); dry[0][i0 + i] += y * L; dry[1][i0 + i] += y * R; wet[0][i0 + i] += y * w * (L * .8 + R * .2); wet[1][i0 + i] += y * w * (R * .8 + L * .2); } }
  return { dry, wet };
}
/** state(t) → { roll 0..1, v: its speed, wind 0..1, tone Hz, rain, water, hum … } at 100 Hz, read smoothly */
export function layBed(state, P){
  const n = Math.ceil(P * SR), out = [new Float32Array(n), new Float32Array(n)], C = 100, N = Math.ceil(P * C) + 2, K = Array.from({ length: N }, (_, i) => state(Math.min(P, i / C)));
  const at = (k, x) => { const i = Math.min(N - 2, x | 0), u = x - i; return (K[i][k] || 0) * (1 - u) + (K[i + 1][k] || 0) * u; };
  for (let c = 0; c < 2; c++){ const r = noise(77 + c * 991), r2 = noise(5 + c * 77), r3 = noise(900 + c); let b1 = 0, l1 = 0, b2 = 0, l2 = 0, b3 = 0, l3 = 0, lp = 0, lr = 0, wl = 0; const o = out[c];
    let roll = 0, v = 0, wind = 0, rain = 0, water = 0, gust = 0, fire = 0;
    for (let i = 0; i < n; i++){ if (!(i & 31)){ const x = i / SR * C; roll = at('roll', x); v = at('v', x); wind = at('wind', x); rain = at('rain', x); water = at('water', x); fire = at('fire', x); const t = i / SR; gust = 1 + .35 * Math.sin(t * 1.7 + c) * Math.sin(t * .63 + 1 + c * .7) + .15 * Math.sin(t * 4.1 + c * 2); }
      const w = r(), p = r2(); let y = 0;
      if (roll > .001){ const f = 2 * Math.sin(Math.PI * Math.min(2600, 130 + v * 34) / SR), q = .55; const h = w - l1 - q * b1; b1 += f * h; l1 += f * b1; const f2 = 2 * Math.sin(Math.PI * Math.min(5200, 620 + v * 92) / SR), h2 = w - l2 - .5 * b2; b2 += f2 * h2; l2 += f2 * b2; y += (b1 * .20 + b2 * .055) * roll; }
      lp += (p - lp) * .035; if (wind > .001){ const f = 2 * Math.sin(Math.PI * Math.min(2400, (170 + 900 * wind) * gust) / SR), h = lp * 6 - l3 - .8 * b3; b3 += f * h; l3 += f * b3; y += (l3 * .32 + b3 * .22) * wind * gust; }
      if (rain > .001){ const z = r3(); lr += (z - lr) * .5; y += (z - lr) * .055 * rain * (1 + .3 * Math.sin(i * 1e-4)) + (Math.abs(p) > .9994 ? p * .25 * rain : 0); }
      if (water > .001 || fire > .001){ wl += (w - wl) * (.006 + .012 * fire); y += wl * (1.1 * water + 1.6 * fire); }
      o[i] += y; } }
  return out;
}
/** the usual bed: read off the path (rails tick at their sleepers) and the climate */
/* cam: hear it from the eye (the marble's own wind and rumble fade with distance; the still air does not). tone(t): the rumble's pitch, 1 if unsaid */
export function bedState(path, { air = () => 1, still = () => .05, roll = 1, wind = 1, tone = null, cam = null, extra = null } = {}){ return t => { const { v, kind, p } = path.at(t), s = len(v), on = kind === 'rail' || kind === 'vortex', near = cam ? 1 / (1 + (len(sub(cam(t).eye, p)) / 60) ** 1.2) : 1, r = typeof roll === 'function' ? roll(t) : roll; return { roll: on ? r * near * Math.min(1, (s / 16) ** .9) : 0, v: s * (tone ? tone(t) : 1), wind: Math.min(1.4, still(t) + (kind === 'hold' ? 0 : near * wind * (s / 46) ** 1.7 * air(t))), ...(extra ? extra(t) : {}) }; }; }
export function sleepers(path, pitch = 1.1, g = .05){ const out = []; for (const q of path.pieces){ if (q.kind !== 'rail') continue; let n = Math.ceil((q.s(q.t0) + pitch / 2) / pitch); const T = q.t1 - q.t0; for (let i = 1, a = q.s(q.t0); i <= T * 400; i++){ const t = q.t0 + i / 400, s = q.s(t); while (s >= (n + .5) * pitch && a < (n + .5) * pitch){ const sp = q.speed(t); out.push({ t, voice: 'click', f: 1300 + (n % 3) * 170, d: .012, hard: .35, vel: g * Math.min(1.2, .3 + sp / 22), p: q.at(t).p, echo: .12 }); n++; } a = s; } } return out; }

/** how loud it is (ITU-R BS.1770: K weighting, gated) in LUFS */
export function loudness(ch, sr = SR){
  const bi = (b, a) => x => { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++){ const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  const hs = bi([1.53512485958697, -2.69169618940638, 1.19839281085285], [-1.69065929318241, .73248077421585]), hp = bi([1, -2, 1], [-1.99004745483398, .99007225036621]), K = ch.map(c => hp(hs(c)));   // (the coefficients are for 48 kHz)
  const W = Math.round(sr * .4), H = Math.round(sr * .1), E = []; for (let i = 0; i + W <= K[0].length; i += H){ let e = 0; for (const c of K) for (let j = i; j < i + W; j++) e += c[j] * c[j]; E.push(e / W); }
  const L = e => -.691 + 10 * Math.log10(e + 1e-12), avg = l => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), g1 = E.filter(e => L(e) > -70), r = L(avg(g1)) - 10; return L(avg(g1.filter(e => L(e) > r)));
}

/** everything → an AudioBuffer of P seconds. leg solution: { path, strikes, P, cam, bed } */
export async function renderSound(S, { from = 0, secs = S.P } = {}){
  const { dry, wet } = layStrikes([...S.strikes, ...sleepers(S.path, 1.1, S.sleepers ?? .05)].filter(s => s.voice || s.samples), S.P, S.cam), bed = layBed(S.bed || bedState(S.path, { cam: S.cam, ...S.bedOpts }), S.P), n = dry[0].length;
  // the bed lies a set way under the tune in every ride: `bedLufs` in the finished mix (−29 if unsaid). bedGain, if given, sets it by hand instead
  const under = S.bedGain ?? Math.min(12, 10 ** (((S.bedLufs ?? -29) - (S.lufs ?? -16) + loudness(dry) - loudness(bed)) / 20));
  for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) dry[c][i] += bed[c][i] * under;
  const off = new OfflineAudioContext(2, n, SR), buf = a => { const b = off.createBuffer(2, n, SR); b.copyToChannel(a[0], 0); b.copyToChannel(a[1], 1); const s = off.createBufferSource(); s.buffer = b; s.start(); return s; };
  const secsR = S.echo ?? 3.4, m = Math.round(SR * secsR), ir = off.createBuffer(2, m, SR); for (let c = 0; c < 2; c++){ const d = ir.getChannelData(c), r = noise(31 + c * 77); let y = 0; for (let i = 0; i < m; i++){ const t = i / SR; y += (.42 - .34 * Math.min(1, t / secsR)) * (r() - y); d[i] = y * Math.exp(-6.9 * t / secsR) * Math.min(1, Math.max(0, t - .018) * 40) * .34; } }
  const conv = off.createConvolver(); conv.normalize = false; conv.buffer = ir; const wg = off.createGain(); wg.gain.value = S.wet ?? .16; buf(wet).connect(conv); conv.connect(wg); const out = off.createGain(); out.gain.value = S.gain ?? 1; wg.connect(out); buf(dry).connect(out);
  out.connect(off.destination); const got = await off.startRendering(), all = [got.getChannelData(0), got.getChannelData(1)], lift = 10 ** (((S.lufs ?? -16) - loudness(all, SR)) / 20); for (const c of all) for (let i = 0; i < n; i++) c[i] *= lift;
  masterFilm(all, SR, {}, x => x, .8); const again = 10 ** (clamp((S.lufs ?? -16) - loudness(all, SR), 0, 3) / 20); for (const c of all) for (let i = 0; i < n; i++) c[i] = Math.max(-.89, Math.min(.89, c[i] * Math.min(again, 1.11)));   // (every ride at one loudness: the cutter joins them)
  // S.out = { t, db }: from t to the end it goes down to db below itself (the album's last ride: into the level of its first)
  if (S.out) for (const c of all) for (let i = Math.round(S.out.t * SR); i < n; i++) c[i] *= 10 ** (S.out.db * smooth(S.out.t, S.P, i / SR) / 20);
  const a = Math.round(from * SR), k = Math.round(secs * SR), res = new AudioBuffer({ numberOfChannels: 2, sampleRate: SR, length: k }); for (let c = 0; c < 2; c++) res.copyToChannel(all[c].subarray(a, a + k), c); return res;
}
