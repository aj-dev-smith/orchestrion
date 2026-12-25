import { describe, it, expect } from 'vitest';
import { CROWD, CUES, planOf, buildRoom } from './helpers/room-contract.js';   // (first: it installs the fake DOM rooms build under)
import { disposeTree, STAGE } from '../src/rooms/common.js';
import { G as ENGINE_G } from '../src/engine.js';
import { ARM_AT } from '../src/transport.js';
import room from '../src/rooms/moonpool.js';
import { solvePool, solveRings, laneAt, fallTime, MOON, RINGS, KEYS, STARS, DROPS, G } from '../src/rooms/moonpool-score.js';
import { columns, rho, vaultAt, HALL } from '../src/rooms/moonpool-stone.js';
import song, { _form } from '../src/album/tracks/clair-de-lune.js';
/* ============================================================
   The Moon Pool (src/rooms/moonpool.js): what is particular to it. The generic contract runs for every
   room in test/room-contract.test.js.
   ============================================================ */
const beat = 60 / song.bpm, T = _form.T, rollT = 2.6, P = rollT + T * beat + 1.2, at = b => rollT + b * beat;
const CUE = { beat, rollT, P, loopBeats: T, melody: song.melody, world: song.world, start: ARM_AT };
const Q = solvePool(CUE), S = song.world, sec = Object.fromEntries(S.sections);
const RAFTS = { dulcimer: { x: 0, z: 13, w: 11.5, yaw: .5 }, harpcolumn: { x: -23, z: 9, w: 7.2 }, glassharp: { x: 23, z: 10, w: 11.8 }, bowls: { x: 33, z: -13, w: 10.6 }, bowwheel: { x: 22, z: -31, w: 11 }, bass: { x: -35, z: -14, w: 11.7 } };
const W = solveRings(Q, RAFTS), A = new Float32Array(4 * (RINGS + 2)), B = new Float32Array(4 * (RINGS + 2));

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
    const y = S.descent.map(([b]) => Q.moon(at(b) + 1.15)); expect(y.length).toBe(8); for (let i = 1; i < 8; i++) expect(y[i]).toBeLessThan(y[i - 1] - 2);
  });
  it('the marble\'s first ring uncovers the moon and the ring of its fall puts it out; the seam does not flash', () => {
    expect(Q.light(at(S.marble.pad[2]) - .01)).toBe(0); expect(Q.light(.8)).toBe(1); expect(Q.light(at(S.marble.drain[2]) - .01)).toBe(1); expect(Q.light(at(S.marble.drain[2]) + 2.3)).toBe(0);
    let l = Q.light(P - 3); for (let t = P - 3; t < P + 3; t += .01){ const n = Q.light(t); expect(Math.abs(n - l)).toBeLessThan(.02); l = n; }
  });
  it('a ring is never cut off: each is spent before its slot is needed again', () => {
    expect(W.ev.length).toBeGreaterThan(600);
    expect(W.ev.every((e, i) => i < RINGS || W.ev[i - RINGS].t + W.ev[i - RINGS].life <= e.t + 1e-9)).toBe(true);
    for (let t = -2; t < P; t += .13){ W.at(t, A, B); let ok = true; for (let i = 0; i < RINGS + 2; i++) ok &&= A[4 * i + 3] >= 0 && A[4 * i + 3] < .3 && B[4 * i] > 0; expect(ok, `t ${t}`).toBe(true); }
  });
  it('low notes make long waves, high notes fine ones', () => { const k = W.ev.filter(e => !e.gold), lo = Math.max(...k.map(e => e.lam)), hi = Math.min(...k.map(e => e.lam)); expect(lo).toBeGreaterThan(7); expect(hi).toBeLessThan(2.2); });
  it('the grand climbs its columns: one a key, lit on the strike', () => {
    const o = new Float32Array(2 * KEYS), [b, m] = song.world.notes.dulcimer[40]; Q.keys(at(b) + .01, o); expect(o[2 * (m - 21)]).toBeGreaterThan(.05); expect(o[2 * (m - 21) + 1]).toBeCloseTo(.01, 3);
    Q.keys(-1, o); expect(Math.max(...o.filter((_, i) => i % 2 === 0))).toBe(0);
  });
  it('the roof lights from the water on, and only the marble\'s six are left, in gold, for the last chord', () => {
    expect(Q.stars.length).toBeGreaterThan(150); expect(Q.stars.length).toBeLessThanOrEqual(STARS);
    const lit = t => Q.stars.filter(s => s.t <= t && s.off > t); expect(lit(at(sec.water) - .1).length).toBe(0);
    const end = lit(at(S.last)); expect(end.length).toBe(S.tune.length); expect(end.every(s => s.gold)).toBe(true); expect(end.length).toBe(6);
  });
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
