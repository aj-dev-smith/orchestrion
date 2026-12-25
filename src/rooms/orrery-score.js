/* ============================================================
   THE ORRERY's own score. PURE (no THREE, no DOM): the song's cues → everything the sky does, each a
   closed-form function of songTime (scrub backwards and the same tooth stands in the same place).

   THE IDEA. One thing in this sky is not lit: a great round hole in the stars, standing in a brass ring. It is
   Jupiter, and its lamp has not been lit yet. On the hymn's first downbeat the lamp behind it burns; a hair of
   light runs round the edge; and from there to the end the globe is played:
     · DRUMS   the globe is built of thirteen latitude drums. Eleven are the hymn's own eleven pitches, low notes
               south and high notes north. A drum turns only while its note is sung, as far as the note is long
     · JEWELS  every sung note sets a carnelian in its drum under the meridian ON its beat; the drum's own turning
               carries it off, so the tune is left written round the planet. For the great statement every drum has
               come round exactly once: the same stones pass under the meridian on the same notes, and burn
     · THE SPOT stands under the meridian when the last chord hangs (solved: its drum has nothing else to do)
     · PLANETS step on the horn tune, waltz in the dance, and every arm is solved BACKWARD so that all of them
               reach Jupiter's meridian on the great downbeat, and again on the last chord
     · THE SUN rides its hoop from behind the globe, clears the limb where the hymn opens out, and is overhead
               for the great statement: the globe's phase is only ever the angle between the two

   song.world directs it: { form: { section: beat, … }, hymn: [[beat, midi, beats, statement 1|2|3]], horn: [[beat, midi, beats]],
   wheels: [[beat, midi], …] × 4, comets: [[b0, b1, −1|1]], guest: [[beat, midi]] }. A song that says nothing gets the
   same day in its own length, with its own melody as the hymn. */
