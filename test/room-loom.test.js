import { describe, it, expect } from 'vitest';
import { CROWD, CUES, planOf, buildRoom } from './helpers/room-contract.js';   // (first: it installs the fake DOM rooms build under)
import * as THREE from 'three';
import { disposeTree, STAGE } from '../src/rooms/common.js';
import room from '../src/rooms/loom.js';
import { solveLoom, rasterScore, V, CLOTH, BOB } from '../src/rooms/loom-score.js';
import { pathAt, S_MAX, S_ROOF, PATH, SCORE } from '../src/rooms/loom-light.js';
import { pierZ, NAVE } from '../src/rooms/loom-nave.js';
import song from '../src/album/tracks/little-fugue.js';
/* ============================================================
   The Loom (src/rooms/loom.js): what is particular to it. The generic contract runs for every room in
   test/room-contract.test.js.
   ============================================================ */
const beat = 60 / song.bpm, loopBeats = song.melody.reduce((s, n) => s + n[1], 0), rollT = 2.6, at = b => rollT + b * beat;
const CUE = { beat, rollT, loopBeats, P: rollT + loopBeats * beat + 1.2, melody: song.melody, drums: song.drums, world: song.world, start: -.6 }, W = song.world;
const L = solveLoom(CUE);

describe('The Loom: the fugue weaves the roof', () => {
  it('four threads, low to high, and every note of the four voices is on them', () => {
    expect(L.voices.map(v => v.key)).toEqual(['B', 'T', 'A', 'S']);
    for (const v of L.voices){ const src = W.threads.find(t => t.key === v.key); expect(v.notes.length).toBe(src.notes.length); v.notes.forEach((n, i) => { expect(n.t).toBeCloseTo(at(src.notes[i][0]), 6); expect(Math.abs(n.x)).toBeLessThanOrEqual(CLOTH.W / 2 + 1e-6); }); }
  });
  it('a shuttle is AT its note, and at rest, at every onset', () => {
    L.voices.forEach((v, i) => { for (const n of v.notes){ expect(L.shuttle(i, n.t)).toBeCloseTo(n.x, 5); expect(Math.abs(L.shuttle(i, n.t + 1e-4) - n.x)).toBeLessThan(.01); expect(Math.abs(L.shuttle(i, n.t - 1e-4) - n.x)).toBeLessThan(.01); } });
  });
  it('the cloth climbs at the belt\'s own speed and its rod comes home on the last rib exactly on the chord', () => {
    const tc = at(W.form.chord); expect(L.tc).toBeCloseTo(tc, 6);
    expect((L.head(60) - L.head(50)) / 10).toBeCloseTo(V, 6); expect(L.head(tc + .5)).toBeCloseTo(L.L, 6);
    const q = pathAt(L.head(tc)); expect(L.L).toBeLessThanOrEqual(S_MAX); expect(q[1]).toBeCloseTo(PATH.YC + PATH.RC, 6);
    const bay = q[0] - pierZ(NAVE.BAYS); expect(Math.abs(bay), 'from the last rib').toBeLessThan(.1);
  });
  it('nothing jumps: the cloth, its cut, the warp, the shuttles, across the seam too (the cloth is gone by then)', () => {
    let a = null; for (let t = -2.3; t < L.P - .01; t += .02){ const b = [L.now(t) * V, L.warpNow(t) * V, ...[0, 1, 2, 3].map(v => L.shuttle(v, t))]; if (a) b.forEach((x, i) => expect(Math.abs(x - a[i]), `${i} at ${t.toFixed(2)}`).toBeLessThan(i === 0 ? 14 : 8)); a = b; }
    expect(L.cut(L.P - .001)).toBeGreaterThan(L.L);
    for (let v = 0; v < 4; v++) expect(L.shuttle(v, L.P - 1e-4)).toBeCloseTo(L.shuttle(v, 1e-4), 1);
  });
  it('the bobbins are wound with exactly the thread the piece needs: full at the start, bare on the chord, never filling in between', () => {
    const o = [0, 0]; L.voices.forEach((_, v) => { L.bobbin(v, 0, o); const full = o[0]; expect(full).toBeGreaterThan(BOB.CORE + .5); expect(full).toBeLessThanOrEqual(BOB.R + 1e-9); let last = full; for (let t = 0; t < L.tr; t += .5){ L.bobbin(v, t, o); expect(o[0]).toBeLessThanOrEqual(last + 1e-9); last = o[0]; } L.bobbin(v, L.tr, o); expect(o[0]).toBeCloseTo(BOB.CORE, 1); });
  });
  it('the batten is home on every kick', () => { for (const k of song.drums.kick) expect(L.batten(at(Array.isArray(k) ? k[0] : k))).toBeCloseTo(1, 4); });
  it('the raster is the score: every note is there, in its voice\'s own channel', () => {
    const { W: w, H: h } = SCORE, { a, b } = rasterScore(L, w, h); let miss = 0, n = 0;
    L.voices.forEach((v, ch) => { for (const q of v.notes){ const i = Math.min(w - 1, Math.floor((q.x / (2 * CLOTH.HALF) + .5) * w)), j = Math.floor(q.t / L.P * h); n++; if (Math.max(...[0, 1, 2].map(k => a[((j + k) * w + i) * 4 + ch])) < 120) miss++; } });
    expect(n).toBeGreaterThan(1000); expect(miss).toBe(0); expect(b.some(x => x > 0)).toBe(true);
  });
  it('a new entry lights the old ones; the marble\'s thread is on the voice that has the subject', () => {
    const o = [0, 0, 0], w = [0, 0, 0, 0]; L.relight(at(W.form.answer) + 2, o); expect(o[1]).toBeGreaterThan(.3); expect(o[0]).toBeCloseTo(2, 1);
    for (const [b, k] of [['subject', 'S'], ['answer', 'A'], ['third', 'T'], ['pedal', 'B'], ['last', 'B']]){ L.owner(at(W.form[b]) + 2, w); expect(L.voices[w[1]].key, b).toBe(k); expect(w[2], b).toBe(1); }
  });
  it('the old subjects never switch off: a wave dies away, and only an entry wakes them (not a false start, not a change of hands)', () => {
    expect(L.calls.length).toBe(9); const o = [0, 0, 0, 0, 0, 0], lit = t => { L.relight(t, o); return Math.max(o[1], o[4]); };
    let a = lit(0); for (let t = 0; t < L.tc; t += 1 / 60){ const b = lit(t); expect(a - b, `drop at ${t.toFixed(2)}`).toBeLessThan(.05); a = b; }
    L.relight(at(W.form.tenorFalse) + .5, o); expect(o[1]).toBeLessThan(.05); L.relight(at(W.form.steal) + 1, o); expect(o[0]).toBeCloseTo(at(W.form.steal) + 1 - at(W.form.flat), 4);
  });
  it('the last chord lights every subject, on every lap, and its strokes run home', () => {
    const s = [0, 0, 0, 0]; expect(L.blaze(L.tc + .1)).toBeGreaterThan(1); expect(L.blaze(L.tc - .01)).toBe(0); expect(L.blaze(L.P - .01)).toBeLessThan(.02);
    for (const lap of [1, 2]) expect(L.blaze(lap * L.P + L.tc + .1)).toBeCloseTo(L.blaze(L.tc + .1), 6);
    L.strokes(L.tc + .1, s); expect(s[0]).toBeCloseTo(.1, 6); expect(s[1]).toBe(-1); L.strokes(at(W.form.strokes[3]) + .1, s); expect(s[3]).toBeCloseTo(.1, 6);
  });
  it('the loom keeps the music\'s own time: a whole tooth on every printed beat, a blow of the batten on every kick', () => {
    W.form.beats.forEach((b, i) => { expect(L.beatsAt(at(b))).toBeCloseTo(i, 5); if (i) expect(L.tooth(at(b) - .001)).toBeCloseTo(i, 4); });
    const w = new Array(8).fill(0); for (const k of song.drums.kick){ L.blows(at(k[0]) + .02, w); expect(w[0]).toBeCloseTo(.02, 4); expect(w[1]).toBeGreaterThan(.35); }
  });
  it('the bobbins turn, they never strobe: under a sixteenth of a turn a film frame, and whole turns by the seam', () => {
    const o = [0, 0]; L.voices.forEach((q, v) => { let last = null, most = 0; for (let t = rollT; t < L.te; t += 1 / 30){ L.bobbin(v, t, o); if (last !== null) most = Math.max(most, Math.abs(o[1] - last)); last = o[1]; } expect(most, q.key).toBeLessThan(.39);
      L.bobbin(v, 0, o); const a = o[1]; L.bobbin(v, L.P - 1e-6, o); const turns = (o[1] - a) / (2 * Math.PI); expect(Math.abs(turns - Math.round(turns)), `${q.key} at the seam`).toBeLessThan(.01); });
  });
  it('the sky, the sun and the wheels are where the next lap finds them', () => {
    const a = [], b = []; L.light(L.P + 1e-4, a); L.light(L.P - 1e-4, b); a.forEach((x, i) => expect(b[i], `light ${i}`).toBeCloseTo(x, 2));
    const d = L.tooth(L.P - 1e-4) - L.tooth(0); expect(Math.abs(d / 8 - Math.round(d / 8)), 'the wheel\'s teeth').toBeLessThan(.01);
  });
  it('the last catch closes a notch a beat, is home on the chord, and lets go with the cloth', () => {
    const c = L.tc, seen = new Set(); expect(L.latch(0)).toBe(1); expect(L.latch(c)).toBeCloseTo(0, 2); expect(L.latch(L.tr - .05)).toBeCloseTo(0, 2); expect(L.latch(L.P - .01)).toBeCloseTo(1, 2);
    let last = 1; for (let t = c - 4; t <= c; t += .01){ const x = L.latch(t); expect(x).toBeLessThanOrEqual(last + 1e-9); last = x; seen.add(x.toFixed(2)); } for (const n of ['0.85', '0.70', '0.55', '0.40']) expect(seen.has(n), n).toBe(true);
  });
  it('any other song works too: no threads, no drums, no cues at all', () => {
    for (const c of [CUES, null, undefined, { P: 20, melody: [], drums: null }]){ const l = solveLoom(c), o = [0, 0, 0, 0]; for (const t of [-2.4, 0, 5, 19]) for (const x of [l.now(t), l.head(t), l.cut(t), l.warpNow(t), l.batten(t), ...l.light(t, o)]) expect(Number.isFinite(x)).toBe(true); for (let v = 0; v < l.voices.length; v++) expect(Number.isFinite(l.shuttle(v, 3))).toBe(true); }
  });
  it('the path is one smooth curve: wall, shoulder, roof', () => { for (const s of [PATH.YC - PATH.YF, S_ROOF]){ const a = pathAt(s - 1e-6), b = pathAt(s + 1e-6); a.forEach((x, i) => expect(b[i]).toBeCloseTo(x, 4)); } });
});

