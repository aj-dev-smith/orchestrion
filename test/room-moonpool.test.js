import { describe, it, expect } from 'vitest';
import { CROWD, CUES, planOf, buildRoom } from './helpers/room-contract.js';   // (first: it installs the fake DOM rooms build under)
import { disposeTree, STAGE } from '../src/rooms/common.js';
import { G as ENGINE_G } from '../src/engine.js';
import { ARM_AT } from '../src/transport.js';
import room from '../src/rooms/moonpool.js';
import { solvePool, solveRings, laneAt, fallTime, MOON, RINGS, OWN, TIDES, KEYS, STARS, DROPS, G } from '../src/rooms/moonpool-score.js';
import { solveFlies, FLIES } from '../src/rooms/moonpool-flies.js';
import { columns, rho, vaultAt, HALL } from '../src/rooms/moonpool-stone.js';
import { makeStone } from '../src/rooms/moonpool-stone.js';
import { makeDrops } from '../src/rooms/moonpool-drops.js';
import { caseOf } from '../src/rooms/moonpool-lacquer.js';
import { makeUniforms } from '../src/rooms/moonpool-glsl.js';
import { sanitizeFilm, filmAt } from '../src/film/cameras.js';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import song, { _form } from '../src/album/tracks/clair-de-lune.js';
/* ============================================================
   The Moon Pool (src/rooms/moonpool.js): what is particular to it. The generic contract runs for every
   room in test/room-contract.test.js.
   ============================================================ */
const beat = 60 / song.bpm, T = _form.T, rollT = 2.6, P = rollT + T * beat + 1.2, at = b => rollT + b * beat;
const CUE = { beat, rollT, P, loopBeats: T, melody: song.melody, world: song.world, start: ARM_AT };
const Q = solvePool(CUE), S = song.world, sec = Object.fromEntries(S.sections);
const RAFTS = { dulcimer: { x: 0, z: 13, w: 11.5, yaw: .5 }, harpcolumn: { x: -23, z: 9, w: 7.2 }, glassharp: { x: 23, z: 10, w: 11.8 }, bowls: { x: 33, z: -13, w: 10.6 }, bowwheel: { x: 22, z: -31, w: 11 }, bass: { x: -35, z: -14, w: 11.7 } };
const W = solveRings(Q, RAFTS), SLOTS = RINGS + OWN + TIDES, A = new Float32Array(4 * SLOTS), B = new Float32Array(4 * SLOTS);

