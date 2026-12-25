import { describe, it, expect } from 'vitest';
import { CROWD, CROWD2, CUES, planOf, buildRoom } from './helpers/room-contract.js';   // (first: it installs the fake DOM rooms build under)
import { disposeTree, STAGE } from '../src/rooms/common.js';
import { G as GV } from '../src/engine.js';
import room from '../src/rooms/skygarden.js';
import { solveGarden, bloom, dropY, innerStep, outerStep, midrib, petalPoint, petalOf, midiOf, WHORL, HOUSE, NS, RAIN, FALL } from '../src/rooms/skygarden-score.js';
import { RAINS, LIVE, SPLASH } from '../src/rooms/skygarden-rain.js';
import { POOL, LOTUS } from '../src/rooms/skygarden-floor.js';
import { VINE, stemAt } from '../src/rooms/skygarden-vine.js';
import song, { _form as F } from '../src/album/tracks/arabesque.js';
/* ============================================================
   The Sky Garden (src/rooms/skygarden.js): what is particular to it. The generic contract runs for every
   room in test/room-contract.test.js.
   ============================================================ */
const beat = 60 / song.bpm, loopBeats = song.melody.reduce((s, n) => s + n[1], 0), rollT = 2.6;
const CUE = { beat, rollT, loopBeats, P: rollT + loopBeats * beat + 1.2, melody: song.melody, drums: null, world: song.world, start: -.6 };
const S = solveGarden(CUE), at = b => rollT + b * beat, o = {}, house = b => ({ ...S.house(at(b), o) });

describe('the rain: three against two, and nothing faked', () => {
  it('falls under the engine\'s own g, from the gutter to the lily, and lands on the note', () => {
    expect(RAIN.G).toBeCloseTo(-GV.y, 6); expect(dropY(10, 10 - FALL + 1e-6)).toBeCloseTo(RAIN.H, 3); expect(dropY(10, 10 - 1e-6)).toBeCloseTo(0, 3); expect(dropY(10, 10)).toBe(-1); expect(dropY(10, 10 - FALL - .01)).toBe(-1);
  });
  it('every drop is a note some machine (or the belt) plays at that moment, at that pitch', () => {
    const played = new Set(); let b = 0; for (const [n, d] of song.melody){ played.add(`${Math.round(b * 50)}:${midiOf(n)}`); b += d; }
    for (const l of Object.values(song.parts)) for (const [x, n] of l) played.add(`${Math.round(x * 50)}:${midiOf(n)}`);
    for (const l of [song.world.three, song.world.two]){ expect(l.length).toBeGreaterThan(60); for (const [x, m] of l) expect([-1, 0, 1].some(e => played.has(`${Math.round(x * 50) + e}:${m}`)), `beat ${x}`).toBe(true); }
  });
  it('where the tune is in triplets over the walking hand, three gold fall to two green in every beat they share, level on the beat', () => {
    const inBeat = (l, a, z) => l.filter(n => n.t >= at(a) - .004 && n.t < at(z) - .004);
    let both = 0; for (let k = F.THEME + 1; k < F.THEME + 4; k++){ const a = inBeat(S.three, k, k + 1), b = inBeat(S.two, k, k + 1); if (a.length === 3 && b.length === 2) both++; }
    expect(both).toBe(3);
    for (const l of S.level){ const a = S.three.filter(n => Math.abs(n.t - l.t) < .005), b = S.two.filter(n => Math.abs(n.t - l.t) < .005); expect(a.length && b.length).toBeTruthy(); for (const back of [.2, .9, 2]) expect(dropY(a[0].t, l.t - back)).toBeCloseTo(dropY(b[0].t, l.t - back), 1); }
    expect(S.level.length).toBeGreaterThan(20);
  });
});

