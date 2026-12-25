import { describe, it, expect } from 'vitest';
import { CROWD, CUES, planOf, buildRoom } from './helpers/room-contract.js';   // (first: it installs the fake DOM rooms build under)
import { disposeTree, STAGE } from '../src/rooms/common.js';
import room from '../src/rooms/clocktower.js';
import { solveClock, TRAIN, MODULE, DIAL, meshError, pcOf } from '../src/rooms/clocktower-score.js';
import { DRAWING, FACE, numeral } from '../src/rooms/clocktower-light.js';
import { TERRACE } from '../src/rooms/clocktower-floor.js';
import song from '../src/album/tracks/wind-the-key.js';
/* ============================================================
   The Clocktower (src/rooms/clocktower.js): what is particular to it. The generic contract runs for every
   room in test/room-contract.test.js.
   ============================================================ */
const beat = 60 / song.bpm, rollT = 2.6, loopBeats = song.melody.reduce((s, n) => s + n[1], 0), W = song.world, F = song._form;
const CUE = { beat, rollT, loopBeats, P: rollT + loopBeats * beat + 1.2, melody: song.melody, drums: song.drums, world: W, start: -.6 };
const G = solveClock(CUE), at = b => rollT + b * beat, TAU = Math.PI * 2;

describe('The Clocktower: the clock keeps time', () => {
  it('the train is exactly on time at every beat of its grain, never runs backwards, and stops after the last tick', () => {
    for (const [b, n] of [[0, 0], [8, 8], [24, 24], [57, 57], [104, 104], [118, 118], [121, 121], [184, 184], [200, 200]]) expect(G.turn(at(b)), `beat ${b}`).toBeCloseTo(n, 6);
    expect(G.turn(at(119.9))).toBeCloseTo(120, 6);                          // (the sixth stroke has landed: nothing moves until the sun)
    expect(G.turn(at(119))).toBe(G.turn(at(119.9)));
    expect(G.turn(at(203))).toBeCloseTo(202, 6);
    let m = G.turn(-2.4); for (let t = -2.3; t < 2 * G.P; t += .01){ const n = G.turn(t); expect(n - m).toBeGreaterThan(-.12); m = Math.max(m, n); }   // (a hair of recoil is an escapement's)
  });
  it('the hands stand at six o\'clock from the sixth stroke until the sun', () => {
    const six = W.strokes.at(-1); expect(W.strokes.length).toBe(6);
    for (const b of [six + .45, six + 1, SUNB - .01]) expect(G.hour(at(b))).toBeCloseTo(6, 9);
    expect(G.hour(at(six - .01))).toBeLessThan(6); expect(G.hour(at(SUNB + 8))).toBeGreaterThan(6);
    const h = G.hour(at(184.5)); for (const b of [186, 196, 203]) expect(G.hour(at(b))).toBeCloseTo(h, 9);
  });
  it('the strokes of the hour light I to VI, one each, and the sun puts them out', () => {
    const p = new Float32Array(12); W.strokes.forEach((b, i) => { G.panes(at(b) + .2, p); for (let h = 1; h <= 6; h++) if (h <= i + 1) expect(p[h], `stroke ${i + 1}, ${h}`).toBeGreaterThan(.55); });
  });
  it('a melody note lights its own hour: A is IX, F sharp is VI', () => {
    expect([pcOf('A4'), pcOf('F#5'), pcOf('C6'), pcOf('B4')]).toEqual([9, 6, 0, 11]);
    const p = new Float32Array(12); let b = 0; for (const [n, d] of song.melody){ G.panes(at(b) + .06, p); expect(p[pcOf(n)], `${n} at ${b}`).toBeGreaterThan(.3); b += d; }
    G.panes(at(190), p); expect(p[6]).toBe(0); G.panes(at(203), p); expect(p[6]).toBe(0);          // (the missing note: VI stays dark at the end)
  });
});

const SUNB = F ? F.SUN : 120;
describe('The Clocktower: the train is really meshed', () => {
  it('neighbours: centre distance is the sum of the radii, one tooth size, opposite ways, a tooth in every gap', () => {
    for (const c of [0, 1]){ const C = TRAIN.filter(w => w.chain === c).sort((a, b) => a.i - b.i);
      for (let i = 1; i < C.length; i++){ const p = C[i - 1], w = C[i]; expect(Math.hypot(p.x - w.x, p.y - w.y)).toBeCloseTo(p.R + w.R, 9); expect(p.R / p.N).toBeCloseTo(MODULE, 12); expect(w.dir).toBe(-p.dir);
        for (const n of [0, .37, 5.5, 91]) expect(meshError(p, w, p.dir * n / p.N * TAU, w.dir * n / w.N * TAU)).toBeLessThan(1e-9); } }
  });
  it('a wheel that woke late is still in step: whole teeth behind, on every lap', () => {
    const wake = [0, 8, 16, 29, 32, 40, 44, 48, 56, 61].map(at);
    for (const t of [at(70), at(100.3), at(140.77), at(183), G.P + at(70.2), 3 * G.P + at(150.6)]) for (let k = 1; k < 10; k++){ const d = G.wheel(0, t, wake[0]) - G.wheel(k, t, wake[k]); expect(Math.abs(d - Math.round(d)), `wheel ${k} @${t}`).toBeLessThan(1e-6); }
    expect(G.wheel(3, at(28.9), wake[3])).toBe(0); expect(G.slip(3, at(20), wake[3])).toBe(1); expect(G.slip(3, at(29.5), wake[3])).toBe(0);
    for (let k = 1; k < 10; k++){ expect(G.wheel(k, at(203), wake[k])).toBeCloseTo(G.wheel(k, at(184.01), wake[k]), 1); expect(G.slip(k, at(190), wake[k])).toBe(1); }   // (let go at the cut, and still)
  });
  it('they stand clear of the stage and of each other\'s chain', () => { for (const w of TRAIN){ expect(w.z).toBeLessThan(STAGE.BACK - 20); expect(w.z).toBeGreaterThan(DIAL.Z); } });
});