describe('The Moon Pool: the song plays the room', () => {
  it('every note of the tune is a drop that free fall puts on the water on its beat, at its pitch\'s place', () => {
    expect(G).toBe(-ENGINE_G.y); expect(Q.drops.length).toBe(song.melody.length); expect(Q.drops.length).toBeLessThanOrEqual(DROPS);
    const where = new Map(); let b = 0;
    song.melody.forEach(([n, d], i) => { const q = Q.drops[i]; expect(q.t).toBeCloseTo(at(b), 6); expect(q.h - G * q.fall ** 2 / 2).toBeCloseTo(0, 9); const p = where.get(n); if (p) expect([q.x, q.z]).toEqual(p); where.set(n, [q.x, q.z]); b += d; });
    for (const a of Q.drops) for (const c of Q.drops) if (a.m < c.m) expect(a.x).toBeLessThan(c.x);
  });
  it('the lane they land in is open water: clear of every machine, the marble\'s pad and its drain', () => {
    const box = { dulcimer: [-7.2, 7.4, 6.3, 20.1], bass: [-42, -28, -20.5, -7.5], bowls: [26.8, 39.2, -18.8, -7.2], glassharp: [16.7, 29.3, 5.5, 14.5], harpcolumn: [-27.3, -18.7, 5.2, 12.7], belt: [-10.9, 10.9, -24.1, -17.2] };
    for (let u = 0; u <= 1; u += .02){ const L = laneAt(u); for (const [k, r] of Object.entries(box)) expect(L.x > r[0] - 1 && L.x < r[1] + 1 && L.z > r[2] - 1 && L.z < r[3] + 1, `${k} at ${u}`).toBe(false);
      for (const m of [S.marble.pad, S.marble.drain]) expect(Math.hypot(L.x - m[0], L.z - m[1])).toBeGreaterThan(4); expect(fallTime(L.h)).toBeLessThan(3.2); }
  });
  it('the moon is only in the water until the key turns; it is clear of it on the loudest bar, and under again on the last chord', () => {
    for (let b = -6; b < sec.tide - 2; b += .5) expect(Q.moon(at(b)), `beat ${b}`).toBeLessThan(-MOON.R);
    expect(Q.moon(at(S.peak) + .6)).toBeGreaterThan(MOON.R);
    for (let b = S.peak + 4; b < sec.tune; b += 1) expect(Q.moon(at(b)), `beat ${b}`).toBeGreaterThan(MOON.R);
    expect(Q.moon(at(S.last))).toBeLessThanOrEqual(-MOON.R + 1.001); expect(Q.moon(P - .01)).toBeCloseTo(Q.moon(-1), 3);
    let y = Q.moon(-2.4); for (let t = -2.4; t < 1.5 * P; t += .05){ const n = Q.moon(t); expect(Math.abs(n - y)).toBeLessThan(1.1); y = n; }          // (never jumps, the seam included)
  });
  it('it goes down one step with each of the eight bowls', () => {
    const y = S.descent.map(([b]) => Q.moon(at(b) + 1.15)); expect(y.length).toBe(8); for (let i = 1; i < 8; i++) expect(y[i]).toBeLessThan(y[i - 1] - 4);
  });
  it('it climbs one step with each step of the bass under the tide, tears free ON the loudest bar, and comes down again a step at a time', () => {
    const y = b => Q.moon(at(b)), up = [...S.ascent, S.peak]; expect(S.ascent.length).toBe(12);
    for (let i = 0; i < 12; i++){ expect(y(up[i + 1]) - y(up[i]), `step ${i}`).toBeGreaterThan(4); const g = up[i + 1] - up[i], struck = y(up[i] + .6 * g) - y(up[i]), after = y(up[i + 1]) - y(up[i] + .8 * g); expect(struck).toBeGreaterThan(10 * after); }          // (a heave, then a rest)
    expect(y(S.peak - .05)).toBeLessThan(MOON.R - 3); expect(Q.moon(at(S.peak) + .5)).toBeGreaterThan(MOON.R);
    const dn = [...S.farewell, S.last]; expect(dn.length).toBe(10); for (let i = 1; i < 10; i++) expect(y(dn[i])).toBeLessThan(y(dn[i - 1]) - 4);
  });
  it('the lake feels it: a ring from its water line at each step while it stands in the water, the greatest when it tears free', () => {
    const t = Q.tides, cut = S.ascent.filter(b => Math.abs(Q.moon(at(b) + .25)) < MOON.R); expect(cut.length).toBeGreaterThan(9); for (const b of cut) expect(t.some(e => Math.abs(e.t - at(b)) < 1e-6)).toBe(true);
    const big = t.reduce((a, b) => b.amp > a.amp ? b : a); expect(big.t).toBeCloseTo(at(S.peak), 6); expect(t.every((e, i) => i < TIDES || t[i - TIDES].t + t[i - TIDES].life <= e.t + 1e-9)).toBe(true); expect(t.every(e => e.t + e.life < P)).toBe(true);
  });
  it('the light runs out from the moon at the peak and goes back into it before the return; no frame of it jumps', () => {
    const h = t => Q.hush(t, []), far = (t, d) => { const [a, b, r] = h(t), x = Math.max(0, Math.min(1, (d - r + 46) / 52)); return a + (b - a) * x * x * (3 - 2 * x); };
    expect(far(at(S.peak) - .01, 150)).toBeGreaterThan(.5); expect(far(at(S.peak) + .5, 60)).toBeLessThan(.05); expect(far(at(S.peak) + 2.6, 150)).toBeLessThan(.05); expect(far(at(sec.return) + 1.5, 150)).toBeGreaterThan(.95); expect(far(at(sec.return) + 5, 5)).toBeLessThan(.75);
    for (const d of [20, 60, 150, 260, 320]){ let l = far(0, d); for (let t = 0; t < P + 2; t += .02){ const n = far(t, d); expect(Math.abs(n - l), `t ${t.toFixed(2)} d ${d}`).toBeLessThan(.16); l = n; } }
  });
  it('the fireflies go out one by one, all but one: it comes to where the marble went, and it is the last light', () => { const all = solveFlies(Q), f = all.filter(x => !x.last), z = all.find(x => x.last); expect(all.length).toBe(FLIES); expect(f.length).toBe(FLIES - 1);
    expect(z.off).toBeGreaterThan(Q.tOut + 3); expect(z.off + 1.2).toBeLessThan(P); expect(Math.hypot(z.x - S.marble.drain[0], z.z - S.marble.drain[1])).toBeLessThan(5); for (const x of f){ expect(x.on).toBeLessThan(x.off); expect(x.off).toBeGreaterThanOrEqual(at(sec.farewell)); expect(x.off + 1.2).toBeLessThan(at(S.last) + .3); } expect(f.filter(x => x.on < at(sec.descent)).length).toBeLessThan(8); });
  it('the marble\'s first ring uncovers the moon and the ring of its fall puts it out; the seam does not flash', () => {
    expect(Q.light(at(S.marble.pad[2]) - .01)).toBe(0); expect(Q.light(.8)).toBe(1); expect(Q.light(at(S.marble.drain[2]) - .01)).toBe(1); expect(Q.light(at(S.marble.drain[2]) + 2.3)).toBe(0);
    let l = Q.light(P - 3); for (let t = P - 3; t < P + 3; t += .01){ const n = Q.light(t); expect(Math.abs(n - l)).toBeLessThan(.02); l = n; }
  });
  it('a ring is never cut off: each is spent before its slot is needed again', () => {
    expect(W.ev.length).toBeGreaterThan(450);
    expect(W.ev.every((e, i) => i < RINGS || W.ev[i - RINGS].t + W.ev[i - RINGS].life <= e.t + 1e-9)).toBe(true);
    const med = (a, b) => { const l = W.ev.filter(e => e.t >= at(a) && e.t < at(b)).map(e => e.life).sort((x, y) => x - y); return l[l.length >> 1]; };           // (and the loudest water has the longest rings, not the shortest)
    expect(med(sec.tide, sec.peak)).toBeGreaterThan(4.5); expect(med(sec.peak, sec.calm)).toBeGreaterThan(4.5); for (const d of Q.drops) expect(W.ev.some(e => e.drop && e.t === d.t)).toBe(true);
    for (let t = -2; t < P; t += .13){ W.at(t, A, B); let ok = true; for (let i = 0; i < SLOTS; i++) ok &&= A[4 * i + 3] >= 0 && A[4 * i + 3] < .3 && B[4 * i] > 0; expect(ok, `t ${t}`).toBe(true); }
  });
  it('low notes make long waves, high notes fine ones', () => { const k = W.ev.filter(e => !e.gold), lo = Math.max(...k.map(e => e.lam)), hi = Math.min(...k.map(e => e.lam)); expect(lo).toBeGreaterThan(7); expect(hi).toBeLessThan(2.2); });
  it('the pianist climbs his columns, from the left horn to the right, lit on the strike', () => {
    const o = new Float32Array(2 * KEYS), [b, m] = song.world.notes.dulcimer[40], k = Q.keyOf(m); Q.keys(at(b) + .01, o); expect(o[2 * k]).toBeGreaterThan(.05); expect(o[2 * k + 1]).toBeCloseTo(.01, 3); expect(Q.keyOf(37)).toBe(0); expect(Q.keyOf(85)).toBe(KEYS - 1);
    Q.keys(-1, o); expect(Math.max(...o.filter((_, i) => i % 2 === 0))).toBe(0);
  });
  it('the roof lights from the water on, and only the marble\'s six are left, in gold, for the last chord', () => {
    expect(Q.stars.length).toBeGreaterThan(150); expect(Q.stars.length).toBeLessThanOrEqual(STARS);
    const lit = t => Q.stars.filter(s => s.t <= t && s.off > t); expect(lit(at(sec.water) - .1).length).toBe(0);
    const end = lit(at(S.last)); expect(end.length).toBe(S.tune.length); expect(end.every(s => s.gold)).toBe(true); expect(end.length).toBe(6); expect(lit(P - .4).length).toBe(0); expect(lit(Q.tOut + 2).length).toBeGreaterThan(2);
  });
  it('nothing on the lake or the stone reads the two halves of the dark raw: only blended, as nightAt()', () => {
    for (const f of ['water', 'stone', 'lacquer', 'drops', 'flies', 'moon']) expect(readFileSync(new URL(`../src/rooms/moonpool-${f}.js`, import.meta.url), 'utf8'), f).not.toMatch(/uNight\.[xyzrgb]/);
  });
  it('the six gold stones all stand in the shot made for them: in frame, clear of the moon and of the spine', () => {
    const U = makeUniforms(), at6 = makeStone(U).score(Q).filter((_, i) => Q.stars[i].gold), film = sanitizeFilm(song.film), c = new THREE.PerspectiveCamera(50, 16 / 9, .1, 700); expect(at6.length).toBe(6);
    for (const b of [S.tune[4][0], S.tune[5][0], S.tune[5][0] + 2]){ const q = filmAt(film, b, true); c.fov = q.fov; c.position.set(...q.eye); c.lookAt(...q.aim); c.updateProjectionMatrix(); c.updateMatrixWorld();
      const m = new THREE.Vector3(MOON.x, STAGE.FLOOR + Q.moon(at(b)), MOON.z);
      Q.stars.filter(s => s.gold).forEach((s, i) => { if (s.t > at(b) + .01) return; const p = new THREE.Vector3(...at6[i]), n = p.clone().project(c), ray = new THREE.Ray(c.position, p.clone().sub(c.position).normalize());
        expect(Math.max(Math.abs(n.x), Math.abs(n.y)), `stone ${i + 1} at ${b}`).toBeLessThan(.93); expect(n.z).toBeLessThan(1); expect(ray.distanceToPoint(m), `stone ${i + 1} and the moon`).toBeGreaterThan(MOON.R + 3);
        const k = (-105 - c.position.z) / ray.direction.z; if (p.z < -105) expect(Math.abs(c.position.x + ray.direction.x * k - 44), `stone ${i + 1} and the spine`).toBeGreaterThan(9); }); }
  });
  it('only what is falling or splashing is drawn', () => { const D = makeDrops(makeUniforms()); D.score(Q, []); const [f, s] = D.meshes; let a = 0, b = 0; for (let t = -2; t < P; t += .1){ D.live(Q.tau(t)); a = Math.max(a, f.geometry.instanceCount); b = Math.max(b, s.geometry.instanceCount);
      for (const d of Q.drops){ const x = Q.tau(t) - d.t; if (x < 0 && x > -d.fall){ let ok = false; for (let i = 0; i < f.geometry.instanceCount; i++) ok ||= Math.abs(f.geometry.attributes.iA.getW(i) - d.t) < 1e-3; expect(ok).toBe(true); } } } expect(a).toBeLessThan(20); expect(b).toBeLessThan(9); });
  it('a skin of light fits the grand\'s case, outside it', () => { const f = caseOf([...new Set(S.notes.dulcimer.map(e => e[1]))].sort((a, b) => a - b)); expect(f.length).toBeGreaterThan(30); expect(f.length).toBeLessThan(90); for (const [x0, z0, x1, z1, y0, y1] of f){ expect([x0, z0, x1, z1].every(Number.isFinite)).toBe(true); expect(y1).toBeGreaterThan(y0); } expect(caseOf([])).toEqual([]); });
  it('any other song works too: no world, no melody, no cues at all', () => {
    for (const c of [CUES, { ...CUES, melody: null }, null, undefined]){ const q = solvePool(c), r = solveRings(q, RAFTS, { dulcimer: [{ t: 1, w: 1 }] }); for (const t of [-2, 0, 5, 19, 40]){ for (const k of ['moon', 'light', 'loud']) expect(Number.isFinite(q[k](t)), k).toBe(true); r.at(t, A, B); expect(A.every(Number.isFinite)).toBe(true); } }
  });
});

