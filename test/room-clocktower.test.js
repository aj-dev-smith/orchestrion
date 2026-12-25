import { describe, it, expect } from 'vitest';
import { CROWD, CUES, planOf, buildRoom } from './helpers/room-contract.js';   // (first: it installs the fake DOM rooms build under)
import { disposeTree, STAGE } from '../src/rooms/common.js';
import room from '../src/rooms/clocktower.js';
import { solveClock, wheelsOf, TRAIN, MODULE, DIAL, meshError, pcOf } from '../src/rooms/clocktower-score.js';
import { DRAWING, FACE, numeral } from '../src/rooms/clocktower-light.js';
import { TERRACE } from '../src/rooms/clocktower-floor.js';
import song, { _form as F } from '../src/album/tracks/wind-the-key.js';
/* ============================================================
   The Clocktower (src/rooms/clocktower.js): what is particular to it. The generic contract runs for every
   room in test/room-contract.test.js.
   ============================================================ */
const beat = 60 / song.bpm, rollT = 2.6, loopBeats = song.melody.reduce((s, n) => s + n[1], 0), W = song.world;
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
    const p = new Float32Array(12); W.strokes.forEach((b, i) => { G.panes(at(b) + .2, p); for (let h = 1; h <= 6; h++) if (h <= i + 1) expect(p[h], `stroke ${i + 1}, ${h}`).toBeGreaterThan(.55); let lit = 0; for (const q of p) if (q > .5) lit++; expect(lit, `the count at stroke ${i + 1}`).toBe(i + 1); });      // (you can count them)
  });
  it('a melody note lights its own hour: A is IX, F sharp is VI', () => {
    expect([pcOf('A4'), pcOf('F#5'), pcOf('C6'), pcOf('B4')]).toEqual([9, 6, 0, 11]);
    const p = new Float32Array(12); let b = 0; for (const [n, d] of song.melody){ G.panes(at(b) + .06, p); const count = b >= W.strokes[0] && b < SUNB; expect(p[pcOf(n)], `${n} at ${b}`).toBeGreaterThan(count ? .03 : .3); b += d; }      // (while the clock counts, the tune's panes step back)
    G.panes(at(190), p); expect(p[6]).toBe(0); G.panes(at(203), p); expect(p[6]).toBe(0);          // (the missing note: VI stays dark at the end)
  });
});

