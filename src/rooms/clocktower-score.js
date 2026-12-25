/* ============================================================
   THE CLOCKTOWER's own score. PURE (no THREE, no DOM): the song's cues → everything the clock does, each a
   closed-form function of songTime (scrub backwards and every tooth is where it was).

     solveClock(cues) → {
       P, at(beat)
       day(t) 0..1        before dawn … full sun             sun(t, out) → [x, y, z] toward the sun (solved: below)
       turn(t)            THE MASTER: beats the escapement has let through. A staircase (`grain`: how many beats a
                          step is), never a drift: at every grid beat it is exactly on time
       train(t)           teeth the going train has moved. The master again, times `rate` (whole teeth a beat, by section): the
                          tick never hurries, but as the music fills the great wheels really do turn faster
       hour(t)            what the hands say, in hours. Geared to the master: one minute a bar
       panes(t, out)      the 12 hour panes, 0..1: a melody note lights the hour of its pitch (C at XII, chromatic:
                          A is IX, and F sharp is VI), the strokes of the hour light I, II, III … and leave them lit
       pendulum(t)        the great pendulum's angle, and its rod's length `rod`: true to this world's gravity
       key(t)             the winding key: wound in the roll-in, unwinding with the master
       weight(t) 0..1     the drive weights: up when wound, down when it has run; from `bass` on it falls a notch a
                          bass step and lands with it (the key turns with them)
       disc(t) 0..1       how much of the sun is over the cloud (day .46 → .5)
       waves(t, out)      rings going out over the cloud: [age s, weight] × 5 (age 99 = none)
       rings(t, out)      light going out through the inlay of the floor on every crash and stroke: [age s, weight] × 4
       sink(t)            how far out the floor has gone dark, in u (`sink`: the harmony gives way)
       tick(t)            the anchor of the escapement: −1 | 1, one swing a step, counted · free(t) 0..1: lifted clear, the train runs
       escape(t)          teeth the escape wheel has moved: half a tooth a swing, always (while the anchor is lifted it runs, and
                          lands on the same half tooth) · drop(t) 0..1: the marble's own light, going down the drain
       wheel(k, t, wake)  how far wheel k has turned, in teeth · slip(t, wake) how far it stands out of mesh, 0..1
       flash(k, t, wake)  the moment it drops in · wheels: which machines each wheel belongs to (wheelsOf)
     }

   song.world (data, all optional; every list is [[beat, value], …]):
     day, grain, rate: whole teeth a beat, bass: [beat…], sink: [beat, beats out, beat back, beats back],
     wheels: [[beat, 'machine', …] × ≤ 9] (which machine wakes which wheel, in TRAIN order), strokes: [beat…], cut: beat (the train is let go), stop: beat (the last tick), clock: { six: beat, beats: 4 }
     (the hands stand at six o'clock once that beat's step has landed; beats per minute of the dial),
     pendulum: { release, catch, period } (beats), waves: [[beat, w]…], drain: [x, z], drop: beat (then the sun is
     exactly where the hour hand's tip throws its shadow on the drain), wind: [t0, every, turns] (songTime, s),
     reset: s (how long the clock takes to be set back for the next lap, at the very end; 1)
   A song that says nothing still gets a sunrise, a tick a beat and six o'clock in the middle.

   THE SUN is solved from the last picture: at `drop` the line drain → sun passes through the tip of the hour hand.
   ============================================================ */
