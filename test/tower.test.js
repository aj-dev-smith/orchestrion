/* THE TOWER: every ride there is (src/album/tower/leg-*.js) holds to the marble's honesty: one unbroken path, true arcs
   under the engine's G, no rail that gives energy away for nothing, strikes that are ON the path, and doors that fill the
   frame at both ends (the mattes). A new leg is covered the moment its file exists. */
import { describe, it, expect } from 'vitest';
import { G as VEC } from '../src/engine.js';
import * as K from '../src/album/tower/path.js';
import { WORLDS, doorIn, doorOut, LAUNCH } from '../src/album/tower/plan.js';
import { CLIMATES, climateAt } from '../src/album/tower/climates.js';
import { VOICES, layStrikes, loudness, SR } from '../src/album/tower/sound.js';
import { planCut, planSound, TRACKS } from '../scripts/album-cut.mjs';
const { G, RM, len, sub, dot, norm, add, mul } = K, mods = import.meta.glob('../src/album/tower/leg-*.js', { eager: true }), LEGS = Object.values(mods).map(m => m.default).sort((a, b) => a.n - b.n);
const TONIC = [null, ['D', 0], ['E', 0], ['A', 1], ['G', 1], ['G#', 0], ['A', 1], ['G', 1], ['C#', 0], ['C', 0], ['D', 0]], NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

describe('the toolkit', () => {
  it('falls under the one G', () => { const g = typeof VEC === 'number' ? Math.abs(VEC) : Math.abs(VEC.y ?? VEC[1]); expect(G).toBeCloseTo(g, 6); });
  it('a rail keeps the energy it cannot lose', () => {
    const r = K.rail(0, K.through([[0, 10, 0], [6, 7, 0], [12, 4, 3], [18, 1, 3]]), { v0: 1 }), a = r.at(0), b = r.at(r.t1 - 1e-6), c = r.at(r.t1 / 2); const E = q => G * q.p[1] + .7 * len(q.v) ** 2; expect(E(c)).toBeLessThanOrEqual(E(a) + .3); expect(E(b)).toBeLessThanOrEqual(E(c) + .3); expect(E(b)).toBeGreaterThan(E(a) * .6); });
  it('a voice sounds the note it is given; bells8 and chimes8 an octave over it, and say so', () => {
    const part = (v, f) => { let c = 0, z = 0; const n = Math.min(v.samples.length, Math.round(v.sr * .5)); for (let i = 0; i < n; i++){ const w = (.5 - .5 * Math.cos(2 * Math.PI * i / n)) * v.samples[i], a = 2 * Math.PI * f * i / v.sr; c += w * Math.cos(a); z += w * Math.sin(a); } return Math.hypot(c, z); };
    for (const [name, up] of [['handbells', 0], ['bells', 0], ['chimes', 0], ['vibes', 0], ['glass', 0], ['harp', 0], ['marimba', 0], ['bells8', 1], ['chimes8', 1]]) for (const note of ['F4', 'C#5']){ const v = VOICES[name](note), f = 440 * 2 ** ((K.midiOf(note) - 69) / 12), at = [.5, 1, 2, 3, 4].map(k => part(v, f * k)); expect([.5, 1, 2, 3, 4][at.indexOf(Math.max(...at))], `${name} ${note}`).toBe(up ? 2 : 1); } });
  it('what catches the marble goes with it, and is home again', () => { const d = K.dent([0, -12, 3], { w: 13, z: .45 }), v = mul(d(1e-5), 1e5); expect(len(sub(v, [0, -12, 3]))).toBeLessThan(.02); expect(Math.min(...Array.from({ length: 100 }, (_, i) => d(i / 100)[1]))).toBeLessThan(-.4); expect(len(d(1.2))).toBeLessThan(.01); });
  it('under water a rail rolls slowly, and says how fast a current it needs', () => { const c = K.through([[0, 4, 0], [10, 2, 0], [20, 0, 0]]), still = K.rail(0, c, { v0: 2, water: { k: 2, vt: 2.6 } }), run = K.rail(0, c, { v0: 2, T: 4, water: { k: 2, vt: 2.6 } }); expect(still.flow).toBe(0); expect(still.t1).toBeGreaterThan(6); expect(run.flow).toBeGreaterThan(3); expect(run.t1).toBeCloseTo(4, 2); });
  it('the pendulum hangs still at both ends of its half swing', () => { const A = 1, L = K.penLength(3, A), w = K.swing(0, { pivot: [0, 0, 0], dir: [1, 0, 0], L, a: A, T: 3 }); expect(len(w.at(0).v)).toBeLessThan(.05); expect(len(w.at(3).v)).toBeLessThan(.05); for (const t of [.4, 1.1, 1.9]) expect(len(w.at(t).v) ** 2 / 2 + G * w.at(t).p[1]).toBeCloseTo(G * w.at(0).p[1], 0); });
  it('the vortex keeps its level speed and only sinks', () => { const v = K.vortex(0, { c: [0, 0, 0], r0: 7, r1: .6, v: 8.8, T: 7, phi0: 0 }); let y = 1e9; for (let t = 0; t <= 7; t += .05){ const q = v.at(t), f = v.phi(t), tan = -q.v[0] * Math.sin(f) - q.v[2] * Math.cos(f); expect(tan).toBeCloseTo(8.8, 6); expect(q.p[1]).toBeLessThan(y); y = q.p[1]; } });
});
describe('the plan', () => {
  it('the worlds stand on the onsets of the tune, on the way up of one throw', () => { const y = t => LAUNCH.V * t - G * t * t / 2; expect(LAUNCH.ONSETS.map(y)).toEqual([7, 6, 5, 4, 3, 2, 1].map(i => WORLDS[i].y)); expect(WORLDS[9].y).toBeCloseTo(y(LAUNCH.T), 9); });
  it('every climate is whole', () => { for (const [k, c] of Object.entries(CLIMATES)) for (const q of ['sun', 'key', 'keyCol', 'zen', 'mid', 'hor', 'low', 'glow', 'haze', 'hazeY', 'deck', 'cloud', 'shade', 'env', 'expo']) expect(c[q], `${k}.${q}`).toBeDefined(); });
});