const PCS = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export const midiOf = n => { if (Number.isFinite(n)) return n; const m = /^([A-G]#?)(-?\d)/.exec(n || ''); return m ? PCS[m[1]] + 12 * (+m[2] + 1) : 60; };
export const N_DRUM = 13, MAX_JEWEL = 150, N_PLANET = 5, N_MOON = 4, N_RING = 4, N_BULB = 72, MAX_COMET = 8, MAX_TUNE = 48;
export const TURN = 10 * Math.PI / 180;                      // how far a drum turns for one beat of its note
export const AXIS = 8.5 * Math.PI / 180;                     // the azimuth where Jupiter stands for the hymn (from straight behind the belt, to the right)
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;

/** a monotone cubic through [[x, y], …] (no overshoot; flat outside) */
export function curve(points){
  const p = points.slice().sort((a, b) => a[0] - b[0]), n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / Math.max(1e-6, p[i + 1][0] - p[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return x => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (x >= p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], u = (x - p[i][0]) / h, a = 1 - u; return a * a * (1 + 2 * u) * p[i][1] + u * u * (3 - 2 * u) * p[i + 1][1] + h * u * a * (a * m[i] - u * m[i + 1]); };
}
/** an angle as a list of solved moves: { t0, t1, d } (d is turned between them) */
const EASE = { soft: smooth, arrive: u => u * u * (2.2 - 1.2 * u), run: u => { const e = .18, v = 1 / (1 - e); return u < e ? v * u * u / (2 * e) : u > 1 - e ? 1 - v * (1 - u) ** 2 / (2 * e) : v * (u - e / 2); } };
const track = (moves, a0 = 0) => t => { let a = a0; for (const m of moves){ if (t <= m.t0) continue; a += t >= m.t1 ? m.d : m.d * (m.e || smooth)((t - m.t0) / (m.t1 - m.t0)); if (m.ring && t > m.t1) a += m.d * .10 * Math.exp(-7 * (t - m.t1)) * Math.sin(24 * (t - m.t1)); } return a; };
const sum = (l, f) => l.reduce((s, x) => s + f(x), 0);

const FORM = { wheels: 0, horns: 12, climb: 26, blaze: 30, shout: 43, fanfare: 48, dance: 54, danceAll: 78, fall: 102, guest: 110, pickup: 124,
  hymn: 126, hymnA2: 150, hymnB: 174, great: 222, greatA2: 246, hang: 262, back: 270, rush: 284, coda: 288, last: 312, hush: 316, end: 318, T: 324 };

/* THE LIGHT, by section: the sky (zenith, middle, horizon, below), the machines' fill lights, the orrery's own lamp */
export const LIGHT = {
  fall:  { zen: [.004, .012, .070], mid: [.008, .026, .120], hor: [.055, .040, .110], nad: [.007, .010, .045], fill: [.035, .042, .10], sky: [.10, .13, .27], gnd: [.10, .06, .04], lamp: .45, stars: 1, rim: .5 },
  night: { zen: [.005, .014, .085], mid: [.009, .032, .150], hor: [.075, .050, .135], nad: [.008, .012, .055], fill: [.105, .125, .30], sky: [.36, .44, .86], gnd: [.34, .20, .12], lamp: 1, stars: 1, rim: 1 },
  blaze: { zen: [.006, .015, .092], mid: [.014, .036, .165], hor: [.190, .070, .115], nad: [.014, .013, .056], fill: [.130, .125, .28], sky: [.42, .46, .84], gnd: [.44, .25, .13], lamp: 1.35, stars: 1, rim: 1.2 },
  rose:  { zen: [.009, .036, .118], mid: [.020, .082, .165], hor: [.320, .090, .135], nad: [.030, .016, .066], fill: [.160, .130, .26], sky: [.46, .66, .82], gnd: [.56, .25, .24], lamp: 1.2, stars: .9, rim: 1.1 },
  ink:   { zen: [.003, .006, .024], mid: [.006, .011, .036], hor: [.016, .020, .046], nad: [.004, .005, .016], fill: [.105, .125, .235], sky: [.50, .62, 1.02], gnd: [.42, .24, .12], lamp: 0, stars: .62, rim: 0 },
  limb:  { zen: [.003, .006, .026], mid: [.007, .011, .038], hor: [.030, .021, .042], nad: [.005, .005, .017], fill: [.115, .120, .215], sky: [1.30, .74, .34], gnd: [.36, .40, .66], lamp: 0, stars: .66, rim: 0 },      // (from here on `sky` is the light from Jupiter's side, `gnd` the light on our side: tilt)
  open:  { zen: [.007, .013, .060], mid: [.022, .024, .085], hor: [.170, .075, .060], nad: [.024, .018, .048], fill: [.160, .134, .190], sky: [1.45, .84, .42], gnd: [.62, .48, .48], lamp: 0, stars: .8, rim: .25 },
  day:   { zen: [.008, .032, .170], mid: [.032, .074, .210], hor: [.500, .215, .085], nad: [.062, .030, .046], fill: [.400, .290, .200], sky: [1.35, 1.0, .62], gnd: [1.90, 1.32, .78], lamp: .5, stars: .8, rim: 1 },
  noon:  { zen: [.006, .036, .200], mid: [.020, .084, .270], hor: [.340, .180, .090], nad: [.036, .030, .070], fill: [.300, .250, .230], sky: [1.10, .90, .74], gnd: [1.25, .86, .56], lamp: 1, stars: .9, rim: 1.2 },
  dawn:  { zen: [.012, .030, .130], mid: [.040, .055, .170], hor: [.300, .110, .070], nad: [.560, .200, .070], fill: [.110, .080, .110], sky: [.34, .32, .46], gnd: [.70, .30, .10], lamp: .25, stars: .8, rim: .2 },
};

export function solveOrrery(cues){
  const W = cues?.world && typeof cues.world === 'object' ? cues.world : {}, beat = cues?.beat > 0 ? cues.beat : .5, rollT = cues?.rollT ?? 2.6;
  const mel = Array.isArray(cues?.melody) ? cues.melody : [], loopBeats = cues?.loopBeats > 0 ? cues.loopBeats : mel.reduce((s, n) => s + n[1], 0) || 32;
  const P = cues?.P > 0 ? cues.P : rollT + loopBeats * beat + 1.2, at = b => rollT + b * beat, k0 = loopBeats / FORM.T;
  const F = {}; for (const k in FORM) F[k] = Number.isFinite(W.form?.[k]) ? W.form[k] : FORM[k] * k0;
  const list = (l, n) => Array.isArray(l) ? l.filter(e => Array.isArray(e) && e.length >= n && e.slice(0, n).every(Number.isFinite)) : [];
  let x = 0; const tune = mel.map(([n, d]) => { const e = [x, midiOf(n), d]; x += d; return e; });
  const tau = t => t < 0 ? t : t % P, lap = t => t < 0 ? 0 : Math.floor(t / P), beats = t => (tau(t) - rollT) / beat;
  /* a later lap opens with everything on its way home from the last chord (a film shows only the first lap) */
  const back = t => lap(t) > 0 ? 1 - smooth(tau(t) / Math.min(8, P * .3)) : 0;

  // ---- THE HYMN: which drum sings, and the stones it leaves ----
  let hymn = list(W.hymn, 3).map(([b, m, d, s]) => ({ b, m, d, s: s || 1 }));
  if (!hymn.length) hymn = tune.filter(e => e[0] >= F.pickup - 1e-6 && e[0] < F.hang).slice(0, MAX_JEWEL).map(([b, m, d]) => ({ b, m, d, s: b < F.great ? 1 : 3 }));
  const pitches = [...new Set(hymn.map(h => h.m))].sort((a, b) => a - b), nP = pitches.length;
  const drumOf = m => { const i = pitches.indexOf(m); return nP <= 1 ? 6 : 1 + Math.round(i * (N_DRUM - 3) / Math.max(N_DRUM - 3, nP - 1) + (nP < N_DRUM - 2 ? (N_DRUM - 2 - nP) / 2 : 0)); };
  const sign = i => i % 2 ? 1 : -1, moves = Array.from({ length: N_DRUM }, () => []), sung = Array.from({ length: N_DRUM }, () => []);
  const whirl0 = F.great - 6 * Math.min(1, k0 * 2), jewels = [];
  for (const h of hymn){ h.i = drumOf(h.m); h.t = at(h.b); h.e = at(h.b + h.d); sung[h.i].push(h); }
  const spotDrum = nP ? drumOf(pitches[Math.min(nP - 1, 3)]) : 4;
  const still = h => h.b >= whirl0 && h.b < F.great;                                    // (sung while every drum is already on its way round)
  for (let i = 0; i < N_DRUM; i++){
    for (const h of sung[i]) if (!still(h)) moves[i].push({ t0: h.t, t1: Math.max(h.t + .2, h.e + .12), d: sign(i) * h.d * Math.min(1, 1 / Math.max(k0, .3)) * TURN });
    const first = sum(moves[i].filter(m => m.t0 < at(whirl0)), m => m.d), after = sum(moves[i].filter(m => m.t0 >= at(whirl0)), m => m.d);
    const up = sum(moves[i].filter(m => m.t0 < at(F.hymn) - 1e-6), m => m.d);                // (the upbeat's own turn: the great statement starts from where the first one did)
    const once = up + sign(i) * TAU * Math.max(1, Math.ceil((Math.abs(first - up) + 2.2) / TAU));
    moves[i].push({ t0: at(whirl0), t1: at(F.great), d: once - first, e: smooth });          // round, and home on the downbeat
    let far = 0; if (i === spotDrum){ far = 40 * Math.PI / 180; moves[i].push({ t0: at(F.hang - 7 * Math.min(1, k0 * 2)), t1: at(F.hang), d: far, e: EASE.run }); }
    const home = sign(i) * TAU * Math.ceil((Math.abs(once + after + far) + TAU * (.5 + .22 * ((i * 5) % 4))) / TAU) - once - after - far;
    moves[i].push({ t0: at(F.back), t1: at(F.end), d: home, e: EASE.run });                  // …and every seam is straight again on the last chord
  }
  const ang = moves.map(m => track(m));
  const firstOf = hymn.filter(h => h.s !== 3 && !still(h)), third = hymn.filter(h => h.s === 3);
  firstOf.slice(0, MAX_JEWEL - 1).forEach((h, n) => { const again = third.find(g => Math.abs((g.b - F.great) - (h.b - F.hymn)) < 1e-3 && g.m === h.m); if (again) again.used = true;
    jewels.push({ i: h.i, lon: -ang[h.i](h.t), len: h.d, t: h.t, hold: h.e - h.t, t2: again ? again.t : 1e6, hold2: again ? again.e - again.t : 0, s: h.s, n }); });
  for (const h of third) if (!h.used && jewels.length < MAX_JEWEL - 1) jewels.push({ i: h.i, lon: -ang[h.i](h.t), len: h.d, t: h.t, hold: h.e - h.t, t2: 1e6, hold2: 0, s: 3, n: jewels.length });
  const spot = { i: spotDrum, lon: -ang[spotDrum](at(F.hang)), draw: -.20, w: 84, t: at(F.hang), hold: at(F.back) - at(F.hang) };          // (drawn short of its mark by its own half width: it comes in from the left, and its edge just touches the brass)
  const env = (h, t) => t < h.t ? 0 : Math.min(1, (t - h.t) / .05) * (t < h.e ? 1 - .35 * (t - h.t) / Math.max(.1, h.e - h.t) : .65 * Math.exp(-(t - h.e) / .5));
  const returnHits = [[F.great, .68, .5], [F.back, .5, 1.1], [F.coda, .6, 1.1], [F.last, .5, 1.1], [F.end, .35, 1.1]].map(([b, v, d]) => [at(b), v, d]);         // (not the shout at 43: its lamp has never been lit then)

  // ---- JUPITER's own place: round from the side during the dance, home for the hymn's upbeat ----
  const azC = curve([[-9 * k0, 104], [F.climb, 99], [F.shout, 92], [F.dance, 82], [F.danceAll, 60], [F.fall, 27], [F.guest, 17], [F.pickup, 8.5]].map(([b, d]) => [at(b), d * Math.PI / 180]));
  const yC = curve([[at(F.dance), 40], [at(F.pickup), 150]]);
  // ---- THE SUN on its hoop: degrees past the globe's own direction ----
  const thC = curve([[F.hymn, 3], [F.hymnA2, 9], [F.hymnB - .5 * k0, 21.5], [F.hymnB + 6 * k0, 26], [F.hymnB + 30 * k0, 31.5], [whirl0, 38], [F.great - 1.6 * k0, 43], [F.great - .2 * k0, 45.5], [F.great, 50], [F.great + .55 * k0, 84], [F.great + 1.15 * k0, 116], [F.great + 2.5 * k0, 125], [F.hang, 150], [F.end, 166]].map(([b, d]) => [at(b), d * Math.PI / 180]));
  const tEnd = at(F.end), out = t => 1 - smooth((t - Math.max(tEnd + .9, P - 1.9)) / 1.3);

  // ---- THE PLANETS: every arm solved backward from the conjunction ----
  let horn = list(W.horn, 2); if (!horn.length) horn = tune.filter(e => (e[0] >= F.horns && e[0] < F.dance) || e[0] >= F.back).map(e => [e[0], e[1], e[2]]);
  const early = horn.filter(h => h[0] < F.dance), late = horn.filter(h => h[0] >= F.back && h[0] < F.hush), STEP = [15, -12, 11, 9, -7].map(d => d * Math.PI / 180), WALTZ = [24, 19, -17, 14, 9].map(d => d * Math.PI / 180);
  const CONJ = [AXIS, AXIS, AXIS, AXIS, -54 * Math.PI / 180];
  const pm = Array.from({ length: N_PLANET }, () => []), kicks = Array.from({ length: N_PLANET }, () => []);
  early.forEach(([b], n) => { const i = n % N_PLANET; pm[i].push({ t0: at(b) - .30, t1: at(b), d: STEP[i], e: EASE.arrive, ring: true }); kicks[i].push(at(b)); });
  const w0 = .9 / TAU, waltz = u => u + w0 * (Math.sin(TAU * (u - .13)) + Math.sin(TAU * .13));                  // (ten times faster just after the downbeat than before the next one)
  const bars = []; for (let b = F.dance; b < F.fall - 1e-6; b += 3 * (W.form ? 1 : Math.max(k0, .5))) bars.push(b); const barL = bars.length > 1 ? bars[1] - bars[0] : 3;
  bars.forEach(b => { for (let i = 0; i < N_PLANET; i++) pm[i].push({ t0: at(b), t1: at(b + barL), d: WALTZ[i], e: waltz }); });
  for (let i = 0; i < N_PLANET; i++) pm[i].push({ t0: at(F.fall), t1: at(F.great), d: [1.5, 1.2, -.95, .75, .5][i] * TAU * .5, e: u => .30 * smooth(u) + .70 * smooth((u - .52) / .48) });
  late.forEach(([b], n) => { const i = n % N_PLANET; pm[i].push({ t0: at(b) - .22, t1: at(b), d: STEP[i] * 1.5, e: EASE.arrive, ring: true }); kicks[i].push(at(b)); });
  for (let i = 0; i < N_PLANET; i++){ const s = sum(pm[i].filter(m => m.t0 >= at(F.back) - 1), m => m.d); pm[i].push({ t0: at(F.back), t1: at(F.hush), d: Math.sign(STEP[i]) * TAU - s, e: EASE.run }); }                                   // (the line is closed by the last brass chord; the silence holds it)
  for (const l of kicks){ l.push(at(F.shout)); l.sort((a, b) => a - b); }                    // (the shout strikes all five)
  const pa = pm.map((m, i) => { const toGreat = sum(m.filter(q => q.t1 <= at(F.great) + 1e-6), q => q.d); return track(m, CONJ[i] - toGreat); });
  const pEnd = pa.map(f => f(P)), pStart = pa.map(f => f(-3)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  const barT = bars.map(at);

  // ---- THE FOUR WHEELS of the ostinato: a ring of lamps each, one lamp a note ----
  let wheels = Array.isArray(W.wheels) ? W.wheels.slice(0, N_RING).map(l => list(l, 1)) : []; if (!wheels.some(l => l.length)){ wheels = Array.from({ length: N_RING }, () => []); tune.forEach((e, n) => wheels[n % N_RING].push([e[0], e[1]])); }
  while (wheels.length < N_RING) wheels.push([]);
  const wt = wheels.map(l => Float64Array.from(l.map(e => at(e[0])).sort((a, b) => a - b).filter((t, i, T) => !i || t - T[i - 1] > 1e-3)));   // (a chord is one tooth)
  const upto = (T, t) => { let lo = 0, hi = T.length; while (lo < hi){ const m = (lo + hi) >> 1; if (T[m] <= t) lo = m + 1; else hi = m; } return lo - 1; };

  // ---- the rest: the tune written in stars, the runs as comets, the marble's tune as lights ----
  const stars = early.slice(0, MAX_TUNE).map(([b, m, d]) => ({ t: at(b), m, d: (d || .5) * beat }));
  let comets = list(W.comets, 3).slice(0, MAX_COMET).map(([a, b, d, on]) => ({ t0: at(a), t1: at(b), dir: d, on: Array.isArray(on) && on.length > 1 && on.every(Number.isFinite) ? on.map(at) : null }));
  if (!comets.length) comets = [[F.fanfare, F.dance, -1], [F.rush, F.coda, 1]].map(([a, b, d]) => ({ t0: at(a), t1: at(b), dir: d, on: null }));
  for (const c of comets) c.on ||= Array.from({ length: 8 }, (_, i) => lerp(c.t0, c.t1, i / 8));
  const guest = list(W.guest, 1).map(e => at(e[0])); while (guest.length < 6) guest.push(at(lerp(F.guest, F.pickup, guest.length / 6)));
  const crash = [], dr = cues?.drums || {}; for (const l of ['kick', 'floorHigh', 'crash']) for (const h of dr[l] || []){ const b = Array.isArray(h) ? h[0] : h, v = Array.isArray(h) ? h[1] ?? 1 : 1; if (Number.isFinite(b) && v > .5 && (l !== 'floorHigh' || Math.abs(b - Math.round(b)) < 1e-3)) crash.push(at(b)); }
  const thumps = Float64Array.from([...new Set(crash)].sort((a, b) => a - b));
  const melT = Float64Array.from(tune.map(e => at(e[0]))), dance = t => { const b = beats(t); return b < F.dance || b >= F.fall ? 0 : Math.min(1, smooth((b - F.dance) / 1.5), smooth((F.fall - b) / 1.5)); };

  // ---- the light ----
  const keys = [[-20, 'fall'], [-6.3, 'fall'], [-6.2, 'night'], [F.blaze - 1 * k0, 'night'], [F.shout, 'blaze'], [F.dance - 2 * k0, 'blaze'], [F.dance + 5 * k0, 'rose'], [F.danceAll, 'rose'], [F.fall, 'rose'], [F.pickup - 3 * k0, 'ink'], [F.hymn, 'ink'], [F.hymn + 9 * k0, 'limb'], [F.hymnA2 + 12 * k0, 'limb'], [F.hymnB + 5 * k0, 'open'],
    [F.great - .2 * k0, 'open'], [F.great + .7 * k0, 'day'], [F.hang, 'day'], [F.back, 'noon'], [F.last, 'noon'], [F.end + 5.2 * k0, 'dawn']];
  const L = { zen: [0, 0, 0], mid: [0, 0, 0], hor: [0, 0, 0], nad: [0, 0, 0], fill: [0, 0, 0], sky: [0, 0, 0], gnd: [0, 0, 0], lamp: 0, stars: 0, rim: 0 };
  function light(t){ const b = beats(t), q = back(t); let i = 0; while (i < keys.length - 1 && b >= keys[i + 1][0]) i++; let A = LIGHT[keys[i][1]], B = LIGHT[keys[Math.min(keys.length - 1, i + 1)][1]], k = i < keys.length - 1 ? smooth((b - keys[i][0]) / (keys[i + 1][0] - keys[i][0])) : 0;
    if (q > 0 && b < F.horns){ B = LIGHT.dawn; k = q; }
    for (const n in L) if (Array.isArray(L[n])) for (let j = 0; j < 3; j++) L[n][j] = lerp(A[n][j], B[n][j], k); else L[n] = lerp(A[n], B[n], k);
    return L; }

  const lampOut = (u, t) => { const b = beats(t); if (b < F.fall || b > F.great) return 1; const x = (b - F.fall) / Math.max(1e-6, F.pickup - 4 * k0 - F.fall); return smooth((u * .75 + .25 - x) / .12); };   // (u: 0 at the axle … 1 at the rim: they go out from the rim inward)
  return {
    P, F, at, tau, beats, jewels, spot, pitches, drumOf, stars, comets, horn, hymn, thumps, moves,
    drum: (i, t) => ang[i](tau(t)),
    sing: (i, t) => { const x = tau(t); let v = 0; for (const h of sung[i]){ if (h.t > x) break; if (x - h.e < 4) v = Math.max(v, env(h, x) * (h.s === 3 ? 1 : .8)); } for (const [r, a, d] of returnHits) if (x >= r) v = Math.max(v, a * Math.exp(-(x - r) / d)); return v * out(x); },
    jupiter: t => { const x = tau(t), q = back(t); return { az: lerp(azC(x), azC(P), q), y: lerp(yC(x), yC(P), q) }; },
    sunTheta: t => { const x = tau(t), q = back(t); return q > 0 ? lerp(thC(-9), thC(P) - TAU, q) : thC(x); },
    sunOn: t => { const x = tau(t); return smooth((x - at(F.hymn) + .02) / .5) * out(x); },
    ignite: t => { const x = tau(t) - at(F.hymn); return x < 0 ? -1.4 : Math.min(1.6, -1.4 + 3 * smooth(x / (6 * beat * Math.min(1, k0 * 2)))); },          // the hair of light runs round the limb in one bar
    planet: (i, t) => { const x = tau(t), q = back(t); return pa[i](x) + (q > 0 ? q * wrap(pEnd[i] - pStart[i]) : 0); },
    dip: (i, t) => { const k = dance(t), b = beats(t) - F.dance; if (k <= 0) return 0; const u = ((b / barL) % 1 + 1) % 1; return k * (u < 1 / 3 ? -Math.sin(u * 3 * Math.PI / 2) : -Math.cos((u - 1 / 3) * 1.5 * Math.PI / 2 * 1) + .0) * (i % 2 ? .8 : 1); },
    struck: (i, t) => { const x = tau(t); let v = 0; for (const b of barT) if (x >= b && x < b + 2) v = Math.max(v, .75 * Math.exp(-(x - b) / .32)); for (const k of kicks[i]){ if (k > x) break; v = Math.max(v, Math.exp(-(x - k) / .55)); } return v; },
    moon: (j, t) => { const x = tau(t), T = [12, 24, 48, 96][j] * beat; return [.6, 2.3, 4.0, 5.2][j] + TAU * (x - at(F.great)) / T; },                  // the real 1 : 2 : 4, and a fourth twice as slow
    guest: (j, t) => { const x = tau(t) - guest[j]; const hold = smooth(x / .1) * (1 - .75 * smooth((x - 1.2) / 2.5)); return x < 0 ? 0 : hold * out(tau(t)) * (beats(t) < F.great ? 1 : .35); },
    /** the ostinato's lamps → out[ring * N_BULB + lamp] (0..1) */
    bulbs(t, o){ o.fill(0); const x = tau(t); for (let w = 0; w < N_RING; w++){ const T = wt[w]; for (let n = upto(T, x), k = 0; n >= 0 && k < 26; n--, k++){ const a = x - T[n]; if (a > 3.2) break; const j = (w % 2 ? 3 - n : n - 12) + (w >> 1) * 2, s = w * N_BULB + ((j % N_BULB) + N_BULB) % N_BULB; o[s] = Math.max(o[s], (n % 3 ? .72 : 1) * (.6 * Math.exp(-a / .14) + .6 * Math.exp(-a / 1.0))); } } return o; },
    ring: (w, t) => { const x = tau(t), T = wt[w], n = upto(T, x); let a = n + 1; for (let k = n; k >= 0 && x - T[k] < .09; k--) a -= 1 - smooth((x - T[k]) / .09); return (w % 2 ? -1 : 1) * a * TAU / 144; },
    /** how lit wheel w's own ring is: a glow from its first note on, and a flash with each (it goes down when it has not played for a while) */
    wheelLit: (w, t) => { const x = tau(t), n = upto(wt[w], x); if (n < 0) return 0; const a = x - wt[w][n]; return (.30 * Math.exp(-Math.max(0, a - .6) / 1.2) + .70 * (n % 3 ? .6 : 1) * Math.exp(-a / .12)) * out(x); },
    /** seconds since wheel w first turned (−1 = not yet) */
    wheelAge: (w, t) => wt[w].length && tau(t) >= wt[w][0] ? tau(t) - wt[w][0] : -1,
    /** the three rings let into the floor: one steps on each beat of the dance's bar (a long dwell between), else they creep */
    inlay: (j, t) => { const b = beats(t), d = F.dance, s = j === 1 ? -1 : 1, creep = x => x * TAU / 720; if (b < d) return s * creep(b); const e = Math.min(b, F.fall) - d, n = Math.floor(e / barL), u = e / barL - n; const stp = n + smooth((u * 3 - j) / .5); return s * (creep(d) + stp * TAU / 24 + creep(Math.max(0, b - F.fall))); },
    house: (pc, t) => { const x = tau(t); let v = 0; for (let n = upto(melT, x), k = 0; n >= 0 && k < 6; n--, k++) if (((tune[n][1] % 12) + 12) % 12 === pc) v = Math.max(v, Math.exp(-(x - melT[n]) / .7)); return v * out(x); },
    /** the last thumps of the kit: ages in s, newest first (99 = none) */
    ripples(t, o){ const x = tau(t); for (let k = 0, n = upto(thumps, x); k < o.length; k++, n--) o[k] = n >= 0 ? Math.min(99, x - thumps[n]) : 99; return o; },
    tune: t => { if (!stars.length) return 0; const a = stars[0].t, b = stars.at(-1).t + stars.at(-1).d; return clamp((tau(t) - a) / (b - a)); },
    arrive: t => lap(t) > 0 ? 0 : 1 - smooth((t + 2.35) / 2.2),                                       // (we have been fired up here: the stars are still streaks)
    /** the two chords the whole world answers: seconds since the great downbeat, or since the last chord (−1 = neither yet) */
    /** seconds since the last chord that ran as a wave of lamps: the shout, the great downbeat, the last chord (−1 = none yet) */
    wave: t => { const x = tau(t); return x >= at(F.end) ? x - at(F.end) : x >= at(F.great) ? x - at(F.great) : x >= at(F.shout) && x < at(F.fall) ? x - at(F.shout) : -1; },
    /** where comet i's head is on its path: a step a note (0 before its run, 1 on the run's last note; then it flies on) */
    comet: (i, t) => { const c = comets[i], x = tau(t), T = c.on, n = T.length; if (x < T[0]) return 0; if (x >= T[n - 1] + .1) return 1 + .55 * (x - T[n - 1] - .1) / (c.t1 - c.t0); let k = 0; while (k < n - 1 && x >= T[k + 1]) k++; const g = k < n - 1 ? T[k + 1] - T[k] : .1; return (k + smooth((x - T[k]) / Math.min(.1, g * .9))) / n; },
    /** the stones that are sounding now → o = [{ i, lon, v }], the newest first; v = 0 when there is none */
    sounding(t, o){ const x = tau(t); for (const q of o) q.i = q.lon = q.v = 0; let n = 0; for (let k = jewels.length - 1; k >= 0 && n < o.length; k--){ const j = jewels[k], t0 = x >= j.t2 ? j.t2 : j.t, h = x >= j.t2 ? j.hold2 : j.hold, a = x - t0; if (a < 0 || a > h + .5) continue; o[n].i = j.i; o[n].lon = j.lon; o[n].v = Math.min(1, a / .05) * (a < h ? 1 : Math.exp(-(a - h) / .15)) * out(x); n++; } return o; },
    /** the stage lamps go down for the silence, and again when the marble leaves */
    hold: t => { const b = beats(t); return b < F.hush || lap(t) > 0 ? 1 : b < F.end ? 1 - .45 * smooth((b - F.hush + .1) / .3) : 1 - .45 * smooth((b - F.end - 1.9) / .5); },
    /** how far the light has gone round to Jupiter's side (0 = from above, 1 = from behind the stage) */
    tilt: t => { const b = beats(t); return b < F.hymn ? back(t) : smooth((b - F.hymn) / (9 * k0)); },
    since: t => { const x = tau(t); return x >= at(F.end) ? x - at(F.end) : x >= at(F.great) ? x - at(F.great) : -1; },
    greatHit: t => { const x = tau(t), a = x - at(x >= at(F.end) ? F.end : F.great); return a < 0 ? 0 : Math.exp(-a / 1.2) * out(x); },
    /** 0 while the globe's daylight is still amber and low … 1 from the great downbeat on */
    full: t => { const q = back(t); return Math.max(q, smooth((beats(t) - (F.great - .2 * k0)) / (1.1 * k0))); },
    /** the stones keep out of the Great Red Spot's way, and all come back burning on the last chord */
    keep: t => { const b = beats(t); return b >= F.end ? 1 : 1 - smooth((b - (F.hang - 4.5 * k0)) / (3.5 * k0)); },
    lampOut, light, dance, out: t => out(tau(t)),
    flash: t => { const x = tau(t) - at(F.hymnB); return x < -1.2 ? 0 : x < 0 ? smooth(1 + x / 1.2) : Math.exp(-x / 1.6); },                             // the sun clears the limb where the hymn opens out
  };
}