describe('the house', () => {
  it('is shut at both ends of the loop, cracked by the C major, shut again, opening on the return, wide on the great wave', () => {
    for (const b of [0, 40, 80, F.RISOLUTO - 2, F.RETURN - 3.2]) for (const v of [house(b).inner, house(b).outer]) expect(v, `beat ${b}`).toBeLessThan(.004);
    expect(house(F.RISOLUTO + 5).outer).toBeGreaterThan(.15); expect(house(F.RETURN + 4.5).inner).toBeGreaterThan(.32); expect(house(F.RISOLUTO).inner, 'the crack is ON the C major').toBeGreaterThan(.15); expect(house(F.CREST + 4).inner).toBeGreaterThan(.97); expect(house(F.CODA).outer).toBeCloseTo(1, 3);
    for (const t of [S.P - .05, S.P + .3, -2]){ S.house(t, o); expect(o.inner).toBeLessThan(.004); expect(o.outer).toBeLessThan(.004); }
  });
  it('goes fastest on the return\'s own downbeat', () => {
    let best = 0, w = 0; for (let b = F.RETURN - 3; b < F.RETURN + 5; b += .05){ const v = house(b + .05).outer - house(b).outer; if (v > w){ w = v; best = b; } } expect(Math.abs(best - F.RETURN)).toBeLessThan(1.1);
  });
  it('a bloom starts shut, runs a little over, and settles', () => { expect(bloom(0)).toBe(0); expect(bloom(1)).toBe(1); let m = 0; for (let u = 0; u <= 1; u += .01) m = Math.max(m, bloom(u)); expect(m).toBeGreaterThan(1); expect(m).toBeLessThan(1.08); });
  it('shut, it is light-tight: every petal overlaps its neighbour, and the tips stop short of the spine', () => {
    for (const w of Object.values(WHORL)){ for (let i = 0; i < NS - 1; i++) expect(w.half[i] / w.rs[i], `station ${i}`).toBeGreaterThan(Math.PI / w.n * 1.05); expect(w.rs[NS - 1]).toBeCloseTo(w.neck, 1); expect(w.neck).toBeGreaterThan(3.2 * 1.16); }
  });
  it('the inner whorl never passes through the outer, at any moment of the song; no iron stretches', () => {
    const I = new Float32Array(NS * 4), O = new Float32Array(NS * 4);
    for (let b = -4; b < loopBeats + 2; b += .5){ S.house(at(b), o); midrib(WHORL.inner, o.inner, I); midrib(WHORL.outer, o.outer, O);
      for (let i = 1; i < NS - 1; i++){ let near = 1e9, side = 0; for (let j = 0; j < NS - 1; j++){ const ax = O[j * 4], ay = O[j * 4 + 1], dx = O[j * 4 + 4] - ax, dy = O[j * 4 + 5] - ay, L = dx * dx + dy * dy, u = Math.max(0, Math.min(1, ((I[i * 4] - ax) * dx + (I[i * 4 + 1] - ay) * dy) / L)), px = I[i * 4] - ax - dx * u, py = I[i * 4 + 1] - ay - dy * u, d = Math.hypot(px, py); if (d < near){ near = d; side = dx * py - dy * px; } }
        expect(side, `beat ${b} station ${i}`).toBeGreaterThan(-.35 * Math.hypot(1, 1) * WHORL.outer.L / NS); }
      for (const [w, r] of [[WHORL.inner, I], [WHORL.outer, O]]) for (let i = 0; i < NS - 1; i++) expect(Math.hypot(r[i * 4 + 4] - r[i * 4], r[i * 4 + 5] - r[i * 4 + 1])).toBeLessThan(w.L / (NS - 1) * 1.001); }
  });
  it('the great wave throws it open a pair of petals a note, back to front, each pair at its fastest on its own note', () => {
    const U = song.world.unfurl, I = new Float32Array(12), O = new Float32Array(8), I2 = new Float32Array(12), O2 = new Float32Array(8), V = new Float32Array(12);
    expect(U.inner.length).toBe(7); for (let i = 1; i < 7; i++) expect(U.inner[i]).toBeGreaterThan(U.inner[i - 1]);
    const when = new Array(12).fill(0), top = new Array(12).fill(0);
    for (let b = U.inner[0] - 1; b < U.inner[6] + 2; b += .02){ S.petals(at(b), I, O); S.petals(at(b + .02), I2, O2); for (let k = 0; k < 12; k++) if ((V[k] = I2[k] - I[k]) > top[k]){ top[k] = V[k]; when[k] = b; } }
    for (let k = 0; k < 12; k++) expect(Math.abs(when[k] - U.inner[innerStep(k)]), `petal ${k}`).toBeLessThan(.55);
    const tip = (w, v, r) => { midrib(w, v, r); return [r[(NS - 1) * 4], r[(NS - 1) * 4 + 1]]; }, r = new Float32Array(NS * 4); let fast = 0;
    for (let b = U.inner[0] - 1; b < U.inner[6] + 3; b += .05){ S.petals(at(b), I, O); S.petals(at(b + .05), I2, O2); const a = tip(WHORL.inner, Math.max(0, I[0]), r), z = tip(WHORL.inner, Math.max(0, I2[0]), r); fast = Math.max(fast, Math.hypot(z[0] - a[0], z[1] - a[1]) / (.05 * beat)); }
    expect(fast, 'the tip of a hundred-metre petal').toBeLessThan(300);
    S.petals(at(U.inner[3]), I, O); expect(I[6]).toBeGreaterThan(I[0] + .1);                                      // (a wave: the back is open while the front is not)
  });
  it('petal by petal, no inner one is ever outside an outer one it stands behind', () => {
    const I = new Float32Array(12), O = new Float32Array(8), RI = {}, RO = {}, rib = (c, w, v) => { const q = Math.round(v * 400); if (!c[q]) midrib(w, q / 400, c[q] = new Float32Array(NS * 4)); return c[q]; };
    const pairs = []; for (let k = 0; k < 12; k++) for (let j = 0; j < 8; j++){ let d = Math.abs((k + WHORL.inner.base) / 12 - (j + WHORL.outer.base) / 8) % 1; d = Math.min(d, 1 - d); if (d < .5 / 8 + .1 / 12) pairs.push([k, j]); }
    expect(new Set(pairs.map(p => p[0])).size).toBe(12);
    const spans = [[F.RISOLUTO - 1, F.ECHO, .2], [F.RETURN - 2, F.CODA, .25], [F.CREST - 4, F.CREST + 8, .05]];
    for (const [a, z, d] of spans) for (let b = a; b < z; b += d){ S.petals(at(b), I, O); for (const [k, j] of pairs){ const i = rib(RI, WHORL.inner, Math.max(0, I[k])), q = rib(RO, WHORL.outer, Math.max(0, O[j]));
      const L = WHORL.outer.L / NS; for (let n = 4; n < NS - 1; n += 4){ let near = 1e9, side = 0; for (let m = 0; m < NS - 1; m++){ const ax = q[m * 4], ay = q[m * 4 + 1], dx = q[m * 4 + 4] - ax, dy = q[m * 4 + 5] - ay, u = Math.max(0, Math.min(1, ((i[n * 4] - ax) * dx + (i[n * 4 + 1] - ay) * dy) / (dx * dx + dy * dy))), px = i[n * 4] - ax - dx * u, py = i[n * 4 + 1] - ay - dy * u, e = Math.hypot(px, py); if (e < near){ near = e; side = (dx * py - dy * px) / Math.hypot(dx, dy); } }
        if (side < -.35 * L) throw new Error(`beat ${b.toFixed(2)} inner ${k} outer ${j} station ${n}: ${side.toFixed(2)}`); } } }
  });
  it('stands clear of the stage at every moment', () => {
    const r = new Float32Array(NS * 4), p = [0, 0, 0];
    for (const w of Object.values(WHORL)) for (const v of [0, .22, .5, 1]){ midrib(w, v, r); for (let k = 0; k < w.n; k++) for (let a = -1; a <= 1; a += .5) for (let s = 0; s <= 1; s += .05){ petalPoint(w, r, k, a, s, w.twist, p); const inside = Math.abs(p[0]) < STAGE.HW && p[2] > STAGE.BACK && p[2] < STAGE.FRONT && p[1] > STAGE.FLOOR && p[1] < STAGE.CEIL; expect(inside, `petal ${k} a ${a} s ${s}`).toBe(false); } }
  });
  it('its twelve petals are the twelve notes, in fifths: E major\'s seven are the seven at the back', () => {
    expect(new Set(Array.from({ length: 12 }, (_, i) => petalOf(i))).size).toBe(12);
    expect(['E', 'F#', 'G#', 'A', 'B', 'C#', 'D#'].map(n => petalOf(midiOf(n + '4'))).sort((a, b) => a - b)).toEqual([3, 4, 5, 6, 7, 8, 9]);
    expect((petalOf(midiOf('F#4')) + WHORL.inner.base) / 12).toBe(.75);          // (straight behind the belt)
  });
});

