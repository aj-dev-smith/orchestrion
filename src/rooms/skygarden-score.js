/* ============================================================
   THE SKY GARDEN's own score. PURE (no THREE, no DOM): the song's cues → everything the house does,
   each a closed-form function of songTime (scrub backwards and the same drop hangs in the same place).

   ONE MOTION AT THREE SIZES: bloom(u), a flower's opening (it gathers, goes, runs a little past, settles).
     a NOTE opens a blossom on the vine · the MARBLE'S TUNE opens six gold lotuses · the SONG opens the house.

     solveGarden(cues) → {
       P, beat, rollT, at(beat) → s,
       three, two: [{ t, midi, v }]     THE RAIN. Threes fall gold, twos fall green, out of one gutter under the
                                        engine's own g, released √(2H/g) early so that they LAND on their notes:
                                        two drops that land together are level all the way down
       level: [{ t, v }]                the beats on which the two hands agree
       vine: [{ t, d, midi, v, f }]     the tune, a blossom a note, up the spine (f = 0..1 of the way)
       leaves: [{ t, midi, v, f }]      the walking hand, a leaf a note, on the stem wound the other way
       grow(t) 0..1                     how far the stems have got (it arrives at each node on its note)
       house(t, out) → out              out.inner, out.outer: how open each whorl is (0 shut … 1, a little over), the mean of its petals
       petals(t, inner, outer)          the same, petal by petal (12, 8): the great wave throws them open one by one, back to
                                        front, a petal a note, and every later run of notes goes round them as a wind does
       breath(t)                        the whorls' twist, swelling with the phrases (rad)
       petal(k, t, out) → out           petal k is a PITCH CLASS (fifths round the house): out.age, out.v of its last
                                        note, out.level its glow
       mist(t) 0..1                     the cloud passing through
       dusk(t) 0..1                     the cloud before the sun: how dark the glass is
       lotus: [{ t }]                   six
       birds: [{ fold, fly, midi, v }]  a sheet folded on a note of the song, flown on a note of the return
       ripples(t, out)                  the last bass notes: age, weight ×4
       tugs(t, out)                     the same, and which kite each one pulls
       push(t, out)                     seconds since each of the openings pushed a ring out over the cloud ×3 }

   Data (song.world), all in song beats: three, two, bass, notes: [[beat, midi, v]…], open: [[beat, beats, to]…],
   unfurl: { to, beats, inner: [7 beats, back → front], outer: [4 beats] }, sway: [[beat, 0 back … 1 front (-1: all), amount]…],
   push: [beat…], land: [beat, x, z] (where the marble comes down, before the first note), breath: [[beat, beats, amount]…], mist, dusk: [[beat, 0..1]…], guest: [beat…], fold, fly: [[beat, midi, v]…].
   A song that says nothing still gets rain (its own melody, sorted by its fractions) and a shut, breathing house.
   ============================================================ */
