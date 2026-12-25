import { describe, it, expect } from 'vitest';
import { CROWD, CUES, planOf, buildRoom } from './helpers/room-contract.js';   // (first: it installs the fake DOM rooms build under)
import * as THREE from 'three';
import { disposeTree, STAGE } from '../src/rooms/common.js';
import room from '../src/rooms/orrery.js';
import { solveOrrery, midiOf, N_DRUM, N_PLANET, N_MOON, N_RING, N_BULB, MAX_JEWEL, MAX_TUNE, MAX_COMET, AXIS } from '../src/rooms/orrery-score.js';
import { ORR } from '../src/rooms/orrery-light.js';
import track from '../src/album/tracks/jupiter.js';
/* ============================================================
   The Orrery (src/rooms/orrery.js): what is particular to it. The generic contract runs for every room in
   test/room-contract.test.js.
   ============================================================ */
const song = track.song ?? track, W = song.world, beat = 60 / song.bpm, loopBeats = song.melody.reduce((s, n) => s + n[1], 0), rollT = 2.6;
const CUE = { beat, rollT, loopBeats, P: rollT + loopBeats * beat + 1.2, melody: song.melody, drums: song.drums, world: W, start: -.6 };
const S = solveOrrery(CUE), F = W.form, at = b => rollT + b * beat, off = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), D = Math.PI / 180;

describe('The Orrery: the hymn plays Jupiter', () => {
  // (all but the upbeat to the great statement: every drum is whirling home then)
  it('every sung note has its stone under the meridian, on its beat, in all the statements', () => {
    expect(S.jewels.length).toBeGreaterThan(20); expect(S.jewels.length).toBeLessThanOrEqual(MAX_JEWEL);
    for (const j of S.jewels){ expect(off(j.lon + S.drum(j.i, j.t))).toBeLessThan(1e-9); if (Number.isFinite(j.t2) && j.t2 < S.P) expect(off(j.lon + S.drum(j.i, j.t2))).toBeLessThan(1e-9); }
    const beats = new Set(S.jewels.flatMap(j => [j.t, j.t2]).map(t => t.toFixed(4))); for (const [b] of W.hymn) if (b < F.great - 6 || b >= F.great) expect(beats.has(at(b).toFixed(4)), `beat ${b}`).toBe(true);
  });
  it('a drum is a pitch: low notes south, high notes north', () => {
    const p = [...new Set(W.hymn.map(n => midiOf(n[1])))].sort((a, b) => a - b), d = p.map(m => S.drumOf(m)); for (let i = 1; i < d.length; i++) expect(d[i]).toBeGreaterThanOrEqual(d[i - 1]); expect(d[0]).toBeGreaterThanOrEqual(0); expect(d.at(-1)).toBeLessThan(N_DRUM);
  });
  it('on the last chord every drum has come home: the gold ribs stand in one line', () => { for (let i = 0; i < N_DRUM; i++) if (i !== S.spot.i) expect(off(S.drum(i, at(F.end))), `drum ${i}`).toBeLessThan(1e-6); });
  it('the Great Red Spot is under the meridian for the held chord', () => { expect(off(S.spot.lon + S.drum(S.spot.i, S.spot.t))).toBeLessThan(1e-6); });
});