describe('The Moon Pool: the hall', () => {
  const C = columns();
  it('is closed all round and open where the stage and the moon are', () => {
    for (const c of C) if (c.dir > 0){ expect(Math.abs(c.x) < STAGE.HW + 3 && c.z > STAGE.BACK - 3 && c.z < STAGE.FRONT + 3, `a column on the stage at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}`).toBe(false);
      expect(Math.hypot(c.x - MOON.x, c.z - MOON.z), `a column in the moon at ${c.x.toFixed(0)}, ${c.z.toFixed(0)}`).toBeGreaterThan(MOON.R + 2); }
    expect(C.filter(c => c.key >= 0).length).toBe(KEYS);
    for (let a = 0; a < 6.28; a += .1){ const x = Math.sin(a) * HALL.RX * .97, z = HALL.z + Math.cos(a) * HALL.RZ * .97; expect(C.some(c => c.dir > 0 && Math.hypot(c.x - x, c.z - z) < 9), `a gap at ${a.toFixed(1)}`).toBe(true); }
  });
  it('the moon clears the vault, up there and in the water', () => { let top = 0; for (let t = 0; t < P; t += .1) top = Math.max(top, Math.abs(Q.moon(t))); for (const c of C) if (c.dir < 0){ const d = Math.hypot(c.x - MOON.x, c.z - MOON.z); if (d < MOON.R) expect(c.y - STAGE.FLOOR).toBeGreaterThan(top + Math.sqrt(MOON.R ** 2 - d * d) - 1); } });
  it('the film stays inside it', () => { for (const c of song.film){ if (c.length < 8) continue; const [, , x, y, z] = c; expect(y, `beat ${c[0]}`).toBeGreaterThan(STAGE.FLOOR + .15); expect(rho(x, z), `beat ${c[0]}`).toBeLessThan(.8); expect(y - STAGE.FLOOR).toBeLessThan(vaultAt(x, z) - 12); } });
  it('a frame writes the same thing whenever it is asked', () => { const { b } = buildRoom(room); b.place(CROWD, planOf(CROWD)); b.update(1 / 60, 30, null, 0, CUE); const u = b.group.getObjectByName('moonpool:stone').material.uniforms, a = Array.from(u.uRA.value); b.update(1 / 60, 77, null, 0, CUE); b.update(1 / 60, 30, null, 0, CUE); expect(Array.from(u.uRA.value)).toEqual(a); disposeTree(b.group); b.dispose(); });
});
