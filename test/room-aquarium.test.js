import { describe, it, expect } from 'vitest';
import { CROWD, CROWD2, CUES, planOf, buildRoom } from './helpers/room-contract.js';   // (first: it installs the fake DOM rooms build under)
import { disposeTree, STAGE } from '../src/rooms/common.js';
import room, { SPINE_AT } from '../src/rooms/aquarium.js';
import { solveSea, ECHO, LAMPS, MAX_JELLY, WHALE } from '../src/rooms/aquarium-score.js';
import { SURF, BUBBLES, RINGS } from '../src/rooms/aquarium-sea.js';
import { PERCH } from '../src/rooms/aquarium-life.js';
import { skin, flipperPoint } from '../src/rooms/aquarium-whale.js';
import { ST } from '../src/rooms/aquarium-street.js';
import song from '../src/album/tracks/aquarium.js';
/* ============================================================
   The Drowned Street (src/rooms/aquarium.js): what is particular to it. The generic contract runs for every
   room in test/room-contract.test.js.
   ============================================================ */
const beat = 60 / song.bpm, loopBeats = song.melody.reduce((s, n) => s + n[1], 0), rollT = 2.6;
const CUE = { beat, rollT, loopBeats, P: rollT + loopBeats * beat + 1.2, melody: song.melody, drums: song.drums, world: song.world, start: -.6 };
const G = solveSea(CUE), at = b => rollT + b * beat;
const bubbles = t => { const o = G.bubbles(t, new Float32Array(4 * BUBBLES), BUBBLES), l = []; for (let k = 0; k < BUBBLES; k++) if (o[4 * k + 2] > 0) l.push([...o.slice(4 * k, 4 * k + 4)]); return l; };
const rings = t => { const o = G.rings(t, new Float32Array(4 * RINGS), RINGS), l = []; for (let k = 0; k < RINGS; k++) if (o[4 * k + 2] > 0) l.push([...o.slice(4 * k, 4 * k + 4)]); return l; };

describe('The Drowned Street: the song plays the sea', () => {
  it('a note lets go a bubble, and it meets the surface exactly ECHO beats later, in its own place', () => {
    expect(G.lead.length).toBe(song.melody.length);
    const some = G.lead.filter((e, i) => e.b && i % 7 === 0 && e.t + ECHO * beat < G.P - 1.5); expect(some.length).toBeGreaterThan(4);
    for (const e of some){ const up = e.t + ECHO * beat; expect(bubbles(e.t + .3)[0][0]).toBeCloseTo(e.x, 5); expect(bubbles(e.t + .3)[0][1]).toBeLessThan(.05);
      expect(Math.max(...bubbles(up - .02).map(b => b[1]))).toBeGreaterThan(.99);
      const r = rings(up + .02)[0]; expect(r[0]).toBeCloseTo(e.x, 5); expect(r[1]).toBeCloseTo(.02, 3); expect(rings(up - .02).some(q => q[1] < .01)).toBe(false); }
  });
  it('there is always room for every bubble in the water', () => { for (let t = 0; t < G.P; t += .2) expect(bubbles(t).length).toBeLessThan(BUBBLES); });
  it('a street lamp a bar, near to far; all of them out before the loop is', () => {
    for (let bar = 0; bar < LAMPS; bar++){ expect(Math.floor(G.lamps(at(4 * bar) + .001) + 1e-6)).toBe(Math.min(LAMPS, bar + 1)); if (bar) expect(G.lamps(at(4 * bar) - .1)).toBeLessThan(bar + 1); }
    expect(G.lamps(0)).toBe(0); expect(G.lampsOut(at(100))).toBe(0); expect(G.lampsOut(G.P - .001)).toBeGreaterThan(.99);
  });
  it('the dead sign says MARBLE: a letter a note of the marble\'s own tune, in order, and stays lit', () => {
    const b = song.world.guestNotes.map(p => p[0]); expect(b.length).toBe(6); expect([...b].sort((p, q) => p - q)).toEqual(b);
    b.forEach((x, k) => { expect(G.sign(k, at(x) - .01)).toBe(0); expect(G.sign(k, at(x) + .3)).toBeGreaterThan(.9); expect(G.sign(k, at(159))).toBeGreaterThan(.9); });
    expect(G.sign(0, 0)).toBe(0); expect(G.sign(0, G.P + 5)).toBe(0);
  });
  it('the drain shows the furnace only after the last note', () => { const last = G.lead[G.lead.length - 1].t; expect(G.ember(last)).toBe(0); expect(G.ember(at(159))).toBeGreaterThan(.8); expect(G.ember(G.P + 1)).toBe(0); });
  it('a jelly jumps on its own notes, and is home again for the next', () => {
    const o = [0, 0, 0, 0, 0]; expect(G.jellies.length).toBeGreaterThan(3); expect(G.jellies.length).toBeLessThanOrEqual(Math.min(MAX_JELLY, PERCH.length));
    G.jellies.forEach((j, i) => { expect(j.notes.length).toBeGreaterThan(0); j.notes.forEach((n, k) => { G.jelly(i, n.t + .001, o); expect(o[0]).toBeLessThan(.2); expect(o[4]).toBeCloseTo(.001, 4); const next = j.notes[k + 1]?.t; if (next){ G.jelly(i, (n.t + next) / 2, o); expect(o[0]).toBeGreaterThan(.02); G.jelly(i, next - .001, o); expect(o[0]).toBeLessThan(.2); } }); });
  });
  it('time is the only state: backwards, twice, or in any order, the same sea', () => {
    const all = t => JSON.stringify([G.light(t), G.lean(t), G.lamps(t), G.ember(t), G.pleat(t), G.fins(t, [0, 0, 0, 0]), G.flash(t, [0, 0, 0, 0]), G.jelly(2, t, [0, 0, 0, 0, 0]), bubbles(t), rings(t), G.whale(t, new Float64Array(7 * WHALE.STN))]);
    const T = [-2.4, 0, 3.3, 40, 95.2, 100, 118, G.P - .01], a = T.map(all); [...T].reverse().forEach((t, i) => expect(all(t)).toBe(a[T.length - 1 - i])); expect(all(7).includes('null')).toBe(false);
  });
  it('any other song works too: no directions, no cues at all, or nonsense from a share link', () => {
    for (const c of [CUES, { ...CUES, drums: null }, null, undefined, { ...CUES, world: { whale: 'x', light: [[1]], glass: 7, runs: [null], gliss: 3, eye: {}, guestNotes: [[]] } }]){ const g = solveSea(c);
      for (const t of [-2, 0, 5, 40]){ for (const k of ['light', 'lean', 'lamps', 'lampsOut', 'ember', 'pleat', 'eye']) expect(Number.isFinite(g[k](t)), k).toBe(true); expect(g.whale(t, new Float64Array(7 * WHALE.STN))).toBe(false); expect(g.sign(0, t)).toBe(0); } }
  });
});