export const DIAL = { Z: -96, Y: 50, R: 48, HOUR: 34.5, MIN: 41.5 };       // the east dial's plane, centre height, radius, hands
const G = 14.5, TAU = Math.PI * 2, DEG = Math.PI / 180, FLOOR = -5.5;
const PC = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export const pcOf = n => PC[/^([A-G]#?)/.exec(n || '')?.[1]] ?? 0;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const list = l => Array.isArray(l) ? l.filter(p => Array.isArray(p) && p.length > 1 && p.every(Number.isFinite)).sort((a, b) => a[0] - b[0]) : [];
export function envelope(points){
  const E = list(points);
  return x => { if (!E.length) return 0; if (x <= E[0][0]) return E[0][1];
    for (let i = 1; i < E.length; i++) if (x < E[i][0]){ const [a, u] = E[i - 1], [b, v] = E[i]; return u + (v - u) * (x - a) / (b - a || 1); }
    return E[E.length - 1][1]; };
}
/** a dead-beat step: quick, a hair past, and still (u: 0..1 of the step's own time) */
const step = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 - (1 - u) ** 3 * (1 + 3 * u) + .10 * Math.sin(Math.PI * u) * u * (1 - u) * 4;

/* ---- THE TRAIN: two chains of wheels, one tooth size, honestly meshed ---- */
export const MODULE = .36;                                                   // pitch radius = MODULE · teeth
const CHAIN = [                                                              // [teeth, arms, from the last: angle°], first: position
  { z: -71, at: [38.5, 84], wheels: [[32, 5], [20, 4, -68], [44, 6, -80], [18, 4, -131], [60, 6, -74]] },
  { z: -79, at: [-51, 91.5], wheels: [[28, 5], [16, 4, -58], [40, 6, -120], [20, 4, -80], [72, 8, -101]] },
];
/** the wheels, in the order they wake: { x, y, z, N, R, arms, dir, phase, chain, i } (phase: teeth meet) */
export const TRAIN = (() => {
  const chains = CHAIN.map((c, ci) => { const out = [];
    c.wheels.forEach(([N, arms, deg], i) => { const R = N * MODULE; if (!i){ out.push({ x: c.at[0], y: c.at[1], z: c.z, N, R, arms, dir: ci ? -1 : 1, phase: 0, chain: ci, i }); return; }
      const p = out[i - 1], psi = deg * DEG, d = p.R + R, w = { x: p.x + d * Math.cos(psi), y: p.y + d * Math.sin(psi), z: c.z, N, R, arms, dir: -p.dir, chain: ci, i, psi };
      // a tooth of p on the line of centres (or anywhere: x of a tooth past it) meets a gap of w
      const x = (psi - p.phase) * p.N;                                       // p's tooth phase at the contact, seen from p
      w.phase = psi + Math.PI + (x - Math.PI) / N;                           // w's, mirrored, half a tooth on
      out.push(w); });
    return out; });
  return [[0, 0], [1, 0], [0, 1], [1, 1], [1, 2], [0, 2], [1, 3], [1, 4], [0, 3], [0, 4]].map(([c, i]) => chains[c][i]);   // (never before the wheel that drives it)
})();
/** how far two neighbours are from meshing, in teeth (0 = a tooth in a gap): p drives w, turned a and b radians */
export function meshError(p, w, a, b){
  const u = (w.psi - (p.phase + a)) * p.N, v = (w.psi + Math.PI - (w.phase + b)) * w.N, e = (u + v - Math.PI) / TAU;
  return Math.abs(e - Math.round(e));
}

/** WHO TURNS WHAT: every machine that plays belongs to one of the nine wheels after the first. A song may say so
    (`world.wheels`); else machines that wake close together share one. first: [{ key, b: first beat }] → [{ b, keys }] ≤ 9 */
export function wheelsOf(first, W){
  const n = TRAIN.length - 1, F = first.filter(f => Number.isFinite(f.b)).sort((a, b) => a.b - b.b), said = Array.isArray(W?.wheels) ? W.wheels.filter(w => Array.isArray(w) && Number.isFinite(w[0])).slice(0, n) : [];
  const out = said.map(([b, ...keys]) => ({ b, keys })), has = new Set(out.flatMap(g => g.keys));
  if (!out.length) for (const f of F){ const g = out[out.length - 1]; if (g && Math.abs(g.b - f.b) < 1e-6) g.keys.push(f.key); else out.push({ b: f.b, keys: [f.key] }); }
  else for (const f of F) if (!has.has(f.key)){ let g = out[0]; for (const q of out) if (q.b <= f.b + 1e-6) g = q; g.keys.push(f.key); }      // (one the song forgot: the wheel already turning)
  while (out.length > n){ let k = 1; for (let i = 2; i < out.length; i++) if (out[i].b - out[i - 1].b < out[k].b - out[k - 1].b) k = i; out[k - 1].keys.push(...out[k].keys); out.splice(k, 1); }
  return out;
}

export function solveClock(cues){
  const beat = cues?.beat > 0 ? cues.beat : .5, rollT = cues?.rollT ?? 2.6, W = cues?.world || {};
  const mel = Array.isArray(cues?.melody) ? cues.melody : [];
  const L = cues?.loopBeats > 0 ? cues.loopBeats : mel.reduce((s, n) => s + n[1], 0) || 32;
  const P = cues?.P > 0 ? cues.P : rollT + L * beat + 1.2, at = b => rollT + b * beat, num = (x, d) => Number.isFinite(x) ? x : d;
  const lapOf = t => t < 0 ? 0 : Math.floor(t / P), tauOf = t => t < 0 ? t : t - lapOf(t) * P;
  const back = Math.max(.1, num(W.reset, 1)), home = tau => smooth((tau - (P - back - .02)) / back);   // (the breath: the clock is set back for the next lap)

  // the day
  const dayE = envelope(list(W.day).length ? W.day : [[0, .3], [L * .5, .5], [L, .85]]), day0 = dayE(-1e9);
  const day = t => { const x = tauOf(t); return dayE((x - rollT) / beat) * (1 - home(x)) + day0 * home(x); };

  // the master: steps of `grain` beats, each landing on its beat
  const stop = num(W.stop, L), grain = list(W.grain).filter(g => g[1] > 0); if (!grain.length || grain[0][0] > 0) grain.unshift([0, 1]);
  const M = b => { if (b < 0) return 0; const c = Math.min(b, stop - 1e-7); let s = grain[0]; for (const g of grain) if (g[0] <= c + 1e-9) s = g; else break;
    const g = s[1], k = Math.floor((c - s[0]) / g + 1e-9), u = Math.min(b - s[0] - k * g, g) * beat, T = Math.min(.19, g * beat * .98);
    return s[0] + g * (k + (g < .13 ? u / (g * beat) : step(u / T))); };
  const total = Math.round(M(1e9)), cut = Math.min(num(W.cut, L), stop), Mcut = Math.round(M(cut - 1e-6));
  const turn = t => { const l = lapOf(t); return l * total + M((tauOf(t) - rollT) / beat); };
  /* the train and the anchor are the master read through a ruler: a slope per stretch of beats, the beats whole */
  const ruler = pts => { const S = []; let y = 0; pts.forEach(([b, k], i) => { if (i) y += S[i - 1].k * (b - S[i - 1].b); S.push({ b, k, y }); }); return m => { let s = S[0]; for (const q of S) if (q.b <= m) s = q; else break; return s.y + s.k * (m - s.b); }; };
  const rate = list(W.rate).map(([b, k]) => [b, Math.max(1, Math.round(k))]); if (!rate.length || rate[0][0] > 0) rate.unshift([0, 1]);
  const R = ruler(rate), Tall = Math.round(R(total)), Tcut = Math.round(R(Mcut)), teeth = t => R(M((tauOf(t) - rollT) / beat));
  const train = t => lapOf(t) * Tall + teeth(t);
  const N = ruler(grain.map(([b, g]) => [b, 1 / (g < .45 ? 2 : g)])), Nall = Math.round(N(total));
  const free = t => { const b = (tauOf(t) - rollT) / beat; let v = 0; grain.forEach(([b0, g], i) => { if (g < .45) v = Math.max(v, smooth((b - b0) / .5) * (1 - smooth((b - (grain[i + 1]?.[0] ?? 1e9)) / .3 + 1))); }); return v; };
  const runs = grain.map(([b0, g], i) => [b0, Math.min(grain[i + 1]?.[0] ?? stop, stop), g]).filter(q => q[2] < .45 && q[1] > q[0]).map(([a, b]) => ({ a, b, n: Math.round((b - a) * beat * 6) }));      // (six teeth a second: whole ones, so it lands where it was)
  const RUN = runs.reduce((s, q) => s + q.n, 0), escape = t => { const b = (tauOf(t) - rollT) / beat; let e = (lapOf(t) * Nall + N(M(b))) / 2 + lapOf(t) * RUN; for (const q of runs){ const u = clamp((b - q.a) / (q.b - q.a)), k = .06; e += q.n * (u < k ? u * u / (2 * k) : u > 1 - k ? 1 - k - (1 - u) ** 2 / (2 * k) : u - k / 2) / (1 - k); } return e; };
  const letGo = t => clamp(M((tauOf(t) - rollT) / beat), 0, Mcut);           // (what the train is given: nothing after `cut`)

  // the hands
  const C = W.clock || {}, perMin = num(C.beats, 4), six = Math.round(M(num(C.six, Math.round(L / 8) * 4) + .45 / beat));
  const hourAt = m => 6 + (m - six) / perMin / 60;
  const hour = t => { const x = tauOf(t), h = home(x); return hourAt(letGo(t)) * (1 - h) + hourAt(0) * h; };

  // the panes: notes, and the strokes of the hour
  const notes = Array.from({ length: 12 }, () => []); { let b = 0; for (const [n, d, v] of mel){ notes[pcOf(n)].push({ t: at(b), d: d * beat, v: v ?? 1 }); b += d; } }
  const strokes = (Array.isArray(W.strokes) ? W.strokes : []).filter(Number.isFinite).map(at), struckOut = strokes.length ? strokes[strokes.length - 1] + 2 * beat : 0;
  const pane = (h, x) => { const N = notes[h]; let v = 0; for (let i = N.length - 1; i >= 0; i--){ const e = N[i], dt = x - e.t; if (dt < 0) continue; if (dt > 9) break; v = Math.max(v, (.35 + .65 * e.v) * clamp(dt / .04) * Math.exp(-Math.max(0, dt - e.d * .75) / .5) * (.62 + .38 * Math.exp(-dt / .35))); } return v; };
  const stroke = (h, x) => { const k = (h + 11) % 12, s = strokes[k]; if (s === undefined || x < s) return 0; const dt = x - s; return (.62 + .5 * Math.exp(-dt / .4)) * clamp(dt / .03) * (1 - smooth((x - struckOut) / 1.2)); };
  /* while the clock strikes, the strokes are what is counted: the tune's panes step back */
  const hush = x => strokes.length ? 1 - .72 * smooth((x - strokes[0] + beat) / beat) * (1 - smooth((x - struckOut + .2) / .2)) : 1;
  const panes = (t, out) => { const x = tauOf(t), on = 1 - home(x), q = hush(x); for (let h = 0; h < 12; h++) out[h] = on * Math.min(1.15, Math.max(q * pane(h, x), stroke(h, x))); return out; };

  // the great pendulum: whole bars, and a rod as long as that takes under this world's gravity
  const Q = W.pendulum || {}, bar = 4, period = num(Q.period, Math.max(1, Math.round(16 / (bar * beat))) * bar), rod = clamp(G * (period * beat / TAU) ** 2, 62, 100);
  const rel = num(Q.release, 0), caught = num(Q.catch, rel + Math.floor((L - rel) / period) * period), AMP = .2;
  const pendulum = t => { const b = clamp((tauOf(t) - rollT) / beat, rel, caught) - rel; return -AMP * Math.cos(TAU * b / period); };

  // the key and the weights
  const wd = Array.isArray(W.wind) && W.wind.every(Number.isFinite) && W.wind.length === 3 ? W.wind : [.3, .36, 6];
  const wound = x => { const u = clamp((x - wd[0]) / wd[1], 0, wd[2]), k = Math.floor(u); return (k + smooth((u - k) * 1.45)) / wd[2]; };
  const notch = (Array.isArray(W.bass) ? W.bass : []).filter(Number.isFinite).sort((a, b) => a - b), FALL = .3;
  /* (a song whose bass drops them keeps most of the fall for those bars: 3 u a step is a thing one can see) */
  const n0 = notch.length ? notch[0] / total : 0, n1 = notch.length ? notch[notch.length - 1] / total : 1, share = notch.length > 4 ? envelope([[0, 0], [n0, n0 * .62], [n1, Math.min(.955, n0 * .62 + (n1 - n0) * 1.72)], [1, 1]]) : m => m;
  const spent = x => share(given(x));
  const given = x => { const m = M(x) / total; if (!notch.length || x < notch[0] - 1 || M(x) >= notch[notch.length - 1]) return m;                       // (outside them: as the train lets it)
    let v = notch[0] / total; if (x < notch[0]) return Math.min(m, v); for (let i = 1; i < notch.length; i++){ const h = (notch[i] - notch[i - 1]) / total, dt = (x - notch[i]) * beat; v += dt >= 0 ? h * (1 - .16 * Math.exp(-dt * 9) * Math.abs(Math.sin(dt * 16))) : dt > -FALL ? h * (1 + dt / FALL) ** 2 : 0; } return v; };
  const energy = t => { const x = tauOf(t); return clamp(wound(x) - spent((x - rollT) / beat)); };

  // rings over the cloud, and through the floor
  const young = (L, n, life) => (t, out) => { const x = tauOf(t); let k = 0; for (let i = L.length - 1; i >= 0 && k < n; i--) if (L[i].t <= x && x - L[i].t < life){ out[2 * k] = x - L[i].t; out[2 * k + 1] = L[i].w; k++; } for (; k < n; k++){ out[2 * k] = 99; out[2 * k + 1] = 0; } return out; };
  const wv = (list(W.waves).length ? list(W.waves) : (cues?.drums?.crash || []).map(h => [Array.isArray(h) ? h[0] : h, .7]).slice(0, 12)).map(([b, w]) => ({ t: at(b), w })).sort((a, b) => a.t - b.t);
  const waves = young(wv, 5, 12);
  const rings = young([...(cues?.drums?.crash || []).map(h => Array.isArray(h) ? h : [h, .8]).map(([b, v]) => ({ t: at(b), w: v ?? .8 })), ...strokes.map(t => ({ t, w: .45 }))].filter(e => Number.isFinite(e.t)).sort((a, b) => a.t - b.t), 4, 3);
  const K = Array.isArray(W.sink) && W.sink.length === 4 && W.sink.every(Number.isFinite) ? W.sink : null;
  const sink = t => { if (!K) return 0; const b = (tauOf(t) - rollT) / beat; return 60 * Math.min(clamp((b - K[0]) / K[1]), 1 - clamp((b - K[2]) / K[3])); };

  /* THE SUN. e(day) in degrees and an azimuth, both pinned at `drop`: seen from the drain it stands on the hour hand's tip */
  const D = Array.isArray(W.drain) && W.drain.length > 1 && W.drain.every(Number.isFinite) ? W.drain : [-1.5, 0], tDrop = at(num(W.drop, L)), dayDrop = clamp(dayE(num(W.drop, L)), .66, .96);
  const ha = (hourAt(clamp(M(num(W.drop, L)), 0, Mcut)) / 12) * TAU, tip = [Math.sin(ha) * DIAL.HOUR, DIAL.Y + Math.cos(ha) * DIAL.HOUR], run = D[1] - DIAL.Z;
  const eDrop = clamp(Math.atan2(tip[1] - FLOOR, Math.hypot(run, tip[0] - D[0])) / DEG, 9, 15), azDrop = clamp(Math.atan2(tip[0] - D[0], run) / DEG, -8, 8);
  const elev = envelope([[0, -15], [.3, -4], [.44, 5.0], [.5, 7.4], [.6, 8.8], [dayDrop, eDrop], [1, Math.max(15.6, eDrop + 1.5)]]);
  const azim = d => azDrop + (d - dayDrop) * 3;
  const sun = (t, out) => { const d = day(t), e = elev(d) * DEG, a = azim(d) * DEG; out[0] = Math.sin(a) * Math.cos(e); out[1] = Math.sin(e); out[2] = -Math.cos(a) * Math.cos(e); return out; };

  const tCut = at(cut), order = TRAIN.map((w, k) => k).filter(k => k).sort((a, b) => TRAIN[b].chain - TRAIN[a].chain || TRAIN[b].i - TRAIN[a].i), leave = k => tCut + (order.indexOf(k) % 5) * .25 * beat + (TRAIN[k].chain ? 0 : .125 * beat);      // let go one by one, the biggest first, up each train
  const shiver = x => { const dt = x - tCut; return cut >= stop || dt <= 0 ? 0 : .13 * Math.exp(-dt * 7) * Math.sin(dt * 34); };      // (from running to nothing: the teeth knock back once)
  const drop = t => { const dt = tauOf(t) - tDrop; return dt < 0 ? 0 : smooth(dt / .06) * Math.exp(-dt * 1.5) * (1 - smooth((dt - .9) / .3)); };
  return { P, at, beat, L, total, escape, drop, rod, period, eDrop, azDrop, tDrop, tip, strokes, day, sun, turn, hour, panes, pendulum, waves, elev,
    key: t => energy(t) * TAU, weight: energy,
    train, rings, sink, free, disc: t => smooth((day(t) - .46) / .04),
    tick: t => Math.cos(Math.PI * (lapOf(t) * Nall + N(M((tauOf(t) - rollT) / beat)))),
    /* teeth: whole ones a lap, so a wheel that woke late is still in step with its neighbour, lap after lap */
    wheel: (k, t, wake) => { const own = k === 0 ? Tall : Tcut, w = Math.min(own, Math.round(R(M((wake - rollT) / beat - 1e-6)))); return lapOf(t) * (own - w) + clamp(teeth(t), w, own) - w - shiver(tauOf(t)); },
    slip: (k, t, wake) => { const x = tauOf(t), a = k === 0 ? 1 : smooth((x - wake + .5) / .42), b = k === 0 || cut >= stop ? 0 : smooth((x - leave(k)) / .34); return Math.max(1 - a, b); },
    flash: (k, t, wake) => { const dt = tauOf(t) - wake + .1; return k && dt >= 0 && dt < 3 ? Math.exp(-dt / .4) : 0; } };
}