describe('The Loom: the stage', () => {
  it('every machine of the song has a place, and nothing stands over the marble\'s own road in or out', () => {
    const S = song.stage, [bx, bz] = S.belt; for (const k of Object.keys(song.parts)) expect(S[k], k).toBeTruthy();
    const size = { bells: [10.9, 6.9], bowwheel: [11.2, 5.2], dulcimer: [11.6, 8.2], glassharp: [14.9, 4.8], handbells: [6.6, 3], harpcolumn: [7.2, 4.7], horns: [14, 6], kalimba: [10.6, 5.1], marimba: [13, 7], organ: [15.4, 4.6], pogo: [11, 4.5], staircase: [12.9, 4], tonguedrum: [6.9, 7.1], drums: [18.5, 5.5] };
    for (const [k, [w, d]] of Object.entries(size)){ const [x, z, yaw = 0] = S[k]; for (const [px, pz] of [[9.07, 3.9], [9.07, 2.5], [9.75, .9], [4.5, 3.5]]){ const dx = bx + px - x, dz = bz + pz - z, u = dx * Math.cos(yaw) - dz * Math.sin(yaw), v = dx * Math.sin(yaw) + dz * Math.cos(yaw); expect(Math.abs(u) > w / 2 + .5 || Math.abs(v) > d / 2 + .5, `${k} over the marble`).toBe(true); } }
  });
  it('in its own song: no NaN, no light, the rod home on the chord, the sky dark at the end', () => {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), b = room.build(scene, { envMap: null, renderer: undefined }); scene.fog = b.fog; expect(b.FLOOR).toBe(STAGE.FLOOR); b.place(CROWD, planOf?.(CROWD));
    const rod = b.group.getObjectByName('the rod'); for (const t of [-2.2, 0, 60, at(W.form.chord), L.P - .01]){ b.update(.016, t, cam, 0, CUE); b.group.updateMatrixWorld(true); b.group.traverse(o => { expect(o.isLight).toBeFalsy(); for (const e of o.matrixWorld.elements) expect(Number.isFinite(e), o.name).toBe(true); }); }
    b.update(.016, at(W.form.chord) + .1, cam, 0, CUE); expect(rod.position.z).toBeCloseTo(pathAt(L.L)[0], 4); expect(Math.abs(rod.position.y - pathAt(L.L)[1]), 'it shudders, less than its own width').toBeLessThan(.6);
    b.dispose?.(); disposeTree(b.group);
  });
});
