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
  it('the Great Red Spot comes in from the left, touches the meridian on the held chord, and has not crossed it', () => {
    expect(off(S.spot.lon + S.drum(S.spot.i, S.spot.t))).toBeLessThan(1e-6);
    const lat = (S.spot.i - 6) * 12.4 * D, half = S.spot.w / (ORR.R * Math.cos(lat)), edge = b => { const a = S.spot.lon + S.spot.draw + S.drum(S.spot.i, at(b)); return Math.atan2(Math.sin(a), Math.cos(a)) + half; };      // (its right edge, as drawn)
    expect(Math.abs(edge(F.hang))).toBeLessThan(2 * D); expect(edge(F.hang - 7)).toBeLessThan(-30 * D); for (let b = F.hang - 7; b < F.hang; b += .1) expect(edge(b + .1)).toBeGreaterThanOrEqual(edge(b) - 1e-9); for (let b = F.hang; b <= F.back; b += .5) expect(edge(b)).toBeCloseTo(edge(F.hang), 9);
  });
  it('no drum of Jupiter is lit before the hymn is sung: not even by the shout', () => { for (let b = -6; b < F.pickup; b += .25) for (let i = 0; i < N_DRUM; i++) expect(S.sing(i, at(b)), `drum ${i} at ${b}`).toBe(0); expect(S.wave(at(F.shout))).toBeCloseTo(0, 9); for (let i = 0; i < N_PLANET; i++) expect(S.struck(i, at(F.shout) + .001)).toBeGreaterThan(.95); });
  it('the light on the enamel stands under the stone that sounds', () => { const o = [{ i: 0, lon: 0, v: 0 }, { i: 0, lon: 0, v: 0 }]; for (const [b] of W.hymn.filter(h => h[0] >= F.great)){ S.sounding(at(b) + .08, o); expect(o[0].v, `beat ${b}`).toBeGreaterThan(.9); expect(off(o[0].lon + S.drum(o[0].i, at(b)))).toBeLessThan(1e-9); } S.sounding(at(F.guest), o); expect(o[0].v).toBe(0); });
  it('a comet steps a note at a time, and has got there on the run\'s last note', () => { W.comets.forEach(([, , , on], i) => { if (!on) return; on.forEach((b, k) => { expect(S.comet(i, at(b) - .001)).toBeCloseTo(k ? k / on.length : 0, 2); }); expect(S.comet(i, at(on.at(-1)) + .1)).toBeCloseTo(1, 6); for (let t = at(on[0]) - .5, a = 0; t < at(on.at(-1)) + 1; t += .01){ const q = S.comet(i, t); expect(q).toBeGreaterThanOrEqual(a - 1e-9); a = q; } }); });
});

describe('The Orrery: the heavens are solved backward', () => {
  it('four planets stand before Jupiter on the great downbeat, and again from the last brass chord through the silence to the end', () => { for (const b of [F.great, F.hush, F.hush + 1, F.end]) for (let i = 0; i < 4; i++) expect(off(S.planet(i, at(b)) - AXIS), `planet ${i} at ${b}`).toBeLessThan(1.5 * D); });
  it('Jupiter has come round behind the belt before the hymn, and stays', () => { for (let b = F.hymn; b <= F.end; b += 4) expect(off(S.jupiter(at(b)).az - AXIS)).toBeLessThan(1e-3); expect(off(S.jupiter(at(0)).az - AXIS)).toBeGreaterThan(60 * D); });
  it('its lamp is not lit until the hymn; the sun is behind it then, and never runs backward', () => {
    for (let b = -4; b < F.hymn; b += 1) expect(S.sunOn(at(b))).toBeLessThan(.02); expect(S.sunOn(at(F.hymn + 4))).toBeGreaterThan(.95);
    expect(S.sunTheta(at(F.hymn))).toBeLessThan(.2); expect(S.sunTheta(at(F.great + 1.2))).toBeGreaterThan(1.9); for (let t = at(F.hymn), a = -1; t < at(F.end); t += .25){ const q = S.sunTheta(t); expect(q).toBeGreaterThanOrEqual(a - 1e-9); a = q; }
  });
  it('nothing jumps: arms, drums and Jupiter move less than a few degrees in a film frame', () => {
    for (let t = -2; t < S.P - .1; t += 1 / 60){ for (let i = 0; i < N_PLANET; i++) expect(off(S.planet(i, t + 1 / 60) - S.planet(i, t))).toBeLessThan(6 * D); for (let i = 0; i < N_DRUM; i++) expect(off(S.drum(i, t + 1 / 60) - S.drum(i, t))).toBeLessThan(6 * D); expect(off(S.jupiter(t + 1 / 60).az - S.jupiter(t).az)).toBeLessThan(1 * D); }
  });
});

