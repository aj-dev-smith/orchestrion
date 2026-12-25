/* ============================================================
   THE DROWNED STREET's own score. PURE (no THREE, no DOM): the song's cues → everything the sea does, each a
   closed-form function of songTime (scrub backwards and the same fish is in the same place).

     solveSea(cues) → {
       P, beat, at(beat) → songTime, bt(t) → the beat now, tau(t)
       light(t) 0..1        how much of the sky comes down (cues.world.light: [[beat, 0..1], …])
       lead: [{ t, x, v }]  the tune: x −1..1 by pitch (low left). Each note lets go ONE BUBBLE, and the bubble meets the
                            surface exactly ECHO beats later: the sea says every phrase again, in rings of light
       bubbles(t, out, N)   the bubbles in the water: out[4k..] = x, how far up 0..1, size, wobble phase
       rings(t, out, N)     the rings on the surface: x, age (s), weight (0 = none), 0
       floor(t, out, N)     the bright lines the newest notes send over the sand: x, age, weight, 0
       lean(t) −1..1        the common swell: over one way for a bar and back the next, furthest over ON the downbeat
       lamps(t)             how many street lamps burn (one a bar, near to far), and out again before the loop is
       jellies: [{ midi, notes: [{ t, v, d }] }]   one per pitch the glasses play, low to high
       jelly(i, t, out)     out = [height, squeeze, light, opening, since its note]: a push on its note, a glide, and back for the next
       flash(t, out, back)  the shoal: [progress 0..1, +1 up | −1 down, light, 0] of the run being played (back 1: of the one
                            before it, which finishes while the new one starts)
       pour(t) −1..1        how far the whole shoal has poured (+ down): the SUM of every run's push, so one run hands over to
                            the next and no fish ever jumps
       falls / rises        the two pianos' figures: [{ t, n, d, v }]. figure(l, t, out, back): [index, 0..1 of the way through it,
                            how many notes, how loud, seconds since it began] of the last one (back 1: of the one before)
       surge(t, k, out)     the great chords: out = [x, y, z (the whale's belly when it sounded), seconds since, strength] of the
                            k-th last one
       stroke(t)            its flippers, solved from the same chords: 1 = down, ON each of them; they lift before the next
       low(t) 0..1          the string bass, as the sand feels it
       sink(t) 0..1         the two long descents: a step for each half step the harmony sinks, given back ON the beat the tune returns
       dark(t, out)         the same stairs as the lamps and windows know them: [how far down, held until all are back; beats since the tune
                            came back (< 0 before)]: they come on from near to far, the first of them ON the beat
       pleat(t)             −1, or where the scale is as it runs over the whale's pleats (0..1, side to side)
       sign(k, t) 0..1      the six letters of the dead sign, one a note of the guest's
       ember(t) 0..1        the furnace below, seen in the drain after the last note
       whale(t, out)        STN stations along its body, nose to tail: out[7k..] = x, y, z (its spine), nx, ny, nz (up), 0
                            → true while it is anywhere near
       body(t, x, y, z, out)  a point of it at rest (x back from the nose, y up, z to its left) → where that is now
       fins(t, out)         its flippers: [swept back, drooped, twisted, flexed, how far the left one is thrown open] (rad)
       fell(t)              seconds since the marble went through the drain (−1 before)
       eye(t) 0..1          its lids }
   Any other song works too (no world data: steady light, no whale, the lamps by its bars).
   ============================================================ */