const PC = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export const midiOf = n => { const m = /^([A-G]#?)(-?\d)/.exec(n || ''); return m ? PC[m[1]] + 12 * (+m[2] + 1) : 60; };
export const RAIN = { H: 40, G: 14.5, MAX: 1100 };            // the gutter's height over the lily · the engine's g · the pool
export const MAX_VINE = 420, MAX_LEAF = 420, MAX_BIRDS = 28;
export const FALL = Math.sqrt(2 * RAIN.H / RAIN.G);
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };

/** a flower opening: gathers (dips a hair shut), goes, runs 5% over, settles. 0 at u ≤ 0, 1 at u ≥ 1, C1 */
export function bloom(u){
  if (u <= 0) return 0; if (u >= 1) return 1;
  const s = u * u * u * (u * (6 * u - 15) + 10);
  return s + .34 * u * u * (1 - u) * (1 - u) * (u - .32) * 6;
}
/** where in it a flower opens fastest */
export const BLOOM_PEAK = (() => { let best = 0, w = 0; for (let u = 0; u < 1; u += .002){ const v = bloom(u + .002) - bloom(u); if (v > w){ w = v; best = u; } } return best; })();
/** a petal nudged: a quick push that dies away. 0 at 0, 1 at .16 s */
export const nudge = a => a <= 0 || a > 2 ? 0 : a / .16 * Math.exp(1 - a / .16) * smooth((2 - a) / .5);
/* which petals go together: how far round from the back of the house (behind the belt) a petal stands, in steps, both hands at once */
export const innerStep = k => Math.min(Math.abs(k - 6), 12 - Math.abs(k - 6));                                  // 0 … 6
export const outerStep = k => Math.floor(Math.min(Math.abs(k - 5.5), 8 - Math.abs(k - 5.5)));                   // 0 … 3
/** how high a drop landing at tl is at t (u over the lily), or -1 when it is not in the air */
export function dropY(tl, t){ const a = t - (tl - FALL); return a < 0 || t >= tl ? -1 : RAIN.H - RAIN.G * a * a / 2; }

const near01 = (f, w) => w < 0 ? 1 : Math.exp(-(((f - w) * 4.2) ** 2));
function env(points){
  const E = (Array.isArray(points) ? points : []).filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).sort((a, b) => a[0] - b[0]);
  return x => { if (!E.length) return 0; if (x <= E[0][0]) return E[0][1];
    for (let i = 1; i < E.length; i++) if (x < E[i][0]) return E[i - 1][1] + (E[i][1] - E[i - 1][1]) * smooth((x - E[i - 1][0]) / (E[i][0] - E[i - 1][0] || 1));
    return E[E.length - 1][1]; };
}
/* pitch class → petal: the circle of fifths, F# at the back of the house (behind the belt): E major's seven notes
   are the seven petals the audience faces; C major lights the others */
export const petalOf = pc => (((pc * 7) % 12) + 12) % 12;       // 0 = C … 6 = F#