describe('The Orrery: the great downbeat, and what turns', () => {
  it('the daylight waits for the downbeat itself: Jupiter is no more than half lit until it, and full one beat after', () => {
    const lit = b => { const th = S.sunTheta(at(b)), x = ORR.SUN * Math.cos(th) - ORR.D, y = ORR.SUN * Math.sin(th); return (1 - x / Math.hypot(x, y)) / 2; };            // (the part of the disc we see that the sun is on)
    for (const b of [204, 211, 216, 219, 220, 221, 221.7]) expect(lit(b), `beat ${b}`).toBeLessThan(.55); expect(lit(F.great + 1.2)).toBeGreaterThan(.88); expect(lit(204)).toBeGreaterThan(.2);
    expect(S.full(at(220))).toBe(0); expect(S.full(at(221.7))).toBe(0); expect(S.full(at(F.great + 1))).toBe(1); expect(S.greatHit(at(F.great) - .001)).toBe(0); expect(S.greatHit(at(F.great))).toBe(1); expect(S.since(at(F.great) - .01)).toBe(-1); expect(S.since(at(F.end))).toBeCloseTo(0, 6);
  });
  it('a wheel stands still until its first note; nothing that turns ever snaps', () => {
    const h = 1 / 240; for (let k = 0; k < N_RING; k++){ const t0 = at(W.wheels[k][0][0]); expect(Math.abs(S.ring(k, t0 - .01))).toBe(0); expect(Math.abs(S.ring(k, t0 + .1))).toBeCloseTo(Math.PI * 2 / 144, 9); }
    for (let t = -1; t < S.P - .05; t += h){ for (let k = 0; k < N_RING; k++) expect(off(S.ring(k, t + h) - S.ring(k, t)), `ring ${k} at ${t}`).toBeLessThan(.6 * D); for (let j = 0; j < 3; j++) expect(off(S.inlay(j, t + h) - S.inlay(j, t)), `inlay ${j} at ${t}`).toBeLessThan(1 * D);
      for (let i = 0; i < N_PLANET; i++) expect(Math.abs(S.dip(i, t + h) - S.dip(i, t)), `dip ${i} at ${t}`).toBeLessThan(.05); for (let i = 0; i < N_MOON; i++) expect(off(S.moon(i, t + h) - S.moon(i, t))).toBeLessThan(.5 * D); expect(off(S.sunTheta(t + h) - S.sunTheta(t)), `sun at ${t}`).toBeLessThan(1.5 * D); }
  });
  it('the marble has its pipe and its drain where the song says, and a song without them has neither', () => {
    const { b } = buildRoom(room), g = b.group.getObjectByName('plumbing'); b.update(1 / 60, 1, null, 0, CUE); expect(g.visible).toBe(true); const w = g.getObjectByName('well'); expect([w.position.x, w.position.z]).toEqual([W.drain[0], W.drain[2]]);
    const x = new THREE.Box3().setFromObject(g.getObjectByName('pipe'), true); expect(x.min.y).toBeGreaterThan(W.port[1] + .9); expect(x.min.z).toBeLessThan(ORR.zS + 4);
    b.update(1 / 60, 1, null, 0, { ...CUE, world: null }); expect(g.visible).toBe(false); disposeTree(b.group); b.dispose?.();
  });
});

describe('The Orrery: what is drawn is what the score says', () => {
  const { b } = buildRoom(room); b.place(CROWD, planOf(CROWD)); const O = n => b.group.getObjectByName(n), show = x => b.update(1 / 60, at(x), null, 0, CUE), max = n => Math.max(...O(n).geometry.attributes.aL.array), mod = a => a % (Math.PI * 2);
  const U_ = (n, k) => O(n).material.uniforms[k].value;
  it('the four wheels turn, a tooth a note, and light a lamp', () => {
    for (const x of [3, 8, 33, 230, 300]){ show(x); for (let k = 0; k < N_RING; k++){ expect(O('wheel' + k).rotation.y, `wheel ${k} at ${x}`).toBeCloseTo(mod(S.ring(k, at(x))), 9); expect(U_('bulbs', 'uRot')[k]).toBeCloseTo(mod(S.ring(k, at(x))), 5); } }
    show(8.05); expect(max('bulbs')).toBeGreaterThan(.5); const was = [0, 1, 2, 3].map(k => O('wheel' + k).rotation.y); show(9.05); for (let k = 0; k < 4; k++) expect(O('wheel' + k).rotation.y).not.toBeCloseTo(was[k], 3); show(-1); expect(max('bulbs')).toBe(0);
  });
  it('the arms, the drums, the sun and the comets move with it; the rail\'s lamps are out before the hymn', () => {
    const seen = []; for (const x of [20, 60, 130, 226, 286.6, 300]){ show(x); for (let i = 0; i < N_PLANET; i++) expect(off(O('arm' + i).rotation.y + S.planet(i, at(x))), `arm ${i} at ${x}`).toBeLessThan(1e-6); for (let i = 0; i < N_DRUM; i++) expect(off(U_('drums', 'uAng')[i] - S.drum(i, at(x))), `drum ${i} at ${x}`).toBeLessThan(1e-5);
      for (let i = 0; i < 8; i++) if (U_('comets', 'uC')[i].y > 0) expect(U_('comets', 'uC')[i].x).toBeCloseTo(S.comet(i, at(x)), 9); seen.push([...U_('drums', 'uAng'), O('arm0').rotation.y, O('sun').position.y].map(v => v.toFixed(3)).join()); }
    expect(new Set(seen).size).toBe(seen.length); show(286.6); expect(U_('comets', 'uC')[4].y).toBeGreaterThan(.9); show(60); expect(max('globes')).toBeGreaterThan(.5); show(122); expect(max('globes')).toBe(0);
  });
  it('the hemisphere light leans to Jupiter only while this room is up', () => {
    const scene = new THREE.Scene(), h = new THREE.HemisphereLight(0xffffff, 0x222222, 1); scene.add(new THREE.AmbientLight(), h); const r = room.build(scene, { envMap: null }); r.update(1 / 60, at(60), null, 0, CUE); expect(h.position.distanceTo(new THREE.Vector3(0, 1, 0))).toBeLessThan(1e-9); r.update(1 / 60, at(230), null, 0, CUE); expect(h.position.z).toBeLessThan(-.5); r.group.visible = false; expect(h.position.distanceTo(new THREE.Vector3(0, 1, 0))).toBeLessThan(1e-9); disposeTree(r.group); r.dispose();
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
