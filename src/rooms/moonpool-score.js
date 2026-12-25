/* ============================================================
   THE MOON POOL's own score. PURE: no THREE, no DOM. `solvePool(cues)` reads the song (its lead, and the track's
   `world`: sections, loudness, every strike of every machine) and gives closed-form functions of songTime:

     drops      the TUNE. Every lead note is a drop of water, let go of a stone tip exactly sqrt(2h/g) before
                its beat, so it meets its own reflection on the beat. Its place is its pitch: a keyboard
                of falling water across the open lane behind the grand, low on the left (LANE)
     rings      every strike, of every machine, opens a ring on the lake at that machine's raft (or where a drop
                lands): wavelength = pitch, height = how hard. Nothing else moves the water, so a rest is a mirror.
                The vault shows the same rings again, as light (moonpool-stone.js)
     keys       the pianist's notes (the Marble Grand's, and the Harp Column's above them): 88 columns of the far shore, his lowest
                note at the left horn, his highest at the right, and moonlight climbs the ones he strikes
     stars      from the water on (bar 27) each arpeggio note lights ONE stone of the vault and leaves it lit: time
                runs left to right, pitch climbs. By the return the roof is a sky, and the sky is the piece.
                The last page puts them out in the order they came, all but six: those turn gold, one by
                one, on the marble's own tune
     moon(t)    how high the moon is, in u over the water. Under 0 it is IN the lake and nowhere else.
                It comes up under the thirds, sinks one step with each of the eight bowls, breaks the surface when the music turns
                to C sharp minor and then climbs one step with each step of the bass that walks under the tide, tears free of
                the lake ON the loudest bar, and sets a step at a time over the last page: under on the last chord
     tides      an 84 u ball does that to a lake: a great slow ring from its water line at each step, the greatest when it tears free
     hush(t)    how dark the stone is, near the moon and far from it, and where the edge is: at the peak the light runs out from the moon over
                the hall; before the return it goes back into it
     light(t)   0..1: the marble's first ring uncovers it, the ring of its fall puts it out
   ============================================================ */
export const G = 14.5;                                                    // (the engine's own: engine.js G.y = −14.5, checked in the test)
export const RINGS = 26, OWN = 2, TIDES = 4, KEYS = 88, STARS = 420, DROPS = 260;      // (ring slots: the music's, the marble's two, the moon's)
export const MOON = { x: -24, z: -150, R: 42, DEEP: -64, HIGH: 60, TOP: -46, STEP: 4.4 };
export const LANE = { x: 31, z: -2.5, bow: 4 };                           // the lane the drops land in: x across, z at the middle, how far its ends come forward
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midiOf = n => { const m = /([A-G])(#?)(\d)/.exec(String(n)); return m ? PC[m[1]] + (m[2] ? 1 : 0) + 12 * (+m[3] + 1) : 60; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), S3 = x => { x = clamp(x); return x * x * (3 - 2 * x); };

/** C1 through [t, v] points: smoothstep between neighbours (monotone: it never overshoots) */
export function ease(pts){ const p = pts.slice().sort((a, b) => a[0] - b[0]); return t => {
  if (t <= p[0][0]) return p[0][1]; const n = p.length - 1; if (t >= p[n][0]) return p[n][1];
  let i = 0; while (p[i + 1][0] < t) i++; const [a, x] = p[i], [b, y] = p[i + 1]; return x + (y - x) * S3((t - a) / Math.max(1e-6, b - a)); }; }
/** one step of the moon: struck, it goes, and settles (0..1 over 0..1, no jolt at either end) */
const heave = x => S3(1 - Math.pow(1 - clamp(x), 1.6));
const line = pts => t => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t < pts[i][0]){ const [a, x] = pts[i - 1], [b, y] = pts[i]; return x + (y - x) * (t - a) / (b - a); } return pts[pts.length - 1][1]; };

/** where the lane's key u (0 low … 1 high) is, and how high its tip hangs over the water */
export const laneAt = u => { const s = 2 * u - 1; return { x: LANE.x * s, z: LANE.z + LANE.bow * s * s, h: 66 - 16 * u + 2.4 * Math.sin(u * 47) }; };
export const fallTime = h => Math.sqrt(2 * h / G);
/** a note's water: wavelength (u), how fast its ring runs (u/s) */
export const waveLen = m => 9.5 * Math.pow(2, -(clamp(m, 28, 100) - 34) / 23);
export const ringSpeed = lam => 5.2 + 1.05 * lam;