export function solveGarden(cues){
  const beat = cues?.beat > 0 ? cues.beat : .5, rollT = cues?.rollT ?? 2.6, W = cues?.world || {};
  const mel = Array.isArray(cues?.melody) ? cues.melody : [];
  const loopBeats = cues?.loopBeats > 0 ? cues.loopBeats : mel.reduce((s, n) => s + n[1], 0) || 32;
  const P = cues?.P > 0 ? cues.P : rollT + loopBeats * beat + 1.2, at = b => rollT + b * beat, tau = t => t < 0 ? t : t % P;

  const lead = []; { let b = 0; for (const [n, d, v] of mel){ if (n && n !== '-') lead.push({ b, t: at(b), d: d * beat, midi: midiOf(n), v: v ?? 1 }); b += d; } }
  const list = (l, alt, max) => { const a = Array.isArray(l) ? l.filter(p => Array.isArray(p) && Number.isFinite(p[0]) && p[0] >= 0 && p[0] < loopBeats).map(([b, m, v]) => ({ t: at(b), midi: Number.isFinite(m) ? m : 60, v: Number.isFinite(v) ? clamp(v) : .7 })) : alt;
    return a.sort((p, q) => p.t - q.t).slice(0, max); };
  const frac = n => Math.abs(n.b % 1 * 3 - Math.round(n.b % 1 * 3)) < .02 && n.b % 1 > .02 && n.b % 1 < .98;      // (nobody said which is which: a third is a three)
  const three = list(W.three, lead.filter(n => frac(n) || n.b % 1 < .02).map(n => ({ ...n })), RAIN.MAX);
  const two = list(W.two, lead.filter(n => !frac(n)).map(n => ({ ...n })), RAIN.MAX);
  const level = []; { let j = 0; for (const a of three){ while (j < two.length && two[j].t < a.t - .004) j++; if (j < two.length && Math.abs(two[j].t - a.t) < .004 && (!level.length || a.t - level.at(-1).t > .01)) level.push({ t: a.t, v: Math.max(a.v, two[j].v) }); } }

  const T0 = at(0), T1 = at(loopBeats), thin = (a, max) => a.length <= max ? a : Array.from({ length: max }, (_, i) => a[Math.floor(i * a.length / max)]);
  const far = t => clamp((t - T0) / (T1 - T0));
  const vine = thin(lead, MAX_VINE).map(n => ({ t: n.t, d: n.d, midi: n.midi, v: n.v, f: far(n.t) }));
  const leaves = thin(two, MAX_LEAF).map(n => ({ t: n.t, midi: n.midi, v: n.v, f: far(n.t) }));

  // the house. `open` moves whole whorls; `unfurl` takes over in the middle of it, a pair of petals a note
  const nums = l => Array.isArray(l) && l.every(Number.isFinite), U = W.unfurl && nums(W.unfurl.inner) && W.unfurl.inner.length === 7 && nums(W.unfurl.outer) && W.unfurl.outer.length === 4 && Number.isFinite(W.unfurl.to) ? { to: W.unfurl.to, d: Math.max(.3, (W.unfurl.beats || 1.6) * beat), inner: W.unfurl.inner.map(at), outer: W.unfurl.outer.map(at), k: 0 } : null;
  const ev = []; { let v = 0; for (const e of (Array.isArray(W.open) ? W.open : []).filter(e => Array.isArray(e) && e.every(Number.isFinite)).sort((a, b) => a[0] - b[0])){ if (U && !U.k && at(e[0]) > U.outer[0]){ U.k = U.to - v; v = U.to; } ev.push({ t: at(e[0]), d: Math.max(.2, e[1] * beat), k: e[2] - v }); v = e[2]; } }
  const LAG = .16;                                              // the outer whorl leads on the way out, the inner on the way in
  const sum = (x, wait) => { let s = 0; for (const e of ev) s += e.k * bloom((x - e.t) / e.d - ((e.k > 0) === wait ? LAG : 0) * clamp((x - e.t) / e.d) * (1 - clamp((x - e.t) / e.d)) * 2); return s; };
  const thrown = (x, list, step) => U && U.k ? U.k * bloom((x - list[step]) / U.d + BLOOM_PEAK) : 0;
  const sway = (Array.isArray(W.sway) ? W.sway : []).filter(e => Array.isArray(e) && e.length === 3 && nums(e)).map(([b, w, a]) => ({ t: at(b), w, a })).sort((a, b) => a.t - b.t).slice(0, 400), ST = Float64Array.from(sway, e => e.t);
  const land = nums(W.land) && W.land.length === 3 ? { t: at(W.land[0]), x: W.land[1], z: W.land[2] } : null;
  const push = (nums(W.push) ? W.push : []).slice(0, 3).map(at);
  const br = (Array.isArray(W.breath) ? W.breath : []).filter(e => Array.isArray(e) && e.every(Number.isFinite)).map(([b, n, a]) => ({ t: at(b), d: n * beat, a }));

  // the petals: a level per pitch class (each note adds, all of it dies away)
  const TAU = .62, notes = list(W.notes, lead.map(n => ({ ...n })), 6000), by = Array.from({ length: 12 }, () => []);
  for (const n of notes) by[petalOf(n.midi)].push(n);
  const PT = by.map(l => Float64Array.from(l, n => n.t)), PV = by.map(l => Float64Array.from(l, n => n.v)), PL = by.map(l => { let s = 0, t = 0; return Float64Array.from(l, n => { s = s * Math.exp(-(n.t - t) / TAU) + n.v; t = n.t; return s; }); });
  const upto = (T, x) => { let lo = 0, hi = T.length; while (lo < hi){ const m = (lo + hi) >> 1; if (T[m] <= x) lo = m + 1; else hi = m; } return lo - 1; };

  const curve = l => env((Array.isArray(l) ? l : []).map(p => Array.isArray(p) ? [at(p[0]), p[1]] : null)), mist = curve(W.mist), dusk = curve(W.dusk);
  const lotus = (Array.isArray(W.guest) ? W.guest : []).filter(Number.isFinite).slice(0, 6).map(b => ({ t: at(b) }));
  const fold = thin(list(W.fold, [], 999), MAX_BIRDS), fly = list(W.fly, [], 999);
  const birds = fold.map((n, i) => ({ fold: n.t, fly: fly.length ? fly[Math.min(fly.length - 1, Math.floor(i * fly.length / fold.length))].t : P + 99, midi: n.midi, v: n.v }));
  const bass = list(W.bass, lead.filter(n => n.d >= beat * 2).map(n => ({ ...n })), 900), BT = Float64Array.from(bass, n => n.t);
  const shut = 1.0;                                             // (the last breath: everything fades before the loop begins again)
  const out01 = x => 1 - smooth((x - (P - shut)) / (shut - .05));

  return { P, beat, rollT, at, land, loopBeats, three, two, level, vine, leaves, lotus, birds, bass, tau, last: at(loopBeats), out: t => t < 0 ? 0 : out01(tau(t)),
    grow: t => t < 0 ? 0 : far(tau(t)),
    house(t, o){ const x = tau(t); let a = 0, b = 0; if (U && U.k){ for (let k = 0; k < 12; k++) a += thrown(x, U.inner, innerStep(k)) / 12; for (let k = 0; k < 8; k++) b += thrown(x, U.outer, outerStep(k)) / 8; } o.outer = Math.max(0, sum(x, false) + b); o.inner = Math.max(0, sum(x, true) + a); return o; },
    petals(t, I, O){ const x = tau(t), a = sum(x, true), b = sum(x, false); for (let k = 0; k < 12; k++) I[k] = a + thrown(x, U?.inner, innerStep(k)); for (let k = 0; k < 8; k++) O[k] = b + thrown(x, U?.outer, outerStep(k));
      for (let i = x < 0 ? -1 : upto(ST, x); i >= 0 && x - ST[i] < 2; i--){ const e = sway[i], g = e.a * nudge(x - e.t); for (let k = 0; k < 12; k++) I[k] += g * near01(innerStep(k) / 6, e.w); for (let k = 0; k < 8; k++) O[k] += g * near01((outerStep(k) + .4) / 3.8, e.w); }
      for (let k = 0; k < 12; k++) I[k] = Math.max(0, I[k]); for (let k = 0; k < 8; k++) O[k] = Math.max(0, O[k]); },
    push(t, o){ const x = tau(t); for (let i = 0; i < 3; i++) o[i] = i < push.length && x > push[i] ? x - push[i] : -1; return o; },
    tugs(t, o){ const x = tau(t); let i = x < 0 ? -1 : upto(BT, x); for (let k = 0; k < 4; k++, i--){ const ok = i >= 0; o[k * 3] = ok ? x - BT[i] : 99; o[k * 3 + 1] = ok ? bass[i].v * out01(x) : 0; o[k * 3 + 2] = ok ? (i * 4) % 9 : 0; } return o; },
    breath(t){ const x = tau(t); let s = 0; for (const e of br){ const u = (x - e.t) / e.d; if (u > 0 && u < 1) s += e.a * Math.sin(Math.PI * u) ** 2; } return s; },
    petal(k, t, o){ const x = tau(t), i = x < 0 ? -1 : upto(PT[k], x); if (i < 0){ o.age = 99; o.v = 0; o.level = 0; return o; }
      const a = x - PT[k][i], q = out01(x); o.age = a; o.v = PV[k][i] * q; o.level = (1 - Math.exp(-1.0 * PL[k][i] * Math.exp(-a / TAU))) * q; return o; },
    mist: t => mist(Math.max(0, tau(t))), dusk: t => dusk(Math.max(0, tau(t))),
    ripples(t, o){ const x = tau(t); let i = x < 0 ? -1 : upto(BT, x); for (let k = 0; k < 4; k++, i--){ const ok = i >= 0; o[k * 2] = ok ? x - BT[i] : 99; o[k * 2 + 1] = ok ? bass[i].v : 0; } return o; },
  };
}

