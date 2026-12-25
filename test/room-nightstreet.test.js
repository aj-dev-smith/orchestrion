import { describe, it, expect } from 'vitest';
import { CROWD, CUES, planOf, buildRoom } from './helpers/room-contract.js';   // (first: it installs the fake DOM rooms build under)
import * as THREE from 'three';
import { disposeTree, STAGE } from '../src/rooms/common.js';
import room from '../src/rooms/nightstreet.js';
import { solveStreet, TRAIN, OFF, NR, NB, NL, SEGS } from '../src/rooms/nightstreet-score.js';
import { DECK, track } from '../src/rooms/nightstreet-el.js';
import { NIGHT } from '../src/rooms/nightstreet-shade.js';
import { makeDress } from '../src/rooms/nightstreet-dress.js';
import song, { _form as F } from '../src/album/tracks/maple-leaf.js';
/* Maple Leaf Street (src/rooms/nightstreet.js): what is particular to it. The generic contract runs in test/room-contract.test.js. */
const beat = 60 / song.bpm, loopBeats = song.melody.reduce((s, n) => s + n[1], 0), rollT = 2.6, P = rollT + loopBeats * beat + 1.2;
const CUE = { beat, rollT, loopBeats, P, melody: song.melody, drums: song.drums, world: song.world, start: -.6 }, G = solveStreet(CUE), at = b => rollT + b * beat;
const max = (n, f) => Math.max(...Array.from({ length: n }, (_, i) => f(i)));