export function solvePool(cues){
  const c = cues || {}, w = c.world || {}, beat = c.beat || .5, rollT = c.rollT ?? 2.6;
  const mel = Array.isArray(c.melody) && c.melody.length ? c.melody : [['C4', 4], ['E4', 4], ['G4', 4], ['C5', 4]];
  const len = mel.reduce((s, n) => s + n[1], 0), T = w.end || len, P = c.P || rollT + len * beat + 1.2, at = b => rollT + b * beat;
  const sec = Object.fromEntries(w.sections || []), S = (k, f) => at(sec[k] ?? f * T);
  const tau = t => t < 0 ? t : t % P;

  // ---- the tune: a drop a note
  const ms = mel.map(n => midiOf(n[0])), lo = Math.min(...ms), hi = Math.max(...ms), u = m => hi > lo ? (m - lo) / (hi - lo) : .5;
  const drops = []; { let b = 0; mel.forEach(([n, d, v = .7], i) => { const L = laneAt(u(ms[i])); drops.push({ t: at(b), m: ms[i], vel: v, dur: d * beat, ...L, fall: fallTime(L.h) }); b += d; }); }
  const tips = [...new Set(ms)].sort((a, b) => a - b).map(m => ({ m, ...laneAt(u(m)) }));
  while (drops.length > DROPS) drops.pop();

  // ---- the moon
  const deep = MOON.DEEP, tide = S('tide', .457), peak = at(w.peak ?? .528 * T), crest = at(w.crest ?? .31 * T), last = at(w.last ?? .967 * T), end = at(T);
  const down = (w.descent || []).map(e => at(e[0])), pts = [[rollT + 1, deep], [S('descent', .092) - .4, MOON.TOP]];
  down.forEach((t, i) => { const y = MOON.TOP - MOON.STEP * (i + 1); if (t > pts[pts.length - 1][0]) pts.push([t, pts[pts.length - 1][1]]); pts.push([Math.min(t + 1.1, (down[i + 1] ?? Infinity) - .02), y]); });
  const low = pts[pts.length - 1][1];
  // up with the bass that walks under the tide: a step a strike, and the last one, on the peak, pulls its lower limb out of the lake
  const walk = l => (l || []).map(at).sort((a, b) => a - b), up = walk(w.ascent).filter(t => t < peak - .2), dn = walk(w.farewell).filter(t => t <= last + .01), Y0 = -MOON.R - 2.5, Y1 = MOON.R - 6, Y2 = MOON.R + 9, Y3 = 56, Y4 = -MOON.R + 1;
  if (!up.length) up.push(tide); if (!dn.length) dn.push(S('farewell', .885));
  pts.push([S('rubato', .187), low], [S('climb', .232), low + 10], [crest, -MOON.R - 2], [S('water', .365) - 1, -MOON.R - 3], [S('water', .365) + 7, deep + 6], [Math.max(up[0] - 1.5, S('water', .365) + 8), Y0]);
  const rise0 = ease(pts), aloft = ease([[peak + 1.3, Y2], [S('calm', .573), 57], [S('return', .666), MOON.HIGH], [dn[0], Y3]]), gone = ease([[last + .9, Y4 - 5], [Math.min(P - .8, end - .2), deep]]);
  const stairs = (l, t1, a, b, k, go) => t => { let i = 0; while (i + 1 < l.length && l[i + 1] <= t) i++; const g = (l[i + 1] ?? t1) - l[i], x = (t - l[i]) / g; return a + (b - a) * (i + (1 - k) * clamp(x) + k * heave(x / go)) / l.length; };
  const climb = stairs(up, peak, Y0, Y1, .88, .62), sink = stairs(dn, last, Y3, Y4, .42, .8);      // (a heave, then a rest: with the sound off you can count the steps)
  const moon0 = t => t < up[0] ? rise0(t) : t < peak ? climb(t) : t < peak + 1.3 ? Y1 + (Y2 - Y1) * heave((t - peak) / 1.3) : t < dn[0] ? aloft(t) : t < last ? sink(t) : t < last + .9 ? Y4 - 5 * S3((t - last) / .9) : gone(t);
  const moon = t => t < 0 ? deep : moon0(tau(t));
  /** what it does to the lake: { t, r0 (its water line), amp, sp } */
  const tides = []; for (const [l, late] of [[up, 0], [[peak], 1], [dn, 0], [[last], 2]]) for (const t of l){ if (late === 0 && t >= last - .01) continue; const y = moon0(Math.min(P, t + .25)); if (Math.abs(y) < MOON.R || late) tides.push({ t, r0: Math.sqrt(Math.max(36, MOON.R ** 2 - y * y)), amp: [.085, .28, .12][late], lam: [10, 15, 9][late], sp: [21, 27, 17][late], life: [4.6, 7.4, 6][late] }); }
  tides.sort((a, b) => a.t - b.t); tides.forEach((e, i) => { e.life = Math.min(e.life, (tides[i + TIDES]?.t ?? Infinity) - e.t, Math.max(.1, P - e.t - .05)); });

  // ---- the marble's two rings: one uncovers the moon, one puts it out
  const M = w.marble || null, tIn = M ? at(M.pad[2]) : -Infinity, tOut = M ? at(M.drain[2]) : P + 9;
  const inn = x => x < tIn ? 0 : S3((x - tIn) / 1.7), light = t => { if (!M) return 1; const x = tau(t); return Math.max(inn(x) * (1 - S3((x - tOut - .15) / 2.1)), inn(x - P)); };      // (x − P: the next lap's fall begins before this one's seam)
  /** out = [lit: x, z, radius it has reached · out: x, z, radius already dark] */
  const veil = (t, out) => { let x = tau(t); if (x - P >= tIn) x -= P; if (!M){ out[0] = out[1] = out[3] = out[4] = 0; out[2] = 1e4; out[5] = 0; return out; }
    out[0] = M.pad[0]; out[1] = M.pad[1]; out[2] = x < tIn ? 0 : 6 * (x - tIn) + 26 * (x - tIn) ** 2; out[3] = M.drain[0]; out[4] = M.drain[1]; out[5] = x < tOut ? 0 : 5 * (x - tOut) + 20 * (x - tOut) ** 2; return out; };

  /** the marble coming in: out = [x, y over the water, z, how bright]. It falls 1.2 s onto its pad and is thrown up again (album/hero.js) */
  const ember = (t, out) => { let x = tau(t); if (x - P >= tIn - 3) x -= P; const s = x - tIn; out[3] = 0; if (!M || s < -1.6 || s > 3) return out; const u = Math.min(s, 1.12), y = M.up ?? 9; out[0] = M.pad[0]; out[2] = M.pad[1] + (s < 0 ? -1.17 * Math.max(-1.2, s) : 0); out[1] = y + (u < 0 ? G / 2 * (1.44 - (1.2 + Math.max(-1.2, u)) ** 2) : G * (1.12 * u - u * u / 2)); out[3] = S3((s + 1.6) / .5) * (1 - S3((s - .6) / 2.2)); return out; };
  const dawn = t => { if (!M) return 0; let x = tau(t); if (x - P >= tIn - 4) x -= P; return x > tIn + 3 ? 0 : S3((x - tIn + 4) / 1.5) * (1 - S3((x - tIn) / 2)); };

  /** how dark the hall is (0 as bright as it gets … 1). The moonrise is dusk: the lake is the lamp and the far stone barely there. The great
      chords half open it, the moon's own rise opens it all the way; then 1 for the return and the last page (the moon keeps to itself, and the roof is a sky) */
  const DUSK = .85, ret = S('return', .666), HOLD = .9, dark = ease([[S('climb', .232), DUSK], [crest - .4, DUSK], [crest + 1.6, .42], [S('water', .365) - 1, .8], [tide, HOLD], [peak, HOLD]]), night = t => { const o = hush(t, []); return o[1]; };
  /** out = [near the moon, far from it, how far (u from the moon) the near reaches]. The peak's light runs out from the moon; the return's dark closes in on it */
  const R1 = 420, R0 = 56, CALM = [.25, .6, 140], calm = S('calm', .573), hush = (t, out) => { const x = tau(t);
    if (x < peak){ out[0] = out[1] = dark(x); out[2] = 0; }
    else if (x < ret - 5){ out[0] = 0; out[1] = HOLD; out[2] = R1 * (1 - (1 - clamp((x - peak) / 2.6)) ** 2); if (x > peak + 2.6){ const c = S3((x - calm + 2) / 7); out[0] = CALM[0] * c; out[1] = CALM[1] * c; out[2] = R1 + (CALM[2] - R1) * c; } }
    else { const k = S3((x - ret + 5) / 7.5), m = S3((x - S('farewell', .885)) / Math.max(1, last - S('farewell', .885))); out[1] = x < P - 3 ? CALM[1] + (1 - CALM[1]) * k : 1 - (1 - DUSK) * S3((x - P + 3) / 2); out[0] = Math.min(out[1], CALM[0] + (.72 - CALM[0]) * k + .28 * m); out[2] = CALM[2] + (R0 - CALM[2]) * k; }
    return out; };

  // ---- loudness (0..1), and the slow swell it raises
  const L0 = w.loud?.length > 1 ? line(w.loud.map(([b, v]) => [at(b), v])) : () => .5;
  const loud = t => { const x = tau(t); return x < 0 ? 0 : L0(x) * S3(x / 2) * (1 - S3((x - end + 1) / 2)); };

  // ---- the pianist: 88 columns. His own lowest note is the first, his highest the last, and a column answers the pitch nearest to it
  const N = w.notes || {}, keyEv = Array.from({ length: KEYS }, () => []), hands = (N.dulcimer ? [...N.dulcimer, ...(N.harpcolumn || [])] : mel.map((n, i) => [(drops[i]?.t - rollT) / beat, ms[i], n[2] ?? .7])).filter(e => Number.isFinite(e[0]));
  const kp = hands.map(e => e[1]), k0 = Math.min(...kp), k1 = Math.max(...kp, k0 + 1), keyOf = m => clamp(Math.round((m - k0) / (k1 - k0) * (KEYS - 1)), 0, KEYS - 1), pitchOf = k => Math.round(k0 + k / (KEYS - 1) * (k1 - k0));
  { const by = new Map(); for (const [b, m, v] of hands) (by.get(m) || by.set(m, []).get(m)).push([at(b), v]); for (let k = 0; k < KEYS; k++) keyEv[k] = (by.get(pitchOf(k)) || []).slice(); }
  keyEv.forEach(l => l.sort((a, b) => a[0] - b[0]));
  /** out[2k] = how lit column k is, out[2k+1] = seconds since it was struck */
  const keys = (t, out) => { const x = tau(t); for (let k = 0; k < KEYS; k++){ const l = keyEv[k]; let i = l.length - 1; while (i >= 0 && l[i][0] > x) i--; if (i < 0 || x - l[i][0] > 7){ out[2 * k] = 0; out[2 * k + 1] = 9; } else { out[2 * k] = l[i][1] * Math.exp(-(x - l[i][0]) / 1.5); out[2 * k + 1] = x - l[i][0]; } } return out; };

  // ---- the sky the arpeggios make: { t, off, p: 0..1 through its passage, u: 0..1 pitch, row, w, gold }
  const from = sec.water ?? .3 * T, to = sec.tune ?? .8 * T, pool = [];
  for (const [k, l] of Object.entries(N.dulcimer ? { dulcimer: N.dulcimer, harpcolumn: N.harpcolumn || [] } : { melody: mel.map((n, i) => [(drops[i]?.t - rollT) / beat, ms[i], n[2] ?? .7]) })) for (const [b, m, v] of l) if (Number.isFinite(b) && b >= from && b < to) pool.push({ b, m, v, k });
  pool.sort((a, b) => a.b - b.b || a.m - b.m);
  const TUNE = (w.tune || []).slice(0, 8), cap = STARS - TUNE.length, step = Math.max(1, pool.length / cap), pick = Array.from({ length: Math.min(cap, pool.length) }, (_, i) => pool[Math.floor(i * step)]);
  const rows = 5, span = (to - from) / rows, offA = S('farewell', .885), offB = last - .6, pm = pick.map(e => e.m), mlo = Math.min(...pm), mhi = Math.max(...pm);
  const stars = pick.map((e, i) => { const r = Math.min(rows - 1, Math.floor((e.b - from) / span)); return { t: at(e.b), off: offA + (offB - offA) * i / Math.max(1, pick.length - 1), p: (e.b - from) / span - r, row: r, u: mhi > mlo ? (e.m - mlo) / (mhi - mlo) : .5, w: .45 + .55 * e.v, gold: 0, key: keyOf(e.m), first: i < 18 ? 1.4 * (1 - i / 24) : 0 }; });       // (the first ones flash: this is where you learn the rule)
  const tl = TUNE.map(e => midiOf(e[1])), ta = Math.min(...tl), tb = Math.max(...tl);
  TUNE.forEach(([b, n], i) => stars.push({ t: at(b), off: tOut < P ? tOut + .9 + .55 * i : end, p: (b - TUNE[0][0]) / Math.max(1, TUNE[TUNE.length - 1][0] - TUNE[0][0]), row: -1, u: tb > ta ? (midiOf(n) - ta) / (tb - ta) : .5, w: 1, gold: 1, i, key: 0 }));

  return { P, T, at, tau, drops, tips, moon, tides, light, night, hush, veil, ember, dawn, loud, keys, keyOf, stars, tIn, tOut, tide, peak, crest, last, end, notes: N, tune: TUNE.map(e => at(e[0])), marble: M, lo, hi, rollT, sec: { return: ret, farewell: S('farewell', .885), last } };
}

