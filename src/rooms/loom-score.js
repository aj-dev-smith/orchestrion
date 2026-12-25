/* ============================================================
   THE LOOM's own score. PURE (no THREE, no DOM): the song's cues → everything the mill does, each a
   closed-form function of songTime.

   The cloth IS the score. Pitch runs across it (low left, like the belt's lanes), time runs along it at
   exactly the belt's speed (V = DESCENT), so a point s units past the fell was woven s / V seconds ago:

       the time woven at arc length s  =  now(t) − s / V        s > 0: the cloth, what has been sung
                                                                s < 0: the warp, dyed with what is coming

     solveLoom(cues) → {
       P, beat, V, t0 (the rod leaves the fell), tc (it locks home, on the last chord), tr (the cloth is let go)
       voices: [{ key, name, notes: [{ t, e, m, x, sub }], first, … }] ≤ 4, LOW TO HIGH; gold: the marble's tune
       x(midi), lo, hi               pitch → across the cloth
       now(t), head(t), cut(t)       the cloth's clock; its leading edge and its cut end, in units of arc
       warpNow(t)                    the warp's clock (it threads up the next lap in the breath: never a jump)
       shuttle(v, t)                 x: AT the note on its onset, at rest; a rest parks it at the selvedge
       sound(v, t), taut(v, t)       0..1 the voice's own envelope; its thread tightens a beat before it speaks
       entered(v, t)                 0..1 has this voice come in yet (its dye runs into the building)
       bobbin(v, t, out)             [radius, angle]: wound with EXACTLY the thread its voice needs; bare on the chord
       shed(t) −1..1                 the warp's two halves change places on every beat
       batten(t) 0..1                1 = beaten up against the fell, on every kick
       relight(t, out)               [seconds into the running entry, how strongly, its start]: every earlier
                                     statement in the cloth lights again, note for note, with the new one
       owner(t, out)                 [voice before, voice now, 0..1 across, how much]: who the marble is carrying for
       light(t, out)                 [sun, cloud, dusk, elevation]   entries: [{ t, end, v }], bars: [t] }
     rasterScore(L, W, H) → { a, b }   the score as two RGBA8 pictures (one column ≈ a warp thread, a row ≈ a pick)

   Song data (song.world): threads: [{ key, name, color, notes: [[beat, midi, beats held, 1 = subject]] }]
   ('G' = the marble's own tune), form: { chord, bars, entries }, light: { sun, cloud, dusk: [[beat, 0..1], …] }.
   A song that brings none is woven from its melody: one thread.
   ============================================================ */
import { DESCENT } from '../engine.js';
import { envelope } from './snowglobe-score.js';