describe('The Orrery: the heavens are solved backward', () => {
  it('four planets stand before Jupiter on the great downbeat, and again on the last chord', () => { for (const b of [F.great, F.end]) for (let i = 0; i < 4; i++) expect(off(S.planet(i, at(b)) - AXIS), `planet ${i} at ${b}`).toBeLessThan(1.5 * D); });
  it('Jupiter has come round behind the belt before the hymn, and stays', () => { for (let b = F.hymn; b <= F.end; b += 4) expect(off(S.jupiter(at(b)).az - AXIS)).toBeLessThan(1e-3); expect(off(S.jupiter(at(0)).az - AXIS)).toBeGreaterThan(60 * D); });
  it('its lamp is not lit until the hymn; the sun is behind it then, and never runs backward', () => {
    for (let b = -4; b < F.hymn; b += 1) expect(S.sunOn(at(b))).toBeLessThan(.02); expect(S.sunOn(at(F.hymn + 4))).toBeGreaterThan(.95);
    expect(S.sunTheta(at(F.hymn))).toBeLessThan(.2); expect(S.sunTheta(at(F.great))).toBeGreaterThan(1.5); for (let t = at(F.hymn), a = -1; t < at(F.end); t += .25){ const q = S.sunTheta(t); expect(q).toBeGreaterThanOrEqual(a - 1e-9); a = q; }
  });
  it('nothing jumps: arms, drums and Jupiter move less than a few degrees in a film frame', () => {
    for (let t = -2; t < S.P - .1; t += 1 / 60){ for (let i = 0; i < N_PLANET; i++) expect(off(S.planet(i, t + 1 / 60) - S.planet(i, t))).toBeLessThan(6 * D); for (let i = 0; i < N_DRUM; i++) expect(off(S.drum(i, t + 1 / 60) - S.drum(i, t))).toBeLessThan(6 * D); expect(off(S.jupiter(t + 1 / 60).az - S.jupiter(t).az)).toBeLessThan(1 * D); }
  });
});

describe('The Orrery: any other song', () => {
  it('gets the same day in its own length: no world, no drums, no cues at all', () => {
    const b = new Float32Array(N_RING * N_BULB), r = new Float32Array(3);
    for (const c of [CUES, { ...CUES, drums: null }, null, undefined]){ const g = solveOrrery(c); expect(g.stars.length).toBeLessThanOrEqual(MAX_TUNE); expect(g.comets.length).toBeLessThanOrEqual(MAX_COMET); expect(g.jewels.length).toBeLessThanOrEqual(MAX_JEWEL);
      for (const t of [-2.2, 0, 3, 9, 17, 60]){ for (const k of ['sunTheta', 'sunOn', 'ignite', 'tune', 'arrive', 'dance', 'out', 'flash']) expect(Number.isFinite(g[k](t)), k).toBe(true);
        for (let i = 0; i < N_DRUM; i++) expect(Number.isFinite(g.drum(i, t) + g.sing(i, t))).toBe(true); for (let i = 0; i < N_PLANET; i++) expect(Number.isFinite(g.planet(i, t) + g.dip(i, t) + g.struck(i, t))).toBe(true); for (let i = 0; i < N_MOON; i++) expect(Number.isFinite(g.moon(i, t))).toBe(true);
        g.bulbs(t, b); g.ripples(t, r); expect([...b, ...r].every(Number.isFinite)).toBe(true); const L = g.light(t); expect([...L.zen, ...L.mid, ...L.hor, ...L.nad, ...L.fill, L.lamp, L.stars, L.rim].every(Number.isFinite)).toBe(true); } }
  });
});

describe('The Orrery: the room', () => {
  it('no arm, planet or causeway hangs into the stage', () => {
    const { b } = buildRoom(room); b.place(CROWD, planOf(CROWD)); const x = new THREE.Box3();
    for (const beat_ of [0, 60, 110, 222, 318]){ b.update(1 / 60, at(beat_), null, 0, CUE); b.group.updateMatrixWorld(true);
      b.group.traverse(o => { if (!/^arm\d$/.test(o.name)) return; o.traverse(c => { if (!c.isMesh) return; x.setFromObject(c, true); expect(x.min.y, `${o.name} at ${beat_}`).toBeGreaterThan(STAGE.CEIL); }); }); }
    disposeTree(b.group); b.dispose?.();
  });
  it('the dial carries the whole stage', () => { for (const x of [-STAGE.HW, STAGE.HW]) for (const z of [STAGE.BACK, STAGE.FRONT]) expect(Math.hypot(x, z - ORR.zS)).toBeLessThan(ORR.DIAL + 1); });
  it('the track places every machine it plays, and leaves the aisle to the belt open', () => {
    const st = song.stage ?? track.stage, keys = Object.keys(song.parts); for (const k of keys) if (k !== 'organ') expect(st[k], k).toBeTruthy(); expect(st.drums).toBeTruthy();
    for (const [k, [x, z]] of Object.entries(st)) if (k !== 'belt' && z > st.belt[1]) expect(Math.abs(x), k).toBeGreaterThan(3);
  });
});
