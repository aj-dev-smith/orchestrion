import { describe, it, expect } from 'vitest';
import { CROWD, CROWD2, CUES, planOf, buildRoom } from './helpers/room-contract.js';   // (first: it installs the fake DOM rooms build under)
import * as THREE from 'three';
import { disposeTree, STAGE } from '../src/rooms/common.js';
import room, { GLOBE } from '../src/rooms/snowglobe.js';
import { solveGlobe, lastShakes, envelope, MAX_BULBS } from '../src/rooms/snowglobe-score.js';
import { TREE, treeR } from '../src/rooms/snowglobe-tree.js';
import song from '../src/songs/snowglobe.js';
/* ============================================================
   The Snow Globe (src/rooms/snowglobe.js): what is particular to it. The generic contract runs for every
   room in test/room-contract.test.js.
   ============================================================ */
const beat = 60 / song.bpm, loopBeats = song.melody.reduce((s, n) => s + n[1], 0), rollT = 2.6;
const CUE = { beat, rollT, loopBeats, P: rollT + loopBeats * beat + 1.2, melody: song.melody, drums: song.drums, globe: song.globe, start: -.6 };
const G = solveGlobe(CUE), at = b => rollT + b * beat;

describe('The Snow Globe: the song plays the room', () => {
  it('the garland is the melody: a bulb a note, on its beat, in order', () => {
    expect(G.bulbs.length).toBe(song.melody.length);
    expect(G.bulbs.length).toBeLessThanOrEqual(MAX_BULBS);
    let b = 0; song.melody.forEach(([, d], i) => { expect(G.bulbs[i].t).toBeCloseTo(at(b), 6); b += d; });
  });
  it('the star lights on the last chord and is out before the next loop', () => {
    expect(G.star(at(song.globe.star) - .01)).toBe(0);
    expect(G.star(at(song.globe.star) + .2)).toBe(1);
    expect(G.star(G.P - .01)).toBeLessThan(.02); expect(G.star(G.P + 1)).toBe(0);
  });
  it('the clock only ever moves toward midnight, and strikes it on the finale\'s downbeat', () => {
    let last = 1; for (let t = 0; t < at(song.globe.midnight); t += .1){ const h = G.hour(t); expect(h).toBeLessThanOrEqual(last + 1e-12); expect(h).toBeGreaterThan(0); last = h; }
    expect(G.hour(at(song.globe.midnight))).toBe(0);
  });
  it('the weather is a function of time: fall and swirl never run backwards, across the seam too', () => {
    let f = G.fall(-2.4), w = G.swirl(-2.4);
    for (let t = -2.3; t < 2 * G.P; t += .1){ const F = G.fall(t), W = G.swirl(t); expect(F).toBeGreaterThan(f); expect(F - f).toBeLessThan(1); expect(W).toBeGreaterThanOrEqual(w); expect(W - w).toBeLessThan(.1); f = F; w = W; }
  });
  it('a shake is remembered for 12 s, newest first', () => {
    const out = new Float32Array(6), s = G.shakes[0]; lastShakes(G, s.t - .01, out); expect(out[0]).toBe(99);
    lastShakes(G, s.t + 1, out); expect(out[0]).toBeCloseTo(1, 4); expect(out[1]).toBeCloseTo(s.w, 5);
  });
  it('any other song works too: no directions, no drums, no cues at all', () => {
    for (const c of [CUES, { ...CUES, drums: null }, null, undefined]){ const g = solveGlobe(c); for (const t of [-2, 0, 5, 40]) for (const k of ['storm', 'fall', 'swirl', 'aurora', 'star', 'hour', 'key']) expect(Number.isFinite(g[k](t)), k).toBe(true); }
    expect(envelope(null)(3)).toBe(0);
  });
});

describe('The Snow Globe: everything fits in the glass', () => {
  const inside = (x, y, z) => Math.hypot(x - GLOBE.x, y - GLOBE.y, z - GLOBE.z) < GLOBE.R;
  it('the stage walls, the tree and its star', () => {
    for (const x of [-STAGE.HW, STAGE.HW]) for (const y of [STAGE.FLOOR, STAGE.CEIL]) for (const z of [STAGE.BACK, STAGE.FRONT]) expect(inside(x, y, z)).toBe(true);
    expect(inside(TREE.x, STAGE.FLOOR + TREE.H + 7, TREE.z)).toBe(true);
    expect(TREE.z + treeR(0) * 1.05).toBeLessThan(STAGE.BACK);
  });
  it('a machine\'s houses stay dark until it first plays, and flare on its strikes', () => {
    const { b } = buildRoom(room); b.place(CROWD, planOf(CROWD));
    let win = null; b.group.traverse(o => { if (o.material?.uniforms?.uP) win = o.material.uniforms.uP.value; });
    const live = CROWD.filter(a => a.cue?.length), first = Math.min(...live[0].cue.map(c => c.t));
    b.update(1 / 60, first - .5, null, 0, CUES); expect(win[0]).toBe(0);
    b.update(1 / 60, first + .02, null, 0, CUES); const hit = win[0]; expect(hit).toBeGreaterThan(.5);
    b.update(1 / 60, first + 2.5, null, 0, CUES); expect(win[0]).toBeGreaterThan(.2); expect(win[0]).toBeLessThan(hit);
    b.place(CROWD2, planOf(CROWD2)); disposeTree(b.group); b.dispose();
  });
  it('the film never leaves the table: every camera is over it, and none sits in the tree', () => {
    for (const c of song.film){ if (c.length < 8) continue; const [, , x, y, z] = c; expect(y, `beat ${c[0]}`).toBeGreaterThan(STAGE.FLOOR - 46);
      const u = (y - STAGE.FLOOR - 5) / (TREE.H - 5); if (u > 0 && u < 1) expect(Math.hypot(x - TREE.x, z - TREE.z), `beat ${c[0]}`).toBeGreaterThan(treeR(u)); }
    expect(new THREE.Vector3(...song.film[0].slice(2, 5)).distanceTo(new THREE.Vector3(GLOBE.x, GLOBE.y, GLOBE.z))).toBeGreaterThan(GLOBE.R);   // (it opens outside)
  });
});