export const V = DESCENT;
export const CLOTH = { W: 60, HALF: 32, SELV: 31 };       // the pitch field's width; half the cloth; the selvedge's middle
export const BOB = { R: 6.1, CORE: 1.7 };                 // a bobbin full, and bare
const PC = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const midiOf = n => { const m = /^([A-G]#?)(-?\d)/.exec(n || ''); return m ? PC[m[1]] + 12 * (+m[2] + 1) : 60; };
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const ease5 = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const PARK = CLOTH.HALF + 2.4, GLIDE = 1.15, LONG = 2.6, BREATH = .02;

export function solveLoom(cues){
  const beat = cues?.beat > 0 ? cues.beat : .5, rollT = Number.isFinite(cues?.rollT) ? cues.rollT : 2.6, W = cues?.world || {};
  const mel = Array.isArray(cues?.melody) ? cues.melody : [];
  const loopBeats = cues?.loopBeats > 0 ? cues.loopBeats : mel.reduce((s, n) => s + (+n[1] || 0), 0) || 32;
  const P = cues?.P > 0 ? cues.P : rollT + loopBeats * beat + 1.2, at = b => rollT + b * beat;
  const good = n => Array.isArray(n) && Number.isFinite(n[0]) && Number.isFinite(n[1]) && n[2] > 0;
  let threads = (Array.isArray(W.threads) ? W.threads : []).filter(t => t && Array.isArray(t.notes)).map(t => ({ ...t, notes: t.notes.filter(good) }));
  if (!threads.some(t => t.key !== 'G' && t.notes.length)){
    let b = 0; const n = []; for (const [p, d] of mel){ if (d > 0) n.push([b, midiOf(p), d * .95, 0]); b += +d || 0; }
    threads = [{ key: 'S', name: 'the melody', notes: n }];
  }
  const all = threads.flatMap(t => t.notes.map(n => n[1])), lo = all.length ? Math.min(...all) : 48, hi = all.length ? Math.max(...all) : 72;
  const step = CLOTH.W / Math.max(26, hi - lo + 2), mid = (lo + hi) / 2, x = m => (m - mid) * step;
  const lay = t => t.notes.map(([b, m, d, s]) => ({ t: at(b), e: at(b + d), m, x: x(m), sub: s ? 1 : 0 })).sort((p, q) => p.t - q.t);

  const lastT = Math.max(...threads.map(t => t.notes.at(-1) ? at(t.notes.at(-1)[0]) : 0), rollT);
  const tc = Math.min(P - 2, Number.isFinite(W.form?.chord) ? at(W.form.chord) : lastT), t0 = rollT - .3;
  const tr = Math.min(P - 1.4, Number.isFinite(W.form?.release) ? at(W.form.release) : tc + 1.7), te = P - .1;   // the cloth is let go, and is gone
  const L = V * Math.max(0, tc - t0);                      // how long it has grown by the chord
  const tau = t => t < 0 ? t : t % P;

  const voices = threads.filter(t => t.key !== 'G').slice(0, 4).map(th => {
    const notes = lay(th), n = notes.length, mean = n ? notes.reduce((s, q) => s + q.m, 0) / n : 0;
    const T = Float64Array.from(notes, q => q.t), used = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) used[i + 1] = used[i] + (Math.min(notes[i].e, P) - notes[i].t) * V + (i ? Math.abs(notes[i].x - notes[i - 1].x) : 0);
    return { key: th.key, name: th.name, color: th.color, machines: Array.isArray(th.machines) ? th.machines : [], notes, T, used, total: used[n] || 1, first: n ? notes[0].t : Infinity, mean };
  });
  voices.sort((a, b) => a.mean - b.mean).forEach((v, r) => { v.side = r < voices.length / 2 ? -1 : 1; });      // (low to high: the pedal is 0, and stands on the left)
  const gT = threads.find(t => t.key === 'G'), gold = gT ? { key: 'G', color: gT.color, machines: gT.machines || [], notes: lay(gT) } : { key: 'G', machines: [], notes: [] };
  gold.T = Float64Array.from(gold.notes, q => q.t);

  const upto = (T, x) => { let a = 0, b = T.length; while (a < b){ const m = (a + b) >> 1; if (T[m] <= x) a = m + 1; else b = m; } return a - 1; };   // the last index with T ≤ x
  const seam = t => 1 - smooth((t - tr) / Math.max(.3, te - tr));                                  // everything that filled up empties in the breath

  const now = t => Math.min(tau(t), tc) + cut(t) / V, cut = t => { const u = (tau(t) - tr) / (te - tr); return u <= 0 ? 0 : (L + 40) * Math.min(1, u) ** 2.4; };
  const head = t => Math.max(0, Math.min(tau(t), tc) - t0) * V + (tau(t) >= t0 ? cut(t) : 0);
  const warpNow = t => { const x = tau(t); return x <= tc ? x : tc + (x - tc) * smooth((x - tr) / (P - tr)); };

  /* the shuttle: it stays with its note as long as it can, and arrives AT REST exactly on the next one */
  const shuttle = (v, t) => {
    const q = voices[v], x = tau(t), i = upto(q.T, x), a = q.notes[i], b = q.notes[i + 1], home = q.side * PARK;
    if (!a && !b) return home;
    const move = (from, to, t1, D) => from + (to - from) * ease5((x - (t1 - D)) / D);
    if (!a) return move(home, b.x, b.t, GLIDE);
    if (!b) return x > tr ? a.x + (home - a.x) * ease5((x - tr) / GLIDE) : a.x;
    const gap = b.t - a.t;
    if (b.t - a.e > LONG) return x < b.t - GLIDE ? a.x + (home - a.x) * ease5((x - a.e - BREATH) / GLIDE) : move(home, b.x, b.t, GLIDE);
    return move(a.x, b.x, b.t, Math.min(gap * .82, .1 + .02 * Math.abs(b.x - a.x)));
  };
  const envOf = (q, x) => { const i = upto(q.T, x), a = q.notes[i]; if (!a) return 0; const d = x - a.t; return x < a.e ? .5 + .5 * Math.exp(-d / .22) : (.5 + .5 * Math.exp(-(a.e - a.t) / .22)) * Math.exp(-(x - a.e) / .12); };
  const sound = (v, t) => envOf(v < 0 ? gold : voices[v], tau(t));
  const taut = (v, t) => { const q = voices[v], x = tau(t), i = upto(q.T, x), a = q.notes[i], b = q.notes[i + 1];
    const on = a ? 1 - smooth((x - a.e - .1) / .8) : 0, soon = b ? smooth(1 - (b.t - x) / (beat * 1.4)) : 0; return Math.max(on, soon); };
  const entered = (v, t) => { const x = tau(t); return smooth((x - voices[v].first) / 1.6) * seam(x); };

  /* thread is drawn only while the voice sounds: r² falls by exactly what was drawn, and it turns by draw / r */
  const R2 = BOB.R * BOB.R, dR = R2 - BOB.CORE * BOB.CORE;
  const drawn = (q, x) => { const i = upto(q.T, x); if (i < 0) return 0; const a = q.notes[i], w = Math.min(P, a.e) - a.t; return (q.used[i] + (q.used[i + 1] - q.used[i]) * clamp((x - a.t) / w)) / q.total; };
  const bobbin = (v, t, out) => { const q = voices[v], x = tau(t), left = x > tr ? 1 - smooth((x - tr) / (te - tr)) : 1;
    const f = Math.min(1, drawn(q, Math.min(x, tc)) / (drawn(q, tc) || 1)) * left, r = Math.sqrt(R2 - dR * f); out[0] = r; out[1] = 2 * q.total * .6 / dR * (BOB.R - r); return out; };

  const live = t => { const x = tau(t); return smooth((x - at(-1)) / beat) * (1 - smooth((x - tc - .15) / .5)); };
  const shed = t => { const b = (tau(t) - rollT) / beat, k = Math.round(b); return ((((k % 2) + 2) % 2) ? -1 : 1) * (smooth((b - k + .24) / .48) * 2 - 1) * live(t); };
  const kicks = Float64Array.from((cues?.drums?.kick || []).map(h => at(Array.isArray(h) ? h[0] : h)).filter(Number.isFinite).sort((a, b) => a - b));
  const batten = t => { const x = tau(t), i = upto(kicks, x), a = kicks[i], b = kicks[i + 1];
    return Math.max(a === undefined ? 0 : 1 - smooth((x - a) / .42), b === undefined ? 0 : ease5(1 - (b - x) / .3) ** 2); };

  const entries = (Array.isArray(W.form?.entries) ? W.form.entries : []).filter(e => e && e.until > e.beat).map(e => ({ t: at(e.beat), end: at(e.until), v: voices.findIndex(q => q.key === e.voice), false: !!e.false })).sort((a, b) => a.t - b.t);
  const relight = (t, out) => { const x = tau(t); out[0] = out[1] = 0; out[2] = -1;
    for (let i = entries.length - 1; i > 0; i--){ const e = entries[i]; if (x >= e.t){ out[0] = x - e.t; out[1] = i ? 1 - smooth((x - e.end) / 1.6) : 0; out[2] = e.t; break; } } return out; };

  /* the marble's gold thread: whose shuttle it is wound on (the voice that has the subject), eased over at a hand-over */
  const owner = (t, out) => { const x = tau(t); let i = entries.length - 1; while (i >= 0 && entries[i].t - .5 > x) i--; const e = entries[i], o = entries[i - 1];
    if (!e || e.v < 0){ out[0] = out[1] = 0; out[2] = 1; out[3] = 0; return out; }
    out[0] = o && o.v >= 0 && e.t - o.end < 1 ? o.v : e.v; out[1] = e.v; out[2] = smooth((x - e.t + .5) / .5); out[3] = (out[0] === out[1] ? out[2] : 1) * (1 - smooth((x - e.end) / .9)); return out; };

  const bars = Array.isArray(W.form?.bars) && W.form.bars.every(Number.isFinite) ? W.form.bars.map(at) : Array.from({ length: Math.ceil(loopBeats / 4) }, (_, i) => at(i * 4));
  const env = (k, d) => { const l = Array.isArray(W.light?.[k]) ? W.light[k].filter(p => Array.isArray(p) && p.every(Number.isFinite)) : []; return l.length ? envelope(l.map(([b, v]) => [at(b), v])) : () => d; };
  const eS = env('sun', 1), eC = env('cloud', .3), eD = env('dusk', 0);
  const light = (t, out) => { const x = Math.max(0, tau(t)), wake = smooth(x / 2.4), again = t >= P ? wake : 1;      // (a second lap dawns out of the first one's dusk; the first starts in daylight)
    out[0] = eS(x) * (again * .92 + .08); out[1] = eC(x); out[2] = Math.max(eD(x), 1 - again); out[3] = (48 - 9 * clamp(x / tc)) * Math.PI / 180; return out; };

  return { P, beat, rollT, V, L, t0, tc, tr, te, voices, gold, lo, hi, step, mid, x, bars, entries, kicks, tau, now, cut, head, warpNow, shuttle, sound, taut, entered, drawn: (v, t) => drawn(voices[v], tau(t)), bobbin, shed, batten, relight, owner, light };
}

/** The score as pictures. Columns run across the cloth (−HALF … HALF), rows along the loop (0 … P).
    a: one channel a voice (low to high), its value how much of the cell is dyed ·
    b: r the gold edge round the subject · g the marble's tune, in the selvedge · b bar lines · a the
    note's own first moment (where the shuttle turned). */
export function rasterScore(L, W, H, out = {}){
  const a = out.a || new Uint8Array(W * H * 4), b = out.b || new Uint8Array(W * H * 4); a.fill(0); b.fill(0);
  const cx = x => (x + CLOTH.HALF) / (2 * CLOTH.HALF) * W, cy = t => t / L.P * H, half = L.step * .43, rim = .22;
  const box = (B, ch, x0, x1, t0, t1, v) => { const u0 = cx(x0), u1 = cx(x1), w0 = Math.max(0, cy(t0)), w1 = Math.min(H, cy(t1));
    for (let j = Math.floor(w0); j < w1; j++){ const ky = Math.min(j + 1, w1) - Math.max(j, w0); if (ky <= 0) continue;
      for (let i = Math.max(0, Math.floor(u0)); i < Math.min(W, u1); i++){ const k = Math.min(i + 1, u1) - Math.max(i, u0), o = (j * W + i) * 4 + ch, q = v * k * ky; if (q > B[o]) B[o] = q; } } };
  for (const t of L.bars) box(b, 2, -CLOTH.HALF, CLOTH.HALF, t - .02, t + .02, 255);
  L.voices.forEach((v, ch) => { v.notes.forEach((n, i) => {                     // …and the weft the shuttle lays as it crosses: one unbroken line through a voice
      const o = v.notes[i - 1]; if (o && n.t - o.e < .5 && Math.abs(n.x - o.x) > half) box(a, ch, Math.min(n.x, o.x), Math.max(n.x, o.x), n.t - .036, n.t + .036, 215); });
    for (const n of v.notes){ const e = Math.max(n.t + .04, Math.min(n.e, L.P - .05) - .022);
    box(a, ch, n.x - half, n.x + half, n.t, e, 255); if (n.sub) box(b, 0, n.x - half - rim, n.x + half + rim, n.t - .045, e + .035, 255); box(b, 3, n.x - half, n.x + half, n.t, Math.min(e, n.t + .07), 255); } });
  for (const n of L.gold.notes) for (const s of [-1, 1]) for (let j = Math.ceil(cy(n.t)); j < cy(n.e - .06); j++){ const u = (j - cy(n.t)) / (cy(n.e - .06) - cy(n.t)), w = .2 + .7 * Math.sin(Math.PI * u) ** .7; box(b, 1, s * CLOTH.SELV - w, s * CLOTH.SELV + w, j / H * L.P, (j + 1) / H * L.P, 255); }
  return { a, b, W, H };
}
