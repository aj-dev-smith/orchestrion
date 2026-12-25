/* ============================================================
   THE CLOCKTOWER's own score. PURE (no THREE, no DOM): the song's cues → everything the clock does, each a
   closed-form function of songTime (scrub backwards and every tooth is where it was).

     solveClock(cues) → {
       P, at(beat)
       day(t) 0..1        before dawn … full sun             sun(t, out) → [x, y, z] toward the sun (solved: below)
       turn(t)            THE MASTER: beats the escapement has let through. A staircase (`grain`: how many beats a
                          step is), never a drift: at every grid beat it is exactly on time
       hour(t)            what the hands say, in hours. Geared to the master: one minute a bar
       panes(t, out)      the 12 hour panes, 0..1: a melody note lights the hour of its pitch (C at XII, chromatic:
                          A is IX, and F sharp is VI), the strokes of the hour light I, II, III … and leave them lit
       pendulum(t)        the great pendulum's angle, and its rod's length `rod`: true to this world's gravity
       key(t)             the winding key: wound in the roll-in, unwinding with the master
       weight(t) 0..1     the drive weights: up when wound, down when it has run
       waves(t, out)      rings going out over the cloud: [age s, weight] × 3 (age 99 = none)
       tick(t)            the anchor of the escapement: −1 | 1, rocking on each step
       wheel(k, t, wake)  how far wheel k has turned, in teeth · slip(t, wake) how far it stands out of mesh, 0..1
     }

   song.world (data, all optional; every list is [[beat, value], …]):
     day, grain, strokes: [beat…], cut: beat (the train is let go), stop: beat (the last tick), clock: { six: beat, beats: 4 }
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
  const out = []; for (let i = 0; i < 5; i++) for (const c of chains) out.push(c[i]);
  return out;
})();
/** how far two neighbours are from meshing, in teeth (0 = a tooth in a gap): p drives w, turned a and b radians */
export function meshError(p, w, a, b){
  const u = (w.psi - (p.phase + a)) * p.N, v = (w.psi + Math.PI - (w.phase + b)) * w.N, e = (u + v - Math.PI) / TAU;
  return Math.abs(e - Math.round(e));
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
  const panes = (t, out) => { const x = tauOf(t), on = 1 - home(x); for (let h = 0; h < 12; h++) out[h] = on * Math.min(1.15, Math.max(pane(h, x), stroke(h, x))); return out; };

  // the great pendulum: whole bars, and a rod as long as that takes under this world's gravity
  const Q = W.pendulum || {}, bar = 4, period = num(Q.period, Math.max(1, Math.round(16 / (bar * beat))) * bar), rod = clamp(G * (period * beat / TAU) ** 2, 62, 100);
  const rel = num(Q.release, 0), caught = num(Q.catch, rel + Math.floor((L - rel) / period) * period), AMP = .2;
  const pendulum = t => { const b = clamp((tauOf(t) - rollT) / beat, rel, caught) - rel; return -AMP * Math.cos(TAU * b / period); };

  // the key and the weights
  const wd = Array.isArray(W.wind) && W.wind.every(Number.isFinite) && W.wind.length === 3 ? W.wind : [.3, .36, 6];
  const wound = x => { const u = clamp((x - wd[0]) / wd[1], 0, wd[2]), k = Math.floor(u); return (k + smooth((u - k) * 1.45)) / wd[2]; };
  const energy = t => { const x = tauOf(t); return clamp(wound(x) - M((x - rollT) / beat) / total); };

  // rings over the cloud
  const wv = (list(W.waves).length ? list(W.waves) : (cues?.drums?.crash || []).map(h => [Array.isArray(h) ? h[0] : h, .7]).slice(0, 12)).map(([b, w]) => ({ t: at(b), w })).sort((a, b) => a.t - b.t);
  const waves = (t, out) => { const x = tauOf(t); let k = 0; for (let i = wv.length - 1; i >= 0 && k < 3; i--) if (wv[i].t <= x && x - wv[i].t < 10){ out[2 * k] = x - wv[i].t; out[2 * k + 1] = wv[i].w; k++; } for (; k < 3; k++){ out[2 * k] = 99; out[2 * k + 1] = 0; } return out; };

  /* THE SUN. e(day) in degrees and an azimuth, both pinned at `drop`: seen from the drain it stands on the hour hand's tip */
  const D = Array.isArray(W.drain) && W.drain.length > 1 && W.drain.every(Number.isFinite) ? W.drain : [-1.5, 0], tDrop = at(num(W.drop, L)), dayDrop = clamp(dayE(num(W.drop, L)), .66, .96);
  const ha = (hourAt(clamp(M(num(W.drop, L)), 0, Mcut)) / 12) * TAU, tip = [Math.sin(ha) * DIAL.HOUR, DIAL.Y + Math.cos(ha) * DIAL.HOUR], run = D[1] - DIAL.Z;
  const eDrop = clamp(Math.atan2(tip[1] - FLOOR, Math.hypot(run, tip[0] - D[0])) / DEG, 9, 15), azDrop = clamp(Math.atan2(tip[0] - D[0], run) / DEG, -8, 8);
  const elev = envelope([[0, -15], [.3, -4], [.44, 1.4], [.5, 3.1], [.6, 6.6], [dayDrop, eDrop], [1, Math.max(15.6, eDrop + 1.5)]]);
  const azim = d => azDrop + (d - dayDrop) * 9;
  const sun = (t, out) => { const d = day(t), e = elev(d) * DEG, a = azim(d) * DEG; out[0] = Math.sin(a) * Math.cos(e); out[1] = Math.sin(e); out[2] = -Math.cos(a) * Math.cos(e); return out; };

  return { P, at, beat, L, total, rod, period, eDrop, azDrop, tDrop, tip, strokes, day, sun, turn, hour, panes, pendulum, waves, elev,
    key: t => energy(t) * TAU, weight: energy,
    tick: t => { const m = turn(t), g = (() => { const b = Math.max(0, (tauOf(t) - rollT) / beat); let s = grain[0]; for (const q of grain) if (q[0] <= b) s = q; return Math.max(1, s[1]); })(), u = m / g; return Math.cos(Math.PI * u); },
    /* teeth: whole ones a lap, so a wheel that woke late is still in step with its neighbour, lap after lap */
    wheel: (k, t, wake) => { const w = Math.round(M((wake - rollT) / beat - 1e-6)), own = k === 0 ? total : Mcut, m = M((tauOf(t) - rollT) / beat); return lapOf(t) * Math.max(0, own - Math.min(w, own)) + clamp(m, Math.min(w, own), own) - Math.min(w, own); },
    slip: (k, t, wake) => { const x = tauOf(t), a = k === 0 ? 1 : smooth((x - wake + .5) / .42), b = k === 0 || cut >= stop ? 0 : smooth((x - at(cut) - .06 * (10 - k)) / .5); return Math.max(1 - a, b); } };
}