/* ============================================================
   THE PETALS' MECHANICS. The house is a flower of two whorls: 12 inner petals, 8 outer. Shut, both are one
   surface of revolution (a bud), so nothing shows between them; open, each petal's midrib unrolls from the
   tip down and its cup flattens. A petal is a curve in the radial plane (its slope φ along its length,
   integrated), so its length never changes: iron does not stretch.
   ============================================================ */
export const HOUSE = { x: 0, z: -34, floor: -5.5, R: 88, NECK: 4.6 };   // (centred on the album's spine: the flower's stem and its style. NECK: how close the shut tips come to it)
export const WHORL = {
  inner: { n: 12, r0: 87, y0: -7.5, over: 1.16, twist: .46, base: 3, neck: 4.6, b0: 74, b1: 14 },
  outer: { n: 8, r0: 91, y0: -8.5, over: 1.16, twist: -.46, base: .5, neck: 5.6, b0: 46, b1: -34 },
};
export const NS = 33;                                         // stations along a petal
const RAD = Math.PI / 180;
/** the shut petal's slope at s (rad, from outward-level): it bellies out, rolls in over the roof, and turns up along the spine */
const slopeShut = s => (76 + 92 * smooth(s * 1.13) - 46 * smooth((s - .72) / .28)) * RAD;
function shut(w){ const n = 400, C = [[0, 0]]; let r = 0, y = 0; for (let i = 0; i < n; i++){ const f = slopeShut((i + .5) / n); r += Math.cos(f) / n; y += Math.sin(f) / n; C.push([r, y]); } const L = (w.r0 - w.neck) / -r; return { L, R: s => { const x = clamp(s) * n, i = Math.min(n - 1, Math.floor(x)); return Math.max(0, w.r0 + L * (C[i][0] + (C[i + 1][0] - C[i][0]) * (x - i))); }, top: w.y0 + L * y }; }
for (const w of Object.values(WHORL)){ const c = shut(w); w.L = c.L; w.shutR = c.R; w.top = c.top; w.half = Float64Array.from({ length: NS }, (_, i) => c.R(i / (NS - 1)) * Math.PI / w.n * w.over + .06); w.rs = Float64Array.from({ length: NS }, (_, i) => c.R(i / (NS - 1))); }
/** how far station s has opened when the whorl is `o` open (the tip goes first) */
export const openAt = (o, s) => { const x = o * 1.55 - .55 * (1 - s); return x <= 0 ? 0 : x >= 1 ? 1 + Math.max(0, o - 1) : x * x * (3 - 2 * x); };
/** the midrib of whorl w at openness o → out[4i] = r, y, φ, A (openness there), i = 0..NS-1. No allocation */
export function midrib(w, o, out){
  let r = w.r0, y = w.y0; const sub = 6, ds = 1 / ((NS - 1) * sub);
  const slope = s => { const A = openAt(o, s), a = slopeShut(s), b = (w.b0 + (w.b1 - w.b0) * Math.pow(s, .8)) * RAD; return a + (b - a) * A; };
  for (let i = 0; i < NS; i++){
    const s = i / (NS - 1); out[i * 4] = r; out[i * 4 + 1] = y; out[i * 4 + 2] = slope(s); out[i * 4 + 3] = openAt(o, s);
    for (let k = 0; k < sub; k++){ const f = slope(s + (k + .5) * ds); r += Math.cos(f) * w.L * ds; y += Math.sin(f) * w.L * ds; }
  }
  return out;
}
/** the vertex shader's own sum, in JS (the tests' and the birds'): petal k's point at (across −1..1, along 0..1) */
export function petalPoint(w, rib, k, a, s, twist, out){
  const x = Math.min(.99999, Math.max(0, s)) * (NS - 1), i = Math.floor(x), f = x - i, g = j => rib[i * 4 + j] + (rib[i * 4 + 4 + j] - rib[i * 4 + j]) * f;
  const r = g(0), y = g(1), ph = g(2), A = Math.min(1, g(3)), hw = w.half[i] + (w.half[i + 1] - w.half[i]) * f, rs = w.rs[i] + (w.rs[i + 1] - w.rs[i]) * f;
  const th = (k + w.base) / w.n * Math.PI * 2 + twist * s * s * (1 - A), c = Math.cos(th), z = Math.sin(th);
  const psm = Math.max(.02, hw / Math.max(.5, rs)) * (1 - .52 * A), rho = hw / psm, ps = a * psm;
  let nx = -(1 - A) - A * Math.sin(ph), ny = A * Math.cos(ph); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
  const t = rho * Math.sin(ps), d = rho * (1 - Math.cos(ps)), lay = a * .55;
  const R = r + nx * d + nx * Math.cos(ps) * lay, Tn = t - Math.sin(ps) * lay;
  out[0] = HOUSE.x + c * R - z * Tn; out[1] = y + ny * d + ny * Math.cos(ps) * lay; out[2] = HOUSE.z + z * R + c * Tn; return out;
}