describe('the garden', () => {
  it('the vine is the tune: a blossom a note, on its beat, bottom to top, round the spine', () => {
    expect(S.vine.length).toBe(song.melody.length); let b = 0; song.melody.forEach(([, d], i) => { expect(S.vine[i].t).toBeCloseTo(at(b), 6); expect(S.grow(at(b))).toBeCloseTo(S.vine[i].f, 9); b += d; });
    const p = [0, 0, 0, 0]; for (let f = 0; f <= 1; f += .01){ stemAt(f, 1, loopBeats, p); expect(Math.hypot(p[0] - VINE.x, p[2] - VINE.z)).toBeGreaterThan(3.2 * 1.68); }
    expect([VINE.x, VINE.z]).toEqual([HOUSE.x, HOUSE.z]);
  });
  it('the rain sends only what is falling, and what is falling always fits', () => {
    const T = [...S.three, ...S.two].map(n => n.t).sort((a, b) => a - b), most = w => { let m = 0; for (let i = 0, j = 0; i < T.length; i++){ while (T[i] - T[j] > w) j++; m = Math.max(m, i - j + 1); } return m; };
    expect(most(FALL)).toBeLessThanOrEqual(LIVE.drops); expect(most(SPLASH)).toBeLessThanOrEqual(LIVE.splashes); const L = S.level.map(l => l.t); expect(Math.max(...L.map(t => L.filter(x => x >= t && x <= t + FALL).length))).toBeLessThanOrEqual(LIVE.rungs);
  });
  it('six lotuses are the marble\'s tune', () => { expect(S.lotus.map(l => l.t)).toEqual(song.parts.handbells.filter(([b]) => b >= F.GUEST - .01 && b < F.CLIMB - .01).map(([b]) => at(b))); expect(S.lotus.length).toBe(6); for (const [x, z] of LOTUS) expect(Math.hypot((x - POOL.x) / POOL.a, (z - POOL.z) / POOL.b)).toBeLessThan(.92); });
  it('a bird is folded before it flies, and none flies before the house is opening', () => { expect(S.birds.length).toBeGreaterThan(15); for (const b of S.birds){ expect(b.fly - b.fold).toBeGreaterThan(1); S.house(b.fly + 3, o); expect(o.inner).toBeGreaterThan(.2); } });
  it('one bird a note: no two of the flock leave together, and each leaves on a note of the threes', () => {
    const fly = S.birds.map(b => b.fly).sort((a, b) => a - b); for (let i = 1; i < fly.length; i++) expect(fly[i] - fly[i - 1]).toBeGreaterThan(.03);
    const N = [...song.parts.harpcolumn, ...song.parts.kalimba].map(([b]) => at(b)); for (const t of fly) expect(Math.min(...N.map(x => Math.abs(x - t)))).toBeLessThan(.002);
  });
  it('the seam: the last frame of a lap is the first frame of the next (sheets on the lines, vine bare, pool shut)', () => {
    const { b } = buildRoom(room); b.place([], planOf([])); const read = t => { b.update(0, t, null, 0, CUE); const m = b.group.getObjectByName('paper').material.uniforms; return [m.uTau.value, m.uHang.value]; };
    const z = read(0), e = read(CUE.P - .02); expect(z[1]).toBe(1); expect(e[1]).toBeCloseTo(1, 3); expect(z[0]).toBeLessThan(S.birds[0].fold - 1.1); expect(e[0]).toBeLessThan(S.birds[0].fold - 1.1);
    let prev = null; for (let t = CUE.P - 4; t < CUE.P; t += 1 / 60){ const [tau, h] = read(t); if (prev && prev[0] > 0 && tau < 0) expect(h).toBeLessThan(.05); prev = [tau, h]; }     // (a new sheet starts rolled up)
    expect(Math.max(...S.birds.map(x => x.fly))).toBeLessThan(at(F.CHORDS) - 20 * beat); expect(S.out(CUE.P - .02)).toBeLessThan(.001);
    disposeTree(b.group); b.dispose();
  });
  it('the stage keeps clear of the rain, the pool and the spine', () => {
    for (const [k, [x, z]] of Object.entries(song.stage)){ if (k === 'belt') continue; for (const s of [-1, 1]) expect(Math.hypot(x - s * RAINS.x, z - RAINS.z), k).toBeGreaterThan(8); expect(Math.hypot((x - POOL.x) / POOL.a, (z - POOL.z) / POOL.b), k).toBeGreaterThan(1.2); expect(Math.hypot(x - VINE.x, z - VINE.z), k).toBeGreaterThan(18); }
  });
  it('both rains stand on this track\'s own stage (a machine\'s box over a lily makes that side stand down)', () => {
    const { b } = buildRoom(room), FL = STAGE.FLOOR;                             // sizes as album-shoot info measures them: [w, d, y1]
    const near = { organ: [16.93, 4.64, 12.3], bowwheel: [11.24, 7.54, 8.4], horns: [13.91, 3.78, 5.3], staircase: [12.68, 3.86, 3.7], chimes: [9.36, 3.1, 3.3], harpcolumn: [7.19, 4.74, 3.6] };
    const A = Object.entries(near).map(([key, [w, d, y1]]) => { const [x, z, yaw = 0, lift = 0] = song.stage[key], c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw)), hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2; return { key, x, z, yaw, w, d, kind: 'floor', ground: FL, deck: FL + lift, lift, cue: [], color: '#fff', P: CUE.P, start: -.6, box: [x - hx, x + hx, FL, y1, z - hz, z + hz] }; });
    const up = () => ['rain-left', 'rain-right'].map(n => b.group.getObjectByName(n).visible);
    b.place(A, planOf(A)); expect(up()).toEqual([true, true]);
    A[0].box = [-22, -8, FL, 12, -30, -18]; b.place(A, planOf(A)); expect(up()).toEqual([false, true]);
    disposeTree(b.group); b.dispose();
  });
  it('a song that says nothing still works, and so does no song at all', () => {
    const p = {}; for (const c of [CUES, { ...CUES, world: { open: 'x', three: [[1]], breath: [null], mist: [3], dusk: 'x' } }, null, undefined]){ const g = solveGarden(c); for (const t of [-2, 0, 5, 40]){ g.house(t, o); g.petal(3, t, p); for (const v of [o.inner, o.outer, p.level, g.breath(t), g.mist(t), g.dusk(t), g.grow(t), g.out(t), ...g.ripples(t, new Float32Array(8))]) expect(Number.isFinite(v)).toBe(true); } }
  });
  it('a bed is shut until its machine first plays', () => {
    const { b } = buildRoom(room); b.place(CROWD, planOf(CROWD)); b.update(1 / 60, 2, null, 0, CUES); let bed = null; b.group.traverse(m => { if (m.name === 'beds') bed = m; });
    expect(bed.geometry.instanceCount).toBeGreaterThan(40); const T = bed.geometry.attributes.aN; const first = Math.min(...CROWD.filter(a => a.kind !== 'hung' && a.kind !== 'belt' && a.cue?.length).map(a => Math.min(...a.cue.map(c => c.t)))); for (let i = 0; i < bed.geometry.instanceCount; i++) expect(T.getW(i)).toBeGreaterThanOrEqual(first - 1e-5);
    b.place(CROWD2, planOf(CROWD2)); disposeTree(b.group); b.dispose();
  });
});