describe('The street: two hands, two cities', () => {
  it('every right-hand note lights its own windows on its beat; pitch is height, and the climb climbs', () => {
    for (const e of G.rightNotes) expect(G.right(G.slotR(e), at(e[0]) + 1e-4), `beat ${e[0]}`).toBeGreaterThan(.35);
    const c = G.rightNotes.filter(e => e[0] >= F.CL1 && e[0] < F.TUTTI).map(G.slotR); expect(c.length).toBe(16); expect(c[0]).toBe(0); expect(c.at(-1)).toBe(NR - 1); for (let i = 1; i < c.length; i++) expect(c[i]).toBeGreaterThanOrEqual(c[i - 1]);
  });
  it('the left hand strides: a bass note on the left of the street, a chord on the right', () => {
    let oom = 0, pah = 0; for (const e of G.leftNotes){ const i = G.slotL(e), s = [...G.stride(at(e[0]) + 1e-4)]; expect(e[4] ? i >= NB && i < NL : i < NB).toBe(true); expect(s[e[4] ? 1 : 0]).toBeGreaterThan(.35); e[4] ? pah++ : oom++; } expect(oom).toBeGreaterThan(80); expect(pah).toBeGreaterThan(80);
  });
  it('the two cities disagree until the band stops, step together on its four hits, and agree through the peak', () => {
    for (let b = 0; b < F.STOP; b += .5) expect(G.agree(at(b))).toBe(0);
    let last = 0; for (let b = F.STOP; b <= F.D2; b += .05){ const a = G.agree(at(b)); expect(a).toBeGreaterThanOrEqual(last - 1e-9); last = a; } for (let b = F.D2; b < F.END; b += .5) expect(G.agree(at(b))).toBe(1);
  });
  it('the band stops and the town stops: light on each hit, dark between two, and all of it back at the peak', () => {
    for (const b of [0, 1, 2, 3].map(i => F.STOP + i / 2)){ expect(G.dim(at(b) + 1e-4), `hit ${b}`).toBeGreaterThan(.99); expect(G.dim(at(b + .4)), `after ${b}`).toBeLessThan(.15); }
    expect(G.dim(at(F.D2))).toBe(1); for (const b of [10, 50, 80, 100, 140, 170]) expect(G.dim(at(b))).toBe(1);
  });
  it('the climb is a light that goes up the wall a rung at a time and stays till the band is in; B\'s four octaves fall a storey each', () => {
    const o = [0, 0]; for (const c of [F.CL1, F.CL2]){ let h = -1; for (let i = 0; i < 16; i++){ G.climb(at(c + i * .25) + 1e-4, o); expect(o[1]).toBe(1); expect(o[0]).toBeCloseTo(i / 15, 3); expect(o[0]).toBeGreaterThan(h); h = o[0]; } G.climb(at(c + 6), o); expect(o[1]).toBe(0); }
    let y = 2; for (const b of [62, 62.5, 63, 63.5]){ G.band(at(b) + 1e-4, o); expect(o[1]).toBeGreaterThan(.95); expect(o[0]).toBeLessThan(y); y = o[0]; } G.band(at(61.9), o); expect(o[1]).toBe(0);
  });
  it('a drop off the viaduct is a left-hand note, and no other', () => {
    const on = new Set(G.leftNotes.map(e => at(e[0]).toFixed(3))); let n = 0; for (let t = 1; t < G.lastT; t += .02) for (let i = 0; i < 6; i++){ const a = G.drip(i, t), b = G.drip(i, t + .02); if (b < a){ n++; let hit = false; for (const q of on) if (+q > t - 1e-3 && +q <= t + .021) hit = true; expect(hit, `t ${t.toFixed(2)}`).toBe(true); } } expect(n).toBeGreaterThan(150);
  });
  it('a key is down exactly when its note starts, and up again', () => {
    const k = new Float32Array(176); for (const e of [...G.rightNotes.filter(e => e[0] < 60), ...G.leftNotes.filter(e => e[0] < 60)]){ G.key(at(e[0]), k); expect(k[(e[1] - 21) * 2], `beat ${e[0]}`).toBe(1); }
    G.key(G.P - .05, k); expect(Math.max(...k)).toBeLessThan(.01);
  });
});
describe('The street: the train, the sign, the clock, the water', () => {
  it('a car a beat: a bogie on the joint on every beat of its passing, its neighbour a sixteenth later', () => {
    const o = [0, 0]; for (const [b, n] of song.world.train) for (let i = 0; i < n; i++){ G.train(at(b + i), o); expect(o.some(s => Math.abs(s - i * TRAIN.CAR) < 1e-6), `beat ${b + i}`).toBe(true); expect(G.axle(at(b + i) + 1e-4)).toBeGreaterThan(.9); expect(G.axle(at(b + i + .25) + 1e-4)).toBeGreaterThan(.7); }
  });
  it('no train ever jumps while anybody could see it, across the loop too', () => {
    const T = track(), a = [0, 0], b = [0, 0]; for (let t = -2.4; t < 2.2 * G.P; t += .05){ G.train(t, a); G.train(t + .05, b); for (const s of a) if (s !== OFF && s > -560 && s - TRAIN.CARS * TRAIN.CAR < 180) expect(Math.min(...b.map(q => Math.abs(q - s - .05 * G.v))), `t ${t.toFixed(2)}`).toBeLessThan(1e-6); }
    const p = { x: 0, z: 0 }; T.at(0, p); expect(Math.abs(p.x)).toBeLessThan(.5); for (let s = -300; s < 200; s += 1){ T.at(s, p); expect(Math.hypot(p.x, p.z + 64), 'clear of the spine').toBeGreaterThan(10); expect(p.z + 4.5).toBeLessThan(STAGE.BACK - 4); }
    expect(DECK).toBeGreaterThan(16);
  });
  it('the train\'s own light never jumps: it is out before the next train takes it over', () => {
    const { b } = buildRoom(room), { el, U } = b.nightstreet, halo = { set(){} }, w = [0, 1, 2].map(() => new THREE.Vector4()); el.update(G, -2, U, halo); U.uTr.value.forEach((q, i) => w[i].copy(q));
    for (let t = -1.96; t < 1.2 * G.P; t += .04){ el.update(G, t, U, halo); U.uTr.value.forEach((q, i) => { if (q.w > .001 && w[i].w > .001) expect(Math.hypot(q.x - w[i].x, q.z - w[i].z), `t ${t.toFixed(2)}`).toBeLessThan(1.1 * G.v * .04 + .01); w[i].copy(q); }); } disposeTree(b.group); b.dispose();
  });
  it('one tube of the leaf a strain, and it is whole only at the peak', () => {
    [F.A, F.B, F.A2, F.C, F.D, F.D2].forEach((b, i) => { expect(G.seg(i, at(b) - .01)).toBe(0); expect(G.seg(i, at(b) + 1)).toBeGreaterThan(.9); }); expect(max(SEGS, i => G.seg(i, G.P - .01))).toBeLessThan(.02);
  });
  it('the marble\'s six notes light six windows in the quiet place, and only there', () => {
    expect(G.TUNE.map(e => e.midi)).toEqual([75, 80, 79, 75, 77, 72]); expect(max(6, i => G.tune(i, at(F.A2) - .01))).toBe(0); G.TUNE.forEach((e, i) => expect(G.tune(i, e.t + .06)).toBeGreaterThan(.9)); expect(max(6, i => G.tune(i, at(F.C) + 3))).toBeLessThan(.01);
  });
  it('the clock strikes twelve on its last stroke; the rain only ever falls; the flood comes after the last chord', () => {
    expect(G.hour(at(177))).toBe(0); expect(G.hour(at(100))).toBeGreaterThan(0); let f = G.fall(-2.4); for (let t = -2.3; t < 2 * G.P; t += .1){ const q = G.fall(t); expect(q).toBeGreaterThan(f); expect(q - f).toBeLessThan(6); f = q; }
    expect(G.flood(at(F.LAST))).toBe(0); expect(G.flood(G.P - .1)).toBeGreaterThan(.98); expect(G.flood(G.P + .001)).toBeGreaterThan(.98); expect(G.flood(G.P + 3)).toBe(0);
  });
  it('the club gets its name a word at a time: MAPLE with the band, LEAF with the train, CLUB on the downbeat of the peak', () => {
    [F.TUTTI, F.C, F.D2].forEach((b, i) => { expect(G.word(i, at(b) - .01)).toBe(0); expect(G.word(i, at(b) + 1)).toBeGreaterThan(.9); expect(G.word(i, G.P - .01)).toBeLessThan(.02); });
  });
  it('the flood runs from the drain to the kerbs: from nothing on the last chord, over the kerbs before the marble is gone, never back', () => {
    const o = [0, 0], K = 41; expect(G.front(at(F.LAST), o)).toEqual([0, 0]); let r = 0; for (let t = at(F.LAST); t < G.P; t += .02){ G.front(t, o); expect(o[0]).toBeGreaterThanOrEqual(r); expect(o[1]).toBeGreaterThanOrEqual(0); r = o[0]; }
    expect(G.front(at(F.LAST + .5), o)[0]).toBeLessThan(12); expect(G.front(at(178), o)[0]).toBeGreaterThan(K);
  });
  it('the marble leaves a ring where it comes in and one where it goes out, on its own two beats', () => {
    [song.world.marble.pad, song.world.marble.drain].forEach((m, i) => { const t = at(m[3]); expect(G.mark(i, t + .001)).toBeLessThan(.01); expect(G.mark(i, t + .5)).toBeGreaterThan(.2); expect(G.mark(i, t - .05)).toBe(1); });
  });
  it('every shot starts with a cut, in order, and the camera never stands in a wall; the windows are only ever held back a little', () => {
    let b0 = -99; song.film.forEach(([b, k, x, , z], i) => { expect(b).toBeGreaterThan(b0); b0 = b; if (z > -40) expect(Math.abs(x), `shot at ${b}`).toBeLessThan(45); if (!i) expect(k).toBe('c'); });
    for (let b = 0; b < F.END; b += .25) expect(G.pane(at(b))).toBeGreaterThan(.6);
  });
  it('any other song works too: no directions, no drums, no cues at all', () => {
    for (const c of [CUES, { ...CUES, drums: null }, null, undefined]){ const g = solveStreet(c); for (const t of [-2, 0, 5, 40]){ for (const k of ['agree', 'awake', 'rain', 'fall', 'flood', 'clock', 'hour', 'axle']) expect(Number.isFinite(g[k](t)), k).toBe(true); expect(Number.isFinite(g.seg(2, t))).toBe(true); g.train(t).forEach(s => expect(Number.isNaN(s)).toBe(false)); } }
  });
});
describe('The street: built', () => {
  it('the walls, the lamps and the viaduct stand outside the stage; the mirror flips the city only while it draws', () => {
    const { b } = buildRoom(room); b.place(CROWD, planOf(CROWD)); const { walls, el, U } = b.nightstreet; expect(walls.stats.windows).toBeGreaterThan(900);
    for (const [x0, x1, , , z0, z1] of walls.boxes) expect(x0 >= STAGE.HW || x1 <= -STAGE.HW, `${x0}..${x1} z ${z0}..${z1}`).toBe(true); for (const [, , , , , z1] of el.boxes) expect(z1).toBeLessThan(STAGE.BACK); expect(NIGHT.LAMP.x - 1).toBeGreaterThan(STAGE.HW);
    const street = b.group.children.find(o => o.name === 'nightstreet:street'), seen = [], cam = new THREE.PerspectiveCamera(50, 1.6, .1, 500); cam.position.set(0, 5, 40); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true); street.updateMatrixWorld(true);
    const r = { getRenderTarget: () => null, setRenderTarget(){}, render(){ seen.push(U.uMirror.value); }, clear(){}, autoClear: true, xr: { enabled: false }, shadowMap: { autoUpdate: false }, state: { buffers: { depth: { setMask(){} } }, viewport(){} } };
    expect(U.uMirror.value).toBe(0); street.onBeforeRender(r, null, cam); expect(seen).toEqual([1]); expect(U.uMirror.value).toBe(0); disposeTree(b.group); b.dispose();
  });
  it('the machines wear the street\'s light while the room is on show, and get their own back when it is not', () => {
    const scene = new THREE.Scene(), room = new THREE.Group(), blue = new THREE.Texture(), navy = new THREE.MeshStandardMaterial({ color: 0x141c3a, envMap: blue }), trim = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: 0xffffff, emissiveIntensity: .9 }), red = new THREE.MeshStandardMaterial({ color: 0xa02018 }), key = new THREE.DirectionalLight(0x8899ff, .5), sky = new THREE.AmbientLight(0x6e5644, 1.15);
    key.position.set(1, 2, 3); for (const m of [navy, trim, red]) scene.add(new THREE.Mesh(new THREE.BufferGeometry(), m)); scene.add(room, key, sky);
    const own = () => JSON.stringify([navy.color, trim.emissive, red.color, key.color, key.intensity, key.position.toArray(), sky.intensity, navy.envMap === blue]), was = own(), D = makeDress(scene, room, null, blue);
    room.visible = true; D.light(1); expect(navy.color.b).toBeLessThan(navy.color.r); expect(trim.emissive.b).toBeLessThan(trim.emissive.r * .5); expect(red.color.getHex()).toBe(0xa02018); const lit = key.intensity; D.light(0); expect(key.intensity).toBeLessThan(lit * .3);
    room.visible = false; expect(own()).toBe(was); D.light(1); expect(own()).toBe(was); room.visible = true; D.light(1); expect(own()).not.toBe(was); const late = new THREE.MeshStandardMaterial({ color: 0x141c3a }); expect(D.light(1)).toBe(false); scene.add(new THREE.Mesh(new THREE.BufferGeometry(), late)); expect(D.light(1)).toBe(true); expect(late.color.b).toBeLessThan(late.color.r); D.dispose(); expect(own()).toBe(was); expect(late.color.getHex()).toBe(0x141c3a);
  });
});