describe.each(LEGS.map(l => [`leg ${l.n}: ${l.title}`, l]))('%s', (_, leg) => {
  const S = leg.solve(), { path, P } = S, end = path.pieces[path.pieces.length - 1].t1, aspect = 16 / 9;
  it('is 12 to 18 s long', () => { expect(P).toBeGreaterThanOrEqual(12); expect(P).toBeLessThanOrEqual(18); });
  it('one unbroken path: no jump, and its speed is the slope of its own motion', () => {
    const joints = new Set(path.pieces.flatMap(q => [q.t0, q.t1])), h = 1 / 960, bad = []; let prev = path.at(0).p;
    for (let t = h; t <= P; t += h){ const q = path.at(t), d = len(sub(q.p, prev)), v = Math.max(len(q.v), len(path.at(t - h).v)); if (d > v * h * 1.05 + .004) bad.push(`${t.toFixed(3)}: ${d.toFixed(3)} u`); prev = q.p; }
    expect(bad).toEqual([]);
    for (let t = .01; t < end; t += .037){ if ([...joints].some(j => Math.abs(j - t) < .004)) continue; const e = 5e-4, v = mul(sub(path.at(t + e).p, path.at(t - e).p), 1 / (2 * e)); expect(len(sub(v, path.at(t).v)), `the speed at ${t.toFixed(2)} s`).toBeLessThan(.12 + .02 * len(v)); } });
  it('its flights are ballistic', () => { let n = 0; for (const q of path.pieces) if (q.kind === 'arc') for (const u of [.2, .5, .8]){ const t = q.t0 + (q.t1 - q.t0) * u, e = Math.min(.02, (q.t1 - q.t0) / 8), a = mul(add(sub(q.at(t + e).p, mul(q.at(t).p, 2)), q.at(t - e).p), 1 / e / e); expect(len(sub(a, [0, -G, 0]))).toBeLessThan(.02); n++; } expect(n).toBeGreaterThan(0); });
  it('meets a rail, a cradle or a wall along its own line (only a strike or a latch may turn it)', () => {
    for (let i = 1; i < path.pieces.length; i++){ const a = path.pieces[i - 1], b = path.pieces[i], va = a.at(a.t1).v, vb = b.at(b.t0).v, d = len(sub(va, vb)); if (d < .6 + .05 * len(va)) continue; const hit = S.strikes.some(s => Math.abs(s.t - b.t0) < 1e-3 && s.p); expect(hit, `at ${b.t0.toFixed(2)} s it turns by ${d.toFixed(1)} u/s with nothing there`).toBe(true); } });
  it('no rail gives it speed it did not pay for', () => { for (const q of path.pieces) if (q.kind === 'rail') for (let t = q.t0 + .1; t < q.t1 - .02; t += .1){ if (q.flow){ expect(q.speed(t), `faster than the water that carries it at ${t.toFixed(2)} s`).toBeLessThan(Math.max(q.speed(q.t0), q.flow + q.wet.vt)); continue; } const a = q.at(t - .08), b = q.at(t), E = x => G * x.p[1] + .7 * len(x.v) ** 2; expect(E(b) - E(a), `at ${t.toFixed(2)} s`).toBeLessThan(.02 * (Math.abs(E(a) - G * path.at(0).p[1]) + 30)); } });
  it('its strikes are on the path', () => {
    const hits = S.strikes.filter(s => s.p && !['field', 'tower', 'ice'].includes(s.kind)); expect(hits.length).toBeGreaterThan(5);
    for (const s of hits){ const p = path.at(s.t).p, d = len(sub(s.p, p)); expect(d, `${s.voice} ${s.note || ''} at ${s.t.toFixed(3)} s is ${d.toFixed(2)} u from the marble`).toBeLessThan(RM + .03); if (s.n && s.kind !== 'cup') expect(dot(norm(sub(p, s.p)), norm(s.n)), `the face at ${s.t.toFixed(2)} s`).toBeGreaterThan(.98); } });
  it('every bar throws it off its own face, and it clears the bar before it falls back', () => {
    for (let i = 1; i < path.pieces.length; i++){ const a = path.pieces[i - 1], b = path.pieces[i]; if (a.kind !== 'arc' || b.kind !== 'arc') continue; const out = b.at(b.t0).v, dv = len(sub(out, a.at(a.t1).v)); if (dv < .6) continue;
      const s = S.strikes.find(s => Math.abs(s.t - b.t0) < 1e-3 && s.p && s.n && s.kind !== 'cup' && s.kind !== 'field'); if (!s) continue; const n = norm(s.n); expect(dot(out, n), `off the bar at ${s.t.toFixed(2)} s (${s.note || s.voice})`).toBeGreaterThan(0); if (!s.bar) continue;
      const al = norm(sub(s.bar.along, mul(n, dot(s.bar.along, n)))), cr = K.cross(n, al); for (let u = .01; u <= .5 && b.t0 + u < b.t1; u += .01){ const d = sub(b.at(b.t0 + u).p, s.p); if (Math.abs(dot(d, al)) < s.bar.L / 2 && Math.abs(dot(d, cr)) < s.bar.w / 2) expect(dot(d, n), `inside the bar of ${s.t.toFixed(2)} s, ${u.toFixed(2)} s after it`).toBeGreaterThan(RM - .03); } } });
  it('no rail bends it harder than a rail could: 3 u where it is fast, 20 g at the side', () => { for (const q of path.pieces) if (q.kind === 'rail') for (const x of K.loads(q)){ if (q.loop){ if (q.M.T(x.s)[1] * q.M.T(x.s)[1] < .02) expect(x.v * x.v / x.R, `it is pressed on all round the loop at ${x.t.toFixed(2)} s`).toBeGreaterThan(G); } else if (x.v > 8) expect(x.R, `the bend at ${x.t.toFixed(2)} s (${x.v.toFixed(1)} u/s)`).toBeGreaterThan(3); expect(x.g, `the load at ${x.t.toFixed(2)} s`).toBeLessThan(20); } });
  // (a surface takes the marble up over .07 s, so a step is at most a sixteenth of twice its rolling rate)
  it('its spin never jumps but at a strike', () => { for (let t = 1 / 240; t < end; t += 1 / 240){ if (path.pieces.some(q => q.kind === 'arc' && Math.abs(q.t0 - t) < .009)) continue; expect(len(sub(path.spinRate(t), path.spinRate(t - 1 / 240))), `the spin at ${t.toFixed(3)} s`).toBeLessThan(2 + .13 * Math.max(len(path.at(t).v), len(path.at(t - .1).v)) / RM); } });
  it('nothing stops dead: what catches it takes its speed first', () => { path.pieces.forEach((q, i) => { const was = path.pieces[i - 1]; if (was?.kind === 'arc' && ['hold', 'gun', 'arm', 'screw'].includes(q.kind)) expect(len(sub(was.at(was.t1).v, path.at(q.t0 + 5e-4).v)), `caught at ${q.t0} s`).toBeLessThan(1.2); }); });
  if (leg.n === 8) it('the tune is one voice, at its written pitch, its top note the loudest, all within 2 dB', () => { const L = S.strikes.filter(s => s.lead), v = L.map(s => s.vel); expect(L.length).toBe(6); expect(L.every(s => s.voice === 'handbells')).toBe(true); expect(L[v.indexOf(Math.max(...v))].note).toBe('C#5'); expect(20 * Math.log10(Math.max(...v) / Math.min(...v))).toBeLessThan(2); expect(len(path.spinRate(9))).toBeGreaterThan(3); });
  it('it comes out of the door rolling', () => { if (!S.doorA) return; let t = .1; while (dot(sub(path.at(t).p, S.doorA.c), S.doorA.n) < RM) t += .005; expect(len(path.spinRate(t))).toBeGreaterThan(5); });
  it('its sounds are the engine\'s own and inside the ride', () => { for (const s of S.strikes){ expect(s.t).toBeGreaterThanOrEqual(0); expect(s.t).toBeLessThan(P); if (s.voice === 'click') expect(s.f).toBeGreaterThan(50); else if (!s.samples) expect(Object.keys(VOICES)).toContain(s.voice); } });
  it('plays the marble\'s tune, last in the key of the world it comes to', () => {
    const k = TONIC[Math.min(10, leg.n + 1)] || TONIC[1], [name, minor] = leg.n === 10 ? TONIC[1] : k, tonic = NAMES.indexOf(name), want = K.tune(name + '4', 0, { minor: !!minor }).map(q => ((K.midiOf(q.note) - tonic) % 12 + 12) % 12), beats = [0, 1.5, 2, 3, 4, 7];
    const notes = S.strikes.filter(s => s.note && s.kind !== 'tower'), ok = notes.some(s0 => [.5, 1].some(m => beats.every((b, i) => notes.some(s => Math.abs(s.t - s0.t - b * K.BEAT * m) < .012 && ((K.midiOf(/[A-G]#?\d/.exec(s.note)[0]) - tonic) % 12 + 12) % 12 === want[i])))); expect(ok, `the tune in ${name}${minor ? ' minor' : ''}`).toBe(true); });
  it('the doors: nothing but the world in the frame at both ends, the marble behind the door', () => {
    for (const [d, t, w] of [[S.doorA, 0, leg.n], [S.doorB, P, leg.n + 1]]){ if (!d) continue; const D = d.which === 'in' ? doorIn(d.world) : doorOut(d.world); expect(d.world).toBe(w); expect(len(sub(D.c, d.c))).toBeLessThan(1e-9);
      expect(K.frameInHatch(S.cam(t), d, aspect), `the frame at ${t} s`).toBeLessThan(.94); const c = S.cam(t); expect(dot(sub(c.eye, d.c), d.n)).toBeGreaterThan(.4); expect(dot(sub(path.at(t).p, d.c), d.n), 'the marble is inside').toBeLessThan(-RM * .5); }
    if (leg.n >= 1) expect(S.doorA).toBeTruthy(); if (leg.n <= 9) expect(S.doorB).toBeTruthy();
    // it comes up out of the one barrel, and goes down into the other, from beyond the edge of the frame: never there of a sudden
    const seen = (t, d) => { const c = S.cam(t), p = path.at(t).p, f = norm(sub(c.aim, c.eye)), r = norm(K.cross(f, [0, 1, 0])), u = K.cross(r, f), q = sub(p, c.eye), z = dot(q, f), k = Math.tan(c.fov * Math.PI / 360) * z, x0 = dot(q, r) / k, y0 = dot(q, u) / k, a = c.roll || 0, x = x0 * Math.cos(a) + y0 * Math.sin(a), y = y0 * Math.cos(a) - x0 * Math.sin(a), R = RM / k; return Math.abs(x) < aspect + R && Math.abs(y) < 1 + R && [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]].some(([i, j]) => K.inOpening(c.eye, add(p, mul(add(mul(r, i), mul(u, j)), k)), d)); };
    if (S.doorA){ expect(path.pieces[0].t0).toBeLessThan(.12); expect(seen(path.pieces[0].t0, S.doorA), 'it is not there yet').toBe(false); } if (S.doorB){ expect(seen(end, S.doorB), 'it is gone').toBe(false); expect(seen(P, S.doorB)).toBe(false); }
    if (S.doorA && S.petals?.[0]) expect(S.petals[0](0)).toBeGreaterThan(.999); if (S.doorB && S.petals?.[1]) expect(S.petals[1](P)).toBeGreaterThan(.999); });
  it('the marble leaves and enters through the door\'s opening', () => { for (const d of [S.doorA, S.doorB]){ if (!d) continue; let hit = null; for (let t = 1 / 480; t <= P; t += 1 / 480){ const a = dot(sub(path.at(t - 1 / 480).p, d.c), d.n), b = dot(sub(path.at(t).p, d.c), d.n); if (a * b <= 0 && a !== b){ const off = len(sub(sub(path.at(t).p, d.c), mul(d.n, b))); if (hit === null || off < hit) hit = off; } } expect(hit, `door ${d.which} ${d.world}`).not.toBeNull(); expect(hit).toBeLessThan(K.HATCH.R * .7); } });
  it('its camera is smooth', () => { const h = 1 / 60, cam = S.cam.base || S.cam;      // (.base: the way it goes before a blow or the wind shakes it)
    let v0 = null; for (let t = h; t <= P - h; t += h){ const a = cam(t - h), b = cam(t), v = mul(sub(b.eye, a.eye), 1 / h); if (v0) expect(len(sub(v, v0)) / h / Math.max(1, len(sub(b.eye, path.at(t).p)) / 50), `the camera's push at ${t.toFixed(2)} s`).toBeLessThan(900); v0 = v; expect(b.fov).toBeGreaterThan(12); expect(b.fov).toBeLessThan(75); expect(climateAt(S.climate, t).expo).toBeGreaterThan(0); } });
});

describe('the sound', () => {
  it('measures loudness the way the standard does', () => { const n = SR * 3, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = .1 * Math.sin(2 * Math.PI * 997 * i / SR); expect(loudness([x, x])).toBeCloseTo(-20, 0); });
  it('lays a strike on its sample', () => { const s = new Float32Array(100).fill(0); s[0] = 1; const { dry } = layStrikes([{ t: .5, samples: s, sr: SR, vel: 1, pan: 0 }], 1, null); let best = 0; dry[0].forEach((v, i) => { if (Math.abs(v) > Math.abs(dry[0][best])) best = i; }); expect(best).toBe(SR / 2); });
});
describe('the cut', () => {
  const frames = Object.fromEntries([...TRACKS.filter(Boolean).map(k => [k, 3000]), ...Array.from({ length: 11 }, (_, i) => ['leg' + i, 450])]), cut = planCut({ from: 1, to: 10, prologue: true, frames });
  it('loses no frame and shows none twice', () => { let at = 0; for (const q of cut.parts){ expect(q.start).toBe(at); at += q.frames; } expect(cut.frames).toBe(at); for (const q of cut.parts.filter(q => q.kind === 'world')){ expect(q.first).toBe(66); expect(q.first + q.frames + (q.world < 10 ? 36 : 0)).toBe(3000); } });
  it('a world\'s sound stays with its picture through both joins', () => { const s = planSound(cut); cut.parts.forEach((q, i) => { if (q.kind === 'world') expect(s[i].at * 30 + q.first).toBeCloseTo(q.start, 6); else expect(s[i].at * 30).toBeCloseTo(q.start, 6); }); });
  it('takes any range, and says what is missing', () => { expect(planCut({ from: 2, to: 4, frames }).parts.map(q => q.name)).toEqual(['arabesque', 'leg2', 'bumblebee', 'leg3', 'little-fugue']); expect(() => planCut({ from: 1, to: 2, frames: { 'wind-the-key': 3000 } })).toThrow(/leg1/); });
});