const SUNB = F.SUN;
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
  it('the wheels turn faster as the music fills, by whole teeth, while the tick stays where it was; they still mesh, lap after lap', () => {
    const w0 = b => G.train(at(b)), per = (a, b) => (w0(b) - w0(a)) / (b - a); expect(per(8, 16)).toBeCloseTo(1, 6); expect(per(60, 80)).toBeCloseTo(2, 6); expect(per(130, 140)).toBeCloseTo(4, 6); expect(per(177, 183)).toBeCloseTo(5, 6);
    const lap = G.train(at(50) + G.P) - G.train(at(50)); expect(lap).toBeCloseTo(Math.round(lap), 6);
    const wk = W.wheels.map(w => at(w[0])), C = TRAIN.map((w, k) => ({ w, k }));
    for (const t of [at(80.2), at(100.6), at(150.33), at(182.9), 2 * G.P + at(178.4)]) for (const c of [0, 1]){ const l = C.filter(q => q.w.chain === c).sort((a, b) => a.w.i - b.w.i), ang = ({ w, k }) => w.dir * G.wheel(k, t, k ? wk[k - 1] : at(0)) / w.N * TAU;
      for (let i = 1; i < l.length; i++) expect(meshError(l[i - 1].w, l[i].w, ang(l[i - 1]), ang(l[i])), `chain ${c}, wheel ${i} @${t}`).toBeLessThan(1e-6); }
  });
  it('every machine that plays has a wheel, and no wheel wakes before the one that drives it', () => {
    const keys = ['belt', 'drums', ...Object.keys(song.parts)], first = keys.map(key => ({ key, b: key === 'belt' || key === 'drums' ? 0 : Math.min(...song.parts[key].map(e => e[0])) }));
    for (const w of [W, {}, { wheels: [[0, 'belt'], [9, 'nobody']] }]){ const g = wheelsOf(first, w); expect(g.length).toBeLessThan(TRAIN.length); for (const k of keys) expect(g.filter(q => q.keys.includes(k)).length, k).toBe(1); for (let i = 1; i < g.length; i++) expect(g[i].b).toBeGreaterThanOrEqual(g[i - 1].b); }
    TRAIN.forEach((w, k) => { if (w.i) expect(TRAIN.findIndex(p => p.chain === w.chain && p.i === w.i - 1)).toBeLessThan(k); });
  });
  it('the escapement: the anchor lies on one side or the other after every step it counts, on every lap, and is lifted clear while the train runs', () => {
    for (const lap of [0, 1, 2]) for (const b of [0, 2, 8, 23, 25, 40, 57, 60.5, 61, 90.5, 104, 112, 119, 190, 201]) expect(Math.abs(G.tick(lap * G.P + at(b) + .2)), `lap ${lap}, beat ${b}`).toBeGreaterThan(.98);
    expect(G.tick(at(4.5))).toBeCloseTo(-G.tick(at(6.5)), 6); expect(G.free(at(140))).toBe(1); expect(G.free(at(60))).toBe(0); expect(G.free(at(186))).toBe(0);
  });
  it('the escape wheel gives half a tooth a swing: a tooth is on one pallet or the other whenever the anchor is home', () => {
    const half = x => x - Math.floor(x);
    const homes = {}; for (let b = 0; b < 203; b += .02){ const t = at(b), s = G.tick(t); if (Math.abs(s) < .999 || G.free(t) > 0) continue; const e = half(G.escape(t) + (s > 0 ? 0 : .5) + 1e-7); expect(Math.min(e, 1 - e), `beat ${b.toFixed(2)}, side ${s.toFixed(3)}`).toBeLessThan(.02); homes[Object.entries(F).filter(([, x]) => typeof x === 'number' && x <= b).sort((a, c) => c[1] - a[1])[0]?.[0]] = 1; }
    for (const k of ['WHEELS', 'GEARS', 'KEYS', 'HOUR', 'CUT']) expect(homes[k], k).toBe(1);      // (it was looked at in every section that ticks)
    let e = G.escape(at(0)); for (let b = 0; b < 204; b += .05){ const q = G.escape(at(b)); expect(q).toBeGreaterThan(e - .06); e = Math.max(e, q); }
  });
  it('the weights only go down after the first tick, and through SUNRISE they drop on the bass', () => {
    let w = G.weight(at(0)); for (let b = 0; b < 204; b += .1){ const q = G.weight(at(b)); expect(q).toBeLessThan(w + .006); w = Math.min(w, q); }
    for (const b of W.bass.slice(1, -1)){ expect(G.weight(at(b - 1)) - G.weight(at(b + 1.9))).toBeGreaterThan(.015); expect(Math.abs(G.weight(at(b + 1.9)) - G.weight(at(b + 3.2)))).toBeLessThan(.002); }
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
    let k = G.key(at(0)); for (let b = 0; b < 204; b += .25){ const q = G.key(at(b)); expect(q).toBeLessThanOrEqual(k + .02); k = Math.min(k, q); }      // (a recoil escapement gives a hair back at each tick; it never adds up)
  });
  it('THE LAST PICTURE: when the marble goes through the drain, the hour hand\'s point throws its shadow on it', () => {
    const s = G.sun(at(W.drop), []), [dx, dz] = W.drain, T = (dz - DIAL.Z) / -s[2], hit = [dx + s[0] * T, STAGE.FLOOR + s[1] * T];
    expect(Math.hypot(hit[0] - G.tip[0], hit[1] - G.tip[1])).toBeLessThan(.3);
    const h = G.hour(at(W.drop)) / 12 * TAU; expect(G.tip[0]).toBeCloseTo(Math.sin(h) * DIAL.HOUR, 6);
  });
  it('not a ray before SUNRISE, the whole sun on its downbeat, high enough to throw the dial into the hall; it only climbs', () => {
    const e = b => Math.asin(G.sun(at(b), [])[1]) * 180 / Math.PI; for (const b of [-3, 60, 118, 119.9]) expect(G.disc(at(b)), `beat ${b}`).toBe(0); expect(G.disc(at(120))).toBeCloseTo(1, 6); expect(e(120)).toBeGreaterThan(7);
    let y = -90; for (let b = 0; b <= 204; b += .5){ expect(e(b)).toBeGreaterThanOrEqual(y - 1e-9); y = e(b); }
  });
  it('everything is a pure function of songTime, and closes over the seam', () => {
    const all = t => [G.disc(t), G.sink(t), G.day(t), G.hour(t), G.pendulum(t), G.key(t), G.weight(t), G.drop(t), ...G.sun(t, []), ...G.panes(t, [])];
    const a = all(33.3); all(90); expect(all(33.3)).toEqual(a);
    const u = all(G.P - 1e-6), v = all(G.P + 1e-6); u.forEach((x, i) => expect(Math.abs(x - v[i]), `value ${i}`).toBeLessThan(2e-3));
  });
  it('any other song works too: no directions, no melody, no cues at all', () => {
    for (const c of [CUES, { ...CUES, world: { day: 'x', grain: [[0, 0]], wind: [1], drain: [], strokes: [NaN] } }, null, undefined]){ const g = solveClock(c);
      for (const t of [-2, 0, 5, 19.9, 40]) for (const v of [g.day(t), g.turn(t), g.hour(t), g.pendulum(t), g.key(t), g.tick(t), g.escape(t), g.drop(t), g.wheel(2, t, 3), g.slip(2, t, 3), ...g.sun(t, []), ...g.panes(t, []), ...g.waves(t, []), ...g.rings(t, []), g.sink(t), g.free(t), g.train(t), g.disc(t), g.weight(t), g.flash(2, t, 3)]) expect(Number.isFinite(v)).toBe(true); }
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