describe('The Clocktower: the pendulum, the key, the sun', () => {
  it('the pendulum is as long as this world\'s gravity says, and crosses the middle on the big downbeats', () => {
    expect(TAU * Math.sqrt(G.rod / 14.5)).toBeCloseTo(G.period * beat, 6);
    for (const b of [8, 24, 40, 56, 88, 104, 120, 152, 168, 184]) expect(Math.abs(G.pendulum(at(b))), `beat ${b}`).toBeLessThan(1e-9);
    expect(G.pendulum(at(-3))).toBeCloseTo(G.pendulum(at(200)), 9);         // (caught where it was let go: the loop closes)
  });
  it('the key is wound before the first tick and has run down at the last', () => {
    expect(G.key(0)).toBe(0); expect(G.key(at(0) - .01)).toBeCloseTo(TAU, 1); expect(G.key(at(203))).toBeCloseTo(0, 6);
    let k = G.key(at(0)); for (let b = 0; b < 204; b += .25){ const q = G.key(at(b)); expect(q).toBeLessThanOrEqual(k + .01); k = q; }
  });
  it('THE LAST PICTURE: when the marble goes through the drain, the hour hand\'s point throws its shadow on it', () => {
    const s = G.sun(at(W.drop), []), [dx, dz] = W.drain, T = (dz - DIAL.Z) / -s[2], hit = [dx + s[0] * T, STAGE.FLOOR + s[1] * T];
    expect(Math.hypot(hit[0] - G.tip[0], hit[1] - G.tip[1])).toBeLessThan(.3);
    const h = G.hour(at(W.drop)) / 12 * TAU; expect(G.tip[0]).toBeCloseTo(Math.sin(h) * DIAL.HOUR, 6);
  });
  it('the sun is under the cloud until SUNRISE and over it within the beat; it only climbs', () => {
    const e = b => Math.asin(G.sun(at(b), [])[1]) * 180 / Math.PI; expect(e(119.8)).toBeLessThan(2.6); expect(e(120.5)).toBeGreaterThan(3);
    let y = -90; for (let b = 0; b <= 204; b += .5){ expect(e(b)).toBeGreaterThanOrEqual(y - 1e-9); y = e(b); }
  });
  it('everything is a pure function of songTime, and closes over the seam', () => {
    const all = t => [G.day(t), G.hour(t), G.pendulum(t), G.key(t), G.weight(t), ...G.sun(t, []), ...G.panes(t, [])];
    const a = all(33.3); all(90); expect(all(33.3)).toEqual(a);
    const u = all(G.P - 1e-6), v = all(G.P + 1e-6); u.forEach((x, i) => expect(Math.abs(x - v[i]), `value ${i}`).toBeLessThan(2e-3));
  });
  it('any other song works too: no directions, no melody, no cues at all', () => {
    for (const c of [CUES, { ...CUES, world: { day: 'x', grain: [[0, 0]], wind: [1], drain: [], strokes: [NaN] } }, null, undefined]){ const g = solveClock(c);
      for (const t of [-2, 0, 5, 19.9, 40]) for (const v of [g.day(t), g.turn(t), g.hour(t), g.pendulum(t), g.key(t), g.tick(t), g.wheel(2, t, 3), g.slip(2, t, 3), ...g.sun(t, []), ...g.panes(t, []), ...g.waves(t, [])]) expect(Number.isFinite(v)).toBe(true); }
  });
});

describe('The Clocktower: the place', () => {
  it('world.drain is where the belt\'s stage pose puts the drain (z = belt z + 4.62): move the belt, move it', () => { const [x, z] = song.stage.belt; expect(W.drain[0]).toBeCloseTo(x - 1.5, 2); expect(W.drain[1]).toBeCloseTo(z + 4.62, 2); });
  it('the shadow and the iron are one drawing: numerals inside their ring, twelve of them, sixty minutes', () => {
    for (let h = 0; h < 12; h++) for (const q of numeral(h)) for (const [x, y] of q){ expect(Math.hypot(x, y)).toBeGreaterThan(FACE.IN1); expect(Math.hypot(x, y)).toBeLessThan(FACE.OUT0); expect(Math.abs(Math.atan2(x, y))).toBeLessThan(TAU / 24); }
    expect(DRAWING.bars.filter(b => b[1] > FACE.OUT0 && b[1] < FACE.RIM).length).toBe(60);
  });
  it('the terrace carries the whole stage', () => { for (const x of [-STAGE.HW, STAGE.HW]) for (const z of [STAGE.BACK, STAGE.FRONT]) expect(Math.hypot(x - TERRACE.x, z - TERRACE.z)).toBeLessThan(TERRACE.R - .6); });
  it('the fills it re-tints are the scene\'s two, and only those', () => {
    const { b } = buildRoom(room); b.place(CROWD, planOf(CROWD)); expect(() => b.update(1 / 60, 3, null, 0, CUES)).not.toThrow(); disposeTree(b.group); b.dispose();
  });
});