import { envelope } from './snowglobe-score.js';
const PC = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export const midiOf = n => { const m = /([A-G]#?)(-?\d)/.exec(n || ''); return m ? PC[m[1]] + 12 * (+m[2] + 1) : 60; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

export const BACK = 3.6;                                                                        // (beats: the lights of the whole street are back this long after the tune is)
export const ECHO = 16, LAMPS = 40, MAX_JELLY = 10, RING_SLOTS = 8;
export const WHALE = { L: 112, STN: 18, S0: -.03, S1: 1.09, SPEED: 14, STROKE: 4 };            // (u; stations from S0·L to S1·L along it)
/* its line: out of the haze over the drowned roofs, down past the dead station to look at the marble, up over the
   whole orchestra, and away over our heads. [x, y, z] of the nose; PASS is the point over the belt */
const PATH = [[262, 54, -400], [200, 51, -300], [140, 47, -212], [90, 43, -150], [47, 37, -102], [11, 32, -66], [-7, 32.5, -34], [-10, 38, -4], [-7, 42, 34], [-1, 45, 78], [4, 47, 130], [12, 49, 190], [28, 51, 260], [58, 53, 340], [120, 58, 420], [160, 58, 500], [200, 58, 580], [240, 58, 660]];
const PASS = 7;

/** the path by arc length: { at(s, out), len, sPass } (Catmull-Rom, sampled; a straight line past its ends) */
function arcPath(){
  const S = [], n = PATH.length, sub = 24, cr = (a, b, c, d, u) => .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
  let len = 0, sPass = 0, last = null;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < sub; j++){ const u = j / sub, p = [0, 1, 2].map(k => cr(PATH[Math.max(0, i - 1)][k], PATH[i][k], PATH[i + 1][k], PATH[Math.min(n - 1, i + 2)][k], u));
    if (last) len += Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]); if (i === PASS && !j) sPass = len; S.push([len, ...p]); last = p; }
  return { len, sPass, at(s, o){ let lo = 0, hi = S.length - 1; if (s <= 0) hi = 1; else if (s >= len) lo = hi - 1; else while (hi - lo > 1){ const m = (lo + hi) >> 1; if (S[m][0] <= s) lo = m; else hi = m; }
    const a = S[lo], b = S[hi], u = (s - a[0]) / (b[0] - a[0]); for (let k = 1; k < 4; k++) o[k - 1] = a[k] + (b[k] - a[k]) * u; return o; } };
}