describe('The Drowned Street: the whale', () => {
  const o = [0, 0, 0, 0, 0], pts = []; for (let u = 0; u <= 1; u += .05) for (let a = 0; a < 6.28; a += .6){ skin(u, a, o); pts.push([o[0], o[1], o[2]]); } for (const z of [-19.6, -10, 10, 19.6]) for (const x of [.96, 1.045]) pts.push([x * WHALE.L, 1.2, z]);
  it('is over the belt when the tune comes back, and nowhere at the ends of the loop', () => {
    const p = G.body(at(song.world.whale[0] + song.world.whalePass), 0, 0, 0, [0, 0, 0]); expect(Math.hypot(p[0] + 10, p[2] + 4)).toBeLessThan(3); expect(p[1]).toBeGreaterThan(30);
    const S = new Float64Array(7 * WHALE.STN); expect(G.whale(.5, S)).toBe(false); expect(G.whale(G.P - .01, S)).toBe(false);
  });
  it('touches nothing: not a machine, the belt, the spine, the sign, the station, the houses or the surface', () => {
    const boxes = { spine: [[SPINE_AT.x - 4.4, -5.5, SPINE_AT.z - 4.4], [SPINE_AT.x + 4.4, 66, SPINE_AT.z + 4.4]], sign: [[ST.SIGN.x - 30, 14, -122], [ST.SIGN.x + 30, 46, -105]], line: [[-190, 14, -121], [190, 21, -106]], housesR: [[55, -5.5, -50], [89, 66, 172]], housesL: [[-89, -5.5, -54], [-55, 66, 172]], stage: [[-STAGE.HW, -5.5, -26], [STAGE.HW, 14, 26]], belt: [[-10.9, -5.5, -16.1], [10.9, 15.9, -7.6]] };
    const f = [0, 0, 0, 0], w = [0, 0, 0]; let seen = 0;
    for (let b = 100; b < 156; b += .5){ const t = at(b); if (!G.body(t, 0, 0, 0, w)) continue; seen++; G.fins(t, f); const all = [...pts]; for (const sd of [1, -1]) for (let k = .1; k <= 1; k += .15) all.push(flipperPoint(f, k, sd, [0, 0, 0]));
      for (const p of all){ G.body(t, ...p, w); if (Math.abs(w[0]) < 200 && Math.abs(w[2]) < 200) expect(w[1]).toBeLessThan(SURF); for (const k in boxes){ const B = boxes[k]; if (w.every((v, i) => v > B[0][i] && v < B[1][i])) throw Error(`${k} at beat ${b}: ${w.map(v => v.toFixed(1))}`); } } }
    expect(seen).toBeGreaterThan(30);
  });
});

describe('The Drowned Street: the room', () => {
  it('stands every machine of the song on the album\'s stage, clear of where the marble leaves', () => {
    const d = song.world.drain; for (const [k, p] of Object.entries(song.stage)){ if (k === 'belt') continue; expect(Math.abs(p[0]), k).toBeLessThan(STAGE.HW); expect(Math.hypot(p[0] - d[0], p[1] - d[1]), k).toBeGreaterThan(8); }
    for (const k of Object.keys(song.parts)) if (song.parts[k]?.length) expect(song.stage[k], k).toBeTruthy();
  });
  it('is never black, and never blown out: finite uniforms through a whole loop, the whale hidden when it is not there', () => {
    const { b } = buildRoom(room); b.place(CROWD, planOf(CROWD)); let whale = null; b.group.traverse(o => { if (o.name === 'aquarium:whale') whale = o; });
    for (let t = -2.4; t < CUE.P + 3; t += 1.7){ b.update(1 / 60, t, null, 0, CUE); b.group.traverse(o => { const u = o.material?.uniforms; if (u?.uLight){ expect(Number.isFinite(u.uLight.value)).toBe(true); expect(Number.isFinite(u.uLamps.value)).toBe(true); } }); }
    b.update(1 / 60, at(122), null, 0, CUE); expect(whale.visible).toBe(true); b.update(1 / 60, at(20), null, 0, CUE); expect(whale.visible).toBe(false);
    b.place(CROWD2, planOf(CROWD2)); b.update(1 / 60, 3, null, 0, CUES); disposeTree(b.group); b.dispose();
  });
});