/* ---- THE RINGS: every strike, sorted. Each has its own slot (i mod RINGS) and dies before that slot is needed
   again, so a ring is never cut off and the state is a pure function of the time. Where the music is so thick that rings would starve each
   other (the tide), strikes of one raft within MERGE s are one greater ring, and the faintest give way, never a drop's: the
   loudest water has the longest rings. ---- */
const MERGE = .12, SPAN = 4.9;
/** srcs: { key: { x, z, w, yaw } } the rafts (from place()) · cueOf: strikes of machines the track says nothing about */
export function solveRings(Q, srcs = {}, cueOf = {}){
  const ev = [], add = (t, x, z, m, v, gold = 0, k = 1) => { const lam = waveLen(m); ev.push({ t, x, z, amp: (.028 + .15 * v ** 1.5) * k, lam, sp: ringSpeed(lam), life: 3.4 + 4 * v + lam * .2, gold, r0: 0 }); };
  for (const d of Q.drops) add(d.t, d.x, d.z, d.m - 6, .22 + .72 * d.vel, 0, 1.1), ev[ev.length - 1].drop = 1;
  for (const [k, s] of Object.entries(srcs)){
    const l = Q.notes[k] ? Q.notes[k].map(([b, m, v]) => ({ t: Q.at(b), m, v })) : (cueOf[k] || []).map((c, i) => ({ t: c.t, m: 52 + 5 * (i % 5), v: c.w ?? .6 }));
    const ps = l.map(e => e.m), a = Math.min(...ps), b = Math.max(...ps), quiet = { bowwheel: .5, dulcimer: .8, harpcolumn: .75 }[k] ?? 1;
    let prev = null, first = -9; for (const e of l.slice().sort((a, b) => a.t - b.t || a.m - b.m)){ const v = (.028 + .15 * e.v ** 1.5) * quiet;
      if (prev && e.t - first < MERGE){ prev.amp = Math.min(.2, Math.hypot(prev.amp, v)); prev.life = Math.max(prev.life, 3.4 + 4 * e.v + prev.lam * .2); continue; }                          // (a chord on one raft is one ring, from its lowest string)
      first = e.t; const o = (b > a ? (e.m - a) / (b - a) - .5 : 0) * (s.w || 6) * .7; add(e.t, s.x + Math.cos(s.yaw || 0) * o, s.z - Math.sin(s.yaw || 0) * o, e.m, e.v, 0, quiet); prev = ev[ev.length - 1]; }
  }
  for (const t of Q.tune) { const g = ev.find(e => Math.abs(e.t - t) < .02); if (g) g.gold = 1; }
  ev.sort((a, b) => a.t - b.t); if (ev.length > 6000) ev.length = 6000;
  for (let i = 0, n = 0; i + RINGS < ev.length && n < 4000; ){ if (ev[i + RINGS].t - ev[i].t >= SPAN){ i++; continue; }
    let q = -1, a = Infinity; for (let j = i; j <= i + RINGS; j++) if (!ev[j].drop && !ev[j].gold && ev[j].amp < a){ a = ev[j].amp; q = j; } if (q < 0){ i++; continue; } ev.splice(q, 1); n++; i = Math.max(0, i - RINGS); }
  ev.forEach((e, i) => { e.life = Math.min(e.life, (ev[i + RINGS] ?? { t: ev[(i + RINGS) % ev.length]?.t + Q.P }).t - e.t || e.life); });
  const M = Q.marble, own = M ? [{ t: Q.tIn, x: M.pad[0], z: M.pad[1], amp: .13, lam: 3.4, sp: 15, life: 5, gold: 1, r0: 0 }, { t: Q.tOut, x: M.drain[0], z: M.drain[1], amp: .13, lam: 3, sp: 14, life: Math.max(1, Q.P - Q.tOut - .1), gold: 1, r0: .7 }] : [], tides = Q.tides.map(e => ({ ...e, x: MOON.x, z: MOON.z, gold: 0 }));
  /** A[4i..] = x, z, age (−1: none), slope · B[4i..] = wavelength, speed, gold, the radius it starts from. Slots 0..RINGS−1 the music's, then the marble's two, then the moon's */
  return { ev, own, tides, at(t, A, B){
    const n = RINGS + OWN + TIDES; for (let i = 0; i < n; i++){ A[4 * i + 2] = -1; A[4 * i + 3] = 0; B[4 * i] = B[4 * i + 1] = 1; B[4 * i + 2] = B[4 * i + 3] = A[4 * i] = A[4 * i + 1] = 0; }
    const put = (s, e, a, soft = .08) => { const k = 1 - (e.r0 > 1 ? (a / e.life) ** 2.4 : a / e.life), f = k * k * (3 - 2 * k) * Math.min(1, a / soft); A[4 * s] = e.x; A[4 * s + 1] = e.z; A[4 * s + 2] = a; A[4 * s + 3] = e.amp * f; B[4 * s] = e.lam; B[4 * s + 1] = e.sp; B[4 * s + 2] = e.gold; B[4 * s + 3] = e.r0; };
    const x = Q.tau(t); let l = 0, h = ev.length; while (l < h){ const m = (l + h) >> 1; if (ev[m].t <= x) l = m + 1; else h = m; }
    for (let j = l - 1; j >= Math.max(0, l - RINGS); j--){ const e = ev[j], a = x - e.t; if (a < e.life) put(j % RINGS, e, a); }
    own.forEach((e, i) => { const a = x - Q.P - e.t >= 0 ? x - Q.P - e.t : x - e.t; if (a >= 0 && a < e.life) put(RINGS + i, e, a, .25); });
    tides.forEach((e, i) => { const a = x - e.t; if (a >= 0 && a < e.life) put(RINGS + OWN + i % TIDES, e, a, .3); });
    return A; } };
}

/** the lake's slope [x, z] and height at one place, from the same rings the shaders read (a floating thing rides it) */
export function slopeAt(A, B, x, z, out){
  out[0] = out[1] = out[2] = 0;
  for (let i = 0; i < RINGS + OWN + TIDES; i++){ const a = A[4 * i + 2]; if (a < 0) continue; const dx = x - A[4 * i], dz = z - A[4 * i + 1], r = Math.hypot(dx, dz) + 1e-3, lam = B[4 * i], u = r - B[4 * i + 3] - B[4 * i + 1] * a, w = lam * (1.5 + .55 * a);
    if (u > lam * .9 || u < -w * 2.4) continue; const q = clamp(u / (lam * .9)), env = u > 0 ? 1 - q * q * (3 - 2 * q) : Math.exp(-u * u / (w * w)), s = A[4 * i + 3] * env / Math.sqrt(1 + Math.max(0, r - B[4 * i + 3]) * .055), ph = 6.2832 * u / lam; out[0] += dx / r * s * Math.cos(ph); out[1] += dz / r * s * Math.cos(ph); out[2] += s * lam / 6.2832 * Math.sin(ph); }
  return out; }