export function solveSea(cues){
  const beat = cues?.beat > 0 ? cues.beat : .5, rollT = cues?.rollT ?? 2.6, W = cues?.world || {};
  const mel = Array.isArray(cues?.melody) ? cues.melody : [], loopBeats = cues?.loopBeats > 0 ? cues.loopBeats : mel.reduce((s, n) => s + n[1], 0) || 32;
  const P = cues?.P > 0 ? cues.P : rollT + loopBeats * beat + 1.2, at = b => rollT + b * beat, tau = t => t < 0 ? t : t % P, bt = t => (tau(t) - rollT) / beat;
  const pts = l => Array.isArray(l) ? l.filter(p => Array.isArray(p) && Number.isFinite(p[0])) : [];   // (a share link's data is untrusted)
  const lit = pts(W.light).filter(p => Number.isFinite(p[1])), lEnv = lit.length ? envelope(lit) : () => .8;

  // THE TUNE, its bubbles and its rings
  let b = 0, lo = 200, hi = 0; const lead = [];
  for (const [n, d, v] of mel){ const m = midiOf(n); lo = Math.min(lo, m); hi = Math.max(hi, m); lead.push({ t: at(b), m, d: d * beat, v: v ?? .8 }); b += d; }
  for (const e of lead) e.x = hi > lo ? 2 * (e.m - lo) / (hi - lo) - 1 : 0;
  const echo = ECHO * beat, upto = x => { let l = 0, h = lead.length; while (l < h){ const m = (l + h) >> 1; if (lead[m].t <= x) l = m + 1; else h = m; } return l - 1; };
  const tail = (t, out, N, span, put) => { const x = tau(t); let k = 0; for (let i = upto(x); i >= 0 && k < N; i--){ const a = x - lead[i].t; if (a > span) break; put(k++, lead[i], a, i); } for (; k < N; k++) out[4 * k] = out[4 * k + 1] = out[4 * k + 2] = out[4 * k + 3] = 0; return out; };
  // a run of sixteenths is one breath: only its strong notes let go a bubble
  lead.forEach((e, i) => { e.b = e.d > beat * .45 || i % 4 === 0; });
  const breath = lead.filter(e => e.b), uptoB = x => { let l = 0, h = breath.length; while (l < h){ const m = (l + h) >> 1; if (breath[m].t <= x) l = m + 1; else h = m; } return l - 1; };
  const seam = x => smooth((P - x) / .8);                                                          // (the breath at the end: what is left in the water fades)

  // THE GLASSES: a jelly a pitch
  const glass = pts(W.glass).map(([x, n, v, d]) => ({ t: at(x), m: midiOf(n), v: v ?? .6, d: (d ?? 1) * beat })).sort((p, q) => p.t - q.t);
  const pitches = [...new Set((glass.length ? glass : lead).map(e => e.m))].sort((p, q) => p - q);
  const jellies = Array.from({ length: Math.min(MAX_JELLY, pitches.length) }, (_, i) => { const own = pitches.filter((_, k) => Math.floor(k * Math.min(MAX_JELLY, pitches.length) / pitches.length) === i);
    return { midi: own[0], notes: (glass.length ? glass : lead).filter(e => own.includes(e.m)) }; });

  // THE RUNS (the shoal), the scale over the pleats
  const runs = pts(W.runs).map(([x, d, dir, v]) => ({ t: at(x), d: Math.max(.2, (d ?? 2) * beat), dir: dir > 0 ? 1 : -1, v: v ?? .7 })).sort((p, q) => p.t - q.t);
  // one run's push is a sin² bump longer than the run; they add up, and are held inside ±1
  const push = (e, x) => Math.sin(Math.PI * clamp((x - e.t + .4) / (e.d + 2.9))) ** 2;
  const latest = (l, x, back = 0) => { let a = 0, b = l.length; while (a < b){ const m = (a + b) >> 1; if (l[m].t <= x) a = m + 1; else b = m; } return a - 1 - back; };
  // THE FIGURES of the two pianos, THE GREAT CHORDS, THE SINKING
  const fig = l => pts(l).map(([x, n, d, v]) => ({ t: at(x), n: Math.max(1, Math.round(n ?? 10)), d: Math.max(.05, (d ?? 1) * beat), v: Number.isFinite(v) ? v : .5 })).sort((p, q) => p.t - q.t);
  const falls = fig(W.falls), rises = fig(W.rises);
  const lows = fig((Array.isArray(W.low) ? W.low : []).filter(Array.isArray).map(e => [e[0], 1, 1, e[1]]));
  const surges = (Array.isArray(W.surge) ? W.surge : []).map(e => Array.isArray(e) ? e : [e, 1]).filter(e => Number.isFinite(e[0])).map(([x, v]) => ({ t: at(x), v: Number.isFinite(v) ? v : 1, o: [0, 0, 0] })).sort((p, q) => p.t - q.t);
  surges.forEach((e, i) => { e.h = e.v * clamp(Math.min(e.t - (surges[i - 1]?.t ?? -99), (surges[i + 1]?.t ?? 999) - e.t) / (2.2 * beat), .5, 1); e.r = Math.max(.6, e.v) * clamp((e.t - (surges[i - 1]?.t ?? -99)) / (2.2 * beat), .5, 1); });   // (how much of the whole swing there is time for)
  // what goes out as a shell of light: the great chords from the whale, and the tune's returns from the belt (world.arrive: [beat, how strong])
  const shells = [...surges, ...pts(W.arrive).map(([x, v]) => ({ t: at(x), v: Number.isFinite(v) ? v : 1, o: [0, -2, -8] }))].sort((p, q) => p.t - q.t);
  const held = (q, x) => { let k = 0; for (const e of q.steps) k += smooth((x - e) / .28); return k / q.steps.length; };
  const sinks = (Array.isArray(W.sink) ? W.sink : []).filter(q => q && Array.isArray(q.steps) && Number.isFinite(q.back)).map(q => ({ steps: q.steps.filter(Number.isFinite).map(at), back: at(q.back) }));
  const gl = (Array.isArray(W.gliss) ? W.gliss : []).filter(Number.isFinite).map(at), GL = 1.5 * beat;
  const guest = pts(W.guestNotes).slice(0, 6).map(p => at(p[0]));
  const lastT = lead.length ? lead[lead.length - 1].t : at(loopBeats);

  // THE WHALE
  const path = arcPath(), wh = Array.isArray(W.whale) && Number.isFinite(W.whale[0]) ? { t: at(W.whale[0] + (W.whalePass ?? 12)) } : null;
  const OPEN = .74, STROKE_D = .95, { L, STN, S0, S1, SPEED, STROKE } = WHALE, w = 2 * Math.PI / (STROKE * beat), p0 = [0, 0, 0], p1 = [0, 0, 0], p2 = [0, 0, 0];
  const nose = x => path.sPass + SPEED * (x - wh.t) + .55 * Math.sin(w * (x - wh.t) - 1.2);          // (a little faster after each stroke)
  const heave = (u, x) => (.4 + 8.6 * Math.max(0, u - .22) ** 2.1 * 1.5) * Math.cos(w * (x - wh.t) - 3.6 * (u - 1) + Math.PI);   // (the tail is lowest ON the bar)
  const eyeB = pts(W.eye), eEnv = eyeB.length ? envelope(eyeB) : () => 1;

  const glowOf = (e, since) => e.v * smooth(since / .08) * (Math.exp(-Math.max(0, since - e.d * .7) / .75) + 1.5 * Math.exp(-since / .16));
  // a ring's place in the list is needed again RINGS notes later: it is gone by then
  const lifeOf = (l, max, N, i) => Math.min(max, (l[i + N]?.t ?? Infinity) - l[i].t);

  const sea = {
    P, beat, rollT, at, bt, tau, lead, jellies, runs, falls, rises, surges, echo, hasWhale: !!wh, loopBeats,
    light: t => lEnv(bt(t)),
    bubbles(t, out, N){ const x = tau(t); let k = 0;
      for (let i = uptoB(x); i >= 0 && k < N; i--){ const e = breath[i], a = x - e.t; if (a >= echo) break; const j = 4 * k++; out[j] = e.x; out[j + 1] = a / echo; out[j + 2] = (.55 + .75 * e.v) * smooth(a / .35) * seam(x); out[j + 3] = i * 2.4; }
      for (; k < N; k++) out.fill(0, 4 * k, 4 * k + 4); return out; },
    rings(t, out, N){ const x = tau(t); let k = 0;
      for (let i = uptoB(x - echo); i >= 0 && k < N; i--){ const e = breath[i], a = x - e.t - echo; if (a > 7) break; const j = 4 * k++; out[j] = e.x; out[j + 1] = a; out[j + 2] = (.3 + .7 * e.v) * (1 - smooth(a / lifeOf(breath, 7, RING_SLOTS, i))) * seam(x); out[j + 3] = 0; }
      for (; k < N; k++) out.fill(0, 4 * k, 4 * k + 4); return out; },
    floor: (t, out, N) => tail(t, out, N, 3.4, (k, e, a, i) => { const j = 4 * k; out[j] = e.x; out[j + 1] = a; out[j + 2] = (.25 + .75 * e.v) * Math.min(1, .5 + e.d) * (1 - smooth(a / lifeOf(lead, 3.4, RING_SLOTS, i))); out[j + 3] = 0; }),
    lean: t => { const x = tau(t); return Math.cos(Math.PI * bt(t) / 4) * smooth((x + 2.4) / 2.2) * smooth((P - x) / 1.8); },
    lamps: t => { const x = tau(t); return clamp((bt(t) + .02) / 4 + 1, 0, LAMPS) * (bt(t) < -.02 ? 0 : 1) * 1; },
    lampsOut: t => 1 - smooth((P - tau(t)) / 1.1),                                                   // (0 burning … 1 out, over the last breath)
    jelly(i, t, out){ const J = jellies[i], n = J?.notes; out[0] = out[1] = out[2] = out[3] = 0; out[4] = 99; if (!n?.length) return out; const x = tau(t);
      let k = -1; for (let lo2 = 0, hi2 = n.length; ;){ if (lo2 >= hi2){ k = lo2 - 1; break; } const m = (lo2 + hi2) >> 1; if (n[m].t <= x) lo2 = m + 1; else hi2 = m; }
      const a = k >= 0 ? n[k] : null, next = n[k + 1]?.t ?? P + n[0].t, since = a ? x - a.t : 99, gap = a ? next - a.t : 1, u = a ? clamp(since / gap) : 0;
      if (a){ const H = Math.min(4.2, 1.5 * gap ** .62) * (.5 + .6 * a.v), r = Math.min(.42, (.24 + .10 * gap) / gap);        // up on a push that water slows, then a long sinking glide home
        out[0] = H * (1 - Math.exp(-u / r)) * (1 - smooth(u)) * 1.9; out[1] = Math.exp(-since / .55) * smooth(since / .09) * (.6 + .5 * a.v); out[4] = since; const o = k > 0 ? n[k - 1] : null, old = o ? glowOf(o, x - o.t) * (1 - smooth(since / .12)) : 0; out[2] = Math.max(glowOf(a, since), old); }   // (a note said again does not blink dark first)
      const home = smooth((P - x) / 1.8); out[0] *= home; out[1] *= home; out[2] *= home;                             // (all at rest when the loop comes round)
      const lead2 = Math.min(1.1, .6 * (a ? gap : 2)); out[3] = Math.max(smooth(1 - (next - x) / lead2), a ? 1 - smooth(since / .10) : 0) * home; return out; },          // (it opens for the next note, and closes as the push comes)
    flash(t, out, back = 0){ const x = tau(t), r = runs[latest(runs, x + .4, back)]; if (!r || x > r.t + r.d + .9){ out[0] = out[2] = out[3] = 0; out[1] = -1; return out; }
      out[0] = (x - r.t) / r.d; out[1] = r.dir; out[2] = r.v * (1 - smooth((x - r.t - r.d) / .9)) * smooth((x - r.t + .4) / .4); out[3] = 0; return out; },
    pour(t){ const x = tau(t); let p = 0; for (const e of runs) if (x > e.t - .4 && x < e.t + e.d + 2.5) p -= e.dir * push(e, x); return Math.tanh(1.15 * p) / Math.tanh(1.15); },
    figure(l, t, out, back = 0){ const x = tau(t), i = latest(l, x, back), e = l[i]; if (!e){ out[0] = -9; out[1] = out[2] = out[3] = 0; out[4] = 99; return out; }
      out[0] = i; out[1] = (x - e.t) / e.d; out[2] = e.n; out[3] = e.v; out[4] = x - e.t; return out; },
    surge(t, k, out){ const x = tau(t), e = shells[latest(shells, x, k)], a = e ? x - e.t : 99; if (!e || a > 2.6){ out.fill(0); out[3] = 99; return out; }
      out[0] = e.o[0]; out[1] = e.o[1]; out[2] = e.o[2]; out[3] = a; out[4] = e.v * smooth(a / .05) * (1 - smooth((a - .5) / 2.1)); return out; },
    stroke(t){ const x = tau(t), i = latest(surges, x), a = surges[i], b = surges[i + 1], REST = .42; let s = 0;
      if (a){ const g = b ? b.t - a.t : 99, T = Math.min(2.2 * beat, .40 * g); s += a.h * (1 - REST) * (1 - smooth((x - a.t) / T)); }
      if (b){ const g = a ? b.t - a.t : 99, T = Math.min(2.4 * beat, .60 * g), u = 1 - (b.t - x) / T; if (u > 0){ const top = -REST * b.r * 1.15, end = b.h * (1 - REST); s += u < .55 ? top * smooth(u / .55) : top + (end - top) * smooth((u - .55) / .45); } }
      return REST + s; },
    low(t){ const x = tau(t), i = latest(lows, x); let m = 0; for (let k = i; k >= 0 && k > i - 3; k--){ const a = x - lows[k].t; m = Math.max(m, lows[k].v * smooth(a / .09) * (1 - smooth(a / 1.5))); } return Math.min(1, 1.5 * m); },
    sink(t){ const x = tau(t); let s = 0; for (const q of sinks){ if (!q.steps.length || x < q.steps[0] || x > q.back + .5 * beat) continue; s = Math.max(s, held(q, x) * (1 - clamp((x - q.back + .15 * beat) / (.55 * beat)) ** 1.6)); } return s; },
    dark(t, out){ const x = tau(t); out[0] = 0; out[1] = -1; for (const q of sinks) if (q.steps.length && x >= q.steps[0] && x < q.back + BACK * beat){ out[0] = held(q, x); out[1] = (x - q.back) / beat; } return out; },
    pleat(t){ const x = tau(t); for (const g of gl) if (x >= g - .1 && x < g + GL + 1.1) return (x - g) / GL; return -1; },
    sign(k, t){ const x = tau(t), g = guest[k]; if (g === undefined || x < g) return 0; const a = x - g;                       // a tube strikes: a flare, two stutters, and it holds
      const st = a < .07 ? a / .07 : a < .13 ? .25 : a < .2 ? .95 : a < .25 ? .4 : 1; return st * (1 + .9 * Math.exp(-a / .3)) * smooth((P - x) / .5); },
    ember: t => { const x = tau(t); return smooth((x - lastT) / 2.6) * smooth((P - x + .05) / .25); },
    fell: t => { const x = tau(t), e = Number.isFinite(W.exit) ? at(W.exit) : Infinity; return x >= e ? x - e : -1; },
    eye: t => clamp(eEnv(bt(t))),
    whale(t, out){ if (!wh) return false; const x = tau(t), n = nose(x); if (n < path.sPass - 320 || n - L * S1 > path.sPass + 215 || x < 0) return false;
      for (let k = 0; k < STN; k++){ const u = S0 + (S1 - S0) * k / (STN - 1), s = n - u * L; path.at(s, p0); path.at(s + 3, p1); path.at(s - 3, p2); let tx = p1[0] - p2[0], ty = p1[1] - p2[1], tz = p1[2] - p2[2]; let l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l;
        // it leans into its turn (how fast the heading changes), and its up is what is left of the world's
        path.at(s + 30, p1); path.at(s - 30, p2); const turn = clamp(((p1[0] - p0[0]) * (p0[2] - p2[2]) - (p1[2] - p0[2]) * (p0[0] - p2[0])) / 900, -1, 1) * .34;
        const rx = tz, rz = -tx, rl = Math.hypot(rx, rz) || 1, lx = rx / rl, lz = rz / rl;                                  // (its left, level)
        let ux = -ty * tx, uy = 1 - ty * ty, uz = -ty * tz; l = Math.hypot(ux, uy, uz); ux /= l; uy /= l; uz /= l; const c = Math.cos(turn), q = Math.sin(turn), h = heave(clamp(u, 0, 1.09), x), j = 7 * k;
        const nx = ux * c + lx * q, ny = uy * c, nz = uz * c + lz * q;
        out[j] = p0[0] + nx * h; out[j + 1] = p0[1] + ny * h; out[j + 2] = p0[2] + nz * h; out[j + 3] = nx; out[j + 4] = ny; out[j + 5] = nz; out[j + 6] = 0; }
      return true; },
    // folded coming past the station; its LEFT arm thrown wide ON the first chord it is near for (out[4]; the sign is in the way of the other), folded
    // again to pass between the station and the spine, both spread over the
    // orchestra. Each chord is a stroke of the arm: the root is down ON it, the tip follows (out[3])
    fins(t, out){ const x = tau(t), b = bt(t) - (W.whale?.[0] ?? 0), k = smooth((b - 9.5) / 6), a = 2 * Math.PI * (x - rollT) / (8 * beat), g = !wh ? 0 : b < 7.5 ? .85 : .85 + .40 * smooth((b - 7.5) / 1.3) - .25 * smooth((b - 10) / 2), op = OPEN * smooth((b - 6.45) / .6) * (1 - smooth((b - 7.3) / 1.9)), st = sea.stroke(t), lag = sea.stroke(Math.max(rollT, t - .08));
      out[0] = 1.18 - .70 * k + .06 * Math.sin(a); out[1] = .30 - .24 * k + .05 * Math.sin(a) + STROKE_D * g * (st - .42); out[2] = -.10 + .10 * Math.cos(a); out[3] = .20 - .06 * k + .10 * Math.sin(a - .9) + .55 * STROKE_D * g * (lag - st); out[4] = op; return out; },
    body(t, x, y, z, out){ const S = this._s ||= new Float64Array(7 * STN); if (!this.whale(t, S)) return null; const f = clamp((x / L - S0) / (S1 - S0), 0, .9999) * (STN - 1), i = Math.floor(f), u = f - i, a = 7 * i, b = a + 7, m = k => S[a + k] + (S[b + k] - S[a + k]) * u;
      const T = [0, 1, 2].map(k => S[a + k] - S[b + k]), l = Math.hypot(...T), N = [m(3), m(4), m(5)]; for (let k = 0; k < 3; k++) T[k] /= l; const B = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]];
      for (let k = 0; k < 3; k++) out[k] = m(k) + N[k] * y + B[k] * z; return out; },
  };
  // (a chord's ring starts from where the belly is as it sounds: solved once)
  if (wh) for (const e of surges) if (!sea.body(e.t, .30 * L, -.09 * L, 0, e.o)) e.o = [0, 60, -40];
  return sea;
}
